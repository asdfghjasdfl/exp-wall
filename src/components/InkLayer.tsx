import { useEffect, useRef } from 'react';

/* ------------------------------------------------------------------
   霓虹墨水（点击炸开 + 冲击波环 + 拖动拖尾）
   - 只承担发光特效，画布 pointer-events:none，不影响任何点击 / 滚动
   - 画布清屏后为全透明，配合 CSS mix-blend-mode:screen，黑色不会盖住下面的作品图
   - 点击：墨团 0.5s 内扩散到半径约 200px 再花 2s 淡出；同时推出三圈冲击波环（0.9s 走完）
   - 拖动：沿鼠标轨迹落下小墨团，自带横向摆动并慢慢消散
   ------------------------------------------------------------------ */

const INK = {
  dprCap: 2,
  burstExtent: 200, // 炸开后的整体视觉半径
  spread: 0.5, // 扩散用时（秒）
  burstLife: 2.5, // 0.5s 扩散 + 2s 淡出
  trailStep: 9, // 拖动时每隔多少像素落一个墨团
  trailLife: 1.5,
  maxBlobs: 240,
};

/** 点击冲击波环：三圈同心圆往外推，和墨团同色系 */
const RING = {
  count: 3,
  gap: 0.07, // 三圈之间的出场间隔（秒）
  dur: 0.9, // 单圈寿命（秒）
  r0: 16, // 起始半径
  r1: 190, // 扩散终点，和墨水的 200px 视觉半径贴合
  w0: 6, // 起始线宽
  maxRings: 6, // 同时在场的环上限（= 两次点击），连点时不会叠成一团乱线
};

/** 偏霓虹的色相库 */
const HUES = [190, 200, 212, 268, 282, 300, 318, 336, 158];
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pickHue = () => HUES[(Math.random() * HUES.length) | 0];
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

interface InkBlob {
  x0: number;
  y0: number;
  ang: number;
  reach: number;
  r0: number;
  hue: number;
  spread: number;
  life: number;
  hold: number;
  alpha: number;
  elong: number;
  lateral: number;
  nx: number;
  ny: number;
  driftX: number;
  driftY: number;
  freq: number;
  ph1: number;
  ph2: number;
  ph3: number;
  t: number;
}

interface ShockRing {
  x: number;
  y: number;
  hue: number;
  t: number; // 负数 = 还没到出场时间
  dur: number;
}

export default function InkLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    // 一旦拿不到 2D 上下文就直接退出；断言只是为了让闭包里不必反复判空
    const ctx = cvs.getContext('2d') as CanvasRenderingContext2D;
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let DPR = 1;
    const blobs: InkBlob[] = [];
    const rings: ShockRing[] = [];
    let running = false;
    let lastT = 0;
    let raf = 0;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, INK.dprCap);
      W = window.innerWidth;
      H = window.innerHeight;
      cvs!.width = Math.round(W * DPR);
      cvs!.height = Math.round(H * DPR);
      cvs!.style.width = W + 'px';
      cvs!.style.height = H + 'px';
      ctx!.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function ensureRunning() {
      if (running) return;
      running = true;
      lastT = 0;
      raf = requestAnimationFrame(frame);
    }

    function push(b: InkBlob) {
      blobs.push(b);
      if (blobs.length > INK.maxBlobs) blobs.splice(0, blobs.length - INK.maxBlobs);
      ensureRunning();
    }

    /* 冲击波：点击点往外推三圈，颜色跟墨团同色相 */
    function spawnRings(x: number, y: number, hue: number) {
      // 同一处反复点：先收掉还没走完的旧波，保证每次都是干净的三圈
      for (let i = rings.length - 1; i >= 0; i--) {
        if (Math.hypot(rings[i].x - x, rings[i].y - y) < 90) rings.splice(i, 1);
      }
      for (let i = 0; i < RING.count; i++) {
        rings.push({ x, y, hue: hue + rnd(-6, 6), t: -i * RING.gap, dur: RING.dur });
      }
      // 不同位置连点时只保留最近两拨波，屏幕上永远不会堆成一片乱线
      if (rings.length > RING.maxRings) rings.splice(0, rings.length - RING.maxRings);
      ensureRunning();
    }

    function paintRing(r: ShockRing, p: number) {
      const rad = RING.r0 + (RING.r1 - RING.r0) * p;
      const a = Math.pow(1 - p, 1.7);
      if (a <= 0.004) return;

      // 外圈辉光：更宽更淡，让细线在深底上也有"发光"的边缘
      ctx.strokeStyle = 'hsla(' + r.hue + ',100%,64%,' + a * 0.2 + ')';
      ctx.lineWidth = Math.max(2, RING.w0 * 3.2 * (1 - p));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
      ctx.stroke();

      // 主环
      ctx.strokeStyle = 'hsla(' + r.hue + ',100%,68%,' + a + ')';
      ctx.lineWidth = Math.max(0.6, RING.w0 * (1 - p) + 0.7);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
      ctx.stroke();
    }

    /* 一个墨团：位置 + 半径 + 三组谐波相位 → 有机边缘 */
    function spawnBurst(x: number, y: number, hueIn?: number) {
      const hue = hueIn == null ? pickHue() : hueIn;
      const R0 = INK.burstExtent;
      const base = {
        spread: INK.spread,
        life: INK.burstLife,
        hold: INK.spread / INK.burstLife,
        lateral: 0,
        nx: 0,
        ny: 0,
        driftX: 0,
        driftY: 0,
        freq: 0,
        t: 0,
        ph1: rnd(0, TAU),
        ph2: rnd(0, TAU),
        ph3: rnd(0, TAU),
      };

      // 中心主团
      push({
        ...base,
        x0: x,
        y0: y,
        ang: rnd(0, TAU),
        reach: rnd(6, 22),
        r0: rnd(32, 46),
        hue: hue + rnd(-6, 6),
        alpha: 0.55,
        elong: 1.15,
      });

      // 向外甩出去的墨须：拉长、方向随机
      const n = 12;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * TAU + rnd(-0.3, 0.3);
        const reach = Math.pow(rnd(0, 1), 0.65) * R0 * 0.7;
        push({
          ...base,
          x0: x + Math.cos(ang) * rnd(0, 14),
          y0: y + Math.sin(ang) * rnd(0, 14),
          ang,
          reach,
          r0: rnd(14, 36),
          hue: hue + rnd(-18, 18),
          alpha: rnd(0.32, 0.52),
          elong: rnd(1.15, 1.7),
        });
      }

      // 散开的墨点颗粒：让墨团有密度和颗粒感
      for (let i = 0; i < 14; i++) {
        const ang = rnd(0, TAU);
        const rad = Math.pow(rnd(0, 1), 0.6) * R0 * 0.8;
        push({
          ...base,
          x0: x + Math.cos(ang) * rad,
          y0: y + Math.sin(ang) * rad,
          ang,
          reach: rnd(0, 14),
          r0: rnd(2.5, 9),
          hue: hue + rnd(-26, 26),
          alpha: rnd(0.3, 0.55),
          elong: rnd(1, 1.6),
        });
      }

      // 外围细丝：把边缘拉毛，像墨水在水里散开的触须
      for (let i = 0; i < 4; i++) {
        const ang = rnd(0, TAU);
        push({
          ...base,
          x0: x,
          y0: y,
          ang,
          reach: rnd(R0 * 0.6, R0 * 0.92),
          r0: rnd(6, 12),
          hue: hue + rnd(-24, 24),
          spread: INK.spread * 1.15,
          alpha: rnd(0.18, 0.3),
          elong: rnd(1.9, 2.6),
        });
      }
    }

    /* 拖尾墨团：沿法线方向摆动 + 顺着拖动方向漂移 */
    function spawnTrail(x: number, y: number, ux: number, uy: number, speed: number, hue: number) {
      const nx = -uy;
      const ny = ux;
      push({
        x0: x + rnd(-4, 4),
        y0: y + rnd(-4, 4),
        ang: Math.atan2(uy, ux) + rnd(-0.5, 0.5),
        reach: rnd(2, 9),
        r0: rnd(6, 12) + Math.min(speed, 44) * 0.16,
        hue: hue + rnd(-14, 14),
        spread: 0.22,
        life: INK.trailLife * rnd(0.8, 1.3),
        hold: 0.12,
        alpha: rnd(0.3, 0.5),
        elong: rnd(1.5, 2.4),
        lateral: rnd(4, 11),
        freq: rnd(2.2, 4.6),
        nx,
        ny,
        driftX: ux * speed * 0.07,
        driftY: uy * speed * 0.07,
        ph1: rnd(0, TAU),
        ph2: rnd(0, TAU),
        ph3: rnd(0, TAU),
        t: 0,
      });
    }

    function paint(b: InkBlob) {
      const p = b.t / b.life;
      const k = Math.min(1, b.t / b.spread);
      const e = easeOut(k);

      let cx = b.x0 + Math.cos(b.ang) * b.reach * e;
      let cy = b.y0 + Math.sin(b.ang) * b.reach * e;

      if (b.lateral) {
        // 像在水里被搅了一下：横向来回扭动 + 顺着拖动方向漂
        const w = Math.sin(b.t * b.freq + b.ph1) * b.lateral;
        cx += b.nx * w + b.driftX * b.t;
        cy += b.ny * w + b.driftY * b.t;
      } else {
        cx += Math.sin(b.t * 0.9 + b.ph1) * 2.2;
        cy += Math.cos(b.t * 0.8 + b.ph2) * 1.8;
      }

      const R = Math.max(1.6, b.r0 * (0.5 + 0.66 * e) * (1 + 0.07 * Math.sin(b.t * 2.6 + b.ph3)));

      const fadeIn = b.t < 0.05 ? b.t / 0.05 : 1;
      const a =
        (p < b.hold ? 1 : Math.pow(1 - (p - b.hold) / (1 - b.hold), 1.35)) * b.alpha * fadeIn;
      if (a <= 0.004) return;

      // 外发光：颜色往皮肤外洇开
      const halo = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 2.2);
      halo.addColorStop(0, 'hsla(' + b.hue + ',100%,66%,' + a * 0.1 + ')');
      halo.addColorStop(0.55, 'hsla(' + b.hue + ',100%,58%,' + a * 0.05 + ')');
      halo.addColorStop(1, 'hsla(' + b.hue + ',100%,58%,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 2.2, 0, TAU);
      ctx.fill();

      // 墨团本体：先按拉伸方向倾斜，再用三组谐波把轮廓搅成不规则形状
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(b.ang);
      ctx.scale(b.elong, 1 / b.elong);

      const seg = 22;
      ctx.beginPath();
      for (let i = 0; i <= seg; i++) {
        const ang = (i / seg) * TAU;
        const rr =
          R *
          (1 +
            0.2 * Math.sin(3 * ang + b.ph1 + b.t * 1.5) +
            0.12 * Math.sin(5 * ang - b.ph2 - b.t * 1.2) +
            0.07 * Math.sin(8 * ang + b.ph3 + b.t * 2.1));
        const px = Math.cos(ang) * rr;
        const py = Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.05);
      grd.addColorStop(0, 'hsla(' + b.hue + ',100%,76%,' + a * 0.9 + ')');
      grd.addColorStop(0.62, 'hsla(' + b.hue + ',100%,62%,' + a * 0.62 + ')');
      grd.addColorStop(0.9, 'hsla(' + (b.hue + 8) + ',100%,54%,' + a * 0.22 + ')');
      grd.addColorStop(1, 'hsla(' + (b.hue + 16) + ',100%,50%,0)');
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.restore();
    }

    function frame(now: number) {
      let dt = lastT ? (now - lastT) / 1000 : 1 / 60;
      lastT = now;
      if (dt > 0.05) dt = 0.05;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i];
        b.t += dt;
        if (b.t >= b.life) {
          blobs.splice(i, 1);
          continue;
        }
        paint(b);
      }

      // 环压在墨团上层，看起来像从墨里推出来的
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt;
        if (r.t < 0) continue;
        const p = r.t / r.dur;
        if (p >= 1) {
          rings.splice(i, 1);
          continue;
        }
        paintRing(r, p);
      }

      ctx.globalCompositeOperation = 'source-over';
      if (blobs.length || rings.length) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
        lastT = 0;
        ctx.clearRect(0, 0, W, H);
      }
    }

    /* ------------------------------ 输入 ------------------------------ */
    let dragging = false;
    let baseHue = pickHue();
    let lastX = 0;
    let lastY = 0;
    let acc = 0;

    function onPointerDown(e: PointerEvent) {
      if (e.button > 0) return;
      dragging = true;
      baseHue = pickHue();
      lastX = e.clientX;
      lastY = e.clientY;
      acc = 0;
      spawnBurst(e.clientX, e.clientY, baseHue);
      spawnRings(e.clientX, e.clientY, baseHue);
    }

    function onPointerMove(e: PointerEvent) {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const d = Math.hypot(dx, dy);
      if (d < 0.6) return;

      const ux = dx / d;
      const uy = dy / d;
      acc += d;
      let travelled = 0;
      while (acc >= INK.trailStep) {
        acc -= INK.trailStep;
        travelled += INK.trailStep;
        spawnTrail(lastX + ux * travelled, lastY + uy * travelled, ux, uy, d, baseHue);
      }
      lastX = e.clientX;
      lastY = e.clientY;
    }

    const endDrag = () => {
      dragging = false;
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);
    document.addEventListener('mouseleave', endDrag);

    resize();
    let rt = 0;
    const onResize = () => {
      clearTimeout(rt);
      rt = window.setTimeout(resize, 150);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
      document.removeEventListener('mouseleave', endDrag);
      window.removeEventListener('resize', onResize);
      clearTimeout(rt);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60]"
      style={{ mixBlendMode: 'screen' }}
    />
  );
}

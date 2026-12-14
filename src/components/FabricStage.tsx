import { useEffect, useRef, type RefObject } from 'react';

/* ------------------------------------------------------------------
   布料按压：把目标区块切成网格，每格放一份内容副本并裁出自己那一片，
   再用 transform: matrix3d 把每格扭曲成四边形 —— 纯 DOM 形变，不用 Canvas 渲染内容。
   - 鼠标位置 = 手指按下去的点：局部凹陷 + 拉力顺经线纬线传出波纹
   - 鼠标移开：press 归零，弹簧把布自己弹回原状
   - 只在桌面端（精准指针）启用；移动端保持原样，避免无意义的开销
   ------------------------------------------------------------------ */

const CFG = {
  targetCell: 64, // 目标格子边长（px）：越小越细腻，格子边界越不明显
  maxCell: 84, // 格子边长上限（大屏时按总格数反推，避免格子被撑大）
  maxCells: 360, // 总格数上限：密度与帧率的平衡点
  minCols: 14,
  maxCols: 28, // 横向上限
  minRows: 12,
  maxRows: 22, // 纵向上限
  overlap: 1.5, // 相邻格的横向重叠（px），盖住亚像素缝
  radius: 265, // 鼠标影响半径
  amp: 58, // 鼠标处最大位移
  stiffness: 0.092, // 回弹弹簧
  coupling: 0.058, // 邻居耦合（波纹传导）
  damping: 0.855, // 阻尼
  maxOffset: 96, // 位移限幅
  rebuildDelay: 220, // resize 后重建防抖
  bootDelay: 1200, // 等入场动画基本落地后再抓取快照
};

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

interface Props {
  /** 定位布料覆盖范围的章节容器 */
  sectionRef: RefObject<HTMLElement | null>;
  /** 要被"变成布"的内容区块（构建后会被隐藏，由网格副本接管显示） */
  targetRef: RefObject<HTMLElement | null>;
}

/** 四个角点 -> matrix3d（透视正确的四边形式变换，边缘无裂缝） */
function quadMatrix(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  cellW: number,
  cellH: number,
) {
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;

  let a11: number, a21: number, a31: number, a12: number, a22: number, a32: number;
  let a13: number, a23: number;

  if (Math.abs(dx3) < 1e-4 && Math.abs(dy3) < 1e-4) {
    a11 = x1 - x0;
    a21 = x2 - x1;
    a31 = x0;
    a12 = y1 - y0;
    a22 = y2 - y1;
    a32 = y0;
    a13 = 0;
    a23 = 0;
  } else {
    const den = dx1 * dy2 - dy1 * dx2;
    const d = Math.abs(den) < 1e-4 ? 1e-4 : den;
    a13 = (dx3 * dy2 - dy3 * dx2) / d;
    a23 = (dx1 * dy3 - dy1 * dx3) / d;
    a11 = x1 - x0 + a13 * x1;
    a21 = x3 - x0 + a23 * x3;
    a31 = x0;
    a12 = y1 - y0 + a13 * y1;
    a22 = y3 - y0 + a23 * y3;
    a32 = y0;
  }

  const w = cellW;
  const h = cellH;
  // 单位方格坐标 -> 本地像素坐标，分子分母同乘 w*h
  const A = a11 * h;
  const B = a21 * w;
  const C = a31 * w * h;
  const D = a12 * h;
  const E = a22 * w;
  const F = a32 * w * h;
  const G = a13 * h;
  const H = a23 * w;
  const I = w * h;

  return (
    'matrix3d(' +
    A.toFixed(2) +
    ',' +
    D.toFixed(2) +
    ',0,' +
    G.toFixed(3) +
    ',' +
    B.toFixed(2) +
    ',' +
    E.toFixed(2) +
    ',0,' +
    H.toFixed(3) +
    ',' +
    '0,0,1,0,' +
    C.toFixed(2) +
    ',' +
    F.toFixed(2) +
    ',0,' +
    I.toFixed(2) +
    ')'
  );
}

export default function FabricStage({ sectionRef, targetRef }: Props) {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const section = sectionRef.current;
    const target = targetRef.current;
    if (!layer || !section || !target) return;

    // 桌面端才启用（移动端没有 hover，网格副本只会白烧性能）
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer || window.innerWidth < 640) return;

    let cols = 0;
    let rows = 0;
    let cellW = 0;
    let cellH = 0;
    let n1 = 0;

    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let restX = new Float32Array(0);
    let restY = new Float32Array(0);

    let cells: HTMLDivElement[] = [];
    let glow: HTMLDivElement | null = null;

    let mx = -9999;
    let my = -9999;
    let prevMx = -9999;
    let prevMy = -9999;
    let inside = false;
    let press = 0;
    let kickX = 0;
    let kickY = 0;
    let ampBoost = 1;

    let gx = 0;
    let gy = 0;
    let targetGx = 0;
    let targetGy = 0;

    let built = false;
    let raf = 0;
    let lastTime = 0;
    let bootTimer = 0;
    let rebuildTimer = 0;

    /* --------------------------- 建立网格 --------------------------- */
    function build() {
      // 克隆前必须让原区块可见：否则重复 build（resize 与 boot 定时器各来一次）
      // 会把 visibility:hidden 一起克隆进副本，整块内容凭空消失
      target!.style.visibility = '';

      const secRect = section!.getBoundingClientRect();
      const tRect = target!.getBoundingClientRect();
      if (secRect.width < 1 || secRect.height < 1) return;

      const W = secRect.width;
      const H = secRect.height;

      // 先按目标边长切，再用总格数上限反推边长：大屏不会被切得过密，小屏也不会太粗
      const cellSize = clamp(
        Math.max(CFG.targetCell, Math.sqrt((W * H) / CFG.maxCells)),
        CFG.targetCell,
        CFG.maxCell,
      );
      cols = clamp(Math.round(W / cellSize), CFG.minCols, CFG.maxCols);
      rows = clamp(Math.round(H / cellSize), CFG.minRows, CFG.maxRows);

      if (cols * rows > CFG.maxCells) {
        const s = Math.sqrt(CFG.maxCells / (cols * rows));
        cols = clamp(Math.round(cols * s), CFG.minCols, CFG.maxCols);
        rows = clamp(Math.round(rows * s), CFG.minRows, CFG.maxRows);
      }
      cellW = W / cols;
      cellH = H / rows;
      n1 = cols + 1;

      const n = n1 * (rows + 1);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      restX = new Float32Array(n);
      restY = new Float32Array(n);

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const i = r * n1 + c;
          restX[i] = c * cellW;
          restY[i] = r * cellH;
        }
      }

      // 目标区块在章节里的相对位置（副本要摆到同一处，才能拼回原样）
      const relX = tRect.left - secRect.left;
      const relY = tRect.top - secRect.top;
      const relW = tRect.width;
      const relH = tRect.height;

      layer!.innerHTML = '';
      layer!.style.zIndex = '20';
      cells = [];

      // 跟随光标的柔光（比格子低一层，透过格子透明区域露出）
      glow = document.createElement('div');
      glow.style.cssText =
        'position:absolute;left:0;top:0;width:520px;height:520px;margin:-260px 0 0 -260px;' +
        'border-radius:50%;pointer-events:none;z-index:0;opacity:0.55;' +
        'background:radial-gradient(circle,rgba(182,0,168,0.22) 0%,rgba(118,33,176,0.10) 40%,rgba(0,0,0,0) 70%);' +
        'will-change:transform;';
      layer!.appendChild(glow);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = document.createElement('div');
          cell.setAttribute('aria-hidden', 'true');
          // 位置取整 + 相邻格重叠 overlap px：既避开亚像素缝，也盖住格与格之间的细线
          const left = Math.round(c * cellW);
          const top = Math.round(r * cellH);
          cell.style.cssText =
            'position:absolute;overflow:hidden;transform-origin:0 0;' +
            'backface-visibility:hidden;contain:paint;' +
            'pointer-events:none;z-index:1;' +
            'left:' +
            left +
            'px;top:' +
            top +
            'px;' +
            'width:' +
            (Math.ceil(cellW) + CFG.overlap) +
            'px;height:' +
            (Math.ceil(cellH) + CFG.overlap) +
            'px;';

          const page = document.createElement('div');
          page.style.cssText =
            'position:absolute;left:' +
            -left +
            'px;top:' +
            -top +
            'px;' +
            'width:' +
            W +
            'px;height:' +
            H +
            'px;pointer-events:none;';

          const copy = target!.cloneNode(true) as HTMLElement;
          copy.removeAttribute('id');
          copy.style.cssText +=
            'position:absolute;left:' +
            relX +
            'px;top:' +
            relY +
            'px;' +
            'width:' +
            relW +
            'px;height:' +
            relH +
            'px;' +
            'margin:0;max-width:none;flex:0 0 auto;pointer-events:none;' +
            'visibility:visible;will-change:auto;';

          // 副本必须定格在"最终态"：清掉 Framer Motion 留在内联样式上的
          // opacity / transform / filter / visibility（入场动画没跑完时克隆会复制到半透明状态）
          copy.querySelectorAll<HTMLElement>('*').forEach((el) => {
            if (el.style.opacity) el.style.opacity = '';
            if (el.style.transform) el.style.transform = '';
            if (el.style.filter) el.style.filter = '';
            if (el.style.visibility === 'hidden') el.style.visibility = '';
            if (el.style.willChange) el.style.willChange = '';
          });

          copy.querySelectorAll('a,button,input,textarea,select').forEach((el) => {
            (el as HTMLElement).style.pointerEvents = 'none';
          });

          page.appendChild(copy);
          cell.appendChild(page);
          layer!.appendChild(cell);
          cells.push(cell);
        }
      }

      press = 0;
      kickX = 0;
      kickY = 0;
      built = true;

      // 原区块交棒给网格副本，避免实体与副本重影
      target!.style.visibility = 'hidden';
      render();
    }

    /* --------------------------- 物理与渲染 --------------------------- */
    function update(dt: number) {
      // 按压强度缓入缓出（鼠标离开就归零，布料自己弹回）
      press += ((inside ? 1 : 0) - press) * Math.min(1, 0.15 * dt);

      // 鼠标拖拽冲量，制造波纹
      kickX *= Math.pow(0.9, dt);
      kickY *= Math.pow(0.9, dt);

      const R = CFG.radius;
      const R2 = R * R;
      const useMouse = press > 0.0005;

      for (let r = 0; r <= rows; r++) {
        const rowBase = r * n1;
        for (let c = 0; c <= cols; c++) {
          const i = rowBase + c;
          const px = restX[i] + ox[i];
          const py = restY[i] + oy[i];
          const dx = mx - px;
          const dy = my - py;
          const d2 = dx * dx + dy * dy;

          let tx = 0;
          let ty = 0;
          let near = 0;

          if (useMouse && d2 < R2) {
            const d = Math.sqrt(d2) || 1;
            const f = 1 - d / R;
            // 位移上限不超过到鼠标距离的 45%：越近越"软"，避免节点越过鼠标把格子翻折
            const mag = Math.min(f * f * press * ampBoost * CFG.amp, d * 0.45);
            // 朝鼠标方向收拢：布被按下去，四周被拽向坑底
            tx = (dx / d) * mag;
            ty = (dy / d) * mag;
            near = f * f;
          }

          let nvx = vx[i] + (tx - ox[i]) * CFG.stiffness;
          let nvy = vy[i] + (ty - oy[i]) * CFG.stiffness;

          // 邻居平均值耦合：扰动顺着网格往外传，形成波纹
          let sumX = 0;
          let sumY = 0;
          let cnt = 0;
          if (c > 0) {
            const j = i - 1;
            sumX += ox[j];
            sumY += oy[j];
            cnt++;
          }
          if (c < cols) {
            const j = i + 1;
            sumX += ox[j];
            sumY += oy[j];
            cnt++;
          }
          if (r > 0) {
            const j = i - n1;
            sumX += ox[j];
            sumY += oy[j];
            cnt++;
          }
          if (r < rows) {
            const j = i + n1;
            sumX += ox[j];
            sumY += oy[j];
            cnt++;
          }

          if (cnt) {
            nvx += (sumX / cnt - ox[i]) * CFG.coupling;
            nvy += (sumY / cnt - oy[i]) * CFG.coupling;
          }

          if (near > 0) {
            nvx += kickX * near;
            nvy += kickY * near;
          }

          nvx *= CFG.damping;
          nvy *= CFG.damping;

          let nxo = ox[i] + nvx * dt;
          let nyo = oy[i] + nvy * dt;

          const m = CFG.maxOffset;
          if (nxo > m) nxo = m;
          else if (nxo < -m) nxo = -m;
          if (nyo > m) nyo = m;
          else if (nyo < -m) nyo = -m;

          ox[i] = nxo;
          oy[i] = nyo;
          vx[i] = nvx;
          vy[i] = nvy;
        }
      }
    }

    function render() {
      let k = 0;
      for (let r = 0; r < rows; r++) {
        const rb = r * n1;
        const rb2 = rb + n1;
        for (let c = 0; c < cols; c++) {
          const iTL = rb + c;
          const iTR = iTL + 1;
          const iBL = rb2 + c;
          const iBR = iBL + 1;

          const cell = cells[k++];
          if (!cell) continue;

          // 静止（位移足够小）的格子不再写 transform，省掉多余的样式重算
          if (
            Math.abs(ox[iTL]) < 0.05 &&
            Math.abs(oy[iTL]) < 0.05 &&
            Math.abs(ox[iTR]) < 0.05 &&
            Math.abs(oy[iTR]) < 0.05 &&
            Math.abs(ox[iBL]) < 0.05 &&
            Math.abs(oy[iBL]) < 0.05 &&
            Math.abs(ox[iBR]) < 0.05 &&
            Math.abs(oy[iBR]) < 0.05
          ) {
            if (cell.style.transform) cell.style.transform = '';
            continue;
          }

          cell.style.transform = quadMatrix(
            ox[iTL],
            oy[iTL],
            cellW + ox[iTR],
            oy[iTR],
            cellW + ox[iBR],
            cellH + oy[iBR],
            ox[iBL],
            cellH + oy[iBL],
            cellW,
            cellH,
          );
        }
      }
    }

    /* --------------------------- 帧循环 --------------------------- */
    function tick(now: number) {
      raf = requestAnimationFrame(tick);
      if (!built) return;

      const dt = lastTime ? clamp((now - lastTime) / 16.6667, 0.4, 2.4) : 1;
      lastTime = now;

      const secRect = section!.getBoundingClientRect();
      // 首屏整块滚出视口时直接跳过，省 CPU
      if (secRect.bottom < -40 || secRect.top > window.innerHeight + 40) return;

      update(dt);
      render();

      // 柔光追着光标走（懒插值，比直接吸附更有"布被拉住"的感觉）
      gx += (targetGx - gx) * Math.min(1, 0.16 * dt);
      gy += (targetGy - gy) * Math.min(1, 0.16 * dt);
      if (glow) {
        glow.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)';
        const want = inside ? 0.55 : 0;
        const cur = parseFloat(glow.style.opacity || '0.55');
        glow.style.opacity = (cur + (want - cur) * Math.min(1, 0.12 * dt)).toFixed(3);
      }
    }

    /* --------------------------- 鼠标 --------------------------- */
    function onPointerMove(e: PointerEvent) {
      const secRect = section!.getBoundingClientRect();
      const lx = e.clientX - secRect.left;
      const ly = e.clientY - secRect.top;

      const isIn =
        lx >= 0 && lx <= secRect.width && ly >= 0 && ly <= secRect.height && secRect.bottom > 0;

      if (isIn) {
        mx = lx;
        my = ly;
        inside = true;
        targetGx = lx;
        targetGy = ly;

        if (prevMx > -9000) {
          kickX = clamp((mx - prevMx) * 0.22, -26, 26);
          kickY = clamp((my - prevMy) * 0.22, -26, 26);
        }
        prevMx = mx;
        prevMy = my;
      } else {
        inside = false;
        mx = -9999;
        my = -9999;
        prevMx = -9999;
        prevMy = -9999;
      }
    }

    function onPointerDown(e: PointerEvent) {
      // 按下时加深凹陷，松开回弹
      if (e.pointerType === 'touch') return;
      ampBoost = 1.7;
    }
    function onPointerUp() {
      ampBoost = 1;
    }
    function onLeave() {
      inside = false;
      mx = -9999;
      my = -9999;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onLeave);
    document.addEventListener('mouseleave', onLeave);

    function onResize() {
      clearTimeout(rebuildTimer);
      rebuildTimer = window.setTimeout(() => {
        built = false;
        target!.style.visibility = '';
        build();
        lastTime = 0;
      }, CFG.rebuildDelay);
    }
    window.addEventListener('resize', onResize, { passive: true });

    // 入场动画（FadeIn 用的是 whileInView，会写内联 opacity / transform）落定后再抓快照
    bootTimer = window.setTimeout(() => {
      // resize 可能已经抢先建好了网格，别在隐藏态再克隆一遍
      if (!built) build();
      lastTime = 0;
      raf = requestAnimationFrame(tick);
    }, CFG.bootDelay);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(bootTimer);
      clearTimeout(rebuildTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('resize', onResize);
      if (target) target.style.visibility = '';
      if (layer) layer.innerHTML = '';
    };
  }, [sectionRef, targetRef]);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ overflow: 'hidden' }}
    />
  );
}

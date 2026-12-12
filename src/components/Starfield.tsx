import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/** 立方体边长：1200 x 1200 x 1200 */
const SPACE = 1200;
/** 粒子数量 */
const COUNT = 6000;
/** 每帧绕 Y / X 轴的极缓慢自转 */
const ROT_Y = 0.0012;
const ROT_X = 0.0004;

/** 程序化生成圆形辉光贴图，让方点变成柔和星点（无外部图片依赖） */
function createStarTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,1)');
    grad.addColorStop(0.74, 'rgba(255,255,255,0.42)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

/**
 * 3D 星云星空：固定铺满视口、z-0 沉在内容之下，让各章节透过它显示。
 * 6000 个蓝色点粒子，相机置于 z=220 置身云内，粒子云绕 X/Y 轴缓慢自转。
 */
export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0); // 透明清屏，透出 CSS 星云底色

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 4000);
    camera.position.set(0, 0, 220); // 相机放在 z = 220
    camera.lookAt(0, 0, 0);

    /* -------- 粒子云：随机铺满立方体 -------- */
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(COUNT * 3);

    for (let i = 0; i < COUNT; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * SPACE;
      positions[i * 3 + 1] = (Math.random() - 0.5) * SPACE;
      positions[i * 3 + 2] = (Math.random() - 0.5) * SPACE;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const texture = createStarTexture();
    const material = new THREE.PointsMaterial({
      color: 0x6fb7ff, // 蓝色
      size: 1.4,
      sizeAttenuation: true, // 近大远小
      map: texture,
      transparent: true,
      opacity: 0.85, // 半透明
      depthWrite: false, // 叠加更通透
      blending: THREE.AdditiveBlending,
    });

    const stars = new THREE.Points(geometry, material);
    scene.add(stars);

    let raf = 0;
    let visible = !document.hidden;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      // 页面不可见时跳过渲染，省 GPU
      if (!visible) return;
      stars.rotation.y += ROT_Y;
      stars.rotation.x += ROT_X;
      renderer.render(scene, camera);
    };

    const onVisibility = () => {
      visible = !document.hidden;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    onResize();
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        // 远景星云底色：让点云之外不至于死黑
        background:
          'radial-gradient(60% 45% at 50% 42%, rgba(38,74,160,0.28) 0%, rgba(12,18,48,0.12) 45%, transparent 72%),' +
          'radial-gradient(40% 35% at 78% 78%, rgba(96,40,160,0.18) 0%, transparent 70%),' +
          '#0C0C0C',
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

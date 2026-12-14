import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView } from 'framer-motion';

type FadeInProps = {
  children: ReactNode;
  /** 延迟（秒） */
  delay?: number;
  /** 时长（秒） */
  duration?: number;
  /** 水平入场位移（px） */
  x?: number;
  /** 垂直入场位移（px） */
  y?: number;
  className?: string;
  /** 进入视口前是否只播放一次，默认 true */
  once?: boolean;
};

/**
 * 通用淡入组件：进入视口时播放一次，一旦出现就不再反复。
 * 缓动固定为 cubic-bezier(0.25, 0.1, 0.25, 1)
 *
 * 触发方式用 useInView + animate 驱动（而不是 whileInView）：
 * whileInView 的优先级高于 animate，一旦它内部观察器没回调，
 * 元素会永久停在 opacity:0；这里改用状态驱动，并加上
 * getBoundingClientRect 的兜底检测，保证首屏内容一定出现。
 */
export default function FadeIn({
  children,
  delay = 0,
  duration = 0.8,
  x = 0,
  y = 0,
  className,
  once = true,
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, margin: '50px' });
  const [shown, setShown] = useState(false);

  // 兜底：观察器不回调时，用几何位置判断自己是否该出场
  useEffect(() => {
    if (inView) {
      setShown(true);
      return;
    }
    if (shown && once) return;

    const el = ref.current;
    if (!el) return;

    const check = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 60 && r.bottom > -60 && r.width > 0) setShown(true);
    };

    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    // 字体/图片加载导致布局变动时也能补一次判断
    const timer = window.setInterval(check, 500);

    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
      clearInterval(timer);
    };
  }, [inView, shown, once]);

  const play = shown || inView;

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, x, y }}
      animate={play ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x, y }}
      transition={{ duration, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      {children}
    </motion.div>
  );
}

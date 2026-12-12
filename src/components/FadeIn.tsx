import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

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
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once, margin: '50px' }}
      transition={{ duration, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      {children}
    </motion.div>
  );
}

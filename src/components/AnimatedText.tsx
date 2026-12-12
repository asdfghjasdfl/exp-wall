import { useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';

type AnimatedTextProps = {
  text: string;
  className?: string;
  style?: CSSProperties;
};

type CharProps = {
  progress: MotionValue<number>;
  range: [number, number];
  children: ReactNode;
};

/** 单个字符：随滚动进度把透明度从 0.2 推到 1 */
function Char({ progress, range, children }: CharProps) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {children}
    </motion.span>
  );
}

/**
 * 逐字符滚动驱动透明度动画。
 * 容器进入视口 80% 位置开始、离开到 20% 位置结束，字符依次从 0.2 亮到 1。
 */
export default function AnimatedText({ text, className = '', style }: AnimatedTextProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.2'],
  });

  const chars = Array.from(text);
  if (chars.length === 0) return null;

  return (
    <p ref={containerRef} className={className} style={style}>
      {chars.map((char, index) => (
        <Char
          key={`${char}-${index}`}
          progress={scrollYProgress}
          range={[index / chars.length, (index + 1) / chars.length]}
        >
          {char === ' ' ? '\u00A0' : char}
        </Char>
      ))}
    </p>
  );
}

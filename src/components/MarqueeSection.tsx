import { useEffect, useRef, useState } from 'react';
import { MARQUEE_IMAGES } from '../data/portfolio';

const ROW_ONE = MARQUEE_IMAGES.slice(0, 11); // 前 11 张
const ROW_TWO = MARQUEE_IMAGES.slice(11); // 后 10 张

/** 数组三倍复制，实现首尾相接的无缝循环 */
const triple = (list: string[]) => [...list, ...list, ...list];

type MarqueeRowProps = {
  images: string[];
  /** 1 = 向右滚动，-1 = 向左滚动 */
  direction: 1 | -1;
  offset: number;
};

function MarqueeRow({ images, direction, offset }: MarqueeRowProps) {
  const loop = triple(images);
  // 基准偏移：三倍数组统一先左移三分之一，保证无论向哪边移动，两侧都有内容垫底
  // 第一行向右：translateX(offset - 200)；第二行向左：translateX(-(offset - 200))
  const translate =
    direction === 1
      ? `calc(-33.3333% + ${offset}px)`
      : `calc(-33.3333% - ${offset}px)`;

  return (
    <div className="w-full overflow-hidden">
      <div
        className="flex w-max gap-3"
        style={{ transform: `translateX(${translate})`, willChange: 'transform' }}
      >
        {loop.map((src, index) => (
          <img
            key={`${src}-${index}`}
            src={src}
            alt=""
            width={420}
            height={270}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-[270px] w-[420px] shrink-0 select-none rounded-2xl object-cover"
          />
        ))}
      </div>
    </div>
  );
}

/** 跑马灯：两行反向滚动的图片带，位移由页面滚动驱动 */
export default function MarqueeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const sectionTop = el.getBoundingClientRect().top + window.scrollY;
      // 公式：(window.scrollY - sectionTop + window.innerHeight) * 0.3
      setOffset((window.scrollY - sectionTop + window.innerHeight) * 0.3 - 200);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="作品预览滚动带"
      className="relative w-full overflow-hidden py-10 sm:py-14 md:py-20"
      style={{ background: 'rgba(12, 12, 12, 0.88)' }}
    >
      <div className="flex flex-col gap-3">
        <MarqueeRow images={ROW_ONE} direction={1} offset={offset} />
        <MarqueeRow images={ROW_TWO} direction={-1} offset={offset} />
      </div>
    </section>
  );
}

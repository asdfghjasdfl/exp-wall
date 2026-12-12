import { useRef, type CSSProperties } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { COPY, PROJECTS, type Project } from '../data/portfolio';
import FadeIn from './FadeIn';

type CardProps = {
  project: Project;
  index: number;
  total: number;
  progress: MotionValue<number>;
};

/** 单张堆叠卡片：滚动时缩放，给后面压上来的卡片让出层级 */
function ProjectCard({ project, index, total, progress }: CardProps) {
  const targetScale = 1 - (total - 1 - index) * 0.03;
  const scale = useTransform(progress, [index / total, 1], [1, targetScale]);

  return (
    <div
      className="project-card-sticky sticky flex h-[85vh] w-full items-start justify-center px-3 sm:px-6 md:px-10"
      style={{ '--stack-offset': `${index * 28}px` } as CSSProperties}
    >
      <motion.article
        style={{ scale }}
        className="flex h-[calc(85vh-4rem)] w-full max-w-[1180px] origin-top flex-col overflow-hidden rounded-[24px] border-2 border-[#D7E2EA] bg-[#0C0C0C] p-4 sm:p-6 md:h-[calc(85vh-7rem)] md:rounded-[32px] md:p-8"
      >
        {/* 顶部：大序号 + 项目名 */}
        <div className="flex shrink-0 items-start justify-between gap-4 pb-4 sm:pb-6 md:pb-8">
          <span className="text-[16vw] font-semibold leading-[0.8] tracking-[-0.04em] text-[#D7E2EA] sm:text-[9vw] md:text-[5.5vw]">
            {project.number}
          </span>
          <div className="pt-1 text-right md:pt-2">
            <h3 className="text-xl font-semibold uppercase leading-tight tracking-[0.02em] text-[#D7E2EA] sm:text-2xl md:text-4xl">
              {project.name}
            </h3>
            <p className="mt-1 text-[9px] font-light uppercase tracking-[0.22em] text-[#D7E2EA]/55 sm:text-[10px] md:text-xs">
              {project.category}
            </p>
          </div>
        </div>

        {/* 底部：左右双栏图片网格 40% / 60% */}
        <div className="grid min-h-0 flex-1 grid-cols-[40%_60%] gap-2 sm:gap-3 md:gap-4">
          {/* Col1：两张上下堆叠 */}
          <div className="flex min-h-0 flex-col gap-2 sm:gap-3 md:gap-4">
            <img
              src={project.col1Image1}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="min-h-0 w-full flex-1 rounded-[16px] object-cover md:rounded-[22px]"
            />
            <img
              src={project.col1Image2}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="min-h-0 w-full flex-1 rounded-[16px] object-cover md:rounded-[22px]"
            />
          </div>

          {/* Col2：一张整高图 */}
          <div className="min-h-0">
            <img
              src={project.col2Image}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full rounded-[16px] object-cover md:rounded-[22px]"
            />
          </div>
        </div>
      </motion.article>
    </div>
  );
}

/** 项目：标题 + 4 张 sticky 堆叠卡片 */
export default function ProjectsSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  return (
    <section
      id="projects"
      className="relative z-10 -mt-8 w-full rounded-t-[28px] pt-16 sm:-mt-10 md:-mt-14 md:rounded-t-[48px] md:pt-24"
      style={{ background: 'rgba(12, 12, 12, 0.88)' }}
    >
      <div className="mb-10 px-5 sm:px-8 md:mb-16 md:px-12">
        <FadeIn y={30} duration={0.9}>
          <h2
            className="hero-heading font-black uppercase leading-[0.85] tracking-[-0.03em]"
            style={{ fontSize: 'clamp(3.2rem, 12vw, 10rem)' }}
          >
            {COPY.projectTitle}
          </h2>
        </FadeIn>
      </div>

      <div ref={containerRef} className="relative">
        {PROJECTS.map((project, index) => (
          <ProjectCard
            key={project.number}
            project={project}
            index={index}
            total={PROJECTS.length}
            progress={scrollYProgress}
          />
        ))}
      </div>
    </section>
  );
}

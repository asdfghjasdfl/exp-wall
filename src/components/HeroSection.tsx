import { useRef } from 'react';
import FadeIn from './FadeIn';
import ContactButton from './ContactButton';
import FabricStage from './FabricStage';
import { COPY, HERO_PORTRAIT } from '../data/portfolio';

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

/** 首屏：全屏高度，横向裁切，导航 / 巨型标题 / 人像 / 底部信息条 */
export default function HeroSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const fabricRef = useRef<HTMLDivElement | null>(null);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative mx-auto flex h-screen w-full flex-col justify-between px-5 pb-7 pt-6 sm:px-8 sm:pb-9 md:px-12 md:pb-12"
      style={{ overflowX: 'clip' }}
    >
      {/* 背景光晕 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[46vh] w-[46vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B600A8]/10 blur-[130px]"
      />

      {/* 导航 */}
      <nav className="relative z-30 flex items-center justify-end gap-6 sm:gap-9 md:gap-12">
        {NAV_LINKS.map((link) => (
          <FadeIn key={link.label} delay={0} y={0} duration={0.7}>
            <a
              href={link.href}
              className="text-[10px] font-light uppercase tracking-wider text-[#D7E2EA] transition-opacity duration-200 ease-linear hover:opacity-70 sm:text-xs md:text-sm"
            >
              {link.label}
            </a>
          </FadeIn>
        ))}
      </nav>

      {/* 巨型标题 + 人像：纵向排布，任何屏幕下都不会压住标题 */}
      <div
        ref={fabricRef}
        className="relative flex flex-1 flex-col items-center justify-center gap-5 sm:gap-6 md:gap-8"
      >
        <div className="relative z-10 w-full overflow-hidden">
          <FadeIn delay={0.15} y={40} duration={0.9}>
            <h1
              className="hero-heading w-full text-center font-black uppercase leading-[0.85] tracking-[-0.03em] text-[14vw] sm:text-[15vw] md:text-[16vw] lg:text-[17.5vw]"
              aria-label={COPY.heroName}
            >
              {COPY.heroName}
            </h1>
          </FadeIn>
        </div>

        <div className="pointer-events-none relative z-20 flex justify-center">
          <FadeIn delay={0.6} y={30} duration={1}>
            <img
              src={HERO_PORTRAIT}
              alt=""
              className="portrait-mask h-[30vh] min-h-[190px] w-auto max-w-[70vw] rounded-t-[24px] object-cover sm:h-[34vh] md:h-[40vh]"
              loading="eager"
              decoding="async"
            />
          </FadeIn>
        </div>
      </div>

      {/* 布料层：鼠标划过来，标题与人像被这块布带着一起凹下去 */}
      <FabricStage sectionRef={sectionRef} targetRef={fabricRef} />

      {/* 底部信息条 */}
      <div className="relative z-30 flex items-end justify-between gap-4">
        <FadeIn delay={0.35} y={20} className="max-w-[52%] sm:max-w-[46%]">
          <p className="text-[9px] font-light uppercase leading-relaxed tracking-[0.24em] text-[#D7E2EA] sm:text-[10px] sm:tracking-[0.28em] md:text-xs">
            {COPY.heroKicker}
          </p>
        </FadeIn>

        <FadeIn delay={0.5} y={20}>
          <ContactButton />
        </FadeIn>
      </div>
    </section>
  );
}

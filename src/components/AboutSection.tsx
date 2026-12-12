import FadeIn from './FadeIn';
import AnimatedText from './AnimatedText';
import ContactButton from './ContactButton';
import { COPY } from '../data/portfolio';

/** 关于：渐变标题 + 逐字点亮的自我介绍 + 联系按钮 */
export default function AboutSection() {
  return (
    <section
      id="about"
      className="relative flex min-h-screen w-full flex-col items-center justify-center gap-12 bg-transparent px-5 py-24 sm:px-8 md:gap-16 md:py-32"
    >
      <FadeIn y={30} duration={0.9} className="w-full">
        <h2
          className="hero-heading text-center font-black uppercase leading-[0.9] tracking-[-0.02em]"
          style={{ fontSize: 'clamp(3rem, 11vw, 9.5rem)' }}
        >
          {COPY.aboutTitle}
        </h2>
      </FadeIn>

      <div className="flex w-full max-w-[560px] flex-col items-center gap-10 md:gap-14">
        <AnimatedText
          text={COPY.aboutBody}
          className="text-center text-lg font-light leading-[1.7] tracking-[0.01em] text-[#D7E2EA] sm:text-xl md:text-2xl"
        />

        <FadeIn delay={0.15} y={20} duration={0.8}>
          <ContactButton />
        </FadeIn>
      </div>
    </section>
  );
}

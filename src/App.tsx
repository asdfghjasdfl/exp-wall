import HeroSection from './components/HeroSection';
import MarqueeSection from './components/MarqueeSection';
import AboutSection from './components/AboutSection';
import ProjectsSection from './components/ProjectsSection';
import Starfield from './components/Starfield';
import InkLayer from './components/InkLayer';

/** 页面章节顺序：HeroSection → MarqueeSection → AboutSection → ProjectsSection */
export default function App() {
  return (
    <div className="relative min-h-screen w-full bg-[#0C0C0C]" style={{ overflowX: 'clip' }}>
      {/* 星云星空：固定铺满视口，沉在内容之下，首屏与 About 直接透出来 */}
      <Starfield />

      <div className="relative z-10">
        <HeroSection />
        <MarqueeSection />
        <AboutSection />
        <ProjectsSection />
      </div>

      {/* 霓虹墨水：浮在最上层发光，pointer-events:none，不挡点击与滚动 */}
      <InkLayer />
    </div>
  );
}

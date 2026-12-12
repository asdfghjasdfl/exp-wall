import HeroSection from './components/HeroSection';
import MarqueeSection from './components/MarqueeSection';
import AboutSection from './components/AboutSection';
import ProjectsSection from './components/ProjectsSection';

/** 页面章节顺序：HeroSection → MarqueeSection → AboutSection → ProjectsSection */
export default function App() {
  return (
    <div className="relative min-h-screen w-full bg-[#0C0C0C]" style={{ overflowX: 'clip' }}>
      <HeroSection />
      <MarqueeSection />
      <AboutSection />
      <ProjectsSection />
    </div>
  );
}

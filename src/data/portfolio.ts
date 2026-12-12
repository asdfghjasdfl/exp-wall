/**
 * 占位素材集中管理 —— 全部是随机占位图（picsum 随机图服务）。
 * 回头替换时，只需要改这一个文件里的 URL 即可，组件不用动。
 */

/** 人像占位图（Hero 中部） */
export const HERO_PORTRAIT =
  'https://picsum.photos/seed/hero-program-portrait/900/1200';

/** 横向滚动跑马灯：共 21 张，第 1 行前 11 张，第 2 行后 10 张 */
export const MARQUEE_IMAGES: string[] = Array.from(
  { length: 21 },
  (_, i) =>
    `https://picsum.photos/seed/hero-program-marquee-${String(i + 1).padStart(2, '0')}/420/270`,
);

export type Project = {
  number: string;
  name: string;
  category: string;
  /** 左栏（40%）第 1 张 */
  col1Image1: string;
  /** 左栏（40%）第 2 张 */
  col1Image2: string;
  /** 右栏（60%）整张高图 */
  col2Image: string;
};

export const PROJECTS: Project[] = [
  {
    number: '01',
    name: 'Lumen Studio',
    category: 'Brand / Web',
    col1Image1: 'https://picsum.photos/seed/hero-program-project-01-a/600/450',
    col1Image2: 'https://picsum.photos/seed/hero-program-project-01-b/600/450',
    col2Image: 'https://picsum.photos/seed/hero-program-project-01-c/700/1000',
  },
  {
    number: '02',
    name: 'Nebula OS',
    category: 'Product / UI',
    col1Image1: 'https://picsum.photos/seed/hero-program-project-02-a/600/450',
    col1Image2: 'https://picsum.photos/seed/hero-program-project-02-b/600/450',
    col2Image: 'https://picsum.photos/seed/hero-program-project-02-c/700/1000',
  },
  {
    number: '03',
    name: 'Aurora Grid',
    category: 'Data / Motion',
    col1Image1: 'https://picsum.photos/seed/hero-program-project-03-a/600/450',
    col1Image2: 'https://picsum.photos/seed/hero-program-project-03-b/600/450',
    col2Image: 'https://picsum.photos/seed/hero-program-project-03-c/700/1000',
  },
  {
    number: '04',
    name: 'Kinetic Type',
    category: 'Type / Experiment',
    col1Image1: 'https://picsum.photos/seed/hero-program-project-04-a/600/450',
    col1Image2: 'https://picsum.photos/seed/hero-program-project-04-b/600/450',
    col2Image: 'https://picsum.photos/seed/hero-program-project-04-c/700/1000',
  },
];

/** 文案集中管理 */
export const COPY = {
  heroName: '火山君',
  heroKicker: 'CREATIVE DEVELOPER · PORTFOLIO 2026',
  aboutTitle: 'About me',
  aboutBody: '这里放你的自我介绍啊喂',
  projectTitle: 'Project',
  contact: '联系我',
};

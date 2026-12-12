# Hero-Program

深色作品集落地页 —— React 18.3.1 + TypeScript + TailwindCSS 3.4.1 + Framer-Motion 12.38.0 + Vite。

## 运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 类型检查 + 生产构建
```

## 目录结构

```
index.html
src/
  main.tsx
  App.tsx                     # 章节顺序：Hero → Marquee → About → Projects
  index.css                   # Kanit 字体、全局重置、.hero-heading 渐变字
  data/portfolio.ts           # ⭐ 所有占位图 + 文案集中在这里
  components/
    ContactButton.tsx         # 药丸渐变按钮（白色 2px 描边 -3px）
    FadeIn.tsx                # whileInView 淡入，once / margin 50px
    AnimatedText.tsx          # 逐字符滚动透明度 0.2 → 1
    HeroSection.tsx
    MarqueeSection.tsx
    AboutSection.tsx
    ProjectsSection.tsx
tailwind.config.js            # ink #0C0C0C / mist #D7E2EA / Kanit / 默认断点
```

## 替换图片（重点）

目前所有图片都是 **picsum 随机占位图**，统一放在 `src/data/portfolio.ts`，改 URL 即可，组件无需改动：

- `HERO_PORTRAIT`：首屏人像（建议换成透明底抠像 PNG，宽高比约 3:4）
- `MARQUEE_IMAGES`：跑马灯 21 张，前 11 张进第一行、后 10 张进第二行，单张尺寸 420×270
- `PROJECTS`：4 组，每组 3 张 —— `col1Image1` / `col1Image2`（左 40% 上下堆叠）、`col2Image`（右 60% 整高）

本地图放 `public/` 下，改成 `/xxx.png` 这种路径同样可以。

## 关键参数备忘

| 位置 | 参数 |
| --- | --- |
| 渐变标题 | `linear-gradient(180deg, #646973 0%, #BBCCD7 100%)` + 背景裁剪文字 |
| 首屏大标题 | `14vw / 15vw / 16vw / 17.5vw`（base/sm/md/lg） |
| 入场延迟 | 导航 0 / 标题 0.15(y40) / 左下文字 0.35(y20) / 按钮 0.5(y20) / 人像 0.6(y30) |
| 跑马灯位移 | `(scrollY - sectionTop + innerHeight) * 0.3`，第 1 行 `+`，第 2 行 `-`，两行都各自先偏移 1/3 保证无缝 |
| 卡片缩放 | `targetScale = 1 - (total - 1 - index) * 0.03` |
| 卡片堆叠 | 父容器 `h-[85vh]`，sticky `top-24 / md:top-32`，每张再偏移 `index * 28px` |

> 说明：为了让三倍复制的图片带在任何滚动位置都不露白，两行都额外叠加了 `-33.3333%` 的基准位移；这只是在 `translateX(offset - 200)` 上补的垫底量，不改变位移公式本身。

---

## 独立单页（不依赖 React，直接浏览器打开即可）

### `starfield.html` — Three.js 星云星空

- 1200×1200×1200 立方体内随机 6000 个蓝色点粒子（`THREE.Points` + `PointsMaterial`，半透明 size 1.4）
- 相机 `PerspectiveCamera(60, aspect, 1, 4000)`，`z = 220`
- 每帧 `rotation.y += 0.0012`、`rotation.x += 0.0004`；resize 自适应，全屏无滚动条
- 星点是程序化 `CanvasTexture` 径向辉光贴图，不依赖任何外部图片；`three.min.js` 已放在根目录作为 CDN 失败回落

### `cloth.html` — 鼠标按压布料

整页 DOM 被切成网格，每格 `overflow:hidden` 里塞一份完整的 `.page`（用负偏移裁剪出自己那一片），再用 `transform: matrix3d(...)` 做四角→四边形的透视映射。**没有任何 Canvas 渲染页面内容**。

- 物理：每个网格节点维护 `ox/oy` 位移与 `vx/vy` 速度；鼠标对节点施加向光标收拢的力，弹簧回原、邻居耦合传导波纹、阻尼衰减
- 参数（`cloth.html` 顶部 `CFG`）：`targetCell 100`、`minCols 8 / maxCols 17`、`minRows 6 / maxRows 11`、`radius 265`、`amp 58`、`stiffness .092`、`coupling .058`、`damping .855`，单节点位移上限 `d * 0.45`（防止格子越过光标翻折）
- 性能：格数由 `targetCell` 与上下限决定，最多 187 格；实测 ≤200 格约 144fps，286 格降到 64fps，所以上限压在 187。静止格子（四角位移 < 0.05px）会清空 transform，避免样式重算

> 想调形变范围/力度：改 `CFG.radius` 与 `CFG.amp`；想更细腻（更多格、也可能更吃性能）：把 `targetCell` 调到 80 左右。

#### 霓虹墨水层（点击炸开 / 拖动拖尾）

在布料之上叠了一块 `#ink` 画布，只画发光特效，**不参与页面内容渲染**：

- `pointer-events: none`，所以按钮、滚动、拖拽事件完全不受影响
- `mix-blend-mode: screen` + 每帧先 `clearRect`，画布本身全透明，黑色永远不会盖住下面的图和文字
- 点击：0.5s 内从点击点炸开到半径约 200px（`INK.burstExtent` 可调），再花 2s 淡出（总 `burstLife 2.5`）
- 拖动：沿着鼠标轨迹每 9px 落一个小墨团，自带法向正弦摆动 + 顺着拖动方向漂移，1.2–2s 后消散
- 颜色每次随机（`HUES` 霓虹色相库），一次点击的所有墨团共享主色相、各自 ±20 漂移；内部用 `lighter` 叠加做发光，边缘靠谐波扰动 + 大半径低透明度光晕
- 单个墨团 = 拉伸方向 `elong` + 三组谐波边形 + 径向渐变；`INK.maxBlobs = 240` 封顶，静止时 rAF 自动停掉

> 想更"墨"一点：把 `INK.burstExtent` 调小、或把 `grd` 中间两个色标的不透明度调低；想更亮：调高 `alpha` 与色标亮度。

---

## 部署到 GitHub Pages

线上地址：

| 页面 | 链接 |
| --- | --- |
| React 作品集 | https://asdfghjasdfl.github.io/exp-wall/ |
| 星云星空 | https://asdfghjasdfl.github.io/exp-wall/starfield.html |
| 布料 + 墨水 | https://asdfghjasdfl.github.io/exp-wall/cloth.html |

仓库：https://github.com/asdfghjasdfl/exp-wall

### 怎么更新

改完内容直接提交并推送到 `main` 分支，`.github/workflows/deploy.yml` 会自动重跑构建和部署（约 1–2 分钟），无需手动操作：

```bash
git add -A
git commit -m "更新内容"
git push
```

也可以在仓库的 Actions 页面手动 `Run workflow` 触发一次。

### 构建相关的三处改动

1. `vite.config.ts`：`base` 在构建时是 `/exp-wall/`，本地 `npm run dev` 仍是根路径 `/`，两边都不用手改
2. `scripts/copy-extras.mjs` + `package.json` 的 `prebuild`：`npm run build` 前自动把 `starfield.html` / `cloth.html` / `three.min.js` / `gsap.min.js` 复制进 `public/`，Vite 再把 `public/` 原样拷到 `dist/`，所以线上能直接访问这两个单页
3. `.gitignore`：忽略 `node_modules/`、`dist/`、`installers/`，以及上面那些复制出来的副本

> 如果之后把仓库改名或改挂到自定义域名，记得同步改 `vite.config.ts` 里的 `base`，否则资源路径会 404。


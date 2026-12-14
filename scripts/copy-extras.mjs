// 把根目录的三个单页（星云 / 布料）和它们的本地依赖脚本复制进 public/，
// 构建时 Vite 会把 public/ 原样拷到 dist 根目录，
// 于是线上可以直接访问 /starfield.html、/cloth.html。
import { copyFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['starfield.html', 'cloth.html', 'click-fx.html', 'three.min.js', 'gsap.min.js'];

await mkdir(join(root, 'public'), { recursive: true });

for (const file of files) {
  const src = join(root, file);
  if (!existsSync(src)) {
    console.warn(`[copy-extras] 跳过缺失文件：${file}`);
    continue;
  }
  await copyFile(src, join(root, 'public', file));
  console.log(`[copy-extras] ${file} -> public/${file}`);
}

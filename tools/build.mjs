/* 构建：把 index.html 引用的 CSS / JS 内联进 dist/index.html，并把运行期资源复制到 dist。
   零依赖，直接 node tools/build.mjs */
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

async function read(rel) {
  return readFile(path.join(root, rel), 'utf8');
}

function indent(text) {
  return text
    .split('\n')
    .map((line) => '    ' + line)
    .join('\n');
}

async function main() {
  if (existsSync(dist)) await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  let html = await read('index.html');

  // 内联样式表
  const cssMatch = html.match(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/);
  if (cssMatch) {
    const css = await read(cssMatch[1]);
    html = html.replace(cssMatch[0], `<style>\n${indent(css)}\n  </style>`);
  }

  // 内联脚本（保持顺序，classic script 语义不变）
  const scriptRe = /<script src="([^"]+)"><\/script>/g;
  const scripts = [...html.matchAll(scriptRe)];
  if (scripts.length === 0) throw new Error('index.html 里没有找到 <script src>，无法内联');

  for (const m of scripts) {
    const js = await read(m[1]);
    html = html.replace(m[0], `<script>\n/* ${m[1]} */\n${indent(js)}\n  </script>`);
  }

  // 图标转 data URI，避免 dist 依赖额外文件
  const iconPath = 'art/ui/logo.svg';
  if (existsSync(path.join(root, iconPath))) {
    const svg = await read(iconPath);
    const dataUri = 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
    html = html.replace(`href="${iconPath}"`, `href="${dataUri}"`);
  }

  await writeFile(path.join(dist, 'index.html'), html, 'utf8');

  // 运行期要按 URL 取的文件（图片/音频）整目录复制
  for (const dir of ['art', 'audio']) {
    const abs = path.join(root, dir);
    if (existsSync(abs)) await cp(abs, path.join(dist, dir), { recursive: true });
  }

  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`构建完成: dist/index.html (${kb} KB)，脚本 ${scripts.length} 个，样式已内联`);
}

main().catch((err) => {
  console.error('构建失败:', err.message);
  process.exit(1);
});

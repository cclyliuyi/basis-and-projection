import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

// 离线版仅保留现代浏览器通用的 woff2 字体，避免把冗余 woff/ttf 一并内联。
const katexWoff2Only = {
  name: 'katex-woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!/katex\.min\.css(\?.*)?$/i.test(id.replace(/\\/g, '/'))) return null;
    return {
      code: code.replace(/,url\([^)]+\.(?:woff|ttf)\)\s*format\(["'](?:woff|truetype)["']\)/gi, ''),
      map: null,
    };
  },
};

// 本地试读包只写一个文件。常规网站构建仍按章节分块。
const result = await build({
  configFile: false,
  publicDir: false,
  base: './',
  logLevel: 'error',
  plugins: [katexWoff2Only, react()],
  build: {
    write: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      input: 'src/main.tsx',
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});

const chunks = result.output.filter(part => part.type === 'chunk');
const styles = result.output.filter(part => part.type === 'asset' && part.fileName.endsWith('.css'));
if (chunks.length !== 1 || !styles.length || result.output.length !== 1 + styles.length) {
  throw new Error('离线构建仍有外部文件，请检查资源列表。');
}
const template = await readFile('index.html', 'utf8');
const main = '<script type="module" src="/src/main.tsx"></script>';
if (!template.includes(main)) throw new Error('找不到教材入口，请检查 index.html。');
const css = styles.map(part => part.source).join('\n').replace(/<\/style/gi, '<\\/style');
const js = chunks[0].code.replace(/<\/script/gi, '<\\/script');
const html = template
  .replace('</head>', () => `<style>${css}</style></head>`)
  .replace(main, () => `<script>${js}</script>`);

await mkdir('dist', { recursive: true });
const file = 'dist/基与投影-离线版.html';
await writeFile(file, html, 'utf8');
console.log(`已生成 ${file}，${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB`);

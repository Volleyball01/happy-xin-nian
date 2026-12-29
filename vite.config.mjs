import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const out = fileURLToPath(new URL('./index.html', import.meta.url));
// 线上版（Vercel，见 vercel.json）发布 dist/：单文件游戏加 web/ 里的 manifest 和图标。dist/ 不进仓库
const dist = fileURLToPath(new URL('./dist/', import.meta.url)),
  web = fileURLToPath(new URL('./web/', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const banner = '<!-- 本文件由 src/ 构建（npm run build），不要手改。 -->';

const escHtml = s =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// 把 CHANGELOG.md 转成静态 HTML 普通文字，供主菜单的更新日志面板直接读取
function logSection() {
  const md = readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8');
  let html = '',
    inList = false;
  for (const line of md.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      continue;
    }
    if (t.startsWith('### ')) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<h3 class="log-h">${escHtml(t.slice(4))}</h3>`;
    } else if (t.startsWith('## ')) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<h2>${escHtml(t.slice(3))}</h2>`;
    } else if (t.startsWith('- ')) {
      if (!inList) {
        html += '<ul class="log-list">';
        inList = true;
      }
      html += `<li>${escHtml(t.slice(2))}</li>`;
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<p>${escHtml(t)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return `<section id="log" hidden>${html}</section>`;
}

function gameLog() {
  return {
    name: 'game-log',
    transformIndexHtml(html) {
      return html.replace('</body>', () => `${logSection()}\n</body>`);
    },
  };
}

// 毛笔字体（马善政楷体）内嵌进网页：只留 src/ 和更新日志里出现过的字，加了新字重新构建就会带上。
// 整行注释里的字不算；别的宁可多收，漏了会退成系统楷体
async function brushFont() {
  const dir = new URL('./src/', import.meta.url);
  let text = readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8');
  for (const f of readdirSync(dir).sort())
    if (/\.(ts|css|html)$/.test(f)) text += readFileSync(new URL(f, dir), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (let i = 32; i < 127; i++) text += String.fromCharCode(i);
  const chars = [...new Set(text)].sort().join('');
  const font = await subsetFont(readFileSync(new URL('fonts/MaShanZheng-Regular.woff2', dir)), chars, {
    targetFormat: 'woff2',
  });
  return `<style>
/* Ma Shan Zheng：Copyright 2018 The Ma Shan Zheng Project Authors，SIL Open Font License 1.1，https://openfontlicense.org */
@font-face{font-family:'Ma Shan Zheng';font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}
</style>`;
}

function gameFont() {
  let css;
  return {
    name: 'game-font',
    async transformIndexHtml(html) {
      css ??= await brushFont();
      return html.replace('</head>', () => `${css}\n</head>`);
    },
  };
}

// 把打包结果写成根目录的 index.html：脚本改回页面末尾的普通 <script>，
// 双击打开（file://）能运行，tools/harness.js 也能读取。
function writeGame() {
  return {
    name: 'write-game',
    enforce: 'post',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const page = bundle['index.html'];
        let code;
        let html = String(page.source).replace(
          /[ \t]*<script type="module"[^>]*>([\s\S]*?)<\/script>\n?/,
          (_, js) => ((code = js.trim()), ''),
        );
        if (!code || /^(import|export)\b/m.test(code)) this.error('没找到可以内联的脚本');
        html = html
          .replace('<!DOCTYPE html>', () => `<!DOCTYPE html>\n${banner}`)
          .replace('</body>', () => `<script>\n(() => {\n${code}\n})();\n</script>\n</body>`)
          .replace(/\r\n/g, '\n');
        writeFileSync(out, html);
        rmSync(dist, { recursive: true, force: true });
        mkdirSync(dist);
        writeFileSync(dist + 'index.html', html);
        cpSync(web, dist, { recursive: true });
        for (const name in bundle) delete bundle[name];
      },
    },
  };
}

export default defineConfig(({ command }) => ({
  root: 'src',
  // 开发服务器直接提供 web/ 里的 manifest 和图标；构建时由 writeGame 复制进 dist/，这里关掉
  publicDir: command === 'serve' ? web : false,
  // 主菜单显示的版本号，只在 package.json 里改
  define: { __GAME_VER__: JSON.stringify(version) },
  plugins: [gameLog(), gameFont(), viteSingleFile({ useRecommendedBuildConfig: true }), writeGame()],
  build: {
    write: false,
    minify: false,
    cssMinify: false,
    modulePreload: false,
    // 不做摇树和常量内联：内部名字原样保留，tools/harness.js 要按名字取
    rolldownOptions: { treeshake: false, optimization: { inlineConst: false }, output: { minify: false } },
  },
}));

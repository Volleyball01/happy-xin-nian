import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const out = fileURLToPath(new URL('./index.html', import.meta.url));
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
        for (const name in bundle) delete bundle[name];
      },
    },
  };
}

export default defineConfig({
  root: 'src',
  // 主菜单显示的版本号，只在 package.json 里改
  define: { __GAME_VER__: JSON.stringify(version) },
  plugins: [gameLog(), viteSingleFile({ useRecommendedBuildConfig: true }), writeGame()],
  build: {
    write: false,
    minify: false,
    cssMinify: false,
    modulePreload: false,
    // 不做摇树和常量内联：内部名字原样保留，tools/harness.js 要按名字取
    rolldownOptions: { treeshake: false, optimization: { inlineConst: false }, output: { minify: false } },
  },
});

// 检查：网页图标和“添加到主屏幕 / 安装为应用”的文件
// 小图标内联在 index.html 里（断网、双击打开也有）；manifest 和大图标在 web/，构建时和游戏一起放进 dist/ 发布
const fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..');
// 读 PNG 文件头里的宽高
const pngSize = b => {
  if (b.length < 24 || b.toString('latin1', 1, 4) !== 'PNG') return null;
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
module.exports = h => {
  const { ok, eq, create } = h;
  return [
    ['网页小图标：16 和 32 像素的 PNG 内联在网页里，不靠外部文件', () => {
      const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8'),
        links = [...html.matchAll(/<link rel="icon" type="image\/png" sizes="(\d+)x(\d+)" href="data:image\/png;base64,([^"]+)">/g)];
      eq(links.map(l => l[1]).join(), '16,32', '两张小图标');
      for (const [, w, hh, b64] of links) eq(String(pngSize(Buffer.from(b64, 'base64'))), `${w},${hh}`, `${w} 像素图标的实际尺寸`);
      ok(!/rel="(manifest|apple-touch-icon)"/.test(html), 'manifest 和主屏幕图标不写死在网页里（双击打开时不去取）');
    }],
    ['安装为应用：manifest 能解析，名字、独立窗口、固定入口都对，不锁横竖屏；引用的图标都在而且尺寸对得上', () => {
      const m = JSON.parse(fs.readFileSync(path.join(root, 'web', 'manifest.webmanifest'), 'utf8'));
      eq(m.name, '年兽来了', '名字');eq(m.display, 'fullscreen', '默认全屏，不支持的自动退成独立窗口');eq(m.id, '/', 'id');eq(m.start_url, '/', '入口');
      ok(!('orientation' in m), '不锁横竖屏，第一次开局游戏自己问');
      ok(/^#[0-9a-f]{6}$/i.test(m.theme_color) && /^#[0-9a-f]{6}$/i.test(m.background_color), '主题色和背景色');
      const has = (sz, p) => m.icons.some(i => i.sizes === sz && (i.purpose || 'any').split(' ').includes(p));
      ok(has('192x192', 'any') && has('512x512', 'any'), '普通版 192 和 512');ok(has('512x512', 'maskable'), '单独一张 maskable');
      for (const i of m.icons) {
        const f = path.join(root, 'web', i.src);
        ok(fs.existsSync(f), '缺图标 ' + i.src);eq(i.type, 'image/png', i.src + ' 类型');
        const [w, hh] = pngSize(fs.readFileSync(f));eq(`${w}x${hh}`, i.sizes, i.src + ' 尺寸');
      }
      eq(String(pngSize(fs.readFileSync(path.join(root, 'web', 'icon-180.png')))), '180,180', 'iPhone 主屏幕图标 180');
    }],
    ['安装为应用：只在线上挂 manifest 和主屏幕图标，路径就是发布目录里的文件；不注册 Service Worker', () => {
      const G = create({ seed: 1 });
      ok(G.x('typeof location') === 'undefined' || !/^https?:$/.test(G.x('location.protocol')), '测试环境不挂');
      const links = p => {
        const old = globalThis.location;
        globalThis.location = { protocol: p };
        try { return create({ seed: 1 }).document.head.children.filter(l => l.rel).map(l => l.rel + ' ' + l.href).join(); }
        finally { if (old === undefined) delete globalThis.location; else globalThis.location = old; }
      };
      eq(links('https:'), 'manifest ./manifest.webmanifest,apple-touch-icon ./icon-180.png', '线上挂两个');eq(links('file:'), '', '双击打开不挂');
      const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
      for (const f of html.match(/\.\/(manifest\.webmanifest|icon-180\.png)/g) || []) ok(fs.existsSync(path.join(root, 'web', f.slice(2))), '发布目录里有 ' + f);
      ok(/["']\.\/manifest\.webmanifest["']/.test(html) && /["']\.\/icon-180\.png["']/.test(html), '网页里引用了这两个文件');
      ok(!/serviceWorker\s*\.\s*register/.test(html), '没有 Service Worker');
      const v = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
      eq(v.outputDirectory, 'dist', '线上发布 dist/');
    }],
  ];
};

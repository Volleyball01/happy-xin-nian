// 生成网页图标：小年兽（游戏里的小怪 SP.nian 和它的几款换装）放在红底上。
// 用游戏自己的绘制代码按大尺寸重画（bigArt），不是把小贴图放大。
//
//   npm i --no-save @napi-rs/canvas      第一次要装一个画布库（不进 package.json，游戏本身不需要）
//   npm run build && node tools/icons.js [款号] [对比图输出.png]
//
// 不给款号：只出对比图，七款各按 16、32、180、512 像素摆一排。
// 给了款号（0 原样、1 虎头帽、2 红围巾、3 顶小鞭炮、4 瓜皮帽、5 提小灯笼、6 举福字）：
//   写出 web/ 下的四张 PNG，再把 16/32 的小图标内联进 src/index.html。manifest 是手写的 web/manifest.webmanifest。
const fs = require('fs'),
  path = require('path');
let Canvas;
try {
  Canvas = require('@napi-rs/canvas');
} catch {
  console.error('缺画布库：先运行 npm i --no-save @napi-rs/canvas');
  process.exit(1);
}
const { createCanvas } = Canvas;
const root = path.join(__dirname, '..');

// ---------- 在 Node 里跑起游戏脚本，画布换成真的 ----------
function load(file) {
  let src = fs.readFileSync(file, 'utf8').split('<script>')[1].split('</script>')[0];
  const hook = ';__expose(__c=>eval(__c));',
    mark = /(?:let|var|const) last\s*=\s*performance\.now\(\);/;
  if (!mark.test(src)) throw Error('找不到注入点');
  src = src.replace(mark, m => hook + m);
  const fake = () => {
    let html = '';
    const o = {
      style: {},
      dataset: {},
      children: [],
      textContent: '',
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      get innerHTML() {
        return html;
      },
      set innerHTML(v) {
        html = v;
      },
      addEventListener() {},
      removeEventListener() {},
      setAttribute() {},
      removeAttribute() {},
      focus() {},
      blur() {},
      click() {},
      remove() {},
      closest: () => null,
      append() {},
      appendChild: a => a,
      replaceChildren() {},
      querySelector: () => fake(),
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }),
    };
    return o;
  };
  const canvas = () => {
    const c = createCanvas(1, 1);
    Object.assign(c, { style: {}, dataset: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, getBoundingClientRect: () => ({ top: 0, left: 0, width: 1, height: 1 }) });
    return c;
  };
  const els = { c: canvas() };
  const document = {
    getElementById: i => (els[i] ??= fake()),
    createElement: t => (t === 'canvas' ? canvas() : fake()),
    addEventListener() {},
    querySelector: () => fake(),
    querySelectorAll: () => [],
    hidden: false,
    body: fake(),
    documentElement: fake(),
    fonts: { load: () => Promise.resolve(), add() {} },
  };
  const store = {},
    localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] };
  let x;
  const STUBS = ['document', 'matchMedia', 'addEventListener', 'requestAnimationFrame', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'window', 'navigator', 'localStorage', 'performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', '__expose', 'Path2D', 'Image', 'FontFace'];
  new Function(...STUBS, src)(
    document,
    () => ({ matches: false, addEventListener() {} }),
    () => {},
    () => 0,
    1100,
    750,
    1,
    { addEventListener() {} },
    {},
    localStorage,
    { now: () => 0 },
    () => 0,
    () => {},
    () => 0,
    () => {},
    f => (x = f),
    Canvas.Path2D,
    Canvas.Image,
    class {
      load() {
        return Promise.resolve(this);
      }
    },
  );
  if (!x) throw Error('没能接入游戏内部');
  return x;
}

const X = load(path.join(root, 'index.html'));
const RED = X('RED'),
  GOLD = X('GOLD'),
  PAPER = X('PAPER');
// 七款：原样和六款换装。守岁小年兽（隐藏角色）和大年兽都不用
const NAMES = ['原样', '虎头帽', '红围巾', '顶小鞭炮', '瓜皮帽', '提小灯笼', '举福字'];
const looks = () => X('SKIN.nian');

// 红底：方形铺满（iPhone 自己切圆角），四角压一圈很淡的回纹和铜钱，越小越淡，16 像素干脆不画
function backdrop(o, n) {
  const gr = o.createRadialGradient(n * 0.5, n * 0.42, n * 0.05, n * 0.5, n * 0.5, n * 0.75);
  gr.addColorStop(0, '#e0383a');
  gr.addColorStop(1, '#b51f2a');
  o.fillStyle = gr;
  o.fillRect(0, 0, n, n);
  if (n < 48) return;
  o.save();
  o.globalAlpha = 0.09;
  o.strokeStyle = '#ffd27a';
  o.lineWidth = n / 90;
  // 四角的回纹
  const k = n / 16;
  for (const [cx, cy, sx, sy] of [
    [0, 0, 1, 1],
    [n, 0, -1, 1],
    [0, n, 1, -1],
    [n, n, -1, -1],
  ]) {
    o.save();
    o.translate(cx, cy);
    o.scale(sx, sy);
    o.beginPath();
    o.moveTo(k * 0.6, k * 3.6);
    o.lineTo(k * 0.6, k * 0.6);
    o.lineTo(k * 3.6, k * 0.6);
    o.moveTo(k * 1.5, k * 3.6);
    o.lineTo(k * 1.5, k * 1.5);
    o.lineTo(k * 3.6, k * 1.5);
    o.lineTo(k * 3.6, k * 2.4);
    o.lineTo(k * 2.4, k * 2.4);
    o.lineTo(k * 2.4, k * 3.6);
    o.stroke();
    o.restore();
  }
  // 散落几枚铜钱
  o.lineWidth = n / 120;
  for (const [fx, fy, fr] of [
    [0.16, 0.5, 0.045],
    [0.84, 0.5, 0.045],
    [0.5, 0.1, 0.035],
    [0.3, 0.88, 0.035],
    [0.7, 0.88, 0.035],
  ]) {
    const r = fr * n;
    o.beginPath();
    o.arc(fx * n, fy * n, r, 0, Math.PI * 2);
    o.stroke();
    o.strokeRect(fx * n - r * 0.35, fy * n - r * 0.35, r * 0.7, r * 0.7);
  }
  o.restore();
}

// 一款小年兽按 px 高（实际像素，含纸边）重画；fill 是占图标边长的比例
function draw(o, n, i, fill, dy = 0) {
  const s = looks()[i];
  const big = X('bigArt')(s, Math.round(n * fill));
  o.drawImage(big, (n - big.width) / 2, (n - big.height) / 2 + dy * n);
}
function icon(n, i, { fill = 0.86, dy = 0.02, mask = false } = {}) {
  const c = createCanvas(n, n),
    o = c.getContext('2d');
  backdrop(o, n);
  draw(o, n, i, mask ? 0.56 : fill, mask ? 0.01 : dy);
  return c;
}
// 16、32 像素单独的简化版：纸边改细（粗纸边在小图上只剩一圈糊白），角色放大到顶满，脚出框
function small(n, i) {
  const c = createCanvas(n, n),
    o = c.getContext('2d');
  backdrop(o, n);
  if (n <= 16) return tiny(o, i);
  const s = { ...looks()[i], edge: 1.1 },
    big = X('bigArt')(s, Math.round(n * 1.22));
  o.drawImage(big, (n - big.width) / 2, -n * 0.04);
  return c;
}

// 16 像素：照小年兽的配色按像素格重画，只留角、圆脸、一对大眼睛和白牙
const TINY = [
  // 身体颜色、脚和暗部；按款号取（和 sprites-skins.ts 的 nianBody 一致）
  ['#7d4ea3', '#5a3480'],
  ['#e5761f', '#a94f10'],
  ['#3d479e', '#272f73'],
  ['#ee86b0', '#b94f7c'],
  ['#96603a', '#654022'],
  ['#76a62c', '#4f7f1f'],
  ['#a93678', '#762153'],
];
function tiny(o, i) {
  const [body, dark] = TINY[i],
    px = (c, x, y, w = 1, h = 1) => ((o.fillStyle = c), o.fillRect(x, y, w, h));
  // 奶白描边一圈，红底上剪影更清楚
  const edge = '#fff3da';
  for (const [x, y, w, h] of [[2, 1, 2, 3], [12, 1, 2, 3], [1, 4, 14, 10], [2, 3, 12, 12], [3, 14, 10, 1]]) px(edge, x, y, w, h);
  // 金角
  px(GOLD, 2, 1, 1, 1); px(GOLD, 2, 2, 2, 1); px(GOLD, 3, 3, 2, 1);
  px(GOLD, 13, 1, 1, 1); px(GOLD, 12, 2, 2, 1); px(GOLD, 11, 3, 2, 1);
  // 圆脸
  px(body, 3, 4, 10, 1); px(body, 2, 5, 12, 8); px(body, 3, 13, 10, 1);
  px(dark, 3, 13, 3, 1); px(dark, 10, 13, 3, 1);
  // 大眼睛：白眼 3×3，黑眼珠 2×2 偏里
  px('#fff', 3, 6, 4, 4); px('#fff', 9, 6, 4, 4);
  px('#3a1416', 5, 7, 2, 2); px('#3a1416', 10, 7, 2, 2);
  // 白牙
  px('#fff', 6, 11, 1, 1); px('#fff', 9, 11, 1, 1);
  return o.canvas;
}

function sheet(out) {
  const S = [16, 32, 180, 512],
    pad = 24,
    lab = 40,
    W = pad + S.reduce((a, b) => a + b + pad, 0) + 120,
    rowH = 512 + pad * 2 + lab;
  const c = createCanvas(W, rowH * NAMES.length + 60),
    o = c.getContext('2d');
  o.fillStyle = '#2a2034';
  o.fillRect(0, 0, c.width, c.height);
  o.fillStyle = PAPER;
  o.font = '28px sans-serif';
  o.fillText('小年兽图标对比：每款 16 / 32 / 180 / 512 像素（16、32 是只取脸的小图版，另附放大 4 倍看像素）', pad, 40);
  NAMES.forEach((nm, i) => {
    let x = pad;
    const y = 60 + i * rowH + lab;
    o.fillStyle = PAPER;
    o.font = '26px sans-serif';
    o.fillText(`${i}. ${nm}`, pad, y - 10);
    for (const n of S) {
      const ic = n <= 32 ? small(n, i) : icon(n, i);
      o.drawImage(ic, x, y + (512 - n) / 2);
      if (n <= 32) {
        o.imageSmoothingEnabled = false;
        o.drawImage(ic, x, y + (512 - n) / 2 + n + 8, n * 4, n * 4);
        o.imageSmoothingEnabled = true;
        x += n * 4 + pad;
      } else x += n + pad;
    }
  });
  fs.writeFileSync(out, c.toBuffer('image/png'));
}

module.exports = { icon, small, NAMES, createCanvas };
const [pick, sheetOut] = process.argv.slice(2);
if (require.main !== module) {
  // 被别的脚本引用时只给函数
} else if (pick === undefined || pick === 'sheet') {
  sheet(sheetOut || 'icons-compare.png');
  console.log('对比图写好了');
} else {
  const i = +pick;
  if (!(i >= 0 && i < NAMES.length)) throw Error('款号 0 到 6');
  const web = path.join(root, 'web');
  fs.mkdirSync(web, { recursive: true });
  const png = (name, c) => fs.writeFileSync(path.join(web, name), c.toBuffer('image/png'));
  png('icon-180.png', icon(180, i));
  png('icon-192.png', icon(192, i));
  png('icon-512.png', icon(512, i));
  png('icon-512-maskable.png', icon(512, i, { mask: true }));
  // 小图标内联进网页，断网、双击打开也显示
  const page = path.join(root, 'src', 'index.html'),
    links =
      `<link rel="icon" type="image/png" sizes="16x16" href="${small(16, i).toDataURL('image/png')}">\n` +
      `<link rel="icon" type="image/png" sizes="32x32" href="${small(32, i).toDataURL('image/png')}">`;
  const html = fs.readFileSync(page, 'utf8'),
    re = /(<link rel="icon"[^>]*>\n?)+/;
  if (!re.test(html)) throw Error('src/index.html 里没找到小图标');
  fs.writeFileSync(page, html.replace(re, links + '\n'));
  console.log(`第 ${i} 款「${NAMES[i]}」写好了：web/ 下四张 PNG，src/index.html 的两张小图标`);
}

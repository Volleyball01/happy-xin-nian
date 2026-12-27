// 合影贺卡：结算页点“看合影”，在 1080×1440 的画布上现画一张剪纸贺卡，能存图发朋友。
// 分几步画，每步之间让页面喘口气；画完转成图片，画布立刻释放。不联网，不印网址和账号。
import { P, T, M } from './state';
import { $, touch } from './dom';
import { TAU, clock, hash } from './util';
import { g, setG, RED, GOLD, PAPER, INK, circ, ell, rect, line, arc } from './gfx';
import { SP } from './sprites';
import { CH, DF, ENAME } from './data-world';
import { WP, PS } from './data-gear';
import { CP_B, CP_L, CP_U } from './couplet';
import { cardMine, cardCode, cardWhat } from './card';
import { clamp } from './util';
import { dayKey } from './menu';
import { score } from './results';
import { lfCuts, lfBow } from './lantern-draw';
import { ksRole, ksHeroSp } from './roles-draw';

export const KS = {
  w: 1080,
  h: 1440,
  // 没贴春联时用的现成对子和横批
  duiWin: ['爆竹声中一岁除', '春风送暖入屠苏'],
  duiLose: ['和顺一门有百福', '平安二字值千金'],
  pingWin: '过年好',
  pingLose: '团团圆圆',
  sayWin: ['新的一年，福气满满！', '岁岁平安，年年有余！', '龙腾虎跃，万事如意！', '红红火火过大年！'],
  sayLose: ['守过的每一岁都算数', '平安就是福，明年接着热闹', '这回热闹过了，下回再守', '一家人在，年就在'],
};

// ---------- 大尺寸重画贴纸：原来的贴图放大会糊 ----------
const ksCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
};
// 画到当前画布上，高度为 height（含纸边）。没有画法的贴纸就用现成贴图
function ksPut(s: any, x: number, y: number, height: number, flip = 1, rot = 0) {
  if (!s) return;
  const k = height / s.h;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(flip, 1);
  if (!s.fn) g.drawImage(s.n, (-s.w * k) / 2, -height / 2, s.w * k, height);
  else {
    const base = ksCanvas(s.w * k, height),
      old = g;
    setG(base.getContext('2d'));
    g.setTransform(k, 0, 0, k, base.width / 2, base.height / 2);
    s.fn();
    setG(old);
    if (s.edge) {
      const paper = ksCanvas(base.width, base.height),
        p = paper.getContext('2d');
      p.drawImage(base, 0, 0);
      p.globalCompositeOperation = 'source-in';
      p.fillStyle = PAPER;
      p.fillRect(0, 0, paper.width, paper.height);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          d = s.edge * k;
        g.drawImage(paper, -base.width / 2 + Math.cos(a) * d, -base.height / 2 + Math.sin(a) * d);
      }
      paper.width = 0;
    }
    g.drawImage(base, -base.width / 2, -base.height / 2);
    base.width = 0;
  }
  g.restore();
}
const brush = (z: number) => `400 ${z}px "Ma Shan Zheng",KaiTi,STKaiti,serif`;
const sans = (z: number, w = 700) => `${w} ${z}px system-ui,"Microsoft YaHei",sans-serif`;
function ksText(s: string, x: number, y: number, font: string, c: string, edge?: string, ew = 8, max?: number) {
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  if (edge) {
    g.lineWidth = ew;
    g.strokeStyle = edge;
    g.strokeText(s, x, y, max);
  }
  g.fillStyle = c;
  g.fillText(s, x, y, max);
  g.textBaseline = 'alphabetic';
}

type KsData = {
  win: boolean;
  dui: string[];
  ping: string;
  say: string;
  code: string;
  codeWhat: string;
  stats: string;
  date: string;
  bosses: string[];
  photo: any;
  wp: string[];
  ps: string[];
};
// 只读这一局的数据
export function ksData(win: boolean): KsData {
  const c = P.cp || ({} as any),
    mine = cardMine(),
    def = win ? KS.duiWin : KS.duiLose,
    d = new Date(),
    pool = win ? KS.sayWin : KS.sayLose;
  return {
    win,
    dui: [CP_U[c.u]?.s || def[0], CP_L[c.l]?.s || def[1]],
    ping: CP_B[c.b]?.s || (win ? KS.pingWin : KS.pingLose),
    say: pool[(hash(P.kills, P.lv) * pool.length) | 0],
    code: mine ? cardCode(mine.w, mine.g) : '',
    codeWhat: mine ? cardWhat(mine.w, mine.g) : '',
    stats: [
      CH[P.ch].n,
      P.daily ? `每日一局 ${P.day || dayKey()}` : DF.find(q => q === P.df)?.n + '难度',
      `坚持 ${clock(T)}`,
      `击退 ${P.kills}`,
      ...(P.daily ? [`${score()} 分`] : []),
    ].join('　'),
    date: `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`,
    bosses: [...new Set((P.beaten || []) as string[])],
    photo: P.photo || null,
    wp: Object.keys(P.wp || {}).filter(k => k in WP),
    ps: Object.keys(P.ps || {}).filter(k => k in PS),
  };
}

// ---------- 一步一步画 ----------
function ksPaper(d: KsData) {
  const { w, h } = KS;
  const l = g.createRadialGradient(w / 2, h * 0.45, 60, w / 2, h * 0.5, h * 0.7);
  l.addColorStop(0, '#e2403a');
  l.addColorStop(0.55, '#c01f28');
  l.addColorStop(1, '#84101a');
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
  // 洒金
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.2 + 0.45 * hash(i, 9);
    g.save();
    g.translate(hash(i, 1) * w, hash(i, 2) * h);
    g.rotate(hash(i, 3) * TAU);
    g.fillStyle = '#ffd466';
    g.fillRect(-5, -3, 4 + 8 * hash(i, 4), 5);
    g.restore();
  }
  g.globalAlpha = 1;
  g.strokeStyle = GOLD;
  g.lineWidth = 8;
  g.strokeRect(24, 24, w - 48, h - 48);
  g.lineWidth = 2.5;
  g.strokeRect(40, 40, w - 80, h - 80);
  // 四角的回纹
  for (const [x, y, dx, dy] of [
    [52, 52, 1, 1],
    [w - 52, 52, -1, 1],
    [52, h - 52, 1, -1],
    [w - 52, h - 52, -1, -1],
  ])
    line(GOLD, 5, x, y + dy * 68, x, y, x + dx * 68, y, x + dx * 68, y + dy * 30, x + dx * 30, y + dy * 30);
  // 中间的月洞门
  circ(w / 2, 650, 352, '#fff0cc');
  arc(GOLD, 12, w / 2, 650, 352, 0, TAU);
  arc(RED, 4, w / 2, 650, 334, 0, TAU);
}
// 这局剪的窗花：月洞门里一张大的，两个上角各一张
function ksCuts() {
  const cuts = lfCuts(),
    pic = (i: number) => cuts[i % cuts.length];
  g.globalAlpha = 0.2;
  g.drawImage(pic(0), KS.w / 2 - 300, 350, 600, 600);
  g.globalAlpha = 1;
  g.drawImage(pic(1), 74, 76, 164, 164);
  g.drawImage(pic(2), KS.w - 238, 76, 164, 164);
}
function ksCouplets(d: KsData) {
  // 横批从右往左
  rect(GOLD, 300, 82, 480, 134, 10);
  rect('#b3121f', 310, 92, 460, 114, 6);
  const ping = [...d.ping].reverse(),
    z = Math.min(88, 420 / ping.length);
  ping.forEach((ch, i) => ksText(ch, 540 + (i - (ping.length - 1) / 2) * z * 1.04, 151, brush(z), '#ffe9a8'));
  // 上联在右，下联在左
  d.dui.forEach((s, i) => {
    const x = i ? 66 : KS.w - 66 - 104,
      list = [...s],
      step = Math.min(104, 760 / list.length);
    rect(GOLD, x - 7, 253, 118, step * list.length + 54, 8);
    rect('#b3121f', x, 260, 104, step * list.length + 40, 4);
    list.forEach((ch, j) => ksText(ch, x + 52, 282 + step * (j + 0.5), brush(step * 0.78), '#ffe9a8'));
  });
}
function ksBack(d: KsData) {
  // 后排：打过的 Boss，年兽打扮得喜气洋洋
  const list = d.bosses.filter(k => SP[k]),
    at: Record<number, [number, number, number][]> = {
      1: [[540, 440, 230]],
      2: [
        [410, 450, 200],
        [665, 450, 200],
      ],
      3: [
        [370, 470, 170],
        [540, 420, 195],
        [710, 470, 170],
      ],
    };
  const show = list.slice(-3);
  show.forEach((k, i) => {
    const [x, y, hh] = at[show.length][i];
    ksPut(SP[k], x, y, hh);
    if (k === 'boss' || k === 'boss2') ksPut(lfBow, x, y + hh * 0.3, hh * 0.3);
  });
}
function ksHero(d: KsData) {
  ell(540, 888, 150, 30, '#8a1c2255');
  // 武器绕在头顶两边
  d.wp.slice(0, 6).forEach((k, i) => {
    const n = Math.min(6, d.wp.length),
      a = Math.PI * (1.04 + (n > 1 ? (i / (n - 1)) * 0.92 : 0.46)),
      x = 540 + Math.cos(a) * 270,
      y = 730 + Math.sin(a) * 180;
    circ(x, y, 50, P.evo?.[k] ? '#ffd35e' : '#fff8e6');
    arc(RED, 4, x, y, 50, 0, TAU);
    ksPut(SP[k], x, y, 80);
  });
  ksRole(ksPut, false);
  // 高跷、铁花树让整张贴纸变高，按同一高度缩人就小了：高的相应放大一点
  const hero = ksHeroSp(),
    big = clamp((hero?.h || 0) / 92, 1, 1.35);
  ksPut(hero, 540, 750 - (big - 1) * 90, 310 * big);
  ksRole(ksPut, true);
  if (P.rv?.friend) ksPut(SP.rival?.[0], 792, 858, 164, -1);
}
function ksFront(d: KsData) {
  const ph = d.photo,
    kinds: string[] = (ph?.kinds || []).filter(k => SP[k]?.n);
  if (kinds.length) {
    // 全家福里的妖怪排成前排
    const n = Math.min(9, kinds.length),
      gap = Math.min(116, 640 / n);
    kinds.slice(0, n).forEach((k, i) => {
      const x = 540 + (i - (n - 1) / 2) * gap,
        big = k === 'xi' || k === 'king' || k === 'poor4';
      ksPut(SP[k], x, 908 + (i % 2) * 26, big ? 130 : 104, x > 540 ? -1 : 1, (i - (n - 1) / 2) * 0.03);
    });
  }
  // 宝物一排
  d.ps.slice(0, 8).forEach((k, i) => {
    const n = Math.min(8, d.ps.length),
      x = 540 + (i - (n - 1) / 2) * 74,
      y = 1040;
    circ(x, y, 32, '#fff8e6');
    arc(GOLD, 3, x, y, 32, 0, TAU);
    ksPut(SP[k], x, y, 52);
  });
  if (ph) {
    const who = kinds.map(k => ENAME[k]).filter(Boolean),
      t = kinds.length
        ? `全家福：和${who.slice(0, 3).join('、') || '妖怪们'}${kinds.length > 3 ? `等 ${kinds.length} 种妖怪` : ''}合了影`
        : '全家福：这张是单人照';
    ksText(t, 540, 1096, sans(26), PAPER, '#5c0d12', 6, 900);
  }
}
function ksFoot(d: KsData) {
  ksText(d.say, 540, 1160, brush(66), '#ffe9a8', '#5c0d12', 12, 940);
  rect('#fff3da', 100, 1208, 880, 62, 31);
  ksText(d.stats, 540, 1240, sans(27), INK, undefined, 0, 840);
  if (d.code) {
    rect(GOLD, 300, 1278, 480, 58, 12);
    rect('#fff8e6', 306, 1284, 468, 46, 8);
    ksText(`拜年帖口令　${d.code}`, 540, 1308, sans(30), '#b3121f', undefined, 0, 440);
    ksText(`封着${d.codeWhat}`, 540, 1353, sans(20, 600), PAPER);
  }
  ksText(`《年兽来了》 ${d.date}`, 540, d.code ? 1383 : 1340, sans(21, 600), '#ffe9a8');
}
export const KS_STEPS = [ksPaper, ksCuts, ksCouplets, ksBack, ksHero, ksFront, ksFoot];

// ---------- 弹层 ----------
let ksFrom: any = null; // 打开前焦点在哪个按钮
let ksOn: { el: HTMLElement; url: string; cv: HTMLCanvasElement | null; blob: Blob | null } | null = null;
export const ksShown = () => !!ksOn;
export function ksClose() {
  const k = ksOn;
  if (!k) return;
  ksOn = null;
  if (k.url.startsWith('blob:')) URL.revokeObjectURL(k.url);
  if (k.cv) k.cv.width = k.cv.height = 0;
  k.el.remove();
  ($('panel') as any).inert = false;
  ksFrom?.focus?.();
  ksFrom = null;
}
const KS_NAME = '年兽来了-合影.png';
function ksSave(tip: HTMLElement) {
  const k = ksOn;
  if (!k?.url) return;
  const down = () => {
    const a = document.createElement('a');
    a.href = k.url;
    a.download = KS_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    tip.textContent = touch ? '存不下来的话，长按图片保存，或者直接截图' : '已经开始下载';
  };
  const nav: any = navigator;
  if (touch && k.blob && nav.share) {
    const file = new File([k.blob], KS_NAME, { type: 'image/png' });
    if (nav.canShare?.({ files: [file] })) {
      nav.share({ files: [file] }).catch((e: any) => {
        if (e?.name !== 'AbortError') down(); // 自己取消的不算
      });
      return;
    }
  }
  down();
}
export function ksOpen(win: boolean) {
  ksClose();
  const d = ksData(win),
    el = document.createElement('div'),
    img = document.createElement('img'),
    tip = document.createElement('p'),
    bar = document.createElement('div'),
    saveBtn = document.createElement('button'),
    back = document.createElement('button');
  el.id = 'shot';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '合影贺卡');
  img.alt = `合影贺卡：${d.say}`;
  img.hidden = true;
  tip.textContent = '正在剪纸拼合影…';
  tip.setAttribute('aria-live', 'polite');
  saveBtn.type = back.type = 'button';
  saveBtn.textContent = '保存图片';
  saveBtn.disabled = true;
  back.textContent = '返回';
  back.className = 'sub';
  saveBtn.onclick = () => ksSave(tip);
  back.onclick = ksClose;
  bar.append(saveBtn, back);
  el.append(img, tip, bar);
  document.body.appendChild(el);
  // 底下的面板先不能点，也不能用 Tab 走到
  ksFrom = document.activeElement;
  ($('panel') as any).inert = true;
  back.focus();
  const cv = ksCanvas(KS.w, KS.h),
    job = (ksOn = { el, url: '', cv, blob: null as Blob | null });
  const fail = () => {
    if (ksOn === job) tip.textContent = '这张没拼成，返回再点一次试试';
  };
  const done = (url: string, blob: Blob | null) => {
    if (ksOn !== job) return;
    if (url.length < 100 && !url.startsWith('blob:')) return fail();
    job.url = url;
    job.blob = blob;
    cv.width = cv.height = 0; // 图片出来了，画布还回去
    job.cv = null;
    img.src = url;
    img.hidden = false;
    saveBtn.disabled = false;
    tip.textContent = touch ? '点按钮保存，或长按图片' : '点按钮保存成图片';
  };
  let i = 0;
  const step = () => {
    if (ksOn !== job) return;
    try {
      const old = g;
      setG(cv.getContext('2d'));
      try {
        KS_STEPS[i](d);
      } finally {
        setG(old);
      }
      if (++i < KS_STEPS.length) return void setTimeout(step, 0);
      if (cv.toBlob)
        cv.toBlob(b => {
          if (ksOn !== job) return; // 已经关掉了，别再留下图片
          if (b) done(URL.createObjectURL(b), b);
          else fail();
        }, 'image/png');
      else done(cv.toDataURL(), null);
    } catch (e) {
      console.error(e);
      fail();
    }
  };
  // 手写字体内嵌在网页里，解码要一小会儿，先等一下；解不出来就用楷体
  const words = d.ping + d.dui.join('') + d.say + '福';
  Promise.race([
    document.fonts?.load('40px "Ma Shan Zheng"', words).catch(() => {}),
    new Promise(ok => setTimeout(ok, 1500)),
  ]).then(step, step);
}
addEventListener('keydown', e => {
  if (ksOn && e.code === 'Escape') ksClose();
});

// 小年兽和纸蝙蝠的换皮贴纸：开局前画好，画怪时按怪物编号挑一款。只换样子，数值和行为不变
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';

// 朝左时整张贴纸会左右翻转，带字的款另画一张字先反过来的，翻完正好是正的
const withFu = (w, h, fn) => ({ ...sprite(w, h, () => fn(1)), l: sprite(w, h, () => fn(-1)) });

const fuSign = (x, y, r, mirror) => {
  poly(GOLD, x, y - r - 1.5, x + r + 1.5, y, x, y + r + 1.5, x - r - 1.5, y);
  poly(RED, x, y - r, x + r, y, x, y + r, x - r, y);
  g.save();
  g.translate(x, y);
  g.scale(mirror, 1);
  g.fillStyle = '#ffe9a8';
  g.font = `700 ${r * 1.25}px KaiTi,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('福', 0, 0.5);
  g.restore();
};
const skinTwinkle = (x, y, r) =>
  poly(
    '#fff',
    x,
    y - r,
    x + r * 0.28,
    y - r * 0.28,
    x + r,
    y,
    x + r * 0.28,
    y + r * 0.28,
    x,
    y + r,
    x - r * 0.28,
    y + r * 0.28,
    x - r,
    y,
    x - r * 0.28,
    y - r * 0.28,
  );

// 和原版同一副身子和五官，只换颜色
const nianBody = (skin, foot, curl, horn = GOLD) => {
  ell(0, 3, 16, 13, skin);
  poly(horn, -10, -7, -13, -17, -4, -10);
  poly(horn, 10, -7, 13, -17, 4, -10);
  rect(foot, -12, 12, 8, 5, 2);
  rect(foot, 4, 12, 8, 5, 2);
  circ(-5, -1, 4, '#fff');
  circ(6, -1, 4, '#fff');
  circ(-4, -1, 2, INK);
  circ(7, -1, 2, INK);
  poly('#fff', -6, 7, -3, 12, 0, 7, 3, 12, 6, 7);
  swirl(curl, 1.6, -11, 5, 3);
};
const nianSkin = fn => sprite(48, 54, fn);

const tigerHat = () => {
  for (const s of [-1, 1]) {
    circ(s * 10, -16, 5, '#ffd23f');
    circ(s * 10, -16, 2.4, RED);
    line('#ffd23f', 4, s * 13, -7, s * 15, 2);
    circ(s * 15, 3, 2.6, RED);
  }
  g.fillStyle = '#ffd23f';
  g.beginPath();
  g.ellipse(0, -6, 14, 12, 0, Math.PI, 0);
  g.fill();
  rect(RED, -14, -8, 28, 3, 1.5);
  line(INK, 1.4, -3.5, -15.5, 3.5, -15.5);
  line(INK, 1.4, -3, -13, 3, -13);
  line(INK, 1.4, -4, -10.5, 4, -10.5);
  line(INK, 1.4, 0, -15.5, 0, -10.5);
  for (const s of [-1, 1]) line(INK, 1.6, s * 11.5, -12, s * 8, -11);
};
const skinScarf = () => {
  poly(RED, -12, 14, -20, 22, -13, 24, -7, 16);
  line(GOLD, 1.6, -18, 20, -12, 22);
  line(RED, 5.5, -14, 11, -7, 14.5, 0, 15, 7, 14.5, 14, 11);
  circ(-10, 14, 3.4, '#e8453c');
};
const skinCrackers = () => {
  for (const [x, a] of [
    [-6, -0.5],
    [6, 0.5],
    [0, 0],
  ]) {
    g.save();
    g.translate(x, x ? -13 : -15);
    g.rotate(a);
    rect(RED, -2.8, -8, 5.6, 11, 1.5);
    rect(GOLD, -2.8, -8, 5.6, 2.2);
    rect(GOLD, -2.8, 0.8, 5.6, 2.2);
    g.restore();
  }
  line('#7a5a3a', 1.4, 0, -22, 2, -24);
  skinTwinkle(2.5, -24, 3.6);
};
const melonCap = () => {
  g.fillStyle = '#2b2330';
  g.beginPath();
  g.ellipse(0, -7, 11.5, 10, 0, Math.PI, 0);
  g.fill();
  line('#5a4d63', 1, -5, -8, -1.5, -16);
  line('#5a4d63', 1, 5, -8, 1.5, -16);
  rect(RED, -12, -9, 24, 3.4, 1.5);
  circ(0, -18, 3.2, '#e8453c');
  rect('#59d6a0', -2, -9.5, 4, 4, 1);
};
const handLantern = () => {
  line('#8a4b2a', 2.4, 10, 8, 19, -3);
  line(INK, 1.2, 19, -3, 19, 1);
  rect(GOLD, 15.5, 0, 7, 3, 1);
  ell(19, 8, 6.5, 6, RED);
  ell(19, 8, 2.8, 6, '#ff6a4d');
  rect(GOLD, 15.5, 13, 7, 3, 1);
  line(GOLD, 1.8, 19, 16, 19, 21);
  circ(12, 7, 3, '#4f7f1f');
};

const batWing = col =>
  poly(
    col,
    0,
    -3,
    -9,
    -9.5,
    -20,
    -11,
    -18,
    1,
    -12,
    -1,
    -9,
    7,
    -4,
    3,
    0,
    9,
    4,
    3,
    9,
    7,
    12,
    -1,
    18,
    1,
    20,
    -11,
    9,
    -9.5,
  );
const batHead = (body, eye = '#ffe08a') => {
  circ(0, 0, 7, body);
  poly(body, -6, -4, -6, -12, -1, -6);
  poly(body, 6, -4, 6, -12, 1, -6);
  circ(-2.6, -1, 2, eye);
  circ(2.6, -1, 2, eye);
};
// 两边翅膀各剪一个花样
const batSkin = (wing, body, motif, eye?) =>
  sprite(44, 26, () => {
    batWing(wing);
    for (const s of [-1, 1]) motif(s * 12.5, -4, s);
    batHead(body, eye);
  });
const skinPlum = (x, y) => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circ(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.3, PAPER);
  }
  circ(x, y, 1.7, '#c9252d');
};
const skinCash = (x, y) => {
  circ(x, y, 4.8, '#ffd75e');
  rect('#4b2668', x - 2, y - 2, 4, 4);
};
const skinCloud = (x, y, s) => {
  swirl(PAPER, 1.8, x - s * 1.5, y, 4, s);
  line(PAPER, 1.8, x + s * 2, y + 3.2, x + s * 6, y - 2);
};
const skinFret = (x, y, s) => {
  line(
    PAPER,
    1.7,
    x - 5 * s,
    y + 2.5,
    x - 5 * s,
    y - 3,
    x + 2 * s,
    y - 3.5,
    x + 2 * s,
    y + 1,
    x - 1.5 * s,
    y + 0.8,
    x - 1.5 * s,
    y - 1,
  );
  line(PAPER, 1.7, x + 5 * s, y - 4, x + 5 * s, y - 0.5);
};

export const SKIN = {
  nian: [
    SP.nian,
    // 橘色虎头帽
    nianSkin(() => {
      nianBody('#e5761f', '#a94f10', '#ffc078');
      tigerHat();
    }),
    // 靛蓝红围巾
    nianSkin(() => {
      nianBody('#3d479e', '#272f73', '#8f9be8');
      skinScarf();
    }),
    // 粉色头顶小鞭炮
    nianSkin(() => {
      nianBody('#ee86b0', '#b94f7c', '#ffd0e2');
      skinCrackers();
    }),
    // 棕色瓜皮帽
    nianSkin(() => {
      nianBody('#96603a', '#654022', '#d5a678');
      melonCap();
    }),
    // 草绿提小灯笼
    nianSkin(() => {
      nianBody('#76a62c', '#4f7f1f', '#c3e274');
      handLantern();
    }),
    // 梅紫举福字
    withFu(48, 54, m => {
      nianBody('#a93678', '#762153', '#e888bd');
      fuSign(0, -15.5, 9, m);
      circ(-9, -10, 3, '#762153');
      circ(9, -10, 3, '#762153');
    }),
  ],
  bat: [
    SP.bat,
    batSkin('#c93d7a', '#97245a', skinPlum),
    batSkin('#7d46a8', '#4b2668', skinCash),
    batSkin('#34469a', '#222f6e', skinCloud),
    batSkin('#6d9a22', '#476a12', skinFret),
    // 倒贴福字
    withFu(44, 26, m => {
      batWing('#4a2148');
      for (const s of [-1, 1]) line(GOLD, 1.6, s * 8, -6, s * 17, -8, s * 15.5, -3);
      batHead('#6a2f63');
      g.save();
      g.translate(0, 4);
      g.rotate(Math.PI);
      fuSign(0, 0, 7.5, m);
      g.restore();
    }),
  ],
};

// 稀有金款：金身、元宝和白色星光，没有精英怪那圈光晕和血条
export const SKIN_RARE = {
  nian: nianSkin(() => {
    nianBody('#ffcc2e', '#c98a0c', '#fff3b0', RED);
    ell(0, -13, 9, 4.5, '#ffe57a');
    ell(0, -15.5, 4.5, 4, '#fff0a0');
    poly('#e89b10', -10, -15, -7, -10, 7, -10, 10, -15, 0, -11.5);
    circ(-11, 4, 2.6, '#ff6a4d');
    circ(12, 4, 2.6, '#ff6a4d');
    skinScarf();
    skinTwinkle(-17, -12, 6);
    skinTwinkle(18, -4, 4.5);
    skinTwinkle(15, 17, 3.5);
  }),
  bat: sprite(44, 26, () => {
    batWing('#ffcc2e');
    for (const s of [-1, 1]) {
      line('#e8890c', 1.6, s * 5, -3, s * 18, -9);
      line('#e8890c', 1.6, s * 6, -1, s * 16.5, -1.5);
      circ(s * 12, -4.5, 2.4, RED);
    }
    batHead('#c9252d', '#fff');
    skinTwinkle(-18, -10, 6);
    skinTwinkle(16, 3, 4.5);
  }),
};
export const SKIN_RARE_ONE_IN = 60;

// 把连号的编号打散，同一只怪每帧算出来都一样
const skinHash = id => {
  let x = Math.imul(id ^ (id >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
};

// 这只怪用哪张贴纸。精英怪和没有换皮的怪用原版
export function skinOf(e): any {
  const list = SKIN[e.k];
  if (!list || e.el > 2) return SP[e.k];
  const h = skinHash(e.id);
  return h % SKIN_RARE_ONE_IN === 0 ? SKIN_RARE[e.k] : list[Math.floor(h / SKIN_RARE_ONE_IN) % list.length];
}

// 灯笼鬼、石狮子、爆竹精的换皮贴纸，和几种换皮共用的小画笔。只换样子，轮廓、大小和警示特征照原版
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';

// 朝左时整张贴纸会左右翻转，带字的款另画一张字先反过来的，翻完正好是正的
export const withFu = (w, h, fn) => ({ ...sprite(w, h, () => fn(1)), l: sprite(w, h, () => fn(-1)) });

export const fuSign = (x, y, r, mirror, word = '福') => {
  poly(GOLD, x, y - r - 1.5, x + r + 1.5, y, x, y + r + 1.5, x - r - 1.5, y);
  poly(RED, x, y - r, x + r, y, x, y + r, x - r, y);
  g.save();
  g.translate(x, y);
  g.scale(mirror, 1);
  g.fillStyle = '#ffe9a8';
  g.font = `700 ${r * 1.25}px KaiTi,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(word, 0, 0.5);
  g.restore();
};
export const skinTwinkle = (x, y, r) =>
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
export const melonCap = () => {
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
const skinIngot = (x, y, k = 1) => {
  ell(x, y - 2 * k, 5 * k, 4.2 * k, '#ffe57a');
  poly(
    '#ffc21e',
    x - 11 * k,
    y - 3 * k,
    x - 7 * k,
    y + 4 * k,
    x + 7 * k,
    y + 4 * k,
    x + 11 * k,
    y - 3 * k,
    x,
    y + 0.5 * k,
  );
  line('#c98a0c', 1, x - 7 * k, y + 4 * k, x + 7 * k, y + 4 * k);
};

// ---------- 灯笼鬼：都有提绳、流苏和那张“哦”嘴的脸 ----------
const ghostHang = (cap = GOLD) => {
  line(INK, 2, 0, -22, 0, -16);
  if (cap) rect(cap, -8, -18, 16, 4, 1);
};
const ghostTassel = col => {
  for (const x of [-5, 0, 5]) line(col, 2, x, 12, x + 1, 20);
};
const ghostFace = (y = -6) => {
  for (const s of [-1, 1]) {
    circ(s * 5, y, 3.4, '#fff');
    circ(s * 5, y + 1, 1.8, INK);
  }
  ell(0, y + 8, 3, 3.6, INK);
};
const ghostSkin = fn => sprite(36, 46, fn);
// 宫灯：翘角顶、六角框、黄绢面
const palaceLamp = (wood, silk, side, trim, tassel) => {
  ghostHang('');
  ghostTassel(tassel);
  poly(wood, -13, -14, 13, -14, 17, -4, 13, 10, -13, 10, -17, -4);
  poly(side, -11.5, -12, -8, -12, -8, 8, -11.5, 8, -14.5, -4);
  poly(side, 11.5, -12, 8, -12, 8, 8, 11.5, 8, 14.5, -4);
  rect(silk, -8, -12, 16, 20, 1);
  poly(wood, -17, -12, -18, -17, -10, -15, -6, -19, 6, -19, 10, -15, 18, -17, 17, -12);
  line(trim, 1.6, -16, -12.5, 16, -12.5);
  rect(wood, -10, 9, 20, 4, 1.5);
  line(trim, 1.4, -9, 11, 9, 11);
  for (const x of [-5, 0, 5]) circ(x + 0.5, 15, 1.8, trim);
  ghostFace(-5);
};

// ---------- 石狮子：和原版同一副底座、身子、鬃毛和凶眉毛 ----------
const stoneBody = (dark, mid, light, deep, eye = '#c9252d') => {
  rect(dark, -20, 10, 40, 14, 4);
  rect(mid, -17, -6, 34, 22, 9);
  circ(0, -9, 17, light);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI + (i / 7) * Math.PI;
    circ(Math.cos(a) * 17, -9 + Math.sin(a) * 15, 5, mid);
  }
  line(deep, 3.5, -11, -15, -4, -12);
  line(deep, 3.5, 11, -15, 4, -12);
  circ(-6, -8, 3, eye);
  circ(6, -8, 3, eye);
  rect(deep, -9, -1, 18, 6, 3);
  poly('#fff', -6, -1, -3, 4, 0, -1, 3, 4, 6, -1);
  swirl(dark, 2, -10, 9, 4);
  swirl(dark, 2, 10, 9, 4, -1);
};
const greyStone = () => stoneBody('#6f7d83', '#8d9aa0', '#a9b5b9', '#59666b');
const stoneSkin = fn => sprite(54, 54, fn);
const silkBall = (x, y, r) => {
  circ(x, y, r, '#e8453c');
  arc(GOLD, 1.5, x - r, y, r * 1.15, -0.75, 0.75);
  arc(GOLD, 1.5, x + r, y, r * 1.15, Math.PI - 0.75, Math.PI + 0.75);
  arc('#59d6a0', 1.5, x, y - r, r * 1.15, 0.85, Math.PI - 0.85);
  arc('#59d6a0', 1.5, x, y + r, r * 1.15, Math.PI + 0.85, -0.85);
  circ(x, y, r * 0.25, '#fff3b0');
};
// 胸前的大红花和绸带
const redSilk = () => {
  line(RED, 5.5, -17, 1, -9, 9, 0, 11, 9, 9, 17, 1);
  poly(RED, -3, 11, -13, 24, -7, 23, -5, 26, 1, 14);
  poly(RED, 3, 11, 13, 24, 7, 23, 5, 26, -1, 14);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    circ(Math.cos(a) * 5.5, 12 + Math.sin(a) * 5, 3.6, i % 2 ? '#e8453c' : RED);
  }
  circ(0, 12, 3.4, GOLD);
};

// ---------- 爆竹精：引信和火星一根不少，都是皱眉瞪眼的小方脸 ----------
const boomFuse = () => {
  line('#7a5a3a', 2.5, 0, -14, 4, -21);
  circ(5, -22, 3.4, '#ffdf5e');
};
const boomFeet = () => {
  rect(INK, -8, 16, 6, 5, 2);
  rect(INK, 2, 16, 6, 5, 2);
};
const boomFace = (y = 0) => {
  line(INK, 2.5, -8, y - 6, -3, y - 3);
  line(INK, 2.5, 8, y - 6, 3, y - 3);
  circ(-4, y - 1, 2.4, INK);
  circ(4, y - 1, 2.4, INK);
  ell(0, y + 5, 3.5, 2.5, INK);
};
const boomTube = (body, band, w = 22) => {
  rect(body, -w / 2, -14, w, 30, 5);
  rect(band, -w / 2, -14, w, 5, 2);
  rect(band, -w / 2, 10, w, 5, 2);
};
const boomSkin = fn =>
  sprite(34, 48, () => {
    boomFeet();
    fn();
  });

export const SKIN2 = {
  ghost: [
    SP.ghost,
    // 宫灯
    ghostSkin(() => palaceLamp('#7a3b1c', '#ffdf8a', '#e9a93a', GOLD, '#e8453c')),
    // 鲤鱼灯
    ghostSkin(() => {
      ghostHang();
      ghostTassel('#e8453c');
      poly('#e8453c', -9, -4, -20, -15, -17, -4, -20, 7);
      line(GOLD, 1.4, -18, -11, -12, -5);
      line(GOLD, 1.4, -18, 3, -12, -3);
      poly('#e8453c', -9, -13, 1, -21, 8, -13);
      ell(1, -4, 14.5, 13, '#f5862a');
      ell(2, 3, 11, 5.5, '#ffd27a');
      for (const [x, y] of [
        [-9, -9],
        [-9, -1],
        [-5, -5],
        [-5, 3],
      ])
        arc('#ffd75e', 1.5, x, y, 3.6, 1.7, 4.6);
      poly('#e8453c', -3, 6, -8, 13, 3, 9);
      rect(GOLD, -8, 8, 16, 4, 1);
      ghostFace(-7);
    }),
    // 兔子灯：长耳朵，底下两个小轮子
    ghostSkin(() => {
      ghostHang('');
      for (const s of [-1, 1]) {
        ell(s * 9, -16, 4.6, 10, '#fff4ee', s * 0.35);
        ell(s * 9, -16, 2.2, 7, '#ff9db4', s * 0.35);
      }
      ell(0, -3, 15, 12, '#fff4ee');
      for (const s of [-1, 1]) circ(s * 10.5, 0, 2.8, '#ffb3c4');
      ghostFace(-6);
      poly(RED, -12, 8, 12, 8, 14, 13, -14, 13);
      line(GOLD, 1.4, -12, 10.5, 12, 10.5);
      for (const s of [-1, 1]) {
        circ(s * 9, 16, 5, '#a86a10');
        circ(s * 9, 16, 3.2, GOLD);
        circ(s * 9, 16, 1.2, INK);
      }
      line('#e8453c', 2, 0, 13, 0, 21);
    }),
    // 莲花灯
    ghostSkin(() => {
      ghostHang();
      ghostTassel('#3f9e5a');
      ell(0, -5, 11.5, 11, '#ffe9a0');
      ghostFace(-7);
      for (const s of [-1, 1]) {
        poly('#e0558a', s * 6, 8, s * 18, -9, s * 17, 4, s * 12, 10);
        poly('#f47fae', s * 2, 9, s * 13, -3, s * 13, 6, s * 7, 11);
      }
      poly('#ff9fc4', 0, 2, 6, 7, 3, 11, -3, 11, -6, 7);
      poly('#3f9e5a', -13, 9, 13, 9, 8, 14, -8, 14);
    }),
    // 冬瓜灯
    ghostSkin(() => {
      ghostHang('');
      ghostTassel('#e8453c');
      ell(0, -2, 13.5, 16, '#5fa83c');
      for (const s of [-1, 1]) {
        line('#3f7f27', 2, s * 6, -15, s * 10.5, -6, s * 10, 4, s * 5, 12);
        circ(s * 7, 8, 0.9, '#d8f0b0');
        circ(s * 11, -2, 0.9, '#d8f0b0');
      }
      rect('#3f7f27', -4, -20, 8, 4, 2);
      swirl('#3f7f27', 1.6, 7, -18, 3.5);
      rect(GOLD, -7, 11, 14, 3.5, 1);
      ghostFace(-5);
    }),
  ],
  stone: [
    SP.stone,
    // 披红绸
    stoneSkin(() => {
      greyStone();
      redSilk();
    }),
    // 爪子踩绣球
    stoneSkin(() => {
      stoneBody('#7a7368', '#a39a8a', '#c2b9a6', '#5e574c');
      silkBall(10, 15, 10.5);
      ell(12, 6.5, 8, 5, '#5e574c');
      ell(12, 6, 7, 4.2, '#d8d0bd');
      for (const x of [9, 12, 15]) line('#5e574c', 1.2, x, 7, x, 10);
    }),
    // 戴瓜皮帽，系红领结
    stoneSkin(() => {
      greyStone();
      g.save();
      g.translate(0, -10.5);
      g.scale(1.25, 1);
      melonCap();
      g.restore();
      poly(RED, 0, 10, -10, 5, -10, 16);
      poly(RED, 0, 10, 10, 5, 10, 16);
      circ(0, 10.5, 3, GOLD);
    }),
    // 汉白玉，嘴里叼元宝
    stoneSkin(() => {
      stoneBody('#c9bfae', '#e6ddcb', '#f8f2e4', '#a39682', '#d8323c');
      skinIngot(0, 4, 1.15);
      for (const s of [-1, 1]) circ(s * 12.5, -3, 2.6, '#ffb3a8');
      circ(0, -23, 2.8, '#3fbf8f');
    }),
    // 青石，脖子上挂铜铃
    stoneSkin(() => {
      stoneBody('#3f6b63', '#568a7e', '#74a99a', '#2c4f49', '#ffd75e');
      line(RED, 4, -15, 4, -8, 9, 0, 10, 8, 9, 15, 4);
      ell(0, 14, 7, 6.5, GOLD);
      rect(GOLD, -8, 17, 16, 4, 2);
      line('#a86a10', 1.4, -6, 14, 6, 14);
      circ(0, 22, 2.4, '#a86a10');
      circ(-2.6, 12, 1.4, '#fff3b0');
    }),
  ],
  bomber: [
    SP.bomber,
    // 二踢脚：一绿一红两节，拦腰扎着麻绳
    boomSkin(() => {
      boomFuse();
      rect('#2f9e5a', -10.5, -14, 21, 23, 4);
      rect(GOLD, -10.5, -14, 21, 4.5, 2);
      rect('#e23b3a', -10.5, 8, 21, 9, 3);
      rect(GOLD, -10.5, 13.5, 21, 3, 1.5);
      rect('#e8c48a', -12.5, 6, 25, 5, 2);
      for (const x of [-7, -2, 3, 8]) line('#8a6a3a', 1.2, x - 2, 6.5, x, 10.5);
      boomFace(-2);
    }),
    // 窜天猴：尖顶帽、招风耳，背后拖根竹签
    boomSkin(() => {
      line('#c8a06a', 2.6, -7, 12, -15, 23);
      for (const s of [-1, 1]) {
        circ(s * 12, -1, 5, '#8a4b2a');
        circ(s * 12, -1, 2.6, '#f2c9a0');
      }
      boomTube('#5a55c9', GOLD);
      ell(0, 0, 9.5, 8.5, '#f2c9a0');
      boomFace();
      poly(RED, -12, -9, 0, -20, 12, -9);
      line(GOLD, 2.4, -11, -9.5, 11, -9.5);
      boomFuse();
    }),
    // 肚子上贴“春”
    withFu(34, 48, m => {
      boomFeet();
      boomFuse();
      boomTube('#f5921f', RED);
      boomFace(-4);
      fuSign(0, 9.5, 6.5, m, '春');
    }),
    // 麻雷子：矮胖圆桶，扎红头带
    boomSkin(() => {
      boomFuse();
      rect('#8d3fa8', -13.5, -13, 27, 29, 10);
      line('#c98ae0', 2, -11, 11, 11, 11);
      for (const x of [-7, 0, 7]) circ(x, 13.5, 1.5, GOLD);
      rect(RED, -14, -12, 28, 5.5, 2);
      poly(RED, -12, -11, -19, -15, -17, -9);
      poly(RED, -12, -8, -18, -2, -12, -4);
      circ(0, -9.3, 2.2, GOLD);
      boomFace(1);
    }),
    // 身上挂着两串小鞭
    boomSkin(() => {
      boomFuse();
      boomTube('#178f86', GOLD);
      boomFace();
      for (const s of [-1, 1]) {
        line(GOLD, 1.4, s * 9, -11, s * 14, -6, s * 14, 12);
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(s * 14, -4 + i * 5);
          g.rotate(s * (i % 2 ? 0.6 : -0.6));
          rect(RED, -4, -2, 8, 4, 1);
          rect('#ffd75e', -4, -2, 2, 4);
          g.restore();
        }
      }
    }),
  ],
};

// 稀有金款
export const SKIN_RARE2 = {
  ghost: ghostSkin(() => {
    palaceLamp('#d99a0c', '#fff0a0', '#ffcc2e', RED, RED);
    skinIngot(0, -18, 0.6);
    skinTwinkle(-14, 14, 5);
    skinTwinkle(15, -1, 4);
    skinTwinkle(11, 19, 3);
  }),
  stone: stoneSkin(() => {
    stoneBody('#c98a0c', '#f0b429', '#ffd23f', '#a86a10');
    redSilk();
    skinIngot(0, -24, 0.8);
    skinTwinkle(-21, -16, 6);
    skinTwinkle(21, -1, 4.5);
    skinTwinkle(17, 19, 3.5);
  }),
  bomber: boomSkin(() => {
    boomFuse();
    boomTube('#ffcc2e', RED);
    line('#fff3b0', 2, -7, -6, -7, 6);
    boomFace();
    skinTwinkle(-13, -15, 5.5);
    skinTwinkle(14, -2, 4.5);
    skinTwinkle(-12, 13, 3.5);
  }),
};

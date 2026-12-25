// 胆小鬼、倒霉鬼、赌鬼、酒鬼、瞌睡鬼、小气鬼的贴纸，动作画面在 foes-1-draw.ts。
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';

// 字单独处理：朝左时整张贴纸会翻过来，m=-1 的那张先把字写反
const faText = (s: string, x: number, y: number, px: number, c: string, m: number, rot = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(m, 1);
  g.fillStyle = c;
  g.font = `700 ${px}px "Ma Shan Zheng",KaiTi,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, 0, 0.5);
  g.restore();
};
const faTwo = (w: number, h: number, fn: (m: number) => void) => ({
  ...sprite(w, h, () => fn(1)),
  l: sprite(w, h, () => fn(-1)),
});
// 填一条闭合曲线：起点，后面每六个数是一段贝塞尔
const faBlob = (c: string, x: number, y: number, ...p: number[]) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  g.closePath();
  g.fill();
};
// 水滴：尖头朝上，汗、泪、鼻涕都用它
const faDrop = (x: number, y: number, r: number, c = '#63b6f2') => {
  circ(x, y, r, c);
  poly(c, x - r * 0.9, y - r * 0.4, x, y - r * 2.4, x + r * 0.9, y - r * 0.4);
  circ(x - r * 0.3, y - r * 0.2, r * 0.3, '#fff');
};

// ---------- 胆小鬼：淡紫白的小鬼火，举着凶面具壮胆 ----------
const FA_PALE = '#dde0ff',
  FA_PALE2 = '#9a9fdc';
// 红脸獠牙的纸面具
const faMask = (x: number, y: number, rot: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(k, k);
  poly(GOLD, -10, -6, -12, -15, -4, -10);
  poly(GOLD, 10, -6, 12, -15, 4, -10);
  ell(0, 0, 12.5, 11, '#d8262e');
  for (const s of [-1, 1]) {
    poly('#fff', s * 2, -2, s * 9.5, -6, s * 7.5, 0.5);
    circ(s * 5.5, -2, 1.6, INK);
    line(GOLD, 2.2, s * 1.5, -5, s * 9.5, -9);
  }
  rect(INK, -7.5, 3, 15, 5.5, 2.5);
  poly('#fff', -6.5, 3, -4.5, 7.5, -2.5, 3);
  poly('#fff', 6.5, 3, 4.5, 7.5, 2.5, 3);
  g.restore();
};
const faHorns = (y: number, droop: number) => {
  for (const s of [-1, 1]) poly(FA_PALE2, s * 4, y + 2, s * (13 + droop), y - 8 + droop * 1.6, s * 12, y + 5);
};
const faCoward = () => {
  faHorns(-19, 2);
  // 身子拖一条卷卷的鬼尾巴
  faBlob(
    FA_PALE,
    0,
    -24,
    15,
    -24,
    19,
    -10,
    17,
    3,
    16,
    14,
    8,
    17,
    6,
    19,
    3,
    27,
    12,
    28,
    15,
    22,
    16,
    32,
    -2,
    33,
    -6,
    23,
    -9,
    16,
    -18,
    16,
    -17,
    3,
    -19,
    -10,
    -15,
    -24,
    0,
    -24,
  );
  swirl(FA_PALE2, 1.6, 8, 24, 3.4);
  // 含泪的大眼睛和八字眉
  for (const x of [-5, 8]) {
    circ(x, -10, 5.8, '#fff');
    circ(x + 1, -9, 3.4, INK);
    circ(x - 0.2, -10.6, 1.4, '#fff');
    circ(x + 2.3, -7.8, 0.8, '#fff');
  }
  line(INK, 1.8, -10, -16, -3, -19.5);
  line(INK, 1.8, 13, -16, 6, -19.5);
  faDrop(16, -6, 2.6);
  ell(12, -2, 3, 1.8, '#f2a0bc');
  // 面具举在下巴前，只敢从后面偷看
  line('#a9713f', 3, -5, 8, -9, 25);
  faMask(-4, 7, -0.16);
  for (const [x, y] of [
    [-13, 17],
    [8, 11],
  ])
    circ(x, y, 4, FA_PALE);
  // 发抖的线
  for (const s of [-1, 1]) {
    arc(FA_PALE2, 1.8, s * 17, 1, 6, s > 0 ? -0.6 : 2.54, s > 0 ? 0.6 : 3.74);
    arc(FA_PALE2, 1.5, s * 20, 1, 7, s > 0 ? -0.45 : 2.69, s > 0 ? 0.45 : 3.59);
  }
};
const faCower = () => {
  faMask(15, 22, 0.75, 0.62);
  faHorns(-7, 5);
  // 缩成一团
  faBlob(
    FA_PALE,
    0,
    -10,
    16,
    -10,
    21,
    4,
    20,
    14,
    20,
    27,
    8,
    27,
    0,
    26,
    -10,
    28,
    -17,
    24,
    -23,
    30,
    -28,
    22,
    -21,
    17,
    -20,
    0,
    -14,
    -10,
    0,
    -10,
  );
  // 紧闭的眼睛和打颤的嘴
  line(INK, 2.2, -11, 2, -5, 5, -11, 8);
  line(INK, 2.2, 11, 2, 5, 5, 11, 8);
  line(INK, 1.8, -6, 15, -3, 12.5, 0, 15, 3, 12.5, 6, 15);
  ell(-13, 12, 3, 1.8, '#f2a0bc');
  ell(13, 12, 3, 1.8, '#f2a0bc');
  // 两只手抱住脑袋
  for (const s of [-1, 1]) {
    line(FA_PALE2, 9, s * 17, 11, s * 19, -2, s * 8, -8);
    line(FA_PALE, 5.5, s * 17, 11, s * 19, -2, s * 8, -8);
    circ(s * 7, -8, 5.6, FA_PALE);
    arc(FA_PALE2, 1.6, s * 7, -8, 5.6, 0, 7);
  }
  faDrop(-17, -13, 3.4);
  faDrop(16, -16, 2.6);
  for (const x of [-7, 0, 7]) line(FA_PALE2, 2, x, -17, x * 1.4, -23);
};
const faBrave = () => {
  // 身后的冲劲
  for (const [y, x] of [
    [-6, -19],
    [5, -17],
    [15, -20],
  ])
    line(FA_PALE2, 2.4, x - 7, y, x, y);
  g.save();
  g.rotate(0.16);
  faBlob(
    FA_PALE,
    2,
    -19,
    17,
    -19,
    21,
    -5,
    18,
    6,
    15,
    18,
    6,
    18,
    0,
    20,
    -6,
    22,
    -6,
    29,
    -18,
    24,
    -12,
    23,
    -13,
    18,
    -13,
    12,
    -17,
    4,
    -17,
    -9,
    -13,
    -19,
    2,
    -19,
  );
  // 面具推到头顶
  faMask(1, -21, -0.1, 0.82);
  rect(RED, -14, -13.5, 31, 4.5, 2);
  poly(RED, -13, -12, -23, -17, -20, -11, -24, -7, -13, -9);
  // 瞪圆了，眼角还挂着泪
  for (const x of [-2, 11]) {
    circ(x, -2, 5, '#fff');
    circ(x + 1.6, -1.6, 2.7, INK);
    circ(x + 0.8, -2.8, 1, '#fff');
  }
  line(INK, 2.6, -7, -9, 2, -5.5);
  line(INK, 2.6, 16, -9, 7, -5.5);
  faDrop(-8, 2, 2);
  ell(6, 9, 5.5, 6, INK);
  ell(6, 12, 3.6, 2.6, '#f27a8a');
  rect('#fff', 3, 3.4, 3, 3.2, 0.8);
  // 攥紧的小拳头
  for (const [x, y] of [
    [-12, 9],
    [18, 7],
  ]) {
    line(FA_PALE2, 7, x > 0 ? 12 : -8, 10, x, y);
    circ(x, y, 5.2, FA_PALE);
    arc(FA_PALE2, 1.6, x, y, 5.2, -0.8, 2.4);
  }
  g.restore();
};

// ---------- 倒霉鬼：让人想抱抱的小可怜，头顶跟着一朵小乌云 ----------
// 水汪汪的大眼睛
const faPuppy = (x: number, y: number, r: number) => {
  circ(x, y, r, INK);
  circ(x - r * 0.3, y - r * 0.36, r * 0.4, '#fff');
  circ(x + r * 0.34, y + r * 0.34, r * 0.2, '#fff');
  arc('#bfeaff', 1.3, x, y, r * 0.72, 0.9, 2.2);
};
// 贴歪的福
const faFu = (x: number, y: number, k: number, rot: number, m: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  poly(RED, 0, -k, k, 0, 0, k, -k, 0);
  line(GOLD, 1, 0, -k + 2.4, k - 2.4, 0, 0, k - 2.4, -k + 2.4, 0, 0, -k + 2.4);
  g.restore();
  faText('福', x, y, k * 1.05, '#ffe9a8', m, rot * m);
};
// 圆滚滚的云，带一张小脸
const faCloud = (x: number, y: number, c: string, hi: string, sleep: boolean) => {
  for (const [dx, dy, r] of [
    [-11, 2, 6.5],
    [-4, -3, 8.5],
    [6, -2, 8],
    [12, 3, 5.5],
  ])
    circ(x + dx, y + dy, r, c);
  rect(c, x - 14, y + 1, 29, 8, 4);
  arc(hi, 2.2, x - 4, y - 3, 5.6, 3.5, 5);
  for (const s of [-1, 1]) {
    if (sleep) arc(INK, 1.4, x + s * 4.5, y + 1, 2.2, 0.3, 2.85);
    else circ(x + s * 4.5, y + 1.5, 1.6, INK);
    ell(x + s * 8.5, y + 4.5, 2.2, 1.4, '#ff9fb4');
  }
  arc(INK, 1.3, x, y + 6, 2, 3.6, 5.8);
};
// 甲：青瓷色的圆团子，两只手把福字抱在怀里
const faJinx = (m: number) => {
  const skin = '#93ddd3',
    dark = '#4aa59f';
  for (const s of [-1, 1]) ell(s * 9, 27, 7, 4, dark);
  // 小圆角
  for (const s of [-1, 1]) {
    ell(s * 18, -10, 4.2, 7, '#ffe6b0', s * 0.75);
  }
  faBlob(
    skin,
    0,
    -15,
    16,
    -15,
    23,
    -2,
    23,
    10,
    23,
    25,
    13,
    28,
    0,
    28,
    -13,
    28,
    -23,
    25,
    -23,
    10,
    -23,
    -2,
    -16,
    -15,
    0,
    -15,
  );
  ell(0, 19, 13, 8, '#d9f6ee');
  faPuppy(-8.5, -1, 5.6);
  faPuppy(8.5, -1, 5.6);
  // 委屈的眉毛和小嘴
  line(dark, 1.6, -13, -8, -7, -10.5);
  line(dark, 1.6, 13, -8, 7, -10.5);
  arc(INK, 1.8, 0, 11, 3, 3.7, 5.72);
  for (const s of [-1, 1]) ell(s * 15, 6, 4.2, 2.6, '#ff9fb4');
  faFu(0.5, 19, 9.5, -0.24, m);
  for (const s of [-1, 1]) {
    circ(s * 11, 18, 4.6, skin);
    arc(dark, 1.3, s * 11, 18, 4.6, s > 0 ? 1.4 : -0.6, s > 0 ? 3.8 : 1.8);
  }
  faCloud(1, -27, '#8e93bd', '#c3c7e6', false);
  faDrop(-18, -10, 2.2);
  faDrop(19, -13, 1.7);
};
// 乙：奶黄色的垂耳小鬼，乌云像宠物一样趴在头上打盹，他抬眼望着
const faJinxB = (m: number) => {
  const skin = '#ffe096',
    dark = '#d99a3e';
  for (const s of [-1, 1]) ell(s * 9, 27, 7.5, 4, dark);
  faBlob(
    skin,
    0,
    -14,
    13,
    -14,
    20,
    -6,
    20,
    4,
    20,
    10,
    14,
    13,
    13,
    14,
    19,
    19,
    18,
    29,
    0,
    28,
    -18,
    29,
    -19,
    19,
    -13,
    14,
    -14,
    13,
    -20,
    10,
    -20,
    4,
    -20,
    -6,
    -13,
    -14,
    0,
    -14,
  );
  // 软软的垂耳朵
  for (const s of [-1, 1]) {
    ell(s * 21, 2, 5.5, 12, dark, -s * 0.45);
    ell(s * 21, 3, 2.8, 8, '#ffc0a8', -s * 0.45);
  }
  faPuppy(-7.5, -1, 5.4);
  faPuppy(7.5, -1, 5.4);
  circ(-5.6, -3.4, 1.2, '#fff');
  circ(9.4, -3.4, 1.2, '#fff');
  // 抿着的波浪小嘴
  ell(0, 8, 2, 2.3, INK);
  circ(-0.6, 7.3, 0.7, '#ff9c8c');
  for (const s of [-1, 1]) ell(s * 13, 5, 4, 2.5, '#ff9c8c');
  faFu(-1, 19.5, 8.5, 0.28, m);
  circ(-12, 17, 4.2, skin);
  circ(11, 18, 4.2, skin);
  arc(dark, 1.3, -12, 17, 4.2, -0.6, 1.8);
  arc(dark, 1.3, 11, 18, 4.2, 1.4, 3.8);
  faCloud(2, -22, '#a9a4cf', '#dcd8f2', true);
  faDrop(20, -12, 2.4);
};

// ---------- 赌鬼：翠绿小鬼抱着大骰子 ----------
const faDice = () => {
  const skin = '#35b873',
    dark = '#1f7f52';
  // 脚
  for (const s of [-1, 1]) ell(s * 10, 27, 7.5, 4, dark);
  // 尖耳朵和独角
  for (const s of [-1, 1]) poly(skin, s * 11, -17, s * 26, -20, s * 13, -6);
  poly(GOLD, -5, -24, 1, -35, 5, -23);
  ell(0, -12, 16, 14.5, skin);
  // 歪戴的红头巾
  line(RED, 4.5, -14.5, -19, -4, -23.5, 14, -20);
  poly(RED, -13, -20, -23, -27, -21, -20, -25, -17, -13, -16);
  // 一大一小的眼睛，亮晶晶
  circ(-6, -13, 5.8, '#fff');
  circ(7, -13, 4.6, '#fff');
  for (const [x, r] of [
    [-5, 3],
    [7, 2.4],
  ]) {
    circ(x, -12.4, r, INK);
    circ(x - 0.9, -13.6, 1.1, '#fff');
  }
  line(INK, 1.8, -12, -20, -2, -20.5);
  line(INK, 1.8, 3, -17.5, 11, -20.5);
  // 坏笑、金牙、舔嘴
  faBlob(INK, -8, -6, -2, -4, 4, -4, 10, -8, 8, 2, -4, 3, -8, -6);
  rect(GOLD, -4.5, -5, 3.6, 3.6, 0.6);
  ell(5, -1.5, 3.4, 2.6, '#ff7a8a');
  // 大骰子：正面四个红点，外加顶面和侧面
  poly('#fffaf0', -18, 2, -12, -3, 20, -3, 14, 2);
  poly('#d8ccb4', 14, 2, 20, -3, 20, 20, 14, 27);
  rect('#fff', -18, 2, 32, 26, 4);
  for (const x of [-10, 6]) for (const y of [8.5, 21]) circ(x, y, 4.4, RED);
  ell(1, -0.5, 3, 1.4, INK);
  // 两只手扒住骰子
  for (const s of [-1, 1]) {
    const x = s < 0 ? -19 : 16;
    ell(x, 11, 5, 6, skin);
    for (const y of [8, 11.5, 15]) line(dark, 1.2, x - s * 1, y, x - s * 4, y);
  }
  // 手痒
  line(GOLD, 2, -23, 0, -26, -3);
  line(GOLD, 2, -24, 5, -28, 5);
};

// ---------- 酒鬼：红脸蛋，抱着大酒葫芦打晃 ----------
const faGourd = () => {
  g.save();
  g.translate(12, 9);
  g.rotate(0.3);
  circ(0, 8, 13, '#eda526');
  circ(0, -9, 8.5, '#eda526');
  ell(-5, 4, 3, 5.5, '#ffd873', 0.5);
  ell(-3, -11, 1.8, 3, '#ffd873', 0.5);
  rect('#8a4b2a', -3, -22, 6, 7, 2);
  rect(RED, -7.5, -3, 15, 4, 2);
  line(RED, 2.4, 6, -1, 11, 4, 10, 10);
  g.restore();
};
const faDrunk = () => {
  const skin = '#f58a6c',
    dark = '#c4533f';
  // 左右拌蒜的脚
  line(dark, 6, -7, 17, 2, 26);
  line(dark, 6, 3, 17, -12, 25);
  ell(5, 28, 7, 3.6, INK);
  ell(-15, 26, 7, 3.6, INK, -0.5);
  g.save();
  g.rotate(-0.17);
  // 敞怀的短褂和圆肚皮
  faBlob('#8a5a9e', -3, 0, 12, 0, 17, 12, 13, 21, 6, 25, -14, 25, -20, 20, -22, 10, -16, 0, -3, 0);
  ell(-6, 13, 8, 9, '#ffd2b4');
  circ(-6, 16, 1.2, dark);
  // 尖耳朵、双角、冲天小辫
  for (const s of [-1, 1]) {
    poly(skin, -4 + s * 13, -16, -4 + s * 25, -12, -4 + s * 14, -5);
    poly('#fff3da', -4 + s * 5, -24, -4 + s * 10, -34, -4 + s * 12, -20);
  }
  line(INK, 3, -4, -24, -3, -31, 2, -33);
  ell(-4, -12, 17, 15, skin);
  // 一只眼转圈，一只眼眯着
  circ(-10, -14, 5, '#fff');
  swirl(INK, 1.4, -10, -14, 4);
  arc(INK, 2.2, 2, -12, 4, 3.5, 5.9);
  // 大红脸蛋和红鼻头
  for (const x of [-15, 7]) {
    ell(x, -7, 5, 3.6, '#e8453c');
    line('#ffc0b0', 1.2, x - 2, -6, x - 0.5, -8.5);
    line('#ffc0b0', 1.2, x + 1, -6, x + 2.5, -8.5);
  }
  circ(-3, -9, 3, '#e0352c');
  circ(-4, -10, 0.9, '#ffd0c4');
  // 咧着的波浪嘴
  faBlob(INK, -10, -4, -6, -1, -3, -6, 3, -5, 4, 5, -9, 6, -10, -4);
  ell(-3, 0.5, 3, 1.8, '#ff9a9a');
  g.restore();
  faGourd();
  // 抱葫芦的手
  line(skin, 6, -12, 8, -3, 17, 6, 15);
  circ(7, 15, 4.2, skin);
  circ(20, 7, 4.2, skin);
  // 酒嗝泡泡
  for (const [x, y, r] of [
    [14, -17, 3.6],
    [20, -26, 4.6],
    [12, -30, 2.2],
  ]) {
    circ(x, y, r, '#ffe9a0');
    arc('#c98a20', 1.4, x, y, r, 0, 7);
    circ(x - r * 0.35, y - r * 0.35, r * 0.25, '#fff');
  }
};

// ---------- 瞌睡鬼：粉团子，长睡帽，抱着枕头 ----------
const faSleepy = (m: number) => {
  const skin = '#ffb3c6',
    dark = '#d9708f',
    cap = '#3f6fd1';
  for (const s of [-1, 1]) ell(s * 10, 27, 8, 4, dark);
  // 身子和脑袋连成一团，歪向一边打盹
  g.save();
  g.rotate(0.12);
  faBlob(
    skin,
    0,
    -18,
    16,
    -18,
    20,
    -4,
    19,
    6,
    24,
    30,
    10,
    29,
    0,
    28,
    -18,
    30,
    -25,
    24,
    -19,
    6,
    -20,
    -6,
    -15,
    -18,
    0,
    -18,
  );
  // 长睡帽垂到一边，毛球快掉到肩上
  faBlob(
    cap,
    -16,
    -12,
    -16,
    -30,
    4,
    -34,
    12,
    -28,
    22,
    -25,
    28,
    -14,
    27,
    -2,
    22,
    -3,
    20,
    -10,
    14,
    -13,
    4,
    -18,
    -8,
    -16,
    -16,
    -12,
  );
  line('#fff', 2.4, -9, -25, -3, -18);
  line('#fff', 2.4, 3, -30, 8, -20);
  line('#fff', 2.4, 17, -23, 19, -12);
  line('#fff', 5, -16, -12, -6, -17, 4, -17.5, 15, -12);
  circ(25.5, 1, 5.5, '#fff');
  // 眼睛合成两道弧
  for (const x of [-7, 7]) {
    arc(INK, 2.2, x, -8, 4.4, 0.35, 2.8);
    line(INK, 1.2, x - 4, -5.5, x - 5.5, -4);
    ell(x * 1.8, -1, 3.4, 2, '#ff7f9f');
  }
  ell(-1, 3, 2.8, 3.6, INK);
  // 鼻涕泡
  g.globalAlpha = 0.92;
  circ(7.5, 1.5, 5.6, '#bfe6ff');
  g.globalAlpha = 1;
  arc('#4d9bd6', 1.3, 7.5, 1.5, 5.6, 0, 7);
  circ(5.6, -0.6, 1.5, '#fff');
  g.restore();
  // 打了补丁的枕头
  g.save();
  g.translate(-3, 17);
  g.rotate(-0.13);
  faBlob(
    '#fff6e0',
    -17,
    -9,
    -6,
    -5,
    6,
    -5,
    17,
    -9,
    13,
    -2,
    13,
    3,
    18,
    10,
    6,
    6,
    -6,
    6,
    -18,
    10,
    -13,
    3,
    -13,
    -2,
    -17,
    -9,
  );
  g.strokeStyle = '#c99a5c';
  g.lineWidth = 1.8;
  g.stroke();
  for (const [x, y] of [
    [-17, -9],
    [17, -9],
    [18, 10],
    [-18, 10],
  ])
    circ(x, y, 2, '#e8b04a');
  rect(RED, 4, -3, 8, 8, 1.5);
  line('#ffe08a', 1, 5.5, -1.5, 10.5, 3.5);
  line('#ffe08a', 1, 10.5, -1.5, 5.5, 3.5);
  g.restore();
  circ(-17, 13, 4.4, skin);
  circ(14, 11, 4.4, skin);
  faText('Z', -17, -23, 9, cap, m, -0.2 * m);
  faText('Z', -23, -31, 12, cap, m, -0.2 * m);
};

// ---------- 小气鬼：瓜皮帽、八字胡，钱袋抱得死紧 ----------
const FA_OLIVE = '#c3cc4e',
  FA_OLIVE2 = '#848d24',
  FA_ROBE = '#2d4a78';
const faCoinOne = (x: number, y: number, r: number, squash = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(squash, 1);
  circ(0, 0, r, '#a86a10');
  circ(0, 0, r - 1.1, '#ffc93a');
  rect('#7a4a08', -r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
  g.restore();
};
const faSack = (x: number, y: number, rot: number, m: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  poly('#b97f3c', -8, -14, -11, -20, -4, -17, 0, -19, 4, -17, 11, -20, 8, -14);
  faBlob('#d59a4e', -7, -14, -22, -6, -22, 15, 0, 15, 22, 15, 22, -6, 7, -14);
  line(RED, 3.6, -8, -14, 8, -14);
  line(RED, 2, 7, -14, 12, -8);
  circ(0, 1, 8.5, '#fff0c8');
  g.restore();
  faText('钱', x - Math.sin(rot), y + Math.cos(rot), 13, '#b01c30', m, rot * m);
};
const faMiserHead = (x: number, y: number, run: boolean) => {
  g.save();
  g.translate(x, y);
  for (const s of [-1, 1]) {
    poly(FA_OLIVE, s * 11, -5, s * 27, -12, s * 14, 6);
    poly('#e8a070', s * 14, -3, s * 22, -7, s * 14, 2);
  }
  ell(0, 0, 16, 13.5, FA_OLIVE);
  // 瓜皮帽
  g.fillStyle = '#272432';
  g.beginPath();
  g.ellipse(0, -7, 13.5, 12, 0, Math.PI, 0);
  g.fill();
  rect(RED, -14.5, -9, 29, 4, 2);
  circ(0, -20, 3.6, RED);
  line('#5a556e', 1.2, -5, -17, -7, -9);
  line('#5a556e', 1.2, 5, -17, 7, -9);
  if (run) {
    // 吓得眼珠缩成点
    for (const s of [-1, 1]) {
      circ(s * 6, 0, 5, '#fff');
      circ(s * 6 - 1, 0.5, 1.7, INK);
      line(INK, 1.8, s * 2.5, -4.6, s * 10, -5.4);
    }
    ell(0, 9, 4.6, 4, INK);
    rect('#fff', -2.5, 5.4, 5, 2.4, 0.6);
  } else {
    // 眯着眼斜着瞄人，提防着
    for (const s of [-1, 1]) {
      ell(s * 6, 0, 4.8, 3.4, '#fff');
      circ(s * 6 + 2.4, 0.4, 2.2, INK);
      line(INK, 2.4, s * 1.5, -2, s * 11, -4.6);
    }
    line(INK, 2, -3, 10, 0, 8.6, 3, 10);
  }
  circ(0, 4.5, 2, FA_OLIVE2);
  // 两撇细胡子
  for (const s of [-1, 1]) line(INK, 1.6, s * 2, 6.6, s * 8, 7.6, s * 12, 5, s * 11, 3);
  g.restore();
};
const faHand = (x: number, y: number) => {
  circ(x, y, 4.6, FA_OLIVE);
  for (const d of [-2, 1.2]) line(FA_OLIVE2, 1.1, x - 3, y + d, x + 2, y + d + 0.6);
};
const faMiser = (m: number) => {
  for (const s of [-1, 1]) ell(s * 10, 27, 8, 4, INK);
  faBlob(FA_ROBE, 0, -6, 15, -6, 23, 12, 20, 27, 8, 29, -8, 29, -20, 27, -23, 12, -15, -6, 0, -6);
  for (const s of [-1, 1]) circ(s * 17, 22, 2.6, GOLD);
  faMiserHead(0, -14, false);
  faSack(0, 17, 0, m);
  // 两条袖子把钱袋箍住
  for (const s of [-1, 1]) {
    line(FA_ROBE, 8, s * 18, 6, s * 20, 15, s * 12, 18);
    line(GOLD, 2.4, s * 14.5, 14, s * 15.5, 21);
    faHand(s * 11, 18);
  }
  // 指缝里漏钱
  faCoinOne(17, 26, 3.8);
  faCoinOne(22, 17, 3, 0.6);
  faCoinOne(-20, 28, 3.2, 0.75);
};
const faMiserRun = (m: number) => {
  // 往后甩的钱
  faCoinOne(-23, 7, 4, 0.7);
  faCoinOne(-19, 19, 3.4);
  faCoinOne(-24, 27, 2.8, 0.6);
  line('#e8dcc0', 2, -25, -6, -18, -6);
  line('#e8dcc0', 2, -24, -1, -19, -1);
  // 大步迈开
  line(FA_OLIVE2, 6, -5, 17, -15, 24);
  line(FA_OLIVE2, 6, 7, 17, 17, 22);
  ell(-16, 25, 7.5, 3.8, INK, 0.6);
  ell(19, 24, 7.5, 3.8, INK, -0.4);
  faBlob(FA_ROBE, 6, -6, 18, -2, 16, 14, 10, 20, -2, 24, -12, 22, -20, 16, -12, 10, -8, -4, 6, -6);
  faMiserHead(3, -15, true);
  faSack(7, 16, 0.22, m);
  line(FA_ROBE, 8, -10, 5, -13, 18, -7, 19);
  faHand(-6, 19);
  faHand(21, 7);
  faDrop(-15, -18, 3.2);
  faDrop(-20, -11, 2.2);
};

// 整张挪到正中、按需缩小一点，留出纸边
const faFit =
  (dx: number, dy: number, k: number, fn: (m: number) => void) =>
  (m = 1) => {
    g.scale(k, k);
    g.translate(dx, dy);
    fn(m);
  };
Object.assign(SP, {
  coward: sprite(56, 58, faFit(0, -3, 0.98, faCoward)),
  cowardCower: sprite(56, 58, faFit(0, -3, 0.98, faCower)),
  cowardBrave: sprite(56, 58, faFit(3, 5, 0.98, faBrave)),
  jinx: faTwo(54, 62, faFit(0, 2.5, 0.92, faJinx)),
  jinxB: faTwo(54, 62, faFit(0, 1, 0.96, faJinxB)),
  dice: sprite(54, 62, faFit(2, 2, 0.93, faDice)),
  drunk: sprite(54, 62, faFit(2.5, 1.5, 0.92, faDrunk)),
  sleepy: faTwo(54, 62, faFit(-2, 2.5, 0.92, faSleepy)),
  miser: faTwo(54, 62, faFit(0, 1.5, 0.9, faMiser)),
  miserRun: faTwo(54, 62, faFit(-1, 2, 0.9, faMiserRun)),
});

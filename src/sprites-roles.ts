// 贴纸：金龙装的舞龙姑娘、厨子和灶具食材、小年兽（平常和吓一跳两套）
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { face, body, two } from './sprites-hero';

const PURPLE = '#9a63c4',
  PURPLE2 = '#7d4ea3';
// 小年兽：圆脑袋、短犄角、橙黄鬃毛、绿围脖（它怕红）
const cubArt = (k: number, scared = false) => {
  line(PURPLE2, 9, -7, 20, -8 + k, 30);
  line(PURPLE2, 9, 7, 20, 8 + k, 30);
  rect(PURPLE2, -15 + k, 27, 13, 7, 3);
  rect(PURPLE2, 2 + k, 27, 13, 7, 3);
  // 尾巴
  line(PURPLE2, 5, 13, 20, 20, 14, 21, 6);
  circ(21, 4, 5, '#f0a030');
  ell(0, 17, 15, 12, PURPLE);
  ell(0, 19, 9, 8, '#fff0d8');
  if (scared) {
    line(PURPLE, 7, -13, 12, -22, 0);
    line(PURPLE, 7, 13, 12, 22, 0);
  } else {
    line(PURPLE, 7, -13, 13, -18, 20 - k);
    line(PURPLE, 7, 13, 13, 18, 20 + k);
  }
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * 0.86 + (i / 10) * Math.PI * 1.28,
      r = scared ? 23 : 20;
    circ(Math.cos(a) * r, -9 + Math.sin(a) * (r - 1), 6, i % 2 ? '#f0a030' : '#e8762c');
  }
  circ(0, -8, 19, PURPLE);
  for (const f of [-1, 1]) {
    poly('#c98a4a', 14 * f, -19, 19 * f, -38, 3 * f, -24);
    poly('#fff3da', 12.5 * f, -20, 17.5 * f, -35, 4.5 * f, -24);
  }
  ell(0, 0, 11, 7, '#c9a0e4');
  const e = scared ? 6.6 : 5.6;
  circ(-8, -10, e, '#fff');
  circ(8, -10, e, '#fff');
  circ(-7.4, -9.6, scared ? 2 : 3.4, INK);
  circ(7.4, -9.6, scared ? 2 : 3.4, INK);
  if (!scared) {
    circ(-8.6, -11, 1.2, '#fff');
    circ(6.2, -11, 1.2, '#fff');
  }
  circ(-14, -2, 3, '#f0a0b0');
  circ(14, -2, 3, '#f0a0b0');
  ell(0, -4, 2.6, 1.8, INK);
  if (scared) ell(0, 3, 3.6, 4, INK);
  else {
    arc(INK, 1.7, 0, -2, 4, 0.4, 2.74);
    poly('#fff', -4, 1.2, -1.4, 2, -3, 5);
    poly('#fff', 4, 1.2, 1.4, 2, 3, 5);
  }
  rect('#2f9e8f', -14, 8, 28, 6, 3);
  poly('#2f9e8f', 7, 12, 14, 12, 13, 24, 7, 22);
  circ(0, 13, 3.6, GOLD);
  circ(0, 14, 1.1, INK);
};
const chefArt = (k: number) => {
  body(k, '#fff', RED, '#3f5560');
  rect(RED, -8, 12, 16, 15, 3);
  circ(-4, 10, 1.4, GOLD);
  circ(4, 10, 1.4, GOLD);
  face('#f7cfa8');
  // 两撇胡子
  line(INK, 2.6, -1, 2, -7, 3.6);
  line(INK, 2.6, 1, 2, 7, 3.6);
  // 高帽子
  for (const [x, y, r] of [
    [-9, -26, 8],
    [9, -26, 8],
    [0, -30, 9],
  ])
    circ(x, y, r, '#fff');
  rect('#fff', -13, -25, 26, 12, 2);
  rect(RED, -14, -16, 28, 5, 2);
  line('#d8cdbb', 1.6, -5, -26, -5, -19);
  line('#d8cdbb', 1.6, 5, -26, 5, -19);
  // 别在身后的大勺
  line('#8a4b2a', 3, 18, 20 + k, 22, 2 + k);
  circ(22, 0 + k, 5, '#8d9aa0');
  circ(22, 0 + k, 2.8, '#59666b');
};
Object.assign(SP, {
  dragon2: two(k => {
    body(k, RED, GOLD, '#7a0f18');
    line('#ffe08a', 2, -9, 12, 9, 12);
    face();
    g.fillStyle = GOLD;
    g.beginPath();
    g.arc(0, -10, 16, Math.PI, 0);
    g.fill();
    rect('#c9252d', -16, -11, 32, 4);
    // 金龙角分两叉
    for (const f of [-1, 1]) {
      line('#a86a10', 5, 9 * f, -20, 17 * f, -35);
      line('#ffe08a', 2.6, 9 * f, -20, 17 * f, -35);
      line('#ffe08a', 2.6, 13 * f, -28, 22 * f, -29);
    }
    for (let i = -2; i < 3; i++)
      poly(i % 2 ? RED : '#ff8a2e', i * 6 - 4, -23, i * 6, -33 + Math.abs(i) * 3, i * 6 + 4, -23);
    circ(0, -16, 5, '#fff6d8');
    circ(0, -16, 2.6, RED);
  }),
  chef: two(chefArt),
  cub: two(k => cubArt(k)),
  cubJ: two(k => cubArt(k, true)),
  ing_meat: sprite(
    30,
    26,
    () => {
      rect('#b8444a', -12, -8, 24, 18, 6);
      rect('#f0a0a0', -12, -2, 24, 4);
      rect('#ffe3d8', -12, -8, 24, 5, 4);
      rect('#ffe3d8', -12, 4, 24, 2.5);
    },
    2,
  ),
  ing_chili: sprite(
    30,
    28,
    () => {
      g.fillStyle = '#e8352a';
      g.beginPath();
      g.moveTo(-9, -8);
      g.quadraticCurveTo(10, -10, 12, 10);
      g.quadraticCurveTo(-4, 14, -9, -8);
      g.fill();
      line('#ff8a7a', 2, -3, -5, 6, 2);
      line('#4f9a34', 3.5, -8, -7, -12, -12);
      circ(-7, -8, 3.6, '#5fae3c');
    },
    2,
  ),
  ing_dough: sprite(
    30,
    24,
    () => {
      ell(0, 2, 13, 9, '#f6e6c4');
      ell(-3, -1, 7, 4, '#fffaf0');
      arc('#d9bd8a', 1.8, 2, 3, 7, 0.2, 1.9);
    },
    2,
  ),
  ing_fish: sprite(
    36,
    26,
    () => {
      poly('#e8453c', 8, 0, 17, -9, 14, 0, 17, 9);
      ell(-2, 0, 13, 8, '#ff7a3a');
      ell(-3, 3, 8, 3.6, '#ffe0a8');
      circ(-9, -2, 2.2, '#fff');
      circ(-9.4, -2, 1.2, INK);
      arc('#ffd75e', 1.8, -1, 0, 4, -1.1, 1.1);
      arc('#ffd75e', 1.8, 4, 0, 4, -1.1, 1.1);
    },
    2,
  ),
  wok: sprite(
    78,
    58,
    () => {
      // 小泥炉、火和铁锅
      rect('#a8502e', -19, 6, 38, 20, 5);
      rect('#7a3218', -10, 12, 20, 14, 4);
      circ(0, 21, 6, '#ff8a2e');
      circ(0, 23, 3.4, '#ffdf5e');
      g.fillStyle = '#3f4a50';
      g.beginPath();
      g.arc(0, -8, 28, 0.12, Math.PI - 0.12);
      g.fill();
      ell(0, -5, 28, 7, '#59666b');
      ell(0, -4, 22, 4.6, '#2a3338');
      line('#8a4b2a', 5, 26, -7, 38, -13);
    },
    2.5,
  ),
  ladle: sprite(
    54,
    26,
    () => {
      line('#8a4b2a', 4.5, -24, 0, 6, 0);
      ell(14, 0, 12, 9, '#59666b');
      ell(14, -1, 8.5, 5.6, '#a9b5b9');
    },
    2,
  ),
  dish_meat: sprite(
    46,
    34,
    () => {
      for (const [x, y] of [
        [-9, -3],
        [0, -8],
        [9, -3],
        [0, 0],
      ]) {
        rect('#a33a2c', x - 6, y - 6, 12, 11, 3);
        rect('#ffc9a8', x - 6, y - 6, 12, 3, 2);
      }
      ell(0, 7, 21, 7, '#fff');
      ell(0, 5, 17, 4, '#d9674a');
    },
    2,
  ),
  dish_chili: sprite(
    46,
    34,
    () => {
      for (let i = 0; i < 7; i++)
        circ(-12 + i * 4, -2 - Math.sin((i / 6) * 3.14) * 8, 5, i % 2 ? '#e8352a' : '#d98a3a');
      line('#ff5a3d', 3, -8, -12, -3, -8);
      line('#ff5a3d', 3, 8, -11, 4, -7);
      ell(0, 7, 21, 7, '#fff');
      ell(0, 5, 17, 4, '#c9252d');
    },
    2,
  ),
  dish_dough: SP.dumpling,
  dish_fish: sprite(
    56,
    34,
    () => {
      poly('#e8453c', 14, -3, 26, -14, 22, -3, 26, 6);
      ell(0, -3, 19, 9, '#ff7a3a');
      circ(-11, -5, 2.6, '#fff');
      circ(-11.4, -5, 1.4, INK);
      for (const x of [-3, 4, 11]) arc('#ffd75e', 2, x, -3, 5, -1.1, 1.1);
      ell(0, 8, 25, 6, '#fff');
      ell(0, 6, 20, 3, '#f0b429');
    },
    2,
  ),
});
// 龙尾巴尖
export const drgTail = sprite(
  34,
  26,
  () => {
    poly('#f0b429', -4, -9, 16, -12, 6, -2, 17, 1, 5, 4, 14, 12, -5, 9);
    ell(-6, 0, 8, 8, '#2f9e8f');
    swirl('#59c9a5', 1.8, -6, 0, 4);
  },
  2,
);
// 纸龙的一节：红纸折的，和真龙身一眼分得开
export const drgPaper = sprite(
  26,
  26,
  () => {
    circ(0, 0, 11, '#e8453c');
    poly('#ffd873', -3, -10, 4, 0, -3, 10, -8, 0);
    line('#a81a22', 1.8, 5, -8, 8, 0, 5, 8);
  },
  2,
);

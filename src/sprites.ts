// 贴纸：主角大招形象、小怪、掉落物、武器和道具
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';

// 山臊：过年要用爆竹吓跑的山里小怪。一条腿、猴脸、毛茸茸，抱着偷来的东西。换皮只换毛色和赃物
const shanLoot = {
  salt: m => {
    rect('#c87a45', -6, 3, 12, 5, 2);
    ell(0, 14, 11, 9.5, '#b9673a');
    ell(-5, 11, 2.2, 4, '#dc9560', 0.4);
    poly(RED, -9, 4, 0, -1, 9, 4, 6, 6, -6, 6);
    line(GOLD, 1.4, -6, 5.5, 6, 5.5);
    poly('#fff3da', 0, 8, 7, 15, 0, 22, -7, 15);
    g.save();
    g.translate(0, 15);
    g.scale(m, 1);
    g.fillStyle = INK;
    g.font = '700 9px KaiTi,serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('盐', 0, 0.5);
    g.restore();
  },
  fish: () => {
    poly('#e8703a', 8, 12, 19, 5, 17, 13, 19, 20);
    ell(-2, 12, 13, 7.5, '#f59b4a');
    for (const x of [-1, 4]) arc('#ffd27a', 1.4, x - 3, 12, 4.5, -1, 1);
    circ(-9, 10, 2.4, '#fff');
    circ(-9, 10, 1.2, INK);
  },
  tanghulu: () => {
    line('#c8a06a', 2.4, -16, 22, 15, 2);
    for (const [x, y] of [
      [-7, 16],
      [1, 11],
      [9, 6],
    ]) {
      circ(x, y, 5.5, '#d8323c');
      circ(x - 1.6, y - 2, 1.6, '#ffb3a8');
    }
  },
  ingot: () => {
    ell(0, 9, 7, 6, '#ffe57a');
    poly('#ffc21e', -14, 8, -9, 19, 9, 19, 14, 8, 0, 13);
    line('#c98a0c', 1.4, -9, 19, 9, 19);
  },
  sausage: () => {
    line('#c8a06a', 1.4, -13, 5, 13, 5);
    for (const x of [-8, 0, 8]) {
      ell(x, 13, 3.8, 9, '#a8412f', x * 0.02);
      line('#e8a88a', 1.2, x - 1, 8, x - 1.5, 15);
    }
  },
};
export type ShanLook = { fur: string; dark: string; face?: string; loot?: keyof typeof shanLoot; wear?: () => void };
const shanArt = ({ fur, dark, face = '#ffd9b0', loot = 'salt', wear }: ShanLook, m: number) => {
  // 卷尾巴、独脚
  line(dark, 4.5, 9, 6, 20, 9, 24, -2, 19, -6, 17, -2);
  rect(fur, -4.5, 6, 9, 17, 4);
  ell(3, 23, 11.5, 4.5, face);
  for (const x of [7, 11]) line(dark, 1.2, x, 21.5, x + 1.5, 24.5);
  // 身子整个往上收一点，独脚才露得出来
  g.save();
  g.translate(0, -5);
  g.scale(0.9, 0.9);
  // 毛团团的身子和脑袋
  const p = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2,
      r = i % 2 ? 19.5 : 16;
    p.push(Math.cos(a) * r, -4 + Math.sin(a) * r);
  }
  poly(fur, ...p);
  poly(dark, -6, -19, -8, -26, -1, -22, 2, -27, 4, -21, 9, -23, 6, -18);
  for (const s of [-1, 1]) {
    circ(s * 17, -10, 5.5, dark);
    circ(s * 17, -10, 3, face);
    circ(s * 5.5, -10, 7.5, face);
  }
  ell(0, -3, 11.5, 8, face);
  for (const s of [-1, 1]) {
    circ(s * 5.2, -9.5, 3.8, '#fff');
    circ(s * 4.6, -9, 2.3, INK);
    circ(s * 4.6 - 0.8, -10, 0.8, '#fff');
    line(dark, 2, s * 2.5, -16.5, s * 8.5, -14.5);
    circ(s * 1.7, -4.5, 0.9, dark);
  }
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(-7, -1.5);
  g.quadraticCurveTo(0, 0, 7, -1.5);
  g.quadraticCurveTo(0, 8, -7, -1.5);
  g.fill();
  rect('#fff', -3, -1, 3.2, 2.8, 0.5);
  wear?.();
  shanLoot[loot](m);
  // 两只手抱紧赃物
  for (const s of [-1, 1]) {
    line(fur, 6, s * 15, 1, s * 14, 10, s * 9, 13);
    circ(s * 9, 13, 3.6, face);
  }
  g.restore();
};
// 朝左时整张贴纸会翻过来，盐罐上的字另画一张反的
export const shanSprite = (o: ShanLook) => ({
  ...sprite(54, 54, () => shanArt(o, 1)),
  l: sprite(54, 54, () => shanArt(o, -1)),
});

export const SP: Record<string, any> = {
  hero: [0, 1].map(f =>
    sprite(52, 60, () => {
      const k = f ? 3 : -3;
      line(GOLD, 8, -7, 16, -8 + k, 25);
      line(GOLD, 8, 7, 16, 8 + k, 25);
      rect(INK, -14 + k, 23, 11, 5, 2);
      rect(INK, 3 + k, 23, 11, 5, 2);
      rect('#e8453c', -13, 4, 26, 15, 7);
      for (const x of [-9, -3, 3, 9]) circ(x, 18, 3.4, '#fff');
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.05 + (i / 8) * 0.9);
        circ(Math.cos(a) * 21, -6 + Math.sin(a) * 15, 5, '#fff');
      }
      circ(0, -9, 20, RED);
      poly(GOLD, -20, -18, -15, -29, -7, -24);
      poly(GOLD, 20, -18, 15, -29, 7, -24);
      circ(0, -27, 4, '#2f9e8f');
      line(GOLD, 4, -15, -19, -5, -17);
      line(GOLD, 4, 15, -19, 5, -17);
      circ(-8, -11, 6, '#fff');
      circ(8, -11, 6, '#fff');
      circ(-6.5, -11, 3, INK);
      circ(9.5, -11, 3, INK);
      ell(1, -3, 5, 3.5, GOLD);
      rect('#7a0f18', -11, 2, 22, 8, 4);
      rect('#fff', -8, 2, 16, 3);
      swirl(GOLD, 1.8, -15, -2, 4);
      swirl(GOLD, 1.8, 15, -2, 4, -1);
    }),
  ),
  nian: sprite(38, 36, () => {
    ell(0, 3, 16, 13, '#7d4ea3');
    poly(GOLD, -10, -7, -13, -17, -4, -10);
    poly(GOLD, 10, -7, 13, -17, 4, -10);
    rect('#5a3480', -12, 12, 8, 5, 2);
    rect('#5a3480', 4, 12, 8, 5, 2);
    circ(-5, -1, 4, '#fff');
    circ(6, -1, 4, '#fff');
    circ(-4, -1, 2, INK);
    circ(7, -1, 2, INK);
    poly('#fff', -6, 7, -3, 12, 0, 7, 3, 12, 6, 7);
    swirl('#b98ad8', 1.6, -11, 5, 3);
  }),
  bat: sprite(44, 26, () => {
    poly('#d9622b', 0, -3, -20, -11, -18, 1, -12, -1, -9, 7, -4, 3, 0, 9, 4, 3, 9, 7, 12, -1, 18, 1, 20, -11);
    circ(0, 0, 7, '#b8441a');
    poly('#b8441a', -6, -4, -6, -12, -1, -6);
    poly('#b8441a', 6, -4, 6, -12, 1, -6);
    circ(-2.6, -1, 2, '#ffe08a');
    circ(2.6, -1, 2, '#ffe08a');
  }),
  ghost: sprite(36, 46, () => {
    line(INK, 2, 0, -22, 0, -16);
    rect(GOLD, -8, -18, 16, 4, 1);
    ell(0, -4, 15, 13, '#4aa3c7');
    for (const x of [-7, 0, 7]) ell(x, -4, 2, 12, '#2f7fa3');
    rect(GOLD, -8, 8, 16, 4, 1);
    for (const x of [-5, 0, 5]) line('#2f7fa3', 2, x, 12, x + 1, 20);
    circ(-5, -6, 3.4, '#fff');
    circ(5, -6, 3.4, '#fff');
    circ(-5, -5, 1.8, INK);
    circ(5, -5, 1.8, INK);
    ell(0, 2, 3, 3.6, INK);
  }),
  stone: shanSprite({ fur: '#a5643c', dark: '#6e3d24' }),
  bomber: sprite(34, 48, () => {
    line('#7a5a3a', 2.5, 0, -14, 4, -21);
    circ(5, -22, 3.4, '#ffdf5e');
    rect('#e23b5a', -11, -14, 22, 30, 5);
    rect(GOLD, -11, -14, 22, 5, 2);
    rect(GOLD, -11, 10, 22, 5, 2);
    line(INK, 2.5, -8, -6, -3, -3);
    line(INK, 2.5, 8, -6, 3, -3);
    circ(-4, -1, 2.4, INK);
    circ(4, -1, 2.4, INK);
    ell(0, 5, 3.5, 2.5, INK);
    rect(INK, -8, 16, 6, 5, 2);
    rect(INK, 2, 16, 6, 5, 2);
  }),
  coin: [
    ['#f0b429', '#a86a10'],
    ['#59c9a5', '#1c7a5e'],
    ['#a9d4ff', '#2a62a8'],
  ].map(([a, b]) =>
    sprite(
      14,
      14,
      () => {
        circ(0, 0, 7, a);
        arc(b, 1.4, 0, 0, 5.4, 0, 7);
        rect(b, -2, -2, 4, 4);
      },
      1.2,
    ),
  ),
  dumpling: sprite(32, 24, () => {
    g.fillStyle = '#f3dfb8';
    g.beginPath();
    g.moveTo(-14, 6);
    g.quadraticCurveTo(0, -22, 14, 6);
    g.quadraticCurveTo(0, 14, -14, 6);
    g.fill();
    for (let i = -2; i < 3; i++) line('#c9a66a', 1.8, i * 5, -4 + Math.abs(i) * 2, i * 4, 2);
  }),
  horse: sprite(28, 28, () => {
    g.lineWidth = 8;
    g.lineCap = 'butt';
    g.strokeStyle = RED;
    g.beginPath();
    g.arc(0, -2, 8, Math.PI, 0);
    g.lineTo(8, 8);
    g.moveTo(-8, -2);
    g.lineTo(-8, 8);
    g.stroke();
    rect('#e5e5e5', -12, 6, 8, 5);
    rect('#e5e5e5', 4, 6, 8, 5);
  }),
  packet: sprite(28, 36, () => {
    rect(RED, -12, -16, 24, 32, 3);
    poly('#a81a22', -12, -16, 12, -16, 0, -4);
    circ(0, -3, 6, GOLD);
    rect('#a86a10', -2, -5, 4, 4);
  }),
  cracker: sprite(
    14,
    30,
    () => {
      line('#7a5a3a', 2, 0, -10, 2, -14);
      rect(RED, -5, -10, 10, 22, 2);
      rect(GOLD, -5, -10, 10, 3);
      rect(GOLD, -5, 9, 10, 3);
    },
    1.6,
  ),
  lantern: sprite(
    30,
    38,
    () => {
      line(INK, 2, 0, -18, 0, -13);
      rect(GOLD, -6, -14, 12, 4, 1);
      ell(0, -2, 13, 11, RED);
      ell(0, -2, 6, 11, '#e8453c');
      rect(GOLD, -6, 7, 12, 4, 1);
      line(GOLD, 2, -3, 11, -3, 17);
      line(GOLD, 2, 3, 11, 3, 17);
    },
    2,
  ),
  gong: sprite(
    38,
    38,
    () => {
      circ(0, 0, 17, '#a86a10');
      circ(0, 0, 14, GOLD);
      arc('#a86a10', 1.8, 0, 0, 9, 0, 7);
      circ(0, 0, 4, '#ffe08a');
      line(RED, 3, -9, -14, 0, -19, 9, -14);
    },
    2,
  ),
  thunder: sprite(
    24,
    38,
    () => {
      rect('#ffd75e', -10, -17, 20, 34, 2);
      line(RED, 2.4, -5, -12, 5, -12);
      poly(RED, 2, -9, -6, 3, -1, 3, -3, 13, 6, -1, 1, -1, 4, -9);
    },
    2,
  ),
  scissors: sprite(
    38,
    38,
    () => {
      for (const s of [-1, 1]) {
        g.save();
        g.rotate(s * 0.42);
        rect('#dfe7ea', -3, -18, 6, 22, 3);
        arc(RED, 4, 0, 11, 6, 0, 7);
        g.restore();
      }
      circ(0, 2, 2.6, INK);
    },
    2,
  ),
  firework: sprite(
    24,
    40,
    () => {
      poly(RED, -7, -9, 0, -19, 7, -9);
      rect('#2f9e8f', -6, -9, 12, 18, 1);
      rect(GOLD, -6, -3, 12, 4);
      line('#7a5a3a', 2.4, 0, 9, 0, 19);
    },
    2,
  ),
  fu: sprite(
    34,
    34,
    () => {
      poly(RED, 0, -17, 17, 0, 0, 17, -17, 0);
      g.fillStyle = GOLD;
      g.font = '700 17px KaiTi,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('福', 0, 1);
    },
    2,
  ),
  shoes: sprite(
    36,
    24,
    () => {
      g.fillStyle = '#27323a';
      g.beginPath();
      g.moveTo(-15, -8);
      g.lineTo(-4, -8);
      g.quadraticCurveTo(4, 2, 14, 3);
      g.quadraticCurveTo(17, 8, 14, 8);
      g.lineTo(-15, 8);
      g.fill();
      rect('#fff', -16, 6, 32, 4, 2);
      line(RED, 2.5, -5, -3, 2, -1);
    },
    2,
  ),
  clock: sprite(
    28,
    36,
    () => {
      rect('#8a4b2a', -11, -16, 22, 5, 2);
      rect('#8a4b2a', -11, 11, 22, 5, 2);
      poly('#bfe6e0', -8, -11, 8, -11, 1, 0, 8, 11, -8, 11, -1, 0);
      poly(GOLD, -5, -6, 5, -6, 0, 0);
      poly(GOLD, -7, 11, 7, 11, 0, 4);
    },
    2,
  ),
  gourd: sprite(
    28,
    38,
    () => {
      line('#5b7a2a', 3, 0, -13, 4, -18);
      circ(0, -7, 7, '#e0a23c');
      circ(0, 7, 11, '#e0a23c');
      line(RED, 3, -6, -1, 6, -1);
      circ(-4, 5, 2.5, '#ffe0a0');
    },
    2,
  ),
  bowl: sprite(
    36,
    30,
    () => {
      for (const [x, y] of [
        [-7, -5],
        [7, -5],
        [0, -10],
      ])
        circ(x, y, 5, '#ffdf5e');
      g.fillStyle = '#2f9e8f';
      g.beginPath();
      g.arc(0, -3, 15, 0, Math.PI);
      g.fill();
      rect('#1d7568', -16, -5, 32, 4, 2);
      rect('#1d7568', -6, 10, 12, 4, 1);
    },
    2,
  ),
};
SP.dump = SP.dumpling;

export const icon = k => SP[k].url || SP[k][0].url;

// 贴纸：道具和场地物件
import { pick, TAU } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { g3Blob, g3Strip, g3Eye } from './gods-3-draw';

// 街坊的脸：0 瓜皮帽，1 包子头，2 虎头帽
const folkFace = (x: number, y: number, who: number) => {
  const hair = '#2b1c1c',
    cap = ['#26303a', hair, '#f08a2c'][who];
  if (who === 1)
    for (const d of [-1, 1]) {
      circ(x + d * 9, y - 9, 4.6, hair);
      line(RED, 2.4, x + d * 6, y - 6.5, x + d * 8.6, y - 4.6);
    }
  if (who === 2) for (const d of [-1, 1]) circ(x + d * 8, y - 9, 4, cap);
  circ(x, y, 10, '#f9d3ae');
  g.fillStyle = cap;
  g.beginPath();
  g.arc(x, y - 1, 10.4, Math.PI * 0.98, Math.PI * 2.02);
  if (who === 1) g.quadraticCurveTo(x + 5, y - 7, x, y - 5);
  g.closePath();
  g.fill();
  if (who === 0) {
    line(GOLD, 2.4, x - 9.6, y - 3, x + 9.6, y - 3);
    circ(x, y - 12, 2.6, RED);
  }
  if (who === 2) {
    line(INK, 1.6, x - 3, y - 8, x + 3, y - 8);
    line(INK, 1.6, x - 2, y - 5.4, x + 2, y - 5.4);
  }
  circ(x - 6.4, y + 3, 2, '#f2958a');
  circ(x + 6.4, y + 3, 2, '#f2958a');
  arc(INK, 1.5, x - 3.6, y + 1, 1.7, Math.PI, TAU);
  arc(INK, 1.5, x + 3.6, y + 1, 1.7, Math.PI, TAU);
  arc(INK, 1.5, x, y + 3.4, 2.4, 0.2, Math.PI - 0.2);
};
// 围着玩家转的街坊：棉袄颜色和帽子各不一样，手里举着鞭炮
const folkSp = (who: number) =>
  sprite(
    40,
    48,
    () => {
      const c = ['#2f7f9e', RED, '#3f8f5a'][who];
      rect('#27323a', -7, 15, 6, 6, 2);
      rect('#27323a', 1, 15, 6, 6, 2);
      rect(c, -11, 0, 22, 17, 6);
      rect('#fff', -11, 13, 22, 3.5, 1.5);
      line(GOLD, 1.8, 0, 2, 0, 11);
      line(c, 5, -9, 4, -14, 10);
      line(c, 5, 9, 4, 14, -7);
      circ(14.5, -9, 2.8, '#f9d3ae');
      for (let k = 0; k < 3; k++) rect('#e23b2e', 12, -11 + k * 5.6, 5, 5.2, 1);
      line(GOLD, 1.2, 14.5, -11, 14.5, -16);
      circ(14.5, -17, 2.2, '#ffd873');
      folkFace(0, -8, who);
    },
    2,
  );

// 官兵：红缨枪、红缨盔、鱼鳞甲；将军披红袍、金盔金甲，背后插两面令旗
// 皇上派来护驾的将军和官兵：明光铠、红缨盔；将军多靠旗、红披风、短须
const solPlate = (x: number, y: number, r: number) => {
  // 明光铠胸前的护心圆镜
  circ(x, y, r + 1, '#8a5a10');
  circ(x, y, r, '#e8f4f8');
  circ(x + r * 0.2, y + r * 0.2, r * 0.62, '#b8d8e4');
  circ(x - r * 0.35, y - r * 0.35, r * 0.32, '#fff');
};
const solArt = (big: boolean) => {
  const armor = big ? '#e8a82e' : '#3d7ec4',
    deep = big ? '#8a5a10' : '#1f4a7a',
    lite = big ? '#ffe28a' : '#9cccf4',
    helm = big ? '#ffd35e' : '#8aa8c0',
    rim = big ? '#a86a10' : '#3a5268';
  // 往下挪一点、将军再略收，纸边才不贴画幅
  g.translate(0, 1.5);
  if (big) g.scale(1.248, 1.248);
  if (big) {
    // 靠旗和红披风
    for (const d of [-1, 1])
      for (const [x, y] of [
        [15, -25],
        [21, -13],
      ]) {
        line('#6a3a18', 1.8, d * 5, 3, d * x, y);
        const f = [d * x, y - 1, d * (x + 8), y + 7, d * (x + 5), y + 8, d * (x + 5), y + 12, d * (x - 4), y + 9];
        poly(RED, ...f);
        line(GOLD, 1.2, ...f, d * x, y - 1);
        circ(d * x, y - 2, 1.6, GOLD);
      }
    g3Blob(
      '#a3171f',
      -9,
      0,
      -13,
      8,
      -15,
      16,
      -19,
      23,
      -8,
      21,
      8,
      21,
      19,
      23,
      15,
      16,
      13,
      8,
      9,
      0,
      3,
      -2,
      -3,
      -2,
      -9,
      0,
    );
    for (const d of [-1, 1]) line('#d9303a', 1.6, d * 11, 8, d * 15, 20);
  }
  // 长枪
  line('#5a3418', 3.4, 18, -16, 18, 23);
  line('#c8843c', 1.3, 17.7, -16, 17.7, 22);
  g3Blob('#5a6a80', 18, -30, 14, -25, 12.6, -21, 15.6, -17, 17, -16, 19, -16, 20.4, -17, 23.4, -21, 22, -25, 18, -30);
  poly('#f4f8fa', 18, -28, 14.4, -21, 16.6, -17.6, 18, -17.6);
  poly('#c4d2de', 18, -28, 21.6, -21, 19.4, -17.6, 18, -17.6);
  for (const x of [13.6, 16, 18.6, 21.4]) line(RED, 2, 18, -15, x, -9 + Math.abs(x - 18) * 0.3);
  rect(GOLD, 15, -17.4, 6, 2.8, 1);
  // 靴
  for (const d of [-1, 1]) {
    line('#27323a', 5.6, d * 4.6, 15, d * 5, 20);
    ell(d * 5.6, 21, 4.6, 2.6, '#27323a');
    line('#fff3da', 1.2, d * 2.6, 23, d * 8.6, 23);
  }
  // 甲裙
  g3Blob(
    deep,
    -10,
    9,
    -12,
    13,
    -13,
    16,
    -13.6,
    18,
    -5,
    19.4,
    5,
    19.4,
    13.6,
    18,
    13,
    16,
    12,
    13,
    10,
    9,
    3,
    8,
    -3,
    8,
    -10,
    9,
  );
  for (const d of [-1, 1]) {
    g3Blob(
      armor,
      d * 2,
      11,
      d * 6,
      11,
      d * 9,
      11,
      d * 10.6,
      11.4,
      d * 11.4,
      14,
      d * 12,
      16,
      d * 12.4,
      17.4,
      d * 9,
      18,
      d * 5,
      18,
      d * 2,
      18,
      d * 2,
      16,
      d * 2,
      13,
      d * 2,
      11,
    );
    for (const x of [4.4, 8.6]) arc(lite, 1, d * x, 14, 2.1, 0.2, 2.9);
    line(big ? RED : GOLD, 1.3, d * 2.6, 17.8, d * 12, 17.4);
  }
  // 身甲
  g3Blob(deep, -11, 0, -13, 4, -12, 9, -10.6, 13, -4, 14, 4, 14, 10.6, 13, 12, 9, 13, 4, 11, 0, 4, -2, -4, -2, -11, 0);
  g3Blob(
    armor,
    -9.6,
    0.8,
    -11.2,
    4,
    -10.6,
    8,
    -9.4,
    11.6,
    -3,
    12.6,
    3,
    12.6,
    9.4,
    11.6,
    10.6,
    8,
    11.2,
    4,
    9.6,
    0.8,
    3,
    -1,
    -3,
    -1,
    -9.6,
    0.8,
  );
  line(lite, 1, 0, 1, 0, 11);
  solPlate(-4.8, 5.4, 3.4);
  solPlate(4.8, 5.4, 3.4);
  // 红腰带
  rect('#8a1220', -11.6, 9.4, 23.2, 4.4, 1.8);
  rect(RED, -11, 10, 22, 2.8, 1.2);
  circ(0, 11.4, 2.8, GOLD);
  circ(0, 11.4, 1.3, big ? '#2f9e8f' : '#fff3da');
  for (const d of [-1, 1]) line(RED, 2.2, d * 1.4, 13, d * 3.4, 17.6);
  // 胳膊和肩甲
  line(deep, 6.4, 9, 3, 16, 7);
  line(armor, 4.2, 9, 3, 16, 7);
  line(deep, 6.4, -9, 3, -12.4, 10);
  line(armor, 4.2, -9, 3, -12.4, 10);
  for (const d of [-1, 1]) {
    ell(d * 10.4, 2.4, 5, 4, deep, d * 0.5);
    ell(d * 10.4, 2, 3.8, 2.8, big ? '#ffd35e' : '#6fa6dd', d * 0.5);
    circ(d * 10.6, 2, 1.1, big ? RED : GOLD);
  }
  circ(-12.8, 11.6, 2.8, '#fbd6b2');
  circ(17.8, 7.6, 3.2, '#fbd6b2');
  line('#d9a488', 0.7, 16, 7.6, 19.6, 7.6);
  // 盔的护耳垂在脸后
  for (const d of [-1, 1]) {
    g3Blob(
      rim,
      d * 7,
      -13,
      d * 11,
      -12,
      d * 13,
      -7,
      d * 13.6,
      -1,
      d * 10,
      -1,
      d * 8,
      -2,
      d * 6,
      -5,
      d * 6,
      -8,
      d * 6,
      -11,
      d * 7,
      -13,
    );
    g3Blob(
      armor,
      d * 8,
      -12,
      d * 10.4,
      -10,
      d * 11.6,
      -7,
      d * 12,
      -2.4,
      d * 10,
      -2.6,
      d * 9,
      -3,
      d * 8,
      -5,
      d * 8,
      -8,
      d * 8,
      -10,
      d * 8,
      -12,
    );
  }
  // 脸
  ell(0, -7, 9.6, 9, '#fbd6b2');
  for (const d of [-1, 1]) {
    g3Eye(d * 3.6, -6.4, big ? 2.1 : 2.2);
    circ(d * 6.6, -3.2, 1.9, '#ff8f8088');
    // 浓眉
    if (big)
      g3Blob(INK, d * 1.2, -8.8, d * 2.6, -11.4, d * 5, -11.6, d * 7.8, -12, d * 6, -10, d * 4, -9, d * 1.2, -8.8);
    else line(INK, 1.7, d * 1.8, -10, d * 5.8, -10.8);
  }
  if (big) {
    // 短须
    g3Blob(
      '#2a1c1a',
      -7,
      -3,
      -7.6,
      1,
      -4,
      3,
      -3,
      4.6,
      -1,
      3,
      0,
      4.6,
      0,
      4.6,
      0,
      4.6,
      1,
      3,
      3,
      4.6,
      4,
      3,
      7.6,
      1,
      7,
      -3,
      4,
      -0.6,
      -4,
      -0.6,
      -7,
      -3,
    );
    arc('#e8766a', 1.2, 0, -1.4, 1.7, 0.4, 2.74);
    for (const d of [-1, 1]) line('#2a1c1a', 1.8, 0, -3, d * 3, -2.2, d * 5.6, -3.6);
  } else arc('#b83c34', 1.4, 0, -3.6, 2.4, 0.35, 2.8);
  // 红缨盔
  g3Blob(rim, -11, -11, -11, -18, -7, -22, 0, -23, 7, -22, 11, -18, 11, -11, 4, -13, -4, -13, -11, -11);
  g3Blob(
    helm,
    -9.6,
    -12.4,
    -9.4,
    -17.4,
    -6,
    -20.6,
    0,
    -21.4,
    6,
    -20.6,
    9.4,
    -17.4,
    9.6,
    -12.4,
    4,
    -14,
    -4,
    -14,
    -9.6,
    -12.4,
  );
  arc('#ffffff99', 1.4, 0, -12, 7, 3.7, 4.4);
  g3Strip(
    [
      [rim, 3.8],
      [big ? '#fff0b4' : '#c4d8e8', 2],
    ],
    -10.4,
    -11.6,
    -4,
    -14,
    4,
    -14,
    10.4,
    -11.6,
  );
  poly(GOLD, -2.6, -13.4, -3.4, -17.4, 0, -15.8, 3.4, -17.4, 2.6, -13.4, 0, -12);
  circ(0, -14.6, 1.3, RED);
  line(rim, 2, 0, -22, 0, -25);
  ell(0, -23, 2.8, 1.3, GOLD);
  for (const [x, y, r] of [
    [-2.4, -26.4, 2.5],
    [2.4, -26.4, 2.5],
    [0, -28.6, 2.7],
    [0, -26, 2.8],
  ])
    circ(x, y, r, '#e8343c');
  circ(-0.9, -29, 0.9, '#ff8a80');
};
const soldier = (big: boolean) => sprite(big ? 70 : 48, big ? 72 : 56, () => solArt(big), 2);

Object.assign(SP, {
  laba: sprite(
    34,
    28,
    () => {
      ell(0, -4, 14, 6, '#8a4a3a');
      for (const [x, y] of [
        [-6, -5],
        [0, -3],
        [6, -6],
        [2, -7],
      ])
        circ(x, y, 2.2, pick(['#e8c07a', '#c9252d', '#fff']));
      g.fillStyle = '#3d7fc4';
      g.beginPath();
      g.arc(0, -3, 15, 0, Math.PI);
      g.fill();
      rect('#fff', -13, 1, 26, 2.5);
      rect('#2a5d96', -6, 11, 12, 3, 1);
    },
    2,
  ),
  candy: sprite(
    18,
    46,
    () => {
      line('#d9b07a', 2.5, 0, 21, 0, -20);
      for (let i = 0; i < 4; i++) {
        circ(0, -14 + i * 9, 6, RED);
        circ(-2, -16 + i * 9, 1.6, '#ffc9c0');
      }
    },
    2,
  ),
  wine: sprite(
    28,
    34,
    () => {
      ell(0, 4, 12, 12, '#8a4b2a');
      rect('#8a4b2a', -6, -11, 12, 8);
      rect(RED, -8, -15, 16, 6, 3);
      poly(RED, 0, -4, 8, 4, 0, 12, -8, 4);
      g.fillStyle = '#ffe9b8';
      g.font = '700 9px KaiTi,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('酒', 0, 4);
    },
    2,
  ),
  cake: sprite(
    34,
    24,
    () => {
      rect('#f7f1df', -14, -3, 28, 12, 4);
      ell(0, -3, 14, 6, '#fffaf0');
      circ(0, -4, 3, RED);
      circ(-7, -3, 1.5, RED);
      circ(7, -3, 1.5, RED);
    },
    2,
  ),
  bomb: sprite(
    32,
    38,
    () => {
      line('#7a5a3a', 3, 5, -9, 10, -16);
      circ(11, -17, 4, '#ffdf5e');
      circ(0, 3, 13, '#2b2f3a');
      circ(-5, -2, 3, '#6b7285');
      rect('#2b2f3a', 0, -12, 8, 6, 1);
    },
    2,
  ),
  poison: sprite(
    30,
    34,
    () => {
      ell(0, 5, 12, 11, '#5a9a3a');
      rect('#5a9a3a', -4, -10, 8, 8);
      rect('#8a4b2a', -5, -14, 10, 5, 2);
      circ(-4, 3, 3, '#fff');
      circ(4, 3, 3, '#fff');
      circ(-4, 3, 1.4, INK);
      circ(4, 3, 1.4, INK);
      line(INK, 1.6, -4, 10, 4, 10);
    },
    2,
  ),
  // 街坊闹春：扎包子头的娃娃举着一挂炸开的鞭炮
  crowd: sprite(
    46,
    46,
    () => {
      // 鞭炮尾巴炸开的火光
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        line(
          i % 2 ? GOLD : '#ff8a3c',
          3,
          15 + Math.cos(a) * 4,
          14 + Math.sin(a) * 4,
          15 + Math.cos(a) * 8,
          14 + Math.sin(a) * 8,
        );
      }
      rect(RED, -16, 4, 20, 17, 7);
      rect('#fff', -16, 17, 20, 3.5, 1.5);
      line(GOLD, 1.8, -6, 6, -6, 15);
      folkFace(-6, -4, 1);
      // 举起的手和一挂鞭炮
      line(RED, 5.5, 1, 9, 10, -8);
      circ(11, -10, 3.2, '#f7cfa8');
      line('#8a4b2a', 2, 10, -13, 18, -18);
      for (let k = 0; k < 4; k++) {
        const y = -13 + k * 6.2;
        rect('#e23b2e', 11, y, 5, 5.8, 1.2);
        rect('#e23b2e', 17, y + 1.5, 5, 5.8, 1.2);
        line(GOLD, 1.2, 11.5, y + 1.2, 15.5, y + 1.2);
        line(GOLD, 1.2, 17.5, y + 2.7, 21.5, y + 2.7);
      }
    },
    2,
  ),
  shield: sprite(
    32,
    36,
    () => {
      g.fillStyle = '#3d7fc4';
      g.beginPath();
      g.moveTo(-13, -13);
      g.quadraticCurveTo(0, -17, 13, -13);
      g.quadraticCurveTo(14, 8, 0, 16);
      g.quadraticCurveTo(-14, 8, -13, -13);
      g.fill();
      circ(0, -1, 8, GOLD);
      rect('#3d7fc4', -3, -4, 6, 6);
    },
    2,
  ),
  gold: sprite(
    34,
    38,
    () => {
      circ(0, -6, 14, '#ffe9a0');
      ell(0, 10, 14, 6, GOLD);
      circ(0, -9, 6, GOLD);
      rect(GOLD, -7, -3, 14, 11, 5);
      line('#a86a10', 1.6, -3, -9, -1, -9);
      line('#a86a10', 1.6, 1, -9, 3, -9);
    },
    2,
  ),
  mirror: sprite(
    32,
    38,
    () => {
      circ(0, -4, 13, '#a86a10');
      circ(0, -4, 10, '#cfeef5');
      line('#fff', 2.5, -5, -3, 2, -10);
      rect('#a86a10', -2.5, 9, 5, 9, 2);
    },
    2,
  ),
  mist: sprite(
    40,
    26,
    () => {
      for (const [x, y, r] of [
        [-10, 3, 8],
        [0, -2, 10],
        [11, 3, 8],
      ])
        circ(x, y, r, '#c4d3dc');
      swirl('#8fa5b2', 2, -4, 1, 6);
      swirl('#8fa5b2', 2, 9, 3, 5, -1);
    },
    2,
  ),
  dispel: sprite(
    36,
    36,
    () => {
      circ(0, 0, 15, '#e8762c');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        line('#ffe08a', 3, Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a) * 13, Math.sin(a) * 13);
      }
      circ(0, 0, 4.5, '#fff');
    },
    2,
  ),
  guard: soldier(false),
  general: soldier(true),
  villager: folkSp(0),
  villager1: folkSp(1),
  villager2: folkSp(2),
  stall: sprite(
    96,
    92,
    () => {
      rect('#8a4b2a', -38, -20, 5, 58);
      rect('#8a4b2a', 33, -20, 5, 58);
      rect('#b5733f', -42, 14, 84, 24, 4);
      for (let i = 0; i < 6; i++) rect(i % 2 ? '#fff' : RED, -44 + i * 14.7, -38, 15, 20, 3);
      circ(0, -4, 10, '#f7cfa8');
      rect(INK, -11, -16, 22, 6, 2);
      circ(-3, -4, 1.6, INK);
      circ(3, -4, 1.6, INK);
      arc(INK, 1.6, 0, -2, 4, 0.3, 2.8);
      circ(-24, 10, 6, RED);
      circ(-14, 10, 5, GOLD);
      rect('#2f9e8f', 14, 3, 12, 12, 2);
      circ(32, 9, 5, '#e58a96');
    },
    3,
  ),
  stove: sprite(
    80,
    96,
    () => {
      rect('#8a3b2a', -34, 8, 68, 34, 5);
      rect('#3a1416', -14, 18, 28, 24, 8);
      circ(0, 32, 9, '#e8762c');
      circ(0, 35, 5, '#ffdf5e');
      rect('#6b2a1e', -36, 3, 72, 7, 2);
      ell(0, -4, 19, 16, RED);
      circ(0, -22, 13, '#e0a57a');
      rect(INK, -14, -38, 28, 9, 3);
      line(INK, 3, -6, -16, -13, -10);
      line(INK, 3, 6, -16, 13, -10);
      circ(-4, -23, 1.8, INK);
      circ(4, -23, 1.8, INK);
      rect(GOLD, -4, -8, 8, 10, 2);
    },
    3,
  ),
  riddle: sprite(
    64,
    90,
    () => {
      line('#8a4b2a', 4, 0, -42, 0, 42);
      line('#8a4b2a', 4, -22, -36, 22, -36);
      for (const [x, c] of [
        [-18, RED],
        [18, GOLD],
      ] as [number, string][]) {
        ell(x, -20, 12, 13, c);
        rect(c, x - 5, -9, 10, 3);
      }
      rect(PAPER, -14, -6, 28, 34, 2);
      g.fillStyle = RED;
      g.font = '700 20px KaiTi,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('谜', 0, 11);
      ell(0, 42, 16, 4, '#5a3324');
    },
    3,
  ),
  cai: sprite(
    54,
    58,
    () => {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        ell(Math.cos(a) * 13, 4 + Math.sin(a) * 13, 9, 13, i % 2 ? '#6bb04a' : '#8cc95f', a + Math.PI / 2);
      }
      ell(0, 9, 10, 11, '#dff0c0');
      rect(RED, -7, 8, 14, 18, 2);
      circ(0, 17, 3, GOLD);
    },
    3,
  ),
});

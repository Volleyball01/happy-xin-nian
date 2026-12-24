// 巡游队伍的画面：舞狮、锣鼓、高跷、花车、提灯娃娃。年俗见闻和元宵大巡游共用。
// 人和车开头画成贴图（两帧），之后只是贴图。朝右画，向左走时翻过来。
import { calm } from './dom';
import { TAU } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite } from './gfx';
import { SP } from './sprites';
import { face, body, lionHat } from './sprites-hero';

const parLantern = (x: number, y: number, r: number) => {
  line(INK, 1.4, x, y - r - 4, x, y - r);
  ell(x, y, r, r * 0.82, RED);
  ell(x, y, r * 0.42, r * 0.82, '#e8453c');
  rect(GOLD, x - r * 0.55, y - r, r * 1.1, 3, 1);
  rect(GOLD, x - r * 0.55, y + r * 0.72, r * 1.1, 3, 1);
  line(GOLD, 1.5, x, y + r, x, y + r + 6);
};
const parLegs = (x: number, k: number, pants: string) => {
  line(pants, 7, x - 4, 18, x - 5 + k, 31);
  line(pants, 7, x + 4, 18, x + 5 - k, 31);
  rect(GOLD, x - 10 + k, 29, 10, 5, 2);
  rect(GOLD, x - k, 29, 10, 5, 2);
};
const parWheel = (x: number, y: number, k: number) => {
  circ(x, y, 9, '#5a2f16');
  circ(x, y, 6, '#b5733f');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + k * 0.18;
    line('#5a2f16', 1.6, x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7);
  }
  circ(x, y, 2.4, GOLD);
};
const PAR_ART: Record<string, [number, number, (k: number) => void]> = {
  // 舞狮：前后两个人，红身金鳞
  lion: [
    110,
    82,
    k => {
      parLegs(-26, -k, '#c9252d');
      parLegs(18, k, '#c9252d');
      ell(-12, 6, 36, 17, '#c9252d');
      for (let i = 0; i < 5; i++) arc(GOLD, 2.6, -38 + i * 12, 2, 8, 0.2, Math.PI - 0.2);
      for (let i = 0; i < 7; i++) circ(-42 + i * 10, 20, 3.6, PAPER);
      poly(GOLD, -46, 2, -53, -10 + k, -40, -4);
      circ(-52, -11 + k, 5, PAPER);
      g.save();
      g.translate(24, -2 - Math.abs(k));
      circ(0, -2, 22, '#e2403a');
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU;
        circ(Math.cos(a) * 21, -2 + Math.sin(a) * 20, 4.4, PAPER);
      }
      circ(0, -2, 17, RED);
      line(GOLD, 4, -12, -18, -3, -14);
      line(GOLD, 4, 12, -18, 3, -14);
      circ(0, -21, 4, '#2f9e8f');
      for (const d of [-7, 8]) {
        circ(d, -7, 6, '#fff');
        circ(d + 1.5, -7, 3, INK);
      }
      ell(2, 2, 6, 4, GOLD);
      rect('#7a0f18', -10, 8, 24, 8, 4);
      rect('#fff', -7, 8, 18, 3);
      g.restore();
    },
  ],
  // 锣鼓：推着大鼓的小伙子
  drum: [
    96,
    86,
    k => {
      parLegs(-26, k, '#27323a');
      g.save();
      g.translate(-26, -6);
      rect('#2f6ea8', -10, 4, 20, 22, 6);
      rect(GOLD, -10, 16, 20, 4);
      face();
      rect(RED, -13, -17, 26, 6, 3);
      g.restore();
      line('#2f6ea8', 6, -20, 0, -4, -8 - k * 2);
      line('#8a4b2a', 3, -4, -8 - k * 2, 10, -16 - k * 2);
      circ(10, -16 - k * 2, 4, RED);
      circ(16, 4, 21, '#8a1c22');
      circ(16, 4, 17, PAPER);
      circ(16, 4, 10, RED);
      circ(16, 4, 5, GOLD);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        circ(16 + Math.cos(a) * 19, 4 + Math.sin(a) * 19, 1.8, GOLD);
      }
      parWheel(2, 27, k);
      parWheel(32, 27, k);
    },
  ],
  // 高跷：花旦踩着长木腿，手里一面铜锣
  stilt: [
    64,
    104,
    k => {
      line('#8a4b2a', 4, -6, 10, -7 + k, 42);
      line('#8a4b2a', 4, 6, 10, 7 - k, 42);
      rect('#8a4b2a', -11 + k, 39, 9, 4, 1);
      rect('#8a4b2a', 3 - k, 39, 9, 4, 1);
      g.save();
      g.translate(0, -18);
      body(0, '#e8762c', '#2f9e8f', '#fff');
      face();
      rect(INK, -13, -17, 26, 6, 3);
      for (const x of [-9, 0, 9]) circ(x, -18, 4, x ? '#e5566a' : GOLD);
      circ(17, 16 - k, 9, '#c98a1f');
      circ(17, 16 - k, 6, GOLD);
      circ(17, 16 - k, 2.4, '#c98a1f');
      g.restore();
    },
  ],
  // 花车：大红鲤鱼跃在莲座上
  float: [
    130,
    112,
    k => {
      rect('#8a4b2a', -52, 16, 104, 16, 5);
      poly(RED, -56, 2, 56, 2, 50, 20, -50, 20);
      line(GOLD, 3, -54, 4, 54, 4);
      for (let i = -4; i <= 4; i++) ell(i * 12, 20, 6, 9, i % 2 ? '#e58a96' : '#f7b7c0');
      g.save();
      g.translate(0, -22 - k * 0.5);
      g.rotate(-0.2);
      poly('#e8453c', -24, 0, -42, -16, -36, 2, -42, 18);
      ell(2, 0, 30, 19, '#f0762c');
      ell(4, 6, 24, 11, '#ffd75e');
      for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) arc(RED, 2, -14 + i * 11, j * 9, 6, -1.2, 1.2);
      poly(RED, -6, -16, 6, -32, 16, -16);
      circ(19, -5, 6, '#fff');
      circ(20.5, -5, 3, INK);
      arc(INK, 2, 28, 3, 4, 1.6, 3.6);
      g.restore();
      for (const x of [-44, 44]) {
        line('#8a4b2a', 3, x, 4, x, -34);
        parLantern(x, -34, 10);
      }
      parWheel(-34, 34, k);
      parWheel(34, 34, k);
    },
  ],
  // 提灯的娃娃
  kid: [
    62,
    76,
    k => {
      g.save();
      g.translate(-6, 6);
      g.scale(0.86, 0.86);
      body(k, '#e2566c', '#f0b429');
      face();
      for (const d of [-1, 1]) {
        circ(d * 11, -15, 6, INK);
        circ(d * 11, -10, 2.6, RED);
      }
      g.fillStyle = INK;
      g.beginPath();
      g.arc(0, -8, 13, Math.PI, 0);
      g.fill();
      g.restore();
      line('#8a4b2a', 2.4, 6, 14, 20, -12);
      parLantern(21, 2 + k * 0.5, 10);
    },
  ],
};
const PAR_SP = Object.fromEntries(
  Object.entries(PAR_ART).map(([k, [w, h, fn]]) => [k, [sprite(w, h, () => fn(3)), sprite(w, h, () => fn(-3))]]),
);
export const parSprite = (k: string) => PAR_SP[k][0];
// x、y 是身子中心，脚在 y+34 附近
export function parMember(k: string, x: number, y: number, t: number, i: number, dir: number, z = 1) {
  const step = ((t * 5 + i) | 0) % 2,
    hop = calm ? 0 : -Math.abs(Math.sin(t * 7.5 + i * 1.3)) * (k === 'float' || k === 'drum' ? 2 : 5);
  ell(x, y + 36 * z, (k === 'lion' || k === 'float' || k === 'drum' ? 46 : 18) * z, 8 * z, '#0c3d3977');
  put(PAR_SP[k][step], x, y + hop, z, dir, k === 'lion' && !calm ? Math.sin(t * 4) * 0.06 : 0);
}

// 图鉴和练功房的小图标
SP.hapParade = sprite(56, 48, () => {
  parLantern(-12, -2, 13);
  circ(12, 6, 15, '#8a1c22');
  circ(12, 6, 11, PAPER);
  circ(12, 6, 5, RED);
});
SP.hapPhoto = sprite(56, 48, () => {
  line('#5a2f16', 4, 0, 4, -14, 22);
  line('#5a2f16', 4, 0, 4, 14, 22);
  line('#5a2f16', 4, 0, 4, 0, 22);
  rect(INK, -19, -17, 38, 24, 5);
  circ(2, -5, 9, PAPER);
  circ(2, -5, 5, '#3d7fc4');
  rect(RED, -15, -21, 12, 5, 2);
  circ(13, -12, 2.4, GOLD);
});
export { parLantern };
export const parCamera = () => {
  // 摄影师和三脚架：原点在脚边
  poly('#27323a', -34, -30, -22, -30, -20, 0, -36, 0);
  rect('#6b4a34', -42, -58, 28, 32, 8);
  g.save();
  g.translate(-28, -68);
  face();
  rect(INK, -13, -19, 26, 7, 3);
  ell(2, -17, 16, 4, INK);
  g.restore();
  line('#5a2f16', 4, 8, -38, -6, 0);
  line('#5a2f16', 4, 8, -38, 22, 0);
  line('#5a2f16', 4, 8, -38, 8, 2);
  rect(INK, -8, -62, 34, 26, 5);
  circ(9, -49, 9, PAPER);
  circ(9, -49, 5.5, '#3d7fc4');
  circ(11, -51, 2, '#fff');
  rect(RED, -4, -68, 14, 7, 2);
  line('#6b4a34', 6, -20, -50, -6, -52);
};
SP.parCamera = sprite(96, 180, parCamera);

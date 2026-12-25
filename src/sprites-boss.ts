// 贴纸：四个大 Boss
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, sprite, swirl } from './gfx';
import { SP } from './sprites';

Object.assign(SP, {
  boss: sprite(
    170,
    150,
    () => {
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * 0.9 + (i / 12) * Math.PI * 1.2;
        circ(Math.cos(a) * 58, -6 + Math.sin(a) * 52, 17, i % 2 ? '#e8762c' : GOLD);
      }
      rect('#5a1f6b', -52, 38, 26, 30, 9);
      rect('#5a1f6b', 26, 38, 26, 30, 9);
      ell(0, 18, 56, 42, '#7a2f8f');
      circ(0, -6, 49, '#8f3ba6');
      poly(PAPER, -30, -42, -58, -70, -44, -28);
      poly(PAPER, 30, -42, 58, -70, 44, -28);
      line(GOLD, 8, -34, -28, -10, -17);
      line(GOLD, 8, 34, -28, 10, -17);
      circ(-20, -8, 12, '#fff');
      circ(20, -8, 12, '#fff');
      circ(-17, -6, 6, RED);
      circ(17, -6, 6, RED);
      ell(0, 8, 12, 8, GOLD);
      circ(-4, 9, 2.5, INK);
      circ(4, 9, 2.5, INK);
      rect('#4a0f28', -32, 19, 64, 24, 12);
      for (let i = 0; i < 6; i++) poly('#fff', -29 + i * 10, 19, -19 + i * 10, 19, -24 + i * 10, 30);
      poly('#fff', -24, 43, -14, 43, -19, 31);
      poly('#fff', 24, 43, 14, 43, 19, 31);
      swirl(GOLD, 3.5, -42, 14, 10);
      swirl(GOLD, 3.5, 42, 14, 10, -1);
      circ(0, -38, 6, '#2fb5a0');
    },
    3.5,
  ),
  boss2: sprite(
    170,
    150,
    () => {
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * 0.9 + (i / 12) * Math.PI * 1.2;
        circ(Math.cos(a) * 58, -6 + Math.sin(a) * 52, 17, i % 2 ? '#2b1a30' : GOLD);
      }
      rect('#5a0d16', -52, 38, 26, 30, 9);
      rect('#5a0d16', 26, 38, 26, 30, 9);
      ell(0, 18, 56, 42, '#8c1420');
      circ(0, -6, 49, '#c02a34');
      poly(PAPER, -30, -42, -58, -70, -44, -28);
      poly(PAPER, 30, -42, 58, -70, 44, -28);
      line(GOLD, 8, -34, -28, -10, -17);
      line(GOLD, 8, 34, -28, 10, -17);
      circ(-20, -8, 12, '#fff');
      circ(20, -8, 12, '#fff');
      circ(-17, -6, 6, RED);
      circ(17, -6, 6, RED);
      ell(0, 8, 12, 8, GOLD);
      circ(-4, 9, 2.5, INK);
      circ(4, 9, 2.5, INK);
      rect('#4a0f28', -32, 19, 64, 24, 12);
      for (let i = 0; i < 6; i++) poly('#fff', -29 + i * 10, 19, -19 + i * 10, 19, -24 + i * 10, 30);
      poly('#fff', -24, 43, -14, 43, -19, 31);
      poly('#fff', 24, 43, 14, 43, 19, 31);
      swirl(GOLD, 3.5, -42, 14, 10);
      swirl(GOLD, 3.5, 42, 14, 10, -1);
      circ(0, -38, 6, '#2fb5a0');
    },
    3.5,
  ),
  xi: sprite(
    120,
    116,
    () => {
      rect('#16305c', -38, 30, 20, 24, 7);
      rect('#16305c', 18, 30, 20, 24, 7);
      ell(0, 10, 44, 38, '#1f447f');
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 1.1 + (i / 6) * Math.PI * 0.8;
        poly(
          '#0f2347',
          Math.cos(a - 0.16) * 36,
          4 + Math.sin(a - 0.16) * 34,
          Math.cos(a) * 56,
          4 + Math.sin(a) * 52,
          Math.cos(a + 0.16) * 36,
          4 + Math.sin(a + 0.16) * 34,
        );
      }
      circ(0, 2, 17, '#fff');
      circ(3, 4, 8, RED);
      circ(5, 2, 3, '#fff');
      line(GOLD, 6, -20, -14, 18, -20);
      rect('#0b1730', -26, 24, 52, 16, 8);
      for (let i = 0; i < 6; i++) poly('#fff', -23 + i * 8, 24, -15 + i * 8, 24, -19 + i * 8, 34);
      swirl('#6fa0e8', 2.5, -32, 14, 7);
      swirl('#6fa0e8', 2.5, 32, 14, 7, -1);
    },
    3,
  ),
  king: sprite(
    150,
    150,
    () => {
      // 除夕夜来摸小孩头的祟：黑乎乎胖墩墩、白手、大圆眼，夜里冷，披着小花被
      g.fillStyle = '#c9424a';
      g.beginPath();
      g.moveTo(-42, -44);
      g.quadraticCurveTo(0, -78, 42, -44);
      g.quadraticCurveTo(72, -4, 68, 52);
      for (let i = 0; i < 8; i++) g.quadraticCurveTo(59.5 - i * 17, 68, 51 - i * 17, 52);
      g.quadraticCurveTo(-72, -4, -42, -44);
      g.fill();
      for (const [x, y] of [
        [-57, 10],
        [-52, 40],
        [57, 10],
        [52, 40],
        [-38, -46],
        [38, -46],
      ]) {
        for (let k = 0; k < 5; k++) circ(x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 3.6, '#ffe3a0');
        circ(x, y, 3, '#3f9e8c');
      }
      for (const s of [-1, 1]) ell(s * 22, 62, 17, 9, '#1d1726');
      ell(0, 12, 49, 51, '#2b2436');
      circ(0, -15, 37, '#2b2436');
      ell(0, 34, 27, 22, '#3a3149');
      // 被子边搭在头顶
      g.strokeStyle = '#3f9e8c';
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-44, -28);
      g.quadraticCurveTo(-30, -60, 0, -58);
      g.quadraticCurveTo(30, -60, 44, -28);
      g.stroke();
      for (const x of [-30, -15, 0, 15, 30]) circ(x, -56 + (x * x) / 55, 2.6, GOLD);
      // 大圆眼和倒八字眉：想凶，看着憨
      for (const s of [-1, 1]) {
        circ(s * 17, -20, 15, '#fff');
        circ(s * 14, -17, 7.5, INK);
        circ(s * 14 - 3, -20, 2.8, '#fff');
        line('#0f0c16', 7, s * 32, -41, s * 7, -34);
        ell(s * 31, -1, 7, 4.5, '#ff7f8e');
      }
      g.fillStyle = '#7a1f34';
      g.beginPath();
      g.moveTo(-17, 2);
      g.quadraticCurveTo(0, -3, 17, 2);
      g.quadraticCurveTo(0, 26, -17, 2);
      g.fill();
      poly('#fff', -11, 1, -7, 9, -3, 0);
      poly('#fff', 3, 0, 7, 9, 11, 1);
      // 一双白手
      for (const s of [-1, 1]) {
        line('#2b2436', 17, s * 38, 6, s * 52, 22);
        circ(s * 56, 26, 13, '#fff');
        for (const [x, y] of [
          [64, 16],
          [69, 27],
          [64, 38],
          [46, 17],
        ])
          line('#fff', 8, s * 56, 26, s * x, y);
        line('#b9b2c8', 1.6, s * 59, 22, s * 66, 20);
        line('#b9b2c8', 1.6, s * 59, 30, s * 66, 33);
      }
    },
    3.5,
  ),
});

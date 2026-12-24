// 贴纸：四个大 Boss
import { RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, sprite, swirl } from './gfx';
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
      rect('#59666b', -56, 38, 112, 28, 8);
      rect(GOLD, -56, 44, 112, 5);
      rect('#8d9aa0', -44, 2, 88, 42, 18);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * 0.85 + (i / 11) * Math.PI * 1.3;
        circ(Math.cos(a) * 48, -14 + Math.sin(a) * 44, 14, i % 2 ? '#7b888e' : '#98a5aa');
      }
      circ(0, -14, 43, '#b4bfc3');
      line('#4b565b', 8, -30, -34, -8, -24);
      line('#4b565b', 8, 30, -34, 8, -24);
      circ(-17, -15, 8, '#ffdf5e');
      circ(17, -15, 8, '#ffdf5e');
      circ(-15, -14, 4, RED);
      circ(19, -14, 4, RED);
      ell(0, -1, 10, 6, '#7b888e');
      rect('#3a4347', -26, 8, 52, 17, 8);
      for (let i = 0; i < 5; i++) poly('#fff', -23 + i * 9.5, 8, -14 + i * 9.5, 8, -18 + i * 9.5, 18);
      poly(GOLD, -22, -50, -26, -70, -10, -60, 0, -74, 10, -60, 26, -70, 22, -50);
      circ(0, -57, 4, RED);
    },
    3.5,
  ),
});

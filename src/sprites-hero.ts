// 贴纸：四个角色和大 Boss
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite } from './gfx';
import { SP } from './sprites';
import { RIG, heroPose } from './hero-rig';
import './hero-lion';

export const face = (skin = '#f7cfa8') => {
  circ(0, -4, 13, skin);
  circ(-5, -3, 2.1, INK);
  circ(5, -3, 2.1, INK);
  circ(-9, 1, 2.6, '#f09a86');
  circ(9, 1, 2.6, '#f09a86');
  arc(INK, 1.8, 0, 0, 3.6, 0.3, 2.8);
};
export const body = (k, coat, cape, pants = '#27323a') => {
  poly(cape, -9, 8, 9, 8, 19 + k, 29, 7, 26, 0, 30, -7, 26, -19 + k, 29);
  line(pants, 7, -5, 22, -6 + k, 31);
  line(pants, 7, 5, 22, 6 + k, 31);
  rect(GOLD, -12 + k, 29, 11, 5, 2);
  rect(GOLD, 1 + k, 29, 11, 5, 2);
  rect(coat, -11, 7, 22, 18, 6);
  rect(GOLD, -11, 17, 22, 4);
  line(coat, 6, -11, 12, -17, 17 - k);
  line(coat, 6, 11, 12, 17, 17 + k);
  circ(-17, 19 - k, 3.4, '#f7cfa8');
  circ(17, 19 + k, 3.4, '#f7cfa8');
};
export const lionHat = () => {
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    circ(Math.cos(a) * 17, -11 + Math.sin(a) * 4 + 3, 4.6, '#fff');
  }
  g.fillStyle = RED;
  g.beginPath();
  g.arc(0, -15, 16, Math.PI, 0);
  g.fill();
  rect(RED, -16, -16, 32, 5);
  for (let i = -3; i < 4; i++) circ(i * 5, -10, 3.4, '#fff');
  circ(-7, -20, 4.6, '#fff');
  circ(7, -20, 4.6, '#fff');
  circ(-6, -20, 2.2, INK);
  circ(8, -20, 2.2, INK);
  line(GOLD, 3, -12, -26, -4, -25);
  line(GOLD, 3, 12, -26, 4, -25);
  circ(0, -31, 4, '#2f9e8f');
  ell(0, -15, 3.6, 2.4, GOLD);
  circ(-16, -25, 4, GOLD);
  circ(16, -25, 4, GOLD);
};
const rigPair = k => (['stand', 'walk'] as const).map(p => sprite(RIG[k].w, RIG[k].h, () => RIG[k].draw(heroPose(p))));
export const two = fn => [0, 1].map(f => sprite(52, 78, () => fn(f ? 3 : -3)));
Object.assign(SP, {
  // 换了动作系统的角色：[0] 站姿、[1] 走姿，主界面、图鉴、合影这些地方在用
  lion: rigPair('lion'),
  dragon: two(k => {
    body(k, '#2f9e8f', '#f0b429');
    face();
    g.fillStyle = '#1d7568';
    g.beginPath();
    g.arc(0, -10, 15, Math.PI, 0);
    g.fill();
    rect('#1d7568', -15, -11, 30, 4);
    poly(GOLD, -12, -18, -20, -33, -5, -23);
    poly(GOLD, 12, -18, 20, -33, 5, -23);
    for (let i = -2; i < 3; i++) circ(i * 6, -23 + Math.abs(i) * 2, 3, '#59c9a5');
    circ(0, -15, 3.5, RED);
  }),
  stilts: two(k => {
    line('#8a4b2a', 4, -6, 18, -7 + k, 37);
    line('#8a4b2a', 4, 6, 18, 7 + k, 37);
    rect('#8a4b2a', -11 + k, 34, 9, 4, 1);
    rect('#8a4b2a', 3 + k, 34, 9, 4, 1);
    g.save();
    g.translate(0, -8);
    body(0, '#7d4ea3', '#e58a96', '#fff');
    face();
    rect(INK, -14, -17, 28, 5, 2);
    poly(INK, -10, -17, -7, -28, 7, -28, 10, -17);
    circ(0, -20, 3, GOLD);
    circ(13, -22, 4, '#e5566a');
    g.restore();
  }),
  smith: two(k => {
    body(k, '#6b4a34', '#3f5560');
    rect('#3a2a22', -8, 10, 16, 16, 3);
    face('#e0a57a');
    poly('#e0b45c', -22, -10, 0, -27, 22, -10);
    line('#a8783a', 2, -19, -11, 19, -11);
    line('#a8783a', 1.5, -9, -14, 0, -25, 9, -14);
    line('#6b4a34', 2.2, -4, 3, 4, 3);
  }),
});

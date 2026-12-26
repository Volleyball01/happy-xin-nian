// 贴纸：四个角色和大 Boss
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite } from './gfx';
import { SP } from './sprites';
import { heroPose, rigSprite } from './hero-rig';
import './hero-lion';
import './hero-dragon';
import './hero-stilts';
import './hero-smith';
import './hero-chef';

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
// 换了动作系统的角色：[0] 站姿、[1] 走姿，主界面、图鉴、合影这些地方在用
const rigPair = (k: string) => (['stand', 'walk'] as const).map(p => rigSprite(k, () => heroPose(p)));
export const two = fn => [0, 1].map(f => sprite(52, 78, () => fn(f ? 3 : -3)));
Object.assign(SP, {
  lion: rigPair('lion'),
  dragon: rigPair('dragon'),
  stilts: rigPair('stilts'),
  smith: rigPair('smith'),
  chef: rigPair('chef'),
  // 变身和化金龙（金狮王的在 morph-lion-draw.ts）
  dragon2: rigPair('dragon2'),
  stilts2: rigPair('stilts2'),
  smith2: rigPair('smith2'),
  chef2: rigPair('chef2'),
});

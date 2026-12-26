// 求签的贴纸：签筒里一支背面朝上的签，和图鉴、快速体验用的签筒
import { g, RED, GOLD, PAPER, rect, line, ell, sprite } from './gfx';
import { SP } from './sprites';

const BAM = '#e9c987',
  BAM_D = '#b98a45',
  DEEP = '#8f1d1a';
const stick = (h: number) => {
  rect(BAM, -7, -h / 2, 14, h, 6);
  rect(RED, -7, -h / 2, 14, h * 0.3, 6);
  rect(RED, -7, -h / 2 + 8, 14, h * 0.3 - 8, 0);
  line(GOLD, 2, -7, -h / 2 + h * 0.3, 7, -h / 2 + h * 0.3);
  line(BAM_D, 1.4, -2.5, -h / 2 + h * 0.38, -2.5, h / 2 - 7);
  ell(0, -h / 2 + h * 0.15, 3, 3, GOLD);
};
Object.assign(SP, {
  lotStick: sprite(26, 88, () => stick(80), 2),
  lot: sprite(
    60,
    74,
    () => {
      for (const [x, a, h] of [
        [-13, -0.24, 40],
        [13, 0.24, 40],
        [-4, -0.06, 48],
        [6, 0.1, 44],
      ]) {
        g.save();
        g.translate(x, -14);
        g.rotate(a);
        stick(h);
        g.restore();
      }
      rect(DEEP, -20, -8, 40, 40, 7);
      rect(RED, -20, -8, 40, 36, 7);
      rect(GOLD, -20, -3, 40, 4, 0);
      rect(GOLD, -20, 21, 40, 4, 0);
      rect(PAPER, -9, 3, 18, 16, 3);
      g.fillStyle = RED;
      g.font = '700 14px "Ma Shan Zheng",KaiTi,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('签', 0, 11.5);
    },
    2,
  ),
});

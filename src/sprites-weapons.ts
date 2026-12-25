// 贴纸：武器、宝物和印章图标
import { GOD2 } from './gods-data';
import { g, RED, GOLD, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';

export const seal = (t, c = RED, fg = '#ffe9b8') =>
  sprite(
    36,
    36,
    () => {
      rect(c, -16, -16, 32, 32, 8);
      g.strokeStyle = fg;
      g.lineWidth = 1.6;
      g.beginPath();
      g.roundRect(-13, -13, 26, 26, 5);
      g.stroke();
      g.fillStyle = fg;
      g.font = '700 19px KaiTi,"Microsoft YaHei",serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, 0, 1);
    },
    2,
  );
Object.assign(SP, {
  scale: sprite(
    30,
    30,
    () => {
      circ(0, 0, 13, '#2f9e8f');
      arc(GOLD, 2.5, 0, 2, 8, Math.PI, 0);
      arc('#59c9a5', 2.5, 0, 7, 8, Math.PI, 0);
      poly(GOLD, -5, -12, 0, -17, 5, -12);
    },
    2,
  ),
  iron: sprite(
    10,
    10,
    () => {
      circ(0, 0, 4.5, '#ff9a2e');
      circ(0, 0, 2.3, '#fff3b0');
    },
    0,
  ),
  ironI: sprite(
    38,
    38,
    () => {
      line('#6b4a34', 4, -15, 15, -3, 3);
      ell(0, 0, 7, 5, '#59666b', -0.7);
      for (let i = 0; i < 9; i++) {
        const a = -1.4 + i * 0.16,
          r = 9 + (i % 3) * 4;
        circ(4 + Math.cos(a) * r, -2 + Math.sin(a) * r, 2.4, i % 2 ? '#ffdf5e' : '#ff8a2e');
      }
    },
    2,
  ),
  censer: sprite(
    34,
    40,
    () => {
      rect('#a86a10', -11, 14, 5, 5);
      rect('#a86a10', 6, 14, 5, 5);
      ell(0, 8, 14, 9, GOLD);
      rect('#a86a10', -15, 1, 30, 4, 2);
      for (const x of [-5, 0, 5]) {
        line(RED, 2, x, 1, x, -9);
        swirl('#a9c7b8', 1.8, x, -14, 3.4);
      }
    },
    2,
  ),
  lock: sprite(
    34,
    36,
    () => {
      arc(GOLD, 3, 0, -6, 9, Math.PI, 0);
      rect(GOLD, -14, -6, 28, 18, 8);
      g.fillStyle = RED;
      g.font = '700 12px KaiTi,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('平安', 0, 4);
      for (const x of [-7, 0, 7]) circ(x, 15, 2.2, '#a86a10');
    },
    2,
  ),
  wind: sprite(
    34,
    44,
    () => {
      line('#8a4b2a', 3, 0, -6, 0, 21);
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate(0, -6);
        g.rotate((i * Math.PI) / 2);
        poly([RED, GOLD, '#2f9e8f', '#7d4ea3'][i], 0, 0, 0, -14, 11, -11);
        g.restore();
      }
      circ(0, -6, 3, '#fff');
    },
    2,
  ),
  rope: sprite(
    34,
    34,
    () => {
      arc(RED, 4.5, 0, -2, 10, 0, 7);
      circ(0, 8, 5, GOLD);
      line(RED, 2.5, -3, 12, -5, 17);
      line(RED, 2.5, 3, 12, 5, 17);
    },
    2,
  ),
});
for (const [k, t, c] of [
  ['roll2', '翻'],
  ['rollcd', '轻'],
  ['ram', '撞'],
  ['ramst', '晕'],
  ['chain', '连', '#7d4ea3'],
  ['root', '定', '#7d4ea3'],
  ['daze', '棒', '#7d4ea3'],
  ['hp', '命', '#1d7568'],
  ['atk', '力', '#1d7568'],
  ['spd', '脚', '#1d7568'],
  ['crit', '气', '#1d7568'],
  ['leech', '吸', '#1d7568'],
  ['multi', '多', '#1d7568'],
  ['kb', '推', '#1d7568'],
  ['luck', '运', '#1d7568'],
  ['arm', '铁', '#1d7568'],
  ['small', '小', '#1d7568'],
  ['big', '大', '#1d7568'],
  ['guanyin', '菩'],
  ['shengshang', '钟'],
  ['zuzong', '祖'],
  ['mazu', '妈'],
  ['laotian', '天'],
  ['huang', '皇'],
  ['caishen', '财'],
  ...Object.entries(GOD2).map(([k, o]) => [k, o.seal]),
  ['mi', '谜'],
  ['curse', '赌', '#3a1416'],
])
  SP[k] = seal(t, c || RED);

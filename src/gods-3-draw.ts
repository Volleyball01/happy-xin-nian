// 雷公电母、龙王、土地公、福禄寿：画面。只读状态，不影响玩法。
import { P, T, W, H } from './state';
import { TAU, clamp, hash } from './util';
import { calm } from './dom';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, put, texOf, stamp } from './gfx';
import { SP } from './sprites';
import { qualNow } from './quality-ui';
import { G3_VIS, g3Hook } from './gods-3';
import { note, near, onScreen, need, spark, heal } from './stats';
import { hurt, lvD } from './combat';
import { add } from './spawn';
import { mapAt } from './map';
import { wpick } from './save';
import { FOOD, ITEM } from './data-world';
import { sfx } from './audio';

// ---------- 贴纸：雷公、电母 ----------
const g3LeiArt = () => {
  // 两只蓝翅膀展开在后
  for (const f of [-1, 1]) {
    poly('#4f97c9', 10 * f, -16, 46 * f, -40, 38 * f, -24, 43 * f, -14, 31 * f, -12, 34 * f, -2, 20 * f, -4);
    poly('#8fd0ef', 15 * f, -17, 38 * f, -34, 32 * f, -22, 36 * f, -15, 25 * f, -12);
    line('#f0b429', 2.2, 13 * f, -15, 33 * f, -29);
  }
  // 靴子
  rect('#5a1a16', -12, 30, 11, 8, 3);
  rect('#5a1a16', 2, 30, 11, 8, 3);
  // 红甲和腰带，胸口一道小闪电
  rect('#c9252d', -16, 4, 32, 28, 10);
  rect('#a3151c', -16, 22, 32, 6, 3);
  rect(GOLD, -17, 22, 34, 4, 2);
  poly('#ffe08a', -2, 7, 4, 7, 1, 14, 5, 14, -2, 23, -1, 16, -5, 16);
  // 胳膊和手
  line('#c9252d', 8, -14, 9, -28, 2);
  line('#c9252d', 8, 14, 9, 28, 0);
  circ(-31, 1, 5, '#f2c49b');
  circ(31, -2, 5, '#f2c49b');
  // 左手拿凿子
  line('#8a5a3a', 5, -35, 7, -30, 0);
  line('#aab6bc', 4.5, -28, 1, -22, -32);
  line('#eef6fa', 1.5, -27, -2, -23, -29);
  poly('#dbe6ea', -18, -42, -26, -33, -19, -29);
  // 右手举锤
  line('#8a4b2a', 5.5, 31, 7, 35, -27);
  line('#c98a56', 2, 30, 6, 34, -25);
  g.save();
  g.translate(36, -32);
  g.rotate(-0.3);
  rect('#6f7d83', -11, -7, 22, 14, 3);
  rect('#b8c4c8', -6, -5, 12, 4, 2);
  rect(GOLD, -11, -7, 4.5, 14, 1.5);
  rect(GOLD, 6.5, -7, 4.5, 14, 1.5);
  g.restore();
  // 红发和头箍
  poly('#e8561e', -16, -22, -28, -35, -13, -34);
  poly('#e8561e', 16, -22, 28, -35, 13, -34);
  circ(0, -16, 18, '#f7cfa8');
  rect(GOLD, -18, -27, 36, 5, 2);
  poly(RED, -12, -28, 0, -46, 12, -28);
  line('#ffb63e', 1.8, -6, -28, 0, -43, 6, -28);
  circ(0, -47, 3, GOLD);
  // 眼睛和腮红
  circ(-7, -19, 5, '#fff');
  circ(7, -19, 5, '#fff');
  circ(-6, -19, 2.4, INK);
  circ(8, -19, 2.4, INK);
  circ(-8, -21, 1.2, '#fff');
  circ(6, -21, 1.2, '#fff');
  circ(-12, -11, 3.6, '#f09a86');
  circ(12, -11, 3.6, '#f09a86');
  // 大鸟嘴
  poly('#f0a02e', -9, -14, 9, -14, 0, -1);
  poly('#ffd35e', -6, -13, 6, -13, 0, -5);
  line('#c9751c', 1.4, -5, -8, 5, -8);
};

const g3DianArt = () => {
  // 脚下小云
  ell(-15, 39, 13, 6, '#dff4fa');
  ell(15, 39, 13, 6, '#dff4fa');
  ell(0, 42, 26, 9, '#dff4fa');
  // 头发和双髻
  circ(0, -18, 21, '#2f2436');
  circ(-15, -36, 8, '#2f2436');
  circ(15, -36, 8, '#2f2436');
  line(GOLD, 2.5, -15, -38, -25, -43);
  line(GOLD, 2.5, 15, -38, 25, -43);
  circ(-25, -43, 2.6, '#ffe08a');
  circ(25, -43, 2.6, '#ffe08a');
  // 红裙金腰带
  poly('#c9252d', -12, 6, 12, 6, 24, 36, 0, 41, -24, 36);
  poly('#e5566a', -7, 7, 7, 7, 13, 33, 0, 37, -13, 33);
  rect(GOLD, -14, 20, 28, 5, 2);
  arc('#ffe08a', 2.5, 0, 37, 15, 0.25, Math.PI - 0.25);
  // 举起的胳膊
  line('#e5566a', 7, -11, 8, -29, -11);
  line('#e5566a', 7, 11, 8, 29, -11);
  circ(-29, -12, 4, GOLD);
  circ(29, -12, 4, GOLD);
  // 两面金边镜子
  for (const [mx, my] of [
    [-34, -24],
    [34, -24],
  ]) {
    circ(mx, my, 14, GOLD);
    circ(mx, my, 11.5, '#b9ecf5');
    arc('#7fb8c9', 1.5, mx, my, 11.5, 0, TAU);
    arc('#fff', 2, mx, my, 8, 3.6, 5.2);
    circ(mx - 3, my - 4, 3.4, '#fff');
    line('#fff', 1.8, mx + 8, my - 15, mx + 8, my - 10);
    line('#fff', 1.8, mx + 5.5, my - 12.5, mx + 10.5, my - 12.5);
  }
  // 手握着镜子
  circ(-31, -8, 4.6, '#f9d3b0');
  circ(31, -8, 4.6, '#f9d3b0');
  // 脸
  circ(0, -15, 16, '#f9d3b0');
  poly('#2f2436', -16, -20, -12, -32, 0, -25, 12, -32, 16, -20, 8, -27, 0, -23, -8, -27);
  circ(-6, -17, 4, '#fff');
  circ(6, -17, 4, '#fff');
  circ(-5, -17, 2, INK);
  circ(7, -17, 2, INK);
  circ(-7, -7, 3, '#f09a86');
  circ(7, -7, 3, '#f09a86');
  circ(-10, -11, 3, '#f09a86');
  circ(10, -11, 3, '#f09a86');
  ell(0, -8, 3, 1.8, '#d94a55');
  circ(0, -25, 1.8, RED);
};

// ---------- 贴纸：龙王（龙头人身、蓝袍、珊瑚角、胡须） ----------
const g3LongArt = () => {
  // 脚下祥云
  ell(-12, 52, 16, 6, '#dff4fa');
  ell(12, 52, 16, 6, '#dff4fa');
  ell(0, 55, 21, 7, '#cfeef8');
  // 蓝袍和浅蓝前襟
  poly('#2a6fb0', -16, 6, 16, 6, 27, 45, 0, 52, -27, 45);
  poly('#4a96d6', -8, 8, 8, 8, 13, 44, 0, 48, -13, 44);
  line(GOLD, 3.5, -10, 8, 0, 22, 10, 8);
  rect(GOLD, -18, 26, 36, 6, 2);
  circ(0, 29, 3.6, '#59c9a5');
  arc('#bfe6ff', 2, -10, 39, 6, 0, Math.PI);
  arc('#bfe6ff', 2, 5, 40, 6, 0, Math.PI);
  // 袖子、手和金龙珠
  line('#2a6fb0', 10, -14, 10, -28, 22);
  line('#2a6fb0', 10, 14, 10, 28, 22);
  circ(-30, 23, 4.5, '#f2c49b');
  circ(30, 22, 4.5, '#f2c49b');
  circ(30, 14, 6.5, '#ffe08a');
  arc('#fff', 1.8, 30, 14, 4.6, 3.4, 5);
  circ(28.5, 12.5, 1.8, '#fff');
  // 鬃毛
  poly('#1d5f8a', -20, -24, -40, -38, -31, -23, -42, -13, -25, -10);
  poly('#1d5f8a', 20, -24, 40, -38, 31, -23, 42, -13, 25, -10);
  // 珊瑚角
  for (const f of [-1, 1]) {
    line('#e8564a', 5, 11 * f, -38, 17 * f, -55);
    line('#e8564a', 3.5, 14 * f, -47, 25 * f, -55);
    line('#e8564a', 3.5, 15 * f, -46, 23 * f, -42);
    line('#ff9a8a', 1.5, 11 * f, -38, 17 * f, -55);
    circ(17 * f, -56, 2.6, '#ff9a8a');
    circ(25 * f, -56, 2.3, '#ff9a8a');
    circ(23 * f, -41, 2.3, '#ff9a8a');
  }
  // 龙头和吻部
  ell(0, -23, 22, 20, '#3d8fbf');
  ell(0, -11, 18, 11, '#5bb5d6');
  // 眼睛、眉毛
  circ(-9, -27, 6.5, '#fff');
  circ(9, -27, 6.5, '#fff');
  circ(-8, -27, 3.6, GOLD);
  circ(10, -27, 3.6, GOLD);
  circ(-8, -27, 2, INK);
  circ(10, -27, 2, INK);
  circ(-9.6, -28.6, 1.1, '#fff');
  circ(8.4, -28.6, 1.1, '#fff');
  line('#1d4a66', 3, -17, -34, -4, -36);
  line('#1d4a66', 3, 17, -34, 4, -36);
  // 鼻孔和笑嘴
  circ(-6, -11, 2, '#1d5f8a');
  circ(6, -11, 2, '#1d5f8a');
  arc('#1d4a66', 2, 0, -10, 8, 0.2, Math.PI - 0.2);
  // 长胡须和龙须
  line('#eaf8ff', 2.5, -16, -10, -30, -4, -35, 6);
  line('#eaf8ff', 2.5, 16, -10, 30, -4, 35, 6);
  poly('#eaf8ff', -11, -4, 11, -4, 8, 8, 3, 20, 0, 13, -3, 20, -8, 8);
  line('#cfe8f5', 1.8, -5, -2, -4, 10);
  line('#cfe8f5', 1.8, 5, -2, 4, 10);
};

// ---------- 贴纸：土地公（矮胖老头、拐杖、白胡子） ----------
const g3TuArt = () => {
  // 小鞋和圆滚滚的袍子
  rect(INK, -13, 36, 11, 5, 2);
  rect(INK, 2, 36, 11, 5, 2);
  ell(0, 18, 21, 19, '#b56a3a');
  ell(0, 21, 13, 12, '#d08a52');
  rect('#c9252d', -20, 27, 40, 5, 2);
  rect(GOLD, -5, 26, 10, 7, 2);
  // 胳膊和手
  line('#b56a3a', 7, -17, 12, -26, 20);
  line('#b56a3a', 7, 17, 12, 26, 10);
  circ(-27, 21, 4.5, '#f7cfa8');
  circ(26, 11, 4.5, '#f7cfa8');
  // 头、大耳朵、白发
  circ(0, -10, 18, '#f7cfa8');
  circ(-19, -10, 5, '#f7cfa8');
  circ(19, -10, 5, '#f7cfa8');
  circ(-17, -20, 5, '#f7f7f2');
  circ(17, -20, 5, '#f7f7f2');
  // 小帽和玉扣
  poly('#8a4b2a', -12, -26, 0, -40, 12, -26);
  rect(GOLD, -12, -27, 24, 4, 2);
  circ(0, -32, 3, '#59c9a5');
  // 白眉、眯眼、红脸颊、鼻子
  line('#fff', 3, -12, -17, -4, -15);
  line('#fff', 3, 12, -17, 4, -15);
  circ(-7, -10, 2.6, INK);
  circ(7, -10, 2.6, INK);
  circ(-12, -4, 3.6, '#f09a86');
  circ(12, -4, 3.6, '#f09a86');
  ell(0, -5, 3, 2.6, '#e8a87a');
  // 白胡子
  poly('#f7f7f2', -13, -3, 13, -3, 8, 10, 3, 19, 0, 13, -3, 19, -8, 10);
  line('#d9d9d2', 1.6, -6, 1, -5, 12);
  line('#d9d9d2', 1.6, 6, 1, 5, 12);
  line('#f7f7f2', 3, -7, -3, -2, -5);
  line('#f7f7f2', 3, 7, -3, 2, -5);
  // 弯头拐杖
  line('#8a4b2a', 4, 29, 45, 28, 10, 26, -16, 21, -22, 14, -21, 12, -15);
  line('#c98a56', 1.6, 29, 43, 28, 10, 26, -16, 21, -22, 14, -21);
};

// ---------- 贴纸：福禄寿三星 ----------
const g3FuArt = () => {
  // 红袍、金边
  poly('#c9252d', -15, 8, 15, 8, 22, 42, 0, 46, -22, 42);
  poly('#e5566a', -7, 8, 7, 8, 12, 38, 0, 42, -12, 38);
  circ(-10, 28, 2.5, GOLD);
  circ(8, 32, 2.5, GOLD);
  circ(0, 22, 2.3, GOLD);
  line('#c9252d', 8, -13, 10, -4, 24);
  // 福星的脸、红帽、白胡子
  circ(-3, -14, 14, '#f7cfa8');
  rect(RED, -15, -30, 24, 8, 3);
  rect(GOLD, -16, -25, 26, 4, 2);
  circ(-3, -32, 3.5, GOLD);
  poly('#f7f7f2', -12, -5, 6, -5, 2, 6, -3, 12, -8, 5);
  circ(-8, -14, 2.2, INK);
  circ(2, -14, 2.2, INK);
  line('#fff', 2.4, -12, -19, -5, -17);
  line('#fff', 2.4, 1, -19, 7, -17);
  circ(-12, -9, 3, '#f09a86');
  arc(INK, 1.8, -3, -10, 4, 0.2, Math.PI - 0.2);
  // 怀里的小孩
  ell(10, 24, 10, 11, '#e5566a');
  rect(GOLD, 0, 26, 20, 3, 1.5);
  circ(10, 6, 9, '#f9d3b0');
  circ(10, -2, 3.5, '#3a1416');
  circ(5, -1, 2.6, '#3a1416');
  circ(15, -1, 2.6, '#3a1416');
  circ(7, 5, 1.8, INK);
  circ(13, 5, 1.8, INK);
  circ(7, 9, 2, '#f09a86');
  circ(13, 9, 2, '#f09a86');
  arc(INK, 1.4, 10, 8, 2.6, 0.2, Math.PI - 0.2);
  circ(5, 16, 4, '#f7cfa8');
};

const g3LuArt = () => {
  // 绿官袍
  poly('#1f7a5a', -15, 8, 15, 8, 21, 42, 0, 46, -21, 42);
  poly('#2f9e78', -7, 8, 7, 8, 12, 38, 0, 42, -12, 38);
  rect(GOLD, -15, 22, 30, 4, 2);
  circ(-8, 31, 2.4, GOLD);
  circ(7, 33, 2.4, GOLD);
  // 左袖、右袖握如意
  line('#1f7a5a', 8, -14, 11, -25, 22);
  circ(-27, 23, 4, '#f7cfa8');
  line('#1f7a5a', 8, 14, 11, 25, 16);
  circ(26, 16, 4, '#f7cfa8');
  // 金如意
  line('#b8860b', 4, 26, 16, 31, -14);
  line(GOLD, 3, 26, 16, 31, -14);
  circ(30, -24, 5.5, GOLD);
  circ(24, -20, 4.5, GOLD);
  circ(36, -20, 4.5, GOLD);
  circ(30, -17, 4.5, GOLD);
  circ(30, -21, 3.5, '#8fe0c4');
  line('#c9252d', 2, 25, 4, 23, 12);
  // 脸、白胡子
  circ(0, -15, 14, '#f7cfa8');
  poly('#f7f7f2', -11, -5, 11, -5, 7, 8, 2, 16, 0, 10, -2, 16, -7, 8);
  // 乌纱帽
  rect('#2a1c2a', -13, -34, 26, 12, 4);
  rect(GOLD, -13, -28, 26, 3.5, 1.5);
  poly('#2a1c2a', -12, -32, -32, -32, -32, -26, -12, -26);
  poly('#2a1c2a', 12, -32, 32, -32, 32, -26, 12, -26);
  rect(GOLD, -32, -30, 20, 2, 1);
  rect(GOLD, 12, -30, 20, 2, 1);
  circ(0, -25, 2.5, '#59c9a5');
  circ(-6, -14, 2.2, INK);
  circ(6, -14, 2.2, INK);
  line('#fff', 2.4, -10, -19, -3, -17);
  line('#fff', 2.4, 10, -19, 3, -17);
  circ(-11, -9, 2.8, '#f09a86');
  circ(11, -9, 2.8, '#f09a86');
  arc(INK, 1.8, 0, -9, 4, 0.2, Math.PI - 0.2);
};

const g3ShouArt = () => {
  // 黄袍、红腰带
  poly('#e8a02e', -15, 8, 15, 8, 21, 42, 0, 46, -21, 42);
  poly('#f0b429', -7, 8, 7, 8, 12, 38, 0, 42, -12, 38);
  rect('#c9252d', -15, 24, 30, 4, 2);
  circ(0, 26, 3, GOLD);
  // 胳膊、手
  line('#e8a02e', 8, -14, 11, -24, 22);
  line('#e8a02e', 8, 14, 11, 26, 20);
  circ(-26, 23, 4, '#f7cfa8');
  // 大额头和脸
  ell(0, -19, 16, 20, '#f7cfa8');
  ell(-4, -29, 5, 3, '#ffeedd');
  circ(-16, -22, 5, '#f7f7f2');
  circ(16, -22, 5, '#f7f7f2');
  // 白眉、眯眼、腮红、鼻子
  line('#fff', 3, -11, -17, -3, -15, -6, -10);
  line('#fff', 3, 11, -17, 3, -15, 6, -10);
  circ(-6, -13, 2.2, INK);
  circ(6, -13, 2.2, INK);
  circ(-11, -8, 3, '#f09a86');
  circ(11, -8, 3, '#f09a86');
  ell(0, -9, 2.5, 2.2, '#e8a87a');
  // 长白胡子
  poly('#f7f7f2', -12, -3, 12, -3, 9, 14, 4, 26, 0, 18, -4, 26, -9, 14);
  line('#d9d9d2', 1.5, -6, 3, -5, 18);
  line('#d9d9d2', 1.5, 6, 3, 5, 18);
  line('#f7f7f2', 3, -6, -5, -2, -7);
  line('#f7f7f2', 3, 6, -5, 2, -7);
  // 手里的仙桃
  ell(25, 13, 11, 10, '#ff8fa3');
  ell(23, 11, 7, 6.5, '#ffc2cc');
  ell(21, 9, 3.2, 2.4, '#fff0f2');
  arc('#e56a7a', 1.8, 25, 13, 9, 0.25, Math.PI - 0.25);
  line('#8a4b2a', 2, 25, 3, 28, -2);
  poly('#59a865', 28, -2, 35, -5, 33, 1);
  circ(24, 24, 4, '#f7cfa8');
};

Object.assign(SP, {
  g3Lei: sprite(100, 116, g3LeiArt),
  g3Dian: sprite(104, 116, g3DianArt),
  g3Long: sprite(112, 128, g3LongArt),
  g3Tu: sprite(92, 100, g3TuArt),
  g3Fu: sprite(88, 104, g3FuArt),
  g3Lu: sprite(88, 104, g3LuArt),
  g3Shou: sprite(88, 104, g3ShouArt),
});

// ---------- 提前画好的光晕、云、土坑 ----------
const g3Glow = (rgb: string, a: number) =>
  texOf(128, 128, 1, () => {
    const l = g.createRadialGradient(0, 0, 0, 0, 0, 64);
    l.addColorStop(0, `rgba(${rgb},${a})`);
    l.addColorStop(0.4, `rgba(${rgb},${a * 0.5})`);
    l.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = l;
    g.fillRect(-64, -64, 128, 128);
  });
const G3_TEX = {
  warm: g3Glow('255,208,112', 0.6),
  cool: g3Glow('176,234,255', 0.65),
  cloud: texOf(220, 130, 1.5, () => {
    ell(-42, 10, 48, 26, '#eaf8fbcc');
    ell(4, -4, 58, 32, '#f3fbffdd');
    ell(48, 8, 46, 25, '#eaf8fbcc');
    ell(8, 20, 66, 24, '#d3eef7aa');
    ell(-24, 0, 34, 22, '#ffffffbb');
    ell(24, -8, 36, 22, '#ffffffcc');
  }),
  pit: texOf(104, 68, 2, () => {
    ell(0, 2, 46, 25, '#9a6a3e');
    ell(0, 5, 37, 19, '#2a1a12');
    ell(0, 8, 28, 13, '#140b07');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + hash(i, 3) * 0.3,
        x = Math.cos(a) * (41 + hash(i, 5) * 5),
        y = 2 + Math.sin(a) * (22 + hash(i, 6) * 4);
      circ(x, y, 2.2 + hash(i, 7) * 2.4, ['#b88452', '#8a5a32', '#d9a86a'][i % 3]);
    }
    circ(-8, 5, 2, '#ffe08a');
    circ(11, 10, 1.6, '#ffe08a');
  }),
};

// 雨丝的参数提前算好：屏幕坐标循环用，每帧不新建对象
const G3_RAIN = Array.from({ length: 84 }, (_, i) => [
  hash(i, 11),
  hash(i, 12),
  0.85 + 0.55 * hash(i, 13),
  11 + 11 * hash(i, 14),
  0.02 + 0.05 * hash(i, 15),
]);
// 福禄寿的铜钱雨参数
const G3_COINS = Array.from({ length: 30 }, (_, i) => [
  hash(i, 21) - 0.5,
  hash(i, 22) * 0.42,
  205 + hash(i, 23) * 150,
  hash(i, 24) < 0.72 ? 0 : 1,
  0.72 + hash(i, 25) * 0.34,
]);

// ---------- 雷公电母 ----------
export function g3LeiTop(s: any) {
  const o = s.o;
  if (!o) return;
  const intro = clamp(1 - (o.intro || 0) / G3_VIS.leiIntro, 0, 1),
    ie = 1 - (1 - intro) ** 2,
    tall = H > W * 1.2;
  const dx = Math.min(W * 0.34, W / 2 - 62),
    baseY = P.y - (tall ? 100 : Math.min(132, H * 0.2));
  const bobL = calm ? 0 : Math.sin(T * 2.2) * 7,
    bobR = calm ? 0 : Math.sin(T * 2.2 + 2.1) * 7;
  const lx = P.x - dx,
    rx = P.x + dx,
    ly = baseY + bobL - (1 - ie) * 60,
    ry = baseY + bobR - (1 - ie) * 60,
    k = 0.95 * (0.7 + 0.3 * ie),
    al = Math.min(1, intro * 2.2);
  g.globalAlpha = 0.4 * al;
  stamp(g, G3_TEX.warm, lx, ly, 1.15 * k);
  stamp(g, G3_TEX.cool, rx, ry, 1.15 * k);
  g.globalAlpha = al;
  put(SP.g3Lei, lx, ly, k, 1, calm ? 0 : Math.sin(T * 1.8) * 0.05);
  put(SP.g3Dian, rx, ry, k, 1, calm ? 0 : Math.sin(T * 1.8 + 1.4) * 0.05);
  // 亮相那一小会儿，中间一圈金光往外散
  if (intro < 1) {
    g.globalAlpha = (1 - intro) * 0.5;
    arc(GOLD, 3, (lx + rx) / 2, (ly + ry) / 2, 72 + intro * 56, 0, TAU);
  }
  // 敲锤时电母两面镜子一亮
  if (o.flash > 0) {
    const q = clamp(o.flash / G3_VIS.leiFlash, 0, 1);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = q * 0.95;
    for (const [mx, my] of [
      [-34, -24],
      [34, -24],
    ]) {
      const xx = rx + mx * k,
        yy = ry + my * k;
      stamp(g, G3_TEX.cool, xx, yy, (0.45 + 0.35 * (1 - q)) * k);
      circ(xx, yy, (5 + 5 * q) * k, '#fff');
    }
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
}

// ---------- 龙王 ----------
export function g3LongGround(s: any) {
  const o = s.o;
  if (!o?.rings?.length) return;
  g.save();
  g.strokeStyle = '#cdefff';
  g.lineWidth = 2;
  for (const r of o.rings) {
    const q = calm ? 0.4 : clamp(r.t / r.l, 0, 1),
      a = (1 - q) * (calm ? 0.35 : 0.65);
    if (a <= 0) continue;
    const rad = 5 + q * 22;
    g.globalAlpha = a;
    g.beginPath();
    g.ellipse(r.x, r.y, rad, rad * 0.42, 0, 0, TAU);
    g.stroke();
    g.beginPath();
    g.ellipse(r.x, r.y, rad * 0.55, rad * 0.23, 0, 0, TAU);
    g.stroke();
  }
  g.restore();
}
export function g3LongTop(s: any) {
  const left = s.l - s.t;
  const q = clamp(s.t / G3_VIS.lwIntro, 0, 1),
    e = 1 - (1 - q) ** 2,
    out = clamp(left / 0.9, 0, 1);
  const k = 0.95,
    x = P.x + Math.min(W * 0.36, W / 2 - 66) + (calm ? 0 : Math.sin(T * 1.5) * 9),
    y = P.y - Math.min(H * 0.275, 310) - (1 - e) * 140 + (1 - out) * -70 + (calm ? 0 : Math.sin(T * 2.2) * 4);
  const al = Math.min(1, q * 2.5) * out;
  if (al <= 0.01) return;
  g.globalAlpha = 0.28 * al;
  stamp(g, G3_TEX.cool, x, y - 12, 1.35);
  g.globalAlpha = 0.9 * al;
  put(SP.g3Long, x, y, k, 1, calm ? 0 : Math.sin(T * 1.6) * 0.03);
  g.globalAlpha = 1;
  // 探出头先喷一口云，往画面中间飘
  const cp = (s.t - 0.12) / 0.8;
  if (cp > 0 && cp < 1) {
    const p = clamp(cp, 0, 1),
      win = Math.sin(Math.min(1, p * 1.15) * Math.PI);
    g.globalAlpha = 0.62 * win ** 0.6;
    stamp(g, G3_TEX.cloud, x - 16 - p * 60, y - 12 - p * 12, 0.72 + p * 0.42);
    g.globalAlpha = 0.38 * win;
    stamp(g, G3_TEX.cloud, x + 6 - p * 26, y - 4 - p * 18, 0.42 + p * 0.25);
    g.globalAlpha = 1;
  }
}
export function g3LongScreen(s: any) {
  const left = s.l - s.t;
  const amt = clamp((s.t - G3_VIS.lwIntro) / 0.45, 0, 1) * clamp(left / G3_VIS.lwOut, 0, 1);
  if (amt <= 0.01) return;
  const n = calm ? 24 : qualNow() >= 2 ? 46 : G3_RAIN.length,
    tt = calm ? 4.2 : T;
  g.save();
  g.lineCap = 'round';
  for (let layer = 0; layer < 2; layer++) {
    g.beginPath();
    for (let i = layer; i < n; i += 2) {
      const r = G3_RAIN[i],
        yy = ((((r[1] + tt * r[2]) % 1) + 1) % 1) * (H + 80) - 40,
        xx = ((((r[0] + tt * r[4] * (calm ? 0 : 1)) % 1) + 1) % 1) * (W + 100) - 50,
        len = r[3] * (layer ? 1.15 : 0.9),
        sl = calm ? 0 : 0.28;
      g.moveTo(xx, yy);
      g.lineTo(xx - len * sl, yy + len);
    }
    g.strokeStyle = layer ? '#eaf8ff' : '#b6e0ff';
    g.lineWidth = layer ? 1.9 : 1.2;
    g.globalAlpha = amt * (layer ? 0.48 : 0.32);
    g.stroke();
  }
  g.restore();
}

// ---------- 土地公 ----------
export function g3TuGround(s: any) {
  const o = s.o;
  if (!o?.pits) return;
  for (const p of o.pits) {
    const a = clamp((p.l - p.t) / 1.1, 0, 1);
    if (a <= 0) continue;
    const pop = calm ? 1 : p.t < 0.22 ? 1 + (1 - p.t / 0.22) * 0.18 : 1;
    g.globalAlpha = a;
    stamp(g, G3_TEX.pit, p.x, p.y, pop);
  }
  g.globalAlpha = 1;
}
export function g3TuTop(s: any) {
  const o = s.o;
  if (!o?.init) return;
  const sink = o.stop ? clamp(o.stopT / 0.35, 0, 1) : 0;
  if (sink >= 1) return;
  const q = clamp(o.emerge / G3_VIS.tuIntro, 0, 1),
    e = 1 - (1 - q) ** 2;
  const hop = o.swing > 0 && !calm ? -Math.abs(Math.sin((o.swing / 0.28) * Math.PI)) * 6 : 0,
    rot = o.swing > 0 && !calm ? Math.sin((o.swing / 0.28) * Math.PI) * 0.1 : 0;
  const bx = o.x,
    by = o.y + 22,
    cy = by - 38 + (1 - e) * 78 + sink * 80 + hop,
    k = 0.95;
  g.save();
  g.beginPath();
  g.rect(bx - 70, by - 160, 140, 160);
  g.clip();
  g.globalAlpha = 1 - sink * 0.5;
  put(SP.g3Tu, bx, cy, k, 1, rot);
  g.restore();
  // 脚边新刨开的土
  g.globalAlpha = 1 - sink;
  ell(bx, by, 27, 8, '#6b452a');
  ell(bx, by - 1, 22, 5.5, '#8a5a32');
  ell(bx, by - 2, 14, 3.2, '#2a1a12');
  g.globalAlpha = 1;
}

// ---------- 福禄寿 ----------
export function g3FuTop(s: any) {
  const o = s.o;
  if (!o) return;
  const t = o.t || 0;
  if (t >= G3_VIS.fuShow) return;
  const fi = clamp(t / 0.24, 0, 1),
    fo = clamp((G3_VIS.fuShow - t) / 0.38, 0, 1),
    a = Math.min(fi, fo);
  if (a <= 0.01) return;
  const tall = H > W * 1.2,
    x = P.x,
    y = P.y - (tall ? Math.min(H * 0.105, 122) : Math.min(H * 0.3, 230)) + (1 - fi) ** 2 * 24,
    gap = tall ? 80 : 88,
    k = tall ? 0.94 : 0.92;
  g.globalAlpha = 0.3 * a;
  stamp(g, G3_TEX.warm, x, y + 4, 2.3);
  g.globalAlpha = a;
  const bob = (i: number) => (calm ? 0 : Math.sin(T * 3 + i * 1.7) * 3);
  put(SP.g3Fu, x - gap, y + bob(0), k, 1, calm ? 0 : Math.sin(T * 2.1) * 0.03);
  put(SP.g3Lu, x, y + bob(1), k, 1, calm ? 0 : Math.sin(T * 2.1 + 1) * 0.03);
  put(SP.g3Shou, x + gap, y + bob(2), k, 1, calm ? 0 : Math.sin(T * 2.1 + 2) * 0.03);
  // 铜钱雨
  const cn = calm ? 14 : 30,
    tt = calm ? 0.8 : t;
  for (let i = 0; i < cn; i++) {
    const r = G3_COINS[i],
      u = tt - r[1];
    if (u <= 0) continue;
    const cx = x + r[0] * (gap * 2.55) + (calm ? 0 : Math.sin(T * 3 + i) * r[4] * 18),
      cy = y - 118 + u * r[2] + (calm ? 0 : Math.cos(T * 2 + i) * 3),
      ca = a * clamp(1 - Math.max(0, u - 1.05) * 3, 0, 1);
    if (ca <= 0.01) continue;
    g.globalAlpha = ca * 0.95;
    put(SP.coin[r[3]], cx, cy, r[4], 1, calm ? 0 : T * 6 + i);
  }
  g.globalAlpha = 1;
}

// 把规则要用到的战斗、地图和绘制入口交给 gods-3.ts
Object.assign(g3Hook, {
  heal,
  note,
  near,
  onScreen,
  need,
  spark,
  hurt,
  lvD,
  add,
  mapAt,
  wpick,
  FOOD,
  ITEM,
  sfx,
  leiTop: g3LeiTop,
  longGround: g3LongGround,
  longTop: g3LongTop,
  longScreen: g3LongScreen,
  tuGround: g3TuGround,
  tuTop: g3TuTop,
  fuTop: g3FuTop,
});

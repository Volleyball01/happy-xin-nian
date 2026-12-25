// 翻滚和大招按钮上的图形：和场上的贴纸用同一支画笔（纸边、红金）
import { g, RED, GOLD, INK, circ, ell, rect, line, arc, poly, sprite, swirl } from './gfx';
import { $ } from './dom';

const FUR = '#fff6e2';
// 醒狮头：白毛边、红脸、金角、大眼睛，张着嘴
function skinLionHead() {
  for (const s of [-1, 1]) {
    poly(GOLD, s * 13, -17, s * 25, -27, s * 22, -10);
    circ(s * 23, -7, 7, '#2f9e8f');
    circ(s * 23, -7, 3.5, FUR);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    circ(Math.cos(a) * 21, 2 + Math.sin(a) * 19, 6, i % 2 ? FUR : GOLD);
  }
  ell(0, 1, 22, 20, RED);
  // 额头的镜子和绒球
  circ(0, -13, 6, GOLD);
  circ(0, -13, 3, '#bfeee4');
  circ(0, -24, 5, '#ff7a8a');
  for (const s of [-1, 1]) {
    circ(s * 10, -3, 8.5, GOLD);
    circ(s * 10, -3, 7, '#fff');
    circ(s * 9, -2, 4.4, INK);
    circ(s * 9 + 1.6, -4, 1.7, '#fff');
    line(FUR, 4, s * 4, -11, s * 11, -14, s * 19, -9);
    swirl(GOLD, 1.8, s * 17, 7, 4.5, s);
  }
  rect('#7a0f18', -13, 11, 26, 11, 6);
  rect('#fff', -11, 11, 22, 4, 2);
  ell(0, 19, 7, 3, '#ff8f86');
  ell(0, 7, 6.5, 4.5, GOLD);
  circ(-2.4, 7, 1.2, INK);
  circ(2.4, 7, 1.2, INK);
}
// 翻滚的小狮子：缩成一团打滚，后面带两道风
function skinRollLion() {
  arc('#ffdf8a', 4, 3, 2, 26, 2.25, 3.95);
  arc('#ffdf8a', 3, 3, 2, 32, 2.6, 3.55);
  g.save();
  g.translate(5, 2);
  g.rotate(0.5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(Math.cos(a) * 17, Math.sin(a) * 17, 6.5, i % 2 ? FUR : GOLD);
  }
  circ(0, 0, 18, RED);
  for (const s of [-1, 1]) {
    poly(GOLD, s * 8, -15, s * 17, -23, s * 16, -8);
    // 打滚时眯着眼笑
    arc(INK, 2.6, s * 7.5, -2, 4.2, Math.PI * 1.1, Math.PI * 1.9);
    circ(s * 11, 4, 3.2, '#ff8f86');
  }
  circ(0, -12, 3.5, GOLD);
  ell(0, 3, 4.5, 3, GOLD);
  rect('#7a0f18', -6, 8, 12, 7, 4);
  rect('#fff', -4.5, 8, 9, 2.6, 1);
  g.restore();
}
export const SKIN_ART = { ult: sprite(62, 60, skinLionHead), dash: sprite(66, 60, skinRollLion) };
$('dashz').src = SKIN_ART.dash.url;

// 入口：初始化并启动帧循环
import './state';
import './dom';
import './util';
import './gfx';
import './sprites';
import './sprites-boss';
import './sprites-hero';
import './sprites-items';
import './sprites-weapons';
import './sprites-skins';
import './sprites-nian';
import './data-gear';
import './data-world';
import './audio';
import './save';
import './stats';
import './night';
import './endless';
import './spawn';
import './combat';
import './items';
import './weapons';
import './projectiles';
import './enemies';
import './nianfight';
import './finale';
import './loop';
import './scenery';
import './lights';
import './nianfight-draw';
import './finale-draw';
import './draw-overlay';
import './draw';
import './hud';
import './panel';
import './upgrades';
import './events';
import './menu';
import './results';
import './lab';
import './input';
import './visits';
import { W, H, mode, E, M } from './state';
import { clamp } from './util';
import { CH } from './data-world';
import { music } from './audio';
import { resize, reset } from './stats';
import { add } from './spawn';
import { step } from './loop';
import { draw } from './draw';
import { hud } from './hud';
import { menu } from './menu';
import { qualFrame } from './quality';
import { Q, qualNow } from './quality-ui';

if (!CH[M.ch]) M.ch = 'lion';
resize();
reset();
for (const [k, x, y] of [
  ['nian', -190, -190],
  ['bat', -90, -255],
  ['ghost', 210, -230],
  ['stone', 345, 60],
  ['bomber', -345, 70],
  ['nian', 160, 265],
  ['bat', -170, 270],
  ['nian', 360, -120],
] as [string, number, number][])
  add(k, (x * W) / 900, (y * H) / 700);
menu();
let last = performance.now();
let qLast = 0,
  qSeen = qualNow();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.034);
  last = now;
  const gap = qLast ? now - qLast : 0;
  qLast = now;
  qualFrame(Q, gap, mode === 'play' && !document.hidden);
  const ql = qualNow();
  if (ql !== qSeen) {
    qSeen = ql;
    resize();
  }
  if (mode === 'play') step(dt);
  else if (mode === 'menu') for (const e of E) e.t += dt;
  music();
  draw();
  hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

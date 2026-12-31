// 入口：初始化并启动帧循环
import './state';
import './dom';
import './util';
import './gfx';
import './sprites';
import './sprites-boss';
import './sprites-hero';
import './sprites-roles';
import './morph-data';
import './morph-lion-draw';
import './morph-stilts-draw';
import './morph-smith-draw';
import './morph-chef-draw';
import './morph-cub-draw';
import './foes-1-art';
import './foes-1-draw';
import './foes-2-draw';
import './gods-3-draw';
import './gods-1-draw';
import './gods-0-draw';
import './poor4-art';
import './sprites-items';
import './sprites-weapons';
import './weapons2-draw';
import './sprites-skins';
import './sprites-nian';
import './sprites-zodiac';
import './sprites-lot';
import './roles-data';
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
import './weapons2';
import './projectiles';
import './enemies';
import './nianfight';
import './couplet';
import './door';
import './fu';
import './yuanri';
import './zodiac';
import './dragon';
import './chef';
import './cub';
import './roles';
import './morph';
import './finale';
import './happen';
import './happen-draw';
import './papercut-gen';
import './papercut';
import './papercut-draw';
import './rival';
import './rival-draw';
import './happen2-data';
import './happen2';
import './happen2-draw';
import './happen3-data';
import './happen3';
import './parade-data';
import './parade-draw';
import './parade';
import './photo';
import './happen4-data';
import './happen4';
import './happen4-draw';
import './coin';
import './feast';
import './feast-draw';
import './lantern';
import './lantern-draw';
import './keepsake';
import './shansui';
import './lionpet';
import './loop';
import './map';
import './map-water-data';
import './map-water';
import './map-town-data';
import './map-town';
import './garden';
import './map-water-draw';
import './map-town-draw';
import './map-changan-data';
import './map-changan';
import './map-changan-draw';
import './map-changan-mini';
import './map-changan-lamp-art';
import './map-changan-lamp';
import './map-changan-town-art';
import './map-changan-town';
import './scenery';
import './lights';
import './nianfight-draw';
import './couplet-draw';
import './door-draw';
import './fu-draw';
import './zodiac-draw';
import './roles-draw';
import './morph-draw';
import './shansui-draw';
import './lionpet-draw';
import './finale-draw';
import './draw-overlay';
import './draw';
import './hud';
import './panel';
import './upgrades';
import './events';
import './menu';
import './title-art';
import './title-draw';
import './title';
import './gallery';
import './results';
import './tour';
import './lab';
import './controls';
import './flag';
import './leftover';
import './brief';
import './card';
import './savecode';
import { fullStart } from './fullsave';
import './input';
import './visits';
import './webapp';
import { W, H, mode, M, P } from './state';
import { fast } from './speed';
import { clamp } from './util';
import { CH } from './data-world';
import { music } from './audio';
import { resize, reset } from './stats';
import { add } from './spawn';
import { step } from './loop';
import { draw } from './draw';
import { hud } from './hud';
import { pcBusy } from './papercut';
import { lfOn } from './lantern';
import { menu } from './menu';
import { titleBusy, titleDirty, titleFrame, titleGlow } from './title';
import { galUse } from './gallery-data';
import { erDog, erMan, menMen, nezKid, yueMan } from './gods-1-draw';
import { qualFrame } from './quality';
import { Q, qualNow } from './quality-ui';
import { paceNew, paceTick } from './pace';

if (!CH[M.ch] || (CH[M.ch].hide && !M.own[M.ch])) M.ch = 'lion';
galUse({ yueMan, menMen, nezKid, erMan, erDog });
resize();
reset();
// 主界面有自己的画面，这几只已经看不到了；留着是因为拿掉会让固定种子的测试整个错位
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
fullStart();
menu();
let last = performance.now();
let qLast = 0,
  qSeen = qualNow();
const pace = paceNew();
let rawAt = 0;
function frame(now) {
  const raw = rawAt ? now - rawAt : 0;
  rawAt = now;
  if (!paceTick(pace, raw, now - last, mode === 'play', P)) {
    requestAnimationFrame(frame);
    return;
  }
  const dt = clamp((now - last) / 1000, 0.001, 0.034);
  last = now;
  const gap = qLast ? now - qLast : 0;
  qLast = now;
  qualFrame(Q, gap, mode === 'play' && !document.hidden);
  const ql = qualNow();
  if (ql !== qSeen) {
    qSeen = ql;
    resize();
    titleDirty();
  }
  // 倍速就是一帧多走几步，每步大小不变，玩法和 1 倍一样；弹出面板就停，跨年演出按原速放
  for (let i = P.winT > 0 || pcBusy() || lfOn() ? 1 : fast; i > 0 && mode === 'play' && !titleBusy(); i--) {
    const show = P.winT > 0;
    step(dt);
    if (!show && P.winT > 0) break; // 刚进演出，这一帧不再多走
  }
  music();
  if (!titleFrame(now)) {
    draw();
    hud();
    titleGlow(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

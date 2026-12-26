// 声音：音效和背景音乐
import { mode, BS } from './state';

export let ac,
  master,
  muted = false,
  beat = 0,
  nextT = 0;
export const lastS = {};
export function audio() {
  if (ac) return ac.resume();
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  ac = new A();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.45;
  const c = ac.createDynamicsCompressor();
  master.connect(c).connect(ac.destination);
}
export function tone(f, t, l, v, ty: OscillatorType = 'sine', to?: number) {
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.type = ty;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + l);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + l);
  o.connect(a).connect(master);
  o.start(t);
  o.stop(t + l);
}
export const hz = n => 440 * 2 ** ((n - 69) / 12);
export function sfx(k) {
  if (!ac) return;
  const t = ac.currentTime;
  if (t - (lastS[k] || -9) < 0.07) return;
  lastS[k] = t;
  if (k === 'shot') tone(520, t, 0.07, 0.05, 'square', 200);
  if (k === 'kill') tone(240, t, 0.09, 0.06, 'triangle', 90);
  if (k === 'boom') tone(130, t, 0.35, 0.2, 'sawtooth', 35);
  if (k === 'gong') {
    tone(196, t, 0.9, 0.13);
    tone(293, t, 0.6, 0.06);
  }
  if (k === 'zap') tone(1500, t, 0.14, 0.05, 'sawtooth', 120);
  // 碎镜子：几个又高又脆的音错开
  if (k === 'glass')
    [3100, 4300, 2500, 3700, 2000].forEach((f, i) => tone(f, t + i * 0.035, 0.18, 0.07, 'square', f * 0.6));
  if (k === 'coin') tone(1100 + Math.random() * 250, t, 0.08, 0.035, 'sine', 1700);
  if (k === 'hurt') tone(210, t, 0.25, 0.2, 'square', 70);
  if (k === 'dash') tone(300, t, 0.2, 0.08, 'triangle', 900);
  if (k === 'level') [60, 64, 67, 72, 76].forEach((n, i) => tone(hz(n + 7), t + i * 0.06, 0.35, 0.1, 'triangle'));
  if (k === 'evo') [60, 67, 72, 76, 79, 84].forEach((n, i) => tone(hz(n), t + i * 0.08, 0.6, 0.12, 'triangle'));
  if (k === 'swish') tone(330, t, 0.16, 0.045, 'triangle', 760);
  if (k === 'whistle') tone(900, t, 0.45, 0.035, 'sine', 2600);
  if (k === 'shield') tone(880, t, 0.3, 0.12, 'triangle', 1500);
  // 点灯、满格和烟花都很轻，不盖过打斗
  if (k === 'lamp') {
    tone(988, t, 0.22, 0.022, 'sine', 1319);
    tone(1976, t + 0.05, 0.3, 0.009);
  }
  if (k === 'full') [55, 62, 67, 71, 74, 79, 83].forEach((n, i) => tone(hz(n), t + i * 0.09, 0.9, 0.07, 'triangle'));
  if (k === 'pop') {
    tone(150, t, 0.3, 0.05, 'triangle', 42);
    tone(2300, t + 0.08, 0.35, 0.008, 'sine', 900);
  }
  // 春联：纸声、贴上那一下、凑齐、回血、下雪
  if (k === 'paper') {
    tone(2600, t, 0.05, 0.03, 'sawtooth', 1200);
    tone(3200, t + 0.06, 0.07, 0.025, 'sawtooth', 1500);
    tone(784, t + 0.1, 0.35, 0.05, 'triangle', 1047);
  }
  if (k === 'slap' || k === 'cpjoin') {
    tone(1400, t, 0.045, 0.14, 'square', 160);
    tone(170, t, 0.18, 0.26, 'triangle', 55);
  }
  if (k === 'cpjoin') {
    tone(1500, t + 0.16, 0.045, 0.14, 'square', 170);
    tone(180, t + 0.16, 0.2, 0.26, 'triangle', 55);
    [67, 72, 74, 79, 84].forEach((n, i) => tone(hz(n), t + 0.34 + i * 0.08, 0.7, 0.1, 'triangle'));
  }
  if (k === 'cpheal') [72, 76, 79].forEach((n, i) => tone(hz(n), t + i * 0.06, 0.3, 0.035, 'sine'));
  if (k === 'cpsnow') [91, 88, 95, 86].forEach((n, i) => tone(hz(n), t + i * 0.07, 0.4, 0.022, 'sine'));
  // 穷神：口袋呼呼往里吸；送走时的小鞭炮
  if (k === 'suck') [0, 0.7, 1.4, 2.1, 2.8].forEach(d => tone(160, t + d, 0.65, 0.05, 'triangle', 520));
  if (k === 'crack') {
    tone(1700, t, 0.05, 0.09, 'square', 180);
    tone(140, t, 0.14, 0.12, 'triangle', 50);
  }
  if (k === 'roar') {
    tone(95, t, 1.3, 0.35, 'sawtooth', 38);
    tone(70, t + 0.1, 1.3, 0.3, 'square', 30);
  }
}
export const MEL = [
  0, 4, 7, 9, 7, 4, 2, 0, 2, 4, 7, 12, 9, 7, 4, 2, 7, 9, 12, 14, 12, 9, 7, 4, 2, 4, 2, 0, -3, 0, 2, 0,
]; // 原创五声小调
export function music() {
  if (!ac || mode !== 'play') return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  const d = BS.length ? 0.15 : 0.19;
  while (nextT < ac.currentTime + 0.2) {
    const i = beat++,
      b = i % 16;
    if ([0, 3, 6, 8, 11, 14].includes(b)) tone(b % 8 ? 120 : 88, nextT, 0.16, b % 8 ? 0.1 : 0.2, 'sine', 48);
    if (i % 2 === 0 && ((i >> 5) % 4 !== 3 || b < 8))
      tone(hz(67 + MEL[(i / 2) % 32] - (BS.length ? 5 : 0)), nextT, 0.3, 0.045, 'triangle');
    if (b === 12) tone(900, nextT, 0.05, 0.03, 'square', 500);
    nextT += d;
  }
}

export function setMuted(v) {
  muted = v;
}

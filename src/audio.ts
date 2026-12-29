// 声音：音效和背景音乐。音乐的谱子在 music.ts，这里只管用 WebAudio 弹出来
import { mode, BS, P, M } from './state';
import { MUS_INST, musNew, musRun, type MusSyn, type MusCur } from './music';

export let ac,
  master,
  muted = false;
let musBus,
  sfxBus,
  noiseBuf,
  musCur: MusCur | null = null;
export const lastS = {};
// 音乐和音效各自的音量；M.mus / M.sfx 是 'off' 就关掉那一路（跟着设备走）
export const SND = {
  master: 0.45,
  mus: 0.7,
  sfx: 1,
  duckTo: 0.45, // 音效密集时音乐压到几成
  duckN: 10, // 0.5 秒里响了这么多次音效就算密集
  busyGap: 0.14, // 密集时同一种音效至少隔多久（平时 0.07）
};
export const musOn = () => M.mus !== 'off';
export const sfxOn = () => M.sfx !== 'off';
export function audio() {
  if (ac) return ac.resume();
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  ac = new A();
  master = ac.createGain();
  master.gain.value = muted ? 0 : SND.master;
  const c = ac.createDynamicsCompressor();
  master.connect(c).connect(ac.destination);
  musBus = ac.createGain();
  sfxBus = ac.createGain();
  musBus.connect(master);
  sfxBus.connect(master);
  sndApply();
  // 白噪声，镲和鼓的那一下“嚓”用
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// 开关改了以后调一下
export function sndApply() {
  if (!musBus) return;
  musBus.gain.value = musOn() ? SND.mus : 0;
  sfxBus.gain.value = sfxOn() ? SND.sfx : 0;
}
// 切出去再回来，有的手机浏览器把声音挂起后不自己恢复
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {});
});
export function tone(f, t, l, v, ty: OscillatorType = 'sine', to?: number) {
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.type = ty;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + l);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + l);
  o.connect(a).connect(sfxBus || master);
  o.start(t);
  o.stop(t + l);
}
export const hz = n => 440 * 2 ** ((n - 69) / 12);
export function sfx(k) {
  if (!ac) return;
  const t = ac.currentTime;
  // 后期一秒几十个音效：密集时同一种隔得更开，少响几个
  if (t - (lastS[k] || -9) < (sfxBusy(t) ? SND.busyGap : 0.07)) return;
  lastS[k] = t;
  sfxLog.push(t);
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
const sfxLog: number[] = [];
// 最近 0.5 秒响了几次音效
function sfxBusy(t: number) {
  while (sfxLog.length && sfxLog[0] < t - 0.5) sfxLog.shift();
  return sfxLog.length >= SND.duckN;
}
// 一个音：几个正弦泛音叠起来，各自按指数衰减
function sndPart(f: number, t: number, v: number, len: number, atk: number, out) {
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.frequency.value = f;
  a.gain.setValueAtTime(0, t);
  a.gain.linearRampToValueAtTime(v, t + atk);
  a.gain.exponentialRampToValueAtTime(0.0001, t + atk + len);
  o.connect(a).connect(out);
  o.start(t);
  o.stop(t + atk + len + 0.02);
  return o;
}
function sndNoise(t: number, v: number, len: number, hi: number) {
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    a = ac.createGain();
  s.buffer = noiseBuf;
  f.type = 'highpass';
  f.frequency.value = hi;
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(a).connect(musBus);
  s.start(t, Math.random() * 0.5);
  s.stop(t + len + 0.02);
}
// WebAudio 版的乐器，和 tools/music-render.mts 的离线版用同一套 MUS_INST
const sndSyn: MusSyn = {
  pluck(f, t, v) {
    for (const [r, a, d] of MUS_INST.pluck.part) sndPart(f * r, t, v * a, d, MUS_INST.pluck.atk, musBus);
  },
  flute(f, t, len, v) {
    const I = MUS_INST.flute;
    for (const [r, a] of I.part) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        lfo = ac.createOscillator(),
        lg = ac.createGain();
      o.frequency.value = f * r;
      lfo.frequency.value = I.vib;
      lg.gain.setValueAtTime(0, t);
      lg.gain.setValueAtTime(0, t + I.vibAt);
      lg.gain.linearRampToValueAtTime(f * r * I.vibD, t + I.vibAt + 0.3);
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * a, t + I.atk);
      g.gain.setValueAtTime(v * a, t + Math.max(I.atk, len));
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(I.atk, len) + I.rel);
      o.connect(g).connect(musBus);
      const end = t + Math.max(I.atk, len) + I.rel + 0.02;
      o.start(t);
      lfo.start(t);
      o.stop(end);
      lfo.stop(end);
    }
  },
  drum(t, v) {
    const I = MUS_INST.drum;
    for (const [m, a] of [
      [1, 1],
      [2, I.h2],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.setValueAtTime(I.f0 * m, t);
      o.frequency.exponentialRampToValueAtTime(I.f1 * m, t + I.len);
      g.gain.setValueAtTime(v * a, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + I.len);
      o.connect(g).connect(musBus);
      o.start(t);
      o.stop(t + I.len + 0.02);
    }
    sndNoise(t, v * 0.5, I.click, 1500);
  },
  tick(t, v) {
    for (const f of MUS_INST.tick.f) sndPart(f, t, v, MUS_INST.tick.len, 0.002, musBus);
  },
  cym(t, v) {
    sndNoise(t, v, MUS_INST.cym.len, 6000);
  },
  gong(t, v) {
    const I = MUS_INST.gong;
    for (const [r, a] of I.part) {
      const o = sndPart(I.f * r, t, v * a, I.len, 0.01, musBus);
      o.frequency.setValueAtTime(I.f * r, t);
      o.frequency.exponentialRampToValueAtTime(I.f * r * I.bend, t + I.len);
    }
  },
};
// 每帧调一次：对局里弹，打 Boss 加鼓；音效密集时音乐让一让
export function music() {
  if (!ac || mode !== 'play' || !musBus) {
    musCur = null;
    return;
  }
  const now = ac.currentTime;
  musCur ||= musNew(now + 0.1);
  musRun(sndSyn, musCur, now, 0.25, { boss: BS.length > 0, mood: P?.mood || 0 });
  if (musOn()) musBus.gain.setTargetAtTime(SND.mus * (sfxBusy(now) ? SND.duckTo : 1), now, 0.25);
}

export function setMuted(v) {
  muted = v;
}

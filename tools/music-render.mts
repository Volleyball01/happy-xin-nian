// 把背景音乐离线弹成 WAV，给人用手机外放试听：node tools/music-render.mts 输出.wav [秒数]
// 乐器照 src/audio.ts 里 WebAudio 版的做法一笔一笔算：同一套 MUS_INST 和谱子，音色接近，混响和压缩不完全一样。
// 默认 100 秒：前 40 秒年味低，40 到 70 秒年味高（加笛子和梆子），70 秒起打 Boss（加鼓）。
import { writeFileSync } from 'node:fs';
import { MUS_INST, musNew, musRun, type MusSyn } from '../src/music.ts';

const out = process.argv[2] || 'music.wav',
  sec = +(process.argv[3] || 100),
  SR = 44100,
  buf = new Float32Array(Math.ceil(sec * SR) + SR * 4);
const TAU = Math.PI * 2;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
// exponentialRampToValueAtTime 的形状：从 a 到 b 用 len 秒
const expo = (a: number, b: number, q: number) => a * (b / a) ** Math.min(1, Math.max(0, q));
function part(f: number, t: number, v: number, len: number, atk: number, bend = 1) {
  const i0 = Math.floor(t * SR),
    n = Math.ceil((atk + len) * SR);
  let ph = 0;
  for (let k = 0; k < n && i0 + k < buf.length; k++) {
    const u = k / SR,
      g = u < atk ? (v * u) / atk : expo(v, 0.0001, (u - atk) / len),
      fr = bend === 1 ? f : expo(f, f * bend, u / (atk + len));
    ph += (TAU * fr) / SR;
    buf[i0 + k] += g * Math.sin(ph);
  }
}
function noise(t: number, v: number, len: number, hi: number) {
  const i0 = Math.floor(t * SR),
    n = Math.ceil(len * SR),
    c = Math.exp((-TAU * hi) / SR);
  let lx = 0,
    ly = 0;
  for (let k = 0; k < n && i0 + k < buf.length; k++) {
    const x = rnd(),
      y = c * (ly + x - lx); // 一阶高通
    lx = x;
    ly = y;
    buf[i0 + k] += expo(v, 0.0001, k / n) * y;
  }
}
const syn: MusSyn = {
  pluck(f, t, v) {
    for (const [r, a, d] of MUS_INST.pluck.part) part(f * r, t, v * a, d, MUS_INST.pluck.atk);
  },
  flute(f, t, len, v) {
    const I = MUS_INST.flute,
      hold = Math.max(I.atk, len),
      i0 = Math.floor(t * SR),
      n = Math.ceil((hold + I.rel) * SR);
    for (const [r, a] of I.part) {
      let ph = 0;
      for (let k = 0; k < n && i0 + k < buf.length; k++) {
        const u = k / SR,
          g = u < I.atk ? (v * a * u) / I.atk : u < hold ? v * a : expo(v * a, 0.0001, (u - hold) / I.rel),
          dep = Math.min(1, Math.max(0, (u - I.vibAt) / 0.3)) * f * r * I.vibD,
          fr = f * r + dep * Math.sin(TAU * I.vib * u);
        ph += (TAU * fr) / SR;
        buf[i0 + k] += g * Math.sin(ph);
      }
    }
  },
  drum(t, v) {
    const I = MUS_INST.drum,
      i0 = Math.floor(t * SR),
      n = Math.ceil(I.len * SR);
    for (const [m, a] of [
      [1, 1],
      [2, I.h2],
    ]) {
      let ph = 0;
      for (let k = 0; k < n && i0 + k < buf.length; k++) {
        const q = k / n;
        ph += (TAU * expo(I.f0 * m, I.f1 * m, q)) / SR;
        buf[i0 + k] += expo(v * a, 0.0001, q) * Math.sin(ph);
      }
    }
    noise(t, v * 0.5, I.click, 1500);
  },
  tick(t, v) {
    for (const f of MUS_INST.tick.f) part(f, t, v, MUS_INST.tick.len, 0.002);
  },
  cym(t, v) {
    noise(t, v, MUS_INST.cym.len, 6000);
  },
  gong(t, v) {
    const I = MUS_INST.gong;
    for (const [r, a] of I.part) part(I.f * r, t, v * a, I.len, 0.01, I.bend);
  },
};
// 照游戏里每帧调一次的样子排程
const cur = musNew(0.1);
for (let now = 0; now < sec; now += 1 / 60)
  musRun(syn, cur, now, 0.25, { boss: now >= 70, mood: now < 40 ? 20 : 85 });
// 音乐那一路 0.7、总音量 0.45，再软限幅代替压缩器
const pcm = Buffer.alloc(Math.ceil(sec * SR) * 2);
for (let i = 0; i < pcm.length / 2; i++) pcm.writeInt16LE(Math.round(Math.tanh(buf[i] * 0.7 * 0.45 * 2.2) * 32000), i * 2);
const h = Buffer.alloc(44);
h.write('RIFF', 0);
h.writeUInt32LE(36 + pcm.length, 4);
h.write('WAVEfmt ', 8);
h.writeUInt32LE(16, 16);
h.writeUInt16LE(1, 20);
h.writeUInt16LE(1, 22);
h.writeUInt32LE(SR, 24);
h.writeUInt32LE(SR * 2, 28);
h.writeUInt16LE(2, 32);
h.writeUInt16LE(16, 34);
h.write('data', 36);
h.writeUInt32LE(pcm.length, 40);
writeFileSync(out, Buffer.concat([h, pcm]));
console.log(`写好 ${out}，${sec} 秒`);

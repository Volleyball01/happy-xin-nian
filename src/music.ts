// 背景音乐的谱子和排程：不碰 WebAudio，只告诉“乐器”在什么时间弹什么。
// 游戏里由 audio.ts 用 WebAudio 弹，tools/music-render.ts 照同一套谱子离线弹成音频文件给人试听。
// 曲风（制作人认可）：不那么喜庆但有年味。慢、留白多，拨弦为主，加一点笛子，远处偶尔一声锣；五声调式，原创。
// Boss 来了再把鼓点加上来。

// 乐器：每样都只用正弦叠泛音和噪声，手机喇叭放得出来（最低的音也有够响的二、三次泛音）
export type MusSyn = {
  pluck(f: number, t: number, v: number): void; // 拨弦（古筝、琵琶那样）
  flute(f: number, t: number, len: number, v: number): void; // 笛子，长音带一点颤音
  drum(t: number, v: number): void; // 大鼓
  tick(t: number, v: number): void; // 梆子
  cym(t: number, v: number): void; // 小镲
  gong(t: number, v: number): void; // 远处的锣
};
// 音色：[倍频, 音量, 衰减秒数]
export const MUS_INST = {
  pluck: {
    part: [
      [1, 1, 1.5],
      [2, 0.55, 0.9],
      [3, 0.3, 0.5],
      [4, 0.14, 0.3],
    ] as number[][],
    atk: 0.004,
  },
  flute: {
    part: [
      [1, 1],
      [2, 0.16],
      [3, 0.05],
    ] as number[][],
    atk: 0.09,
    rel: 0.25,
    vib: 5.2,
    vibD: 0.006,
    vibAt: 0.25,
  },
  drum: { f0: 130, f1: 62, len: 0.42, h2: 0.55, click: 0.03 },
  tick: { f: [1250, 1870], len: 0.09 },
  cym: { len: 0.22 },
  gong: {
    f: 196,
    part: [
      [1, 1],
      [1.49, 0.45],
      [2.04, 0.3],
      [2.76, 0.12],
    ] as number[][],
    len: 3.2,
    bend: 0.97,
  },
};
export const MUS = {
  root: 67, // 宫音 G4；五声：宫商角徵羽
  scale: [0, 2, 4, 7, 9],
  step: 0.42, // 平时一拍八分音符多长（约 72 拍每分钟）
  bossStep: 0.33, // Boss 战快一点
  vol: { mel: 0.11, bass: 0.09, arp: 0.05, flute: 0.065, drum: 0.24, cym: 0.03, tick: 0.035, gong: 0.05 },
  moodFlute: 40, // 年味到这个数，平段加笛子
  moodTick: 75, // 年味到这个数，加梆子
  order: ['A', 'A', 'B', 'C', 'B', 'A', 'C', 'B'], // 几段轮着来
};
// 音级换成音高：d 是五声音级（0 宫、1 商、2 角、3 徵、4 羽，5 是高八度的宫），o 是八度偏移
export const musHz = (d: number, o = 0) => {
  const n = MUS.root + MUS.scale[((d % 5) + 5) % 5] + 12 * (Math.floor(d / 5) + o);
  return 440 * 2 ** ((n - 69) / 12);
};
// 一段 32 个八分音符（4 小节）。mel、bass、arp 每个字一格：数字是五声音级，“.”是不弹；flute：[第几格, 音级, 几格长]
type MusPart = { mel: string; bass: string; arp?: string; flute?: number[][] };
export const MUS_PARTS: Record<string, MusPart> = {
  // 起：拨弦独奏，留白多
  A: {
    mel: '0..23.4.3.2.1...2..35.4.3.1.0...',
    bass: '0.......3.......4.......0.......',
  },
  // 承：笛子唱长音，拨弦在底下轻轻分解
  B: {
    mel: '................................',
    bass: '0.......4.......3.......0.......',
    arp: '0.2.3.2.1.3.4.3.2.3.4.3.0.2.3...',
    flute: [
      [0, 5, 6],
      [6, 4, 2],
      [8, 3, 8],
      [16, 2, 4],
      [20, 1, 4],
      [24, 0, 7],
    ],
  },
  // 转：拨弦往高处走，笛子隔两拍应一句
  C: {
    mel: '5.4.5.7.6...5.4.3.4.5.3.2...1...',
    bass: '0.......4.......3.......1.......',
    flute: [
      [10, 6, 2],
      [14, 5, 2],
      [26, 3, 3],
      [30, 1, 2],
    ],
  },
};
// 第 s 格的音级，不弹就是 -1
const musAt = (line: string | undefined, s: number) => {
  const c = line?.[s];
  return c && c !== '.' ? +c : -1;
};
// Boss 战的鼓：32 格里哪几格打大鼓、哪几格打镲
export const MUS_DRUM = { drum: [0, 6, 8, 16, 22, 24, 28], cym: [4, 12, 20, 30] };

// 排程：每帧调一次，把接下来 ahead 秒里的音交给乐器。st 是现在的局面
export type MusState = { boss: boolean; mood: number };
export type MusCur = { t: number; i: number }; // 下一格的时间、从开头数第几格
export const musNew = (t: number): MusCur => ({ t, i: 0 });
export function musRun(syn: MusSyn, cur: MusCur, now: number, ahead: number, st: MusState) {
  if (cur.t < now) cur.t = now + 0.05; // 卡过或切出去过，从现在接着弹，不补
  const step = st.boss ? MUS.bossStep : MUS.step,
    V = MUS.vol;
  while (cur.t < now + ahead) {
    const i = cur.i++,
      s = i % 32,
      ph = Math.floor(i / 32),
      key = MUS.order[ph % MUS.order.length],
      p = MUS_PARTS[key],
      t = cur.t;
    const m = musAt(p.mel, s),
      b = musAt(p.bass, s),
      a = musAt(p.arp, s);
    if (m >= 0) syn.pluck(musHz(m), t, V.mel);
    if (b >= 0) syn.pluck(musHz(b, -1), t, V.bass);
    if (a >= 0) syn.pluck(musHz(a), t, V.arp);
    for (const [at, d, len] of p.flute || []) if (at === s) syn.flute(musHz(d), t, len * step, V.flute);
    // 平段年味高了，笛子在底下托一个长音
    if (key === 'A' && st.mood >= MUS.moodFlute && (s === 0 || s === 16))
      syn.flute(musHz(s ? 4 : 2), t + step, 7 * step, V.flute * 0.7);
    if (st.mood >= MUS.moodTick && !st.boss && (s === 6 || s === 22)) syn.tick(t, V.tick);
    if (s === 0 && ph % 4 === 0 && ph > 0) syn.gong(t, V.gong);
    if (st.boss) {
      if (MUS_DRUM.drum.includes(s)) syn.drum(t, V.drum * (s % 8 === 0 ? 1 : 0.7));
      if (MUS_DRUM.cym.includes(s)) syn.cym(t, V.cym);
    }
    cur.t += step;
  }
}

// 稳帧：高刷屏（120、144、165 赫兹）后期零星赶不上，会一下快一下慢，看着卡。
// 连着赶不上就隔一帧画一次，帧数减半但很匀，画质不变。过一阵自己试着回满帧，跟得上就留在满帧，
// 跟不上马上退回，下次隔久一点再试。新一局从满帧开始。60 赫兹的屏幕不受影响。
// 纯逻辑，不依赖浏览器；只决定这一帧画不画，步长照样按真实时间算。
export const PACE = {
  fastMs: 9.5, // 屏幕两帧间隔小于它才算高刷
  n: 200, // 每这么多帧看一次
  late: 1.5, // 间隔超过平时的几倍算赶不上
  share: 0.035, // 赶不上的占比
  times: 2, // 连着几次才减半
  retry: 20, // 减半后过多少秒试一次满帧
  retryMax: 160, // 每次没成就翻倍，最多隔这么久
  skipMs: 60, // 比这还长的是切后台、一次性停顿，不算
};
export type PaceState = {
  ref: number;
  half: boolean;
  bad: number;
  g: number[];
  run: any;
  t: number;
  wait: number;
  try: number;
};
export const paceNew = (): PaceState => ({
  ref: 0,
  half: false,
  bad: 0,
  g: [],
  run: null,
  t: 0,
  wait: PACE.retry,
  try: 0,
});
// raw 是屏幕这次刷新的间隔，since 是离上次真正画过了多久；返回这一帧画不画
export function paceTick(q: PaceState, raw: number, since: number, play: boolean, run: any) {
  if (q.run !== run) {
    q.run = run;
    q.half = false;
    q.bad = 0;
    q.g = [];
    q.t = q.try = 0;
    q.wait = PACE.retry;
  }
  // 减半够久了，试着回满帧
  if (q.half && play && raw < PACE.skipMs && (q.t += raw / 1000) >= q.wait) {
    q.half = false;
    q.bad = q.t = 0;
    q.g = [];
    q.try = 1;
  }
  if (raw > 0 && raw < PACE.skipMs) q.g.push(raw);
  if (q.g.length >= PACE.n) {
    const s = q.g.slice().sort((a, b) => a - b),
      mid = s[s.length >> 1];
    q.ref = q.ref ? Math.min(q.ref, mid) : mid;
    const late = s.filter(v => v > q.ref * PACE.late).length / s.length;
    q.g = [];
    if (play && !q.half && q.ref < PACE.fastMs) {
      q.bad = late >= PACE.share ? q.bad + 1 : 0;
      if (q.try && q.bad) {
        // 试的时候一看不行就退回，不多卡
        q.half = true;
        q.wait = Math.min(q.wait * 2, PACE.retryMax);
        q.try = q.t = 0;
      } else if (q.bad >= PACE.times) {
        q.half = true;
        q.t = 0;
      } else if (q.try && ++q.try > 5) {
        // 稳稳跟上了几次，算恢复
        q.try = 0;
        q.wait = PACE.retry;
      }
    }
  }
  return !(q.half && play && since < q.ref * PACE.late);
}

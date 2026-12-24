// 画质档位和自动省电降级的纯逻辑，不依赖浏览器；运行时状态和界面在 quality-ui.ts。
// 帧间隔只在这里判断画质，绝不进入玩法逻辑。
export type QualMode = 'auto' | 'full' | 'save';

export const QUAL = {
  slowMs: 28, // 一帧超过这么多毫秒算慢
  windowMs: 3000, // 大约每 3 秒看一次
  slowShare: 0.5, // 慢帧超过一半才降级
  minFrames: 10, // 窗口里至少这么多帧，避免一次卡顿误判
  warmMs: 2000, // 刚开局头 2 秒不算
  resumeMs: 600, // 暂停、弹窗、切后台回来先静一会儿
  maxLevel: 2,
};

export interface QualState {
  mode: QualMode;
  level: number; // 自动档当前级别：只升不降，下一局接着用
  acc: number;
  slow: number;
  total: number;
  warm: number;
  skip: boolean;
}

export function qualNorm(v: any): QualMode {
  return v === 'full' || v === 'save' || v === 'auto' ? v : 'auto';
}

export function qualNew(mode: any = 'auto', level = 0): QualState {
  return {
    mode: qualNorm(mode),
    level: Math.max(0, Math.min(QUAL.maxLevel, Number.isFinite(+level) ? Math.floor(+level) : 0)),
    acc: 0,
    slow: 0,
    total: 0,
    warm: 0,
    skip: true,
  };
}

// 开新一局：级别沿用上次的，重新给前 2 秒热身
export function qualStartRun(q: QualState) {
  q.acc = q.slow = q.total = 0;
  q.warm = QUAL.warmMs;
  q.skip = true;
  return q;
}

// 离开对局（暂停、弹窗、切后台、长卡顿）：丢掉这一段的样本
export function qualPause(q: QualState) {
  q.acc = q.slow = q.total = 0;
  q.warm = Math.max(q.warm, QUAL.resumeMs);
  q.skip = true;
  return q;
}

export function qualSetMode(q: QualState, mode: any) {
  q.mode = qualNorm(mode);
  q.acc = q.slow = q.total = 0;
  q.warm = Math.max(q.warm, QUAL.resumeMs);
  q.skip = true;
  return q;
}

// 0 完整，1 省电一档，2 省电二档
export function qualEff(q: QualState) {
  const lv = q.mode === 'full' ? 0 : q.mode === 'save' ? QUAL.maxLevel : q.level;
  return Math.max(0, Math.min(QUAL.maxLevel, lv | 0));
}

// 喂一帧的真实间隔（毫秒）。playing 为假表示不在对局里，不计入。
export function qualFrame(q: QualState, ms: number, playing = true) {
  if (!playing || !(ms > 0)) return (qualPause(q), qualEff(q));
  if (ms > 1000) return (qualPause(q), qualEff(q)); // 切后台回来的那种大间隔直接丢掉
  if (q.skip) {
    q.skip = false;
    return qualEff(q);
  }
  if (q.warm > 0) {
    q.warm = Math.max(0, q.warm - ms);
    return qualEff(q);
  }
  if (q.mode !== 'auto') return qualEff(q);
  q.acc += ms;
  q.total++;
  if (ms > QUAL.slowMs) q.slow++;
  if (q.acc >= QUAL.windowMs) {
    if (q.total >= QUAL.minFrames && q.slow / q.total > QUAL.slowShare && q.level < QUAL.maxLevel) q.level++;
    q.acc = q.slow = q.total = 0;
  }
  return qualEff(q);
}

// 通用小工具

export const R = (a, b) => a + Math.random() * (b - a),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  pick = a => a[(Math.random() * a.length) | 0],
  TAU = Math.PI * 2;
export const BOSS_AT = 600;
export const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const clock = t => ((t / 60) | 0) + ':' + String((t % 60) | 0).padStart(2, '0');
export const pct = x => Math.round(x * 100) + '%';

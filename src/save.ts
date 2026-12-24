// 存档与随机工具（存档对象 M 和随机序列 rn 在 state.ts）
import { M, P } from './state';

let labSnap: any = null;
export const setLabSnap = (v: any) => {
  labSnap = v;
};
export const hasLabSnap = () => labSnap !== null;
// 磁盘上的正式存档：另一个标签页可能刚写过，以它为准
const diskSave = () => {
  try {
    return JSON.parse(localStorage.getItem('nian2')) || {};
  } catch {
    return {};
  }
};
export const restoreLabSnap = () => {
  if (labSnap === null) return;
  for (const k of Object.keys(M)) delete (M as any)[k];
  Object.assign(M, JSON.parse(JSON.stringify(labSnap)), diskSave());
  labSnap = null;
};
export const save = () => {
  if (P && P.lab) return;
  try {
    localStorage.setItem('nian2', JSON.stringify(M));
  } catch {}
};
export const saveMute = () => {
  if (labSnap === null) return save();
  labSnap.mute = M.mute;
  try {
    localStorage.setItem('nian2', JSON.stringify({ ...labSnap, ...diskSave(), mute: M.mute }));
  } catch {}
};
export const saveQual = () => {
  if (labSnap === null) return save();
  labSnap.qual = M.qual;
  try {
    localStorage.setItem('nian2', JSON.stringify({ ...labSnap, ...diskSave(), qual: M.qual }));
  } catch {}
};
export const mul = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const shuf = (a, r) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const wpick = (o, r = Math.random) => {
  const k = Object.keys(o);
  let s = r() * k.reduce((a, b) => a + o[b][0], 0);
  for (const n of k) if ((s -= o[n][0]) <= 0) return n;
  return k[0];
};

// 存档与随机工具（存档对象 M 和随机序列 rn 在 state.ts）
import { M, P, SAVE_KEY } from './state';

let labSnap: any = null;
export const setLabSnap = (v: any) => {
  labSnap = v;
};
export const hasLabSnap = () => labSnap !== null;
// 磁盘上的正式存档：另一个标签页可能刚写过，以它为准
const diskSave = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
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
// 这个页面上次读到或写下的内容。磁盘上变了，说明另一个标签页存过
const rawSave = () => {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
};
let lastRaw = rawSave(),
  ramBase = M.ramSum || 0;
// 结算、解锁、买东西之前调用：别的标签页存过的话，先接上它的进度，再加自己这一笔
export const syncSave = () => {
  const raw = rawSave();
  if ((P && P.lab) || labSnap !== null || !raw || raw === lastRaw) return;
  const d = diskSave(),
    mine: any = {
      ch: M.ch,
      df: M.df,
      map: M.map,
      flag: M.flag,
      rid: Math.max(M.rid || 0, d.rid || 0),
      ramSum: (d.ramSum || 0) + Math.max(0, (M.ramSum || 0) - ramBase), // 只加这一页新撞的
    };
  for (const k of ['seen', 'god', 'ach'] as const) mine[k] = { ...d[k], ...M[k] };
  Object.assign(M, d, mine);
  ramBase = d.ramSum || 0;
  lastRaw = raw;
};
export const save = () => {
  if (P && P.lab) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(M));
    lastRaw = rawSave();
    ramBase = M.ramSum || 0;
  } catch {}
};
// 只改一项设置：以磁盘上最新的存档为底，别把另一个标签页刚打的成绩盖掉
const saveOne = (k: string) => {
  const v = (M as any)[k];
  if (labSnap !== null) labSnap[k] = v;
  try {
    const same = rawSave() === lastRaw;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...(labSnap ?? M), ...diskSave(), [k]: v }));
    if (same) lastRaw = rawSave();
  } catch {}
};
// 往一项里追加之前，先接上别的标签页写过的
export const freshPart = (k: string) => {
  if (P?.lab || labSnap !== null || rawSave() === lastRaw) return;
  const v = diskSave()[k];
  if (v !== undefined) (M as any)[k] = v;
};
// 对局中途记一笔（年俗见闻、窗花）用这个，练功房不写
export const savePart = (k: string) => {
  if (!P?.lab) saveOne(k);
};
export const saveMute = () => saveOne('mute');
export const saveQual = () => saveOne('qual');
export const saveHand = () => saveOne('hand');
export const saveFlag = () => saveOne('flag');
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

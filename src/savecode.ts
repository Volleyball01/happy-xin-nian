// 存档备份：把存档变成一串文字，换手机或换浏览器时粘贴回来。全在本机完成，不联网。
// 粘贴进来的文字不可信：只认下面 SV_READ 列出的字段，类型和范围都重新检查，其余一律丢掉。
// SaveData 加了新字段，这里也要加一条，不然导出时会漏（tools/check.js 会对照）。
import { yhNorm } from './shoplist';
import { mapNorm } from './map';
import { M, SAVE_KEY, fullOn } from './state';
import { $ } from './dom';
import { WP } from './data-gear';
import { CH, DF, META, ACH, GOD } from './data-world';
import { sfx } from './audio';
import { save, syncSave } from './save';
import { reset } from './stats';
import { panel } from './panel';
import { menu } from './menu';
import { zdNorm } from './zodiac';
import { cutUnpack } from './papercut-gen';

const SV_BAK = fullOn ? 'nian2fullbak' : 'nian2bak'; // 上次导入前的存档，点错了能换回来
const svObj = (v: any) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const svNum = (v: any, hi = 1e9) => (typeof v === 'number' && v > 0 ? Math.min(hi, v) : 0);
const svWord = (v: any) => (typeof v === 'string' && /^[a-zA-Z]\w{0,23}$/.test(v) ? v : '');
const svList = (v: any, n: number) => (Array.isArray(v) ? v.slice(0, n) : []);
// 一组开关或等级；给了 tb 就只留表里有的
const svMap = (v: any, hi: number, tb?: object) => {
  const o: Record<string, number> = {};
  for (const [k, n] of Object.entries(svObj(v)).slice(0, 500))
    if (svWord(k) && !(k in Object.prototype) && (!tb || Object.hasOwn(tb, k)) && svNum(n)) o[k] = svNum(n, hi);
  return o;
};
// 返回 undefined 的字段不写进存档
export const SV_READ: Record<string, (v: any) => any> = {
  money: v => svNum(v),
  up: v => svMap(v, 5, META),
  own: v => ({ ...svMap(v, 1, CH), lion: 1 }),
  wp: v => svMap(v, 1, WP),
  ach: v => svMap(v, 1, ACH),
  seen: v => svMap(v, 1),
  god: v => svMap(v, 1, GOD),
  best: v => {
    const o: any = {};
    for (const i of DF.keys()) {
      const b = svObj(v)[i];
      if (b && typeof b === 'object') o[i] = { t: svNum(b.t), k: svNum(b.k), w: svNum(b.w) };
    }
    return o;
  },
  rid: v => svNum(v),
  day: v => (svNum(svObj(v).d) ? { d: svNum(v.d), s: svNum(v.s) } : {}),
  ch: v => svWord(v),
  zo: v => zdNorm(v),
  map: v => mapNorm(v),
  df: v => Math.floor(svNum(v, DF.length - 1)),
  winStreak: v => svNum(v),
  bossStreak: v => svNum(v),
  ramSum: v => svNum(v),
  plays: v => ({ d: svNum(svObj(v).d), n: svNum(svObj(v).n) }),
  lantern: v => (svNum(v) ? 1 : undefined),
  hap: v => (v ? { met: svMap(svObj(v).met, 1), left: svList(svObj(v).left, 100).filter(k => svWord(k)) } : undefined),
  away: v => svNum(v) || undefined,
  flag: v => svWord(v) || undefined,
  left: v => {
    const f = svList(svObj(v).f, 10).filter(o => svWord(o?.k) && Number.isInteger(o.d) && o.d > 0);
    return f.length ? { f: f.map(o => ({ k: o.k, d: o.d })) } : undefined;
  },
  yh: v => yhNorm(v),
  cuts: v => {
    const c = svList(v, 20).filter(s => cutUnpack(s));
    return c.length ? c : undefined;
  },
};
// 跟着设备走的，不导出，导入时也保留这台设备自己的
export const SV_HERE = ['mute', 'qual', 'hand', 'tip', 'teach', 'turnAsk', 'mus', 'sfx', 'logVer'];

export function svClean(d: any): Record<string, any> {
  const o: any = {};
  for (const k of Object.keys(SV_READ)) {
    const v = SV_READ[k](Object.hasOwn(d, k) ? d[k] : undefined);
    if (v !== undefined) o[k] = v;
  }
  if (!Object.hasOwn(CH, o.ch) || !o.own[o.ch]) o.ch = 'lion';
  return o;
}
// 校验：抄漏或改动了就认不出来（防手滑，不是防作弊）
const svSum = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
};
export function svCode() {
  const s = btoa(JSON.stringify(svClean(M)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `NIAN2:${svSum(s)}:${s}:`;
}
export function svParse(text: unknown): { d?: Record<string, any>; err?: string } {
  const t = String(text ?? '').replace(/[\s\u200b-\u200f\ufeff]/g, ''); // 聊天软件会插换行
  if (!t) return { err: '先把存档文字粘贴进来。' };
  const at = t.indexOf('NIAN2:');
  if (at < 0) return { err: '这里面没有存档。存档文字以 NIAN2 开头，要整段复制。' };
  const m = /^NIAN2:([0-9a-z]+):([\w-]+):/.exec(t.slice(at));
  if (!m) return { err: '存档不完整，后面少了一截，回去整段再复制一次。' };
  if (svSum(m[2]) !== m[1]) return { err: '存档对不上号，可能抄漏或改动过，回去再复制一次。' };
  try {
    const d = JSON.parse(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')));
    if (d && typeof d === 'object' && !Array.isArray(d)) return { d: svClean(d) };
  } catch {}
  return { err: '存档读不出来，回去再复制一次。' };
}
// 换上另一份存档，现在这份先留底。写不进去就原样不动，返回 false
export function svApply(d: Record<string, any>) {
  syncSave();
  const old = JSON.stringify(svClean(M)),
    next: any = svClean(d);
  for (const k of SV_HERE) if ((M as any)[k] !== undefined) next[k] = (M as any)[k];
  try {
    localStorage.setItem(SV_BAK, old);
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  for (const k of Object.keys(M)) delete (M as any)[k];
  Object.assign(M, next);
  save();
  reset(); // 菜单背景里的角色也跟着换
  return true;
}
const svBak = () => {
  try {
    const d = JSON.parse(localStorage.getItem(SV_BAK));
    return d && typeof d === 'object' ? svClean(d) : null;
  } catch {
    return null;
  }
};
const svCount = (o: any) => Object.values(o || {}).reduce((a: number, b: any) => a + (+b || 0), 0) as number;
export const svWhat = (d: any) =>
  `压岁钱 ${Math.floor(d.money)}，角色 ${svCount(d.own)} 个，永久强化 ${svCount(d.up)} 级，成就 ${svCount(d.ach)} 个，通关 ${Object.values(d.best).reduce((a: number, b: any) => a + b.w, 0)} 次`;

const svMsg = (t: string) => {
  $('svmsg').textContent = t;
};
const svFull = '浏览器不让保存，可能是无痕模式或空间满了。现在的存档没有动。';
function svUse(d: any, ok: string) {
  if (!svApply(d)) {
    sfx('hurt');
    return svMsg(svFull);
  }
  sfx('level');
  svPage(ok);
}
// 复制；浏览器不让就全选，手动复制
function svCopy(e: any) {
  const btn = e.currentTarget,
    box: any = $('svout'),
    fail = () => {
      box.focus();
      box.select?.();
      svMsg('浏览器不让自动复制。上面的文字已经选中，请手动复制。');
    },
    p = navigator.clipboard?.writeText(box.value);
  if (!p) return fail();
  p.then(() => {
    btn.textContent = '已复制';
    svMsg('复制好了，发给自己存着，或到另一台设备上导入。');
  }).catch(fail);
}
export function svPage(msg = '') {
  syncSave();
  const bak = svBak();
  panel('存档备份', '存档只在这个浏览器里。复制整段文字，到另一台设备导入就能接着玩。', {
    html: `<div class="sv"><textarea id="svout" readonly rows="4" aria-label="存档文字">《年兽来了》存档，在主菜单“存档备份”里导入：\n${svCode()}</textarea><p id="svmsg" aria-live="polite">${msg || `现在：${svWhat(svClean(M))}。`}</p></div>`,
    back: () => menu(),
    acts: [
      ['复制存档', svCopy],
      ['导入存档', () => svInPage(), 1],
      ...(bak ? [['换回导入前的', () => svUse(bak, `已换回：${svWhat(bak)}。`), 1]] : []),
      ['返回', () => menu(), 1],
    ] as any,
  });
}
function svInPage() {
  panel('导入存档', '粘贴从另一台设备复制来的整段文字。', {
    html: `<div class="sv"><textarea id="svin" rows="4" placeholder="在这里粘贴" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="粘贴存档文字"></textarea><p id="svmsg" aria-live="polite">导入会换掉这台设备上的进度，两边不会相加。换错了可以换回来。</p></div>`,
    back: () => svPage(),
    acts: [
      [
        '换成这份存档',
        () => {
          const r = svParse(($('svin') as any).value);
          if (r.d) return svUse(r.d, `导入好了：${svWhat(r.d)}。`);
          sfx('hurt');
          svMsg(r.err);
        },
      ],
      ['返回', () => svPage(), 1],
    ] as any,
  });
  const i: any = $('svin');
  i.oninput = () => {
    const r = svParse(i.value);
    svMsg(r.err || `这份：${svWhat(r.d)}。\n会换掉现在的：${svWhat(svClean(M))}。`);
  };
}

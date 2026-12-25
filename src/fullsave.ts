// 全满试玩：只在本机打开时才有的入口，方便测试。用单独的存档，每次打开都按当前版本补满，
// 所以加了新怪、新神、新成就也是满的。线上版没有这个入口，也不会读这份存档。
import { M, FULL_KEY, fullLocal, fullOn } from './state';
import { WP } from './data-gear';
import { ACH, CH, DF, GOD, META } from './data-world';
import { HAPS } from './happen';
import { galItems } from './gallery-data';
import { save } from './save';
import { CUB } from './roles-data';

const FULL_UP = 5; // 永久强化的满级
export function fullFill() {
  const all = (o: object, v = 1) => Object.fromEntries(Object.keys(o).map(k => [k, v]));
  M.money = Math.max(M.money || 0, 999999);
  M.up = all(META, FULL_UP);
  M.own = all(CH);
  M.wp = { ...M.wp, ...all(WP) };
  M.ach = all(ACH);
  M.god = all(GOD);
  M.away = Math.max(M.away || 0, CUB.away);
  M.lantern = 1;
  M.hap = { met: all(HAPS), left: M.hap?.left || [] };
  for (const i of DF.keys()) M.best[i] ||= { t: 1800, k: 9999, w: 10 };
  // 图鉴里还没点亮的，编号是“页签.名字”
  for (const o of galItems()) if (!o.ok) M.seen[o.id.slice(o.id.indexOf('.') + 1)] = 1;
}
export function fullToggle() {
  try {
    if (fullOn) localStorage.removeItem(FULL_KEY);
    else localStorage.setItem(FULL_KEY, '1');
    location.reload();
  } catch {}
}
// 主菜单“更多”里的一项
export const fullEntry = (): any[] =>
  fullLocal ? [[fullOn ? '退出全满' : '全满试玩', fullToggle, 1, { i: 'coin', more: 1 }]] : [];
// main.ts 在主菜单出来之前调用：要等所有数据表都就绪
export function fullStart() {
  if (!fullOn) return;
  fullFill();
  save();
}

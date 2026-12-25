// 拜年帖：普通局打完生成一串短口令，封着一件武器和一位神明；朋友填进来开局就带上，年兽也多一成血。
// 口令里只有两个编号和校验位，没有任何个人信息。解析只认下面两张白名单。
import { P, M, T } from './state';
import { $ } from './dom';
import { WP } from './data-gear';
import { GOD } from './data-world';
import { GOD2 } from './gods-data';
import { sfx } from './audio';
import { panel } from './panel';
import { begin, menu } from './menu';
import { flagChosen } from './flag';

export const CARD = { hp: 1.1, len: 6 }; // 年兽血量倍数
// 只能在末尾添加，改了顺序旧口令就对不上了
export const CARD_W = ['cracker', 'lantern', 'gong', 'thunder', 'scissors', 'firework', 'ironI', 'censer', 'skewer'];
export const CARD_G = [
  '',
  'guanyin',
  'shengshang',
  'zuzong',
  'mazu',
  'laotian',
  'huang',
  'caishen',
  ...Object.keys(GOD2),
];
const CARD_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 31 个，去掉了容易看错的 I L O 0 1
const CARD_P = CARD_ABC.length;

const cardSum = (v: number[], k: number) => v.reduce((a, x, i) => (a + x * (i + 1) ** k) % CARD_P, 0);
export function cardCode(w: string, god = '') {
  const wi = CARD_W.indexOf(w),
    gi = CARD_G.indexOf(god || '');
  if (wi < 0 || gi < 0) return '';
  const s = (wi * 5 + gi * 11 + 3) % CARD_P,
    v = [s, (wi + s * 7) % CARD_P, (gi + s * 3) % CARD_P, 0];
  v.push(cardSum(v, 1));
  v.push(cardSum(v, 2));
  const c = v.map(x => CARD_ABC[x]).join('');
  return c.slice(0, 3) + '-' + c.slice(3);
}
// 认不出来返回原因，认出来返回里面的东西
export function cardParse(text: unknown): { w?: string; g?: string; err?: string } {
  const c = String(text ?? '')
    .slice(0, 200)
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!c) return { err: '先把口令填进来。' };
  if (c.length !== CARD.len) return { err: `口令是 ${CARD.len} 个字母或数字，再看看是不是抄漏了。` };
  const v = [...c].map(ch => CARD_ABC.indexOf(ch));
  const bad = { err: '这张帖子对不上号，好像抄错了字，跟朋友再要一遍吧。' };
  if (v.some(x => x < 0)) return bad;
  const head = v.slice(0, 4);
  if (cardSum(head, 1) !== v[4] || cardSum([...head, v[4]], 2) !== v[5] || v[3] !== 0) return bad;
  const s = v[0],
    wi = (((v[1] - s * 7) % CARD_P) + CARD_P) % CARD_P,
    gi = (((v[2] - s * 3) % CARD_P) + CARD_P) % CARD_P;
  if (wi >= CARD_W.length || gi >= CARD_G.length || !Object.hasOwn(WP, CARD_W[wi])) return bad;
  return { w: CARD_W[wi], g: CARD_G[gi] };
}
export const cardWhat = (w: string, g: string) => `武器「${WP[w].n}」` + (g ? `和${GOD[g].n}` : '');

// 开局时用上口令
export function cardApply(c: { w: string; g: string }) {
  P.card = c;
  P.wp[c.w] = (P.wp[c.w] || 0) + 1;
  P.maxW = Math.max(P.maxW, Object.keys(P.wp).length);
  M.seen[c.w] = 1;
  if (c.g) GOD[c.g].go();
}
// 年兽的血量倍数
export const cardHp = (k: string) => (P.card && (k === 'boss' || k === 'boss2') ? CARD.hp : 1);

// 这一局能封什么：手上伤害最高的武器，最后请的那位神明
export function cardMine() {
  if (P.lab || P.daily) return null;
  const w = Object.keys(P.wp)
    .filter(k => CARD_W.includes(k))
    .sort((a, b) => (P.dmg[b] || 0) - (P.dmg[a] || 0))[0];
  if (!w) return null;
  const g = P.gods?.at(-1) || (P.card?.g ?? '');
  return { w, g: CARD_G.includes(g) ? g : '' };
}
export function cardBox() {
  const c = cardMine();
  if (!c) return '';
  return `<div class="card-box"><label for="cardout">拜年帖口令</label><input id="cardout" readonly value="${cardCode(c.w, c.g)}" size="9"><button type="button" data-copy="1">复制</button><small>封着${cardWhat(c.w, c.g)}${c.g ? '' : '（这局没请神明）'}。朋友在主菜单“收拜年帖”填入就能带上，年兽也多一成血。</small></div>`;
}
// 一键复制；浏览器不让就把口令选中，手动复制
export function cardCopy(btn: any) {
  const c = cardMine();
  if (!c) return;
  const fail = () => {
    btn.textContent = '复制不了，长按口令手动复制';
    ($('cardout') as any)?.select?.();
  };
  const p = navigator.clipboard?.writeText(`《年兽来了》拜年帖口令：${cardCode(c.w, c.g)}`);
  if (!p) return fail();
  p.then(() => {
    btn.textContent = '已复制';
  }).catch(fail);
}

// 带帖开局多一件武器，“只带一件”的 flag 会立不住，先说一声
const cardHint = () =>
  '带帖开局：年兽多一成血，成绩照常算。' + (flagChosen() === 'one' ? '多带一件武器，“只带一件”的 flag 会立不住。' : '');
let cardLast = ''; // 只记在内存里，重新开一局不用再抄一遍
export function cardPage() {
  panel('收拜年帖', '填入朋友发来的口令，带上帖里的东西守一局普通局。', {
    html: `<div class="card-in"><input id="cardin" maxlength="60" placeholder="口令，比如 ABC-DEF" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="拜年帖口令"><p id="cardmsg" aria-live="polite">${cardHint()}</p></div>`,
    back: () => menu(),
    acts: [
      [
        '带着它开局',
        () => {
          const r = cardParse(($('cardin') as any).value);
          if (r.err) {
            $('cardmsg').textContent = r.err;
            sfx('hurt');
            return;
          }
          cardLast = ($('cardin') as any).value;
          begin(false, { w: r.w, g: r.g });
        },
      ],
      ['返回', () => menu(), 1],
    ],
  });
  const i: any = $('cardin');
  i.value = cardLast;
  i.oninput = () => {
    const r = cardParse(i.value);
    $('cardmsg').textContent = r.err
      ? i.value.replace(/[^a-z0-9]/gi, '').length >= CARD.len
        ? r.err
        : cardHint()
      : `帖里是${cardWhat(r.w, r.g)}。`;
  };
}
export const cardNote = (): [string, string][] => (P.card ? [['拜年帖', `带${cardWhat(P.card.w, P.card.g)}开局`]] : []);

// 战斗：伤害、击退、掉落
import { foeHurt, foeHit, foeDie } from './foes';
import { mode, P, setEB, setHZ, FX, GEM, BS, setBS, T } from './state';
import { R, pick, BOSS_AT } from './util';
import { RED, GOLD, PAPER } from './gfx';
import { FOOD, ITEM, DF } from './data-world';
import { sfx } from './audio';
import { wpick } from './save';
import { u, sk, bf, pw, luck, crit, armor, say, sayHit, spark, near, onScreen, note, ultRate, ach } from './stats';
import { quipTrigger } from './quips';
import { bossIn } from './spawn';
import { over } from './results';
import { endGoldOk, endShieldOk } from './endless';
import { MOOD, moodKill } from './night';
import { fearHit } from './nianfight';
import { cpEvent, cpLoot, cpOwn } from './couplet';
import { runner } from './happen2-data';
import { phoneSave } from './happen';
import { fcHit, fcBoom } from './weapons2';
import { wfKill } from './happen3';
import { yrKill } from './yuanri';
import { zdHard } from './zodiac';
import { roleKill, roleLoud } from './roles';
import { godHurt, godHit, godKill, godGuard } from './gods';
import { yanSave } from './gods-2';
import { morphHit } from './morph';
import { lootBurst } from './loot';
import { SUI, shanSuiHit } from './shansui';

// 精英怪韧性：持续被武器击退多久进入站稳、隔多久没被推就清零、各推力等级站稳秒数和击退速度上限
export const KB_BUILD = 0.5,
  KB_GAP = 0.35,
  KB_STAND_T = [2, 1.65, 1.3, 0.95, 0.6, 0.15],
  KB_CAP = [140, 175, 220, 280, 360, 460];
export function hurt(e, d, src, kx = 0, ky = 0, sub?) {
  if (e.hp <= 0) return;
  d *= pw() * R(0.9, 1.1) * zdHard(e) * roleLoud(src) * godHurt(e, src) * foeHurt(e, src);
  const cr = Math.random() < crit();
  if (cr) d *= 2;
  if (e.scare > 0) d *= MOOD.scareHurt;
  if (e.fin) fearHit(e, src);
  if (e.fc) fcHit(e, src);
  morphHit(src);
  e.fl = 0.09;
  P.dmg[src] = (P.dmg[src] || 0) + Math.min(d, e.hp);
  const real = Math.min(d, e.hp);
  e.hp -= d;
  if (!e.boss) {
    const k = (e.el > 2 || e.k === 'stone' ? 0.25 : 1) * (1 + 0.2 * u('kb'));
    if (e.el > 2) {
      if ((kx || ky) && !(e.stand > 0)) {
        e.wkx += kx * k;
        e.wky += ky * k;
        const cap = KB_CAP[Math.min(5, Math.max(0, u('kb') | 0))],
          wm = Math.hypot(e.wkx, e.wky);
        if (wm > cap) {
          e.wkx *= cap / wm;
          e.wky *= cap / wm;
        }
        e.kbh = T;
      }
    } else {
      e.kx += kx * k;
      e.ky += ky * k;
    }
  }
  if (onScreen(e))
    sayHit(
      Math.round(d) + (cr ? '!' : ''),
      e.x + R(-8, 8),
      e.y - e.r,
      cr ? '#ff9d5c' : d > 70 ? '#ffdf5e' : '#fff',
      cr ? 20 : d > 70 ? 18 : 14,
      cr,
    );
  if (!sub) {
    const c = sk('chain');
    if (c && Math.random() < [0.08, 0.14, 0.2][c - 1]) {
      let n = c + 1;
      const p = [e.x, e.y];
      near(e.x, e.y, 95, o => {
        if (n > 0 && o !== e) {
          n--;
          p.push(o.x, o.y);
          hurt(o, (d / pw()) * 0.4, 'chain', 0, 0, 1);
        }
      });
      if (p.length > 2) FX.push({ k: 'chain', p, t: 0, l: 0.18 });
    }
    if (!e.boss) {
      const r = sk('root'),
        z = sk('daze');
      if (r && Math.random() < [0.04, 0.07, 0.1][r - 1]) e.root = 1.2;
      if (z && Math.random() < [0.03, 0.05, 0.08][z - 1]) e.stun = 1;
    }
  }
  godHit(e, real, src);
  foeHit(e, real, src);
  shanSuiHit(e, src);
  if (e.hp <= 0) {
    yrKill(e, src);
    die(e);
  }
}
export function drop(k, x, y) {
  // 红纸不占这 14 个名额
  if (
    k === 'dumpling' ||
    GEM.reduce((a, q) => a + ((q.k !== 'coin' && q.k !== 'couplet' && q.k !== 'fu') as any), 0) < 14
  )
    GEM.push({ k, x, y });
}
export function die(e) {
  // 火车、法阵这类一下清场的，对追着打的家伙只算打中一下
  if (runner(e)) {
    e.hp = e.mhp - 1;
    return;
  }
  // 一只只结算一次：连锁、红线会在挨打的半路把它打倒，外层那一下回来时别再算
  if (e.gone) return;
  e.gone = 1;
  P.kills++;
  moodKill(e);
  wfKill(e);
  roleKill(e);
  godKill(e);
  foeDie(e);
  cpEvent('kill');
  if (T - (P.qkt ?? -9) <= 1.5) P.qk = (P.qk || 0) + 1;
  else {
    P.qk = 1;
    P.qMany = 0;
  }
  P.qkt = T;
  if (P.qk >= 25 && !P.qMany) {
    P.qMany = 1;
    quipTrigger('many');
  }
  if (e.fin && typeof e.bt === 'number' && T - e.bt <= 10) ach('fastboss');
  const finalWin = e.fin && !P.won && !(e.k === 'boss' && P.df === DF[2]);
  if (e.el > 2 || (e.boss && !finalWin)) quipTrigger('bossKill');
  P.ult = Math.min(100, P.ult + (100 / (110 + T * 2.4)) * ultRate() * (e.el > 2 ? 12 : 1));
  sfx('kill');
  spark(e.x, e.y, e.el > 2 || e.boss ? 40 : 5, [RED, GOLD, PAPER], e.boss ? 420 : 150);
  if (u('leech') && Math.random() < 0.04 * u('leech')) P.hp = Math.min(P.mhp, P.hp + 1);
  if (e.boss) {
    setBS(BS.filter(b => b !== e));
    P.bossK++;
    (P.beaten ||= []).push(e.k); // 元宵巡游的花车和贺卡用
    P.shake = 1;
    sfx('evo');
    setEB([]);
    setHZ([]);
    if (e.k === 'boss' && P.df === DF[2]) {
      bossIn('boss2');
      BS.at(-1).x = e.x;
      BS.at(-1).y = e.y;
      P.inv = 1.5;
      return;
    }
    if (e.k === 'king') note(SUI.outNote, 30);
    const paper = finalWin ? null : cpLoot(e);
    if (e.ret) {
      lootBurst(e, 'nian', 'packet', paper);
      P.money += 100;
      P.pend += 2;
      P.retK = (P.retK || 0) + 1;
      return;
    }
    if (e.fin && !P.won) {
      if (P.lab) {
        GEM.push({ k: 'packet', x: e.x, y: e.y });
        P.money += 40;
        if (T >= BOSS_AT) {
          P.won = true;
          P.wonAt = T;
        }
        P.winT = 1.4; // 接跨年演出
        quipTrigger('win');
        return;
      }
      P.won = true;
      P.wonAt = T;
      P.winT = 1.4;
      quipTrigger('win');
      return;
    }
    if (e.bare) return; // 噩梦变数里空着手来的
    lootBurst(e, e.fin ? 'nian' : 'boss', e.fin ? 'packet' : 'scratch', paper);
    P.money += 40;
    return;
  }
  if (e.el > 2) {
    if (e.bare) return;
    lootBurst(e, 'elite', 'packet', cpLoot(e));
    P.money += 15;
    return;
  }
  const L = luck();
  if (T > P.nf && T > P.nofood) {
    P.nf = T + (P.hp < P.mhp * 0.45 ? 9 : 19) / L;
    drop(P.hp < P.mhp * 0.35 ? 'dumpling' : wpick(FOOD), e.x, e.y);
  } else if (T > P.ni) {
    P.ni = T + 22 / L;
    drop(wpick(ITEM), e.x, e.y);
  } else if (T > P.nm) {
    P.nm = T + 36 / L;
    drop('horse', e.x, e.y);
  }
  if (GEM.length > 240) {
    const q = pick(GEM);
    if (q.v) {
      q.v += e.xp;
      return;
    }
  }
  GEM.push({ k: 'coin', v: e.xp, x: e.x + R(-5, 5), y: e.y + R(-5, 5), ...(cpOwn() ? { cp: 1 } : null) });
}
export function ouch(d, bullet?, by?: string) {
  if (P.labGod) {
    if (!(P.inv > 0 || P.dash > 0)) cpEvent('hurt'); // 练功房开着无敌也能试“挨打时触发”
    return;
  }
  if (P.inv > 0 || P.dash > 0 || (bf('gold') && endGoldOk()) || P.winT > 0 || mode !== 'play') return;
  if (P.sh > 0 && endShieldOk()) {
    P.sh--;
    P.inv = 0.7;
    sfx('shield');
    spark(P.x, P.y, 14, ['#7db4ff', '#fff'], 220);
    say('挡住！', P.x, P.y - 40, '#a9d4ff', 20);
    return;
  }
  d *= armor() * godGuard() * (bullet && P.ch === 'stilts' ? 1.5 : 1);
  P.hp -= d;
  P.hurtN = (P.hurtN || 0) + 1; // 灶王爷记账用
  P.moodHit = T;
  P.hitBy = by; // 守岁简报里写是谁打的
  cpEvent('hurt');
  P.inv = 0.8;
  P.shake = 0.25;
  sfx('hurt');
  spark(P.x, P.y, 10, [RED, '#fff']);
  say('-' + Math.round(d), P.x, P.y - 40, '#ff9d94', 20);
  if (P.hp <= 0 && phoneSave()) return; // 没打完的电话先于妈祖
  if (P.hp <= 0 && !P.rev && yanSave()) return; // 阎王宽限，排在妈祖后面
  if (P.hp <= 0) {
    if (P.rev > 0 && !P.dm) {
      P.rev--;
      P.hp = P.mhp * 0.5;
      P.inv = 2.5;
      note('妈祖渡海，起死回生！', 32);
      sfx('evo');
      setEB([]);
      near(P.x, P.y, 260, e => push(e, 900, 1.5));
      FX.push({ k: 'wave', x: P.x, y: P.y, r: 300, t: 0, l: 0.6, c: '#7db4ff' });
    } else {
      P.hp = 0;
      over(false);
    }
  } else if (P.hp < P.mhp * 0.3) quipTrigger('low');
}
export function push(e, f, stun = 0) {
  if (e.boss) {
    e.stun = Math.max(e.stun, stun * 0.4);
    return;
  }
  const a = Math.atan2(e.y - P.y, e.x - P.x);
  e.kx += Math.cos(a) * f;
  e.ky += Math.sin(a) * f;
  e.stun = Math.max(e.stun, stun);
}
export function boom(x, y, r, d, src, big?) {
  FX.push({ k: 'boom', x, y, r, t: 0, l: 0.38, c: pick([RED, GOLD, '#2fb5a0', '#ff7aa2']) });
  let killed = 0;
  near(x, y, r, e => {
    const a = Math.atan2(e.y - y, e.x - x);
    hurt(e, d, src, Math.cos(a) * 120, Math.sin(a) * 120);
    if (e.hp <= 0) killed++;
  });
  if (killed >= 30) ach('boom30');
  fcBoom(x, y, r);
  spark(x, y, big ? 14 : 6, [GOLD, '#fff', RED], 240);
  sfx('boom');
}
export const zap = (e, d, src) => {
  FX.push({ k: 'zap', x: e.x, y: e.y, r: 24, t: 0, l: 0.24, s: Array.from({ length: 7 }, () => R(-14, 14)) });
  hurt(e, d, src, 0, 0, 1);
  sfx('zap');
};
export const lvD = () => 1 + T / 110; // 道具伤害随时间成长

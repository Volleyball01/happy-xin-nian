// 雷公电母、龙王、土地公、福禄寿：规则。画面在 gods-3-draw.ts，数值和文案在 gods-data.ts，接入在 gods.ts。
import { P, E, GEM, FX, BS, W, H } from './state';
import { R, TAU } from './util';
import { GD } from './gods-data';
import { eventMoney } from './money';
import type { GodRule } from './gods';

// 亮相、雨停过渡、坑的寿命等画面节奏
export const G3_VIS = {
  leiIntro: 0.85,
  leiFlash: 0.38,
  lwIntro: 1,
  lwOut: 1.5,
  tuIntro: 0.8,
  tuPit: 4.2,
  fuShow: 1.6,
};

// gods.ts 会被 combat 引入，这里不能再反过来引战斗、地图和绘制，否则模块循环会让别的模块初始化错位。
// 由 gods-3-draw.ts 在模块加载时把这些函数和贴图画面挂进来。
export const g3Hook: any = {};

// 土地公刨坑时把东西蹦出去：和 loot.ts 一样先抛起来，落地后才能捡
function g3Throw(q: any, x: number, y: number, ang: number, dist: number, late = 0) {
  const h = g3Hook,
    t = h.mapAt({ x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist }, 18);
  q.x = x;
  q.y = y;
  q.air = { x, y, tx: t.x, ty: t.y, t: -late, l: R(0.5, 0.68) };
  GEM.push(q);
}

// 一个坑：要么蹦出 3 只小年兽，要么给铜钱、吃的、小道具，最多一个红包
function g3Dig(s: any, o: any) {
  const h = g3Hook,
    rnd = P.fr?.dig || Math.random,
    a = rnd() * TAU,
    d = 90 + rnd() * 110,
    p = h.mapAt({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d }, 24);
  const pit = { x: p.x, y: p.y, t: 0, l: G3_VIS.tuPit, kind: 0 };
  o.pits.push(pit);
  h.spark(p.x, p.y, 8, ['#8a5a32', '#c88a56', '#f4deb0'], 160);
  h.sfx('pop');
  if (rnd() < GD.tudi.trap) {
    pit.kind = 1;
    for (let i = 0; i < 3; i++) {
      const b = a + (i - 1) * 0.8 + R(-0.2, 0.2);
      h.add('nian', p.x + Math.cos(b) * 26, p.y + Math.sin(b) * 26);
    }
    return;
  }
  if (!o.pack && rnd() < 0.22) {
    o.pack = 1;
    pit.kind = 2;
    g3Throw({ k: 'packet', x: p.x, y: p.y }, p.x, p.y, R(0, TAU), R(28, 48));
    return;
  }
  const roll = rnd();
  if (roll < 0.42) {
    pit.kind = 3;
    const n = 5 + ((rnd() * 3) | 0),
      v = Math.max(1, (h.need(P.lv) * 0.1) / n),
      base = R(0, TAU);
    for (let i = 0; i < n; i++)
      g3Throw({ k: 'coin', v, x: p.x, y: p.y }, p.x, p.y, base + (i / n) * TAU + R(-0.25, 0.25), R(20, 54), R(0, 0.12));
    h.sfx('coin');
  } else if (roll < 0.72) {
    pit.kind = 4;
    const k = h.wpick(h.FOOD, rnd);
    g3Throw({ k, x: p.x, y: p.y }, p.x, p.y, R(0, TAU), R(26, 44));
  } else {
    pit.kind = 5;
    const k = h.wpick(h.ITEM, rnd);
    g3Throw({ k, x: p.x, y: p.y }, p.x, p.y, R(0, TAU), R(26, 44));
  }
}

export const gods3 = (): Record<string, GodRule> => ({
  leigong: {
    start(s) {
      s.o = { cd: G3_VIS.leiIntro, intro: G3_VIS.leiIntro, flash: 0 };
      g3Hook.note('雷公电母来助阵！', 30);
    },
    step(s, dt) {
      const h = g3Hook,
        o = s.o;
      o.intro = Math.max(0, o.intro - dt);
      o.flash = Math.max(0, o.flash - dt);
      o.cd -= dt;
      if (o.cd > 0) return;
      o.cd += GD.leigong.every;
      if (o.cd <= 0) o.cd = GD.leigong.every;
      o.flash = G3_VIS.leiFlash;
      h.sfx('zap');
      const vis = E.filter(e => e.hp > 0 && h.onScreen(e));
      if (!vis.length) return;
      // 第一道打离玩家最近的，其余在画面里的妖怪中随机挑
      let ni = 0,
        nd = 1e9;
      for (let i = 0; i < vis.length; i++) {
        const e = vis[i],
          q = (e.x - P.x) ** 2 + (e.y - P.y) ** 2;
        if (q < nd) {
          nd = q;
          ni = i;
        }
      }
      const dmg = GD.leigong.d * h.lvD() * (P.gd?.longwang ? GD.longwang.thunder : 1);
      for (let i = 0; i < GD.leigong.n; i++) {
        let tgt = vis[ni];
        if (i) {
          const live = vis.filter(e => e.hp > 0);
          const pool = live.length ? live : vis;
          tgt = pool[((P.fr?.bolt || Math.random)() * pool.length) | 0];
        } else if (tgt.hp <= 0) {
          const live = vis.filter(e => e.hp > 0);
          if (live.length) tgt = live[0];
        }
        const x = tgt.x,
          y = tgt.y;
        FX.push({ k: 'zap', x, y, r: GD.leigong.r, t: 0, l: 0.28, s: Array.from({ length: 7 }, () => R(-14, 14)) });
        h.near(x, y, GD.leigong.r, (e: any) => {
          if (e.hp > 0) h.hurt(e, dmg, 'god', 0, 0, 1);
        });
      }
    },
    end(s) {
      if (s.o) s.o.flash = 0;
    },
    top: s => g3Hook.leiTop(s),
  },
  longwang: {
    start(s) {
      s.o = { next: 0, rings: [] };
      g3Hook.note(`龙王布雨！${GD.longwang.sec} 秒大雨`, 30);
    },
    step(s, dt) {
      const h = g3Hook,
        o = s.o;
      for (let i = o.rings.length - 1; i >= 0; i--) {
        const r = o.rings[i];
        r.t += dt;
        if (r.t >= r.l) o.rings.splice(i, 1);
      }
      // 甘霖：减速太狠时妖怪来得慢、经验也少，实测反而更难打，所以减轻减速、改成回血
      o.rain = (o.rain || 0) + dt;
      if (o.rain >= GD.longwang.every) {
        o.rain -= GD.longwang.every;
        h.heal(P.mhp * GD.longwang.heal);
      }
      const left = s.l - s.t;
      // 开场探云、收场停雨时都不再落新水圈
      if (s.t > G3_VIS.lwIntro + 0.2 && left > G3_VIS.lwOut + 0.3) {
        o.next -= dt;
        if (o.next <= 0) {
          o.next = R(0.22, 0.42);
          if (o.rings.length < 12) {
            const dx = Math.min(W / 2, 380),
              dy = Math.min(H / 2, 300),
              p = h.mapAt({ x: P.x + R(-dx, dx), y: P.y + R(-dy, dy) }, 12);
            o.rings.push({ x: p.x, y: p.y, t: 0, l: R(0.65, 1) });
          }
        }
      }
    },
    end(s) {
      if (s.o) s.o.rings.length = 0;
    },
    hurt(s, e, src) {
      return src === 'thunder' ? GD.longwang.thunder : 1;
    },
    ground: s => g3Hook.longGround(s),
    top: s => g3Hook.longTop(s),
    screen: s => g3Hook.longScreen(s),
  },
  tudi: {
    can: () => !BS.length,
    sec: GD.tudi.n * GD.tudi.gap + 1,
    start(s) {
      const h = g3Hook,
        o = s.o;
      if (!o.init) {
        o.init = 1;
        o.left = GD.tudi.n;
        o.dug = 0;
        o.pits = [];
        o.pack = 0;
        o.tmp = { x: 0, y: 0 };
      } else {
        // 再请一次：外头又添 n 个坑
        o.left += GD.tudi.n;
        s.l = s.t + o.left * GD.tudi.gap + 1; // 坑多了，时间也跟着加
        o.stop = 0;
        o.stopT = 0;
      }
      o.next = G3_VIS.tuIntro + 0.05;
      o.emerge = 0;
      o.swing = 0;
      o.stop = 0;
      o.stopT = 0;
      const p = h.mapAt({ x: P.x - 80, y: P.y + 26 }, 20);
      o.x = p.x;
      o.y = p.y;
      h.note('土地公来刨宝啦！', 30);
    },
    step(s, dt) {
      const h = g3Hook,
        o = s.o;
      if (!o?.init) return;
      o.emerge += dt;
      o.swing = Math.max(0, o.swing - dt);
      for (let i = o.pits.length - 1; i >= 0; i--) {
        const p = o.pits[i];
        p.t += dt;
        if (p.t >= p.l) o.pits.splice(i, 1);
      }
      // Boss 登场就先躲起来，剩下的坑等 Boss 走了接着刨
      if (BS.length) {
        o.stop = 1;
        o.stopT += dt;
        s.t -= dt;
        return;
      }
      if (o.stop) {
        o.stop = o.stopT = o.emerge = 0;
        o.next = G3_VIS.tuIntro + 0.05;
        s.l = s.t + G3_VIS.tuIntro + o.left * GD.tudi.gap + 1;
      }
      const tx = P.x - 80,
        ty = P.y + 26;
      o.tmp.x = tx;
      o.tmp.y = ty;
      h.mapAt(o.tmp, 20);
      const f = 1 - Math.exp(-5 * dt);
      o.x += (o.tmp.x - o.x) * f;
      o.y += (o.tmp.y - o.y) * f;
      if (o.left <= 0) return;
      o.next -= dt;
      while (o.left > 0 && o.next <= 0) {
        o.next += GD.tudi.gap;
        o.left--;
        o.dug++;
        o.swing = 0.28;
        g3Dig(s, o);
      }
    },
    end(s) {
      if (s.o) {
        s.o.pits.length = 0;
        s.o.stop = 1;
      }
    },
    ground: s => g3Hook.tuGround(s),
    top: s => g3Hook.tuTop(s),
  },
  fulushou: {
    sec: G3_VIS.fuShow,
    start(s) {
      const h = g3Hook,
        md = GD.fulushou,
        gain = eventMoney(md.money);
      P.money += gain;
      P.mhp += md.hp;
      P.hp = Math.min(P.mhp, P.hp + md.hp);
      P.gk ||= {};
      P.gk.fulushou = (P.gk.fulushou || 0) + 1;
      s.o = s.o || {};
      s.o.t = 0;
      h.note(`福禄寿到！铜钱 +${gain}、生命上限 +${md.hp}、好运 +${Math.round(md.luck * 100)}%`, 30);
      h.spark(P.x, P.y, 24, ['#f0b429', '#fff3da', '#c9252d'], 250);
    },
    step(s, dt) {
      s.o.t += dt;
    },
    end(s) {
      if (s.o) s.o.t = G3_VIS.fuShow;
    },
    top: s => g3Hook.fuTop(s),
  },
});

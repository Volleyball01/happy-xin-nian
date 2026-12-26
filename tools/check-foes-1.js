// 检查：foes-1.ts 里的妖怪。h 里是 check.js 的工具函数
module.exports = h => {
  const { ok, eq, quiet, steps } = h;
  return [
    [
      '胆小鬼：跟着走停在 back 左右偷看，玩家一追就跑得比玩家慢，逼急了蹲下抱头，偶尔鼓起勇气冲一下',
      () => {
        const G = quiet({ seed: 3 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;P.vx=P.vy=0;T=100;E=[];const e=add('coward',400,0);e.sp=88;e.hp=e.mhp=1e6;globalThis.__e=e",
        );
        steps(G, 3);
        ok(G.x("__e.f1st==='peek'"), '玩家不动时应停在远处偷看');
        ok(Math.abs(G.x('__e.x') - 230) < 20, `应停在 back 附近，实际 ${G.x('__e.x')}`);
        G.x(
          "E=[];P.x=0;P.y=0;P.vx=P.vy=0;T=100;const e=add('coward',200,0);e.sp=88;e.hp=e.mhp=1e6;globalThis.__e=e",
        );
        for (let i = 0; i < 48; i++) G.x('step(1/60,[1,0])');
        ok(G.x("__e.f1st==='flee'"), '玩家迎面走来时应掉头跑');
        ok(G.x('__e.x') > 200, '应往远处跑');
        ok(G.x('__e.x - P.x') > 125, '跑得比玩家慢，不应被越甩越远');
        G.x(
          "E=[];P.x=0;P.y=0;P.vx=P.vy=0;T=100;const e=add('coward',66,0);e.sp=88;e.hp=e.mhp=1e6;globalThis.__e=e",
        );
        let cower = false;
        for (let i = 0; i < 240 && !cower; i++) {
          G.x('step(1/60,[1,0])');
          cower = G.x("__e.f1st==='cower'");
        }
        ok(cower, '被贴着追急了应蹲下抱头');
        const xc = G.x('__e.x');
        for (let i = 0; i < 12; i++) G.x('step(1/60,[0,0])');
        ok(Math.abs(G.x('__e.x') - xc) < 0.5, '抱头时不应乱跑');
        G.render();
        G.x(
          "E=[];P.x=0;P.y=0;P.vx=P.vy=0;T=100;const e=add('coward',230,0);e.sp=88;e.hp=e.mhp=1e6;e.f1st='peek';e.cd=0;globalThis.__e=e",
        );
        let sawRush = false;
        for (let i = 0; i < 90; i++) {
          G.x('step(1/60,[0,0])');
          if (G.x("__e.f1st==='rush'")) sawRush = true;
        }
        ok(sawRush, '隔一阵应鼓起勇气冲一下');
        ok(G.x("__e.f1st==='tremble'"), '冲完应吓得发抖');
        G.render();
      },
    ],
    [
      '倒霉鬼：圈内好运下降、圈外恢复；打倒乌云散开，高概率额外掉好东西',
      () => {
        const G = quiet({ seed: 4 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];const e=add('jinx',100,0);e.sp=0;e.hp=e.mhp=1e6;globalThis.__e=e",
        );
        steps(G, 2 / 60);
        eq(G.x('P.foeFx.luck'), G.x('FOES.jinx.luck'), '圈内好运下降');
        G.x('__e.x=250');
        steps(G, 2 / 60);
        eq(G.x('P.foeFx.luck'), 0, '圈外好运恢复');
        G.x(
          "P.foeFx.luck=0;__e.x=100;PT.length=0;GEM.length=0;const o=Math.random;Math.random=()=>0;hurt(__e,1e6,'cracker');Math.random=o",
        );
        ok(G.x('PT.length>0'), '乌云应散开');
        ok(G.x("GEM.some(q=>q.k!=='coin')"), '应有机会额外掉好东西');
        G.render();
      },
    ],
    [
      '赌鬼：骰子滚约 0.7 秒；好点数掉铜钱或道具，坏点数红圈约 0.9 秒后炸到玩家和妖怪；数量封顶',
      () => {
        let G = quiet({ seed: 5 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];P.f1Dice=[];GEM.length=0;const e=add('dice',400,0);e.hp=1;const o=Math.random;Math.random=()=>0.1;hurt(e,1e6,'cracker');Math.random=o",
        );
        eq(G.x('P.f1Dice.length'), 1, '应掉出一颗骰子');
        ok(G.x('P.f1Dice[0].good') && G.x('P.f1Dice[0].pips') >= 4 && G.x('P.f1Dice[0].pips') <= 6, '好骰子应是 4 到 6 点');
        const base = G.x('GEM.length');
        steps(G, 0.5);
        eq(G.x('P.f1Dice[0].done'), 0, '0.7 秒内还在滚');
        eq(G.x('GEM.length'), base, '没停之前不掉奖励');
        steps(G, 0.3);
        eq(G.x('P.f1Dice[0].done'), 1, '约 0.7 秒停住');
        ok(G.x('GEM.length') > base, '好点数应掉铜钱或道具');
        steps(G, 0.5);
        eq(G.x('P.f1Dice.length'), 0, '好骰子停完收走');

        G = quiet({ seed: 6 });
        G.x(
          "P.wp={};P.labGod=false;P.x=0;P.y=0;P.hp=P.mhp=1000;P.inv=0;P.dash=0;P.bf={};T=100;E=[];P.f1Dice=[];const e=add('dice',40,0);e.hp=1;const o=Math.random;Math.random=()=>0.9;hurt(e,1e6,'cracker');Math.random=o;const d=add('nian',70,0);d.sp=0;d.dmg=0;d.hp=d.mhp=1e6;globalThis.__d=d",
        );
        eq(G.x('P.f1Dice.length'), 1, '坏骰子也应掉出');
        ok(!G.x('P.f1Dice[0].good') && G.x('P.f1Dice[0].pips') >= 1 && G.x('P.f1Dice[0].pips') <= 3, '坏骰子应是 1 到 3 点');
        steps(G, 0.75);
        eq(G.x('P.hp'), 1000, '停住后先红圈预警');
        G.render();
        steps(G, 0.9);
        ok(G.x('P.hp') < 1000, '炸到玩家');
        ok(G.x('__d.hp') < 1e6, '也炸到妖怪');
        eq(G.x('P.hitBy'), 'dice', '伤害记在赌鬼头上');
        steps(G, 0.2);
        eq(G.x('P.f1Dice.length'), 0, '炸完骰子收走');

        G = quiet({ seed: 7 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];P.f1Dice=[];const o=Math.random;Math.random=()=>0.1;for(let i=0;i<12;i++){const e=add('dice',300,0);e.hp=1;hurt(e,1e6,'cracker')}Math.random=o",
        );
        eq(G.x('P.f1Dice.length'), G.x('FOES.dice.boom.cap'), '骰子数量应封顶');
        steps(G, 2 / 60);
        G.render();
      },
    ],
    [
      '酒鬼：走 S 形，时不时朝旁边踉跄冲一段，倒下常掉屠苏酒',
      () => {
        let G = quiet({ seed: 8 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];const e=add('drunk',360,0);e.sp=60;e.hp=e.mhp=1e6;e.cd=99;globalThis.__e=e",
        );
        let lo = 0,
          hi = 0;
        for (let i = 0; i < 150; i++) {
          G.x('step(1/60,[0,0])');
          const y = G.x('__e.y');
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
        ok(hi - lo > 12, `应左右摆着走 S 形，实际范围 ${lo.toFixed(1)} 到 ${hi.toFixed(1)}`);
        G.x(
          "E=[];P.x=0;P.y=0;T=100;const e=add('drunk',300,0);e.sp=60;e.hp=e.mhp=1e6;e.cd=0;globalThis.__e=e",
        );
        steps(G, 2 / 60);
        ok(G.x('__e.f1dash>0'), '到点应踉跄一下');
        const y0 = G.x('__e.y');
        for (let i = 0; i < 12; i++) G.x('step(1/60,[0,0])');
        ok(Math.abs(G.x('__e.y') - y0) > 10, '踉跄时应往旁边冲一段');
        G.x(
          "E=[];GEM.length=0;const e=add('drunk',300,0);e.hp=1;const o=Math.random;Math.random=()=>0;hurt(e,1e6,'cracker');Math.random=o",
        );
        ok(G.x("GEM.some(q=>q.k==='wine')"), '应掉屠苏酒');
        G.render();
      },
    ],
    [
      '瞌睡鬼：圈内武器冷却变长、叠加取最大不重复算；脚下紫圈，玩家受影响时冒小 Z',
      () => {
        const G = quiet({ seed: 9 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];const a=add('sleepy',100,0),b=add('sleepy',120,0);a.sp=b.sp=0;a.hp=b.hp=1e6;globalThis.__a=a;globalThis.__b=b",
        );
        steps(G, 2 / 60);
        ok(Math.abs(G.x('P.foeFx.cd - FOES.sleepy.cd')) < 1e-9, '两只重叠也只取一份');
        ok(G.x('foeCd()') > 1.3, '武器冷却应明显变长');
        ok(G.x('!!SP.sleepy && !!SP.f1z'), '贴纸和小 Z 应画好');
        G.render();
        G.x('__a.x=420;__b.x=440');
        steps(G, 2 / 60);
        eq(G.x('P.foeFx.cd'), 0, '走远恢复');
      },
    ],
    [
      '小气鬼：每掉约 1/coins 的血漏一把铜钱，打倒再掉一把，总数封顶；血少抱着钱跑',
      () => {
        let G = quiet({ seed: 10 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];GEM.length=0;const e=add('miser',200,0);e.sp=58;e.hp=e.mhp=120;globalThis.__e=e",
        );
        const hit = d =>
          G.x(
            `{const o=Math.random;Math.random=()=>0.5;hurt(__e,${d},'cracker');Math.random=o}`,
          );
        const coins = () => G.x("GEM.filter(q=>q.k==='coin'&&q.v===1).length");
        hit(20);
        eq(coins(), 2, '掉 1/6 血漏一把');
        hit(20);
        eq(coins(), 4, '再掉 1/6 血再漏一把');
        eq(G.x('__e.hp'), 80, '血量应正常');
        G.x('__e.hp=25');
        for (let i = 0; i < 24; i++) G.x('step(1/60,[0,0])');
        ok(G.x('__e.x') > 225, '血少时应抱着钱往远处跑');
        G.render();

        G = quiet({ seed: 11 });
        G.x(
          "P.wp={};P.labGod=true;P.x=0;P.y=0;T=100;E=[];GEM.length=0;const e=add('miser',400,0);e.sp=58;e.hp=e.mhp=120;globalThis.__e=e",
        );
        for (let i = 0; i < 6; i++)
          G.x("{const o=Math.random;Math.random=()=>0.5;hurt(__e,20,'cracker');Math.random=o}");
        eq(G.x('__e.hp') <= 0, true, '应被打倒');
        const all = G.x("GEM.filter(q=>q.k==='coin'&&q.v===1).length");
        eq(all, G.x('FOES.miser.coins * FOES.miser.leak.n'), '连同死亡掉落封顶');
        G.x(
          "{const e=add('miser',420,0);e.hp=1;const o=Math.random;Math.random=()=>0.5;hurt(e,1e6,'cracker');Math.random=o}",
        );
        eq(
          G.x("GEM.filter(q=>q.k==='coin'&&q.v===1).length"),
          all + G.x('FOES.miser.leak.n'),
          '如果直接打倒只掉最后一把',
        );
        G.render();
      },
    ],
    [
      '倒霉鬼：被砸、绊倒会自己倒下；脚滑铲倒一圈妖怪，铲到你伤害很低、愣一下；同时出事的有上限，精英砸不死',
      () => {
        const mk = (kind, el) => {
          const G = quiet({ seed: 21 });
          G.x(`P.wp={};P.need=1e12;P.th=99;P.fo=99;P.spawn=1e9;happenTick=()=>{};T=400;E=[];P.inv=0;const e=add('jinx',P.x+150,P.y,{el:${el || 0}});e.jxAt=1e9;globalThis.__e=e;e.jx={k:'${kind}',t0:T,i:0,hit:[],a:Math.PI}`);
          return G;
        };
        for (let i = 0; i < 5; i++) {
          const G = mk('drop');
          G.x(`__e.jx.i=${i}`);
          steps(G, 0.5);
          G.render();
          ok(G.x('__e.hp>0'), '先有影子');
          steps(G, 0.4);
          ok(G.x('__e.hp<=0&&P.jx.fall.length===1'), '砸倒');
          G.render();
          steps(G, 1);
          eq(G.x('P.jx.fall.length'), 0, '过一会儿收走');
        }
        const A = mk('trip');
        steps(A, 0.5);
        ok(A.x('__e.hp<=0'), '自己摔倒');
        A.render();
        const L = mk('drop', 11);
        steps(L, 1);
        ok(L.x('__e.hp>0&&__e.hp<__e.mhp&&!__e.jx'), '精英只掉血');
        const S = mk('slide');
        S.x("globalThis.__n=add('stone',P.x+110,P.y+6);__n.sp=0;P.hp=P.mhp;P.sh=0;P.inv=0");
        S.x('globalThis.__h=__n.hp');
        steps(S, 0.2);
        S.render();
        ok(S.x('__n.hp<__h&&__n.stun>0'), '铲倒旁边的妖怪');
        steps(S, 0.3);
        const lost = S.x('P.mhp-P.hp');
        ok(lost > 0 && lost < 6, `铲到你伤害很低，实际 ${lost}`);
        eq(S.x('T=1;P.jxDaze=1.05;speed()'), 0, '愣神走不动');
        ok(S.x('T=2;speed()') > 0, '马上恢复');
        const M = quiet({ seed: 22 });
        M.x("P.wp={};P.labGod=true;P.need=1e12;P.th=99;P.fo=99;P.spawn=1e9;happenTick=()=>{};T=400;E=[];for(let i=0;i<30;i++)add('jinx',P.x+200*Math.cos(i),P.y+200*Math.sin(i)).jxAt=0");
        steps(M, 0.1);
        ok(M.x('E.filter(e=>e.jx).length<=JINX.most&&E.some(e=>e.jx)'), '同时出事有上限');
        steps(M, 20);
        M.render();
      },
    ],
    [
      '5:30 小鬼结伴：同一方向手拉手分 3 到 4 波来，共 45 到 60 只，优先用本局抽中的小鬼；Boss 登场和收场停掉',
      () => {
        const six = "['coward','jinx','dice','drunk','sleepy','miser']";
        const G = quiet({ seed: 12 });
        G.x('JINX.most=0');
        G.x(
          "P.wp={};P.labGod=true;P.foes=['coward','jinx','sleepy','dice'];P.x=0;P.y=0;T=330;E=[];BS=[];foeGang()",
        );
        ok(G.x('!!P.gang && P.gang.types.length >= 3 && P.gang.types.length <= 4'), '应分 3 到 4 波');
        ok(G.x('P.note && P.note.s.length > 6'), '应有一句提示');
        const nw = G.x('P.gang.types.length'),
          total = G.x('P.gang.counts.reduce((a,b)=>a+b,0)');
        ok(total >= 45 && total <= 60, `总数应在 45 到 60，实际 ${total}`);
        ok(G.x('new Set(P.gang.types).size') === nw, '每波一种不同的小鬼');
        ok(G.x("P.gang.types.every(k=>P.foes.includes(k))"), '优先用本局抽中的小鬼');
        steps(G, 2 / 60);
        eq(G.x('E.length'), G.x('P.gang.counts[0]'), '第一波应马上到场');
        ok(G.x('new Set(E.map(e=>e.k)).size') === 1, '同一波是一种小鬼');
        ok(
          G.x(`(()=>{const a=P.gang.a;return E.every(e=>Math.cos(Math.atan2(e.y-P.y,e.x-P.x)-a)>0.85)})()`),
          '同一波从同一方向来',
        );
        ok(
          G.x(`(()=>{const a=P.gang.a,px=-Math.sin(a),py=Math.cos(a);const xs=E.map(e=>e.x*px+e.y*py).sort((x,y)=>x-y);return xs.slice(1).every((x,i)=>x-xs[i]>20&&x-xs[i]<45)})()`),
          '应手拉手排成排',
        );
        G.render();
        steps(G, 2);
        ok(
          G.x(`(()=>{const a=P.gang.a,px=-Math.sin(a),py=Math.cos(a);const xs=E.filter(e=>e.f1g).map(e=>e.x*px+e.y*py).sort((x,y)=>x-y);return E.every(e=>e.f1g)&&xs.length===E.length&&xs.slice(1).every((x,i)=>x-xs[i]>20&&x-xs[i]<45)})()`),
          '排队走着也不能散',
        );
        steps(G, 28);
        eq(G.x('E.length'), total, '波数走完应到齐');
        eq(G.x('P.gang'), null, '全部出完收掉计时');
        ok(G.x(`E.every(e=>${six}.includes(e.k))`), '都是这六种小鬼');

        const H = quiet({ seed: 13 });
        H.x('JINX.most=0');
        H.x(
          "P.wp={};P.labGod=true;P.foes=['coward','jinx'];P.x=0;P.y=0;T=330;E=[];BS=[];foeGang()",
        );
        steps(H, 2 / 60);
        const c0 = H.x(`E.filter(e=>${six}.includes(e.k)).length`);
        ok(c0 > 0, '第一波先来');
        H.x("bossIn('xi')");
        steps(H, 2 / 60);
        eq(H.x('P.gang'), null, 'Boss 登场应停掉');
        steps(H, 10);
        eq(H.x(`E.filter(e=>${six}.includes(e.k)).length`), c0, '后面不能再出新波');

        const K = quiet({ seed: 14 });
        K.x("P.wp={};P.labGod=true;P.x=0;P.y=0;T=330;E=[];BS=[];foeGang()");
        K.x('P.winT=0.5; foe1Tick()');
        eq(K.x('P.gang'), null, '收场应停掉');
      },
    ],
  ];
};

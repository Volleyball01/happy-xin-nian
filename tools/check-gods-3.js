// 检查：gods-3.ts 里的神明。h 里是 check.js 的工具函数
module.exports = h => {
  const { ok, eq, quiet, steps } = h;
  return [
    [
      '雷公电母：亮相不暂停，一轮劈 n 道，第一道打最近的，伤害随道具成长且吃龙王加成',
      () => {
        const G = quiet();
        G.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[];FX=[]");
        G.x(
          "add('nian',120,0);for(let i=0;i<7;i++)add('nian',200+i*30,80);E.forEach(e=>{e.hp=e.mhp=1e9;e.sp=0;e.dmg=0})",
        );
        G.x("GOD.leigong.go()");
        eq(G.x("mode"), 'play', '亮相不应暂停游戏');
        ok(G.x("P.gd.leigong && P.gd.leigong.o.cd>0"), '应进入亮相倒计时');
        ok(G.x("P.note && /雷公电母/.test(P.note.s)"), '应有一句 note');
        steps(G, 0.95, 1 / 60);
        eq(G.x("FX.filter(f=>f.k==='zap').length"), G.x('GD.leigong.n'), '一轮应落 n 道雷');
        ok(G.x('E[0].hp < 1e9'), '最近的怪应被打中');
        ok(G.x('E.slice(1).some(e=>e.hp < 1e9)'), '其余雷应随机打到画面里的怪');
        // 同一颗种子下，龙王在场时雷公的伤害应乘 thunder 倍率
        const hit = lw => {
          const H = quiet();
          H.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[];FX=[]");
          if (lw) H.x('GOD.longwang.go()');
          H.x("add('nian',60,0);E[0].hp=E[0].mhp=1e9;E[0].sp=0;E[0].dmg=0;GOD.leigong.go();P.gd.leigong.o.cd=0.01");
          H.reseed(99);
          steps(H, 0.03, 1 / 60);
          return 1e9 - H.x('E[0].hp');
        };
        const a = hit(false),
          b = hit(true);
        ok(Math.abs(b / a - G.x('GD.longwang.thunder')) < 0.03, `龙王在场雷伤倍率 ${(b / a).toFixed(2)}`);
        // 伤害随 T 成长：把时间拨到 110 秒，lvD 翻倍
        const scale = late => {
          const H = quiet();
          H.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[];FX=[]");
          H.x("add('nian',60,0);E[0].hp=E[0].mhp=1e9;E[0].sp=0;E[0].dmg=0;GOD.leigong.go();P.gd.leigong.o.cd=0.01");
          if (late) H.x('T=110');
          H.reseed(99);
          steps(H, 0.03, 1 / 60);
          return 1e9 - H.x('E[0].hp');
        };
        const s0 = scale(false),
          s1 = scale(true);
        ok(s1 / s0 > 1.8 && s1 / s0 < 2.2, `110 秒时雷伤应约翻倍：${(s1 / s0).toFixed(2)}`);
        G.render();
      },
    ],
    [
      '龙王：小怪减速，雷系来源受伤乘倍率，开场探云后下雨并有水圈，收场干净',
      () => {
        const G = quiet();
        G.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[]");
        G.x("add('nian',60,0);E[0].hp=E[0].mhp=1e9;E[0].sp=0;E[0].dmg=0");
        G.x('GOD.longwang.go()');
        eq(G.x('godFoe()'), G.x('GD.longwang.slow'), '小怪速度倍率');
        ok(G.x("P.note && /龙王布雨/.test(P.note.s)"), '应有一句 note');
        // 雷源伤害倍率
        G.x("const e=add('nian',0,0);e.hp=e.mhp=1e9;e.sp=0;e.dmg=0;E.push(e)");
        G.reseed(5);
        const th = G.x("(()=>{const e=E.at(-1),h=e.hp;hurt(e,1000,'thunder',0,0,1);return h-e.hp})()");
        G.reseed(5);
        const it = G.x("(()=>{const e=E.at(-1),h=e.hp;hurt(e,1000,'item',0,0,1);return h-e.hp})()");
        ok(Math.abs(th / it - G.x('GD.longwang.thunder')) < 1e-6, `雷源倍率 ${(th / it).toFixed(2)}`);
        // 开场 1 秒探云，之后才有雨丝和水圈
        steps(G, 0.5);
        ok(!G.x('P.gd.longwang.o.rings.length'), '开场探云时还没开始落水圈');
        steps(G, 1.1);
        ok(G.x('P.gd.longwang.o.rings.length > 0'), '下雨后地上应有小水圈');
        G.render();
        steps(G, G.x('GD.longwang.sec'));
        ok(!G.x("P.gd.longwang"), '时间到应结束');
      },
    ],
    [
      '土地公：钻出来连刨 n 个坑，坑会淡掉，掉的东西会蹦出来，Boss 登场就停',
      () => {
        const G = quiet();
        G.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[];GEM=[]");
        G.x('GOD.tudi.go()');
        ok(G.x("P.note && /土地公/.test(P.note.s)"), '应有一句 note');
        steps(G, 1.2);
        const d1 = G.x('P.gd.tudi.o.dug');
        ok(d1 >= 1, '应已刨出至少一个坑');
        ok(G.x('P.gd.tudi.o.pits.length') >= 1, '地上应有坑');
        // 刨完 n 个坑，收场
        steps(G, G.x('GD.tudi.n * GD.tudi.gap + 1'));
        ok(!G.x('P.gd.tudi'), '演完应结束');
        G.render();
        // 掉出来的东西/小怪数量为 3 的倍数或掉落
        const H = quiet();
        H.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[];GEM=[]");
        H.x('GOD.tudi.go()');
        for (let i = 0; i < 60 * 6; i++) {
          H.x('P.inv=1e9;step(1/60,[0,0])');
          if (H.x('P.gd.tudi && P.gd.tudi.o.dug') >= H.x('GD.tudi.n') && i > 380) break;
        }
        const traps = H.x('E.filter(e=>e.k==="nian").length'),
          coins = H.x("GEM.filter(q=>q.k==='coin').length"),
          pack = H.x("GEM.filter(q=>q.k==='packet').length");
        ok(traps % 3 === 0, `陷阱应一次出 3 只：${traps}`);
        ok(pack <= 1, `红包最多 1 个：${pack}`);
        ok(coins > 0 || traps > 0 || H.x('GEM.length') > 0, '刨坑应有东西或妖怪出来');
        // Boss 登场后不再继续刨
        const B = quiet();
        B.x("P.wp={};P.labGod=true;P.need=1e12;P.x=0;P.y=0;E=[];GEM=[]");
        B.x('GOD.tudi.go()');
        steps(B, 1);
        B.x("bossIn('xi');BS[0].sp=0;BS[0].cd=1e9;BS[0].hp=BS[0].mhp=1e9");
        const dug = B.x('P.gd.tudi.o.dug'),
          left = B.x('P.gd.tudi.o.left');
        steps(B, 2);
        eq(B.x('P.gd.tudi.o.dug'), dug, 'Boss 在场不再刨坑');
        eq(B.x('P.gd.tudi.o.left'), left, '剩余坑数不变');
        B.x('BS=[];E=[];festClear()');
        eq(B.x('Object.keys(P.gd).length'), 0, '收场应清干净');
      },
    ],
    [
      '福禄寿：立刻加钱、加生命上限并回同样多的血、好运叠加，1.6 秒后收场',
      () => {
        const G = quiet();
        G.x("P.wp={};P.labGod=true;P.need=1e12;P.money=0;P.hp=P.mhp-20;P.gk={}");
        const m0 = G.x('P.money'),
          mh0 = G.x('P.mhp'),
          hp0 = G.x('P.hp');
        G.x('GOD.fulushou.go()');
        eq(G.x('P.money'), m0 + G.x('GD.fulushou.money'), '铜钱');
        eq(G.x('P.mhp'), mh0 + G.x('GD.fulushou.hp'), '生命上限');
        eq(G.x('P.hp'), hp0 + G.x('GD.fulushou.hp'), '回血');
        eq(G.x('P.gk.fulushou'), 1, '好运层数');
        ok(Math.abs(G.x('luck()') - (1 + G.x('GD.fulushou.luck'))) < 1e-9, '好运倍率应生效');
        ok(G.x("P.note && /福禄寿/.test(P.note.s)"), '应有一句 note');
        // 再请一次叠加
        G.x('GOD.fulushou.go()');
        eq(G.x('P.money'), m0 + 2 * G.x('GD.fulushou.money'), '铜钱叠加');
        eq(G.x('P.mhp'), mh0 + 2 * G.x('GD.fulushou.hp'), '生命上限叠加');
        eq(G.x('P.gk.fulushou'), 2, '好运层数叠加');
        ok(G.x('P.gd.fulushou.l - P.gd.fulushou.t > 1.5'), '再请一次应重新亮 1.6 秒');
        steps(G, 0.5);
        G.render();
        steps(G, 1.3);
        ok(!G.x('P.gd.fulushou'), '亮相 1.6 秒后应收场');
        eq(G.x('P.gk.fulushou'), 2, '整局好运层数应保留');
      },
    ],
    ['龙王的雨隔几秒回一次血，雨停就不回', () => {
    const G = quiet();
    G.x("P.wp={};P.mhp=1000;P.hp=100;godStart('longwang')");
    steps(G, G.x('GD.longwang.sec') + 2);
    const n = (G.x('P.hp') - 100) / (1000 * G.x('GD.longwang.heal'));
    ok(n >= 5.9 && n <= 7.1, '回血次数 ' + n);
    const hp = G.x('P.hp');
    steps(G, 8);
    eq(G.x('P.hp'), hp, '雨停');
  }],
];
};

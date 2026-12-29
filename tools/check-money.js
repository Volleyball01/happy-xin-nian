module.exports = h => {
  const { ok, eq, create, quiet, steps } = h;
  const takeLux = G => {
    const i = G.x("opts.findIndex(o=>o.n==='豪华年货')");
    ok(i >= 0, '年货摊应有豪华年货');
    G.x(`take(${i})`);
    eq(G.els.title.textContent, '豪华年货', '进入豪华年货面板');
    const first = G.x('opts.length');
    eq(first, 3, '豪华年货从 3 样里选');
    G.x('take(0)');
    eq(G.els.title.textContent, '豪华年货', '选第 1 样后继续选');
    eq(G.x('opts.length'), 2, '第 1 样后剩 2 样');
    G.x('take(0)');
    eq(G.els.title.textContent, '年货摊', '选完 2 样回到年货摊');
  };
  return [
    [
      '年货摊说清楚：剩的铜钱回家换压岁钱，花掉的按八成算；练功房不提',
      () => {
        const G = quiet();
        G.x('P.money=200;shop()');
        const t = G.els.lead.textContent;
        ok(t.includes('压岁钱') && t.includes(Math.round(G.x('MONEY.shopPayback') * 100) + '%'), '写明换压岁钱：' + t);
        const L = quiet();
        L.x('P.lab=true;P.money=200;shop()');
        ok(!L.els.lead.textContent.includes('压岁钱'), '练功房不提');
      },
    ],
    [
      '铜钱：3、6、9 分钟三次年货摊固定，通关后每 3 分钟一次，每日一局排法人人相同',
      () => {
        for (let s = 1; s <= 6; s++) {
          const G = create({ seed: s });
          G.x("M.ch='lion';M.df=0;begin(false)");
          if (G.x('mode') === 'pick') G.x('take(0)');
          eq(G.x('P.bag[2]'), 'market', `种子 ${s} 第 3 分钟年货摊`);
          eq(G.x('P.bag[5]'), 'market', `种子 ${s} 第 6 分钟年货摊`);
          eq(G.x('P.bag[8]'), 'market', `种子 ${s} 第 9 分钟年货摊`);
          eq(G.x('P.bag.slice(0,9).filter(k=>k===\'market\').length'), 3, `种子 ${s} 只有三次年货摊`);
          eq(G.x('P.bag.length'), 12, `种子 ${s} 奇遇袋长度`);
        }
        const A = create({ seed: 1 }),
          B = create({ seed: 999 });
        A.x("begin(true)");
        B.x("begin(true)");
        eq(A.x('P.bag.join()'), B.x('P.bag.join()'), '每日一局排法相同');
        // 三次时间点
        const G = quiet({ seed: 2 });
        G.x('E=[];P.th=99;P.spawn=1e9;P.inv=1e9;OB=[];happenTick=()=>{}');
        for (const [fo, t] of [[2, 155], [5, 335], [8, 540]]) {
          G.x(`P.fo=${fo};T=${t - 0.1};OB=[]`);
          steps(G, 0.2);
          eq(G.x('P.fo'), fo + 1, `第 ${fo + 1} 次奇遇触发`);
          ok(G.x("OB.some(o=>o.k==='market')"), `第 ${t} 秒应是年货摊`);
        }
        // 其余时间点不会随机到年货摊
        G.x('P.fo=0;T=54.9;OB=[]');
        steps(G, 0.2);
        eq(G.x('P.fo'), 1, '第 1 次奇遇触发');
        ok(!G.x("OB.some(o=>o.k==='market')"), '第 1 次不应是年货摊');
        // 通关后每 3 分钟整点出摊，别的奇遇照旧每 55 秒一次
        G.x('P.won=true;P.wonAt=600;P.mkAt=0;P.fo=99;T=719.9;OB=[];P.inv=1e9;happenTick=lotTick=()=>{}');
        steps(G, 0.05);
        ok(!G.x("OB.some(o=>o.k==='market')"), '未到 12 分钟不出摊');
        G.x('T=720');
        steps(G, 0.05);
        ok(G.x("OB.some(o=>o.k==='market')"), '通关后 12 分钟出摊');
        eq(G.x('P.mkAt'), 900, '下一次 15 分钟');
        for (let i = 9; i < 21; i++) {
          G.x(`P.fo=${i};P.mkAt=1e9;OB=[];P.q=[];T=600+(${i}-9+1)*55`);
          steps(G, 0.05);
          eq(G.x('P.fo'), i + 1, '通关后奇遇照旧 55 秒一次');
          ok(!G.x("OB.some(o=>o.k==='market')"), '普通奇遇不混年货摊');
        }
      },
    ],
    [
      '铜钱：豪华年货价格 120/300/480 后每次 +180，开摊限买一次，买不起灰掉不扣钱',
      () => {
        const G = quiet();
        G.x("P.wp={cracker:1};P.money=1000;P.luxN=0;P.shopSpent=0");
        eq(G.x('luxPrice(0)'), 120, '第一次价格');
        eq(G.x('luxPrice(1)'), 300, '第二次价格');
        eq(G.x('luxPrice(2)'), 480, '第三次价格');
        eq(G.x('luxPrice(3)'), 660, '第四次价格');
        eq(G.x('luxPrice(4)'), 840, '第五次价格');
        G.x('shop()');
        const lux = G.x("opts.find(o=>o.n==='豪华年货')");
        ok(lux && lux.cost === 120 && lux.lux, '豪华年货是第 5 格且标价 120');
        ok(G.x("opts[4] && opts[4].n==='豪华年货'"), '豪华年货应在第 5 格');
        const m0 = G.x('P.money');
        takeLux(G);
        eq(G.x('P.money'), m0 - 120, '扣第一次钱');
        eq(G.x('P.shopSpent'), 120, '记入年货摊花销');
        eq(G.x('P.luxN'), 1, '记一次豪华年货');
        ok(!G.x("opts.some(o=>o.n==='豪华年货')"), '同一次开摊不能再买');
        G.x('close()');
        G.x('shop()');
        const l2 = G.x("opts.find(o=>o.n==='豪华年货')");
        ok(l2 && l2.cost === 300, '第二次开摊价格 300');
        takeLux(G);
        eq(G.x('P.money'), m0 - 120 - 300, '扣第二次钱');
        eq(G.x('P.luxN'), 2, '第二次购买');
        G.x('close()');
        G.x('P.money=50;shop()');
        ok(G.x("opts.find(o=>o.n==='豪华年货').cost") === 480, '第三次标价 480');
        ok(G.els.opts.innerHTML.includes('disabled'), '买不起时按钮灰掉');
        ok(G.x("opts.find(o=>o.n==='豪华年货').cost") > G.x('P.money'), '显示价格高于持有');
        const before = G.x('P.money'), n0 = G.x('P.luxN');
        G.x("take(opts.findIndex(o=>o.n==='豪华年货'))");
        eq(G.x('P.money'), before, '买不起不扣钱');
        eq(G.x('P.luxN'), n0, '买不起不记次数');
        ok(G.x("mode==='pick'&&opts.some(o=>o.n==='豪华年货')"), '买不起留在摊上');
        G.x('close()');
        // 普通货和换兵器也算年货摊花销
        G.x('P.money=500;P.shopSpent=0;shop()');
        const o = G.x("opts.find(o=>o.cost>0&&!o.swap)");
        const cost = o.cost;
        G.x(`take(opts.findIndex(o=>o.n===${JSON.stringify(o.n)}))`);
        eq(G.x('P.shopSpent'), cost, '普通货花销也记账');
        G.x('close()');
      },
    ],
    [
      '铜钱：固定给钱的事件随时间涨，说明文字用同一个函数现算，偷钱罚款上限也跟分钟涨',
      () => {
        const G = quiet();
        for (const [t, base, want] of [
          [0, 60, 60],
          [359, 60, 60],
          [360, 60, 60],
          [419, 60, 60],
          [420, 60, 70],
          [600, 60, 100],
          [900, 60, 150],
          [0, 80, 80],
          [360, 80, 80],
          [600, 80, 133],
          [420, 30, 35],
        ]) {
          eq(G.x(`T=${t};eventMoney(${base})`), want, `T=${t} 底价 ${base}`);
        }
        G.x('T=600');
        ok(G.x('GOD.caishen.d').includes('100 铜钱'), '财神说明现算');
        ok(G.x('GOD.fulushou.d').includes('133 铜钱'), '福禄寿说明现算');
        let d = '';
        for (let i = 0; i < 30 && !d; i++) {
          G.x('gamble()');
          d = G.x("(opts.find(o=>o.n==='断食守岁')||{}).d||''");
        }
        ok(d.includes('50 铜钱'), `断食守岁说明现算：${d}`);
        G.x('close();P.money=0;P.pend=0;GOD.caishen.go()');
        eq(G.x('P.money'), 100, '财神实际给 100');
        eq(G.x('P.pend'), 1, '财神还给一次强化');
        G.x('P.money=0;godStart(\'fulushou\')');
        ok(G.x('P.money') === 133, '福禄寿实际给 133');
        // 偷钱、物业罚款上限边界
        G.x('T=0;P.pend=0;P.q=[];P.money=1000;P.wp={};P.hap&&(P.hap.thief=null);side2Force(\'thief\');P.hap.thief.e.x=P.x+10;P.hap.thief.e.y=P.y');
        steps(G, 0.02);
        eq(G.x('P.hap.thief.got'), 15, '开局小毛贼上限 15');
        G.x('T=600;P.pend=0;P.q=[];P.money=1000;P.hap.thief=null;side2Force(\'thief\');P.hap.thief.e.x=P.x+10;P.hap.thief.e.y=P.y');
        steps(G, 0.02);
        eq(G.x('P.hap.thief.got'), 120, '10 分钟小毛贼按分钟×12');
        eq(G.x('T=600;townFineMax()'), 120, '10 分钟物业罚款上限 120');
        eq(G.x('T=120;townFineMax()'), 30, '2 分钟物业罚款上限不低于 30');
        eq(G.x('T=180;townFineMax()'), 36, '3 分钟物业罚款上限 36');
        eq(G.x('T=120;thiefCap()'), 24, '2 分钟偷钱上限 24');
        eq(G.x('T=60;thiefCap()'), 15, '1 分钟偷钱上限不低于 15');
      },
    ],
    [
      '铜钱：结算把年货摊花掉的按八成算压岁钱，被偷不算，多次结算不重复发，结算页只在这局花过时写一行',
      () => {
        const G = quiet();
        G.x('M.money=0;M.ach={};T=0;P.money=100;P.shopSpent=100;P.paid=0;P.bossK=0');
        eq(G.x('pay()'), 180, '100 剩钱 + 100 花掉×0.8');
        G.x('M.money=0;P.money=100;P.shopSpent=100;P.paid=0');
        G.x('pay()');
        const first = G.x('M.money');
        G.x('pay();pay()');
        eq(G.x('M.money'), first, '多次结算不重复发');
        // 被偷/被罚只少手里的钱，不按花销补；先花再被偷
        const H = quiet();
        H.x('M.money=0;M.ach={};T=0;P.money=100;P.shopSpent=0;P.paid=0;P.bossK=0;P.money-=30');
        eq(H.x('pay()'), 70, '被偷的不算花销');
        // 结算页：没花销不写，有花销写大白话
        const N = quiet();
        N.x('M.money=0;M.ach={};T=0;P.money=100;P.shopSpent=0;P.paid=0;over(false)');
        ok(!N.els.info.innerHTML.includes('年货摊花掉'), '没花销不写');
        const Y = quiet();
        Y.x('M.money=0;M.ach={};T=0;P.money=100;P.shopSpent=50;P.paid=0;over(false)');
        ok(Y.els.info.innerHTML.includes('其中 80% 算进压岁钱'), '有花销写一行');
        ok(Y.x('mode') === 'over', '进结算');
        Y.x('settle(false)');
        const after = Y.x('M.money');
        Y.x('settle(false)');
        eq(Y.x('M.money'), after, '结算页后再次结算不重复');
      },
    ],
    [
      '铜钱：练功房买年货不写正式存档，年货摊花销只算本局',
      () => {
        const raw = JSON.stringify({ money: 77, best: { 0: { t: 60, k: 3, w: 0 } } });
        const L = create({ seed: 3, storage: { nian2: raw } });
        L.x('labSetup();labStart();P.money=1000;P.luxN=0;P.shopSpent=0;shop()');
        takeLux(L);
        ok(L.x('P.shopSpent') > 0, '练功房里也记本局花销');
        L.x('close();labToMenu()');
        eq(L.store.nian2, raw, '练功房不写正式存档');
        ok(L.x('M.money') === 77, '正式压岁钱不变');
      },
    ],
  ];
};

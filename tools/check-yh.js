// 检查：年货单（shoplist.ts）
module.exports = h => {
  const { ok, eq, create, quiet } = h;
  const old = (o = {}) => ({ storage: { nian2: JSON.stringify({ own: { lion: 1 }, plays: { d: 0, n: 2 }, ...o }) } });
  const acts = G => G.els.acts.children.map(b => String(b.textContent)).join();
  return [
    [
      '年货单：打完一局才有入口；能套模板、能改、记得住；搭档自动填，格子不会超；坏数据收干净',
      () => {
        const N = create({ seed: 1 });
        N.x('menu()');
        ok(!acts(N).includes('年货单'), '新玩家看不到');
        const G = create({ seed: 1, ...old() });
        G.x('menu()');
        G.click('年货单');
        eq(G.x('yhNow()'), null, '默认不带');
        G.x("yhDo('on','2')");
        eq(G.x('yhNow()'), null, '空单子等于没带');
        for (const k of G.x('Object.keys(BUILDS).join()').split(',')) {
          G.x(`yhDo('build','${k}')`);
          eq(G.x('yhNow().w.join()'), G.x(`BUILDS['${k}'].wp.join()`), k + ' 武器');
          eq(G.x('yhPs(yhNow()).slice().sort().join()'), G.x(`BUILDS['${k}'].ps.slice().sort().join()`), k + ' 宝物');
          ok(!/undefined|NaN|\[object/.test(G.els.menu.innerHTML), '文字完整');
        }
        G.x("yhDo('clear','');for(const k in WP)yhDo('wp',k)");
        eq(G.x('yhNow().w.length'), 4, '最多四件武器');
        G.x("for(const k in PS)yhDo('ps',k)");
        eq(G.x('yhPs(yhNow()).length'), 6, '最多六种宝物');
        eq(G.x('new Set(yhPs(yhNow())).size'), 6, '不重复');
        G.x("yhDo('wp',yhNow().w[0]);yhDo('wp','gong')");
        ok(G.x('yhPs(yhNow()).length') <= 6 && G.x('new Set(yhPs(yhNow())).size===yhPs(yhNow()).length'), '换武器后也对');
        const H = create({ seed: 2, storage: { nian2: G.store.nian2 } });
        eq(H.x('JSON.stringify(M.yh)'), G.x('JSON.stringify(M.yh)'), '下次打开还在');
        eq(G.x('JSON.stringify(svClean(M).yh)'), G.x('JSON.stringify(M.yh)'), '存档备份带得走');
        const bad = G.x("JSON.stringify(yhNorm({on:9,l:[{w:['gong','gong','x','__proto__',3],x:['gourd','fu','toString']},null,5,{},{}]}))");
        eq(bad, '{"on":0,"l":[{"w":["gong"],"x":["fu"]},{"w":[],"x":[]},{"w":[],"x":[]}]}', '脏数据');
        for (const v of ['null', '5', '"a"', '[]']) eq(G.x(`yhNorm(${v})`), undefined, v);
      },
    ],
    [
      '年货单只做记号：带不带，出来的选项和“推荐”都一样；单上的都标出来，进化也认；暂停面板写进度、能换',
      () => {
        const run = (on, r) => {
          const G = quiet({ seed: 30 + r });
          G.x(`M.yh={on:${on},l:[{w:['thunder','firework'],x:['dump']}]};P.wp={thunder:6,firework:${r % 2 ? 6 : 2}};P.ps={fu:1${r % 2 ? ',bowl:1' : ''}};P.lv=12;T=200;P.pend=1;levelUp()`);
          return G;
        };
        let seen = 0;
        for (let r = 0; r < 12; r++) {
          const A = run(0, r),
            B = run(1, r);
          eq(B.x('opts.map(o=>o.n).join()'), A.x('opts.map(o=>o.n).join()'), '选项一样');
          eq(B.x("adviceOf('升级了',opts)"), A.x("adviceOf('升级了',opts)"), '推荐一样');
          ok(!A.els.opts.innerHTML.includes('yhtag'), '没带不标');
          const want = B.x("opts.filter(o=>['thunder','firework','monkey','dump','fu','bowl'].includes(o.k)).length");
          eq((B.els.opts.innerHTML.match(/yhtag/g) || []).length, want, '单上的都标');
          seen += want;
        }
        ok(seen > 5, '真的标到过');
        const G = run(1, 0);
        const html = G.x('pauseBoard()');
        ok(html.includes('年货单') && html.includes('雷符 6 级') && html.includes('饺子 还没有'), '进度');
        G.x("P.ps={shoes:1,wind:1,rope:1,lock:1,gourd:1,clock:1}");
        ok(G.x('yhBoard()').includes('没格子了'), '占满了说一声');
        eq(quiet({ seed: 1 }).x('yhBoard()'), '', '没列过就不显示');
      },
    ],
  ];
};

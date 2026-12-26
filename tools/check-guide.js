// 检查：推荐标记、攻略区、推荐出装
const bot = require('./bot.js');
module.exports = h => {
  const { ok, eq, create, quiet } = h;
  return [
    [
      '推荐标记：和自动高手选的一样；能关掉、记得住；三张都一般时推荐换一批；没有对应打分的面板不标',
      () => {
        for (let r = 0; r < 60; r++) {
          const G = quiet({ seed: 100 + r });
          G.x(`P.wp={thunder:${1 + (r % 6)},firework:${1 + (r % 3)}};P.ps=${r % 2 ? '{bowl:2,fu:1}' : '{}'};P.lv=${2 + r};T=${20 + r * 9};P.hp=P.mhp*${r % 3 ? 1 : 0.4};P.rr=${r % 4 ? 0 : 2};P.pend=1;levelUp()`);
          const i = G.x('adviceOf("升级了",opts)');
          let took = null;
          const Z = { P: G.x('P'), T: G.x('T'), opts: G.x('opts'), take: k => (took = k) };
          const re = G.els.acts.children[0];
          if (re) re.onclick = () => (took = -2);
          bot.choose({ els: { ...G.els, title: { textContent: '升级了' } }, random: () => 0 }, Z);
          eq(i, took, `第 ${r} 组`);
          const html = G.els.opts.innerHTML;
          eq((html.match(/class="tip"/g) || []).length, i >= 0 ? 1 : 0, '只标一个');
          if (i === -2) ok(re.textContent.includes('推荐'), '标在换一批上');
        }
        for (const t of ['请神明', '捡到红纸']) {
          const G = quiet({ seed: 5 });
          for (let n = 0; n < 12; n++) {
            G.x(t === '请神明' ? 'P.hp=P.mhp*.5;gods()' : 'cpAsk()');
            const i = G.x(`adviceOf('${t}',opts)`);
            let took = null;
            const b = G.els.acts.children[0];
            if (b) b.onclick = () => (took = -1);
            bot.choose(G, { P: G.x('P'), T: G.x('T'), opts: G.x('opts'), take: k => (took = k) });
            eq(i, took, t);
            G.x('performance.now();take(0);P.q=[]');
          }
        }
        const G = quiet({ seed: 5 });
        G.x("tipSet('off');P.pend=1;levelUp()");
        ok(!G.els.opts.innerHTML.includes('class="tip"'), '关掉就不标');
        eq(JSON.parse(G.store.nian2).tip, 'off', '记住了');
        const H = create({ seed: 1, storage: { nian2: G.store.nian2 } });
        eq(H.x('tipOn()'), false, '下次打开还是关的');
        ok(H.x('SV_HERE').includes('tip'), '不跟着存档搬家');
        const L = quiet({ seed: 5 });
        L.x('shop()');
        ok(!L.els.opts.innerHTML.includes('class="tip"'), '年货摊不标');
      },
    ],
    [
      '攻略区：三页都能看、能返回，数值不缺；每套出装搭档齐全、格子够，能直接进练功房',
      () => {
        const G = create({ seed: 1 });
        G.x('menu()');
        G.click('攻略');
        for (const t of ['basic', 'pro', 'build']) {
          G.x(`guideDo('tab','${t}')`);
          eq(G.els.title.textContent, '攻略', t);
          ok(!/undefined|NaN|\[object/.test(G.els.menu.innerHTML), t + ' 文字完整');
        }
        ok(G.x('panelBack()'), '能返回');
        for (const [k, b] of Object.entries(G.x('BUILDS'))) {
          eq(b.wp.length, G.x('WP_SLOTS'), k + ' 武器');
          eq(new Set(b.ps).size, G.x('PS_SLOTS'), k + ' 宝物');
          for (const w of b.wp) ok(b.ps.includes(G.x(`WP['${w}'].pair`)), `${k} 缺 ${w} 的搭档`);
          ok(G.x(`buildSyn(BUILDS['${k}'].wp).length`) >= 2, k + ' 至少两个连携');
          const H = create({ seed: 2 });
          H.x(`menu();guideDo('lab','${k}')`);
          eq(H.x('Object.keys(labCfg.wp).join()'), b.wp.slice().sort((x, y) => H.x('Object.keys(WP)').indexOf(x) - H.x('Object.keys(WP)').indexOf(y)).join(), k + ' 带进练功房');
          eq(H.store.nian2, undefined, '不写正式存档');
        }
      },
    ],
  ];
};

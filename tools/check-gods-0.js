// 检查：最早那六位神明的人物和亮相（gods-0-draw.ts）。h 里是 check.js 的工具函数
module.exports = h => {
  const { ok, eq, quiet, steps } = h;
  const six = {
    guanyin: 'g0Guan',
    shengshang: 'g0Zhong',
    zuzong: 'g0Zu',
    mazu: 'g0Ma',
    laotian: 'g0Tian',
    caishen: 'g0Cai',
  };
  return [
    [
      '六位老神明：请到时记下是谁，画得出亮相，到点消失，连着请两位也不报错',
      () => {
        const G = quiet();
        G.x('P.wp={};P.labGod=true;P.need=1e12');
        eq(G.x('G0_KEYS.slice().sort().join()'), Object.keys(six).sort().join(), '应是这六位');
        for (const k of Object.keys(six)) {
          G.x(`GOD.${k}.go();P.pend=0`);
          eq(G.x('P.g0.k'), k, '记下刚请了谁');
          for (const sec of [0.1, 0.7, 0.7]) {
            steps(G, sec);
            G.render();
            eq(G.x('P.g0 && P.g0.k'), k, `${k} 亮相中`);
          }
          steps(G, G.x('G0_SHOW') - 1.4);
          G.render();
          ok(!G.x('P.g0'), `${k} 到点应消失`);
        }
        G.x('GOD.mazu.go();GOD.caishen.go();GOD.fulushou.go();GOD.caishen.go();P.pend=0');
        steps(G, 0.6);
        G.render();
        eq(G.x('P.g0.k'), 'caishen', '后请的盖过先请的');
      },
    ],
    [
      '六位老神明：亮相只是画面，画与不画随机序列和数值都一样',
      () => {
        for (const k of Object.keys(six)) {
          const run = draw => {
            const G = quiet({ seed: 7 });
            G.x(`P.labGod=true;GOD.${k}.go();P.pend=0`);
            for (let i = 0; i < 20; i++) {
              steps(G, 0.1);
              if (draw) G.x('draw();hud()'); // 不走 render，画面里用了随机就会露出来
              else G.x('P.g0=null');
            }
            return [G.x('[T,P.hp,P.mhp,P.money,P.sh,P.rev,pw(),armor(),xpMul(),luck(),E.length].join()'), G.random()];
          };
          const a = run(true),
            b = run(false);
          eq(a[0], b[0], `${k} 数值`);
          eq(a[1], b[1], `${k} 随机序列`);
        }
      },
    ],
    [
      '六位老神明：图鉴里都有人物，印章还在',
      () => {
        const G = quiet();
        for (const [k, s] of Object.entries(six)) {
          const q = `galItems(true).find(o=>o.id==='god.${k}').look`;
          ok(G.x(`${q}.length===2&&${q}[0].s===SP.${s}&&${q}[1].s===SP.${k}`), `${k} 图鉴`);
        }
      },
    ],
  ];
};

// 检查：几个玩法碰到一起时的边角（v4.0.0 上线前审查出来的问题，一条一条防回头）
module.exports = h => {
  const { ok, eq, create, quiet, steps } = h;
  const base = 'P.wp={};P.labGod=true;P.need=1e12;P.lions=[];E=[];GEM=[];';
  return [
    [
      '同一只妖怪只结算一次：红线加连锁打倒穷神，击退、送穷、赏钱都只算一回',
      () => {
        const G = quiet();
        G.x(base + "T=520;P.money=0;P.sk={...(P.sk||{}),chain:3};globalThis.__b=bossIn('poor4');__b.x=P.x+150;__b.y=P.y;__b.cd=1e9;globalThis.__n=add('nian',P.x+190,P.y);__n.hp=__n.mhp=1e6;__n.sp=0");
        const k = G.x('P.kills');
        G.x('die(__b);die(__b)');
        eq(G.x('P.kills') - k, 1, '击退数');
        eq(G.x('P.p4.beat'), 1, '送穷次数');
        eq(G.x('P.money'), 40, '直接赏钱');
        G.x("globalThis.__m=add('nian',P.x+90,P.y);die(__m);die(__m)");
        eq(G.x('P.kills') - k, 2, '小怪也只算一次');
      },
    ],
    [
      '阎王借命到点的同一刻打跑了年兽，算还阳，不判输',
      () => {
        const G = quiet();
        G.x(base + "P.labGod=false;godStart('yanwang');P.hp=1;P.inv=0;ouch(1e6)");
        eq(G.x('yanOn()'), true, '借命中');
        G.x('P.won=true;P.winT=1.4;P.gd.yanwang.t=P.gd.yanwang.l-.001');
        G.x('godStep(1/60)');
        eq(G.x('mode'), 'play', '不判输');
        ok(G.x('P.hp') > 0, '回了血');
        eq(G.x('!!P.gd.yanwang'), false, '借命结束');
      },
    ],
    [
      '穷神的钱：进了他口袋的你捡不到；打跑后没飞回来也算进结算，只算一次；天亮清场也还',
      () => {
        const G = quiet();
        G.x(base + "P.money=0;P.xp=0;GEM.push({k:'coin',v:10,x:P.x,y:P.y,got:true});pickups(1/60)");
        eq(G.x('P.money'), 0, '已经被他拿走的不再给你');
        G.x("T=520;P.money=900;globalThis.__b=bossIn('poor4');__b.x=P.x+400;__b.bag=100;die(__b)");
        G.x('poorSettle()');
        const m = G.x('P.money');
        ok(Math.abs(m - (900 + 40 + 100 * G.x('POOR.back'))) < 0.5, '结算时手里应有退款，实际 ' + m);
        G.x('poorSettle();GEM=GEM.filter(q=>q.p4);GEM.forEach(q=>{delete q.air;q.x=P.x;q.y=P.y});pickups(1/60)');
        ok(Math.abs(G.x('P.money') - m) < 0.5, '不会再领第二遍');
        const A = quiet();
        A.x(base + "T=1700;P.won=true;P.wonAt=600;P.money=500;globalThis.__b=bossIn('poor4');__b.bag=100;endDawn()");
        ok(A.x('P.money') >= 600, '天亮时口袋里的还你');
      },
    ],
    [
      '两只穷神同场：谁撒的欠条，钱进谁的口袋',
      () => {
        const G = quiet();
        G.x(base + "T=520;P.money=100;globalThis.__a=bossIn('poor4');globalThis.__p2=bossIn('poor4');P.dash=0;P.inv=0;poorStick({t:0,by:__p2});globalThis.__r=[__a.bag,__p2.bag]");
        eq(G.x('__r[0]'), 0, '第一只不进账');
        ok(G.x('__r[1]') > 0, '第二只进账 '+G.x('__r.join()'));
      },
    ],
    [
      '练功房：往回跳时间不留愣神和欠条；停止出怪时瞌睡鬼、熊孩子也不来；快速体验不会召出两只',
      () => {
        const G = create({ seed: 3 });
        G.x("tourGo('poor4')");
        G.x('for(let i=0;i<60*9;i++){if(mode!=="play")break;step(1/60,[0,0])}');
        eq(G.x("BS.filter(b=>b.k==='poor4').length"), 1, '只有一只穷神');
        G.x("tourGo('sui')");
        G.x('for(let i=0;i<60*4;i++){if(mode!=="play")break;step(1/60,[0,0])}');
        eq(G.x("BS.filter(b=>b.k==='king').length"), 1, '只有一只祟');
        G.x('setT(500);P.jxDaze=500.1;p4St().stick=502;labJump(0)');
        ok(!(G.x('P.jxDaze||0') > G.x('T')), '愣神清掉');
        eq(G.x('poorSlow()'), 1, '欠条清掉');
        G.x("labJump(400);P.labNoSpawn=true;E=[]");
        G.x('for(let i=0;i<60*50;i++){if(mode!=="play")break;step(1/60,[1,0])}');
        eq(G.x("E.filter(e=>e.k==='nap'||e.k==='brat').length"), 0, '停了就都不来');
      },
    ],
    [
      '土地公：Boss 在场不进三选一，Boss 走了接着刨；连请两次，两次的坑都刨完',
      () => {
        const G = quiet();
        G.x(base + "bossIn('xi');BS[0].sp=0;BS[0].cd=1e9;BS[0].hp=BS[0].mhp=1e9");
        eq(G.x("godCan('tudi')"), false, '有 Boss 不出');
        G.x('GOD.tudi.go();globalThis.__s=P.gd.tudi');
        steps(G, 8);
        eq(G.x('__s.o.dug'), 0, '躲着不刨');
        G.x('BS=[]');
        steps(G, 8);
        eq(G.x('__s.o.dug'), G.x('GD.tudi.n'), '走了接着刨完');
        const H = quiet();
        H.x(base + 'GOD.tudi.go();GOD.tudi.go();globalThis.__s=P.gd.tudi');
        steps(H, 13);
        eq(H.x('__s.o.dug'), H.x('GD.tudi.n*2'), '两份都刨完');
        eq(H.x('!!P.gd.tudi'), false, '刨完收场');
      },
    ],
    [
      '每日一局：赌鬼的点数、土地公的坑、瞌睡鬼睡哪儿，同一天人人一样',
      () => {
        const run = extra => {
          const G = create({ seed: 9 });
          G.x('begin(true)');
          return G.x(`(()=>{for(let i=0;i<${extra};i++)Math.random();const r=[];for(let i=0;i<6;i++)r.push(P.fr.dice(),P.fr.dig());return r.join()+P.fr.nap})()`);
        };
        eq(run(0), run(57), '不受别的随机影响');
        const act = extra => {
          const G = create({ seed: 9 });
          G.x('begin(true)');
          return G.x(
            `(()=>{E=[];const r=[];for(const k of ['jinx','drunk','brat','jiang','coward','dice'])for(let i=0;i<3;i++){for(let j=0;j<${extra};j++)Math.random();const e=add(k,P.x+300,P.y);r.push(k,foeRnd(e),e.jxAt,e.f1ph)}r.push(P.fr.bolt(),P.fr.bolt());return r.join()})()`,
          );
        };
        eq(act(0), act(31), '倒霉鬼、酒鬼、熊孩子、僵尸和雷公劈谁也一样');
        ok(new Set(act(0).split(',').filter(q => q.startsWith('0.'))).size > 15, '每只的随机要各不相同');
      },
    ],
    [
      '出怪排期按时间从小到大；清场后倒霉事的名额要让出来；灯谜面板两处奖励一致',
      () => {
        const G = quiet();
        ok(G.x('THREAT.every((q,i)=>!i||q[0]>=THREAT[i-1][0])'), '排期乱序');
        G.x(base + "globalThis.__j=[0,1,2,3].map(i=>add('jinx',P.x+300+i*30,P.y));for(const e of __j)e.jx={k:'x',t:0};P.jx={busy:[...__j],fall:[]};E=[];step(1/60,[0,0])");
        eq(G.x('P.jx.busy.length'), 0, '名额没让出来');
        G.x('setT(720)');
        const s = G.x("riddleBar('a','b')"),
          [m] = G.x('streakPrize(1).join()').split(',');
        ok(s.includes(`1 连胜：${m} 铜钱`), '奖励表应写 ' + m);
      },
    ],
    [
      '噩梦后半程：过了“夕”慢慢加血加伤害，Boss 只加血；普通、困难和打赢以后都不加',
      () => {
        const at = (df, t, won = false) => {
          const G = quiet();
          G.x(`P.df=DF[${df}];P.won=${won};P.wonAt=600;T=${t};globalThis.__n=add('nian',P.x+300,P.y);globalThis.__s={hp:__n.mhp/grow()/P.df.hp,d:__n.dmg/P.df.dmg/(1+T/60*.16)}`);
          return [G.x('__s.hp'), G.x('__s.d')];
        };
        const near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, `${m}：应为 ${b}，实际 ${a}`),
          G = quiet(),
          l = G.x('DF[2].late'),
          [h0, d0] = at(2, 200);
        ok(l.from > 180, '“夕”那关不能更难');
        near(at(2, 500)[0], h0 * l.hp, '加满后的血');
        near(at(2, 500)[1], d0 * l.dmg, '加满后的伤害');
        for (const [df, won] of [[0, false], [1, false], [2, true]]) near(at(df, 500, won)[0], h0, '不该加');
        G.x("P.df=DF[2];T=510;globalThis.__a=bossIn('poor4').dmg;T=200;globalThis.__q=bossIn('poor4').dmg");
        near(G.x('__a'), G.x('__q'), 'Boss 伤害不变');
      },
    ],
    [
      '剪窗花时：坏骰子和铁花火星收走，人物照常迈步，转身不会一直窄着；剪完《元日》接着亮',
      () => {
        const G = quiet();
        G.x(base + "T=300;P.wp={ironI:6};for(let i=0;i<5;i++){const e=add('nian',P.x+150,P.y+i*9);e.hp=e.mhp=1e9;e.sp=0}");
        for (let i = 0; i < 90; i++) {
          G.x('step(1/60,[0,0])');
          G.render();
        }
        G.x("P.f1Dice=[{x:P.x,y:P.y,good:false,t0:T,pips:1},{x:P.x,y:P.y,good:true,t0:T,pips:5}];P.yr.show={i:0,t:.5,l:2.6};pcStart(false)");
        eq(G.x('P.f1Dice.length'), 1, '只留好骰子');
        eq(G.x('ironDropN()'), 0, '火星收走');
        const t = G.x('T'),
          go = (n, mv) => {
            for (let i = 0; i < n; i++) {
              G.x(`step(1/60,${mv})`);
              G.render();
            }
          };
        for (let i = 0; i < 300 && G.x('pcShow().st') !== 'cut'; i++) go(1, '[0,0]');
        const c = G.x('animT()');
        go(20, '[1,0]');
        go(20, '[-1,0]');
        eq(G.x('T'), t, '游戏时间停着');
        ok(G.x('animT()') - c > 0.6, '动作的钟在走');
        eq(G.x('P.yr.show.t'), 0.5, '《元日》剪完接着亮');
      },
    ],
    [
      '铁花的火星：有上限，省电时更少，灭了会清干净',
      () => {
        const G = quiet();
        G.x(base + "P.wp={ironI:6};P.evo={ironI:1};for(let i=0;i<8;i++){const e=add('nian',P.x+150,P.y+i*9);e.hp=e.mhp=1e9;e.sp=0}");
        let top = 0;
        for (let i = 0; i < 120; i++) {
          G.x('step(1/60,[0,0])');
          G.render();
          top = Math.max(top, G.x('ironDropN()'));
        }
        ok(top > 100 && top <= G.x('IRONP.max'), '火星数 ' + top);
        G.x('P.wp={};P.evo={};B=[]');
        for (let i = 0; i < 90; i++) {
          G.x('step(1/60,[0,0])');
          G.render();
        }
        eq(G.x('ironDropN()'), 0, '灭了还留着');
      },
    ],
  ];
};

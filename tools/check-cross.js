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
      '开剪那一帧后半段打出来的特效、倒下的妖怪不会定在纸上',
      () => {
        const G = quiet();
        G.x(base + "pcStart(false);const n=add('nian',P.x+200,P.y);n.hp=0;n.fl=.09;add('nian',P.x+400,P.y);FX.push({k:'boom',x:P.x,y:P.y,r:200,t:.1,l:.38,c:'#e8762c'});TX.push({t:0,s:'9',x:P.x,y:P.y})");
        steps(G, 0.1);
        eq(G.x('[pcBusy(),FX.length,TX.length,E.length].join()'), 'true,0,0,1', '收干净，活着的还在');
      },
    ],
    [
      '困难和噩梦后半程：过了“夕”妖怪慢慢变强、变多；普通和打赢以后都不加',
      () => {
        const at = (df, t, won = false) => {
          const G = quiet();
          G.x(`P.df=DF[${df}];P.won=${won};P.wonAt=600;T=${t};globalThis.__n=add('nian',P.x+300,P.y);globalThis.__s={hp:__n.mhp/grow()/P.df.hp,d:__n.dmg/P.df.dmg/(1+T/60*.16)}`);
          return [G.x('__s.hp'), G.x('__s.d'), G.x("dfLate('more')"), G.x("dfLate('boss')")];
        };
        const near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, `${m}：应为 ${b}，实际 ${a}`),
          G = quiet();
        for (const df of [1, 2]) {
          const [f, hp, dmg, more, boss] = G.x(`(l=>[l.from,l.hp,l.dmg,l.more,l.boss].join())(DF[${df}].late)`).split(',').map(Number);
          ok(f > 180, '“夕”那关不能更难');
          const [h0, d0] = at(df, 200),
            b = at(df, 500);
          near(b[0], h0 * hp, '加满后的血');
          near(b[1], d0 * dmg, '加满后的伤害');
          near(b[2], more, '数量');
          near(b[3], boss, 'Boss 伤害');
        }
        const [h0] = at(0, 200);
        for (const [df, won] of [[0, false], [1, true], [2, true]]) {
          near(at(df, 500, won)[0], h0, '不该加');
          near(at(df, 500, won)[2], 1, '不该加数量');
        }
        ok(G.x("DF.every((d,i)=>!i||['hp','dmg','sp','coin'].every(k=>d[k]>DF[i-1][k]))"), '一档比一档难');
      },
    ],
    [
      '噩梦的夜里变数：只在噩梦来，到点来一件，不重样；每件都有效、到时间就停；空手来的不掉东西',
      () => {
        const mk = (df = 2, seed = 4) => {
          const G = quiet({ seed });
          G.x(base + `P.df=DF[${df}];P.th=99;P.fo=99;P.spawn=1e9;happenTick=()=>{};E=[]`);
          return G;
        };
        for (const df of [0, 1]) {
          const G = mk(df);
          G.x('T=OMEN.at[0]-.05');
          steps(G, 0.3);
          ok(!G.x('P.om&&P.om.got.length'), '别的难度不来');
        }
        const A = mk();
        A.x('for(const t of OMEN.at){T=t+.01;omenTick()}');
        eq(A.x('P.om.got.length'), A.x('OMEN.at.length'), '到点都来');
        eq(A.x('new Set(P.om.got).size'), A.x('P.om.got.length'), '不重样');
        const J = mk();
        J.x('T=599;omenTick();omenTick();omenTick();omenTick();omenTick();omenTick()');
        eq(J.x('P.om.got.length'), 0, '跳时间错过的不补');
        for (const k of A.x('Object.keys(OMENS).join()').split(',')) {
          const G = mk();
          G.x(`T=300;P.hp=1;P.sh=0;omenGo('${k}')`);
          eq(G.x('P.note.s'), G.x(`OMENS['${k}'].say`), '提示');
          G.render();
          const last = G.x(`!!OMENS['${k}'].last`);
          eq(G.x(`omenOn('${k}')`), last, k + ' 管一阵子');
          if (last) {
            ok(G.x('pauseBoard()').includes(k === 'empty' ? '没有食物掉落' : G.x(`OMENS['${k}'].n`)), k + ' 暂停面板要写');
            G.x('T+=OMEN.sec+.1');
            eq(G.x('[omenSp(),omenHit(),omenCd(),omenMore()].join()'), '1,1,1,1', k + ' 到时间就停');
          }
        }
        const G = mk();
        G.x("omenGo('wind')"); ok(G.x('omenSp()') > 1, '妖风');
        G.x("omenGo('mad')"); ok(G.x('omenHit()') > 1, '撒疯');
        const c = G.x('cdr()');
        G.x("omenGo('damp')"); ok(G.x('cdr()') > c, '受潮');
        G.x("omenGo('calm')"); ok(G.x('omenMore()') < 1, '清静');
        G.x("omenGo('feast')"); eq(G.x('P.hp'), G.x('P.mhp'), '回满');
        G.x("GEM=[];omenGo('gift')"); eq(G.x("GEM.filter(q=>q.k==='packet').length"), G.x('OMEN.gifts'), '红包');
        G.x("GEM=[];E=[];omenGo('elites')"); eq(G.x('E.filter(e=>e.el>2).length'), G.x('OMEN.elites'), '精英');
        G.x('for(const e of [...E])die(e)'); eq(G.x("GEM.filter(q=>q.k==='packet').length"), 0, '空着手来的');
      },
    ],
    [
      '求签：各难度、每日一局和无尽都有，三支有好有坏，每日一局人人一样；噩梦的夜里变数照旧',
      () => {
        const mk = (df = 0, o = {}) => {
          const G = quiet({ seed: 4, ...o });
          G.x(base + `P.df=DF[${df}];happenTick=()=>{};omenTick=()=>{};lotTick=__lotTick;P.lot=null;E=[]`);
          return G;
        };
        for (const df of [0, 1, 2]) {
          const G = mk(df);
          for (const t of G.x('LOT.at.join()').split(',')) {
            G.x(`T=${t}-.05;P.q=[]`);
            steps(G, 0.3);
            eq(G.els.title.textContent, '求签', `难度 ${df} 第 ${t} 秒弹出来`);
            eq(G.x('opts.length'), 3, '三支');
            G.x('close()');
          }
          for (let i = 0; i < 40; i++) {
            const bad = G.x('globalThis.__d=lotDraw();__d.filter(lotBad).length');
            ok(bad >= 1 && bad <= 2, '有好有坏');
            if (df !== 1) eq(bad, df ? 2 : 1, '普通两好一坏，噩梦一好两坏');
            eq(G.x('new Set(__d).size'), 3, '三支不一样');
          }
        }
        const W = mk();
        W.x('P.won=true;P.wonAt=600;T=600+LOT.after[0]+.01;lotTick()');
        eq(W.x('P.q.length'), 1, '无尽也有');
        W.x('lotTick()');
        eq(W.x('P.q.length'), 1, '不连着来');
        W.x('T+=LOT.after[1]+.01;lotTick()');
        eq(W.x('P.q.length'), 2, '隔一阵再来');
        const J = mk();
        J.x('T=599;for(let i=0;i<9;i++)lotTick()');
        eq(J.x('P.q.length'), 0, '跳时间错过的不补');
        // 每日一局：抽哪支、换不换，都不影响后面摆出来的签
        const day = pick => {
          const G = create({ seed: pick ? 3 : 8 });
          G.x('begin(true)');
          const out = [];
          for (let i = 0; i < 4; i++) {
            out.push(G.x('(__d=lotDraw()).join()'));
            G.x(`lotGo(__d[${pick}])`);
          }
          return out.join('|');
        };
        eq(day(0), day(2), '每日一局人人一样');
      },
    ],
    [
      '求签：每支都有效、到时间就停；换一支只能换一次，钱不够不能换；面板能显示',
      () => {
        const keys = quiet().x('Object.keys(LOTS).join()').split(',');
        for (const k of keys)
          for (const df of [0, 2]) {
            const G = quiet();
            G.x(base + `P.df=DF[${df}];T=300;P.hp=1;P.sh=0;lotGo('${k}')`);
            ok(G.x('P.note.s').includes(G.x(`LOTS['${k}'].n`)), '提示');
            G.render();
            const last = G.x(`!!LOTS['${k}'].icon`);
            eq(G.x(`lotOn('${k}')`), last, k + ' 管一阵子');
            if (last) {
              ok(G.x('pauseBoard()').includes(k === 'empty' ? '没有食物掉落' : G.x(`LOTS['${k}'].n`)), k + ' 暂停面板要写');
              if (k !== 'empty') ok(G.x('lotSp()*lotHit()*lotCd()') > 1 || G.x('lotMore()') < 1, k + ' 有效');
              G.x('T+=LOT.sec+.1');
              eq(G.x('[lotSp(),lotHit(),lotCd(),lotMore()].join()'), '1,1,1,1', k + ' 到时间就停');
            }
            if (k === 'elites') eq(G.x('E.filter(e=>e.el>2).length'), G.x(`LOT.elites[${df}]`), '精英');
            if (k === 'gift') eq(G.x("GEM.filter(q=>q.k==='packet').length"), G.x('LOT.gifts'), '红包');
            if (k === 'feast') eq(G.x('P.hp'), G.x('P.mhp'), '回满');
            if (k === 'pend') eq(G.x('P.pend'), G.x('LOT.pend'), '强化');
          }
        const open = money => {
          const G = quiet();
          G.x(base + `T=300;P.money=${money};lotSt().i=1;lotAsk(['damp','gift','feast'])`);
          G.x('performance.now();take(0)');
          return G;
        };
        const A = open(39);
        eq(A.els.acts.children.length, 1, '钱不够不能换');
        const B = open(100);
        eq(B.els.acts.children.length, 2, '能换');
        B.els.acts.children[1].onclick();
        eq(B.x('P.money'), 60, '扣钱');
        eq(B.x('opts.length'), 2, '从剩下两支里挑');
        B.x('performance.now();take(0)');
        eq(B.els.title.textContent, '红包临门', '换到中间那支');
        eq(B.els.acts.children.length, 1, '只能换一次');
        B.els.acts.children[0].onclick();
        eq(B.x('P.lot.all.join()'), 'gift', '只算最后那支');
        eq(B.x('mode'), 'play', '接着玩');
        // 噩梦里两套撞上，取重的，不相乘
        const N = quiet();
        N.x(base + "P.df=DF[2];T=300;omenGo('damp')");
        const c = N.x('cdr()');
        N.x("lotGo('damp')");
        eq(N.x('cdr()'), c, '不叠');
      },
    ],
    [
      '选项有几样，数字键就能按到几：年货摊的第 5 样也行',
      () => {
        const re = /\^\(\?:Digit\|Numpad\)\(\[1-(\d)\]\)\$/.exec(require('fs').readFileSync(process.argv[2] || 'index.html', 'utf8'));
        ok(re && +re[1] >= 8, '数字键只认到 ' + (re && re[1]));
        const G = quiet();
        G.x("globalThis.__k=0;ask('试','',[1,2,3,4,5].map(i=>({n:''+i,k:'packet',d:'',go(){__k=i}})));performance.now();take(8)");
        eq(G.x('__k'), 0, '没有的按了没反应');
        G.x('take(4)');
        eq(G.x('__k'), 5, '第 5 样');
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

// 检查：8:30 的 Boss 穷神，和精英怪从哪些怪里抽。h 里是 check.js 的工具函数
module.exports=h=>{const{ok,eq,create,quiet,steps,water}=h;
const near=(a,b,m,e=1e-6)=>ok(Math.abs(a-b)<=e,`${m}：应为 ${b}，实际 ${a}`);
// 摆好一个打不死、不自己出招的穷神
const poor=(money=500,dx=200)=>{const G=quiet();G.x(`P.wp={};P.labGod=true;P.need=1e12;GEM=[];T=510;P.lions=[];P.money=${money};globalThis.__b=bossIn('poor4');__b.x=P.x+${dx};__b.y=P.y;__b.hp=__b.mhp=1e9;__b.cd=1e9`);return G};
const pend=G=>G.x("GEM.filter(q=>q.p4).reduce((n,q)=>n+(q.v*.055+q.m)*(1+.1*(P.mu.coin||0))*zdMoney(),0)");
return[
['穷神：8:30 登场，有提示、名字、招式表；无尽也会来；图鉴、花车、贺卡、练功房都认得他',()=>{
  const G=quiet();eq(G.x("THREAT.find(q=>q[1]==='poor4')[0]"),510,'时间');ok(!G.x("THREAT.some(q=>q[1]==='mirror')"),'镜妖不再单独带队');ok(G.x("ENDLESS_THREAT.includes('poor4')"),'无尽');
  G.x("threat('poor4')");eq(G.x('BS[0].n'),'穷神','名字');eq(G.x('P.note.s'),G.x('POOR_TXT.in'),'提示');eq(G.x('ENAME.poor4'),'穷神','妖怪名');eq(G.x('M.seen.poor4'),1,'点亮图鉴');G.render();ok(G.els.bn.textContent.includes('口袋里 0 铜钱'),'血条旁写着口袋里多少钱');
  const L=G.x("galItems().find(o=>o.id==='boss.poor4')");ok(L&&L.ok&&L.look.length>=6&&L.look.every(q=>q.s&&q.s.fn),'图鉴姿势');ok(G.x("galTalk(galItems().find(o=>o.id==='boss.poor4')).every(Boolean)"),'来历和民俗');
  ok(G.x("labBosses.some(q=>q[0]==='poor4')"),'练功房');ok(G.x("tourList().some(q=>q.k==='poor4')"),'快速体验');G.x("P.beaten=['poor4','poor4'];lfStart(()=>{})");eq(G.x("P.lf.col.filter(q=>q.k==='poor4').length"),1,'花车');G.render();
  const A=quiet();A.x("P.wp={};P.th=THREAT.findIndex(q=>q[1]==='poor4');P.spawn=1e9;T=509.95;P.labGod=true");steps(A,.2);eq(A.x('BS.map(b=>b.k).join()'),'poor4','按时来');
  const D=G.x('[24000,POOR.hp,110000].join()').split(',').map(Number);ok(D[0]<D[1]&&D[1]<D[2],'血量在祟和年兽之间');
}],
['穷神吸钱：先张口袋再吸；离远不丢钱会收手；打够了打嗝吐出来；翻滚不被拽；地上的铜钱也吸走',()=>{
  const G=poor();G.x('p4Suck(__b)');const x=G.x('P.x');steps(G,.6);eq(G.x('P.money'),500,'预警时不拿钱');near(G.x('P.x'),x,'预警时不拽');
  G.x("GEM.push({k:'coin',v:3,x:__b.x+250,y:__b.y})");steps(G,2.4);ok(G.x('P.money')<500&&G.x('P.x')>x+20,'拿钱、拽人');ok(G.x('__b.xpv')===3&&G.x("GEM.filter(q=>q.k==='coin').length")===0,'地上的铜钱进口袋');G.render();
  near(G.x('__b.bag'),500-G.x('P.money')+3*.055,'口袋和你少的钱对得上');
  const got=G.x('__b.bag');G.x('hurt(__b,__b.mhp*.06,"gong")');steps(G,.05);eq(G.x('__b.st'),'daze','打断');ok(G.x('__b.bag')<got&&pend(G)>1,'吐出一半');G.render();
  const F=poor(500,900);F.x('p4Suck(__b)');steps(F,2.2);eq(F.x('P.money'),500,'离远不丢钱');eq(F.x('__b.st'),'walk','收手');
  const R=poor();R.x('p4Suck(__b)');steps(R,1);const rx=R.x('P.x');for(let i=0;i<20;i++)R.x('P.dash=.2;P.dx=0;P.dy=0;step(1/60,[0,0])');near(R.x('P.x'),rx,'翻滚时拽不动');
}],
['穷神的钱：一共最多拿登场时的四成；没钱也不会变负数；打跑还一倍半，枚数封顶；没捡的自己飞回来',()=>{
  for(const money of[0,.4,7,500]){const G=poor(money);G.x('for(let i=0;i<400;i++){poorTake(__b,9)}');ok(G.x('P.money')>=0,'不为负');near(G.x('__b.took'),money*.4,'封顶 '+money);
    for(const f of["p4Suck(__b)","p4Swing(__b,P.x-__b.x,0,200,false)","p4Iou(__b,true)","__b.legs=2;p4Beg(__b)"]){G.x(f);steps(G,3);G.x('__b.x=P.x+200;__b.y=P.y;__b.cd=1e9;__b.st="walk"')}ok(G.x('P.money')>=0&&Number.isFinite(G.x('P.money')),'出完招还是正数')}
  const G=poor(500);G.x('P.mu={coin:3};poorTake(__b,150)');G.x('GEM=[];__b.hp=1;__b.y=P.y-150;hurt(__b,1e12,"item")');near(pend(G),225,'还一倍半',1e-6);ok(G.x('GEM.filter(q=>q.p4).length')<=G.x('POOR.coins'),'枚数封顶');eq(G.x('P.note.s'),G.x('POOR_TXT.out'),'提示');ok(G.x("GEM.some(q=>q.k==='scratch')"),'Boss 掉落照旧');eq(G.x('P.beaten.join()'),'poor4','记一笔');
  for(let i=0;i<9;i++){steps(G,.5);G.render()}eq(G.x('GEM.filter(q=>q.p4).length'),0,'都飞回来了');ok(G.x('P.money')>=500-150+225,'钱到手');eq(G.x('P.p4.bye.length+P.p4.pops.length'),0,'收场干净');
  const B=poor(1e5);B.x('poorTake(__b,4e4);hurt(__b,1e12,"item");hurt(__b,1e12,"item");__b.hp=0');ok(B.x('GEM.filter(q=>q.p4).length')<=B.x('POOR.coins'),'钱再多也封顶');ok(B.x("briefItems('quit').length")>0,'简报不出错');
}],
['穷神抡口袋、撒欠条、讨钱：都有预警，躲得开；欠条只粘脚漏一枚，能被挡掉；半血先耍赖再追着讨',()=>{
  const S=(dx,rage)=>{const G=poor(500,dx);G.x(`P.labGod=false;P.hp=P.mhp=1000;P.inv=0;__b.dmg=0;p4Swing(__b,P.x-__b.x,P.y-__b.y,${dx},${rage})`);return G};
  for(const[dx,rage]of[[120,false],[330,true]]){const G=S(dx,rage);const n=G.x('HZ.length');ok(dx<190?n===1:n===4,'范围圈');steps(G,.7);eq(G.x('P.hp'),1000,'预警时不伤人');steps(G,.9);ok(G.x('P.hp')<1000,'砸到要疼');G.render();eq(G.x('HZ.length'),0,'收干净')}
  const W=S(120,false);for(let i=0;i<90;i++)W.x('step(1/60,[-1,0])');eq(W.x('P.hp'),1000,'抡一圈来得及走出去');
  const I=poor(500,200);I.x('P.labGod=false;P.hp=P.mhp=1000;P.inv=0;__b.dmg=0;p4Iou(__b,false)');eq(I.x('EB.filter(q=>q.iou).length'),I.x('POOR.iou.n[0]'),'一片欠条');const v=I.x('speed()');for(let i=0;i<20;i++){steps(I,.05);I.render()}
  I.x('EB[0].x=P.x;EB[0].y=P.y');steps(I,.03);ok(I.x('speed()')<v*.7,'走不快');eq(I.x('P.hp'),1000,'不扣血');near(I.x('P.money'),499,'漏一枚');I.x('EB=[]');I.render();steps(I,2);eq(I.x('speed()'),v,'一会儿就好');
  I.x('p4Iou(__b,false);P.dash=1;poorStick(EB[0]);P.dash=0');ok(I.x('EB[0].t<90'),'翻滚穿得过去');I.x("P.lan=[[EB[1].x,EB[1].y]];bullets(1/60)");ok(I.x('EB.filter(q=>q.iou).length')<I.x('POOR.iou.n[0]'),'灯笼能烧掉');
  const B=poor(500,300);B.x('__b.hp=__b.mhp*.4');steps(B,.1);eq(B.x('__b.st'),'flop','坐地上耍赖');B.render();steps(B,1.6);eq(B.x('__b.st'),'begaim','看准了');eq(B.x('P.money'),500,'预警时不拿');const seen=new Set();for(let i=0;i<360;i++){B.x('step(1/60,[0,0])');seen.add(B.x('__b.st'));if(i%20===0)B.render()}
  ok(seen.has('beg')&&seen.has('tired'),'跑几趟，喘口气');ok(B.x('P.money')<500&&B.x('P.money')>=300,'碰到就拿一点');
}],
['穷神出招不用对局随机数，每日一局人人一样；自己打一场，每招都用到，不会卡住',()=>{
  const seq=seed=>{const G=create({seed});G.x("begin(false);if(mode==='pick')take(0);P.th=99;P.fo=99;P.spawn=1e9;P.wp={};P.labGod=true;P.need=1e12;P.bossN=3;T=510;P.money=300;globalThis.__n=0;happenTick=()=>{};pcTick=()=>{};rivalTick=()=>{};globalThis.__b=bossIn('poor4');rn={ev:()=>{__n++;return .5},en:()=>{__n++;return .5},up:()=>.5}");const o=[];let last='';
    for(let i=0;i<60*60;i++){G.x("P.q=[];P.pend=0;if(mode==='play')step(1/60,[0,0])");if(i===1800)G.x('__b.hp=__b.mhp*.45');const s=G.x('__b.st');if(s!==last){o.push(s);last=s}if(i%240===0)G.render()}eq(G.x('__n'),0,'不占随机数');return o};
  const a=seq(3),b=seq(8);for(const k of['suck','whirl','iou','flop','beg'])ok(a.includes(k),'用到 '+k);eq(a.filter(s=>s!=='walk').slice(0,8).join(),b.filter(s=>s!=='walk').slice(0,8).join(),'出招一样');
}],
['年兽来了穷神还没走：扔下口袋跑掉，原数还你，不出错；水乡和小区里能走到玩家跟前，吸钱时站在岸上',()=>{
  const G=poor(500);G.x("poorTake(__b,120);T=600;threat('boss')");eq(G.x('P.money'),500,'钱还了');eq(G.x('BS.map(b=>b.k).join()'),'boss','只剩年兽');for(let i=0;i<8;i++){steps(G,.5);G.render()}
  const T=()=>{const A=create({seed:4});A.x("labSetup();labCfg=labNormCfg({map:'town'});labStart();P.wp={};P.noLv=true;P.labNoSpawn=true;P.th=99;P.fo=99;P.pend=0;P.q=[];happenTick=()=>{};pcTick=()=>{};rivalTick=()=>{}");return A};
  for(const M of[water(),T()]){M.x("P.labGod=true;P.money=300;[P.x,P.y]=mapPut(40,120);bossIn('poor4');globalThis.__b=BS[0];__b.hp=__b.mhp=1e12");let bad=0,moves=0,last='';
    for(let i=0;i<60*45;i++){M.x('step(1/60,[0,0])');const s=M.x('__b.st');if(s!==last){last=s;if(s==='open'){moves++;if(M.x('mapSd(__b.x,__b.y+__b.r*.9)<-1&&!(__b.wait>=4)'))bad++}}if(i%300===0)M.render()}
    ok(moves>1,'一直在出招 '+moves);ok(M.x('Math.hypot(__b.x-P.x,__b.y-P.y)')<700,'没走丢');ok(M.x('mapSd(P.x,P.y+30)>-30'),'玩家没被拽进水里')}
}],
['精英：老三样、这局抽中的四种小鬼、7:30 以后的镜妖都抽得到，一轮里不重复；想跑的跑不快，行为和掉落都在',()=>{
  const G=quiet();G.x("P.foes=['coward','miser','gao','jiang'];T=300");const a=[];for(let i=0;i<7;i++)a.push(G.x('eliteKind()'));eq([...a].sort().join(),['stone','nian','ghost','coward','miser','gao','jiang'].sort().join(),'一轮七种');ok(!a.includes('jing'),'镜妖不提前来');
  G.x('P.elGot=[];T=450');const b=[];for(let i=0;i<8;i++)b.push(G.x('eliteKind()'));ok(b.includes('jing')&&new Set(b).size===8,'7:30 以后有镜妖');eq(G.x("P.elGot=['stone','nian','ghost',...P.foes];E=[];threat('elite');E.filter(e=>e.k==='jing'&&e.el===15).length"),1,'镜妖带队');
  for(const k of G.x('Object.keys(FOES)')){const Q=quiet();Q.x(`P.wp={};P.labGod=true;P.need=1e12;P.lions=[];T=460;P.elGot=['stone','nian','ghost','jing'];P.foes=['${k}'];threat('elite');globalThis.__e=E.find(e=>e.el>2);__e.x=P.x+230;__e.y=P.y+20`);eq(Q.x('__e.k+__e.el+__e.z'),k+'152',k+' 当精英');
    let far=0;for(let i=0;i<300;i++){Q.x('step(1/60,[0,0])');if(i%30===0)Q.render();far=Math.max(far,Q.x('Math.hypot(__e.x-P.x,__e.y-P.y)'))}ok(far<900,k+' 没跑丢');Q.x('GEM=[];hurt(__e,1e12,"cracker")');ok(Q.x("GEM.some(q=>q.k==='packet')"),k+' 掉红包');steps(Q,1.5);Q.render()}
  for(const k of['coward','miser']){const Q=quiet();Q.x(`P.wp={};P.labGod=true;P.lions=[];T=460;globalThis.__e=add('${k}',P.x+150,P.y,{el:15,z:2});__e.hp=__e.mhp*.2;__e.f1st='flee'`);let v=0;for(let i=0;i<60;i++){const x=Q.x('__e.x'),y=Q.x('__e.y');Q.x('P.vx=160;P.vy=0;step(1/60,[1,0])');v=Math.max(v,Math.hypot(Q.x('__e.x')-x,Q.x('__e.y')-y)*60)}ok(v<130&&v>30,k+' 追得上 '+v)}
}],
]};

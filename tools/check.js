// 行为检查：node tools/check.js index.html
// 逐条打印 通过/失败，有失败时退出码为 1。只看行为，不匹配源码字符串。
const {loader,view,mover,choose}=require('./harness.js');
const create=loader(process.argv[2]||'index.html');

const ok=(c,msg)=>{if(!c)throw Error(msg)};
const eq=(a,b,msg)=>ok(a===b,`${msg}：应为 ${b}，实际 ${a}`);

// 开一局并选好起手武器
function start({ch='lion',df=0,seed=1,storage}={}){
  const G=create({seed,storage});
  G.x(`M.ch='${ch}';M.df=${df};begin(false)`);
  if(G.x('mode')==='pick')G.x('take(0)');
  eq(G.x('mode'),'play','开局后状态');
  return G;
}
// 开一局，并关掉自然出怪、事件和升级，方便摆场景
function quiet(o){const G=start(o);G.x('E=[];P.spawn=1e9;P.th=99;P.fo=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[]');return G}
const steps=(G,sec,dt=1/60)=>{for(let i=0;i<Math.ceil(sec/dt);i++)G.x(`step(${dt},[0,0])`)};
// 反复摆摊直到货物里有指定的几样（货物是随机抽的）
function openPanel(G,fn,names){for(let i=0;i<300;i++){G.x(`${fn}()`);if(names.every(n=>G.x('opts').some(o=>o.n===n)))return}throw Error(`一直刷不出 ${names.join('、')}`)}
// 点当前面板里叫这个名字（或指定下标）的选项
function takeOpt(G,which){const i=typeof which==='number'?which:G.x('opts').findIndex(o=>o.n===which);ok(i>=0&&G.x('opts')[i],`面板里没有选项 ${which}`);G.x(`take(${i})`)}

const tests=[
['年兽被打败后 1.4 秒内受伤不判输，最后胜利结算并解锁成就',()=>{
  const G=quiet();G.x("P.wp={};bossIn('boss');P.inv=0;hurt(BS[0],1e12,'item')");
  eq(G.x('P.won'),true,'年兽应已被打败');G.x('P.hp=1');
  for(let i=0;i<150&&G.x('mode')!=='over';i++){ // 持续贴脸塞子弹和小年兽；不改无敌时间
    if(G.x('mode')==='pick'){G.x('take(0)');continue}
    G.x("EB.push({x:P.x,y:P.y,vx:0,vy:0,r:20,d:1e6,t:0});{const e=add('nian',P.x,P.y);e.dmg=1e6}");
    G.x('step(1/60,[0,0])')}
  eq(G.x('mode'),'over','应进入结算');
  ok(G.x('M.ach.win'),`没有解锁 win 成就（结算标题「${G.els.title.textContent}」）`);
  eq(G.x('M.best[0]&&M.best[0].w'),1,'通关次数');
}],
['夕或石狮王还活着时年兽登场，BS 里只剩年兽',()=>{
  for(const old of[['xi'],['king'],['xi','king']]){
    const G=quiet();for(const k of old)G.x(`bossIn('${k}')`);G.x("threat('boss')");
    eq(G.x("BS.map(b=>b.k).join()"),'boss',`场上原有 ${old.join('+')} 时的 BS`);
    ok(G.x('E.includes(BS[0])'),'年兽应在场上')}
}],
['换兵器点「不换了」不扣钱、商品还在；换成了才扣钱',()=>{
  const G=quiet();G.x('P.wp={cracker:2};P.money=1000');openPanel(G,'shop',['换兵器']);
  const cost=G.x("opts.find(o=>o.n==='换兵器').cost");
  takeOpt(G,'换兵器');G.click('不换了');
  eq(G.x('P.money'),1000,'取消后的铜钱');
  ok(G.x("mode==='pick'&&opts.some(o=>o.n==='换兵器')"),'取消后摊位上应还有换兵器');
  takeOpt(G,'换兵器');takeOpt(G,0);
  const canCancel=()=>G.els.acts.children.some(b=>b.textContent.includes('不换了')),inShop=()=>G.x("opts.some(o=>o.n==='换兵器')");
  if(canCancel()){ // 第二页的「不换了」可以退回第一页，也可以直接回摊位
    G.click('不换了');if(!inShop()&&canCancel())G.click('不换了');
    eq(G.x('P.money'),1000,'第二页取消后的铜钱');ok(inShop(),'第二页取消后商品应还在');takeOpt(G,'换兵器');takeOpt(G,0)}
  takeOpt(G,0);
  eq(G.x('P.money'),1000-cost,'换成后的铜钱');
  ok(!G.x('P.wp.cracker')&&G.x('Object.keys(P.wp).length')===1,'武器应已换掉');
}],
['先换走武器再磨兵器，等级没有 NaN、非整数或超过 6',()=>{
  for(const lv of[2,5])for(let seed=1;seed<=4;seed++){
    const G=quiet({seed});G.x(`P.wp={cracker:${lv}};P.money=1000`);openPanel(G,'shop',['换兵器','磨兵器']);
    takeOpt(G,'换兵器');takeOpt(G,0);takeOpt(G,0);
    const i=G.x("opts.findIndex(o=>o.n==='磨兵器')");if(i>=0){G.x('opts').forEach(o=>o.d);takeOpt(G,i)}
    for(const [k,v] of Object.entries(G.x('P.wp')))ok(Number.isInteger(v)&&v>=1&&v<=6,`${k} 的等级变成了 ${v}`)}
}],
['翻滚中再按一次：有次数时自动接第二次，没次数时不会',()=>{
  let G=quiet();G.x('P.wp={};P.sk.roll2=1;P.chg=2;dash()');steps(G,.1);ok(G.x('P.dash>0'),'此时应仍在翻滚');G.x('dash()');steps(G,.3);
  eq(G.x('P.rolls'),2,'有次数时的翻滚次数');
  G=quiet();G.x('P.wp={};P.chg=1;dash()');steps(G,.1);G.x('dash()');steps(G,2.5);
  eq(G.x('P.rolls'),1,'没次数时的翻滚次数（含冷却恢复之后）');
}],
['暂停里重新开始、回主菜单：压岁钱到账且不重复，击退成就结算，不算通关',()=>{
  for(const btn of['重新开始','回主菜单']){
    const G=quiet();G.x('P.money=100;P.kills=10000;T=120;M.money=0;pause()');
    const b=G.click(btn);
    const want=110+100; // (铜钱 100 + 时间 120/12)×普通系数 1，再加成就奖励 100
    eq(G.x('M.money'),want,`点「${btn}」后的压岁钱`);
    ok(G.x('M.ach.kill'),`点「${btn}」后没有解锁 kill 成就`);
    b.onclick({target:b});eq(G.x('M.money'),want,`「${btn}」回调再触发一次后的压岁钱`);
    ok(!G.x('M.ach.win'),'不应解锁 win 成就');eq(G.x('(M.best[0]&&M.best[0].w)||0'),0,'通关次数')}
  // 通关结算过一次，继续无尽再退出，只补发新增部分
  for(const btn of['重新开始','回主菜单']){
    const G=quiet();G.x('M.money=0;P.money=100;T=600;P.won=true;P.wonAt=600;over(true)');
    const first=G.x('M.money');G.click('无尽');G.x('P.money+=50;pause()');G.click(btn);
    eq(G.x('M.money')-first,50,`通关后继续、再点「${btn}」补发的压岁钱`);eq(G.x('M.best[0].w'),1,'通关次数')}
}],
['二连翻 0 级和 1 级的说明不同',()=>{
  const G=quiet();const a=G.x("P.sk.roll2=0;kOpt('roll2').d"),b=G.x("P.sk.roll2=1;kOpt('roll2').d");
  ok(a!==b,`两级说明都是「${a}」`);
}],
['引妖入院生成 52 只小年兽，猜错灯谜仍是一圈 22 只',()=>{
  // 记录出现过的小年兽，兼容分批刷出
  const count=G=>{const ids=new Set,add=()=>{for(const e of G.x('E'))if(e.k==='nian')ids.add(e.id)};add();G.x('P.wp={};P.pend=0;P.q=[];P.inv=1e9');for(let i=0;i<180;i++){G.flush();G.x('P.pend=0;P.q=[];step(1/60,[0,0])');add()}return ids.size};
  let G=quiet();openPanel(G,'gamble',['引妖入院']);takeOpt(G,'引妖入院');eq(count(G),52,'引妖入院的小年兽数');
  G=quiet();G.x('riddle()');const lead=G.els.lead.textContent,ans=G.x('RID').find(r=>r[0]===lead)[1];
  takeOpt(G,G.x('opts').findIndex(o=>o.n!==ans));eq(count(G),22,'猜错灯谜的小年兽数');
}],
['铁花在 60 帧和 144 帧下飞行距离相差小于 5%',()=>{
  const dist=dt=>{const G=quiet();G.x('P.wp={ironI:1};P.cd={};P.cd.ironI=0;P.dx=1;P.dy=0;B=[];grid.clear()');G.reseed(9);G.x(`weapons(${dt},P)`);
    const bs=G.x('B.slice()'),x0=G.x('P.x');ok(bs.length,'没有打出铁花');
    for(let i=0;i<600&&G.x('B.length');i++)G.x(`bullets(${dt})`);
    return bs.reduce((s,b)=>s+Math.abs(b.x-x0),0)/bs.length};
  const a=dist(1/60),b=dist(1/144);
  ok(Math.abs(a-b)/Math.max(a,b)<.05,`60 帧 ${a.toFixed(0)}，144 帧 ${b.toFixed(0)}`);
}],
['P.fast 使 Boss 走得更快',()=>{
  const walk=fast=>{const G=quiet();if(fast)G.x(`P.fast=${fast}`);G.x("bossIn('xi');BS[0].x=P.x+600;BS[0].y=P.y;BS[0].cd=1e9;grid.clear()");
    for(let i=0;i<60;i++)G.x('enemies(1/60)');return P0(G)};
  const P0=G=>G.x('P.x+600-BS[0].x');
  const a=walk(0),b=walk(1.5);ok(b>a*1.05,`不加速走 ${a.toFixed(0)}，加速走 ${b.toFixed(0)}`);
}],
['高跷艺人不被 ring() 的小年兽咬到，但会被精英伤到',()=>{
  const G=quiet({ch:'stilts'});G.x('P.wp={};E=[];ring();E=[E[0]];E[0].x=P.x;E[0].y=P.y;P.inv=0;grid.clear()');
  const hp=G.x('P.hp');G.x('enemies(1/60)');eq(G.x('P.hp'),hp,'碰到 ring 小年兽后的生命');
  G.x("E=[];add('nian',P.x,P.y,{el:6,z:2});P.inv=0;enemies(1/60)");ok(G.x('P.hp')<hp,'碰到精英应掉血');
}],
['从暂停恢复后无敌时间不少于 0.6 秒',()=>{
  for(const how of['按键','按钮']){const G=quiet();G.x('P.inv=0;pause()');if(how==='按键')G.x('pause()');else G.click('继续');
    eq(G.x('mode'),'play',how+'恢复后的状态');ok(G.x('P.inv')>=.6,`${how}恢复后 P.inv=${G.x('P.inv')}`)}
}],
['地上有 14 个道具时残血仍能掉饺子，其他道具不再增加',()=>{
  const G=quiet();G.x("P.wp={};T=100;GEM=[];for(let i=0;i<14;i++)GEM.push({k:'candy',x:P.x+2000+i*30,y:P.y});P.nofood=0");
  const kill=()=>G.x("die(add('nian',P.x+900,P.y))"),n=()=>G.x("GEM.filter(q=>q.k==='dumpling').length"),other=()=>G.x("GEM.filter(q=>q.k!=='coin'&&q.k!=='dumpling').length");
  G.x('P.hp=P.mhp*.2;P.nf=0;P.ni=P.nm=1e9');kill();eq(n(),1,'残血击退后地上的饺子数');
  for(let i=0;i<30;i++){G.x('P.hp=P.mhp;P.nf=0;P.ni=P.nm=1e9');kill();G.x('P.nf=1e9;P.ni=0');kill();G.x('P.ni=1e9;P.nm=0');kill()}
  eq(other(),14,'其他道具数');
}],
['全新存档打开主菜单后图鉴为空',()=>{
  const G=create({seed:1});G.x('menu()');eq(G.x('Object.keys(M.seen).join()'),'','M.seen');
}],
['满血回血不飘 +30，差 10 血时显示 +10',()=>{
  const G=quiet();const tx=()=>G.x('TX.map(t=>t.s)');
  G.x('P.hp=P.mhp;TX=[];heal(30)');ok(!tx().some(s=>/^\+[1-9]/.test(s)),`满血时飘出了 ${tx()}`);
  G.x('P.hp=P.mhp-10;TX=[];heal(30)');ok(tx().includes('+10'),`差 10 血时飘出的是 ${tx()}`);eq(G.x('P.hp===P.mhp'),true,'回满');
}],
['旧存档加载后数值保留，保存后仍能读回',()=>{
  const old={money:1234,up:{hp:2,atk:1},own:{lion:1,dragon:1},wp:{ironI:1},ach:{win:1},best:{0:{t:600,k:999,w:2}},day:{d:20250101,s:777}};
  const same=(M,when)=>{for(const k in old)eq(JSON.stringify(M[k]),JSON.stringify(old[k]),`${when}的 ${k}`)};
  const G=create({seed:1,storage:{nian2:JSON.stringify(old)}});same(G.x('M'),'加载后');
  G.x('save()');same(JSON.parse(G.store.nian2),'保存后');
  const H=create({seed:1,storage:G.store});same(H.x('M'),'重新加载后');
  H.x('begin(false)');H.x('take(0)');for(let i=0;i<40;i++)H.x('step(1/40,[0,0])');
}],
['四个角色乘三个难度各跑 60 秒，不抛错、无 NaN',()=>{
  for(const ch of['lion','dragon','stilts','smith'])for(let df=0;df<3;df++){
    const tag=`${ch} 难度 ${df}`;
    try{
      const G=create({seed:100+df}),Z=view(G),bot=mover(Z,'good');Z.M.ch=ch;Z.M.df=df;Z.begin(false);
      let n=0,mv=[0,0];
      while(Z.T<60){
        ok(++n<8000,'游戏时间停住了');ok(Z.mode!=='over','提前结束');
        if(Z.mode==='pick'){choose(G,Z,'good');continue}
        if(n%5===0)mv=bot();
        Z.step(1/40,mv);Z.P.hp=Math.max(Z.P.hp,Z.P.mhp*.5);
        if(n%80===0)G.render();
        const P=Z.P,v=[Z.T,P.x,P.y,P.hp,P.mhp,P.xp,P.lv,P.money,P.kills,P.ult,...Object.values(P.wp)];
        for(const e of Z.E)v.push(e.x,e.y,e.hp);
        ok(v.every(Number.isFinite),`第 ${Z.T.toFixed(1)} 秒出现 NaN 或无穷大`)}
    }catch(e){throw Error(`${tag}：${e.message}`)}}
}],
];

let failed=0;
tests.forEach(([name,fn],i)=>{
  try{fn();console.log(`通过 ${i+1}. ${name}`)}
  catch(e){failed++;console.log(`失败 ${i+1}. ${name}\n       ${e.message}`)}});
console.log(`\n共 ${tests.length} 项，通过 ${tests.length-failed}，失败 ${failed}`);
process.exitCode=failed?1:0;

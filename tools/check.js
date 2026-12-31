// 行为检查：node tools/check.js index.html
// 逐条打印 通过/失败，有失败时退出码为 1。只看行为，不匹配源码字符串。
const fs=require('fs'),path=require('path');
const {loader,view,mover,choose}=require('./harness.js');
const createRaw=loader(process.argv[2]||'index.html');
// 通关后的元宵大巡游默认绕过去，免得每条结算检查都先逛 23 秒；巡游自己的检查用 createRaw
const create=o=>{const G=createRaw(o);G.x('lfOffer=after=>after()');return G};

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
function quiet(o){const G=start(o);G.x('E=[];P.spawn=1e9;P.th=99;P.fo=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];globalThis.__lotTick=lotTick;lotTick=()=>{}');return G}
// 面板刚弹出的 250 毫秒内点不动，harness 的时钟每次读都走 1 秒，直接选第一个
const takeOpt2=G=>G.x('take(0)');
const steps=(G,sec,dt=1/60)=>{for(let i=0;i<Math.ceil(sec/dt);i++)G.x(`step(${dt},[0,0])`)};
// 反复摆摊直到货物里有指定的几样（货物是随机抽的）
function openPanel(G,fn,names){for(let i=0;i<300;i++){G.x(`${fn}()`);if(names.every(n=>G.x('opts').some(o=>o.n===n)))return}throw Error(`一直刷不出 ${names.join('、')}`)}
// 点当前面板里叫这个名字（或指定下标）的选项
function takeOpt(G,which){const i=typeof which==='number'?which:G.x('opts').findIndex(o=>o.n===which);ok(i>=0&&G.x('opts')[i],`面板里没有选项 ${which}`);G.x(`take(${i})`)}

const G0=()=>create({seed:1});
// 生肖：开一局带上某个生肖和强化级数
const ZK=['tiger','monkey','dragon','pig','sheep'];
const zoo=(k,lv)=>{const G=quiet();G.x(`P.wp={};P.lv=1;P.labGod=true;T=200;zdSet('${k}',${lv})`);return G};

// 江南水乡：练功房配置进去，关掉出怪、事件和升级，手上没武器
const water=(seed=1)=>{const G=create({seed});G.x("labSetup();labCfg=labNormCfg({map:'water'});labStart();P.wp={};P.noLv=true;P.labNoSpawn=true;P.th=99;P.fo=99;P.endN=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];happenTick=()=>{};pcTick=()=>{};rivalTick=()=>{}");return G};

const tests=[
['主菜单显示的版本号和 package.json 一致',()=>{
  const G=create({seed:1}),v=require('../package.json').version;G.x('menu()');
  ok(G.els.menu.innerHTML.includes(`>v${v}<`),`主菜单应显示 v${v}，改完版本号要重新构建`);
}],
['年兽被打败后 1.4 秒内受伤不判输，最后胜利结算并解锁成就',()=>{
  const G=quiet();G.x("P.wp={};bossIn('boss');P.inv=0;hurt(BS[0],1e12,'item')");
  eq(G.x('P.won'),true,'年兽应已被打败');G.x('P.hp=1');
  for(let i=0;i<900&&G.x('mode')!=='over';i++){ // 持续贴脸塞子弹和小年兽；不改无敌时间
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
['暂停里重新开始、结算本局：压岁钱到账且不重复，击退成就结算，不算通关',()=>{
  for(const btn of['重新开始','结算本局']){
    const G=quiet();G.x('P.money=100;P.kills=10000;T=120;M.money=0;pause()');
    const b=G.click(btn);
    const want=110+100; // (铜钱 100 + 时间 120/12)×普通系数 1，再加成就奖励 100
    eq(G.x('M.money'),want,`点「${btn}」后的压岁钱`);
    ok(G.x('M.ach.kill'),`点「${btn}」后没有解锁 kill 成就`);
    b.onclick({target:b});eq(G.x('M.money'),want,`「${btn}」回调再触发一次后的压岁钱`);
    ok(!G.x('M.ach.win'),'不应解锁 win 成就');eq(G.x('(M.best[0]&&M.best[0].w)||0'),0,'通关次数')}
  // 通关结算过一次，继续无尽再退出，只补发新增部分
  for(const btn of['重新开始','见好就收']){
    const G=quiet();G.x('M.money=0;P.money=100;T=600;P.won=true;P.wonAt=600;over(true)');
    const first=G.x('M.money');G.click('接着守岁');G.x('P.money+=50;pause()');G.click(btn);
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
['无尽返场在 15/20/25 分钟，提前 5 秒预告，噩梦返场年兽真身',()=>{
  const setup=(t,{wonAt=600,df=0,seed=1}={})=>{
    const G=create({seed});G.x(`M.ch='lion';M.df=${df};begin(false)`);if(G.x('mode')==='pick')G.x('take(0)');
    G.x(`E=[];P.spawn=1e9;P.th=99;P.fo=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];P.wp={};P.won=true;P.wonAt=${wonAt};P.inv=1e9;T=${t}`);
    return G};
  const ks=G=>G.x('BS.map(b=>b.k).sort().join()');
  let G=setup(894.9);steps(G,.2);ok(/返场/.test(G.x('P.note&&P.note.s')||''),'返场前 5 秒应出现横幅预告');
  G=setup(899.9);steps(G,.2);eq(ks(G),'boss','15:00 返场阵容');
  G=setup(1199.9);steps(G,.2);eq(ks(G),'boss,xi','20:00 返场阵容');
  G=setup(1499.9);steps(G,.2);eq(ks(G),'boss,king,xi','25:00 返场阵容');
  G=setup(899.9,{df:2});steps(G,.2);eq(ks(G),'boss2','噩梦 15:00 返场年兽真身');
  G=setup(1199.9,{df:2});steps(G,.2);eq(ks(G),'boss2,xi','噩梦 20:00 返场阵容');
  G=setup(1199.9,{wonAt:1000});steps(G,.2);eq(ks(G),'boss,xi','通关晚于 15:00 时只出 20:00 的返场，不补 15:00');
  G=setup(900.9,{wonAt:1000});steps(G,.2);eq(ks(G),'','通关晚于 15:00 后 15:00 不返场');
}],
['返场不清掉已有敌人和 Boss，打败返场年兽给红包、100 铜钱和 2 级，不重复通关',()=>{
  const G=quiet();G.x(`M.money=0;M.best={0:{t:600,k:0,w:1}};E=[];P.wp={};P.won=true;P.wonAt=600;P.inv=1e9;P.th=99;P.fo=99;P.spawn=1e9;
    add('nian',P.x+100,P.y);bossIn('xi');P.money=0;P.pend=0;GEM=[];T=899.9`);
  steps(G,.2);
  ok(G.x("BS.some(b=>b.k==='boss'&&b.ret)"),'返场年兽应标明返场');
  ok(G.x("BS.some(b=>b.k==='xi')"),'返场不应清掉已有的夕');
  const old=G.x("E.filter(e=>!e.boss&&e.k==='nian').length");ok(old>=1,'返场不应清掉已有的小怪');
  G.x("P.money=0;P.pend=0;GEM=[];hurt(BS.find(b=>b.ret),1e12,'item')");
  eq(G.x('P.pend'),2,'返场年兽给 2 级');
  eq(G.x("GEM.filter(q=>q.k==='packet').length"),1,'返场年兽掉 1 个红包');
  eq(G.x('P.money'),100,'返场年兽给 100 铜钱');
  eq(G.x('P.retK'),1,'返场年兽击败数');
  ok(!G.x('P.winT'),'不应再次触发通关结算');
  eq(G.x('mode'),'play','打败返场年兽后继续游戏');
  eq(G.x('M.best[0].w'),1,'通关次数不变');
  ok(G.x("BS.some(b=>b.k==='xi')"),'打败返场年兽不影响同场的夕');
}],
['通关后 Boss 血量和伤害按公式随时间变强，首次通关前不变',()=>{
  const G=quiet();G.x("T=1200;P.won=false;bossIn('boss')");
  const a=G.x('({hp:BS[0].hp,dmg:BS[0].dmg,g:grow()})');
  ok(Math.abs(a.hp-110000*G.x('P.df.hp'))<1e-6,'首次通关前 Boss 血量不应变化');
  const H=quiet();H.x("T=1200;P.won=true;P.wonAt=600;bossIn('boss',true)");
  const b=H.x('({hp:BS[0].hp,dmg:BS[0].dmg,g:grow()})');
  ok(Math.abs(b.hp/a.hp-b.g/30.4)<1e-9,`20 分钟 Boss 血量倍率 ${b.hp/a.hp}，应为 ${b.g/30.4}`);
  ok(Math.abs(b.dmg/a.dmg-(1+20*.16)/2.6)<1e-9,`20 分钟 Boss 伤害倍率 ${b.dmg/a.dmg}`);
  const X=quiet();X.x("T=900;P.won=true;P.wonAt=600;bossIn('xi',true)");
  const c=X.x('({hp:BS[0].hp,dmg:BS[0].dmg,g:grow()})');
  ok(Math.abs(c.hp/(4500*X.x('P.df.hp'))-c.g/30.4)<1e-9,'无尽里的夕血量也应按 grow 比例增长');
  ok(Math.abs(c.dmg/(15*X.x('P.df.dmg'))-(1+15*.16)/2.6)<1e-9,'无尽里的夕伤害也应按公式增长');
}],
['30 分钟天亮清场、解锁 dawn 成就、通关次数不变且只触发一次',()=>{
  const G=quiet();G.x(`M.money=0;M.best={0:{t:700,k:50,w:1}};P.won=true;P.wonAt=600;P.money=0;P.paid=0;P.inv=1e9;T=1799.9;
    add('nian',P.x+100,P.y);bossIn('xi')`);
  steps(G,3.6);
  eq(G.x('mode'),'over','天亮后应进入结算面板');eq(G.els.title.textContent,'天亮了','天亮标题');
  ok(G.els.lead.textContent.length>0,'天亮应有一句短文案');
  eq(G.x('M.ach.dawn'),1,'应解锁 dawn 成就');
  eq(G.x('M.best[0].w'),1,'天亮不能增加通关次数');
  ok(G.x('M.best[0].t')>=1800,'最好成绩时间应更新到天亮');
  eq(G.x('E.length'),0,'天亮了妖怪应消失');eq(G.x('BS.length'),0,'天亮后不应再有 Boss');
  eq(G.x('M.money'),250,'天亮压岁钱：结算 150 加成就 100');
  const acts=G.els.acts.children.map(b=>b.textContent).join();
  ok(acts.includes('继续死斗')&&acts.includes('见好就收'),`天亮面板按钮：${acts}`);
  ok(/坚持时间/.test(G.els.info.innerHTML)&&/击退/.test(G.els.info.innerHTML)&&/压岁钱/.test(G.els.info.innerHTML),'天亮统计应与结算相同');
  steps(G,.2);
  eq(G.x('M.money'),250,'再次推进不应重复结算');eq(G.x('M.ach.dawn'),1,'成就不重复给');eq(G.x('M.best[0].w'),1,'通关次数仍不变');
  const D=quiet();D.x("P.daily=true;P.won=true;P.wonAt=600;M.money=0;M.ach={};P.money=0;P.paid=0;P.inv=1e9;T=1799.9");steps(D,3.6);
  ok(!D.x('M.ach.dawn'),'每日局不给 dawn 成就');eq(D.x('M.money'),150,'每日局天亮只结算压岁钱');
}],
['死斗里敌人和 Boss 连续变强，已有复活清零、妈祖请不到，年兽每 3 分钟返场',()=>{
  const G=quiet();G.x('P.won=true;P.wonAt=600;P.rev=2;P.inv=1e9;T=1799.9');steps(G,3.6);G.click('继续死斗');
  eq(G.x('mode'),'play','继续死斗应回到游戏');ok(G.x('P.dm>0'),'应记录死斗开始时间');eq(G.x('P.rev'),0,'进入死斗应清零复活次数');
  G.x('GOD.mazu.go()');eq(G.x('P.rev'),0,'死斗里妈祖不应再加复活');
  for(let i=0;i<8;i++){G.x('gods()');ok(!G.x("opts.map(o=>o.k).includes('mazu')"),'死斗神明三选一里不应有妈祖');G.x('close()')}
  G.x("T=P.dm+60;E=[];BS=[];P.wp={};add('nian',1000,1000)");
  const e=G.x('({hp:E[0].hp,mhp:E[0].mhp,dmg:E[0].dmg})');
  ok(Math.abs(e.hp-G.x('12*grow()*P.df.hp*1.6'))<1e-5,`死斗 1 分钟新怪血量 ${e.hp}`);
  ok(Math.abs(e.mhp-e.hp)<1e-6,'新怪 mhp 应同步变强');
  ok(Math.abs(e.dmg-G.x('6*(1+T/60*0.16)*P.df.dmg*1.5'))<1e-5,`死斗 1 分钟新怪伤害 ${e.dmg}`);
  const ratio=G.x("T=P.dm;E=[];BS=[];add('nian',1000,1000);const h0=E[0].hp,d0=E[0].dmg;endlessTick(60,bossIn);[E[0].hp/h0,E[0].dmg/d0]");
  ok(Math.abs(ratio[0]-1.6)<1e-9&&Math.abs(ratio[1]-1.5)<1e-9,'已有的怪应连续每分钟乘 1.6 血和 1.5 伤害');
  G.x('T=P.dm+179.9;E=[];BS=[];P.inv=1e9;P.th=99;P.fo=99;P.spawn=1e9');steps(G,.2);
  ok(G.x("BS.some(b=>b.k==='boss'&&b.ret)"),'死斗 3 分钟应返场年兽');
}],
['死斗翻滚无敌线性缩短，5 分钟后护盾失效，10 分钟后金身失效，倒下复活无效',()=>{
  const G=quiet();G.x('P.won=true;P.wonAt=600;P.inv=1e9;T=1799.9');steps(G,3.6);G.click('继续死斗');
  for(const [sec,want] of[[0,.5],[300,.25],[600,0]]){
    G.x(`T=P.dm+${sec};P.inv=0;P.dash=0;P.chg=1;P.sk={};dash()`);
    ok(Math.abs(G.x('P.inv')-want)<1e-9,`死斗 ${sec/60} 分钟翻滚无敌 ${G.x('P.inv')}，应为 ${want}`);
    eq(G.x('P.dash'),.22,'翻滚动作本身的 0.22 秒应保留')}
  G.x('P.inv=0;P.dash=.22;P.sh=0;P.bf={};P.hp=100;P.mhp=100;ouch(10)');eq(G.x('P.hp'),100,'翻滚动作本身仍应无敌');
  G.x('T=P.dm+299;P.sh=3;P.hp=100;P.mhp=100;P.inv=0;P.dash=0;P.bf={};ouch(10)');eq(G.x('P.sh'),2,'死斗 5 分钟前护盾仍能挡');eq(G.x('P.hp'),100,'护盾挡住不掉血');
  G.x('T=P.dm+301;P.sh=3;P.hp=100;P.mhp=100;P.inv=0;P.dash=0;P.bf={};ouch(10)');eq(G.x('P.sh'),3,'死斗 5 分钟后护盾不再消耗');ok(G.x('P.hp')<100,'死斗 5 分钟后护盾不再能挡');
  G.x('T=P.dm+599;P.sh=0;P.hp=100;P.mhp=100;P.inv=0;P.dash=0;P.bf={gold:5};ouch(10)');eq(G.x('P.hp'),100,'死斗 10 分钟前金身仍有效');
  G.x('T=P.dm+601;P.sh=0;P.hp=100;P.mhp=100;P.inv=0;P.dash=0;P.bf={gold:5};ouch(10)');ok(G.x('P.hp')<100,'死斗 10 分钟后金身失效');
  G.x('T=P.dm+125;P.inv=0;P.dash=0;P.bf={};P.sh=0;P.rev=2;P.hp=1;ouch(1e9)');
  eq(G.x('mode'),'over','死斗里复活无效，应倒下');ok(G.els.lead.textContent.includes('2:05'),`倒下文案应显示死斗时长：${G.els.lead.textContent}`);
  ok(/死斗/.test(G.els.title.textContent+G.els.lead.textContent),'死斗结算标题或文案应提到死斗');
  ok(!/离年兽现身还有/.test(G.els.lead.textContent),'死斗结算不应说离年兽现身还有');
}],
['见好就收先结算到账且不重复，普通阶段暂停是结算本局',()=>{
  const G=quiet();G.x('M.money=0;P.money=100;P.kills=0;T=120;P.won=true;P.wonAt=100;M.best={0:{t:120,k:0,w:1}}');
  G.x('pause()');
  const acts=G.els.acts.children.map(b=>b.textContent);
  ok(acts.includes('见好就收')&&!acts.includes('回主菜单'),`无尽暂停按钮：${acts}`);
  const b=G.click('见好就收');
  eq(G.els.title.textContent,'见好就收','见好就收面板标题');eq(G.x('M.money'),110,'见好就收结算到账');eq(G.x('M.best[0].w'),1,'见好就收不加通关次数');
  const out=G.els.acts.children.map(x=>x.textContent);eq(out.join(),'再来一局,看合影,回主菜单','见好就收面板按钮');
  b.onclick({target:b});eq(G.x('M.money'),110,'再次触发见好就收不重复到账');
  const N=quiet();N.x('pause()');const na=N.els.acts.children.map(x=>x.textContent);
  eq(na.join(),'继续,重新开始,结算本局','普通暂停按钮');N.click('结算本局');eq(N.els.title.textContent,'本局结算','先弹战绩');ok(N.els.info.innerHTML.includes('坚持时间'),'有统计');N.click('回主菜单');eq(N.x('mode'),'menu','再回主菜单');
  const D=quiet();D.x('P.won=true;P.wonAt=600;P.inv=1e9;T=1799.9');steps(D,3.6);D.click('继续死斗');D.x('pause()');
  ok(D.els.acts.children.some(x=>x.textContent.includes('见好就收')),'死斗暂停也应有见好就收');
}],
['每日局能走完通关、无尽、天亮、死斗、倒下全流程且不报错',()=>{
  const G=create({seed:5});G.x('begin(true)');if(G.x('mode')==='pick')G.x('take(0)');
  G.x("E=[];P.spawn=1e9;P.th=99;P.fo=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];P.wp={};P.inv=1e9;bossIn('boss');hurt(BS[0],1e12,'item')");
  for(let i=0;i<900&&G.x('mode')!=='over';i++)G.x('step(1/60,[0,0])');
  eq(G.x('mode'),'over','每日局通关后应到结算');ok(G.els.title.textContent.includes('过年好'),'每日局通关标题');
  G.click('接着守岁');eq(G.x('mode'),'play','每日局应能接着守岁');
  G.x('P.inv=1e9;P.th=99;P.fo=99;P.spawn=1e9;T=1799.9');steps(G,3.6);
  eq(G.els.title.textContent,'天亮了','每日局也应到天亮');ok(!G.x('M.ach.dawn'),'每日局不给 dawn 成就');
  G.click('继续死斗');eq(G.x('mode'),'play','每日局应能继续死斗');
  G.x('T=P.dm+60;P.inv=0;P.dash=0;P.bf={};P.sh=0;P.hp=1;ouch(1e9)');
  eq(G.x('mode'),'over','每日局死斗应能正常倒下');ok(!/离年兽现身还有/.test(G.els.lead.textContent),'每日局死斗结算文案');
}],
['多个 Boss 同时在时血条优先显示年兽，死斗时 HUD 显示死斗',()=>{
  const G=quiet();G.x("bossIn('king');bossIn('boss',true);bossIn('xi',true);hud()");
  eq(G.els.bn.textContent,'年兽','Boss 血条优先显示年兽');
  G.x('T=1800;P.dm=1800;hud()');ok(G.els.time.textContent.includes('死斗'),`死斗 HUD 时间：${G.els.time.textContent}`);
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
['暂停面板：全空和全满配置都能打开，打开前后状态不变',()=>{
  const G=quiet();G.x('P.wp={};pause()');let h=G.els.menu.innerHTML;
  for(const t of['现在没有','还没有武器','还没有宝物','还没有学到'])ok(h.includes(t),`开局面板缺少「${t}」`);
  G.x('pause()');
  G.x("for(const k in BUFF)P.bf[k]=3;for(const k in SK)P.sk[k]=1;for(const k in UP)P.up[k]=1;for(const k in PS)P.ps[k]=2;for(const k in WP){P.wp[k]=3;P.dmg[k]=100}for(const k in SRC)P.dmg[k]=50");
  G.x("P.sh=2;P.rev=1;P.rage=1.69;P.fast=1.2544;GOD.laotian.go();use('crowd');edict();P.wx={k:'snow',t:12};P.nofood=T+40");
  const before=G.x('JSON.stringify([P.ps,P.bf,P.wp,P.hp,P.mhp,P.rage])');G.x('pause()');h=G.els.menu.innerHTML;
  eq(G.x('JSON.stringify([P.ps,P.bf,P.wp,P.hp,P.mhp,P.rage])'),before,'打开面板后的状态');
  for(const t of['分身 35 秒','街坊 6 人 10 秒','官兵 8 人 40 秒','下雪 12 秒','断食守岁 40 秒','护盾 2 层','妈祖渡海 1 次','伤害 ×1.69','妖怪加速 25%','天女散花','龙身'])ok(h.includes(t),`面板缺少「${t}」`);
  ok(!/undefined|NaN/.test(h),'面板里出现了 undefined 或 NaN');
}],
['暂停面板：武器进化状态和换下武器的伤害',()=>{
  const G=quiet();const show=()=>{G.x('pause()');const h=G.els.menu.innerHTML;G.x('pause()');return h};
  G.x("P.wp={cracker:6,gong:2};P.ps={clock:1};P.evo={}");let h=show();
  ok(h.includes('下次升级可进化成「满堂红」'),'满级有搭档');ok(h.includes('进化还缺「葫芦」和 4 级'),'缺搭档');
  G.x("P.ps={fu:1,shoes:1,dump:1,bowl:1,lock:1,wind:1};P.evo={cracker:1};P.dmg={thunder:300,cracker:100}");h=show();
  ok(h.includes('宝物已满，这局配不到「葫芦」'),'宝物已满');ok(h.includes('已进化'),'已进化');ok(h.includes('雷符（已换下）'),'换下武器的伤害');
}],
['暂停面板的宝物累计数值和游戏算式一致',()=>{
  const G=quiet({ch:'smith'});G.x("P.ps={lock:3,gourd:2,dump:2,wind:2}");G.x('pause()');const h=G.els.menu.innerHTML;
  for(const t of['受伤 -17%','范围 +18%','生命 +40','回血 0.6/秒','翻滚冷却 -16%','大招 +16%'])ok(h.includes(t),`面板缺少「${t}」`);
}],
['选项标明持续时间；新宝物提示剩余格子和最后一格缺的搭档',()=>{
  const G=quiet();G.x('P.wp={cracker:2,gong:1};P.ps={}');
  eq(G.x("pOpt('fu').slot"),'宝物格还剩 6 格','空宝物格提示');
  G.x('P.ps={fu:1,shoes:1,dump:1,bowl:1,lock:1}');
  eq(G.x("pOpt('wind').slot"),'最后一格，「爆竹」还缺「沙漏」，「铜锣」还缺「葫芦」','最后一格提示');
  eq(G.x("pOpt('clock').slot"),'宝物格还剩 1 格','拿的正是搭档时');eq(G.x("pOpt('fu').slot"),'','升级已有宝物');
  for(const f of["wOpt('cracker')","pOpt('fu')","kOpt('ram')","uOpt('atk')"])eq(G.x(f).dur,'整局',f);
  G.x('gods()');for(const o of G.x('opts'))ok(o.dur,`神明「${o.n}」没有时长标签`);
  G.x('gamble()');for(const o of G.x('opts'))ok(o.dur,`赌局「${o.n}」没有时长标签`);
  openPanel(G,'shop',['签筒']);for(const o of G.x('opts'))ok(o.dur,`货物「${o.n}」没有时长标签`);
  ok(G.els.opts.innerHTML.includes('class="dur"'),'选项卡上没有时长标签');
}],
['以命相搏扣掉的生命上限显示在暂停面板',()=>{
  const G=quiet();G.x('P.wp={cracker:1}');openPanel(G,'gamble',['以命相搏']);takeOpt(G,'以命相搏');G.x('pause()');
  ok(G.els.menu.innerHTML.includes('生命上限扣了 35'),'没有显示扣掉的生命上限');
}],
['练功一圈：改配置、召唤打死 Boss、成就条件、死亡、回主菜单，存档逐字节不变且 M 恢复',()=>{
  const raw=JSON.stringify({money:88,up:{hp:2},own:{lion:1,dragon:1},wp:{ironI:1},ach:{kill:1},seen:{nian:1},god:{},best:{0:{t:123,k:45,w:0}},rid:3,day:{d:20260101,s:10},ch:'dragon',df:1,mute:false});
  const G=create({seed:5,storage:{nian2:raw}});
  const m0=JSON.stringify(G.x('M'));
  G.x('labSetup()');
  G.x("labDo('ch','stilts');labDo('df','2');labDo('time','6')");
  for(let i=0;i<6;i++)G.x("labDo('wp','thunder',1)");
  G.x("labDo('evo','thunder',true)");
  for(let i=0;i<5;i++)G.x("labDo('ps','dump',1)");
  for(let i=0;i<3;i++)G.x("labDo('up','hp',1)");
  G.x("labDo('sk','roll2',1)");
  G.x('labStart()');
  eq(G.x('P.ch'),'stilts','练功房角色');eq(G.x('P.df.n'),'噩梦','练功房难度');
  eq(G.x('P.mhp'),80+5*20+3*15,'开局生命上限');
  eq(G.x('maxChg()'),2,'二连翻 1 级翻滚上限');eq(G.x('P.chg'),2,'二连翻 1 级起始翻滚次数');
  G.x('labOpen()');
  G.x("labDo('act','money')");
  ok(G.els.menu.innerHTML.includes('铜钱 +100'),'控制台动作应有反馈');
  eq(G.x('P.money'),100,'加 100 铜钱');
  G.x("labDo('boss','boss')");
  eq(G.x("BS.map(b=>b.k).join()"),'boss','召唤年兽');
  G.x("BS[0].hp=1;hurt(BS[0],1e6,'item')");
  ok(G.x('mode')!=='over'&&!G.x('P.winT')&&!G.x('P.won'),'练功房打死年兽不应通关或结算');
  G.x("M.money=0;M.ach={};const labM0=JSON.stringify(M);ach('win');if(JSON.stringify(M)!==labM0)throw Error('ach 改了存档')");
  G.x("mode='play';P.labGod=false;P.inv=0;P.dash=0;P.sh=0;P.rev=0;P.hp=1;ouch(1e9)");
  eq(G.x('mode'),'over','练功房死亡应进结算');
  ok(G.els.lead.textContent.includes('练功房不计成绩'),'结算应写练功房不计成绩');
  ok(!G.els.info.innerHTML.includes('压岁钱'),'练功房结算不显示压岁钱');
  G.click('回主菜单');
  eq(G.store.nian2,raw,'localStorage 的 nian2 应逐字节不变');
  eq(JSON.stringify(G.x('M')),m0,'回主菜单后 M 应与进练功房前一致');
  ok(!G.x('P.lab'),'离开后不再是练功房');
}],
['练功房升降级：生命上限和翻滚次数正确增减，没有负数或 NaN',()=>{
  const G=create({seed:11});
  G.x('labStart()');
  eq(G.x('Object.keys(P.wp).length'),0,'武器为空也能开始');
  eq(G.x('mode'),'play','开始练功后状态');
  G.x("labOpen('config')");
  G.x("labSetPs('dump',5);labSetUp('hp',20);labSetSk('roll2',2)");
  eq(G.x('P.mhp'),100+100+300,'升满后的生命上限');
  eq(G.x('maxChg()'),3,'升满后的翻滚上限');
  eq(G.x('P.chg'),3,'升满后的翻滚次数');
  G.x("labSetSk('roll2',0);labSetPs('dump',2);labSetUp('hp',4)");
  eq(G.x('P.mhp'),100+40+60,'降级后的生命上限');
  eq(G.x('maxChg()'),1,'降级后的翻滚上限');
  ok(G.x('P.chg>=0&&P.chg<=maxChg()'),'降级后翻滚次数应在合法范围');
  ok(G.x('P.hp>=0&&P.hp<=P.mhp'),'降级后生命应在合法范围');
  ok(G.x('Number.isFinite(P.mhp+P.hp+P.chg+P.dcd)'),'降级后出现 NaN');
  G.x("labSetUp('small',3);labSetUp('big',2)");
  eq(G.x('P.up.small'),undefined,'选发福后缩骨功应清掉');
  eq(G.x('P.up.big'),2,'发福等级');
}],
['练功房跳到 20 分钟：按已通关无尽处理，跳过已过去的事件，不一次涌出',()=>{
  const G=create({seed:2});
  G.x("labSetup();labDo('timemin',20);labStart()");
  eq(G.x('T'),1200,'开始时间');
  eq(G.x('P.won'),true,'20 分钟应是已通关状态');
  eq(G.x('P.wonAt'),600,'P.wonAt');
  ok(G.x('P.th')>=G.x('THREAT.length')&&G.x('P.fo')>=G.x('FORT.length'),'定时事件应已全部跳过');
  ok(G.x('P.wonAt+(P.th-THREAT.length+1)*32>=T'),'下一个威胁不应早于当前时间');
  ok(G.x('P.wonAt+(P.fo-FORT.length+1)*55>=T'),'下一个奇遇不应早于当前时间');
  const th=G.x('P.th'),fo=G.x('P.fo');
  G.x('P.pend=0;P.q=[];OB=[]');
  for(let i=0;i<60;i++)G.x('step(1/60,[0,0])');
  eq(G.x('P.th'),th,'1 秒内不应补触发旧威胁');
  eq(G.x('P.fo'),fo,'1 秒内不应补触发旧奇遇');
  eq(G.x('OB.length'),0,'不应一次摆出大量奇遇');
  ok(G.x('Number.isFinite(P.x+P.y+P.hp+P.mhp+T)'),'跳时间后出现 NaN');
}],
['练功房开关：无敌、停止出怪、慢速、大招无冷却',()=>{
  const G=create({seed:4});
  G.x('labStart();labOpen()');
  const hp=G.x('P.hp');
  G.x("labDo('toggle','invincible');P.inv=0;P.dash=0;P.bf={};mode='play';ouch(1e9)");
  eq(G.x('P.hp'),hp,'无敌时不应掉血');
  G.x("mode='pause';labDo('toggle','nospawn');E=[];OB=[];P.spawn=0;P.th=0;P.fo=0;T=54;P.pend=0;P.q=[];mode='play'");
  for(let i=0;i<120;i++)G.x('step(1/60,[0,0])');
  eq(G.x('E.length'),0,'停止出怪后不应刷怪');
  eq(G.x('P.th'),0,'停止出怪后威胁事件应停');
  eq(G.x('P.fo'),0,'停止出怪后奇遇事件应停');
  eq(G.x('OB.length'),0,'停止出怪后不应摆出奇遇');
  G.x('P.labSlow=true;P.pend=0;P.q=[];T=0;mode="play";step(1/60,[0,0])');
  ok(Math.abs(G.x('T')-1/120)<1e-9,'慢速应让时间按 0.5 倍推进');
  G.x('P.labUlt=true;P.ult=0;mode="play";ult();ult()');
  ok(G.x('P.ult')>=100,'大招无冷却时应能连续放大招');
}],
['练功房预设和配置记忆：一键满配跑 60 秒无 NaN，配置存 nian2lab',()=>{
  let H=create({seed:9,storage:{}});
  H.x("labSetup();labDo('ch','smith');labDo('df','2');labDo('time','3');labDo('wp','thunder',1);labDo('preset','drum')");
  eq(H.x('labCfg.wp.thunder'),6,'毕业配置雷符');
  eq(H.x('labCfg.wp.gong'),6,'毕业配置铜锣');
  eq(H.x('labCfg.wp.cracker'),6,'毕业配置爆竹');
  eq(H.x('labCfg.wp.scissors'),6,'毕业配置剪刀');
  eq(H.x('labCfg.evo.thunder'),1,'雷符应进化');
  eq(H.x('labCfg.evo.gong'),1,'铜锣应进化');
  eq(H.x('labCfg.evo.cracker'),1,'爆竹应进化');
  eq(H.x('labCfg.evo.scissors'),1,'剪刀也进化');
  eq(H.x('labCfg.ps.fu'),5,'毕业配置福字');
  eq(H.x('labCfg.ps.shoes'),5,'毕业配置剪刀的搭档');
  eq(H.store.nian2,undefined,'配置页不应写 nian2');
  const saved=H.store.nian2lab;
  ok(saved,'应写入单独的 nian2lab');
  const H2=create({seed:9,storage:H.store});
  H2.x('labSetup()');
  eq(H2.x('labCfg.ch'),'smith','记住角色');
  eq(H2.x('labCfg.df'),2,'记住难度');
  eq(H2.x('labCfg.startMin'),3,'记住开始时间');
  eq(H2.x('labCfg.wp.thunder'),6,'记住武器等级');

  const G=create({seed:7});
  G.x("labSetup();labDo('preset','max');labStart()");
  eq(G.x('Object.keys(P.wp).length'),9,'满配应有 9 件武器');
  eq(G.x('Object.keys(P.evo).length'),9,'满配武器全进化');
  eq(G.x('Object.keys(P.ps).length'),9,'满配应有 9 种宝物');
  eq(G.x('Object.keys(P.sk).length'),G.x('Object.keys(SK).length'),'身手全满');
  ok(G.x("Object.keys(PS).every(k=>P.ps[k]===5)"),'宝物应满级');
  let n=0;
  while(G.x('T')<60&&n++<20000){
    if(G.x('mode')==='pick'){G.x('take(0)');continue}
    ok(G.x('mode')==='play','满配练功不应提前结束');
    G.x('step(1/40,[0,0])');
    ok(G.x('Number.isFinite(P.x+P.y+P.hp+P.mhp+P.xp+P.lv+P.money+P.kills+P.ult+P.chg+P.dcd)&&E.every(e=>Number.isFinite(e.x+e.y+e.hp))'),'满配运行出现 NaN');
    if(n%80===0)G.render();
  }
  ok(G.x('T')>=60,'满配应能跑到 60 秒');
}],
['练功房静音照常保存，其他进度不变',()=>{
  const G=create({seed:10,storage:{nian2:JSON.stringify({money:5,mute:false})}});
  G.x('labSetup();labStart()');
  G.x('M.mute=true;saveMute()');
  eq(JSON.parse(G.store.nian2).mute,true,'静音开关应写入');
  G.x('labToMenu()');
  eq(G.x('M.mute'),true,'回菜单后静音保持');
  eq(G.x('M.money'),5,'其他正式进度不变');
}],
['练功房里天亮、死斗、见好就收，都不影响正式存档',()=>{
  const raw=JSON.stringify({money:7,ach:{},seen:{nian:1},best:{0:{t:9,k:9,w:0}}});
  const G=create({seed:3,storage:{nian2:raw}}),m0=JSON.stringify(G.x('M'));
  const go=()=>{G.x("labSetup();labDo('preset','max');labDo('time','30');labStart();P.pend=0;P.q=[];P.inv=1e9");steps(G,3.6)};
  go();eq(G.els.title.textContent,'天亮了','从 30 分钟开始应马上天亮');
  ok(!G.els.info.innerHTML.includes('压岁钱'),'练功房天亮不显示压岁钱');
  G.click('见好就收');eq(G.x('mode'),'menu','见好就收回主菜单');
  eq(JSON.stringify(G.x('M')),m0,'见好就收后 M 应还原');G.x('save()');eq(JSON.stringify(JSON.parse(G.store.nian2)),m0,'之后保存的仍是正式存档');
  go();G.click('继续死斗');eq(G.x('mode'),'play','练功房能进死斗');G.x("M.seen.king=1;P.inv=0;P.dash=0;P.bf={};P.sh=0;ouch(1e9)");
  eq(G.x('mode'),'over','死斗倒下');G.click('回主菜单');eq(JSON.stringify(G.x('M')),m0,'死斗退出后 M 应还原');
}],
['练功房从 60 分钟开局，死斗强度等于正常打到 60 分钟',()=>{
  const G=create({seed:3});G.x("labSetup();labDo('preset','max');labDo('timemin',60);labStart();P.pend=0;P.q=[]");steps(G,3.6);G.click('继续死斗');
  eq(G.x('P.dm'),1800,'死斗应从 30 分钟起算');G.x("T=3600;E=[];add('nian',1000,1000)");
  const e=G.x('E[0]');ok(Math.abs(e.dmg/G.x('6*(1+60*.16)*P.df.dmg*Math.pow(1.5,30)')-1)<1e-9,`小年兽伤害 ${e.dmg}`);
  ok(Math.abs(e.hp/G.x('12*grow()*P.df.hp*Math.pow(1.6,30)')-1)<1e-9,`小年兽血量 ${e.hp}`);
  G.x('P.inv=0;P.dash=0;P.bf={};ouch(E[0].dmg)');eq(G.x('mode'),'over','60 分钟应一碰就倒');
}],
['满配升级不会卡死：没东西可升时给回血或铜钱，选了能继续',()=>{
  const G=create({seed:8});G.x("labSetup();labDo('preset','max');labStart();P.up.hp=P.up.atk=99;for(const k in UP)P.up[k]=UP[k].m;P.pend=1;P.lv=2;P.hp=100;P.money=0;levelUp()");
  ok(G.x('opts.length')>0,'升级面板不能没有选项');G.x("opts.find(o=>o.k==='packet').go();close()");
  eq(G.x('mode'),'play','选完应继续');eq(G.x('P.money'),30,'红包给 30 铜钱');
}],
['选起手武器能返回主菜单；全图鉴不改正式存档',()=>{
  for(const d of['false','true']){const G=create({seed:8});G.x(`begin(${d})`);G.click('返回');eq(G.x('mode'),'menu','返回主菜单');eq(G.x('P.lv'),1,'新的一局')}
  const G=create({seed:8});G.x("menu('dex')");ok(G.els.menu.innerHTML.includes('噩梦难度打败年兽后现身'),'未解锁格应写明条件');
  const m=JSON.stringify(G.x('M'));G.x('labSetup()');G.click('全图鉴');
  ok(G.els.menu.innerHTML.includes('年兽真身')&&!G.els.menu.innerHTML.includes('？？？'),'全图鉴应全部显示');
  G.click('返回');eq(G.els.title.textContent,'练功房','返回练功房');eq(JSON.stringify(G.x('M')),m,'M 不变');
}],
['审查修复：胜利瞬间不能暂停，反复暂停刷不出无敌',()=>{
  let G=quiet();G.x("bossIn('boss');hurt(BS[0],1e12,'item');pause()");eq(G.els.acts.children.map(b=>b.textContent).join(),'继续,直接看结算','演出中暂停只能继续或看结算');G.click('继续');
  for(let i=0;i<900&&G.x('mode')!=='over';i++)G.x('step(1/60,[0,0])');eq(G.x('M.best[0].w'),1,'通关照常记录');
  G=quiet();G.x("P.won=true;P.wonAt=1799.5;P.winT=1;P.inv=1e9;T=1799.9");steps(G,.3);eq(G.x('mode'),'play','首胜结算没弹之前不能先天亮');
  G=quiet();G.x('pause();pause()');ok(G.x('P.inv')>=.6,'第一次恢复有保护');G.x('T+=.5;P.inv=0;pause();pause()');eq(G.x('P.inv'),0,'马上再暂停不再给保护');
}],
['审查修复：练功房停止出怪时事件和天亮照常，10 分钟打赢能进无尽，升级真的涨等级',()=>{
  const lab=min=>{const G=create({seed:6});G.x(`labSetup();labDo('preset','clear');labDo('time','${min}');labStart();P.inv=1e9;P.pend=0;P.q=[]`);return G};
  let G=lab(0);G.x("P.labNoSpawn=true;fortune('snow')");steps(G,1);ok(G.x('P.wx.t')<31.5,'天气应继续倒数');
  G=lab(29.99);G.x('P.labNoSpawn=true');steps(G,4.5);eq(G.els.title.textContent,'天亮了','停止出怪也应天亮');
  G=lab(10);steps(G,.2);G.x("P.inv=1e9;hurt(BS.find(b=>b.fin),1e12,'item')");ok(G.x('P.won'),'到点打赢后进入无尽');eq(G.x('mode'),'play','不弹结算');
  G=lab(0);G.x("labOpen();labDo('act','lv10')");eq(G.x('P.lv'),11,'升 10 级');eq(G.x('P.need'),G.x('need(11)'),'升级所需经验');
}],
['审查修复：每日局按开局日期记分，练功房不覆盖别的标签页的存档',()=>{
  let G=create({seed:7});G.x("begin(true);M.day={d:20990101,s:5};P.kills=99;settle(false)");eq(G.x('M.day.d'),20990101,'旧局不覆盖新一天');
  G.x("M.day={};P.day=20200101;settle(false)");eq(G.x('M.day.d'),20200101,'按开局日期记');
  G=create({seed:7,storage:{nian2:JSON.stringify({money:100})}});G.x('labSetup();labStart()');G.store.nian2=JSON.stringify({money:150});
  G.x('M.mute=true;saveMute()');eq(JSON.parse(G.store.nian2).money,150,'切静音不覆盖');G.x('labToMenu()');eq(G.x('M.money'),150,'退出时用最新存档');
}],
['精英怪持续被武器击退会站稳，站稳时清掉武器击退并朝玩家走',()=>{
  const G=quiet();G.x("P.wp={};P.inv=1e9;P.x=0;P.y=0;E=[];add('nian',200,0,{el:6,z:2});E[0].hp=E[0].mhp=1e12;grid.clear()");
  const e=G.x('E[0]');
  for(let i=0;i<20;i++){G.x("hurt(E[0],0,'test',80,0)");G.x('step(1/60,[0,0])')}
  eq(G.x('E[0].stand>0'),false,'还没推满 0.5 秒不应站稳');
  for(let i=0;i<20;i++){G.x("hurt(E[0],0,'test',80,0)");G.x('step(1/60,[0,0])')}
  ok(G.x('E[0].stand>0'),'持续推约 0.5 秒应进入站稳');
  eq(G.x('E[0].wkx===0&&E[0].wky===0'),true,'站稳时应清掉残留武器击退速度');
  ok(Math.abs(G.x('E[0].kx'))<1e-6,'武器击退不应混进 push 的 kx');
  const x0=G.x('E[0].x');
  for(let i=0;i<10;i++){G.x("hurt(E[0],0,'test',80,0)");G.x('step(1/60,[0,0])')}
  eq(G.x('E[0].wkx===0&&E[0].wky===0'),true,'站稳期间武器击退应为 0');
  ok(G.x('E[0].x')<x0-1,'站稳时应朝玩家走回来');
}],
['推力 5 级比 0 级站稳时间明显更短',()=>{
  const span=lv=>{
    const G=quiet();G.x(`P.wp={};P.inv=1e9;P.x=0;P.y=0;P.up.kb=${lv};E=[];add('nian',300,0,{el:6,z:2});E[0].hp=E[0].mhp=1e12;grid.clear()`);
    let on=false,t=0;
    for(let i=0;i<300;i++){
      G.x("hurt(E[0],0,'test',80,0)");G.x('step(1/60,[0,0])');
      if(G.x('E[0].stand>0')){on=true;t+=1/60}
      else if(on)break;
    }
    ok(on,`推力 ${lv} 级没有进入站稳`);
    return t;
  };
  const a=span(0),b=span(5);
  ok(a>1,`推力 0 级站稳应约 2 秒，实际 ${a.toFixed(2)}`);
  ok(b<0.25,`推力 5 级站稳应 0.2 秒以内，实际 ${b.toFixed(2)}`);
  ok(b<a*0.25,`推力 5 级（${b.toFixed(2)} 秒）应明显短于 0 级（${a.toFixed(2)} 秒）`);
}],
['站稳期间 push() 仍然有效，也不计入韧性',()=>{
  const G=quiet();G.x("P.wp={};P.inv=1e9;P.x=0;P.y=0;E=[];add('stone',200,0,{el:15,z:2});E[0].hp=E[0].mhp=1e12;E[0].stand=1;E[0].wkx=90;grid.clear()");
  const x0=G.x('E[0].x');
  G.x("push(E[0],600,0)");
  ok(G.x('E[0].kx')>500,'push 应照常加击退速度');
  eq(G.x('E[0].kbc'),0,'push 不应计入韧性累计');
  G.x('step(1/60,[0,0])');
  ok(G.x('E[0].x')>x0+2,`站稳期间 push 应仍把精英推走（实际移动 ${(G.x('E[0].x')-x0).toFixed(2)}）`);
  ok(G.x('E[0].stand>0'),'push 不应打断站稳');
  eq(G.x('E[0].wkx===0&&E[0].wky===0'),true,'站稳仍会清掉武器击退');
}],
['普通小怪击退不变，也不会进入站稳',()=>{
  for(const lv of[0,5]){
    const G=quiet();G.x(`P.wp={};P.inv=1e9;P.x=0;P.y=0;P.up.kb=${lv};E=[];add('nian',200,0);E[0].hp=E[0].mhp=1e12;grid.clear()`);
    G.x("hurt(E[0],0,'test',100,0)");
    eq(G.x('E[0].kx'),100*(1+0.2*lv),`推力 ${lv} 级普通小怪的击退速度`);
    eq(G.x('E[0].ky'),0,'普通小怪 ky');
    for(let i=0;i<60;i++){G.x("hurt(E[0],0,'test',80,0)");G.x('step(1/60,[0,0])')}
    eq(G.x('E[0].stand'),0,'普通小怪不应站稳');
    eq(G.x('E[0].kbc'),0,'普通小怪不应累计韧性');
  }
}],
['灯笼鬼精英靠近后停下照常射击，不再后退；普通灯笼鬼仍会后退',()=>{
  const G=quiet();G.x("P.wp={};P.inv=1e9;P.x=0;P.y=0;E=[];add('ghost',150,0,{el:6,z:2});add('ghost',-150,0,{el:0});E.forEach(e=>{e.hp=e.mhp=1e12;e.cd=0});EB=[];grid.clear()");
  const d0=G.x('Math.hypot(E[0].x-P.x,E[0].y-P.y)'),n0=G.x('Math.hypot(E[1].x-P.x,E[1].y-P.y)');
  G.x('step(1/60,[0,0])');
  ok(G.x('Math.hypot(E[0].x-P.x,E[0].y-P.y)')<=d0+0.01,'精英灯笼鬼靠近时不应后退');
  ok(G.x('Math.hypot(E[1].x-P.x,E[1].y-P.y)')>n0+0.1,'普通灯笼鬼靠近时仍应后退');
  eq(G.x('EB.length'),8,'两只灯笼鬼应照常射击（精英 7 发、普通 1 发）');
}],
['小怪换皮：款数够，同一个编号每次同一款，金款约六十分之一，精英用原版',()=>{
  const G=create({seed:1});
  for(const[k,n] of[['nian',7],['bat',6],['ghost',6],['stone',6],['bomber',6]]){
    ok(G.x(`new Set(SKIN.${k}).size`)>=n,`${k} 的造型少于 ${n} 款`);
    const r=G.x(`(()=>{const seen=new Set();let same=true,rare=0,run=0;for(let id=1;id<=6000;id++){const e={k:'${k}',id,el:0},s=skinOf(e);same&&=s===skinOf({...e});seen.add(s);if(s===SKIN_RARE.${k})rare++;if(id>1&&s===skinOf({...e,id:id-1}))run++}return{n:seen.size,all:SKIN.${k}.length+1,same,rare,run}})()`);
    ok(r.same,`${k} 同一个编号换了款`);eq(r.n,r.all,`${k} 实际出现过的款数`);ok(r.rare>60&&r.rare<140,`${k} 6000 只里金款 ${r.rare} 只，应在 100 左右`);
    ok(r.run<1500,`${k} 连号撞款太多`);ok(G.x(`[3,6,11,15].every(el=>{for(let id=1;id<=200;id++)if(skinOf({k:'${k}',id,el})!==SP.${k})return false;return true})`),`${k} 精英应用原版`)}
}],
['小怪换皮：普通小怪全部有皮，每款都能画；红包怪和小毛贼没有，画面里同一只怪每帧同一张',()=>{
  const G=create({seed:1});
  eq(G.x("Object.keys(TYPE).filter(k=>!FOES[k]&&!FOE_EXTRA[k]&&(!SKIN[k]||!SKIN_RARE[k])).join()"),'','TYPE 里没做换皮的小怪');
  ok(G.x("!SKIN.hbman&&!SKIN.thief"),'红包怪和小毛贼不换皮');
  ok(G.x("Object.keys(SKIN).every(k=>[...SKIN[k],SKIN_RARE[k]].every(s=>s&&s.n&&s.f&&(!s.l||s.l.w===s.w)))"),'每款都要画好');
  ok(G.x("['ghost','stone','bomber'].every(k=>[...SKIN[k],SKIN_RARE[k]].every(s=>s.w===SP[k].w&&s.h===SP[k].h))"),'新换皮的贴纸尺寸应和原版一致');
  ok(G.x("Object.keys(TYPE).every(k=>{for(let id=1;id<=300;id++){const e={k,id,el:0},a=skinOf(e);Object.assign(e,{hp:1,x:9,t:5,fl:1,fuse:.3});if(skinOf(e)!==a)return false}return true})"),'血量、位置、引信变化不应换款');
}],
['更新日志：CHANGELOG、静态 #log、旧存档和“新”字提示',()=>{
  const v=require('../package.json').version,
    md=fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8'),
    ev=v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  ok(new RegExp('^## v'+ev+'(?:\\s|$)','m').test(md),`CHANGELOG.md 缺少 v${v} 条目`);
  ok(new RegExp('^## v'+ev+' · \\d{4}-\\d\\d-\\d\\d','m').test(md),`v${v} 的日志还没填上线日期`);
  const file=process.argv[2]||'index.html',html=fs.readFileSync(file,'utf8'),
    sec=/<section id="log" hidden>([\s\S]*?)<\/section>/.exec(html);
  ok(sec,'index.html 缺少静态更新日志 #log');
  ok(sec[1].includes('v'+v),'#log 里没有当前版本号');
  ok(!/<script/i.test(sec[1]),'#log 里不能有脚本');
  ok(html.indexOf('<section id="log"')<html.indexOf('<script>'),'#log 应在游戏脚本之前');
  const old={money:1234,up:{hp:2},own:{lion:1},ach:{win:1},seen:{nian:1},best:{0:{t:10,k:2,w:1}},day:{d:20250101,s:7},ch:'dragon',df:1,mute:false};
  const G=create({seed:1,storage:{nian2:JSON.stringify(old)}}),m0=G.x('M');
  ok(m0.logVer==='','旧存档缺的看日志字段应补空');
  eq(JSON.stringify([m0.money,m0.up,m0.own,m0.ach,m0.seen,m0.best,m0.day,m0.ch,m0.df,m0.mute]),JSON.stringify([old.money,old.up,old.own,old.ach,old.seen,old.best,old.day,old.ch,old.df,old.mute]),'旧存档原有内容');
  G.x("$('log').innerHTML='<h2>测试日志</h2>'");
  G.x('menu()');
  ok(G.els.menu.innerHTML.includes('<i class="new">新</i>'),'旧存档第一次打开应显示新');
  G.x("menu('dex')");ok(G.els.menu.innerHTML.includes('？？？')&&G.els.menu.innerHTML.includes('隐藏成就'),'未解锁隐藏成就在图鉴里应隐藏');
  G.x("M.ach.win2=1;menu('dex')");ok(G.els.menu.innerHTML.includes('年年有今日')&&G.els.menu.innerHTML.includes('连续两局通关'),'解锁后应正常显示');
  G.x('menu()');
  G.els.menu.onclick({target:{closest:()=>({disabled:false,dataset:{log:'1'}})}});
  eq(G.els.title.textContent,'更新日志','点版本号应打开更新日志');
  ok(G.els.menu.innerHTML.includes('测试日志'),'更新日志内容应来自 #log');
  ok(G.els.acts.children.some(b=>b.textContent==='返回'),'更新日志应有返回');
  eq(G.x('M.logVer'),v,'看过应记住版本');
  G.x('menu()');ok(!G.els.menu.innerHTML.includes('<i class="new">新</i>'),'看过不应再提示新');
  G.x('save()');eq(JSON.parse(G.store.nian2).money,1234,'保存后旧存档内容不丢');eq(JSON.parse(G.store.nian2).logVer,v,'保存后记住版本');
  const F=create({seed:1});F.x('menu()');ok(!F.els.menu.innerHTML.includes('<i class="new">新</i>'),'全新玩家不提示新');
  ok(F.els.menu.innerHTML.includes('>v'+v+'<'),'没有新提示时版本按钮文字');
}],
['角色台词：四人都够十句、每句不超 12 字，气泡隔 20 秒、计数器轮换并优先残血和 Boss',()=>{
  const G=quiet(),lines=G.x('QUIP_LINES'),cats=['start','bossKill','low','eat','ult','many','bossIn','win'];
  for(const ch of['lion','dragon','stilts','smith']){
    ok(lines[ch]&&lines[ch].length===10,`${ch} 应有 10 句台词`);
    for(const q of lines[ch])ok(q.s.length<=12&&q.s.length>0,`${ch} 台词超过 12 字：${q.s}`);
    for(const c of cats)ok(lines[ch].some(q=>q.c.includes(c)),`${ch} 缺少场合 ${c}`);
  }
  const first=G.x('P.quip&&P.quip.s');ok(first,'开局应冒一句台词');
  G.x("T=1;quipTrigger('eat')");eq(G.x('P.quip.s'),first,'20 秒内不应换句');
  G.x("T=21;quipTick()");eq(G.x('P.quip'),null,'过时的话不该再冒出来');
  G.x("T=22;quipTrigger('eat')");ok(G.x('P.quip'),'满 20 秒能说下一句');G.x("T=26;quipTrigger('low')");
  eq(G.x('P.quip.s'),G.x("QUIP_LINES.lion.find(q=>q.c.includes('low')).s"),'残血可以插队');G.x("P.quip=null;T=31;quipTrigger('low')");eq(G.x('P.quip'),null,'残血不会连着念');
  G.x("T=100;quipTrigger('eat')");const a=G.x('P.quip.s');
  G.x("T=150;quipTrigger('eat')");const b=G.x('P.quip.s');
  G.x("T=200;quipTrigger('eat')");const c=G.x('P.quip.s');
  G.x("T=250;quipTrigger('eat')");const d=G.x('P.quip.s');
  ok(a!==b&&b!==c&&c!==a,'同一场合应按计数器轮换句子');eq(d,a,'轮完一圈回到第一句');
  G.render();
  const L=create({seed:2});L.x('labStart()');ok(L.x('P.quip&&P.quip.s'),'练功房也能说话');
}],
['隐藏成就：年年有今日（连续两局通关）',()=>{
  const G=create({seed:1});
  const win=()=>{G.x("M.ch='lion';M.df=0;begin(false)");if(G.x('mode')==='pick')G.x('take(0)');G.x('P.won=true;P.wonAt=T;over(true)')};
  win();ok(!G.x('M.ach.win2'),'一局通关不应解锁');eq(G.x('M.winStreak'),1,'一局后的连胜');
  G.x("begin(false)");if(G.x('mode')==='pick')G.x('take(0)');G.x('settle(false)');eq(G.x('M.winStreak'),0,'没通关应中断连胜');
  win();ok(!G.x('M.ach.win2'),'中断后一局不应解锁');win();ok(G.x('M.ach.win2')===1,'连续两局应解锁');
}],
['隐藏成就：你管这叫鞭炮？（一次爆炸击退 30 个）',()=>{
  const boomN=n=>{const G=quiet();G.x(`M.money=0;M.ach={};P.wp={};P.inv=1e9;E=[];for(let i=0;i<${n};i++)add('nian',P.x-80+(i%10)*18,P.y-30+((i/10)|0)*18);grid.clear();for(const e of E){const k=key(e.x,e.y),c=grid.get(k);c?c.push(e):grid.set(k,[e])}boom(P.x,P.y,200,1e12,'item')`);return G};
  ok(!boomN(29).x('M.ach.boom30'),'29 个不应解锁');ok(boomN(30).x('M.ach.boom30')===1,'30 个应解锁');
}],
['隐藏成就：村口恶霸（累计撞飞 1000 个）',()=>{
  const G=quiet();G.x("M.money=0;M.ach={};M.ramSum=999;P.wp={};P.inv=1e9;P.sk.ram=1;P.chg=1;P.dcd=0;E=[];const e=add('nian',P.x+12,P.y);e.hp=e.mhp=1e9;grid.clear();grid.set(key(e.x,e.y),[e]);dash();step(1/60,[0,0])");
  eq(G.x('M.ramSum'),1000,'累计撞飞数');eq(G.x('M.ach.ram1000'),1,'第 1000 个应解锁');
}],
['隐藏成就：一分钱难倒英雄汉（年货摊差 1 枚铜钱）',()=>{
  const G=quiet();G.x("M.money=0;M.ach={};P.money=8.9");openPanel(G,'shop',['签筒']);
  eq(G.x('M.ach.poor1'),1,'8.9 显示成 8，买不起 9 铜钱的签筒应解锁');
  const H=quiet();H.x("M.money=0;M.ach={};P.money=100");openPanel(H,'shop',['签筒']);ok(!H.x('M.ach.poor1'),'钱够时不应解锁');
}],
['隐藏成就：我吃不下了（一局吃 30 份吃的）',()=>{
  const G=quiet();G.x("M.money=0;M.ach={};P.wp={};for(let i=0;i<29;i++)use('dumpling')");
  ok(!G.x('M.ach.eat30'),'29 份不应解锁');G.x("use('dumpling')");eq(G.x('P.eat'),30,'一局吃的份数');eq(G.x('M.ach.eat30'),1,'30 份应解锁');
}],
['隐藏成就：除了年兽都打得过（年兽在场时倒下且还没通关）',()=>{
  const G=quiet();G.x("M.money=0;M.ach={};M.bossStreak=0;P.wp={};bossIn('boss');P.inv=0;P.dash=0;P.bf={};P.sh=0;P.rev=0;P.hp=1;ouch(1e9)");
  eq(G.x('M.ach.bossDie'),1,'倒在年兽手里应解锁');eq(G.x('M.bossStreak'),1,'倒在年兽手里的连续次数');
  const H=quiet();H.x("M.money=0;M.ach={};P.wp={};P.inv=0;P.dash=0;P.bf={};P.sh=0;P.rev=0;P.hp=1;ouch(1e9)");
  ok(!H.x('M.ach.bossDie'),'没有年兽时倒下不应解锁');
}],
['隐藏成就：来都来了（年兽登场 10 秒内打败它）',()=>{
  const fast=dt=>{const G=quiet();G.x(`M.money=0;M.ach={};P.wp={};T=600;bossIn('boss');T=${600+dt};hurt(BS[0],1e12,'item')`);return G};
  eq(fast(9.9).x('M.ach.fastboss'),1,'10 秒内应解锁');ok(!fast(10.1).x('M.ach.fastboss'),'超过 10 秒不应解锁');
}],
['隐藏成就：明年一定（连续五局倒在年兽手里）',()=>{
  const G=create({seed:1}),dieBoss=()=>{
    G.x("M.ch='lion';M.df=0;begin(false)");if(G.x('mode')==='pick')G.x('take(0)');
    G.x("P.wp={};E=[];P.spawn=1e9;P.th=99;P.fo=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];P.inv=0;P.dash=0;P.bf={};P.sh=0;P.rev=0;P.hp=1;bossIn('boss');P.inv=0;P.hp=1;ouch(1e9)");
  };
  for(let i=0;i<4;i++){dieBoss();ok(!G.x('M.ach.boss5'),`第 ${i+1} 局不应解锁`)}
  dieBoss();eq(G.x('M.ach.boss5'),1,'连续五局应解锁');eq(G.x('M.bossStreak'),5,'连续五局的次数');
  eq(G.x('M.ach.bossDie'),1,'第一局就应解锁倒在年兽手里');
}],
['隐藏成就：你该睡觉了（同一天玩满十局）',()=>{
  const G=create({seed:1}),play=()=>{G.x("M.ch='lion';M.df=0;begin(false)");if(G.x('mode')==='pick')G.x('take(0)');G.x('settle(false)')};
  for(let i=0;i<9;i++){play();ok(!G.x('M.ach.day10'),`第 ${i+1} 局不应解锁`)}
  play();eq(G.x('M.ach.day10'),1,'第 10 局应解锁');eq(G.x('M.plays.n'),10,'当天局数');
  const D=create({seed:1});for(let i=0;i<10;i++){D.x('begin(true)');if(D.x('mode')==='pick')D.x('take(0)');D.x('settle(false)')}
  ok(!D.x('M.ach.day10'),'每日一局不算隐藏成就次数');
}],
['伤害数字同屏有上限，暴击优先，提示类飘字照常显示',()=>{
  const G=quiet();G.x("TX=[];for(let i=0;i<100;i++)sayHit(i,0,0,'#fff',14,false)");eq(G.x('TX.length'),G.x('HIT_MAX'),'普通数字的上限');
  G.x("for(let i=0;i<10;i++)sayHit('c!',0,0,'#fff',20,true)");eq(G.x('TX.length'),G.x('HIT_MAX'),'暴击也不能超过上限');eq(G.x("TX.filter(t=>t.s==='c!').length"),10,'暴击应顶掉普通数字');
  G.x("for(let i=0;i<500;i++)sayHit('c!',0,0,'#fff',20,true)");eq(G.x('TX.length'),G.x('HIT_MAX'),'全是暴击时的上限');
  G.x("say('挡住！',0,0)");ok(G.x("TX.some(t=>t.s==='挡住！')"),'提示类飘字不该被挤掉');
}],
['年味：击退、精英、Boss、采青、猜对灯谜都会涨；后期每只涨得少，挨打后歇一会儿',()=>{
  const kill=(G,o='')=>{G.x('P.mood=0;P.moodOn=false');G.x(`{const e=add('nian',P.x+300,P.y,{${o}});hurt(e,1e12,'item')}`);return G.x('P.mood')};
  const G=quiet(),near2=(a,b)=>Math.abs(a-b)<1e-9;eq(G.x('P.mood'),0,'开局年味');
  G.x('P.wp={}');const k0=kill(G);ok(near2(k0,G.x('MOOD.kill')),`开局击退一只应涨 ${G.x('MOOD.kill')}，实际 ${k0}`);
  ok(near2(kill(G,'el:6'),G.x('MOOD.elite'))&&G.x('MOOD.elite')>k0,'精英应涨得更多');
  G.x('T=560');ok(kill(G)<k0/3,'后期每只应涨得少很多');G.x('T=30');
  G.x('P.inv=0;P.dash=0;P.sh=0;ouch(5)');eq(kill(G),0,'刚挨打时击退小怪');
  ok(kill(G,'el:6')>0,'刚挨打时打败精英照样涨');G.x('T+=MOOD.hitRest');ok(kill(G)>0,'歇够了应继续涨');
  G.x("bossIn('xi');P.mood=0;hurt(BS[0],1e12,'item')");ok(near2(G.x('P.mood'),G.x('MOOD.boss')),'打败 Boss 应涨');
  G.x("P.mood=0;P.q=[];P.pend=0;OB=[{k:'cai',x:P.x,y:P.y,t:0,l:45,p:7.99}]");G.x('step(1/60,[0,0])');ok(near2(G.x('P.mood'),G.x('MOOD.cai')),'采青成功应涨');
  for(const right of[true,false]){
    G.x('P.pend=0;P.q=[];P.mood=0;riddle()');const ans=G.x('RID').find(r=>r[0]===G.els.lead.textContent)[1];
    takeOpt(G,G.x('opts').findIndex(o=>(o.n===ans)===right));ok(near2(G.x('P.mood'),right?G.x('MOOD.riddle'):0),right?'猜对应涨':'猜错不应涨')}
}],
['年味：Boss 登场吼一声掉一点，不会低于 0；满格迎来年兽不掉',()=>{
  const G=quiet(),r=G.x('MOOD.roar');G.x('P.wp={}');
  for(const k of['xi','king','boss']){G.x(`E=[];BS=[];P.moodOn=false;P.mood=60;bossIn('${k}')`);eq(G.x('P.mood'),60-r,`${k} 登场后的年味`)}
  G.x("P.mood=5;bossIn('xi')");eq(G.x('P.mood'),0,'不够掉时');
  G.x("E=[];BS=[];P.mood=99;moodAdd(5);bossIn('boss')");eq(G.x('P.mood'),100,'满格迎来年兽');eq(G.x('P.moodOn'),true,'灯应一直亮');
  G.x("bossIn('xi')");eq(G.x('P.mood'),100-r,'满格时夕来了照样掉');eq(G.x('P.moodOn'),false,'被吼掉后不再是满格');
  eq(G.x('moodRoar(7)'),7,'年兽战可以直接调用吼叫');eq(G.x('P.mood'),100-r-7,'直接吼掉以后');
}],
['年味：封顶 100，涨满触发一次并保持，被吼掉后再涨满能再触发',()=>{
  const G=quiet();G.x('P.wp={}');G.x('moodAdd(99)');eq(G.x('P.moodN'),0,'没满不触发');
  G.x('moodAdd(50)');eq(G.x('P.mood'),100,'封顶');eq(G.x('P.moodN'),1,'触发次数');ok(G.x('P.note.s')===G.x('MOOD_TXT.full[0]'),'应报一句吉祥话');
  G.render();G.x('moodAdd(9)');steps(G,3);eq(G.x('P.mood'),100,'应一直保持满格');eq(G.x('P.moodN'),1,'保持时不重复触发');
  G.x('moodRoar();moodAdd(99)');eq(G.x('P.moodN'),2,'再涨满应再触发');ok(G.x('P.note.s')===G.x('MOOD_TXT.full[1]'),'第二次换一句');G.render();
}],
['年兽害怕：满格时变慢、多受伤，到时恢复；夕和石狮王不怕',()=>{
  for(const how of['满格迎来','在场时涨满']){
    const G=quiet();G.x('P.wp={};P.labGod=1');
    if(how==='满格迎来')G.x("moodAdd(100);bossIn('boss')");else G.x("bossIn('boss');moodAdd(100)");
    eq(G.x('BS[0].scare'),G.x('MOOD.scareT'),`${how}：害怕秒数`);G.render();
    const hit=v=>{G.x(`BS[0].scare=${v};BS[0].hp=1e9;BS[0].mhp=1e9`);G.reseed(9);G.x("hurt(BS[0],1000,'item',0,0,1)");return 1e9-G.x('BS[0].hp')};
    const q=hit(20)/hit(0);ok(Math.abs(q-G.x('MOOD.scareHurt'))<1e-6,`${how}：受伤倍率 ${q}`);
    const walk=v=>{G.x(`BS[0].scare=${v};BS[0].st='walk';BS[0].cd=9;BS[0].x=P.x;BS[0].y=P.y-400`);G.x('step(1/60,[0,0])');return 400+G.x('BS[0].y-P.y')*1};
    const w=walk(20)/walk(0);ok(Math.abs(w-G.x('MOOD.scareSp'))<1e-6,`${how}：移速倍率 ${w}`);
    G.x('BS[0].scare=MOOD.scareT;BS[0].cd=1e9');steps(G,19.5);ok(G.x('BS[0].scare>0'),`${how}：19.5 秒时应还在怕`);steps(G,.6);ok(G.x('!(BS[0].scare>0)'),`${how}：20 秒后应恢复`)}
  const H=quiet();H.x("P.wp={};bossIn('xi');bossIn('king');moodAdd(100)");ok(H.x('BS.every(b=>!(b.scare>0))'),'夕和石狮王不应害怕');
}],
['年味每局清零；练功房里照常涨',()=>{
  const G=quiet();G.x('moodAdd(100);begin(false)');eq(G.x('P.mood'),0,'新一局的年味');eq(G.x('P.moodN'),0,'新一局的触发次数');eq(G.x('P.moodOn'),false,'新一局不应是满格');
  const L=create({seed:3});L.x('labStart();P.pend=0;P.q=[]');eq(L.x('P.mood'),0,'练功房开局');L.x("hurt(add('nian',P.x+300,P.y,{el:6}),1e12,'item')");ok(L.x('P.mood')>0,'练功房里应会涨');
}],
['天色只看时间：黄昏、入夜、深夜一路变暗变蓝，深夜不全黑，天亮后恢复',()=>{
  const G=quiet(),at=(t,d=false)=>G.x(`skyAt(${t},${d})`),lum=s=>s.amb[0]+s.amb[1]+s.amb[2];
  let old=at(0);eq(old.night,0,'开局应是黄昏');eq(old.dusk,1,'开局的夕阳');ok(old.amb[0]>old.amb[2],'黄昏偏暖');
  for(let t=20;t<=600;t+=20){const s=at(t);ok(s.night>=old.night&&lum(s)<=lum(old)+1e-9,`${t} 秒不应比之前亮`);old=s}
  eq(old.night,1,'10 分钟应是深夜');ok(old.amb[2]>old.amb[0]*2,'深夜偏蓝');ok(Math.min(...old.amb)>.2,'深夜不能全黑');
  eq(JSON.stringify(at(1500)),JSON.stringify(old),'之后一直是深夜');eq(at(1800,true).night,0,'天亮后');
  G.x('moodAdd(60)');eq(JSON.stringify(at(600)),JSON.stringify(old),'天色不受年味影响');
  for(const [t,m] of[[0,0],[200,50],[450,100],[900,20]])for(const w of["null","{k:'snow',t:9}","{k:'mid',t:9}"]){G.x(`T=${t};P.moodOn=false;P.mood=0;P.wx=${w};P.moodN=0`);G.x(`moodAdd(${m});P.glow={x:P.x,y:P.y,t:T-1}`);G.render();G.render()}
  G.x('P.dawn=true');G.render();
}],
['跨年倒数：从打赢那一刻起定住成绩，不出怪不掉血不弹窗，演完只结算一次',()=>{
  const G=quiet();G.x("M.money=0;M.best={};P.wp={};P.money=100;P.kills=50;T=600;P.spawn=0;P.th=0;P.fo=0;P.pend=2;P.q=[gods];for(let i=0;i<20;i++)add('nian',P.x+80+i*8,P.y);bossIn('boss',true);E.push(...[]);");
  G.x("P.pend=2;hurt(BS[0],1e12,'item')");
  const snap=()=>JSON.stringify(G.x('[T,P.kills,P.money,P.lv,P.xp,P.dmg,P.wonAt]'));
  const a=snap();G.x('step(1/60,[1,0])');
  ok(G.x('P.show&&!P.show.done&&P.winT>0'),'应进入演出');eq(G.x('E.length'),0,'妖怪应清掉');eq(G.x('BS.length'),0,'Boss 应清掉');eq(G.x('P.moodOn'),true,'灯火应全亮');eq(G.x('P.note'),null,'不应弹别的提示');
  let sec=1/60;const x0=G.x('P.x');
  while(G.x('mode')!=='over'&&sec<20){G.x("P.inv=0;ouch(1e9);ult();EB.push({x:P.x,y:P.y,vx:0,vy:0,r:20,d:1e6,t:0})");G.x('step(1/60,[1,0])');sec+=1/60;if((sec*60|0)%30===0)G.render();
    ok(G.x('mode')!=='pick','演出中不应弹升级或事件')}
  ok(sec>10&&sec<=13,`第一次通关整段 ${sec.toFixed(1)} 秒，应在 10 到 13 秒`);ok(G.x('P.x')>x0+500,'演出中应能走动');
  eq(snap(),a,'演出前后的时间、击退、铜钱、等级、伤害');eq(G.els.title.textContent,'过年好','结算标题');
  eq(G.x('M.best[0].w'),1,'通关次数');const money=G.x('M.money');
  G.x('finaleSkip(true);finaleStep(1,[0,0])');G.render();eq(G.x('M.money'),money,'不应再结算一次');eq(G.x('M.best[0].w'),1,'通关次数仍是 1');
  const btn=G.els.acts.children.map(b=>b.textContent).join();ok(btn.startsWith('接着守岁,回主菜单'),`结算按钮：${btn}`);
}],
['跨年倒数：刚打赢就已存档，演出中关网页也算通关，接着守岁后再倒下不会重复领',()=>{
  const G=quiet();G.x("P.money=100;bossIn('boss');hurt(BS[0],1e12,'item')");steps(G,1);
  const d=JSON.parse(G.store.nian2);eq(d.best[0].w,1,'演出中存档里的通关次数');ok(d.money>0,'压岁钱应已到账');
  steps(G,14);eq(G.x('mode'),'over','应弹结算');ok(String(G.els.info.innerHTML||'').includes('共 '+d.money),`面板的压岁钱应和存档的 ${d.money} 一致：${G.els.info.innerHTML}`);
  G.click('接着守岁');G.x('P.hp=1;P.rev=0;P.inv=0;P.pend=0;P.q=[];ouch(1e9)');eq(G.x('mode'),'over','倒下');eq(G.x('M.best[0].w'),1,'通关次数不变');eq(G.x('P.winPay'),undefined,'用过就清掉');
}],
['跨年倒数：通关过的玩家从五数起，约 8 秒；点按钮或按住空格能跳过，开头防误触',()=>{
  const win=(best)=>{const G=quiet();G.x(`M.money=0;M.best=${best};P.wp={};T=600;bossIn('boss');hurt(BS[0],1e12,'item')`);G.x('step(1/60,[0,0])');return G};
  const G=win('{1:{t:600,k:1,w:1}}');eq(G.x('P.show.marks.length'),5,'老玩家倒数个数');const end=G.x('P.show.end');ok(end>7&&end<=8.5,`短版 ${end} 秒`);
  eq(win('{}').x('P.show.marks.length'),10,'新玩家倒数个数');
  ok(G.x('finaleSkip()'),'演出中这一下应归演出管');eq(G.x('mode'),'play','开头不到 0.8 秒不跳');
  steps(G,1);G.x('hud()');eq(G.els.skip.hidden,false,'按钮出来');ok(G.x('skipDown(1000)'),'空格归演出管');G.x('skipTick(1200);skipUp();skipTick(9000)');eq(G.x('mode'),'play','按一下空格不跳');G.x('skipDown(9000);skipTick(9500)');eq(G.x('mode'),'play','按半秒不跳');G.x('skipTick(10000)');eq(G.x('mode'),'over','按住一秒应跳到结算');G.x('hud()');eq(G.els.skip.hidden,true,'按钮收起');{const J=win('{}');steps(J,1);const c=J.x('animT()'),t=J.x('T');steps(J,.5);ok(J.x('animT()')-c>.4&&J.x('T')===t,'演出时动作的钟接着走');J.x('skipGo()');eq(J.x('mode'),'over','点按钮跳过')}eq(G.els.title.textContent,'过年好','结算标题');
  eq(G.x('finaleSkip()'),false,'结算后不再管空格');eq(G.x('M.best[0].w'),1,'只记一次通关');
  const H=win('{}');H.x('pause()');eq(H.x('mode'),'pause','演出中能暂停');const t=H.x('P.show.t');H.render();eq(H.x('finaleSkip()'),false,'暂停时空格不跳过');eq(H.x('P.show.t'),t,'暂停时不走');
  H.click('直接看结算');eq(H.x('mode'),'over','暂停里能直接结算');eq(H.x('M.best[0].w'),1,'按通关记');
}],
['接着守岁：欠着的升级和事件照常弹出，天色回到夜里，无尽返场不受演出影响',()=>{
  const G=quiet();G.x("M.best={};P.wp={};T=600;bossIn('boss');P.pend=1;P.q=[gods];hurt(BS[0],1e12,'item')");G.x('step(1/60,[0,0])');
  for(let i=0;i<900&&G.x('mode')!=='over';i++)G.x('step(1/60,[0,0])');
  eq(G.x('P.pend'),1,'欠着的升级');eq(G.x('P.q.length'),1,'欠着的事件');eq(G.x('skyAt(T,false,P.sun).night'),0,'结算时应是白天');
  G.click('接着守岁');G.x('step(1/60,[0,0])');eq(G.x('mode'),'pick','应弹出升级');eq(G.x('P.pend'),0,'升级已弹');takeOpt2(G);
  G.x('step(1/60,[0,0])');eq(G.x('mode'),'pick','接着弹出事件');eq(G.els.title.textContent,'请神明','欠着的请神');takeOpt2(G);
  G.x('P.inv=1e9;P.spawn=1e9;P.th=99;P.fo=99;P.pend=0;P.q=[]');steps(G,3);eq(G.x('P.sun'),0,'天色应回到夜里');eq(G.x('P.show'),null,'村民退场');
  eq(G.x('skyAt(T,!!P.dawn,P.sun).night'),G.x('skyAt(600).night'),'应是深夜');eq(G.x('P.wonAt'),600,'通关时间');
  G.x('P.pend=0;P.q=[];T=899.9');steps(G,.2);ok(G.x("BS.some(b=>b.ret)"),'15:00 照常返场');G.x("hurt(BS.find(b=>b.ret),1e12,'item')");ok(!G.x('P.winT'),'返场年兽不触发演出');
}],
['噩梦打倒第一形态不演，打赢真身才倒数',()=>{
  const G=quiet({df:2});G.x("P.wp={};bossIn('boss');hurt(BS[0],1e12,'item')");G.x('step(1/60,[0,0])');ok(!G.x('P.winT')&&!G.x('P.show'),'第一形态不应开演');
  G.x("hurt(BS.find(b=>b.k==='boss2'),1e12,'item')");G.x('step(1/60,[0,0])');ok(G.x('P.show&&P.winT>0'),'真身打赢应开演');
}],
['30 分钟天亮：先演约 3 秒日出拜年，可以跳过，只结算一次',()=>{
  const setup=()=>{const G=quiet();G.x("M.money=0;M.best={0:{t:700,k:50,w:1}};P.won=true;P.wonAt=600;P.money=0;P.paid=0;P.inv=1e9;T=1799.9");steps(G,.2);return G};
  const G=setup();eq(G.x('mode'),'play','日出时还没弹面板');ok(G.x("P.show.kind==='dawn'&&!P.dawn"),'应在演日出');const t=G.x('T'),money=G.x('M.money');
  steps(G,1.5);G.render();ok(G.x('P.sun>0&&P.sun<1'),'天应是慢慢亮的');eq(G.x('T'),t,'演出中时间不走');
  steps(G,2);eq(G.els.title.textContent,'天亮了','演完弹原面板');eq(G.x('P.dawn'),true,'天已亮');eq(G.x('M.money'),money,'不重复结算');
  const H=setup();steps(H,1);H.x('finaleSkip()');eq(H.els.title.textContent,'天亮了','能跳过');H.click('继续死斗');eq(H.x('P.dawn'),true,'死斗里保持天亮');steps(H,3);eq(H.x('P.show'),null,'村民退场');
}],
['年兽战：登场后冒出三个机关，走近就启动，各涨恐惧；离得远涨得少；用过一阵再冒出来',()=>{
  const nian=(k='boss')=>{const G=quiet();G.x(`P.wp={};P.labGod=1;T=600;bossIn('${k}');BS[0].hp=BS[0].mhp=1e12;BS[0].cd=1e9;BS[0].sp=0;P.spawn=1e9`);return G};
  const use=(G,k,far)=>{G.x(`{const o=P.nian.g.find(o=>o.k==='${k}');P.x=o.x;P.y=o.y;BS[0].x=P.x+${far};BS[0].y=P.y;BS[0].fear=0;BS[0].stun=0}`);steps(G,3.2);return G.x('BS[0].fear')};
  const A=nian();steps(A,2);eq(A.x("P.nian.g.map(o=>o.k+o.st).join()"),'lampready,gongready,crackready','两秒后的机关');A.render();
  ok(A.x('P.nian.g.every(o=>Math.hypot(o.x-P.x,o.y-P.y)<=FEAR.dist[1]+1)'),'机关应在玩家附近');ok(A.x('P.nian.tip'),'头一回应有提示');
  for(const k of['lamp','gong','crack']){
    const n=nian();steps(n,2);const a=use(n,k,150);n.render();const f=nian();steps(f,2);const b=use(f,k,1200);
    ok(a>=11.9&&a<=26,`${k} 近处涨了 ${a}`);ok(b>0&&b<a*.75,`${k} 远处涨了 ${b}，近处 ${a}`);
    eq(n.x('BS[0].hp'),1e12,`${k} 不应伤到年兽的血`);eq(n.x('P.nian.tip'),false,'用过一次就不再提示');eq(n.x('M.seen.fearTip'),1,'记住已经会了');
    n.x('P.x+=3000');steps(n,A.x('FEAR.back')+4);ok(n.x("P.nian.g.every(o=>o.st==='ready'&&Math.hypot(o.x-P.x,o.y-P.y)<FEAR.lost)"),`${k} 用过后都应在玩家身边重新冒出来`)}
  const Q=quiet();Q.x("P.wp={};bossIn('xi');bossIn('king')");steps(Q,2);ok(!Q.x('P.nian'),'夕和石狮王没有机关');ok(!Q.x('BS.some(b=>b.fear)'),'夕和石狮王没有恐惧');Q.render();eq(Q.els.fear.hidden,true,'夕和石狮王不显示恐惧条');
}],
['年兽战：灯笼、铜锣、爆竹和醒狮吼会涨恐惧，别的武器不会；年味越高越快，害怕时按倍率',()=>{
  const G=quiet();G.x("P.wp={};bossIn('boss');BS[0].hp=BS[0].mhp=1e12");
  const hit=k=>{G.x('BS[0].fear=0;BS[0].fcd=null');G.x(`hurt(BS[0],1,'${k}')`);return G.x('BS[0].fear')};G.x('P.mood=0');
  for(const k of['lantern','gong','cracker','ult'])ok(hit(k)>0,`${k} 应涨恐惧`);for(const k of['scissors','firework','thunder','item'])eq(hit(k),0,`${k} 的恐惧`);
  G.x("BS[0].fear=0;BS[0].fcd=null;for(let i=0;i<50;i++)hurt(BS[0],1,'cracker')");eq(G.x('BS[0].fear'),G.x('FEAR.hit.cracker'),'同一瞬间打很多下只算一次');
  const a=hit('ult');G.x('P.mood=100');ok(Math.abs(hit('ult')/a-G.x('1+FEAR.mood'))<1e-9,'年味 100 时的倍率');G.x('BS[0].scare=5');ok(Math.abs(hit('ult')/a-G.x('FEAR.scare'))<1e-9,'害怕时的倍率');
  G.render();ok(G.els.feart.textContent.includes('×'+G.x('FEAR.scare')),'害怕时恐惧条上应写倍率');
}],
['年兽战：恐惧满了撕一层，乱窜时不攻击也不伤人，血量不变；第三次吓跑就是通关',()=>{
  const G=quiet();G.x("P.wp={};bossIn('boss');BS[0].hp=BS[0].mhp*.6");const hp=G.x('BS[0].hp');
  for(let n=1;n<=2;n++){
    G.x("EB=[{x:P.x+200,y:P.y,vx:0,vy:0,r:9,d:9,t:0}];BS[0].fear=100;GEM=[]");G.x('step(1/60,[0,0])');eq(G.x('BS[0].layer'),n,'撕掉的层数');eq(G.x('BS[0].fear'),0,'撕完恐惧清零');
    eq(G.x('EB.length'),0,'撕层时清掉子弹');ok(G.x('GEM.length')>0,'应掉铜钱');eq(G.x('BS[0].hp'),hp,'撕层不动血量');G.render();eq(G.els.fearn.textContent,`已撕 ${n}/3 层`,'恐惧条应写撕了几层');ok(G.x('pauseBoard()').includes('怎么赶跑年兽'),'暂停面板应说明怎么赶跑年兽');
    for(let i=0;i<180;i++){G.x('P.inv=0;P.hp=P.mhp;P.pend=0;P.q=[];BS[0].x=P.x+5;BS[0].y=P.y');G.x('step(1/60,[0,0])')}eq(G.x('P.hp'),G.x('P.mhp'),'乱窜时撞到玩家不应受伤');eq(G.x('EB.length'),0,'乱窜时不应攻击');G.render();
    steps(G,1);ok(!G.x('BS[0].flee>0'),'乱窜应结束')}
  G.x('P.inv=99;P.pend=0;P.q=[];BS[0].fear=100');G.x('step(1/60,[0,0])');eq(G.x('P.won'),true,'第三次应通关');ok(G.x('P.winT')>0,'应走原来的胜利流程');eq(G.x('BS.length'),0,'年兽应离场');eq(G.x('P.bossK'),1,'算打败一只 Boss');G.render();
  for(let i=0;i<900&&G.x('mode')!=='over';i++){G.x('P.pend=0;P.q=[]');G.x('step(1/60,[0,0])')}G.render();eq(G.x('mode'),'over','应进入结算');eq(G.x('M.ach.win'),1,'通关成就');
}],
['年兽战：噩梦吓跑三次换真身，真身有自己的恐惧条，再吓跑三次才通关；返场的年兽吓跑照给奖励',()=>{
  const scare=(G,n)=>{for(let i=0;i<n;i++){G.x('P.inv=9;P.pend=0;P.q=[];BS[0].flee=0;BS[0].fear=100');G.x('step(1/60,[0,0])')}};
  const G=quiet({df:2});G.x("P.wp={};bossIn('boss')");scare(G,3);eq(G.x("BS.map(b=>b.k).join()"),'boss2','应换成真身');eq(G.x('P.won'),false,'真身没走不算通关');eq(G.x('BS[0].fear||0'),0,'真身的恐惧从零开始');eq(G.x('BS[0].layer||0'),0,'真身还没撕过');G.render();
  scare(G,3);eq(G.x('P.won'),true,'真身吓跑后应通关');G.render();
  const R=quiet();R.x("P.wp={};P.won=true;P.wonAt=600;T=900;P.end={done:{0:1,1:1,2:1},previewed:{}};bossIn('boss',true).ret=1;P.money=0");for(let i=0;i<3;i++){R.x('P.inv=9;BS[0].flee=0;BS[0].fear=100;P.pend=0');R.x('step(1/60,[0,0])')}
  eq(R.x('P.retK'),1,'返场年兽数');eq(R.x('P.pend'),2,'返场奖励的升级');ok(R.x("GEM.some(q=>q.k==='packet')"),'返场奖励的红包');ok(R.x('P.money')>=100,'返场奖励的铜钱');
}],
['年兽战：吼叫有预兆，掉的年味和次数有上限，满格时不吼，用机关能打断',()=>{
  const mk=m=>{const G=quiet();G.x(`P.wp={};P.labGod=1;bossIn('boss');BS[0].cd=1e9;BS[0].sp=0;P.mood=${m};P.nian={g:[],ev:[],n:0,tip:false,used:0}`);return G};
  const run=(G,s)=>{for(let i=0;i<s*60;i++){G.x('P.x+=0;if(P.nian)for(const o of P.nian.g){o.st="wait";o.t=-9}');G.x('step(1/60,[0,0])')}};
  const G=mk(90);run(G,G.x('FEAR.roarAt')+.5);ok(G.x('BS[0].wind>0'),'应先憋气');eq(G.x('P.mood'),90,'憋气时不掉');G.render();run(G,2);eq(G.x('P.mood'),90-G.x('FEAR.roar'),'吼完掉的年味');G.render();
  run(G,120);eq(G.x('P.mood'),90-G.x('FEAR.roar*FEAR.roarMax'),'一场最多吼几次');
  const F=mk(0);F.x('moodAdd(100)');F.x('BS[0].scare=0');run(F,40);eq(F.x('P.mood'),100,'满格时不应吼');
  const C=mk(90);run(C,C.x('FEAR.roarAt')+.5);C.x("P.nian.g=[{k:'lamp',x:P.x,y:P.y,a:0,st:'ready',t:1,n:0,rev:false,hit:[]}]");C.x('step(1/60,[0,0])');ok(!C.x('BS[0].wind>0'),'机关应打断');steps(C,3);eq(C.x('P.mood'),90,'打断后不掉年味');
}],
['年兽战：练功房用的三个函数；年兽离场后机关收走',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=1;bossIn('boss')");steps(G,.1);G.x('nianFear(40)');eq(G.x('BS[0].fear'),40,'直接涨恐惧');G.x('nianLayerTo(2)');eq(G.x('BS[0].layer'),2,'跳到第几层');eq(G.x('BS[0].fear'),0,'跳层后恐惧');G.render();
  G.x('nianGears()');steps(G,1);eq(G.x("P.nian.g.filter(o=>o.st!=='wait').length"),3,'机关重放');G.x('BS=[];E=[]');steps(G,8);eq(G.x('P.nian.g.length'),0,'年兽不在时机关应收走');G.render();
}],
['吓跑年兽接跨年倒数：年兽只演逃跑不变彩纸，没用上的机关放响庆祝也不改成绩',()=>{
  const G=quiet();G.x("P.wp={};T=600;bossIn('boss');for(let i=0;i<8;i++)add('nian',P.x+90,P.y+i*9);nianGears()");steps(G,1.2);
  G.x("P.inv=1e9;BS[0].layer=2;BS[0].fear=100");for(let i=0;i<20&&!(G.x('P.winT>0'));i++)G.x('step(1/60,[0,0])');
  eq(G.x('P.nianAway'),1,'应记为吓跑');G.x('step(1/60,[0,0])');ok(G.x('finaleOn()'),'应进入倒数');eq(G.x('P.show.runners.some(r=>r.e.fin)'),false,'年兽不该再变彩纸');
  const snap=()=>JSON.stringify(G.x('[T,P.kills,P.money,P.lv,P.xp,P.dmg]')),a=snap();let fired=false;
  for(let i=0;i<900&&G.x('mode')==='play';i++){G.x('step(1/60,[0,0])');fired=fired||G.x("P.nian.g.some(o=>o.st==='fire')");if(i%20===0)G.render()}
  ok(fired,'剩下的机关应放响');eq(snap(),a,'演出前后的成绩');eq(G.x('mode'),'over','应弹结算');eq(G.x('M.best[0].w'),1,'记一次通关');
  G.click('接着守岁');steps(G,1);eq(G.x('P.nian&&P.nian.g.length||0'),0,'机关应收走');
}],
['自动省电画质：持续慢才降级，偶尔卡、开局头 2 秒、暂停和切后台都不算，只降不升',()=>{
  const G=create({seed:1});
  const r=G.x(`(()=>{
    const fast=(q,n)=>{for(let i=0;i<n;i++)qualFrame(q,16,true);return q};
    const slow=(q,n,ms=40)=>{for(let i=0;i<n;i++)qualFrame(q,ms,true);return q};
    const o={};
    let q=qualNew('auto');qualStartRun(q);
    // 头 2 秒即使慢也不算
    slow(q,100);o.warm=q.level;fast(q,20);
    // 快帧保持 0
    fast(q,300);o.fast=q.level;
    // 持续慢：约 3 秒降一级，再约 3 秒降二级，封顶 2
    slow(q,260);o.slow=q.level;
    // 降了以后快帧不会自动升
    fast(q,400);o.noUp=q.level;
    // 偶尔卡一下（30 帧一次 150ms）3 秒内多数还是快帧，不降
    q=qualNew('auto');qualStartRun(q);fast(q,200);
    for(let i=0;i<400;i++)qualFrame(q,i%30===0?150:16,true);o.occ=q.level;
    // 单次超大卡顿（切后台回来）也不算
    q=qualNew('auto');qualStartRun(q);fast(q,200);qualFrame(q,5000,true);fast(q,300);o.hitch=q.level;
    // 暂停/弹窗期间不累计
    q=qualNew('auto');qualStartRun(q);fast(q,200);
    for(let i=0;i<200;i++)qualFrame(q,40,false);
    fast(q,300);o.paused=q.level;
    // 新一局从上次级别开始
    q=qualNew('auto');qualStartRun(q);slow(q,260);const lv=q.level;
    qualStartRun(q);o.keep=[lv,q.level,qualEff(q)];
    return o;
  })()`);
  eq(r.warm,0,'开局头 2 秒慢不该降级');
  eq(r.fast,0,'正常快帧不该降级');
  eq(r.slow,2,'持续慢应降到二级封顶');
  eq(r.noUp,2,'降级后快帧不应自动升级');
  eq(r.occ,0,'偶尔卡一下不该降级');
  eq(r.hitch,0,'单次超大间隔不该降级');
  eq(r.paused,0,'暂停或切后台期间不该降级');
  eq(JSON.stringify(r.keep),JSON.stringify([2,2,2]),'下一局应从上次的级别开始');
}],
['画质开关：自动/完整/省电，手动选了不自动变；旧存档能读，练功房改动能保存',()=>{
  const G=create({seed:1,storage:{nian2:JSON.stringify({money:5})}});
  eq(G.x('M.qual'),'auto','旧存档缺画质字段应默认自动');
  eq(G.x('qualMode()'),'auto','运行时模式');
  eq(G.x('qualNow()'),0,'自动档从 0 开始');
  const q=G.x(`(()=>{const a=qualNew('full');qualStartRun(a);for(let i=0;i<500;i++)qualFrame(a,40,true);
    const b=qualNew('save');qualStartRun(b);for(let i=0;i<300;i++)qualFrame(b,16,true);
    const c=qualNew('auto');qualStartRun(c);qualSetMode(c,'save');
    return {full:qualEff(a),fullLv:a.level,save:qualEff(b),switched:qualEff(c)}})()`);
  eq(q.full,0,'选完整应固定 0 级');
  eq(q.fullLv,0,'手动选完整时自动级别不应变');
  eq(q.save,2,'选省电应固定 2 级');
  eq(q.switched,2,'切到省电应立刻用 2 级');
  G.x("qualSet('save')");
  eq(G.x('M.qual'),'save','选择应写进存档对象');
  eq(JSON.parse(G.store.nian2).qual,'save','选择应写进 localStorage');
  eq(G.x('qualNow()'),2,'省电档画质级别');
  const H=create({seed:1,storage:{nian2:JSON.stringify({money:5,qual:'save'})}});
  eq(H.x('M.qual'),'save','新存档应读回画质选择');
  eq(H.x('qualNow()'),2,'读回后按省电画质画');
  const L=create({seed:1,storage:{nian2:JSON.stringify({money:5})}});
  L.x('labSetup();labStart()');
  L.x("qualSet('full')");
  const saved=JSON.parse(L.store.nian2);
  eq(saved.qual,'full','练功房改画质应写入正式存档');
  eq(saved.money,5,'练功房改画质不应覆盖其他进度');
  L.x('labToMenu()');
  eq(L.x('M.qual'),'full','退出练功房后画质选择保持');
  eq(L.x('M.money'),5,'退出练功房后正式进度不变');
}],
['暂停面板年味行：显示当前值、满格作用、怎么涨和挨打限制，数值取自 MOOD',()=>{
  const G=quiet();
  G.x('P.mood=42');
  const h=G.x('pauseBoard()');
  ok(h.includes('年味')&&h.includes(`42 / `+G.x('MOOD.max')),'应显示当前年味和上限');
  for(const k of['scareT','scareSp','scareHurt','kill','killT','elite','boss','cai','riddle','roar','hitRest'])
    ok(h.includes(String(G.x('MOOD.'+k))),`年味说明应包含 MOOD.${k} 的数值`);
  ok(h.includes('击退小怪')&&h.includes('灯')&&h.includes('烟花'),'应说明怎么涨和满了有什么用');
  for(const k of['auto','full','save'])ok(h.includes(`data-qual="${k}"`),`暂停面板应有画质按钮 ${k}`);
  const H=quiet();H.x(`P.mood=MOOD.max;P.moodOn=true`);
  ok(H.x('pauseBoard()').includes('已满'),'满格时应提示');
}],
['练功房年味按钮：清零、加到一半、涨满、吼掉一次都有效，不改正式存档',()=>{
  const raw=JSON.stringify({money:9,qual:'auto'});
  const G=create({seed:2,storage:{nian2:raw}});
  G.x("labSetup();labStart();P.pend=0;P.q=[]");
  const m0=JSON.stringify(G.x('M'));
  G.x("labOpen();labDo('tab','give')");
  ok(G.els.menu.innerHTML.includes('data-lab="mood"')&&G.els.menu.innerHTML.includes('加到一半'),'练功房应有年味按钮');
  G.x("labDo('mood','full')");eq(G.x('P.mood'),G.x('MOOD.max'),'涨满');eq(G.x('P.moodOn'),true,'涨满应保持满格');
  G.x("labDo('mood','roar')");eq(G.x('P.mood'),G.x('MOOD.max')-G.x('MOOD.roar'),'吼掉一次应掉 MOOD.roar');
  eq(G.x('P.moodOn'),false,'吼掉后不再满格');
  G.x("labDo('mood','half')");eq(G.x('P.mood'),G.x('MOOD.max')/2,'加到一半');eq(G.x('P.moodOn'),false,'一半不满');
  G.x("labDo('mood','zero')");eq(G.x('P.mood'),0,'清零');eq(G.x('P.moodOn'),false,'清零后不满');
  eq(JSON.stringify(G.x('M')),m0,'练功房年味按钮不能改正式存档');
  G.x("labOpen('board')");
  ok(G.els.menu.innerHTML.includes('年味')&&G.els.menu.innerHTML.includes('data-qual="save"'),'练功房现状沿用同一暂停面板');
  G.x('labToMenu()');
  eq(JSON.stringify(G.x('M')),m0,'退出练功房后正式存档不变');
  eq(G.store.nian2,raw,'练功房操作不应改写正式存档');
}],
['没升满就不出热饺子和红包：武器宝物提前配满、等级还低时，身手和小属性提前放开',()=>{
  const G=create({seed:8});G.x("labSetup();labDo('preset','clear');labStart();for(const k of['thunder','gong','cracker','scissors']){P.wp[k]=6;P.evo[k]=1}for(const k of['fu','gourd','clock','bowl','rope','wind'])P.ps[k]=5");
  for(const lv of[1,2,3,4,5,8,9]){G.x('P.lv='+lv);const o=G.x('roll().map(o=>o.k)');eq(o.length,3,lv+' 级的选项数');ok(!o.includes('dumpling')&&!o.includes('packet'),lv+' 级不该说都升满了')}
  const N=create({seed:8});N.x("begin(false)");N.take&&N.take(0);N.x("P.lv=3");for(let i=0;i<60;i++)ok(!N.x('roll().some(o=>o.k in SK||o.k in UP)'),'正常开局 3 级不该提前出身手和小属性');
}],
['毕业配置：四件武器全进化，宝物不超过格子，等级按配置推算',()=>{
  for(const b of create({seed:1}).x('Object.keys(BUILDS).join()').split(',')){const G=create({seed:8});G.x(`labSetup();labDo('preset','${b}');labStart()`);
  eq(G.x('Object.keys(P.wp).length'),4,'武器数');eq(G.x('Object.keys(P.evo).length'),4,'进化数');eq(G.x('Object.keys(P.ps).length'),6,'宝物数');ok(G.x('Object.keys(P.evo).every(k=>P.ps[WP[k].pair]>0)'),'进化搭档都在');
  ok(G.x('P.lv')>=80&&G.x('P.lv')<=95,'等级应接近真实通关：'+G.x('P.lv'));eq(G.x('P.need'),G.x('need(P.lv)'),'升级所需经验');}
}],
['倍速：1、2、3 倍循环，一帧走几步，弹面板就停，跨年演出按原速',()=>{
  const G=create({seed:8});G.x('setFast(1)');eq(G.els.spd.textContent,'1×','初始');for(const n of[2,3,1]){G.x('fastNext()');eq(G.x('fast'),n,'倍速');eq(G.els.spd.textContent,n+'×','按钮')}
  const run=(n,pre='')=>{const Q=create({seed:8});Q.x("labSetup();labDo('preset','clear');labStart();P.labGod=true;P.labNoSpawn=true;"+pre+"setFast("+n+");globalThis.__t0=T;last=0");Q.x('for(let i=1;i<=30;i++)frame(last+20)');return Q};
  const t=n=>{const Q=run(n);return Q.x('T-globalThis.__t0')};const a=t(1);ok(Math.abs(t(3)/a-3)<.05,'3 倍应走 3 倍时间');
  const show=n=>run(n,"finaleStart('win',()=>{});").x('P.show.t');ok(Math.abs(show(3)-show(1))<.03,'演出不加速');
}],
['练功房跳时间：清场、往回跳能重打年兽、直达死斗、看跨年倒数不记成绩',()=>{
  const G=create({seed:8}),old=G.x('JSON.stringify(M)');G.x("labSetup();labDo('preset','clear');labStart();P.labGod=true");
  const L=G.x('labWhen().map(g=>g[1].map(q=>[q[1],q[2]||0]))');
  L.forEach((g,i)=>g.forEach(([t,dm],j)=>{G.x("for(let i=0;i<5;i++)add('nian',50,50);labOpen('when')");G.x(`labDo('when','${i},${j}')`);eq(G.x('T'),t,'时间');eq(G.x('mode'),'play','跳完直接玩');eq(G.x('E.length'),0,'清场');eq(!!G.x('P.dm'),!!dm,'死斗');eq(G.x('P.won'),t>600,'是否已通关')}));
  G.x("labOpen('when');labDo('when','0,2')");steps(G,.5);ok(G.x("BS.some(b=>b.k==='xi')"),'3:00 夕应登场');
  G.x("labOpen('when');labDo('when','0,6');P.need=1e12");steps(G,5.6);ok(G.x("BS.some(b=>b.k==='boss')"),'往回跳后年兽应再次登场');
  G.x("labOpen('when');labDo('when','1,1');P.need=1e12");steps(G,5.6);ok(G.x("BS.some(b=>b.ret)"),'15 分钟应返场');
  G.x("labOpen('when');labDo('whenmin','',12.5);labDo('whengo')");eq(G.x('T'),750,'自填时间');
  G.x("labOpen('when');labDo('show','win')");ok(G.x('finaleOn()'),'应开始演');for(let i=0;i<1500&&G.x('finaleOn()');i++)G.x('step(1/60,[0,0])');ok(!G.x('finaleOn()'),'应演完');eq(G.x('mode'),'play','演完接着练');steps(G,3);
  G.x('setFast(3);labToMenu()');eq(G.x('JSON.stringify(M)'),old,'不影响正式存档');eq(G.x('fast'),1,'倍速不带进正式对局');
}],
['大门、亭子不挤在出生点，灯不插在它们身上',()=>{
  const G=create({seed:8});eq(G.x('yardHit(0,0,20)'),false,'出生点留空');
  const r=G.x("(()=>{let b=0,h=0;for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){if(bigIn(i,j))b++;const o=lampAt(i,j);if(!!o.no!==yardHit(o.x,o.y,o.k==='string'?100:20))h++}return[b,h]})()");ok(r[0]>250,'应有大件：'+r[0]);eq(r[1],0,'挡住的灯都要收起来');
}],
['审查修复：改设置不盖掉别的标签页的成绩；刚赢就切后台也算通关',()=>{
  const G=quiet();G.x('save()');const d=JSON.parse(G.store.nian2);d.money=777;G.store.nian2=JSON.stringify(d);
  G.x("qualSet('save')");let r=JSON.parse(G.store.nian2);eq(r.money,777,'切画质后');eq(r.qual,'save','画质已存');G.x('M.mute=true;saveMute()');r=JSON.parse(G.store.nian2);eq(r.money,777,'切静音后');eq(r.mute,true,'静音已存');
  const H=quiet();H.x("P.wp={};T=600;bossIn('boss');hurt(BS[0],1e12,'item')");ok(H.x('P.won&&P.winT>0'),'应判赢');H.x('pause()');eq(JSON.parse(H.store.nian2).best[0].w,1,'切后台时应已存通关');
  H.x('pause()');for(let i=0;i<1200&&H.x('mode')==='play';i++)H.x('step(1/60,[0,0])');eq(H.x('mode'),'over','照常演完');eq(H.x('M.best[0].w'),1,'只记一次');
}],
['审查修复：旧灯笼还亮着时新年兽也有三样机关；演出后机关不留到死斗；两只年兽各算各的恐惧',()=>{
  const G=quiet();G.x("P.wp={};P.won=true;P.wonAt=600;T=900;P.inv=1e9;bossIn('boss',true)");steps(G,2);
  G.x("gearFire(P.nian.g.find(o=>o.k==='lamp'));hurt(BS[0],1e12,'item')");steps(G,1);G.x("P.pend=0;P.q=[];bossIn('boss',true)");steps(G,3);
  eq(G.x("P.nian.g.map(o=>o.k).sort().join()"),'crack,gong,lamp','机关种类');
  G.x("bossIn('boss',true);for(const b of BS){b.fear=0;b.x=P.x+200;b.y=P.y;b.stun=99}TX.length=0;gearFire(P.nian.g.find(o=>o.k==='crack'))");
  let seen=[];for(let i=0;i<240;i++){G.x("P.pend=0;P.q=[];step(1/60,[0,0])");seen=seen.concat(G.x("TX.filter(t=>String(t.s).includes('怕火')).map(t=>t.s)"))}
  ok(seen.length>0,'应显示怕火');ok(seen.every(s=>+s.split('+')[1]<=24),'每只只显示自己的：'+seen[0]);
  G.x("gearFire(P.nian.g[0]);finaleStart('dawn',()=>{})");steps(G,1);G.x('finaleSkip(true)');eq(G.x('P.nian'),null,'机关应收走');
}],
['审查修复：练功房往回跳重算冷却和通关时间，演出跳过后面板收起，倍速不漏出去',()=>{
  const G=create({seed:8});G.x("labSetup();labDo('preset','clear');labStart();P.labGod=true;labSeek(960);P.won=true;P.wonAt=960;P.moodHit=960;P.nf=P.ni=P.nm=1000;labOpen('when');labDo('when','1,1')");
  eq(G.x('P.wonAt'),600,'通关时间');steps(G,5.6);ok(G.x('BS.some(b=>b.ret)'),'15 分钟应返场');
  G.x("labOpen('when');labDo('when','0,0')");ok(G.x('T-P.moodHit>=MOOD.hitRest&&P.nf<=18&&P.ni<=32&&P.nm<=26'),'冷却应重算');
  G.x("labOpen('when');labDo('show','win')");steps(G,1);G.x('pause()');G.click('直接看结算');eq(G.x('mode'),'play','应接着练');eq(G.els.panel.hidden,true,'面板应收起');
  G.x("setFast(3);Q.level=2;reset();menu()");eq(G.x('fast'),1,'倍速');eq(G.x('Q.level'),0,'自动画质');
}],
['审查修复：年兽乱窜方向不受之前打过几局影响',()=>{
  const f=n=>{const G=quiet();G.x(`for(let i=0;i<${n};i++)nextId();P.wp={};T=600;bossIn('boss');BS[0].x=P.x+100;BS[0].y=P.y;P.inv=1e9;BS[0].fear=100`);steps(G,2.5);return G.x('[Math.round(BS[0].x-P.x),Math.round(BS[0].y-P.y)].join()')};
  eq(f(0),f(37),'乱窜到的位置');
}],
['官兵：一名将军带队 8 人护驾 40 秒，各找各的目标，伤害单独计，对 Boss 打折，到点撤走',()=>{
  const G=quiet();G.x("P.wp={};T=300;edict()");eq(G.x("AL.filter(a=>a.k==='guard').length"),G.x('GUARD.n'),'人数');ok(G.x('GOD.huang.d').includes('7 个官兵护驾 40 秒'),'说明里的人数和秒数');
  G.x("for(let i=0;i<16;i++){const e=add('stone',P.x+Math.cos(i)*200,P.y+Math.sin(i)*200);e.hp=e.mhp=1e9;e.sp=0;e.dmg=0}P.inv=1e9");steps(G,3);
  ok(G.x('new Set(E.filter(e=>e.hp<e.mhp).map(e=>e.id)).size')>=6,'应分头打');ok(G.x('P.dmg.guard')>0&&!G.x('P.dmg.item'),'伤害记在官兵名下');G.render();
  const hit=b=>{const Q=quiet();Q.x(`P.wp={};T=300;P.inv=1e9;edict();P.dmg={};const e=add('stone',P.x+60,P.y);e.hp=e.mhp=1e12;e.sp=e.dmg=0;e.boss=${b};if(${b})Object.assign(e,{st:'aim',cd:1e9})`);steps(Q,4);return Q.x('P.dmg.guard||0')};
  const q=hit(1)/hit(0);ok(q<.3,'对 Boss 应打折：'+q);
  steps(G,37.5);eq(G.x("AL.filter(a=>a.k==='guard').length"),0,'到点撤走');
}],
['练功房打赢年兽也演通关剧情：不记成绩，演完接着练，第二回看短版，年味退回',()=>{
  const G=create({seed:8}),old=G.x('JSON.stringify(M)');G.x("labSetup();labDo('preset','clear');labStart();P.labGod=true;labSeek(601);P.th=99;P.fo=99");
  const len=[];for(let r=0;r<2;r++){G.x("P.mood=30;P.moodOn=false;P.won=false;bossIn('boss');P.mood=30;P.moodOn=false;hurt(BS[0],1e12,'item');P.pend=0;P.q=[];step(1/60,[0,0])");ok(G.x('finaleOn()'),'应开演');len.push(G.x('P.show.end'));
    for(let i=0;i<1500&&G.x('finaleOn()');i++){G.x('step(1/60,[0,0])');if(i%60===0)G.render()}eq(G.x('mode'),'play','演完接着练');ok(G.x('P.mood')<60&&!G.x('P.moodOn'),'年味退回');steps(G,3)}
  ok(len[1]<len[0],'第二回应更短');G.x('labToMenu()');eq(G.x('JSON.stringify(M)'),old,'不影响正式存档');
}],
['春联：六条上联各自能触发，进度说明和常量一致',()=>{
  const go={
    run:G=>{for(let i=0;i<900&&!G.x('P.cp.n');i++)G.x('step(1/60,[1,0])')},
    kill:G=>{for(let i=0;i<40&&!G.x('P.cp.n');i++)G.x("die(Object.assign(add('nian',P.x+900,P.y),{hp:0}));E=[];step(1/60,[0,0])")},
    roll:G=>{G.x('P.chg=1;dash()');steps(G,.1)},
    coin:G=>{G.x("for(let i=0;i<24;i++)GEM.push({k:'coin',v:.01,x:P.x,y:P.y})");steps(G,.1)},
    hurt:G=>{G.x('P.inv=0;ouch(1)');steps(G,.1)},
    time:G=>steps(G,7.2)};
  eq(Object.keys(go).sort().join(),G0().x('Object.keys(CP_U).sort().join()'),'上联种类');
  for(const k in go){
    const G=quiet();G.x(`P.wp={};P.need=1e9;P.cp.gave=[1,1];cpLoad({u:'${k}',ul:1,l:'heal',ll:1});P.cp.cool=0`);steps(G,.1);eq(G.x('P.cp.n'),0,k+' 没做动作不该触发');
    go[k](G);eq(G.x('P.cp.n'),1,k+' 应触发一次');
    for(const lv of[1,2,3])ok(G.x(`cpTextU('${k}',${lv},'')`).includes(String(+G.x(`cpNeed('${k}',${lv},'')`).toFixed(1))),k+' 说明应写实际数值');
    ok(G.x(`cpNeed('${k}',3,'')<cpNeed('${k}',1,'')`),k+' 升级应更容易触发')}
}],
['春联：六条下联各自生效',()=>{
  const mk=(k,lv=1)=>{const G=quiet();G.x(`P.wp={};P.need=1e9;P.up.crit=-1;P.hp=40;T=60;cpLoad({u:'time',ul:1,l:'${k}',ll:${lv}});
    for(const [q,d] of[['nian',90],['nian',-120],['stone',150],['nian',600]]){const e=add(q,P.x+d,P.y);e.hp=e.mhp=1e9;e.sp=e.dmg=0}
    grid.clear();for(const e of E){const c=key(e.x,e.y);grid.has(c)?grid.get(c).push(e):grid.set(c,[e])}`);return G};
  let G=mk('fire');G.x('cpCast()');eq(G.x('E.filter(e=>e.hp<e.mhp).length'),3,'烟花只打圈里的');ok(G.x('P.dmg.couplet')>0&&Object.keys(G.x('P.dmg')).length===1,'伤害单独记在春联名下');eq(G.x('SRC.couplet'),'春联','来源名');
  const d1=G.x('P.dmg.couplet');G=mk('fire');G.x('T=600;cpCast()');ok(G.x('P.dmg.couplet')>d1*3,'伤害应随时间变强');
  G=mk('gong');G.x("add('nian',P.x+80,P.y+20,{el:6});grid.set(key(P.x+80,P.y+20),(grid.get(key(P.x+80,P.y+20))||[]).concat(E.at(-1)));cpCast()");
  ok(G.x('E[0].stun>=CP_L.gong.stun[0]&&E[0].kx>300'),'小怪应被震开打晕');ok(!(G.x('E.at(-1).stun')>0)&&G.x('E.at(-1).hp<E.at(-1).mhp'),'精英只受伤不会晕');
  G=mk('bolt');G.x("E=[];for(let i=0;i<12;i++){const e=add('nian',P.x+40+i*20,P.y);e.hp=e.mhp=1e9}cpCast()");eq(G.x('E.filter(e=>e.hp<e.mhp).length'),G.x('CP_L.bolt.num[0]'),'劈中只数');ok(G.x('E.slice(0,4).every(e=>e.hp<e.mhp)'),'劈最近的');
  G=mk('heal');G.x('cpCast()');eq(G.x('P.hp'),40+G.x('CP_L.heal.hp[0]'),'回血');
  G=mk('coin');G.x("GEM=[{k:'coin',v:10,x:P.x+300,y:P.y},{k:'coin',v:10,x:P.x+3000,y:P.y}];cpCast()");ok(G.x('GEM[0].fly>0&&Math.abs(GEM[0].v-10*(1+CP_L.coin.xp[0]))<1e-9'),'应吸过来并加经验');ok(!G.x('GEM[1].fly'),'屏幕外的不吸');
  G=mk('snow');G.x('cpCast()');eq(G.x('E.filter(e=>e.slow>0).length'),3,'只减速圈里的');G.x('for(let i=0;i<9;i++)cpCast()');ok(G.x('E[0].slow<=CPS.slowMax'),'减速有上限');
  for(const k of Object.keys(G.x('CP_L'))){const Q=mk(k);Q.x('cpFire()');Q.render();ok(Q.x(`cpTextL('${k}',3)!==cpTextL('${k}',1)`),k+' 升级应更强')}
}],
['春联：五条横批各自的规则',()=>{
  const mk=(b,u='time',l='heal')=>{const G=quiet();G.x(`P.wp={};P.need=1e9;P.mhp=1000;P.hp=100;cpLoad({u:'${u}',ul:1,l:'${l}',ll:1,b:'${b}'});P.cp.cool=0`);return G},hp=G=>G.x('P.hp')-100,h=2;
  let G=mk('twice');G.x('cpFire()');eq(hp(G),h,'第一次');steps(G,.5);eq(hp(G),h*2,'好事成双应放两次');eq(G.x('P.cp.n'),1,'只算触发一次');
  G=mk('easy');for(const k of Object.keys(G.x('CP_U')))ok(G.x(`cpNeed('${k}',1,'easy')<cpNeed('${k}',1,'')`),'风调雨顺应减少 '+k);G.x('P.cp.b="easy"');steps(G,5.1);eq(G.x('P.cp.n'),1,'7 秒减三成，5 秒内应触发');
  G=mk('more');ok(G.x("cpEffect('fire',1,...cpMul()).r>cpEffect('fire',1).r&&cpEffect('bolt',1,...cpMul()).n>cpEffect('bolt',1).n"),'年年有余应变大变多');G.x('cpFire()');eq(hp(G),3,'回血也变多');
  G=mk('five');for(let i=1;i<=5;i++)G.x('cpFire()');eq(hp(G),h*4+h*G.x('CP_B.five.q*CP_B.five.z'),'第五次应是大号');
  G=mk('fresh');G.x('P.chg=0;P.dcd=1.5;cpFire()');ok(Math.abs(G.x('P.dcd')-1.5+G.x('CP_B.fresh.cut'))<1e-9,'万象更新应减翻滚冷却');G.x('P.dcd=.1;cpFire()');eq(G.x('P.dcd'),0,'不会减成负数');
  for(const k of Object.keys(G.x('CP_B')))ok(/\d|两次/.test(G.x(`CP_B['${k}'].d()`)),k+' 说明里应有数值');
}],
['春联：不会无限连锁，自己打倒的、自己吸来的都不算数，触发有最短间隔',()=>{
  let G=quiet();G.x("P.wp={};P.need=1e9;cpLoad({u:'kill',ul:3,l:'fire',ll:3,b:'five'});P.cp.cool=0;P.cp.prog=18;for(let i=0;i<150;i++){const e=add('nian',P.x+Math.cos(i)*(60+i/3),P.y+Math.sin(i)*(60+i/3));e.hp=1e-6;e.dmg=0}");
  const k0=G.x('P.kills');steps(G,.1);ok(G.x('P.kills')-k0>=100,'应打倒一大片：'+(G.x('P.kills')-k0));eq(G.x('P.cp.n'),1,'触发次数');eq(G.x('P.cp.prog'),0,'春联打倒的不喂回去');ok(G.x("GEM.filter(q=>q.k==='coin').every(q=>q.cp)"),'掉的铜钱也做了记号');
  steps(G,3);eq(G.x('P.cp.n'),1,'不会自己接着触发');
  G=quiet();G.x("P.wp={};P.need=1e9;cpLoad({u:'coin',ul:3,l:'coin',ll:3,b:'twice'});P.cp.cool=0;P.cp.prog=12;for(let i=0;i<200;i++)GEM.push({k:'coin',v:.01,x:P.x+150+i/2,y:P.y})");steps(G,3);eq(G.x('P.cp.n'),1,'吸来的铜钱不再触发');ok(G.x('GEM.length')<20,'铜钱应吸过来了');
  G=quiet();G.x("P.wp={};P.need=1e9;P.cp.gave=[1,1];cpLoad({u:'kill',ul:3,l:'heal',ll:1,b:'easy'})");for(let i=0;i<600;i++)G.x("cpEvent('kill',50);step(1/60,[0,0])");ok(G.x('P.cp.n')<=Math.ceil(10/G.x('CPS.gap'))&&G.x('P.cp.n')>=7,'10 秒内触发次数：'+G.x('P.cp.n'));
  G=quiet();G.x("P.wp={};cpLoad({u:'time',ul:3,l:'fire',ll:3,b:'twice'});for(let i=0;i<300;i++)cpCast(true)");ok(G.x('FX.filter(f=>f.cp).length')<=G.x('CPS.fx'),'特效数量有上限');G.render();
}],
['春联：第一张保证上联，第二张保证下联，横批等凑齐后才出；升级、替换、先不换',()=>{
  const G=quiet({storage:{nian2:JSON.stringify({best:{0:{t:100,k:5,w:0}}})}});G.x('P.wp={};P.need=1e9');
  const ask=()=>{G.x('P.cp.gave=[1,1];cpDrop(P.x,P.y)');steps(G,.1);eq(G.x('mode'),'pick','捡到应弹面板');eq(G.els.title.textContent,'捡到红纸','标题');eq(G.x('opts.length'),3,'选项数')};
  ask();ok(G.x("opts.every(o=>o.k.startsWith('cp_u_')&&o.tag==='新上联')"),'第一张全是上联');eq(G.els.acts.children.length,0,'头一张没有“先不换”');const n0=G.x('opts[1].n');takeOpt(G,1);eq(G.x('CP_U[P.cp.u].s'),n0,'选中的上联');eq(G.x('P.cp.ul'),1,'1 级');
  ask();ok(G.x("opts.every(o=>o.k.startsWith('cp_l_')&&o.tag==='新下联')"),'第二张全是下联');takeOpt(G,0);eq(G.x('P.cp.join'),1,'凑齐一次');G.render();
  ask();ok(G.x("opts.some(o=>o.tag==='新横批')&&opts.some(o=>o.tag.includes('1 → 2 级'))"),'凑齐后应有横批和升级');takeOpt(G,G.x("opts.findIndex(o=>o.tag==='新横批')"));ok(G.x('P.cp.b'),'横批贴上');
  // 升级和替换：反复开面板直到两种都见过
  let up=0,sw=0;for(let i=0;i<60&&(!up||!sw);i++){const c=JSON.parse(G.x('JSON.stringify([P.cp.u,P.cp.ul,P.cp.l,P.cp.ll])'));ask();
    let j=up?-1:G.x("opts.findIndex(o=>o.tag.includes('→'))");if(j>=0){const L=/(\d) → (\d) 级/.exec(G.x('opts')[j].tag);ok(G.x('opts')[j].hint.includes('现在'),'应写现在的数值');takeOpt(G,j);eq(G.x('P.cp.ul+P.cp.ll'),c[1]+c[3]+1,'升一级');eq(+L[2],+L[1]+1,'标签');up=1;continue}
    j=G.x("opts.findIndex(o=>/[上下]联 · 替换/.test(o.tag))");if(j>=0){const o=G.x('opts')[j],isU=o.tag.startsWith('上');ok(o.hint.includes(G.x(isU?'CP_U[P.cp.u].s':'CP_L[P.cp.l].s')),'应写清替换掉哪条');takeOpt(G,j);eq(G.x(isU?'CP_U[P.cp.u].s':'CP_L[P.cp.l].s'),o.n,'换成新的');eq(G.x('P.cp.ul+P.cp.ll'),c[1]+c[3],'换联不掉级');sw=1;continue}takeOpt(G,0)}
  ok(up&&sw,'升级和替换都应出现');const m=G.x('P.money'),old=G.x('P.cp.u+P.cp.l+P.cp.b');ask();G.click('先不换');eq(G.x('P.money'),m+G.x('CPS.skip'),'先不换给铜钱');eq(G.x('P.cp.u+P.cp.l+P.cp.b'),old,'春联不变');eq(G.x('mode'),'play','关上面板');
}],
['春联：三选一不空、不重复，全满级也有得选；最高 3 级',()=>{
  const G=quiet({storage:{nian2:JSON.stringify({best:{0:{t:100,k:5,w:0}}})}});G.x('P.wp={}');
  for(const [ul,ll,b] of[[1,1,''],[3,3,''],[3,3,'five'],[2,3,'more']])for(let i=0;i<60;i++){G.x(`cpLoad({u:'run',ul:${ul},l:'fire',ll:${ll},b:'${b}'});P.cp.picks=${i}`);const o=G.x('cpRoll()');eq(o.length,3,'选项数');eq(new Set(o.map(q=>q.k)).size,3,'不重复');ok(o.every(q=>q.n&&q.d&&!/NaN|undefined/.test(q.d+q.hint+q.tag)&&!q.tag.includes('4 级')),'说明完整');for(const q of o)G.x('SP')[q.k]||ok(0,'缺图标 '+q.k)}
  G.x("cpLoad({u:'run',ul:3,l:'fire',ll:3});cpSet('u','kill',9)");eq(G.x('P.cp.ul'),3,'封顶 3 级');
}],
['春联：新玩家第一局不出横批，打完过一局就出；旧存档能读，不加新字段',()=>{
  const bs=(storage,daily)=>{const G=create({seed:3,storage});G.x(`begin(${!!daily});take(0);cpLoad({u:'run',ul:1,l:'fire',ll:1})`);let n=0;for(let i=0;i<40;i++){G.x('P.cp.picks='+i);n+=G.x("cpRoll().filter(o=>o.tag==='新横批').length")}return[n,G]};
  eq(bs()[0],0,'全新存档');ok(bs({nian2:JSON.stringify({best:{0:{t:60,k:5,w:0}}})})[0]>=40,'打完过一局');ok(bs({nian2:JSON.stringify({day:{d:20260101,s:9}})})[0]>=40,'只打过每日一局也算');ok(bs({},true)[0]>=40,'每日一局人人相同，照常出');
  const old={money:55,up:{hp:2},own:{lion:1},best:{1:{t:300,k:9,w:0}}},[n,G]=bs({nian2:JSON.stringify(old)});ok(n>=40,'很旧的存档');G.x('save()');const m=JSON.parse(G.store.nian2);eq(m.money,55,'铜钱还在');eq(m.up.hp,2,'强化还在');ok(!JSON.stringify(m).includes('cp'),'存档不多存东西');
}],
['春联：每日一局当天大家的红纸选项一致，不受先升级还是先捡纸影响',()=>{
  const f=(s,up)=>{const G=create({seed:s});G.x("begin(true);take(0)");if(up)G.x('for(let i=0;i<9;i++)rn.up()');const o=[];for(let i=0;i<5;i++){G.x('cpAsk()');o.push(G.x('opts.map(q=>q.k).join()'));G.x('take(0)')}const d=[];G.x('P.cp.drops=0');for(let i=0;i<4;i++){const n=G.x('P.cp.drops');G.x('cpLoot({x:0,y:0,el:9})');d.push(G.x('P.cp.drops')-n)}return o.join('|')+d.join()};
  eq(f(1,0),f(77,1),'选项和掉落');
}],
['春联：约 1:30 和 3:00 各掉一张，不占道具名额也不消失；精英和 Boss 会掉，通关前最多 7 张',()=>{
  const G=quiet();G.x("P.wp={};P.need=1e9;T=80;for(let i=0;i<14;i++)GEM.push({k:'candy',x:P.x+3000,y:P.y})");const n=()=>G.x("GEM.filter(q=>q.k==='couplet').length");
  steps(G,15);eq(n(),1,'第一张');const m=G.x("(()=>{const q=GEM.find(q=>q.k==='couplet');return Math.hypot(q.x-P.x,q.y-P.y)})()");ok(m<200,'应在玩家附近：'+m);G.x('T=165');steps(G,15);eq(n(),2,'第二张，没捡的还在');G.render();
  G.x("drop('bomb',0,0)");eq(G.x("GEM.filter(q=>q.k==='bomb').length"),0,'红纸不影响道具上限');
  G.x("P.cp.drops=2;bossIn('xi');hurt(BS[0],1e12,'item')");eq(n(),3,'Boss 掉一张');for(let i=0;i<60;i++)G.x("hurt(add('nian',P.x+900,P.y,{el:6}),1e12,'item')");eq(G.x('P.cp.drops'),G.x('CPS.cap'),'通关前的上限');
  const H=quiet();H.x("P.wp={};for(let i=0;i<60;i++)hurt(add('nian',P.x+900,P.y,{el:6}),1e12,'item')");eq(H.x('P.cp.drops'),H.x('CPS.cap')-2,'给保证掉的两张留位置');
}],
['春联：练功房能选、能换、能掉红纸，配置记得住，不写正式存档',()=>{
  const G=create({seed:8});G.x('save()');const raw=G.store.nian2;G.x("labSetup();labDo('preset','clear');labDo('cp','b,five')");eq(G.x('labCfg.cp.b'),'','没有上下联不能贴横批');
  G.x("labDo('cp','u,hurt');labDo('cp','l,gong');labDo('cp','ul,3');labDo('cp','b,five');labStart()");eq(G.x('[P.cp.u,P.cp.ul,P.cp.l,P.cp.ll,P.cp.b].join()'),'hurt,3,gong,1,five','开局就带上');
  G.x("labOpen('couplet')");ok(G.els.menu.innerHTML.includes(G.x("cpTextU('hurt',3,'five')")),'台子上写着说明');G.x("labDo('cp','l,snow');labDo('cp','ll,2');labDo('cp','b,five')");eq(G.x('[P.cp.l,P.cp.ll,P.cp.b].join()'),'snow,2,','局内能换，再点一次取下');
  G.x("labDo('act','paper')");eq(G.x('mode'),'play','掉纸后回到场上');eq(G.x("GEM.filter(q=>q.k==='couplet').length"),1,'掉一张');G.x("P.labGod=true;P.inv=0;P.cp.cool=0;ouch(5)");steps(G,.1);eq(G.x('P.cp.n'),1,'开着无敌也能试挨打');
  ok(JSON.parse(G.store.nian2lab).cp.u==='hurt','记住配置');G.x("labCfg=labNormCfg({cp:{u:'nope',ul:99,l:'fire',ll:'x',b:'five'}})");eq(G.x("JSON.stringify(labCfg.cp)"),'{"u":"","ul":0,"l":"fire","ll":1,"b":""}','坏配置能修');G.x('labToMenu()');eq(G.store.nian2,raw,'正式存档不变');
}],
['春联：暂停面板的数字来自常量，结算写着占比',()=>{
  const G=quiet();G.x("pause()");ok(G.els.menu.innerHTML.includes('捡到飘来的红纸'),'没有时说明怎么来');G.x("pause();P.wp={cracker:1};P.dmg={cracker:300,couplet:100}");
  for(const b of['','more','five','easy'])for(const l of['fire','heal','bolt']){G.x(`cpLoad({u:'hurt',ul:2,l:'${l}',ll:2,b:'${b}'});P.cp.n=7;pause()`);const h=G.els.menu.innerHTML;
    for(const t of["CP_U.hurt.s","CP_L."+l+".s","cpTextU('hurt',2,'"+b+"')","cpTextL('"+l+"',2,2,"+(b==='more'?'CP_B.more.z':1)+")","cpLeft()",...(b?["CP_B."+b+".s","CP_B."+b+".d()"]:[])])ok(h.includes(G.x(t)),`${b}/${l} 应写 ${G.x(t)}`);
    ok(h.includes('已触发 7 次')&&h.includes('25%'),'次数和占比');if(b==='five')ok(h.includes('再触发 3 次是大号'),'离大号还差几次');G.x('pause()')}
  G.x("cpLoad({u:'run',ul:1,l:'fire',ll:1,b:'five'});over(false)");ok(G.els.info.innerHTML.includes('脚踏东风行好运，花燃夜幕耀门庭，横批「五福临门」')&&G.els.info.innerHTML.includes('100 伤害，占 25%'),'结算');
}],
['春联：每条七个字，上下联没有重复的字，横批四个字；网页自带小图标',()=>{
  const G=quiet(),u=G.x('Object.values(CP_U).map(o=>o.s)'),l=G.x('Object.values(CP_L).map(o=>o.s)');for(const s of[...u,...l])eq([...s].length,7,s);for(const s of G.x('Object.values(CP_B).map(o=>o.s)'))eq([...s].length,4,s);
  const set=new Set(l.join(''));eq([...u.join('')].filter(c=>set.has(c)).join(''),'','上下联重复的字');ok(/<link rel="icon" type="image\/png" sizes="16x16" href="data:image\/png;base64,/.test(fs.readFileSync(process.argv[2]||'index.html','utf8')),'小图标内联');
}],
['事件抽取：一轮内不重样，全见过后重新洗牌，没见过的优先',()=>{
  const G=quiet();
  const draw=()=>G.x('(()=>{const k=hapPick({},Math.random);hapMark(k);return k})()'),all=G.x('hapPool().sort().join()');
  for(let r=0;r<8;r++){const got=[...Array(all.split(',').length)].map(draw);eq(got.sort().join(),all,`第 ${r+1} 轮`)}
  G.x("delete M.hap.met.train;M.hap.left=['rain']");for(let i=0;i<10;i++)eq(G.x('hapPick({},Math.random)'),'train','没见过的优先');
  eq(Object.keys(JSON.parse(G.store.nian2).hap.met).length>0,true,'进度应存档');
}],
['事件排期：每局 3 到 4 个，错开，只在 90 秒到 9:15 之间，Boss 在场不开',()=>{
  const counts=new Set;
  for(let seed=1;seed<=12;seed++){
    const G=quiet({seed});G.x('P.wp={};P.labGod=true');const log=[];let cur=null,overlap=0;
    for(let i=0;i<600*10;i++){G.x('P.q=[];P.pend=0;step(0.1,[0,0])');const s=G.x('P.hap.cur');if(s&&s!==cur&&!G.x(`!!HAPS['${s.k}'].own`))log.push([s.k,G.x('T')]);cur=s}
    ok(log.length>=3&&log.length<=4,`种子 ${seed} 开了 ${log.length} 个`);counts.add(log.length);
    for(const [k,t] of log)ok(t>90&&t<=555.2,`${k} 开在 ${t.toFixed(0)} 秒`);
    for(let i=1;i<log.length;i++)ok(log[i][1]-log[i-1][1]>30,'应错开');
    eq(new Set(log.map(q=>q[0])).size,log.length,'同一局不重样')}
  eq([...counts].sort().join(),'3,4','两种数量都应出现');
  const G=quiet();G.x("P.wp={};P.labGod=true;hapState().plan=[100];T=99.9;P.hap.last=T;bossIn('xi');BS[0].sp=0;BS[0].cd=1e9");steps(G,3);
  eq(G.x('P.hap.cur'),null,'Boss 在场不开');G.x('BS=[];E=[]');steps(G,.2);ok(G.x('P.hap.cur'),'Boss 打完再开');
  const H=quiet();H.x("P.wp={};P.labGod=true;hapState().plan=[170];T=169.9;P.hap.last=T");steps(H,1);eq(H.x('P.hap.cur'),null,'夕马上要来时先不开');
}],
['通关后接着守岁：隔几分钟来一个事件',()=>{
  const G=quiet();G.x('P.wp={};P.won=true;P.wonAt=600;P.labGod=true;T=600;hapState()');const log=[];let cur=null;
  G.x("P.end={done:{0:1,1:1,2:1},previewed:{},dmNext:0}");
  for(let i=0;i<1100*10;i++){G.x('P.q=[];P.pend=0;P.th=999;P.fo=999;E=[];step(0.1,[0,0])');const s=G.x('P.hap.cur');if(s&&s!==cur)log.push(G.x('T'));cur=s}
  ok(log.length>=4,'应不断有事件：'+log.length);ok(log[0]>=660&&log[0]<=705,'第一个在通关后一分多钟：'+log[0]);
  for(let i=1;i<log.length;i++){const d=log[i]-log[i-1];ok(d>=169&&d<=270,'间隔 '+d.toFixed(0))}
}],
['每日一局的事件顺序和时间按日期固定，不读也不改个人抽签进度',()=>{
  const run=(seed,hap)=>{const G=create({seed:1,storage:hap?{nian2:JSON.stringify({hap})}:{}});G.reseed(seed);G.x('begin(true)');if(G.x('mode')==='pick')G.x('take(0)');
    G.x('P.wp={};P.labGod=true;P.th=99;P.fo=99;P.spawn=1e9');const log=[],m=JSON.stringify(G.x('M.hap||null'));let cur=null;
    for(let i=0;i<580*10;i++){G.x('P.q=[];P.pend=0;step(0.1,[0,0])');const s=G.x('P.hap.cur');if(s&&s!==cur)log.push(s.k+'@'+G.x('T').toFixed(1)+':'+G.x('P.hap.cur.r()'));cur=s}
    eq(JSON.stringify(G.x('M.hap||null')),m,'个人进度不变');return log.join()};
  const a=run(5),b=run(999,{met:{rain:1,train:1},left:['phone']});ok(a.length,'应有事件');eq(a,b,'两个人的每日事件');
}],
['旧存档没有事件字段也能读，坏掉的字段不报错',()=>{
  for(const hap of[undefined,null,7,{met:null,left:'x'},{met:{gone:1},left:['gone']}]){
    const G=create({seed:1,storage:{nian2:JSON.stringify({money:8,hap})}});G.x('menu();menu("dex")');ok(G.els.menu.innerHTML.includes('年俗见闻')&&G.els.menu.innerHTML.includes('还没碰上'),'图鉴页');
    const k=G.x('hapPick({},Math.random)');ok(G.x(`!!HAPS['${k}']`),'应能抽');G.x(`hapMark('${k}')`);eq(G.x('M.money'),8,'旧数据保留');
    G.x('menu("dex")');ok(G.els.menu.innerHTML.includes(G.x(`HAPS['${k}'].n`)),'见过的应显示名字')}
}],
['练功房能直接触发每个事件，图鉴和存档不变；年兽在场时不开',()=>{
  const raw=JSON.stringify({money:9}),G=create({seed:2,storage:{nian2:raw}});G.x('labSetup();labStart();P.labGod=true');
  for(const k of G.x('Object.keys(HAPS)')){G.x("labOpen('event')");ok(G.els.menu.innerHTML.includes(`data-lab="happen" data-key="${k}"`),'应有按钮 '+k);G.x(`labDo('happen','${k}')`);G.x('labResume()');eq(G.x('P.hap.cur.k'),k,'触发');steps(G,.5);G.render()}
  G.x("bossIn('boss')");eq(G.x("happenForce('rain')"),false,'年兽在场');
  G.x('labToMenu()');eq(G.store.nian2,raw,'正式存档不变');ok(!G.x('P.hap'),'退出后不残留');
}],
['红包雨：多半是铜钱、有空包、鞭炮只炸妖怪；小年兽抢走后打倒会掉出来；到点收场',()=>{
  const G=quiet();G.x("P.wp={};happenForce('rain')");const kinds={};
  for(let i=0;i<13*20;i++){G.x('P.inv=0;step(0.05,[0,0])');for(const q of G.x('P.hap.cur?P.hap.cur.drops:[]'))if(!q.seen){q.seen=1;kinds[q.k]=(kinds[q.k]||0)+1}}
  ok(kinds.coin>kinds.empty+kinds.cracker&&kinds.empty>0&&kinds.cracker>0,JSON.stringify(kinds));steps(G,12);eq(G.x('P.hap.cur'),null,'应收场');
  const H=quiet();H.x("P.wp={};happenForce('rain');P.hap.cur.next=1e9;P.money=0;rainDrop(P.hap.cur,P.x,P.y,'coin',0)");steps(H,.05);eq(H.x('P.money'),H.x('RAIN.coin'),'捡铜钱');
  H.x("rainDrop(P.hap.cur,P.x,P.y,'empty',0)");steps(H,.05);eq(H.x('P.money'),H.x('RAIN.coin'),'空包不给钱');
  H.x("const e=add('stone',P.x+300,P.y);e.sp=0;e.dmg=0;rainDrop(P.hap.cur,P.x+300,P.y,'cracker',0);P.inv=0;P.hp=50");steps(H,1.2);ok(H.x('E.every(e=>e.hp<e.mhp)'),'鞭炮应炸到妖怪');ok(H.x('P.hp>=50'),'不伤玩家');
  H.x("E=[];const n=add('nian',P.x+420,P.y);n.sp=0;n.dmg=0;rainDrop(P.hap.cur,P.x+320,P.y,'coin',0)");steps(H,2);
  eq(H.x('P.hap.cur.thieves.filter(a=>a.has).length'),1,'应被抢走');eq(H.x('P.hap.cur.drops.length'),0,'地上没了');
  H.x("P.hap.cur.t=1;hurt(E[0],1e9,'item')");steps(H,.05);eq(H.x('P.hap.cur.drops.length'),1,'打倒后掉出来');
}],
['绿皮火车：晚点跳一次，带走小怪、重伤精英、不碰 Boss，只把人挤到轨道外',()=>{
  const G=quiet();G.x("P.wp={};happenForce('train');const s=P.hap.cur;s.late=true;s.y=P.y");let prev=8,jumps=0;
  for(let i=0;i<30*20&&G.x('P.hap.cur&&!P.hap.cur.go');i++){G.x('step(0.05,[0,0])');const l=G.x('P.hap.cur?P.hap.cur.left:0');if(l>prev+1)jumps++;prev=l}
  eq(jumps,1,'晚点跳回一次');
  G.x("const put=(k,x,dy,o)=>{const e=add(k,P.x+x,P.hap.cur.y+dy,o);e.sp=0;e.dmg=0;return e};globalThis.__a=put('nian',300,0);globalThis.__b=put('stone',-300,20,{el:6,z:2});globalThis.__q=put('nian',200,300);bossIn('xi');BS[0].x=P.x+350;BS[0].y=P.hap.cur.y;BS[0].sp=0;BS[0].cd=1e9;P.inv=0;P.hp=P.mhp;globalThis.__h=BS[0].hp;P.hap.cur.y=P.y");
  const k0=G.x('P.kills');for(let i=0;i<200&&G.x('P.hap.cur');i++)G.x('step(0.02,[0,0])');
  eq(G.x('P.hap.cur'),null,'应开走');ok(G.x('__a.hp<=0'),'小怪带走');eq(G.x('P.kills')-k0,1,'记一次击退');
  ok(G.x('__b.hp>0&&__b.hp<__b.mhp*(1-TRAIN.elite*.9)'),'精英重伤');ok(G.x('__q.hp===__q.mhp'),'轨道外不受影响');eq(G.x('BS[0].hp'),G.x('__h'),'Boss 不受影响');
eq(G.x('P.hp'),G.x('P.mhp'),'玩家不掉血');
}],
['绿皮火车把站在轨道上的玩家挤出去',()=>{
  const G=quiet();G.x("P.wp={};happenForce('train');P.hap.cur.y=P.y;P.hap.cur.late=false;P.inv=0");let min=1e9;
  for(let i=0;i<600&&G.x('P.hap.cur');i++){G.x('step(0.02,[0,0])');const c=G.x('P.hap.cur');if(c&&c.go&&Math.abs(c.head-G.x('P.x'))<50)min=Math.min(min,Math.abs(G.x('P.y')-c.y))}
  ok(min>=G.x('TRAIN.half'),'车到时应在轨道外：'+min);eq(G.x('P.hp'),G.x('P.mhp'),'不掉血');
}],
['没打完的电话：走近接起，回话后只说先忙吧；血要归零时响一次铃挡掉，且只挡一次，先于妈祖',()=>{
  const G=quiet();G.x("P.wp={};P.hap=null;happenForce('phone')");G.x('P.x=P.hap.cur.x;P.y=P.hap.cur.y');steps(G,1);
  eq(G.x('mode'),'pick','应弹出电话');eq(G.els.title.textContent,'没打完的电话','标题');ok(G.x('CALLS.some(c=>c.a===$("lead").textContent)'),'家里人的话');
  G.x('take(0)');eq(G.x('P.note.s'),'先忙吧，回头再打','挂断提示');ok(G.x('P.hap.call!=null'),'记下这通电话');ok(!G.x('HAPS.phone.ok()'),'本局不再抽到');
  G.x("P.rev=1;P.hp=5;P.inv=0;const e=add('nian',P.x+40,P.y);ouch(999)");
  eq(G.x('mode'),'play','挡住');eq(G.x('P.rev'),1,'妈祖还没用');eq(G.x('P.hp'),G.x('P.mhp*PHONE.heal'),'回少量血');eq(G.x('P.inv'),G.x('PHONE.inv'),'无敌');ok(G.x('E[0].kx>0'),'推开妖怪');ok(G.x('P.hap.card'),'接上后半句');G.render();
  G.x('P.inv=0;ouch(999)');eq(G.x('P.rev'),0,'第二次用妈祖');G.x('P.inv=0;ouch(999)');eq(G.x('mode'),'over','第三次倒下');
}],
['死斗里电话不生效；不接不挂账，响完自己停',()=>{
  const G=quiet();G.x("P.wp={};hapState().call=0;P.dm=1800;P.inv=0;ouch(9999)");eq(G.x('mode'),'over','死斗里照样倒下');
  const H=quiet();H.x("P.wp={};happenForce('phone');P.hap.cur.x=P.x+2000");steps(H,31);eq(H.x('P.hap.cur'),null,'响完收场');eq(H.x('P.hap.call'),null,'没接');eq(H.x('mode'),'play','没有惩罚');
}],
['事件收场：年兽登场、跨年演出、死亡、重开、练功房跳时间都不残留',()=>{
  const cases={'年兽':G=>{G.x("bossIn('boss')");steps(G,.1)},'跨年':G=>G.x("finaleStart('dawn',()=>{})"),'死亡':G=>G.x('P.inv=0;ouch(9999)'),'重开':G=>G.x('begin(false)')};
  for(const k of ['rain','train','phone'])for(const [n,f] of Object.entries(cases)){const G=quiet();G.x(`P.wp={};happenForce('${k}')`);steps(G,.3);f(G);eq(G.x('P.hap&&P.hap.cur||null'),null,`${k} 遇到${n}`);G.render()}
  const L=create({seed:2});L.x("labSetup();labStart();happenForce('train');labSeek(0);labOpen('when');labDo('when','0,1')");eq(L.x('P.hap.cur'),null,'跳时间');
}],
['灯谜连胜：连对奖励递增并点亮灯笼，猜错只清零',()=>{
  const G=quiet();const play=right=>{G.x('riddle()');const lead=G.els.lead.textContent,ans=G.x('RID').find(r=>r[0]===lead)[1],html=G.els.menu.innerHTML;const m=G.x('P.money'),p=G.x('P.pend');takeOpt(G,G.x('opts').findIndex(o=>(o.n===ans)===right));const r=[G.x('P.money')-m,G.x('P.pend')-p,html];G.x('P.pend=0;P.q=[];E=[]');return r};
  const S=G.x('STREAK');for(let i=0;i<4;i++){const [m,p]=play(true),q=S[Math.min(i,S.length-1)];eq(m,q[0],`第 ${i+1} 连胜铜钱`);eq(p,q[1],`第 ${i+1} 连胜强化`)}
  G.x("OB.push({k:'riddle',x:P.x+200,y:P.y,t:0,l:45,p:0})");G.render();
  const [m,p]=play(false);eq(m,0,'猜错不给');eq(p,0,'猜错不给');eq(G.x('P.hap.streak'),0,'清零');eq(play(true)[0],S[0][0],'重新从第一连胜算');
  ok(play(true)[2].includes(`${S[2]?S[1][0]:0} 铜钱`),'面板写明奖励');
}],
['剪窗花几何：同一条路线永远剪出同一张，存档只存路线，坏路线不报错',()=>{
  const G=G0();G.x(`globalThis.__rt={line:[[-.7,.1],[.7,.1]],loop:Array.from({length:400},(_,i)=>[.55*Math.cos(i/40),.6*Math.sin(i/57)]),still:[[.2,.1]],none:[]}`);
  for(const N of[6,8,12])for(const k of['line','loop','still','none']){
    const code=G.x(`cutPack(${N},__rt.${k})`),u=G.x(`cutUnpack('${code}')`);eq(u.N,N,'份数');ok(code.length<=1+4*G.x('PC_MAX_PT'),'路线要精简：'+code.length);
    const a=G.x(`cutDone(cutUnpack('${code}').pts,${N})`),b=G.x(`cutDone(cutUnpack('${code}').pts,${N})`);
    eq(JSON.stringify(a.shapes),JSON.stringify(b.shapes),'同一张');ok(!/null|NaN/.test(JSON.stringify([a.shapes,a.deco,a.decoDots])),`${N} 份 ${k} 的坐标应都有效`);
    ok(a.shapes.some(q=>q.mine),'应有自己的剪口');ok(G.x('cutName')(a).length>=4,'有名字')}
  const near=G.x("(()=>{const p=cutUnpack(cutPack(8,__rt.loop)).pts,q=__rt.loop;return Math.max(...p.map(a=>Math.min(...q.map(b=>Math.hypot(a[0]-b[0],a[1]-b[1])))))})()");ok(near<.003,'精简后应贴着原路线：'+near);
  const frac=G.x("(()=>{const c=cutDone(cutUnpack(cutPack(8,__rt.loop)).pts,8);let m=0,o=0;for(const s of c.shapes){const a=(s.cut||[]).reduce((x,p)=>x+pcArea(p),0);if(s.mine||s.teeth)m+=a;else o+=a}return m/(m+o)})()");ok(frac>.55,'一半以上应是自己剪的：'+frac);
  for(const bad of[null,7,'','9aaaa','8abc','8ab!d','8'+'a'.repeat(4000)])eq(G.x(`cutUnpack(${JSON.stringify(bad)})`),null,'坏数据');
}],
['剪窗花：走进摊子开剪，整场定住，演完变法阵，清掉小怪、重伤精英，第二次放短版',()=>{
  const G=quiet();G.x("P.wp={};P.need=1e9;T=400;P.th=999;pcState().last=400;P.pc.at=400;P.hap&&(P.hap.plan=[])");steps(G,.1);
  const o=G.x("OB.find(o=>o.k==='papercut')");ok(o,'应摆出摊子');G.render();
  G.x(`for(let i=0;i<30;i++){const e=add('nian',P.x+Math.cos(i)*(60+i*9),P.y+Math.sin(i)*(60+i*9));e.sp=0}`);
  G.x("{const o=OB.find(o=>o.k==='papercut');for(const e of E){e.x+=o.x-P.x;e.y+=o.y-P.y}P.x=o.x;P.y=o.y;EB.push({x:P.x,y:P.y,vx:0,vy:0,r:9,d:50,t:0})}");
  G.x('step(1/60,[0,0]);step(1/60,[0,0])');eq(G.x('pcShow().st'),'lay','开剪');eq(G.x('EB.length'),0,'子弹收走');
  const t0=G.x('T'),hp=G.x('P.hp'),long=G.x('pcShow().long'),k0=G.x('P.kills');ok(long,'第一次放完整演出');G.x('P.ult=100;ult();dash()');eq(G.x('P.ult'),100,'这时放不了大招');
  let n=0,seen=new Set;while(G.x('pcBusy()')&&n++<3000){G.x(`step(1/60,[Math.cos(${n}/40),Math.sin(${n}/40)])`);seen.add(G.x('pcShow().st'));if(n%90===0)G.render()}
  eq([...seen].join(),'lay,cut,snap,lift,shake,open,hold,array','步骤');eq(G.x('T'),t0,'剪和展开时时间不走');eq(G.x('P.hp'),hp,'不掉血');ok(n/60<18,'完整版别太长：'+(n/60).toFixed(1));
  ok(G.x('Math.hypot(P.x-pcShow().x,P.y-pcShow().y)')<1e-6,'回到纸心');eq(G.x('M.cuts.length'),1,'存一张');ok(/^8[0-9a-z]+$/.test(JSON.parse(G.store.nian2).cuts[0]),'写进存档的是路线');
  G.x("globalThis.__el=add('stone',P.x+120,P.y,{el:6,z:2});__el.sp=0;P.labGod=true");steps(G,8);eq(G.x('pcHot()'),false,'应收场');ok(G.x('P.kills')-k0>=25,'小怪应清掉：'+(G.x('P.kills')-k0));
  ok(G.x('__el.hp<__el.mhp*(1-PC.last.elite*.8)&&__el.hp>0'),'精英重伤');ok(G.x('P.dmg.papercut>0'),'记伤害');ok(G.x("SRC.papercut"),'结算有名字');
  steps(G,3);eq(G.x('pcShow()'),null,'散场');G.x('pcStart()');eq(G.x('pcShow().long'),false,'第二次短版');let m=0;while(G.x('pcBusy()')&&m++<3000)G.x('step(1/60,[1,0])');ok(m<n-200,'短版应更短');
}],
['剪窗花：份数跟下雪和龙凤剪走，对年兽只伤一点点，每批都带升级也不打断',()=>{
  const G=quiet();G.x('P.wp={}');const f=()=>{G.x('pcStart()');const n=G.x('pcShow().N');G.x('pcStop()');return n};
  eq(f(),G.x('PC.folds.n'),'平常');G.x("P.wx={k:'snow',t:9}");eq(f(),6,'下雪');G.x('P.evo.scissors=1');eq(f(),12,'龙凤剪');
  G.x("P.wx=null;P.inv=0;pcStart();while(pcBusy())step(1/60,[1,0]);bossIn('boss');BS[0].x=P.x+100;BS[0].y=P.y;BS[0].sp=0;BS[0].cd=1e9;P.labGod=true;P.pend=1");
  steps(G,1);eq(G.x('mode'),'play','法阵时不弹升级');G.x('P.pend=0;E=E.filter(e=>e.boss)');for(let i=0;i<400;i++)G.x('BS[0]&&(BS[0].cd=1e9,BS[0].x=P.x+100,BS[0].y=P.y);step(1/60,[0,0])');
  const q=G.x('BS[0].hp/BS[0].mhp');ok(q>.9&&q<1,'年兽剩血 '+q);
}],
['剪窗花出摊：每局 5:30 以后一次，避开 Boss，不去没损失；守岁隔几分钟再来，每日一局时间固定',()=>{
  const run=(seed,o={})=>{const G=create({seed:1});G.reseed(seed);G.x(`begin(${!!o.daily})`);if(G.x('mode')==='pick')G.x('take(0)');G.x('P.wp={};P.labGod=true;P.th=99;P.fo=99;P.spawn=1e9;P.pend=0');const at=[];let was=false;
    if(o.won)G.x('T=600;P.won=true;P.wonAt=600;P.end={done:{0:1,1:1,2:1},previewed:{},dmNext:0}');
    for(let i=0;i<(o.won?1000:595)*5;i++){G.x('P.q=[];P.pend=0;P.th=999;P.fo=999;E=E.filter(e=>e.boss);P.x+=0;step(.2,[0,0])');if(o.boss&&i===o.boss[0]*5)G.x("bossIn('king');BS[0].sp=0;BS[0].cd=1e9");if(o.boss&&i===o.boss[1]*5)G.x('BS=[];E=[]');const on=G.x("OB.some(o=>o.k==='papercut')");if(on&&!was)at.push(G.x('T'));was=on}return at};
  for(let s=1;s<5;s++){const a=run(s);eq(a.length,1,'只来一次');ok(a[0]>=330&&a[0]<=376,'时间 '+a)}
  const b=run(1,{boss:[320,430]});eq(b.length,1,'Boss 走了再来');ok(b[0]>=430&&b[0]<440,'等 Boss 走：'+b);
  const w=run(1,{won:1});ok(w.length>=3,'守岁时不断有：'+w.length);for(let i=1;i<w.length;i++)ok(w[i]-w[i-1]>=169&&w[i]-w[i-1]<=232,'间隔 '+(w[i]-w[i-1]));
  eq(run(5,{daily:1}).join(),run(99,{daily:1}).join(),'每日一局一样');
}],
['剪窗花存档：最多留几张，旧存档和坏字段能读，练功房不写；结算页有小图；各种换场都干净收场',()=>{
  const cut=G=>G.x("P.pend=0;P.q=[];pcStart();while(pcShow())step(1/30,[Math.sin(P.x),1]),P.pend=0,P.q=[]");
  for(const cuts of[undefined,null,5,['x',3,'8abcd']]){const G=quiet({storage:{nian2:JSON.stringify({money:8,cuts})}});G.x('P.wp={};P.labGod=true;T=20');cut(G);eq(G.x('M.cuts.length'),Array.isArray(cuts)?2:1,'坏的丢掉');eq(JSON.parse(G.store.nian2).money,G.x('M.money'),'进度还在')}
  const G=quiet();G.x('P.wp={};P.labGod=true');for(let i=0;i<8;i++)cut(G);eq(G.x('M.cuts.length'),G.x('PC.keep'),'最多几张');ok(JSON.stringify(G.x('M.cuts')).length<4000,'存档要小');
  G.x('P.pc.pics=[{pic:document.createElement("canvas"),name:"八瓣梅花"}];over(false)');ok(G.els.info.innerHTML.includes('亲手剪的窗花')&&G.els.info.innerHTML.includes('八瓣梅花')&&G.els.info.innerHTML.includes('<img'),'结算小图');
  const L=create({seed:3});L.x('save()');const raw=L.store.nian2;L.x("labSetup();labStart();labOpen('event')");for(const k of['long','short'])ok(L.els.menu.innerHTML.includes(`data-lab="papercut" data-key="${k}"`),'练功房按钮');
  L.x("labDo('papercut','long');labResume()");steps(L,.1);eq(L.x('pcShow().long'),true,'触发');L.x('while(pcBusy())step(1/60,[1,0])');L.x('labToMenu()');eq(L.store.nian2,raw,'不写正式存档');
  const cases={'跨年':G=>G.x("finaleStart('dawn',()=>{})"),'死亡':G=>G.x('over(false)'),'重开':G=>G.x('begin(false)')};
  for(const until of['cut','open','array'])for(const [n,f] of Object.entries(cases)){const H=quiet();H.x(`P.wp={};pcStart();while(pcShow().st!=='${until}')step(1/60,[1,0])`);H.render();f(H);eq(H.x('pcShow()'),null,until+' 遇到'+n);H.render()}
}],
['隔壁村的狮子：一局最多三次，年兽前都碰得上；第一次站着不动也能赢；进度此消彼长',()=>{
  for(let s=1;s<6;s++){const G=start({seed:s});steps(G,.1);const b=G.x('P.bag'),n=G.x('FORT.length');eq(b.slice(0,n).filter(k=>k==='cai').length,3,'年兽前三次采青');eq(b.length,12,'其他奇遇一个不少')}
  const G=quiet();G.x("P.wp={};P.need=1e9;P.labGod=true;OB.push({k:'cai',x:P.x,y:P.y,t:0,l:45,p:0})");let i=0,seen=new Set;while(i++<60*40&&G.x('OB.length')){G.x('P.q=[];P.pend=0;E=E.filter(e=>e.held);const _o=OB[0];P.x=_o.x-40;P.y=_o.y;step(1/60,[0,0])');for(const a of G.x('P.rv.L'))seen.add(a.st);if(i%60===0)G.render()}
  eq(G.x('P.cai'),1,'新手能赢');eq(G.x('P.rv.visits'),1,'来过一次');ok(seen.has('stuck')&&seen.has('ring'),'先被缠住再来抢：'+[...seen]);ok(i/60<16,'别拖太久：'+i/60);
  const H=quiet();H.x("P.wp={};P.labGod=true;rivalForce('visit')");steps(H,1.2);H.x("P.rv.L[0].t=99;P.x+=3000;P.rv.o.p=2");steps(H,3);ok(H.x('P.rv.o.p<2'),'你不在，进度往它那边走');const m=H.x('P.money');for(let k=0;k<1800&&H.x('P.rv.o');k++)H.x('P.pend=0;step(1/60,[0,0])');
  eq(H.x('P.cai'),0,'让它采走');eq(H.x('P.money'),m,'没有别的惩罚');ok(H.x('P.rv.friend'),'让过它就算人情');ok(H.x("P.rv.L[0].st==='bow'"),'晃头');H.render();
}],
['隔壁村的狮子：翻滚撞出圈；它顶人只推开不掉血；撞两回，第三次师徒三头踢馆，赢了多给',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=false;P.hp=P.mhp;rivalForce('visit');P.rv.visits=1;P.rv.friend=true");steps(G,.2);G.x('P.rv.friend=false;P.rv.L[0].t=9;P.x=P.rv.o.x-30;P.y=P.rv.o.y');steps(G,.4);eq(G.x('P.rv.L[0].st'),'ring','进圈');
  G.x('E=[];P.inv=0;P.hp=50;P.rv.L[0].bump=0');let mv=0;for(let i=0;i<60;i++){const x=G.x('P.x');G.x('E=[];step(1/60,[0,0])');mv+=Math.abs(G.x('P.x')-x)}ok(mv>40,'应被顶开 '+mv);eq(G.x('P.hp'),50,'不掉血');
  G.x('{const a=P.rv.L[0];P.x=a.x-20;P.y=a.y;P.dx=1;P.dy=0;P.chg=1;dash()}');steps(G,.6);eq(G.x('P.rv.L[0].st'),'ko','撞飞');ok(G.x('Math.hypot(P.rv.L[0].x-P.rv.o.x,P.rv.L[0].y-P.rv.o.y)>RIV.ring'),'出圈');G.render();
  G.x('P.rv.o.p=7.99;P.rv.o.q=0;P.x=P.rv.o.x;P.y=P.rv.o.y');steps(G,.1);eq(G.x('P.rv.ram'),1,'记一次');eq(G.x('P.rv.friend'),false,'没有人情');
  const H=quiet();H.x("P.wp={};P.labGod=true;P.money=0;rivalForce('gang')");steps(H,1.2);eq(H.x('P.rv.L.length'),3,'三头');ok(H.x('P.rv.gang'),'踢馆');H.render();H.x('P.pend=0;P.money=0;P.rv.o.p=7.99;P.rv.o.q=0;for(const a of P.rv.L)a.x+=500;P.x=P.rv.o.x;P.y=P.rv.o.y;step(1/30,[0,0])');
  eq(H.x('P.money'),25+H.x('RIV.prize.money'),'铜钱更多');eq(H.x('P.pend'),2+H.x('RIV.prize.pend'),'强化更多');H.x('P.pend=0');steps(H,4);eq(H.x('P.rv.L.length'),0,'散了');
}],
['隔壁村的狮子：走近帮它解围算人情，年兽登场它来帮忙但伤害打折；收场不残留；练功房三个按钮',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=true;rivalForce('visit')");steps(G,1.2);eq(G.x('P.rv.L[0].st'),'stuck','第一次必被缠住');eq(G.x('P.rv.grab.length'),G.x('RIV.grab'),'缠住它的');G.render();
  G.x('P.x=P.rv.L[0].x-60;P.y=P.rv.L[0].y;for(const e of P.rv.grab.slice(0,RIV.save))hurt(e,1e9,"item")');steps(G,.05);ok(G.x('P.rv.friend'),'欠你人情');ok(G.x('rivalLine()').includes('来帮你打'),'暂停面板写明');ok(G.x('pauseBoard()').includes('隔壁村的狮子'),'暂停面板有它');
  G.x("OB=[];E=[];T=600;P.rv.last=T;P.pc&&(P.pc.last=T);bossIn('boss')");for(let i=0;i<60*6;i++)G.x('P.pend=0;P.q=[];BS[0].sp=0;BS[0].cd=1e9;BS[0].x=P.x+120;BS[0].y=P.y;E=BS.slice();step(1/60,[0,0])');eq(G.x('P.rv.L[0].st'),'help','跳下来帮忙');
  const a=G.x('BS[0].hp');for(let i=0;i<60*10;i++)G.x('P.pend=0;P.q=[];BS[0].cd=1e9;BS[0].x=P.x+120;BS[0].y=P.y;E=BS.slice();step(1/60,[0,0])');const d=(a-G.x('BS[0].hp'))/G.x('BS[0].mhp');ok(d>.003&&d<.06,'十秒打掉年兽 '+(d*100).toFixed(1)+'%');G.render();
  G.x("finaleStart('dawn',()=>{})");eq(G.x('P.rv.L.length'),0,'演出时收场');
  const L=create({seed:2,storage:{nian2:'{"money":9}'}});L.x("labSetup();labStart();P.labGod=true");for(const k of['visit','gang','help']){L.x("labOpen('event')");ok(L.els.menu.innerHTML.includes(`data-lab="rival" data-key="${k}"`),'按钮');L.x(`labDo('rival','${k}');labResume()`);steps(L,k==='help'?4:2.5);ok(L.x('P.rv.L.length')>0,k+' 应出现');L.render()}
  L.x("labOpen('when');labDo('when','0,1')");eq(L.x('P.rv.L.length'),0,'跳时间收场');L.x('labToMenu()');eq(L.store.nian2,'{"money":9}','不写存档');
}],
['麻将三刻：三张一样就碰（掀小怪、掉铜钱、不碰 Boss），碰够就胡（清小怪、伤精英、多一次强化）',()=>{
  const G=quiet();G.x("P.wp={};happenForce('mj');P.hap.cur.tiles=[];P.hap.cur.next=1e9");
  const three=k=>{for(let i=0;i<3;i++){G.x(`P.hap.cur.tiles.push({x:P.x,y:P.y,k:'${k}',t:0,fall:1})`);G.x('step(0.01,[0,0])')}};
  G.x("globalThis.__a=add('nian',P.x+120,P.y);globalThis.__f=add('nian',P.x+MJ.r+200,P.y);__a.sp=__f.sp=0;__a.dmg=__f.dmg=0;bossIn('xi');BS[0].x=P.x+150;BS[0].y=P.y;BS[0].sp=0;BS[0].cd=1e9;BS[0].dmg=0;globalThis.__h=BS[0].hp;P.money=0");
  three('fa');eq(G.x('P.hap.cur.peng'),1,'碰一次');eq(G.x('P.money'),G.x('MJ.pengCoin'),'碰给铜钱');ok(G.x('__a.hp<__a.mhp'),'近处受伤');ok(G.x('__f.hp===__f.mhp'),'远处不受影响');eq(G.x('BS[0].hp'),G.x('__h'),'Boss 不受影响');G.render();
  G.x("BS=[];E=[];globalThis.__s=add('stone',P.x+300,P.y);globalThis.__e=add('stone',P.x-300,P.y,{el:6,z:2});__s.sp=__e.sp=0;__s.dmg=__e.dmg=0");
  three('bai');G.x('P.money=0;P.pend=0');for(let i=0;i<3;i++){G.x("if(P.hap.cur)P.hap.cur.tiles.push({x:P.x,y:P.y,k:'tong',t:0,fall:1})");G.x('step(0.01,[0,0])')}
  eq(G.x('P.hap.cur'),null,'胡了收场');ok(G.x('__s.hp<=0'),'画面里小怪清掉');ok(G.x('__e.hp>0&&__e.hp<__e.mhp'),'精英只掉血');
  eq(G.x('P.money'),G.x('MJ.pengCoin+MJ.huCoin'),'第三碰加胡的铜钱');eq(G.x('P.pend'),G.x('MJ.huPend'),'胡给强化');ok(G.x('P.hap.hu!=null'),'烟花');G.render();
  ok(G.x('HAPS.mj.d').includes(`${G.x('MJ.sec')} 秒`)&&G.x('HAPS.mj.d').includes(`碰 ${G.x('MJ.need')} 次`),'说明与常量一致');
}],
['麻将三刻：时间到没胡按碰的次数给铜钱，一次没碰也没惩罚；认真捡能胡，随便走走也能碰到',()=>{
  for(const peng of[0,2]){const G=quiet();G.x(`P.wp={};happenForce('mj');P.hap.cur.tiles=[];P.hap.cur.next=1e9;P.hap.cur.peng=${peng};P.money=0`);const hp=G.x('P.hp');steps(G,31);eq(G.x('P.hap.cur'),null,'收场');eq(G.x('P.money'),peng*G.x('MJ.leftCoin'),'安慰铜钱');ok(G.x('P.hp')>=hp,'不扣血')}
  const play=(seed,greedy)=>{const G=quiet({seed});G.x("P.wp={};P.labGod=true;happenForce('mj')");const s=G.x('P.hap.cur');let a=seed;
    while(G.x('P.hap.cur')){let v=[0,0];if(greedy){let d=1e9,q=null;for(const t of s.tiles){const w=(s.hand[t.k]||0),m=Math.hypot(t.x-G.x('P.x'),t.y-G.x('P.y'))-w*60;if(m<d){d=m;q=t}}if(q){const x=q.x-G.x('P.x'),y=q.y-G.x('P.y'),m=Math.hypot(x,y)||1;v=[x/m,y/m]}}
      else{a+=0.02;v=[Math.cos(a*1.3),Math.sin(a*1.3)]}G.x(`P.q=[];P.pend=0;step(0.05,[${v}])`)}return s.peng};
  const g=[],w=[];for(let i=1;i<=40;i++){w.push(play(i,false));if(i<=20)g.push(play(i,true))}
  const hu=g.filter(n=>n>=3).length;ok(hu>=14,'认真捡大多能胡：'+g.join());ok(w.filter(n=>n>=1).length>=16,'随便走走也能碰到：'+w.join());
}],
['会跑的红包：一下打不死，要打中够数；追得上，追上给铜钱和强化；不追就跑掉，不伤人',()=>{
  const G=quiet();G.x("P.wp={};happenForce('hbman');P.money=0;P.hap.cur.cool=0;hurt(P.hap.cur.e,1e9,'item')");steps(G,.05);eq(G.x('P.hap.cur.hits'),1,'一次只算一下');ok(G.x('P.hap.cur.e.hp>0'),'打不死');ok(G.x('RUNNER.sp<1'),'比玩家慢');
  for(let i=0;i<30&&G.x('P.hap.cur');i++){G.x("if(P.hap.cur)hurt(P.hap.cur.e,1e9,'item')");steps(G,.3)}
  eq(G.x('P.hap.cur'),null,'打够收场');ok(G.x('P.money>=RUNNER.coin&&P.money<=RUNNER.coin+RUNNER.sec/RUNNER.drip'),'铜钱 '+G.x('P.money'));eq(G.x('P.pend')+(G.x('mode')==='pick'?1:0),G.x('RUNNER.pend'),'强化');eq(G.x("E.filter(e=>e.k==='hbman').length"),0,'不残留');
  for(let seed=1;seed<=8;seed++){const C=quiet({seed});C.x("P.wp={};happenForce('hbman')");const s=C.x('P.hap.cur');
    for(let i=0;i<22*20&&C.x('P.hap.cur')===s;i++){const x=s.e.x-C.x('P.x'),y=s.e.y-C.x('P.y'),m=Math.hypot(x,y)||1;C.x(`P.q=[];P.pend=0;step(0.05,[${x/m},${y/m}])`)}
    ok(s.hits>=C.x('RUNNER.hits'),`种子 ${seed} 只靠踩应追得上：${s.hits}`)}
  const H=quiet();H.x("P.wp={};happenForce('hbman');P.money=0");const hp=H.x('P.hp');let t=0;while(H.x('P.hap.cur')&&t<30){steps(H,1);t++;H.render()}
  ok(t>=H.x('RUNNER.sec')&&t<=H.x('RUNNER.sec+RUNNER.face')+1.5,'到点跑掉 '+t);eq(H.x('P.pend'),0,'没追到没强化');eq(H.x('P.hp'),hp,'不伤人');eq(H.x("E.filter(e=>e.k==='hbman').length"),0,'不残留');
}],
['小毛贼：偷的有上限、不会偷成负数，打倒双倍还，跑掉只丢偷走的；一局 2 到 3 只，3 分钟以后',()=>{
  for(const [money,want] of[[1000,null],[30,6],[3,0],[0,0]]){const G=quiet();G.x(`P.wp={};side2Force('thief');P.money=${money}`);const q=G.x('P.hap.thief');G.x('P.hap.thief.e.x=P.x+10;P.hap.thief.e.y=P.y');steps(G,.02);
    const got=want??G.x('THIEF.cap');eq(q.got,got,`带 ${money} 被偷`);eq(G.x('P.money'),money-got,'扣掉');ok(G.x('P.money>=0'),'不为负');G.render();
    for(let i=0;i<20&&G.x('P.hap.thief');i++){G.x("if(P.hap.thief)hurt(P.hap.thief.e,1e9,'item')");steps(G,.3)}
    eq(G.x('P.money'),money-got+got*G.x('THIEF.back'),'双倍还');eq(G.x("E.filter(e=>e.k==='thief').length"),0,'不残留')}
  const H=quiet();H.x("P.wp={};side2Force('thief');P.money=100;P.hap.thief.e.x=P.x+10;P.hap.thief.e.y=P.y");steps(H,12);eq(H.x('P.hap.thief'),null,'跑掉');eq(H.x('P.money'),100-H.x('THIEF.cap'),'只丢偷走的');
  const counts=new Set();
  for(let seed=1;seed<=30;seed++){const C=quiet({seed});C.x('P.wp={};P.labGod=true;hapState().plan=[]');const at=[];let last=null;
    for(let i=0;i<599*5;i++){C.x('P.q=[];P.pend=0;P.th=99;P.fo=99;E=E.filter(e=>e.k==="thief");step(0.2,[0,0])');const q=C.x('P.hap.thief');if(q&&q!==last){at.push(C.x('T'));last=q}}
    counts.add(at.length);ok(at[0]>=C.x('THIEF.times[0]')-1&&at.every(t=>t<500),'时间 '+at)}
  eq([...counts].sort().join(),'2,3','只数');
}],
['刮刮乐：夕和石狮王的红包先刮卡再请神明，精英和年兽的照旧；概率文字和常量一致，不倒扣',()=>{
  const G=quiet();G.x('P.wp={}');
  for(const [k,want] of[['xi','scratch'],['king','scratch'],['elite','packet']]){G.x('GEM=[];BS=[];E=[]');G.x(k==='elite'?"die(add('stone',P.x+900,P.y,{el:6}))":`die(Object.assign(bossIn('${k}'),{x:P.x+900,hp:0}))`);eq(G.x("GEM.filter(q=>q.k==='scratch'||q.k==='packet').map(q=>q.k).join()"),want,k+' 掉的红包')}
  G.x("GEM=[{k:'scratch',x:P.x,y:P.y}];E=[];BS=[];P.money=0;P.pend=0");G.render();steps(G,.05);eq(G.els.title.textContent,'开红包！','面板');
  const d=G.x('opts.map(o=>o.d)');eq(d.length,3,'三张');d.forEach((t,i)=>{eq(t,G.x(`scratchTxt(${i})`),'说明由常量拼出');for(const o of G.x(`SCRATCH[${i}].out`))ok(t.includes(`${Math.round(o.p*100)}%`)&&t.includes(`${o.money} 铜钱`),t)});
  for(let i=0;i<3;i++){eq(G.x(`SCRATCH[${i}].out.reduce((a,o)=>a+o.p,0)`),1,'概率和为 1');ok(G.x(`SCRATCH[${i}].out.every(o=>o.money>0)`),'都有奖');
    const n=[];for(let s=0;s<4000;s++)n.push(G.x(`scratchRoll(${s*7919},1,${i})`));for(const o of G.x(`SCRATCH[${i}].out`))ok(Math.abs(n.filter(q=>q===o).length/4000-o.p)<0.03,`实际概率 ${i}`)}
  G.x('take(2)');eq(G.els.title.textContent,'刮刮乐','刮开');ok(G.els.menu.innerHTML.includes('class="hsc'),'卡片');ok(G.x('P.money')>0,'到手铜钱');
  G.x('take(0)');eq(G.els.title.textContent,'请神明','照常请神明');eq(G.x('opts.length'),3,'三位神明');G.x('take(0)');steps(G,.05);ok(G.x('mode')==='play'||G.els.title.textContent==='升级了','回到对局');
}],
['第二批：每日一局两人一样（毛贼时间、刮刮结果）；练功房能触发且不写存档；遇年兽、重开、死亡不残留',()=>{
  const run=(seed,extra)=>{const G=create({seed:1});G.reseed(seed);G.x('begin(true)');if(G.x('mode')==='pick')G.x('take(0)');G.x('P.wp={};P.labGod=true;P.th=99;P.fo=99;P.spawn=1e9;for(let i=0;i<'+extra+';i++)rn.up()');
    const log=[];let last=null;for(let i=0;i<599*5;i++){G.x('P.q=[];P.pend=0;E=E.filter(e=>e.k==="thief"||e.k==="hbman");step(0.2,[0,0])');const q=G.x('P.hap.thief');if(q&&q!==last){log.push(G.x('T').toFixed(1));last=q}}
    return log.join()+'|'+[1,2].map(n=>[0,1,2].map(i=>G.x(`scratchRoll(P.hap.seed,${n},${i}).money`)))};
  eq(run(5,0),run(777,9),'每日一局');
  const raw=JSON.stringify({money:9}),L=create({seed:2,storage:{nian2:raw}});L.x('labSetup();labStart();P.labGod=true;P.pend=0;P.q=[]');
  for(const k of['mj','hbman','thief','scratch']){L.x("labOpen('event')");ok(L.els.menu.innerHTML.includes(`data-lab="happen" data-key="${k}"`),'按钮 '+k);L.x(`labDo('happen','${k}')`);L.x('labResume()');steps(L,.3);L.render();
    if(k==='thief')ok(L.x('P.hap.thief'),'毛贼');else if(k==='scratch'){eq(L.els.title.textContent,'开红包！','练功房开刮');L.x('take(0)');L.x('take(0)');L.x('take(0)')}else eq(L.x('P.hap.cur.k'),k,'触发')}
  L.x('labToMenu()');eq(L.store.nian2,raw,'正式存档不变');
  const cases={'年兽':G=>{G.x("bossIn('boss')");steps(G,.1)},'跨年':G=>G.x("finaleStart('dawn',()=>{})"),'死亡':G=>G.x('P.inv=0;ouch(9999)'),'重开':G=>G.x('begin(false)')};
  for(const k of['mj','hbman','thief'])for(const[n,f]of Object.entries(cases)){const G=quiet();G.x(k==='thief'?"P.wp={};side2Force('thief')":`P.wp={};happenForce('${k}')`);steps(G,.3);f(G);
    eq(G.x('P.hap&&P.hap.cur||null'),null,`${k} 遇到${n}`);eq(G.x('P.hap&&P.hap.thief||null'),null,`${k} 遇到${n}`);eq(G.x("E.filter(e=>e.k==='thief'||e.k==='hbman').length"),0,`${k} 遇到${n} 场上`);G.render()}
}],
['立个 flag：新玩家看不到，打过一局才有；选了才记，每日一局和练功房没有；旧存档和坏值不报错',()=>{
  const G=create({seed:1});G.x('menu()');const btn=(g,t)=>g.els.acts.children.some(b=>b.textContent===t);ok(!btn(G,'立个 flag'),'新玩家不显示');ok(btn(G,'收拜年帖'),'收帖入口');
  G.x("M.flag='noroll'");G.x('begin(false)');eq(G.x('P.flag'),'','新玩家不带 flag');
  const H=create({seed:1,storage:{nian2:JSON.stringify({best:{0:{t:60,k:3,w:0}},flag:'<img>'})}});H.x('menu()');ok(btn(H,'立个 flag'),'坏值当没选');
  H.click('立个 flag');for(const f of Object.values(H.x('FLAGS')))ok(H.els.menu.innerHTML.includes(f.n),'列出 '+f.n);ok(Object.keys(H.x('FLAGS')).length>=8,'至少 8 个');
  H.x("$('menu').onclick({target:{closest:()=>({dataset:{flag:'noroll'}})}})");eq(H.x('M.flag'),'noroll','选中');ok(btn(H,'flag 已立'),'主菜单看得出');eq(JSON.parse(H.store.nian2).flag,'noroll','存档');
  H.x('begin(false)');eq(H.x('P.flag'),'noroll','普通局带上');H.x('menu()');H.x('begin(true)');eq(H.x('P.flag'),'','每日一局没有');
  H.x('labSetup();labStart()');ok(!H.x('P.flag'),'练功房没有');
}],
['立个 flag：做到了按难度多给一次压岁钱，没做到不扣并写 flag 倒了；暂停里说清状态',()=>{
  const run=(flag,df,before)=>{const G=quiet({df,storage:{nian2:JSON.stringify({best:{0:{t:60,k:3,w:0}},flag,money:500})}});eq(G.x('P.flag'),flag,'带上');G.x('M.ach={win:1,hard:1,night:1,noroll:1,one:1,cai:1,win2:1};P.money=0');if(before)G.x(before);return G};
  for(const df of[0,1,2]){const G=run('noroll',df);G.x('pause()');ok(G.els.menu.innerHTML.includes('立的 flag')&&G.els.menu.innerHTML.includes('通关时见分晓'),'暂停里看得到');G.x('pause()');
    G.x('P.won=true;T=600;over(true)');const bonus=G.x(`Math.round(FLAG.money[2]*DF[${df}].coin)`),pay=Math.round((600/12)*G.x(`DF[${df}].coin`));
    eq(G.x('M.money'),500+pay+bonus,'压岁钱');ok(G.els.info.innerHTML.includes(`做到了，多拿 ${bonus} 压岁钱`),'结算写着');
    G.x('settle(false);settle(false)');eq(G.x('M.money'),500+pay+bonus,'只给一次')}
  const N=run('noroll',0,'P.rolls=1');N.x('pause()');ok(N.els.menu.innerHTML.includes('已经翻过跟头了'),'说清做不到了');N.x('pause();P.won=true;T=600;over(true)');eq(N.x('M.money'),550,'不扣也不给');ok(N.els.info.innerHTML.includes('flag 倒了'),'倒了');
  const D=run('healthy',0,'T=100;P.hp=1');D.x('over(false)');ok(D.els.info.innerHTML.includes('flag 倒了'),'倒下算倒了');ok(D.x('M.money>=500'),'不扣');
  // 通关时没做到的，接着守岁再翻滚也不会翻盘；做到了的，之后翻滚也不收回
  const K=run('noroll',0,'P.won=true;T=600');K.x('over(true)');const m=K.x('M.money');K.x('P.rolls=9;settle(false)');ok(K.els.info.innerHTML.includes('做到了'),'仍算做到');eq(K.x('P.flagRes'),'ok','定了');
  for(const [k,set] of[['reach','T=BOSS_AT'],['rolls','P.rolls=FLAG.rolls'],['eat','P.eat=FLAG.eat'],['cai','P.cai=FLAG.cai']]){const G=run(k,0,set);G.x('over(false)');eq(G.x('P.flagRes'),'ok',k+' 倒下也算');ok(G.x('P.flagGot>0'),k);}
  const O=run('one',0,"P.wp={cracker:3};P.maxW=1;P.won=true");O.x('over(true)');eq(O.x('P.flagRes'),'ok','一件武器');
  for(let seed=1;seed<=12;seed++){const C=quiet({seed,storage:{nian2:JSON.stringify({best:{0:{}},flag:'cai'})}});ok(C.x("P.bag.slice(0,9).filter(k=>k==='cai').length>=FLAG.cai"),'采青够挂 3 次');
    C.x('P.fo=9;OB=[];pause()');ok(C.els.menu.innerHTML.includes('剩下的青不够采了'),'采不够了要说')}
  const G=run('nogod',0);G.x('gods()');eq(G.x('opts.length'),3,'三位');G.click('守住 flag');eq(G.x('mode'),'play','不请也能走');G.x('P.won=true;over(true)');eq(G.x('P.flagRes'),'ok','没请神');
  const Y=run('nogod',0);Y.x('gods()');Y.x('take(0)');Y.x('P.won=true;over(true)');eq(Y.x('P.flagRes'),'no','请了就倒');
}],
['剩菜：倒下时地上的食物最多留三样，下一局摆在身边；改时钟和坏存档不出错；每日一局不带不存',()=>{
  const G=quiet();G.x("GEM=[];for(const k of['dumpling','laba','candy','wine','horse','shield'])GEM.push({k,x:P.x+999,y:P.y});over(false)");
  const f=JSON.parse(G.store.nian2).left.f;eq(f.length,3,'最多三样');ok(f.every(o=>G.x('FOOD')[o.k]&&o.d===G.x('dayNum()')),'只留食物，记日子');
  const H=quiet({storage:G.store});eq(H.x('P.left.length'),3,'下一局摆出来');ok(H.x("P.left.every(o=>o.st===0&&Math.hypot(o.x-P.x,o.y-P.y)>84)"),'摆在附近但不会自己吸走');H.render();
  H.x('P.left=[P.left[0]];GEM=[];over(false)');eq(JSON.parse(H.store.nian2).left.f.length,1,'没吃的接着留');
  const load=(f)=>{const o=quiet({storage:{nian2:JSON.stringify({money:7,left:{f}})}});o.render();return o};
  const today=G.x('dayNum()'),st=d=>load([{k:'dumpling',d}]).x('P.left[0].st');
  eq(st(today),0,'当天');eq(st(today-1),1,'隔天');eq(st(today-G.x('LEFT.legsAt')+1),1,'第三天');eq(st(today-G.x('LEFT.legsAt')),2,'长腿');eq(st(today+400),0,'时钟往回改，当今天');
  const Fu=load([{k:'dumpling',d:today+400}]);Fu.x('GEM=[];over(false)');eq(JSON.parse(Fu.store.nian2).left.f[0].d,today,'将来的日期改回今天');
  for(const bad of[null,5,'x',{},{f:'x'},{f:[null,1,{k:'__proto__',d:1},{k:'dumpling',d:'a'},{k:'dumpling',d:1.5},{k:'<img>',d:3},{k:'bomb',d:3}]}]){const o=quiet({storage:{nian2:JSON.stringify({money:7,left:bad})}});eq(o.x('P.left.length'),0,'坏数据 '+JSON.stringify(bad));eq(o.x('M.money'),7,'别的进度还在');o.x('over(false)')}
  const raw={nian2:JSON.stringify({left:{f:[{k:'laba',d:today}]}})},D=create({seed:1,storage:raw});D.x('begin(true)');ok(!D.x('P.left'),'每日一局不带');D.x('take(0);GEM=[{k:"candy",x:9999,y:0}];over(false)');eq(JSON.stringify(JSON.parse(D.store.nian2).left.f),JSON.stringify([{k:'laba',d:today}]),'每日一局不改剩菜');
  const L=create({seed:1,storage:raw});L.x('labSetup();labStart()');ok(!L.x('P.left'),'练功房不带');L.x('labToMenu()');eq(L.store.nian2,raw.nian2,'练功房不写存档');
}],
['剩菜：当天照常吃；隔几天打折不伤人；放久的长腿逃跑，追上给好处，不追就跑没影',()=>{
  const load=(k,age)=>{const G=quiet();G.x(`P.wp={};M.left={f:[{k:'${k}',d:dayNum()-${age}}]};leftSpawn();P.hp=10`);return G},eat=G=>{G.x('P.left[0].x=P.x;P.left[0].y=P.y');steps(G,.02);eq(G.x('P.left.length'),0,'吃掉了')};
  let G=load('dumpling',0);eat(G);ok(Math.abs(G.x('P.hp')-40)<1,'当天回 30');
  G=load('dumpling',2);G.x("add('nian',P.x+60,P.y)");eat(G);ok(Math.abs(G.x('P.hp')-10-G.x('LEFT.dumplingHeal'))<1,'煎饺打折');ok(G.x('LEFT.dumplingHeal')<30,'比原来少');
  for(const k of['laba','candy','wine','cake']){G=load(k,2);eat(G);const t=G.x(`P.bf.${k}`);ok(t>0&&t<G.x(`DUR.${k}`),k+' 时间打折 '+t);ok(G.x('P.hp')>=10,'不伤人')}
  G=load('cake',9);G.render();const d0=G.x('LEFT.scare')-20;G.x(`P.left[0].x=P.x+${d0};P.left[0].y=P.y`);steps(G,1);ok(G.x('Math.hypot(P.left[0].x-P.x,P.left[0].y-P.y)')>d0+15,'见人就跑');ok(G.x('LEFT.sp<1'),'追得上');
  const m=G.x('P.money');eat(G);ok(G.x('P.money')>=m+G.x('LEFT.coin'),'铜钱');ok(G.x('P.hp>10'),'回血');eq(G.x('P.leftCaught'),1,'记下');
  G=load('wine',9);const hp=G.x('P.hp');for(let i=0;i<60*30&&G.x('P.left.length');i++){G.x('if(P.left.length){P.left[0].x=P.x+60;P.left[0].y=P.y}');G.x('step(1/60,[0,0])')}eq(G.x('P.left.length'),0,'跑没影');ok(G.x('P.hp')>=hp,'不伤人');G.x('GEM=[];over(false)');eq(JSON.parse(G.store.nian2).left.f.length,0,'跑掉的不再留');
}],
['守岁简报：三到五条、不重复；什么都没发生就不提电话麻将春联；发生了才写',()=>{
  const special=['phoneSave','phoneTalk','phoneMiss','mjHu','mjPeng','mjNone','cpFull','cpPair','cpHalf','cpNone','thiefBack','thiefGot','runner','runnerGone','train','rain','leftRun','leftAte','eat','cai','evo','mood','card','flagOk','flagNo','god','manyGods','ridGood','ridBad','ridOne','manyRoll','roll','rich','scared','beat','bossdead'];
  const G=quiet();G.x('T=30;P.money=50;P.kills=0;P.rolls=0;P.wp={}');let ids=G.x("briefItems('dead').map(o=>o.id)");ok(ids.length>=2,'至少有结局和等级');ok(!ids.some(k=>special.includes(k)),'没发生的不写：'+ids);
  G.x('P.kills=12');ids=G.x("briefItems('dead').map(o=>o.id)");ok(ids.length>=3&&ids.length<=5,'三到五条 '+ids);
  const facts=[['P.hap={had:{phone:1},call:null}','phoneMiss'],['P.hap={had:{},call:2}','phoneTalk'],['P.hap={had:{},call:2,used:true}','phoneSave'],['P.mjHu=1','mjHu'],['P.mjPeng=2','mjPeng'],['P.hap={had:{mj:1}}','mjNone'],
    ["cpSet('u','run',1);cpSet('l','fire',1)",'cpPair'],["cpSet('u','run',1);cpSet('l','fire',1);cpSet('b','twice')",'cpFull'],["cpSet('u','run',1)",'cpHalf'],['P.cp.drops=1;T=200','cpNone'],['P.thiefBack=1','thiefBack'],['P.thiefGot=9','thiefGot'],['P.hbCaught=1','runner'],['P.hbGone=1','runnerGone'],
    ['P.hap={had:{train:1}}','train'],['P.hap={had:{rain:1}}','rain'],["P.leftCaught=1;P.leftName='长腿的饺子'",'leftRun'],["P.leftAte=1;P.leftName='回锅煎饺'",'leftAte'],['P.eat=12','eat'],['P.cai=2','cai'],["P.gods=['mazu']",'god'],['P.ridOk=3','ridGood'],['P.ridNo=1','ridBad'],['P.rolls=88','manyRoll'],['P.money=300','rich'],["P.money=2",'broke'],['P.moodOn=true','mood']];
  for(const [set,id] of facts){let hit=false;for(let k=0;k<40&&!hit;k++){const C=quiet();C.x(`P.wp={};T=30;P.money=50;P.lv=${k+1};P.kills=${k*7+3};${set}`);const it=C.x("briefItems('dead')");ok(it.length>=3&&it.length<=5,'条数');eq(new Set(it.map(o=>o.id)).size,it.length,'不重复');ok(it.every(o=>o.t&&!/undefined|NaN|\[object/.test(o.t)),'文字 '+it.map(o=>o.t));hit=it.some(o=>o.id===id)}ok(hit,'该写的没写出来 '+id)}
  const texts=new Set();for(let k=0;k<30;k++){G.x(`P.kills=${100+k*13};P.lv=${5+k%9};T=${200+k*7}`);G.x("briefItems('dead')").forEach(o=>texts.add(o.id+o.t))}ok(texts.size>=12,'句式会换 '+texts.size);
}],
['守岁简报：谁打倒的照实写；结算页原有的成绩和按钮都在',()=>{
  const G=quiet();G.x("P.wp={};const e=add('bat',P.x,P.y);P.inv=0;P.hp=1;grid.clear();enemies(1/60)");eq(G.x('mode'),'over','倒下');eq(G.x('P.hitBy'),'bat','记下');ok(G.els.menu.innerHTML.includes('守岁简报')&&G.els.menu.innerHTML.includes('纸蝙蝠'),'写着纸蝙蝠');
  for(const t of['坚持时间','击退','等级','压岁钱'])ok(G.els.info.innerHTML.includes(t),'成绩 '+t);for(const t of['再来一局','回主菜单'])ok(G.els.acts.children.some(b=>b.textContent===t),'按钮 '+t);
  const H=quiet();H.x("P.wp={};bossIn('boss');BS[0].hp=BS[0].mhp*.069;P.inv=0;ouch(1e6,1,'bullet')");ok(H.els.menu.innerHTML.includes('7%'),'年兽剩多少血');
  const W=quiet();W.x("P.wp={};P.won=true;P.nianAway=1;over(true)");eq(W.x("briefItems('win')[0].id"),'scared','吓跑');W.x('P.nianAway=0');eq(W.x("briefItems('win')[0].id"),'beat','打赢');
  const L=create({seed:1});L.x('labSetup();labStart();over(false)');ok(!L.els.menu.innerHTML.includes('守岁简报')&&!L.els.menu.innerHTML.includes('card-box'),'练功房没有');
}],
['拜年帖：每种组合都能来回；抄错一个字、乱填、恶意内容只给提示不报错',()=>{
  const G=create({seed:1}),W=G.x('CARD_W'),D=G.x('CARD_G');eq(W.join(),G.x('Object.keys(WP).join()'),'武器白名单齐全');eq(D.slice(1).join(),G.x('Object.keys(GOD).join()'),'神明白名单齐全');
  const codes=new Set();for(const w of W)for(const g of D){const c=G.x(`cardCode('${w}','${g}')`);ok(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/.test(c),c);codes.add(c);const r=G.x(`cardParse('《年兽来了》拜年帖口令：${c.toLowerCase()} ')`);eq(r.w,w,c);eq(r.g,g,c)}
  eq(codes.size,W.length*D.length,'不撞码');
  const parse=s=>G.x(`cardParse(${JSON.stringify(s)})`),ABC=G.x('CARD_ABC');
  for(const c of[...codes].slice(0,12)){const s=c.replace('-','');for(let i=0;i<6;i++)for(const ch of ABC)if(ch!==s[i])ok(parse(s.slice(0,i)+ch+s.slice(i+1)).err,'改一个字应认不出 '+c)}
  for(const s of['',' ','ABC','ABCDEFG','<img src=x onerror=alert(1)>','__proto__','constructor','{"w":"gong"}','拜年快乐','0O1IL0','A'.repeat(1e5)]){const r=parse(s);ok(r.err&&!r.w,'应拒绝 '+s.slice(0,30));ok(!r.err.includes('<'),'提示不带输入内容')}
  for(const s of['null','undefined','123','({})'])ok(G.x(`cardParse(${s})`).err,s);
  let pass=0,a=7;for(let i=0;i<3000;i++){let s='';for(let k=0;k<6;k++){a=(a*48271)%2147483647;s+=ABC[a%31]}if(!parse(s).err)pass++}ok(pass<10,'乱填蒙对的太多 '+pass);
  G.x("menu('card')");G.x("$('cardin').value='<b>oops</b>'");G.click('带着它开局');eq(G.x('mode'),'menu','不开局');ok(!G.els.cardmsg.textContent.includes('oops'),'不回显');
}],
['拜年帖：带帖开局拿到武器和神明，年兽多一成血，结算注明；每日一局和练功房不能用不能生成',()=>{
  const G=create({seed:1}),code=G.x("cardCode('gong','mazu')");G.x('menu()');G.click('收拜年帖');G.x(`$('cardin').value='${code}'`);G.click('带着它开局');
  eq(G.x('P.wp.gong'),1,'带上铜锣');eq(G.x('P.rev'),1,'妈祖');ok(G.x("!opts.some(o=>o.k==='gong')"),'起手不重复给');G.x('take(0)');eq(G.x('Object.keys(P.wp).length'),2,'两件');eq(G.x('P.maxW'),2,'记两件');
  const hp=b=>G.x(`bossIn('${b}',1).hp`);const card=hp('boss'),xi=hp('xi');G.x('P.card=null;BS=[]');const base=hp('boss');ok(Math.abs(card/base-1.1)<1e-9,'年兽一成 '+card/base);eq(xi,hp('xi'),'别的 Boss 不变');
  G.x(`P.card={w:'gong',g:'mazu'};P.gods=['laotian'];P.dmg={gong:999};P.wp.cracker=1;over(false)`);ok(G.els.info.innerHTML.includes('拜年帖'),'结算注明');ok(G.x('M.best[0].k')>=0,'照常算成绩');
  const made=G.els.menu.innerHTML.match(/id="cardout" readonly value="([A-Z0-9-]+)"/)[1];const r=G.x(`cardParse('${made}')`);eq(r.w,'gong','伤害最高的武器');eq(r.g,'laotian','最后请的神明');
  G.x("$('menu').onclick({target:{closest:()=>({dataset:{copy:'1'}})}})");eq(G.x('mode'),'over','点复制不跳走');
  G.x('begin(false)');ok(!G.x('P.card'),'只用一局');
  G.x('take(0);begin(true)');ok(!G.x('P.card'),'每日一局没有');G.x('take(0);over(false)');ok(!G.els.menu.innerHTML.includes('card-box'),'每日不生成');ok(G.els.menu.innerHTML.includes('守岁简报'),'每日有简报');
  const S=create({seed:3,storage:{nian2:JSON.stringify({ch:'smith',own:{lion:1,smith:1}})}});S.x("begin(false,{w:'thunder',g:'huang'})");eq(S.x('P.wp.thunder+P.wp.ironI'),2,'铁花匠两件都在');ok(S.x("AL.filter(a=>a.k==='guard').length>0"),'皇上护驾');
}],
['拜年帖：铁花匠带财神帖开局，财神送的强化不丢',()=>{
  const G=create({seed:5});G.x("M.ch='smith';M.chs={...(M.chs||{}),smith:1};begin(false)");const a=G.x('P.ch'),p=G.x('P.pend');G.x("begin(false,{w:'gong',g:'caishen'})");
  eq(a,'smith','角色');ok(G.x('P.pend')>p,'应比不带帖多一次强化');eq(G.x('P.wp.ironI'),1,'自带铁花');eq(G.x('P.wp.gong'),1,'帖里的武器');
}],
['糖葫芦串：默认能拿，小怪串起来拖着走、到头甩爆；精英串不起来但受伤，Boss 只受伤；说明和数值一致',()=>{
  const G=quiet();eq(G.x('haveW("skewer")'),true,'默认可拿');eq(G.x('WP.skewer.pair'),'rope','搭档红绳');
  G.x("P.wp={skewer:1};P.cd={skewer:0};P.dx=1;P.dy=0;globalThis.__n=add('nian',P.x+100,P.y);__n.hp=__n.mhp=1e6;globalThis.__e=add('stone',P.x+130,P.y,{el:6,z:2});bossIn('xi');BS[0].x=P.x+170;BS[0].y=P.y;BS[0].cd=1e9;__n.sp=__e.sp=BS[0].sp=0;__n.dmg=__e.dmg=BS[0].dmg=0");
  const x0=G.x('__n.x');steps(G,.45);ok(G.x('__n.skw>T-0.1'),'小怪应串在签子上');ok(G.x('__n.x')>x0+20,'被拖着走');G.render();
  ok(!G.x('__e.skw'),'精英串不起来');ok(G.x('__e.hp<__e.mhp'),'精英受伤');ok(!G.x('BS[0].skw'),'Boss 串不起来');ok(G.x('BS[0].hp<BS[0].mhp'),'Boss 受伤');
  G.x('P.cd.skewer=1e9');steps(G,1);ok(!G.x('B.length'),'签子收场');ok(!(G.x('__n.skw')>0),'松开');ok(G.x('__n.mhp-__n.hp')>G.x('WP.skewer.dmg[0]'),'甩爆伤害');
  for(let i=1;i<6;i++){const u=G.x(`WP.skewer.up[${i-1}]`),n=G.x(`WP.skewer.num[${i}]-WP.skewer.num[${i-1}]`),c=G.x(`WP.skewer.cap[${i}]-WP.skewer.cap[${i-1}]`);
    ok(n?u.includes(`多 ${n} 根签子`):!u.includes('根签子'),'签子 '+u);ok(c?u.includes(`多串 ${c} 只`):!u.includes('多串'),'只数 '+u)}
  ok(G.x('WP.skewer.ed').includes(`${G.x('SKEWER.n')} 根`)&&G.x('WP.skewer.ed').includes(`${G.x('SKEWER.cap')} 只`),'进化说明');
  // 签子凭空没了（清场、年兽登场），小怪不会一直僵着
  const H=quiet();H.x("P.wp={skewer:1};P.cd={skewer:0};globalThis.__n=add('nian',P.x+80,P.y);__n.hp=__n.mhp=1e6");steps(H,.3);ok(H.x('__n.skw>0'),'串上');H.x('B=[];P.wp={};P.inv=1e9');const a=H.x('__n.x');steps(H,.5);ok(H.x('__n.x')<a,'继续走过来');
}],
['两种进化：满级有搭档时两张卡一起给、选了就定下；面板、结算、简报、图鉴、练功房都认得第二种',()=>{
  for(const k of ['cracker','firework'])for(const e of [1,2]){const G=quiet();G.x(`P.wp={${k}:6};P.ps={[WP.${k}.pair]:1};setOpts(roll())`);
    const os=G.x(`opts.filter(o=>o.evo)`);eq(os.map(o=>o.evo).join(),'1,2','两张进化卡');eq(os.map(o=>o.n).join(),G.x(`[WP.${k}.ev,WP.${k}.ev2].join()`),'名字');
    G.x(`opts.find(o=>o.evo===${e}).go()`);eq(G.x(`P.evo.${k}`),e,'选定');G.x('setOpts(roll())');eq(G.x('opts.filter(o=>o.evo).length'),0,'不再给');
    const n=G.x(`evoName('${k}',${e})`),other=G.x(`evoName('${k}',${3-e})`);G.x(`P.dmg={${k}:100}`);
    const board=G.x('pauseBoard()');ok(board.includes(`<b>${n}</b>`)&&board.includes(G.x(`evoDesc('${k}',${e})`)),'暂停面板 '+n);
    eq(G.x('dmgs()').at(-1)[0],n,'结算');G.x('T=300;P.kills=0;P.wp={'+k+':6}');let hit=false;for(let i=0;i<40&&!hit;i++){G.x('P.lv='+(i+1));const t=G.x("briefItems('dead')").map(o=>o.t).join();ok(!t.includes(other),'简报写错 '+t);hit=t.includes(n)}ok(hit,'简报 '+n)}
  const G=quiet();G.x("P.wp={cracker:6,firework:6};P.ps={clock:1,bowl:1};setOpts(roll())");eq(G.x('opts.filter(o=>o.evo).length'),2,'两组放不下时整组给，不拆开');
  G.x("P.wp={skewer:6,cracker:6};P.ps={clock:1,rope:1};setOpts(roll())");eq(G.x('opts.filter(o=>o.evo).length'),3,'一组加一张');
  ok(G.x('dexHtml(true)').includes('或一挂鞭')&&G.x('dexHtml(true)').includes('或窜天猴'),'图鉴');
  const L=create({seed:1});L.x("labSetup();labDo('wp','cracker',6);labDo('evo','cracker',2)");const on=()=>[...L.els.menu.innerHTML.matchAll(/data-key="cracker" data-ev="(\d)" checked/g)].map(m=>m[1]).join();eq(on(),'2','只勾一挂鞭');const tick=(ev,c)=>L.x(`labMenuChange({target:{dataset:{lab:'evo',key:'cracker',ev:'${ev}'},checked:${c}}})`);tick(1,true);eq(on(),'1','换成满堂红，另一个取消');tick(1,false);eq(on(),'','再点一下取消');tick(2,true);L.x('labStart()');eq(L.x('P.evo.cracker'),2,'开练带上');
  L.x("labOpen('config');labDo('evo','cracker',1)");eq(L.x('P.evo.cracker'),1,'局内换');L.x("labDo('evo','cracker',0)");eq(L.x('P.evo.cracker'),undefined,'取消');L.x("labDo('evo','cracker',2)");
  const L2=create({seed:2,storage:L.store});L2.x('labSetup()');eq(L2.x('labCfg.evo.cracker'),2,'记住');
}],
['一挂鞭：爆竹照常发射，走过的路铺引线，几秒后从起点一路炸到脚下',()=>{
  const G=quiet();G.x("P.wp={cracker:6};P.evo={cracker:2};P.labGod=true;globalThis.__a=add('stone',P.x+30,P.y+60);__a.sp=0;__a.hp=__a.mhp=1e7");
  const walk=(sec)=>{for(let i=0;i<sec*60;i++)G.x('P.cd.cracker=1e9;step(1/60,[1,0])')};
  const d0=G.x('FUSE.delay');walk(d0*.8);ok(G.x('P.fuse.p.length>5&&!P.fuse.lit'),'先铺线');eq(G.x('__a.hp'),1e7,'还没炸');G.render();
  walk(d0*.5);ok(G.x('__a.hp<1e7'),'从起点炸起');let done=false;for(let i=0;i<60*8&&!done;i++){G.x('step(1/60,[0,0])');done=G.x('!P.fuse.p.length&&!P.fuse.lit')}ok(done,'炸到脚下收场');
  ok(G.x('P.dmg.cracker>0'),'算爆竹的伤害');G.x("P.cd={cracker:0};E=[];add('nian',P.x+200,P.y)");G.x('step(1/60,[0,0])');eq(G.x("B.filter(b=>b.k==='cracker').length"),G.x('WP.cracker.num[5]'),'爆竹照常发射');
}],
['窜天猴：先往上窜，再俯冲追最近的精英或 Boss，没有就追血最多的妖怪',()=>{
  const G=quiet();G.x("P.wp={firework:6};P.evo={firework:2};globalThis.__w=add('nian',P.x+60,P.y);globalThis.__h=add('stone',P.x-200,P.y);__w.sp=__h.sp=0");
  eq(G.x('monkeyTarget(P.x,P.y)===__h'),true,'血最多');G.x("globalThis.__e=add('nian',P.x+200,P.y+100,{el:6});__e.sp=0");eq(G.x('monkeyTarget(P.x,P.y)===__e'),true,'精英优先');
  G.x("bossIn('xi');BS[0].x=P.x;BS[0].y=P.y-150;BS[0].cd=1e9;BS[0].sp=0");eq(G.x('monkeyTarget(P.x,P.y)===BS[0]'),true,'更近的 Boss');
  G.x('P.cd={firework:0};weapons(1/60,P)');eq(G.x("B.filter(b=>b.k==='monkey').length"),G.x('MONKEY.n'),'只数');eq(G.x("B.filter(b=>b.k==='firework').length"),0,'不再放普通烟花');
  const y0=G.x('B[0].y');for(let i=0;i<9;i++)G.x('bullets(1/60)');ok(G.x('B[0].y')<y0-30,'先上天');G.render();
  const hp=G.x('BS[0].hp');for(let i=0;i<120;i++)G.x('grid.clear();bullets(1/60)');ok(G.x('BS[0].hp')<hp,'扎到 Boss');eq(G.x("B.filter(b=>b.k==='monkey').length"),0,'收场');
}],
['鞭炮串：爆炸或火系碰到才点着，一串接一串，只伤妖怪；数量有上限，开局和年兽战不挂',()=>{
  const G=quiet();G.x("P.wp={};P.labNoSpawn=true;fcList().push({x:P.x+40,y:P.y,a:0,lit:0},{x:P.x+110,y:P.y,a:0,lit:0},{x:P.x+600,y:P.y,a:0,lit:0});globalThis.__n=add('nian',P.x+120,P.y);__n.sp=0;__n.hp=__n.mhp=1e6");
  const hp=G.x('P.hp');steps(G,.3);eq(G.x('P.fcs.filter(s=>s.lit).length'),0,'不碰不响');G.render();G.x("boom(P.x+20,P.y,30,1,'item')");eq(G.x('P.fcs.filter(s=>s.lit).length'),1,'爆炸点着');
  steps(G,2);eq(G.x('P.fcs.length'),1,'接着炸，远的没事');ok(G.x('__n.hp<__n.mhp'),'伤妖怪');eq(G.x('P.hp'),hp,'不伤人');ok(G.x('P.dmg.string>0'),'单独记账');
  G.x("globalThis.__q=add('nian',P.x+900,P.y);__q.hp=__q.mhp=1e6;__q.fc=1;hurt(__q,1,'gong')");eq(G.x('__q.fc'),1,'铜锣点不着');G.x("hurt(__q,1,'ironI')");eq(G.x('__q.fc'),0,'铁花点着');ok(G.x('P.fcs.some(s=>s.lit)'),'串掉下来响');
  const H=quiet({seed:3});H.x("P.wp={};P.labGod=true;P.spawn=0.1;for(let i=0;i<20;i++)add('nian',P.x+100+i*9,P.y)");H.x('T=FCS.first-20');steps(H,5);eq(H.x('(P.fcs||[]).length'),0,'开局不挂');
  H.x('P.spawn=1e9;T=FCS.first+1;E.forEach(e=>{e.sp=0;e.hp=1e9})');let m=0,c=0;for(let i=0;i<40;i++){steps(H,2.5,1/20);H.x('E.forEach(e=>e.sp=0)');m=Math.max(m,H.x('(P.fcs||[]).filter(s=>!s.lit).length'));c=Math.max(c,H.x('E.filter(e=>e.fc).length'))}
  ok(m>0&&m<=H.x('FCS.max'),'地上上限 '+m);ok(c>0&&c<=H.x('FCS.carriers'),'身上上限 '+c);H.render();
  const N=quiet();N.x("P.labGod=true;T=200;bossIn('boss');P.fcAt=0");steps(N,.3);eq(N.x('(P.fcs||[]).length'),0,'年兽战不挂');
}],
['雷符电网：有连锁身手才结网，路过受伤，等级越高越久越疼',()=>{
  const run=L=>{const G=quiet();G.x(`P.wp={};P.sk={chain:${L}};globalThis.__n=add('nian',P.x+100,P.y);__n.sp=__n.dmg=0;__n.hp=__n.mhp=1e6;netAdd([[P.x+100,P.y-80],[P.x+100,P.y+80]],100)`);if(!L)return G.x('(P.nets||[]).length');const l=G.x('P.nets[0].l'),d=G.x('P.nets[0].d');G.render();steps(G,2);ok(G.x('__n.hp<__n.mhp'),'路过受伤');eq(G.x('P.nets.length'),0,'短暂');return[l,d]};
  eq(run(0),0,'没连锁不结网');const a=run(1),b=run(3);ok(b[0]>a[0]&&b[1]>a[1],'随连锁等级变强');
  const G=quiet();G.x("P.wp={thunder:6};P.sk={chain:1};for(let i=0;i<9;i++){const e=add('stone',P.x+80*Math.cos(i),P.y+80*Math.sin(i));e.hp=1e7}grid.clear();for(let i=0;i<8;i++){P.cd={thunder:0};weapons(1/60,P)}");ok(G.x('P.nets.length>0&&P.nets.length<=NET.max'),'雷劈出网，有上限');ok(G.x("SK.chain.d(0)").includes('电网'),'说明');
}],
['连携：每件武器至少两种；新的六对都有看得见的效果',()=>{
  const G=quiet();for(const k of G.x('Object.keys(WP)'))ok(G.x(`SY.filter(s=>s[0]==='${k}'||s[1]==='${k}').length`)>=2,k+' 的连携不足两种');
  const set=(a,b)=>{const H=quiet();H.x(`P.wp={${a}:3,${b}:3};P.cd={${a}:0,${b}:1e9};globalThis.__s=add('stone',P.x+90,P.y);__s.sp=0;__s.hp=__s.mhp=1e7;grid.clear()`);return H};
  let H=set('lantern','ironI');H.x('weapons(0.02,P)');ok(H.x("B.some(b=>b.k==='iron')"),'火树铁花');
  H=set('lantern','censer');H.x("ZN.push({k:'smoke',x:P.x+70,y:P.y,r:60,t:0,l:3,d:5,src:'censer',tk:1})");H.x('weapons(0.02,P)');eq(H.x('ZN[0].k'),'fire','暖香');
  H=set('lantern','cracker');H.x('weapons(0.02,P)');ok(H.x("B.some(b=>b.k==='cracker')"),'点灯放炮');
  H=set('gong','ironI');H.x('weapons(0.02,P)');ok(H.x("B.filter(b=>b.k==='iron').length>=10"),'金声铁花');
  for(const [b,test] of [['cracker',"B.filter(b=>b.k==='cracker').length>=6"],['firework',"FX.filter(f=>f.k==='boom').length>=2"]]){const C=set('skewer',b);C.x('weapons(0.02,P)');for(let i=0;i<70&&C.x("B.some(b=>b.k==='skewer')");i++)C.x('grid.clear();bullets(1/60)');ok(C.x(test),'糖葫芦串配 '+b)}
  eq(G.x('SY.length'),11,'连携数');for(const [n,i] of Object.entries(G.x('SYN2')))ok(G.x(`SY[${i}]`),'下标 '+n);
}],
['旧存档没有新武器也正常；拜年帖旧口令含义不变；图鉴、商店、换兵器里有糖葫芦串',()=>{
  const G=create({seed:1,storage:{nian2:JSON.stringify({money:999,wp:{ironI:1},seen:{gong:1},best:{0:{t:700,k:9,w:1}}})}});G.x("menu('dex');menu('shop')");eq(G.x('M.money'),999,'进度在');
  eq(G.x('CARD_W.slice(0,8).join()'),'cracker,lantern,gong,thunder,scissors,firework,ironI,censer','旧顺序');eq(G.x("cardParse(cardCode('gong','mazu')).w"),'gong','旧口令');eq(G.x('CARD_W[8]'),'skewer','加在末尾');
  ok(G.x('dexHtml(true)').includes('糖葫芦串'),'图鉴');G.x('begin(false,{w:"skewer",g:""})');G.x('take(0)');eq(G.x('P.wp.skewer'),1,'帖里带上');
}],
['门框：凑齐后落下，之后按触发次数和间隔再落；挡小怪和子弹，精英变慢，Boss 不受影响，到时消失',()=>{
  const G=quiet();G.x("P.wp={};P.need=1e9;T=100;P.cp.gave=[1,1];cpSet('u','time');cpSet('l','heal')");steps(G,.5);ok(!G.x('P.door.on'),'先等一下');steps(G,.6);ok(G.x('P.door.on'),'凑齐后落门');
  steps(G,G.x('DOOR.sec')+.2);ok(!G.x('P.door.on'),'到时消失');
  G.x("P.cp.n=P.door.n0+DOOR.n;T=P.door.last+DOOR.gap-2");steps(G,.1);ok(!G.x('P.door.on'),'间隔没到');G.x("T=P.door.last+DOOR.gap+.1");steps(G,.1);ok(G.x('P.door.on'),'次数和间隔都够了');
  G.x("P.door.on=null;P.cp.n=P.door.n0+1;T=P.door.last+DOOR.late-2");steps(G,.1);ok(!G.x('P.door.on'),'触发少时多等等');G.x("T=P.door.last+DOOR.late+.1");steps(G,.1);ok(G.x('P.door.on'),'最晚这时落');
  // 朝妖怪多的一侧
  G.x("cpLoad({});E=[];P.door.on=null;for(let i=0;i<6;i++)add('nian',P.x-300,P.y+i*8);add('nian',P.x+300,P.y);doorDrop()");ok(G.x('P.door.on.x<P.x'),'应落在左边');
  G.x("E=[];P.door.on.t=1;const o=P.door.on;add('nian',o.x+40,o.y-30);add('nian',o.x-20,o.y-30,{el:6});bossIn('xi');BS[0].x=o.x;BS[0].y=o.y-30;BS[0].stun=99;for(const e of E){e.sp=0;e.dmg=0}EB.push({x:o.x,y:o.y-30,vx:0,vy:0,r:6,d:9,t:0})");
  const bx=G.x('BS[0].x');steps(G,.6);
  ok(G.x("E.filter(e=>!e.boss&&!(e.el>2)).every(e=>doorIn(P.door.on,e.x,e.y)>=.9)"),'小怪被挤出去');ok(G.x("E.some(e=>e.el>2&&e.slow>0&&doorIn(P.door.on,e.x,e.y)<1)"),'精英留在里面但变慢');eq(G.x('BS[0].x'),bx,'Boss 不受影响');eq(G.x('EB.length?EB[0].t>90:true'),true,'子弹没了');
  G.x('P.x=P.door.on.x;P.y=P.door.on.y');const x=G.x('P.x');steps(G,.2);eq(G.x('P.x'),x,'玩家能站在门里');
}],
['空门框：有春联时年兽战才出现，贴上定住年兽、涨恐惧，每撕一层能再用一次',()=>{
  const mk=cp=>{const G=quiet();G.x("P.wp={};P.need=1e9;T=600;P.cp.gave=[1,1];P.inv=1e9;bossIn('boss');BS[0].x=P.x+600;BS[0].roarNext=1e9");if(cp)G.x("cpLoad({u:'time',ul:1,l:'heal',ll:1})");return G};
  let G=mk(false);steps(G,4);ok(!G.x('P.door.seal'),'没有春联不出现');G.x('pause()');ok(!G.els.menu.innerHTML.includes('空门框'),'暂停里也不提');
  G=mk(true);steps(G,3);ok(G.x("P.door.seal?.st==='ready'"),'应出现');eq(G.x('P.nian.g.length'),3,'三个机关照旧');G.render();G.x('pause()');ok(G.els.menu.innerHTML.includes(`定住年兽 ${G.x('SEAL.sec')} 秒，恐惧 +${G.x('SEAL.fear')}`),'暂停说明用常量');G.x('pause()');
  G.x('P.x=P.door.seal.x;P.y=P.door.seal.y;BS[0].fear=0;BS[0].x=P.x+500');steps(G,.1);eq(G.x('P.door.seal.st'),'fire','走过去贴上');ok(G.x('BS[0].stun>SEAL.sec-.5'),'定住');ok(G.x('BS[0].fear>=SEAL.fear'),'涨恐惧');G.render();
  const bx=G.x('BS[0].x');steps(G,1);eq(G.x('BS[0].x'),bx,'定住时不动');steps(G,6);ok(!G.x('P.door.seal'),'同一层只能用一次');
  G.x('BS[0].fear=FEAR.max');steps(G,.1);eq(G.x('BS[0].layer'),1,'撕一层');steps(G,G.x('FEAR.flee+SEAL.wait')+.3);ok(G.x("P.door.seal?.st==='ready'"),'撕层后再来一次');
  G.x("cpLoad({})");steps(G,.1);ok(!G.x('P.door.seal'),'春联没了就收走');
}],
['福字：2 分半后掉，一局最多 4 张；福地减速、挡子弹、回血，过时消失；每日一局大家一样',()=>{
  const G=quiet();G.x("P.wp={};P.need=1e9;P.cp.gave=[1,1];T=140");steps(G,2);const n=()=>G.x("GEM.filter(q=>q.k==='fu').length");eq(n(),0,'早了不掉');
  const at=G.x('[0,1,2,3].map(fuAt)');ok(at[0]>=150&&at[0]<=180,'第一张 '+at[0]);ok(at.filter(t=>t<660).length>=2,'一局至少两张');ok(!G.x('fuIsFlip(0)'),'第一张不是倒福');
  for(const t of at){G.x(`T=${t}-.2`);steps(G,.5)}eq(n(),4,'四张');G.x('T=fuAt(4)-.2');steps(G,.5);eq(n(),4,'通关前不超过上限');G.render();
  G.x("GEM=[];P.hp=10;fuTake({})");ok(G.x('P.fu.zone'),'贴出福地');G.x("add('nian',P.x+60,P.y,{el:6});for(const e of E){e.sp=e.dmg=0}EB.push({x:P.x+100,y:P.y,vx:0,vy:0,r:6,d:9,t:0})");steps(G,1);
  ok(G.x('E[0].slow>0'),'减速');eq(G.x('EB.filter(b=>b.t<6).length'),0,'子弹消失');ok(Math.abs(G.x('P.hp')-10-G.x('FU.heal'))<.3,'回血 '+G.x('P.hp'));G.render();steps(G,G.x('FU.sec'));ok(!G.x('P.fu.zone'),'过时消失');
  const q=()=>{const H=create();H.x('begin(true);take(0);T=1');return JSON.stringify(H.x('[[0,1,2,3].map(fuAt),[1,2,3,4,5].map(fuIsFlip)]'))};eq(q(),q(),'每日一局相同');
  const D=quiet();D.x('P.cp.seed=1');let flips=0;for(let s=0;s<200;s++)flips+=D.x(`P.cp.seed=${s};fuIsFlip(1)?1:0`);ok(flips>20&&flips<90,'倒福是少数：'+flips);
}],
['倒福：画面翻过去时按键方向跟着翻，吸铜钱、小怪变慢；不翻画面时方向不变；Boss 在场当普通福',()=>{
  const G=quiet();G.x("P.wp={};P.need=1e9;P.cp.gave=[1,1];K.KeyW=true");eq(G.x('input().join()'),'0,-1','平时按上往上');
  G.x("GEM.push({k:'coin',v:1,x:P.x+300,y:P.y});add('nian',P.x+400,P.y);E[0].sp=0;fuTake({flip:true})");eq(G.x('input().join()'),'0,-1','刚开始翻还没过半');steps(G,1);
  eq(G.x('input().map(v=>Math.round(v*1e6)/1e6+0).join()'),'0,1','倒过来时按上是画面的上');ok(Math.abs(G.x('fuAngle()')-Math.PI)<1e-6,'半圈');ok(G.x('GEM.some(q=>q.fly>0)||GEM.length===0'),'吸铜钱');ok(G.x('E[0].slow>0'),'小怪变慢');G.render();
  G.x('P.fu.spin=false');eq(G.x('input().join()'),'0,-1','减少动态效果时不翻，方向不变');eq(G.x('fuAngle()'),0,'不转');
  G.x('P.fu.spin=true');steps(G,G.x('FU.flipSec'));eq(G.x('fuAngle()'),0,'翻回来');eq(G.x('input().join()'),'0,-1','方向恢复');
  G.x("bossIn('xi');fuTake({flip:true})");eq(G.x('P.fu.flip<=0'),true,'Boss 在场不翻');ok(G.x('P.fu.zone'),'当普通福');
}],
['《元日》：四件事对四句诗，齐了清小怪、给一次强化，一局一次；隐藏成就不剧透',()=>{
  const G=quiet();G.x("P.wp={};P.need=1e9;P.cp.gave=[1,1]");G.x('menu("dex")');ok(!G.els.menu.innerHTML.includes('总把新桃换旧符'),'图鉴不剧透');
  const H=quiet();H.x("P.wp={};P.need=1e9;P.cp.gave=[1,1];T=100");const lit=()=>H.x('P.yr.lit.join("")');
  H.x("for(let i=0;i<YR.boom-1;i++)hurt(add('nian',P.x+900,P.y),1e12,'cracker')");H.x("hurt(add('nian',P.x+900,P.y),1e12,'thunder')");steps(H,.1);eq(lit(),'0000','别的武器不算');
  H.x("hurt(add('nian',P.x+900,P.y),1e12,'firework')");steps(H,.1);eq(lit(),'1000','爆竹声');H.x('pause()');ok(H.els.menu.innerHTML.includes('爆竹声中一岁除')&&H.els.menu.innerHTML.includes(H.x('YR.hint[1]'))&&!H.els.menu.innerHTML.includes('春风送暖'),'亮的写出来，没亮的只提示');H.x('pause()');
  H.x("use('wine')");steps(H,.1);eq(lit(),'1100','屠苏');H.x('moodAdd(100)');steps(H,.1);eq(lit(),'1110','曈曈日');
  H.x("E=[];for(let i=0;i<30;i++){const e=add('nian',P.x+200,P.y+i);e.sp=e.dmg=0}const e=add('nian',P.x-200,P.y,{el:6});e.sp=e.dmg=0;cpSet('u','time');cpSet('l','heal');P.pend=0");const G1=H;
  for(let i=0;i<1200&&G1.x('!P.yr.done');i++)G1.x('step(1/60,[0,0])');eq(lit(),'1111','四句');ok(H.x('P.yr.done'),'齐了');eq(H.x('E.filter(e=>!(e.el>2)).length'),0,'小怪清空');eq(H.x('E.filter(e=>e.el>2).length'),1,'精英还在');ok(H.x('M.ach.yuanri'),'成就');H.render();
  let picks=0;for(let i=0;i<600;i++){if(H.x('mode')==='pick'){picks++;H.x('take(0)');continue}H.x('step(1/60,[0,0])')}eq(picks,1,'给一次强化');ok(!H.x('P.yr.show'),'诗收起');
}],
['新玩意收场：跨年、倒下、跳时间时清掉；练功房能直接触发且不写正式存档',()=>{
  const all="doorDrop();fuTake({flip:false});P.fu.flip=3;P.fu.spin=true;yrLight(0)",clean=(G,w)=>ok(G.x('!P.door.on&&!P.door.seal&&!P.fu.zone&&P.fu.flip===0&&fuAngle()===0&&!P.yr.show'),w);
  let G=quiet();G.x("P.wp={};cpLoad({u:'time',ul:1,l:'heal',ll:1})");G.x(all);G.x('P.inv=0;ouch(1e9)');eq(G.x('mode'),'over','倒下');clean(G,'倒下收场');
  G=quiet();G.x("P.wp={};cpLoad({u:'time',ul:1,l:'heal',ll:1});bossIn('boss')");G.x(all);G.x("hurt(BS[0],1e12,'item')");G.x('step(1/60,[0,0])');ok(G.x('P.winT>0'),'进演出');clean(G,'跨年收场');G.render();
  G=quiet();G.x(all);G.x('reset()');clean(G,'重开');
  G=create({seed:4});G.x('save()');const raw=G.store.nian2;G.x("labSetup();labDo('preset','max');labStart();P.labGod=true;labOpen('couplet')");
  G.x("labDo('fest','door')");ok(G.x('P.door.on'),'门框');G.x("labOpen('couplet');labDo('fest','fu')");G.x("labOpen('couplet');labDo('fest','daofu')");eq(G.x("GEM.filter(q=>q.k==='fu').length"),2,'两张福');G.x("labOpen('couplet');labDo('fest','poem')");eq(G.x('P.yr.lit[0]'),1,'亮一句');
  G.x("labOpen('couplet');labDo('fest','seal')");ok(G.x('labIsOpen()'),'没年兽时说明');G.x("bossIn('boss');labDo('fest','seal')");steps(G,.2);ok(G.x('P.door.seal'),'空门框');
  G.x("labOpen('when');labDo('hop','60')");clean(G,'跳时间收场');while(G.x('P.yr.lit.includes(0)'))G.x("labOpen('couplet');labDo('fest','poem')");for(let i=0;i<900&&G.x('!P.yr.done');i++){if(G.x('mode')==='pick'){G.x('take(0)');continue}G.x('step(1/60,[0,0])')}ok(G.x('P.yr.done'),'练功房也能凑齐');
  G.x('labToMenu()');eq(G.store.nian2,raw,'正式存档不变');
}],
['审查修复：门框和福地里挡下的子弹不再伤人；倒福转多少方向就跟着转多少，松手翻滚也对，Boss 来了转正',()=>{
  for(const w of["P.door.on={x:P.x,y:P.y+DOOR.up,t:1,hit:true}","P.fu.zone={x:P.x,y:P.y,t:0}"]){const G=quiet();G.x(`P.wp={};P.lan=[];P.inv=0;P.dash=0;${w};EB.push({x:P.x+60,y:P.y,vx:-900,vy:0,r:6,d:20,t:0})`);const hp=G.x('P.hp');for(let i=0;i<10;i++)G.x('step(1/60,[0,0])');ok(G.x('P.hp')>=hp,'不应掉血：'+w);eq(G.x('EB.length'),0,'子弹清掉')}
  const F=quiet();F.x("P.wp={};P.dx=1;P.dy=0;P.fu.flip=FU.flipSec;P.fu.spin=true");
  for(let i=0;i<60;i++){F.x('step(1/60,[0,0])');const [a,x,y]=JSON.parse(F.x('JSON.stringify([fuAngle(),P.dx,P.dy])'));ok(Math.abs(x*Math.cos(a)-y*Math.sin(a)-1)<1e-6,'屏幕上应一直朝右');const t=JSON.parse(F.x('JSON.stringify(fuTurn(0,1))'));ok(Math.abs(t[0]*Math.sin(a)+t[1]*Math.cos(a)-1)<1e-6,'按下就往屏幕下方走')}
  ok(F.x('fuAngle()')>3,'已经倒过来');F.x("bossIn('xi');P.inv=99");steps(F,.6);eq(F.x('fuAngle()'),0,'Boss 来了转正');ok(Math.abs(F.x('P.dx')-1)<1e-6,'方向也回来');
}],
['审查修复：元日的强化不会被跨年吞掉；练功房跳时间不留旧福字，重配时画面转正；蝙蝠群也会被减速',()=>{
  const G=quiet();G.x("P.wp={};P.yr.lit=[1,1,1,1]");steps(G,.1);eq(G.x('P.yr.owe'),1,'先欠着');G.x('festClear();P.pend=0;yrStep(1/60)');eq(G.x('P.pend'),1,'补发一次');G.x('yrStep(1/60)');eq(G.x('P.pend'),1,'只发一次');
  const L=create({seed:4});L.x("labSetup();labDo('preset','clear');labStart();fuDrop(P.x+300,P.y);labJump(60)");eq(L.x("GEM.filter(q=>q.k==='fu').length"),0,'旧福字清掉');L.x('P.fu.flip=3;P.fu.spin=true;labReconfig()');eq(L.x('fuAngle()'),0,'重配时转正');
  const d=s=>{const B=quiet();B.x(`P.wp={};globalThis.__b=add('bat',P.x+200,P.y+200,{vx:100,vy:0});__b.slow=${s}`);const x=B.x('__b.x');steps(B,.5);return B.x('__b.x')-x};ok(d(9)<d(0)*.6,'减速应生效');
}],
['满院写福：踩笔画和在笔画边打跑妖怪都能写；写完清场、回血、给强化；没写完按笔给铜钱',()=>{
  const G=quiet();G.x("P.wp={};happenForce('fuzi')");G.render();
  G.x("globalThis.__s=P.hap.cur;const q=WF.strokes[0][0];P.x=__s.x+(q[0]-50)*__s.z;P.y=__s.y+(q[1]-50)*__s.z-14");steps(G,1.2);ok(G.x('__s.ink[0]')>=1,'踩一笔写红');
  G.x("const p=WF.strokes[4][0];for(let i=0;i<2;i++){const e=add('nian',__s.x+(p[0]-50)*__s.z,__s.y+(p[1]-50)*__s.z);e.hp=0;die(e)}");ok(G.x('__s.ink[4]')>=1,'打两只写一笔');
  G.x("P.hp=20;P.pend=0;__s.ink=WF.strokes.map(()=>1);add('nian',P.x+80,P.y)");G.x('wfStep(__s,1/60)');G.render();eq(G.x('P.pend'),1,'强化');ok(G.x('P.hp')>=49,'回血');eq(G.x('E.filter(e=>e.hp>0).length'),0,'清小怪');
  const L=quiet();L.x("P.wp={};happenForce('fuzi');P.x+=2000;P.hap.cur.ink[0]=P.hap.cur.ink[1]=1;P.money=0;P.hap.cur.t=WF.sec");L.x('wfStep(P.hap.cur,1/60)');eq(L.x('P.money'),L.x('WF.left')*2,'按笔给铜钱');
}],
['剪窗花开始时，门框、福地和倒福先收走，地上的福字留着',()=>{
  const G=quiet();G.x("P.wp={};P.door.on={x:P.x,y:P.y,t:1,hit:true};P.fu.zone={x:P.x,y:P.y,t:0};P.fu.flip=4;P.fu.spin=true;fuDrop(P.x+90,P.y);pcStart(false)");G.render();
  ok(!G.x('P.door.on')&&!G.x('P.fu.zone')&&G.x('fuAngle()')===0,'都收走');steps(G,2);ok(G.x("GEM.some(q=>q.k==='fu')"),'福字还在');ok(!G.x('P.fu.zone'),'没有被吸来贴掉');
}],
['生肖：五个招各级都能放完并清干净，数字正常，伤害记在大招里',()=>{
  for(const k of ZK)for(const lv of[0,2]){const G=zoo(k,lv);G.x("for(let i=0;i<40;i++)add(['nian','ghost','stone'][i%3],P.x+Math.cos(i)*(120+i*5),P.y+Math.sin(i)*(120+i*4))");
    G.x('P.ult=100;P.hp=60;ult()');ok(G.x('!!zdAct()'),k+' 应接上');G.render();let n=0,most=0;
    while(G.x('!!zdAct()')&&n++<1200){G.x('P.pend=0;step(1/60,[1,0])');if(n%12===0)G.render();most=Math.max(most,G.x('zdAct()?.fx.length||0'))}
    ok(n<600,`${k} ${lv} 级应在 10 秒内收场，实际 ${n/60}`);ok(most>0&&most<=91,k+' 特效有上限 '+most);
    ok(G.x('P.dmg.ult')>0&&G.x('P.kills')>3,`${k} 应打倒妖怪：${G.x('P.kills')}`);ok(G.x('Number.isFinite(P.x+P.hp+P.ult+P.money)&&E.every(e=>Number.isFinite(e.x+e.y+e.hp))'),k+' 出现 NaN')}
}],
['生肖：没选时大招和原来一样；第一局不出现选择，打完一局才有；点了就记住，再点不带',()=>{
  const G=quiet();G.x("P.wp={};for(let i=0;i<6;i++)add('nian',P.x+100+i,P.y);P.ult=100;ult()");eq(G.x('zdAct()'),null,'不接招');eq(G.x('E.filter(e=>e.hp>0).length'),0,'醒狮吼打倒小怪');eq(G.x('P.note.s'),'醒狮吼！','提示');eq(G.x('ultRate()'),1,'攒得一样快');
  const N=create({seed:1});N.x("M.zo='tiger';menu()");ok(!N.els.menu.innerHTML.includes('class="zds"'),'新玩家看不到');N.x('begin(false)');eq(N.x('P.zo.k'),'','也不生效');
  const O=create({seed:1,storage:{nian2:JSON.stringify({best:{0:{t:90,k:9,w:0}}})}});ok(O.els.menu.innerHTML.includes('class="zds"'),'打过一局就有');
  const tap=z=>O.els.menu.onclick({target:{closest:()=>({dataset:{zo:z}})}});tap('pig');eq(JSON.parse(O.store.nian2).zo,'pig','存下来');O.x('begin(false)');eq(O.els.title.textContent,'选起手武器','开局不多一步');eq(O.x('P.zo.k'),'pig','带上');
  O.x('reset();menu()');tap('');eq(JSON.parse(O.store.nian2).zo,'','能不带');
}],
['生肖：旧存档、坏数据都能读，成绩不丢',()=>{
  for(const zo of[undefined,null,5,'cat',{},'__proto__','toString']){const G=create({seed:1,storage:{nian2:JSON.stringify({money:77,best:{0:{t:90,k:9,w:1}},zo})}});eq(G.x('M.money'),77,'压岁钱');G.x('begin(false)');eq(G.x('P.zo.k'),'',`坏数据 ${zo}`);G.render()}
  for(const o of[{},{money:3},{plays:null}]){const G=create({seed:1,storage:{nian2:JSON.stringify(o)}});eq(G.x('zdOpen()'),false,'缺字段不报错')}
}],
['生肖：每日一局带同一个生肖，招式落点一致',()=>{
  for(const k of ZK){const run=seed=>{const G=create({seed:1,storage:{nian2:JSON.stringify({zo:k,best:{0:{t:9,k:9,w:0}}})}});G.reseed(seed);G.x('begin(true);take(0)');eq(G.x('P.zo.k'),k,'每日一局也能带');
    G.x("P.wp={};P.spawn=1e9;P.th=P.fo=99;P.labGod=true;for(let i=0;i<9;i++){const e=add('stone',P.x+Math.cos(i*2)*200,P.y+Math.sin(i*2)*200);e.sp=0;e.cd=9;e.hp=e.mhp=1e9}P.ult=100;ult()");
    const log=[];for(let i=0;i<200;i++){G.x('step(1/60,[0,0])');if(i%10===0)log.push(G.x('JSON.stringify((zdAct()?.b||[]).map(b=>[b.x.toFixed(2),b.y.toFixed(2)]))+JSON.stringify((zdAct()?.fx||[]).map(f=>[f.k,f.x.toFixed(2)]))'))}return log.join()};
    eq(run(3),run(888),k)}
}],
['生肖：死亡、重开、跨年、天亮、练功房跳时间和退出、剪窗花开始都收场，年兽登场不收',()=>{
  const cases={死亡:"P.rev=0;P.labGod=false;P.inv=0;P.hp=1;ouch(1e9)",重开:'begin(false)',跨年:"P.winT=1;finaleStart()",天亮:"finaleStart('dawn',()=>{})",剪窗花:'pcStart()'};
  for(const k of ZK)for(const [n,f] of Object.entries(cases)){const G=zoo(k,2);G.x('P.ult=100;ult()');steps(G,1);ok(G.x('zdBusy()'),'正在放');G.x('P.hap.cur=null;'+f);eq(G.x('zdAct()'),null,`${k} ${n}`);G.render()}
  const G=zoo('dragon',0);G.x('P.ult=100;ult()');steps(G,1);G.x("bossIn('boss')");ok(G.x('zdBusy()'),'年兽登场照放');
  const L=create({seed:4});L.x("labSetup();labDo('zo','k,sheep');labDo('zo','l,2');labStart()");eq(L.x('P.zo.k+P.zo.lv'),'sheep2','练功房带上');
  L.x("labOpen('give');labDo('act','ultnow')");steps(L,.6);ok(L.x('zdBusy()'),'马上放');L.x('labJump(300)');eq(L.x('zdAct()'),null,'跳时间');L.x("labOpen('config');labDo('zo','k,tiger')");eq(L.x('P.zo.k'),'tiger','练功台换生肖');ok(L.els.menu.innerHTML.includes('猛虎下山'),'说明');
  L.x("labDo('act','ultnow')");steps(L,.6);L.x('labToMenu()');eq(L.x('zdAct()'),null,'退出');eq(L.x('M.zo'),'','不改正式存档');ok(!/zo":"(tiger|sheep)/.test(L.store.nian2||''),'不写存档');
}],
['生肖：对 Boss 的伤害有上限，年兽只涨一次恐惧，不会一招带走',()=>{
  for(const k of ZK){const G=zoo(k,2);G.x("T=600;bossIn('boss');BS[0].x=P.x+120;BS[0].y=P.y+20;BS[0].sp=0;BS[0].cd=1e9;BS[0].roarNext=1e9;P.ps.fu=5;P.up.crit=15;P.ult=100;ult()");
    const h0=G.x('BS[0].hp/BS[0].mhp'),f0=G.x('BS[0].fear');ok(Math.abs(f0-G.x('FEAR.ult*fearMul(BS[0])'))<1e-6,'醒狮吼涨恐惧');
    for(let i=0;i<600&&G.x('!!zdAct()');i++)G.x('P.pend=0;P.q=[];P.nian&&(P.nian.g=[]);BS[0].x=P.x+120;BS[0].y=P.y+20;step(1/60,[0,0])');
    const d=h0-G.x('BS[0].hp/BS[0].mhp');ok(d>0.004&&d<=G.x('ZD.cap')+1e-9,`${k} 掉了 ${d}`);eq(G.x('BS[0].fear'),f0,k+' 不重复涨恐惧')}
}],
['生肖强化：额外的第四张，不挤掉原来三张，最多两级，没选就不出；说明数字和常量一致',()=>{
  const G=quiet();G.x('P.lv=20');for(let i=0;i<200;i++)ok(!G.x("roll().some(o=>o.k.startsWith('zd_'))"),'没选不出');
  const Z=zoo('tiger',0);Z.x('P.lv=20');let n=0;for(let i=0;i<600;i++){const o=Z.x('roll().map(o=>o.k)'),j=o.findIndex(k=>k==='zd_tiger');if(j>=0){n++;eq(j,3,'只能是第四张')}else eq(o.length,3,'三张照旧')}
  ok(n>50&&n<140,'偶尔出现 '+n);Z.x('P.lv=4');for(let i=0;i<100;i++)eq(Z.x('roll().length'),3,'太早不出');
  Z.x('zdOpt().go();zdOpt().go();P.lv=20');eq(Z.x('P.zo.lv'),2,'两级');ok(!Z.x('zdCanUp()'),'到顶');for(let i=0;i<100;i++)eq(Z.x('roll().length'),3,'到顶不出');eq(Z.x('Object.keys(P.wp).length+Object.keys(P.ps).length'),0,'不占格子');
  for(const k of ZK)for(const lv of[0,1,2]){const Q=zoo(k,lv);Q.x('pause()');const h=Q.els.menu.innerHTML;ok(h.includes(Q.x(`ZOO.${k}.d(${lv})`))&&h.includes(Q.x(`ZOO.${k}.p()`)),k+' 暂停说明');if(lv<2)ok(h.includes(Q.x(`ZOO.${k}.up[${lv}]()`)),k+' 下一级')}
  ok(G.x("zdKeys.every(k=>dexHtml().includes(ZOO[k].s))"),'图鉴里有五个');
}],
['生肖被动：虎打精英更疼，猴翻滚快，龙攒得快，猪铜钱多，羊残血更耐打',()=>{
  const v=(k,f)=>zoo(k,0).x(f);eq(v('tiger','zdHard({el:6})'),1.1,'虎');eq(v('tiger','zdHard({el:0})'),1,'小怪不加');eq(v('pig','zdHard({boss:1})'),1,'别的不加');
  ok(Math.abs(v('monkey','rollCd()')/v('pig','rollCd()')-v('pig','ZD.monkey.roll'))<1e-9,'猴');ok(v('dragon','ultRate()')>v('pig','ultRate()'),'龙');
  const m=k=>v(k,"P.money=0;GEM=[{k:'coin',v:100,x:P.x,y:P.y}];P.need=1e9;pickups(.01);P.money");ok(Math.abs(m('pig')/m('tiger')-1.2)<1e-9,'猪');
  eq(v('sheep','P.hp=P.mhp;armor()'),1,'羊满血');eq(v('sheep','P.hp=P.mhp*.3;armor()'),v('sheep','ZD.sheep.tough'),'羊残血');
  const G=zoo('pig',2);G.x("P.ult=100;ult()");let c=0;for(let i=0;i<420;i++){G.x('step(1/60,[0,0]);globalThis.__n=GEM.length;GEM=[]');c+=G.x('__n')}ok(c>12&&c<=G.x('ZD.pig.coins[2]'),'铜钱有上限 '+c);
}],
['庙会巡游队：跟在旁边武器更快，走开就恢复；小怪被推开、精英和 Boss 不动；全程跟满有小奖励；换场收干净',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=true;happenForce('parade')");const base=G.x('cdr()');
  G.x("globalThis.__s=P.hap.cur");G.x('P.x=__s.x-__s.dir*200;P.y=__s.y');G.x('step(1/60,[0,0])');G.render();ok(Math.abs(G.x('cdr()')-base*(1-G.x('PARADE.cd')))<1e-9,'范围内冷却应更短');
  G.x('P.y=__s.y+PARADE.r+40;step(1/60,[0,0])');eq(G.x('cdr()'),base,'走开恢复');
  G.x("globalThis.__a=add('nian',__s.x-__s.dir*100,__s.y+5);globalThis.__b=add('stone',__s.x-__s.dir*100,__s.y+5,{el:4});__a.sp=__b.sp=0;P.y=__s.y+600");steps(G,.6);
  ok(G.x('Math.abs(__a.y-__s.y)>=PARADE.half+__a.r-2'),'小怪应被推开');ok(G.x('Math.abs(__b.y-__s.y)<30'),'精英不推');
  const run=follow=>{const H=quiet();H.x("P.wp={};P.hp=20;P.money=0;happenForce('parade')");for(let i=0;i<1400&&H.x('P.hap.cur');i++){if(follow)H.x('P.x=P.hap.cur.x-P.hap.cur.dir*200;P.y=P.hap.cur.y');else H.x('P.y=P.hap.cur.y+900');H.x('P.pend=0;P.q=[];step(1/60,[0,0])')}eq(H.x('P.hap.cur'),null,'走完收场');ok(!H.x('P.inParade'),'收场后不再加速');return H};
  const a=run(true),b=run(false);ok(a.x('P.money')>=a.x('PARADE.coin'),'全程跟满给铜钱');ok(a.x('P.hp')>20,'回血');eq(b.x('P.money'),0,'没跟不给');
  for(const f of [H=>H.x('over(false)'),H=>H.x("bossIn('boss');step(1/60,[0,0])"),H=>H.x("finaleStart('dawn',()=>{})")]){const H=quiet();H.x("P.wp={};happenForce('parade')");H.x('P.x=P.hap.cur.x;P.y=P.hap.cur.y;step(1/60,[0,0])');f(H);ok(!H.x('P.inParade'),'换场应停掉加速')}
}],
['全家福：框里的妖怪按种类给铜钱（有上限）、小怪定住；人没进框不算；只记数据；一局留最热闹的一张',()=>{
  const G=quiet();G.x("P.wp={};happenForce('photo')");
  const snap=(kinds,me=true)=>{G.x("E=[];happenForce('photo');globalThis.__s=P.hap.cur;P.money=0");G.x(`P.x=__s.x+${me?0:999};P.y=__s.y;for(const [i,k] of ${JSON.stringify(kinds)}.entries()){const e=add(k,__s.x-100+i*30,__s.y+60);e.sp=0}`);G.x('__s.sec=.01;phStep(__s,1/60)');G.render()};
  snap(['nian','nian','bat','ghost']);eq(G.x('P.money'),3*G.x('PHOTO.coin'),'三种妖怪');ok(G.x('E.every(e=>e.stun>0)'),'定住');eq(G.x('P.photo.kinds.length'),3,'记下种类');eq(G.x('P.photo.list.length'),4,'记下位置');ok(G.x("JSON.stringify(P.photo).length<600&&P.photo.pose==='stand'"),'只是数据');
  snap(['nian']);eq(G.x('P.photo.kinds.length'),3,'留最热闹的一张');
  snap(['nian','bat'],false);eq(G.x('P.money'),0,'人没进框不给');ok(G.x('E.every(e=>!e.stun)'),'也不定住');
  ok(G.x('PHOTO.max')===G.x('Math.min(PHOTO.max,6*PHOTO.coin)'),'上限');
  for(let i=0;i<200&&G.x('P.hap.cur');i++)G.x('P.pend=0;P.q=[];step(1/60,[0,0])');eq(G.x('P.hap.cur'),null,'拍完收场');
}],
['元宵大巡游：整段演完第一次直接播，碰灯会亮、不掉血不给东西、翻滚和大招不动；能跳过；看过以后给选择',()=>{
  const win=storage=>{const G=createRaw({seed:1,storage});G.x("M.df=0;begin(false)");G.x('take(0)');G.x("E=[];P.spawn=1e9;P.th=99;P.fo=99;P.pend=0;P.q=[];bossIn('boss');hurt(BS[0],1e12,'item');P.pend=0;P.q=[];step(1/60,[0,0])");ok(G.x('finaleOn()'),'开演');return G};
  const play=G=>{for(let i=0;i<1500&&G.x('finaleOn()');i++)G.x('step(1/60,[0,0])')};
  const G=win();play(G);ok(G.x('lfOn()'),'第一次直接逛');eq(G.x('mode'),'play','逛的时候能走');eq(G.x('M.lantern'),1,'记下看过');eq(JSON.parse(G.store.nian2).lantern,1,'存进存档');
  const snap=()=>G.x('JSON.stringify([T,P.kills,P.money,M.money,P.hp,M.best[0].w])'),was=snap();
  G.x('P.ult=100;dash();ult()');eq(G.x('P.dash'),0,'不能翻滚');G.x('P.ult=0');G.x('const q=lfLampAt(1);P.lf.x=q.x-P.lf.t*LANTERN.scroll;P.lf.y=q.y-24;step(1/60,[0,0])');ok(G.x('P.lf.lit[1]>0'),'碰到的灯应点亮');
  for(let i=0;i<120;i++)G.x('step(1/60,[1,1])');G.render();ok(G.x('P.lf.x<=W&&P.lf.y<=lfArea().bot'),'走不出街');eq(snap(),was,'逛街不改任何成绩');
  G.x('pause()');eq(G.x('mode'),'pause','能暂停');const t=G.x('P.lf.t');eq(G.x('lfSkip()'),false,'暂停时空格不跳');G.x('pause()');eq(G.x('P.lf.t'),t,'暂停时不走');
  for(let i=0;i<1500&&G.x('lfOn()');i++){G.x('step(1/60,[0,0])');if(i%200===0)G.render()}eq(G.x('mode'),'over','走完到结算');eq(G.els.title.textContent,'过年好','结算');ok(!G.els.acts.children.some(b=>b.textContent==='看元宵巡游'),'看过不再给');
  G.click('接着守岁');G.x('P.hp=1;P.rev=0;P.inv=0;P.pend=0;P.q=[];ouch(1e9)');eq(G.x('mode'),'over','守岁倒下直接结算');ok(!G.x('lfOn()'),'不重复播');
  const H=win(G.store);play(H);eq(H.x('mode'),'pick','看过给选择');H.click('直接看结算');eq(H.els.title.textContent,'过年好','直接结算');
  const I=win(G.store);play(I);I.click('看巡游');ok(I.x('lfOn()'),'选看就看');eq(I.x('lfSkip()'),true,'归巡游管');ok(I.x('lfOn()'),'开头不跳');steps(I,1);I.x('lfSkip()');ok(!I.x('lfOn()'),'跳过');eq(I.x('mode'),'over','跳到结算');
}],
['跳过通关演出直接结算，结算页还能补看巡游，回来不重复记账；练功房通关不播、按钮能看且不写存档',()=>{
  const G=createRaw({seed:1});G.x("begin(false)");G.x('take(0)');G.x("E=[];P.spawn=1e9;P.th=99;bossIn('boss');hurt(BS[0],1e12,'item');P.pend=0;P.q=[];step(1/60,[0,0]);finaleSkip(true)");eq(G.x('mode'),'over','跳过直接结算');
  const s=G.x('JSON.stringify([M.money,M.best[0].w])');G.click('看元宵巡游');ok(G.x('lfOn()'),'补看');G.x('lfSkip(true)');eq(G.x('mode'),'over','回到结算');eq(G.x('JSON.stringify([M.money,M.best[0].w])'),s,'不重复记账');
  const L=createRaw({seed:4});L.x('save()');const raw=L.store.nian2;L.x("labSetup();labDo('preset','max');labStart();labOpen('when');labDo('show','win')");for(let i=0;i<1500&&L.x('finaleOn()');i++)L.x('step(1/60,[0,0])');ok(!L.x('lfOn()'),'练功房通关不播');eq(L.x('mode'),'play','接着练');
  L.x("labOpen('when');labDo('show','lantern')");ok(L.x('lfOn()'),'按钮能看');steps(L,1);L.x('lfSkip()');ok(!L.x('lfOn()'),'能跳过');eq(L.x('mode'),'play','回到练功');L.x('labToMenu()');eq(L.store.nian2,raw,'正式存档不变');
}],
['合影贺卡：结算页有按钮；按这局的数据画得出来，没打通也能拍，文案里没有网址；老存档和空数据不报错',()=>{
  const G=quiet();G.x("P.wp={cracker:2};P.beaten=['xi','boss'];P.rv={friend:true,grab:[],L:[]};P.photo={kinds:['nian','bat','ghost','stone'],list:[],me:[0,0],pose:'roll'};P.cp.u='run';P.cp.l=Object.keys(CP_L)[0];P.cp.b='five'");
  const d=JSON.parse(G.x('JSON.stringify(ksData(false))'));eq(d.ping,'五福临门','横批');eq(d.dui[0],'脚踏东风行好运','上联');ok(/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(d.code),'口令');ok(!/http|www\.|\.com/i.test(JSON.stringify(d)),'不印网址');
  G.x('for(const f of KS_STEPS)f(ksData(false));for(const f of KS_STEPS)f(ksData(true))');G.x('ksOpen(true);ksClose()');ok(!G.x('ksShown()'),'能关掉');
  G.x('over(false)');ok(G.els.acts.children.some(b=>b.textContent==='看合影'),'倒下也能看合影');
  const E2=quiet({storage:{nian2:'{"money":5,"lantern":"x"}'}});E2.x('P.wp={};P.cp={};for(const f of KS_STEPS)f(ksData(false))');
  const D=createRaw({seed:2});D.x('begin(true)');D.x('if(mode==="pick")take(0)');eq(D.x('ksData(true).code'),'','每日一局不印口令');
}],
['审查修复：见闻只写自己那一项存档；长腿红包和小毛贼不会被清场一下带走；空红包不改后面的掉落',()=>{
  const G=quiet();G.x("M.bank=100;localStorage.setItem('nian2',JSON.stringify({...M,bank:500}));hapMark('rain')");eq(JSON.parse(G.x("localStorage.getItem('nian2')")).bank,500,'别的标签页存的钱还在');ok(JSON.parse(G.x("localStorage.getItem('nian2')")).hap.met.rain,'见闻记下了');
  const R=quiet();R.x("P.wp={};P.money=0;happenForce('hbman');globalThis.__e=P.hap.cur.e;__e.hp=0;die(__e)");steps(R,.8);ok(R.x('E.includes(__e)&&P.hap.cur.hits<=2&&P.pend===0'),'只算打中一下');
  const run=pick=>{const D=quiet();D.x("P.wp={};happenForce('rain');P.hap.cur.r=mul(7)");const o=[];for(let i=0;i<600;i++){D.x(`step(1/60,[0,0]);P.inv=9;${pick?"for(const q of P.hap.cur?.drops||[])if(q.t>=0&&q.k==='empty'&&!q.gone)rainOpen(P.hap.cur,q)":''}`);if(D.x('P.hap.cur?.drops.length'))o.push(D.x('P.hap.cur.drops.at(-1).a').toFixed(6))}return [...new Set(o)].slice(0,20).join()};eq(run(1),run(0),'捡不捡空包都一样');
}],
['审查修复：Boss 到场后不能再开剪；跳时间清掉排队的事；法阵转着时不弹面板；写完福字当场给奖励',()=>{
  const G=quiet();G.x("P.wp={};OB=[{k:'papercut',x:P.x,y:P.y,t:1,l:9,p:0,gone:1}]");steps(G,.1);eq(G.x('P.q.length'),0,'收摊了不能进');
  G.x("OB=[];pcAsk();bossIn('xi');P.q.shift()()");ok(!G.x('P.pc?.show'),'Boss 在场不开剪');
  const L=create({seed:4});L.x("labSetup();labDo('preset','clear');labStart();pcForce(true);pcForce(false)");eq(L.x('P.q.length'),1,'只排一个');L.x('labJump(100)');eq(L.x('P.q.length'),0,'跳时间清掉');
  const A=quiet();A.x("P.wp={};pcStart(false);P.pc.show.st='array';P.pc.show.tt=0;P.q.push(()=>{globalThis.__late=1})");A.x('step(1/60,[0,0])');ok(!A.x('globalThis.__late'),'法阵时先等等');
  const F=quiet();F.x("P.wp={};P.pend=0;happenForce('fuzi');globalThis.__s=P.hap.cur;__s.ink=WF.strokes.map((_,i)=>i?1:.6);const q=WF.strokes[0][0];wfKill({x:__s.x+(q[0]-50)*__s.z,y:__s.y+(q[1]-50)*__s.z})");eq(F.x('P.pend'),1,'当场给');F.x('happenStop()');eq(F.x('P.pend'),1,'收场不丢');
}],
['元宵巡游：点屏幕要连点两下才跳，隔久了重新算',()=>{
  const G=quiet();G.x("P.beaten=[];lfStart(()=>{globalThis.__a=1})");steps(G,1);ok(G.x('skipDown(1000)'),'空格归巡游管');G.x('skipTick(1500);skipUp();skipTick(3000)');ok(G.x('lfOn()'),'按一下不跳');G.render();G.x('skipDown(4000);skipTick(4900)');ok(G.x('lfOn()'),'没按够不跳');G.x('skipTick(5000)');ok(!G.x('lfOn()'),'按住一秒跳过');eq(G.x('globalThis.__a'),1,'接着往下走');
}],
['审查修复：另一个标签页存过的进度，结算和买东西时接上，不会被盖掉',()=>{
  const G=quiet();G.x("M.money=100;save()");const d=JSON.parse(G.x("localStorage.getItem('nian2')"));d.money=900;d.own={...d.own,dragon:1};d.best={0:{t:700,k:9,w:3}};
  G.x(`localStorage.setItem('nian2',${JSON.stringify(JSON.stringify(d))})`);G.x('P.money=50;settle(true)');
  ok(G.x('M.money')>=950,'钱加在最新的上面：'+G.x('M.money'));ok(G.x('M.own.dragon'),'新角色还在');eq(G.x('M.best[0].w'),4,'通关次数接着加');eq(JSON.parse(G.x("localStorage.getItem('nian2')")).best[0].w,4,'写回磁盘');
  const H=quiet();H.x("M.ramSum=7;hapMark('rain');syncSave()");eq(H.x('M.ramSum'),7,'自己中途存一项，不会丢别的');
}],
['审查修复：铁花匠带帖算两件武器；最终结算不说还能补；巡游开头的点击不算；练功房跳时间停掉巡游；继续守岁吃掉的剩菜不再带走',()=>{
  const G=quiet();G.x("M.ch='smith';begin(false,{w:'gong',g:''})");eq(G.x('P.maxW'),2,'两件');
  G.x("P.flag='rolls';P.flagRes='';P.won=true;P.rolls=1");ok(G.x('flagRow(true)[0][1]').includes('补上'),'还能玩时');ok(!G.x('flagRow()[0][1]').includes('补上'),'最终结算');
  const L=quiet();L.x('lfStart(()=>{})');steps(L,.2);L.x('skipDown(1);skipTick(5000);skipGo()');ok(L.x('lfOn()'),'开头那下不算');
  const J=create({seed:4});J.x("labSetup();labDo('preset','clear');labStart();lfStart(()=>{});labJump(100)");ok(!J.x('lfOn()'),'巡游停了');
  const F=quiet();F.x("P.won=true;P.wp={};GEM=[{k:'dumpling',x:P.x+900,y:P.y}];leftPack();save()");eq(F.x('M.left.f.length'),1,'先记下');steps(F,.1);F.x("GEM[0].x=P.x;GEM[0].y=P.y");steps(F,.2);eq(F.x('M.left.f.length'),0,'吃掉了就不带');
}],
['试玩反馈：捡红纸时写清旧春联的效果；门框和隔壁狮子头一回出现时说明白',()=>{
  const G=quiet();G.x("P.cp.u='kill';P.cp.ul=1;P.cp.l='fire';P.cp.ll=2;P.cp.b='twice';cpAsk()");const h=G.els.menu.innerHTML;for(const t of G.x('[cpTextU(),cpTextL(),CP_B.twice.d()]'))ok(h.includes(t),'应写着：'+t);
  const D=quiet();D.x("P.wp={};P.cp.u='kill';P.cp.ul=1;P.cp.l='heal';P.cp.ll=1;doorDrop()");steps(D,.4);ok(D.x('P.note.s').includes('你能穿过去'),'说明门');ok(D.x('M.seen.doorTip'),'只说一次');
}],
['灶王爷记账：只说真发生过的糗事，三条挑一条；手边有糖能粘嘴，下个 Boss 血少、只算一次；和赌局不同时出现',()=>{
  const G=quiet();G.x("P.wp={};P.rolls=0;P.ridNo=0;P.money=200;happenForce('account');GEM.length=0");G.render();G.x('P.x=P.hap.cur.x;P.y=P.hap.cur.y');steps(G,1);
  eq(G.x('mode'),'pick','弹账本');eq(G.els.title.textContent,'灶王爷记账','标题');eq(G.x('opts.length'),3,'三条');ok(!G.x("opts.some(o=>/打滚|猜错|铜钱小毛贼|下打/.test(o.d))"),'没发生的不写');ok(!G.x("$('acts').children.length"),'没糖不提糖瓜');
  G.x('close()');G.x("P.hurtN=4;P.rolls=9;P.bf.candy=5;acctAsk(1)");ok(G.x("opts.some(o=>/4 下打|9 回/.test(o.d))"),'写真事');G.click('糖瓜');eq(G.x('P.sweet'),1,'粘上了');eq(G.x('P.bf.candy'),0,'糖用掉');ok(!G.x("$('acts').children.length"),'只能给一次');
  const before=G.x('P.mhp+P.money+P.rr+(P.up.spd||0)+(P.up.arm||0)+(P.up.luck||0)+(P.up.atk||0)+P.mood');G.x('take(0)');ok(G.x('P.mhp+P.money+P.rr+(P.up.spd||0)+(P.up.arm||0)+(P.up.luck||0)+(P.up.atk||0)+P.mood')>before,'得到加成');ok(G.x('pauseBoard()').includes('下个 Boss 血少'),'暂停面板写明');
  const full=quiet();full.x("P.wp={};bossIn('xi')");G.x("E=[];BS=[];bossIn('xi')");ok(Math.abs(G.x('BS[0].mhp')/full.x('BS[0].mhp')-(1-G.x('ACCT.sweet')))<1e-9,'血少');eq(G.x('P.sweet'),0,'用掉');G.render();
  const H=quiet();H.x("P.wp={};P.bag=['gamble'];happenForce('account');P.fo=3;T=FORT[3]");steps(H,.3);eq(H.x("OB.filter(o=>o.k==='gamble').length"),0,'记账时赌局先不摆');H.x('happenStop()');steps(H,.1);eq(H.x("OB.filter(o=>o.k==='gamble').length"),1,'记完账再摆');
}],
['围炉火锅：站在锅边回血、伤害提高，引来馋鬼，打跑掉铜钱有上限；走开不回血；到点收摊，换场不留加成',()=>{
  const G=quiet();G.x("P.wp={};P.hp=20;P.money=0;happenForce('hotpot')");const p=G.x('pw()');G.x('P.x=P.hap.cur.x+40;P.y=P.hap.cur.y;P.labGod=true');steps(G,2);G.render();
  ok(G.x('P.hp')>20,'回血');ok(Math.abs(G.x('pw()')-p*G.x('POT.atk'))<1e-9,'伤害提高');eq(G.x("E.filter(e=>e.glut).length"),G.x('POT.n'),'一波馋鬼');
  G.x("for(const e of [...E])hurt(e,1e9,'item')");steps(G,.1);eq(G.x('P.money'),G.x('POT.n'),'掉铜钱');G.x('P.hap.cur.coins=POT.coinMax');steps(G,6);G.x("for(const e of [...E])hurt(e,1e9,'item')");steps(G,.1);eq(G.x('P.money'),G.x('POT.n'),'有上限');ok(G.x('P.dishes.pot'),'算一道菜');
  G.x('P.x+=900;P.hp=20');steps(G,1);ok(G.x('P.hp')<22&&!G.x('P.warm'),'走开就没了');steps(G,30);eq(G.x('P.hap.cur'),null,'收摊');
  const H=quiet();H.x("P.wp={};happenForce('hotpot');P.x=P.hap.cur.x;P.y=P.hap.cur.y");steps(H,.2);ok(H.x('P.warm'),'暖');H.x('happenStop()');ok(!H.x('P.warm'),'收场不留');
  const I=quiet();I.x("P.wp={};happenForce('hotpot')");steps(I,31);eq(I.x('E.length'),0,'没人去就不来馋鬼');
}],
['灶台火候：绿圈里出好菜，贴太近会糊但能熏晕妖怪，一直不去就没事；三样好菜都能端到',()=>{
  const at=(G,d)=>G.x(`P.x=P.hap.cur.x+${d};P.y=P.hap.cur.y`);
  for(const dish of [0,1,2]){const G=quiet();G.x(`P.wp={};P.hp=30;P.money=0;P.pend=0;happenForce('stove');P.hap.cur.dish=${dish};globalThis.__s=P.hap.cur`);const [a,b]=G.x('stoveBand()');at(G,(a+b)/2);for(let i=0;i<10*60&&G.x('!__s.out');i++){at(G,(a+b)/2);G.x('P.q=[];step(1/60,[0,0])')}
    eq(G.x('__s.out'),'good','出好菜');G.render();ok(dish===0?G.x('P.hp>30'):dish===1?G.x('P.money===STOVE.fishCoin'):G.x('P.pend===STOVE.riceP||mode==="pick"'),'奖励 '+dish);ok(G.x('P.dishes.stove'),'算一道菜')}
  const B=quiet();B.x("P.wp={};P.money=0;happenForce('stove');globalThis.__s=P.hap.cur;const e=add('nian',__s.x+150,__s.y);e.sp=0;e.dmg=0;e.hp=e.mhp=1e6;globalThis.__e=e");for(let i=0;i<8*60&&B.x('!__s.out');i++){at(B,20);B.x('step(1/60,[0,0])')}eq(B.x('__s.out'),'burnt','糊');ok(B.x('__e.stun>2'),'熏晕');eq(B.x('P.money'),B.x('STOVE.smokeCoin'),'也有点好处');B.render();
  const N=quiet();N.x("P.wp={};P.money=0;happenForce('stove')");for(let i=0;i<33*30&&N.x('P.hap.cur');i++){at(N,900);N.x('step(1/30,[0,0])')}eq(N.x('P.hap.cur'),null,'收场');eq(N.x('P.money'),0,'没去没事');
  ok(G0().x('HAPS.stove.d').includes(`${G0().x('STOVE.need')} 秒`),'说明与常量一致');
}],
['抢花炮：捡到送进终点圈有头彩；小年兽叼走后打中就掉；换场不残留；走直线能赢',()=>{
  const G=quiet();G.x("P.wp={};P.money=0;P.labGod=true;happenForce('huapao');globalThis.__s=P.hap.cur");steps(G,1.4);eq(G.x("E.filter(e=>e.snatch).length"),G.x('HUAPAO.n'),'来抢的');G.render();
  G.x("__s.gl[0].x=__s.x;__s.gl[0].y=__s.y;P.x=__s.x+600;__s.safe=0");G.x('step(1/60,[0,0])');ok(G.x('__s.who===__s.gl[0]'),'叼走');G.render();steps(G,.5);G.x("hurt(__s.who,1,'item')");G.x('step(1/60,[0,0])');ok(G.x('__s.who===null'),'打中就掉');
  G.x('for(const e of __s.gl){e.stun=99;e.x+=2000}P.x=__s.x;P.y=__s.y;__s.safe=0');steps(G,.1);ok(G.x('__s.who===P'),'到手');G.render();G.x('P.pend=0;P.money=0;P.x=__s.gx;P.y=__s.gy;step(1/60,[0,0])');eq(G.x('P.money'),G.x('HUAPAO.coin'),'头彩');ok(G.x('P.pend>=HUAPAO.pend'),'强化');G.x('P.q=[];P.pend=0');steps(G,2);eq(G.x('P.hap.cur'),null,'收场');eq(G.x("E.filter(e=>e.snatch).length"),0,'不残留');
  let win=0;for(let seed=1;seed<=8;seed++){const C=quiet({seed});C.x("P.wp={};P.labGod=true;happenForce('huapao')");const s=C.x('P.hap.cur');for(let i=0;i<36*20&&C.x('P.hap.cur')===s&&!s.won;i++){const tx=s.who===C.x('P')?s.gx:s.x,ty=s.who===C.x('P')?s.gy:s.y,x=tx-C.x('P.x'),y=ty-C.x('P.y'),m=Math.hypot(x,y)||1;C.x(`P.q=[];P.pend=0;step(0.05,[${x/m},${y/m}])`)}if(s.won)win++}ok(win>=5,'不靠武器也大多能送到：'+win);
  const H=quiet();H.x("P.wp={};happenForce('huapao');happenStop()");eq(H.x("E.filter(e=>e.snatch).length"),0,'换场收走');
}],
['饺子里有枚硬币：按本局序列交换，猜中给铜钱和强化，猜错也回血；动画走完才出选项，可以直接猜',()=>{
  const G=quiet();G.x("P.wp={};happenForce('coin')");G.render();G.x('P.x=P.hap.cur.x;P.y=P.hap.cur.y');steps(G,1);eq(G.els.title.textContent,'硬币饺子','面板');eq(G.x('opts.length'),0,'先看交换');G.flush();eq(G.x('opts.length'),3,'再挑');eq(G.els.title.textContent,'硬币在哪只里？','标题');
  const seed=G.x('P.q.length,7');const plan=JSON.parse(G.x(`JSON.stringify(dumpPlan(${seed}))`));eq(plan.swaps.length,G.x('DUMP.swaps'),'次数');eq(JSON.stringify(plan),G.x(`JSON.stringify(dumpPlan(${seed}))`),'同种子一样');let at=plan.start;for(const [a,b] of plan.swaps)at=at===a?b:at===b?a:at;eq(at,plan.end,'跟得出来');
  G.x(`P.money=0;P.pend=0;dumpPick(${seed});take(${plan.end})`);eq(G.x('P.money'),G.x('DUMP.coin'),'猜中');eq(G.x('P.pend'),G.x('DUMP.pend'),'强化');eq(G.x('mode'),'play','关面板');
  G.x(`P.money=0;P.pend=0;P.hp=10;dumpPick(${seed});take(${(plan.end+1)%3})`);eq(G.x('P.money'),0,'猜错');eq(G.x('P.hp'),10+G.x('DUMP.heal'),'吃到饺子');
  G.x(`dumpShow(${seed})`);G.click('直接猜');eq(G.x('opts.length'),3,'跳过');G.x('close()');G.flush();eq(G.x('mode'),'play','关掉后旧动画不再弹面板');
}],
['亲戚来串门：走近敲锣、大招、回嘴都掉红包，不理就自己走；问题里没有扎心话题',()=>{
  const force=()=>{const G=quiet();G.x("P.wp={};P.money=0;happenForce('kin');globalThis.__s=P.hap.cur;__s.L.splice(1);globalThis.__k=__s.L[0]");return G};
  const G=force();G.render();for(let i=0;i<200&&!G.x('__k.happy');i++){G.x('P.x=__k.x+100;P.y=__k.y;P.q=[];step(1/60,[0,0])')}eq(G.x('P.money'),G.x('KIN.coin'),'敲锣');G.render();steps(G,4);eq(G.x('P.hap.cur'),null,'走了');
  const U=force();steps(U,.2);U.x('P.ult=100;ult()');U.x('step(1/60,[0,0])');ok(U.x('__k.happy'),'大招震碎');eq(U.x('P.money'),U.x('KIN.coin'),'大招红包');
  const R=force();steps(R,1);R.x('P.x=__k.x;P.y=__k.y');steps(R,.1);eq(R.els.title.textContent,'亲戚问你话呢','回嘴面板');R.x('take(0)');eq(R.x('P.money'),R.x('KIN.reply'),'回嘴红包');eq(R.x('mode'),'play','回到游戏');
  const N=force();for(let i=0;i<33*30&&N.x('P.hap.cur');i++){N.x('P.x=__k.x+600;P.y=__k.y;step(1/30,[0,0])')}eq(N.x('P.hap.cur'),null,'到点走');eq(N.x('P.money'),0,'没惩罚');
  ok(!/工资|对象|成绩|结婚|生娃|考/.test(G.x('JSON.stringify(KIN_ASK)')),'不问扎心的');
}],
['滚雪球：只在下雪时出现、一局一次；推着走越滚越大，撞飞妖怪后碎开',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=true;T=200;P.need=1e12");steps(G,3);eq(G.x('P.hap.cur'),null,'没下雪不出现');G.x('for(P.hap.seed=1;!sbLucky(P.hap.seed);)P.hap.seed++');G.x("fortune('snow')");steps(G,3);eq(G.x('P.hap.cur.k'),'snowball','下雪出现');G.render();
  G.x("globalThis.__s=P.hap.cur;globalThis.__r=__s.R;P.money=0;P.hp=30");for(let i=0;i<60*16&&G.x('!__s.boom');i++){const dx=G.x('__s.x-P.x'),dy=G.x('__s.y-P.y'),m=Math.hypot(dx,dy)||1;G.x(`P.q=[];P.pend=0;if(${i}%40===0&&E.length<20){const e=add('nian',__s.x+${dx/m}*70,__s.y+${dy/m}*70);e.sp=0;e.dmg=0}step(1/60,[${dx/m},${dy/m}])`);if(i===300){ok(G.x('__s.R>__r'),'变大');G.render()}}
  ok(G.x('__s.boom'),'最后碎开');ok(G.x('__s.n>0'),'撞飞了妖怪 '+G.x('__s.n'));ok(G.x('P.money<=SNOWBALL.coinMax+40'),'铜钱有上限');steps(G,1.5);eq(G.x('P.hap.cur'),null,'收场');G.x("P.wx=null;fortune('snow')");steps(G,3);eq(G.x('P.hap.cur'),null,'一局一次');
  ok(!G.x('hapPool().includes("snowball")'),'不进抽签');
}],
['年夜饭：攒够几种吃的才开席，一局一次；绕桌跑转得快、甩得多；吃完团圆给奖励；Boss 在场不开',()=>{
  const eat=(G,list)=>{for(const k of list)G.x(`use('${k}')`);G.x('P.q=[];P.pend=0')};
  const G=quiet();G.x("P.wp={};P.labGod=true;T=300");eat(G,['dumpling','laba','candy','wine','dumpling']);steps(G,.3);eq(G.x('P.hap.cur'),null,'四种不够');eat(G,['cake']);G.x('T=100;P.hap.last=T');steps(G,.3);eq(G.x('P.hap.cur'),null,'太早不开');G.x('T=420;P.hap.last=T');G.x("bossIn('xi');BS[0].sp=0;BS[0].cd=1e9");steps(G,.3);eq(G.x('P.hap.cur'),null,'Boss 在场不开');G.x('BS=[];E=[]');steps(G,.3);eq(G.x('P.hap.cur.k'),'feast','开席');G.render();
  const run=circle=>{const H=quiet();H.x("P.wp={};P.labGod=true;happenForce('feast');globalThis.__s=P.hap.cur");steps(H,1.8);let a=Math.PI/2;for(let i=0;i<60*6;i++){if(circle){a+=1/60*1.2;H.x(`P.x=__s.x+${Math.cos(a)*150};P.y=__s.y+${Math.sin(a)*150}`)}H.x('P.q=[];P.pend=0;step(1/60,[0,0])')}H.render();return H.x('__s.n')};
  const a=run(false),b=run(true);ok(a>2&&b>a*2,`绕着跑甩得多：${a} 对 ${b}`);
  G.x("globalThis.__s=P.hap.cur;P.hp=30;P.money=0;P.pend=0;const e=add('nian',P.x+200,P.y);e.sp=0;e.dmg=0;const q=add('stone',P.x-200,P.y,{el:6,z:2});q.sp=0;q.dmg=0;q.hp=q.mhp=1e7;globalThis.__e=e;globalThis.__q=q;__s.t=FEAST.rise+FEAST.sec-.01");G.x('step(1/60,[0,0])');G.render();
  ok(G.x('__e.hp<=0'),'小怪清掉');ok(G.x('__q.hp>0&&__q.hp<__q.mhp*.8'),'精英只掉血');ok(G.x('P.hp>30'),'回血');ok(G.x('P.money>=FEAST.coin'),'铜钱');G.x('P.q=[];P.pend=0');steps(G,3);eq(G.x('P.hap.cur'),null,'收场');steps(G,1);eq(G.x('P.hap.cur'),null,'一局一次');
  G.x('begin(false)');ok(!G.x('P.dishes'),'重开清零');
}],
['第二批收场和图鉴：年兽登场、死亡、跨年、重开、跳时间都收干净；清场伤害对长腿红包只打一下；说明里的数字来自常量',()=>{
  const cases={'年兽登场':G=>{G.x("bossIn('boss');step(1/60,[0,0])")},'死亡':G=>G.x('over(false)'),'跨年':G=>G.x("finaleStart('dawn',()=>{})"),'重开':G=>G.x('begin(false)')};
  for(const k of['account','hotpot','stove','huapao','coin','kin','snowball','feast'])for(const[n,f]of Object.entries(cases)){const G=quiet();G.x(`P.wp={};happenForce('${k}')`);steps(G,.3);f(G);eq(G.x('P.hap&&P.hap.cur||null'),null,`${k} 遇到${n}`);eq(G.x("E.filter(e=>e.snatch||e.glut).length"),0,`${k} ${n} 场上`);ok(!G.x('P.warm'),'加成');G.render()}
  const C=quiet();C.x("P.wp={};happenForce('coin');pcStart(false)");const t=C.x('P.hap.cur.t');steps(C,1);eq(C.x('P.hap.cur.t'),t,'剪窗花时定住');C.render();
  const R=quiet();R.x("P.wp={};happenForce('feast');side2Force('thief');P.hap.cur.t=FEAST.rise+FEAST.sec;P.hap.thief.e.x=P.x+60;P.hap.thief.e.y=P.y");R.x('step(1/60,[0,0])');ok(R.x('P.hap.thief&&P.hap.thief.e.hp>0'),'不会一下带走');
  const G=quiet(),d=G.x('JSON.stringify(Object.fromEntries(Object.entries(HAPS).map(([k,v])=>[k,v.d])))');for(const s of[`${G.x('POT.sec')} 秒`,`${G.x('HUAPAO.coin')} 铜钱`,`${G.x('DUMP.coin')} 铜钱`,`${G.x('FEAST.need')} 种`,`血少 ${Math.round(G.x('ACCT.sweet')*100)}%`])ok(d.includes(s),'说明应含 '+s);
  G.x('menu("dex")');ok(G.els.menu.innerHTML.includes('年俗见闻'),'图鉴');
  const L=quiet({seed:5});const seq=x=>{const H=quiet({seed:5});H.x(`const h=hapState();if(${x})happenStart('snowball');h.cur=null;happenStart('rain')`);return H.x('P.hap.cur.r()')};eq(seq(1),seq(0),'按条件出现的不改抽签序列');
}],
['福地头一回说明白；灶王爷来时手边没糖就掉一串糖葫芦；雪球约一半的局才有',()=>{
  const G=quiet();G.x("P.wp={};fuTake({})");ok(G.x('P.note.s').includes('每秒回 3 血'),'说明福地');ok(G.x('M.seen.fuTip'),'记下');G.x("P.note.s='';P.fu.zone=null;fuTake({})");ok(!G.x('P.note.s').includes('福地：'),'只说一次');
  const A=quiet();A.x("P.wp={};GEM.length=0;happenForce('account')");eq(A.x("GEM.filter(q=>q.k==='candy').length"),1,'掉一串');
  const B=quiet();B.x("P.wp={};GEM.length=0;P.bf.candy=9;happenForce('account')");eq(B.x("GEM.filter(q=>q.k==='candy').length"),0,'手边有就不掉');
  const n=B.x('Array.from({length:400},(_,i)=>+sbLucky(i*7919)).reduce((a,b)=>a+b,0)');ok(n>170&&n<270,'约一半 '+n);
}],
['审查修复：两个标签页的窗花、撞击次数、生肖、强化等级互不覆盖',()=>{
  const G=quiet();G.x("M.ramSum=900;M.zo='pig';M.up.hp=4;M.money=5000;save();M.ramSum=960");const put=o=>G.x(`localStorage.setItem('nian2',${JSON.stringify(JSON.stringify({...JSON.parse(G.x("localStorage.getItem('nian2')")),...o}))})`);
  put({ramSum:950,zo:'tiger',up:{hp:5}});G.x("$('menu').onclick({target:{closest:()=>({dataset:{up:'hp'}})}})");eq(G.x('M.up.hp'),5,'不会买到 6 级');eq(G.x('M.money'),5000,'没扣钱');eq(G.x('M.ramSum'),1010,'次数相加');eq(G.x('M.zo'),'tiger','用最新选的');
}],
['审查修复：生肖强化不动升级牌的序列；虎的被动对自己的招有效；羊的回血和说明一致；排队的面板等生肖登场；进巡游收掉旧招',()=>{
  const S=quiet();S.x("P.wp={};P.zo=zdNew('sheep');P.hp=20;P.mhp=100;P.ult=100;globalThis.__heal=0;ult()");S.x("P.up={};globalThis.__h0=P.hp");for(let i=0;i<400&&S.x('zdBusy()');i++)S.x("P.inv=9;P.pend=0;P.q=[];step(1/60,[0,0])");ok(S.x('P.hp')>=S.x('__h0')+16-.01&&S.x('P.hp')<S.x('__h0')+19,'回 16：'+S.x('P.hp'));
  const Q=quiet();Q.x("P.wp={};P.zo=zdNew('pig');P.ult=100;ult();P.pend=1;P.q.push(()=>{})");steps(Q,.1);eq(Q.x('mode'),'play','先等等');Q.x('lfStart(()=>{})');ok(!Q.x('zdBusy()'),'巡游开始就收掉');
  const L=create({seed:4});L.x("labSetup();labDo('preset','clear');labStart();zdSet('pig',2);P.labUlt=1;ult()");steps(L,.5);const n=L.x('P.zo.n');L.x('ult()');eq(L.x('P.zo.n'),n,'没放完不重来');
  const a=quiet();a.x("P.daily=true;P.day=20261225;P.zo=zdNew('pig');P.lv=9;globalThis.__u=0;rn.up=()=>(__u++,.5);roll()");const u=a.x('__u');a.x("P.zo=zdNew('');__u=0;roll()");eq(a.x('__u'),u,'抽牌次数一样');
}],
['审查修复：年夜饭避开返场，被打断能再开；火锅收摊馋鬼散掉；串住叼炮的会掉；换场不弹旧面板；见闻记录不互相覆盖；猜错吃饺子也算一道菜',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=true;P.won=true;P.wonAt=600;T=890;hapState().last=T;P.dishes={dumpling:1,laba:1,candy:1,wine:1,cake:1}");G.x('ownAuto(P.hap)');eq(G.x('P.hap.cur'),null,'返场前不开');G.x('T=700;ownAuto(P.hap)');eq(G.x('P.hap.cur.k'),'feast','平时开');G.x('happenStop()');ok(!G.x('P.hap.had.feast'),'打断不算');
  G.x("happenForce('hotpot');potWave(P.hap.cur);globalThis.__n0=E.length;happenStop()");eq(G.x('E.filter(e=>e.glut).length'),0,'馋鬼散了');
  G.x("happenForce('huapao');globalThis.__hs=P.hap.cur;__hs.t=3;__hs.who=__hs.gl[0];__hs.hp=__hs.who.hp;__hs.gl[0].x=P.x+300;__hs.gl[0].skw=T;hpkStep(__hs,1/60)");eq(G.x('__hs.who'),null,'串住就掉');
  G.x("happenStop();P.q=[];hapAsk(()=>{});P.q.push(()=>{});hapUnask()");eq(G.x('P.q.length'),1,'只清见闻的面板');
  const M2=quiet();M2.x("save();const d=JSON.parse(localStorage.getItem('nian2'));d.hap={met:{feast:1},left:[]};localStorage.setItem('nian2',JSON.stringify(d));hapMark('snowball')");ok(M2.x("JSON.parse(localStorage.getItem('nian2')).hap.met.feast"),'别的页见过的还在');
  M2.x("P.dishes={};P.hp=10;dumpPick(3);const w=(dumpPlan(3).end+1)%3;opts[w].go()");ok(M2.x('P.dishes.dumpling'),'算一道菜');
}],
['舞龙接龙：开局 8 节不变，吃一样接一节、到顶为止；武器按节挂上去，只发自己那一份，伤害打折',()=>{
  const G=quiet({ch:'dragon'});G.x('P.wp={};P.eat=0;P.drg.ate=0');eq(G.x('P.seg.length'),8,'开局节数');
  G.x("use('candy')");steps(G,.1);eq(G.x('P.seg.length'),9,'吃一样接一节');G.x('P.eat+=99');steps(G,.1);eq(G.x('P.seg.length'),G.x('DRG.max'),'有上限');ok(!G.x('P.drg.gold'),'没有进化武器不化龙');
  const H=quiet({ch:'dragon'});H.x('P.wp={thunder:3,cracker:3,gong:3,ironI:3,lantern:3}');eq(H.x('dragonHung().join()'),'cracker,gong','8 节挂两样，雷符不挂');H.x('roleLabDo()');eq(H.x('dragonHung().length'),4,'长满挂四样');
  H.x("P.wp={cracker:3};P.cd={cracker:9};B=[];const e=add('stone',P.x+120,P.y);e.sp=0;P.drg.arm={}");steps(H,.7);const m=H.x("B.filter(b=>b.k==='cracker').map(b=>b.d)");ok(m.length>0,'龙身会发爆竹');ok(m.every(d=>Math.abs(d-18*H.x('DRG.arm.m'))<1e-9),'打折：'+m);
  G.x("P.wp={lantern:3}");steps(G,.1);ok(G.x('P.lan.length')>=5,'挂着的灯笼也能烧子弹');G.render();
}],
['舞龙接龙：翻滚甩尾扫开一圈、一次只打一下，留下纸龙到点消失；长满加进化武器化金龙，收场后龙还在、场上收干净',()=>{
  const G=quiet({ch:'dragon'});G.x("P.wp={};P.inv=99;P.dx=1;P.dy=0;for(const s of P.seg)s.x=P.x-900;const e=add('stone',P.x+90,P.y+70);e.hp=e.mhp=1e9;e.sp=0;dash()");steps(G,.2);const d=G.x('1e9-E[0].hp');ok(d>0,'甩到了');ok(G.x('P.drg.paper.length')===1&&G.x('P.drg.paper[0].p.length')>=4,'留下纸龙');G.render();
  steps(G,G.x('DRG.paper.sec')+.2);eq(G.x('P.drg.paper.length'),0,'纸龙到点消失');ok(!G.x('P.drg.whip'),'甩完了');ok(G.x('P.seg.every((s,i)=>Math.hypot(s.x-(i?P.seg[i-1]:P).x,s.y-(i?P.seg[i-1]:P).y)<24)'),'龙身接回来');
  G.x("P.wp={cracker:6};P.evo={cracker:1};roleLabDo()");steps(G,.1);eq(G.x('P.drg.gold'),1,'化龙');eq(G.x('heroKey()'),'dragon2','换金龙装');G.x('dash()');steps(G,.5);G.render();
  G.x('dash();step(1/60,[0,0]);festClear()');ok(!G.x('P.drg.whip')&&!G.x('P.drg.paper.length'),'收干净');eq(G.x('P.seg.length+P.drg.gold'),25,'长度和金龙留着');steps(G,.1);
  G.x('labExit();reset();');eq(G.x('P.seg.length'),8,'重开是短龙');
}],
['厨子：打跑妖怪掉食材，捡够五样自动开锅，多的那样定菜；四道菜都有用；同种子掉的一样',()=>{
  const G=quiet({ch:'chef'});G.x("P.wp={};const e=add('nian',P.x+30,P.y);e.hp=0;die(e)");eq(G.x('P.chef.list.length'),1,'掉食材');steps(G,.6);eq(G.x('P.chef.got.length'),1,'自动飞过来');
  eq(G.x("chefDish(['meat','fish','fish','chili','dough'])"),'fish','多的定菜');eq(G.x("chefDish(['meat','meat','fish','fish','chili'])"),'fish','一样多听后捡的');
  const cook=k=>{G.x(`E=[];P.hp=50;P.sh=0;P.chef.hot=0;P.money=0;P.ladleOff=1;chefLab('${k}');const o=add('stone',P.x+80,P.y);o.hp=o.mhp=1e9;o.sp=0;o.dmg=0`);const n=G.x('P.chef.n');steps(G,.1);ok(G.x('P.chef.wok'),'支锅');eq(G.x('P.chef.got.length'),0,'食材下锅');G.render();steps(G,G.x('CHEF.wok.sec'));eq(G.x('P.chef.n'),n+1,'出锅');G.render()};
  cook('meat');ok(G.x('P.hp')>=50+G.x('P.mhp*CHEF.heal')-1,'回血');const p=G.x('pw()');cook('chili');ok(Math.abs(G.x('pw()')/p-1-G.x('CHEF.hot.pw'))<1e-9,'火力');cook('dough');eq(G.x('P.chef.dump.length'),G.x('CHEF.dump.n'),'甩饺子');steps(G,3);eq(G.x('P.chef.dump.length'),0,'饺子砸完');cook('fish');ok(G.x('E[0].stun')>0,'震晕');eq(G.x('P.money'),G.x('CHEF.fish.money'),'铜钱');
  G.x("P.hp=P.mhp;P.sh=0;chefLab('meat')");steps(G,1.5);eq(G.x('P.sh'),1,'满血给护盾');
  G.x("chefLab('dough');step(1/60,[0,0]);step(1/60,[0,0]);festClear()");ok(!G.x('P.chef.wok')&&!G.x('P.chef.list.length'),'收干净');
  const seq=()=>{const Q=quiet({ch:'chef',seed:9});return Q.x("P.wp={};const o=[];for(let i=0;i<8;i++){P.chef.next=0;const e=add('nian',0,0);e.hp=0;die(e);o.push(P.chef.list.at(-1).k);P.chef.list=[]}o.join()")};eq(seq(),seq(),'同种子一样');
  G.x("P.chef.list=[];happenForce('hbman');P.hap.cur.e.x=P.x+40;P.hap.cur.e.y=P.y;P.chef.ladle.cd=0");steps(G,.3);ok(G.x('P.hap.cur.hits<=2'),'长腿红包只算打中几下');
}],
['小年兽：小年兽妖怪先愣一下再跟着走，精英和 Boss 不跟；凑够了吼一声撒出去；怕响但更狠',()=>{
  const G=quiet({ch:'cub'});G.x("P.wp={};P.inv=99;const k=P.kills;const e=add('nian',P.x+100,P.y);e.hp=e.mhp=1e9");steps(G,.1);eq(G.x('P.cub.come.length'),1,'愣住');eq(G.x('P.cub.f.length'),0,'还没入队');ok(!G.x('nearest(P.x,P.y,900)'),'不被索敌');G.x('boom(P.x+100,P.y,200,1e9,"cracker")');G.render();steps(G,1.5);eq(G.x('P.cub.f.length'),1,'炸不死，跟着走');eq(G.x('E.length'),0,'不再是敌人');eq(G.x('P.kills'),1,'算打跑');G.render();
  G.x("const s=add('stone',P.x+90,P.y);s.hp=s.mhp=1e9;s.sp=0;add('nian',P.x+100,P.y+20,{el:6}).hp=1e9");steps(G,4);eq(G.x('P.cub.f.length'),1,'别的不跟');
  {const Q=quiet({ch:'cub'});Q.x("P.wp={};P.inv=99;for(let i=0;i<3;i++){const e=add('nian',P.x+100,P.y+i*30);e.hp=e.mhp=1e9;e.sp=0}");steps(Q,1);eq(Q.x('E.length'),2,'一次只来一只');steps(Q,Q.x('CUB.joinCd'));eq(Q.x('E.length'),1,'隔一阵再来一只');Q.x('festClear()');eq(Q.x('P.cub.come.length'),0,'跑来的也收干净')}
  G.x('cubFill()');steps(G,.5);eq(G.x('P.cub.f.length'),0,'撒出去了');ok(G.x('P.cub.shot.length')>0,'飞出去');G.render();steps(G,1.2);eq(G.x('P.cub.shot.length'),0,'到点收');ok(G.x('P.dmg.cub')>0,'有伤害');
  const hit=(ch,src)=>{const Q=quiet({ch});Q.x("P.wp={};const e=add('stone',P.x+500,P.y);e.hp=e.mhp=1e9");let n=0;for(let i=0;i<300;i++){const a=Q.x('E[0].hp');Q.x(`E[0].hp=1e9;hurt(E[0],100,'${src}',0,0,1)`);n+=1e9-Q.x('E[0].hp')}return n};
  const r=hit('cub','cracker')/hit('lion','cracker');ok(Math.abs(r-G.x('CUB.loudMul'))<.05,'爆竹更狠 '+r);ok(Math.abs(hit('cub','thunder')/hit('lion','thunder')-1)<.05,'别的不变');
  G.x("P.wp={cracker:1};P.cub.scare=0;const v0=speed();const e2=add('bat',P.x+120,P.y);e2.hp=1e9");const v=G.x('speed()');G.x('step(1/60,[0,0])');ok(G.x('P.cub.jump')>0&&G.x('speed()')>v,'吓一跳跑得快');eq(G.x('heroKey()'),'cubJ','换表情');G.render();
  G.x('cubFill();festClear()');eq(G.x('P.cub.f.length'),0,'收干净');
}],
['小年兽：年兽登场认亲、给压岁钱、撕层有话说；真身也认得',()=>{
  for(const k of['boss','boss2']){const G=quiet({ch:'cub'});G.x(`P.wp={};P.need=1e9;P.labGod=true;P.money=0;T=600;bossIn('${k}')`);steps(G,2);eq(G.x('P.cub.elder.s'),G.x('ELDER.hi'),'认亲');ok(G.x('BS[0].stun')>0,'愣住');G.render();steps(G,2.7);ok(G.x('[ELDER.reply,ELDER.hi2].includes(P.quip.s)'),'回话');
    G.x('GEM=[]');steps(G,G.x('CUB.elder.every'));ok(G.x('ELDER.gift.includes(P.cub.elder.s)'),'压岁钱');G.x('BS[0].fear=FEAR.max');steps(G,.2);ok(G.x('ELDER.torn.includes(P.cub.elder.s)'),'撕层');G.render()}
  const L=quiet();L.x("P.wp={};bossIn('boss')");steps(L,2);ok(!L.x('P.cub'),'别的角色没有');
}],
['隐藏角色：没解锁时菜单和图鉴只给提示，点了不花钱不选中；吓跑年兽两次才解锁，打死和练功房不算；旧存档、坏数据不报错',()=>{
  const G=create({seed:1,storage:{nian2:JSON.stringify({money:500,own:{lion:1},best:{0:{t:600,k:9,w:3}},ch:'cub'})}});eq(G.x('M.ch'),'lion','没解锁的退回舞狮少年');
  for(const p of['main','dex']){G.x(`menu('${p}')`);const h=G.els.menu.innerHTML;ok(!h.includes('守岁小年兽'),p+' 不剧透');ok(h.includes('？？？'),p+' 有问号')}
  G.els.menu.onclick({target:{closest:()=>({disabled:false,dataset:{ch:'cub'}})}});eq(G.x('M.ch+M.money'),'lion500','点了没用');
  const win=(Q,away)=>{Q.x(`begin(false);opened=-1e9;if(mode==='pick')take(0);P.won=true;P.nianAway=${away};P.money=0;over(true)`);return Q.els.menu.innerHTML};
  ok(!win(G,0).includes('cubcard'),'打死的不算');eq(G.x('cubAway()'),0,'没涨');ok(win(G,1).includes('小脑袋'),'第一次有伏笔');G.x('settle(true);over(true)');eq(G.x('cubAway()'),1,'一局只算一次');ok(win(G,1).includes('守岁小年兽'),'第二次解锁');eq(JSON.parse(G.store.nian2).own.cub,1,'存下来了');ok(!win(G,1).includes('cubcard'),'只惊喜一次');
  G.x('menu()');ok(G.els.menu.innerHTML.includes('守岁小年兽'),'解锁后显示');
  for(const away of['"x"','null','-5','1e9','[]']){const B=create({seed:1,storage:{nian2:`{"away":${away},"own":{"lion":1}}`}});B.x("menu();menu('dex')");ok(B.x('Number.isInteger(cubAway())&&cubAway()>=0&&cubAway()<=99'),'坏数据 '+away)}
  const L=create({seed:3});L.x('save()');const raw=L.store.nian2;L.x("labSetup();labDo('ch','cub');labDo('ch','cub');labStart();P.nianAway=1;settle(true);over(true)");eq(L.x('P.ch'),'cub','练功房能选');ok(!L.els.menu.innerHTML.includes('cubcard'),'练功房不算');L.x('labToMenu()');eq(L.store.nian2,raw,'存档不变');
}],
['三个角色：台词、暂停面板、图鉴、巡游、合影、窗花、生肖都正常，说明里的数和常量一致；跳时间后接着跑',()=>{
  const q=G0().x('QUIP_LINES');for(const ch of['chef','cub']){eq(q[ch].length,10,ch+' 台词');ok(q[ch].every(l=>l.s.length<=12),ch+' 台词太长');for(const c of['start','bossKill','low','eat','ult','many','bossIn','win'])ok(q[ch].some(l=>l.c.includes(c)),ch+' 缺 '+c)}
  for(const ch of['dragon','chef','cub']){
    const G=create({seed:5});G.x(`labSetup();labDo('ch','${ch}');if(labCfg.ch!=='${ch}')labDo('ch','${ch}');labStart();P.labGod=true;P.wp={cracker:6,lantern:6};P.evo={cracker:1};roleLabDo('dough')`);steps(G,1);
    const h=G.x('pauseBoard()');ok(h.includes(G.x(`CH.${ch}.n`)),'暂停面板');ok(!/undefined|NaN/.test(h),'面板文字');ok(!/undefined|NaN/.test(G.x("dexHtml(true)")),'图鉴文字');
    for(const z of ZK){G.x(`zdSet('${z}',2);P.ult=100;ult()`);for(let i=0;i<8;i++){steps(G,.5);G.render()}}
    G.x("BS=[];pcForce(false)");for(let i=0;i<40;i++){steps(G,.25);if(i%4===0)G.render()}
    G.x('labJump(60)');steps(G,1);G.render();ok(G.x('[P.x,P.y,P.hp,...P.seg.flatMap(s=>[s.x,s.y])].every(Number.isFinite)'),'没有 NaN');
    G.x('lfStart(()=>{})');steps(G,1);G.render();G.x('lfSkip(true)');G.x('for(const f of KS_STEPS)f(ksData(true))');
    G.x("setMode('play');P.winT=1");steps(G,1);G.render();ok(G.x('!P.drg?.paper.length&&!P.chef?.wok&&!P.cub?.f.length'),'跨年时收干净');
  }
  const D=G0();ok(D.x('CH.dragon.d').includes(D.x('DRG.max')+' 节'),'最长几节');ok(D.x('CH.chef.d').includes(D.x('CHEF.need')+' 样'),'几样');ok(D.x('CH.cub.d').includes(D.x('CUB.need')+' 只'),'几只');for(const c of['dragon','chef','cub'])ok(D.x(`CH.${c}.d`).includes('生命 '+D.x(`CH.${c}.hp`)),c+' 生命');
}],
['审查修复：解锁先落盘；任务怪不收编不串；换场收走引线电网；龙身灯笼不抢冷却；窜天猴留火；练功房问号先提醒',()=>{
  const A=create({seed:1,storage:{nian2:JSON.stringify({money:9,own:{lion:1},ach:{win:1},away:1,best:{0:{t:600,k:9,w:3}},ch:'lion',df:1})}});
  A.x("begin(false);opened=-1e9;if(mode==='pick')take(0);P.won=true;P.nianAway=1;globalThis.__g=localStorage.getItem;globalThis.__gn=0;localStorage.getItem=k=>{const v=__g.call(localStorage,k);if(++__gn===1){const o=JSON.parse(v);o.mute=1;localStorage.setItem(k,JSON.stringify(o))}return v};over(true)");
  eq(JSON.parse(A.store.nian2).own.cub,1,'另一页同时存档也不丢解锁');
  const G=quiet({ch:'cub'});G.x("P.wp={};for(const q of['held','snatch']){const e=add('nian',P.x+30,P.y);e[q]=1;e.sp=0;e.hp=e.mhp=1e6}");steps(G,1);eq(G.x('P.cub.f.length'),0,'任务怪不跟着走');
  const Q=quiet();Q.x("P.fuse={p:[[0,0]],t:9,lit:true,c:0};P.nets=[{p:[[0,0],[9,9]],t:0,l:9,d:1,tk:0}];P.fcs=[{x:0,y:0,a:0,lit:1,t:0,n:0}];festClear()");ok(Q.x('!P.fuse&&!P.nets.length&&!P.fcs.length'),'收干净');
  const M1=()=>{const m=quiet();m.x("P.wp={firework:6,lantern:3};P.evo={firework:2};P.cd={};const e=add('stone',P.x+150,P.y);e.sp=0;e.hp=e.mhp=1e7;E.push()");return m},a=M1(),b=M1();a.x("monkeyFire({x:P.x,y:P.y,m:1})");b.x("monkeyFire({x:P.x,y:P.y,m:1})");eq(a.x("B.filter(q=>q.k==='monkey').map(q=>q.vx).join()"),b.x("B.filter(q=>q.k==='monkey').map(q=>q.vx).join()"),'起飞一样');
  let fire=0;for(let i=0;i<40&&!fire;i++){steps(a,.05);fire=a.x("ZN.filter(z=>z.k==='fire').length")}ok(fire>0,'火海还在');
  const L=create({seed:3});L.x("labSetup();labDo('ch','cub')");eq(L.x('labCfg.ch'),'lion','先提醒');ok(L.els.menu.innerHTML.includes('再点一次')&&!L.els.menu.innerHTML.includes('守岁小年兽'),'不剧透');L.x("labDo('ch','cub')");eq(L.x('labCfg.ch'),'cub','再点就能试');
  const lv=ev=>{const l=create({seed:3});l.x(`labSetup();labDo('preset','clear');labCfg.wp={cracker:6};labCfg.evo={cracker:${ev}};labStart()`);return l.x('P.lv')};eq(lv(1),lv(2),'两条进化一样算');
}],
['新角色和年俗见闻一起：厨子的菜算进年夜饭；八样事件配三个角色都能跑完、画得出、没有 NaN',()=>{
  const C=quiet({ch:'chef'});C.x("P.dishes={};chefLab('meat')");steps(C,2);ok(C.x('P.dishes.chef'),'算一样');ok(C.x("Object.keys(FEAST_NAME).every(q=>DISH_SP[q])"),'每样都有图');
  for(const ch of['dragon','chef','cub'])for(const h of['hotpot','stove','huapao','snowball','feast']){const G=quiet({ch});G.x(`P.labGod=true;P.wp={cracker:6,lantern:3};P.dishes={dumpling:1,laba:1,candy:1,wine:1,cake:1};roleLabDo('dough');happenForce('${h}')`);for(let i=0;i<20;i++){steps(G,.5);if(i%5===0)G.render()}ok(G.x('[P.x,P.y,P.hp,...E.flatMap(e=>[e.x,e.y,e.hp])].every(Number.isFinite)'),ch+h)}
}],
['操作设置和快速体验：换手能存、旧存档默认右边；每一段都能跑、画得出，不弹升级，不动存档和自己的配置，能一路点“下一段”',()=>{
  const A=create({seed:1,storage:{nian2:JSON.stringify({money:7,own:{lion:1}})}});ok(!A.x('lefty()'),'默认右边');A.x("handSet('l')");eq(JSON.parse(A.store.nian2).hand,'l','存下来');eq(JSON.parse(A.store.nian2).money,7,'别的不动');ok(A.x('handTip()').includes('左下角'),'提示跟着变');A.x("handSet('r')");ok(!A.x('lefty()'),'换回来');
  const G=create({seed:2});G.x("save();labSetup();labCfg.wp={gong:3};labSaveCfg()");const raw=G.store.nian2,L=G.x('tourList().map(s=>s.k)');eq(new Set(L).size,L.length,'不重名');ok(G.x('tourList().every(s=>SP[s.icon])'),'都有图标');ok(!G.els.menu.innerHTML.includes('守岁小年兽'),'不剧透');
  G.x(`tourGo('${L[0]}')`);
  for(let i=0;i<L.length;i++){const k=L[i];eq(G.x('P.tour'),k,'第几段');if(k==='win')ok(G.x('P.winT>0'),'跨年在播');if(k==='lantern')ok(G.x('lfOn()'),'在巡游');if(G.x(`!!HAPS['${k}']`))eq(G.x('P.hap.cur?.k||P.hap.cur?.id||"有"')!=='',true,k);
    for(let j=0;j<4;j++){steps(G,.5);G.render()}ok(G.x('[P.x,P.y,P.hp].every(Number.isFinite)'),k);G.x("if(mode!=='play'){labOpenFlag=false;close()}");ok(G.x('tourNext()'),k+' 能接下一段')}
  eq(G.x('P.tour'),L[0],'转一圈回到头');eq(G.x('labCfg.wp.gong'),3,'自己的配置还在');eq(G.x('Object.keys(labCfg.wp).length'),1,'没混进体验装备');G.x('labToMenu()');eq(G.store.nian2,raw,'存档没动');
}],
['快速体验打年兽：捡年兽掉的铜钱不会狂升级，铜钱也正常；暂停时画面不抖',()=>{
  const G=create({seed:2});G.x("labSetup();tourGo('nian')");const lv=G.x('P.lv');
  for(let i=0;i<3;i++){G.x('nianFear(FEAR.max)');for(let j=0;j<16;j++){G.x("for(const q of GEM)q.x=P.x,q.y=P.y;if(!(P.winT>0))P.pend++");steps(G,.25);ok(G.x("mode==='play'"),'没弹面板')}}
  ok(G.x('P.money')>0,'捡到了铜钱');eq(G.x('P.lv'),lv,'等级不动');ok(G.x('P.money')<5000,'铜钱正常：'+G.x('P.money'));
  const H=quiet();H.x("P.shake=1;globalThis.__tr=[];const t=g.translate;g.translate=(...a)=>{__tr.push(a.join());return t?.apply(g,a)}");
  const shot=()=>{H.x('__tr.length=0;draw()');return H.x('__tr.join(";")')};
  H.x("setMode('pause')");eq(shot(),shot(),'暂停时两帧一样');
}],
['存档备份：导出再导入一样；新字段不能漏；坏的、改过的、带脏东西的都不收；换错能换回来；写不进去就不动',()=>{
  const cut='8'+'0a0a'.repeat(4),old={money:1234,up:{hp:3},own:{lion:1,dragon:1},wp:{},ach:{win:1},seen:{nian:1},god:{caishen:1},best:{0:{t:600,k:99,w:2}},rid:3,day:{d:20260101,s:88},ch:'dragon',zo:'tiger',map:'town',df:1,winStreak:1,bossStreak:2,ramSum:5,plays:{d:20260101,n:4},lantern:1,hap:{met:{hotpot:1},left:['stove']},away:2,flag:'one',left:{f:[{k:'dumpling',d:20000}]},cuts:[cut],mute:true,qual:'save',hand:'l',logVer:'1.0.0'};
  const A=create({seed:1,storage:{nian2:JSON.stringify(old)}}),code=A.x('svCode()');
  const src=fs.readFileSync(path.join(__dirname,'../src/types.ts'),'utf8').split('interface SaveData {')[1].split('\n}')[0],keys=[...src.matchAll(/^  (\w+)\??:/gm)].map(m=>m[1]);
  ok(keys.length>20,'读到字段');const known=A.x('[...Object.keys(SV_READ),...SV_HERE]');for(const k of keys)ok(known.includes(k),'SaveData 的 '+k+' 没有登记到 savecode.ts');
  const B=create({seed:1,storage:{nian2:JSON.stringify({money:7,own:{lion:1},qual:'full',hand:''})}});B.x("menu('save')");ok(!B.x('!!svBak()'),'没导入过就没有底');
  const put=(G,s)=>{G.x('svInPage()');G.els.svin.value=s;G.click('换成这份存档')};
  put(B,'发给你：\n'+code.replace(/(.{40})/g,'$1\n ')+'\n收好');const m=JSON.parse(B.store.nian2);
  for(const k of keys)if(!['mute','qual','hand','logVer'].includes(k))eq(JSON.stringify(m[k]),JSON.stringify(old[k]),k);
  eq(m.qual,'full','画质留本机的');eq(m.hand,'','左右手留本机的');eq(m.mute,false,'静音留本机的');eq(B.x('P.ch'),'dragon','角色跟着换');ok(B.els.menu.innerHTML.includes('导入好了'),'有提示');
  const C=create({seed:1,storage:{nian2:B.store.nian2}});eq(C.x('M.money'),1234,'刷新后还在');
  B.click('换回导入前的');eq(JSON.parse(B.store.nian2).money,7,'换回来');ok(!('cuts' in JSON.parse(B.store.nian2)),'不混在一起');B.click('换回导入前的');eq(JSON.parse(B.store.nian2).money,1234,'再换过去');
  const raw=B.store.nian2;for(const s of['','你好',code.slice(0,-9),code.replace(/:(.{9})./,(a,b)=>':'+b+(a.at(-1)==='A'?'B':'A'))]){put(B,s);eq(B.store.nian2,raw,'坏的不收：'+s.slice(0,20))}
  const evil=JSON.parse('{"money":"<img>","own":{"nope":1},"seen":{"<b>":1,"__proto__":1,"constructor":1,"nian":1},"best":{"0":{"t":"<i>","k":1e99,"w":-3},"9":{}},"day":{"d":1,"s":"<b>"},"ch":"cub","zo":"x","df":77,"up":{"hp":999},"cuts":["<svg>"],"hap":{"met":null,"left":[1,"<a>"]},"left":{"f":[null]},"flag":"<u>","junk":1}');
  B.store.evil=JSON.stringify(evil);const s=B.x("(()=>{const s=btoa(localStorage.getItem('evil')).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');return `NIAN2:${svSum(s)}:${s}:`})()");
  put(B,s);const e=JSON.parse(B.store.nian2);ok(!/[<>]|junk|proto|nope/.test(B.store.nian2),'脏东西进不来');eq(e.money,0,'钱');eq(e.ch,'lion','没有的角色');eq(e.df,2,'难度');eq(e.up.hp,5,'强化封顶');eq(e.best[0].w,0,'通关');B.x("menu();menu('dex');menu('shop');begin(false)");
  const r2=A.store.nian2,m0=JSON.stringify(A.x('M'));A.x("globalThis.__s=localStorage.setItem;localStorage.setItem=()=>{throw Error('满了')}");put(A,s);eq(A.store.nian2,r2,'存档没动');eq(JSON.stringify(A.x('M')),m0,'内存也没动');ok(A.els.svmsg.textContent.includes('没有动'),'说清楚');
}],
['子页面右上角有关闭：主菜单和开局没有，点了回主菜单，导入页回上一层',()=>{
  const G=create({seed:1}),x=()=>!G.els.shut.hidden;G.x('menu()');ok(!x(),'主菜单没有');ok(!G.x('panelBack()'),'主菜单按 Esc 没事');
  for(const k of['shop','flag','ctl','card','save','dex','log']){G.x(`menu('${k}')`);ok(x(),k+' 有');ok(G.x('panelBack()'),k+' 能关');eq(G.els.title.textContent,'年兽来了',k+' 回主菜单')}
  G.x('svInPage();panelBack()');eq(G.els.title.textContent,'存档备份','导入页回上一层');G.x('begin(false)');ok(!x(),'选武器时没有');
}],
['龙凤剪不挡视野：画的不比判定大，靠近主角变淡，伤害和判定不变',()=>{
  const G=quiet();G.x("P.wp={scissors:6};P.evo={scissors:1};P.cd={};const e=add('stone',P.x+200,P.y);e.sp=0;e.hp=e.mhp=1e7");steps(G,.5);
  const b=G.x("B.filter(b=>b.k==='scissors')");eq(b.length,4,'把数');eq(b[0].d,150,'伤害');eq(b[0].r,36,'判定');ok(38*b[0].z/2<=b[0].r,'画得不超过判定');
  ok(G.x('bigAlpha(0)')<=.35&&G.x('bigAlpha(300)')>=.7,'近淡远清楚');G.render();eq(G.x('g.globalAlpha'),1,'透明度还原');
}],
['空红包的话不会是 undefined；雷符和烟花每轮第一发打最近的，其余随机',()=>{
  const G=quiet();G.x("happenForce('rain');globalThis.__t=[]");
  for(let i=0;i<60;i++){G.x(`TX.length=0;rainOpen({},{x:${-900+i*31},y:${-700+i*23},k:'empty',a:(${-900+i*31}*7+${-700+i*23}*3)%TAU});__t.push(TX[0].s)`)}
  ok(G.x("__t.every(s=>RAIN_EMPTY.includes(s))"),'都是真话');ok(G.x('new Set(__t).size')>=4,'每句都会出现');
  for(const [k,n] of[['thunder',3],['firework',2]]){let far=0;for(let r=0;r<12;r++){const A=quiet();A.reseed(50+r);A.x(`P.wp={${k}:4};P.cd={${k}:0};FX.length=0;for(let i=0;i<14;i++){const e=add('stone',P.x+(i?200+i*4:60)*Math.cos(i*2.4),P.y+(i?200+i*4:60)*Math.sin(i*2.4));e.sp=0;e.hp=e.mhp=1e7}`);
    const p=A.x(`weapons(1/60,P),${k==='thunder'?"FX.filter(f=>f.k==='zap').map(f=>[f.x-P.x,f.y-P.y])":"B.filter(b=>b.k==='firework').map(b=>[b.tx-P.x,b.ty-P.y])"}`).map(q=>Math.hypot(...q));eq(p.length,n,k+' 发数');ok(p[0]<61,k+' 第一发打最近的');if(p.slice(1).some(d=>d>150))far++}ok(far>=8,k+' 其余照旧随机')}
}],
['稳帧：高刷屏连着赶不上才减半，减半后很匀；偶尔顿一下、60 赫兹都不动；新一局恢复',()=>{
  const G=create({seed:1});G.x("globalThis.__pc=(q,ref,late,n,run)=>{let since=0,k=0,gaps=[];for(let i=0;i<n;i++){const raw=ref*(late&&i%late===0?2:1);since+=raw;if(paceTick(q,raw,since,true,run)){gaps.push(since);since=0}}return gaps}");
  const run=(ref,late,n)=>G.x(`(()=>{const q=paceNew();__pc(q,${ref},${late},${n},1);return q.half})()`);
  ok(!run(6.06,0,3000),'顺的不动');ok(!run(6.06,100,3000),'百分之一不动');ok(run(6.06,12,900),'165 赫兹减半');ok(run(8.33,10,900),'120 赫兹减半');ok(!run(16.7,5,3000),'60 赫兹不动');
  const r=G.x("(()=>{const q=paceNew();__pc(q,6.06,12,900,1);const g=__pc(q,6.06,0,400,1);const h=q.half;__pc(q,6.06,0,5,2);return [h,Math.max(...g.slice(2)),Math.min(...g.slice(2)),q.half]})()");
  ok(r[0],'减半');ok(r[1]-r[2]<.01&&Math.abs(r[1]-12.12)<.1,'间隔一样长');ok(!r[3],'新一局恢复');
  // 场面松下来自己回满帧；一直跟不上就越试越少
  const z=G.x("(()=>{const q=paceNew();__pc(q,6.06,12,900,1);const a=q.half;__pc(q,6.06,0,5500,1);const b=q.half;const w=paceNew();__pc(w,6.06,12,900,1);let up=0,was=w.half;for(let i=0;i<49500;i++){__pc(w,6.06,0,0,1);paceTick(w,i%12?6.06:12.12,99,true,1);if(was&&!w.half)up++;was=w.half}return [a,b,up,w.wait]})()");
  ok(z[0]&&!z[1],'回满帧');ok(z[2]>=3&&z[2]<=5,'五分钟只试几次 '+z[2]);ok(z[3]===160,'间隔翻到顶');
}],
['变身：五个角色都能攒满、只变一次、变了不丢；收场再来不报错，舞龙不走这套',()=>{
  for(const ch of['lion','stilts','smith','chef','cub']){
    const G=create({seed:3});G.x(`M.own['${ch}']=1;M.ch='${ch}';begin(false);take(0);if(mode!=='play')close();P.noLv=true`);
    eq(G.x('P.mph.k'),ch,'配齐');eq(G.x('morphRow().length'),1,'面板有一行');ok(G.x("!P.mph.on&&heroKey()==='"+ch+"'"),'先是原样');
    G.x('P.mph.v=MORPH[P.mph.k].need-1');G.x('morphStep(1/60)');ok(!G.x('P.mph.on'),'差一点不变');
    G.x('P.mph.v=MORPH[P.mph.k].need;morphStep(1/60)');ok(G.x('P.mph.on'),'攒满就变');eq(G.x('heroKey()'),ch+'2','换贴纸');
    const at=G.x('P.mph.at');G.x('morphNow();morphNow()');eq(G.x('P.mph.at'),at,'只变一次');
    ok(G.x(`SP['${ch}2'].length===2&&SP['${ch}2']!==SP['${ch}']`),'有自己的两帧');ok(G.x(`morphTip('${ch}').length`)>8,'有说明');
    G.x("P.labGod=true;for(let i=0;i<12;i++)add('nian',P.x+80*Math.cos(i),P.y+80*Math.sin(i))");
    for(let r=0;r<3;r++){G.x("P.rolls++;for(let i=0;i<300;i++){if(mode!=='play')close();step(1/40,[Math.cos(i/30),Math.sin(i/30)])}");G.render();G.x('roleStop()');G.render()}
    ok(G.x('P.mph.on&&Number.isFinite(P.x+P.hp)'),'收场后还在');ok(!/undefined|NaN/.test(G.x('morphRow()[0].t+morphDex(P.ch)')),'文字完整')}
  const D=create({seed:3});D.x("M.own.dragon=1;M.ch='dragon';begin(false)");ok(D.x('P.mph===null&&morphRow().length===0'),'舞龙有自己的金龙')
}],
['变身怎么攒：打跑妖怪、采青、铁花、出菜、收跟班各算各的',()=>{
  const go=ch=>{const G=create({seed:4});G.x(`M.own['${ch}']=1;M.ch='${ch}';begin(false);take(0);if(mode!=='play')close()`);return G};
  let G=go('lion');G.x("const e=add('nian',P.x+50,P.y);e.hp=0;die(e)");eq(G.x('P.mph.v'),1,'一只 1 点');G.x('P.cai++;morphStep(0.01)');eq(G.x('P.mph.v'),1+G.x('MORPH_GAIN.cai'),'采青');G.x('morphStep(0.01)');eq(G.x('P.mph.v'),1+G.x('MORPH_GAIN.cai'),'不重复算');
  G=go('stilts');G.x('P.mph.v=0;morphStep(1)');eq(G.x('P.mph.v'),1,'走稳了');G.x('P.moodHit=T;morphStep(1)');eq(G.x('P.mph.v'),1,'刚挨打不算');
  G=go('smith');G.x("P.mph.v=0;morphHit('ironI');morphHit('cracker')");eq(G.x('P.mph.v'),G.x('MORPH_GAIN.iron'),'只认铁花');
  G=go('chef');G.x("morphDish('meat');morphDish('meat')");eq(G.x('P.mph.v'),2+G.x('MORPH_GAIN.newDish'),'新菜多算');
  G=go('cub');G.x('morphPal()');eq(G.x('P.mph.v'),G.x('MORPH_GAIN.pal'),'收跟班')
}],
['炸开掉落：红包和红纸分两边落、落地前捡不到；越厉害炸得越多；手机上不炸出屏幕，地上道具不会越堆越多',()=>{
  const n={};
  for(const t of['elite','boss','nian']){const G=quiet();G.x(`GEM.length=0;P.wp={};globalThis.__p=cpDrop(P.x,P.y);lootBurst({x:P.x,y:P.y},'${t}','packet',__p)`);
    n[t]=G.x('GEM.length');eq(G.x("GEM.filter(q=>q.k==='packet').length"),1,'一个红包');steps(G,.1);ok(G.x("GEM.filter(q=>q.air).length>GEM.length*.8&&GEM.length==="+n[t]),'飞着的捡不到');
    G.x('for(let i=0;i<60;i++){P.x+=1e4;lootStep;for(const q of GEM)lootStep(q,1/40);P.x-=1e4}');ok(G.x('GEM.every(q=>!q.air)'),'都落地');
    ok(G.x("(()=>{const a=GEM.find(q=>q.k==='packet');return Math.hypot(a.x-__p.x,a.y-__p.y)})()")>200,'分得开');ok(G.x('GEM.every(q=>Math.hypot(q.x-P.x,q.y-P.y)<=Math.min(W,H)*.42+1)'),'不出屏幕');G.render()}
  ok(n.elite<n.boss&&n.boss<n.nian,'越厉害越多');
  const G=quiet();G.x("GEM.length=0;for(let i=0;i<30;i++)lootBurst({x:P.x+900,y:P.y},'boss','scratch',null)");ok(G.x("GEM.filter(q=>ITEM[q.k]||FOOD[q.k]).length")<=G.x('LOOT.full'),'道具有上限');
}],
['金狮王：翻滚是腾空扑出去，落地才打；甩鬃先仰头再扫，每只只挨一下，身后的不挨',()=>{
  const G=quiet();G.x("P.ch='lion';P.mph=morphNew('lion');morphNow();P.wp={};P.mph.o.cd=99;P.dx=1;P.dy=0;P.chg=1;globalThis.__x0=P.x;dash()");
  const d=G.x("(()=>{const e=add('stone',P.x+260,P.y);e.sp=0;e.hp=e.mhp=1e7;globalThis.__e=e;return e.hp})()");steps(G,.2);ok(G.x('P.dash>0&&P.mph.o.fly===1'),'还在空中');eq(G.x('__e.hp'),d,'没落地不打');steps(G,.3);ok(G.x('__e.hp')<d,'落地打到');ok(G.x('P.x-__x0')>150,'扑得远');G.render();
  G.x("E.length=0;globalThis.__a=[0,1,2].map(i=>{const e=add('stone',P.x+110,P.y-50+i*50);e.sp=0;e.hp=e.mhp=1e7;return e});globalThis.__b=add('stone',P.x-170,P.y);__b.sp=0;__b.hp=__b.mhp=1e7;P.dmg.morph=0;P.mph.o.cd=0");
  steps(G,.15);ok(G.x('!!P.mph.o.mane&&__a.every(e=>e.hp===1e7)'),'仰头时不打');G.render();steps(G,.9);ok(G.x('__a.every(e=>e.hp<1e7)'),'扫到都受伤');eq(G.x('__b.hp'),1e7,'身后的没事');ok(G.x('P.dmg.morph')<=3*G.x('LIONM.mane.d*lvD()*pw()')*2.3,'每只只挨一下');ok(G.x('!P.mph.o.mane'),'收住');
}],
['雪天冰面：起步不慢、越跑越快、松手滑一段、掉头慢；小怪会冲过头，精英不滑；雪停就恢复',()=>{
  const go=snow=>{const G=quiet();G.x(`P.wp={};E=[];P.labNoSpawn=true;P.wx=${snow?"{k:'snow',t:99}":'null'};P.x=P.y=0`);const at=()=>G.x('P.x');
    for(let i=0;i<30;i++)G.x('step(1/60,[1,0])');const start=at();for(let i=0;i<90;i++)G.x('step(1/60,[1,0])');const v=G.x('P.vx'),p=at();for(let i=0;i<90;i++)G.x('step(1/60,[0,0])');const slide=at()-p;
    for(let i=0;i<60;i++)G.x('step(1/60,[1,0])');for(let i=0;i<12;i++)G.x('step(1/60,[-1,0])');const back=G.x('P.vx');if(snow){ok(G.x('P.iceTr.length')>0,'有冰痕');G.render();G.x('P.wx=null');for(let i=0;i<30;i++)G.x('step(1/60,[-1,0])');ok(G.x('P.vx')<-G.x('speed()')*.95,'雪停恢复')}
    return{start,v,slide,back}};
  const a=go(0),b=go(1);ok(b.start>a.start*.85,'起步不慢 '+b.start+' / '+a.start);ok(b.v>a.v*1.2,'越跑越快');ok(b.slide>60&&b.slide<260&&a.slide<30,'松手滑多远 '+b.slide);ok(a.back<0&&b.back>0,'掉头慢');
  const foe=el=>{const G=quiet();G.x(`P.wp={};E=[];P.labGod=true;P.labNoSpawn=true;P.wx={k:'snow',t:99};const e=add('nian',P.x-300,P.y,{el:${el}});e.hp=e.mhp=1e9;e.sp=120`);for(let i=0;i<90;i++)G.x('step(1/60,[0,0])');G.x('P.x=E[0].x-200');let x=G.x('E[0].x');for(let i=0;i<6;i++)G.x('step(1/60,[0,0])');return G.x('E[0].x')-x};
  ok(foe(0)>0,'小怪冲过头');ok(foe(6)<0,'精英不滑');
}],
['铁花朝身边的妖怪泼、没有就朝前；铜锣每级都有长进；钟馗、菩萨、分身的说明和效果一致',()=>{
  const dir=near=>{const G=quiet();G.x(`E=[];B=[];P.labNoSpawn=true;P.wp={ironI:1};P.dx=1;P.dy=0;${near?"const e=add('stone',P.x-150,P.y);e.hp=e.mhp=1e9;e.sp=0;":''}P.cd={}`);for(let i=0;i<40&&!G.x('B.length');i++)G.x('step(1/60,[0,0])');return G.x('B.reduce((a,b)=>a+b.vx,0)')};
  ok(dir(1)<0,'朝妖怪');ok(dir(0)>0,'朝前');
  const G=quiet();for(const k of['dmg','r'])ok(G.x(`WP.gong.${k}.every((v,i,a)=>!i||v>=a[i-1])`),k);for(const i of[2,4,5])ok(G.x(`WP.gong.cd[${i}]<WP.gong.cd[${i-1}]`),'敲得更快 '+i);
  G.x('P.sh=5;GOD.guanyin.go()');eq(G.x('P.sh'),6,'护盾封顶');ok(G.x('GOD.guanyin.d.includes(`${GOD_SH} 次`)'),'菩萨说明');
  const p=G.x('pw()');G.x('GOD.shengshang.go()');ok(Math.abs(G.x('pw()')/p-2)<1e-6,'伤害翻倍');ok(G.x("GOD.shengshang.n.includes('钟馗')&&GOD.shengshang.d.includes(DUR.shengshang+' 秒')"),'钟馗');G.x('GOD.laotian.go()');eq(G.x('P.clone.m'),1,'分身一样能打');
}],
// ---------- 地图：江南水乡 ----------
['水乡：走路过不了河，贴着岸滑得顺、不抖；桥上能走过去；翻滚从各个角度都不会留在水里，正着翻能到对岸',()=>{
  const G=water();G.x('P.labGod=true');
  const side=()=>G.x('Math.sign(P.y+27-wtRiverY(0,P.x))');
  for(const [mx,my]of[[0,1],[.7,.7],[-.7,.7],[.95,.3]]){G.x(`P.x=120;P.y=wtRiverY(0,120)-160;P.vx=P.vy=0`);
    let back=0,px=G.x('P.x'),slid=0;for(let i=0;i<300;i++){G.x(`step(1/60,[${mx},${my}])`);const x=G.x('P.x');if(mx&&(x-px)*mx<-.02)back++;slid+=Math.abs(x-px);px=x;ok(G.x('!P.mp.hop'),'走路不该落水');if(G.x('Math.abs(P.x-(Math.floor(P.x/750)+.5)*750)')<60)break;ok(side()<0,`走路过了河 ${mx},${my}`)}
    eq(back,0,'来回抖');if(mx)ok(slid>150,'贴着岸能滑动 '+slid)}
  // 顶着岸站住：不动也不颤
  G.x('P.x=20;P.y=wtRiverY(0,20)-120');for(let i=0;i<120;i++)G.x('step(1/60,[0,1])');let jit=0,lx=G.x('P.x'),dir=0;for(let i=0;i<60;i++){G.x('step(1/60,[0,1])');const x=G.x('P.x'),d=Math.sign(x-lx);if(d&&dir&&d!==dir)jit++;if(d)dir=d;ok(Math.abs(x-lx)<1.2,'顶着岸只会慢慢滑');lx=x}eq(jit,0,'顶着岸不来回颤');
  // 桥
  G.x('P.x=375;P.y=wtRiverY(0,375)-160');for(let i=0;i<150;i++)G.x('step(1/60,[0,1])');ok(side()>0,'从桥上走过去');
  // 翻滚
  let far=0;for(let i=-6;i<=6;i++){const t=i*.24;G.x(`P.x=60;P.y=wtRiverY(0,60)-27-59;P.vx=P.vy=0;P.dash=0;P.chg=1;P.dbuf=0;P.mp.hop=null;P.dx=${Math.sin(t)};P.dy=${Math.cos(t)};dash()`);
    for(let k=0;k<60;k++)G.x('step(1/60,[0,0])');ok(G.x('mapSd(P.x,P.y+27)')>=8,'停在岸上 '+t);ok(G.x('!P.mp.hop'),'上完岸了');if(side()>0)far++;if(!i)ok(side()>0,'正着翻过河')}
  ok(far>=7,'斜着也大多能过 '+far);
}],
['水乡：二连翻在水上能接着翻；跳不够远平滑送上岸，不瞬移；金狮王扑得过去；桥塌时站在桥上也会上岸',()=>{
  const G=water();G.x("P.labGod=true;P.sk.roll2=1;P.x=60;P.y=wtRiverY(0,60)-27-110;P.dx=0;P.dy=1;P.chg=2;dash();dash()");
  let wet=0;for(let i=0;i<70;i++){G.x('step(1/60,[0,0])');if(G.x('P.mp.hop'))wet++}ok(G.x('P.y+27>wtRiverY(0,P.x)+48'),'二连翻过河');eq(wet,0,'中间没落水');
  G.x('P.x=60;P.y=wtRiverY(0,60)-27-49-100;P.dx=0;P.dy=1;P.chg=1;P.dash=0;dash()');let big=0,p=G.x('[P.x,P.y]'),hop=0;for(let i=0;i<60;i++){G.x('step(1/60,[0,0])');const q=G.x('[P.x,P.y]');big=Math.max(big,Math.hypot(q[0]-p[0],q[1]-p[1]));p=q;if(G.x('P.mp.hop'))hop=1}
  ok(hop,'落水');ok(big<30,'不瞬移 '+big);ok(G.x('mapSd(P.x,P.y+27)')>=8,'上岸');
  G.x("P.ch='lion';P.mph=morphNew('lion');morphNow();P.x=60;P.y=wtRiverY(0,60)-27-60;P.dx=0;P.dy=1;P.chg=1;P.dash=0;dash()");for(let i=0;i<60;i++)G.x('step(1/60,[0,0])');ok(G.x('P.y+27>wtRiverY(0,P.x)+48'),'狮扑过河');
  G.x('P.x=375;P.y=wtRiverY(0,375)-27;wtBreak(wtBridgeH(0,0))');for(let i=0;i<60;i++)G.x('step(1/60,[0,0])');ok(G.x('mapSd(P.x,P.y+27)')>=8,'桥塌了送上岸');G.render();
}],
['水乡：每块陆地六座桥，任意坐标的地都连得通；沿着桥能从一块走到旁边每一块',()=>{
  const G=water();
  const bad=G.x(`(()=>{const bad=[],C=30;for(let r=-4;r<4;r++)for(let i=-4;i<4;i++){
    const cx=(i+1+(r&1?.5:0))*1500,cy=r*1150,W=62,H=50,seen=new Uint8Array((2*W+1)*(2*H+1)),q=[[0,0]],lands=new Set();
    const at=(a,b)=>(b+H)*(2*W+1)+a+W;seen[at(0,0)]=1;
    while(q.length){const [a,b]=q.pop();lands.add(wtLand(cx+a*C,cy+b*C).join());for(const [u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=a+u,y=b+v;if(Math.abs(x)>W||Math.abs(y)>H||seen[at(x,y)]||mapSd(cx+x*C,cy+y*C)<12)continue;seen[at(x,y)]=1;q.push([x,y])}}
    let miss=0;for(let b=-H;b<=H;b++)for(let a=-W;a<=W;a++)if(!seen[at(a,b)]&&mapSd(cx+a*C,cy+b*C)>=12){const [lr,li]=wtLand(cx+a*C,cy+b*C);if(lr===r&&li===i)miss++}
    const bs=wtRound(r,i);if(miss||lands.size<7||new Set(bs.map(o=>o.id)).size!==6||!bs.every(o=>mapSd(o.x,o.y)>40&&[-1,1].some(d=>wtLand(o.x+(o.v?d*80:0),o.y+(o.v?0:d*80)).join()===r+','+i)))bad.push([r,i,miss,lands.size])}
    return bad})()`);
  eq(JSON.stringify(bad),'[]','连不通的地');
  ok(G.x('(()=>{for(let i=0;i<4000;i++){const x=Math.random()*3e4-15e3,y=Math.random()*3e4-15e3,[a,b]=mapPut(x,y,18);if(mapSd(a,b)<18||Math.hypot(a-x,b-y)>160)return 0}return 1})()'),'落水点都能挪到岸上');
}],
['水乡：妖怪和精英绕桥追到人，不过河、不卡死；蝙蝠和灯笼鬼直接飞过去',()=>{
  for(const [px,py]of[[60,430],[-2645,221],[1212,1128],[864,1767]]){const G=water(5);G.x(`P.labGod=true;[P.x,P.y]=mapPut(${px},${py});globalThis.L=[];for(let i=0;i<24;i++){const e=add(['nian','stone','bomber'][i%3],P.x+620*Math.cos(i*.262),P.y+620*Math.sin(i*.262),i%8===7?{el:11,z:2}:{});e.dmg=0;e.hp=e.mhp=1e9;L.push(e)}`);
    G.x('L.forEach(e=>e.ok=0)');for(let i=0;i<2700;i++){G.x("step(1/60,[0,0]);for(const e of L){if(Math.hypot(e.x-P.x,e.y-P.y)-e.r<70)e.ok=1;if(!(e.wet>0)&&mapSd(e.x,e.y+footOf(e))<-12)throw Error('走进水里了')}")}
    eq(G.x('L.filter(e=>!e.ok).length'),0,`没追到的（${px},${py}）`)}
  const G=water();G.x("P.labGod=true;P.x=60;P.y=wtRiverY(0,60)-140;globalThis.L=['bat','ghost'].map(k=>{const e=add(k,60,wtRiverY(0,60)+260);e.hp=e.mhp=1e9;return e});globalThis.w=[0,0]");
  for(let i=0;i<420;i++)G.x('step(1/60,[0,0]);L.forEach((e,i)=>{if(wtWater(e.x,e.y)<-20&&mapSd(e.x,e.y)<-20)w[i]=1})');ok(G.x('w[0]'),'从水面上过');G.x('L[1].x=P.x=60;L[1].y=wtRiverY(0,60)-L[1].r*.75;P.y=L[1].y-200');steps(G,.5);ok(G.x('!(L[1].wet>0)&&wtWater(L[1].x,L[1].y+9)<-20'),'灯笼鬼能停在水面上');ok(G.x('L[0].y<wtRiverY(0,L[0].x)'),'蝙蝠过了河');
}],
['水乡：小怪被打进水里扑通一声，受伤、发愣，再爬回原来那边；精英不会掉',()=>{
  const G=water();G.x("P.labGod=true;P.x=60;P.y=wtRiverY(0,60)-150;globalThis.e=add('nian',60,wtRiverY(0,60)-75);globalThis.s=add('stone',-60,wtRiverY(0,-60)-80,{el:11,z:2});e.hp=e.mhp=1000;s.hp=s.mhp=1e6");steps(G,.05);
  G.x('push(e,700);push(s,700)');steps(G,.5);ok(G.x('e.wet>0&&e.stun>0'),'在水里');ok(G.x('e.hp<e.mhp*.8'),'掉血');ok(G.x('mapSd(e.x,e.y+footOf(e))<-20'),'离岸有一段');ok(G.x('!s.wet'),'精英不掉');eq(G.x('P.mp.falls'),1,'次数');G.render();
  steps(G,1.4);ok(G.x('!(e.wet>0)&&mapSd(e.x,e.y+footOf(e))>=0&&e.y<wtRiverY(0,e.x)'),'爬回原来那边');G.render();
}],
['水乡：Boss 蹚水不绕路，踩到桥就塌，20 秒架好；怎么踩每块地都至少留一座',()=>{
  const G=water();G.x("P.labGod=true;P.x=375;P.y=wtRiverY(0,375)+330;bossIn('king');BS[0].x=375;BS[0].y=wtRiverY(0,375)-150;BS[0].hp=BS[0].mhp=1e9;BS[0].cd=99;BS[0].stun=0");
  steps(G,3.2);eq(G.x('P.wt.brk.size'),1,'塌一座');ok(G.x('mapSd(375,wtRiverY(0,375))<-20'),'断桥过不去');G.render();
  steps(G,2.5);ok(G.x('BS[0].y>wtRiverY(0,BS[0].x)+48'),'Boss 过来了');G.x('E.length=BS.length=0');const t=G.x('[...P.wt.brk.values()][0].at-T');ok(t>10&&t<20,'倒计时');steps(G,t-1);eq(G.x('P.wt.brk.size'),1,'没到时候');G.render();steps(G,1.5);eq(G.x('P.wt.brk.size'),0,'架好了');ok(G.x('mapSd(375,wtRiverY(0,375))>40'),'又能走');
  // 挨个踩一大片
  G.x("for(let r=-2;r<=2;r++)for(let i=-2;i<=2;i++)for(const b of wtRound(r,i))if(wtCanBreak(b))wtBreak(b)");
  ok(G.x("(()=>{for(let r=-2;r<=2;r++)for(let i=-2;i<=2;i++)if(!wtRound(r,i).some(b=>!P.wt.brk.has(b.id)))return 0;return 1})()"),'每块地至少留一座');
  G.x("P.x=0;P.y=0;bossIn('xi');const b=wtRound(0,-1).find(o=>!P.wt.brk.has(o.id));BS[0].x=b.x;BS[0].y=b.y-BS[0].r*.9;globalThis.b0=b;wtBoss(BS[0],.02)");ok(G.x('P.wt.brk.has(b0.id)===false||wtRound(0,-1).some(o=>!P.wt.brk.has(o.id))'),'最后一座踩不塌');
}],
['水乡：灯船被武器打中就炸，伤妖怪不伤自己，过一阵再来；掉落、摊位、机关都不留在水里',()=>{
  const G=water();G.x("P.x=60;P.y=wtRiverY(0,60)-110;P.inv=0;P.hp=P.mhp;P.wt.boats=[{x:80,j:0,y:0,d:1,t:0,fuse:0,s:1}];globalThis.L=[0,1,2,3].map(i=>{const e=add('nian',20+i*40,wtRiverY(0,60)+110);e.hp=e.mhp=60;e.sp=0;return e})");
  steps(G,.5);ok(G.x('P.wt.boats.length===1&&!P.wt.boats[0].fuse'),'没碰到不炸');{const A=water();A.x("P.x=60;P.y=wtRiverY(0,60)-110;P.wt.boats=[{x:80,j:0,y:0,d:1,t:0,fuse:0,s:1}];const e=add('nian',60,wtRiverY(0,60)+110);e.hp=e.mhp=1e9;e.sp=0");steps(A,.1);A.x("boom(80,wtRiverY(0,80),40,1,'item')");steps(A,.2);ok(A.x('!P.wt.boats[0].fuse'),'怪太少不炸')}G.x("boom(80,wtRiverY(0,80),40,1,'item')");steps(G,.2);ok(G.x('P.wt.boats[0].fuse>0'),'点着');G.render();const hp=G.x('P.hp');G.x('for(const e of L)e.dmg=0');steps(G,.5);ok(G.x('L.every(e=>e.hp<=0)'),'炸到妖怪');eq(G.x('P.hp'),hp,'不伤自己');eq(G.x('P.wt.boats.length'),0,'船没了');steps(G,G.x('WT.boatGap')+1.5);ok(G.x('P.wt.boats.length')>0,'又来一条');
  G.x("P.x=60;P.y=wtRiverY(0,60)-300;GEM.length=0;for(let i=0;i<8;i++){const x=-260+i*50;GEM.push({k:'coin',v:1,x,y:wtRiverY(0,x)+i*4-14})}for(const k of['market','gamble','riddle','cai'])OB.push({k,x:-200,y:wtRiverY(0,-200),t:0,l:45,p:0})");steps(G,.9);
  ok(G.x('GEM.length>0&&GEM.every(q=>mapSd(q.x,q.y+10)>8)'),'掉落上岸');ok(G.x('OB.length===4&&OB.every(o=>mapSd(o.x,o.y)>=40)'),'摊位上岸');
  for(let s=0;s<6;s++){const A=water(20+s);A.x(`P.labGod=true;[P.x,P.y]=mapPut(${s*137-300},${430+s*9});bossIn('boss')`);steps(A,2);ok(A.x("P.nian.g.length===3&&P.nian.g.every(o=>mapSd(o.x,o.y)>=30)"),'机关在岸上');A.render()}
}],
['地图：默认老家院子，不带任何地图状态；练功房选的不影响正式局；旧配置能读，坏值能修',()=>{
  const G=start();eq(G.x('P.map'),'','默认老地图');ok(G.x('P.mp===undefined&&P.wt===undefined'),'没有多余状态');G.x('begin(true)');eq(G.x('P.map'),'','每日一局');
  const H=create({seed:2,storage:{nian2lab:JSON.stringify({ch:'smith',wp:{gong:3}})}});H.x('labSetup()');eq(H.x('labCfg.map'),'','旧配置');eq(H.x('labCfg.ch'),'smith','旧配置其余保留');eq(H.x("labNormCfg({map:'moon'}).map+labNormCfg({map:'constructor'}).map"),'','坏值');
  H.x("labDo('map','water')");eq(JSON.parse(H.store.nian2lab).map,'water','记住');H.x("labDo('preset','drum')");eq(H.x('labCfg.map'),'water','换预设不丢');ok(H.els.menu.innerHTML.includes('江南水乡'),'有选项');H.x("labDo('preset','clear');labStart()");eq(H.x('P.map'),'water','进水乡');H.x('labToMenu()');eq(H.x('P.map'),'','退出还原');H.x('begin(false)');eq(H.x('P.map'),'','正式局');
  const A=create({seed:3});A.x("labSetup();tourGo('water')");eq(A.x('P.map'),'water','快速体验');ok(A.x("E.length>10&&!!P.note&&P.wt.boats.length"),'有怪有船有提示');steps(A,2);A.render();A.x("tourGo('nian')");eq(A.x('P.map'),'','下一段回老地图');
}],
...['money','gods','gods-1','gods-2','gods-3','foes','foes-1','foes-2','lionpet','town','changan','title','full','gods-0','poor','hero','cross','guide','yh','font','teach','mark','icon'].flatMap(f=>require(`./check-${f}.js`)({ok,eq,create,start,quiet,steps,openPanel,takeOpt,water})),
];

// 加 part=1/4 只跑四份里的第一份，几份可以同时开
const [pn,pm]=(process.argv.find(q=>q.startsWith('part='))||'part=1/1').slice(5).split('/').map(Number);
let failed=0,ran=0;
// 个别检查要等浏览器的异步回应（比如转屏），返回 Promise 的就等它跑完
(async()=>{
for(const [i,[name,fn]] of tests.entries()){
  if(i%pm!==pn-1)continue;ran++;
  try{await fn();console.log(`通过 ${i+1}. ${name}`)}
  catch(e){failed++;console.log(`失败 ${i+1}. ${name}\n       ${e.message}`)}}
console.log(`\n共 ${ran} 项，通过 ${ran-failed}，失败 ${failed}`);
process.exitCode=failed?1:0;
})();

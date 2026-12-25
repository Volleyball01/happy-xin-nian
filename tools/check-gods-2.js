// 检查：gods-2.ts 里的神明。h 里是 check.js 的工具函数
module.exports=h=>{const{ok,eq,quiet,steps}=h;
// 走一会儿帧，弹面板就停
const run=(G,sec)=>{for(let i=0;i<sec*60&&G.x('mode')==='play';i++)G.x('step(1/60,[0,0])')};
return[
['孙悟空：九件武器轮流变、空手抡金箍棒，每一记都打掉血且记在神明头上',()=>{
  for(const k of['staff','cracker','lantern','gong','thunder','scissors','firework','ironI','censer','skewer']){
    const G=quiet();G.x(k==='staff'?'P.wp={}':`P.wp={${k}:3}`);G.x("P.labGod=true;P.need=1e12;godStart('wukong');P.wp={};P.gd.wukong.o.cd=1e9");
    G.x(`for(let i=0;i<24;i++){const a=i/24*6.283,e=add('nian',P.x+Math.cos(a)*(i%2?110:70),P.y+Math.sin(a)*(i%2?110:70));e.hp=e.mhp=1e9;e.sp=0;e.dmg=0}`);
    G.x(k==='staff'?'P.wp={}':`P.wp={${k}:3}`);G.x("P.gd.wukong.o.cd=0;step(1/60,[0,0]);P.wp={}");
    eq(G.x('P.gd.wukong.o.atk.k'),k,'变成的样子');run(G,1.8);
    ok(G.x('P.dmg.god')>0,k+' 没打到');ok(!G.x(`P.dmg['${k}']`),k+' 不该记到武器上');G.render()}
  const G=quiet();G.x("P.wp={cracker:1,gong:1};godStart('wukong');P.labGod=true");const seen=[];
  for(let i=0;i<60*G.x('GD.wukong.every')*2.8;i++){G.x('step(1/60,[0,0])');const k=G.x('P.gd.wukong.o.atk&&P.gd.wukong.o.atk.k');if(k&&seen.at(-1)!==k)seen.push(k)}
  eq(seen.join(),'cracker,gong,cracker','轮流变');
}],
['孟婆：忘掉宝物、身手、小属性按级数返还，效果撤掉、血不归零；没东西可忘就不出现',()=>{
  const G=quiet();eq(G.x("godCan('mengpo')"),false,'空手不该出现');
  G.x("P.wp={cracker:6};P.evo={cracker:1};P.ps={dump:3,clock:1};P.sk={ram:2,ramst:1,roll2:2};P.up={hp:2};P.mhp=200;P.hp=10;P.chg=3;P.pend=0");
  eq(G.x("godCan('mengpo')"),true,'有东西可忘');
  G.x("mpForget(mpKnown().find(x=>x.k==='dump'))");eq(G.x('P.mhp'),140,'饺子上限');eq(G.x('P.hp'),1,'血不归零');eq(G.x('P.pend'),4,'返还加赠');eq(G.x("'dump' in P.ps"),false,'宝物格腾出来');
  G.x("P.pend=0;mpForget(mpKnown().find(x=>x.k==='hp'))");eq(G.x('P.mhp'),110,'长命上限');
  G.x("P.pend=0;mpForget(mpKnown().find(x=>x.k==='ram'))");eq(G.x('P.pend'),4,'撞晕一起返');eq(G.x('!!P.sk.ramst'),false,'撞晕一起忘');
  G.x("mpForget(mpKnown().find(x=>x.k==='roll2'))");eq(G.x('P.chg'),1,'翻滚次数收回');eq(G.x('P.evo.cracker'),1,'进化不受影响');
  G.x("P.pend=0;P.sk={chain:1};P.noLv=false;godStart('mengpo')");run(G,2);
  eq(G.x('mode'),'pick','弹面板');eq(G.x('opts.length'),2,'能忘的都列出来');ok(G.x("opts.every(o=>o.dur)"),'时长标签');
  G.click('不喝了');eq(G.x('mode'),'play','能走');eq(G.x('P.pend'),1,'白给一次');eq(G.x("Object.keys(P.ps).length+Object.keys(P.sk).length"),2,'没忘');
}],
['阎王：倒下先不判输，打够就还阳，打不够才结算；最多攒两次，死斗里不能请',()=>{
  const make=()=>{const G=quiet();G.x("P.wp={};P.noLv=true;for(let i=0;i<3;i++)godStart('yanwang')");eq(G.x('P.gk.yanwang'),2,'最多两次');eq(G.x("godCan('yanwang')"),false,'攒满不再出');steps(G,1.2);eq(G.x('godLeft().length'),0,'请到时不倒数');return G};
  const die=G=>G.x('P.inv=0;P.dash=0;ouch(1e9)');
  let G=make();die(G);eq(G.x('mode'),'play','先不判输');eq(G.x('yanOn()'),true,'借命中');eq(G.x('P.hp'),0,'血不是负的');eq(G.x('P.gk.yanwang'),1,'用掉一次');
  G.x("heal(999)");steps(G,.2);die(G);eq(G.x('P.gk.yanwang'),1,'借命中不会再触发');eq(G.x('yanOn()'),true,'回血解除不了');eq(G.x('P.hp'),0,'血条保持空');G.render();
  G.x("const b=add('nian',P.x+400,P.y);b.boss=0;b.el=3;die(b);for(let i=0;i<"+G.x('GD.yanwang.need-GD.yanwang.elite-1')+";i++)die(add('nian',P.x+400,P.y))");steps(G,.1);eq(G.x('yanOn()'),true,'还差一只');
  G.x("die(add('nian',P.x+400,P.y))");steps(G,.1);eq(G.x('yanOn()'),false,'还阳');ok(Math.abs(G.x('P.hp/P.mhp')-.4)<.02,'回血比例');ok(G.x('P.inv>2'),'给无敌');eq(G.x('mode'),'play','接着打');
  G=make();die(G);steps(G,10.2);eq(G.x('mode'),'over','时间到没打够');eq(G.x('P.hp'),0,'结算时血量');
  G=make();die(G);G.x("bossIn('boss');hurt(BS[0],1e12,'item')");for(let i=0;i<200&&G.x('mode')==='play';i++)G.x('step(1/60,[0,0])');ok(G.x('P.won'),'打赢年兽');ok(G.x('P.hp>0'),'打赢直接还阳');eq(G.x('yanOn()'),false,'不再倒数');
  G=make();G.x('P.dm=1');die(G);eq(G.x('mode'),'over','死斗里不管用');eq(G.x("godCan('yanwang')"),false,'死斗里请不了');
}],
['太上老君：出丹后升级，满级有搭档直接进化（两种里挑一种）；没有能升的不出现',()=>{
  let G=quiet();G.x("P.wp={cracker:6,gong:6};P.evo={gong:1};P.ps={}");eq(G.x("godCan('laojun')"),false,'没得升');
  G.x("P.wp={gong:2};P.evo={};godStart('laojun')");eq(G.x('P.wp.gong'),2,'出丹前不变');steps(G,1.3);eq(G.x('P.wp.gong'),3,'升一级');
  const got=new Set();
  for(let seed=1;seed<=12;seed++){G=quiet({seed});G.x("P.wp={cracker:6};P.ps={clock:1};godStart('laojun');godStart('laojun')");steps(G,1.3);got.add(G.x('P.evo.cracker'))}
  eq([...got].sort().join(),'1,2','两种进化都抽得到');
  G=quiet();G.x("P.wp={gong:2};godStart('laojun');godStart('laojun')");steps(G,.5);G.x('festClear()');eq(G.x('P.wp.gong'),4,'两颗丹都不丢');
}],
]};

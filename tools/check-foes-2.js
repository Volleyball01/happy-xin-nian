// 检查：foes-2.ts 里的妖怪。h 里是 check.js 的工具函数
module.exports=h=>{const{ok,eq,quiet,steps}=h;
const stage=(k,dx,o='{}')=>{const G=quiet();G.x(`P.wp={};P.need=1e12;T=400;globalThis.__e=add('${k}',P.x+${dx},P.y,${o});__e.sp=60;__e.hp=__e.mhp=1e9`);return G};
return[
['拜年僵尸：一跳一跳地走；走近了先亮预警圈，约 0.7 秒后磕头伤人；打晕就作废',()=>{
  const G=stage('jiang',400);const moved=[];for(let i=0;i<84;i++){const a=G.x('__e.x');G.x('step(1/60,[0,0])');moved.push(a-G.x('__e.x')>0.3)}
  ok(moved.includes(true)&&moved.includes(false),'走走停停');
  G.x('__e.x=P.x+100;__e.y=P.y;__e.bowCd=0;__e.air=0;P.hp=P.mhp=1000;P.inv=0');steps(G,.1);eq(G.x('HZ.filter(h=>h.jg).length'),1,'预警圈');
  steps(G,.4);eq(G.x('P.hp'),1000,'预警时不伤人');steps(G,.4);ok(G.x('P.hp')<1000,'磕下去要伤人');
  G.x('P.hp=1000;P.inv=0;__e.x=P.x+100;__e.bowCd=0;__e.rest=0;__e.air=0');steps(G,.1);G.x('__e.stun=2');steps(G,1);eq(G.x('P.hp'),1000,'打晕后这一拜作废')}],
['年糕怪：粘脚减速不叠加、很快恢复；打倒裂成小年糕，小的不再裂，场上太挤就不裂',()=>{
  const G=stage('gao',0);const v=G.x('speed()');G.x('__e.x=P.x;__e.y=P.y;P.inv=9');steps(G,.5);
  const slow=G.x('speed()');ok(slow<v*.7&&slow>v*.6,'粘脚减速且不叠加');G.x('__e.x=P.x+900');steps(G,1);eq(G.x('speed()'),v,'恢复');
  G.x('hurt(__e,1e12,"cracker")');eq(G.x("E.filter(e=>e.k==='gao2').length"),G.x('FOES.gao.split'),'裂几块');
  G.x("for(const e of [...E])if(e.k==='gao2')hurt(e,1e12,'cracker')");eq(G.x('E.filter(e=>e.hp>0).length'),0,'小的不再裂');
  G.x("for(let i=0;i<340;i++)add('nian',P.x+2000,P.y);hurt(add('gao',P.x+200,P.y),1e12,'cracker')");eq(G.x("E.filter(e=>e.k==='gao2'&&e.hp>0).length"),0,'太挤不裂')}],
['熊孩子：扔鞭炮先预警再炸，伤玩家也伤妖怪；被打跑会喊一句',()=>{
  const G=stage('brat',250);G.x('__e.tc=0;P.hp=P.mhp=1000;P.inv=0');steps(G,.05);eq(G.x('P.f2.toss.length'),1,'扔出一个');
  G.x("const h=P.f2.toss[0].h;h.x=P.x;h.y=P.y;globalThis.__n=add('stone',P.x+20,P.y);__n.sp=0;__n.dmg=0;__n.hp=__n.mhp=1e9;__e.tc=9");
  steps(G,.4);eq(G.x('P.hp'),1000,'落地前不伤');steps(G,.45);ok(G.x('P.hp')<1000,'炸到玩家');ok(G.x('__n.hp')<1e9,'炸到妖怪');ok(G.x("P.dmg.item")>0,'算道具伤害');
  G.x('__e.tc=0');steps(G,.05);G.x('HZ=[]');steps(G,.1);eq(G.x('P.f2.toss.length'),0,'预警圈被清掉就作废');
  G.x('hurt(__e,1e12,"cracker")');eq(G.x('P.f2.run.length'),1,'逃跑的影子');steps(G,2);eq(G.x('P.f2.run.length'),0,'跑没了')}],
['镜妖：用你最强的武器打你，九种都有预警和伤害，伤害不随时间涨；照妖镜让它愣住',()=>{
  for(const k of['cracker','lantern','gong','thunder','scissors','firework','ironI','censer','skewer']){
    const G=stage('jing',150,'{el:15}');G.x(`P.wp={cracker:1,${k}:3};P.dmg={${k}:99};P.cd={};weapons=()=>{};__e.dmg=0;__e.mcd=0;P.hp=P.mhp=1000;P.inv=0`);
    steps(G,.3);eq(G.x('__e.mk'),k,'挑最强的');eq(G.x('P.hp'),1000,k+' 要有预警');
    let n=0;for(let i=0;i<200;i++){G.x('__e.x=P.x+150;__e.y=P.y;step(1/60,[0,0])');n+=G.x('HZ.length+EB.length');if(i===55)G.render()}
    ok(n>0,k+' 有攻击');ok(G.x('P.hp')<1000,k+' 打得到');
    ok([...G.x('EB.map(b=>b.d).concat(HZ.map(h=>h.d))')].every(d=>d<=13*G.x('P.df.dmg')+.01),k+' 伤害固定')}
  const G=stage('jing',150,'{el:15}');G.x('P.bf.mirror=9;__e.mcd=0');steps(G,1.5);eq(G.x('EB.length+HZ.length'),0,'愣住不出手');ok(G.x('__e.stun')>0,'愣住');
  G.x('P.bf.mirror=0;hurt(__e,1e12,"cracker")');ok(G.x('P.f2.shard.length')>0,'碎片');ok(G.x("GEM.some(q=>q.k==='packet')"),'按精英掉落')}],
['百鬼夜行：分批进场共 60 到 80 只，横穿屏幕，挨打的离队追人；Boss 一来就停',()=>{
  const G=quiet();G.x('P.wp={};P.labGod=true;P.need=1e12;T=420;foeNight()');steps(G,.1);ok(G.x('E.length')<=3,'分批');
  const seen=new Set();for(let i=0;i<60*24;i++){G.x('step(1/60,[0,0])');if(i%30===0)for(const id of G.x('E.map(e=>e.id)'))seen.add(id);if(i%240===5)G.render()}
  ok(seen.size>=60&&seen.size<=80,'总数 '+seen.size);ok(G.x('E.filter(e=>e.march).length')>30,'队伍在走');
  G.x('globalThis.__m=E.find(e=>e.march);hurt(__m,1,"cracker")');steps(G,.05);ok(G.x('__m.vx==null&&!__m.march'),'离队');
  const Q=quiet();Q.x('P.wp={};P.labGod=true;T=420;foeNight()');steps(Q,3);Q.x("bossIn('xi')");steps(Q,.1);ok(Q.x('P.f2.par===null&&!E.some(e=>e.march)'),'Boss 登场就停')}],
['镜妖带队：1 只镜妖带两翼小怪',()=>{
  const G=quiet();G.x('P.wp={};T=510;foeMirror()');eq(G.x("E.filter(e=>e.k==='jing').length"),1,'镜妖');eq(G.x("E.find(e=>e.k==='jing').el"),15,'精英强度');
  eq(G.x('E.length'),1+2*G.x('PARADE_Q.wing'),'两翼');ok(G.x('P.note.s').includes('镜子'),'提示')}],
['妖怪的内部键不和道具、补给、武器、神明、宝物、身手、属性、限时效果重名；镜妖和照妖镜不是同一张贴纸',()=>{
  const G=quiet();const clash=G.x("Object.keys({...FOES,...FOE_EXTRA}).filter(k=>[ITEM,FOOD,WP,GOD,PS,SK,UP,BUFF].some(t=>k in t)).join()");eq(clash,'','重名');
  ok(G.x('!!SP.jing&&!!SP.mirror&&SP.jing!==SP.mirror'),'贴纸分开')}],
]};

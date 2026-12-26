// 检查：后加妖怪的公共部分
module.exports=h=>{const{ok,eq,create,quiet,steps}=h;return[
['新妖怪总管：3 分钟前没有鬼怪，15 分钟一半、45 分钟六成，各种鬼按比例；每日一局相同；每种都能出场、挨打、倒下，画得出来',()=>{
  const G=quiet();const gh=G.x('Object.keys(FOE.ghost)');
  for(const[t,w]of[[0,0],[180,0],[540,.25],[900,.5],[1800,.55],[2700,.6],[9000,.6]])ok(Math.abs(G.x(`ghostShare(${t})`)-w)<1e-9,t+' 秒鬼怪占比');
  const cnt=t=>{G.x(`T=${t}`);const c={};for(let i=0;i<8000;i++){const k=G.x('choose()');c[k]=(c[k]||0)+1}return c};
  const a=cnt(170);ok(!gh.some(k=>a[k]),'天没暗不来');
  const b=cnt(900),n=gh.reduce((q,k)=>q+(b[k]||0),0),sum=gh.reduce((q,k)=>q+G.x(`FOE.ghost.${k}`),0);ok(Math.abs(n/8000-.5)<.03,'15 分钟一半');
  for(const k of gh)ok(Math.abs(b[k]/n-G.x(`FOE.ghost.${k}`)/sum)<.03,k+' 比例');ok(!b.sleepy&&!b.brat&&b.gao>0,'瞌睡鬼和熊孩子不走平时出怪');
  const day=()=>{const D=create({seed:Math.random()*1e6|0,storage:{}});D.x('begin(true)');return D.x('P.foes.join()')};eq(day(),day(),'每日一局相同');
  for(const k of G.x('Object.keys({...FOES,...FOE_EXTRA})'))for(const el of[0,11]){const Q=quiet();Q.x(`P.wp={};P.labGod=true;P.need=1e12;T=400;const e=add('${k}',P.x+160,P.y,{el:${el},z:${el?2:1}});globalThis.__e=e`);
    ok(Q.x(`ENAME['${k}'].length`)>1&&Q.x(`!!SP['${k}']`),k+' 名字和贴纸');for(let i=0;i<240;i++){Q.x('step(1/60,[0.2,0])');if(i%60===5)Q.render()}
    ok(Q.x('Number.isFinite(__e.x+__e.y+__e.hp)'),k+' 位置正常');Q.x('hurt(__e,5,"cracker");Q=0;hurt(__e,1e12,"cracker")'.replace('Q=0;',''));ok(Q.x('__e.hp')<=0,k+' 打得倒');steps(Q,1);Q.render()}
}],
['熊孩子隔一阵来一个，场上最多两个；瞌睡鬼天黑后睡在屏幕外，走近或挨打才醒，不被武器盯上，不挪位置',()=>{
  const G=quiet();G.x("P.wp={};P.labGod=true;P.need=1e12;P.th=99;P.fo=99;P.spawn=9e4;happenTick=()=>{};T=61;E=[]");
  let most=0;for(let i=0;i<150;i++){G.x('T+=2;foeFrame()');most=Math.max(most,G.x("E.filter(e=>e.k==='brat').length"))}eq(most,2,'最多两个');
  const N=quiet();N.x("P.wp={};P.labGod=true;P.need=1e12;P.th=99;P.fo=99;P.spawn=9e4;P.bratAt=1e9;E=[];T=150;foeFrame()");eq(N.x('E.length'),0,'天没黑不来');
  N.x('T=300;foeFrame()');const c=N.x("E.filter(e=>e.nap).length");ok(c>=3,'周围睡着几只 '+c);ok(N.x("E.every(e=>Math.abs(e.x-P.x)>=W/2||Math.abs(e.y-P.y)>=H/2)"),'不在眼前冒出来');
  N.x('P.napT=1e9;E=[E[0]];globalThis.__e=E[0];__e.x=P.x+250;__e.y=P.y');const x=N.x('__e.x');eq(N.x('nearest(P.x,P.y)'),null,'武器不盯');ok(!N.x('onScreen(__e)'),'武器不盯');
  steps(N,1);N.render();ok(N.x('__e.nap')===1&&N.x('__e.x')===x,'睡着不动');N.x('__e.x=P.x+100');steps(N,.05);ok(!N.x('__e.nap'),'走近就醒');N.render();
  N.x('__e.x=P.x+300');steps(N,1.2);ok(N.x('__e.x-P.x')<290,'醒了追人');
  N.x("GEM=[];hurt(__e,1e9,'cracker')");eq(N.x("GEM.filter(q=>q.k==='coin').length>=FOES.sleepy.nap.coin"),true,'掉铜钱');
}],
['幸运：高了赌鬼好点数和金色妖怪都更多，倒霉鬼在旁边就变少，登场后不再变；平时和原来一样',()=>{
  const G=quiet();const at=l=>{G.x(`P.up={};P.ps={};P.mu={};P.bf={};P.foeFx.luck=${1-l}`);return G.x('f1Good()')};
  ok(Math.abs(at(1)-G.x('FOES.dice.good'))<1e-9,'平时不变');ok(at(.6)<at(1)&&at(1)<at(1.6)&&at(9)<=G.x('FOES.dice.goodMax'),'随幸运变');
  G.x('P.foeFx.luck=0');eq(G.x("add('nian',0,0).lk"),1,'记下登场时的幸运');
  const rare=l=>G.x(`(()=>{let n=0;for(let id=1;id<=12000;id++)if(skinOf({k:'nian',id,el:0,lk:${l}})===SKIN_RARE.nian)n++;return n})()`);
  const a=rare(1),b=rare(2),c=rare(.6);ok(Math.abs(a-200)<60&&b>a*1.5&&c<a*.85,'金款 '+[c,a,b]);
}],
['后半场小怪慢慢变快：5 分钟前不变，7 分钟到顶，打赢年兽后恢复',()=>{
  const go=(t,won)=>{const G=quiet();G.x(`P.wp={};P.labGod=true;T=${t};P.won=${!!won};P.wonAt=600;P.end=P.end||null;globalThis.__e=add('nian',P.x+400,P.y);__e.sp=60`);const x=G.x('__e.x');G.x('enemies(1/60)');return x-G.x('__e.x')};
  const a=go(200),r=(t,w)=>go(t,w)/a;const m=quiet().x('LATE.sp');
  ok(Math.abs(r(290)-1)<.01,'5 分钟前');ok(Math.abs(r(360)-(1+m/2))<.02,'一半');ok(Math.abs(r(500)-(1+m))<.02,'到顶');ok(Math.abs(r(700,1)-1)<.02,'通关后');
}],
]};

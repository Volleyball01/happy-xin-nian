// 检查：后加妖怪的公共部分
module.exports=h=>{const{ok,eq,create,quiet,steps}=h;return[
['新妖怪总管：每局抽 4 种、4 分半以后才来、每日一局相同；每种都能出场、挨打、倒下，画得出来',()=>{
  const G=quiet();eq(G.x('new Set(P.foes).size'),G.x('FOE.pick'),'抽几种');
  const seen=t=>{G.x(`T=${t}`);const s=new Set();for(let i=0;i<4000;i++)s.add(G.x('choose()'));return G.x('P.foes').filter(k=>s.has(k)).length};
  eq(seen(200),0,'早了不来');eq(seen(300),2,'先来两种');eq(seen(500),4,'都来了');
  const day=()=>{const D=create({seed:Math.random()*1e6|0,storage:{}});D.x('begin(true)');return D.x('P.foes.join()')};eq(day(),day(),'每日一局相同');
  for(const k of G.x('Object.keys({...FOES,...FOE_EXTRA})'))for(const el of[0,11]){const Q=quiet();Q.x(`P.wp={};P.labGod=true;P.need=1e12;T=400;const e=add('${k}',P.x+160,P.y,{el:${el},z:${el?2:1}});globalThis.__e=e`);
    ok(Q.x(`ENAME['${k}'].length`)>1&&Q.x(`!!SP['${k}']`),k+' 名字和贴纸');for(let i=0;i<240;i++){Q.x('step(1/60,[0.2,0])');if(i%60===5)Q.render()}
    ok(Q.x('Number.isFinite(__e.x+__e.y+__e.hp)'),k+' 位置正常');Q.x('hurt(__e,5,"cracker");Q=0;hurt(__e,1e12,"cracker")'.replace('Q=0;',''));ok(Q.x('__e.hp')<=0,k+' 打得倒');steps(Q,1);Q.render()}
}],
['后半场小怪慢慢变快：5 分钟前不变，7 分钟到顶，打赢年兽后恢复',()=>{
  const go=(t,won)=>{const G=quiet();G.x(`P.wp={};P.labGod=true;T=${t};P.won=${!!won};P.wonAt=600;P.end=P.end||null;globalThis.__e=add('nian',P.x+400,P.y);__e.sp=60`);const x=G.x('__e.x');G.x('enemies(1/60)');return x-G.x('__e.x')};
  const a=go(200),r=(t,w)=>go(t,w)/a;const m=quiet().x('LATE.sp');
  ok(Math.abs(r(290)-1)<.01,'5 分钟前');ok(Math.abs(r(360)-(1+m/2))<.02,'一半');ok(Math.abs(r(500)-(1+m))<.02,'到顶');ok(Math.abs(r(700,1)-1)<.02,'通关后');
}],
]};

// 检查：gods-1.ts 里的神明。h 里是 check.js 的工具函数
module.exports=h=>{const{ok,eq,quiet,steps}=h;
// 摆几只血很厚、定住不动的妖怪
const put=(G,at)=>{G.x('P.wp={};P.labGod=true;P.need=1e12');for(const [dx,dy] of at)G.x(`{const e=add('nian',P.x+${dx},P.y+${dy});e.hp=e.mhp=1e6;e.sp=0}`)};
const lost=(G,i)=>1e6-G.x(`E[${i}].hp`);
return[
['月老：打一只，拴着的都掉血且不连环传；有 Boss 时改拴 Boss 和小妖，传给 Boss 的有上限',()=>{
  const G=quiet();put(G,[[120,0],[-120,0],[0,130],[0,-130]]);G.x("GOD.yuelao.go();step(1/60,[0,0])");
  eq(G.x('P.gd.yuelao.o.ties.length'),4,'拴了几只');G.x("hurt(E[0],1000,'item')");
  const a=lost(G,0);for(let i=1;i<4;i++){const q=lost(G,i);ok(q>a*0.3&&q<a*1.3,`第 ${i} 只应掉约一半：${q} 对 ${a}`)}
  G.x("bossIn('xi');{const b=BS[0];b.x=P.x+300;b.y=P.y;b.sp=0}");steps(G,0.3);
  eq(G.x('P.gd.yuelao.o.ties.length'),2,'有 Boss 时两只');ok(G.x('P.gd.yuelao.o.ties[0]===BS[0]&&!P.gd.yuelao.o.ties[1].boss'),'一只 Boss 一只小妖');
  steps(G,1.2);const h0=G.x('BS[0].hp'),max=G.x('BS[0].mhp*GD.yuelao.bossCap');
  G.x("for(let i=0;i<50;i++)hurt(P.gd.yuelao.o.ties[1],max=1e4,'item')");
  const d=h0-G.x('BS[0].hp');ok(d>0,'打小妖，Boss 应掉血');ok(d<=max*2.3,`超过每秒上限：${d} 对 ${max}`);
  const m=G.x('P.gd.yuelao.o.ties[1].hp');G.x("hurt(BS[0],500,'item')");ok(G.x('P.gd.yuelao.o.ties[1].hp')<m,'打 Boss，小妖也疼');
}],
['门神：撞上来的小怪挨打被推开，精英不推，子弹被挡掉',()=>{
  const G=quiet();put(G,[[-80,0],[80,0]]);G.x("E[1].el=3;GOD.menshen.go();EB.push({x:P.x+74,y:P.y-20,vx:0,vy:0,r:7,d:1,t:0});step(1/60,[0,0])");
  ok(lost(G,0)>0&&lost(G,1)>0,'两边都应挨打');ok(G.x('E[0].x<P.x-80'),'小怪应被推开');ok(G.x('Math.abs(E[1].x-P.x-80)<1'),'精英不推');eq(G.x('EB.length'),0,'子弹');
}],
['哪吒：跑起来才留火，火团有上限并能烧伤，跑得更快',()=>{
  const G=quiet();put(G,[[30,30]]);const v=G.x('speed()');G.x('GOD.nezha.go()');ok(G.x('speed()')>v*1.2,'加速');
  steps(G,0.5);eq(G.x('P.gd.nezha.o.fires.length'),0,'站着不留火');
  for(let i=0;i<200;i++)G.x(`step(1/60,[${i%60<30?1:-1},0])`);
  const n=G.x('P.gd.nezha.o.fires.length');ok(n>5&&n<=24,`火团数量 ${n}`);ok(lost(G,0)>0,'火应烧到妖怪');
}],
['二郎神：盯住最壮的几只（精英优先），增伤，哮天犬去咬，死了换新的',()=>{
  const G=quiet();put(G,[[90,0],[120,40],[150,-40],[-90,0],[-120,40]]);G.x('E[0].hp=10;E[1].hp=20;E[3].el=3;E[3].hp=5;GOD.erlang.go()');
  eq(G.x('P.gd.erlang.o.marks.length'),3,'盯几只');ok(G.x('P.gd.erlang.o.marks[0]===E[3]&&!P.gd.erlang.o.marks.includes(E[0])'),'精英优先、挑血多的');
  eq(G.x("godHurt(E[4],'item')*godHurt(E[0],'item')"),G.x('GD.erlang.weak'),'只有盯上的增伤');
  const h=G.x('P.gd.erlang.o.marks.map(e=>e.hp)');steps(G,3);ok(G.x('P.dmg.god')>0,'哮天犬应咬中');
  G.x('P.gd.erlang.o.marks[1].hp=0;step(1/60,[0,0])');ok(G.x('P.gd.erlang.o.marks.every(e=>e.hp>0)&&P.gd.erlang.o.marks.length===3'),'换新目标');
}],
]};

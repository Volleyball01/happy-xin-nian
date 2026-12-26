// 检查：主角的动作系统（hero-rig.ts）
module.exports=h=>{const{ok,eq,create,quiet}=h;
const warm=G=>{for(let i=0;i<40;i++)G.render()};
// 走一步画一帧，记下用的帧
const walk=(G,n,dx=1)=>{const L=[];for(let i=0;i<n;i++){G.x(`step(1/60,[${dx},0])`);G.render();L.push(G.x('rigState().last'))}return L};
return[
['主角动作：开局分批做帧，走路按路程顺着取，八帧都用到、不跳帧；吃了糖跑得快也一样',()=>{
  const G=quiet();G.render();const n=G.x('rigState().done.length');ok(n>0&&n<=2,'头一帧只做两张：'+n);warm(G);eq(G.x('rigState().todo'),0,'做完');
  for(const k of['s0','s3','k','r','h','w0','w7'])ok(G.x('rigState().done').includes(k),k);
  for(const buff of[0,1]){G.x(`P.bf.candy=${buff*99}`);const L=walk(G,90).filter(f=>f[0]==='w').map(f=>+f.slice(1));eq(new Set(L).size,8,'八帧');
    for(let i=1;i<L.length;i++){const d=(L[i]-L[i-1]+8)%8;ok(d===0||d===1,`跳帧 ${L[i-1]}→${L[i]}`)}}
  G.x('step(1/60,[0,0])');G.render();ok(/^[sk]/.test(G.x('rigState().last')),'停下就站着');
  G.x('P.dash=.1');G.render();eq(G.x('rigState().last'),'r','翻滚');G.x('P.dash=0;P.hp-=5');G.render();eq(G.x('rigState().last'),'h','挨打');
}],
['主角动作：变身换一套并释放旧帧；换到没换系统的角色全放掉，照旧画两张站立图',()=>{
  const G=quiet();warm(G);G.x('globalThis.old=Object.values(rigState().frames)');G.x('morphNow();P.note=null');G.render();eq(G.x('rigState().key'),'lion2','金狮王');ok(G.x('old.every(c=>c.width===0&&c.height===0)'),'旧帧放掉');
  warm(G);ok(walk(G,40).some(f=>f[0]==='w'),'变身走路');ok(G.x("rigState().done.includes('b0')"),'甩鬃的身子帧');G.x('P.mph.o.cd=0;add("nian",P.x+60,P.y).hp=1e9');for(let i=0;i<40;i++){G.x('step(1/60,[1,0])');G.render()}
  G.x('globalThis.old=Object.values(rigState().frames)');for(const k of['dragon','stilts','smith','chef','cub']){const H=quiet({ch:k});H.render();eq(H.x('rigState()'),null,k);eq(H.x(`SP.${k}.length`),2,k+' 两张');eq(H.x(`rigDraw('${k}',P,1)`),false,k)}
  G.x("P.ch='chef';P.mph=null");G.render();eq(G.x('rigState()'),null,'放掉');ok(G.x('old.every(c=>c.width===0)'),'画布清零');
}],
['主角动作：省电时少几帧但还在动；做帧、挑帧都不碰随机数，也不改主角',()=>{
  const G=quiet();G.x("qualSet('save')");warm(G);const L=G.x('rigState().done');ok(!L.includes('w1')&&L.includes('w2')&&!L.includes('s1'),'少帧');ok(new Set(walk(G,60)).size>=4,'还在走');
  const A=create({seed:9}),B=create({seed:9});for(let i=0;i<40;i++)A.x("rigWarm(i%2?'lion':'lion2',false)".replace('i%2',i%2));A.x("rigWarm('lion',false);rigWarm('lion',false)");eq(A.random(),B.random(),'随机序列');
  const P=quiet();warm(P);const s=P.x('JSON.stringify([P.x,P.y,P.hp,P.walk,P.face,P.inv,P.dash])');P.render();eq(P.x('JSON.stringify([P.x,P.y,P.hp,P.walk,P.face,P.inv,P.dash])'),s,'只读');
}],
]};

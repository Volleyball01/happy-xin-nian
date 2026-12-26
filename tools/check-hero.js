// 检查：主角的动作系统（hero-rig.ts）
module.exports=h=>{const{ok,eq,create,quiet}=h;
const warm=G=>{for(let i=0;i<40;i++)G.render()};
// 走一步画一帧，记下用的帧
const walk=(G,n,dx=1)=>{const L=[];for(let i=0;i<n;i++){G.x(`step(1/60,[${dx},0])`);G.render();L.push(G.x('rigState().last'))}return L};
return[
['主角动作：开局分批做帧，走路按路程顺着取，八帧都用到、不跳帧；吃了糖跑得快也一样',()=>{
  const G=quiet();G.render();const n=G.x('rigState().done.length');ok(n>0&&n<=2,'头一帧只做两张：'+n);warm(G);eq(G.x('rigState().todo'),0,'做完');
  for(const k of['s0','s3','r','h','w0','w7'])ok(G.x('rigState().done').includes(k),k);
  for(const buff of[0,1]){G.x(`P.bf.candy=${buff*99}`);const L=walk(G,90).filter(f=>f[0]==='w').map(f=>+f.slice(1));eq(new Set(L).size,8,'八帧');
    for(let i=1;i<L.length;i++){const d=(L[i]-L[i-1]+8)%8;ok(d===0||d===1,`跳帧 ${L[i-1]}→${L[i]}`)}}
  G.x('step(1/60,[0,0])');G.render();ok(/^s/.test(G.x('rigState().last')),'停下就站着');
  G.x('P.dash=.1');G.render();eq(G.x('rigState().last'),'r','翻滚');G.x('P.dash=0;P.hp-=5');G.render();eq(G.x('rigState().last'),'h','挨打');
}],
['主角动作：变身换一套并释放旧帧；换到没换系统的角色全放掉，照旧画两张站立图',()=>{
  const G=quiet();warm(G);G.x('globalThis.old=Object.values(rigState().frames)');G.x('morphNow();P.note=null');G.render();eq(G.x('rigState().key'),'lion2','金狮王');ok(G.x('old.every(c=>c.width===0&&c.height===0)'),'旧帧放掉');
  warm(G);ok(walk(G,40).some(f=>f[0]==='w'),'变身走路');ok(G.x("rigState().done.includes('b0')"),'甩鬃的身子帧');G.x('P.mph.o.cd=0;add("nian",P.x+60,P.y).hp=1e9');for(let i=0;i<40;i++){G.x('step(1/60,[1,0])');G.render()}
  G.x('globalThis.old=Object.values(rigState().frames)');{const H=quiet({ch:'cub'});H.render();eq(H.x('rigState()'),null,'小年兽');eq(H.x('SP.cub.length'),2,'两张');eq(H.x("rigDraw('cub',P,1)"),false,'小年兽不走这套')}
  G.x("P.ch='cub';P.mph=null");G.render();eq(G.x('rigState()'),null,'放掉');ok(G.x('old.every(c=>c.width===0)'),'画布清零');
}],
['主角动作：省电时少几帧但还在动；做帧、挑帧都不碰随机数，也不改主角',()=>{
  const G=quiet();G.x("qualSet('save')");warm(G);const L=G.x('rigState().done');ok(!L.includes('w1')&&L.includes('w2')&&!L.includes('s1'),'少帧');ok(new Set(walk(G,60)).size>=4,'还在走');
  const A=create({seed:9}),B=create({seed:9});for(let i=0;i<40;i++)A.x("rigWarm(i%2?'lion':'lion2',false)".replace('i%2',i%2));A.x("rigWarm('lion',false);rigWarm('lion',false)");eq(A.random(),B.random(),'随机序列');
  const P=quiet();warm(P);const s=P.x('JSON.stringify([P.x,P.y,P.hp,P.walk,P.face,P.inv,P.dash])');P.render();eq(P.x('JSON.stringify([P.x,P.y,P.hp,P.walk,P.face,P.inv,P.dash])'),s,'只读');
}],
['主角表情：按状态换脸，受伤和开心能插进来，别的至少停 0.8 秒；站久了安静；暂停不动；换角色时小脸一起放掉',()=>{
  const G=quiet();warm(G);const run=(sec,mv='[0,0]')=>{for(let i=0;i<Math.round(sec*60);i++)G.x(`P.hp=Math.max(P.hp,1);E.length=0;EB.length=0;HZ.length=0;step(1/60,${mv})`),G.render();return G.x('rigState().mood')};
  eq(G.x("Object.keys(rigState().faces).length"),12,'七种表情，睁眼的多一张闭眼');
  G.x('P.mhp=P.hp=1000');eq(run(.1),'base','平时');eq(run(3.5),'quiet','站久了');eq(run(1,'[1,0]'),'base','走起来');
  G.x('P.hp-=50');eq(run(.02),'hurt','受伤');eq(run(.4),'hurt','停一会儿');eq(run(.6),'base','过了');G.x('P.hp-=5');eq(run(.02),'base','刚受过伤，不连着闪');
  G.x('P.hp=200');eq(run(2),'low','没血');ok(G.x("rigState().face").startsWith('low'),'贴的是这张脸');G.x('P.hp=320');eq(run(1),'low','回到三成出头还算没血');G.x('P.hp=1000');eq(run(1,'[1,0]'),'base','缓过来');
  G.x('P.lv++');eq(run(.02,'[1,0]'),'happy','升级');eq(run(2,'[1,0]'),'base','笑完');G.x('P.bossK++');eq(run(2,'[1,0]'),'happy','打跑 Boss 笑得久一点');run(2,'[1,0]');
  G.x('P.dash=.1');G.render();G.x('P.dash=0');eq(run(.02),'smirk','翻滚落地');run(2.5,'[1,0]');G.x("bossIn('boss')");eq(run(1,'[1,0]'),'serious','Boss 在场');G.x('BS.length=0');eq(run(.02,'[1,0]'),'base','停够了才换回');
  G.x("P.hp-=50");G.render();const m=G.x('rigState().mood');G.x("setMode('pick');P.lv++");G.render();eq(G.x('rigState().mood'),m,'暂停不换');
  G.x("setMode('play');globalThis.old=Object.values(rigState().faces);P.ch='cub'");G.render();eq(G.x('rigState()'),null,'放掉');ok(G.x('old.every(c=>c.width===0&&c.height===0)'),'小脸清零');
}],
['主角表情：省电只备平时、受伤、没血；步子快不过一秒两个来回多一点',()=>{
  const G=quiet();G.x("qualSet('save')");warm(G);eq(G.x("Object.keys(rigState().faces).sort().join()"),'base,base:k,hurt,low,low:k');G.x('P.bf.candy=99;P.sp=600');
  let n=0,last=null;for(let i=0;i<120;i++){G.x('E.length=0;step(1/60,[1,0])');G.render();const f=G.x('rigState().last');if(f[0]==='w'&&f==='w0'&&last!=='w0')n++;last=f}ok(n<=5,'两秒里的来回数：'+n);
}],
  ...['dragon','stilts','smith','chef'].map(ch=>[`主角动作 ${ch}：八帧走路、翻滚、受伤、朝左、变身都有，换角色和变身时旧帧清零`,()=>{
  const two=ch+'2',G=quiet({ch});warm(G);eq(G.x('rigState().key'),ch,'平时');eq(G.x('rigState().todo'),0,'做完');
  const used=new Set(walk(G,90).filter(f=>f[0]==='w'));eq(used.size,8,'八帧');walk(G,10,-1);eq(G.x('P.face'),-1,'朝左');
  G.x('step(1/60,[0,0])');G.render();ok(/^s/.test(G.x('rigState().last')),'停下');G.x('P.dash=.1');G.render();eq(G.x('rigState().last'),'r','翻滚');G.x('P.dash=0;P.hp-=5');G.render();eq(G.x('rigState().last'),'h','受伤');
  eq(G.x('Object.keys(rigState().faces).length'),12,'表情');
  G.x('globalThis.old=[...Object.values(rigState().frames),...Object.values(rigState().faces)]');
  G.x(ch==='dragon'?'P.drg.gold=true':'morphNow();P.note=null');G.render();eq(G.x('rigState().key'),two,'变身');ok(G.x('old.every(c=>c.width===0&&c.height===0)'),'旧帧放掉');
  warm(G);ok(walk(G,60).some(f=>f[0]==='w'),'变身走路');eq(G.x(`SP.${two}.length`),2,'静态两张');ok(G.x(`galItems(true).some(o=>o.look.some(l=>l.s===SP.${two}))`),'图鉴里是新形象');
  G.x('globalThis.old=Object.values(rigState().frames);rigWarm("cub",false)');eq(G.x('rigState()'),null,'放掉');ok(G.x('old.every(c=>c.width===0)'),'画布清零');
}]),
['青龙换成龙头、身节、龙尾：三张都在，接龙变长照样画',()=>{
  const G=quiet({ch:'dragon'});for(const k of['scale','dgHead','dgTail'])ok(G.x(`SP.${k}&&SP.${k}.w>0`),k);
  for(let i=0;i<30;i++){G.x('P.eat=(P.eat||0)+1;step(1/60,['+(i<15?1:-1)+',0])');G.render()}ok(G.x('P.seg.length')>8,'接长了');
}],
]};

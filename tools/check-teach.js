// 检查：新手教学（第一局边玩边教，做到一步才出下一步，能跳过，能重看）
module.exports=h=>{const{ok,eq,create,start,steps}=h;
const run=(G,f,sec=4)=>{for(let i=0;i<sec*60;i++){f&&f();G.x('step(1/60,[0,0])')}};
return[
['新手教学：只在第一局出；有过成绩、每日一局、练功房都不出',()=>{
  const G=start();ok(G.x('!!P.teach'),'新存档第一局出');eq(G.x('P.teach.i'),0,'从第一步开始');ok(G.x("teachText().say.includes('走')"),'第一步教走路');
  const D=create({seed:1});D.x("begin(true)");ok(D.x('!P.teach'),'每日一局不出');
  const B=start({storage:{nian2:JSON.stringify({best:{0:{t:300,k:100,w:0}}})}});ok(B.x('!P.teach'),'有过成绩不出');
  const L=create({seed:1});L.x('labSetup();labStart()');ok(L.x('!P.teach'),'练功房不出');
}],
['新手教学：走、打、升级、翻滚、大招、目标，一步步往下走；教完记住，下一局不再出',()=>{
  const G=start();G.x('P.inv=1e9;E=[];P.spawn=1e9');
  run(G,()=>G.x('P.x+=3'),3);eq(G.x('P.teach.i'),1,'走够了');
  G.x('P.kills+=5');run(G,null,3);eq(G.x('P.teach.i'),2,'打倒几只');
  run(G,null,3);eq(G.x('P.teach.i'),2,'没升级就等着');G.x('P.lv=2');run(G,null,3);eq(G.x('P.teach.i'),3,'升了级');
  G.x('P.rolls++');run(G,null,3);eq(G.x('P.teach.i'),4,'翻过滚');
  eq(G.x('teachText()'),null,'大招没满先不亮');G.x('P.ult=100');run(G,null,.1);ok(G.x("teachText().say.includes('大招')"),'满了亮');
  run(G,null,3);eq(G.x('P.teach.i'),4,'不放就等着');G.x('P.ult=0');run(G,null,.1);eq(G.x('P.teach.i'),5,'放了大招');
  ok(G.x("teachText().say.includes('年兽')"),'最后说目标');run(G,null,7);ok(G.x('!P.teach'),'教完');eq(G.x('M.teach'),1,'记住');eq(JSON.parse(G.store.nian2).teach,1,'存盘');
  G.x('begin(false)');ok(G.x('!P.teach'),'下一局不出');
}],
['新手教学：大招一直攒不满就不等了；升级面板弹着时不亮；跳过按钮一点就收',()=>{
  const G=start();G.x("P.inv=1e9;E=[];P.spawn=1e9;P.teach.i=4;P.teach.shown=false;T=TEACH.ultGiveUp+1");run(G,null,.1);eq(G.x('P.teach.i'),5,'不等大招');
  G.x("setMode('pick')");eq(G.x('teachText()'),null,'面板弹着时不亮');G.x("setMode('play')");
  G.x("$('teachx').onclick({currentTarget:{blur(){}}})");ok(G.x('!P.teach'),'跳过');eq(G.x('M.teach'),1,'跳过也记住');
}],
['新手教学：点“下一局重看”只改设置，不跳回主菜单；对局中暂停时点也不丢这一局',()=>{
  const tap=(G,d)=>G.els.menu.onclick({target:{closest:()=>({disabled:false,dataset:d})}});
  const G=start();G.x("menu('ctl')");const t=G.els.title.textContent;tap(G,{teach:'1'});eq(G.els.title.textContent,t,'还在操作设置');
  const H=start();H.x('pause()');const m=H.x('mode');tap(H,{teach:'1'});eq(H.x('mode'),m,'还在暂停，不回主菜单');ok(H.x('P.lv>=1&&!P.over'),'这一局还在');
}],
['新手教学：操作设置里能重看，有过成绩也会再教一遍；横竖屏只在手机上问一次，问完接着开局',()=>{
  const G=start({storage:{nian2:JSON.stringify({best:{0:{t:300,k:100,w:0}},teach:1})}});ok(G.x('!P.teach'),'教过了');
  G.x("menu('ctl')");ok(G.els.menu.innerHTML.includes('data-teach'),'有重看按钮');G.x('M.teach=2');G.x('begin(false)');
  eq(G.x('mode'),'pick','直接选武器');ok(G.x('!!P.teach'),'重看');
  ok(G.x("SV_HERE.includes('teach')"),'跟着设备走，不进存档备份');
  const P2=create({seed:1});P2.x("globalThis.__n=0;turnAsk(()=>__n++)");eq(P2.x('mode'),'pick','问横竖屏');eq(P2.x('M.turnAsk'),1,'问过就记住');ok(P2.x("SV_HERE.includes('turnAsk')"),'跟着设备走');
  P2.x('take(P2_last=opts.length-1)'.replace('P2_last=',''));eq(P2.x('__n'),1,'选了接着开局');ok(P2.x('!turnAskDue()'),'不再问');
}],
['新手教学：真的点“下一局重看”会存下来，刷新后还记得；下一局教完恢复成已教过',()=>{
  const G=start();G.x("menu('ctl')");const b={classList:{add(){b.on=1}},textContent:'下一局重看'};
  G.x('teachClick')({target:{closest:q=>q==='[data-teach]'?b:null}});
  eq(G.x('M.teach'),2,'记下重看');eq(JSON.parse(G.store.nian2).teach,2,'写进存档');eq(b.textContent,'下一局会教','按钮改字');ok(b.on,'按钮亮起');eq(G.els.title.textContent,'操作设置','停在操作设置');
  G.x('teachClick')({target:{closest:()=>null}});eq(G.x('M.teach'),2,'点别处不动');
  const H=create({seed:1,storage:{...G.store}});eq(H.x('M.teach'),2,'刷新后还记得');H.x("M.ch='lion';begin(false)");ok(H.x('!!P.teach'),'下一局教');
  H.x('teachEnd()');eq(H.x('M.teach'),1,'教完改回已教过');eq(JSON.parse(H.store.nian2).teach,1,'存档也改回');
}],
['首次横竖屏：选了方向要等浏览器真转好；被拒绝或一直没回应，当场说怎么手动转，点了才往下走；问过就存下来，刷新不再问',async()=>{
  const tick=()=>new Promise(r=>setImmediate(r)),title=G=>G.els.title.textContent;
  const ask=(G,setup='')=>{G.x(`canTurn=()=>true;${setup};globalThis.__n=0;turnAsk(()=>__n++)`);eq(title(G),'横着玩还是竖着玩？','先问');
    const i=G.x("opts.findIndex(o=>o.n==='横着玩')");ok(i>=0,'有横着玩');G.x(`take(${i})`)};
  // 浏览器拒绝（全屏或锁方向报错）
  const A=create({seed:1});ask(A);eq(title(A),'正在转屏…','先等结果');eq(A.x('mode'),'pick','面板没被关掉');eq(A.x('__n'),0,'没直接往下走');
  await tick();eq(title(A),'没能自动转屏','拒绝了当场说');ok(A.els.lead.textContent.includes('方向锁定'),'说怎么手动转');eq(A.x('__n'),0,'还没往下走');
  A.x('take(0)');eq(A.x('__n'),1,'点了才开局');
  eq(A.x('M.turnAsk'),1,'问过记住');eq(JSON.parse(A.store.nian2).turnAsk,1,'写进存档');eq(create({seed:1,storage:{...A.store}}).x('M.turnAsk'),1,'刷新后还记得，不再问');
  // 浏览器一直不回话：等一会儿当没转成
  const B=create({seed:1});ask(B,'document.documentElement={requestFullscreen:()=>new Promise(()=>{})}');await tick();eq(title(B),'正在转屏…','还在等');eq(B.x('__n'),0,'没往下走');
  B.flush();await tick();eq(title(B),'没能自动转屏','等不到也提示');B.x('take(0)');eq(B.x('__n'),1,'点了才开局');
  // 转成了：直接往下走，不多弹提示
  const old=globalThis.screen;globalThis.screen={orientation:{lock:async()=>{}}};
  try{const C=create({seed:1});ask(C,'document.documentElement={requestFullscreen:async()=>{}}');await tick();await tick();eq(C.x('__n'),1,'转好就开局');ok(title(C)!=='没能自动转屏','不弹提示')}
  finally{if(old===undefined)delete globalThis.screen;else globalThis.screen=old}
}],
['首次横竖屏：等过了头，全屏才晚到成功，不再去锁方向，已经开的局不会突然转屏；没过头的照常锁',async()=>{
  const tick=()=>new Promise(r=>setImmediate(r)),old=globalThis.screen,locks=[];globalThis.screen={orientation:{lock:async to=>{locks.push(to)}}};
  const ask=G=>{G.x('canTurn=()=>true;globalThis.__n=0;document.documentElement={requestFullscreen:()=>new Promise(r=>{globalThis.__full=r})};turnAsk(()=>__n++)');G.x("take(opts.findIndex(o=>o.n==='横着玩'))")};
  try{
    const A=create({seed:1});ask(A);A.flush();await tick();eq(A.els.title.textContent,'没能自动转屏','先超时');A.x('take(0)');eq(A.x('__n'),1,'已经开局');
    globalThis.__full();await tick();await tick();eq(locks.join(),'','晚到的全屏不再锁方向');eq(A.x('__n'),1,'也不会再开一次局');
    const B=create({seed:1});ask(B);await tick();globalThis.__full();await tick();await tick();eq(locks.join(),'landscape','没过头的照常锁');eq(B.x('__n'),1,'转好就开局');
  }finally{delete globalThis.__full;if(old===undefined)delete globalThis.screen;else globalThis.screen=old}
}],
]};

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
['新手教学：四条，做到了就下一条，没做到过几秒也自己走；教完记住，下一局不再出',()=>{
  const G=start();G.x('P.inv=1e9;E=[];P.spawn=1e9');eq(G.x('TEACH_N'),4,'四条');eq(G.x('teachText().n'),'1/4','编号');
  run(G,()=>G.x('P.x+=3'),1);eq(G.x('P.teach.i'),0,'至少亮一会儿');run(G,()=>G.x('P.x+=3'),1.2);eq(G.x('P.teach.i'),1,'走够了');
  G.x('P.kills+=5');run(G,null,2.2);eq(G.x('P.teach.i'),2,'打倒几只');G.x('P.lv=2');run(G,null,2.2);eq(G.x('P.teach.i'),3,'升了级');
  G.x('P.rolls++');run(G,null,2.2);ok(G.x('!P.teach'),'教完');eq(G.x('M.teach'),1,'记住');eq(JSON.parse(G.store.nian2).teach,1,'存盘');
  G.x('begin(false)');ok(G.x('!P.teach&&!P.hints'),'下一局不出');
  const S=start();S.x('P.inv=1e9;E=[];P.spawn=1e9');let n=0;while(S.x('!!P.teach')&&n<60){run(S,()=>S.x('E=[];P.kills=0;P.lv=1'),1);n++}ok(n<=36,'什么都不做也只要半分钟：'+n);
}],
['新手教学：能前后翻，翻回去就停在那条等人点；最后一条点完就收；一点跳过全收',()=>{
  const tap=(G,id)=>G.els[id].onclick({currentTarget:{blur(){}}});
  const G=start();G.x('P.inv=1e9;E=[];P.spawn=1e9');G.x('hud()');ok(G.els.teachl.disabled,'第一条不能往回');tap(G,'teachr');tap(G,'teachr');eq(G.x('teachText().n'),'3/4','点两下');
  tap(G,'teachl');eq(G.x('teachText().n'),'2/4','往回');G.x('P.kills+=9');run(G,()=>G.x('E=[]'),12);eq(G.x('teachText().n'),'2/4','翻回来就不自动走');
  tap(G,'teachr');tap(G,'teachr');eq(G.els.teachr.textContent,'完成','最后一条');tap(G,'teachr');ok(G.x('!P.teach'),'点完收起');eq(G.x('M.teach'),1,'记住');
  const H=start();tap(H,'teachx');ok(H.x('!P.teach'),'跳过');eq(H.x('M.teach'),1,'跳过也记住');
}],
['新手教学：目标和大招单独提示，不占编号；大招攒满才亮，放了就收，各亮一次；放过大招就不再提',()=>{
  const G=start();G.x('P.inv=1e9;E=[];P.spawn=1e9;P.ult=0;teachEnd()');const q=()=>G.x('E=[];BS=[];if(!globalThis.__full)P.ult=0');
  run(G,q,.1);ok(G.x("teachText().say.includes('目标')&&teachText().n===''"),'四条之后说目标');run(G,q,6.2);eq(G.x('teachText()'),null,'过几秒收起');
  run(G,q,5);eq(G.x('teachText()'),null,'大招没满不亮');G.x('globalThis.__full=1;P.ult=100');run(G,q,.1);ok(G.x("teachText().say.includes('大招')"),'满了才亮');
  G.x("setMode('pick')");eq(G.x('teachText()'),null,'面板弹着时不亮');G.x("setMode('play')");
  G.x('P.ult=0');run(G,()=>G.x('E=[]'),.1);eq(G.x('teachText()'),null,'放了就收');ok(G.x('!P.hints'),'都亮过了');G.x('P.ult=100');run(G,()=>G.x('E=[]'),.1);eq(G.x('teachText()'),null,'不再提');delete globalThis.__full;
  const H=start();H.x('P.inv=1e9;P.ult=100');run(H,()=>H.x('E=[]'),.1);H.x('P.ult=0;teachEnd()');run(H,()=>H.x('E=[];P.ult=0'),7);H.x('P.ult=100');run(H,()=>H.x('E=[]'),.1);eq(H.x('teachText()'),null,'教学时就放过大招，不用再教');
}],
['新手教学：开三倍速，每条亮的真实时间不变短',()=>{
  const G=start();G.x('P.inv=1e9;P.spawn=1e9;setFast(3)');run(G,()=>G.x('E=[];P.x+=3'),4.5);eq(G.x('P.teach.i'),0,'走了 4.5 秒游戏时间，真实才 1.5 秒');run(G,()=>G.x('E=[];P.x+=3'),2);eq(G.x('P.teach.i'),1,'真实 2 秒后才换');
}],
['新手教学：重看只管一局，没教完就倒下或重开，也不会一局接一局地教',()=>{
  const G=start({storage:{nian2:JSON.stringify({best:{0:{t:300,k:100,w:0}},teach:2})}});ok(G.x('!!P.teach'),'重看');run(G,null,.1);ok(G.x('!!P.teach'),'还在教');eq(JSON.parse(G.store.nian2).teach,1,'进了对局就用掉');G.x('begin(false)');ok(G.x('!P.teach'),'下一局不教');
  const H=create({seed:1,storage:{nian2:JSON.stringify({best:{0:{t:300,k:100,w:0}},teach:2})}});H.x("M.ch='lion';begin(false)");H.click('返回');eq(H.x('M.teach'),2,'选武器时返回不算');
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
    // 全屏及时，锁方向一直没回话：超时就撤回，晚到了也不转
    let un=0;globalThis.screen={orientation:{lock:()=>new Promise(()=>{}),unlock:()=>{un++}}};
    const C=create({seed:1});ask(C);globalThis.__full();await tick();eq(un,0,'还在等');C.flush();await tick();eq(C.els.title.textContent,'没能自动转屏','超时提示');eq(un,1,'撤回已经发出去的锁方向');
  }finally{delete globalThis.__full;if(old===undefined)delete globalThis.screen;else globalThis.screen=old}
}],
['首次横竖屏：从“开始守岁”进来，手机第一次会问，选完接着挑武器，刷新不再问；平板和电脑不问',()=>{
  const old=globalThis.screen,at=(w,h,coarse,storage)=>{globalThis.screen={width:w,height:h};const G=create({seed:1,coarse,storage});G.x("M.ch='lion';begin(false)");return G};
  try{
    const G=at(390,844,true);eq(G.els.title.textContent,'想横着玩？','手机问（这里模拟不能自动转屏的）');G.x('performance.now();take(0)');eq(G.els.title.textContent,'选起手武器','接着挑武器');
    eq(at(390,844,true,{...G.store}).els.title.textContent,'选起手武器','刷新不再问');eq(at(820,1180,true).els.title.textContent,'选起手武器','平板不问');eq(at(1920,1080,false).els.title.textContent,'选起手武器','电脑不问');
  }finally{if(old===undefined)delete globalThis.screen;else globalThis.screen=old}
}],
['全屏：对局里有按钮；被系统退掉会暂停，点“继续”接回全屏和方向；自己点退出的不接；暂停面板能切全屏和横竖屏',async()=>{
  const old=globalThis.screen,locks=[];globalThis.screen={width:390,height:844,orientation:{lock:async to=>{locks.push(to)},unlock(){}}};
  const tick=()=>new Promise(r=>setImmediate(r)),tap=(G,id)=>G.els[id].onclick({currentTarget:{blur(){}}});
  try{
    let G;const set=v=>{G.document.fullscreenElement=v?{}:null;G.fire('fullscreenchange')};
    G=create({seed:1,coarse:true,storage:{nian2:JSON.stringify({turnAsk:1})},doc:{fullscreenEnabled:true,fullscreenElement:null,documentElement:{requestFullscreen:async()=>set(true)},exitFullscreen:async()=>set(false)}});G.x("M.ch='lion';begin(false);take(0)");eq(G.x('mode'),'play','开局');
    eq(G.els.fsb.hidden,false,'局内有全屏按钮');tap(G,'fsb');await tick();ok(G.document.fullscreenElement,'进全屏');eq(G.x('mode'),'play','不打断');
    G.x('pause()');ok(/data-full/.test(G.els.menu.innerHTML)&&/data-turn/.test(G.els.menu.innerHTML)&&G.els.menu.innerHTML.includes('退出全屏'),'暂停面板有两个按钮');ok(G.document.fullscreenElement,'暂停不退全屏');
    const m=G.x('mode');for(const d of[{full:'1'},{turn:'1'}])G.els.menu.onclick({target:{closest:()=>({disabled:false,dataset:d})}});eq(G.x('mode'),m,'点了不跳回主菜单');
    G.x("turnTo('landscape')");await tick();await tick();G.x('pause()');eq(G.x('mode'),'play','继续');locks.length=0;
    set(false);eq(G.x('mode'),'pause','被系统退掉就暂停');G.x('pause()');await tick();await tick();ok(G.document.fullscreenElement,'继续时接回全屏');eq(locks.join(),'landscape','方向也接回来');
    tap(G,'fsb');await tick();ok(!G.document.fullscreenElement,'自己退');eq(G.x('mode'),'play','不打断');G.x('pause()');G.x('pause()');await tick();ok(!G.document.fullscreenElement,'自己退的不接回');
    ok(start().els.fsb.hidden,'电脑不显示');
  }finally{if(old===undefined)delete globalThis.screen;else globalThis.screen=old}
}],
['安装版：从桌面打开本来就满屏，不再给全屏按钮，横竖屏照样能切；电脑浏览器按 F11 不算',async()=>{
  const old=globalThis.screen,locks=[];globalThis.screen={width:390,height:844,orientation:{lock:async to=>{locks.push(to)},unlock(){}}};
  try{
    let asked=0;const doc={fullscreenEnabled:true,fullscreenElement:null,documentElement:{requestFullscreen:async()=>{asked++}}};
    const G=create({seed:1,coarse:true,app:true,doc});ok(G.els.fsb.hidden&&G.els.full.hidden,'没有全屏按钮');
    const h=G.x('turnHtml()');ok(!/data-full/.test(h)&&/data-turn/.test(h),'只有横竖屏');ok(await G.x("turnTo('landscape')"),'转好了');eq(locks.join(),'landscape','锁方向');eq(asked,0,'不用再要全屏');
    const D=create({seed:1,app:true,doc});eq(D.els.full.hidden,false,'电脑照旧有全屏按钮');
  }finally{if(old===undefined)delete globalThis.screen;else globalThis.screen=old}
}],
['手机外观：刘海左右收一样宽；右上角圆钮不许被挤扁，藏起来的真的不占地方',()=>{
  const css=require('fs').readFileSync(process.argv[2]||'index.html','utf8').split(/<style[^>]*>/).slice(1).map(x=>x.split('</style>')[0]).join('\n');
  ok(/--sx:\s*max\(var\(--sal\),\s*var\(--sar\)\)/.test(css),'左右取大的那边');eq((css.match(/var\(--sa[lr]\)/g)||[]).length,2,'别处都用 --sx');
  ok(/#right button\s*\{\s*flex:\s*none/.test(css),'圆钮大小固定');ok(/#right button\[hidden\]\s*\{\s*display:\s*none/.test(css),'藏得住');
  ok(/body\s*\{[^}]*-webkit-tap-highlight-color:\s*transparent/.test(css),'点按钮不闪蓝色方块');
}],
]};

// 检查：全屏主界面和图鉴
module.exports=h=>{const{ok,eq,create}=h;
const tap=(G,d)=>G.els.menu.onclick({target:{closest:()=>({disabled:false,dataset:d})}});
const old=(o={},seed=1)=>create({seed,storage:{nian2:JSON.stringify({money:420,own:{lion:1,dragon:1},best:{0:{t:700,k:9,w:1}},plays:{d:0,n:2},...o})}});
const acts=G=>G.els.acts.children.map(b=>String(b.textContent));
const items=(G,all='')=>JSON.parse(G.x(`JSON.stringify(galItems(${all}).map(o=>({id:o.id,g:o.g,n:o.n,d:o.d,ok:o.ok,how:o.how,looks:o.look.map(q=>q.n),art:o.look.every(q=>[].concat(q.s).every(s=>s&&s.w>0&&s.h>0))})))`));
return[
['主界面：角色、地图、难度、生肖都记住，下次打开点一下就开局；箭头换人两头能绕',()=>{
  const G=old();G.x('menu()');tap(G,{see:'1'});eq(G.x('M.ch'),'dragon','换角色');tap(G,{map:'town'});tap(G,{df:'1'});tap(G,{zo:'pig'});
  const H=create({seed:2,storage:{nian2:G.store.nian2}});H.x('menu()');eq(H.x('[M.ch,M.map,M.df,M.zo].join()'),'dragon,town,1,pig','存下来');
  H.click('开始守岁');eq(H.x('mode'),'pick','一次点击就开局');eq(H.els.title.textContent,'选起手武器','中间没有多一步');eq(H.x('[P.ch,P.map,P.zo.k].join()'),'dragon,town,pig','带着上次选的');eq(H.x('P.df===DF[1]'),true,'难度');
  const N=create({seed:3});N.x('menu()');N.click('开始守岁');eq(N.x('mode'),'pick','新玩家也是一下');
  const E=old();E.x('menu()');tap(E,{see:'-1'});eq(E.x('tiSeen()'),E.x('Object.keys(CH).at(-1)'),'从头往左绕到尾');tap(E,{see:'1'});eq(E.x('tiSeen()'),'lion','再绕回来');
}],
['主界面：入口一个不少，新玩家看不到的照旧不显示；开关抽屉不动存档',()=>{
  const G=old();G.x('menu()');for(const t of['开始守岁','每日一局','图鉴','庙会商店','练功房','成就','立个 flag','收拜年帖','存档备份','操作设置','更新日志'])ok(acts(G).includes(t),t);
  const h=G.els.menu.innerHTML;ok(h.includes('data-log="1"'),'版本号');for(const k of['map','df','zo'])ok(h.includes(`data-drop="${k}"`),k+' 能改');
  const N=create({seed:1});N.x('menu()');ok(!acts(N).includes('立个 flag'),'新玩家没有 flag');ok(!N.els.menu.innerHTML.includes('data-drop="zo"'),'新玩家没有生肖');
  const s=G.store.nian2;tap(G,{drop:'map'});eq(G.store.nian2,s,'只是打开');eq(G.x('mode'),'menu','没走开');
  for(const [t,n] of[['图鉴','图鉴'],['庙会商店','庙会商店'],['成就','成就'],['操作设置','操作设置'],['更新日志','更新日志']]){G.x('menu()');G.click(t);eq(G.els.title.textContent,n,t);ok(G.x('panelBack()'),t+' 能回来');eq(G.els.title.textContent,'年兽来了',t+' 回主界面')}
}],
['主界面：没解锁的只能看剪影和价钱，不会被选上也不花钱；钱够了点解锁才买；隐藏角色不剧透',()=>{
  const G=old();G.x('menu()');tap(G,{see:'stilts'});eq(G.x('M.ch+M.money'),'lion420','只是看看');ok(G.x('tiState().shade'),'剪影');ok(/500 压岁钱解锁，还差 80/.test(G.els.menu.innerHTML),'价钱');ok(acts(G)[0].includes(G.x('CH.lion.n')),'说清楚谁上场');
  G.click('开始');eq(G.x('P.ch'),'lion','还是选中的人上场');
  const R=old({money:600});R.x('menu()');tap(R,{see:'stilts'});eq(R.x('M.money'),600,'没买');tap(R,{ch:'stilts'});eq(R.x('M.ch+M.money+M.own.stilts'),'stilts1001','买下并选中');ok(!R.x('tiState().shade'),'亮出来');
  tap(R,{see:'cub'});const h=R.els.menu.innerHTML;ok(!h.includes('守岁小年兽')&&!h.includes('变身'),'不剧透');ok(h.includes(R.x('CH.cub.hide'))&&h.includes('？？？'),'只有一句提示');ok(!h.includes('data-ch="cub"'),'没有解锁按钮');eq(R.x('M.ch'),'stilts','没选上');
}],
['主界面：在菜单里才画，进了对局就不画、贴图也放掉；转场时对局停着，随时能打断',()=>{
  const G=old();G.x('menu();globalThis.n0=0');ok(G.x('titleFrame(1e6)'),'菜单里归它画');ok(G.x('tiHeld()'),'贴图备好');G.click('开始守岁');ok(G.x('titleBusy()'),'开门');
  let t=1e6,n=0;while(G.x(`titleFrame(${t+=50})`)&&n<60)n++;ok(n>=5&&n*50<=1000,'一秒以内：'+n*50);ok(!G.x('titleBusy()')&&!G.x('tiHeld()'),'贴图放掉');
  G.x('take(0)');for(let i=0;i<5;i++)ok(!G.x(`titleFrame(${t+=50})`),'对局里不画');ok(!G.x('tiHeld()'),'也不再备');
  G.x('reset();menu()');ok(G.x(`titleFrame(${t+=50})`)&&G.x('tiHeld()'),'回主界面又画');G.x("$('panel').className='home'");G.x("document.querySelector=()=>null");G.x(`titleFrame(${t+=7})`);{const t0=G.x('TI.t');for(let i=0;i<10;i++){const b=G.x('TI.t');G.x(`titleFrame(${t+=7})`);ok(G.x('TI.t')>b,'高刷屏每帧都画')}ok(Math.abs(G.x('TI.t')-t0-.07)<.001,'快慢不变')}
}],
['图鉴：页签和进度对得上；没见过的只给怎么点亮，见过的给名字；全图鉴都看得到',()=>{
  const G=old({seen:{nian:1,boss:1,gong:1},god:{yuelao:1}});const L=items(G),by=t=>L.filter(o=>o.g===t);
  for(const k of G.x('Object.keys(ENAME)'))ok(L.some(o=>o.id==='foe.'+k||o.id==='boss.'+k),k);for(const k of G.x('Object.keys(GOD)'))ok(L.some(o=>o.id==='god.'+k),k);
  for(const k of G.x('[...Object.keys(CH)]'))ok(L.some(o=>o.id==='role.'+k),k);for(const k of G.x('Object.keys(WP)'))ok(L.some(o=>o.id==='wp.'+k),k);for(const k of G.x('Object.keys({...FOOD,...ITEM})'))ok(L.some(o=>o.id==='etc.'+k),k);
  eq(new Set(L.map(o=>o.id)).size,L.length,'编号不重复');ok(L.every(o=>o.art),'都有贴纸');ok(L.every(o=>o.ok||o.how),'都写了怎么点亮');
  const h=G.x('dexHtml()');eq((h.match(/data-gt=/g)||[]).length,7,'七页');ok(h.includes(`1/${by('foe').length}`)&&h.includes(`1/${by('boss').length}`)&&h.includes(`1/${by('god').length}`),'进度');
  ok(h.includes('小年兽')&&!h.includes('纸蝙蝠'),'没见过的不写名字');ok(!h.includes('守岁小年兽')&&!h.includes('大年兽'),'隐藏角色不剧透');for(const[k,a]of Object.entries(G.x('ACH')))if(a[2])ok(!h.includes(a[0]),'隐藏成就 '+k);
  ok(items(G,'true').every(o=>o.ok),'全图鉴');ok(!/undefined|NaN/.test(G.x('dexHtml(true)')),'文字完整');
}],
['图鉴大图：左右翻到头能绕，年兽每一层和各种换皮都能看，没点亮的只有剪影',()=>{
  const G=old({seen:{nian:1,boss:1}}),L=items(G,'true'),looks=id=>L.find(o=>o.id===id).looks;
  eq(looks('boss.boss').join(),'原样,青花瓷,青花瓷，抱头跑,大花袄,大花袄，抱头跑,红肚兜','年兽');eq(looks('boss.boss2').length,6,'真身');for(const k of G.x('Object.keys(SKIN)'))eq(looks('foe.'+k).length,G.x(`SKIN['${k}'].length`)+1,k+' 换皮加金款');
  eq(looks('foe.coward').length,3,'胆小鬼');eq(looks('foe.miser').length,2,'小气鬼');eq(looks('god.fulushou').length,4,'福禄寿');for(const k of G.x('Object.keys(CH)'))ok(looks('role.'+k).length>=2,k+' 变身');
  G.x("globalThis.gq=galItems().filter(o=>o.g==='boss')");
  G.x("gvOpen(gq,gq.find(o=>o.id==='boss.boss'))");const st=()=>G.x('gvState()');eq(st().id,'boss.boss','打开');G.x('gvLook(5)');eq(st().f,5,'换样子');G.x('gvTurn(1)');eq(st().id+st().f,'boss.boss20','下一个，从头一个样子看起');G.x('gvLook(3)');eq(st().f,0,'没点亮的不给看');G.x('gvTurn(1)');eq(st().id,'boss.xi','绕回头');G.x('gvTurn(-1);gvTurn(-1)');eq(st().id,'boss.boss','往回翻');G.x('gvClose()');eq(st(),null,'关掉');
}],
['图鉴大图：贴纸里拼进去的小图也照画法重画，不硬拉大',()=>{
  const G=create({seed:1});
  G.x("globalThis.n1=0;globalThis.sb=sprite(20,20,()=>{n1++});globalThis.tx=texOf(20,20,2,()=>{n1++});n1=0");
  G.x("globalThis.big=[];globalThis.mk=()=>({getTransform:()=>({a:10,b:0,c:0,d:10,e:0,f:0}),drawImage:im=>big.push(im)})");
  G.x("globalThis.c1=bigSub(mk());c1.drawImage(sb.n,0,0,30,30);c1.drawImage(tx.c,0,0,20,20)");eq(G.x('n1'),2,'两种小图都重画');ok(G.x('big.length===2&&big[0]!==sb.n&&big[1]!==tx.c'),'贴的是新画的');
  G.x("n1=0;c1.drawImage(sb.n,0,0,3,3)");eq(G.x('n1'),0,'本来就够清楚的不重画');
}],
]};

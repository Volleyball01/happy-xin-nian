// 检查：门口石狮子帮手、山臊怕爆竹、祟怕铜钱
module.exports=h=>{const{ok,eq,quiet,steps}=h;
const set=()=>{const G=quiet();G.x('P.wp={};P.labGod=true;P.need=1e12;GEM=[];T=100;step(1/60,[0,0])');return G};
return[
['门口石狮子：站近一秒活过来，帮 25 秒后回去蹲着，每只每局一次；会打小怪',()=>{
  const G=set();eq(G.x('P.lions.length'),2,'一对');eq(G.x("P.lions.map(l=>l.st).join()"),'sit,sit','出生时够不着');
  G.x('P.x=P.lions[0].x;P.y=P.lions[0].y+40');steps(G,.6);eq(G.x('P.lions[0].st'),'sit','没站够');steps(G,.6);eq(G.x('P.lions[0].st'),'help','摸醒');eq(G.x('P.lions[1].st'),'sit','另一只不动');
  G.x("for(let i=0;i<8;i++){const e=add('nian',P.x+90+i*8,P.y+i*9);e.hp=e.mhp=1e9;e.sp=0;e.dmg=0}");steps(G,8);G.render();ok(G.x('P.dmg.lionpet')>100,'打到了');
  G.x('P.x+=2000;P.y+=2000');steps(G,3);ok(G.x('Math.hypot(P.lions[0].x-P.x,P.lions[0].y-P.y)<LP.leash+1'),'跟得上');
  steps(G,15);eq(G.x('P.lions[0].st'),'done','回去了');ok(G.x('P.lions[0].x===P.lions[0].hx&&P.lions[0].y===P.lions[0].hy'),'蹲回原位');
  G.x('P.x=P.lions[0].x;P.y=P.lions[0].y+40');steps(G,2);eq(G.x('P.lions[0].st'),'done','一局一次');G.render();
  G.x('begin(false)');eq(G.x('P.lions'),undefined,'新一局重新蹲好');
}],
['石狮子指路：看得见不指，走远了指没摸过的那只，都摸过或打年兽时不指',()=>{
  const G=set();G.x('step(1/60,[0,0])');eq(G.x('lpFar()'),null,'就在眼前');G.x('P.x+=3000');ok(G.x('lpFar()===P.lions[1]'),'指近的');G.render();
  G.x("P.lions[1].st='done'");ok(G.x('lpFar()===P.lions[0]'),'换没摸过的');G.x('P.nian={g:[]}');eq(G.x('lpFar()'),null,'打年兽');G.x("P.nian=null;P.lions[0].st='done'");eq(G.x('lpFar()'),null,'都摸过');
  const H=set();H.x('P.mhp=100;P.hp=100;lpTip();P.x+=3000');ok(H.x('!!lpTip()'),'刚走远亮一次');H.x('T+=LP.tipSec+.1');ok(!H.x('lpTip()'),'过几秒收起来');
  H.x('P.hp=20');ok(H.x('!!lpTip()'),'血少再提醒');H.x('T+=LP.tipSec+.1;P.hp=90;lpTip();P.hp=20');ok(!H.x('lpTip()'),'隔得太近不重复');H.x('T+=LP.tipGap;P.hp=90;lpTip();P.hp=20');ok(H.x('!!lpTip()'),'过一阵可以再提醒');
}],
['石狮子说清楚：醒来说帮几秒；回去说这局不再来，另一只没摸过就提醒；旁边的牌子看得出摸没摸过',()=>{
  const G=set();G.x('P.x=P.lions[0].x;P.y=P.lions[0].y+40');steps(G,1.2);eq(G.x('P.lions[0].st'),'help','摸醒');
  ok(G.x('P.note.s.includes(String(LP.sec))'),'醒来时说帮几秒');G.render();
  G.x('P.lions[0].t=LP.sec');steps(G,.05);eq(G.x('P.lions[0].st'),'back','到点回去');ok(G.x("P.note.s.includes('不再来')&&P.note.s.includes('还有一只')"),'提醒另一只');
  G.x("P.lions[0].st='done';P.lions[1].st='help';P.lions[1].t=LP.sec");steps(G,.05);ok(G.x("P.note.s.includes('不再来')&&!P.note.s.includes('还有一只')"),'两只都用过不再提醒');
  G.x('P.x=P.lions[0].hx;P.y=P.lions[0].hy+120');G.render();
}],
['手机长按菜单只拦画面和对局按钮：整页不禁长按，口令、存档框、可选文字、合影照常长按复制和存图',()=>{
  const css=require('fs').readFileSync(process.argv[2]||'index.html','utf8').split(/<style[^>]*>/).slice(1).map(x=>x.split('</style>')[0]).join('\n');
  const body=/\}\s*body\s*\{([^}]*)\}/.exec(css);ok(body,'找到 body 样式');ok(/user-select/.test(body[1])&&!/touch-callout/.test(body[1]),'body 不禁长按');
  ok(/canvas#c[^{]*\{\s*-webkit-touch-callout:\s*none/.test(css),'画面禁长按菜单');
  const G=quiet(),el=(sel,inside=[])=>({closest:q=>q.split(',').map(x=>x.trim()).some(x=>x===sel||inside.includes(x))?{}:null});
  ok(G.x('holdBlock')(el('canvas')),'画面拦');ok(G.x('holdBlock')(el('#dash')),'翻滚键拦');
  for(const [what,t] of[['口令框',el('input',['#panel'])],['存档框',el('textarea',['.sv','#panel'])],['合影',el('img',['#shot'])],['菜单里的字',el('p',['#panel'])]])ok(!G.x('holdBlock')(t),what+'不拦');
  // 真的派发长按菜单：对局中拦画面和按钮，输入框照常；暂停和菜单里都不拦
  const at=(t)=>G.fire('contextmenu',{target:t});
  eq(G.x('mode'),'play','对局中');ok(at(el('#dash')),'按钮上拦下');ok(at(el('#hud')),'状态栏拦下');ok(!at(el('input',['#hud'])),'拦截范围里的输入框也放行');ok(!at(el('p',['#panel'])),'面板里的字放行');
  G.x('pause()');ok(!at(el('#dash')),'暂停时不拦');let stop=false;for(const f of G.els.c.on.contextmenu)f({preventDefault(){stop=true}});ok(stop,'画面上一直拦');
}],
['石狮子头上的牌子：没摸过写“走近摸一摸”和帮几秒，摸过的写“下局再来”',()=>{
  const G=set(),say=()=>{G.x('globalThis.__w=[];g.fillText=s=>__w.push(String(s))');G.render();return G.x('__w.join()')};
  G.x('P.x=P.lions[0].x;P.y=P.lions[0].y+120;P.lions[1].x+=5000');let w=say();ok(w.includes('走近摸一摸')&&w.includes('每局帮 '+G.x('LP.sec')+' 秒')&&!w.includes('下局再来'),'没摸过：'+w);
  G.x("P.lions[0].st='done'");w=say();ok(w.includes('下局再来')&&!w.includes('走近摸一摸'),'摸过：'+w);delete globalThis.__w;
}],
['江南水乡：石狮子蹲在岸上',()=>{
  const G=h.water();steps(G,.1);ok(G.x('P.lions.every(l=>mapSd(l.x,l.y)>=0)'),'在岸上');G.render();
}],
['山臊怕爆竹：挨到火药类变慢，有冷却；别的武器不吓；推不动、数值照旧',()=>{
  const G=set();G.x("globalThis.__e=add('stone',P.x+200,P.y);__e.hp=__e.mhp=1e9");
  eq(G.x('TYPE.stone.join()'),'95,36,13,22,4','数值');G.x("hurt(__e,1,'gong')");eq(G.x('__e.slow'),0,'铜锣不吓');
  G.x("hurt(__e,1,'cracker')");eq(G.x('__e.slow'),G.x('SHAN.slow'),'爆竹吓一跳');G.x("__e.slow=0;hurt(__e,1,'firework')");eq(G.x('__e.slow'),0,'冷却中');
  G.x("T+=SHAN.cd;hurt(__e,1,'string')");ok(G.x('__e.slow')>0,'鞭炮串');G.render();
}],
['祟怕铜钱：捡钱往后缩、变慢，有冷却和次数上限；掉一段血掉红绳铜钱；跺脚是白手',()=>{
  const G=set();G.x("bossIn('king');BS[0].x=P.x+300;BS[0].y=P.y;BS[0].cd=1e9;globalThis.__b=BS[0]");eq(G.x('__b.n'),'祟','名字');ok(G.x("P.note.s.startsWith('祟来了')"),'登场');
  const coin=()=>G.x("GEM.push({k:'coin',v:1,x:P.x,y:P.y});pickups(1/60)");
  coin();eq(G.x('__b.coinN'),1,'吓到');ok(G.x('__b.slow')>0,'变慢');const d=G.x('__b.x-P.x');steps(G,.1);ok(G.x('__b.x-P.x')>d,'往后缩');G.render();
  coin();eq(G.x('__b.coinN'),1,'冷却中');for(let i=0;i<30;i++){G.x('T+=SUI.coinCd');coin()}eq(G.x('__b.coinN'),G.x('SUI.coinMax'),'上限');
  const n=()=>G.x('GEM.filter(q=>q.str).length');G.x("hurt(__b,__b.mhp*.1,'gong')");eq(n(),0,'没掉到一段');G.x("hurt(__b,__b.mhp*.2,'gong')");eq(n(),G.x('SUI.strings'),'一串');G.x("hurt(__b,1,'gong')");eq(n(),G.x('SUI.strings'),'同一段不重复');G.render();
  G.x("__b.cd=0;MOVE.king={stomp:[1]};enemies(1/60)");ok(G.x('HZ.length&&HZ.every(h=>h.hand)'),'白手');for(let i=0;i<70;i++){G.x('bullets(1/60)');if(i%10===0)G.render()}
  G.x("__b.cd=0;MOVE.king={stones:[1]};enemies(1/60)");ok(G.x("E.filter(e=>e.k==='stone').length===4"),'召山臊');
  G.x("hurt(__b,1e12,'item')");ok(G.x("P.note.s.startsWith('祟裹紧')"),'倒下');
}],
]};

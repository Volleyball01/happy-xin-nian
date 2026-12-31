// 长安上元夜：有边界的地图。出怪、翻滚、落水、Boss、事件都不能出城，也不能卡进楼里。
module.exports=({create,eq,ok,steps})=>{
const calm=";P.wp={};P.noLv=true;P.labNoSpawn=true;P.th=99;P.fo=99;P.endN=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];happenTick=()=>{};pcTick=()=>{};rivalTick=()=>{};P.labGod=true";
const city=(seed=1,c=calm)=>{const G=create({seed});G.x("labSetup();labCfg=labNormCfg({map:'changan'});labStart()"+c);return G};
return [
['长安：照史料是 108 坊、两市，皇城以南三十六坊只开东西两门；城里能走的地方全走得到',()=>{
  const G=city();eq(G.x('P.map'),'changan','进图');ok(G.x('caSd(P.x,P.y+MAPC.foot)')>9,'出生点能站');
  eq(G.x("CA_WARD.filter(w=>w.k==='ward'||w.k==='garden').length"),108,'坊数');eq(G.x("CA_WARD.filter(w=>w.k==='market').map(w=>w.n).join()"),'西市,东市','两市');
  ok(G.x("CA_WARD.find(w=>w.n==='西市').x<CA_PALACE.x0&&CA_WARD.find(w=>w.n==='东市').x>CA_PALACE.x1"),'一西一东');
  const gate=(n,v)=>G.x(`(()=>{const w=CA_WARD.find(o=>o.n==='${n}');return caSd(w.x+w.w/2,w.y+(${v}?CA.h:0)+(${v}?-8:8))>20})()`);ok(!gate('兴道',0)&&!gate('兴道',1),'兴道坊没有南北门');ok(gate('平康',0)&&gate('平康',1),'平康坊有南北门');
  eq(G.x("(()=>{const s=20,W=Math.ceil((CA.x1-CA.x0)/s)+1,H=Math.ceil((CA.y1-CA.y0)/s)+1,k=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++)k[j*W+i]=caSd(CA.x0+i*s,CA.y0+j*s)>=13?1:0;const q=[Math.round(-CA.y0/s)*W+Math.round(-CA.x0/s)];k[q[0]]=2;while(q.length){const a=q.pop();for(const d of[1,-1,W,-W])if(k[a+d]===1){k[a+d]=2;q.push(a+d)}}return k.filter(v=>v===1).length})()"),0,'没有孤岛');
  for(const[x,y]of[[0,0],['CA.x0+80','CA.y0+80'],[3650,4960],[-3000,400],[2110,4200],[0,5600]]){G.x(`[P.x,P.y]=mapPut(${x},${y})`);steps(G,.2);G.render()}
}],
['长安：贴着城墙、皇城和墙角，妖怪也从街上来，不会冒在墙外、宫里或眼前',()=>{
  const G=city(2);for(const[x,y]of[['CA.x0+40','CA.y0+40'],['CA.x1-40','CA.y1-40'],['CA.x0+40','0'],['0','CA.y1-60'],['0','CA.south+40'],['CA_PALACE.x1+60','-1500'],['0','900']]){
    const r=G.x(`(()=>{[P.x,P.y]=mapPut(${x},${y});let bad=0,see=0;for(let i=0;i<300;i++){const [a,b]=edge();if(caSd(a,b)<9)bad++;if(Math.abs(a-P.x)<W/2-60&&Math.abs(b-P.y)<H/2-60)see++}return [bad,see]})()`);eq(r[0],0,'墙里 '+x);ok(r[1]<=6,'眼前 '+x+' '+r[1])}
  G.x("[P.x,P.y]=mapPut(CA.x0+40,CA.y1-60);setE([]);ring()");eq(G.x('E.filter(e=>caSd(e.x,e.y)<9).length'),0,'被包围也都在城里');
}],
['长安：用的是原来的翻滚；翻得过坊墙、铺子和水渠，翻不穿屋舍、皇城和城墙',()=>{
  const G=city(3);const go=(x,y,dx,dy,n=60)=>{G.x(`P.x=${x};P.y=${y};P.vx=P.vy=0;P.dash=0;P.chg=1;P.mp.hop=null;P.dx=${dx};P.dy=${dy};dash()`);ok(G.x('P.dash')>0,'在滚');for(let i=0;i<n;i++)G.x('step(1/60,[0,0])');ok(G.x('caSd(P.x,P.y+MAPC.foot)')>=4,'站稳 '+x+' '+y)};
  go(0,'CA.south+20',0,-1);ok(G.x('P.y+MAPC.foot')>=G.x('CA.south'),'皇城挡得住');go('CA.x1-70',0,1,0);ok(G.x('P.x')<=G.x('CA.x1'),'城墙挡得住');
  go(0,-30,0,-1);ok(G.x("P.y+MAPC.foot-CA_BOX.find(o=>o.n==='祥云羊灯').y")>0,'羊灯挡得住');
  // 找一段墙里没有屋舍的坊墙翻进去
  const s=G.x("(()=>{for(const w of CA_WARD)if(w.k==='ward')for(const q of[.18,.82]){const x=w.x+w.w*q,y=w.y+w.h;if(caSolid(x,y-90)>40&&caRiver(x,y)>60)return[x,y]}})()");go(s[0],`${s[1]}+14-MAPC.foot`,0,-1);ok(G.x('P.y+MAPC.foot')<s[1]-20,'翻过坊墙');
  go('CA_CANAL[0].x-CA.hw-14',1400,1,0);ok(G.x('P.x')>G.x('CA_CANAL[0].x+CA.hw'),'翻过永安渠');
  const m=G.x("(()=>{const o=CA_BOX.find(o=>o.k==='stall');return[o.x,o.y+o.hy]})()");go(m[0],`${m[1]}+14-MAPC.foot`,0,-1);ok(G.x('P.y+MAPC.foot')<m[1]-50,'翻过铺子');
  let deep=9;for(let i=0;i<140;i++){const a=i*2.4;G.x(`[P.x,P.y]=mapPut(CA.x0+${(i*1397)%8400},CA.y0+${(i*2211)%8500},14)`);G.x(`P.dash=0;P.chg=1;P.mp.hop=null;P.dx=${Math.cos(a)};P.dy=${Math.sin(a)};dash()`);for(let j=0;j<45;j++)G.x(`step(1/60,[${Math.cos(a)},${Math.sin(a)}])`);deep=Math.min(deep,G.x('P.mp.hop?9:caSd(P.x,P.y+MAPC.foot)'))}ok(deep>=0,'乱滚一通都停在能站的地方 '+deep);
}],
['长安：妖怪掉进水渠算落水，撞上坊墙不算；隔着坊墙和水渠都绕得过来',()=>{
  const G=city(4);G.x("const c=CA_CANAL[0];P.x=c.x+160;P.y=1400;setE([]);globalThis.a=add('nian',c.x+CA.hw+22,1400);a.hp=a.mhp=1e6;a.kx=-900");steps(G,.4);ok(G.x('P.mp.falls')>=1,'落水');
  G.x("setE([]);P.mp.falls=0;P.x=0;P.y=900;globalThis.b=add('nian',CA_COLS[5].x-24,900);b.hp=b.mhp=1e6;b.kx=1200");steps(G,.5);eq(G.x('P.mp.falls'),0,'撞墙不落水');
  const near=(px,py,x,y,m)=>{G.x(`P.x=${px};P.y=${py};setE([]);P.wp={};globalThis.c=add('nian',${x},${y});c.hp=c.mhp=1e6`);let t=0;for(;t<60*40&&G.x('Math.hypot(c.x-P.x,c.y-P.y)')>75;t++)G.x('step(1/60,[0,0])');ok(t<60*40,m)};
  near('CA_CANAL[0].x-110',1130,'CA_CANAL[0].x+110',1130,'绕过水渠');near('CA_COLS[4].x+CA_COLS[4].w/2','CA.top+CA.h+60','CA_COLS[4].x+CA_COLS[4].w/2','CA.top+CA.h/2','从坊里绕坊门出来');
}],
['长安：Boss 翻墙进来以后不再出城；火车、巡游队、各种年俗都放得下',()=>{
  const G=city(5);G.x("[P.x,P.y]=mapPut(-3000,CA.y0+60);setE([]);setBS([]);globalThis.b=bossIn('xi')");for(let i=0;i<60*12;i++)G.x('step(1/60,[0,0])');ok(G.x('caWall(b.x,b.y)')>0,'进城');
  G.x('b.x=CA.x0-300');steps(G,.1);ok(G.x('caWall(b.x,b.y)')>=0,'拉回来');G.render();
  const at=[[-4250,-2700],[4050,5650],[0,900],[2880,560],[-1480,2600]];for(let s=0;s<at.length;s++){const K=city(20+s),n=at[s].join()+' ';K.x(`P.labGod=true;[P.x,P.y]=mapPut(${at[s]},20)`);const c='P.hap.cur',go=k=>{K.x(`happenStop();happenForce('${k}')`)};
    for(const[k,pad]of[['hotpot',40],['stove',40],['account',28],['coin',28],['snowball',28]]){go(k);ok(K.x(`caSd(${c}.x,${c}.y)`)>=pad,n+k+' '+K.x(`caSd(${c}.x,${c}.y)`));steps(K,.2);K.render()}
    go('mj');ok(K.x(`${c}.tiles.every(q=>caSd(q.x,q.y)>=20)`),n+'麻将');go('kin');ok(K.x(`${c}.L.every(q=>caSd(q.x,q.y)>=20)`),n+'亲戚');go('huapao');ok(K.x(`caSd(${c}.gx,${c}.gy)`)>=35,n+'花炮终点');for(const k of['rain','fuzi','train','parade']){go(k);steps(K,.3);K.render()}}
}],
['长安小地图：别的地图不出现；走过的坊才亮，两市一起亮；按 G 或点一下展开，会暂停，再按就接着打；下一局重新来',()=>{
  const G=create({seed:8});G.x("M.map='water';begin(false)");if(G.x('mode')==='pick')G.x('take(0)');G.x('hud()');eq(G.els.camap.hidden,true,'水乡没有');
  const C=city(9);C.x('hud()');eq(C.els.camap.hidden,false,'长安有');eq(C.x('CM_ALL'),C.x("CA_WARD.filter(w=>w.k==='ward'||w.k==='garden').length"),'坊数');
  eq(C.x('P.ca.lit.n'),0,'开局在街上');const go=n=>C.x(`(()=>{const w=CA_WARD.find(o=>o.n==='${n}');[P.x,P.y]=mapPut(w.x+w.w/2,w.y+w.h/2);step(1/60,[0,0]);const i=CA_WARD.indexOf(w);return cmWard()[i].map(c=>P.ca.lit.on[c]).join('')})()`);
  eq(go('平康'),'1','平康坊亮');eq(C.x('P.ca.lit.n'),1,'记一坊');go('平康');eq(C.x('P.ca.lit.n'),1,'不重复记');eq(go('西市'),'11','西市两格都亮');eq(C.x('P.ca.lit.n'),1,'市不算坊');
  C.x("for(const w of CA_WARD){P.x=w.x+w.w/2;P.y=w.y+w.h/2;cmStep()}");eq(C.x('P.ca.lit.n'),108,'能逛满');C.x('cmNext=0;hud()');eq(C.els.camapn.textContent,'108 / 108 坊','写着数');
  C.x("setMode('play');mapNow().open()");eq(C.x('mode'),'pause','展开就暂停');ok(C.els.menu.innerHTML.includes('cabig'),'有大图');C.x('pause()');eq(C.x('mode'),'play','接着打');
  C.x('labStart()');eq(C.x('P.ca.lit.n'),0,'新的一局');C.render();
  const css=require('fs').readFileSync(process.argv[2]||'index.html','utf8');ok(/body\.ti #camap/.test(css)&&/body\.finale #camap/.test(css),'封面和演出时藏起来');
}],
['长安花灯：四座大灯都有画；后面有主角、妖怪或红圈就变透明，走开又亮回来；石狮子没被羊灯挡住；杆子不立在墙里水里',()=>{
  const G=city(12);G.x('setE([])');const alpha=(n,px,py,more='')=>{G.x(`setE([]);HZ.length=0;P.x=${px};P.y=${py};${more}`);for(let i=0;i<60;i++)G.x('setT(T+1/60);caLampList()');return G.x(`(caLampList().find(o=>o.n==='${n}')||{}).a`)};
  for(const n of['祥云羊灯','三阳开泰','安福门灯轮','百枝灯树']){const o=G.x(`(()=>{const o=CA_BOX.find(o=>o.n==='${n}');return[o.x,o.y+o.hy,o.hx]})()`),[x,y]=o;
    ok(G.x(`caIsLamp('${n}')`),n);eq(alpha(n,x,y+60),1,n+' 站在前面不透明');ok(alpha(n,x,y-130)<.35,n+' 主角在后面');
    ok(alpha(n,x,y+60,`globalThis.e=add('nian',${x},${y-130});e.x=${x};e.y=${y-130}`)<.5,n+' 妖怪在后面');ok(alpha(n,x,y+60,`HZ.push({x:${x},y:${y-130},r:60,t:0,l:9})`)<.4,n+' 红圈在后面');eq(alpha(n,x,y+60),1,n+' 走开又亮');G.render()}
  eq(G.x('CA_KOI.filter(k=>caSd(k[0],k[1])<12).map(k=>k.join()).join(" ")'),'','杆子站得住');
  const L=G.x("(()=>{const s=caShowList().find(o=>o.n==='祥云羊灯'),t=caTexOf(s.n);return lpNew().map(l=>[Math.abs(l.x)-t.w/2,caSd(l.x,l.y+20)])})()");for(const[a,b]of L){ok(a>20,'石狮子露在外面 '+a);ok(b>10,'石狮子摸得到 '+b)}
  // 浮在水上的灯过桥时藏到桥下
  eq(G.x('CA_BRIDGE.every(b=>caUnder(b.x,b.y)<0)'),true,'桥下');G.x("[P.x,P.y]=mapPut(CA_CANAL[0].x-90,1500)");G.render();G.x('[P.x,P.y]=mapPut(3440,4960)');G.render();
}],
['长安金鱼灯：站在灯下慢慢回血，一盏灯回够了就歇，歇完再亮；满血不消耗，走开不回，别的地图没有',()=>{
  const G=city(13);G.x('P.sh=0;P.regen=0;setE([]);setEB([]);[P.x,P.y]=[CA_KOI[0][0]+40,CA_KOI[0][1]-27]');const hp=()=>G.x('P.hp');const hold=s=>{for(let i=0;i<s*60;i++)G.x('[P.x,P.y]=[CA_KOI[0][0]+40,CA_KOI[0][1]-27];caRest(1/60)')};
  hold(5);eq(G.x('P.ca.koi[0].n'),0,'满血不消耗');G.x('P.hp=20');hold(3.1);ok(hp()>=22&&hp()<=24,'慢慢回 '+hp());hold(20);const top=hp();ok(top<=20+G.x('CA_REST.sips*Math.ceil(P.mhp*CA_REST.hp)'),'有限 '+top);ok(G.x('P.ca.koi[0].rest')>0,'歇着');G.render();
  hold(5);eq(hp(),top,'歇着不回');for(let i=0;i<60*46;i++)G.x('P.x=0;P.y=60;caRest(1/60)');eq(hp(),top,'走开不回');eq(G.x('P.ca.koi[0].rest+P.ca.koi[0].n'),0,'又亮了');hold(2.1);ok(hp()>top,'又能回');G.render();
}],
['长安楼阁：每座屋舍都有画，宽窄正好盖住占的地；二层楼挡住主角就变透明；坊门两边都有柱子',()=>{
  const G=city(14);const n=G.x("CA_BOX.filter(o=>o.k==='house').length");eq(G.x("caTown().low.filter(o=>o.n!=='post').length+caTown().tall.filter(o=>o.n[0]==='h').length"),n,'一座不少');eq(G.x("caTown().tall.filter(o=>o.n.startsWith('stall')).length"),32,'铺子');
  ok(G.x("[...caTown().low,...caTown().tall].every(o=>CA_ART.includes(o.n)&&o.k>.7&&o.k<1.3)"),'都有画');ok(G.x("caTown().low.every(o=>o.n==='post'||caTexOf(o.n).ay-28<120)"),'平房不高，挡不住人');
  const o=G.x("(()=>{const o=caTown().tall.find(o=>o.n[0]==='h'&&caSd(o.x,o.front-128)>10);return o&&[o.x,o.front]})()");if(o){G.x(`setE([]);HZ.length=0;P.x=${o[0]};P.y=${o[1]}-128`);for(let i=0;i<60;i++)G.x('setT(T+1/60);caLampList()');ok(G.x(`caLampList().find(q=>q.x===${o[0]}&&q.front===${o[1]}).a`)<.35,'楼变透明')}
  eq(G.x('CA_GATE.length%2'),0,'柱子成对');for(const[x,y]of[[-3000,560],[0,-250],['CA.x0+60','CA.y0+60'],['CA.x1-60','CA.y1-60'],['-1440',-900]]){G.x(`[P.x,P.y]=mapPut(${x},${y})`);G.render()}
}],
['长安：主菜单和快速体验都进得去，存档记得住',()=>{
  const G=create({seed:6});G.x('menu()');ok(G.els.menu.innerHTML.includes('长安上元夜'),'有按钮');G.x("M.map='changan';save();begin(false)");if(G.x('mode')==='pick')G.x('take(0)');eq(G.x('P.map'),'changan','开局');eq(JSON.parse(G.store.nian2).map,'changan','记住');
  G.x('begin(true)');eq(G.x('P.map'),'','每日一局还是老家院子');const L=create({seed:7});L.x("labSetup();tourGo('changan')");eq(L.x('P.map'),'changan','快速体验');steps(L,1);L.render();
}],
]};

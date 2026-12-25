// 检查：现代小区和物业，加上水乡收尾。h 里是 check.js 的工具函数
module.exports=h=>{const{ok,eq,create,start,quiet,steps,water}=h;
const calmDown="P.wp={};P.noLv=true;P.labNoSpawn=true;P.th=99;P.fo=99;P.endN=99;P.nf=P.ni=P.nm=1e9;P.pend=0;P.q=[];happenTick=()=>{};pcTick=()=>{};rivalTick=()=>{}";
const town=(seed=1)=>{const G=create({seed});G.x("labSetup();labCfg=labNormCfg({map:'town'});labStart();"+calmDown);return G};
const go=(G,sec,mv='[0,0]')=>{for(let i=0;i<Math.ceil(sec*60);i++)G.x(`step(1/60,${mv})`)};
const guard=(G,dx,dy=0)=>G.x(`townGuardIn();P.tw.g.x=P.x+${dx};P.tw.g.y=P.y+${dy}`);
return[
['小区：走路过不了花坛和车，贴着边滑；正着翻滚能翻过每一种障碍，斜着也不会卡在里面',()=>{
  const G=town();G.x('P.labGod=true');
  G.x("globalThis.BX=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)BX.push(...townBlock(i,j).box)");
  // 横竖两个方向顶着走 1.2 秒，脚都不会进去
  for(let n=0;n<G.x('BX.length');n+=5)for(const[dx,dy]of[[0,1],[1,0],[.7,.7]]){G.x(`{const b=BX[${n}];P.x=b.x-(${dx})*(b.hx+60);P.y=b.y-27-(${dy})*(b.hy+60);P.vx=P.vy=0;P.mp.hop=null}`);
    for(let i=0;i<75;i++){G.x(`step(1/60,[${dx},${dy}])`);if(G.x(`townSd(P.x,P.y+27)`)<2)throw Error('走进去了 '+n);if(G.x('!!P.mp.hop'))throw Error('走路不该翻车')}}
  let over=0,all=0;
  for(let n=0;n<G.x('BX.length');n++){all++;G.x(`{const b=BX[${n}];P.x=b.x;P.y=b.y-27-b.hy-14;P.vx=P.vy=0;P.dash=0;P.chg=1;P.dbuf=0;P.mp.hop=null;P.dx=0;P.dy=1;dash()}`);go(G,.9);
    ok(G.x('townSd(P.x,P.y+27)')>=8,'落在能站的地方 '+n);ok(G.x('!P.mp.hop'),'落完了');if(G.x(`P.y+27>BX[${n}].y+BX[${n}].hy`))over++}
  eq(over,all,'翻过去的个数');
  for(let i=0;i<24;i++){const a=i*.262;G.x(`{const b=BX[${i}];P.x=b.x-(${Math.cos(a)})*(b.hx+40);P.y=b.y-27-(${Math.sin(a)})*(b.hy+40);[P.x,P.y]=[mapPut(P.x,P.y+27,10)[0],mapPut(P.x,P.y+27,10)[1]-27];P.dash=0;P.chg=1;P.mp.hop=null;P.dx=${Math.cos(a)};P.dy=${Math.sin(a)};dash()}`);go(G,.9);ok(G.x('townSd(P.x,P.y+27)')>=8,'斜着翻 '+i)}
  G.render();
}],
['小区：障碍之间都留得出路，没有死胡同；出生点是空地；任何地方都能挪到空地上',()=>{
  const G=town();ok(G.x('townSd(0,27)')>40,'出生点');
  eq(G.x("(()=>{let bad=0;const L=[];for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)L.push(...townBlock(i,j).box);for(let a=0;a<L.length;a++)for(let b=0;b<a;b++){const p=L[a],q=L[b],gx=Math.abs(p.x-q.x)-p.hx-q.hx,gy=Math.abs(p.y-q.y)-p.hy-q.hy;if(Math.hypot(Math.max(0,gx),Math.max(0,gy))<100)bad++}return bad})()"),0,'挨得太近的');
  ok(G.x("(()=>{for(let i=0;i<4000;i++){const x=Math.random()*3e4-15e3,y=Math.random()*3e4-15e3,[a,b]=mapPut(x,y,18);if(mapSd(a,b)<18||Math.hypot(a-x,b-y)>150)return 0}return 1})()"),'挪得出来');
  for(const[x,y]of[[0,0],[5000,-3000]])ok(G.x(`townDance(${x},${y}).d`)<1300,'附近总有跳舞的场地');
}],
['小区：妖怪和精英绕过花坛和车追到人，不会走进去、不会掉下去、不会堆死',()=>{
  for(const[px,py]of[[0,60],[-1200,85],[1200,60],[250,90],[2500,-430]]){const G=town(5);G.x(`P.labGod=true;[P.x,P.y]=mapPut(${px},${py},40);globalThis.L=[];for(let i=0;i<24;i++){const e=add(['nian','stone','bomber'][i%3],P.x+620*Math.cos(i*.262),P.y+620*Math.sin(i*.262),i%8===7?{el:11,z:2}:{});e.dmg=0;e.hp=e.mhp=1e9;L.push(e)}`);
    G.x('L.forEach(e=>e.ok=0)');for(let i=0;i<1800;i++)G.x("step(1/60,[0,0]);for(const e of L){if(Math.hypot(e.x-P.x,e.y-P.y)-e.r<70)e.ok=1;if(townSd(e.x,e.y+footOf(e))<-9)throw Error('走进障碍里了')}");
    eq(G.x('L.filter(e=>!e.ok).length'),0,`没追到的（${px},${py}）`);eq(G.x('P.mp.falls'),0,'没有水')}
}],
['小区：爆炸碰到车就响警报，震晕小怪、精英变慢、Boss 没事；同一辆车有冷却；爆竹打中也响；Boss 踩响的不涨警戒',()=>{
  const G=town();G.x("P.labGod=true;P.x=-1200;P.y=70;globalThis.c=townBlock(-1,0).cars[2];globalThis.L=[add('nian',c.x+30,c.y+90),add('nian',c.x+420,c.y+90),add('stone',c.x-60,c.y+100,{el:11,z:2})];for(const e of L)e.hp=e.mhp=1e9;bossIn('xi');BS[0].x=c.x;BS[0].y=c.y+110;BS[0].hp=BS[0].mhp=1e9;step(1/60,[0,0])");
  const al=G.x('P.tw.al');G.x("boom(c.x,c.y,40,1,'item')");go(G,.05);ok(G.x('P.tw.car.has(c.id)'),'响了');ok(G.x('L[0].stun')>1.5,'小怪晕');ok(!(G.x('L[1].stun')>0),'远处的不晕');ok(G.x('L[2].slow')>1&&!(G.x('L[2].stun')>0),'精英变慢');ok(!(G.x('BS[0].stun')>0)&&!(G.x('BS[0].slow')>0),'Boss 没事');ok(G.x('P.tw.al')>al,'警戒涨');G.render();
  const n=G.x('P.tw.alarms');G.x("boom(c.x,c.y,10,1,'item')");go(G,.05);eq(G.x('P.tw.alarms'),n,'冷却里不再响');go(G,G.x('TWN.almCd')+.2);G.x("E=[];BS=[];boom(c.x,c.y,10,1,'item')");go(G,.05);ok(G.x('P.tw.alarms')>n,'冷却完又能响');
  const A=town();A.x("P.x=-1200;P.y=70;globalThis.c=townBlock(-1,0).cars[2];B.push({k:'cracker',x:c.x,y:c.y+90,vx:0,vy:-400,r:9,d:1,pc:9,t:0,l:2,rot:0,hit:new Set()})");go(A,.3);ok(A.x('P.tw.car.has(c.id)'),'爆竹打中');
  const D=town();D.x("P.x=-1200;P.y=70;P.labGod=true;globalThis.c=townBlock(-1,0).cars[2];bossIn('xi');BS[0].x=c.x;BS[0].y=c.y-BS[0].r*.9;BS[0].stun=9");go(D,.1);ok(D.x('P.tw.car.has(c.id)'),'Boss 踩响');eq(D.x('P.tw.al'),0,'不算玩家的');
  const X=town();X.x("P.x=-1200;P.y=70;P.labGod=true;globalThis.c=townBlock(-1,0).cars[2];HZ.push({x:c.x,y:c.y,r:66,t:0,l:.01,d:22})");go(X,.1);ok(X.x('P.tw.car.has(c.id)'),'爆竹精自爆');
}],
['小区：火药开火才涨警戒值，不带火药不涨；涨满物业才来，来过清零，再涨更慢；年兽在场不涨',()=>{
  const run=wp=>{const G=town();G.x(`P.labGod=true;P.x=0;P.y=60;P.wp=${wp};const e=add('stone',120,60);e.hp=e.mhp=1e12;e.sp=0`);go(G,20);return G};
  const a=run('{gong:3,scissors:3,thunder:2,skewer:3}').x('P.tw.al'),b=run('{cracker:3}').x('P.tw.al'),c=run('{cracker:3,firework:3}').x('P.tw.al');eq(a,0,'不带火药');ok(b>3,'爆竹 '+b);ok(c>b*1.7,'两件更快 '+c);
  const G=run('{cracker:6}');G.x('P.evo.cracker=1');const x=G.x('P.tw.al');go(G,10);const y=G.x('P.tw.al')-x;ok(y<b*.7&&y>b*.35,'进化后不会暴涨 '+y);
  G.x('P.tw.al=99.9');eq(G.x('!!P.tw.g'),false,'没满不来');go(G,3);ok(G.x("P.tw.g&&P.tw.g.st==='chase'"),'满了就来');eq(G.x('P.tw.al'),0,'清零');G.x('P.wp={};P.tw.g=null;townHeat(10)');ok(Math.abs(G.x('P.tw.al')-10*G.x('TWN.again'))<1e-6,'再涨更慢');
  G.x("bossIn('boss');const q=P.tw.al;townHeat(50);globalThis.same=P.tw.al===q");ok(G.x('same'),'年兽在场不涨');G.render();
}],
['小区：物业绕着障碍追人，比玩家慢；身边一圈妖怪被挡开不受伤；离他近火药不响，别的武器照打',()=>{
  const G=town();G.x("P.labGod=true;P.x=-250;P.y=60;townGuardIn();P.tw.g.x=-250;P.tw.g.y=-230;P.tw.g.cool=99");let min=99;for(let i=0;i<400&&G.x("P.tw.g&&P.tw.g.st==='chase'");i++){G.x('step(1/60,[0,0])');if(G.x('P.tw.g'))min=Math.min(min,G.x('townSd(P.tw.g.x,P.tw.g.y+footOf(P.tw.g))'))}ok(min>-3,'不穿花坛 '+min);eq(G.x('P.tw.fined'),1,'绕过来追上了');
  const A=town();A.x("P.labGod=true;P.x=0;P.y=60");guard(A,-120);const d0=120;go(A,1.6,'[1,0]');ok(A.x('Math.hypot(P.x-P.tw.g.x,P.y-P.tw.g.y)')>d0+25,'跑得掉');
  const C=town();C.x("P.labGod=true;P.x=0;P.y=60;P.wp={cracker:3,firework:3,gong:3};globalThis.L=[0,1,2,3].map(i=>{const e=add('nian',i*20-120,40+i*20);e.hp=e.mhp=1e9;return e})");guard(C,-90);C.x('P.tw.g.stop=9;P.tw.g.cool=99');
  go(C,1);ok(C.x('L.every(e=>Math.hypot(e.x-P.tw.g.x,e.y-P.tw.g.y)>TWN.shy*.8)'),'挡开');eq(C.x('L.every(e=>e.hp>0)'),true,'');eq(C.x("B.filter(b=>b.k==='cracker'||b.k==='firework').length"),0,'火药不响');ok(C.x("!P.dmg.cracker&&!P.dmg.firework&&P.dmg.gong>0"),'铜锣照响');C.render();
  C.x('P.tw.g.x=P.x-400');go(C,1);ok(C.x("P.dmg.cracker>0||B.some(b=>b.k==='cracker')"),'离远了又能放');
}],
['小区：三种甩掉的办法——躲开 20 秒；被地上的吃的引走；引到广场舞那里被大妈拉住',()=>{
  const G=town();G.x('P.labGod=true;P.x=0;P.y=60');guard(G,-300);for(let i=0;i<60*20;i++)G.x('step(1/60,[0,0]);if(P.tw.g){P.tw.g.x=P.x-300;P.tw.g.y=P.y}');go(G,.2);eq(G.x('P.tw.out.away'),1,'躲开了');eq(G.x('P.tw.fined'),0,'没罚');G.render();go(G,14.5);eq(G.x('P.tw.g'),null,'走了');
  const A=town();A.x("P.labGod=true;P.x=0;P.y=60;GEM.push({k:'dumpling',x:-200,y:140})");guard(A,-330,0);go(A,1.6);ok(['smell','eat'].includes(A.x('P.tw.g.st')),'闻到了');A.render();go(A,3.5);eq(A.x('P.tw.out.food'),1,'吃完走人');eq(A.x("GEM.some(q=>q.k==='dumpling')"),false,'吃掉了');
  const D=town();D.x("P.labGod=true;P.x=1200;P.y=330;townGuardIn();P.tw.g.x=960;P.tw.g.y=72;P.tw.g.st='chase'");go(D,1);eq(D.x('P.tw.g.st'),'talk','拉住了');for(let i=0;i<8;i++){go(D,1);D.render()}go(D,1.5);eq(D.x('P.tw.out.dance'),1,'理论完下班');eq(D.x('P.tw.fined'),0,'没罚');
}],
['小区：被追上罚一点铜钱、有上限、没钱写检讨，火药停 8 秒再恢复，不掉血；翻滚时抓不着',()=>{
  for(const[m,pay]of[[100,15],[1000,30],[0,0]]){const G=town();G.x(`P.x=0;P.y=60;P.hp=50;P.money=${m};P.wp={cracker:3,gong:3}`);guard(G,-20);go(G,.05);eq(G.x('P.tw.fined'),1,'追上');eq(G.x('P.money'),m-pay,'罚款');ok(G.x('P.hp')>=50,'不掉血');ok(G.x('P.note.s').includes(pay?`罚款 ${pay} 铜钱`:'写检讨')&&G.x('P.note.s').includes(`${G.x('TWN.hush')} 秒`),'提示');eq(G.x('P.tw.g.st'),'leave','他走了');
    G.x("globalThis.e=add('stone',P.x+110,P.y);e.hp=e.mhp=1e12;e.sp=0;e.dmg=0");go(G,7.5);ok(G.x('!P.dmg.cracker&&P.dmg.gong>0'),'只停火药');G.render();go(G,2.5);ok(G.x('P.dmg.cracker>0'),'恢复')}
  const G=town();G.x('P.x=0;P.y=60;P.dash=.2;P.dx=1;P.dy=0');guard(G,10);go(G,.05);eq(G.x('P.tw.fined'),0,'翻滚躲过');
}],
['小区：物业打不了，打中他只会再记一笔，有间隔；武器不瞄他',()=>{
  const G=town();G.x("P.labGod=true;P.x=0;P.y=60;P.money=100;P.wp={cracker:3,scissors:3}");guard(G,-260);go(G,.8);ok(G.x('!E.includes(P.tw.g)&&!BS.includes(P.tw.g)'),'不在妖怪里');eq(G.x('nearest(P.x,P.y)'),null,'不瞄他');
  G.x("P.tw.g.x=-260;P.tw.g.cool=0;P.wp={};boom(P.tw.g.x,P.tw.g.y,60,999,'item')");go(G,.05);eq(G.x('P.tw.g.notes'),1,'记一笔');const x=G.x('P.tw.g.x');go(G,.4);eq(G.x('P.tw.g.x'),x,'站住写字');G.render();for(let i=0;i<20;i++){G.x("boom(P.tw.g.x,P.tw.g.y,60,999,'item')");go(G,.05)}eq(G.x('P.tw.g.notes'),1,'有间隔');
  G.x('P.tw.g.x=P.x-10;P.tw.g.y=P.y;P.tw.g.stop=0');go(G,.05);eq(G.x('P.money'),100-17,'多罚 2 铜钱');
}],
['小区：年兽登场他就去追年兽，隔几秒涨一点恐惧，不再追玩家、火药照放；年兽没了他就走',()=>{
  const G=town();G.x("P.labGod=true;P.x=0;P.y=60;P.wp={cracker:3};P.money=100;townGuardIn();bossIn('boss');BS[0].hp=BS[0].mhp=1e12;BS[0].stun=1e9");go(G,.1);eq(G.x('P.tw.g.st'),'nian','转头');ok(G.x('P.tw.g.say').includes('大型宠物'),'台词');go(G,5);G.x('globalThis.f0=BS[0].fear||0;P.wp={}');go(G,13);const f=G.x('BS[0].fear-f0');ok(f>=8&&f<=16,'恐惧 '+f);ok(G.x('Math.hypot(P.tw.g.x-BS[0].x,P.tw.g.y-BS[0].y)')<190,'围着年兽');G.render();
  G.x('P.tw.g.x=P.x;P.tw.g.y=P.y;P.wp={cracker:3}');go(G,.05);eq(G.x('P.tw.fined'),0,'不罚人');eq(G.x("townHush('cracker')"),false,'火药照放');G.x('P.wp={};E=[];BS=[]');go(G,.1);eq(G.x('P.tw.g.st'),'leave','走了');
  const A=town();A.x("P.labGod=true;P.x=0;P.y=60;bossIn('boss');BS[0].hp=BS[0].mhp=1e12");go(A,6);ok(A.x("P.tw.g&&P.tw.g.st==='nian'"),'不在场也会赶来');
}],
['小区：掉落、摊位、机关不卡在障碍里；跨年和换场收干净；火药判断不影响别的地图',()=>{
  const G=town();G.x("P.labGod=true;P.x=-1200;P.y=70;for(const b of townBlock(-1,0).box){GEM.push({k:'coin',v:1,x:b.x,y:b.y-10});GEM.push({k:'bomb',x:b.x+20,y:b.y})}for(const k of['market','gamble','riddle','cai']){const b=townBlock(-1,0).box[0];OB.push({k,x:b.x,y:b.y,t:0,l:45,p:0})}");go(G,.6);
  ok(G.x('GEM.length>0&&GEM.every(q=>q.fly||mapSd(q.x,q.y+10)>8)'),'掉落');ok(G.x('OB.every(o=>mapSd(o.x,o.y)>=40)'),'摊位');
  for(let s=0;s<5;s++){const A=town(20+s);A.x(`P.labGod=true;[P.x,P.y]=mapPut(${s*237-300},${130+s*90});bossIn('boss')`);go(A,2);ok(A.x("P.nian.g.length===3&&P.nian.g.every(o=>mapSd(o.x,o.y)>=30)"),'机关');A.render()}
  guard(G,-300);G.x("P.tw.hush=5;P.tw.al=50;townAlarm(townBlock(-1,0).cars[0]);festClear()");ok(G.x('P.tw.g===null&&P.tw.hush===0&&P.tw.al===0&&P.tw.car.size===0&&!P.tw.fx.length'),'收干净');G.render();
  const O=quiet();ok(O.x('P.tw===undefined'),'老地图没有小区状态');O.x("festClear()");const Wt=water();eq(Wt.x("mapHush('cracker')"),false,'水乡不管火药');
  const L=create({seed:3});L.x("labSetup();tourGo('town')");eq(L.x('P.map'),'town','快速体验');for(let i=0;i<60*14&&!L.x('P.tw.n');i++){if(L.x('mode')==='pick'){L.x('take(0)');continue}L.x('step(1/60,[0,0])')}eq(L.x('P.tw.n'),1,'很快就能见到物业');L.render();
}],
['两张新地图：红包雨、雪球、亲戚、铁轨、巡游队、年夜饭桌、福字、火锅灶台、麻将、花炮终点都落在走得到的地方',()=>{
  for(const mk of[water,town])for(let s=0;s<6;s++){const G=mk(40+s),at=(k)=>{G.x(`happenStop();happenForce('${k}')`);return'P.hap.cur'};
    const name=(mk===town?'小区 ':'水乡 ')+s+' ';G.x(`P.labGod=true;[P.x,P.y]=mapPut(${s*311-700},${s*173+400},20)`);
    const c=at('rain');for(let i=0;i<300;i++)G.x('HAPS.rain.step(P.hap.cur,1/60);P.hap.cur.t+=1/60');ok(G.x(`${c}.drops.length>2&&${c}.drops.every(q=>mapSd(q.x,q.y)>=16)`),name+'红包雨');
    for(const[k,pad]of[['hotpot',55],['stove',55],['account',30],['coin',30],['snowball',30],['feast',90]]){if(k==='feast')G.x('P.dishes={dumpling:1,laba:1,candy:1,wine:1,cake:1}');at(k);ok(G.x(`mapSd(${c}.x,${c}.y)`)>=pad,name+k)}
    at('huapao');ok(G.x(`mapSd(${c}.gx,${c}.gy)`)>=50,name+'花炮终点');at('mj');ok(G.x(`${c}.tiles.every(q=>mapSd(q.x,q.y)>=30)`),name+'麻将');at('kin');ok(G.x(`${c}.L.every(q=>mapSd(q.x,q.y)>=30)`),name+'亲戚');
    at('fuzi');ok(G.x(`WF.strokes.filter(q=>q.every(p=>mapSd(${c}.x+(p[0]-50)*${c}.z,${c}.y+(p[1]-50)*${c}.z)>=12)).length`)>=10,name+'福字');
    // 铁轨和巡游队：比原来那一行碍事的地方少，火车开过不报错
    for(const k of['train','parade']){at(k);const wet=y=>G.x(`(()=>{let n=0;for(let x=P.x-600;x<=P.x+600;x+=30)if(mapSd(x,${y})<0)n++;return n})()`);ok(wet(G.x(c+'.y'))<=Math.max(8,wet(G.x('P.y'))),name+k);G.render()}}
}],
['两张新地图：亲戚、小毛贼、会跑的红包、雪球不会卡在水里或车里，隔着河也走得到',()=>{
  for(const mk of[water,town]){const G=mk(7),n=mk===town?'小区':'水乡';G.x("P.labGod=true;"+(mk===town?"P.x=-250;P.y=60":"P.x=60;P.y=wtRiverY(0,60)-110"));go(G,.1);
    G.x(`globalThis.k={x:P.x-20,y:P.y+${mk===town?-260:260}};[k.x,k.y]=mapPut(k.x,k.y,20,0)`);let near=0;for(let i=0;i<60*22&&!near;i++){G.x('step(1/60,[0,0]);mapGo(k,P.x,P.y,120,1/60,true)');if(G.x('mapSd(k.x,k.y+footOf(k))')<-3)throw Error(n+'走进去了');near=G.x('Math.hypot(k.x-P.x,k.y-P.y)<70')}ok(near,n+' 走得到');
    G.x("happenForce('hbman');globalThis.s=P.hap.cur");let still=0,lx=0,ly=0;for(let i=0;i<60*12;i++){G.x(`{const a=${i}/140;P.vx=P.vy=0;step(1/60,[Math.cos(a),Math.sin(a)]);if(P.hap.cur){s.t+=1/60;HAPS.hbman.step(s,1/60)}}`);if(G.x('mapSd(s.e.x,s.e.y+footOf(s.e))')<-9)throw Error(n+'红包怪进去了')}G.x('happenStop()');
    G.x("happenForce('snowball');globalThis.s=P.hap.cur");for(let i=0;i<60*8;i++){G.x(`{const a=${i}/90;step(1/60,[Math.cos(a),Math.sin(a)]);if(P.hap.cur){s.t+=1/60;if(HAPS.snowball.step(s,1/60))P.hap.cur=null}}`);if(G.x('!s.boom&&mapSd(s.x,s.y)<-6'))throw Error(n+'雪球进去了')}G.render()}
}],
['主菜单选地图：三张都能选，记住上次选的，开局就在那张图；每日一局固定老家院子；剩菜和石狮子都在能站的地方；旧存档和坏值都是老家院子',()=>{
  const G=create({seed:4});G.x('menu()');ok(['老家院子','江南水乡','现代小区'].every(n=>G.els.menu.innerHTML.includes(n)),'三个按钮');
  for(const k of['water','town']){
    G.x(`M.map='${k}';save();M.left={f:[{k:'cake',d:1},{k:'dumpling',d:1},{k:'wine',d:1}]};begin(false)`);if(G.x('mode')==='pick')G.x('take(0)');
    eq(G.x('P.map'),k,'进图');eq(JSON.parse(G.store.nian2).map,k,'记住');eq(G.x('P.left.length'),3,'剩菜');ok(G.x('P.left.every(o=>mapSd(o.x,o.y)>0)'),k+' 剩菜能捡');steps(G,1);G.render();
    G.x('begin(true)');eq(G.x('P.map'),'','每日一局');G.x('reset();menu()');eq(G.x('P.map'),'','回主菜单')}
  for(const v of['moon','constructor',5]){const H=create({seed:5,storage:{nian2:JSON.stringify({map:v})}});H.x('begin(false)');eq(H.x('P.map'),'','坏值 '+v)}
}],
]};

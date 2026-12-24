// 平衡测试：node tools/sim.js index.html 局数 good|poor 难度(0-2) 角色 永久强化等级(0-5) [q 只看汇总]
const fs=require('fs');let src=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>(t[k]=v,true)});
const el=()=>{const o={style:{},dataset:{},classList:{toggle(){}},addEventListener(){},getContext:()=>ctx,toDataURL:()=>'x',append(){},querySelector:()=>o,blur(){}};o.firstChild={style:{}};return o};
const els={};Object.assign(globalThis,{document:{getElementById:i=>els[i]??=el(),createElement:el,addEventListener(){}},matchMedia:()=>({matches:false}),addEventListener(){},requestAnimationFrame(){},innerWidth:1100,innerHeight:750,devicePixelRatio:1,window:{},localStorage:{getItem:()=>null,setItem(){}}});
let clk=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>clk+=1000}});
src=src.replace('let last=performance.now();','globalThis.Z={get P(){return P},get E(){return E},get EB(){return EB},get HZ(){return HZ},get GEM(){return GEM},get OB(){return OB},get BS(){return BS},get mode(){return mode},get T(){return T},get opts(){return opts},M,begin,step,take,dash,ult,draw,hud,close,menu,pause};let last=performance.now();');
eval(src);
const skill=process.argv[4]||'good',M=Z.M;M.df=+(process.argv[5]||0);const chs=(process.argv[6]||'lion').split(',');const meta=+(process.argv[7]||0);for(const k of['hp','atk','spd','luck','rr','coin'])M.up[k]=meta;M.wp={ironI:1,censer:1};
for(const p of['main','shop','dex'])Z.menu(p);
function bot(){const P=Z.P;let x=0,y=0;const rad=skill==='good'?150:95;
  for(const e of Z.E){const dx=P.x-e.x,dy=P.y-e.y,m=Math.hypot(dx,dy)-e.r;if(m<rad+(e.r>40?120:0)){const w=(1/Math.max(6,m))**1.5*400;x+=dx/(m+e.r)*w;y+=dy/(m+e.r)*w}}
  for(const b of Z.EB){const dx=P.x-b.x,dy=P.y-b.y,m=Math.hypot(dx,dy);if(m<90){x+=dx/m*12;y+=dy/m*12}}
  for(const h of Z.HZ){const dx=P.x-h.x,dy=P.y-h.y,m=Math.hypot(dx,dy)||1;if(m<h.r+25){x+=dx/m*25;y+=dy/m*25}}
  let g=null,d=1e9;for(const q of Z.GEM){const m=Math.hypot(q.x-P.x,q.y-P.y)-(q.k!=='coin'?200:0);if(m<d){d=m;g=q}}
  for(const o of Z.OB){const m=Math.hypot(o.x-P.x,o.y-P.y);if(m<500&&!(o.k==='cai'&&m<60)){g=o;break}}
  if(g){const m=Math.hypot(g.x-P.x,g.y-P.y)||1;x+=(g.x-P.x)/m*2.6;y+=(g.y-P.y)/m*2.6}
  const m=Math.hypot(x,y);if(m>30)Z.dash();if(Z.P.ult>=100&&(Z.E.length>60||Z.BS.length))Z.ult();return m<.1?[0,0]:[x/m,y/m]}
let wins=0,runs=+process.argv[3],ts=[],tot={};
for(let r=0;r<runs;r++){
  M.ch=chs[r%chs.length];Z.begin(r===3);let n=0,mv=[0,0],log=[],nx=60,ev={},maxE=0;const t0=Date.now(),titles={};
  while(Z.mode!=='over'&&n++<70000){
    if(Z.mode==='pick'){const o=Z.opts;const t=els.title.textContent;titles[t]=(titles[t]||0)+1;let i=o.findIndex(a=>a.evo);
      if(t==='年货摊'){i=o.findIndex(a=>a.cost<=Z.P.money&&!a.swap);if(i<0){Z.close();continue}}
      if(i<0)i=o.findIndex(a=>/搭档/.test(a.hint||'')&&a.tag==='新宝物');if(i<0&&skill==='good'){let b=-1;o.forEach((a,j)=>{const l=Z.P.wp[a.k]||0;if(l>b&&a.k in Z.P.wp){b=l;i=j}});if(i<0)i=o.findIndex(a=>a.tag==='新武器')}if(i<0)i=Math.random()*o.length|0;const c=Z.P.lv;Z.take(i);continue}
    if(n%(skill==='good'?5:14)===0)mv=bot();
    Z.step(1/40,mv);maxE=Math.max(maxE,Z.E.length);if(n%1500===0){Z.draw();Z.hud()}
    if(!Number.isFinite(Z.P.x+Z.P.hp+Z.P.xp))throw Error('NaN');
    if(Z.T>nx){nx+=60;log.push(Z.P.lv+'/'+Math.round(Z.P.hp))}}
  const P=Z.P;if(P.won)wins++;ts.push(Z.T|0);for(const k in P.dmg)tot[k]=(tot[k]||0)+P.dmg[k]/1000|0;
  if(process.argv[8]!=='q')console.log(P.won?'WIN ':'dead',P.ch,(Z.T|0)+'s lv',P.lv,'k',P.kills,'$'+(P.money|0),'cai',P.cai,'evo',Object.keys(P.evo).length,'syn',Object.keys(P.syn).length,'maxE',maxE,log.join(' '),JSON.stringify(titles),(Date.now()-t0)+'ms')}
ts.sort((a,b)=>a-b);console.log(process.argv.slice(4).join(' '),'=> wins',wins+'/'+runs,'times',ts.join(','),JSON.stringify(tot));process.exit()

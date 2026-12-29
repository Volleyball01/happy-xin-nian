// sim.js 和 check.js 的公共部分：在桩环境里加载单文件游戏（构建产物 index.html，或旧版单文件）。
// 每次 create() 都是一份全新的游戏实例（全局状态、计数器、存档互不影响）。
const fs=require('fs');
const BOT=require('./bot.js');

const mulberry=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

const STUBS=['Math','Date','document','matchMedia','addEventListener','requestAnimationFrame','innerWidth','innerHeight','devicePixelRatio','window','navigator','localStorage','performance','setTimeout','clearTimeout','setInterval','clearInterval','__expose','Path2D'];

function loader(file){
  let src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
  // 在游戏的块级作用域里留一个 eval 入口，测试可以读写任意内部变量
  // 构建产物和旧版单文件都在启动帧循环之前声明 last（构建后空格、let/var 可能不同）
  const hook=';__expose(__c=>eval(__c));',mark=/(?:let|var|const) last\s*=\s*performance\.now\(\);/;
  if(mark.test(src))src=src.replace(mark,m=>hook+m);
  else{const i=src.lastIndexOf('}');src=src.slice(0,i)+hook+src.slice(i)}
  const factory=new Function(...STUBS,src);

  return function create({seed,storage={},coarse=false,app=false,doc={}}={}){ // coarse：当成触屏；app：当成从桌面打开的全屏安装版；doc：给 document 补东西（比如支持全屏）
    let rng=seed===undefined?Math.random:mulberry(seed);
    const M=Object.create(Math);M.random=()=>rng();
    // 固定种子时日期也固定，否则每日一局会跟着当天变
    const D=seed===undefined?Date:class extends Date{constructor(...a){super(...(a.length?a:[2026,0,1,12]))}static now(){return new Date(2026,0,1,12).getTime()}};
    const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>(t[k]=v,true)});
    const el=()=>{
      let html='';
      const o={style:{},dataset:{},children:[],textContent:'',classList:{toggle(){},add(){},remove(){}},
        get innerHTML(){return html},set innerHTML(v){html=v;o.children.length=0},
        on:{},addEventListener(n,f){(o.on[n]??=[]).push(f)},removeEventListener(){},setAttribute(){},removeAttribute(){},focus(){},blur(){},click(){},remove(){},closest:()=>null,
        getContext:()=>ctx,toDataURL:()=>'x',append(...a){o.children.push(...a)},appendChild(a){o.children.push(a);return a},replaceChildren(...a){o.children.length=0;o.children.push(...a)},querySelector:()=>o,querySelectorAll:()=>[]};
      o.firstChild={style:{}};return o};
    const els={},on={},timers=[],store={...storage};let clk=0,x;
    const document={getElementById:i=>els[i]??=el(),createElement:el,head:el(),addEventListener(n,f){(on[n]??=[]).push(f)},querySelector:()=>el(),querySelectorAll:()=>[],hidden:false,body:el(),...doc};
    const localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
    factory(M,D,document,q=>({matches:(coarse&&/coarse/.test(q))||(app&&/display-mode:\s*fullscreen/.test(q))}),()=>{},()=>{},1100,750,1,{},{},localStorage,{now:()=>clk+=1000},
      f=>(timers.push(f),timers.length),()=>{},()=>0,()=>{},f=>{x=f},class{moveTo(){}lineTo(){}closePath(){}arc(){}});
    if(!x)throw Error('没能接入游戏内部（找不到注入点）');
    const G={x,els,store,document,
      // 派发 document 上的事件，返回有没有被拦下
      fire(n,e={}){let stop=false;for(const f of on[n]||[])f({preventDefault(){stop=true},...e});return stop},
      reseed(s){rng=mulberry(s)},
      random:()=>rng(),
      // 画面里的随机（抖屏等）走单独的序列，不影响玩法的随机序列
      render(){const old=rng;if(seed!==undefined)rng=mulberry(1);try{x('draw();hud()')}finally{rng=old}},
      flush(){while(timers.length){const f=timers.shift();if(typeof f==='function')f()}},
      // 点 #acts 里文字匹配的按钮
      click(text){const b=(els.acts?.children||[]).find(b=>String(b.textContent).includes(text));if(!b)throw Error(`找不到按钮「${text}」`);b.onclick({target:b,currentTarget:b,preventDefault(){}});return b},
    };
    return G;
  };
}

// 自动玩家用到的内部对象
const view=G=>G.x(`({get P(){return P},get E(){return E},get EB(){return EB},get HZ(){return HZ},get GEM(){return GEM},get OB(){return OB},get BS(){return BS},get mode(){return mode},get T(){return T},get opts(){return opts},M,begin,step,take,dash,ult,close,menu})`);

// 四种水平。pro：会打会捡会选的高手，零失误，打法在 bot.js；real：同一套打法，但反应慢 0.2 秒、二十次里走错一次，最接近真人高手；
// good：老版高手，只会躲，留着和以前的数比；poor：手生。EVERY 是每走几步（一步 1/40 秒）想一次
const EVERY={pro:5,real:8,good:5,poor:14};
function realMover(Z){let acts=[],wait=null;const z=Object.create(Z,{dash:{value:()=>acts.push('dash')},ult:{value:()=>acts.push('ult')}}),go=BOT.mover(z),rnd=mulberry(Z.P?.kills|0||7);
  return function(){acts=[];let d=go();if(rnd()<.05){const a=rnd()*Math.PI*2;d=[Math.cos(a),Math.sin(a)]}const now=wait||[[0,0],[]];wait=[d,acts];for(const k of now[1])Z[k]();return now[0]}}

// 自动玩家：走位。fear 为真时会去踩年兽战的机关
function mover(Z,skill,fear=false){if(skill==='pro')return BOT.mover(Z);if(skill==='real')return realMover(Z);return function(){const P=Z.P;let x=0,y=0;const rad=skill==='good'?150:95;
  for(const e of Z.E){const dx=P.x-e.x,dy=P.y-e.y,m=Math.hypot(dx,dy)-e.r;if(m<rad+(e.r>40?120:0)){const w=(1/Math.max(6,m))**1.5*400;x+=dx/(m+e.r)*w;y+=dy/(m+e.r)*w}}
  for(const b of Z.EB){const dx=P.x-b.x,dy=P.y-b.y,m=Math.hypot(dx,dy);if(m<90){x+=dx/m*12;y+=dy/m*12}}
  for(const h of Z.HZ){const dx=P.x-h.x,dy=P.y-h.y,m=Math.hypot(dx,dy)||1;if(m<h.r+25){x+=dx/m*25;y+=dy/m*25}}
  let g=null,d=1e9;for(const q of Z.GEM){const m=Math.hypot(q.x-P.x,q.y-P.y)-(q.k==='couplet'?500:q.k!=='coin'?200:0);if(m<d){d=m;g=q}}
  for(const o of Z.OB){const m=Math.hypot(o.x-P.x,o.y-P.y);if(m<500&&!(o.k==='cai'&&m<60)){g=o;break}}
  if(fear&&P.nian){let q=1e9;for(const o of P.nian.g)if(o.st==='ready'){const m=Math.hypot(o.x-P.x,o.y-P.y);if(m<q){q=m;g=o}}const s=P.door&&P.door.seal;if(s&&s.st==='ready'&&Math.hypot(s.x-P.x,s.y-P.y)<q)g=s}
  if(g){const m=Math.hypot(g.x-P.x,g.y-P.y)||1;x+=(g.x-P.x)/m*2.6;y+=(g.y-P.y)/m*2.6}
  const m=Math.hypot(x,y);if(m>30)Z.dash();if(Z.P.ult>=100&&(Z.E.length>60||Z.BS.length))Z.ult();return m<.1?[0,0]:[x/m,y/m]}}

// 自动玩家：处理一次弹出的选择面板
function choose(G,Z,skill){
  if(skill==='pro'||skill==='real')return BOT.choose(G,Z);
  const o=Z.opts,t=G.els.title.textContent;
  // 只放动画、没有选项的面板（饺子硬币）：点它下面的按钮
  // 求签翻到坏签、钱够两倍：花钱换一支
  if(G.els.acts.children[0]?.textContent==='认了'){const b=G.els.acts.children[1],c=b&&+/\d+/.exec(b.textContent)[0];if(skill==='good'&&c&&Z.P.money>=c*2){b.onclick();return}}
  if(!o.length){G.els.acts.children[0].onclick();return}let i=o.findIndex(a=>a.evo);
  if(t==='年货摊'){
    if(skill==='good'){
      for(const n of['豪华年货','磨兵器','请神香']){i=o.findIndex(a=>a.n===n&&a.cost<=Z.P.money&&!a.swap);if(i>=0)break}
    }
    if(i<0)i=o.findIndex(a=>a.cost<=Z.P.money&&!a.swap);if(i<0){Z.close();return}}
  if(t==='豪华年货'){
    if(skill==='good')for(const n of['武器全 +1 级','一件武器 +1 级','请一位神明','护盾 +3 回满血','护盾 +3','多选两次强化','多选1次强化']){i=o.findIndex(a=>a.n===n);if(i>=0)break}
    if(i<0)i=0;Z.take(i);return}
  if(t==='捡到红纸'&&skill==='good'){i=o.findIndex(a=>/→/.test(a.tag));if(i<0||G.random()<.5){const j=o.findIndex(a=>a.tag==='新横批');if(j>=0)i=j}}
  if(i<0)i=o.findIndex(a=>/搭档/.test(a.hint||'')&&a.tag==='新宝物');
  if(i<0&&skill==='good'){let b=-1;o.forEach((a,j)=>{const l=Z.P.wp[a.k]||0;if(l>b&&a.k in Z.P.wp){b=l;i=j}});if(i<0)i=o.findIndex(a=>a.tag==='新武器')}
  if(i<0)i=G.random()*o.length|0;
  Z.take(i);
}

module.exports={loader,view,mover,choose,EVERY};

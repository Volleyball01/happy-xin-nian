// 平衡测试：node tools/sim.js index.html 局数 pro|real|good|poor 难度(0-2) 角色 永久强化等级(0-5) [标记...]
// 角色可写多个，用逗号分隔，轮流使用。下面的标记可任意组合，不分先后：
//   q        只看汇总
//   daily    全部跑每日一局（默认全部是普通局；每日局固定舞狮少年、普通难度、无永久强化）
//   fresh    全新存档，商店武器未解锁（默认已解锁铁花和香炉）
//   seed=数字 固定随机种子：第 r 局用 种子+r（r 从 0 起）。同一版代码同一种子输出完全相同
//            （行尾的耗时 ms 除外），并附状态摘要 hash，可用来对比改动前后玩法是否一致
//   endless  通关后点「接着守岁」接着打，30 分钟后点「继续死斗」，直到倒下（最多 60 分钟）
//   map=地图 water（江南水乡）、town（现代小区）或 changan（长安上元夜），默认老家院子；小区另报物业来了几次、怎么走的
//   zo=生肖  tiger monkey dragon pig sheep 之一，每局都带它（默认不带）
//   fear     自动玩家会去踩年兽战的机关（默认只会躲），行尾另报每场年兽战多少秒、怎么赢的
const {loader,view,mover,choose,EVERY}=require('./harness.js');
const flags=new Set(),pos=[];let seed,zo='',map='';
for(const a of process.argv.slice(2)){
  const m=/^seed=(.*)$/.exec(a);
  if(m){seed=Number(m[1]);if(!m[1]||!Number.isInteger(seed))throw Error('seed 需要整数：'+a)}
  else if(/^zo=/.test(a))zo=a.slice(3);
  else if(/^map=/.test(a))map=a.slice(4);
  else if(['q','daily','fresh','endless','fear'].includes(a))flags.add(a);
  else pos.push(a)}
if(pos.length>7)throw Error('不认识的参数：'+pos.slice(7).join(' '));
const [file,runsArg,skill='good',df=0,chArg='lion',metaArg=0]=pos;
const create=loader(file),runs=+runsArg,chs=chArg.split(','),meta=+metaArg,endless=flags.has('endless');

// FNV-1a
const fnv=(h,s)=>{for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h};
const hex=h=>h.toString(16).padStart(8,'0');

let fights=[];
let ults=0,evos=0;
let wins=0,ts=[],tot={},all=2166136261,dawnRuns=0,retTotal=0;
for(let r=0;r<runs;r++){
  const G=create(seed===undefined?{}:{seed:seed+r}),Z=view(G),M=Z.M,bot=mover(Z,skill,flags.has('fear'));
  M.df=+df;for(const k of['hp','atk','spd','luck','rr','coin'])M.up[k]=meta;M.wp=flags.has('fresh')?{}:{ironI:1,censer:1};M.ch=chs[r%chs.length];if(zo){M.zo=zo;M.best={0:{t:1,k:1,w:0}}}
  for(const p of['main','shop','dex'])Z.menu(p);
  if(seed!==undefined)G.reseed(seed+r); // 加载时生成贴图背景用掉的随机数不影响对局
  Z.begin(flags.has('daily'));if(map)G.x(`mapStart('${map}')`);
  let n=0,mv=[0,0],log=[],nx=60,hx=10,h=2166136261,maxE=0,dawned=false;const t0=Date.now(),titles={};
  const snap=()=>{const P=Z.P;h=fnv(h,[P.x,P.y,P.hp,P.xp,P.lv,P.kills,Z.E.length].join()+';')};
  while(n<(endless?200000:70000)){
    if(Z.mode==='over'){
      if(endless){
        const t=G.els.title.textContent;
        if(t.includes('过年好')&&G.els.acts.children.some(b=>String(b.textContent).includes('接着守岁'))){G.click('接着守岁');continue}
        if(t.includes('天亮了')){dawned=true;G.click('继续死斗');continue}
      }
      break;
    }
    n++;
    if(Z.mode==='pick'){const t=G.els.title.textContent;titles[t]=(titles[t]||0)+1;choose(G,Z,skill);continue}
    if(n%(EVERY[skill]||14)===0){const u=Z.P.ult;mv=bot();if(u>=100&&Z.P.ult<100)ults++}
    Z.step(1/40,mv);maxE=Math.max(maxE,Z.E.length);if(n%1500===0)G.render();
    if(!Number.isFinite(Z.P.x+Z.P.hp+Z.P.xp))throw Error('NaN');
    if(Z.T>hx){hx+=10;snap()}
    if(Z.T>nx){nx+=60;log.push(Z.P.lv+'/'+Math.round(Z.P.hp))}
    if(endless&&Z.T>=3600&&Z.mode!=='over')break}
  const P=Z.P;if(P.won)wins++;evos+=Object.keys(P.evo).length;if(endless){if(dawned)dawnRuns++;retTotal+=P.retK||0}ts.push(Z.T|0);for(const k in P.dmg)tot[k]=(tot[k]||0)+P.dmg[k]/1000|0;
  if(Z.T>=600)fights.push((P.won?P.nianAway?'吓跑':'打败':'倒下')+Math.round((P.won?P.wonAt:Z.T)-600)+'/撕'+(P.nianTorn||0));
  if(map)console.log('地图',r,(Z.T|0)+'s',JSON.stringify({...P.mp,hop:0,物业:P.tw&&P.tw.n,时间:P.tw&&P.tw.when.join(),走法:P.tw&&P.tw.out,警报:P.tw&&P.tw.alarms,火药:Object.keys(P.wp).filter(k=>k==='cracker'||k==='firework').length}));
  snap();h=fnv(h,String(Z.T));all=fnv(all,hex(h));
  if(!flags.has('q'))console.log(P.won?'WIN ':'dead',P.ch,(Z.T|0)+'s lv',P.lv,'k',P.kills,'$'+(P.money|0),'cai',P.cai,'evo',Object.keys(P.evo).length,'syn',Object.keys(P.syn).length,'maxE',maxE,log.join(' '),JSON.stringify(titles),...(seed===undefined?[]:['hash '+hex(h)]),...(endless?['倒下时间 '+(Z.T|0)+'s','天亮了 '+(dawned?'是':'否'),'返场年兽 '+(P.retK||0)]:[]),(Date.now()-t0)+'ms')}
ts.sort((a,b)=>a-b);console.log(process.argv.slice(4).join(' '),'=> wins',wins+'/'+runs,'times',ts.join(','),JSON.stringify(tot),...(seed===undefined?[]:['hash '+hex(all)]),'进化 '+evos,'大招 '+ults,...(flags.has('fear')?['年兽战 '+fights.join(' ')]:[]),...(endless?['天亮了 '+dawnRuns+'/'+runs,'返场年兽 '+retTotal]:[]));

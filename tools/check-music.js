// 检查：背景音乐的谱子和排程（不出声，只数排了哪些音）
module.exports=h=>{const{ok,eq,create}=h;
return[
['背景音乐：每段 32 格、音级在五声里；平时没鼓，打 Boss 有鼓；年味高加笛子；卡顿后不补一堆音',()=>{
  const G=create({seed:1});
  ok(G.x("Object.values(MUS_PARTS).every(p=>[p.mel,p.bass,p.arp].every(l=>l===undefined||(l.length===32&&/^[0-9.]+$/.test(l))))"),'每段 32 格');
  ok(G.x("MUS.order.every(k=>MUS_PARTS[k])"),'轮换的段都有谱');
  const run=(boss,mood,sec)=>G.x(`(()=>{const n={pluck:0,flute:0,drum:0,tick:0,cym:0,gong:0},syn={};for(const k in n)syn[k]=()=>n[k]++;const c=musNew(0);for(let t=0;t<${sec};t+=1/60)musRun(syn,c,t,.25,{boss:${boss},mood:${mood}});return n})()`);
  const a=run(false,0,60),b=run(true,0,60),c=run(false,90,60);
  eq(a.drum,0,'平时没鼓');ok(b.drum>20&&b.cym>10,'Boss 有鼓和镲');ok(a.pluck>40,'有拨弦');ok(c.flute>a.flute&&c.tick>0,'年味高多了笛子和梆子');ok(a.gong>=1,'远处有锣');
  ok(G.x("(()=>{let n=0;const syn={pluck:()=>n++,flute:()=>n++,drum(){},tick(){},cym(){},gong(){}};const c=musNew(0);musRun(syn,c,0,.25,{boss:false,mood:0});n=0;musRun(syn,c,100,.25,{boss:false,mood:0});return n<=3})()"),'隔了很久不补');
  ok(G.x("SV_HERE.includes('mus')&&SV_HERE.includes('sfx')"),'音乐、音效开关跟着设备走');
  G.x("menu('ctl')");ok(G.els.menu.innerHTML.includes('data-snd=\"mus:off\"')&&G.els.menu.innerHTML.includes('data-snd=\"sfx:off\"'),'操作设置里能分开关');
}],
['音乐、音效开关：点了只改设置，不跳回主菜单；对局中暂停时点也不丢这一局',()=>{
  const tap=(G,d)=>G.els.menu.onclick({target:{closest:()=>({disabled:false,dataset:d})}});
  const G=h.start();G.x("menu('ctl')");const t=G.els.title.textContent;
  for(const k of ['mus:off','sfx:off','mus:','sfx:'])tap(G,{snd:k});eq(G.els.title.textContent,t,'还在操作设置');
  const H=h.start();H.x('pause()');const m=H.x('mode');
  for(const k of ['mus:off','sfx:off'])tap(H,{snd:k});eq(H.x('mode'),m,'还在暂停，不回主菜单');ok(H.x('!P.over'),'这一局还在');
}],
]};

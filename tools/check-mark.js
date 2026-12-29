// 检查：看得清、找得到（自己的特效压在下层，摊位和道具头上有箭头）
module.exports=h=>{const{ok,eq,quiet}=h;
return[
['找得到：摊位和地上道具在最上层画箭头，铜钱不画；挤满妖怪和特效时照常画',()=>{
  const G=quiet();G.x("OB.push({k:'market',x:P.x+120,y:P.y,t:0,l:45,p:0},{k:'cai',x:P.x-200,y:P.y,t:0,l:45,p:0});GEM.push({k:'dumpling',x:P.x-60,y:P.y+40,v:1},{k:'coin',x:P.x+40,y:P.y+40,v:1})");
  G.x("for(let i=0;i<40;i++){const e=add('nian',P.x+R(-200,200),P.y+R(-200,200));e.hp=e.mhp=1e9;e.sp=0}FX.push({k:'boom',x:P.x,y:P.y,r:80,t:.1,l:.4,c:'#fff'})");
  G.render();ok(G.x("typeof markTop==='function'&&MARK.spotUp>0"),'画完不出错');
  G.x("let n=0;const f=poly;poly=(...a)=>{n++;return f(...a)};markTop(()=>true);poly=f;globalThis.__n=n");ok(G.x('__n')===4,'摊位和道具各一个箭头（每个两笔），铜钱和采青不画：'+G.x('__n'));
  const n=q=>G.x(`(()=>{let n=0;const f=poly;poly=(...a)=>{n++};OB.length=GEM.length=0;${q};markTop(()=>true);poly=f;return n})()`);
  eq(n("OB.push({k:'papercut',x:0,y:0,gone:1})"),0,'收摊的不标');eq(n("GEM.push({k:'dumpling',x:0,y:0,air:{}})"),0,'还在空中的不标');eq(n("GEM.push({k:'dumpling',x:0,y:0})"),2,'落地了才标');
}],
['看得清：自己的爆炸在妖怪下面；箭头和名字牌在妖怪上面、敌人子弹下面',()=>{
  const G=quiet();G.x("const e=add('nian',P.x+80,P.y);e.hp=e.mhp=1e9;e.sp=0;FX.push({k:'boom',x:P.x+80,y:P.y,r:80,t:.1,l:.4,c:'#abcdef'});EB.push({x:P.x-90,y:P.y,vx:0,vy:0,r:7,t:0,l:9,d:1});OB.push({k:'market',x:P.x-90,y:P.y+90,t:0,l:45,p:0})");
  G.x("globalThis.__o=[];{const m=markTop,c=circ,a=arc,p=put;markTop=v=>{__o.push('mark');m(v)};circ=(...q)=>{if(q[3]==='#e23b1a'&&q[2]===7)__o.push('bullet');if(q.includes('#abcdef'))__o.push('boom');c(...q)};arc=(...q)=>{if(q.includes('#abcdef'))__o.push('boom');a(...q)};put=(...q)=>{if(q[1]===E[0].x)__o.push('foe');p(...q)}}");
  G.render();const o=G.x('__o'),i=k=>o.indexOf(k),j=k=>o.lastIndexOf(k);delete globalThis.__o;
  for(const k of['boom','foe','mark','bullet'])ok(i(k)>=0,'画了 '+k+'：'+o.join());ok(j('boom')<i('foe'),'爆炸在妖怪下面：'+o.join());ok(j('foe')<i('mark'),'牌子在妖怪上面');ok(j('mark')<i('bullet'),'子弹在牌子上面');
}],
]};

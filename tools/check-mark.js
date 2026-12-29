// 检查：看得清、找得到（自己的特效压在下层，摊位和道具头上有箭头）
module.exports=h=>{const{ok,quiet}=h;
return[
['找得到：摊位和地上道具在最上层画箭头，铜钱不画；挤满妖怪和特效时照常画',()=>{
  const G=quiet();G.x("OB.push({k:'market',x:P.x+120,y:P.y,t:0,l:45,p:0},{k:'cai',x:P.x-200,y:P.y,t:0,l:45,p:0});GEM.push({k:'dumpling',x:P.x-60,y:P.y+40,v:1},{k:'coin',x:P.x+40,y:P.y+40,v:1})");
  G.x("for(let i=0;i<40;i++){const e=add('nian',P.x+R(-200,200),P.y+R(-200,200));e.hp=e.mhp=1e9;e.sp=0}FX.push({k:'boom',x:P.x,y:P.y,r:80,t:.1,l:.4,c:'#fff'})");
  G.render();ok(G.x("typeof markTop==='function'&&MARK.spotUp>0"),'画完不出错');
  G.x("let n=0;const f=poly;poly=(...a)=>{n++;return f(...a)};markTop(()=>true);poly=f;globalThis.__n=n");ok(G.x('__n')===4,'摊位和道具各一个箭头（每个两笔），铜钱和采青不画：'+G.x('__n'));
}],
]};

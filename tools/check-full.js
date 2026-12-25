// 全满试玩：按当前版本补满；不在本机时没有入口，也不读那份存档
module.exports=({ok,eq,create})=>[
['全满试玩：图鉴、成就、角色、强化全满，数据读回来不变；线上没有入口，不碰正式存档',()=>{
  const G=create({seed:1,storage:{nian2full:'1',nian2:JSON.stringify({money:7})}});
  eq(G.x('fullOn'),false,'线上不认');eq(G.x('M.money'),7,'读正式存档');eq(G.x('fullEntry().length'),0,'没有入口');
  G.x('fullFill()');eq(G.x('galItems().filter(o=>!o.ok).map(o=>o.id).join()'),'','图鉴全亮');
  ok(G.x('Object.keys(ACH).every(k=>M.ach[k])&&Object.keys(CH).every(k=>M.own[k])&&Object.keys(WP).every(k=>M.wp[k])&&Object.keys(META).every(k=>M.up[k]===5)'),'成就角色武器强化');
  const c=G.x('JSON.stringify(svClean(M))');eq(G.x('JSON.stringify(svClean(JSON.parse(JSON.stringify(M))))'),c,'存得下读得回');
  G.x('menu();begin(false)');for(let i=0;i<120;i++)G.x('if(mode==="pick")take(0);step(1/60,[1,0])');ok(G.x('P.hp>0'),'能开局');
}]];

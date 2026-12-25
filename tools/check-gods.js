// 检查：神明的公共部分
module.exports=h=>{const{ok,eq,create,quiet,steps}=h;return[
['神明总管：每位都能请、不报错、限时的会结束、收场收干净；说明完整，三选一优先给没请过的',()=>{
  const K=create({seed:1}).x('Object.keys(GOD2)');eq(K.length,12,'12 位');
  for(const k of K){const G=quiet();G.x("P.wp={cracker:3};P.labGod=true;P.need=1e12;for(let i=0;i<14;i++)add('nian',P.x+120+i*9,P.y+i*7);bossIn('xi')");G.x(`GOD['${k}'].go()`);
    for(let i=0;i<60*46;i++){if(G.x('mode')==='pick'){G.x('take(0)');continue}G.x('step(1/60,[0.3,0])');if(i%300===9)G.render()}
    eq(G.x(`!!P.gd['${k}']`),false,k+' 该结束了');G.x(`GOD['${k}'].go();P.q=[];P.pend=0;festClear()`);eq(G.x('Object.keys(P.gd).length'),0,k+' 收场');G.render();
    ok(!/undefined|NaN/.test(G.x(`GOD['${k}'].d+GOD['${k}'].dur+GOD['${k}'].n`)),k+' 说明')}
  const G=quiet();G.x("for(const k in GOD)if(k!=='tudi')M.god[k]=1");for(let i=0;i<12;i++){G.x('gods()');ok(G.x("opts.some(o=>o.k==='tudi')"),'没请过的在里面');G.x('close()')}
}],
]};

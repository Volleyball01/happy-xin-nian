// 浏览器普通 script 使用 NianBot；Node 使用 require('./bot')。
// 仅用画面、HUD 和已持有的装备。移动速度从相邻两次可见位置估算。
(function(root, factory) {
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.NianBot=api;
})(globalThis,function(){
'use strict';
const dirs=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
dirs.push([0,0]);
const len=(x,y)=>Math.sqrt(x*x+y*y);
const loot={couplet:9,packet:10,scratch:10,horse:8,gold:6,crowd:5,bomb:4,poison:3,
  cake:3,mirror:3,mist:2,dispel:2,candy:3,wine:2,fu:3};
const stops={market:10,gamble:9,riddle:5,papercut:4,cai:7,phone:11,coin:7,
  account:9,hotpot:4,stove:5,huapao:8};
function mover(Z){
  let last=[0,0],frame=0,oldGoal=null,player;
  const seen=new WeakMap(),coins=new Float64Array(16);
  // 使用与 resize 相同的世界坐标。离线 harness 视口是 1100 × 750。
  return function(){
    const p=Z.P,t=Z.T,w=p.wp,ps=p.ps,pc=p.pc?.show;
    if(p!==player){last=[0,0];oldGoal=null;player=p}
    if(p.winT>0)return [0,0];
    if(pc&&!['array','burn','sweep'].includes(pc.st)){
      if(pc.st!=='cut')return [0,0];
      const a=pc.tt*1.75;return [Math.cos(a),Math.sin(a)];
    }
    const aspect=Math.sqrt((globalThis.innerWidth||1100)/(globalThis.innerHeight||750)),
      X=400*aspect,Y=400/aspect,visible=(x,y)=>Math.abs(x)<X&&Math.abs(y)<Y;
    const hp=p.hp/p.mhp,early=t<180,late=t>=600,size=1+.12*((p.up.big||0)-(p.up.small||0)),
      speed=160*(1+.1*(ps.shoes||0)+.03*(p.up.spd||0))*(p.bf.candy>0?1.4:1),
      reach=84*(1+.3*(ps.bowl||0))*size,area=1+.09*(ps.gourd||0),
      ring=w.lantern?(p.evo.lantern?158:[70,70,82,82,94,100][w.lantern-1])*area:
        w.ironI?121*area:w.gong?96*area:w.censer?80:122;
    let gx=0,gy=0,priority=0,target=null,anchor=null;
    function aim(q,value,band=0){
      const x=q.x-p.x,y=q.y-p.y;
      if(!visible(x,y))return;
      const d=len(x,y)||1,score=value/(1+d/420);
      const rank=score*(q===oldGoal?1.22:1);
      if(rank>priority){priority=rank;target=q;gx=x/d;gy=y/d;anchor=band?[x,y,band]:null}
    }
    const near=[],rings=[];
    let enemies=0,crowd=0,elite=0,boss=null,hx=0,hy=0,hd=1e6,any=0;
    ++frame;
    function track(e,x,y,sp){
      let o=seen.get(e),vx=0,vy=0;
      if(o&&o.i===frame-1&&t>o.t){
        const dt=t-o.t;vx=(e.x-o.x)/dt;vy=(e.y-o.y)/dt;
      }else{
        const m=len(x,y)||1;vx=-sp*x/m;vy=-sp*y/m;
      }
      if(!o){o={};seen.set(e,o)}
      o.i=frame;o.t=t;o.x=e.x;o.y=e.y;o.vx=vx;o.vy=vy;
      return o;
    }
    for(const e of Z.E){
      const x=e.x-p.x,y=e.y-p.y;
      if(!visible(x,y))continue;
      const d=len(x,y)||1,big=e.boss||e.el>2;
      enemies++;if(d<205)crowd++;if(e.el>2&&d<280)elite++;
      if(e.boss)boss=e;
      if(e.flee>0)continue;
      if(d<hd){hd=d;hx=x/d;hy=y/d}
      if(d>315&&!e.boss)continue;
      const o=track(e,x,y,65);
      if(e.st==='aim')rings.push([x,y,Math.cos(e.a),Math.sin(e.a)]);
      if(e.stun>0||p.bf.mist>0)continue;
      let vx=o.vx,vy=o.vy;
      if(!e.boss&&vx*x+vy*y>0&&len(vx,vy)>240){vx*=.3;vy*=.3}
      const r=e.r+13*size+4;
      if(d<r+45)any++;
      near.push([x,y,vx,vy,r,big?2.4:1,big?44:early?19:28]);
    }
    for(const b of Z.EB){
      const x=b.x-p.x,y=b.y-p.y;
      if(b.own||b.iou||!visible(x,y)||x*x+y*y>300*300)continue;
      const o=track(b,x,y,150);
      near.push([x,y,o.vx,o.vy,b.r+13*size+5,1.5,22]);
    }
    for(const h of Z.HZ){
      const x=h.x-p.x,y=h.y-p.y;
      if(h.t>=0&&visible(x,y))near.push([x,y,0,0,h.r+12,1.8,22,h.t/h.l]);
    }
    coins.fill(0);
    for(const q of Z.GEM){
      const x=q.x-p.x,y=q.y-p.y;
      if(!visible(x,y)||q.fly||q.air)continue;
      if(q.k!=='coin'){
        const v=q.k==='dumpling'||q.k==='laba'?(hp<.94?4+10*(1-hp):0):
          q.k==='shield'?(p.sh<5?9:0):loot[q.k]||0;
        if(v)aim(q,v);
        continue;
      }
      if(late)continue;
      const d=len(x,y);
      if(d<=reach)continue;
      // 只区分画出来的三档钱币和钱串。估算前方一小段能扫到的数量。
      const val=(q.str||q.v>=8?2.3:q.v>=2?1.5:1)/(1+(d-reach)/90);
      const step=Math.min(d,speed*.75),cut=(d*d+step*step-reach*reach)/(2*step);
      for(let j=0;j<16;j++){
        const dot=x*dirs[j][0]+y*dirs[j][1];
        coins[j]+=val*(.48*dot/d+(dot>cut?1:0));
      }
    }
    for(const q of Z.OB)if(!q.gone)aim(q,stops[q.k]||3,q.k==='cai'?58:0);
    const event=p.hap?.cur;
    if(event?.k==='kin')for(const q of event.L)if(!q.happy)aim(q,6);
    if(event?.k==='mj')for(const q of event.tiles)if(q.t>=0)aim(q,4+2*(event.hand[q.k]||0));
    if(event?.k==='hbman')aim(event.e,6);
    if(event?.k==='feast'&&!event.done)aim(event,6,104);
    if(event&&stops[event.k]){
      if(event.k==='huapao'&&event.who===p)aim({x:event.gx,y:event.gy},10);
      else aim(event,stops[event.k],event.k==='hotpot'?55:event.k==='stove'?137:0);
    }
    if(p.nian){
      for(const q of p.nian.g)if(q.st==='ready')aim(q,q.k==='gong'?23:20);
      const s=p.door?.seal;if(s?.st==='ready')aim(s,27);
    }
    oldGoal=target;
    const maxCoin=Math.max(0,...coins),hunt=hd<1e5?(hd>ring+32?1.85:hd<ring-28?-.6:0):0;
    let best=-1e8,mv=last,risk=0,urgent=0;
    const immune=p.inv>0||p.bf.gold>0;
    for(let j=0;j<dirs.length;j++){
      const [u,v]=dirs[j],dx=u*speed,dy=v*speed;
      let bad=0,soon=0;
      for(const a of near){
        const rx=a[0],ry=a[1],vx=a[2]-dx,vy=a[3]-dy;
        // 最近交会点，近处加权；地面红圈按画出的蓄力进度估计爆发。
        const h=a[7],tau=h==null?Math.max(.105,Math.min(.52,-(rx*vx+ry*vy)/(vx*vx+vy*vy+1))):Math.max(.1,Math.min(.52,1-h));
        const x=rx+tau*vx,y=ry+tau*vy,c=x*x+y*y,r=a[4],m=a[6]*(hp<.4?1.45:1);
        if(c>(r+m)*(r+m))continue;
        const gap=Math.sqrt(c)-r,hit=gap<0?10-gap*.23:4*(1-gap/m)**2,
          cost=hit*a[5]*(1.18-tau)*(h!=null&&h<.42?.35:1);
        bad+=cost;if(tau<.29&&gap<3)soon+=cost;
      }
      for(const [x,y,c,s] of rings){
        const ax=dx*.46-x,ay=dy*.46-y,f=ax*c+ay*s;
        if(f>0&&f<550)bad+=Math.max(0,95-Math.abs(ax*s-ay*c))*.19;
      }
      let score=.62*(last[0]*u+last[1]*v)+(u*hx+v*hy)*hunt;
      if(hd<ring+55&&hd>ring-35&&early)score+=.65*(u*hy-v*hx);
      if(j<16)score+=coins[j]*Math.min(1.65,3.3/(maxCoin+.01));
      if(anchor){
        const [x,y,r]=anchor,dist=len(x-dx*.34,y-dy*.34);
        score-=(r>100?Math.abs(dist-r):Math.max(0,dist-r))*.13;
        if(r===104)score+=3*(u*gy-v*gx);
      }else score+=Math.min(11,priority*1.23)*(gx*u+gy*v);
      score-=bad*(immune?.14:1);
      if(score>best){best=score;mv=dirs[j];risk=bad;urgent=soon}
    }
    const crisis=urgent>5||risk>19||any>=4;
    if(p.ult>=100&&((boss&&!(boss.flee>0)&&!(boss.stun>0))||
        (crisis&&!immune)||(hp<.35&&crowd>=4)||
        (t<570&&(enemies>=(early?16:32)||crowd>=12||elite>=2)))){
      Z.ult();
    }else if(!immune&&p.chg>0&&!(p.dash>0)){
      // 翻滚沿已经朝向的方向发动。先转身，落点危险时保留下一次机会。
      const align=mv[0]*p.dx+mv[1]*p.dy;
      let clear=true;
      for(const a of near)if(len(a[0]+a[2]*.25-134*p.dx,a[1]+a[3]*.25-134*p.dy)<a[4]+10){clear=false;break}
      // 能滚就往安全的地方滚。和“救急才滚”比，噩梦两批共 48 局赢 32 对 27，差距不大，但更像真人
      if(urgent>3||(clear&&align>.2))Z.dash();
    }
    last=mv;return [mv[0],mv[1]];
  };
}


// 经验曲线陡，先把掉落转成等级，再追进化。六格给核心武器留位置。
const pair={cracker:'clock',lantern:'dump',thunder:'fu',firework:'bowl',gong:'gourd',
  ironI:'lock',scissors:'shoes',censer:'wind',skewer:'rope'};
const weapon={lantern:86,ironI:94,thunder:95,cracker:80,scissors:92,firework:96,skewer:90,gong:74,censer:74};
const passive={dump:83,bowl:102,fu:81,clock:80,gourd:72,lock:65,rope:67,wind:46,shoes:39};
function upgrade(p,k,t,a){
  const w=p.wp,l=w[k]||0,free=6-Object.keys(p.ps).length;
  if(a.evo)return k==='monkey'?126:k==='fuse'?110:120;
  if(k in weapon){
    if(!l){
      const count=Object.keys(w).length;
      return weapon[k]+(!count?0:count===1?8:count===2?2:-3)+(p.ps[pair[k]]?4:0);
    }
    return 76+(weapon[k]-70)*.58+l*2+(l===5?8:0)+
      (l===2&&/触发/.test(a.hint||'')?7:0);
  }
  if(k in passive){
    let v=passive[k],have=p.ps[k],need=0;
    for(const name in w)if(!p.evo[name]&&!p.ps[pair[name]]){
      need++;
      if(pair[name]===k)return Math.max(v,76+w[name]*3+(w[name]===6?21:0));
    }
    if(k==='bowl')v=t<330?104:t<500?81:35;
    if(k==='dump')v+=p.hp<p.mhp*.6?17:0;
    if(!have&&free<=need+(!p.ps.bowl?1:0)+(!p.ps.dump?1:0)&&!['bowl','dump'].includes(k))v-=65;
    return v;
  }
  return ({multi:107,chain:99,leech:t>240?94:76,ram:p.sk.ram?48:71,ramst:52,
    roll2:p.sk.roll2?43:67,rollcd:54,root:55,daze:72,atk:66,hp:p.hp<p.mhp*.6?86:57,
    arm:59,crit:62,luck:60,small:33,big:t<420?71:42,kb:48,spd:40,
    dumpling:p.hp<p.mhp?99:0,packet:10})[k]??55;
}
function paper(p,k,tag,t){
  const tab={u_run:65,u_kill:t<230?76:94,u_coin:54,u_hurt:14,u_time:49,u_roll:39,
    l_coin:t<450?98:62,l_bolt:71,l_fire:63,l_gong:68,l_heal:62,l_snow:46,
    twice:105,easy:64,more:55,five:51,fresh:23};
  const id=k.slice(3),kind=id.startsWith('u_')?'u':id.startsWith('l_')?'l':'b';
  const old=p.cp[kind],v=tab[id];
  if(!old)return v;
  if(tag.includes('→'))return v*.42;
  return v-tab[kind==='b'?old:kind+'_'+old];
}
function god(p,k,t){
  const hurt=1-p.hp/p.mhp,final=t>=590;
  return ({mazu:p.rev?90:105,fulushou:103,yanwang:p.gk?.yanwang>=2?0:85,zuzong:final?74:93,
    caishen:t<270?91:65,guanyin:45+65*hurt,laotian:final?97:75,
    erlang:final?99:79,shengshang:final?95:77,longwang:74+21*hurt,
    laojun:t<210?81:42,mengpo:67,nezha:54,huang:63,wukong:68,
    leigong:69,yuelao:final?82:58,menshen:52,tudi:43})[k]??40;
}

// 只从可见字形、物象联想。陌生题三选一，不从题库取答案。
const clues=[[/四只脚.*不会走/,'桌'],[/黑脸膛/,'西瓜'],[/五个兄弟/,'指'],
  [/八卦阵/,'蛛'],[/圆镜.*镰刀/,'月'],[/流水/,'龙头'],[/粉红衫/,'荷'],
  [/红帐子/,'花生'],[/千条线/,'雨'],[/草木/,'茶'],[/上下/,'卡'],[/十五天/,'胖']];
const watches=new WeakMap();
function watch(G){
  const menu=G.els.menu,els=Array.from(menu.querySelectorAll('.dg-d'));
  if(!els.length)return false;
  if(watches.has(menu)||typeof MutationObserver==='undefined')return true;
  const i=els.findIndex(o=>o.querySelector('i'));
  if(i<0)return true;
  // 只记住亮过硬币的起点，观察可见的两两换位；每次可能跟丢。
  let at=i,prev=els.map((_,i)=>i);
  const obs=new MutationObserver(()=>{
    const now=els.map(o=>Number(o.style.getPropertyValue('--x')));
    const changed=now.filter((v,i)=>v!==prev[i]);
    if(changed.length===2&&changed.includes(at)&&G.random()<.89)at=changed.find(v=>v!==at);
    prev=now;
  });
  obs.observe(menu,{subtree:true,attributes:true,attributeFilter:['style']});
  watches.set(menu,()=>{obs.disconnect();watches.delete(menu);return at});
  return true;
}
function choose(G,Z){
  const title=G.els.title.textContent,o=Z.opts,p=Z.P,t=Z.T,acts=Array.from(G.els.acts.children);
  const btn=re=>acts.find(b=>re.test(b.textContent));
  const act=b=>b.onclick({target:b,currentTarget:b,preventDefault(){}});
  const random=()=>Z.take(Math.floor(G.random()*o.length));
  if(!o.length){
    if(title==='硬币饺子'&&watch(G))return;
    const swap=btn(/^换一支/);
    if(swap&&btn(/^认了/)){
      const price=Number(swap.textContent.match(/\d+/)?.[0]),low=p.hp<.52*p.mhp;
      const severe=['妖风大作','家伙受潮','夕回头了','恶客临门'].includes(title);
      if(severe||(title==='妖怪撒疯'&&(low||p.sh<2||p.money>=2*price))||
          (title==='年货被偷'&&low&&!p.ps.dump))return act(swap);
    }
    if(acts.length)return act(acts[0]);
    return;
  }
  if(title==='猜灯谜'){
    const hint=clues.find(([re])=>re.test(G.els.lead.textContent));
    const i=hint?o.findIndex(a=>a.n.includes(hint[1])):-1;
    return i>=0&&G.random()<.83?Z.take(i):random();
  }
  if(title==='硬币在哪只里？'){
    const follow=watches.get(G.els.menu);return follow?Z.take(follow()):random();
  }
  if(['求签','换一支','亲戚问你话呢','没打完的电话'].includes(title))return random();
  if(title==='灶王爷记账'&&btn(/塞块糖/))return act(btn(/塞块糖/));

  const hp=p.hp/p.mhp,cash=Math.floor(p.money),weapons=Object.keys(p.wp);
  // 留下一签的费用只约束非急需采购；早期留出从杀怪自然补钱的时间。
  const lot=[270,380,550,640].findIndex(x=>t<x);
  const reserve=lot<0?0:Math.max(0,40*(lot+1)-Math.floor(([270,380,550,640][lot]-t)*.75));
  function rate(a){
    const {n,k,tag='',cost=0}=a;
    if(cost>cash)return -Infinity;
    switch(title){
      case '选起手武器':case '升级了':return upgrade(p,k,t,a);
      case '请神明':return god(p,k,t);
      case '年货摊':{
        if(n==='热饺子一盘')return hp<.55?150:hp<.86?69:-1;
        if(n==='门神画')return p.sh>=5?-1:p.sh<2?123:81;
        if(cash-cost<reserve)return -1;
        if(n==='磨兵器')return 88+(p.wp[k]===5?15:0);
        if(n==='签筒')return p.rr<2?90:30;
        if(n==='请神香')return 86;
        if(n==='豪华年货')return 76;
        if(n==='换兵器')return weapons.length===4&&!p.wp.lantern&&weapons.some(x=>weapon[x]<=78&&!p.evo[x])?74:-1;
        return -1;
      }
      case '换兵器':return 120-weapon[k]-(p.evo[k]?150:0);
      case '换成哪一件？':return weapon[k]+(p.ps[pair[k]]?8:0);
      case '豪华年货':
        if(n.includes('护盾'))return hp<.62?160:p.sh<2?82:25;
        if(n.includes('武器'))return /上限/.test(a.d)?99:n.includes('全')?110:65;
        return n.includes('请')?90:79;
      case '孟婆汤':
        if(a.d.includes('靠它进化'))return -1;
        return ['spd','small','ramst','kb','wind','shoes','root'].includes(k)?1:-1;
      case '开红包！':return n===(cash<reserve?'试试手气':'搏一搏')?1:0;
      case '捡到红纸':return paper(p,k,tag,t);
      case '灶王爷的赌局':
        if(n==='断食守岁')return hp>.36||p.ps.dump?88:34;
        if(n==='引妖入院')return hp>.62||p.sh||p.ult>=100?94:-1;
        if(n==='捅马蜂窝')return hp>.52||p.sh?91:-1;
        return -1;
      case '灶王爷记账':
        return /伤害/.test(tag)?91:/生命/.test(tag)?(hp<.65?109:83):/运气|少受/.test(tag)?77:
          /换一批/.test(tag)?69:/铜钱/.test(tag)?58:38;
      default:return 1;
    }
  }
  let index=-1,best=-Infinity;
  for(let i=0;i<o.length;i++){
    const score=rate(o[i]);if(score>best){best=score;index=i}
  }
  if(title==='升级了'&&btn(/^换一批/)&&best<(t<170?79:t<390?68:55))return act(btn(/^换一批/));
  if(best<=0&&acts.length)return act(acts[0]);
  if(index>=0)return Z.take(index);
}
return {mover,choose};
});



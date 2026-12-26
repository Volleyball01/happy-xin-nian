# 观战：python tools/watch.py 难度(0-2) 倍速 [test]，开个窗口看自动高手（bot.js）打一局。存档是临时的，不碰真的
import os,sys,time
from playwright.sync_api import sync_playwright
df,fast=int(sys.argv[1]),int(sys.argv[2]);test=len(sys.argv)>3
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
h=open(R+'index.html',encoding='utf8').read();BJ=open(R+'tools/bot.js',encoding='utf8').read()
bot='''window.__x=c=>eval(c);(()=>{const N={};(function(){const module={exports:N};%s
window.__bot=module.exports}).call(window);const {mover,choose}=window.__bot;
const Z={get P(){return P},get E(){return E},get EB(){return EB},get HZ(){return HZ},get GEM(){return GEM},get OB(){return OB},get BS(){return BS},get mode(){return mode},get T(){return T},get opts(){return opts},dash,ult,close,
 take(i){const b=document.querySelectorAll('#opts .opt')[i];if(b)b.style.outline='4px solid #d22';const id=pid;setTimeout(()=>{if(mode==='pick'&&pid===id)take(i)},650)}};
const G={els:{title:document.getElementById('title'),acts:document.getElementById('acts'),lead:document.getElementById('lead'),menu:document.getElementById('menu')},random:Math.random};
let mv=[0,0],seen=-1,since=0;const bot=mover(Z);
window.__go=()=>{M.df=%d;M.wp={ironI:1,censer:1};M.ch='lion';begin(false);setFast(%d);input=()=>mv;
 const tag=document.createElement('div');tag.textContent='自动玩家（高手）';tag.style.cssText='position:fixed;left:14px;bottom:12px;z-index:99;padding:4px 12px;border-radius:99px;background:#c8232c;color:#ffe9a8;font:700 15px sans-serif;pointer-events:none';document.body.append(tag);
 setInterval(()=>{if(mode==='play'){mv=bot();return}mv=[0,0];
  if(mode==='pick'){if(pid!==seen){seen=pid;since=performance.now()}else if(performance.now()-since>1100){since=performance.now()+2500;choose(G,Z)}}},60)};})();'''%(BJ,df,fast)
i=h.rindex('})();');h=h[:i]+bot+h[i:]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=test,args=['--window-size=1280,860','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(no_viewport=True) if not test else b.new_context(viewport={'width':1280,'height':760})
    g=c.new_page();err=[];g.on('pageerror',lambda e:err.append(str(e)));g.route('http://x.test/**',lambda r:r.fulfill(body=h,content_type='text/html'));g.goto('http://x.test/');g.bring_to_front();g.wait_for_timeout(2500);g.evaluate('__go()')
    t0=time.time();last=''
    while time.time()-t0<(35 if test else 3000):
        try:
            g.wait_for_timeout(1000);s=g.evaluate("__x('[mode,T|0,P.lv,P.hp|0,P.kills,!!P.won,document.getElementById(\"title\").textContent].join()')")
        except Exception: print('窗口关了');break
        last=s
        if s.startswith('over'):
            print('结束',s,flush=True)
            if test:break
            try: g.wait_for_timeout(600000)
            except Exception: pass
            break
    print(last,err)

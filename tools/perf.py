# 测每帧耗时：python tools/perf.py index.html [另一个.html ...] [scene=lab40] [dev=pc|phone] [mood=100 满院灯火] [prof] [shot=目录]
# 要求：pip install playwright，本机装了 Chrome。固定随机数和步长，同一场景新旧版本可以直接比。
import os, sys, json, collections
from playwright.sync_api import sync_playwright

W8 = 'cracker lantern gong thunder scissors firework ironI censer'.split()
SCENES = {
    'min9': (540, 0, 'cracker gong scissors firework'.split()),      # 正常局后期
    'min20': (1200, 1, 'thunder gong scissors firework'.split()),    # 守岁中段
    'lab40': (2429, 1, W8),                                          # 练功房全满级死斗，最极端
}
args = [a for a in sys.argv[1:] if '=' not in a and a != 'prof']
opt = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
scenes = opt['scene'].split(',') if 'scene' in opt else list(SCENES)
devs = opt.get('dev', 'pc,phone').split(',')
DEV = {'pc': dict(viewport={'width': 1600, 'height': 1000}, device_scale_factor=1.25),
       'phone': dict(viewport={'width': 375, 'height': 740}, device_scale_factor=3, has_touch=True, is_mobile=True)}
INIT = '''(()=>{let a=12345;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.__raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0})()'''
SETUP = '''async ([t,won,wp,mood])=>{const x=window.__x;x(`labSetup();labStart()`);
x(`P.wp={};P.evo={};P.ps={};for(const k of ${JSON.stringify(wp)}){P.wp[k]=6;P.evo[k]=1}for(const k in PS)P.ps[k]=5;P.up.crit=8;P.mhp=P.hp=500;P.labGod=true`);
x(`setT(${t});P.won=${!!won};P.wonAt=600;P.th=999;P.fo=999;P.endN=99;`);
if(t>1800)x(`P.dawn=1;P.dm=1;P.dmAt=1800`);
const keep=()=>x(`P.xp=0;P.pend=0;P.q=[];P.hp=P.mhp;P.th=999;P.fo=999;if(!P.wx&&${t}>1800)P.wx={k:'mid',t:20};if(mode!=='play')setMode('play')`);
x(`if(typeof moodAdd==='function'){P.mood=0;P.moodOn=false;moodAdd(${mood})}`);window.__keep=keep;for(let i=0;i<600;i++){keep();x('step(1/60,[0,0])')}x(`if(typeof lightsFest==='function'&&${mood}>=100)lightsFest(60)`)}'''
RUN = '''async n=>{const x=window.__x,f=x('()=>{const a=performance.now();step(1/60,[0,0]);const b=performance.now();draw();const c=performance.now();hud();return[b-a,c-b,performance.now()-c]}');
const R=[],D=[];let last=0;await new Promise(ok=>{let i=0;const go=()=>{const now=performance.now();if(last&&i>20)D.push(now-last);last=now;window.__keep();R.push(f());++i<n?window.__raf(go):ok()};window.__raf(go)});
const s=a=>[...a].sort((p,q)=>p-q),q=(a,k)=>+s(a)[Math.floor((a.length-1)*k)].toFixed(1),c=i=>R.slice(20).map(r=>r[i]);
return{frame50:q(D,.5),frame95:q(D,.95),step:q(c(0),.5),draw:q(c(1),.5),hud:q(c(2),.5),E:x('E.length'),TX:x('TX.length'),FX:x('FX.length'),PT:x('PT.length'),ZN:x('ZN.length'),B:x('B.length')}}'''

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--disable-frame-rate-limit', '--disable-gpu-vsync', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'])
    for dev in devs:
        for sc in scenes:
            for path in args:
                h = open(path, encoding='utf8').read(); k = h.rindex('})();')
                h = h[:k] + ';window.__x=c=>eval(c);\n' + h[k:]
                c = b.new_context(**DEV[dev]); g = c.new_page(); er = []
                g.on('pageerror', lambda e: er.append(str(e)))
                g.add_init_script(INIT)
                g.route('http://localhost/perf', lambda r: r.fulfill(body=h, content_type='text/html; charset=utf-8'))
                g.goto('http://localhost/perf'); g.evaluate(SETUP, list(SCENES[sc]) + [int(opt.get('mood', 0))])
                cdp = c.new_cdp_session(g)
                if dev == 'phone': cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
                if 'prof' in sys.argv: cdp.send('Profiler.enable'); cdp.send('Profiler.start')
                r = g.evaluate(RUN, 200)
                print(f'{dev:5} {sc:6} {os.path.basename(path):14}', json.dumps(r), er[:2] or '', flush=True)
                if 'prof' in sys.argv:
                    pr = cdp.send('Profiler.stop')['profile']; hit = collections.Counter(); n = {x['id']: x for x in pr['nodes']}
                    for s in pr['samples']: hit[n[s]['callFrame']['functionName'] or '(anon)'] += 1
                    print('   ', ', '.join(f'{a} {v*100/len(pr["samples"]):.0f}%' for a, v in hit.most_common(14)))
                if 'shot' in opt: g.screenshot(path=f"{opt['shot']}/{dev}-{sc}-{os.path.basename(path)}.png")
                c.close()
    g = b.new_page(); print('GPU:', g.evaluate("(()=>{const g=document.createElement('canvas').getContext('webgl');const e=g&&g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'无'})()"))
    b.close()

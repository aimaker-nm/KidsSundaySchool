"""build: cues.json + scene.js -> index.html (brand page, captions, one time-driven draw function)."""
import json,html,re,sys,pathlib
def mascot(n):
    s=(pathlib.Path(__file__).resolve().parents[2]/'web/public/brand'/('%s.svg'%n)).read_text()
    s=re.sub(r'<title.*?</title>','',s); s=re.sub(r'^<svg[^>]*>|</svg>\s*$','',s.strip())
    if n in('pip','zuri','theo','nia'): s=re.sub(r'<circle cx="60" cy="72" r="56"[^>]*/>','',s,1)
    return re.sub(r'\s*\n\s*','',s)
def build(p,title):
    d=pathlib.Path(p); c=json.loads((d/'cues.json').read_text()); L,D=c['lines'],c['duration']
    caps=''.join(f'<p class="cap" id="c{i}"><span>{html.escape(l["text"])}</span></p>' for i,l in enumerate(L))
    face=lambda f,k,w:f"@font-face{{font-family:{f};font-weight:{w};src:url(fonts/{k}-latin-{w}-normal.woff2)}}"
    fonts=''.join(face('Fredoka','fredoka',w) for w in(500,600,700))+''.join(face('Nunito','nunito',w) for w in(600,700,800))
    M=json.dumps({n:mascot(n) for n in('pip','zuri','theo','nia','logo-lockup','logo-lockup-white','logo-mark')})
    (d/'index.html').write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{title}</title><style>{fonts}
*{{margin:0;box-sizing:border-box}}body{{width:1920px;height:1080px;overflow:hidden}}#stage{{position:relative;width:1920px;height:1080px;overflow:hidden;background:#FFF8EA;font-family:Nunito}}
#world{{position:absolute;inset:0}}svg text{{font-family:Fredoka;font-weight:600}}svg .n{{font-family:Nunito;font-weight:700}}
#caps{{position:absolute;left:0;right:0;top:962px;height:118px;background:#3E1B72}}.cap{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:600 44px Fredoka;opacity:0}}
</style></head><body><div id="stage" data-composition-id="main" data-start="0" data-duration="{D}" data-width="1920" data-height="1080">
<section id="world" class="clip" data-start="0" data-duration="{D}" data-track-index="0"><svg id="art" viewBox="0 0 1920 1080" width="1920" height="1080"></svg><div id="caps">{caps}</div></section>
<audio id="vo" data-start="0" data-duration="{D}" data-track-index="5" data-volume="1" src="mix.wav"></audio>
<script src="gsap.min.js"></script><script>
const LINES={json.dumps(L)},DUR={D},M={M};
let T=0;const S=(s,l)=>LINES.find(c=>c.scene==s&&c.line==l).start,E=(s,l)=>LINES.find(c=>c.scene==s&&c.line==l).end;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),P=(t,d=.6)=>{{const u=cl((T-t)/d);return u*u*(3-2*u)}},pop=(t,d=.5)=>{{const u=cl((T-t)/d);return u<=0?0:1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2)}},W=(a,b,f=.4)=>P(a,f)*(1-P(b-f,f)),mix=(a,b,u)=>a+(b-a)*u;
const rnd=i=>{{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)}};
const $=i=>document.getElementById(i),A=(i,o)=>{{const e=$(i);for(const k in o)e.setAttribute(k,o[k])}},op=(i,v)=>$(i).setAttribute("opacity",(+v).toFixed(3)),tr=(i,x,y,s=1,r=0)=>$(i).setAttribute("transform",`translate(${{x.toFixed(2)}} ${{y.toFixed(2)}}) rotate(${{r.toFixed(2)}}) scale(${{s.toFixed?s.toFixed(4):s}})`);
{(d/'scene.js').read_text()}
$("art").innerHTML=markup();
const render=t=>{{T=t;draw(t);LINES.forEach((c,i)=>{{const n=i+1<LINES.length?LINES[i+1].start:DUR;$("c"+i).style.opacity=(t>=c.start-.05&&t<Math.min(n-.05,c.end+(HOLD[i]||.4)))?1:0}})}};
const driver={{_t:0,get t(){{return this._t}},set t(v){{this._t=v;render(v)}}}};
const tl=gsap.timeline({{paused:true}});tl.fromTo(driver,{{t:0}},{{t:DUR,duration:DUR,ease:"none"}},0);render(0);
window.__timelines=window.__timelines||{{}};window.__timelines.main=tl;</script></div></body></html>''')
build(sys.argv[1],sys.argv[2])

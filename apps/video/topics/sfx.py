"""narration.wav + soft synthesised wind/waves/splashes -> mix.wav (storm); copy for sower."""
import json,sys,numpy as np,soundfile as sf
p=sys.argv[1]; v,sr=sf.read(p+'/narration.wav'); v=v.astype(float); n=len(v)
if p.endswith('storm'):
    L={(c['scene'],c['line']):c for c in json.load(open(p+'/cues.json'))['lines']}; t=np.arange(n)/sr; g=np.random.default_rng(4)
    def band(lo,hi):
        f=np.fft.rfft(g.standard_normal(n)); q=np.fft.rfftfreq(n,1/sr); f*=np.exp(-(np.maximum(0,lo-q)/(lo*.4))**2-(np.maximum(0,q-hi)/(hi*.4))**2); x=np.fft.irfft(f,n); return x/np.abs(x).max()
    ss=lambda a,d:(lambda u:u*u*(3-2*u))(np.clip((t-a)/d,0,1))
    storm=ss(L[3,1]['start'],2.5)*(1-ss(L[4,3]['end']-.1,1.2))
    x=.05*band(120,500)*(.6+.4*np.sin(2*np.pi*t/5))+storm*(.17*band(250,800)*(.65+.35*np.sin(2*np.pi*t/3.1))+.08*band(1500,5000))
    for a in(L[3,2]['start']-.05,L[3,2]['start']+1.1,L[3,3]['start']+.6): x+=.3*band(500,3500)*np.where(t>=a,np.exp(-(t-a)*4)*np.minimum(1,np.maximum(0,t-a)*30),0)
    x*=np.minimum(1,(n/sr-t)/1.5); v=v+x
if p.endswith('sower_kids'):
    L={(c['scene'],c['line']):c['start'] for c in json.load(open(p+'/cues.json'))['lines']}; t=np.arange(n)/sr
    def blip(a,f0,f1,g=.13,d=.16):
        u=t-a; m=(u>=0)&(u<d*4); f=f0+(f1-f0)*np.minimum(1,u[m]/d); v[m]+=g*np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-u[m]/d*2)*np.minimum(1,u[m]*200)
    for i in range(3):
        blip(L[2,1]+1.9+i*.6,420+i*90,640+i*120); blip(L[4,1]+1.75+i*.12,380,900+i*150); blip(L[6,2]+.15+i*.65,330+i*110,660+i*220,.15,.25); blip(L[3,2]+.55+i*.45,1500,1150,.06,.07)
    blip(L[8,2]+.3,260,1040,.15,.4)
q=p.rstrip('/').split('/')[-1]
if q in('w1k','w2k','w3k'):
    L={(c['scene'],c['line']):c['start'] for c in json.load(open(p+'/cues.json'))['lines']}; EN={(c['scene'],c['line']):c['end'] for c in json.load(open(p+'/cues.json'))['lines']}; t=np.arange(n)/sr
    def blip(a,f0,f1,g=.11,d=.16):
        u=t-a; m=(u>=0)&(u<d*4); f=f0+(f1-f0)*np.minimum(1,u[m]/d); v[m]+=g*np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-u[m]/d*2)*np.minimum(1,u[m]*200)
    def chime(a,notes=(523,659,784),g=.06):
        for k,f in enumerate(notes): blip(a+k*.11,f,f,g,.35)
    if q=='w1k':
        for k in range(3): blip(L[3,2]+.5+k*.52,300+k*70,190+k*50,.13,.1); 
        blip(L[5,1]+.25,330,880,.09,.4); chime(L[5,1]+1.3); chime(L[2,2]+1.2,(659,784,988),.045); chime(L[7,3]+1.2)
    if q=='w2k':
        for k in range(3): blip(L[2,1]+1.85+k*.52,240+k*60,170+k*50,.13,.08); blip(L[5,2]+1.4+k*.56,520,170,.14,.12)
        chime(L[5,1]+.1); chime(L[8,3]+1.2)
        for k in range(4):
            u=t-(L[8,2]+1.45+k*.45); v+=np.where(u>=0,.10*np.random.default_rng(k).standard_normal(n)*np.exp(-np.maximum(u,0)*55),0)
    if q=='w3k':
        g=np.random.default_rng(3); f=np.fft.rfft(g.standard_normal(n)); h=np.fft.rfftfreq(n,1/sr); f*=np.exp(-(np.maximum(0,h-420)/300)**2); x=np.fft.irfft(f,n); x/=np.abs(x).max()
        ss=lambda a,d:np.clip((t-a)/d,0,1); v+=.06*x*ss(L[4,1]-.4,.6)*(1-ss(L[6,1]-.5,.4))
        for k,a in enumerate((.85,1.15,1.45,1.85)): blip(L[5,1]+a,440+k*110,440+k*110,.08,.2)
        chime(L[6,1]+.6); chime(L[7,1]+1.4,(392,494,587),.045); chime(L[8,3]+.8)
sf.write(p+'/mix.wav',v/np.abs(v).max()*.89,sr)

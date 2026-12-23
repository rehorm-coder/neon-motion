# Clean futuristic sounds and a dark, tense music bed. Everything is synthesized, nothing is sampled.
# python engine/sound.py film.json cues.json out.wav [voice.wav]
import numpy as np, wave, json, sys, subprocess
sr=48000; g=json.load(open(sys.argv[1],encoding='utf-8')); W=g['words']; D=g['dur']; Q=sorted(json.load(open(sys.argv[2])),key=lambda q:q['t']); n=int(sr*D); rg=np.random.default_rng(g.get('seed',7))
T=lambda d:np.arange(int(sr*d))/sr; N=lambda m:440*2**((m-69)/12)
def flt(x,f,k,o=2):
    q=np.fft.rfftfreq(len(x),1/sr)+1e-6; X=np.fft.rfft(x); lo=lambda c:1/np.sqrt(1+(q/c)**(2*o)); hi=lambda c:1/np.sqrt(1+(c/q)**(2*o))
    return np.fft.irfft(X*(lo(f) if k=='low' else hi(f) if k=='high' else lo(f[1])*hi(f[0])),len(x))
def fftconvolve(a,b): L=len(a)+len(b); m=1<<(L-1).bit_length(); return np.fft.irfft(np.fft.rfft(a,m)*np.fft.rfft(b,m),m)[:L-1]
def sweep(x,f0,f1,q=.35,steps=48):
    o=np.zeros(len(x)); L=len(x)//steps+1; w=np.hanning(2*L)
    for i in range(-1,steps):
        a=max(0,i*L); b=min(len(x),(i+2)*L)
        if b-a<64: continue
        f=f0*(f1/f0)**(max(0,i+1)/steps); y=flt(x[a:b],[max(30,f*(1-q)),min(sr*.48,f*(1+q))],'band',1); o[a:b]+=y*w[a-i*L:a-i*L+b-a]
    return o
class Bus:
    def __init__(s): s.b=np.zeros((n+sr*5,2)); s.r=np.zeros((n+sr*5,2))
    def add(s,x,t,v=1,p=0,rev=.2):
        i=int(t*sr); 
        if i<0: x=x[-i:]; i=0
        x=x[:len(s.b)-i]; st=np.stack([x*np.sqrt((1-p)/2),x*np.sqrt((1+p)/2)],1)*1.414*v; s.b[i:i+len(x)]+=st; s.r[i:i+len(x)]+=st*rev
def verb(x,d,lo,hi):
    t=T(d); h=np.stack([rg.normal(size=len(t)),rg.normal(size=len(t))],1)*np.exp(-t*5.5/d)[:,None]*np.minimum(1,t*60)[:,None]
    y=np.stack([fftconvolve(x[:,c],flt(flt(h[:,c],hi,'low'),lo,'high'))[:len(x)] for c in(0,1)],1); return y*.022
env=lambda t,a,r:np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)*r)
# ---------- sounds ----------
F=Bus()
def tick(f=3200,d=.05): t=T(d); return np.sin(2*np.pi*f*t)*np.exp(-t*140)+.35*flt(rg.normal(size=len(t)),6500,'high')*np.exp(-t*420)
def glass(m,d=.9,b=2.76): t=T(d); f=N(m); return (np.sin(2*np.pi*f*t+1.6*np.exp(-t*16)*np.sin(2*np.pi*f*b*t))*np.exp(-t*6)+.3*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*22))*np.minimum(1,t*900)
def air(d,f0,f1,pk=.6): t=T(d); e=np.where(t<d*pk,(t/(d*pk))**2.2,np.exp(-(t-d*pk)*9/(d*(1-pk)+.05))); return sweep(rg.normal(size=len(t)),f0,f1)*e*1.6
def servo(d,m0,m1): t=T(d); k=t/d; f=N(m0+(m1-m0)*k**1.5); ph=2*np.pi*np.cumsum(f)/sr; return (np.sin(ph)+.3*np.sin(2*ph+np.sin(ph*.5)))*np.sin(np.pi*k)**.6*.4
def thump(f=52,d=.45): t=T(d); return np.tanh(1.5*np.sin(2*np.pi*(f*t+1.4*(1-np.exp(-t*45)))))*np.exp(-t*9)*np.minimum(1,t*800)
def snap(m=74): x=glass(m,.3)*.5; c=tick(2200,.04); x[:len(c)]+=c; b=thump(95,.12)*.5; x[:len(b)]+=b; return x
def data(k,sp,ms):
    o=np.zeros(int(sr*(k*sp+.3)))
    for i in range(k): t=T(.045); x=np.sin(2*np.pi*N(ms[rg.integers(len(ms))])*t)*np.exp(-t*85); a=int(i*sp*sr); o[a:a+len(x)]+=x*(.5+.5*rg.random())
    return o
def hum(d,m): t=T(d); return sum(np.tanh(2.2*np.sin(2*np.pi*N(m)*k*t*(1+.0012*k)))/k for k in(1,2,3))*np.minimum(1,t*30)*np.minimum(1,(d-t)*7)*.3
def pan(x,t,v,p0,p1,rev=.25):
    k=np.linspace(p0,p1,len(x)); i=int(t*sr); i0=max(0,-i); x=x[i0:]; k=k[i0:]; i=max(0,i); st=np.stack([x*np.sqrt((1-k)/2),x*np.sqrt((1+k)/2)],1)*1.414*v; F.b[i:i+len(x)]+=st; F.r[i:i+len(x)]+=st*rev
NT=[0]
def trans(T,kind):
    n=NT[0]; NT[0]+=1; sd=-1 if n%2 else 1
    if kind=='push': pan(air(.46,500,6500,.5),T-.24,.62,.9*sd,-.9*sd); pan(servo(.4,57,45),T-.2,.22,.6*sd,-.6*sd)
    if kind=='zoom': pan(air(.5,260,7500,.72),T-.34,.6,-.2,.2); F.add(servo(.46,45,74),T-.3,.24,0,.4); F.add(thump(50,.35),T+.03,.5,0,.1)
    if kind=='portal': F.add(glass([74,81,77][n%3],1.0),T-.16,.3,.2*sd,.8); pan(air(.42,900,8000,.55),T-.2,.42,-.5*sd,.5*sd); F.add(servo(.36,62,81),T-.16,.16,0,.5)
    if kind=='flip':
        for i in range(16): F.add(tick(1500+i*170),T-.24+i*.032,.36,-.8+i*.1,.2)
        pan(air(.55,700,5000,.5),T-.26,.35,-.8,.8)
    if kind=='shrink': pan(air(.5,7000,350,.4),T-.2,.6,.3,-.3); F.add(servo(.5,76,45),T-.2,.24,0,.5)
    for i in range(6): u=rnd2(n*31+i); w=T-.2+rnd2(n*7+i)*.34; pan(air(.16+.08*u,1800+1500*u,3800+3000*u,.5),w,.16+.1*u,(u*2-1),(1-2*u),.15)
def rnd2(i): x=np.sin(i*127.1+3.3)*43758.5453; return x-np.floor(x)
for q in Q:
    t,k=q['t'],q['kind']
    if k in('push','zoom','portal','flip','shrink'): trans(t,k)
    if k=='hit': F.add(air(.55,5000,260,.92),t-.52,.4,-.4,.2); F.add(thump(44,.9),t,.9,0,.15); F.add(glass(62,1.6,1.41),t,.45,-.3,.7); F.add(glass(69,1.4),t+.07,.28,.3,.8)
    if k=='click': F.add(thump(64,.35),t,.7); F.add(snap(74),t,.7,.1,.4); F.add(glass(81,1.1),t+.06,.34,.3,.8)
    if k=='fly':
        for i in range(4): u=rnd2(int(t*100)+i); pan(air(.2,1600+1500*u,5200+2500*u,.55),t-.2+i*.07,.17,u*2-1,1-2*u,.2)
F.add(servo(.9,50,62),0,.2,-.2,.6)
# ---------- music: 104 bpm, D minor, low drone, pulse, slowly opening strings ----------
M=Bus(); b=60/104
def drone(d,m): 
    t=T(d); x=sum(np.sin(2*np.pi*N(m)*k*t*(1+o))/k**1.5 for k in range(1,9) for o in(-.0018,.0021)); return x*(.8+.2*np.sin(2*np.pi*.13*t))*np.minimum(1,t/1.2)*np.minimum(1,(d-t)/1.2)*.16
def strings(ms,d,c0,c1):
    t=T(d); x=np.zeros(len(t))
    for m in ms:
        for o in(-.004,-.0015,.0017,.0042): p=(t*N(m)*(1+o)+rg.random())%1; x+=2*p-1
    lo=flt(x,c0,'low'); hi=flt(x,c1,'low'); k=np.linspace(0,1,len(t))**1.6; return (lo*(1-k)+hi*k)*np.minimum(1,t/(d*.45))*np.minimum(1,(d-t)/.5)*.035*(.82+.18*np.sin(2*np.pi*b**-1*2*t))
def puls(m,d=.19,c=700): t=T(d); x=2*((t*N(m))%1)-1+(2*((t*N(m)*1.005)%1)-1); return flt(x,c,'low')*np.exp(-t*13)*np.minimum(1,t*500)*.5
def heart(): return thump(41,.5)
def tk(): t=T(.03); return flt(rg.normal(size=len(t)),[5200,9500],'band')*np.exp(-t*190)
M.add(drone(D+1,26),0,.75,0,.1); M.add(drone(D+1,38),0,.3,0,.2)
SEQ=[(38,[62,65,69]),(38,[62,65,70]),(34,[62,65,70]),(33,[61,64,69])]
bar=0; t0=next((q['t'] for q in Q if q['kind']=='hit'),.8)
while t0<D-.4:
    r,ch=SEQ[bar%4]; lvl=min(1,.55+bar*.05); M.add(strings(ch,min(4*b+.5,D-t0+1),380,900+130*min(bar,9)),t0,.8,0,.7)
    for k in range(16):
        t=t0+k*b/4
        if t>D-1.2: continue
        a=(1,.35,.55,.35)[k%4]; M.add(puls(r+(12 if k in(6,14) else 0),c=380+90*min(bar,10)+260*(k%4==0)),t,.42*a*lvl,(-.25,.25)[k%2],.12)
        if k%2==0 and bar: M.add(tk(),t,.16 if k%4 else .09,(.5,-.5)[(k//2)%2],.25)
    for k,v in((0,.7),(1.5,.38),(8,.6)):
        if t0+k*b/2<D-1.3: M.add(heart(),t0+k*b/2,v*lvl,0,.05)
    bar+=1; t0+=4*b
def mix(B,d,lo,hi,p): x=(B.b+verb(B.r,d,lo,hi))[:n]; f=np.minimum(1,(D-np.arange(n)/sr)/.7)[:,None]; x=x*f; return x/np.abs(x).max()*p
def save(x,p): w=wave.open(p,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close()
fx=mix(F,1.9,350,9000,.85); mu=mix(M,2.8,220,6000,.85)
if len(sys.argv)>4: # any audio file; music and effects step back while the voice speaks
    v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[4],'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)[:n]; v=np.pad(v,(0,n-len(v))); v*=.8/max(1e-6,np.abs(v).max())
    L=2400; e=np.sqrt(np.convolve(v**2,np.ones(L)/L,'same')); duck=np.clip(e/.06,0,1)[:,None]; o=v[:,None]*1.1+mu*.5*(1-.45*duck)+fx*.6*(1-.4*duck)
else: o=mu*.6+fx*.75
save(o/np.abs(o).max()*.9,sys.argv[3])

import json, numpy as np, soundfile as sf, subprocess
from scipy.signal import fftconvolve, butter, sosfilt
T=json.load(open('timeline.json')); SR=44100; N=T['duration']*SR; rng=np.random.default_rng(7)
t=np.arange(N)/SR
sm=lambda x:x*x*(3-2*x)
def ramp(a,b): return sm(np.clip((t-a)/(b-a),0,1))
def noise_ir(sec,decay,lo,hi,seed):
    r=np.random.default_rng(seed); n=int(sec*SR); k=np.arange(n)/SR
    x=r.standard_normal(n)*np.exp(-k/decay)*np.minimum(1,k/.03)
    x=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x); return x/np.sqrt((x**2).sum())
# ---------- voice ----------
v,sr=sf.read('/mnt/user-data/uploads/a8bc26bc-Albamen-Moon-Meditation.WAV'); v=v.mean(1)
vo=np.zeros(N)
for c in T['voice']:
    a,b=[int(q*SR) for q in c['src']]; s=v[a:b].copy(); f=int(.02*SR); g=int(.08*SR)
    s[:f]*=np.linspace(0,1,f); s[-g:]*=np.linspace(1,0,g); i=int(c['at']*SR); s=s[:N-i]; vo[i:i+len(s)]+=s
vo=sosfilt(butter(2,55,'high',fs=SR,output='sos'),vo)
wet=fftconvolve(vo,noise_ir(2.6,.55,250,5200,3))[:N]
vo=vo+.16*wet; vo*=.82/np.abs(vo).max(); sf.write('snd/voice.wav',vo.astype(np.float32),SR)
env=np.abs(vo); env=sosfilt(butter(1,2.2,'low',fs=SR,output='sos'),env); duck=1-.34*np.clip(env/.10,0,1)
# ---------- music ----------
mid=lambda m:440*2**((m-69)/12)
L=np.zeros(N);R=np.zeros(N)
ch=[(0,[38,50,57,64,66,69]),(16,[35,47,54,62,66,69]),(30,[31,43,55,62,66,71]),(44,[33,45,57,62,64,69]),
    (57,[38,50,57,64,66,74]),(70,[31,43,55,59,66,69]),(83,[35,47,54,62,64,69]),(94,[31,43,55,62,66,74]),(104,[33,45,57,64,69,73]),(111,[38,50,57,62,66,69,74,78])]
for k,(st,notes) in enumerate(ch):
    en=ch[k+1][0] if k+1<len(ch) else 126
    a,b=max(0,st-2.5),min(120,en+4.5); i0,i1=int(a*SR),int(b*SR); q=t[i0:i1]
    e=sm(np.clip((q-a)/5.5,0,1))*sm(np.clip((b-q)/6.0,0,1)) if en<126 else sm(np.clip((q-a)/5.5,0,1))
    for j,m in enumerate(notes):
        f=mid(m); amp=.8*min(1.0,(f/98)**.5)*(f/220)**-.12
        for side,buf in ((-1,L),(1,R)):
            x=np.zeros(len(q))
            for d in (-1,0,1):
                det=2**((d*4.5+side*1.6)/1200); ph=rng.uniform(0,6.28)
                w=2*np.pi*f*det; vib=.0016*np.sin(2*np.pi*(.11+.03*j)*q+ph)*w/(2*np.pi*.12)
                bright=.38+.3*np.sin(2*np.pi*q/19+j)
                x+=np.sin(w*q+ph+vib*.02)+bright*.42*np.sin(2*w*q+ph*2)+bright*.2*np.sin(3*w*q+ph*3)+bright*.09*np.sin(5*w*q)
            buf[i0:i1]+=x*e*amp*(.8+.2*np.sin(2*np.pi*q/(9+j)+side))*.045
def add(buf,i,x,g):
    n=min(len(x),N-i)
    if n>0: buf[i:i+n]+=x[:n]*g
def bowl(f,dur=11,dec=4.2):
    k=np.arange(int(dur*SR))/SR; x=np.zeros(len(k))
    for r,a,d in ((1,1,1),(1.0035,.8,1),(2.71,.5,.55),(2.722,.35,.55),(5.18,.2,.28),(8.25,.08,.14)): x+=a*np.sin(2*np.pi*f*r*k)*np.exp(-k/(dec*d))
    return x*np.minimum(1,k/.012)
def bell(f):
    k=np.arange(int(5*SR))/SR; return (np.sin(2*np.pi*f*k)*np.exp(-k/1.5)+.35*np.sin(2*np.pi*f*2.756*k)*np.exp(-k/.5)+.12*np.sin(2*np.pi*f*5.4*k)*np.exp(-k/.18))*np.minimum(1,k/.004)
SL=np.zeros(N);SR_=np.zeros(N)
bn=[146.83,123.47,146.83,164.81,146.83,185.0,123.47,196.0,146.83]
for (a,b,c,d),f in zip(T['breaths'],bn):
    add(SL,int(a*SR),bowl(f),.085); add(SR_,int((a+.012)*SR),bowl(f*1.0011),.085)
    add(SL,int(c*SR),bowl(f*1.5,8,2.6),.030); add(SR_,int((c+.02)*SR),bowl(f*1.5,8,2.6),.034)
add(SL,int(.6*SR),bowl(110,14,5),.10); add(SR_,int(.6*SR),bowl(110.2,14,5),.10)
sc=[74,76,78,81,83,86,88,90,93]; tt=2.5
while tt<117:
    p=rng.uniform(.2,.8); f=mid(sc[rng.integers(len(sc))]); g=.013+.012*(tt>80)
    add(SL,int(tt*SR),bell(f),g*(1-p)*2); add(SR_,int(tt*SR),bell(f),g*p*2); tt+=rng.uniform(1.7,4.6)
for i,m in enumerate([74,78,81,86,90,93,98]): # stars join the emblem
    x=bell(mid(m)); add(SL,int((108.6+i*.42)*SR),x,.03); add(SR_,int((108.6+i*.42+.05)*SR),x,.03)
# breath air: guides breathing with closed eyes
nz=rng.standard_normal(N); 
lo=sosfilt(butter(2,[260,900],'band',fs=SR,output='sos'),nz); hi=sosfilt(butter(2,[900,3200],'band',fs=SR,output='sos'),nz)
ei=np.zeros(N);eo=np.zeros(N)
for a,b,c,d in T['breaths']:
    x=np.clip((t-a)/(b-a),0,1); ei+=np.where((t>a)&(t<b),np.sin(np.pi*x**1.5)**1.5,0)
    y=np.clip((t-c)/(d-c),0,1); eo+=np.where((t>c)&(t<d),np.sin(np.pi*y**.6)**1.5,0)
air=.034*hi*ei+.05*lo*eo
swell=ramp(80,98)*(1-ramp(114,120))
sub=np.sin(2*np.pi*36.7*t)*.035*(.5+.5*np.sin(2*np.pi*t/14))*ramp(1,8)+np.sin(2*np.pi*73.4*t)*.05*swell
irL,irR=noise_ir(6.5,1.7,160,6000,11),noise_ir(6.5,1.7,160,6000,12)
outs=[]
for d,s,ir,pan in ((L,SL,irL,1),(R,SR_,irR,-1)):
    d=sosfilt(butter(2,3400,'low',fs=SR,output='sos'),d)
    src=d*.8+s; w=fftconvolve(src+air*.5,ir)[:N]
    outs.append((d*.75+s*.7+.75*w+air*(1+.0*pan)+sub)*(1+.35*swell))
M=np.stack(outs,1); M*=ramp(0,5)[:,None]*(1-ramp(114.5,119.8))[:,None]*duck[:,None]
M=np.tanh(M*1.15); M*=.5/np.abs(M).max(); print('music rms dB',20*np.log10(np.sqrt((M**2).mean())),'voice rms on',20*np.log10(np.sqrt((vo[env>.03]**2).mean())))
sf.write('snd/music.wav',M.astype(np.float32),SR)
mix=M*1.0+vo[:,None]*.9; sf.write('snd/mix.wav',np.clip(mix,-1,1).astype(np.float32),SR)
A='/home/claude/website_10.0/games/moon-meditation/assets/'
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','snd/voice.wav','-ac','1','-b:a','96k',A+'voice-tr.mp3'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','snd/music.wav','-b:a','144k',A+'music.mp3'],check=True)

import numpy as np, cv2, json, struct
from PIL import Image
A='/home/claude/website_10.0/games/moon-meditation/assets/'
def save(rgb,name,q): Image.fromarray(rgb).save(A+name,quality=q,subsampling=0 if q>88 else 2,optimize=True,progressive=True); 
# ground: mid-grey regolith with local contrast
g=np.fromfile('bake/ground.rgb',np.uint8).reshape(2048,4096,3).astype(np.float32)/255
lin=g**2.2; blur=cv2.GaussianBlur(np.pad(lin,((0,0),(64,64),(0,0)),'wrap'),(0,0),7)[:,64:-64]
lin=np.clip(lin+(lin-blur)*.55,0,None); lin=(lin**1.16)*.40
save((np.clip(lin,0,1)**(1/2.2)*255+.5).astype(np.uint8),'ground.jpg',86)
s=np.fromfile('bake/sky.rgb',np.uint8).reshape(2048,4096,3).astype(np.float32)/255
l=s**2.2; Y=l@np.array([.25,.6,.15],np.float32); k=np.clip(Y/.16,0,None); gain=np.clip(k**.62,0,1.5)[...,None]*.62
l=l*gain; m=l.mean(-1,keepdims=True); l=np.clip(m+(l-m)*1.75,0,None); l+=np.array([.0010,.0014,.0034],np.float32)
o=np.clip(l,0,1)**(1/2.2)*255+np.random.default_rng(1).uniform(-.9,.9,l.shape[:2]+(1,)); save(np.clip(o+.5,0,255).astype(np.uint8),'sky.jpg',89)
# earth
rs=lambda p:cv2.cvtColor(cv2.resize(cv2.imread(p),(2048,1024),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)
d=rs('dl/earth_day_4096.jpg'); n=rs('dl/earth_night_4096.jpg'); b=rs('dl/earth_bump_roughness_clouds_4096.jpg'); print(cv2.imread('dl/earth_day_4096.jpg').shape)
save(d,'earth.jpg',90); save(np.dstack([n.max(-1),255-b[...,1],b[...,2]]),'earth-aux.jpg',88)
# stars: real catalogue (HIP, mag < 6) placed along our Milky Way
st=json.load(open([x for x in __import__('glob').glob('dl/d3-celestial-*/package/data/stars.6.json')][0]))['features']
gn=np.array([-.66,.46,.30]); gn/=np.linalg.norm(gn); c0=np.array([-.36,.30,-.85]); gc=c0-gn*(c0@gn); gc/=np.linalg.norm(gc); gt=np.cross(gn,gc)
E2G=np.array([[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.4448296300,.7469822445],[-.8676661490,-.1980763734,.4559837762]])
rows=[]
for f in st:
    lo,la=np.radians(f['geometry']['coordinates']); e=np.array([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)]); q=E2G@e
    w=q[0]*gc+q[1]*gt+q[2]*gn; bv=f['properties'].get('bv'); 
    try: bv=float(bv)
    except: bv=.4
    if w[1]>-.12: rows.append([*w,float(f['properties']['mag']),bv])
r=np.random.default_rng(3)  # faint field stars, denser toward the galactic plane
while len(rows)<7200:
    v=r.normal(size=3); v/=np.linalg.norm(v)
    if v[1]<-.1: continue
    b_=v@gn
    if r.random()<.22+.78*np.exp(-(b_/.2)**2): rows.append([*v,6.0+1.1*r.random(),r.uniform(-.1,1.3)])
np.array(rows,np.float32).tofile(A+'stars.bin'); print('stars',len(rows),sorted(x[3] for x in rows)[:5])
# regolith close-up detail, tileable
R=512; rr=np.random.default_rng(5); acc=np.zeros((R,R)); 
for sc,am in ((1.1,.55),(2.4,.8),(6,.8),(15,.6)):
    n_=rr.normal(size=(R,R)); f=np.fft.fft2(n_); fy=np.fft.fftfreq(R)[:,None]; fx=np.fft.fftfreq(R)[None]; n_=np.real(np.fft.ifft2(f*np.exp(-2*(np.pi*sc)**2*(fx*fx+fy*fy)))); acc+=am*n_/n_.std()
H=acc.copy(); yy,xx=np.mgrid[0:R,0:R]
for _ in range(420):
    x,y,ra=rr.uniform(0,R),rr.uniform(0,R),rr.uniform(1.6,3.0)*(1+2.4*rr.random()**5); dx=(xx-x+R/2)%R-R/2; dy=(yy-y+R/2)%R-R/2; q=np.hypot(dx,dy)/ra; H+=np.clip(1-q*q,0,None)**.5*ra*.9 if rr.random()<.62 else -np.clip(1-q*q,0,None)*ra*.8
gx=np.roll(H,-1,1)-np.roll(H,1,1); gy=np.roll(H,-1,0)-np.roll(H,1,0); L=.5-(gx*.9+gy*.3*-1)*.085; Image.fromarray((np.clip(L,0,1)*255).astype(np.uint8)).save(A+'grain.jpg',quality=88)
import shutil; shutil.copy('bake/ground.f32',A+'ground.bin'); shutil.copy('bake/rocks.json',A+'rocks.json')

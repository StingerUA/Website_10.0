# Albamen relief: image + depth -> mesh. Units: metres, figure origin = ground point under him.
import numpy as np, cv2, json, struct
A='/home/claude/website_10.0/games/moon-meditation/assets/'
cut=cv2.imread('alb/cut.png',-1); H,W=cut.shape[:2]; al=cut[...,3].astype(np.float32)/255
d=cv2.resize(np.load('alb/depth.npy').astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
sol=cv2.erode((al>.6).astype(np.uint8),np.ones((13,13)))
f=d*sol; w=sol.astype(np.float32); acc=f.copy(); aw=w.copy()
for s in (4,8,16,32,64,128):
    bf=cv2.GaussianBlur(f,(0,0),s); bw=cv2.GaussianBlur(w,(0,0),s); m=(aw<=0)&(bw>.01); acc[m]=bf[m]/bw[m]; aw[m]=1
d=np.where(sol>0,d,acc); d=cv2.GaussianBlur(d,(0,0),2.0)
dmin,dmax=np.percentile(d[sol>0],[.2,99.9]); d=np.clip(d,dmin,dmax)
# disparity -> metric distance from the picture's camera
Zn,Zf=2.62,3.62; inv=(1/Zf)+(d-dmin)/(dmax-dmin)*(1/Zn-1/Zf); Z=1/inv
ys,xs=np.where(al>.5); y0,y1=ys.min(),ys.max(); print('figure px',xs.min(),xs.max(),y0,y1)
Zc=np.median(Z[sol>0]); FH=1.52                       # figure height in metres
F=(y1-y0)*Zc/FH                                        # focal length in texture pixels
cy=920.; cx=1165.                                      # horizon row of the picture, body axis
g=6; gx=np.arange(0,W,g); gy=np.arange(0,H,g); X,Y=np.meshgrid(gx,gy)
z=Z[Y,X]; px=(X-cx)/F*z; py=-(Y-cy)/F*z; pz=-(z-Zc)
base=py[(al[Y,X]>.5)].min(); py-=base; print('eye above base',-base,'Zc',Zc)
dil=cv2.dilate((al>.02).astype(np.uint8),np.ones((9,9)))[Y,X]
P=np.stack([px,py,pz],-1)
du=np.gradient(P,axis=1); dv=np.gradient(P,axis=0); n=np.cross(dv,du); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
n[n[...,2]<0]*=-1
n=cv2.GaussianBlur(n.astype(np.float32),(0,0),1.3); n/=np.linalg.norm(n,axis=-1,keepdims=True)
G=lambda x,y,sx,sy:np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2)
hsv=cv2.cvtColor(cut[...,:3],cv2.COLOR_BGR2HSV); red=(((hsv[...,0]<8)|(hsv[...,0]>172))&(hsv[...,1]>120)).astype(np.float32)
red=cv2.GaussianBlur(cv2.morphologyEx(red,cv2.MORPH_OPEN,np.ones((21,21))),(0,0),14)[Y,X]
breath=np.clip(1.0*G(1190,740,330,230)+.45*G(1190,1080,260,180),0,1)          # chest, belly
up=np.clip(G(1160,560,460,170)*.9+ (1/(1+np.exp((Y-520)/45.)))*1.0,0,1)       # shoulders and head rise
cape=np.clip(red*np.clip((760-X)/420.,0,1)**1.2*np.clip((Y-600)/500.,0,1),0,1)   # tail of the cape
hands=np.clip(G(905,1180,170,140)+G(1840,1150,170,140),0,1)
idx=-np.ones(X.shape,int); idx[dil>0]=np.arange((dil>0).sum()); V=int((dil>0).sum())
q=(dil[:-1,:-1]&dil[1:,:-1]&dil[:-1,1:]&dil[1:,1:])>0
a,b,c,e=idx[:-1,:-1][q],idx[1:,:-1][q],idx[:-1,1:][q],idx[1:,1:][q]
I=np.concatenate([np.stack([a,b,c],1),np.stack([c,b,e],1)]).astype(np.uint32)
s=dil>0
pos=P[s].astype(np.float32); nor=(n[s]*127).round().astype(np.int8); uv=np.stack([(X[s]+.5)/W,1-(Y[s]+.5)/H],1).astype(np.float32)
wt=(np.stack([breath[s],up[s],cape[s],hands[s]],1)*255).round().astype(np.uint8)
print('verts',V,'tris',len(I),'bbox',pos.min(0),pos.max(0))
np.savez('alb/mesh.npz',pos=pos,uv=uv,I=I)
with open(A+'albamen.bin','wb') as fo:
    fo.write(struct.pack('<4sIII',b'ALB1',V,len(I)*3,0)); fo.write(pos.tobytes()); fo.write(uv.tobytes())
    fo.write(np.concatenate([nor,np.zeros((V,1),np.int8)],1).tobytes()); fo.write(wt.tobytes()); fo.write(I.astype(np.uint32).tobytes())
from PIL import Image
rgba=cv2.cvtColor(cut,cv2.COLOR_BGRA2RGBA); Image.fromarray(rgba).resize((2048,1792),Image.LANCZOS).save(A+'albamen.webp',quality=90,alpha_quality=95,exact=True,method=6)
# real cast shadow: project the relief along the sun direction onto the ground (sun matches sky.js)
S=np.array([.75,.5,.25]); S/=np.linalg.norm(S); ext=(-3.2,1.6,-1.6,1.6); R=1024
qx=pos[:,0]-S[0]/S[1]*pos[:,1]; qz=pos[:,2]-S[2]/S[1]*pos[:,1]
u=((qx-ext[0])/(ext[1]-ext[0])*R); v=((qz-ext[2])/(ext[3]-ext[2])*R*.6667)
sh=np.zeros((int(R*.6667),R),np.uint8); vis=al[Y,X][s]>.5; tri=I[vis[I].all(1)]
for t in np.stack([u,v],1)[tri]: cv2.fillConvexPoly(sh,np.round(t*16).astype(np.int32),255,cv2.LINE_AA,4)
sh=cv2.morphologyEx(sh,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); soft=cv2.GaussianBlur(sh,(0,0),5); wide=cv2.GaussianBlur(sh,(0,0),26)
mx=np.linspace(0,1,R)[None]; k=np.clip((.62-mx)*2.2,0,1); sh=(soft*(1-k)+wide*k)
# body contact occlusion
yy,xx=np.mgrid[0:sh.shape[0],0:R]; wx=ext[0]+xx/R*(ext[1]-ext[0]); wz=ext[2]+yy/sh.shape[0]*(ext[3]-ext[2])
ao=np.exp(-((wx+.05)/.75)**2-((wz-.05)/.55)**2)*150
Image.fromarray(np.dstack([ao.astype(np.uint8),sh.astype(np.uint8),np.zeros_like(ao,np.uint8)])).save(A+'shadow.png',optimize=False)
json.dump({'eye':float(-base),'zc':float(Zc),'ext':ext},open('alb/meta.json','w')); print(json.load(open('alb/meta.json')))

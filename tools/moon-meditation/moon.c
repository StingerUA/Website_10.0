// Bakes the lunar ground: height mesh, lit polar-log texture, rocks; and the Milky Way sky.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#include <pthread.h>
#define PI 3.14159265f
typedef struct{float x,y,z;}V;
static inline float hsh(int x,int y,int s){uint32_t h=x*374761393u+y*668265263u+s*2147483647u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.f;}
static inline float sm(float t){return t*t*t*(t*(t*6-15)+10);}
static float vn(float x,float y,int s){int ix=floorf(x),iy=floorf(y);float fx=sm(x-ix),fy=sm(y-iy);
 float a=hsh(ix,iy,s),b=hsh(ix+1,iy,s),c=hsh(ix,iy+1,s),d=hsh(ix+1,iy+1,s);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;}
static float fbm(float x,float y,int o,int s){float r=0,a=.5,n=0;for(int i=0;i<o;i++){r+=a*vn(x,y,s+i);n+=a;a*=.5;float t=x*1.62f-y*1.17f;y=x*1.17f+y*1.62f;x=t;}return r/n;}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
// ---- craters ----
typedef struct{float x,z,r,d,age;}C; static C *cr; static int nc;
#define G 64
static float rnd(){return rand()/(float)RAND_MAX;}
static void addc(float x,float z,float r,float age){cr[nc++]=(C){x,z,r,r*(.30f-.24f*age),age};}
static void craters(){cr=malloc(sizeof(C)*60000);
 addc(-5.6,-7.2,2.5,.25); addc(6.8,-9.5,2.0,.5); addc(-13,-19,5.5,.3); addc(17,-26,7,.45); addc(3.2,-19,2.2,.4); addc(-34,-52,15,.35); addc(38,-75,20,.5); addc(5.5,6.5,2.6,.5); addc(-8,9,3.4,.4);
 for(int k=0;k<5200;k++){float lr=powf(rnd(),4.2f); float R=powf(10,rnd()*2.95f-.15f); float a=rnd()*2*PI; float r=R*(.010f+.15f*lr); 
  if(R<4.2f && r>.16f) continue; if(R<2.0f&&r>.05f)continue; float x=cosf(a)*R,z=sinf(a)*R; if(hypotf(x,z+3.1f)<1.7f&&r>.06f)continue; addc(x,z,r,.45f+.53f*sqrtf(rnd()));}
}
static float crater(const C*c,float x,float z){float dx=x-c->x,dz=z-c->z,q=dx*dx+dz*dz,lim=c->r*2.4f;if(q>lim*lim)return 0;float t=sqrtf(q)/c->r;
 float w=1+.10f*(vn(c->x*3+atan2f(dz,dx)*1.6f+9,c->r*7,5)-.5f);t*=w;
 float bowl=t<1?(t*t-1)*c->d*(1-.25f*c->age):0; float rim=c->d*.30f*expf(-powf((t-1.02f)/(.20f+.25f*c->age),2)); float ej=t>1?c->d*.10f*expf(-(t-1)*2.6f):c->d*.10f*t*t;
 return bowl+rim+ej;}
// ---- base relief ----
static float base(float x,float z){float R=hypotf(x,z);
 float h=(fbm(x*.09f+3,z*.09f+7,4,11)-.5f)*1.5f*ss(4,30,R)+(fbm(x*.45f,z*.45f,3,21)-.5f)*.16f*ss(1.5,7,R)+(fbm(x*.022f+1,z*.022f+5,4,31)-.5f)*9*ss(25,160,R);
 float a=atan2f(x,-z); // mountains: rounded massifs around the horizon, lower under the Earth
 float m=0; for(int i=0;i<3;i++){float f=i==0?1.3f:i==1?2.9f:5.7f;m+=vn(sinf(a)*f*1.15f+40+i*7,cosf(a)*f*1.15f+20+i,41+i)*(i==0?.55f:i==1?.3f:.15f);}
 float gate=ss(150,430,R)*(1-ss(560,900,R)*.5f); float rid=1-fabsf(fbm(x*.006f+9,z*.006f+2,5,51)*2-1);
 float low=1-.72f*expf(-powf((a-.52f)/.42f,2)); 
 h+=gate*(18+95*m*m*2.0f*low)*(.45f+.75f*rid)*.72f; h+=gate*(fbm(x*.03f,z*.03f,5,61)-.5f)*14;
 return h - R*R/2.6e6f*1.f;}
#define L 6
#define N 2048
static float *hg[L]; static const float ext[L]={7,28,110,330,1000,1};
static float samp(float x,float z){float m=fmaxf(fabsf(x),fabsf(z));int l=0;while(l<4&&m>ext[l]*.97f)l++;float u=(x/ext[l]*.5f+.5f)*(N-1),v=(z/ext[l]*.5f+.5f)*(N-1);u=cl(u,0,N-1.01f);v=cl(v,0,N-1.01f);
 int i=u,j=v;float f=u-i,g=v-j;float*p=hg[l]+j*N+i;return (p[0]*(1-f)+p[1]*f)*(1-g)+(p[N]*(1-f)+p[N+1]*f)*g;}
static float vn3(float,float,float,int);
static float grain(float a,float lr,int o,int sd){float r=0,w=.5,n=0,k=52;for(int i=0;i<o;i++){r+=w*vn3(sinf(a)*k+300,cosf(a)*k+300,lr*k+400,sd+i*13);n+=w;w*=.6f;k*=2.03f;}return r/n;}
typedef struct{float x,z,r,sy,rot;int k;}R_; static R_ rk[4000]; static int nr;
static float micro(float x,float z){return (fbm(x*9,z*9,3,71)-.5f)*.012f+(fbm(x*38,z*38,2,81)-.5f)*.0045f;}
static void *gridT(void*p){int t=(int)(intptr_t)p;for(int l=0;l<5;l++){float cell=2*ext[l]/(N-1);for(int j=t;j<N;j+=2)for(int i=0;i<N;i++){float x=-ext[l]+i*cell,z=-ext[l]+j*cell;hg[l][j*N+i]=base(x,z)+(l<2?micro(x,z):0);}}return 0;}
static void stamp(){for(int l=0;l<5;l++){float cell=2*ext[l]/(N-1);for(int k=0;k<nc;k++){C*c=cr+k;if(c->r<cell*1.6f)continue;float q=c->r*2.4f;int a=ceilf((c->x-q+ext[l])/cell),b=floorf((c->x+q+ext[l])/cell),e=ceilf((c->z-q+ext[l])/cell),f=floorf((c->z+q+ext[l])/cell);
  if(a<0)a=0;if(e<0)e=0;if(b>N-1)b=N-1;if(f>N-1)f=N-1;for(int j=e;j<=f;j++)for(int i=a;i<=b;i++)hg[l][j*N+i]+=crater(c,-ext[l]+i*cell,-ext[l]+j*cell);}}
 float h0=samp(0,-1.5f); for(int l=0;l<5;l++)for(int i=0;i<N*N;i++)hg[l][i]-=h0;}
static V sun; 
#define TW 4096
#define TH 2048
static const float RMIN=.35f,RMAX=900; static uint8_t *tex; static float *alb;
static float rockHit(float x,float y,float z,float mx){ // soft shadow of rocks (ellipsoids)
 float s=1; for(int k=0;k<nr;k++){R_*r=rk+k; float ox=x-r->x,oz=z-r->z; float dd=ox*ox+oz*oz; if(dd>mx*mx*16&&dd>r->r*r->r*36)continue; float b0=ox*sun.x+oz*sun.z; if(b0>r->r)continue; float cy=samp(r->x,r->z)+r->r*r->sy*.35f; float oy=(y-cy)/r->sy; float dy=sun.y/r->sy;
  float A=sun.x*sun.x+dy*dy+sun.z*sun.z,B=ox*sun.x+oy*dy+oz*sun.z,Cc=ox*ox+oy*oy+oz*oz; float tm=-B/A; if(tm<0)continue; float d=sqrtf(fmaxf(0,Cc-B*B/A)); float w=.02f*r->r+tm*.018f; float q=ss(r->r*.95f-w,r->r*.95f+w,d); if(q<s)s=q;}
 return s;}
static void *texT(void*p){int t=(int)(intptr_t)p;for(int j=t;j<TH;j+=2){float rr=RMIN*powf(RMAX/RMIN,(j+.5f)/TH);for(int i=0;i<TW;i++){float a=(i+.5f)/TW*2*PI;float x=sinf(a)*rr,z=-cosf(a)*rr;
  float e=fmaxf(rr*.0016f,.004f);float h=samp(x,z);
  float dx=(samp(x+e,z)-samp(x-e,z))/(2*e),dz=(samp(x,z+e)-samp(x,z-e))/(2*e);
  // distance-scaled fine grain so that far ground keeps texture
  float lr=logf(rr),k1=.115f,n0=grain(a,lr,4,91),da=(grain(a+.0032f,lr,4,91)-n0)*k1,dl=(grain(a,lr+.0032f,4,91)-n0)*k1;dx+=da*cosf(a)*1.5f+dl*sinf(a)*1.5f;dz+=da*sinf(a)*1.5f-dl*cosf(a)*1.5f;
  float il=1/sqrtf(1+dx*dx+dz*dz);V n={-dx*il,il,-dz*il};float nl=n.x*sun.x+n.y*sun.y+n.z*sun.z;
  float s=1;float st=fmaxf(rr*.004f,.012f),d=st*1.5f;for(int q=0;q<90;q++){float X=x+sun.x*d,Z=z+sun.z*d,Y=h+sun.y*d;float g=(Y-samp(X,Z))/(d*.022f+st*.3f);if(g<s)s=g;if(s<=0){s=0;break;}d+=fmaxf(st,d*.075f);if(d>700)break;}
  s=ss(0,1,cl(s,0,1)); if(rr<60)s*=rockHit(x,h,z,2.5f);
  float ao=0;for(int q=0;q<10;q++){float b=(q+.37f)/10*2*PI,m=0;for(int w=1;w<=6;w++){float D=fmaxf(rr*.02f,.03f)*w*w*.6f;float g=(samp(x+cosf(b)*D,z+sinf(b)*D)-h)/D;if(g>m)m=g;}ao+=1-m/sqrtf(1+m*m);}ao/=10; 
  if(rr<40)for(int k=0;k<nr;k++){R_*r=rk+k;float q=hypotf(x-r->x,z-r->z)/r->r;if(q<2.4f)ao*=1-.62f*expf(-q*q*.75f);}
  float al=.60f+.30f*(fbm(x*.35f,z*.35f,4,101)-.5f)+.16f*(grain(a+1,lr*1.6f,2,111)-.5f)+.10f*(fbm(x*.02f,z*.02f,3,121)-.5f);
  float br=0; // bright young ejecta
  for(int k=0;k<9;k++){float q=hypotf(x-cr[k].x,z-cr[k].z)/cr[k].r;if(q<3)br+=.10f*expf(-powf((q-1.05f)/.45f,2));} al+=br*(1-.0f);
  float mu=cl(nl,0,1); float vy=1/sqrtf(1+rr*rr); float refl=mu*(.62f+.38f*(1.6f/(mu+vy*.8f+.35f)))*s;
  V sc={1.00f,.965f,.915f}, sk={.055f,.075f,.125f}; float eb=cl(n.x*.35f+n.y*.55f-n.z*.6f,0,1); // earthshine
  float amb=ao*(.55f+.75f*eb);
  float c[3]={al*(1.42f*refl*sc.x+amb*sk.x*1.15f),al*(1.42f*refl*sc.y+amb*sk.y*1.15f),al*(1.42f*refl*sc.z+amb*sk.z*1.15f)};
  for(int q=0;q<3;q++){float v=c[q];v=powf(cl(v,0,1),1/2.2f)*255+(hsh(i,j,q+7)-.5f)*1.6f;tex[(j*TW+i)*3+q]=cl(v,0,255);}
 }}return 0;}
// ---- sky ----
#define SW 4096
#define SH 2048
static uint8_t *sky; static float vn3(float x,float y,float z,int s){int iz=floorf(z);float f=sm(z-iz);return vn(x,y,s+iz*57)*(1-f)+vn(x,y,s+iz*57+57)*f;}
static float fb3(float x,float y,float z,int o,int s){float r=0,a=.5,n=0;for(int i=0;i<o;i++){r+=a*vn3(x,y,z,s+i*13);n+=a;a*=.52f;float t=x*1.7f-y*1.05f;y=x*1.05f+y*1.7f;x=t;z=z*2.02f+3.1f;}return r/n;}
static V gn,gc,gt;
static void *skyT(void*p){int t=(int)(intptr_t)p;for(int j=t;j<SH;j+=2){float la=PI*(.5f-(j+.5f)/SH);for(int i=0;i<SW;i++){float a=(i+.5f)/SW*2*PI;V d={sinf(a)*cosf(la),sinf(la),-cosf(a)*cosf(la)};
  float b=d.x*gn.x+d.y*gn.y+d.z*gn.z, c=d.x*gc.x+d.y*gc.y+d.z*gc.z, u=d.x*gt.x+d.y*gt.y+d.z*gt.z; float l=atan2f(u,c);
  float wx=fb3(d.x*2.2f+5,d.y*2.2f,d.z*2.2f,4,201)-.5f, wy=fb3(d.x*2.2f,d.y*2.2f+9,d.z*2.2f,4,231)-.5f; float B=b+.10f*wx+.03f*wy;
  float core=expf(-l*l*1.1f); float wid=.075f+.085f*core; float band=expf(-B*B/(wid*wid)); float haze=expf(-B*B/(.30f*.30f));
  float n1=fb3(d.x*5+wx*3,d.y*5+wy*3,d.z*5,6,261), n2=fb3(d.x*11+wx*5,d.y*11,d.z*11+wy*5,6,301), n3=fb3(d.x*26,d.y*26,d.z*26,4,341);
  float lane=ss(.40f,.60f,n2*.55f+n1*.45f+.13f*expf(-(B+.012f)*(B+.012f)/(.045f*.045f))-.02f); lane*=expf(-B*B/(.13f*.13f)); 
  float cloud=band*(.10f+2.3f*powf(n1,2.3f))*(.45f+1.1f*n3); float I=cloud*(1-.93f*lane)*(.40f+1.25f*core)+haze*.022f;
  float bul=expf(-(l*l/(.20f)+B*B/(.032f)))*(1-.75f*lane); 
  V col={I*.60f+bul*.42f,I*.62f+bul*.30f,I*.86f+bul*.19f}; 
  float warm=core*band*(1-lane); col.x+=warm*.26f*n1*n1*2; col.y+=warm*.11f*n1*n1*2;
  float ed=lane*(1-lane)*4*band; col.x+=ed*.085f*(.4f+core); col.y+=ed*.030f; col.z+=ed*.022f; // reddish dust edges
  float ha=ss(.63f,.80f,fb3(d.x*9+31,d.y*9,d.z*9,4,381))*band; col.x+=ha*.30f; col.y+=ha*.07f; col.z+=ha*.17f; // H-alpha regions
  float bl=ss(.62f,.85f,fb3(d.x*4+77,d.y*4,d.z*4,4,421))*haze; col.x+=bl*.018f; col.y+=bl*.035f; col.z+=bl*.085f;
  float gr=powf(hsh(i,j,433),26)*band*(1-lane)*(.35f+core)*.55f; col.x+=gr*.95f;col.y+=gr*.95f;col.z+=gr; // unresolved stars
  col.x+=.0035f;col.y+=.0045f;col.z+=.0095f;
  float c3[3]={col.x*.62f,col.y*.62f,col.z*.62f}; for(int q=0;q<3;q++){float v=powf(cl(c3[q],0,1),1/2.2f)*255+(hsh(i,j,q+3)-.5f)*1.8f;sky[(j*SW+i)*3+q]=cl(v,0,255);}
 }}return 0;}
static V nm(V a){float l=sqrtf(a.x*a.x+a.y*a.y+a.z*a.z);return(V){a.x/l,a.y/l,a.z/l};}
static void par(void*(*f)(void*)){pthread_t a,b;pthread_create(&a,0,f,(void*)0);pthread_create(&b,0,f,(void*)1);pthread_join(a,0);pthread_join(b,0);}
int main(int ac,char**av){sun=nm((V){.75f,.5f,.25f});srand(5);
 if(strstr(av[1],"g")){craters();for(int l=0;l<5;l++)hg[l]=malloc(4*N*N);par(gridT);stamp();
 // rocks
 float P[][3]={{-1.75,-2.15,.13},{1.95,-3.5,.21},{-2.6,-4.6,.24},{2.5,-2.0,.10},{1.5,-1.55,.06},{-1.25,-1.5,.05},{-3.6,-3.1,.12},{3.4,-5.2,.34},{-1.9,-6.3,.16},{.9,-6.6,.20},{4.6,-3.4,.17},{-4.9,-5.0,.2},{-.95,-1.9,.035},{2.05,-2.75,.05},{-2.3,-3.5,.07},{1.45,-4.5,.09},{-6.5,-11,.7},{8,-14,1.0},{5.2,-8.0,.35}};
 for(int k=0;k<19;k++)rk[nr++]=(R_){P[k][0],P[k][1],P[k][2],.62f+.25f*rnd(),rnd()*6.28f,k%4};
 while(nr<620){float R=1.3f+powf(rnd(),1.5f)*85,a=rnd()*2*PI;float r=(.016f+.075f*powf(rnd(),3))*(1+R*.075f);float x=sinf(a)*R,z=-cosf(a)*R;if(hypotf(x,z+3.0f)<1.25f)continue;if(R<2.2f&&r>.05f)continue;rk[nr++]=(R_){x,z,r,.55f+.35f*rnd(),rnd()*6.28f,rand()%4};}
 tex=malloc(TW*TH*3);par(texT);FILE*f=fopen("bake/ground.rgb","wb");fwrite(tex,1,TW*TH*3,f);fclose(f);
 f=fopen("bake/ground.f32","wb");int NR=210,NA=400;float hd[2]={NR,NA};fwrite(hd,4,2,f);for(int j=0;j<=NR;j++){float rr=RMIN*powf(RMAX/RMIN,j/(float)NR);for(int i=0;i<=NA;i++){float a=i/(float)NA*2*PI;float h=samp(sinf(a)*rr,-cosf(a)*rr);fwrite(&h,4,1,f);}}fclose(f);
 f=fopen("bake/rocks.json","w");fprintf(f,"[");for(int k=0;k<nr;k++){R_*r=rk+k;fprintf(f,"%s[%.3f,%.3f,%.3f,%.3f,%.2f,%.2f,%d]",k?",":"",r->x,samp(r->x,r->z),r->z,r->r,r->sy,r->rot,r->k);}fprintf(f,"]");fclose(f);
 printf("craters %d rocks %d h(0,-3)=%f\n",nc,nr,samp(0,-3));}
 if(strstr(av[1],"s")){ gn=nm((V){-.66f,.46f,.30f}); V c0={-.36f,.30f,-.85f}; float q=c0.x*gn.x+c0.y*gn.y+c0.z*gn.z; gc=nm((V){c0.x-q*gn.x,c0.y-q*gn.y,c0.z-q*gn.z}); gt=(V){gn.y*gc.z-gn.z*gc.y,gn.z*gc.x-gn.x*gc.z,gn.x*gc.y-gn.y*gc.x};
 printf("gc %f %f %f\n",gc.x,gc.y,gc.z); sky=malloc(SW*SH*3);par(skyT);FILE*f=fopen("bake/sky.rgb","wb");fwrite(sky,1,SW*SH*3,f);fclose(f);}
}

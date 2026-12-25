// =====================================================================
//  Ay'da Meditasyon — Albamen (WebXR: Meta Quest; telefon ve bilgisayar)
//  Bütün renkler doğrudan ekran uzayında yazılır (kendi shader'larımız),
//  ışık ve gölgeler önceden hesaplanmıştır: Quest'te akıcı çalışması için.
// =====================================================================
import * as THREE from './vendor/three.module.min.js';
import { DURATION, LINES, BREATHS } from './timeline.js';

const A = './assets/';
const $ = (id) => document.getElementById(id);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const dirFrom = (azDeg, elDeg) => {
  const a = azDeg * Math.PI / 180, e = elDeg * Math.PI / 180;
  return V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};

const EYE = 1.0;                      // göz yüksekliği: yerde oturan biri gibi
const FIG_Z = -3.11;                  // Albamen'in uzaklığı
const SUN = V3(0.75, 0.5, 0.25).normalize();

// ---------- render ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NoToneMapping;
renderer.setClearColor(0x05070d);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFramebufferScaleFactor(1.1);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 1500);
const rig = new THREE.Group();        // oyuncunun "gövdesi"
rig.add(camera);
scene.add(rig);

// ortak uniform'lar
const U = {
  uT: { value: 0 }, uBreath: { value: 0 }, uFade: { value: 0 }, uGold: { value: 0 },
  uSky: { value: 1 }, uLev: { value: 0.05 }, uHome: { value: 0 }, uDust: { value: 0 },
  uRip: { value: new THREE.Vector2(0, 0) }, uCenter: { value: V3(0, 0.75, FIG_Z) },
  uHL: { value: V3(0, -9, 0) }, uHR: { value: V3(0, -9, 0) }, uHeart: { value: V3(0, 0.7, -0.35) },
  uPx: { value: 1 }, uSun: { value: SUN }, uGlow: { value: new THREE.Color(0.55, 0.78, 1.0) }
};
const mat = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

// ---------- yükleme ----------
const texLoader = new THREE.TextureLoader();
let loaded = 0; const total = 14;
const step = (p) => p.then((r) => { loaded++; onProgress(loaded / total); return r; });
function onProgress(k) { if (!ready) $('here').textContent = `Yükleniyor… %${Math.round(k * 100)}`; }
let ready = false;
const tex = (name, o = {}) => step(texLoader.loadAsync(A + name).then((t) => {
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = o.wrap || THREE.RepeatWrapping; t.wrapT = o.wrapT || o.wrap || THREE.ClampToEdgeWrapping;
  t.anisotropy = o.aniso || 1;
  if (o.noMip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  if (o.noAlphaMul) t.premultiplyAlpha = false;
  return t;
}));
const bin = (name) => step(fetch(A + name).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }));

// =====================================================================
//  GÖKYÜZÜ
// =====================================================================
function buildSky(map) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1100, 40, 24), mat({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { map: { value: map } },
    vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float uSky,uFade,uGold; varying vec3 d;
      void main(){ vec3 v=normalize(d); vec2 uv=vec2(atan(v.x,-v.z)/6.2831853, .5+asin(clamp(v.y,-1.,1.))/3.14159265);
        vec3 c=texture2D(map,uv).rgb; float l=dot(c,vec3(.33)); c=c*uSky; c=mix(c,(1.-exp(-c*1.45))*.93,step(.0001,uSky-1.)*min(1.,(uSky-1.)*4.)); c+=(c-l)*.30*(uSky-1.); c*=mix(vec3(1.),vec3(1.10,1.0,.86),uGold);
        gl_FragColor=vec4(c*uFade,1.); }`
  }));
  m.renderOrder = -10; m.frustumCulled = false;
  scene.add(m);
}
function buildStars(buf) {
  const a = new Float32Array(buf), n = a.length / 5, p = new Float32Array(n * 3), q = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const [x, y, z, mag, bv] = a.subarray(i * 5, i * 5 + 5);
    p.set([x * 1000, y * 1000, z * 1000], i * 3);
    const f = Math.pow(10, -0.16 * (mag - 1)); // parlaklık
    const t = clamp((bv + 0.2) / 1.8);
    q.set([mix(0.66, 1.0, ss(0, 0.6, t)), mix(0.80, 0.74, t), mix(1.0, 0.52, t), f], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(q, 4));
  const m = new THREE.Points(g, mat({
    ...ADD, depthTest: true,
    vertexShader: `attribute vec4 c; varying vec4 k; uniform float uT,uPx,uSky,uFade;
      void main(){ k=c; float s=fract(sin(dot(position.xy,vec2(12.98,78.2)))*43758.5); k.a=min(1.,c.a*1.15)*(.86+.14*sin(uT*(.5+s)+s*40.))*mix(.8,1.,uSky*.6)*uFade;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*(1.9+5.4*c.a)*(.92+.16*(uSky-1.)); }`,
    fragmentShader: `varying vec4 k; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; float g=exp(-r*5.5)+.22*exp(-r*1.8)*(1.-r); gl_FragColor=vec4(k.rgb*g*k.a,1.); }`
  }));
  m.renderOrder = -9; m.frustumCulled = false;
  scene.add(m);
}

// =====================================================================
//  DÜNYA
// =====================================================================
const earth = { group: new THREE.Group(), dir: V3(), spin: null };
const EARTH_D = 600, EARTH_R = Math.sin(11.2 * Math.PI / 180) * EARTH_D;
const llDir = (lat, lon) => { // three küre uv'sine göre yerel yön
  const p = (lon + 180) / 360 * 2 * Math.PI, t = (90 - lat) * Math.PI / 180;
  return V3(-Math.cos(p) * Math.sin(t), Math.cos(t), Math.sin(p) * Math.sin(t));
};
function buildEarth(day, aux) {
  const uL = { value: V3(0, 0, 1) };
  const body = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 72, 48), mat({
    uniforms: { day: { value: day }, aux: { value: aux }, uL, home: { value: llDir(39, 35) } },
    vertexShader: `varying vec3 n,w,o; varying vec2 v; void main(){ v=uv; o=normal; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `uniform sampler2D day,aux; uniform vec3 uL,home; uniform float uFade,uHome,uT; varying vec3 n,w,o; varying vec2 v;
      void main(){ vec3 N=normalize(n), E=normalize(cameraPosition-w); float nl=dot(N,uL), d=smoothstep(-.10,.55,nl);
        vec3 c=texture2D(day,v).rgb; vec3 a=texture2D(aux,v).rgb; vec2 v2=v+vec2(uT*.00006,0.); float cl=smoothstep(.10,.85,texture2D(aux,v2).b);
        float sh=smoothstep(.15,.9,texture2D(aux,v2+vec2(-.0022,.0012)).b);
        float sea=smoothstep(.0,.10,c.b-c.r); c=pow(c,vec3(.86))*1.12; c=mix(c,vec3(.012,.055,.150)+c*vec3(.22,.36,.46),sea*.86); c*=1.-.45*sh;
        float sp=pow(max(dot(reflect(-uL,N),E),0.),38.)*sea*(1.-cl); c+=vec3(1.,.93,.80)*sp*.38;
        c=mix(c,vec3(1.)*(.90+.10*d),cl*.92);
        vec3 lit=c*(d*1.08); float tw=smoothstep(.30,-.06,nl)*smoothstep(-.22,.02,nl); lit+=c*vec3(.55,.20,.08)*tw*.55;
        float ni=1.-smoothstep(-.12,.10,nl); lit+=pow(vec3(a.r),vec3(1.3))*vec3(1.,.72,.38)*1.35*ni*(1.-cl*.7)+c*vec3(.012,.02,.045)*ni;
        float f=pow(1.-max(dot(N,E),0.),2.6); lit=mix(lit,vec3(.36,.62,1.)*(d*1.05),clamp(f*.85,0.,.9)*smoothstep(-.1,.3,nl));
        float h=1.-dot(normalize(o),home); float pulse=.75+.25*sin(uT*2.2);
        lit+=vec3(1.,.80,.42)*(exp(-h*2600.)*1.6*pulse+exp(-h*330.)*.42)*uHome;
        float rr=fract(uT*.22); float rg=sqrt(max(h,0.)*2.); lit+=vec3(1.,.84,.5)*exp(-pow((rg-rr*.17)/.0055,2.))*(1.-rr)*uHome*.55;
        gl_FragColor=vec4(lit*uFade,1.); }`
  }));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(EARTH_R * 3.2, EARTH_R * 3.2), mat({
    ...ADD, uniforms: { uL2: { value: new THREE.Vector2(0, 1) } },
    vertexShader: `varying vec2 p; void main(){ p=position.xy/${EARTH_R.toFixed(3)}; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uFade; uniform vec2 uL2; varying vec2 p; void main(){ float r=length(p); float e=max(r-.985,0.); float s=.38+.62*smoothstep(-.75,.75,dot(p/max(r,.001),uL2));
      float g=(exp(-e*34.)*.85+exp(-e*7.)*.20)*s*smoothstep(1.6,1.25,r); if(r<.94) g=0.; gl_FragColor=vec4(vec3(.32,.62,1.)*g*uFade,1.); }`
  }));
  halo.position.z = -EARTH_R * 0.06;
  body.renderOrder = -7; halo.renderOrder = -8;
  earth.body = body; earth.halo = halo; earth.uL = uL;
  earth.group.add(body, halo);
  scene.add(earth.group);
}
function placeEarth(az, el) {
  const d = dirFrom(az, el), eye = V3(0, EYE, 0);
  earth.dir.copy(d);
  earth.group.position.copy(d).multiplyScalar(EARTH_D).add(eye);
  earth.group.lookAt(eye);              // yerel +Z bize bakar
  const L = V3(0.62, 0.30, 0.72).normalize();
  earth.halo.material.uniforms.uL2.value.set(L.x, L.y).normalize();
  earth.uL.value.copy(L).applyQuaternion(earth.group.quaternion);
}
const qTilt = new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), -0.30), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
function spinEarth(t) {                 // Türkiye 80. saniyede tam karşıda
  const lon = mix(52, 26, clamp(t / DURATION));
  qA.setFromAxisAngle(V3(1, 0, 0), 24 * Math.PI / 180);
  qB.setFromAxisAngle(V3(0, 1, 0), -(lon + 90) * Math.PI / 180);
  earth.body.quaternion.copy(qTilt).multiply(qA).multiply(qB);
}

// =====================================================================
//  AY YÜZEYİ
// =====================================================================
const RMIN = 0.35, RMAX = 900;
function buildGround(buf, map, grain, shadow) {
  const hd = new Float32Array(buf, 0, 2), NR = hd[0], NA = hd[1], H = new Float32Array(buf, 8);
  const W = NA + 1, P = new Float32Array((NR + 1) * W * 3), T = new Float32Array((NR + 1) * W * 2);
  for (let j = 0; j <= NR; j++) {
    const r = RMIN * Math.pow(RMAX / RMIN, j / NR);
    for (let i = 0; i <= NA; i++) {
      const a = i / NA * 2 * Math.PI, k = j * W + i;
      P[k * 3] = Math.sin(a) * r; P[k * 3 + 1] = H[k]; P[k * 3 + 2] = -Math.cos(a) * r;
      T[k * 2] = i / NA; T[k * 2 + 1] = 1 - j / NR;
    }
  }
  const pos = new THREE.BufferAttribute(P, 3), uv = new THREE.BufferAttribute(T, 2);
  const m = mat({
    uniforms: { map: { value: map }, grain: { value: grain }, shadow: { value: shadow } },
    vertexShader: `varying vec2 v; varying vec3 w; void main(){ v=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map,grain,shadow; uniform float uFade,uBreath,uLev,uGold; uniform vec2 uRip; uniform vec3 uSun,uGlow; varying vec2 v; varying vec3 w;
      void main(){ vec3 c=texture2D(map,v).rgb; float R=length(w.xz);
        float g1=texture2D(grain,w.xz*1.15).r-.5, g2=texture2D(grain,w.zx*.31+.37).r-.5; float near=1.-smoothstep(3.,13.,R);
        c*=1.+(g1*1.15*near+g2*.55*(1.-smoothstep(14.,55.,R)));
        vec2 q=w.xz-vec2(0.,${FIG_Z.toFixed(2)}); vec2 off=-uSun.xz/uSun.y*uLev;
        vec2 s1=(q-off-vec2(-3.2,-1.6))/vec2(4.8,3.2), s0=(q-vec2(-3.2,-1.6))/vec2(4.8,3.2);
        float sh=0.,ao=0.; if(s1.x>0.&&s1.x<1.&&s1.y>0.&&s1.y<1.) sh=texture2D(shadow,vec2(s1.x,1.-s1.y)).g; if(s0.x>0.&&s0.x<1.&&s0.y>0.&&s0.y<1.) ao=texture2D(shadow,vec2(s0.x,1.-s0.y)).r;
        float ed=smoothstep(0.,.08,s1.x)*smoothstep(1.,.92,s1.x); vec3 dark=c*vec3(.085,.105,.155);
        c=mix(c,dark,sh*.93*ed); c*=1.-ao*.75/(1.+uLev*4.5);
        float D=length(q); vec3 gl=mix(uGlow,vec3(1.,.78,.45),uGold);
        c+=gl*(.28*exp(-D*D*1.15)*(.35+.65*uBreath)*smoothstep(.04,.22,uLev))*(.45+c);
        float rp=exp(-pow((D-uRip.x)/(.10+uRip.x*.045),2.))*uRip.y; c+=gl*rp*(.16+c*.9);
        c*=mix(vec3(1.),vec3(1.09,1.,.87),uGold*.8);
        gl_FragColor=vec4(c*uFade,1.); }`
  });
  const S = 8, seg = NA / S;            // sektörler: görünmeyenler çizilmez
  for (let s = 0; s < S; s++) {
    const I = [];
    for (let j = 0; j < NR; j++) for (let i = s * seg; i < (s + 1) * seg; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1; I.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('uv', uv); g.setIndex(I);
    const mid = (s + 0.5) / S * 2 * Math.PI, far = V3(Math.sin(mid) * RMAX * 0.5, 0, -Math.cos(mid) * RMAX * 0.5);
    g.boundingSphere = new THREE.Sphere(far, RMAX * 0.62);
    m.side = THREE.DoubleSide;
    const me = new THREE.Mesh(g, m); me.renderOrder = -5; scene.add(me);
  }
  const cap = new THREE.Mesh(new THREE.CircleGeometry(RMIN + 0.02, 40).rotateX(-Math.PI / 2), mat({
    uniforms: { grain: { value: grain } },
    vertexShader: `varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D grain; uniform float uFade; varying vec3 w; void main(){ float g=texture2D(grain,w.xz*1.15).r-.5; gl_FragColor=vec4(vec3(.60,.585,.56)*(1.+g*1.15)*uFade,1.); }`
  }));
  cap.position.y = H[0] - 0.004; cap.renderOrder = -5; scene.add(cap);
}

function rockGeo(detail, seed) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, c = new Float32Array(p.count), v = V3();
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 53.3) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), d = f(z - k);
    const l = (q, w, e) => q + (w - q) * e;
    return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), d);
  };
  const cuts = [...Array(7)].map((_, i) => [V3(h(i, 1, 2) - 0.5, h(i, 3, 4) - 0.4, h(i, 5, 6) - 0.5).normalize(), 0.62 + 0.25 * h(i, 7, 8)]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let r = 0.84 + 0.42 * (n(v.x * 1.6 + 9, v.y * 1.6 + 9, v.z * 1.6 + 9) - 0.3);
    for (const [d, k] of cuts) { const q = v.dot(d); if (q > 0) r = Math.min(r, k / q * 0.99); }   // kırık yüzler
    r += 0.09 * (n(v.x * 5 + 20, v.y * 5 + 20, v.z * 5 + 20) - 0.5) + 0.04 * (n(v.x * 13 + 40, v.y * 13 + 40, v.z * 13 + 40) - 0.5);
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
    c[i] = 0.82 + 0.36 * n(v.x * 9 + 60, v.y * 9 + 60, v.z * 9 + 60);
  }
  g.deleteAttribute('uv'); g.computeVertexNormals();
  // icosahedron köşeleri paylaşmaz: aynı konumdaki normalleri birleştir
  const N = g.attributes.normal, M = new Map(), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), q = M.get(k) || V3(); q.add(V3(N.getX(i), N.getY(i), N.getZ(i))); M.set(k, q); }
  for (let i = 0; i < p.count; i++) { const q = M.get(key(i)).clone().normalize(); N.setXYZ(i, q.x, q.y, q.z); }
  g.setAttribute('shade', new THREE.BufferAttribute(c, 1));
  return g;
}
const rockMat = (grain) => mat({
  uniforms: { grain: { value: grain } },
  vertexShader: `attribute float shade; varying vec3 n,o; varying float s,y; void main(){ o=position; mat4 M=modelMatrix*instanceMatrix; n=mat3(M)*(normal/vec3(1.)); s=shade; y=position.y; gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 uSun,uGlow; uniform sampler2D grain; uniform float uFade,uGold,uBreath; varying vec3 n,o; varying float s,y; void main(){ vec3 N=normalize(n); vec3 b=abs(N); b/=b.x+b.y+b.z; float g=(texture2D(grain,o.zy*.62).r*b.x+texture2D(grain,o.xz*.62).r*b.y+texture2D(grain,o.xy*.62).r*b.z)-.5; float g2=texture2D(grain,(o.xy+o.zx)*.21).r-.5; float d=max(dot(N,uSun),0.); float ao=.35+.65*smoothstep(-.55,.45,y);
    vec3 c=vec3(1.,.97,.925)*pow(d,.72)*.72*s*mix(.75,1.,ao)*(1.+g*2.1+g2*1.1); c+=vec3(.105,.125,.17)*ao*(.45+.55*max(N.y,0.))*s; c*=mix(vec3(1.),vec3(1.09,1.,.87),uGold*.8); gl_FragColor=vec4(c*uFade,1.); }`
});
let floaters;
function buildRocks(list, grain) {
  const m = rockMat(grain), dummy = new THREE.Object3D(), far = [[], [], [], []], nearL = [[], [], [], []];
  for (const r of list) (Math.hypot(r[0], r[2]) / r[3] < 42 ? nearL : far)[r[6]].push(r);
  for (const [set, det] of [[nearL, 7], [far, 2]]) set.forEach((L, k) => {
    if (!L.length) return;
    const im = new THREE.InstancedMesh(rockGeo(det, k + 1), m, L.length);
    L.forEach((r, i) => {
      dummy.position.set(r[0], r[1] + r[3] * r[4] * 0.28, r[2]); dummy.rotation.set(0, r[5], 0); dummy.scale.set(r[3], r[3] * r[4], r[3]); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.frustumCulled = false; im.renderOrder = -4; scene.add(im);
  });
  // ay çakılları: "toz zerresi" bölümünde havalanır
  const n = 46; floaters = new THREE.InstancedMesh(rockGeo(3, 9), m, n); floaters.frustumCulled = false; floaters.renderOrder = -3;
  floaters.data = [...Array(n)].map((_, i) => {
    const a = (i * 2.399963) % (2 * Math.PI), r = 1.15 + 2.6 * Math.sqrt((i + 0.5) / n);
    return { x: Math.sin(a) * r, z: FIG_Z + 0.4 + Math.cos(a) * r * 0.85, s: 0.012 + 0.034 * ((i * 0.618) % 1) ** 2, h: 0.35 + 1.5 * ((i * 0.377) % 1), d: (i * 0.731) % 1, a };
  });
  scene.add(floaters);
}
const dummy = new THREE.Object3D();
function moveFloaters(t, lift) {
  floaters.data.forEach((f, i) => {
    const k = ss(f.d * 0.45, 0.55 + f.d * 0.45, lift);
    dummy.position.set(f.x + Math.sin(t * 0.21 + f.a) * 0.06 * k, 0.004 + f.h * k + Math.sin(t * 0.5 + f.a * 3) * 0.03 * k, f.z + Math.cos(t * 0.17 + f.a) * 0.06 * k);
    dummy.rotation.set(f.a + t * 0.22 * k, f.a * 2 + t * 0.13 * k, 0); dummy.scale.setScalar(f.s); dummy.updateMatrix(); floaters.setMatrixAt(i, dummy.matrix);
  });
  floaters.instanceMatrix.needsUpdate = true;
}

// =====================================================================
//  ALBAMEN — kabartma: resimden derinlikli yüzey (albamen.bin)
//  Gerçek 3D model geldiğinde yalnızca bu bölüm değişir.
// =====================================================================
const fig = new THREE.Group();
function buildAlbamen(buf, map) {
  const h = new Uint32Array(buf, 0, 4), n = h[1], ni = h[2]; let o = 16;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o, n * 3), 3)); o += n * 12;
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, o, n * 2), 2)); o += n * 8;
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o, n * 4), 4, true)); o += n * 4;
  g.setAttribute('wt', new THREE.BufferAttribute(new Uint8Array(buf, o, n * 4), 4, true)); o += n * 4;
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, ni), 1));
  const m = new THREE.Mesh(g, mat({
    transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: map } },
    vertexShader: `attribute vec4 wt; uniform float uBreath,uT,uLev; varying vec2 v; varying vec3 n,e; varying float hgt;
      void main(){ v=uv; vec3 p=position; float b=uBreath;
        p+=normal.xyz*wt.x*b*.021; p.z+=wt.x*b*.012; p.y+=wt.y*b*.013; p.x+=(p.x)*wt.y*b*.010*step(p.y,1.05);
        p.y+=wt.w*sin(uT*.55)*.004+wt.w*b*.006;
        float c=wt.z; p.y+=c*(sin(uT*.8+p.x*4.2)*.030-.55*max(uLev-.06,0.)*smoothstep(0.,1.,c)*.55); p.z+=c*sin(uT*.62+p.x*3.1)*.040; p.x-=c*sin(uT*.45)*.012;
        float hair=smoothstep(1.02,1.10,p.y)*smoothstep(1.24,1.12,p.y); p.x+=hair*sin(uT*.5)*.0035;
        n=normalize(normalMatrix*normal.xyz); vec4 q=modelViewMatrix*vec4(p,1.); e=-normalize(q.xyz); hgt=p.y; gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform sampler2D map; uniform float uFade,uBreath,uGold,uT; uniform vec3 uGlow; varying vec2 v; varying vec3 n,e; varying float hgt;
      void main(){ vec4 c=texture2D(map,v); if(c.a<.03) discard; vec3 N=normalize(n); vec3 gl=mix(uGlow,vec3(1.,.77,.42),uGold);
        float f=pow(1.-clamp(dot(N,e),0.,1.),2.2); vec3 k=c.rgb*mix(vec3(1.),vec3(1.06,1.,.90),uGold*.7);
        k+=gl*f*(.16+.40*uBreath)*(.35+k); k+=gl*max(-N.y,0.)*.16*(.4+uBreath)*(.3+k);
        vec2 m=(v-vec2(.6050,.5630))/vec2(.0720,.0790); float r=length(m); float em=exp(-r*r*.9); k+=mix(vec3(.35,.72,1.),vec3(1.,.80,.42),uGold)*em*(.10+.48*uBreath)*(.35+k*.9);
        gl_FragColor=vec4(k*uFade,c.a); }`
  }));
  m.renderOrder = 2;
  fig.add(m); fig.position.set(0, 0, FIG_Z);
  scene.add(fig);
}

// nefes halkası: Albamen'in arkasında açılıp kapanan ışık çiçeği
let halo;
function buildHalo() {
  halo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), mat({
    ...ADD, vertexShader: `varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uBreath,uFade,uT,uGold,uOn; uniform vec3 uGlow; varying vec2 p;
      float ln(float d,float w){ return exp(-d*d/(w*w)); }
      void main(){ float r=length(p), a=atan(p.y,p.x); if(r>2.05) discard; float R=mix(.92,1.34,uBreath); vec3 g=mix(uGlow,vec3(1.,.78,.44),uGold);
        float s=0.; s+=ln(r-R,.0085)*1.0+ln(r-R,.055)*.24; s+=ln(r-R*1.13,.0045)*.40;
        float st=6.2831853/12., a0=a+uT*.02, f=a0-st*floor(a0/st); for(int i=-3;i<4;i++){ float q=f-st*float(i); vec2 z=r*vec2(cos(q),sin(q)); s+=ln(length(z-vec2(R*.48,0.))-R*.48,.0052)*.17*smoothstep(.25,.75,r/R); }
        float tk=smoothstep(.93,.985,cos(a*36.)); s+=tk*smoothstep(R*1.025,R*1.03,r)*smoothstep(R*1.085,R*1.08,r)*.34;
        s+=exp(-r*r/(R*R*.55))*.11*(.4+uBreath); float low=smoothstep(-1.02,-.40,p.y);
        gl_FragColor=vec4(g*s*(.42+.58*uBreath)*uOn*low*uFade,1.); }`,
    uniforms: { uOn: { value: 0 } }
  }));
  halo.position.set(0.05, 0.86, FIG_Z - 0.62); halo.renderOrder = -2;
  scene.add(halo);
}

// ışık tozu: nefes alınca kalbe akar, verince dağılır; eller onu iter
function buildDust() {
  const n = 2400, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, r = 0.45 + 6.2 * Math.pow(Math.random(), 0.75);
    p.set([Math.sin(a) * r, 0.03 + 2.7 * Math.pow(Math.random(), 1.35), -Math.cos(a) * r - 0.9], i * 3); s.set([Math.random(), Math.random()], i * 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 2));
  const m = new THREE.Points(g, mat({
    ...ADD,
    vertexShader: `attribute vec2 s; uniform float uT,uBreath,uDust,uPx,uFade,uGold; uniform vec3 uHL,uHR,uHeart,uGlow; varying vec4 k;
      void main(){ vec3 p=position; float t=uT*.16; p+=.16*vec3(sin(t*2.1+s.x*40.),sin(t*1.7+s.y*37.),cos(t*1.9+s.x*29.)); p.y=mod(p.y+uT*.022*(.4+s.y),2.8);
        vec3 h=uHeart-p; float d=length(h); p+=h/d*uBreath*.38*exp(-d*.42)*min(d,1.);
        vec3 a=p-uHL; float l=length(a); p+=a/max(l,.01)*.16*exp(-l*l*22.); a=p-uHR; l=length(a); p+=a/max(l,.01)*.16*exp(-l*l*22.);
        float show=step(s.y,.25+.75*uDust); vec4 q=modelViewMatrix*vec4(p,1.); float z=-q.z;
        gl_Position=projectionMatrix*q; gl_PointSize=uPx*clamp((9.+13.*s.x*s.x)/max(z,.35),1.6,26.);
        float a1=smoothstep(.25,.7,z)*smoothstep(8.5,4.,z)*smoothstep(0.,.25,p.y)*smoothstep(2.8,2.1,p.y);
        k=vec4(mix(mix(uGlow,vec3(1.),s.x*.6),vec3(1.,.80,.48),uGold*.85),a1*show*(.22+.50*uBreath+.30*uDust)*(.5+.5*sin(uT*(.6+s.y)+s.x*50.))*uFade); }`,
    fragmentShader: `varying vec4 k; void main(){ if(k.a<.004) discard; vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; gl_FragColor=vec4(k.rgb*k.a*(exp(-r*6.)+.18*(1.-r)),1.); }`
  }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}

// =====================================================================
//  NEFES YILDIZLARI → amblem takımyıldızı
// =====================================================================
const EMB = [[-0.70, -0.95], [-0.34, 0.06], [0, 1.0], [0.36, 0.06], [0.74, -1.0], [-1.02, -0.86], [-0.12, -0.34], [0.46, 0.42], [0.80, 1.22]];
const EMB_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8]];
const EMB_R = 118;
const emb = { g: new THREE.Group(), at: [], lines: [] };
const starMat = (extra) => mat({
  ...ADD, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(1, 0.93, 0.78) }, ...extra },
  vertexShader: `varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uA,uFade,uT; uniform vec3 uC; varying vec2 p; void main(){ float r=length(p); if(r>1.) discard; float e=1.-r;
    float g=exp(-r*r*90.)*1.6+exp(-r*8.)*.55; float s=exp(-abs(p.x)*46.)*exp(-abs(p.y)*4.2)+exp(-abs(p.y)*46.)*exp(-abs(p.x)*4.2); g+=s*.55; gl_FragColor=vec4((uC*g+vec3(1.)*exp(-r*r*260.))*e*uA*uFade,1.); }`
});
let bstars = [];
function buildEmblem() {
  const q = new THREE.PlaneGeometry(1, 1);
  bstars = BREATHS.map(() => { const m = new THREE.Mesh(q, starMat()); m.visible = false; m.frustumCulled = false; m.renderOrder = 8; scene.add(m); return { m, k: 0.6, from: V3() }; });
  emb.lines = EMB_LINES.map(([a, b], i) => {
    const m = new THREE.Mesh(q, mat({
      ...ADD, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(...(i < 4 ? [0.80, 0.90, 1.0] : [1.0, 0.40, 0.34])) } },
      vertexShader: `varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uK,uFade; uniform vec3 uC; varying vec2 p; void main(){ if(p.x>uK) discard; float y=abs(p.y*2.-1.); float g=exp(-y*y*60.)+exp(-y*5.)*.28*(1.-y); float h=exp(-pow((p.x-uK)*14.,2.))*(1.-step(.999,uK)); gl_FragColor=vec4(uC*(g*(.62+h*1.6))*uFade,1.); }`
    }));
    m.visible = false; m.renderOrder = 7; m.frustumCulled = false; scene.add(m); return { m, a, b };
  });
}
function placeEmblem(az, el, size) {
  const d = dirFrom(az, el), eye = V3(0, EYE, 0), c = d.clone().multiplyScalar(EMB_R).add(eye);
  const right = V3(0, 1, 0).cross(d).negate().normalize(), up = right.clone().cross(d).normalize();
  const S = Math.tan(size * Math.PI / 360) * EMB_R;
  emb.at = EMB.map(([x, y]) => c.clone().addScaledVector(right, x * S * 0.92).addScaledVector(up, y * S));
  emb.lines.forEach((l) => {
    const p = emb.at[l.a], q = emb.at[l.b], x = q.clone().sub(p), L = x.length(); x.normalize();
    const z = eye.clone().sub(p).normalize(), y = z.clone().cross(x).normalize(); z.crossVectors(x, y);
    l.m.matrixAutoUpdate = false;
    l.m.matrix.makeBasis(x.multiplyScalar(L), y.multiplyScalar(2.6), z).setPosition(p.clone().add(q).multiplyScalar(0.5));
  });
}
const BIRTH = 6.2;                       // yıldızın göğe yükseliş süresi
const tmp = V3(), tmp2 = V3();
function moveStars(t) {
  bstars.forEach((s, i) => {
    const t0 = BREATHS[i][2] + 1.2, k = (t - t0) / BIRTH, vis = t > t0 && t0 >= startedAt - 0.01;
    s.m.visible = vis || (t > t0); if (!s.m.visible) return;
    const e = ss(0, 1, k), to = emb.at[i];
    if (k < 1) {
      tmp.copy(s.from).lerp(to, Math.pow(e, 3.2)); tmp.y += Math.sin(Math.PI * Math.min(1, e)) * mix(0.5, 9, e * e);
      s.m.position.copy(tmp);
    } else s.m.position.copy(to);
    camera.getWorldPosition(tmp2); const dist = s.m.position.distanceTo(tmp2);
    const fin = ss(108, 114, t);
    s.m.scale.setScalar(Math.max(0.16, dist * mix(0.052, 0.040, e)) * (0.75 + 0.5 * s.k) * (1 + fin * 0.35));
    s.m.lookAt(tmp2);
    s.m.material.uniforms.uA.value = ss(0, 0.12, k) * (0.55 + 0.45 * s.k) * (0.92 + 0.08 * Math.sin(t * 1.3 + i * 2)) * (1 + fin * 0.3);
  });
  emb.lines.forEach((l, i) => { const k = ss(0, 1, (t - 108.6 - i * 0.42) / 0.9); l.m.visible = k > 0; l.m.material.uniforms.uK.value = k >= 1 ? 1.001 : k; });
}

// kayan yıldızlar
const METEORS = [[31.5, -58, 40, 26, -14], [58.2, 52, 52, -30, -12], [90.6, -30, 58, 34, -16], [97.2, 8, 60, -36, -10], [112.4, -62, 46, 30, -18], [114.9, 40, 62, -34, -16], [116.6, -10, 66, 30, -20]];
let meteors = [];
function buildMeteors() {
  meteors = METEORS.map((d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat({
      ...ADD, uniforms: { uK: { value: 0 } }, vertexShader: `varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uK,uFade; varying vec2 p; void main(){ float y=abs(p.y*2.-1.); float x=(uK*1.4-p.x)/.42; if(x<0.||x>1.) discard; gl_FragColor=vec4(vec3(.85,.94,1.)*exp(-y*y*26.*(1.+x*3.))*pow(1.-x,2.2)*sin(3.1416*min(uK,1.))*uFade,1.); }`
    }));
    const a = dirFrom(d[1], d[2]).multiplyScalar(700), b = dirFrom(d[1] + d[3], d[2] + d[4]).multiplyScalar(700), x = b.clone().sub(a), L = x.length(); x.normalize();
    const z = a.clone().add(b).negate().normalize(), y = z.clone().cross(x).normalize(); z.crossVectors(x, y);
    m.matrixAutoUpdate = false; m.matrix.makeBasis(x.multiplyScalar(L), y.multiplyScalar(5.5), z).setPosition(a.add(b).multiplyScalar(0.5));
    m.visible = false; m.frustumCulled = false; m.renderOrder = -6; scene.add(m); return { m, t: d[0] };
  });
}

// =====================================================================
//  YAZILAR (VR'da tuval, ekranda HTML)
// =====================================================================
const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 256;
const cx = cv.getContext('2d'), subTex = new THREE.CanvasTexture(cv); subTex.colorSpace = THREE.NoColorSpace; subTex.generateMipmaps = false; subTex.minFilter = THREE.LinearFilter;
const subMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.31), new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: subTex }, a: { value: 0 } },
  vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float a; varying vec2 v; void main(){ vec4 c=texture2D(map,v); gl_FragColor=vec4(c.rgb,c.a*a); }`
}));
subMesh.position.set(0, 0.17, -1.75); subMesh.lookAt(0, EYE, 0); subMesh.renderOrder = 20; subMesh.visible = false;
scene.add(subMesh);
let subText = '', subCue = false, subA = 0;
function drawSub(text, cue) {
  cx.clearRect(0, 0, cv.width, cv.height); cx.textAlign = 'center'; cx.textBaseline = 'middle';
  const lines = []; let size = 62; cx.font = `${size}px Forum, serif`;
  let cur = ''; for (const w of text.split(' ')) { const n = cur ? cur + ' ' + w : w; if (cx.measureText(n).width > 1120 && cur) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur);
  cx.shadowColor = 'rgba(0,0,0,.95)'; cx.shadowBlur = 16;
  cx.fillStyle = cue ? '#b9dcff' : '#f7f4ec';
  lines.forEach((l, i) => { const y = 128 + (i - (lines.length - 1) / 2) * 76; cx.fillText(l, 640, y); cx.fillText(l, 640, y); });
  subTex.needsUpdate = true;
}
const subEl = $('sub');
const HINT_XR = 'Nefes alırken ellerini kaldır, nefes verirken indir.';
const HINT_2D = matchMedia('(pointer:coarse)').matches ? 'Nefes alırken dokun ve tut, verirken bırak.' : 'Nefes alırken fareyi basılı tut, verirken bırak.';
function textAt(t) {
  if (state === 'done') return ['', false];
  if (t > 1.4 && t < 6.5) return [renderer.xr.isPresenting ? HINT_XR : HINT_2D, true];
  for (const [a, b, s] of LINES) if (t >= a - 0.12 && t < b + 0.75) return [s, false];
  for (const [a, b, c, d] of BREATHS) { if (t >= a && t < b) return ['nefes al…', true]; if (t >= c && t < d - 0.8) return ['nefes ver…', true]; }
  return ['', false];
}
function updateSub(t, dt) {
  const [s, cue] = state === 'play' ? textAt(t) : endMsg();
  const xr = renderer.xr.isPresenting;
  if (s !== subText) {
    subA = Math.max(0, subA - dt * 3.2);
    if (subA === 0) { subText = s; subCue = cue; if (s) { drawSub(s, cue); subEl.textContent = s; subEl.classList.toggle('cue', cue); } }
  } else subA = s ? Math.min(1, subA + dt * 2.4) : 0;
  const a = subText ? subA : 0;
  subMesh.visible = xr && a > 0.01; subMesh.material.uniforms.a.value = a * (subCue ? 0.85 : 1);
  subEl.style.opacity = xr || !subText || subText !== s ? 0 : 1;
}
const endMsg = () => (state === 'done' && renderer.xr.isPresenting ? ['9 nefes, 9 yıldız. Tekrar başlamak için parmaklarını birleştir ya da tetiğe bas.', false] : ['', false]);

// =====================================================================
//  ELLER ve nefes uyumu
// =====================================================================
const hands = [];
function buildHands() {
  for (let i = 0; i < 2; i++) {
    const h = renderer.xr.getHand(i), c = renderer.xr.getController(i); rig.add(h, c);
    const n = 25, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3).fill(-99);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(g, mat({
      ...ADD, vertexShader: `uniform float uPx,uBreath; void main(){ vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=uPx*clamp((5.4+1.8*uBreath)/max(-q.z,.12),2.,38.); }`,
      fragmentShader: `uniform vec3 uGlow; uniform float uGold,uFade,uBreath; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; vec3 g=mix(uGlow,vec3(1.,.80,.48),uGold); gl_FragColor=vec4((g*(exp(-r*3.5)*.5+.10*(1.-r))+vec3(1.)*exp(-r*18.)*.55)*(.55+.45*uBreath)*uFade,1.); }`
    }));
    pts.frustumCulled = false; pts.renderOrder = 10; scene.add(pts);
    const orb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), starMat()); orb.visible = false; orb.renderOrder = 11; scene.add(orb);
    c.addEventListener('selectstart', () => press(i, true)); c.addEventListener('selectend', () => press(i, false));
    c.addEventListener('connected', (e) => { hands[i].src = e.data; }); c.addEventListener('disconnected', () => { hands[i].src = null; });
    hands.push({ h, c, pts, pos, orb, p: V3(0, -9, 0), on: false, src: null });
  }
}
let holding = 0; // basılı tutma: tetik, çimdik, fare, dokunma, boşluk
const held = new Set();
function press(id, on) {
  on ? held.add(id) : held.delete(id); holding = held.size ? 1 : 0;
  if (on && state === 'done' && doneFor > 2.5 && renderer.xr.isPresenting) begin();
}
function updateHands() {
  const xr = renderer.xr.isPresenting; let n = 0; tmp.set(0, 0, 0);
  hands.forEach((H, i) => {
    H.on = false;
    const w = H.h.joints && H.h.joints.wrist;
    if (xr && w && w.visible !== false && H.h.visible) {
      let j = 0; for (const k in H.h.joints) { const q = H.h.joints[k]; q.getWorldPosition(tmp2); if (j < 25) H.pos.set([tmp2.x, tmp2.y, tmp2.z], j * 3); j++; }
      const palm = H.h.joints['middle-finger-metacarpal'] || w; palm.getWorldPosition(H.p); H.on = true; H.pts.geometry.attributes.position.needsUpdate = true; H.pts.visible = true; H.orb.visible = false;
    } else {
      H.pts.visible = false;
      if (xr && H.src && H.c.visible) { H.c.getWorldPosition(H.p); H.on = true; H.orb.visible = true; H.orb.position.copy(H.p); H.orb.scale.setScalar(0.17 + 0.07 * U.uBreath.value); H.orb.quaternion.copy(camera.getWorldQuaternion(qA)); H.orb.material.uniforms.uA.value = 0.8; H.orb.material.uniforms.uC.value.setRGB(0.6, 0.82, 1.0); } else H.orb.visible = false;
    }
    if (H.on) { tmp.add(H.p); n++; } else H.p.set(0, -9, 0);
  });
  U.uHL.value.copy(hands[0].p); U.uHR.value.copy(hands[1].p);
  if (n) U.uHeart.value.copy(tmp.multiplyScalar(1 / n)); else U.uHeart.value.set(0, 0.62, -0.75);
  return n ? U.uHeart.value.y : null;
}
// uyum: eller nefesle birlikte kalkıp iniyor mu, ya da nefeste basılı tutuluyor mu (0..1)
const score = { i: -1, y0: null, y1: null, y2: null, hold: 0, n: 0, k: 0 };
function updateScore(t, y, dt) {
  const i = BREATHS.findIndex((b) => t >= b[0] && t < b[3]);
  if (i !== score.i) { score.i = i; score.y0 = y; score.y1 = score.y2 = null; score.hold = score.n = 0; score.sent = false; }
  if (i < 0) return;
  const [a, b, c, d] = BREATHS[i], inh = t < (b + c) / 2;
  score.n += dt; score.hold += (holding ? (inh ? 1 : -1) : (inh ? -0.25 : 0.6)) * dt;
  if (y !== null) { if (inh) score.y1 = Math.max(score.y1 ?? y, y); else score.y2 = Math.min(score.y2 ?? y, y); }
  const up = score.y0 !== null && score.y1 !== null ? clamp((score.y1 - score.y0) / 0.16) : 0;
  const down = score.y1 !== null && score.y2 !== null ? clamp((score.y1 - score.y2) / 0.14) : 0;
  score.k = Math.max(up * 0.6 + down * 0.4, clamp(score.hold / Math.max(1.2, score.n) * 1.25));
  const s = bstars[i], t0 = c + 1.2;
  if (t < t0) s.from.copy(U.uHeart.value); else if (t < d) s.k = Math.max(0.35, score.k);
}

// =====================================================================
//  SES
// =====================================================================
let ac, buffers = null, nodes = [], panner, t0Audio = 0;
async function loadAudio() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const get = (n) => bin(n).then((b) => ac.decodeAudioData(b));
  buffers = await Promise.all([get('music.mp3'), get('voice-tr.mp3')]);
}
function playAudio(at) {
  stopAudio();
  const when = ac.currentTime + 0.12; t0Audio = when - at;
  const src = (b, out) => { const s = ac.createBufferSource(); s.buffer = b; s.connect(out); s.start(when, at); nodes.push(s); };
  const gm = ac.createGain(); gm.gain.value = 0.95; gm.connect(ac.destination);
  // ses Albamen'in olduğu yerden gelir; doğrudan kanal anlaşılırlığı korur
  panner = ac.createPanner(); panner.panningModel = 'HRTF'; panner.distanceModel = 'linear'; panner.rolloffFactor = 0;
  const gp = ac.createGain(), gd = ac.createGain(); gp.gain.value = 0.85; gd.gain.value = 0.38; gp.connect(panner); panner.connect(ac.destination); gd.connect(ac.destination);
  src(buffers[0], gm); src(buffers[1], gp); const v = nodes[1]; v.connect(gd);
}
function stopAudio() { nodes.forEach((n) => { try { n.stop(); n.disconnect(); } catch (e) { /* zaten durmuş */ } }); nodes = []; }
const setPos = (o, x, y, z) => { if (o.positionX) { o.positionX.value = x; o.positionY.value = y; o.positionZ.value = z; } else o.setPosition(x, y, z); };
const fwd = V3(), upv = V3();
function updateListener() {
  if (!panner) return;
  const l = ac.listener; camera.getWorldPosition(tmp); camera.getWorldQuaternion(qA); fwd.set(0, 0, -1).applyQuaternion(qA); upv.set(0, 1, 0).applyQuaternion(qA);
  setPos(l, tmp.x, tmp.y, tmp.z); setPos(panner, 0.1, 1.2 + U.uLev.value, FIG_Z);
  if (l.forwardX) { l.forwardX.value = fwd.x; l.forwardY.value = fwd.y; l.forwardZ.value = fwd.z; l.upX.value = upv.x; l.upY.value = upv.y; l.upZ.value = upv.z; } else l.setOrientation(fwd.x, fwd.y, fwd.z, upv.x, upv.y, upv.z);
}

// =====================================================================
//  AKIŞ
// =====================================================================
let state = 'idle', T = 0, startedAt = 0, doneFor = 0, clockIdle = 0, manual = null, paused = false, wake = null;
const FREE_UNTIL = 62.9;                 // ilk dört nefes herkese açık, devamı giriş yapanlar için
let full = !window.AlbaAccess, asking = false, stopVR = false;
const checkAccess = () => { if (!full) AlbaAccess.can('game-moon').then((ok) => { full = full || ok; }); };
checkAccess();
async function endOfFree() {
  if (asking) return; asking = true;
  setPaused(true);
  if (renderer.xr.isPresenting) { stopVR = true; await renderer.xr.getSession().end().catch(() => {}); }
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  const ok = await AlbaAccess.require('game-moon', { lang: 'tr', name: "Ay'da Meditasyon VR", text: 'İlk dört nefes herkese açık. Yolculuğun devamı Alba Space hesabı olanlar için ücretsiz.' });
  asking = false; full = ok; const vr = stopVR; stopVR = false;
  if (!ok || vr) { ac.resume(); paused = false; toStart(); } else setPaused(false);
}
function begin(at = 0) {
  checkAccess();
  state = 'play'; startedAt = at; T = at; doneFor = 0; paused = false; held.clear(); holding = 0;
  bstars.forEach((s) => { s.k = 0.6; s.from.set(0, 0.62, -0.75); }); score.i = -1; subA = 0; subText = '';
  ac.resume(); playAudio(at);
  $('end').hidden = true; $('start').classList.add('off'); $('start').inert = true; $('hud').hidden = renderer.xr.isPresenting; $('pause').textContent = 'Duraklat';
  view.yaw = view.pitch = view.ty = view.tp = 0; place();
  navigator.wakeLock?.request('screen').then((w) => { wake = w; }).catch(() => {});
}
function finish() {
  state = 'done'; doneFor = 0; $('hud').hidden = true; $('end').hidden = renderer.xr.isPresenting; wake?.release().catch(() => {}); wake = null;
}
function toStart() {
  state = 'idle'; clockIdle = 0; place(); stopAudio(); $('end').hidden = true; $('hud').hidden = true; $('start').classList.remove('off'); $('start').inert = false; subEl.style.opacity = 0; wake?.release().catch(() => {}); wake = null;
}
function setPaused(p) { if (state !== 'play') return; paused = p; p ? ac.suspend() : ac.resume(); $('pause').textContent = p ? 'Devam et' : 'Duraklat'; }

function breathAt(t) {
  for (const [a, b, c, d] of BREATHS) { if (t >= a && t < b) return ss(a, b, t); if (t >= b && t < c) return 1; if (t >= c && t < d) return 1 - ss(c, d, t); }
  return 0;
}
function director(t, dt) {
  const idle = state === 'idle', done = state === 'done';
  let b = breathAt(t); const calm = 0.5 + 0.5 * Math.sin(clockIdle * 0.62 - 1.57);
  if (idle || done) b = calm * 0.8; else if (t < BREATHS[0][0] - 0.5) b = Math.max(b, 0.45 * calm * ss(1, 4, t) * (1 - ss(19, 22, t)));
  U.uBreath.value = b;
  U.uT.value = clockIdle;
  U.uFade.value = idle ? ss(0, 1.6, clockIdle) : done ? 1 : ss(0, 3.8, t - startedAt);
  U.uGold.value = done ? 0.8 : idle ? 0 : ss(92, 99, t);
  U.uSky.value = 1 + (idle ? 0 : done ? 0.18 : 0.42 * ss(81, 87, t) * (1 - ss(97, 106, t)) + 0.18 * ss(97, 106, t));
  U.uDust.value = idle ? 0.25 : done ? 0.7 : mix(0.2, 0.45, ss(10, 40, t)) + 0.55 * ss(81, 88, t);
  U.uHome.value = done || idle ? 0 : ss(76, 78.5, t) * (1 - ss(90, 95, t));
  const lev = idle ? 0.30 : done ? 0.36 : mix(0.045, 0.36, ss(14, 62, t));
  U.uLev.value = lev + (b - 0.4) * 0.022 + Math.sin(clockIdle * 0.45) * 0.008 * ss(0.1, 0.3, lev);
  fig.position.y = U.uLev.value;
  halo.position.y = 0.86 + U.uLev.value; halo.material.uniforms.uOn.value = idle ? 0.7 : done ? 0.75 : ss(17, 24, t);
  let r = 0, ra = 0; if (!idle && !done) for (const q of BREATHS) if (t >= q[2] && t < q[2] + 6.5) { const k = (t - q[2]) / 6.5; r = 0.3 + 7.5 * k; ra = Math.sin(Math.PI * Math.pow(k, 0.55)) * 0.9 * (1 - k * 0.6); }
  U.uRip.value.set(r, ra);
  moveFloaters(clockIdle, idle ? 0 : done ? 0.55 : ss(79, 91, t) * (1 - 0.45 * ss(106, 118, t)));
  spinEarth(idle ? 78 : done ? DURATION : t);
  if (idle) { bstars.forEach((s) => { s.m.visible = false; }); emb.lines.forEach((l) => { l.m.visible = false; }); } else moveStars(done ? DURATION : t);
  meteors.forEach((m) => { const k = (t - m.t) / 1.25; m.m.visible = !idle && k > 0 && k < 1; m.m.material.uniforms.uK.value = k; });
  const y = updateHands(); if (state === 'play') updateScore(t, y, dt);
}

// ---------- ekran modu: bakış ----------
const view = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
let portrait = false;
function layout() {
  const w = innerWidth, h = innerHeight; camera.aspect = w / h; portrait = w / h < 0.95;
  camera.fov = portrait ? 74 : clamp(58 / Math.max(0.9, Math.min(1.25, w / h)) * 1.12, 48, 66); camera.updateProjectionMatrix();
  if (!renderer.xr.isPresenting) renderer.setSize(w, h);
  place();
}
function place() {
  const xr = renderer.xr.isPresenting;
  if (!xr && portrait) { placeEarth(8, state === 'idle' ? 27 : 34); placeEmblem(-16, 29, 14.5); } else { placeEarth(xr ? 29 : state === 'idle' ? 20.5 : 27, xr ? 21 : state === 'idle' ? 19 : 17.5); placeEmblem(xr ? -34 : -30, xr ? 27 : 20, xr ? 21 : 16.5); }
}
function flatCamera(t, dt) {
  view.yaw += (view.ty - view.yaw) * Math.min(1, dt * 5); view.pitch += (view.tp - view.pitch) * Math.min(1, dt * 5);
  const f = state === 'done' ? 1 : state === 'play' ? ss(105, 114, t) : 0;
  const by = portrait ? 0 : state === 'idle' ? 0.27 : 0.10 , bp = portrait ? (state === 'idle' ? 0.02 : 0.17) : 0.085;
  const ay = portrait ? 0.13 : 0.20, ap = portrait ? 0.26 : 0.13;
  const yaw = mix(portrait ? 0 : -by, ay, f), pit = mix(bp, ap, f);
  camera.position.set(Math.sin(clockIdle * 0.13) * 0.05, EYE + Math.sin(clockIdle * 0.17) * 0.02, 0);
  camera.rotation.set(pit + view.pitch, (state === 'idle' && !portrait ? 0.12 : yaw) + view.yaw, 0, 'YXZ');
}

// ---------- VR: oturuş hizası ----------
let align = 0; const e = new THREE.Euler();
function alignRig() {                   // başın yönünü ve yüksekliğini sahneye oturtur
  const c = renderer.xr.getCamera(); if (!c.matrix) return;
  camera.updateMatrixWorld(true); tmp.setFromMatrixPosition(camera.matrix); if (tmp.lengthSq() < 1e-6) return;
  e.setFromQuaternion(qA.setFromRotationMatrix(camera.matrix), 'YXZ');
  rig.rotation.set(0, -e.y, 0); tmp.applyAxisAngle(V3(0, 1, 0), -e.y); rig.position.set(-tmp.x, EYE - tmp.y, -tmp.z); rig.updateMatrixWorld(true);
}

// ---------- döngü ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  if (!paused) clockIdle += dt;
  if (manual !== null) { T = manual; } else if (state === 'play') { T = clamp(ac.currentTime - t0Audio, startedAt, DURATION); if (!full && !asking && T >= FREE_UNTIL) endOfFree(); else if (T >= DURATION - 0.02) finish(); } else if (state === 'done') doneFor += dt;
  const xr = renderer.xr.isPresenting;
  U.uPx.value = xr ? 1.35 : renderer.getPixelRatio() * innerHeight / 900;
  if (align > 0 && --align === 0) alignRig();
  if (!xr) flatCamera(T, dt);
  director(state === 'done' ? DURATION : T, dt); updateSub(T, dt); updateListener();
  renderer.render(scene, camera);
}

// ---------- VR oturumu ----------
async function enterVR() {
  $('vr').disabled = true;
  try {
    ac.resume();
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] });
    s.addEventListener('end', () => { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); hands.forEach((H) => { H.src = null; }); if (!stopVR) toStart(); setTimeout(layout, 50); });
    s.addEventListener('visibilitychange', () => { if (state === 'play') setPaused(s.visibilityState === 'hidden'); });
    await renderer.xr.setSession(s); renderer.xr.setFoveation(0.8);
    renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { align = 3; });
    place(); align = 12; begin();
  } catch (err) { $('foot').textContent = 'VR açılamadı. Gözlüğü takıp yeniden dene.'; console.error(err); }
  $('vr').disabled = false;
}

// ---------- arayüz ----------
$('vr').onclick = enterVR;
$('here').onclick = () => { if (matchMedia('(pointer:coarse)').matches) document.documentElement.requestFullscreen?.().catch(() => {}); begin(); };
$('again').onclick = () => begin();
$('pause').onclick = () => setPaused(!paused);
$('quit').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); ac.resume(); paused = false; toStart(); };
const cvs = renderer.domElement; let drag = null;
cvs.addEventListener('pointerdown', (ev) => { drag = [ev.clientX, ev.clientY, view.ty, view.tp]; cvs.setPointerCapture(ev.pointerId); press('p', true); });
cvs.addEventListener('pointermove', (ev) => { if (!drag) return; const k = 2.2 / innerHeight; view.ty = drag[2] + (ev.clientX - drag[0]) * k; view.tp = clamp(drag[3] + (ev.clientY - drag[1]) * k, -0.7, 0.9); });
for (const n of ['pointerup', 'pointercancel']) cvs.addEventListener(n, () => { drag = null; press('p', false); });
addEventListener('keydown', (ev) => { if (ev.code === 'Space' && state === 'play') { ev.preventDefault(); press('k', true); } if (ev.code === 'Escape' && state === 'play') setPaused(!paused); });
addEventListener('keyup', (ev) => { if (ev.code === 'Space') press('k', false); });
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { if (!renderer.xr.isPresenting && document.hidden) setPaused(true); });

(async function main() {
  try {
    const cl = THREE.ClampToEdgeWrapping;
    const [sky, stars, day, aux, gb, gm, grain, shadow, rocks, ab, am] = await Promise.all([
      tex('sky.jpg', { noMip: true }), bin('stars.bin'), tex('earth.jpg', { aniso: 4 }), tex('earth-aux.jpg', { aniso: 4 }), bin('ground.bin'), tex('ground.jpg', { aniso: 8 }),
      tex('grain.jpg', { wrap: THREE.RepeatWrapping, aniso: 4 }), tex('shadow.png', { wrap: cl }), step(fetch(A + 'rocks.json').then((r) => r.json())), bin('albamen.bin'), tex('albamen.webp', { wrap: cl, aniso: 4 }),
      loadAudio(), step(document.fonts.load('40px Forum', 'ığşİ Nefes'))
    ]);
    buildSky(sky); buildStars(stars); buildEarth(day, aux); buildGround(gb, gm, grain, shadow); buildRocks(rocks, grain);
    buildHalo(); buildAlbamen(ab, am); buildDust(); buildEmblem(); buildMeteors(); buildHands();
    layout(); renderer.compile(scene, camera); ready = true;
    renderer.setAnimationLoop(frame);
    const here = $('here'); here.textContent = 'Burada başla'; here.disabled = false;
    const vrOk = navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
    if (vrOk) { $('vr').hidden = false; $('vr').disabled = false; here.classList.add('alt'); } else {
      $('how').textContent = matchMedia('(pointer:coarse)').matches ? 'Nefes alırken ekrana dokunup tut, verirken bırak. Her nefes gökyüzünde bir yıldız yakar.' : 'Nefes alırken fareyi basılı tut, verirken bırak. Her nefes gökyüzünde bir yıldız yakar.';
      $('foot').textContent = 'VR için bu sayfayı Meta Quest tarayıcısında aç.';
    }
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready;
      if (vrOk) $('foot').textContent = 'Çevrimdışı kullanıma hazır.';
    }
  } catch (err) { console.error(err); $('here').textContent = 'Yüklenemedi'; $('foot').textContent = 'Bağlantını kontrol edip sayfayı yenile.'; }
})();

// test için: belirli bir ana git
window.__moon = { begin, enterVR, seek: (t) => { manual = t; }, get state() { return state; }, get t() { return T; }, stars: () => bstars.map((s) => +s.k.toFixed(2)), info: () => renderer.info.render, stop: () => renderer.setAnimationLoop(null), draw: (t, dt = 0.016) => { manual = t; if (state !== 'play') { state = 'play'; startedAt = 0; place(); $('start').classList.add('off'); $('start').style.opacity = 0; } last = performance.now() - dt * 1000; clockIdle = t; frame(performance.now()); }, idle: () => { state = 'idle'; manual = null; clockIdle = 9; last = performance.now(); frame(last); } };

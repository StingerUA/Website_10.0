/* ALBA robot dog: live 3D demo for /apps/go2-control.html (TR / EN / RU).
 *
 * The follow logic repeats the Android app (repo "dog", app.js → startLoop):
 *   cube left or right of centre  → turn on the spot
 *   cube in the centre            → walk forward
 *   cube closer than 95 cm        → stop
 *   cube not visible              → stop and wait
 * Flips are the three commands of the app: back, left side, front.
 * The robot itself is an original model drawn here, it is not a copy of a real product.
 *
 * Axes: x forward, y up, z to the robot's right. Units are metres.
 */
import * as THREE from '/assets/vendor/three/three.module.min.js';

const root = document.getElementById('dog-demo');
const canvas = root && root.querySelector('canvas');
if (canvas) start().catch((e) => { console.warn('[robot-dog]', e); root.classList.add('is-static'); });

async function start() {
  const T = JSON.parse(document.getElementById('dog-demo-text').textContent);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b1a2b, 4.2, 10.5);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  scene.environment = studio(renderer);

  const key = new THREE.DirectionalLight(0xfff3e2, 2.7);
  key.position.set(-2.2, 4.6, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 11 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x70e6d2, 2.2);
  rim.position.set(3, 2, -4);
  scene.add(rim);

  /* ── floor with metre rings ── */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 72), new THREE.MeshStandardMaterial({ color: 0x17324d, roughness: 0.78, metalness: 0.05, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  for (let r = 1; r < 9; r++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.006, r + 0.006, 160), new THREE.MeshBasicMaterial({ color: 0x70e6d2, transparent: true, opacity: 0.13, fog: true }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);
  }

  const dog = buildDog();
  scene.add(dog.group);

  /* ── QR cube and its 95 cm stop line ── */
  const cube = new THREE.Group();
  const qr = await new THREE.TextureLoader().loadAsync(root.dataset.qr);
  qr.colorSpace = THREE.SRGBColorSpace;
  qr.magFilter = THREE.NearestFilter;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ map: qr, roughness: 0.55 }));
  box.position.y = 0.1;
  box.castShadow = box.receiveShadow = true;
  const stopLine = new THREE.Mesh(new THREE.RingGeometry(0.937, 0.95, 120), new THREE.MeshBasicMaterial({ color: 0xffcb4d, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  stopLine.rotation.x = -Math.PI / 2;
  stopLine.position.y = 0.004;
  cube.add(box, stopLine);
  cube.position.set(1.75, 0, 0.35);
  scene.add(cube);
  const goal = cube.position.clone();

  /* ── state ── */
  const S = { mode: still ? 'idle' : 'follow', x: -0.55, z: 0, yaw: -0.15, gait: 0, speed: 0, turn: 0, flip: null, flipT: 0, auto: !still, hold: '', said: '' };
  const say = (k) => { if (S.said !== k) { S.said = k; root.querySelector('[data-say]').textContent = T[k]; root.dataset.state = k; } };
  const buttons = [...root.querySelectorAll('[data-act]')];
  const paint = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.act === 'follow' && S.mode === 'follow') || (S.flip && b.dataset.act === S.flip))));

  function act(name) {
    S.auto = false;
    if (name === 'stop') { S.mode = 'idle'; S.hold = ''; if (!S.flip) say('stopped'); }
    else if (name === 'follow') { S.mode = S.mode === 'follow' ? 'idle' : 'follow'; if (S.mode === 'idle') say('stopped'); }
    else if (!S.flip) { S.mode = 'idle'; S.hold = ''; S.flip = name; S.flipT = 0; say(name); }
    paint(); kick();
  }
  buttons.forEach((b) => b.addEventListener('click', () => act(b.dataset.act)));
  root.querySelectorAll('[data-dir]').forEach((b) => {
    const off = () => { if (S.hold === b.dataset.dir) S.hold = ''; };
    const on = () => { S.auto = false; S.mode = 'manual'; S.hold = b.dataset.dir; paint(); kick(); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); on(); });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => b.addEventListener(n, off));
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); on(); } });
    b.addEventListener('keyup', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  /* ── tap or drag on the floor moves the cube ── */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ptr = new THREE.Vector2();
  let down = null;
  const place = (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    if (hit.length() > 2.2) hit.setLength(2.2);
    S.auto = false; goal.copy(hit);
    if (S.mode !== 'follow' && !S.flip) { S.mode = 'follow'; paint(); }
    kick();
  };
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') { canvas.setPointerCapture(e.pointerId); place(e); } });
  canvas.addEventListener('pointermove', (e) => { if (down && e.pointerType === 'mouse') place(e); });
  canvas.addEventListener('pointerup', (e) => { if (down && e.pointerType !== 'mouse' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12) place(e); down = null; });
  canvas.addEventListener('pointercancel', () => { down = null; });

  /* ── simulation ── */
  const FLIP_LEN = 2.1;
  const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const look = new THREE.Vector3(), eye = new THREE.Vector3();
  let clock = 0;

  function step(dt) {
    clock += dt;
    if (S.auto) { const a = clock * 0.34; goal.set(1.4 * Math.cos(a) + 0.1, 0, 0.95 * Math.sin(a)); }
    cube.position.lerp(goal, 1 - Math.exp(-dt * 9));
    box.rotation.y += dt * 0.25;

    let v = 0, w = 0;
    if (S.flip) {
      S.flipT += dt;
      if (S.flipT >= FLIP_LEN) { S.flip = null; say('landed'); paint(); }
    } else if (S.mode === 'follow') {
      const dx = cube.position.x - S.x, dz = cube.position.z - S.z;
      const off = wrap(Math.atan2(-dz, dx) - S.yaw), dist = Math.hypot(dx, dz) - 0.36; // from the nose
      if (Math.abs(off) > 0.95 && !S.auto) say('lost');
      else if (dist <= 0.95 && Math.abs(off) < 0.16) say('near');
      else if (Math.abs(off) > 0.16) { w = Math.sign(off) * Math.min(1.5, 0.35 + Math.abs(off) * 2); if (S.auto && dist > 0.95) v = 0.3; say(off > 0 ? 'left' : 'right'); }
      else { v = Math.min(0.75, 0.25 + (dist - 0.95) * 1.4); w = off * 1.6; say('forward'); }
    } else if (S.mode === 'manual') {
      if (S.hold === 'up') v = 0.65;
      if (S.hold === 'down') v = -0.45;
      if (S.hold === 'left') w = 1.3;
      if (S.hold === 'right') w = -1.3;
      say({ up: 'forward', down: 'back', left: 'left', right: 'right' }[S.hold] || 'ready');
    }
    const k = 1 - Math.exp(-dt * 9);
    S.speed += (v - S.speed) * k; S.turn += (w - S.turn) * k;
    S.yaw += S.turn * dt;
    S.x += Math.cos(S.yaw) * S.speed * dt; S.z -= Math.sin(S.yaw) * S.speed * dt;
    const far = Math.hypot(S.x, S.z); if (far > 1.9) { S.x *= 1.9 / far; S.z *= 1.9 / far; }
    pose(dt);

    // camera keeps the robot and the cube in view
    const narrow = camera.aspect < 0.95;
    look.lerp(hit.set(S.x * 0.55 + cube.position.x * 0.22, narrow ? 0.3 : 0.27, S.z * 0.55 + cube.position.z * 0.22), 1 - Math.exp(-dt * 2.2));
    eye.set(look.x * 0.7 + (narrow ? 0.7 : 0.8), narrow ? 1.35 : 1.08, look.z * 0.7 + (narrow ? 3.7 : 3.05));
    camera.position.lerp(eye, 1 - Math.exp(-dt * 2.2));
    camera.lookAt(look.x + shift(), look.y, look.z);
    key.position.set(S.x - 2.2, 4.6, S.z + 2.6); key.target.position.set(S.x, 0, S.z);
  }
  // on wide screens the copy sits on the left, so the action moves right
  const shift = () => (camera.aspect > 1.35 ? -0.5 : 0);

  function pose(dt) {
    const move = Math.min(1, Math.abs(S.speed) / 0.5 + Math.abs(S.turn) / 1.6);
    S.gait += dt * (move > 0.04 ? 2.25 : 0);
    let h = 0.3 + (1 - move) * Math.sin(clock * 1.7) * 0.004 + move * Math.abs(Math.sin(S.gait * Math.PI * 2)) * 0.008;
    let y = 0, pitch = 0, roll = 0, tuck = 0, slip = 0;
    if (S.flip) {
      const t = S.flipT, up = 0.62, down = 1.24;
      h = 0.3 - 0.13 * ease(0, 0.45, t) + 0.2 * ease(0.47, up, t) - 0.07 * ease(up, up + 0.1, t);
      if (t > down) h = 0.3 - 0.13 * Math.exp(-(t - down) * 5) * Math.cos((t - down) * 9);
      const a = Math.min(1, Math.max(0, (t - up) / (down - up)));
      y = 4 * 0.5 * a * (1 - a);
      const turn = 2 * Math.PI * (0.35 * a + 0.65 * ease(0, 1, a));
      tuck = ease(up, up + 0.14, t) * (1 - ease(down - 0.16, down, t));
      const lean = 0.2 * ease(0.1, 0.45, t) * (1 - ease(0.47, up, t));
      if (S.flip === 'back') { pitch = turn + lean; slip = 0; }
      if (S.flip === 'front') { pitch = -turn - lean; slip = 0; }
      if (S.flip === 'side') { roll = -turn - lean * 0.6; slip = -0.35 * ease(up, down, t); }
      if (t >= FLIP_LEN - dt * 1.5 && S.flip === 'side') { S.x += -Math.sin(S.yaw) * 0.35; S.z += -Math.cos(S.yaw) * 0.35; slip = 0; }
    }
    const g = dog.group;
    g.position.set(S.x - Math.sin(S.yaw) * -slip, h + y, S.z + Math.cos(S.yaw) * slip);
    g.rotation.set(roll, S.yaw, pitch, 'YZX');
    dog.legs.forEach((leg, i) => {
      const ph = (S.gait + (i === 0 || i === 3 ? 0 : 0.5)) % 1;
      const sw = ph < 0.42, q = sw ? ph / 0.42 : (ph - 0.42) / 0.58;
      const sweep = sw ? -1 + 2 * (q * q * (3 - 2 * q)) : 1 - 2 * q;
      const stepX = (S.speed * 0.13 + S.turn * leg.side * 0.012) * sweep;
      const lift = sw ? Math.sin(q * Math.PI) * 0.06 * move : 0;
      const spread = S.turn * leg.end * 0.02 * sweep;
      let fx = -0.02 + stepX, fy = -h + 0.024 + lift;
      if (tuck) { fx += (0.02 * leg.end - fx) * tuck; fy += (-0.17 - fy) * tuck; }
      solve(leg, fx, fy, spread);
    });
  }

  /* ── loop: runs only while the demo is on screen ── */
  let seen = true, raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    step(dt); renderer.render(scene, camera);
    if (seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = camera.aspect < 0.95 ? 30 : 32; camera.updateProjectionMatrix();
  }
  size(); new ResizeObserver(() => { size(); renderer.render(scene, camera); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  for (let i = 0; i < 90; i++) step(1 / 30);
  if (still) say('ready');
  paint(); root.classList.add('is-ready'); kick();
  window.__dog = { S, act, step, goal, scene, camera, draw: () => renderer.render(scene, camera), stop: () => { seen = false; cancelAnimationFrame(raf); raf = 0; } };
}

/* two-bone leg: the knee points backwards */
function solve(leg, x, y, z) {
  const A = 0.2, B = 0.2;
  const d = Math.min(A + B - 0.002, Math.max(0.09, Math.hypot(x, y)));
  const hip = Math.atan2(x, -y) - Math.acos(Math.min(1, (A * A + d * d - B * B) / (2 * A * d)));
  leg.hip.rotation.set(Math.atan2(z, -y) * -1, 0, 0);
  leg.thigh.rotation.z = hip;
  leg.knee.rotation.z = Math.PI - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - d * d) / (2 * A * B))));
}

function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b1a2c, side: THREE.BackSide })));
  const panel = (x, y, z, w, h, c, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(0, 13, 0, 14, 10, 0xffffff, 3.2); panel(-13, 5, 5, 6, 14, 0xffffff, 2.4); panel(13, 4, -3, 5, 14, 0x70e6d2, 2.2); panel(2, 4, 15, 12, 3, 0xffffff, 2);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03).texture; pm.dispose();
  return t;
}

/* bevelled slab: a rounded outline in the x–y plane, extruded along z */
function slab(w, h, d, r, bevel = 0.012) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 10 });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}

function buildDog() {
  const mat = (o) => new THREE.MeshStandardMaterial(o);
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xe9eef5, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const dark = mat({ color: 0x1a222d, roughness: 0.46, metalness: 0.35 });
  const metal = mat({ color: 0x8d9aa9, roughness: 0.3, metalness: 0.9 });
  const rubber = mat({ color: 0x0c1016, roughness: 0.9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x05080d, roughness: 0.08, clearcoat: 1 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x70e6d2 });
  const group = new THREE.Group();
  const add = (geo, m, x, y, z, parent = group) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = m !== glow; parent.add(o); return o; };

  // trunk
  add(slab(0.5, 0.115, 0.15, 0.045), dark, 0, 0.005, 0);
  add(slab(0.43, 0.06, 0.182, 0.028), shell, -0.012, 0.052, 0);
  add(slab(0.2, 0.034, 0.12, 0.015), dark, -0.06, 0.09, 0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.26, 0.006, 0.002), glow, -0.02, 0.026, s * 0.0915);
  // sensor puck
  add(new THREE.CylinderGeometry(0.036, 0.04, 0.03, 40), dark, 0.13, 0.098, 0);
  add(new THREE.CylinderGeometry(0.0365, 0.0365, 0.006, 40), glow, 0.13, 0.104, 0);
  // head
  const head = new THREE.Group(); head.position.set(0.292, 0.045, 0); group.add(head);
  add(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 24).rotateX(Math.PI / 2), metal, -0.045, -0.01, 0, head);
  add(slab(0.115, 0.094, 0.142, 0.036), shell, 0.01, 0.006, 0, head);
  add(slab(0.03, 0.062, 0.118, 0.014, 0.006), glass, 0.062, 0.004, 0, head);
  for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.0055, 0.022, 6, 12).rotateX(Math.PI / 2), glow, 0.0775, 0.013, s * 0.033, head);
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 24).rotateZ(Math.PI / 2), metal, 0.077, -0.012, 0, head);

  // name on both sides
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d'); g.font = '700 74px "Unbounded Alba", "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a222d'; g.fillText('ALBA', 256, 52);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.032), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5 })); p.position.set(-0.02, 0.054, s * 0.0918); if (s < 0) p.rotation.y = Math.PI; group.add(p); }

  // legs: front-left, front-right, back-left, back-right
  const legs = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([end, side]) => {
    const hip = new THREE.Group(); hip.position.set(end * 0.188, 0, side * 0.076); group.add(hip);
    add(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 36).rotateX(Math.PI / 2), dark, 0, 0, side * 0.012, hip);
    const thigh = new THREE.Group(); thigh.position.z = side * 0.062; hip.add(thigh);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.044, 40).rotateX(Math.PI / 2), shell, 0, 0, 0, thigh);
    add(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 32).rotateX(Math.PI / 2), metal, 0, 0, side * 0.002, thigh);
    add(slab(0.062, 0.2, 0.036, 0.03, 0.01), shell, 0, -0.1, 0, thigh);
    const knee = new THREE.Group(); knee.position.y = -0.2; thigh.add(knee);
    add(new THREE.CylinderGeometry(0.029, 0.029, 0.042, 32).rotateX(Math.PI / 2), dark, 0, 0, 0, knee);
    add(new THREE.CylinderGeometry(0.0165, 0.012, 0.17, 20), dark, 0, -0.095, 0, knee);
    add(new THREE.SphereGeometry(0.0235, 24, 18), rubber, 0, -0.2, 0, knee);
    return { hip, thigh, knee, end, side };
  });
  return { group, legs };
}

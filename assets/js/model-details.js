/*!
 * AlbaSpace — "Parts / Detaylar / Детали" exploded-view viewer for model pages.
 * Adds a button under <model-viewer data-model-name="..."> when /assets/models/details/<name>.json exists.
 * Opens a full-screen three.js view of the SAME .glb: animated disassembly, part list, click to
 * isolate and zoom, trilingual descriptions. Does not touch the page text, audio or model URL.
 */
(function () {
  'use strict';
  if (window.__albaModelDetails) return; window.__albaModelDetails = true;
  // Parts mode now lives inside the AlbaSpace viewer (alba-viewer.js) and is open by default.
  if (window.__albaViewer || document.querySelector('script[src*="/assets/js/alba-viewer.js"]')) return;

  var THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  var EX = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
  var LANG = (document.documentElement.lang || 'tr').slice(0, 2).toLowerCase();
  if (['tr', 'en', 'ru'].indexOf(LANG) < 0) LANG = 'en';
  var UI = {
    tr: { btn: 'Detaylar', open: 'Parçalarına ayır', close: 'Topla', all: 'Tümü', loading: 'Model yükleniyor…', hint: 'Bir parçaya dokunun', exit: 'Kapat', err: 'Model yüklenemedi' },
    en: { btn: 'Parts', open: 'Take apart', close: 'Assemble', all: 'All', loading: 'Loading model…', hint: 'Tap a part', exit: 'Close', err: 'Could not load the model' },
    ru: { btn: 'Детали', open: 'Разобрать', close: 'Собрать', all: 'Все', loading: 'Загрузка модели…', hint: 'Нажмите на деталь', exit: 'Закрыть', err: 'Не удалось загрузить модель' }
  }[LANG];
  function t(o) { return o ? (o[LANG] || o.en || o.tr || '') : ''; }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[data-md-src="' + src + '"]')) { res(); return; }
      var s = document.createElement('script'); s.src = src; s.async = false; s.dataset.mdSrc = src;
      s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); }; document.head.appendChild(s);
    });
  }
  function loadThree() {
    var chain = window.THREE ? Promise.resolve() : loadScript(THREE_URL);
    return chain.then(function () {
      var need = [];
      if (!THREE.GLTFLoader) need.push(loadScript(EX + 'loaders/GLTFLoader.js'));
      if (!THREE.DRACOLoader) need.push(loadScript(EX + 'loaders/DRACOLoader.js'));
      if (!THREE.OrbitControls) need.push(loadScript(EX + 'controls/OrbitControls.js'));
      if (!THREE.RoomEnvironment) need.push(loadScript(EX + 'environments/RoomEnvironment.js'));
      return Promise.all(need);
    });
  }

  var CSS = '' +
    '.md-btn{display:inline-flex;align-items:center;gap:8px;margin:14px auto 0;padding:10px 20px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(10,20,40,.65);color:#fff;font:600 15px/1 Arial,sans-serif;cursor:pointer;backdrop-filter:blur(6px);transition:background .2s,transform .2s}' +
    '.md-btn:hover{background:rgba(30,60,110,.8);transform:translateY(-1px)}.md-btn-wrap{text-align:center}' +
    '.md-ov{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(ellipse at 50% 40%,#0d1b33 0%,#03060d 75%);color:#fff;font-family:Arial,sans-serif;display:flex;flex-direction:column;opacity:0;transition:opacity .35s}' +
    '.md-ov.on{opacity:1}.md-ov canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}' +
    '.md-top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:14px 18px;pointer-events:none}' +
    '.md-title{font-weight:700;font-size:17px;letter-spacing:.02em}.md-x{pointer-events:auto;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);color:#fff;border-radius:999px;padding:8px 14px;font-size:14px;cursor:pointer}' +
    '.md-bottom{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:12px 14px 16px;background:linear-gradient(transparent,rgba(0,0,0,.7) 30%)}' +
    '.md-row{display:flex;align-items:center;gap:10px;margin-bottom:10px}.md-play{border:0;border-radius:999px;padding:9px 16px;background:#e8791e;color:#fff;font-weight:700;cursor:pointer;white-space:nowrap}' +
    '.md-range{flex:1;accent-color:#e8791e}.md-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}' +
    '.md-chip{flex:0 0 auto;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.06);color:#fff;border-radius:999px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.md-chip.on{background:#e8791e;border-color:#e8791e}' +
    '.md-card{text-align:left;position:absolute;z-index:2;right:16px;top:64px;max-width:min(360px,calc(100% - 32px));background:rgba(6,14,28,.82);border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:14px 16px;backdrop-filter:blur(8px);transform:translateY(-8px);opacity:0;transition:opacity .25s,transform .25s;pointer-events:none}' +
    '.md-card p,.md-card h3{text-align:left}.md-card .amini{pointer-events:auto;margin-top:10px}.md-card.on{opacity:1;transform:none}.md-card h3{margin:0 0 6px;font-size:16px;color:#ffb36b}.md-card p{margin:0;font-size:14px;line-height:1.45;color:#dfe7f5}' +
    '.md-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:1;font-size:15px;color:#cfd8e8}' +
    '@media (max-width:640px){.md-card{left:12px;right:12px;top:auto;bottom:118px;max-width:none}}';

  function addCss() {
    if (document.getElementById('md-css')) return;
    var st = document.createElement('style'); st.id = 'md-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function audioName(id) {
    return id.toLowerCase().replace(/\+/g, 'plus').replace(/_-/g, '_minus').replace(/_/g, '-');
  }
  function loadMiniPlayer() {
    return window.AlbaMiniPlayer ? Promise.resolve() : loadScript('/assets/js/alba-mini-player.js?v=20261217');
  }

  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function openViewer(mv, cfg) {
    var src = mv.getAttribute('src') || mv.getAttribute('data-src') || mv.src;
    var ov = document.createElement('div'); ov.className = 'md-ov';
    ov.innerHTML = '<div class="md-msg">' + UI.loading + '</div>' +
      '<div class="md-top"><div class="md-title"></div><button class="md-x" type="button">✕ ' + UI.exit + '</button></div>' +
      '<div class="md-card"><h3></h3><p></p></div>' +
      '<div class="md-bottom"><div class="md-row"><button class="md-play" type="button"></button><input class="md-range" type="range" min="0" max="1000" value="0"></div><div class="md-chips"></div></div>';
    document.body.appendChild(ov);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { ov.classList.add('on'); });
    ov.querySelector('.md-title').textContent = t(cfg.title);
    var card = ov.querySelector('.md-card'), msg = ov.querySelector('.md-msg');
    var play = ov.querySelector('.md-play'), range = ov.querySelector('.md-range'), chips = ov.querySelector('.md-chips');

    var renderer, scene, camera, controls, raf, parts = [], meshes = [], explode = 0, anim = null, camAnim = null, selected = null, alive = true;
    var voice = null, slug = mv.getAttribute('data-model-name');
    loadMiniPlayer().then(function () { if (alive && window.AlbaMiniPlayer) voice = window.AlbaMiniPlayer.create(card); }).catch(function () {});

    function close() {
      alive = false; cancelAnimationFrame(raf); if (voice) voice.hide();
      if (renderer) { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); }
      document.body.style.overflow = prevOverflow; ov.classList.remove('on');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { ov.remove(); }, 350);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    ov.querySelector('.md-x').addEventListener('click', close);

    loadThree().then(function () {
      if (!alive) return;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
      ov.insertBefore(renderer.domElement, ov.firstChild);
      scene = new THREE.Scene();
      var pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture;
      var sun = new THREE.DirectionalLight(0xfff4e6, .8); sun.position.set(3, 5, 4); scene.add(sun);
      scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x1a1208, .25));
      camera = new THREE.PerspectiveCamera(35, 1, .01, 200);
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.dampingFactor = .08; controls.autoRotate = true; controls.autoRotateSpeed = .6;
      function resize() { var w = ov.clientWidth, h = ov.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      window.addEventListener('resize', resize); resize();

      var loader = new THREE.GLTFLoader();
      if (THREE.DRACOLoader) { var dl = new THREE.DRACOLoader(); dl.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/'); loader.setDRACOLoader(dl); }
      loader.load(src, function (gltf) {
        if (!alive) return;
        msg.remove();
        var root = gltf.scene; scene.add(root);
        root.updateMatrixWorld(true);
        var box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
        var R = size.length() / 2;
        cfg.parts.forEach(function (p) {
          var node = root.getObjectByName(p.id) || root.getObjectByName(p.id.replace(/[^\w-]/g, '_'));
          if (!node) return;
          var dir = new THREE.Vector3().fromArray(p.explode || [0, 0, 0]);
          // explode vectors are in model metres; convert into the parent's local space
          var inv = new THREE.Matrix4().copy(node.parent.matrixWorld).invert();
          var o = new THREE.Vector3().applyMatrix4(inv), d = dir.clone().applyMatrix4(inv).sub(o);
          var part = { cfg: p, node: node, p0: node.position.clone(), d: d, meshes: [] };
          node.traverse(function (m) {
            if (m.isMesh) {
              m.material = m.material.clone();
              if (m.material.normalMap) { m.material.normalMap = null; m.material.needsUpdate = true; } // r128 washes these out
              m.material.userData.base = { e: m.material.emissive ? m.material.emissive.clone() : null, t: m.material.transparent, o: m.material.opacity };
              m.userData.part = part; part.meshes.push(m); meshes.push(m);
            }
          });
          parts.push(part);
        });
        // frame the fully exploded model so nothing flies out of view
        parts.forEach(function (p) { p.node.position.copy(p.p0).add(p.d); });
        root.updateMatrixWorld(true);
        var eb = new THREE.Box3().setFromObject(root), ec = eb.getCenter(new THREE.Vector3());
        var ER = eb.getSize(new THREE.Vector3()).length() / 2;
        parts.forEach(function (p) { p.node.position.copy(p.p0); });
        var portrait = ov.clientWidth < ov.clientHeight;
        controls.target.copy(ec);
        camera.position.copy(ec).add(new THREE.Vector3(1.1, .6, 1.25).normalize().multiplyScalar(ER * (portrait ? 3.4 : 2.3)));
        R = Math.max(R, ER * .6);
        camera.near = R / 100; camera.far = R * 100; camera.updateProjectionMatrix();
        controls.minDistance = R * .3; controls.maxDistance = R * 12;
        buildChips(); setExplode(0); animateTo(1, 1800);
      }, undefined, function () { msg.textContent = UI.err; });

      function setExplode(k) {
        explode = k;
        parts.forEach(function (p) { p.node.position.copy(p.p0).addScaledVector(p.d, k); });
        range.value = Math.round(k * 1000);
        play.textContent = k > .5 ? UI.close : UI.open;
      }
      function animateTo(target, ms) { anim = { from: explode, to: target, t0: performance.now(), ms: ms || 1400 }; }
      play.addEventListener('click', function () { animateTo(explode > .5 ? 0 : 1); });
      range.addEventListener('input', function () { anim = null; setExplode(range.value / 1000); });

      function buildChips() {
        var all = document.createElement('button'); all.className = 'md-chip on'; all.type = 'button'; all.textContent = UI.all;
        all.addEventListener('click', function () { select(null); }); chips.appendChild(all);
        parts.forEach(function (p) {
          var c = document.createElement('button'); c.className = 'md-chip'; c.type = 'button'; c.textContent = t(p.cfg.name);
          c.addEventListener('click', function () { select(p); }); p.chip = c; chips.appendChild(c);
        });
      }
      function select(p) {
        selected = p;
        chips.querySelectorAll('.md-chip').forEach(function (c, i) { c.classList.toggle('on', p ? c === p.chip : i === 0); });
        meshes.forEach(function (m) {
          var mine = !p || m.userData.part === p, mat = m.material;
          var b0 = mat.userData.base; mat.transparent = mine ? b0.t : true; mat.opacity = mine ? b0.o : Math.min(.12, b0.o); mat.depthWrite = mine && !b0.t;
          if (mat.emissive) mat.emissive.copy(p && mine ? new THREE.Color(0x1e0e00) : (mat.userData.base.e || new THREE.Color(0)));
        });
        if (p) {
          card.querySelector('h3').textContent = t(p.cfg.name); card.querySelector('p').textContent = t(p.cfg.desc); card.classList.add('on');
          if (voice) voice.load('/assets/audio/pro/details/' + slug + '/' + LANG + '/' + (p.cfg.audio || audioName(p.cfg.id)) + '.mp3', false);
          if (explode < .6) animateTo(1, 900);
          setTimeout(function () { focus(p); }, explode < .6 ? 500 : 0);
          controls.autoRotate = false;
        } else {
          card.classList.remove('on'); if (voice) voice.hide();
          var b = new THREE.Box3(); parts.forEach(function (q) { b.expandByObject(q.node); });
          flyTo(b, 2.2); controls.autoRotate = true;
        }
      }
      function focus(p) { var b = new THREE.Box3().setFromObject(p.node); flyTo(b, ov.clientWidth < ov.clientHeight ? 4 : 2.8); }
      function flyTo(b, f) {
        var c = b.getCenter(new THREE.Vector3()), r = Math.max(b.getSize(new THREE.Vector3()).length() / 2, .05);
        var dir = camera.position.clone().sub(controls.target).normalize();
        camAnim = { t0: performance.now(), ms: 900, fromT: controls.target.clone(), toT: c, fromP: camera.position.clone(), toP: c.clone().addScaledVector(dir, r * f / Math.tan(camera.fov * Math.PI / 360) * .6) };
      }

      var ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), down = null;
      renderer.domElement.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
      renderer.domElement.addEventListener('pointerup', function (e) {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
        var r = renderer.domElement.getBoundingClientRect();
        ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
        ray.setFromCamera(ptr, camera);
        var hits = ray.intersectObjects(meshes, false).filter(function (h) { return !h.object.material.transparent || h.object.material.opacity > .5; });
        if (hits.length) select(hits[0].object.userData.part); else if (selected) select(null);
      });

      (function loop() {
        if (!alive) return;
        raf = requestAnimationFrame(loop);
        var now = performance.now();
        if (anim) { var k = Math.min(1, (now - anim.t0) / anim.ms); setExplode(anim.from + (anim.to - anim.from) * ease(k)); if (k >= 1) anim = null; }
        if (camAnim) {
          var q = Math.min(1, (now - camAnim.t0) / camAnim.ms), e2 = ease(q);
          controls.target.lerpVectors(camAnim.fromT, camAnim.toT, e2); camera.position.lerpVectors(camAnim.fromP, camAnim.toP, e2);
          if (q >= 1) camAnim = null;
        }
        controls.update(); renderer.render(scene, camera);
      })();
    }).catch(function () { msg.textContent = UI.err; });
  }

  function init() {
    var mv = document.querySelector('model-viewer[data-model-name]');
    if (!mv) return;
    var name = mv.getAttribute('data-model-name');
    var src = mv.getAttribute('src') || mv.getAttribute('data-src') || '';
    if (!src || /zaglushka/.test(src)) return;
    fetch('/assets/models/details/' + encodeURIComponent(name) + '.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (!cfg || !cfg.parts) return;
        addCss();
        var wrap = document.createElement('div'); wrap.className = 'md-btn-wrap';
        var b = document.createElement('button'); b.type = 'button'; b.className = 'md-btn';
        b.innerHTML = '<span aria-hidden="true">🔧</span> ' + UI.btn;
        b.addEventListener('click', function () { openViewer(mv, cfg); });
        wrap.appendChild(b); mv.insertAdjacentElement('afterend', wrap);
      }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

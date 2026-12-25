(function () {
  if (document.documentElement.classList.contains('iss-embed-mode')) return; // the homepage draws its own stars
  /* ------------------------------------------------------------------------
   * Звёздное небо (фон страниц).
   * Настоящее небо: 2851 звезда из каталога (до 5.5 величины) с реальными
   * координатами, яркостью и цветом + слабые звёзды и Млечный Путь.
   * Мышь / палец / прокрутка поворачивают «камеру», как взгляд по небу.
   * Данные каталога: d3-celestial (c) 2015 Olaf Frohn, BSD-3-Clause.
   * ---------------------------------------------------------------------- */
  const SKY = {
    drift: 0.035,        // собственный поворот неба, градусов в секунду
    mouse: 0.075,        // сдвиг неба от края до края экрана при движении мыши (доля экрана)
    touch: 0.35,         // насколько небо следует за пальцем (1 = один к одному)
    scroll: 0.05,        // сдвиг при прокрутке страницы
    milkyWay: 1.0,       // яркость Млечного Пути (0 = выключить)
    twinkle: 1.0         // сила мерцания (0 = выключить)
  };

  // Какой участок неба показать: у каждой страницы свой (прямое восхождение, склонение, наклон)
  const VIEWS = [
    [84, 2, 12],      // Орион
    [305, 38, -28],   // Лебедь и Млечный Путь
    [262, -30, 24],   // Скорпион, Стрелец, центр Галактики
    [178, 56, 8],     // Большая Медведица
    [15, 58, -18],    // Кассиопея
    [180, -60, 14],   // Южный Крест
    [72, 22, -14]     // Телец и Плеяды
  ];

  // Каталог: RA u16, Dec u16, величина u8, цвет B-V u8 (little-endian)
  const CATALOG = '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';

  const STAR_VS = `
    precision highp float;
    attribute vec4 aStar;   // направление xyz + звёздная величина
    attribute vec4 aTint;   // цвет rgb + случайное число
    uniform mat3 uRot;
    uniform vec2 uHalf;
    uniform float uFocal, uDpr, uTime, uZero, uFade, uTwinkle, uMaxSize;
    varying vec3 vTint;
    varying vec4 vShape;    // размер, ядро, ореол, лучи
    varying float vPeak;
    void main() {
      vec3 v = uRot * aStar.xyz;
      if (v.z < 0.08) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vShape = vec4(1.0); vPeak = 0.0; vTint = vec3(0.0); return; }
      gl_Position = vec4(v.xy / v.z * uFocal / uHalf, 0.0, 1.0);

      // Мерцание: неровное, у каждой звезды свой ритм и сила
      float s = aTint.a, a = s * 6.2831;
      float n = 0.50 * sin(uTime * (1.1 + 1.7 * s) + a)
              + 0.32 * sin(uTime * (2.9 + 2.3 * fract(s * 7.3)) + a * 3.1)
              + 0.18 * sin(uTime * (6.1 + 3.1 * fract(s * 13.7)) + a * 5.7);
      float amp = uTwinkle * mix(0.10, 0.42, fract(s * 29.3));

      float flux = pow(10.0, -0.4 * (aStar.w - uZero)) * exp(amp * n);
      float big = log2(1.0 + flux);
      float core = uDpr * (0.52 + 0.17 * big);                  // радиус точки-ядра
      float halo = uDpr * 1.5 * max(0.0, big - 0.9);            // мягкое свечение только у ярких
      float spike = smoothstep(3.1, 5.2, big);                  // тонкие лучи только у самых ярких
      float size = min(uMaxSize, max(core * 6.0 + 1.0, halo * 9.0 * (1.0 + 0.5 * spike)));
      gl_PointSize = size;
      vShape = vec4(size, core, halo, spike);
      vPeak = (1.0 - exp(-1.25 * flux)) * uFade;
      vec3 shift = vec3(sin(uTime * 3.7 + a), sin(uTime * 4.3 + a * 2.0 + 2.1), sin(uTime * 3.1 + a * 3.0 + 4.2));
      vTint = aTint.rgb * (1.0 + 0.10 * uTwinkle * min(1.0, big * 0.4) * shift);
    }`;

  const STAR_FS = `
    precision mediump float;
    varying vec3 vTint;
    varying vec4 vShape;
    varying float vPeak;
    void main() {
      vec2 p = (gl_PointCoord - 0.5) * vShape.x;
      float d = length(p), edge = vShape.x * 0.5;
      float q = d / vShape.y;
      float core = exp(-0.5 * q * q);
      vec3 c = mix(vTint, vec3(1.0), 0.45 * core * smoothstep(0.5, 1.0, vPeak)) * core;
      if (vShape.z > 0.0) {
        float h = d / vShape.z;
        float rim = 1.0 - smoothstep(0.45, 1.0, d / edge);
        c += vTint * rim * (0.26 / (1.0 + 2.2 * h * h) / (1.0 + 0.25 * h * h));
        vec2 k = abs(p) / vShape.y;
        float cross = exp(-k.x * k.x * 2.6) * exp(-k.y * 0.20) + exp(-k.y * k.y * 2.6) * exp(-k.x * 0.20);
        c += vTint * rim * vShape.w * 0.34 * cross;
      }
      c = min(c * vPeak, 1.0);
      gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
    }`;

  const QUAD_VS = `
    attribute vec2 aPos;
    varying vec2 vPos;
    void main() { vPos = aPos; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  // Млечный Путь считается один раз в маленькую карту (галактическая долгота / широта)
  const MILKY_BAKE_FS = `
    precision highp float;
    varying vec2 vPos;
    float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float noise(vec3 p) {
      vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
    void main() {
      float l = vPos.x * 3.14159265, b = vPos.y * 1.57079633;
      vec3 d = vec3(cos(b) * cos(l), cos(b) * sin(l), sin(b));
      float centre = exp(-l * l / 0.55);
      float width = 0.115 + 0.10 * centre;
      float bw = b + 0.05 * (fbm(d * 2.5 + 4.0) - 0.5);
      float band = exp(-bw * bw / (width * width)) + 0.22 * exp(-bw * bw / (width * width * 9.0));
      float along = 0.42 + 0.30 * (0.5 + 0.5 * cos(l)) + 0.75 * centre;
      float cloud = 0.22 + 1.35 * smoothstep(0.30, 0.74, fbm(d * 8.0 + 2.0 * fbm(d * 4.0)));
      float lane = smoothstep(0.42, 0.66, fbm(d * vec3(6.0, 6.0, 11.0) + 21.0)) * exp(-bw * bw / 0.0065);
      float v = 1.0 - exp(-0.62 * band * along * cloud * (1.0 - 0.86 * lane));   // мягкий предел яркости
      vec3 col = mix(vec3(0.60, 0.72, 1.0), vec3(1.0, 0.88, 0.78), clamp(centre * 0.8 + 0.25 * exp(-bw * bw / 0.01), 0.0, 1.0));
      gl_FragColor = vec4(col * v, 1.0);
    }`;

  const MILKY_FS = `
    precision highp float;
    uniform sampler2D uMap;
    uniform mat3 uToGal;
    uniform vec2 uHalf;
    uniform float uFocal, uGain;
    varying vec2 vPos;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec3 g = normalize(uToGal * vec3(vPos * uHalf / uFocal, 1.0));
      vec2 uv = vec2(atan(g.y, g.x) / 6.28318531 + 0.5, asin(clamp(g.z, -1.0, 1.0)) / 3.14159265 + 0.5);
      vec3 c = texture2D(uMap, uv).rgb * uGain;
      c = max(c + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);   // убирает ступеньки градиента
      gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
    }`;

  const RAD = Math.PI / 180;

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Показатель цвета B-V -> температура -> цвет абсолютно чёрного тела
  function starColor(bv) {
    const x = Math.max(-0.35, Math.min(2, bv));
    const t = 46 * (1 / (0.92 * x + 1.7) + 1 / (0.92 * x + 0.62));   // сотни кельвинов
    let r, g, b;
    if (t <= 66) {
      r = 255;
      g = 99.47 * Math.log(t) - 161.12;
      b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
    } else {
      r = 329.7 * Math.pow(t - 60, -0.1332);
      g = 288.12 * Math.pow(t - 60, -0.0755);
      b = 255;
    }
    return [r, g, b].map(c => Math.max(0, Math.min(255, c)) / 255);
  }

  // Матрица «экватор -> галактика» (J2000), по строкам
  const GAL = [
    -0.0548756, -0.8734371, -0.4838350,
     0.4941094, -0.4448296,  0.7469822,
    -0.8676661, -0.1980764,  0.4559838
  ];

  function buildStars() {
    const raw = atob(CATALOG), real = raw.length / 6, faint = 15000;
    const total = real + faint, data = new Float32Array(total * 8), rand = rng(20261224);
    let o = 0;
    const put = (x, y, z, mag, bv) => {
      const c = starColor(bv);
      data[o++] = x; data[o++] = y; data[o++] = z; data[o++] = mag;
      data[o++] = c[0]; data[o++] = c[1]; data[o++] = c[2]; data[o++] = rand();
    };
    const u16 = i => raw.charCodeAt(i) | (raw.charCodeAt(i + 1) << 8);
    for (let i = 0; i < raw.length; i += 6) {
      const ra = u16(i) / 65535 * 360 * RAD, dec = (u16(i + 2) / 65535 * 180 - 90) * RAD;
      put(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec),
        raw.charCodeAt(i + 4) * 0.03 - 1.5, raw.charCodeAt(i + 5) * 0.01 - 0.4);
    }
    // Слабые звёзды: чем слабее, тем их больше; к Млечному Пути гуще
    for (let i = 0; i < faint; i++) {
      const l = rand() * Math.PI * 2;
      let sb;
      if (rand() < 0.5) sb = rand() * 2 - 1;
      else { const e = -Math.log(1 - rand() * 0.999) * 0.17; sb = Math.sin(Math.min(1.5, e)) * (rand() < 0.5 ? -1 : 1); }
      const cb = Math.sqrt(1 - sb * sb), gx = cb * Math.cos(l), gy = cb * Math.sin(l), gz = sb;
      const mag = Math.max(5.4, 8.2 + Math.log10(rand() + 1e-4) / 0.48);
      put(GAL[0] * gx + GAL[3] * gy + GAL[6] * gz,
        GAL[1] * gx + GAL[4] * gy + GAL[7] * gz,
        GAL[2] * gx + GAL[5] * gy + GAL[8] * gz,
        mag, -0.1 + Math.pow(rand(), 1.3) * 1.6);
    }
    return { data, total };
  }

  // Матрицы 3x3 по строкам
  function mul(a, b) {
    const m = new Array(9);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      m[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6];
    }
    return m;
  }
  const rotX = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
  const rotY = a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
  const rotZ = a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
  const columns = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];   // для GLSL

  function startSky() {
    const style = document.createElement('style');
    // !important — перебивают site.css. 100lvh: адресная строка телефона не меняет размер неба
    style.textContent = `
      #star-bg {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100% !important;
        height: 100% !important;
        height: 100lvh !important;
        pointer-events: none !important;
        z-index: -1 !important;
        display: block !important;
      }
      body {
        background-image: none !important;
      }
    `;
    document.head.appendChild(style);

    const canvas = document.createElement('canvas');
    canvas.id = 'star-bg';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return;   // без WebGL остаётся ровный тёмный фон

    // «Уменьшить движение» в системе: небо не движется само (нет вращения, инерции и сдвига
    // при прокрутке), но мерцает и по-прежнему откликается на мышь и палец
    const motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const stars = buildStars();
    let starProg, milkyProg, W = 0, H = 0, dpr = 1, focal = 1, maxSize = 64, ready = false;

    function program(vs, fs, attribs) {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      attribs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
      gl.linkProgram(p);
      const u = {};
      const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < count; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    }

    let starBuf, quadBuf, map;
    function setup() {
      starProg = program(STAR_VS, STAR_FS, ['aStar', 'aTint']);
      milkyProg = program(QUAD_VS, MILKY_FS, ['aPos']);
      maxSize = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
      starBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.bufferData(gl.ARRAY_BUFFER, stars.data, gl.STATIC_DRAW);
      quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

      const mw = 1024, mh = 512;
      map = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, mw, mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const bake = program(QUAD_VS, MILKY_BAKE_FS, ['aPos']);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      gl.viewport(0, 0, mw, mh);
      gl.disable(gl.BLEND);
      gl.useProgram(bake.p);
      quad();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      gl.deleteProgram(bake.p);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.clearColor(0, 0, 0, 0);
      ready = true;
    }

    function quad() {
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.disableVertexAttribArray(1);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round((canvas.clientWidth || window.innerWidth) * dpr));
      const h = Math.max(1, Math.round((canvas.clientHeight || window.innerHeight) * dpr));
      if (w === W && h === H) return;
      W = canvas.width = w; H = canvas.height = h;
      focal = Math.max(760 * dpr, Math.max(W, H) * 0.72);
    }

    // Базовое направление взгляда
    let hash = 7;
    for (const ch of location.pathname.replace(/^\/(eng|rus|ar)(?=\/)/, '').replace(/index\.html$/, '')) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const [ra, dec, roll] = VIEWS[hash % VIEWS.length].map(v => v * RAD);
    const F = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
    const U = [-Math.sin(dec) * Math.cos(ra), -Math.sin(dec) * Math.sin(ra), Math.cos(dec)];
    const R = [F[1] * U[2] - F[2] * U[1], F[2] * U[0] - F[0] * U[2], F[0] * U[1] - F[1] * U[0]];
    const base = mul(rotZ(roll), [...R, ...U, ...F]);

    // Цель и текущее положение взгляда, в долях CSS-пикселей экрана
    const aim = { x: 0, y: 0 }, view = { x: 0, y: 0 }, fling = { x: 0, y: 0 };
    const mouse = { x: 0, y: 0 }, drag = { x: 0, y: 0 };
    let finger = null;

    const passive = { passive: true, capture: true };
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      mouse.x = (e.clientX / window.innerWidth - 0.5) * SKY.mouse * window.innerWidth;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * SKY.mouse * window.innerWidth;
      wake();
    }, passive);
    window.addEventListener('touchstart', e => {
      const t = e.touches[0];
      finger = { x: t.clientX, y: t.clientY, t: performance.now() };
      fling.x = fling.y = 0;
    }, passive);
    window.addEventListener('touchmove', e => {
      const t = e.touches[0], now = performance.now();
      if (!finger) { finger = { x: t.clientX, y: t.clientY, t: now }; return; }
      const dx = (finger.x - t.clientX) * SKY.touch, dy = (finger.y - t.clientY) * SKY.touch;
      const dt = Math.max(8, now - finger.t) / 1000;
      drag.x += dx; drag.y += dy;
      fling.x += (dx / dt - fling.x) * 0.4; fling.y += (dy / dt - fling.y) * 0.4;
      finger = { x: t.clientX, y: t.clientY, t: now };
      wake();
    }, passive);
    const lift = e => {
      if (e.touches.length) { finger = null; return; }
      if (finger && performance.now() - finger.t > 80) fling.x = fling.y = 0;
      finger = null;
    };
    window.addEventListener('touchend', lift, passive);
    window.addEventListener('touchcancel', lift, passive);
    window.addEventListener('scroll', () => wake(), { passive: true });

    // Полноэкранный 3D-просмотр и AR-камера закрывают небо целиком — не тратим на него батарею
    const covered = () => !!document.fullscreenElement ||
      document.body.classList.contains('neil-portrait-open') || !!document.querySelector('.alba-viewer-fs');

    let raf = 0, last = 0, drawn = 0, active = 0, clock = 0, turn = 0, hidden = false, checked = 0, fade = 0;
    const wake = () => { active = performance.now(); };

    function render() {
      const px = dpr / focal;
      const cam = mul(mul(rotX(view.y * px), rotY(-view.x * px)), mul(base, rotZ(-turn * RAD)));
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (SKY.milkyWay > 0) {
        const inv = [cam[0], cam[3], cam[6], cam[1], cam[4], cam[7], cam[2], cam[5], cam[8]];
        gl.useProgram(milkyProg.p);
        gl.uniformMatrix3fv(milkyProg.u.uToGal, false, columns(mul(GAL, inv)));
        gl.uniform2f(milkyProg.u.uHalf, W / 2, H / 2);
        gl.uniform1f(milkyProg.u.uFocal, focal);
        gl.uniform1f(milkyProg.u.uGain, 0.19 * SKY.milkyWay * fade);
        gl.bindTexture(gl.TEXTURE_2D, map);
        quad();
      }
      gl.useProgram(starProg.p);
      gl.uniformMatrix3fv(starProg.u.uRot, false, columns(cam));
      gl.uniform2f(starProg.u.uHalf, W / 2, H / 2);
      gl.uniform1f(starProg.u.uFocal, focal);
      gl.uniform1f(starProg.u.uDpr, dpr);
      gl.uniform1f(starProg.u.uTime, clock % 3600);
      gl.uniform1f(starProg.u.uZero, W / dpr < 700 ? 4.5 : 5.3);
      gl.uniform1f(starProg.u.uFade, fade);
      gl.uniform1f(starProg.u.uTwinkle, SKY.twinkle);
      gl.uniform1f(starProg.u.uMaxSize, maxSize);
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.enableVertexAttribArray(0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      gl.drawArrays(gl.POINTS, 0, stars.total);
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now - checked > 400) { checked = now; hidden = covered(); }
      if (hidden || !ready) { last = now; return; }
      // Пока небо двигают — полная частота, в покое хватает 30 кадров
      if (now - active > 1500 && fade >= 1 && now - drawn < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = drawn = now;
      clock += dt;
      if (!motion.matches) turn += dt * SKY.drift;
      else fling.x = fling.y = 0;
      fade = Math.min(1, fade + dt / 1.2);
      if (!finger) {
        drag.x += fling.x * dt; drag.y += fling.y * dt;
        const slow = Math.exp(-dt * 2.6);
        fling.x *= slow; fling.y *= slow;
      }
      aim.x = mouse.x + drag.x;
      aim.y = mouse.y + drag.y + (motion.matches ? 0 : window.scrollY * SKY.scroll);
      const ease = 1 - Math.exp(-dt * (finger ? 14 : 4.5));
      view.x += (aim.x - view.x) * ease;
      view.y += (aim.y - view.y) * ease;
      render();
    }

    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; });
    canvas.addEventListener('webglcontextrestored', () => { setup(); });
    window.addEventListener('resize', () => { resize(); wake(); });

    setup();
    resize();
    if (!motion.matches) view.y = window.scrollY * SKY.scroll;
    raf = requestAnimationFrame(t => { last = t; frame(t); });
  }

  try { startSky(); } catch (err) { console.warn('[particles] star sky failed', err); }

  // Educational model pages already load particles.js after their content.
  // Use that reliable execution point to start/refresh the shared story-card enhancer.
  (function loadStoryCardsFromParticles() {
    try {
      const path = String(window.location.pathname || '').toLowerCase();
      const excluded = /\/(?:ar-restaurant|game|games|scanner)(?:\/|$)/.test(path) ||
        /\/(?:shop|cart|account|favorites|orders)(?:\.html|\/|$)/.test(path) ||
        /\/product-[^/]+(?:\.html|\/|$)/.test(path) ||
        /\/found-models\.html$/.test(path);
      if (excluded) return;

      const viewer = document.querySelector('model-viewer');
      if (!viewer) return;

      const root = viewer.closest('.container') || viewer.parentElement;
      if (!root) return;

      // A few older educational pages (for example /gokturk-1/) store the
      // entire narration inside one <p> and separate logical paragraphs only
      // with blank lines in the HTML source. The shared story-card parser uses
      // <br><br> as its legacy delimiter, so normalize those blank lines first.
      // Single newlines remain untouched so sentence wrapping inside one logical
      // paragraph is preserved.
      Array.from(root.querySelectorAll('p')).forEach((p) => {
        const html = String(p.innerHTML || '');
        if (/<br\s*\/?\s*>/i.test(html) || !/\r?\n\s*\r?\n/.test(html)) return;
        const blocks = html
          .split(/\r?\n\s*\r?\n+/)
          .map((block) => block.trim())
          .filter(Boolean);
        if (blocks.length >= 4) p.innerHTML = blocks.join('<br><br>');
      });

      const paragraphs = Array.from(root.querySelectorAll('p'));
      const hasLongAlbamanStory = paragraphs.some((p) => {
        const html = String(p.innerHTML || '');
        const breaks = html.match(/<br\s*\/?\s*>/gi) || [];
        return breaks.length >= 3;
      }) || paragraphs.length >= 4 || !!root.querySelector('.atlas-story-cards');

      if (!hasLongAlbamanStory) return;

      if (window.AlbaStoryCards && typeof window.AlbaStoryCards.refresh === 'function') {
        window.AlbaStoryCards.refresh();
        return;
      }

      const existing = Array.from(document.scripts).some((script) =>
        String(script.src || '').includes('/assets/js/atlas-story-cards.js')
      );
      if (existing) return;

      const story = document.createElement('script');
      story.src = '/assets/js/atlas-story-cards.js?v=20260904-5';
      story.defer = true;
      story.setAttribute('data-atlas-story-cards-direct', 'true');
      (document.head || document.documentElement).appendChild(story);
    } catch (err) {
      console.warn('[particles] story cards bootstrap failed', err);
    }
  })();
})();

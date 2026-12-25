// cloudflare-site/worker.js
// Версия с автоподключением albaman-controls.js (панель тестирования Albaman v0.8).
// Что изменилось по сравнению с прежним кодом (всё остальное — без изменений):
//   1) путь /albaman-controls.js отдаётся прямо из Worker (файл встроен ниже);
//   2) в каждую HTML-страницу перед </body> добавляется <script src="/albaman-controls.js" defer>.
// Панель настроек видна только по ссылке с ?albaman_test=1, обычные посетители её не видят.

const CONTROLS_JS = "/**\n * albaman-controls.js — переключатели Albaman v0.8 для команды (удобно с телефона).\n *\n * Как это работает:\n *  1. Скрипт сам добавляет в запросы чата (к Worker divine-flower-a0ae) поля\n *     tier, personality и child_name. Код самого виджета Альбамэна менять НЕ нужно.\n *  2. Панель настроек (кнопка 🎛️ слева внизу) видна только тем, кто открыл сайт со\n *     ссылкой с  ?albaman_test=1  — обычные посетители её не видят.\n *     Скрыть панель обратно:  ?albaman_test=0\n *  3. Выбор запоминается в браузере (localStorage).\n *\n * Подключение: одна строка перед </body> (в том же файле, где подключается виджет):\n *   <script src=\"/albaman-controls.js\" defer></script>\n */\n(function () {\n  \"use strict\";\n\n  var WORKER_HOST = \"divine-flower-a0ae.nncdecdgc.workers.dev\";\n  var STORE_KEY = \"albaman_controls_v1\";\n  var TEST_KEY = \"albaman_test_mode\";\n\n  var TIERS = [\n    { v: \"2gb\", label: \"2 GB Toy\" },\n    { v: \"16gb\", label: \"16 GB Pro\" }\n  ];\n  var PERSONALITIES = [\n    { v: \"explorer\", label: \"🚀 Весёлый исследователь (Neşeli Kaşif)\" },\n    { v: \"mentor\", label: \"🔭 Научный наставник (Bilim Rehberi)\" },\n    { v: \"bedtime\", label: \"🌙 Спокойный рассказчик (Uyku Öncesi Anlatıcı)\" }\n  ];\n\n  // ── localStorage безопасно ───────────────────────────────────\n  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }\n  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }\n\n  var settings = { tier: \"2gb\", personality: \"explorer\", child_name: \"\" };\n  try {\n    var saved = JSON.parse(lsGet(STORE_KEY) || \"{}\");\n    if (saved.tier) settings.tier = saved.tier;\n    if (saved.personality) settings.personality = saved.personality;\n    if (saved.child_name) settings.child_name = saved.child_name;\n  } catch (e) {}\n\n  function persist() { lsSet(STORE_KEY, JSON.stringify(settings)); }\n\n  // ── Включение/выключение тестового режима через ссылку ───────\n  try {\n    var q = new URLSearchParams(window.location.search);\n    if (q.get(\"albaman_test\") === \"1\") lsSet(TEST_KEY, \"1\");\n    if (q.get(\"albaman_test\") === \"0\") lsSet(TEST_KEY, \"0\");\n  } catch (e) {}\n\n  // ── Подмешиваем настройки в запросы к Worker ─────────────────\n  var origFetch = window.fetch ? window.fetch.bind(window) : null;\n  if (origFetch) {\n    window.fetch = function (input, init) {\n      try {\n        var url = typeof input === \"string\" ? input : (input && input.url) || \"\";\n        var method = ((init && init.method) || \"GET\").toUpperCase();\n        if (url.indexOf(WORKER_HOST) !== -1 && method === \"POST\" && init && typeof init.body === \"string\") {\n          var obj = JSON.parse(init.body);\n          if (obj && typeof obj === \"object\" && !Array.isArray(obj)) {\n            obj.tier = settings.tier;\n            obj.personality = settings.personality;\n            if (settings.child_name) obj.child_name = settings.child_name;\n            init = Object.assign({}, init, { body: JSON.stringify(obj) });\n          }\n        }\n      } catch (e) {}\n      return origFetch(input, init);\n    };\n  }\n\n  // ── Панель (только в тестовом режиме) ────────────────────────\n  if (lsGet(TEST_KEY) !== \"1\") return;\n\n  function build() {\n    if (document.getElementById(\"albaman-controls\")) return;\n\n    var css = document.createElement(\"style\");\n    css.textContent =\n      \"#albaman-controls{position:fixed;left:12px;bottom:12px;z-index:2147483000;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}\" +\n      \"#albaman-controls .ac-btn{width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:#0b1226;color:#fff;font-size:22px;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.45);}\" +\n      \"#albaman-controls .ac-panel{display:none;position:absolute;left:0;bottom:58px;width:min(300px,calc(100vw - 24px));background:#0b1226;color:#e8ecf8;border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:14px;box-shadow:0 8px 28px rgba(0,0,0,.55);}\" +\n      \"#albaman-controls.open .ac-panel{display:block;}\" +\n      \"#albaman-controls h4{margin:0 0 10px;font-size:14px;font-weight:600;}\" +\n      \"#albaman-controls label{display:block;font-size:12px;opacity:.8;margin:10px 0 4px;}\" +\n      \"#albaman-controls select,#albaman-controls input{width:100%;box-sizing:border-box;padding:9px 10px;font-size:16px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:#121b36;color:#fff;}\" +\n      \"#albaman-controls .ac-status{margin-top:12px;font-size:12px;opacity:.9;line-height:1.4;}\" +\n      \"#albaman-controls .ac-off{margin-top:10px;font-size:11px;opacity:.6;}\" +\n      \"#albaman-controls .ac-off a{color:#9db8ff;}\";\n    document.head.appendChild(css);\n\n    var root = document.createElement(\"div\");\n    root.id = \"albaman-controls\";\n\n    var tierOpts = TIERS.map(function (t) {\n      return '<option value=\"' + t.v + '\">' + t.label + \"</option>\";\n    }).join(\"\");\n    var persOpts = PERSONALITIES.map(function (p) {\n      return '<option value=\"' + p.v + '\">' + p.label + \"</option>\";\n    }).join(\"\");\n\n    root.innerHTML =\n      '<button type=\"button\" class=\"ac-btn\" aria-label=\"Настройки Albaman\">🎛️</button>' +\n      '<div class=\"ac-panel\">' +\n      \"<h4>Albaman v0.8 — тест</h4>\" +\n      '<label for=\"ac-tier\">Модель</label><select id=\"ac-tier\">' + tierOpts + \"</select>\" +\n      '<label for=\"ac-pers\">Характер</label><select id=\"ac-pers\">' + persOpts + \"</select>\" +\n      '<label for=\"ac-name\">Имя ребёнка</label><input id=\"ac-name\" type=\"text\" maxlength=\"40\" placeholder=\"например, Efe\" autocomplete=\"off\">' +\n      '<div class=\"ac-status\" id=\"ac-status\">Проверяю сервер…</div>' +\n      '<div class=\"ac-off\">Язык берётся из переключателя сайта (TR / RU / EN). <a href=\"?albaman_test=0\">Скрыть панель</a></div>' +\n      \"</div>\";\n    document.body.appendChild(root);\n\n    var tierEl = root.querySelector(\"#ac-tier\");\n    var persEl = root.querySelector(\"#ac-pers\");\n    var nameEl = root.querySelector(\"#ac-name\");\n    var statusEl = root.querySelector(\"#ac-status\");\n\n    tierEl.value = settings.tier;\n    persEl.value = settings.personality;\n    nameEl.value = settings.child_name;\n\n    tierEl.addEventListener(\"change\", function () { settings.tier = tierEl.value; persist(); });\n    persEl.addEventListener(\"change\", function () { settings.personality = persEl.value; persist(); });\n    nameEl.addEventListener(\"input\", function () { settings.child_name = nameEl.value.trim().slice(0, 40); persist(); });\n\n    function checkHealth() {\n      statusEl.textContent = \"Проверяю сервер…\";\n      var ctrl = typeof AbortController !== \"undefined\" ? new AbortController() : null;\n      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;\n      (origFetch || fetch)(\"https://\" + WORKER_HOST + \"/api/health\", ctrl ? { signal: ctrl.signal } : undefined)\n        .then(function (r) { return r.json(); })\n        .then(function (d) {\n          if (d && d.online) {\n            var m = settings.tier === \"16gb\" ? d.selected_16gb : d.selected_2gb;\n            statusEl.textContent = \"🟢 Сервер онлайн (v\" + (d.version || \"?\") + \")\" + (m ? \" · модель: \" + m : \"\");\n          } else {\n            statusEl.textContent = \"🔴 Сервер выключен или туннель не запущен\";\n          }\n        })\n        .catch(function () { statusEl.textContent = \"🔴 Нет связи с сервером\"; })\n        .then(function () { if (timer) clearTimeout(timer); });\n    }\n\n    root.querySelector(\".ac-btn\").addEventListener(\"click\", function () {\n      root.classList.toggle(\"open\");\n      if (root.classList.contains(\"open\")) checkHealth();\n    });\n  }\n\n  if (document.readyState === \"loading\") {\n    document.addEventListener(\"DOMContentLoaded\", build);\n  } else {\n    build();\n  }\n})();\n";
const INJECT_TAG = '<script src="/albaman-controls.js" defer></script>';

// ── Кэширование ──────────────────────────────────────────────
// Ответы хранит Workers Cache (см. [cache] в wrangler.toml): повторные запросы отдаются с ближайшего
// сервера Cloudflare без обращения к R2. Каждый деплой начинает с чистого кэша, поэтому обновления
// на сайте появляются сразу. Ниже — сколько файл живёт в браузере посетителя.
function cacheControl(key, url) {
  const name = key.toLowerCase();
  if (name.endsWith(".html") || !/\.[a-z0-9]+$/.test(name)) return "public, max-age=60, stale-while-revalidate=300";
  if (/\.(woff2?|ttf|otf)$/.test(name) || name.startsWith("assets/vendor/")) return "public, max-age=31536000";
  // 3D-модели обновляются по тому же адресу (на них ведут QR-коды книги): раз в час браузер
  // спрашивает «изменилась ли?» и получает короткий ответ 304 вместо повторной загрузки
  if (/\.(glb|gltf|bin|usdz|mind)$/.test(name)) return "public, max-age=3600";
  if (/\.(webp|avif|png|jpe?g|gif|svg|ico|mp3|mp4|webm|wav|ogg)$/.test(name)) return "public, max-age=604800, stale-while-revalidate=2592000";
  if (/\.(js|mjs|css)$/.test(name)) return url.searchParams.has("v") ? "public, max-age=2592000" : "public, max-age=3600";
  return "public, max-age=3600";
}

// Сжатие Cloudflare превращает ETag "abc" в W/"abc", поэтому сравниваем без W/
const plainTag = tag => tag.trim().replace(/^W\//, "");
function notModified(request, etag) {
  const sent = request.headers.get("if-none-match");
  return !!sent && !!etag && sent.split(",").some(tag => plainTag(tag) === plainTag(etag));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let key;
    try {
      key = decodeURIComponent(url.pathname);
    } catch (_) {
      return new Response("Bad Request", { status: 400 });
    }
    while (key.startsWith("/")) key = key.slice(1);
    if (!key || key.endsWith("/")) key += "index.html";
    if (key.split("/").includes("..")) return new Response("Bad Request", { status: 400 });

    // The former atlas/pro pages are gone: their addresses lead to the usual atlas pages.
    const pro = key.match(/^((?:eng\/|rus\/)?atlas)\/pro\/(?:(atlas-[\w-]+)(?:\/.*)?)?/);
    if (pro) {
      const target = pro[2] ? `/${pro[1]}/${pro[2]}/` : `/${pro[1]}.html`;
      return new Response(null, { status: 301, headers: { location: target, "cache-control": "public, max-age=86400" } });
    }

    const isModelAsset = key.startsWith("assets/models/");
    const corsHeaders = isModelAsset ? {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Range, Content-Type",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, ETag"
    } : {};

    if (request.method === "OPTIONS" && isModelAsset) {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD, OPTIONS" } });
    }

    // Панель тестирования Albaman (встроена в Worker)
    if (key === "albaman-controls.js") {
      return new Response(request.method === "HEAD" ? null : CONTROLS_JS, {
        headers: {
          "content-type": "application/javascript; charset=utf-8",
          "cache-control": "public, max-age=300",
          "x-content-type-options": "nosniff"
        }
      });
    }

    let object = null;
    // Serve model assets from the dedicated model bucket while preserving the
    // existing website URLs (/assets/models/...). Fall back to SITE_BUCKET
    // during migration if an object has not yet been copied to MODELS.
    if (isModelAsset && env.MODELS) {
      const modelKey = key.slice("assets/models/".length);
      object = await env.MODELS.get(modelKey);
    }
    if (!object) object = await env.SITE_BUCKET.get(key);
    // Support clean URLs for root-level HTML pages (for example /hyperclub -> hyperclub.html).
    if (!object && !key.includes(".")) object = await env.SITE_BUCKET.get(key + ".html");
    // Directory-style URLs continue to resolve to their index.html files.
    if (!object && !key.includes(".")) object = await env.SITE_BUCKET.get(key + "/index.html");
    if (!object) return new Response("Not Found", { status: 404, headers: { ...corsHeaders, "cache-control": "public, max-age=30" } });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
    headers.set("cache-control", cacheControl(key, url));
    for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);

    // Serve BIMI SVG with its required media type.
    if (key === ".well-known/albaspace-bimi.svg") {
      headers.set("content-type", "image/svg+xml; charset=utf-8");
    }

    // Google Scene Viewer expects a GLB resource served with its glTF MIME type.
    // The browser viewer can render application/octet-stream, but native Android
    // AR handoff may reject it. Override upload-tool defaults for GLB assets.
    if (isModelAsset && key.toLowerCase().endsWith(".glb")) {
      headers.set("content-type", "model/gltf-binary");
    }
    // iPhone opens AR Quick Look only for this type; with any other one Safari offers a download.
    if (isModelAsset && key.toLowerCase().endsWith(".usdz")) {
      headers.set("content-type", "model/vnd.usdz+zip");
    }

    // HTML-страницы: добавляем скрипт панели Albaman перед </body>
    const isHtml = (headers.get("content-type") || "").toLowerCase().includes("text/html") || key.toLowerCase().endsWith(".html");
    if (isHtml && request.method === "GET") {
      // содержимое изменено вставкой скрипта — у страницы свой ETag
      headers.set("etag", `W/"${plainTag(object.httpEtag).replace(/"/g, "")}-c1"`);
      if (notModified(request, headers.get("etag"))) {
        await object.body.cancel();
        return new Response(null, { status: 304, headers });
      }
      const original = new Response(object.body, { headers });
      return new HTMLRewriter()
        .on("body", { element(el) { el.append(INJECT_TAG, { html: true }); } })
        .transform(original);
    }

    if (request.method === "GET" && notModified(request, object.httpEtag)) {
      await object.body.cancel();
      return new Response(null, { status: 304, headers });
    }
    return new Response(request.method === "HEAD" ? null : object.body, { headers });
  }
};

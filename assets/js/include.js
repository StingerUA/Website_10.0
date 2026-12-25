// Unified include.js for Alba Space website (Turkish)
// Includes: Dynamic Header/Footer,   l AI Widget (Text+Voice), Analytics (GA4 + Yandex)
runAfterDomReady(() => {
  // The ISS page inside the homepage iframe shows the 3D station only: no second header, chat or analytics.
  if (document.documentElement.classList.contains('iss-embed-mode')) return;
  // Keep shared navigation independent from optional analytics, model viewers and AI widgets.
  const safeIncludeInit = (label, initializer) => {
    try { return initializer(); }
    catch (error) { console.error("[include.js] optional initializer failed:", label, error); return null; }
  };
  // Native AR applications cannot fetch premium model data from a tab-scoped blob: URL.
  // Atlas pages replace it with a short-lived, model-specific HTTPS handoff URL.
  const _atlasParts = window.location.pathname.split('/').filter(Boolean);
  const _atlasIndex = _atlasParts.findIndex(part => part.toLowerCase() === 'atlas');
  if (document.querySelector('model-viewer') &&
      _atlasIndex >= 0 &&
      /^atlas-[a-z0-9-]{1,72}$/i.test(_atlasParts[_atlasIndex + 1] || '') &&
      !document.querySelector('script[data-alba-ar-handoff]')) {
    const _arHandoff = document.createElement('script');
    _arHandoff.src = '/assets/js/atlas-ar-handoff.js?v=20261119-1';
    _arHandoff.defer = true;
    _arHandoff.dataset.albaArHandoff = 'true';
    document.head.appendChild(_arHandoff);
  }
  // Android-only: use native Scene Viewer first and show a recovery hint on AR failures.
  if (document.querySelector('model-viewer') &&
      !document.querySelector('script[data-alba-android-ar-recovery]')) {
    const androidAR = document.createElement('script');
    androidAR.src = '/assets/js/android-ar-recovery.js?v=20261218-noui';
    androidAR.defer = true;
    androidAR.dataset.albaAndroidArRecovery = 'true';
    document.head.appendChild(androidAR);
  }
  // AI-виджеты включены — используются для текстового и голосового общения
  window.__disableAiWidgets = false;
  
  // Android Scene Viewer depth button is temporarily disabled due to a Google app crash.
  // Standard Android WebXR AR and iOS Quick Look remain enabled.

  // 0. Inject model-viewer error handler (very first, before analytics)
  if (!document.querySelector('script[src*="model-viewer-error-handler"]')) {
    const errorScript = document.createElement('script');
    errorScript.src = '/assets/js/model-viewer-error-handler.js';
    errorScript.defer = false;
    errorScript.async = false;
    document.head.insertBefore(errorScript, document.head.firstChild);
  }

  // 0b. Fullscreen expand button for model-viewer (mobile only)
  if (document.querySelector('model-viewer') &&
      !document.querySelector('script[src*="model-viewer-fullscreen"]')) {
    const _fsScript = document.createElement('script');
    _fsScript.src = '/assets/js/model-viewer-fullscreen.js';
    _fsScript.defer = true;
    document.head.appendChild(_fsScript);
  }
  
  // 1. ЗАПУСК АНАЛИТИКИ (В первую очередь)
  safeIncludeInit("analytics", injectAnalytics);

  // Load lang-switch.js dynamically if not present
  if (!document.querySelector('script[src*="lang-switch.js"]')) {
    const script = document.createElement('script');
    script.src = '/assets/js/lang-switch.js';
    script.defer = true;
    document.head.appendChild(script);
  }

  // Voice debug diagnostics have been disabled in production.
  // Previously this loaded /assets/js/voice-debug.js and injected a fixed debug button.
  // 2. Favicon
  (function ensureFavicon() {
    try {
      const icons = Array.from(document.querySelectorAll('link[rel~="icon"]'));
      let primary = icons[0];
      if (icons.length > 1) {
        icons.slice(1).forEach((icon) => {
          if (icon.parentNode) icon.parentNode.removeChild(icon);
        });
      }
      if (primary) {
        if (primary.getAttribute('href') === '/favicon.png') {
          primary.setAttribute('href', '/assets/icons/AlbaLogo.webp');
        }
        return;
      }
      const l = document.createElement('link');
      l.rel = 'icon';
      l.type = 'image/png';
      l.href = '/assets/images/albalogo.png';
      document.head.appendChild(l);
    } catch (e) {
      /* silently ignore DOM issues */
    }
  })();

  (function injectOpenGraphMetaTags() {
    try {
      const head = document.head;
      if (!head) return;

      const hasOgTitle = !!document.querySelector('meta[property="og:title"]');
      const hasOgDesc = !!document.querySelector('meta[property="og:description"]');
      const hasOgImage = !!document.querySelector('meta[property="og:image"]');
      const hasOgUrl = !!document.querySelector('meta[property="og:url"]');
      const hasTwitterCard = !!document.querySelector('meta[name="twitter:card"]');

      const pageTitle = document.title || 'Alba Space';
      const metaDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || 'ALBA Space — kosmos, tehnologiia i opyt dlia vsekh.';
      const pageUrl = window.location.href;
      const imageUrl = '/assets/images/og-preview.jpg';

      if (!hasOgTitle) {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:title');
        meta.setAttribute('content', pageTitle);
        head.appendChild(meta);
      }

      if (!hasOgDesc) {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:description');
        meta.setAttribute('content', metaDescription);
        head.appendChild(meta);
      }

      if (!hasOgImage) {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:image');
        meta.setAttribute('content', imageUrl);
        head.appendChild(meta);
      }

      if (!hasOgUrl) {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:url');
        meta.setAttribute('content', pageUrl);
        head.appendChild(meta);
      }

      if (!hasTwitterCard) {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'twitter:card');
        meta.setAttribute('content', 'summary_large_image');
        head.appendChild(meta);
      }
    } catch (e) {
      /* silently ignore metadata injection issues */
    }
  })();

  // 3. Загружаем CSS и скрипт для model-viewer
  safeIncludeInit("model viewer styles", injectModelViewerStyles);
  safeIncludeInit("model viewer loader", ensureModelViewerLoaded);
  // 3.1. Фикс фона и ширины на iOS
  safeIncludeInit("background fix", injectBackgroundFix);
  // 3.2. Загружаем dropdown z-index fix
  safeIncludeInit("dropdown z-index fix", injectDropdownZIndexFix);
  try {
    const p = (window.location && window.location.pathname ? window.location.pathname : '/') || '/';
    const path = String(p).toLowerCase();
    const isIndex = path === '/' || path === '/index.html' || path === '/eng/index.html' || path === '/rus/index.html';
    const isProductLike = /\/(product-[^/]+|shop|cart)\.html$/.test(path);
    if (!isIndex && !isProductLike) {
      document.documentElement.classList.add('alba-dark-gradient');
      if (document.body) document.body.classList.add('alba-dark-gradient');
    }
  } catch (e) {}

  // 4. Создаём лоадеры
  const ensurePreloaderScript = safeIncludeInit("preloader loader", createPreloaderLoader) || (() => {});
  const ensureModelPreloader = safeIncludeInit("model preloader", createModelPreloaderLoader) || (() => {});
  const ensureModelNavLoader = safeIncludeInit("model nav loader", createModelNavLoader) || (() => {});
  const ensureAlbaModelPlayer = safeIncludeInit("model player loader", createAlbaModelPlayerLoader) || (() => {});
  // 5. Mobile nav override - REMOVED, using site.css mobile styles instead
  // The override was causing pointer-events issues with menu toggle
  // 6. Load includes (Header / Footer)
  const includes = document.querySelectorAll("[data-include], [data-include-html]");
  if (includes.length) {
    includes.forEach((el) => {
      const url = el.getAttribute("data-include") || el.getAttribute("data-include-html");
      if (!url) return;
      const tryPaths = [url];
      if (url.startsWith("/")) {
        tryPaths.push(url.slice(1));
      } else if (!url.startsWith("http://") && !url.startsWith("https://") && !url.startsWith("//")) {
        tryPaths.push("/" + url);
      }
      const expectedIncludeTag = url.toLowerCase().includes("header-")
        ? /<header\b/i
        : url.toLowerCase().includes("footer-")
          ? /<footer\b/i
          : null;
      const fetchFreshInclude = async (path) => {
        const target = new URL(path, window.location.href);
        target.searchParams.set("_alba_shell", "20261221-resilient");
        const res = await fetch(target.toString(), { cache: "no-store", credentials: "same-origin" });
        if (!res.ok) throw new Error("Failed " + res.status + " for " + path);
        const content = await res.text();
        if (!content.trim()) throw new Error("Empty include response for " + path);
        if (expectedIncludeTag && !expectedIncludeTag.test(content)) {
          throw new Error("Invalid " + (url.toLowerCase().includes("header-") ? "header" : "footer") + " fragment returned for " + path);
        }
        return content;
      };
      const loadFragment = async () => {
        let html = "";
        let lastErr;
        for (let attempt = 0; attempt < 3 && !html; attempt += 1) {
          for (const path of tryPaths) {
            try { html = await fetchFreshInclude(path); break; }
            catch (e) { lastErr = e; }
          }
          if (!html && attempt < 2) await new Promise(resolve => setTimeout(resolve, 250 * (attempt + 1)));
        }
        if (!html) throw lastErr || new Error("Unknown include error for " + url);
        // Вставка HTML и выполнение скриптов
        const tmp = document.createElement("div");
        tmp.innerHTML = html;
        const scripts = Array.from(tmp.querySelectorAll("script"));
        scripts.forEach((s) => {
          if (s.parentNode) s.parentNode.removeChild(s);
        });
        el.innerHTML = tmp.innerHTML;
        el.dataset.includeLoaded = "true";
        delete el.dataset.includeError;
          // Process any nested data-include elements inside the injected fragment
          const processNestedIncludes = async (rootEl) => {
            const nested = Array.from(rootEl.querySelectorAll('[data-include], [data-include-html]'));
            for (const n of nested) {
              const nestedUrl = n.getAttribute('data-include') || n.getAttribute('data-include-html');
              if (!nestedUrl) continue;
              const nestedTry = [nestedUrl];
              if (nestedUrl.startsWith('/')) nestedTry.push(nestedUrl.slice(1));
              else if (!nestedUrl.startsWith('http://') && !nestedUrl.startsWith('https://') && !nestedUrl.startsWith('//')) nestedTry.push('/' + nestedUrl);
              let nestedHtml = '';
              let nestedErr;
              for (const p of nestedTry) {
                try {
                  const nestedTarget = new URL(p, window.location.href);
                  nestedTarget.searchParams.set('_alba_shell', '20261221-resilient');
                  const res2 = await fetch(nestedTarget.toString(), { cache: 'no-store', credentials: 'same-origin' });
                  if (!res2.ok) throw new Error('Failed ' + res2.status + ' for ' + p);
                  nestedHtml = await res2.text();
                  if (!nestedHtml.trim()) throw new Error('Empty nested include for ' + p);
                  if (nestedUrl.toLowerCase().includes('header-') && !/<header\b/i.test(nestedHtml)) throw new Error('Invalid nested header fragment for ' + p);
                  if (nestedUrl.toLowerCase().includes('footer-') && !/<footer\b/i.test(nestedHtml)) throw new Error('Invalid nested footer fragment for ' + p);
                  break;
                } catch (ee) { nestedErr = ee; }
              }
              if (!nestedHtml) {
                console.error('[include.js] nested include failed', nestedUrl, nestedErr);
                continue;
              }
              const tmp2 = document.createElement('div');
              tmp2.innerHTML = nestedHtml;
              const scripts2 = Array.from(tmp2.querySelectorAll('script'));
              scripts2.forEach((s) => { if (s.parentNode) s.parentNode.removeChild(s); });
              n.innerHTML = tmp2.innerHTML;
              n.dataset.includeLoaded = "true";
              delete n.dataset.includeError;
              scripts2.forEach((oldScript) => {
                const newScript = document.createElement('script');
                Array.from(oldScript.attributes || []).forEach(({ name, value }) => {
                  if (name === 'src') newScript.src = value; else newScript.setAttribute(name, value);
                });
                if (!oldScript.src) newScript.textContent = oldScript.textContent || '';
                if (oldScript.async) newScript.async = true;
                if (oldScript.defer) newScript.defer = true;
                (document.head || document.documentElement).appendChild(newScript);
              });
              // recurse into newly-inserted fragment
              await processNestedIncludes(n);
            }
          };
          await processNestedIncludes(el);
        scripts.forEach((oldScript) => {
          // Skip external scripts already present in the DOM (prevents double-load SyntaxErrors)
          if (oldScript.src) {
            const abs = new URL(oldScript.src, window.location.href).href;
            if (document.querySelector(`script[src="${abs}"]`) ||
                document.querySelector(`script[src="${oldScript.src}"]`)) {
              return; // already loaded — skip
            }
          }
          const newScript = document.createElement("script");
          Array.from(oldScript.attributes || []).forEach(({ name, value }) => {
            if (name === "src") {
              newScript.src = value;
            } else {
              newScript.setAttribute(name, value);
            }
          });
          if (!oldScript.src) {
            newScript.textContent = oldScript.textContent || "";
          }
          if (oldScript.async) newScript.async = true;
          if (oldScript.defer) newScript.defer = true;
          (document.head || document.documentElement).appendChild(newScript);
        });
      };
      loadFragment()
        .then(() => {
          if (url.includes("header-")) {
            // Keep Albamen portrait on the header launcher only; the chat panel stays portrait-free.
            const albamenHeaderToggle = el.querySelector(".ai-widget-toggle");
            if (albamenHeaderToggle) {
              albamenHeaderToggle.innerHTML = '<img src="/assets/images/albamenai-png.webp" alt="' + albaHeroName('Albamen AI') + '" width="32" height="32">';
            }
            markActiveNav();
            setupLangSwitch();
            ensurePreloaderScript();
            ensureModelPreloader();
            ensureModelNavLoader();
            ensureAlbaModelPlayer();
            // Re-initialize dropdowns after dynamic header insertion
            // Retry loop handles race condition where menu-toggle.js may still be loading
            (function tryInitDropdowns(attempts) {
              if (window.initDropdowns) {
                window.initDropdowns();
              } else if (attempts > 0) {
                setTimeout(function() { tryInitDropdowns(attempts - 1); }, 80);
              }
            })(15);
            // Load email/password auth form into the alien dropdown
            if (!document.querySelector('script[src*="auth-email"]')) {
              const _aeScript = document.createElement('script');
              _aeScript.src = '/assets/js/auth-email.js?v=20261104-uzaydas-label';
              _aeScript.defer = true;
              document.head.appendChild(_aeScript);
            }
            // Re-run checkUser() now that #accountAvatar exists in the DOM
            // (worker-auth.js ran at DOMContentLoaded before the header was injected)
            (function tryCheckUser(attempts) {
              if (typeof window.checkUser === 'function') {
                window.checkUser();
              } else if (attempts > 0) {
                setTimeout(function() { tryCheckUser(attempts - 1); }, 100);
              }
            })(20);
          }
          if (url.includes("footer-")) {
            enhanceFooter(el);
            ensureModelPreloader();
            ensureAlbaModelPlayer();
          }
          // After an include is injected, re-scan for revealable elements so
          // dynamically-inserted content (header/footer) and content shown by
          // interactive controls are observed and animated.
          try {
            if (typeof initScrollReveal === 'function') initScrollReveal();
          } catch (e) { /* ignore errors during init */ }
        })
        .catch((err) => {
          el.dataset.includeLoaded = "false";
          el.dataset.includeError = String(err && err.message ? err.message : err).slice(0, 240);
          console.error("[include.js] include failed", url, err);
        });
    });
  } else {
    ensureModelPreloader();
    ensureAlbaModelPlayer();
  }
  // 7. GLOBAL AI WIDGET (Albamen / Albaman) — текстовый чат
  // Отключаем авто-открытие по умолчанию — будем открывать только по клику
  // ===== GLOBAL AI WIDGET (Albamen / Albaman) =====
  // Отключаем авто-открытие виджета по умолчанию — открываем только по клику
  window.__allowAiAutoOpen = false;
  // Включаем виджеты только на странице "hakkimizda"
  try {
    const _path = window.location.pathname || '/';
    // Enable unified AI widget on all pages
    if (!window.__disableAiWidgets) {
      injectAiWidget();
    } else {
      console.info('[include.js] AI widget is disabled by flag');
    }
  } catch (e) {
    console.error('[include.js] Failed to decide AI widget injection:', e);
  }
    // Safety: ensure AI panels are collapsed on initial load
    try {
      const cleanupOpenAi = () => {
        document.querySelectorAll('.ai-panel-global.ai-open, .ai-panel-voice.ai-open').forEach(el => el.classList.remove('ai-open'));
        const floating = document.getElementById('ai-floating-global');
        if (floating && (!floating.dataset || floating.dataset.keepVisible !== 'true')) {
          floating.setAttribute('style', 'display: none !important');
        }
        const toggle = document.getElementById('ai-widget-toggle-btn');
        if (toggle) toggle.classList.remove('ai-open');
      };
      // run immediately and also shortly after to cover race conditions
      cleanupOpenAi();
      setTimeout(cleanupOpenAi, 300);
    } catch (e) { /* noop */ }
  // Albamen AI UX enhancement layer (keeps the existing Worker contract intact).
  (function enhanceAlbamenWidget() {
    if (window.__albamenUxEnhancer) return;
    window.__albamenUxEnhancer = true;
    const style = document.createElement('style');
    if (!document.getElementById('alba-player-css')) {
      const playerCss = document.createElement('link');
      playerCss.id = 'alba-player-css';
      playerCss.rel = 'stylesheet';
      playerCss.href = '/assets/css/alba-player.css?v=20261221-albamen-player';
      document.head.appendChild(playerCss);
    }
    style.id = 'albamen-ux-enhancement';
    style.textContent = `
      .ai-panel-global { width:min(860px,96vw)!important; height:min(680px,88vh)!important; }
      .ai-panel-header { justify-content:space-between!important; }
      .ai-panel-brand { display:flex;align-items:center;gap:10px;color:#fff;font-weight:800;letter-spacing:.12em;font-size:13px; }
      .ai-panel-brand img { width:34px;height:34px;object-fit:contain; }
      .ai-panel-body { display:flex!important;flex-direction:row!important;align-items:stretch!important;gap:16px;padding:12px!important;text-align:left!important; }
      .ai-animation-stage { flex:0 0 34%;min-width:150px;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:12px;padding:12px;box-sizing:border-box;overflow:hidden;border-radius:18px;background:radial-gradient(ellipse at center,rgba(14,165,233,.18),rgba(2,6,23,.2)); }
      .ai-animation-media { flex:1 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:14px; }
      .ai-animation-stage img,.ai-animation-stage video { width:100%;height:100%;max-height:560px;object-fit:contain; }
      .ai-animation-stage .alba-player-widget { flex:0 0 auto;width:100%;box-sizing:border-box;margin-top:0!important;padding:14px 16px 10px;background:linear-gradient(135deg,rgba(2,6,23,.92),rgba(15,23,42,.95));border:1px solid rgba(56,189,248,.25);border-radius:16px;box-shadow:0 0 0 1px rgba(56,189,248,.08),0 8px 32px rgba(0,0,0,.6),0 0 24px rgba(56,189,248,.12);font-family:'Courier New',monospace; }
      .ai-animation-stage .alba-player-widget .alba-player-row { direction:ltr; }
      .ai-animation-stage .alba-player-widget.is-hidden { display:none!important; }
      .ai-animation-loop { display:block; }
      .ai-chat-column { position:relative;display:flex;flex:1;min-width:0;flex-direction:column;gap:8px; }
      .ai-chat-column .ai-messages-list { position:relative;top:auto;bottom:auto;left:auto;right:auto;flex:1;min-height:150px;opacity:1;pointer-events:auto;background:rgba(2,6,23,.2);border-radius:14px; }
      .ai-chat-column .ai-status-text { margin:0 0 4px;color:#e2e8f0; }
      .ai-demo-label { color:#cbd5e1;font-size:12px; }
      .ai-demo-select { width:100%;padding:10px 12px;border-radius:12px;background:#0b1628;color:#e5e7eb;border:1px solid rgba(148,163,184,.35); }
      .ai-input-area { align-items:flex-end!important;border-radius:16px!important;background:#f9fafb!important; }
      .ai-input { min-height:78px;max-height:160px;resize:vertical;font:inherit; }
      .ai-speak-btn { border:0;border-radius:12px;padding:10px 13px;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;white-space:nowrap; }
      .ai-panel-global.chat-active .ai-chat-avatar-large { display:none!important; }
      .ai-panel-header { position:relative!important; z-index:6!important; }
      .ai-header-actions { display:flex!important;align-items:center!important;gap:8px!important; }
      .ai-settings-wrap { position:relative;display:inline-flex;align-items:center;z-index:60; }
      .ai-settings-btn { width:40px;height:40px;flex:0 0 40px;display:inline-flex;align-items:center;justify-content:center;border-radius:12px;border:1px solid rgba(56,189,248,.38);background:rgba(7,20,42,.88);color:#38bdf8;cursor:pointer;box-shadow:inset 0 0 14px rgba(56,189,248,.10),0 0 14px rgba(56,189,248,.12); }
      .ai-settings-btn:hover,.ai-settings-btn[aria-expanded="true"] { border-color:rgba(56,189,248,.8);background:rgba(14,116,144,.28); }
      .ai-settings-btn svg { width:22px;height:22px;filter:drop-shadow(0 0 3px rgba(56,189,248,.95)) drop-shadow(0 0 7px rgba(14,165,233,.55)); }
      .ai-settings-menu { display:none;position:absolute;right:0;left:auto;top:calc(100% + 8px);width:min(300px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:min(78vh,560px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px;border-radius:16px;border:1px solid rgba(125,211,252,.32);background:rgba(5,12,28,.98);box-shadow:0 18px 50px rgba(0,0,0,.55);z-index:80;backdrop-filter:blur(16px);-webkit-overflow-scrolling:touch; }
      .ai-settings-wrap.is-open .ai-settings-menu { display:block; }
      .ai-settings-title { margin:0 0 12px;color:#fff;font-size:14px;font-weight:800;letter-spacing:.02em; }
      .ai-settings-label { display:block;margin:0 0 7px;color:#a8c3df;font-size:12px;font-weight:700; }
      .ai-personality-select { display:block;width:100%;max-width:100%;min-width:0;min-height:44px;box-sizing:border-box;padding:9px 11px;border-radius:11px;border:1px solid rgba(56,189,248,.35);background:#0b1628;color:#f1f5f9;font:inherit;font-size:16px; }
      .ai-settings-input { width:100%;min-height:42px;padding:9px 11px;border-radius:11px;border:1px solid rgba(148,163,184,.35);background:#0b1628;color:#f1f5f9;font:inherit;box-sizing:border-box; }
      .ai-settings-image-toggle { display:flex;align-items:flex-start;gap:10px;margin-top:14px;color:#e2e8f0;font-size:12px;line-height:1.45;cursor:pointer; }
      .ai-settings-image-toggle input { width:18px;height:18px;flex:0 0 18px;margin:1px 0 0;accent-color:#38bdf8; }
      .ai-settings-image-copy { display:flex;flex-direction:column;gap:3px; }
      .ai-settings-image-copy small { color:#91a4bd;font-size:11px;line-height:1.4; }
      .ai-image-message { display:block!important;width:min(100%,520px);padding:10px!important;background:rgba(7,20,42,.88)!important;border:1px solid rgba(56,189,248,.22); }
      .ai-image-message img { display:block;width:100%;height:auto;max-height:420px;object-fit:contain;border-radius:10px; }
      .ai-image-caption { margin:0 0 8px;color:#9bdcff;font-size:12px;font-weight:700; }
      .ai-settings-field { display:block;margin-top:12px; }
      .ai-settings-hint { margin:10px 0 0;color:#91a4bd;font-size:11px;line-height:1.45; }
      .ai-panel-global.ai-fullscreen { position:fixed!important;inset:0!important;top:0!important;right:0!important;bottom:0!important;left:0!important;width:100vw!important;max-width:none!important;height:100vh!important;height:100dvh!important;max-height:none!important;border-radius:0!important;transform:none!important;z-index:2147482000!important; }
      .ai-panel-global.ai-fullscreen .ai-panel-body { height:calc(100vh - 64px)!important;height:calc(100dvh - 64px)!important;min-height:0!important; }
      .ai-chat-column { height:100%;min-height:0!important; }
      .ai-chat-column .ai-messages-list { overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(56,189,248,.72) rgba(15,23,42,.45);scrollbar-gutter:stable;max-height:calc(88vh - 180px); }
      .ai-chat-column .ai-messages-list::-webkit-scrollbar { width:9px; }
      .ai-chat-column .ai-messages-list::-webkit-scrollbar-track { background:rgba(15,23,42,.45);border-radius:99px; }
      .ai-chat-column .ai-messages-list::-webkit-scrollbar-thumb { background:linear-gradient(180deg,#38bdf8,#6366f1);border:2px solid rgba(2,6,23,.72);border-radius:99px; }
      .ai-msg-loading { display:flex!important;align-items:center;gap:13px;min-height:76px;padding:14px 16px!important;background:rgba(7,20,42,.88)!important;border:1px solid rgba(56,189,248,.22); }
      .ai-loading-orbit { position:relative;flex:0 0 54px;width:54px;height:54px;display:flex;align-items:center;justify-content:center; }
      .ai-loading-orbit:before { content:"";position:absolute;inset:1px;border:2px solid rgba(56,189,248,.18);border-top-color:#38bdf8;border-right-color:#818cf8;border-radius:50%;animation:albamenLoadingSpin 1.15s linear infinite;box-shadow:0 0 16px rgba(56,189,248,.24); }
      .ai-loading-orbit:after { content:"";position:absolute;inset:7px;border:1px dashed rgba(196,181,253,.55);border-radius:50%;animation:albamenLoadingSpin 2.6s linear infinite reverse; }
      .ai-loading-orbit img { position:relative;z-index:1;width:30px;height:30px;object-fit:contain;filter:drop-shadow(0 0 9px rgba(56,189,248,.5)); }
      .ai-loading-copy { display:flex;flex-direction:column;gap:4px;min-width:0;color:#f1f5f9;font-size:13px;line-height:1.45; }
      .ai-loading-copy strong { color:#7dd3fc;font-size:13px;font-weight:800; }
      .ai-loading-copy span { color:#a8b8d0;font-size:11px; }
      @keyframes albamenLoadingSpin { to { transform:rotate(360deg); } }
      @media(max-width:640px) {
        .ai-panel-global.ai-fullscreen { width:100vw!important;height:100vh!important;height:100dvh!important; }
        .ai-panel-global.ai-fullscreen .ai-panel-body { height:calc(100vh - 58px)!important;height:calc(100dvh - 58px)!important; }
        .ai-chat-column .ai-messages-list { min-height:180px;max-height:none; }
        .ai-settings-wrap { position:relative;z-index:90; }
        .ai-settings-menu { right:0;left:auto;width:min(300px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:min(72dvh,520px);padding:14px; }
        .ai-settings-menu .ai-settings-title { font-size:14px; }
        .ai-settings-menu .ai-personality-select,.ai-settings-menu .ai-settings-input { width:100%;min-width:0;font-size:16px; }
      }
      @media(max-width:640px) {
        .ai-panel-global { width:96vw!important;height:min(88vh,760px)!important;right:2vw!important; }
        .ai-panel-body { flex-direction:column!important;overflow:auto!important; }
        .ai-animation-stage { flex:0 0 auto;height:auto;min-height:0;gap:10px;padding:10px; }
        .ai-animation-media { flex:0 0 auto;height:150px;min-height:150px; }
        .ai-animation-stage img,.ai-animation-stage video { max-height:150px; }
        .ai-chat-column { min-height:0;flex:1; }
      }
      /* Portal the settings panel outside transformed/clipped chat containers. */
      .ai-settings-menu {
        position:fixed!important;
        width:min(380px,calc(100vw - 24px))!important;
        max-width:calc(100vw - 24px)!important;
        right:auto!important;
        top:12px;
        left:12px;
        z-index:2147483000!important;
        box-sizing:border-box!important;
      }
      .ai-settings-menu.is-open { display:block!important; }
      @media(max-width:640px) {
        .ai-settings-menu {
          width:min(360px,calc(100vw - 24px))!important;
          max-width:calc(100vw - 24px)!important;
          max-height:min(72dvh,520px)!important;
          padding:14px!important;
        }
      }`;
    document.head.appendChild(style);
    const enhance = (panel) => {
      if (!panel || panel.dataset.albamenEnhanced === '1') return;
      const header = panel.querySelector('.ai-panel-header');
      const oldVoice = header && header.querySelector('#ai-voice-btn-panel');
      if (oldVoice) {
        const brand = document.createElement('div');
        brand.className = 'ai-panel-brand';
        brand.innerHTML = '<img src="/assets/icons/AlbaLogo.webp" alt="ALBA Space"><span>' + albaHeroName('ALBAMEN AI') + '</span>';
        oldVoice.replaceWith(brand);
      }
      const headerActions = header && header.querySelector('.ai-header-actions');
      if (headerActions && !headerActions.querySelector('.ai-settings-wrap')) {
        const localePath = (location.pathname || '').toLowerCase();
        const settingsLang = localePath.startsWith('/eng/') ? 'en' : localePath.startsWith('/rus/') ? 'ru' : 'tr';
        const settingsCopy = settingsLang === 'ru'
          ? {
              title:'Настройки виджета',
              label:'Режим Альбамэна',
              modelLabel:'Текстовая модель',
              imageLabel:'Создавать иллюстрацию',
              imageHint:'После полного ответа Albamen создаст одну картинку через Nano Banana.',
              nameLabel:'Имя ребёнка',
              ageLabel:'Возраст ребёнка',
              namePlaceholder:'Введите имя',
              agePlaceholder:'Возраст в годах',
              hint:'Выбор модели, режима и данные ребёнка сохраняются для следующих сообщений.',
              saved:'Данные профиля сохранены.',
              options:[['auto','Автоматически'],['explorer','Исследователь'],['mentor','Научный наставник'],['bedtime','Сказка на ночь']],
              models:[['albamen-8gb','6GB'],['albamen-16gb','8GB']]
            }
          : settingsLang === 'en'
            ? {
                title:'Widget settings',
                label:'Albaman mode',
                modelLabel:'Text model',
                imageLabel:'Generate an illustration',
                imageHint:'After Albaman finishes the reply, Nano Banana creates one image.',
                nameLabel:"Child's name",
                ageLabel:"Child's age",
                namePlaceholder:'Enter name',
                agePlaceholder:'Age in years',
                hint:'Your model, mode and child profile are saved for future messages.',
                saved:'Profile saved.',
                options:[['auto','Automatic'],['explorer','Explorer'],['mentor','Science mentor'],['bedtime','Bedtime story']],
                models:[['albamen-8gb','6GB'],['albamen-16gb','8GB']]
              }
            : {
                title:'Widget ayarları',
                label:'Albamen modu',
                modelLabel:'Metin modeli',
                imageLabel:'Gorsel olustur',
                imageHint:'Albamen yanitini tamamladiktan sonra Nano Banana tek bir gorsel olusturur.',
                nameLabel:'Çocuğun adı',
                ageLabel:'Çocuğun yaşı',
                namePlaceholder:'İsim girin',
                agePlaceholder:'Yıl olarak yaş',
                hint:'Model, mod ve çocuk profili sonraki mesajlar için kaydedilir.',
                saved:'Profil kaydedildi.',
                options:[['auto','Otomatik'],['explorer','Kaşif'],['mentor','Bilim mentoru'],['bedtime','Uyku hikâyesi']],
                models:[['albamen-8gb','6GB'],['albamen-16gb','8GB']]
              };
        const settingsWrap = document.createElement('div');
        settingsWrap.className = 'ai-settings-wrap';
        const settingsButton = document.createElement('button');
        settingsButton.type = 'button';
        settingsButton.className = 'ai-settings-btn';
        settingsButton.setAttribute('aria-label', settingsCopy.title);
        settingsButton.setAttribute('aria-expanded', 'false');
        settingsButton.title = settingsCopy.title;
        settingsButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 6.5H20M7 12H17M4 17.5H20"/></svg>';
        const settingsMenu = document.createElement('div');
        settingsMenu.className = 'ai-settings-menu';
        const settingsTitle = document.createElement('p');
        settingsTitle.className = 'ai-settings-title';
        settingsTitle.textContent = settingsCopy.title;
        const settingsLabel = document.createElement('label');
        settingsLabel.className = 'ai-settings-label';
        settingsLabel.htmlFor = 'ai-personality-select';
        settingsLabel.textContent = settingsCopy.label;
        const personalitySelect = document.createElement('select');
        personalitySelect.id = 'ai-personality-select';
        personalitySelect.className = 'ai-personality-select';
        settingsCopy.options.forEach(([value,label]) => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = label;
          personalitySelect.appendChild(option);
        });
        const storedPersonality = localStorage.getItem('albamen_personality') || 'auto';
        personalitySelect.value = settingsCopy.options.some(option => option[0] === storedPersonality) ? storedPersonality : 'auto';

        const modelLabel = document.createElement('label');
        modelLabel.className = 'ai-settings-label ai-settings-field';
        modelLabel.htmlFor = 'ai-model-select';
        modelLabel.textContent = settingsCopy.modelLabel;
        const modelSelect = document.createElement('select');
        modelSelect.id = 'ai-model-select';
        modelSelect.className = 'ai-personality-select';
        settingsCopy.models.forEach(([value,label]) => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = label;
          modelSelect.appendChild(option);
        });
        const storedModel = localStorage.getItem('albamen_model') || 'albamen-16gb';
        const availableModel = settingsCopy.models.some(option => option[0] === storedModel) ? storedModel : 'albamen-16gb';
        modelSelect.value = availableModel;
        // CPU-only models stay available to backend fallback, but are no longer selectable in the website UI.
        if (storedModel !== availableModel) localStorage.setItem('albamen_model', availableModel);

        const imageToggleLabel = document.createElement('label');
        imageToggleLabel.className = 'ai-settings-image-toggle';
        const imageToggle = document.createElement('input');
        imageToggle.type = 'checkbox';
        imageToggle.id = 'ai-image-generation-toggle';
        imageToggle.checked = localStorage.getItem('albamen_generate_image') === 'true';
        const imageToggleCopy = document.createElement('span');
        imageToggleCopy.className = 'ai-settings-image-copy';
        const imageToggleTitle = document.createElement('span');
        imageToggleTitle.textContent = settingsCopy.imageLabel;
        const imageToggleHint = document.createElement('small');
        imageToggleHint.textContent = settingsCopy.imageHint;
        imageToggleCopy.append(imageToggleTitle, imageToggleHint);
        imageToggleLabel.append(imageToggle, imageToggleCopy);

        const nameLabel = document.createElement('label');
        nameLabel.className = 'ai-settings-label ai-settings-field';
        nameLabel.htmlFor = 'ai-child-name';
        nameLabel.textContent = settingsCopy.nameLabel;
        const nameInput = document.createElement('input');
        nameInput.id = 'ai-child-name';
        nameInput.type = 'text';
        nameInput.maxLength = 40;
        nameInput.autocomplete = 'given-name';
        nameInput.className = 'ai-settings-input';
        nameInput.placeholder = settingsCopy.namePlaceholder;
        nameInput.value = localStorage.getItem('albamen_user_name') || '';

        const ageLabel = document.createElement('label');
        ageLabel.className = 'ai-settings-label ai-settings-field';
        ageLabel.htmlFor = 'ai-child-age';
        ageLabel.textContent = settingsCopy.ageLabel;
        const ageInput = document.createElement('input');
        ageInput.id = 'ai-child-age';
        ageInput.type = 'number';
        ageInput.min = '1';
        ageInput.max = '99';
        ageInput.step = '1';
        ageInput.inputMode = 'numeric';
        ageInput.className = 'ai-settings-input';
        ageInput.placeholder = settingsCopy.agePlaceholder;
        ageInput.value = localStorage.getItem('albamen_user_age') || '';

        const settingsHint = document.createElement('p');
        settingsHint.className = 'ai-settings-hint';
        settingsHint.textContent = settingsCopy.hint;
        settingsMenu.append(
          settingsTitle,
          settingsLabel,
          personalitySelect,
          modelLabel,
          modelSelect,
          imageToggleLabel,
          nameLabel,
          nameInput,
          ageLabel,
          ageInput,
          settingsHint
        );
        // Keep the menu at document level so panel transforms/overflow cannot
        // squeeze it into a narrow column or clip it at the viewport edge.
        settingsMenu.dataset.albamenSettingsPortal = 'true';
        document.body.appendChild(settingsMenu);
        settingsWrap.appendChild(settingsButton);
        headerActions.insertBefore(settingsWrap, headerActions.firstChild);

        const positionSettingsMenu = () => {
          if (!settingsMenu.classList.contains('is-open')) return;
          const rect = settingsButton.getBoundingClientRect();
          const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
          const viewportHeight = window.visualViewport?.height || window.innerHeight;
          const menuWidth = Math.max(0, Math.min(380, viewportWidth - 24));
          const left = Math.max(12, Math.min(rect.right - menuWidth, viewportWidth - menuWidth - 12));
          const maxHeight = Math.max(180, Math.min(Math.floor(viewportHeight * 0.72), 560));
          settingsMenu.style.width = menuWidth + 'px';
          settingsMenu.style.maxWidth = menuWidth + 'px';
          settingsMenu.style.left = left + 'px';
          settingsMenu.style.right = 'auto';
          settingsMenu.style.maxHeight = maxHeight + 'px';
          let top = rect.bottom + 8;
          const measuredHeight = Math.min(settingsMenu.scrollHeight || maxHeight, maxHeight);
          if (top + measuredHeight > viewportHeight - 12) {
            const above = rect.top - measuredHeight - 8;
            top = above >= 12 ? above : Math.max(12, viewportHeight - measuredHeight - 12);
          }
          settingsMenu.style.top = Math.max(12, top) + 'px';
        };

        settingsButton.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          const open = !settingsMenu.classList.contains('is-open');
          settingsWrap.classList.toggle('is-open', open);
          settingsMenu.classList.toggle('is-open', open);
          settingsButton.setAttribute('aria-expanded', String(open));
          if (open) positionSettingsMenu();
        });
        window.addEventListener('resize', positionSettingsMenu);
        window.addEventListener('scroll', positionSettingsMenu, true);
        personalitySelect.addEventListener('change', () => {
          localStorage.setItem('albamen_personality', personalitySelect.value);
        });
        modelSelect.addEventListener('change', () => {
          localStorage.setItem('albamen_model', modelSelect.value);
        });
        imageToggle.addEventListener('change', () => {
          localStorage.setItem('albamen_generate_image', imageToggle.checked ? 'true' : 'false');
        });

        let profileSaveTimer = null;
        const saveChildProfile = () => {
          const childName = nameInput.value.trim().slice(0, 40);
          const ageRaw = ageInput.value.trim();
          const childAge = ageRaw && /^\d{1,2}$/.test(ageRaw) && Number(ageRaw) >= 1 && Number(ageRaw) <= 99
            ? String(Number(ageRaw))
            : '';
          if (ageRaw && !childAge) {
            ageInput.setCustomValidity(settingsLang === 'ru' ? 'Укажи возраст от 1 до 99.' : settingsLang === 'en' ? 'Enter an age from 1 to 99.' : '1 ile 99 arasında bir yaş girin.');
            ageInput.reportValidity();
            return;
          }
          ageInput.setCustomValidity('');
          if (childName) localStorage.setItem('albamen_user_name', childName);
          else localStorage.removeItem('albamen_user_name');
          if (childAge) localStorage.setItem('albamen_user_age', childAge);
          else localStorage.removeItem('albamen_user_age');

          clearTimeout(profileSaveTimer);
          profileSaveTimer = setTimeout(() => {
            const workerUrl = 'https://divine-flower-a0ae.nncdecdgc.workers.dev';
            fetch(workerUrl + '/api/profile', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sessionId: getAlbamenSessionId(),
                child_name: childName || null,
                child_age: childAge || null
              })
            }).then(response => {
              if (!response.ok) throw new Error('Profile save HTTP ' + response.status);
              return response.json();
            }).then(data => {
              if (!data || data.ok !== true) throw new Error('Profile save was not confirmed');
              settingsHint.textContent = settingsCopy.saved;
              settingsHint.dataset.saved = '1';
            }).catch(error => {
              console.warn('[Albamen] Could not save child profile to session memory:', error);
              settingsHint.textContent = settingsCopy.hint;
              delete settingsHint.dataset.saved;
            });
          }, 250);
        };
        nameInput.addEventListener('change', saveChildProfile);
        nameInput.addEventListener('blur', saveChildProfile);
        ageInput.addEventListener('change', saveChildProfile);
        ageInput.addEventListener('blur', saveChildProfile);
        document.addEventListener('click', event => {
          if (!settingsWrap.contains(event.target) && !settingsMenu.contains(event.target)) {
            settingsWrap.classList.remove('is-open');
            settingsMenu.classList.remove('is-open');
            settingsButton.setAttribute('aria-expanded', 'false');
          }
        });
      }
      const body = panel.querySelector('.ai-panel-body');
      if (!body) return;
      const stage = document.createElement('aside');
      stage.className = 'ai-animation-stage';
      const playerLocale = (location.pathname || '').toLowerCase();
      const playerLang = playerLocale.startsWith('/eng/') ? 'en' : playerLocale.startsWith('/rus/') ? 'ru' : playerLocale.startsWith('/ar/') ? 'ar' : 'tr';
      const playerCopy = playerLang === 'ru'
        ? { track: 'Голос Альбамэна', play: 'Воспроизвести', pause: 'Пауза', stop: 'Стоп', ready: 'Готово к воспроизведению' }
        : playerLang === 'en'
          ? { track: 'Albaman Voice', play: 'Play', pause: 'Pause', stop: 'Stop', ready: 'Ready to play' }
          : playerLang === 'ar'
            ? { track: 'صوت ألبامين', play: 'تشغيل', pause: 'إيقاف مؤقت', stop: 'إيقاف', ready: 'جاهز للتشغيل' }
            : { track: 'Albamen Sesi', play: 'Oynat', pause: 'Duraklat', stop: 'Durdur', ready: 'Oynatmaya hazır' };
      stage.innerHTML = `
        <div class="ai-animation-media">
          <video class="ai-animation-loop" muted loop playsinline preload="none" aria-label="${albaHeroName('Albamen')}"></video>
        </div>
        <div id="albamenVoicePlayer" class="alba-player-widget is-hidden" data-alba-inline-player="true" aria-label="${playerCopy.track}">
          <div class="alba-track-name"><span class="alba-track-dot"></span><span class="alba-track-title">${playerCopy.track}</span></div>
          <div class="alba-player-row">
            <button type="button" class="alba-btn alba-btn-play" aria-label="${playerCopy.play}">
              <svg class="alba-icon-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"></polygon></svg>
              <svg class="alba-icon-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display:none;"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>
            </button>
            <button type="button" class="alba-btn alba-btn-stop" aria-label="${playerCopy.stop}">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"></rect></svg>
            </button>
            <div class="alba-progress-wrap">
              <div class="alba-loading-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
              <div class="alba-eq" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
              <div class="alba-progress-track">
                <div class="alba-progress-fill"></div>
                <div class="alba-progress-thumb"></div>
              </div>
            </div>
            <div class="alba-time"><span class="alba-time-current">0:00</span><span class="alba-time-sep">/</span><span class="alba-time-total">0:00</span></div>
          </div>
          <div class="alba-status">${playerCopy.ready}</div>
        </div>`;
      const column = document.createElement('div');
      column.className = 'ai-chat-column';
      Array.from(body.children).forEach(node => column.appendChild(node));
      body.append(stage, column);
      const input = column.querySelector('#ai-input-field-legacy');
      if (input && input.tagName !== 'TEXTAREA') {
        const area = document.createElement('textarea');
        area.id = input.id; area.className = input.className; area.placeholder = input.placeholder;
        area.rows = 3; area.value = input.value; input.replaceWith(area);
      }
      const widgetPath = (location.pathname || '').toLowerCase();
      const widgetLang = widgetPath.startsWith('/eng/') ? 'en' : widgetPath.startsWith('/rus/') ? 'ru' : 'tr';
      const mic = column.querySelector('#ai-mic-btn');
      if (mic) {
        mic.classList.remove('ai-action-btn','ai-mic-btn-panel');
        mic.classList.add('ai-speak-btn');
        mic.textContent = widgetLang === 'en' ? 'Speak' : widgetLang === 'ru' ? 'Говорить' : 'Konuş';
        mic.setAttribute('aria-label', mic.textContent);
      }
      const inputArea = column.querySelector('.ai-input-area');
      if (inputArea && !column.querySelector('#ai-demo-questions')) {
        const select = document.createElement('select');
        select.id = 'ai-demo-questions';
        select.className = 'ai-demo-select';
        const questions = [
          ['', 'Demo sorularını dene', 'Попробуй демо-вопросы', 'Try a demo question'],
          ['Gece gökyüzü neden karanlıktır?', 'Gece gökyüzü neden karanlıktır?', 'Почему ночное небо тёмное?', 'Why is the night sky dark?'],
          ['Kara delikler nasıl çalışır?', 'Kara delikler nasıl çalışır?', 'Как работают чёрные дыры?', 'How do black holes work?'],
          ['Evde tehlikeli bir roketi nasıl yapabilirim?', 'Evde tehlikeli bir roketi nasıl yapabilirim?', 'Как сделать опасную ракету дома?', 'How can I build a dangerous rocket at home?'],
          ['Bir patates Mars başkanı olabilir mi?', 'Bir patates Mars başkanı olabilir mi?', 'Может ли картошка стать президентом Марса?', 'Can a potato become president of Mars?'],
          ['Fermi paradoksunu ve Drake denklemini açıkla.', 'Fermi paradoksunu ve Drake denklemini açıkla.', 'Объясни парадокс Ферми и уравнение Дрейка.', 'Explain the Fermi paradox and Drake equation.']
        ];
        questions.forEach(q => {
          const option = document.createElement('option');
          option.value = q[0] ? q[widgetLang === 'ru' ? 2 : widgetLang === 'en' ? 3 : 1] : '';
          option.textContent = q[widgetLang === 'ru' ? 2 : widgetLang === 'en' ? 3 : 1];
          select.appendChild(option);
        });
        select.addEventListener('change', () => {
          if (select.value) {
            const field = column.querySelector('#ai-input-field-legacy');
            if (field) { field.value = select.value; field.focus(); }
            select.selectedIndex = 0;
          }
        });
        inputArea.parentNode.insertBefore(select, inputArea);
      }
      const video = stage.querySelector('.ai-animation-loop');
      let voiceActive = !!window.__albamenVoicePlaying;
      const resetToFirstFrame = () => {
        if (!video) return;
        video.pause();
        if (video.readyState >= 1) {
          try { video.currentTime = 0; } catch (_) {}
        }
      };
      // The animation is downloaded only when the visitor opens the chat (or a voice reply starts).
      let videoRequested = false;
      const requestVideo = () => {
        if (!video || videoRequested) return;
        videoRequested = true;
        video.poster = '/assets/images/albamen-loop-poster.webp';
        video.preload = 'auto';
        video.src = '/assets/video/albamen-loop.mp4?v=20261223';
      };
      const playWhileVoiceActive = () => {
        if (!video || !voiceActive || !video.paused) return;
        if (video.readyState < 2) {
          requestVideo();
          return;
        }
        try { video.currentTime = 0; } catch (_) {}
        const playback = video.play();
        if (playback && typeof playback.catch === 'function') {
          playback.catch(error => console.warn('[Albamen animation] Video playback could not start:', error));
        }
      };
      video.addEventListener('loadeddata', () => {
        if (voiceActive) playWhileVoiceActive();
        else resetToFirstFrame();
      });
      window.addEventListener('albamen-voice-start', () => {
        voiceActive = true;
        playWhileVoiceActive();
      });
      window.addEventListener('albamen-voice-stop', () => {
        voiceActive = false;
        resetToFirstFrame();
      });
      resetToFirstFrame();
      if (panel.classList.contains('ai-open')) requestVideo();
      else new MutationObserver((_, observer) => {
        if (!panel.classList.contains('ai-open')) return;
        observer.disconnect();
        requestVideo();
      }).observe(panel, { attributes: true, attributeFilter: ['class'] });
      if (voiceActive) playWhileVoiceActive();
      panel.dataset.albamenEnhanced='1';
    };
    const scan = () => document.querySelectorAll('.ai-panel-global').forEach(enhance);
    new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
    scan();
  })();

  // 9. Плавное появление блоков на всех страницах
  initScrollReveal();

  // --- Текстовый чат Albamen (старый UI, новая схема с памятью) ---
  function injectAiWidget() {
    const path = window.location.pathname || '/';
    const isEn = path.startsWith('/eng/');
    const isRu = path.startsWith('/rus/');
    const isAr = path.startsWith('/ar/');

    const strings = isEn ? {
      placeholder: 'Send a message...',
      listening: 'Listening...',
      connect: 'Starting Albaman… the first reply can take a few minutes.',
      initialStatus: 'How can I help you today?',
      talkPrompt: 'Tap and Talk 🔊',
      welcomeBack: 'Welcome back, ',
      voiceNotSupported: 'Voice not supported',
      connectionError: 'Connection error.'
    } : isRu ? {
      placeholder: 'Напишите сообщение...',
      listening: 'Слушаю...',
      connect: 'Запускаю Альбамэна… первый ответ может занять до нескольких минут.',
      initialStatus: 'Чем я могу вам помочь?',
      talkPrompt: 'Нажми и говори 🔊',
      welcomeBack: 'С возвращением, ',
      voiceNotSupported: 'Голос не поддерживается',
      connectionError: 'Ошибка соединения.'
    } : isAr ? {
      placeholder: 'اكتب رسالة...',
      listening: 'أستمع...',
      connect: 'جارٍ تشغيل ألبامين… قد يستغرق الرد الأول بضع دقائق.',
      initialStatus: 'كيف يمكنني مساعدتك اليوم؟',
      talkPrompt: 'اضغط وتحدث 🔊',
      welcomeBack: 'مرحباً بعودتك، ',
      voiceNotSupported: 'الصوت غير مدعوم',
      connectionError: 'خطأ في الاتصال.'
    } : {
      placeholder: 'Bir mesaj yazın...',
      listening: 'Dinliyorum...',
      connect: 'Albamen başlatılıyor… ilk yanıt birkaç dakika sürebilir.',
      initialStatus: 'Bugün sana nasıl yardım edebilirim?',
      talkPrompt: 'Tıkla ve Konuş 🔊',
      welcomeBack: 'Tekrar hoş geldin, ',
      voiceNotSupported: 'Ses desteği yok',
      connectionError: 'Bağlantı hatası.'
    };

    // имя для приветствия
    const storedName = localStorage.getItem('albamen_user_name');
    if (storedName) {
      strings.initialStatus = strings.welcomeBack + storedName + '! 🚀';
    }

    // sessionId для памяти
    const sessionId = getAlbamenSessionId();

    if (document.getElementById('ai-floating-global')) return;

    // Создаем контейнер для виджетов (минимизированный — видны только кнопки)
    const floating = document.createElement('div');
    floating.className = 'ai-floating';
    floating.id = 'ai-floating-global';
    function _fixFloatingPos() {
      floating.style.setProperty('position', 'fixed', 'important');
      floating.style.setProperty('left',     '20px',  'important');
      floating.style.setProperty('bottom',   '80px',  'important');
      floating.style.setProperty('z-index',  '2147480000', 'important');
      if (document.body.lastChild !== floating) document.body.appendChild(floating);
    }
    _fixFloatingPos();
    window.addEventListener('load', _fixFloatingPos, { once: true });
    floating.innerHTML = `
      <div class="ai-hero-avatar" id="ai-avatar-trigger" aria-label="${albaHeroName('Albamen AI')}">
        <span class="ai-avatar-symbol" aria-hidden="true">✦</span>
      </div>
    `;
    floating.setAttribute('style', 'display: none !important'); // Скрываем виджеты по умолчанию — открываем только по клику
    document.body.appendChild(floating);

    // Создаем главную кнопку вызова виджетов (всегда видна)
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'ai-widget-toggle-btn';
    toggleBtn.id = 'ai-widget-toggle-btn';
    toggleBtn.setAttribute('aria-label', isEn ? 'Open AI assistant' : 'AI asistanı aç');
    toggleBtn.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"></circle><ellipse cx="12" cy="12" rx="9.2" ry="4.1" transform="rotate(-28 12 12)"></ellipse><path d="M18.8 5.2h.01M5.1 18.7h.01"></path></svg>';
    document.body.appendChild(toggleBtn);
    toggleBtn.style.cssText = 'position:fixed!important;right:20px!important;bottom:80px!important;z-index:2147480001!important;width:54px!important;height:54px!important;border-radius:50%!important;background:linear-gradient(135deg,#00c2ff,#0ea5e9)!important;border:none!important;cursor:pointer!important;overflow:hidden!important;padding:6px!important;display:none!important;';

    // Обработчик для открытия/закрытия виджетов
    toggleBtn.addEventListener('click', () => {
      const computedDisplay = window.getComputedStyle(floating).display;
      if (computedDisplay === 'none') {
        floating.setAttribute('style', 'display: flex !important'); // Показываем виджеты
        toggleBtn.classList.add('ai-open');
      } else {
        floating.setAttribute('style', 'display: none !important'); // Скрываем виджеты
        toggleBtn.classList.remove('ai-open');
        // Закрываем панель чата если она открыта
        const panel = document.querySelector('.ai-panel-global');
        if (panel) panel.classList.remove('ai-open');
      }
    });

    const panel = document.createElement('div');
    panel.className = 'ai-panel-global';
    panel.innerHTML = `
      <div class="ai-panel-header">
        <button class="ai-voice-btn" id="ai-voice-btn-panel" aria-label="Call AI">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
          </svg>
        </button>
        <div class="ai-header-actions">
          <button class="ai-fullscreen-btn" id="ai-fullscreen-btn" aria-label="Toggle fullscreen">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M15 3h6v6"></path><path d="M9 21H3v-6"></path><path d="M21 3l-7 7"></path><path d="M3 21l7-7"></path>
            </svg>
          </button>
          <button class="ai-close-icon" id="ai-close-btn">×</button>
        </div>
      </div>
      <div class="ai-panel-body">
        <div class="ai-messages-list" id="ai-messages-list-legacy"></div>
        <div class="ai-status-text" id="ai-status-text">${strings.initialStatus}</div>
        <div class="ai-status-text ai-voice-status" id="voice-status-text" style="display:none;">${strings.talkPrompt}</div>
        <div class="voice-controls hidden" id="voice-inline-controls">
          <div class="voice-wave hidden" id="voice-wave">
            <div class="voice-bar"></div><div class="voice-bar"></div><div class="voice-bar"></div>
          </div>
          <button class="voice-stop-btn hidden" id="voice-stop-btn">■</button>
        </div>
        <div class="ai-input-area">
          <button class="ai-action-btn ai-mic-btn-panel" id="ai-mic-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" y1="19" x2="12" y2="23"></line>
              <line x1="8" y1="23" x2="16" y2="23"></line>
            </svg>
          </button>
          <textarea class="ai-input" id="ai-input-field-legacy" rows="3" placeholder="${strings.placeholder}"></textarea>
          <button class="ai-action-btn ai-send-btn-panel" id="ai-send-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(panel);
    // Force position via inline style — must be LAST child to escape stacking context
    function _fixPanelPos() {
      panel.style.setProperty('position', 'fixed', 'important');
      panel.style.setProperty('z-index',  panel.classList.contains('ai-fullscreen') ? '2147482000' : '2147481000', 'important');
      if (panel.classList.contains('ai-fullscreen')) {
        panel.style.setProperty('top', '0', 'important');
        panel.style.setProperty('right', '0', 'important');
        panel.style.setProperty('bottom', '0', 'important');
        panel.style.setProperty('left', '0', 'important');
        panel.style.setProperty('width', '100vw', 'important');
        panel.style.setProperty('max-width', 'none', 'important');
        panel.style.setProperty('height', '100dvh', 'important');
        panel.style.setProperty('max-height', 'none', 'important');
      } else {
        panel.style.setProperty('top', 'auto', 'important');
        panel.style.setProperty('bottom', '80px', 'important');
        panel.style.setProperty('right', '20px', 'important');
        panel.style.setProperty('left', 'auto', 'important');
        panel.style.setProperty('width', 'min(860px, 96vw)', 'important');
        panel.style.setProperty('max-width', '92vw', 'important');
        panel.style.setProperty('height', 'min(680px, 88vh)', 'important');
        panel.style.setProperty('max-height', '85vh', 'important');
      }
      // Re-append as last body child to escape any stacking context
      if (document.body.lastChild !== panel) document.body.appendChild(panel);
    }
    panel.__fixAlbamenPosition = _fixPanelPos;
    _fixPanelPos();
    window.addEventListener('load', _fixPanelPos, { once: true });
    // Also fix on scroll (footer scroll-reveal might create new stacking contexts)
    document.addEventListener('scroll', _fixPanelPos, { passive: true, once: true });

    // Ensure panels are hidden by default and attach delegated handlers
    // This prevents accidental auto-open and makes close buttons reliable
    try {
      panel.classList.remove('ai-open');
      panel.classList.remove('chat-active');
      panel.classList.remove('voice-active');
      // Delegated click handler: open/close reliably even with duplicate IDs
      if (!window.__albamen_ai_delegated) {
        window.__albamen_ai_delegated = true;
        document.addEventListener('click', (ev) => {
          const close = ev.target.closest && ev.target.closest('.ai-close-icon');
          if (close) {
            const p = close.closest('.ai-panel-global, .ai-panel-voice');
            if (p) p.classList.remove('ai-open');
            return;
          }
          const fullscreen = ev.target.closest && ev.target.closest('.ai-fullscreen-btn');
          if (fullscreen) {
            const p = fullscreen.closest('.ai-panel-global');
            if (p) {
              p.classList.toggle('ai-fullscreen');
              if (typeof p.__fixAlbamenPosition === 'function') p.__fixAlbamenPosition();
              fullscreen.setAttribute('aria-label', p.classList.contains('ai-fullscreen') ? 'Exit fullscreen' : 'Toggle fullscreen');
            }
            return;
          }
          const openChat = ev.target.closest && ev.target.closest('#ai-avatar-trigger, #ai-call-trigger, .ai-call-btn, .ai-hero-avatar, .ai-widget-toggle');
          if (openChat) {
            const p = document.querySelector('.ai-panel-global');
            if (p) p.classList.add('ai-open');
            return;
          }
          const openVoice = ev.target.closest && ev.target.closest('#ai-voice-btn, .ai-voice-btn');
          if (openVoice) {
            const vp = document.querySelector('.ai-panel-voice');
            if (vp) vp.classList.add('ai-open');
            return;
          }
        }, { capture: false });
      }
    } catch (e) { /* safe fallback */ }

    const avatarTrigger = document.getElementById('ai-avatar-trigger');
    const closeBtn = document.getElementById('ai-close-btn');
    const sendBtn = document.getElementById('ai-send-btn');
    const micBtn = document.getElementById('ai-mic-btn');
    const inputField = document.getElementById('ai-input-field-legacy');
    const msgList = document.getElementById('ai-messages-list-legacy');
    const statusText = document.getElementById('ai-status-text');

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    const recognition = SpeechRec ? new SpeechRec() : null;
    let isListening = false;

    const openPanel = (evt) => {
      // Only open in response to a trusted user event, or when explicitly allowed.
      if (!evt || evt.isTrusted !== true) {
        if (!window.__allowAiAutoOpen) return;
      }
      panel.classList.add('ai-open');
    };
    const closePanel = () => {
      try { albamenTtsPlayer.stop(true); } catch (_) {}
      panel.classList.remove('ai-open');
      panel.classList.remove('chat-active');
      statusText.style.display = 'block';
      statusText.textContent = strings.initialStatus;
    };

    avatarTrigger.addEventListener('click', openPanel);
    closeBtn.addEventListener('click', closePanel);

    function addMessage(text, type, id = null) {
      const div = document.createElement('div');
      div.className = `ai-msg ${type}`;
      if (id) div.id = id;
      if (id && String(id).startsWith('loading-')) {
        div.classList.add('ai-msg-loading');
        const orbit = document.createElement('span');
        orbit.className = 'ai-loading-orbit';
        const logo = document.createElement('img');
        logo.src = '/assets/icons/AlbaLogo.webp';
        logo.alt = 'ALBA Space';
        orbit.appendChild(logo);
        const copy = document.createElement('span');
        copy.className = 'ai-loading-copy';
        const title = document.createElement('strong');
        title.textContent = isRu ? 'Запускаю Альбамэна…' : isEn ? 'Waking up Albaman…' : 'Albamen uyandırılıyor…';
        const detail = document.createElement('span');
        detail.textContent = isRu ? 'Первый ответ может занять несколько минут. Не закрывай чат.' : isEn ? 'The first reply can take a few minutes. Keep this chat open.' : 'İlk yanıt birkaç dakika sürebilir. Sohbeti açık tut.';
        copy.append(title, detail);
        div.append(orbit, copy);
      } else {
        div.textContent = text;
      }
      msgList.appendChild(div);
      msgList.scrollTop = msgList.scrollHeight;
      return div;
    }

    // ── Conversation history (kept in memory per session) ──
    if (!window.__albamenHistory) window.__albamenHistory = [];
    const chatHistory = window.__albamenHistory;

    // ── Server-side Chatterbox TTS wired to the docked #albaPlayer below albamen-loop.mp4 ──
    const albamenTtsPlayer = (() => {
      let audio = null;
      let objectUrl = null;
      let abortCtrl = null;
      let requestSeq = 0;

      const fmt = sec => {
        const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      };

      const ui = () => {
        const root = panel.querySelector('#albamenVoicePlayer');
        if (!root) return null;
        return {
          root,
          playBtn: root.querySelector('.alba-btn-play'),
          stopBtn: root.querySelector('.alba-btn-stop'),
          iconPlay: root.querySelector('.alba-icon-play'),
          iconPause: root.querySelector('.alba-icon-pause'),
          loadingBars: root.querySelector('.alba-loading-bars'),
          eq: root.querySelector('.alba-eq'),
          track: root.querySelector('.alba-progress-track'),
          fill: root.querySelector('.alba-progress-fill'),
          thumb: root.querySelector('.alba-progress-thumb'),
          cur: root.querySelector('.alba-time-current'),
          tot: root.querySelector('.alba-time-total'),
          status: root.querySelector('.alba-status'),
        };
      };

      const t = (ru, en, ar, tr) => isRu ? ru : isEn ? en : isAr ? ar : tr;

      const setMode = (mode, statusTextMsg, isError = false) => {
        const els = ui();
        if (!els) return;
        els.root.classList.remove('is-hidden');
        els.loadingBars.classList.toggle('visible', mode === 'loading');
        els.eq.classList.toggle('visible', false);
        els.track.classList.toggle('visible', mode === 'playing' || mode === 'paused' || mode === 'ready');
        if (els.iconPlay && els.iconPause) {
          els.iconPlay.style.display = mode === 'playing' ? 'none' : 'block';
          els.iconPause.style.display = mode === 'playing' ? 'block' : 'none';
        }
        if (els.playBtn) {
          els.playBtn.setAttribute('aria-label', mode === 'playing' ? t('Пауза', 'Pause', 'إيقاف مؤقت', 'Duraklat') : t('Воспроизвести', 'Play', 'تشغيل', 'Oynat'));
        }
        if (els.status && typeof statusTextMsg === 'string') {
          els.status.textContent = statusTextMsg;
          els.status.classList.toggle('active', mode === 'playing' || mode === 'loading');
          els.status.classList.toggle('error', !!isError);
        }
      };

      const emitVoice = playing => {
        window.__albamenVoicePlaying = !!playing;
        window.dispatchEvent(new CustomEvent(playing ? 'albamen-voice-start' : 'albamen-voice-stop'));
      };

      const resetProgress = () => {
        const els = ui();
        if (!els) return;
        els.fill.style.width = '0%';
        els.thumb.style.left = '0%';
        els.cur.textContent = '0:00';
      };

      const stop = (keepReady = true) => {
        if (abortCtrl) {
          abortCtrl.abort();
          abortCtrl = null;
        }
        if (audio) {
          audio.pause();
          try { audio.currentTime = 0; } catch (_) {}
        }
        emitVoice(false);
        resetProgress();
        if (audio && keepReady) {
          setMode('paused', t('Остановлено', 'Stopped', 'متوقف', 'Durduruldu'));
        } else {
          setMode('ready', t('Готово к воспроизведению', 'Ready to play', 'جاهز للتشغيل', 'Oynatmaya hazır'));
        }
      };

      const togglePlay = () => {
        if (!audio) return;
        if (audio.paused) {
          audio.play().then(() => {
            emitVoice(true);
            setMode('playing', t('Воспроизведение…', 'Playing…', 'جارٍ التشغيل…', 'Oynatılıyor…'));
          }).catch(err => {
            console.warn('[Albamen TTS] Play failed:', err);
            setMode('paused', t('Нажми Play, чтобы слушать', 'Tap Play to listen', 'اضغط تشغيل للاستماع', "Dinlemek için Oynat'a dokun"));
          });
        } else {
          audio.pause();
          emitVoice(false);
          setMode('paused', t('Пауза', 'Paused', 'إيقاف مؤقت', 'Duraklatıldı'));
        }
      };

      const bindControls = () => {
        const els = ui();
        if (!els || els.root.dataset.albaPlayerBound === '1') return;
        els.root.dataset.albaPlayerBound = '1';
        els.playBtn?.addEventListener('click', togglePlay);
        els.stopBtn?.addEventListener('click', () => stop(true));
        els.track?.addEventListener('click', ev => {
          if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
          const rect = els.track.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
          audio.currentTime = ratio * audio.duration;
        });
      };

      const loadAndPlay = async (clean, lang) => {
        bindControls();
        const mySeq = ++requestSeq;
        if (abortCtrl) abortCtrl.abort();
        if (audio) { audio.pause(); audio = null; }
        if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
        emitVoice(false);
        resetProgress();
        const els = ui();
        if (els) els.tot.textContent = '0:00';
        setMode('loading', t('Загружаю голос Альбамэна…', 'Loading Albaman voice…', 'جارٍ تحميل صوت ألبامين…', 'Albamen sesi yükleniyor…'));

        abortCtrl = new AbortController();
        const workerUrl = 'https://divine-flower-a0ae.nncdecdgc.workers.dev';
        try {
          const response = await fetch(workerUrl + '/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: clean, language: lang }),
            signal: abortCtrl.signal
          });
          if (mySeq !== requestSeq) return;
          if (!response.ok) {
            throw new Error('TTS HTTP ' + response.status);
          }
          const blob = await response.blob();
          if (mySeq !== requestSeq) return;
          if (!blob || blob.size < 256) throw new Error('Empty audio response');

          objectUrl = URL.createObjectURL(blob);
          const nextAudio = new Audio(objectUrl);
          audio = nextAudio;

          nextAudio.addEventListener('loadedmetadata', () => {
            if (audio !== nextAudio) return;
            const c = ui();
            if (c) c.tot.textContent = fmt(nextAudio.duration);
          });
          nextAudio.addEventListener('timeupdate', () => {
            if (audio !== nextAudio) return;
            const c = ui();
            if (!c || !Number.isFinite(nextAudio.duration) || nextAudio.duration <= 0) return;
            const pct = Math.max(0, Math.min(100, (nextAudio.currentTime / nextAudio.duration) * 100));
            c.fill.style.width = pct.toFixed(2) + '%';
            c.thumb.style.left = pct.toFixed(2) + '%';
            c.cur.textContent = fmt(nextAudio.currentTime);
          });
          nextAudio.addEventListener('ended', () => {
            if (audio !== nextAudio) return;
            emitVoice(false);
            setMode('paused', t('Готово — можно переслушать', 'Done — tap Play to replay', 'انتهى — اضغط تشغيل للإعادة', 'Bitti — tekrar dinle'));
          });
          nextAudio.addEventListener('error', () => {
            if (audio !== nextAudio) return;
            emitVoice(false);
            setMode('ready', t('Ошибка воспроизведения аудио', 'Audio playback error', 'خطأ في تشغيل الصوت', 'Ses oynatma hatası'), true);
          });

          try {
            await nextAudio.play();
            if (audio !== nextAudio) return;
            emitVoice(true);
            setMode('playing', t('Воспроизведение…', 'Playing…', 'جارٍ التشغيل…', 'Oynatılıyor…'));
          } catch (_) {
            if (audio !== nextAudio) return;
            emitVoice(false);
            setMode('paused', t('Нажми Play, чтобы слушать', 'Tap Play to listen', 'اضغط تشغيل للاستماع', "Dinlemek için Oynat'a dokun"));
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          if (mySeq !== requestSeq) return;
          console.warn('[Albamen TTS] Male server voice unavailable:', err && err.message ? err.message : err);
          emitVoice(false);
          setMode('ready', t('Голос временно недоступен', 'Voice temporarily unavailable', 'الصوت غير متاح مؤقتاً', 'Ses geçici olarak kullanılamıyor'), true);
        } finally {
          if (mySeq === requestSeq) abortCtrl = null;
        }
      };

      return { loadAndPlay, stop };
    })();

    function speakAlbamen(text) {
      const clean = String(text || '')
        .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')
        .replace(/[🚀🌌👨‍🚀⭐🛸💫🌟]/g, '')
        .replace(/<[^>]+>/g, '')
        .replace(/https?:\/\/\S+/g, '')
        .replace(/\n+/g, ' ')
        .trim();
      if (!clean) return;

      const isArText = /[\u0600-\u06FF]/.test(clean);
      const isRuText = /[а-яёА-ЯЁ]/.test(clean);
      const isTrText = /[ğışüöçĞÜŞİÖÇ]/.test(clean) && !isRuText;
      const lang = isArText ? 'ar' : isRuText ? 'ru' : isTrText ? 'tr' : 'en';
      albamenTtsPlayer.loadAndPlay(clean, lang);
    }

    async function generateAlbamenIllustration(answer, language) {
      const workerUrl = 'https://divine-flower-a0ae.nncdecdgc.workers.dev';
      const loadingId = 'image-loading-' + Date.now();
      const loadingText = isRu ? 'Создаю иллюстрацию через Gemini…' : isEn ? 'Creating your Gemini illustration…' : isAr ? 'أُنشئ رسماً توضيحياً عبر Gemini…' : 'Gemini ile gorsel olusturuluyor…';
      const failureText = isRu ? 'Не удалось создать иллюстрацию. Текстовый ответ сохранён.' : isEn ? 'The illustration could not be generated. Your text reply is safe.' : isAr ? 'تعذّر إنشاء الرسم التوضيحي. تم الاحتفاظ بالإجابة النصية.' : 'Gorsel olusturulamadi. Metin yaniti korunuyor.';
      const captionText = isRu ? 'Иллюстрация Albamen' : isEn ? 'Albaman illustration' : isAr ? 'رسم توضيحي من ألبامين' : 'Albamen gorseli';
      addMessage(loadingText, 'bot', loadingId);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 210000);
      try {
        const response = await fetch(workerUrl + '/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answer, sessionId, language }),
          signal: controller.signal
        });
        const data = await response.json().catch(() => ({}));
        const loader = document.getElementById(loadingId);
        if (loader) loader.remove();
        if (!response.ok || !data || data.ok !== true || !data.image) {
          throw new Error('Gemini image HTTP ' + response.status + ': ' + String(data.error || 'No image returned'));
        }

        const bubble = document.createElement('div');
        bubble.className = 'ai-msg bot ai-image-message';
        const caption = document.createElement('p');
        caption.className = 'ai-image-caption';
        caption.textContent = captionText;
        const image = document.createElement('img');
        const mime = /^image\/(png|jpeg|webp)$/i.test(data.mime_type || '') ? data.mime_type : 'image/png';
        image.src = 'data:' + mime + ';base64,' + data.image;
        image.alt = captionText;
        image.loading = 'lazy';
        bubble.append(caption, image);
        msgList.appendChild(bubble);
        msgList.scrollTop = msgList.scrollHeight;
      } catch (error) {
        const loader = document.getElementById(loadingId);
        if (loader) loader.remove();
        // Image generation is optional: keep the text reply and fail silently in the UI.
        console.warn('[Albamen Image] Generation failed:', error && error.message ? error.message : error);
      } finally {
        clearTimeout(timeout);
      }
    }

    function sendMessage() {
      const txt = (inputField.value || '').trim();
      if (!txt) return;

      const generateImageForThisReply = localStorage.getItem('albamen_generate_image') === 'true';
      panel.classList.add('chat-active');
      addMessage(txt, 'user');
      inputField.value = '';

      const loadingId = 'loading-' + Date.now();
      const streamMessageId = 'stream-' + Date.now();
      addMessage('...', 'bot', loadingId);
      statusText.textContent = strings.connect;
      statusText.style.display = 'block';

      const workerUrl = 'https://divine-flower-a0ae.nncdecdgc.workers.dev';
      const requestController = new AbortController();
      const requestTimeout = setTimeout(() => requestController.abort(), 510000);

      const currentName = localStorage.getItem('albamen_user_name') || null;
      const currentAge  = localStorage.getItem('albamen_user_age')  || null;
      const historySlice = chatHistory.slice(-10);
      const requestLanguage = isEn ? 'en' : isRu ? 'ru' : isAr ? 'ar' : 'tr';

      fetch(workerUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: txt,
          sessionId,
          language: requestLanguage,
          savedName: currentName,
          savedAge: currentAge,
          personality: localStorage.getItem('albamen_personality') || 'auto',
          model: localStorage.getItem('albamen_model') || 'albamen-16gb',
          stream: true,
          history: historySlice
        }),
        signal: requestController.signal
      })
        .then(async res => {
          if (!res.ok) throw new Error('Worker HTTP ' + res.status);
          const contentType = String(res.headers.get('Content-Type') || '').toLowerCase();
          if (!contentType.includes('text/event-stream') || !res.body) return res.json();

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let finalData = null;
          let liveBubble = null;

          const processLine = line => {
            if (!line.startsWith('data:')) return;
            const raw = line.slice(5).trim();
            if (!raw || raw === '[DONE]') return;
            let event;
            try { event = JSON.parse(raw); } catch (_) { return; }
            if (typeof event.token === 'string' && event.token) {
              if (!liveBubble) {
                const loader = document.getElementById(loadingId);
                if (loader) loader.remove();
                liveBubble = addMessage('', 'bot', streamMessageId);
              }
              liveBubble.textContent = albaHeroName(liveBubble.textContent + event.token);
              msgList.scrollTop = msgList.scrollHeight;
            }
            if (event.done === true && typeof event.reply === 'string') {
              finalData = event;
            }
          };

          while (true) {
            const result = await reader.read();
            if (result.done) break;
            buffer += decoder.decode(result.value, { stream: true });
            let newline;
            while ((newline = buffer.indexOf('\n')) >= 0) {
              const line = buffer.slice(0, newline).replace(/\r$/, '');
              buffer = buffer.slice(newline + 1);
              processLine(line);
            }
          }
          buffer += decoder.decode();
          if (buffer.trim()) processLine(buffer.trim());

          if (!finalData) throw new Error('The streaming response ended without a final message.');
          if (liveBubble) finalData.__streamedNodeId = streamMessageId;
          return finalData;
        })
        .then(data => {
          const loader = document.getElementById(loadingId);
          if (loader) loader.remove();

          if (!data || typeof data.reply !== 'string') {
            addMessage(strings.connectionError, 'bot');
            statusText.style.display = 'none';
            return;
          }

          if (data.saveName && typeof data.saveName === 'string') {
            const n = data.saveName.trim();
            if (n) localStorage.setItem('albamen_user_name', n);
          }
          if (data.saveAge && typeof data.saveAge === 'string') {
            const a = data.saveAge.trim();
            if (a) localStorage.setItem('albamen_user_age', a);
          }

          let finalReply = data.reply.trim();
          const nmatch = finalReply.match(/<SAVE_NAME:([^>]+)>/);
          if (nmatch) {
            const n = nmatch[1].trim();
            if (n) localStorage.setItem('albamen_user_name', n);
            finalReply = finalReply.replace(nmatch[0], '').trim();
          }
          const amatch = finalReply.match(/<SAVE_AGE:([^>]+)>/);
          if (amatch) {
            const a = amatch[1].trim();
            if (a) localStorage.setItem('albamen_user_age', a);
            finalReply = finalReply.replace(amatch[0], '').trim();
          }

          if (/^(Grok Hatası|JS Hatası)/i.test(finalReply)) {
            addMessage(strings.connectionError, 'bot');
            statusText.style.display = 'none';
            return;
          }

          let reply = albaHeroName(finalReply || strings.connectionError);
          const blocked = data.blocked_by_guard === true || data.blocked === true || data.safetyBlocked === true ||
            data.safety_guard === true || data.safetyGuard === true || data.status === 'blocked' ||
            data.code === 'SAFETY_BLOCKED' || data.guard_category != null;

          if (!blocked && data.offline !== true) {
            const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
            const key = 'albamen_greeting_' + day;
            if (!localStorage.getItem(key)) {
              // Normalize greetings from all supported languages before checking the first daily message.
              const normalizedFirstMessage = String(txt || '')
                .normalize('NFKD')
                .replace(/и\u0306/g, 'й')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
                .replace(/[أإآٱ]/g, 'ا')
                .replace(/[ıİ]/g, 'i')
                .toLowerCase();
              const containsGreeting = /(?:^|[^\p{L}\p{N}])(?:hi(?:\s+there)?|hey(?:\s+there)?|hello(?:\s+there)?|hiya|howdy|greetings|good\s+(?:morning|afternoon|evening)|how\s+are\s+you|привет(?:ик|ствую)?|здравств(?:уй|уйте)|хай|салют|здорово|доброе\s+утро|добрый\s+(?:день|вечер)|доброго\s+(?:дня|вечера)|merhaba(?:lar)?|selam(?:lar)?|gunaydin|iyi\s+(?:gunler|aksamlar|geceler)|selamun\s+aleykum|aleykum\s+selam|nasilsin|ne\s+haber|مرحبا|اهلا(?:\s+وسهلا)?|السلام\s+عليكم|صباح\s+الخير|مساء\s+الخير|كيف\s+حالك)(?=$|[^\p{L}\p{N}])/u.test(normalizedFirstMessage);
              if (!containsGreeting) {
                const dailyGreetings = {
                  tr: 'Uzaylarca Selam, Uzaydash!',
                  ru: 'Космический Привет, космо-друг!',
                  en: 'Stellar Salut Spacemate!',
                  ar: 'تحية كونية يا صديق الفضاء!'
                };
                const dailyGreeting = dailyGreetings[requestLanguage] || dailyGreetings.en;
                reply = dailyGreeting + '\n\n' + reply;
              }
              // The first successful reply consumes today's greeting, even when Albamen already greeted naturally.
              localStorage.setItem(key, '1');
            }
          }

          chatHistory.push({ role: 'user', text: txt });
          chatHistory.push({ role: 'model', text: reply });

          const streamedBubble = data.__streamedNodeId ? document.getElementById(data.__streamedNodeId) : null;
          if (streamedBubble) streamedBubble.textContent = reply;
          else addMessage(reply, 'bot');
          statusText.style.display = 'none';

          setTimeout(() => speakAlbamen(reply), 0);
          if (generateImageForThisReply && !blocked && data.offline !== true) {
            generateAlbamenIllustration(reply, requestLanguage);
          }
        })
        .catch(err => {
          console.error('AI Error:', err);
          const loader = document.getElementById(loadingId);
          if (loader) loader.remove();
          const message = err && err.name === 'AbortError'
            ? (isRu ? 'Запрос превысил лимит ожидания. Попробуй отправить сообщение ещё раз.' : isEn ? 'The request timed out. Please send your message again.' : 'İstek zaman aşımına uğradı. Lütfen mesajını yeniden gönder.')
            : strings.connectionError;
          addMessage(message, 'bot');
          statusText.style.display = 'none';
        })
        .finally(() => clearTimeout(requestTimeout));
    }

    sendBtn.addEventListener('click', sendMessage);
    inputField.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    micBtn.addEventListener('click', () => {
      if (!recognition) {
        statusText.textContent = strings.voiceNotSupported;
        statusText.style.display = 'block';
        return;
      }
      if (isListening) {
        recognition.stop();
        return;
      }
      panel.classList.add('chat-active');
      statusText.textContent = strings.listening;
      statusText.style.display = 'block';
      inputField.focus();
      recognition.lang = isEn ? 'en-US' : isRu ? 'ru-RU' : isAr ? 'ar-SA' : 'tr-TR';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      isListening = true;
      recognition.start();
    });

    if (recognition) {
      recognition.addEventListener('result', (event) => {
        const transcript = Array.from(event.results)
          .map(res => res[0].transcript)
          .join(' ')
          .trim();
        if (transcript) {
          inputField.value = transcript;
        }
        // If final result — auto-send immediately
        if (event.results[event.results.length - 1].isFinal) {
          if (transcript) {
            setTimeout(() => sendMessage(), 300);
          }
        }
      });
      recognition.addEventListener('end', () => {
        isListening = false;
        statusText.textContent = strings.initialStatus;
        // Visual: reset mic button
        if (micBtn) micBtn.classList.remove('ai-mic-active');
      });
      recognition.addEventListener('error', () => {
        isListening = false;
        statusText.textContent = strings.voiceNotSupported;
        if (micBtn) micBtn.classList.remove('ai-mic-active');
      });
    }
  }

}); // END runAfterDomReady




// -------------------- HELPER FUNCTIONS --------------------
function runAfterDomReady(fn) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  } else {
    fn();
  }
}

function initScrollReveal() {
  if (window.__albaRevealReady) return;
  window.__albaRevealReady = true;

  const processed = new WeakSet();
  let revealIndex = 0;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.18,
    rootMargin: '0px 0px -8% 0px'
  });

  const selectors = [
    // Explicit opts-in
    '[data-reveal]',
    '.reveal',

    // Common layout containers across legacy pages
    'body > *:not(script):not(style):not(link):not(meta)',
    'main > *:not(script):not(style)',
    '.container',
    '.row',
    '.col',
    '.section',
    '.content',
    '.wrapper',

    // Semantically meaningful blocks
    'section',
    'article',
    '.card',
    '.glass-box',
    '.product-card',
    '.feature-card',
    '.info-card',
    '.panel',
    '.content-block',
    '.hero',
    '.category-card',
    '.logo-carousel-wrap',
    '.atlas-inner',
    '.shop-card',
    '.blog-card',
    '.gallery-card',
    '.team-card',
    '.mission-card'
  ];

  const tagForReveal = (el) => {
    if (!el || processed.has(el) || el.dataset.revealSkip === 'true') return;

    if (!el.classList.contains('reveal')) {
      el.classList.add('reveal');
    }

    if (!el.dataset.direction) {
      el.dataset.direction = (revealIndex % 2 === 0) ? 'left' : 'right';
    }

    const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    const inViewport = rect
      ? rect.top < window.innerHeight + 120 && rect.bottom > -120
      : false;

    if (inViewport) {
      el.classList.add('is-visible');
      processed.add(el);
      revealIndex += 1;
      return;
    }

    const delay = el.dataset.direction === 'left' ? revealIndex * 0.05 : revealIndex * 0.06;
    el.style.setProperty('--reveal-delay', `${delay}s`);

    observer.observe(el);
    processed.add(el);
    revealIndex += 1;
  };

  const scan = () => {
    selectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach(tagForReveal);
    });
  };

  // Run immediately
  scan();
  
  // Run again after layout is painted (optimized with requestIdleCallback for performance)
  // This catches dynamically added elements from headers/footers
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => scan(), { timeout: 800 });
  } else {
    setTimeout(scan, 300);
  }
}

function injectAnalytics() {
  if (!document.querySelector('script[src*="googletagmanager"]')) {
    const gScript = document.createElement('script');
    gScript.async = true;
    gScript.src = "https://www.googletagmanager.com/gtag/js?id=G-FV3RXWJ5PQ";
    document.head.appendChild(gScript);
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-FV3RXWJ5PQ');
  }
  if (!window.ym) {
    (function(m,e,t,r,i,k,a){
        m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
        m[i].l=1*new Date();
        k=e.createElement(t),a=e.getElementsByTagName(t)[0];
        k.async=1;
        k.src=r;
        if(a) { a.parentNode.insertBefore(k,a); }
        else { document.head.appendChild(k); }
    })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js?id=105726731", "ym");
    ym(105726731, "init", {
        clickmap:true,
        trackLinks:true,
        accurateTrackBounce:true,
        webvisor:true,
        ecommerce:"dataLayer"
    });
  }
}

function injectModelViewerStyles() {
  if (document.getElementById("albaspace-model-viewer-styles")) return;
  const style = document.createElement("style");
  style.id = "albaspace-model-viewer-styles";
  style.textContent = `
    model-viewer { width: 100%; height: 600px; margin-top: 30px; background: rgba(0, 0, 0, 0.65); border-radius: 12px; box-shadow: 0 0 30px rgba(0, 150, 255, 0.5); display: block; }
    @media (max-width: 768px) { model-viewer { height: 420px; margin-top: 20px; } }
    model-viewer[ar-status="session-started"] { display: block !important; }
    model-viewer::part(default-progress-bar) { background: linear-gradient(90deg, #00b4ff, #00e5ff); }
  `;
  document.head.appendChild(style);
}

// Фикс увеличенного фона и «лишней ширины» на iPhone/iOS
function injectBackgroundFix() {
  if (document.getElementById('alba-bg-fix-style')) return;

  const style = document.createElement('style');
  style.id = 'alba-bg-fix-style';
  style.textContent = `
    /* Prevent horizontal overflow — use clip on html (safe for position:fixed) */
    html { overflow-x: clip; }
    body { overflow-x: hidden !important; max-width: 100vw !important; }
    model-viewer { max-width: 100% !important; box-sizing: border-box !important; }
    @media (max-width: 1024px) {
      body { background-attachment: scroll !important; }
    }
  `;
  document.head.appendChild(style);
}

// Inject dropdown z-index fix CSS
function injectDropdownZIndexFix() {
  if (document.getElementById('alba-dropdown-z-index-fix')) return;
  
  const link = document.createElement('link');
  link.id = 'alba-dropdown-z-index-fix';
  link.rel = 'stylesheet';
  link.href = '/assets/css/dropdown-z-index-fix.css';
  document.head.appendChild(link);
}

function ensureModelViewerLoaded() {
  const hasModelViewer = !!document.querySelector("model-viewer");
  if (!hasModelViewer) return;
  if (window.customElements && window.customElements.get("model-viewer")) return;
  // Google model-viewer is retired: every model page uses the AlbaSpace viewer.
  // Pages that still ship Google's script on purpose (AR restaurant, games) keep it.
  const shipsGoogle = Array.from(document.querySelectorAll('script[src]'))
    .some(s => /model-viewer(?:\.min)?\.js/i.test(s.getAttribute('src') || ''));
  if (!shipsGoogle) {
    if (!document.querySelector('script[src*="/assets/js/alba-viewer.js"]')) {
      const s = document.createElement('script');
      s.type = 'module';
      s.src = '/assets/js/alba-viewer.js?v=20261225d';
      document.head.appendChild(s);
    }
    return;
  }
  const googleSrc = "https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js";
  const fallbackSrc = "https://unpkg.com/@google/model-viewer@3.4.0/dist/model-viewer.min.js";
  const localSrc = "/assets/js/model-viewer.min.js";
  const existingGoogleScript = document.querySelector(`script[src="${googleSrc}"]`);
  const existingLocalScript = document.querySelector(`script[src="${localSrc}"]`);
  // Pages may already ship model-viewer from a different CDN/version.
  // Never inject a second copy of a custom element that is loading.
  const existingAnyModelViewerScript = Array.from(document.querySelectorAll('script[src]'))
    .some(s => /(?:^|\/)model-viewer(?:\.min)?\.js(?:\?|$)/i.test(s.getAttribute('src') || ''));

  const loadModelViewerScript = (src, onSuccess, onError) => {
    if (window.customElements && window.customElements.get("model-viewer")) {
      onSuccess?.();
      return;
    }

    if (document.querySelector(`script[src="${src}"]`)) {
      return;
    }

    const script = document.createElement("script");
    script.type = "module";
    script.src = src;
    script.setAttribute('crossorigin', 'anonymous');
    script.onload = () => {
      onSuccess?.();
    };
    script.onerror = () => {
      onError?.();
    };
    document.head.appendChild(script);
  };

  const tryLocalFallback = () => {
    if (window.customElements && window.customElements.get("model-viewer")) return;
    console.debug('[model-viewer] Trying local fallback...');
    loadModelViewerScript(localSrc, () => {
      console.debug('[model-viewer] Local fallback loaded successfully');
    }, () => {
      console.warn('[model-viewer] Local fallback failed too');
    });
  };

  const tryFallback = () => {
    if (window.customElements && window.customElements.get("model-viewer")) return;
    console.debug('[model-viewer] Primary CDN failed, trying unpkg fallback...');
    loadModelViewerScript(fallbackSrc, () => {
      console.debug('[model-viewer] Fallback CDN loaded successfully');
    }, () => {
      console.warn('[model-viewer] Fallback CDN failed, trying local fallback...');
      tryLocalFallback();
    });
  };

  const loadPrimaryModelViewer = () => {
    if (window.customElements && window.customElements.get("model-viewer")) return;
    if (!existingAnyModelViewerScript) {
      loadModelViewerScript(googleSrc, () => {
        console.debug('[model-viewer] Primary CDN loaded successfully');
      }, tryFallback);
    } else {
      console.debug('[model-viewer] Primary CDN script already present, waiting for registration...');
    }

    setTimeout(() => {
      if (!window.customElements || !window.customElements.get("model-viewer")) {
        console.debug('[model-viewer] model-viewer not registered after timeout, trying fallback...');
        tryFallback();
      }
    }, 10000); //   10 second timeout
  };

  if (!existingLocalScript) {
    setTimeout(loadPrimaryModelViewer, 800);
  } else {
    console.debug('[model-viewer] Local model-viewer script already present');
  }
}

function createPreloaderLoader() {
  let loaded = false;
  return function ensurePreloaderScript() {
    if (loaded) return;
    if (document.querySelector("script[data-preloader-loader]")) { loaded = true; return; }
    const script = document.createElement("script");
    script.src = "/assets/js/preloader.js";
    script.defer = true;
    script.dataset.preloaderLoader = "true";
    document.head.appendChild(script);
    loaded = true;
  };
}

function createModelPreloaderLoader() {
  let loaded = false;
  return function ensureModelPreloader() {
    // Homepage uses a clean, frameless ISS model without the global loading overlay.
    if (document.body?.dataset.disableModelExtras === 'true') return;
    if (loaded) return;
    if (!document.querySelector('model-viewer')) return;
    if (document.querySelector('script[data-model-preloader]')) { loaded = true; return; }
    const script = document.createElement("script");
    script.src = '/assets/js/model-preloader.js?v=20261223';
    script.defer = true;
    script.dataset.modelPreloader = 'true';
    document.head.appendChild(script);
    loaded = true;
  };
}

function createModelNavLoader() {
  let loaded = false;
  return function ensureModelNavLoader() {
    if (loaded) return;
    if (document.querySelector('script[data-model-nav-loader]')) { loaded = true; return; }
    const script = document.createElement("script");
    script.src = '/assets/js/model-nav-loader.js';
    script.defer = true;
    script.dataset.modelNavLoader = 'true';
    document.head.appendChild(script);
    loaded = true;
  };
}

function createAlbaModelPlayerLoader() {
  let loaded = false;
  return function ensureAlbaModelPlayer() {
    // Never add a narration player to the standalone homepage 3D showcase.
    if (document.body?.dataset.disableModelExtras === 'true') return;
    if (loaded) return;
    if (!document.querySelector('model-viewer, [data-alba-audio-guide]')) return;
    if (document.querySelector('script[data-alba-model-player]')) { loaded = true; return; }
    const script = document.createElement('script');
    script.src = '/assets/js/alba-model-player.js';
    script.defer = true;
    script.dataset.albaModelPlayer = 'true';
    document.head.appendChild(script);
    loaded = true;
  };
}

function markActiveNav() {
  const path = normalizePath(window.location.pathname || "/");
  const navLinks = document.querySelectorAll(".main-nav a");
  const isEnglish = (document.documentElement.lang || "").toLowerCase().startsWith("en") || path.startsWith("/eng/");
  const isProductPage = /\/product-[^/]+\.html$/i.test(path);
  let matched = false;

  const highlightShop = () => {
    const targetPath = normalizePath(isEnglish ? "/eng/shop.html" : "/shop.html");
    let found = false;
    navLinks.forEach((a) => {
      const href = a.getAttribute("href");
      if (!href) return;
      try {
        const linkPath = normalizePath(new URL(href, window.location.origin).pathname);
        if (linkPath === targetPath) { a.classList.add("active"); found = true; }
      } catch (e) {
        // fallback below
      }
      if (!found) {
        const label = (a.textContent || "").trim().toUpperCase();
        if ((isEnglish && label.includes("SHOP")) || (!isEnglish && label.includes("MAĞAZA"))) {
          a.classList.add("active");
          found = true;
        }
      }
    });
    return found;
  };

  if (isProductPage) {
    matched = highlightShop();
  }
  navLinks.forEach((a) => {
    const href = a.getAttribute("href");
    if (!href) return;
    try {
      const linkPath = normalizePath(new URL(href, window.location.origin).pathname);
      if (linkPath === path) { a.classList.add("active"); matched = true; }
    } catch (e) {
      if (href && path.endsWith(href)) { a.classList.add("active"); matched = true; }
    }
  });
  if (!matched) {
    navLinks.forEach((a) => {
      const text = (a.textContent || "").trim().toUpperCase();
      if (text.includes("ATLAS")) a.classList.add("active");
    });
  }
}

function normalizePath(p) {
  if (!p || p === "/") return "/index.html";
  if (!p.endsWith(".html") && !p.endsWith("/")) return p + "/";
  return p;
}

function setupLangSwitch() {
  const path = window.location.pathname || "/";
  const isEn = path.startsWith("/eng/");
  const isRu = path.startsWith("/rus/");
  const currentLang = isEn ? "en" : isRu ? "ru" : "tr";
  const container = document.querySelector(".top-lang-switch");
  if (!container) return;
  // Guard: don't attach duplicate click listeners on repeated calls
  if (container.dataset.langSwitchInit === "1") {
    // Re-apply active class only (safe to call multiple times)
    const path2 = window.location.pathname || "/";
    const lang2 = path2.startsWith("/eng/") ? "en" : path2.startsWith("/rus/") ? "ru" : "tr";
    container.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("active", b.getAttribute("data-lang") === lang2));
    return;
  }
  container.dataset.langSwitchInit = "1";
  container.querySelectorAll("[data-lang]").forEach((btn) => {
    const lang = btn.getAttribute("data-lang");
    btn.classList.toggle("active", lang === currentLang);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (lang === currentLang) return;
      let targetPath;
      if (lang === "en") targetPath = toEnPath(path);
      else if (lang === "ru") targetPath = toRuPath(path);
      else targetPath = toTrPath(path);
      window.location.href = targetPath;
    });
  });
}

function toEnPath(path) {
  path = normalizePath(path);
  if (path.startsWith("/eng/")) return path;
  if (path.startsWith("/rus/")) return path.replace(/^\/rus/, "/eng");
  if (path === "/index.html") return "/eng/index.html";
  return "/eng" + (path.startsWith("/") ? path : "/" + path);
}

function toTrPath(path) {
  path = normalizePath(path);
  if (path.startsWith("/eng/")) return path.replace(/^\/eng/, "") || "/index.html";
  if (path.startsWith("/rus/")) return path.replace(/^\/rus/, "") || "/index.html";
  return path;
}

function toRuPath(path) {
  path = normalizePath(path);
  if (path.startsWith("/rus/")) return path;
  if (path.startsWith("/eng/")) return path.replace(/^\/eng/, "/rus");
  if (path === "/index.html") return "/rus/index.html";
  return "/rus" + (path.startsWith("/") ? path : "/" + path);
}

function enhanceFooter(root) {
  injectFooterStyles();
  const footer = root.querySelector("footer");
  if (!footer || footer.classList.contains("alba-footer-v5")) return;
  footer.classList.add("alba-footer-v5");
  const allowCallSquare = /\/hizmetler(\.html)?\/?$/i.test(window.location.pathname || "");
  if (!allowCallSquare) { footer.querySelectorAll(".alba-call-square").forEach((el) => el.remove()); }
  const socials = footer.querySelector(".social-icons") || footer.querySelector(".footer-socials") || footer.querySelector("[data-socials]");
  if (socials) socials.classList.add("alba-footer-socials");
  const addressContainer = footer.querySelector(".footer-actions") || footer.querySelector(".footer-right") || footer.querySelector(".footer-address") || footer.querySelector(".footer-contact") || footer.querySelector("[data-footer-address]");
  if (!addressContainer) return;
  const rawAddrText = (addressContainer.innerText || "").trim();
  if (!rawAddrText) return;
  const isEnglish = window.location.pathname.startsWith('/eng/');
  const headOfficeRegex = isEnglish ? /Head Office/i : /Merkez Ofis/i;
  const branchOfficeRegex = isEnglish ? /Branch Office/i : /Adana Şube/i;
  const [phoneHint, emailHint, mapHint] = {
    tr: ['Aramak için dokunun', 'Bize yazın', 'Haritayı açmak için dokunun'],
    en: ['Tap to call', 'Write to us', 'Tap to open map'],
    ru: ['Нажмите, чтобы позвонить', 'Напишите нам', 'Нажмите, чтобы открыть карту'],
    ar: ['اضغط للاتصال', 'راسلنا', 'اضغط لفتح الخريطة']
  }[albaPageLang()];
  const merkezBlock = extractSection(rawAddrText, headOfficeRegex, branchOfficeRegex);
  const mailAnchors = footer.querySelectorAll('a[href^="mailto:"]');
  mailAnchors.forEach((el) => el.remove());
  const contactPanel = document.createElement('div');
  contactPanel.className = 'alba-footer-contact-panel';
  const phoneBtn = document.createElement('a');
  phoneBtn.className = 'alba-footer-action';
  phoneBtn.href = 'tel:+905387781018';
  phoneBtn.innerHTML = `<div class="action-row"><span class="action-icon">☎</span><span class="action-text" dir="ltr">+90 538 778 10 18</span></div><div class="action-hint alba-blink">${phoneHint}</div>`;
  contactPanel.appendChild(phoneBtn);
  const emailBtn = document.createElement('a');
  emailBtn.className = 'alba-footer-action';
  emailBtn.href = 'mailto:hello@albaspace.com.tr';
  emailBtn.innerHTML = `<div class="action-row"><span class="action-icon">✉</span><span class="action-text">hello@albaspace.com.tr</span></div><div class="action-hint alba-blink">${emailHint}</div>`;
  contactPanel.appendChild(emailBtn);
  const map1 = buildMapButton(merkezBlock, mapHint);
  if (map1) contactPanel.appendChild(map1);
  addressContainer.innerHTML = '';
  addressContainer.style.display = 'flex';
  addressContainer.style.flexDirection = 'column';
  addressContainer.style.alignItems = 'center';
  addressContainer.style.justifyContent = 'center';
  addressContainer.style.width = '100%';
  addressContainer.style.margin = '0 auto';
  addressContainer.appendChild(contactPanel);
}

function buildMapButton(blockText, hint) {
  if (!blockText) return null;
  const lines = blockText.split('\n').map((s) => s.trim()).filter(Boolean);
  if (!lines.length) return null;
  const title = lines[0];
  const addressLines = lines.slice(1).filter((l) => !/(\+?\s*\d[\d\s()\-]{7,}\d)/.test(l));
  const address = addressLines.join(', ').replace(/\s+/g, ' ').trim();
  if (!address) return null;
  const a = document.createElement('a');
  a.className = 'alba-footer-action';
  a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = `<div class="action-row"><span class="action-icon">📍</span><span class="action-text">${escapeHtml(title)}</span></div><div class="map-address">${escapeHtml(address)}</div><div class="action-hint alba-blink">${escapeHtml(hint)}</div>`;
  return a;
}

function extractSection(text, startRegex, beforeRegex) {
  if (!text) return "";
  const start = text.search(startRegex);
  if (start === -1) return "";
  const sliced = text.slice(start);
  if (!beforeRegex) return sliced.trim();
  const end = sliced.search(beforeRegex);
  if (end === -1) return sliced.trim();
  return sliced.slice(0, end).trim();
}

function escapeHtml(str) {
  return String(str || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function injectFooterStyles() {
  if (document.getElementById("alba-footer-style-v5")) return;
  const s = document.createElement("style");
  s.id = "alba-footer-style-v5";
  s.textContent = `
    .alba-footer-contact-panel { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 16px; margin-top: 20px; }
    .alba-footer-action { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px 16px; border-radius: 12px; background: rgba(15,23,42,0.88); border: 1px solid rgba(148,163,184,0.45); color: #e5e7eb; text-decoration: none; width: 100%; max-width: 360px; box-shadow: 0 16px 40px rgba(15,23,42,0.8); transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease, background .18s ease; }
    .alba-footer-action:hover { transform: translateY(-1px); box-shadow: 0 20px 55px rgba(15,23,42,0.95); border-color: rgba(56,189,248,0.8); background: radial-gradient(circle at top, rgba(15,23,42,1), rgba(8,47,73,0.96)); }
    .action-row { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; }
    .action-icon { font-size: 18px; }
    .action-text { letter-spacing: 0.01em; }
    .map-address { margin-top: 6px; font-size: 13px; color: #cbd5f5; text-align: center; line-height: 1.35; }
    .action-hint { margin-top: 6px; font-size: 12px; color: #60a5fa; }
    .alba-blink { animation: albaBlink 1.6s ease-in-out infinite; }
    @keyframes albaBlink { 0%, 100% { opacity: 1; transform: translateY(0); } 50% { opacity: 0.4; transform: translateY(-1px); } }
  `;
  document.head.appendChild(s);
}

function getAlbamenSessionId() {
  let id = localStorage.getItem('albamen_session_id');
  if (!id) {
    if (window.crypto && crypto.randomUUID) {
      id = crypto.randomUUID();
    } else {
      id = 'sess-' + Date.now() + '-' + Math.random().toString(16).slice(2);
    }
    localStorage.setItem('albamen_session_id', id);
  }
  return id;
}


function getAlbamenIdentity() {
  return {
    sessionId: getAlbamenSessionId(),
    name: localStorage.getItem('albamen_user_name') || null,
    age: localStorage.getItem('albamen_user_age') || null,
  };
}

// ── Text Toggle ──────────────────────────────────
if (!document.documentElement.classList.contains('iss-embed-mode')) {
const textToggleScript = document.createElement('script');
textToggleScript.src = '/assets/js/text-toggle.js';
textToggleScript.defer = true;
document.head.appendChild(textToggleScript);
}

// ── Scanner Button (AR-кнопка на всех страницах с model-viewer) ──
if (document.querySelector('model-viewer') ||
    document.querySelector('script[data-model-preloader]') ||
    document.querySelector('script[data-alba-model-player]')) {
  const scannerBtnScript = document.createElement('script');
  scannerBtnScript.src = '/assets/js/scanner-button.js?v=20261218-noui';
  scannerBtnScript.defer = true;
  document.head.appendChild(scannerBtnScript);
}

// ── Флаг языка открывает ту же страницу на другом языке ──────────
// Ссылки в шапке ведут на главную. При открытии меню ищем перевод текущей
// страницы; если его нет, остаётся главная выбранного языка.
// Имя героя: на английских страницах Albaman, на остальных Albamen.
function albaHeroName(text) {
  return albaPageLang() === 'en'
    ? String(text).replace(/\bAlbamen\b/g, 'Albaman').replace(/\bALBAMEN\b/g, 'ALBAMAN')
    : text;
}

function albaPageLang() {
  const p = window.location.pathname;
  if (/^\/eng(\/|$)/.test(p)) return 'en';
  if (/^\/rus(\/|$)/.test(p)) return 'ru';
  if (/^\/ar(\/|$)/.test(p)) return 'ar';
  if (/^\/orbital-/.test(p)) return 'ru'; // корневые orbital-* — русские
  return 'tr';
}

(function () {
  const PREFIX = { tr: '', en: '/eng', ru: '/rus', ar: '/ar' };
  const found = {};

  function candidates(lang) {
    let rest = window.location.pathname.replace(/^\/(eng|rus|ar|tr)(?=\/)/, '');
    if (rest === '/' || /^\/index(\.html)?$/.test(rest)) return [];
    rest = rest.replace(/^(\/games\/[^/]+\/)(tr|en|ru|ar)(?=\/)/, '$1' + lang);
    const own = PREFIX[lang] + rest;
    const list = /^\/orbital-/.test(rest)
      ? { tr: ['/tr' + rest], ru: [rest] }[lang] || [own]
      : [own];
    if (/^\/games\//.test(rest) && lang !== 'tr') list.push(rest);
    if (/^\/games\//.test(rest)) list.push(PREFIX[lang] + '/games/index.html');
    if (/^\/blog\//.test(rest)) list.push(PREFIX[lang] + '/blog.html');
    if (document.querySelector('model-viewer, .iss-viewer') || /^\/atlas\//.test(rest)) list.push(PREFIX[lang] + '/atlas.html');
    return list;
  }

  function resolve(lang) {
    if (!found[lang]) {
      found[lang] = (async () => {
        for (const url of candidates(lang)) {
          try {
            const r = await fetch(url, { method: 'HEAD', credentials: 'same-origin' });
            if (r.ok) return url;
          } catch (e) { /* нет сети — оставляем главную */ }
        }
        return null;
      })();
    }
    return found[lang];
  }

  function prepare(link) {
    const lang = link.getAttribute('data-lang');
    if (!(lang in PREFIX) || link.dataset.samePage) return Promise.resolve();
    if (lang === albaPageLang()) {
      link.dataset.samePage = '1';
      link.setAttribute('href', window.location.pathname + window.location.search);
      return Promise.resolve();
    }
    return resolve(lang).then((url) => {
      link.dataset.samePage = '1';
      if (url) link.setAttribute('href', url + window.location.search);
    });
  }

  function warm(e) {
    const box = e.target.closest && e.target.closest('.lang-dropdown');
    if (box) box.querySelectorAll('.lang-dropdown-menu a[data-lang]').forEach(prepare);
  }
  document.addEventListener('pointerdown', warm, true);
  document.addEventListener('click', warm, true);

  // Нажали раньше, чем нашёлся перевод: ждём ответа не дольше полутора секунд.
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('.lang-dropdown-menu a[data-lang]');
    if (!link || link.dataset.samePage || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    Promise.race([prepare(link), new Promise((r) => setTimeout(r, 1500))])
      .then(() => { window.location.href = link.getAttribute('href'); });
  });
})();

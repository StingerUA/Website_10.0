/* Mount the existing Albamen chat in the dedicated full-page app.
   The Worker, session history, personality controls and Chatterbox TTS stay shared. */
(function () {
  'use strict';

  var mount = document.getElementById('albaman-ai-chat-root');
  if (!mount) return;

  var mountedPanel = null;
  var reopenTimerStarted = false;
  var activeLanguage = (document.documentElement.lang || 'tr').toLowerCase();
  var panelLabels = {
    tr: 'Albamen AI sohbeti',
    ru: 'Чат Albamen AI',
    en: 'Albaman AI chat',
    ar: 'محادثة Albamen AI'
  };
  mount.setAttribute('dir', activeLanguage === 'ar' ? 'rtl' : 'ltr');

  function removeFloatingLaunchers() {
    var toggle = document.getElementById('ai-widget-toggle-btn');
    var floating = document.getElementById('ai-floating-global');
    if (toggle) toggle.remove();
    if (floating) floating.remove();
  }

  function placePanel() {
    var panel = mountedPanel || document.querySelector('.ai-panel-global');
    if (!panel || !panel.querySelector('.ai-chat-column')) return false;

    mountedPanel = panel;

    /* include.js positions this shared panel as a fixed floating window.
       Clear those inline overrides before docking it inside the page layout. */
    panel.style.cssText = '';
    panel.classList.remove('ai-fullscreen');
    panel.classList.add('albaman-ai-embedded', 'ai-open');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', panelLabels[activeLanguage] || panelLabels.tr);

    var fullscreen = panel.querySelector('.ai-fullscreen-btn');
    var close = panel.querySelector('.ai-close-icon');
    if (fullscreen) fullscreen.remove();
    if (close) close.remove();

    if (panel.parentElement !== mount) mount.appendChild(panel);
    removeFloatingLaunchers();

    if (!panel.dataset.albamanPageMounted) {
      panel.dataset.albamanPageMounted = '1';
      if (!reopenTimerStarted) {
        reopenTimerStarted = true;
        /* include.js has an initial cleanup at 300 ms; reopen after it completes. */
        window.setTimeout(function () {
          if (!mountedPanel) return;
          mountedPanel.classList.add('albaman-ai-embedded', 'ai-open');
          mountedPanel.style.cssText = '';
          if (mountedPanel.parentElement !== mount) mount.appendChild(mountedPanel);
          removeFloatingLaunchers();
        }, 520);
      }
    }

    var loading = mount.querySelector('.albaman-ai-loading');
    if (loading) loading.remove();
    return true;
  }

  var observer = new MutationObserver(function () {
    if (!mountedPanel || mountedPanel.parentElement !== mount) {
      placePanel();
      return;
    }

    /* A legacy load/scroll callback may briefly append the chat to document.body. */
    if (mountedPanel.parentElement !== mount) placePanel();
    removeFloatingLaunchers();
  });

  observer.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('load', function () {
    window.setTimeout(placePanel, 0);
  }, { once: true });

  [0, 180, 360, 560, 900, 1500, 3000].forEach(function (delay) {
    window.setTimeout(placePanel, delay);
  });
})();

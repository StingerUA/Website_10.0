/*!
 * alba-mini-player.js — compact narration player in the style of alba-model-player.js.
 * Usage: var p = AlbaMiniPlayer.create(parentElement); p.load(url) → shows itself only if the
 * file exists; p.stop(); p.hide().
 * Wired automatically to the ISS module sheet: listens to the 'iss:sheet' event fired by
 * iss-orbital-explorer.js and plays /assets/audio/pro/details/iss/<lang>/<module>.mp3.
 */
(function () {
  'use strict';
  if (window.AlbaMiniPlayer) return;

  var CSS = '' +
    '.amini{display:none;align-items:center;gap:9px;margin:10px 0 2px;padding:7px 10px 7px 7px;' +
    'background:linear-gradient(135deg,rgba(2,6,23,.94),rgba(15,23,42,.97));border:1px solid rgba(56,189,248,.22);' +
    'border-radius:999px;box-shadow:0 0 0 1px rgba(56,189,248,.06),0 4px 16px rgba(0,0,0,.5),0 0 14px rgba(56,189,248,.08);' +
    'font-family:"Courier New",monospace;box-sizing:border-box;max-width:100%}' +
    '.amini.vis{display:flex}' +
    '.amini-btn{width:30px;height:30px;border-radius:50%;flex-shrink:0;border:1px solid rgba(56,189,248,.38);' +
    'background:rgba(56,189,248,.07);color:#38bdf8;display:flex;align-items:center;justify-content:center;cursor:pointer;' +
    'padding:0;transition:background .16s,box-shadow .16s,transform .11s}' +
    '.amini-btn:hover{background:rgba(56,189,248,.2);box-shadow:0 0 13px rgba(56,189,248,.32);transform:scale(1.08)}' +
    '.amini-btn:active{transform:scale(.93)}.amini-btn svg{width:14px;height:14px}' +
    '.amini-dot{width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;flex-shrink:0;opacity:.35}' +
    '.amini.playing .amini-dot{opacity:1;animation:aminiPulse 2s ease-in-out infinite}' +
    '@keyframes aminiPulse{0%,100%{opacity:1;box-shadow:0 0 8px #38bdf8}50%{opacity:.35;box-shadow:0 0 3px #38bdf8}}' +
    '.amini-bar{flex:1;min-width:60px;height:4px;background:rgba(255,255,255,.08);border-radius:99px;position:relative;cursor:pointer}' +
    '.amini-fill{height:100%;width:0%;background:linear-gradient(90deg,#38bdf8,#a855f7);border-radius:99px;box-shadow:0 0 7px rgba(56,189,248,.45)}' +
    '.amini-thumb{width:9px;height:9px;background:#fff;border-radius:50%;position:absolute;top:50%;left:0;transform:translate(-50%,-50%);box-shadow:0 0 7px rgba(56,189,248,.75)}' +
    '.amini-time{font-size:10px;font-weight:700;letter-spacing:.08em;color:#38bdf8;opacity:.85;min-width:30px;text-align:right;flex-shrink:0}';

  var PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';

  // styles go where the player lives: the page <head>, or the shadow root of a web component
  // (the AlbaSpace <model-viewer> renders its part card inside a shadow DOM)
  function addCss(parent) {
    var root = parent && parent.getRootNode ? parent.getRootNode() : document;
    var inShadow = typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot;
    var host = inShadow ? root : document.head;
    if ((inShadow ? root : document).querySelector('style[data-amini-css]')) return;
    var s = document.createElement('style'); s.setAttribute('data-amini-css', ''); s.textContent = CSS;
    if (!inShadow) s.id = 'amini-css';
    host.appendChild(s);
  }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }

  var all = [];
  function create(parent, before) {
    addCss(parent);
    var el = document.createElement('div'); el.className = 'amini';
    el.innerHTML = '<button type="button" class="amini-btn" aria-label="Play">' + PLAY + '</button>' +
      '<span class="amini-dot"></span><div class="amini-bar"><div class="amini-fill"></div><div class="amini-thumb"></div></div>' +
      '<span class="amini-time">0:00</span>';
    if (before) parent.insertBefore(el, before); else parent.appendChild(el);
    var btn = el.querySelector('.amini-btn'), bar = el.querySelector('.amini-bar'), fill = el.querySelector('.amini-fill'),
      thumb = el.querySelector('.amini-thumb'), time = el.querySelector('.amini-time');
    var audio = new Audio(); audio.preload = 'metadata';
    var token = 0;
    function paint() {
      var d = audio.duration || 0, p = d ? audio.currentTime / d * 100 : 0;
      fill.style.width = p + '%'; thumb.style.left = p + '%';
      time.textContent = fmt(audio.paused || !d ? (d || 0) - (audio.currentTime || 0) : audio.currentTime);
    }
    function state() {
      var on = !audio.paused && !audio.ended;
      el.classList.toggle('playing', on); btn.innerHTML = on ? PAUSE : PLAY;
      btn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    }
    audio.addEventListener('timeupdate', paint);
    audio.addEventListener('loadedmetadata', paint);
    audio.addEventListener('play', state); audio.addEventListener('pause', state);
    audio.addEventListener('ended', function () { state(); audio.currentTime = 0; paint(); });
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (audio.paused) { all.forEach(function (p) { if (p.audio !== audio) p.stop(); }); audio.play().catch(function () {}); }
      else audio.pause();
    });
    bar.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!audio.duration) return;
      var r = bar.getBoundingClientRect();
      audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration; paint();
    });
    var api = {
      audio: audio, el: el,
      load: function (url, autoplay) {
        var my = ++token; api.stop(); el.classList.remove('vis');
        if (!url) return;
        fetch(url, { method: 'HEAD' }).then(function (r) {
          if (my !== token || !r.ok) return;
          audio.src = url; audio.load(); el.classList.add('vis'); paint();
          if (autoplay) audio.play().catch(function () {});
        }).catch(function () {});
      },
      stop: function () { try { audio.pause(); audio.currentTime = 0; } catch (_) {} state(); paint(); },
      hide: function () { token++; api.stop(); el.classList.remove('vis'); }
    };
    all.push(api);
    return api;
  }
  window.AlbaMiniPlayer = { create: create };

  // ---- ISS module sheet wiring
  var issPlayer = null;
  window.addEventListener('iss:sheet', function (e) {
    var d = e.detail || {};
    var desc = document.getElementById('sheet-desc');
    if (!desc) return;
    if (!issPlayer) issPlayer = create(desc.parentNode, desc.nextSibling);
    if (!d.id || d.hidden) { issPlayer.hide(); issPlayer.current = null; return; }
    var base = '/assets/audio/pro/details/iss/' + (d.lang || 'tr') + '/';
    var url = base + d.id.replace(/_/g, '-') + '.mp3';
    if (issPlayer.current === url) return;
    issPlayer.current = url;
    issPlayer.load(url, false);
  });
})();

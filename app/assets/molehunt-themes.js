/* ============================================================
   Mole Hunt: the students' Theme dropdown (Donny, 2026-12-10: "Add a theme
   dropdown students can change themselves, using the custom themes I already
   made").

   The styles are Donny's Self-Check / review game styles, copied from
   class-tools by app-source/scripts/sync-themes.mjs into
   molehunt-themes-data.js (window.MH_THEMES): the same names, colors, fonts
   and holiday / seasonal windows. Holiday and seasonal styles show only in
   their season, by this device's date, as on the Self-Checks.

   Only this device changes: the pick is saved in this browser
   (localStorage "molehunt-style") and nothing is sent to the game. Every
   student's screen keeps its own look.

   Original Mole Hunt (Donny, 2026-12-10: "Students should be able to pick
   the original Mole Hunt look (the one the projector/host view uses)... make
   it the default for students who haven't picked a theme") is the lab
   notebook look the projector uses, first in the list, and what a student
   sees until they pick something else here. It took the place of the
   Self-Checks' "Classic", which showed the same look. Mole Hunt has its own
   key, so a theme picked on a Self-Check no longer carries over.

   html[data-mh-style="<id>"] and html[data-mh-tone="light|dark"] switch the
   look; molehunt-notebook.css (the end) maps a style's colors onto the
   notebook's. No attribute = Original Mole Hunt.

     MHThemes.picker()   a <label> with the dropdown, for a slot on the page
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'molehunt-style';
  var ORIGINAL = 'original';
  var DATA = window.MH_THEMES || { seasons: {}, styles: [] };
  var STYLES = [{ id: ORIGINAL, name: 'Original Mole Hunt' }].concat(DATA.styles.filter(function (st) { return st.id !== 'classic' && st.vars; }));
  var fontsLoaded = {};

  function find(id) {
    for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i];
    return null;
  }
  // The same windows as class-tools/self-check/styles.js (styleInSeason).
  function seasonStart(year) {
    var d = new Date(year, 10, 1), thu = 1 + ((4 - d.getDay() + 7) % 7) + 21;
    return new Date(year, 10, thu + 1);
  }
  function inSeason(st, now) {
    now = now || new Date();
    if (st && st.season) {
      var w = DATA.seasons[st.season];
      if (!w) return false;
      var md = (now.getMonth() + 1) * 100 + now.getDate();
      return md >= w[0] * 100 + w[1] && md <= w[2] * 100 + w[3];
    }
    if (!st || !st.until) return true;
    var m = now.getMonth(), day = new Date(now.getFullYear(), m, now.getDate());
    if (m === 10 || m === 11) return day >= seasonStart(now.getFullYear());
    if (m === 0 || m === 1) return st.until === 'feb';
    return false;
  }
  function saved() {
    var s = null;
    try { s = localStorage.getItem(KEY); } catch (e) { s = null; }
    var st = find(s);
    return st && inSeason(st) ? st.id : ORIGINAL;
  }
  // Resolves once the style's font list (Google Fonts) has arrived, so its
  // fonts can be loaded and measured.
  function loadFonts(st) {
    if (!st || !st.fonts) return Promise.resolve();
    if (fontsLoaded[st.id]) return fontsLoaded[st.id];
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?' + st.fonts + '&display=swap';
    fontsLoaded[st.id] = new Promise(function (ok) { l.onload = ok; l.onerror = ok; });
    document.head.appendChild(l);
    return fontsLoaded[st.id];
  }
  // A style has one look, light or dark. While one is on, the page's own
  // light / dark switch (data-theme, set by book.js from the site's toggle)
  // follows the style's surface, so Mole Hunt's light or dark marker colors
  // (Mole red, Scientist green, highlighter) stay readable on it. Original
  // Mole Hunt gives the site's own choice back.
  var siteTheme = document.documentElement.getAttribute('data-theme');
  var mine; // the value tone() last set (undefined: none yet)
  function tone() {
    var root = document.documentElement, t = root.getAttribute('data-mh-tone');
    var want = t === 'dark' ? 'dark' : t === 'light' ? null : siteTheme;
    mine = want;
    if (want) root.setAttribute('data-theme', want); else root.removeAttribute('data-theme');
  }
  if (window.MutationObserver) {
    new MutationObserver(function () {
      var now = document.documentElement.getAttribute('data-theme');
      if (now === mine) return;
      // The site changed its own light / dark: remember it, keep the style's.
      siteTheme = now;
      if (document.documentElement.hasAttribute('data-mh-tone')) tone();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  // Wide display fonts (Press Start 2P, Rubik Mono One, Bungee, Orbitron...)
  // take far more room than the notebook's Kalam, so tabs, card titles and
  // the role badge ran over their boxes. --mt-hs is how much to shrink a
  // style's heading font so a line of it is no wider than the same words in
  // Kalam (never bigger, never under 60%); molehunt-notebook.css multiplies
  // the heading sizes by it. Measured once the font has loaded.
  var SAMPLE = 'Evidence board Lab tools Mole (secret)';
  var fitAsked = 0;
  function width(font) {
    var c = width.c || (width.c = document.createElement('canvas').getContext('2d'));
    c.font = font;
    return c.measureText(SAMPLE).width;
  }
  function fit(st) {
    var root = document.documentElement, ask = ++fitAsked;
    root.style.removeProperty('--mt-hs');
    if (!st.vars || !st.vars.head || !document.fonts || !document.fonts.load) return;
    var head = '700 40px ' + st.vars.head, kalam = '700 40px Kalam, cursive';
    loadFonts(st).then(function () {
      return Promise.all([document.fonts.load(head, SAMPLE), document.fonts.load(kalam, SAMPLE)]);
    }).then(function () {
      if (ask !== fitAsked) return; // another style was picked meanwhile
      var s = width(kalam) / width(head);
      if (s < 0.98) root.style.setProperty('--mt-hs', Math.max(0.6, s).toFixed(3));
      try { document.dispatchEvent(new CustomEvent('mh-theme')); } catch (e) { /* old browser */ }
    }, function () { /* the font did not load: the fallback is a plain font */ });
  }
  // One style's colors, as --mt-* variables on <html>.
  var NAMES = ['bg', 'stage', 'onstage', 'ink', 'muted', 'card', 'chip', 'line', 'gold', 'bw', 'r', 'shadow', 't0', 't1', 't2', 't3', 'tink', 'tk0', 'tk1', 'tk2', 'tk3', 'head', 'body', 'q', 'sec', 'secbg'];
  function apply(id, save) {
    var st = find(id);
    if (!st || !inSeason(st) || !st.vars) st = STYLES[0];
    var root = document.documentElement;
    NAMES.forEach(function (n) {
      if (st.vars && st.vars[n]) root.style.setProperty('--mt-' + n, st.vars[n]);
      else root.style.removeProperty('--mt-' + n);
    });
    if (st.vars) {
      loadFonts(st);
      root.setAttribute('data-mh-style', st.id);
      root.setAttribute('data-mh-tone', st.tone || 'light');
    } else {
      root.removeAttribute('data-mh-style');
      root.removeAttribute('data-mh-tone');
    }
    tone();
    fit(st);
    if (save) {
      try { localStorage.setItem(KEY, st.id); } catch (e) { /* private window: this visit only */ }
    }
    [].forEach.call(document.querySelectorAll('select.mh-theme-sel'), function (sel) { if (sel.value !== st.id) sel.value = st.id; });
    // The hand-drawn outlines take their ink from the page's colors.
    try { document.dispatchEvent(new CustomEvent('mh-theme')); } catch (e) { /* old browser */ }
    return st.id;
  }
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.4-1.9-.3-.9.3-1.9 1.3-1.9H17a4 4 0 0 0 4-4c0-5.5-4-10.2-9-10.2z"/>' +
    '<circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7.2" r="1.2"/><circle cx="15" cy="7.6" r="1.2"/></svg>';
  function picker() {
    var lab = document.createElement('label');
    lab.className = 'mh-theme-pick';
    lab.title = 'Change how your screen looks. Only your screen changes.';
    lab.innerHTML = ICON + '<span class="mh-theme-lbl">Theme</span>';
    var sel = document.createElement('select');
    sel.className = 'mh-theme-sel';
    sel.setAttribute('aria-label', 'Theme for this screen');
    var holiday = null, seasonal = null;
    STYLES.forEach(function (st) {
      if (!inSeason(st)) return;
      var o = document.createElement('option');
      o.value = st.id;
      o.textContent = st.name;
      if (st.until) {
        if (!holiday) { holiday = document.createElement('optgroup'); holiday.label = 'Holiday (limited time)'; sel.appendChild(holiday); }
        holiday.appendChild(o);
      } else if (st.season) {
        if (!seasonal) { seasonal = document.createElement('optgroup'); seasonal.label = 'Seasonal (limited time)'; sel.appendChild(seasonal); }
        seasonal.appendChild(o);
      } else sel.appendChild(o);
    });
    sel.value = saved();
    sel.addEventListener('change', function () { apply(sel.value, true); });
    lab.appendChild(sel);
    return lab;
  }
  // Fills every spot made for a dropdown (class mh-theme-slot).
  function fill() {
    [].forEach.call(document.querySelectorAll('.mh-theme-slot'), function (slot) {
      if (!slot.querySelector('.mh-theme-pick')) slot.appendChild(picker());
    });
  }
  apply(saved(), false);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
  window.MHThemes = { picker: picker, apply: apply, saved: saved, inSeason: inSeason, styles: STYLES };
})();

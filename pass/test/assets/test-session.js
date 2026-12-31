/* SIGNING OUT, AND BEING SIGNED OUT (2026-12-23), on every label. self-check-test.js makes one: SCK_SESSION(ctx).
   - "Not you? Sign out" beside the student's name on the start and done screens (a shared Chromebook).
   - When the sheet answers "sign in again" in the middle of the work, a card covers the page. Requests wait behind it and go again
     after signing in. Google's sign-in leaves this page, so answers that had not saved are kept in this browser (localStorage) first
     and put back when the same student opens the same assignment (T.seed is that student's own code for it; no name is kept).
   - Help: the class site's Chromebook help page in a small window, on Classwork. Opening it doesn't count as leaving. */
(function () {
  'use strict';
  var CP = window.IS8ClassPass;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var KEPT = 'ps8-kept-answers', DAYS = 7, HELP = '/chromebook-help';
  function read() { try { return JSON.parse(localStorage.getItem(KEPT) || '{}') || {}; } catch (e) { return {}; } }
  function write(all) { try { if (Object.keys(all).length) localStorage.setItem(KEPT, JSON.stringify(all)); else localStorage.removeItem(KEPT); return true; } catch (e) { return false; } }

  // ctx: { el, modal, ask, id(), seed(), preview, W(text), before() (keep what isn't saved; true = a drawing or a photo may be lost) }
  // The two links beside the name: test-cover.js shows them before there is an assignment
  function outLink(preview) {
    if (preview || !CP || CP.oneLink || !CP.signOut) return null;
    var b = el('button', 'sck-outlink', 'Not you? Sign out');
    b.type = 'button';
    b.addEventListener('click', function () { b.disabled = true; CP.signOut().then(function () { location.reload(); }); });
    return b;
  }
  function helpLink(cls) {
    var a = el('a', cls), dark = function () { a.href = HELP + '?theme=' + (document.documentElement.classList.contains('night') ? 'dark' : 'light'); };
    a.target = '_blank'; a.rel = 'noopener';
    a.title = 'Chromebook help: read aloud, voice typing, translate and find. Opens in a small window.';
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z"/></svg>';
    a.appendChild(el('span', 'sck-ts-lbl', 'Help'));
    dark();
    a.addEventListener('pointerenter', dark); a.addEventListener('focus', dark);
    a.addEventListener('click', function () { dark(); document.dispatchEvent(new CustomEvent('qk-video-open')); });   // the teacher's own way out
    return a;
  }
  window.SCK_SESSION = function (ctx) {
    var el = ctx.el, waiting = [], card = null, out = false;

    /* ---- answers kept for later ---- */
    function keep(key, map) {
      var all = read(), now = Date.now();
      Object.keys(all).forEach(function (k) { if (!(now - all[k].at < DAYS * 86400000)) delete all[k]; });
      if (Object.keys(map).length) all[key] = { at: now, a: map }; else delete all[key];
      return write(all);
    }
    function take(key) { var k = key && read()[key]; return k && Date.now() - k.at < DAYS * 86400000 ? k.a : null; }
    function clear(key) { var all = read(); if (all[key]) { delete all[key]; write(all); } }

    /* ---- the signed-out card ---- */
    function ask(action, data) {
      return ctx.ask(action, data).then(function (r) {
        if (!r || r.error !== 'signin') return r;
        return new Promise(function (ok, no) { waiting.push({ action: action, data: data, ok: ok, no: no }); show(); });
      });
    }
    function show() {
      if (card) return;
      out = true;
      var drawing = ctx.before(), body = el('div', 'sck-out'), spot = el('div', 'sck-outspot'), msg = el('p', 'cp-msg');
      msg.setAttribute('role', 'status');
      if (CP && CP.oneLink) body.appendChild(el('p', null, 'This link stopped working. Leave this page open and tell your teacher.'));
      else {
        body.appendChild(el('p', null, ctx.preview ? 'Your sign-in ran out. Sign in again to go on.' : ctx.W('Your sign-in ran out. The answers you typed are safe. Sign in again and keep working.')));
        if (drawing) body.appendChild(el('p', null, 'Look at your last drawing or picture when you come back. The newest part may need to be added again.'));
        body.appendChild(spot); body.appendChild(msg);
      }
      card = ctx.modal('You were signed out', body, [], { alert: true, noEscape: true });
      if (CP && !CP.oneLink) CP.signInButton(spot, msg, function () { back(msg); });
      var b = spot.querySelector('button'); if (b) setTimeout(function () { b.focus(); }, 30);
    }
    // Signed in again without leaving the page (the practice copy). Another student: the page starts over as theirs.
    function back(msg) {
      var mine = ctx.seed();
      ctx.ask('checkOpen', { id: ctx.id() }).then(function (r) {
        if (!r || !r.test) { msg.className = 'cp-msg bad'; msg.textContent = 'That didn\'t work. Try again.'; return; }
        if (r.test.seed !== mine) { location.reload(); return; }
        var list = waiting; waiting = [];
        out = false; card.close(); card = null;
        try { sessionStorage.removeItem('sck-ts-again'); } catch (e) { /* fine */ }
        list.forEach(function (w) { ask(w.action, w.data).then(w.ok, w.no); });
      }, function () { msg.textContent = 'No answer. Check the Wi-Fi and try again.'; });
    }

    /* ---- the links ---- */
    return { ask: ask, keep: keep, take: take, clear: clear, outLink: function () { return outLink(ctx.preview); }, helpLink: helpLink, out: function () { return out; } };
  };
  window.SCK_SESSION.outLink = outLink; window.SCK_SESSION.helpLink = helpLink;
})();

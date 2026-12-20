/* Self-Check assignment rules on the student page, copied from the earlier app's page: the question number style and the points tag (qLabel, qpts), Block pasting
   (blockPaste), Block copying (the NO COPYING block), Hide questions from Google Lens (lensGuard, his
   later update), Close it by itself while the page is open (finishing allowed on that page), and Small wins (the HELPERS AND SMALL WINS block: the streak, a +1 with confetti, the
   mystery picture and the badges). The server side is apps-script/class-pass/SelfCheckRules.gs; notes in
   docs/assignment-kit/features/rules.md. Kept different on purpose: the streak and badges come from the
   server (this page keeps nothing), the mystery pictures are the site's own, there is no sound, and the
   animations always play. */
(function () {
  var EXTRAS = window.SCK_EXTRAS = window.SCK_EXTRAS || [];
  var HOOKS = window.SCK_HOOKS = window.SCK_HOOKS || {};
  ['drawn', 'checked'].forEach(function (k) { HOOKS[k] = HOOKS[k] || []; });

  var PASTE_NOTE = 'Pasting is turned off. Type your answer in your own words.';
  var COPY_NOTE = 'Copying is turned off for this assignment. Answer in your own words.';
  var HOT = 5;
  var FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="#cc0000" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 12c.6 1.6 2 2.4 2 4a2 2 0 0 1-4 0c0-1 .5-1.8 1-2.3.2.8.6 1.2 1 1.2 0-1.2-.4-2 0-2.9z" fill="#ffd966"/></svg>';
  var STAR = '<svg viewBox="0 0 24 24" fill="#f1c232" stroke="#111" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z"/></svg>';
  var BADGES = [
    { k: 'first', name: 'First Try', how: 'Green on the first Check', color: '#c9daf8',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>' },
    { k: 'comeback', name: 'Comeback', how: 'Fixed a yellow or red answer', color: '#d9ead3',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 1 2.3 5.7"/><path d="M4 19v-5h5"/></svg>' },
    { k: 'hot', name: 'Hot Streak', how: HOT + ' green answers in a row', color: '#fce5cd',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="#ff9900" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>' },
    { k: 'finisher', name: 'Finisher', how: 'Checked every question', color: '#fff2cc',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6" fill="#38761d"/></svg>' }
  ];

  function rules(api) { return (api.A.extra && api.A.extra.rules) || {}; }

  /* ---- question numbers and points (his qLabel: the first 1 in the pattern becomes the number) ---- */
  function label(n, style) {
    var p = String(style == null ? '1' : style).trim() || '1', at = p.indexOf('1');
    return at === -1 ? p + ' ' + n : p.slice(0, at) + n + p.slice(at + 1);
  }

  /* ---- no pasting into an answer, no copying out of the page ---- */
  function inAnswer(t) { var e = t && t.nodeType === 1 ? t : t && t.parentElement; return !!(e && e.closest && e.closest('textarea, input, select, [contenteditable]')); }

  EXTRAS.push({
    question: function (it, ctx) {
      var s = ctx.settings || {}, num = ctx.qt.querySelector('.sck-qnum');
      if (num && s.numberStyle != null && String(s.numberStyle).trim() !== '1') num.textContent = label(ctx.i + 1, s.numberStyle);
      if (s.showPoints && it.points && !it.ungraded) {
        var p = Math.round(it.points * 100) / 100;
        // Inside the question's words, so a one-line question beside its box keeps its width.
        (ctx.qt.querySelector('.sck-qwords') || ctx.qt).appendChild(ctx.api.el('span', 'sck-rl-pts', p + (p === 1 ? ' point' : ' points')));
      }
    },
    after: function (it, ctx) {
      if (!(ctx.settings || {}).blockPaste || ctx.preview) return;
      var stop = function (e) { if (!inAnswer(e.target)) return; e.preventDefault(); ctx.setMeta(PASTE_NOTE, 'bad'); };
      ctx.item.addEventListener('paste', stop, true);
      ctx.item.addEventListener('drop', stop, true);
      ctx.item.addEventListener('beforeinput', function (e) { if (/insertFrom(Paste|Drop)/.test(e.inputType || '')) stop(e); }, true);
    }
  });

  var copyReady = false;
  function noCopy(api) {
    if (copyReady) return;
    copyReady = true;
    var root = api.root;
    var mine = function (t) { var e = t && t.nodeType === 1 ? t : t && t.parentElement; return !!(e && root.contains(e)); };
    // The student's own typing in a box can still be copied and cut.
    var own = function (e) { var a = document.activeElement, t = e.target && e.target.nodeType === 1 ? e.target : null; return !!(a && t === a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')); };
    ['copy', 'cut'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        var sel = window.getSelection && window.getSelection();
        var from = sel && sel.anchorNode ? sel.anchorNode : e.target;
        if (!(mine(from) || mine(e.target)) || own(e)) return;
        e.preventDefault();
        try { e.clipboardData.setData('text/plain', COPY_NOTE); } catch (x) { /* nothing copied either way */ }
      }, true);
    });
    // Highlighting stays (read aloud needs it); the right-click menu and dragging do not, outside an answer.
    document.addEventListener('contextmenu', function (e) { if (mine(e.target) && !inAnswer(e.target)) e.preventDefault(); }, true);
    document.addEventListener('dragstart', function (e) { if (mine(e.target) && !inAnswer(e.target)) e.preventDefault(); }, true);
  }

  /* ---- Hide questions from Google Lens ----
     The page goes blank (every word and picture, by opacity, so read-aloud tools still read it) when the
     window loses focus (Chrome's menu, the Lens button, another tab or window, a screenshot tool), when
     the mouse leaves through the top of the page (the toolbar, the tabs, the address bar: Chrome's pinned
     Lens button takes a picture without taking focus), and on a right-click in an answer box (its menu
     has Search with Google Lens). A click, or the mouse coming back, shows it again. The box being typed
     in stays readable, and a simulation or video in the page (an iframe) counts as the page.
     The review game (self-check-game.js) uses it too, through window.SCK_LENS, with its parts: the start
     screen and the playing screen, leaderboard, picture and countdown that sit outside the page (2026-12-04,
     as in his review game). */
  var lensReady = false;
  function lensGuard(api, parts) {
    if (lensReady) return;
    lensReady = true;
    parts = parts || [api.root];
    var note = api.el('div', 'sck-lens-note', 'Click anywhere on this page to see your questions.');
    note.hidden = true;
    note.setAttribute('role', 'status');
    document.body.appendChild(note);
    var hidden = false, why = '';
    var inPage = function (e) { return !!e && parts.some(function (p) { return p.contains(e); }); };
    // Everything in the assignment goes see-through, except the box being typed in (and what holds it).
    function fade(node, keep) {
      Array.prototype.forEach.call(node.children, function (c) {
        if (c === keep) return;
        if (keep && c.contains(keep)) fade(c, keep); else c.classList.add('sck-lens-x');
      });
    }
    function hide(reason) {
      if (hidden) return;
      hidden = true; why = reason;
      var a = document.activeElement;
      var keep = a && inPage(a) && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT') ? a : null;
      parts.forEach(function (p) { fade(p, keep); });
      note.hidden = false;
    }
    function show() {
      if (!hidden) return;
      hidden = false; why = '';
      Array.prototype.forEach.call(document.querySelectorAll('.sck-lens-x'), function (b) { b.classList.remove('sck-lens-x'); });
      note.hidden = true;
    }
    window.addEventListener('blur', function () {
      // Focus moved into a simulation or video inside the page: that is still the page.
      setTimeout(function () { var a = document.activeElement; if (a && a.tagName === 'IFRAME' && inPage(a)) return; if (!document.hasFocus || !document.hasFocus()) hide('blur'); }, 0);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) hide('blur'); });
    // The mouse leaving through the top edge: toward the toolbar, the tabs and the address bar.
    document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY <= 0) hide('mouse'); });
    document.addEventListener('mouseover', function () { if (why === 'mouse' && document.hasFocus()) show(); });
    document.addEventListener('contextmenu', function (e) { if (inAnswer(e.target) && inPage(e.target)) hide('menu'); }, true);
    window.addEventListener('focus', function () { if (why === 'blur') show(); });
    document.addEventListener('mousedown', function () { show(); }, true);
    document.addEventListener('keydown', function (e) { if (why !== 'menu' || e.key === 'Escape') show(); }, true);
    document.addEventListener('touchstart', function () { show(); }, { capture: true, passive: true });
  }

  window.SCK_LENS = lensGuard;

  /* ---- Close it by itself while the page is open: the student may still finish on this page ----.
     Class Pass gives the page a pass when it opens before closing time; every request from this page carries it,
     and a page opened after closing time gets none. Kept in this page's memory only. */
  var GRACE = {};
  (function () {
    var CP = window.IS8ClassPass;
    if (!CP || typeof CP.send !== 'function' || CP.send.sckGrace) return;
    var send = CP.send;
    CP.send = function (action, data) {
      var id = data && data.id, out = data;
      if (id && GRACE[id] && /^check/.test(action) && action !== 'checkOpen' && !(data && data.grace)) { out = {}; Object.keys(data).forEach(function (k) { out[k] = data[k]; }); out.grace = GRACE[id]; }
      var p = send.call(CP, action, out);
      if (action === 'checkOpen' && id && p && typeof p.then === 'function') p.then(function (r) { var g = r && r.extra && r.extra.rules && r.extra.rules.grace; if (g) GRACE[id] = g; }, function () {});
      return p;
    };
    CP.send.sckGrace = true;
  })();
  var CLOSED_OPEN = 'This assignment just closed. You can still finish and turn it in on this page, but if you leave or reload the page you can\'t come back to change it.';
  function closeLater(api) {
    var x = rules(api);
    if (!x.closeAt || !api.A.open || api.preview) return;
    var wait = x.closeAt - (x.now || Date.now()) + 1000;
    if (wait <= 0 || wait > 86400000) return;
    setTimeout(function () {
      var bar = api.el('div', 'sck-closedbar');
      bar.setAttribute('role', 'status');
      bar.appendChild(api.el('span', 'sck-tag', 'Closed'));
      bar.appendChild(api.el('span', null, CLOSED_OPEN));
      api.root.insertBefore(bar, api.progress);
    }, wait);
  }

  /* ---- small wins ---- */
  var W = null, P = null, toasts = [], toastOn = false;

  function graded(api) { return api.A.items.filter(function (it) { return !it.ungraded; }); }
  function counts(api) {
    var list = graded(api), green = 0;
    list.forEach(function (it) { var r = api.results[it.id]; if (r && r.status === 'correct') green++; });
    return { n: list.length, green: green };
  }
  // His winsPicSetup: about one square per graded question (4 to 36), uncovered in the student's own order.
  function seeded(seed) {
    var a = (Number(seed) >>> 0) || 1;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function picSetup(n, seed) {
    var sq = Math.max(4, Math.min(36, n)), cols = Math.ceil(Math.sqrt(sq * 4 / 3)), rows = Math.ceil(sq / cols), total = cols * rows, order = [], k, rnd = seeded(seed);
    for (k = 0; k < total; k++) order.push(k);
    for (k = total - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), x = order[k]; order[k] = order[j]; order[j] = x; }
    return { cols: cols, rows: rows, total: total, order: order, shown: -1, lists: [] };
  }
  function picBox(api, url, mini) {
    var box = api.el('div', 'sck-rl-mysbox' + (mini ? ' mini' : ''));
    var im = api.el('img');
    im.src = url;
    im.alt = mini ? '' : 'Mystery picture';
    im.draggable = false;
    box.appendChild(im);
    var cover = api.el('div', 'sck-rl-cover');
    cover.style.gridTemplateColumns = 'repeat(' + P.cols + ', 1fr)';
    cover.style.gridTemplateRows = 'repeat(' + P.rows + ', 1fr)';
    var sq = [];
    for (var k = 0; k < P.total; k++) { var c = api.el('i', null, mini ? '' : '?'); cover.appendChild(c); sq.push(c); }
    box.appendChild(cover);
    P.lists.push(sq);
    return box;
  }

  function startWins(api) {
    var x = rules(api);
    if (!(api.settings || {}).smallWins || !x.wins || W) return;
    var c = counts(api);
    if (!c.n) return;
    W = { streak: x.wins.streak || 0, best: x.wins.best || 0, b: x.wins.b || {} };
    var el = api.el, prog = api.progress, grade = prog.querySelector('.sck-grade');
    var sk = el('span', 'sck-rl-streak');
    sk.hidden = true;
    sk.setAttribute('aria-live', 'polite');
    prog.insertBefore(sk, prog.firstChild);
    var panel = el('section', 'sck-rl-wins');
    panel.setAttribute('aria-label', 'Your wins');
    var head = el('div', 'sck-rl-winshead');
    head.innerHTML = STAR;
    head.appendChild(document.createTextNode('Your wins'));
    var body = el('div', 'sck-rl-winsbody');
    if (x.pic) {
      P = picSetup(c.n, x.seed);
      var mys = el('div', 'sck-rl-mys');
      mys.appendChild(el('div', 'sck-rl-mystitle', 'Mystery picture'));
      mys.appendChild(el('div', 'sck-rl-myssub', 'Each green answer uncovers part of it. What is it?'));
      mys.appendChild(picBox(api, x.pic, false));
      var cnt = el('div', 'sck-rl-myscount');
      cnt.appendChild(el('b'));
      cnt.appendChild(el('span'));
      mys.appendChild(cnt);
      body.appendChild(mys);
      var mini = el('button', 'sck-rl-mini');
      mini.type = 'button';
      mini.title = 'Your mystery picture';
      mini.appendChild(picBox(api, x.pic, true));
      mini.appendChild(el('span'));
      mini.addEventListener('click', function () { panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      prog.insertBefore(mini, grade || null);
      P.mys = mys; P.cnt = cnt; P.mini = mini;
    }
    var bd = el('div', 'sck-rl-badges');
    BADGES.forEach(function (b) {
      var card = el('div', 'sck-rl-badge');
      card.setAttribute('data-k', b.k);
      var m = el('div', 'sck-rl-medal');
      m.style.background = b.color;
      m.innerHTML = b.icon;
      card.appendChild(m);
      var t = el('div');
      t.appendChild(el('b', null, b.name));
      t.appendChild(el('span', null, b.how));
      if (b.k === 'hot') { var mb = el('div', 'sck-rl-minibar'); mb.appendChild(el('i')); t.appendChild(mb); }
      card.appendChild(t);
      bd.appendChild(card);
    });
    body.appendChild(bd);
    panel.appendChild(head);
    panel.appendChild(body);
    api.finish.parentNode.insertBefore(panel, api.finish);
    W.panel = panel; W.sk = sk; W.bd = bd;
    update(api, false);
  }

  function bump(node) { if (!node) return; node.classList.remove('sck-rl-bump'); void node.offsetWidth; node.classList.add('sck-rl-bump'); }

  function update(api, live) {
    if (!W) return;
    var c = counts(api);
    W.sk.hidden = W.streak < 2;
    W.sk.innerHTML = FLAME;
    W.sk.appendChild(api.el('span', null, W.streak + ' in a row!'));
    if (P) {
      var shown = c.n && c.green >= c.n ? P.total : Math.floor(c.green * P.total / Math.max(1, c.n)), grew = live && P.shown >= 0 && shown > P.shown;
      P.lists.forEach(function (sq) {
        P.order.forEach(function (k, n) { sq[k].className = n < shown ? (grew && n >= P.shown ? 'new' : 'open') : ''; });
      });
      if (grew) setTimeout(function () { P.lists.forEach(function (sq) { sq.forEach(function (s) { if (s.className === 'new') s.className = 'open'; }); }); }, 700);
      P.cnt.firstChild.textContent = shown + ' of ' + P.total + ' squares';
      P.cnt.lastChild.textContent = shown >= P.total ? 'You uncovered it all!' : (P.total - shown) + ' to go';
      P.mys.classList.toggle('done', shown >= P.total);
      P.mini.lastChild.textContent = shown + '/' + P.total;
      P.mini.setAttribute('aria-label', 'Mystery picture: ' + shown + ' of ' + P.total + ' squares uncovered. Show it.');
      if (grew) bump(P.mini);
      P.shown = shown;
    }
    Array.prototype.forEach.call(W.bd.children, function (card) {
      var k = card.getAttribute('data-k');
      card.classList.toggle('off', !W.b[k]);
      if (k === 'hot') {
        var bar = card.querySelector('.sck-rl-minibar');
        bar.hidden = !!W.b.hot;
        bar.firstChild.style.width = Math.min(100, 100 * W.best / HOT) + '%';
        card.querySelector('span').textContent = W.b.hot ? HOT + ' green answers in a row' : HOT + ' in a row (best: ' + Math.min(W.best, HOT) + ')';
      }
    });
  }

  // "+1" floating up from the question's Check button, with confetti (in the question's black bar).
  function pop(api, qid, text) {
    var item = api.items[qid], bar = item && item.querySelector('.sck-fbbar');
    if (!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('.sck-rl-pop, .sck-rl-confetti'), function (x) { x.remove(); });
    var p = api.el('div', 'sck-rl-pop', text);
    bar.appendChild(p);
    setTimeout(function () { p.remove(); }, 1600);
    var colors = ['#cc0000', '#f1c232', '#3c78d8', '#38761d', '#ff9900', '#a64d79'];
    for (var k = 0; k < 12; k++) {
      var c = api.el('i', 'sck-rl-confetti'), ang = (k / 12) * Math.PI * 2, d = 50 + (k % 3) * 22;
      c.style.background = colors[k % colors.length];
      c.style.setProperty('--dx', Math.round(Math.cos(ang) * d) + 'px');
      c.style.setProperty('--dy', Math.round(Math.sin(ang) * d - 30) + 'px');
      c.style.setProperty('--rot', (k * 47 % 360) + 'deg');
      bar.appendChild(c);
      (function (c) { setTimeout(function () { c.remove(); }, 1200); })(c);
    }
  }

  // A badge just earned: a note at the bottom of the screen for a few seconds, one at a time.
  function toast(api, b) {
    toasts.push(b);
    if (toastOn) return;
    (function next() {
      var x = toasts.shift();
      if (!x) { toastOn = false; return; }
      toastOn = true;
      var t = api.el('div', 'sck-rl-toast');
      t.setAttribute('role', 'status');
      var m = api.el('div', 'sck-rl-medal');
      m.style.background = x.color;
      m.innerHTML = x.icon;
      t.appendChild(m);
      var tx = api.el('div');
      tx.appendChild(api.el('b', null, 'New badge: ' + x.name + '!'));
      tx.appendChild(api.el('span', null, x.how + '.'));
      t.appendChild(tx);
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); next(); }, 3600);
    })();
  }

  HOOKS.drawn.push(function (api) {
    var s = api.settings || {};
    if (s.blockCopy !== false && !api.preview) noCopy(api);
    if (s.hideFromLens !== false && !api.preview) lensGuard(api);
    closeLater(api);
    startWins(api);
  });

  HOOKS.checked.push(function (qid, res, api, reply) {
    if (!W) return;
    var r = reply && reply.rules;
    if (!r || !r.wins) { update(api, true); return; }
    W.streak = r.wins.streak || 0;
    W.best = r.wins.best || 0;
    W.b = r.wins.b || {};
    update(api, true);
    if (r.plus) {
      if (W.streak >= 2) bump(W.sk);
      pop(api, qid, '+1' + (W.streak >= 3 ? '  ·  ' + W.streak + ' in a row!' : ''));
    }
    (r.earned || []).forEach(function (k) {
      var b = BADGES.filter(function (x) { return x.k === k; })[0];
      var card = W.bd.querySelector('[data-k="' + k + '"]');
      bump(card);
      if (b) toast(api, b);
    });
  });
})();

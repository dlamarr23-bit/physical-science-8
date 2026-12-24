/* The teacher's side of writing help and disputes (2026-12-22):
   QE_HELP      the Writing help box of the question editor (question-editor.js): sentence starters and a word bank
   ASG_DISPUTES Results > Disputes (assignments-page.js mounts it like ASG_RESULTS): each answer a student thinks is right, with Give full
                credit, Give points, Keep the score and a reply the student sees. apps-script/SelfCheckDispute.gs: checkTestDisputes,
                checkTestDecide. Its element is never rebuilt by the page's redraws, and a reply being typed is never lost. */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return String(Math.round(Number(n) * 100) / 100); }
  function when(t) { return t ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; }

  /* ---------------- the question editor's box ---------------- */
  var ST = 'Sentence starters (one per line)', WB = 'Word bank (commas between)';
  var READY = ['I think ___ because ___.', 'The evidence shows that ___.', 'When ___ increases, ___', 'This happens because ___.', '___ is different from ___ because ___.', 'My claim is that ___.', 'First, ___. Then, ___.', 'If ___, then ___ because ___.'];
  window.QE_HELP = {
    ST: ST, WB: WB, READY: READY,
    // kind: the editor's kind of question; parts: a mixed question's parts
    fits: function (kind, parts) { return kind === 'written' || kind === 'short' || kind === 'mixed' && (parts || []).some(function (p) { return p && (p.k === 'text' || p.k === 'long'); }); },
    // The word none in the starters box: no starters here, not even the ones made by themselves
    none: function (starters) { return /^\s*none\s*\.?\s*$/i.test(String(starters || '')); },
    // Under the starters box: the ones made by themselves (drawn again while the teacher types in it)
    own: function (o) {
      return this.none(o.starters) ? '<p class="qe-tip">None: students get no starters on this question.</p>' :
        o.auto && o.auto.length ? '<div class="qe-hpauto"><p><b>Made by itself:</b> ' + o.auto.map(esc).join(' <i>|</i> ') + '</p><button type="button" class="b sm" data-qe="starterauto">Use these and edit</button><small>or type your own above, or type none</small></div>' : '';
    },
    // o: { auto (the starters students get by themselves, [] = none), starters, words, work (Classwork), when (Settings tsHelp), bank (Settings wordBank), check (students can check it) }
    html: function (o) {
      var have = String(o.starters || '').split(/\r?\n/).map(function (x) { return x.trim(); });
      var say = !o.fits ? 'this kind of question doesn\'t use it, so empty both boxes or change the kind' : !o.work ? 'only Classwork shows it' : o.when === 'Off' ? 'turned off in Settings' : o.when === 'Any time' ? 'students can open it any time' : o.check ? 'shows after a wrong check, and while they fix it' : 'shows while they fix a missed question';
      return '<div class="qe-sub line">Writing help<span>' + say + '</span></div>' +
        '<div class="qe-hpcols"><div><label class="qe-hplab">Sentence starters, one on each line</label><textarea class="qe-in box" rows="3" data-f="' + ST + '" placeholder="The sled moves faster because ___" aria-label="Sentence starters, one on each line">' + esc(o.starters) + '</textarea>' +
        '<div class="qe-hpown">' + this.own(o) + '</div></div>' +
        '<div><label class="qe-hplab">Word bank, commas between' + (o.bank ? '' : ' <small>(word banks are off in Settings)</small>') + '</label><textarea class="qe-in box" rows="3" data-f="' + WB + '" placeholder="inertia, mass, !gravity" aria-label="Word bank, commas between">' + esc(o.words) + '</textarea><p class="qe-tip">Put ! before a word that is wrong on purpose. Students never see the !.</p></div></div>' +
        '<div class="qe-hpready"><b>Click to add one</b>' + READY.map(function (t, i) { return '<button type="button" class="b sm" data-qe="starter" data-i="' + i + '"' + (have.indexOf(t) !== -1 ? ' disabled' : '') + '>' + esc(t) + '</button>'; }).join('') + '</div>';
    },
    add: function (starters, i) { if (this.none(starters)) starters = ''; var v = String(starters || '').replace(/\s+$/, ''); return (v ? v + '\n' : '') + READY[i]; }
  };

  /* ---------------- Results > Disputes ---------------- */
  // ctx: { askNow, problem, toast, count(id, n): the open ones now, scored(): points changed }
  window.ASG_DISPUTES = function (ctx) {
    var D = { id: '', data: null, err: '', loading: false, timer: 0, show: 'open', busy: {}, draft: {}, pts: {}, said: {}, again: {}, send: '' };
    var node = document.createElement('div');
    node.className = 'dpx';
    function key(x) { return x.code + '|' + x.qid + '|' + x.key; }
    function row(k) { return D.data && D.data.list.filter(function (x) { return key(x) === k; })[0] || null; }

    function load(quiet) {
      if (!D.id || D.loading) return;
      var id = D.id;
      D.loading = true;
      if (!quiet) paint();
      ctx.askNow('checkTestDisputes', { id: id }).then(function (r) {
        D.loading = false;
        if (id !== D.id) { load(true); return; }
        if (!r || !r.ok) { D.err = ctx.problem(r); if (!D.data) paint(); return; }
        D.err = ''; D.data = r;
        ctx.count(id, r.n);
        soon();
      }, function () { D.loading = false; if (id !== D.id) { load(true); return; } D.err = ctx.problem(null); if (!D.data) paint(); });
    }
    // Never in the middle of a click: a button drawn again between press and release gets no click. D.down is on from the press to just after it.
    function press(e) { if (e.type === 'keydown' && e.key !== ' ') return; clearTimeout(D.up); D.down = true; }
    function release() { if (!D.down) return; clearTimeout(D.up); D.up = setTimeout(pressed, 60); }
    function pressed() { clearTimeout(D.up); D.down = false; if (D.waiting) soon(); }
    node.addEventListener('pointerdown', press);
    node.addEventListener('keydown', press);
    ['pointerup', 'pointercancel', 'keyup', 'blur'].forEach(function (t) { window.addEventListener(t, release); });
    // Not while a reply or points are being typed: the boxes keep their words, and it is drawn when they leave.
    function soon() {
      if (D.down) { D.waiting = true; return; }
      var f = document.activeElement;
      if (f && node.contains(f) && /^(INPUT|TEXTAREA)$/.test(f.tagName)) { D.waiting = true; return; }
      paint();
    }
    node.addEventListener('focusout', function () { if (D.waiting) setTimeout(function () { if (D.waiting) soon(); }, 150); });

    // The box or button with the cursor keeps it when everything is drawn again.
    function paint() {
      if (D.down) { D.waiting = true; return; }
      var f = document.activeElement, c = f && node.contains(f) ? f.closest('.dp-card') : null, sel = null, what = '';
      if (c) {
        what = f.hasAttribute('data-reply') ? '[data-reply]' : f.hasAttribute('data-pts') ? '[data-pts]' : f.dataset.d ? '[data-d="' + f.dataset.d + '"]' : '';
        if (f.tagName === 'TEXTAREA') sel = [f.selectionStart, f.selectionEnd];
      }
      draw();
      var b = c && what && box(c.dataset.k), t = b && b.querySelector(what);
      if (t && !t.disabled) { t.focus({ preventScroll: true }); if (sel) t.setSelectionRange(sel[0], sel[1]); }
    }
    function draw() {
      D.waiting = false;
      if (!D.data) { node.innerHTML = '<div class="card dp-none">' + (D.err ? esc(D.err) + ' <button class="b sm" type="button" data-d="reload">Try again</button>' : 'Loading the disputes...') + '</div>'; return; }
      var open = D.data.list.filter(function (x) { return x.open; }), old = D.data.list.filter(function (x) { return !x.open; }), list = D.show === 'open' ? open : old, y = window.scrollY;
      var h = '<div class="dp-bar"><div class="seg">' + [['open', 'Waiting for you (' + open.length + ')'], ['old', 'Answered (' + old.length + ')']].map(function (s) { return '<button type="button" data-d="show" data-v="' + s[0] + '" class="' + (D.show === s[0] ? 'on' : '') + '" aria-pressed="' + (D.show === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '<button class="b sm" type="button" data-d="reload">↻ Check again</button></div>';
      if (D.data.on === false) h += '<p class="why">Students can\'t dispute answers right now: it is turned off in Settings.</p>';
      if (D.send) h += '<div class="card dp-send"><span>This one closed a while ago, so new points don\'t go to Google Classroom by themselves.</span>' + (D.send === 'yes' ? '<button class="b main" type="button" data-d="send">Send the new grades</button>' : '<b>' + esc(D.send) + '</b>') + '</div>';
      if (!list.length) h += '<div class="card dp-none">' + (D.show === 'open' ? 'Nothing to answer. When a student thinks a missed answer is right and disputes it, it shows up here.' : 'No answered disputes yet.') + '</div>';
      node.innerHTML = h + list.map(cardHtml).join('');
      if (window.scrollY !== y) window.scrollTo(window.scrollX, y);
    }
    function cardHtml(x) {
      var k = key(x), busy = !!D.busy[k], edit = x.open || D.again[k] && !x.changed, off = busy ? ' disabled' : '';
      var h = '<article class="card dp-card" data-k="' + esc(k) + '"><div class="dp-top"><b>' + esc(x.name) + '</b><span>' + esc(/^\d+$/.test(x.period) ? 'Period ' + x.period : x.period) + '</span><span>' + when(x.at) + '</span>' + (x.pts == null ? '' : '<span class="dp-pts">' + num(x.pts) + ' of ' + num(x.of) + ' now</span>') + '</div>';
      h += '<p class="dp-q"><b>Question ' + x.n + '.</b> ' + esc(x.q) + '</p>';
      if (x.changed) h += '<p class="why">The student changed this answer after disputing it, so there is nothing to decide.</p>';
      else h += '<div class="dp-two"><div><small>Their answer</small><div class="dp-ans">' + esc(x.answer) + '</div></div>' + (x.right ? '<div><small>The answer you have</small><div class="dp-ans ok">' + esc(x.right) + '</div></div>' : '') + '</div>';
      if (x.other && !x.changed) h += '<p class="why">The answer that counts now is "' + esc(x.other.answer) + '" (' + num(x.other.pts) + ' of ' + num(x.of) + '). ' + (x.open ? 'Give this one more points than that and it counts instead.' : 'It earns as much or more.') + '</p>';
      if (x.note) h += '<p class="dp-note"><b>Why they think so:</b> ' + esc(x.note) + '</p>';
      if (edit) {
        h += '<label class="dp-lab" for="dp-' + esc(k) + '">Your reply (you can leave this blank)</label><textarea id="dp-' + esc(k) + '" rows="2" maxlength="600" data-reply placeholder="The student sees this on the page"' + off + '>' + esc(D.draft[k] != null ? D.draft[k] : x.re || '') + '</textarea>';
        h += '<div class="dp-acts"><button type="button" class="b main" data-d="full"' + off + '>Give full credit</button><span class="dp-give"><input type="number" min="0" max="' + x.of + '" step="any" data-pts value="' + esc(D.pts[k] != null ? D.pts[k] : '') + '" aria-label="Points out of ' + num(x.of) + '"' + off + '><span>of ' + num(x.of) + '</span><button type="button" class="b" data-d="points"' + off + '>Give points</button></span><button type="button" class="b" data-d="keep"' + off + '>' + (x.st === 'open' ? 'Keep the score' : 'Back to the score before') + '</button><span class="dp-say" role="status">' + (busy ? 'Saving...' : esc(D.said[k] || '')) + '</span></div>';
      } else {
        h += '<p class="dp-was"><b>' + (x.st === 'full' ? 'You gave full credit.' : x.st === 'points' ? 'You gave points.' : x.st === 'keep' ? 'You kept the score.' : x.changed ? 'Not answered.' : 'It has full credit now.') + '</b>' + (x.dat ? ' ' + when(x.dat) : '') + (x.re ? '<br>Your reply: ' + esc(x.re) : '') + '</p>';
        if (!x.changed && x.st !== 'open') h += '<button type="button" class="b sm" data-d="again">Change it</button>';
        if (D.said[k]) h += ' <span class="dp-say" role="status">' + esc(D.said[k]) + '</span>';
      }
      return h + '</article>';
    }
    function decide(k, how) {
      var x = row(k), id = D.id;
      if (!x || D.busy[k]) return;
      var pts = String(D.pts[k] == null ? '' : D.pts[k]).trim();
      if (how === 'points' && !(pts !== '' && Number(pts) >= 0 && Number(pts) <= x.of)) { D.said[k] = 'Type points from 0 to ' + num(x.of) + ' first.'; paint(); var p = box(k); if (p) p.querySelector('[data-pts]').focus(); return; }
      D.busy[k] = true; D.said[k] = '';
      paint();
      ctx.askNow('checkTestDecide', { id: id, code: x.code, qid: x.qid, key: x.key, v: x.v, how: how, pts: how === 'points' ? Number(pts) : null, reply: D.draft[k] != null ? D.draft[k] : x.re || '' }).then(function (r) {
        delete D.busy[k];
        if (id !== D.id) return;
        if (!r || !r.ok) { D.said[k] = ctx.problem(r); paint(); if (r && /^(changed|decided|missing)$/.test(r.error || '')) load(true); return; }
        x.re = (D.draft[k] != null ? D.draft[k] : x.re || '').trim();
        if (how !== 'keep') x.pts = how === 'full' ? x.of : Number(pts);
        delete D.draft[k]; delete D.pts[k]; delete D.again[k];
        ctx.toast(how === 'keep' ? 'The score stays the same.' : 'Points saved.' + (r.stays ? ' Their other answer earns as much or more, so it still counts.' : '') + (r.emailed ? ' The student was emailed.' : r.notEmailed ? ' The student wasn\'t emailed: ' + r.notEmailed + '.' : ''));
        if (r.closed && D.send !== 'yes') D.send = 'yes';
        // shown right away; the list that follows says the same
        x.open = false; x.st = how === 'points' && Number(pts) >= x.of ? 'full' : how; x.v = (x.v || 0) + 1; x.dat = Date.now();
        ctx.count(id, D.data.list.filter(function (y) { return y.open; }).length);
        paint();
        ctx.scored();
        load(true);
      }, function () { delete D.busy[k]; if (id !== D.id) return; D.said[k] = ctx.problem(null); paint(); });
    }
    function box(k) { return Array.prototype.filter.call(node.querySelectorAll('.dp-card'), function (c) { return c.dataset.k === k; })[0] || null; }
    node.addEventListener('input', function (e) {
      var c = e.target.closest('.dp-card'); if (!c) return;
      if (e.target.hasAttribute('data-reply')) D.draft[c.dataset.k] = e.target.value;
      if (e.target.hasAttribute('data-pts')) D.pts[c.dataset.k] = e.target.value;
    });
    node.addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]'), c = b && b.closest('.dp-card'), k = c && c.dataset.k;
      if (!b) return;
      e.stopPropagation();
      clearTimeout(D.up); D.down = false;   // this is the click it was waiting for
      switch (b.dataset.d) {
        case 'reload': load(); return;
        case 'show': D.show = b.dataset.v; paint(); return;
        case 'again': D.again[k] = true; paint(); return;
        case 'full': case 'points': case 'keep': decide(k, b.dataset.d); return;
        case 'send':
          D.send = 'Sending...'; paint();
          ctx.askNow('checkSync', { id: D.id }).then(function (r) { D.send = r && r.ok ? 'Sent.' : ctx.problem(r); paint(); }, function () { D.send = ctx.problem(null); paint(); });
      }
    });
    return {
      mount: function (spot, a) {
        if (node.parentNode !== spot) spot.appendChild(node);
        if (D.id !== a.id) { D.id = a.id; D.data = null; D.err = ''; D.busy = {}; D.draft = {}; D.pts = {}; D.said = {}; D.again = {}; D.send = ''; D.show = 'open'; paint(); }
        if (D.timer) return;
        load(!!D.data);
        D.timer = setInterval(function () { if (!document.hidden && document.body.contains(node)) load(true); }, 60000);
      },
      held: function () { return D.down; },   // a button is pressed right now: the page around it waits too
      stop: function () { clearInterval(D.timer); D.timer = 0; }
    };
  };
})();

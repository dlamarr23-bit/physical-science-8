/* SAY IT ON CLASSWORK (2026-12-23): talk instead of type, on written answers. The listening is the Self-Check's own (self-check/boost.js,
   in wins-shared.js); this puts the button in the Check row and its words in the answer. self-check-test.js makes one: SCK_SAY(ctx).
   No button when the browser can't turn talking into words. Nothing said is kept or sent by this page: only the words, as typing. */
(function () {
  'use strict';
  var FIELDS = '.sck-ts-essay, .sck-ts-short, .qk-mixed input.qk-in:not(.num), .qk-mixed textarea.qk-long, textarea.qk-long';
  // ctx: { el, button, on() -> test.say, locked(it), area(), say(text) }
  window.SCK_SAY = function (ctx) {
    var el = ctx.el, SAY = window.SC_WINS && window.SC_WINS.say, E = null, each = {};   // each: every question on the page has its own button
    function fields() { var a = ctx.area(); return a ? Array.prototype.slice.call(a.querySelectorAll(FIELDS)) : []; }
    function has(it) { return !!(SAY && ctx.on() && it && !it.numberQ && !ctx.locked(it) && /^(typed|short|mixed)$/.test(it.kind) && fields().length && SAY.can()); }
    function add(it, row, box) {
      if (!E || E.it === it || !E.btn.isConnected) { stop(); E = null; }
      each[it.id] = null;
      if (!has(it)) return;
      var b = ctx.button('Say it', 'soft'), note = el('p', 'sck-saynote');
      b.classList.add('sck-saybtn');
      b.insertAdjacentHTML('afterbegin', window.SC_WINS.MIC);
      b.title = 'Talk instead of type: your words are typed into the answer';
      b.setAttribute('aria-pressed', 'false');
      note.setAttribute('role', 'status');
      var mine = each[it.id] = { it: it, btn: b, note: note, last: null, was: '' };
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { if (SAY.on()) stop(); else { E = mine; start(); } });
      row.appendChild(b); box.appendChild(note);
      fields().forEach(function (f) { f.addEventListener('focus', function () { if (!SAY.on()) mine.last = f; }); });
    }
    function start() {
      var mine = E, f = fields();
      if (!f.length) return;
      if (f.indexOf(E.last) === -1) E.last = f[0];
      E.was = E.last.value;
      E.on = false;
      // The browser's own question about the microphone must not count as leaving the page
      try { navigator.permissions.query({ name: 'microphone' }).then(function (p) { if (p.state === 'prompt') document.dispatchEvent(new CustomEvent('qk-video-open')); }, function () {}); } catch (e) { /* it only asks once */ }
      SAY.use({
        field: function () { return E === mine && mine.last.isConnected && !mine.last.readOnly ? mine.last : null; },
        meta: function (text, bad) { mine.note.textContent = text; mine.note.classList.toggle('bad', !!bad); },
        buttons: function (on) {
          mine.btn.querySelector('.sck-ts-lbl').textContent = on ? 'Stop' : 'Say it';
          mine.btn.classList.toggle('on', on);
          mine.btn.setAttribute('aria-pressed', String(on));
          if (mine.on && !on && !SAY.bad()) { mine.note.textContent = mine.last.value !== mine.was ? 'Fix any word it got wrong.' : ''; mine.note.classList.remove('bad'); }
          mine.on = on;
        }
      });
      SAY.start();
    }
    function stop() { if (SAY && SAY.on()) SAY.stop(); }
    return { has: has, add: add, stop: stop, on: function () { return !!(SAY && SAY.on()); }, paint: function (it) { var e = each[it.id]; if (e) { var l = ctx.locked(it); e.btn.hidden = l; if (l) { if (E === e) stop(); e.note.textContent = ''; } } } };
  };
})();

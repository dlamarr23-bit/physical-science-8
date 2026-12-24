/* HELP ME WRITE (Classwork, 2026-12-22): a written question's sentence starters and word bank, the way the old Self-Check had them
   (class-tools self-check/boost.js). The button is there after a wrong answer (a Check that was not right, or while fixing missed
   questions), or any time, as Settings says; the box is closed until it is clicked. A starter goes in at the caret with its ___
   picked, so the next letter types over it. The word bank gives a few clicks per question and none back (saved with the answers).
   What is used turns gray. Which bank words are wrong is never known here. self-check-test.js makes one: SCK_HELP(ctx). */
(function () {
  'use strict';
  var BULB = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1.2 1.5 1.3 2.5h5.4c.1-1 .5-1.7 1.3-2.5A6 6 0 0 0 12 3z"/></svg>';
  var FIELDS = '.sck-ts-short, .sck-ts-essay, .qk-mixed input.qk-in:not(.num), .qk-mixed textarea.qk-long, textarea.qk-long';
  function norm(t) { return String(t).toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim(); }
  function bare(t) { return String(t).replace(/\s*(\.{2,}|\u2026)\s*$/, ''); }

  // ctx: { el, button, help() -> test.help, right(it), wrong(it), locked(it), fixing(), area(), changed(), say(text), fit() }
  window.SCK_HELP = function (ctx) {
    var el = ctx.el, open = {}, clicks = {}, seen = {}, E = null, each = {};   // each: every question on the page has its own box (E = the one being used)

    function has(it) { return !!(it && ctx.help() && (it.starters && it.starters.length || it.words && it.words.length)); }
    function shown(it) { return has(it) && !ctx.locked(it) && (ctx.help().when === 'any' || ctx.fixing() || ctx.wrong(it)); }
    function max() { var n = Number(ctx.help() && ctx.help().clicks); return n > 0 ? Math.floor(n) : 0; }
    function left(it) { return max() ? Math.max(0, max() - (clicks[it.id] || 0)) : -1; }
    function fields() { var a = ctx.area(); return a ? Array.prototype.slice.call(a.querySelectorAll(FIELDS)) : []; }
    function field() {
      var f = fields(), now = document.activeElement;
      if (f.indexOf(now) !== -1) return now;
      return E && f.indexOf(E.last) !== -1 ? E.last : f[0] || null;
    }
    // Puts words in at the caret (at the end when the box isn't being typed in), with a space where one is needed.
    function insert(text, starter) {
      var f = field();
      // Starters made by themselves for a mixed question are sentences: they go in a written box, never a one-word one
      if (starter && E && E.it.startLong && f && f.tagName !== 'TEXTAREA') f = fields().filter(function (x) { return x.tagName === 'TEXTAREA' && !x.disabled && !x.readOnly; })[0] || f;
      if (!f || f.disabled || f.readOnly) return false;
      var v = f.value, here = (document.activeElement === f || E.last === f) && f.selectionStart != null;
      var s = here ? f.selectionStart : v.length, e = here ? f.selectionEnd : v.length, before = v.slice(0, s), after = v.slice(e), piece = starter ? bare(text) : String(text);
      if (before && !/[\s(]$/.test(before)) piece = ' ' + piece;
      if (!after || /^[\w"']/.test(after)) piece += ' ';
      if (f.maxLength > 0 && before.length + piece.length + after.length > f.maxLength) { note('That won\'t fit: this answer is already as long as it can be.'); return false; }
      f.value = before + piece + after;
      f.focus();
      var m = starter ? /_{2,}/.exec(piece) : null, at = before.length + (m ? m.index : piece.length);
      f.setSelectionRange(at, at + (m ? m[0].length : 0));
      f.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    function note(t) { if (E) E.note.textContent = t; ctx.say(t); }

    // The button goes in the row with Check answer and Hint, the box under it.
    function add(it, row, box) {
      E = each[it.id] = null;
      if (!has(it)) return;
      var b = ctx.button('Help me write', 'soft'), panel = el('div', 'sck-hp'), words = it.words || [], starters = it.starters || [];
      b.classList.add('sck-hpbtn');
      b.insertAdjacentHTML('afterbegin', BULB);
      var mine = E = each[it.id] = { it: it, btn: b, panel: panel, pills: [], last: null };
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // the caret stays where it was
      b.addEventListener('click', function () { open[it.id] = !open[it.id]; paint(it); if (open[it.id]) panel.scrollIntoView({ block: 'nearest' }); });
      var pill = function (home, t, starter) {
        var p = el('button', 'sck-hpill ' + (starter ? 'starter' : 'word'), t);
        p.type = 'button';
        p.addEventListener('mousedown', function (e) { e.preventDefault(); });
        p.addEventListener('click', function () {
          E = mine;
          if (!starter && left(it) === 0) return;
          E.note.textContent = '';
          if (!insert(t, starter)) return;
          if (!starter && max()) { clicks[it.id] = (clicks[it.id] || 0) + 1; ctx.changed(); if (left(it) === 0) ctx.say('No clicks left. Type the words yourself.'); }
          paint(it);
        });
        home.appendChild(p);
        E.pills.push({ b: p, starter: starter, part: norm(bare(t).split(/_{2,}/)[0]) });
      };
      var group = function (title, list, starter) {
        if (!list.length) return;
        var g = el('div', 'sck-hpgroup'), h = el('b', 'sck-hphead', title), pl = el('div', 'sck-hpills');
        g.appendChild(h);
        if (!starter) { E.left = el('span', 'sck-hpleft'); h.appendChild(E.left); }
        list.forEach(function (t) { pill(pl, t, starter); });
        g.appendChild(pl);
        panel.appendChild(g);
      };
      var tip = (starters.length ? 'Click a starter, then type over the blank. ' : '') +
        (words.length ? 'Click a word to add it. ' + (it.wordTrap ? 'Some words are wrong, so pick carefully. ' : '') : '') + 'Finish in your own words.';
      panel.appendChild(el('p', 'sck-hptip', tip));
      group('Ways to start', starters, true);
      group('Word bank', words, false);
      E.note = el('p', 'sck-hpnote'); E.note.setAttribute('role', 'status'); panel.appendChild(E.note);
      panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Help me write');
      row.appendChild(b);
      box.appendChild(panel);
      fields().forEach(function (f) { f.addEventListener('focus', function () { mine.last = f; }); });
    }
    // Used starters and words turn gray: whole words, the longest first.
    function used() {
      var v = ' ' + fields().map(function (f) { return norm(f.value); }).join(' | ') + ' ';
      [true, false].forEach(function (starter) {
        E.pills.filter(function (p) { return p.starter === starter; }).sort(function (x, y) { return y.part.length - x.part.length; }).forEach(function (p) {
          var hit = false, at;
          if (p.part.length >= 2) while ((at = v.indexOf(' ' + p.part + ' ')) !== -1) { hit = true; v = v.slice(0, at) + ' ~ ' + v.slice(at + p.part.length + 2); }
          p.b.classList.toggle('used', hit);
        });
      });
    }
    function paint(it) {
      E = each[it.id] || null;
      if (!E) return;
      var on = shown(it), was = E.panel.hidden;
      E.btn.hidden = !on;
      E.panel.hidden = !on || !open[it.id];
      E.btn.setAttribute('aria-expanded', E.panel.hidden ? 'false' : 'true');
      if (on && !seen[it.id]) { seen[it.id] = true; if (ctx.help().when !== 'any') E.btn.classList.add('fresh'); }
      if (on) used();
      if (E.left) {
        var n = left(it);
        E.left.textContent = n < 0 ? '' : n === 0 ? 'No clicks left' : n + (n === 1 ? ' click left' : ' clicks left');
        E.pills.forEach(function (p) { if (!p.starter) p.b.disabled = n === 0; });
      }
      if (was !== E.panel.hidden) ctx.fit();
    }
    return {
      has: has, add: add, paint: paint,
      load: function (wc) { clicks = {}; Object.keys(wc || {}).forEach(function (k) { clicks[k] = Number(wc[k]) || 0; }); },
      clicks: function () { return clicks; }
    };
  };
})();

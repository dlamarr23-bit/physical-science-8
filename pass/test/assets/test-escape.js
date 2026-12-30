/* ESCAPE ROOM ON CLASSWORK (2026-12-29, DESIGN-escape-room.md): the next question opens when the one before it is right. The sheet has the same rule
   and refuses a Check behind a lock (SelfCheckEscape.gs). Same parts as SCK_LEVELS (test-levels.js), so self-check-test.js asks one of the two:
   SCK_LOCKS(ctx) hands every call to the one in use. The teacher's preview has the locks and a button that opens them all. */
(function () {
  'use strict';
  var ART = '/pass/test/assets/escape/';
  function tpl(open) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="shk" d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"' + (open ? ' transform="rotate(-28 16 11) translate(0 -1.5)"' : '') + '/><rect x="4.5" y="11" width="15" height="10.5" rx="2" fill="currentColor"/><circle cx="12" cy="15.4" r="1.5" fill="#fff"/><path d="M12 16v2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';
  }
  // ctx: SCK_LEVELS's, and nexts() -> the Next buttons, preview, list() -> opens the question list, again() -> draws the page again
  window.SCK_ESCAPE = function (ctx) {
    var el = ctx.el, ON = false, had = 0, chip = null, free = false, told = false;
    var KEY = 'ps8-escape-open';

    function load(t, fixing, on) {
      ON = !!on; told = false;
      free = false;
      if (ON && ctx.preview) try { free = sessionStorage.getItem(KEY) === '1'; } catch (e) { /* locked, then */ }
      had = ON ? count().open : 0;
    }
    function passed(it) {
      if (it.kind === 'note') return true;
      if (!it.check) return ctx.answered(it);
      var c = ctx.ck(it);
      return !!c && (c.status === 'correct' || !!c.locked || c.left === 0);
    }
    function tried(it) { var c = ctx.ck(it); return it.kind !== 'note' && !!c && !!(c.status || c.left === 0); }
    // The question to do now, or -1 when every lock is open
    function at() { var L = ctx.items(); for (var k = 0; k < L.length; k++) if (!passed(L[k])) return k; return -1; }
    function shut(k) { if (!ON || free || k < 0) return false; var now = at(); return now !== -1 && k > now && !tried(ctx.items()[k]); }
    function locked(it) { return ON && !!it && shut(ctx.items().indexOf(it)); }
    function of(it) { return locked(it) ? 1e6 : ctx.items().indexOf(it); }
    function count() { var n = 0, open = 0; ctx.items().forEach(function (it) { if (it.kind === 'note') return; n++; if (passed(it)) open++; }); return { all: n, open: open, left: n - open }; }
    function locks(n) { return n + (n === 1 ? ' lock' : ' locks'); }
    function need(k) { var it = ctx.items()[k]; return (it.check ? 'Get question ' + ctx.qNo(k) + ' right' : 'Answer question ' + ctx.qNo(k)) + ' to open it.'; }
    // A locked question: what opens it, and a way there. true = it was locked.
    function stop(it) {
      if (!locked(it)) return false;
      var k = at(), btns = [{ label: 'OK' }], n = ctx.items().indexOf(it), body = el('div', 'sck-es-stop'), pic = el('span', 'sck-es-lock');
      pic.innerHTML = tpl(false); body.appendChild(pic); body.appendChild(el('p', null, need(k)));
      if (k !== ctx.cur()) btns.push({ label: 'Go to question ' + ctx.qNo(k), cls: 'go', go: function () { ctx.go(k); } });
      ctx.modal(it.kind === 'note' ? 'The next part is locked' : 'Question ' + ctx.qNo(n) + ' is locked', body, btns);
      return true;
    }
    function makeChip() {
      if (!ON) return null;
      chip = el('button', 'sck-lvchip sck-es-chip'); chip.type = 'button'; chip.title = 'See all the locks';
      chip.addEventListener('click', ctx.list);
      return chip;
    }
    function paint() {
      if (!ON) return;
      var c = count(), next = ctx.items()[ctx.cur() + 1], no = !!next && locked(next);
      ctx.nexts().forEach(function (b) { b.classList.toggle('sck-es-shut', no); });
      if (!chip) return;
      chip.classList.toggle('all', !c.left);
      chip.innerHTML = tpl(!c.left);
      chip.appendChild(el('b', null, c.left ? c.open + ' of ' + c.all : 'All ' + c.all));
      chip.appendChild(document.createTextNode(c.left ? ' locks open' : ' locks open!'));
      chip.setAttribute('aria-label', c.open + ' of ' + locks(c.all) + ' open. See all the locks.');
    }
    // After a check or an answer: a lock that just opened
    function news() {
      if (!ON) return;
      var c = count(), more = c.open > had;
      had = c.open;
      paint();
      if (!more) return;
      if (chip) { chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); }
      if (c.left) { ctx.say(locks(c.left) + ' to go.'); return; }
      ctx.say('Every lock is open. You escaped!');
      if (!told) { told = true; setTimeout(function () { if (ctx.inside() && !document.querySelector('.sck-ts-modal')) won(); }, 900); }
    }
    function art() { var p = el('img', 'sck-es-won'); p.src = ART + 'escaped.png'; p.alt = 'You escaped! Mission complete!'; p.width = 560; p.height = 316; return p; }
    function won() {
      var body = el('div', 'sck-es-end');
      body.appendChild(art());
      body.appendChild(el('p', null, 'Every lock is open. Turn it in to finish.'));
      ctx.modal('You escaped!', body, [{ label: 'Look at my answers', cls: 'soft' }, { label: 'Turn it in', cls: 'go', focus: true, go: ctx.done }]);
    }
    // The line over the locked part when all questions are on one page
    function head() {
      var h = el('span', 'sck-tphead sck-es-head'), c = count(), k = at(), i = el('i', 'sck-es-lock');
      i.innerHTML = tpl(false); h.appendChild(i);
      h.appendChild(el('b', null, k === -1 ? 'Locked' : need(k).replace(' to open it.', ' to open the next one.')));
      h.appendChild(document.createTextNode(' ' + locks(c.left) + ' to go.'));
      return h;
    }
    // What the box over Submit says: { title, words, at } while locks are closed
    function turnIn() {
      if (!ON) return null;
      var c = count();
      return c.left ? { title: 'You haven\'t escaped yet!', words: c.left + ' of ' + locks(c.all) + (c.left === 1 ? ' is' : ' are') + ' still closed.', at: at() } : { title: 'You escaped! Ready to turn it in?', words: 'Every lock is open.', at: -1 };
    }
    function escaped() { return ON && !count().left; }
    function teach() {
      if (!ON || !ctx.preview) return null;
      var b = el('button', 'sck-ts-btn soft small sck-es-free'), words = function () { b.textContent = free ? 'Lock them again' : 'Open every lock'; };
      b.type = 'button'; b.title = 'Only you have this button'; words();
      b.addEventListener('click', function () { free = !free; try { sessionStorage.setItem(KEY, free ? '1' : ''); } catch (e) { /* this page only */ } words(); ctx.again(); });
      return b;
    }
    return { load: load, on: function () { return false; }, chain: function () { return ON; }, of: of, locked: locked, first: at, stop: stop, chip: makeChip, paint: paint, news: news, head: head,
      turnIn: turnIn, escaped: escaped, art: art, teach: teach };
  };
  window.SCK_LOCKS = function (ctx) {
    var L = window.SCK_LEVELS ? SCK_LEVELS(ctx) : null, E = window.SCK_ESCAPE(ctx), use = L || E, out = {};
    out.load = function (t, fixing, escape) { use = escape || !L ? E : L; E.load(t, fixing, escape); if (L) L.load(escape ? null : t, fixing); };
    ['on', 'of', 'locked', 'first', 'stop', 'chip', 'paint', 'news', 'head'].forEach(function (k) { out[k] = function (x) { return use[k](x); }; });
    ['chain', 'turnIn', 'escaped', 'art', 'teach'].forEach(function (k) { out[k] = function () { return use === E ? E[k]() : null; }; });
    return out;
  };
})();

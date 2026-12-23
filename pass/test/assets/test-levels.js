/* LEVELS WITH STARS ON CLASSWORK (2026-12-23), as in the Self-Check (self-check/levels.js): each section is a level. 1 star = every answer
   checked, 2 = none wrong, 3 = all right. A level opens once the one before it has a star (Settings, Levels open in order); the sheet refuses a
   Check in a locked level too (SelfCheckWins.gs). The teacher's preview and corrections have no locks. self-check-test.js makes one: SCK_LEVELS(ctx). */
(function () {
  'use strict';
  // ctx: { el, modal, items(), answered(it), ck(it), left(it), cur(), go(k), qNo(k), inside(), say(text), oneWay() -> no going back }
  window.SCK_LEVELS = function (ctx) {
    var el = ctx.el, W = window.SC_WINS || {}, LV = null, at = {}, had = [], chip = null, box = null;

    function load(t, fixing) {
      LV = !fixing && t && t.list && t.list.length > 1 ? t : null;
      at = {};
      if (LV) LV.list.forEach(function (L, n) { L.ids.forEach(function (id) { at[id] = n; }); });
      had = LV ? LV.list.map(function (L, n) { return stars(n).stars; }) : [];
    }
    function on() { return !!LV; }
    function of(it) { return LV && it && at[it.id] != null ? at[it.id] : -1; }
    function name(n) { return LV.list[n].boss ? 'Boss level' : 'Level ' + (n + 1); }
    // How a level is going: { stars, wrong: [places], part: [places] }
    function stars(n) {
      var L = LV.list[n], blank = 0, right = 0, r = { wrong: [], part: [] };
      ctx.items().forEach(function (it, k) {
        if (at[it.id] !== n || it.kind === 'note' || L.skip.indexOf(it.id) !== -1) return;
        var c = ctx.ck(it);
        if (!it.check) { if (!ctx.answered(it)) blank++; return; }
        if (!done(it, c)) blank++;
        else if (c.status === 'correct') right++;
        else r[c.status === 'partial' ? 'part' : 'wrong'].push(k);
      });
      r.stars = blank ? 0 : r.wrong.length ? 1 : r.part.length ? 2 : 3;
      r.right = right;
      return r;
    }
    function open(n) { return n <= 0 || !LV || !LV.lock || stars(n - 1).stars >= 1; }
    function locked(it) { return !open(of(it)); }
    function first() { var hit = -1; ctx.items().forEach(function (it, k) { if (hit === -1 && !locked(it) && stars(of(it)).stars === 0) hit = k; }); return hit; }
    // The first question of a level that keeps it from being done
    function todo(n) {
      var hit = -1;
      ctx.items().forEach(function (it, k) { if (hit !== -1 || at[it.id] !== n || it.kind === 'note' || LV.list[n].skip.indexOf(it.id) !== -1) return; var c = ctx.ck(it); if (!done(it, c)) hit = k; });
      return hit;
    }
    function done(it, c) { return it.check ? !!(c && (c.status || c.left === 0)) : ctx.answered(it); }
    function row(n, big) {
      var s = el('span', big ? 'lvbig' : 'lvstars'); s.setAttribute('aria-hidden', 'true');
      for (var k = 0; k < 3; k++) { var i = el('i', k < n ? 'on' : ''); i.innerHTML = W.STAR || ''; if (big) i.style.animationDelay = 0.15 + k * 0.18 + 's'; s.appendChild(i); }
      return s;
    }
    // A locked level: what opens it, and a way there. true = it was locked.
    function stop(it) {
      var n = of(it);
      if (!LV || open(n)) return false;
      var before = n - 1; while (before > 0 && !open(before)) before--;
      var k = todo(before), btns = [{ label: 'OK' }];
      if (k !== -1 && k !== ctx.cur()) btns.push({ label: 'Go to question ' + ctx.qNo(k), cls: 'go', go: function () { ctx.go(k); } });
      ctx.modal(name(n) + ' is locked', 'Check every answer in ' + name(n - 1) + ' to open it.' + (k !== -1 ? ' Question ' + ctx.qNo(k) + ' still needs ' + (ctx.items()[k].check ? 'a check' : 'an answer') + '.' : ''), btns);
      return true;
    }
    // The map: every level with its stars
    function map() {
      var body = el('div'), list = el('ol', 'lvrow'), here = of(ctx.items()[ctx.cur()]), m = null;
      LV.list.forEach(function (L, n) {
        var st = stars(n).stars, ok = open(n), li = el('li', 'lvstop' + (n === here ? ' here' : '') + (st ? ' cleared' : '') + (ok ? '' : ' locked') + (L.boss ? ' boss' : '') + (n && stars(n - 1).stars ? ' linked' : '')), b = el('button', 'lvdot');
        b.type = 'button';
        if (!ok) b.innerHTML = W.LOCK; else if (L.boss && (n === here || !st)) b.innerHTML = W.CROWN; else if (st && n !== here) b.innerHTML = W.CHECK; else b.textContent = String(n + 1);
        b.setAttribute('aria-label', name(n) + ', ' + L.name + ', ' + st + ' of 3 stars' + (ok ? '' : ', locked') + (n === here ? ', you are here' : ''));
        b.addEventListener('click', function () {
          var to = todo(n), firstQ = -1; ctx.items().forEach(function (it, k) { if (firstQ === -1 && at[it.id] === n) firstQ = k; });
          m.close();
          if (!stop(ctx.items()[firstQ])) ctx.go(to !== -1 ? to : firstQ);
        });
        li.appendChild(el('span', 'lvhere', 'YOU ARE HERE')); li.appendChild(b); li.appendChild(el('span', 'lvnum', L.boss ? 'BOSS LEVEL' : 'LEVEL ' + (n + 1)));
        li.appendChild(el('span', 'lvname', L.name)); li.appendChild(row(st));
        list.appendChild(li);
      });
      body.appendChild(list);
      body.appendChild(el('p', 'sck-lvhow', '1 star: every answer checked. 2 stars: none wrong. 3 stars: all right.'));
      m = ctx.modal('Levels', body, [{ label: 'Close', focus: true }], { wide: true });
    }
    function makeChip() {
      if (!LV) return null;
      chip = el('button', 'sck-lvchip'); chip.type = 'button'; chip.title = 'See all the levels and your stars';
      chip.addEventListener('click', map);
      return chip;
    }
    function paint() {
      if (!LV || !chip) return;
      var n = Math.max(0, of(ctx.items()[ctx.cur()])), st = stars(n).stars;
      chip.textContent = '';
      chip.appendChild(el('b', null, name(n)));
      chip.appendChild(el('span', 'sck-lvname', LV.list[n].name));
      chip.appendChild(row(st));
      chip.setAttribute('aria-label', name(n) + ', ' + LV.list[n].name + ', ' + st + ' of 3 stars. See all the levels.');
    }
    // After a check, or after moving on: a level just cleared, or just made perfect
    function news() {
      if (!LV) return;
      var now = LV.list.map(function (L, n) { return stars(n).stars; }), pop = -1;
      now.forEach(function (s, n) { if (pop < 0 && (!had[n] && s || had[n] < 3 && s === 3)) pop = n; });
      had = now;
      paint();
      if (pop !== -1) setTimeout(function () { if (ctx.inside() && !document.querySelector('.sck-ts-modal')) popup(pop); }, 900);
    }
    function popup(n) {
      var r = stars(n), last = n === LV.list.length - 1, body = el('div', 'sck-lvpop'), btns = [], Q = function (list) { return (list.length === 1 ? 'question ' : 'questions ') + list.map(ctx.qNo).join(', ').replace(/, (\d+)$/, ' and $1'); };
      if (!r.stars) return;
      var fix = r.wrong.concat(r.part).filter(function (k) { return ctx.left(ctx.items()[k]) !== 0 && !(ctx.oneWay() && k < ctx.cur()); }).sort(function (a, b) { return a - b; });
      body.appendChild(row(r.stars, true));
      body.appendChild(el('p', 'lvgot', 'You earned ' + r.stars + ' of 3 stars.'));
      body.appendChild(el('p', null, r.stars === 3 ? (r.right ? 'Every answer is right. Nice work!' : 'Every question here is answered.') : fix.length ? 'Fix ' + Q(fix) + ' for more stars.' : ctx.oneWay() ? 'Keep going.' : 'No checks are left on the ones you missed. Keep going.'));
      if (fix.length && r.stars < 3) btns.push({ label: 'Fix it for more stars', cls: 'soft', go: function () { ctx.go(fix[0]); } });
      var to = -1; if (!last) ctx.items().forEach(function (it, k) { if (to === -1 && at[it.id] === n + 1) to = k; });
      if (!last && of(ctx.items()[ctx.cur()]) <= n) btns.push({ label: 'Go to ' + (LV.list[n + 1].boss ? 'the Boss level' : 'Level ' + (n + 2)), cls: 'go', focus: true, go: function () { ctx.go(to); } });
      else btns.push({ label: 'Keep going', cls: 'go', focus: true });
      box = ctx.modal(name(n) + (r.stars === 3 ? ' complete!' : ' cleared!'), body, btns);
      ctx.say(name(n) + ' cleared. ' + r.stars + ' of 3 stars.');
    }
    // A heading in the question list
    function head(it) { var n = of(it), h = el('span', 'sck-tphead'); h.appendChild(el('b', null, name(n))); h.appendChild(document.createTextNode(' ' + LV.list[n].name + ' ')); h.appendChild(open(n) ? row(stars(n).stars) : el('i', 'sck-lvlock', 'Locked')); return h; }
    return { load: load, on: on, of: of, locked: locked, first: first, stop: stop, chip: makeChip, paint: paint, news: news, head: head };
  };
})();

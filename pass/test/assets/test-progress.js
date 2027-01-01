/* PROGRESS, STREAKS, BADGES AND THE MYSTERY PICTURE ON CLASSWORK (2026-12-23), as in the Self-Check (self-check/boost.js; its pictures, badges and
   fireworks come from wins-shared.js). One thin bar under the tools: the checks left (checkTool in self-check-test.js), the level, how many are answered and right, the grade so far, right answers in a
   row, and the mystery picture. The grade so far only counts answers the student checked, so it says nothing they haven't seen. The sheet keeps the row
   and the badges (SelfCheckWins.gs); in the preview this page does. self-check-test.js makes one: SCK_PROGRESS(ctx). */
(function () {
  'use strict';
  var WORDS = { ok: 'Right', part: 'Partly right', no: 'Not right yet', chg: 'Changed, not checked', ans: 'Answered', blank: 'Not answered', read: 'Reading' };

  // ctx: { el, modal, T() -> test, points() -> what it is worth, title(), items(), answered(it), ck(it), same(it), locked(it), cur(), fixing(), preview, levels, openList(), num(n), order(list, seed) }
  window.SCK_PROGRESS = function (ctx) {
    var el = ctx.el, W = window.SC_WINS || null, B = null, mine = null, shown = -1, toasts = [], toastOn = false, marks = null;

    function isNote(it) { return it.kind === 'note'; }
    function state(it) {
      if (isNote(it)) return 'read';
      var c = ctx.ck(it);
      if (c && c.status && (ctx.same(it) || c.locked)) return c.status === 'correct' ? 'ok' : c.status === 'partial' ? 'part' : 'no';
      return !ctx.answered(it) ? 'blank' : c && c.status ? 'chg' : 'ans';
    }
    // The bar and the colors: Show progress is on, or students can check answers (2026-12-23). The grade so far only with Show progress.
    function checks() { return ctx.T().label === 'Classwork' && ctx.items().some(function (it) { return it.check; }); }
    function on() { return !!ctx.T().progress || checks(); }
    function wins() { return W && ctx.T().wins || null; }
    function load() { marks = null; mine = ctx.T().wins ? { s: ctx.T().wins.s || 0, b: ctx.T().wins.b || 0, g: (ctx.T().wins.g || []).slice() } : null; shown = -1; B = null; }

    /* ---- the grade so far ---- */
    function soFar() {
      var all = 0, got = 0, inWay = 0, n = 0, can = 0, way = ctx.T().way;   // way: the Self-Check way (SelfCheckGrades.gs scGrWayPoints)
      ctx.items().forEach(function (it) {
        if (isNote(it) || it.ungraded || (ctx.T().noPts || []).indexOf(it.id) !== -1) return;
        var p = it.points == null ? 1 : Number(it.points) || 0, s = state(it), c = ctx.ck(it);
        all += p;
        if (it.check) can++;
        if (s === 'ok' || s === 'part' || s === 'no') { var cr = s === 'ok' ? 1 : s === 'part' ? (c.credit == null ? 0.5 : c.credit) : 0; n++; got += p * cr; if (way) inWay += p * (cr > 0 && cr < way.part ? way.part : cr); }
      });
      var v = ctx.video && ctx.video();   // the questions after a Video Check's video: the video's part counts too, and the points go as its grade does
      if (v && can && all) { var sh = Math.min(1, (got + v.got) / (all + v.all) / v.full); return { n: n || v.got ? 1 : 0, pts: Math.round(sh * ctx.points() / v.round) * v.round }; }
      var pts = all ? Math.round(got / all * ctx.points() * 10) / 10 : 0;
      if (way && all) pts = Math.max(pts, Math.round(Math.min(1, inWay / all / way.full) * ctx.points() * 2) / 2);
      return can && all ? { n: n, pts: pts } : null;
    }

    /* ---- the bar ---- */
    // check: the Check answer button and the checks left, or null
    function bar(check) {
      var chip = ctx.levels && ctx.levels.chip();
      B = null;
      if (!on() && !wins() && !chip) return null;
      B = { box: el('div', 'sck-tp') };
      if (check) B.box.appendChild(check);
      if (chip) B.box.appendChild(chip);
      if (on()) {
        B.count = el('button', 'sck-tpcount'); B.count.type = 'button'; B.count.title = 'See all the questions and jump to one';
        B.segs = el('span', 'sck-tpsegs'); B.segs.setAttribute('aria-hidden', 'true');
        B.words = el('span', 'sck-tpwords');
        B.count.appendChild(B.segs); B.count.appendChild(B.words);
        B.count.addEventListener('click', ctx.openList);
        B.box.appendChild(B.count);
        B.grade = el('span', 'sck-tpgrade'); B.grade.title = 'Only answers you checked count here. The rest count when you turn it in.';
        B.box.appendChild(B.grade);
      }
      if (wins()) {
        B.row = el('span', 'streak'); B.row.hidden = true; B.box.appendChild(B.row);
        B.mini = el('button', 'mysmini'); B.mini.type = 'button'; B.mini.title = 'Your mystery picture and badges';
        B.mini.addEventListener('click', winsBox);
        B.box.appendChild(B.mini);
        B.sq = null; shown = -1;
      }
      paint();
      return B.box;
    }
    function paint() {
      if (ctx.levels) ctx.levels.paint();
      if (!B) return;
      var items = ctx.items(), n = { ok: 0, part: 0, no: 0, chg: 0, ans: 0, blank: 0, read: 0 };
      if (B.count) {
        B.segs.textContent = '';
        items.forEach(function (it, k) { var s = state(it); n[s]++; if (s !== 'read') B.segs.appendChild(el('i', 'st-' + s + (k === ctx.cur() ? ' here' : ''))); });
        var all = items.length - n.read, done = all - n.blank, t = done + ' of ' + all + ' answered' + (n.ok ? ', ' + n.ok + ' right' : '');
        B.words.textContent = t;
        B.count.setAttribute('aria-label', t + (n.part ? ', ' + n.part + ' partly right' : '') + (n.no ? ', ' + n.no + ' not right yet' : '') + '. See all the questions.');
        var g = ctx.fixing() || !ctx.T().progress ? null : soFar();
        B.grade.textContent = '';
        B.grade.hidden = !g;
        if (g) { B.grade.appendChild(document.createTextNode('Grade so far: ')); B.grade.appendChild(el('b', null, g.n ? ctx.num(g.pts) + ' / ' + ctx.num(ctx.points()) : 'none yet')); }
      }
      if (B.row && mine) {
        B.row.hidden = mine.s < 2;
        B.row.innerHTML = W.FLAME; B.row.appendChild(el('span', null, mine.s + ' in a row!'));
      }
      if (B.mini) paintPic();
    }

    /* ---- the mystery picture: about one square per question that can be checked ---- */
    function size() { var n = ctx.items().filter(function (it) { return it.check; }).length, sq = Math.max(4, Math.min(36, n)), cols = Math.ceil(Math.sqrt(sq * 4 / 3)), rows = Math.ceil(sq / cols); return { n: n, cols: cols, rows: rows, total: cols * rows }; }
    function open(z) { var ok = ctx.items().filter(function (it) { return it.check && (marks ? (marks[it.id] || {}).status === 'correct' : state(it) === 'ok'); }).length; return z.n && ok >= z.n ? z.total : Math.floor(ok * z.total / Math.max(1, z.n)); }
    function picture(mini) {
      var z = size(), box = el('span', 'mysbox' + (mini ? ' mini' : '')), pic = wins().pic, sq = [];
      if (pic) { var im = el('img'); im.alt = mini ? '' : 'Mystery picture'; im.draggable = false; im.src = pic; box.appendChild(im); }
      else { var h = 0, t = String(ctx.title()); for (var k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) >>> 0; var art = el('span', 'mysart'); art.innerHTML = W.pics[h % W.pics.length]; box.appendChild(art); }
      var cover = el('span', 'myscover');
      cover.style.gridTemplateColumns = 'repeat(' + z.cols + ', 1fr)'; cover.style.gridTemplateRows = 'repeat(' + z.rows + ', 1fr)';
      for (var j = 0; j < z.total; j++) { var c = el('i', null, mini ? '' : '?'); cover.appendChild(c); sq.push(c); }
      box.appendChild(cover);
      var order = ctx.order(sq, 'mystery');
      return { box: box, z: z, show: function (n) { order.forEach(function (c, i) { c.className = i < n ? 'open' : ''; }); } };
    }
    function hasPic() { return !!wins() && wins().pic !== 'none' && !ctx.fixing(); }
    function paintPic() {
      var medal = (mine.g.length || 0) + ' of ' + W.badges.length + ' badges';
      if (!hasPic()) { if (!B.mini.textContent || B.medal !== medal) { B.medal = medal; B.mini.textContent = medal; } return; }
      if (!B.sq) { B.sq = picture(true); B.mini.textContent = ''; B.mini.appendChild(B.sq.box); B.mini.appendChild(el('span')); shown = -1; }
      var n = open(B.sq.z), grew = shown >= 0 && n > shown;
      B.sq.show(n);
      B.mini.lastChild.textContent = n + '/' + B.sq.z.total;
      B.mini.setAttribute('aria-label', 'Mystery picture: ' + n + ' of ' + B.sq.z.total + ' squares open. See it and your badges.');
      if (grew) bump(B.mini);
      shown = n;
    }
    function bump(x) { x.classList.remove('bump'); void x.offsetWidth; x.classList.add('bump'); }

    // The picture and the badges, big: the box from the bar, and the done screen (only what is earned there)
    function panel(small) {
      var body = el('div', 'sck-winsbody' + (small ? ' small' : ''));
      // on the done screen only when the page knows the results (scores may be hidden, and the questions may not be sent)
      if (hasPic() && (!small || marks || ctx.items().some(function (it) { return it.check && (ctx.ck(it) || {}).status; }))) {
        var p = picture(false), n = open(p.z), m = el('div', 'mys' + (n >= p.z.total ? ' done' : ''));
        m.appendChild(p.box); p.show(n);
        var c = el('div', 'myscount'); c.appendChild(el('b', null, n + ' of ' + p.z.total + ' squares'));
        c.appendChild(el('span', null, small ? '' : n >= p.z.total ? 'You uncovered it all!' : 'Right answers open more'));
        m.appendChild(c); body.appendChild(m);
      }
      var g = el('div', 'badges');
      W.badges.forEach(function (b) {
        var has = mine.g.indexOf(b.k) !== -1;
        if (small && !has) return;
        var card = el('div', 'sck-badge' + (has ? '' : ' off')), md = el('div', 'medal'), tx = el('div');
        md.style.background = b.color; md.innerHTML = b.icon;
        tx.appendChild(el('b', null, b.name));
        tx.appendChild(el('span', null, how(b) + (b.k === 'hot' && !has ? ' (best: ' + mine.b + ')' : '')));
        card.setAttribute('aria-label', b.name + (has ? ', earned' : ', not yet'));
        card.appendChild(md); card.appendChild(tx); g.appendChild(card);
      });
      if (g.childNodes.length) body.appendChild(g);
      return body.childNodes.length ? body : null;
    }
    // his badges' words, without colors: this page says right and not right
    function how(b) { return b.how.replace(/^Green on/, 'Right on').replace(/a yellow or red answer/, 'an answer that was not right').replace(/green answers/, 'right answers'); }
    function winsBox() { var p = panel(false); if (p) ctx.modal('Your wins', p, [{ label: 'Close', focus: true }], { wide: true }); }

    /* ---- after a check ---- */
    // r: the sheet's wins { s, b, g }, or null. New badges are the ones this page doesn't have yet, so a lost reply loses none. was: the result before this one ('' = first check). row: the Check row.
    function checked(it, r, was, now, row) {
      if (wins()) {
        if (ctx.preview) r = count(was, now);
        if (r) {
          var up = r.s > mine.s, got = r.g.filter(function (k) { return mine.g.indexOf(k) === -1; });
          mine = { s: r.s, b: r.b, g: r.g.slice() };
          if (up && row) { pop(row, '+1' + (r.s >= 3 ? '  ·  ' + r.s + ' in a row!' : '')); }
          paint();
          if (up && B && B.row && r.s >= 2) bump(B.row);
          got.forEach(function (k) { W.badges.forEach(function (b) { if (b.k === k) toast(b); }); });
          return;
        }
      }
      paint();
    }
    // The preview keeps nothing, so the page counts the way the sheet does (scWnChecked)
    function count(was, now) {
      var r = { s: now === 'correct' ? mine.s + 1 : 0, b: mine.b, g: mine.g.slice() }, earn = function (k) { if (r.g.indexOf(k) === -1) r.g.push(k); };
      r.b = Math.max(r.b, r.s);
      if (now === 'correct') { earn(was ? 'comeback' : 'first'); if (r.s >= W.HOT) earn('hot'); }
      if (ctx.items().every(function (it) { var c = ctx.ck(it); return !it.check || c && c.status; })) earn('finisher');
      return r;
    }
    function pop(row, text) {
      Array.prototype.forEach.call(row.querySelectorAll('.winpop, .confetti'), function (x) { x.remove(); });
      var p = el('span', 'winpop', text), cols = ['#cc0000', '#f1c232', '#3c78d8', '#38761d', '#ff9900', '#a64d79'];
      p.setAttribute('aria-hidden', 'true');
      row.appendChild(p); setTimeout(function () { p.remove(); }, 1600);
      for (var k = 0; k < 12; k++) (function (k) {
        var c = el('i', 'confetti'), a = k / 12 * Math.PI * 2, d = 50 + k % 3 * 22;
        c.style.background = cols[k % cols.length];
        c.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px'); c.style.setProperty('--dy', Math.round(Math.sin(a) * d - 30) + 'px'); c.style.setProperty('--rot', k * 47 % 360 + 'deg');
        row.appendChild(c); setTimeout(function () { c.remove(); }, 1200);
      })(k);
    }
    function toast(b) {
      toasts.push(b);
      if (toastOn) return;
      (function next() {
        var x = toasts.shift();
        toastOn = !!x;
        if (!x) return;
        var t = el('div', 'wintoast'), m = el('div', 'medal'), tx = el('div');
        t.setAttribute('role', 'status');
        m.style.background = x.color; m.innerHTML = x.icon;
        tx.appendChild(el('b', null, 'New badge: ' + x.name + '!')); tx.appendChild(el('span', null, how(x) + '.'));
        t.appendChild(m); t.appendChild(tx); document.body.appendChild(t);
        setTimeout(function () { t.remove(); next(); }, 3600);
      })();
    }

    /* ---- the question list and the done screen ---- */
    // One tile of the question list in the color of its result
    // and, when it can be checked, whether it was and how many checks are left. view: only looking at finished work
    function tile(it, t, view) {
      if (!on() || isNote(it)) return;
      var s = state(it), w = t.querySelector('.sck-ts-tstate'), used = tries(it, view);
      t.classList.add('tp', 'st-' + s);
      if (w && (s !== 'ok' || view)) w.textContent = WORDS[s];
      if (used) t.appendChild(ctx.el('span', 'sck-tpleft', used));
      t.setAttribute('aria-label', (t.getAttribute('aria-label') || '').replace(/, (not )?answered/, ', ' + WORDS[s].toLowerCase()) + (used ? ', ' + used.toLowerCase() : ''));
    }
    function tries(it, view) {
      var c = ctx.ck(it), n = ctx.left(it), did = !!(c && c.status);
      if (!it.check || view || (c && c.locked)) return '';
      return n < 0 ? (did ? 'Checked' : 'Not checked') : did ? 'Checked, ' + n + ' left' : n ? n + (n === 1 ? ' check left' : ' checks left') : 'No checks left';
    }
    // The counts over the list: how many are right, partly right, not right yet
    function counts(box) {
      if (!on()) return;
      var n = {};
      ctx.items().forEach(function (it) { var s = state(it); n[s] = (n[s] || 0) + 1; });
      [['ok', 'right'], ['part', 'partly right'], ['no', 'not right yet']].forEach(function (x) { if (n[x[0]]) box.appendChild(el('span', 'sck-tpn st-' + x[0], n[x[0]] + ' ' + x[1])); });
    }
    // Section names (or levels) between the tiles
    function heads(grid) {
      var lv = ctx.levels && ctx.levels.on(), now = null, L = grid.querySelectorAll('.sck-ts-tile');
      if (!on() && !lv) return;
      ctx.items().forEach(function (it, k) {
        var key = lv ? ctx.levels.of(it) : it.section || now;
        if (key == null || key === now || !L[k]) return;
        now = key;
        var h = lv ? ctx.levels.head(it) : el('span', 'sck-tphead', String(key).replace(/<[^>]*>/g, ' ').replace(/\*\*|__|~~|\[\/?[a-z]+\]/gi, ''));
        grid.insertBefore(h, L[k]);
      });
    }
    // The done screen: what was earned, and fireworks for a perfect score just turned in. rv = the score the student may see.
    // after = a promise: the fireworks wait for the teacher's screen to be closed (test-screens.js).
    function done(box, rv, fresh, after) {
      if (!wins() || !mine) return;
      marks = rv && rv.items || null;
      var p = panel(true);
      if (p) box.appendChild(p);
      if (fresh && rv && !rv.waiting && rv.outOf > 0 && rv.score >= rv.outOf) Promise.resolve(after).then(function () { setTimeout(function () { if (document.contains(box)) W.celebrate(ctx.num(rv.score), ctx.num(rv.outOf)); }, 400); });
    }
    return { load: load, bar: bar, paint: paint, checked: checked, tile: tile, counts: counts, heads: heads, done: done, calm: function () { if (W) W.calm(); }, state: state };
  };
})();

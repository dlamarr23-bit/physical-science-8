/* OTHER ANSWER KINDS in the question editor (2026-12-23): star games, photos, exact answers, element lists and element words, and what goes with
   any question: a countdown timer, more hints after the first, a hint for each box, and rubric rows. question-editor.js makes one of these
   (window.QE_EXTRAS(X)) and asks it for its part of an open card. Everything is a click or a box to type in; each goes to its own column:
     Question button link    the game of a star game (blank = Atom Challenge), or timer:120 for a timer; Question button text = the timer's name
     Hint 2, Hint 3          the hints after Hint
     Box hints               a line for each box; "(none)" holds the place of a box with none
     Rubric rows             a line for each key point, "(none)" for one with none
     Click areas             click the picture: a line for each area, its corners in percents of the picture (Choice N = "Area N")
   What students see: question-extras.js. The server: apps-script/SelfCheckStars.gs, SelfCheckExtras.gs. */
(function () {
  'use strict';
  var LIB = 'https://sim-library-87y.pages.dev/';
  var GAMES = [['atom-challenge', 'Atom Challenge', 'build atoms and ions'], ['equation-balancer', 'Equation Balancer', 'balance chemical equations'], ['matter-drop', 'Matter Drop', 'sort falling matter, with a class leaderboard']];
  var LINK = 'Question button link', LABEL = 'Question button text', RUB = 'Rubric rows', BOX = 'Box hints';
  var KEYS1 = 'Idea 1 key words', AREAS = 'Click areas', MAX_AREAS = 12, MAX_CORNERS = 60;
  var CLOCK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M15 1H9v2h6zm-4 13h2V8h-2zm8-6.6 1.4-1.4L19 4.6 17.6 6A9 9 0 1 0 19 7.4zM12 20a7 7 0 1 1 0-14 7 7 0 0 1 0 14z"/></svg>';

  function lines(v) { v = String(v == null ? '' : v); return v ? v.split(/\r?\n/).map(function (x) { x = x.trim(); return x === '-' || x === '(none)' ? '' : x; }) : []; }
  function unlines(list) { list = list.map(function (x) { return String(x || '').replace(/\s*\n\s*/g, ' ').trim(); }); while (list.length && !list[list.length - 1]) list.pop(); return list.map(function (x) { return x || '(none)'; }).join('\n'); }
  // The Click areas cell as a list of corners ([] for a line that can't be read)
  function readAreas(v) {
    return String(v == null ? '' : v).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(String).map(function (l) {
      var p = l.split(/\s+/).map(function (c) { var m = /^(\d{1,3}(?:\.\d+)?),(\d{1,3}(?:\.\d+)?)$/.exec(c); return m && +m[1] <= 100 && +m[2] <= 100 ? [+m[1], +m[2]] : null; });
      return p.length >= 3 && p.indexOf(null) === -1 ? p : [];
    });
  }
  function secsOf(link) { var m = /^timer\s*:\s*(\d+)$/i.exec(String(link || '').trim()); return m ? Math.min(86400, +m[1]) : 0; }
  function gameOf(link) {
    link = String(link || '').trim();
    if (!link) return GAMES[0][0];
    var m = /^https:\/\/(?:sim-library-87y\.pages\.dev|physical-science-8\.pages\.dev\/sims)\/([a-z0-9-]+)\/?$/i.exec(link), hit = m && GAMES.filter(function (g) { return g[0] === m[1].toLowerCase(); })[0];
    return hit ? hit[0] : 'own';
  }
  function gameOk(link) { return !link || /^https:\/\/([a-z0-9-]+\.)+pages\.dev(:\d+)?([\/?#][^\s"'<>\\]*)?$/i.test(String(link).trim()); }

  // X: { esc, get(r, col), put(r, col, v, wait), sub(title, say), plus(act, words, more), xBtn(act, i, say), keysHtml(f, ph), gaps(r), work(), hand(r), pan() (what is open on the card), row() }
  window.QE_EXTRAS = function (X) {
    var esc = X.esc, get = X.get, put = X.put, draft = {}, more = {};   // more: empty answer lines waiting to be typed in, by question
    function inp(f, v, ph, say, cls) { return '<input class="qe-in box ' + (cls || '') + '" type="text" value="' + esc(v) + '" data-f="' + f + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(say || ph || '') + '">'; }
    function exacts(r) { var out = []; for (var i = 1; i <= 20; i++) String(get(r, 'Idea ' + i + ' key words')).split(/\r?\n|;/).forEach(function (x) { if (x.trim()) out.push(x.trim()); }); return out; }
    function saveExacts(r, list) { put(r, KEYS1, list.map(function (x) { return x.trim(); }).filter(String).join('\n'), 300); for (var i = 2; i <= 20; i++) if (get(r, 'Idea ' + i + ' key words')) put(r, 'Idea ' + i + ' key words', '', 300); }
    function shownExacts(r) { var a = exacts(r), n = Math.max(1, more[r.id] || 0); while (a.length < n) a.push(''); return a; }
    function fewest(r) { var n = parseInt(get(r, KEYS1), 10); return n >= 1 && n <= 20 ? n : 5; }

    /* the answers of an open card, or '' for a kind that isn't one of these */
    function ans(r, k) {
      if (k === 'stars') {
        var link = get(r, LINK).trim(), now = X.pan().own ? 'own' : gameOf(link), h = '';
        if (!X.work()) h += '<p class="qe-tip bad">Star games only work in Classwork. On an assessment, students can\'t play this and it counts 0 points.</p>';
        h += X.sub('Which game', 'its stars are the points: 5 stars on every level = every point') + '<div class="qe-lns">' + GAMES.concat([['own', 'Another game', 'a star game from your sim library']]).map(function (g) {
          return '<button type="button" class="qe-xgame' + (g[0] === now ? ' on' : '') + '" data-qe="xgame" data-v="' + g[0] + '" aria-pressed="' + (g[0] === now) + '"><b>' + g[1] + '</b><span>' + g[2] + '</span></button>';
        }).join('') + '</div>';
        if (now === 'own') h += '<label class="qe-xlab">The game\'s link' + inp('x:link', link, 'https://sim-library-87y.pages.dev/...', 'The game\'s link') + '</label>' + (gameOk(link) ? '' : '<p class="qe-tip bad">Only a game from your sim library works (a link with pages.dev in it).</p>');
        return h + '<p class="qe-tip">The game sends each level\'s best stars here by itself. Only the best counts, and students can play again any time before it closes. <a href="' + esc(now === 'own' ? link || LIB : LIB + now + '/') + '" target="_blank" rel="noopener">Try the game</a></p>';
      }
      if (k === 'areas') {
        var src = X.pic(r), ar = readAreas(get(r, AREAS)), ch = X.choices(r), dr = draft[r.id] || [];
        if (!src) return '<button type="button" class="qe-drop" data-qe="pic"><span>Add the picture students click</span><small>Click, or drag a picture here</small></button>';
        var at = function (p) { return p.map(function (c) { return c.join(','); }).join(' '); }, first = function (p) { return p.slice().sort(function (a, b) { return a[0] + a[1] - b[0] - b[1]; })[0]; };
        var pic = '<div class="qe-xar"><img src="' + esc(src) + '" alt="Picture students click" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' +
          ar.map(function (p, i) { return p.length ? '<polygon class="qk-area' + (ch[i] && ch[i].right ? ' right' : '') + '" points="' + at(p) + '"/>' : ''; }).join('') + (dr.length ? '<polyline class="qk-area draft" points="' + at(dr) + '"/>' : '') + '</svg>' +
          ar.map(function (p, i) { return p.length ? '<span class="qk-anum' + (ch[i] && ch[i].right ? ' right' : '') + '" style="left:' + first(p)[0] + '%;top:' + first(p)[1] + '%">' + (i + 1) + '</span>' : ''; }).join('') +
          dr.map(function (c, i) { return '<i class="' + (i ? '' : 'one') + '" style="left:' + c[0] + '%;top:' + c[1] + '%"></i>'; }).join('') + '</div>';
        return '<p class="qe-tip">Drag a box over an area. For another shape, click its corners one by one, then click the first corner again.</p><div class="qe-lab"><div>' + pic +
          '<div class="qe-row">' + (dr.length ? '<button type="button" class="b sm main" data-qe="xarend"' + (dr.length < 3 ? ' disabled' : '') + '>Finish this area</button><button type="button" class="b sm" data-qe="xarno">Start it over</button>' : '<button type="button" class="b sm" data-qe="pic">Replace the picture</button>') + '</div></div><div class="qe-labr">' +
          X.sub('Areas', 'click ✓ on every right one') + (ar.length ? '<div class="qe-lns">' + ar.map(function (_, i) { var on = !!(ch[i] && ch[i].right); return '<div class="qe-ln' + (on ? ' right' : '') + '"><div class="qe-lb"><span class="qe-fix">Area ' + (i + 1) + '</span></div>' + X.ok(on, 'xarok', i, 'Area ' + (i + 1) + ' is a right one') + X.xBtn('xardel', i, 'Take out area ' + (i + 1)) + '</div>'; }).join('') + '</div>' : '<p class="qe-tip">No areas yet.</p>') + '</div></div>';
      }
      if (k === 'upload') return '<div class="qe-soft tall">Students add a photo or a screenshot here<br><small>They can drag it in, paste it, or choose a file.</small></div><p class="qe-tip">You give the points when you look at the pictures (Results, then Questions).</p>';
      if (k === 'exact') {
        var a = shownExacts(r);
        return X.sub('Right answers', 'any one of these is right, typed exactly') + '<div class="qe-lns">' + a.map(function (t, i) { return '<div class="qe-ln right"><div class="qe-lb">' + inp('x:ex:' + i, t, 'Like CO2', 'Right answer ' + (i + 1)) + '</div>' + (a.length > 1 ? X.xBtn('xexdel', i, 'Take out this answer') : '') + '</div>'; }).join('') + '</div>' +
          X.plus('xexadd', 'Add another right answer') + '<p class="qe-tip">Capitals and spaces have to match. CO2 also counts CO₂. A student who only misses the capitals is told to check them.</p>';
      }
      if (k === 'elements') return X.sub('The elements', 'students have to name every one') + X.keysHtml(KEYS1, '+ element name, then Enter') + '<p class="qe-tip">Use names, like carbon and oxygen. Students can type them in any order. Naming only some earns part of the points.</p>';
      if (k === 'elementword') return X.sub('Element word') + '<p class="qe-tip">Students type a word, then spell it with element symbols, like bacon and BaCoN. Any word that works is right.</p><label class="qe-inl">The word needs at least <input class="qe-in box num" type="number" min="1" max="20" value="' + fewest(r) + '" data-f="x:min"> letters</label>';
      return '';
    }
    /* ---------- click the picture: drawing the areas ---------- */
    // Choice N and Right choice go along, so the server reads it as a multiple select question. A new area goes last: saved answers are numbers.
    function saveAreas(r, list, right) {
      put(r, AREAS, list.map(function (p) { return p.map(function (c) { return c.map(function (x) { return Math.round(Math.max(0, Math.min(100, x)) * 100) / 100; }).join(','); }).join(' '); }).join('\n'), 200);
      X.saveChoices(r, list.map(function (_, i) { return { t: 'Area ' + (i + 1), pic: '', fb: '', right: !!right[i] }; }));
    }
    function areaIn(r, p, change, toast) {
      var list = readAreas(get(r, AREAS)), right = X.choices(r).map(function (c) { return c.right; });
      delete draft[r.id];
      if (list.length >= MAX_AREAS) { toast('A picture can have ' + MAX_AREAS + ' areas.'); change(function () {}); return; }
      change(function () { saveAreas(r, list.concat([p]), right); });
    }
    // A drag is a box; a click is a corner
    function point(e, r, change, toast) {
      var w = e.target.closest && e.target.closest('.qe-xar'); if (!w || e.button) return;
      var b = w.querySelector('img').getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, ghost = null; if (!b.width || !b.height) return;
      e.preventDefault();
      var pc = function (x, y) { return [Math.max(0, Math.min(100, (x - b.left) / b.width * 100)), Math.max(0, Math.min(100, (y - b.top) / b.height * 100))]; };
      var mv = function (ev) {
        if (!ghost && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
        if (!ghost) { ghost = document.createElement('div'); ghost.className = 'qe-xghost'; w.appendChild(ghost); }
        var p = pc(x0, y0), q = pc(ev.clientX, ev.clientY);
        ghost.style.cssText = 'left:' + Math.min(p[0], q[0]) + '%;top:' + Math.min(p[1], q[1]) + '%;width:' + Math.abs(p[0] - q[0]) + '%;height:' + Math.abs(p[1] - q[1]) + '%';
      };
      var up = function (ev) {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (ghost) ghost.remove();
        if (ev.type === 'pointercancel') return;
        var p = pc(x0, y0), q = pc(ev.clientX, ev.clientY), d = draft[r.id] || [];
        if (ghost) {
          if (Math.abs(p[0] - q[0]) * b.width < 800 || Math.abs(p[1] - q[1]) * b.height < 800) { toast('That box is too small to click. Drag a bigger one.'); return; }
          areaIn(r, [[p[0], p[1]], [q[0], p[1]], [q[0], q[1]], [p[0], q[1]]], change, toast);
        } else if (d.length >= 3 && Math.hypot((d[0][0] - p[0]) * b.width, (d[0][1] - p[1]) * b.height) < 1200) areaIn(r, d, change, toast);
        else if (d.length >= MAX_CORNERS) toast('An area can have ' + MAX_CORNERS + ' corners. Click Finish this area.');
        else { draft[r.id] = d.concat([p.map(function (x) { return Math.round(x * 100) / 100; })]); change(function () {}); }
      };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    }
    /* a closed card (key: with the right answer) and Student view, or null */
    function look(r, k, key, mine) {
      if (k === 'stars') { var g = gameOf(get(r, LINK)), hit = GAMES.filter(function (x) { return x[0] === g; })[0]; return '<div class="qe-soft tall">★ ' + esc(hit ? hit[1] : 'Star game') + '<br><small>' + (key ? 'Students play the game right here' : 'Open Preview to play it') + '</small></div>'; }
      if (k === 'upload') return '<div class="qe-soft tall">Students add a photo or a screenshot here</div>';
      if (k !== 'exact' && k !== 'elements' && k !== 'elementword') return null;
      if (!key) return k === 'elementword' ? '<div class="qe-two"><label>Your word<input class="qe-line" type="text" aria-label="Your word"></label><label>In element symbols<input class="qe-line" type="text" aria-label="In element symbols"></label></div>' :
        '<input class="qe-line" type="text" value="' + esc(mine) + '" data-tryt="1" aria-label="Your answer">';
      var w = k === 'exact' ? exacts(r).join('  or  ') : k === 'elements' ? get(r, KEYS1).replace(/\s*[,;\n]\s*/g, ', ') : 'Any word of ' + fewest(r) + ' or more letters, spelled with element symbols';
      return '<div class="qe-line' + (w ? ' right' : '') + '">' + (w ? '<span class="qe-okm">✓</span>' + esc(w) : 'No right answer yet') + '</div>';
    }
    // The lines under a closed card
    function foot(r, k) {
      var h = '', s = k === 'stars' ? 0 : secsOf(get(r, LINK)), n = [get(r, 'Hint 2'), get(r, 'Hint 3')].filter(function (x) { return x.trim(); }), row = function (name, words) { return '<div class="qe-fbl hi"><b>' + name + '</b><span>' + esc(words) + '</span></div>'; };
      if (s) h += row('Timer', (get(r, LABEL).trim() || 'A countdown') + ', ' + clock(s));
      if (n.length && X.work()) h += row(n.length === 1 ? '1 more hint' : n.length + ' more hints', n.join('  /  '));
      if (/^(drop|drop2|mixed)$/.test(k) && lines(get(r, BOX)).some(String)) h += row('Box hints', lines(get(r, BOX)).map(function (t, i) { return t ? (i + 1) + '. ' + t : ''; }).filter(String).join('  '));
      if (k === 'written' && lines(get(r, RUB)).some(String)) h += row('Rubric rows', lines(get(r, RUB)).filter(String).join(', '));
      return h;
    }
    function clock(s) { var m = Math.floor(s / 60), x = s % 60; return m + ':' + (x < 10 ? '0' : '') + x; }

    /* ---------- the timer ---------- */
    function timer(r, k) {
      if (k === 'stars') return '';
      var s = secsOf(get(r, LINK));
      return '<div class="qe-sub line">Timer<span>a countdown over the answers, with Start, Pause and Reset. It never closes the question.</span><button type="button" class="qe-x" data-qe="xtoff" title="Take the timer off" aria-label="Take the timer off">×</button></div><div class="qe-row qe-xtime">' +
        '<label class="qe-inl"><input class="qe-in box num" type="number" min="0" max="1440" value="' + Math.floor(s / 60) + '" data-f="x:tm" aria-label="Minutes"> minutes</label><label class="qe-inl"><input class="qe-in box num" type="number" min="0" max="59" value="' + s % 60 + '" data-f="x:ts" aria-label="Seconds"> seconds</label>' +
        '<label class="qe-inl grow">Its name' + inp('x:tn', get(r, LABEL), 'Like: Rub the magnet for 30 seconds', 'The timer\'s name') + '</label></div>';
    }
    /* ---------- hints one at a time ---------- */
    function steps(r) {
      var h = '', two = X.pan().h2 || get(r, 'Hint 2').trim() || get(r, 'Hint 3').trim(), three = X.pan().h3 || get(r, 'Hint 3').trim();
      var box = function (n) { return '<div class="qe-xhint"><b>Then hint ' + n + '</b><textarea class="qe-in box" rows="1" data-f="Hint ' + n + '" placeholder="A little more help, or a video link" aria-label="Hint ' + n + '">' + esc(get(r, 'Hint ' + n)) + '</textarea>' + X.xBtn('xhdel', n, 'Take out hint ' + n) + '</div>'; };
      if (two) h += box(2);
      if (three) h += box(3);
      return h + (three ? '' : X.plus('xhadd', two ? 'Add a third hint' : 'Add a second hint', ' data-v="' + (two ? 3 : 2) + '"')) + (two ? '<p class="qe-tip">Students open these one at a time.</p>' : '');
    }
    /* ---------- a hint for each box ---------- */
    function boxes(r, k) {
      if (!/^(drop|drop2|mixed)$/.test(k)) return '';
      var list = lines(get(r, BOX)), n = X.gaps(r), h = '';
      if (!n) return '';
      if (!X.pan().bh && !list.some(String)) return X.plus('xbh', 'A hint for each box');
      for (var i = 0; i < n; i++) h += '<div class="qe-ln"><span class="qe-num">' + (i + 1) + '</span><div class="qe-lb">' + inp('x:bh:' + i, list[i] || '', 'What to say when box ' + (i + 1) + ' is wrong', 'Hint for box ' + (i + 1)) + '</div></div>';
      return X.sub('A hint for each box', 'students see it only for a box they got wrong') + '<div class="qe-lns">' + h + '</div>';
    }
    /* ---------- rubric rows ---------- */
    function rubOn(r) { return !!X.pan().rub || lines(get(r, RUB)).some(String); }
    function rubTop(r) {
      var on = rubOn(r), h = '<label class="qe-chk"><input type="checkbox" data-xrub' + (on ? ' checked' : '') + '> <b>Rubric rows</b></label><span class="qe-tip">' + (X.hand(r) ? 'Students see what you look for, like Claim, Evidence and Reasoning.' : 'Give each key point a name, like Claim. Students see how they did on each row.') + '</span>';
      h = '<div class="qe-row">' + h + '</div>';
      if (!on || !X.hand(r)) return h;
      var list = lines(get(r, RUB)), n = Math.max(3, list.length + (list.length < 10 ? 1 : 0));
      for (var i = 0; i < n; i++) h += '<div class="qe-xrub">' + inp('x:rub:' + i, list[i] || '', ['Claim', 'Evidence', 'Reasoning'][i] || 'Another row', 'Rubric row ' + (i + 1)) + '</div>';
      return h;
    }
    // Beside key point i (from 1)
    function rubIn(r, i) { return rubOn(r) ? inp('x:rub:' + (i - 1), lines(get(r, RUB))[i - 1] || '', ['Claim', 'Evidence', 'Reasoning'][i - 1] || 'Row name', 'Rubric row for point ' + i, 'qe-xrow') : ''; }
    // A key point was taken out (i, from 1), or a ___ was: the lines after it move up
    function lineOut(r, col, i) { var l = lines(get(r, col)); if (l.length > i) { l.splice(i, 1); put(r, col, unlines(l), 200); } }
    function gapsMoved(r, was, now, start, end) {
      var l = lines(get(r, BOX)); if (!l.some(String)) return;
      l = l.slice(0, was); while (l.length < was) l.push('');
      var mid = []; while (mid.length < now - start - end) mid.push('');
      put(r, BOX, unlines(l.slice(0, start).concat(mid, l.slice(was - end))), 200);
    }

    /* ---------- typing and clicking ---------- */
    function setLine(r, col, i, v) { var l = lines(get(r, col)); while (l.length <= i) l.push(''); l[i] = v; put(r, col, unlines(l), 300); }
    function write(r, f, v) {
      if (f === 'Hint 2' || f === 'Hint 3') { put(r, f, v); return true; }
      var p = f.split(':'); if (p[0] !== 'x') return false;
      if (p[1] === 'link') put(r, LINK, v.trim(), 300);
      else if (p[1] === 'ex') { var a = shownExacts(r); a[+p[2]] = v; more[r.id] = a.length; saveExacts(r, a); }
      else if (p[1] === 'min') { var n = Math.round(Number(v)); put(r, KEYS1, n >= 1 && n <= 20 ? String(n) : '', 300); }
      else if (p[1] === 'bh') setLine(r, BOX, +p[2], v);
      else if (p[1] === 'rub') setLine(r, RUB, +p[2], v);
      else if (p[1] === 'tn') put(r, LABEL, v, 300);
      else if (p[1] === 'tm' || p[1] === 'ts') {
        var s = secsOf(get(r, LINK)), x = Math.max(0, Math.floor(Number(v)) || 0), all = p[1] === 'tm' ? Math.min(1440, x) * 60 + s % 60 : Math.floor(s / 60) * 60 + Math.min(59, x);
        put(r, LINK, all ? 'timer:' + Math.min(86400, all) : '', 300);
      }
      return true;
    }
    // Answers { f: the box to go to } when it did something
    function run(act, d, r, k, change) {
      var pan = X.pan(), i = +d.i;
      if (act === 'xarno') { delete draft[r.id]; change(function () {}); return { f: '' }; }
      if (act === 'xarend') { if ((draft[r.id] || []).length > 2) areaIn(r, draft[r.id], change, function () {}); return { f: '' }; }
      if (act === 'xarok' || act === 'xardel') {
        change(function () {
          var list = readAreas(get(r, AREAS)), right = list.map(function (_, j) { return !!(X.choices(r)[j] || {}).right; });
          if (act === 'xarok') right[i] = !right[i]; else { list.splice(i, 1); right.splice(i, 1); }
          saveAreas(r, list, right);
        });
        return { f: '' };
      }
      if (act === 'xgame') { change(function () { pan.own = d.v === 'own'; if (d.v !== 'own') put(r, LINK, d.v === GAMES[0][0] ? '' : LIB + d.v + '/', 200); else if (gameOf(get(r, LINK)) !== 'own') put(r, LINK, '', 200); }); return { f: d.v === 'own' ? 'x:link' : '' }; }
      if (act === 'xexadd') { more[r.id] = shownExacts(r).length + 1; change(function () {}); return { f: 'x:ex:' + (more[r.id] - 1) }; }
      if (act === 'xexdel') { change(function () { var a = shownExacts(r); a.splice(i, 1); more[r.id] = a.length; saveExacts(r, a); }); return { f: '' }; }
      if (act === 'xhadd') { change(function () { pan['h' + d.v] = true; }); return { f: 'Hint ' + d.v }; }
      if (act === 'xhdel') { change(function () { if (i === 2) { put(r, 'Hint 2', get(r, 'Hint 3'), 200); pan.h2 = !!pan.h3 && !!get(r, 'Hint 2').trim(); } put(r, 'Hint 3', '', 200); pan.h3 = false; }); return { f: '' }; }
      if (act === 'xbh') { pan.bh = true; change(function () {}); return { f: 'x:bh:0' }; }
      if (act === 'xt') { if (pan.xt) { pan.xt = false; change(function () {}); return { f: '' }; } change(function () { pan.xt = true; if (!secsOf(get(r, LINK))) put(r, LINK, 'timer:60', 200); }); return { f: 'x:tm' }; }
      if (act === 'xtoff') { change(function () { pan.xt = false; put(r, LINK, '', 200); put(r, LABEL, '', 200); }); return { f: '' }; }
      return null;
    }
    // Another kind was picked. from: before its cells are made again; to: after. h: what the question held (holds in question-editor.js)
    function from(r, was, to) {
      delete more[r.id]; delete draft[r.id];
      if (was === 'areas') { put(r, AREAS, '', 200); X.saveChoices(r, []); }
      var link = get(r, LINK).trim();
      if (was === 'elementword' && to !== was) put(r, KEYS1, '', 200);
      if (link && (was === 'stars' || to === 'stars')) { put(r, LINK, '', 200); put(r, LABEL, '', 200); }
    }
    function to(r, was, k, h) {
      var right = (h.right || []).map(function (x) { return String(x || '').trim(); }).filter(String);
      if (k === 'exact' && right.length) saveExacts(r, right);
      if (k === 'elements' && right.length) put(r, KEYS1, right.join(', '), 200);
      if (k === 'elementword') put(r, KEYS1, '', 200);
      if (k === 'areas') saveAreas(r, [], []);
      if ((k === 'stars' || k === 'upload') && !get(r, 'Points').trim()) put(r, 'Points', '1', 200);
    }
    return { ans: ans, areas: function (r) { return readAreas(get(r, AREAS)); }, point: point, look: look, foot: foot, timer: timer, steps: steps, boxes: boxes, rubTop: rubTop, rubIn: rubIn, lineOut: function (r, what, i) { lineOut(r, what === 'rubric' ? RUB : BOX, i); }, gapsMoved: gapsMoved,
      write: write, run: run, from: from, to: to, words: function (r, k) { return k === 'exact' ? exacts(r) : k === 'elements' ? get(r, KEYS1).split(/\s*[,;\n]\s*/).filter(String) : null; },
      timerOn: function (r) { return !!secsOf(get(r, LINK)); }, rubric: function (r, on) { X.pan().rub = on; if (!on) put(r, RUB, '', 200); } };
  };
  window.QE_EXTRAS.KINDS = [['exact', 'Exact answer', 'exact'], ['elements', 'List the elements', 'elements'], ['elementword', 'Element word', 'element word'], ['upload', 'Photo or screenshot', 'photo'], ['stars', 'Star game', 'stars'], ['areas', 'Click the picture', 'click the picture']];
  window.QE_EXTRAS.CLOCK = CLOCK;
  // What still needs fixing on one of these (assignments-page.js gfNewProblems). get(col), work: it is Classwork
  window.QE_EXTRAS.problems = function (k, get, work) {
    var keys = get(KEYS1).trim();
    if (k === 'exact') { for (var i = 1; i <= 20; i++) if (get('Idea ' + i + ' key words').trim()) return []; return ['No right answer typed yet']; }
    if (k === 'elements' && !keys) return ['No elements typed yet'];
    if (k === 'areas') {
      if (!get('Picture (Drive or https link)').trim()) return ['No picture yet'];
      if (readAreas(get(AREAS)).length < 2) return ['Draw at least 2 areas on the picture, a right one and a wrong one'];
      return get('Right choice').trim() ? [] : ['No right area picked yet'];
    }
    if (k === 'stars') return work ? gameOk(get(LINK)) ? [] : ['This link isn\'t a game from your sim library, so students get the Atom Challenge'] : ['Star games only work in Classwork. On an assessment, students can\'t play this and it counts 0 points'];
    return [];
  };
})();

/* The review game on the teacher's page (2026-12-24, DESIGN-review-game.md): its card on Settings with the box for the website's
   Review game key, and its own Results (Students, Questions, Live now). assignments-page.js puts both in place and only calls these.

   A game is Classwork with the setting tsGame on; the server is apps-script/SelfCheckGame.gs. The grade is the better try, so the
   numbers here never add up a try themselves: checkTestResults and checkTestLive send gm = { att, points, top, answered, count, done,
   now: { right, total, pct }, best: the same or null }. A cell 'x' = a question this student wasn't given; nothing counts it.
   The key goes to the server once and never comes back: the page only knows whether one is stored. Buttons carry data-gm. */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return String(Math.round(Number(n) * 100) / 100); }
  function many(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function big(n) { return Number(n || 0).toLocaleString('en-US'); }
  function color(p) { return p == null ? '' : p >= 80 ? 'good' : p >= 60 ? 'mid' : 'low'; }
  // The try that is the grade: the best one kept, or the one they are on (a tie goes to the newer one, as on the server)
  function top(k) { var g = k.gm; return g ? g.best && g.best.pct > g.now.pct ? g.best : g.now : null; }

  /* ================= Settings ================= */
  // ctx: { root, ask(action, data), problem(x), toast, render() }
  window.ASG_GAME = function (ctx) {
    var K = { asked: false, stored: null, err: '', busy: '', open: false, sure: false, draft: '', said: '', bad: false, sayId: '' };
    function askKey() {
      if (K.asked) return;
      K.asked = true;
      ctx.ask('checkGameKey', {}).then(function (x) { if (x && x.ok) { K.stored = !!x.stored; K.err = ''; } else K.err = ctx.problem(x); ctx.render(); }, function () { K.err = ctx.problem(null); ctx.render(); });
    }
    function say(id) { return K.said && K.sayId === id ? '<p class="' + (K.bad ? 'warn' : 'okay') + '" role="status">' + esc(K.said) + '</p>' : ''; }
    function told(id, words, bad) { K.busy = ''; K.said = words; K.bad = !!bad; K.sayId = id; ctx.render(); }
    // Whether his key is here, and how to connect it. Without one the game's own leaderboard still works.
    function keyHtml(a) {
      var id = esc(a.id), b = '<div class="gm-key">';
      if (K.stored === null) { if (!K.err) askKey(); return b + (K.err ? '<p class="warn">' + esc(K.err) + ' <button class="b sm" type="button" data-gm="again">Try again</button></p>' : '<p class="why nm">Checking your Review game key...</p>') + '</div>'; }
      if (K.stored && !K.open) {
        b += '<p class="nm"><b class="gm-ok">✓ Connected to the class website.</b> Points go there about once an hour. The test class is never sent.</p><div class="inl mt4">';
        b += '<button class="b sm" type="button" data-gm="send" data-id="' + id + '"' + (K.busy ? ' disabled' : '') + '>' + (K.busy === 'send' ? 'Sending...' : 'Send the points now') + '</button>';
        b += K.sure ? '<span class="tagnote">Every review game stops sending points.</span><button class="b sm danger" type="button" data-gm="clear" data-id="' + id + '"' + (K.busy ? ' disabled' : '') + '>Take the key away</button><button class="b sm" type="button" data-gm="keep">Keep it</button>'
          : '<button class="b link sm" type="button" data-gm="open">Use a new key</button><button class="b link sm" type="button" data-gm="sure">Take the key away</button>';
        return b + '</div>' + say(a.id) + '</div>';
      }
      b += '<p class="nm"><b>' + (K.stored ? 'Paste the new key.' : 'One step to do once, for all your games.') + '</b>' + (K.stored ? '' : ' Until then, the game\'s own leaderboard still works.') + '</p>';
      b += '<ol class="gm-steps"><li>Open the <a href="/leaderboard" target="_blank" rel="noopener">Leaderboard page</a> and sign in as the teacher.</li><li>Open <b>Review game key</b> at the bottom and click <b>Copy the key</b>.</li><li>Paste it here.</li></ol>';
      b += '<div class="inl"><input id="gmKey" class="field gm-hide" type="text" autocomplete="off" spellcheck="false" maxlength="200" aria-label="Your Review game key" placeholder="Paste the key" data-fk="gmKey" value="' + esc(K.draft) + '"><button class="b sm main" type="button" data-gm="save" data-id="' + id + '"' + (K.busy ? ' disabled' : '') + '>' + (K.busy === 'save' ? 'Saving...' : 'Save the key') + '</button>' + (K.stored ? '<button class="b sm" type="button" data-gm="shut">Cancel</button>' : '') + '</div>';
      return b + '<p class="why">It is kept with your assignments and never shown again.</p>' + say(a.id) + '</div>';
    }
    // The card. P: the page's pieces { sv, tg, numIn, dep, points, all (how many questions a game can use), left (how many it can't) }
    function cardHtml(a, P) {
      var id = a.id, on = P.sv(id, 'tsGame') === true;
      var b = P.tg(id, 'tsGame', 'Play it as a review game', on ? 'One question at a time, right or wrong at once, with points, streaks, power-ups and a leaderboard. Their best game is the grade.' : 'Multiple choice and true or false questions become a game with points, streaks, power-ups and a leaderboard. Their best game is the grade.');
      if (!on) return b;
      var per = Math.floor(Number(P.sv(id, 'gmPerTry')) || 0), each = per > 0 && P.all ? Math.min(per, P.all) : per || P.all || 20, at = Number(P.sv(id, 'gmFullAt')) || 0.7, pts = a.points || 10;
      var need = Math.ceil(each * at - 1e-9), half = Math.floor(need / 2), got = Math.round(Math.min(1, half / each / at) * pts * 10) / 10;
      b += '<div class="nums">' + P.numIn(id, 'gmPerTry', 'Questions in each game', P.all ? '0 = all ' + P.all : '0 = all of them') + P.numIn(id, 'gmFullAt', 'Full points at (% right)', 'usually 70', 'pct') + '</div>';
      b += '<div class="means mt">A game has <b>' + many(each, 'question') + '</b>. <b>' + need + ' right</b> gets all <b>' + many(pts, 'point') + '</b>' + (half > 0 ? ', and ' + half + ' right gets ' + num(got) : '') + '. Playing again never lowers a grade.' + (per > 0 && P.all > per ? ' Each student gets their own ' + per + ' of the ' + P.all + ', and new ones first when they play again.' : '') + '</div>';
      if (P.left) b += '<div class="warn">' + (P.left === 1 ? '1 question isn\'t multiple choice or true or false, or has no right choice yet, so students don\'t get it.' : P.left + ' questions aren\'t multiple choice or true or false, or have no right choice yet, so students don\'t get them.') + ' <button type="button" data-act="tab" data-v="questions">Look on the Questions tab ›</button></div>';
      b += P.tg(id, 'gmStartOver', 'Students can play again', 'A Start Over button, as many times as they want.');
      b += P.tg(id, 'shuffleQuestions', 'Each student gets their own question order', 'Questions mix inside each section. Your Results keep your order.') + P.tg(id, 'trShuffle', 'Mix up the choices', 'True or false never mixes.');
      b += P.tg(id, 'showGrade', 'Show students their grade', 'Off = they see points, but not the grade.');
      if (P.sv(id, 'lockAfterTurnIn') === true) b += P.tg(id, 'lockAfterTurnIn', 'One finished game is all they get', 'It came over from the old game. Turn it off so they can play again.');
      b += P.tg(id, 'gmBoard', 'Points on the class website\'s Leaderboard', 'The Review games leaderboards, next to the points from your other games.');
      return b + (P.sv(id, 'gmBoard') === true ? keyHtml(a) : '');
    }
    ctx.root.addEventListener('input', function (e) { if (e.target.id === 'gmKey') { K.draft = e.target.value; e.stopPropagation(); } });
    ctx.root.addEventListener('keydown', function (e) { if (e.target.id === 'gmKey' && e.key === 'Enter') { e.preventDefault(); var s = document.querySelector('[data-gm="save"]'); if (s) s.click(); } });
    ctx.root.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-gm]'); if (!t || t.disabled) return;
      var v = t.dataset.gm, id = t.dataset.id;
      K.said = '';
      if (v === 'again') { K.asked = false; K.err = ''; ctx.render(); }
      else if (v === 'open' || v === 'shut') { K.open = v === 'open'; K.sure = false; K.draft = ''; ctx.render(); var i = document.getElementById('gmKey'); if (i) i.focus(); }
      else if (v === 'sure' || v === 'keep') { K.sure = v === 'sure'; ctx.render(); }
      else if (v === 'save') {
        var box = document.getElementById('gmKey'); if (box) box.blur();   // (the page waits with a redraw while a field has the cursor: Enter)
        if (!K.draft.trim()) { told(id, 'Paste the key first.', true); return; }
        K.busy = 'save'; ctx.render();
        ctx.ask('checkGameKey', { key: K.draft.trim() }).then(function (x) {
          if (!x || !x.ok) { told(id, ctx.problem(x), true); return; }
          K.stored = !!x.stored; K.open = false; K.draft = ''; told(id, 'Saved. Points go to the Leaderboard about once an hour.');
        }, function () { told(id, ctx.problem(null), true); });
      } else if (v === 'clear') {
        K.busy = 'clear'; ctx.render();
        ctx.ask('checkGameKey', { clear: true }).then(function (x) { if (!x || !x.ok) { told(id, ctx.problem(x), true); return; } K.stored = !!x.stored; K.sure = false; told(id, 'The key is gone. Games keep their own leaderboard.'); }, function () { told(id, ctx.problem(null), true); });
      } else if (v === 'send') {
        K.busy = 'send'; ctx.render();
        ctx.ask('checkGameSend', { id: id }).then(function (x) {
          if (!x || !x.ok) { told(id, ctx.problem(x), true); return; }
          told(id, x.sent ? 'Sent the points of ' + many(x.sent, 'student') + '.' : 'Nobody has played yet, so there are no points to send.');
        }, function () { told(id, ctx.problem(null), true); });
      }
    });
    return { card: cardHtml };
  };

  /* ================= Results ================= */
  // One element of its own, like assignments-results.js: the page moves it into the spot each redraw leaves and never rebuilds it.
  // ctx: { askNow, problem, toast, history(id, kid), className(p) }
  window.ASG_GAME_RESULTS = function (ctx) {
    var R = { id: '', tab: 'students', data: null, live: null, err: '', busy: false, at: 0, per: 'all', sort: 'az', qsort: 'order', open: '', q: '', miss: false, timer: 0, later: 0, listAt: 0 };
    var node = document.createElement('div'); node.className = 'rsx gmx';
    var LIVE_MS = 20000, REST_MS = 60000;
    function load(quiet) {
      if (!R.id || R.busy) return;
      var id = R.id, live = R.tab === 'live';
      R.busy = true; if (!quiet) paint();
      var done = function (x) {
        R.busy = false;
        if (id !== R.id) { load(true); return; }
        if (!x || !x.ok) R.err = ctx.problem(x);
        else { R.err = ''; R.at = Date.now(); if (live) R.live = x; else R.data = x; }
        paint();
        if (live !== (R.tab === 'live')) load(true);   // he went to the other view meanwhile
      };
      ctx.askNow(live ? 'checkTestLive' : 'checkTestResults', live ? { id: id, period: 'all' } : { id: id }).then(done, function () { done(null); });
    }
    function all() { return R.tab === 'live' ? R.live && R.live.rows : R.data && R.data.students; }
    // the Test class is not one of "All classes", unless it is the only one
    function kids() { var l = all() || [], real = l.some(function (k) { return k.period !== 'Test'; }); return l.filter(function (k) { return R.per === 'all' ? !real || k.period !== 'Test' : String(k.period) === R.per; }); }
    function outOf() { var d = R.tab === 'live' ? R.live : R.data; return d ? d.outOf : 0; }
    function byName(x, y) { return String(x.name).localeCompare(String(y.name)); }

    function paint() {
      var f = document.activeElement;
      if (R.listAt && Date.now() - R.listAt < 15000) { clearTimeout(R.later); R.later = setTimeout(paint, 1000); return; }   // a list he has open isn't pulled away
      var key = f && node.contains(f) ? f.dataset.k : '', y = window.scrollY;
      if (!all()) { node.innerHTML = '<div class="rs-empty">' + (R.err ? esc(R.err) + ' <button class="b sm" type="button" data-g="reload">Try again</button>' : 'Loading...') + '</div>'; return; }
      node.innerHTML = bar() + (R.err ? '<div class="warn">' + esc(R.err) + ' These are the last numbers that came.</div>' : '') + (R.tab === 'live' ? liveTab() : R.tab === 'questions' ? questionsTab() : studentsTab());
      if (key) { var b = Array.prototype.filter.call(node.querySelectorAll('[data-k]'), function (x) { return x.dataset.k === key; })[0]; if (b) b.focus({ preventScroll: true }); }
      window.scrollTo(window.scrollX, y);
    }
    function pick(name, cur, opts, label) { return '<select class="field" data-gch="' + name + '" data-k="' + name + '" aria-label="' + label + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
    function bar() {
      var pers = [];
      all().forEach(function (k) { if (k.period && pers.indexOf(String(k.period)) === -1) pers.push(String(k.period)); });
      pers.sort(function (x, y) { return x.localeCompare(y, undefined, { numeric: true }); });
      var h = '<div class="rs-bar"><span class="gm-sum">' + summary() + '</span>';
      if (pers.length > 1) h += pick('per', R.per, [['all', 'All classes']].concat(pers.map(function (p) { return [p, ctx.className(p)]; })), 'Which class');
      if (R.tab === 'questions') h += pick('qsort', R.qsort, [['order', 'In order'], ['hard', 'Hardest first']], 'Sort the questions');
      else h += pick('sort', R.sort, [['az', 'A to Z'], ['low', 'Lowest grade first'], ['pts', 'Most points first']], 'Sort the students');
      h += '<button class="b sm" type="button" data-g="reload" data-k="reload">↻ ' + (R.busy ? 'Checking...' : 'Check again') + '</button>';
      return h + '</div>';
    }
    function summary() {
      var l = kids(), in0 = l.filter(function (k) { return k.gm; });
      if (R.tab === 'live') {
        var on = in0.filter(function (k) { return !k.gm.done; }).length;
        return '<b>' + on + '</b> playing, <b>' + (in0.length - on) + '</b> finished a game, <b>' + (l.length - in0.length) + '</b> not started <span class="why">(checks again every 20 seconds)</span>';
      }
      if (!in0.length) return 'Nobody has played yet.';
      var avg = in0.reduce(function (n, k) { return n + (Number(k.score) || 0); }, 0) / in0.length, more = in0.filter(function (k) { return k.gm.att > 1; }).length;
      return '<b>' + in0.length + ' of ' + l.length + '</b> played, average grade <b>' + (Math.round(avg * 10) / 10) + ' / ' + num(outOf()) + '</b>' + (more ? ', <b>' + more + '</b> played again' : '');
    }
    function sorted(l) {
      l = l.slice();
      if (R.sort === 'low') return l.sort(function (x, y) { return (x.gm ? x.score : 1e9) - (y.gm ? y.score : 1e9) || byName(x, y); });
      if (R.sort === 'pts') return l.sort(function (x, y) { return (y.gm ? y.gm.top : -1) - (x.gm ? x.gm.top : -1) || byName(x, y); });
      return l.sort(byName);
    }
    function per(k) { return R.per === 'all' ? ' <small class="faint">' + esc(/^\d+$/.test(k.period) ? 'P' + k.period : ctx.className(k.period)) + '</small>' : ''; }
    function grade(k) { return '<b>' + num(k.score) + '</b> <span class="faint">/ ' + num(outOf()) + '</span>'; }
    function best(k) { var t = top(k); return '<b class="' + color(t.pct) + '">' + t.pct + '%</b> <span class="faint">' + t.right + ' of ' + t.total + '</span>'; }

    /* Students: the grade, the best game, and the game they are on. A row opens to their answers. */
    function studentsTab() {
      var l = sorted(kids());
      if (!l.length) return '<div class="rs-empty">No students in this class yet.</div>';
      var h = '<div class="card gm-tablebox"><table class="gm-table"><thead><tr><th>Student</th><th>Grade</th><th title="The game that is their grade">Best game</th><th>The game they are on</th><th class="r">Most points</th></tr></thead><tbody>';
      l.forEach(function (k) {
        var g = k.gm, on = R.open === k.code && g;
        h += '<tr class="' + (g ? 'has' : 'off') + (on ? ' on' : '') + '"><td>' + (g ? '<button type="button" class="gm-name" data-g="kid" data-v="' + esc(k.code) + '" data-k="kid-' + esc(k.code) + '" aria-expanded="' + !!on + '"><span aria-hidden="true">' + (on ? '▾' : '▸') + '</span> ' + esc(k.name) + '</button>' : '<span class="gm-name">' + esc(k.name) + '</span>') + per(k) + '</td>';
        if (!g) h += '<td class="faint" colspan="4">Hasn\'t played yet</td></tr>';
        else h += '<td>' + grade(k) + (k.late ? ' <span class="rs-badge half" title="Late work lost points">late</span>' : '') + '</td><td>' + best(k) + '</td><td>Game ' + g.att + ': ' + (g.done ? 'finished, ' + g.now.right + ' right' : g.answered ? g.answered + ' of ' + g.count + ' answered, ' + g.now.right + ' right' : 'just started') + '</td><td class="r">' + big(g.top) + '</td></tr>';
        if (on) h += '<tr class="gm-more"><td colspan="5">' + answers(k) + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }
    function words(it, raw) { return String(raw || '').split(',').map(function (p) { return Number(p) - 1; }).filter(function (n) { return n >= 0 && it.choices && it.choices[n] != null; }).map(function (n) { return String.fromCharCode(65 + n) + '. ' + it.choices[n]; }).join(', '); }
    function rightWords(it) { return (it.right || []).map(function (n) { return String.fromCharCode(65 + n) + '. ' + (it.choices ? it.choices[n] : ''); }).join(', '); }
    function answers(k) {
      var mine = R.data.items.filter(function (it) { var c = k.cells && k.cells[it.id]; return c && c[0] !== 'x'; }), miss = mine.filter(function (it) { return k.cells[it.id][0] === 'w' || k.cells[it.id][0] === 'p'; });
      var h = '<div class="gm-hd"><span>These are the answers of <b>game ' + k.gm.att + '</b>, the one ' + esc(k.name.split(' ')[0]) + ' is on.' + (k.gm.best && k.gm.best.pct > k.gm.now.pct ? ' The grade is from an earlier game: ' + k.gm.best.right + ' of ' + k.gm.best.total + ' right.' : '') + '</span>';
      h += '<span class="rs-pills"><button type="button" class="rs-pill' + (R.miss ? '' : ' on') + '" data-g="miss" data-v="" data-k="m0">All ' + mine.length + '</button><button type="button" class="rs-pill' + (R.miss ? ' on' : '') + '" data-g="miss" data-v="1" data-k="m1">Missed ' + miss.length + '</button><button type="button" class="b sm" data-g="hist" data-v="' + esc(k.code) + '" data-k="hist">Answer history</button></span></div>';
      if (k.late && window.ASG_GRADES) h += window.ASG_GRADES.late(k, outOf());
      var shown = R.miss ? miss : mine;
      if (!shown.length) return h + '<p class="why">' + (R.miss ? 'No missed questions in this game.' : 'No answers yet.') + '</p>';
      return h + '<ul class="gm-as">' + shown.map(function (it) {
        var c = k.cells[it.id], s = c[0] === 'r' ? 'ok' : c[0] === 'b' ? 'blank' : 'no';
        return '<li class="' + s + '"><b>Q' + it.n + '</b><span class="q">' + esc(it.q) + '</span><span class="a">' + (s === 'blank' ? '<span class="faint">Not answered yet</span>' : (s === 'ok' ? '✓ ' : '✗ ') + esc(words(it, c[2])) + (s === 'no' ? '<small>Right: ' + esc(rightWords(it)) + '</small>' : '')) + '</span></li>';
      }).join('') + '</ul>';
    }

    /* Questions: percent right, over the students who answered it in the game they are on */
    function stat(it) {
      var s = { n: 0, right: 0, picks: {} };
      kids().forEach(function (k) {
        var c = k.cells && k.cells[it.id];
        if (!c || c[0] === 'x' || c[0] === 'b') return;
        s.n++; if (c[0] === 'r') s.right++;
        String(c[2]).split(',').forEach(function (p) { var n = Number(p) - 1; s.picks[n] = (s.picks[n] || 0) + 1; });
      });
      s.pct = s.n ? Math.round(s.right / s.n * 100) : null;
      return s;
    }
    function questionsTab() {
      var l = R.data.items.map(function (it) { return { it: it, s: stat(it) }; });
      if (!l.length) return '<div class="rs-empty">This game has no questions students can get yet.</div>';
      if (R.qsort === 'hard') l.sort(function (x, y) { return (x.s.pct == null ? 101 : x.s.pct) - (y.s.pct == null ? 101 : y.s.pct) || x.it.n - y.it.n; });
      var h = '<p class="why nm">Counts the answers in the game each student is on now. Click a question to see what they picked.</p><div class="card gm-tablebox"><table class="gm-table q"><thead><tr><th>Question</th><th>Got it right</th><th class="r">Answered by</th></tr></thead><tbody>';
      l.forEach(function (x) {
        var it = x.it, s = x.s, on = R.q === it.id;
        h += '<tr class="has' + (on ? ' on' : '') + '"><td><button type="button" class="gm-name" data-g="q" data-v="' + esc(it.id) + '" data-k="q-' + esc(it.id) + '" aria-expanded="' + on + '"><span aria-hidden="true">' + (on ? '▾' : '▸') + '</span> <b>Q' + it.n + '</b> <span class="gm-qt">' + esc(it.q) + '</span></button>' + (it.full ? ' <span class="rs-badge ok">full points</span>' : '') + '</td>';
        h += '<td>' + (s.pct == null ? '<span class="faint">-</span>' : '<span class="gm-pct"><b class="' + color(s.pct) + '">' + s.pct + '%</b><i><i class="' + (s.pct >= 80 ? 'ok' : s.pct >= 60 ? 'half' : 'no') + '" style="width:' + s.pct + '%"></i></i></span>') + '</td><td class="r">' + s.n + '</td></tr>';
        if (on) h += '<tr class="gm-more"><td colspan="3">' + spread(it, s) + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }
    function spread(it, s) {
      var h = (it.choices || []).map(function (t, n) {
        var c = s.picks[n] || 0, ok = (it.right || []).indexOf(n) !== -1;
        return '<div class="rs-ch' + (ok ? ' right' : '') + '"><span>' + String.fromCharCode(65 + n) + '. ' + esc(t) + (ok ? ' <b class="good">✓</b>' : '') + '</span><span class="faint">' + many(c, 'student') + (s.n ? ', ' + Math.round(c / s.n * 100) + '%' : '') + '</span></div>';
      }).join('');
      return h + '<p class="nm mt4"><button type="button" class="b sm" data-g="full" data-v="' + esc(it.id) + '" data-k="full">' + (it.full ? '✓ Everyone has full points. Take it back' : 'Count it right for everyone who answered') + '</button></p>';
    }

    /* Live now: where each student is, while they play */
    function ago(t) { var s = Math.max(0, Math.round(((R.live.now || Date.now()) - t) / 1000)); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? many(Math.round(s / 3600), 'hour') + ' ago' : new Date(t).toLocaleDateString([], { month: 'numeric', day: 'numeric' }); }
    function liveTab() {
      var l = sorted(kids());
      if (!l.length) return '<div class="rs-empty">No students in this class yet.</div>';
      var h = '<div class="card gm-tablebox"><table class="gm-table live"><thead><tr><th>Student</th><th>Now</th><th>Answered</th><th>Right</th><th class="r">Points</th><th>Grade</th><th>Last answer</th></tr></thead><tbody>';
      l.forEach(function (k) {
        var g = k.gm;
        h += '<tr class="' + (g ? '' : 'off') + '"><td><span class="gm-name">' + esc(k.name) + '</span>' + per(k) + (k.accom ? ' <small class="faint" title="Accommodations">' + esc(k.accom) + '</small>' : '') + '</td>';
        if (!g) { h += '<td class="faint" colspan="6">Hasn\'t played yet</td></tr>'; return; }
        h += '<td><span class="rs-badge ' + (g.done ? 'ok' : 'wait') + '">' + (g.done ? 'Finished' : 'Playing') + '</span> <span class="faint">game ' + g.att + '</span></td>';
        h += '<td><span class="gm-pct"><b>' + g.answered + ' of ' + g.count + '</b><i><i class="wait" style="width:' + (g.count ? Math.round(g.answered / g.count * 100) : 0) + '%"></i></i></span></td><td>' + (g.answered ? g.now.right + ' <span class="faint">of ' + g.answered + '</span>' : '<span class="faint">-</span>') + '</td><td class="r"><b>' + big(g.points) + '</b></td><td>' + grade(k) + '</td><td class="faint">' + (k.last ? esc(ago(k.last)) : '') + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }

    node.addEventListener('click', function (e) {
      e.stopPropagation();
      var t = e.target.closest('[data-g]'); if (!t || t.disabled) return;
      var v = t.dataset.v;
      switch (t.dataset.g) {
        case 'reload': load(false); return;
        case 'kid': R.open = R.open === v ? '' : v; R.miss = false; paint(); return;
        case 'miss': R.miss = !!v; paint(); return;
        case 'q': R.q = R.q === v ? '' : v; paint(); return;
        case 'hist': var k = R.data.students.filter(function (x) { return x.code === v; })[0]; if (k) ctx.history(R.id, k); return;
        case 'full':
          var it = R.data.items.filter(function (x) { return x.id === v; })[0], on = !it.full, id = R.id;
          t.disabled = true; t.textContent = 'Saving...';
          ctx.askNow('checkFullAll', { id: id, q: it.id, on: on }).then(function (x) {
            if (!x || !x.ok) { ctx.toast('Not saved: ' + ctx.problem(x), null, true); paint(); return; }
            ctx.toast(on ? 'Q' + it.n + ' counts as right for everyone who answered it.' : 'Q' + it.n + ' goes by its right choice again.');
            load(true);
          }, function () { ctx.toast('Not saved: ' + ctx.problem(null), null, true); paint(); });
      }
    });
    node.addEventListener('pointerdown', function (e) { R.listAt = e.target.tagName === 'SELECT' ? Date.now() : 0; });
    node.addEventListener('focusout', function () { R.listAt = 0; });
    node.addEventListener('change', function (e) { e.stopPropagation(); var n = e.target.dataset.gch; if (!n) return; R[n] = e.target.value; R.listAt = 0; paint(); });

    return {
      node: node,
      mount: function (spot, a, tab) {
        var fresh = R.id !== a.id, turned = R.tab !== tab;
        if (fresh) { R.id = a.id; R.data = R.live = null; R.err = ''; R.per = 'all'; R.open = R.q = ''; R.miss = false; }
        R.tab = tab;
        if (node.parentNode !== spot) spot.appendChild(node);
        if (fresh || turned || !R.timer) { paint(); load(!!all()); }
        if (turned || !R.timer) { clearInterval(R.timer); R.timer = setInterval(function () { if (document.hidden || !document.body.contains(node)) return; load(true); }, tab === 'live' ? LIVE_MS : REST_MS); }
      },
      stop: function () { clearInterval(R.timer); R.timer = 0; },
      reload: function () { load(true); }
    };
  };
})();

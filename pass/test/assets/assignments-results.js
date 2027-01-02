/* The test's Results views on the Assignments page: Cards, Students and Questions, the way
   Pear Assessment (Edulastic) shows a test. "I want to see all students on the same page and how they are doing on
   each question. Then click on questions to see how the averages are, and click on a student to see their
   individual correct and incorrect." And: "check the way things open, close, expand so things don't get pushed and
   glitched around."

   How it stays steady: assets/assignments-page.js redraws its whole page often (every save). These views live in one
   element of their own (RS.node) that the page only moves into the spot it leaves for them (#asgTsRes), so a redraw
   never rebuilds them, resets a typed number or a scroll. Inside, the side panels have fixed widths and stick while
   the long side scrolls; a saved points box changes only the numbers it affects, in place; the quiet refresh every
   minute waits while a box is being typed in and keeps every scroll where it was.

   Class Pass: checkTestResults (everything, in one answer), checkTestGrade (a student's points on one question; blank
   = back to the automatic grade), checkTestComment (a comment the student sees with their review), checkFullAll
   (give everyone full points on a question). All in apps-script/class-pass/SelfCheckTest.gs and SelfCheckRules.gs. */
(function () {
  'use strict';
  var KIND = { choice: 'Multiple choice', truefalse: 'True or false', dropdown: 'Dropdown', short: 'Short answer', typed: 'Written', grid: 'Match table', boxes: 'Label a picture', draw: 'Drawing',
    match: 'Matching', sort: 'Sort into groups', order: 'Put in order', dragwords: 'Drag words', labeldrag: 'Drag labels', mixed: 'Mixed answers', stars: 'Star game', upload: 'Photo or screenshot', exact: 'Exact answer', elements: 'List the elements', elementword: 'Element word', note: 'Title and text', table: 'Data table', trials: 'Trials table', graph: 'Graph' };
  var PART = { number: 'Number', text: 'Typed words', drop: 'Dropdown', choice: 'Multiple choice', long: 'Written' };
  var STATE = { r: ['Right', 'ok'], p: ['Part credit', 'half'], w: ['Wrong', 'no'], b: ['Not answered', 'blank'], g: ['To grade', 'wait'], u: ['Read only', 'read'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return String(Math.round(Number(n) * 100) / 100); }
  function letter(k) { return String.fromCharCode(65 + k); }
  // A choice as a line reads it: "B. Friction"; an area of a picture (SelfCheckAreas.gs) is only "Area 2", the number on the picture
  function chWords(it, n) { var t = it.choices[n] || ''; return /^Area \d+$/.test(t) ? t : letter(n) + '. ' + t; }
  function nums(raw) { return String(raw || '').split(/\s*,\s*/).map(function (p) { return /^\d+$/.test(p) ? Number(p) - 1 : -1; }); }
  function initials(n) { return String(n || '?').split(/\s+/).filter(String).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(''); }
  function kindWord(it) { return it.multi ? 'Select all' : KIND[it.kind] || it.kind; }
  function pctColor(v) { return v == null ? '' : v >= 80 ? 'good' : v >= 60 ? 'mid' : 'low'; }
  function clock(t) { return t ? new Date(t).toLocaleString([], { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; }

  // A Video Check with questions after the video (SelfCheckPart2.gs): where the student is
  function vdWords(k) {
    var v = k.vd; if (!v || !k.live && k.cells) return '';
    return v.done || v.second ? 'On the questions after the video' : v.w > 0 || v.checked ? 'Watching the video' + (v.share != null ? ', ' + Math.round(v.share * 100) + '%' : '') : '';
  }
  window.ASG_RESULTS = function (ctx) {
    var askNow = ctx.askNow, problem = ctx.problem, toast = ctx.toast;
    var RS = { id: '', tab: 'cards', data: null, err: '', loading: false, at: 0, per: 'all', sort: 'az', stu: '', qid: '', sFilter: 'all', qFilter: 'all', open: {}, timer: 0 };
    var node = document.createElement('div');
    node.className = 'rsx';

    /* ---------------- data ---------------- */
    function load(quiet) {
      if (!RS.id || RS.loading) return;
      var id = RS.id;
      RS.loading = true;
      if (!quiet) paintKeep();
      askNow('checkTestResults', { id: id }).then(function (x) {
        RS.loading = false;
        if (id !== RS.id) return;
        if (!x || !x.ok) { RS.err = problem(x); if (!RS.data) paint(); return; }
        RS.err = ''; RS.data = x; RS.at = Date.now();
        if (!RS.stu || !kid(RS.stu)) { var f = shownKids().filter(function (k) { return k.cells; })[0]; RS.stu = f ? f.code : ''; }
        if (!RS.qid || !item(RS.qid)) RS.qid = x.items[0] ? x.items[0].id : '';
        paintKeep();
      }, function () { RS.loading = false; if (id !== RS.id) return; RS.err = problem(null); if (!RS.data) paint(); });
    }
    function kid(code) { return RS.data && RS.data.students.filter(function (k) { return k.code === code; })[0] || null; }
    function item(id) { return RS.data && RS.data.items.filter(function (it) { return it.id === id; })[0] || null; }
    function shownKids() {
      if (!RS.data) return [];
      var real = RS.data.students.some(function (k) { return k.period !== 'Test'; });   // the Test class is not one of "All classes", unless it is the only one
      var l = RS.data.students.filter(function (k) { return RS.per === 'all' ? !real || k.period !== 'Test' : k.period === RS.per; });
      if (RS.sort === 'low') l = l.slice().sort(function (x, y) { return (x.pct == null ? 999 : x.pct) - (y.pct == null ? 999 : y.pct); });
      if (RS.sort === 'grade') l = l.slice().sort(function (x, y) { return (y.wait || 0) - (x.wait || 0) || String(x.name).localeCompare(String(y.name)); });
      return l;
    }
    function done() { return shownKids().filter(function (k) { return k.cells && !k.live; }); }
    function seen() { return shownKids().filter(function (k) { return k.cells; }); }   // Classwork: also the ones still working (k.live), who are never in the averages
    var GR = window.ASG_GRADES;
    // How the shown class did on one question
    function qStats(it) {
      var s = { r: 0, p: 0, w: 0, b: 0, g: 0, u: 0, n: 0, earned: 0, graded: 0 };
      done().forEach(function (k) {
        var c = k.cells[it.id]; if (!c) return;
        s[c[0]]++; s.n++;
        if (c[0] !== 'g' && c[0] !== 'u') { s.earned += Number(c[1]) || 0; s.graded++; }
      });
      s.pct = s.graded && !it.unscored ? Math.round(s.earned / (s.graded * it.of) * 100) : null;
      return s;
    }

    /* ---------------- drawing ---------------- */
    // Redraw keeping every scroll (the page's and the side lists') where it was, and the focus.
    function paintKeep() {
      var f = document.activeElement;
      if (f && node.contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) { RS.waiting = true; return; }
      var keep = {};
      Array.prototype.forEach.call(node.querySelectorAll('[data-scroll]'), function (b) { keep[b.dataset.scroll] = b.scrollTop; });
      var y = window.scrollY;
      paint();
      Array.prototype.forEach.call(node.querySelectorAll('[data-scroll]'), function (b) { if (keep[b.dataset.scroll] != null) b.scrollTop = keep[b.dataset.scroll]; });
      window.scrollTo(window.scrollX, y);
    }
    function paint() {
      RS.waiting = false;
      if (!RS.data) {
        node.innerHTML = '<div class="rs-empty">' + (RS.err ? esc(RS.err) + ' <button class="b sm" type="button" data-r="reload">Try again</button>' : 'Loading the results...') + '</div>';
        return;
      }
      var h = toolbar();
      if (RS.tab === 'students') h += studentsTab();
      else if (RS.tab === 'questions') h += questionsTab();
      else h += cardsTab();
      node.innerHTML = h;
      drawLoadPics();
    }
    // Drawings (Draw questions) come through the sheet (checkTestDrawing), one at a time, kept for this visit
    function drawLoadPics() {
      RS.pics = RS.pics || {};
      var want = Array.prototype.filter.call(node.querySelectorAll('img[data-drawing]'), function (im) { return !im.getAttribute('src'); });
      (function next(i) {
        if (i >= want.length) return;
        var im = want[i], key = im.dataset.drawing, bits = key.split('|');
        if (RS.pics[key]) { im.src = RS.pics[key]; next(i + 1); return; }
        if (RS.picAsk && RS.picAsk[key]) { next(i + 1); return; }
        (RS.picAsk = RS.picAsk || {})[key] = true;
        askNow('checkTestDrawing', { id: RS.id, code: bits[0], qid: bits[1] }).then(function (x) {
          if (x && x.ok && x.data) {
            RS.pics[key] = 'data:' + x.mime + ';base64,' + x.data;
            Array.prototype.forEach.call(node.querySelectorAll('img[data-drawing="' + key.replace(/"/g, '') + '"]'), function (m) { m.src = RS.pics[key]; });
          } else { delete RS.picAsk[key]; im.alt = 'The picture couldn\'t be loaded here. Use Open in Drive.'; }
          next(i + 1);
        }, function () { delete RS.picAsk[key]; next(i + 1); });
      })(0);
    }
    function toolbar() {
      var pers = [];
      RS.data.students.forEach(function (k) { if (k.period && pers.indexOf(k.period) === -1) pers.push(k.period); });
      pers.sort(function (x, y) { return x.localeCompare(y, undefined, { numeric: true }); });
      var h = '<div class="rs-bar">';
      if (pers.length > 1) h += '<select class="field" data-rch="per" aria-label="Which class"><option value="all">All classes</option>' + pers.map(function (p) { return '<option value="' + esc(p) + '"' + (RS.per === p ? ' selected' : '') + '>' + esc(/^\d+$/.test(p) ? 'Period ' + p : p === 'Test' ? 'Test class' : p) + '</option>'; }).join('') + '</select>';
      h += '<span class="rs-upd">' + (RS.loading ? 'Checking...' : 'Updated ' + new Date(RS.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })) + '</span><button class="b sm" type="button" data-r="reload">↻ Check again</button>';
      return h + '</div>';
    }

    /* Cards: the class at a glance */
    function cardsTab() {
      var kids = shownKids(), dn = done(), items = RS.data.items;
      var avg = dn.length ? Math.round(dn.reduce(function (n, k) { return n + (k.pct || 0); }, 0) / dn.length) : null;
      var wait = dn.reduce(function (n, k) { return n + (k.wait || 0); }, 0);
      var C = 2 * Math.PI * 56, h = '<div class="rs-hero card">';
      h += '<div class="rs-donut"><svg viewBox="0 0 140 140" width="140" height="140" aria-hidden="true"><circle cx="70" cy="70" r="56" fill="none" stroke="#eceef3" stroke-width="16"/>' +
        (avg != null ? '<circle cx="70" cy="70" r="56" fill="none" stroke="#3f7fe0" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + (C * avg / 100) + ' ' + C + '" transform="rotate(-90 70 70)"/>' : '') +
        '<text x="70" y="74" text-anchor="middle" font-size="28" font-weight="800" fill="#1b1f2a">' + (avg == null ? '-' : avg + '%') + '</text><text x="70" y="94" text-anchor="middle" font-size="10" fill="#6b7186">class average</text></svg>' +
        '<div class="rs-sub"><b>' + dn.length + ' of ' + kids.length + '</b> submitted</div>' + (wait ? '<button type="button" class="rs-link" data-r="toGrade">' + wait + ' answer' + (wait === 1 ? '' : 's') + ' to grade ›</button>' : '') + '</div>';
      h += '<div class="rs-chart"><div class="rs-legend"><span><i class="ok"></i>Right</span><span><i class="half"></i>Part credit</span><span><i class="no"></i>Wrong</span><span><i class="wait"></i>To grade</span><span><i class="blank"></i>Not answered</span></div>';
      h += '<div class="rs-bars" style="--n:' + items.length + '">';
      items.forEach(function (it) {
        var s = qStats(it), n = Math.max(1, s.n), seg = function (v, c) { return v ? '<i class="' + c + '" style="height:' + (v / n * 100) + '%"></i>' : ''; };
        h += '<button type="button" class="rs-bar1" data-r="q" data-q="' + esc(it.id) + '" title="Q' + it.n + ' · ' + esc(kindWord(it)) + (s.pct != null ? ' · ' + s.pct + '% of points' : '') + '"><span class="rs-stack">' + (s.n ? seg(s.b, 'blank') + seg(s.g + s.u, 'wait') + seg(s.w, 'no') + seg(s.p, 'half') + seg(s.r, 'ok') : '') + '</span><span class="rs-qn">' + it.n + '</span></button>';
      });
      h += '</div></div></div>';
      h += '<div class="rs-cardsbar"><span class="faint">' + kids.length + ' students</span><label class="faint">Sort <select class="field" data-rch="sort"><option value="az"' + (RS.sort === 'az' ? ' selected' : '') + '>A to Z</option><option value="low"' + (RS.sort === 'low' ? ' selected' : '') + '>Lowest first</option><option value="grade"' + (RS.sort === 'grade' ? ' selected' : '') + '>Needs grading first</option></select></label></div>';
      h += '<div class="rs-cards">';
      kids.forEach(function (k) {
        var st = k.live ? '<span class="rs-st live">' + (vdWords(k) || 'Working on it now') + '</span>' : k.cells ? (Object.keys(k.again || {}).length ? '<span class="rs-st wait">Changed after you scored it</span>' : k.wait ? '<span class="rs-st wait">Needs grading</span>' : '<span class="rs-st ok">' + esc(k.status) + '</span>') : '<span class="rs-st">' + esc(k.status) + '</span>';
        h += '<button type="button" class="rs-card' + (k.cells ? k.live ? ' live' : '' : ' off') + '" data-r="stu" data-code="' + esc(k.code) + '"><span class="rs-ct"><span class="rs-av">' + esc(initials(k.name)) + '</span><span class="rs-nm"><b>' + esc(k.name) + '</b>' + st + '</span></span>';
        if (k.cells) {
          h += '<span class="rs-cs"><b data-sc="' + esc(k.code) + '">' + num(k.score) + ' / ' + RS.data.outOf + '</b><b class="' + pctColor(k.pct) + '" data-sp="' + esc(k.code) + '">' + k.pct + '%</b></span><span class="rs-sq">';
          items.forEach(function (it) { var c = k.cells[it.id]; h += '<i class="' + (STATE[c ? c[0] : 'b'] || STATE.b)[1] + '" data-cell="' + esc(k.code + '|' + it.id) + '"></i>'; });
          h += '</span>';
        } else h += '<span class="rs-cs faint">' + (k.status === 'Not started' ? 'Hasn\'t started' : vdWords(k) || 'Still working') + '</span>';
        h += '</button>';
      });
      return h + '</div>';
    }

    /* Students: one student's whole test */
    function studentsTab() {
      var kids = shownKids(), k = kid(RS.stu);
      if (k && !k.cells) k = null;
      var h = '<div class="rs-two"><aside class="rs-side card" data-scroll="stuList"><div class="faint rs-sidehd">' + done().length + ' submitted</div>';
      kids.forEach(function (x) {
        h += '<button type="button" class="rs-srow' + (k && x.code === k.code ? ' on' : '') + (x.cells ? '' : ' off') + '" data-r="stu" data-code="' + esc(x.code) + '"' + (x.cells ? '' : ' disabled') + '><span>' + esc(x.name) + (x.live ? ' <small class="faint">working</small>' : x.wait ? ' <span class="rs-badge wait" data-sw="' + esc(x.code) + '">' + x.wait + '</span>' : '') + '</span><b class="' + pctColor(x.pct) + '" data-sp="' + esc(x.code) + '">' + (x.cells ? x.pct + '%' : '-') + '</b></button>';
      });
      h += '</aside><section class="rs-main">';
      if (!k) return h + '<div class="rs-empty">Nobody has submitted yet.</div></section></div>';
      var list = seen(), at = list.indexOf(k), prev = at > 0 ? list[at - 1] : null, next = at >= 0 && at < list.length - 1 ? list[at + 1] : null;
      h += '<div class="card rs-shd"><div><b class="rs-big">' + esc(k.name) + '</b> <span class="faint">' + esc(/^\d+$/.test(k.period) ? 'Period ' + k.period : k.period) + (k.vd && k.vd.share != null ? ' · watched ' + Math.round(k.vd.share * 100) + '% of the video' : '') + (k.live ? ' · working on it now' : ' · submitted ' + esc(clock(k.sub))) + (k.mins ? ' · ' + k.mins + ' min' : '') + (k.left ? ' · left the page ' + k.left + (k.left === 1 ? ' time' : ' times') : '') + (k.att ? ' · try ' + k.att : '') + '</span></div>' +
        '<div class="rs-shr"><span><b class="rs-big" data-sc="' + esc(k.code) + '">' + num(k.score) + ' / ' + RS.data.outOf + '</b> <span class="faint" data-sp="' + esc(k.code) + '">' + k.pct + '%</span>' + (k.way ? ' <small class="faint" title="85% right is full points">Self-Check way</small>' : '') + '</span>' +
        '<button type="button" class="b sm" data-r="hist">Answer history</button><button type="button" class="b sm" data-r="stu" data-code="' + esc(prev ? prev.code : '') + '"' + (prev ? '' : ' disabled') + ' aria-label="Previous student">‹</button><button type="button" class="b sm" data-r="stu" data-code="' + esc(next ? next.code : '') + '"' + (next ? '' : ' disabled') + ' aria-label="Next student">›</button></div></div>';
      h += GR.late(k, RS.data.outOf);
      var cnt = { all: 0, miss: 0, grade: 0 };
      RS.data.items.forEach(function (it) { var c = k.cells[it.id] || ['b']; cnt.all++; if (/[pwb]/.test(c[0])) cnt.miss++; if (c[0] === 'g' || again(k, it)) cnt.grade++; });
      h += '<div class="rs-pills">' + [['all', 'All ' + cnt.all], ['miss', 'Wrong or part (' + cnt.miss + ')'], ['grade', 'To grade (' + cnt.grade + ')']].map(function (p) { return '<button type="button" class="rs-pill' + (RS.sFilter === p[0] ? ' on' : '') + '" data-r="sf" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
      var shown = 0;
      RS.data.items.forEach(function (it) {
        var c = k.cells[it.id] || ['b', 0, ''];
        if (RS.sFilter === 'miss' && !/[pwb]/.test(c[0])) return;
        if (RS.sFilter === 'grade' && c[0] !== 'g' && !again(k, it)) return;
        shown++;
        h += answerBlock(k, it, c);
      });
      if (!shown) h += '<div class="rs-empty">' + (RS.sFilter === 'grade' ? 'Nothing left to grade for ' + esc(k.name) + '.' : 'None.') + '</div>';
      return h + '</section></div>';
    }
    // again: the student corrected this answer after the teacher scored it, so its points are the computer's until he looks
    function again(k, it) { return !!(k.again && k.again[it.id]); }
    function badge(c, k, it) { var s = STATE[c[0]] || STATE.b; return '<span class="rs-badge ' + s[1] + '">' + s[0] + '</span>' + (k && again(k, it) ? ' <span class="rs-badge again" title="The student corrected this answer after you scored it">Changed after you scored it</span>' + (c[0] === 'g' ? '' : ' <button type="button" class="rs-link" data-r="keep" data-key="' + esc(k.code + '|' + it.id) + '">Keep ' + num(c[1]) + (Number(c[1]) === 1 ? ' point' : ' points') + '</button>') : ''); }
    function ptsBox(k, it, c) {
      if (it.unscored) return '<span class="faint">No points</span>';
      if (k.live) return '<span class="faint">' + (c[0] === 'b' ? '-' : num(c[1])) + ' / ' + num(it.of) + '</span>';   // points are given once it is turned in
      var v = c[3] != null ? c[3] : c[0] === 'g' || c[0] === 'b' ? '' : c[1];
      return '<span class="rs-pts"><input type="number" min="0" max="' + it.of + '" step="0.5" value="' + esc(v) + '" placeholder="-" data-pts="' + esc(k.code + '|' + it.id) + '" data-key="' + esc(k.keys && k.keys[it.id] || '') + '" aria-label="Points for ' + esc(k.name) + ' on question ' + it.n + '"' + (c[0] === 'b' ? ' disabled title="No answer"' : '') + '> / ' + num(it.of) + '</span>';
    }
    function answerBlock(k, it, c) {
      var key = k.code + '|' + it.id;
      var h = '<div class="rs-q ' + (STATE[c[0]] || STATE.b)[1] + '" data-block="' + esc(key) + '"><div class="rs-qh"><span><b>Q' + it.n + '</b> · ' + esc(kindWord(it)) + ' · ' + esc(it.q) + '</span><span class="rs-qr">' + GR.tries(k, it) + '<span data-bd="' + esc(key) + '">' + badge(c, k, it) + '</span>' + ptsBox(k, it, c) + '</span></div><div class="rs-qb">';
      h += answerHtml(it, c[2], true, k);
      h += commentHtml(k, it, c[4] || '');
      return h + '</div></div>';
    }
    // A student's answer, drawn for its kind. full: every choice with the right one and theirs marked.
    function answerHtml(it, raw, full, k) {
      if (!String(raw || '').trim()) return '<p class="faint rs-ans">No answer.</p>';
      // a drawing: the picture itself (loaded after the page is drawn, drawLoadPics), and its Drive link
      if (it.kind === 'draw' || it.kind === 'upload') {
        var dk = (k ? k.code : '') + '|' + it.id + '|' + raw, got = RS.pics && RS.pics[dk];
        return '<div class="rs-draw' + (full ? ' full' : '') + '">' + (k ? '<img data-drawing="' + esc(dk) + '" alt="' + esc((k.name || 'The student') + '\'s ' + (it.kind === 'draw' ? 'drawing' : 'picture')) + '"' + (got ? ' src="' + esc(got) + '"' : '') + '>' : '') +
          '<a class="rs-link" href="' + esc(raw) + '" target="_blank" rel="noopener">Open in Drive</a></div>';
      }
      // lab tables and graphs: the table with their numbers, and the graph
      if (window.QTABLES && QTABLES.is(it)) {
        var tm = (k && k.marks && k.marks[it.id]) || null;
        if (!full) return '<span class="rs-ans">' + (tm ? tm.map(function (x) { return x === true || x === 1 ? '✓' : x === 'partial' || x === 2 ? '½' : '✗'; }).join(' ') : esc(QKINDS.words(it, raw)).replace(/\n/g, '; ')) + '</span>';
        return QTABLES.show(it, raw, tm, function (id) { var sc = k && k.cells[id]; return sc ? sc[2] || '' : ''; }).outerHTML + (it.rightText ? '<p class="faint rs-key">What it checks: ' + esc(it.rightText) + '</p>' : '');
      }
      if (it.kind === 'stars') return '<p class="rs-ans rs-text">' + esc(window.QEXTRAS ? QEXTRAS.starsWords(raw) || raw : raw) + '</p>';
      if (it.kind === 'elementword') { var ew = String(raw).split('|'); return '<p class="rs-ans rs-text">' + (esc((ew[0] || '').trim()) || '<span class="faint">blank</span>') + ' = ' + (esc((ew[1] || '').trim()) || '<span class="faint">blank</span>') + '</p>'; }
      if (it.kind === 'boxes') {
        var t0 = '<p class="rs-ans rs-text">' + String(raw).split('|').map(function (x, j) { return '<b>' + (j + 1) + '.</b> ' + (esc(x.trim()) || '<span class="faint">blank</span>'); }).join('&nbsp;&nbsp; ') + '</p>';
        return t0 + (full && it.rightText ? '<p class="faint rs-key">Right answers: ' + esc(it.rightText) + '</p>' : '');
      }
      if ((it.kind === 'choice' || it.kind === 'truefalse') && it.choices) {
        var p = nums(raw.replace(/\s+/g, ',')), right = it.right || [];
        if (!full) return '<span class="rs-ans">' + p.filter(function (n) { return n >= 0; }).map(function (n) { return esc(chWords(it, n)); }).join(', ') + '</span>';
        return it.choices.map(function (t, n) {
          var mine = p.indexOf(n) !== -1, ok = right.indexOf(n) !== -1;
          return '<div class="rs-ch' + (ok ? ' right' : mine ? ' wrong' : '') + '"><span>' + esc(chWords(it, n)) + '</span><span class="faint">' + (ok && mine ? '✓ their answer' : ok ? '✓ right answer' : mine ? '✗ their answer' : '') + '</span></div>';
        }).join('');
      }
      var pl = placesOf(it, raw, k);
      if (pl) {
        if (!full) return '<span class="rs-ans">' + pl.map(function (x) { return x.ok ? '✓' : x.part ? '½' : '✗'; }).join(' ') + '</span>';
        return '<table class="rs-mt">' + pl.map(function (x) {
          return '<tr><td>' + esc(x.name) + '</td><td>→ ' + (x.t ? esc(x.t) : '<span class="faint">blank</span>') + '</td><td class="' + (x.ok ? 'rs-okt' : x.part ? 'rs-part' : 'rs-not') + '">' + (x.ok ? '✓' : (x.part ? '½ partly right' : '✗') + (x.right ? (x.part ? '. All of it: ' : ' right: ') + esc(x.right) : '')) + '</td></tr>';
        }).join('') + '</table>';
      }
      if ((it.kind === 'grid' || it.kind === 'dropdown') && it.choices) {
        var picks = nums(raw), rows = it.kind === 'grid' ? it.rows || [] : picks.map(function (_, j) { return 'Blank ' + (j + 1); });
        var cells = rows.map(function (rw, j) {
          var n = picks[j], ok = it.right && n === it.right[j];
          return '<tr><td>' + esc(rw) + '</td><td>→ ' + (n >= 0 ? esc(it.choices[n] || '') : '<span class="faint">blank</span>') + '</td><td class="' + (ok ? 'rs-okt' : 'rs-not') + '">' + (ok ? '✓' : '✗' + (it.right && it.right[j] >= 0 ? ' right: ' + esc(it.choices[it.right[j]] || '') : '')) + '</td></tr>';
        });
        if (!full) return '<span class="rs-ans">' + picks.map(function (n, j) { return n >= 0 && it.right && n === it.right[j] ? '✓' : '✗'; }).join(' ') + '</span>';
        return '<table class="rs-mt">' + cells.join('') + '</table>';
      }
      var t = '<p class="rs-ans rs-text">' + esc(raw) + '</p>', rub = k && k.rubric && k.rubric[it.id];
      if (rub) t += '<p class="rs-ans qx-rub">' + rub.map(function (x) { return '<span class="qx-chip ' + (x.got >= x.of ? 'ok' : x.got ? 'part' : 'no') + '"><b>' + esc(x.t) + '</b> ' + x.got + '/' + x.of + '</span>'; }).join(' ') + '</p>';
      if (full && it.rightText) t += '<p class="faint rs-key">' + (it.kind === 'typed' ? 'A strong answer: ' : 'Right answer: ') + esc(it.rightText) + '</p>';
      return t;
    }
    // The newer kinds have an answer in each place: [{ name, t: theirs, ok, right }], or null for the other kinds
    function placesOf(it, raw, k) {
      raw = String(raw || '');
      if (/^(match|sort|labeldrag|dragwords)$/.test(it.kind) && it.choices && it.right) {
        var picks = nums(raw);
        return it.right.map(function (r, j) { return { name: it.rows && it.rows[j] || 'Blank ' + (j + 1), t: picks[j] >= 0 ? it.choices[picks[j]] || '' : '', ok: picks[j] >= 0 && sameWord(it, picks[j], r), right: it.choices[r] || '' }; });
      }
      if (it.kind === 'order' && it.items) {
        var ids = raw.split(',').map(function (x) { return x.trim(); }), by = {};
        it.items.forEach(function (x) { by[x.id] = x.t; });
        return it.items.map(function (x, j) { return { name: String(j + 1), t: by[ids[j]] || '', ok: ids[j] === x.id || !!by[ids[j]] && by[ids[j]].toLowerCase() === String(x.t).toLowerCase(), right: x.t }; });
      }
      if (it.kind === 'mixed' && it.parts) {
        var list = [], mk = k && k.marks && k.marks[it.id];
        try { list = JSON.parse(raw); } catch (e) { list = []; }
        if (!Array.isArray(list)) list = [];
        return it.parts.map(function (p, j) {
          var words = function (v) { v = String(v == null ? '' : v); return p.o ? v.split(',').map(function (id) { var o = p.o.filter(function (y) { return y.id === id.trim(); })[0]; return o ? o.t || '(picture)' : ''; }).filter(String).join(' + ') : v; };
          return { name: (j + 1) + '. ' + (PART[p.k] || ''), t: words(list[j]), ok: !!mk && mk[j] === true, part: !!mk && mk[j] === 'partial', right: words(p.right) };
        });
      }
      return null;
    }
    // Two answers in the bank with the same words are the same answer
    function sameWord(it, a, b) { return a === b || !!it.choices[a] && it.choices[a] !== '(picture)' && String(it.choices[a]).toLowerCase() === String(it.choices[b]).toLowerCase(); }
    function commentHtml(k, it, text) {
      if (k.live) return '';
      var key = k.code + '|' + it.id;
      if (RS.open[key] || text) return '<textarea class="rs-cm" rows="' + (text ? 2 : 1) + '" data-cm="' + esc(key) + '" placeholder="A comment ' + esc(k.name.split(' ')[0]) + ' sees with their results" maxlength="1000">' + esc(text) + '</textarea>';
      return '<button type="button" class="rs-link" data-r="cm" data-key="' + esc(key) + '">+ Comment</button>';
    }

    /* Questions: one question, every student */
    function questionsTab() {
      var it = item(RS.qid) || RS.data.items[0];
      if (!it) return '<div class="rs-empty">This assignment has no questions.</div>';
      var h = '<div class="rs-strip">';
      RS.data.items.forEach(function (x) {
        var s = qStats(x);
        h += '<button type="button" class="rs-qbtn ' + (x.unscored || s.pct == null ? 'none' : pctColor(s.pct)) + (x.id === it.id ? ' on' : '') + '" data-r="q" data-q="' + esc(x.id) + '" title="Q' + x.n + ' · ' + esc(kindWord(x)) + (s.pct != null ? ' · ' + s.pct + '%' : '') + (s.g ? ' · ' + s.g + ' to grade' : '') + '">' + x.n + (s.g ? '<i></i>' : '') + '</button>';
      });
      h += '</div>';
      var s = qStats(it);
      h += '<div class="rs-two q"><aside class="rs-side card wide"><div class="faint">Q' + it.n + ' · ' + esc(kindWord(it)) + ' · ' + num(it.of) + ' pt' + (it.of === 1 ? '' : 's') + (it.section ? ' · ' + esc(it.section) : '') + '</div><h3 class="rs-qt">' + esc(it.q) + '</h3>';
      h += '<div class="rs-nums"><div><b>' + (s.pct == null ? '-' : s.pct + '%') + '</b><span>of the points</span></div><div><b>' + (s.graded ? num(s.earned / s.graded) : '-') + ' / ' + num(it.of) + '</b><span>average</span></div><div><b>' + s.n + '</b><span>answered' + (s.b ? ' (' + s.b + ' blank)' : '') + '</span></div></div>';
      var f = GR.first(done(), it);
      if (f) h += '<div class="rs-nums"><div><b>' + (f.pct == null ? '-' : f.pct + '%') + '</b><span>right on the first try</span></div><div><b>' + num(f.checks) + '</b><span>checks used each</span></div></div>';
      h += distHtml(it);
      if (it.rightText && it.kind !== 'choice' && it.kind !== 'truefalse') h += '<p class="faint rs-key">' + (it.kind === 'typed' ? 'A strong answer: ' : 'Right answer: ') + esc(it.rightText) + '</p>';
      if (!it.unscored) h += '<button type="button" class="b sm rs-full" data-r="full" data-q="' + esc(it.id) + '">' + (it.full ? '✓ Everyone has full points · take it back' : 'Give everyone full points') + '</button>';
      h += '</aside><section class="rs-main">';
      var rows = seen(), cnt = { all: rows.length, miss: 0, right: 0, grade: 0 };
      rows.forEach(function (k) { var c = k.cells[it.id] || ['b']; if (/[pwb]/.test(c[0])) cnt.miss++; if (c[0] === 'r') cnt.right++; if (c[0] === 'g' || again(k, it)) cnt.grade++; });
      h += '<div class="rs-pills">' + [['all', 'All ' + cnt.all], ['miss', 'Wrong or part (' + cnt.miss + ')'], ['right', 'Right (' + cnt.right + ')']].concat(it.kind === 'typed' || cnt.grade ? [['grade', 'To grade (' + cnt.grade + ')']] : []).map(function (p) { return '<button type="button" class="rs-pill' + (RS.qFilter === p[0] ? ' on' : '') + '" data-r="qf" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
      h += '<div class="card rs-tbl">';
      var any = 0;
      rows.forEach(function (k) {
        var c = k.cells[it.id] || ['b', 0, ''];
        if (RS.qFilter === 'miss' && !/[pwb]/.test(c[0])) return;
        if (RS.qFilter === 'right' && c[0] !== 'r') return;
        if (RS.qFilter === 'grade' && c[0] !== 'g' && !again(k, it)) return;
        any++;
        h += answerRow(k, it, c);
      });
      if (!any) h += '<div class="rs-empty">' + (rows.length ? 'Nobody here.' : 'Nobody has submitted yet.') + '</div>';
      return h + '</div></section></div>';
    }
    function answerRow(k, it, c) {
      var key = k.code + '|' + it.id, wide = it.kind === 'typed' || it.kind === 'short';
      return '<div class="rs-arow' + (wide ? ' wide' : '') + '" data-block="' + esc(key) + '"><span class="rs-an"><button type="button" class="rs-link plain" data-r="stuGo" data-code="' + esc(k.code) + '">' + esc(k.name) + '</button></span><span class="rs-aa"><span data-bd="' + esc(key) + '">' + badge(c, k, it) + '</span> ' + (k.live ? '<span class="rs-badge read">Working</span> ' : '') + answerHtml(it, c[2], false, k) + ' ' + GR.tries(k, it) + '</span><span class="rs-ap">' + ptsBox(k, it, c) + '</span><span class="rs-ac">' + commentHtml(k, it, c[4] || '') + '</span></div>';
    }
    // How the answers spread: picks per choice, right per row or blank, or the points written answers got
    function distHtml(it) {
      var dn = done(), h = '<div class="rs-dist">';
      var bar = function (label, n, of, cls, note) { return '<div class="rs-dl"><span>' + label + '</span><span class="faint">' + (note || n) + '</span></div><div class="rs-db"><i class="' + cls + '" style="width:' + (of ? n / of * 100 : 0) + '%"></i></div>'; };
      if ((it.kind === 'choice' || it.kind === 'truefalse') && it.choices) {
        var cnt = it.choices.map(function () { return 0; }), tot = 0;
        dn.forEach(function (k) { var c = k.cells[it.id]; if (!c || !c[2]) return; tot++; nums(String(c[2]).replace(/\s+/g, ',')).forEach(function (n) { if (n >= 0 && n < cnt.length) cnt[n]++; }); });
        it.choices.forEach(function (t, n) { var ok = (it.right || []).indexOf(n) !== -1; h += bar(esc(chWords(it, n)) + (ok ? ' ✓' : ''), cnt[n], tot, ok ? 'ok' : 'no', cnt[n] + (cnt[n] === 1 ? ' student' : ' students')); });
        var worst = -1; cnt.forEach(function (v, n) { if ((it.right || []).indexOf(n) === -1 && v && (worst < 0 || v > cnt[worst])) worst = n; });
        if (worst >= 0) h += '<p class="faint">Most common wrong answer: ' + esc(chWords(it, worst)) + ' (' + cnt[worst] + ').</p>';
      } else if (placesOf(it, '', null)) {
        var spots = placesOf(it, '', null);
        spots.forEach(function (sp, j) {
          var ok = 0, tot = 0;
          dn.forEach(function (k) { var c = k.cells[it.id]; if (!c || !c[2]) return; tot++; if ((placesOf(it, c[2], k)[j] || {}).ok) ok++; });
          h += bar(esc(sp.name) + (sp.right ? ' → ' + esc(sp.right) : ''), ok, tot, ok / Math.max(1, tot) >= 0.7 ? 'ok' : ok / Math.max(1, tot) >= 0.5 ? 'half' : 'no', tot ? Math.round(ok / tot * 100) + '% right' : '-');
        });
      } else if ((it.kind === 'grid' || it.kind === 'dropdown') && it.choices && it.right) {
        var labels = it.kind === 'grid' ? it.rows || [] : it.right.map(function (_, j) { return 'Blank ' + (j + 1); });
        labels.forEach(function (rw, j) {
          var ok = 0, tot = 0;
          dn.forEach(function (k) { var c = k.cells[it.id]; if (!c || !c[2]) return; tot++; if (nums(c[2])[j] === it.right[j]) ok++; });
          h += bar(esc(rw) + ' → ' + esc(it.choices[it.right[j]] || ''), ok, tot, ok / Math.max(1, tot) >= 0.7 ? 'ok' : ok / Math.max(1, tot) >= 0.5 ? 'half' : 'no', tot ? Math.round(ok / tot * 100) + '% right' : '-');
        });
      } else if (!it.unscored) {
        var top = Math.max(1, Math.round(it.of)), b = [], tg = 0;
        for (var i = 0; i <= top; i++) b.push(0);
        dn.forEach(function (k) { var c = k.cells[it.id]; if (!c || c[0] === 'b') return; if (c[0] === 'g') { tg++; return; } b[Math.max(0, Math.min(top, Math.round(Number(c[1]) / it.of * top)))]++; });
        var mx = Math.max.apply(null, b.concat([1]));
        h += '<div class="rs-hist">' + b.map(function (v, i) { return '<span title="' + v + ' students"><i style="height:' + (v / mx * 100) + '%" class="' + (i === top ? 'ok' : i === 0 ? 'no' : 'half') + '"></i><small>' + num(i / top * it.of) + '</small></span>'; }).join('') + '</div><p class="faint">Points given' + (tg ? ' · ' + tg + ' still to grade' : '') + '</p>';
      }
      return h + '</div>';
    }

    /* ---------------- doing things ---------------- */
    function go(tab) { if (ctx.setTab) ctx.setTab(tab); }
    // After a change of view, bring the top of the long side into sight if it went above the screen (no jump otherwise).
    function intoView() { var m = node.querySelector('.rs-main') || node; var rc = m.getBoundingClientRect(); if (rc.top < 0) window.scrollBy(0, rc.top - 12); }
    node.addEventListener('click', function (e) {
      e.stopPropagation();
      var t = e.target.closest('[data-r]');
      if (!t || !node.contains(t) || t.disabled) return;
      var r = t.dataset.r;
      if (r === 'reload') { load(false); return; }
      if (r === 'stu' || r === 'stuGo') { if (!t.dataset.code) return; RS.stu = t.dataset.code; if (RS.tab !== 'students') go('students'); else { paintKeep(); intoView(); } return; }
      if (r === 'q') { RS.qid = t.dataset.q; if (RS.tab !== 'questions') go('questions'); else { paintKeep(); } return; }
      if (r === 'hist') { if (ctx.history && kid(RS.stu)) ctx.history(RS.id, kid(RS.stu)); return; }
      if (r === 'toGrade') { var w = done().filter(function (k) { return k.wait; })[0]; if (w) { RS.stu = w.code; RS.sFilter = 'grade'; go('students'); } return; }
      if (r === 'sf') { RS.sFilter = t.dataset.v; paintKeep(); return; }
      if (r === 'qf') { RS.qFilter = t.dataset.v; paintKeep(); return; }
      if (r === 'keep') {
        var kb = node.querySelector('[data-pts="' + t.dataset.key + '"]'), kk = t.dataset.key.split('|'); if (!kb) return;
        kb.value = kid(kk[0]).cells[kk[1]][1]; savePts(kb); return;
      }
      if (r === 'cm') {
        // Opens in place: the box takes the button's spot, so nothing above it moves
        RS.open[t.dataset.key] = true;
        var ta = document.createElement('div'); ta.innerHTML = commentHtml(kid(t.dataset.key.split('|')[0]), item(t.dataset.key.split('|')[1]), '');
        var box = ta.firstChild; t.replaceWith(box); box.focus(); return;
      }
      if (r === 'full') {
        var it = item(t.dataset.q), on = !it.full;
        t.disabled = true; t.textContent = 'Saving...';
        askNow('checkFullAll', { id: RS.id, q: it.id, on: on }).then(function (x) {
          if (!x || !x.ok) { toast('Not saved: ' + problem(x), null, true); t.disabled = false; paintKeep(); return; }
          toast(on ? 'Everyone who answered Q' + it.n + ' has full points.' : 'Full points on Q' + it.n + ' taken back.');
          load(true);
        }, function () { toast('Not saved: ' + problem(null), null, true); t.disabled = false; paintKeep(); });
      }
    });
    ['input', 'keydown', 'keyup'].forEach(function (ev) { node.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter' && e.target.dataset && e.target.dataset.pts) e.target.blur(); }); });
    node.addEventListener('change', function (e) {
      e.stopPropagation();
      var t = e.target;
      if (t.dataset.rch === 'per') { RS.per = t.value; paintKeep(); return; }
      if (t.dataset.rch === 'sort') { RS.sort = t.value; paintKeep(); return; }
      if (t.dataset.pts) savePts(t);
    });
    node.addEventListener('focusout', function (e) {
      var t = e.target;
      if (t.dataset && t.dataset.cm) saveComment(t);
      // a quiet refresh that waited for the box to be left
      setTimeout(function () { var f = document.activeElement; if (RS.waiting && !(f && node.contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))) paintKeep(); }, 0);
    });
    function savePts(t) {
      var key = t.dataset.pts.split('|'), k = kid(key[0]), it = item(key[1]); if (!k || !it) return;
      var c = k.cells[it.id], raw = t.value.trim(), pts = raw === '' ? null : Number(raw);
      if (pts != null && !(pts >= 0 && pts <= it.of)) { toast('Give between 0 and ' + num(it.of) + ' points.', null, true); t.value = c[3] != null ? c[3] : ''; return; }
      t.classList.add('saving');
      askNow('checkTestGrade', { id: RS.id, code: k.code, qid: it.id, pts: pts, key: t.dataset.key || undefined }).then(function (x) {
        t.classList.remove('saving');
        if (x && x.error === 'changed') { t.classList.add('bad'); toast(problem(x), null, true); newAnswer(k.code, it.id); return; }
        if (!x || !x.ok) { t.classList.add('bad'); toast('Not saved: ' + problem(x), null, true); return; }
        t.classList.remove('bad'); t.classList.add('saved'); setTimeout(function () { t.classList.remove('saved'); }, 900);
        if (pts == null) { load(true); return; }
        var was = c[0];
        c[3] = pts; c[1] = pts; c[0] = pts >= it.of ? 'r' : pts > 0 ? 'p' : 'w';
        if (k.again) delete k.again[it.id];
        if (was === 'g') k.wait = Math.max(0, (k.wait || 0) - 1);
        if (typeof x.score === 'number') k.score = x.score;
        var earned = 0, possible = 0;
        RS.data.items.forEach(function (q2) { if (q2.unscored) return; var c2 = k.cells[q2.id]; possible += q2.of; if (c2 && c2[0] !== 'b') earned += Number(c2[1]) || 0; });
        if (possible) k.pct = Math.round(earned / possible * 1000) / 10;
        spots(k, it, c);
      }, function () { t.classList.remove('saving'); t.classList.add('bad'); toast('Not saved: ' + problem(null), null, true); });
    }
    // The student changed this answer since it was drawn: the new one takes its place, even while another box is being typed in
    function newAnswer(code, qid) {
      var id = RS.id, key = code + '|' + qid;
      askNow('checkTestResults', { id: id }).then(function (x) {
        if (id !== RS.id) return;
        if (!x || !x.ok) { toast(problem(x), null, true); return; }
        RS.data = x; RS.at = Date.now();
        var k = kid(code), it = item(qid), c = k && k.cells && k.cells[qid];
        if (it && c) Array.prototype.forEach.call(node.querySelectorAll('[data-block]'), function (e) {
          if (e.dataset.block !== key) return;
          var old = e.querySelector('[data-cm]'), said = old && old === document.activeElement ? old.value : null, tmp = document.createElement('div');
          if (said != null) RS.open[key] = true;
          tmp.innerHTML = e.classList.contains('rs-q') ? answerBlock(k, it, c) : answerRow(k, it, c);
          var now = tmp.firstChild;
          e.replaceWith(now);
          // a comment being typed on it goes on
          if (said != null) { var box = now.querySelector('[data-cm]'); box.value = said; box.focus(); }
        });
        drawLoadPics();
        paintKeep();
      }, function () { toast(problem(null), null, true); });
    }
    // Only the numbers a saved points box changes, in place: nothing is redrawn, nothing moves
    function spots(k, it, c) {
      var key = k.code + '|' + it.id, cls = (STATE[c[0]] || STATE.b)[1];
      Array.prototype.forEach.call(node.querySelectorAll('[data-sc="' + k.code + '"]'), function (e) { e.textContent = num(k.score) + ' / ' + RS.data.outOf; });
      Array.prototype.forEach.call(node.querySelectorAll('[data-sp="' + k.code + '"]'), function (e) { e.textContent = k.pct + '%'; e.className = e.className.replace(/\b(good|mid|low)\b/g, '') + ' ' + pctColor(k.pct); });
      Array.prototype.forEach.call(node.querySelectorAll('[data-bd="' + key + '"]'), function (e) { e.innerHTML = badge(c, k, it); });
      Array.prototype.forEach.call(node.querySelectorAll('[data-block="' + key + '"]'), function (e) { if (e.classList.contains('rs-q')) e.className = 'rs-q ' + cls; });
      Array.prototype.forEach.call(node.querySelectorAll('[data-sw="' + k.code + '"]'), function (e) { if (k.wait) e.textContent = k.wait; else e.remove(); });
    }
    function saveComment(t) {
      var key = t.dataset.cm.split('|'), k = kid(key[0]), it = item(key[1]); if (!k || !it) return;
      var c = k.cells[it.id], text = t.value.trim();
      if (text === (c[4] || '')) { if (!text) { RS.open[t.dataset.cm] = false; } return; }
      t.classList.add('saving');
      askNow('checkTestComment', { id: RS.id, code: k.code, qid: it.id, text: text }).then(function (x) {
        t.classList.remove('saving');
        if (!x || !x.ok) { t.classList.add('bad'); toast('Comment not saved: ' + problem(x), null, true); return; }
        t.classList.remove('bad');
        while (c.length < 4) c.push(c.length === 3 ? null : '');
        c[4] = text;
        toast(text ? 'Comment saved. ' + k.name.split(' ')[0] + ' sees it with their results.' : 'Comment removed.');
      }, function () { t.classList.remove('saving'); t.classList.add('bad'); toast('Comment not saved: ' + problem(null), null, true); });
    }

    /* ---------------- the page puts it in place ---------------- */
    return {
      node: node,
      // spot: the empty element the page drew for these views; a: the assignment; tab: cards | students | questions
      mount: function (spot, a, tab) {
        var fresh = RS.id !== a.id;
        if (fresh) { RS.id = a.id; RS.data = null; RS.err = ''; RS.stu = ''; RS.qid = ''; RS.open = {}; RS.sFilter = 'all'; RS.qFilter = 'all'; RS.per = 'all'; }
        var tabChanged = RS.tab !== tab;
        RS.tab = tab;
        if (node.parentNode !== spot) spot.appendChild(node);
        if (fresh) { load(false); }
        else if (tabChanged) paintKeep();
        else if (!RS.data && !RS.loading) load(false);
        clearInterval(RS.timer);
        RS.timer = setInterval(function () { if (document.hidden || !document.body.contains(node)) return; load(true); }, 60000);
        if (fresh && RS.data == null) paint();
      },
      stop: function () { clearInterval(RS.timer); RS.timer = 0; },
      reload: function () { load(true); }
    };
  };
})();

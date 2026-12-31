/* The question editor (Donny, 2026-12-22: "I want the whole thing to work like Google Docs"; the contract is
   assessments/DESIGN-question-editor.md). The Questions tab of an assignment: the directions, then every question drawn the way
   students see it, with the right answer in green. Clicking one opens it in place; clicking away closes it. One toolbar at
   the top works on whichever box has the cursor.
   assignments-page.js mounts it (window.ASG_EDITOR(ctx).mount(spot, assignment, question)), the way it mounts ASG_RESULTS, and
   keeps the data and the saving: the cells of the Questions tab (setQ, insertQ, dropQ, moveQAt). This file only draws and
   changes cells. The new kinds of question are drawn by question-kinds.js (window.QKINDS), the same as on the student page.
   Each card is redrawn only when its own cells change, and the box with the cursor is never redrawn while the teacher types.
   A row is always looked up by its ID when it is needed: rows are read again after saves. */
(function () {
  'use strict';

  var PIC = 'Picture (Drive or https link)';
  // The kinds in the order of the dropdown: [kind, name, Answer type cell]
  var KINDS = [
    ['written', 'Written answer', ''], ['choice', 'Multiple choice', 'multiple choice'], ['select', 'Multiple select', 'multiple select'],
    ['tf', 'True or false', 'true/false'], ['short', 'One word or number', 'short'], ['drop', 'Dropdown in a sentence', 'dropdown'],
    ['grid', 'Match table', 'grid'], ['match', 'Matching', 'matching'], ['sort', 'Sort into groups', 'sort into groups'],
    ['order', 'Put in order', 'put in order'], ['dragwords', 'Drag words into a sentence', 'drag words'], ['label', 'Label a picture', 'label'],
    ['mixed', 'Mixed answers', 'mixed'], ['draw', 'Drawing', 'draw'], ['note', 'Title and text', 'note']
  ];
  if (window.QE_TABLE) KINDS.splice.apply(KINDS, [KINDS.length - 2, 0].concat(QE_TABLE.KINDS));   // lab tables and graphs: question-table-editor.js
  if (window.QE_EXTRAS) KINDS = KINDS.slice(0, -1).concat(QE_EXTRAS.KINDS, KINDS.slice(-1));   // star games, photos, exact answers ... (question-editor-extras.js)
  // How the list of kinds shows them (every kind is in one group), and a few words where two sound alike
  var KIND_GROUPS = [['Pick an answer', 'choice select tf drop grid areas'], ['Type an answer', 'written short exact elements elementword'], ['Drag, match and label', 'match sort order dragwords label'],
    ['Tables and graphs', 'table trials graph'], ['Pictures, games and more', 'draw upload stars mixed note']];
  // A review game (Classwork that is played) uses only these three; the rest stay in the list, under a heading that says so
  var GAME_KINDS = ['choice', 'select', 'tf'], GAME_GROUPS = [['In the game', GAME_KINDS.join(' ')], ['Not used in a review game', KIND_GROUPS.map(function (g) { return g[1]; }).join(' ').split(' ').filter(function (k) { return GAME_KINDS.indexOf(k) === -1; }).join(' ')]];
  // The kinds a Video Check stops for (assignments-video.js), the same way
  var WATCH_KINDS = window.ASG_VT ? ASG_VT.KINDS : [], WATCH_GROUPS = [['In a Video Check', WATCH_KINDS.join(' ')], ['Not used in a Video Check', KIND_GROUPS.map(function (g) { return g[1]; }).join(' ').split(' ').filter(function (k) { return WATCH_KINDS.indexOf(k) === -1; }).join(' ')]];
  // with a second part, the rest come after the video
  var TWO_GROUPS = [WATCH_GROUPS[0], ['Only after the video', WATCH_GROUPS[1][1]]];
  var AT = window.ASG_VT ? ASG_VT.HEAD : '';   // the column with the time the video stops
  var KIND_MORE = { exact: 'capitals count', elementword: 'like BaCoN' };
  var CELL = { labeldrag: 'drag labels' };
  KINDS.forEach(function (k) { CELL[k[0]] = k[2]; });
  function kindName(k) { k = k === 'drop2' ? 'drop' : k === 'labeldrag' ? 'label' : k === 'look' ? 'graph' : k; var hit = KINDS.filter(function (x) { return x[0] === k; })[0]; return hit ? hit[1] : 'question'; }
  // The kind's name in question-kinds.js and in what students get
  var PUB = { drop: 'dropdown', drop2: 'mixed', match: 'match', sort: 'sort', order: 'order', dragwords: 'dragwords', labeldrag: 'labeldrag', mixed: 'mixed', choice: 'choice', select: 'choice', tf: 'truefalse', grid: 'grid', label: 'boxes', written: 'typed', short: 'short', draw: 'draw', note: 'note', table: 'table', trials: 'trials', graph: 'graph', look: 'note', stars: 'stars', upload: 'upload', exact: 'exact', elements: 'elements', elementword: 'elementword', areas: 'choice' };
  var PARTS = [['number', 'Number box'], ['text', 'Typed words'], ['drop', 'Dropdown'], ['choice', 'Multiple choice'], ['long', 'Written answer']];
  var MAX_WORDS = 20, MAX_CHOICES = 12;
  var UP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ' };
  var DOWN = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' };

  function svg(body, w, h) { return '<svg viewBox="0 0 24 24" width="' + (w || 18) + '" height="' + (h || w || 18) + '" aria-hidden="true">' + body + '</svg>'; }
  function p(d) { return '<path fill="currentColor" d="' + d + '"/>'; }
  var I = {
    grip: svg(p('M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z')),
    left: svg(p('M3 4h18v2H3zm0 5h12v2H3zm0 5h18v2H3zm0 5h12v2H3z')), mid: svg(p('M3 4h18v2H3zm3 5h12v2H6zm-3 5h18v2H3zm3 5h12v2H6z')), right: svg(p('M3 4h18v2H3zm6 5h12v2H9zm-6 5h18v2H3zm6 5h12v2H9z')),
    ul: svg(p('M4 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm0-6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm0 12a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8 19h13v-2H8zm0-6h13v-2H8zm0-8v2h13V5z')),
    ol: svg(p('M2 17h2v.5H3v1h1v.5H2v1h3v-4H2zm1-9h1V4H2v1h1zm-1 3h1.8L2 13.1v.9h3v-1H3.2L5 10.9V10H2zm5-6v2h14V5zm0 14h14v-2H7zm0-6h14v-2H7z')),
    link: svg(p('M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z')),
    pic: svg(p('M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H5V5h14zm-5-7-3 3.7L9 13l-3 4h12z')),
    table: svg(p('M3 4v16h18V4zm7 14H5v-4h5zm0-6H5V8h5zm9 6h-7v-4h7zm0-6h-7V8h7z')),
    undo: svg(p('M12.5 8a9.7 9.7 0 0 0-6.6 2.6L2 7v9h9l-3.6-3.6A8 8 0 0 1 20.2 16l2.3-.8A10.5 10.5 0 0 0 12.5 8z')), redo: svg(p('M18.4 10.6A9.8 9.8 0 0 0 11.5 8 10.5 10.5 0 0 0 1.5 15.2l2.4.8a8 8 0 0 1 12.7-3.6L13 16h9V7z')),
    copy: svg(p('M16 1H4a2 2 0 0 0-2 2v14h2V3h12zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11z')),
    del: svg(p('M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zm2-10h8v10H8zm7.5-5-1-1h-5l-1 1H5v2h14V4z')),
    msg: svg(p('M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 14H5.2L4 17.2V4h16z'), 16), hint: svg(p('M9 21a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1H9zm3-19a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zm2.9 11.1-.9.6V16h-4v-2.3l-.9-.6a5 5 0 1 1 5.8 0z'), 16),
    lay: svg(p('M3 4v16h18V4zm8 14H5V6h6zm8 0h-6V6h6z'), 16), ok: svg(p('M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'), 16), vid: svg(p('M8 5v14l11-7z'), 16)
  };

  window.ASG_EDITOR = function (C) {
    var esc = C.esc, lc = C.lc;
    var root = document.createElement('div'); root.className = 'qe';
    var bar = document.createElement('div'); bar.className = 'qe-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Formatting');
    var col = document.createElement('div'); col.className = 'qe-col';
    var body = document.createElement('div'); body.className = 'qe-vgrid'; body.appendChild(col);
    root.appendChild(bar); root.appendChild(body);
    var E = {};
    // id: the assignment; open: the open card (a question's ID, or 'dir'); stu: Student view; pan: what is open on the card;
    // M: row models of the open kinds; stash: answers whose ___ was taken out; cur: the box with the cursor
    var VB = null, VS = null, VBTN = null;   // a Video Check's small player, its place beside the questions, and the buttons under it
    function reset(id) { E = { id: id, open: null, stu: false, pan: {}, M: {}, stash: {}, asMixed: {}, drop2: {}, tries: {}, fresh: {}, ready: {}, asking: false, undo: [], redo: [], tag: '', tagAt: 0, cur: null, range: null, pop: '', pend: null, nodes: {}, part: null, typing: null }; col.innerHTML = ''; }
    reset('');

    /* ================= the data ================= */
    function A() { return C.find(E.id); }
    function Q() { return C.D(E.id).q; }
    function rows() { var q = Q(); return q ? q.rows : []; }
    function keyOf(r) { return r.id || 'row' + r.row; }
    function rowK(k) { return rows().filter(function (r) { return keyOf(r) === k; })[0] || null; }
    function openRow() { return E.open && E.open !== 'dir' ? rowK(E.open) : null; }
    function get(r, name) { return C.cell(Q(), r, name); }
    function put(r, name, v, wait) { v = String(v == null ? '' : v); if (get(r, name) !== v) C.setQ(E.id, r, name, v, wait); }
    function isX(v) { return /^(x|yes|y|true)$/i.test(String(v || '').trim()); }
    function work() { return C.labelOf(A()) === 'Classwork'; }
    function watch() { return !!window.ASG_VT && C.watchOf(A()); }   // a Video Check: every question can have the time the video stops for it
    function two() { return watch() && C.twoOf(A()); }   // more questions after the video, on a page of their own (SelfCheckPart2.gs)
    function after(r) { return two() && stopT(r) == null; }   // one of those: ordinary Classwork
    function inVid(r) { return watch() && !after(r); }
    function game(r) { return C.gameOf(A()) || (r ? inVid(r) : watch()); }   // hints, writing help, timers, layouts and Can check do nothing in a game or a Video Check: not offered there
    // Students' answers hold choice numbers, so what is in the Sheet keeps its place. Only a question built here just now that nobody
    // could have answered (it was never finished, and students don't get an unfinished question) may still be mixed up.
    function free(id) { return !!E.fresh[id] && !E.ready[id]; }
    function gapsIn(t) { return (C.plain(t).match(/_{3,}/g) || []).length; }
    function gaps(r) { return gapsIn(get(r, 'Question')); }
    function rid(have) { var s; do { s = 'abcdefghjkmnpqrstuvwxyz'.charAt(Math.floor(Math.random() * 23)) + Math.random().toString(36).slice(2, 4); } while (s.length < 3 || (have || []).indexOf(s) !== -1); return s; }
    function one(t) { return String(t || '').replace(/\s*\n\s*/g, ' '); }

    // The kind of a row. 'drop2' = a dropdown question with its own words in every box (kept as mixed, every part a dropdown).
    function kindOf(r) {
      var k = C.kindOf(Q(), r);
      if (k === 'note' && window.QE_TABLE && QE_TABLE.only(get(r, 'Answer type'), get(r, QE_TABLE.CFG))) return 'look';   // a graph students only look at
      if (k === 'mixed' && !E.asMixed[r.id]) { var ps = C.blanks(Q(), r); if (ps.length ? ps.every(function (x) { return x && x.k === 'drop'; }) : E.drop2[r.id]) { E.drop2[r.id] = true; return 'drop2'; } }
      return k;
    }
    function hasGaps(k) { return k === 'drop' || k === 'drop2' || k === 'dragwords' || k === 'mixed'; }
    function byHand(r) { return !inVid(r) && C.byHand(Q(), r); }   // (a Video Check colors every answer; he can change the points in Results)
    function escape() { return !!(C.escapeOf && C.escapeOf(A())); }   // an Escape Room: every question has Check answer, so there is nothing to pick
    function canCheck(r, k) { return !/^(note|look|draw|upload|stars|other)$/.test(k) && !(k === 'written' && byHand(r)); }

    // The kinds and extras of question-editor-extras.js
    var XT = QE_EXTRAS({ esc: esc, get: get, put: put, sub: sub, plus: plus, xBtn: xBtn, keysHtml: keysHtml, gaps: gaps, work: work, choices: choices, saveChoices: saveChoices, pic: function (r) { return picUrl(get(r, PIC).trim()); }, ok: okBtn, hand: function (r) { return byHand(r); }, pan: function () { return E.pan; } });

    /* ---------- answer choices ---------- */
    function choices(r) {
      var out = [], n = C.choiceCount(Q(), r), right = C.rightSet(Q(), r);
      for (var i = 1; i <= n; i++) { var c = C.choiceParts(get(r, 'Choice ' + i)); out.push({ t: c.t, pic: c.pic, fb: get(r, 'Choice ' + i + ' feedback'), right: right.indexOf(i - 1) !== -1 }); }
      return out;
    }
    function saveChoices(r, list, noRight) {
      var n = Math.max(C.choiceCount(Q(), r), list.length), last = 0;
      for (var i = 1; i <= n; i++) {
        var c = list[i - 1] || { t: '', pic: '', fb: '' };
        put(r, 'Choice ' + i, C.choiceJoin(c.t, c.pic), 300);
        put(r, 'Choice ' + i + ' feedback', c.fb || '', 300);
        if (i <= list.length && (c.t.trim() || c.pic)) last = i;
      }
      r = C.rowOf(E.id, r.id) || r;
      r.addIdeas = r.addIdeas || {}; r.addIdeas.Choice = Math.max(0, list.length - last);
      if (noRight) return;
      // The Right choice cell is written only when it doesn't already say the same (it may hold the answer's own words)
      var want = list.map(function (c, k) { return c.right ? k : -1; }).filter(function (x) { return x >= 0; }), ns = want.map(function (x) { return C.numOut(x + 1, list.map(function (c) { return c.t; })); }).join(', ');
      var same = function () { return C.rightSet(Q(), C.rowOf(E.id, r.id) || r).join() === want.join(); };
      if (!same()) put(r, 'Right choice', ns, 300);
    }

    /* ---------- one right answer per place: matching, drag words, drag labels ----------
       rows: [{ l: the words on the left, s: its answer }], ex: the extra answers no row uses. An answer: { t: its words, z: its place
       in the Sheet, old: it was there before }. A new question's answers are mixed up until it is finished, so its key doesn't read
       1, 2, 3; after that nothing in the Sheet changes places and a new answer goes last. */
    function nums(text) { text = String(text || '').trim(); return text ? text.split(text.indexOf('|') !== -1 ? '|' : /[,;]/).map(function (x) { return x.trim(); }) : []; }
    function linesOf(r) { var raw = get(r, 'Grid rows'); return raw.split(raw.indexOf('\n') !== -1 ? '\n' : '|').map(function (x) { return x.trim(); }).filter(String); }
    function srcOf(r, k) {
      var s = [k, get(r, 'Grid rows'), get(r, 'Right choice'), get(r, 'Blanks')], i;
      for (i = 1; i <= 30; i++) s.push(get(r, 'Choice ' + i));
      if (hasGaps(k)) s.push(gaps(r));
      if (k === 'labeldrag') s.push(C.boxes(Q(), r).length);
      return s.join('\u0001');
    }
    function model(r, k, make) {
      var m = E.M[r.id], src = srcOf(r, k);
      if (m && m.src === src) return m;
      m = make(); m.src = src; E.M[r.id] = m;
      return m;
    }
    // A Right choice part -> the choice's place: its number, then its own words. older: dropdown and match table, where a choice that
    // says 10 comes before Choice 10
    function rightAt(txt, words, older) {
      var n = C.numIn(txt, words, !older); if (n !== null && n >= 0 && words[n]) return n;
      n = -1; words.forEach(function (w, k) { if (n === -1 && w && lc(w).trim() === lc(txt)) n = k; });
      return txt ? n : -1;
    }
    function bank(r, k) {
      return model(r, k, function () {
        var words = [], all = [], i, m;
        for (i = 1; i <= 30; i++) words.push(get(r, 'Choice ' + i).trim());
        var slots = words.map(function (w) { if (!w) return null; var s = { t: w, z: all.length, old: true }; all.push(s); return s; });
        var left = k === 'match' ? linesOf(r) : [], n = k === 'match' ? left.length : k === 'dragwords' ? gaps(r) : C.boxes(Q(), r).length, rs = nums(get(r, 'Right choice')), used = [];
        m = { id: r.id, rows: [], ex: [] };
        for (i = 0; i < n; i++) {
          var at = rightAt(rs[i] || '', words), s = at >= 0 ? slots[at] : null;
          if (!s || used.indexOf(s) !== -1) { s = { t: s ? s.t : '', z: all.length }; all.push(s); }
          used.push(s); m.rows.push({ l: left[i] || '', s: s });
        }
        m.ex = all.filter(function (s) { return used.indexOf(s) === -1; });
        if (k === 'match') while (m.rows.length < 2) addPlace(m, '');
        return m;
      });
    }
    function allOf(m) { return m.rows.map(function (x) { return x.s; }).concat(m.ex).sort(function (x, y) { return x.z - y.z; }); }
    // A new thing's place in the Sheet: last, or anywhere while the question is still being built
    function place(list, s, id) { var top = list.reduce(function (n, x) { return Math.max(n, x.z || 0); }, 0); s.z = free(id) ? Math.random() * (top + 1) - 0.5 : top + 1; return s; }
    function remix(list) { list.forEach(function (x) { x.z = Math.random() * list.length; }); }
    function mixIn(m, s) { return place(allOf(m), s, m.id); }
    function addPlace(m, t) { var x = { l: '', s: mixIn(m, { t: t || '' }) }; m.rows.push(x); return x; }
    function saveBank(r, k, m) {
      var list = [], at = {}, idx, keep = k === 'match' ? m.rows.filter(function (x) { return one(x.l).trim(); }) : m.rows;
      var pack = function () {
        list = []; at = {};
        allOf(m).forEach(function (s) { var t = one(s.t).trim(), key = lc(t); if (t && (s.old || !at[key])) { list.push(t); at[key] = at[key] || list.length; } });
        idx = keep.map(function (x) { return at[lc(one(x.s.t).trim())] || 0; });
      };
      pack();
      // 1, 2, 3 would give the key away to anyone who sees the list in the Sheet's order
      if (free(r.id)) for (var g = 0; g < 60 && idx.length > 1 && idx.every(function (x, j) { return x === j + 1; }); g++) { remix(allOf(m)); pack(); }
      var n = Math.max(C.choiceCount(Q(), r), list.length);
      for (var i = 1; i <= n; i++) put(r, 'Choice ' + i, list[i - 1] || '', 500);
      if (k === 'match') put(r, 'Grid rows', keep.map(function (x) { return one(x.l).trim(); }).join('\n'), 500);
      put(r, 'Right choice', idx.some(Boolean) ? idx.map(function (x) { return x || ''; }).join(', ') : '', 500);
      if (idx.length && idx.every(Boolean) && list.length >= (k === 'match' ? 2 : 1)) E.ready[r.id] = true;   // students can get it now
      m.src = srcOf(C.rowOf(E.id, r.id) || r, k); E.M[r.id] = m;
    }

    /* ---------- sort into groups ---------- */
    function sorts(r) {
      return model(r, 'sort', function () {
        var g = [], n = C.choiceCount(Q(), r), names = [], rs = nums(get(r, 'Right choice'));
        for (var i = 1; i <= n; i++) { names.push(get(r, 'Choice ' + i)); g.push({ t: names[i - 1] }); }
        return { groups: g, cards: linesOf(r).map(function (t, j) { return { t: t, z: j, g: Math.max(0, rightAt(rs[j] || '', names)) }; }) };
      });
    }
    function saveSort(r, m) {
      var keep, pick = function () { keep = m.cards.filter(function (c) { return one(c.t).trim(); }).sort(function (x, y) { return x.z - y.z; }); }, n = Math.max(C.choiceCount(Q(), r), m.groups.length), last = 0, i;
      pick();
      var inOrder = function () { return keep.every(function (c, j) { return !j || c.g >= keep[j - 1].g; }); };
      if (free(r.id) && keep.length > 2 && keep.some(function (c) { return c.g !== keep[0].g; })) for (var g = 0; g < 60 && inOrder(); g++) { remix(m.cards); pick(); }
      for (i = 1; i <= n; i++) { var t = m.groups[i - 1] ? one(m.groups[i - 1].t) : ''; put(r, 'Choice ' + i, t, 500); if (t.trim()) last = i; }
      r = C.rowOf(E.id, r.id) || r;
      r.addIdeas = r.addIdeas || {}; r.addIdeas.Choice = Math.max(0, m.groups.length - last);
      put(r, 'Grid rows', keep.map(function (c) { return one(c.t).trim(); }).join('\n'), 500);
      put(r, 'Right choice', keep.map(function (c) { return c.g + 1; }).join(', '), 500);
      if (keep.length && m.groups.filter(function (x) { return one(x.t).trim(); }).length > 1) E.ready[r.id] = true;
      m.src = srcOf(C.rowOf(E.id, r.id) || r, 'sort'); E.M[r.id] = m;
    }

    /* ---------- match table ---------- */
    function grid(r) {
      return model(r, 'grid', function () {
        var heads = [], n = C.choiceCount(Q(), r), rs = nums(get(r, 'Right choice'));
        for (var i = 1; i <= n; i++) heads.push(get(r, 'Choice ' + i));
        var rw = linesOf(r).map(function (t, j) { var at = rightAt(rs[j] || '', heads, true); if (at === -1 && /^[tf]$/i.test(rs[j] || '')) heads.forEach(function (h, k) { if (at === -1 && lc(h).charAt(0) === lc(rs[j])) at = k; }); return { t: t, g: at }; });
        while (rw.length < 2) rw.push({ t: '', g: -1 });
        return { heads: heads, rows: rw };
      });
    }
    function saveGrid(r, m) {
      var keep = m.rows.filter(function (x) { return one(x.t).trim(); }), n = Math.max(C.choiceCount(Q(), r), m.heads.length), last = 0;
      for (var i = 1; i <= n; i++) { put(r, 'Choice ' + i, m.heads[i - 1] || '', 500); if (String(m.heads[i - 1] || '').trim()) last = i; }
      r = C.rowOf(E.id, r.id) || r;
      r.addIdeas = r.addIdeas || {}; r.addIdeas.Choice = Math.max(0, m.heads.length - last);
      put(r, 'Grid rows', keep.map(function (x) { return one(x.t).trim(); }).join('\n'), 500);
      put(r, 'Right choice', keep.some(function (x) { return x.g >= 0; }) ? keep.map(function (x) { return x.g >= 0 ? C.numOut(x.g + 1, m.heads) : ''; }).join(', ') : '', 500);
      m.src = srcOf(C.rowOf(E.id, r.id) || r, 'grid'); E.M[r.id] = m;
    }

    /* ---------- put in order ---------- */
    function steps(r) {
      return model(r, 'order', function () {
        var b = C.blanks(Q(), r).filter(function (x) { return x && x.id && !x.k; }).map(function (x) { return { id: String(x.id), t: String(x.t || '') }; }), have = b.map(function (x) { return x.id; });
        // typed in the Sheet with no IDs: the ones the grader made for them (students' answers hold those)
        var made = r.orderIds || [];
        if (!b.length) b = linesOf(r).map(function (t, j) { var id = made[j] && have.indexOf(made[j]) === -1 ? String(made[j]) : rid(have); have.push(id); return { id: id, t: t }; });
        while (b.length < 3) { var d = rid(have); have.push(d); b.push({ id: d, t: '' }); }
        return { items: b };
      });
    }
    function saveSteps(r, m) {
      var keep = m.items.filter(function (x) { return x.t.trim(); }).map(function (x) { return { id: x.id, t: one(x.t).trim() }; });
      put(r, 'Blanks', keep.length ? JSON.stringify(keep) : '', 500);
      m.src = srcOf(C.rowOf(E.id, r.id) || r, 'order'); E.M[r.id] = m;
    }

    /* ---------- an answer at each ___ (Blanks) ---------- */
    function opts(n) { var o = [], have = []; for (var i = 0; i < n; i++) { have.push(rid(have)); o.push({ id: have[i], t: '' }); } return o; }
    function newPart(k) {
      if (k === 'number') return { k: k, a: '', tol: 0 };
      if (k === 'drop') return { k: k, o: opts(3), r: '' };
      if (k === 'choice') return { k: k, o: opts(4), r: [], multi: false };
      if (k === 'long') return { k: k, keys: [''], min: 0 };
      return { k: 'text', keys: '' };
    }
    function parts(r) {
      return model(r, 'mixed', function () {
        var ps = C.blanks(Q(), r).filter(function (x) { return x && x.k; }), n = gaps(r), all = kindOf(r) === 'drop2';
        ps.forEach(function (x) { if (/^(drop|choice)$/.test(x.k)) { x.o = Array.isArray(x.o) ? x.o : []; while (x.o.length < 2) x.o.push({ id: rid(x.o.map(function (o) { return o.id; })), t: '' }); if (x.k === 'choice' && !Array.isArray(x.r)) x.r = x.r ? [x.r] : []; } if (x.k === 'long' && !(Array.isArray(x.keys) && x.keys.length)) x.keys = ['']; });
        while (ps.length < n) ps.push(newPart(all ? 'drop' : 'text'));
        return { ps: ps.slice(0, Math.max(n, 0)) };
      });
    }
    // Choices with nothing in them stay on the card and out of the Sheet
    function saveParts(r, m) {
      put(r, 'Blanks', m.ps.length ? JSON.stringify(m.ps.map(function (x) {
        if (!x.o) return x;
        var y = {}; Object.keys(x).forEach(function (k) { y[k] = x[k]; });
        y.o = x.o.filter(function (o) { return String(o.t || '').trim() || o.img; });
        var ids = y.o.map(function (o) { return o.id; });
        y.r = Array.isArray(x.r) ? x.r.filter(function (id) { return ids.indexOf(id) !== -1; }) : ids.indexOf(x.r) !== -1 ? x.r : '';
        return y;
      })) : '', 500);
      m.src = srcOf(C.rowOf(E.id, r.id) || r, 'mixed'); E.M[r.id] = m; }
    // Dropdown with the same words in every box: the right word of each box (Right choice: 2, 1)
    function drops(r) {
      var words = [], n = C.choiceCount(Q(), r), rs = nums(get(r, 'Right choice')), right = [];
      for (var i = 1; i <= n; i++) words.push(get(r, 'Choice ' + i));
      for (i = 0; i < gaps(r); i++) right.push(rightAt(rs[i] || '', words, true));
      return { words: words, right: right };
    }
    function saveDrops(r, right) { put(r, 'Right choice', right.some(function (x) { return x >= 0; }) ? right.map(function (x) { return x >= 0 ? C.numOut(x + 1, drops(C.rowOf(E.id, r.id) || r).words) : ''; }).join(', ') : '', 300); }
    function saveWords(r, words) {
      var n = Math.max(C.choiceCount(Q(), r), words.length), last = 0;
      for (var i = 1; i <= n; i++) { put(r, 'Choice ' + i, words[i - 1] || '', 300); if (String(words[i - 1] || '').trim()) last = i; }
      r = C.rowOf(E.id, r.id) || r; r.addIdeas = r.addIdeas || {}; r.addIdeas.Choice = Math.max(0, words.length - last);
    }

    // The ___ in the question changed from was to now while the cursor sat after c of them: every ___ keeps its answer. What a deleted
    // ___ held waits in the stash, so cutting it and pasting it somewhere else (or typing it again) brings it back.
    function gapsMoved(r, k, was, now, c) {
      if (was === now) return;
      var end = Math.min(Math.max(0, now - c), was), start = Math.min(c, was - end), st = E.stash[r.id] = E.stash[r.id] || [], part = E.part, m, list, out;
      if (k === 'drop') list = (m = { right: E.dropWas || [] }).right; else if (k === 'dragwords') list = (m = E.bankWas).rows; else list = (m = E.partsWas).ps;
      list = list.slice(0, was); while (list.length < was) list.push(k === 'drop' ? -1 : k === 'dragwords' ? addPlace(m, '') : newPart('text'));
      var gone = list.slice(start, was - end), need = now - start - end, back = part ? [] : st.splice(Math.max(0, st.length - need), need).filter(function (x) { return x.k === k; }).map(function (x) { return x.v; });
      gone.forEach(function (v) { st.push({ k: k, v: v }); });
      if (st.length > 30) st.splice(0, st.length - 30);
      while (back.length < need) back.push(k === 'drop' ? -1 : k === 'dragwords' ? { l: '', s: mixIn(m, { t: '' }) } : part ? part : newPart(k === 'drop2' ? 'drop' : 'text'));
      E.part = null;
      if (k !== 'dragwords') XT.gapsMoved(r, was, now, start, end);
      out = list.slice(0, start).concat(back, list.slice(was - end));
      if (k === 'drop') saveDrops(r, out);
      else if (k === 'dragwords') { m.rows = out; saveBank(r, k, m); }
      else { m.ps = out; saveParts(r, m); }
    }
    // Read before the question's words change, so gapsMoved knows what was at each ___
    function gapsWere(r, k) { if (k === 'drop') E.dropWas = drops(r).right; else if (k === 'dragwords') E.bankWas = bank(r, k); else E.partsWas = parts(r); }

    /* ================= undo ================= */
    function snap() {
      var f = curBox() ? E.cur.dataset.f : null, c0 = /^t:/.test(E.tag) && E.c0 >= 0 ? E.c0 : -1;
      return { rows: rows().map(function (r) { var c = {}; Object.keys(r.cells).forEach(function (k) { c[k] = r.cells[k]; }); return { id: r.id, cells: c }; }), intro: C.sv(E.id, 'intro'), open: E.open, pend: E.pend ? { name: E.pend.name, after: E.pend.after } : null,
        asMixed: JSON.parse(JSON.stringify(E.asMixed)), f: f, c: f ? c0 >= 0 ? c0 : caret(E.cur) : -1 };
    }
    // Call before a change. The same tag again soon (typing in one box) is one step.
    function before(tag) {
      var now = Date.now();
      if (tag && tag === E.tag && now - E.tagAt < 1500) { E.tagAt = now; return; }
      E.tag = tag || ''; E.tagAt = now;
      E.undo.push(snap()); if (E.undo.length > 100) E.undo.shift();
      E.redo = [];
    }
    function step(from, to) {
      if (!from.length || E.stu) return;
      to.push(snap());
      var s = from.pop(), want = {}, idH = C.hd(Q(), 'ID');
      E.tag = ''; E.M = {}; E.stash = {}; E.fresh = {}; E.asMixed = s.asMixed; E.pend = s.pend;
      s.rows.forEach(function (x) { want[x.id] = 1; });
      rows().slice().forEach(function (r) { if (r.id && !want[r.id]) C.dropQ(E.id, r); });
      s.rows.forEach(function (x, i) {
        if (!x.id) return;
        var r = C.rowOf(E.id, x.id);
        if (!r) { C.insertQ(E.id, x.cells, i); return; }
        var names = Object.keys(x.cells); Object.keys(r.cells).forEach(function (k) { if (names.indexOf(k) === -1) names.push(k); });
        names.forEach(function (h) { if (h === idH) return; var v = x.cells[h] == null ? '' : String(x.cells[h]); if (String(r.cells[h] == null ? '' : r.cells[h]) !== v) { C.setQ(E.id, r, h, v, 300); r = C.rowOf(E.id, x.id) || r; } });
      });
      // the order: one question moved is one move
      var ids = s.rows.map(function (x) { return x.id; }).filter(Boolean), cur = function () { return rows().map(function (r) { return r.id; }); };
      for (var g = 0; g < 200; g++) {
        var c = cur(), i = 0; while (i < ids.length && c[i] === ids[i]) i++;
        if (i >= ids.length) break;
        var far = ids.indexOf(c[i]), only = c.slice(); only.splice(i, 1); only.splice(far, 0, c[i]);
        // the one at i belongs further down and that alone fixes it, or the one that belongs at i comes up
        if (far > i && only.join() === ids.join()) C.shiftQ(E.id, C.rowOf(E.id, c[i]), C.rowOf(E.id, c[far]), true);
        else if (c.indexOf(ids[i]) !== -1) C.shiftQ(E.id, C.rowOf(E.id, ids[i]), C.rowOf(E.id, c[i]), false);
        else break;
      }
      if (s.intro !== undefined && s.intro !== C.sv(E.id, 'intro')) C.setS(E.id, { intro: s.intro });
      var k = s.open && (s.open === 'dir' || rowK(s.open)) ? s.open : null;
      if (k !== E.open) { E.open = k; E.pan = k && k !== 'dir' ? panels(rowK(k)) : {}; C.address(k); }
      E.cur = null;
      sync();
      if (k && s.f) focusF(s.f, s.c, true);
      var n = k && E.nodes['q|' + k] || (k === 'dir' && E.nodes.dir); if (n) seen(n);
      headSoon();
    }
    function undo() { step(E.undo, E.redo); paintBar(); }
    // The Undo in a message: only the change the message is about, never a newer one
    function undoThis() {
      var last = E.undo[E.undo.length - 1];
      return function () { if (E.undo[E.undo.length - 1] === last) undo(); else C.toast('You changed something else after that, so nothing was undone. The Undo arrow in the tool bar goes back one step at a time.'); };
    }
    function redo() { step(E.redo, E.undo); paintBar(); }
    var headTimer = 0;
    function headSoon() { clearTimeout(headTimer); headTimer = setTimeout(function () { C.render(); }, 250); }
    // A change that isn't typing: remembered for Undo, made, and drawn
    function change(fn, tag) { before(tag); fn(); sync(); headSoon(); }

    /* ================= the cursor ================= */
    // Letters before the cursor in a box, and putting it back there
    function caret(el) {
      if (!el.isContentEditable) { try { return el.selectionEnd == null ? -1 : el.selectionEnd; } catch (e) { return -1; } }
      var s = window.getSelection();
      if (!s || !s.rangeCount || !el.contains(s.focusNode)) return -1;
      var g = document.createRange(); g.setStart(el, 0);
      try { g.setEnd(s.focusNode, s.focusOffset); } catch (e) { return -1; }
      return g.toString().length;
    }
    function spotAt(el, n) {
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t, last = null;
      while ((t = w.nextNode())) { last = t; if (n <= t.nodeValue.length) return [t, n]; n -= t.nodeValue.length; }
      return last ? [last, last.nodeValue.length] : [el, el.childNodes.length];
    }
    function setCaret(el, n) {
      if (!el.isContentEditable) { try { if (el.type !== 'number') { var L = el.value.length; n = n < 0 ? L : Math.min(n, L); el.setSelectionRange(n, n); } } catch (e) { /* not a text box */ } return; }
      var sp = n < 0 ? spotAt(el, 1e9) : spotAt(el, n), g = document.createRange(); g.setStart(sp[0], sp[1]); g.collapse(true);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(g);
    }
    // How many ___ come before the cursor. The box's lines are kept apart: a ___ at the end of one line and one at the start of the
    // next are two. (-1: the cursor isn't there)
    function gapsBefore(el) {
      var s = window.getSelection(); if (!s || !s.rangeCount || !el.contains(s.focusNode)) return -1;
      var g = document.createRange(), d = document.createElement('div'); g.setStart(el, 0);
      try { g.setEnd(s.focusNode, s.focusOffset); } catch (e) { return -1; }
      d.appendChild(g.cloneContents());
      return gapsIn(C.richValue(d));
    }
    function boxF(f) { return root.querySelector('.open [data-f="' + CSS.escape(f) + '"], .qe-strip [data-f="' + CSS.escape(f) + '"]'); }
    // all: select what is in it (a new question's words, so typing replaces them)
    function focusF(f, n, quiet, all) {
      var el = boxF(f);
      if (!el) return false;
      el.focus({ preventScroll: true });
      if (all) { if (el.isContentEditable) { var g = document.createRange(); g.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(g); } else if (el.select) el.select(); }
      else setCaret(el, n == null ? -1 : n);
      if (!quiet) seen(el);
      return true;
    }
    function roll(d) { window.scrollBy({ top: d, behavior: 'instant' }); }   // the site glides when it scrolls; the editor must not
    function topEdge() { return bar.getBoundingClientRect().bottom + 8; }
    // On screen, under the toolbar: scrolls only when it isn't
    function seen(el) {
      var rc = el.getBoundingClientRect(), t = topEdge(), h = window.innerHeight;
      if (rc.top < t) roll(rc.top - t);
      else if (rc.bottom > h - 16) roll(Math.min(rc.top - t, rc.bottom - h + 16));
    }

    /* ================= a question as students get it ================= */
    function picUrl(v, w) { v = String(v || '').trim(); return /^\//.test(v) ? v : C.picSrc(v, w || 800); }
    function mix(list, seed) {   // the same mixed-up order every time
      var h = function (s) { var x = 5381; for (var i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0; return x; };
      return list.slice().sort(function (a, b) { return h(seed + a.id) - h(seed + b.id); });
    }
    /* ---------- lab tables and graphs (question-table-editor.js) ---------- */
    function isTb(k) { return k === 'table' || k === 'trials' || k === 'graph' || k === 'look'; }
    // What another question has that a graph or a copy of a table can use, or null
    function shapeOf(r) {
      var k = kindOf(r), t = k === 'table' || k === 'trials' ? QE_TABLE.item(get(r, QE_TABLE.CFG)).table : null;
      if (t) return { kind: k, cols: t.cols, rows: t.rows, lab: t.lab };
      if (k === 'label') return { kind: 'boxes', n: C.boxes(Q(), r).length };
      if (k === 'mixed' || k === 'drop2') return { kind: 'mixed', n: parts(r).ps.length };
      return k === 'short' ? { kind: 'one', n: 1 } : null;
    }
    function rowFrom(v) { v = String(v || '').trim(); return rows().filter(function (x) { return x.id && x.id === v; })[0] || (/^\d{1,3}$/.test(v) ? rows()[v - 1] : null) || null; }
    function ties(r, it) {   // the questions this one draws from: it.show and it.srcs
      var add = function (v) { var s = rowFrom(v), sh = s && s !== r ? shapeOf(s) : null; if (!sh) return ''; (it.srcs = it.srcs || {})[s.id] = sh; return s.id; };
      if (!window.QE_TABLE) return it;
      if (it.graph) it.graph.lines.forEach(function (L) { L.from = add(L.from) || L.from; });
      if (get(r, QE_TABLE.SHOW).trim()) { var v = add(get(r, QE_TABLE.SHOW)); if (v && it.srcs[v].rows) it.show = v; }
      return it;
    }
    function tbCtx(key, c) {
      c.answer = function (id) { var s = rowK(id); if (!key || !s) return E.tries[id] || ''; return itemOf(s, kindOf(s)).key || ''; };
      c.no = function (id) { var s = rowK(id); return s && C.kindOf(Q(), s) !== 'note' ? C.num1(Q(), s) : 0; };
      return c;
    }
    // A try in Student view shows in the graphs and copies that use it
    function tied(id) { var hit = false; rows().forEach(function (r) { var it = ties(r, r2it(r)), n = E.nodes['q|' + keyOf(r)]; if (it.srcs && it.srcs[id] && n && r.id !== id) { n._sig = null; hit = true; } }); if (hit) sync(); }
    function r2it(r) { return isTb(kindOf(r)) ? QE_TABLE.item(get(r, QE_TABLE.CFG)) : {}; }
    // What question-table-editor.js works with
    function TB(r, k) {
      var i = rows().indexOf(r), id = r.id, now = function () { return C.rowOf(E.id, id) || r; };
      var say = function (x) { return C.plain(get(x, 'Question')).replace(/\s+/g, ' ').trim().slice(0, 60) || 'No question typed yet'; };
      return { r: r, id: id, nth: i + 1, kind: k, cfg: get(r, QE_TABLE.CFG), get: function (n) { return get(now(), n); }, put: function (n, v) { put(now(), n, v, 300); }, now: function () { return get(now(), QE_TABLE.CFG); }, again: function () { return TB(now(), k); },
        others: function () { return rows().slice(0, i).map(function (x, j) { return { id: x.id, nth: j + 1, num: C.num1(Q(), x), q: say(x), shape: x.id ? shapeOf(x) : null }; }).filter(function (x) { return x.shape; }); },
        graphs: function () { return rows().filter(function (x) { return kindOf(x) === 'graph' || kindOf(x) === 'look'; }).map(function (x) { return { cfg: get(x, QE_TABLE.CFG), put: function (v) { put(x, QE_TABLE.CFG, v, 300); } }; }); },
        esc: esc, keys: keysHtml, x: xBtn, plus: plus, sub: sub, change: change, sure: sure, focus: focusF };
    }

    // What the student page gets (the pub fields), and .key, the right answer as an answer
    function itemOf(r, k) {
      var it = { id: r.id, q: get(r, 'Question'), kind: PUB[k] || 'typed' }, i, v, map = {}, m;
      v = get(r, PIC).trim(); if (v) { it.img = picUrl(v); it.imgCaption = get(r, 'Picture caption'); }
      v = lc(get(r, 'Picture place')).trim(); if (/^(right|above|below)$/.test(v)) it.imgAt = v;
      if (get(r, 'Side panel').trim()) it.side = get(r, 'Side panel');
      if (get(r, 'Side video').trim()) it.sideVideo = get(r, 'Side video').trim();
      v = Number(get(r, 'Side width')); if (v >= 30 && v <= 70) it.sideW = v;
      v = Number(get(r, 'Choice layout')); if (v >= 1 && v <= 4) it.cols = v;
      if (/^(drop|dragwords|labeldrag|match|sort)$/.test(k)) {
        it.choices = [];
        for (i = 1; i <= 30; i++) { v = get(r, 'Choice ' + i); if (v.trim()) { it.choices.push({ t: C.choiceParts(v).t, img: C.choiceParts(v).pic ? picUrl(C.choiceParts(v).pic, 300) : undefined }); map[i] = it.choices.length; } }
        if (k === 'sort') { m = sorts(r); it.grid = []; it.key = []; m.cards.forEach(function (c) { if (c.t.trim()) { it.grid.push(c.t); it.key.push(map[c.g + 1] || ''); } }); it.key = it.key.join(','); }
        else if (k === 'drop') { it.blanks = gaps(r); it.key = drops(r).right.map(function (x) { return map[x + 1] || ''; }).join(','); }
        else {
          m = bank(r, k); var rs = nums(get(r, 'Right choice')), ws = []; for (i = 1; i <= 30; i++) ws.push(get(r, 'Choice ' + i));
          if (k === 'match') it.grid = linesOf(r);
          if (k === 'labeldrag') it.boxes = C.boxes(Q(), r);
          it.blanks = m.rows.length;
          var kv = (k === 'match' ? it.grid : m.rows).map(function (_, j) { return map[rightAt(rs[j] || '', ws) + 1] || ''; });
          if (kv.some(function (x, j) { return x && kv.indexOf(x) !== j; })) it.reuse = true;
          it.key = kv.join(',');
        }
      }
      if (k === 'areas') { it.areas = XT.areas(r); if (!it.areas.length) delete it.areas; }
      if (isTb(k)) {
        m = QE_TABLE.item(get(r, QE_TABLE.CFG)); it.table = m.table; it.graph = m.graph;
        if (k !== 'look' && !m.error) { v = {}; QTABLES.labels(it).forEach(function (x, j) { v[x[0]] = get(r, 'Idea ' + (j + 1) + ' key words').trim(); }); it.key = Object.keys(v).some(function (x) { return v[x]; }) ? JSON.stringify(v) : ''; }
      }
      ties(r, it);
      if (k === 'label') it.boxes = C.boxes(Q(), r);
      if (k === 'order') { m = steps(r); var its = m.items.filter(function (x) { return x.t.trim(); }); it.key = its.map(function (x) { return x.id; }).join(','); it.items = mix(its, r.id); }
      if (k === 'mixed' || k === 'drop2') {
        m = parts(r);
        it.parts = m.ps.map(function (x) { var o = { k: x.k }; if (x.o) o.o = x.o.filter(function (y) { return String(y.t || '').trim() || y.img; }).map(function (y) { return { id: y.id, t: y.t || '', img: y.img ? picUrl(y.img, 300) : undefined }; }); if (x.multi) o.multi = true; if (x.min) o.min = x.min; return o; });
        it.key = JSON.stringify(m.ps.map(function (x) { return x.k === 'number' ? String(x.a || '') : x.k === 'text' ? String(x.keys || '').split(/[|,;]/)[0].trim() : x.k === 'long' ? 'Students write here' : (Array.isArray(x.r) ? x.r : [x.r]).filter(Boolean).join(','); }));
      }
      return it;
    }
    function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
    function pts(r) { var n = C.points(Q(), r); return n === 1 ? '1 point' : C.num(n) + ' points'; }
    function letter(i) { return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.charAt(i); }
    // The answers part of a card. key: the right answer shows in green (Edit); otherwise it can be tried (Student view).
    function answers(r, k, it, key) {
      var area = el('div', 'qe-ans'), mine = E.tries[r.id] || '', i, h = '', xl = XT.look(r, k, key, mine);
      if (xl != null) { area.innerHTML = xl; return area; }
      if (k === 'areas') {
        if (!it.img || !it.areas || !window.QKINDS) { area.innerHTML = (it.img ? '<img class="qe-dpic" src="' + esc(it.img) + '" alt="">' : '') + '<div class="qe-soft">' + (it.img ? 'No areas on the picture yet' : 'The picture students click goes here') + '</div>'; return area; }
        var ar = choices(r), got1 = function () { return (E.tries[r.id] || '').split(',').filter(String); };
        area.appendChild(QKINDS.areas(it, key ? { key: true, is: function (x) { return !!(ar[x - 1] && ar[x - 1].right); } } : { is: function (x) { return got1().indexOf(String(x)) !== -1; }, pick: function (x) { var l = got1(), at = l.indexOf(String(x)); if (at === -1) l.push(String(x)); else l.splice(at, 1); E.tries[r.id] = l.join(','); } }));
        if (!key) area.insertAdjacentHTML('beforeend', '<p class="qe-tip">Students click every right area.</p>');
        return area;
      }
      if (window.QKINDS && QKINDS.draw[it.kind]) {
        var ready = it.kind === 'mixed' ? it.parts.length : it.kind === 'order' ? it.items.length : it.kind === 'match' || it.kind === 'sort' ? it.grid.length && it.choices.length : it.kind === 'labeldrag' ? it.img && it.boxes.length : isTb(k) ? it.table || it.graph && it.srcs : it.blanks;
        if (!ready) { area.innerHTML = '<div class="qe-soft">' + kindName(k) + ': nothing to show yet' + (key ? '. Click to finish it.' : '.') + '</div>'; return area; }
        try {
          QKINDS.draw[it.kind](it, area, tbCtx(key, { get: function () { return key ? it.key : E.tries[r.id] || ''; }, set: function (s) { if (!key) { E.tries[r.id] = s; tied(r.id); } }, readOnly: !!key, marks: null, seed: r.id, spell: function () {}, say: function () {}, big: function () {} }));
          if (key) area.classList.add('qe-keyed');
          return area;
        } catch (e) { area.innerHTML = ''; }
      }
      if (PUB[k] && /^(match|sort|order|dragwords|labeldrag|mixed|drop|drop2)$/.test(k)) { area.innerHTML = '<div class="qe-soft">' + esc(kindName(k)) + '</div>'; return area; }   // question-kinds.js did not load
      if (k === 'choice' || k === 'select') {
        var cs = choices(r).map(function (c, j) { c.n = j; return c; }).filter(function (c) { return key || c.t.trim() || c.pic; }), allPic = cs.length && cs.every(function (c) { return c.pic; }), n = it.cols || (allPic ? (inVid(r) ? Math.min(2, cs.length) : cs.length === 4 ? 4 : Math.min(3, cs.length)) : 1), got = mine.split(',');
        h = '<div class="qe-chs" style="--c:' + n + '">';
        cs.forEach(function (c, j) {
          var on = key ? c.right : got.indexOf(String(c.n)) !== -1;
          h += '<' + (key ? 'div' : 'button type="button" data-try="' + c.n + '"') + ' class="qe-ch' + (on ? key ? ' right' : ' mine' : '') + '"><span class="qe-lt' + (k === 'select' ? ' sq' : '') + '">' + letter(j) + '</span><span class="qe-ct">' + (c.pic ? '<img src="' + esc(picUrl(c.pic, 400)) + '" alt="">' : '') + '<span data-f="ch:' + (c.n + 1) + '">' + (c.t ? esc(c.t) : c.pic ? '' : '<span class="qe-ph">Choice ' + letter(j) + '</span>') + '</span></span></' + (key ? 'div' : 'button') + '>';
        });
        h += '</div>' + (k === 'select' ? '<p class="qe-tip">Students pick every right answer.</p>' : '');
      } else if (k === 'tf') {
        var tv = tfOf(r);
        h = '<div class="qe-chs">' + ['True', 'False'].map(function (t, j) { var on = key ? tv === j : mine === String(j); return '<' + (key ? 'div' : 'button type="button" data-try="' + j + '"') + ' class="qe-ch' + (on ? key ? ' right' : ' mine' : '') + '"><span class="qe-lt">' + letter(j) + '</span><span class="qe-ct">' + t + '</span></' + (key ? 'div' : 'button') + '>'; }).join('') + '</div>';
      } else if (k === 'grid') {
        var g = grid(r);
        h = '<div class="qe-scroll"><table class="qe-grid"><thead><tr><th></th>' + g.heads.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>';
        var gm = mine.split(',');
        g.rows.forEach(function (x, j) { if (!x.t.trim() && !key) return; h += '<tr><th>' + (esc(x.t) || '<span class="qe-ph">Row ' + (j + 1) + '</span>') + '</th>' + g.heads.map(function (_, c) { var on = key ? x.g === c : gm[j] === String(c + 1); return '<td>' + (key ? '<span class="qe-dot' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>' : '<button type="button" class="qe-dot' + (on ? ' mine' : '') + '" data-tryg="' + j + ':' + (c + 1) + '" aria-label="' + esc(x.t + ', ' + g.heads[c]) + '" aria-pressed="' + on + '"></button>') + '</td>'; }).join('') + '</tr>'; });
        h += '</tbody></table></div>';
      } else if (k === 'short') {
        var w = [];
        for (i = 1; i <= C.ideaCount(Q(), r, 'Idea', 1); i++) { var w1 = C.chips(get(r, 'Idea ' + i + ' key words')); if (w1.length) w.push(w1); }
        w = w.length > 1 ? [w.map(function (x) { return x.join(' or '); }).join('  and  ')] : w[0] || [];
        h = key ? '<div class="qe-line' + (w.length ? ' right' : '') + '">' + (w.length ? '<span class="qe-okm">' + I.ok + '</span>' + esc(w.join('  or  ')) : 'Students type one word or number') + '</div>' : '<input class="qe-line" type="text" value="' + esc(mine) + '" data-tryt="1" aria-label="Your answer">';
      } else if (k === 'written') {
        var need = { short: 'A few words', sentence: 'At least 1 sentence', two: 'At least 2 sentences', three: 'At least 3 sentences' }[C.lenOf(Q(), r)];
        if (!key) h = '<textarea class="qe-write" rows="4" data-tryt="1" aria-label="Your answer">' + esc(mine) + '</textarea>';
        else {
          h = '<div class="qe-write">Students write here <small>' + need + '</small></div>';
          if (byHand(r)) h += '<p class="qe-tip">You read these and give the points.</p>';
          else { var idea = []; for (i = 1; i <= C.ideaCount(Q(), r, 'Idea', 1); i++) { var kw = get(r, 'Idea ' + i + ' key words'); if (kw.trim()) idea.push('<span class="qe-kw">' + I.ok + esc(kw) + '</span>'); } if (idea.length) h += '<div class="qe-kws">' + idea.join('') + '</div>'; }
        }
      } else if (k === 'draw') h = (it.img ? '<img class="qe-dpic" src="' + esc(it.img) + '" alt="">' : '') + '<div class="qe-soft tall">Students draw here</div>';
      else if (k === 'label') {
        if (!it.img || !it.boxes.length) h = (it.img ? '<img class="qe-dpic" src="' + esc(it.img) + '" alt="">' : '') + '<div class="qe-soft">' + (it.img ? 'No boxes on the picture yet' : 'The picture students label goes here') + '</div>';
        else { var ru = C.rules.read(Q(), r).by; h = '<div class="qe-lpic' + (Object.keys(ru).length ? ' cells' : '') + '"><img src="' + esc(it.img) + '" alt="Picture to label">' + it.boxes.map(function (b, j) { var a = ru[j + 1] ? C.rules.say(ru[j + 1]) : C.chips(get(r, 'Idea ' + (j + 1) + ' key words'))[0] || ''; return '<div class="qe-lbox look' + (key && a ? ' right' : '') + '" style="' + boxCss(b) + '">' + (key ? '<b>' + (j + 1) + '</b> ' + esc(a) : '<textarea rows="1" aria-label="Label ' + (j + 1) + '" placeholder="' + (j + 1) + '"></textarea>') + '</div>'; }).join('') + '</div>' + (it.imgCaption ? '<p class="qe-cap">' + esc(it.imgCaption) + '</p>' : ''); }
      } else if (k === 'other') h = '<div class="qe-soft">Assignments can\'t use this kind of question. Click it and pick another kind.</div>';
      area.innerHTML = h;
      return area;
    }
    function boxCss(b) { return 'left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + '%;height:' + b.h + '%'; }
    function tfOf(r) { var v = lc(get(r, 'Right choice')).trim(); return /^(true|t|1|yes)$/.test(v) ? 0 : /^(false|f|2|no)$/.test(v) ? 1 : -1; }
    // The side column beside the answers. A video is only a line in Edit (a page full of players is slow); Student view plays it.
    function sideOf(it, key) {
      var use = {}; Object.keys(it).forEach(function (x) { use[x] = it[x]; });
      if (key) delete use.sideVideo;
      var s = null;
      if (window.QKINDS && QKINDS.side) { try { s = QKINDS.side(use, tbCtx(key, {})); } catch (e) { s = null; } }
      else if (it.img || it.side) { s = el('div', 'qk-side', it.img && !/^(boxes|draw|labeldrag)$/.test(it.kind) ? '<figure class="qe-fig"><img src="' + esc(it.img) + '" alt=""><figcaption>' + esc(it.imgCaption || '') + '</figcaption></figure>' : ''); if (it.side) s.appendChild(el('div', 'qk-panel sck-rich', C.richHtml(it.side))); }
      if (key && it.sideVideo) { s = s || el('div', 'qk-side'); s.appendChild(el('div', 'qe-vid', I.vid + '<span>Video: ' + esc(it.sideVideo) + '</span>')); }
      if (s) each(s.querySelectorAll('.qk-panel'), function (x) { x.dataset.f = 'Side panel'; });
      return s;
    }
    function layout(it, area, side) {
      if (!side) return area;
      if (window.QKINDS && QKINDS.layout) { try { return QKINDS.layout(it, area, side); } catch (e) { /* plain below */ } }
      var b = el('div', 'qe-mid has at-' + (it.imgAt || 'left')); b.appendChild(side); b.appendChild(area); return b;
    }
    function each(list, fn) { Array.prototype.forEach.call(list, fn); }

    // A closed card
    function drawClosed(n, r, num, stu, probs) {
      var k = kindOf(r), it = itemOf(r, k), q, h;
      n.innerHTML = '';
      n.className = 'qe-card k-' + k + (stu ? ' stu' : '') + (probs.length ? ' bad' : '');
      if (!stu) n.insertAdjacentHTML('beforeend', '<button type="button" class="qe-grip" draggable="true" data-drag="' + esc(keyOf(r)) + '" title="Drag to move it (or press the up and down arrow keys)" aria-label="Move ' + (num ? 'question ' + num : 'this card') + '">' + I.grip + '</button>');
      h = el('div', 'qe-head');
      if (num) h.appendChild(el('b', 'qe-n', String(num)));
      q = el('div', 'qe-qt sck-rich'); q.dataset.f = 'Question';
      if (hasGaps(k) && window.QKINDS && QKINDS.lead) { try { q.appendChild(QKINDS.lead(it)); } catch (e) { q.innerHTML = C.richHtml(it.q); } if (!q.textContent.trim() && !q.querySelector('img')) q.innerHTML = k === 'drop' || k === 'drop2' ? '<span class="qe-say">Pick the right word for each box.</span>' : k === 'dragwords' ? '<span class="qe-say">Put the right word in each blank.</span>' : '<span class="qe-say">Fill in each blank.</span>'; }
      else q.innerHTML = C.richHtml(it.q) || '<span class="qe-ph">' + (k === 'note' ? 'Title and text' : 'Type the question') + '</span>';
      h.appendChild(q);
      if (num) h.appendChild(el('span', 'qe-pts', pts(r)));
      n.appendChild(h);
      var area = k === 'note' ? el('div') : answers(r, k, it, !stu), side = sideOf(it, !stu);
      if (k === 'look') { area = el('div', 'qe-ans'); if (it.srcs) QTABLES.only(it, area, tbCtx(!stu, {})); else area.innerHTML = '<div class="qe-soft">Graph: nothing to show yet. Click to finish it.</div>'; }
      n.appendChild(k === 'note' ? side || area : layout(it, area, side));
      if (stu) return;
      var ex = get(r, 'Explanation').trim(), ms = get(r, 'Feedback if missed').trim(), hi = get(r, 'Hint').trim(), line = '';
      if (ex && !inVid(r)) line += '<div class="qe-fbl ok"><b>' + I.ok + 'Correct</b><span data-f="Explanation">' + esc(ex) + '</span></div>';
      if (ms) line += '<div class="qe-fbl no"><b>✕ Missed</b><span data-f="Feedback if missed">' + esc(ms) + '</span></div>';
      if (hi && work() && !game(r)) line += '<div class="qe-fbl hi"><b>' + I.hint + 'Hint</b><span data-f="Hint">' + esc(hi) + '</span></div>';
      var sts = helpFits(r, k) && work() && !game(r) ? get(r, QE_HELP.ST).trim() : '';
      var own = helpAuto(r, k);
      if (sts) line += '<div class="qe-fbl hi"><b>' + I.hint + 'Writing help</b><span data-f="' + QE_HELP.ST + '">' + (QE_HELP.none(sts) ? 'No sentence starters on this question' : esc(sts)) + '</span></div>';
      else if (own.length) line += '<div class="qe-fbl hi own"><b>' + I.hint + 'Writing help</b><span data-f="' + QE_HELP.ST + '">Made by itself: ' + own.map(esc).join(' | ') + '</span><button type="button" class="b sm" data-qe="starterauto" data-k="' + esc(keyOf(r)) + '">Use these and edit</button></div>';
      if (!game(r)) line += XT.foot(r, k);
      if (work() && !game(r) && canCheck(r, k) && (escape() || isX(get(r, 'Students can check')))) line += '<div class="qe-fbl can"><b>' + I.ok + 'Students can check this one</b></div>';
      if (line) n.insertAdjacentHTML('beforeend', '<div class="qe-fbls">' + line + '</div>');
      n.insertAdjacentHTML('beforeend', probHtml(probs));
    }
    /* ---------- a Video Check: when the video stops, and the small player beside the questions ---------- */
    function stopT(r) { var t = ASG_VT.read(get(r, AT)); return t == null || isNaN(t) ? null : t; }
    function stopWords(r) { var t = stopT(r); return t == null ? 'after the video' : ASG_VT.clock(t); }
    function stopSays(r) { var t = stopT(r); return t == null ? 'After the video' : 'Stops at ' + ASG_VT.clock(t); }
    // What is wrong with the times, and which questions are out of order. The ones students don't get don't count.
    function vtimes() { var q = Q(); return ASG_VT.order(rows().map(function (r) { return { key: keyOf(r), v: get(r, AT), skip: !after(r) && ASG_VT.KINDS.indexOf(C.kindOf(q, r)) === -1 }; }), vends()); }
    // Where the video ends: End the video at, or its length once the small player has it, whichever comes first
    function vends() { var t = ASG_VT.read(C.sv(E.id, 'vdEnd')), d = VB && VB.dur(); return !d ? t : t > 0 && t < d ? t : Math.floor(d); }
    // Its box is made once and only its value and buttons change, so a click right after typing never meets a button that was just drawn again
    function stopPaint(n, r) {
      if (!watch()) { if (n.firstChild) n.innerHTML = ''; return; }
      if (!n.firstChild) n.innerHTML = '<div class="qe-stop"><b>Pause at</b><input type="text" autocomplete="off" maxlength="12" placeholder="1:05" data-f="' + esc(AT) + '" aria-label="The time the video stops for this question, minutes and seconds"><button type="button" class="b sm main" data-qe="stopnow" title="Stop where the video is now">Use this moment</button><button type="button" class="b sm" data-qe="stopgo" title="Show this spot in the video">Go to it</button><button type="button" class="b sm" data-qe="stopend">After the video</button><span class="qe-end">Blank = asked after the video</span></div>';
      var x = n.querySelector('input'), v = get(r, AT).trim(), t = ASG_VT.read(v), bad = t != null && isNaN(t);
      if (document.activeElement !== x || !(E.typing === n || E.quiet)) x.value = bad || t == null ? v : ASG_VT.clock(t);
      x.classList.toggle('bad', bad);
      n.querySelector('[data-qe="stopgo"]').hidden = t == null || bad; n.querySelector('[data-qe="stopend"]').hidden = t == null; n.querySelector('.qe-end').hidden = t != null;
    }
    function stopNow(r) {
      var t = VB && VB.now();
      if (t == null) { C.toast(C.sv(E.id, 'vdLink') ? 'The video isn\'t ready yet. Type the time in the box.' : 'Pick the video first, or type the time in the box.', null, true); return; }
      var id = E.id;
      VB.spot(function (t) { if (t != null && E.id === id) change(function () { put(r, AT, ASG_VT.clock(Math.round(t * 10) / 10), 200); }); });
    }
    // He leaves the box: 65 or 1m05s becomes 1:05, and what isn't a time is said and stays there until he fixes it
    function stopLeft(x, r) {
      var v = x.value.trim(), t = ASG_VT.read(v), bad = t != null && isNaN(t);
      put(r, AT, bad ? v : t == null ? '' : ASG_VT.clock(t), 200);
      if (!bad) x.value = t == null ? '' : ASG_VT.clock(t);
      sync();
    }
    // Every question in the order of the video, the ones after it last. One undo step; the part of each goes with it.
    function byTime() {
      var list = rows().slice(), want = list.map(function (r, i) { return { r: r, i: i, t: stopT(r) }; }).sort(function (a, b) { return (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t) || a.i - b.i; }).map(function (x) { return x.r; }), secs = {};
      list.forEach(function (r, i) { secs[keyOf(r)] = partOf(i); });
      before(''); if (list.some(function (r) { return get(r, 'Section').trim(); })) fillParts();
      want.forEach(function (r, i) {
        var now = rows(); if (now[i] === r) return;
        C.moveQAt(E.id, r, 'at', now[i], false);
        var s = secs[keyOf(r)]; if (s) put(r, 'Section', s, 0);
      });
      sync(); headSoon();
      C.toast('In time order now.', undoThis());
    }
    // A new question right where the video is, in its place in the list
    var adding = false;
    function addAt() {
      if (E.stu) { E.stu = false; sync(); }
      var t = VB && VB.now(); if (t == null) { C.toast('The video isn\'t ready yet.', null, true); return; }
      if (adding) return;
      adding = true; setTimeout(function () { adding = false; }, 2000);   // (never stuck when the page goes on to something else)
      var id = E.id;
      VB.spot(function (t) { if (adding && t != null && E.id === id) addAtTime(Math.round(t * 10) / 10); adding = false; });
    }
    function addAtTime(t) {
      var list = rows(), at = 0; list.forEach(function (r, i) { var x = stopT(r); if (x != null && x <= t) at = i + 1; });
      var cells = newCells('choice'), near = at ? at - 1 : 0; cells[AT] = ASG_VT.clock(t);
      if (list.length && partOf(near)) cells.Section = partOf(near);
      before(''); if (cells.Section) fillParts();
      var made = C.insertQ(E.id, cells, at); E.fresh[made.id] = true;
      open(keyOf(made), { show: true, stay: false, all: true }); headSoon();
    }
    // The player: made once and left where it is (moving a YouTube frame starts it over)
    function vside(on) {
      if (!on) { if (VS && VS.parentNode) { VB.pause(); VS.remove(); } return; }
      if (!VS) {
        VS = el('aside', 'qe-vside', '<h4>The video</h4><p class="qe-tip"></p>'); VS.setAttribute('aria-label', 'The video');
        VB = ASG_VBOX(function () { setTimeout(sync, 0); }); VBTN = el('div', 'qe-vbtns'); VB.el.appendChild(VBTN);
        VS.insertBefore(VB.el, VS.lastChild);
      }
      if (VS.parentNode !== body) { VB.again(); body.appendChild(VS); }
      var v = C.sv(E.id, 'vdLink'); if (v === undefined) return;   // the settings are on their way
      var x = VB.set(v), ok = x.kind === 'file' || x.kind === 'youtube';
      reg(VBTN, ok ? '<button type="button" class="b sm" data-qe="stopadd">+ Add a question at this moment</button>' : '<button type="button" class="b sm main" data-qe="vdlink">' + (x.kind === 'none' ? 'Pick the video' : 'Change the video') + '</button>');
      reg(VS.lastChild, ok ? 'Play it to the spot, then press <b>Use this moment</b> on a question.' : '');
    }
    function probHtml(ps) { return ps.length ? '<div class="qe-probs">' + ps.map(function (x) { return '<div class="qe-prob"><b>!</b><span>' + esc(x) + '</span></div>'; }).join('') + '</div>' : ''; }

    /* ================= the list ================= */
    var SIG = ['Question', PIC, 'Picture caption', 'Picture place', 'Points'];
    function sigOf(r, num, stu, probs) { var c = {}; Object.keys(r.cells).forEach(function (h) { if (r.cells[h] !== '' && r.cells[h] != null) c[h] = r.cells[h]; }); var tie = ties(r, r2it(r)).srcs; if (tie) tie = Object.keys(tie).map(function (id) { var s = rowK(id); return [id, tie[id], C.num1(Q(), s), kindOf(s) === 'label' || kindOf(s) === 'mixed' ? get(s, 'Blanks') : '']; }); return JSON.stringify([stu, num, kindOf(r), c, probs, work(), game(r), !!window.QKINDS, tie || 0, stu ? 0 : helpAuto(r, kindOf(r))]); }
    function partOf(i) { return C.secOf(Q(), i); }
    // The rows of the part row i is in, from i down
    function runFrom(i) { var name = partOf(i), out = []; for (var k = i; k < rows().length && partOf(k) === name; k++) out.push(rows()[k]); return out; }
    // Every part in order: { name, first (row number), n }
    function partsList() { var out = [], was = null; rows().forEach(function (r, i) { var s = partOf(i); if (s !== was) { was = s; out.push({ name: s, first: i, n: 0 }); } out[out.length - 1].n++; }); return out; }

    function stripHtml(key, name, n) {
      return '<div class="qe-strip"><label><span class="qe-slab">Part</span><input class="qe-sname" type="text" maxlength="120" value="' + esc(name) + '" data-f="' + esc(key) + '" aria-label="The name of this part" placeholder="Name this part"></label><span class="qe-sn">' + C.plural(n, 'question') + '</span><button type="button" class="qe-x" data-qe="secdel" data-k="' + esc(key) + '" title="Take the heading off (its questions stay)" aria-label="Take the heading off">×</button></div>';
    }
    // What it still needs, in this page's words; the Sheet's own words only when this page finds nothing
    var NONE = /^No questions yet: each question needs an ID/;   // the server's words for it (teachers never see IDs, the editor makes them)
    var LATE = /every question has a Pause at time|For now it comes after the video|earlier in the video|after the video ends|couldn't read the time|^There's no video link yet|^Google Drive videos can't|^That video link isn't|^(Start|End) the video at/i;   // what the server said about times and the link at the last save: the page says it as it is now
    function problems(r, k) { var all = C.problems(Q(), r, k), mine = all.filter(function (x) { return (r.problems || []).indexOf(x) === -1; }); return mine.length ? mine : all; }
    // Draws what changed. The box the teacher types in is not drawn over.
    function sync() {
      if (!E.id || !root.isConnected) return;
      var a = A(), q = Q();
      if (!a || !q) return;
      if (E.open && E.open !== 'dir' && !rowK(E.open)) { E.open = null; E.cur = null; }
      var stu = E.stu, list = [], probs = {}, all = [], sec = null;
      var vid = watch(), vt = vid ? vtimes() : null;
      root.classList.toggle('vid', vid); vside(vid);
      rows().forEach(function (r) { var k = C.kindOf(q, r); probs[keyOf(r)] = stu ? [] : problems(r, k); if (vt) { probs[keyOf(r)] = probs[keyOf(r)].filter(function (x) { return !LATE.test(x); }); if (!stu && vt.by[keyOf(r)]) probs[keyOf(r)].push(vt.by[keyOf(r)]); } if (free(r.id) && !C.problems(q, r, k).some(function (x) { return x !== 'No question typed yet' && (r.problems || []).indexOf(x) === -1; })) E.ready[r.id] = true; });
      if (!stu) {
        var fixes = []; (q.problems || []).forEach(function (x) { if (vt && LATE.test(x)) return; fixes.push('<div class="qe-prob"><b>!</b><span>' + esc(NONE.test(x) ? 'No questions are ready for students yet. Add one, or finish one you started.' : x) + '</span></div>'); });
        var bad = rows().filter(function (r) { return probs[keyOf(r)].length; });
        if (bad.length) fixes.push('<div class="qe-prob"><b>!</b><span>' + (bad.length === 1 ? 'One question isn\'t finished: ' : bad.length + ' questions aren\'t finished: ') + bad.slice(0, 12).map(function (r) { return '<button type="button" class="qe-lk" data-qe="goto" data-k="' + esc(keyOf(r)) + '">' + esc((C.kindOf(q, r) === 'note' ? 'text card' : 'Q' + C.num1(q, r))) + '</button>'; }).join(', ') + (bad.length > 12 ? ' and more' : '') + '</span></div>');
        if (fixes.length) list.push(['fix', '<div class="qe-probs top">' + fixes.join('') + '</div>']);
      }
      if (!stu && vt && vt.late.length) list.push(['late', '<div class="qe-probs top"><div class="qe-prob"><b>!</b><span>' + (vt.late.length === 1 ? 'One question isn\'t' : vt.late.length + ' questions aren\'t') + ' in the order of the video: ' + vt.late.slice(0, 12).map(function (k) { var r = rowK(k); return '<button type="button" class="qe-lk" data-qe="goto" data-k="' + esc(k) + '">' + (C.kindOf(q, r) === 'note' ? 'text card' : 'Q' + C.num1(q, r)) + ' (' + esc(stopWords(r)) + ')</button>'; }).join(', ') + (vt.late.length > 12 ? ' and more' : '') + '. The list gives them their numbers, so put them in time order. <button type="button" class="b sm" data-qe="bytime">Put them in time order</button></span></div></div>']);
      list.push(['dir', null]);
      if (!stu && work() && (!game() || two()) && rows().length) {
        var can = rows().filter(function (r) { return !inVid(r) && canCheck(r, kindOf(r)); }), on = can.filter(function (r) { return isX(get(r, 'Students can check')); }).length;
        if (can.length && !escape()) list.push(['checks', '<div class="qe-checks"><b>Check answers</b><span>' + (two() ? 'On the questions after the video. The ones in the video always have Check.' : 'Students can check an answer while they work.') + '</span><span class="qe-seg"><button type="button" data-qe="ckall" data-v="1" class="' + (on === can.length ? 'on' : '') + '">All</button><button type="button" data-qe="ckall" data-v="" class="' + (on ? '' : 'on') + '">None</button></span><span class="qe-ckn">' + on + ' of ' + can.length + (can.length === 1 ? ' question' : ' questions') + '</span></div>']);
      }
      rows().forEach(function (r, i) {
        var s = partOf(i), k = keyOf(r);
        if (s !== sec) { sec = s; if (s) list.push(['sec|' + k, stu ? '<div class="qe-strip"><span class="qe-slab">Part</span><b class="qe-sname">' + esc(s) + '</b></div>' : stripHtml('sec:' + k, s, runFrom(i).filter(function (x) { return C.kindOf(q, x) !== 'note'; }).length)]); }
        list.push(['page|' + k, '<div class="qe-page"><span>' + (vid ? '<span class="qe-at">' + esc(stopSays(r)) + '</span>' : 'Student page ' + (i + 1)) + '</span></div>']);
        list.push(['q|' + k, r]);
        if (E.pend && E.pend.after === k && !stu) list.push(['pend', stripHtml('pend', E.pend.name, 0) + '<div class="qe-none">Add a question to start this part.<button type="button" class="b main" data-qe="add">+ Add a question</button></div>']);
      });
      if (E.pend && !rows().some(function (r) { return keyOf(r) === E.pend.after; })) { if (rows().length) E.pend = null; else if (!stu) list.push(['pend', stripHtml('pend', E.pend.name, 0)]); }
      if (!rows().length) list.push(['none', '<div class="qe-none">' + (stu ? 'No questions yet.' : 'No questions yet.<button type="button" class="b main" data-qe="add">+ Add a question</button>') + '</div>']);
      if (!stu) list.push(['end', '<div class="qe-end">' + (rows().length ? '<button type="button" class="b" data-qe="add" data-v="end">+ Add a question at the end</button>' : '') + '<button type="button" class="b link" data-qe="paste">Paste questions in</button><button type="button" class="b link" data-qe="csv">Bring in a Questions.csv</button></div>']);
      var keep = {}, openN = null;
      list.forEach(function (x) {
        var k = x[0], n = E.nodes[k];
        keep[k] = 1;
        if (!n) { n = E.nodes[k] = document.createElement(k === 'dir' || k.indexOf('q|') === 0 ? 'section' : 'div'); n.dataset.k = k; }
        if (k === 'dir') dirCard(n, stu);
        else if (k.indexOf('q|') === 0) {
          var id = k.slice(2), num = C.kindOf(q, x[1]) === 'note' ? 0 : C.num1(q, x[1]);
          if (!stu && E.open === id) { openCard(n, x[1], num, probs[id]); openN = n; }
          else {
            var sg = sigOf(x[1], num, stu, probs[id]);
            if (n._mode !== 'closed' || n._sig !== sg) {
              n._mode = 'closed'; n._sig = sg;
              drawClosed(n, x[1], num, stu, probs[id]);
              n.dataset.open = stu ? '' : id;
              if (stu) { n.removeAttribute('tabindex'); n.removeAttribute('role'); } else { n.tabIndex = 0; n.setAttribute('role', 'button'); n.setAttribute('aria-label', (num ? 'Question ' + num : 'Title and text') + '. Press Enter to change it.'); }
            }
          }
        } else reg(n, x[1]);
        all.push(n);
      });
      if (E.open === 'dir') openN = E.nodes.dir;
      Object.keys(E.nodes).forEach(function (k) { if (!keep[k]) { E.nodes[k].remove(); delete E.nodes[k]; } });
      // in order; the open card itself is never picked up and put down (that would lose the cursor): the others move around it
      var at = col.firstChild;
      all.forEach(function (n) {
        if (n === at) { at = at.nextSibling; return; }
        if (n === openN && n.parentNode === col) { while (at && at !== n) { var nx = at.nextSibling; col.appendChild(at); at = nx; } at = n.nextSibling; return; }
        col.insertBefore(n, at);
      });
      root.classList.toggle('stu', stu);
      paintTools(); paintBar();
    }
    // Puts html in a part of the page when it changed. The box being typed in already shows what it holds: it is left alone.
    function reg(n, html) {
      if (n._h === html) return false;
      var f = document.activeElement, inside = f && f !== document.body && n.contains(f) && f.dataset && (f.dataset.f || (f.dataset.br && f.tagName === 'INPUT')) ? f : null;
      if (inside && (E.typing === n || E.quiet)) { n._h = html; return false; }
      var key = inside && (inside.dataset.f ? '[data-f="' + CSS.escape(inside.dataset.f) + '"]' : '[data-br="' + inside.dataset.br + '"][data-brf="' + inside.dataset.brf + '"]'), c = inside ? caret(inside) : -1;
      n._h = html; n.innerHTML = html;
      each(n.querySelectorAll('textarea'), C.fit);
      if (key) { var again = n.querySelector(key); if (again) { again.focus({ preventScroll: true }); setCaret(again, c); } }
      return true;
    }

    /* ---------- the directions ---------- */
    function dirCard(n, stu) {
      var v = C.introShown(E.id), open = E.open === 'dir' && !stu, mode = open ? 'open' : 'closed' + stu;
      if (n._mode !== mode) { n._mode = mode; n._h = null; n._sig = null; n.innerHTML = ''; }
      n.className = 'qe-card qe-dir' + (open ? ' open' : '') + (stu ? ' stu' : '');
      if (open) {
        n.dataset.open = ''; n.removeAttribute('tabindex'); n.removeAttribute('role');
        reg(n, v === undefined ? '<div class="qe-soft">' + esc(C.settingsErr(E.id) || 'Loading...') + '</div>' :
          '<div class="qe-dirh"><b>Directions</b><span>the first thing students read</span><i></i><button type="button" class="qe-tb" data-qe="tool" data-v="pic" title="Put a picture where the cursor is">' + I.pic + 'Picture</button></div><div class="qe-rich big sck-rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Directions" data-f="@intro" data-ph="Type the directions students read first">' + C.richHtml(v) + '</div>');
        return;
      }
      n.dataset.open = stu ? '' : 'dir';
      if (stu) n.removeAttribute('tabindex'); else { n.tabIndex = 0; n.setAttribute('role', 'button'); }
      reg(n, '<div class="qe-dirh"><b>Directions</b><span>the first thing students read</span></div><div class="qe-dirv sck-rich" data-f="@intro">' + (v ? C.richHtml(v) : '<span class="qe-ph">' + (v === undefined ? 'Loading...' : stu ? 'No directions.' : 'Click to type the directions') + '</span>') + '</div>');
    }

    /* ================= the open card ================= */
    function panels(r) {
      if (!r) return {};
      var fb = !!(get(r, 'Explanation').trim() || get(r, 'Feedback if missed').trim() || get(r, 'Box hints').trim()), each1 = false;
      for (var i = 1; i <= MAX_CHOICES; i++) if (get(r, 'Choice ' + i + ' feedback').trim()) each1 = true;
      return { fb: fb || each1, each: each1, hint: !!(get(r, 'Hint') + get(r, 'Hint 2') + get(r, 'Hint 3')).trim(), xt: XT.timerOn(r), help: helpHas(r), lay: false, side: !!get(r, 'Side panel').trim(), vid: !!get(r, 'Side video').trim() };
    }
    // Writing help: sentence starters and a word bank (assignments-help.js draws it)
    function helpFits(r, k) { return QE_HELP.fits(k, k === 'mixed' ? parts(r).ps : null); }
    function helpHas(r) { return !!(get(r, QE_HELP.ST).trim() || get(r, QE_HELP.WB).trim()); }
    // The starters students get by themselves here: the server's own rule (SelfCheckHelp.gs), sent with the rows. [] = none
    function helpAuto(r, k) { return work() && !game(r) && helpFits(r, k) && k !== 'short' && r.auto && C.sv(E.id, 'tsHelp') !== 'Off' && C.sv(E.id, 'tsHelpAuto') === true && !get(r, QE_HELP.ST).trim() ? r.auto : []; }
    function helpHtml(r, k) { return QE_HELP.html({ auto: helpAuto(r, k), fits: helpFits(r, k), starters: get(r, QE_HELP.ST), words: get(r, QE_HELP.WB), work: work(), when: C.sv(E.id, 'tsHelp'), bank: C.sv(E.id, 'wordBank') === true, check: canCheck(r, k) && isX(get(r, 'Students can check')) }); }
    function openCard(n, r, num, probs) {
      var k = kindOf(r), id = keyOf(r), P = E.pan, w = work(), gm = game(r);
      if (n._mode !== 'open') {
        n._mode = 'open'; n._sig = null; n.innerHTML = ''; n.dataset.open = ''; n.removeAttribute('tabindex'); n.removeAttribute('role'); n.removeAttribute('aria-label');
        n.innerHTML = '<button type="button" class="qe-grip" draggable="true" data-drag="' + esc(id) + '" title="Drag to move it (or press the up and down arrow keys)" aria-label="Move this question">' + I.grip + '</button>' +
          '<div data-r="stop"></div><div class="qe-head"><b class="qe-n"></b><div class="qe-qcol"><div data-r="q"></div><div data-r="ins"></div></div><div data-r="pts"></div></div>' +
          '<div class="qe-mid"><div class="qe-sidecol"><div data-r="pic"></div><div data-r="side"></div></div><div class="qe-anscol"><div data-r="prev"></div><div data-r="ans"></div></div></div>' +
          '<div data-r="fb"></div><div data-r="hint"></div><div data-r="xt"></div><div data-r="help"></div><div data-r="lay"></div><div data-r="probs"></div><div data-r="bar" class="qe-foot"></div>';
      }
      var R = function (name) { return n.querySelector('[data-r="' + name + '"]'); };
      n.className = 'qe-card open k-' + k + (probs.length ? ' bad' : '');
      n.querySelector('.qe-n').textContent = num || ''; n.querySelector('.qe-n').hidden = !num;
      reg(R('q'), '<div class="qe-rich sck-rich" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="' + (k === 'note' ? 'Title and text' : 'The question') + '" data-f="Question" data-ph="' + (k === 'note' ? 'Title and text' : 'Type the question') + '">' + C.richHtml(get(r, 'Question')) + '</div>');
      stopPaint(R('stop'), r);
      reg(R('ins'), insHtml(k));
      reg(R('pts'), k === 'note' || k === 'look' ? '' : '<label class="qe-ptsin"><input type="number" min="0" max="100" step="any" value="' + esc(get(r, 'Points').trim() || '1') + '" data-f="Points" aria-label="Points"><span>points</span></label>');
      var own = k === 'label' || k === 'labeldrag' || k === 'areas', pic = get(r, PIC).trim(), hasPic = pic && !own;
      reg(R('pic'), hasPic ? '<div class="qe-pic"><img src="' + esc(picUrl(pic)) + '" alt="Picture for this question"><div class="qe-pict"><button type="button" class="b sm" data-qe="pic">Replace</button><button type="button" class="b sm" data-qe="picdel">Remove</button></div></div><textarea class="qe-in cap" rows="1" data-f="Picture caption" placeholder="Words under the picture (optional)" aria-label="Words under the picture">' + esc(get(r, 'Picture caption')) + '</textarea>' : '');
      reg(R('side'), (P.side ? '<div class="qe-sub">Side text<button type="button" class="qe-x" data-qe="sidedel" data-v="Side panel" title="Take the side text off" aria-label="Take the side text off">×</button></div><div class="qe-rich side sck-rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Side text" data-f="Side panel" data-ph="Words, a list or a table beside the answers">' + C.richHtml(get(r, 'Side panel')) + '</div>' : '') +
        (P.vid ? '<div class="qe-sub">Side video<button type="button" class="qe-x" data-qe="sidedel" data-v="Side video" title="Take the video off" aria-label="Take the video off">×</button></div><input class="qe-in" type="url" value="' + esc(get(r, 'Side video')) + '" data-f="Side video" placeholder="Paste a YouTube, Google Drive or other https link" aria-label="Side video link">' + (window.VIDEO_PICK ? VIDEO_PICK.button('data-qe="vidpick"') : '') + vidSay(get(r, 'Side video')) : ''));
      var mid = n.querySelector('.qe-mid'), has = hasPic || P.side || P.vid, place = lc(get(r, 'Picture place')).trim(), wd = Number(get(r, 'Side width'));
      wd = wd >= 30 && wd <= 70 ? wd : 50;
      mid.className = 'qe-mid' + (has ? ' has at-' + (/^(right|above|below)$/.test(place) ? place : 'left') : '');
      mid.style.setProperty('--s', wd + 'fr'); mid.style.setProperty('--a', (100 - wd) + 'fr');
      prevReg(R('prev'), r, k);
      reg(R('ans'), ansHtml(r, k));
      reg(R('fb'), P.fb && (!inVid(r) || /^(choice|select|tf)$/.test(k)) && k !== 'note' && k !== 'look' && k !== 'other' ? fbHtml(r, k) : '');
      reg(R('hint'), P.hint && !gm && k !== 'note' ? '<div class="qe-sub line">Hint<span>' + (w ? 'students can open it while they work' : 'only Classwork shows hints') + '</span></div><textarea class="qe-in box" rows="1" data-f="Hint" placeholder="A hint that helps without giving the answer" aria-label="Hint">' + esc(get(r, 'Hint')) + '</textarea>' + XT.steps(r) : '');
      reg(R('xt'), P.xt && !gm ? XT.timer(r, k) : '');
      reg(R('help'), P.help && !gm && (helpFits(r, k) || helpHas(r)) ? helpHtml(r, k) : '');
      reg(R('lay'), P.lay && !gm ? layHtml(r, k) : '');
      reg(R('probs'), probHtml(probs));
      reg(R('bar'), footHtml(r, k));
    }
    function vidSay(v) { var x = window.QKINDS.linkSay(v); return x ? '<p class="qe-tip' + (x.bad ? ' bad' : '') + '">' + esc(x.say) + '</p>' : ''; }
    // The blanks: buttons that put one where the cursor is
    function insHtml(k) {
      if (k === 'mixed') return '<div class="qe-ins"><b>Insert</b>' + PARTS.map(function (x) { return '<button type="button" class="qe-tb" data-qe="ins" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<small>It goes where the cursor is, as ___</small></div>';
      if (k === 'drop' || k === 'drop2') return '<div class="qe-ins"><button type="button" class="qe-tb" data-qe="ins">+ Add a dropdown</button><small>or type ___ where it goes</small></div>';
      if (k === 'dragwords') return '<div class="qe-ins"><button type="button" class="qe-tb" data-qe="ins">+ Add a blank</button><small>or type ___ where it goes</small></div>';
      return '';
    }
    // The sentence with its menus (dropdowns), or the whole question with its answers in green (mixed answers)
    function prevReg(n, r, k) {
      if (k === 'table') { reg(n, QE_TABLE.grid(TB(r, k))); return; }
      if (k === 'trials' || k === 'graph' || k === 'look') {
        var tb = itemOf(r, k), ts = JSON.stringify([tb.table, tb.graph, tb.srcs, tb.key]);
        if (n._h === ts) return;
        n._h = ts; n.innerHTML = '';
        if (!tb.table && !tb.srcs) return;
        n.innerHTML = '<div class="qe-sub line">What students see<span>' + (k === 'trials' ? 'the times and the graph fill in as they work' : 'the points come from their own numbers') + '</span></div>';
        if (k === 'look') { var lk = el('div', 'qe-ans'); QTABLES.only(tb, lk, tbCtx(true, {})); n.appendChild(lk); } else n.appendChild(answers(r, k, tb, true));
        return;
      }
      if (k === 'mixed') {
        var it = itemOf(r, k), sg = JSON.stringify([it.q, it.parts, it.key]);
        if (n._h === sg) return;
        n._h = sg; n.innerHTML = '';
        if (!it.parts.length || !window.QKINDS) return;
        n.innerHTML = '<div class="qe-sub line">What students see<span>with the right answers filled in</span></div>'; n.appendChild(answers(r, k, it, true));
        return;
      }
      reg(n, (k === 'drop' || k === 'drop2') && gaps(r) ? '<div class="qe-sub line">Sentence and dropdowns<span>pick the right word in each one</span></div><div class="qe-sent">' + sentence(r, k) + '</div>' : '');
    }
    function sentence(r, k) {
      var t = get(r, 'Question'), at = t.search(/_{3,}/), nl = t.lastIndexOf('\n', at), head = nl > 0 ? t.slice(0, nl) : '';
      // the lines before the first ___ are the question, not the sentence
      if (head && (head.match(/<\w[^>]*>/g) || []).length === (head.match(/<\//g) || []).length) t = t.slice(nl + 1);
      var d = el('div', '', C.richHtml(t)), w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), ns = [], x, j = 0, dr = k === 'drop' ? drops(r) : null, ps = dr ? null : parts(r).ps;
      while ((x = w.nextNode())) if (/_{3,}/.test(x.nodeValue)) ns.push(x);
      ns.forEach(function (tn) {
        var s = el('span'), h = '';
        tn.nodeValue.split(/_{3,}/).forEach(function (bit, b) {
          if (b) {
            var list = dr ? dr.words.map(function (o, i) { return { v: String(i), t: o }; }) : ((ps[j] || {}).o || []).map(function (o) { return { v: o.id, t: o.t }; }), now = dr ? String(dr.right[j]) : (ps[j] || {}).r, ok = list.some(function (o) { return o.v === now && String(o.t).trim(); });
            h += '<span class="qe-dd' + (ok ? ' ok' : '') + '"><b>' + (j + 1) + '</b><select data-pick="' + j + '" aria-label="Right word for box ' + (j + 1) + '"><option value="">' + (ok ? '' : 'Pick the right word') + '</option>' + list.map(function (o) { return String(o.t).trim() ? '<option value="' + esc(o.v) + '"' + (o.v === now ? ' selected' : '') + '>' + esc(o.t) + '</option>' : ''; }).join('') + '</select></span>';
            j++;
          }
          h += esc(bit);
        });
        s.innerHTML = h; tn.parentNode.replaceChild(s, tn);
      });
      return d.innerHTML;
    }

    /* ---------- the answer editors ---------- */
    // One line: grip, what comes before, the box, buttons after. list + i: where it is dragged from and to.
    function line(o) {
      return '<div class="qe-ln' + (o.cls ? ' ' + o.cls : '') + '"' + (o.list ? ' data-list="' + o.list + '" data-i="' + o.i + '"' : '') + '>' + (o.list ? '<button type="button" class="qe-lg" draggable="true" tabindex="-1" title="Drag to move it" aria-label="Move it">' + I.grip + '</button>' : '') + (o.pre || '') +
        '<div class="qe-lb">' + (o.pic ? '<span class="qe-lpicw"><img src="' + esc(picUrl(o.pic, 300)) + '" alt=""><button type="button" class="qe-x" data-qe="' + o.picdel + '" title="Take the picture off" aria-label="Take the picture off">×</button></span>' : '') +
        '<textarea class="qe-in" rows="1" data-f="' + esc(o.f) + '" placeholder="' + esc(o.ph || '') + '" aria-label="' + esc(o.say || o.ph || '') + '">' + esc(o.v) + '</textarea></div>' + (o.post || '') + '</div>';
    }
    function xBtn(act, i, say, more) { return '<button type="button" class="qe-x" data-qe="' + act + '" data-i="' + i + '"' + (more || '') + ' title="' + esc(say) + '" aria-label="' + esc(say) + '">×</button>'; }
    function okBtn(on, act, i, say, more) { return '<button type="button" class="qe-ok' + (on ? ' on' : '') + '" data-qe="' + act + '" data-i="' + i + '"' + (more || '') + ' aria-pressed="' + !!on + '" title="' + esc(on ? 'The right answer' : say) + '" aria-label="' + esc(say) + '">' + I.ok + '</button>'; }
    function plus(act, words, more) { return '<button type="button" class="qe-plus" data-qe="' + act + '"' + (more || '') + '>+ ' + words + '</button>'; }
    function sub(t, say) { return '<div class="qe-sub line">' + t + (say ? '<span>' + say + '</span>' : '') + '</div>'; }
    function chipBox(f, vals, ph) {
      return '<div class="qe-chips">' + vals.map(function (v, j) { return '<span class="qe-chip">' + esc(v) + '<button type="button" data-qe="chipx" data-cf="' + esc(f) + '" data-i="' + j + '" aria-label="Take out ' + esc(v) + '">×</button></span>'; }).join('') + '<input type="text" data-f="chip:' + esc(f) + '" placeholder="' + esc(ph || '+ word') + '" aria-label="Type a word and press Enter"></div>';
    }
    // The words of a chip box, wherever they are kept
    function chipGet(f) {
      var r = openRow(), m = /^p:(\d+):(keys|k:\d+)$/.exec(f);
      if (m) { var x = parts(r).ps[+m[1]] || {}; return m[2] === 'keys' ? String(x.keys || '') : String((x.keys || [])[+m[2].slice(2)] || ''); }
      return get(r, f);
    }
    function chipSet(f, words) {
      var r = openRow(), m = /^p:(\d+):(keys|k:\d+)$/.exec(f), v = typeof words === 'string' ? words : words.join(', ');
      if (m) { var M = parts(r), x = M.ps[+m[1]]; if (!x) return; if (m[2] === 'keys') x.keys = v; else x.keys[+m[2].slice(2)] = v; saveParts(r, M); return; }
      var word = (/^(Idea|Misconception) \d+ key words$/.exec(f) || [])[1], n = word && shown(r, word);
      put(r, f, v, 300);
      if (word) show(r, word, n);
    }
    function keysHtml(f, ph) {
      var v = chipGet(f);
      if (C.advancedKeys(v)) return '<input class="qe-in" type="text" value="' + esc(v) + '" data-f="raw:' + esc(f) + '" aria-label="Key words"><p class="qe-tip">Special key words (with + or @). They work the same as in the Sheet.</p>';
      return chipBox(f, C.chips(v.replace(/\|/g, ',')), ph);
    }

    // How many answers are on one row (Choice layout). Right under the choices, in a Video Check too; never in a review game, which has its own tiles
    function colsHtml(r) {
      if (game(r) && !inVid(r)) return '';
      var now = get(r, 'Choice layout').trim().charAt(0);
      return '<div class="qe-ncol" role="group" aria-label="Answers on one row"><b>Answers on one row</b><div class="qe-seg">' + [['', 'Auto'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']].map(function (o) {
        var on = o[0] ? now === o[0] : !/[1-4]/.test(now);
        return '<button type="button" class="' + (on ? 'on' : '') + '" data-qe="cols" data-v="' + o[0] + '" aria-pressed="' + on + '" title="' + (o[0] === '' ? 'Pictures go side by side, words go under each other' : o[0] === '1' ? 'Every answer on its own row' : o[0] === '2' ? 'A and B on one row' : o[0] + ' answers on one row') + '">' + o[1] + '</button>';
      }).join('') + '</div></div>';
    }
    function ansHtml(r, k) {
      var h = XT.ans(r, k), i, m, a, n;
      if (h) return h;
      if (k === 'choice' || k === 'select') {
        a = choices(r);
        a.forEach(function (c, j) {
          h += line({ list: 'ch', i: j, cls: c.right ? 'right' : '', f: 'ch:' + (j + 1), v: c.t, ph: c.pic ? 'Words under the picture (optional)' : 'Choice ' + letter(j), say: 'Choice ' + letter(j), pic: c.pic, picdel: 'chpicdel" data-i="' + j,
            pre: '<span class="qe-lt' + (k === 'select' ? ' sq' : '') + '">' + letter(j) + '</span>', post: '<button type="button" class="qe-ib" data-qe="chpic" data-i="' + j + '" title="Add a picture to this choice" aria-label="Add a picture to choice ' + letter(j) + '">' + I.pic + '</button>' + okBtn(c.right, 'right', j, 'Make this the right answer') + (a.length > 2 ? xBtn('chdel', j, 'Take out choice ' + letter(j)) : '') });
        });
        return '<div class="qe-lns">' + h + '</div><div class="qe-under">' + (a.length < MAX_CHOICES ? plus('chadd', 'Add a choice') : '') + colsHtml(r) + '</div><p class="qe-tip">' + (k === 'select' ? 'Click ✓ on every right answer.' : 'Click ✓ on the right answer.') + '</p>';
      }
      if (k === 'tf') { var tv = tfOf(r); return '<div class="qe-lns">' + ['True', 'False'].map(function (t, j) { return '<div class="qe-ln' + (tv === j ? ' right' : '') + '"><span class="qe-lt">' + letter(j) + '</span><div class="qe-lb"><span class="qe-fix">' + t + '</span></div>' + okBtn(tv === j, 'tf', j, 'Make this the right answer') + '</div>'; }).join('') + '</div><div class="qe-under">' + colsHtml(r) + '</div><p class="qe-tip">Click ✓ on the right answer.</p>'; }
      n = k === 'short' ? shown(r, 'Idea') : 0;
      if (n > 1) {
        for (i = 1; i <= n; i++) h += '<div class="qe-kp"><b>' + i + '</b>' + keysHtml('Idea ' + i + ' key words', '+ answer, then Enter') + xBtn('idel', i, 'Take out line ' + i, ' data-w="Idea"') + '</div>';
        return sub('Right answers', 'it needs all of these, one from each line') + h + '<p class="qe-tip">An answer with only some of them gets part of the points. To make any one of them right, put them all on one line.</p>';
      }
      if (k === 'short') return sub('Right answers', 'any one of these is right') + keysHtml('Idea 1 key words', '+ answer, then Enter') + '<p class="qe-tip">Capitals don\'t matter. For a number, type just the number.</p>';
      if (k === 'written') return writtenHtml(r);
      if (isTb(k)) return QE_TABLE.html(TB(r, k), k === 'look' ? 'graph' : k);
      if (k === 'drop') {
        a = drops(r).words;
        a.forEach(function (t, j) { h += line({ list: 'dw', i: j, f: 'd:' + (j + 1), v: t, ph: 'A word or phrase', say: 'Word ' + (j + 1), pre: '<span class="qe-num">' + (j + 1) + '</span>', post: a.length > 2 ? xBtn('dwdel', j, 'Take out word ' + (j + 1)) : '' }); });
        return sameBox(true, gaps(r)) + sub('Words in every box') + '<div class="qe-lns">' + h + '</div>' + (a.length < MAX_WORDS ? plus('dwadd', 'Add a word') : '');
      }
      if (k === 'drop2') {
        m = parts(r);
        m.ps.forEach(function (x, j) { h += '<div class="qe-part"><div class="qe-sub">Words in box ' + (j + 1) + '</div>' + optsHtml(x, j, false) + '</div>'; });
        return sameBox(false, m.ps.length) + '<div class="qe-partcols">' + h + '</div>';
      }
      if (k === 'grid') {
        m = grid(r);
        h = '<div class="qe-scroll"><table class="qe-grid edit"><thead><tr><th></th>' + m.heads.map(function (t, c) { return '<th><div class="qe-th"><textarea class="qe-in" rows="1" data-f="g:c:' + c + '" placeholder="Column ' + (c + 1) + '" aria-label="Column ' + (c + 1) + '">' + esc(t) + '</textarea>' + (m.heads.length > 2 ? xBtn('gcdel', c, 'Take out column ' + (c + 1)) : '') + '</div></th>'; }).join('') + '<th class="qe-thx"></th></tr></thead><tbody>';
        m.rows.forEach(function (x, j) { h += '<tr><th><textarea class="qe-in" rows="1" data-f="g:r:' + j + '" placeholder="Row ' + (j + 1) + '" aria-label="Row ' + (j + 1) + '">' + esc(x.t) + '</textarea></th>' + m.heads.map(function (_, c) { var on = x.g === c; return '<td><button type="button" class="qe-dot' + (on ? ' on' : '') + '" data-qe="gset" data-i="' + j + '" data-c="' + c + '" aria-pressed="' + on + '" aria-label="Row ' + (j + 1) + ', column ' + (c + 1) + (on ? ', the right answer' : '') + '">' + (on ? '✓' : '') + '</button></td>'; }).join('') + '<td class="qe-thx">' + (m.rows.length > 1 ? xBtn('grdel', j, 'Take out row ' + (j + 1)) : '') + '</td></tr>'; });
        return h + '</tbody></table></div>' + plus('gradd', 'Add a row') + (m.heads.length < MAX_CHOICES ? plus('gcadd', 'Add a column') : '') + '<p class="qe-tip">Click the circle of the right answer in each row.</p>';
      }
      if (k === 'match') {
        m = bank(r, k); a = m.ex;
        m.rows.forEach(function (x, j) { h += '<div class="qe-pair"><textarea class="qe-in box" rows="1" data-f="m:l:' + j + '" placeholder="Item ' + (j + 1) + '" aria-label="Item ' + (j + 1) + '">' + esc(x.l) + '</textarea><span aria-hidden="true">→</span><textarea class="qe-in box ok" rows="1" data-f="m:r:' + j + '" placeholder="Its match" aria-label="The match for item ' + (j + 1) + '">' + esc(x.s.t) + '</textarea>' + (m.rows.length > 1 ? xBtn('mdel', j, 'Take out this pair') : '<i></i>') + '</div>'; });
        return sub('Pairs', 'students drag each match to its item, mixed up') + '<div class="qe-lns">' + h + '</div>' + plus('madd', 'Add a pair') + extraHtml(a, 'Extra answers', 'match nothing');
      }
      if (k === 'sort') {
        m = sorts(r);
        m.groups.forEach(function (g, j) {
          h += '<div class="qe-group"><div class="qe-gh"><textarea class="qe-in" rows="1" data-f="s:g:' + j + '" placeholder="Group ' + (j + 1) + '" aria-label="Group ' + (j + 1) + '">' + esc(g.t) + '</textarea>' + (m.groups.length > 2 ? xBtn('sgdel', j, 'Take out this group and its cards') : '') + '</div>';
          m.cards.forEach(function (c, i2) { if (c.g === j) h += '<div class="qe-ln"><div class="qe-lb"><textarea class="qe-in" rows="1" data-f="s:c:' + i2 + '" placeholder="A card" aria-label="A card in group ' + (j + 1) + '">' + esc(c.t) + '</textarea></div>' + xBtn('scdel', i2, 'Take out this card') + '</div>'; });
          h += plus('scadd', 'Add a card', ' data-i="' + j + '"') + '</div>';
        });
        return sub('Groups and cards', 'students get the cards mixed up') + '<div class="qe-groups">' + h + '</div>' + (m.groups.length < 8 ? plus('sgadd', 'Add a group') : '');
      }
      if (k === 'order') {
        m = steps(r);
        m.items.forEach(function (x, j) { h += line({ list: 'st', i: j, f: 'o:' + j, v: x.t, ph: 'Step ' + (j + 1), pre: '<span class="qe-num">' + (j + 1) + '</span>', post: m.items.length > 2 ? xBtn('stdel', j, 'Take out step ' + (j + 1)) : '' }); });
        return sub('In the right order', 'students get them mixed up') + '<div class="qe-lns">' + h + '</div>' + (m.items.length < 20 ? plus('stadd', 'Add a step') : '');
      }
      if (k === 'dragwords') {
        m = bank(r, k); a = m.ex; n = m.rows.length;
        if (!n) return '<p class="qe-tip">Put a blank in the sentence, then type its word here.</p>';
        m.rows.forEach(function (x, j) { h += line({ cls: 'right', f: 'm:r:' + j, v: x.s.t, ph: 'The word for blank ' + (j + 1), pre: '<span class="qe-num">' + (j + 1) + '</span>' }); });
        return sub('The right word for each blank') + '<div class="qe-lns">' + h + '</div>' + extraHtml(a, 'Extra words', 'fit no blank');
      }
      if (k === 'label' || k === 'labeldrag') return labelHtml(r, k);
      if (k === 'mixed') return partsHtml(r);
      if (k === 'draw') return '<div class="qe-soft tall">Students draw here</div><p class="qe-tip">You give the points when you look at the drawings (Results, then Questions). A picture you add goes under their pen.</p>';
      if (k === 'note') return '<p class="qe-tip">A page of words or a picture between questions, like a reading. It has no answer and no points.</p>';
      return '<div class="qe-soft">Assignments can\'t use this kind of question. Pick another kind below.</div>';
    }
    function extraHtml(a, name, say) {
      return (a.length ? sub(name, 'these ' + say + ', so they make it harder') : '') + '<div class="qe-lns">' + a.map(function (s, j) { return line({ f: 'm:x:' + j, v: s.t, ph: 'An extra one', say: name + ' ' + (j + 1), post: xBtn('mxdel', j, 'Take it out') }); }).join('') + '</div>' + plus('mxadd', name === 'Extra words' ? 'Add an extra word' : name === 'Extra labels' ? 'Add an extra label' : 'Add an extra answer');
    }
    function sameBox(on, n) { return '<label class="qe-chk"><input type="checkbox" data-qe-same' + (on ? ' checked' : '') + (n ? '' : ' disabled') + '> Use the same words in every box</label>'; }
    // A list of options with the right one marked (one box's words, or a multiple choice part)
    function optsHtml(x, j, pics) {
      var rs = Array.isArray(x.r) ? x.r : [x.r];
      return '<div class="qe-lns">' + (x.o || []).map(function (o, i) {
        var on = rs.indexOf(o.id) !== -1;
        return line({ cls: on ? 'right' : '', list: 'po:' + j, i: i, f: 'p:' + j + ':o:' + i, v: o.t || '', ph: x.k === 'choice' ? 'Choice ' + letter(i) : 'A word or phrase', say: 'Choice ' + (i + 1) + ' for box ' + (j + 1), pic: pics && o.img, picdel: 'popicdel" data-p="' + j + '" data-i="' + i,
          pre: x.k === 'choice' ? '<span class="qe-lt' + (x.multi ? ' sq' : '') + '">' + letter(i) + '</span>' : '', post: (pics ? '<button type="button" class="qe-ib" data-qe="popic" data-p="' + j + '" data-i="' + i + '" title="Add a picture to this choice" aria-label="Add a picture">' + I.pic + '</button>' : '') + okBtn(on, 'poright', i, 'Make this the right answer', ' data-p="' + j + '"') + ((x.o || []).length > 2 ? xBtn('podel', i, 'Take it out', ' data-p="' + j + '"') : '') });
      }).join('') + '</div>' + ((x.o || []).length < MAX_CHOICES ? plus('poadd', x.k === 'choice' ? 'Add a choice' : 'Add a word', ' data-p="' + j + '"') : '');
    }
    function partsHtml(r) {
      var m = parts(r), h = '';
      if (!m.ps.length) return '<p class="qe-tip">Click where an answer goes in the question, then pick a box from <b>Insert</b>.</p>';
      m.ps.forEach(function (x, j) {
        h += '<div class="qe-part"><div class="qe-parth"><span class="qe-num">' + (j + 1) + '</span><select data-pk="' + j + '" aria-label="Kind of answer for blank ' + (j + 1) + '">' + PARTS.map(function (p2) { return '<option value="' + p2[0] + '"' + (p2[0] === x.k ? ' selected' : '') + '>' + p2[1] + '</option>'; }).join('') + '</select>' + xBtn('pdel', j, 'Take this blank out of the question') + '</div>';
        if (x.k === 'number') h += '<div class="qe-two"><label>Right number<input class="qe-in box ok" type="text" value="' + esc(x.a) + '" data-f="p:' + j + ':a" placeholder="Like 34"></label><label>Also right if it is this close<input class="qe-in box" type="number" min="0" step="any" value="' + esc(x.tol || 0) + '" data-f="p:' + j + ':tol"></label></div><p class="qe-tip">A unit after the number is fine. 0 = exactly this number.</p>';
        else if (x.k === 'text') h += keysHtml('p:' + j + ':keys', '+ right answer, then Enter') + '<p class="qe-tip">Any one of these is right.</p>';
        else if (x.k === 'long') {
          h += (x.keys || []).map(function (_, i) { return '<div class="qe-kp"><b>Point ' + (i + 1) + '</b>' + keysHtml('p:' + j + ':k:' + i, '+ key word, then Enter') + ((x.keys || []).length > 1 ? xBtn('pkdel', i, 'Take out this point', ' data-p="' + j + '"') : '') + '</div>'; }).join('') + plus('pkadd', 'Add a point', ' data-p="' + j + '"') +
            '<label class="qe-inl">At least <input class="qe-in box num" type="number" min="0" max="20" value="' + esc(x.min || 0) + '" data-f="p:' + j + ':min"> sentences</label><p class="qe-tip">Each point counts when the answer uses one of its key words. No key words = any answer counts as right.</p>';
        } else h += optsHtml(x, j, x.k === 'choice') + (x.k === 'choice' ? '<label class="qe-chk"><input type="checkbox" data-multi="' + j + '"' + (x.multi ? ' checked' : '') + '> More than one right answer</label>' : '');
        h += '</div>';
      });
      return sub('Answers', 'one for each ___, in order') + h;
    }
    function writtenHtml(r) {
      var q = Q(), hand = byHand(r), h = inVid(r) ? '' : '<div class="qe-row"><label class="qe-chk"><input type="checkbox" data-auto' + (hand ? '' : ' checked') + '> <b>Auto Grade by key words</b></label><span class="qe-tip">' + (hand ? 'Off: you read the answers and give the points (Results).' : 'You can still change any score in Results.') + '</span></div>';
      var len = C.lenOf(q, r);
      h += sub('Answer length') + '<div class="qe-seg">' + [['short', 'A few words'], ['sentence', '1 sentence'], ['two', '2 sentences'], ['three', '3 sentences']].map(function (o) { return '<button type="button" class="' + (len === o[0] ? 'on' : '') + '" data-qe="len" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
      if (!inVid(r)) h += XT.rubTop(r);
      if (hand) return h;
      var n = C.ideaCount(q, r, 'Idea', 1), i;
      h += sub('Key points', 'a point counts when the answer uses one of its key words');
      for (i = 1; i <= n; i++) h += '<div class="qe-kp"><b>' + i + '</b>' + XT.rubIn(r, i) + keysHtml('Idea ' + i + ' key words', '+ key word, then Enter') + (n > 1 ? xBtn('idel', i, 'Take out point ' + i, ' data-w="Idea"') : '') + '</div>';
      h += (n < 20 ? plus('iadd', 'Add a point', ' data-w="Idea"') : '');
      var w = C.ideaCount(q, r, 'Misconception', 0);
      if (w) { h += sub('Wrong ideas to catch', 'an answer with one of these can\'t earn full points'); for (i = 1; i <= w; i++) h += '<div class="qe-kp bad"><b>✕</b>' + keysHtml('Misconception ' + i + ' key words', '+ word, then Enter') + xBtn('idel', i, 'Take it out', ' data-w="Misconception"') + '</div>'; }
      return h + plus('iadd', 'Catch a wrong idea', ' data-w="Misconception"') + (inVid(r) && !['Idea 1 key words', 'Idea 2 key words'].some(function (f) { return get(r, f).trim(); }) ? '<p class="qe-tip"><b>No key words = any answer that is long enough turns green.</b></p>' : '') + '<p class="qe-tip">Every point = full credit. Some = part of the points. Endings and capitals don\'t matter: <b>balance</b> also counts balanced. A word right after "not" doesn\'t count.</p>';
    }
    /* Label a picture, when the answers aren't words (Donny, 2026-12-24: a lab's data table). Boxes that sit in rows and columns get one
       rule for each column; any others, or on request, one for each box. The rules are the cell "Box rules" (C.rules). */
    // The boxes as a table: [[0, 1, 2], [3, 4, 5]] by place on the picture, or null
    function boxGrid(bx) {
      var rows = [];
      bx.map(function (b, j) { return { j: j, x: b.x, m: b.y + b.h / 2, h: b.h }; }).sort(function (a, b) { return a.m - b.m || a.j - b.j; }).forEach(function (o) {
        var g = rows[rows.length - 1]; if (g && Math.abs(o.m - g.m) <= Math.min(o.h, g.h) / 2) g.l.push(o); else rows.push({ m: o.m, h: o.h, l: [o] });
      });
      rows = rows.map(function (g) { return g.l.sort(function (a, b) { return a.x - b.x; }).map(function (o) { return o.j; }); });
      return rows.length > 1 && rows[0].length > 1 && rows.every(function (g) { return g.length === rows[0].length; }) ? rows : null;
    }
    // The rule of every column with columns in place of boxes ({ k: 'sub', a: '4', b: '6' }), or null when a column's boxes differ
    function colRules(ru, g) {
      var out = [];
      for (var c = 0; c < g[0].length; c++) {
        var all = g.map(function (row) {
          var x = ru.by[row[c] + 1]; if (!x) return null;
          if (x.k !== 'sub') return { k: x.k, a: x.a, b: x.b };
          var to = function (v) { if (v === '') return ''; var i = row.indexOf(Number(v) - 1); return i === -1 ? '?' : String(i + 1); };
          return { k: 'sub', a: to(x.a), b: to(x.b) };
        }), one = JSON.stringify(all[0]);
        if (/"\?"/.test(one) || all.some(function (x) { return JSON.stringify(x) !== one; })) return null;
        out.push(all[0]);
      }
      return out;
    }
    var COLS_NO = 'The boxes in a column have different rules now';
    function byCol(r, bx) {   // { g: the table, cols: its rules } when the rules are shown by column
      var g = boxGrid(bx), ru = C.rules.read(Q(), r), cols = g && colRules(ru, g), words = bx.some(function (_, j) { return get(r, 'Idea ' + (j + 1) + ' key words').trim() && !ru.by[j + 1]; });
      // Settled when the card opens, then only by the two buttons: never because the rules came to match while a number was being typed
      if (E.pan.bycol === undefined) E.pan.bycol = !!cols && !words && Object.keys(ru.by).length > 0; else if (!cols) E.pan.bycol = false;
      return { g: g, ru: ru, cols: cols, on: E.pan.bycol };
    }
    function ruleRow(n, x, count, col, words) {
      var k = x ? x.k : 'words', what = col ? 'column ' : 'box ', pick = function (f, v) {
        var h = '<select data-br="' + n + '" data-brf="' + f + '" aria-label="' + (f === 'a' ? 'Subtract with this ' : 'and this ') + what.trim() + '"><option value="">pick</option>';
        for (var i = 1; i <= count; i++) if (i !== n) h += '<option value="' + i + '"' + (String(i) === v ? ' selected' : '') + '>' + i + '</option>';
        return h + '</select>';
      };
      var h = '<div class="qe-br"><b>' + (col ? 'Column ' : '') + n + '</b><select data-br="' + n + '" data-brf="k" aria-label="What is right in ' + what + n + '">' +
        [['words', col ? 'Pick what is right' : 'These words'], ['any', 'Any answer'], ['num', 'A number from'], ['sub', 'Subtract']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === k ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
      if (k === 'num') h += '<input class="qe-in box num" type="text" inputmode="decimal" value="' + esc(x.a) + '" data-br="' + n + '" data-brf="a" aria-label="Smallest number, ' + what + n + '"> to <input class="qe-in box num" type="text" inputmode="decimal" value="' + esc(x.b) + '" data-br="' + n + '" data-brf="b" aria-label="Largest number, ' + what + n + '">';
      else if (k === 'sub') h += pick('a', x.a) + ' and ' + pick('b', x.b);
      else if (k === 'words' && words) h += '<div class="qe-brw">' + words + '</div>';
      return h + '</div>';
    }
    function rulesHtml(r, bx) {
      var m = byCol(r, bx), h = '';
      if (m.g) h += '<div class="qe-seg"><button type="button" class="' + (m.on ? 'on' : '') + '" data-qe="brcol" data-v="1" aria-pressed="' + m.on + '"' + (m.cols ? '' : ' disabled title="' + COLS_NO + '"') + '>By column</button><button type="button" class="' + (m.on ? '' : 'on') + '" data-qe="brcol" data-v="" aria-pressed="' + !m.on + '">Box by box</button></div>';
      h += '<div class="qe-lns">';
      if (m.on) m.cols.forEach(function (x, c) { h += ruleRow(c + 1, x, m.cols.length, true); });
      else bx.forEach(function (_, j) { h += ruleRow(j + 1, m.ru.by[j + 1], bx.length, false, keysHtml('Idea ' + (j + 1) + ' key words', '+ answer, then Enter')); });
      h += '</div>';
      if ((m.g || m.ru.empty) && Object.keys(m.ru.by).length) h += '<label class="qe-chk"><input type="checkbox" data-brempty' + (m.ru.empty ? ' checked' : '') + '> Extra rows can stay empty</label>';
      if (Object.keys(m.ru.by).some(function (n) { return m.ru.by[n].k === 'sub'; })) h += '<p class="qe-tip">Subtract uses each student\'s own numbers, bigger minus smaller, so it is never negative.</p>';
      return h;
    }
    // The list isn't drawn again while a number is typed, so its By column button is turned on or off here
    function colBtn(x) {
      var b = x.closest('.qe-anscol').querySelector('[data-qe="brcol"][data-v="1"]'), r = openRow(); if (!b || !r) return;
      b.disabled = !byCol(r, C.boxes(Q(), r)).cols; b.title = b.disabled ? COLS_NO : '';
    }
    // A pick or a number in that list. Typing in a number box keeps the box (no redraw until it is left).
    function ruleSet(r, x) {
      var bx = C.boxes(Q(), r), m = byCol(r, bx), n = +x.dataset.br, f = x.dataset.brf, v = x.value.trim().replace(/\s+/g, '');
      (m.on ? m.g.map(function (row) { return { at: row[n - 1] + 1, row: row }; }) : [{ at: n }]).forEach(function (t) {
        if (f === 'k') { if (v === 'words') delete m.ru.by[t.at]; else m.ru.by[t.at] = { k: v, a: '', b: '' }; return; }
        var o = m.ru.by[t.at]; if (!o) return;
        o[f] = o.k === 'sub' && t.row && v ? String(t.row[+v - 1] + 1) : v;
      });
      put(r, 'Box rules', C.rules.text(m.ru), 200);
    }
    function labelHtml(r, k) {
      var drag = k === 'labeldrag', pic = get(r, PIC).trim(), bx = C.boxes(Q(), r), h = '', m = drag ? bank(r, k) : null;
      h += '<div class="qe-seg big"><button type="button" class="' + (drag ? '' : 'on') + '" data-qe="lkind" data-v="label" aria-pressed="' + !drag + '">Students type the labels</button><button type="button" class="' + (drag ? 'on' : '') + '" data-qe="lkind" data-v="labeldrag" aria-pressed="' + drag + '">Students drag the labels</button></div>';
      if (!pic) return h + '<button type="button" class="qe-drop" data-qe="pic">' + I.pic + '<span>Add the picture students label</span><small>Click, or drag a picture here</small></button>';
      h += '<p class="qe-tip">Click the picture to add a box. Drag a box to move it, or its corner to size it.</p><div class="qe-lab"><div><div class="qe-lpic edit"><img src="' + esc(picUrl(pic)) + '" alt="Picture to label" draggable="false">' +
        bx.map(function (b, j) { return '<div class="qe-lbox" data-lb="' + j + '" style="' + boxCss(b) + '"><b>' + (j + 1) + '</b><button type="button" class="qe-lx" data-qe="lbdel" data-i="' + j + '" title="Take out box ' + (j + 1) + '" aria-label="Take out box ' + (j + 1) + '">×</button><span class="qe-lrs" data-size="1"></span></div>'; }).join('') + '</div>' +
        '<div class="qe-row"><button type="button" class="b sm" data-qe="pic">Replace the picture</button><textarea class="qe-in cap" rows="1" data-f="Picture caption" placeholder="Words under the picture (optional)" aria-label="Words under the picture">' + esc(get(r, 'Picture caption')) + '</textarea></div></div><div class="qe-labr">';
      if (!bx.length) return h + '<p class="qe-tip">No boxes yet.</p></div></div>';
      if (!drag) return h + sub('Right answers for each box') + rulesHtml(r, bx) + '</div></div>';
      h += sub('The label for each box') + '<div class="qe-lns">';
      bx.forEach(function (_, j) { h += line({ cls: 'right', f: 'm:r:' + j, v: m.rows[j] ? m.rows[j].s.t : '', ph: 'Label ' + (j + 1), pre: '<span class="qe-num">' + (j + 1) + '</span>' }); });
      h += '</div>';
      h += extraHtml(m.ex, 'Extra labels', 'go in no box');
      return h + '</div></div>';
    }

    /* ---------- feedback, layout, the bottom bar ---------- */
    function fbHtml(r, k) {
      var h = inVid(r) ? sub('Hint when it\'s wrong', 'they see it, then try again') + '<div class="qe-fb"><label class="no"><textarea class="qe-in" rows="1" data-f="Feedback if missed" aria-label="Hint when it is wrong" placeholder="Like: Rewatch from 1:05. What pushes back?">' + esc(get(r, 'Feedback if missed')) + '</textarea></label></div>' : sub('Feedback', 'what students see after they answer') + '<div class="qe-fb"><label class="ok"><b>' + I.ok + 'Correct Answer Feedback</b><textarea class="qe-in" rows="1" data-f="Explanation" placeholder="Why it is right">' + esc(get(r, 'Explanation')) + '</textarea></label><label class="no"><b>✕ If they miss it</b><textarea class="qe-in" rows="1" data-f="Feedback if missed" placeholder="A nudge toward the idea they missed">' + esc(get(r, 'Feedback if missed')) + '</textarea></label></div>';
      if (k === 'choice' || k === 'select') {
        if (!E.pan.each) h += plus('eachfb', 'Feedback for each choice');
        else h += sub('For each choice', 'shown when a student picks it') + '<div class="qe-lns">' + choices(r).map(function (c, j) { return line({ f: 'fb:' + (j + 1), v: c.fb, ph: c.t ? 'What to say if they pick "' + c.t.slice(0, 40) + '"' : 'What to say if they pick it', say: 'Feedback for choice ' + letter(j), pre: '<span class="qe-lt">' + letter(j) + '</span>' }); }).join('') + '</div>';
      }
      return h + XT.boxes(r, k);
    }
    function layHtml(r, k) {
      var place = lc(get(r, 'Picture place')).trim() || 'left', w = Number(get(r, 'Side width')) || 50, h = sub('Layout');
      var seg = function (act, now, list) { return '<div class="qe-seg">' + list.map(function (o) { return '<button type="button" class="' + (now === o[0] ? 'on' : '') + '" data-qe="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (now === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
      h += '<div class="qe-lay">';
      h += '<div><b>Picture and side column</b>' + seg('place', place, [['left', 'Left'], ['right', 'Right'], ['above', 'Above'], ['below', 'Below']]) + '</div>';
      if (place === 'left' || place === 'right') h += '<div><b>How wide it is</b><span class="qe-rng"><input type="range" min="30" max="70" step="5" value="' + (w >= 30 && w <= 70 ? w : 50) + '" data-width aria-label="Width of the side column"><output>' + (w >= 30 && w <= 70 ? w : 50) + '%</output></span></div>';
      h += '<div><b>Beside the answers</b><span class="qe-row">' + (E.pan.side ? '' : '<button type="button" class="b sm" data-qe="sideadd" data-v="Side panel">+ Side text</button>') + (E.pan.vid ? '' : '<button type="button" class="b sm" data-qe="sideadd" data-v="Side video">+ Side video</button>') + (E.pan.side && E.pan.vid ? '<small>Side text and a video are on.</small>' : '') + '</span></div>';
      if (window.QE_TABLE && !isTb(k)) h += QE_TABLE.lay(TB(r, k));
      return h + '</div>';
    }
    function footHtml(r, k) {
      var P = E.pan, own = k === 'label' || k === 'labeldrag', sel = k === 'drop2' ? 'drop' : k === 'labeldrag' ? 'label' : k === 'look' ? 'graph' : k, i = rows().indexOf(r), now = partOf(i), ps = partsList(), gm = game(r), vid = inVid(r);
      var tb = function (act, icon, name, on, say) { return '<button type="button" class="qe-tb' + (on ? ' on' : '') + '" data-qe="' + act + '" aria-pressed="' + !!on + '" title="' + esc(say || name) + '">' + icon + '<span>' + name + '</span></button>'; };
      // Two rows on purpose: what kind of question it is and where it goes, then what can be added to it
      var opt = function (x) { return '<option value="' + x[0] + '"' + (x[0] === sel ? ' selected' : '') + '>' + x[1] + (KIND_MORE[x[0]] ? ' (' + KIND_MORE[x[0]] + ')' : '') + '</option>'; };
      var h = '<select class="qe-kind" data-kind aria-label="Kind of question">' + (k === 'other' ? '<option value="other" selected>Pick a kind</option>' : '') + (two() ? TWO_GROUPS : watch() ? WATCH_GROUPS : gm ? GAME_GROUPS : KIND_GROUPS).map(function (g) {
        return '<optgroup label="' + g[0] + '">' + g[1].split(' ').map(function (id) { return KINDS.filter(function (x) { return x[0] === id; }).map(opt).join(''); }).join('') + '</optgroup>'; }).join('') + '</select>';
      if (work() && !gm && canCheck(r, k) && !escape()) h += '<label class="qe-chk"><input type="checkbox" data-can' + (isX(get(r, 'Students can check')) ? ' checked' : '') + '> Can check</label>';
      h += '<i></i><select data-part aria-label="The part it is in" title="The part it is in">';
      ps.forEach(function (x, j) { var mine = i >= x.first && i < x.first + x.n; h += '<option value="' + j + '"' + (mine ? ' selected' : '') + '>' + esc(x.name || (ps.length > 1 ? 'Before the first part' : 'No part')) + '</option>'; });
      h += '<option value="new">+ New part</option></select>';
      h += '<button type="button" class="qe-ib" data-qe="copy" title="Make a copy" aria-label="Make a copy">' + I.copy + '</button><button type="button" class="qe-ib del" data-qe="del" title="Delete" aria-label="Delete this question">' + I.del + '</button>';
      h += '<u></u>';
      if (vid ? /^(choice|select|tf)$/.test(k) : k !== 'note' && k !== 'look' && k !== 'other') h += tb('fb', I.msg, vid ? 'Hint when wrong' : 'Feedback', P.fb);
      if (!own) h += tb('pic', I.pic, get(r, PIC).trim() ? 'Change picture' : 'Add a picture');
      if (!gm && k !== 'note' && k !== 'look' && k !== 'other') h += tb('hint', I.hint, 'Hint', P.hint);
      if (!gm && (helpFits(r, k) || helpHas(r))) h += tb('help', I.hint, 'Writing help', P.help, 'Sentence starters and a word bank');
      if (!gm && k !== 'stars' && k !== 'other') h += tb('xt', QE_EXTRAS.CLOCK, 'Timer', P.xt, 'A countdown timer on this question');
      if (!gm) h += tb('lay', I.lay, 'Layout', P.lay);
      return h;
    }

    /* ================= opening and closing ================= */
    // fn changes the page; the card stays where it was on the screen
    function hold(n, fn) { var y = n && n.isConnected ? n.getBoundingClientRect().top : null; fn(); if (y != null && n.isConnected) { var d = n.getBoundingClientRect().top - y; if (Math.abs(d) > 0.5) roll(d); } }
    function open(k, o) {
      o = o || {};
      if (E.stu) E.stu = false;
      if (k !== 'dir' && !rowK(k)) return;
      var n = E.nodes[k === 'dir' ? 'dir' : 'q|' + k];
      if (E.open !== k) {
        flush();
        hold(o.stay === false ? null : n, function () { E.open = k; E.cur = null; E.tag = ''; E.pan = k === 'dir' ? {} : panels(rowK(k)); C.address(k); sync(); });
      }
      n = E.nodes[k === 'dir' ? 'dir' : 'q|' + k];
      if (o.show) { var rc = n.getBoundingClientRect(); if (rc.top < topEdge() || rc.bottom > window.innerHeight - 20) roll(rc.top - topEdge() - Math.max(0, Math.min(60, (window.innerHeight - topEdge() - rc.height) / 2))); }
      if (o.f !== null && !(o.f && focusF(o.f, o.c, true, o.all)) && o.f !== undefined) focusF(k === 'dir' ? '@intro' : 'Question', -1, true);
      else if (o.f === undefined) focusF(k === 'dir' ? '@intro' : 'Question', -1, true, o.all);
    }
    function close(by) {
      if (!E.open) return;
      flush();
      var n = by || E.nodes[E.open === 'dir' ? 'dir' : 'q|' + E.open];
      hold(n, function () { E.open = null; E.cur = null; E.tag = ''; E.pan = {}; pop(''); C.address(null); sync(); });
      if (n) { var rc = n.getBoundingClientRect(); if (rc.bottom < topEdge()) roll(rc.top - topEdge()); }   // a long card closed from its bottom: its top comes back
    }
    // A word typed in a chip box and left there counts
    function flush() { each(root.querySelectorAll('[data-f^="chip:"]'), function (x) { if (x.value.trim()) chipAdd(x); }); }

    /* ================= adding, moving, taking out ================= */
    function newCells(type) {
      var c = { 'Question': 'New question', 'Answer type': CELL[type] || '', 'Points': type === 'note' ? '0' : '1' };
      if (type === 'note') c.Question = 'Title';
      if (type === 'written' && watch() && !two()) { c['Grade by hand'] = ''; return c; }
      if (isTb(type)) c[QE_TABLE.CFG] = QE_TABLE.blank(type);
      if (type === 'written') c['Grade by hand'] = 'x';
      if (work() && (!game() || two()) && type !== 'note') c['Students can check'] = 'x';   // a new Classwork question has Check answer (Donny, 2026-12-23), like an imported one
      return c;
    }
    function add(where) {
      if (!Q()) return;
      var list = rows(), r = openRow(), at = list.length, after = r, cells = newCells('choice'), i, made;
      if (where === 'end') after = list[list.length - 1] || null;
      else if (E.pend) after = rowK(E.pend.after);
      else if (!after && E.open !== 'dir') {   // nothing open: after the last one on the screen, or at the end
        after = list[list.length - 1] || null;
      }
      if (after) { i = list.indexOf(after); at = i + 1; if (partOf(i)) cells.Section = partOf(i); }
      if (E.open === 'dir' && where !== 'end') { at = 0; if (list.length && partOf(0)) cells.Section = partOf(0); }
      if (E.pend && where !== 'end') { cells.Section = E.pend.name; }
      before('');
      if (cells.Section) fillParts();
      made = C.insertQ(E.id, cells, at);
      E.fresh[made.id] = true;
      if (where !== 'end') E.pend = null;
      open(keyOf(made), { show: true, stay: false, all: true });
      headSoon();
    }
    // Every question says its own part, so one that moves or is added takes nobody else's with it
    function fillParts() { rows().forEach(function (r, i) { var s = partOf(i); if (s && !get(r, 'Section').trim()) put(r, 'Section', s, 300); }); }
    function copy() {
      var r = openRow(), cells = {}, idH = C.hd(Q(), 'ID'); if (!r) return;
      Object.keys(r.cells).forEach(function (h) { if (h !== idH && String(r.cells[h]).trim()) cells[h] = r.cells[h]; });
      // put in order and mixed answers keep IDs inside: the copy gets its own
      if (cells.Blanks) try {
        cells.Blanks = JSON.stringify(JSON.parse(cells.Blanks).map(function (x) {
          var have = [], map = {}, one1 = function (o) { var id = rid(have); have.push(id); map[o.id] = id; o.id = id; return o; };
          if (x.id && !x.k) return { id: rid(), t: x.t };
          if (x.o) { x.o = x.o.map(one1); x.r = Array.isArray(x.r) ? x.r.map(function (y) { return map[y]; }).filter(Boolean) : map[x.r] || ''; }
          return x;
        }));
      } catch (e) { /* as it is */ }
      before('');
      if (partOf(rows().indexOf(r))) { fillParts(); cells.Section = partOf(rows().indexOf(r)); }
      var made = C.insertQ(E.id, cells, rows().indexOf(r) + 1);
      open(keyOf(made), { show: true, stay: false });
      C.toast('Copied. This is the copy.'); headSoon();
    }
    function del() {
      var r = openRow(); if (!r) return;
      var num = C.kindOf(Q(), r) === 'note' ? 0 : C.num1(Q(), r), i = rows().indexOf(r), below = rows()[i + 1], y = E.nodes['q|' + keyOf(r)].getBoundingClientRect().top;
      before('');
      // its part's name goes on with the question under it
      if (get(r, 'Section').trim()) fillParts();
      C.dropQ(E.id, r);
      E.open = null; E.cur = null; E.pan = {}; C.address(null); sync(); headSoon();
      var n = below && E.nodes['q|' + keyOf(below)]; if (n) { var d = n.getBoundingClientRect().top - Math.max(topEdge(), y); if (n.getBoundingClientRect().top < topEdge()) roll(d); }
      var last = E.undo[E.undo.length - 1];
      C.toast(num ? 'Question ' + num + ' is gone.' : 'The text card is gone.', function () { if (E.undo[E.undo.length - 1] === last) undo(); else { C.insertQ(E.id, r.cells, Math.min(i, rows().length)); sync(); headSoon(); } });
    }
    function moveTo(r, onto, after) {
      if (!r || !onto || r === onto) return;
      before('');
      var n = E.nodes['q|' + keyOf(r)];
      C.moveQAt(E.id, r, 'at', onto, after);
      sync(); headSoon();
      n = E.nodes['q|' + keyOf(r)];
      if (n) { n.classList.add('moved'); setTimeout(function () { n.classList.remove('moved'); }, 1200); }
    }
    function nudge(k, up) { var r = rowK(k), i = rows().indexOf(r), onto = rows()[i + (up ? -1 : 1)]; if (!r || !onto) return; moveTo(r, onto, !up); var g = E.nodes['q|' + k] && E.nodes['q|' + k].querySelector('.qe-grip'); if (g) { g.focus({ preventScroll: true }); seen(g.closest('.qe-card')); } }
    // A new part: a heading over the questions after the open one (or a place for new ones at the end)
    function addPart() {
      if (!Q()) return;
      if (E.pend) { focusF('pend', -1, false, true); return; }
      var list = rows(), names = partsList().map(function (x) { return x.name; }), k = names.filter(Boolean).length + 1, r = openRow(), i = r ? list.indexOf(r) : list.length - 1, name, rest;
      while (names.indexOf('Part ' + k) !== -1) k++;
      name = 'Part ' + k;
      before('');
      if (E.open === 'dir' && list.length && !partOf(0)) { runFrom(0).forEach(function (x) { put(x, 'Section', name, 300); }); sync(); focusF('sec:' + keyOf(list[0]), -1, false, true); headSoon(); return; }
      rest = i >= 0 ? runFrom(i).slice(1) : [];
      if (rest.length) { rest.forEach(function (x) { put(x, 'Section', name, 300); }); sync(); focusF('sec:' + keyOf(rest[0]), -1, false, true); }
      else { E.pend = { name: name, after: i >= 0 ? keyOf(list[i]) : '' }; sync(); focusF('pend', -1, false, true); }
      headSoon();
    }
    function partDel(key) {
      if (key === 'pend') { before(''); E.pend = null; sync(); return; }
      var r = rowK(key.slice(4)), i = rows().indexOf(r); if (i === -1) return;
      var name = partOf(i), to = i ? partOf(i - 1) : '', run = runFrom(i);
      before(''); fillParts();
      run.forEach(function (x) { put(x, 'Section', to, 300); });
      sync(); headSoon();
      C.toast('The heading "' + name + '" is off. Its questions stay.', undoThis());
    }
    function toPart(v) {
      var r = openRow(), ps = partsList(), i = rows().indexOf(r); if (!r) return;
      if (v === 'new') {
        var names = ps.map(function (x) { return x.name; }), k = names.filter(Boolean).length + 1; while (names.indexOf('Part ' + k) !== -1) k++;
        before(''); fillParts();
        var run = runFrom(i), last = run[run.length - 1], n = E.nodes['q|' + keyOf(r)];
        hold(n, function () { if (last !== r) C.moveQAt(E.id, r, 'at', last, true); put(r, 'Section', 'Part ' + k, 0); sync(); });
        focusF('sec:' + keyOf(r), -1, false, true); headSoon(); return;
      }
      var p0 = ps[+v], end = p0 && rows()[p0.first + p0.n - 1];
      if (!end || (i >= p0.first && i < p0.first + p0.n)) return;
      hold(E.nodes['q|' + keyOf(r)], function () { moveTo(r, end, true); });
      C.toast('Moved to ' + (p0.name ? '"' + p0.name + '"' : 'the first questions') + '.', undoThis());
    }

    /* ================= another kind of question ================= */
    // What the question holds now, in a shape every kind can use
    function holds(r, k) {
      var o = { words: [], right: [], pairs: [] }, m, i;   // words: the choices; right: the right words, in order; pairs: [left, right]
      var words = function (list) { list.forEach(function (w) { w = one(w).trim(); if (w && o.words.indexOf(w) === -1) o.words.push(w); }); };
      if (k === 'choice' || k === 'select') { m = choices(r); words(m.map(function (c) { return c.t; })); o.right = m.filter(function (c) { return c.right; }).map(function (c) { return c.t.trim(); }); o.list = m; }
      else if (k === 'drop') { m = drops(r); words(m.words); o.right = m.right.map(function (x) { return x >= 0 ? m.words[x].trim() : ''; }); }
      else if (k === 'dragwords' || k === 'labeldrag') { m = bank(r, k); words(allOf(m).map(function (s) { return s.t; })); o.right = m.rows.map(function (x) { return x.s.t.trim(); }); }
      else if (k === 'match') { m = bank(r, k); words(allOf(m).map(function (s) { return s.t; })); o.pairs = m.rows.map(function (x) { return [x.l, x.s.t]; }); }
      else if (k === 'sort') { m = sorts(r); words(m.groups.map(function (g) { return g.t; })); o.pairs = m.cards.map(function (c) { return [c.t, (m.groups[c.g] || {}).t || '']; }); }
      else if (k === 'grid') { m = grid(r); words(m.heads); o.pairs = m.rows.map(function (x) { return [x.t, x.g >= 0 ? m.heads[x.g] : '']; }); }
      else if (k === 'order') { m = steps(r); words(m.items.map(function (x) { return x.t; })); }
      else if (k === 'short') { o.right = C.chips(get(r, 'Idea 1 key words')); words(o.right); }
      else if (k === 'label') { for (i = 1; i <= C.boxes(Q(), r).length; i++) o.right.push(C.chips(get(r, 'Idea ' + i + ' key words'))[0] || ''); words(o.right); }
      else if (k === 'mixed' || k === 'drop2') {
        m = parts(r); o.ps = m.ps;
        m.ps.forEach(function (x) { if (x.o) { words(x.o.map(function (y) { return y.t || ''; })); var g = x.o.filter(function (y) { return (Array.isArray(x.r) ? x.r : [x.r]).indexOf(y.id) !== -1; })[0]; o.right.push(g ? g.t : ''); } else o.right.push(x.k === 'number' ? String(x.a || '') : x.k === 'text' ? String(x.keys || '').split(/[|,;]/)[0].trim() : ''); });
        words(o.right);
      }
      else { m = XT.words(r, k); if (m) { o.right = m; words(m); } }
      return o;
    }
    function wordPart(kind, words, right) {
      var x = newPart(kind); x.o = []; var have = [];
      words.forEach(function (w) { var id = rid(have); have.push(id); x.o.push({ id: id, t: w }); if (w === right) { if (kind === 'drop') x.r = id; else x.r.push(id); } });
      while (x.o.length < 2) { var d = rid(have); have.push(d); x.o.push({ id: d, t: '' }); }
      return x;
    }
    function setKind(to, really) {
      var r = openRow(), was = r && kindOf(r), list, m, i, n, made = false;
      if (!r || to === was || (to === 'drop' && was === 'drop2') || (to === 'label' && was === 'labeldrag' && !really) || (to === 'graph' && was === 'look')) { sync(); return; }
      var h = holds(r, was), put3 = function (name, v) { put(r, name, v, 200); };
      before('');
      XT.from(r, was, to);
      delete E.M[r.id]; delete E.stash[r.id]; delete E.asMixed[r.id]; delete E.drop2[r.id];
      E.fresh[r.id] = true; delete E.ready[r.id];   // its answers are made again for the new kind
      if (to === 'mixed') E.asMixed[r.id] = true;
      put3('Answer type', CELL[to]);
      if ((was === 'note' || was === 'look') && get(r, 'Points').trim() === '0') put3('Points', '1');
      if (to === 'note') put3('Points', '0');
      if (to === 'draw' && !get(r, 'Points').trim()) put3('Points', '1');
      if (to !== 'written') put3('Grade by hand', '');
      var wantRight = /^(choice|select|tf|drop|grid|match|sort|dragwords|labeldrag|areas)$/.test(to);
      if (!wantRight) put3('Right choice', '');
      if (to !== 'mixed' && to !== 'order') put3('Blanks', '');
      if (isTb(was) && !isTb(to)) put3(QE_TABLE.CFG, '');
      if (isTb(to)) { put3(QE_TABLE.CFG, QE_TABLE.blank(to)); for (i = 1; i <= 60; i++) { put3('Idea ' + i + ' key words', ''); put3('Idea ' + i + ' hint', ''); } }
      n = gaps(r);
      if (to === 'choice' || to === 'select') {
        list = h.list || h.words.slice(0, MAX_CHOICES).map(function (w) { return { t: w, pic: '', fb: '', right: h.right.indexOf(w) !== -1 }; });
        while (list.length < 2) list.push({ t: '', pic: '', fb: '' });
        if (was === 'short' || !list.some(function (c) { return c.t; })) while (list.length < 4) list.push({ t: '', pic: '', fb: '' });
        if (to === 'choice') { var got = false; list.forEach(function (c) { if (c.right && got) c.right = false; if (c.right) got = true; }); }
        saveChoices(r, list);
      } else if (to === 'tf') { var tw = lc(h.right[0]); put3('Right choice', tw === 'true' ? 'TRUE' : tw === 'false' ? 'FALSE' : ''); }
      else if (to === 'short') { if (!get(r, 'Idea 1 key words').trim() || h.right.filter(Boolean).length) put3('Idea 1 key words', h.right.filter(Boolean).join(', ') || get(r, 'Idea 1 key words'));
        // one line of right answers: a second idea left behind would be needed too, out of sight
        for (i = 1; i <= 60; i++) [i > 1 && 'Idea ' + i + ' key words', i > 1 && 'Idea ' + i + ' hint', 'Misconception ' + i + ' key words', 'Misconception ' + i + ' hint', 'Misconception ' + i + ' feedback'].forEach(function (nm) { if (nm) put3(nm, ''); });
        show(r, 'Idea', 1); }
      else if (to === 'drop') { saveWords(r, h.words.length ? h.words.slice(0, MAX_WORDS) : ['', '', '']); var dw = drops(r).words.map(function (w) { return w.trim(); }); list = []; for (i = 0; i < n; i++) list.push(h.right[i] ? dw.indexOf(h.right[i]) : -1); saveDrops(r, list); }
      else if (to === 'dragwords' || to === 'labeldrag') {
        n = to === 'dragwords' ? n : C.boxes(Q(), r).length;
        m = { id: r.id, rows: [], ex: [] }; for (i = 0; i < n; i++) addPlace(m, h.right[i] || '');
        h.words.forEach(function (w) { if (!allOf(m).some(function (s) { return lc(s.t) === lc(w); })) m.ex.push(mixIn(m, { t: w })); });
        saveBank(r, to, m);
      } else if (to === 'match' || to === 'sort' || to === 'grid') {
        var pairs = h.pairs.filter(function (x) { return x[0] || x[1]; });
        if (to === 'match') { m = { id: r.id, rows: [], ex: [] }; pairs.forEach(function (x) { addPlace(m, x[1]).l = x[0]; }); while (m.rows.length < 3) addPlace(m, '');
          h.words.forEach(function (w) { if (!allOf(m).some(function (s) { return lc(s.t) === lc(w); })) m.ex.push(mixIn(m, { t: w })); }); saveBank(r, to, m); }
        else {
          var heads = h.words.slice(0, to === 'sort' ? 8 : MAX_CHOICES); while (heads.length < 2) heads.push('');
          if (to === 'grid') { m = { heads: heads, rows: pairs.map(function (x) { return { t: x[0], g: heads.indexOf(one(x[1]).trim()) }; }) }; while (m.rows.length < 2) m.rows.push({ t: '', g: -1 }); saveGrid(r, m); }
          else { m = { groups: heads.map(function (t) { return { t: t }; }), cards: pairs.map(function (x) { return { t: x[0], g: Math.max(0, heads.indexOf(one(x[1]).trim())) }; }) }; m.cards.forEach(function (c, z) { c.z = z; }); saveSort(r, m); }
        }
      } else if (to === 'order') { list = (was === 'match' || was === 'sort' || was === 'grid' ? h.pairs.map(function (x) { return x[0]; }) : h.words).filter(Boolean); m = { items: [] }; var ids = []; list.forEach(function (t) { var id = rid(ids); ids.push(id); m.items.push({ id: id, t: t }); }); while (m.items.length < 3) { var d2 = rid(ids); ids.push(d2); m.items.push({ id: d2, t: '' }); } saveSteps(r, m); }
      else if (to === 'label') {
        // the typed answers of a box stay when its label is one of them
        for (i = 1; i <= 60 && was === 'labeldrag'; i++) { var lw = h.right[i - 1] || '', ln = 'Idea ' + i + ' key words'; if (!lw || !C.chips(get(r, ln)).some(function (w) { return lc(w) === lc(lw); })) put3(ln, lw.replace(/[,;]/g, ' ')); }
      }
      else if (to === 'mixed') {
        list = [];
        if (h.ps) list = h.ps;
        else if (was === 'drop' || was === 'dragwords') for (i = 0; i < n; i++) list.push(wordPart('drop', h.words, h.right[i]));
        else {
          var np = was === 'choice' || was === 'select' ? h.words.length ? wordPart('choice', h.words, null) : null : was === 'short' ? newPart(/^-?[\d.,]+$/.test(h.right[0] || '') ? 'number' : 'text') : null;
          if (np) {
            if (np.k === 'choice') { np.o.forEach(function (o) { if (h.right.indexOf(o.t) !== -1) np.r.push(o.id); }); np.multi = was === 'select'; }
            if (np.k === 'number') np.a = h.right[0]; if (np.k === 'text') np.keys = h.right.join(', ');
            if (!n) { put3('Question', get(r, 'Question').replace(/\s+$/, '') + (np.k === 'choice' ? '\n___' : ' ___')); n = 1; made = true; }
            list.push(np);
          }
        }
        while (list.length < n) list.push(newPart('text'));
        saveParts(r, { ps: list.slice(0, n) });
      } else if (to === 'written') { var any = false; for (i = 1; i <= 60; i++) if (get(r, 'Idea ' + i + ' key words').trim()) any = true; if (was === 'short' || !any) { if (was !== 'short' || !any) put3('Grade by hand', 'x'); } }
      XT.to(r, was, to, h);
      E.pan = panels(r);
      sync(); headSoon();
      // the new ___ went on a line of its own at the end: the typing spot stays with the words before it
      if (made && E.qRow === r.id && E.qAt != null) { var qx = boxF('Question'); if (qx) E.qAt = Math.min(E.qAt, qx.textContent.replace(/\s*___\s*$/, '').length); }
      C.toast('Now: ' + lc(kindName(to)) + '.', undoThis());
    }
    // Dropdown: one list of words for every box, or a list for each
    function sameWords(on) {
      var r = openRow(), m, i, h = holds(r, kindOf(r)); if (!r) return;
      change(function () {
        delete E.M[r.id]; delete E.stash[r.id]; delete E.drop2[r.id];
        if (on) { put(r, 'Answer type', CELL.drop, 200); put(r, 'Blanks', '', 200); saveWords(r, h.words.slice(0, MAX_WORDS)); var w = drops(r).words.map(function (x) { return x.trim(); }); saveDrops(r, h.right.map(function (x) { return x ? w.indexOf(x) : -1; })); }
        else { var n = gaps(r), list = []; for (i = 0; i < n; i++) list.push(wordPart('drop', h.words, h.right[i])); put(r, 'Answer type', CELL.mixed, 200); put(r, 'Right choice', '', 200); m = { ps: list }; saveParts(r, m); }
      });
    }

    /* ================= typing ================= */
    // What a box holds goes to its cell. f: the box's name (data-f)
    function write(x) {
      var f = x.dataset.f, v = x.isContentEditable ? C.richValue(x) : x.value, r, m, a, p2;
      if (f === '@intro') { if (C.sv(E.id, 'intro') !== undefined) C.setS(E.id, { intro: v }); return; }
      r = openRow(); if (!r) return;
      if (XT.write(r, f, v)) return;
      var k = kindOf(r);
      if (f === 'Question') {
        var was = gaps(r);
        if (hasGaps(k)) gapsWere(r, k);
        put(r, f, v);
        r = C.rowOf(E.id, r.id) || r;
        var now = gaps(r);
        if (hasGaps(k) && was !== now) { var c = gapsBefore(x); gapsMoved(r, k, was, now, c < 0 ? now : c); }
        else E.part = null;
        return;
      }
      if (f === AT && AT) { var tv = ASG_VT.read(v); if (tv == null || !isNaN(tv)) put(r, f, tv == null ? '' : ASG_VT.clock(tv)); return; }   // half typed ("1:"): kept in the box, put right when he leaves it
      if (f === 'Points') { if (v !== '' && Number(v) >= 0) put(r, f, String(Number(v))); return; }
      if (f === 'Side video') { put(r, f, v.trim()); return; }
      if (/^(Side panel|Explanation|Feedback if missed|Hint|Picture caption|Sentence starters \(one per line\)|Word bank \(commas between\))$/.test(f)) { put(r, f, v); return; }
      if (/^raw:/.test(f)) { chipSet(f.slice(4), v); return; }
      if (/^tb:/.test(f)) { QE_TABLE.write(TB(r, k), f, v); return; }
      p2 = f.split(':');
      if (p2[0] === 'ch') { a = choices(r); if (a[+p2[1] - 1]) { a[+p2[1] - 1].t = v; saveChoices(r, a); } }
      else if (p2[0] === 'fb') put(r, 'Choice ' + p2[1] + ' feedback', v);
      else if (p2[0] === 'd') { a = drops(r).words; a[+p2[1] - 1] = one(v); saveWords(r, a); }
      else if (p2[0] === 'g') { m = grid(r); if (p2[1] === 'c') m.heads[+p2[2]] = one(v); else m.rows[+p2[2]].t = v; saveGrid(r, m); }
      else if (p2[0] === 'm') { m = bank(r, k); if (p2[1] === 'l') m.rows[+p2[2]].l = v; else if (p2[1] === 'r') m.rows[+p2[2]].s.t = v; else if (m.ex[+p2[2]]) m.ex[+p2[2]].t = v; saveBank(r, k, m); }
      else if (p2[0] === 's') { m = sorts(r); if (p2[1] === 'g') m.groups[+p2[2]].t = v; else m.cards[+p2[2]].t = v; saveSort(r, m); }
      else if (p2[0] === 'o') { m = steps(r); m.items[+p2[1]].t = v; saveSteps(r, m); }
      else if (p2[0] === 'p') {
        m = parts(r); a = m.ps[+p2[1]]; if (!a) return;
        if (p2[2] === 'o') a.o[+p2[3]].t = one(v); else if (p2[2] === 'a') a.a = v.trim(); else if (p2[2] === 'tol') a.tol = Math.max(0, Number(v) || 0); else if (p2[2] === 'min') a.min = Math.max(0, Math.min(20, Math.round(Number(v)) || 0));
        saveParts(r, m);
      }
    }
    function onInput(e) {
      var x = e.target, f = x.dataset && x.dataset.f;
      if (x.dataset && x.dataset.width !== undefined) { x.parentNode.querySelector('output').textContent = x.value + '%'; var mid = x.closest('.qe-card').querySelector('.qe-mid'); mid.style.setProperty('--s', x.value + 'fr'); mid.style.setProperty('--a', (100 - x.value) + 'fr'); return; }
      if (x.dataset && x.dataset.tryt) { var tk = x.closest('[data-k]').dataset.k.slice(2); E.tries[tk] = x.value; tied(tk); return; }
      if (x.dataset && x.dataset.br !== undefined && x.tagName === 'INPUT') { before('br:' + E.open + ':' + x.dataset.br + x.dataset.brf); ruleSet(openRow(), x); E.typing = x.closest('[data-r]') || x.closest('[data-k]'); sync(); E.typing = null; headSoon(); colBtn(x); return; }
      if (!f || /^(chip|sec):|^pend$/.test(f)) return;
      if (x.nodeName === 'TEXTAREA') C.fit(x);
      if (x.isContentEditable && !x.textContent.trim() && !x.querySelector('img,table,li')) { if (x.innerHTML && !/\n|<div|<br>.*<br>/.test(x.innerHTML)) x.innerHTML = ''; }
      before('t:' + E.open + ':' + f);
      if (x.isContentEditable) picsMoved(x);
      write(x);
      if (f === 'Question') { E.qAt = caret(x); E.qRow = E.open; }
      E.typing = x.closest('[data-r]') || x.closest('[data-k]');
      sync();
      E.typing = null;
      if (f === QE_HELP.ST) { var hr = openRow(), ho = x.parentNode.querySelector('.qe-hpown'); if (hr && ho) ho.innerHTML = QE_HELP.own({ starters: x.value, auto: helpAuto(hr, kindOf(hr)) }); }
      headSoon();
    }
    // The name of a part is kept when the teacher leaves its box (half a name could be the name of the part beside it)
    function partName(x) {
      var f = x.dataset.f, v = x.value.replace(/\s+/g, ' ').trim().slice(0, 120);
      if (f === 'pend') { if (E.pend) { if (v) E.pend.name = v; x.value = E.pend.name; } return; }
      var r = rowK(f.slice(4)), i = rows().indexOf(r); if (i === -1) return;
      if (!v || v === partOf(i)) { x.value = partOf(i); return; }
      var run = runFrom(i);
      change(function () { fillParts(); run.forEach(function (y) { put(y, 'Section', v, 200); }); });
    }
    function chipAdd(x) {
      var f = x.dataset.f.slice(5), had = C.chips(chipGet(f).replace(/\|/g, ',')), v = x.value.trim();
      if (/^\d{1,3}(,\d{3})+$/.test(v)) v = v.replace(/,/g, '');
      C.chips(v).forEach(function (w) { if (!had.some(function (h) { return lc(h) === lc(w); })) had.push(w); });
      x.value = '';
      before(''); chipSet(f, had); sync(); headSoon();
      return f;
    }
    // Lines of answers: the next line, a new one after the last, and taking an empty one out
    var LINES = { ch: ['chadd', 'chdel', 2], d: ['dwadd', 'dwdel', 2], o: ['stadd', 'stdel', 2] };
    function lineAt(f) {
      var q2 = f.split(':'), n = q2.length - 1, base = q2.slice(0, n).join(':') + ':', i = +q2[n];
      return { base: base, i: i, kind: q2[0] === 'p' ? q2[2] === 'o' ? 'p' : '' : q2[0] };
    }
    function enter(x) {
      if (AT && x.dataset.f === AT) { x.blur(); return; }
      var f = x.dataset.f, L = lineAt(f), r = openRow(), next = boxF(L.base + (L.i + 1)), act2 = null;
      if (L.kind === 'm' && L.base === 'm:l:') { focusF('m:r:' + L.i); return; }
      if (L.kind === 'm' && L.base === 'm:r:' && kindOf(r) === 'match') { if (boxF('m:l:' + (L.i + 1))) focusF('m:l:' + (L.i + 1)); else run('madd', {}); return; }
      if (L.kind === 's' && L.base === 's:c:') { var g = sorts(r).cards[L.i].g; run('scadd', { i: String(g) }); return; }
      if (next) { focusF(L.base + (L.i + 1)); return; }
      if (!x.value.trim()) return;
      if (LINES[L.kind]) act2 = LINES[L.kind][0]; else if (L.kind === 'p') { run('poadd', { p: L.base.split(':')[1] }); return; } else if (L.base === 'g:r:') act2 = 'gradd'; else if (L.base === 'm:x:') act2 = 'mxadd';
      if (act2) run(act2, {});
    }
    function emptyLine(x) {
      var L = lineAt(x.dataset.f), n = 0; while (boxF(L.base + (n + (/^(ch|d):$/.test(L.base) ? 1 : 0)))) n++;
      var i = /^(ch|d):$/.test(L.base) ? L.i - 1 : L.i;
      if (x.value || x.closest('.qe-ln') && x.closest('.qe-ln').querySelector('.qe-lpicw')) return false;
      if (L.base === 'm:x:') run('mxdel', { i: String(i) }); else if (L.base === 's:c:') { run('scdel', { i: String(i) }); return true; }
      else if (LINES[L.kind] && n > LINES[L.kind][2]) run(LINES[L.kind][1], { i: String(i) });
      else if (L.kind === 'p' && n > 2) run('podel', { i: String(i), p: L.base.split(':')[1] });
      else return false;
      focusF(L.base + Math.max(L.i - 1, /^(ch|d):$/.test(L.base) ? 1 : 0));
      return true;
    }
    function onKey(e) {
      var x = e.target, f = x.dataset && x.dataset.f, ctrl = e.ctrlKey || e.metaKey, key = String(e.key).toLowerCase();
      if (!root.isConnected || (C.layer && C.layer.firstChild && C.layer.contains(x))) return;
      if (ctrl && !e.altKey && (key === 'z' || key === 'y') && (root.contains(x) || x === document.body)) {
        if (f && /^(chip|sec):|^pend$/.test(f) && x.value && x.value !== x.defaultValue) return;
        e.preventDefault(); if (key === 'y' || e.shiftKey) redo(); else undo();
        return;
      }
      if (!root.contains(x)) return;
      if (key === 'escape') { if (E.pop) { pop(''); return; } if (E.open) { var k0 = E.open; close(); var cn = E.nodes[k0 === 'dir' ? 'dir' : 'q|' + k0]; if (cn) cn.focus({ preventScroll: true }); } return; }
      if (x.dataset.lk && key === 'enter') { e.preventDefault(); linkGo(); return; }
      if (ctrl && key === 'k' && x.isContentEditable) { e.preventDefault(); pop('link'); return; }
      if (x.dataset.drag && (key === 'arrowup' || key === 'arrowdown')) { e.preventDefault(); nudge(x.dataset.drag, key === 'arrowup'); return; }
      if (x.dataset.open && (key === 'enter' || key === ' ')) { e.preventDefault(); open(x.dataset.open); return; }
      if (!f || e.isComposing) return;
      if (/^chip:/.test(f)) {
        if (key === 'enter' || (key === ',' && !/^\d{1,3}(,\d{3})*$/.test(x.value))) { e.preventDefault(); if (x.value.trim()) { var cf = chipAdd(x); focusF('chip:' + cf); } }
        else if (key === 'backspace' && !x.value) { var had = C.chips(chipGet(f.slice(5)).replace(/\|/g, ',')); if (had.length) { e.preventDefault(); change(function () { chipSet(f.slice(5), had.slice(0, -1)); }); focusF(f); } }
        return;
      }
      if (/^sec:|^pend$/.test(f)) { if (key === 'enter') { e.preventDefault(); x.blur(); } return; }
      if (/^tb:/.test(f)) { if (key === 'enter') { e.preventDefault(); QE_TABLE.next(f).some(function (y) { return focusF(y); }); } return; }
      if (/^(ch|d|o|m|s|g|p):/.test(f) && x.nodeName === 'TEXTAREA') {
        if (key === 'enter' && !(e.shiftKey && /^ch:/.test(f))) { e.preventDefault(); enter(x); }
        else if (key === 'backspace' && !x.value && !e.repeat && emptyLine(x)) e.preventDefault();
      }
    }
    function onPaste(e) {
      var x = e.target.closest ? e.target.closest('[data-f]') : null, d = e.clipboardData; if (!x || !d) return;
      e.stopPropagation();
      var f = x.dataset.f, file = Array.prototype.filter.call(d.files || [], function (y) { return /^image\//.test(y.type); })[0], html = d.getData('text/html'), text = d.getData('text/plain');
      if (file && !text.trim()) { e.preventDefault(); picAt(f, file); return; }
      if (x.isContentEditable) {
        e.preventDefault();
        if (html) { var v = clean(html); if (v) { document.execCommand('insertHTML', false, C.richHtml(v)); return; } }
        document.execCommand('insertText', false, text.replace(/\r/g, ''));
        return;
      }
      if (/^tb:/.test(f) && openRow()) { if (QE_TABLE.paste(TB(openRow(), kindOf(openRow())), f, text)) e.preventDefault(); return; }
      var L = lineAt(f), ls = text.split(/\r?\n/).map(function (t) { return t.trim(); }).filter(String), r = openRow();
      if (ls.length < 2 || !r || !LINES[L.kind]) return;
      // several lines pasted in a list: one line each
      e.preventDefault();
      change(function () {
        var i, list, at = L.kind === 'o' ? L.i : L.i - 1;
        ls = ls.map(function (t) { return t.replace(/^(?:[A-Za-z]|\d{1,2})[.)]\s+/, '').replace(/^[•*-]\s+/, ''); });
        if (L.kind === 'ch') { list = choices(r); ls.forEach(function (t, j) { if (at + j >= MAX_CHOICES) return; if (list[at + j]) list[at + j].t = t; else list.push({ t: t, pic: '', fb: '' }); }); saveChoices(r, list); }
        else if (L.kind === 'd') { list = drops(r).words; for (i = 0; i < ls.length && at + i < MAX_WORDS; i++) list[at + i] = ls[i]; saveWords(r, list); }
        else { var m = steps(r); ls.forEach(function (t, j) { if (at + j >= 20) return; if (m.items[at + j]) m.items[at + j].t = t; else m.items.push({ id: rid(m.items.map(function (y) { return y.id; })), t: t }); }); saveSteps(r, m); }
      });
      focusF(f);
    }
    // Pasted words keep bold, lists, tables, links and colors; not another page's fonts, white backgrounds or pictures
    function clean(html) {
      var d = new DOMParser().parseFromString(html, 'text/html').body;
      each(d.querySelectorAll('script,style,meta,title,link,img,svg,button,input'), function (n) { n.remove(); });
      each(d.querySelectorAll('b,strong'), function (n) { if (/^(normal|[1-4]00)$/.test(n.style.fontWeight)) { while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n); n.remove(); } });
      each(d.querySelectorAll('[style],[color]'), function (n) {
        var m = /(\d+)\D+(\d+)\D+(\d+)/.exec(n.style.color); if (m && Math.max(+m[1], +m[2], +m[3]) < 90) n.style.color = '';
        m = /(\d+)\D+(\d+)\D+(\d+)/.exec(n.style.backgroundColor); if (m && Math.min(+m[1], +m[2], +m[3]) > 238) n.style.backgroundColor = '';
      });
      each(d.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (n) { var p3 = document.createElement('div'), b = document.createElement('b'); while (n.firstChild) b.appendChild(n.firstChild); p3.appendChild(b); n.parentNode.replaceChild(p3, n); });
      // line ends inside the page's code are spaces, not new lines
      var w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), t; while ((t = w.nextNode())) t.nodeValue = t.nodeValue.replace(/[\r\n\t ]+/g, ' ');
      return C.richValue(d).replace(/^ +/gm, '');
    }

    /* ================= the toolbar ================= */
    function pw(name, face, title) { return '<span class="qe-pw" data-pw="' + name + '"><button type="button" class="qe-t" data-qe="pop" data-v="' + name + '" title="' + title + '" aria-label="' + title + '" aria-haspopup="true">' + face + '</button></span>'; }
    function tl(v, face, title) { return '<button type="button" class="qe-t" data-qe="tool" data-v="' + v + '" title="' + title + '" aria-label="' + title + '">' + face + '</button>'; }
    var SEP = '<span class="qe-sep"></span>';
    bar.innerHTML = pw('size', 'Size <i>▾</i>', 'Size of the words') + SEP + tl('bold', '<b>B</b>', 'Bold (Ctrl+B)') + tl('italic', '<i class="it">I</i>', 'Italic (Ctrl+I)') + tl('underline', '<u>U</u>', 'Underline (Ctrl+U)') + tl('strikeThrough', '<s>S</s>', 'Cross out') + pw('color', '<span class="qe-ca">A</span>', 'Color of the words') + pw('mark', '<span class="qe-hl">ab</span>', 'Highlight') + SEP +
      tl('superscript', 'x<sup>2</sup>', 'Raised, like x²') + tl('subscript', 'x<sub>2</sub>', 'Lowered, like H₂O') + SEP + tl('insertUnorderedList', I.ul, 'Bulleted list') + tl('insertOrderedList', I.ol, 'Numbered list') + SEP + tl('justifyLeft', I.left, 'Line up on the left') + tl('justifyCenter', I.mid, 'Center') + tl('justifyRight', I.right, 'Line up on the right') + SEP +
      pw('link', I.link, 'Link (Ctrl+K)') + tl('pic', I.pic, 'Picture') + pw('table', I.table, 'Table') + pw('sym', 'Ω', 'Science symbols') + SEP + '<button type="button" class="qe-t" data-qe="undo" title="Undo (Ctrl+Z)" aria-label="Undo">' + I.undo + '</button><button type="button" class="qe-t" data-qe="redo" title="Redo (Ctrl+Y)" aria-label="Redo">' + I.redo + '</button>' + tl('removeFormat', 'T<sub>x</sub>', 'Clear the formatting');
    each(bar.querySelectorAll('button'), function (b) { b.dataset.t0 = b.title; });
    function curBox() {
      var a = document.activeElement;
      if (a && root.contains(a) && a.dataset.f && !/^(chip|sec):|^pend$/.test(a.dataset.f)) E.cur = a;
      return E.cur && root.contains(E.cur) ? E.cur : null;
    }
    function takesPic(f) { return /^(@intro|Question|Side panel|ch:)/.test(f) || (/^p:\d+:o:/.test(f) && openRow() && (parts(openRow()).ps[+f.split(':')[1]] || {}).k === 'choice'); }
    function paintBar() {
      var x = E.stu ? null : curBox(), rich = !!(x && x.isContentEditable), text = !!(x && !rich && x.type !== 'number' && x.type !== 'url');
      each(bar.querySelectorAll('.qe-t'), function (b) {
        var v = b.dataset.v, a = b.dataset.qe, ok;
        if (a === 'undo') ok = E.undo.length && !E.stu; else if (a === 'redo') ok = E.redo.length && !E.stu;
        else if (v === 'sym' || v === 'superscript' || v === 'subscript') ok = rich || text;
        else if (v === 'pic') ok = x && takesPic(x.dataset.f);
        else ok = rich;
        b.disabled = !ok;
        b.title = ok || !text || a === 'undo' || a === 'redo' ? b.dataset.t0 : b.dataset.t0 + '. This box is plain words.';
        var on = false;
        if (a === 'tool' && rich && ok && v !== 'pic' && v !== 'removeFormat' && document.activeElement === x) try { on = document.queryCommandState(v); } catch (e) { on = false; }
        b.classList.toggle('on', !!on || (a === 'pop' && E.pop === v));
      });
    }
    function pop(name) {
      each(bar.querySelectorAll('.qe-pop'), function (n) { n.remove(); });
      name = name === E.pop ? '' : name;
      E.pop = name;
      if (name) {
        var h = '', cls = '', RT = C.RT, x = curBox(), at = linkAt();
        if (name === 'size') { cls = 'col'; h = RT.sizes.map(function (z) { return '<button type="button" class="szb sz' + z[0] + '" data-qe="size" data-v="' + z[0] + '">' + z[1] + '</button>'; }).join(''); }
        if (name === 'color') h = RT.colors.map(function (c) { return '<button type="button" class="qe-sw" data-qe="color" data-v="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '" style="background:' + c[0] + '"></button>'; }).join('');
        if (name === 'mark') h = RT.marks.map(function (c) { return '<button type="button" class="qe-sw" data-qe="mark" data-v="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '" style="background:' + c[0] + '"></button>'; }).join('') + '<button type="button" class="szb" data-qe="mark" data-v="">None</button>';
        if (name === 'table') { cls = 'grid'; h = RT.tables.map(function (t) { return '<button type="button" class="szb" data-qe="table" data-v="' + t.join('x') + '">' + t[0] + ' × ' + t[1] + '</button>'; }).join('') + '<small>rows × columns</small>'; }
        if (name === 'sym') { cls = 'syms'; h = RT.syms.map(function (s) { return '<button type="button" class="szb" data-qe="sym" data-v="' + esc(s) + '">' + esc(s) + '</button>'; }).join(''); }
        if (name === 'link') { cls = 'link'; h = '<label>Link<input type="text" data-lk="url" value="' + esc(at ? at.getAttribute('href') || '' : '') + '" placeholder="Paste a link"></label>' + (at || (E.range && !E.range.collapsed) ? '' : '<label>Words to show<input type="text" data-lk="words" placeholder="Optional"></label>') + '<div class="qe-row"><button type="button" class="b sm main" data-qe="linkgo">' + (at ? 'Change' : 'Add link') + '</button>' + (at ? '<button type="button" class="b sm" data-qe="linkoff">Take the link off</button>' : '') + '</div><p class="qe-tip bad" data-lksay></p>'; }
        E.popRange = E.range ? E.range.cloneRange() : null; E.popBox = x;
        var w = bar.querySelector('[data-pw="' + name + '"]'), n = el('span', 'qe-pop ' + cls, h);
        w.appendChild(n);
        var rc = n.getBoundingClientRect(); if (rc.right > window.innerWidth - 8) n.style.left = (window.innerWidth - 8 - rc.right) + 'px';
        if (name === 'link') n.querySelector('input').focus({ preventScroll: true });
      }
      paintBar();
    }
    function linkAt() { var n = E.range && E.range.startContainer; n = n && (n.nodeType === 1 ? n : n.parentNode); n = n && n.closest('a'); return n && root.contains(n) ? n : null; }
    function backToBox() {   // the cursor back where it was before the popup's own box took it
      var x = E.popBox; if (!x || !x.isConnected) return false;
      x.focus({ preventScroll: true });
      if (E.popRange && x.isContentEditable && x.contains(E.popRange.startContainer)) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(E.popRange); }
      return true;
    }
    function linkGo() {
      var u = bar.querySelector('[data-lk="url"]').value.trim(), w = bar.querySelector('[data-lk="words"]'), say = bar.querySelector('[data-lksay]'), words = w ? w.value.trim() : '';
      if (u && !/^\w+:/.test(u)) u = 'https://' + u;
      u = u.replace(/^http:/i, 'https:');
      if (!/^https:\/\/[^\s"'<>\\]+\.[^\s"'<>\\]+$/.test(u)) { say.textContent = 'That doesn\'t look like a link.'; return; }
      var had = linkAt();
      if (!backToBox()) { pop(''); return; }
      if (had) { var g = document.createRange(); g.selectNodeContents(had); var s = window.getSelection(); s.removeAllRanges(); s.addRange(g); document.execCommand('createLink', false, u); }
      else if (E.popRange && !E.popRange.collapsed) document.execCommand('createLink', false, u);
      else document.execCommand('insertHTML', false, '<a href="' + esc(u) + '">' + esc(words || u) + '</a>&nbsp;');
      pop('');
    }
    function tool(v) {
      var x = curBox(); if (!x) return;
      if (document.activeElement !== x) x.focus({ preventScroll: true });
      if (v === 'pic') { var f = x.dataset.f, at = rangeIn(x); C.pickFile(function (file) { picAt(f, file, at); }); return; }
      if (!x.isContentEditable) {
        if (v !== 'superscript' && v !== 'subscript') return;
        var map = v === 'superscript' ? UP : DOWN, a = x.selectionStart, b = x.selectionEnd, t = x.value.slice(a, b), back = {}, out = '';
        if (!t) { C.toast('Select the number first, then click this.'); return; }
        Object.keys(map).forEach(function (c) { back[map[c]] = c; });
        var all = t.split('').every(function (c) { return back[c]; });
        t.split('').forEach(function (c) { out += all ? back[c] : map[c] || c; });
        if (out === t) { C.toast('Only numbers and + or - can be raised or lowered in this box.'); return; }
        document.execCommand('insertText', false, out);
        try { x.setSelectionRange(a, a + out.length); } catch (e) { /* fine */ }
        return;
      }
      document.execCommand('styleWithCSS', false, false);
      document.execCommand(v, false, null);
      if (v === 'removeFormat') { document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, 'transparent'); document.execCommand('styleWithCSS', false, false); }
      paintBar();
    }
    function insert(kind, v) {
      if (!backToBox()) return;
      var x = E.popBox;
      pop('');
      if (kind === 'sym') { document.execCommand('insertText', false, v); return; }
      if (!x.isContentEditable) return;
      if (kind === 'table') { var n = v.split('x'), h = '<table class="sck-table"><tbody>'; for (var i = 0; i < +n[0]; i++) { h += '<tr>'; for (var j = 0; j < +n[1]; j++) h += '<td><br></td>'; h += '</tr>'; } document.execCommand('insertHTML', false, h + '</tbody></table><div><br></div>'); return; }
      document.execCommand('styleWithCSS', false, kind === 'mark');
      document.execCommand(kind === 'mark' ? 'hiliteColor' : kind === 'color' ? 'foreColor' : 'fontSize', false, v || 'transparent');
      document.execCommand('styleWithCSS', false, false);
      paintBar();
    }

    /* ================= pictures ================= */
    // A picture for a box: a choice's own picture, the question's picture (when it has none), or in the words
    // at: where the cursor was (a live range: it stays in its place while the picture is on its way, on an empty line too)
    function rangeIn(x) { var s = window.getSelection(); return x && x.isContentEditable && s.rangeCount && x.contains(s.focusNode) ? s.getRangeAt(0).cloneRange() : null; }
    function picAt(f, file, at) {
      var k = E.open, id = E.id, r = openRow(), p = null;
      var kind = r && kindOf(r);
      if (r && !takesPic(f)) f = 'Question';
      if (f === 'Question' && r && (!get(r, PIC).trim() || kind === 'label' || kind === 'labeldrag') && kind !== 'mixed') { picSet(file); return; }
      if (!/^ch:|^p:/.test(f)) p = picSpot(k, f, at);
      C.uploadPic(id, file, function (up) {
        picNote(up);
        if (E.id !== id) return;
        if (/^ch:|^p:/.test(f)) {
          var row = rowK(k); if (!row) return;
          before('');
          if (/^ch:/.test(f)) { var a = choices(row), c = a[+f.slice(3) - 1]; if (c) { c.pic = up.url; saveChoices(row, a); } }
          else { var m = parts(row), q2 = f.split(':'), o = m.ps[+q2[1]] && m.ps[+q2[1]].o[+q2[3]]; if (o) { o.img = up.url; saveParts(row, m); } }
          sync(); headSoon();
          return;
        }
        picLand(p, up.url);
      });
    }
    /* ---- the place of a picture in the words, kept while it is on its way ---- */
    // The teacher can go on typing or open another question before the picture is in Drive. at: a live range, right as long as the box
    // is on the page. val: the box's words with PIC_MARK where the picture goes, for when it isn't.
    var PIC_MARK = '\uE000', CUR_MARK = '\uE001', PIC_WAIT = 180000;
    function picSpot(k, f, at) {
      var x = boxF(f), p = { k: k, f: f, at: null, val: null, t: Date.now() };
      if (x && x.isContentEditable) {
        at = at && x.contains(at.startContainer) ? at.cloneRange() : rangeIn(x);
        if (!at) { at = document.createRange(); at.selectNodeContents(x); }
        at.collapse(false);
        // a dropped picture: the cursor goes where it was dropped
        if (document.activeElement !== x || !rangeIn(x)) { x.focus({ preventScroll: true }); putCursor(at); }
        p.at = at; p.val = marked(x, at, PIC_MARK);
      }
      E.pics = (E.pics || []).filter(function (y) { return p.t - y.t < PIC_WAIT; }).concat(p);
      return p;
    }
    // Typing in a box moves the place of a picture still on its way to it
    function picsMoved(x) { (E.pics || []).forEach(function (p) { if (p.at && p.f === x.dataset.f && p.k === E.open && x.contains(p.at.startContainer)) p.val = marked(x, p.at, PIC_MARK); }); }
    function putCursor(g) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(g); }
    function sameSpot(a, b) { return a.startContainer.getRootNode() === b.startContainer.getRootNode() && a.compareBoundaryPoints(Range.START_TO_START, b) === 0; }
    // The words of a box with a mark at a place in it (worked out on a copy: the box itself is not touched)
    function marked(x, at, mark) {
      var path = [], n = at.startContainer, c = x.cloneNode(true);
      for (; n !== x; n = n.parentNode) path.unshift(Array.prototype.indexOf.call(n.parentNode.childNodes, n));
      n = path.reduce(function (y, i) { return y.childNodes[i]; }, c);
      if (n.nodeType === 3) n.insertData(at.startOffset, mark); else n.insertBefore(document.createTextNode(mark), n.childNodes[at.startOffset] || null);
      return C.richValue(c);
    }
    function picLand(p, url) {
      var x = E.open === p.k ? boxF(p.f) : null;
      E.pics = (E.pics || []).filter(function (y) { return y !== p; });
      if (x && !x.isContentEditable) x = null;
      if (x && p.at && x.contains(p.at.startContainer)) picInBox(p, x, url); else picInWords(p, x, url);
      E.tag = '';   // its own step for Undo
    }
    // The box is on the page: the picture goes in it, and the cursor stays with the teacher. Only a cursor still waiting where the picture
    // goes is put after it, on a line of its own (data-spare: that line is not saved until something is typed on it).
    function picInBox(p, x, url) {
      var cur = document.activeElement === x ? rangeIn(x) : null, home = !!cur && cur.collapsed && sameSpot(cur, p.at), n = p.at.startContainer, i = p.at.startOffset, im = document.createElement('img'), br, next, g;
      var also = E.pics.filter(function (y) { return y.at && sameSpot(y.at, p.at); });
      if (n.nodeType === 3) { if (i > 0 && i < n.nodeValue.length) n.splitText(i); next = i > 0 ? n.nextSibling : n; n = n.parentNode; } else next = n.childNodes[i] || null;
      // at the edge of bold or colored words: beside them, not in them
      while (n !== x && /^(B|STRONG|I|EM|U|S|STRIKE|SUP|SUB|SPAN|FONT|MARK|A)$/.test(n.nodeName) && (!next || next === n.firstChild)) { next = next ? n : n.nextSibling; n = n.parentNode; }
      im.className = 'sck-rpic'; im.alt = ''; im.setAttribute('data-src', url); im.src = picUrl(url, 1200);
      n.insertBefore(im, next);
      if (next && next.nodeName === 'BR') next.setAttribute('data-spare', '');
      else if (home || !next) { br = document.createElement('br'); br.setAttribute('data-spare', ''); n.insertBefore(br, next); }
      g = document.createRange(); g.setStartAfter(im); g.collapse(true);
      also.forEach(function (y) { y.at = g.cloneRange(); });   // two pictures for one place: in the order they were picked
      if (home) putCursor(g);
      E.tag = ''; onInput({ target: x });
      if (home) seen(x);
    }
    // The box is gone (another question was opened) or was drawn again: the picture goes in the saved words, at the same place
    function picInWords(p, x, url) {
      var row = p.k === 'dir' ? null : rowK(p.k), c = x && document.activeElement === x ? rangeIn(x) : null, v, i, g;
      if (p.k !== 'dir' && !row) return;
      v = p.k === 'dir' ? C.introShown(E.id) || '' : get(row, p.f);
      i = picPlace(p.val, v);
      if (c) { g = marked(x, c, CUR_MARK); if (g.replace(CUR_MARK, '') === v) { v = g; if (v.indexOf(CUR_MARK) < i) i++; } else c = null; }
      v = picPut(v, i, url);
      if (c) {   // the cursor stays where the teacher is typing
        x.innerHTML = C.richHtml(v);
        var w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), t;
        while ((t = w.nextNode())) if ((i = t.nodeValue.indexOf(CUR_MARK)) !== -1) { t.deleteData(i, 1); g = document.createRange(); g.setStart(t, i); g.collapse(true); putCursor(g); break; }
        E.tag = ''; onInput({ target: x });
        return;
      }
      before('');
      if (p.k === 'dir') C.setS(E.id, { intro: v }); else put(row, p.f, v);
      sync(); headSoon();
    }
    // Where the mark in the old words is in the words now
    function picPlace(val, now) {
      var i = val == null ? -1 : val.indexOf(PIC_MARK), was, a = 0, z = 0;
      if (i === -1) return now.length;
      was = val.replace(PIC_MARK, '');
      while (a < i && was.charAt(a) === now.charAt(a)) a++;
      if (a === i && (was === now || i > 0)) return i;
      while (z < was.length - i && z < now.length - a && was.charAt(was.length - 1 - z) === now.charAt(now.length - 1 - z)) z++;
      return z === was.length - i ? now.length - z : a;
    }
    // Words with a picture put in at i, on a line of its own, never inside a tag
    function picPut(v, i, url) {
      var a = v.slice(0, i), z = v.slice(i), m = /<\/?[a-z][^<>\n]*$/i.exec(a);
      if (m && /^[^<>\n]*>/.test(z)) { z = m[0] + z; a = a.slice(0, m.index); }
      m = /(<(b|i|u|s|sup|sub|color|size|mark|a)( [^<>\n]*)?>)+$/i.exec(a); if (m) { a = a.slice(0, m.index); z = m[0] + z; }
      m = /^(<\/(b|i|u|s|sup|sub|color|size|mark|a)>)+/i.exec(z); if (m) { a += m[0]; z = z.slice(m[0].length); }
      return (a + (!a || /(\n|<(li|td|th|center|right)>)$/i.test(a) ? '' : '\n') + '<img ' + url + '>\n' + z.replace(/^\n/, '')).replace(/\s+$/, '');
    }
    function picSet(file) {
      var r = openRow(), k = E.open, id = E.id; if (!r) return;
      var go = function (f) { C.uploadPic(id, f, function (up) { picNote(up); if (E.id !== id) return; var row = rowK(k); if (!row) return; change(function () { put(row, PIC, up.url, 200); }); }); };
      if (file) go(file); else C.pickFile(go);
    }

    // the server's warning that students may not see it (Drive would not share it)
    function picNote(up) { if (up.note) C.toast(up.note, null, true); }
    // A picture arrived, or didn't. One just put in Drive can need a few seconds before it shows, so it is asked for again; one that
    // can't be shown says so instead of leaving an empty line. A picture with label boxes gets its size (picture-labels.js).
    function onPic(e) {
      var im = e.target, w = im.nodeName === 'IMG' && im.closest('.qe-lpic'), n = Number(im.dataset.again) || 0, s = im.getAttribute && im.getAttribute('src') || '';
      if (im.nodeName !== 'IMG') return;
      if (w && !w._pl && window.PIC_LABELS) { w._pl = true; PIC_LABELS({ wrap: w, img: im, nodes: Array.prototype.slice.call(w.querySelectorAll('.qe-lbox.look')), maxH: w.classList.contains('edit') ? 460 : 400, minW: 34, minH: 24, cells: w.classList.contains('cells') }); }
      im.classList.toggle('qe-nopic', e.type === 'error');
      if (e.type !== 'error') return;
      if (!im.alt) im.alt = 'This picture is not showing here.';
      if (n >= 3 || !/^https:\/\/(drive\.google|lh3\.googleusercontent)\.com\/|^\/assets\/__drive\//.test(s)) return;
      im.dataset.again = n + 1;
      setTimeout(function () { if (im.isConnected && im.getAttribute('src') === s) im.src = s.replace(/[?&]again=\d$/, '') + (/\?(?!again)/.test(s) ? '&' : '?') + 'again=' + (n + 1); }, [1500, 4000, 9000][n]);
    }

    /* ================= the buttons ================= */
    // Students' answers are kept by place (choice 1, choice 2), so a change that moves the places asks first when anyone has started.
    // The server is asked each time: the list on this page can be minutes old. again: makes the change.
    function sure(title, what, yes, again) {
      var r = openRow(), id = E.id, k = E.open; if (!r || E.asking) return;
      if (free(r.id)) { again(); return; }
      var hold1 = function (x) { return JSON.stringify(Object.keys(x.cells).sort().map(function (h) { return [h, x.cells[h]]; }).filter(function (y) { return y[1] !== '' && y[1] != null; })); }, was = hold1(r);
      E.asking = true;
      var slow = setTimeout(function () { C.toast('Checking if students have started...'); }, 900);
      C.started(id).then(function (n) {
        clearTimeout(slow); E.asking = false;
        if (E.id !== id || E.open !== k || !root.isConnected) return;
        r = openRow();
        if (!r || hold1(r) !== was) { C.toast('The question changed while this was checking. Try that again.'); return; }
        if (n === 0) { again(); return; }
        C.confirmDlg(title, (n > 0 ? '<b>' + C.plural(n, 'student') + (n === 1 ? ' has' : ' have') + ' started this assignment.</b> ' : '<b>This page couldn\'t check if students have started.</b> If they have: ') + what, yes, function () { if (E.id === id && E.open === k && openRow()) again(); });
      });
    }
    var BY_PLACE = 'Their answers are saved by place (first, second, third), so an answer already given can point to a different one after this. Scores can go up or down.';
    var NEW_KIND = 'Answers already given to this question won\'t fit after this, so those students can lose its points. You can still give points by hand in Results.';
    // What a button is about to take out: { title, yes } when it holds words, null when it is empty (nothing moves)
    function takesOut(r, k, act2, i, j) {
      var m, a, t = function (x) { return String(x == null ? '' : x).trim(); };
      if (act2 === 'chdel') { a = choices(r)[i]; return a && (t(a.t) || a.pic) ? 'Take out this choice?' : ''; }
      if (act2 === 'dwdel') return t(drops(r).words[i]) ? 'Take out this word?' : '';
      if (act2 === 'gcdel') return t(grid(r).heads[i]) ? 'Take out this column?' : '';
      if (act2 === 'grdel') return t((grid(r).rows[i] || {}).t) ? 'Take out this row?' : '';
      if (act2 === 'mdel') { m = bank(r, k).rows[i]; return m && (t(m.l) || t(m.s.t)) ? 'Take out this pair?' : ''; }
      if (act2 === 'mxdel') { m = bank(r, k).ex[i]; return m && t(m.t) ? 'Take out this extra answer?' : ''; }
      if (act2 === 'sgdel') { m = sorts(r); return m.groups[i] && (t(m.groups[i].t) || m.cards.some(function (c) { return c.g === i && t(c.t); })) ? 'Take out this group and its cards?' : ''; }
      if (act2 === 'scdel') return t((sorts(r).cards[i] || {}).t) ? 'Take out this card?' : '';
      if (act2 === 'pdel') return 'Take out this answer?';
      if (act2 === 'lbdel') return 'Take out this box?';
      if (act2 === 'xardel') return 'Take out this area?';
      return '';
    }
    function askKind(to, really) {
      var r = openRow(), was = r && kindOf(r); if (!r) return;
      if (to === was || (to === 'drop' && was === 'drop2') || (to === 'label' && was === 'labeldrag' && !really) || was === 'note') { setKind(to, really); return; }
      sure('Change the kind of question?', NEW_KIND, 'Change it', function () { setKind(to, really); });
    }
    function swap(list, from, to) { var x = list.splice(from, 1)[0]; list.splice(to, 0, x); }
    function run(act2, d, yes) {
      var r = openRow(), k = r && kindOf(r), i = +d.i, j = +d.p, m, a, n;
      if (r && !yes) { n = takesOut(r, k, act2, i, j); if (n) { d = { i: d.i, p: d.p }; sure(n, BY_PLACE, 'Take it out', function () { run(act2, d, true); }); return; } }
      switch (act2) {
        case 'undo': undo(); return;
        case 'redo': redo(); return;
        case 'pop': pop(d.v); return;
        case 'tool': E.tag = ''; tool(d.v); E.tag = ''; return;
        case 'size': case 'color': case 'mark': case 'table': case 'sym': E.tag = ''; insert(act2, d.v); E.tag = ''; return;
        case 'linkgo': E.tag = ''; linkGo(); E.tag = ''; return;
        case 'linkoff': E.tag = ''; var la = linkAt(); if (backToBox() && la) { var g = document.createRange(); g.selectNodeContents(la); var s = window.getSelection(); s.removeAllRanges(); s.addRange(g); document.execCommand('unlink'); } pop(''); return;
        case 'view': if (!!d.v === E.stu) return; flush(); var y = topCard(); E.stu = !!d.v; E.open = null; E.cur = null; E.pan = {}; E.tries = {}; pop(''); C.address(null); hold(y, sync); return;
        case 'add': if (E.stu) E.stu = false; add(d.v); return;
        case 'section': if (E.stu) { E.stu = false; sync(); } addPart(); return;
        case 'paste': C.act('gfimport', { dataset: {} }, {}); return;
        case 'csv': C.act('csvHere', { dataset: {} }, {}); return;
        case 'secdel': partDel(d.k); return;
        case 'goto': open(d.k, { show: true, f: 'Question' }); return;
        case 'bytime': byTime(); return;
        case 'stopadd': addAt(); return;
        case 'vdlink': C.act('tab', { dataset: { v: 'settings' } }, {}); return;
        case 'starterauto':   // Use these and edit (on a closed card: it opens)
          if (d.k && d.k !== E.open) { open(d.k, { f: null }); E.pan.help = true; }
          r = openRow(); if (!r) return;
          change(function () { var own = helpAuto(r, kindOf(r)); if (own.length) put(r, QE_HELP.ST, own.join('\n'), 200); }); focusF(QE_HELP.ST); return;
        case 'ckall': change(function () { rows().forEach(function (x) { if (canCheck(x, kindOf(x))) put(x, 'Students can check', d.v ? 'x' : '', 200); }); }); return;
      }
      if (!r) return;
      if (/^tb/.test(act2)) { QE_TABLE.run(TB(r, k), act2, d); return; }
      switch (act2) {
        case 'xgame': case 'xexadd': case 'xexdel': case 'xhadd': case 'xhdel': case 'xbh': case 'xt': case 'xtoff': case 'xardel': case 'xarok': case 'xarend': case 'xarno': n = XT.run(act2, d, r, k, change); if (n && n.f) focusF(n.f); return;
        case 'stopnow': stopNow(r); return;
        case 'stopgo': if (VB && !VB.seek(ASG_VT.read(get(r, AT)) || 0)) C.toast('The video isn\'t ready yet.', null, true); return;
        case 'stopend': change(function () { put(r, AT, '', 200); }); return;
        case 'copy': copy(); return;
        case 'del': del(); return;
        case 'fb': case 'hint': case 'lay':
          E.pan[act2] = !E.pan[act2]; sync();
          if (E.pan[act2]) { if (act2 !== 'lay') focusF(act2 === 'fb' ? 'Explanation' : 'Hint'); else seen(E.nodes['q|' + E.open].querySelector('[data-r="lay"]')); }
          return;
        case 'help': E.pan.help = !E.pan.help; sync(); if (E.pan.help) focusF(QE_HELP.ST); return;
        case 'starter': change(function () { var rh = openRow(); put(rh, QE_HELP.ST, QE_HELP.add(get(rh, QE_HELP.ST), Number(d.i)), 200); }); return;
        case 'eachfb': E.pan.each = true; sync(); focusF('fb:1'); return;
        case 'sideadd': E.pan[d.v === 'Side panel' ? 'side' : 'vid'] = true; sync(); focusF(d.v); return;
        case 'sidedel': change(function () { put(r, d.v, '', 200); E.pan[d.v === 'Side panel' ? 'side' : 'vid'] = false; }); return;
        case 'vidpick': VIDEO_PICK.open({ ask: C.askNow, now: get(r, 'Side video').trim(), pick: function (link) { change(function () { put(r, 'Side video', link, 200); }); } }); return;
        case 'pic': picSet(); return;
        case 'picdel': change(function () { put(r, PIC, '', 200); }); return;
        case 'cols': change(function () { put(r, 'Choice layout', d.v, 200); }); return;
        case 'place': change(function () { put(r, 'Picture place', d.v === 'left' ? '' : d.v, 200); }); return;
        case 'ins': E.tag = ''; ins(r, k, d.v); E.tag = ''; return;
        case 'chipx': change(function () { var w = C.chips(chipGet(d.cf).replace(/\|/g, ',')); w.splice(i, 1); chipSet(d.cf, w); }); return;
        case 'chadd': change(function () { a = choices(r); a.push({ t: '', pic: '', fb: '' }); saveChoices(r, a); }); focusF('ch:' + a.length); return;
        case 'chdel': change(function () { a = choices(r); a.splice(i, 1); saveChoices(r, a); }); return;
        case 'chpic': C.pickFile(function (file) { picAt('ch:' + (i + 1), file); }); return;
        case 'chpicdel': change(function () { a = choices(r); a[i].pic = ''; saveChoices(r, a); }); return;
        case 'right': change(function () { a = choices(r); var on = !a[i].right; a.forEach(function (c, x) { if (x === i) c.right = k === 'choice' ? true : on; else if (k === 'choice') c.right = false; }); saveChoices(r, a); }); return;
        case 'tf': change(function () { put(r, 'Right choice', i ? 'FALSE' : 'TRUE', 200); }); return;
        case 'dwadd': a = drops(r).words; change(function () { a.push(''); saveWords(r, a); }); focusF('d:' + a.length); return;
        case 'dwdel': change(function () { m = drops(r); m.words.splice(i, 1); saveWords(r, m.words); saveDrops(r, m.right.map(function (x) { return x === i ? -1 : x > i ? x - 1 : x; })); }); return;
        case 'gset': change(function () { m = grid(r); m.rows[i].g = +d.c; saveGrid(r, m); }); return;
        case 'gcadd': change(function () { m = grid(r); m.heads.push(''); saveGrid(r, m); }); focusF('g:c:' + (m.heads.length - 1)); return;
        case 'gcdel': change(function () { m = grid(r); m.heads.splice(i, 1); m.rows.forEach(function (x) { x.g = x.g === i ? -1 : x.g > i ? x.g - 1 : x.g; }); saveGrid(r, m); }); return;
        case 'gradd': change(function () { m = grid(r); m.rows.push({ t: '', g: -1 }); saveGrid(r, m); }); focusF('g:r:' + (m.rows.length - 1)); return;
        case 'grdel': change(function () { m = grid(r); m.rows.splice(i, 1); saveGrid(r, m); }); return;
        case 'madd': change(function () { m = bank(r, k); addPlace(m, ''); }); focusF('m:l:' + (m.rows.length - 1)); return;
        case 'mdel': change(function () { m = bank(r, k); m.rows.splice(i, 1); saveBank(r, k, m); }); return;
        case 'mxadd': change(function () { m = bank(r, k); m.ex.push(mixIn(m, { t: '' })); }); focusF('m:x:' + (m.ex.length - 1)); return;
        case 'mxdel': change(function () { m = bank(r, k); m.ex.splice(i, 1); saveBank(r, k, m); }); return;
        case 'sgadd': change(function () { m = sorts(r); m.groups.push({ t: '' }); saveSort(r, m); }); focusF('s:g:' + (m.groups.length - 1)); return;
        case 'sgdel': change(function () { m = sorts(r); m.groups.splice(i, 1); m.cards = m.cards.filter(function (c) { return c.g !== i; }); m.cards.forEach(function (c) { if (c.g > i) c.g--; }); saveSort(r, m); }); return;
        case 'scadd': change(function () { m = sorts(r); m.cards.push(place(m.cards, { t: '', g: i }, r.id)); }); focusF('s:c:' + (m.cards.length - 1)); return;
        case 'scdel': change(function () { m = sorts(r); m.cards.splice(i, 1); saveSort(r, m); }); return;
        case 'stadd': change(function () { m = steps(r); m.items.push({ id: rid(m.items.map(function (x) { return x.id; })), t: '' }); }); focusF('o:' + (m.items.length - 1)); return;
        case 'stdel': change(function () { m = steps(r); m.items.splice(i, 1); saveSteps(r, m); }); return;
        case 'poadd': change(function () { m = parts(r); a = m.ps[j].o; a.push({ id: rid(a.map(function (o) { return o.id; })), t: '' }); saveParts(r, m); }); focusF('p:' + j + ':o:' + (a.length - 1)); return;
        case 'podel': change(function () { m = parts(r); a = m.ps[j]; n = a.o.splice(i, 1)[0]; if (Array.isArray(a.r)) a.r = a.r.filter(function (x) { return x !== n.id; }); else if (a.r === n.id) a.r = ''; saveParts(r, m); }); return;
        case 'poright': change(function () { m = parts(r); a = m.ps[j]; n = a.o[i].id; if (a.k === 'drop') a.r = n; else if (a.multi) a.r = a.r.indexOf(n) !== -1 ? a.r.filter(function (x) { return x !== n; }) : a.r.concat([n]); else a.r = [n]; saveParts(r, m); }); return;
        case 'popic': C.pickFile(function (file) { picAt('p:' + j + ':o:' + i, file); }); return;
        case 'popicdel': change(function () { m = parts(r); delete m.ps[j].o[i].img; saveParts(r, m); }); return;
        case 'pdel': change(function () { m = parts(r); n = -1; put(r, 'Question', get(r, 'Question').replace(/ ?_{3,}/g, function (t) { n++; return n === i ? '' : t; }), 200); m.ps.splice(i, 1); saveParts(C.rowOf(E.id, r.id), m); XT.lineOut(C.rowOf(E.id, r.id), 'box', i); }); return;
        case 'pkadd': change(function () { m = parts(r); m.ps[j].keys.push(''); saveParts(r, m); }); focusF('chip:p:' + j + ':k:' + (m.ps[j].keys.length - 1)); return;
        case 'pkdel': change(function () { m = parts(r); m.ps[j].keys.splice(i, 1); saveParts(r, m); }); return;
        case 'len': change(function () { lenSet(r, d.v); }); return;
        case 'iadd': n = shown(r, d.w) + 1; change(function () { show(r, d.w, n); }); focusF('chip:' + d.w + ' ' + n + ' key words'); return;
        case 'idel': change(function () { ideaDel(r, d.w, i); }); return;
        case 'brcol': E.pan.bycol = d.v === '1'; sync(); return;
        case 'lkind': if (d.v !== k) askKind(d.v, true); return;
        case 'lbdel': change(function () {
          a = C.boxes(Q(), r); m = k === 'labeldrag' ? bank(r, k) : null; n = a.length; a.splice(i, 1);
          put(r, 'Boxes on picture', C.boxText(a), 200);
          if (m) { m.rows.splice(i, 1); saveBank(r, k, m); } else shiftIdeas(r, 'Idea', i + 1, n);
          if (get(r, 'Box rules')) put(r, 'Box rules', C.rules.text(C.rules.drop(C.rules.read(Q(), r), i + 1)), 200);
        }); return;
      }
    }
    function lenSet(r, v) {
      put(r, 'Minimum sentences', v === 'two' ? '2' : v === 'three' ? '3' : '', 200); put(r, 'allow short answer', v === 'short' ? 'x' : '', 200);
    }
    // Idea i out: the ones after it move up, each with its own key words, follow-up and so on
    function shiftIdeas(r, word, i, n) {
      for (; i <= n; i++) [' key words', word === 'Idea' ? ' hint' : ' feedback'].forEach(function (s) { put(r, word + ' ' + i + s, i < n ? get(r, word + ' ' + (i + 1) + s) : '', 200); });
    }
    function shown(r, word) { return C.ideaCount(Q(), r, word, word === 'Idea' ? 1 : 0); }
    // n lines of key words show, filled in or not
    function show(r, word, n) { r = C.rowOf(E.id, r.id) || r; r.addIdeas = r.addIdeas || {}; r.addIdeas[word] = 0; r.addIdeas[word] = Math.max(0, n - C.ideaCount(Q(), r, word, 0)); }
    function ideaDel(r, word, i) { var n = shown(r, word); shiftIdeas(r, word, i, n); if (word === 'Idea') XT.lineOut(r, 'rubric', i - 1); show(r, word, n - 1); }
    // An answer (or a blank) put in the question where the cursor is
    function ins(r, k, v) {
      var x = boxF('Question'), t, c, s; if (!x) return;
      if (k === 'mixed' && parts(r).ps.length >= 20) { C.toast('A question can have 20 answers.'); return; }
      t = x.textContent; c = E.qAt == null || E.qRow !== r.id ? t.length : Math.min(E.qAt, t.length);
      // in the middle of a ___ (or the question's words changed since): after that ___
      if (t.charAt(c - 1) === '_' && t.charAt(c) === '_') while (t.charAt(c) === '_') c++;
      x.focus({ preventScroll: true });
      if (t.trim() === 'New question') { x.innerHTML = ''; t = ''; c = 0; }
      if (document.activeElement !== x || E.qAt == null || caret(x) !== c || c === t.length && c > 0) setCaret(x, c);
      s = window.getSelection(); if (s.rangeCount && !s.isCollapsed) s.collapseToEnd();
      c = caret(x);
      E.part = v ? newPart(v) : null;
      var pre = t.charAt(c - 1), post = t.charAt(c);
      document.execCommand('insertText', false, (pre && !/[\s(\u00a0]/.test(pre) ? ' ' : '') + '___' + (post && !/[\s.,;:?!)\u00a0]/.test(post) ? ' ' : ''));
      var at = gapsBefore(x);
      if (k === 'mixed' && at > 0) { var bx2 = root.querySelector('.open [data-f^="p:' + (at - 1) + ':"], .open [data-f^="chip:p:' + (at - 1) + ':"]'); if (bx2) focusF(bx2.dataset.f); }
    }
    // The card nearest the top of the screen: it holds still when the view changes
    function topCard() { var t = topEdge(), out = null; each(col.children, function (n) { if (!out && n.dataset.k && (n.dataset.k === 'dir' || n.dataset.k.indexOf('q|') === 0) && n.getBoundingClientRect().bottom > t + 20) out = n; }); return out; }

    /* ================= the mouse ================= */
    var downAt = null;
    function onDown(e) {
      downAt = e.target;
      if (bar.contains(e.target) && !/^(INPUT|TEXTAREA)$/.test(e.target.nodeName)) e.preventDefault();   // the cursor stays in its box
      else if (e.target.closest && e.target.closest('.qe-ins, .qe-dirh .qe-tb')) e.preventDefault();
      if (E.pop && !(e.target.closest && e.target.closest('.qe-pw'))) pop('');
    }
    function onClick(e) {
      var t = e.target; if (!root.isConnected || !t.closest) return;
      var b = t.closest('[data-qe]');
      if (b && (root.contains(b) || C.main.contains(b))) { e.preventDefault(); if (!b.disabled) run(b.dataset.qe, b.dataset); return; }
      if (E.stu) {
        var tr = t.closest('[data-try],[data-tryg]'); if (!tr || !root.contains(tr)) return;
        var k = tr.closest('[data-k]').dataset.k.slice(2), r = rowK(k), now = E.tries[k] || '';
        if (tr.dataset.try != null) { if (kindOf(r) === 'select') { var l = now ? now.split(',') : [], at = l.indexOf(tr.dataset.try); if (at === -1) l.push(tr.dataset.try); else l.splice(at, 1); now = l.join(','); } else now = tr.dataset.try; }
        else { var g = tr.dataset.tryg.split(':'), a = now.split(','); for (var i = 0; i < grid(r).rows.length; i++) a[i] = a[i] || ''; a[+g[0]] = g[1]; now = a.join(','); }
        E.tries[k] = now; E.nodes['q|' + k]._sig = null; sync();
        return;
      }
      if (!t.isConnected) return;
      var card = t.closest('.qe-card');
      if (card && root.contains(card)) {
        if (!card.dataset.open) return;
        if (t.closest('a')) e.preventDefault();
        if (t.closest('.qe-grip')) return;
        var s = window.getSelection(); if (s && !s.isCollapsed && card.contains(s.anchorNode)) return;   // words picked to copy
        var fx = t.closest('[data-f]'), f, c = -1, all = false;
        if (fx) {
          f = fx.dataset.f;
          var cr = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
          if (cr && fx.contains(cr.startContainer)) { var pr = document.createRange(); pr.setStart(fx, 0); pr.setEnd(cr.startContainer, cr.startOffset); c = pr.toString().length; }
          if (fx.querySelector('.qe-ph')) c = 0;
          if (f === 'Question' && fx.textContent.trim() === 'New question') all = true;
        }
        open(card.dataset.open, { f: f, c: c, all: all });
        return;
      }
      if (!E.open || (downAt && downAt.isConnected && downAt.closest('.qe-card.open'))) return;
      if (bar.contains(t) || (C.layer && C.layer.contains(t)) || (C.toasts && C.toasts.contains(t)) || t.closest('.ap-head, .topbar, .qe-top, .toast')) return;
      if (t === document.body || t === document.documentElement || C.main.contains(t) || t.contains(C.main)) { var by = t; while (by && by.parentNode !== col) by = by.parentNode; close(by && by !== col ? by : null); }
    }
    function onChange(e) {
      var x = e.target, d = x.dataset, r = openRow();
      if (!d) return;
      if (d.f && /^sec:|^pend$/.test(d.f)) { partName(x); return; }
      if (!r) return;
      if (d.f === AT && AT) { stopLeft(x, r); return; }
      if (d.kind !== undefined) { var to = x.value, now = kindOf(r); if (to === 'other') return; x.value = now === 'drop2' ? 'drop' : now === 'labeldrag' ? 'label' : now; askKind(to); }
      else if (d.tb !== undefined) QE_TABLE.pick(TB(r, kindOf(r)), d.tb, x);
      else if (d.part !== undefined) toPart(x.value);
      else if (d.pick !== undefined) change(function () { var k = kindOf(r); if (k === 'drop') { var m = drops(r); m.right[+d.pick] = x.value === '' ? -1 : +x.value; saveDrops(r, m.right); } else { var p3 = parts(r); p3.ps[+d.pick].r = x.value; saveParts(r, p3); } });
      else if (d.pk !== undefined) { var pk = +d.pk, pt = x.value; x.value = (parts(r).ps[pk] || {}).k || pt; if (pt !== x.value) sure('Change this kind of answer?', NEW_KIND, 'Change it', function () { change(function () {
        r = openRow();
        var m = parts(r), was = m.ps[pk], np = newPart(pt);
        if (np.o && was.o) { np.o = was.o; var rs = (Array.isArray(was.r) ? was.r : [was.r]).filter(Boolean); if (np.k === 'drop') { np.o.forEach(function (o) { delete o.img; }); np.r = rs[0] || ''; } else np.r = rs; }
        if (np.k === 'text' && was.k === 'number') np.keys = String(was.a || ''); if (np.k === 'number' && was.k === 'text' && /^-?[\d.]+/.test(was.keys)) np.a = C.chips(was.keys)[0];
        if (np.k === 'long' && was.k === 'text') np.keys = [was.keys || '']; if (np.k === 'text' && was.k === 'long') np.keys = (was.keys || [])[0] || '';
        m.ps[pk] = np; saveParts(r, m);
      }); }); }
      else if (d.qeSame !== undefined) { var on = x.checked; x.checked = !on; sure(on ? 'Use the same words in every box?' : 'Give each box its own words?', NEW_KIND, 'Change it', function () { sameWords(on); }); }
      else if (d.br !== undefined) { if (x.tagName === 'SELECT') change(function () { ruleSet(r, x); }); else sync(); }
      else if (d.brempty !== undefined) change(function () { var ru = C.rules.read(Q(), r); ru.empty = x.checked; put(r, 'Box rules', C.rules.text(ru), 200); });
      else if (d.auto !== undefined) change(function () { put(r, 'Grade by hand', x.checked ? '' : 'x', 200); });
      else if (d.xrub !== undefined) change(function () { XT.rubric(r, x.checked); });
      else if (d.can !== undefined) change(function () { put(r, 'Students can check', x.checked ? 'x' : '', 200); });
      else if (d.multi !== undefined) change(function () { var m = parts(r), a = m.ps[+d.multi]; a.multi = x.checked; if (!a.multi) a.r = a.r.slice(0, 1); saveParts(r, m); });
      else if (d.width !== undefined) change(function () { put(r, 'Side width', x.value === '50' ? '' : x.value, 200); });
      else if (d.f === 'Points' && x.value === '') { x.value = get(r, 'Points').trim() || '1'; }
    }

    /* ---------- dragging ---------- */
    function dropMarks() { each(root.querySelectorAll('.dropa,.dropb,.dropin'), function (n) { n.classList.remove('dropa', 'dropb', 'dropin'); }); }
    function hasFile(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1; }
    function dragSpot(e) {
      var D2 = E.drag, t = e.target.closest ? e.target : e.target.parentNode, n = D2.list ? t.closest('.qe-ln[data-list="' + D2.list + '"]') : t.closest('.qe-card:not(.qe-dir)');
      if (!n || !root.contains(n)) return null;
      var rc = n.getBoundingClientRect(); return { n: n, after: e.clientY > rc.top + rc.height / 2 };
    }
    function onDrag(e) {
      var t = e.target;
      if (e.type === 'dragstart') {
        var g = t.closest && t.closest('[data-drag]'), l = t.closest && t.closest('.qe-lg'), n;
        if (!g && !l) return;
        e.stopPropagation();
        if (g) { E.drag = { k: g.dataset.drag }; n = g.closest('.qe-card'); } else { n = l.closest('.qe-ln'); E.drag = { list: n.dataset.list, i: +n.dataset.i }; }
        e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-qe', '1');
        var rc = n.getBoundingClientRect(); try { e.dataTransfer.setDragImage(n, Math.min(e.clientX - rc.left, rc.width - 5), Math.max(5, e.clientY - rc.top)); } catch (x) { /* its own picture */ }
        setTimeout(function () { n.classList.add('dragging'); }, 0);
        return;
      }
      if (e.type === 'dragend') { E.drag = null; dropMarks(); each(root.querySelectorAll('.dragging'), function (x) { x.classList.remove('dragging'); }); return; }
      if (E.stu) return;
      if (!E.drag) {
        if (!hasFile(e)) return;
        e.preventDefault(); e.stopPropagation(); dropMarks();
        var card = t.closest && t.closest('.qe-card.open'), ln = t.closest && t.closest('.qe-ln[data-list="ch"], .qe-ln[data-list^="po:"]');
        if (!card) return;
        if (e.type === 'dragover') { (ln || card).classList.add('dropin'); return; }
        var file = e.dataTransfer.files[0], dp = e.type === 'drop' && document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null, bx = ln && ln.querySelector('[data-f]'), rf = t.closest('.qe-rich');
        if (e.type === 'drop' && file) { if (bx) picAt(bx.dataset.f, file); else if (E.open === 'dir') picAt('@intro', file, dp); else if (rf && rf.dataset.f === 'Side panel') picAt('Side panel', file, dp); else picSet(file); }
        return;
      }
      if (e.type === 'dragleave') return;
      e.preventDefault(); e.stopPropagation(); dropMarks();
      var sp = dragSpot(e); if (!sp) return;
      if (e.type === 'dragover') { e.dataTransfer.dropEffect = 'move'; sp.n.classList.add(sp.after ? 'dropa' : 'dropb'); return; }
      if (e.type !== 'drop') return;
      var d = E.drag; E.drag = null;
      if (d.k) { moveTo(rowK(d.k), rowK(sp.n.dataset.k.slice(2)), sp.after); return; }
      var to = +sp.n.dataset.i + (sp.after ? 1 : 0); if (to > d.i) to--;
      if (to === d.i) return;
      var go = function () { change(function () { reorder(d.list, d.i, to); }); };
      // steps and the choices of one blank have IDs of their own, so their answers follow them
      if (d.list === 'ch' || d.list === 'dw') sure('Move this ' + (d.list === 'ch' ? 'choice' : 'word') + '?', BY_PLACE, 'Move it', go); else go();
    }
    function reorder(list, from, to) {
      var r = openRow(), m, a; if (!r) return;
      if (list === 'ch') { a = choices(r); swap(a, from, to); saveChoices(r, a); }
      else if (list === 'dw') { m = drops(r); a = m.words.map(function (t, i) { return { t: t, i: i }; }); swap(a, from, to); saveWords(r, a.map(function (x) { return x.t; })); saveDrops(r, m.right.map(function (x) { for (var i = 0; i < a.length; i++) if (a[i].i === x) return i; return -1; })); }
      else if (list === 'st') { m = steps(r); swap(m.items, from, to); saveSteps(r, m); }
      else { m = parts(r); swap(m.ps[+list.slice(3)].o, from, to); saveParts(r, m); }
    }
    // The boxes on a picture: click to add, drag to move, the corner to size
    function onPoint(e) {
      var pic = e.target.closest && e.target.closest('.qe-lpic.edit'); if (!pic || e.button || e.target.closest('.qe-lx')) return;
      var r = openRow(), img = pic.querySelector('img').getBoundingClientRect(), bx = C.boxes(Q(), r), n = e.target.closest('.qe-lbox'), sizing = !!e.target.closest('.qe-lrs'), i = n ? +n.dataset.lb : -1, b = i >= 0 ? bx[i] : null, x0 = e.clientX, y0 = e.clientY, o = b && { x: b.x, y: b.y, w: b.w, h: b.h }, moved = false;
      if (!r || !img.width) return;
      e.preventDefault();
      var pc = function (v, all) { return v / all * 100; };
      var mv = function (ev) {
        if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 3) moved = true;
        if (!b || !moved) return;
        var dx = pc(ev.clientX - x0, img.width), dy = pc(ev.clientY - y0, img.height);
        if (sizing) { b.w = Math.max(4, Math.min(100 - o.x, o.w + dx)); b.h = Math.max(3, Math.min(100 - o.y, o.h + dy)); } else { b.x = Math.max(0, Math.min(100 - o.w, o.x + dx)); b.y = Math.max(0, Math.min(100 - o.h, o.y + dy)); }
        n.style.cssText = boxCss(b);
      };
      var up = function (ev) {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        r = openRow(); if (!r || ev.type === 'pointercancel') { sync(); return; }
        if (!b) {
          if (moved) return;
          if (bx.length >= 60) { C.toast('A picture can have 60 boxes.'); return; }
          bx.push({ x: Math.max(0, Math.min(82, pc(x0 - img.left, img.width) - 9)), y: Math.max(0, Math.min(92, pc(y0 - img.top, img.height) - 4)), w: 18, h: 8 });
        } else if (!moved) { focusF(kindOf(r) === 'labeldrag' ? 'm:r:' + i : 'chip:Idea ' + (i + 1) + ' key words'); return; }
        change(function () { put(r, 'Boxes on picture', C.boxText(bx), 200); });
        if (!b) focusF(kindOf(r) === 'labeldrag' ? 'm:r:' + (bx.length - 1) : 'chip:Idea ' + bx.length + ' key words');
      };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    }

    /* ================= start ================= */
    root.addEventListener('input', function (e) { e.stopPropagation(); onInput(e); });
    root.addEventListener('beforeinput', function (e) { var x = e.target.closest && e.target.closest('[data-f]'); E.c0 = x ? caret(x) : -1; });
    root.addEventListener('change', function (e) { e.stopPropagation(); onChange(e); });
    root.addEventListener('paste', onPaste);
    root.addEventListener('load', onPic, true); root.addEventListener('error', onPic, true);
    root.addEventListener('pointerdown', onPoint);
    root.addEventListener('pointerdown', function (e) { var r = openRow(); if (r && kindOf(r) === 'areas') XT.point(e, r, change, C.toast); });
    ['dragstart', 'dragover', 'dragleave', 'drop', 'dragend'].forEach(function (t) { root.addEventListener(t, onDrag); });
    root.addEventListener('focusin', function (e) { var x = e.target; if (x.dataset && x.dataset.f && !/^(chip|sec):|^pend$/.test(x.dataset.f)) E.cur = x; else if (!bar.contains(x)) E.cur = null; paintBar(); });
    root.addEventListener('focusout', function (e) {
      var x = e.target;
      if (x.dataset && /^chip:/.test(x.dataset.f || '') && x.value.trim() && x.isConnected && e.relatedTarget) setTimeout(function () { if (x.isConnected && document.activeElement !== x && x.value.trim()) chipAdd(x); }, 0);
      setTimeout(function () { var a = document.activeElement; if (!root.contains(a)) { E.cur = null; paintBar(); } }, 0);
    });
    document.addEventListener('mousedown', function (e) { if (root.isConnected) onDown(e); }, true);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('selectionchange', function () {
      if (!root.isConnected) return;
      var x = curBox(), s = window.getSelection(); if (!x) return;
      if (x.isContentEditable && s.rangeCount && x.contains(s.focusNode)) { E.range = s.getRangeAt(0).cloneRange(); if (x.dataset.f === 'Question') { E.qAt = caret(x); E.qRow = E.open; } }
      paintBar();
    });
    function toolsHtml() {
      return '<span class="qe-seg view" role="group" aria-label="View"><button type="button" data-qe="view" data-v="" class="' + (E.stu ? '' : 'on') + '" aria-pressed="' + !E.stu + '">Edit</button><button type="button" data-qe="view" data-v="1" class="' + (E.stu ? 'on' : '') + '" aria-pressed="' + E.stu + '">Student view</button></span><button type="button" class="b" data-qe="section">Add section</button><button type="button" class="b main qe-addq" data-qe="add">+ Add a question</button>';
    }
    function paintTools() { var n = C.main.querySelector('#asgQeTop'), h = toolsHtml(); if (n && n._h !== h) { n._h = h; n.innerHTML = h; } }
    return {
      on: function (id) { return root.isConnected && E.id === id; },
      mount: function (spot, a, q) {
        var fresh = E.id !== a.id;
        if (fresh) reset(a.id);
        if (root.parentNode !== spot) { spot.appendChild(root); if (VB) VB.again(); }
        var tb = document.querySelector('.topbar'); root.style.setProperty('--qe-under', (tb && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight : 0) + 'px');
        sync();
        if (q && q !== E.open) open(q, { show: true, stay: false, f: null });
      },
      sync: function () { E.quiet = true; try { sync(); } finally { E.quiet = false; } },
      stop: function () { flush(); E.open = null; E.cur = null; E.pan = {}; E.pop = ''; each(bar.querySelectorAll('.qe-pop'), function (n) { n.remove(); }); },
      tools: toolsHtml
    };
  };
})();

/* The Assignments page (the teacher, 2026-12-15: "make the prototype become the real set up and completely replace the
   old assignment page and integrate everything the way it needs"; "I need this to be easy for an old 90 year old
   lady with little computer literacy to be able to use"; "the focus on settings is about speed ... just save it in
   the background in real time"). From the prototype of 2026-12-14 (design: docs/mockups/assignment-editor-20261214/).
   The Dashboard's Assignments page (teacher.js asgPart) mounts it. Each assignment is its own page with four tabs:
   Questions (looks like the student page, with Try it), Settings (plain questions with ready-made choices),
   Assign (classes, Google Classroom, due date, points, grades) and Results.
   Everything saves by itself as it changes, in the background; nothing waits for a Save button. The header says
   Saving... / Saved. Class Pass requests (apps-script/class-pass/): checkList, checkEdit, checkDuplicate,
   checkStudents, checkStudent, checkFullOne, checkSync (SelfCheck.gs, SelfCheckBoard.gs, SelfCheckPanel.gs);
   checkSettings, checkSettingMany, checkQuestionRows, checkQuestionSave {quick}, checkQuestionMove, checkAnswer,
   checkClassroom, checkClassroomSet, checkQuickPush; checkClasses, checkUsual, checkUsualSet, checkMake
   (SelfCheckAssign.gs). What it got last time is kept in this browser, so the page opens at once while it asks
   again. Addresses: #assignments (the list), #assignments/<id>/<tab>[/<question id>].
   On the class website it shows inside the Launchpad (web/tests/in-launchpad.js, IN below: 2026-12-23). */
(function () {
  'use strict';

  var KEEP = 'asg-keep-v1';
  var FOLD = 'asg-fold';   // which units are folded on the list
  var METRIC = 'asg-metric';   // what the class columns show: turned in or average
  var DAY = 86400000;
  var KINDS = {
    'Self-Check': { tag: 'k-sc', icon: '✍️', say: 'Questions students answer and check themselves. Each answer turns green, yellow or red.' },
    'Assessment': { tag: 'k-ts', icon: '📋', say: 'An assessment: a start screen, one question per screen, a timer if you want one, and scores you show when you are ready.' },
    'Escape room': { tag: 'k-er', icon: '🔐', say: 'Problems in a row. Each right answer opens the next one.' }
  };
  var KIND_ORDER = ['Assessment'];
  // What each kind is called on the page. The Sheets keep "Self-Check"; it is called a Quick Check everywhere it shows
  //.
  function kname(k) { return k === 'Self-Check' ? 'Quick Check' : k; }
  // The label beside a title (Donny, 2026-12-21: "I want to be able to use the label Classwork instead of tests for some
  // assignments"): the list's Type column, '' = Test. scLabel in apps-script/SelfCheckBoard.gs reads it the same way.
  var LABELS = [['Test', 'k-ts', '📋', 'Students see the word assessment on every screen.'], ['Classwork', 'k-cw', '📝', 'Students see the word classwork instead. Only classwork can have Check answer, Help me write, fixing missed questions and page styles.']];
  // What he and his students read for it (2027-01-01: "reword all tests to Assessments", the names of his grade categories in Google Classroom and
  // Infinite Campus). Everything saved (the Type column, tsType, data-v) still says Test, so no old assignment had to change.
  function labelSay(l) { return l === 'Test' ? 'Assessments' : l; }
  function labelOf(a) { return /^classwork$/i.test(String(a && a.type || '').trim()) ? 'Classwork' : 'Test'; }
  function labelTag(l) { return l === 'Classwork' ? 'k-cw' : 'k-ts'; }
  // A review game (2026-12-24, SelfCheckGame.gs) is Classwork that is played: a Classwork with the setting "Play it as a review game" on.
  // On the page its label reads Review game; the Sheet keeps Classwork (assignments-game.js draws its Settings card and its Results).
  function gameOf(a) { return !!(a && a.game) && labelOf(a) === 'Classwork'; }
  // A Video Check (2026-12-24, SelfCheckWatch.gs) is a Classwork whose video stops for questions ("Stop a video for questions" on), never a
  // game at the same time (assignments-video.js draws its Settings card and its Results).
  function watchOf(a) { return !!(a && a.watch) && labelOf(a) === 'Classwork' && !gameOf(a); }
  // A Live Lesson (2026-12-29, SelfCheckLesson.gs) the same way: his Google Slides on every student's screen ("Teach slides live" on)
  function lessonOf(a) { return !!(a && a.lesson) && labelOf(a) === 'Classwork' && !gameOf(a) && !watchOf(a); }
  // An Escape Room (2026-12-29, SelfCheckEscape.gs): ordinary Classwork with a lock on every question ("Make it an Escape Room" on)
  function escapeOf(a) { return !!(a && a.escape) && labelOf(a) === 'Classwork' && !gameOf(a) && !watchOf(a) && !lessonOf(a); }
  function wordOf(a) { return gameOf(a) ? 'Review game' : watchOf(a) ? 'Video Check' : lessonOf(a) ? 'Live Lesson' : escapeOf(a) ? 'Escape Room' : labelSay(labelOf(a)); }
  function tagOf(a) { return gameOf(a) ? 'k-rg' : watchOf(a) ? 'k-vc' : lessonOf(a) ? 'k-ll' : escapeOf(a) ? 'k-er' : labelTag(labelOf(a)); }
  // The Answer type cell for each kind of question, and how it reads here
  var QTYPES = [
    ['typed', 'written', '✍️', 'Written answer', 'a sentence or two, checked by key words'],
    ['multiple choice', 'choice', '🔘', 'Multiple choice', 'pick the right one'],
    ['multiple select', 'choice', '☑️', 'Multiple select', 'pick every right one'],
    ['true/false', 'tf', '✔️', 'True or false', ''],
    ['short', 'short', '🔤', 'One word or number', 'a short box'],
    ['dropdown', 'other', '⬇️', 'Dropdown in a sentence', 'pick a word for each blank'],
    ['exact', 'other', '🔡', 'Exact spelling', 'must match exactly'],
    ['table', 'other', '📊', 'Table to fill in', 'cells to type in'],
    ['grid', 'other', '▦', 'Match table', 'one choice per row'],
    ['draw', 'other', '✏️', 'Drawing', 'they sketch an answer'],
    ['upload', 'other', '📎', 'Upload a photo', 'a picture of their work'],
    ['note', 'other', '📝', 'A note (no answer)', 'words or a picture between questions'],
    ['label', 'other', '🏷️', 'Label a picture', 'they type labels on a picture'],
    ['stars', 'other', '⭐', 'Star game', 'a small game'],
    // 2026-12-22 (DESIGN-question-editor.md)
    ['matching', 'other', '🔗', 'Matching', 'drag each answer to its match'],
    ['sort into groups', 'other', '🗂️', 'Sort into groups', 'drag each card into a group'],
    ['put in order', 'other', '🔢', 'Put in order', 'drag the steps into order'],
    ['drag words', 'other', '🧲', 'Drag words into a sentence', 'a word bank and blanks'],
    ['drag labels', 'other', '🏷️', 'Drag labels onto a picture', 'they drag labels to boxes on a picture'],
    ['mixed', 'other', '🧩', 'Mixed answers', 'a different kind of answer at each blank'],
    // 2026-12-23: lab tables and graphs (question-table-editor.js)
    ['data table', 'other', '📊', 'Data table', 'a table they fill in'], ['trials table', 'other', '⏱️', 'Timed trials table', 'times with a stopwatch'], ['graph', 'other', '📈', 'Graph', 'draws numbers from an earlier question'],
    // 2026-12-23 (question-editor-extras.js)
    ['photo', 'other', '📷', 'Photo or screenshot', 'they add a picture of their work'],
    ['click the picture', 'other', '👆', 'Click the picture', 'they click the right areas of a picture'],
    ['elements', 'other', '⚛️', 'List the elements', 'element names'],
    ['element word', 'other', '🔤', 'Element word', 'a word spelled with element symbols']
  ];
  // Which kinds of question each kind of assignment takes (Class Pass refuses the rest: a match table is a test's
  // only, a review game is choices, an escape room locks a choice except on the last problem, so it is offered).
  var QTYPES_FOR = {
    'Assessment': ['typed', 'multiple choice', 'multiple select', 'true/false', 'short', 'dropdown', 'grid', 'label', 'draw', 'note',
      'matching', 'sort into groups', 'put in order', 'drag words', 'drag labels', 'mixed', 'data table', 'trials table', 'graph', 'stars', 'photo', 'exact', 'elements', 'element word', 'click the picture']
  };
  // The Answer type cell of the question kinds of 2026-12-22 -> the kind (tests only)
  var NEW_KINDS = { 'matching': 'match', 'sort into groups': 'sort', 'put in order': 'order', 'drag words': 'dragwords', 'drag labels': 'labeldrag', 'mixed': 'mixed', 'photo': 'upload', 'elements': 'elements', 'element word': 'elementword', 'click the picture': 'areas' };
  // Any wording the grader reads as one of them (SelfCheckKinds.gs)
  var NEW_KIND_WORDS = [
    ['match', /^(match|matching|match(ing)? pairs?|match(ing)? items?)$/], ['sort', /^(sort|sorting|sort into (groups?|categories)|groups|categories|categorize)$/],
    ['dragwords', /^(drag words?|drag the words?|dragwords|drag and drop|word bank blanks)$/], ['labeldrag', /^(drag labels?|drag the labels?|labeldrag|label drag)$/],
    ['order', /^(order|ordering|put in order|put (them|these) in order|sequence|steps in order)$/], ['mixed', /^(mixed|mixed (question|answers?)|multi-?part|multi part)$/],
    // SelfCheckStars.gs, SelfCheckUploads.gs, SelfCheckMedia.gs
    ['stars', /^(stars?|star[\s_-]+game)$/], ['upload', /^(upload|picture|photo|image)([\s_-]+upload)?$/], ['exact', /^exact([\s_-]+(match|answer|spelling))?$/],
    ['elements', /^(elements?|element[\s_-]+names?|elements[\s_-]+list|list[\s_-]+(of[\s_-]+)?elements)$/], ['elementword', /^(element[\s_-]*words?|element[\s_-]+spelling|elements?[\s_-]+spelling|spell[\s_-]+with[\s_-]+elements)$/],
    ['areas', /^(click the picture|click on the picture|click on a picture|hot ?spots?)$/]   // SelfCheckAreas.gs
  ];
  function newKindOf(t) { t = String(t || '').toLowerCase().trim(); var hit = NEW_KIND_WORDS.filter(function (x) { return x[1].test(t); })[0]; return hit ? hit[0] : ''; }
  function qtypesFor(k) { var only = QTYPES_FOR[k]; return QTYPES.filter(function (t) { return only ? only.indexOf(t[0]) !== -1 : t[0] !== 'grid' && t[0] !== 'label' && !NEW_KINDS[t[0]] && !/^(data table|trials table|graph)$/.test(t[0]); }); }
  var STATUS_WORD = { correct: 'Green: full credit', partial: 'Yellow: part credit', incorrect: 'Red: not yet', blank: 'Waiting for an answer...' };
  var STATUS_CLS = { correct: 'green', partial: 'yellow', incorrect: 'red', blank: 'blank' };
  var GRADING = {
    forgiving: { creditGreen: 1, creditYellow: 0.75, creditRed: 0.25, fullCreditAt: 0.75 },
    standard: { creditGreen: 1, creditYellow: 0.6, creditRed: 0.1, fullCreditAt: 0.85 },
    strict: { creditGreen: 1, creditYellow: 0.5, creditRed: 0, fullCreditAt: 1 }
  };
  var COPYING = {
    off: { blockPaste: false, blockCopy: false, hideFromLens: false, shuffleQuestions: false },
    some: { blockPaste: true, blockCopy: true, hideFromLens: false, shuffleQuestions: false },
    most: { blockPaste: true, blockCopy: true, hideFromLens: true, shuffleQuestions: true }
  };
  // The real Assessment's tools and test types (apps-script/class-pass/SelfCheckTest.gs)
  var TS_TOOLS = [['Bookmark', 'Mark a question to come back to'], ['Cross out', 'Cross out answer choices'], ['Highlighter', 'Highlight words in a question'],
    ['Line reader', 'A strip that follows the line they read'], ['Magnifier', 'Make part of the screen bigger'], ['Scratch pad', 'Draw on the question (not saved)'],
    ['Zoom and contrast', 'Bigger text and color choices'], ['Read aloud', 'Reads the question and choices out loud']];
  // The teacher, 2026-12-15: "merge these. I think they are all the same ... I like the idea of practice being a quick
  // change setting. make it so i can save defaults to either one." Older sheets' Lab Assessment and Quiz show as Test.
  var TS_TYPES = [
    ['Test', 'Scores show when you release them. Retakes wait for you.'],
    ['Practice', 'Score and feedback right away. They can retake it on their own.']
  ];
  function usualKey(type) { return type === 'Classwork' ? 'Assessment:Classwork' : type === 'Practice' ? 'Assessment:Practice' : 'Assessment'; }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return ('0' + n).slice(-2); }
  function isoDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hhmm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function timeWord(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function dayWord(ms, long) {
    var d = new Date(ms), t = new Date(); t.setHours(0, 0, 0, 0);
    var diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t) / DAY);
    if (diff === 0) return 'today'; if (diff === 1) return 'tomorrow'; if (diff === -1) return 'yesterday';
    if (diff > 1 && diff < 7) return d.toLocaleDateString([], { weekday: 'long' });
    return d.toLocaleDateString([], long ? { weekday: 'long', month: 'long', day: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function when(ms, long) { return dayWord(ms, long) + ' at ' + timeWord(ms); }
  function plural(n, w) { if (typeof n === 'number') n = Math.round(n * 100) / 100; return n + ' ' + (n === 1 ? w : (/(s|sh|ch|x)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's')); }
  function num(n) { return String(Math.round(Number(n) * 10) / 10); }
  function list(xs) { return xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }
  function pct(v) { return Math.round(Number(v) * 1000) / 10; }   // 0.85 -> 85
  function an(w) { return (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w; }
  function lc(s) { return String(s || '').toLowerCase(); }

  window.ASG_PAGE = function (api) {
    var IN = window.IN_LAUNCHPAD;
    var root = api.root, ask = api.ask, askNow = api.askNow || api.ask;
    var problem = api.problem || function (r) { return r && r.message ? r.message : 'Class Pass did not answer. Try again in a minute.'; };
    root.classList.add('asg');
    var main = document.createElement('div'); main.className = 'asg-main';
    root.appendChild(main);
    var layer = document.createElement('div'); layer.className = 'asg asg-layer';
    var toasts = document.createElement('div'); toasts.className = 'asg asg-toasts'; toasts.setAttribute('role', 'status');
    document.body.appendChild(layer); document.body.appendChild(toasts);

    /* ---------------- what is known ---------------- */
    var S = { list: null, listErr: '', listAt: 0, classes: null, usual: null, D: {}, topics: {} };
    // A Video Check with more questions after the video, on a page of their own (SelfCheckPart2.gs)
    function twoOf(a) { var s = watchOf(a) && S.D[a.id] && S.D[a.id].settings; return !!(s && s.byKey && s.byKey.vdPart2 && s.byKey.vdPart2.value === true); }
    function D(id) { return S.D[id] = S.D[id] || {}; }
    function find(id) { return (S.list || []).filter(function (a) { return a.id === id; })[0] || null; }
    function kindOf(a) { var d = a && S.D[a.id] && S.D[a.id].settings; return (d && d.kind) || (a && a.kind) || 'Assessment'; }
    function kept() { try { var k = JSON.parse(localStorage.getItem(KEEP) || 'null'); return k && typeof k === 'object' ? k : null; } catch (e) { return null; } }
    var keepTimer = 0;
    function keep() {
      clearTimeout(keepTimer);
      keepTimer = setTimeout(function () {
        try {
          var d = {}, ids = Object.keys(S.D).filter(function (id) { return S.D[id].settings || S.D[id].q; });
          ids.sort(function (x, y) { return (S.D[y].seen || 0) - (S.D[x].seen || 0); }).slice(0, 15).forEach(function (id) {
            var x = S.D[id], st = x.settings; d[id] = { settings: st ? { ok: st.ok, id: st.id, kind: st.kind, layout: st.layout, groups: st.groups } : null, q: x.q ? { head: x.q.head, rows: x.q.rows.map(function (r) { return { row: r.row, id: r.id, kind: r.kind, cells: r.cells, problems: r.problems }; }), types: x.q.types, problems: x.q.problems } : null, cr: x.cr || null, seen: x.seen || 0 };
          });
          localStorage.setItem(KEEP, JSON.stringify({ at: S.listAt, list: S.list, classes: S.classes, d: d }));
        } catch (e) { /* full or private mode: it just asks Class Pass */ }
      }, 400);
    }
    (function fromKept() {
      var k = kept();
      if (!k) return;
      if (Array.isArray(k.list)) { S.list = k.list; S.listAt = k.at || 0; }
      if (Array.isArray(k.classes)) S.classes = k.classes;
      Object.keys(k.d || {}).forEach(function (id) { var x = k.d[id], t = D(id); t.settings = x.settings; if (t.settings && t.settings.groups) indexSettings(t.settings); else t.settings = null; t.cr = x.cr; t.seen = x.seen; if (x.q) t.q = qFrom(x.q); t.kept = true; });
    })();

    /* ---------------- the address ---------------- */
    var route = { view: 'list' };
    function readRoute() {
      var h = (location.hash || '').slice(1).split('/');
      if (h[0] !== 'assignments') return false;
      var was = route;
      if (h[1]) route = { view: 'a', id: decodeURIComponent(h[1]), tab: h[2] || 'questions', q: h[3] ? decodeURIComponent(h[3]) : null };
      else route = { view: 'list' };
      // #assignments/<id>/results/live: the Launchpad's Live button opens the Results tab's Live now view
      if (route.view === 'a' && route.tab === 'results' && /^(cards|students|questions|disputes|live)$/.test(route.q || '')) { ui.rtab = route.q; route.q = null; }
      if (route.view === 'a' && (was.view !== 'a' || was.id !== route.id)) opened(route.id);
      return true;
    }
    function go(path) { var h = '#assignments' + (path ? '/' + path : ''); if (location.hash === h) render(); else if (!IN || !IN.go(path)) location.hash = h; }
    function goA(id, tab, q) { go(encodeURIComponent(id) + '/' + (tab || 'questions') + (q ? '/' + encodeURIComponent(q) : '')); }
    function qGo(id, q) {
      if (edLive() && route.id === id) { ED.sync(); return; }   // the question editor keeps the card that is open
      if (route.view === 'a' && route.id === id && route.tab === 'questions' && main.querySelector('.gf')) gfGo(id, q); else goA(id, 'questions', q);
    }

    /* ---------------- toasts and the Saved line ---------------- */
    function toast(text, undo, bad) {
      if (IN && IN.toast(text, undo, bad)) return document.createElement('div');   // the Launchpad says it
      var t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : '');
      var sp = document.createElement('span'); sp.textContent = text; t.appendChild(sp);
      if (undo) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.addEventListener('click', function () { t.remove(); undo(); }); t.appendChild(b); }
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.className = 'tx'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', function () { t.remove(); }); t.appendChild(x);
      Array.prototype.slice.call(toasts.children).forEach(function (o) { if (o.firstChild && o.firstChild.textContent === text) o.remove(); });   // the same words once
      toasts.appendChild(t);
      while (toasts.children.length > 2) toasts.removeChild(toasts.firstChild);
      setTimeout(function () { t.remove(); }, bad ? 12000 : undo ? 8000 : 4000);
      return t;
    }
    var busyCount = 0, savedTimer = 0, lastBad = '';
    function saving(n) {
      busyCount = Math.max(0, busyCount + n);
      paintSaved();
    }
    function paintSaved() {
      var el = main.querySelector('.saved');
      if (!el) return;
      clearTimeout(savedTimer);
      if (busyCount > 0) { el.textContent = 'Saving...'; el.className = 'saved busy'; return; }
      if (lastBad || Object.keys(QS).some(function (id) { return QS[id].dirty.length; })) { el.textContent = 'Not saved'; el.className = 'saved bad'; return; }
      if (AD || ui.post) { var pa = find((AD || ui.post).id); if (pa && adLines(pa).length) { el.textContent = 'Press Save below'; el.className = 'saved busy'; return; } }
      el.textContent = '✓ Saved'; el.className = 'saved';
    }

    /* ---------------- loading ---------------- */
    var listP = null;
    function loadList() {
      if (listP) return listP;
      var asked = Date.now();
      listP = ask('checkList', {}).then(function (r) {
        listP = null;
        if (!r || !r.ok && !r.list) { S.listErr = problem(r); renderSoon(); return; }
        S.list = r.list || []; S.listErr = ''; S.listAt = Date.now(); S.teacher = r.teacher;
        Object.keys(gameAt).forEach(function (k) { if (gameAt[k] >= asked) gameSet(k); });   // this list was asked for before he turned a game or a Video Check on or off
        adAgain();
        keep(); renderSoon();
      }, function () { listP = null; S.listErr = problem(null); renderSoon(); });
      return listP;
    }
    function loadClasses() {
      return ask('checkClasses', {}).then(function (r) { if (r && r.ok) { S.classes = r.classes; keep(); renderSoon(); } }, function () {});
    }
    function loadSettings(id) {
      return askNow('checkSettings', { id: id }).then(function (r) {
        var d = D(id);
        if (r && r.ok) { d.settings = r; d.settingsErr = ''; overlaySettings(id); keep(); if (adHold(id) && ui.post && ui.post.id === id && ui.post.mode !== 'none') GR.usual(find(id)); }
        else d.settingsErr = problem(r);
        renderSoon();
      }, function () { D(id).settingsErr = problem(null); renderSoon(); });
    }
    function loadQuestions(id) {
      var seq = qs(id).seq;
      return askNow('checkQuestionRows', { id: id }).then(function (r) {
        var d = D(id);
        if (r && r.ok) { if (!qBusy(id) && qs(id).seq === seq) { takeRows(id, r); d.qErr = ''; keep(); if (qs(id).tries < 3) retryQ(id, 300); } }
        else d.qErr = problem(r);
        renderSoon();
      }, function () { D(id).qErr = problem(null); renderSoon(); });
    }
    function loadClassroom(id) {
      return ask('checkClassroom', { id: id }).then(function (r) {
        var d = D(id);
        if (r && r.ok) { d.cr = r; d.crErr = ''; keep(); if (adHold(id) && ui.post && ui.post.id === id && ui.post.mode !== 'none') GR.usual(find(id)); } else d.crErr = problem(r);
        renderSoon();
      }, function () { D(id).crErr = problem(null); renderSoon(); });
    }
    function loadStudents(id) {
      return ask('checkStudents', { id: id }).then(function (r) {
        var d = D(id);
        if (r && r.ok) { d.kids = r.students; d.kidsErr = ''; } else d.kidsErr = problem(r);
        renderSoon();
      }, function () { D(id).kidsErr = problem(null); renderSoon(); });
    }
    function loadUsual() {
      return ask('checkUsual', {}).then(function (r) { if (r && r.ok) { S.usual = r.usual || {}; renderSoon(); } }, function () {});
    }
    // An assignment opened: what it needs, asked once each time it opens
    function opened(id) {
      var d = D(id);
      d.seen = Date.now();
      loadSettings(id);
      loadQuestions(id);
      loadClassroom(id);
      if (!S.classes) loadClasses();
      if (!S.usual) loadUsual();
    }

    /* ---------------- drawing ---------------- */
    var renderTimer = 0;
    // A background answer never draws over the teacher's typing: it waits until they leave the box.
    function renderSoon() {
      clearTimeout(renderTimer);
      renderTimer = setTimeout(function () {
        if (DPX && DPX.held()) { renderSoon(); return; }   // Results > Disputes: a click is on its way
        if (edLive() || lcLive()) { render(); return; }   // the question editor looks after the box with the cursor itself
        var f = document.activeElement;
        if (f && main.contains(f) && (/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) || f.isContentEditable) && f.type !== 'checkbox') {
          if (!f.dataset.waitDraw) { f.dataset.waitDraw = '1'; f.addEventListener('blur', function once() { f.removeEventListener('blur', once); delete f.dataset.waitDraw; setTimeout(renderSoon, 0); }); }
          return;
        }
        render();
      }, 30);
    }
    // The question editor (assets/question-editor.js) is on the page for this assignment: only the header is drawn again
    // and the editor changes what it has to, so the cursor, the open card and the scroll stay where they are.
    var ED = null;
    function edLive() { var sp = ED && route.view === 'a' && route.tab === 'questions' && main.querySelector('#asgQed'); return !!(sp && sp.dataset.a === route.id && ED.on(route.id)); }
    // A Live Lesson's slides (assignments-lesson.js) the same way
    function lcLive() { var sp = LC && route.view === 'a' && route.tab === 'questions' && main.querySelector('#asgLesson'); return !!(sp && sp.dataset.a === route.id && lessonOf(find(route.id))); }
    function edPlace() {
      var spot = main.querySelector('#asgQed'), a = spot && find(route.id);
      if (!spot || !a) { if (ED) ED.stop(); return; }
      if (!ED) ED = window.ASG_EDITOR(edCtx());
      ED.mount(spot, a, route.q);
    }
    function headPaint(a) {
      var t = document.createElement('div'); t.innerHTML = headHtml(a);
      ['.ap-crumb', '.ap-title > .pill', '.ap-meta', '.ap-title > .menu', '.ap-tabs'].forEach(function (q) {
        var was = main.querySelector(q), now = t.querySelector(q);
        if (was && now && was.outerHTML !== now.outerHTML) was.parentNode.replaceChild(now, was);
      });
      var ti = main.querySelector('.h1in'); if (ti && ti !== document.activeElement && ti.value !== a.title) { ti.value = a.title; fit(ti); }
    }
    function render(top) {
      var ea = !top && edLive() && find(route.id);
      if (!top && lcLive()) { headPaint(find(route.id)); paintSaved(); pvPlace(); LC.place(); return; }
      if (ea && D(ea.id).q) { headPaint(ea); ED.sync(); paintSaved(); pvPlace(); return; }
      var act = document.activeElement, fk = act && main.contains(act) && act.dataset ? act.dataset.fk : null, sel = null;
      if (fk && act.selectionStart != null) try { sel = [act.selectionStart, act.selectionEnd]; } catch (e) { sel = null; }
      var caret = fk && act.isContentEditable ? caretAt(act) : -1;
      var y = window.scrollY;
      var html;
      if (route.view === 'a') {
        var a = find(route.id);
        if (!a) html = S.list ? '<div class="empty"><b>That assignment is not on your list.</b><br><button class="b main" type="button" data-act="toList">Back to Assignments</button></div>' : '<div class="empty">Loading...</div>';
        else html = pageHtml(a);
      } else html = listHtml();
      main.innerHTML = html;
      if (api.view) api.view(route.view);
      if (top) window.scrollTo(0, 0); else window.scrollTo(0, y);
      grow(main);
      paintSaved();
      if (fk) {
        var again = main.querySelector('[data-fk="' + fk.replace(/"/g, '') + '"]');
        if (again) {
          again.focus({ preventScroll: true });
          if (sel && again.setSelectionRange) try { again.setSelectionRange(sel[0], sel[1]); } catch (e) { /* not a text box */ }
          if (caret >= 0 && again.isContentEditable) caretTo(again, caret);
        }
      }
      if (route.view === 'a' && route.tab === 'questions') { paintTry(); gfPlaceSide(); }
      pvPlace(); lvPlace(); rxPlace(); dpPlace(); edPlace(); if (VC) VC.place(); if (LC) LC.place();
    }
    // The test's Results views: one element of their own, moved into the spot each redraw leaves (never rebuilt by it)
    var RX = null, GX = null, VX = null;
    function rxPlace() {
      var spot = main.querySelector('#asgTsRes'), gSpot = main.querySelector('#asgGame'), ga = gSpot && find(route.id);
      if (GX && !ga) GX.stop();   // a review game's own Results (assignments-game.js)
      if (ga) {
        if (!GX) GX = window.ASG_GAME_RESULTS({ askNow: askNow, problem: problem, toast: toast, className: className, history: function (id, k) { GR.history(id, k.code, k.name, null); } });
        GX.mount(gSpot, ga, /^(questions|live)$/.test(ui.rtab) ? ui.rtab : 'students');
      }
      var vSpot = main.querySelector('#asgVideo'), va = vSpot && find(route.id);   // a Video Check's or a Live Lesson's own Results (assignments-video.js)
      if (VX && !va) VX.stop();
      if (va) {
        if (!VX) VX = window.ASG_VIDEO_RESULTS({ askNow: askNow, problem: problem, toast: toast, className: className, history: function (id, k) { GR.history(id, k.code, k.name, null); } });
        VX.mount(vSpot, va, /^(questions|live)$/.test(ui.rtab) ? ui.rtab : 'students', lessonOf(va));
      }
      if (!spot) { if (RX) RX.stop(); return; }
      if (!RX) RX = window.ASG_RESULTS({ askNow: askNow, problem: problem, toast: toast, setTab: function (t) { ui.rtab = t; render(); }, history: function (id, k) { GR.history(id, k.code, k.name, function () { RX.reload(); }); } });
      var a = find(route.id); if (a) RX.mount(spot, a, ui.rtab || 'cards');
    }
    // The grades side (assignments-grades.js): closing at the end of the quarter, a class's own due date, sending grades, answer history, a new year
    var GR = window.ASG_GRADES({ S: S, ask: askNow, problem: problem, toast: toast, render: renderSoon, root: document, find: find, sv: sv, has: has, className: className,
      layer: function (h, c) { openLayer(h, c); }, close: function () { closeLayer(); }, reload: function () { loadList(); },
      periods: function (a) { var p = periodsOf(a); return p.indexOf('all') !== -1 ? realPeriods() : p; }, setInfo: function (id, info) { D(id).cr = info; },
      setDue: setDue, picking: function (id, key) { return !!(AD && AD.id === id && key in AD.sset); },
      isWork: function (a) { return labelOf(a) === 'Classwork'; }, draft: function (a) { return postPick(a).mode === 'draft'; },
      givenAt: function (a) { var p = postPick(a); return p.mode === 'later' && p.at > Date.now() ? p.at : Date.now(); },   // the day students get it
      givenNew: function (a) { return !!crOf(a) && !crClasses(a).some(function (c) { return /^(PUBLISHED|DRAFT)$/.test(c.state); }); },   // in none of his classes yet
      given: function (a) { return crClasses(a).some(function (c) { return c.state === 'PUBLISHED'; }); },   // some class has it
      postedFor: function (a) { return crOf(a) && crOf(a).postAt || 0; },   // the day it was already set to post
      posting: function (a) { var p = adPost(a); return !!p && (p.mode === 'now' || p.mode === 'later'); },
      setClose: function (id, v) { setS(id, { autoClose: v }); },
      dropClose: function (id) { var d = AD && AD.id === id && AD, st = S.D[id] && S.D[id].settings; if (!d || !('autoClose' in d.sset)) return; delete d.sset.autoClose; if (st && st.byKey.autoClose) st.byKey.autoClose.value = d.wasS.autoClose; delete d.wasS.autoClose; } });
    // The review game's Settings card (assignments-game.js)
    var GC = window.ASG_GAME({ root: document, ask: askNow, problem: problem, toast: toast, render: renderSoon });
    // The Video Check's Settings card and its player (assignments-video.js)
    var VC = window.ASG_VIDEO && window.ASG_VIDEO({ root: document, main: main, ask: askNow, problem: problem, toast: toast, render: renderSoon, sv: sv, set: setS });
    // The Live Lesson's Settings card, and its slides on the Questions tab (assignments-lesson.js)
    var LC = window.ASG_LESSON && window.ASG_LESSON({ main: main, ask: askNow, problem: problem, toast: toast, pic: { shrink: null, pick: null, src: null }, IN: IN, changed: function (id) { clearTimeout(lessonT); lessonT = setTimeout(function () { loadQuestions(id); }, 1500); } }), lessonT = 0;
    // The type pictures (assignments-pictures.js): the icon in front of a name, and the picture Google Classroom shows
    var PIC = window.ASG_PICS({ root: document, find: find, problem: problem, toast: toast, render: renderSoon, saving: saving, label: labelOf, layer: function (h, c) { openLayer(h, c); }, close: function () { closeLayer(); },
      send: function (req) { var p = editChain.then(function () { return askNow('checkLook', req); }); editChain = p.then(function () {}, function () {}); return p; } });
    // Results > Disputes (assignments-help.js), kept the same way
    var DPX = null;
    function dpPlace() {
      var spot = main.querySelector('#asgDisputes'), a = find(route.id);
      if (!spot || !a) { if (DPX) DPX.stop(); return; }
      if (!DPX) DPX = window.ASG_DISPUTES({ askNow: askNow, problem: problem, toast: toast, scored: function () { if (RX) RX.reload(); },
        count: function (id, n) { var x = find(id); if (!x || (x.disputes ? x.disputes.n : 0) === n) return; x.disputes = n ? { n: n } : null; renderSoon(); } });
      DPX.mount(spot, a);
    }
    // Where the typing point is in a formatted box (letters from its start), and putting it back there.
    function caretAt(box) {
      var s = window.getSelection();
      if (!s || !s.rangeCount || !box.contains(s.anchorNode)) return -1;
      var r = document.createRange(); r.setStart(box, 0);
      try { r.setEnd(s.anchorNode, s.anchorOffset); } catch (e) { return -1; }
      return r.toString().length;
    }
    function caretTo(box, n) {
      var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), t, last = null;
      while ((t = w.nextNode())) { last = t; if (n <= t.nodeValue.length) break; n -= t.nodeValue.length; }
      var r = document.createRange();
      if (t) r.setStart(t, n); else if (last) r.setStart(last, last.nodeValue.length); else r.setStart(box, 0);
      r.collapse(true);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    // The selected words in the formatting box, kept across a redraw (the color and size lists redraw the page)
    var rtSel = null;
    function rtKeep() {
      var box = main.querySelector('[data-rich]'), s = window.getSelection();
      if (!box || !s || !s.rangeCount || !box.contains(s.anchorNode)) { rtSel = rtSel && box ? rtSel : null; return; }
      var rg = s.getRangeAt(0), a = document.createRange(), b = document.createRange();
      a.setStart(box, 0); a.setEnd(rg.startContainer, rg.startOffset);
      b.setStart(box, 0); b.setEnd(rg.endContainer, rg.endOffset);
      rtSel = [a.toString().length, b.toString().length];
    }
    function rtBack() {
      var box = main.querySelector('[data-rich]');
      if (!box || !rtSel) return;
      box.focus({ preventScroll: true });
      var pos = function (n) {
        var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), t, last = null;
        while ((t = w.nextNode())) { last = t; if (n <= t.nodeValue.length) return [t, n]; n -= t.nodeValue.length; }
        return last ? [last, last.nodeValue.length] : [box, 0];
      };
      var p0 = pos(rtSel[0]), p1 = pos(rtSel[1]), rg = document.createRange();
      try { rg.setStart(p0[0], p0[1]); rg.setEnd(p1[0], p1[1]); } catch (e) { return; }
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
    }
    // A picture put into the words where the cursor is (the directions box)
    function pickInlinePicture(id, file) {
      var go = function (f) {
        if (!f) return;
        if (!/^image\//.test(f.type)) { toast('That file isn\'t a picture. Use a JPG or PNG.', null, true); return; }
        var wait = toast('Adding the picture...');
        shrinkPic(f).then(function (p) {
          saving(1);
          return askNow('checkPictureUpload', { id: id, mime: p.mime, data: p.data, name: f.name || 'picture' }).then(function (x) {
            saving(-1); if (wait) wait.remove();
            if (!x || !x.ok) { toast('Picture not added: ' + problem(x), null, true); return; }
            var box = main.querySelector('[data-rich]');
            if (!box) return;
            rtBack();
            if (!box.contains((window.getSelection() || {}).anchorNode)) { box.focus(); caretTo(box, 1e9); }
            var src = String(x.url).replace(/"/g, '');
            document.execCommand('insertHTML', false, '<img class="sck-rpic" src="' + esc(picSrc(src, 1200)) + '" data-src="' + esc(src) + '" alt=""><br>');
            richSave(box);
            toast(x.note || 'Picture added.', null, !!x.note);
          }, function () { saving(-1); if (wait) wait.remove(); toast('Picture not added: ' + problem(null), null, true); });
        }, function () { if (wait) wait.remove(); toast('That picture could not be opened. Try a JPG or PNG.', null, true); });
      };
      if (file) { go(file); return; }
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/gif,image/webp';
      inp.addEventListener('change', function () { go(inp.files && inp.files[0]); });
      inp.click();
    }
    // Text boxes as tall as their words
    function grow(box) { Array.prototype.forEach.call(box.querySelectorAll('textarea.auto'), fit); }
    function fit(t) { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 34) + 'px'; }

    /* ================= the list ================= */
    var ui = { search: '', kind: 'all', more: {}, learn: {}, tryText: {}, picked: {}, kidShow: 'all', kidPer: 'all', kidOpen: null, menu: false,
      sel: {}, per: 'all', status: 'all', metric: (function () { try { return localStorage.getItem(METRIC) === 'avg' ? 'avg' : 'done'; } catch (e) { return 'done'; } })(), fold: (function () { try { return JSON.parse(localStorage.getItem(FOLD) || '{}') || {}; } catch (e) { return {}; } })() };
    // The list's filters
    var STATUS_F = [['all', 'Any status'], ['open', 'Open'], ['closed', 'Closed'], ['week', 'Due in the next 7 days'], ['past', 'Past due'], ['nocr', 'Not in Google Classroom'], ['fix', 'Needs a fix']];
    function statusOk(a, f) {
      var now = Date.now();
      if (f === 'open') return a.open;
      if (f === 'closed') return !a.open;
      var due = GR.shownDue(a);
      if (f === 'week') return due && due >= now && due - now <= 7 * DAY;
      if (f === 'past') return due && due < now;
      if (f === 'nocr') return !(a.posted || []).length;
      if (f === 'fix') return needsFix(a) > 0;
      return true;
    }
    function periodsOf(a) { return (a.periods || []).map(String); }
    function allPeriods() {
      var out = S.classes ? S.classes.map(function (c) { return c.period; }) : [];
      // Classroom didn't answer, or answered before the Test class was one of them: a row that says Test still has its button
      (S.list || []).forEach(function (a) { periodsOf(a).forEach(function (p) { if (p !== 'all' && out.indexOf(p) === -1 && (!S.classes || p === 'Test')) out.push(p); }); });
      return S.classes ? out : out.sort(function (x, y) { var nx = /^\d+$/.test(x), ny = /^\d+$/.test(y); return nx && ny ? x - y : nx ? -1 : ny ? 1 : x.localeCompare(y); });
    }
    function className(p) {
      var c = (S.classes || []).filter(function (x) { return x.period === p; })[0];
      if (/^\d+$/.test(p)) return 'Period ' + p;
      if (p === 'Test') return 'Test class';
      return c && c.names && c.names[0] ? c.names[0] : p;
    }
    // The classes "all" means: every one but the Test class (as the server has it)
    function realPeriods() { return allPeriods().filter(function (p) { return p !== 'Test'; }); }
    // Its own column in the list only once somebody on the class list is in it
    function colPeriods() { return allPeriods().filter(function (p) { return p !== 'Test' || (S.list || []).some(function (a) { return (((a.summary || {}).byPeriod || {})[p] || {}).roster; }); }); }
    // Out in a class: posted (not a draft) in its Google Classroom, or a student there has started it. Anything else
    // shows a dash in the list, not 0%.
    function liveIn(a, p) {
      if (!givenTo(a, p)) return false;
      var b = ((a.summary || {}).byPeriod || {})[p];
      if (b && (b.started || b.turnedIn)) return true;
      return (a.posted || []).some(function (x) { return String(x.period) === String(p) && x.state === 'PUBLISHED'; });
    }
    // The numbers of all classes together leave the Test class out, unless it is the only one (scCounts on the server)
    function countsIn(a, p) { return p !== 'Test' || GR.testOnly(a); }
    function givenTo(a, p) { var ps = periodsOf(a); return ps.indexOf('all') !== -1 && p !== 'Test' || ps.indexOf(p) !== -1; }
    function needsFix(a) {
      var d = S.D[a.id];
      // how many questions aren't finished: the same ones the question cards mark (gfProblems)
      if (d && d.q && lessonOf(a)) return (d.q.problems || []).length;
      if (d && d.q) return d.q.rows.reduce(function (n, r) { return n + (gfProblems(d.q, r, gfKindOf(d.q, r)).length ? 1 : 0); }, 0) + (d.q.problems || []).length;
      var s = ' ' + String(a.status || ''), i = s.indexOf(' Problems: ');
      return i === -1 ? (/problem|could not|no questions/i.test(s) && !/look good/i.test(s) ? 1 : 0) : s.slice(i + 11).split(' | ').filter(function (x) { return x.trim(); }).length;
    }
    function classroomWord(a) {
      var posted = a.posted || [];
      if (!periodsOf(a).length) return '<span class="dot"></span>No class picked';
      if (a.classroom === 'none' && !posted.length) return '<span class="dot"></span>Not in Classroom';
      var pub = posted.filter(function (p) { return p.state === 'PUBLISHED'; }).length, sch = posted.filter(function (p) { return p.scheduled; })[0];
      if (sch) return '<span class="dot sch"></span>Posts ' + esc(dayWord(sch.scheduled)) + ', ' + esc(timeWord(sch.scheduled));
      if (pub && pub === posted.length) return '<span class="dot pub"></span>Posted';
      if (pub) return '<span class="dot pub"></span>Posted to some';
      if (posted.length || a.classroom === 'draft') return '<span class="dot dr"></span>Draft';
      return '<span class="dot sch"></span>Posting soon';
    }
    function dueWord(a) {
      var due = GR.shownDue(a), d = due - Date.now();
      if (!due) return '<span class="faint">No due date</span>';
      if (!a.open) return 'Closed';
      if (d < 0 && d > -DAY) return '<span class="gold">Due today</span>';
      if (d < 0) return '<span class="redw">Was due ' + esc(new Date(due).toLocaleDateString([], { month: 'numeric', day: 'numeric' })) + '</span>';
      return esc(dayWord(due).replace(/^./, function (c) { return c.toUpperCase(); }));
    }
    // The units in list order, then any new heading made in Arrange that has nothing in it yet
    function unitNames() {
      var out = [];
      (S.list || []).forEach(function (a) { var u = a.group || ''; if (out.indexOf(u) === -1) out.push(u); });
      if (IN) IN.units().forEach(function (u) { if (out.indexOf(u) === -1) out.push(u); });
      (ui.newUnits || []).forEach(function (u) { if (out.indexOf(u) === -1) out.push(u); });
      if (out.indexOf('') === -1) out.push('');
      return out;
    }
    // The average score, as a part of the points: the students who started, in one class or every class it is out in.
    function avgIn(a, per) {
      var bp = (a.summary || {}).byPeriod || {}, pts = 0, n = 0;
      Object.keys(bp).forEach(function (p) { if ((per ? p === per : countsIn(a, p)) && liveIn(a, p) && bp[p].scored) { pts += Number(bp[p].points) || 0; n += bp[p].scored; } });
      return n && a.points ? { part: pts / (n * a.points), pts: pts / n, n: n } : null;
    }
    function sortVal(key) {
      if (key === 'avg') return function (a) { var v = avgIn(a); return v ? v.part : null; };
      if (key === 'title') return function (a) { return lc(a.title); };
      if (key === 'open') return function (a) { return a.open ? 0 : 1; };
      if (key === 'due') return function (a) { return GR.shownDue(a) || null; };
      if (key === 'turned') return function (a) { var bp = (a.summary || {}).byPeriod || {}, t = 0, n = 0; Object.keys(bp).forEach(function (p) { if (countsIn(a, p) && liveIn(a, p) && bp[p].roster) { t += bp[p].roster; n += Math.min(bp[p].turnedIn, bp[p].roster); } }); return t ? n / t : null; };
      if (key === 'classroom') return function (a) { var p = a.posted || []; return p.some(function (x) { return x.state === 'PUBLISHED'; }) ? 0 : p.some(function (x) { return x.scheduled; }) ? 1 : p.length ? 2 : 3; };
      var per = key.slice(2);
      if (ui.metric === 'avg') return function (a) { var v = avgIn(a, per); return v ? v.part : null; };
      return function (a) { var b = ((a.summary || {}).byPeriod || {})[per]; return liveIn(a, per) && b && b.roster ? Math.min(b.turnedIn, b.roster) / b.roster : null; };
    }
    function listHtml() {
      var all = (S.list || []).slice(), f = ui.search.trim().toLowerCase();
      var h = '<div class="pt-h1"><span class="pt-grow"></span><button class="b big" type="button" data-act="scImport">Copy from Self-Check</button><button class="b big" type="button" data-act="csvImport">Bring in a Questions.csv</button><button class="b big" type="button" data-act="pearHelp">Copy from Pear</button><button class="b main big" type="button" data-act="new">+ New assignment</button></div>';
      if (!S.list) return h + '<div class="empty">' + (S.listErr ? esc(S.listErr) + '<br><button class="b" type="button" data-act="reload">Try again</button>' : 'Loading your assignments...') + '</div>';
      var counts = {}; all.forEach(function (a) { var k = labelOf(a); counts[k] = (counts[k] || 0) + 1; });
      if (ui.kind !== 'all' && !counts[ui.kind]) ui.kind = 'all';
      var shown = ui.arrange ? all : all.filter(function (a) { return (ui.kind === 'all' || labelOf(a) === ui.kind) && (!f || lc(a.title).indexOf(f) !== -1 || lc(a.group).indexOf(f) !== -1) && (ui.per === 'all' || givenTo(a, ui.per)) && statusOk(a, ui.status); });
      Object.keys(ui.sel).forEach(function (k) { if (!find(k)) delete ui.sel[k]; });
      h += '<div class="pt-tools"><input class="pt-search" type="search" placeholder="Find an assignment" value="' + esc(ui.search) + '" data-fk="search" data-in="search" aria-label="Find an assignment">';
      h += '<button type="button" class="chip' + (ui.kind === 'all' ? ' on' : '') + '" data-act="kindf" data-v="all">All <em>' + all.length + '</em></button>';
      LABELS.forEach(function (l) { var k = l[0]; if (counts[k]) h += '<button type="button" class="chip' + (ui.kind === k ? ' on' : '') + '" data-act="kindf" data-v="' + esc(k) + '">' + PIC.img(lc(k)) + esc(labelSay(k)) + ' <em>' + counts[k] + '</em></button>'; });
      if (!ui.arrange) {
        h += '<select class="field fsel' + (ui.per !== 'all' ? ' on' : '') + '" data-ch="perf" aria-label="Show one class"><option value="all">All classes</option>' + allPeriods().map(function (p) { return '<option value="' + esc(p) + '"' + (ui.per === p ? ' selected' : '') + '>' + esc(className(p)) + '</option>'; }).join('') + '</select>';
        h += '<select class="field fsel' + (ui.status !== 'all' ? ' on' : '') + '" data-ch="statusf" aria-label="Show by status">' + STATUS_F.map(function (o) { return '<option value="' + o[0] + '"' + (ui.status === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
        if (ui.per !== 'all' || ui.status !== 'all' || ui.kind !== 'all' || f) h += '<button class="b link sm" type="button" data-act="clearf">Show everything</button>';
      }
      if (!ui.arrange) h += '<span class="metric"><span class="why">Class columns show</span><span class="seg">' + [['done', 'Turned in'], ['avg', 'Average']].map(function (m) { return '<button type="button" class="' + (ui.metric === m[0] ? 'on' : '') + '" data-act="metric" data-v="' + m[0] + '" aria-pressed="' + (ui.metric === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</span></span>';
      h += '<span class="pt-grow"></span>' + (ui.sort && !ui.arrange ? '<button class="b sm" type="button" data-act="sortby" data-v="">Back to my order</button>' : '') + (ui.arrange ? '' : '<button class="b" type="button" data-act="arrange" title="Move assignments, make unit headings">↕ Arrange</button>');
      h += '</div>';
      if (S.listErr) h += '<div class="warn">' + esc(S.listErr) + ' This is what it showed last time.</div>';
      if (!shown.length) return h + '<div class="empty">' + (all.length ? 'No assignments match.' : 'No assignments yet. Press <b>+ New assignment</b> to make your first one.') + '</div>' + delLink();
      var pers = colPeriods().slice(0, 7), arr = ui.arrange, srt = arr ? null : ui.sort, span = 6 + pers.length + (arr ? 0 : 1);
      var nSel = shown.filter(function (a) { return ui.sel[a.id]; }).length;
      // A column heading sorts: a click sorts,
      // a second click turns it round, a third goes back to your own order by unit.
      var th = function (key, label, cls, title) {
        var on = srt && srt.key === key;
        return '<th' + (cls ? ' class="' + cls + '"' : '') + ' aria-sort="' + (on ? (srt.dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + (arr ? label : '<button type="button" class="sorth' + (on ? ' on' : '') + '" data-act="sortby" data-v="' + esc(key) + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + label + '<span class="ar">' + (on ? (srt.dir > 0 ? '▲' : '▼') : '↕') + '</span></button>') + '</th>';
      };
      if (arr) h += '<div class="arrbar"><span><b>Arrange.</b> Use the arrows to move an assignment or a whole unit up or down. Pick a unit to move an assignment into it. It saves as you go.</span><button class="b" type="button" data-act="newUnit">+ New unit heading</button><button class="b main" type="button" data-act="arrange">Done</button></div>';
      h += '<div class="tblwrap"><table class="tbl' + (arr ? ' arranging' : '') + '"><thead><tr>' + (arr ? '' : '<th class="ck"><input type="checkbox" data-act="selAll" aria-label="Pick every assignment shown"' + (nSel && nSel === shown.length ? ' checked' : '') + '></th>') + th('title', 'Assignment') + th('open', 'Students can answer') + th('due', 'Due');
      pers.forEach(function (p) { h += th('p:' + p, esc(/^\d+$/.test(p) ? 'P' + p : className(p)), 'pcol', className(p) + (ui.metric === 'avg' ? ': average score of those who started' : ': how many turned it in')); });
      h += th('turned', 'Turned in') + th('avg', 'Average', '', 'Average score of the students who started') + th('classroom', 'Google Classroom') + '</tr></thead><tbody>';
      var rowHtml = function (a, i, n) {
        var fix = needsFix(a), sm = a.summary || {}, bp = sm.byPeriod || {};
        var r = '<tr class="row' + (ui.sel[a.id] ? ' picked' : '') + '"' + (arr ? '' : ' data-act="open" data-id="' + esc(a.id) + '" tabindex="0"') + '>' + (arr ? '' : '<td class="ck" data-act="sel" data-id="' + esc(a.id) + '"><input type="checkbox" data-act="sel" data-id="' + esc(a.id) + '" aria-label="Pick ' + esc(a.title) + '"' + (ui.sel[a.id] ? ' checked' : '') + '></td>') + '<td class="ttl">';
        if (arr) r += '<span class="mv"><button type="button" class="b icon sm" data-act="mvA" data-id="' + esc(a.id) + '" data-v="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move ' + esc(a.title) + ' up">▲</button><button type="button" class="b icon sm" data-act="mvA" data-id="' + esc(a.id) + '" data-v="1"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Move ' + esc(a.title) + ' down">▼</button></span>';
        r += PIC.icon(a) + (arr ? '<span class="kind ' + tagOf(a) + '">' + wordOf(a) + '</span>' : '<button type="button" class="kind ' + tagOf(a) + '" data-act="label" data-id="' + esc(a.id) + '" title="Click to change its label or unit" aria-label="' + labelSay(labelOf(a)) + ': change the label or unit of ' + esc(a.title) + '">' + labelSay(labelOf(a)) + '</button>') + esc(a.title || '(no title yet)');
        if (arr) r += '<label class="tounit">Unit <select class="field" data-ch="toUnit" data-id="' + esc(a.id) + '">' + unitNames().map(function (u) { return '<option value="' + esc(u) + '"' + ((a.group || '') === u ? ' selected' : '') + '>' + esc(u || 'No unit') + '</option>'; }).join('') + '</select></label>';
        else r += fix ? '<small class="redw">' + plural(fix, 'question') + ' need' + (fix === 1 ? 's' : '') + ' a fix</small>' : '';
        r += '</td><td><button type="button" class="pill ' + (a.open ? 'open' : 'shut') + '" data-act="toggleOpen" data-id="' + esc(a.id) + '" title="Click to ' + (a.open ? 'close' : 'open') + ' it">' + (a.open ? 'Open' : 'Closed') + '</button></td>';
        r += '<td class="nw">' + dueWord(a) + '</td>';
        pers.forEach(function (p) {
          var b = bp[p];
          if (!liveIn(a, p) || !b || !b.roster) { r += '<td class="pcol"><span class="pc n">-</span></td>'; return; }
          if (ui.metric === 'avg') {
            var av = avgIn(a, p);
            r += av ? '<td class="pcol"><span class="pc ' + (av.part >= 0.75 ? 'g' : av.part >= 0.5 ? 'y' : 'r') + '" title="' + esc(className(p)) + ': average ' + num(av.pts) + ' of ' + a.points + ' points (' + plural(av.n, 'student') + ' started)">' + Math.round(av.part * 100) + '%</span></td>' : '<td class="pcol"><span class="pc n" title="Nobody started yet">-</span></td>';
            return;
          }
          var v = Math.round(Math.min(b.turnedIn, b.roster) / b.roster * 100);
          r += '<td class="pcol"><span class="pc ' + (v >= 75 ? 'g' : v >= 50 ? 'y' : 'r') + '" title="' + Math.min(b.turnedIn, b.roster) + ' of ' + b.roster + ' turned in">' + v + '%</span></td>';
        });
        var tot = 0, inn = 0;   // only the classes it is out in
        Object.keys(bp).forEach(function (p) { if (countsIn(a, p) && liveIn(a, p) && bp[p].roster) { tot += bp[p].roster; inn += Math.min(bp[p].turnedIn, bp[p].roster); } });
        r += '<td class="nw">' + (tot ? '<span class="bar"><i style="width:' + Math.round(inn / tot * 100) + '%"></i></span>' + inn + ' / ' + tot : '<span class="faint">-</span>') + '</td>';
        var all = avgIn(a);
        r += '<td class="nw">' + (all ? '<b>' + num(all.pts) + '</b> / ' + a.points : '<span class="faint">-</span>') + '</td>';
        return r + '<td class="nw">' + classroomWord(a) + '</td></tr>';
      };
      if (srt) {
        var val = sortVal(srt.key);
        shown = shown.map(function (a, i) { return [a, i, val(a)]; }).sort(function (x, y) {
          var u = x[2], v = y[2];
          if (u === v) return x[1] - y[1];
          if (u == null) return 1; if (v == null) return -1;   // blanks last either way
          return (typeof u === 'string' ? u.localeCompare(v, undefined, { numeric: true }) : u - v) * srt.dir;
        }).map(function (x) { return x[0]; });
        shown.forEach(function (a) { h += rowHtml(a, -1, 0); });
      } else {
        var units = arr ? unitNames() : [];
        if (!arr) shown.forEach(function (a) { var u = a.group || ''; if (units.indexOf(u) === -1) units.push(u); });
        units.forEach(function (u, ui0) {
          var rows = shown.filter(function (a) { return (a.group || '') === u; });
          if (arr && !u && !rows.length) return;
          var shut = !arr && ui.fold[u || '~none'];
          h += '<tr class="unit' + (shut ? ' shut' : '') + '"><td colspan="' + span + '">';
          if (!arr) h += '<button type="button" class="fold" data-act="fold" data-u="' + esc(u) + '" aria-expanded="' + !shut + '" aria-label="' + (shut ? 'Show' : 'Hide') + ' the assignments in ' + esc(u || 'No unit') + '">' + (shut ? '▸' : '▾') + '</button>';
          if (arr && u) h += '<span class="mv"><button type="button" class="b icon sm" data-act="mvU" data-v="-1" data-u="' + esc(u) + '"' + (ui0 === 0 ? ' disabled' : '') + ' aria-label="Move the unit ' + esc(u) + ' up">▲</button><button type="button" class="b icon sm" data-act="mvU" data-v="1" data-u="' + esc(u) + '"' + (ui0 === units.length - 1 ? ' disabled' : '') + ' aria-label="Move the unit ' + esc(u) + ' down">▼</button></span>';
          h += esc(u || 'No unit') + '<span>' + plural(rows.length, 'assignment') + '</span>';
          if (arr && u) h += '<button type="button" class="b link sm" data-act="renameUnit" data-u="' + esc(u) + '">Rename</button>';
          h += '</td></tr>';
          if (arr && !rows.length) h += '<tr><td colspan="' + span + '" class="faint emptyunit">No assignments in it yet. Pick "' + esc(u) + '" in an assignment\'s Unit box to move it here.</td></tr>';
          if (!shut) rows.forEach(function (a, i) { h += rowHtml(a, i, rows.length); });
        });
      }
      h += '</tbody></table></div>';
      if (!arr && nSel) h += bulkBar(nSel);
      h += (arr ? '' : '<p class="why">Click an assignment to open it. Click a column heading to sort by it. The Open / Closed button opens or closes it right here, and its label (Assessments or Classwork) changes with a click too.</p>' + delLink());
      return h;
    }

    function delLink() { return '<p class="why"><button class="b link sm" type="button" data-act="delList">🗑 Recently deleted</button> ' + GR.yearLink() + '</p>'; }

    // The bar for the ticked assignments, pinned to the bottom of the screen so nothing moves
    function bulkBar(n) {
      var h = '<div class="bulk" role="region" aria-label="Change the picked assignments"><b>' + plural(n, 'assignment') + ' picked</b>';
      h += '<span class="bgrp"><button class="b sm" type="button" data-act="bulkOpen" data-v="1">Open</button><button class="b sm" type="button" data-act="bulkOpen" data-v="0">Close</button></span>';
      h += '<span class="bgrp">' + GR.bulkHtml() + '<button class="b sm" type="button" data-act="bulkDue">Set</button></span>';
      h += '<span class="bgrp"><span class="why">Unit</span><select class="field" id="bulkUnit" aria-label="Move the picked to this unit">' + unitNames().map(function (u) { return '<option value="' + esc(u) + '">' + esc(u || 'No unit') + '</option>'; }).join('') + '</select><button class="b sm" type="button" data-act="bulkUnit">Move</button></span>';
      h += '<span class="bgrp"><span class="why">Label</span>' + LABELS.map(function (l) { return '<button class="b sm" type="button" data-act="bulkLabel" data-v="' + l[0] + '">' + labelSay(l[0]) + '</button>'; }).join('') + '</span>';
      h += '<span class="bgrp"><button class="b sm danger" type="button" data-act="bulkDelete">Delete</button></span>';
      return h + '<button class="b link sm" type="button" data-act="selNone">Clear</button></div>';
    }
    // One change to every picked assignment, with one Undo for all of them
    /* ================= one assignment ================= */
    function tabCount(a) {
      var d = S.D[a.id], fix = needsFix(a), sm = a.summary || {};
      return {
        questions: lessonOf(a) ? (fix ? '<i class="bad">⚠</i>' : '') : d && d.q ? (fix ? '<i class="bad">⚠ ' + fix + '</i>' : '<i>' + d.q.rows.filter(function (r) { return gfKindOf(d.q, r) !== 'note'; }).length + '</i>') : (fix ? '<i class="bad">⚠ ' + fix + '</i>' : ''),
        settings: '', assign: periodsOf(a).length ? '' : '<i class="bad">!</i>',
        results: sm.roster ? '<i>' + Math.min(sm.turnedIn || 0, sm.roster) + ' / ' + sm.roster + '</i>' : ''
      };
    }
    function headHtml(a) {
      var tc = tabCount(a), d = D(a.id);
      var h = '<div class="ap-crumb"><button type="button" data-act="toList">' + (IN && IN.framed ? '‹ Launchpad' : '‹ All assignments') + '</button> · <button type="button" data-act="label" data-id="' + esc(a.id) + '" title="Click to change its unit or label">' + (a.group ? esc(a.group) + ' ✎' : 'Pick a unit ✎') + '</button></div>';
      h += '<div class="ap-head"><div class="ap-title"><textarea class="h1in auto" rows="1" data-fk="title" data-in="title" aria-label="The assignment\'s name" spellcheck="false">' + esc(a.title) + '</textarea>';
      h += '<button type="button" class="pill ' + (a.open ? 'open' : 'shut') + '" data-act="toggleOpen" data-id="' + esc(a.id) + '" title="Click to ' + (a.open ? 'close' : 'open') + ' it">' + (a.open ? 'Accepting responses' : 'Closed') + '</button>';
      h += '<span class="ap-meta"><button type="button" class="kind ' + tagOf(a) + '" data-act="label" data-id="' + esc(a.id) + '" title="Click to change its label or unit">' + wordOf(a) + ' ✎</button>' + (watchOf(a) ? '<a class="b sm vd-live" href="' + esc(ASG_VT.live(a.id)) + '" target="_blank" rel="noopener" title="Play it for the whole class, on the projector. It opens in a new tab.">▶ Live lesson</a>' : '') + (lessonOf(a) ? ASG_LT.buttons(a.id) : '') + (d.q && !lessonOf(a) ? '<span class="ap-count" title="Its questions add up to ' + plural(qSum(d.q), 'point') + '. The assignment is worth ' + plural(a.points, 'point') + ' (Assign tab).">' + plural(d.q.rows.filter(function (r) { return gfKindOf(d.q, r) !== 'note'; }).length, 'question') + ' · ' + plural(qSum(d.q), 'point') + '</span>' : '<span class="ap-count">' + plural(a.points, 'point') + '</span>') + '</span>';
      h += '<span class="pt-grow"></span><span class="saved" role="status">✓ Saved</span>';
      h += '<a class="b" href="/pass/test/?a=' + encodeURIComponent(a.id) + '" target="_blank" rel="noopener">👁 <span>Preview</span></a>';
      h += '<button class="b" type="button" data-act="copyLink"><span>Copy<span class="long2"> student</span> link</span></button>';
      h += '<span class="menu"><button class="b icon" type="button" data-act="menu" aria-label="More" aria-expanded="' + !!ui.menu + '">⋯</button>' + (ui.menu ? '<div class="menu-items"><button type="button" data-act="label" data-id="' + esc(a.id) + '">Change label or unit</button>' + (IN && IN.framed && IN.carded(a.id) ? '' : '<button type="button" data-act="toLaunchpad" title="Put this assignment on the class website\'s Launchpad (Edit, Live and Results buttons, completion and grades to send)">Add to Launchpad</button>') + '<button type="button" data-act="dup">Make a copy</button><button type="button" data-act="share1" title="A link that opens only this assignment, for one person on your class list">Link for one person</button><button type="button" data-act="toggleOpen" data-id="' + esc(a.id) + '">' + (a.open ? 'Close it' : 'Open it') + '</button>' + (a.sheetUrl ? '<button type="button" data-act="openSheet">Open its Google Sheet</button>' : '') + '<hr><button type="button" class="danger" data-act="del" data-id="' + esc(a.id) + '">Delete</button></div>' : '') + '</span>';
      h += '</div><div class="ap-tabs" role="tablist">';
      [['questions', 'Questions'], ['settings', 'Settings'], ['assign', 'Assign'], ['results', 'Results']].forEach(function (t) {
        h += '<button type="button" role="tab" aria-selected="' + (route.tab === t[0]) + '" class="ap-tab' + (route.tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '">' + t[1] + ' ' + tc[t[0]] + '</button>';
      });
      if (route.tab === 'questions' && useEditor(a) && d.q) h += '<span class="pt-grow"></span>' + '<span class="qe-top" id="asgQeTop">' + (ED ? ED.tools(a) : '') + '</span>';
      return h + '</div></div>';
    }
    function useEditor(a) { return !!window.ASG_EDITOR && kindOf(a) === 'Assessment' && !lessonOf(a); }
    function pageHtml(a) {
      if (route.tab === 'questions' && useEditor(a) && !ED) ED = window.ASG_EDITOR(edCtx());
      var h = headHtml(a) + '<div class="ap-body' + (route.tab === 'questions' && useEditor(a) ? ' qe-body' : '') + '">';
      if (route.tab === 'settings') h += settingsHtml(a);
      else if (route.tab === 'assign') h += assignHtml(a);
      else if (route.tab === 'results') h += resultsHtml(a);
      else h += questionsHtml(a);
      return h + '</div>';
    }

    /* ================= Questions ================= */
    // The Questions tab of the Sheet, as rows: { row, id, was (the ID the Sheet has), kind, cells: {heading: text},
    // problems, dirty: {heading: text not saved yet} }
    function qFrom(r) {
      var head = (r.head || []).map(String);
      return { head: head, types: r.types || [], problems: r.problems || [], rows: (r.rows || []).map(function (x) {
        var cells = {};
        if (Array.isArray(x.cells)) head.forEach(function (h, i) { if (h) cells[h] = x.cells[i] == null ? '' : String(x.cells[i]); });
        else cells = x.cells || {};
        return { row: x.row, id: x.id, was: x.id, kind: x.kind || '', cells: cells, problems: x.problems || [], orderIds: x.orderIds, auto: x.auto, dirty: {} };
      }) };
    }
    // The heading this Sheet uses for a column, or the one the page adds
    var LONG_HEADS = /^(section|points|minimum sentences|allow short answer|idea \d+ (hint|key words)|misconception \d+ (hint|key words)|example answer|example wrong answer|explanation)$/;
    var CANON = { 'allow short answer': 'Allow short answer (x = skip the minimum length)' };
    function hd(Q, name) {
      var n = lc(name), i;
      for (i = 0; i < Q.head.length; i++) if (lc(Q.head[i]) === n) return Q.head[i];
      if (LONG_HEADS.test(n)) for (i = 0; i < Q.head.length; i++) { var x = lc(Q.head[i]); if (x.indexOf(n) === 0 && /^[\s(:]/.test(x.slice(n.length))) return Q.head[i]; }
      return CANON[n] || name;
    }
    function cell(Q, r, name) { var v = r.cells[hd(Q, name)]; return v == null ? '' : String(v); }
    function qtypeOf(Q, r) {
      var t = lc(cell(Q, r, 'Answer type')).trim();
      if (newKindOf(t)) return 'other';
      if (!t || /^(typed|text|long|paragraph|explain)$/.test(t)) return 'written';
      if (/^(true\s*\/?\s*false|truefalse|tf|t\/f)$/.test(t) || r.kind === 'truefalse') return 'tf';
      if (/^(multiple\s*choice|choice|mc|select\s*all|multi(ple)?\s*select|checkbox(es)?)$/.test(t) || r.kind === 'choice') return 'choice';
      if (/^(short|short\s*answer|one\s*word|number)$/.test(t) || r.kind === 'short') return 'short';
      if (/^(grid|match table|matching table|table match|matrix)$/.test(t) || r.kind === 'grid') return 'grid';
      if (/^(dropdown|drop\s*down|drop-down|select)$/.test(t) || r.kind === 'dropdown') return 'drop';
      return 'other';
    }
    function typeCell(Q, r) {
      var t = lc(cell(Q, r, 'Answer type')).trim(), w = qtypeOf(Q, r);
      if (w === 'written') return 'typed';
      if (w === 'choice') return isSelect(Q, r) ? 'multiple select' : 'multiple choice';
      if (w === 'tf') return 'true/false';
      if (w === 'short') return 'short';
      if (w === 'grid') return 'grid';
      if (w === 'drop') return 'dropdown';
      var nk = newKindOf(t), nc = nk && Object.keys(NEW_KINDS).filter(function (x) { return NEW_KINDS[x] === nk; })[0];
      if (nc) return nc;
      var hit = QTYPES.filter(function (x) { return x[0] === t || (r.kind && x[0].indexOf(r.kind) === 0); })[0];
      return hit ? hit[0] : t;
    }
    // Multiple select: check boxes, students pick every right answer
    function isSelect(Q, r) { return /select|checkbox/.test(lc(cell(Q, r, 'Answer type'))) || rightSet(Q, r).length > 1; }   // an older row with two right choices is one too
    function qNum(Q, r) { return Q.rows.indexOf(r) + 1; }
    function curRow(a) {
      var Q = D(a.id).q;
      if (!Q || route.q === 'dir') return null;
      return Q.rows.filter(function (r) { return r.id && r.id === route.q; })[0] || (route.q ? null : Q.rows[0]) || null;
    }
    function points(Q, r) { var p = cell(Q, r, 'Points').trim(); return p === '' ? 1 : Number(p) || 0; }
    function graded(Q, r) { var w = qtypeOf(Q, r); if (window.QE_TABLE && QE_TABLE.only(cell(Q, r, 'Answer type'), cell(Q, r, QE_TABLE.CFG))) return false; return w !== 'other' || !/^(note|pause|info|message)$/.test(lc(cell(Q, r, 'Answer type')).trim()); }
    function qSum(Q) { return Q.rows.filter(function (r) { return graded(Q, r); }).reduce(function (n, r) { return n + points(Q, r); }, 0); }
    function chips(text) { return String(text || '').split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(String); }
    function advancedKeys(text) { return /\+|@|^\s*NOT\s/i.test(String(text || '')); }
    // Idea hint cells may start with a short name in brackets: "[names friction] What force acts ...?"
    function splitHint(v) { var m = /^\s*\[([^\]]{1,40})\]\s*([\s\S]*)$/.exec(v || ''); return m ? { name: m[1], hint: m[2] } : { name: '', hint: v || '' }; }
    function joinHint(name, hint) { name = String(name || '').replace(/[\[\]]/g, '').trim().slice(0, 40); return (name ? '[' + name + '] ' : '') + String(hint || ''); }
    // How many Idea (or Misconception) columns to show: those with words, at least 1 (or 0 for mistakes)
    function ideaCount(Q, r, word, least) {
      var n = 0, most = Math.max(20, cell(Q, r, 'Boxes on picture').split('\n').length);   // (a picture with many boxes has an answer for each)
      for (var i = 1; i <= most; i++) if (cell(Q, r, word + ' ' + i + ' hint').trim() || cell(Q, r, word + ' ' + i + ' key words').trim()) n = i;
      var extra = (r.addIdeas && r.addIdeas[word]) || 0;
      return Math.max(n + extra, least);
    }
    function choiceCount(Q, r) {
      var n = 0;
      for (var i = 1; i <= 30; i++) if (cell(Q, r, 'Choice ' + i).trim()) n = i;   // a word bank can be long
      return Math.max(n + ((r.addIdeas && r.addIdeas.Choice) || 0), 2);
    }
    // One answer of a Right choice cell as a choice (0-based), -1 when no choice has that number, null when it isn't a number.
    // Two digits (10 choices or more): a choice that says exactly that wins, else it is the number; #10 is always Choice 10.
    // number: true for the kinds where a number is always the choice number (scKdRight, SelfCheckKinds.gs).
    function numIn2(p, words, number) {
      var m = /^(#?)(\d{1,2})$/.exec(p), n; if (!m) return null;
      n = words[+m[2] - 1] !== undefined ? +m[2] - 1 : -1;
      if (p.length === 1 || number) return n;
      var said = words.map(function (w) { return lc(w).trim(); }).indexOf(p);
      return said === -1 ? n : said;
    }
    // The other way: Choice k as the cell says it
    function numOut(k, words) { return k > 9 && words.some(function (w) { return String(w == null ? '' : w).trim() === String(k); }) ? '#' + k : String(k); }
    // The right choices, read the way the grader does (scTrRight, SelfCheckTries.gs): a whole cell of choice numbers or letters
    // (2, or 1, 3, or B, or 1 and 3), otherwise the words of a choice. "2 m/s" and "A push" are words.
    function rightSet(Q, r) {
      var v = cell(Q, r, 'Right choice').trim(), n = choiceCount(Q, r), out = [], empty = [], words = [], one = function (t) { return lc(t).trim().replace(/\s+/g, ' '); };
      if (!v) return out;
      for (var j = 0; j < n; j++) { var c = choiceParts(cell(Q, r, 'Choice ' + (j + 1))); words.push(c.pic && !c.t.trim() ? ' ' : c.pic ? '\n' : one(c.t)); }
      var said = function () { return words.map(function (w, k) { return w === one(v) ? k : -1; }).filter(function (k) { return k >= 0; }); };
      if (/\d{2}|#/.test(v) && said().length) return said();   // "10" with a choice that says 10: that choice
      if (/^(#?[1-9]\d?|[a-f])(\s*([,;&+]|\band\b)\s*(#?[1-9]\d?|[a-f]))*$/i.test(v)) {
        var lost = false;
        v.toUpperCase().split(/[\s,;&+]+|\bAND\b/).filter(String).forEach(function (p) {
          var i = /^[A-F]$/.test(p) ? p.charCodeAt(0) - 65 : numIn2(p, words), to = words[i] ? out : empty;
          if (i === -1 && p.length > 1) lost = true;
          if (i >= 0 && i < n && to.indexOf(i) === -1) to.push(i);
        });
        if (out.length && !lost) return out.sort(function (a, b) { return a - b; });
      }
      return said().length ? said() : empty;   // empty: picked here before its words are typed
    }

    /* ---------- formatted text and pictures ---------- */
    // The question box keeps a few plain tags in the cell (<b>, <i>, <u>, <sup>, <sub>, lists); the student pages
    // draw them with self-check-rich.js, which also draws them here.
    function plainQ(t) { return window.SCK_RICH ? SCK_RICH.plain(t) : String(t == null ? '' : t); }
    function richHtml(t) {
      var d = document.createElement('div');
      if (window.SCK_RICH) SCK_RICH.into(d, t); else d.textContent = t;
      return d.innerHTML;
    }
    // The box's words and formatting, back as the cell's text.
    function richOut(node) {
      var out = '';
      Array.prototype.forEach.call(node.childNodes, function (c) {
        if (c.nodeType === 3) { out += c.nodeValue.replace(/\u00a0/g, ' '); return; }
        if (c.nodeType !== 1) return;
        var tag = c.nodeName.toLowerCase(), inner = richOut(c), st = c.style || {};
        if (tag === 'br') { if (!spareLine(c)) out += '\n'; return; }
        if (tag === 'img') { var isrc = c.getAttribute('data-src') || c.getAttribute('src') || ''; if (/^(https:\/\/|\/assets\/)[^\s"'<>\\]+$/.test(isrc)) out += (out && !/\n$/.test(out) ? '\n' : '') + '<img ' + isrc + '>\n'; return; }
        // a centered line or one on the right: <center> / <right> (2026-12-19)
        var al = (tag === 'div' || tag === 'p') ? (st.textAlign || c.getAttribute('align') || '') : '';
        if ((al === 'center' || al === 'right') && inner.trim()) { if (out && !/\n$/.test(out)) out += '\n'; out += '<' + al + '>' + inner.replace(/\n+$/, '') + '</' + al + '>\n'; return; }
        if (tag === 'div' || tag === 'p') { if (out && !/\n$/.test(out)) out += '\n'; out += inner; if (!/\n$/.test(out)) out += '\n'; return; }
        // a table: a row per line, cells in it
        if (tag === 'table') { if (out && !/\n$/.test(out)) out += '\n'; out += '<table>\n' + inner + '</table>\n'; return; }
        if (tag === 'tbody' || tag === 'thead' || tag === 'tfoot') { out += inner; return; }
        if (tag === 'tr') { out += '<tr>' + inner + '</tr>\n'; return; }
        if (tag === 'td' || tag === 'th') { out += '<' + tag + '>' + inner.replace(/\n+$/, '').replace(/\n/g, '<br>') + '</' + tag + '>'; return; }
        // a link: https only
        if (tag === 'a') { var href = c.getAttribute('data-href') || c.getAttribute('href') || ''; out += /^https:\/\/[^\s"'<>\\]+$/.test(href) && inner.trim() ? '<a ' + href + '>' + inner + '</a>' : inner; return; }
        // highlighted words: <mark #hex>
        var bgv = c.getAttribute('data-mark') || st.backgroundColor || '';
        var bg = (tag === 'span' || tag === 'font' || tag === 'mark') && !/rgba\([^)]*,\s*0(\.0+)?\s*\)/.test(bgv) ? hexColor(bgv) : '';
        if (tag === 'mark' && !bg) bg = '#fff59d';
        if (bg && bg !== '#ffffff' && inner.trim()) {
          var w2 = inner, col2 = tag === 'mark' ? '' : hexColor(c.getAttribute('data-color') || c.getAttribute('color') || st.color || '');
          if (col2) w2 = '<color ' + col2 + '>' + w2 + '</color>';
          out += '<mark ' + bg + '>' + w2 + '</mark>'; return;
        }
        if (tag === 'ul' || tag === 'ol') { if (out && !/\n$/.test(out)) out += '\n'; out += '<' + tag + '>\n' + inner + '</' + tag + '>\n'; return; }
        if (tag === 'li') { out += '<li>' + inner.replace(/\n+$/, '') + '</li>\n'; return; }
        // colors and sizes: <color #hex> and <size big|small|huge>
        if ((tag === 'font' || tag === 'span') && inner.trim()) {
          var col = hexColor(c.getAttribute('data-color') || c.getAttribute('color') || st.color || ''), sz = '';
          if (tag === 'font' && c.getAttribute('size')) { var fz = Number(c.getAttribute('size')); sz = fz <= 2 ? 'small' : fz >= 6 ? 'huge' : fz >= 4 ? 'big' : ''; }
          var cls = c.className || ''; if (/sck-big/.test(cls)) sz = 'big'; else if (/sck-small/.test(cls)) sz = 'small'; else if (/sck-huge/.test(cls)) sz = 'huge';
          if (col || sz) {
            var wrapped = inner;
            if (tag === 'span') { var t0 = /bold|[6-9]00/.test(st.fontWeight) ? 'b' : st.fontStyle === 'italic' ? 'i' : ''; if (t0) wrapped = '<' + t0 + '>' + wrapped + '</' + t0 + '>'; }
            if (col) wrapped = '<color ' + col + '>' + wrapped + '</color>';
            if (sz) wrapped = '<size ' + sz + '>' + wrapped + '</size>';
            out += wrapped; return;
          }
        }
        var map = { b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', s: 's', strike: 's', del: 's', sup: 'sup', sub: 'sub' }, t = map[tag];
        if (!t && tag === 'span') t = /bold|[6-9]00/.test(st.fontWeight) ? 'b' : st.fontStyle === 'italic' ? 'i' : /underline/.test(st.textDecoration || st.textDecorationLine || '') ? 'u' : /line-through/.test(st.textDecoration || st.textDecorationLine || '') ? 's' : '';
        out += t && inner.trim() ? '<' + t + '>' + inner + '</' + t + '>' : inner;
      });
      return out;
    }
    // The empty line kept under a picture just put in, to type on (question-editor.js): not saved while nothing is on it
    function spareLine(br) {
      var p = br.hasAttribute('data-spare') ? br.previousSibling : null;
      while (p && p.nodeType === 3 && !p.nodeValue) p = p.previousSibling;
      return !!p && p.nodeName === 'IMG';
    }
    function hexColor(v) {
      v = String(v || '').trim().toLowerCase();
      if (/^#[0-9a-f]{6}$/.test(v)) return v;
      if (/^#[0-9a-f]{3}$/.test(v)) return '#' + v.slice(1).split('').map(function (x) { return x + x; }).join('');
      var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(v);
      if (m) return '#' + [m[1], m[2], m[3]].map(function (x) { return ('0' + Number(x).toString(16)).slice(-2); }).join('');
      return '';
    }
    function richValue(node) { return richOut(node).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\s+$/g, ''); }
    // The full toolbar (2026-12-19, the Google Forms style editor): '|' = a thin line between groups
    var RT = [['bold', '<b>B</b>', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline'], ['strikeThrough', '<s>S</s>', 'Cross out'], '|',
      ['superscript', 'x<sup>2</sup>', 'Raised, like x squared'], ['subscript', 'H<sub>2</sub>O', 'Lowered, like H2O'], '|',
      ['insertUnorderedList', '• List', 'Bulleted list'], ['insertOrderedList', '1. List', 'Numbered list'], '|',
      ['justifyLeft', '<svg viewBox="0 0 22 20" width="18" height="16" aria-hidden="true"><rect x="3" y="3" width="16" height="2" rx="1" fill="currentColor"/><rect x="3" y="7" width="11" height="2" rx="1" fill="currentColor"/><rect x="3" y="11" width="16" height="2" rx="1" fill="currentColor"/><rect x="3" y="15" width="9" height="2" rx="1" fill="currentColor"/></svg>', 'Line up on the left'], ['justifyCenter', '<svg viewBox="0 0 22 20" width="18" height="16" aria-hidden="true"><rect x="2" y="3" width="18" height="2" rx="1" fill="currentColor"/><rect x="5" y="7" width="12" height="2" rx="1" fill="currentColor"/><rect x="2" y="11" width="18" height="2" rx="1" fill="currentColor"/><rect x="6" y="15" width="10" height="2" rx="1" fill="currentColor"/></svg>', 'Center'], ['justifyRight', '<svg viewBox="0 0 22 20" width="18" height="16" aria-hidden="true"><rect x="3" y="3" width="18" height="2" rx="1" fill="currentColor"/><rect x="10" y="7" width="11" height="2" rx="1" fill="currentColor"/><rect x="3" y="11" width="18" height="2" rx="1" fill="currentColor"/><rect x="12" y="15" width="9" height="2" rx="1" fill="currentColor"/></svg>', 'Line up on the right']];
    var RT_MARKS = [['#fff59d', 'Yellow'], ['#c8f7c5', 'Green'], ['#cfe8ff', 'Blue'], ['#ffd6e7', 'Pink'], ['#ffe0b2', 'Orange']];
    // Science symbols (Ω): typed where the cursor is
    var RT_SYMS = ['°', '±', '×', '÷', '≈', '≠', '≤', '≥', '→', '←', '⇌', '↑', '↓', 'Δ', 'Ω', 'μ', 'λ', 'π', 'θ', 'α', 'β', 'γ', 'ρ', 'σ', '²', '³', '⁻', '⁺', '√', '∞', '½', '¼', '¾', '·'];
    var RT_TABLES = [[2, 2], [2, 3], [3, 2], [3, 3], [4, 2], [4, 3], [5, 2], [5, 3]];
    var RT_COLORS = [['#1f2937', 'Black'], ['#c0392b', 'Red'], ['#d35400', 'Orange'], ['#b7950b', 'Gold'], ['#1e8449', 'Green'], ['#1f5fbf', 'Blue'], ['#7351c2', 'Purple'], ['#7f8c8d', 'Gray']];
    var RT_SIZES = [['2', 'Small'], ['3', 'Normal'], ['5', 'Large'], ['7', 'Huge']];
    // inline: the picture goes into the words where the cursor is (directions); otherwise under the question
    function rtBar(inline) {
      var pop = function (name, label, title, body) { return '<span class="rtpop-wrap"><button type="button" class="rt" data-act="rtpop" data-v="' + name + '" title="' + esc(title) + '" aria-label="' + esc(title) + '" aria-expanded="' + (ui.rtPop === name) + '">' + label + '</button>' + (ui.rtPop === name ? body : '') + '</span>'; };
      var h = '<div class="rtbar" role="toolbar" aria-label="Formatting">' + RT.map(function (b) { return b === '|' ? '<span class="rtsep"></span>' : '<button type="button" class="rt" data-act="rt" data-v="' + b[0] + '" title="' + esc(b[2]) + '" aria-label="' + esc(b[2]) + '">' + b[1] + '</button>'; }).join('');
      h += '<span class="rtsep"></span>' + pop('mark', '<span class="rtmk">ab</span>▾', 'Highlight the selected words', '<span class="rtpop">' + RT_MARKS.map(function (c) { return '<button type="button" class="rtsw" data-act="rthl" data-v="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + ' highlight" style="background:' + c[0] + '"></button>'; }).join('') + '<button type="button" class="szb" data-act="rthl" data-v="none">None</button></span>');
      h += pop('link', '🔗', 'Make the selected words a link', '<span class="rtpop rtlinkp"><input type="url" id="asgLinkUrl" class="field" placeholder="https://..." aria-label="Link address"><button type="button" class="b sm main" data-act="rtlinkgo">Add link</button><button type="button" class="b sm link" data-act="rtunlink">Remove link</button></span>');
      h += pop('table', '<svg viewBox="0 0 20 16" width="18" height="15" aria-hidden="true"><rect x="1" y="1" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M1 6h18M1 10.5h18M7.5 1v14M13 1v14" stroke="currentColor" stroke-width="1.3"/></svg>', 'Put in a table', '<span class="rtpop col rttblp"><span class="rtpt">Rows × columns</span><span class="rttbls">' + RT_TABLES.map(function (t) { return '<button type="button" class="szb" data-act="rttable" data-v="' + t[0] + ',' + t[1] + '">' + t[0] + ' × ' + t[1] + '</button>'; }).join('') + '</span></span>');
      h += pop('sym', 'Ω', 'Science symbols', '<span class="rtpop rtsyms">' + RT_SYMS.map(function (x) { return '<button type="button" class="szb" data-act="rtsym" data-v="' + esc(x) + '" aria-label="Type ' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</span>');
      h += '<button type="button" class="rt" data-act="rt" data-v="removeFormat" title="Take the formatting off the selected words" aria-label="Clear formatting">T<sub>x</sub></button>';
      h += '<span class="rtsep"></span><span class="rtpop-wrap"><button type="button" class="rt" data-act="rtpop" data-v="color" title="Color of the selected words" aria-label="Text color"><span class="rtA">A</span>▾</button>' +
        (ui.rtPop === 'color' ? '<span class="rtpop">' + RT_COLORS.map(function (c) { return '<button type="button" class="rtsw" data-act="rtcolor" data-v="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '" style="background:' + c[0] + '"></button>'; }).join('') + '</span>' : '') + '</span>';
      h += '<span class="rtpop-wrap"><button type="button" class="rt" data-act="rtpop" data-v="size" title="Size of the selected words" aria-label="Text size">Size ▾</button>' +
        (ui.rtPop === 'size' ? '<span class="rtpop col">' + RT_SIZES.map(function (z) { return '<button type="button" class="szb sz' + z[0] + '" data-act="rtsize" data-v="' + z[0] + '">' + z[1] + '</button>'; }).join('') + '</span>' : '') + '</span>';
      h += '<span class="rtsep"></span>' + (inline ? '<button type="button" class="rt" data-act="rtpic" title="Put a picture where the cursor is">🖼 Picture</button>' : '<button type="button" class="rt" data-act="picpick" data-v="Picture (Drive or https link)" title="Add a picture under the question">🖼 Picture</button>');
      return h + '</div>';
    }
    // A picture link alone in a cell (Drive or https), as Class Pass reads a picture choice.
    // A choice's words and picture: one cell, the words then the picture's link on its own last line.
    function choiceParts(v) {
      v = String(v == null ? '' : v); var lines = v.split('\n'), last = (lines[lines.length - 1] || '').trim();
      if (isPicLink(last)) { lines.pop(); return { t: lines.join('\n').replace(/\s+$/, ''), pic: last }; }
      return { t: v, pic: '' };
    }
    function choiceJoin(t, pic) { t = String(t || '').replace(/\s+$/, ''); return pic ? (t ? t + '\n' : '') + pic : t; }
    // (/assets/__drive/: a picture uploaded in the practice copy, dev/local-backend.mjs)
    function isPicLink(v) { return /^(https:\/\/|\/assets\/__drive\/)\S+$/.test(String(v || '').trim()) && !/["'<>\\]/.test(v); }
    function picSrc(v, w) {
      v = String(v || '').trim();
      var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(v);
      return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w' + (w || 600) : v;
    }
    function picSlot(Q, r) {
      var v = cell(Q, r, 'Picture (Drive or https link)').trim();
      if (!v) return '';
      var cap = cell(Q, r, 'Picture caption');
      return '<div class="qpic"><img src="' + esc(/^\//.test(v) ? v : picSrc(v, 600)) + '" alt="Picture for this question"><div class="qpicside"><input class="field" type="text" value="' + esc(cap) + '" placeholder="Caption under it (optional)" data-qset="Picture caption" data-fk="qpcap" aria-label="Picture caption">' +
        '<span class="inl"><button class="b sm" type="button" data-act="picpick" data-v="Picture (Drive or https link)">Change picture</button><button class="b link sm danger" type="button" data-act="picdel">Remove picture</button></span></div></div>';
    }
    // Pick a picture, make it smaller here (longest side 1600 px), send it to Class Pass, put its link in the cell.
    function pickPicture(id, r, col, file) {
      var go = function (f) {
        uploadPic(id, f, function (x) {
          var now = rowOf(id, r.id) || r, before = cell(D(id).q, now, col), isCh = /^Choice \d+$/.test(col);
          setQ(id, now, col, isCh ? choiceJoin(choiceParts(before).t, x.url) : x.url, 0);
          render();
          toast(x.note || (col === 'Picture (Drive or https link)' ? 'Picture added.' : isCh ? 'Picture added to ' + col.toLowerCase() + '.' : col + ' is a picture now.'), function () { setQ(id, now, col, before, 0); render(); }, !!x.note);
        });
      };
      if (file) { go(file); return; }
      pickFile(go);
    }
    function pickFile(go) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/gif,image/webp';
      inp.addEventListener('change', function () { if (inp.files && inp.files[0]) go(inp.files[0]); });
      pickFile.box = inp;   // kept, so the browser can't throw it away while the file box is open
      inp.click();
    }
    // Makes the picture smaller and puts it in Drive; then({ url, note }) once it is there
    function uploadPic(id, f, then) {
      if (!f) return;
      if (!/^image\//.test(f.type)) { toast('That file isn\'t a picture. Use a JPG or PNG.', null, true); return; }
      var wait = toast('Adding the picture...');
      shrinkPic(f).then(function (p) {
        saving(1);
        return askNow('checkPictureUpload', { id: id, mime: p.mime, data: p.data, name: f.name || 'picture' }).then(function (x) {
          saving(-1); if (wait) wait.remove();
          if (!x || !x.ok) { toast('Picture not added: ' + problem(x), null, true); return; }
          then(x);
        }, function () { saving(-1); if (wait) wait.remove(); toast('Picture not added: ' + problem(null), null, true); });
      }, function () { if (wait) wait.remove(); toast('That picture could not be opened. Try a JPG or PNG.', null, true); });
    }
    function shrinkPic(f) {
      // A GIF (or a small WebP) goes up as it is, so a moving picture keeps moving: drawing it on a canvas
      // keeps only its first frame.
      if ((f.type === 'image/gif' || (f.type === 'image/webp' && f.size < 1500000)) && f.size < 5500000) {
        return new Promise(function (ok, no) {
          var rd = new FileReader();
          rd.onerror = function () { no(); };
          rd.onload = function () { ok({ mime: f.type, data: String(rd.result).replace(/^data:[^,]*,/, '') }); };
          rd.readAsDataURL(f);
        });
      }
      return new Promise(function (ok, no) {
        var url = URL.createObjectURL(f), im = new Image();
        im.onerror = function () { URL.revokeObjectURL(url); no(); };
        im.onload = function () {
          URL.revokeObjectURL(url);
          var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          var g = c.getContext('2d'), png = f.type === 'image/png' && f.size < 1500000;
          if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }   // a see-through picture on white, as JPEG
          g.drawImage(im, 0, 0, c.width, c.height);
          var mime = png ? 'image/png' : 'image/jpeg', data = c.toDataURL(mime, 0.85);
          ok({ mime: mime, data: data.replace(/^data:[^,]*,/, '') });
        };
        im.src = url;
      });
    }

    // The live test preview: one frame kept outside the page's redraws (a frame that is moved or redrawn loads again),
    // laid over the empty box under the question, and loaded again only when a change has saved.
    var PV = { box: null, frame: null, key: '', n: 0, h: 460 };
    function pvPlace() {
      var spot = main.querySelector('#asgLivePv');
      if (!spot) { if (PV.box) PV.box.style.display = 'none'; return; }
      if (!PV.box) {
        PV.box = document.createElement('div'); PV.box.className = 'asg-livepv';
        PV.frame = document.createElement('iframe'); PV.frame.title = 'What students see: this question in the assignment';
        PV.box.appendChild(PV.frame); document.body.appendChild(PV.box);
      }
      var src = '/pass/test/?a=' + encodeURIComponent(spot.dataset.a) + '&embed=1&q=' + encodeURIComponent(spot.dataset.q) + '&n=' + PV.n;
      if (PV.key !== src) { PV.key = src; PV.frame.src = src; }
      var fixed = !!spot.closest('.pvmodal'), ph = fixed ? Math.min(PV.h, window.innerHeight - 150) : PV.h;
      spot.style.height = ph + 'px'; PV.frame.style.height = ph + 'px';
      var rc = spot.getBoundingClientRect();
      PV.box.style.display = 'block'; PV.box.style.position = fixed ? 'fixed' : 'absolute'; PV.box.style.zIndex = fixed ? '10001' : '';
      PV.box.style.left = (rc.left + (fixed ? 0 : window.scrollX)) + 'px'; PV.box.style.top = (rc.top + (fixed ? 0 : window.scrollY)) + 'px'; PV.box.style.width = rc.width + 'px';
    }
    function pvBump() { PV.n++; pvPlace(); }
    // The test's Live class view on the Results tab: each student's progress, time left and Add time; how the class did on each question; written answers
    // to read and score. The same kind of frame kept outside the redraws, laid over #asgLiveClass.
    var LV = { box: null, frame: null, key: '', h: 520 };
    function lvPlace() {
      var spot = main.querySelector('#asgLiveClass');
      if (!spot) { if (LV.box) { LV.box.style.display = 'none'; LV.key = ''; LV.frame.src = 'about:blank'; } return; }
      if (!LV.box) {
        LV.box = document.createElement('div'); LV.box.className = 'asg-liveclass';
        LV.frame = document.createElement('iframe'); LV.frame.title = 'Live class view';
        LV.box.appendChild(LV.frame); document.body.appendChild(LV.box);
      }
      var src = '/pass/test/?a=' + encodeURIComponent(spot.dataset.a) + '&embed=1&live=1';
      if (LV.key !== src) { LV.key = src; LV.frame.src = src; }
      spot.style.height = LV.h + 'px'; LV.frame.style.height = LV.h + 'px';
      var rc = spot.getBoundingClientRect();
      LV.box.style.display = 'block';
      LV.box.style.left = (rc.left + window.scrollX) + 'px'; LV.box.style.top = (rc.top + window.scrollY) + 'px'; LV.box.style.width = rc.width + 'px';
    }
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || !e.data.sckEmbedH) return;
      var h = Math.max(120, Math.min(4000, Number(e.data.sckEmbedH) || 0));
      if (PV.frame && e.source === PV.frame.contentWindow) { h = Math.min(h, 1600); if (Math.abs(h - PV.h) > 4) { PV.h = h; pvPlace(); } }
      else if (LV.frame && e.source === LV.frame.contentWindow) { if (Math.abs(h - LV.h) > 4) { LV.h = h; lvPlace(); } }
    });
    window.addEventListener('resize', function () { pvPlace(); lvPlace(); if (VC) VC.place(); });
    if (window.ResizeObserver) new ResizeObserver(function () { pvPlace(); lvPlace(); if (VC) VC.place(); }).observe(main);
    // Sections. A section is the
    // Section cell of each question under its heading; the shuffle already mixes only within a run of one section.
    function secLine(name, i) {
      if (ui.secEdit === i) return '<div class="qsec edit"><input id="asgSecName" type="text" value="' + esc(name) + '" data-i="' + i + '" aria-label="Section heading" maxlength="120"><button type="button" class="b sm main" data-act="secsave" data-i="' + i + '">Save</button></div>';
      return '<div class="qsec"><button type="button" class="sname" data-act="secren" data-i="' + i + '" title="Rename the section">' + esc(name) + '</button><button type="button" class="sx" data-act="secdel" data-i="' + i + '" aria-label="Remove the section heading" title="Remove the heading (its questions stay)">×</button></div>';
    }
    // The questions in the run of one section that starts at row index i
    // A question with a blank Section is in the section above it (as students see it, and as the shuffle mixes it)
    function secOf(Q, i) { for (var k = i; k >= 0; k--) { var s = cell(Q, Q.rows[k], 'Section').trim(); if (s) return s; } return ''; }
    function secRun(Q, i) {
      var name = secOf(Q, i), out = [];
      for (var k = i; k < Q.rows.length && secOf(Q, k) === name; k++) out.push(Q.rows[k]);
      return out;
    }
    function secNames(Q) { var n = {}; Q.rows.forEach(function (x) { var s = cell(Q, x, 'Section').trim(); if (s) n[s] = 1; }); return n; }
    function secAdd(id) {
      var a = find(id), Q = D(id).q; if (!a || !Q) return;
      var names = secNames(Q), k = Object.keys(names).length + 1;
      while (names['Section ' + k]) k++;
      var name = 'Section ' + k;
      var r = curRow(a), idx = r && route.q !== 'dir' ? Q.rows.indexOf(r) : Q.rows.length - 1;
      var cur = idx >= 0 ? secOf(Q, idx) : '', after = [];
      for (var j = idx + 1; j < Q.rows.length && secOf(Q, j) === cur; j++) after.push(Q.rows[j]);
      if (!after.length) { ui.pendingSec = { id: id, name: name }; ui.secEdit = -1; render(); focusSec(); return; }
      after.forEach(function (x) { setQ(id, x, 'Section', name, 300); });
      ui.secEdit = idx + 1; render(); focusSec();
    }
    function focusSec() { var f = document.getElementById('asgSecName'); if (f) { f.focus(); f.select(); } }
    function secSave(id, i, name) {
      var Q = D(id).q; name = String(name || '').trim();
      ui.secEdit = null;
      if (i === -1) { if (ui.pendingSec) ui.pendingSec.name = name || ui.pendingSec.name; render(); return; }
      if (!Q || !Q.rows[i] || !name) { render(); return; }
      var run = secRun(Q, i);
      if (name !== secOf(Q, i)) run.forEach(function (x) { setQ(id, x, 'Section', name, 300); });
      render();
    }
    function secDel(id, i) {
      if (i === -1) { ui.pendingSec = null; render(); return; }
      var Q = D(id).q; if (!Q || !Q.rows[i]) return;
      var run = secRun(Q, i), was = run.map(function (x) { return cell(Q, x, 'Section'); }), name = secOf(Q, i), to = i > 0 ? secOf(Q, i - 1) : '';
      run.forEach(function (x) { setQ(id, x, 'Section', to, 300); });
      render();
      toast('Section "' + name + '" removed. Its questions stay' + (to ? ' (now in "' + to + '")' : '') + '.', function () { run.forEach(function (x, k) { setQ(id, x, 'Section', was[k], 0); }); render(); });
    }
    /* ================= Questions, Google Forms style (2026-12-19) =================
       Mr. LaMarr: "less like edulastic and more like google forms (only for question creation)". One column of cards.
       A closed card looks the way students get the question; clicking it opens it for editing; a small side bar follows
       the open card (add a question, import, a title, a picture, a new part); the kind of question is picked from small
       pictures; the right answer, points and feedback are set on the card's other side (Answer key); what still needs
       fixing shows in red on the card itself. Saving is the kit's own (setQ, addQ, moveQ: checkQuestionSave and
       checkQuestionMove), so only the drawing and the clicks changed. */
    var GF_KINDS = [
      ['Pick an answer', [['multiple choice', 'Multiple choice', 'choice'], ['multiple select', 'Select all', 'select'], ['true/false', 'True or false', 'tf'],
        ['dropdown', 'Dropdown', 'drop'], ['grid', 'Match table', 'grid'], ['label', 'Label a picture', 'label']]],
      ['Type an answer', [['short', 'Short answer', 'short'], ['typed', 'Written answer', 'written'], ['draw', 'Draw', 'draw']]]
    ];
    var GF_NAME = { choice: 'Multiple choice', select: 'Select all', tf: 'True or false', drop: 'Dropdown', grid: 'Match table', label: 'Label a picture', short: 'Short answer', written: 'Written answer', draw: 'Draw', note: 'Title and text',
      match: 'Matching', sort: 'Sort into groups', order: 'Put in order', dragwords: 'Drag words into a sentence', labeldrag: 'Label a picture', mixed: 'Mixed answers',
      stars: 'Star game', upload: 'Photo or screenshot', exact: 'Exact answer', elements: 'List the elements', elementword: 'Element word', areas: 'Click the picture' };
    // The small pictures in the kind picker: what a student sees, drawn in a few lines
    var GF_PICS = (function () {
      var s = function (body) { return '<svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true">' + body + '</svg>'; };
      var ln = function (x, y, w) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="3" rx="1.5" fill="currentColor" opacity=".35"/>'; };
      var ring = function (x, y, on) { return '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' + (on ? '<circle cx="' + x + '" cy="' + y + '" r="1.8" fill="var(--navy)"/>' : ''); };
      var box = function (x, y, on) { return '<rect x="' + (x - 3.6) + '" y="' + (y - 3.6) + '" width="7.2" height="7.2" rx="1.4" fill="' + (on ? 'var(--navy)' : 'none') + '" stroke="' + (on ? 'var(--navy)' : 'currentColor') + '" stroke-width="1.6"/>' + (on ? '<path d="M' + (x - 2) + ' ' + y + 'l1.5 1.6 2.6-3" stroke="#fff" stroke-width="1.4" fill="none"/>' : ''); };
      return {
        choice: s(ring(7, 6, 0) + ln(14, 4.5, 24) + ring(7, 15, 1) + ln(14, 13.5, 18) + ring(7, 24, 0) + ln(14, 22.5, 22)),
        select: s(box(7, 6, 1) + ln(14, 4.5, 24) + box(7, 15, 0) + ln(14, 13.5, 18) + box(7, 24, 1) + ln(14, 22.5, 22)),
        tf: s('<rect x="3" y="7" width="17" height="16" rx="8" fill="var(--navy)"/><text x="11.5" y="19" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">T</text><rect x="24" y="7" width="17" height="16" rx="8" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="32.5" y="19" font-size="10" font-weight="700" text-anchor="middle" fill="currentColor">F</text>'),
        drop: s(ln(2, 13.5, 10) + '<rect x="14" y="8" width="20" height="13" rx="2.5" fill="none" stroke="var(--navy)" stroke-width="1.6"/><path d="M26 13l2.5 3 2.5-3" fill="none" stroke="var(--navy)" stroke-width="1.6"/>' + ln(36, 13.5, 6)),
        grid: s(ln(2, 6.5, 9) + ln(2, 14.5, 9) + ln(2, 22.5, 9) + ring(19, 8, 1) + ring(29, 8, 0) + ring(39, 8, 0) + ring(19, 16, 0) + ring(29, 16, 1) + ring(39, 16, 0) + ring(19, 24, 0) + ring(29, 24, 0) + ring(39, 24, 1)),
        label: s('<rect x="2" y="3" width="40" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 24l10-11 7 7 5-5 12 9z" fill="currentColor" opacity=".25"/><rect x="7" y="6" width="12" height="7" rx="1.5" fill="#fff" stroke="var(--navy)" stroke-width="1.4"/><rect x="26" y="14" width="12" height="7" rx="1.5" fill="#fff" stroke="var(--navy)" stroke-width="1.4"/>'),
        short: s(ln(2, 6, 26) + '<rect x="2" y="20" width="22" height="1.6" fill="var(--navy)"/>'),
        written: s(ln(2, 4, 34) + '<rect x="2" y="11" width="40" height="17" rx="2.5" fill="none" stroke="var(--navy)" stroke-width="1.5"/>' + ln(6, 15, 30) + ln(6, 21, 22)),
        draw: s('<rect x="2" y="3" width="40" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 21c4-9 8-10 11-5s7 4 10-3 6-5 9-1" fill="none" stroke="var(--navy)" stroke-width="2" stroke-linecap="round"/>'),
        note: s('<rect x="2" y="5" width="26" height="5" rx="2" fill="currentColor" opacity=".6"/>' + ln(2, 15, 40) + ln(2, 21, 32))
      };
    })();
    var ICON = {
      pic: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H5V5h14v14zm-5-7-3 3.72L9 13l-3 4h12l-4-5z"/></svg>',
      msg: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 14H5.17L4 17.17V4h16v12z"/></svg>',
      eye: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>',
      del: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zm2-10h8v10H8V9zm7.5-5-1-1h-5l-1 1H5v2h14V4h-3.5z"/></svg>',
      copy: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
      key: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M19 3h-4.18A3 3 0 0 0 12 1a3 3 0 0 0-2.82 2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm-2 14-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>',
      plus: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>',
      imp: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>',
      tt: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M2.5 4v3h5v12h3V7h5V4h-13zm19 5h-9v3h3v7h3v-7h3V9z"/></svg>',
      part: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M3 15h18v-2H3v2zm0 4h18v-2H3v2zm0-8h18V9H3v2zm0-6v2h18V5H3z"/></svg>',
      more: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
      grip: '<svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true"><g fill="currentColor"><circle cx="6" cy="3" r="1.5"/><circle cx="12" cy="3" r="1.5"/><circle cx="18" cy="3" r="1.5"/><circle cx="6" cy="9" r="1.5"/><circle cx="12" cy="9" r="1.5"/><circle cx="18" cy="9" r="1.5"/></g></svg>'
    };
    // The kind of question a row is, the editor's way (GF_NAME)
    function gfKindOf(Q, r) {
      var w = qtypeOf(Q, r), t = lc(cell(Q, r, 'Answer type')).trim();
      if (w === 'written') return 'written';
      if (w === 'choice') return isSelect(Q, r) ? 'select' : 'choice';
      if (w === 'tf' || w === 'short' || w === 'grid') return w;
      if (w === 'drop') return 'drop';
      if (newKindOf(t)) return newKindOf(t);
      if (window.QE_TABLE && QE_TABLE.kind(t, '')) return QE_TABLE.kind(t, cell(Q, r, QE_TABLE.CFG));
      if (/^draw/.test(t)) return 'draw';
      if (/^(label|labels|label a picture|boxes)$/.test(t)) return 'label';
      if (/^(note|title|info|text)$/.test(t)) return 'note';
      return 'other';
    }
    function gfAllowed(type) { var only = QTYPES_FOR[kindOf(A())]; return !only || only.indexOf(type) !== -1; }
    // Question numbers skip titles (a title is not a question)
    function gfNum(Q, r) { var n = 0; for (var i = 0; i < Q.rows.length; i++) { if (gfKindOf(Q, Q.rows[i]) !== 'note') n++; if (Q.rows[i] === r) return n; } return n; }
    function gfHand(Q, r) { return /^(x|yes|y|true)$/i.test(cell(Q, r, 'Grade by hand').trim()); }
    function gfPlace(Q, r) { var p = lc(cell(Q, r, 'Picture place')).trim(); return p === 'above' || p === 'below' || p === 'right' ? p : 'left'; }
    function gfPts(Q, r) { var p = points(Q, r); return p === 1 ? '1 point' : num(p) + ' points'; }

    function questionsHtml(a) {
      if (lessonOf(a) && LC) return '<div id="asgLesson" data-a="' + esc(a.id) + '"></div>';
      var d = D(a.id), Q = d.q;
      if (!Q) return '<div class="empty">' + (d.qErr ? esc(d.qErr) + '<br><button class="b" type="button" data-act="reloadQ">Try again</button>' : 'Loading the questions...') + '</div>';
      if (useEditor(a)) return '<div id="asgQed" data-a="' + esc(a.id) + '"></div>';
      var stu = !!ui.gfStudent, r = stu ? null : curRow(a), dir = !stu && route.q === 'dir';
      var nq = Q.rows.filter(function (x) { return gfKindOf(Q, x) !== 'note'; }).length, sum = qSum(Q);
      var h = '<div class="gfout"><div class="gf' + (stu ? ' stu' : '') + '"><div class="gf-top"><span class="gf-count">' + plural(nq, 'question') + ' · ' + plural(Math.round(sum * 10) / 10, 'point') + (sum && Math.abs(sum - a.points) > 0.01 ? ' <span class="gf-scale">(scored out of ' + num(a.points) + ')</span>' : '') + '</span><span class="pt-grow"></span>';
      h += '<label class="gf-sw" title="See every question the way students get it"><input type="checkbox" data-act="gfstu"' + (stu ? ' checked' : '') + '><span class="gf-swk" aria-hidden="true"></span>Student view</label></div>';
      if (Q.problems && Q.problems.length && !stu) h += Q.problems.map(function (p) { return '<div class="gf-prob top"><b>!</b> ' + esc(p) + '</div>'; }).join('');
      // What to fix, question by question, at the top: each opens its question (the ⚠ on the Questions tab counts these)
      if (!stu) {
        var fixes = [];
        Q.rows.forEach(function (x) {
          var kx = gfKindOf(Q, x);
          gfProblems(Q, x, kx).forEach(function (p) { fixes.push('<button type="button" class="gf-fix" data-act="gfopen" data-q="' + esc(x.id || '') + '"><span class="gf-fixq">' + (kx === 'note' ? 'Title and text' : 'Question ' + esc(gfNum(Q, x))) + '</span> ' + esc(p) + '</button>'); });
        });
        if (fixes.length) h += '<div class="gf-fixes" role="status"><div class="gf-fixhead"><b>!</b> ' + plural(fixes.length, 'thing') + ' to fix (click one to open it)</div>' + fixes.join('') + '</div>';
      }
      h += '<div class="gf-col">' + gfHeadCard(a, dir);
      var sec = '';
      Q.rows.forEach(function (x, i) {
        var s = secOf(Q, i);
        if (s !== sec) { sec = s; if (s) h += '<div class="gf-secwrap">' + (stu ? '<div class="qsec"><span class="sname">' + esc(s) + '</span></div>' : secLine(s, i)) + '</div>'; }
        h += gfCard(a, Q, x, i, !stu && x === r);
      });
      if (ui.pendingSec && ui.pendingSec.id === a.id && !stu) h += '<div class="gf-secwrap">' + secLine(ui.pendingSec.name, -1) + '</div><div class="gfc gf-empty">Add a question to start this part.</div>';
      if (!Q.rows.length && !ui.pendingSec) h += '<div class="gfc gf-empty">No questions yet. Click <b>' + ICON.plus + '</b> on the right to add one, or ' + ICON.imp + ' to paste a whole assignment in.</div>';
      h += '</div>';
      if (!stu) h += gfSide(a, r);
      h += '</div></div>';
      if (ui.pvOpen && r && ui.pvOpen === r.id) {
        var n = gfNum(Q, r);
        h += '<div class="pvmodal" data-act="pvveil"><div class="pvdlg" role="dialog" aria-modal="true" aria-label="Preview of question ' + n + '"><header><b>Preview · Q' + n + '</b><span class="why">' + (kindOf(a) === 'Assessment' ? 'The question as students get it in the assignment. Nothing you answer is saved.' : 'Answer it the way a student would. Nothing is saved.') + '</span><span class="pt-grow"></span>' + (kindOf(a) === 'Assessment' ? '<button class="b sm" type="button" data-act="pvreload">Refresh</button>' : '') + '<button class="b sm main" type="button" data-act="pvclose">Close</button></header><div class="pvbody">';
        if (kindOf(a) === 'Assessment') h += '<div id="asgLivePv" class="livespot" data-a="' + esc(a.id) + '" data-q="' + esc(r.id) + '"></div>';
        else h += tryHtml(a, Q, r, qtypeOf(Q, r));
        h += '</div></div></div>';
      }
      return h;
    }
    // The title card: the test's name and the directions students read first
    function gfHeadCard(a, open) {
      var s = sv(a.id, 'intro');
      var h = '<section class="gfc gf-head' + (open ? ' open' : '') + '"' + (open || ui.gfStudent ? '' : ' data-act="gfopen" data-q="dir" role="button" tabindex="0" aria-label="Edit the directions"') + '><div class="gf-band"></div><div class="gf-in">';
      h += '<h2 class="gf-title">' + esc(a.title) + '</h2>';
      if (!open) h += s ? '<div class="gf-dir sck-rich">' + richHtml(s) + '</div>' : '<div class="gf-dir ph">Directions students read first' + (ui.gfStudent ? '' : ' (click to add)') + '</div>';
      else if (s === undefined) h += '<div class="gf-dir">' + esc(D(a.id).settingsErr || 'Loading...') + '</div>';
      else h += '<div class="gf-dirbox ce rich" contenteditable="true" role="textbox" aria-multiline="true" data-rich="@intro" data-fk="dir" data-ph="Directions students read first" aria-label="Directions">' + richHtml(s) + '</div>' + rtBar(true) + '<p class="gf-tip">The first thing students read, on the assignment\'s start screen. Changes save by themselves.</p>';
      return h + '</div></section>';
    }
    function gfCard(a, Q, r, i, open) {
      var k = gfKindOf(Q, r), probs = ui.gfStudent ? [] : gfProblems(Q, r, k), key = open && ui.gfKey === r.id && k !== 'note';
      var cls = 'gfc q k-' + k + (open ? ' open' : '') + (key ? ' key' : '') + (probs.length ? ' bad' : '') + (ui.qMoved && r.id === ui.qMoved ? ' justmoved' : '');
      var h = '<section class="' + cls + '" data-q="' + esc(r.id || '') + '"' + (!open && r.id && !ui.gfStudent ? ' data-act="gfopen" role="button" tabindex="0" aria-label="Question ' + gfNum(Q, r) + '. Click to edit it."' : '') + '>';
      if (!ui.gfStudent && r.id) h += '<div class="gf-grip" draggable="true" data-q="' + esc(r.id) + '" title="Drag to move it" aria-hidden="true">' + ICON.grip + '</div>';
      if (!open) h += gfLook(Q, r, k);
      else if (key) h += gfKeyHtml(a, Q, r, k);
      else h += gfEditHtml(a, Q, r, k);
      if (!key) h += gfProbHtml(probs);
      if (open) h += gfFoot(Q, r, k, key);
      return h + '</section>';
    }
    function gfProbHtml(probs) { return probs.length ? '<div class="gf-probs">' + probs.map(function (p) { return '<div class="gf-prob"><b>!</b> ' + esc(p) + '</div>'; }).join('') + '</div>' : ''; }
    var NEW_KIND_NAMES = { match: 1, sort: 1, order: 1, dragwords: 1, labeldrag: 1, mixed: 1, stars: 1, upload: 1, exact: 1, elements: 1, elementword: 1, areas: 1 };
    // The Blanks cell as a list ([] when it is blank or can't be read)
    function blanksOf(Q, r) { try { var v = JSON.parse(cell(Q, r, 'Blanks') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
    // What the new kinds still need
    function gfNewProblems(Q, r, k) {
      var out = [], rows = cell(Q, r, 'Grid rows').split('\n').filter(function (x) { return x.trim(); }), n = 0, i;
      for (i = 1; i <= 30; i++) if (cell(Q, r, 'Choice ' + i).trim()) n++;
      var right = cell(Q, r, 'Right choice').split(/\s*[,;|]\s*/).filter(function (x) { return x.trim(); });
      var gaps = (plainQ(cell(Q, r, 'Question')).match(/_{3,}/g) || []).length;
      if (k === 'match') { if (rows.length < 1 || n < 2) out.push('Type at least 2 pairs to match'); else if (right.length < rows.length) out.push('A row has no match yet'); }
      if (k === 'sort') { if (n < 2) out.push('Name at least 2 groups'); if (!rows.length) out.push('No cards to sort yet'); else if (right.length < rows.length) out.push('A card has no group yet'); }
      if (k === 'order') { if (blanksOf(Q, r).filter(function (x) { return x && String(x.t || '').trim(); }).length < 2 && rows.length < 2) out.push('Type at least 2 steps, in the right order'); }
      if (k === 'dragwords') { if (!gaps) out.push('No blank in the sentence yet. Click "+ Add a blank"'); else if (right.length < gaps) out.push(gaps === 1 ? 'The blank has no right word yet' : 'A blank has no right word yet'); }
      if (k === 'labeldrag') {
        var bx = gfBoxes(Q, r);
        if (!cell(Q, r, 'Picture (Drive or https link)').trim()) out.push('No picture yet');
        else if (!bx.length) out.push('No boxes on the picture yet');
        else if (right.length < bx.length) out.push('A box has no label yet');
      }
      if (k === 'mixed') {
        var ps = blanksOf(Q, r);
        if (!gaps) out.push('No blank in the question yet. Click "Insert"');
        else if (ps.length !== gaps) out.push('The blanks and their answers don\'t match up. Open the question and check each one');
        ps.slice(0, gaps).forEach(function (p, j) {
          p = p || {};
          var o = (p.o || []).filter(function (x) { return String(x.t || '').trim() || x.img; }), has = o.map(function (x) { return x.id; }), rs = (Array.isArray(p.r) ? p.r : [p.r]).filter(function (x) { return has.indexOf(x) !== -1; });
          if (p.k === 'number' && !/\d/.test(String(p.a || ''))) out.push('Blank ' + (j + 1) + ' has no right number yet');
          if (p.k === 'text' && !String(p.keys || '').trim()) out.push('Blank ' + (j + 1) + ' has no right words yet');
          if ((p.k === 'drop' || p.k === 'choice') && o.length < 2) out.push('Blank ' + (j + 1) + ' needs at least 2 choices');
          else if ((p.k === 'drop' || p.k === 'choice') && !rs.length) out.push('Blank ' + (j + 1) + ' has no right answer picked yet');
        });
      }
      return window.QE_EXTRAS ? out.concat(QE_EXTRAS.problems(k, function (h) { return cell(Q, r, h); }, labelOf((S.list || []).filter(function (x) { return S.D[x.id] && S.D[x.id].q === Q; })[0] || A()) === 'Classwork')) : out;
    }
    var NOT_IN_GAME = /so students don't get this one\.?( Clear its Pause at time to ask it after the video\.)?$/;
    // What still needs fixing, in plain words, on the card (the Sheet's own checks come after)
    function gfProblems(Q, r, k) {
      var out = [], q = plainQ(cell(Q, r, 'Question')).trim();
      if (!q || (q === 'New question' && k !== 'note')) out.push(k === 'note' ? 'No words yet' : 'No question typed yet');
      var tb = window.QE_TABLE && QE_TABLE.kind(cell(Q, r, 'Answer type'), '') ? QE_TABLE.problems(cell(Q, r, 'Answer type'), cell(Q, r, QE_TABLE.CFG)) : [];
      tb.forEach(function (p) { out.push(p); });
      if (NEW_KIND_NAMES[k]) gfNewProblems(Q, r, k).forEach(function (p) { out.push(p); });
      if (k === 'choice' || k === 'select') {
        var n = choiceCount(Q, r), empty = 0;
        for (var i = 1; i <= n; i++) { var cp = choiceParts(cell(Q, r, 'Choice ' + i)); if (!cp.t.trim() && !cp.pic) empty++; }
        if (!rightSet(Q, r).length) out.push(k === 'select' ? 'No right answers picked yet' : 'No right answer picked yet');
        if (empty) out.push(empty === 1 ? 'One choice is empty' : empty + ' choices are empty');
      }
      if (k === 'tf' && !/^(true|t|1|yes|false|f|2|no)$/.test(lc(cell(Q, r, 'Right choice')).trim())) out.push('No right answer picked yet');
      if (k === 'drop') {
        var m = dropModel(Q, r);
        if (!m.blanks) out.push('No ___ in the question yet, so there is no menu');
        else if (m.right.some(function (x) { return x < 0; })) out.push(m.blanks === 1 ? 'No right word picked for the menu yet' : 'A menu has no right word picked yet');
      }
      if (k === 'grid') { var g = gridModel(Q, r); if (g.rows.some(function (x, j) { return String(x).trim() && g.right[j] < 0; })) out.push('A row has no right answer picked yet'); }
      if (k === 'short' && !chips(cell(Q, r, 'Idea 1 key words')).length) out.push('No right answers typed yet');
      var own = (S.list || []).filter(function (x) { return S.D[x.id] && S.D[x.id].q === Q; })[0] || A();
      var stops = watchOf(own), later = false;   // stops: a question of the video; later: one that comes after it, on the second page, where every kind works
      if (stops && twoOf(own)) { var when = ASG_VT.read(cell(Q, r, ASG_VT.HEAD)); later = when == null || isNaN(when); stops = !later; }
      if (k === 'written' && !gfHand(Q, r) && !stops) {   // (in a Video Check a written answer with no key words is right when it is long enough)
        var any = false; for (var j = 1; j <= ideaCount(Q, r, 'Idea', 1); j++) if (chips(cell(Q, r, 'Idea ' + j + ' key words')).length) any = true;
        if (!any) out.push('No key words yet, so Auto Grade gives 0 points (add key words, or turn Auto Grade off)');
      }
      if (k === 'label' && typeof gfLabelProblems === 'function') gfLabelProblems(Q, r).forEach(function (p) { out.push(p); });
      if (k === 'other') out.push('Assignments can\'t use this kind of question. Pick another kind below.');
      // A review game leaves these out. Said here at once; what the server says about it (NOT_IN_GAME) is about the last save.
      if (gameOf(own) && !/^(choice|select|tf)$/.test(k)) out.push('A review game only uses multiple choice and true or false, so students don\'t get this one');
      if (stops && k !== 'other' && ASG_VT.KINDS.indexOf(k) === -1) out.push((ASG_VT.NOT[k] || 'This kind of question') + ' can\'t stop a video, so students don\'t get this one. ' + (twoOf(own) ? 'Clear its Pause at time to ask it after the video' : 'To ask it after the video, turn on "More questions after the video" in Settings'));
      // the Sheet's own checks, minus the ones said above in plainer words
      var mine = { choice: /right choice|choice \d/i, select: /right choice|choice \d/i, tf: /right choice/i, drop: /right choice|choice \d|___|blank/i, grid: /right choice|grid rows|choice \d/i, short: /key words/i, written: /key words/i, note: /question/i, label: /boxes on the picture|ideas with key words|key words|no boxes|has no right answer yet|the rule for box|subtracts two boxes/i,
        match: /right choice|choice \d|grid rows|matching question with/i, sort: /right choice|choice \d|grid rows|groups question with/i, order: /put in order question with/i, dragwords: /right choice|choice \d|___/i,
        labeldrag: /right choice|choice \d|no boxes|no picture/i, mixed: /blanks? \d+ (needs|has)|Blanks cell|___/i, exact: /key words/i, elements: /no elements yet/i, elementword: /key words/i, stars: /star game/i, areas: /right choice|choice \d|areas on its picture|with no picture/i }[k];
      if (window.QE_TABLE && QE_TABLE.kind(cell(Q, r, 'Answer type'), '')) mine = null;   // a graph to look at is a note, but its problems say "question"
      (r.problems || []).forEach(function (p) { if (NOT_IN_GAME.test(p)) return; if (tb.length && /it is a (data table|trials table|graph) question and/.test(p)) return; if (out.indexOf(p) === -1 && !(mine && mine.test(p)) && !/no Explanation/i.test(p)) out.push(p); });
      return out;
    }

    /* ---------- a closed card: the question as students get it ---------- */
    function gfLook(Q, r, k) {
      if (k === 'note') return '<div class="gf-note sck-rich">' + (richHtml(cell(Q, r, 'Question')) || '<span class="ph">Title and text</span>') + '</div>' + gfWithPic(Q, r, '');
      var h = '<div class="gf-lhead"><span class="gf-n">' + gfNum(Q, r) + '.</span><div class="gf-qt sck-rich">';
      h += k === 'drop' ? gfDropLook(Q, r) : (richHtml(cell(Q, r, 'Question')) || '<span class="ph">Question</span>');
      h += '</div>' + (graded(Q, r) ? '<span class="gf-pts">' + gfPts(Q, r) + '</span>' : '') + '</div>';
      return h + gfWithPic(Q, r, gfAnsLook(Q, r, k));
    }
    function gfPicSrc(v) { return /^\//.test(v) ? v : picSrc(v, 800); }
    function gfWithPic(Q, r, ans) {
      var v = cell(Q, r, 'Picture (Drive or https link)').trim(), body = ans ? '<div class="gf-ans">' + ans + '</div>' : '';
      if (!v || gfKindOf(Q, r) === 'label') return body;
      var cap = cell(Q, r, 'Picture caption'), place = gfPlace(Q, r);
      var fig = '<figure class="gf-fig"><img src="' + esc(gfPicSrc(v)) + '" alt="' + esc(cap || 'Picture for this question') + '">' + (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
      if (place === 'above') return fig + body;
      if (place === 'below') return body + fig;
      return body ? '<div class="gf-cols">' + fig + body + '</div>' : fig;
    }
    function gfChoiceLook(t, pic, mark) {
      return '<div class="gf-opt look"><span class="' + mark + '" aria-hidden="true"></span><span class="gf-ot">' + (pic ? '<img class="gf-opic" src="' + esc(picSrc(pic, 300)) + '" alt="">' : '') + (t ? esc(t) : pic ? '' : '<span class="ph">Option</span>') + '</span></div>';
    }
    function gfAnsLook(Q, r, k) {
      var h = '', i;
      if (k === 'choice' || k === 'select') {
        for (i = 1; i <= choiceCount(Q, r); i++) { var cp = choiceParts(cell(Q, r, 'Choice ' + i)); h += gfChoiceLook(cp.t, cp.pic, k === 'select' ? 'gf-cb' : 'gf-rb'); }
        return '<div class="gf-opts">' + h + '</div>' + (k === 'select' ? '<p class="gf-tip">Students check all that apply.</p>' : '');
      }
      if (k === 'tf') return '<div class="gf-opts">' + gfChoiceLook('True', '', 'gf-rb') + gfChoiceLook('False', '', 'gf-rb') + '</div>';
      if (k === 'grid') {
        var g = gridModel(Q, r), n = choiceCount(Q, r);
        h = '<table class="gf-gt"><thead><tr><th></th>';
        for (i = 1; i <= n; i++) h += '<th>' + esc(cell(Q, r, 'Choice ' + i)) + '</th>';
        h += '</tr></thead><tbody>';
        g.rows.forEach(function (t) { h += '<tr><th>' + esc(t) + '</th>'; for (var c = 0; c < n; c++) h += '<td><span class="gf-rb"></span></td>'; h += '</tr>'; });
        return h + '</tbody></table>';
      }
      if (k === 'short') return '<div class="gf-short">Short answer</div>';
      if (k === 'written') return '<div class="gf-long">Long answer' + (gfHand(Q, r) ? '' : ' <span class="gf-len">(' + { short: 'a few words', sentence: 'at least 1 sentence', two: 'at least 2 sentences', three: 'at least 3 sentences' }[lenOf(Q, r)] + ')</span>') + '</div>';
      if (k === 'draw') return '<div class="gf-drawbox">✏️ Students draw their answer here</div>';
      if (k === 'label') return typeof gfLabelLook === 'function' ? gfLabelLook(Q, r) : '';
      if (k === 'drop') return '';
      return '<div class="gf-short">(this kind of question)</div>';
    }
    // A dropdown question's words with a menu at each ___
    function gfDropLook(Q, r) {
      var bits = plainQ(cell(Q, r, 'Question')).split(/_{3,}/), m = dropModel(Q, r), h = '';
      bits.forEach(function (t, j) { h += esc(t).replace(/\n/g, '<br>'); if (j < m.blanks) h += '<span class="gf-dd">Choose<span aria-hidden="true">▾</span></span>'; });
      return h || '<span class="ph">Question</span>';
    }

    /* ---------- an open card: editing ---------- */
    function gfEditHtml(a, Q, r, k) {
      var h = '<div class="gf-qrow"><div class="gf-qcol"><div class="gf-qtext ce rich" contenteditable="true" role="textbox" aria-multiline="true" data-rich="Question" data-fk="qtext" data-ph="' + (k === 'note' ? 'Title and text' : 'Question') + '" aria-label="' + (k === 'note' ? 'Title and text' : 'The question') + '" spellcheck="true">' + richHtml(cell(Q, r, 'Question')) + '</div>' + rtBar() + '</div>';
      if (k !== 'label') h += '<button type="button" class="gf-ib" data-act="picpick" data-v="Picture (Drive or https link)" title="Add a picture" aria-label="Add a picture">' + ICON.pic + '</button>';
      h += '</div>';
      if (k !== 'label') h += gfPicEdit(Q, r);
      h += gfAnsEdit(Q, r, k);
      return h;
    }
    // The picture: drag one in and drop it on Left, Above or Below; hover it to replace or remove it
    function gfPicEdit(Q, r) {
      var v = cell(Q, r, 'Picture (Drive or https link)').trim(), place = gfPlace(Q, r);
      var zones = '<div class="gf-dzs" aria-hidden="true">' + [['left', 'Left of the answers'], ['above', 'Above the answers'], ['below', 'Below the answers']].map(function (z) { return '<div class="gf-dz" data-place="' + z[0] + '"><b>' + z[0].charAt(0).toUpperCase() + z[0].slice(1) + '</b><span>' + z[1] + '</span></div>'; }).join('') + '</div>';
      if (!v) return '<div class="gf-picnone">' + zones + '<span class="gf-tip">Drag a picture here, or click ' + ICON.pic + '.</span></div>';
      var h = '<div class="gf-pic">' + zones + '<div class="gf-picimg"><img src="' + esc(gfPicSrc(v)) + '" alt="Picture for this question"><div class="gf-pichover"><button class="b sm" type="button" data-act="picpick" data-v="Picture (Drive or https link)">Replace</button><button class="b sm danger" type="button" data-act="picdel">Remove</button></div></div>';
      h += '<div class="gf-picside"><div class="gf-sub">Where it goes</div><div class="seg">' + [['left', 'Left'], ['above', 'Above'], ['below', 'Below']].map(function (p) { return '<button type="button" class="' + (place === p[0] ? 'on' : '') + '" data-act="gfplace" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
      h += '<input class="field" type="text" value="' + esc(cell(Q, r, 'Picture caption')) + '" placeholder="Caption under it (optional)" data-qset="Picture caption" data-fk="qpcap" aria-label="Picture caption"></div></div>';
      return h;
    }
    function gfOptRow(mark, inner, tools) { return '<div class="gf-opt"><span class="' + mark + '" aria-hidden="true"></span><div class="gf-ow">' + inner + '</div>' + (tools || '') + '</div>'; }
    function gfX(act, v, label) { return '<button class="gf-ib sm" type="button" data-act="' + act + '" data-v="' + v + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">✕</button>'; }
    function gfAnsEdit(Q, r, k) {
      var h = '', i, n;
      if (k === 'choice' || k === 'select') {
        n = choiceCount(Q, r);
        var mark = k === 'select' ? 'gf-cb' : 'gf-rb';
        for (i = 0; i < n; i++) {
          var cp = choiceParts(cell(Q, r, 'Choice ' + (i + 1)));
          var inner = '<textarea class="ce auto gf-oin" rows="1" data-chw="' + (i + 1) + '" data-fk="ch' + i + '" placeholder="' + (cp.pic ? 'Words under the picture (optional)' : 'Option ' + (i + 1)) + '" aria-label="Option ' + (i + 1) + '">' + esc(cp.t) + '</textarea>';
          if (cp.pic) inner += '<div class="gf-opicw"><img class="gf-opic" src="' + esc(picSrc(cp.pic, 300)) + '" alt="Picture for option ' + (i + 1) + '"><button class="b link sm danger" type="button" data-act="picwords" data-v="Choice ' + (i + 1) + '">Remove picture</button></div>';
          h += '<div class="gf-opt" data-chn="' + (i + 1) + '"><span class="' + mark + '" aria-hidden="true"></span><div class="gf-ow">' + inner + '</div><button class="gf-ib sm" type="button" data-act="picpick" data-v="Choice ' + (i + 1) + '" title="Add a picture to this option" aria-label="Picture for option ' + (i + 1) + '">' + ICON.pic + '</button>' + (n > 2 ? gfX('choicedel', i, 'Remove option ' + (i + 1)) : '') + '</div>';
        }
        h += '<div class="gf-opt add"><span class="' + mark + ' ghost" aria-hidden="true"></span><button type="button" class="gf-addopt" data-act="choiceadd">Add option</button></div>';
        return '<div class="gf-opts edit">' + h + '</div>';
      }
      if (k === 'tf') return '<div class="gf-opts">' + gfChoiceLook('True', '', 'gf-rb') + gfChoiceLook('False', '', 'gf-rb') + '</div><p class="gf-tip">Pick the right one in <b>Answer key</b>.</p>';
      if (k === 'drop') {
        n = choiceCount(Q, r);
        h = '<p class="gf-tip">Type ___ (three underscores) in the question wherever a menu goes. <button class="b link sm" type="button" data-act="dropblank">Add a menu at the end</button></p><div class="gf-sub">Words in every menu</div><div class="gf-opts edit">';
        for (i = 0; i < n; i++) h += '<div class="gf-opt"><span class="gf-dn">' + (i + 1) + '.</span><div class="gf-ow"><textarea class="ce auto gf-oin" rows="1" data-qset="Choice ' + (i + 1) + '" data-fk="ch' + i + '" placeholder="A word or phrase" aria-label="Menu word ' + (i + 1) + '">' + esc(cell(Q, r, 'Choice ' + (i + 1))) + '</textarea></div>' + (n > 2 ? gfX('dropdel', i, 'Remove word ' + (i + 1)) : '') + '</div>';
        return h + '<div class="gf-opt add"><span class="gf-dn">' + (n + 1) + '.</span><button type="button" class="gf-addopt" data-act="choiceadd">Add word</button></div></div>';
      }
      if (k === 'grid') {
        var g = gridModel(Q, r);
        n = choiceCount(Q, r);
        h = '<div class="gf-grid2"><div><div class="gf-sub">Rows</div><div class="gf-opts edit">';
        g.rows.forEach(function (t, j) { h += '<div class="gf-opt"><span class="gf-dn">' + (j + 1) + '.</span><div class="gf-ow"><textarea class="ce auto gf-oin" rows="1" data-grow="' + j + '" data-fk="gr' + j + '" placeholder="Row ' + (j + 1) + '" aria-label="Row ' + (j + 1) + '">' + esc(t) + '</textarea></div>' + (g.rows.length > 1 ? gfX('growdel', j, 'Remove row ' + (j + 1)) : '') + '</div>'; });
        h += '<div class="gf-opt add"><span class="gf-dn">' + (g.rows.length + 1) + '.</span><button type="button" class="gf-addopt" data-act="growadd">Add row</button></div></div></div><div><div class="gf-sub">Columns</div><div class="gf-opts edit">';
        for (i = 0; i < n; i++) h += '<div class="gf-opt"><span class="gf-rb" aria-hidden="true"></span><div class="gf-ow"><textarea class="ce auto gf-oin" rows="1" data-qset="Choice ' + (i + 1) + '" data-fk="gh' + i + '" placeholder="Column ' + (i + 1) + '" aria-label="Column ' + (i + 1) + '">' + esc(cell(Q, r, 'Choice ' + (i + 1))) + '</textarea></div>' + (n > 2 ? gfX('gcoldel', i, 'Remove column ' + (i + 1)) : '') + '</div>';
        return h + '<div class="gf-opt add"><span class="gf-rb ghost" aria-hidden="true"></span><button type="button" class="gf-addopt" data-act="choiceadd">Add column</button></div></div></div></div>';
      }
      if (k === 'label') return typeof gfLabelEdit === 'function' ? gfLabelEdit(Q, r) : '';
      if (k === 'note') return '<p class="gf-tip">A title and words between questions, like a reading passage. Students read it; it has no answer and no points.</p>';
      if (k === 'other') return gfRawHtml(Q, r);
      return gfAnsLook(Q, r, k);
    }

    /* ---------- the card's other side: Answer key ---------- */
    function gfKeyHtml(a, Q, r, k) {
      var h = '<div class="gf-keyhead"><span class="gf-keyt">' + ICON.key + (k === 'choice' || k === 'tf' ? 'Choose the right answer' : k === 'select' ? 'Choose every right answer' : 'Answer key') + '</span><span class="pt-grow"></span>';
      h += '<label class="gf-ptsbox"><input type="number" min="0" max="100" step="any" value="' + esc(cell(Q, r, 'Points') || '1') + '" data-qset="Points" data-fk="qpts" aria-label="Points for this question"> points</label></div>';
      if (k !== 'drop') h += '<div class="gf-keyq sck-rich">' + (richHtml(cell(Q, r, 'Question')) || '<span class="ph">Question</span>') + '</div>';   // a dropdown shows its sentence with the menus below
      var i, rs;
      if (k === 'choice' || k === 'select') {
        rs = rightSet(Q, r);
        h += '<div class="gf-opts key">';
        for (i = 0; i < choiceCount(Q, r); i++) {
          var cp = choiceParts(cell(Q, r, 'Choice ' + (i + 1))), on = rs.indexOf(i) !== -1;
          h += '<button type="button" class="gf-opt pick' + (on ? ' right' : '') + '" data-act="right" data-v="' + i + '" aria-pressed="' + on + '"><span class="' + (k === 'select' ? 'gf-cb' : 'gf-rb') + (on ? ' on' : '') + '" aria-hidden="true"></span><span class="gf-ot">' + (cp.pic ? '<img class="gf-opic" src="' + esc(picSrc(cp.pic, 300)) + '" alt="">' : '') + esc(cp.t || (cp.pic ? '' : 'Option ' + (i + 1))) + '</span>' + (on ? '<span class="gf-ok">✓ Right</span>' : '') + '</button>';
        }
        h += '</div>';
      } else if (k === 'tf') {
        var tv = lc(cell(Q, r, 'Right choice')).trim(), tOn = /^(true|t|1|yes)$/.test(tv), fOn = /^(false|f|2|no)$/.test(tv);
        h += '<div class="gf-opts key">' + [['TRUE', 'True', tOn], ['FALSE', 'False', fOn]].map(function (o) { return '<button type="button" class="gf-opt pick' + (o[2] ? ' right' : '') + '" data-act="tfright" data-v="' + o[0] + '" aria-pressed="' + o[2] + '"><span class="gf-rb' + (o[2] ? ' on' : '') + '" aria-hidden="true"></span><span class="gf-ot">' + o[1] + '</span>' + (o[2] ? '<span class="gf-ok">✓ Right</span>' : '') + '</button>'; }).join('') + '</div>';
      } else if (k === 'drop') {
        var m = dropModel(Q, r), opts = [];
        for (i = 0; i < m.n; i++) opts.push(cell(Q, r, 'Choice ' + (i + 1)).trim());
        if (!m.blanks) h += '<div class="gf-prob"><b>!</b> No ___ in the question yet. <button class="b link sm" type="button" data-act="dropblank">Add a menu at the end</button></div>';
        else {
          h += '<div class="gf-sub">Set each menu to its right word</div><div class="gf-dsent">';
          plainQ(cell(Q, r, 'Question')).split(/_{3,}/).forEach(function (t, j) {
            h += esc(t).replace(/\n/g, '<br>');
            if (j < m.blanks) {
              var bad = m.right[j] < 0;
              h += '<span class="dblank' + (bad ? ' bad' : '') + '"><span class="dbn">' + (j + 1) + '</span><select data-dright="' + j + '" aria-label="Right word for menu ' + (j + 1) + '"><option value="-1"' + (bad ? ' selected' : '') + '>Pick the right word</option>';
              opts.forEach(function (o, c) { if (o) h += '<option value="' + c + '"' + (m.right[j] === c ? ' selected' : '') + '>' + esc(o) + '</option>'; });
              h += '</select></span>';
            }
          });
          h += '</div>';
        }
      } else if (k === 'grid') {
        var g = gridModel(Q, r), n = choiceCount(Q, r);
        h += '<div class="gf-sub">Click the right answer in each row</div><table class="gf-gt key"><thead><tr><th></th>';
        for (i = 1; i <= n; i++) h += '<th>' + esc(cell(Q, r, 'Choice ' + i) || 'Column ' + i) + '</th>';
        h += '</tr></thead><tbody>';
        g.rows.forEach(function (t, j) {
          h += '<tr><th>' + esc(t || 'Row ' + (j + 1)) + '</th>';
          for (var c = 0; c < n; c++) { var on = g.right[j] === c; h += '<td><button type="button" class="gf-rb' + (on ? ' on' : '') + '" data-act="gright" data-r="' + j + '" data-c="' + c + '" aria-pressed="' + on + '" aria-label="Row ' + (j + 1) + ', column ' + (c + 1) + (on ? ', the right answer' : '') + '"></button></td>'; }
          h += '</tr>';
        });
        h += '</tbody></table>';
      } else if (k === 'short') {
        h += '<div class="gf-sub">Answers that count as right</div>' + chipBox(Q, r, 'Idea 1 key words', 'flush') + '<p class="gf-tip">Any one of these is right. Capitals don\'t matter. For a number, type the number.</p>';
      } else if (k === 'written') {
        h += gfWrittenKey(Q, r);
      } else if (k === 'draw') {
        h += '<p class="gf-tip">You give the points when you look at the drawings (Results, then Questions).</p>';
      } else if (k === 'label') {
        h += typeof gfLabelKey === 'function' ? gfLabelKey(Q, r) : '';
      }
      // Feedback students see with their score (if Settings lets them see it)
      var ex = cell(Q, r, 'Explanation'), ms = cell(Q, r, 'Feedback if missed');
      if (ui.gfFb === r.id || ex || ms) {
        h += '<div class="gf-fb"><div class="gf-sub">' + ICON.msg + ' Answer feedback <span class="opt">students see it with their score</span></div>';
        h += '<label class="afr ok"><span class="afl">✓ If they get it right</span><textarea class="ce auto" rows="1" data-qset="Explanation" data-fk="qexpl" placeholder="Why it is right" aria-label="Feedback if they get it right">' + esc(ex) + '</textarea></label>';
        h += '<label class="afr bad"><span class="afl">✗ If they miss it</span><textarea class="ce auto" rows="1" data-qset="Feedback if missed" data-fk="qmiss" placeholder="A hint, or the idea they missed" aria-label="Feedback if they miss it">' + esc(ms) + '</textarea></label></div>';
      } else h += '<button type="button" class="gf-addfb" data-act="gffb">' + ICON.msg + ' Add answer feedback</button>';
      return h;
    }
    function gfWrittenKey(Q, r) {
      var hand = gfHand(Q, r), h = '<div class="gf-autorow"><label class="gf-sw"><input type="checkbox" data-act="gfauto"' + (hand ? '' : ' checked') + '><span class="gf-swk" aria-hidden="true"></span><b>Auto Grade</b></label><span class="gf-tip">' + (hand ? 'Off: you give the points when you read their answers (Results).' : 'On: key words give the points. You can still change any score in Results.') + '</span></div>';
      if (hand) return h;
      var len = lenOf(Q, r);
      h += '<div class="gf-sub">Answer length</div><div class="seg">' + [['short', 'A few words'], ['sentence', '1 sentence'], ['two', '2 sentences'], ['three', '3 sentences']].map(function (o) { return '<button type="button" class="' + (len === o[0] ? 'on' : '') + '" data-act="qlen" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
      if (len !== 'short') h += '<p class="gf-tip">A shorter answer can\'t earn full points, even with every key point.</p>';
      var n = ideaCount(Q, r, 'Idea', 1);
      h += '<div class="gf-sub">Key points <span class="opt">a point counts when the answer uses any one of its key words</span></div>';
      for (var i = 1; i <= n; i++) {
        var hp = splitHint(cell(Q, r, 'Idea ' + i + ' hint'));
        h += '<div class="idea gf-pt"><span class="n">' + i + '</span><div class="gf-ptb"><input class="nm" type="text" value="' + esc(hp.name) + '" placeholder="Point ' + i + ' (a short name, just for you)" data-idea-name="' + i + '" data-fk="in' + i + '" aria-label="Point ' + i + ' name">' + chipBox(Q, r, 'Idea ' + i + ' key words') + '</div>' + (n > 1 ? gfX('ideadel', i, 'Remove point ' + i).replace('data-act="ideadel"', 'data-act="ideadel" data-w="Idea" data-i="' + i + '"') : '') + '</div>';
      }
      h += '<button class="b link sm" type="button" data-act="ideaadd" data-w="Idea">+ Add a key point</button>';
      h += '<p class="gf-rule">' + (n === 1 ? 'Has the point = full points · does not = 0.' : 'All ' + n + ' points = full points · some = part of the points · none = 0.') + ' <button class="learn" type="button" data-act="learn" data-v="match">How key words match ' + (ui.learn.match ? '▾' : '▸') + '</button></p>';
      if (ui.learn.match) h += '<div class="learn-box">Any one of a point\'s words is enough. Long words also match their endings: <b>balance</b> counts balanced and balancing. Capitals don\'t matter. A word right after <b>not</b> or <b>no</b> does not count ("not balanced" is not "balanced"). Type a word and press Enter, or type several with commas between them.</div>';
      var mc = ideaCount(Q, r, 'Misconception', 0);
      if (mc || ui.learn.mis) {
        h += '<div class="gf-sub">Wrong ideas to catch <span class="opt">an answer that uses one of these words can\'t earn full points</span></div>';
        for (var j = 1; j <= mc; j++) h += '<div class="idea mis gf-pt"><span class="n">!</span><div class="gf-ptb">' + chipBox(Q, r, 'Misconception ' + j + ' key words') + '</div>' + gfX('ideadel', j, 'Remove wrong idea ' + j).replace('data-act="ideadel"', 'data-act="ideadel" data-w="Misconception" data-i="' + j + '"') + '</div>';
        h += '<button class="b link sm" type="button" data-act="ideaadd" data-w="Misconception">+ Add a wrong idea</button>';
      } else h += '<button class="b link sm" type="button" data-act="learn" data-v="mis">+ Catch a wrong idea (optional)</button>';
      return h;
    }
    function gfFoot(Q, r, k, key) {
      if (key) return '<div class="gf-foot key"><button class="b link" type="button" data-act="gfkeyoff">Edit question</button><span class="pt-grow"></span><button class="b main gf-done" type="button" data-act="gfkeyoff">Done</button></div>';
      var h = '<div class="gf-foot">';
      if (k !== 'note' && k !== 'other') h += '<button type="button" class="gf-keybtn" data-act="gfkey">' + ICON.key + '<span>Answer key</span><span class="gf-keypts">(' + gfPts(Q, r) + ')</span></button>';
      h += '<span class="pt-grow"></span><span class="gf-kindwrap"><button type="button" class="gf-kind" data-act="gfpick" aria-haspopup="menu" aria-expanded="' + (ui.gfPick === r.id) + '"><span class="gf-pkpic">' + (GF_PICS[k] || '') + '</span><span>' + esc(GF_NAME[k] || cell(Q, r, 'Answer type') || 'Kind') + '</span><span aria-hidden="true">▾</span></button>' + (ui.gfPick === r.id ? gfPicker(k, false) : '') + '</span><span class="gf-vsep"></span>';
      if (k !== 'note' && k !== 'other') h += '<button class="gf-ib" type="button" data-act="gffb" title="Answer feedback" aria-label="Answer feedback">' + ICON.msg + '</button>';
      h += '<button class="gf-ib" type="button" data-act="gfcopy" title="Make a copy" aria-label="Make a copy">' + ICON.copy + '</button>';
      h += '<button class="gf-ib" type="button" data-act="qdel" title="Delete" aria-label="Delete this question">' + ICON.del + '</button>';
      h += '<span class="gf-menuwrap"><button class="gf-ib" type="button" data-act="gfmenu" title="More" aria-label="More" aria-haspopup="menu" aria-expanded="' + (ui.gfMenu === r.id) + '">' + ICON.more + '</button>';
      if (ui.gfMenu === r.id) {
        var Qr = D(route.id).q, at = Qr.rows.indexOf(r);
        h += '<div class="gf-menu" role="menu"><button type="button" role="menuitem" data-act="qmove" data-v="up"' + (at === 0 ? ' disabled' : '') + '>Move up</button><button type="button" role="menuitem" data-act="qmove" data-v="down"' + (at === Qr.rows.length - 1 ? ' disabled' : '') + '>Move down</button>';
        if (k !== 'note') h += '<button type="button" role="menuitem" data-act="pvopen">' + ICON.eye + ' Preview as a student</button>';
        h += '</div>';
      }
      return h + '</span></div>';
    }
    // The kind picker: small pictures in two groups
    function gfPicker(cur, adding) {
      var h = '<div class="gf-picker" role="menu" aria-label="Kind of question">';
      GF_KINDS.forEach(function (g) {
        var items = g[1].filter(function (t) { return gfAllowed(t[0]); });
        if (!items.length) return;
        h += '<div class="gf-pgt">' + g[0] + '</div><div class="gf-pgrid">';
        items.forEach(function (t) { h += '<button type="button" role="menuitem" class="gf-pk' + (t[2] === cur ? ' on' : '') + '" data-act="' + (adding ? 'gfnew' : 'gfkind') + '" data-v="' + esc(t[0]) + '"><span class="gf-pkpic">' + GF_PICS[t[2]] + '</span><span>' + esc(t[1]) + '</span></button>'; });
        h += '</div>';
      });
      return h + '</div>';
    }
    // The side bar that follows the open card
    function gfSide(a, r) {
      var h = '<nav class="gf-side" aria-label="Add to the assignment"><span class="gf-sbw"><button class="gf-sb" type="button" data-act="gfaddq" title="Add a question" aria-label="Add a question" aria-haspopup="menu" aria-expanded="' + (ui.gfPick === '+') + '">' + ICON.plus + '</button>' + (ui.gfPick === '+' ? gfPicker('', true) : '') + '</span>';
      h += '<button class="gf-sb" type="button" data-act="gfimport" title="Import questions" aria-label="Import questions">' + ICON.imp + '</button>';
      if (gfAllowed('note')) h += '<button class="gf-sb" type="button" data-act="gftitle" title="Add a title and text" aria-label="Add a title and text">' + ICON.tt + '</button>';
      h += '<button class="gf-sb" type="button" data-act="picpick" data-v="Picture (Drive or https link)" title="' + (r ? 'Add a picture to the open question' : 'Open a question first, then add its picture') + '" aria-label="Add a picture"' + (r && gfKindOf(D(a.id).q, r) !== 'label' ? '' : ' disabled') + '>' + ICON.pic + '</button>';
      return h + '<button class="gf-sb" type="button" data-act="secadd" title="Add a new part (a heading over the questions after it)" aria-label="Add a new part">' + ICON.part + '</button></nav>';
    }
    // The side bar sits beside the open card, and moves with it
    function gfPlaceSide() {
      var side = main.querySelector('.gf-side'), col = main.querySelector('.gf-col');
      if (!side || !col) return;
      var open = col.querySelector('.gfc.open') || col.querySelector('.gf-head');
      if (!open) { side.style.top = '0px'; return; }
      // beside the open card's top, and kept on screen while the card is (as Google Forms does)
      var base = side.parentNode.getBoundingClientRect().top, cr = open.getBoundingClientRect(), sh = side.offsetHeight;
      var y = Math.max(cr.top, Math.min(90, cr.bottom - sh));
      side.style.top = Math.round(y - base) + 'px';
    }
    window.addEventListener('scroll', function () { if (route.view === 'a' && route.tab === 'questions') gfPlaceSide(); }, { passive: true });
    // Open a card (or the title card: 'dir') without scrolling the page away from it
    function gfGo(id, q) {
      var was = q && main.querySelector('.gfc[data-q="' + CSS.escape(q) + '"]'), y0 = was ? was.getBoundingClientRect().top : null;
      if (QS[id] && QS[id].timer) flushQ(id);
      if (route.q !== (q || null)) { ui.gfKey = null; ui.gfFb = null; ui.rtPop = ''; }
      route.q = q || null; ui.gfPick = null; ui.gfMenu = null;
      try { history.replaceState(null, '', '#assignments/' + encodeURIComponent(id) + '/questions' + (q ? '/' + encodeURIComponent(q) : '')); } catch (e) { /* the address stays as it was */ }
      render();
      var now = q && main.querySelector('.gfc[data-q="' + CSS.escape(q) + '"]');
      if (!now) return;
      if (y0 != null) window.scrollBy(0, now.getBoundingClientRect().top - y0);
      var rc = now.getBoundingClientRect();
      if (rc.top < 70 || rc.top > window.innerHeight - 120) now.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (ui.fresh && ui.fresh === q) {
        ui.fresh = null;
        var qb = now.querySelector('[data-rich]');
        if (qb) { qb.focus({ preventScroll: true }); var s = window.getSelection(), rg = document.createRange(); rg.selectNodeContents(qb); s.removeAllRanges(); s.addRange(rg); }
      }
    }
    // A copy of the question right under it (a new ID: students' answers stay with the first one)
    function gfCopy(id, r) {
      var Q = D(id).q, idH = hd(Q, 'ID'), cells = {};
      Object.keys(r.cells).forEach(function (k) { if (k !== idH && String(r.cells[k]).trim()) cells[k] = r.cells[k]; });
      if (QS[id] && QS[id].timer) flushQ(id);
      toast('Making a copy...');
      line(id, function () {
        return askNow('checkQuestionSave', { id: id, row: 0, after: r.row, cells: cells, quick: true }).then(function (x) {
          if (!x || !x.ok) throw x;
          return askNow('checkQuestionRows', { id: id }).then(function (q) {
            if (!q || !q.ok) throw q;
            takeRows(id, q);
            var made = D(id).q.rows.filter(function (y) { return y.row === x.saved; })[0];
            toast('Copied. The copy is under the first one.');
            if (made) gfGo(id, made.id); else renderSoon();
          });
        });
      });
    }

    // A new kind from the picker. The right answer is kept only when it still means the same thing.
    function gfSetKind(id, Q, r, type) {
      var was = typeCell(Q, r);
      if (type === was) { render(); return; }
      var undo = keepCells(id, r, ['Answer type', 'Right choice', 'Choice 1', 'Choice 2']), rv = cell(Q, r, 'Right choice').trim();
      r.kind = ''; setQ(id, r, 'Answer type', type === 'typed' ? '' : type, 200);
      var tfWord = /^(true|false|t|f|yes|no)$/i.test(rv);
      if (type === 'true/false' && rv && !tfWord) setQ(id, r, 'Right choice', '', 200);
      if ((type === 'multiple choice' || type === 'multiple select' || type === 'dropdown' || type === 'grid') && tfWord) setQ(id, r, 'Right choice', '', 200);
      if (type === 'multiple choice') { var r2 = rightSet(Q, r); if (r2.length > 1) setQ(id, r, 'Right choice', String(r2[0] + 1), 200); }
      if (type === 'typed' && !cell(Q, r, 'Idea 1 key words').trim()) setQ(id, r, 'Grade by hand', 'x', 200);
      if ((type === 'multiple choice' || type === 'multiple select') && !cell(Q, r, 'Choice 1').trim() && !cell(Q, r, 'Choice 2').trim()) { setQ(id, r, 'Choice 1', 'Option 1', 200); setQ(id, r, 'Choice 2', 'Option 2', 200); }
      render();
      var nm = GF_KINDS.reduce(function (o, g) { g[1].forEach(function (t) { if (t[0] === type) o = t[1]; }); return o; }, type === 'note' ? 'Title and text' : type);
      toast('Now a ' + lc(nm) + ' question.', undo);
    }

    /* ---------- Label a picture: boxes on the question's picture; box N's right answers = Idea N key words ---------- */
    function gfBoxes(Q, r) {
      var out = [];
      String(cell(Q, r, 'Boxes on picture') || '').split(/[;\n]/).forEach(function (line) {
        line = line.trim(); if (!line) return;
        var ci = line.lastIndexOf(':'), n = (ci !== -1 ? line.slice(ci + 1) : line).split(',').map(function (x) { return parseFloat(x); });
        if (n.length < 3 || n.slice(0, 3).some(isNaN)) return;
        out.push({ x: n[0], y: n[1], w: n[2], h: isNaN(n[3]) ? 10 : n[3], t: ci !== -1 && !/^box \d+$/i.test(line.slice(0, ci).trim()) ? line.slice(0, ci).trim() : '' });
      });
      return out;
    }
    function gfBoxText(list) {
      var f = function (v) { return Math.round(Math.max(0, Math.min(100, v)) * 10) / 10; };
      return list.map(function (b, k) { return (b.t || 'Box ' + (k + 1)) + ': ' + f(b.x) + ', ' + f(b.y) + ', ' + f(b.w) + ', ' + f(b.h); }).join('\n');
    }
    // BOX RULES: boxes whose right answer isn't words (the cell "Box rules"; its lines are described at scMdParseRules in SelfCheckMedia.gs).
    // gfRules -> { by: { 1: { k: 'any' } | { k: 'num', a, b } | { k: 'sub', a, b } }, empty }. a and b are text while they are being typed.
    function gfRules(Q, r) {
      var out = { by: {}, empty: false };
      String(cell(Q, r, 'Box rules') || '').split('\n').forEach(function (line) {
        line = line.trim();
        if (/^empty rows?\s*:\s*(ok|x|yes)$/i.test(line)) { out.empty = true; return; }
        var m = /^([\d,\s]+):\s*(.*)$/.exec(line), v = m && m[2].trim(), x, one;
        if (!m) return;
        if (/^any$/i.test(v)) one = { k: 'any' };
        else if ((x = /^box\s*(\d*)\s*[-\u2212]\s*box\s*(\d*)$/i.exec(v))) one = { k: 'sub', a: x[1], b: x[2] };
        else if ((x = /^(\S*)\s*to(?:\s+(\S*))?$/i.exec(v))) one = { k: 'num', a: x[1], b: x[2] || '' };
        else return;
        m[1].split(',').forEach(function (n) { n = parseInt(n, 10); if (n) out.by[n] = { k: one.k, a: one.a, b: one.b }; });
      });
      return out;
    }
    function gfRuleText(o) {
      var by = {}, order = [];
      Object.keys(o.by).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) {
        var x = o.by[n], t = x.k === 'any' ? 'any' : x.k === 'num' ? x.a + ' to ' + x.b : 'box ' + x.a + ' - box ' + x.b;
        if (!by[t]) { by[t] = []; order.push(t); }
        by[t].push(n);
      });
      return order.map(function (t) { return by[t].join(', ') + ': ' + t; }).concat(o.empty && order.length ? ['empty rows: ok'] : []).join('\n');
    }
    // Box k (from 1) was taken away: the later ones move up, and a subtraction that used it has to be picked again
    function gfRulesDrop(o, k) {
      var by = {}, to = function (n) { n = Number(n); return !n || n === k ? '' : String(n > k ? n - 1 : n); };
      Object.keys(o.by).forEach(function (n) { n = Number(n); if (n === k) return; var x = o.by[n]; by[n > k ? n - 1 : n] = x.k === 'sub' ? { k: 'sub', a: to(x.a), b: to(x.b) } : x; });
      return { by: by, empty: o.empty };
    }
    function gfRuleBad(o, n, count) {   // what is wrong with box n's rule, or ''
      var x = o.by[n], isNum = function (v) { return /^-?\d+(\.\d+)?$/.test(v); }, src = function (v) { v = Number(v); return v >= 1 && v <= count && v !== n && (!o.by[v] || o.by[v].k === 'num'); };
      if (!x || x.k === 'any') return '';
      if (x.k === 'num') return isNum(x.a) && isNum(x.b) ? '' : 'Box ' + n + ' needs its smallest and largest number';
      return src(x.a) && src(x.b) && x.a !== x.b ? '' : 'Box ' + n + ' needs two other boxes with numbers to subtract';
    }
    function gfRuleSay(x) { return x.k === 'any' ? 'any' : x.k === 'num' ? x.a + (/^-|-/.test(x.a + x.b) ? ' to ' : '-') + x.b : x.a + '\u00a0\u2212\u00a0' + x.b; }
    function gfLabelPic(Q, r, mode) {
      var v = cell(Q, r, 'Picture (Drive or https link)').trim(), bx = gfBoxes(Q, r), ed = mode === 'edit';
      if (!v) return '';
      var h = '<div class="gf-lpic ' + mode + '"><img src="' + esc(gfPicSrc(v)) + '" alt="Picture to label" draggable="false">';
      bx.forEach(function (b, k) {
        h += '<div class="gf-lbox" data-lbox="' + k + '" style="left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + '%;height:' + b.h + '%"><b>' + (k + 1) + '</b>' +
          (ed ? '<button type="button" class="gf-lx" data-act="gflboxdel" data-v="' + k + '" title="Remove box ' + (k + 1) + '" aria-label="Remove box ' + (k + 1) + '">×</button><span class="gf-lrs" data-lrs="' + k + '" aria-hidden="true"></span>' : '') + '</div>';
      });
      return h + '</div>';
    }
    function gfLabelLook(Q, r) {
      if (!cell(Q, r, 'Picture (Drive or https link)').trim()) return '<div class="gf-drawbox">🏷️ The picture students label goes here</div>';
      var cap = cell(Q, r, 'Picture caption');
      return gfLabelPic(Q, r, 'look') + (cap ? '<p class="gf-cap">' + esc(cap) + '</p>' : '');
    }
    function gfLabelEdit(Q, r) {
      if (!cell(Q, r, 'Picture (Drive or https link)').trim()) return '<div class="gf-picnone gf-lnone"><span class="gf-tip">Drag the picture students will label here, or <button type="button" class="b link" data-act="picpick" data-v="Picture (Drive or https link)">choose a picture</button>.</span></div>';
      var n = gfBoxes(Q, r).length;
      return '<p class="gf-tip">Click the picture where a label goes to add a box. Drag a box to move it, or drag its corner to make it bigger.</p>' + gfLabelPic(Q, r, 'edit') +
        '<div class="gf-lbar"><span class="gf-lcount">' + n + ' box' + (n === 1 ? '' : 'es') + '</span><button class="b sm" type="button" data-act="picpick" data-v="Picture (Drive or https link)">Replace picture</button>' +
        '<input class="field" type="text" value="' + esc(cell(Q, r, 'Picture caption')) + '" placeholder="Caption under it (optional)" data-qset="Picture caption" data-fk="qpcap" aria-label="Picture caption"></div>';
    }
    function gfLabelKey(Q, r) {
      var bx = gfBoxes(Q, r);
      if (!bx.length) return '<p class="gf-tip">Put boxes on the picture first (Edit question, then click the picture).</p>';
      var h = '<div class="gf-sub">Right answers for each box</div><div class="gf-lkey">' + gfLabelPic(Q, r, 'key') + '<div class="gf-lkeys">';
      bx.forEach(function (b, k) { h += '<div class="gf-lkrow"><b>' + (k + 1) + '</b>' + chipBox(Q, r, 'Idea ' + (k + 1) + ' key words', 'flush') + '</div>'; });
      return h + '</div></div><p class="gf-tip">Any one of the words in a box\'s row is right for that box. Capitals don\'t matter.</p>';
    }
    function gfLabelProblems(Q, r) {
      var out = [], bx = gfBoxes(Q, r);
      if (!cell(Q, r, 'Picture (Drive or https link)').trim()) out.push('No picture yet');
      else if (!bx.length) out.push('No boxes on the picture yet');
      var ru = gfRules(Q, r);
      bx.forEach(function (b, k) { if (ru.by[k + 1]) { var bad = gfRuleBad(ru, k + 1, bx.length); if (bad) out.push(bad); } else if (!chips(cell(Q, r, 'Idea ' + (k + 1) + ' key words')).length) out.push('Box ' + (k + 1) + ' has no right answer yet'); });
      return out;
    }
    // A box taken away: the boxes after it move up one, and so do their answers
    function gfBoxDel(id, Q, r, k) {
      var bx = gfBoxes(Q, r), names = ['Boxes on picture', 'Box rules'];
      for (var j = k + 1; j <= bx.length; j++) names.push('Idea ' + j + ' key words');
      var undo = keepCells(id, r, names);
      for (var i = k + 1; i < bx.length; i++) setQ(id, r, 'Idea ' + i + ' key words', cell(Q, r, 'Idea ' + (i + 1) + ' key words'), 300);
      setQ(id, r, 'Idea ' + bx.length + ' key words', '', 300);
      if (cell(Q, r, 'Box rules')) setQ(id, r, 'Box rules', gfRuleText(gfRulesDrop(gfRules(Q, r), k + 1)), 300);
      bx.splice(k, 1);
      setQ(id, r, 'Boxes on picture', gfBoxText(bx), 300);
      render();
      toast('Box ' + (k + 1) + ' taken away.', undo);
    }

    /* ---------- importing: a whole test pasted in as text ---------- */
    // 1. What is ...?   then choices a line each (A. / B) / a.), the right one marked with * (or a line "Answer: B").
    // True / False lines make a true or false question; no choices make a written answer; ___ makes a dropdown.
    function gfParse(text) {
      var out = [], cur = null;
      var push = function () { if (cur && cur.q.trim()) out.push(cur); cur = null; };
      String(text || '').replace(/\r/g, '').split('\n').forEach(function (raw) {
        var t = raw.trim(), m;
        if (!t) return;
        if ((m = /^(?:q(?:uestion)?\s*)?(\d{1,3})\s*[.)]\s*(.+)$/i.exec(t))) { push(); cur = { q: m[2], ch: [], right: [] }; return; }
        if (!cur) { cur = { q: t, ch: [], right: [] }; return; }
        if ((m = /^(?:answer|key|correct(?: answer)?)\s*[:=-]\s*(.+)$/i.exec(t))) { m[1].split(/[,;\s]+/).forEach(function (p) { if (/^[a-l]$/i.test(p)) cur.right.push(p.toUpperCase().charCodeAt(0) - 65); else if (/^(true|false)$/i.test(p)) cur.tf = p.toUpperCase(); }); return; }
        if ((m = /^(\*)?\s*([a-l])\s*[.)]\s*(\*)?\s*(.+?)\s*(\*)?$/i.exec(t)) && (cur.ch.length || /^a$/i.test(m[2]))) {
          if (m[1] || m[3] || m[5]) cur.right.push(cur.ch.length);
          cur.ch.push(m[4]); return;
        }
        if ((m = /^(\*)?\s*(true|false)\s*(\*)?$/i.exec(t))) { cur.tfl = true; if (m[1] || m[3]) cur.tf = m[2].toUpperCase(); return; }
        if (cur.ch.length) cur.ch[cur.ch.length - 1] += ' ' + t; else cur.q += '\n' + t;
      });
      push();
      return out.map(function (x) {
        var cells = { Question: x.q.trim() };
        if (x.ch.length >= 2) {
          x.ch.forEach(function (c, i) { cells['Choice ' + (i + 1)] = c; });
          var rs = x.right.filter(function (v, i, all) { return v < x.ch.length && all.indexOf(v) === i; }).sort();
          cells['Answer type'] = rs.length > 1 ? 'multiple select' : 'multiple choice';
          if (rs.length) cells['Right choice'] = rs.map(function (v) { return numOut(v + 1, x.ch); }).join(', ');
          return { cells: cells, kind: rs.length > 1 ? 'select' : 'choice' };
        }
        if (x.tfl || x.tf) { cells['Answer type'] = 'true/false'; if (x.tf) cells['Right choice'] = x.tf; return { cells: cells, kind: 'tf' }; }
        if (/_{3,}/.test(x.q)) { cells['Answer type'] = 'dropdown'; return { cells: cells, kind: 'drop' }; }
        cells['Grade by hand'] = 'x'; cells.Points = '1';
        return { cells: cells, kind: 'written' };
      });
    }
    function gfImportDlg() {
      var h = '<h2>Import questions</h2><p class="lede">Paste the questions in, numbered. Put each answer choice on its own line (A. B. C.) and a <b>*</b> in front of the right one, or add a line like <b>Answer: B</b>. True / False lines make a true or false question; a question with no choices becomes a written answer.</p>';
      h += '<textarea id="gfImp" class="field" rows="12" placeholder="1. Which force slows a sliding box?&#10;A. Gravity&#10;*B. Friction&#10;C. Magnetism&#10;&#10;2. A moving object keeps moving unless a force acts on it.&#10;*True&#10;False&#10;&#10;3. Explain why a ball rolling on grass stops sooner than on a floor."></textarea>';
      h += '<p id="gfImpSay" class="gf-tip" aria-live="polite">Nothing pasted yet.</p><div class="dlg-foot"><label class="b" style="position:relative;overflow:hidden">Open a text file<input type="file" id="gfImpFile" accept=".txt,text/plain" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><span class="pt-grow"></span><button class="b" type="button" data-act="close">Cancel</button> <button class="b main" type="button" id="gfImpGo" disabled>Add them</button></div>';
      openLayer(h);
      var box = document.getElementById('gfImp'), say = document.getElementById('gfImpSay'), go0 = document.getElementById('gfImpGo'), got = [];
      var look = function () {
        got = gfParse(box.value);
        var by = {}; got.forEach(function (x) { by[x.kind] = (by[x.kind] || 0) + 1; });
        var noKey = got.filter(function (x) { return (x.kind === 'choice' || x.kind === 'select' || x.kind === 'tf') && !x.cells['Right choice']; }).length;
        say.textContent = got.length ? 'Found ' + plural(got.length, 'question') + ': ' + Object.keys(by).map(function (k) { return by[k] + ' ' + lc(GF_NAME[k]); }).join(', ') + '.' + (noKey ? ' ' + plural(noKey, 'question') + ' with no right answer marked: you can pick it on the card after.' : '') : 'Nothing found yet. Start each question with its number, like 1.';
        go0.disabled = !got.length;
      };
      box.addEventListener('input', look);
      document.getElementById('gfImpFile').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; f.text().then(function (t) { box.value = t; look(); }); });
      go0.addEventListener('click', function () { var list = got.slice(); if (!list.length) return; closeLayer(); gfImportRun(A().id, list); });
      box.focus();
    }
    function gfImportRun(id, list) {
      var Q = D(id).q, last = Q.rows.length ? Q.rows[Q.rows.length - 1].row : 0, done = 0;
      if (QS[id] && QS[id].timer) flushQ(id);
      var wait = toast('Adding ' + plural(list.length, 'question') + '...');
      list.forEach(function (x) {
        line(id, function () {
          return askNow('checkQuestionSave', { id: id, row: 0, after: last, cells: x.cells, quick: true }).then(function (y) { if (!y || !y.ok) throw y; last = y.saved || last + 1; done++; });
        });
      });
      line(id, function () {
        return askNow('checkQuestionRows', { id: id }).then(function (q) {
          if (wait) wait.remove();
          if (!q || !q.ok) throw q;
          takeRows(id, q); keep(); render();
          toast('Added ' + plural(done, 'question') + '. Check each one.');
        });
      });
    }

    // The match table's rows and right answers, read from its cells (Choice 1..n = column heads, Grid rows one per line, Right choice)
    function gridModel(Q, r) {
      var src = cell(Q, r, 'Grid rows') + '\u0001' + cell(Q, r, 'Right choice');
      if (r.g && r.g.src === src) return r.g;
      var raw = cell(Q, r, 'Grid rows'), rows = raw.split(raw.indexOf('\n') !== -1 ? /\s*\n\s*/ : /\s*\|\s*/).map(function (x) { return x.trim(); }).filter(String);
      var n = choiceCount(Q, r), heads = [];
      for (var i = 1; i <= n; i++) heads.push(lc(cell(Q, r, 'Choice ' + i)).trim());
      var rv = cell(Q, r, 'Right choice'), parts = rv ? rv.split(rv.indexOf('|') !== -1 ? /\s*\|\s*/ : /\s*[,;]\s*/) : [];
      var right = rows.map(function (x, j) {
        var p = String(parts[j] == null ? '' : parts[j]).trim(), low = lc(p);
        var pn = numIn2(p, heads); if (pn !== null && pn >= 0) return pn;
        var at = heads.indexOf(low);
        if (at === -1 && /^[tf]$/.test(low)) heads.forEach(function (h, k2) { if (at === -1 && h.charAt(0) === low) at = k2; });
        return at;
      });
      if (!rows.length) { rows = ['', '']; right = [-1, -1]; }
      return (r.g = { src: src, rows: rows, right: right });
    }
    function gridSave(id, Q, r) {
      var g = r.g, keepJ = [];
      g.rows.forEach(function (x, j) { if (String(x).trim()) keepJ.push(j); });
      var rowsCell = keepJ.map(function (j) { return String(g.rows[j]).replace(/\s*\n\s*/g, ' ').trim(); }).join('\n');
      var rightCell = keepJ.map(function (j) { return g.right[j] >= 0 ? String(g.right[j] + 1) : ''; }).join(', ');
      setQ(id, r, 'Grid rows', rowsCell, 500);
      setQ(id, r, 'Right choice', rightCell, 500);
      g.src = cell(Q, r, 'Grid rows') + '\u0001' + cell(Q, r, 'Right choice');
    }
    // Dropdown in a sentence: the words every menu offers (Choice 1..n) and the right one for each ___ (Right choice: 1, 2)
    function dropModel(Q, r) {
      var blanks = (plainQ(cell(Q, r, 'Question')).match(/_{3,}/g) || []).length, n = choiceCount(Q, r);
      var rv = cell(Q, r, 'Right choice').trim(), parts = rv ? rv.split(rv.indexOf('|') !== -1 ? /\s*\|\s*/ : /\s*[,;]\s*/) : [], right = [], all = [];
      for (var c = 1; c <= n; c++) all.push(cell(Q, r, 'Choice ' + c));
      for (var j = 0; j < blanks; j++) {
        var p = String(parts[j] == null ? '' : parts[j]).trim(), at = numIn2(p, all);
        if (at === null) at = -1;
        if (at === -1 && p) for (var i = 0; i < n; i++) if (at === -1 && lc(cell(Q, r, 'Choice ' + (i + 1))).trim() === lc(p)) at = i;
        right.push(at);
      }
      return { blanks: blanks, n: n, right: right };
    }
    function dropSave(id, r, right) { setQ(id, r, 'Right choice', right.map(function (x) { return x >= 0 ? String(x + 1) : ''; }).join(', '), 300); }
    // Key words as chips, and a box to type more ("+ word")
    function chipBox(Q, r, name, cls) {
      var v = cell(Q, r, name), h = '';
      if (advancedKeys(v)) return '<div class="kw adv"><input type="text" value="' + esc(v) + '" data-qset="' + esc(name) + '" data-fk="kw-' + esc(name) + '" aria-label="' + esc(name) + '"><small>Special key words (with + or @). Type them the same way as in the Sheet.</small></div>';
      h += '<div class="kw' + (cls ? ' ' + cls : '') + '">';
      chips(v).forEach(function (k, j) { h += '<span class="k">' + esc(k) + '<button type="button" data-act="kwdel" data-h="' + esc(name) + '" data-j="' + j + '" aria-label="Take out ' + esc(k) + '">×</button></span>'; });
      return h + '<input type="text" placeholder="+ word" data-kw="' + esc(name) + '" data-fk="kw-' + esc(name) + '" aria-label="Add a key word (press Enter)"></div>';
    }
    function lenOf(Q, r) {
      var ms = cell(Q, r, 'Minimum sentences').trim(), sh = /^(x|yes|y|true)$/i.test(cell(Q, r, 'allow short answer').trim());
      if (ms && Number(ms) >= 2) return Number(ms) >= 3 ? 'three' : 'two';
      if (sh) return 'short';
      return 'sentence';
    }

    // Any other kind of question: its columns, as the Sheet has them
    var PLAIN = ['ID', 'Question', 'Answer type', 'Points', 'Section', 'Picture (Drive or https link)', 'Picture caption', 'Picture place', 'Grade by hand'];
    function gfRawHtml(Q, r) {
      var a = A(), h = '<p class="gf-tip">This kind of question is set up with the columns below, the same way as in the Google Sheet.' + (a && a.sheetUrl ? ' <a href="' + esc(a.sheetUrl) + '" target="_blank" rel="noopener">Open the Sheet</a>' : '') + '</p><div class="rawf">';
      Q.head.forEach(function (hname) {
        if (!hname || PLAIN.indexOf(hname) !== -1) return;
        var v = r.cells[hname] == null ? '' : String(r.cells[hname]);
        h += '<label><span>' + esc(hname) + '</span><textarea class="field auto" rows="1" data-qset="' + esc(hname) + '" data-fk="raw-' + esc(hname) + '">' + esc(v) + '</textarea></label>';
      });
      return h + '</div>';
    }

    /* ---------- Try it ---------- */
    function tryHtml(a, Q, r, w) {
      if (w === 'choice' || w === 'tf') {
        var opts = w === 'tf' ? ['True', 'False'] : [], right = w === 'tf' ? [/^(true|t|1|yes)$/.test(lc(cell(Q, r, 'Right choice')).trim()) ? 0 : /^(false|f|2|no)$/.test(lc(cell(Q, r, 'Right choice')).trim()) ? 1 : -1] : rightSet(Q, r);
        if (w === 'choice') for (var i = 0; i < choiceCount(Q, r); i++) opts.push(cell(Q, r, 'Choice ' + (i + 1)) || '(empty choice ' + (i + 1) + ')');
        var pick = ui.picked[r.id], h = '<div class="try"><h4>Try it</h4><p>Click a choice the way a student would.</p><div class="choices-try">';
        opts.forEach(function (o, j) { h += '<button type="button" data-act="pick" data-v="' + j + '" class="' + (pick === j ? (right.indexOf(j) !== -1 ? 'picked-right' : 'picked-wrong') : '') + '">' + (isPicLink(o) ? '<img class="trypic" src="' + esc(picSrc(o, 300)) + '" alt="Picture choice ' + (j + 1) + '">' : esc(o)) + '</button>'; });
        h += '</div>';
        if (pick != null) {
          var ok = right.indexOf(pick) !== -1, fb = w === 'choice' ? cell(Q, r, 'Choice ' + (pick + 1) + ' feedback') : '';
          h += '<div class="verdict ' + (right[0] < 0 || !right.length ? 'blank' : ok ? 'green' : 'red') + '">' + (right[0] < 0 || !right.length ? 'No right answer is picked yet.' : ok ? '● Right' : '● Not right') + '</div>';
          if (fb) h += '<div class="found">They see: ' + esc(fb) + '</div>';
          if (ok && cell(Q, r, 'Explanation')) h += '<div class="found">Then: ' + esc(cell(Q, r, 'Explanation')) + '</div>';
        }
        return h + '</div>';
      }
      if (w !== 'written' && w !== 'short') return '<div class="try"><h4>Try it</h4><p>Open <b>Preview as a student</b> at the top to try this kind of question.</p></div>';
      var t = ui.tryText[r.id] || '';
      var h2 = '<div class="try"><h4>Try it</h4><p>Type an answer the way a student would. It is checked the same way, but nothing is saved.</p>';
      h2 += '<textarea class="tbox" id="asgTry" data-fk="try" data-in="try" placeholder="Type a student answer...">' + esc(t) + '</textarea><div id="asgTryOut"></div>';
      if (w === 'written') h2 += '<div class="keep" id="asgKeep"' + (t.trim() ? '' : ' hidden') + '><span>Keep it as a sample answer:</span><button class="b sm" type="button" data-act="keep" data-v="green">✓ Should be green</button><button class="b sm" type="button" data-act="keep" data-v="not">✗ Should not be green</button></div>';
      h2 += '</div>';
      if (w !== 'written') return h2;
      h2 += '<div class="tests"><h4>Sample answers</h4><p>Answers you keep to prove the key words work. <b>Students never see them.</b> If one stops coming out right, it shows as a fix on the left.</p>';
      h2 += '<label class="tl ok">✓ An answer that should be green<textarea class="field auto" rows="1" data-qset="Example answer" data-fk="exg" placeholder="Like: Friction pushes against the motion, so it slows down.">' + esc(cell(Q, r, 'Example answer')) + '</textarea></label>';
      h2 += '<label class="tl bad">✗ An answer that should not be green<textarea class="field auto" rows="1" data-qset="Example wrong answer" data-fk="exw" placeholder="Like: It runs out of force.">' + esc(cell(Q, r, 'Example wrong answer')) + '</textarea></label>';
      return h2 + '</div>';
    }
    var tryTimer = 0, trySeq = 0, tryLast = {};
    function paintTry() {
      var a = find(route.id), box = document.getElementById('asgTry'), out = document.getElementById('asgTryOut');
      if (!a || !box || !out) return;
      var r = curRow(a), t = box.value, key = r && r.id + '|' + t, got = tryLast[key];
      var keepRow = document.getElementById('asgKeep'); if (keepRow) keepRow.hidden = !t.trim();
      box.className = 'tbox' + (got && got.status !== 'blank' ? ' st-' + STATUS_CLS[got.status] : '');
      if (!t.trim()) { out.innerHTML = '<div class="verdict blank">Waiting for an answer...</div>'; return; }
      if (!got) { out.innerHTML = '<div class="verdict blank">Checking...</div>'; return; }
      if (got.error) { out.innerHTML = '<div class="verdict red">' + esc(got.error) + '</div>'; return; }
      out.innerHTML = '<div class="verdict ' + STATUS_CLS[got.status] + '">● ' + esc(STATUS_WORD[got.status] || got.word) + '</div>' + (got.message ? '<div class="found">The student sees: <i>' + esc(got.message) + '</i></div>' : '');
    }
    // Checked by Class Pass the way a student's answer is (checkAnswer as the teacher: graded, never saved), once
    // the question's own changes are saved
    function tryCheck() {
      clearTimeout(tryTimer);
      tryTimer = setTimeout(function () {
        var a = find(route.id), box = document.getElementById('asgTry');
        if (!a || !box) return;
        var r = curRow(a), t = box.value, id = a.id, n = ++trySeq;
        if (!r || !t.trim()) return paintTry();
        var key = r.id + '|' + t;
        if (tryLast[key]) return paintTry();
        qIdle(id).then(function () {
          var ans = {}; ans[r.id] = t;
          return askNow('checkAnswer', { id: id, q: r.id, answers: ans });
        }).then(function (x) {
          tryLast[key] = x && x.ok && x.result ? x.result : { error: problem(x) };
          if (n === trySeq) paintTry();
        }, function () { tryLast[key] = { error: problem(null) }; if (n === trySeq) paintTry(); });
      }, 700);
    }

    /* ================= Settings ================= */
    // A setting's value (undefined when it is not loaded yet, or not one this kind of assignment has)
    function srow(id, key) { var st = S.D[id] && S.D[id].settings; return st && st.byKey ? st.byKey[key] : undefined; }
    function sv(id, key) { var r = srow(id, key); return r ? r.value : undefined; }
    function has(id, key) { return !!srow(id, key); }
    // The directions students read. Until the teacher types some, they are the ready-made ones for this label (introShown).
    function introShown(id) {
      var v = sv(id, 'intro'), st = S.D[id] && S.D[id].settings;
      return v !== undefined && st.introUsual && st.introShown && v === st.introAt ? st.introShown : v;
    }
    function indexSettings(st) {
      st.byKey = {};
      (st.groups || []).forEach(function (g) { g.rows.forEach(function (r) { st.byKey[r.key] = r; }); });
      if (st.introAt === undefined && st.byKey.intro) st.introAt = st.byKey.intro.value;
    }
    // What a row holds while it waits to be saved: the same kind of value Class Pass answers
    function localValue(row, value) {
      if (row.type === 'yes') return value === true || value === 'true';
      if (row.type === 'number' || row.type === 'percent') {
        var t = String(value == null ? '' : value).trim(), isPct = /%$/.test(t), n = Number(t.replace(/%$/, '').trim());
        if (t === '' || !isFinite(n)) return row.value;
        return row.type === 'percent' ? (isPct || n > 1 ? n / 100 : n) : n;
      }
      return value == null ? '' : String(value);
    }

    /* Saving settings in the background. A change shows the moment it is made. Changes made close together go as one
       request (checkSettingMany), one request at a time per assignment, so they land in order. The answer key goes
       to the site once the clicking stops (checkQuickPush). If Class Pass says no, the old value comes back. */
    var SV = {};
    function svState(id) { return SV[id] = SV[id] || { values: {}, was: {}, timer: 0, busy: false, push: 0, sticky: false, waiting: false }; }
    var STICKY = ['kind', 'layout', 'smallWins', 'levels', 'wordBank', 'tsLeave', 'disputes', 'tsFix', 'lockAfterTurnIn', 'tsWins', 'tsLevels', 'tsGame', 'tsWatch', 'tsLesson', 'tsEscape', 'vdPart2'];
    var ONE_OF = ['tsGame', 'tsWatch', 'tsLesson', 'tsEscape'];   // played, watched, taught or escaped from: never two at once
    function setS(id, values, words) {
      var st = S.D[id] && S.D[id].settings, s = svState(id), undo = {};
      if (!st) return;
      if (adHold(id)) {
        var d0 = ad(id);
        Object.keys(values).forEach(function (k) { var row = st.byKey[k]; if (!row) return; if (!(k in d0.wasS)) d0.wasS[k] = row.value; d0.sset[k] = values[k]; row.value = localValue(row, values[k]); });
        if (!main.querySelector('.asg-savebar')) renderSoon(); else paintBar();
        return;
      }
      Object.keys(values).forEach(function (k) {
        var row = st.byKey[k];
        if (!row) return;
        undo[k] = row.type === 'percent' ? pct(row.value) + '%' : row.value;
        if (!(k in s.was) && !(k in s.values)) s.was[k] = row.value;
        s.values[k] = values[k];
        if (STICKY.indexOf(k) !== -1 || (k === 'intro' && !String(values[k]).trim())) s.sticky = true;   // (no directions: the ready-made ones show again)
        row.value = localValue(row, values[k]);
        if (ONE_OF.indexOf(k) !== -1) {
          // a game, a Video Check or a Live Lesson, never two: turning one on turns the other off, here now and on the server the same way (scVdOneOf)
          ONE_OF.forEach(function (n) { var not = n !== k && st.byKey[n];
          if (row.value === true && not && not.value === true) { if (!(not.key in undo)) undo[not.key] = true; if (!(not.key in s.was) && !(not.key in s.values)) s.was[not.key] = true; s.values[not.key] = false; not.value = false; } });
          gameAt[id] = Date.now(); gameSet(id);
        }
      });
      if (!s.waiting) { s.waiting = true; saving(1); }
      clearTimeout(s.timer); clearTimeout(s.push);
      s.timer = setTimeout(function () { sendS(id); }, 300);
      if (words) toast(words, function () { setS(id, undo); renderSoon(); toast('Undone.'); });
      keep();
    }
    // Turned into a game or a Video Check, or back: the list's own mark follows at once
    var gameAt = {};
    function gameSet(id) { var a = find(id); if (a) { a.game = sv(id, 'tsGame') === true; a.watch = !a.game && sv(id, 'tsWatch') === true; a.lesson = !a.game && !a.watch && sv(id, 'tsLesson') === true; a.escape = !a.game && !a.watch && !a.lesson && sv(id, 'tsEscape') === true; } }
    function sendS(id) {
      var s = svState(id);
      if (s.busy) return;
      if (s.waiting) { s.waiting = false; saving(-1); }
      if (!Object.keys(s.values).length) return;
      var values = s.values, was = s.was, sticky = s.sticky;
      s.values = {}; s.was = {}; s.sticky = false; s.busy = true;
      saving(1);
      askNow('checkSettingMany', { id: id, values: values, push: false, rows: sticky }).then(function (x) { done(x); }, function () { done(null); });
      function done(x) {
        s.busy = false; saving(-1);
        var st = S.D[id] && S.D[id].settings;
        if (!x || !x.ok) {
          Object.keys(was).forEach(function (k) { if (!(k in s.values) && st && st.byKey[k]) st.byKey[k].value = was[k]; });
          if (ONE_OF.some(function (n) { return n in was; })) gameSet(id);
          lastBad = problem(x); toast('Not saved: ' + lastBad, null, true); paintSaved(); renderSoon();
        } else {
          lastBad = '';
          if (st) Object.keys(x.values || {}).forEach(function (k) { if (!(k in s.values) && st.byKey[k]) st.byKey[k].value = x.values[k]; });
          if (ONE_OF.some(function (n) { return n in values; })) gameAt[id] = Date.now();   // a list on its way now can still be the old one
          if (x.settings && x.settings.ok) { S.D[id].settings = x.settings; indexSettings(x.settings); overlaySettings(id); renderSoon(); }
          if ('kind' in values) { var a = find(id); if (a) a.kind = sv(id, 'kind'); renderSoon(); }
        }
        keep();
        if (Object.keys(s.values).length) { sendS(id); return; }
        if (x && x.ok) s.push = setTimeout(function () { askNow('checkQuickPush', { id: id }).then(null, function () {}); }, 2000);
      }
    }
    // What still waits to be saved goes over what Class Pass answered (it may have read the Sheet before)
    function overlaySettings(id) {
      var st = S.D[id] && S.D[id].settings, s = SV[id];
      if (!st) return;
      indexSettings(st);
      if (s) Object.keys(s.values).forEach(function (k) { var r = st.byKey[k]; if (r) r.value = localValue(r, s.values[k]); });
      if (AD && AD.id === id) Object.keys(AD.sset).forEach(function (k) { var r = st.byKey[k]; if (r) { AD.wasS[k] = r.value; r.value = localValue(r, AD.sset[k]); } });   // what waits for Save stays on top
    }

    /* ---------- the pieces of a card ---------- */
    var used = {};   // the settings a card showed, so the rest go in More settings
    function sw(id, key, on, invert) { return '<button type="button" class="sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '" data-act="tog" data-k="' + key + '"' + (invert ? ' data-inv="1"' : '') + '></button>'; }
    function tg(id, key, title, say, thumb, invert) {
      if (!has(id, key)) return '';
      used[key] = 1;
      var on = invert ? !sv(id, key) : !!sv(id, key);
      var h = '<div class="tg">' + sw(id, key, on, invert) + '<div class="t"><b>' + title + '</b><span>' + say + '</span></div>';
      return h + (thumb ? '<div class="thumb' + (on ? '' : ' off') + '">' + thumb + '</div>' : '<span></span>') + '</div>';
    }
    function preset(group, v, on, title, say) { return '<button type="button" class="preset' + (on ? ' on' : '') + '" data-act="preset" data-g="' + group + '" data-v="' + esc(v) + '" aria-pressed="' + !!on + '"><b>' + title + '</b>' + say + '</button>'; }
    // mode: 'pct' a percent row (0.2 shows 20), 'frac' a number kept as a share (0.6 shows 60), else as it is
    function numIn(id, key, label, small, mode) {
      if (!has(id, key)) return '';
      used[key] = 1;
      var v = sv(id, key), shown = mode === 'pct' || mode === 'frac' ? pct(v) : v;
      return '<div class="num"><label for="n-' + key + '">' + label + '</label><input id="n-' + key + '" type="number" step="any" inputmode="decimal" value="' + esc(shown) + '" data-sset="' + key + '"' + (mode ? ' data-mode="' + mode + '"' : '') + ' data-fk="n-' + key + '">' + (small ? '<small>' + small + '</small>' : '<small></small>') + '</div>';
    }
    function textIn(id, key, label, ph, small, long) {
      if (!has(id, key)) return '';
      used[key] = 1;
      var v = sv(id, key);
      return '<div class="form-row"><label for="t-' + key + '">' + label + '</label>' + (long ? '<textarea class="field auto" id="t-' + key + '" rows="2" data-sset="' + key + '" data-fk="t-' + key + '" placeholder="' + esc(ph || '') + '">' + esc(v) + '</textarea>' : '<input class="field" id="t-' + key + '" type="text" value="' + esc(v) + '" placeholder="' + esc(ph || '') + '" data-sset="' + key + '" data-fk="t-' + key + '">') + (small ? '<small class="why">' + small + '</small>' : '') + '</div>';
    }
    function segOf(id, key, opts) {
      if (!has(id, key)) return '';
      used[key] = 1;
      var v = sv(id, key);
      return '<div class="seg">' + opts.map(function (o) { return '<button type="button" class="' + (String(v) === String(o[0]) ? 'on' : '') + '" data-act="setv" data-k="' + key + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(v) === String(o[0])) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    }
    function solo(title, say, body) { return '<div class="tg solo"><div class="t"><b>' + title + '</b>' + (say ? '<span>' + say + '</span>' : '') + body + '</div></div>'; }
    var jumps = [];   // the cards on the Settings tab, for the list beside them
    function card(icon, title, sub, body) { if (body) jumps.push([icon, title]); return body ? '<div class="card" data-card="' + jumps.length + '"><h3><span class="ico">' + icon + '</span>' + title + '</h3>' + (sub ? '<div class="sub">' + sub + '</div>' : '<div class="gap"></div>') + '<div class="in-card">' + body + '</div></div>' : ''; }
    function dep(on, body) { return '<div class="' + (on ? '' : 'dep-off') + '">' + body + '</div>'; }
    function moreBtn(key, closed, open) { return '<button class="more" type="button" data-act="more" data-v="' + key + '" aria-expanded="' + !!ui.more[key] + '">' + (ui.more[key] ? open : closed) + '</button>'; }
    function matches(id, set) { return Object.keys(set).every(function (k) { var v = sv(id, k); return v === undefined || Math.abs(Number(v) - Number(set[k])) < 0.001 || v === set[k]; }); }
    function scoreEx(id, pts, g, y, r) {
      var cg = Number(sv(id, 'creditGreen')), cy = Number(sv(id, 'creditYellow')), cr = Number(sv(id, 'creditRed')), at = Number(sv(id, 'fullCreditAt')) || 0.85, step = Number(sv(id, 'roundTo')) || 0.5;
      if (!isFinite(cg)) cg = 1; if (!isFinite(cy)) cy = 0.6; if (!isFinite(cr)) cr = 0.1;
      var share = (g * cg + y * cy + r * cr) / (g + y + r), raw = Math.min(1, share / Math.max(0.01, at)) * pts;
      return Math.round(raw / step) * step;
    }

    /* ---------- the cards ---------- */
    function gradingCard(a) {
      var id = a.id;
      if (!has(id, 'creditYellow') && !has(id, 'fullCreditAt')) return '';
      var pick = matches(id, GRADING.forgiving) ? 'forgiving' : matches(id, GRADING.standard) ? 'standard' : matches(id, GRADING.strict) ? 'strict' : 'custom', pts = a.points || 10;
      var b = '<div class="presets">' + preset('grading', 'forgiving', pick === 'forgiving', 'Forgiving', 'Mostly yellow is still a good grade') + preset('grading', 'standard', pick === 'standard', 'Standard', 'Mostly green with some yellow = full points') + preset('grading', 'strict', pick === 'strict', 'Strict', 'Full points only when everything is green') + '</div>';
      b += '<div class="means">On this ' + plural(pts, 'point') + ' assignment with 10 questions: <b>6 green, 3 yellow, 1 red</b> gets <b>' + num(scoreEx(id, pts, 6, 3, 1)) + ' / ' + pts + '</b>. <b>8 green, 2 yellow</b> gets <b>' + num(scoreEx(id, pts, 8, 2, 0)) + ' / ' + pts + '</b>. All yellow gets <b>' + num(scoreEx(id, pts, 0, 10, 0)) + ' / ' + pts + '</b>.</div>';
      b += moreBtn('grading', 'Change the numbers ▸', 'Hide the numbers ▾') + (pick === 'custom' ? ' <span class="tagnote">your own numbers</span>' : '');
      if (ui.more.grading) {
        b += '<div class="custom"><div class="nums">' + numIn(id, 'creditGreen', 'Green earns (%)', 'of a question', 'frac') + numIn(id, 'creditYellow', 'Yellow earns (%)', 'usually 60', 'frac') + numIn(id, 'creditRed', 'Red earns (%)', 'a little for trying', 'frac') +
          numIn(id, 'fullCreditAt', 'Full points at (%)', 'of all the credit', 'pct') + numIn(id, 'roundTo', 'Round grades to', '0.5 = half points, 1 = whole') + numIn(id, 'minLength', 'Shortest green answer', 'letters (25 is about 5 words)') + '</div>';
        b += '<p class="why">"Shortest green answer" stops one-word answers from turning green. Questions set to "A word or two" skip it.</p></div>';
      } else ['creditGreen', 'creditYellow', 'creditRed', 'fullCreditAt', 'roundTo', 'minLength'].forEach(function (k) { used[k] = 1; });
      return card('🎯', 'How is it graded?', 'Every answer turns green, yellow or red. This decides the points.', b);
    }
    function hasTries(a) {
      var Q = S.D[a.id] && S.D[a.id].q;
      if (!Q) return true;
      return Q.rows.some(function (r) { var w = qtypeOf(Q, r); return w === 'choice' || w === 'tf' || w === 'short' || /dropdown/.test(lc(cell(Q, r, 'Answer type'))); });
    }
    function triesCard(a) {
      var id = a.id;
      if (!has(id, 'trTriesChoice')) return '';
      if (!hasTries(a)) { ['trTriesChoice', 'trTriesTf', 'trTriesShort', 'trCredit', 'trWrongCredit', 'trHintFirst', 'trShuffle'].forEach(function (k) { used[k] = 1; }); return '<p class="why gapl">Tries settings are hidden: this assignment has no multiple choice, true or false or one-word questions.</p>'; }
      var b = '<div class="nums">' + numIn(id, 'trTriesChoice', 'Tries on multiple choice', '') + numIn(id, 'trTriesTf', 'Tries on true or false', '1 is best: there are only 2 choices') + numIn(id, 'trTriesShort', 'Tries on one-word answers', '') + numIn(id, 'trWrongCredit', 'Never right earns (%)', 'for trying', 'pct') + '</div>';
      b += creditBoxes(id);
      b += tg(id, 'trShuffle', 'Shuffle the choices', 'Each student sees the choices in their own order. True or false never shuffles.') + tg(id, 'trHintFirst', 'Open a hint before trying again', 'After a wrong try, they click the light bulb first. Only on questions that have a hint.');
      return card('🔁', 'Tries on questions with one right answer', 'Multiple choice, true or false and one-word questions.', b);
    }
    // Credit for each try: one small box per try, saved as "100%, 90%, 80%".
    function creditList(id) {
      var out = String(sv(id, 'trCredit') == null ? '' : sv(id, 'trCredit')).split(/[,;\s]+/).map(function (p) { var n = parseFloat(p); if (isNaN(n)) return null; if (/%$/.test(p) || n > 1) n = n / 100; return Math.round(Math.max(0, Math.min(1, n)) * 1000) / 10; }).filter(function (n) { return n !== null; });
      return out.length ? out : [100];
    }
    function creditBoxes(id) {
      if (!has(id, 'trCredit')) return '';
      used.trCredit = 1;
      var list = creditList(id), most = Math.max(Number(sv(id, 'trTriesChoice')) || 1, Number(sv(id, 'trTriesTf')) || 1, Number(sv(id, 'trTriesShort')) || 1);
      var n = Math.min(10, Math.max(1, most)), h = '<div class="form-row"><label>Credit for each try</label><div class="credits">';
      for (var i = 0; i < n; i++) {
        var v = list[Math.min(i, list.length - 1)];
        h += '<label class="credit"><span>' + ordinal(i + 1) + ' try</span><span class="pctbox"><input type="number" min="0" max="100" step="1" inputmode="numeric" value="' + esc(v) + '" data-credit="' + i + '" data-fk="cr-' + i + '" aria-label="Credit when right on the ' + ordinal(i + 1) + ' try, in percent">%</span></label>';
      }
      return h + '</div><small class="why">How much of the question a student earns when they get it right on that try. Boxes follow the most tries you allow above.</small></div>';
    }
    function ordinal(n) { return n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
    function lateCard(a) {
      var id = a.id;
      if (!has(id, 'latePenalty')) return '';
      var p = Number(sv(id, 'latePenalty')) || 0, lose = Math.round(p * 100);
      var b = '<div class="presets">' + preset('late', '0', p === 0, 'No penalty', 'Late work counts the same') + preset('late', '0.1', lose === 10, 'Lose 10%', 'Points earned late count 90%') + preset('late', '0.2', lose === 20, 'Lose 20%', 'Points earned late count 80%') + '</div>';
      if (p > 0) {
        var late = 2 * (1 - p);
        b += '<div class="means">A student has <b>8 / 10</b> at the due date, then fixes answers the next day and reaches 10 / 10. Only the 2 late points lose ' + lose + '%: <b>8 + ' + num(late) + ' = ' + num(8 + late) + ' / 10</b>. Work done on time is never lowered.</div>';
      } else b += '<div class="means">An answer checked a week late earns the same as one checked on time.</div>';
      b += '<div class="nums mt">' + numIn(id, 'latePenalty', 'Late points lose (%)', 'any number from 0 to 100', 'pct') + '</div>';
      if (kindOf(a) === 'Assessment') { used.lateEmail = 1; b += dep(p > 0, tg(id, 'tsLateMail', 'Email students about a late grade', 'After they turn it in, a student whose grade lost late points gets one short email when it goes to Google Classroom.')); }
      else b += dep(p > 0, tg(id, 'lateEmail', 'Email students when a late penalty hits', 'When they click I\'m finished late, they get a short email from you explaining it.'));
      return card('⏰', 'What happens with late work?', '"Late" means after the due date on the Assign tab.' + (a.due ? '' : ' <b>This assignment has no due date yet, so nothing is late.</b>'), b);
    }
    function helpCard(a) {
      var id = a.id, b = '';
      b += tg(id, 'sayIt', 'Say it (talk instead of type)', 'A microphone button on each answer box: they talk, and the words get typed. Good for IEP and EL students.', '<div class="ln w70"></div><div class="bx"></div><span class="br">🎤</span>');
      b += tg(id, 'helpersAfterWrong', 'Hide hints until the first wrong try', 'Sentence starters and word banks stay hidden until a student gets one wrong.', '<div class="ln w80"></div><div class="bx y"></div>');
      b += tg(id, 'wordBank', 'Word banks', 'Shows the word bank on questions that have one. Off hides every word bank.', '<div class="ln w60"></div><span class="sm">spoon · water · hot</span>');
      if (has(id, 'wordClicks')) b += dep(sv(id, 'wordBank'), '<div class="nums indent">' + numIn(id, 'wordClicks', 'Bank words per answer', 'how many they can click in') + '</div>');
      b += textIn(id, 'boxHint', 'Words in an empty picture box', 'Like: Draw your answer here', '');
      return card('🤝', 'Help for students', 'Turn on what you want. The small picture shows what students see.', b);
    }
    function funCard(a) {
      var id = a.id, b = '';
      b += tg(id, 'smallWins', 'Small wins', 'A streak counter, +1 when an answer turns green and a mystery picture that uncovers itself. Grades don\'t change.', '<div class="ln w60"></div><div class="bx g"></div><span class="tr">🔥 4 in a row</span>');
      if (has(id, 'mysteryPicture')) b += dep(sv(id, 'smallWins'), '<div class="indent">' + textIn(id, 'mysteryPicture', 'Mystery picture (optional)', 'a Google Drive or https picture link', 'Blank = a picture picked for them.') + '</div>');
      b += tg(id, 'showGrade', 'Show students their grade as they go', '"Grade: 7 / 10" at the top, changing with each answer.', '<span class="g7">Grade: 7 / 10</span><div class="ln"></div>');
      if (ui.more.fun) {
        b += tg(id, 'levels', 'Levels with stars', 'Each part becomes a level on a map. Students see one level at a time.', '<span>★ ★ ☆</span><div class="ln"></div>');
        if (has(id, 'levelsLock')) b += dep(sv(id, 'levels'), tg(id, 'levelsLock', 'Open levels in order', 'A level opens once the one before it is done.'));
        b += tg(id, 'showPoints', 'Show points on each question', '"(2 points)" next to each question.');
        if (has(id, 'numberStyle')) { used.numberStyle = 1; b += solo('Question numbers look like', '', '<div class="seg mt4">' + ['1', 'Q1', '#1', '1)'].map(function (v) { return '<button type="button" class="' + (String(sv(id, 'numberStyle')) === v ? 'on' : '') + '" data-act="setv" data-k="numberStyle" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>'); }
      } else ['levels', 'levelsLock', 'showPoints', 'numberStyle'].forEach(function (k) { if (has(id, k)) used[k] = 1; });
      if (has(id, 'levels') || has(id, 'showPoints')) b += moreBtn('fun', '+ More (levels, points on each question, number style)', 'Fewer ▴');
      return card('⭐', 'Fun and motivation', '', b);
    }
    function copyCard(a) {
      var id = a.id, test = kindOf(a) === 'Assessment';   // a test shows question order in More settings, beside Shuffle answer choices
      if (!has(id, 'blockPaste')) return '';
      var pick = matches(id, COPYING.off) ? 'off' : matches(id, COPYING.some) ? 'some' : matches(id, COPYING.most) ? 'most' : 'custom';
      var b = '<div class="presets">' + preset('copying', 'off', pick === 'off', 'Off', 'No limits') + preset('copying', 'some', pick === 'some', 'Some', 'No pasting answers in, no copying the page') + preset('copying', 'most', pick === 'most', 'Most', 'Also hides questions from Google Lens and gives each student their own question order') + '</div>';
      b += moreBtn('copy', 'Pick each one ▸', 'Hide ▾') + (pick === 'custom' ? ' <span class="tagnote">your own mix</span>' : '');
      if (ui.more.copy) b += '<div class="custom">' + tg(id, 'blockPaste', 'No pasting into answers', 'They have to type in their own words.') + tg(id, 'blockCopy', 'No copying from the page', 'Read aloud tools like Read&Write still work.') + tg(id, 'hideFromLens', 'Hide questions from Google Lens', 'The questions go blank when the page loses focus.') + (test ? '' : tg(id, 'shuffleQuestions', 'Each student gets their own question order', 'So neighbors can\'t copy by number. Results keep your order.')) + '</div>';
      else ['blockPaste', 'blockCopy', 'hideFromLens', 'shuffleQuestions'].forEach(function (k) { if (has(id, k) && !(test && k === 'shuffleQuestions')) used[k] = 1; });
      return card('🛡️', 'Stop copying', '', b);
    }
    function afterCard(a) {
      var id = a.id, b = '';
      b += tg(id, 'lockAfterTurnIn', 'Students can still fix answers after "I\'m finished"', 'Until it closes. Off = I\'m finished locks their answers.', '', true);
      b += tg(id, 'disputes', 'Students can ask you to look at an answer', 'Under a yellow or red answer: "Think you\'re right? Ask your teacher." You get an email with their answer. To answer them, open this assignment on the Launchpad, click Results, then Disputes.', '<div class="bx y"></div><span class="sm navy">Ask your teacher</span>');
      if (has(id, 'disputeAccepted')) b += dep(sv(id, 'disputes'), '<div class="indent">' + tg(id, 'disputeAccepted', 'Email the student when you give full credit', 'So they know you looked.') + textIn(id, 'disputeSign', 'Sign those emails as', 'Like: Mr. D', '') + '</div>');
      return card('✅', 'After they turn it in', '', b);
    }
    function layoutCard(a) {
      var id = a.id;
      if (!has(id, 'layout')) return '';
      var two = /^two/i.test(String(sv(id, 'layout')));
      var b = segOf(id, 'layout', [['One column', 'Just the questions'], ['Two columns', 'A reading or simulation beside the questions']]);
      if (two) b += '<div class="mt">' + textIn(id, 'articleDoc', 'Reading (a Google Doc link)', 'https://docs.google.com/document/d/...', '') + textIn(id, 'articleButton', 'Its button says', 'Article', '') + textIn(id, 'simLink', 'Simulation link', 'https://...', '') + textIn(id, 'simButton', 'Its button says', 'Simulation', '') + textIn(id, 'sim2Link', 'A second simulation link', '', '') + textIn(id, 'sim2Button', 'Its button says', 'Simulation 2', '') + '</div>';
      return card('📰', 'What sits beside the questions?', '', b);
    }
    // Which of its questions a game can use: multiple choice or true and false, with a right choice. As the page has them now.
    function gameCount(a) {
      var Q = D(a.id).q, n = { all: 0, left: 0 };
      if (Q) Q.rows.forEach(function (r) { if (gameFits(Q, r) && cell(Q, r, 'Right choice').trim()) n.all++; else n.left++; });
      return n;
    }
    function gameFits(Q, r) { return /^(choice|tf)$/.test(qtypeOf(Q, r)); }
    function gameCard(a) {
      if (labelOf(a) !== 'Classwork' || !has(a.id, 'tsGame') || !window.ASG_GAME) return '';
      var n = gameCount(a);
      return card('🎮', 'Review game', '', GC.card(a, { sv: sv, tg: tg, numIn: numIn, all: n.all, left: n.left }));
    }
    // The questions a video can stop for (choices need a right one), and how many of them come after it. As the page has them now.
    function watchCount(a) {
      var Q = D(a.id).q, n = { all: 0, after: 0, left: 0 }, two = twoOf(a);
      if (Q) Q.rows.forEach(function (r) {
        var k = gfKindOf(Q, r), at = ASG_VT.read(cell(Q, r, ASG_VT.HEAD)), after = at == null || isNaN(at);
        if (k === 'other' || !(two && after) && ASG_VT.KINDS.indexOf(k) === -1 || /^(choice|select|tf)$/.test(k) && !cell(Q, r, 'Right choice').trim()) { n.left++; return; }
        if (k === 'note') return;
        n.all++; if (after) n.after++;
      });
      return n;
    }
    function watchCard(a) {
      if (labelOf(a) !== 'Classwork' || !has(a.id, 'tsWatch') || !VC) return '';
      var n = watchCount(a);
      ['vdStart', 'vdEnd'].forEach(function (k) { used[k] = 1; });
      return card('🎬', 'Video Check', '', VC.card(a, { sv: sv, tg: tg, numIn: numIn, textIn: textIn, solo: solo, all: n.all, after: n.after, left: n.left,
        seg: function (id, key, opts) { return segOf(id, key, opts).replace(/data-act="setv"/g, 'data-act="setv" data-bool="1"'); } }));
    }
    function lessonCard(a) {
      if (labelOf(a) !== 'Classwork' || !has(a.id, 'tsLesson') || !LC) return '';
      used.lsDeck = 1;
      return card('🧑‍🏫', 'Live Lesson', '', LC.card(a, { sv: sv, tg: tg, numIn: numIn, solo: solo, seg: function (id, key, opts) { return segOf(id, key, opts).replace(/data-act="setv"/g, 'data-act="setv" data-bool="1"'); } }));
    }
    // Every question has a lock; the ones only he can grade open the next as soon as they are answered
    function escapeCard(a) {
      var id = a.id, on = escapeOf(a), Q = D(id).q, hand = 0, all = 0;
      if (labelOf(a) !== 'Classwork' || !has(id, 'tsEscape')) return '';
      var b = tg(id, 'tsEscape', 'Lock each question until the one before it is right', 'Students see only the question they are on and the ones they already opened. A right answer opens the next lock. To see it all yourself, open Preview and press Open every lock.');
      if (on && Q) {
        Q.rows.forEach(function (r) { var k = gfKindOf(Q, r); if (k === 'note') return; all++; if (/^(look|draw|upload|stars|other)$/.test(k) || k === 'written' && gfHand(Q, r)) hand++; });
        if (hand) b += '<p class="why">' + plural(hand, 'question') + (hand === 1 ? ' is' : ' are') + ' a drawing, a photo, a star game or graded by you. ' + (hand === 1 ? 'It opens' : 'They open') + ' the next lock as soon as ' + (hand === 1 ? 'it is' : 'they are') + ' answered, right or not.</p>';
        if (all < 2) b += '<p class="why">It needs two questions or more. Add them on the <button class="b link sm" type="button" data-act="tab" data-v="questions">Questions tab</button>.</p>';
        b += '<p class="why">' + (Number(sv(id, 'tsChecks')) > 0 ? 'Students get <b>' + plural(Number(sv(id, 'tsChecks')), 'check') + '</b> on each question. When a student runs out, the next lock opens anyway, so nobody is stuck.' : 'Students can check as often as they want. A student who is stuck stays there until the answer is right.') + ' You can change that under Checks per question.</p>';
      }
      return card('🔐', 'Escape Room', '', b);
    }
    function watchCopyCard(a) {
      return card('🛡️', 'Stop copying', '', tg(a.id, 'blockPaste', 'No pasting into answers', 'They have to type in their own words.') + tg(a.id, 'blockCopy', 'No copying from the page', 'Read aloud tools like Read&Write still work.') + tg(a.id, 'hideFromLens', 'Hide questions from Google Lens', 'The questions go blank when the page loses focus.'));
    }
    // In a game these two are all that stops copying: there is nothing to type
    function gameCopyCard(a) {
      return card('🛡️', 'Stop copying', '', tg(a.id, 'blockCopy', 'No copying from the page', 'Read aloud tools like Read&Write still work.') + tg(a.id, 'hideFromLens', 'Hide questions from Google Lens', 'The questions go blank when the page loses focus.'));
    }
    function labelCard(a) {
      var b = '<div class="presets two">' + LABELS.map(function (l) { var on = labelOf(a) === l[0]; return '<button type="button" class="preset' + (on ? ' on' : '') + '" data-act="setLabel" data-v="' + l[0] + '" aria-pressed="' + on + '"><b>' + labelSay(l[0]) + '</b>' + esc(l[3]) + '</button>'; }).join('') + '</div>';
      b += '<p class="why">Unit: <b>' + esc(a.group || 'No unit') + '</b> <button class="b sm" type="button" data-act="label" data-id="' + esc(a.id) + '">Change the unit</button></p>';
      return card('🏷️', 'Label and unit', 'The label is the word beside its title. The unit is the heading it sits under on your list.', b);
    }
    function kindCard(a, k) {
      var id = a.id, b = '';
      if (k === 'Escape room') {
        b = textIn(id, 'esDone', 'What they see when they escape', '', '', true) + textIn(id, 'esBanner', 'Picture at the top (optional)', 'a Google Drive or https picture link', '');
        return card('🔐', 'The escape room', 'Each problem has to turn green before the next one opens.', b);
      }
      if (k === 'Assessment') return testCards(a);
      return '';
    }
    function testCards(a) {
      var id = a.id, two = twoOf(a), type = String(sv(id, 'tsType')) === 'Practice' ? 'Practice' : 'Test';
      var b0 = '<div class="presets">' + TS_TYPES.map(function (t) {
        var mine = labelOf(a) !== 'Classwork' && S.usual && S.usual[usualKey(t[0])] && Object.keys(S.usual[usualKey(t[0])]).length;
        return preset('tsType', t[0], type === t[0], labelSay(t[0]), mine ? 'Uses your saved ' + labelSay(t[0]) + ' defaults.' : t[1]);
      }).join('') + '</div>';
      used.tsType = 1;
      b0 += '<p class="why">' + (labelOf(a) === 'Classwork' ? 'This only changes when they see their score. Students see Classwork on the start screen either way.' : 'Picking one puts in your saved defaults for it. Students see Assessments or Practice on the start screen.') + '</p>';
      b0 += '<div class="inl mt"><span class="tagnote">' + (labelOf(a) === 'Classwork' ? 'Start every new Classwork with these settings (a time limit and password are left out)' : 'Save this assessment\'s settings as my defaults for') + '</span>' + (labelOf(a) === 'Classwork' ? ['Classwork'] : ['Test', 'Practice']).map(function (t) {
        var st = ui.usualSay && ui.usualSay.id === id && ui.usualSay.v === t ? ui.usualSay.state : '';
        return '<button class="b sm" type="button" data-act="saveUsual" data-v="' + t + '"' + (st === 'saving' ? ' disabled' : '') + '>' + (st === 'saving' ? 'Saving ' + labelSay(t) + '...' : t === 'Classwork' ? 'Save as my Classwork defaults' : labelSay(t)) + '</button>';
      }).join('') + (ui.usualSay && ui.usualSay.id === id && ui.usualSay.state !== 'saving' ? '<span class="' + (ui.usualSay.state === 'bad' ? 'bad' : 'okmsg') + '">' + esc(ui.usualSay.msg) + '</span>' : '') + '</div>';
      var att = Number(sv(id, 'tsAttempts')), one = att === 1;
      var b1 = '<div class="nums">' + numIn(id, 'tsMinutes', 'Time limit (minutes)', '0 = no time limit') + numIn(id, 'tsAttempts', 'Times they can take it', '0 = as many as they want. The latest counts.');
      if (has(id, 'tsPassword')) { used.tsPassword = 1; b1 += '<div class="num"><label for="t-tsPassword">Password to start</label><input id="t-tsPassword" type="text" value="' + esc(sv(id, 'tsPassword')) + '" placeholder="none" data-sset="tsPassword" data-fk="t-tsPassword"><small>a word you write on the board</small></div>'; }
      b1 += '</div>';
      if (has(id, 'tsRetakes')) b1 += dep(!one, solo('Retakes', one ? 'Only when they can take it more than once. You can still let one student take it again from the Live class view.' : 'When a student with tries left can take it again.', segOf(id, 'tsRetakes', [['By test type', 'As the kind above says'], ['Only when I open retakes', 'Wait for me to open them'], ['Students start them on their own', 'They start them on their own']])));
      var ev = !has(id, 'tsEval') ? '' : solo('Points on questions with several parts', String(sv(id, 'tsEval')) === 'All or nothing' ? 'The whole question has to be right to earn its points.' : 'A pick-all-that-apply, dropdown or match table question earns the share of its parts that are right.', segOf(id, 'tsEval', [['Partial credit', 'Part credit'], ['All or nothing', 'All or nothing']]));
      if (!two) b1 += ev;
      var leave = String(sv(id, 'tsLeave') || 'Warn and report');
      var b2 = tg(id, 'tsOneSitting', 'Finish in one sitting', 'A student who closes or reloads the page waits for you to let them back in.') +
        tg(id, 'tsNoBack', 'No going back', 'They can only go forward, and there is no review screen before they turn it in.') +
        tg(id, 'tsSkipAlert', 'Warn before skipping a question', 'Pressing Next on a blank question asks them first.') +
        tg(id, 'tsSpell', 'Spelling help', 'A misspelled word in a written answer gets a red line, and clicking it shows "Did you mean" choices. Turn it off when spelling counts.');
      if (has(id, 'tsLeave')) {
        used.tsLeave = 1;
        b2 += '<div class="see-h mt">If they leave the page</div><div class="presets">' + preset('tsLeave', 'Allowed', leave === 'Allowed', 'Nothing happens', 'They can leave the page') +
          preset('tsLeave', 'Warn and report', leave === 'Warn and report', 'Warn them and tell me', 'Opens full screen. Leaving shows a warning, and you see how many times') +
          preset('tsLeave', 'Pause after warnings', leave === 'Pause after warnings', 'Pause the assignment', 'After a few warnings the assignment pauses until you let them back in') + '</div>';
        b2 += dep(leave === 'Pause after warnings', '<div class="nums mt">' + numIn(id, 'tsLeaveMax', 'Warnings before it pauses', 'times they can leave') + '</div>');
      }
      var tools = String(sv(id, 'tsTools') == null ? '' : sv(id, 'tsTools')).split(/\s*[,;\n]\s*/).filter(String).map(lc), b3 = '';
      if (has(id, 'tsTools')) { used.tsTools = 1; b3 += '<div class="cks">' + TS_TOOLS.map(function (t) { var on = tools.indexOf(lc(t[0])) !== -1; return '<button type="button" class="ck' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-act="tool" data-v="' + esc(t[0]) + '"><span class="box"></span><span><b>' + t[0] + '</b>' + t[1] + '</span></button>'; }).join('') + '</div>'; }
      if (has(id, 'tsCalc')) b3 += solo('Calculator', '', segOf(id, 'tsCalc', [['None', 'None'], ['Basic', 'Basic'], ['Scientific', 'Scientific']]));
      b3 += textIn(id, 'tsReference', 'Reference sheet (optional)', 'a Google Drive or https picture link', 'A picture they can open during the assignment, like a formula sheet.');
      if (!two) b3 += textIn(id, 'tsPicture', 'Start screen picture (optional)', 'a Google Drive or https picture link', 'Shows beside the directions on the start screen.');
      if (labelOf(a) === 'Classwork') b3 += tg(id, 'tsStyles', 'Students can pick a style', 'The Style list and the light or dark button from your Self-Checks. Each student\'s pick is kept on their device. Assessments never have it.');
      // Classwork (2026-12-22): Check as they go, and corrections under a score. A video beside every question, for any label.
      var work = labelOf(a) === 'Classwork', b4 = '', b5 = '';
      ['tsChecks', 'tsFix', 'tsFixAt', 'tsVideo', 'tsVideoWidth', 'tsStyles', 'tsVideoName', 'tsArticle', 'tsArticleName', 'tsSim', 'tsSimName', 'tsSim2', 'tsSim2Name', 'tsWay', 'tsLateMail'].forEach(function (k) { used[k] = 1; });
      if (work) {
        var marked = D(id).q ? D(id).q.rows.filter(function (x) { return /^(x|yes|y|true)$/i.test(cell(D(id).q, x, 'Students can check').trim()) && !/^(note|look|draw|upload|stars|other)$/.test(gfKindOf(D(id).q, x)) && !(gfKindOf(D(id).q, x) === 'written' && gfHand(D(id).q, x)); }).length : 0;
        b4 += '<div class="nums">' + numIn(id, 'tsChecks', 'Checks per question', '0 = as many as they want') + '</div>';
        b4 += '<p class="why">' + (escapeOf(a) ? 'Every question has a Check answer button in an Escape Room. ' : (marked ? plural(marked, 'question') + (marked === 1 ? ' has' : ' have') + ' a Check answer button. ' : 'No question has a Check answer button yet. ') + 'Pick which ones on the <button class="b link sm" type="button" data-act="tab" data-v="questions">Questions tab</button>. ') + 'Students see right or not yet, never the right answer.</p>';
        b4 += tg(id, 'tsFix', 'Reopen under the score below', 'A student under this score can fix the questions they missed and turn it in again. A fixed question earns full credit, and a grade never goes down.');
        b4 += dep(sv(id, 'tsFix') !== false, '<div class="nums mt">' + numIn(id, 'tsFixAt', 'Reopen when under (percent)', 'like 95') + '</div>');
        b4 += GR.wayHtml(a, segOf(id, 'tsWay', [['Points earned', 'Points earned'], ['Self-Check way', 'Self-Check way']]));
        if (!two) b4 += '<div class="nums mt">' + numIn(id, 'minLength', 'Shortest green answer', 'letters, on written questions with key words (25 is about 5 words)') + '</div>';
      }
      // Progress and motivation (Classwork), 2026-12-23 (SelfCheckWins.gs)
      var b8 = '';
      ['tsProgress', 'tsWins', 'tsWinsPic', 'tsSay', 'tsLevels', 'tsLevelsLock'].forEach(function (k) { used[k] = 1; });
      if (work && has(id, 'tsProgress')) {
        b8 += tg(id, 'tsProgress', 'Show progress and grade so far', 'A colored bar over the questions: how many are answered, checked and right, and the grade so far. It only counts answers they checked.');
        b8 += tg(id, 'tsWins', 'Streaks, badges and mystery picture', 'Right answers in a row, four badges, a hidden picture that opens up a piece at a time, and fireworks for a perfect score. Grades never change.');
        if (has(id, 'tsWinsPic')) b8 += dep(sv(id, 'tsWins'), '<div class="indent">' + solo('Mystery picture', '', segOf(id, 'tsWinsPic', [['', 'A built-in drawing'], ['None', 'No picture']])) + (/^none$/i.test(String(sv(id, 'tsWinsPic') || '')) ? '' : textIn(id, 'tsWinsPic', 'Or use your own picture (optional)', 'a Google Drive or https picture link', '')) + '</div>');
        b8 += tg(id, 'tsSay', 'Say it (talk instead of type)', 'A microphone button on written answers: they talk, and the words get typed.');
        b8 += tg(id, 'tsLevels', 'Sections are levels with stars', 'Each section becomes a level with up to 3 stars. You need two sections or more.');
        if (has(id, 'tsLevelsLock')) b8 += dep(sv(id, 'tsLevels'), '<div class="indent">' + tg(id, 'tsLevelsLock', 'Levels open in order', 'A level opens once every answer in the level before it is checked. Your preview never has locks.') + '</div>');
      }
      // Writing help (Classwork) and disputes (both labels), 2026-12-22
      var b6 = '', b7 = '';
      ['tsHelp', 'tsHelpAuto', 'wordBank', 'wordClicks', 'helpersAfterWrong'].forEach(function (k) { used[k] = 1; });
      if (work && has(id, 'tsHelp')) {
        b6 += solo('Help me write', 'A button on written questions that opens sentence starters: the ones you typed (Writing help, on a question), or ones made by themselves.', segOf(id, 'tsHelp', [['After a wrong answer', 'After a wrong answer'], ['Any time', 'Any time'], ['Off', 'Off']]));
        b6 += dep(sv(id, 'tsHelp') !== 'Off', tg(id, 'tsHelpAuto', 'Make sentence starters by itself', 'For written questions where you haven\'t typed your own. They are general, like "This is because ___.", and never use your answers. Each question\'s card shows the ones it gets.') + tg(id, 'wordBank', 'Word bank (checked = on)', 'Shows a question\'s word bank next to its sentence starters. Off hides every word bank.') + dep(sv(id, 'wordBank'), '<div class="nums indent">' + numIn(id, 'wordClicks', 'Word bank clicks per question', '0 = as many as they want') + '</div>'));
      }
      used.starBoard = 1;
      if (work && has(id, 'starBoard')) b8 += tg(id, 'starBoard', 'Class leaderboard in star games', 'Games like Matter Drop show the top scores in each period, with first names and a last initial.');
      b7 += tg(id, 'disputes', 'Students can dispute an answer', 'Under a missed or partly right answer: "Think your answer is right? Dispute it". To answer them, open this assignment on the Launchpad, click Results, then Disputes.');
      b7 += dep(sv(id, 'disputes') !== false, '<div class="indent">' + tg(id, 'disputeEmail', 'Email me when a student disputes an answer', 'One email at most every half hour. The rest come together in the next one. Its link opens Results, Disputes.') + tg(id, 'disputeAccepted', 'Email the student when I give full credit', 'They see your decision and reply on the page either way.') + textIn(id, 'disputeSign', 'Sign that email as', 'Like: Mr. LaMarr', 'Type none for no name.') + '</div>');
      b5 += '<p class="why">Videos from your class video site start fastest, with captions under them. YouTube, Google Drive and .mp4 links play right on the page too. A brainpop.com link can\'t, so students get a button that opens it in a new tab.</p>';
      b5 += textIn(id, 'tsVideo', 'Video link', 'a YouTube, Google Drive or other https link', 'It stays on the left while they work through the questions on the right. For a video on just one question, use Layout on that question.');
      if (window.VIDEO_PICK) b5 += VIDEO_PICK.button('data-act="vidpick"');
      var vsay = window.QKINDS.linkSay(sv(id, 'tsVideo'));
      if (vsay) b5 += '<p class="why"' + (vsay.bad ? ' style="color:#b91c1c;font-weight:600"' : '') + '>' + esc(vsay.say) + '</p>';
      var sideOn = ['tsArticle', 'tsSim', 'tsSim2'].some(function (k) { return String(sv(id, k) || '').trim(); });   // side-pick.js
      b5 += dep(sideOn || !!String(sv(id, 'tsVideo') || '').trim(), '<div class="nums">' + numIn(id, 'tsVideoWidth', sideOn ? 'How wide the left side is (percent)' : 'How wide the video is (percent)', '30 to 70. Students can drag the bar too.') + '</div>');
      if (sideOn) b5 += dep(!!String(sv(id, 'tsVideo') || '').trim(), textIn(id, 'tsVideoName', 'Name on the video\'s tab', 'Video'));
      var c2 = '';
      // The teacher, 2026-12-15: two plain choices each, no "By test type" (an older sheet's wording shows as what it means).
      var tsWhen = String(sv(id, 'tsWhen') || ''), tsWhat = String(sv(id, 'tsWhat') || '');
      tsWhen = /^(Immediately|Right after submitting)$/.test(tsWhen) ? 'Immediately' : /^(When released|When I release them)$/.test(tsWhen) ? 'When released' : type === 'Test' ? 'When released' : 'Immediately';
      tsWhat = tsWhat === 'Score only' ? 'Score only' : 'Correct and missed questions';
      function segNow(key, cur, opts) {
        if (!has(id, key)) return '';
        used[key] = 1;
        return '<div class="seg">' + opts.map(function (o) { return '<button type="button" class="' + (cur === o[0] ? 'on' : '') + '" data-act="setv" data-k="' + key + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
      }
      function ckNow(key, title, say) {
        if (!has(id, key)) return '';
        used[key] = 1;
        var on = sv(id, key) !== false && String(sv(id, key)).toUpperCase() !== 'FALSE';
        return '<button type="button" class="ck' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-act="setv" data-k="' + key + '" data-bool="1" data-v="' + (!on) + '"><span class="box"></span><span><b>' + title + '</b>' + say + '</span></button>';
      }
      if (has(id, 'tsWhen')) c2 += solo('Students see their score', '', segNow('tsWhen', tsWhen, [['Immediately', 'Immediately'], ['When released', 'When released']]));
      if (has(id, 'tsWhat')) {
        c2 += solo('With their score', '', segNow('tsWhat', tsWhat, [['Score only', 'Score only'], ['Correct and missed questions', 'Correct and missed questions']]));
        c2 += dep(tsWhat !== 'Score only', '<div class="cks">' + ckNow('tsFbRight', 'Show answer feedback for correct answers', 'The choice feedback and explanation on questions they got right.') +
          ckNow('tsFbWrong', 'Show answer feedback for incorrect answers', 'The choice feedback and explanation on questions they missed. The right answer is never shown.') + '</div>');
      }
      if (tsWhen !== 'Immediately') c2 += '<p class="why">"Show students their scores" is on the Results tab.</p>';
      used.tsReleased = used.tsRetakesOpen = 1;
      c2 += textIn(id, 'tsBands', 'Score bands', 'Proficient 70%, Basic 50%, Below basic 0%', 'Names and the lowest score for each. They color scores in the Live class view.');
      if (two) { b4 += ev; b0 = b1 = b5 = ''; }
      return card('📋', labelOf(a) === 'Classwork' ? 'What kind of classwork?' : 'What kind of assessment?', '', b0) + card('⏱️', 'Time and tries', '', b1) + card('🔒', 'While they take it', '', b2) + card('🧰', 'Student tools', 'What students get in the toolbar. A student with the read aloud accommodation always gets Read aloud.', b3) + (has(id, 'tsArticle') && window.SIDE_PICK ? card('📄', 'Article and simulations beside the questions', '', SIDE_PICK.card({ id: id, sv: function (k) { return sv(id, k); }, textIn: function (k, l, ph, say) { return textIn(id, k, l, ph, say); }, esc: esc, dep: dep, ask: askNow, set: function (v, w) { setS(id, v, w); }, render: render })) : '') + (has(id, 'tsVideo') ? card('🎬', 'Video beside the questions', '', b5) : '') + (work && (has(id, 'tsChecks') || has(id, 'tsFix')) ? card('✅', 'Checks, corrections and grading', 'Classwork only.', b4) : '') + (b8 ? card('🏆', 'Progress and motivation', 'Classwork only.', b8) : '') + card('✏️', 'Writing help', 'Classwork only.', b6) + card('🙋', 'Disputed answers', '', b7) + card('📊', 'When do students see their score?', '', c2);
    }
    // A test uses only these of the general settings: tries, credit by color, full credit at, rounding, hints, small wins and
    // the rest are Quick Check only (a test grades every question right or wrong, with partial credit per its own rule).
    var TEST_KEYS = ['shuffleQuestions', 'trShuffle', 'showPoints'];
    function otherCard(a) {
      var st = S.D[a.id].settings, b = '', nums = '', n = 0, test = kindOf(a) === 'Assessment';
      (st.groups || []).forEach(function (g) { g.rows.forEach(function (r) {
        if (test && TEST_KEYS.indexOf(r.key) === -1) return;
        if (used[r.key] || r.key === 'intro' || r.key === 'classroomText' || r.key === 'zeroForMissing' || r.key === 'kind' || r.key === 'autoClose' || r.key === 'closeOn' || /^closeWarn/.test(r.key)) return;   // those are on the Assign tab
        used[r.key] = 1; n++;
        var first = plainNote(r.note);
        if (r.type === 'yes') b += tg(a.id, r.key, esc(r.label), esc(first));
        else if (r.type === 'choice') b += solo(esc(r.label), esc(first), '<div class="mt4">' + segOf(a.id, r.key, (r.choices || []).map(function (c) { return [c, esc(c)]; })) + '</div>');
        else if (r.type === 'number' || r.type === 'percent') nums += numIn(a.id, r.key, esc(r.label) + (r.type === 'percent' ? ' (%)' : ''), esc(first), r.type === 'percent' ? 'pct' : '');
        else b += textIn(a.id, r.key, esc(r.label), '', esc(first), String(r.value || '').length > 60);
      }); });
      if (nums) b = '<div class="nums">' + nums + '</div>' + b;
      // Out of the way until asked for: most never need them
      return b ? card('⚙️', 'More settings', 'Most teachers never change these. ' + plural(n, 'setting') + '.', moreBtn('other', 'Show them ▸', 'Hide them ▾') + (ui.more.other ? '<div class="mt">' + b + '</div>' : '')) : '';
    }
    // A setting's note from the Sheet, as one plain sentence ("Checked = students see..." -> "Students see...")
    function plainNote(note) {
      var t = String(note || '').split(/(?<=[a-z0-9)]{3}\.)\s/)[0] || '';
      t = t.replace(/^\s*(Checked|Yes)\s*=\s*/i, '').replace(/,?\s*e\.g\.?\s*$/i, '.');
      return t.charAt(0).toUpperCase() + t.slice(1);
    }
    function settingsHtml(a) {
      var d = D(a.id), st = d.settings;
      if (!st || !st.byKey) { if (st) indexSettings(st); else return '<div class="empty">' + (d.settingsErr ? esc(d.settingsErr) + '<br><button class="b" type="button" data-act="reloadS">Try again</button>' : 'Loading the settings...') + '</div>'; }
      used = {}; jumps = [];
      var k = kindOf(a), h = '<div class="cols"><div>', game = gameOf(a), watch = watchOf(a), les = lessonOf(a), esc1 = escapeOf(a);
      h += labelCard(a);
      h += (watch ? watchCard(a) : '') + (les ? lessonCard(a) : '') + (esc1 ? escapeCard(a) : '') + gameCard(a) + (watch ? '' : watchCard(a)) + (les ? '' : lessonCard(a)) + (esc1 ? '' : escapeCard(a));
      if (les) h += '<p class="vd-off">Time limits, tools, tries, corrections, writing help and disputes don\'t do anything in a Live Lesson, so those cards are hidden. They come back when you turn it off.</p>';
      if (watch && twoOf(a)) h += '<p class="vd-off">The tools, checks, corrections, writing help and disputes below are for the questions <b>after the video</b>. The ones in the video have none of these.</p>' + testCards(a);
      else if (watch) h += '<p class="vd-off">Time limits, tools, tries, corrections, writing help and disputes don\'t do anything in a Video Check, so those cards are hidden. They come back when you turn it off.</p>';
      if (game) h += '<p class="gm-off">Time limits, tools, checks, corrections, writing help and disputes don\'t do anything in a review game, so those cards are hidden. They come back when you turn the game off.</p>';
      if (!game && !watch && !les) h += kindCard(a, k);
      if (k !== 'Assessment' || watch) h += gradingCard(a);
      if (k !== 'Assessment') h += triesCard(a);
      h += lateCard(a);   // a late penalty counts in a test's grade too
      if (k !== 'Assessment') h += helpCard(a);
      if (k === 'Self-Check' || k === 'Escape room') h += funCard(a);
      if (k !== 'Assessment') h += layoutCard(a);   // a test has no reading or simulation beside it
      h += game ? gameCopyCard(a) : watch ? watchCopyCard(a) : les ? '' : copyCard(a);
      if (k !== 'Assessment') h += afterCard(a);
      if (!game) h += otherCard(a);
      used.kind = 1;
      if (KIND_ORDER.length > 1) h += card('🧩', 'What kind of assignment is this?', 'Changing it changes how it works for students and which settings it has.', '<div class="picks">' + KIND_ORDER.map(function (x) { return '<button type="button" class="pick' + (x === k ? ' on' : '') + '" data-act="setkind" data-v="' + esc(x) + '" aria-pressed="' + (x === k) + '"><span class="i">' + KINDS[x].icon + '</span><b>' + esc(kname(x)) + '</b>' + esc(KINDS[x].say) + '</button>'; }).join('') + '</div>');
      h += '</div><div class="col-r">';
      if (k === 'Assessment') h += '<div class="side-card cardlist"><h4>Go to</h4>' + jumps.map(function (x, i) { return '<button type="button" data-act="cardto" data-v="' + (i + 1) + '"><span aria-hidden="true">' + x[0] + '</span>' + x[1].replace(/ beside the questions$/, '') + '</button>'; }).join('') + '</div>';
      h += '<div class="side-card"><h4>What students get</h4><ul>' + studentGets(a).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
      var u = S.usual && S.usual[k];
      if (k !== 'Assessment') h += '<div class="side-card"><h4>Your usual settings</h4><p class="why nm">Every new ' + esc(kname(k)) + ' starts with your usual settings, so most need no changes here.</p>';
      if (k !== 'Assessment') h += '<div class="inl"><button class="b sm" type="button" data-act="saveUsual">Use these for new ' + esc(kname(k)) + 's</button>' + (u && Object.keys(u).length ? '<button class="b link sm" type="button" data-act="backUsual">Put my usual ones back here</button>' : '') + '</div></div>';
      return h + '</div></div>';
    }
    function studentGets(a) {
      var id = a.id, k = kindOf(a), o = [], ps = periodsOf(a);
      if (!ps.length) o.push('<b>Nobody yet</b>: pick classes on Assign');
      else o.push('<b>' + esc(list(ps.map(className))) + '</b>' + (GR.testOnly(a) ? a.testDue ? ', due <b>' + esc(when(a.testDue)) + '</b>' : ', no due date' : a.dueDay ? ', <b>' + esc(GR.dueLine(a).replace(/^D/, 'd')) + '</b>' : a.due ? ', due <b>' + esc(when(a.due)) + '</b>' : ', no due date'));
      if (gameOf(a)) {
        var gp = Math.floor(Number(sv(id, 'gmPerTry')) || 0), ga = gameCount(a).all;
        o.push('A <b>game</b> of ' + (gp && (!ga || gp < ga) ? '<b>' + gp + ' questions</b>, picked for each student' : ga ? '<b>all ' + plural(ga, 'question') + '</b>' : 'all its questions'));
        o.push(sv(id, 'gmStartOver') !== false && sv(id, 'lockAfterTurnIn') !== true ? '<b>As many games as they want</b>, the best one counts' : '<b>One game</b>');
        o.push('Full points at <b>' + pct(sv(id, 'gmFullAt')) + '% right</b>');
        if (sv(id, 'gmBoard') === true) o.push('Points on the website\'s <b>Leaderboard</b>');
      } else if (watchOf(a)) {
        var wn = watchCount(a), wl = ASG_VT.link(sv(id, 'vdLink'));
        o.push(wl.kind === 'youtube' || wl.kind === 'file' ? 'A <b>video</b> that stops for <b>' + plural(wn.all - wn.after, 'question') + '</b>' + (wn.after ? ', and <b>' + wn.after + '</b> after it' + (twoOf(a) ? ' on the next page' : '') : '') : '<b>No video yet</b>');
        o.push(sv(id, 'vdWait') === true ? 'They watch it <b>with the class first</b>, then on their own' : 'They watch it <b>on their own</b>');
        o.push(sv(id, 'vdSkip') === true ? 'Can skip ahead' : 'Can go back, but not skip ahead');
        o.push('Full points at <b>' + pct(sv(id, 'fullCreditAt')) + '%</b> of the credit');
        if (twoOf(a)) o.push('One grade for both parts');
      } else if (lessonOf(a)) {
        o.push('Your <b>slides</b>, with your questions beside them');
        o.push(sv(id, 'lsWait') === true ? '<b>With the class first</b>, then Self Paced' : '<b>Self Paced</b> right away');
        o.push('<b>' + pct(1 - Number(sv(id, 'lsStay'))) + '%</b> of the grade for answers, <b>' + pct(sv(id, 'lsStay')) + '%</b> for being there');
      } else if (k === 'Assessment') {
        if (escapeOf(a)) o.push('Every question has a <b>lock</b>. A right answer opens the next one');
        var m = Number(sv(id, 'tsMinutes')) || 0, at = Number(sv(id, 'tsAttempts'));
        o.push(m ? '<b>' + m + ' minutes</b> once they press Start' : '<b>No time limit</b>');
        o.push(at === 0 ? '<b>As many tries as they want</b>' : at > 1 ? '<b>' + at + ' tries</b>, the latest counts' : '<b>One try</b>');
        if (sv(id, 'tsPassword')) o.push('Need the password <b>' + esc(sv(id, 'tsPassword')) + '</b> to start');
      } else {
        var fa = Number(sv(id, 'fullCreditAt'));
        if (isFinite(fa) && sv(id, 'fullCreditAt') !== undefined) o.push('Full points at <b>' + pct(fa) + '%</b> of the credit');
        var lp = Number(sv(id, 'latePenalty'));
        if (a.due && sv(id, 'latePenalty') !== undefined) o.push(lp ? 'Points earned late count <b>' + Math.round((1 - lp) * 100) + '%</b>' : 'Late work counts the same');
      }
      var extras = [];
      if (sv(id, 'sayIt')) extras.push('the <b>Say it</b> microphone'); if (sv(id, 'smallWins') && k !== 'Assessment') extras.push('<b>small wins</b>'); if (sv(id, 'levels')) extras.push('<b>levels with stars</b>'); if (sv(id, 'showGrade') && (k !== 'Assessment' || gameOf(a) || watchOf(a) || lessonOf(a))) extras.push('their <b>grade as they go</b>');
      if (extras.length) o.push('Get ' + list(extras));
      var lim = []; if (sv(id, 'blockPaste') && !gameOf(a)) lim.push('paste answers in'); if (sv(id, 'blockCopy') && !lessonOf(a)) lim.push('copy the page');
      if (lim.length) o.push('Can\'t ' + lim.join(' or '));
      return o;
    }

    /* ================= Assign ================= */
    function crOf(a) { return S.D[a.id] && S.D[a.id].cr; }
    function crClasses(a) { var c = crOf(a); return c ? c.classes || [] : []; }
    // What Google Classroom has for one class, as last heard ([] = nothing yet, or Classroom has not answered)
    function crOfP(a, p) { return crClasses(a).filter(function (c) { return String(c.period) === p; }); }
    function hasPost(a, p) { var cs = crOfP(a, p); return cs.length > 0 && cs.every(function (c) { return c.state === 'PUBLISHED'; }); }
    function givenOf(a) { var ps = periodsOf(a); return ps.indexOf('all') !== -1 ? realPeriods().concat(ps.indexOf('Test') !== -1 ? ['Test'] : []) : ps; }
    function postNow(a) {
      var ps = givenOf(a), cs = crClasses(a).filter(function (c) { return ps.indexOf(String(c.period)) !== -1 && c.state !== 'PUBLISHED'; });
      if (!ps.length) return 'none';
      if (crOf(a) && ps.every(function (p) { return hasPost(a, p); })) return 'posted';
      if (cs.some(function (c) { return c.scheduled; }) || (crOf(a) && crOf(a).postAt > Date.now())) return 'later';
      if (a.classroom === 'assign') return 'now';
      if (a.classroom === 'draft' || cs.some(function (c) { return c.state === 'DRAFT'; })) return 'draft';
      return 'none';
    }
    function postPick(a) { var p = ui.post && ui.post.id === a.id ? ui.post : null; return p || { id: a.id, mode: postNow(a) === 'posted' ? 'now' : postNow(a), at: (crOf(a) && crOf(a).postAt) || nextMorning() }; }
    function nextMorning() { var d = new Date(Date.now() + DAY); d.setHours(7, 0, 0, 0); return d.getTime(); }
    // The line on top: everything in words, short. Each class's own date and time is in the table under it.
    function sayBack(a, p) {
      var order = allPeriods(), ps = givenOf(a).slice().sort(function (x, y) { return order.indexOf(x) - order.indexOf(y); }), names = function (l) { return '<b>' + esc(list(l.map(className))) + '</b>'; };
      if (!ps.length) return '<b>No class is picked yet.</b> Check the classes below, then choose Assign, Save draft or Schedule.';
      var done = ps.filter(function (x) { return hasPost(a, x); }), rest = ps.filter(function (x) { return done.indexOf(x) === -1; }), s = [];
      if (done.length) s.push('Posted in ' + names(done) + '.');
      if (rest.length) s.push(p.mode === 'now' ? 'Goes to ' + names(rest) + ' in Google Classroom <b>' + (adPost(a) ? 'when you press Save' : 'in a few minutes') + '</b>.'
        : p.mode === 'later' ? 'Goes to ' + names(rest) + ' in Google Classroom <b>' + esc(when(p.at, true)) + '</b>.'
        : p.mode === 'draft' ? 'A <b>draft</b> waits in Google Classroom for ' + names(rest) + '. Students don\'t see it until you post it there.'
        : 'Not in Google Classroom for ' + names(rest) + '. They can still open it from the website.');
      s = s.join(' ');
      s += GR.testOnly(a) ? GR.testSay(a) : a.dueDay ? GR.dueSay(a) : a.due ? ' Due <b>' + esc(when(a.due, true)) + '</b>.' + (crClasses(a).some(function (c) { return c.ownDue && c.period !== 'Test'; }) ? ' A class with its own date shows below.' : '') + GR.testSay(a) : ' <b>No due date.</b>' + GR.testSay(a);
      s += lateSay(a);
      s += ' <b>' + plural(a.points, 'point') + '</b>. ';
      s += a.grades === 'draft' ? 'Grades go to Classroom as <b>drafts</b> for you to return.' : a.grades === 'return' ? 'Grades go back to students <b>right away</b>.' : 'Grades <b>don\'t</b> go to Classroom.';
      return s;
    }
    // Closed: said first, with the button that opens it (saved at once, it never waits for Save). 2026-12-31: one he had posted was
    // still closed, and nothing on this tab said so.
    function shutHtml(a) {
      if (a.open) return '';
      var some = !!a.testOpen, real = givenOf(a).some(function (p) { return p !== 'Test'; });
      if (some && !real) return '';
      return '<div class="asg-shut" role="alert"><span>🔒</span><div><b>' + (some ? 'Closed for your classes. The Test class can still use it.' : 'This assignment is closed. Students can\'t start it.') + '</b>' + (adPost(a) && adPost(a).mode !== 'none' ? ' Posting it opens it.' : '') + '</div><button class="b main" type="button" data-act="toggleOpen" data-id="' + esc(a.id) + '">Open it for students</button></div>';
    }
    // Late work in numbers: 10 points, 8 of them earned on time and 2 late
    function lateEx(lose) { var n = Math.max(0, Math.min(100, Number(lose) || 0)), k = Math.round(2 * (100 - n)) / 100; return n ? 'Example: 8 points on time and 2 late = 8 + ' + k + ' = ' + Math.round((8 + k) * 100) / 100 + ' of 10.' : 'Late work counts the same.'; }
    // After the due date: what late work loses, and until when it is taken
    function lateSay(a) {
      if (GR.testOnly(a) || !has(a.id, 'autoClose')) return '';
      var ac = sv(a.id, 'autoClose'), on = sv(a.id, 'closeOn'), due = !!(a.due || a.dueDay), lose = Math.round((Number(sv(a.id, 'latePenalty')) || 0) * 100);
      var end = ac === 'Never' ? '' : ac === 'On a date' ? (on ? esc(when(dueOf(on), true)) : '') : ac === 'End of the quarter' ? 'the last day of the quarter' : due ? esc(ac.toLowerCase()) : '';
      if (!due) return end ? ' It closes <b>' + (ac === 'End of the quarter' ? 'on ' : '') + end + '</b>, and all work before that gets full credit.' : '';
      var shut = ac === 'On a date' && on ? dueOf(on) : 0;
      if (shut && shut < a.due) return ' <b>It closes ' + end + ', before it is due.</b>';
      if (ac === 'At the due date' || shut && shut === a.due || ac === 'End of the quarter' && GR.quarterDay(a.dueDay || isoDay(a.due))) return ' It <b>closes that day</b>: no late work.';
      return ' Late work ' + (lose ? 'loses <b>' + lose + '%</b>' : 'gets <b>full credit</b>') + (end ? ' and is taken until <b>' + end.replace(/ after$/, ' after that') + '</b>.' : ', and it never closes.');
    }
    function postLabel(a, p) {
      var now = postNow(a);
      if (!periodsOf(a).length) return '';
      if (p.mode === 'now') return now === 'posted' ? '' : 'Post it to Google Classroom now';
      if (p.mode === 'later') return now === 'posted' || now === 'later' && crOf(a) && crOf(a).postAt === p.at ? '' : 'Schedule it';
      if (p.mode === 'draft') return now === 'draft' || now === 'posted' ? '' : 'Save it as a draft in Classroom';
      if (p.mode === 'none') return now === 'draft' || now === 'later' ? 'Take it back out of Classroom' : now === 'now' && a.classroom === 'assign' ? 'Not posted to the other classes' : '';
      return '';
    }
    /* The classes, one line each: given or not, Google Classroom, due, started, turned in. Which classes and how they are posted wait for
       Save; one choice goes for every class that is not posted yet. Drawn again by assignPaint while the cursor is in a box. */
    var POSTS = [['now', 'Assign'], ['draft', 'Save draft'], ['later', 'Schedule'], ['none', 'Don\'t post']];
    function classTable(a) {
      var p = postPick(a), cr = crOf(a), now = postNow(a), all = allPeriods(), bp = (a.summary || {}).byPeriod || {}, wait = !!adPost(a), any = givenOf(a).length > 0;
      if (!all.length) return '<p class="why">Loading your classes...</p>';
      var h = '<table class="cls give"><tr><th>Class</th><th>';
      if (now === 'posted') h += '<span class="posted"><span class="dot pub"></span><b>Posted in every class you checked.</b></span>';
      else h += '<span class="seg' + (any ? '' : ' dep-off') + '" role="group" aria-label="Google Classroom">' + POSTS.map(function (o) { return '<button type="button" class="' + (any && p.mode === o[0] ? 'on' : '') + '" data-act="postmode" data-v="' + o[0] + '" aria-pressed="' + (any && p.mode === o[0]) + '"' + (any ? '' : ' title="Check a class first"') + '>' + o[1] + '</button>'; }).join('') + '</span>';
      h += '</th><th>Due</th><th>Started</th><th>Turned in</th></tr>';
      all.forEach(function (c) {
        var on = givenTo(a, c), b = bp[c] || {}, cs = on ? crOfP(a, c) : [], box = '<button type="button" class="cchip' + (on ? ' on' : '') + '" data-act="cls" data-v="' + esc(c) + '" data-fk="cls-' + esc(c) + '" role="checkbox" aria-checked="' + on + '"' + chipTip(c) + '>' + esc(className(c)) + '</button>';
        if (!on) { h += '<tr class="no" data-p="' + esc(c) + '"><td>' + box + '</td><td>Not given</td><td></td><td></td><td></td></tr>'; return; }
        if (!cs.length) cs = [null];
        cs.forEach(function (x, i) {
          var st;
          if (x && x.state === 'PUBLISHED') st = '<span class="dot pub"></span>Posted';
          else if (wait && p.mode === 'now') st = '<span class="dot sch"></span>Posts when you press Save';
          else if (p.mode === 'later') st = '<span class="dot sch"></span>Posts ' + esc(when(p.at, true));
          else if (p.mode === 'draft') st = '<span class="dot dr"></span>' + (x && x.state === 'DRAFT' ? 'Draft' : 'Draft when you press Save');
          else if (x && x.state === 'deleted') st = '<span class="dot"></span>Deleted in Classroom';
          else if (!cr) st = '<span class="faint">' + esc((S.D[a.id] || {}).crErr ? 'Classroom didn\'t answer' : 'Asking Google Classroom...') + '</span>';
          else st = '<span class="dot"></span>' + (p.mode === 'now' ? 'Posts in a few minutes' : 'On the website only');
          h += '<tr data-p="' + esc(c) + '"><td>' + (i ? '' : box) + (cs.length > 1 && x.name ? '<small>' + esc(x.name) + '</small>' : '') + '</td><td>' + st + (x && x.link ? ' · <a href="' + esc(x.link) + '" target="_blank" rel="noopener">Open</a>' : '') + '</td><td>' + dueOfRow(a, c, x) + '</td><td>' + (b.roster ? Math.min(Math.max(b.started || 0, b.turnedIn || 0), b.roster) : '-') + '</td><td>' + (b.roster ? Math.min(b.turnedIn, b.roster) + ' / ' + b.roster : '-') + '</td></tr>';
        });
      });
      return h + '</table>' + (cr && cr.missing ? '<div class="warn">' + esc(cr.missing) + '</div>' : '') + (!cr && (S.D[a.id] || {}).crErr ? '<div class="warn">' + esc(S.D[a.id].crErr) + '</div>' : '');
    }
    // One class's due date: what is waiting for Save when he changed it, else what it has now
    function dueOfRow(a, p, c) {
      var d = AD && AD.id === a.id ? AD : null, moved = d && (d.dues || 'due' in d.set), ms, own = false;
      if (p === 'Test') ms = moved || !c ? a.testDue || 0 : c.due || 0;
      else if (c && !moved) { ms = c.due || 0; own = a.dueDay ? !!ms && isoDay(ms) !== a.dueDay : !!c.ownDue; }
      else if (a.dueDay) { ms = GR.dueOn(a, p); own = ms > 0 && isoDay(ms) !== a.dueDay; }
      else if (c && c.ownDue && !d.dues) { ms = c.due || 0; own = true; }
      else ms = a.due || 0;
      return (ms < 0 ? '...' : ms ? '<span class="at">' + esc(when(ms)) + '</span>' + (own ? '<span class="tagnote">own date</span>' : '') : p === 'Test' ? 'No due date' : 'None') + (c || p === 'Test' ? GR.dueBtn(a, c || { period: p, due: ms }) : '');
    }
    function assignHtml(a) {
      if (!S.classes) loadClasses();
      var p = postPick(a), cr = crOf(a), ps = periodsOf(a), now = postNow(a);
      var h = '<div class="cols one"><div>';
      h += '<div id="asgShut">' + shutHtml(a) + '</div>';
      h += '<div class="say-back' + (ps.length ? '' : ' warnish') + '">' + sayBack(a, p) + '</div>';
      if (ui.postSaid && ui.postSaid.id === a.id) h += '<div class="arow asg-said"><div class="' + (ui.postSaid.bad ? 'warn' : 'okay') + '">' + ui.postSaid.html + '</div></div>';
      h += '<div class="card"><div id="asgGive">' + classTable(a) + '</div>';
      if (p.mode === 'later' && now !== 'posted') h += '<div class="arow"><span class="lbl">Scheduled for</span><div class="inl"><input class="field" type="date" value="' + isoDay(p.at) + '" data-post="day" data-fk="postday" aria-label="Post on this day"><input class="field" type="time" value="' + hhmm(p.at) + '" data-post="time" data-fk="posttime" aria-label="Post at this time"></div></div>';
      if (cr) {
        var topics = (cr.topics || []).map(function (t) { return t.name || t; }), cur = cr.topic || '';
        if (cur && topics.indexOf(cur) === -1) topics.unshift(cur);
        h += '<div class="arow"><span class="lbl">Classroom topic</span><div class="inl">';
        if (ui.newTopic) h += '<input class="field" type="text" placeholder="Name of the new topic" data-fk="newtopic" id="asgNewTopic"><button class="b sm main" type="button" data-act="topicSave">Save</button><button class="b sm" type="button" data-act="topicCancel">Cancel</button>';
        else h += '<select class="field" data-ch="topic" aria-label="Classroom topic"><option value="">No topic</option>' + topics.map(function (t) { return '<option' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '<option value="+">+ New topic...</option>' + (topics.length ? '<option value="~">Rename a topic...</option><option value="-">Delete a topic...</option>' : '') + '</select>';
        if (ui.renTopic && topics.length) h += '<span class="inl"><span class="why">Rename</span><select class="field" id="asgRenFrom" aria-label="Topic to rename">' + topics.map(function (t) { return '<option' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select><span class="why">to</span><input class="field" type="text" id="asgRenTo" data-fk="rento" placeholder="New name" aria-label="New name"><button class="b sm main" type="button" data-act="topicRen">Rename</button><button class="b sm" type="button" data-act="topicRenCancel">Cancel</button></span>';
        if (ui.delTopic && topics.length) h += '<span class="inl"><span class="why">Delete which?</span><select class="field" id="asgDelTopic" aria-label="Topic to delete">' + topics.map(function (t) { return '<option' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select><button class="b sm danger" type="button" data-act="topicDel">Delete it</button><button class="b sm" type="button" data-act="topicDelCancel">Cancel</button></span>';
        h += (cr.topicsError ? '<span class="why">' + esc(cr.topicsError) + '</span>' : '') + '</div></div>';
      }
      h += '</div>';
      // When: due (full credit until then), then when it closes (no more work)
      h += '<div class="card"><h3 class="h3s">When</h3>' + GR.dueHtml(a);
      // Google Classroom can't close work Class Pass posts, so Class Pass closes it on the site
      if (has(a.id, 'autoClose')) {
        var ac = sv(a.id, 'autoClose'), con = String(sv(a.id, 'closeOn') || '');
        h += '<div class="arow"><span class="lbl">Closes<small>no more work, they can still look</small></span><div class="inl">' + segOf(a.id, 'autoClose', [['End of the quarter', 'Last day of the quarter']].concat(has(a.id, 'closeOn') ? [['On a date', 'On a date']] : []).concat([['At the due date', 'At the due date'], ['1 day after', '1 day after'], ['2 days after', '2 days after'], ['1 week after', '1 week after'], ['Never', 'Never']])).replace('class="seg"', 'class="seg seg-wrap"');
        if (ac === 'On a date') h += '<span class="pair"><input class="field" type="date" value="' + esc(con.slice(0, 10)) + '" data-closeon="day" data-fk="closeday" aria-label="Close on this day"><input class="field" type="time" value="' + esc(con.slice(11, 16) || '23:59') + '" data-closeon="time" data-fk="closetime" aria-label="Close at this time"></span>' + (con ? '' : '<span class="why">Pick a day.</span>');
        else if (ac !== 'End of the quarter' && ac !== 'Never' && !a.due && !GR.testOnly(a)) h += '<span class="why">Needs a due date.</span>';
        if (ps.indexOf('Test') !== -1 && !a.testDue && ac !== 'Never' && ac !== 'On a date' && (ac !== 'End of the quarter' || GR.testOnly(a))) h += '<span class="why">The Test class stays open.</span>';
        h += '</div></div>';
        var tryOnly = GR.testOnly(a) && !a.testDue;   // only the Test class, and it stays open: nothing closes, so nothing to warn about
        if (!GR.testOnly(a)) h += GR.quarterHtml(a);
        // The warning before it closes: on or off, how many days before, the words
        if (ac !== 'Never' && has(a.id, 'closeWarn') && (!tryOnly || ac === 'On a date')) {
          var wOn = sv(a.id, 'closeWarn') !== false, wText = wOn && has(a.id, 'closeWarnText');
          h += '<div class="arow"><span class="lbl">Warn them first<small>in the directions</small></span><div class="inl"><div class="seg">' + [[true, 'Yes'], [false, 'No']].map(function (o) { return '<button type="button" class="' + (wOn === o[0] ? 'on' : '') + '" data-act="setv" data-k="closeWarn" data-bool="1" data-v="' + o[0] + '" aria-pressed="' + (wOn === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
          if (wOn && has(a.id, 'closeWarnDays')) h += '<span class="pair"><input class="field" style="width:70px" type="number" min="1" max="30" step="1" value="' + esc(sv(a.id, 'closeWarnDays')) + '" data-sset="closeWarnDays" data-fk="warndays" aria-label="Days of warning"><span class="why">days before</span></span>';
          if (wText && ui.warnWords !== a.id) h += '<button class="b link sm" type="button" data-act="warnWords">Change the words</button>';
          h += '</div></div>';
          if (wText && ui.warnWords === a.id) h += '<div class="arow"><span class="lbl">Warning words</span><div class="inl"><input class="field" style="flex:1;min-width:260px" type="text" value="' + esc(sv(a.id, 'closeWarnText')) + '" placeholder="Heads up: this assignment closes {when}." data-sset="closeWarnText" data-fk="warntext" aria-label="The warning students see"><span class="why">{when} becomes the day and time.</span></div></div>';
        }
        used.closeWarn = used.closeWarnDays = used.closeWarnText = 1;
      }
      h += '</div>';
      h += '<div class="card"><h3 class="h3s">Grading</h3>';
      h += '<div class="arow"><span class="lbl">Points</span><div class="inl"><input class="field" style="width:96px" type="number" min="1" max="1000" value="' + esc(a.points) + '" data-apoints="1" data-fk="points" aria-label="Points"><span class="why">The whole assignment. Questions share it.</span></div></div>';
      if (has(a.id, 'autoClose') && has(a.id, 'latePenalty') && !GR.testOnly(a)) {
        var lose = pct(sv(a.id, 'latePenalty'));
        h += '<div class="arow"><span class="lbl">Late work<small>done after the due date</small></span><div class="inl"><div class="seg">' + [[0, 'No penalty'], [10, 'Lose 10%'], [20, 'Lose 20%']].map(function (o) { var on = Number(lose) === o[0]; return '<button type="button" class="' + (on ? 'on' : '') + '" data-act="setv" data-k="latePenalty" data-v="' + o[0] + '%" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div><span class="pair"><input class="field" style="width:70px" type="number" min="0" max="100" step="any" value="' + esc(lose) + '" data-sset="latePenalty" data-mode="pct" data-fk="latepct" aria-label="Percent late work loses"><span class="why">%</span></span><span class="why" id="asgLateSay">' + lateEx(lose) + '</span></div></div>';
      }
      h += '<div class="arow"><span class="lbl">Grades to Classroom</span><div class="seg">';
      [['draft', 'As drafts (you return them)'], ['return', 'Return them right away'], ['off', 'Don\'t send them']].forEach(function (o) { h += '<button type="button" class="' + (a.grades === o[0] ? 'on' : '') + '" data-act="grades" data-v="' + o[0] + '" aria-pressed="' + (a.grades === o[0]) + '">' + o[1] + '</button>'; });
      h += '</div></div>';
      if (has(a.id, 'zeroForMissing')) h += '<div class="arow"><span class="lbl">If they never start</span>' + segOf(a.id, 'zeroForMissing', [['false', 'Leave the grade blank'], ['true', 'Give a 0 after the due date']]).replace(/data-v="(true|false)"/g, function (m, v) { return 'data-v="' + v + '" data-bool="1"'; }) + '</div>';
      h += '</div>';
      // What students see, laid out like a Google Classroom assignment, full width
      var ct = sv(a.id, 'classroomText');
      h += '<div class="card"><h3 class="h3s">What students see in Google Classroom</h3><div class="gc">';
      h += '<div class="gchead"><span class="gcicon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="#fff" d="M19 3h-4.18A3 3 0 0 0 12 1a3 3 0 0 0-2.82 2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg></span><div class="gctitle"><div class="gcname">' + esc(a.title) + '</div>';
      h += '<div class="gcmeta"><span>' + plural(a.points, 'point') + '</span><span>' + (GR.firstDue(a) ? 'Due ' + esc(new Date(GR.firstDue(a)).toLocaleDateString([], { month: 'short', day: 'numeric' })) + ', ' + esc(timeWord(GR.firstDue(a))) : 'No due date') + '</span></div></div></div>';
      h += ct === undefined ? '<div class="txt">...</div>' : '<textarea class="txt auto" data-sset="classroomText" data-fk="crText" aria-label="Directions students see in Classroom">' + esc(ct) + '</textarea>';
      h += PIC.card(a) + '</div>' + PIC.note(a);
      h += '<p class="why">Click the directions to change them. They are used when it is first posted.</p></div>';
      h += '</div></div>';
      return h + barHtml(a);
    }

    /* ---------------- Assign: one Save ----------------
       On the Assign tab nothing goes to Class Pass or Google Classroom as it is clicked: each change shows on the
       page (classes, dates, closing, points, grades, topic, directions, when it posts) and waits in AD. The bar at
       the bottom says what Save will do; Save sends it all (the list's columns, then the settings, the topic, and
       last the post, so it goes to the classes and dates just saved). Cancel puts everything back. Leaving the tab
       with changes asks which. */
    var AD = null, adSending = false;
    function adHold(id) { return !adSending && route.view === 'a' && route.tab === 'assign' && route.id === id; }
    function ad(id) { if (!AD || AD.id !== id) AD = { id: id, was: snap(find(id)), wasS: {}, set: {}, sset: {} }; return AD; }
    function adPost(a) {
      var p = postPick(a);
      if (ui.post && ui.post.id === a.id) return postLabel(a, p) ? p : null;
      // a class checked on one that is posted already (or waits as a draft, or is scheduled): Save posts it there too, the same way
      var d = AD && AD.id === a.id && 'periods' in AD.set ? AD : null, was = d && (d.was.periods || []);
      return d && p.mode !== 'none' && was.length && givenOf(a).some(function (x) { return was.indexOf(x) === -1 && !(x !== 'Test' && was.indexOf('all') !== -1); }) ? { id: a.id, mode: p.mode, at: p.at } : null;
    }
    function adLines(a) {
      var d = AD && AD.id === a.id ? AD : null, out = [];
      if (d) {
        var set = d.set, ss = d.sset, wasP = givenOf(d.was), nowP = givenOf(a);
        if ('periods' in set) {
          var add = nowP.filter(function (p) { return wasP.indexOf(p) === -1; }), drop = wasP.filter(function (p) { return nowP.indexOf(p) === -1; });
          if (add.length) out.push('Give it to ' + list(add.map(className)));
          if (drop.length) out.push('Take it away from ' + list(drop.map(className)) + (crClasses(a).length ? ' (and out of their Classroom)' : ''));
        }
        if (d.dues && duesMoved(a, d)) out.push(a.dueDay || a.due && GR.testOnly(a) ? GR.dueLine(a) : a.due ? 'Due ' + when(a.due, true) + ' for every class' : 'No due date');
        if ('due' in set && a.due !== d.was.due) out.push(a.due && GR.testOnly(a) ? GR.dueLine(a) : a.due ? 'Due ' + when(a.due, true) : 'No due date');
        if ('points' in set && a.points !== d.was.points) out.push('Worth ' + plural(a.points, 'point'));
        if ('grades' in set && a.grades !== d.was.grades) out.push({ draft: 'Grades go to Classroom as drafts', 'return': 'Grades go back right away', off: 'Grades don\'t go to Classroom' }[a.grades]);
        if ('autoClose' in ss || 'closeOn' in ss) { var ac = sv(a.id, 'autoClose'); out.push(ac === 'Never' ? 'Never closes' : ac === 'On a date' ? 'Closes ' + when(dueOf(sv(a.id, 'closeOn')), true) : 'Closes ' + (ac === 'End of the quarter' ? 'on the last day of the quarter' : String(ac).toLowerCase() + (/after$/.test(ac) ? ' it\'s due' : ''))); }
        if ('closeWarn' in ss || 'closeWarnDays' in ss) out.push(sv(a.id, 'closeWarn') === false ? 'No warning before it closes' : 'Warns them ' + plural(Number(sv(a.id, 'closeWarnDays')) || 3, 'day') + ' before it closes');
        if ('closeWarnText' in ss) out.push('New warning words');
        if ('latePenalty' in ss) out.push('Late work loses ' + pct(sv(a.id, 'latePenalty')) + '%');
        if ('zeroForMissing' in ss) out.push(sv(a.id, 'zeroForMissing') ? 'A 0 if they never start' : 'Blank grade if they never start');
        if ('classroomText' in ss) out.push('New Classroom directions');
        Object.keys(ss).forEach(function (k) { if (!/^(autoClose|closeOn|closeWarn|closeWarnDays|closeWarnText|latePenalty|zeroForMissing|classroomText)$/.test(k)) out.push('Change ' + k); });
        if ('topic' in d && d.topic !== d.wasTopic) out.push(d.topic ? 'Classroom topic: ' + d.topic : 'No Classroom topic');
      }
      var p = adPost(a);
      if (p) out.push(p.mode === 'later' ? 'Post it to Google Classroom ' + when(p.at, true) : p === ui.post ? postLabel(a, p) : p.mode === 'draft' ? 'A draft in Classroom there too' : 'Post it there too');
      if (p && p.mode !== 'none' && !a.open && !a.testOpen) out.push('Open it for students');
      return out;
    }
    // Due when each class starts (assignments-grades.js): waits in AD like the rest, and goes with one checkDuesSet. One time for all, when
    // that is what it had, stays a plain change of the list's Due, so a class with its own date keeps it.
    function setDue(id, spec, now) {
      var d0 = ad(id), a = find(id);
      now.testDue = spec.day ? d0.was.testDue : 0;   // No due date takes the Test class's own away too
      Object.assign(a, now); d0.now = now;
      if (spec.mode === 'same' && !d0.was.dueDay) { delete d0.dues; d0.set.due = spec.day ? spec.day + 'T' + spec.time : ''; } else { delete d0.set.due; d0.dues = spec; }
      ui.postSaid = null;
      renderSoon(); assignPaint(a);
    }
    // The list came fresh while changes wait for Save: they go on top again
    function adAgain() {
      var a = AD && find(AD.id);
      if (!a) return;
      AD.was = snap(a); putLocal(a, AD.set);
      if (AD.dues) Object.assign(a, AD.now, { testDue: AD.dues.day ? AD.was.testDue : 0 });
    }
    function duesMoved(a, d) { var sig = function (x) { return JSON.stringify([x.due, x.dueDay || '', x.dueDay ? GR.times(x, a) : '']); }; return sig(a) !== sig(d.was); }
    // While the cursor is in a box the page isn't drawn again: the line on top, the times and the Save bar still follow
    function assignPaint(a) {
      if (route.view !== 'a' || route.tab !== 'assign' || route.id !== a.id) return;
      var top = main.querySelector('.say-back'), give = document.getElementById('asgGive'), shut = document.getElementById('asgShut'), late = document.getElementById('asgLateSay'), cols = main.querySelector('.cols'), bar = main.querySelector('.asg-savebar'), h = barHtml(a);
      if (top) top.innerHTML = sayBack(a, postPick(a));
      if (give && !give.contains(document.activeElement)) give.innerHTML = classTable(a);
      if (shut && !shut.contains(document.activeElement)) shut.innerHTML = shutHtml(a);
      if (late) late.textContent = lateEx(pct(sv(a.id, 'latePenalty')));
      if (bar) { if (h) bar.outerHTML = h; else bar.remove(); } else if (h && cols) cols.insertAdjacentHTML('afterend', h);
      paintSaved();
    }
    function chipTip(p) { var c = (S.classes || []).filter(function (x) { return x.period === p; })[0], n = c && c.names ? c.names.filter(String).join(', ') : ''; return n && n !== className(p) ? ' title="' + esc(n + (c.test ? ' in Google Classroom' : '')) + '"' : ''; }
    function barHtml(a) {
      var lines = adLines(a);
      if (!lines.length) return '';
      return '<div class="asg-savebar" role="region" aria-label="Changes not saved yet"><div class="sbl"><b>Not saved yet:</b> <span class="sbx">' + esc(lines.join(' · ')) + '</span></div><button class="b" type="button" data-act="adCancel">Cancel</button><button class="b main" type="button" data-act="adSave">Save</button></div>';
    }
    function paintBar() { var a = route.view === 'a' && find(route.id), x = main.querySelector('.asg-savebar .sbx'); if (a && x) x.textContent = adLines(a).join(' · '); paintSaved(); }
    function adDirty() { var a = AD && find(AD.id); return !!(a && adLines(a).length) || !!(ui.post && find(ui.post.id) && adPost(find(ui.post.id))); }
    function adCancel() {
      var d = AD, a = d && find(d.id);
      if (a) {
        Object.assign(a, d.was);
        var st = S.D[d.id] && S.D[d.id].settings;
        Object.keys(d.wasS).forEach(function (k) { if (st && st.byKey[k]) st.byKey[k].value = d.wasS[k]; });
        if ('topic' in d && D(d.id).cr) D(d.id).cr.topic = d.wasTopic;
      }
      if (a) GR.dropped(a.id);
      AD = null; ui.post = null; ui.newTopic = ui.renTopic = ui.delTopic = false;
    }
    // The class website keeps each assignment's start screen (cover.js there): asked once here, so the first student doesn't wait for it
    function warm(id) {
      if (/^(localhost|127\.)/.test(location.hostname)) return;
      var a = find(id), get = function (u) { try { fetch(u).catch(function () {}); } catch (e) { /* only a head start */ } };
      get('/api/cover/' + encodeURIComponent(id));
      if (a && labelOf(a) === 'Classwork') ask('checkArticleGet', { id: id }).then(function (r) { if (r && r.ok && r.v) get('/api/article/' + encodeURIComponent(id) + '/' + r.v); }, function () {});
    }
    function adSave(id) {
      var a = find(id), d = AD && AD.id === id ? AD : null, post = a && adPost(a);
      if (!a) return;
      clearTimeout(numTimers.points);
      var real = function (fn) { adSending = true; try { return fn(); } finally { adSending = false; } };
      var dues = d && d.dues && duesMoved(a, d) ? d.dues : null, dueNow = { due: a.due, dueDay: a.dueDay, dues: a.dues, testDue: a.testDue }, dueWas = d && { due: d.was.due, dueDay: d.was.dueDay, dues: d.was.dues, testDue: d.was.testDue };
      var set = d ? d.set : {}, ss = d ? d.sset : {}, hasTopic = d && 'topic' in d && d.topic !== d.wasTopic, topic = d && d.topic;
      // put the old values back, then make the changes for real (a failed save puts the old ones back again)
      if (d) { var st = S.D[id] && S.D[id].settings; Object.assign(a, d.was); Object.keys(d.wasS).forEach(function (k) { if (st && st.byKey[k]) st.byKey[k].value = d.wasS[k]; }); if (hasTopic && D(id).cr) D(id).cr.topic = d.wasTopic; }
      if (dues) Object.assign(a, dueNow);
      var dueBack = function () { Object.assign(a, dueWas); if (AD && AD.id !== id || route.id !== id) return; var d1 = ad(id); Object.assign(a, dueNow); d1.now = dueNow; d1.dues = dues; };
      AD = null;
      GR.forget(id, 'autoClose' in ss);
      ui.postSaid = { id: id, html: 'Saving...' + (post || dues || hasTopic || 'periods' in set ? ' (Google Classroom can take a few seconds)' : '') };
      var bad = [], late = [];   // late: saved, but Classroom said no for one class
      if (Object.keys(ss).length) real(function () { setS(id, ss); });
      var step = Object.keys(set).length ? real(function () { return editA(id, set, null, false); }) : editChain.then(function () { return { ok: true }; });   // a picture just picked is saved before it is posted
      step.then(function (x) {
        if (!x || !x.ok) { bad.push(problem(x)); if (dues) dueBack(); dues = null; return; }
        if (!dues) return;
        saving(1);
        return askNow('checkDuesSet', { id: id, day: dues.day, mode: dues.mode, time: dues.time, times: dues.times }).then(function (y) {
          saving(-1);
          if (!y || !y.ok) { bad.push(problem(y)); dueBack(); return; }
          Object.assign(a, { due: y.due, dueDay: y.dueDay, dues: y.dues });
          if (y.info) D(id).cr = y.info;
          (y.errors || []).forEach(function (e) { late.push(e + ' It is tried again by itself in a few minutes.'); });
        }, function () { saving(-1); bad.push(problem(null)); dueBack(); });
      }).then(function () {
        if (bad.length) return;
        return hasTopic ? real(function () { return saveTopic(id, topic); }) : null;
      }).then(function () {
        if (bad.length || !post) return;
        var what = { now: 'now', later: 'schedule', draft: 'draft', none: 'none' }[post.mode];
        saving(1);
        return askNow('checkClassroomSet', { id: id, post: what, postAt: post.mode === 'later' ? post.at : 0 }).then(function (x) {
          saving(-1);
          if (!x || !x.ok) { bad.push(problem(x)); return; }
          if (x.info) D(id).cr = x.info;
          (x.errors || []).forEach(function (e) { bad.push(e); });
          ui.post = null;
          loadList();
        }, function () { saving(-1); bad.push(problem(null)); });
      }).then(function () {
        bad = bad.concat(late);
        ui.postSaid = bad.length ? { id: id, bad: true, html: '<b>Not everything was saved:</b> ' + esc(bad.join(' ')) } : null;
        if (!bad.length) { toast('Saved.'); GR.dropped(id); if (post) warm(id); }
        GR.forget(id);   // its closing times are asked again
        if (!post && 'periods' in set) { loadClassroom(id); if (a.dueDay) loadList(); }   // a class added: it has its own start time now
        keep(); render();
      });
      render();
    }

    /* ================= Results ================= */
    function resultsHtml(a) {
      var d = D(a.id), k = kindOf(a);
      if (!d.kids && !d.kidsAsked) { d.kidsAsked = Date.now(); loadStudents(a.id); }
      var h = '';
      if (gameOf(a) && window.ASG_GAME_RESULTS) {
        var gt = /^(questions|live)$/.test(ui.rtab) ? ui.rtab : 'students';
        h += '<div class="card livecard"><div class="inl livehd"><h3 class="h3s grow">The class right now</h3><span class="why">Students see right or wrong after each question. Their best game is the grade.</span></div>';
        h += '<div class="rseg" role="tablist">' + [['students', 'Students'], ['questions', 'Questions'], ['live', 'Live now']].map(function (t) { return '<button type="button" role="tab" aria-selected="' + (gt === t[0]) + '" class="' + (gt === t[0] ? 'on' : '') + '" data-act="rtab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + GR.sendHtml(a) + '</div>';
        return h + '<div id="asgGame" class="rspot"></div>';
      }
      if (watchOf(a) && !(D(a.id).settings || {}).byKey && !D(a.id).settingsErr) return '<div class="empty">Loading the results...</div>';   // its settings say which Results it has
      if ((watchOf(a) && !twoOf(a) || lessonOf(a)) && window.ASG_VIDEO_RESULTS) {
        var ls = lessonOf(a);
        var vt = /^(questions|live)$/.test(ui.rtab) ? ui.rtab : 'students';
        h += '<div class="card livecard"><div class="inl livehd"><h3 class="h3s grow">The class right now</h3><span class="why">' + (ls ? 'The grade follows their answers and their time in the live lesson by itself.' : 'Each answer turns green, yellow or red when they check it. The grade follows by itself.') + '</span>' + (ls ? ASG_LT.buttons(a.id, true) : '<a class="b main vd-live" href="' + esc(ASG_VT.live(a.id)) + '" target="_blank" rel="noopener">▶ Live lesson</a>') + '</div>';
        h += '<div class="rseg" role="tablist">' + [['students', 'Students'], ['questions', ls ? 'Slides' : 'Questions'], ['live', 'Live now']].map(function (t) { return '<button type="button" role="tab" aria-selected="' + (vt === t[0]) + '" class="' + (vt === t[0] ? 'on' : '') + '" data-act="rtab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + GR.sendHtml(a) + '</div>';
        return h + '<div id="asgVideo" class="rspot"></div>';
      }
      if (k === 'Assessment' && (has(a.id, 'tsReleased') || twoOf(a))) {
        var rel = !!sv(a.id, 'tsReleased'), ro = !!sv(a.id, 'tsRetakesOpen'), now0 = String(sv(a.id, 'tsWhen')) === 'Immediately', retk = Number(sv(a.id, 'tsAttempts')) !== 1;
        // Classwork with corrections on: a student under the percent sees their score right away (scTsFixNow)
        var fixAt = labelOf(a) === 'Classwork' && a.open && has(a.id, 'tsFix') && sv(a.id, 'tsFix') !== false && !sv(a.id, 'lockAfterTurnIn') ? Number(sv(a.id, 'tsFixAt')) || 95 : 0;
        // Release only matters when Settings says "When released"
        h += '<div class="card livecard"><div class="inl livehd"><h3 class="h3s grow">The class right now</h3>';
        if (twoOf(a)) h += '<span class="why">The video first, then the questions after it. One grade for both.</span><a class="b main vd-live" href="' + esc(ASG_VT.live(a.id)) + '" target="_blank" rel="noopener">▶ Live lesson</a>';
        else if (now0) h += '<span class="why">Students see their score as soon as they submit (Settings).</span>';
        else h += '<span class="why">' + (rel ? 'Students can see their scores now.' : 'Scores are hidden until you show them.' + (fixAt ? ' Students under ' + num(fixAt) + '% see their score now, so they can fix missed questions.' : '')) + '</span><button class="b' + (rel ? '' : ' main') + '" type="button" data-act="tsflag" data-k="tsReleased">' + (rel ? 'Hide the scores again' : 'Show students their scores') + '</button>';
        if (retk && !twoOf(a)) h += '<button class="b" type="button" data-act="tsflag" data-k="tsRetakesOpen">' + (ro ? 'Close retakes' : 'Let them retake it') + '</button>';
        // Cards, Students and Questions like Pear Assessment, and
        // Live now: the Live class view while they take it (time left, Add time, let a paused student back in).
        var rt = ui.rtab || 'cards';
        h += '</div><div class="rseg" role="tablist">' + [['cards', 'Cards'], ['students', 'Students'], ['questions', 'Questions'], ['disputes', 'Disputes'], ['live', 'Live now']].map(function (t) { return '<button type="button" role="tab" aria-selected="' + (rt === t[0]) + '" class="' + (rt === t[0] ? 'on' : '') + '" data-act="rtab" data-v="' + t[0] + '">' + t[1] + (t[0] === 'disputes' && a.disputes && a.disputes.n ? '<span class="dp-n" title="Waiting for you">' + a.disputes.n + '</span>' : '') + '</button>'; }).join('') + '</div>' + GR.sendHtml(a) + '</div>';
        if (rt === 'live' || !window.ASG_RESULTS) return h + '<div class="card livecard"><div id="asgLiveClass" class="livespot flat" data-a="' + esc(a.id) + '"></div></div>';
        if (rt === 'disputes') return h + '<div id="asgDisputes"></div>';
        return h + '<div id="asgTsRes" class="rspot"></div>';
      }
      if (!d.kids) return h + '<div class="empty">' + (d.kidsErr ? esc(d.kidsErr) + '<br><button class="b" type="button" data-act="reloadK">Try again</button>' : 'Loading your students...') + '</div>';
      var kids = d.kids, real = kids.filter(function (x) { return countsIn(a, x.period); }), inn = real.filter(function (x) { return x.turnedIn; }).length, scored = real.filter(function (x) { return x.score != null; });
      var avg = scored.length ? scored.reduce(function (n, x) { return n + Number(x.score); }, 0) / scored.length : null;
      h += '<div class="stats"><div class="stat"><b>' + inn + ' / ' + real.length + '</b><span>turned it in</span></div><div class="stat"><b>' + (avg == null ? '-' : num(avg)) + ' / ' + a.points + '</b><span>average of those who started</span></div><div class="stat"><b>' + (real.length - inn) + '</b><span>not turned in yet</span></div><div class="stat"><b>' + real.filter(function (x) { return x.late; }).length + '</b><span>late</span></div></div>';
      h += '<div class="cols"><div><div class="card"><div class="inl mb"><h3 class="h3s grow">Students</h3><select class="field" data-ch="kidPer" aria-label="Which class"><option value="all">All classes</option>';
      var pers = []; kids.forEach(function (x) { if (pers.indexOf(x.period) === -1) pers.push(x.period); });
      pers.forEach(function (p) { h += '<option value="' + esc(p) + '"' + (ui.kidPer === p ? ' selected' : '') + '>' + esc(className(p)) + '</option>'; });
      h += '</select><select class="field" data-ch="kidShow" aria-label="Which students"><option value="all"' + (ui.kidShow === 'all' ? ' selected' : '') + '>Everyone</option><option value="not"' + (ui.kidShow === 'not' ? ' selected' : '') + '>Not turned in</option><option value="in"' + (ui.kidShow === 'in' ? ' selected' : '') + '>Turned in</option></select><button class="b sm" type="button" data-act="reloadK">↻ Check again</button></div>';
      var shown = kids.filter(function (x) { return (ui.kidPer === 'all' || x.period === ui.kidPer) && (ui.kidShow === 'all' || (ui.kidShow === 'in' ? x.turnedIn : !x.turnedIn)); });
      if (!shown.length) h += '<p class="why">Nobody here.</p>';
      shown.forEach(function (x) {
        var st = x.turnedIn ? 'pub' : x.last ? 'sch' : '';
        h += '<button type="button" class="kid" data-act="kid" data-v="' + esc(x.code) + '" aria-expanded="' + (ui.kidOpen === x.code) + '"><span class="dot ' + st + '"></span><span>' + esc(x.name) + ' <small class="faint">' + esc(x.status || '') + (x.late ? ' · late' : '') + '</small></span><span class="faint">' + esc(/^\d+$/.test(x.period) ? 'P' + x.period : x.period) + '</span><span>' + (x.score == null ? '-' : num(x.score) + ' / ' + a.points) + '</span></button>';
        if (ui.kidOpen === x.code) h += kidHtml(a, x);
      });
      h += '</div></div><div class="col-r">';
      var hard = ((a.summary || {}).hard || []);
      if (hard.length) h += '<div class="side-card"><h4>Hardest questions</h4><ul>' + hard.map(function (q) { return '<li><b>Q' + q.n + '</b>: ' + q.pct + '% green</li>'; }).join('') + '</ul></div>';
      h += '<div class="side-card"><h4>Grades in Google Classroom</h4><p class="why nm">Grades go to Classroom by themselves every 10 minutes during the school day.</p><button class="b sm" type="button" data-act="sync">Send grades now</button>' + (ui.syncSaid && ui.syncSaid.id === a.id ? '<div class="' + (ui.syncSaid.bad ? 'warn' : 'okay') + '">' + esc(ui.syncSaid.text) + '</div>' : '') + '</div>';
      return h + '</div></div>';
    }
    function kidHtml(a, x) {
      var d = D(a.id), one = d.kid && d.kid.code === x.code ? d.kid : null;
      if (!one) return '<div class="learn-box">Loading ' + esc(x.name) + '\'s answers...</div>';
      if (!one.ok) return '<div class="learn-box">' + esc(problem(one)) + '</div>';
      var h = '<div class="kidbox">';
      if (!one.items.some(function (it) { return it.text; })) h += '<p class="why">No answers yet.</p>';
      one.items.forEach(function (it, i) {
        if (!it.graded && !it.text) return;
        var cls = STATUS_CLS[it.status] || 'blank';
        h += '<div class="ka ' + cls + '"><div class="kq"><b>Q' + (i + 1) + '</b> ' + esc(plainQ(it.q)) + '</div><div class="kt">' + (it.text ? esc(it.text) : '<span class="faint">No answer</span>') + '</div>';
        if (it.text && it.graded && !it.fullAll) h += '<button class="b sm" type="button" data-act="full" data-q="' + esc(it.id) + '" data-on="' + (it.mine ? '0' : '1') + '">' + (it.mine ? 'Take back full credit' : (it.full ? 'Full credit ✓' : 'Give full credit')) + '</button>';
        h += '</div>';
      });
      return h + '</div>';
    }

    /* ================= saving questions ================= */
    // One line per assignment: every question change goes through it in order (row numbers move when a question
    // is added, moved or deleted). A change waits 0.7 seconds of quiet, then goes with quick: true (no answer key
    // push, no list again). Once the line is quiet, the rows come back once (their fixes) and the key goes out.
    var QS = {};
    function qs(id) { return QS[id] = QS[id] || { chain: Promise.resolve(), pend: 0, timer: 0, idle: 0, dirty: [], waiting: false, seq: 0, gone: [], tries: 0 }; }
    function qBusy(id) { var s = QS[id]; return !!(s && (s.pend > 0 || s.timer)); }
    // The row as the list holds it now: rows are read again after saves, so it is looked up by its ID every time.
    function rowOf(id, qid) { var Q = D(id).q; return Q && qid ? Q.rows.filter(function (y) { return y.id === qid; })[0] || null : null; }
    // The rows Class Pass answers go into the ones the page has (matched by ID): what isn't saved yet stays, and so
    // does the order while another change still waits its turn.
    function takeRows(id, reply) {
      var old = D(id).q, Q = qFrom(reply), s = qs(id), by = {}, seen = {}, lost, keyIn = function (o) { return o.id || 'row ' + o.row + ' ' + o.was; };
      var first = !old; old = old || { rows: [] };
      old.rows.concat(s.gone).forEach(function (o) { by[keyIn(o)] = o; });
      Q.rows = Q.rows.map(function (n) {
        // Two rows of the Sheet with one ID are two questions here: the first keeps the ID, the other goes by its row
        if (n.id && seen[n.id]) n.id = '';
        var key = keyIn(n), o = by[key];
        seen[key] = 1;
        if (!o) return n;
        o.orderIds = n.orderIds; o.auto = n.auto;
        var c = n.cells;
        Object.keys(o.dirty).forEach(function (k) { c[k] = o.dirty[k]; if (Q.head.indexOf(k) === -1) Q.head.push(k); });
        o.row = n.row; o.was = n.was; o.problems = n.problems; o.cells = c;
        if (!('Answer type' in o.dirty)) o.kind = n.kind;
        return o;
      });
      if (!first && s.pend > 1 || old.rows.some(function (o) { return !o.row; })) Q.rows = old.rows.filter(function (o) { return !o.row || seen[keyIn(o)]; });
      else Q.rows = Q.rows.filter(function (o) { return s.gone.indexOf(o) === -1; });
      D(id).q = Q;
      // a question somebody took out of the Sheet can't be saved any more
      if (s.pend <= 1) {
        lost = s.dirty.filter(function (o) { return o.row && Q.rows.indexOf(o) === -1; });
        if (lost.length) { s.dirty = s.dirty.filter(function (o) { return lost.indexOf(o) === -1; }); if (lost.some(function (o) { return !o.dropped; })) toast('A question you changed is not in the Sheet any more, so that change is gone.', null, true); }
      }
      return Q;
    }
    function setQ(id, r, name, value, wait) {
      var Q = D(id).q, h = hd(Q, name);
      if (Q.rows.indexOf(r) === -1) r = rowOf(id, r.id) || r;
      if (Q.head.indexOf(h) === -1) Q.head.push(h);
      r.cells[h] = value;
      r.dirty[h] = value;
      r.refused = false;
      if (h === 'Answer type') r.kind = '';
      var s = qs(id);
      if (/^(Students can check|Answer type|Right choice|Grade by hand|Idea \d+ key words)$/.test(h)) s.intro = true;   // the ready-made directions say if there is a Check answer button
      s.seq++;
      if (s.dirty.indexOf(r) === -1) s.dirty.push(r);
      tryLast = {};
      if (!s.waiting) { s.waiting = true; saving(1); }
      clearTimeout(s.timer); clearTimeout(s.idle);
      s.timer = setTimeout(function () { flushQ(id); }, wait == null ? 700 : wait);
    }
    function flushQ(id) {
      var s = qs(id);
      clearTimeout(s.timer); s.timer = 0;
      if (s.waiting) { s.waiting = false; saving(-1); }
      // one the Sheet said no to (too long, say) waits until it is changed; it still counts as not saved
      var rows = s.dirty.filter(function (r) { return !r.refused; }); s.dirty = s.dirty.filter(function (r) { return r.refused; });
      rows.forEach(function (r) { line(id, function () { return saveRow(id, r); }); });
    }
    // One question's unsaved cells to its row; a question the Sheet doesn't have yet is put in under the one above it.
    function saveRow(id, r) {
      var s = qs(id), cells = r.dirty, Q = D(id).q, isNew = !r.row, idH = hd(Q, 'ID'), i;
      if (r.dropped) return null;
      r.dirty = {};
      if (isNew) {
        cells = {};
        Object.keys(r.cells).forEach(function (k) { if (String(r.cells[k]).trim() && (k !== idH || Q.head.indexOf(idH) !== -1)) cells[k] = r.cells[k]; });
      }
      if (!Object.keys(cells).length) return null;
      var req = { id: id, row: r.row || 0, was: r.was, cells: cells, quick: true };
      if (isNew) {
        // Class Pass takes no question without words
        if (!String(cells[hd(Q, 'Question')] || '').trim()) cells[hd(Q, 'Question')] = 'New question';
        for (i = Q.rows.indexOf(r) - 1; i >= 0 && !Q.rows[i].row; i--) { /* the nearest one above that is in the Sheet */ }
        req.after = i >= 0 ? Q.rows[i].row : 1;
      }
      var back = function () { Object.keys(cells).forEach(function (k) { if (!(k in r.dirty)) r.dirty[k] = cells[k]; }); if (s.dirty.indexOf(r) === -1) s.dirty.push(r); };
      return askNow('checkQuestionSave', req).then(function (x) {
        if (!x || !x.ok) { back(); if (x && /^(bad|missing)$/.test(x.error)) r.refused = true; throw x || null; }
        s.tries = 0;
        if (isNew) D(id).q.rows.concat(s.gone).forEach(function (y) { if (y !== r && y.row >= x.saved) y.row++; });
        r.row = x.saved || r.row;
        if (x.rowId && (x.rowId === r.id || !rowOf(id, x.rowId))) { if (route.q && route.q === r.id && r.id !== x.rowId) route.q = x.rowId; r.id = r.was = x.rowId; }
        return x;
      }, function (e) { back(); throw e; });
    }
    // A new question, on the page at once and in the Sheet right after. at: its place in the list. Its ID is made here.
    function insertQ(id, cells, at) {
      var Q = D(id).q, idH = hd(Q, 'ID'), c = {};
      if (!Q) return null;
      Object.keys(cells).forEach(function (k) { var h = hd(Q, k); c[h] = String(cells[k] == null ? '' : cells[k]); if (Q.head.indexOf(h) === -1 && h !== idH) Q.head.push(h); });
      if (!c[idH]) do { c[idH] = 'q' + Math.random().toString(36).slice(2, 8); } while (rowOf(id, c[idH]));
      var r = { row: 0, id: c[idH], was: '', kind: '', cells: c, problems: [], dirty: {} }, s = qs(id);
      if (c[hd(Q, 'Students can check')]) s.intro = true;
      Object.keys(c).forEach(function (k) { r.dirty[k] = c[k]; });
      Q.rows.splice(at == null ? Q.rows.length : at, 0, r);
      if (s.timer) flushQ(id);
      s.seq++;
      s.dirty.push(r);
      flushQ(id);
      return r;
    }
    // A question taken off the page at once; the Sheet catches up. No message: the editor says it, with its own Undo.
    function dropQ(id, r) {
      var Q = D(id).q, s = qs(id), i = Q.rows.indexOf(r);
      if (i === -1) return;
      if (s.timer) flushQ(id);
      s.seq++;
      Q.rows.splice(i, 1); s.gone.push(r); r.dropped = true;
      if (cell(Q, r, 'Students can check').trim()) s.intro = true;   // maybe the last one with a Check answer button
      line(id, function () {
        var end = function () { s.gone = s.gone.filter(function (y) { return y !== r; }); };
        if (!r.row) { end(); return null; }
        return askNow('checkQuestionMove', { id: id, to: 'delete', row: r.row, was: r.was, push: false }).then(function (x) {
          end();
          if (!x || !x.ok) throw x || null;
          takeRows(id, x);
        }, function (e) { end(); throw e; });
      });
    }
    // A question moved without changing its part (Undo puts the parts back by itself)
    function shiftQ(id, r, onto, after) {
      var rows = D(id).q.rows;
      rows.splice(rows.indexOf(r), 1); rows.splice(rows.indexOf(onto) + (after ? 1 : 0), 0, r);
      moveQ(id, r, 'at', { target: onto.row, targetWas: onto.was, targetId: onto.id, after: !!after });
    }
    // Changes that didn't save go again by themselves: soon, then every minute, until they are in
    function retryQ(id, wait) {
      var s = qs(id);
      clearTimeout(s.retry);
      if (s.dirty.some(function (r) { return !r.refused; })) s.retry = setTimeout(function () { if (!s.timer) flushQ(id); }, wait);
    }
    window.addEventListener('online', function () { Object.keys(QS).forEach(function (id) { QS[id].tries = 0; retryQ(id, 300); }); });
    function line(id, fn) {
      var s = qs(id);
      s.pend++; s.seq++; saving(1);
      clearTimeout(s.idle);
      var p = s.chain.then(fn);
      s.chain = p.then(function () { end(true); }, function (x) { end(false, x); });
      function end(ok, x) {
        s.pend--; saving(-1);
        if (!ok) {
          var was = lastBad; lastBad = problem(x); s.tries++;
          if (s.tries < 3 || lastBad !== was || !s.dirty.length) toast('Not saved: ' + lastBad, null, true);   // said once or twice; after that the header says it
          paintSaved();
          // nothing is lost: what didn't save goes again by itself, and the rows are read again
          retryQ(id, Math.min(60000, 6000 * s.tries));
          setTimeout(function () { if (!qBusy(id)) loadQuestions(id); }, 1500);
        } else if (s.pend === 0 && !s.timer) { if (!s.dirty.length) lastBad = ''; paintSaved(); retryQ(id, 300); }
        if (s.pend === 0 && !s.timer) s.idle = setTimeout(function () { quietQ(id); }, 1200);
      }
      return p;
    }
    // The line is quiet: the rows again (fixes, IDs) and the answer key to the site
    function quietQ(id) {
      var seq = qs(id).seq;
      askNow('checkQuestionRows', { id: id, status: true }).then(function (r) {
        if (r && r.ok && !qBusy(id) && qs(id).seq === seq) { takeRows(id, r); keep(); renderSoon(); }
      }, function () {});
      askNow('checkQuickPush', { id: id }).then(pvBump, pvBump);
      var st = D(id).settings;
      if (qs(id).intro) { qs(id).intro = false; if (st && st.introUsual) loadSettings(id); }
    }
    // Everything waiting for this assignment's questions is saved (Try it checks with the saved key)
    function qIdle(id) {
      var s = QS[id];
      if (!s) return Promise.resolve();
      if (s.timer) flushQ(id);
      return s.chain;
    }
    // What a change is about to remove, so Undo can put it back
    function keepCells(id, r, names) {
      var Q = D(id).q, back = {};
      names.forEach(function (n) { back[n] = cell(Q, r, n); });
      var extra = {}; if (r.addIdeas) Object.keys(r.addIdeas).forEach(function (k) { extra[k] = r.addIdeas[k]; });
      return function () {
        Object.keys(back).forEach(function (n) { setQ(id, r, n, back[n], 300); });
        r.addIdeas = extra; render(); toast('Put back.');
      };
    }
    function addQ(id, type) {
      var a = find(id), r = a && curRow(a);
      if (QS[id] && QS[id].timer) flushQ(id);
      var cells = { 'Question': type === 'note' ? 'Title' : 'New question', 'Answer type': type === 'typed' ? '' : type }, Qn = D(id).q;
      if (type === 'multiple choice' || type === 'multiple select') { cells['Choice 1'] = 'Option 1'; cells['Choice 2'] = 'Option 2'; }
      if (type === 'note') cells.Points = '0';
      // a new written answer: the teacher reads it (Auto Grade off), as on Google Forms
      if (type === 'typed') { cells['Grade by hand'] = 'x'; cells.Points = '1'; }
      // a drawing is scored by the teacher; a label a picture question starts with its picture to add
      if (type === 'draw' || type === 'label') cells.Points = '1';
      if (type === 'draw') cells.Question = 'Draw ';
      var secName = ui.pendingSec && ui.pendingSec.id === id ? ui.pendingSec.name : r && Qn ? secOf(Qn, Qn.rows.indexOf(r)) : '';
      if (secName) cells.Section = secName;
      ui.pendingSec = null;
      toast('Adding a question...');
      line(id, function () {
        return askNow('checkQuestionSave', { id: id, row: 0, after: r ? r.row : 0, cells: cells, quick: true }).then(function (x) {
          if (!x || !x.ok) throw x;
          return askNow('checkQuestionRows', { id: id }).then(function (q) {
            if (!q || !q.ok) throw q;
            takeRows(id, q);
            var made = D(id).q.rows.filter(function (y) { return y.row === x.saved; })[0];
            ui.fresh = made ? made.id : null;
            qGo(id, made ? made.id : null);
            renderSoon();
          });
        });
      });
    }
    // Undo for a deleted question: the same cells (its ID too, so students' answers still match) back in its place
    function unDelete(id, cells, after) {
      line(id, function () {
        return askNow('checkQuestionSave', { id: id, row: 0, after: after || 1, cells: cells, quick: true }).then(function (x) {
          if (!x || !x.ok) throw x;
          return askNow('checkQuestionRows', { id: id }).then(function (q) {
            if (!q || !q.ok) throw q;
            takeRows(id, q);
            var back = D(id).q.rows.filter(function (y) { return y.row === x.saved; })[0];
            toast('The question is back.');
            qGo(id, back ? back.id : null);
            renderSoon();
          });
        });
      });
    }
    // Up, down or dragged: it joins the section of the question it goes past or lands on,
    // as in Google Forms. Blank Section cells are filled in first, so the questions it leaves keep theirs.
    function moveQAt(id, r, to, onto, after) {
      var Q = D(id).q, i = Q.rows.indexOf(r), ref = onto || (to === 'up' ? Q.rows[i - 1] : to === 'down' ? Q.rows[i + 1] : null);
      if (!ref || ref === r) return;
      var sec = secOf(Q, Q.rows.indexOf(ref));
      if (Q.rows.some(function (x) { return cell(Q, x, 'Section').trim(); })) Q.rows.forEach(function (x, k) { var s0 = secOf(Q, k); if (s0 && !cell(Q, x, 'Section').trim()) setQ(id, x, 'Section', s0, 0); });
      var more = onto ? { target: ref.row, targetWas: ref.was, targetId: ref.id, after: !!after } : null;
      // The list moves now and the Sheet catches up. Row numbers stay the Sheet's until it answers.
      var rows = Q.rows, from = rows.indexOf(r);
      if (!onto) { var j = rows.indexOf(ref); rows[from] = ref; rows[j] = r; }
      else { rows.splice(from, 1); rows.splice(rows.indexOf(ref) + (after ? 1 : 0), 0, r); }
      // Its part is saved now, before the move: written after the reply it could land on top of an Undo
      if (cell(Q, r, 'Section').trim() !== sec) setQ(id, r, 'Section', sec, 0);
      ui.qMoved = r.id; clearTimeout(ui.qMovedT); ui.qMovedT = setTimeout(function () { ui.qMoved = null; }, 1500);
      qGo(id, r.id);
      moveQ(id, r, onto ? 'at' : to, more);
    }
    function moveQ(id, r, to, more) {
      if (QS[id] && QS[id].timer) flushQ(id);
      // The rows are looked up again when it is this move's turn: a move clicked while the one before was still saving
      // carried the old row numbers. If the Sheet still says it changed, the rows are read again and it tries once more.
      var fresh = function (req) {
        var Qn = D(id).q, by = function (qid) { return qid ? Qn.rows.filter(function (y) { return y.id === qid; })[0] : null; };
        var me = by(r.id) || r; req.row = me.row; req.was = me.was;
        var tg = more && by(more.targetId); if (tg) { req.target = tg.row; req.targetWas = tg.was; }
        req.push = false;   // the page sends checkQuickPush once the moves stop (quietQ)
        return req;
      };
      line(id, function () {
        var req = { id: id, to: to };
        if (more) Object.keys(more).forEach(function (k) { if (k !== 'targetId') req[k] = more[k]; });
        return askNow('checkQuestionMove', fresh(req)).then(function (x) {
          if (x && x.error === 'moved') return askNow('checkQuestionRows', { id: id }).then(function (y) { if (y && y.ok) takeRows(id, y); return askNow('checkQuestionMove', fresh(req)); });
          return x;
        }).then(function (x) {
          if (!x || !x.ok) throw x;
          var keepId = r.id;
          takeRows(id, x);
          if (to === 'delete') {
            var cells0 = {}, before = 0;
            Object.keys(r.cells).forEach(function (k) { if (String(r.cells[k]).trim()) cells0[k] = r.cells[k]; });
            D(id).q.rows.forEach(function (y) { if (y.row < r.row) before = y.row; });
            toast('Deleted Q: "' + String(cells0[hd(D(id).q, 'Question')] || '').slice(0, 40) + '".', function () { unDelete(id, cells0, before); }); var next = D(id).q.rows.filter(function (y) { return y.row >= r.row; })[0] || D(id).q.rows[D(id).q.rows.length - 1]; qGo(id, next ? next.id : 'dir'); }
          else if (route.q !== keepId && !edLive()) qGo(id, keepId);
          renderSoon();
        });
      });
    }

    /* ================= list changes (title, open, due, points, classes, grades) ================= */
    var editChain = Promise.resolve(), pendEdit = {};
    function dueOf(v) { if (!v) return 0; var t = new Date(String(v).length <= 10 ? v + 'T23:59' : v).getTime(); return isFinite(t) ? t : 0; }
    function putLocal(a, set) {
      if ('title' in set && String(set.title).trim()) a.title = String(set.title).trim().slice(0, 150);
      if ('due' in set) {   // '2027-03-19@class' = when each class starts that day (scGrDueRead in SelfCheckGrades.gs)
        var dp = String(set.due || '').split('@');
        a.due = dueOf(dp[0]); a.dueDay = /^class/.test(dp[1] || '') ? dp[0].slice(0, 10) : ''; a.dues = null;
        if (!set.due) a.testDue = 0;
      }
      if ('periods' in set) a.periods = String(set.periods || '').split(/[,;]/).map(function (p) { return p.trim(); }).filter(String);
      if ('points' in set && Number(set.points) > 0) a.points = Math.round(Number(set.points) * 100) / 100;
      if ('open' in set) { a.open = set.open !== false; a.testOpen = false; }
      if ('grades' in set) a.grades = set.grades;
      if ('classroom' in set) { a.classroom = set.classroom; if (!('open' in set) && set.classroom !== 'none') { a.open = true; a.testOpen = false; } }   // posting opens it (checkEdit)
      if ('group' in set) a.group = String(set.group || '').trim();
      if ('type' in set) a.type = String(set.type || '').trim() || a.kind;
    }
    function snap(a) { return { title: a.title, due: a.due, dueDay: a.dueDay, dues: a.dues, testDue: a.testDue, testOpen: a.testOpen, periods: (a.periods || []).slice(), points: a.points, open: a.open, grades: a.grades, classroom: a.classroom, group: a.group, type: a.type === a.kind ? '' : a.type || '' }; }
    // Several assignments at once (a unit renamed): one request
    function editMany(ids, set, words) {
      var was = {};
      var each = 'due' in set && ids.some(function (id) { return (find(id) || {}).dueDay; }) || /@(class|own)/.test(set.due || '');   // times for each class: the server works them out
      ids.forEach(function (id) { var a = find(id); if (a) { was[id] = snap(a); putLocal(a, set); } });
      render(); keep(); saving(1);
      var p = editChain.then(function () { return askNow('checkEdit', { ids: ids, set: set }); });
      editChain = p.then(function () {}, function () {});
      return p.then(function (x) {
        saving(-1);
        if (!x || !x.ok) { ids.forEach(function (id) { var a = find(id); if (a && was[id]) Object.assign(a, was[id]); }); toast('Not saved: ' + problem(x), null, true); renderSoon(); return; }
        if ('type' in set && route.view === 'a' && ids.indexOf(route.id) !== -1) loadSettings(route.id);   // the label changes the ready-made directions
        if (each) loadList();
        if ((x.errors || []).length) toast('Saved, but not everywhere: ' + x.errors[0] + ' It is tried again by itself in a few minutes.', null, true);
        if (words) toast(words, function () {
          var back = {};
          ids.forEach(function (id) { if (!was[id]) return; var w = {}, b0 = x.before && x.before[id] || was[id]; Object.keys(set).forEach(function (k) { w[k] = b0[k]; }); back[id] = w; });
          var groups = {};
          Object.keys(back).forEach(function (id) { var k = JSON.stringify(back[id]); (groups[k] = groups[k] || []).push(id); });
          Promise.all(Object.keys(groups).map(function (k) { return editMany(groups[k], JSON.parse(k), null); })).then(function () { toast('Undone.'); });
        });
        paintSaved();
      }, function () { saving(-1); ids.forEach(function (id) { var a = find(id); if (a && was[id]) Object.assign(a, was[id]); }); toast('Not saved: ' + problem(null), null, true); renderSoon(); });
    }
    // The list's order (the Order column), saved after a move in Arrange
    function saveOrder() {
      saving(1);
      var ids = S.list.map(function (a) { return a.id; }).filter(Boolean);
      var p = editChain.then(function () { return askNow('checkOrder', { ids: ids }); });
      editChain = p.then(function () {}, function () {});
      p.then(function (x) { saving(-1); if (!x || !x.ok) { toast('The new order was not saved: ' + problem(x), null, true); loadList(); } else { keep(); paintSaved(); } },
        function () { saving(-1); toast('The new order was not saved: ' + problem(null), null, true); loadList(); });
    }
    // Moves a to the end of unit u in the list (or the end of the list for a new unit)
    function toUnitEnd(a, u) {
      S.list.splice(S.list.indexOf(a), 1);
      var last = -1;
      S.list.forEach(function (x, i) { if ((x.group || '') === u) last = i; });
      if (last === -1) S.list.push(a); else S.list.splice(last + 1, 0, a);
    }
    function editA(id, set, words, undoable) {
      var a = find(id);
      if (!a) return Promise.resolve(null);
      if (adHold(id) && !('open' in set)) { var d0 = ad(id); putLocal(a, set); Object.assign(d0.set, set); renderSoon(); return Promise.resolve({ ok: true }); }
      var was = snap(a);
      putLocal(a, set);
      if ('open' in set && AD && AD.id === id) { AD.was.open = a.open; AD.was.testOpen = a.testOpen; }   // Cancel on the Assign tab leaves it so
      pendEdit[id] = Object.assign(pendEdit[id] || {}, set);
      renderSoon(); keep();
      saving(1);
      var p = editChain.then(function () { return askNow('checkEdit', { ids: [id], set: set }); });
      editChain = p.then(function () {}, function () {});
      return p.then(function (x) {
        saving(-1);
        Object.keys(set).forEach(function (k) { if (pendEdit[id] && pendEdit[id][k] === set[k]) delete pendEdit[id][k]; });
        if ((!x || !x.ok) && 'open' in set && AD && AD.id === id) { AD.was.open = was.open; AD.was.testOpen = was.testOpen; }
        if (!x || !x.ok) { Object.assign(a, was); lastBad = problem(x); toast('Not saved: ' + lastBad, null, true); renderSoon(); keep(); return x; }
        lastBad = '';
        if ('type' in set && D(id).settings) loadSettings(id);   // the label changes the ready-made directions
        if (words) toast(words, undoable === false ? null : function () {
          var b = x.before && x.before[id], back = {};
          if (!b) return;
          Object.keys(set).forEach(function (k) { back[k] = b[k]; });
          editA(id, back, 'Undone.', false);
        });
        paintSaved();
        return x;
      }, function () { saving(-1); Object.assign(a, was); lastBad = problem(null); toast('Not saved: ' + lastBad, null, true); renderSoon(); });
    }

    /* ================= dialogs ================= */
    function openLayer(html, cls) {
      layer.innerHTML = '<div class="veil" data-act="veil"><div class="dlg ' + (cls || '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
      var f = layer.querySelector('[autofocus], input, button.pick, .b.main'); if (f) f.focus();
    }
    function closeLayer() { layer.innerHTML = ''; nw = null; lb = null; pendingYes = null; }
    var nw = null, pendingYes = null, GAME = 'Review game', VIDEO = 'Video Check', LESSON = 'Live Lesson', ESCAPE = 'Escape Room';   // the other choices in the New box (Classwork that is played, and Classwork with a video that stops)
    function newDlg() {
      if (!nw) nw = { step: KIND_ORDER.length > 1 ? 1 : 2, kind: KIND_ORDER.length > 1 ? null : KIND_ORDER[0], title: '', unit: '', label: 'Test', classes: [] };
      var h = KIND_ORDER.length < 2 ? '' : '<div class="steps"><span class="' + (nw.step === 1 ? 'on' : '') + '">1. What are you making?</span><span>›</span><span class="' + (nw.step === 2 ? 'on' : '') + '">2. Name it</span></div>';
      if (nw.step === 1) {
        h += '<h2>What are you making?</h2><p class="lede">Pick one. You can change it later on its Settings tab.</p><div class="picks">';
        KIND_ORDER.forEach(function (k) { h += '<button type="button" class="pick' + (nw.kind === k ? ' on' : '') + '" data-act="nwKind" data-v="' + esc(k) + '"><span class="i">' + KINDS[k].icon + '</span><b>' + esc(kname(k)) + '</b>' + esc(KINDS[k].say) + '</button>'; });
        h += '</div><div class="dlg-foot"><button class="b" type="button" data-act="close">Cancel</button><button class="b main" type="button" data-act="nwNext"' + (nw.kind ? '' : ' disabled') + '>Next</button></div>';
      } else {
        var units = []; unitNames().forEach(function (u) { if (u) units.push(u); });
        h += '<h2>' + KINDS[nw.kind].icon + ' New ' + (KIND_ORDER.length < 2 ? 'assignment' : esc(lc(kname(nw.kind)))) + '</h2><p class="lede">' + (nw.label === GAME ? 'Students play it for points: one question at a time, with streaks, power-ups and a leaderboard. Their best game is the grade. It has no due date and never closes unless you pick one.' : nw.label === VIDEO ? 'A video that stops for questions, live with the whole class or on their own. You pick the video and add the questions next.' : nw.label === LESSON ? 'Your Google Slides on every student\'s screen, with questions on the slides. You paste the link of your deck next.' : nw.label === ESCAPE ? 'Classwork with a lock on every question. A right answer opens the next one, and students try to open them all.' : nw.label === 'Classwork' ? 'It has no time limit, shows scores right away, and closes at the end of the quarter, unless you saved your own Classwork defaults.' : 'It starts with your usual settings.') + ' You can change everything after.</p>';
        h += '<div class="form-row"><label for="nwTitle">Name</label><input id="nwTitle" type="text" value="' + esc(nw.title) + '" placeholder="Like: Newton\'s Third Law" data-nw="title" autofocus></div>';
        h += '<div class="form-row"><label>Label <span class="faint">(what it is called)</span></label><div class="cchips">' + LABELS.map(function (l) { return l[0]; }).concat(GAME, VIDEO, LESSON, ESCAPE).map(function (l) { var on = nw.label === l; return '<button type="button" class="cchip' + (on ? ' on' : '') + '" data-act="nwLabel" data-v="' + l + '" aria-pressed="' + on + '">' + labelSay(l) + '</button>'; }).join('') + '</div></div>';
        h += '<div class="form-row"><label for="nwUnit">Unit <span class="faint">(optional)</span></label><input id="nwUnit" type="text" list="asgUnits" value="' + esc(nw.unit) + '" placeholder="Like: Forces and motion" data-nw="unit"><datalist id="asgUnits">' + units.map(function (u) { return '<option value="' + esc(u) + '">'; }).join('') + '</datalist></div>';
        h += '<div class="form-row"><label>Classes <span class="faint">(you can change these later on Assign)</span></label><div class="cchips">' + allPeriods().map(function (c) { var on = nw.classes.indexOf(c) !== -1; return '<button type="button" class="cchip' + (on ? ' on' : '') + '" data-act="nwCls" data-v="' + esc(c) + '" aria-pressed="' + on + '">' + esc(className(c)) + '</button>'; }).join('') + '</div><small class="why">None picked = only the test class (' + esc(className('Test')) + ') for now.</small></div>';
        h += '<div class="dlg-foot">' + (KIND_ORDER.length < 2 ? '<button class="b" type="button" data-act="close">Cancel</button>' : '<button class="b" type="button" data-act="nwBack">Back</button>') + '<button class="b main" type="button" data-act="nwMake"' + (nw.busy ? ' disabled' : '') + '>' + (nw.busy ? 'Making it... (a few seconds)' : 'Make it') + '</button></div>';
        if (nw.err) h += '<div class="warn">' + esc(nw.err) + '</div>';
      }
      openLayer(h);
    }
    function confirmDlg(title, text, yes, go) {
      openLayer('<h2>' + esc(title) + '</h2><p class="lede big">' + text + '</p><div class="dlg-foot"><button class="b" type="button" data-act="close">Cancel</button><button class="b main" type="button" data-act="yes">' + esc(yes) + '</button></div>', 'small');
      pendingYes = go;
    }

    /* ---------------- label and unit (2026-12-21) ----------------
       "there is no way to edit the assignment category after creation": one box for both, from the label beside the title,
       the unit above it, the ... menu and Settings. */
    var lb = null;
    function labelDlg(id) {
      var a = find(id || (lb && lb.id));
      if (!a) return;
      if (!lb || lb.id !== a.id) lb = { id: a.id, label: labelOf(a), unit: a.group || '', fresh: '' };
      var h = '<h2>Label and unit</h2><p class="lede">' + esc(a.title) + '</p>';
      h += '<div class="picks">' + LABELS.map(function (l) { var on = lb.label === l[0]; return '<button type="button" class="pick' + (on ? ' on' : '') + '" data-act="lbPick" data-v="' + l[0] + '" aria-pressed="' + on + '"><b>' + l[2] + ' ' + labelSay(l[0]) + '</b>' + esc(l[3]) + '</button>'; }).join('') + '</div>';
      h += '<div class="form-row lb-unit"><label>Unit</label><div class="cchips">' + unitNames().map(function (u) { var on = !lb.fresh.trim() && lb.unit === u; return '<button type="button" class="cchip' + (on ? ' on' : '') + '" data-act="lbUnit" data-v="' + esc(u) + '" aria-pressed="' + on + '">' + esc(u || 'No unit') + '</button>'; }).join('') + '</div></div>';
      h += '<div class="form-row"><label for="lbNew">Or a new unit</label><input id="lbNew" type="text" maxlength="80" value="' + esc(lb.fresh) + '" placeholder="Like: Forces and motion"></div>';
      openLayer(h + '<div class="dlg-foot"><button class="b" type="button" data-act="close">Cancel</button><button class="b main" type="button" data-act="lbSave" autofocus>Save</button></div>', 'small');
    }
    function labelSave() {
      var a = lb && find(lb.id);
      if (!a) { closeLayer(); return; }
      var set = {}, unit = lb.fresh.trim() || lb.unit, words = [];
      if (lb.label !== labelOf(a)) { set.type = lb.label === 'Test' ? '' : lb.label; words.push('is labeled ' + labelSay(lb.label)); }
      if (unit !== (a.group || '')) { set.group = unit; words.push('is in ' + (unit || 'No unit')); }
      closeLayer();
      if (!words.length) return;
      gameFirst([a.id], set.type === '' ? 'Test' : '', function () { if ('group' in set) toUnitEnd(a, unit); editMany([a.id], set, a.title + ' ' + words.join(' and ') + '.').then(function () { if ('group' in set) saveOrder(); }); });
    }
    // A Test is never a game, so a game students have played would lose its best tries: he says yes first, like with the switch in Settings
    var WATCH_WORDS = 'the video doesn\'t stop any more, and what each student watched and the credit for a later try are gone from the grades. ';
    var LESSON_WORDS = 'students lose the slides and their answers on them, and their grades change. ';
    var OFF_WORDS = 'each grade goes by the game they are on now, not their best one, and points and the leaderboard are gone. ';
    function gameFirst(ids, label, go) {
      var had = label !== 'Test' ? [] : ids.map(find).filter(function (a) { var s = a && a.summary || {}; return a && (a.game || a.watch || a.lesson) && (s.started || s.turnedIn); }), vid = had.length && had.every(function (a) { return !a.game; });
      if (!had.length) { go(); return; }
      if (had.every(lessonOf)) { confirmDlg('Make ' + (had.length > 1 ? 'these Live Lessons Assessments?' : 'this Live Lesson an Assessment?'), 'Students have worked on ' + list(had.map(function (a) { return '"' + esc(a.title) + '"'; })) + '. An Assessment can\'t be a Live Lesson: ' + LESSON_WORDS + 'Label it Classwork again to bring all of that back.', had.length > 1 ? 'Make them Assessments' : 'Make it an Assessment', go); return; }
      if (vid) {
        confirmDlg('Make ' + (had.length > 1 ? 'these Video Checks Assessments?' : 'this Video Check an Assessment?'), 'Students have worked on ' + list(had.map(function (a) { return '"' + esc(a.title) + '"'; })) + '. An Assessment can\'t be a Video Check: ' + WATCH_WORDS + 'Label it Classwork again to bring all of that back.', had.length > 1 ? 'Make them Assessments' : 'Make it an Assessment', go);
        return;
      }
      confirmDlg('Make ' + (had.length > 1 ? 'these review games Assessments?' : 'this review game an Assessment?'), 'Students have played ' + (had.length > 1 ? list(had.map(function (a) { return '"' + esc(a.title) + '"'; })) : '"' + esc(had[0].title) + '"') +
        '. An Assessment can\'t be a game: ' + OFF_WORDS + 'Label it Classwork again to bring all of that back.', had.length > 1 ? 'Make them Assessments' : 'Make it an Assessment', go);
    }
    function setLabels(ids, label) { gameFirst(ids, label, function () { relabel(ids, label); }); }
    function relabel(ids, label) {
      editMany(ids, { type: label === 'Test' ? '' : label }, (ids.length === 1 ? find(ids[0]).title + ' is' : plural(ids.length, 'assignment') + ' are') + ' labeled ' + labelSay(label) + '.');
    }

    /* ---------------- Delete, and putting one back (2026-12-21; apps-script/SelfCheckDelete.gs) ---------------- */
    var delIds = [];
    function dropTest(id) {
      S.list = (S.list || []).filter(function (x) { return x.id !== id; });
      delete S.D[id]; delete ui.sel[id]; delete pendEdit[id];
      if (AD && AD.id === id) AD = null;
      if (ui.post && ui.post.id === id) ui.post = null;
    }
    function deleteDlg(ids) {
      var as = ids.map(find).filter(Boolean), n = as.length, one = n === 1;
      if (!n) return;
      delIds = as.map(function (a) { return a.id; });
      // students with answers in it (counted like the Launchpad does)
      var kids = function (a) { var bp = (a.summary || {}).byPeriod || {}; return Object.keys(bp).reduce(function (t, p) { return t + Math.max(Number(bp[p].started) || 0, Number(bp[p].turnedIn) || 0); }, 0); };
      var names = function (xs) { return xs.length > 3 ? plural(xs.length, 'assignment') : list(xs.map(function (a) { return '"' + esc(a.title) + '"'; })); };
      var began = as.filter(kids);
      var out = as.filter(function (a) { return (a.posted || []).some(function (p) { return p.state !== 'DRAFT'; }); });
      var h = '<h2>Delete ' + (one ? '"' + esc(as[0].title) + '"' : plural(n, 'assignment')) + '?</h2>';
      if (!one) h += '<ul class="pear-changes">' + as.map(function (a) { return '<li>' + esc(a.title) + '</li>'; }).join('') + '</ul>';
      if (began.length) h += '<div class="warn"><b>' + (one ? plural(kids(as[0]), 'student') + (kids(as[0]) === 1 ? ' has' : ' have') + ' answers in it.' : 'Students have answers in ' + names(began) + '.') + '</b> Their answers and scores go too.</div>';
      h += '<p class="lede big">Students can\'t open ' + (one ? 'it' : 'them') + ' any more. ' + (one ? 'Its Google Sheet goes' : 'Their Google Sheets go') + ' to your Google Drive trash. You can put ' + (one ? 'it' : 'them') + ' back for 30 days with <b>Recently deleted</b>, at the bottom of the Launchpad.</p>';
      if (out.length) h += '<label class="del-cr"><input type="checkbox" id="delCr"><span><b>Also delete ' + (one ? 'it' : names(out)) + ' from Google Classroom</b><small>Its grades in Classroom are deleted too, and that part can\'t be undone. Leave this unticked to keep the Classroom assignment and its grades.</small></span></label>';
      h += '<div class="dlg-foot"><button class="b" type="button" data-act="close" autofocus>Cancel</button><button class="b main red" type="button" data-act="delYes">Delete</button></div>';
      openLayer(h, 'small');
    }
    function deleteThem() {
      var ids = delIds.slice(), cr = !!(document.getElementById('delCr') || {}).checked, btn = layer.querySelector('[data-act="delYes"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Deleting...'; }
      var fail = function (x) { closeLayer(); toast('Not deleted: ' + problem(x), null, true); loadList(); };
      var p = editChain.then(function () { return askNow('checkDelete', { ids: ids, classroom: cr }); });
      editChain = p.then(function () {}, function () {});
      p.then(function (x) {
        if (!x || !x.ok) { fail(x); return; }
        closeLayer();
        var gone = x.deleted || [];
        gone.forEach(function (d) { dropTest(d.id); });
        keep();
        if (route.view === 'a' && !find(route.id)) go(''); else render();
        toast('Deleted ' + (gone.length === 1 ? '"' + gone[0].title.replace(/^'/, '') + '"' : plural(gone.length, 'assignment')) + '.' + (x.kept && x.kept.length ? ' Still in Google Classroom.' : ''), function () {
          toast('Putting ' + (gone.length === 1 ? 'it' : 'them') + ' back...');
          gone.reduce(function (c, d) { return c.then(function (bad) { return askNow('checkUndelete', { id: d.id }).then(function (y) { return y && y.ok ? bad : y || {}; }); }); }, Promise.resolve(null)).then(function (bad) {
            toast(bad ? 'Not put back: ' + problem(bad) : 'Put back.', null, !!bad); loadList();
          }, function () { toast('Not put back: ' + problem(null), null, true); loadList(); });
        });
        if (x.problems && x.problems.length) toast(x.problems.join(' '), null, true);
        if (x.left) toast(plural(x.left, 'assignment') + ' did not fit in one go. Press Delete again for the rest.', null, true);
        loadList();
      }, function () { fail(null); });
    }
    function deletedDlg() {
      var shell = function (body) { return '<h2>Recently deleted</h2><p class="lede">Google Drive keeps a deleted Sheet for 30 days. After that it is gone for good.</p>' + body + '<div class="dlg-foot"><button class="b" type="button" data-act="close">Close</button></div>'; };
      openLayer(shell('<p id="delWait">Looking...</p>'), 'small');
      askNow('checkDeleted', {}).then(function (x) {
        if (!document.getElementById('delWait')) return;   // closed, or another box is open
        if (!x || !x.ok) { openLayer(shell('<div class="warn">' + esc(problem(x)) + '</div>'), 'small'); return; }
        openLayer(shell(x.list.length ? '<div class="del-list">' + x.list.map(function (d) {
          var left = Math.max(1, Math.ceil((d.at + x.days * DAY - Date.now()) / DAY));
          return '<div class="del-row"><div><b>' + esc(d.title.replace(/^'/, '')) + '</b><small>' + (d.group ? esc(d.group) + ' · ' : '') + 'Deleted ' + esc(when(d.at)) + ' · ' + plural(left, 'day') + ' left</small></div><button class="b sm" type="button" data-act="delBack" data-id="' + esc(d.id) + '">Put back</button></div>';
        }).join('') + '</div>' : '<p>Nothing deleted in the last 30 days.</p>'), 'small');
      }, function () { if (document.getElementById('delWait')) openLayer(shell('<div class="warn">' + esc(problem(null)) + '</div>'), 'small'); });
    }
    function putBack(id, btn) {
      btn.disabled = true; btn.textContent = 'Putting back...';
      var bad = function (x) { btn.disabled = false; btn.textContent = 'Put back'; toast('Not put back: ' + problem(x), null, true); };
      askNow('checkUndelete', { id: id }).then(function (x) {
        if (!x || !x.ok) { bad(x); return; }
        btn.textContent = '✓ Back on the list'; toast('Put back.'); loadList();
      }, function () { bad(null); });
    }
    function askName(title, text, value, yes, go) {
      openLayer('<h2>' + esc(title) + '</h2><p class="lede big">' + text + '</p><input id="asgName" class="field big" type="text" value="' + esc(value || '') + '" autofocus><div class="dlg-foot"><button class="b" type="button" data-act="close">Cancel</button><button class="b main" type="button" data-act="nameYes">' + esc(yes) + '</button></div>', 'small');
      var inp = document.getElementById('asgName'); if (inp) { inp.focus(); inp.select(); }
      pendingName = go;
    }
    var pendingName = null;
    function qtypeDlg() {
      var h = '<h2>What kind of question?</h2><p class="lede">You can change it after.</p><div class="picks">';
      qtypesFor(kindOf(A())).forEach(function (t) { h += '<button type="button" class="pick" data-act="addqType" data-v="' + esc(t[0]) + '"><span class="i">' + t[2] + '</span><b>' + esc(t[3]) + '</b>' + esc(t[4]) + '</button>'; });
      openLayer(h + '</div><div class="dlg-foot"><button class="b" type="button" data-act="close">Cancel</button></div>');
    }

    /* ================= what a click does ================= */
    function A() { return route.view === 'a' ? find(route.id) : null; }
    function act(name, el, e) {
      var a = A(), id = a && a.id, Q = id && D(id).q, r = a && Q ? curRow(a) : null, v = el.dataset.v;
      switch (name) {
        case 'veil': if (e.target === el) closeLayer(); return;
        case 'close': closeLayer(); return;
        case 'yes': var g = pendingYes; closeLayer(); if (g) g(); return;
        case 'nameYes':
          var nmv = ((document.getElementById('asgName') || {}).value || '').trim().slice(0, 80), gn = pendingName;
          if (!nmv) { var ni = document.getElementById('asgName'); if (ni) ni.focus(); return; }
          closeLayer(); if (gn) gn(nmv); return;
        // the list: sort, Arrange
        case 'sortby':
          if (!v) ui.sort = null;
          else if (!ui.sort || ui.sort.key !== v) ui.sort = { key: v, dir: v === 'turned' ? -1 : 1 };
          else if (ui.sort.dir === (v === 'turned' ? -1 : 1)) ui.sort.dir = -ui.sort.dir;
          else ui.sort = null;
          render(); return;
        case 'arrange': ui.arrange = !ui.arrange; if (!ui.arrange) ui.newUnits = []; render(); return;
        case 'newUnit':
          askName('New unit heading', 'Type its name, like <b>Forces and motion</b>. Then move assignments into it with their Unit box.', '', 'Make the heading', function (name) {
            ui.newUnits = (ui.newUnits || []).concat([name]); render(); toast('Made the heading "' + name + '". Pick it in an assignment\'s Unit box to move that assignment there.');
          });
          return;
        case 'renameUnit':
          var oldU = el.dataset.u;
          askName('Rename the unit', 'Every assignment in "' + esc(oldU) + '" moves to the new name.', oldU, 'Rename it', function (name) {
            if (name === oldU) return;
            ui.newUnits = (ui.newUnits || []).map(function (u) { return u === oldU ? name : u; });
            var ids0 = S.list.filter(function (a) { return (a.group || '') === oldU; }).map(function (a) { return a.id; });
            if (ids0.length) editMany(ids0, { group: name }, 'Renamed to "' + name + '".'); else render();
          });
          return;
        case 'mvA':
          var ma = find(el.dataset.id); if (!ma) return;
          var mates = S.list.filter(function (x) { return (x.group || '') === (ma.group || ''); }), mi = mates.indexOf(ma), other = mates[mi + Number(v)];
          if (!other) return;
          var ia = S.list.indexOf(ma), ib = S.list.indexOf(other);
          S.list[ia] = other; S.list[ib] = ma;
          render(); saveOrder();
          var again = main.querySelector('[data-act="mvA"][data-id="' + CSS.escape(ma.id) + '"][data-v="' + v + '"]'); if (again && !again.disabled) again.focus();
          return;
        case 'mvU':
          var names = unitNames().filter(function (u) { return S.list.some(function (a) { return (a.group || '') === u; }); }), at = names.indexOf(el.dataset.u), to = at + Number(v);
          if (at === -1 || to < 0 || to >= names.length) return;
          var t = names[at]; names[at] = names[to]; names[to] = t;
          var by = []; names.forEach(function (u) { by = by.concat(S.list.filter(function (a) { return (a.group || '') === u; })); });
          S.list = by.concat(S.list.filter(function (a) { return by.indexOf(a) === -1; }));
          render(); saveOrder();
          var againU = main.querySelector('[data-act="mvU"][data-u="' + CSS.escape(el.dataset.u) + '"][data-v="' + v + '"]'); if (againU && !againU.disabled) againU.focus();
          return;
        case 'toList': go(''); return;
        case 'open': goA(el.dataset.id); return;
        case 'reload': loadList(); return;
        case 'reloadQ': loadQuestions(id); return;
        case 'reloadS': loadSettings(id); return;
        case 'reloadK': D(id).kid = null; loadStudents(id); return;
        case 'kindf': ui.kind = v; render(); return;
        case 'clearf': ui.kind = 'all'; ui.per = 'all'; ui.status = 'all'; ui.search = ''; render(); return;
        case 'sel': if (e) e.stopPropagation(); if (ui.sel[el.dataset.id]) delete ui.sel[el.dataset.id]; else ui.sel[el.dataset.id] = 1; render(); return;
        case 'selAll':
          var vis = Array.prototype.map.call(main.querySelectorAll('input[data-act="sel"]'), function (x) { return x.dataset.id; });
          var allOn = vis.length && vis.every(function (k) { return ui.sel[k]; });
          vis.forEach(function (k) { if (allOn) delete ui.sel[k]; else ui.sel[k] = 1; });
          render(); return;
        case 'selNone': ui.sel = {}; render(); return;
        case 'metric': ui.metric = v === 'avg' ? 'avg' : 'done'; try { localStorage.setItem(METRIC, ui.metric); } catch (e2) { /* this visit only */ } render(); return;
        case 'fold': ui.fold[el.dataset.u || '~none'] = !ui.fold[el.dataset.u || '~none']; try { localStorage.setItem(FOLD, JSON.stringify(ui.fold)); } catch (e2) { /* this visit only */ } render(); return;
        case 'bulkOpen':
          var bo = Object.keys(ui.sel), on = v === '1';
          editMany(bo, { open: on }, (on ? 'Opened ' : 'Closed ') + plural(bo.length, 'assignment') + '.'); return;
        case 'bulkDue':
          var bd = GR.bulkDue();
          if (!bd) { var bdi = document.getElementById('bulkDay'); if (bdi) bdi.focus(); toast('Pick a day first.'); return; }
          editMany(Object.keys(ui.sel), { due: bd.due }, plural(Object.keys(ui.sel).length, 'assignment') + ' due ' + bd.words + '.'); return;
        case 'bulkUnit':
          var bu = (document.getElementById('bulkUnit') || {}).value || '', bids = Object.keys(ui.sel);
          bids.forEach(function (k) { var x = find(k); if (x) toUnitEnd(x, bu); });
          editMany(bids, { group: bu }, 'Moved ' + plural(bids.length, 'assignment') + ' to ' + (bu || 'No unit') + '.');
          setTimeout(saveOrder, 1500); return;
        case 'label': if (e) e.stopPropagation(); ui.menu = false; labelDlg(el.dataset.id); return;
        case 'lbPick': lb.label = v; labelDlg(); return;
        case 'lbUnit': lb.unit = v; lb.fresh = ''; labelDlg(); return;
        case 'lbSave': labelSave(); return;
        case 'setLabel': if (a && labelOf(a) !== v) setLabels([id], v); return;
        case 'bulkLabel': setLabels(Object.keys(ui.sel), v); return;
        case 'del': ui.menu = false; render(); deleteDlg([el.dataset.id]); return;
        case 'bulkDelete': deleteDlg(Object.keys(ui.sel)); return;
        case 'delYes': deleteThem(); return;
        case 'delList': deletedDlg(); return;
        case 'delBack': putBack(el.dataset.id, el); return;
        case 'new': nw = null; newDlg(); return;
        case 'pearHelp': pearHelpDlg(); return;
        case 'scImport': scImportOpen(); return;
        case 'csvImport': csvOpen(''); return;
        case 'csvHere': csvOpen(A().id); return;
        case 'nwKind': nw.kind = v; newDlg(); return;
        case 'nwNext': nw.step = 2; newDlg(); return;
        case 'nwBack': nw.step = 1; newDlg(); return;
        case 'nwLabel': nw.label = v; newDlg(); return;
        case 'nwCls': var ci = nw.classes.indexOf(v); if (ci === -1) nw.classes.push(v); else nw.classes.splice(ci, 1); newDlg(); return;
        case 'nwMake':
          if (!nw.title.trim()) { nw.err = 'Type a name for it first.'; newDlg(); var t0 = document.getElementById('nwTitle'); if (t0) t0.focus(); return; }
          nw.busy = true; nw.err = ''; newDlg();
          var nwAsk = { title: nw.title.trim(), kind: nw.kind, type: nw.label === 'Test' ? '' : nw.label === GAME || nw.label === VIDEO || nw.label === LESSON || nw.label === ESCAPE ? 'Classwork' : nw.label, group: nw.unit.trim(), periods: nw.classes.length ? nw.classes.join(', ') : 'Test' };
          if (nw.label === GAME) nwAsk.game = true;
          if (nw.label === VIDEO) nwAsk.watch = true;
          if (nw.label === LESSON) nwAsk.lesson = true;
          if (nw.label === ESCAPE) nwAsk.escape = true;
          askNow('checkMake', nwAsk).then(function (x) {
            if (!x || !x.ok) { if (nw) { nw.busy = false; nw.err = problem(x); newDlg(); } return; }
            closeLayer(); toast('Made "' + x.title + '".');
            loadList().then(function () { if (x.id) goA(x.id, 'questions'); });
          }, function () { if (nw) { nw.busy = false; nw.err = problem(null); newDlg(); } });
          return;
        case 'toggleOpen': var ta = find(el.dataset.id); if (ta) editA(ta.id, { open: !ta.open }, (ta.open ? 'Closed ' : 'Opened ') + ta.title + '.'); ui.menu = false; return;
        case 'copyLink':
          var link = a.link || location.origin + '/pass/test/?a=' + encodeURIComponent(a.id);
          (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('Link copied. Paste it anywhere with Ctrl+V.'); }, function () {
            openLayer('<h2>Copy this link</h2><p class="lede">Click the link, then press Ctrl+C.</p><input id="asgLinkCopy" class="field" type="text" readonly value="' + esc(link) + '" style="width:100%"><div class="dlg-foot"><button class="b main" type="button" data-act="close">Done</button></div>', 'small');
            var lc0 = document.getElementById('asgLinkCopy'); if (lc0) { lc0.focus(); lc0.select(); }
          });
          return;
        case 'toLaunchpad':
          // the Launchpad's Add form, filled in (physical-science-8 launchpad.html addFromLink)
          ui.menu = false; render();
          if (IN && IN.framed) { IN.made(a.id); toast('It is on the Launchpad now.'); return; }
          var lpLink = String(a.link || location.origin + '/pass/test/?a=' + encodeURIComponent(a.id)).replace(/'/g, '%27').replace(/"/g, '%22');
          var lp = window.open('/launchpad#' + new URLSearchParams({ add: lpLink, title: a.title || '', kind: wordOf(a) }).toString(), '_blank');
          if (lp) lp.opener = null;
          return;
        case 'menu': ui.menu = !ui.menu; render(); return;
        case 'share1':
          // One person, this assignment only.
          // checkShareLink in apps-script/class-pass/SelfCheck.gs; the person must be on the class list.
          ui.menu = false; render();
          openLayer('<h2>Link for one person</h2><p class="lede">The link opens <b>' + esc(a.title) + '</b> and nothing else: no other assignment and no other page. It saves their work as the student with this email, so they must be on your class list.</p>' +
            '<label>Their email<input type="email" id="sh1mail" class="field big" autofocus></label>' +
            '<label style="display:block;margin-top:8px">Works for <select id="sh1days"><option value="7">1 week</option><option value="30" selected>30 days</option><option value="90">90 days</option></select></label>' +
            '<p id="sh1out" class="okmsg" aria-live="polite"></p><div class="dlg-foot"><button class="b" type="button" data-act="close">Close</button> <button class="b main" type="button" id="sh1go">Make and copy the link</button></div>', 'small');
          document.getElementById('sh1go').addEventListener('click', function () {
            var out = document.getElementById('sh1out');
            out.className = 'okmsg'; out.textContent = 'Making the link...';
            askNow('checkShareLink', { id: a.id, email: document.getElementById('sh1mail').value, days: Number(document.getElementById('sh1days').value) }).then(function (x) {
              if (!x || !x.ok) { out.className = 'bad'; out.textContent = 'No link: ' + problem(x); return; }
              out.textContent = '';
              var inp = document.createElement('input'); inp.readOnly = true; inp.value = x.link; inp.style.width = '100%';
              out.appendChild(inp); inp.select();
              (navigator.clipboard ? navigator.clipboard.writeText(x.link) : Promise.reject()).then(function () { out.appendChild(document.createTextNode(' ✓ Copied. Send it to them.')); }, function () { out.appendChild(document.createTextNode(' Copy it with Ctrl+C.')); });
            }, function () { out.className = 'bad'; out.textContent = 'No link: ' + problem(null); });
          });
          return;
        case 'openSheet': ui.menu = false; render(); if (a && a.sheetUrl) window.open(a.sheetUrl, '_blank', 'noopener'); return;
        case 'dup':
          ui.menu = false; render(); toast('Making a copy... (a few seconds)');
          askNow('checkDuplicate', { id: id, title: a.title + ' (copy)', open: true }).then(function (x) {
            if (!x || !x.ok) { toast('Not copied: ' + problem(x), null, true); return; }
            toast('Made "' + x.title + '". It is only for the test class until you pick classes.');
            loadList().then(function () { if (x.id) goA(x.id, 'questions'); });
          }, function () { toast('Not copied: ' + problem(null), null, true); });
          return;
        case 'tab': ui.menu = false; goA(id, v); return;
        // questions
        case 'selq': qGo(id, el.dataset.q); return;
        case 'addq': qtypeDlg(); return;
        case 'gfopen': if (e && e.target.closest && e.target.closest('a, input, select, textarea, [contenteditable="true"]')) return; gfGo(id, el.dataset.q); return;
        case 'gfstu': ui.gfStudent = !ui.gfStudent; ui.gfPick = null; ui.gfMenu = null; render(); return;
        case 'gfkey': if (r) { ui.gfKey = r.id; ui.gfPick = null; ui.gfMenu = null; render(); } return;
        case 'gfkeyoff': ui.gfKey = null; render(); return;
        case 'gffb': if (r) { ui.gfKey = r.id; ui.gfFb = r.id; ui.gfMenu = null; render(); var fb1 = main.querySelector('[data-fk="qexpl"]'); if (fb1) fb1.focus(); } return;
        case 'gfpick': if (e) e.stopPropagation(); ui.gfPick = ui.gfPick === (r && r.id) ? null : r && r.id; ui.gfMenu = null; render(); return;
        case 'gfaddq': if (e) e.stopPropagation(); ui.gfPick = ui.gfPick === '+' ? null : '+'; ui.gfMenu = null; render(); return;
        case 'gfmenu': if (e) e.stopPropagation(); ui.gfMenu = ui.gfMenu === (r && r.id) ? null : r && r.id; ui.gfPick = null; render(); return;
        case 'gfnew': ui.gfPick = null; addQ(id, v); return;
        case 'gftitle': ui.gfPick = null; addQ(id, 'note'); return;
        case 'gflboxdel': if (Q && r) gfBoxDel(id, Q, r, Number(v)); return;
        case 'gfimport': ui.gfPick = null; render(); gfImportDlg(); return;
        case 'gfcopy': if (r) gfCopy(id, r); return;
        case 'gfkind': ui.gfPick = null; if (r) gfSetKind(id, Q, r, v); return;
        case 'gfplace': if (r) { setQ(id, r, 'Picture place', v === 'left' ? '' : v, 300); render(); } return;
        case 'gfauto': if (r) { setQ(id, r, 'Grade by hand', el.checked ? '' : 'x', 300); if (!cell(Q, r, 'Points').trim()) setQ(id, r, 'Points', '1', 300); render(); } return;
        case 'secadd': secAdd(id); return;
        case 'pvreload': pvBump(); return;
        case 'secren': ui.secEdit = Number(el.dataset.i); render(); focusSec(); return;
        case 'secsave': var sn = document.getElementById('asgSecName'); secSave(id, Number(el.dataset.i), sn ? sn.value : ''); return;
        case 'secdel': secDel(id, Number(el.dataset.i)); return;
        case 'addqType': closeLayer(); addQ(id, v); return;
        case 'qmove': if (r) moveQAt(id, r, v); return;
        case 'rt':
          var rbox = main.querySelector('[data-rich]');
          if (rbox) { if (document.activeElement !== rbox) rbox.focus(); document.execCommand(v, false, null); richSave(rbox); }
          return;
        case 'rtpop': ui.rtPop = ui.rtPop === v ? '' : v; rtKeep(); render(); rtBack(); if (ui.rtPop === 'link') { var lu = document.getElementById('asgLinkUrl'); if (lu) lu.focus(); } return;
        case 'rtcolor': case 'rtsize':
          ui.rtPop = ''; rtBack();
          var rb2 = main.querySelector('[data-rich]');
          if (rb2) { document.execCommand('styleWithCSS', false, false); document.execCommand(name === 'rtcolor' ? 'foreColor' : 'fontSize', false, v); richSave(rb2); }
          render(); return;
        case 'rtpic': rtKeep(); pickInlinePicture(id); return;
        case 'rthl': case 'rtsym': case 'rttable': case 'rtlinkgo': case 'rtunlink':
          var lurl = name === 'rtlinkgo' ? String((document.getElementById('asgLinkUrl') || {}).value || '').trim() : '';
          ui.rtPop = ''; rtBack();
          var rb3 = main.querySelector('[data-rich]');
          if (!rb3) { render(); return; }
          if (name === 'rthl') { document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, v === 'none' ? 'transparent' : v); document.execCommand('styleWithCSS', false, false); }
          else if (name === 'rtsym') document.execCommand('insertText', false, v);
          else if (name === 'rttable') {
            var tn = v.split(','), trs = '';
            for (var ti = 0; ti < Number(tn[0]); ti++) { trs += '<tr>'; for (var tj = 0; tj < Number(tn[1]); tj++) trs += '<td><br></td>'; trs += '</tr>'; }
            document.execCommand('insertHTML', false, '<table class="sck-table"><tbody>' + trs + '</tbody></table><div><br></div>');
          } else if (name === 'rtunlink') document.execCommand('unlink', false, null);
          else if (lurl) {
            if (!/^https?:\/\//i.test(lurl)) lurl = 'https://' + lurl.replace(/^\/+/, '');
            lurl = lurl.replace(/^http:/i, 'https:');
            if (!/^https:\/\/[^\s"'<>\\]+\.[^\s"'<>\\]+$/.test(lurl)) { toast('That doesn\'t look like a web address.', null, true); render(); return; }
            var sl3 = window.getSelection();
            if (sl3 && sl3.rangeCount && !sl3.isCollapsed) document.execCommand('createLink', false, lurl);
            else document.execCommand('insertHTML', false, '<a href="' + esc(lurl) + '">' + esc(lurl) + '</a>&nbsp;');
          }
          richSave(rb3); render(); return;
        case 'pvopen': ui.pvOpen = r && r.id; render(); return;
        case 'pvclose': ui.pvOpen = null; render(); return;
        case 'pvveil': if (e.target === el) { ui.pvOpen = null; render(); } return;
        case 'picpick': if (r) pickPicture(id, r, v); return;
        case 'picwords': if (r) { var pw0 = cell(Q, r, v); setQ(id, r, v, choiceParts(pw0).t, 0); render(); toast('Picture removed from ' + v.toLowerCase() + '.', function () { setQ(id, r, v, pw0, 0); render(); }); } return;
        case 'picdel':
          if (!r) return;
          var pb = cell(D(id).q, r, 'Picture (Drive or https link)'), pc = cell(D(id).q, r, 'Picture caption');
          setQ(id, r, 'Picture (Drive or https link)', '', 0); if (pc) setQ(id, r, 'Picture caption', '', 0);
          render();
          toast('Picture removed. It stays in your Drive.', function () { setQ(id, r, 'Picture (Drive or https link)', pb, 0); if (pc) setQ(id, r, 'Picture caption', pc, 0); render(); });
          return;
        case 'qdel': if (r) confirmDlg('Delete this question?', 'Q' + qNum(Q, r) + ': "' + esc(plainQ(cell(Q, r, 'Question')).slice(0, 120)) + '"<br>Students\' answers to it stay in the Sheet\'s Results.', 'Delete it', function () {
          // gone from the list at once; the Sheet catches up
          var Qd = D(id).q, di = Qd.rows.indexOf(r); if (di !== -1) Qd.rows.splice(di, 1);
          var nx = Qd.rows[di] || Qd.rows[di - 1]; qGo(id, nx ? nx.id : 'dir');
          moveQ(id, r, 'delete');
        }); return;
        case 'qlen':
          var L = { short: ['', 'x'], sentence: ['', ''], two: ['2', ''], three: ['3', ''] }[v];
          setQ(id, r, 'Minimum sentences', L[0], 300); setQ(id, r, 'allow short answer', L[1], 300); render(); return;
        case 'kwdel':
          var hn = el.dataset.h, list0 = chips(cell(Q, r, hn)); list0.splice(Number(el.dataset.j), 1);
          setQ(id, r, hn, list0.join(', '), 300); render(); return;
        case 'ideaadd': r.addIdeas = r.addIdeas || {}; r.addIdeas[el.dataset.w] = (r.addIdeas[el.dataset.w] || 0) + 1; render(); var nx = main.querySelectorAll(el.dataset.w === 'Idea' ? '.idea:not(.mis) input.nm' : '.idea.mis input[data-kw]'); if (nx.length) nx[nx.length - 1].focus(); return;
        case 'ideadel':
          var w0 = el.dataset.w, i0 = Number(el.dataset.i), n0 = ideaCount(Q, r, w0, 0), idNames = [];
          for (var q0 = 1; q0 <= n0; q0++) idNames.push(w0 + ' ' + q0 + ' hint', w0 + ' ' + q0 + ' key words');
          var undoId = keepCells(id, r, idNames);
          for (var j0 = i0; j0 <= n0; j0++) {
            setQ(id, r, w0 + ' ' + j0 + ' hint', j0 < n0 ? cell(Q, r, w0 + ' ' + (j0 + 1) + ' hint') : '', 300);
            setQ(id, r, w0 + ' ' + j0 + ' key words', j0 < n0 ? cell(Q, r, w0 + ' ' + (j0 + 1) + ' key words') : '', 300);
          }
          if (r.addIdeas && r.addIdeas[w0]) r.addIdeas[w0]--;
          render(); toast(w0 === 'Idea' ? 'Removed the point.' : 'Removed the wrong idea.', undoId); return;
        case 'right':
          var rs = rightSet(Q, r), ri = Number(v), multi = isSelect(Q, r);
          if (multi) { var at = rs.indexOf(ri); if (at === -1) rs.push(ri); else if (rs.length > 1) rs.splice(at, 1); rs.sort(function (x, y) { return x - y; }); }
          else rs = [ri];
          setQ(id, r, 'Right choice', rs.map(function (x) { return x + 1; }).join(', '), 300); render(); return;
        case 'multi':
          r.multi = el.checked;
          if (!el.checked) { var r1 = rightSet(Q, r); if (r1.length > 1) setQ(id, r, 'Right choice', String(r1[0] + 1), 300); }
          render(); return;
        case 'choiceadd': r.addIdeas = r.addIdeas || {}; r.addIdeas.Choice = (r.addIdeas.Choice || 0) + 1; render(); var cs0 = main.querySelectorAll('.gf-opts.edit textarea[data-chw], .gf-opts.edit textarea[data-qset^="Choice "]'); if (cs0.length) cs0[cs0.length - 1].focus(); return;
        case 'choicedel':
          var di = Number(v), cn = choiceCount(Q, r), rset = rightSet(Q, r), chNames = ['Right choice'];
          for (var c0 = 1; c0 <= cn; c0++) chNames.push('Choice ' + c0, 'Choice ' + c0 + ' feedback');
          var undoCh = keepCells(id, r, chNames), gone = cell(Q, r, 'Choice ' + (di + 1));
          for (var k = di + 1; k <= cn; k++) {
            setQ(id, r, 'Choice ' + k, k < cn ? cell(Q, r, 'Choice ' + (k + 1)) : '', 300);
            setQ(id, r, 'Choice ' + k + ' feedback', k < cn ? cell(Q, r, 'Choice ' + (k + 1) + ' feedback') : '', 300);
          }
          rset = rset.filter(function (x) { return x !== di; }).map(function (x) { return x > di ? x - 1 : x; });
          setQ(id, r, 'Right choice', rset.map(function (x) { return x + 1; }).join(', '), 300);
          if (r.addIdeas && r.addIdeas.Choice) r.addIdeas.Choice--;
          render(); toast('Removed the choice "' + gone.slice(0, 40) + '".', undoCh); return;
        case 'dropdel':
          var dm = dropModel(Q, r), dx = Number(v), dn = choiceCount(Q, r), dNames = ['Right choice'];
          for (var c3 = 1; c3 <= dn; c3++) dNames.push('Choice ' + c3);
          var undoD = keepCells(id, r, dNames);
          for (var k3 = dx + 1; k3 <= dn; k3++) setQ(id, r, 'Choice ' + k3, k3 < dn ? cell(Q, r, 'Choice ' + (k3 + 1)) : '', 300);
          if (r.addIdeas && r.addIdeas.Choice) r.addIdeas.Choice--;
          dropSave(id, r, dm.right.map(function (x) { return x === dx ? -1 : x > dx ? x - 1 : x; }));
          render(); toast('Removed the word.', undoD); return;
        case 'dropblank':
          var dq = cell(Q, r, 'Question').replace(/\s+$/, ''), dm2 = dropModel(Q, r);
          setQ(id, r, 'Question', dq + (dq ? ' ' : '') + '___', 300);
          dm2.right.push(-1); dropSave(id, r, dm2.right); render(); return;
        case 'gright':
          var gg = gridModel(Q, r), gr = Number(el.dataset.r), gc = Number(el.dataset.c);
          gg.right[gr] = gc; gridSave(id, Q, r); render(); return;
        case 'growadd':
          var ga = gridModel(Q, r); ga.rows.push(''); ga.right.push(-1); render();
          var grs = main.querySelectorAll('textarea[data-grow]'); if (grs.length) grs[grs.length - 1].focus(); return;
        case 'growdel':
          var gd = gridModel(Q, r), gdi = Number(v), undoG = keepCells(id, r, ['Grid rows', 'Right choice']);
          gd.rows.splice(gdi, 1); gd.right.splice(gdi, 1); gridSave(id, Q, r); render(); toast('Removed the row.', undoG); return;
        case 'gcoldel':
          var gm = gridModel(Q, r), ci = Number(v), cn2 = choiceCount(Q, r), cNames = ['Grid rows', 'Right choice'];
          for (var c1 = 1; c1 <= cn2; c1++) cNames.push('Choice ' + c1);
          var undoC = keepCells(id, r, cNames);
          for (var k1 = ci + 1; k1 <= cn2; k1++) setQ(id, r, 'Choice ' + k1, k1 < cn2 ? cell(Q, r, 'Choice ' + (k1 + 1)) : '', 300);
          gm.right = gm.right.map(function (x) { return x === ci ? -1 : x > ci ? x - 1 : x; });
          if (r.addIdeas && r.addIdeas.Choice) r.addIdeas.Choice--;
          gridSave(id, Q, r); render(); toast('Removed the column.', undoC); return;
        case 'fbopen': r.fbOpen = r.fbOpen || {}; r.fbOpen[v] = true; render(); var fb = main.querySelector('[data-fk="cf' + v + '"]'); if (fb) fb.focus(); return;
        case 'tfright': setQ(id, r, 'Right choice', v, 300); render(); return;
        case 'pick': ui.picked[r.id] = Number(v); render(); return;
        case 'keep':
          var tt = (document.getElementById('asgTry') || {}).value || '';
          if (!tt.trim()) return;
          setQ(id, r, v === 'green' ? 'Example answer' : 'Example wrong answer', tt.trim(), 300);
          toast(v === 'green' ? 'Kept as an answer that should be green.' : 'Kept as an answer that should not be green.'); render(); return;
        case 'learn': ui.learn[v] = !ui.learn[v]; render(); return;
        // settings
        case 'more': ui.more[v] = !ui.more[v]; render(); return;
        case 'cardto': { var cd = main.querySelector('.card[data-card="' + v + '"]'); if (cd) cd.scrollIntoView({ block: 'start', behavior: 'instant' }); return; }
        case 'vidpick': VIDEO_PICK.open({ ask: askNow, now: sv(id, 'tsVideo'), pick: function (link, title) { setS(id, { tsVideo: link }, 'Video: ' + title); render(); } }); return;
        case 'sidepick': SIDE_PICK.press(v); return;   // Article and simulations beside the questions
        case 'tog': var row = srow(id, el.dataset.k); if (!row) return; var on = !row.value;
          var gs = a && a.summary || {};   // a game with work in it: he says yes first, since only the last try would be graded
          if (el.dataset.k === 'tsGame' && !on && (gs.started || gs.turnedIn)) { confirmDlg('Stop playing it as a game?', 'Students have played it. As ordinary Classwork, ' + OFF_WORDS + 'Turn the game back on to bring all of that back.', 'Turn the game off', function () { setS(id, { tsGame: false }); render(); }); return; }
          if ((el.dataset.k === 'tsWatch' && !on || el.dataset.k === 'tsGame' && on && watchOf(a)) && (gs.started || gs.turnedIn)) { confirmDlg(on ? 'Make this Video Check a game?' : 'Stop using it as a Video Check?', 'Students have worked on it. ' + (on ? 'As a game, ' : 'As ordinary Classwork, ') + WATCH_WORDS + 'Turn the Video Check back on to bring all of that back.', on ? 'Make it a game' : 'Turn it off', function () { setS(id, set1(el.dataset.k, on)); render(); }); return; }
          if (el.dataset.k === 'vdPart2' && (gs.started || gs.turnedIn)) { confirmDlg(on ? 'Move questions to a second page now?' : 'Put every question back in the video?', on ? 'Students have worked on it. The questions with no Pause at time move to a page after the video, so students answer those again there. Their grades count both parts.' : 'Students have worked on it. What they answered after the video is kept but doesn\'t count until you turn this back on.', on ? 'Turn it on' : 'Turn it off', function () { setS(id, { vdPart2: on }); render(); }); return; }
          if (el.dataset.k === 'tsWatch' && on && gameOf(a) && (gs.started || gs.turnedIn)) { confirmDlg('Make this game a Video Check?', 'Students have played it. As a Video Check, ' + OFF_WORDS + 'Turn the game back on to bring all of that back.', 'Make it a Video Check', function () { setS(id, { tsWatch: true }); render(); }); return; }
          if (lessonOf(a) && (el.dataset.k === 'tsLesson' && !on || /^ts(Game|Watch)$/.test(el.dataset.k) && on) && (gs.started || gs.turnedIn)) { confirmDlg('Stop using it as a Live Lesson?', 'Students have worked on it. If you do, ' + LESSON_WORDS + 'Turn Teach slides live back on to bring all of that back.', 'Turn it off', function () { setS(id, set1(el.dataset.k, on)); render(); }); return; }
          if (el.dataset.k === 'tsEscape' && on && (gameOf(a) || watchOf(a) || lessonOf(a)) && (gs.started || gs.turnedIn)) { confirmDlg('Make this ' + wordOf(a) + ' an Escape Room?', 'Students have worked on it. As an Escape Room, ' + (gameOf(a) ? OFF_WORDS : watchOf(a) ? WATCH_WORDS : LESSON_WORDS) + 'Turn the ' + wordOf(a) + ' back on to bring all of that back.', 'Make it an Escape Room', function () { setS(id, { tsEscape: true }); render(); }); return; }
          setS(id, set1(el.dataset.k, on)); render(); return;
        case 'setv':
          var sr = srow(id, el.dataset.k); if (!sr) return;
          if (el.dataset.k === 'autoClose' && v === 'On a date' && !sv(id, 'closeOn')) { var ca = A(), cd = new Date(ca && ca.due ? ca.due : Date.now() + 86400000); setS(id, { autoClose: v, closeOn: isoDay(cd.getTime()) + 'T' + (ca && ca.due ? hhmm(ca.due) : '23:59') }); render(); return; }
          setS(id, set1(el.dataset.k, el.dataset.bool ? v === 'true' : v)); render(); return;
        case 'preset':
          var gname = el.dataset.g, vals = gname === 'grading' ? GRADING[v] : gname === 'copying' ? COPYING[v] : gname === 'late' ? { latePenalty: Number(v) } : null;
          // Picking a test type sets its usual score choices; they can still be changed below.
          if (gname === 'tsType') {
            var ud = S.usual && S.usual[usualKey(v)];
            if (labelOf(a) === 'Classwork') vals = GR.typeVals(v);
            else if (ud && Object.keys(ud).length) { vals = {}; Object.keys(ud).forEach(function (kk) { var rw = srow(id, kk); if (rw) vals[kk] = rw.type === 'percent' ? pct(ud[kk]) + '%' : ud[kk]; }); vals.tsType = v; }
            else vals = { tsType: v, tsWhen: v === 'Test' ? 'When released' : 'Immediately', tsWhat: 'Correct and missed questions', tsFbRight: true, tsFbWrong: true };
          }
          if (gname === 'tsLeave') vals = { tsLeave: v };
          if (vals) { var only = {}; Object.keys(vals).forEach(function (kk) { if (has(id, kk)) only[kk] = vals[kk]; }); setS(id, only); render(); }
          return;
        case 'tool':
          var cur = String(sv(id, 'tsTools') || '').split(/\s*[,;\n]\s*/).filter(String), lower = cur.map(lc), ti = lower.indexOf(lc(v));
          if (ti === -1) cur.push(v); else cur.splice(ti, 1);
          cur = TS_TOOLS.map(function (t) { return t[0]; }).filter(function (t) { return cur.map(lc).indexOf(lc(t)) !== -1; });
          setS(id, { tsTools: cur.join(', ') }); render(); return;
        case 'setkind':
          if (v === kindOf(a)) return;
          confirmDlg('Make it ' + an(kname(v)) + '?', esc(KINDS[v].say) + '<br><br>Its questions stay. Some settings change to fit.', 'Make it ' + an(kname(v)), function () { setS(id, { kind: v }, 'Now ' + an(kname(v)) + '.'); a.kind = v; render(); });
          return;
        case 'saveUsual':
          var all0 = {}, st0 = D(id).settings;
          (st0.groups || []).forEach(function (gg) { gg.rows.forEach(function (rr) { if (rr.key !== 'kind' && rr.key !== 'intro' && rr.key !== 'tsReleased' && rr.key !== 'tsRetakesOpen' && !/^(vdLink|vdStart|vdEnd|articleDoc|simLink|sim2Link|esBanner|mysteryPicture|tsPassword|tsPicture|tsReference|tsVideo|tsVideoName|tsArticle|tsArticleName|tsSim|tsSimName|tsSim2|tsSim2Name)$/.test(rr.key)) all0[rr.key] = rr.type === 'percent' ? pct(rr.value) + '%' : rr.value; }); });
          var tsAs = kindOf(a) === 'Assessment' ? (v === 'Practice' || v === 'Classwork' ? v : 'Test') : '';
          if (tsAs && tsAs !== 'Classwork') all0.tsType = tsAs;
          if (tsAs) { ui.usualSay = { id: id, v: tsAs, state: 'saving' }; render(); }
          var said = function (ok, msg) { if (tsAs) { ui.usualSay = { id: id, v: tsAs, state: ok ? 'saved' : 'bad', msg: msg }; render(); } };
          askNow('checkUsualSet', { kind: tsAs ? usualKey(tsAs) : kindOf(a), values: all0 }).then(function (x) {
            if (x && x.ok) { S.usual = x.usual; said(true, '✓ Saved as your ' + labelSay(tsAs) + ' defaults'); toast(tsAs ? 'Saved as your ' + labelSay(tsAs) + ' defaults.' + (tsAs === 'Classwork' ? ' New Classwork starts with them.' : tsAs === 'Test' ? ' New assessments start with them.' : ' Picking Practice puts them in.') : 'Saved. Every new ' + kindOf(a) + ' starts with these settings.'); render(); } else { said(false, 'Not saved: ' + problem(x)); toast('Not saved: ' + problem(x), null, true); }
          }, function () { said(false, 'Not saved: ' + problem(null)); toast('Not saved: ' + problem(null), null, true); });
          return;
        case 'backUsual':
          var u0 = S.usual && S.usual[kindOf(a)];
          if (!u0) return;
          confirmDlg('Put your usual settings back?', 'This assignment\'s settings change to your usual ' + esc(kname(kindOf(a))) + ' settings.', 'Put them back', function () { var only = {}; Object.keys(u0).forEach(function (kk) { if (has(id, kk)) only[kk] = srow(id, kk).type === 'percent' ? pct(u0[kk]) + '%' : u0[kk]; }); setS(id, only, 'Your usual settings are back.'); render(); });
          return;
        // assign
        case 'cls':
          var ps = periodsOf(a).filter(function (p) { return p !== 'all'; });
          if (periodsOf(a).indexOf('all') !== -1) ps = realPeriods();
          var pi = ps.indexOf(v); if (pi === -1) ps.push(v); else ps.splice(pi, 1);
          editA(id, { periods: ps.join(', ') }, ps.length ? 'Classes: ' + list(ps.map(className)) + '.' : 'No classes picked. Nobody can see it.');
          if (adHold(id) && ui.post && ui.post.id === id && ui.post.mode !== 'none') GR.usual(a);
          return;
        case 'warnWords': ui.warnWords = id; render(); return;
        case 'postmode': if (!periodsOf(a).length) return; var pp = postPick(a); ui.post = { id: id, mode: v, at: pp.at }; ui.postSaid = null; if (v === 'none') GR.unusual(a); else GR.usual(a); render(); return;
        case 'adSave': adSave(id); return;
        case 'adCancel': adCancel(); render(); return;
        case 'adLeaveSave': closeLayer(); if (AD) adSave(AD.id); return;
        case 'adLeaveDrop': closeLayer(); adCancel(); render(); return;
        case 'grades': editA(id, { grades: v }, { draft: 'Grades go to Classroom as drafts.', 'return': 'Grades go back to students right away.', off: 'Grades don\'t go to Classroom.' }[v]); return;
        case 'topicSave': saveTopic(id, (document.getElementById('asgNewTopic') || {}).value || ''); return;
        case 'topicCancel': ui.newTopic = false; render(); return;
        case 'topicDelCancel': ui.delTopic = false; render(); return;
        case 'topicRenCancel': ui.renTopic = false; render(); return;
        case 'topicRen':
          var rf = ((document.getElementById('asgRenFrom') || {}).value || '').trim(), rt = ((document.getElementById('asgRenTo') || {}).value || '').trim();
          if (!rt) { var ri = document.getElementById('asgRenTo'); if (ri) ri.focus(); return; }
          if (!rf || rf === rt) { ui.renTopic = false; render(); return; }
          ui.renTopic = false; render(); saving(1);
          askNow('checkTopicRename', { id: id, from: rf, to: rt }).then(function (x) {
            saving(-1);
            if (!x || !x.ok || (x.errors || []).length) toast('Topic not renamed: ' + (x && x.errors && x.errors[0] || problem(x)), null, true);
            else toast('"' + rf + '" is now "' + rt + '" in Google Classroom.');
            if (x && x.info) D(id).cr = x.info;
            renderSoon();
          }, function () { saving(-1); toast('Topic not renamed: ' + problem(null), null, true); });
          return;
        case 'topicDel':
          var dn = ((document.getElementById('asgDelTopic') || {}).value || '').trim();
          if (!dn) return;
          confirmDlg('Delete the topic "' + dn + '"?', 'It is deleted in Google Classroom, in every class this assignment goes to. Assignments in it stay there, just with no topic. This can\'t be undone.', 'Delete the topic', function () {
            ui.delTopic = false; render(); saving(1);
            askNow('checkTopicDelete', { id: id, name: dn }).then(function (x) {
              saving(-1);
              if (!x || !x.ok || (x.errors || []).length) toast('Topic not deleted: ' + (x && x.errors && x.errors[0] || problem(x)), null, true);
              else toast('Topic "' + dn + '" deleted from Google Classroom.');
              if (x && x.info) D(id).cr = x.info;
              renderSoon();
            }, function () { saving(-1); toast('Topic not deleted: ' + problem(null), null, true); });
          });
          return;
        // results
        case 'kid':
          ui.kidOpen = ui.kidOpen === v ? null : v;
          if (ui.kidOpen) { D(id).kid = null; askNow('checkStudent', { id: id, code: v }).then(function (x) { D(id).kid = x && x.ok ? x : { code: v, ok: false, message: problem(x) }; D(id).kid.code = v; renderSoon(); }, function () { D(id).kid = { code: v, ok: false }; renderSoon(); }); }
          render(); return;
        case 'full':
          var code = ui.kidOpen;
          el.disabled = true;
          askNow('checkFullOne', { id: id, code: code, q: el.dataset.q, on: el.dataset.on === '1' }).then(function (x) {
            if (x && x.ok) { D(id).kid = x; D(id).kid.code = code; toast(el.dataset.on === '1' ? 'Full credit given. It goes to Classroom with the next grades.' : 'Full credit taken back.'); loadStudents(id); }
            else toast('Not saved: ' + problem(x), null, true);
            renderSoon();
          }, function () { toast('Not saved: ' + problem(null), null, true); renderSoon(); });
          return;
        case 'sync':
          ui.syncSaid = { id: id, text: 'Sending...' }; render();
          ask('checkSync', { id: id }).then(function (x) { ui.syncSaid = { id: id, bad: !(x && x.ok), text: x && x.ok ? (x.message || 'Sent.') : problem(x) }; render(); }, function () { ui.syncSaid = { id: id, bad: true, text: problem(null) }; render(); });
          return;
        case 'rtab': ui.rtab = el.dataset.v; render(); return;
        case 'tsflag': var fk0 = el.dataset.k, onf = !sv(id, fk0); setS(id, set1(fk0, onf), fk0 === 'tsReleased' ? (onf ? 'Students can see their scores now.' : 'Scores are hidden again.') : (onf ? 'Retakes are open.' : 'Retakes are closed.')); render(); return;
      }
    }
    function set1(k, v) { var o = {}; o[k] = v; return o; }
    function saveTopic(id, name) {
      name = String(name || '').trim();
      ui.newTopic = false;
      var cr = D(id).cr;
      if (adHold(id)) { var d0 = ad(id); if (!('topic' in d0)) d0.wasTopic = cr ? cr.topic || '' : ''; d0.topic = name; if (cr) cr.topic = name; render(); return Promise.resolve(); }
      if (cr) cr.topic = name;
      render();
      saving(1);
      return askNow('checkClassroomSet', { id: id, topic: name }).then(function (x) {
        saving(-1);
        if (!x || !x.ok || (x.errors || []).length) toast('Topic not saved: ' + (x && x.errors && x.errors[0] || problem(x)), null, true);
        else { toast(name ? 'Topic: ' + name + '.' : 'No topic.'); if (x.info) D(id).cr = x.info; }
        renderSoon();
      }, function () { saving(-1); toast('Topic not saved: ' + problem(null), null, true); });
    }

    /* ================= typing ================= */
    function richSave(box) {
      var a = A(), Q = a && D(a.id).q, r = Q && curRow(a);
      if (a && /^@/.test(box.dataset.rich)) { var sk = box.dataset.rich.slice(1), sval = richValue(box); if (sval !== String(sv(a.id, sk) == null ? '' : sv(a.id, sk))) setS(a.id, set1(sk, sval)); return; }
      if (!r) return;
      var v = richValue(box);
      if (v === cell(Q, r, box.dataset.rich)) return;
      setQ(a.id, r, box.dataset.rich, v);
      updateList(a, Q, r);
      // a dropdown question: a ___ typed or taken out redraws its menus once the teacher leaves the question box
      if (box.dataset.rich === 'Question' && qtypeOf(Q, r) === 'drop' && dropModel(Q, r).blanks !== main.querySelectorAll('select[data-dright]').length && !box.dataset.redraw) {
        box.dataset.redraw = '1'; box.addEventListener('blur', function () { render(); }, { once: true });
      }
    }
    var titleTimer = 0, numTimers = {};
    function onInput(e) {
      var t = e.target, a = A(), id = a && a.id;
      if (t.classList && t.classList.contains('auto')) fit(t);
      if (t.dataset.in === 'search') { ui.search = t.value; render(); return; }
      if (t.dataset.in === 'title' && a) {
        var v = t.value.replace(/\s*\n\s*/g, ' ');
        clearTimeout(titleTimer);
        titleTimer = setTimeout(function () { if (v.trim() && v.trim() !== a.title) editA(id, { title: v.trim() }, '', false); }, 900);
        return;
      }
      if (t.dataset && t.dataset.rich) { richSave(t); return; }
      if (t.dataset.in === 'try') { ui.tryText[(curRow(a) || {}).id] = t.value; paintTry(); tryCheck(); return; }
      if (t.dataset.nw && nw) { nw[t.dataset.nw] = t.value; return; }
      if (t.id === 'lbNew' && lb) { lb.fresh = t.value; Array.prototype.forEach.call(layer.querySelectorAll('[data-act="lbUnit"]'), function (x) { var on = !t.value.trim() && x.dataset.v === lb.unit; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); return; }
      if (t.dataset.credit && a) {
        var boxes = [].slice.call(document.querySelectorAll('[data-credit]')), vals = boxes.map(function (x) { return x.value.trim(); });
        if (vals.some(function (x) { return x === '' || !isFinite(Number(x)) || Number(x) < 0 || Number(x) > 100; })) return;
        setS(id, set1('trCredit', vals.map(function (x) { return Number(x) + '%'; }).join(', ')));
        return;
      }
      if (!a) return;
      var Q = D(id).q, r = Q && curRow(a);
      if (t.dataset.grow != null && r) { var gm0 = gridModel(Q, r); gm0.rows[Number(t.dataset.grow)] = t.value; gridSave(id, Q, r); return; }
      if (t.dataset.chw && r) { var chn = 'Choice ' + t.dataset.chw; setQ(id, r, chn, choiceJoin(t.value, choiceParts(cell(Q, r, chn)).pic)); return; }
      if (t.dataset.qset && r) { setQ(id, r, t.dataset.qset, t.value); if (t.dataset.qset === 'Points' || t.dataset.qset === 'Question') updateList(a, Q, r); return; }
      if (t.dataset.ideaName && r) { var i = t.dataset.ideaName; setQ(id, r, 'Idea ' + i + ' hint', joinHint(t.value, splitHint(cell(Q, r, 'Idea ' + i + ' hint')).hint)); return; }
      if (t.dataset.ideaHint && r) { var j = t.dataset.ideaHint; setQ(id, r, 'Idea ' + j + ' hint', joinHint(splitHint(cell(Q, r, 'Idea ' + j + ' hint')).name, t.value)); return; }
      if (t.dataset.sset) {
        var key = t.dataset.sset, row = srow(id, key), val = t.value;
        if (!row) return;
        if (row.type === 'number' || row.type === 'percent') {
          if (val.trim() === '' || !isFinite(Number(val))) return;
          if (t.dataset.mode === 'pct') val = val + '%';
          else if (t.dataset.mode === 'frac') val = Number(val) / 100;
          clearTimeout(numTimers[key]);
          numTimers[key] = setTimeout(function () { renderSoon(); }, 900);
        }
        setS(id, set1(key, val));
        return;
      }
      if (t.dataset.apoints) {
        var n = Number(t.value);
        clearTimeout(numTimers.points);
        if (n > 0 && n <= 1000 && n !== a.points) { if (adHold(id)) editA(id, { points: n }); else numTimers.points = setTimeout(function () { editA(id, { points: n }, 'Worth ' + plural(n, 'point') + '.'); }, 900); }
        return;
      }
    }
    // The question list on the left follows the words and points as they are typed
    function updateList(a, Q, r) {
      var b = main.querySelector('.qi.on .tx'); if (b) b.textContent = plainQ(cell(Q, r, 'Question')) || '(no question yet)';
    }
    function onChange(e) {
      var t = e.target, a = A(), id = a && a.id;
      if (t.dataset.dright != null && a) {
        var Qd = D(id).q, rd = curRow(a), md = dropModel(Qd, rd);
        md.right[Number(t.dataset.dright)] = Number(t.value); dropSave(id, rd, md.right); render(); return;
      }
      if (t.dataset.ch === 'qtype' && a) {
        var Q = D(id).q, r = curRow(a);
        r.kind = ''; setQ(id, r, 'Answer type', t.value === 'typed' ? '' : t.value, 200);
        // back to multiple choice: one right answer
        if (t.value === 'multiple choice') { var r2 = rightSet(Q, r); if (r2.length > 1) setQ(id, r, 'Right choice', String(r2[0] + 1), 200); }
        render(); return;
      }
      if (t.dataset.ch === 'topic' && a) { if (t.value === '-') { ui.delTopic = true; ui.renTopic = false; render(); return; } if (t.value === '~') { ui.renTopic = true; ui.delTopic = false; render(); var rn = document.getElementById('asgRenTo'); if (rn) rn.focus(); return; } ui.delTopic = false; ui.renTopic = false; if (t.value === '+') { ui.newTopic = true; render(); var nt = document.getElementById('asgNewTopic'); if (nt) nt.focus(); } else saveTopic(id, t.value); return; }
      if (t.dataset.ch === 'toUnit') {
        var ua = find(t.dataset.id); if (!ua) return;
        var nu = t.value;
        toUnitEnd(ua, nu);
        editA(ua.id, { group: nu }, 'Moved "' + ua.title + '" to ' + (nu || 'No unit') + '.', false).then(function () { saveOrder(); });
        ui.newUnits = (ui.newUnits || []).filter(function (u) { return u !== nu; });
        return;
      }
      if (t.dataset.ch === 'perf') { ui.per = t.value; render(); return; }
      if (t.dataset.ch === 'statusf') { ui.status = t.value; render(); return; }
      if (t.dataset.ch === 'kidPer') { ui.kidPer = t.value; render(); return; }
      if (t.dataset.ch === 'kidShow') { ui.kidShow = t.value; render(); return; }
      if (t.dataset.closeon && a) {
        var cday = main.querySelector('[data-closeon="day"]').value, ctime = main.querySelector('[data-closeon="time"]').value || '23:59';
        if (cday) setS(id, set1('closeOn', cday + 'T' + ctime), 'Closes by itself ' + when(dueOf(cday + 'T' + ctime)) + '.');
        return;
      }
      if (t.dataset.post && a) {
        var pd = main.querySelector('[data-post="day"]').value, pt = main.querySelector('[data-post="time"]').value || '07:00';
        if (!pd) return;
        ui.post = { id: id, mode: 'later', at: new Date(pd + 'T' + pt).getTime() };
        GR.usual(a); render(); return;
      }
    }
    function onKey(e) {
      var t = e.target;
      if (t.id === 'asgSecName' && (e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        if (e.key === 'Enter') secSave(A().id, Number(t.dataset.i), t.value);
        else { ui.secEdit = null; render(); }
        return;
      }
      if (t.dataset && t.dataset.kw && (e.key === 'Enter' || e.key === ',')) {
        e.preventDefault();
        var a = A(), Q = D(a.id).q, r = curRow(a), words = chips(t.value);
        if (!words.length) return;
        var have = chips(cell(Q, r, t.dataset.kw));
        words.forEach(function (w) { if (have.map(lc).indexOf(lc(w)) === -1) have.push(w); });
        setQ(a.id, r, t.dataset.kw, have.join(', '), 300);
        render();
        return;
      }
      if (t.dataset && t.dataset.kw && e.key === 'Backspace' && !t.value) {
        var a2 = A(), Q2 = D(a2.id).q, r2 = curRow(a2), have2 = chips(cell(Q2, r2, t.dataset.kw));
        if (have2.length) { have2.pop(); setQ(a2.id, r2, t.dataset.kw, have2.join(', '), 300); render(); }
        return;
      }
      if (t.id === 'asgName' && e.key === 'Enter') { e.preventDefault(); act('nameYes', t, e); return; }
      if (t.id === 'asgLinkUrl' && e.key === 'Enter') { e.preventDefault(); act('rtlinkgo', t, e); return; }
      if (t.id === 'asgLinkUrl' && e.key === 'Escape') { e.preventDefault(); ui.rtPop = ''; render(); rtBack(); return; }
      if (t.id === 'asgRenTo' && e.key === 'Enter') { e.preventDefault(); act('topicRen', t, e); return; }
      if (t.id === 'asgNewTopic' && e.key === 'Enter') { e.preventDefault(); saveTopic(A().id, t.value); return; }
      if (t.dataset && t.dataset.in === 'title' && e.key === 'Enter') { e.preventDefault(); t.blur(); return; }
      if (t.classList && t.classList.contains('row') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goA(t.dataset.id); return; }
      if (t.dataset && t.dataset.act === 'gfopen' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gfGo(A().id, t.dataset.q); return; }
      if (e.key === 'Escape' && (ui.gfPick || ui.gfMenu)) { ui.gfPick = null; ui.gfMenu = null; render(); return; }
      if (e.key === 'Escape') { if (layer.firstChild) closeLayer(); else if (ui.menu) { ui.menu = false; render(); } }
    }
    // A word typed in a key word box and left there (not Enter) still counts
    function onBlur(e) {
      var t = e.target;
      if (t.dataset && t.dataset.kw && t.value.trim()) {
        var a = A(); if (!a) return;
        var Q = D(a.id).q, r = curRow(a), have = chips(cell(Q, r, t.dataset.kw));
        chips(t.value).forEach(function (w) { if (have.map(lc).indexOf(lc(w)) === -1) have.push(w); });
        t.value = '';
        setQ(a.id, r, t.dataset.kw, have.join(', '), 300);
        renderSoon();
      }
    }
    [main, layer].forEach(function (box) {
      box.addEventListener('click', function (e) {
        var el = e.target.closest('[data-act]');
        // a click anywhere else closes the kind picker and the ⋮ menu
        if ((ui.gfPick || ui.gfMenu) && !e.target.closest('.gf-picker, .gf-menu, [data-act="gfpick"], [data-act="gfaddq"], [data-act="gfmenu"]')) { ui.gfPick = null; ui.gfMenu = null; if (!el || !box.contains(el)) { render(); return; } }
        if (!el || !box.contains(el)) { if (ui.menu && !e.target.closest('.menu')) { ui.menu = false; render(); } return; }
        if (el.tagName === 'A') return;
        act(el.dataset.act, el, e);
      });
      box.addEventListener('input', onInput);
      box.addEventListener('change', onChange);
      // Label a picture: click the picture to add a box, drag a box to move it, drag its corner to size it
      box.addEventListener('pointerdown', function (e) {
        var pic = e.target.closest && e.target.closest('.gf-lpic.edit');
        if (!pic || e.button > 0 || e.target.closest('.gf-lx')) return;
        var la = A(), lQ = la && D(la.id).q, lr = la && curRow(la);
        if (!lQ || !lr) return;
        e.preventDefault();
        var rc = pic.getBoundingClientRect(), px = function (ev) { return [(ev.clientX - rc.left) / rc.width * 100, (ev.clientY - rc.top) / rc.height * 100]; };
        var bx = gfBoxes(lQ, lr), cl = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
        var save = function () { setQ(la.id, lr, 'Boxes on picture', gfBoxText(bx), 300); render(); };
        var bEl = e.target.closest('.gf-lbox');
        if (!bEl) {
          if (bx.length >= 60) { toast('That\'s the most boxes one picture can have (60).'); return; }
          var p0 = px(e);
          bx.push({ x: cl(p0[0] - 9, 0, 82), y: cl(p0[1] - 4, 0, 92), w: 18, h: 8 });
          save();
          toast('Box ' + bx.length + ' added. Type its right answers in Answer key.');
          return;
        }
        var k = Number(bEl.dataset.lbox), b = bx[k], start = px(e), b0 = { x: b.x, y: b.y, w: b.w, h: b.h }, size = !!e.target.closest('.gf-lrs'), moved = false;
        try { bEl.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
        bEl.classList.add('drag');
        var move = function (ev) {
          var p = px(ev), dx = p[0] - start[0], dy = p[1] - start[1];
          if (Math.abs(dx) + Math.abs(dy) > 0.4) moved = true;
          if (size) { b.w = cl(b0.w + dx, 6, 100 - b.x); b.h = cl(b0.h + dy, 4, 100 - b.y); }
          else { b.x = cl(b0.x + dx, 0, 100 - b.w); b.y = cl(b0.y + dy, 0, 100 - b.h); }
          bEl.style.left = b.x + '%'; bEl.style.top = b.y + '%'; bEl.style.width = b.w + '%'; bEl.style.height = b.h + '%';
        };
        var up = function () {
          bEl.removeEventListener('pointermove', move); bEl.removeEventListener('pointerup', up); bEl.removeEventListener('pointercancel', up);
          bEl.classList.remove('drag');
          if (moved) save();
        };
        bEl.addEventListener('pointermove', move); bEl.addEventListener('pointerup', up); bEl.addEventListener('pointercancel', up);
      });
      box.addEventListener('keydown', onKey);
      // Dragging a question in the list to a new spot
      var dragQ = null;
      var dropMark = function (t, e) {
        Array.prototype.forEach.call(box.querySelectorAll('.dropb, .dropa'), function (b) { b.classList.remove('dropb', 'dropa'); });
        if (!t) return null;
        var rc = t.getBoundingClientRect(), aft = e.clientY > rc.top + rc.height / 2;
        t.classList.add(aft ? 'dropa' : 'dropb');
        return aft;
      };
      box.addEventListener('dragstart', function (e) {
        var t = e.target.closest && e.target.closest('.qi[draggable="true"], .gf-grip[draggable="true"]');
        if (!t) return;
        dragQ = t.dataset.q; (t.closest('.gfc') || t).classList.add('dragging'); box.classList.add('qdragging');
        try { e.dataTransfer.setData('text/plain', dragQ); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* old browser */ }
        // a small tag under the mouse instead of the see-through copy of the row
        try {
          var gq = D(A().id).q, gr = gq && gq.rows.filter(function (y) { return y.id === dragQ; })[0];
          var tag = document.createElement('div'); tag.className = 'qdragtag'; tag.textContent = 'Moving ' + (gr ? 'question ' + gfNum(gq, gr) : (t.querySelector('b') || {}).textContent || 'question');
          document.body.appendChild(tag); e.dataTransfer.setDragImage(tag, 12, 14); setTimeout(function () { tag.remove(); }, 0);
        } catch (er2) { /* old browser */ }
      });
      // A picture dragged from the computer: the directions put it where it is dropped, the question box makes it
      // the question's picture, an answer choice gets it beside its words.
      var picSpot = function (e) {
        var dt = e.dataTransfer; if (!dt || Array.prototype.indexOf.call(dt.types || [], 'Files') === -1) return null;
        var sp = e.target.closest && e.target.closest('[data-rich^="@"], .gf-opt[data-chn], .gfc.open.q:not(.k-label):not(.key), .gf-lnone, .gf-lpic.edit, .qpic');
        return sp;
      };
      var picMark = function (t, e) {
        Array.prototype.forEach.call(box.querySelectorAll('.picdrop'), function (b) { if (b !== t) b.classList.remove('picdrop'); });
        Array.prototype.forEach.call(box.querySelectorAll('.gf-dz.on'), function (b) { b.classList.remove('on'); });
        if (!t) return;
        t.classList.add('picdrop');
        var z = e && e.target.closest && e.target.closest('.gf-dz'); if (z) z.classList.add('on');
      };
      box.addEventListener('dragleave', function (e) { if (!dragQ && !e.relatedTarget) picMark(null); });
      box.addEventListener('dragover', function (e) {
        if (!dragQ) { var ps = picSpot(e); picMark(ps, e); if (ps) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } return; }
        var t = e.target.closest && e.target.closest('.qi[draggable="true"], .gfc.q[data-q]');
        if (!t || t.dataset.q === dragQ) { dropMark(null); return; }
        e.preventDefault(); dropMark(t, e);
      });
      box.addEventListener('drop', function (e) {
        if (!dragQ) {
          var spot = picSpot(e), f = spot && e.dataTransfer.files && e.dataTransfer.files[0], pa = A(), pr = pa && D(pa.id).q && curRow(pa);
          picMark(null);
          if (!spot) return;
          e.preventDefault();
          if (!f) return;
          if (spot.matches('[data-rich]') && /^@/.test(spot.dataset.rich)) {
            var cr = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
            if (cr && spot.contains(cr.startContainer)) { spot.focus({ preventScroll: true }); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(cr); }
            rtKeep(); pickInlinePicture(pa.id, f); return;
          }
          if (!pr) return;
          var cw = spot.matches('.choice, .gf-opt') && spot.querySelector('textarea[data-chw]');
          // dropped on Left, Above or Below: the picture goes there
          var dz = !cw && e.target.closest('.gf-dz');
          if (dz) setQ(pa.id, pr, 'Picture place', dz.dataset.place === 'left' ? '' : dz.dataset.place, 300);
          pickPicture(pa.id, pr, cw ? 'Choice ' + cw.dataset.chw : 'Picture (Drive or https link)', f);
          return;
        }
        var t = e.target.closest && e.target.closest('.qi[draggable="true"], .gfc.q[data-q]'), aft = t ? dropMark(t, e) : null, src = dragQ;
        dropMark(null); dragQ = null;
        if (!t || t.dataset.q === src) return;
        e.preventDefault();
        var a = A(), Q = a && D(a.id).q; if (!Q) return;
        var r0 = Q.rows.filter(function (y) { return y.id === src; })[0], onto = Q.rows.filter(function (y) { return y.id === t.dataset.q; })[0];
        if (r0 && onto) moveQAt(a.id, r0, 'at', onto, aft);
      });
      box.addEventListener('dragend', function () { dragQ = null; dropMark(null); box.classList.remove('qdragging'); Array.prototype.forEach.call(box.querySelectorAll('.dragging'), function (b) { b.classList.remove('dragging'); }); });
      box.addEventListener('focusout', onBlur);
      // the formatting buttons leave the words selected in the question box
      box.addEventListener('mousedown', function (e) { if (e.target.closest('.rt, .rtpop button')) { e.preventDefault(); if (e.target.closest('[data-act="rtpop"], [data-act="rtpic"]')) rtKeep(); } });
      // pasting into the question box: a picture becomes the question's picture; words come in plain
      box.addEventListener('paste', function (e) {
        var cwp = e.target.closest && e.target.closest('textarea[data-chw]'), pf = e.clipboardData && e.clipboardData.files;
        if (cwp && pf && pf.length && /^image\//.test(pf[0].type)) { var pa2 = A(), pr2 = pa2 && D(pa2.id).q && curRow(pa2); e.preventDefault(); if (pr2) pickPicture(pa2.id, pr2, 'Choice ' + cwp.dataset.chw, pf[0]); return; }
        var t = e.target.closest && e.target.closest('[data-rich]');
        if (!t) return;
        var cd = e.clipboardData, files = cd && cd.files, a = A(), r = a && D(a.id).q && curRow(a);
        e.preventDefault();
        if (files && files.length && /^image\//.test(files[0].type)) { if (/^@/.test(t.dataset.rich)) { rtKeep(); pickInlinePicture(a.id, files[0]); } else if (r) pickPicture(a.id, r, 'Picture (Drive or https link)', files[0]); return; }
        document.execCommand('insertText', false, (cd && cd.getData('text/plain')) || '');
      });
    });
    // Esc closes the question preview
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ui.pvOpen) { ui.pvOpen = null; render(); } });
    window.addEventListener('resize', function () { if (ui.pvOpen) pvPlace(); });
    // Leaving the page with changes not saved yet: they go now
    window.addEventListener('beforeunload', function (e) {
      Object.keys(QS).forEach(function (id) { if (QS[id].timer || QS[id].dirty.length) flushQ(id); });
      Object.keys(SV).forEach(function (id) { if (SV[id].timer) { clearTimeout(SV[id].timer); sendS(id); } });
      if (busyCount > 0 || adDirty() || Object.keys(QS).some(function (id) { return QS[id].dirty.length; })) { e.preventDefault(); e.returnValue = ''; }
    });
    window.addEventListener('hashchange', function () {
      if (!readRoute()) return;
      ui.menu = false; render(true);
      if (IN && IN.framed) { IN.arrived(); if (route.view === 'a') loadList(); }   // it may have changed on the Launchpad
      else if (route.view === 'list') loadList();
      var la = adDirty() && find((AD || ui.post).id);
      if (la && !adHold(la.id)) openLayer('<h2>Save your Assign changes?</h2><p class="lede big">' + esc(la.title) + ': ' + esc(adLines(la).join(' · ')) + '</p><div class="dlg-foot"><button class="b" type="button" data-act="adLeaveDrop">Throw them away</button><button class="b main" type="button" data-act="adLeaveSave">Save them</button></div>', 'small');
    });

    /* ================= Copy from Pear (Donny, 2026-12-19) =================
       "I want the ability to easily transfer my current Pear assessments into the new testing program."
       The "Copy from Pear" bookmark (web/tests/pear-copy.js) reads a test on Pear's page with Donny's own Pear sign-in,
       opens this page at #pear and hands it the test (postMessage, only from Pear's page, only to this tab).
       PEAR_IMPORT (web/tests/pear-import.js) turns it into Questions tab rows; pearMake makes the test, copies Pear's
       pictures into Drive (checkPicturesFromLinks), adds every question in one save (checkQuestionAddMany) and sets
       the test's points to Pear's total. Nothing here ever sees the Pear sign-in. */
    var PEAR_ORIGIN = /^https:\/\/([a-z0-9-]+\.)*(peardeck|edulastic)\.com$/;
    function pearLocal() { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname); }
    function pearListen() {
      if (location.hash !== '#pear') return;
      var from = window.opener, got = false;
      var tidy = function () { try { history.replaceState(null, '', location.pathname + location.search + '#assignments'); } catch (e) { /* fine */ } };
      if (!from) { tidy(); pearHelpDlg(true); return; }
      window.addEventListener('message', function (e) {
        var d = e.data;
        if (got || e.source !== from || !d || typeof d !== 'object' || d.ps8Pear !== 'test' || !d.test) return;
        if (!PEAR_ORIGIN.test(e.origin) && !(pearLocal() && e.origin === location.origin)) return;
        got = true; tidy();
        try { from.postMessage({ ps8Pear: 'got' }, e.origin); } catch (er) { /* the Pear tab closed */ }
        pearDlg(d.test);
      });
      // "ready" carries nothing, so any page may hear it; the test itself is taken only from the tab that opened this one
      try { from.postMessage({ ps8Pear: 'ready' }, '*'); } catch (e) { /* the Pear tab closed */ }
      setTimeout(function () { if (!got) { tidy(); pearHelpDlg(true); } }, 20000);
    }
    // Pear's question HTML as a Question cell (richOut), read in a page that never runs or loads anything
    function pearRich(html) {
      var box = null;
      try { box = new DOMParser().parseFromString('<div>' + String(html == null ? '' : html) + '</div>', 'text/html').body.firstChild; } catch (e) { box = null; }
      if (!box) return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      Array.prototype.forEach.call(box.querySelectorAll('[data-latex]'), function (m) {
        var sp = box.ownerDocument.createElement('span'); sp.innerHTML = pearLatex(m.getAttribute('data-latex') || m.textContent);
        m.parentNode.replaceChild(sp, m);
      });
      // Pear's black text and white backgrounds are just the page's own: left out, so a style or dark mode can color them
      Array.prototype.forEach.call(box.querySelectorAll('[style]'), function (el) {
        var c = hexColor(el.style.color), bg = hexColor(el.style.backgroundColor);
        if (c && pearShade(c) < 90) el.style.color = '';
        if (bg && pearShade(bg) > 235) el.style.backgroundColor = '';
      });
      var t = richValue(box), m = /^<b>([\s\S]*)<\/b>$/.exec(t);
      if (m && !/<\/?b>/.test(m[1])) t = m[1];   // a whole question in bold reads better plain
      return t;
    }
    function pearShade(hex) { var n = parseInt(hex.slice(1), 16); return Math.max(n >> 16, (n >> 8) & 255, n & 255) * 0.5 + Math.min(n >> 16, (n >> 8) & 255, n & 255) * 0.5; }
    function pearLatex(s) {
      var w = function (v) { return /^[\w.]+$/.test(v) ? v : '(' + v + ')'; };
      s = esc(String(s || ''))
        .replace(/\\left|\\right/g, '').replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, function (x, a, b) { return w(a) + '/' + w(b); })
        .replace(/\\(text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, '$2').replace(/\^\{?\\circ\}?/g, '°').replace(/\\(degree|circ)/g, '°')
        .replace(/\\(cdot|times)/g, ' × ').replace(/\\div/g, ' ÷ ').replace(/\\pm/g, '±').replace(/\\(leq?|le)\b/g, '≤').replace(/\\(geq?|ge)\b/g, '≥')
        .replace(/\\approx/g, '≈').replace(/\\neq?/g, '≠').replace(/\\(rightarrow|to)\b/g, '→').replace(/\\Delta/g, 'Δ').replace(/\\pi/g, 'π')
        .replace(/\\theta/g, 'θ').replace(/\\lambda/g, 'λ').replace(/\\mu/g, 'μ').replace(/\\sqrt\{([^{}]*)\}/g, '√$1').replace(/\\%/g, '%')
        .replace(/\\[,;: !]/g, ' ').replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>').replace(/\^([\w-])/g, '<sup>$1</sup>')
        .replace(/_\{([^{}]*)\}/g, '<sub>$1</sub>').replace(/_(\w)/g, '<sub>$1</sub>').replace(/[{}]/g, '').replace(/\\/g, '');
      return s.replace(/\s+/g, ' ').trim();
    }
    // one line of plain words (answer choices, menu words, match table rows): raised and lowered numbers kept as ² and ₂
    var PEAR_UP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺' };
    var PEAR_DOWN = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '-': '₋', '+': '₊' };
    function pearPlain(html) {
      var t = pearRich(html)
        .replace(/<sup>([0-9+-]{1,4})<\/sup>/g, function (x, d) { return d.split('').map(function (c) { return PEAR_UP[c]; }).join(''); })
        .replace(/<sub>([0-9+-]{1,4})<\/sub>/g, function (x, d) { return d.split('').map(function (c) { return PEAR_DOWN[c]; }).join(''); });
      return (window.SCK_RICH ? SCK_RICH.plain(t) : t.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    }

    // How to set up the bookmark (once), and how to use it
    // Copy from Self-Check (web/tests/self-check-import.js): its box works with this page's requests and messages
    function scImportOpen() {
      if (!window.SC_IMPORT || !SC_IMPORT.open) { toast('The Self-Check part of this page didn\'t load. Reload the page and try again.', null, true); return; }
      SC_IMPORT.open({
        ask: ask, askNow: askNow, problem: problem, toast: toast, esc: esc, plural: plural, openLayer: openLayer, closeLayer: closeLayer, confirmDlg: confirmDlg, layer: layer,
        units: unitNames().filter(Boolean), labels: LABELS.map(function (l) { return l[0]; }), openAssignment: function (id, tab) { closeLayer(); goA(id, tab || 'questions'); }, reload: loadList
      });
    }
    // A Questions.csv file (csv-import.js): a new assignment (id ''), or into the one that is open
    function csvOpen(id) {
      if (!window.CSV_IMPORT) { toast('Part of this page didn\'t load. Reload the page and try again.', null, true); return; }
      if (id && QS[id] && QS[id].timer) flushQ(id);
      CSV_IMPORT.open({
        askNow: askNow, problem: problem, toast: toast, esc: esc, plural: plural, openLayer: openLayer, closeLayer: closeLayer, units: unitNames().filter(Boolean), into: id ? { id: id, title: find(id).title, watch: watchOf(find(id)) } : null,
        openAssignment: function (x) { closeLayer(); goA(x, 'questions'); }, reload: loadList, line: function (fn) { return line(id, fn); },
        added: function () { line(id, function () { return askNow('checkQuestionRows', { id: id }).then(function (q) { if (!q || !q.ok) throw q; takeRows(id, q); keep(); render(); }); }); }
      });
    }
    function pearHelpDlg(lost) {
      var src = location.origin + location.pathname.replace(/[^\/]*$/, '') + 'pear-copy.js';
      var mark = "javascript:(function(){var s=document.createElement('script');s.src='" + src + "?v='+Date.now();document.head.appendChild(s);})()";
      var h = '<h2>Copy an assessment from Pear</h2>';
      if (lost) h += '<div class="warn">This page didn\'t get an assessment from Pear. Start from the <b>Copy from Pear</b> button on your bookmarks bar, with the assessment open in Pear.</div>';
      h += '<p class="lede"><b>Set it up once</b></p><ol class="pear-steps">' +
        '<li>Press <b>Ctrl + Shift + B</b> so your bookmarks bar shows (under the address bar).</li>' +
        '<li>Drag this button up onto the bookmarks bar: <a class="b main pear-mark" href="' + esc(mark) + '" title="Drag me to your bookmarks bar" id="pearMark">Copy from Pear</a></li></ol>' +
        '<p class="lede"><b>Then, for each assessment</b></p><ol class="pear-steps">' +
        '<li>In Pear Assessment, open the assessment (Test library, then click the test).</li>' +
        '<li>Click <b>Copy from Pear</b> on your bookmarks bar.</li>' +
        '<li>In the box that shows up on Pear, click <b>Open on my Launchpad</b>.</li>' +
        '<li>Here, check the name, then click <b>Make the assessment</b>.</li></ol>' +
        '<p class="faint">Your Pear sign-in stays on Pear\'s page. Only the questions, answer keys and pictures come over; the pictures are copied into your Google Drive.</p>' +
        '<div class="dlg-foot"><button class="b main" type="button" data-act="close">Got it</button></div>';
      openLayer(h, 'pear-dlg');
      var pm = document.getElementById('pearMark');
      if (pm) pm.addEventListener('click', function (e) { e.preventDefault(); toast('Drag this button up onto your bookmarks bar. Clicking it here does nothing.'); });
    }

    function pearDlg(test) {
      if (!window.PEAR_IMPORT) { toast('The Pear part of this page didn\'t load. Reload the page, then click Open on my Launchpad again.', null, true); return; }
      var conv;
      try { conv = PEAR_IMPORT.convert(test, { rich: pearRich, plain: pearPlain }); } catch (e) { conv = null; }
      if (!conv || !conv.rows.some(function (r) { return r.kind !== 'note'; })) { toast('That Pear assessment had no questions this page could read.', null, true); return; }
      var qs = conv.rows.filter(function (r) { return r.kind !== 'note'; }).length, by = conv.counts;
      var kinds = Object.keys(by).filter(function (k) { return k !== 'note'; }).map(function (k) { return by[k] + ' ' + lc(GF_NAME[k] || k); }).join(', ');
      var units = []; (S.list || []).forEach(function (a) { if (a.group && units.indexOf(a.group) === -1) units.push(a.group); });
      var h = '<h2>Bring in an assessment from Pear</h2><p class="lede big"><b>' + esc(conv.title || 'Pear assessment') + '</b>: ' + plural(qs, 'question') + ' (' + esc(kinds) + ')' +
        (by.note ? ', ' + plural(by.note, 'reading passage') : '') + ', worth ' + num(conv.points) + ' points.' +
        (conv.pics.length ? ' ' + plural(conv.pics.length, 'picture') + ' will be copied into your Google Drive.' : '') + '</p>';
      h += '<div class="form-row"><label for="pearTitle">Name</label><input id="pearTitle" type="text" value="' + esc(conv.title) + '" autofocus></div>';
      h += '<div class="form-row"><label for="pearUnit">Unit <span class="faint">(optional)</span></label><input id="pearUnit" type="text" list="pearUnits" placeholder="Like: Forces and motion"><datalist id="pearUnits">' +
        units.map(function (u) { return '<option value="' + esc(u) + '">'; }).join('') + '</datalist></div>';
      h += '<div class="form-row"><label>Label</label><div class="cchips" id="pearLabel">' + LABELS.map(function (l, i) { return '<button type="button" class="cchip' + (i ? '' : ' on') + '" data-v="' + l[0] + '" aria-pressed="' + !i + '">' + labelSay(l[0]) + '</button>'; }).join('') + '</div></div>';
      if (conv.changes.length) {
        h += '<p class="lede"><b>' + plural(uniqN(conv.changes), 'question') + ' change on the way in</b> (this program asks them a little differently):</p><ul class="pear-changes">' +
          conv.changes.map(function (c) { return '<li>' + (c.n ? 'Question ' + c.n + ' ' : 'The assessment ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
      }
      h += '<p id="pearSay" class="gf-tip" aria-live="polite"></p><div class="dlg-foot"><button class="b" type="button" data-act="close">Cancel</button><button class="b main" type="button" id="pearGo">Make the assessment</button></div>';
      openLayer(h, 'pear-dlg');
      var go0 = document.getElementById('pearGo'), say = function (t, bad) { var p = document.getElementById('pearSay'); if (p) { p.textContent = t; p.className = bad ? 'warn' : 'gf-tip'; } };
      var pl = document.getElementById('pearLabel'), label = 'Test';
      pl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-v]'); if (!b || go0.disabled) return;
        label = b.dataset.v;
        Array.prototype.forEach.call(pl.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      });
      go0.addEventListener('click', function () {
        var t = (document.getElementById('pearTitle').value || '').trim(), u = (document.getElementById('pearUnit').value || '').trim();
        if (!t) { say('Type a name for it first.', true); document.getElementById('pearTitle').focus(); return; }
        go0.disabled = true;
        Array.prototype.forEach.call(layer.querySelectorAll('[data-act="close"], input'), function (x) { x.disabled = true; });
        pearMake(conv, t, u, say, label).then(function (r) {
          if (!r.id) { go0.disabled = false; Array.prototype.forEach.call(layer.querySelectorAll('[data-act="close"], input'), function (x) { x.disabled = false; }); say(r.err, true); return; }
          loadList().then(function () {
            if (conv.points > 0 && find(r.id)) editA(r.id, { points: conv.points });
            goA(r.id, 'questions');
            var lines = [];
            if (r.err) lines.push('<div class="warn">Not every question came over: ' + esc(r.err) + ' The ones that did are on the Questions tab.</div>');
            if (r.missedPics) lines.push('<p class="lede">' + plural(r.missedPics, 'picture') + ' couldn\'t be copied into Drive, so ' + (r.missedPics === 1 ? 'it still shows' : 'they still show') + ' from Pear\'s site. If Pear goes away, add ' + (r.missedPics === 1 ? 'it' : 'them') + ' again on the card.</p>');
            if (!r.shared) lines.push('<p class="lede">Your district didn\'t let the pictures be shared with "anyone with the link", so students may not see them. In Drive, share the Question pictures folder with your students.</p>');
            if (conv.changes.length) lines.push('<p class="lede">Look over the ones that changed:</p><ul class="pear-changes">' + conv.changes.map(function (c) { return '<li>' + (c.n ? 'Question ' + c.n + ' ' : 'The assessment ') + esc(c.text) + '</li>'; }).join('') + '</ul>');
            openLayer('<h2>Brought in ' + plural(r.added, 'question') + '</h2><p class="lede big">' + esc(t) + ' is on your Launchpad, worth ' + num(conv.points) + ' points. Nobody can see it until you assign it.</p>' + lines.join('') +
              '<div class="dlg-foot"><button class="b main" type="button" data-act="close">Look at the questions</button></div>', 'pear-dlg');
          });
        });
      });
    }
    function uniqN(list) { var seen = {}; list.forEach(function (c) { seen[c.n] = 1; }); return Object.keys(seen).length; }
    // Makes the test, copies the pictures, adds the questions. Answers { id, added, err, missedPics, shared }.
    function pearMake(conv, title, unit, say, label) {
      var id = '', got = {}, shared = true, added = 0;
      say('Making the assessment...');
      return askNow('checkMake', { title: title, kind: 'Assessment', type: label === 'Classwork' ? label : '', group: unit, periods: 'Test' }).then(function (x) {
        if (!x || !x.ok || !x.id) throw x;
        id = x.id;
        var list = conv.pics.slice(), at = 0;
        var next = function () {
          if (at >= list.length) return null;
          var part = list.slice(at, at + 8);
          say('Copying pictures into your Google Drive: ' + (at + part.length) + ' of ' + list.length + '...');
          return askNow('checkPicturesFromLinks', { id: id, urls: part }).then(function (y) {
            if (y && y.ok) { Object.keys(y.got || {}).forEach(function (u) { got[u] = y.got[u]; }); if (y.shared === false) shared = false; }
          }, function () { /* those keep Pear's link */ }).then(function () { at += part.length; return next(); });
        };
        return next();
      }).then(function () {
        var swap = Object.keys(got);
        var rows = conv.rows.map(function (r) {
          var c = {};
          if (label === 'Classwork') c['Students can check'] = 'x'; Object.keys(r.cells).forEach(function (k) { var v = String(r.cells[k]); swap.forEach(function (u) { if (v.indexOf(u) !== -1) v = v.split(u).join(got[u]); }); c[k] = v; });
          return c;
        });
        var at = 0;
        var next = function () {
          if (at >= rows.length) return null;
          var part = rows.slice(at, at + 60);
          say('Adding the questions: ' + (at + part.length) + ' of ' + rows.length + '...');
          return askNow('checkQuestionAddMany', { id: id, rows: part }).then(function (y) {
            if (!y || !y.ok) throw y;
            at += part.length; added += part.filter(function (c) { return lc(c['Answer type']) !== 'note'; }).length;
            takeRows(id, y); keep();
            return next();
          });
        };
        return next();
      }).then(function () {
        return { id: id, added: added, missedPics: conv.pics.length - Object.keys(got).length, shared: shared };
      }, function (x) {
        return { id: id, added: added, err: problem(x), missedPics: conv.pics.length - Object.keys(got).length, shared: shared };
      });
    }

    // What the question editor uses of this page: its data, its saving, its boxes and messages
    function edCtx() {
      return {
        main: main, D: D, find: find, now: function () { return route.view === 'a' ? find(route.id) : null; }, esc: esc, lc: lc, plural: plural, num: num,
        hd: hd, cell: cell, kindOf: gfKindOf, num1: gfNum, problems: gfProblems, points: points, graded: graded, choiceCount: choiceCount, choiceParts: choiceParts, choiceJoin: choiceJoin,
        isPicLink: isPicLink, picSrc: picSrc, rightSet: rightSet, chips: chips, advancedKeys: advancedKeys, ideaCount: ideaCount, splitHint: splitHint, joinHint: joinHint, lenOf: lenOf,
        byHand: gfHand, boxes: gfBoxes, boxText: gfBoxText, rules: { read: gfRules, text: gfRuleText, drop: gfRulesDrop, say: gfRuleSay }, blanks: blanksOf, typeCell: typeCell, plain: plainQ, richHtml: richHtml, richValue: richValue, secOf: secOf,
        setQ: setQ, rowOf: rowOf, insertQ: insertQ, dropQ: dropQ, shiftQ: shiftQ, moveQAt: moveQAt, flushQ: flushQ, setS: setS, sv: sv, introShown: introShown, numIn: numIn2, numOut: numOut, has: has, labelOf: labelOf, gameOf: gameOf, watchOf: watchOf, twoOf: twoOf, escapeOf: escapeOf, settingsErr: function (id) { return D(id).settingsErr; },
        toast: toast, askNow: askNow,
        // How many students have started it, from the server now (-1: it couldn't be asked)
        started: function (id) { return askNow('checkStarted', { id: id }).then(function (x) { return x && x.ok && isFinite(x.started) ? Number(x.started) : -1; }, function () { return -1; }); },
        uploadPic: uploadPic, pickFile: pickFile, confirmDlg: confirmDlg, layer: layer, toasts: toasts, render: render, fit: fit, act: act, icon: ICON,
        RT: { marks: RT_MARKS, syms: RT_SYMS, tables: RT_TABLES, colors: RT_COLORS, sizes: RT_SIZES },
        // the open question in the address, so a reload opens it again
        address: function (q) { route.q = q || null; try { history.replaceState(null, '', '#assignments/' + encodeURIComponent(route.id) + '/questions' + (q ? '/' + encodeURIComponent(q) : '')); } catch (e) { /* the address stays as it was */ } if (IN) IN.arrived(); }
      };
    }

    /* ================= start ================= */
    readRoute();
    render(true);
    loadList();
    if (!S.classes) loadClasses();
    pearListen();
    if (IN) IN.mount({ layer: layer, main: main, act: act, reload: function () { loadList(); if (route.view === 'a') opened(route.id); }, view: function () { return route.view; }, busy: function () { return busyCount > 0; } });
    return {
      pic: { shrink: shrinkPic, pick: pickFile, src: picSrc },   // for sheet-editor.js
      add: function () { if (route.view !== 'list') go(''); nw = null; newDlg(); },
      shown: function () { if (readRoute()) render(); loadList(); }
    };
  };
})();

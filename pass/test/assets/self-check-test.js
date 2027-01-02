/* Self-Check Assessment: the page for an assignment whose Settings row "Kind of
   assignment" is Assessment. A test player inspired by Pear Assessment (Edulastic): a start screen, one
   question per screen with a question list, Back and Next, bookmarks, student tools (cross out,
   highlighter, line reader, magnifier, scratch pad, calculator, reference sheet, zoom and contrast), a
   review screen, Submit, and a done screen that shows a score only when the teacher's release rules
   allow. The teacher's preview adds the Live class view and Release scores.
   The server side is apps-script/class-pass/SelfCheckTest.gs; notes: docs/assignment-kit/features/assessment.md.
   Nothing is kept in this browser: answers, bookmarks, cross-outs, highlights and display options save
   to the student's record in the teacher's Sheet. Scratch pad drawings stay only while the page is open.
   The page never has a right answer: grading happens in Class Pass.
   2026-12-22: matching, sort, drag words, drag labels, put in order and mixed questions (question-kinds.js draws them), a side
   column (picture, words, video), Check answer and Hint on Classwork, fixing missed questions under the teacher's percent, and a
   video beside the questions. */
(function () {
  function plainQ(t) { return window.SCK_RICH ? SCK_RICH.plain(t) : String(t); }   // formatted question text without its tags
  var MODES = window.SCK_MODES = window.SCK_MODES || {};

  var SVG = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var ICON = {
    list: SVG('M3 5h2v2H3zm4 0h14v2H7zM3 11h2v2H3zm4 0h14v2H7zm-4 6h2v2H3zm4 0h14v2H7z'),
    back: SVG('M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z'),
    chat: SVG('M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z'),
    next: SVG('M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z'),
    flag: SVG('M6 3h2v18H6zm3 1h10l-2.5 4L19 12H9z'),
    cross: SVG('M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6z'),
    pen: SVG('M3 17.2V21h3.8L17.8 9.9l-3.7-3.7zM20.7 7c.4-.4.4-1 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z'),
    marker: SVG('M17.6 3.3 21 6.7l-9.9 9.9H7.6v-3.5zM6 18h4l-1.5 1.5H3z'),
    lines: SVG('M3 4h18v2H3zm0 5h18v6H3zm2 2v2h14v-2zm-2 7h18v2H3z'),
    zoomin: SVG('M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm.5-7H9v2H7v1h2v2h1v-2h2V9h-2z'),
    calc: SVG('M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 2v4h10V4zm0 6v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2zm-8 4v2h2v-2zm4 0v2h2v-2zm4 0v6h2v-6zm-8 4v2h2v-2zm4 0v2h2v-2z'),
    sheet: SVG('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9zM8 13h8v2H8zm0 4h8v2H8z'),
    eye: SVG('M12 5C6.6 5 2.6 9.1 1.5 12c1.1 2.9 5.1 7 10.5 7s9.4-4.1 10.5-7C21.4 9.1 17.4 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'),
    exit: SVG('M10 17l1.4-1.4L8.8 13H20v-2H8.8l2.6-2.6L10 7l-5 5zM4 3h8v2H4v14h8v2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z'),
    clock: SVG('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7z'),
    check: SVG('M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'),
    lock: SVG('M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0z'),
    warn: SVG('M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z'),
    eraser: SVG('M16.2 3.6 21 8.4a2 2 0 0 1 0 2.8L12 20H21v2H8.6l-5.6-5.6a2 2 0 0 1 0-2.8L13.4 3.6a2 2 0 0 1 2.8 0zM5 15l4 4h1.6l4-4-4-4z'),
    undo: SVG('M12.5 8c-2.6 0-5 1-6.9 2.6L2 7v9h9l-3.6-3.6A8 8 0 0 1 20.1 16l2.4-.8A10.5 10.5 0 0 0 12.5 8z'),
    trash: SVG('M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z'),
    speaker: SVG('M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z'),
    pause: SVG('M6 5h4v14H6zm8 0h4v14h-4z'),
    plus: SVG('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z'),
    people: SVG('M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0h-1c1.2.9 2 2 2 3.5V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z')
  };
  var CONTRASTS = [['default', 'Default'], ['gray', 'Medium gray on light gray'], ['rose', 'Black on rose'], ['reverse', 'Reverse contrast'], ['blue', 'Yellow on blue']];
  var ZOOMS = [[1, 'Normal'], [1.25, '1.25x'], [1.5, '1.5x'], [1.75, '1.75x'], [2, '2x']];
  // Attempts allowed 0 = unlimited: the server sends 999 (SC_TS_UNLIMITED, SelfCheckTest.gs), shown without "of 999".
  var UNLIMITED = 999;
  function ofAll(n) { return n >= UNLIMITED ? '' : ' of ' + n; }
  var HL_COLORS = [['y', 'Yellow'], ['g', 'Green'], ['b', 'Blue'], ['p', 'Pink'], ['o', 'Orange']];
  var TOOL_HELP = {
    cross: 'Cross out: click a choice to cross it out, or click it again to bring it back. Press Cross out again to stop.',
    hl: 'Highlighter: pick a color, then drag across any words on the page (the question, a table, a caption), or click an answer choice. Pick the eraser to take a highlight away.',
    pad: 'Scratch pad: draw anywhere on the page. It stays while this page is open. It is not saved or graded.'
  };
  var LETTERS = 'ABCDEFGHIJ';
  // Read aloud speaks with the same voice as the vocabulary flashcards (flashcards.js voiceScore):
  // a natural or Google voice in the student's own English first.
  var homeLang = ((navigator.languages || [navigator.language || '']).filter(function (l) { return /^en/i.test(l); })[0] || 'en-US').replace('_', '-').toLowerCase();
  var readNow = null;
  function voiceScore(v) {
    var n = v.name || '';
    if (!/^en/i.test(v.lang)) return -100;
    var lang = String(v.lang).replace('_', '-').toLowerCase();
    var s = lang === homeLang ? 5 : /^en-us/.test(lang) ? 3 : 0;
    if (/natural/i.test(n)) s += 20;
    if (/google/i.test(n)) s += 12;
    if (/premium/i.test(n)) s += 10;
    if (/online|neural|enhanced/i.test(n)) s += 6;
    if (v.default && /^en/i.test(v.lang)) s += 1;
    if (/aria|jenny|ava|andrew|emma|brian|michelle|samantha|allison/i.test(n)) s += 3;
    if (/espeak|compact|zira|david|mark/i.test(n) && !/natural/i.test(n)) s -= 6;
    return s;
  }
  function bestVoice() {
    if (!window.speechSynthesis) return null;
    var all = (window.speechSynthesis.getVoices() || []).slice();
    all.sort(function (a, b) { return voiceScore(b) - voiceScore(a); });
    return all.length && voiceScore(all[0]) > -100 ? all[0] : null;
  }
  if (window.speechSynthesis && window.speechSynthesis.getVoices) window.speechSynthesis.getVoices();
  // The tip that shows when the mouse rests on a button.
  var TIPS = {
    'Back': 'Go back one question', 'Next': 'Go to the next question', 'Bookmark': 'Mark this question to come back to',
    'Read aloud': 'Hear the question and answers read out loud', 'Cross out': 'Click an answer to cross it out',
    'Highlighter': 'Drag across any words to highlight them', 'Scratch pad': 'Draw or write on the page',
    'Magnifier': 'Make the words under the mouse bigger', 'Line reader': 'A strip that helps you read one line at a time',
    'Calculator': 'Open the calculator', 'Reference': 'Open the reference sheet', 'Break': 'Take a break. The clock stops.',
    'Display': 'Change text size and colors', 'Check answer': 'See if this answer is right', 'Hint': 'Show or hide a hint', 'Exit': 'Leave the assessment (your answers are saved)', 'Leave preview': 'Close the preview'
  };

  function hashText(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffled(list, seedText) { var r = seeded(hashText(seedText)), a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + ':' + two(m) + ':' + two(s) : m + ':' + two(s); }
  // The kinds question-kinds.js draws (dropdown too)
  function QK(it) { return !!it && !!window.QKINDS && !!QKINDS.draw[it.kind]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function pts(n) { n = Math.round(n * 100) / 100; return plural(n, 'point'); }

  MODES['Assessment'] = { draw: function (s, A, api) { start(s, A, api); } };

  function start(s, A, api) {
    var el = api.el, root = api.root, preview = !!A.teacher;
    // The Assignments page shows one question live under its editor: /check/?a=ID&embed=1&q=QID
    // opens the teacher preview straight at that question, without the site's menus or the teacher bar.
    var embed = preview && /[?&]embed=1\b/.test(location.search), embedQ = (/[?&]q=([\w-]+)/.exec(location.search) || [])[1] || '';
    // The Results tab shows the Live class view in a frame
    var liveOnly = embed && /[?&]live=1\b/.test(location.search);
    if (embed) {
      document.body.classList.add('sck-ts-embed');
      if (liveOnly) document.body.classList.add('sck-ts-liveonly');
      // Tell the Assignments page how tall it is, so the frame fits the question
      var tellH = function () { var rc = root.getBoundingClientRect(); try { window.parent.postMessage({ sckEmbedH: Math.ceil(rc.bottom + window.scrollY) + (liveOnly ? 2 : 8) }, location.origin); } catch (e) { /* not in a frame */ } };
      if (window.ResizeObserver) new ResizeObserver(tellH).observe(root); else setInterval(tellH, 1000);
    }
    var T = A.test || {};
    var st = T.state || {};
    var items = A.items || [], byId = {}, cur = 0;
    var answers = {}, bm = {}, cross = {}, hl = {}, opt = { zoom: 1, contrast: 'default' };
    var visit = Math.random().toString(36).slice(2, 12);
    // Reloaded by the page itself for new code (verTry): the same visit, so a one-sitting test doesn't pause
    try {
      var again = JSON.parse(sessionStorage.getItem('sck-ts-again') || 'null');
      sessionStorage.removeItem('sck-ts-again');
      if (again && again.a === A.id && Date.now() - again.at < 120000 && /^[a-z0-9]{4,16}$/.test(again.v)) visit = again.v;
    } catch (e) { /* a new visit */ }
    var dirty = false, inflight = false, saveTimer = 0, savedAt = 0, saveFails = 0, submitted = false, clockTimer = 0, endAt = 0, skew = 0;
    var tool = '', hlColor = 'y', pads = {};
    // Check as you go and corrections (Classwork, 2026-12-22): cks = each checked question's result, with the answer it was for (a)
    var cks = {}, checking = '', checkTries = 0, checkTimer = 0, checkNote = {}, previewN = {}, hintOn = {}, fixing = false;
    // The question on the screen: the box its answer goes in and what question-kinds.js gave back for it
    var FAST = null, FAST_WAIT = 2500, fastQ = [], fastOff = 0, fastBad = 0, fastNew = 0, fastAsked = 0;   // fastCheck
    var area = null, view = null, checkEls = null, checkTop = null;   // checkTop: the checks left, in the bar at the top (checkTool)
    // ALL QUESTIONS ON ONE PAGE (Classwork, 2026-12-23): blocks = each question drawn there { k, art, area, view, els }; the variables above are
    // always the current question's (use, inQ). aside = another question's turn for a moment: the bars stay on the current one.
    var all = false, blocks = {}, aside = false, stripEl = null, allBtn = null, underBars = null, downAt = false, spyOff = 0, spyT = 0, fitT = 0, laterT = 0, laterIds = {};
    // The video beside the questions: its pane, the questions' pane, and the width the student dragged it to
    var qpane = null, middle = null, vidW = 0, leftSide = null;
    // Draw questions (2026-12-19): one drawing per question, kept here and saved to the teacher's Drive (checkUpload)
    var upflight = false;
    var submitting = false;   // Submit was pressed and the sheet hasn't answered yet: closing the page asks first
    // View my work (closed Classwork: the questions as the student left them, nothing to change), and what the sheet has saved already
    var viewing = false, savedA = {}, keptBack = false, keptDue = false;
    // A title and text card (kind note) is read, not answered: no number, not counted
    function isNote(it) { return !!it && it.kind === 'note'; }
    // The questions after a Video Check's video go on counting where the video stopped (part2.first)
    var FIRST = A.part2 && A.part2.first || 0;
    function qCount() { return items.filter(function (x) { return !isNote(x); }).length + (fixing ? 0 : FIRST); }
    // Fixing missed questions: the server sends each one's number in the whole assignment (no), so "question 7" is still 7
    function qNo(k) { if (isNote(items[k])) return 0; if (fixing && items[k] && Number(items[k].no) > 0) return Number(items[k].no) + FIRST; var n = fixing ? 0 : FIRST; for (var i = 0; i <= k && i < items.length; i++) if (!isNote(items[i])) n++; return n; }
    function qOf(k) {
      if (!fixing || !(Number(items[k].no) > 0)) return (fixing ? 'Fix ' : 'Question ') + qNo(k) + ' of ' + qCount();
      var n = 0; for (var i = 0; i <= k; i++) if (!isNote(items[i])) n++;
      return 'Question ' + qNo(k) + ' (fix ' + n + ' of ' + qCount() + ')';
    }
    function qName(k) { return isNote(items[k]) ? 'Reading' : 'Question ' + qNo(k); }
    var app = null, bar = null, stage = null, help = null, statusEl = null, timerEl = null, qBtn = null, bmBtn = null, backBtns = [], nextBtns = [];
    var settings = A.settings || {};
    var tools = {}; (T.tools || []).forEach(function (t) { tools[t] = true; });

    // The label the teacher picked (2026-12-21): for Classwork, the page's own words say classwork where they say test.
    // Only the fixed words on this page go through here, never a question, a title or an answer.
    function W(text) { return T.label === 'Classwork' ? text.replace(/\b([Aa])n assessment\b/g, '$1 classwork').replace(/\bassessment\b/g, 'classwork').replace(/\bAssessment\b/g, 'Classwork') : text; }
    document.title = A.title + ' | ' + (T.label === 'Classwork' ? 'Classwork' : 'Assessment');
    var crumbLast = document.querySelector('.crumbs [aria-current]');
    if (crumbLast) {
      crumbLast.textContent = A.title;
    }
    root.className = 'sck-root sck-ts';
    if (T.now) skew = T.now - Date.now();
    function now() { return Date.now() + skew; }

    function load(payload) {
      if (window.QTABLES) QTABLES.reset();
      A = payload; T = A.test || {}; st = T.state || {}; settings = A.settings || settings;
      if (!embed && T.label === 'Classwork' && window.SCK_SIDE) SCK_SIDE.early(A.id, T.side || (A.ahead && A.ahead.test && A.ahead.test.side));
      items = A.items || []; byId = {};
      items.forEach(function (it) { byId[it.id] = it; });
      answers = {};
      Object.keys(A.answers || {}).forEach(function (k) { answers[k] = String(A.answers[k]); });
      bm = {}; (st.bm || []).forEach(function (id) { bm[id] = true; });
      cross = st.x || {}; hl = st.hl || {};
      // Larger text (an accommodation) starts the test zoomed in; the student can still change it.
      opt = { zoom: (st.opt && st.opt.zoom) || (T.big ? 1.25 : 1), contrast: (st.opt && st.opt.contrast) || 'default' };
      endAt = st.end ? st.end : 0;
      // Fixing missed questions: only those questions come, with no clock and no one-way rules
      fixing = !preview && !!(T.fix && T.fix.on);
      if (fixing) { endAt = 0; T.noBack = false; T.oneSitting = false; T.breaks = false; }
      cks = {}; checkNote = {};
      FAST = T.fast || null; fastNew = FAST ? 0 : 1; fastQ = [];
      Object.keys(st.ck || {}).forEach(function (k) {
        var c = st.ck[k] || {};
        cks[k] = { status: c.status, marks: c.marks || null, message: c.message || '', left: c.left, credit: c.credit, locked: !!c.locked, rubric: c.rubric, tips: c.tips, a: c.same || c.locked ? String(answers[k] || '') : null };
      });
      if (T.now) skew = T.now - Date.now();
      savedA = Object.assign({}, answers); viewing = false; keptDue = true;
      cur = 0;
      if (st.pos) items.forEach(function (it, k) { if (it.id === st.pos) cur = k; });
      if (HELP) HELP.load(st.wc);
      if (LEVELS) { LEVELS.load(T.levels, fixing, T.escape && !embed); if (LEVELS.locked(items[cur])) cur = Math.max(0, LEVELS.first()); }
      if (PROG) PROG.load();
      if (DISP) { DISP.load(T.dq); if (!st.sub || fixing) DISP.apply(items); }
      if (window.PAGE_STYLES) PAGE_STYLES.use(T.label === 'Classwork' && T.styles !== false && !embed);   // page-styles.js: a Test never has a style
      document.documentElement.classList.toggle('classwork', T.label === 'Classwork' && !embed);   // the old Self-Check look, styles or not
    }
    /* ---- Help me write and Dispute it (Classwork's writing help, disputes; test-help.js, test-dispute.js) ---- */
    /* ---- progress, wins, levels, Say it, signing out (2026-12-23): test-progress.js, test-levels.js, test-say.js, test-session.js ---- */
    // The page sends one request at a time (ask in self-check.js). Turning in does its own waiting (send0), so it never stands behind a stuck save.
    var lineAsk = api.ask;
    api = Object.assign({}, api, { ask: function (action, data) {
      var CP = window.IS8ClassPass, go = function () { return action === 'checkTestSubmit' && CP && CP.send ? CP.send(action, data) : lineAsk(action, data); };
      return gate && action !== 'checkTestStart' ? gate.then(function (ok) { return ok === false ? new Promise(function () {}) : go(); }) : go();   // (it never started: the answers are kept on this device)
    } });
    var gate = null;   // Start was pressed and the sheet hasn't answered yet: everything else waits for that (begin)
    var SESSION = window.SCK_SESSION ? SCK_SESSION({
      el: el, modal: modal, ask: api.ask, preview: preview, id: function () { return A.id; }, seed: function () { return T.seed; }, W: W,
      before: function () {
        keepAnswers();
        try { sessionStorage.setItem('sck-ts-again', JSON.stringify({ a: A.id, v: visit, at: Date.now() + 480000 })); } catch (e) { /* a new visit id then */ }
        return !!app && !preview && (drawWaiting() || !!QX && QX.waiting());
      }
    }) : null;
    if (SESSION) api = Object.assign({}, api, { ask: SESSION.ask });   // every request below waits for a new sign-in when the pass runs out
    // the levels, or the locks of an Escape Room (test-escape.js)
    var LEVELS = window.SCK_LOCKS ? SCK_LOCKS({
      el: el, modal: modal, items: function () { return items; }, answered: answered, ck: ckOf, left: ckLeft, cur: function () { return cur; }, qNo: qNo, say: function (t) { say(t); },
      go: function (k) { if (k === cur && area) return; cur = -1; go(k); }, inside: function () { return !!app && !submitted; }, oneWay: function () { return !!T.noBack; },
      preview: preview, nexts: function () { return nextBtns; }, list: function () { questionList(); }, done: function () { submitDialog(); }, again: function () { if (!app || submitted) return; if (LEVELS.locked(items[cur])) cur = Math.max(0, LEVELS.first()); bar.classList.remove('reviewing'); backBtns.concat(nextBtns).forEach(function (b) { b.hidden = false; }); render(); if (PROG) PROG.paint(); }
    }) : null;
    var PROG = window.SCK_PROGRESS ? SCK_PROGRESS({
      el: el, modal: modal, T: function () { return T; }, left: ckLeft, points: function () { return A.points; }, video: function () { return !fixing && A.part2 || null; }, title: function () { return A.title; }, items: function () { return items; }, answered: answered, ck: ckOf, same: ckSame,
      cur: function () { return cur; }, fixing: function () { return fixing; }, preview: preview, levels: LEVELS, openList: questionList, num: api.num, order: function (list, seed) { return shuffled(list, (T.seed || '') + '|' + seed); }
    }) : null;
    var SAY = window.SCK_SAY ? SCK_SAY({ el: el, button: button, on: function () { return T.say && !submitted; }, locked: isLocked, area: function () { return area; } }) : null;
    // Answers that have not reached the sheet, kept in this browser until they do (signed out, or no internet)
    function keptKey() { return T.seed ? T.seed + (fixing ? '-fix' : '') : ''; }
    function keepAnswers() {
      if (preview || !keptKey() || !app || viewing) return;   // (while turning it in too: the newest words may not be on the sheet yet)
      var out = {};
      items.forEach(function (it) { var v = String(answers[it.id] || ''), w = String(savedA[it.id] || ''); if (!/^(draw|upload|note)$/.test(it.kind) && v !== w) out[it.id] = { v: v, w: w }; });
      SESSION.keep(keptKey(), out);
    }
    function keepNow() { if (T.label === 'Classwork' && SESSION) keepAnswers(); }
    // The words typed since the last save, when the work pauses: this page puts them back once the teacher lets the student in
    var held = null;
    function heldNow() {
      held = {};
      items.forEach(function (it) { var v = String(answers[it.id] || ''), w = String(savedA[it.id] || ''); if (!/^(draw|upload|note)$/.test(it.kind) && v !== w) held[it.id] = { v: v, w: w }; });
    }
    // Put back when the sheet still has what it had then (or nothing): newer work from another device wins.
    function keptAnswers() {
      if (!keptDue) return;
      keptDue = false;   // once for each time the answers came from the sheet
      if (preview || !SESSION || !st.started || (st.sub && !fixing) || !A.open) return;
      var k = SESSION.take(keptKey());
      if (held) { k = Object.assign(k || {}, held); held = null; }
      items.forEach(function (it) {
        var x = k && k[it.id], now = String(answers[it.id] || '');
        if (!x || isLocked(it) || x.v === now || (now && now !== x.w)) return;
        answers[it.id] = x.v; keptBack = true;
      });
    }
    var HELP = window.SCK_HELP ? SCK_HELP({
      el: el, button: button, say: function (t) { say(t); }, help: function () { return T.help; }, area: function () { return area; }, fit: function () { fitPics(); },
      locked: function (it) { return isLocked(it); }, fixing: function () { return fixing; }, changed: function () { if (!preview) changed(); },
      wrong: function (it) { var c = ckOf(it); return !!c && /^(partial|incorrect)$/.test(c.status); }
    }) : null;
    var DISP = window.SCK_DISPUTE ? SCK_DISPUTE({
      el: el, button: button, modal: modal, ask: api.ask, problem: api.problem, num: api.num, stamp: api.stamp, sayIt: function (t) { say(t); },
      id: function () { return A.id; }, saving: function () { return !!app && !preview && !submitted && (dirty || inflight || upflight || !!checking); }, saveNow: saveNow,
      words: function (it, a) { return answerWords(it, a); }, name: function (it) { return qName(items.indexOf(it)).toLowerCase(); }, answer: function (it) { return answers[it.id]; },
      check: function (it) { return ckSame(it) || isLocked(it) ? ckOf(it) : null; }, repaint: function (it) { paintCheck(it); },
      full: function (it, a) {
        var c = ckOf(it), other = trimmed(answers[it.id]) !== trimmed(a);
        if (c && c.locked && !other) return;
        cks[it.id] = { status: 'correct', marks: null, message: 'Your teacher gave this answer full credit.', left: ckLeft(it), locked: true, a: a };
        delete checkNote[it.id];
        if (other) { answers[it.id] = a; if (shown(it)) inQ(it, redraw); }
        paintCheck(it);
      },
      result: ckOf,
      notFull: function (it, was) { if (was) cks[it.id] = was; else delete cks[it.id]; if (shown(it)) inQ(it, redraw); }
    }) : null;
    /* ---- star games, photos, one or two words, timers, rubric rows, hint steps (question-extras.js) ---- */
    var QX = window.QEXTRAS ? QEXTRAS({
      el: el, button: button, say: function (t) { say(t); }, ask: api.ask, problem: api.problem, clock: function () { return api.clock(Date.now()); }, preview: preview,
      id: function () { return A.id; }, att: function () { return st.att || 1; }, name: function (it) { return qName(items.indexOf(it)).toLowerCase(); },
      get: function (it) { return String(answers[it.id] || ''); }, set: function (it, v) { setAnswer(it, v); },
      put: function (it, v) { answers[it.id] = v; paintCheck(it); if (all) later(it); setStatus(preview ? 'Preview: answers are not saved.' : 'All answers saved ' + api.clock(Date.now()), preview ? '' : 'ok'); },
      locked: function (it) { return isLocked(it); }, gone: function () { return !app || submitted; }, busy: function () { return inflight || upflight; }, sending: function (on) { upflight = on; },
      paused: function () { showPaused(); }, big: function (src, alt) { bigPicture(src, alt); }, next: function () { nextPressed(); }, fit: function () { fitPics(); },
      rich: function (n, t) { if (window.SCK_RICH) SCK_RICH.into(n, t); else n.textContent = t; }, boxes: function (it, box) { return RENDER.boxes(it, box); },
      now: function () { return items[cur]; }, qid: qId, room: function () { return all ? roomTall() : 0; }
    }) : null;
    load(A);

    /* ---------------- small pieces ---------------- */
    function button(label, cls, icon) {
      var b = el('button', 'sck-ts-btn' + (cls ? ' ' + cls : ''));
      b.type = 'button';
      if (icon) b.insertAdjacentHTML('afterbegin', ICON[icon]);
      if (label != null) b.appendChild(el('span', 'sck-ts-lbl', label));
      if (label) b.title = TIPS[label] ? W(TIPS[label]) : label;
      return b;
    }
    function modal(title, body, buttons, opts) {
      opts = opts || {};
      var wrap = el('div', 'sck-ts-modal'), card = el('div', 'sck-ts-mcard' + (opts.wide ? ' wide' : ''));
      wrap.setAttribute('role', opts.alert ? 'alertdialog' : 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      var h = el('h2', null, title); h.id = 'sckTsM' + Math.floor(Math.random() * 1e6);
      wrap.setAttribute('aria-labelledby', h.id);
      card.appendChild(h);
      if (typeof body === 'string') card.appendChild(el('p', null, body)); else if (body) card.appendChild(body);
      var row = el('div', 'sck-ts-mbtns'), first = null, lastFocus = document.activeElement;
      function close() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); document.removeEventListener('keydown', esc, true); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* gone */ } }
      function esc(e) { if (e.key === 'Escape' && !opts.noEscape) { e.stopPropagation(); close(); } }
      (buttons || []).forEach(function (b) {
        var x = button(b.label, b.cls || 'soft');
        x.addEventListener('click', function () { if (b.keep !== true) close(); if (b.go) b.go(close); });
        row.appendChild(x);
        if (b.focus || !first) first = x;
      });
      card.appendChild(row);
      wrap.appendChild(card);
      (app || root).appendChild(wrap);
      document.addEventListener('keydown', esc, true);
      setTimeout(function () { var f = opts.focus || first; if (f) f.focus(); }, 0);
      return { close: close, card: card };
    }
    function answered(it) {
      if (isNote(it)) return true;
      if (it.kind === 'draw' && DP.has(it)) return true;
      if (QK(it)) return QKINDS.answered(it, answers[it.id]);
      if (it.kind === 'boxes') return String(answers[it.id] || '').split('|').some(function (x) { return x.trim() !== ''; });
      var a = String(answers[it.id] || '').trim(); if (!a) return false; if (it.kind === 'dropdown' || it.kind === 'grid') return a.split(',').some(function (x) { return x.trim() !== ''; }); return true; }
    function answeredCount() { return items.filter(function (x) { return !isNote(x) && answered(x); }).length; }
    function focusMode(on) { document.body.classList.toggle('sck-ts-focus', !!on); if (!on) root.classList.remove('vid'); }
    // The teacher's bar: what students see now (scores, retakes), and the buttons that change it.
    function stateChips(box) {
      box.appendChild(el('span', 'sck-ts-chip ' + (T.released || T.when === 'now' ? 'sub' : 'idle'),
        T.when === 'now' ? 'Scores show when students submit' : T.released ? 'Scores released' : 'Scores hidden'));
      if (T.attempts > 1) box.appendChild(el('span', 'sck-ts-chip ' + (T.retakeSelf || T.retakesOpen ? 'sub' : 'idle'),
        T.retakeSelf ? 'Retakes: students start them' : T.retakesOpen ? 'Retakes open' : 'Retakes closed'));
    }
    function teacherBar(name) {
      if (!preview || embed) return;
      root.appendChild(makeTbar(name));   // things to fix show on the Questions tab, not here (2026-12-15)
    }
    function makeTbar(name) {
      var b = el('div', 'sck-ts-tbar');
      b.appendChild(el('span', 'sck-ts-ttag', 'Teacher preview'));
      if (name && T.label === 'Classwork' && A.title) { b.classList.add('named'); b.appendChild(el('b', 'sck-ts-tname', A.title)); }   // beside the questions, where the name isn't on the page already (2027-01-01: Classwork, not an assessment)
      var mid = el('span', 'sck-ts-tgrow');
      mid.appendChild(el('span', 'sck-ts-tnote', 'This is what students see. Nothing you answer here is saved.'));
      b.appendChild(mid);
      var free = !submitted && LEVELS && LEVELS.teach && LEVELS.teach();   // an Escape Room: Open every lock
      if (free) b.appendChild(free);
      // The class's progress, scores and retakes are on the Assignments page's Results tab now (2026-12-15).
      return b;
    }
    function whoLine() {
      if (preview) return '';
      var u = s.user || s, n = ((u.first || '') + (u.lastInitial ? ' ' + u.lastInitial + '.' : '')).trim();   // s is IS8ClassPass's { user }
      return n ? 'Signed in as ' + n : 'Signed in with Class Pass';
    }

    // The name, with Not you? Sign out (not in a preview or from a one-person link), and Help on Classwork
    function whoBox() {
      var b = el('span', 'sck-ts-whoend'), w = el('span', 'sck-ts-who', whoLine()), o = SESSION && SESSION.outLink();
      if (o) w.appendChild(o);
      b.appendChild(w);
      if (SESSION && T.label === 'Classwork') b.appendChild(SESSION.helpLink('sck-ts-btn soft small help'));
      return b;
    }
    /* ---------------- the start screen ---------------- */
    function showStart(note) {
      if (!preview && !st.started) SCK_COVER.mark(A.id, '');
      focusMode(false);
      root.innerHTML = '';
      teacherBar();
      var card = el('section', 'sck-ts-start');
      var top = el('div', 'sck-ts-starttop');
      top.appendChild(el('span', 'sck-ts-type', T.label === 'Classwork' ? 'Classwork' : T.type === 'Practice' ? 'Practice' : 'Assessments'));
      top.appendChild(whoBox());
      card.appendChild(top);
      card.appendChild(el('h1', 'sck-ts-title', A.title));
      if (A.due) { var dw = api.dueWords(A), dp = el('p', 'sck-ts-due'); dp.appendChild(el('b', null, dw.due)); if (dw.after) dp.appendChild(document.createTextNode((/\.$/.test(dw.due) ? ' ' : '. ') + dw.after)); card.appendChild(dp); }
      // Directions, picture, numbers, tools and rules: test-cover.js draws them, for the start screen before Google answers too
      SCK_COVER.words(card, { A: A, T: T, intro: settings.intro, count: T.count || items.length, attempt: st.att || 0 });
      var started = !!st.started && !preview;
      if (started) card.appendChild(el('p', 'sck-ts-resume', W('You started this assessment at ') + api.clock(st.started) + '. Your answers are saved' + (endAt ? ', and you have ' + mmss((endAt - now()) / 1000) + ' left.' : '.')));
      var pwIn = null;
      if (T.password && !started && !embed) {
        var lab = el('label', 'sck-ts-pw');
        lab.appendChild(el('span', null, W('Assessment password')));
        pwIn = el('input');
        pwIn.type = 'text'; pwIn.autocomplete = 'off'; pwIn.spellcheck = false;
        lab.appendChild(pwIn);
        card.appendChild(lab);
      }
      var msg = el('p', 'sck-ts-msg'); msg.setAttribute('role', 'status');
      if (note) msg.textContent = note;
      card.appendChild(msg);
      var row = el('div', 'sck-ts-startbtns');
      // Not now: in a preview it goes back to
      // the Assignments page; a student's says where it goes.
      var notNow = el('a', 'sck-ts-btn soft', preview ? 'Close preview' : 'Back to Google Classroom');
      notNow.href = preview ? '/pass/tests/#assignments' : (A.classroom || 'https://classroom.google.com/h');
      if (preview && window.parent !== window) notNow.target = '_top';
      if (preview) notNow.addEventListener('click', function (e) { if (window.opener && !window.opener.closed) { e.preventDefault(); window.close(); } });
      var go = button(started ? W('Continue assessment') : W('Start assessment'), 'go');
      if (!A.open && !preview) { go.disabled = true; msg.textContent = A.closedNote || W('This assessment is closed.'); }
      row.appendChild(notNow);
      if (A.part2) row.appendChild(videoLink());
      if (T.view && !preview && items.length) row.appendChild(viewButton());
      row.appendChild(go);
      card.appendChild(row);
      root.appendChild(card);
      if (window.PAGE_STYLES) PAGE_STYLES.pick(top);
      if (pwIn) pwIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
      go.addEventListener('click', function () {
        if (preview) {
          // The preview follows the settings: the password, full screen, mixed questions and choices, leaving the page.
          if (pwIn && T.pwText && pwIn.value.trim().toLowerCase() !== String(T.pwText).toLowerCase()) { msg.textContent = 'That password isn\'t right. (Preview: the password is "' + T.pwText + '".)'; pwIn.focus(); pwIn.select(); return; }
          T.seed = 'preview' + Date.now();
          if (T.shuffleQ) mixSections();
          leftN = 0; startFull(); showPlayer(); return;
        }
        if (A.ahead && !pwIn) { startFull(); sitChecked = pressed = true; begin(); return; }
        go.disabled = true; msg.textContent = W('Opening your assessment...');
        startFull();
        sitChecked = pressed = true;
        api.ask('checkTestStart', { id: A.id, v: visit, password: pwIn ? pwIn.value : '' }).then(function (r) {
          go.disabled = false;
          if (r && r.error === 'password') { msg.textContent = r.message; if (pwIn) { pwIn.focus(); pwIn.select(); } leaveFull(); return; }
          if (!r || !r.test) { msg.textContent = api.problem(r); leaveFull(); return; }
          load(r);
          route();
        }, function () { go.disabled = false; leaveFull(); msg.textContent = api.problem(null); });
      });
      (pwIn || go).focus();
      // Start was pressed on the screen that was here before Google answered
      if (early) { early = false; if (!go.disabled && !pwIn) { go.click(); return; } }
    }
    var early = window.SCK_COVER && SCK_COVER.early();

    // START ANSWERS AT ONCE (Classwork, 2026-12-31). The start screen came with the questions (A.ahead, scTsAhead in SelfCheckTest.gs), so they show now, and
    // the sheet hears about it behind them. Saves and checks wait at the gate until it has answered, so nothing gets there before the start does.
    function begin() {
      var ahead = A.ahead, was = JSON.stringify(ahead.items), tries = 0, open = null;
      A.ahead = null;   // used once: after a problem Start asks the way it always did
      ahead.test.now = ahead.test.state.started = now();
      gate = new Promise(function (r) { open = r; });
      function pass(ok) { gate = null; open(ok); }
      function sheet() { api.ask('checkTestStart', { id: A.id, v: visit }).then(got, function () { got(null); }); }
      function got(r) {
        if (r && r.test) {
          var s = r.test.state || {};
          if (s.started && !s.sub && !s.paused && JSON.stringify(r.items) === was) {
            st.started = s.started; A.extra = r.extra; A.classroom = r.classroom; A.saved = r.saved;
            if (r.test.now) skew = r.test.now - Date.now();
            FAST = r.test.fast || null; fastNew = FAST ? 0 : 1;
          } else {   // changed since the start screen came, or the work is somewhere else by now: what the sheet says counts
            keepAnswers();
            load(r);
            route();
          }
          return pass();
        }
        if ((!r || /^(busy|sheet)$/.test(r.error)) && ++tries < 5) { setTimeout(sheet, 2000 * tries); return; }
        keepAnswers();   // they come back when it does open
        clearTimeout(saveTimer); dirty = inflight = upflight = false; checking = '';
        pass(false);
        leaveFull();
        reopen(api.problem(r));
      }
      load(ahead);
      route();
      sheet();
    }

    function route() {
      if (liveOnly) return liveView();
      if (embed) { items.forEach(function (it, k) { if (it.id === embedQ) cur = k; }); focusMode(true); return showPlayer(); }
      if (preview) return showStart();
      if (fixing && items.length) return showPlayer();   // a round of fixing goes on after a reload
      if (st.sub) return showDone({ review: T.review, submitted: st.sub, timeUp: st.timeUp, again: T.again, fix: T.fix });
      if (T.view && !A.open) return showStart();   // closed before it was turned in: the start screen, with View my work
      if (st.paused) return showPaused();
      // Classwork that closed before this page opened: the start screen says so (its answers could not be saved)
      if (st.started && items.length && (A.open || pressed || T.label !== 'Classwork')) {
        // One sitting: a page opened again (a reload, a second tab) asks the sheet first, which pauses the test when this isn't
        // the page that started it. The page's own reload for new code keeps its visit id (verTry), so that one goes on.
        if (T.oneSitting && !sitChecked) {
          sitChecked = true;
          api.ask('checkTestStart', { id: A.id, v: visit }).then(function (r) { if (r && r.test) load(r); route(); }, function () { route(); });
          return;
        }
        return showPlayer();
      }
      showStart();
    }
    var sitChecked = false, pressed = false;   // pressed: Start was pressed on this page (one open since before it closed may finish)

    /* ---------------- full screen and leaving the page ---------------- */
    // FULL SCREEN LOCK (2026-12-19, Donny: "Keeping students in full screen"). No page can stop Esc or the browser's own way out,
    // so while the test isn't full screen a cover hides it, and the next click, tap or key puts it back (a browser allows full
    // screen only right after one of those). SIDE BY SIDE counts as leaving: in Chrome's split view or beside a side panel the test
    // stays on screen, so the browser may never say the student switched (the page isn't hidden, and focus may not move), but the
    // test gets narrow. The check compares the page's shape with the screen's (both change the same way with browser zoom).
    // A student with the "No full screen lock" accommodation (T.free) gets none of this; leaving the tab still counts for them.
    var LOCK_NARROW = 0.85, LOCK_NARROW_MS = 800, LOCK_POLL_MS = 700;
    var lockBlocked = false, fullAsking = false, lockBox = null, lockWhy = '', narrowNow = false, narrowSince = 0;
    function lockOn() { return (inTest() || inPreview()) && T.leave !== 'off' && !T.free && !embed && !onBreak; }
    function isFull() { return !!document.fullscreenElement; }
    function fullCan() { return !lockBlocked && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen); }
    function startFull() {
      if (T.leave === 'off' || embed || T.free || isFull() || fullAsking) return;
      var d = document.documentElement, act = navigator.userActivation;
      if (!d.requestFullscreen || !document.fullscreenEnabled) return;
      // Asked without a click, tap or key, the browser always says no, which says nothing about this device.
      if (act && !act.isActive) return;
      try {
        fullAsking = true;
        d.requestFullscreen().then(function () { fullAsking = false; outCover = outOpen(); lockCheck(); }, function () { fullAsking = false; if (act) lockBlocked = true; lockCheck(); });
      } catch (e) { fullAsking = false; lockBlocked = true; lockCheck(); }
    }
    function leaveFull() { try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e) { /* fine */ } }
    // The page's shape (width / height) next to the screen's: a split screen or a side panel makes it much narrower.
    function narrowTest() {
      var sw = screen.availWidth || screen.width || 0, sh = screen.availHeight || screen.height || 0, w = window.innerWidth, h = window.innerHeight;
      if (!sw || !sh || !w || !h || isFull()) return false;
      return (w / h) / (sw / sh) < LOCK_NARROW;
    }
    // THE GOGUARDIAN BUTTON (2026-12-23, Donny: "a way for students to access goguardian while in ... full screen without getting an alert"). The chat opens from
    // the icon in the Chromebook's own bar, which full screen hides. The button leaves full screen, covers the questions and says where to click. For
    // GG_MS nothing counts as leaving; after that, being away counts like always. The teacher sees how often and how long.
    // VISITS: each time in GoGuardian (k g) or in a link's own window (k w) goes along with the saves, never as a write of its own (two writes at
    // once could put an older answer back). One that was sent and is over is dropped; the server knows each by when it began.
    // (kept for this student's own try, T.seed; the sheet's clock; a save would end a break, so what happens in one waits for its end)
    var visits = [], vKey = '', vBorn = Date.now();
    function visitRead() {
      var k = 'ps8-visits:' + A.id + ':' + (T.seed || '');
      if (k === vKey) return;
      vKey = k; visits = [];
      try { visits = JSON.parse(sessionStorage.getItem(k) || '[]') || []; } catch (e) { visits = []; }
      // the page was loaded again in the middle of one: it lasted until then
      visits.forEach(function (v) { if (v.o) { if (v.k === 'g') v.ms = Math.max(0, Math.min(now() - (Date.now() - vBorn) - v.at, 3600000)); delete v.o; } });
    }
    function visitKeep() { try { sessionStorage.setItem(vKey, JSON.stringify(visits)); } catch (e) { /* this page only */ } }
    function visitNew(k) { if (!inTest() || T.leave === 'off') return null; visitRead(); var v = { k: k, at: now(), ms: 0, o: 1 }; visits.push(v); visitKeep(); if (!onBreak) changed(true); return v; }
    function visitSet(v, ms, over) { if (!v) return; v.ms = ms; if (over) delete v.o; if (visits.indexOf(v) === -1) visits.push(v); visitKeep(); if (inTest() && !onBreak) changed(true); }
    function visitsSent(l) { if (!l || !l.length) return; visits = visits.filter(function (v) { return v.o || !l.some(function (x) { return x.at === v.at && x.ms === v.ms; }); }); visitKeep(); }
    var GG_MS = 3 * 60000, ggSeen = null, ggAt = 0, ggLeft = null, ggBtn = null, tellBox = null;
    function ggOn() { return !!ggAt && Date.now() - ggAt < GG_MS; }
    function ggOpen() {
      if (!(inTest() || inPreview()) || ggAt) return;
      if (speaking) stopReading();
      if (SAY) SAY.stop();
      tellHide();
      ggAt = Date.now();
      ggSeen = visitNew('g');
      saveNow();
      leaveFull();
      lockCheck();
    }
    function ggBack() {
      visitSet(ggSeen, Date.now() - ggAt, true); ggSeen = null;
      ggAt = 0; lockHide(); startFull();
      setTimeout(lockCheck, 400);
    }
    function ggPaint() {
      if (!ggLeft) return;
      var s = Math.ceil((GG_MS - (Date.now() - ggAt)) / 1000), t = s > 0 ? 'You have ' + mmss(s) + ' for this.' : 'Your time for this is up. Go back now.';
      if (ggLeft.textContent !== t) ggLeft.textContent = t;
      ggLeft.classList.toggle('late', s <= 0);
    }
    // Live now > Check GoGuardian: the page hears of it with its next save
    function told(at) {
      var k = 'ps8-told:' + A.id;
      try { if (Number(sessionStorage.getItem(k)) >= at) return; sessionStorage.setItem(k, String(at)); } catch (e) { if (told.at >= at) return; }
      told.at = at;
      if (!app || ggAt) return;
      tellHide();
      tellBox = el('div', 'sck-ts-tell');
      tellBox.setAttribute('role', 'status');
      tellBox.insertAdjacentHTML('afterbegin', ICON.chat);
      tellBox.appendChild(el('span', null, 'Your teacher sent you a GoGuardian message.' + (ggBtn ? '' : ' Click its icon at the bottom of your screen.')));
      if (ggBtn) { var o = button('Open GoGuardian', 'go small'); o.addEventListener('click', ggOpen); tellBox.appendChild(o); }
      var x = button(ggBtn ? 'Not now' : 'OK', 'soft small'); x.addEventListener('click', tellHide); tellBox.appendChild(x);
      app.appendChild(tellBox);
      if (ggBtn) ggBtn.classList.add('told');
    }
    function tellHide() { if (tellBox) tellBox.remove(); tellBox = null; if (ggBtn) ggBtn.classList.remove('told'); }

    function lockShow(why) {
      if (lockBox && lockWhy === why) return;
      lockHide();
      lockWhy = why;
      lockBox = el('div', 'sck-ts sck-ts-lock ' + why);
      lockBox.setAttribute('role', 'dialog'); lockBox.setAttribute('aria-modal', 'true'); lockBox.setAttribute('aria-labelledby', 'sckTsLock');
      var card = el('div', 'sck-ts-lockcard');
      var ic = el('div', 'sck-ts-doneicon'); ic.innerHTML = why === 'side' ? ICON.warn : why === 'gg' ? ICON.chat : ICON.lock; card.appendChild(ic);
      var h = el('h2', null, why === 'gg' ? 'Check GoGuardian' : why === 'out' ? 'It opened in its own window' : why === 'side' ? W('Your assessment is side by side with something else') : W('Your assessment is out of full screen')); h.id = 'sckTsLock';
      card.appendChild(h);
      if (why === 'gg') {
        var ol = el('ol', 'sck-ts-ggsteps');
        ['Click the GoGuardian icon at the bottom of your screen.', 'Read the message. Write back if you need to.', 'Click the button below when you are done.'].forEach(function (t) { ol.appendChild(el('li', null, t)); });
        card.appendChild(ol);
        card.appendChild(el('p', null, 'This doesn\'t count as leaving. Your teacher can see that you used it.' + (endAt ? ' Your clock keeps running.' : '')));
        ggLeft = el('p', 'sck-ts-ggleft'); card.appendChild(ggLeft); ggPaint();
      } else if (why === 'out') card.appendChild(el('p', null, 'Opening it doesn\'t count as leaving. When you are done, close that window, then click here.'));
      else if (why === 'side') {
        card.appendChild(el('p', null, W('Close the other page or side panel so your assessment fills the screen. This counts as leaving the assessment page, and your teacher can see it.')));
        if (fullCan()) card.appendChild(el('p', null, 'Or click anywhere here to go back to full screen.'));
      } else card.appendChild(el('p', null, 'Click anywhere, tap, or press any key to go back to it.'));
      var b = button(fullCan() || why === 'gg' ? W('Back to my assessment') : 'I closed it', 'go');
      b.addEventListener('click', function () { if (ggAt) { ggBack(); return; } startFull(); setTimeout(lockCheck, 300); });
      card.appendChild(b);
      lockBox.appendChild(card);
      document.body.appendChild(lockBox);
      if (document.activeElement && document.activeElement.blur && lockBox.contains(document.activeElement) === false) document.activeElement.blur();
      try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
    }
    function lockHide() { if (lockBox && lockBox.parentNode) lockBox.parentNode.removeChild(lockBox); lockBox = null; lockWhy = ''; ggLeft = null; }
    function lockCheck() {
      if (ggAt && (inTest() || inPreview())) { lockShow('gg'); return; }
      if (!lockOn()) { lockHide(); return; }
      if (outCover && !(outUntil && Date.now() >= outUntil) && fullCan() && !isFull()) lockShow('out');
      else if (narrowNow) lockShow('side');
      else if (fullCan() && !isFull()) lockShow('full');
      else lockHide();
    }
    // Any click, tap or key while the test is out of full screen puts it back.
    function lockTap(e) { if (!ggAt && lockOn() && fullCan() && !isFull() && !(e.type === 'keydown' && e.key === 'Escape')) startFull(); }
    document.addEventListener('pointerdown', lockTap, true);
    document.addEventListener('keydown', lockTap, true);
    document.addEventListener('fullscreenchange', lockCheck);
    var awayAt = 0, warned = null;
    // THE VIDEO (2026-12-22): a click inside its frame keeps the student on the page: document.hasFocus() stays true while a frame
    // of this page has the keyboard. (activeElement stays the frame in another window too, so it can't tell.)
    // "Video not showing? Open it in a new tab" is the teacher's own way out, so it doesn't count as leaving for 20 minutes, or
    // until they come back.
    // It opens in its own small window (QKINDS.openOut). A student may go back and forth until that window is closed.
    var OUT_MS = 20 * 60000, outUntil = 0, outGone = false, outPage = null;
    // outCover: something did open, so the cover says that. outOdd: some sites make their window say it is closed when it isn't (the student is still in it).
    // outSeen, outAway: the visit the teacher sees, and since when the student is there now.
    var outCover = false, outOdd = false, outSeen = null, outAway = 0;
    document.addEventListener('qk-video-open', function (e) {
      var d = e.detail || {}, till = Date.now() + (d.ms || OUT_MS), win = d.win || null;
      if (!d.link && (outOpen() || outOdd)) { outUntil = Math.max(outUntil, till); return; }   // a file or microphone box while a window is open
      outUntil = till; outGone = false; outPage = win; outOdd = false;
      if (!d.link) return;
      outCover = true;
      if (!outSeen || now() - outSeen.at > 1000) { if (outSeen) visitSet(outSeen, outSeen.ms, true); outSeen = visitNew('w'); }   // one click can say it twice
      if (win) setTimeout(function () { if (outPage === win && !outOpen() && stillAway()) outOdd = true; }, 1500);
    });
    function outOpen() { try { return !!outPage && !outPage.closed; } catch (e) { return false; } }
    // HIS LINKS (a question's words, the article, Help): a video or a simulation plays right on this page; anything else gets its own small window, not counted
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[target="_blank"]');
      if (!a || e.defaultPrevented || !app || !app.contains(a) || a.closest('.qk-video') || e.button || !/^https?:$/.test(a.protocol) || a.hasAttribute('download') || !(window.QKINDS && QKINDS.openOut)) return;
      var odd = e.ctrlKey || e.metaKey || e.shiftKey;
      if (!odd && QKINDS.openHere(a.href, app, a.textContent, function () { return timerEl && !timerEl.hidden && !timeHidden ? timerEl.querySelector('.sck-ts-time').textContent : ''; })) { e.preventDefault(); if (speaking) stopReading(); if (SAY) SAY.stop(); return; }
      if (embed || submitted) return;
      var w = odd ? null : QKINDS.openOut(a.href);
      if (w) e.preventDefault();
      document.dispatchEvent(new CustomEvent('qk-video-open', { detail: { link: a.href, win: w } }));
    });
    function videoHere() { return !!app && !!app.querySelector('.qk-video'); }
    function inTest() { return !!app && app.parentNode && !submitted && !preview; }
    function inPreview() { return preview && !embed && !!app && app.parentNode && !submitted; }
    function goneAway() { if (ggOn()) return; if (outUntil && Date.now() < outUntil) { outGone = true; if (!outAway) outAway = Date.now(); return; } if ((inTest() || inPreview()) && T.leave !== 'off' && !awayAt) awayAt = Date.now(); }
    // Still away: the tab is hidden, the page has no focus (another window, the address bar, the other side of a split
    // screen), or the test is side by side with something.
    function stillAway() { return document.visibilityState === 'hidden' || !document.hasFocus() || narrowNow; }
    var leftN = 0;
    function cameBack() {
      if (outAway && !stillAway()) { if (outSeen) visitSet(outSeen, outSeen.ms + Math.max(0, Math.min(Date.now(), outUntil) - outAway)); outAway = 0; }
      if (outGone && !stillAway() && !outOpen() && !(outOdd && Date.now() < outUntil)) {
        outGone = false; outUntil = 0; outPage = null; outOdd = false;
        if (outSeen) visitSet(outSeen, outSeen.ms, true);
        outSeen = null;
        if (isFull()) outCover = false;
      }
      if (!awayAt || stillAway()) return;
      var ms = Date.now() - awayAt;
      awayAt = 0;
      verAsk();
      if (inPreview() && ms >= 5000) {
        // the preview counts here (nothing is sent): the warning a student sees, and the pause after the warnings
        leftN++;
        if (T.leave === 'pause' && leftN >= T.leaveMax) {
          modal(W('Your assessment is paused'), W('You left the assessment page ') + plural(leftN, 'time') + '. A student now waits for you to let them back in from the Live class view. (Preview: press the button to go on.)', [{ label: 'Let me back in (preview)', cls: 'go', go: function () { leftN = 0; startFull(); } }], { alert: true });
          return;
        }
        var pb = el('div');
        pb.appendChild(el('p', null, W('You left the assessment page for ') + mmss(ms / 1000) + '. Your teacher can see that you left (' + plural(leftN, 'time') + ').'));
        pb.appendChild(el('p', null, T.leave === 'pause' ? 'Stay on this page until you submit. After ' + plural(T.leaveMax, 'time') + W(', your assessment pauses and your teacher has to let you back in.') : 'Stay on this page until you submit.'));
        modal(W('You left the assessment page'), pb, [{ label: W('Back to my assessment'), cls: 'go', go: function () { startFull(); } }], { alert: true });
        return;
      }
      if (!inTest() || ms < 5000) return;
      saveNow();
      if (fixing || onBreak) return;   // leaving isn't counted then, so nothing to say
      sendLeft(ms, Date.now());
    }
    // Never at the same time as a save: both write the student's row
    var leaving = false;
    function sendLeft(ms, since) {
      if ((inflight || upflight || leaving) && Date.now() - since < 15000) { setTimeout(function () { sendLeft(ms, since); }, 300); return; }
      if (!inTest()) return;
      leaving = true;
      api.ask('checkTestLeft', { id: A.id, ms: ms }).then(function (r) {
        leaving = false;
        if (!r || !r.ok || !inTest()) return;
        if (r.paused) { heldNow(); showPaused('left'); return; }
        if (!r.left) return;   // not counted
        if (warned) warned.close();
        var body = el('div');
        body.appendChild(el('p', null, W('You left the assessment page for ') + mmss(ms / 1000) + '. Your teacher can see that you left (' + plural(r.left, 'time') + ').'));
        body.appendChild(el('p', null, T.leave === 'pause' ? 'Stay on this page until you submit. After ' + plural(r.max, 'time') + W(', your assessment pauses and your teacher has to let you back in.') : 'Stay on this page until you submit.'));
        warned = modal(W('You left the assessment page'), body, [{ label: W('Back to my assessment'), cls: 'go', go: function () { startFull(); } }], { alert: true });
      }, function () { leaving = false; });
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { goneAway(); saveNow(); } else cameBack(); });
    window.addEventListener('blur', function () { setTimeout(function () { if (!document.hasFocus()) goneAway(); }, 200); });
    window.addEventListener('focus', cameBack);
    // The browser doesn't always say when focus moves (Chrome's split view may not), so the page also looks for itself.
    setInterval(function () {
      if (!(inTest() || inPreview()) || T.leave === 'off') { narrowNow = false; narrowSince = 0; if (ggAt) visitSet(ggSeen, Date.now() - ggAt, true); ggSeen = null; ggAt = 0; lockHide(); return; }
      if (ggAt) ggPaint();
      var n = !T.free && narrowTest(), was = narrowNow;
      if (!n) narrowSince = 0; else if (!narrowSince) narrowSince = Date.now();
      narrowNow = n && Date.now() - narrowSince >= LOCK_NARROW_MS;
      if (stillAway()) goneAway(); else if (awayAt || outGone) cameBack();
      if (narrowNow !== was || lockBox || (lockOn() && fullCan() && !isFull())) lockCheck();
    }, LOCK_POLL_MS);

    /* ---------------- new page code while a test is open ---------------- */
    // NEW CODE (2026-12-19, Donny: "students only get it after they reload the test page"). The build writes
    // /pass/test/version.json, a stamp of the test page's files. An open page asks for it every few minutes and when it comes
    // back; once the stamp changes it reloads itself at a quiet moment (everything saved, no box open, nothing touched for a
    // few seconds), keeping this visit's id so a one-sitting test doesn't pause.
    var VER_URL = '/pass/test/version.json', VER_EVERY = 180000, VER_QUIET = 4000;
    var verMine = '', verWant = false, verTimer = 0, verLastAsk = 0, lastTouch = Date.now();
    ['pointerdown', 'keydown', 'input'].forEach(function (n) { document.addEventListener(n, function () { lastTouch = Date.now(); }, true); });
    function verAsk() {
      if (embed || verWant || !window.fetch || Date.now() - verLastAsk < 30000) return;
      verLastAsk = Date.now();
      fetch(VER_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var v = j && typeof j.v === 'string' ? j.v : '';
        if (!v) return;
        if (!verMine) { verMine = v; return; }
        if (v !== verMine) { verWant = true; verTry(); }
      }, function () { /* no internet right now: asked again later */ });
    }
    function verQuiet() { return !gate && !dirty && !ggAt && !leaving && Date.now() >= outUntil && !submitting && !checking && !(window.QTABLES && QTABLES.busy()) && !videoHere() && !(QX && (QX.playing() || QX.waiting())) && !inflight && !upflight && !drawWaiting() && !speaking && !(SAY && SAY.on()) && !(SESSION && SESSION.out()) && !document.querySelector('.sck-ts-modal') && Date.now() - lastTouch >= VER_QUIET; }
    function verTry() {
      clearTimeout(verTimer);
      if (!verWant) return;
      if (!verQuiet()) { if (dirty && !inflight) saveNow(); verTimer = setTimeout(verTry, 2000); return; }
      try { sessionStorage.setItem('sck-ts-again', JSON.stringify({ a: A.id, v: visit, at: Date.now() })); } catch (e) { /* a new visit id then */ }
      location.reload();
    }
    verAsk();
    setInterval(function () { verLastAsk = 0; verAsk(); }, VER_EVERY);
    window.addEventListener('beforeunload', function (e) { if (SESSION && SESSION.out()) return; if (submitting && !preview) { keepNow(); e.preventDefault(); e.returnValue = ''; } else if (inTest() && (dirty || inflight || upflight || drawWaiting() || QX && QX.waiting())) { drawSaveAll(); saveNow(); e.preventDefault(); e.returnValue = ''; } });

    /* ---------------- saving ---------------- */
    function payload() {
      visitRead();
      var x = {}, h = {}, b = [];
      Object.keys(cross).forEach(function (k) { if (cross[k] && cross[k].length) x[k] = cross[k]; });
      Object.keys(hl).forEach(function (k) { if (hl[k] && hl[k].length) h[k] = hl[k]; });
      items.forEach(function (it) { if (bm[it.id]) b.push(it.id); });
      var a = {};   // a copy: what is typed while this waits its turn belongs to the next save
      Object.keys(answers).forEach(function (k) { a[k] = answers[k]; });
      return { id: A.id, answers: a, pos: items[cur] ? items[cur].id : '', bm: b, x: x, hl: h, opt: opt, wc: HELP ? HELP.clicks() : {}, cks: fastQ.length ? fastQ.slice() : undefined, fs: fastWants() || undefined, vs: visits.slice(-40).map(function (v) { return { k: v.k, at: v.at, ms: v.ms }; }) };
    }
    // quiet: only the student's place changed (a new question), so the status line stays as it is.
    var notIn = false;   // "Not submitted yet" is on the status line: a save by itself doesn't cover it
    function changed(quiet) { if (viewing) return; dirty = true; if (!quiet) { notIn = false; setStatus('Saving...', ''); } clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1200); }
    function setStatus(text, tone) { if (!statusEl) return; statusEl.textContent = text; statusEl.className = 'sck-ts-status' + (tone ? ' ' + tone : ''); }
    function saveNow() {
      clearTimeout(saveTimer);
      if (preview || submitted || !app) return;
      if (inflight || upflight || leaving) { saveTimer = setTimeout(saveNow, 800); return; }
      if (!dirty) return;
      dirty = false; inflight = true;
      var data = payload();
      api.ask('checkTestSave', data).then(function (r) {
        inflight = false;
        if (r && r.ok) {
          if (app) saveOk(r, data);
          return;
        }
        if (submitting || !app) { dirty = !!app; return; }   // the turn-in has these answers too, and its own reply says what comes next
        if (saveOver(r)) return;
        retry();
      }, function () { inflight = false; if (submitting || !app) { dirty = !!app; return; } retry(); });
    }
    // A save (or a check, which saves too) reached the sheet. true = it also ended the test.
    function saveOk(r, sent) {
      fastSaved(r, sent);
      savedA = Object.assign({}, sent.answers);
      visitsSent(sent.vs);
      if (SESSION && !dirty) SESSION.clear(keptKey());
      saveFails = 0; savedAt = r.saved || Date.now();
      showOffline(false);
      if (r.end && !fixing) endAt = r.end;
      if (r.submitted && !fixing) { finished(r); return true; }
      if (r.tell) told(r.tell);
      if (DISP) DISP.got(r.dq, items);
      if (QX) QX.saved();
      if (!dirty && !notIn) setStatus('All answers saved ' + api.clock(savedAt), 'ok');
      return false;
    }
    // Paused, already submitted or closed: another screen takes over.
    function saveOver(r) {
      if (r && r.error === 'paused') { showPaused(); return true; }
      if (r && (r.error === 'done' || r.error === 'closed')) { reopen(r.message); return true; }
      return false;
    }

    /* ---------------- check as you go (Classwork, 2026-12-22) ---------------- */
    // Check answer grades one question while the student works. The request saves every answer too and goes through the same
    // one-at-a-time line as the saves. Nothing on the screen is drawn again when the result comes back: colors and the result line
    // are added to what is there, so words typed in the meantime stay (they are saved next, and the result is marked as for the
    // answer before them). The server keeps count and never sends the right answer.
    function trimmed(v) { return String(v == null ? '' : v).trim(); }
    function ckOf(it) { return it && cks[it.id] || null; }
    function ckLeft(it) { var c = ckOf(it); return c && c.left != null ? c.left : T.checks ? T.checks : -1; }
    function ckSame(it) { var c = ckOf(it); return !!c && c.a != null && trimmed(c.a) === trimmed(answers[it.id]); }
    function isLocked(it) { if (viewing) return true; var c = ckOf(it); return !!(c && c.locked); }
    var CK_WORDS = { correct: ['\u2713', 'Right!'], partial: ['\u00bd', 'Partly right.'], incorrect: ['\u2715', 'Not right yet.'] };
    // the server's plain "That's right!" says no more than the line already does
    function ckMessage(c) { return /^\s*(that's right|partly right|not quite)[.!]?\s*$/i.test(c.message || '') ? '' : c.status === 'correct' ? c.message || '' : saidOnce(c.message); }
    // the same sentence is never said twice (a check saved before 2026-12-22 may hold "Add more detail. Add more detail.")
    function saidOnce(t) { var had = {}; return (String(t || '').match(/[^]*?[.!?](?=\s|$)\s*|[^]+$/g) || []).filter(function (s) { var k = s.trim().toLowerCase(); if (!k || had[k]) return false; had[k] = 1; return true; }).join('').trim(); }
    function checkRow(it) {
      checkEls = null;
      if (!it.check && !it.hint && !(HELP && HELP.has(it)) && !(SAY && SAY.has(it)) || viewing && !ckOf(it) && !it.hint) return null;
      var box = el('div', 'sck-ts-checks'), row = el('div', 'sck-ts-checkrow'), E = { it: it };
      if (it.check) {   // under every question, like a Self-Check (Donny, 2026-12-23)
        E.btn = button('Check answer', 'go', 'check');
        E.btn.addEventListener('click', function () { askCheck(it); });
        row.appendChild(E.btn);
      }
      if (it.hint) {
        E.hintBtn = button('Hint', 'soft');
        E.hintBtn.addEventListener('click', function () { hintOn[it.id] = !hintOn[it.id]; paintHint(E); if (hintOn[it.id]) showCheck(it, E.hint); if (hintOn[it.id]) say('Hint: ' + plainQ(it.hint)); });
        row.appendChild(E.hintBtn);
      }
      if (E.btn) { E.left = el('span', 'sck-ts-checkleft'); row.appendChild(E.left); }
      box.appendChild(row);
      if (HELP) HELP.add(it, row, box);
      if (SAY) SAY.add(it, row, box);
      var says = el('div', 'sck-ts-checksay');   // the hint and the result, side by side when there is room
      box.appendChild(says);
      if (it.hint) {
        E.hint = el('div', 'sck-ts-hintbox');
        E.hint.appendChild(el('b', null, 'Hint: '));
        var ht = el('span');
        if (window.SCK_RICH) SCK_RICH.into(ht, it.hint); else ht.textContent = it.hint;
        E.hint.appendChild(ht);
        if (QX) QX.steps(it, E.hint, function (n) { showCheck(it, n); });
        says.appendChild(E.hint);
        paintHint(E);
      }
      if (it.check) { E.res = el('div', 'sck-ts-checkres'); E.res.setAttribute('role', 'status'); says.appendChild(E.res); }
      if (it.check && DISP) DISP.add(it, row);
      checkEls = E;
      return box;
    }
    function paintHint(E) {
      var on = !!hintOn[E.it.id];
      E.hint.hidden = !on;
      E.hintBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
      E.hintBtn.querySelector('.sck-ts-lbl').textContent = on ? 'Hide hint' : 'Hint';
    }
    // CHECK ANSWER AT THE TOP (2026-12-23, Donny): the second line of the tool bar holds the button, the checks left and the colored bar
    // (test-progress.js), so they are in one place on every question. Classwork with a question to check; never on a Test.
    function checkTool() {
      checkTop = null;
      if (embed || viewing || T.label !== 'Classwork' || !items.some(function (it) { return it.check; })) return null;
      var E = { box: el('span', 'sck-tpcheck'), left: el('span', 'sck-ts-checkleft') };
      E.box.appendChild(E.left);
      return checkTop = E;
    }
    function paintTool() {
      var it = items[cur], E = checkTop, there = !!it && !!area;
      if (allBtn) allBtn.hidden = !there;
      if (!E) return;
      E.box.hidden = !there;   // not on the review screen: no question is open there
      if (!there) return;
      if (it.check) { var left = ckLeft(it); E.left.textContent = isLocked(it) ? 'Right!' : left < 0 ? 'Check any time' : left === 0 ? 'No checks left' : plural(left, 'check') + ' left'; return; }
      E.left.textContent = isNote(it) ? 'Nothing to check here' : 'No check on this one';
    }
    // The button and the checks left, under the question
    function paintBtn(it, E) {
      var same = ckSame(it), locked = isLocked(it), left = ckLeft(it), busy = checking === it.id;
      E.btn.hidden = locked;
      E.btn.disabled = busy || !!checking || same || left === 0 || !answered(it);
      E.btn.querySelector('.sck-ts-lbl').textContent = busy ? 'Checking...' : same ? 'Checked' : 'Check answer';
      E.left.textContent = viewing ? '' : locked || left < 0 ? '' : left === 0 ? (same ? 'No checks left' : 'No checks left. You can still change your answer.') : plural(left, 'check') + ' left';
    }
    // The button, the checks left, the result line, and the colors on the answer
    function paintCheck(it) {
      it = it && byId[it.id] || it;   // the work may have been loaded again since: the question as it is now
      if (all && it && items[cur] !== it) { if (shown(it)) inQ(it, function () { paintCheck(it); }); return; }
      if (!it || items[cur] !== it || !area) return;
      var c = ckOf(it), same = ckSame(it), locked = isLocked(it), left = ckLeft(it), E = checkEls && checkEls.it === it ? checkEls : null;
      paintMarks(it, same || locked ? c : null, locked);
      if (HELP) HELP.paint(it);
      if (SAY) SAY.paint(it);
      if (DISP) DISP.paint(it);
      if (!aside) { if (PROG) PROG.paint(); paintTool(); }
      if (!E || !E.res) return;
      if (E.btn) paintBtn(it, E);
      var tone = '', head = '', body = checkNote[it.id] || '';
      if (!body && c && (same || locked)) { tone = c.status; head = (CK_WORDS[c.status] || ['', ''])[1]; body = ckMessage(c); if (locked && !viewing) body += (body ? '\n' : '') + (chained() ? 'This lock is open.' : 'This one is done, so it is locked.'); }
      else if (!body && c && c.status) body = ('Last check: ' + (CK_WORDS[c.status] || ['', ''])[1] + ' ' + ckMessage(c)).trim() + '\nYou changed your answer after that.' + (viewing ? '' : left === 0 ? ' You have no checks left, but you can still change it.' : ' Check it again when you are ready.');
      // the message may already start with the same words
      if (head && body && body.toLowerCase().replace(/[^a-z]/g, '').indexOf(head.toLowerCase().replace(/[^a-z]/g, '')) === 0) head = '';
      var key = tone + '|' + head + '|' + body + (tone ? JSON.stringify([c.rubric, c.tips]) : '');
      if (E.key === key) return;
      E.key = key;
      E.res.textContent = '';
      E.res.className = 'sck-ts-checkres' + (tone ? ' ' + tone : '') + (body || head ? '' : ' none');
      if (tone && CK_WORDS[tone]) { var m = el('b', 'sck-ts-checkmark', CK_WORDS[tone][0]); m.setAttribute('aria-hidden', 'true'); E.res.appendChild(m); }
      var tx = el('span');
      if (head) tx.appendChild(el('b', null, head + ' '));
      tx.appendChild(document.createTextNode(body));
      if (QX && tone) QX.told(tx, c);
      E.res.appendChild(tx);
      if (tone && view && view.fit && (it.graph || it.table)) view.fit();   // a result of two lines: the graph gives it the room
    }
    // c = the result to show on the answer now, or null for none
    function paintMarks(it, c, locked) {
      var marks = c && c.marks || null, status = c ? c.status : '';
      if (view && view.mark) {
        var key = JSON.stringify([marks, locked]);
        if (view.shown !== key && (view.shown || marks || locked)) { view.shown = key; view.mark(marks); view.lock(!!locked); }
        return;
      }
      var cls = status === 'correct' ? 'ck-ok' : status === 'incorrect' ? 'ck-no' : status === 'partial' ? 'ck-part' : '';
      var paint = function (n, x) { ['ck-ok', 'ck-no', 'ck-part'].forEach(function (y) { n.classList.toggle(y, y === x); }); };
      Array.prototype.forEach.call(area.querySelectorAll('.sck-ts-choice'), function (b) { paint(b, b.getAttribute('aria-checked') === 'true' ? cls : ''); b.disabled = !!locked; });
      Array.prototype.forEach.call(area.querySelectorAll('.qk-area'), function (b) { paint(b, b.getAttribute('aria-checked') === 'true' ? cls : ''); b.setAttribute('aria-disabled', locked ? 'true' : 'false'); });
      Array.prototype.forEach.call(area.querySelectorAll('.sck-ts-short, .sck-ts-essay'), function (b) { paint(b, cls); b.readOnly = !!locked; });
      Array.prototype.forEach.call(area.querySelectorAll('.sck-ts-lbox'), function (b, k) { paint(b, marks ? (b.value.trim() ? (marks[k] ? 'ck-ok' : 'ck-no') : '') : status === 'correct' ? 'ck-ok' : ''); b.readOnly = !!locked; });
      Array.prototype.forEach.call(area.querySelectorAll('.sck-ts-grid tbody tr'), function (tr, k) {
        paint(tr, marks ? (tr.querySelector('input:checked') ? (marks[k] ? 'ck-ok' : 'ck-no') : '') : status === 'correct' ? 'ck-ok' : '');
        Array.prototype.forEach.call(tr.querySelectorAll('input'), function (b) { b.disabled = !!locked; });
      });
    }
    function askCheck(it) {
      if (checking || submitted || !app || !it.check || isLocked(it) || ckSame(it) || ckLeft(it) === 0 || !answered(it)) return;
      checking = it.id; checkTries = 0;
      delete checkNote[it.id];
      paintCheck(it); paintOthers();
      say('Checking.');
      var sent = String(answers[it.id] || '');
      function ask() { if (fastCan(it)) fastCheck(it, sent); else sendCheck(it, sent); }
      // pressed before the sheet has answered Start (begin): the ticket for a fast check comes with that answer
      if (gate) gate.then(function (ok) { if (ok !== false && checking === it.id) ask(); }); else ask();
    }
    // FAST CHECKS (Donny, 2026-12-29; SelfCheckFast.gs): the class website's own server grades the answer in a moment, with the same code, and the page
    // tells Google with its next save (fastQ, sent as cks). Google grades it again and keeps the count, and what Google says is what stays.
    // No ticket, no answer in time, or anything out of the ordinary: the check goes to Google as before (sendCheck).
    function fastCan(it) { return !!FAST && Date.now() >= fastOff && (FAST.no || []).indexOf(it.id) === -1 && !!window.fetch && !!window.AbortController; }
    // A new ticket, asked for along with a save: this one ran out, or the room didn't know it
    function fastWants() { if (gate || preview || T.label !== 'Classwork' || !fastNew || Date.now() - fastAsked < 60000) return 0; var n = fastNew; fastAsked = Date.now(); return n; }
    function fastCheck(it, sent) {
      var a = {}, stop = new AbortController(), over = false, mine = FAST;
      Object.keys(answers).forEach(function (k) { a[k] = answers[k]; });
      a[it.id] = sent;
      var slow = setTimeout(function () { old(true); }, FAST_WAIT);
      function old(bad) {
        if (over) return;
        over = true; clearTimeout(slow);
        try { stop.abort(); } catch (e) { /* over anyway */ }
        if (bad && ++fastBad >= 2) { fastBad = 0; fastOff = Date.now() + 60000; }   // it isn't answering: not two waits for every check
        if (submitted || !app) { checking = ''; return; }
        sendCheck(it, sent);
      }
      fetch(mine.u, { method: 'POST', signal: stop.signal, credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ t: mine.t, q: it.id, answers: a, used: preview ? previewN[it.id] || 0 : 0 }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (over) return;
          if (!r || !r.check) {
            if (r && /^(ticket|gone|old)$/.test(r.error)) { fastNew = r.error === 'gone' ? 2 : 1; if (mine === FAST) FAST = null; }
            old(!r || !r.error); return;
          }
          over = true; clearTimeout(slow); fastBad = 0;
          if (submitted || !app) { checking = ''; return; }
          checking = '';
          if (!preview) fastQ.push({ i: fastId(), q: it.id, a: sent });
          gotCheck(it, sent, r.check, r.wins);
          if (preview) setStatus('Preview: answers are not saved.', ''); else changed();
        }).catch(function () { old(true); });
    }
    function fastId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    // A save is in: Google has counted the checks that went with it. Where it says something else (he changed the key meanwhile), that is what shows.
    function fastSaved(r, sent) {
      if ('fast' in r) { FAST = r.fast || null; if (FAST) fastNew = 0; }
      if (!sent.cks) return;
      var gone = {}, last = {};
      sent.cks.forEach(function (e) { gone[e.i] = 1; last[e.q] = e; });
      fastQ = fastQ.filter(function (e) { return !gone[e.i]; });
      Object.keys(last).forEach(function (id) {
        var e = last[id], g = r.cks && r.cks[e.i], c = cks[id], it = items.filter(function (x) { return x.id === id; })[0];
        if (!g || !c || !it || checking === id || c.a == null || trimmed(c.a) !== trimmed(e.a) || fastQ.some(function (x) { return x.q === id; })) return;
        if (g.old ? g.status === c.status : g.status === c.status && g.left === c.left && !!g.locked === !!c.locked) return;
        if (g.error) cks[id] = { status: c.status, marks: c.marks, message: c.message, left: g.left == null ? c.left : g.left, locked: false, a: c.a };
        else cks[id] = { status: g.status, marks: g.marks || null, credit: g.credit, message: g.message || c.message, left: g.left, locked: !!g.locked, rubric: g.rubric, tips: g.tips, a: e.a };
        if (shown(it)) inQ(it, redraw);
        if (LEVELS) LEVELS.news();
        if (all) paintOthers();
      });
    }
    function checkFailed(it, words) { checking = ''; checkNote[it.id] = words; paintCheck(it); if (items[cur] && items[cur] !== it) paintCheck(items[cur]); paintOthers(); showCheck(it); say(words); }
    // one check at a time: the other questions' buttons wait too (all questions on one page)
    function paintOthers() { if (all) items.forEach(function (x) { if (shown(x)) inQ(x, function () { if (checkEls && checkEls.btn) paintBtn(x, checkEls); }); }); }
    // The result (or the hint) under a tall question: scrolled into view above the bottom bar. Not while the student is typing on.
    function showCheck(it, node) {
      var E = checkEls && checkEls.it === it && items[cur] === it ? checkEls : null, foot = app && app.querySelector('.sck-ts-foot');
      node = node || (E && E.res);
      if (!E || !node || !node.getClientRects().length) return;
      node.style.scrollMarginBottom = (qpane ? 8 : (foot ? foot.offsetHeight : 0) + 8) + 'px';
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    // sent = the answer when Check was pressed. A second try sends that same one, whatever was typed since: the server knows an answer
    // it already checked, so one press never uses two checks. Newer words are saved right after.
    function sendCheck(it, sent) {
      clearTimeout(checkTimer);
      if (!app || submitted) { checking = ''; return; }
      if (inflight || upflight || leaving) { checkTimer = setTimeout(function () { sendCheck(it, sent); }, 250); return; }
      var data = payload();
      data.answers[it.id] = sent;
      data.qid = it.id;
      if (preview) data.used = previewN[it.id] || 0;
      clearTimeout(saveTimer);
      inflight = true;
      if (!preview) dirty = String(answers[it.id] || '') !== sent;
      var again = function () {
        // no answer from the sheet, though test-pass.js asked three more times: once more, then say so (the same answer never uses a second check)
        checkTries++;
        if (!preview) { dirty = true; saveFails++; if (saveFails >= 3) showOffline(true); }
        if (checkTries < 2) { setStatus('Still checking...', ''); checkTimer = setTimeout(function () { sendCheck(it, sent); }, 2500 * checkTries); return; }
        checkFailed(it, 'Couldn\'t check right now. Your answer is still here. Wait a minute, then press Check answer again.');
        if (!preview) retry(); else setStatus('Preview: answers are not saved.', '');
      };
      api.ask('checkTestCheck', data).then(function (r) {
        inflight = false;
        if (submitted || !app) { checking = ''; return; }
        if (r && r.check) {
          checking = '';
          if (preview) setStatus('Preview: answers are not saved.', '');
          gotCheck(it, sent, r.check, r.wins);
          if (!preview && saveOk(r, data)) return;
          if (dirty) changed();
          return;
        }
        if (!r || !r.error || r.error === 'busy') { again(); return; }
        if (saveOver(r)) { checking = ''; return; }
        // refused (no checks left, not a question to check): say why, and save the answers the usual way
        if (r.error === 'checks') cks[it.id] = { status: '', message: '', left: 0, locked: false, a: null };
        checkFailed(it, r.message || api.problem(r));
        if (!preview) { dirty = true; saveNow(); }
      }, function () { inflight = false; if (submitted || !app) { checking = ''; return; } again(); });
    }
    function gotCheck(it, sent, r, wins) {
      var was = cks[it.id] ? cks[it.id].status : fixing ? 'incorrect' : '';
      var c = cks[it.id] = { status: r.status, marks: r.marks || null, credit: r.credit, message: r.message || '', left: r.left == null ? ckLeft(it) : r.left, locked: !!r.locked, rubric: r.rubric, tips: r.tips, a: sent };
      if (preview) {
        // nothing is saved in a preview, so the page keeps count itself
        previewN[it.id] = (previewN[it.id] || 0) + 1;
        c.left = T.checks ? Math.max(0, T.checks - previewN[it.id]) : -1;
        c.locked = r.status === 'correct';
      }
      // Right: that answer is kept on the sheet and can't change any more, so the page shows the same one.
      if (c.locked && trimmed(answers[it.id]) !== trimmed(sent)) { answers[it.id] = sent; if (shown(it)) inQ(it, redraw); }
      if (items[cur]) paintCheck(items[cur]);
      if (all) { paintCheck(it); paintOthers(); }
      if (c.locked || ckSame(it)) showCheck(it);
      if (items[cur] === it) say(((CK_WORDS[c.status] || ['', ''])[1] + ' ' + c.message).trim());
      if (PROG) PROG.checked(it, wins, was, r.status, all && blocks[it.id] ? blocks[it.id].els && blocks[it.id].els.btn && blocks[it.id].els.btn.parentNode : checkEls && checkEls.it === it && checkEls.btn ? checkEls.btn.parentNode : null);
      if (LEVELS) LEVELS.news();
      if (all) later(it);
    }
    function retry() {
      dirty = true; saveFails++; notIn = false;
      setStatus('Not saved yet. Trying again...', 'warn');
      keepNow();
      if (saveFails >= 3) showOffline(true);
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, 5000);
    }
    var offline = null;
    function showOffline(on) {
      if (!app) return;
      if (on && !offline) {
        if (window.QKINDS && QKINDS.shutHere) QKINDS.shutHere();
        offline = el('div', 'sck-ts-offline');
        offline.setAttribute('role', 'alert');
        offline.appendChild(el('b', null, 'Your answers aren\'t reaching your teacher right now.'));
        offline.appendChild(el('span', null, ' Keep this page open. It keeps trying to save. Check your Wi-Fi.'));
        app.insertBefore(offline, middle);
      } else if (!on && offline) { offline.parentNode.removeChild(offline); offline = null; }
    }
    // After the server says the test is done or closed: open it again and show what it says.
    function reopen(note) {
      submitted = true; submitting = false;
      stopClock();
      api.ask('checkOpen', { id: A.id }).then(function (r) {
        if (!r || !r.test) { api.say(note || api.problem(r)); return; }
        load(r); submitted = false;
        if (st.sub) showDone({ review: T.review, submitted: st.sub, timeUp: st.timeUp, again: T.again, fix: T.fix, note: note });
        else showStart(note);
      }, function () { api.say(note || api.problem(null)); });
    }

    /* ---------------- the clock ---------------- */
    var warnedAt = {};
    function stopClock() { clearInterval(clockTimer); clockTimer = 0; }
    var timeHidden = false;
    function tick() {
      if (!timerEl) return;
      if (!endAt) { timerEl.hidden = true; return; }
      if (onBreak) return;
      var left = (endAt - now()) / 1000;
      timerEl.hidden = false;
      // A hidden clock comes back for the last five minutes.
      if (timeHidden && left <= 300) timeHidden = false;
      timerEl.querySelector('.sck-ts-time').textContent = timeHidden ? 'Show time' : mmss(left);
      timerEl.setAttribute('aria-label', timeHidden ? 'Show the time left' : 'Time left: ' + mmss(left) + '. Press to hide the clock.');
      timerEl.className = 'sck-ts-timer' + (timeHidden ? ' off' : left <= 60 ? ' red' : left <= 300 ? ' amber' : '');
      [300, 60].forEach(function (w) {
        if (left <= w && left > w - 5 && !warnedAt[w]) { warnedAt[w] = true; say(plural(w / 60, 'minute') + ' left.'); }
      });
      if (left <= 0 && !submitted) { stopClock(); timeUp(); }
    }
    var sayEl = null;
    function say(text) { if (sayEl) { sayEl.textContent = ''; setTimeout(function () { sayEl.textContent = text; }, 50); } }
    function timeUp() {
      if (preview) { modal('Time is up', W('In a real assessment, this is when it is submitted with the answers saved so far.'), [{ label: 'OK' }]); return; }
      submit(true);
    }

    /* ---------------- a break (an accommodation): the clock stops, the questions are covered ---------------- */
    var onBreak = false, breakBox = null;
    function takeBreak(on) {
      if (on === onBreak) return;
      onBreak = on;
      if (!on && visits.length && inTest()) changed(true);
      if (on) {
        saveNow();
        if (speaking) stopReading();
        breakBox = el('div', 'sck-ts-break');
        breakBox.setAttribute('role', 'dialog'); breakBox.setAttribute('aria-modal', 'true'); breakBox.setAttribute('aria-labelledby', 'sckTsBrk');
        var card = el('div', 'sck-ts-breakcard');
        var ic = el('div', 'sck-ts-doneicon'); ic.innerHTML = ICON.pause; card.appendChild(ic);
        var h = el('h2', null, 'You are on a break'); h.id = 'sckTsBrk'; card.appendChild(h);
        card.appendChild(el('p', null, endAt ? 'The clock is stopped. You have ' + mmss((endAt - now()) / 1000) + ' left when you come back.' : 'Your answers are saved. Take the time you need.'));
        var back = button(W('Back to my assessment'), 'go');
        back.addEventListener('click', function () { takeBreak(false); });
        card.appendChild(back);
        breakBox.appendChild(card);
        app.appendChild(breakBox);
        if (timerEl) { timerEl.querySelector('.sck-ts-time').textContent = 'Paused'; timerEl.className = 'sck-ts-timer off'; }
        back.focus();
      } else if (breakBox) { breakBox.parentNode.removeChild(breakBox); breakBox = null; }
      if (preview) { if (!on && endAt && breakAt) endAt += Date.now() - breakAt; breakAt = on ? Date.now() : 0; tick(); return; }
      api.ask('checkTestBreak', { id: A.id, on: on }).then(function (r) {
        if (r && r.ok) { if (r.end) endAt = r.end; tick(); }
      }, function () { /* the next save ends the break on the server too */ });
    }
    var breakAt = 0;

    /* ---------------- read aloud: the browser reads the question and its choices ---------------- */
    var speaking = false;
    function canSpeak() { return typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined'; }
    function stopReading() {
      speaking = false;
      try { window.speechSynthesis.cancel(); } catch (e) { /* nothing to stop */ }
      var b = bar && bar.querySelector('[data-tool="read"]');
      if (b) b.setAttribute('aria-pressed', 'false');
    }
    function readAloud() {
      if (speaking) { stopReading(); return; }
      var it = items[cur];
      if (!it || !canSpeak()) return;
      var parts = [qName(cur) + '.'];
      parts.push(QK(it) ? QKINDS.speak(it, seedOf(it)) : plainQ(it.q));
      if (it.side) parts.push(plainQ(it.side));
      if (it.areas) parts.push('Click every right area on the picture. There are ' + it.areas.length + ' areas.');
      else if (it.kind === 'choice') choiceOrder(it).forEach(function (n, pos) { var c = it.choices[n - 1]; parts.push(LETTERS[pos] + '. ' + (c.t || 'a picture') + '.'); });
      if (it.kind === 'truefalse') parts.push('True, or false?');
      if (it.kind === 'grid') it.grid.forEach(function (r) { parts.push(plainQ(r) + '.'); });
      if (it.kind === 'grid') parts.push('The choices are: ' + it.choices.map(function (c) { return c.t; }).join(', ') + '.');
      if (it.hint && hintOn[it.id]) parts.push('Hint: ' + plainQ(it.hint));
      var u = new window.SpeechSynthesisUtterance(parts.join(' '));
      var vc = bestVoice();
      u.lang = vc ? vc.lang : 'en-US';
      if (vc) u.voice = vc;
      u.rate = 1;
      readNow = u; // held on to, so Chrome does not drop it before it ends
      u.onend = u.onerror = function () { stopReading(); };
      speaking = true;
      var b = bar.querySelector('[data-tool="read"]');
      if (b) b.setAttribute('aria-pressed', 'true');
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }

    /* ---------------- the player ---------------- */
    function showPlayer() {
      if (!preview) SCK_COVER.mark(A.id, 's');
      if (!viewing) keptAnswers();
      focusMode(true);
      root.innerHTML = '';
      teacherBar(true);
      all = canAll() && wantAll(); blocks = {};
      app = el('div', 'sck-ts-app' + (all ? ' allq' : ''));
      applyOpt();
      sayEl = el('div', 'sck-ts-sr'); sayEl.setAttribute('aria-live', 'assertive'); app.appendChild(sayEl);
      bar = el('div', 'sck-ts-bar');
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', W('Assessment tools'));
      var navs = el('div', 'sck-ts-navs');
      qBtn = button('', 'qpick', 'list');
      qBtn.setAttribute('aria-haspopup', 'dialog');
      qBtn.addEventListener('click', questionList);
      navs.appendChild(qBtn);
      var b1 = button('Back', 'nav', 'back'), n1 = button('Next', 'nav', 'next');
      b1.addEventListener('click', function () { go(cur - 1); });
      n1.addEventListener('click', nextPressed);
      backBtns = [b1]; nextBtns = [n1];
      navs.appendChild(b1); navs.appendChild(n1);
      if (tools.Bookmark) {
        bmBtn = button('Bookmark', 'tool', 'flag');
        bmBtn.addEventListener('click', function () { var id = items[cur].id; bm[id] = !bm[id]; paintBar(); changed(); say(bm[id] ? 'Bookmarked.' : 'Bookmark removed.'); });
        navs.appendChild(bmBtn);
      }
      allBtn = null;
      if (canAll()) {
        allBtn = button(all ? 'One at a time' : 'All questions', 'soft allbtn', all ? 'next' : 'lines');
        allBtn.title = all ? 'Show one question at a time' : 'Show every question on one page, and scroll';
        allBtn.addEventListener('click', function () { setAll(!all); });
      }
      bar.appendChild(navs);
      var tset = el('div', 'sck-ts-toolset');
      function toolBtn(key, label, icon, fn) {
        var b = button(label, 'tool', icon);
        b.setAttribute('data-tool', key);
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', fn || function () { setTool(tool === key ? '' : key); });
        tset.appendChild(b);
        return b;
      }
      if (tools['Read aloud'] && canSpeak()) toolBtn('read', 'Read aloud', 'speaker', function () { readAloud(); });
      if (tools['Cross out']) toolBtn('cross', 'Cross out', 'cross');
      if (tools.Highlighter) toolBtn('hl', 'Highlighter', 'marker');
      if (tools['Scratch pad']) toolBtn('pad', 'Scratch pad', 'pen');
      if (tools.Magnifier) toolBtn('mag', 'Magnifier', 'zoomin', function () { toggleMag(); });
      if (tools['Line reader']) toolBtn('line', 'Line reader', 'lines', function () { toggleLine(); });
      if (T.calc) toolBtn('calc', 'Calculator', 'calc', function () { toggleCalc(); });
      if (T.reference) toolBtn('ref', 'Reference', 'sheet', function () { toggleRef(); });
      if (tset.childNodes.length) bar.appendChild(tset);
      var ends = el('div', 'sck-ts-ends');
      // The clock: press it to hide the numbers (some students work better without them).
      timerEl = el('button', 'sck-ts-timer');
      timerEl.type = 'button';
      timerEl.title = 'Hide or show the clock';
      timerEl.insertAdjacentHTML('afterbegin', ICON.clock);
      timerEl.appendChild(el('span', 'sck-ts-time', ''));
      timerEl.hidden = true;
      timerEl.addEventListener('click', function () { timeHidden = !timeHidden; tick(); });
      ends.appendChild(timerEl);
      if (T.breaks) {
        var bk = button('Break', 'tool', 'pause');
        bk.title = 'Take a break. The clock stops.';
        bk.addEventListener('click', function () { takeBreak(true); });
        ends.appendChild(bk);
      }
      if (tools['Zoom and contrast']) {
        var ob = button('Display', 'tool', 'eye');
        ob.addEventListener('click', optionsDialog);
        ends.appendChild(ob);
      }
      ggBtn = null;
      if (T.leave !== 'off' && !embed && !viewing) {
        ggBtn = button('GoGuardian', 'tool gg', 'chat');
        ggBtn.title = 'Read or answer a GoGuardian message. This doesn\'t count as leaving.';
        ggBtn.addEventListener('click', ggOpen);
        ends.appendChild(ggBtn);
      }
      if (SESSION && T.label === 'Classwork' && !embed) ends.appendChild(SESSION.helpLink('sck-ts-btn tool help'));
      var ex = button(viewing ? 'Close' : preview ? 'Leave preview' : 'Exit', 'exit', 'exit');
      ex.addEventListener('click', exitPressed);
      ends.appendChild(ex);
      bar.appendChild(ends);
      app.appendChild(bar);
      help = el('div', 'sck-ts-help'); help.hidden = true; app.appendChild(help);
      if (viewing) app.appendChild(el('div', 'sck-ts-viewbar', 'This is your work. The assignment is closed, so nothing can be changed.'));
      var strip = PROG && !embed && !viewing ? PROG.bar(checkTool() && checkTop.box) : (checkTop = null);
      stripEl = strip;
      if (allBtn) { if (strip) strip.appendChild(allBtn); else navs.appendChild(allBtn); }
      if (strip) {
        app.appendChild(strip);
        // it stays under the tools when a long question scrolls
        var under = function () { if (bar && strip.isConnected) { help.style.top = bar.offsetHeight + 'px'; strip.style.top = bar.offsetHeight + helpTall() + 'px'; document.documentElement.style.scrollPaddingTop = bar.offsetHeight + strip.offsetHeight + helpTall() + 8 + 'px'; } };   // and Tab never lands behind it
        underBars = under;
        if (window.ResizeObserver) { var ro = new ResizeObserver(under); ro.observe(bar); ro.observe(strip); ro.observe(help); } else setTimeout(under, 0);
      }
      if (fixing) {
        var fb = el('div', 'sck-ts-fixbar');
        fb.appendChild(el('b', null, 'Fixing ' + plural(items.filter(function (x) { return !isNote(x); }).length, 'missed question') + '.'));
        fb.appendChild(document.createTextNode(' Change your answers, then submit again. Your score can only go up.'));
        app.appendChild(fb);
      }
      stage = el('div', 'sck-ts-stage');
      // All questions on one page: whatever a student touches or tabs to is the current question, before anything else hears of it
      ['pointerdown', 'focusin', 'click', 'input', 'change', 'keydown', 'dragenter'].forEach(function (n) { stage.addEventListener(n, function (e) { useAt(e.target); }, true); });
      // a table or graph that waited while its question was typed in
      stage.addEventListener('focusout', function () { if (all && Object.keys(laterIds).length) { clearTimeout(laterT); laterT = setTimeout(laterNow, 200); } });
      middle = stage; qpane = null;
      // an article or simulations too: the video becomes one of the tabs on the left (test-side.js)
      leftSide = !embed && T.side && window.SCK_SIDE ? SCK_SIDE.make({ id: A.id, side: T.side, quick: T.label === 'Classwork', video: T.video, ask: api.ask, big: bigPicture }) : null;
      var vid = leftSide || (!embed && T.video && window.QKINDS ? QKINDS.embed(T.video) : null);
      if (vid) middle = videoBeside(vid);
      root.classList.toggle('vid', !!vid);
      app.classList.toggle('has-video', !!vid);
      app.appendChild(middle);
      // Big arrows at the page sides, for moving through the questions quickly.
      var sb = button('Back', 'side prev', 'back'), sn = button('Next', 'side next', 'next');
      sb.title = 'Previous question'; sn.title = 'Next question';
      sb.addEventListener('click', function () { go(cur - 1); });
      sn.addEventListener('click', nextPressed);
      backBtns.push(sb); nextBtns.push(sn);
      app.appendChild(sb); app.appendChild(sn);
      var foot = el('div', 'sck-ts-foot');
      var b2 = button('Back', 'soft', 'back'), n2 = button('Next', 'go');
      n2.insertAdjacentHTML('beforeend', ICON.next);
      b2.addEventListener('click', function () { go(cur - 1); });
      n2.addEventListener('click', nextPressed);
      backBtns.push(b2); nextBtns.push(n2);
      statusEl = el('span', 'sck-ts-status'); statusEl.setAttribute('role', 'status');
      foot.appendChild(b2); foot.appendChild(statusEl); foot.appendChild(n2);
      app.appendChild(foot);
      root.appendChild(app);
      if (window.PAGE_STYLES) PAGE_STYLES.pick(ends, ex);
      setStatus(viewing ? 'Closed. You can look at everything.' : preview ? 'Preview: answers are not saved.' : fixing ? 'Your fixes save as you go.' : savedAt ? 'All answers saved ' + api.clock(savedAt) : 'Your answers save as you go.', preview ? '' : 'ok');
      blockCopyPaste();
      render();
      // back where the student was, on one page too (again once the bars and pictures have their size)
      if (all && cur > 0) { toQ(cur); setTimeout(function () { if (all && app && stage.isConnected) toQ(cur); }, 60); }
      stopClock();
      if (keptBack) { keptBack = false; dirty = true; setStatus('The answers you typed before are back. Saving...', ''); saveTimer = setTimeout(saveNow, 500); }
      if (viewing) return;
      if (endAt) { clockTimer = setInterval(tick, 1000); tick(); }
      if (st.brk && !preview) { onBreak = false; takeBreak(true); }
      else if (preview && T.minutes) { endAt = now() + T.minutes * 60000; clockTimer = setInterval(tick, 1000); tick(); }
    }
    // THE VIDEO BESIDE THE QUESTIONS (2026-12-22, like the state tests): the video on the left, the questions on the right, each
    // scrolling by itself, with a bar between them to drag. The video's frame is made once here and never moves on the page, so it
    // keeps playing while the question changes. On a narrow screen the video sits on top.
    function videoBeside(vid) {
      var split = el('div', 'sck-ts-split'), vp = el('div', 'sck-ts-vpane'), grip = el('div', 'sck-ts-vgrip');
      qpane = el('div', 'sck-ts-qpane');
      qpane.addEventListener('scroll', spySoon, { passive: true });
      vp.appendChild(vid);
      vp.setAttribute('role', 'region'); vp.setAttribute('aria-label', leftSide ? 'Beside the questions' : 'Video');
      qpane.appendChild(stage);
      grip.tabIndex = 0;
      grip.setAttribute('role', 'separator'); grip.setAttribute('aria-orientation', 'vertical');
      grip.title = leftSide ? 'Drag to make the left side bigger or smaller' : 'Drag to make the video bigger or smaller';
      grip.setAttribute('aria-label', grip.title);
      grip.setAttribute('aria-valuemin', '25'); grip.setAttribute('aria-valuemax', '75');
      split.appendChild(vp); split.appendChild(grip); split.appendChild(qpane);
      var start = Number(T.videoW) >= 30 && Number(T.videoW) <= 70 ? Number(T.videoW) : 50;
      var set = function (w) { vidW = Math.max(25, Math.min(75, Math.round(w * 10) / 10)); split.style.setProperty('--ts-vw', vidW + '%'); grip.setAttribute('aria-valuenow', String(Math.round(vidW))); if (leftSide && split.isConnected) SCK_SIDE.width(A.id, vidW); fitPics(); };
      set(vidW || (leftSide && SCK_SIDE.width(A.id)) || start);
      var on = false;
      grip.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); on = true; split.classList.add('moving'); try { grip.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
      grip.addEventListener('pointermove', function (e) { if (!on) return; var r = split.getBoundingClientRect(); if (r.width) set((e.clientX - r.left) / r.width * 100); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { grip.addEventListener(n, function () { on = false; split.classList.remove('moving'); }); });
      grip.addEventListener('dblclick', function () { set(start); });
      grip.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { set(vidW - 3); e.preventDefault(); } if (e.key === 'ArrowRight') { set(vidW + 3); e.preventDefault(); } });
      return split;
    }
    function applyOpt() {
      if (!app) return;
      app.setAttribute('data-contrast', opt.contrast || 'default');
      app.style.setProperty('--ts-zoom', String(opt.zoom || 1));
      if (line) setTimeout(line.fit, 0);
      setTimeout(fitPics, 0);
      if (mag) setTimeout(magRefresh, 0);
      if (window.SckSpell) setTimeout(SckSpell.refresh, 0);
    }

    function nextPressed() {
      var it = items[cur];
      if (viewing) { if (cur < items.length - 1) go(cur + 1); else questionList(); return; }
      if (LEVELS && items[cur + 1] && LEVELS.stop(items[cur + 1])) return;
      var goOn = function () { if (cur >= items.length - 1) endReached(); else go(cur + 1); };
      if (T.skipAlert && it && !answered(it) && !all) {
        modal('Skip this question?', 'You haven\'t answered question ' + qNo(cur) + '.' + (T.noBack ? ' You can\'t come back to it later.' : ' You can come back to it before you submit.'),
          [{ label: 'Stay and answer' }, { label: 'Skip it', cls: 'go', go: goOn }]);
        return;
      }
      if (T.noBack && it && cur < items.length - 1) {
        modal('Go to the next question?', 'You can\'t come back to ' + (isNote(it) ? 'this reading' : 'question ' + qNo(cur)) + ' once you move on.', [{ label: 'Stay' }, { label: 'Next question', cls: 'go', go: goOn }]);
        return;
      }
      goOn();
    }
    function endReached() { if (T.noBack) submitDialog(); else showReview(); }
    function go(k) {
      if (all && k >= 0 && k < items.length && !(LEVELS && !viewing && LEVELS.locked(items[k]))) { goAll(k); return; }
      if (k < 0 || k >= items.length || k === cur) return;
      if (T.noBack && k < cur) return;
      if (LEVELS && !viewing && LEVELS.stop(items[k])) { if (cur < 0) { cur = k; while (cur > 0 && LEVELS.locked(items[cur])) cur--; bar.classList.remove('reviewing'); render(); } return; }
      if (SAY) SAY.stop();
      if (items[cur] && items[cur].kind === 'draw') DP.leave(items[cur]);
      setTool(tool === 'cross' || tool === 'hl' || tool === 'pad' ? tool : '');
      cur = k;
      if (speaking) stopReading();
      bar.classList.remove('reviewing');
      render();
      changed(true);
      if (qpane) qpane.scrollTop = 0;
      if (PROG) PROG.paint();
      if (LEVELS) LEVELS.news();
      var h = stage.querySelector('.sck-ts-qtext');
      if (h) h.focus();
    }
    function paintBar() {
      var it = items[cur];
      qBtn.querySelector('.sck-ts-lbl').textContent = isNote(it) ? 'Reading (' + qCount() + ' questions)' : qOf(cur);
      qBtn.title = 'See all the questions and jump to one';
      qBtn.classList.toggle('flagged', !!bm[it.id]);
      backBtns.forEach(function (b) { b.disabled = cur === 0 || T.noBack; b.hidden = !!T.noBack; });
      nextBtns.forEach(function (b) {
        var l = b.querySelector('.sck-ts-lbl');
        l.textContent = viewing && cur === items.length - 1 ? 'All questions' : cur === items.length - 1 ? (T.noBack ? 'Submit' : 'Review answers') : 'Next';
      });
      if (bmBtn) { bmBtn.setAttribute('aria-pressed', bm[it.id] ? 'true' : 'false'); bmBtn.querySelector('.sck-ts-lbl').textContent = bm[it.id] ? 'Bookmarked' : 'Bookmark'; }
      var art = artNow(), head = art && art.querySelector('.sck-ts-qhead'), fm = head && head.querySelector('.sck-ts-flagmark');
      if (head && bm[it.id] && !fm) { fm = el('span', 'sck-ts-flagmark'); fm.innerHTML = ICON.flag; fm.setAttribute('aria-label', 'Bookmarked'); head.appendChild(fm); }
      if (fm && !bm[it.id]) fm.parentNode.removeChild(fm);
    }

    /* ---------------- all questions on one page (Classwork, 2026-12-23) ---------------- */
    // Donny: "For classwork I want to give students the option to display one question at a time or all questions with a scroller." One at a time is
    // where everyone starts; the button in the bar switches, and this device remembers. A Test, a one-way assignment and the editor never have it.
    // Every question is drawn once in its own card. The current one (outlined) is the one touched last, or the one scrolled to: the tools and
    // Check at the top are about it. A result that comes back for another question paints that question's own card (inQ).
    function canAll() { return T.label === 'Classwork' && !T.noBack && !embed && items.length > 1; }
    function wantAll() { try { return localStorage.getItem('ps8-question-view') === 'all'; } catch (e) { return false; } }
    function qId(it) { return 'sckTsQ' + (all ? items.indexOf(it) : ''); }
    function shown(it) { return !!it && (all ? !!blocks[it.id] || items[cur] === it && !!area : items[cur] === it && !!area); }
    function artNow() { var it = items[cur]; return all ? it && blocks[it.id] ? blocks[it.id].art : null : stage && stage.querySelector('.sck-ts-q'); }
    // fn with another question as the current one, only while it runs
    function inQ(it, fn) {
      it = byId[it.id] || it;
      if (!all || items[cur] === it) return fn();
      var b = blocks[it.id], was = [cur, area, view, checkEls, aside];
      if (!b) return;
      cur = b.k; area = b.area; view = b.view; checkEls = b.els; aside = true;
      try { return fn(); } finally { b.area = area; b.view = view; b.els = checkEls; cur = was[0]; area = was[1]; view = was[2]; checkEls = was[3]; aside = was[4]; }
    }
    function use(k) {
      var it = items[k], b = it && blocks[it.id], old = items[cur];
      if (!b || (k === cur && area === b.area)) return;
      if (old && old !== it && old.kind === 'draw') DP.leave(old);
      if (speaking) stopReading();
      if (SAY) SAY.stop();
      Array.prototype.forEach.call(stage.querySelectorAll('.sck-ts-q.now'), function (x) { x.classList.remove('now'); });
      cur = k; area = b.area; view = b.view; checkEls = b.els;
      b.art.classList.add('now');
      paintBar(); paintTool();
      if (PROG) PROG.paint();
    }
    function useAt(node) {
      var art = all && node && node.closest ? node.closest('.sck-ts-q') : null;
      if (art && art._q && blocks[art._q.id] && art !== artNow()) use(blocks[art._q.id].k);
    }
    // The room between the bars, where a question is read
    function roomTop() { return qpane ? qpane.getBoundingClientRect().top : bar.offsetHeight + (stripEl ? stripEl.offsetHeight : 0) + helpTall(); }
    function helpTall() { return all && help && !help.hidden ? help.offsetHeight : 0; }
    function roomEnd() { var foot = app.querySelector('.sck-ts-foot'); return qpane ? qpane.getBoundingClientRect().bottom : window.innerHeight - (foot ? foot.offsetHeight : 0); }
    function roomTall() { return app ? roomEnd() - roomTop() : window.innerHeight; }
    function toQ(k) {
      var b = items[k] && blocks[items[k].id];
      if (!b) return;
      spyOff = Date.now() + 350;
      var over = b.art.previousElementSibling, first = over && over.classList.contains('part') ? over : b.art;
      (qpane || window).scrollBy({ left: 0, top: first.getBoundingClientRect().top - roomTop() - 8, behavior: 'instant' });
    }
    function goAll(k) {
      setTool(tool === 'cross' || tool === 'hl' || tool === 'pad' ? tool : '');
      bar.classList.remove('reviewing');
      if (!stage.querySelector('.sck-ts-q')) { cur = k; render(); } else use(k);
      toQ(k);
      changed(true);
      if (PROG) PROG.paint();
      if (LEVELS) LEVELS.news();
      var h = artNow() && artNow().querySelector('.sck-ts-qtext');
      if (h) h.focus({ preventScroll: true });
    }
    // Scrolling moves the current question along: the one at a line that goes from the top of the room to its bottom as the page does. Not while a
    // box in a question still on the screen is typed in, and not while the page reads aloud or listens.
    function spySoon() { if (all && !spyT) spyT = setTimeout(function () { spyT = 0; spy(); }, 90); }
    function spy() {
      if (!all || !app || submitted && !viewing || !area || Date.now() < spyOff || speaking || SAY && SAY.on() || document.querySelector('.sck-ts-modal')) return;
      var top = roomTop(), end = roomEnd(), roll = qpane || document.scrollingElement, far = roll.scrollHeight - roll.clientHeight, line = top + (end - top) * Math.max(0.08, Math.min(0.92, far > 0 ? roll.scrollTop / far : 0));
      var on = document.activeElement, now = artNow(), best = -1, gap = 1e9;
      if (now && on && now.contains(on) && on.matches('textarea, select, input:not([type=radio]):not([type=checkbox])')) { var r0 = now.getBoundingClientRect(); if (r0.bottom > top + 40 && r0.top < end - 40) return; }
      items.forEach(function (it) { var b = blocks[it.id]; if (!b) return; var r = b.art.getBoundingClientRect(), d = r.top > line ? r.top - line : r.bottom < line ? line - r.bottom : 0; if (d < gap) { gap = d; best = b.k; } });
      if (best !== -1) use(best);
    }
    window.addEventListener('scroll', spySoon, { passive: true });
    function setAll(on) {
      var k = Math.max(0, cur), it = items[k];
      try { localStorage.setItem('ps8-question-view', on ? 'all' : 'one'); } catch (e) { /* this visit only */ }
      if (it && it.kind === 'draw') DP.leave(it);
      if (speaking) stopReading();
      if (SAY) SAY.stop();
      all = on; blocks = {}; area = view = checkEls = null;
      app.classList.toggle('allq', on);
      if (underBars) underBars();
      allBtn.querySelector('svg').outerHTML = ICON[on ? 'next' : 'lines'];
      allBtn.querySelector('.sck-ts-lbl').textContent = on ? 'One at a time' : 'All questions';
      allBtn.title = on ? 'Show one question at a time' : 'Show every question on one page, and scroll';
      render();
      if (on) toQ(k); else { window.scrollTo({ left: 0, top: 0, behavior: 'instant' }); if (qpane) qpane.scrollTop = 0; }
      say(on ? 'All questions are on one page now.' : 'One question at a time now.');
    }
    function renderAll() {
      var at = Math.max(0, cur);
      padGone();
      stage.innerHTML = ''; blocks = {};
      stage.classList.toggle('wide', items.some(wideQ));
      aside = true;
      try { items.forEach(function (it, k) { drawAt(k, null); }); } finally { aside = false; }
      var end = el('div', 'sck-ts-allend'), done = button(viewing ? 'See the list of questions' : 'Review answers', 'go');
      done.addEventListener('click', function () { if (viewing) questionList(); else endReached(); });
      end.appendChild(el('span', null, 'That\'s the last question.')); end.appendChild(done);
      stage.appendChild(end);
      cur = -1; area = view = checkEls = null;
      while (at > 0 && !blocks[items[at].id]) at--;
      use(at);
      if (mag) magRefresh();
    }
    function chained() { return !!(LEVELS && LEVELS.chain && LEVELS.chain()); }   // an Escape Room: a lock on every question
    // Question k's card, before another card. A locked level is one line that says so.
    function drawAt(k, before) {
      var it = items[k], up = items[k - 1], n = LEVELS && !viewing && LEVELS.locked(it) ? LEVELS.of(it) : -1;
      if (n !== -1) {
        if (up && LEVELS.of(up) === n) return;
        var c = el('div', 'sck-ts-lockq'), b = button('What opens it?', 'soft');
        c._k = k; c.appendChild(LEVELS.head(it)); b.addEventListener('click', function () { LEVELS.stop(it); }); if (chained()) c.classList.add('es'); else c.appendChild(b);
        stage.insertBefore(c, before);
        return;
      }
      cur = k; area = view = checkEls = null;
      // on one page a part's name is a strip over its first question, like in a Self-Check
      if (it.section && (!up || up.section !== it.section) && !stage.querySelector('[data-part="' + k + '"]')) {
        var part = el('div', 'sck-ts-section part', it.section);
        part.setAttribute('data-part', k);
        stage.insertBefore(part, before);
      }
      var art = drawOne(it, before);
      blocks[it.id] = { k: k, art: art, area: area, view: view, els: checkEls };
    }
    // The same for a card added later (a level that opened, a graph with new numbers)
    function drawLate(k, before) {
      var was = [cur, area, view, checkEls];
      aside = true;
      try { drawAt(k, before); } finally { aside = false; cur = was[0]; area = was[1]; view = was[2]; checkEls = was[3]; }
    }
    // A moment after an answer changed: the tables and graphs that use its numbers, and the levels it opened
    function later(it) {
      laterIds[it.id] = true;
      clearTimeout(laterT);
      laterT = setTimeout(laterNow, 450);
    }
    function laterNow() {
        // never in the middle of a press, or while the page is reading or listening
        if (all && app && (downAt || speaking || SAY && SAY.on())) { clearTimeout(laterT); laterT = setTimeout(laterNow, 400); return; }
        var ids = laterIds; laterIds = {};
        if (!all || !app || !stage.querySelector('.sck-ts-q')) return;
        items.forEach(function (x) {
          var b = blocks[x.id];
          if (!b || !x.srcs || !Object.keys(x.srcs).some(function (id) { return ids[id] && id !== x.id; })) return;
          if (b.art.contains(document.activeElement) && document.activeElement.matches('input, textarea, select')) { Object.assign(laterIds, ids); return; }
          var here = items[cur] === x, can = 'button, a[href], input, textarea, select, [tabindex]', held = b.art.contains(document.activeElement) ? Array.prototype.indexOf.call(b.art.querySelectorAll(can), document.activeElement) : -1;
          drawLate(b.k, b.art); b.art.remove();
          if (here) { area = null; use(b.k); }
          held = held !== -1 && blocks[x.id].art.querySelectorAll(can)[held];   // the keyboard stays where it was
          if (held) held.focus({ preventScroll: true });
        });
        Array.prototype.forEach.call(stage.querySelectorAll('.sck-ts-lockq'), function (c) {
          var k = c._k, n = LEVELS.of(items[k]);
          if (LEVELS.locked(items[k])) return;
          var chain = chained();   // an Escape Room: the questions up to the next closed lock, and its card
          for (; k < items.length && (chain ? !blocks[items[k].id] && !LEVELS.locked(items[k]) : LEVELS.of(items[k]) === n); k++) drawLate(k, c);
          if (chain && items[k] && LEVELS.locked(items[k])) drawLate(k, c);
          c.remove();
        });
        fitPics();
    }

    /* ---------------- one question ---------------- */
    function wideQ(it) { return !!(it.side || it.sideVideo || it.show || it.graph) || (QK(it) && it.kind !== 'dropdown') || it.kind === 'stars' || it.kind === 'draw'; }
    function render() {
      if (all) { renderAll(); return; }
      var it = items[cur];
      if (!it) return;
      paintBar();
      stage.innerHTML = '';
      stage.classList.toggle('wide', wideQ(it));
      drawOne(it, null);
      if (mag) magRefresh();
    }
    function drawOne(it, before) {
      var art = el('article', 'sck-ts-q sck-ts-k-' + it.kind);
      art.setAttribute('aria-label', isNote(it) ? 'Reading' : fixing ? qOf(cur) : 'Question ' + qNo(cur) + ' of ' + qCount());
      if (it.section && !all) art.appendChild(el('div', 'sck-ts-section', it.section));
      var head = el('div', 'sck-ts-qhead');
      if (!isNote(it)) head.appendChild(el('span', 'sck-ts-num', String(qNo(cur))));
      else head.appendChild(el('span', 'sck-ts-readchip', 'Read'));
      var qt = el('div', 'sck-ts-qtext');
      qt.tabIndex = -1;
      qt.id = qId(it); art._q = it;
      drawWords(qt, it);
      head.appendChild(qt);
      if (settings.showPoints && it.points != null && !isNote(it)) head.appendChild(el('span', 'sck-ts-pts', pts(it.points)));
      if (bm[it.id]) { var f = el('span', 'sck-ts-flagmark'); f.innerHTML = ICON.flag; f.setAttribute('aria-label', 'Bookmarked'); head.appendChild(f); }
      art.appendChild(head);
      // The side column (a picture, the teacher's words, a video) sits beside the answers, so a question fits a Chromebook screen
      // without scrolling; with no room for two columns they stack (question-kinds.js layout). Picture place: Left, Right, Above, Below.
      area = el('div', 'sck-ts-answer');
      var sideEl = window.QKINDS ? QKINDS.side(it, tableCtx({ big: bigPicture, alt: 'Picture for ' + qName(cur).toLowerCase() })) : null;
      if (sideEl) art.classList.add('has-fig');
      // Donny's rule: a one or two word answer sits beside its question (test-progress.css)
      else if (it.kind === 'short' && T.label === 'Classwork') art.classList.add('sidebox');
      if (sideEl && isNote(it)) { art.appendChild(sideEl); art.appendChild(area); } else art.appendChild(sideEl ? QKINDS.layout(it, area, sideEl) : area);
      if (all) Array.prototype.forEach.call(art.querySelectorAll('iframe'), function (f) { f.loading = 'lazy'; });
      stage.insertBefore(art, before);
      fillArea(it);
      if (hl[it.id + '@']) hlPaintArea(art, it);
      if (pads[it.id] || tool === 'pad') padFor(art, it); else if (!all) padGone();
      Array.prototype.forEach.call(art.querySelectorAll('img'), function (im) { if (!im.complete) im.addEventListener('load', function () { if (shown(it)) inQ(it, fitOne); }); });
      return art;
    }
    function fillArea(it) {
      area.innerHTML = '';
      view = (RENDER[it.kind] || RENDER.typed)(it, area) || null;
      if (QX) { QX.left(); QX.add(it, area); }
      var row = checkRow(it);
      if (row) area.appendChild(row);
      if (all && blocks[it.id]) { var b = blocks[it.id]; b.area = area; b.view = view; b.els = checkEls; }
      paintCheck(it);
      fitOne();
    }
    // Only the answers drawn again (a pick, a cross out): the rest of the question stays, so a video beside it keeps playing.
    function redraw() {
      var it = items[cur], art = artNow();
      if (!it) return;
      if (!area || !art || !art.contains(area)) { render(); return; }
      if (view && view.keep) return;   // a game would start over
      fillArea(it);
      if (hl[it.id + '@']) hlPaintArea(art, it);
      if (mag) magRefresh();
    }
    // PICTURE CHOICES that fit: the pictures take the room between the question and the bottom bar, in the number of columns that
    // makes them biggest (or the teacher's Choice layout).
    function fitPics() {
      if (!all || aside) { fitOne(); return; }
      cancelAnimationFrame(fitT);
      fitT = requestAnimationFrame(function () { items.forEach(function (it) { if (shown(it)) inQ(it, fitOne); }); });
    }
    function fitOne() { if (!items[cur]) return; fitChoices(); fitBig(); if (view && view.fit && (items[cur].kind === 'draw' || items[cur].graph || items[cur].table)) view.fit(); }
    // One big picture (labels, or beside the answers) gets smaller until the question fits the screen, with room for a check's result.
    function fitBig() {
      var it = items[cur], art = area && area.isConnected && area.closest('.sck-ts-q'), im = art && art.querySelector('.qk-limg, .sck-ts-lpic img, .qk-fig img');
      if (!it || !im || !im.naturalWidth) return;
      var pl = im.closest('.pl-wrap'), most = function (h) { if (pl && pl.plMost) pl.plMost(h); else im.style.maxHeight = h ? h + 'px' : ''; };   // label boxes move with their picture
      most(0);
      var work = T.label === 'Classwork', zoom = Number(opt.zoom) || 1, foot = app && app.querySelector('.sck-ts-foot'), was = im.getBoundingClientRect().height;
      var over = function () {
        var box = art.getBoundingClientRect(), end = box.bottom + (work ? 13 : 6) * zoom + (checkEls && checkEls.res && !checkEls.res.textContent && !isLocked(it) ? 48 * zoom : 0);
        return all ? end - box.top - roomTall() : qpane ? end + qpane.scrollTop - qpane.getBoundingClientRect().bottom : end + window.scrollY - (window.innerHeight - (foot ? foot.offsetHeight : 0));
      };
      var much = over();
      if (much <= 0) return;
      most(Math.max(150, Math.floor((was - much) / zoom)));
      if (over() > (work ? Math.max(1, much - 8) : much - 8)) most(0);   // something else is what makes it long
    }
    function fitChoices() {
      var it = items[cur], list = area && area.isConnected && area.querySelector('.sck-ts-choices');
      if (!it || !list || !it.choices) return;
      var pics = Array.prototype.slice.call(list.querySelectorAll('.sck-ts-ctext img')), n = list.children.length;
      if (!pics.length) return;
      var zoom = Number(opt.zoom) || 1, foot = app && app.querySelector('.sck-ts-foot'), top = list.getBoundingClientRect().top + (qpane ? qpane.scrollTop : window.scrollY);
      var home = qpane ? qpane.getBoundingClientRect() : { top: 0, bottom: window.innerHeight - (foot ? foot.offsetHeight : 0) };
      if (all) { home = { top: 0, bottom: roomTall() }; top = list.getBoundingClientRect().top - list.closest('.sck-ts-q').getBoundingClientRect().top + 8; }
      if (window.matchMedia('(max-width: 899px)').matches && list.closest('.qk-cols')) top = Math.min(top, home.top + 160);
      var below = checkEls && checkEls.it === it ? area.querySelector('.sck-ts-checks').offsetHeight + 12 + (checkEls.res && !checkEls.res.textContent ? 48 : 0) : 0;
      var H = (home.bottom - top) / zoom - below - 34, wide = list.clientWidth;
      var ratio = 0, seen = 0, words = it.choices.some(function (c) { return c.img && c.t; }) ? 26 : 0, best = 1, bestS = -1;
      pics.forEach(function (im) { if (im.naturalWidth) { ratio += im.naturalWidth / im.naturalHeight; seen++; } });
      ratio = seen ? ratio / seen : 1.4;
      var fixed = Number(it.cols) || 0, room = function (c) { return H / Math.ceil(n / c) - 6 - 15 - words; };
      if (fixed) best = fixed;
      else if (!list.classList.contains('pics')) best = 1;
      else for (var c = 1; c <= Math.min(4, n); c++) { var w = Math.min(wide / c - (it.multi ? 98 : 66), room(c) * ratio); if (w > bestS + 1) { bestS = w; best = c; } }
      if (!fixed) list.style.setProperty('--ts-c', String(best));
      list.style.setProperty('--ts-pich', Math.round(Math.max(84, Math.min(420, room(best)))) + 'px');
    }
    window.addEventListener('resize', function () { if (app) fitPics(); });
    function seedOf(it) { return (T.seed || 'seed') + ''; }
    function setAnswer(it, v) {
      if (isLocked(it)) return;
      answers[it.id] = v;
      delete checkNote[it.id];
      if (!preview) changed();
      paintCheck(it);
      if (all) later(it);
    }

    // The question's words, with the student's highlights.
    function drawWords(box, it) {
      box.innerHTML = '';
      var text = String(it.q), marks = hl[it.id] || [], gaps = QK(it) && /^(dropdown|dragwords|mixed)$/.test(it.kind);
      // formatted text (self-check-rich.js): drawn with its tags, the highlights laid over its words.
      // A sentence with blanks shows the lines before its first blank here; the rest is with the answers (question-kinds.js).
      if (gaps || (window.SCK_RICH && SCK_RICH.has(text))) {
        if (gaps) {
          box.classList.add('sck-rich');
          box.appendChild(QKINDS.lead(it));
          if (!box.textContent.trim() && !box.querySelector('img')) box.textContent = it.kind === 'dropdown' ? 'Choose the best answer in each box.' : it.kind === 'dragwords' ? 'Fill in each blank with a word from the word bank.' : 'Fill in every part.';
        } else SCK_RICH.into(box, text);
        if (!marks.length) return;
        var walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [], tn, pos = 0;
        while ((tn = walk.nextNode())) nodes.push(tn);
        nodes.forEach(function (node) {
          var s0 = pos, t = node.nodeValue, frag = document.createDocumentFragment(), k0 = 0;
          pos += t.length;
          var colorAt = function (k) { var c = ''; marks.forEach(function (m) { if (s0 + k >= m[0] && s0 + k < m[1]) c = m[2]; }); return c; };
          while (k0 < t.length) {
            var c0 = colorAt(k0), j0 = k0;
            while (j0 < t.length && colorAt(j0) === c0) j0++;
            frag.appendChild(c0 ? el('mark', 'sck-ts-hl ' + c0, t.slice(k0, j0)) : document.createTextNode(t.slice(k0, j0)));
            k0 = j0;
          }
          node.parentNode.replaceChild(frag, node);
        });
        return;
      }
      if (!marks.length) { box.appendChild(document.createTextNode(text)); return; }
      var color = new Array(text.length);
      marks.forEach(function (m) { for (var k = m[0]; k < m[1] && k < text.length; k++) color[k] = m[2]; });
      var k = 0;
      while (k < text.length) {
        var c = color[k], j = k;
        while (j < text.length && color[j] === c) j++;
        var part = text.slice(k, j);
        if (c) { var mk = el('mark', 'sck-ts-hl ' + c, part); box.appendChild(mk); } else box.appendChild(document.createTextNode(part));
        k = j;
      }
    }
    function offsetIn(box, node, off) {
      var r = document.createRange();
      r.setStart(box, 0);
      try { r.setEnd(node, off); } catch (e) { return -1; }
      return r.toString().length;
    }
    // Highlights outside the question's words (table heads and rows, captions, section names): kept as
    // character spans over the card's other text, under the key id + '@'.
    var HL_SKIP = '.sck-sp-mirror, .sck-ts-qtext, .sck-ts-outtag, .sck-ts-sr, .sck-ts-flagmark, button, select, textarea, input, canvas, .qk-tip, .qk-bankname, .qk-empty, .qk-video, .qk-gap, .sck-ts-checks, .drawpad, .sck-ts-count, .qt svg, .qt-watch, .qt-copy .val, .qt td.avg, .qx';
    function hlNodes(art) {
      var walk = document.createTreeWalker(art, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentNode.closest(HL_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), out = [], n;
      while ((n = walk.nextNode())) out.push(n);
      return out;
    }
    function hlPos(nodes, node, off) {
      if (node.nodeType !== 3) {
        // a point between elements: the first of our text nodes at or after it
        var r = document.createRange(); r.setStart(node, off);
        var acc0 = 0;
        for (var k = 0; k < nodes.length; k++) { if (r.comparePoint(nodes[k], 0) >= 0) return acc0; acc0 += nodes[k].nodeValue.length; }
        return acc0;
      }
      var acc = 0;
      for (var j = 0; j < nodes.length; j++) { if (nodes[j] === node) return acc + off; acc += nodes[j].nodeValue.length; }
      return -1;
    }
    function hlPaintArea(art, it) {
      Array.prototype.forEach.call(art.querySelectorAll('mark.sck-ts-hl.area'), function (m) { var t = document.createTextNode(m.textContent); m.parentNode.replaceChild(t, m); });
      art.normalize();
      var marks = hl[it.id + '@'] || [];
      if (!marks.length) return;
      var pos = 0;
      hlNodes(art).forEach(function (node) {
        var s0 = pos, t = node.nodeValue, frag = document.createDocumentFragment(), k0 = 0, any = false;
        pos += t.length;
        var colorAt = function (k) { var c = ''; marks.forEach(function (m) { if (s0 + k >= m[0] && s0 + k < m[1]) c = m[2]; }); return c; };
        while (k0 < t.length) {
          var c0 = colorAt(k0), j0 = k0;
          while (j0 < t.length && colorAt(j0) === c0) j0++;
          if (c0) any = true;
          frag.appendChild(c0 ? el('mark', 'sck-ts-hl area ' + c0, t.slice(k0, j0)) : document.createTextNode(t.slice(k0, j0)));
          k0 = j0;
        }
        if (any) node.parentNode.replaceChild(frag, node);
      });
    }
    function hlMerge(list, from, to) {
      if (hlColor !== 'erase') { list.push([from, to, hlColor]); return list; }
      var out = [];
      list.forEach(function (m) {
        if (m[1] <= from || m[0] >= to) { out.push(m); return; }
        if (m[0] < from) out.push([m[0], from, m[2]]);
        if (m[1] > to) out.push([to, m[1], m[2]]);
      });
      return out;
    }
    function highlightSelection() {
      if (tool !== 'hl') return;
      var sel = window.getSelection();
      if (all && sel && sel.anchorNode) useAt(sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentNode);
      var art = artNow(), box = art && art.querySelector('.sck-ts-qtext'), it = items[cur];
      if (!sel || sel.isCollapsed || !art || !it) return;
      if (box && box.contains(sel.anchorNode) && box.contains(sel.focusNode)) {
        var a = offsetIn(box, sel.anchorNode, sel.anchorOffset), b = offsetIn(box, sel.focusNode, sel.focusOffset);
        if (a < 0 || b < 0 || a === b) return;
        hl[it.id] = hlMerge((hl[it.id] || []).slice(), Math.min(a, b), Math.max(a, b)).slice(-40);
        sel.removeAllRanges();
        drawWords(box, it);
        changed();
        return;
      }
      if (!art.contains(sel.anchorNode) || !art.contains(sel.focusNode)) return;
      var nodes = hlNodes(art), a2 = hlPos(nodes, sel.anchorNode, sel.anchorOffset), b2 = hlPos(nodes, sel.focusNode, sel.focusOffset);
      if (a2 < 0 || b2 < 0 || a2 === b2) return;
      var key = it.id + '@';
      hl[key] = hlMerge((hl[key] || []).slice(), Math.min(a2, b2), Math.max(a2, b2)).slice(-60);
      sel.removeAllRanges();
      hlPaintArea(art, it);
      changed();
    }
    document.addEventListener('mouseup', function () { if (tool === 'hl') setTimeout(highlightSelection, 0); });
    document.addEventListener('keyup', function (e) { if (tool === 'hl' && e.shiftKey) highlightSelection(); });

    // Each student's own question order, mixed only within a section (as Class Pass does it, SelfCheckRules.gs):
    // the preview mixes them itself, anew each time.
    function mixSections() {
      var out = [], run = [], curS = '';
      var flush = function () { out = out.concat(shuffled(run, T.seed + '|' + (run[0] ? run[0].id : ''))); run = []; };
      items.forEach(function (it, i) { var sct = it.section || curS; if (i && sct !== curS) flush(); curS = sct; run.push(it); });
      flush();
      items = window.QTABLES ? QTABLES.after(out) : out; cur = 0;
    }
    function choiceOrder(it) {
      // Choices taken away for this student (fewer answer choices) never show; their numbers stay.
      var order = it.choices.map(function (c, k) { return k + 1; }).filter(function (n) { return !it.choices[n - 1].gone; });
      if (it.kind !== 'choice' || !T.shuffleChoices) return order;
      return shuffled(order, (T.seed || '') + '|' + it.id);
    }
    function picks(it) { return String(answers[it.id] || '').split(/[\s,]+/).filter(Boolean).map(Number); }
    var RENDER = {
      choice: function (it, area) {
        if (it.areas && it.img && window.QKINDS) {   // click the picture (SelfCheckAreas.gs)
          area.appendChild(el('p', 'sck-ts-hint', 'Click every right area. Click it again to take it back.'));
          var xo = function () { return cross[it.id] || []; };
          var pic = QKINDS.areas(it, {
            is: function (n) { return picks(it).indexOf(n) !== -1; }, out: function (n) { return xo().indexOf(n) !== -1; }, shut: function () { return submitted || isLocked(it); },
            pick: function (n) {
              var had = picks(it), k = had.indexOf(n), rest = had.filter(function (x) { return x !== n; });
              if (tool === 'cross') {
                if (xo().indexOf(n) === -1) { cross[it.id] = xo().concat([n]); if (k !== -1) setAnswer(it, rest.join(',')); } else cross[it.id] = xo().filter(function (x) { return x !== n; });
                changed(); pic.paint(); paintCheck(it);
                return;
              }
              cross[it.id] = xo().filter(function (x) { return x !== n; });
              setAnswer(it, (k === -1 ? had.concat([n]) : rest).sort(function (x, y) { return x - y; }).join(','));
              pic.paint(); paintCheck(it);
            }
          });
          pic.setAttribute('role', 'group'); pic.setAttribute('aria-labelledby', qId(it));
          area.appendChild(pic);
          return;
        }
        var multi = !!it.multi, list = el('div', 'sck-ts-choices' + (it.choices.every(function (c) { return c.img; }) ? ' pics' : '') + (Number(it.cols) > 1 ? ' cols' : ''));
        if (Number(it.cols)) list.style.setProperty('--ts-c', String(it.cols));
        list.setAttribute('role', multi ? 'group' : 'radiogroup');
        list.setAttribute('aria-labelledby', qId(it));
        if (multi) area.appendChild(el('p', 'sck-ts-hint', 'Select all that apply.'));
        var order = choiceOrder(it), xs = cross[it.id] || [];
        order.forEach(function (n, pos) {
          var c = it.choices[n - 1], b = el('button', 'sck-ts-choice');
          b.type = 'button';
          b.setAttribute('role', multi ? 'checkbox' : 'radio');
          var on = picks(it).indexOf(n) !== -1, out = xs.indexOf(n) !== -1;
          b.setAttribute('aria-checked', on ? 'true' : 'false');
          if (out) b.classList.add('out');
          // Select all: a checkbox before the letter, so it never looks like a pick-one question.
          if (multi) { var bx = el('span', 'sck-ts-box'); bx.innerHTML = ICON.check; b.appendChild(bx); }
          b.appendChild(el('span', 'sck-ts-letter', LETTERS[pos] || String(pos + 1)));
          var body = el('span', 'sck-ts-ctext');
          var mark = (hl[it.id + '#' + n] || [])[0];
          if (mark) body.classList.add('hl', 'hl-' + mark[2]);
          if (c.img) { var im = el('img'); im.src = c.img; im.alt = c.t || 'Choice ' + LETTERS[pos]; body.appendChild(im); }
          if (c.t) body.appendChild(el('span', null, c.t));
          b.appendChild(body);
          if (out) { var o = el('span', 'sck-ts-outtag', 'crossed out'); b.appendChild(o); b.setAttribute('aria-description', 'crossed out'); }
          b.addEventListener('click', function () {
            if (tool === 'hl') {
              // The highlighter marks a whole choice (click again, or use the eraser, to take it off).
              var key = it.id + '#' + n, had = hl[key] && hl[key][0];
              if (hlColor === 'erase' || (had && had[2] === hlColor)) delete hl[key]; else hl[key] = [[0, 1, hlColor]];
              changed(); redraw();
              return;
            }
            if (tool === 'cross') {
              var l = (cross[it.id] || []).slice(), k = l.indexOf(n);
              if (k === -1) { l.push(n); var p = picks(it).filter(function (x) { return x !== n; }); answers[it.id] = p.join(','); } else l.splice(k, 1);
              cross[it.id] = l;
              changed(); redraw();
              return;
            }
            if (out) { var l2 = (cross[it.id] || []).filter(function (x) { return x !== n; }); cross[it.id] = l2; }
            var cur2 = picks(it);
            if (multi) { var i = cur2.indexOf(n); if (i === -1) cur2.push(n); else cur2.splice(i, 1); cur2.sort(function (x, y) { return x - y; }); setAnswer(it, cur2.join(',')); }
            else setAnswer(it, String(n));
            redraw();
            var again = area && area.querySelectorAll('.sck-ts-choice')[pos];
            if (again) again.focus();
          });
          list.appendChild(b);
        });
        list.addEventListener('keydown', function (e) {
          if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
          var bs = Array.prototype.slice.call(list.querySelectorAll('.sck-ts-choice')), k = bs.indexOf(document.activeElement);
          if (k === -1) return;
          e.preventDefault();
          var j = (k + (/Up|Left/.test(e.key) ? -1 : 1) + bs.length) % bs.length;
          bs[j].focus();
        });
        area.appendChild(list);
      },
      truefalse: function (it, area) {
        var list = el('div', 'sck-ts-tf');
        list.setAttribute('role', 'radiogroup');
        list.setAttribute('aria-labelledby', qId(it));
        ['True', 'False'].forEach(function (w, k) {
          var b = el('button', 'sck-ts-choice tf');
          b.type = 'button'; b.setAttribute('role', 'radio');
          var on = String(answers[it.id] || '') === String(k + 1);
          b.setAttribute('aria-checked', on ? 'true' : 'false');
          b.appendChild(el('span', 'sck-ts-letter', w.charAt(0)));
          b.appendChild(el('span', 'sck-ts-ctext', w));
          b.addEventListener('click', function () { setAnswer(it, String(k + 1)); redraw(); var again = area && area.querySelectorAll('.sck-ts-choice')[k]; if (again) again.focus(); });
          list.appendChild(b);
        });
        area.appendChild(list);
      },
      grid: function (it, area) {
        var t = el('table', 'sck-ts-grid'), hr = el('tr'), now0 = String(answers[it.id] || '').split(',');
        hr.appendChild(el('th', null, ''));
        it.choices.forEach(function (c) { var th = el('th', null, c.t); th.scope = 'col'; hr.appendChild(th); });
        var thead = el('thead'); thead.appendChild(hr); t.appendChild(thead);
        var tb = el('tbody');
        it.grid.forEach(function (rowText, r) {
          var tr = el('tr'), th = el('th', null, rowText);
          th.scope = 'row'; th.id = qId(it) + 'G' + r;
          tr.appendChild(th);
          it.choices.forEach(function (c, j) {
            var td = el('td'), lab = el('label'), inp = el('input');
            inp.type = 'radio'; inp.name = qId(it) + 'Grid' + r; inp.value = String(j + 1);
            inp.checked = now0[r] === String(j + 1);
            inp.setAttribute('aria-label', rowText + ': ' + c.t);
            inp.addEventListener('change', function () {
              var v = String(answers[it.id] || '').split(',');
              while (v.length < it.grid.length) v.push('');
              v[r] = inp.value;
              setAnswer(it, v.join(','));
            });
            lab.appendChild(inp);
            td.appendChild(lab);
            tr.appendChild(td);
          });
          tb.appendChild(tr);
        });
        t.appendChild(tb);
        area.appendChild(t);
      },
      short: function (it, area) {
        var inp = el('input', 'sck-ts-short');
        inp.type = 'text'; inp.autocomplete = 'off';
        if (it.numberQ) inp.inputMode = 'decimal';
        inp.value = answers[it.id] || '';
        inp.placeholder = 'Type your answer';
        inp.setAttribute('aria-labelledby', qId(it));
        inp.addEventListener('input', function () { setAnswer(it, inp.value); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nextPressed(); } });
        inp.spellcheck = false;
        area.appendChild(inp);
        if (!it.numberQ) spellHelp(inp);
      },
      typed: function (it, area) {
        var box = el('textarea', 'sck-ts-essay');
        box.rows = 6;
        box.value = answers[it.id] || '';
        box.placeholder = 'Type your answer here';
        box.spellcheck = false;
        box.setAttribute('aria-labelledby', qId(it));
        var count = el('div', 'sck-ts-count');
        var words = function () { var n = (box.value.trim().match(/\S+/g) || []).length; count.textContent = plural(n, 'word'); };
        box.addEventListener('input', function () { setAnswer(it, box.value); words(); });
        area.appendChild(box);
        area.appendChild(count);
        spellHelp(box);
        words();
        if (it.minSentences) area.appendChild(el('p', 'sck-ts-hint', 'Write at least ' + plural(it.minSentences, 'complete sentence') + '.'));
      }
    };
    // Matching, sort into groups, drag words, drag labels, put in order, mixed and dropdowns (question-kinds.js)
    if (window.QKINDS) QKINDS.kinds.forEach(function (k) {
      RENDER[k] = function (it, box) {
        return QKINDS.draw[k](it, box, tableCtx({
          get: function () { return String(answers[it.id] || ''); },
          set: function (v) { setAnswer(it, v); if (mag) setTimeout(magRefresh, 0); },
          readOnly: isLocked(it), marks: ckSame(it) && ckOf(it).marks || null, seed: seedOf(it), spell: spellHelp, say: say, big: bigPicture
        }));
      };
    });
    // SPELLING HELP (test-spell.js; Settings "Spelling help", on unless the teacher turns it off): the red line and
    // "Did you mean" on written answers. The browser's own spell check stays off either way (its suggestions need the
    // right-click menu, and with Spelling help off spelling counts).
    var spellWords = null;
    function spellHelp(box) {
      if (T.spell === false || !window.SckSpell || submitted) return;
      if (spellWords === null) spellWords = JSON.stringify(items, function (k, v) { return typeof v === 'string' && /^(data:|https?:)/.test(v) ? '' : v; });
      var u = (window.IS8ClassPass && IS8ClassPass.who && (IS8ClassPass.who() || {}).user) || {};
      // Kept words belong to the student signed in on this device (a Chromebook cart has many)
      SckSpell.attach(box, { extra: spellWords, who: u.first ? [u.first, u.lastInitial || '', u.period || ''].join('|') : '', host: root });
    }

    function bigPicture(src, alt) {
      var im = el('img', 'sck-ts-bigpic'); im.src = src; im.alt = alt || '';
      modal('Picture', im, [{ label: 'Close' }], { wide: true });
    }

    /* ---------------- tools ---------------- */
    function setTool(k) {
      tool = k;
      if (!bar) return;
      Array.prototype.forEach.call(bar.querySelectorAll('[data-tool="cross"],[data-tool="hl"],[data-tool="pad"]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tool') === k ? 'true' : 'false'); });
      app.classList.toggle('tool-cross', k === 'cross');
      app.classList.toggle('tool-hl', k === 'hl');
      app.classList.toggle('tool-pad', k === 'pad');
      help.innerHTML = '';
      help.hidden = !TOOL_HELP[k];
      if (!k) { padOff(); return; }
      help.appendChild(el('span', 'sck-ts-helptext', TOOL_HELP[k]));
      if (k === 'hl') {
        var sw = el('div', 'sck-ts-swatches');
        HL_COLORS.concat([['erase', 'Eraser']]).forEach(function (c) {
          var b = el('button', 'sck-ts-swatch ' + c[0]); b.type = 'button';
          b.setAttribute('aria-label', c[1]); b.title = c[1];
          b.setAttribute('aria-pressed', hlColor === c[0] ? 'true' : 'false');
          if (c[0] === 'erase') b.innerHTML = ICON.eraser;
          b.addEventListener('click', function () { hlColor = c[0]; setTool('hl'); });
          sw.appendChild(b);
        });
        help.appendChild(sw);
      }
      if (k === 'pad') {
        help.appendChild(DP.scratchBar(function () { return pads[items[cur].id]; }));   // the drawing pad's tools (assets/pad.js)
        var art = artNow();
        if (all) items.forEach(function (x) { if (blocks[x.id]) padFor(blocks[x.id].art, x); });
        else if (art) padFor(art, items[cur]);
      }
    }

    // The scratch pad: a drawing layer over the whole page below the toolbar, one drawing per question, kept while the page is open.
    // Points are kept from the page's middle, so a drawing stays by the question when the window is
    // resized. The bar, the bottom bar and the side arrows sit above it and still work.
    // All questions on one page: each card has its own layer, as big as the card (and the edge the page has over a question, so a
    // drawing stays where it was in either view).
    var padLayers = [];
    function padFor(art, it) {
      var p = pads[it.id] = pads[it.id] || { strokes: [] }, one = !all, words = art.querySelector('.sck-ts-qhead'), lead = one ? 0 : parseFloat(getComputedStyle(stage).paddingTop) || 0;
      padGone(one ? null : art);
      var cv = el('canvas', 'sck-ts-pad');
      cv.setAttribute('aria-hidden', 'true');
      var home = one ? qpane || app : art;   // beside a video, only the questions' side
      home.appendChild(cv);
      var ctx = cv.getContext('2d'), drawing = null, res = 1;
      function big() { return Number(opt.zoom) || 1; }   // one question: the layer is over the page, which isn't zoomed; a card's layer is zoomed with it
      DP.scratchReady(ctx);
      function size() {
        if (!cv.isConnected) return;
        var top = one ? stage.getBoundingClientRect().top - home.getBoundingClientRect().top + home.scrollTop : -lead, w = home.clientWidth, d = (window.devicePixelRatio || 1) * (one ? 1 : big());
        cv.style.height = '0';   // measured without itself, so it can get shorter again
        var h = one ? Math.max(home.scrollHeight, qpane ? home.clientHeight : window.innerHeight) - top : home.clientHeight + 2 * lead;
        cv.style.top = top + 'px';
        cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d));
        cv.style.width = w + 'px'; cv.style.height = h + 'px';
        res = d * (one ? big() : 1);
        p.draw();
      }
      p.draw = function () {
        if (!cv.isConnected) return;
        var r = cv.getBoundingClientRect(), h = words.getBoundingClientRect();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.setTransform(res, 0, 0, res, (h.left - r.left) / big() * res, (h.top - r.top) / big() * res);
        DP.scratchInk(ctx, p.strokes, 0);
      };
      function at(e) { var h = words.getBoundingClientRect(); return [(e.clientX - h.left) / big(), (e.clientY - h.top) / big()]; }
      cv.addEventListener('pointerdown', function (e) {
        if (tool !== 'pad' || e.button > 0) return;
        e.preventDefault();
        cv.setPointerCapture(e.pointerId);
        drawing = DP.scratchStroke(p, at(e));
        p.draw();
      });
      cv.addEventListener('pointermove', function (e) { if (!drawing) return; drawing.pts.push(at(e)); p.draw(); });
      ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drawing = null; }); });
      // the page can grow after it is drawn (pictures loading, the help bar opening)
      var ro = window.ResizeObserver ? new ResizeObserver(function () { size(); }) : null;
      if (ro) { ro.observe(home); if (one) ro.observe(stage); }
      padLayers.push({ cv: cv, ro: ro, art: art });
      size();
      p.size = size;
    }
    function padGone(art) {   // one card's layer, or every one
      padLayers = padLayers.filter(function (x) {
        if (art && x.art !== art) return true;
        if (x.ro) x.ro.disconnect();
        x.cv.remove();
        return false;
      });
    }
    function padOff() { /* drawings stay; the layer just stops taking clicks (CSS: .tool-pad) */ }
    window.addEventListener('pointerdown', function () { downAt = true; }, true);
    ['pointerup', 'pointercancel', 'dragend'].forEach(function (n) { window.addEventListener(n, function () { downAt = false; }, true); });
    window.addEventListener('resize', function () { Object.keys(pads).forEach(function (id) { if (pads[id].size) pads[id].size(); }); });

    // The line reader: a clear band across the screen with the rest shaded. Drag it from anywhere (the
    // handles at either side, or the shaded part), or use the arrow keys on a handle; plus and minus
    // change its height a half line at a time, down to one line. Its size follows the text size, so it
    // still fits one line when a student zooms in (Display).
    var line = null;
    function lineStep() {
      var q = stage && stage.querySelector('.sck-ts-qtext'), lh = 26;
      if (q) { var cs = getComputedStyle(q); lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.35 || 26; }
      return lh * (Number(opt.zoom) || 1);
    }
    function toggleLine() {
      var b = bar.querySelector('[data-tool="line"]');
      if (line) { line.wrap.parentNode.removeChild(line.wrap); window.removeEventListener('resize', line.fit); line = null; if (b) b.setAttribute('aria-pressed', 'false'); return; }
      if (b) b.setAttribute('aria-pressed', 'true');
      var wrap = el('div', 'sck-ts-line'), topS = el('div', 'sck-ts-shade top'), win = el('div', 'sck-ts-window'), botS = el('div', 'sck-ts-shade bottom');
      function gbtn(cls, text, label, icon) {
        var x0 = el('button', 'sck-ts-gripbtn' + (cls ? ' ' + cls : ''), text || null);
        x0.type = 'button'; x0.setAttribute('aria-label', label); x0.title = label;
        if (icon) x0.innerHTML = ICON[icon];
        return x0;
      }
      var gripL = el('div', 'sck-ts-grip left'), gripR = el('div', 'sck-ts-grip right');
      var glL = gbtn('move', '', 'Drag to move the line reader (or use the up and down arrow keys)', 'lines');
      var glR = gbtn('move', '', 'Drag to move the line reader (or use the up and down arrow keys)', 'lines');
      var minus = gbtn('', '-', 'Make the line reader shorter'), plus = gbtn('', '+', 'Make the line reader taller'), x = gbtn('', '', 'Close the line reader', 'cross');
      gripL.appendChild(glL);
      gripR.appendChild(glR); gripR.appendChild(minus); gripR.appendChild(plus); gripR.appendChild(x);
      win.appendChild(gripL); win.appendChild(gripR);
      wrap.appendChild(topS); wrap.appendChild(win); wrap.appendChild(botS);
      app.appendChild(wrap);
      line = { wrap: wrap, y: Math.round(window.innerHeight * 0.4), n: 1.5, h: 0 };
      function place() {
        line.h = Math.round(line.n * lineStep() + 8);
        line.y = Math.max(0, Math.min(window.innerHeight - line.h, line.y));
        topS.style.height = line.y + 'px';
        win.style.top = line.y + 'px'; win.style.height = line.h + 'px';
        botS.style.top = (line.y + line.h) + 'px';
        win.classList.toggle('slim', line.h < 40);
        minus.disabled = line.n <= 1;
      }
      line.place = place;
      line.fit = function () { var mid = line.y + line.h / 2; place(); line.y = Math.round(mid - line.h / 2); place(); };
      window.addEventListener('resize', line.fit);
      place();
      var drag = null;
      function down(e) {
        if (e.button > 0) return;
        var t = e.target.closest('.sck-ts-gripbtn');
        if (t && !t.classList.contains('move')) return;
        drag = { y0: e.clientY, top: line.y, moved: false, on: e.currentTarget };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
      function move(e) { if (!drag) return; if (Math.abs(e.clientY - drag.y0) > 3) drag.moved = true; line.y = drag.top + e.clientY - drag.y0; place(); }
      function up(e) {
        if (!drag) return;
        // a click on the shaded part (no drag) brings the band to that spot
        if (!drag.moved && drag.on.classList.contains('sck-ts-shade')) { line.y = Math.round(e.clientY - line.h / 2); place(); }
        drag = null;
      }
      [gripL, gripR, topS, botS].forEach(function (n) {
        n.addEventListener('pointerdown', down); n.addEventListener('pointermove', move);
        n.addEventListener('pointerup', up); n.addEventListener('pointercancel', function () { drag = null; });
      });
      [glL, glR].forEach(function (g) { g.addEventListener('keydown', function (e) { var st0 = Math.max(6, Math.round(lineStep() / 2)); if (e.key === 'ArrowUp') { line.y -= st0; place(); e.preventDefault(); } if (e.key === 'ArrowDown') { line.y += st0; place(); e.preventDefault(); } }); });
      minus.addEventListener('click', function () { var mid = line.y + line.h / 2; line.n = Math.max(1, line.n - 0.5); place(); line.y = Math.round(mid - line.h / 2); place(); });
      plus.addEventListener('click', function () { var mid = line.y + line.h / 2; line.n = Math.min(12, line.n + 0.5); place(); line.y = Math.round(mid - line.h / 2); place(); });
      x.addEventListener('click', toggleLine);
      glR.focus();
    }

    // The magnifier: a lens that follows the pointer over the question and shows it twice as big.
    var mag = null;
    function toggleMag() {
      var b = bar.querySelector('[data-tool="mag"]');
      if (mag) { mag.lens.parentNode.removeChild(mag.lens); stage.removeEventListener('pointermove', mag.move); stage.removeEventListener('pointerleave', mag.hide); mag = null; if (b) b.setAttribute('aria-pressed', 'false'); return; }
      if (b) b.setAttribute('aria-pressed', 'true');
      var lens = el('div', 'sck-ts-lens'), inner = el('div', 'sck-ts-lensin');
      lens.setAttribute('aria-hidden', 'true');
      lens.appendChild(inner);
      app.appendChild(lens);
      mag = { lens: lens, inner: inner, k: 2 };
      mag.move = function (e) {
        var art = all ? e.target.closest && e.target.closest('.sck-ts-q') || mag.art : artNow();
        if (!art) return;
        if (all && art !== mag.art) magRefresh(art);
        var r = art.getBoundingClientRect(), W = lens.offsetWidth, H = lens.offsetHeight;
        lens.style.visibility = 'visible';
        // centered on the pointer, so the big words sit right over the words they show
        var L = e.clientX - W / 2, Tp = e.clientY - H / 2;
        lens.style.left = L + 'px';
        lens.style.top = Tp + 'px';
        W = lens.clientWidth; H = lens.clientHeight;
        // Twice the size it shows on the screen, zoomed or not.
        var sc = mag.k * r.width / (art.offsetWidth || 1);
        inner.style.transform = 'scale(' + sc + ')';
        inner.style.left = (W / 2 - (e.clientX - r.left) * mag.k) + 'px';
        inner.style.top = (H / 2 - (e.clientY - r.top) * mag.k) + 'px';
      };
      mag.hide = function () { lens.style.visibility = 'hidden'; };
      stage.addEventListener('pointermove', mag.move);
      stage.addEventListener('pointerleave', mag.hide);
      mag.hide();
      magRefresh();
    }
    function magRefresh(over) {
      if (!mag) return;
      var art = mag.art = over && over.nodeType ? over : artNow();
      mag.inner.innerHTML = '';
      if (!art) return;
      var copy = art.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      Array.prototype.forEach.call(copy.querySelectorAll('canvas, iframe, video'), function (n) { n.parentNode.removeChild(n); });
      copy.style.boxSizing = 'border-box'; // the same width as the card, padding included, so the lens lines up
      copy.style.width = art.offsetWidth + 'px';
      copy.style.margin = '0';
      mag.inner.appendChild(copy);
    }

    // A small window that can be dragged by its title bar (the calculator, the reference sheet).
    function floating(cls, title, onClose) {
      var w = el('div', 'sck-ts-float ' + cls), h = el('div', 'sck-ts-floathead'), x = el('button', 'sck-ts-gripbtn');
      w.setAttribute('role', 'dialog');
      w.setAttribute('aria-label', title);
      h.appendChild(el('span', null, title));
      x.type = 'button'; x.innerHTML = ICON.cross; x.setAttribute('aria-label', 'Close ' + title.toLowerCase());
      x.addEventListener('click', onClose);
      h.appendChild(x);
      w.appendChild(h);
      var drag = null;
      h.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; var r = w.getBoundingClientRect(); drag = { x: e.clientX - r.left, y: e.clientY - r.top }; h.setPointerCapture(e.pointerId); });
      h.addEventListener('pointermove', function (e) {
        if (!drag) return;
        w.style.left = Math.max(0, Math.min(window.innerWidth - 80, e.clientX - drag.x)) + 'px';
        w.style.top = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - drag.y)) + 'px';
        w.style.right = 'auto';
      });
      h.addEventListener('pointerup', function () { drag = null; });
      app.appendChild(w);
      return w;
    }

    var calc = null;
    function toggleCalc() {
      var b = bar.querySelector('[data-tool="calc"]');
      if (calc) { calc.parentNode.removeChild(calc); calc = null; if (b) b.setAttribute('aria-pressed', 'false'); return; }
      if (b) b.setAttribute('aria-pressed', 'true');
      calc = floating('calc' + (T.calc === 'Scientific' ? ' sci' : ''), (T.calc === 'Scientific' ? 'Scientific' : 'Basic') + ' calculator', toggleCalc);
      var sci = T.calc === 'Scientific', expr = '', shown = el('div', 'sck-ts-cdisp'), line2 = el('div', 'sck-ts-cexpr');
      shown.setAttribute('role', 'status');
      shown.textContent = '0';
      calc.appendChild(line2); calc.appendChild(shown);
      var keys = el('div', 'sck-ts-ckeys' + (sci ? ' sci' : ''));
      // Five rows of four (the basic keys); a scientific calculator has two more keys at the left of each row.
      var basic = [['C', 'del', '(', ')'], ['7', '8', '9', '/'], ['4', '5', '6', '*'], ['1', '2', '3', '-'], ['0', '.', '=', '+']];
      var more = [['sin', 'cos'], ['tan', 'π'], ['log', 'ln'], ['sqrt', 'x²'], ['^', '+/-']], layout = [];
      basic.forEach(function (row, k) { layout = layout.concat(sci ? more[k] : [], row); });
      var labels = { '/': '÷', '*': '×', '-': '−', 'del': '⌫', 'sqrt': '√', '+/-': '±' };
      var names = { '/': 'divide', '*': 'times', '-': 'minus', '+': 'plus', 'del': 'delete', 'sqrt': 'square root', 'x²': 'squared', '^': 'to the power of', 'C': 'clear', '=': 'equals', '+/-': 'change sign', 'π': 'pi' };
      function show() { line2.textContent = expr; }
      function press(k) {
        if (k === 'C') { expr = ''; shown.textContent = '0'; }
        else if (k === 'del') expr = expr.slice(0, -1);
        else if (k === '=') { var v = calcValue(expr); shown.textContent = v; if (!/^(Error|Too)/.test(v)) expr = v; }
        else if (k === '+/-') expr = /^-/.test(expr) ? expr.slice(1) : '-' + expr;
        else if (k === 'x²') expr += '^2';
        else if (/^(sin|cos|tan|log|ln|sqrt)$/.test(k)) expr += k + '(';
        else expr += k;
        show();
      }
      layout.forEach(function (k) {
        var kb = el('button', 'sck-ts-ckey' + (k === '=' ? ' eq' : /^[\/*\-+^]$/.test(k) ? ' op' : ''), labels[k] || k);
        kb.type = 'button';
        if (names[k]) kb.setAttribute('aria-label', names[k]);
        kb.addEventListener('click', function () { press(k); });
        keys.appendChild(kb);
      });
      calc.appendChild(keys);
      if (sci) calc.appendChild(el('p', 'sck-ts-cnote', 'Angles are in degrees.'));
      calc.tabIndex = -1;
      calc.addEventListener('keydown', function (e) {
        var k = e.key;
        if (/^[0-9.+\-*\/^()]$/.test(k)) { press(k); e.preventDefault(); }
        else if (k === 'Enter' || k === '=') { press('='); e.preventDefault(); }
        else if (k === 'Backspace') { press('del'); e.preventDefault(); }
        else if (k === 'Escape') toggleCalc();
      });
      calc.focus();
    }

    var ref = null;
    function toggleRef() {
      var b = bar.querySelector('[data-tool="ref"]');
      if (ref) { ref.parentNode.removeChild(ref); ref = null; if (b) b.setAttribute('aria-pressed', 'false'); return; }
      if (b) b.setAttribute('aria-pressed', 'true');
      ref = floating('ref', 'Reference sheet', toggleRef);
      var box = el('div', 'sck-ts-refbody'), im = el('img');
      im.src = T.reference; im.alt = 'Reference sheet';
      im.addEventListener('click', function () { box.classList.toggle('big'); });
      box.appendChild(im);
      ref.appendChild(box);
      ref.appendChild(el('p', 'sck-ts-cnote', 'Click the sheet to make it bigger or smaller. Drag the title bar to move it.'));
    }

    // Display options: every choice changes the test at once, so students see it before they keep it.
    function optionsDialog() {
      var before = { contrast: opt.contrast || 'default', zoom: opt.zoom || 1 }, body = el('div', 'sck-ts-opts');
      function group(label, list, key, cls) {
        body.appendChild(el('p', 'sck-ts-optlbl', label));
        var row = el('div', 'sck-ts-optrow ' + cls);
        row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', label);
        list.forEach(function (o) {
          var b = el('button', 'sck-ts-opt ' + cls + '-' + String(o[0]).replace('.', '-'));
          b.type = 'button'; b.setAttribute('role', 'radio');
          if (key === 'contrast') b.appendChild(el('span', 'sck-ts-optaa', 'Aa'));
          b.appendChild(el('span', 'sck-ts-optname', o[1]));
          b.setAttribute('aria-checked', String(opt[key] || before[key]) === String(o[0]) ? 'true' : 'false');
          b.addEventListener('click', function () {
            opt[key] = key === 'zoom' ? Number(o[0]) : o[0];
            Array.prototype.forEach.call(row.children, function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
            applyOpt(); redraw();
          });
          row.appendChild(b);
        });
        body.appendChild(row);
      }
      group('Color contrast', CONTRASTS, 'contrast', 'con');
      group('Zoom', ZOOMS, 'zoom', 'zm');
      modal('Display options', body, [{ label: 'Undo changes', go: function () { opt = before; applyOpt(); redraw(); } }, { label: 'Done', cls: 'go', focus: true, go: function () { changed(); } }], { wide: true });
    }

    // Their own typing can be copied, cut, and pasted back; the questions can't (self-check/nocopy.js noCopyOwnTyping).
    var ownWords = '';
    function ownTyping(e) {
      var t = e.target, mine = /^(INPUT|TEXTAREA)$/.test(t.tagName || '') && (e.type === 'contextmenu' || t === document.activeElement);
      if (mine && /^(copy|cut)$/.test(e.type)) try { ownWords = t.value.slice(t.selectionStart, t.selectionEnd); } catch (x) { /* not a text box */ }
      return mine;
    }
    function blockCopyPaste() {
      if (embed) return;
      // Hide questions from Google Lens (Stop copying), as on the other assignment pages (self-check-rules.js)
      if (window.SCK_LENS && settings.hideFromLens === true && !preview) window.SCK_LENS({ el: el, root: app }, [app]);
      if (settings.blockCopy !== false) ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function (n) { app.addEventListener(n, function (e) { if (ownTyping(e) && n !== 'dragstart') return; e.preventDefault(); }); });
      if (settings.blockPaste !== false) ['paste', 'drop'].forEach(function (n) {
        app.addEventListener(n, function (e) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (n === 'paste' && ownWords && e.clipboardData && e.clipboardData.getData('text/plain').replace(/\r/g, '') === ownWords) return; e.preventDefault(); setStatus(W('Pasting is turned off for this assessment.'), 'warn'); } });
      });
    }

    /* ---------------- title and text, label a picture, draw (2026-12-19) ---------------- */
    // the words above are the card, and a graph students only look at (question-tables.js)
    RENDER.note = function (it, area) { return it.graph && window.QTABLES ? QTABLES.only(it, area, tableCtx({})) : null; };
    // Tables and graphs draw from other questions' answers (question-tables.js)
    function overFoot(box) {
      var z = Number(opt.zoom) || 1, foot = app && app.querySelector('.sck-ts-foot'), end = (box.closest('.sck-ts-q') || box).getBoundingClientRect().bottom + 12 * z;
      if (all) return end - (box.closest('.sck-ts-q') || box).getBoundingClientRect().top - roomTall();
      return qpane ? end + qpane.scrollTop - qpane.getBoundingClientRect().bottom : end + window.scrollY - (window.innerHeight - (foot ? foot.offsetHeight : 0));
    }
    function tableCtx(c) {
      c.answer = function (id) { return String(answers[id] || ''); };
      c.no = function (id) { for (var k = 0; k < items.length; k++) if (items[k].id === id) return qNo(k); return 0; };
      c.tint = function (id) { return QTABLES.tint(items, id); };
      c.over = function (box) { var it = items[cur]; return overFoot(box) + (checkEls && checkEls.res && !checkEls.res.textContent && !isLocked(it) ? 66 * (Number(opt.zoom) || 1) : 0); };
      c.zoom = function () { return Number(opt.zoom) || 1; };
      c.fits = true;
      return c;
    }
    // Label a picture: a box to type in on each spot of the picture (box 1, box 2 ...). Answer = "a | b | c".
    RENDER.boxes = function (it, area) {
      var bx = it.boxes || [], parts = String(answers[it.id] || '').split('|').map(function (x) { return x.trim(); });
      while (parts.length < bx.length) parts.push('');
      var put = function () { setAnswer(it, parts.slice(0, bx.length).join(' | ')); };
      var input = function (k, b) {
        var t = el('textarea', 'sck-ts-lbox');   // a textarea, so long words go on a second line; picture-labels.js sizes it
        t.rows = 1; t.maxLength = 80; t.value = parts[k] || ''; t.spellcheck = false; t.autocomplete = 'off';
        t.setAttribute('aria-label', 'Box ' + (k + 1) + (b.label && !/^Box \d+$/.test(b.label) ? ' (' + b.label + ')' : ''));
        t.placeholder = String(k + 1);
        t.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
        t.addEventListener('input', function () { if (/[\r\n]/.test(t.value)) t.value = t.value.replace(/\s*[\r\n]+\s*/g, ' '); parts[k] = t.value.replace(/\|/g, '/'); put(); });
        return t;
      };
      area.appendChild(el('p', 'sck-ts-hint', it.fill ? 'Fill in the boxes.' : 'Type a label in each box.'));
      if (it.img) {
        var wrap = el('div', 'sck-ts-lpic'), im = el('img');
        im.src = it.img; im.alt = it.imgCaption || 'Picture to label';
        wrap.appendChild(im);
        bx.forEach(function (b, k) {
          var t = input(k, b);
          t.style.left = b.x + '%'; t.style.top = b.y + '%'; t.style.width = b.w + '%'; t.style.height = b.h + '%';
          wrap.appendChild(t);
        });
        area.appendChild(wrap);
        if (window.PIC_LABELS) PIC_LABELS({ wrap: wrap, img: im, holder: area, nodes: Array.prototype.slice.call(wrap.querySelectorAll('.sck-ts-lbox')), boxes: bx, reserve: it.check || it.hint ? 374 : 270, minW: 56, minH: 30, cells: !!it.fill });
        if (it.imgCaption) area.appendChild(el('p', 'sck-ts-cap', it.imgCaption));
      } else {
        var list = el('div', 'sck-ts-llist');
        bx.forEach(function (b, k) { var row = el('label', 'sck-ts-lrow'); row.appendChild(el('b', null, String(k + 1))); row.appendChild(input(k, b)); list.appendChild(row); });
        area.appendChild(list);
      }
    };
    if (QX) Object.keys(QX.render).forEach(function (k) { RENDER[k] = QX.render[k]; });
    // DRAW (2026-12-22: the Self-Check drawing pad). assets/pad.js is made by the build from self-check/pad.js and assessments/pad-adapter.js:
    // the pad, its look and how it saves are there. Here: what it needs from this page.
    var drawEnding = false;   // submitting: the drawings are saved first
    var DP = window.TEST_PAD({
      el: el, modal: modal, preview: preview, embed: embed, ask: function (action, data) { return api.ask(action, data); }, id: function () { return A.id; }, att: function () { return st.att || 1; },
      busy: function () { return inflight || upflight; }, sending: function (on) { upflight = on; },
      gone: function () { return !app || submitted && !drawEnding; },
      closed: function () { var it = items[cur]; return submitted && !drawEnding || !!it && it.kind === 'draw' && isLocked(it); },
      saved: function (qid, link) { answers[qid] = link; if (all) items.forEach(function (x) { if (x.id === qid) later(x); }); },
      paused: function () { showPaused(); },
      over: overFoot,
      zoom: function () { return Number(opt.zoom) || 1; }, help: function () { return help; },
      // on a Test with copying blocked, a download would be a copy of the question's picture
      canDownload: function () { return T.label === 'Classwork' || settings.blockCopy === false; }
    });
    RENDER.draw = function (it, box) { return DP.show(it, box, answers[it.id] || '', qNo(cur)); };
    function drawWaiting() { return DP.waiting(); }
    function drawSaveAll() { DP.saveAll(); }

    /* ---------------- question list, review, submit ---------------- */
    function tile(it, k, onPick, big) {
      var t = el('button', 'sck-ts-tile' + (answered(it) ? ' done' : ' open') + (k === cur ? ' here' : '') + (big ? ' big' : ''));
      t.type = 'button';
      var lockedBack = T.noBack && k < cur;
      t.disabled = lockedBack;
      t.appendChild(el('b', null, isNote(it) ? 'i' : String(qNo(k))));
      if (big) t.appendChild(el('span', 'sck-ts-tq', plainQ(it.q).replace(/_{3,}/g, '___').slice(0, 90)));
      t.appendChild(el('span', 'sck-ts-tstate', isNote(it) ? 'Reading' : isLocked(it) && !viewing ? (chained() ? 'Right' : 'Right, locked') : answered(it) ? 'Answered' : 'Not answered'));
      if (bm[it.id]) { var f = el('i', 'sck-ts-tflag'); f.innerHTML = ICON.flag; t.appendChild(f); }
      t.setAttribute('aria-label', qName(k) + (isNote(it) ? '' : ', ' + (isLocked(it) && !viewing ? 'right and locked' : answered(it) ? 'answered' : 'not answered')) + (bm[it.id] ? ', bookmarked' : '') + (k === cur ? ', you are here' : ''));
      if (PROG) PROG.tile(it, t, viewing);
      if (LEVELS && !viewing && LEVELS.locked(it)) { t.classList.add('open'); t.querySelector('.sck-ts-tstate').textContent = 'Locked'; if (t.querySelector('.sck-tpleft')) t.querySelector('.sck-tpleft').remove(); t.setAttribute('aria-label', qName(k) + (chained() ? ', locked' : ', locked level')); if (chained()) { t.classList.add('sck-es-tile'); if (big) t.querySelector('.sck-ts-tq').textContent = ''; } }
      t.addEventListener('click', function () { onPick(k); });
      return t;
    }
    function legend() {
      var l = el('div', 'sck-ts-legend');
      var n = answeredCount();
      l.appendChild(el('span', 'done', plural(n, 'answered', 'answered')));
      l.appendChild(el('span', 'open', (qCount() - n) + ' not answered'));
      if (PROG) PROG.counts(l);
      var b = items.filter(function (it) { return bm[it.id]; }).length;
      if (b) l.appendChild(el('span', 'flag', plural(b, 'bookmarked', 'bookmarked')));
      return l;
    }
    function questionList() {
      var body = el('div');
      body.appendChild(legend());
      var g = el('div', 'sck-ts-tiles');
      var m = null;
      items.forEach(function (it, k) { g.appendChild(tile(it, k, function (j) { m.close(); go(j); })); });
      if (PROG) PROG.heads(g);
      body.appendChild(g);
      var btns = [{ label: 'Close' }];
      if (A.part2 && !embed) btns.push({ label: 'Questions in the video', go: toVideo });
      if (!T.noBack && !viewing) btns.push({ label: 'Review all answers', cls: 'go', go: showReview });
      m = modal(fixing ? 'Questions to fix' : 'Questions', body, btns, { wide: true, focus: g.querySelector('.here') });
    }
    function showReview() {
      setTool('');
      if (mag) toggleMag();
      padGone();
      stage.innerHTML = ''; area = null; view = null; checkEls = null; blocks = {};
      paintTool();
      stage.classList.remove('wide');
      if (speaking) stopReading();
      backBtns.concat(nextBtns).forEach(function (b) { b.hidden = true; });
      qBtn.querySelector('.sck-ts-lbl').textContent = 'Review your answers';
      // The tools work on a question, so they step aside on the review screen.
      bar.classList.add('reviewing');
      if (calc) toggleCalc();
      var box = el('section', 'sck-ts-review');
      box.appendChild(el('h2', null, 'Review your answers'));
      box.appendChild(el('p', null, 'Check every question before you submit. Click a question to go back to it.'));
      box.appendChild(legend());
      var g = el('div', 'sck-ts-tiles big');
      items.forEach(function (it, k) { g.appendChild(tile(it, k, function (j) { backBtns.concat(nextBtns).forEach(function (b) { b.hidden = false; }); cur = -1; go(j); }, true)); });
      if (PROG) PROG.heads(g);
      box.appendChild(g);
      var row = el('div', 'sck-ts-revbtns');
      var back = button('Back to the questions', 'soft', 'back'), sub = button(preview ? 'Submit (preview)' : fixing ? 'Submit my fixes' : W('Submit assessment'), 'go');
      back.addEventListener('click', function () { backBtns.concat(nextBtns).forEach(function (b) { b.hidden = false; }); var k = cur; cur = -1; go(Math.max(0, k)); });
      sub.addEventListener('click', submitDialog);
      row.appendChild(back); row.appendChild(sub);
      box.appendChild(row);
      stage.appendChild(box);
      var h = box.querySelector('h2'); h.tabIndex = -1; h.focus();
    }
    function submitDialog() {
      var n = answeredCount(), left = qCount() - n, body = el('div');
      if (left) { var w = el('p', 'sck-ts-mwarn'); w.innerHTML = ICON.warn; w.appendChild(el('span', null, plural(left, 'question is', 'questions are').replace(/^(\d+) question is/, '$1 question is') + ' not answered.')); body.appendChild(w); }
      body.appendChild(el('p', null, 'You answered ' + n + ' of ' + qCount() + ' questions. ' + (fixing ? 'Your score is updated when you submit, and it can only go up.' : T.label === 'Classwork' ? '' : 'Once you submit, you can\'t change your answers.')));
      var btns = [{ label: 'Cancel' }];
      var first = -1; items.forEach(function (it, k) { if (first === -1 && !answered(it)) first = k; });
      var esc = LEVELS && LEVELS.turnIn && LEVELS.turnIn();   // an Escape Room says how many locks are still closed
      if (esc) { first = esc.at; body.insertBefore(el('p', 'sck-es-left', esc.words), body.firstChild); }
      if (first !== -1 && !(T.noBack && first < cur)) btns.push({ label: 'Go to question ' + qNo(first), cls: esc ? 'go' : undefined, go: function () { nextBtns.forEach(function (b) { b.hidden = false; }); cur = -1; go(first); } });   // (the review screen hid Next)
      btns.push({ label: esc && esc.at !== -1 ? 'Turn it in anyway' : 'Submit', cls: esc && esc.at !== -1 ? 'soft' : 'go', go: function () { submit(false); } });
      modal(esc ? esc.title : fixing ? 'Submit your fixes?' : W('Submit your assessment?'), body, btns, { alert: true });
    }
    function submit(auto) {
      if (submitted) return;
      if (window.QKINDS && QKINDS.shutHere) QKINDS.shutHere();
      submitted = submitting = true; notIn = false;
      if (SAY) SAY.stop();
      stopClock();
      clearTimeout(saveTimer);
      clearTimeout(checkTimer); checking = '';
      setStatus(fixing ? 'Submitting your fixes...' : W(auto ? 'Time is up. Submitting your assessment...' : 'Submitting your assessment...'), '');
      // every drawing first. When one can't be saved, a student who pressed Submit keeps the page; when time is up it goes in without it.
      // Pictures and drawings share one wait. Under a time limit it stops when the time runs out, then starts once more by itself (tick):
      // 40 seconds more at most, so the turn-in is there inside the minute the sheet still takes it.
      drawEnding = true;
      var until = Date.now() + (auto ? 40000 : endAt && !fixing ? Math.min(60000, Math.max(0, endAt - now()) + 200) : 60000);
      (QX ? QX.flush : function (ms, then) { then(true); })(until - Date.now(), function (picOk) {
      DP.flush(Math.max(0, until - Date.now()), function (ok) {
        drawEnding = false;
        ok = ok && picOk;
        if (!app || !submitting) return;   // paused or closed meanwhile
        if (ok || auto) { send0(); return; }
        submitted = submitting = false;
        if (endAt) { clockTimer = setInterval(tick, 1000); tick(); }
        if (submitted) return;   // time ran out meanwhile
        notIn = true;
        setStatus('Not submitted yet: your ' + (picOk ? 'drawing' : 'picture') + ' hasn\'t saved. Keep this page open and press Submit again in a minute.', 'warn');
        saveNow();   // submitting stopped the save of an answer picked just before
      });
      });
      // A save or a check on its way goes first, for 30 seconds at most, and never more than 5 past the end of a time limit (the sheet
      // keeps the turn-in even when that older save lands after it: scTsWrite).
      function send0() {
        var t0 = Date.now(), data = null, words = statusEl ? statusEl.textContent : '';
        (function turn() {
          if (!submitting) return;   // that save said the work is in, paused or closed: another screen is up
          if ((inflight || upflight || leaving) && Date.now() - t0 < 30000 && !(endAt && !fixing && now() > endAt + 5000)) { setTimeout(turn, 100); return; }
          if (Date.now() - t0 > 90) setStatus(words, '');
          send();
        })();
        function send() {
          if (!submitting) return;
          if (!data || !auto) data = payload();   // words typed while it was trying again go along
          api.ask('checkTestSubmit', data).then(function (r) {
            if (!submitting) return;
            if (r && r.ok) finished(r, auto);
            else if (r && (r.error === 'done' || r.error === 'closed')) reopen(r.message);
            else if (r && r.error === 'paused') showPaused();
            else again();
          }, again);
        }
        function again() {
          if (!submitting) return;
          setStatus('Couldn\'t submit yet. Your answers are still here. Trying again...', 'warn');
          showOffline(true);
          keepNow();
          setTimeout(send, 6000);
        }
      }
    }
    function finished(r, auto) {
      submitted = true; submitting = false;
      stopClock();
      leaveFull();
      if (DISP) DISP.got(r.dq);
      if (SESSION && !preview) SESSION.clear(keptKey());
      var out = !!(LEVELS && LEVELS.escaped && LEVELS.escaped());   // every lock is open
      if (fixing) { fixesIn(r, out); return; }
      showDone({ fresh: true, escaped: out, fix: r.fix, review: r.review, check: r.check, submitted: r.submitted, timeUp: r.timeUp || auto, again: r.again, againLater: r.againLater, classroom: r.classroom, preview: r.preview, bands: r.bands });
    }

    // FIXING MISSED QUESTIONS (Classwork, 2026-12-22): under the teacher's percent, the done screen offers the missed questions again.
    // The answers save to this round only; submitting keeps the better answer for each one, so the score never goes down.
    function fixesIn(r, out) {
      var was = T.review ? T.review.pct : T.fix && T.fix.pct;   // the percent their score showed
      setStatus('Getting your new score...', '');
      var show = function (d) { d.fixed = d.fresh = true; d.was = was; d.escaped = out; showDone(d); };
      // the whole assignment again, for the review of every question
      api.ask('checkOpen', { id: A.id }).then(function (o) {
        if (!o || !o.test) { fixing = false; T.fix = r.fix || null; show({ review: r.review, submitted: r.submitted, fix: r.fix, classroom: r.classroom }); return; }
        load(o); submitted = true;
        show({ review: T.review || r.review, submitted: st.sub || r.submitted, fix: T.fix, again: T.again, classroom: r.classroom });
      }, function () { fixing = false; T.fix = r.fix || null; show({ review: r.review, submitted: r.submitted, fix: r.fix, classroom: r.classroom }); });
    }
    function startFix(b, msg) {
      b.disabled = true; msg.textContent = 'Opening your missed questions...';
      startFull();
      api.ask('checkTestStart', { id: A.id, v: visit, fix: 1 }).then(function (r) {
        b.disabled = false;
        if (!r || !r.test || !r.test.fix || !r.test.fix.on || !(r.items || []).length) { msg.textContent = r && r.message ? r.message : 'These questions can\'t be opened right now. Reload the page and try again.'; leaveFull(); return; }
        load(r); cur = 0; submitted = false; hintOn = {}; savedAt = 0; dirty = false;
        showPlayer();
      }, function () { b.disabled = false; msg.textContent = api.problem(null); leaveFull(); });
    }

    /* ---------------- done, paused, exit ---------------- */
    function answerWords(it, a) {
      a = String(a || '').trim();
      if (!a) return 'No answer';
      if (it.kind === 'draw') return 'a drawing';
      var xw = QX && QX.words(it, a); if (xw) return xw;
      if (QK(it)) { var qw = QKINDS.words(it, a); return qw.indexOf('\n') === -1 ? qw : '\n' + qw; }
      if (it.kind === 'boxes') return a.split('|').map(function (x, k) { return (k + 1) + '. ' + (x.trim() || '(blank)'); }).join('  ');
      if (it.areas) return a.split(',').map(function (n) { return 'Area ' + n; }).join(', ');
      if (it.kind === 'choice') { var order = choiceOrder(it); return a.split(',').map(function (n) { var c = it.choices[Number(n) - 1]; var pos = order.indexOf(Number(n)); return c ? (LETTERS[pos] || '') + '. ' + (c.t || 'a picture') : ''; }).filter(Boolean).join('; '); }
      if (it.kind === 'truefalse') return a === '1' ? 'True' : a === '2' ? 'False' : a;
      if (it.kind === 'grid') return '\n' + a.split(',').map(function (n, k) { var c = it.choices[Number(n) - 1]; return (it.grid[k] || '') + ': ' + (c ? c.t : '(blank)'); }).join('\n');
      return a;
    }
    function rightWords(it, right) {
      if (!right) return '';
      if (QK(it)) { var qw = QKINDS.right(it, right); return qw.indexOf('\n') === -1 ? qw : '\n' + qw; }
      if (it.areas) return right.map(function (n) { return 'Area ' + n; }).join(', ');
      if (it.kind === 'choice') { var order = choiceOrder(it); return right.map(function (n) { var c = it.choices[n - 1]; return (LETTERS[order.indexOf(n)] || '') + '. ' + (c && c.t || 'a picture'); }).join('; '); }
      if (it.kind === 'truefalse') return right[0] === 1 ? 'True' : 'False';
      if (it.kind === 'grid') return '\n' + right.map(function (n, k) { return it.grid[k] + ': ' + (it.choices[n - 1] ? it.choices[n - 1].t : ''); }).join('\n');
      return '';
    }
    var MARK = { correct: ['✓', 'Correct'], partial: ['½', 'Partly right'], incorrect: ['✕', 'Not right'], blank: ['', 'Not answered'] };
    function showDone(d) {
      if (!preview) SCK_COVER.mark(A.id, 'd');
      if (window.QTABLES) QTABLES.reset();
      focusMode(false);
      if (line) toggleLine();
      app = null; area = null; stopClock();
      root.innerHTML = '';
      teacherBar();
      var box = el('section', 'sck-ts-done');
      var icon = el('div', 'sck-ts-doneicon'); icon.innerHTML = ICON.check; box.appendChild(d.escaped ? LEVELS.art() : icon);
      if (d.preview) leaveFull();
      box.appendChild(el('h1', null, d.preview ? 'Preview submitted' : d.fixed ? 'Your fixes are submitted' : W('Your assessment is submitted')));
      box.appendChild(el('p', 'sck-ts-who', A.title));
      if (!d.preview && SESSION && SESSION.outLink()) { var wl = el('p', 'sck-ts-who', whoLine()); wl.appendChild(SESSION.outLink()); box.appendChild(wl); }
      if (d.note) box.appendChild(el('p', 'sck-ts-msg', d.note));
      if (d.timeUp && !d.fixed) box.appendChild(el('p', 'sck-ts-msg', W('Time ran out, so your assessment was submitted with the answers you saved.')));
      if (d.submitted && !d.preview) box.appendChild(el('p', null, 'Submitted ' + api.stamp(d.submitted) + '.'));
      if (d.preview) box.appendChild(el('p', null, 'Preview: nothing was saved. This is what a student sees once scores show (' + whatWords(d.review && d.review.what || T.what) + ').'));
      var popped = screenFor(d, box);
      var rv = d.review, fix = !d.preview && d.fix && (d.fix.ids || []).length ? d.fix : null;
      if (rv) {
        var sc = el('div', 'sck-ts-score');
        sc.appendChild(el('span', 'sck-ts-scorelbl', d.fixed ? 'Your new score' : 'Your score'));
        sc.appendChild(el('b', null, api.num(rv.score) + ' / ' + rv.outOf));
        sc.appendChild(el('span', 'sck-ts-pct', rv.pct + '%'));
        box.appendChild(sc);
        if (rv.late) box.appendChild(el('p', 'sck-ts-was', ('You had ' + api.num(rv.late.onTime) + ' / ' + rv.outOf + ' at the due date and ' + api.num(rv.late.now) + ' / ' + rv.outOf + ' now. Points earned late lose ' + rv.late.off + '%, so your score is ' + api.num(rv.late.grade) + ' / ' + rv.outOf + '.').replace(/ \/ /g, '\u00a0/\u00a0')));
        else if (rv.way) box.appendChild(el('p', 'sck-ts-was', '85% right is full points on this one.'));
        if (d.fixed && d.was != null) box.appendChild(el('p', 'sck-ts-was', rv.pct > d.was ? 'It was ' + d.was + '% before.' : 'It stayed the same. Your better answers were kept.'));
        if (rv.waiting) box.appendChild(el('p', 'sck-ts-was', (rv.waiting === 1 ? '1 question is' : rv.waiting + ' questions are') + ' waiting for your teacher, so your score can go up.'));
        if (fix) box.appendChild(fixBox(fix));
        if (PROG) PROG.done(box, rv, d.fresh, popped);
        if (rv.items) box.appendChild(reviewList(rv));
      } else if (fix) {
        var sc2 = el('div', 'sck-ts-score');
        sc2.appendChild(el('span', 'sck-ts-scorelbl', d.fixed ? 'Your new score' : 'Your score'));
        sc2.appendChild(el('b', null, fix.pct + '%'));
        box.appendChild(sc2);
        box.appendChild(fixBox(fix));
      } else if (!d.preview) { box.appendChild(el('p', 'sck-ts-wait', 'Your teacher will share your score later.')); if (PROG) PROG.done(box, null); }
      // The preview's answer check: every question with the right answers, for the teacher only (students never get it).
      if (d.preview && d.check && d.check.items) {
        var ck = el('div', 'sck-ts-check');
        ck.appendChild(el('p', 'sck-ts-checknote', 'Only you see this: every question with its correct answer, to check your answer key.'));
        var ckBtn = button('Show every answer', 'soft');
        ckBtn.setAttribute('aria-expanded', 'false');
        var ckList = null;
        ckBtn.addEventListener('click', function () {
          if (!ckList) { ckList = reviewList(d.check, true); ckList.hidden = true; ck.appendChild(ckList); }
          var open = ckList.hidden;
          ckList.hidden = !open;
          ckBtn.textContent = open ? 'Hide the answers' : 'Show every answer';
          ckBtn.setAttribute('aria-expanded', String(open));
        });
        ck.appendChild(ckBtn);
        box.appendChild(ck);
      }
      if (!d.preview && !d.again && (d.againLater || T.againLater)) box.appendChild(el('p', 'sck-ts-gc', 'Your teacher may open a retake later. You\'ll see it here when they do.'));
      if (!d.preview) {
        var gc = el('p', 'sck-ts-gc');
        gc.appendChild(document.createTextNode(fix ? 'When you are done fixing, click Mark as done in ' : 'Now click Mark as done in '));
        var link = d.classroom || A.classroom || 'https://classroom.google.com/h';
        if (link) { var a = el('a', null, 'Google Classroom'); a.href = link; a.target = '_blank'; a.rel = 'noopener'; gc.appendChild(a); }
        else gc.appendChild(document.createTextNode('Google Classroom'));
        gc.appendChild(document.createTextNode('.'));
        box.appendChild(gc);
      }
      var row = el('div', 'sck-ts-startbtns');
      if (d.preview) {
        var again0 = button('Try the preview again', 'go');
        again0.addEventListener('click', function () { answers = {}; bm = {}; cross = {}; hl = {}; pads = {}; DP.reset(); if (QX) QX.reset(); cks = {}; checkNote = {}; previewN = {}; hintOn = {}; cur = 0; submitted = false; endAt = 0; if (PROG) { PROG.calm(); PROG.load(); } if (LEVELS) LEVELS.load(T.levels, false, T.escape && !embed); showStart(); });
        row.appendChild(again0);
      } else {
        var list2 = el('a', 'sck-ts-btn soft', 'Back to Google Classroom'); list2.href = d.classroom || A.classroom || 'https://classroom.google.com/h'; row.appendChild(list2);
        if (A.part2) row.appendChild(videoLink());
        if (T.view && items.length) row.appendChild(viewButton());
        if (d.again) {
          var re = button(W('Retake the assessment'), 'soft');
          re.addEventListener('click', function () {
            var nextAtt = (st.att || 1) + 1;
            modal(W('Retake the assessment?'), 'This starts attempt ' + nextAtt + ofAll(T.attempts || nextAtt) + ' with blank answers' + (T.minutes ? ' and a fresh clock of ' + plural(T.minutes, 'minute') : '') + '. Your new attempt becomes your grade.',
              [{ label: 'Not now' }, { label: 'Start attempt ' + nextAtt, cls: 'go', go: function () {
                re.disabled = true;
                api.ask('checkTestStart', { id: A.id, v: visit, again: true }).then(function (r) { if (r && r.test) { submitted = false; pads = {}; DP.reset(); if (QX) QX.reset(); load(r); startFull(); route(); } else { re.disabled = false; api.say(api.problem(r)); } }, function () { re.disabled = false; });
              } }]);
          });
          row.appendChild(re);
        }
      }
      box.appendChild(row);
      root.appendChild(box);
      var h = box.querySelector('h1'); h.tabIndex = -1; h.focus();
    }
    // The teacher's screen for this score (test-screens.js, the class website's /screens page). It waits while the score doesn't show, or while a question
    // still needs the teacher. Never holds the results up.
    function screenFor(d, box) {
      var rv = d.review;
      if (!window.SCK_SCREENS || !T.scr) return null;
      return SCK_SCREENS.after({ who: T.scr, id: A.id, att: d.preview ? 1 : st.att || 1, fresh: !!d.fresh || !!d.preview, preview: !!d.preview, waits: !rv || !!rv.waiting,
        score: rv && rv.score, outOf: rv && rv.outOf, pct: rv && !rv.late ? rv.pct : null, line: rv ? api.num(rv.score) + ' / ' + rv.outOf : '',
        words: d.preview ? 'Preview: this is what a student sees.' : d.fixed ? 'Your fixes are submitted.' : W('Your assessment is submitted.'),
        gone: function () { return !document.contains(box); },
        again: function (open) {
          var row = box.querySelector('.sck-ts-startbtns'), b = button('See my screen again', 'soft');
          b.addEventListener('click', open);
          if (row) row.appendChild(b);
        } });
    }
    // Back to the questions in the video (a Video Check with a second part)
    function videoLink() {
      var v = el('a', 'sck-ts-btn soft', 'Questions in the video');
      v.href = '/pass/test/video/?a=' + A.id + location.hash;
      return v;
    }
    // ...from a question: what was typed is saved first
    function toVideo() {
      var t0 = Date.now();
      (function turn() {
        if (!viewing && !preview && (dirty || inflight || upflight || checking)) {
          if (dirty && !inflight) saveNow();
          if (Date.now() - t0 > 20000) { setStatus('Not saved yet. Try again in a minute.', 'warn'); return; }
          setStatus('Saving...', ''); setTimeout(turn, 200); return;
        }
        location.assign(videoLink().href);
      })();
    }
    // VIEW MY WORK (Classwork, once it closed): every question as the student left it. Everything is locked and nothing is sent.
    function viewButton() {
      var b = button('View my work', 'go');
      b.addEventListener('click', function () { if (PROG) PROG.calm(); viewing = true; submitted = true; cur = 0; hintOn = {}; showPlayer(); });
      return b;
    }
    // How many to fix, and the button that opens them (a round already started goes on where it was)
    function fixBox(fix) {
      var b0 = el('div', 'sck-ts-fixbox'), n = fix.ids.length;
      b0.appendChild(el('b', null, 'You can fix ' + (n === 1 ? '1 missed question' : n + ' missed questions') + ' and raise your score.'));
      b0.appendChild(el('p', null, 'Scores under ' + (fix.at || 95) + '% can be fixed. A question you fix earns full credit, and your score can only go up.'));
      var msg = el('p', 'sck-ts-msg'), go0 = button(fix.on ? 'Keep fixing my missed questions' : 'Fix my missed questions', 'go', 'pen');
      msg.setAttribute('role', 'status');
      go0.addEventListener('click', function () {
        if (fixing && items.length) { startFull(); submitted = false; showPlayer(); return; }
        startFix(go0, msg);
      });
      b0.appendChild(go0); b0.appendChild(msg);
      return b0;
    }
    // The question by question review: rv = a review from the sheet (scTsReview). every: the preview's answer check, which
    // names the correct answer under every question, right or not.
    function reviewList(rv, every) {
      var list = el('ol', 'sck-ts-rlist');
      items.forEach(function (it, k) {
        var o = rv.items[it.id];
        if (!o || isNote(it)) return;
        var li = el('li', 'sck-ts-ritem ' + (o.unscored ? 'unscored' : o.waiting ? 'waiting' : o.status));
        var top = el('div', 'sck-ts-rtop');
        top.appendChild(el('b', 'sck-ts-rnum', String(qNo(k))));
        // no mark on one only the teacher reads, or hasn't scored yet: its words are at the end of the line
        var mk = MARK[o.status] || MARK.blank, his = o.unscored ? 'Read by your teacher' : o.waiting ? 'Waiting for your teacher' : '';
        var m = el('span', 'sck-ts-rmark', his ? '' : mk[0]); m.setAttribute('aria-label', his || mk[1]); top.appendChild(m);
        top.appendChild(el('span', 'sck-ts-rq', plainQ(it.q).replace(/_{3,}/g, '___')));
        top.appendChild(el('span', 'sck-ts-rpts', his || api.num(o.pts) + ' / ' + api.num(o.of)));
        li.appendChild(top);
        var table = window.QTABLES && QTABLES.is(it) && String(answers[it.id] || '').trim();
        li.appendChild(el('p', 'sck-ts-rans', 'Your answer: ' + (table ? '' : answerWords(it, answers[it.id]))));
        if (table) li.appendChild(QTABLES.show(it, answers[it.id], o.marks, function (id) { return answers[id] || ''; }));
        if (o.message) li.appendChild(el('p', 'sck-ts-rfb', o.message));
        if (QX) QX.told(li, o);
        var rw = rightWords(it, o.right) || every && o.rightText || '';
        if (rw && (every || o.status !== 'correct')) li.appendChild(el('p', 'sck-ts-rright', 'Correct answer: ' + rw));
        if (o.example && o.status !== 'correct') li.appendChild(el('p', 'sck-ts-rright', 'A strong answer: ' + o.example));
        if (o.explain) li.appendChild(el('p', 'sck-ts-rexp', o.explain));
        // The teacher's comment on this answer (the Results tab's Students and Questions views)
        if (o.note) li.appendChild(el('p', 'sck-ts-rnote', 'Your teacher: ' + o.note));
        if (DISP && !every && !preview) li.appendChild(DISP.line(it, o));
        list.appendChild(li);
      });
      return list;
    }
    function whatWords(w) { return w === 'score' ? 'the score only' : w === 'all' ? 'the score, feedback and correct answers' : 'the score and which questions they got right and missed'; }

    function showPaused(why) {
      focusMode(false);
      stopClock();
      submitted = submitting = false;
      clearTimeout(saveTimer);
      if (line) toggleLine();
      app = null; area = null; checking = ''; clearTimeout(checkTimer);
      root.innerHTML = '';
      var box = el('section', 'sck-ts-done paused');
      var icon = el('div', 'sck-ts-doneicon'); icon.innerHTML = ICON.lock; box.appendChild(icon);
      box.appendChild(el('h1', null, W('Your assessment is paused')));
      var w = why || st.why;
      box.appendChild(el('p', null, w === 'left' ? W('You left the assessment page too many times.') : w === 'sitting' ? W('This assessment has to be finished in one sitting, and it was opened again in a new page.') : W('Your teacher paused your assessment.')));
      box.appendChild(el('p', null, 'Ask your teacher to let you back in. Your answers are saved.'));
      var msg = el('p', 'sck-ts-msg'); msg.setAttribute('role', 'status'); box.appendChild(msg);
      var row = el('div', 'sck-ts-startbtns'), chk = button('Check again', 'go');
      chk.addEventListener('click', function () {
        chk.disabled = true; msg.textContent = 'Checking...';
        api.ask('checkTestStart', { id: A.id, v: visit }).then(function (r) {
          chk.disabled = false;
          if (!r || !r.test) { msg.textContent = api.problem(r); return; }
          load(r);
          if (st.paused) { msg.textContent = 'Still paused. Ask your teacher to let you back in.'; return; }
          startFull();
          route();
        }, function () { chk.disabled = false; msg.textContent = api.problem(null); });
      });
      row.appendChild(chk);
      box.appendChild(row);
      root.appendChild(box);
    }

    function exitPressed() {
      if (viewing) { viewing = false; submitted = false; if (st.sub) showDone({ review: T.review, submitted: st.sub, timeUp: st.timeUp, again: T.again }); else showStart(); return; }
      if (preview) { submitted = false; stopClock(); leaveFull(); showStart(); return; }
      var body = fixing ? 'Your fixes are saved, but your score changes only after you submit them. You can come back and finish later.' : T.oneSitting ? W('This assessment has to be finished in one sitting. If you leave now, your assessment pauses, and your teacher has to let you back in.') :
        endAt ? 'Your answers are saved, but the clock keeps running while you are away. You have ' + mmss((endAt - now()) / 1000) + ' left.' :
        'Your answers are saved. You can come back and finish it later.';
      modal(W('Leave the assessment?'), body, [{ label: W('Stay in the assessment'), cls: 'go', focus: true }, { label: 'Exit', cls: 'soft', go: function () {
        saveNow(); drawSaveAll();
        var t0 = Date.now(), leaving = function () { if (inflight || dirty || checking || Date.now() - t0 < 20000 && (upflight || drawWaiting() || QX && QX.waiting())) { setTimeout(leaving, 300); return; } leaveFull(); location.href = A.classroom || 'https://classroom.google.com/h'; };
        leaving();
      } }]);
    }

    /* ---------------- the teacher: live class view and release ---------------- */
    // Release (or hide) the scores, or open (or close) retakes; then(): draw the page again.
    function releaseScores(then) {
      var on = !T.released;
      var body = on ? 'Students who submitted will see ' + whatWords(T.what) + '. Grades in Google Classroom are returned to students too.' : 'Students will stop seeing their scores. Grades already returned in Google Classroom stay there.';
      modal(on ? 'Release scores?' : 'Hide scores again?', body, [{ label: 'Cancel' }, { label: on ? 'Release scores' : 'Hide scores', cls: 'go', go: function () {
        api.ask('checkTestRelease', { id: A.id, on: on }).then(function (r) {
          if (!r || !r.ok) { modal('Not changed', api.problem(r), [{ label: 'OK' }]); return; }
          T.released = r.released;
          then();
          if (r.classroom) modal('Scores released', 'Google Classroom: ' + r.classroom, [{ label: 'OK' }]);
        }, function () { modal('Not changed', api.problem(null), [{ label: 'OK' }]); });
      } }]);
    }
    function openRetakes(then) {
      var on = !T.retakesOpen;
      var body = on ? 'Every student who submitted' + (T.attempts >= UNLIMITED ? '' : ' and has an attempt left (' + plural(T.attempts, 'attempt') + ' in all)') + ' can start their next one now. Their new attempt becomes their grade.' :
        'Students can\'t start a new attempt until you open retakes again. Anyone already retaking keeps going.';
      modal(on ? 'Open retakes?' : 'Close retakes?', body, [{ label: 'Cancel' }, { label: on ? 'Open retakes' : 'Close retakes', cls: 'go', go: function () {
        api.ask('checkTestRetakes', { id: A.id, on: on }).then(function (r) {
          if (!r || !r.ok) { modal('Not changed', api.problem(r), [{ label: 'OK' }]); return; }
          T.retakesOpen = r.retakesOpen;
          then();
        }, function () { modal('Not changed', api.problem(null), [{ label: 'OK' }]); });
      } }]);
    }

    var liveTimer = 0;
    // The Live class view: three tabs. Students (where each one is, with their accommodations and the
    // teacher's buttons), Questions (how the class did on each one) and Written answers (read them, and
    // score the ones worth points).
    function liveView(tab) {
      focusMode(false);
      app = null; stopClock();
      root.innerHTML = '';
      var top = el('div', 'sck-ts-tbar');
      top.appendChild(el('span', 'sck-ts-ttag', 'Live class view'));
      var mid = el('span', 'sck-ts-tgrow');
      mid.appendChild(el('span', 'sck-ts-tnote', A.title));
      var chips = el('span', 'sck-ts-tchips'); mid.appendChild(chips);
      top.appendChild(mid);
      var back = button('Back to the preview', 'soft small', 'back');
      back.addEventListener('click', function () { clearTimeout(liveTimer); showStart(); });
      top.appendChild(back);
      var relB = null, rtB = null;
      if (T.when !== 'now') { relB = button('', 'small'); relB.addEventListener('click', function () { releaseScores(function () { paintTop(); pull(); }); }); top.appendChild(relB); }
      if (T.attempts > 1 && !T.retakeSelf) { rtB = button('', 'small soft'); rtB.addEventListener('click', function () { openRetakes(function () { paintTop(); pull(); }); }); top.appendChild(rtB); }
      function paintTop() {
        chips.innerHTML = ''; stateChips(chips);
        if (relB) { relB.querySelector('.sck-ts-lbl').textContent = T.released ? 'Hide scores again' : 'Release scores'; relB.classList.toggle('soft', !!T.released); }
        if (rtB) rtB.querySelector('.sck-ts-lbl').textContent = T.retakesOpen ? 'Close retakes' : 'Open retakes';
      }
      paintTop();
      if (!liveOnly) root.appendChild(top);

      var tabs = el('div', 'sck-ts-tabs'), which = tab || 'students';
      tabs.setAttribute('role', 'tablist');
      [['students', 'Students'], ['questions', 'Questions'], ['written', 'Written answers']].forEach(function (t0) {
        var b = el('button', 'sck-ts-tab', t0[1]);
        b.type = 'button'; b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', which === t0[0] ? 'true' : 'false');
        b.addEventListener('click', function () { which = t0[0]; Array.prototype.forEach.call(tabs.children, function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); draw(); });
        tabs.appendChild(b);
      });
      root.appendChild(tabs);
      var tools0 = el('div', 'sck-ts-livetools');
      var per = el('select'); per.setAttribute('aria-label', 'Period');
      var refresh = button('Refresh', 'soft small');
      var when = el('span', 'sck-ts-livewhen');
      tools0.appendChild(per); tools0.appendChild(refresh);
      var tellAll = button('Check GoGuardian', 'soft small', 'chat');
      tellAll.title = 'You wrote to the class in GoGuardian? This tells everyone who is working to look at it. It shows on their page with its next save.';
      tellAll.addEventListener('click', function () { tell(tellAll, { period: chosen }); });
      tools0.appendChild(tellAll); tools0.appendChild(when);
      function tell(b, to) {
        b.disabled = true;
        api.ask('checkTestTell', Object.assign({ id: A.id }, to)).then(function (r) {
          if (!r || !r.ok) { b.disabled = false; when.textContent = api.problem(r); return; }
          var l = b.querySelector('.sck-ts-lbl'), was = l.textContent; l.textContent = 'Told them';
          setTimeout(function () { l.textContent = was; b.disabled = false; }, 4000);
        }, function () { b.disabled = false; when.textContent = api.problem(null); });
      }
      root.appendChild(tools0);
      var sum = el('div', 'sck-ts-livesum'); root.appendChild(sum);
      var wrap = el('div', 'sck-ts-livewrap'); root.appendChild(wrap);
      var data = null, chosen = 'all', wq = '';
      per.addEventListener('change', function () { chosen = per.value; pull(); });
      refresh.addEventListener('click', pull);
      function pull() {
        clearTimeout(liveTimer);
        when.textContent = 'Loading...';
        api.ask('checkTestLive', { id: A.id, period: chosen }).then(function (r) {
          if (!r || !r.ok) { when.textContent = api.problem(r); return; }
          data = r;
          T.released = r.released; T.retakesOpen = r.retakesOpen; paintTop();
          var ps = []; r.rows.forEach(function (x) { if (ps.indexOf(String(x.period)) === -1) ps.push(String(x.period)); });
          per.innerHTML = '';
          [['all', 'All periods']].concat(ps.map(function (p) { return [p, /^\d+$/.test(p) ? 'Period ' + p : p === 'Test' ? 'Test class' : p]; })).forEach(function (o) { var x = el('option', null, o[1]); x.value = o[0]; per.appendChild(x); });
          per.value = ps.indexOf(chosen) !== -1 ? chosen : 'all';
          when.textContent = 'Updated ' + api.clock(Date.now()) + '. Refreshes every 20 seconds.';
          if (which !== 'written') draw();
          else if (!wrap.firstChild) draw();
          liveTimer = setTimeout(function () { if (root.contains(wrap) && which !== 'written') pull(); }, 20000);
        }, function () { when.textContent = api.problem(null); liveTimer = setTimeout(pull, 20000); });
      }
      function draw() {
        if (!data) return;
        sum.innerHTML = ''; wrap.innerHTML = '';
        if (which === 'questions') return drawQuestions();
        if (which === 'written') return drawWritten();
        drawStudents();
      }
      function attWords(x) { return x.att ? 'Attempt ' + x.att + ofAll(Math.max(x.att, data.attempts || 1)) : ''; }
      function drawStudents() {
        // Students who need the teacher first: paused, then working, then submitted, then not started.
        var RANK = { 'Paused': 0, 'On a break': 1, 'In progress': 1, 'Submitted': 2, 'Time ran out': 2, 'Not started': 3 };
        var rows = data.rows.filter(function (x) { return chosen === 'all' || String(x.period) === chosen; });
        rows.sort(function (x, y) { return ((x.status in RANK ? RANK[x.status] : 1) - (y.status in RANK ? RANK[y.status] : 1)) || String(x.period).localeCompare(String(y.period), undefined, { numeric: true }) || String(x.name).localeCompare(String(y.name)); });
        var n = { 'Not started': 0, 'In progress': 0, 'Paused': 0, 'Submitted': 0, 'Time ran out': 0, 'On a break': 0 };
        // his Test class is on the list but not in the counts, unless he picked it (or it is the only one)
        var real = chosen === 'all' && rows.some(function (x) { return x.period !== 'Test'; });
        rows.forEach(function (x) { if (x.status === 'Watching') x.status = 'In progress'; if (!real || x.period !== 'Test') n[x.status] = (n[x.status] || 0) + 1; });
        [['Not started', 'idle', 0], ['In progress', 'busy', n['On a break']], ['Paused', 'pause', 0], ['Submitted', 'sub', n['Time ran out']]].forEach(function (k) {
          var c = el('span', 'sck-ts-chip ' + k[1]);
          c.appendChild(el('b', null, String(n[k[0]] + k[2])));
          c.appendChild(document.createTextNode(' ' + k[0].toLowerCase()));
          sum.appendChild(c);
        });
        var t = el('table', 'sck-ts-live'), hr = el('tr');
        ['Student', 'Status', 'Question', 'Answered', 'Time left', 'Left the page', 'Score', ''].forEach(function (h) { var th = el('th', null, h); th.scope = 'col'; hr.appendChild(th); });
        var thead = el('thead'); thead.appendChild(hr); t.appendChild(thead);
        var tb = el('tbody');
        var selfRetake = data.retakeSelf || data.retakesOpen;
        rows.forEach(function (x) {
          var tr = el('tr');
          var who = el('th'); who.scope = 'row';
          who.appendChild(el('span', null, x.name || x.code));
          who.appendChild(el('span', 'sck-ts-per', /^\d+$/.test(String(x.period)) ? 'P' + x.period : String(x.period)));
          if (x.accom) { var ac = el('div', 'sck-ts-accom', x.accom); ac.title = 'Accommodations (the Accommodations button sets them for every assignment)'; who.appendChild(ac); }
          tr.appendChild(who);
          var stc = el('td'), chip = el('span', 'sck-ts-chip ' + ({ 'Not started': 'idle', 'In progress': 'busy', 'On a break': 'busy', 'Paused': 'pause', 'Submitted': 'sub', 'Time ran out': 'sub' })[x.status], x.status);
          stc.appendChild(chip);
          if (x.vd && x.status === 'In progress') stc.appendChild(el('div', 'sck-ts-why', x.vd.done || x.vd.second ? 'On the questions after the video' : 'Watching the video' + (x.vd.share != null ? ', ' + Math.round(x.vd.share * 100) + '%' : '')));
          if (x.why) stc.appendChild(el('div', 'sck-ts-why', x.why));
          if (data.attempts > 1 && x.att) stc.appendChild(el('div', 'sck-ts-why', attWords(x)));
          tr.appendChild(stc);
          tr.appendChild(el('td', null, x.on && x.status === 'In progress' ? x.on + ' of ' + data.count : ''));
          tr.appendChild(el('td', null, x.started || x.answered ? x.answered + ' / ' + data.count : ''));
          var tl = el('td', null, x.secsLeft != null ? mmss(x.secsLeft) : '');
          var extra = [];
          if (x.plus) extra.push('+' + x.plus + ' min added');
          if (x.brkMin) extra.push(plural(x.brkMin, 'minute') + ' on breaks');
          if (extra.length) tl.appendChild(el('div', 'sck-ts-why', extra.join(', ')));
          tr.appendChild(tl);
          var lf = el('td', x.left ? 'warn' : null, x.left ? plural(x.left, 'time') + (x.away ? ' (' + mmss(x.away) + ')' : '') : '');
          if (x.gg) lf.appendChild(el('div', 'sck-ts-why', 'GoGuardian button: ' + plural(x.gg, 'time') + ' (' + mmss(x.ggSecs) + ')'));
          if (x.win) lf.appendChild(el('div', 'sck-ts-why', 'Opened a link: ' + plural(x.win, 'time') + ' (' + mmss(x.winSecs) + ')'));
          tr.appendChild(lf);
          var scd = el('td');
          if (x.score != null) {
            scd.appendChild(el('b', null, api.num(x.score) + ' / ' + data.outOf));
            scd.appendChild(document.createTextNode(' ' + x.pct + '%'));
            if (x.band) scd.appendChild(el('span', 'sck-ts-band b' + x.bandN, x.band));
          }
          if (x.past && x.past.length) scd.appendChild(el('div', 'sck-ts-why', 'Earlier: ' + x.past.map(function (p) { return api.num(p.score); }).join(', ')));
          tr.appendChild(scd);
          var act = el('td', 'sck-ts-acts');
          var name = x.name || 'this student';
          if (x.status === 'Paused') act.appendChild(actBtn('Let back in', 'checkTestResume', x));
          var done = x.status === 'Submitted' || x.status === 'Time ran out';
          // Let retake: only when the student can't start one on their own right now.
          if (done && !x.vd && !(selfRetake && x.att < data.attempts)) act.appendChild(actBtn('Let retake', 'checkTestRetake', x,
            name + ' can take the assignment again now (attempt ' + (x.att + 1) + '). Their submitted answers stay in their record, and the new attempt becomes their grade.'));
          if (!done && data.minutes !== 0 && T.minutes) act.appendChild(timeBtn(x));
          if (x.status === 'In progress') {
            var gt = button('Check GoGuardian', 'small soft');
            gt.title = 'Tells ' + name + ' to look at your GoGuardian message. It shows on their page with its next save.';
            gt.addEventListener('click', function () { tell(gt, { code: x.code }); });
            act.appendChild(gt);
          }
          act.appendChild(accomBtn(x));
          tr.appendChild(act);
          tb.appendChild(tr);
        });
        if (!rows.length) { var tr0 = el('tr'), td0 = el('td', null, 'No students yet.'); td0.colSpan = 8; tr0.appendChild(td0); tb.appendChild(tr0); }
        t.appendChild(tb);
        wrap.appendChild(t);
      }
      function timeBtn(x) {
        var b = button('Add time', 'small soft', 'plus');
        b.addEventListener('click', function () {
          var body = el('div', 'sck-ts-opts'), lab = el('label'), sel = el('select');
          lab.appendChild(el('span', null, 'Minutes to add for ' + (x.name || 'this student')));
          [5, 10, 15, 20, 30, 45, 60].forEach(function (m) { var o = el('option', null, m + ' minutes'); o.value = String(m); sel.appendChild(o); });
          sel.value = '10';
          lab.appendChild(sel); body.appendChild(lab);
          body.appendChild(el('p', 'sck-ts-why', x.started ? 'Their clock gets the extra minutes right away.' : 'Their time limit is longer when they start.'));
          modal('Add time', body, [{ label: 'Cancel' }, { label: 'Add time', cls: 'go', go: function () {
            api.ask('checkTestAddTime', { id: A.id, code: x.code, minutes: Number(sel.value) }).then(function (r) { if (!r || !r.ok) { when.textContent = api.problem(r); return; } pull(); }, function () { when.textContent = api.problem(null); });
          } }], { focus: sel });
        });
        return b;
      }
      // ACCOMMODATIONS (2026-12-19): set here for one student, kept for every test (checkTestAccom). A test already started
      // keeps its clock; the rest apply the next time the student's test page loads.
      function accomBtn(x) {
        var b = button('Accommodations', 'small soft');
        b.addEventListener('click', function () {
          var ac = x.ac || {}, body = el('div', 'sck-ts-opts');
          var pick = function (label, opts, val) {
            var lab = el('label'), sel = el('select');
            lab.appendChild(el('span', null, label));
            opts.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
            sel.value = val; lab.appendChild(sel); body.appendChild(lab); return sel;
          };
          var tm = pick('Extra time', [['', 'None'], ['1.5', '1.5 times as long'], ['2', 'Twice as long'], ['none', 'No time limit']], ac.time ? String(ac.time) : '');
          var fw = pick('Fewer answer choices (one-answer multiple choice)', [['', 'All choices'], ['3', '3 choices'], ['2', '2 choices']], ac.fewer ? String(ac.fewer) : '');
          var boxes = {};
          [['read', 'Read aloud'], ['big', 'Larger text'], ['breaks', 'Breaks that stop the clock'], ['calc', 'A calculator on every assignment'],
            ['free', 'No full screen lock (no cover when they leave full screen, and side by side doesn\'t count; leaving the tab still does)'],
            ['spell', 'Spelling help on every assignment (even when an assignment turns it off)']].forEach(function (k) {
            var lab = el('label', 'sck-ts-check'), cb = el('input');
            cb.type = 'checkbox'; cb.checked = !!ac[k[0]];
            lab.appendChild(cb); lab.appendChild(el('span', null, k[1]));
            body.appendChild(lab); boxes[k[0]] = cb;
          });
          body.appendChild(el('p', 'sck-ts-why', 'These follow ' + (x.name || 'this student') + ' on every assignment. An assignment they already started keeps its clock.'));
          modal('Accommodations for ' + (x.name || 'this student'), body, [{ label: 'Cancel' }, { label: 'Save', cls: 'go', go: function () {
            var out = {};
            if (tm.value) out.time = tm.value === 'none' ? 'none' : Number(tm.value);
            if (fw.value) out.fewer = Number(fw.value);
            Object.keys(boxes).forEach(function (k) { if (boxes[k].checked) out[k] = true; });
            api.ask('checkTestAccom', { id: A.id, code: x.code, accom: out }).then(function (r) { if (!r || !r.ok) { when.textContent = api.problem(r); return; } pull(); }, function () { when.textContent = api.problem(null); });
          } }], { focus: tm, wide: true });
        });
        return b;
      }
      function drawQuestions() {
        var its = data.items || [], done = its.length ? its[0].done : 0;
        sum.appendChild(el('span', 'sck-ts-relstate', done ? 'From ' + plural(done, 'submitted assignment') + (chosen === 'all' ? '' : ' in this period') + '. Hardest first.' : 'No one has submitted yet.'));
        if (!done) return;
        var t = el('table', 'sck-ts-live sck-ts-items'), hr = el('tr');
        ['#', 'Question', 'Right', 'How the class did', 'Average'].forEach(function (h) { var th = el('th', null, h); th.scope = 'col'; hr.appendChild(th); });
        var thead = el('thead'); thead.appendChild(hr); t.appendChild(thead);
        var tb = el('tbody');
        its.slice().sort(function (a2, b2) { return (a2.unscored - b2.unscored) || (a2.right / (a2.done || 1)) - (b2.right / (b2.done || 1)) || a2.n - b2.n; }).forEach(function (x) {
          var tr = el('tr');
          tr.appendChild(el('td', null, String(x.n)));
          var qc = el('td', 'sck-ts-iq'); qc.appendChild(el('span', null, plainQ(x.q)));
          if (x.kind === 'typed' || x.kind === 'short') {
            var rd = el('button', 'sck-ts-linkbtn', 'Read the answers');
            rd.type = 'button';
            rd.addEventListener('click', function () { wq = x.id; which = 'written'; Array.prototype.forEach.call(tabs.children, function (b0, k) { b0.setAttribute('aria-selected', k === 2 ? 'true' : 'false'); }); draw(); });
            qc.appendChild(rd);
          }
          tr.appendChild(qc);
          var pct = Math.round(x.right / (x.done || 1) * 100);
          tr.appendChild(el('td', 'sck-ts-ipct' + (x.unscored ? '' : pct < 50 ? ' low' : pct < 70 ? ' mid' : ' ok'), x.unscored ? 'Not scored' : pct + '%'));
          var bc = el('td'), barx = el('div', 'sck-ts-ibar');
          [['right', x.unscored ? 'answered' : 'right'], ['part', 'partly right'], ['wrong', 'wrong'], ['blank', 'blank']].forEach(function (k) {
            if (!x[k[0]]) return;
            var seg = el('span', 'sck-ts-iseg ' + k[0] + (x.unscored && k[0] === 'right' ? ' read' : ''));
            seg.style.flexGrow = String(x[k[0]]);
            seg.title = x[k[0]] + ' ' + k[1];
            seg.appendChild(el('span', null, String(x[k[0]])));
            barx.appendChild(seg);
          });
          bc.appendChild(barx);
          tr.appendChild(bc);
          tr.appendChild(el('td', null, x.unscored ? '' : api.num(Math.round(x.earned / (x.done || 1) * 100) / 100) + ' / ' + api.num(x.of)));
          tb.appendChild(tr);
        });
        t.appendChild(tb);
        wrap.appendChild(t);
        var key = el('div', 'sck-ts-ikey');
        [['right', 'Right'], ['part', 'Partly right'], ['wrong', 'Wrong'], ['blank', 'Blank']].forEach(function (k) { key.appendChild(el('span', 'sck-ts-iseg ' + k[0], k[1])); });
        wrap.appendChild(key);
      }
      function drawWritten() {
        var its = (data.items || []).filter(function (x) { return x.kind === 'typed' || x.kind === 'short'; });
        if (!its.length) { sum.appendChild(el('span', 'sck-ts-relstate', 'This assignment has no written answers.')); return; }
        if (!wq || !its.some(function (x) { return x.id === wq; })) wq = (its.filter(function (x) { return x.kind === 'typed'; })[0] || its[0]).id;
        var pick = el('select'); pick.setAttribute('aria-label', 'Question');
        its.forEach(function (x) { var o = el('option', null, 'Question ' + x.n + ': ' + x.q.slice(0, 70) + (x.q.length > 70 ? '...' : '')); o.value = x.id; pick.appendChild(o); });
        pick.value = wq;
        pick.addEventListener('change', function () { wq = pick.value; draw(); });
        sum.appendChild(pick);
        var box = el('div', 'sck-ts-written'); wrap.appendChild(box);
        box.appendChild(el('p', 'sck-ts-livewhen', 'Loading the answers...'));
        api.ask('checkTestWritten', { id: A.id, qid: wq }).then(function (r) {
          box.innerHTML = '';
          if (!r || !r.ok) { box.appendChild(el('p', null, api.problem(r))); return; }
          var head = el('div', 'sck-ts-wq');
          head.appendChild(el('b', null, plainQ(r.q)));
          head.appendChild(el('span', 'sck-ts-why', r.unscored ? 'Counts 0 points: read them here (as on your Google Forms).' : 'Worth ' + plural(r.of, 'point') + '. The key words scored each one; type points to change a score.'));
          if (r.example) head.appendChild(el('p', 'sck-ts-why', 'A strong answer: ' + r.example));
          box.appendChild(head);
          var rows = r.rows.filter(function (x) { return chosen === 'all' || String(x.period) === chosen; });
          if (!rows.length) { box.appendChild(el('p', null, 'No one has submitted yet.')); return; }
          rows.forEach(function (x) { box.appendChild(answerCard(x)); });
          function answerCard(x, say) {
            var card = el('div', 'sck-ts-wcard');
            var top2 = el('div', 'sck-ts-wtop');
            top2.appendChild(el('b', null, x.name || x.code));
            top2.appendChild(el('span', 'sck-ts-per', /^\d+$/.test(String(x.period)) ? 'P' + x.period : String(x.period)));
            if (!r.unscored && !String(x.answer || '').trim()) top2.appendChild(el('span', 'sck-ts-why', '0 / ' + api.num(r.of)));
            else if (!r.unscored) {
              var pl = el('label', 'sck-ts-wpts'), inp = el('input'), saved = el('span', 'sck-ts-why');
              inp.type = 'number'; inp.min = '0'; inp.max = String(r.of); inp.step = '0.5';
              inp.value = String(x.mine != null ? x.mine : x.pts);
              inp.setAttribute('aria-label', 'Points for ' + (x.name || 'this student'));
              pl.appendChild(inp); pl.appendChild(document.createTextNode(' / ' + api.num(r.of)));
              saved.textContent = say || (x.mine != null ? 'Your score' : 'Key words');
              inp.addEventListener('change', function () {
                var v = inp.value === '' ? null : Number(inp.value);
                saved.textContent = 'Saving...';
                api.ask('checkTestGrade', { id: A.id, code: x.code, qid: r.qid, pts: v, key: x.key }).then(function (g) {
                  if (g && g.error === 'changed') { saved.textContent = 'Getting the new answer...'; newCard(x.code, card, api.problem(g)); return; }
                  if (!g || !g.ok) { saved.textContent = api.problem(g); return; }
                  saved.textContent = v == null ? 'Key words' : 'Saved. Score ' + api.num(g.score) + ' / ' + data.outOf;
                }, function () { saved.textContent = api.problem(null); });
              });
              top2.appendChild(pl); top2.appendChild(saved);
            }
            card.appendChild(top2);
            card.appendChild(el('p', 'sck-ts-wans' + (x.answer ? '' : ' none'), x.answer || 'No answer'));
            return card;
          }
          // The student changed the answer since it was drawn: the new one takes its place
          function newCard(code, card, say) {
            api.ask('checkTestWritten', { id: A.id, qid: r.qid }).then(function (g) {
              var x = g && g.ok && g.rows.filter(function (y) { return y.code === code; })[0];
              if (x) card.replaceWith(answerCard(x, say)); else card.querySelector('.sck-ts-wtop').lastChild.textContent = say;
            }, function () { card.querySelector('.sck-ts-wtop').lastChild.textContent = say; });
          }
        }, function () { box.innerHTML = ''; box.appendChild(el('p', null, api.problem(null))); });
      }
      function actBtn(label, action, x, ask) {
        var b = button(label, 'small');
        b.addEventListener('click', function () {
          var run = function () {
            b.disabled = true;
            api.ask(action, { id: A.id, code: x.code }).then(function (r) { if (!r || !r.ok) { b.disabled = false; when.textContent = api.problem(r); return; } pull(); }, function () { b.disabled = false; });
          };
          if (ask) modal(label + '?', ask, [{ label: 'Cancel' }, { label: label, cls: 'go', go: run }]); else run();
        });
        return b;
      }
      pull();
    }

    var was = early;
    route();
    if (was && (T.free || !document.querySelector('.sck-ts-app'))) leaveFull();   // Start asked for the full screen before Google said it is closed, paused, turned in
  }

  /* ---------------- the calculator's arithmetic (no eval: a small parser) ---------------- */
  function calcValue(src) {
    var s = String(src).replace(/π/g, '(pi)').replace(/\s+/g, ''), k = 0;
    if (!s) return '0';
    function peek() { return s.charAt(k); }
    function eat(c) { if (s.charAt(k) === c) { k++; return true; } return false; }
    function num() {
      var m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(k));
      if (m) { k += m[0].length; return Number(m[0]); }
      var f = /^(sin|cos|tan|log|ln|sqrt|pi)/.exec(s.slice(k));
      if (f) {
        k += f[0].length;
        if (f[1] === 'pi') return Math.PI;
        var v = unary();
        var rad = v * Math.PI / 180;
        return f[1] === 'sin' ? Math.sin(rad) : f[1] === 'cos' ? Math.cos(rad) : f[1] === 'tan' ? Math.tan(rad) : f[1] === 'log' ? Math.log(v) / Math.LN10 : f[1] === 'ln' ? Math.log(v) : Math.sqrt(v);
      }
      if (eat('(')) { var x = sum(); eat(')'); return x; }
      throw new Error('bad');
    }
    function power() { var b = num(); if (eat('^')) return Math.pow(b, unary()); return b; }
    function unary() { if (eat('-')) return -unary(); if (eat('+')) return unary(); return power(); }
    function prod() {
      var v = unary();
      for (;;) {
        if (eat('*')) v *= unary();
        else if (eat('/')) v /= unary();
        else if (peek() === '(' || /[a-z\d.]/i.test(peek())) v *= unary();
        else return v;
      }
    }
    function sum() { var v = prod(); for (;;) { if (eat('+')) v += prod(); else if (eat('-')) v -= prod(); else return v; } }
    try {
      var v = sum();
      if (k < s.length && s.slice(k).replace(/\)+$/, '') !== '') return 'Error';
      if (!isFinite(v)) return 'Error';
      if (Math.abs(v) > 1e15) return 'Too big';
      return String(Math.round(v * 1e10) / 1e10);
    } catch (e) { return 'Error'; }
  }
})();

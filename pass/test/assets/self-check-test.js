/* Self-Check Assessment: the page for an assignment whose Settings row "Kind of
   assignment" is Assessment. A test player inspired by Pear Assessment (Edulastic): a start screen, one
   question per screen with a question list, Back and Next, bookmarks, student tools (cross out,
   highlighter, line reader, magnifier, scratch pad, calculator, reference sheet, zoom and contrast), a
   review screen, Submit, and a done screen that shows a score only when the teacher's release rules
   allow. The teacher's preview adds the Live class view and Release scores.
   The server side is apps-script/class-pass/SelfCheckTest.gs; notes: docs/assignment-kit/features/assessment.md.
   Nothing is kept in this browser: answers, bookmarks, cross-outs, highlights and display options save
   to the student's record in the teacher's Sheet. Scratch pad drawings stay only while the page is open.
   The page never has a right answer: grading happens in Class Pass. */
(function () {
  function plainQ(t) { return window.SCK_RICH ? SCK_RICH.plain(t) : String(t); }   // formatted question text without its tags
  var MODES = window.SCK_MODES = window.SCK_MODES || {};

  var SVG = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var ICON = {
    list: SVG('M3 5h2v2H3zm4 0h14v2H7zM3 11h2v2H3zm4 0h14v2H7zm-4 6h2v2H3zm4 0h14v2H7z'),
    back: SVG('M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z'),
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
  var PEN_COLORS = [['#d62828', 'Red'], ['#1d4ed8', 'Blue'], ['#111111', 'Black']];
  var TOOL_HELP = {
    cross: 'Cross out: click a choice to cross it out, or click it again to bring it back. Press Cross out again to stop.',
    hl: 'Highlighter: pick a color, then drag across any words on the page (the question, a table, a caption), or click an answer choice. Pick the eraser to take a highlight away.',
    pad: 'Scratch pad: draw anywhere on the page to work things out. Drawings stay while this page is open. They are not saved or graded.'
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
    'Display': 'Change text size and colors', 'Exit': 'Leave the test (your answers are saved)', 'Leave preview': 'Close the preview'
  };

  function hashText(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffled(list, seedText) { var r = seeded(hashText(seedText)), a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + ':' + two(m) + ':' + two(s) : m + ':' + two(s); }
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
    var tool = '', hlColor = 'y', penColor = PEN_COLORS[0][0], penMode = 'pen', pads = {};
    // Draw questions (2026-12-19): one drawing per question, kept here and saved to the teacher's Drive (checkUpload)
    var dpads = {}, upflight = false;
    // A title and text card (kind note) is read, not answered: no number, not counted
    function isNote(it) { return !!it && it.kind === 'note'; }
    function qCount() { return items.filter(function (x) { return !isNote(x); }).length; }
    function qNo(k) { if (isNote(items[k])) return 0; var n = 0; for (var i = 0; i <= k && i < items.length; i++) if (!isNote(items[i])) n++; return n; }
    function qName(k) { return isNote(items[k]) ? 'Reading' : 'Question ' + qNo(k); }
    var app = null, bar = null, stage = null, help = null, statusEl = null, timerEl = null, qBtn = null, bmBtn = null, backBtns = [], nextBtns = [];
    var settings = A.settings || {};
    var tools = {}; (T.tools || []).forEach(function (t) { tools[t] = true; });

    // The label the teacher picked (2026-12-21): for Classwork, the page's own words say classwork where they say test.
    // Only the fixed words on this page go through here, never a question, a title or an answer.
    function W(text) { return T.label === 'Classwork' ? text.replace(/\btest\b/g, 'classwork').replace(/\bTest\b/g, 'Classwork') : text; }
    document.title = A.title + ' | ' + (T.label === 'Classwork' ? 'Classwork' : 'Assessment');
    var crumbLast = document.querySelector('.crumbs [aria-current]');
    if (crumbLast) {
      crumbLast.textContent = A.title;
    }
    root.className = 'sck-root sck-ts';
    if (T.now) skew = T.now - Date.now();
    function now() { return Date.now() + skew; }

    function load(payload) {
      A = payload; T = A.test || {}; st = T.state || {}; settings = A.settings || settings;
      items = A.items || []; byId = {};
      items.forEach(function (it) { byId[it.id] = it; });
      answers = {};
      Object.keys(A.answers || {}).forEach(function (k) { answers[k] = String(A.answers[k]); });
      bm = {}; (st.bm || []).forEach(function (id) { bm[id] = true; });
      cross = st.x || {}; hl = st.hl || {};
      // Larger text (an accommodation) starts the test zoomed in; the student can still change it.
      opt = { zoom: (st.opt && st.opt.zoom) || (T.big ? 1.25 : 1), contrast: (st.opt && st.opt.contrast) || 'default' };
      endAt = st.end ? st.end : 0;
      if (T.now) skew = T.now - Date.now();
      cur = 0;
      if (st.pos) items.forEach(function (it, k) { if (it.id === st.pos) cur = k; });
    }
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
      if (it.kind === 'draw' && dpads[it.id] && dpads[it.id].ink) return true;
      if (it.kind === 'boxes') return String(answers[it.id] || '').split('|').some(function (x) { return x.trim() !== ''; });
      var a = String(answers[it.id] || '').trim(); if (!a) return false; if (it.kind === 'dropdown' || it.kind === 'grid') return a.split(',').some(function (x) { return x.trim() !== ''; }); return true; }
    function answeredCount() { return items.filter(function (x) { return !isNote(x) && answered(x); }).length; }
    function focusMode(on) { document.body.classList.toggle('sck-ts-focus', !!on); }
    // The teacher's bar: what students see now (scores, retakes), and the buttons that change it.
    function stateChips(box) {
      box.appendChild(el('span', 'sck-ts-chip ' + (T.released || T.when === 'now' ? 'sub' : 'idle'),
        T.when === 'now' ? 'Scores show when students submit' : T.released ? 'Scores released' : 'Scores hidden'));
      if (T.attempts > 1) box.appendChild(el('span', 'sck-ts-chip ' + (T.retakeSelf || T.retakesOpen ? 'sub' : 'idle'),
        T.retakeSelf ? 'Retakes: students start them' : T.retakesOpen ? 'Retakes open' : 'Retakes closed'));
    }
    function teacherBar() {
      if (!preview || embed) return;
      root.appendChild(makeTbar());   // things to fix show on the Questions tab, not here (2026-12-15)
    }
    function makeTbar() {
      var b = el('div', 'sck-ts-tbar');
      b.appendChild(el('span', 'sck-ts-ttag', 'Teacher preview'));
      var mid = el('span', 'sck-ts-tgrow');
      mid.appendChild(el('span', 'sck-ts-tnote', 'This is what students see. Nothing you answer here is saved.'));
      b.appendChild(mid);
      // The class's progress, scores and retakes are on the Assignments page's Results tab now (2026-12-15).
      return b;
    }
    function whoLine() {
      if (preview) return '';
      var n = ((s.first || '') + (s.lastInitial ? ' ' + s.lastInitial + '.' : '')).trim();
      return n ? 'Signed in as ' + n : 'Signed in with Class Pass';
    }

    /* ---------------- the start screen ---------------- */
    function showStart(note) {
      focusMode(false);
      root.innerHTML = '';
      teacherBar();
      var card = el('section', 'sck-ts-start');
      var top = el('div', 'sck-ts-starttop');
      top.appendChild(el('span', 'sck-ts-type', T.label === 'Classwork' ? 'Classwork' : T.type || 'Test'));
      top.appendChild(el('span', 'sck-ts-who', whoLine()));
      card.appendChild(top);
      card.appendChild(el('h1', 'sck-ts-title', A.title));
      if (A.due) card.appendChild(el('p', 'sck-ts-due', api.dueText(A.due)));
      // The directions and the picture sit side by side, so the start screen fits without scrolling.
      var lead = card;
      if (settings.intro && T.picture) { lead = el('div', 'sck-ts-startrow'); card.appendChild(lead); }
      if (settings.intro) lead.appendChild(window.SCK_RICH ? SCK_RICH.into(el('div', 'sck-ts-intro'), settings.intro) : el('div', 'sck-ts-intro', settings.intro));   // formatted directions (self-check-rich.js)
      if (T.picture) { var pic = el('img', 'sck-ts-startpic'); pic.src = T.picture; pic.alt = ''; lead.appendChild(pic); }
      var facts = el('dl', 'sck-ts-facts');
      function fact(k, v) { var d = el('div'); d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, v)); facts.appendChild(d); }
      fact('Questions', String(T.count || items.length));
      fact('Points', String(A.points));
      fact('Time limit', T.minutes ? plural(T.minutes, 'minute') : 'None');
      fact('Attempts', st.att && T.attempts > 1 ? 'Attempt ' + st.att + ofAll(T.attempts) : T.attempts >= UNLIMITED ? 'Unlimited' : String(T.attempts || 1));
      card.appendChild(facts);
      var tl = (T.tools || []).slice(); if (T.calc) tl.push(T.calc.toLowerCase() + ' calculator'); if (T.reference) tl.push('reference sheet');
      if (tl.length) {
        var tp = el('p', 'sck-ts-toolsline');
        tp.appendChild(el('b', null, 'Tools you can use: '));
        tp.appendChild(document.createTextNode(tl.map(function (x, k) { return k ? x.toLowerCase() : x; }).join(', ') + '.'));
        card.appendChild(tp);
      }
      var rules = [];
      if (T.minutes) rules.push('The clock starts when you press Start and keeps running if you leave the page.');
      if (T.leave !== 'off') rules.push((T.free ? '' : W('The test opens full screen, and it stays covered until it is full screen again. ')) + W('If you leave the test page') + (T.free ? '' : ' or put it side by side with something else') + ', your teacher can see it' + (T.leave === 'pause' ? ', and after ' + plural(T.leaveMax, 'time') + W(' your test pauses.') : '.'));
      if (T.oneSitting) rules.push(W('Finish in one sitting: if you close or reload the page, your test pauses until your teacher lets you back in.'));
      if (T.noBack) rules.push('You can\'t go back to a question once you move on.');
      if (rules.length) { var ul = el('ul', 'sck-ts-rules'); rules.forEach(function (r) { ul.appendChild(el('li', null, r)); }); card.appendChild(ul); }
      var started = !!st.started && !preview;
      if (started) card.appendChild(el('p', 'sck-ts-resume', W('You started this test at ') + api.clock(st.started) + '. Your answers are saved' + (endAt ? ', and you have ' + mmss((endAt - now()) / 1000) + ' left.' : '.')));
      var pwIn = null;
      if (T.password && !started && !embed) {
        var lab = el('label', 'sck-ts-pw');
        lab.appendChild(el('span', null, W('Test password')));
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
      if (preview) notNow.addEventListener('click', function (e) { if (window.opener && !window.opener.closed) { e.preventDefault(); window.close(); } });
      var go = button(started ? W('Continue test') : W('Start test'), 'go');
      if (!A.open && !preview) { go.disabled = true; msg.textContent = A.closedNote || W('This test is closed.'); }
      row.appendChild(notNow); row.appendChild(go);
      card.appendChild(row);
      root.appendChild(card);
      if (pwIn) pwIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
      go.addEventListener('click', function () {
        if (preview) {
          // The preview follows the settings: the password, full screen, mixed questions and choices, leaving the page.
          if (pwIn && T.pwText && pwIn.value.trim().toLowerCase() !== String(T.pwText).toLowerCase()) { msg.textContent = 'That password isn\'t right. (Preview: the password is "' + T.pwText + '".)'; pwIn.focus(); pwIn.select(); return; }
          T.seed = 'preview' + Date.now();
          if (T.shuffleQ) mixSections();
          leftN = 0; startFull(); showPlayer(); return;
        }
        go.disabled = true; msg.textContent = W('Opening your test...');
        startFull();
        sitChecked = true;
        api.ask('checkTestStart', { id: A.id, v: visit, password: pwIn ? pwIn.value : '' }).then(function (r) {
          go.disabled = false;
          if (r && r.error === 'password') { msg.textContent = r.message; if (pwIn) { pwIn.focus(); pwIn.select(); } leaveFull(); return; }
          if (!r || !r.test) { msg.textContent = api.problem(r); leaveFull(); return; }
          load(r);
          route();
        }, function () { go.disabled = false; leaveFull(); msg.textContent = api.problem(null); });
      });
      (pwIn || go).focus();
    }

    function route() {
      if (liveOnly) return liveView();
      if (embed) { items.forEach(function (it, k) { if (it.id === embedQ) cur = k; }); focusMode(true); return showPlayer(); }
      if (preview) return showStart();
      if (st.sub) return showDone({ review: T.review, submitted: st.sub, timeUp: st.timeUp, again: T.again });
      if (st.paused) return showPaused();
      if (st.started && items.length) {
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
    var sitChecked = false;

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
        d.requestFullscreen().then(function () { fullAsking = false; lockCheck(); }, function () { fullAsking = false; if (act) lockBlocked = true; lockCheck(); });
      } catch (e) { fullAsking = false; lockBlocked = true; lockCheck(); }
    }
    function leaveFull() { try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e) { /* fine */ } }
    // The page's shape (width / height) next to the screen's: a split screen or a side panel makes it much narrower.
    function narrowTest() {
      var sw = screen.availWidth || screen.width || 0, sh = screen.availHeight || screen.height || 0, w = window.innerWidth, h = window.innerHeight;
      if (!sw || !sh || !w || !h || isFull()) return false;
      return (w / h) / (sw / sh) < LOCK_NARROW;
    }
    function lockShow(why) {
      if (lockBox && lockWhy === why) return;
      lockHide();
      lockWhy = why;
      lockBox = el('div', 'sck-ts sck-ts-lock ' + why);
      lockBox.setAttribute('role', 'dialog'); lockBox.setAttribute('aria-modal', 'true'); lockBox.setAttribute('aria-labelledby', 'sckTsLock');
      var card = el('div', 'sck-ts-lockcard');
      var ic = el('div', 'sck-ts-doneicon'); ic.innerHTML = why === 'side' ? ICON.warn : ICON.lock; card.appendChild(ic);
      var h = el('h2', null, why === 'side' ? W('Your test is side by side with something else') : W('Your test is out of full screen')); h.id = 'sckTsLock';
      card.appendChild(h);
      if (why === 'side') {
        card.appendChild(el('p', null, W('Close the other page or side panel so your test fills the screen. This counts as leaving the test page, and your teacher can see it.')));
        if (fullCan()) card.appendChild(el('p', null, 'Or click anywhere here to go back to full screen.'));
      } else card.appendChild(el('p', null, 'Click anywhere, tap, or press any key to go back to it.'));
      var b = button(fullCan() ? W('Back to my test') : 'I closed it', 'go');
      b.addEventListener('click', function () { startFull(); setTimeout(lockCheck, 300); });
      card.appendChild(b);
      lockBox.appendChild(card);
      document.body.appendChild(lockBox);
      if (document.activeElement && document.activeElement.blur && lockBox.contains(document.activeElement) === false) document.activeElement.blur();
      try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
    }
    function lockHide() { if (lockBox && lockBox.parentNode) lockBox.parentNode.removeChild(lockBox); lockBox = null; lockWhy = ''; }
    function lockCheck() {
      if (!lockOn()) { lockHide(); return; }
      if (narrowNow) lockShow('side');
      else if (fullCan() && !isFull()) lockShow('full');
      else lockHide();
    }
    // Any click, tap or key while the test is out of full screen puts it back.
    function lockTap(e) { if (lockOn() && fullCan() && !isFull() && !(e.type === 'keydown' && e.key === 'Escape')) startFull(); }
    document.addEventListener('pointerdown', lockTap, true);
    document.addEventListener('keydown', lockTap, true);
    document.addEventListener('fullscreenchange', lockCheck);
    var awayAt = 0, warned = null;
    function inTest() { return !!app && app.parentNode && !submitted && !preview; }
    function inPreview() { return preview && !embed && !!app && app.parentNode && !submitted; }
    function goneAway() { if ((inTest() || inPreview()) && T.leave !== 'off' && !awayAt) awayAt = Date.now(); }
    // Still away: the tab is hidden, the page has no focus (another window, the address bar, the other side of a split
    // screen), or the test is side by side with something.
    function stillAway() { return document.visibilityState === 'hidden' || !document.hasFocus() || narrowNow; }
    var leftN = 0;
    function cameBack() {
      if (!awayAt || stillAway()) return;
      var ms = Date.now() - awayAt;
      awayAt = 0;
      verAsk();
      if (inPreview() && ms >= 5000) {
        // the preview counts here (nothing is sent): the warning a student sees, and the pause after the warnings
        leftN++;
        if (T.leave === 'pause' && leftN >= T.leaveMax) {
          modal(W('Your test is paused'), W('You left the test page ') + plural(leftN, 'time') + '. A student now waits for you to let them back in from the Live class view. (Preview: press the button to go on.)', [{ label: 'Let me back in (preview)', cls: 'go', go: function () { leftN = 0; startFull(); } }], { alert: true });
          return;
        }
        var pb = el('div');
        pb.appendChild(el('p', null, W('You left the test page for ') + mmss(ms / 1000) + '. Your teacher can see that you left (' + plural(leftN, 'time') + ').'));
        pb.appendChild(el('p', null, T.leave === 'pause' ? 'Stay on this page until you submit. After ' + plural(T.leaveMax, 'time') + W(', your test pauses and your teacher has to let you back in.') : 'Stay on this page until you submit.'));
        modal(W('You left the test page'), pb, [{ label: W('Back to my test'), cls: 'go', go: function () { startFull(); } }], { alert: true });
        return;
      }
      if (!inTest() || ms < 5000) return;
      saveNow();
      api.ask('checkTestLeft', { id: A.id, ms: ms }).then(function (r) {
        if (!r || !r.ok) return;
        if (r.paused) { showPaused('left'); return; }
        if (warned) warned.close();
        var body = el('div');
        body.appendChild(el('p', null, W('You left the test page for ') + mmss(ms / 1000) + '. Your teacher can see that you left (' + plural(r.left, 'time') + ').'));
        body.appendChild(el('p', null, T.leave === 'pause' ? 'Stay on this page until you submit. After ' + plural(r.max, 'time') + W(', your test pauses and your teacher has to let you back in.') : 'Stay on this page until you submit.'));
        warned = modal(W('You left the test page'), body, [{ label: W('Back to my test'), cls: 'go', go: function () { startFull(); } }], { alert: true });
      });
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { goneAway(); saveNow(); } else cameBack(); });
    window.addEventListener('blur', function () { setTimeout(function () { if (!document.hasFocus()) goneAway(); }, 200); });
    window.addEventListener('focus', cameBack);
    // The browser doesn't always say when focus moves (Chrome's split view may not), so the page also looks for itself.
    setInterval(function () {
      if (!(inTest() || inPreview()) || T.leave === 'off') { narrowNow = false; narrowSince = 0; lockHide(); return; }
      var n = !T.free && narrowTest(), was = narrowNow;
      if (!n) narrowSince = 0; else if (!narrowSince) narrowSince = Date.now();
      narrowNow = n && Date.now() - narrowSince >= LOCK_NARROW_MS;
      if (stillAway()) goneAway(); else if (awayAt) cameBack();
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
    function verQuiet() { return !dirty && !inflight && !upflight && !drawWaiting() && !speaking && !document.querySelector('.sck-ts-modal') && Date.now() - lastTouch >= VER_QUIET; }
    function verTry() {
      clearTimeout(verTimer);
      if (!verWant) return;
      if (!verQuiet()) { if (dirty && !inflight) saveNow(); verTimer = setTimeout(verTry, 2000); return; }
      try { sessionStorage.setItem('sck-ts-again', JSON.stringify({ a: A.id, v: visit, at: Date.now() })); } catch (e) { /* a new visit id then */ }
      location.reload();
    }
    verAsk();
    setInterval(function () { verLastAsk = 0; verAsk(); }, VER_EVERY);
    window.addEventListener('beforeunload', function (e) { if (inTest() && (dirty || inflight || upflight || drawWaiting())) { drawSaveAll(); saveNow(); e.preventDefault(); e.returnValue = ''; } });

    /* ---------------- saving ---------------- */
    function payload() {
      var x = {}, h = {}, b = [];
      Object.keys(cross).forEach(function (k) { if (cross[k] && cross[k].length) x[k] = cross[k]; });
      Object.keys(hl).forEach(function (k) { if (hl[k] && hl[k].length) h[k] = hl[k]; });
      items.forEach(function (it) { if (bm[it.id]) b.push(it.id); });
      return { id: A.id, answers: answers, pos: items[cur] ? items[cur].id : '', bm: b, x: x, hl: h, opt: opt };
    }
    // quiet: only the student's place changed (a new question), so the status line stays as it is.
    function changed(quiet) { dirty = true; if (!quiet) setStatus('Saving...', ''); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1200); }
    function setStatus(text, tone) { if (!statusEl) return; statusEl.textContent = text; statusEl.className = 'sck-ts-status' + (tone ? ' ' + tone : ''); }
    function saveNow() {
      clearTimeout(saveTimer);
      if (preview || submitted || !app) return;
      if (inflight || upflight) { saveTimer = setTimeout(saveNow, 800); return; }
      if (!dirty) return;
      dirty = false; inflight = true;
      var data = payload();
      api.ask('checkTestSave', data).then(function (r) {
        inflight = false;
        if (r && r.ok) {
          saveFails = 0; savedAt = r.saved;
          if (r.end) endAt = r.end;
          if (r.submitted) { finished(r); return; }
          if (!dirty) setStatus('All answers saved ' + api.clock(r.saved), 'ok');
          return;
        }
        if (r && r.error === 'paused') { showPaused(); return; }
        if (r && (r.error === 'done' || r.error === 'closed')) { reopen(r.message); return; }
        retry();
      }, function () { inflight = false; retry(); });
    }
    function retry() {
      dirty = true; saveFails++;
      setStatus('Not saved yet. Trying again...', 'warn');
      if (saveFails >= 3) showOffline(true);
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, 5000);
    }
    var offline = null;
    function showOffline(on) {
      if (!app) return;
      if (on && !offline) {
        offline = el('div', 'sck-ts-offline');
        offline.setAttribute('role', 'alert');
        offline.appendChild(el('b', null, 'Your answers aren\'t reaching your teacher right now.'));
        offline.appendChild(el('span', null, ' Keep this page open. It keeps trying to save. Check your Wi-Fi.'));
        app.insertBefore(offline, stage);
      } else if (!on && offline) { offline.parentNode.removeChild(offline); offline = null; }
    }
    // After the server says the test is done or closed: open it again and show what it says.
    function reopen(note) {
      submitted = true;
      stopClock();
      api.ask('checkOpen', { id: A.id }).then(function (r) {
        if (!r || !r.test) { api.say(note || api.problem(r)); return; }
        load(r); submitted = false;
        if (st.sub) showDone({ review: T.review, submitted: st.sub, timeUp: st.timeUp, again: T.again });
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
      if (preview) { modal('Time is up', W('In a real test, this is when it is submitted with the answers saved so far.'), [{ label: 'OK' }]); return; }
      submit(true);
    }

    /* ---------------- a break (an accommodation): the clock stops, the questions are covered ---------------- */
    var onBreak = false, breakBox = null;
    function takeBreak(on) {
      if (on === onBreak) return;
      onBreak = on;
      if (on) {
        saveNow();
        if (speaking) stopReading();
        breakBox = el('div', 'sck-ts-break');
        breakBox.setAttribute('role', 'dialog'); breakBox.setAttribute('aria-modal', 'true'); breakBox.setAttribute('aria-labelledby', 'sckTsBrk');
        var card = el('div', 'sck-ts-breakcard');
        var ic = el('div', 'sck-ts-doneicon'); ic.innerHTML = ICON.pause; card.appendChild(ic);
        var h = el('h2', null, 'You are on a break'); h.id = 'sckTsBrk'; card.appendChild(h);
        card.appendChild(el('p', null, endAt ? 'The clock is stopped. You have ' + mmss((endAt - now()) / 1000) + ' left when you come back.' : 'Your answers are saved. Take the time you need.'));
        var back = button(W('Back to my test'), 'go');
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
      parts.push(it.kind === 'dropdown' ? ddLines(plainQ(it.q)).lead.concat(ddLines(plainQ(it.q)).body).join(' ').replace(/_{3,}/g, ', blank, ') : plainQ(it.q));
      if (it.kind === 'choice') choiceOrder(it).forEach(function (n, pos) { var c = it.choices[n - 1]; parts.push(LETTERS[pos] + '. ' + (c.t || 'a picture') + '.'); });
      if (it.kind === 'truefalse') parts.push('True, or false?');
      if (it.kind === 'grid') it.grid.forEach(function (r) { parts.push(r + '.'); });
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
      focusMode(true);
      root.innerHTML = '';
      teacherBar();
      app = el('div', 'sck-ts-app');
      applyOpt();
      sayEl = el('div', 'sck-ts-sr'); sayEl.setAttribute('aria-live', 'assertive'); app.appendChild(sayEl);
      bar = el('div', 'sck-ts-bar');
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', W('Test tools'));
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
      var ex = button(preview ? 'Leave preview' : 'Exit', 'exit', 'exit');
      ex.addEventListener('click', exitPressed);
      ends.appendChild(ex);
      bar.appendChild(ends);
      app.appendChild(bar);
      help = el('div', 'sck-ts-help'); help.hidden = true; app.appendChild(help);
      stage = el('div', 'sck-ts-stage');
      app.appendChild(stage);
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
      setStatus(preview ? 'Preview: answers are not saved.' : savedAt ? 'All answers saved ' + api.clock(savedAt) : 'Your answers save as you go.', preview ? '' : 'ok');
      blockCopyPaste();
      render();
      stopClock();
      if (endAt) { clockTimer = setInterval(tick, 1000); tick(); }
      if (st.brk && !preview) { onBreak = false; takeBreak(true); }
      else if (preview && T.minutes) { endAt = now() + T.minutes * 60000; clockTimer = setInterval(tick, 1000); tick(); }
    }
    function applyOpt() {
      if (!app) return;
      app.setAttribute('data-contrast', opt.contrast || 'default');
      app.style.setProperty('--ts-zoom', String(opt.zoom || 1));
      if (line) setTimeout(line.fit, 0);
      if (mag) setTimeout(magRefresh, 0);
      if (window.SckSpell) setTimeout(SckSpell.refresh, 0);
    }

    function nextPressed() {
      var it = items[cur];
      var goOn = function () { if (cur >= items.length - 1) endReached(); else go(cur + 1); };
      if (T.skipAlert && it && !answered(it)) {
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
      if (k < 0 || k >= items.length || k === cur) return;
      if (T.noBack && k < cur) return;
      if (items[cur] && items[cur].kind === 'draw') drawSaveSoon(items[cur], 0);
      setTool(tool === 'cross' || tool === 'hl' || tool === 'pad' ? tool : '');
      cur = k;
      if (speaking) stopReading();
      bar.classList.remove('reviewing');
      render();
      changed(true);
      var h = stage.querySelector('.sck-ts-qtext');
      if (h) h.focus();
    }
    function paintBar() {
      var it = items[cur];
      qBtn.querySelector('.sck-ts-lbl').textContent = isNote(it) ? 'Reading (' + qCount() + ' questions)' : 'Question ' + qNo(cur) + ' of ' + qCount();
      qBtn.title = 'See all the questions and jump to one';
      qBtn.classList.toggle('flagged', !!bm[it.id]);
      backBtns.forEach(function (b) { b.disabled = cur === 0 || T.noBack; b.hidden = !!T.noBack; });
      nextBtns.forEach(function (b) {
        var l = b.querySelector('.sck-ts-lbl');
        l.textContent = cur === items.length - 1 ? (T.noBack ? 'Submit' : 'Review answers') : 'Next';
      });
      if (bmBtn) { bmBtn.setAttribute('aria-pressed', bm[it.id] ? 'true' : 'false'); bmBtn.querySelector('.sck-ts-lbl').textContent = bm[it.id] ? 'Bookmarked' : 'Bookmark'; }
      var head = stage && stage.querySelector('.sck-ts-qhead'), fm = head && head.querySelector('.sck-ts-flagmark');
      if (head && bm[it.id] && !fm) { fm = el('span', 'sck-ts-flagmark'); fm.innerHTML = ICON.flag; fm.setAttribute('aria-label', 'Bookmarked'); head.appendChild(fm); }
      if (fm && !bm[it.id]) fm.parentNode.removeChild(fm);
    }

    /* ---------------- one question ---------------- */
    function render() {
      var it = items[cur];
      if (!it) return;
      paintBar();
      stage.innerHTML = '';
      var art = el('article', 'sck-ts-q sck-ts-k-' + it.kind);
      art.setAttribute('aria-label', isNote(it) ? 'Reading' : 'Question ' + qNo(cur) + ' of ' + qCount());
      if (it.section) art.appendChild(el('div', 'sck-ts-section', it.section));
      var head = el('div', 'sck-ts-qhead');
      if (!isNote(it)) head.appendChild(el('span', 'sck-ts-num', String(qNo(cur))));
      else head.appendChild(el('span', 'sck-ts-readchip', 'Read'));
      var qt = el('div', 'sck-ts-qtext');
      qt.tabIndex = -1;
      qt.id = 'sckTsQ';
      if (it.kind === 'dropdown') qt.appendChild(document.createTextNode(ddLines(plainQ(it.q)).lead.join('\n') || 'Choose the best answer in each box.'));
      else drawWords(qt, it);
      head.appendChild(qt);
      if (settings.showPoints && it.points != null && !isNote(it)) head.appendChild(el('span', 'sck-ts-pts', pts(it.points)));
      if (bm[it.id]) { var f = el('span', 'sck-ts-flagmark'); f.innerHTML = ICON.flag; f.setAttribute('aria-label', 'Bookmarked'); head.appendChild(f); }
      art.appendChild(head);
      // A question with a picture sets the picture beside the answers (Pear's two panes), so it fits
      // a Surface screen without scrolling; on a narrow screen the two stack.
      var hold = art;
      // a label a picture question puts its boxes on the picture, and a drawing draws on it: neither shows it beside
      if (it.img && it.kind !== 'boxes' && it.kind !== 'draw') {
        art.classList.add('has-fig');
        // Picture place (the teacher's Left / Above / Below): above or below = the picture and the answers one under the other
        hold = el('div', 'sck-ts-cols' + (it.imgAt === 'above' ? ' at-above' : it.imgAt === 'below' ? ' at-below' : ''));
        var fig = el('figure', 'sck-ts-fig'), im = el('img');
        im.src = it.img; im.alt = it.imgCaption || 'Picture for ' + qName(cur).toLowerCase();
        im.addEventListener('click', function () { bigPicture(im.src, im.alt); });
        fig.appendChild(im);
        if (it.imgCaption) fig.appendChild(el('figcaption', null, it.imgCaption));
        hold.appendChild(fig);
        art.appendChild(hold);
      }
      var area = el('div', 'sck-ts-answer');
      (RENDER[it.kind] || RENDER.typed)(it, area);
      hold.appendChild(area);
      stage.appendChild(art);
      if (hl[it.id + '@']) hlPaintArea(art, it);
      if (pads[it.id] || tool === 'pad') padFor(art, it); else padGone();
      if (mag) magRefresh();
    }
    function setAnswer(it, v) { answers[it.id] = v; changed(); }

    // The question's words, with the student's highlights.
    function drawWords(box, it) {
      box.innerHTML = '';
      var text = String(it.q), marks = hl[it.id] || [];
      // formatted text (self-check-rich.js): drawn with its tags, the highlights laid over its words
      if (window.SCK_RICH && SCK_RICH.has(text)) {
        SCK_RICH.into(box, text);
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
    var HL_SKIP = '.sck-sp-mirror, .sck-ts-qtext, .sck-ts-outtag, .sck-ts-sr, .sck-ts-flagmark, button, select, textarea, input, canvas';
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
      var sel = window.getSelection(), box = stage.querySelector('.sck-ts-qtext'), art = stage.querySelector('.sck-ts-q'), it = items[cur];
      if (!sel || sel.isCollapsed || !art || !it) return;
      if (box && it.kind !== 'dropdown' && box.contains(sel.anchorNode) && box.contains(sel.focusNode)) {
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

    function ddLines(text) {
      var lines = String(text || '').split(/\r?\n/), at = -1;
      lines.forEach(function (l, k) { if (at === -1 && /_{3,}/.test(l)) at = k; });
      if (at === -1) at = lines.length;
      var keep = function (l) { return l.trim() !== ''; };
      return { lead: lines.slice(0, at).filter(keep), body: lines.slice(at).filter(keep) };
    }
    // Each student's own question order, mixed only within a section (as Class Pass does it, SelfCheckRules.gs):
    // the preview mixes them itself, anew each time.
    function mixSections() {
      var out = [], run = [], curS = '';
      var flush = function () { out = out.concat(shuffled(run, T.seed + '|' + (run[0] ? run[0].id : ''))); run = []; };
      items.forEach(function (it, i) { var sct = it.section || curS; if (i && sct !== curS) flush(); curS = sct; run.push(it); });
      flush();
      items = out; cur = 0;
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
        var multi = !!it.multi, list = el('div', 'sck-ts-choices' + (it.choices.every(function (c) { return c.img; }) ? ' pics' : ''));
        list.setAttribute('role', multi ? 'group' : 'radiogroup');
        list.setAttribute('aria-labelledby', 'sckTsQ');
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
              changed(); render();
              return;
            }
            if (tool === 'cross') {
              var l = (cross[it.id] || []).slice(), k = l.indexOf(n);
              if (k === -1) { l.push(n); var p = picks(it).filter(function (x) { return x !== n; }); answers[it.id] = p.join(','); } else l.splice(k, 1);
              cross[it.id] = l;
              changed(); render();
              return;
            }
            if (out) { var l2 = (cross[it.id] || []).filter(function (x) { return x !== n; }); cross[it.id] = l2; }
            var cur2 = picks(it);
            if (multi) { var i = cur2.indexOf(n); if (i === -1) cur2.push(n); else cur2.splice(i, 1); cur2.sort(function (x, y) { return x - y; }); setAnswer(it, cur2.join(',')); }
            else setAnswer(it, String(n));
            render();
            var again = stage.querySelectorAll('.sck-ts-choice')[pos];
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
        list.setAttribute('aria-labelledby', 'sckTsQ');
        ['True', 'False'].forEach(function (w, k) {
          var b = el('button', 'sck-ts-choice tf');
          b.type = 'button'; b.setAttribute('role', 'radio');
          var on = String(answers[it.id] || '') === String(k + 1);
          b.setAttribute('aria-checked', on ? 'true' : 'false');
          b.appendChild(el('span', 'sck-ts-letter', w.charAt(0)));
          b.appendChild(el('span', 'sck-ts-ctext', w));
          b.addEventListener('click', function () { setAnswer(it, String(k + 1)); render(); var again = stage.querySelectorAll('.sck-ts-choice')[k]; if (again) again.focus(); });
          list.appendChild(b);
        });
        area.appendChild(list);
      },
      dropdown: function (it, area) {
        if (it.dtable && it.dtable.cols && it.dtable.cols.length) area.appendChild(table(it.dtable));
        var body = ddLines(plainQ(it.q)).body, n = 0, total = 0, box = el('div', 'sck-ts-drop');
        body.forEach(function (l) { total += l.split(/_{3,}/).length - 1; });
        var now0 = String(answers[it.id] || '').split(',');
        body.forEach(function (line) {
          var p = el('div', 'sck-ts-dline'), parts = line.split(/_{3,}/);
          parts.forEach(function (txt, k) {
            if (txt) p.appendChild(document.createTextNode(txt));
            if (k === parts.length - 1) return;
            var j = n++, sel = el('select', 'sck-ts-select');
            sel.setAttribute('aria-label', 'Box ' + (j + 1) + ' of ' + total);
            var o0 = el('option', null, 'Choose'); o0.value = ''; sel.appendChild(o0);
            it.choices.forEach(function (c, m) { var o = el('option', null, c.t); o.value = String(m + 1); sel.appendChild(o); });
            sel.value = now0[j] || '';
            sel.addEventListener('change', function () {
              var v = String(answers[it.id] || '').split(',');
              while (v.length < total) v.push('');
              v[j] = sel.value;
              setAnswer(it, v.slice(0, total).join(','));
            });
            p.appendChild(sel);
          });
          box.appendChild(p);
        });
        area.appendChild(box);
      },
      grid: function (it, area) {
        var t = el('table', 'sck-ts-grid'), hr = el('tr'), now0 = String(answers[it.id] || '').split(',');
        hr.appendChild(el('th', null, ''));
        it.choices.forEach(function (c) { var th = el('th', null, c.t); th.scope = 'col'; hr.appendChild(th); });
        var thead = el('thead'); thead.appendChild(hr); t.appendChild(thead);
        var tb = el('tbody');
        it.grid.forEach(function (rowText, r) {
          var tr = el('tr'), th = el('th', null, rowText);
          th.scope = 'row'; th.id = 'sckTsG' + r;
          tr.appendChild(th);
          it.choices.forEach(function (c, j) {
            var td = el('td'), lab = el('label'), inp = el('input');
            inp.type = 'radio'; inp.name = 'sckTsGrid' + r; inp.value = String(j + 1);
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
        inp.setAttribute('aria-labelledby', 'sckTsQ');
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
        box.setAttribute('aria-labelledby', 'sckTsQ');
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

    function table(t) {
      var tb = el('table', 'sck-ts-data'), hr = el('tr');
      t.cols.forEach(function (c) { hr.appendChild(el('th', null, c)); });
      var thead = el('thead'); thead.appendChild(hr); tb.appendChild(thead);
      var body = el('tbody');
      t.rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (v) { tr.appendChild(el('td', null, v)); }); body.appendChild(tr); });
      tb.appendChild(body);
      return tb;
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
        var pr = el('div', 'sck-ts-swatches');
        PEN_COLORS.forEach(function (c) {
          var b = el('button', 'sck-ts-swatch pen'); b.type = 'button'; b.style.background = c[0];
          b.setAttribute('aria-label', c[1] + ' pen'); b.title = c[1] + ' pen';
          b.setAttribute('aria-pressed', penMode === 'pen' && penColor === c[0] ? 'true' : 'false');
          b.addEventListener('click', function () { penColor = c[0]; penMode = 'pen'; setTool('pad'); });
          pr.appendChild(b);
        });
        [['erase', 'Eraser', 'eraser'], ['undo', 'Undo', 'undo'], ['clear', 'Clear the drawing', 'trash']].forEach(function (c) {
          var b = el('button', 'sck-ts-swatch icon'); b.type = 'button'; b.innerHTML = ICON[c[2]];
          b.setAttribute('aria-label', c[1]); b.title = c[1];
          if (c[0] === 'erase') b.setAttribute('aria-pressed', penMode === 'erase' ? 'true' : 'false');
          b.addEventListener('click', function () {
            var id = items[cur].id, p = pads[id];
            if (c[0] === 'erase') { penMode = penMode === 'erase' ? 'pen' : 'erase'; setTool('pad'); return; }
            if (!p) return;
            if (c[0] === 'undo') p.strokes.pop(); else p.strokes = [];
            p.draw();
          });
          pr.appendChild(b);
        });
        help.appendChild(pr);
        var art = stage.querySelector('.sck-ts-q');
        if (art) padFor(art, items[cur]);
      }
    }

    // The scratch pad: a drawing layer over the whole page below the toolbar, one drawing per question, kept while the page is open.
    // Points are kept from the page's middle, so a drawing stays by the question when the window is
    // resized. The bar, the bottom bar and the side arrows sit above it and still work.
    var padCv = null, padRO = null;
    function padFor(art, it) {
      var p = pads[it.id] = pads[it.id] || { strokes: [] };
      padGone();
      var cv = padCv = el('canvas', 'sck-ts-pad');
      cv.setAttribute('aria-hidden', 'true');
      app.appendChild(cv);
      var ctx = cv.getContext('2d'), drawing = null, mid = 0;
      function size() {
        if (padCv !== cv) return;
        var top = stage.offsetTop, w = app.clientWidth, d = window.devicePixelRatio || 1;
        var h = Math.max(app.scrollHeight, window.innerHeight) - top;
        cv.style.top = top + 'px';
        cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d));
        cv.style.width = w + 'px'; cv.style.height = h + 'px';
        mid = w / 2;
        ctx.setTransform(d, 0, 0, d, 0, 0);
        p.draw();
      }
      p.draw = function () {
        if (padCv !== cv) return;
        ctx.clearRect(0, 0, cv.width, cv.height);
        p.strokes.forEach(function (s0) {
          ctx.globalCompositeOperation = s0.erase ? 'destination-out' : 'source-over';
          ctx.strokeStyle = s0.c; ctx.lineWidth = s0.erase ? 22 : 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath();
          s0.pts.forEach(function (q, k) { if (k) ctx.lineTo(q[0] + mid, q[1]); else ctx.moveTo(q[0] + mid, q[1]); });
          if (s0.pts.length === 1) ctx.lineTo(s0.pts[0][0] + mid + 0.1, s0.pts[0][1]);
          ctx.stroke();
        });
        ctx.globalCompositeOperation = 'source-over';
      };
      function at(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left - mid, e.clientY - r.top]; }
      cv.addEventListener('pointerdown', function (e) {
        if (tool !== 'pad' || e.button > 0) return;
        e.preventDefault();
        cv.setPointerCapture(e.pointerId);
        drawing = { c: penColor, erase: penMode === 'erase', pts: [at(e)] };
        p.strokes.push(drawing);
        p.draw();
      });
      cv.addEventListener('pointermove', function (e) { if (!drawing) return; drawing.pts.push(at(e)); p.draw(); });
      ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drawing = null; }); });
      // the page can grow after it is drawn (pictures loading, the help bar opening)
      if (window.ResizeObserver) { padRO = new ResizeObserver(function () { size(); }); padRO.observe(app); padRO.observe(stage); }
      size();
      p.size = size;
    }
    function padGone() {
      if (padRO) { padRO.disconnect(); padRO = null; }
      if (padCv && padCv.parentNode) padCv.parentNode.removeChild(padCv);
      padCv = null;
    }
    function padOff() { /* drawings stay; the layer just stops taking clicks (CSS: .tool-pad) */ }
    window.addEventListener('resize', function () { if (!items[cur]) return; var p = pads[items[cur].id]; if (p && p.size) p.size(); });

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
        var art = stage.querySelector('.sck-ts-q');
        if (!art) return;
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
    function magRefresh() {
      if (!mag) return;
      var art = stage.querySelector('.sck-ts-q');
      mag.inner.innerHTML = '';
      if (!art) return;
      var copy = art.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      Array.prototype.forEach.call(copy.querySelectorAll('canvas'), function (n) { n.parentNode.removeChild(n); });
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
            applyOpt(); render();
          });
          row.appendChild(b);
        });
        body.appendChild(row);
      }
      group('Color contrast', CONTRASTS, 'contrast', 'con');
      group('Zoom', ZOOMS, 'zoom', 'zm');
      modal('Display options', body, [{ label: 'Undo changes', go: function () { opt = before; applyOpt(); render(); } }, { label: 'Done', cls: 'go', focus: true, go: function () { changed(); } }], { wide: true });
    }

    function blockCopyPaste() {
      if (embed) return;
      // Hide questions from Google Lens (Stop copying), as on the other assignment pages (self-check-rules.js)
      if (window.SCK_LENS && settings.hideFromLens === true) window.SCK_LENS({ el: el, root: app }, [app]);
      if (settings.blockCopy !== false) ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function (n) { app.addEventListener(n, function (e) { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || n !== 'contextmenu') e.preventDefault(); }); });
      if (settings.blockPaste !== false) ['paste', 'drop'].forEach(function (n) {
        app.addEventListener(n, function (e) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); setStatus('Pasting is turned off for this test.', 'warn'); } });
      });
    }

    /* ---------------- title and text, label a picture, draw (2026-12-19) ---------------- */
    RENDER.note = function () { /* nothing to answer: the words above are the card */ };
    // Label a picture: a box to type in on each spot of the picture (box 1, box 2 ...). Answer = "a | b | c".
    RENDER.boxes = function (it, area) {
      var bx = it.boxes || [], parts = String(answers[it.id] || '').split('|').map(function (x) { return x.trim(); });
      while (parts.length < bx.length) parts.push('');
      var put = function () { setAnswer(it, parts.slice(0, bx.length).join(' | ')); };
      var input = function (k, b) {
        var t = el('input', 'sck-ts-lbox');
        t.type = 'text'; t.maxLength = 80; t.value = parts[k] || ''; t.spellcheck = false; t.autocomplete = 'off';
        t.setAttribute('aria-label', 'Box ' + (k + 1) + (b.label && !/^Box \d+$/.test(b.label) ? ' (' + b.label + ')' : ''));
        t.placeholder = String(k + 1);
        t.addEventListener('input', function () { parts[k] = t.value.replace(/\|/g, '/'); put(); });
        return t;
      };
      area.appendChild(el('p', 'sck-ts-hint', 'Type a label in each box.'));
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
        if (it.imgCaption) area.appendChild(el('p', 'sck-ts-cap', it.imgCaption));
      } else {
        var list = el('div', 'sck-ts-llist');
        bx.forEach(function (b, k) { var row = el('label', 'sck-ts-lrow'); row.appendChild(el('b', null, String(k + 1))); row.appendChild(input(k, b)); list.appendChild(row); });
        area.appendChild(list);
      }
    };
    // Draw: a pad (pen colors, eraser, undo, clear) on white paper or on the question's picture.
    var DRAW_W = 900, DRAW_GAP = 15000, DRAW_IDLE = 8000;
    var DRAW_COLORS = [['#1f2937', 'Black'], ['#1f5fbf', 'Blue'], ['#c0392b', 'Red'], ['#1e8449', 'Green'], ['#d35400', 'Orange']];
    function drawPad(it) {
      var p = dpads[it.id];
      if (p) return p;
      p = dpads[it.id] = { strokes: [], undone: [], base: null, h: Math.round(DRAW_W * 0.56), color: DRAW_COLORS[0][0], size: 3, erase: false,
        ink: false, dirty: false, lastUp: 0, timer: 0, ready: false, loading: false, note: '' };
      return p;
    }
    function drawImg(src, cb) { var im = new Image(); im.onload = function () { cb(im); }; im.onerror = function () { cb(null); }; im.src = src; }
    // What the pad starts from: the student's saved drawing, else the question's picture, else white paper
    function drawLoad(it, p, done) {
      if (p.ready || p.loading) return;
      p.loading = true;
      var fin = function (im) { p.loading = false; p.ready = true; if (im) { p.base = im; p.h = Math.min(Math.round(DRAW_W * im.naturalHeight / Math.max(1, im.naturalWidth)), 1100); } done(); };
      var fromPicture = function () {
        if (!it.img) { fin(null); return; }
        if (/^\//.test(it.img)) { drawImg(it.img, fin); return; }
        api.ask('checkUpPicture', { id: A.id, q: it.id }).then(function (r) {
          if (r && r.ok && r.data) drawImg('data:' + r.mime + ';base64,' + r.data, fin);
          else { p.note = 'picture'; fin(null); }
        }, function () { p.note = 'picture'; fin(null); });
      };
      if (!answers[it.id] || preview) { fromPicture(); return; }
      api.ask('checkMyUpload', { id: A.id, q: it.id }).then(function (r) {
        if (r && r.ok && r.data) { p.ink = true; drawImg('data:' + r.mime + ';base64,' + r.data, fin); } else fromPicture();
      }, fromPicture);
    }
    function drawPaint(p, cv) {
      var ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      p.strokes.forEach(function (s0) {
        ctx.globalCompositeOperation = s0.erase ? 'destination-out' : 'source-over';
        ctx.strokeStyle = s0.c; ctx.lineWidth = s0.erase ? 26 : s0.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        s0.pts.forEach(function (q, k) { if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
        if (s0.pts.length === 1) ctx.lineTo(s0.pts[0][0] + 0.1, s0.pts[0][1]);
        ctx.stroke();
      });
      ctx.globalCompositeOperation = 'source-over';
    }
    RENDER.draw = function (it, area) {
      var p = drawPad(it), box = el('div', 'sck-ts-draw');
      area.appendChild(box);
      var paint = function () {
        box.innerHTML = '';
        if (!p.ready) { box.appendChild(el('p', 'sck-ts-hint', 'Getting your drawing paper...')); return; }
        var tools2 = el('div', 'sck-ts-dtools');
        tools2.setAttribute('role', 'toolbar'); tools2.setAttribute('aria-label', 'Drawing tools');
        DRAW_COLORS.forEach(function (c) {
          var b = el('button', 'sck-ts-dcol' + (!p.erase && p.color === c[0] ? ' on' : ''));
          b.type = 'button'; b.style.background = c[0]; b.title = c[1]; b.setAttribute('aria-label', c[1] + ' pen'); b.setAttribute('aria-pressed', !p.erase && p.color === c[0] ? 'true' : 'false');
          b.addEventListener('click', function () { p.color = c[0]; p.erase = false; paint(); });
          tools2.appendChild(b);
        });
        [[3, 'Thin'], [7, 'Thick']].forEach(function (z) {
          var b = button(z[1], 'soft sck-ts-dsz' + (!p.erase && p.size === z[0] ? ' on' : ''));
          b.setAttribute('aria-pressed', !p.erase && p.size === z[0] ? 'true' : 'false');
          b.addEventListener('click', function () { p.size = z[0]; p.erase = false; paint(); });
          tools2.appendChild(b);
        });
        var er = button('Eraser', 'soft' + (p.erase ? ' on' : ''));
        er.setAttribute('aria-pressed', p.erase ? 'true' : 'false');
        er.addEventListener('click', function () { p.erase = !p.erase; paint(); });
        tools2.appendChild(er);
        var un = button('Undo', 'soft'); un.disabled = !p.strokes.length;
        un.addEventListener('click', function () { if (!p.strokes.length) return; p.undone.push(p.strokes.pop()); changedInk(); paint(); });
        tools2.appendChild(un);
        var re = button('Redo', 'soft'); re.disabled = !p.undone.length;
        re.addEventListener('click', function () { if (!p.undone.length) return; p.strokes.push(p.undone.pop()); changedInk(); paint(); });
        tools2.appendChild(re);
        var cl = button('Clear', 'soft');
        cl.disabled = !p.strokes.length;
        cl.addEventListener('click', function () { if (!p.strokes.length) return; p.undone = p.strokes.slice().reverse(); p.strokes = []; changedInk(); paint(); });
        tools2.appendChild(cl);
        box.appendChild(tools2);
        var paper = el('div', 'sck-ts-paper');
        paper.style.aspectRatio = DRAW_W + ' / ' + p.h;
        // fits a Chromebook screen without scrolling: never taller than the room under the question
        paper.style.maxWidth = 'calc((100vh - 330px) * ' + (DRAW_W / p.h).toFixed(4) + ')';
        var under = el('canvas', 'sck-ts-under'), cv = el('canvas', 'sck-ts-ink');
        under.width = cv.width = DRAW_W; under.height = cv.height = p.h;
        var uc = under.getContext('2d');
        uc.fillStyle = '#fff'; uc.fillRect(0, 0, DRAW_W, p.h);
        if (p.base) uc.drawImage(p.base, 0, 0, DRAW_W, p.h);
        cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Drawing area. Draw your answer here with the mouse, a finger or a pen.');
        paper.appendChild(under); paper.appendChild(cv);
        box.appendChild(paper);
        if (p.note === 'picture' && it.img) { var pic = el('img', 'sck-ts-dpic'); pic.src = it.img; pic.alt = it.imgCaption || 'Picture for this question'; box.insertBefore(pic, paper); }
        drawPaint(p, cv);
        var drawing = null;
        var at = function (e) { var r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * DRAW_W / r.width * 10) / 10, Math.round((e.clientY - r.top) * p.h / r.height * 10) / 10]; };
        cv.addEventListener('pointerdown', function (e) {
          if (e.button > 0 || submitted) return;
          e.preventDefault();
          try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
          drawing = { c: p.color, w: p.size, erase: p.erase, pts: [at(e)] };
          p.strokes.push(drawing); p.undone = [];
          drawPaint(p, cv);
        });
        cv.addEventListener('pointermove', function (e) { if (!drawing) return; drawing.pts.push(at(e)); drawPaint(p, cv); });
        var end = function () { if (!drawing) return; drawing = null; changedInk(); var u = tools2.querySelectorAll('button'); u[u.length - 3].disabled = false; u[u.length - 1].disabled = false; };
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
        var st0 = el('p', 'sck-ts-dstate', p.dirty ? 'Drawing not saved yet' : answers[it.id] ? 'Drawing saved' : '');
        st0.setAttribute('aria-live', 'polite');
        box.appendChild(st0);
      };
      var changedInk = function () { p.ink = p.strokes.length > 0 || !!p.base && !!answers[it.id]; p.dirty = true; drawSaveSoon(it, DRAW_IDLE); var s1 = box.querySelector('.sck-ts-dstate'); if (s1) s1.textContent = 'Drawing not saved yet'; };
      p.repaint = function () { if (box.isConnected) paint(); };
      paint();
      // after the page has put the box on screen (a pad with no picture is ready at once)
      if (!p.ready) setTimeout(function () { drawLoad(it, p, function () { p.repaint(); }); }, 0);
    };
    // The picture saved: the paper and the ink as one PNG
    function drawPng(it) {
      var p = dpads[it.id], c = document.createElement('canvas');
      c.width = DRAW_W; c.height = p.h;
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, DRAW_W, p.h);
      if (p.base) x.drawImage(p.base, 0, 0, DRAW_W, p.h);
      var ink = document.createElement('canvas'); ink.width = DRAW_W; ink.height = p.h; drawPaint(p, ink);
      x.drawImage(ink, 0, 0);
      return c.toDataURL('image/png');
    }
    function drawSaveSoon(it, ms) {
      var p = dpads[it.id];
      if (!p || !p.dirty) return;
      clearTimeout(p.timer);
      var wait = Math.max(ms, p.lastUp ? DRAW_GAP - (Date.now() - p.lastUp) : 0);
      p.timer = setTimeout(function () { drawSave(it); }, wait);
    }
    function drawSave(it, cb) {
      var p = dpads[it.id];
      cb = cb || function () {};
      if (!p || !p.dirty || preview || submitted && !cb.flush) { cb(); return; }
      if (inflight || upflight) { clearTimeout(p.timer); p.timer = setTimeout(function () { drawSave(it, cb); }, 700); return; }
      var data;
      try { data = drawPng(it); } catch (e) { p.dirty = false; cb(); return; }   // a picture the browser won't let a page save
      p.dirty = false; upflight = true; p.lastUp = Date.now();
      var say = function (t) { var s1 = stage && stage.querySelector('.sck-ts-k-draw .sck-ts-dstate'); if (s1 && items[cur] === it) s1.textContent = t; };
      say('Saving your drawing...');
      api.ask('checkUpload', { id: A.id, q: it.id, mime: 'image/png', data: data.replace(/^data:[^,]*,/, '') }).then(function (r) {
        upflight = false;
        if (r && r.ok) { if (r.answer) answers[it.id] = r.answer; say('Drawing saved'); cb(); return; }
        if (r && r.error === 'paused') { showPaused(); cb(); return; }
        if (r && (r.error === 'done' || r.error === 'closed' || r.error === 'missing')) { cb(); return; }
        p.dirty = true; say('Drawing not saved yet. Trying again...'); clearTimeout(p.timer); p.timer = setTimeout(function () { drawSave(it, cb); }, 6000);
      }, function () { upflight = false; p.dirty = true; say('Drawing not saved yet. Trying again...'); clearTimeout(p.timer); p.timer = setTimeout(function () { drawSave(it, cb); }, 6000); });
    }
    function drawWaiting() { return Object.keys(dpads).some(function (k) { return dpads[k].dirty; }); }
    function drawSaveAll() { items.forEach(function (it) { if (it.kind === 'draw' && dpads[it.id] && dpads[it.id].dirty) drawSave(it); }); }
    // Before submitting: every drawing saved (up to a minute), one at a time
    function drawFlush(cb) {
      var t0 = Date.now();
      (function next() {
        var it = items.filter(function (x) { return x.kind === 'draw' && dpads[x.id] && dpads[x.id].dirty; })[0];
        if (!it || Date.now() - t0 > 60000) { if (!upflight || Date.now() - t0 > 60000) { cb(); return; } setTimeout(next, 400); return; }
        clearTimeout(dpads[it.id].timer);
        var done = function () { setTimeout(next, 50); }; done.flush = true;
        drawSave(it, done);
      })();
    }

    /* ---------------- question list, review, submit ---------------- */
    function tile(it, k, onPick, big) {
      var t = el('button', 'sck-ts-tile' + (answered(it) ? ' done' : ' open') + (k === cur ? ' here' : '') + (big ? ' big' : ''));
      t.type = 'button';
      var lockedBack = T.noBack && k < cur;
      t.disabled = lockedBack;
      t.appendChild(el('b', null, isNote(it) ? 'i' : String(qNo(k))));
      if (big) t.appendChild(el('span', 'sck-ts-tq', plainQ(it.q).replace(/_{3,}/g, '___').slice(0, 90)));
      t.appendChild(el('span', 'sck-ts-tstate', isNote(it) ? 'Reading' : answered(it) ? 'Answered' : 'Not answered'));
      if (bm[it.id]) { var f = el('i', 'sck-ts-tflag'); f.innerHTML = ICON.flag; t.appendChild(f); }
      t.setAttribute('aria-label', qName(k) + (isNote(it) ? '' : ', ' + (answered(it) ? 'answered' : 'not answered')) + (bm[it.id] ? ', bookmarked' : '') + (k === cur ? ', you are here' : ''));
      t.addEventListener('click', function () { onPick(k); });
      return t;
    }
    function legend() {
      var l = el('div', 'sck-ts-legend');
      var n = answeredCount();
      l.appendChild(el('span', 'done', plural(n, 'answered', 'answered')));
      l.appendChild(el('span', 'open', (qCount() - n) + ' not answered'));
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
      body.appendChild(g);
      var btns = [{ label: 'Close' }];
      if (!T.noBack) btns.push({ label: 'Review all answers', cls: 'go', go: showReview });
      m = modal('Questions', body, btns, { wide: true, focus: g.querySelector('.here') });
    }
    function showReview() {
      setTool('');
      if (mag) toggleMag();
      padGone();
      stage.innerHTML = '';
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
      box.appendChild(g);
      var row = el('div', 'sck-ts-revbtns');
      var back = button('Back to the questions', 'soft', 'back'), sub = button(preview ? 'Submit (preview)' : W('Submit test'), 'go');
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
      body.appendChild(el('p', null, 'You answered ' + n + ' of ' + qCount() + ' questions. Once you submit, you can\'t change your answers.'));
      var btns = [{ label: 'Cancel' }];
      var first = -1; items.forEach(function (it, k) { if (first === -1 && !answered(it)) first = k; });
      if (first !== -1 && !(T.noBack && first < cur)) btns.push({ label: 'Go to question ' + qNo(first), go: function () { cur = -1; go(first); } });
      btns.push({ label: 'Submit', cls: 'go', go: function () { submit(false); } });
      modal(W('Submit your test?'), body, btns, { alert: true });
    }
    function submit(auto) {
      if (submitted) return;
      submitted = true;
      stopClock();
      clearTimeout(saveTimer);
      setStatus(W(auto ? 'Time is up. Submitting your test...' : 'Submitting your test...'), '');
      drawFlush(function () { send0(); });
      function send0() {
      var data = payload();
      (function send(tries) {
        api.ask('checkTestSubmit', data).then(function (r) {
          if (r && r.ok) { finished(r, auto); return; }
          if (r && (r.error === 'done' || r.error === 'closed')) { submitted = false; reopen(r.message); return; }
          if (r && r.error === 'paused') { submitted = false; showPaused(); return; }
          again(tries);
        }, function () { again(tries); });
      })(0);
      function again(tries) {
        setStatus('Couldn\'t submit yet. Your answers are still here. Trying again...', 'warn');
        showOffline(true);
        setTimeout(function () { var r0 = submitted; submitted = false; if (r0) { submitted = true; api.ask('checkTestSubmit', data).then(function (r) { if (r && r.ok) finished(r, auto); else again(tries + 1); }, function () { again(tries + 1); }); } }, 6000);
      }
      }
    }
    function finished(r, auto) {
      submitted = true;
      stopClock();
      leaveFull();
      showDone({ review: r.review, check: r.check, submitted: r.submitted, timeUp: r.timeUp || auto, again: r.again, againLater: r.againLater, classroom: r.classroom, preview: r.preview, bands: r.bands });
    }

    /* ---------------- done, paused, exit ---------------- */
    function answerWords(it, a) {
      a = String(a || '').trim();
      if (!a) return 'No answer';
      if (it.kind === 'draw') return 'a drawing';
      if (it.kind === 'boxes') return a.split('|').map(function (x, k) { return (k + 1) + '. ' + (x.trim() || '(blank)'); }).join('  ');
      if (it.kind === 'choice') { var order = choiceOrder(it); return a.split(',').map(function (n) { var c = it.choices[Number(n) - 1]; var pos = order.indexOf(Number(n)); return c ? (LETTERS[pos] || '') + '. ' + (c.t || 'a picture') : ''; }).filter(Boolean).join('; '); }
      if (it.kind === 'truefalse') return a === '1' ? 'True' : a === '2' ? 'False' : a;
      if (it.kind === 'dropdown') return '\n' + a.split(',').map(function (n, k) { var c = it.choices[Number(n) - 1]; return 'Blank ' + (k + 1) + ': ' + (c ? c.t : '(blank)'); }).join('\n');
      if (it.kind === 'grid') return '\n' + a.split(',').map(function (n, k) { var c = it.choices[Number(n) - 1]; return (it.grid[k] || '') + ': ' + (c ? c.t : '(blank)'); }).join('\n');
      return a;
    }
    function rightWords(it, right) {
      if (!right) return '';
      if (it.kind === 'choice') { var order = choiceOrder(it); return right.map(function (n) { var c = it.choices[n - 1]; return (LETTERS[order.indexOf(n)] || '') + '. ' + (c && c.t || 'a picture'); }).join('; '); }
      if (it.kind === 'truefalse') return right[0] === 1 ? 'True' : 'False';
      if (it.kind === 'dropdown') return '\n' + right.map(function (n, k) { return 'Blank ' + (k + 1) + ': ' + (it.choices[n - 1] ? it.choices[n - 1].t : ''); }).join('\n');
      if (it.kind === 'grid') return '\n' + right.map(function (n, k) { return it.grid[k] + ': ' + (it.choices[n - 1] ? it.choices[n - 1].t : ''); }).join('\n');
      return '';
    }
    var MARK = { correct: ['✓', 'Correct'], partial: ['½', 'Partly right'], incorrect: ['✕', 'Not right'], blank: ['', 'Not answered'] };
    function showDone(d) {
      focusMode(false);
      if (line) toggleLine();
      app = null; stopClock();
      root.innerHTML = '';
      teacherBar();
      var box = el('section', 'sck-ts-done');
      var icon = el('div', 'sck-ts-doneicon'); icon.innerHTML = ICON.check; box.appendChild(icon);
      if (d.preview) leaveFull();
      box.appendChild(el('h1', null, d.preview ? 'Preview submitted' : W('Your test is submitted')));
      box.appendChild(el('p', 'sck-ts-who', A.title));
      if (d.timeUp) box.appendChild(el('p', 'sck-ts-msg', W('Time ran out, so your test was submitted with the answers you saved.')));
      if (d.submitted && !d.preview) box.appendChild(el('p', null, 'Submitted ' + api.stamp(d.submitted) + '.'));
      if (d.preview) box.appendChild(el('p', null, 'Preview: nothing was saved. This is what a student sees once scores show (' + whatWords(d.review && d.review.what || T.what) + ').'));
      var rv = d.review;
      if (rv) {
        var sc = el('div', 'sck-ts-score');
        sc.appendChild(el('span', 'sck-ts-scorelbl', 'Your score'));
        sc.appendChild(el('b', null, api.num(rv.score) + ' / ' + rv.outOf));
        sc.appendChild(el('span', 'sck-ts-pct', rv.pct + '%'));
        box.appendChild(sc);
        if (rv.items) box.appendChild(reviewList(rv));
      } else if (!d.preview) box.appendChild(el('p', 'sck-ts-wait', 'Your teacher will share your score later.'));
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
        gc.appendChild(document.createTextNode('Now click Mark as done in '));
        var link = d.classroom || A.classroom || 'https://classroom.google.com/h';
        if (link) { var a = el('a', null, 'Google Classroom'); a.href = link; a.target = '_blank'; a.rel = 'noopener'; gc.appendChild(a); }
        else gc.appendChild(document.createTextNode('Google Classroom'));
        gc.appendChild(document.createTextNode('.'));
        box.appendChild(gc);
      }
      var row = el('div', 'sck-ts-startbtns');
      if (d.preview) {
        var again0 = button('Try the preview again', 'go');
        again0.addEventListener('click', function () { answers = {}; bm = {}; cross = {}; hl = {}; pads = {}; cur = 0; submitted = false; endAt = 0; showStart(); });
        row.appendChild(again0);
      } else {
        var list2 = el('a', 'sck-ts-btn soft', 'Back to Google Classroom'); list2.href = d.classroom || A.classroom || 'https://classroom.google.com/h'; row.appendChild(list2);
        if (d.again) {
          var re = button(W('Retake the test'), 'soft');
          re.addEventListener('click', function () {
            var nextAtt = (st.att || 1) + 1;
            modal(W('Retake the test?'), 'This starts attempt ' + nextAtt + ofAll(T.attempts || nextAtt) + ' with blank answers' + (T.minutes ? ' and a fresh clock of ' + plural(T.minutes, 'minute') : '') + '. Your new attempt becomes your grade.',
              [{ label: 'Not now' }, { label: 'Start attempt ' + nextAtt, cls: 'go', go: function () {
                re.disabled = true;
                api.ask('checkTestStart', { id: A.id, v: visit, again: true }).then(function (r) { if (r && r.test) { submitted = false; load(r); startFull(); route(); } else { re.disabled = false; api.say(api.problem(r)); } }, function () { re.disabled = false; });
              } }]);
          });
          row.appendChild(re);
        }
      }
      box.appendChild(row);
      root.appendChild(box);
      var h = box.querySelector('h1'); h.tabIndex = -1; h.focus();
    }
    // The question by question review: rv = a review from the sheet (scTsReview). every: the preview's answer check, which
    // names the correct answer under every question, right or not.
    function reviewList(rv, every) {
      var list = el('ol', 'sck-ts-rlist');
      items.forEach(function (it, k) {
        var o = rv.items[it.id];
        if (!o || isNote(it)) return;
        var li = el('li', 'sck-ts-ritem ' + (o.unscored ? 'unscored' : o.status));
        var top = el('div', 'sck-ts-rtop');
        top.appendChild(el('b', 'sck-ts-rnum', String(qNo(k))));
        var mk = MARK[o.unscored ? 'blank' : o.status] || MARK.blank;
        var m = el('span', 'sck-ts-rmark', o.unscored ? '' : mk[0]); m.setAttribute('aria-label', o.unscored ? 'Read by your teacher' : mk[1]); top.appendChild(m);
        top.appendChild(el('span', 'sck-ts-rq', plainQ(it.q).replace(/_{3,}/g, '___')));
        top.appendChild(el('span', 'sck-ts-rpts', o.unscored ? 'Read by your teacher' : api.num(o.pts) + ' / ' + api.num(o.of)));
        li.appendChild(top);
        li.appendChild(el('p', 'sck-ts-rans', 'Your answer: ' + answerWords(it, answers[it.id])));
        if (o.message) li.appendChild(el('p', 'sck-ts-rfb', o.message));
        var rw = rightWords(it, o.right);
        if (rw && (every || o.status !== 'correct')) li.appendChild(el('p', 'sck-ts-rright', 'Correct answer: ' + rw));
        if (o.example && o.status !== 'correct') li.appendChild(el('p', 'sck-ts-rright', 'A strong answer: ' + o.example));
        if (o.explain) li.appendChild(el('p', 'sck-ts-rexp', o.explain));
        // The teacher's comment on this answer (the Results tab's Students and Questions views)
        if (o.note) li.appendChild(el('p', 'sck-ts-rnote', 'Your teacher: ' + o.note));
        list.appendChild(li);
      });
      return list;
    }
    function whatWords(w) { return w === 'score' ? 'the score only' : w === 'all' ? 'the score, feedback and correct answers' : 'the score and which questions they got right and missed'; }

    function showPaused(why) {
      focusMode(false);
      stopClock();
      clearTimeout(saveTimer);
      if (line) toggleLine();
      app = null;
      root.innerHTML = '';
      var box = el('section', 'sck-ts-done paused');
      var icon = el('div', 'sck-ts-doneicon'); icon.innerHTML = ICON.lock; box.appendChild(icon);
      box.appendChild(el('h1', null, W('Your test is paused')));
      var w = why || st.why;
      box.appendChild(el('p', null, w === 'left' ? W('You left the test page too many times.') : w === 'sitting' ? W('This test has to be finished in one sitting, and it was opened again in a new page.') : W('Your teacher paused your test.')));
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
      if (preview) { submitted = false; stopClock(); leaveFull(); showStart(); return; }
      var body = T.oneSitting ? W('This test has to be finished in one sitting. If you leave now, your test pauses, and your teacher has to let you back in.') :
        endAt ? 'Your answers are saved, but the clock keeps running while you are away. You have ' + mmss((endAt - now()) / 1000) + ' left.' :
        'Your answers are saved. You can come back and finish it later.';
      modal(W('Leave the test?'), body, [{ label: W('Stay in the test'), cls: 'go', focus: true }, { label: 'Exit', cls: 'soft', go: function () {
        saveNow();
        var leaving = function () { if (inflight || dirty) { setTimeout(leaving, 300); return; } leaveFull(); location.href = A.classroom || 'https://classroom.google.com/h'; };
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
      tools0.appendChild(per); tools0.appendChild(refresh); tools0.appendChild(when);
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
          [['all', 'All periods']].concat(ps.map(function (p) { return [p, /^\d+$/.test(p) ? 'Period ' + p : p]; })).forEach(function (o) { var x = el('option', null, o[1]); x.value = o[0]; per.appendChild(x); });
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
        rows.sort(function (x, y) { return (RANK[x.status] - RANK[y.status]) || String(x.period).localeCompare(String(y.period), undefined, { numeric: true }) || String(x.name).localeCompare(String(y.name)); });
        var n = { 'Not started': 0, 'In progress': 0, 'Paused': 0, 'Submitted': 0, 'Time ran out': 0, 'On a break': 0 };
        rows.forEach(function (x) { n[x.status] = (n[x.status] || 0) + 1; });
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
          if (x.accom) { var ac = el('div', 'sck-ts-accom', x.accom); ac.title = 'Test accommodations (the Accommodations button sets them for every test)'; who.appendChild(ac); }
          tr.appendChild(who);
          var stc = el('td'), chip = el('span', 'sck-ts-chip ' + ({ 'Not started': 'idle', 'In progress': 'busy', 'On a break': 'busy', 'Paused': 'pause', 'Submitted': 'sub', 'Time ran out': 'sub' })[x.status], x.status);
          stc.appendChild(chip);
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
          tr.appendChild(el('td', x.left ? 'warn' : null, x.left ? plural(x.left, 'time') + (x.away ? ' (' + mmss(x.away) + ')' : '') : ''));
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
          if (done && !(selfRetake && x.att < data.attempts)) act.appendChild(actBtn('Let retake', 'checkTestRetake', x,
            name + ' can take the test again now (attempt ' + (x.att + 1) + '). Their submitted answers stay in their record, and the new attempt becomes their grade.'));
          if (!done && data.minutes !== 0 && T.minutes) act.appendChild(timeBtn(x));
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
          [['read', 'Read aloud'], ['big', 'Larger text'], ['breaks', 'Breaks that stop the clock'], ['calc', 'A calculator on every test'],
            ['free', 'No full screen lock (no cover when they leave full screen, and side by side doesn\'t count; leaving the tab still does)'],
            ['spell', 'Spelling help on every test (even when a test turns it off)']].forEach(function (k) {
            var lab = el('label', 'sck-ts-check'), cb = el('input');
            cb.type = 'checkbox'; cb.checked = !!ac[k[0]];
            lab.appendChild(cb); lab.appendChild(el('span', null, k[1]));
            body.appendChild(lab); boxes[k[0]] = cb;
          });
          body.appendChild(el('p', 'sck-ts-why', 'These follow ' + (x.name || 'this student') + ' on every test. A test they already started keeps its clock.'));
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
        sum.appendChild(el('span', 'sck-ts-relstate', done ? 'From ' + plural(done, 'submitted test') + (chosen === 'all' ? '' : ' in this period') + '. Hardest first.' : 'No one has submitted yet.'));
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
        if (!its.length) { sum.appendChild(el('span', 'sck-ts-relstate', 'This test has no written answers.')); return; }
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
          rows.forEach(function (x) {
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
              saved.textContent = x.mine != null ? 'Your score' : 'Key words';
              inp.addEventListener('change', function () {
                var v = inp.value === '' ? null : Number(inp.value);
                saved.textContent = 'Saving...';
                api.ask('checkTestGrade', { id: A.id, code: x.code, qid: r.qid, pts: v }).then(function (g) {
                  if (!g || !g.ok) { saved.textContent = api.problem(g); return; }
                  saved.textContent = v == null ? 'Key words' : 'Saved. Test score ' + api.num(g.score) + ' / ' + data.outOf;
                }, function () { saved.textContent = api.problem(null); });
              });
              top2.appendChild(pl); top2.appendChild(saved);
            }
            card.appendChild(top2);
            card.appendChild(el('p', 'sck-ts-wans' + (x.answer ? '' : ' none'), x.answer || 'No answer'));
            box.appendChild(card);
          });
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

    route();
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

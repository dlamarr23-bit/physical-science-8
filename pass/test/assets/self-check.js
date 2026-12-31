/* Self-Check, the page at /check/ (lib/self-check.mjs).
   /check/?a=<id>  one assignment: the student types answers, presses Check for a color and a hint,
                   and presses Turn in at the end. Answers save to Class Pass a few seconds after
                   typing stops. The teacher sees the same page as a preview: checked, never saved.
   /check/         a student's list of their class's Self-Checks, or the teacher's list of every
                   assignment with its Classroom state and how the class is doing.
   Nothing is kept in this browser, and the answer keys never reach it. Every request goes through
   Class Pass (IS8ClassPass.send), one at a time, so a Check never races a save. */
(function () {
  var root = document.getElementById('sckRoot');
  if (!root) return;
  var CP = window.IS8ClassPass;
  // Every button shows a mouse-over tip: its own title, else its spoken name,
  // else its words. Set the first time the mouse reaches it, so buttons drawn later get one too.
  document.addEventListener('mouseover', function (e) {
    var b = e.target.closest && e.target.closest('button:not(.sck-ts-choice):not([role="radio"]):not([role="checkbox"]), [role="button"], a.sck-btn');
    if (!b || b.title || b.hasAttribute('data-notip')) return;
    var t = (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) b.title = t.slice(0, 160);
  });
  var id = (/[?&]a=([a-z0-9]{4,20})\b/.exec(location.search) || [])[1] || '';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(text, cls) { var b = el('button', 'sck-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; return b; }
  function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function dueText(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    return 'Due ' + d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + clock(ms);
  }
  // The due date and what comes after it: { due, after }. The closing day is only said as the end of late work, never as a second due date.
  function dueWords(A) {
    var x = A.extra && A.extra.rules || {}, late = x.late, past = A.due && Date.now() > A.due, end = x.closeAt > A.due ? dueText(x.closeAt).slice(4) : '', out = { due: dueText(A.due), after: '' };
    if (!A.due || !late || A.open === false || x.closeAt && x.closeAt <= A.due) return out;
    out.due = past ? 'This was d' + out.due.slice(1) + '.' : out.due + ', for full credit';
    out.after = (past ? 'Points you earn now are late and lose ' + late + '%.' : 'Points you earn after that lose ' + late + '%.') + (end ? ' No work is taken after ' + end + '.' : '');
    return out;
  }
  function pts(n) { return n + (n === 1 ? ' point' : ' points'); }
  function num(n) { return String(Math.round(n * 10) / 10); }
  var LOAD = window.SCK_LOAD || { step: function () {}, done: function () {}, problem: function () {} };   // test-loading.js
  var COVER = window.SCK_COVER || { off: function () {} };   // test-cover.js
  function say(text) { COVER.off(); LOAD.problem(); root.innerHTML = ''; root.appendChild(el('h1', null, 'Assignments')); root.appendChild(el('p', 'sck-say', text)); }

  /* ---- one request at a time ---- */
  var line = Promise.resolve();
  function ask(action, data) {
    var run = function () { return CP.send(action, data || {}); };
    var p = line.then(run, run);
    line = p.then(function () {}, function () {});
    return p;
  }

  if (!CP) { say('Class Pass did not load. Reload the page to try again.'); return; }
  // There is no list page: /check/ without an
  // assignment in the link is "Page not found". Students reach their work only through the links in Google Classroom.
  if (!id) { location.replace('/404.html'); return; }

  CP.ready(function (s) {
    if (!s.signedIn) return signInCard(s);
    openOne(s);
  });

  // A review game (SelfCheckGame.gs) has a page of its own, /pass/test/game/. What was asked for just now goes along (game-host.js takes it
  // once, within a minute), so the game opens without asking again. The # part stays: it can hold a one-student link.
  function playGame(game) {
    try { sessionStorage.setItem('ps8-game-open', JSON.stringify({ a: id, at: Date.now(), m: CP.mark(), s: game })); } catch (e) { /* the game asks by itself */ }
    location.replace('/pass/test/game/' + location.search + location.hash);
  }
  // The same for a Video Check (SelfCheckWatch.gs): /pass/test/video/, video-host.js
  function playVideo(watch) {
    try { sessionStorage.setItem('ps8-video-open', JSON.stringify({ a: id, at: Date.now(), m: CP.mark(), s: watch })); } catch (e) { /* the page asks by itself */ }
    location.replace('/pass/test/video/' + location.search.replace(/&part=\d\b/, '') + location.hash);
  }

  // And for a Live Lesson (SelfCheckLesson.gs): /pass/test/lesson/, lesson-host.js. His remote and the board have a page of their own
  function playLesson(lesson, teacher) {
    if (teacher && /[?&]mode=(remote|board)\b/.test(location.search)) { location.replace('/pass/test/lesson/teacher/' + location.search); return; }
    try { sessionStorage.setItem('ps8-lesson-open', JSON.stringify({ a: id, at: Date.now(), m: CP.mark(), s: lesson })); } catch (e) { /* the page asks by itself */ }
    location.replace('/pass/test/lesson/' + location.search + location.hash);
  }

  function signInCard(s) {
    COVER.off();
    LOAD.problem();
    root.innerHTML = '';
    root.appendChild(el('h1', null, 'Assignments'));
    var box = el('div', 'sck-card sck-signin');
    box.appendChild(el('p', null, s.guest ? 'Guest passes cannot open assignments. Students sign in with their school Google account.' : s.again ? 'Your sign-in ran out. Sign in again to open your assignment.' : 'Sign in with Class Pass so your answers save and go to your teacher.'));
    root.appendChild(box);
    if (s.guest) return;
    var spot = el('div'), msg = el('p', 'cp-msg');
    box.appendChild(spot);
    box.appendChild(msg);
    CP.signInButton(spot, msg, function () { location.reload(); });
  }

  function problem(r) {
    return r && r.message ? r.message : r && r.error === 'Not found.' ? 'Class Pass needs its update first (Dashboard, Class Pass code, Update now).' : 'Class Pass did not answer. Try again in a minute.';
  }

  /* ---- the teacher's list: the Assignment Launchpad, on the Dashboard ---- */


  /* ---- one assignment, in the earlier app's student template ----
     The layout, colors and words follow his Self-Check page: the title and who line, the
     directions in a blue box, the progress box that stays at the top (color bar, counts, Grade, Jump to), a blue
     strip for each section, each question in a gray box with a black number, the answer box that colors itself,
     the black bar with the feedback and Check, one-line answers beside their question, and I'm finished. */
  var INTRO = 'Type each answer in the box under its question, then press Check (or just click out of the box). The box colors itself: green = complete, yellow = partial, red = try again. Your work saves automatically. Answer in full sentences, in your own words. Do not copy and paste your answer from online.';
  var FINISH_MESSAGE = 'This will submit your assignment and take you to Google Classroom, where you click Mark as done.';
  var MARKS = { correct: '✓', partial: '½', incorrect: '✕' };

  /* Plug-in points (docs/assignment-kit/FEATURES.md). Feature scripts (assets/self-check-*.js) load
     before this one and add to them:
     SCK_KINDS[kind] = { render(ctx) -> { paint(res)?, check(force)?, value()? } }   a question type's own box
     SCK_EXTRAS.push({ question(it, ctx)?, strip(it, stripEl, api)? })   extra pieces on every question (a picture)
     SCK_HOOKS.drawn.push(fn(api))    after the page is drawn (shuffle, no-copy, small wins, two columns)
     SCK_HOOKS.checked.push(fn(qid, res, api))   after a question is checked
     SCK_MODES[kind] = { draw(s, A, api) }   a whole other page (a review game, a video check) */
  var KINDS = window.SCK_KINDS || {}, EXTRAS = window.SCK_EXTRAS || [], HOOKS = window.SCK_HOOKS || {}, MODES = window.SCK_MODES || {};
  ['drawn', 'checked'].forEach(function (k) { HOOKS[k] = HOOKS[k] || []; });

  // The questions after a Video Check's video (SelfCheckPart2.gs): from here on every request is about them, and a reload comes back to them.
  function toPart2() {
    if (CP.part) CP.part(2);
    if (!/[?&]part=2\b/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.search.replace(/&part=\d\b/, '') + '&part=2' + location.hash); } catch (e) { /* the server knows */ }
  }
  // Straight from the video (video-host.js, onToSecond): they open at once, without the start screen. Used once. Answers this visit's name, or ''.
  function second() {
    try {
      var h = JSON.parse(sessionStorage.getItem('ps8-second') || 'null');
      sessionStorage.removeItem('ps8-second');
      if (!h || h.a !== id || h.m !== CP.mark() || !(Date.now() - h.at < 60000) || !/[?&]part=2\b/.test(location.search)) return '';
      var v = Math.random().toString(36).slice(2, 12);
      sessionStorage.setItem('sck-ts-again', JSON.stringify({ a: id, at: Date.now(), v: v }));
      return v;
    } catch (e) { return ''; }
  }

  function openOne(s) {
    LOAD.step('open');
    var one = /[?&]embed=1\b/.test(location.search) && (/[?&]q=([\w-]+)/.exec(location.search) || [])[1], v = second();
    (v ? ask('checkTestStart', { id: id, v: v }).then(function (r) { return r && r.items ? r : ask('checkOpen', { id: id }); }) : ask('checkOpen', one ? { id: id, q: one } : { id: id })).then(function (r) {
      if (r && r.error === 'signin') return signInCard({ again: true });   // the pass ran out: the sign-in card, not a dead end
      if (!r || !r.items) return say(problem(r));
      if (r.game && !(r.test && r.test.teacher && /[?&]live=1\b/.test(location.search))) return playGame(r.game);   // (live=1 is the teacher's Live class view, which stays here)
      if (r.watch && !(r.test && r.test.teacher && /[?&]live=1\b/.test(location.search))) return playVideo(r.watch);
      if (r.lesson && !(r.test && r.test.teacher && /[?&]live=1\b/.test(location.search))) return playLesson(r.lesson, !!(r.test && r.test.teacher));
      if (r.part2) toPart2();
      var kind = r.settings && r.settings.kind;
      if (kind && kind !== 'Self-Check' && MODES[kind]) MODES[kind].draw(s, r, baseApi(r)); else draw(s, r);
      LOAD.done();
    }, function () { say(problem(null)); });
  }

  function stamp(ms) { return new Date(ms).toLocaleString([], { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function baseApi(A) { return { A: A, root: root, el: el, btn: btn, ask: ask, clock: clock, stamp: stamp, problem: problem, dueText: dueText, dueWords: dueWords, num: num, say: say, marks: MARKS, doneGo: doneGo }; }

  /* After I'm finished turns it in: a green "Turned in" box with the score, then the page goes to the
     assignment in Google Classroom so they click Mark as done. No way to stay:
     once it's turned in, the next step is Classroom ("why would they need to keep working?"). */
  var GO_SECS = 6;
  function doneGo(A, score) {
    var url = A.classroom || 'https://classroom.google.com/h';
    var box = el('div', 'sck-modal sck-done');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'sckDoneHead');
    var card = el('div', 'sck-modal-card sck-done-card');
    card.appendChild(el('div', 'sck-done-mark', '\u2713'));
    var head = el('h2', 'sck-done-head', 'Turned in!');
    head.id = 'sckDoneHead';
    card.appendChild(head);
    card.appendChild(el('p', 'sck-done-what', A.title + (score != null && A.points ? ' \u00b7 ' + num(score) + ' / ' + A.points : '')));
    var left = GO_SECS, note = el('p', 'sck-done-note');
    note.setAttribute('aria-live', 'polite');
    function words() { note.textContent = 'Taking you to Google Classroom in ' + left + '\u2026 Click Mark as done there.'; }
    words();
    card.appendChild(note);
    var mb = el('div', 'sck-modal-btns'), go = btn('Go to Classroom now');
    mb.appendChild(go);
    card.appendChild(mb);
    box.appendChild(card);
    document.body.appendChild(box);
    go.focus();
    var t = setInterval(function () { left--; if (left <= 0) { clearInterval(t); leave(); } else words(); }, 1000);
    function leave() { clearInterval(t); note.textContent = 'Opening Google Classroom\u2026'; window.location.assign(url); }
    go.addEventListener('click', leave);
  }

  function draw(s, A) {
    var boxes = {}, fbs = {}, metas = {}, items = {}, checks = {}, views = {};
    var answers = {};                 // the text in each box now (a kind's answer is text too)
    var checked = {};                 // the text each shown color was for
    var results = {};                 // each checked question's color and feedback
    var settings = A.settings || {};
    var preview = !!A.teacher;
    var canEdit = preview || A.open;
    var turnedIn = A.turnedIn || 0;
    var api = baseApi(A);
    Object.keys(A.answers || {}).forEach(function (k) { answers[k] = A.answers[k]; });
    Object.keys(A.results || {}).forEach(function (k) { results[k] = A.results[k]; checked[k] = (A.checked || {})[k] || ''; });
    document.title = A.title + ' | ' + document.title.split(' | ').pop();
    root.innerHTML = '';
    root.className = 'sck-root sck-lm';
    var crumbLast = document.querySelector('.crumbs [aria-current]');
    if (crumbLast) {
      crumbLast.textContent = A.title;
    }
    root.appendChild(el('h1', 'sck-title', A.title));
    var who = preview ? 'Teacher preview. Nothing you type here is saved.' :
      'Signed in as ' + ((s.first || '') + (s.lastInitial ? ' ' + s.lastInitial + '.' : '.')).trim() + ' Your work saves automatically.';
    root.appendChild(el('div', 'sck-who', who + (A.due ? ' ' + dueWords(A).due.replace(/\.?$/, '. ') + dueWords(A).after : '')));
    var intro = settings.intro == null ? INTRO : settings.intro;
    if (intro) root.appendChild(window.SCK_RICH ? SCK_RICH.into(el('div', 'sck-intro'), intro) : el('div', 'sck-intro', intro));   // formatted directions
    if (preview) {
      var pv = el('div', 'sck-closedbar sck-previewbar');
      pv.appendChild(el('span', 'sck-tag', 'Preview'));
      pv.appendChild(el('span', 'sck-grow', 'Students never see the key words or the example answers. The button fills in the examples and checks each one.'));
      if (A.examples && Object.keys(A.examples).length) {
        var fill = btn('Fill in the example answers', 'sck-secondary');
        // Fills every example and checks it, so the colors show the key at work.
        fill.addEventListener('click', function () { Object.keys(A.examples).forEach(function (k) { setAnswer(k, A.examples[k]); check(k, true); }); });
        pv.appendChild(fill);
      }
      root.appendChild(pv);
      if (A.problems && A.problems.length) {
        var pb = el('div', 'sck-problems');
        pb.appendChild(el('b', null, 'Things to fix in the Questions tab or the Settings tab:'));
        var ul = el('ul');
        A.problems.forEach(function (p) { ul.appendChild(el('li', null, p)); });
        pb.appendChild(ul);
        root.appendChild(pb);
      }
    }
    if (!A.open && !preview) {
      var cb = el('div', 'sck-closedbar');
      cb.appendChild(el('span', 'sck-tag', 'Closed'));
      cb.appendChild(el('span', null, A.closedNote || 'This assignment is closed. You can still look at your answers and feedback, but you can\'t change them or earn more credit.'));
      root.appendChild(cb);
    }

    /* the progress box: color bar, counts, grade, jump to */
    var prog = el('div', 'sck-progress');
    var bar = el('div', 'sck-bar'), bG = el('span', 'g'), bY = el('span', 'y'), bR = el('span', 'r');
    bar.appendChild(bG); bar.appendChild(bY); bar.appendChild(bR);
    bar.setAttribute('aria-hidden', 'true');
    prog.appendChild(bar);
    var counts = {};
    [['correct', 'green'], ['partial', 'yellow'], ['incorrect', 'red'], ['blank', '']].forEach(function (c) {
      var chip = el('span', 'sck-chip');
      chip.appendChild(el('i', 'sck-dot ' + c[0]));
      var b = el('b', null, '0');
      counts[c[0]] = b;
      chip.appendChild(b);
      if (c[0] === 'blank') chip.appendChild(document.createTextNode(' left'));
      chip.setAttribute('title', c[1] ? c[1] : 'not answered yet');
      prog.appendChild(chip);
    });
    var gradeEl = el('span', 'sck-grade');
    if (settings.showGrade === false && !preview) gradeEl.hidden = true;
    prog.appendChild(gradeEl);
    var secs = [];
    A.items.forEach(function (it, i) { if (it.section && (!i || it.section !== A.items[i - 1].section)) secs.push(it.section); });
    if (secs.length) {
      var jump = el('div', 'sck-jump');
      jump.appendChild(el('span', null, 'Jump to:'));
      secs.forEach(function (t, k) { var j = el('a', null, 'Section ' + (k + 1)); j.href = '#sck-sec-' + (k + 1); j.title = t; j.target = '_self'; jump.appendChild(j); });
      var top = el('a', null, 'Top');
      top.href = '#main';
      top.target = '_self';
      jump.appendChild(top);
      prog.appendChild(jump);
    }
    root.appendChild(prog);

    /* the questions */
    var list = el('div', 'sck-items');
    root.appendChild(list);
    var secNo = 0;
    A.items.forEach(function (it, i) {
      if (it.section && (!i || it.section !== A.items[i - 1].section)) {
        secNo++;
        var strip = el('h2', 'sck-strip', it.section);
        strip.id = 'sck-sec-' + secNo;
        list.appendChild(strip);
        EXTRAS.forEach(function (x) { if (x.strip) x.strip(it, strip, api); });
      }
      var side = it.type === 'side';
      var item = el('div', 'sck-item sck-k-' + (it.kind || 'typed') + (side ? ' sck-side' : ''));
      item.setAttribute('data-q', it.id);
      var qt = el('div', 'sck-qtext');
      qt.id = 'sckq-' + it.id;
      qt.appendChild(el('span', 'sck-qnum', String(i + 1)));
      qt.appendChild(window.SCK_RICH ? SCK_RICH.into(el('span', 'sck-qwords'), it.q) : el('span', 'sck-qwords', it.q));   // formatted (self-check-rich.js)
      item.appendChild(qt);
      items[it.id] = item;
      var fbbar = el('div', 'sck-fbbar');
      var fbtext = el('div', 'sck-fbtext');
      var fb = el('div', 'sck-fb');
      fb.setAttribute('role', 'status');
      var meta = el('div', 'sck-meta');
      fbtext.appendChild(fb);
      fbtext.appendChild(meta);
      fbbar.appendChild(fbtext);
      var cbtn = btn('Check', 'sck-secondary');
      cbtn.disabled = !canEdit;
      fbbar.appendChild(cbtn);
      fbs[it.id] = fb; metas[it.id] = meta; checks[it.id] = cbtn;
      var ctx = { it: it, i: i, item: item, qt: qt, fbbar: fbbar, checkBtn: cbtn, canEdit: canEdit, preview: preview, api: api, settings: settings,
        answer: function () { return answers[it.id] || ''; }, checkedAnswer: function () { return checked[it.id] || ''; }, result: function () { return results[it.id] || null; },
        setAnswer: function (v, quiet) { answers[it.id] = v; if (!quiet) { stale(it.id); saveLater(); } },
        check: function (force) { check(it.id, force); }, setMeta: function (t, tone) { setMeta(it.id, t, tone); },
        paintResult: function (res, forAnswer) { if (forAnswer != null) checked[it.id] = forAnswer; paint(it.id, res); }, grade: setGrade, extra: A.extra || {} };
      EXTRAS.forEach(function (x) { if (x.question) x.question(it, ctx); });
      var kind = KINDS[it.kind];
      var view = kind && kind.render ? kind.render(ctx) || {} : typedBox(ctx, side);
      views[it.id] = view;
      if (view.box) boxes[it.id] = view.box;
      item.appendChild(fbbar);
      cbtn.addEventListener('click', function () { if (view.check) view.check(true); else check(it.id, true); });
      if (it.minSentences) setMeta(it.id, 'Write at least ' + it.minSentences + (it.minSentences === 1 ? ' complete sentence.' : ' complete sentences.'), 'muted');
      EXTRAS.forEach(function (x) { if (x.after) x.after(it, ctx); });
      list.appendChild(item);
      if (results[it.id]) paint(it.id, results[it.id]);
      if ((A.unchecked || []).indexOf(it.id) !== -1) { stale(it.id); setMeta(it.id, 'Saved as a draft. Press Check for feedback.', 'warn'); }
      if (view.box) grow(view.box);
    });

    // A typed answer: a text box that grows as the student types. A one-line answer sits beside its
    // question and wraps there. Clicking out of the box checks it, as on the earlier app's page; so does
    // Enter in a one-line box.
    function typedBox(ctx, side) {
      var it = ctx.it;
      var box = el('textarea', 'sck-answer');
      box.rows = 1;
      if (side) box.autocomplete = 'off';
      box.placeholder = 'Type your answer here…';
      box.setAttribute('aria-labelledby', 'sckq-' + it.id);
      box.spellcheck = true;
      box.value = answers[it.id] || '';
      box.disabled = !canEdit;
      box.addEventListener('input', function () { answers[it.id] = box.value; grow(box); stale(it.id); saveLater(); });
      box.addEventListener('blur', function () { if (canEdit && (box.value.trim() || checked[it.id]) && box.value.trim() !== (checked[it.id] || '').trim()) check(it.id); });
      if (side) box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(it.id); } });
      ctx.item.appendChild(box);
      return { box: box, set: function (v) { box.value = v; grow(box); } };
    }
    function setAnswer(qid, v) {
      answers[qid] = v;
      var view = views[qid];
      if (view && view.set) view.set(v);
      stale(qid);
    }

    /* I'm finished */
    var fin = el('div', 'sck-finish');
    var finBtn = btn('I\'m finished', 'sck-finbtn');
    var finMeta = el('div', 'sck-finmeta');
    finMeta.setAttribute('role', 'status');
    fin.appendChild(finBtn);
    fin.appendChild(finMeta);
    root.appendChild(fin);
    var modal = el('div', 'sck-modal');
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    var card = el('div', 'sck-modal-card');
    var mt = el('p', null, preview ? 'Preview: this shows the colors for every answer. Nothing is saved.' : FINISH_MESSAGE);
    mt.id = 'sckConfirm';
    modal.setAttribute('aria-labelledby', 'sckConfirm');
    var mb = el('div', 'sck-modal-btns'), no = btn('Cancel', 'sck-secondary'), yes = btn('Submit');
    mb.appendChild(no); mb.appendChild(yes);
    card.appendChild(mt); card.appendChild(mb);
    modal.appendChild(card);
    document.body.appendChild(modal);
    function closeModal() { modal.hidden = true; finBtn.focus(); }
    // A feature can ask first (a drawing not made yet): HOOKS.finish fn(go) calls go() to carry on.
    finBtn.addEventListener('click', function () {
      var gates = (HOOKS.finish || []).slice();
      (function next() { var g = gates.shift(); if (g) g(next, api); else { modal.hidden = false; yes.focus(); } })();
    });
    no.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
    // What still has not reached the Sheet: a check shown but not saved, and whatever a feature reports
    // (HOOKS.pending: a drawing or a picture still saving). Each is asked to save now.
    function pendingNow() {
      saveShown();
      var out = Object.keys(unsaved);
      (HOOKS.pending || []).forEach(function (f) { try { (f(api) || []).forEach(function (q) { if (out.indexOf(q) === -1) out.push(q); }); } catch (e) { /* a feature's own problem */ } });
      return out.filter(function (q) { return items[q]; });
    }
    function qWords(ids) {
      var n = ids.map(function (q) { var i = Object.keys(items).indexOf(q); return i + 1; }).sort(function (x, y) { return x - y; });
      return (n.length === 1 ? 'question ' + n[0] + ' hasn\'t' : 'questions ' + n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] + ' haven\'t') + ' saved';
    }
    var finWaitMs = 90000, topNote = null;
    yes.addEventListener('click', function () {
      modal.hidden = true;
      finBtn.disabled = true;
      clearTimeout(timer);
      if (preview) { turnIn(); return; }
      // I'm finished never turns in while an answer still isn't saved: it waits up to 90 seconds for the saves, and if one still hasn't reached the Sheet it
      // does not turn in and says which questions. They keep trying by themselves; pressing again tries too.
      var started = Date.now(), left = pendingNow();
      if (!left.length) { turnIn(); return; }
      finMeta.textContent = 'Saving your answers first…';
      (function wait() {
        left = pendingNow();
        if (!left.length) { turnIn(); return; }
        if (Date.now() - started < finWaitMs) { setTimeout(wait, 1500); return; }
        finBtn.disabled = !canEdit;
        var say = 'Not turned in yet: ' + qWords(left) + '. Keep this page open and click I\'m finished again in a minute.';
        finMeta.textContent = say;
        // The same words at the top of the page, where the student is likely looking.
        if (!topNote) { topNote = el('p', 'sck-fin-top'); topNote.setAttribute('role', 'alert'); root.insertBefore(topNote, root.firstChild); }
        topNote.textContent = say;
        topNote.hidden = false;
      })();
    });
    function turnIn() {
      if (topNote) topNote.hidden = true;
      finMeta.textContent = 'Turning it in…';
      saveShown();
      var tin = { id: A.id, answers: answers, qn: takeNotes() };
      ask('checkTurnIn', tin).then(function (r) {
        finBtn.disabled = !canEdit;
        if (!r || !r.ok) { putBack(tin.qn); finMeta.textContent = problem(r); return; }
        fromCP(r);
        // The colors are for the checked answers; a box still holding a draft stays marked Not checked yet.
        Object.keys(r.results || {}).forEach(function (k) { checked[k] = r.preview ? answers[k] || '' : (r.checked || {})[k] || ''; paint(k, r.results[k]); stale(k); });
        setGrade(r.score);
        if (r.preview) { finMeta.textContent = 'Preview: nothing was saved.'; return; }
        turnedIn = r.turnedIn;
        A.classroom = r.classroom || A.classroom;
        if (r.locked) {
          // Locked after I'm finished (a Settings row): nothing on the page can change any more.
          A.open = false; canEdit = false;
          if (r.closedNote) A.closedNote = r.closedNote;
          Array.prototype.forEach.call(list.querySelectorAll('textarea, input, select, button'), function (x) { x.disabled = true; });
        }
        updateFinish();
        doneGo(A, r.score);
      }, function () { putBack(tin.qn); finBtn.disabled = !canEdit; finMeta.textContent = problem(null); });
    }
    function updateFinish() {
      finMeta.innerHTML = '';
      if (!A.open && !preview) {
        finBtn.textContent = turnedIn ? 'Turned in' : 'Closed';
        finBtn.disabled = true;
        finMeta.textContent = (turnedIn ? 'You turned it in ' + stamp(turnedIn) + '. ' : '') + (A.closedNote || 'This assignment is closed.');
        return;
      }
      if (turnedIn) {
        finBtn.textContent = 'Turn in again';
        finMeta.appendChild(document.createTextNode('Turned in ' + stamp(turnedIn) + '. You can still improve answers: your teacher sees your latest work. Don\'t forget to click Mark as done in '));
      } else {
        finMeta.appendChild(document.createTextNode('Click when you\'ve answered everything. Then click Mark as done in '));
      }
      if (A.classroom) {
        var gc = el('a', null, 'Google Classroom');
        gc.href = A.classroom;
        gc.target = '_blank';
        gc.rel = 'noopener';
        finMeta.appendChild(gc);
      } else finMeta.appendChild(document.createTextNode('Google Classroom'));
      finMeta.appendChild(document.createTextNode('.'));
    }
    updateFinish();
    setGrade(A.score);
    tally();

    function setMeta(qid, text, tone) { var m = metas[qid]; if (!m) return; m.textContent = text || ''; m.className = 'sck-meta' + (tone ? ' tone-' + tone : ''); if (text) items[qid].classList.add('sck-said'); }
    function grow(b) { if (!b || b.tagName !== 'TEXTAREA') return; b.style.height = 'auto'; b.style.height = Math.max(b.scrollHeight + 4, b.parentNode && b.parentNode.classList.contains('sck-side') ? 0 : 44) + 'px'; }
    function setGrade(n) { gradeEl.textContent = 'Grade: ' + num(n || 0) + ' / ' + A.points; }

    // The box's color and the black bar's words (with a mark, so the color is never the only sign).
    function paint(qid, res) {
      results[qid] = res;
      var box = boxes[qid], fb = fbs[qid], view = views[qid] || {};
      if (box) ['correct', 'partial', 'incorrect'].forEach(function (c) { box.classList.toggle(c, res.status === c); });
      items[qid].classList.toggle('sck-said', !!res.message);
      items[qid].classList.remove('sck-old');
      fb.innerHTML = '';
      if (MARKS[res.status]) { var mk = el('b', 'sck-mark', MARKS[res.status] + ' '); mk.setAttribute('aria-label', res.word + ':'); fb.appendChild(mk); }
      fb.appendChild(document.createTextNode(res.message || ''));
      if (view.paint) view.paint(res);
      tally();
    }
    // A box changed since its last check loses its color until it is checked again.
    function stale(qid) {
      var box = boxes[qid], same = (answers[qid] || '').trim() === (checked[qid] || '').trim() && results[qid];
      if (box) ['correct', 'partial', 'incorrect'].forEach(function (c) { box.classList.toggle(c, !!same && results[qid].status === c); });
      items[qid].classList.toggle('sck-old', !same && !!results[qid]);
      if (!same && results[qid]) setMeta(qid, 'Not checked yet', 'warn');
    }
    function tally() {
      var n = { correct: 0, partial: 0, incorrect: 0, blank: 0 };
      var graded = A.items.filter(function (it) { return !it.ungraded; });
      graded.forEach(function (it) { var r = results[it.id]; n[r && n[r.status] != null && r.status !== 'blank' ? r.status : 'blank']++; });
      Object.keys(counts).forEach(function (k) { counts[k].textContent = String(n[k]); });
      var all = graded.length || 1;
      bG.style.width = (n.correct / all * 100) + '%';
      bY.style.width = (n.partial / all * 100) + '%';
      bR.style.width = (n.incorrect / all * 100) + '%';
    }

    /* Instant feedback: the site grades a
       Check at once and the box colors itself, while Class Pass saves it to the Sheet behind it, as
       before. The Sheet's answer is the one that counts: when it differs, the page shows it. A check the
       site can't grade (no ticket, too slow, a kind it does not grade) waits for Class Pass, as before.
       A save that fails is tried again until it works, and leaving the page asks first. What went wrong
       (counts and reasons only) rides along with the next save, for the Dashboard's Needs you. */
    var quick = A.quick && A.quick.t && CP.quick ? A.quick : null;
    var seq = {};          // each question's latest check
    var unsaved = {};      // question -> the retry of a check shown here but not saved yet
    var notes = { fb: {}, mm: 0, st: 0 }, noted = false;
    function note(kind, why) {
      if (preview) return;
      if (kind === 'fb') { why = /^[a-z]{1,12}$/.test(why || '') ? why : 'error'; notes.fb[why] = (notes.fb[why] || 0) + 1; } else notes[kind]++;
      noted = true;
    }
    function takeNotes() { if (!noted) return undefined; var n = notes; notes = { fb: {}, mm: 0, st: 0 }; noted = false; return n; }
    function putBack(n) {
      if (!n) return;
      Object.keys(n.fb).forEach(function (k) { notes.fb[k] = (notes.fb[k] || 0) + n.fb[k]; });
      notes.mm += n.mm; notes.st += n.st; noted = true;
    }
    function fromCP(r) { if (quick && r && r.quick && r.quick.t) { quick.t = r.quick.t; quick.v = r.quick.v; quick.ok = r.quick.ok || quick.ok; } }
    function canQuick(qid) { return !!quick && (quick.ok || []).indexOf(qid) !== -1; }
    function sameResult(x, y) {
      var f = function (r) { return JSON.stringify([r.status, r.message || '', r.parts || null, r.cells || null]); };
      return !!x && !!y && f(x) === f(y);
    }
    function showChecked(qid, sentFor, res) {
      checked[qid] = sentFor;
      paint(qid, res);
      return (answers[qid] || '').trim() === sentFor.trim();
    }
    if (quick) CP.quick({ t: quick.t, v: quick.v });   // the site gets the answer key ready
    window.addEventListener('beforeunload', function (e) { if (Object.keys(unsaved).length) { e.preventDefault(); e.returnValue = ''; } });

    function check(qid, force) {
      if (!canEdit) return;
      var b = checks[qid];
      var sentFor = answers[qid] || '';
      if (!force && sentFor.trim() === (checked[qid] || '').trim()) return;
      if (b.disabled) return;
      var my = seq[qid] = (seq[qid] || 0) + 1;
      var st = { shown: null, saved: false, failed: null, refused: false };
      b.disabled = true;
      clearTimeout(timer);
      setMeta(qid, 'Checking…', 'muted');
      if (canQuick(qid)) {
        CP.quick({ t: quick.t, q: qid, a: sentFor, v: quick.v, all: preview ? answers : undefined }).then(function (r) {
          if (seq[qid] !== my) return;
          if (!r || !r.ok || !r.result) { note('fb', r && r.error); if (preview) slowCheck(qid, sentFor, my, b); return; }
          if (st.saved || st.refused) { if (st.saved) note('fb', 'late'); return; }
          st.shown = r;
          b.disabled = false;
          var still = showChecked(qid, sentFor, r.result);
          if (preview) {
            setGrade(r.score);
            if (!still) stale(qid); else setMeta(qid, 'Checked (preview: not saved)', 'muted');
          } else {
            unsaved[qid] = function () {};
            if (!still) stale(qid); else setMeta(qid, st.failed ? 'Not saved yet. Trying again…' : 'Saving…', st.failed ? 'warn' : 'muted');
            if (st.failed) retryLater();
          }
          HOOKS.checked.forEach(function (f) { f(qid, r.result, api, r); });
        });
        if (preview) return;
      } else if (preview) return slowCheck(qid, sentFor, my, b);
      var tries = 0, wait = null;
      function retryLater() {
        clearTimeout(wait);
        unsaved[qid] = function () { clearTimeout(wait); save(); };
        wait = setTimeout(save, 15000);
      }
      function failed(r) {
        st.failed = r || {};
        if (r && /^(closed|changed|missing)$/.test(r.error || '')) {
          // Refused for good: what shows here was not saved.
          st.refused = true;
          if (seq[qid] === my) delete unsaved[qid];
          b.disabled = false;
          if (seq[qid] === my) { if (st.shown) checked[qid] = ''; stale(qid); setMeta(qid, r.message || problem(r), 'bad'); }
          return;
        }
        if (!st.shown) {
          if (seq[qid] === my) { b.disabled = false; setMeta(qid, r && r.message ? r.message : 'Couldn\'t check yet. Your answer is still here. Wait a minute, then press Check again.', 'bad'); }
          return;
        }
        if (seq[qid] !== my) return;   // a newer check saves this question
        if (tries === 1) note('st');
        setMeta(qid, 'Not saved yet. Trying again…', 'warn');
        retryLater();
      }
      function save() {
        tries++;
        if (seq[qid] !== my && st.shown) return;   // a newer check of this question saves it
        var send = {};
        Object.keys(answers).forEach(function (k) { send[k] = answers[k]; });
        send[qid] = sentFor;
        var data = { id: A.id, q: qid, answers: send, qn: takeNotes() };
        ask('checkAnswer', data).then(function (r) {
          if (!r || !r.ok) { putBack(data.qn); return failed(r); }
          st.saved = true;
          fromCP(r);
          setGrade(r.score);
          if (seq[qid] !== my) return;
          delete unsaved[qid];
          clearTimeout(wait);
          b.disabled = false;
          var shown = st.shown;
          if (shown && !sameResult(shown.result, r.result)) {
            // The Sheet's answer counts. A different answer key (the teacher just changed it) is no fault.
            if (!(r.quick && r.quick.v && shown.v && r.quick.v !== shown.v)) note('mm');
            shown = null;
          }
          var still = shown ? (answers[qid] || '').trim() === sentFor.trim() : showChecked(qid, sentFor, r.result);
          if (!still) stale(qid);
          else setMeta(qid, r.preview ? 'Checked (preview: not saved)' : 'Saved ' + clock(r.saved), 'muted');
          HOOKS.checked.forEach(function (f) { f(qid, r.result, api, r); });
        }, function () { putBack(data.qn); failed(null); });
      }
      save();
    }

    // The teacher's preview when the site can't grade it: Class Pass grades it, as before.
    function slowCheck(qid, sentFor, my, b) {
      ask('checkAnswer', { id: A.id, q: qid, answers: answers }).then(function (r) {
        if (seq[qid] !== my) return;
        b.disabled = false;
        if (!r || !r.ok) { setMeta(qid, r && r.message ? r.message : 'Couldn\'t check yet. Your answer is still here. Wait a minute, then press Check again.', 'bad'); return; }
        if (!showChecked(qid, sentFor, r.result)) stale(qid);
        else setMeta(qid, 'Checked (preview: not saved)', 'muted');
        setGrade(r.score);
        HOOKS.checked.forEach(function (f) { f(qid, r.result, api, r); });
      }, function () { if (seq[qid] === my) { b.disabled = false; setMeta(qid, 'Couldn\'t check yet. Your answer is still here. Wait a minute, then press Check again.', 'bad'); } });
    }
    // Before I'm finished: every check shown but not saved yet is saved first (the requests go in order).
    function saveShown() { Object.keys(unsaved).forEach(function (k) { unsaved[k](); }); }

    // Drafts save 8 seconds after typing stops, and when the page is left.
    var timer = null;
    function saveLater() {
      if (preview || !A.open) return;
      clearTimeout(timer);
      timer = setTimeout(saveNow, 8000);
    }
    function saveNow() {
      clearTimeout(timer);
      timer = null;
      var data = { id: A.id, answers: answers, qn: takeNotes() };
      ask('checkSave', data).then(function (r) {
        if (r && r.ok) {
          fromCP(r);
          setGrade(r.score);
          Object.keys(items).forEach(function (k) { if ((answers[k] || '').trim() !== (checked[k] || '').trim() && (answers[k] || '').trim()) setMeta(k, 'Saved as a draft at ' + clock(r.saved) + '. Press Check for feedback.', 'warn'); });
          return;
        }
        putBack(data.qn);
        if (!r || r.error !== 'closed') timer = setTimeout(saveNow, 15000);
      }, function () { putBack(data.qn); timer = setTimeout(saveNow, 15000); });
    }
    // Leaving the page: drafts, checks not saved yet and the notes for the Dashboard go now.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'hidden') return;
      saveShown();
      if (timer || (noted && !preview && A.open)) saveNow();
    });

    // What feature scripts can use after the page is drawn.
    api.items = items; api.views = views; api.answers = answers; api.results = results; api.checked = checked; api.settings = settings;
    api.paint = paint; api.setMeta = setMeta; api.setGrade = setGrade; api.check = check; api.saveNow = saveNow; api.saveLater = saveLater;
    api.setAnswer = setAnswer; api.list = list; api.progress = prog; api.finish = fin; api.preview = preview; api.canEdit = function () { return canEdit; };
    HOOKS.drawn.forEach(function (f) { f(api); });
  }
})();

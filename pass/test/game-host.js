/* THE REVIEW GAME'S HOST (2026-12-24, DESIGN-review-game.md). /pass/test/game/?a=<id> is the old review game's own page
   (self-check/custom/review-game/Index.html, put here by scripts/test-game.js), so the game looks and plays the way students know it. This file
   stands where that page has its Class Pass block. It gives the page
   - the names it uses from that block (cpCard, cpPicture, cpFail ...), on top of test-pass.js;
   - window.MOCK_API, the page's four calls (getState, answer, startOver, board), turned into checkOpen, checkGameSave, checkGameAgain and
     checkGameBoard (SelfCheckGame.gs).
   The page counts questions by place; the server knows them by ID, because a question can be added or taken out while someone plays.
   WHAT IS SENT: the page saves one answer at a time (its SAVE_Q). Here the first of them takes every answer that waits with it, in one request, and the
   others get theirs from the same reply. Each request has every answer given since the page opened, so one that got lost on the way is there again;
   the server keeps the first answer to a question, so nothing counts twice.
   KEPT ON THE DEVICE until it is saved: only the answers (never a name), under this student's own key, and only that student's sign-in sends them. */
(function () {
  'use strict';
  var CP = window.IS8ClassPass, TEST = '/pass/test/', HANDED = 'ps8-game-open', KEPT = 'reviewgame-pending:ps8:', KEPT_DAYS = 14;
  var id = (/[?&]a=([a-z0-9]{4,20})\b/.exec(location.search) || [])[1] || '';
  var EMBED = /[?&]embed=1\b/.test(location.search), ONE = (/[?&]q=([\w-]+)/.exec(location.search) || [])[1] || '';   // the editor's preview of one question
  var TAB = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);   // this page's own shelf: two tabs never wipe each other's answers
  var leaving = false;   // going to another page on purpose: no "Leave site?" box, what isn't saved is on the device

  if (!id) { location.replace('/404.html'); return; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function $(x) { return document.getElementById(x); }
  function goTest() { leaving = true; location.replace(TEST + location.search + location.hash); }

  /* ---------- the names the page has from the Class Pass block ---------- */
  window.CP_SITE = true;
  window.CP_APP = 'ps8:' + id;
  window.cpCardOpen = false;
  window.cpIsSignInError = function (err) { return /SIGNIN/.test(String((err && err.message) || err || '')); };
  window.cpGo = function (url) { leaving = true; location.replace(url); };
  window.cpPassUrl = function () { return TEST + '?a=' + id; };
  window.cpSignOut = function (done) { CP.signOut().then(function () { done(); }); };
  window.cpTakeState = function () { return null; };       // getState below looks for it, once the sign-in is known
  window.cpNeedSignIn = function () { return false; };     // the page's own card (cpCard)
  // A picture that doesn't load (Drive is busy when a whole class opens one) is asked for once more
  window.cpPicture = function (img, src) {
    src = String(src || '');
    if (!/^(https:\/\/|http:\/\/localhost[:\/]|\/assets\/|blob:)[^\s"'<>\\]+$/i.test(src)) return;
    img.addEventListener('error', function once() {
      img.removeEventListener('error', once);
      setTimeout(function () { img.src = src + (/^blob:/.test(src) ? '' : (src.indexOf('?') === -1 ? '?' : '&') + 'again=1'); }, 2000 + Math.random() * 2500);
    });
    img.src = src;
  };
  // The loading card: what it is doing, a moving bar, and Try again when it takes long
  var stepTimer = 0;
  window.cpStep = function (n, text) {
    var ld = $('loading');
    if (ld.querySelector('.gh-step')) { ld.querySelector('.gh-step').textContent = text; return; }
    ld.textContent = ''; ld.hidden = false;
    var line = el('div', 'gh-step', text), bar = el('div', 'gh-bar'), note = el('div', 'gh-note'), again = againBtn();
    bar.appendChild(el('span')); bar.setAttribute('aria-hidden', 'true'); note.setAttribute('aria-live', 'polite'); again.hidden = true;
    [line, bar, note, again].forEach(function (x) { ld.appendChild(x); });
    var t0 = Date.now();
    clearInterval(stepTimer);
    stepTimer = setInterval(function () {
      if (ld.hidden || !note.isConnected) { clearInterval(stepTimer); return; }
      if (Date.now() - t0 > 10000 && !note.textContent) note.textContent = 'Still working. This can take a moment.';
      if (Date.now() - t0 > 25000) again.hidden = false;
    }, 500);
  };
  window.cpStepNote = function (text) { var n = document.querySelector('#loading .gh-note'); if (n) n.textContent = text; };
  function againBtn() { var b = el('button', 'gh-again', 'Try again'); b.type = 'button'; b.onclick = function () { leaving = true; location.reload(); }; return b; }
  window.cpFail = function (err) {
    var ld = $('loading');
    clearInterval(stepTimer);
    ld.hidden = false; ld.textContent = '';
    ld.appendChild(el('div', 'gh-step', String((err && err.message) || err || 'Something went wrong.').replace(/^(BUSY|NETWORK|SIGNIN|NOT OPEN): /, '')));
    // A slow moment passes: the page asks again by itself. A real no (not on the list) doesn't, but what never got saved is still here
    var slow = isRetryable(err) || err && err.code === 'limit', kept = !slow && keptHere();
    if (slow || kept) ld.appendChild(el('div', 'gh-note', slow ? 'This page tries again by itself.' : 'Answers from this game that aren\'t saved yet are kept on this device. They save when the game opens here again.'));
    ld.appendChild(againBtn());
    $('app').hidden = true;
    clearTimeout(failTimer);
    if (slow) failTimer = setTimeout(start, OPEN_AGAIN);
  };
  var failTimer = 0, OPEN_AGAIN = 15000;
  function keptHere() { try { return Object.keys(localStorage).some(function (k) { return k.indexOf(KEPT + id + ':') === 0; }); } catch (e) { return false; } }
  // The sign-in card: the whole page before the game is there, or over the game when a sign-in ran out (midway). done gets { email }.
  window.cpCard = function (box, info, opt) {
    var spot = el('div', 'gh-spot'), msg = el('p', 'cp-msg');
    window.cpCardOpen = true;
    msg.setAttribute('role', 'status');
    if (opt.midway) box.appendChild(el('h2', null, 'You were signed out'));
    if (CP.oneLink) { box.appendChild(el('p', null, 'This link stopped working. Leave this page open and tell your teacher.')); return; }
    box.appendChild(el('p', null, opt.midway ? 'Your sign-in ran out. Your answers are safe. Sign in again and keep playing.'
      : info.again ? 'Your sign-in ran out. Sign in again to open your game.' : 'Sign in with Class Pass so your points save and go to your teacher.'));
    box.appendChild(spot); box.appendChild(msg);
    toGoogle(spot);
    CP.signInButton(spot, msg, function () {
      if (!opt.midway) { leaving = true; location.reload(); return; }
      msg.className = 'cp-msg'; msg.textContent = 'Signing in...';
      whoNow().then(function (g) {
        if (!g) { msg.className = 'cp-msg bad'; msg.textContent = 'That didn\'t work. Try again.'; return; }
        window.cpCardOpen = false;
        if (g.other) return moveOn();
        if (g.none && !sameChild()) return someoneElse();
        var me = !!g.none || g.email === RAW.email && g.preview === S.teacher;   // (none: this student, and the game was taken off their list: their next save says so)
        if (me) remember(); else leaving = true;   // another student: the page starts over as theirs
        opt.done({ email: me ? S.email : null });
      }, function () { msg.className = 'cp-msg bad'; msg.textContent = 'No answer. Check the internet connection and try again.'; });
    });
    var b = spot.querySelector('button'); if (b) setTimeout(function () { b.focus(); }, 30);
  };
  // Google's sign-in leaves this page: what isn't saved is on the device, and comes back with the same student
  function toGoogle(spot) { spot.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.tp-google')) { leaving = true; setTimeout(function () { leaving = false; }, 8000); } }, true); }
  // Before the page's own (this file comes first). No "Leave site?" box when the answers can't save from here anyway and are on the device
  window.addEventListener('beforeunload', function (e) { if (leaving || HALT && keptHere()) e.stopImmediatePropagation(); });

  /* ---------- the game as the page knows it ---------- */
  var RAW = null, IDS = [], AT = {};              // what the server sent; the questions' IDs by place, and their places by ID
  var LOG = [], DONE = {}, GONE = {}, EARNED = [], LAST = null;   // this visit's answers [id, picks, power]; the results the server sent; IDs it doesn't know; power-ups to tell; the last reply
  var KEEP = null, HAD = 0;                       // the teacher's preview saves nothing: the best try so far, and how much of LOG was answered (scGmPreview)
  var MORE = 0;                                   // answers the server counts that no question here has (he took the question out)
  var mark = '', child = '', movedAt = -1e9, boardAsked = -1e9;   // the sign-in this game was opened with, and whose it is; when a try from another tab came in; when the leaderboard was asked for
  function clock() { return performance.now(); }  // for waiting times: a device's clock that is set back or forward changes nothing
  function whose() { return JSON.stringify(CP.who().user || {}); }
  function remember() { mark = CP.mark(); child = whose(); }
  function sameChild() { return whose() === child; }   // the same student signed in once more (the pass is new, the name and class are the same)

  function byPlace(map) { var o = {}; Object.keys(map || {}).forEach(function (q) { if (q in AT) o[AT[q]] = map[q]; }); return o; }
  function play(g) { return Object.assign({}, S && S.game || {}, g, { powers: Object.assign({}, g.powers) }); }   // the server's numbers on top of this try's set, keys and rules
  function toPage(st) {
    RAW = st; AT = {}; LOG = []; DONE = {}; GONE = {}; EARNED = []; LAST = null; HAD = 0; KEEP = st.game.kept || null;
    IDS = st.questions.map(function (q, i) { AT[q.id] = i; return q.id; });
    var me = quickHash(String(st.email) + '|' + id), g = Object.assign({}, st.game, { powers: Object.assign({}, st.game.powers), keys: byPlace(st.game.keys),
      set: (st.game.set || IDS).filter(function (q) { return q in AT; }).map(function (q) { return AT[q]; }) });
    MORE = Math.max(0, st.game.answered - (st.game.set || IDS).filter(function (q) { var r = q in AT && (st.results || {})[q]; return r && r.status && r.status !== 'blank'; }).length);
    document.documentElement.classList.toggle('gh-preview', !!st.preview);
    return { title: st.title, intro: st.intro, name: st.name, version: '', via: st.preview || CP.oneLink ? '' : 'code', teacher: !!st.preview,
      email: st.preview ? 'the teacher. This is a preview: play it like a student, and nothing is saved' : st.email, questions: st.questions, sections: st.questions.map(function (q, i) { return { before: i, title: q.section || '' }; }), results: byPlace(st.results),
      grade: st.grade, maxPoints: st.maxPoints, showGrade: st.showGrade, fullCreditAt: st.fullCreditAt, close: { closed: !!st.closed, note: st.closedNote || '' }, locked: !!st.locked,
      blockCopy: st.blockCopy, lensGuard: st.lensGuard, classroom: st.preview ? '' : st.classroom, pendKey: KEPT + id + ':' + me + ':' + TAB, game: g };
  }

  /* ---------- answers that never got saved (the page was closed, the Wi-Fi was off) ---------- */
  function gather(p) {
    var mine = p.pendKey.slice(0, -TAB.length), list = [], seen = {};
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf(KEPT) === 0; }).forEach(function (k) {
        var at = parseInt(k.split(':').pop(), 36);
        if (!(Date.now() - at < KEPT_DAYS * 86400000)) { localStorage.removeItem(k); return; }
        if (k.indexOf(mine) !== 0 || p.teacher) return;
        var jobs = JSON.parse(localStorage.getItem(k) || '[]') || [];
        localStorage.removeItem(k);   // from here on they are this page's (a tab that is still open sends its own again: the first one counts)
        jobs.forEach(function (j) {
          if (!j || !(j.id in AT) || seen[j.id] || j.attempt !== p.game.attempt) return;
          seen[j.id] = 1; j.i = AT[j.id]; list.push(j);
        });
      });
      if (list.length) localStorage.setItem(p.pendKey, JSON.stringify(list));   // the page's resumePending takes them from here
    } catch (e) { /* a private window keeps nothing */ }
  }

  /* ---------- requests ---------- */
  // Only these are a no. Anything else (the Sheet is slow, Google is having a moment) passes by itself, so the page's line keeps the answers and asks
  // again (isRetryable: BUSY). A message about Check or reloading, meant for other work, would only confuse a player.
  var NOS = { signin: 'SIGNIN: ', closed: 'NOT OPEN: ', oldtry: '', nostartover: '', missing: '', 'Not found.': '' };
  function fault(r) {
    var no = !!r && r.error in NOS, limit = !!r && r.error === 'busy' && /a lot/.test(r.message || ''), m = String((no || r && r.error === 'busy') && r.message || (r && r.error === 'closed' ? 'This game is closed.' : 'The class website didn\'t answer. Try again in a minute.'));
    if (no && r.error === 'Not found.') m = 'This game can\'t open right now. Tell your teacher.';
    var e = new Error((no ? NOS[r.error] : limit ? '' : 'BUSY: ') + m);   // (the hourly limit: asking again a second later would only make it longer)
    e.code = no ? r.error : limit ? 'limit' : 'busy'; e.state = r && r.state; e.words = m;
    e.why = no ? '' : r && r.error === 'busy' ? 'words' : 'slow';   // words: the server said why. slow: it, or the Sheet, didn't get it done
    return e;
  }
  function noNet() { return navigator.onLine === false; }
  function offline() { var e = new Error('NETWORK: ' + (noNet() ? 'No internet right now. Check the Wi-Fi.' : 'The class website didn\'t answer. Try again in a minute.')); e.why = 'net'; return e; }
  // Who is signed in on this browser right now? { email, preview }; { none } = this game isn't on their list; { other } = it is other work now; null = no answer
  function whoNow() {
    return CP.send('checkOpen', { id: id }).then(function (r) {
      return !r ? null : r.game ? { email: r.game.email, preview: !!r.game.preview } : r.items ? { other: true } : r.error === 'missing' || r.error === 'Not found.' ? { none: r.error } : null;
    });
  }
  // It isn't a review game any more: the usual page. Answers that aren't saved stay on the device, in case he turns the game on again
  function moveOn() { keep(); goTest(); return new Promise(function () {}); }
  // One browser, one sign-in: when someone else signed in (another tab of a shared Chromebook), this page never sends this student's answers as theirs.
  function same() {
    if (CP.oneLink || !CP.mark() || CP.mark() === mark) return Promise.resolve();
    if (away) return new Promise(function () {});
    return whoNow().then(function (g) {
      if (!g) throw fault(null);
      if (g.other) return moveOn();
      if (g.none) { if (sameChild()) throw fault({ error: g.none }); someoneElse(); return new Promise(function () {}); }
      if (S && g.email === RAW.email && g.preview === S.teacher) { remember(); return; }
      keep(); leaving = true; location.reload();
      return new Promise(function () {});
    });
  }
  // The one who signed in doesn't have this game, so there is nothing of theirs to open: the page says so, and this student's answers wait on the device
  function someoneElse() {
    if (away) return;
    keep();
    var u = CP.who().user || {}, n = waiting();
    away = true; awayMark = CP.mark(); mark = '';
    [saveRetry, nextTimer, badTimer].forEach(function (x) { clearTimeout(x); });
    stopSpeaking();
    ['confirmBox', 'boardBox', 'zoomBox', 'count'].forEach(function (x) { $(x).hidden = true; });
    if ($('midSignIn')) $('midSignIn').remove();
    $('toastWrap').textContent = '';
    var box = window.CP_HOST.clear(S.title), spot = el('div', 'gh-spot'), msg = el('p', 'cp-msg');
    SAVE_Q = []; BAD = []; saving = false; draw();
    msg.setAttribute('role', 'status');
    box.appendChild(el('h2', null, 'Someone else signed in on this device'));
    box.appendChild(el('p', null, (u.teacher ? 'Your teacher' : u.first ? u.first + (u.lastInitial ? ' ' + u.lastInitial + '.' : '') : 'Another student') + ' is signed in now, and this game is not on their list.'));
    box.appendChild(el('p', null, 'Is this your game? Sign in again to keep playing.' + (n ? ' Your last ' + (n === 1 ? 'answer isn\'t saved yet. It is' : n + ' answers aren\'t saved yet. They are') + ' kept here for you until then.' : S.teacher ? '' : ' Your answers are saved.')));
    box.appendChild(spot); box.appendChild(msg);
    toGoogle(spot);
    CP.signInButton(spot, msg, function () { leaving = true; location.reload(); });
  }
  function post(action, data) {
    return same().then(function () {
      var body = { id: id };
      if (RAW.grace) body.grace = RAW.grace;   // opened before the game closed: it may still be finished
      Object.keys(data).forEach(function (k) { body[k] = data[k]; });
      return CP.send(action, body);
    }).then(function (r) {
      if (r && r.ok) return r;
      if (r && (r.error === 'notgame' || r.error === 'game')) return moveOn();
      throw fault(r);
    }, function (e) { throw e && e.code ? e : offline(); });
  }

  // The answers this page has that aren't in LOG yet. The page's line can have some that wait behind the one it is sending.
  function note(i, picks, power) {
    var q = IDS[i];
    if (q && !LOG.some(function (e) { return e[0] === q; })) LOG.push([q, picks.join(','), power || '']);
  }
  // The program takes 600 requests an hour from a student (SC_REQUESTS_PER_HOUR). Someone who plays fast the whole period would reach that, so
  // after BUSY_AFTER saves in an hour the next one waits and takes every answer given meanwhile along. The end of a game never waits.
  var BUSY_AFTER = 250, BUSY_GAP = 15000, PACE = 'ps8-game-saves:' + id, SAVES = [];
  try { SAVES = JSON.parse(sessionStorage.getItem(PACE) || '[]').map(Number).filter(Boolean); } catch (e) { SAVES = []; }   // loading the page again doesn't start the hour over
  function pace() {
    var now = Date.now();
    SAVES = SAVES.filter(function (t) { return t <= now && now - t < 3600000; });   // (a time that is still to come: the clock was set back)
    if (SAVES.length < BUSY_AFTER || now - SAVES[SAVES.length - 1] >= BUSY_GAP || S.game.done || $('play').hidden) {
      SAVES.push(now);
      try { sessionStorage.setItem(PACE, JSON.stringify(SAVES)); } catch (e) { /* counted on this page only */ }
      return Promise.resolve();
    }
    return new Promise(function (go) { setTimeout(go, 500); }).then(pace);
  }
  function save(all) {
    var st = S;
    return pace().then(function () { return S === st ? saveNow(all) : null; });
  }
  function saveNow(all) {
    // Everything that waits goes along, except answers that won't save (BAD). With ONLY, just that one
    var out = {};
    if (!ONLY) SAVE_Q.forEach(function (j) { if (j.attempt === S.game.attempt) note(j.i, j.picks, j.power); });
    BAD.concat(ONLY ? SAVE_Q : []).forEach(function (j) { if (j !== ONLY) out[j.id] = 1; });
    var sent = LOG.filter(function (e) { return DONE[e[0]]; }).concat(LOG.filter(function (e) { return !DONE[e[0]] && !out[e[0]]; })), body = { att: S.game.attempt, log: sent }, st = S;
    if (all) body.all = true;
    if (S.teacher) { body.kept = KEEP; body.had = HAD; if (EMBED && ONE) body.one = ONE; }
    return post('checkGameSave', body).then(function (r) {
      if (S !== st) return null;   // another game came in meanwhile
      if (r.game.kept) KEEP = r.game.kept;
      LAST = r; HAD = sent.length;
      EARNED = EARNED.concat(r.earned || []);
      Object.keys(r.results || {}).forEach(function (q) { DONE[q] = r.results[q]; });
      (r.dropped || []).forEach(function (q) { GONE[q] = 1; });
      if (r.dropped) { LOG = LOG.filter(function (e) { return !GONE[e[0]]; }); HAD = Math.max(0, HAD - r.dropped.length); }
      // The reply to an earlier try got lost, or another tab answered some: ask once for all of them
      // the same when the game is over and this page counted other ones right: he changed a right choice while it was played
      var known = S.game.set.filter(function (i) { return DONE[IDS[i]] || answered(i); }).length;
      var right = S.game.set.filter(function (i) { return (DONE[IDS[i]] || S.results[i] || {}).status === 'correct'; }).length;
      if (!all && (sent.some(function (e) { return !DONE[e[0]] && !GONE[e[0]]; }) || r.game.answered > known + MORE || r.game.done && r.game.now && r.game.now.right !== right)) return save(true);
      if (all) MORE = Math.max(0, r.game.answered - known);
      sent.forEach(function (e) { if (!DONE[e[0]] && !GONE[e[0]]) DONE[e[0]] = S.results[AT[e[0]]]; });
      if (all) catchUp();
      return r;
    });
  }
  // Questions answered in another tab or on another device: here too. And the server's word on the ones this page checked itself
  // (one still in the line gets it from serverAnswer, which also changes what the screen says).
  function catchUp() {
    S.game.set.forEach(function (i) { if (DONE[IDS[i]] && !SAVE_Q.some(function (j) { return j.i === i; })) S.results[i] = DONE[IDS[i]]; });
    if (!$('play').hidden && $('result').hidden && !answering && cur >= 0 && answered(cur)) setTimeout(function () { if (!$('play').hidden && $('result').hidden && answered(cur)) showQuestion(); }, 0);
  }

  /* ---------- the answers that aren't saved yet: the page's line, in this program's way (takeOver puts it in place of the page's own) ----------
     An answer is only let go when it is saved, or when the server says it can't count (closed, a new try, a question he took out). Until then it is on the
     device. What can stand in the way:
     - The game is off this student's list, was deleted, or the server doesn't know it (HALT): one line that stays, and a quiet look every minute.
     - A slow or broken moment: the same few quick tries as before, then again after 15, 30 and 60 seconds.
     - One answer the server can't take while it is fine otherwise: the others go one at a time without it. After two such rounds it is put aside (BAD, also
       after a reload), the line says to tell the teacher, and it is tried alone once a minute.
     The words say why it waits: the server's own when it gave some, no internet only when there is none. */
  var NEXT = [15000, 30000, 60000], ASK_AGAIN = 60000, TELL_AFTER = 120000;
  var BAD = [], ONLY = null, LINE = false, HALT = '', rounds = 0, since = 0, badTimer = 0, badAsked = false, away = false, awayMark = '';
  function waiting() { return SAVE_Q.length + BAD.length; }
  function keep() {
    if (!S || S.teacher || away) return;
    try { if (waiting()) localStorage.setItem(S.pendKey, JSON.stringify(SAVE_Q.concat(BAD))); else localStorage.removeItem(S.pendKey); } catch (e) { /* a private window keeps nothing */ }
  }
  function calm() { HALT = ''; rounds = 0; since = 0; }
  function fresh() { calm(); BAD = []; ONLY = null; clearTimeout(saveRetry); saveRetry = 0; clearTimeout(badTimer); badTimer = 0; }
  function lineText() {
    var n = waiting(), last = n === 1 ? 'Your last answer is' : 'Your last ' + n + ' answers are', it = n === 1 ? 'It stays on this device and saves' : 'They stay on this device and save';
    if (HALT) return (HALT === 'missing' ? 'This game is not on your list any more.' : 'The class website can\'t save this game right now.') + (n ? ' ' + last + ' not saved.' : '') + ' Tell your teacher.' + (n ? ' ' + it + ' when the game is back.' : '');
    if (BAD.length) return (BAD.length === 1 ? 'One of your answers won\'t save.' : BAD.length + ' of your answers won\'t save.') + ' Tell your teacher. You can keep playing.';
    if (!since || !n || clock() - since < TELL_AFTER) return '';
    return noNet() ? 'No internet right now. ' + last + ' not saved. ' + it + ' when it comes back.' : last + ' not saved yet. Tell your teacher. Keep this page open: it keeps trying.';
  }
  function draw() {
    var text = away ? '' : lineText(), box = $('ghLine');
    if (!box) { if (!text) return; box = el('div', 'gh-line'); box.id = 'ghLine'; box.setAttribute('role', 'status'); $('app').parentNode.insertBefore(box, $('app')); }
    if (box.textContent !== text) box.textContent = text;
    box.hidden = !text;
    document.documentElement.style.setProperty('--gh-line', box.offsetHeight + 'px');
    if (draw.tall !== box.offsetHeight) { draw.tall = box.offsetHeight; layoutPlay(); }
    if (endScreen.last) endScreen.last();
  }
  window.addEventListener('resize', function () { if ($('ghLine')) draw(); });
  function later(ms) { clearTimeout(saveRetry); saveRetry = setTimeout(function () { saveRetry = 0; flush(); }, ms); draw(); }
  function giveUp(err) {   // this round didn't work
    saving = false; since = since || clock(); keep(); later(NEXT[Math.min(rounds++, NEXT.length - 1)]);
    if (lineText()) return;
    toast(null, err.why === 'words' ? err.words + ' Your answers are kept here and save by themselves.' : noNet() ? 'No internet right now. Your answers are kept here and save when it comes back.'
      : 'The class website is slow right now. Your answers are kept here and save by themselves.', 5000);
  }
  function ask(job, only, patient, good, bad) {
    function call(ok, fail) { ONLY = only ? job : null; LINE = true; api.answer(job.i, job.picks, job.power, ok, fail); }
    if (patient) withRetry(call, good, bad); else call(good, bad);
  }
  function drop(job) { function other(j) { return j !== job; } SAVE_Q = SAVE_Q.filter(other); BAD = BAD.filter(other); keep(); }
  function got(job, r, st) {   // false: another game came in meanwhile (a new try from another tab)
    if (S !== st) { saving = false; flush(); return false; }
    calm(); drop(job); serverAnswer(job, r); draw();
    return true;
  }
  // A real no. true: the line stops here
  function refused(err, job) {
    if (cpIsSignInError(err)) { saving = false; signedOutMidway(); return true; }   // stays in line: sent once they sign in again
    if (err.code === 'closed') { saving = false; closedMidway(err); fresh(); SAVE_Q = []; keep(); draw(); return true; }
    if (err.code === 'missing' || err.code === 'Not found.') { saving = false; HALT = err.code; keep(); $('toastWrap').textContent = ''; later(ASK_AGAIN); return true; }
    if (notInGame(err)) { drop(job); $('msg').textContent = ''; $('msg').appendChild(el('div', 'errorBox', err.message)); }
    return false;
  }
  function flush() {
    if (!S || away) return;
    if (SAVE_Q.some(function (j) { return j.bad; })) { BAD = BAD.concat(SAVE_Q.filter(function (j) { return j.bad; })); SAVE_Q = SAVE_Q.filter(function (j) { return !j.bad; }); }   // put aside before the page was loaded again
    draw();
    if (saving || saveRetry && (HALT || rounds > 1)) return;
    if (!SAVE_Q.length) { askBad(); return; }
    var job = SAVE_Q[0], st = S;
    saving = true;
    ask(job, false, !rounds && !HALT, function (r) { if (got(job, r, st)) { saving = false; flush(); } }, function (err) {
      if (refused(err, job)) return;
      if (SAVE_Q.indexOf(job) === -1) { saving = false; flush(); return; }
      if (err.why === 'slow') oneByOne(err, st); else giveUp(err);
    });
  }
  // All together didn't work. Is it the server, or one of the answers? A look without any new answer tells
  function oneByOne(err, st) {
    var body = { att: S.game.attempt, log: LOG.filter(function (e) { return DONE[e[0]]; }), all: true };
    if (S.teacher) { body.kept = KEEP; body.had = 0; }
    post('checkGameSave', body).then(function () {
      var list = SAVE_Q.slice().sort(function (a, b) { return (a.n || 0) - (b.n || 0); }), lost = 0;
      function miss(job) { job.n = (job.n || 0) + 1; lost++; }
      if (S !== st) { saving = false; flush(); return; }
      if (list.length === 1) miss(list.shift());   // it was alone in that request
      (function next() {
        var job = list.shift();
        if (job && lost < 3) return ask(job, true, false, function (r) { if (got(job, r, st)) next(); }, function (e) {
          if (refused(e, job)) return;
          if (SAVE_Q.indexOf(job) === -1) return next();
          if (e.why !== 'slow') return giveUp(e);
          miss(job); next();
        });
        SAVE_Q.forEach(function (j) { if (j.n >= 2) { j.bad = 1; BAD.push(j); } });
        SAVE_Q = SAVE_Q.filter(function (j) { return !j.bad; });
        if (SAVE_Q.length) return giveUp(err);
        saving = false; calm(); keep(); draw();
        if (LAST) { S.game = play(LAST.game); S.grade = LAST.grade; if (!$('play').hidden) paintTop(); }
        if (!$('done').hidden) window.doneSaved();
        flush();
      })();
    }, function (e) { if (!/^(signin|missing|Not found\.)$/.test(e.code) || !refused(e)) giveUp(e.why === 'net' || e.why === 'words' ? e : err); });   // (closed, another try: the next round hears it with its answer)
  }
  function askBad() {
    if (!BAD.length || badTimer) return;
    badTimer = setTimeout(function () {
      badTimer = 0; badAsked = true;
      if (saving || SAVE_Q.length || !BAD.length || away) { askBad(); return; }
      var job = BAD[0], st = S;
      saving = true;
      ask(job, true, false, function (r) {
        if (!got(job, r, st)) return;
        // It does save, so it was a bad moment and not the answer: the others go back in the line, all together. One more miss puts one aside again
        BAD.forEach(function (j) { j.bad = 0; j.n = 1; });
        SAVE_Q = BAD.concat(SAVE_Q); BAD = []; keep();
        saving = false; flush();
      }, function (err) {
        if (refused(err, job)) return;
        saving = false;
        if (BAD[0] === job) { BAD.push(BAD.shift()); keep(); }
        flush();
      });
    }, badAsked ? ASK_AGAIN : 1500);
  }

  // The game as the server has it now, in place of the one on the page (it closed, a question was taken out, another tab started over)
  function adopt(st, say) {
    var left = st.game.attempt === S.game.attempt ? BAD : [];   // (answers that won't save stay, also when a question was taken out)
    fresh(); SAVE_Q = []; keep();
    clearTimeout(nextTimer); stopSpeaking();
    ['confirmBox', 'boardBox', 'zoomBox', 'count'].forEach(function (x) { $(x).hidden = true; });
    cur = -1; answering = false; picked = []; armed = ''; used = ''; firstMiss = [];
    S = toPage(st); remember();
    $('msg').innerHTML = '';
    makeOrder();
    left = left.filter(function (j) { return j.id in AT; });
    if (left.length) { left.forEach(function (j) { j.i = AT[j.id]; }); BAD = left; keep(); BAD = []; resumePending(); }
    draw(); showLobby(); $('overBtn').disabled = false;
    if (say) toast(null, say, 8000);
    loadBoard(true);
  }
  function refresh(say) {
    var st = S;
    CP.send('checkOpen', { id: id }).then(function (r) {
      if (S !== st || SAVE_Q.length || saving) return;
      if (r && r.game && r.game.email === RAW.email) adopt(r.game, say); else if (r && r.items && !r.game) goTest();
    }, function () { /* what is on the page stays */ });
  }
  function closedNow(e, lost) {
    S.close.note = e.words;
    setTimeout(function () { refresh(lost ? (lost === 1 ? 'The game closed before your last answer saved, so it doesn\'t count.' : 'The game closed before your last ' + lost + ' answers saved, so they don\'t count.') : ''); }, 0);
  }

  window.MOCK_API = {
    getState: function (ok, fail) {
      if (!CP) return fail(new Error('Class Pass did not load. Reload the page to try again.'));
      CP.ready(function (s) {
        if (!s.signedIn) return ok({ needSignIn: true, title: 'Review game' });
        var had = handed();
        if (had) return open(had, ok);
        CP.send('checkOpen', { id: id }).then(function (r) {
          if (r && r.game) return open(r.game, ok);
          if (r && r.error === 'signin') return ok({ needSignIn: true, title: 'Review game', again: true });
          if (r && r.items) return goTest();   // not a game (any more)
          fail(r && r.error === 'setup' && r.message ? new Error(r.message) : fault(r));   // anything but a real no is asked again (cpFail)
        }, function () { fail(offline()); });
      });
    },
    answer: function (i, picks, power, ok, fail) {
      var q = IDS[i], st = S, line = LINE;   // line: asked by the line of waiting answers (ask), not by the screen
      LINE = false;
      function give() {
        if (GONE[q]) {
          fail(new Error('That question isn\'t part of your game any more, so it doesn\'t count.'));
          afterSaves(function () { refresh('Your teacher changed this game.' + (BAD.length ? '' : ' Your other answers are saved.')); });
          return;
        }
        var e = LOG.filter(function (x) { return x[0] === q; })[0];
        ok({ result: DONE[q], grade: LAST.grade, game: play(LAST.game), earned: EARNED.shift() || '', gained: 0, power: e ? e[2] : '' });
      }
      note(i, picks, power);
      if (LAST && (DONE[q] || GONE[q])) { setTimeout(give, 0); return; }   // it went along with the one before it
      save(false).then(function (r) { setTimeout(function () { if (S === st && r) give(); else if (line) ok({}); }, 0); }, function (e) {
        setTimeout(function () {
          if (S !== st) return line ? ok({}) : 0;   // a new game came in meanwhile: the line has to hear that this one is over, or it would wait for it for good (got)
          if (e.code === 'oldtry' && e.state) { movedAt = clock(); adopt(e.state, e.words); ok({}); return; }   // ok: the page's line is empty now, and that answer was the old try's
          var lost = e.code === 'closed' ? Math.max(1, waiting()) : 0;
          fail(e);
          if (lost) closedNow(e, lost);
        }, 0);
      });
    },
    startOver: function (ok, fail) {
      // Start Over was waiting for an answer to save, and the save said a new game was started somewhere else: that one stays
      if (clock() - movedAt < 3000) { showLobby(); $('overBtn').disabled = false; return; }
      var body = { att: S.game.attempt };
      if (S.teacher) { body.kept = KEEP; body.log = LOG; }
      post('checkGameAgain', body).then(function (st) {
        fresh();   // (an answer that wouldn't save was the old try's)
        S = toPage(st); remember(); keep(); draw();
        setTimeout(function () { ok({ game: S.game, grade: S.grade, results: S.results }); }, 0);
      }, function (e) {
        setTimeout(function () {
          if (e.code === 'nostartover') S.game.startOver = false;
          fail(e);
          if (e.code === 'missing' || e.code === 'Not found.') { HALT = e.code; $('msg').textContent = ''; draw(); }   // one line that stays, in place of "reload the page"
          if (e.code === 'closed') closedNow(e, 0);
        }, 0);
      });
    },
    // Every third answer asks for it, only for the place in the corner: half a minute old is fine (the server keeps it that long too)
    board: function (ok, fail) {
      if (BOARD && S && !S.game.done && !$('play').hidden && $('boardBox').hidden && clock() - boardAsked < 30000) { var had = BOARD; setTimeout(function () { ok(had); }, 0); return; }
      boardAsked = clock();
      post('checkGameBoard', {}).then(function (b) { ok(b); }, function (e) { fail(e); });
    }
  };
  // What /pass/test/ asked for a moment ago (self-check.js, playGame): used once, and only with the same sign-in
  function handed() {
    var h = null;
    try { h = JSON.parse(sessionStorage.getItem(HANDED) || 'null'); sessionStorage.removeItem(HANDED); } catch (e) { h = null; }
    return h && h.a === id && h.m === CP.mark() && Date.now() - h.at >= 0 && Date.now() - h.at < 60000 && h.s && h.s.questions ? h.s : null;
  }
  /* ---------- the end screen: it never says saved before it is, and it has the server's count ---------- */
  function endScreen() {
    if (endScreen.on) return;
    endScreen.on = true;
    var show = window.showDone, saved = window.doneSaved, count = -1;
    function last() {
      var p = document.querySelector('#done .lastStep');
      if (!p) return;
      if (!endScreen.words) endScreen.words = p.textContent;
      var n = waiting(), stuck = n && lineText();   // stuck: the line at the top says why
      p.textContent = stuck ? (BAD.length && !SAVE_Q.length ? 'Your other answers are saved.' : n === 1 ? 'Your last answer is not saved yet.' : 'Your last ' + n + ' answers are not saved yet.')
        : n ? 'Your last answers are still saving. Keep this page open for a moment.' : endScreen.words;
      var gc = document.querySelector('#done .toClassroom'); if (gc) gc.hidden = !!n;
    }
    function grade() { var g = $('doneGrade'); if (g && !$('done').hidden && SAVE_Q.length) g.textContent = lineText() ? 'Grade: not up to date yet' : 'Grade: saving your last answers…'; }
    endScreen.last = function () { last(); grade(); };
    window.showDone = function (fresh) { show(fresh); count = rightCount(); endScreen.last(); };
    window.doneSaved = function () { if (rightCount() !== count) return window.showDone(false); saved(); last(); };
  }
  // The page's own functions for its line, Start Over and Sign out, in this program's way
  function takeOver() {
    if (takeOver.on) return;
    takeOver.on = true;
    var signOut = window.signOutHere;
    window.flushSaves = flush; window.keepPending = keep;
    window.whenSaved = function (fn) {
      function off(on) { document.querySelectorAll('#done button, #lobby button').forEach(function (b) { b.disabled = on; }); }
      function step() {   // true: decided
        if (HALT && waiting()) { toast(null, 'You can\'t start over right now. Your answers would be lost.', 5000); return true; }
        if (SAVE_Q.length || saving) return false;
        if (BAD.length) lose(); else fn();
        return true;
      }
      if (startWaiting || step()) return;
      startWaiting = true; off(true);
      if (!saving) { clearTimeout(saveRetry); saveRetry = 0; flush(); }
      toast(null, 'Saving your last answer before starting over…', 3200);
      var began = clock(), told = began, t = setInterval(function () {
        var now = clock(), late = now - began >= 45000;
        if (!late && (SAVE_Q.length || saving) && !HALT) { if (now - told >= 3000) { told = now; toast(null, 'Still saving your last answer…', 3200); } return; }
        clearInterval(t); startWaiting = false; off(false);
        if (!step()) toast(null, 'Your last answer hasn\'t saved yet. Wait a minute, then press Start Over again. If it keeps happening, tell your teacher.', 8000);
      }, 500);
      function lose() { askConfirm((BAD.length === 1 ? 'One of your answers won\'t save. If you start over now, it doesn\'t' : BAD.length + ' of your answers won\'t save. If you start over now, they don\'t') + ' count. Tell your teacher first if you want to keep your score.', fn, 'Start Over'); }
    };
    window.signOutHere = function () {
      var n = waiting();
      if (answering || !n || !lineText()) { signOut(); return; }
      askConfirm('Sign out? ' + (n === 1 ? 'One answer isn\'t saved yet. It stays on this device and saves' : n + ' answers aren\'t saved yet. They stay on this device and save') + ' when you sign in here and open this game again.', function () {
        keep(); leaving = true;
        CP.signOut().then(function () { location.replace(window.cpPassUrl()); });
      }, 'Sign out');
    };
  }
  function open(st, ok) {
    endScreen(); takeOver();
    var p = toPage(st);
    remember();
    gather(p);
    if (EMBED && st.preview && ONE) return one(p, ok);
    ok(p);
  }

  /* ---------- one question, for the editor ---------- */
  function one(p, ok) {
    document.documentElement.classList.add('gh-one');
    var focus = HTMLElement.prototype.focus;   // the teacher is typing in the editor: this frame never takes the cursor until it is clicked
    HTMLElement.prototype.focus = function () {};
    document.addEventListener('pointerdown', function () { HTMLElement.prototype.focus = focus; }, { once: true, capture: true });
    try { window.parent.postMessage({ sckEmbedH: 560 }, location.origin); } catch (e) { /* not in a frame */ }
    if (!(ONE in AT)) { window.cpFail(new Error('Students don\'t get this question in the game. A review game plays only multiple choice and true or false questions that have a right choice.')); $('loading').querySelector('button').remove(); return; }
    p.game.set = [AT[ONE]]; p.game.powers = {};
    // Next: the same question again
    window.showDone = function () { S.results = {}; LOG = []; DONE = {}; LAST = null; EARNED = []; HAD = 0; Object.assign(S.game, { points: 0, streak: 0, answered: 0, powers: {}, done: false }); showQuestion(); };
    ok(p);
    showQuestion();
  }

  /* ---------- the internet, other tabs, new page code ---------- */
  window.addEventListener('offline', function () { if (S) toast(null, 'No internet right now. Keep playing: your answers are kept here and save when it comes back.', 7000); });
  window.addEventListener('online', function () { if (S && SAVE_Q.length && !saving) { clearTimeout(saveRetry); saveRetry = 0; flush(); } });
  window.addEventListener('storage', function (e) { if (away && e.key === 'ps8-tests-pass-v1' && CP.mark() && CP.mark() !== awayMark) { leaving = true; location.reload(); } else if (S && !away && e.key === 'ps8-tests-pass-v1') same().catch(function () { /* asked again with the next save */ }); });
  window.addEventListener('pageshow', function (e) { if (e.persisted && CP && CP.mark() !== mark) { leaving = true; location.reload(); } });   // Back, after someone else signed in
  document.addEventListener('load', function (e) { if (e.target && e.target.classList && e.target.classList.contains('sck-rpic')) layoutPlay(); }, true);   // a picture inside the words came in: fit again

  // New code (like NEW CODE in self-check-test.js): the build stamps the page's files in /pass/test/version.json. An open game loads itself again only on
  // the start screen, or on the results after a quiet minute: never in the middle of a question, and never with an answer that isn't saved.
  var verMine = '', verWant = false, touched = clock();
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (n) { document.addEventListener(n, function () { touched = clock(); }, { capture: true, passive: true }); });
  function quiet() {
    var still = clock() - touched;
    return !!S && !SAVE_Q.length && !saving && !answering && !startWaiting && !window.cpCardOpen && !(S.teacher && LOG.length) &&
      ['confirmBox', 'boardBox', 'zoomBox', 'count', 'play', 'fun'].every(function (x) { return $(x).hidden; }) &&
      (!$('lobby').hidden && still > 4000 || !$('done').hidden && still > 60000);
  }
  function verAsk() {
    fetch(TEST + 'version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var v = j && typeof j.v === 'string' ? j.v : '';
      if (v && !verMine) verMine = v; else if (v && v !== verMine) verWant = true;
    }, function () { /* no internet right now: asked again later */ });
  }
  if (!EMBED) { verAsk(); setInterval(verAsk, 180000); setInterval(function () { if (verWant && quiet()) { leaving = true; location.reload(); } }, 2000); }
})();

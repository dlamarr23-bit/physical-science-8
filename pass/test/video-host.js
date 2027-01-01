/* THE VIDEO CHECK'S HOST (2026-12-24, DESIGN-video-check.md). /pass/test/video/?a=<id> is the old Video Check's own page (video-check/Index.html, put
   here by scripts/test-video.js), so watching and answering look and work the way students know them. This file stands where that page has its Class
   Pass block. It gives the page
   - the names it uses from that block (cpRun, cpCard, cpPicture, cpStep ...), on top of test-pass.js;
   - cpRun, the page's one way to its server, turned into this program's requests (SelfCheckWatch.gs): checkOpen, checkWatchSave, checkWatchShow,
     checkWatchPoll for a student, checkLive... for the teacher's live lesson screen (?mode=live).
   The page counts questions by place and choices from 0; the server knows questions by ID and choices from 1.
   WHAT IS SENT: LINE has every change the server hasn't confirmed, each with its count k, which only goes up. Every request carries all of them, so
   one that got lost on the way is there again, and the same one twice changes nothing.
   KEPT ON THE DEVICE until it is saved: only the answers and how far the video got (never a name), under this student's own key. Only that student's
   sign-in reads or sends them. The page never loads itself again while a video plays or something isn't saved. */
(function () {
  'use strict';
  var CP = window.IS8ClassPass, TEST = '/pass/test/', HANDED = 'ps8-video-open', KEPT = 'videocheck-pending:ps8:', KEPT_DAYS = 14, CAPTIONS = 'ps8-video-captions';
  var id = (/[?&]a=([a-z0-9]{4,20})\b/.exec(location.search) || [])[1] || '';
  var EMBED = /[?&]embed=1\b/.test(location.search), ONE = (/[?&]q=([\w-]+)/.exec(location.search) || [])[1] || '', LIVE = /[?&]mode=live\b/.test(location.search);
  var TAB = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);   // this page's own shelf: two tabs never wipe each other's answers
  var leaving = false;   // going to another page on purpose: no "Leave site?" box, what isn't saved is on the device

  if (!id) { location.replace('/404.html'); return; }
  function $(x) { return document.getElementById(x); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function goTest() { leaving = true; location.replace(TEST + location.search + location.hash); }
  function now() { return Date.now(); }
  function rnd(ms) { return Math.floor(Math.random() * ms); }

  /* ---------- the names the page has from the Class Pass block ---------- */
  window.CP_SITE = true;
  window.CP_APP = 'ps8:' + id; window.CP_EXEC = '';
  window.cpCardOpen = false;
  window.cpIsSignInError = function (err) { return /SIGNIN/.test(String((err && err.message) || err || '')); };
  window.cpGo = function (url) { leaving = true; location.replace(url); };
  window.cpPassUrl = function () { return TEST + '?a=' + id; };
  window.cpSignOut = function (done) { CP.signOut().then(function () { done(); }); };
  window.cpTakeState = window.cpSavedState = function () { return null; };   // getStudentState looks for what was handed over, once the sign-in is known
  window.cpNeedSignIn = window.cpSameAsKept = function () { return false; };
  window.cpSaveState = window.cpSyncStart = window.cpSyncEnd = window.cpSyncFail = function () {};
  // A picture that doesn't load (Drive is busy when a whole class opens one) is asked for once more
  window.cpPicture = function (img, src) {
    src = String(src || '');
    if (!/^(https:\/\/|http:\/\/localhost[:\/]|\/assets\/|blob:)[^\s"'<>\\]+$/i.test(src)) return;
    img.addEventListener('error', function once() {
      img.removeEventListener('error', once);
      setTimeout(function () { img.src = src + (/^blob:/.test(src) ? '' : (src.indexOf('?') === -1 ? '?' : '&') + 'again=1'); }, 2000 + rnd(2500));
    });
    img.src = src;
  };
  // The loading card: what it is doing, a moving bar, and Try again when it takes long
  var stepTimer = 0, openTimer = 0;
  window.cpStep = function (n, text) {
    var ld = $('loading');
    if (ld.querySelector('.vh-bar')) { ld.querySelector('.vh-step').textContent = text; return; }
    ld.textContent = ''; ld.hidden = false;
    var bar = mk('div', 'vh-bar'), note = mk('div', 'vh-note'), again = againBtn(), t0 = now();
    bar.appendChild(mk('span')); bar.setAttribute('aria-hidden', 'true'); note.setAttribute('aria-live', 'polite'); again.hidden = true;
    [mk('div', 'vh-step', text), bar, note, again].forEach(function (x) { ld.appendChild(x); });
    clearInterval(stepTimer);
    stepTimer = setInterval(function () {
      if (ld.hidden || !note.isConnected) { clearInterval(stepTimer); return; }
      if (now() - t0 > 10000 && !note.textContent) note.textContent = 'Still working. This can take a moment.';
      if (now() - t0 > 25000) again.hidden = false;
    }, 500);
  };
  window.cpStepNote = function (text) { var n = document.querySelector('#loading .vh-note'); if (n) n.textContent = text; };
  function againBtn() { var b = mk('button', 'vh-again', 'Try again'); b.type = 'button'; b.onclick = function () { leaving = true; location.reload(); }; return b; }
  // It didn't open. A slow moment passes, so the page asks again by itself; a real no doesn't, but what never got saved is still here
  window.cpFail = function (err) {
    var ld = $('loading'), slow = !!(err && err.again);
    clearInterval(stepTimer);
    ld.hidden = false; ld.textContent = '';
    ld.appendChild(mk('div', 'vh-step', said(err)));
    if (slow || keptHere()) ld.appendChild(mk('div', 'vh-note', slow ? 'This page tries again by itself.' : 'Answers that aren\'t saved yet are kept on this device. They save when this Video Check opens here again.'));
    ld.appendChild(againBtn());
    $('app').hidden = true;
    clearTimeout(openTimer);
    if (slow) openTimer = setTimeout(LIVE && CP.isTeacher() ? window.teacherBoot : window.studentBoot, 12000 + rnd(6000));
  };
  function said(err) { return String((err && err.message) || err || 'Something went wrong.').replace(/^(BUSY|NETWORK|SIGNIN|NOT OPEN): /, ''); }
  function keptHere() { try { return Object.keys(localStorage).some(function (k) { return k.indexOf(KEPT + id + ':') === 0; }); } catch (e) { return false; } }

  /* ---------- signing in ---------- */
  function toGoogle(spot) {   // Google's sign-in leaves this page: what isn't saved is on the device, and comes back with the same student
    spot.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.tp-google')) { keep(); leaving = true; setTimeout(function () { leaving = false; }, 8000); } }, true);
  }
  // The whole page, before the video is there (the page's showSignIn)
  window.cpCard = function (box, info) {
    var spot = mk('div', 'vh-spot'), msg = mk('p', 'cp-msg');
    msg.setAttribute('role', 'status');
    if (CP.oneLink) { box.appendChild(mk('p', null, 'This link stopped working. Ask your teacher for a new one.')); return; }
    box.appendChild(mk('p', null, info.again ? 'Your sign-in ran out. Sign in again to open your Video Check.' : LIVE ? 'Sign in to open the live lesson screen.' : 'Sign in with Class Pass so your answers save and go to your teacher.'));
    box.appendChild(spot); box.appendChild(msg);
    toGoogle(spot);
    CP.signInButton(spot, msg, function () { leaving = true; location.reload(); });
    var b = spot.querySelector('button'); if (b) setTimeout(function () { b.focus(); }, 30);
  };
  // A sign-in that ran out in the middle: a card over the page. The same student goes on where they were
  var AFTER = [];   // what waits for the sign-in
  function signedOut(then) {
    if (then) AFTER.push(then);
    if (window.cpCardOpen || away) return;
    window.cpCardOpen = true;
    keep(); leaveFull();
    if (window.P && P.state() === 'playing') P.pause();
    var back = mk('div', 'modal'), card = mk('div', 'modal-card'), spot = mk('div', 'vh-spot'), msg = mk('p', 'cp-msg'), h = mk('h2', null, 'You were signed out');
    back.id = 'vhSignIn'; back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); h.id = 'vhSignInH'; back.setAttribute('aria-labelledby', h.id); msg.setAttribute('role', 'status');
    card.appendChild(h);
    if (CP.oneLink) card.appendChild(mk('p', null, 'This link stopped working. Your answers are kept on this device. Leave this page open and tell your teacher.'));
    else {
      card.appendChild(mk('p', null, window.T ? 'Your sign-in ran out. Sign in again and the lesson goes on.' : 'Your sign-in ran out. Your answers are safe. Sign in again and keep going.'));
      card.appendChild(spot); card.appendChild(msg);
      toGoogle(spot);
      CP.signInButton(spot, msg, function () {
        msg.className = 'cp-msg'; msg.textContent = 'Signing in...';
        if (window.T) { if (CP.isTeacher()) return back_(); leaving = true; location.reload(); return; }
        whoNow().then(function (g) {
          if (!g) { msg.className = 'cp-msg bad'; msg.textContent = 'That didn\'t work. Try again.'; return; }
          if (me(g)) { remember(); back_(); toast('You\'re signed in again.', 4000); } else { gone(); someoneElse(g); }
        }, function () { msg.className = 'cp-msg bad'; msg.textContent = 'No answer. Check the internet connection and try again.'; });
      });
    }
    function gone() { window.cpCardOpen = false; back.remove(); }
    function back_() { gone(); var list = AFTER; AFTER = []; HALT = ''; list.forEach(function (f) { f(); }); wake(); flush(); }
    back.appendChild(card); document.body.appendChild(back);
    var b = spot.querySelector('button'); if (b) setTimeout(function () { b.focus(); }, 30);
  }
  function leaveFull() { if (fullEl() && !pageFull()) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* it stays */ } }

  /* ---------- the whole page in full screen (Donny, 2026-12-30: "have the assignment open in full screen") ----------
     A browser allows that only right after a click or a key, so the student's first one on the page does it (GONE_FULL). Esc or the button at the top right goes
     out of it, and then only the button goes back. It stays while the lesson starts, ends and opens the video, because the page is never loaded again.
     The video's own square still makes the video fill the screen, on top of this one (stageFull). Not for the teacher, and not on a phone. */
  var GONE_FULL = false, FULL_NO = 0;
  function pageFull() { return !window.T && fullEl() === document.documentElement; }
  function stageFull() { return !!fullEl() && !pageFull(); }
  function fullCan() { return !!RAW && !RAW.preview && !!S && !T && !EMBED && !away && window.innerWidth >= 900 && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen; }
  function goFull() {
    try { document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(function () { GONE_FULL = true; fullBtn(); }, function () { FULL_NO++; fullBtn(); }); } catch (e) { FULL_NO++; }
  }
  function firstUse(e) {
    if (!e.isTrusted || GONE_FULL || FULL_NO > 2 || !fullCan() || window.cpCardOpen || fullEl()) return;
    if (e.type === 'keydown' && (e.ctrlKey || e.altKey || e.metaKey || /^(Escape|Tab|Shift|Control|Alt|Meta|CapsLock|F\d+)$/.test(e.key))) return;
    if (e.target.closest && e.target.closest('a[href], select, .linkbtn, .fsbtn, #vhFull')) return;
    goFull();
  }
  document.addEventListener('click', firstUse, true); document.addEventListener('keydown', firstUse, true);
  function fullBtn() {
    var b = $('vhFull'), slot = document.querySelector('.vcstyle'), on = pageFull(), text;
    if (!slot || !fullCan()) { if (b) b.remove(); return; }
    if (!b) { b = mk('button'); b.id = 'vhFull'; b.type = 'button'; b.onclick = function () { if (pageFull()) try { document.exitFullscreen(); } catch (x) { /* it stays */ } else goFull(); }; }
    if (b.parentNode !== slot.parentNode) slot.parentNode.insertBefore(b, slot);
    text = on ? 'Exit full screen' : 'Full screen';
    if (b.textContent !== text) b.textContent = text;
    b.classList.toggle('vh-first', !GONE_FULL && !on);
  }

  /* ---------- who is it? ---------- */
  var mark = '', child = '', away = false;
  function remember() { mark = CP.mark(); child = JSON.stringify(CP.who().user || {}); }
  // Who is signed in on this browser right now? { email, preview }; { none } = it isn't on their list; { other } = it is other work now; null = no answer
  function whoNow() {
    return CP.send('checkOpen', { id: id }).then(function (r) {
      return !r ? null : r.watch ? { email: r.watch.email, preview: !!r.watch.preview } : r.items ? { other: true } : r.error === 'missing' || r.error === 'Not found.' ? { none: r.error } : null;
    });
  }
  function me(g) { return !!RAW && (g.none || g.other ? JSON.stringify(CP.who().user || {}) === child : g.email === RAW.email && g.preview === !!RAW.preview); }
  // One browser, one sign-in: when someone else signed in (another tab of a shared Chromebook), this page never sends this student's answers as theirs
  function same() {
    if (!RAW || CP.oneLink || !CP.mark() || CP.mark() === mark) return Promise.resolve();
    if (away) return new Promise(function () {});
    return whoNow().then(function (g) {
      if (!g) throw fault(null);
      if (me(g)) { remember(); return; }
      someoneElse(g);
      return new Promise(function () {});
    });
  }
  function someoneElse(g) {
    if (away) return;
    keep();
    var u = CP.who().user || {}, n = unsent(), box, spot = mk('div', 'vh-spot'), msg = mk('p', 'cp-msg'), name = u.teacher ? 'Your teacher' : u.first ? u.first + (u.lastInitial ? ' ' + u.lastInitial + '.' : '') : 'Another student';
    away = true; LINE = []; DONE = PROG = null;
    leaveFull(); $('confirmBox').hidden = true; $('toast').hidden = true;
    window.stopTimers();
    box = window.clearApp();
    window.header(box, S ? S.title : document.title);
    window.S = null; draw();
    box = box.appendChild(mk('div', 'livebox vh-other'));
    box.appendChild(mk('h2', null, 'Someone else signed in on this device'));
    box.appendChild(mk('p', null, name + ' is signed in now.' + (g.none || g.other ? ' This Video Check is not on their list.' : '')));
    if (!g.none && !g.other) { var b = mk('button', 'blue', 'Open it for ' + (u.teacher ? 'your teacher' : u.first || 'them')); b.type = 'button'; b.onclick = function () { leaving = true; location.reload(); }; box.appendChild(b); }
    box.appendChild(mk('p', null, 'Was this your page? Sign in again to go on.' + (n ? ' ' + (n === 1 ? 'One answer isn\'t saved yet. It is' : n + ' answers aren\'t saved yet. They are') + ' kept here for you until then.' : '')));
    msg.setAttribute('role', 'status'); box.appendChild(spot); box.appendChild(msg);
    toGoogle(spot);
    CP.signInButton(spot, msg, function () { leaving = true; location.reload(); });
  }

  /* ---------- requests ---------- */
  // Only these are a no. Anything else (the Sheet is slow, Google is having a moment) passes by itself, so it is asked again
  var NOS = { signin: 'SIGNIN: ', missing: '', 'Not found.': '', wait: 'NOT OPEN: ', notwatch: '', changed: '', notyet: 'NOT YET: ', over: '', closed: 'NOT OPEN: ', period: '', video: '', setup: '' };
  function fault(r) {
    var no = !!r && r.error in NOS, limit = !!r && r.error === 'busy' && /a lot/.test(r.message || ''), words = r && (no || r.error === 'busy') && r.message || 'The class website didn\'t answer. Try again in a minute.';
    if (no && !r.message) words = r.error === 'Not found.' ? 'This can\'t open right now. Tell your teacher.' : words;
    var e = new Error((no ? NOS[r.error] : 'BUSY: ') + words);
    e.code = no ? r.error : limit ? 'limit' : 'busy'; e.again = !no; e.why = no ? '' : limit ? 'limit' : 'slow';
    return e;
  }
  function noNet() { return navigator.onLine === false; }
  function offline() { var e = new Error('NETWORK: ' + (noNet() ? 'No internet right now. Check the Wi-Fi.' : 'The class website didn\'t answer. Try again in a minute.')); e.code = 'net'; e.again = true; e.why = 'net'; return e; }
  function within(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(offline()); }, ms); p.then(function (r) { clearTimeout(t); ok(r); }, function (e) { clearTimeout(t); no(e); }); }); }
  // ONCE: the live screen itself tries again, with what is true by then. A second try that CP.send had left running opened a question again that he had gone on from
  // (No internet: asked all the same, a device can be wrong about that, but nobody waits long for the answer)
  var ONCE = /^checkLive(Next|Open|Close)$/;
  function post(action, data) {
    return within(same().then(function () { return CP.send(action, Object.assign({ id: id }, RAW && RAW.grace ? { grace: RAW.grace } : {}, data), ONCE.test(action)); }), noNet() ? 2500 : 45000).then(function (r) {
      if (r && r.ok) return r;
      throw fault(r);
    }, function (e) { throw e && e.code ? e : offline(); });
  }
  // Things that are asked again after a while, and at once when the internet is back
  var NAPS = [];
  function nap(f, ms) { var n = { f: f }; n.t = setTimeout(function () { NAPS.splice(NAPS.indexOf(n), 1); f(); }, ms); NAPS.push(n); return n; }
  function noNap(n) { if (!n) return; clearTimeout(n.t); if (NAPS.indexOf(n) !== -1) NAPS.splice(NAPS.indexOf(n), 1); }
  function wake() { var l = NAPS; NAPS = []; l.forEach(function (n) { clearTimeout(n.t); n.f(); }); }

  /* ---------- the questions and answers as the page knows them ---------- */
  var RAW = null, IDS = [], AT = {}, KNOWN = {};   // what the server sent; the questions' IDs by place and their places by ID; the highest count k for each
  var OFF = 0;                                     // the server's clock minus this device's
  function toQ(q) {
    if (q.type) return Object.assign({}, q);   // this page's own already (endedHere)
    var o = { id: q.id, num: q.num || '', t: q.at == null ? null : q.at, type: q.note ? 'note' : q.hidden || q.choices ? 'mc' : 'open', text: q.q || '' };
    if (q.hidden) { o.hidden = true; return o; }
    if (q.img) { o.img = q.img; o.imgCaption = q.imgCaption || ''; }
    if (q.choices) { o.choices = q.choices; o.multi = !!q.multi; o.nRight = q.nRight || 1; if (q.cols) o.cols = q.cols; }
    if (q.minSentences) o.least = q.minSentences;
    if (q.part || q.areas) VC_PARTS.take(q, o);   // video-parts.js: more than one place to answer
    return o;
  }
  // '1,3' <-> '0,2'
  function shift(a, by) { return String(a == null ? '' : a).split(',').filter(function (x) { return x !== ''; }).map(function (x) { return Number(x) + by; }).join(','); }
  function toPage(q, a) { return q.type === 'mc' ? shift(a, -1) : String(a == null ? '' : a); }
  function fromPage(q, a) { return q.type === 'mc' ? shift(a, 1) : String(a == null ? '' : a); }
  function place(q) { return Object.prototype.hasOwnProperty.call(AT, q) ? AT[q] : -1; }
  function nextK(q) { var k = Math.ceil(Math.max(now() + OFF, (KNOWN[q] || 0) + 1)); KNOWN[q] = k; return k; }
  function blank() { return { status: 'blank', message: '' }; }
  function minePlace(q) { var i = place(q); return i < 0 || S.questions[i].out ? -1 : i; }

  function open(st) {
    var before = RAW && RAW.email === st.email ? typedNow() : null, seen = {};
    if (RAW && !before) LINE = [];
    if (before) IDS.forEach(function (q, i) { if (noteSeen[i]) seen[q] = 1; });
    RAW = st; IDS = []; AT = {}; KEPT_AS = {};
    st.questions.forEach(function (q, i) { IDS.push(q.id); AT[q.id] = i; KNOWN[q.id] = Math.max(KNOWN[q.id] || 0, st.k && st.k[q.id] || 0); });
    if (st.now) OFF = st.now - now();
    remember();
    if (st.mode !== 'wait') gather(st, before || {});   // (while a class waits nothing opens: it stays where it is)
    // the page's own notes about saves on their way are about the state before this one
    Object.keys(draftTimer).forEach(function (i) { clearTimeout(draftTimer[i]); });
    window.pending = {}; window.saving = {}; window.saveWant = {}; window.savedChecked = {}; window.draftTimer = {}; window.revealing = {}; ASKING = {}; window.noteSeen = {}; window.progBusy = false; window.progSaved = st.watched || 0;
    IDS.forEach(function (q, i) { if (seen[q]) noteSeen[i] = true; });
    LINE.forEach(function (e) { e.cb = []; }); PROG = null; DONE = null; JOIN = null;
    if (MORE()) window.FINISH_GO = window.FINISH_AGAIN = 'Go on to ' + moreWords();
    document.documentElement.classList.toggle('vh-preview', !!st.preview);
    var qs = st.questions.map(toQ), p = { mode: st.mode, teacher: !!st.preview, message: st.message, title: st.title, intro: st.intro, name: st.preview ? 'the teacher' : st.name, email: st.email,
      via: st.preview || CP.oneLink ? '' : 'code', numberStyle: st.numberStyle, questions: qs, answers: [], checkedAnswers: [], unchecked: [], results: [], tries: [], turnedIn: st.turnedIn, showGrade: st.showGrade,
      grade: st.grade, maxPoints: st.maxPoints, blockPaste: st.blockPaste, watched: Math.max(st.watched || 0, st.mode === 'self' && !st.closed ? HAVE.w : 0), dur: st.dur || HAVE.dur || 0, now: st.now, shut: !!st.closed && !st.locked, closedNote: st.closedNote || '',
      locked: !!(st.closed || st.locked), classroom: st.preview ? '' : st.classroom || '', preventSkip: !(st.video.skip || st.closed), live: null,
      video: { kind: st.video.kind, id: st.video.vid, url: st.video.link, start: st.video.start || 0, end: st.video.end || 0, error: st.video.error || '' } };
    qs.forEach(function (q, i) {
      var a = toPage(q, st.answers[q.id]), d = st.drafts[q.id], mine = q.hidden ? null : local(q.id, st.k && st.k[q.id] || 0);
      p.checkedAnswers[i] = a; p.answers[i] = mine ? toPage(q, mine.a) : d != null ? toPage(q, d) : a;
      p.unchecked[i] = !mine && d != null; p.results[i] = st.results[q.id] || blank(); p.tries[i] = st.tries[q.id] || 0;
    });
    if (p.locked) p.answers = p.answers.map(function (a, i) { return LINE.some(function (e) { return e.q === IDS[i]; }) ? a : p.unchecked[i] ? a : p.checkedAnswers[i]; });
    if (st.live) p.live = liveOf(st.live);
    return p;
  }
  function liveOf(l) { return { id: l.id, period: l.period, q: l.q ? place(l.q) : -1, opened: l.all ? IDS.map(function (q, i) { return i; }) : (l.opened || []).map(place).filter(function (i) { return i >= 0; }), room: l.room || '', reach: l.reach || 0 }; }
  // The newest answer of this question that only this device has: { a, k, ... } or null
  function local(q, k) {
    var l = LINE.filter(function (e) { return e.q === q && e.k > k; }), e = l[l.length - 1] || null, t = HAVE.typed[q];
    return t && t.k > k && (!e || t.k > e.k) ? t : e;
  }
  // A question the page hasn't had: he put one in, or the live screen has one this page doesn't know. Its place is after the others
  function add(raw) {
    var i = IDS.length, q = toQ(raw);
    IDS.push(q.id); AT[q.id] = i;
    S.questions.push(q); S.results[i] = blank(); S.tries[i] = 0; S.answers[i] = ''; cur[i] = saved[i] = draftSaved[i] = '';
    if (q.t != null) armed[i] = !(P && P.time() > q.t);
    return i;
  }
  // The question came: what was typed for it on this device before goes back in its box
  function fill(i) {
    var q = Q(i), mine = local(IDS[i], RAW.k && RAW.k[IDS[i]] || 0);
    if (q.hidden || answerOf(i) || !mine || S.locked) return;
    cur[i] = toPage(q, mine.a);
  }
  // He took a question out while the page was open: it is no question any more, and nothing waits for it. Its place stays, so the others keep theirs
  function takeOut(i) {
    var q = Q(i), was = openQ === i, from = openFrom, slot = $('slot' + i);
    if (q.out) return;
    LINE = LINE.filter(function (e) { return e.q !== IDS[i]; });
    S.questions[i] = { id: q.id, num: q.num, type: 'note', text: '', t: null, out: true };
    noteSeen[i] = true; cur[i] = saved[i] = ''; S.results[i] = blank(); pending[i] = saving[i] = false; delete saveWant[i]; clearTimeout(draftTimer[i]);
    if (slot) slot.remove();
    if (cardEl[i]) { cardEl[i].remove(); delete cardEl[i]; }
    if (was) { closeQuestionOverlay(); if (from === 'video') { lastT = P.time(); P.play(); } else if (from === 'end') nextEndStep(); }
    if (was || !q.hidden) toast('Your teacher took question ' + q.num + ' out, so it doesn\'t count.', 5000);
  }
  // The questions as they are now
  var merging = null;
  function merge() {
    if (merging) return merging;
    var st = S;
    merging = CP.send('checkOpen', { id: id }).then(function (r) {
      merging = null;
      if (S !== st || !r || !r.watch || r.watch.email !== RAW.email) return;
      mergeIn(r.watch);
    }, function () { merging = null; });
    return merging;
  }
  function mergeIn(w) {
    var has = {};
    w.questions.forEach(function (n) {
      has[n.id] = 1;
      var i = place(n.id), q = i < 0 ? null : Q(i);
      if (!q || q.out) { if (!q) add(n); return; }
      q.num = n.num || ''; q.t = n.at == null ? null : n.at;
      if (!n.hidden && (q.hidden || openQ !== i && JSON.stringify(toQ(n)) !== JSON.stringify(q))) {
        S.questions[i] = toQ(n); fill(i);
        if (cardEl[i]) { var slot = $('slot' + i); cardEl[i].remove(); delete cardEl[i]; if (slot && openQ !== i) returnCard(i); }
      }
    });
    IDS.forEach(function (q, i) { if (!has[q]) takeOut(i); });
    keep(); updateProgress();
    if (S.mode === 'self') { syncList(true); drawMarkers(); } else if (S.mode === 'live') drawLiveChips();
  }

  /* ---------- the live lesson is over (Donny, 2026-12-30: "when I turn off live mode ... make it so they gain access right away") ----------
     The video opens at once, from what this page has: the questions the class got to, the answers and their colors. Nothing is asked first, so 36 pages can do
     it at the same moment. What only Google knows (how far the board got, a late color, a lesson that isn't over after all) comes a few seconds later, each
     page at its own moment, and is put in without starting the video again (settled). */
  var SPREAD = 0, OVER = null;   // OVER: what his screen said just before End, { l: the lesson, reach, dur } (teacherRoomSend)
  function endedHere(l) {
    var q = l.q, reach = 0, all = false, end, st;
    if (!RAW || RAW.preview || RAW.closed || RAW.locked || S.locked) return false;
    window.liveEndedFor = l.id;
    window.roomStop(); dropLiveSoon(); clearTimeout(livePollTimer);
    ALL_AT_ONCE = true;
    try { if (q >= 0 && typedQ(Q(q)) && answerOf(q) && answerOf(q) !== saved[q]) check(q, false); } finally { ALL_AT_ONCE = false; }
    (l.opened || []).forEach(function (i) { if (Q(i).out) return; if (Q(i).t == null) all = true; else reach = Math.max(reach, Q(i).t); });   // (as the server counts: scVdGive)
    if (OVER && OVER.l === l.id) reach = Math.max(reach, OVER.reach); else OVER = null;
    end = RAW.video.end || RAW.dur || OVER && OVER.dur || 0;
    if (end && (all || reach >= end - 2)) reach = end;   // a question for after the video was up, or the board got to the end
    st = Object.assign({}, RAW, { mode: 'self', live: null, now: now() + OFF, questions: S.questions, answers: {}, drafts: {}, results: {}, tries: {}, grade: S.grade, turnedIn: S.turnedIn, watched: Math.max(RAW.watched || 0, reach), dur: RAW.dur || OVER && OVER.dur || 0 });
    S.questions.forEach(function (x, i) {
      var k = IDS[i];
      if (x.type === 'note') return;
      if (saved[i]) st.answers[k] = fromPage(x, saved[i]);
      if (draftSaved[i] && draftSaved[i] !== saved[i]) st.drafts[k] = fromPage(x, draftSaved[i]);
      if (S.results[i] && S.results[i].status !== 'blank') st.results[k] = S.results[i];
      if (S.tries[i]) st.tries[k] = S.tries[i];
    });
    window.cameFromLive = true; SPREAD = 5000;
    window.gotState(open(st));
    SPREAD = 0;
    settle(S, window.endedIn(), 0);
    return true;
  }
  function settle(st, ms, n) {
    function more() { if (S === st) settle(st, Math.min(30000, 3000 * (n + 1)) + rnd(3000), n + 1); }
    nap(function () {
      if (S !== st || away) return;
      within(same().then(function () { return CP.send('checkOpen', { id: id }); }), 45000).then(function (r) {
        if (S !== st || away) return;
        if (r && r.watch) { if (r.watch.email !== RAW.email) someoneElse({}); else settled(r.watch); return; }
        if (r && r.error === 'signin') { signedOut(function () { settle(st, 0, 0); }); return; }
        if (!r || !r.items && !(r.error in NOS)) more();   // (a real no: the next save hears it too, and says it)
      }, more);
    }, ms);
  }
  function settled(w) {
    var was = openQ, end;
    if (w.mode !== 'self' || w.closed || w.locked) { window.gotState(open(w)); return; }   // the lesson is still on (or the next one is), or it closed with it
    RAW = w;
    if (w.now) OFF = w.now - now();
    if (w.dur) S.dur = w.dur;
    if (w.turnedIn) S.turnedIn = w.turnedIn;
    if (!LINE.length) S.grade = w.grade;
    S.watched = Math.max(S.watched || 0, w.watched || 0); window.progSaved = Math.max(progSaved, w.watched || 0);
    window.maxW = Math.max(maxW, w.watched || 0);
    end = VE || S.dur;
    if (!reachedEnd && end && maxW >= end - 1.5) {   // the class saw all of it: the questions are beside the video now, as after watching it alone
      if (openQ !== -1) closeQuestionOverlay();
      window.reachedEnd = true;
      if (document.querySelector('.skipnote')) document.querySelector('.skipnote').remove();
    }
    mergeIn(w);
    Object.keys(w.results).forEach(function (q) { if ((w.k[q] || 0) >= (KNOWN[q] || 0)) other(q, Object.assign({}, w.results[q], { a: w.answers[q] || '', k: w.k[q] || 0, n: w.tries[q] || 0 })); });   // (not one that was changed here since)
    recount(); updateProgress(); updateFinish(); drawTimeline(); drawChips(); draw();
    if (REV && REV.end) { REV.begun = true; if (was >= 0 && inRev(was)) revShow(was); }
    size();
  }

  /* ---------- kept on the device ---------- */
  var HAVE = { typed: {}, w: 0, dur: 0 };   // what an earlier page left here for this student (gather)
  var TOUCH = {};                           // question ID -> the count of the last change typed or picked
  function shelf(email) { return KEPT + id + ':' + quickHash(String(email).toLowerCase() + '|' + id) + ':'; }
  function quickHash(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = a * 33 ^ s.charCodeAt(i); b = b * 31 ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function typedNow() {   // typed or picked, and nowhere else yet
    var out = {};
    if (!S || !S.questions || S.locked || S.mode === 'wait') return out;
    S.questions.forEach(function (q, i) {
      var v = q.type === 'note' ? '' : answerOf(i), a = q.hidden ? '' : fromPage(q, v);
      if (q.hidden && HAVE.typed[IDS[i]]) out[IDS[i]] = HAVE.typed[IDS[i]];
      if (!a || v === saved[i] || typedQ(q) && v === draftSaved[i] || LINE.some(function (e) { return e.q === IDS[i] && e.a === a; })) return;
      out[IDS[i]] = { a: a, k: TOUCH[IDS[i]] || (HAVE.typed[IDS[i]] || {}).k || nextK(IDS[i]) };
    });
    return out;
  }
  function wNow() { return S && S.mode === 'self' && !S.locked ? Math.round(maxW * 10) / 10 : 0; }
  function keep() {
    if (!RAW || RAW.preview || away || !S || S.mode === 'wait') return;
    var typed = typedNow(), w = wNow(), more = w > progSaved + 1, k = shelf(RAW.email) + TAB;
    try {
      if (!LINE.length && !more && !Object.keys(typed).length) { localStorage.removeItem(k); return; }
      localStorage.setItem(k, JSON.stringify({ list: LINE.map(function (e) { return { q: e.q, a: e.a, k: e.k, d: e.d ? 1 : 0 }; }), typed: typed, w: more ? w : 0, dur: more ? Math.round(endT()) : 0 }));
    } catch (e) { /* a private window keeps nothing */ }
  }
  var keepTimer = 0;
  function keepSoon() { clearTimeout(keepTimer); keepTimer = setTimeout(keep, 400); }
  setInterval(function () { if (S && S.mode === 'self' && maxW > progSaved + 1) keep(); }, 4000);
  function gather(st, typed) {
    HAVE = { typed: typed, w: 0, dur: 0 }; TOUCH = {};
    if (st.preview) return;
    var mine = shelf(st.email);
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf(KEPT) === 0; }).forEach(function (k) {
        var at = parseInt(k.split(':').pop(), 36), o;
        if (!(now() - at < KEPT_DAYS * 86400000)) { localStorage.removeItem(k); return; }
        if (k.indexOf(mine) !== 0) return;
        o = JSON.parse(localStorage.getItem(k) || 'null') || {};
        (o.list || []).forEach(function (e) { if (e && e.q && !LINE.some(function (x) { return x.q === e.q && x.k === e.k; })) LINE.push({ q: String(e.q), a: String(e.a), k: Number(e.k) || 1, d: !!e.d, n: 0, cb: [] }); });
        Object.keys(o.typed || {}).forEach(function (q) { var t = o.typed[q]; if (t && (!HAVE.typed[q] || t.k > HAVE.typed[q].k)) HAVE.typed[q] = { a: String(t.a), k: Number(t.k) || 1 }; });
        if (o.w > HAVE.w) { HAVE.w = o.w; HAVE.dur = o.dur || 0; }
        localStorage.removeItem(k);   // from here on it is this page's (a tab that is still open puts its own back with its next change)
      });
    } catch (e) { /* a private window keeps nothing */ }
    LINE.sort(function (x, y) { return x.k - y.k; });
    LINE.forEach(function (e) { KNOWN[e.q] = Math.max(KNOWN[e.q] || 0, e.k); });
    Object.keys(HAVE.typed).forEach(function (q) { KNOWN[q] = Math.max(KNOWN[q] || 0, HAVE.typed[q].k); TOUCH[q] = HAVE.typed[q].k; });
  }

  /* ---------- saving ---------- */
  var LINE = [];                    // the changes the server hasn't confirmed, oldest first: { q, a (as the server counts), k, d (a draft), n (rounds it was in that failed), cb }
  var PROG = null, DONE = null;     // the page waits to hear that how far the video got, or "I'm finished", is saved: { ok, fail }
  var busy = false, fails = 0, since = 0, HALT = '', nextTry = null, KEEP = null, JOIN = null, LOST = [], told = false;
  var NEXT = [5000, 15000, 30000, 60000], TELL_AFTER = 60000;
  function push(q, a, d, cb) {
    var mine = LINE.filter(function (e) { return e.q === q && e.d === d; }), e = mine[mine.length - 1];
    if (!e || e.a !== a) {
      LINE = LINE.filter(function (x) { if (x.q !== q || !x.d) return true; x.cb.forEach(function (c) { c.fail(offline()); }); return false; });   // a newer draft, or a check, takes its place. Every check stays: each one is a try
      e = { q: q, a: a, k: nextK(q), d: d, n: 0, cb: [] };
      LINE.push(e);
    }
    if (cb) e.cb.push(cb);
    keep();
    return e;
  }
  function unsent() { var o = {}; LINE.forEach(function (e) { o[e.q] = 1; }); return Object.keys(o).length; }
  function again() { flush(true); }
  function flush(due) {   // due: the time to try again has come. While the class has to wait only that asks (once a minute)
    due = due === true;
    if (busy || !S || !RAW || away || window.cpCardOpen || S.mode === 'wait' || HALT === 'wait' && !due) return;
    if (!LINE.length && !PROG && !DONE && !(HALT && due)) { if (!HALT) calm(); return; }
    noNap(nextTry); nextTry = null;
    busy = true;
    // The server answers, but not to this: is it one of the answers? From the third round on they go one question at a time, the ones that failed most last
    var list = LINE, one = null, st = S, t0 = now();
    if (fails > 1 && LINE.length) { one = LINE.slice().sort(function (x, y) { return x.n - y.n || x.k - y.k; })[0].q; list = LINE.filter(function (e) { return e.q === one; }); }
    var prog = PROG, done = !one || list.length === LINE.length ? DONE : null, w = wNow();
    post('checkWatchSave', body(list, !!done)).then(function (r) {
      busy = false;
      if (S !== st) { flush(); return; }   // the page was opened again meanwhile (a live lesson began or ended): sent once more, which changes nothing
      got(r, list, prog, done, t0, w);
    }, function (err) {
      busy = false;
      if (S !== st) { flush(); return; }
      missed(err, list, done);
    });
  }
  function body(list, done) {
    var b = { list: list.map(function (e) { return e.d ? { q: e.q, a: e.a, k: e.k, d: 1 } : { q: e.q, a: e.a, k: e.k }; }) };
    if (S.mode === 'self' && !S.shut) { b.w = wNow() || Math.round(maxW * 10) / 10; if (endT()) { b.dur = Math.round(endT()); b.of = RAW.video.v; } }   // of: which video is that long (he can put in another one)
    if (EMBED) { b.w = b.dur = 80000; }
    if (done) b.done = true;
    if (S.teacher) b.kept = KEEP;
    return b;
  }
  var COUNTS = false;
  function counted() {
    var c = RAW && RAW.credit, e = 0, n = 0;
    if (!c || !c.fullAt || !c.roundTo) return null;
    S.questions.forEach(function (q, i) { if (q.type === 'note') return; n++; e += c[(S.results[i] || {}).status || 'blank'] || 0; });
    return n ? Math.round(Math.round(Math.min(1, e / n / c.fullAt) * S.maxPoints / c.roundTo) * c.roundTo * 1000) / 1000 : 0;
  }
  function recount() { if (!LINE.some(function (e) { return !e.d; })) COUNTS = counted() === S.grade; }
  function calm() { fails = 0; since = 0; told = false; HALT = ''; draw(); }
  function no(r, k, q) { return (r[k] || []).indexOf(q) !== -1; }
  function got(r, sent, prog, done, t0, w) {
    ASKED = now();   // (a save tells the class website that this student is here, as asking does)
    var ok = [], stay = [], out = { closed: [], locked: [], dropped: [] }, was = told;
    HALT = '';   // it answers again
    if (r.now) OFF = Math.round(r.now - (t0 + now()) / 2);
    if (r.kept) KEEP = r.kept;
    S.grade = r.grade;
    if (r.turnedIn) S.turnedIn = r.turnedIn;
    if (S.mode === 'self') window.progSaved = Math.max(progSaved, Math.min(r.watched || 0, w || r.watched || 0));
    if (r.dur) S.dur = r.dur;
    sent.forEach(function (e) {
      var at = ['closed', 'locked', 'dropped'].filter(function (k) { return no(r, k, e.q); })[0];
      if (at) { if (out[at].indexOf(e.q) === -1) out[at].push(e.q); }
      else if (r.k && r.k[e.q] >= e.k) ok.push(e);
      else { stay.push(e); e.n++; return; }
      LINE = LINE.filter(function (x) { return x !== e; });
    });
    Object.keys(r.results || {}).forEach(function (q) { take(q, r, ok.filter(function (e) { return e.q === q; }), was); });
    ok.forEach(function (e) { e.cb.splice(0).forEach(function (c) { c.ok(e); }); });
    // How the other checked answers stand now: he changed the key or gave points while this page was open. Not where something is on its way.
    // One that isn't the answer this page has was changed on another page: it comes along, so a color is never on an answer it isn't about
    Object.keys(r.others || {}).forEach(function (q) { other(q, r.others[q]); });
    recount();
    if (prog) { PROG = null; prog.ok({ saved: true }); }
    if (r.mode === 'live' && S.mode === 'self') JOIN = 'live'; else if (r.mode === 'self') { if (JOIN === 'live') JOIN = null; if (S.mode === 'live') liveCheckSoon(); }
    if (out.dropped.length) { merge(); if (!stay.length) toast('Your teacher changed this Video Check.', 4000); }
    var lost = out.closed.concat(out.locked);
    if (r.shut || out.locked.length) shutNow(r, lost, out.locked.length > 0);
    if (done && r.turnedIn && MORE()) { DONE = null; keep(); onToSecond(); return; }
    if (done) { DONE = null; if (r.turnedIn) done.ok({ turnedIn: r.turnedIn, locked: !!r.lock || S.locked }); else done.fail(new Error(r.message || 'This Video Check is closed.')); }
    keep();
    if (stay.length) {   // the video isn't there yet as the server sees it, or the class's lesson hasn't opened it: sent again with the next one
      stay.forEach(function (e) { e.cb.splice(0).forEach(function (c) { c.fail(offline()); }); waits(e.q); });
      since = since || now(); draw();
      nextTry = nap(flush, 20000);
      return;
    }
    if (fails > 1 && LINE.length) { since = since || now(); draw(); flush(); return; }   // one at a time until all are through
    fails = 0;
    if (!LINE.length) calm(); else draw();
    if (LINE.length || PROG || DONE) flush();
  }
  function other(q, x) {
    var i = place(q), res = { status: x.status, message: x.message };
    if (x.marks) res.marks = x.marks;
    if (i < 0 || Q(i).out || Q(i).hidden || !saved[i] || pending[i] || LINE.some(function (e) { return e.q === q; })) return;
    if (x.a !== (q in KEPT_AS ? KEPT_AS[q] : fromPage(Q(i), saved[i]))) take(q, { answers: one_(q, x.a), results: one_(q, res), k: one_(q, x.k), tries: one_(q, x.n) }, []);
    else if (JSON.stringify(res) !== JSON.stringify(S.results[i])) setResult(i, res);
  }
  var KEPT_AS = {};   // question ID -> this page's saved answer, letter for letter as the server keeps it
  var THEIRS = {};    // question ID -> 1: the saved answer is another page's, so its message isn't about other words that are typed here
  function one_(q, v) { var o = {}; o[q] = v; return o; }
  // The server's word on one question. mine: what this page sent about it that is saved now
  function take(q, r, mine, tell) {
    var i = place(q);
    if (i < 0 || Q(i).out) return;
    var it = Q(i), a = toPage(it, (r.answers || {})[q]), d = (r.drafts || {})[q], res = r.results[q], last = mine[mine.length - 1], box = $('a' + i), wait = LINE.filter(function (e) { return e.q === q; });
    KNOWN[q] = Math.max(KNOWN[q] || 0, r.k && r.k[q] || 0);
    var tried = (r.tries || {})[q] || 0, onWay = wait.some(function (e) { return !e.d; });
    S.tries[i] = onWay ? Math.max(S.tries[i] || 0, tried) : tried;
    if (onWay) return;   // a newer check is on its way: its own answer says how it stands
    var had = saved[i], hers = last ? toPage(it, last.a) : null, newer = last && r.k[q] > last.k, now_ = d != null ? toPage(it, d) : a;
    if (last && !newer) { if (last.d) now_ = hers; else a = now_ = hers; }
    var s = (r.answers || {})[q] || '', old = q in KEPT_AS ? KEPT_AS[q] : had ? fromPage(it, had) : '', theirs = s !== old && !mine.some(function (e) { return !e.d && e.a === s; });
    if (s !== old) THEIRS[q] = theirs ? 1 : 0;
    KEPT_AS[q] = s; saved[i] = a; savedChecked[i] = a; if (saveWant[i] != null) saveWant[i] = a;
    if (!wait.length) { draftSaved[i] = now_; S.unchecked[i] = now_ !== a; }
    // changed on another device since: that one is newer, so it is what the page shows (unless something else is typed here)
    if ((last ? newer && now_ !== hers : had && now_ !== had) && !wait.length && answerOf(i) === (last ? hers : had)) { cur[i] = now_; if (box && it.type === 'open') box.value = now_; else VC_PARTS.redraw(box); toast(qLabel(it.num) + ' was changed on another page. That answer is newer, so it is here now.', 5000); }
    else if (!last && !it.hidden && !answerOf(i) && now_) cur[i] = now_;
    setResult(i, res);
    if (theirs && had && answerOf(i) && answerOf(i) !== a) { setMeta(i, 'Not checked yet. Press Check.', '#b45f06'); toast(qLabel(it.num) + ' was changed on another page. What you have here isn\'t checked yet.', 5000); return; }
    if (!last || last.cb.length) return;   // (the page says the rest itself)
    if (last.d) { if (answerOf(i) !== saved[i]) setMeta(i, 'Draft saved ' + stamp() + '. Press Check for feedback.', '#b45f06'); return; }
    if (answerOf(i) === a) setMeta(i, 'Saved ' + stamp(), '#666');
    if (tell && a !== had) toast('Question ' + it.num + ' is checked: ' + ({ correct: 'right!', partial: 'partly right.', incorrect: 'not right yet. Try again.' }[res.status] || 'saved.'), 4000);
  }
  function waits(q) { var i = place(q); if (i >= 0 && !Q(i).out) { setMeta(i, why(), '#b45f06'); if (openQ === i) updateOverlayButtons(); } }   // (Continue: they may go on)
  function why() {
    if (JOIN === 'live') return 'Your class is watching together right now. This answer is kept here and saves after the lesson.';
    return (noNet() ? 'No internet right now.' : 'The class website is slow right now.') + ' Your answer is kept here and gets checked by itself. You can go on.';
  }
  function missed(err, sent, done) {
    var c = err.code;
    if (c === 'signin') { done = done || DONE; sent.forEach(function (e) { e.cb.splice(0).forEach(function (x) { x.fail(err); }); }); if (done) { DONE = null; done.fail(err); } signedOut(); return; }
    sent.forEach(function (e) { e.n++; });
    fails++; since = since || now(); told = true;
    if (c === 'missing' || c === 'Not found.' || c === 'notwatch' || c === 'wait') { HALT = c; if (c === 'wait' && window.P && P.state() === 'playing') P.pause(); if (fails > 1) fails = 1; }
    var list = LINE.slice();
    list.forEach(function (e) { var l = e.cb.splice(0); l.forEach(function (x) { x.fail(err); }); if (!e.d) waits(e.q); });
    if (DONE) { done = DONE; DONE = null; done.fail(err); }
    keep(); draw();
    nextTry = nap(again, HALT || c === 'limit' ? 60000 : fails > 2 && LINE.some(function (e) { return !e.n; }) ? 1000 : NEXT[Math.min(fails - 1, NEXT.length - 1)]);
  }
  // It closed (or it was turned in for good on another page) while this page was open
  function shutNow(r, lost, locked) {
    if (!S.locked) {
      S.locked = true; S.shut = !locked; S.preventSkip = false; S.closedNote = r.message || 'This Video Check is closed.';
      document.querySelectorAll('textarea, .choice, .row button:not(.vq-again)').forEach(function (x) { x.disabled = true; });
      closedBar(); updateFinish(); if (S.mode === 'self') { drawChips(); updateOverlayButtons(); }
    }
    if (!locked) { S.shut = true; S.closedNote = S.closedNote || r.message || 'This Video Check is closed.'; }   // (answers locked before it closed: it is closed now all the same)
    if (openQ >= 0 && Q(openQ).hidden) { var f = openFrom; closeQuestionOverlay(); if (f === 'video') P.play(); }   // a question that won't come any more
    LOST = LOST.concat(lost.map(function (q) { return place(q); }).filter(function (i) { return i >= 0; }));
    LOST = LOST.filter(function (i, k) { return LOST.indexOf(i) === k; });
    LOST.forEach(function (i) { cur[i] = saved[i] || ''; var b = $('a' + i); if (b && Q(i).type === 'open') b.value = cur[i]; else VC_PARTS.redraw(b); paintCard(i); setMeta(i, 'Closed before this answer saved, so it doesn\'t count.', '#cc0000'); });
    draw(); updateProgress();
  }
  function lineText() {
    var n = unsent(), last = n === 1 ? 'One answer isn\'t saved yet.' : n + ' answers aren\'t saved yet.', it = n === 1 ? 'It stays on this device and saves' : 'They stay on this device and save';
    if (!S || S.mode === 'wait' || away) return '';
    if (HALT === 'wait') return 'Your teacher wants the class to watch this together first.' + (n ? ' ' + last + ' ' + it + ' when it opens again.' : '');
    if (HALT === 'notwatch') return 'Your teacher changed this assignment.' + (n ? ' ' + last + ' Tell your teacher.' : '');
    if (HALT) return 'This Video Check is not on your list right now.' + (n ? ' ' + last + ' ' + it + ' when it is back.' : '') + ' Tell your teacher.';
    if (JOIN === 'live') return 'Your class is watching this together right now.';
    if (LOST.length) return 'This closed before ' + (LOST.length === 1 ? 'question ' + Q(LOST[0]).num : LOST.length + ' answers') + ' saved, so ' + (LOST.length === 1 ? 'it doesn\'t' : 'they don\'t') + ' count.';
    if (n && LINE.some(function (e) { return e.n > 5; }) && LINE.length < 3 && !noNet()) return last + ' Tell your teacher. You can keep going.';
    if (!n || !since || now() - since < TELL_AFTER) return '';
    return noNet() ? 'No internet right now. ' + last + ' ' + it + ' when it comes back.' : last + ' Keep this page open: it keeps trying.';
  }
  var LINE_BTN = { live: 'Join', wait: 'Go to the waiting page', notwatch: 'Open it again' };
  function draw() {
    var text = lineText(), box = $('vhLine'), b = LINE_BTN[HALT] && HALT !== 'missing' ? LINE_BTN[HALT] : JOIN === 'live' ? LINE_BTN.live : '';
    if (!box) { if (!text) return; box = mk('div', 'vh-line'); box.id = 'vhLine'; box.setAttribute('role', 'status'); box.appendChild(mk('span')); var x = mk('button'); x.type = 'button'; x.onclick = lineGo; box.appendChild(x); $('app').parentNode.insertBefore(box, $('app')); }
    if (box.firstChild.textContent !== text) box.firstChild.textContent = text;
    box.lastChild.textContent = b; box.lastChild.hidden = !b;
    if (JOIN === 'live') document.querySelectorAll('#app .banner.blue').forEach(function (x) { if (/^The live lesson is over/.test(x.textContent)) x.remove(); });   // (a new one is on: both at once would puzzle them)
    if (box.hidden !== !text) box.hidden = !text;
    if (draw.tall !== box.offsetHeight) { draw.tall = box.offsetHeight; size(); }
  }
  function lineGo() { keep(); if (HALT === 'notwatch') { goTest(); return; } HALT = ''; JOIN = null; leaveFull(); draw(); window.stopTimers(); window.studentBoot(); }
  setInterval(function () { if (S && since) draw(); }, 5000);

  var BY_ROOM = false, ALL_AT_ONCE = false, HELD = 0, ASKED = 0, ROOM_AT = 0, FRESH = false;   // the class does this at the same moment (he pressed Continue): spread out, Google takes about 30 at a time
  // FAST CHECKS (Donny, 2026-12-29; SelfCheckFast.gs): the class website's own server says the color in a moment, graded with the same code. The answer goes to
  // Google as always, and what Google says is what stays.
  var fastBad = 0, fastOff = 0;
  function fastCheck(q, v, n, then) {
    var F = RAW && RAW.fast;
    if (!F || now() < fastOff || (F.no || []).indexOf(q) !== -1 || !window.fetch) return;
    var over = false, slow = setTimeout(function () { bad(); }, 4000);
    function bad() { if (over) return; over = true; clearTimeout(slow); if (++fastBad >= 2) { fastBad = 0; fastOff = now() + 60000; } }
    fetch(F.u, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ t: F.t, q: q, a: v, n: n }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (over) return;
      if (!r || !r.result) { if (r && /^(ticket|gone|old)$/.test(r.error)) F.u && (RAW.fast = null); bad(); return; }
      over = true; clearTimeout(slow); fastBad = 0;
      if (r.result.status !== 'blank') then(r.result);
    }).catch(bad);
  }
  /* ---------- the student's requests, as the page asks them ---------- */
  function waitCard(text) {   // the "Loading question 3" card over the video, while the question can't come
    var sum = document.querySelector('#overlay .sum, .slot[data-now] .vq-wait'), p = $('vhWhy');
    if (!sum || $('obtns')) return;
    if (!p) { p = mk('p'); p.id = 'vhWhy'; p.setAttribute('role', 'status'); }
    if (p.parentNode !== sum) sum.appendChild(p);
    if (p.textContent !== text) p.textContent = text;
  }
  // It still isn't there after five times: nobody may be stuck behind a question that doesn't come
  function wayOn(i) {
    var sum = document.querySelector('#overlay .sum'), b;
    if (!sum || $('obtns') || $('vhOn')) return;
    b = mk('button', 'blue', 'Go on without it'); b.id = 'vhOn'; b.type = 'button'; sum.appendChild(b);
    b.onclick = function () { var f = openFrom; closeQuestionOverlay(); if (f === 'end') { nextEndStep(); return; } if (f === 'video') { lastT = P.time(); P.play(); } };
  }
  var ASKING = {};   // place -> this question is being asked for
  var ASK = {
    getStudentState: function (a, ok, no_) {
      function fail(e) { e.boot = true; no_(e); }
      if (!CP) return fail(new Error('Class Pass did not load. Reload the page to try again.'));
      CP.ready(function (s) {
        if (!s.signedIn) return ok({ needSignIn: true, title: 'Video Check' });
        var had = handed();
        if (had) return ok(open(had));
        within(CP.send('checkOpen', { id: id }), 45000).then(function (r) {
          if (r && r.watch) return RAW && RAW.email !== r.watch.email && S && S.mode !== 'wait' ? someoneElse({}) : ok(open(r.watch));
          if (r && r.error === 'signin') return ok({ needSignIn: true, title: 'Video Check', again: true });
          if (r && r.items) return goTest();   // not a Video Check (any more)
          fail(fault(r));
        }).catch(function (e) { fail(e && e.code ? e : offline()); });
      });
    },
    // Check: the answer goes out with everything else that waits, and comes back graded and saved. The page's own second step, checkAnswer, is then done
    gradeAnswer: function (a, ok, fail) {
      var i = a[0], q = IDS[i], v = fromPage(Q(i), a[1]);
      if (!LINE.some(function (e) { return e.q === q; }) && a[1] === saved[i] && S.results[i].status !== 'blank') { ok({ result: S.results[i] }); return; }   // the same answer checked again
      // Whoever answers first: the class website's fast check (below), or the save itself
      var said = false, st = S;
      push(q, v, false, { ok: function () { if (said) return; said = true; ok({ result: S.results[i] }); }, fail: function (err) { if (said) return; said = true; fail(err); if (err.code === 'signin') setMeta(i, 'Your answer is kept here. Sign in again to save it.', '#b45f06'); else waits(q); } });
      fastCheck(q, v, S.tries[i] || 0, function (res) { if (said || S !== st) return; said = true; ok({ result: res }); });
      if (ALL_AT_ONCE) setTimeout(flush, rnd(5000)); else flush();
    },
    // "Saved" is said when it is: after a fast check the answer can still be on its way
    checkAnswer: function (a, ok, fail) {
      var i = a[0], q = IDS[i], mine = LINE.filter(function (e) { return e.q === q && !e.d; }), e = mine[mine.length - 1];
      function done() { ok({ result: S.results[i], tries: S.tries[i], grade: S.grade }); }
      if (!e) return done();
      e.cb.push({ ok: done, fail: function (err) { fail(err); if (err.code !== 'signin') waits(q); } });
    },
    saveDraft: function (a, ok, fail) {
      push(IDS[a[0]], fromPage(Q(a[0]), a[1]), true, { ok: function () { ok({ saved: true }); }, fail: fail });
      flush();
    },
    saveProgress: function (a, ok, fail) {
      if (S.shut) return;   // closed: nothing more is saved, and the page needn't ask again
      PROG = { ok: ok, fail: fail };
      if (!since) flush();   // else it goes along with the next try
    },
    turnIn: function (a, ok, fail) {
      DONE = { ok: function (r) { ok(r); screenAfter(); }, fail: function (err) { fail(err.again ? Object.assign(new Error((noNet() ? 'No internet right now.' : 'The class website is slow right now.') + ' This isn\'t turned in yet. Your answers are saved. Press I\'m finished again in a minute.'), { again: true }) : err); } };
      flush();
    },
    // The next question. It is asked for until it is here: without it the video can't go on
    revealQuestion: function (a, ok) {
      var i = a[0], q = IDS[i], st = S, n = 0;
      if (ASKING[i]) return;
      ASKING[i] = true;
      (function ask() {
        if (S !== st) return;
        if (!Q(i).hidden) { ASKING[i] = revealing[i] = false; return shown(i); }   // it came another way
        post('checkWatchShow', S.mode === 'live' ? { q: q } : { q: q, pos: Math.max(a[1], maxW), dur: a[2] || S.dur || 0 }).then(function (r) {
          if (S !== st) return;
          ASKING[i] = false;
          if (HALT) { calm(); if (LINE.length) flush(); }
          var was = Q(i), q2 = toQ(r.question);
          if (was.hidden) { S.questions[i] = q2; fill(i); }
          if (was.num !== q2.num || was.t !== q2.t) merge();   // he changed something: the other questions as they are now, too
          ok(Q(i));
          shown(i);
        }).catch(function (e) {
          if (S !== st) return;
          if (!e.code) throw e;   // the page itself has a fault: the console gets it
          if (e.code === 'signin') { signedOut(ask); return; }
          if (e.code === 'changed') { merge().then(function () { if (S === st && !Q(i).out) nap(ask, 5000); }); return; }
          if (e.code === 'closed' && S.mode === 'self') { ASKING[i] = revealing[i] = false; shutNow({ message: e.message }, [], false); return; }   // it closed while they watched: this one won't come any more
          if (e.code === 'wait' || e.code === 'missing' || e.code === 'Not found.' || e.code === 'notwatch') { HALT = e.code; draw(); }
          n++;
          if (e.code === 'notyet' && n > 4 && S.mode === 'self' && openQ === i) wayOn(i);
          waitCard(e.why === 'net' && noNet() ? 'No internet right now. The question comes up here as soon as it is back. Your answers are safe.' : e.code === 'notyet' ? 'It isn\'t ready yet. Hang on.' : HALT ? lineText() : 'This is taking longer than usual. Hang on.');
          nap(ask, HALT || e.code === 'limit' ? 60000 : Math.min(e.code === 'notyet' ? 30000 : 6000, 1500 * n + rnd(700)));
        });
      })();
    },
    livePoll: function (a, ok, fail) {
      var t = S && S.mode === 'wait' ? 5000 + rnd(3000) : 0, st = S;   // (a waiting class asks every 10 to 15 seconds)
      setTimeout(function () {
        if (S !== st) return;
        var sent = now();
        post('checkWatchPoll', {}).then(function (r) {
          if (S !== st) return;
          if (HALT === 'missing') calm();
          if (!r.on) {
            if (S.mode === 'live') window.liveEndedFor = '';   // Google says so: it counts, also when this page heard "over" before and came back
            return ok({ on: false, open: r.open || r.closed, now: r.now });
          }
          if (S.mode !== 'live') { setTimeout(function () { if (S === st) ok({ on: true }); }, rnd(7000)); return; }   // it began: not the whole class in the same seconds
          var m = { on: true, id: r.id, room: r.room, now: r.now, next: r.next, opened: allOf((r.opened || []).map(place).filter(function (i) { return i >= 0; }), r.all), q: -1, question: null, soon: null };
          if (r.q) { m.q = here(r.q, r.question); m.question = m.q < 0 ? null : Q(m.q).hidden && r.question ? toQ(r.question) : Q(m.q); }
          if (r.soon && r.soon.question) { var i = here(r.soon.q, r.soon.question); if (i >= 0) m.soon = { q: i, at: r.soon.at, question: Q(i).hidden ? toQ(r.soon.question) : Q(i) }; }
          // The room went away a moment after it told this page something: Google hears that a second or two later. What the page knows stays, and it asks again soon
          FRESH = !roomOk() && sent - ROOM_AT < 3500;
          // The room says it is there but never told this page about the question Google has open (its connection is half dead somewhere): Google is right
          if (roomOk() && m.question && S.live.q !== m.q && S.live.opened.indexOf(m.q) === -1 && ROOM_AT < sent - 4000) liveGo(m.q, m.question);
          // The page has a question, or waits for one, that Google doesn't have: the room knows, so the page connects again and hears it (Google can be the slow one)
          if (roomOk() && !m.question && !r.next && (S.live.q >= 0 || liveSoon) && ROOM_AT < sent - 1500) { dropRoom(RM); FRESH = true; }
          if (FRESH) { m.q = S.live.q; m.question = m.q < 0 ? null : Q(m.q); m.soon = liveSoon && m.q < 0 ? sameSoon(liveSoon) : null; }
          follow(function () { ok(m); });
        }, function (e) { if (S !== st) return; if (e.code === 'signin') { signedOut(function () { fail(offline()); }); return; } if (e.code === 'missing') { HALT = e.code; draw(); } fail(e); }).catch(function (e) { setTimeout(function () { throw e; }); });
      }, t);
    }
  };
  // What this page is waiting for, as Google would say it. This answer can set the page's clock right (liveClock), so the moment is worked out after that:
  // with the old clock the question would open at once on a device whose clock is wrong
  function sameSoon(s) { var at = s.at; return { q: s.q, question: s.question, get at() { return at + liveClock.off - 80; } }; }
  // The place of a question the live lesson names. One this page doesn't have yet goes at the end
  function here(q, raw) {
    var i = place(q);
    if (i < 0 && raw) i = add(raw.type ? { id: q, num: raw.num, at: raw.t, note: raw.type === 'note', hidden: true } : raw);
    return i;
  }
  function shown(i) {
    setTimeout(function () { if (S && S.mode === 'self' && openQ === i && $('overlay') && !$('obtns') && !Q(i).hidden) openQuestion(i, openFrom); }, 0);   // (the page was already waiting for it on the way in)
  }
  // What /pass/test/ asked for a moment ago (self-check.js, playVideo): used once, and only with the same sign-in
  function handed() {
    var h = null;
    try { h = JSON.parse(sessionStorage.getItem(HANDED) || 'null'); sessionStorage.removeItem(HANDED); } catch (e) { h = null; }
    return h && h.a === id && h.m === CP.mark() && now() - h.at >= 0 && now() - h.at < 60000 && h.s && h.s.questions ? h.s : null;
  }

  /* ---------- the teacher's live lesson screen ---------- */
  var TIDS = [];
  function tQ(q) { var o = toQ(q); if (q.correct) o.correct = q.correct.map(function (n) { return n - 1; }); return o; }
  function tAt(q) { return TIDS.indexOf(q); }
  // As Google has it, without a question he went on from here that Google hasn't heard of yet (LEFT_)
  function tLive(r) { var l = r && r.live, left = !!l && !!l.q && LEFT_.l === l.id && LEFT_.q.indexOf(l.q) !== -1; return l ? { id: l.id, n: l.n || 0, by: l.by || '', period: l.period, left: left, q: l.q && !left ? tAt(l.q) : -1, opened: (l.opened || []).map(tAt).filter(function (i) { return i >= 0; }), reach: l.reach || 0, room: l.room || '' } : null; }
  function tId(i) { return i >= 0 && TIDS[i] || ''; }
  var TELL = {
    getTeacherState: function (a) { return tPost('checkLiveState', {}, function (r) {
      TIDS = r.questions.map(function (q) { return q.id; });
      return { title: r.title, video: { kind: r.video.kind, id: r.video.vid, url: r.video.link, v: r.video.v, start: r.video.start || 0, end: r.video.end || 0, error: r.video.error || '' }, questions: r.questions.map(tQ), open: r.open, problems: r.problems || [],
        studentQuestions: r.studentQuestions.map(function (q) { return Object.assign(toQ(q), { ids: TIDS }); }),   // what the room passes on. ids: this screen's order, so a page with another one finds the right question
        numberStyle: r.numberStyle, waitForLive: r.waitForLive, periods: r.periods, studentLink: r.studentLink, room: r.room, live: tLive(r) };
    }); },
    moreClasses: function () { return Promise.resolve({ classes: [] }); },   // (every class it is assigned to is on the list already)
    liveStart: function (a) { return pressed('starts', function () { return tPost('checkLiveStart', { period: a[0] }, function (r) {
      var l = tLive(r); l.host = r.host;
      if (r.was) setTimeout(function () { toast('The lesson for ' + periodSay(r.was) + ' was never ended, so it is over now' + (T.waitForLive ? ' and its video still waits. To open it, press Open without live.' : '.') + (r.credited ? ' The students who were there keep the part they watched.' : ''), 9000); }, 300);
      return l;
    }); }); },
    // Only the newest word about the coming stop goes out. One that waited while he paused (and played again) would open the question the moment it got there
    liveNext: function (a) {
      var l = T.live.id, next = TL.next, at = now() + (a[1] || 0);
      return until(l, function () { var data = { q: tId(a[0]), live: l }; return tPost('checkLiveNext', data, tLive, function () { data.inMs = Math.max(0, at - now()); return !onIt(l) || TL.next !== next || next.q !== a[0]; }); });
    },
    // What failed is sent again until Google has it (until), as long as it is still true. If he went on meanwhile the Open isn't: his Close names the question
    liveOpen: function (a) { var l = T.live.id; return until(l, function () { return tPost('checkLiveOpen', { q: tId(a[0]), reach: a[1] || 0, live: l, all: qt(a[0]) == null ? 1 : undefined }, tLive, function () { return !onIt(l) || TL.open !== a[0]; }); }); },
    // A Close names what he left, so one that comes late never closes the question that is up by then
    liveClose: function (a) {
      var l = T.live.id, q = GOING.map(tId); GOING = [];
      left_(l, (LEFT_.l === l ? LEFT_.q : []).filter(function (x) { return q.indexOf(x) === -1; }).concat(q));
      return until(l, function () {
        var data = { reach: a[0] || 0, live: l };
        return tPost('checkLiveClose', data, function (r) { if (LEFT_.l === l) left_(l, LEFT_.q.filter(function (x) { return data.q.indexOf(x) === -1; })); return onIt(l) ? tLive(r) : null; }, function () {
          data.q = onIt(l) ? LEFT_.q : []; data.now = tId(TL.open >= 0 ? TL.open : TL.next.q);
          return !data.q.length;
        });
      });
    },
    liveEnd: function (a) { var l = T.live && T.live.id; return !l ? new Promise(function () {}) : pressed('ends', function () { return tPost('checkLiveEnd', { watch: a[0] !== false, reach: a[1] || 0, dur: a[2] || 0, of: T.video.v, live: l }, function (r) { return r.periods; }); }); },
    liveStatus: function (a) { return tPost('checkLiveStatus', { answers: !!a[0], plays: P && P.ready && P.state() === 'playing' ? 1 : undefined }, function (r) { return r.on ? Object.assign({}, r, { live: tLive(r) }) : { on: false }; }); },
    setPeriodOpen: function (a) { return tPost('checkLiveClass', { period: a[0], open: !!a[1] }, function (r) { return r.periods; }); }
  };
  // Start and End: asked again for a minute or so, then he reads that it didn't work and can press it again. Pressed again meanwhile, it is the same one: a second
  // try left running behind it would end (or start over) the lesson that is on by then
  function pressed(what, send) {
    var till = now() + 75000, n = 0, say = function () { toast('No answer from Google yet. The lesson ' + what + ' as soon as there is one.', 9000); };
    if (ENDING) { say(); return new Promise(function () {}); }
    ENDING = true;
    return (function go() {
      return send().catch(function (e) {
        if (!e.again || now() > till) throw e;
        say(); return new Promise(function (ok) { setTimeout(ok, Math.min(8000, 1500 * ++n) + rnd(500)); }).then(go);
      });
    })().then(function (r) { ENDING = false; if (n) $('toast').hidden = true; return r; }, function (e) {
      ENDING = false; $('toast').hidden = true;
      if (!e.again) throw e;
      throw new Error(what === 'ends' ? 'The lesson isn\'t over yet, because Google didn\'t answer. Nothing is lost. Press End live lesson again in a minute.' : said(e));
    });
  }
  function onIt(l) { return !!T && !!T.live && T.live.id === l; }
  function until(l, send) {
    var n = 0;
    return (function go() { return send().catch(function (e) { if (!onIt(l)) return new Promise(function () {}); if (!e.again) throw e; return new Promise(function (ok) { setTimeout(ok, Math.min(8000, 1000 * ++n) + rnd(500)); }).then(go); }); })();
  }
  // What he does goes out one at a time and in order: a quick Continue must not get there before the Open of the same question
  // LEFT_: the ones he left in lesson l that Google hasn't confirmed. Kept for this window: loaded again, the page still knows them
  var GOING = [], LEFT_ = { l: '', q: [] }, LEAVES = 'ps8-live-left';   // GOING: what he left since the last Close: the question he goes on from, and one he jumped away from
  try { LEFT_ = JSON.parse(sessionStorage.getItem(LEAVES) || 'null') || LEFT_; } catch (e) { /* none */ }
  function left_(l, q) { LEFT_ = { l: l, q: q }; try { sessionStorage.setItem(LEAVES, JSON.stringify(LEFT_)); } catch (e) { /* only this page knows */ } }
  // Two screens can have the same lesson. ME: this one, until it is loaded again (WAS: all it was before that). Google says which screen moved the lesson last (live.by) and
  // counts the moves (live.n). DRIVES: this one moved it last, so it is the one that talks to the room. SEEN: the last move this screen knows.
  // OWN: this screen's own that are on their way. MISSED: the last one failed and is tried again
  var ME = Math.random().toString(36).slice(2, 12), WAS = '';
  try { WAS = sessionStorage.getItem('ps8-live-me') || ''; } catch (e) { /* none */ }
  function was_(by) { return !!by && WAS.split(' ').indexOf(by) !== -1; }
  var DRIVES = false, SEEN = 0, OWN = 0, MISSED = false;
  var TURN = Promise.resolve(), IN_TURN = /^checkLive(Next|Open|Close|End)$/;
  function tPost(action, data, give, late) {   // late(): it isn't wanted any more when its turn comes
    data.by = ME;
    if (T && T.live && !data.live && action !== 'checkLiveState' && action !== 'checkLiveStart' && action !== 'checkLiveClass') data.live = T.live.id;
    var sent;
    if (IN_TURN.test(action)) {
      OWN++;
      sent = TURN.then(function () { return late && late() ? null : post(action, data); });
      TURN = sent.then(function (r) { OWN--; if (r) MISSED = false; }, function () { OWN--; MISSED = true; });
    } else sent = post(action, data);
    return sent.then(function (r) {
      if (!r) return action === 'checkLiveNext' ? null : T && T.live;
      if (action === 'checkLiveStatus' && !r.on) lessonOver(data.live);
      if (r.live && r.live.by === ME) SEEN = Math.max(SEEN, r.live.n);
      return give(r);
    }, function (e) {
      if (e.code === 'over') { ENDING = false; lessonOver(data.live); return new Promise(function () {}); }
      if (e.code !== 'signin') throw e;
      return new Promise(function (ok, no) { signedOut(function () { tPost(action, data, give, late).then(ok, no); }); });
    });
  }
  // The lesson on this screen isn't on any more: it was ended, or another class's was started, on another screen (or in another tab)
  var ENDING = false;   // End (or Start) was pressed here and is on its way: the page says so itself
  function lessonOver(l) {
    if (ENDING || !T || !T.live || T.live.id !== l || TL.preview) return;
    var p = T.live.period;
    T.live = T.room = null;
    leaveFull(); window.stopTimers();
    function home(st) {
      var on = st && st.live;
      if (st) { T.periods = st.periods; T.open = st.open; }
      if (T.live) return;   // (a new one was started here meanwhile)
      window.renderTeacherHome('The live lesson for ' + periodSay(p) + ' is over. ' + (on ? 'One for ' + periodSay(on.period) + ' is on now, on another screen. Reload this page to go to it.' : 'It was ended on another screen.'));
    }
    TELL.getTeacherState().then(home, function () { home(null); });
  }
  // The projector's page was loaded again in the middle of a lesson: the video goes back to where the class was, not to the beginning
  var PLACE = 'ps8-live-place', BACK = null, COMING = -1;   // sessionStorage { l: the lesson, t: the video's time }. BACK: { t, end: only the questions after the video that weren't up yet }
  setInterval(function () {
    if (!T || !T.live || TL.preview || !window.P || !P.ready || !(P.time() > 0.5)) return;
    try { sessionStorage.setItem(PLACE, JSON.stringify({ l: T.live.id, t: Math.round(P.time() * 10) / 10 })); } catch (e) { /* then it is the last question's place */ }
  }, 1000);
  function backTo() {
    var l = T.live, h = null, t = l.reach || 0; DRIVES = false; SEEN = l.n;
    try { sessionStorage.setItem('ps8-live-me', (WAS + ' ' + ME).trim().slice(-400)); } catch (e) { /* none */ }
    try { h = JSON.parse(sessionStorage.getItem(PLACE) || 'null'); } catch (e) { h = null; }
    if (h && h.l === l.id && h.t > 0) { t = h.t; DRIVES = true; }   // (this window had the lesson a moment ago)
    if (l.q >= 0 && T.questions[l.q].t != null) t = T.questions[l.q].t;
    if (T.video.kind === 'youtube') t = Math.ceil(t + 0.35);   // (it only starts at whole seconds)
    return t > (T.video.start || 0) + 1 ? { t: t, end: true } : null;
  }
  function teacherView() {
    // He loads the page again a moment before a stop: the video won't get there now, so no student page may open that question by its own clock
    // (the room and Google: a stop that Google still has would open there by itself)
    window.addEventListener('pagehide', function () {
      if (!T || !T.live || TL.preview || TL.open >= 0 || !DRIVES) return;
      window.teacherRoomSend({ t: 'cancel' }); CP.leave('checkLiveNext', { id: id, q: '', live: T.live.id });
    });
    calms();
    window.periodSay = function (p, every) { return /^test$/i.test(p) ? every ? 'Test class' : 'the Test class' : 'Period ' + p; };
    wrap('renderTeacherHome', function (was, a) {
      was(a[0]);
      var spot = $('vcClasses');
      if (T.open === false && spot) spot.parentNode.insertBefore(mk('div', 'banner', 'This Video Check is closed, so students can\'t answer. Open it on the Launchpad first, then reload this page.'), spot);
    });
    wrap('renderTeacherLive', function (was, a) {
      BACK = a[0] ? null : backTo(); COMING = a[0] ? -1 : T.live.q;
      was(a[0]);
      if (!a[0] && DRIVES && T.live.q < 0) {   // what the page said while it closed may not have got there. If a stop opened by itself meanwhile, it opens here too
        if (LEFT_.l === T.live.id && LEFT_.q.length) { GOING = []; window.api.run('liveClose', [Math.round(TL.reach)], function (l) { if (l) T.live = l; }, function () {}); }
        window.sendNext(-1, 0);
      }
      $('app').className = 'vh-live';   // everything on one screen: the bar, the video or the question beside it, the timeline
      SHOWN = []; captions(T.video); skipBar();
      if (!BACK) return;
      var l = T.live;
      T.questions.forEach(function (q, i) { if (l.opened.indexOf(i) !== -1 && q.t != null && q.t <= BACK.t + 0.6) armed[i] = false; });   // it stops there again only when he goes back
      if (l.q >= 0 && T.questions[l.q].t == null) { endDone = true; TL.endQueue = window.endOrder(); }
      else if (l.q < 0) toast('The video is back where the class was. Press play to go on.', 5000);
    });
    // (the page opens a question that was up a moment after it drew itself. The room is told so right away: "back to the video" would close it on every page)
    // One that was open when the page loaded again is told to Google again: it may have opened there by itself, and a stop said since would take its place
    // (false: that opening a moment later. When he has done something in between, it is not wanted any more)
    wrap('openTeacherQ', function (was, a) {
      if (a[1] === false && COMING !== a[0]) return;
      if (COMING === a[0] && DRIVES) a[1] = true;
      COMING = -1;
      if (a[1] && !TL.preview) GOING = GOING.concat(TL.open >= 0 ? TL.open : []).filter(function (i) { return i !== a[0]; });
      if (a[1] && !TL.preview && LEFT_.q.indexOf(tId(a[0])) !== -1) left_(LEFT_.l, LEFT_.q.filter(function (x) { return x !== tId(a[0]); }));   // he is back at it
      if (SHOWN.indexOf(a[0]) === -1) SHOWN.push(a[0]);
      was(a[0], a[1]); fit();
    });
    wrap('paintTeacherQ', function (was) { was(); fit(); });
    document.addEventListener('load', function (e) { if (T && e.target.tagName === 'IMG') fit(); }, true);
    // Back in the room (or there for the first time): the one that moved the lesson last says how it stands, all of it. A message can have been lost, and
    // students may have a question, or a stop that was coming, from Google only. Another screen can have gone on while this one was away: Google knows
    wrap('teacherRoomSync', function (was) {
      var r = TRM, done = false;
      function say() {
        if (done || TRM !== r || !r.up || !T || !T.live) return;
        done = true;
        if (!DRIVES) return;
        if (COMING >= 0) { window.teacherRoomSend({ t: 'open', q: COMING, question: studentQ(COMING) }); return; }
        if (TL.open < 0) window.teacherRoomSend({ t: 'cancel' });
        was();
      }
      if (OWN || !r.vhBack) { r.vhBack = true; say(); return; }
      setTimeout(say, 4000);
      TELL.liveStatus([]).then(function (s) { if (T && T.live) window.gotStatus(s); say(); }, say);
    });
    // What the room was told can have got lost, or another screen spoke in between. So the one that moved the lesson last (mine: Google says so, or nobody did yet), with
    // Google saying the same, tells the room again: once Google has it, then every 12 seconds, four times in all. Not while a stop is coming. Without an end to
    // it a screen that he left for another one could say "nothing is open" just when he opens a question there
    var SAID = { at: 0, n: 0 };
    function sayAgain(q, mine) {
      if (!mine || !DRIVES || TL.next.q >= 0 || q !== (TL.open < 0 ? -1 : TL.open) || SAID.n > 3 || SAID.n && now() - SAID.at < 12000) return;
      var n = SAID.n + 1; window.teacherRoomSend(q < 0 ? { t: 'close' } : { t: 'open', q: q, question: studentQ(q) }); SAID = { at: now(), n: n };
    }
    // Another screen moved this lesson: this one goes along and stays paused. It says nothing to anybody until he does something on it
    var LOOK = 0;
    wrap('gotStatus', function (was, a) {
      was(a[0]);
      var l = a[0] && a[0].on && a[0].live, q = l ? l.q : -1;
      if (l && T && T.live && T.live.id === l.id && !OWN && !MISSED) {
        // an Open from before it was loaded again came late, or this one's own late Close took what another screen had put in the place of the question that is up here:
        // Google is told what is up here
        if (l.left || l.by === ME && l.n >= SEEN && q < 0 && TL.open >= 0) window.api.run(TL.open >= 0 ? 'liveOpen' : 'liveClose', TL.open >= 0 ? [TL.open, Math.round(TL.reach)] : [Math.round(TL.reach)], function () {}, function () {});
        if (l.by === ME) DRIVES = true;
        if (!(l.n > SEEN)) sayAgain(q, !l.by || l.by === ME || was_(l.by));
      }
      if (!l || TL.preview || !T || !T.live || T.live.id !== l.id || OWN || MISSED && was_(l.by) || !(l.n > SEEN) || l.by === ME || q >= 0 && q === TL.next.q) return;
      SEEN = l.n; T.live = l;
      // The window that moved it can be gone, and the room may never have heard of it. After 10 quiet seconds this one connects again: the room says what it has then,
      // and is told what Google has when that is something else (teacherRoomConnect)
      clearTimeout(LOOK); LOOK = setTimeout(function () { if (!DRIVES && TRM && TRM.ws) dropRoom(TRM); }, 10000);
      var same = q === (TL.open < 0 ? -1 : TL.open);
      if (!same && TL.next.q >= 0) window.teacherRoomSend({ t: 'cancel' });   // the stop it had said is not coming
      if (!was_(l.by) && !(same && TL.next.q >= 0)) DRIVES = false;   // (WAS: this screen's own, from just before it was loaded again)
      if (same) return;   // nothing to follow
      if (DRIVES) window.teacherRoomSend(q < 0 ? { t: 'close' } : { t: 'open', q: q, question: studentQ(q) });   // the room may not have got it from the page as it was
      COMING = -1; TL.next.q = -1;
      if (P) P.pause();
      if (q < 0) { TL.open = -1; closeOverlayEl($('stage')); toast('The lesson went on on another screen. Press play here to go on from this one.', 8000); return; }
      var at = qt(q); armed[q] = false;
      if (at != null) { P.seek(at); lastT = at; }
      else { endDone = true; TL.endQueue = window.endOrder().filter(function (i) { return l.opened.indexOf(i) === -1; }); }
      window.openTeacherQ(q, null);
      window.drawTeacherMarkers();
    });
    // The room and Google don't say the same: a Continue or an Open got lost with the window he had. This one, which never had it, tells the room what Google has
    wrap('teacherRoomConnect', function (was, a) {
      var r = a[0], ws; was(r); watchOver(r); ws = r && r.ws;
      if (ws) ws.addEventListener('message', function (e) {
        var m = null; try { m = JSON.parse(e.data); } catch (x) { return; }
        // (after 5 seconds when it has gone on from there itself, else after 15: by then another screen's Open is at Google, also when Google is slow. And not when the
        // other one has moved since: what the room had then says nothing any more, and this one looks again after that move, LOOK)
        var n = SEEN;
        if (m && m.t === 'state') [5000, 15000].forEach(function (ms, last) { setTimeout(function () {
          TELL.liveStatus([]).then(function (s) {
            var q = s.on ? s.live.q : -2, had = m.q >= 0 || !m.soon ? m.q : m.soon.q;   // (a stop that was coming has opened there by now)
            if (TRM !== r || r.ws !== ws || !T || !T.live || (DRIVES ? last : !last || s.on && s.live.n !== n) || q === had || q !== (TL.open < 0 ? -1 : TL.open) || TL.next.q >= 0) return;
            window.teacherRoomSend(q < 0 ? { t: 'close' } : { t: 'open', q: q, question: studentQ(q) });
          }, function () {});
        }, ms); });
      });
    });
    wrap('drawTeacherMarkers', function (was) { was(); endDot(); });
    wrap('teacherContinue', function (was) {   // the questions after the video come one after the other, also when he jumped to them
      if (!JUMPS && TL.open >= 0 && qt(TL.open) == null) window.endDone = true;
      was();
    });
    // End before the video's end: the part nobody saw can count too, so every question opens for the class
    wrap('askConfirm', function (was, a) { var w = $('vhWhole'); if (w) w.remove(); was(a[0], a[1], a[2]); });
    wrap('endLive', function (was) {
      was();
      var E = endT(), had = TL.reach, w, c;
      if (!T || !T.live || !E || TL.reach >= E - 2) return;
      w = mk('label'); w.id = 'vhWhole'; c = mk('input'); c.type = 'checkbox'; c.checked = true;
      w.appendChild(c); w.appendChild(mk('span', '', 'Count the whole video as watched. Every question opens for this class, even past ' + fmt(had) + '. Untick it if they still have to watch the rest on their own.'));
      $('confirmText').parentNode.insertBefore(w, $('confirmText').nextSibling);
      $('confirmYes').addEventListener('click', function () { if (w.isConnected && c.checked) TL.reach = E; }, { capture: true, once: true });
    });
    wrap('armNext', function (was, a) { window.ARM_AHEAD = 8 * (P && P.rate() || 1); was(a[0], a[1]); });   // 8 real seconds, however fast the video plays
    wrap('makePlayer', function (was, a) { return was(a[0], a[1], T && BACK ? Object.assign({}, a[2], { start: BACK.t }) : a[2]); });
    wrap('endOrder', function (was) { var l = was(), b = BACK; if (!T || !b || !b.end) return l; b.end = false; return l.filter(function (i) { return (T.live ? T.live.opened : []).indexOf(i) === -1; }); });
    // The room drops a message over 60,000 characters with no word: then the pages ask for the question themselves
    wrap('teacherRoomSend', function (was, a) {
      var m = a[0], q = m && m.question;
      if (m && /^(soon|cancel)$/.test(m.t) && !DRIVES && TL.open < 0) was({ t: 'close' });   // it speaks from now on: nothing is open here, whatever the room still has from a window that is gone
      if (m && /^(soon|cancel|open|close)$/.test(m.t)) { DRIVES = true; SAID = { at: 0, n: 0 }; }
      // Just before End: how far the class got, so every page knows it at once (endedHere). It goes as a coming question, because the room passes a question on as it is and nothing else
      if (m && m.t === 'end') was({ t: 'soon', q: 0, inMs: 20000, question: { over: true, reach: Math.round(TL.reach || 0), dur: Math.round(endT()) } });
      return was(q && JSON.stringify(m).length > 55000 ? Object.assign({}, m, { question: { id: q.id, ids: q.ids } }) : m);
    });
  }
  /* ---------- his live screen: skipping (Donny, 2026-12-31: "I need to be able to skip parts of the video if needed (for time)") ----------
     A click on the timeline, or the buttons under it. What was skipped counts as watched for the class (TL.reach, tickTeacher), and a question that was jumped
     over isn't asked in class: it opens for them at End. The questions after the video share one number at the end of the timeline ("4-13"), which goes to the
     first of them that wasn't up yet. */
  // In full screen, while the video plays and the mouse rests: only the video, as big as the screen, with the captions on it (Donny: "I want the video to take up
  // the whole screen"). Moving the mouse, a key, a pause or a question brings the bars back
  var MOVED = 0, SPOT = '';
  function awake(e) {
    var s = e.type === 'mousemove' ? Math.round(e.screenX / 4) + ',' + Math.round(e.screenY / 4) : '';   // (Chrome says "moved" too when only the page under it did)
    if (s && s === SPOT) return;
    SPOT = s || SPOT; MOVED = now(); bareScreen();
  }
  function bareScreen() {
    var on = !!T && document.body.classList.contains('vfull') && !!P && P.ready && P.state() === 'playing' && !!$('stage') && !$('overlay') && $('confirmBox').hidden && now() - MOVED > 2500;
    if (document.body.classList.contains('vh-calm') !== on) document.body.classList.toggle('vh-calm', on);
  }
  function calms() { ['mousemove', 'mousedown', 'keydown', 'touchstart', 'fullscreenchange'].forEach(function (x) { document.addEventListener(x, awake, true); }); setInterval(bareScreen, 400); }
  var SHOWN = [], JUMPS = false;                  // the questions that were up on this screen (Google's list, T.live.opened, comes a moment later)
  function afterOnes() { var l = []; T.questions.forEach(function (q, i) { if (qt(i) == null) l.push(i); }); return l; }
  function wasUp(i) { return SHOWN.indexOf(i) !== -1 || !TL.preview && !!T.live && (T.live.opened || []).indexOf(i) !== -1; }
  function endDot() {
    var l = document.querySelectorAll('#tl .mk'), after = afterOnes(), nums, m;
    if (l.length !== T.questions.length || after.length < 2) return;
    nums = after.filter(function (i) { return T.questions[i].type !== 'note'; }).map(function (i) { return T.questions[i].num; });
    if (!nums.length) return;
    m = bt(nums[0] + (nums.length > 1 ? '\u2013' + nums[nums.length - 1] : ''), 'mk vh-after' + (after.every(wasUp) ? ' correct-bg' : ''), goAfter, 'The questions after the video');
    m.style.left = '100%';
    after.forEach(function (i) { l[i].remove(); });
    $('tl').appendChild(m);
  }
  // What is up closes first, on the students' pages too. true = the video should play on from the new place
  function jumpOff() {
    var plays = P.state() === 'playing' || P.state() === 'buffering';
    if (TL.open === -2) { TL.open = -1; closeOverlayEl($('stage')); return false; }
    if (TL.open < 0) return plays;
    JUMPS = true; window.endDone = false;
    try { window.teacherContinue(); } finally { JUMPS = false; }
    return true;
  }
  function jumpTo(t) {
    var E = endT(), go;
    if (!P || !P.ready || !E) return;
    if (t > E - 1) { if (afterOnes().length) goAfter(); else { jumpOff(); P.seek(E); P.pause(); } return; }
    go = jumpOff(); P.seek(Math.max(VS, t));
    if (go) P.play();
  }
  function goAfter() {
    var all = afterOnes(), rest = all.filter(function (i) { return !wasUp(i); }), E = endT();
    if (!P || !P.ready || !all.length) return;
    if (!rest.length) rest = all;   // all of them were up: from the first again
    P.pause();
    if (E) { P.seek(E); TL.reach = Math.max(TL.reach, E); }
    window.endDone = true; TL.endQueue = rest.slice(1);
    window.openTeacherQ(rest[0], true);
  }
  function goNext() {
    if (!P || !P.ready) return;
    var from = TL.open >= 0 && qt(TL.open) != null ? qt(TL.open) : P.time(), i;
    if (TL.open === -2) return;
    if (TL.open >= 0 && qt(TL.open) == null) { window.teacherContinue(); return; }
    i = timedOrder().filter(function (k) { return k !== TL.open && (qt(k) > from + 0.5 || qt(k) > from - 0.2 && !wasUp(k)); })[0];
    if (i == null) { if (afterOnes().length) goAfter(); else jumpTo(endT()); return; }
    P.seek(qt(i)); P.pause(); window.lastT = qt(i); armed[i] = false; TL.reach = Math.max(TL.reach, qt(i));
    window.openTeacherQ(i, true);
  }
  function skipBar() {
    var times = document.querySelector('#app > .times'), b = mk('span', 'vh-skip');
    if (!times) return;
    b.appendChild(bt('\u25C0 Back 10 s', '', function () { if (P) jumpTo(P.time() - 10); }, 'Go back 10 seconds'));
    b.appendChild(bt('Skip 10 s \u25B6', '', function () { if (P) jumpTo(P.time() + 10); }, 'Skip 10 seconds. It still counts as watched'));
    b.appendChild(bt('Next question \u25B6\u25B6', '', goNext, 'Skip to the next question. The part in between still counts as watched'));
    times.insertBefore(b, $('tEnd'));
    $('tl').addEventListener('click', function (e) {
      if (e.target.closest('.mk')) return;
      var r = $('tl').getBoundingClientRect(); jumpTo(VS + (endT() - VS) * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
    });
  }
  window.cpRun = function (fn, args, ok, fail) {
    args = args || []; ok = ok || function () {}; fail = fail || function () {};
    if (ASK[fn]) { ASK[fn](args, ok, fail); return; }
    if (!TELL[fn]) { fail(new Error('Unknown request.')); return; }
    TELL[fn](args).then(function (r) { setTimeout(function () { ok(r); }, 0); }, function (e) { setTimeout(function () { fail(e); }, 0); });
  };

  /* ---------- the page's own functions, where this program does something else ----------
     Called at the end of the page's script, when all of them are there. */
  window.cpAppBoot = function (start) {
    takeOver();
    if (!CP) { window.cpFail(new Error('Class Pass did not load. Reload the page to try again.')); return; }
    if (EMBED && ONE) { one(); return; }
    CP.ready(function (s) {
      if (LIVE && s.signedIn && CP.isTeacher()) { window.teacherBoot(); return; }
      start();
    });
  };
  var PRESS = 0, LATE = false;                    // a dot, a chip or a question's tile is being pressed; something was to be drawn again meanwhile
  function letGo() {
    clearTimeout(PRESS); PRESS = 0;
    if (!LATE) return;
    LATE = false;
    if (S && S.mode === 'self' && $('chips')) { drawChips(); revPaint(); }
  }
  function wrap(name, f) { var was = window[name]; window[name] = function () { return f.call(this, was, arguments); }; }
  function takeOver() {
    window.SAYS = { until: 'until it closes', preview: 'This is what students see. Nothing you do here is saved. To skip around, click the timeline or a number on it.',
      noClass: 'This Video Check isn\'t assigned to a class yet. Pick its classes on the Assign tab, then come back here. You can still preview it below.' };
    // The teacher's formatting, and a picture as a choice
    // His preview saves nothing, so it never says Saved (the same words as the other assignments' preview)
    var meta = window.setMeta;
    window.setMeta = function (i, text, color) {
      if (RAW && RAW.preview) text = String(text || '').replace(/^Saved \d.*$/, 'Checked (preview: not saved)').replace(/^(Draft saved|Saved as a draft).*$/, 'Not checked yet. Press Check.');
      meta(i, text, color);
    };
    window.words = function (x) {
      var box = mk('span', 'sck-rich'), t = x && typeof x === 'object' ? x.t : x, im;
      if (x && x.img) { im = mk('img', 'vh-cpic'); im.alt = t ? '' : 'A picture choice'; im.draggable = false; window.cpPicture(im, x.img); box.appendChild(im); }
      if (t) window.SCK_RICH.into(box.appendChild(mk('span')), t);
      return box;
    };
    window.isRetryable = function (err) { return !!(err && err.again); };   // (an answer that waits is tried again here, see flush)
    wrap('RETRY_FAST', function (was, a) { a[0](a[1], a[2]); });
    // The server's: late work and points given by hand are in it. A fast check has its color before the server has counted it: until then the page counts it
    // itself, but only where its own count was the server's the last time (no late work, nothing by hand)
    window.localGrade = function () { return COUNTS && LINE.some(function (e) { return !e.d; }) ? counted() : S.grade; };
    window.signedOutMidway = function () { if (S && S.mode !== 'wait' && S.questions) signedOut(); else { S = null; window.showSignIn({ title: document.title, again: true }, false); } };
    window.showError = function (err) {
      if (!T && !S || $('app').hidden) { window.cpFail(err); return; }
      if (err && err.boot && err.again) { clearTimeout(openTimer); openTimer = setTimeout(window.studentBoot, 8000 + rnd(4000)); }   // the lesson began or ended, and what comes next didn't open yet
      var old = $('vhErr'), b = mk('div', 'banner error', said(err)); b.id = 'vhErr'; b.setAttribute('role', 'alert');
      if (old) old.remove();
      ($('vhTop') || $('app')).insertBefore(b, ($('vhTop') || $('app')).firstChild);
      size();
    };
    wrap('signOutHere', function (was) {
      var n = unsent();
      if (!n) return was();
      flush();
      if (!since) { toast('Your answers are still saving. Try again in a few seconds.'); return; }
      askConfirm('Sign out? ' + (n === 1 ? 'One answer isn\'t saved yet. It stays on this device and saves' : n + ' answers aren\'t saved yet. They stay on this device and save') + ' when you sign in here and open this again.', function () { keep(); leaving = true; window.doSignOut(); }, 'Sign out');
    });
    // YouTube's clock runs up to half a second ahead while it plays and steps back when it stops. Without this the video would stop at the same question
    // again right after Continue. Only going back 2 seconds or more asks it once more; Rewatch always does.
    var LEFT = -1, onward = function (was, a) { var i = T ? TL.open : openQ; if (T && i >= 0 && !TL.preview) GOING.push(i); was.apply(null, a); if (i >= 0 && i !== (T ? TL.open : openQ)) LEFT = i; };
    wrap('leaveQuestion', function (was) { if (hops() && openQ >= 0) armed[openQ] = false; was(); });   // (YouTube's clock is late after a jump: not the same question twice)
    wrap('leaveQuestion', onward); wrap('teacherContinue', onward);
    window.stopAhead = function (i) { if (i === LEFT && P.time() > qt(i) + 0.4) LEFT = -1; return i === LEFT || i === (T ? TL.open : openQ) ? 2 : 0.4; };
    // Closed: only what this student already reached can open
    wrap('reachable', function (was, a) { return !(S.shut && Q(a[0]).hidden) && !Q(a[0]).out && was(a[0]); });
    wrap('needsStop', function (was, a) { return !(S.shut && Q(a[0]).hidden) && !(REV && REV.end && a[0] !== AGAIN) && was(a[0]); });
    wrap('fetchQuestion', function (was, a) { if (S.shut) return; was.apply(null, a); });
    /* Typed, then straight to a dot, a chip or a question's tile: pressing the mouse leaves the box, that checks it, and all of these are drawn again. The
       button under the mouse would be another one by then, and Chrome sends no click for it. So while one is pressed they stay, and are drawn right after. */
    wrap('drawChips', function (was) { if (PRESS) LATE = true; else was(); });
    document.addEventListener('pointerdown', function (e) { if (S && S.mode === 'self' && e.target.closest && e.target.closest('#tl, #chips, #vqEnd')) { clearTimeout(PRESS); PRESS = setTimeout(letGo, 4000); } }, true);
    ['pointerup', 'pointercancel'].forEach(function (x) { document.addEventListener(x, function () { if (PRESS) { clearTimeout(PRESS); PRESS = setTimeout(letGo, 300); } }, true); });
    document.addEventListener('click', letGo, true);   // (before what the click does)
    wrap('drawMarkers', function (was) { if (PRESS) { LATE = true; return; } was(); if (S) { var l = document.querySelectorAll('#tl .mk'); S.questions.forEach(function (q, i) { if (q.out && l[i]) l[i].remove(); else if (l[i] && hops() && !reachable(i)) l[i].replaceWith(hopDot(i, l[i])); }); } });
    wrap('finish', function (was) { finishVideo(was); });
    wrap('updateFinish', function (was) {
      was();
      var box = document.querySelector('.finish'), meta = $('finishMeta'), a = box && box.querySelector('.vh-gc');
      if (!box) return;
      box.classList.toggle('vh-shut', !!S.shut);
      if (S.shut) meta.textContent = S.turnedIn ? 'You turned this in.' : 'You didn\'t press I\'m finished, but your teacher has everything you did.';
      if (S.teacher) meta.textContent = 'Nothing is turned in from here: this is only a look at the page.';
      if (MORE()) return secondWords(box, meta);
      if (S.turnedIn && S.classroom && !a) { a = mk('a', 'vh-gc', 'Open Google Classroom'); a.href = S.classroom; a.target = '_blank'; a.rel = 'noopener'; box.appendChild(a); }
      size();
    });
    // Typed and picked answers are kept here a moment later
    document.addEventListener('input', function (e) { var m = /^a(\d+)$/.exec(e.target && e.target.id || ''); if (m && S && IDS[m[1]]) { TOUCH[IDS[m[1]]] = nextK(IDS[m[1]]); keepSoon(); } }, true);
    window.vcTouched = function (i) { if (S && !S.locked) { TOUCH[IDS[i]] = nextK(IDS[i]); keepSoon(); } };   // a question of video-parts.js
    wrap('pick', function (was, a) { was(a[0], a[1]); if (!S.locked) { TOUCH[IDS[a[0]]] = nextK(IDS[a[0]]); keepSoon(); } });
    // How often to ask while the class watches together: the room tells most of it (DESIGN, the live lesson)
    window.livePollIn = function (ms) {
      if (liveBad) ms = 2500 + rnd(2500); else if (ms == null) ms = roomOk() ? 40000 + rnd(20000) : 5000 + rnd(2000);
      clearTimeout(livePollTimer); window.livePollTimer = setTimeout(livePollRun, ms); timers.push(livePollTimer);
    };
    window.livePollDelay = function (r) {
      if (FRESH) { FRESH = false; return 1500 + rnd(2000); }
      var usual = 5000 + rnd(2000);
      if (!r || !r.next || r.q >= 0 || r.soon) return usual;
      return Math.max(150, Math.min(usual, r.next - liveClock.off - liveClock.rtt / 2 + 60 + rnd(1000) - now()));
    };
    // One request at a time from a page: while an answer is on its way, asking how the lesson goes waits for it (4 seconds at most)
    wrap('livePollRun', function (was) {
      if (busy && !HELD) HELD = now();
      if (busy && now() - HELD < 4000) { window.livePollTimer = setTimeout(livePollRun, 400); timers.push(livePollTimer); return; }
      HELD = 0;
      if (roomOk() && S && S.live && S.live.q >= 0 && now() - ASKED < 90000) { livePollIn(); return; }   // a question is up: the class is saving, and the room says when he goes on
      ASKED = now(); was();
    });
    wrap('roomConnect', function (was, a) { was(a[0]); watchOver(a[0]); });
    // Lost the room, the lesson is over, he went on: a whole class does the same thing at that moment. Each page waits its own few seconds
    window.liveCheckSoon = function () { if (!livePolling) livePollIn(300 + rnd(5000)); };
    window.endedIn = function () { return BY_ROOM ? 500 + rnd(10000) : 500 + rnd(5000); };   // (without the room the pages hear of it seconds apart already)
    wrap('liveGo', function (was, a) { ALL_AT_ONCE = true; try { follow(function () { was(a[0], a[1]); }); } finally { ALL_AT_ONCE = false; } });
    wrap('liveOpened', function (was, a) { was(a[0]); S.live.opened = allOf(S.live.opened, false); });
    // deaf: this page came into the room while no live screen was there, and what the room says then doesn't count. When a screen comes back and has nothing
    // new to say, the page connects again and hears how it stands. A page that was there before went by Google while no screen was in the room, and what it
    // heard (a stop that is coming) can be over: it asks Google once more
    wrap('roomMessage', function (was, a) {
      var r = a[0], m = a[1];
      if (!S || !S.live) return;
      if (m.t === 'soon' && m.question && m.question.over) { OVER = { l: S.live.id, reach: Number(m.question.reach) || 0, dur: Number(m.question.dur) || 0 }; return; }
      if (m.t === 'state' && m.soon && m.soon.question && m.soon.question.over) m = Object.assign({}, m, { soon: null });
      if (/^(soon|cancel|open|close)$/.test(m.t)) { ROOM_AT = now(); r.deaf = false; }
      if (m.t === 'state') r.deaf = !m.host;
      was(r, roomSays(m));
      if (m.t === 'host' && m.on && r.deaf) setTimeout(function () { if (r.deaf && RM === r && r.ws) dropRoom(r); }, 5000);
      else if (m.t === 'host' && m.on) { ASKED = 0; liveCheckSoon(); }
    });
    wrap('liveEnded', function (was) {
      var h = $('livehost'), l = S && S.live, box;
      if (!l || liveEndedFor === l.id) return was();
      BY_ROOM = roomOk(); UNCOVER();
      if (h && endedHere(l)) return;
      ALL_AT_ONCE = true; try { was(); } finally { ALL_AT_ONCE = false; }
      JOIN = null;
      if (!h) return;
      h.textContent = ''; box = h.appendChild(mk('div', 'livebox'));
      box.appendChild(mk('h2', null, 'The live lesson is over')); box.appendChild(mk('p', null, 'Your video opens here in a few seconds.'));
      size();
    });
    view(); teacherView();
  }
  // A connection can be half dead: nothing arrives, and nobody is told (Wi-Fi that changed hands, a filter that forgot it). So this page asks for a sign of
  // life every few seconds, and one that doesn't answer, or never opens, is let go and made again. r: the page's own RM or TRM. The room answers "ping" without
  // being woken.
  var BEAT = 7000;
  function watchOver(r) {
    var ws = r && r.ws, asked = 0, heard = 0, t0 = now(), t = 0;
    if (!ws || ws.vhSeen) return;
    ws.vhSeen = true;
    ws.addEventListener('message', function () { heard = now(); });
    function ask() { asked = now(); try { ws.send('ping'); } catch (e) { /* closing */ } }
    ws.addEventListener('open', ask);   // at once: a connection that dies in its first seconds is found out too
    t = setInterval(function () {
      if (r.ws !== ws || (T ? TRM : RM) !== r || ws.readyState > 1) { clearInterval(t); return; }
      if (ws.readyState === 0 ? now() - t0 < 15000 : !(asked > heard && now() - asked > 4000)) {
        if (ws.readyState === 1 && !(asked > heard)) ask();
        return;
      }
      clearInterval(t);
      dropRoom(r);
    }, BEAT);
  }
  // The page goes on as if the connection had closed: it asks Google, and connects again
  function dropRoom(r) {
    var ws = r.ws, gone = ws.onclose;
    ws.onopen = ws.onclose = ws.onmessage = ws.onerror = null;
    try { ws.close(); } catch (e) { /* it is */ }
    if (gone) gone.call(ws);
  }
  // A page open on the student's own video when the class starts watching together: a look now and then, and a line with Join. Saves say it too (got)
  function lookLive() {
    if (!S || S.mode !== 'self' || S.teacher || S.shut || EMBED || T || document.hidden || away || window.cpCardOpen || HALT || busy) return;
    if (now() - ASKED < 40000) return;
    ASKED = now(); var st = S;
    post('checkWatchPoll', { look: 1 }).then(function (r) {
      if (S !== st) return;
      if (r.on && JOIN !== 'live') toast('Your class is watching this together right now. Press Join.', 8000);
      JOIN = r.on ? 'live' : JOIN === 'live' ? null : JOIN; draw();
    }, function () { /* asked again in a minute */ });
  }
  setInterval(function () { setTimeout(lookLive, rnd(8000)); }, 12000);
  // Back on this page: a browser hardly runs a page nobody sees, so what it waits for is asked now
  function backHere() {
    if (document.hidden || !S || T || away || now() - ASKED < 3000) return;
    if (S.mode === 'live' && S.live && !roomOk() && !livePolling) { livePollIn(rnd(300)); return; }
    if (S.mode !== 'wait') return;
    ASKED = now(); var st = S;
    post('checkWatchPoll', {}).then(function (r) {
      if (S !== st || !(r.on || r.open || r.closed)) return;
      window.S = Object.assign({}, S);   // (the page's own look that is on its way doesn't open it a second time)
      window.stopTimers(); window.studentBoot();
    }, function () { /* the page asks again by itself */ });
  }
  document.addEventListener('visibilitychange', backHere); window.addEventListener('focus', backHere);
  // The room counts questions as the teacher's screen has them. This page's own places instead, by the question's ID
  var ORDER = null;
  function roomSays(m) {
    var o = Object.assign({}, m), q = m.question || m.soon && m.soon.question;
    if (q && Array.isArray(q.ids)) ORDER = q.ids;
    function mine(n, raw) { var x = raw && raw.id || (ORDER || IDS)[n]; return x == null ? -1 : here(x, raw); }
    function give(i, raw) {
      if (i < 0 || !raw) return null;
      if (!Q(i).hidden || !raw.type) return Q(i);   // (only its name came: it was too long for the room)
      if (RAW.own) return Q(i);   // this student gets fewer choices: their page asks for their own copy
      var c = Object.assign({}, raw); delete c.ids; return c;
    }
    if (m.q >= 0) { o.q = mine(m.q, m.question); o.question = give(o.q, m.question); if (o.q < 0) { merge(); o.question = null; } }
    if (m.soon) { var i = mine(m.soon.q, m.soon.question); o.soon = i < 0 ? null : { q: i, inMs: m.soon.inMs, question: give(i, m.soon.question) }; }
    if (m.opened) o.opened = m.opened.map(function (n) { return mine(n); }).filter(function (x) { return x >= 0; });
    return o;
  }

  /* ---------- how it looks: the question beside the video, everything on one screen ----------
     1366 x 657 is a school Chromebook. From 900 pixels on, the video is on the left and the rest (directions, progress, I'm finished) on the right;
     an open question takes the right side's place, in full screen too. On a phone it is the old page. */
  var STEPS = ['', 's1', 's1 s2', 's1 s2 big', 's1 s2 s3 big', 's1 s2 s3 s4 big'], tightest = 0;
  function isWide() { return window.innerWidth >= 900; }
  function view() {
    wrap('renderSelf', function (was) {
      LOST = []; REV = null; AGAIN = HOP = BACK = -1;
      was();
      if (hops()) $('tl').addEventListener('click', hopLine);
      document.querySelectorAll('#app > .banner.blue').forEach(function (b) { b.textContent = b.textContent.replace('is open below to fix', 'is open to fix'); });
      if (S.shut || S.locked && S.closedNote) closedBar();
      arrange(); captions(S.video); size(); draw();
      if (LINE.length) { LINE.forEach(function (e) { var i = place(e.q); if (i >= 0 && !e.d) setMeta(i, 'Saving…', '#666'); }); setTimeout(flush, rnd(SPREAD)); }
      typedAgain();
      updateFinish();
      recount(); review(); if (REV && REV.end) REV.begun = true;
      $('stage').addEventListener('play', function () { if (peeks()) watchBack(); }, true);   // Play while a question waits: here it is again
    });
    wrap('syncList', function (was, a) { was(a[0]); review(); });
    wrap('updateProgress', function (was) { was(); revPaint(); });
    // The end of the video. Someone who plays it again stays at the question they were on
    wrap('nextEndStep', function (was) {
      var to = HOP; HOP = -1;
      if (!overHere()) return was();
      window.endQueue = []; review();
      if (REV.begun) return;
      if (inRev(to)) REV.at = to;
      leaveFull(); revShow(REV.at, true);
    });
    wrap('rewatch', function (was, a) { if (REV && REV.end) { revLeave(a[0]); AGAIN = a[0]; } BACK = -1; was(a[0]); });
    wrap('openQuestion', function (was, a) {
      if (!REV || !REV.end || !inRev(a[0])) return watchOpen(was, a[0], a[1]);
      AGAIN = -1;
      if (P && P.state() === 'playing') P.pause();
      if (a[1] === 'video') leaveFull();
      revShow(a[0], true);
    });
    wrap('renderStudentLive', function (was) { was(); lines(); liveBar(); typedAgain(); size(); draw(); if (LINE.length) setTimeout(flush, 0); });
    wrap('renderWait', function (was) { was(); document.querySelector('.livebox').classList.add('vh-wait'); HALT = ''; JOIN = null; draw(); size(); });
    wrap('stageOverlay', function (was, a) { tightest = 0; if (T && TL.open >= 0) laid(a[1].querySelector('#tch'), T.questions[TL.open]); var c = was(a[0], a[1]); if (T) bareScreen(); if (isWide() && !stageFull() && window.scrollY) window.scrollTo(0, 0); size(); return c; });
    wrap('closeOverlayEl', function (was, a) { was(a[0]); if (T && a[0]) a[0].classList.remove('t1', 't2', 't3'); size(); revPaint(); });   // (t2, t3: a long question's smaller video. The next one is measured anew)
    wrap('leaveQuestion', function (was) {   // looked at another one while the video waits at a question: back to that one
      var to = BACK, back = REV && !REV.end && to >= 0 && openQ >= 0 && openFrom === 'nav';
      was();
      if (openQ !== -1) return;
      BACK = -1;
      if (back) openQuestion(to, 'video'); else if (REV && !REV.end && REV.all) listTo(REV.at);
    });
    wrap('paintCard', function (was, a) { var i = a[0], f = $('f' + i); was(i); if (f && S && THEIRS[IDS[i]] && answerOf(i) !== saved[i]) f.textContent = ''; revPaint(); fit(); });
    wrap('applyStyle', function (was, a) { var s = was(a[0], a[1]); tightest = 0; size(); return s; });
    wrap('drawLiveChips', function (was) { was(); livePaint(); });
    wrap('showLiveQ', function (was, a) {
      var older = a[0] != null, i = a[0], n;
      if (!older && (STAY === 1 || STAY === 2 && S.live.q < 0 && liveShown >= 0)) { drawLiveChips(); if (onBoard()) opensItself(false); return; }
      if (!older && allIn() && S.live.q < 0) { i = liveShown >= 0 ? liveShown : revList().filter(function (k) { return stateOf(k) !== 'ok'; })[0]; if (i == null) i = revList()[0]; }
      tightest = 0; if (LV) { LV.look = -1; LV.all = false; if ($('vqPop')) revMenu(); }
      was(i);
      if (allIn() && $('livehost')) {   // the class finished the video: they go through the questions on their own
        if ((n = $('livehost').querySelector('.strip'))) n.textContent = 'The video is over. Every question is open now.';
        if ((n = $('livehost').querySelector('.waitnote'))) { n.textContent = ''; allNext(n, i == null ? S.live.q : i); }
        $('livehost').querySelectorAll('button').forEach(function (b) { if (b.textContent === 'Back to the live question') { if (S.live.q < 0) b.remove(); else b.textContent = 'Go to the question on the board'; } });
      }
      size(); opensItself(older);
    });
    wrap('buildCard', function (was, a) {
      var c = was(a[0], a[1]), t = c.querySelector('textarea'), n = Q(a[0]).least;
      laid(c.querySelector('.choices'), Q(a[0]));
      if (t && n) t.placeholder = 'Type your answer here… (at least ' + n + (n === 1 ? ' complete sentence)' : ' complete sentences)');
      if (qt(a[0]) != null && c.querySelector('.row')) c.querySelector('.row').insertBefore(bt('Rewatch this part', 'secondary vq-again', function () { rewatch(a[0]); }), c.querySelector('.row').firstChild);   // (shown after the video)
      return c;
    });
    // A chip or a dot: beside the video there is room for the question itself, so nothing scrolls. The list under the video stays for looking them all over
    wrap('openFromNav', function (was, a) {
      var i = a[0];
      if (!isWide() || S.mode !== 'self' || !reachable(i)) return was(i);
      if (openQ === i) { if (peeks()) watchBack(); return; }
      if (P && P.state() === 'playing') P.pause();
      openQuestion(i, 'nav');
    });
    wrap('header', function (was, a) { was(a[0], a[1], a[2]); fullBtn(); });
    wrap('clearApp', function (was) { REV = LV = null; $('app').className = ''; ['toast', 'confirmBox'].forEach(function (x) { document.body.appendChild($(x)); }); return was(); });
    document.addEventListener('fullscreenchange', function () {   // what the page says must be on the screen too
      var f = fullEl(), to = f && f === $('stage') ? f : document.body;
      ['toast', 'confirmBox'].forEach(function (x) { to.appendChild($(x)); });
      if (f && f === $('stage') && peeks()) watchBack();
      fullBtn();
      tightest = 0; size();
    });
    // The video's square, while the page itself fills the screen: the video fills it, and pressed again the page is back
    wrap('fullToggle', function (was) {
      var s = $('stage'), p;
      if (!pageFull()) return was();
      if (s) try { p = (s.requestFullscreen || s.webkitRequestFullscreen).call(s); if (p && p.catch) p.catch(function () {}); } catch (e) { /* it stays as it is */ }
    });
    wrap('fullPaint', function (was, a) { was(a[0]); if (pageFull()) { a[0].innerHTML = FULL_ICON_ON; a[0].title = 'Make the video fill the screen'; a[0].setAttribute('aria-label', a[0].title); } });
    window.addEventListener('resize', function () { tightest = 0; fullBtn(); if (S && S.mode === 'self' && $('fixlist')) review(); size(); });
    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG') size(); }, true);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { tightest = 0; size(); });   // (a style's own font can be wider)
    guards();
  }
  function lines() { var who = document.querySelector('#app > .who'); if (who && S.teacher) who.textContent = 'Teacher preview'; }
  // Moves the page's own parts into three boxes. The video itself is never moved: a video that is moved starts again
  function arrange() {
    var app = $('app'), stage = $('stage'), head = mk('div', 'vh-head'), top = mk('div'), side = mk('div'), e = app.firstChild, n;
    lines();
    top.id = 'vhTop'; side.id = 'vhSide'; app.className = 'vh-self';
    while (e && e !== stage) { n = e.nextSibling; (e.tagName === 'H1' || e.classList.contains('who') ? head : e.classList.contains('directions') ? side : top).appendChild(e); e = n; }
    if (head.firstChild) head.firstChild.title = head.firstChild.textContent;   // (a long title is cut off on one line)
    app.insertBefore(head, stage); app.insertBefore(top, stage);
    if ((n = app.querySelector('.skipnote'))) n.textContent = n.textContent.replace('stays open below so', 'stays open so');
    [$('progress'), side.querySelector('.directions'), $('chips'), app.querySelector('.skipnote'), app.querySelector('.finish')].forEach(function (x) { if (x) side.appendChild(x); });
    app.appendChild(side);
  }
  function closedBar() {
    var t = $('vhTop') || $('app'), b = $('vhClosed') || mk('div', 'banner');
    b.id = 'vhClosed'; b.textContent = S.closedNote || 'This Video Check is closed. You can still look at your work.';
    if (!b.parentNode) t.insertBefore(b, $('vhTop') ? t.firstChild : $('stage'));
    size();
  }
  function typedAgain() {   // what was typed or picked before the page was opened again
    S.questions.forEach(function (q, i) { var d = RAW.drafts[q.id]; if (!q.hidden) draftSaved[i] = toPage(q, d != null ? d : RAW.answers[q.id]); });   // (what the server has, not what is only here)
    Object.keys(HAVE.typed).forEach(function (q) {
      var i = place(q);
      if (i < 0 || Q(i).hidden || Q(i).out || S.locked || !answerOf(i) || answerOf(i) === saved[i] || answerOf(i) === draftSaved[i] || LINE.some(function (e) { return e.q === q; })) return;
      setMeta(i, 'Not checked yet. Press Check.', '#b45f06');
      if (typedQ(Q(i))) draftTimer[i] = setTimeout(function () { autosave(i); }, 1500);
    });
  }
  function size() {
    var app = $('app'), stage = $('stage'), side = $('vhSide'), wide = isWide() && !!side && !T;
    document.documentElement.classList.toggle('vh-wide', isWide() && !T);
    if (wide && stage && !stageFull()) {
      var top = Math.round(stage.getBoundingClientRect().top + window.scrollY), under = ($('vhCap') ? $('vhCap').offsetHeight + 6 : 0) + $('tl').offsetHeight + app.querySelector('.times').offsetHeight + 26, W = app.clientWidth, h = window.innerHeight - top - under;
      var w = Math.max(400, Math.min(REV && REV.end ? Math.round(W * .46) : W - 18 - 340, Math.floor(h * 16 / 9)));
      app.style.setProperty('--vh-w', w + 'px'); app.style.setProperty('--vh-s', (W - w - 18) + 'px'); app.style.setProperty('--vh-h', Math.max(300, window.innerHeight - top - 8) + 'px');
      var cap = $('vhCap'), two = w < 620;   // a narrow video: its captions get two lines
      if (cap && cap.classList.contains('vh-two') !== two) { cap.classList.toggle('vh-two', two); if (!cap.hidden) return size(); }
      if (REV && REV.end) $('vqNote').style.maxHeight = Math.max(40, window.innerHeight - Math.round($('vqNote').getBoundingClientRect().top + window.scrollY) - 8) + 'px';
    }
    fit();
  }
  // A long question: a smaller picture, smaller words, then wider over the video, which is paused anyway. Scrolling inside the card is the last way out
  // A picture with label boxes (picture-labels.js) gets smaller before anything else does. over() = how many pixels too tall
  function slim(host, over) {
    var w = host.querySelector('.pl-wrap'), o, h, k;
    if (!w || !w.plMost) return over() <= 0;
    w.plMost(5000 + (slim.n = (slim.n || 0) % 9 + 1));   // as big as it wants to be here, measured now
    for (k = 0; k < 5; k++) { o = over(); if (o <= 0) return true; h = w.offsetHeight; if (h <= 172) return false; w.plMost(Math.max(170, h - o - 2)); }
    return over() <= 0;
  }
  function fit() {
    if (T) { fitTeacher(); return; }
    if (!isWide()) { var o = $('overlay'); if (o) o.className = 'overlay'; return; }
    var ov = $('overlay'), live = !ov && $('livehost'), n;
    if (ov) {
      var it = ov.querySelector('.item') || ov.querySelector('.sum');
      for (n = tightest; n < STEPS.length; n++) { ov.className = 'overlay ' + STEPS[n]; if (!it || slim(it, function () { return it.scrollHeight - it.clientHeight - 1; }) && it.scrollWidth <= it.clientWidth + 1) break; }
    } else if (live) {
      live.style.maxHeight = LV && LV.all ? Math.max(200, window.innerHeight - Math.round(live.getBoundingClientRect().top + window.scrollY) - 10) + 'px' : '';
      if (LV && LV.all) { live.className = ''; return; }
      for (n = tightest; n < STEPS.length; n++) { live.className = STEPS[n]; if (slim(live, function () { return document.documentElement.scrollHeight - window.innerHeight - 1; })) break; }
    } else if (REV) {
      var fl = $('fixlist');
      if (REV.all || !REV.end) { fl.className = 'fixlist'; return; }
      for (n = tightest; n < STEPS.length; n++) { fl.className = 'fixlist ' + STEPS[n]; if (slim(fl, function () { return fl.scrollHeight - fl.clientHeight - 1; }) && fl.scrollWidth <= fl.clientWidth + 1) break; }
    } else return;
    tightest = Math.min(n, STEPS.length - 1);
  }

  // The same on the projector: smaller words, then more room for the question and less for the stopped video. Names and answers he opens below it scroll
  function fitTeacher() {
    var ov = $('overlay'), st = $('stage'), n;
    if (!ov || !st || !st.classList.contains('qopen') || !isWide() || $('tMiss') && !$('tMiss').hidden || $('tAnswers') && !$('tAnswers').hidden) return;
    for (n = 0; n < 4; n++) { [1, 2, 3].forEach(function (k) { st.classList.toggle('t' + k, k === n); }); if (slim(ov, function () { return ov.scrollHeight - ov.clientHeight - 1; })) break; }
  }

  // Answer columns: his pick in the editor (Choice layout), else two for pictures, so A and B are on one row
  function laid(ch, q) {
    if (!ch || !q || !q.choices) return;
    var here = q.choices.filter(function (c) { return !c.gone; }), pics = here.every(function (c) { return c.img; }), n = Math.min(Number(q.cols) || (pics ? 2 : 1), here.length);
    if (n < 2) return;
    ch.classList.add('vh-cols'); ch.classList.toggle('vh-pics', pics); ch.classList.toggle('vh-many', n > 2);
    ch.style.setProperty('--vh-c', n);
  }

  /* ---------- the bar and the questions, from the first second to the last (Donny, 2026-12-30: "keep it the same the entire time") ----------
     From 900 pixels on. The bar at the top has the list of the questions, one colored piece for each, how many are answered and the grade so far, and "All
     questions". Nothing is under the video: the cards are the ones of the list under it (#fixlist), which moves over to the right side. On a phone it is the
     old page.
     WHILE THEY WATCH (REV.end false): a question the video hasn't reached is locked, everywhere (stateOf 'lock'): its card says when it opens, never what it
     asks. The right side shows the next one that opens. A question the video stops at, and one they go back to, is the old card beside the video (#overlay,
     openQ), in full screen too. Looking at a locked one (REV.look) or at the whole list (REV.list) meanwhile only hides that card: the video still waits.
     AFTER THE VIDEO (REV.end, the class vh-review): the question is on the right with Check, Back and Next, and the video can be played again while they answer.
     openQ stays -1.
     REV: { at: the question (its place), -1 = "Review your answers" after the last one; all: every question at once; begun: where to start is decided }.
     BACK: the question the video waits at while they look at another one. */
  var REV = null, AGAIN = -1, BACK = -1, VIEWKEY = 'ps8-question-view';   // (the same choice as in the other Classwork, self-check-test.js)
  var ST = { ok: 'Right', part: 'Partly right', no: 'Not right yet', ans: 'Not checked yet', blank: 'Not answered', lock: 'Locked' };
  function overHere() { return isWide() && !T && !EMBED && !!S && S.mode === 'self' && !!$('vhSide') && (reachedEnd || revList().length > 0); }
  function isLock(i) { return S.mode === 'live' ? (S.live.opened || []).indexOf(i) === -1 && !answerOf(i) && (S.results[i] || {}).status === 'blank' : !reachedEnd && !reachable(i); }
  function inRev(i) { return !!REV && revList().indexOf(i) !== -1; }
  // The questions in their order, with the notes after the video. A note in the video belongs to its moment: its dot opens it
  function revList() { return timedOrder().concat(endOrder()).filter(function (i) { var q = Q(i); return !q.out && (q.type !== 'note' || S.mode !== 'live' && reachedEnd && qt(i) == null) && !(S.shut && q.hidden && reachedEnd); }); }
  function isQ(i) { return Q(i).type !== 'note'; }
  function stateOf(i) {
    var a = answerOf(i);
    return isLock(i) ? 'lock' : a && a !== saved[i] ? 'ans' : { correct: 'ok', partial: 'part', incorrect: 'no' }[(S.results[i] || {}).status] || 'blank';
  }
  function bt(label, cls, f, title) { var b = mk('button', cls || 'secondary', label); b.type = 'button'; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.addEventListener('click', f); return b; }

  // Comes and goes with what is so: a wider or smaller window, the end of the video. Then the questions that came, and the colors
  function review() {
    if (!overHere()) { if (REV) revOff(); return; }
    if (!REV) revOn();
    if (reachedEnd && !REV.end) revEnd();
    revSlots(); revPaint();
  }
  function revOn() {
    var app = $('app'), side = $('vhSide'), box = $('fixlist'), foot, end;
    REV = { at: null, all: false, begun: false, end: false, look: -1, list: false };
    try { REV.all = localStorage.getItem(VIEWKEY) === 'all'; } catch (e) { /* one at a time */ }
    app.classList.add('vh-bars');
    side.insertBefore(box, side.firstChild); box.hidden = false;
    end = mk('div', 'item vq-end'); end.id = 'vqEnd'; box.appendChild(end);
    box.onscroll = revSpy;
    if (!box.vqHears) { box.vqHears = true; ['pointerdown', 'focusin'].forEach(function (n) { box.addEventListener(n, function (e) { var s = REV && REV.all && e.target.closest('.slot'); if (s && REV.at !== +s.id.slice(4)) { spyOff = now() + 400; REV.at = +s.id.slice(4); revPaint(); } }); }); }
    foot = mk('div', 'vq-foot'); foot.id = 'vqFoot';
    foot.appendChild(bt('\u2039 Back', 'secondary', function () { revStep(-1); })).id = 'vqBack2'; foot.appendChild(bt('Next \u203a', 'blue', function () { revStep(1); })).id = 'vqNext2';
    side.insertBefore(foot, box.nextSibling);
    $('vhTop').appendChild(revBar());
    tightest = 0;
    if (reachedEnd) return;
    revSlots(); revPaint(); size();
  }
  function revEnd() {
    var app = $('app'), side = $('vhSide'), at = null, note, d;
    if (openQ === -2 || openQ >= 0 && openFrom === 'end') { if (openQ >= 0) at = openQ; closeQuestionOverlay(); }
    REV.end = true; REV.list = false; REV.look = BACK = -1; REV.at = at; REV.begun = at != null;
    app.classList.add('vh-review');
    note = mk('div', 'vq-note'); note.id = 'vqNote'; note.appendChild(mk('p'));
    d = side.querySelector('.directions');
    if (d && d.textContent) { var x = note.appendChild(mk('details')); x.appendChild(mk('summary', null, 'Directions')); x.appendChild(mk('div', null, d.textContent)); }
    app.insertBefore(note, side);
    if (window.scrollY && !stageFull()) window.scrollTo(0, 0);
    tightest = 0;
    revSlots();
    if (REV.at == null) REV.at = revFirst();
    if (REV.all && REV.at < 0) REV.at = revList()[0];
    revPaint(); size();
  }
  function revOff() {
    var app = $('app'), side = $('vhSide'), box = $('fixlist');
    REV = null; AGAIN = BACK = -1;
    if (!app || !side || !box) return;
    app.classList.remove('vh-bars', 'vh-review', 'vh-all', 'vh-peek');
    app.insertBefore(box, side); box.className = 'fixlist';
    ['vqEnd', 'vqFoot', 'vhBar', 'vqNote'].forEach(function (x) { if ($(x)) $(x).remove(); });
    [].slice.call(box.querySelectorAll('.slot')).forEach(function (s) { s.removeAttribute('data-now'); s.style.order = ''; if (!$('fixhead') || s.querySelector('.vq-wait, .vq-lock') || !isQ(+s.id.slice(4))) s.remove(); });   // (syncList puts the rest there again, under its heading)
    syncList(true); size();
  }
  // Each question has its place in the list, also one that is still on its way
  function revSlots() {
    var box = $('fixlist'), end = $('vqEnd');
    revList().forEach(function (i, n) {
      var s = $('slot' + i), w;
      if (!s) { s = mk('div', 'slot'); s.id = 'slot' + i; box.insertBefore(s, end); }
      if (s.style.order !== String(n)) s.style.order = n;
      if (openQ === i) { s.vqLock = ''; return; }
      if (isLock(i)) { lockCard(i, s); return; }
      if (s.vqLock) { s.vqLock = ''; s.textContent = ''; }
      if (Q(i).hidden && !isQ(i)) fetchQuestion(i, Math.max(maxW, endT()));   // (syncList asks for the questions only)
      if (Q(i).hidden) { if (!s.firstChild) { w = mk('div', 'item vq-wait'); w.appendChild(mk('p', null, 'Loading ' + (isQ(i) ? 'question ' + Q(i).num : 'a note') + '\u2026')); s.appendChild(w); } }
      else if (!cardEl[i] || cardEl[i].parentNode !== s) { s.textContent = ''; attachCard(i, s); tightest = 0; if (REV.want === i) { REV.want = -1; if (REV.at === i && !S.locked) toField(firstField(s)); } }
    });
  }
  // A question the video hasn't reached: when it opens, and nothing else about it. In his preview it can be skipped to
  function lockCard(i, s) {
    var wait = openQ >= 0 && !REV.all, at = qt(i), key = [at, wait ? openQ : '', !!S.shut, Q(i).num].join('|'), c, r;
    if (s.vqLock === key) return;
    s.vqLock = key; s.textContent = '';
    c = s.appendChild(mk('div', 'item vq-lock'));
    c.appendChild(mk('p', 'vq-lkt', 'Question ' + Q(i).num + ' is locked'));
    c.appendChild(mk('p', null, S.shut ? 'Your video never got to it, and this Video Check is closed now.' : at == null ? 'It opens when the video ends.' : 'It opens at ' + fmt(at) + ' in the video.'));
    if (!wait && !hops()) return;
    r = c.appendChild(mk('div', 'vq-lkb'));
    if (wait) r.appendChild(bt('\u2039 Back to ' + nameOf(openQ), 'blue', watchBack));
    if (hops()) r.appendChild(bt('Skip to this question', 'secondary', function () { hopTo(i, true); }));
  }
  function nameOf(i) { return isQ(i) ? 'question ' + Q(i).num : 'the note'; }
  function peeks() { return !!REV && !REV.end && openQ !== -1 && (REV.look >= 0 || REV.list); }   // the open question's card is hidden behind something else
  function watchBack() { REV.look = -1; REV.list = false; revSlots(); revPaint(); if (!S.locked && $('overlay')) toField(firstField($('overlay'))); }
  // Which one the bar is about while they watch: the one they look at, the open one, else the next one that opens (-1: all of them have)
  function watchAt(l) {
    var next;
    if (openQ === -1) REV.list = false;
    if (REV.look >= 0 && (l.indexOf(REV.look) === -1 || !isLock(REV.look))) REV.look = -1;
    if (REV.look >= 0) return REV.look;
    if (REV.all && (openQ === -1 || REV.list)) return l.indexOf(REV.at) !== -1 ? REV.at : l[0];
    if (l.indexOf(openQ) !== -1) return openQ;
    next = l.filter(isLock)[0];
    return next == null ? -1 : next;
  }
  function watchShow(i, focus) {
    var list = REV.all && (openQ === -1 || REV.list || isLock(i));
    if (i < 0) return;
    if (!list && i === openQ) return watchBack();
    if (!list && !isLock(i)) { REV.look = -1; return openFromNav(i); }
    REV.list = list && openQ !== -1; REV.look = list ? -1 : i; REV.at = i;
    revSlots(); revPaint();
    if (list) { listTo(i); if (focus && !S.locked && !isLock(i) && i !== openQ) toField(firstField($('slot' + i))); }
  }
  function listTo(i) { var box = $('fixlist'), s = $('slot' + i); spyOff = now() + 400; if (s) box.scrollTop += s.getBoundingClientRect().top - box.getBoundingClientRect().top - 2; }
  // The question's card beside the video, as ever. BACK: the video waits at a question, and they look at another one with the bar or a dot
  function watchOpen(was, i, from) {
    var s;
    if (REV && !REV.end) {
      if (from !== 'nav') BACK = -1;
      else if (openQ >= 0 && openQ !== i && openFrom === 'video') BACK = openQ;
      if (i === BACK) { from = 'video'; BACK = -1; }
      REV.look = -1; REV.list = false; REV.at = i;
    }
    was(i, from);
    if (!REV || REV.end || openQ !== i) return;
    if (BACK >= 0 && $('goBtn')) $('goBtn').textContent = 'Back to ' + nameOf(BACK);
    s = $('slot' + i); s = s && s.querySelector('.slotnote');
    if (s) { s.textContent = ''; s.appendChild(bt('\u2039 Back to ' + nameOf(i), 'blue', watchBack)); }
    revSlots(); revPaint();
  }
  function revFirst() { var l = revList(), i = l.filter(function (x) { return isQ(x) && stateOf(x) === 'blank'; })[0]; return S.locked && l.length ? l[0] : i == null ? -1 : i; }
  // What was typed is checked when they go on, as Continue does in the video
  function revLeave(i) { if (i >= 0 && !S.locked && Q(i) && !Q(i).hidden && typedQ(Q(i)) && !triesQ(Q(i)) && answerOf(i) && answerOf(i) !== saved[i]) check(i, false); }
  function revShow(i, focus) {
    if (LV) return liveShow(i, focus);
    if (!REV) return;
    if (!REV.end) return watchShow(i, focus);
    var was = REV.at, box = $('fixlist'), s;
    if (was !== i) revLeave(was);
    if (openQ !== -1) closeQuestionOverlay();
    REV.at = i; REV.begun = true; tightest = 0;
    revPaint(); fit();
    s = i < 0 ? $('vqEnd') : $('slot' + i);
    spyOff = now() + 400;
    if (!REV.all) box.scrollTop = 0; else if (s) box.scrollTop += s.getBoundingClientRect().top - box.getBoundingClientRect().top - 2;
    REV.want = focus && i >= 0 && Q(i).hidden ? i : -1;   // still on its way: the cursor goes there when it comes
    if (focus && s) toField(i < 0 ? s.querySelector('h2') : S.locked ? null : firstField(s));
  }
  var spyOff = 0;   // not while the page itself scrolls to a question
  function revSpy() {
    var box = $('fixlist'), b, far, line, at;
    if (!REV || !REV.all || now() < spyOff) return;
    b = box.getBoundingClientRect(); far = box.scrollHeight - box.clientHeight; line = b.top + b.height * Math.max(.1, Math.min(.9, far > 0 ? box.scrollTop / far : 0));
    at = revList().filter(function (i) { return $('slot' + i) && $('slot' + i).getBoundingClientRect().top <= line; }).pop();
    if (at != null && at !== REV.at) { REV.at = at; revPaint(); }
  }
  function toField(f) { if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* it can't take it */ } }
  function revStep(n) {
    var l = revList(), at = (LV || REV).at, k = at < 0 ? l.length : l.indexOf(at), to = k + n;
    if (to < 0 || to > l.length || to === l.length && (LV || REV.all || !REV.end)) return;
    revShow(to === l.length ? -1 : l[to], true);
  }
  function revAll(on) {
    if (LV) return liveAll(on);
    try { localStorage.setItem(VIEWKEY, on ? 'all' : 'one'); } catch (e) { /* this visit only */ }
    REV.all = on;
    if (on && REV.at < 0) REV.at = revList()[0];
    if (!REV.end) { REV.look = -1; REV.list = on && openQ !== -1; revSlots(); revPaint(); if (on) listTo(REV.at); return; }
    revShow(REV.at);
  }
  function revBar() {
    var b = mk('div', 'progress vq'), g = mk('button', 'vq-count'), s = mk('span', 'vq-segs');
    b.id = 'vhBar'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Questions');
    b.appendChild(bt('', 'secondary vq-q', revMenu)).id = 'vqList'; b.lastChild.setAttribute('aria-expanded', 'false');
    b.appendChild(bt('\u2039', 'secondary vq-arrow', function () { revStep(-1); }, 'The question before')).id = 'vqBack';
    b.appendChild(bt('\u203a', 'secondary vq-arrow', function () { revStep(1); }, 'The next question')).id = 'vqNext';
    g.type = 'button'; g.id = 'vqCount'; g.title = 'See all the questions and jump to one'; s.setAttribute('aria-hidden', 'true');
    g.appendChild(s); g.appendChild(mk('span', 'vq-words')); g.addEventListener('click', revMenu); b.appendChild(g);
    b.appendChild(mk('span', 'vq-grade')).id = 'vqGrade';
    b.appendChild(bt('', 'secondary vq-all', function () { revAll(!(LV || REV).all); })).id = 'vqAll';
    return b;
  }
  // A numbered tile for each question, in its color
  function revTiles(host, then) {
    var g = mk('div', 'vq-tiles');
    revList().forEach(function (i) {
      if (!isQ(i)) return;
      var st = stateOf(i), t = bt('', 'secondary qchip vq-tile ' + ({ ok: 'correct-bg', part: 'partial-bg', no: 'incorrect-bg', ans: 'vq-ans', lock: 'vq-lk' }[st] || ''), function () { if (then) then(); revShow(i, true); });
      t.appendChild(mk('b', null, Q(i).num)); t.appendChild(mk('small', null, ST[st])); t.setAttribute('aria-label', 'Question ' + Q(i).num + ', ' + ST[st].toLowerCase());
      if (i === (LV || REV).at) t.setAttribute('aria-current', 'true');
      g.appendChild(t);
    });
    host.appendChild(g);
    return g;
  }
  function revMenu() {
    var p = $('vqPop'), first;
    if (p) return shut();
    p = mk('div', 'vq-pop'); p.id = 'vqPop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Questions');
    first = revTiles(p, shut); $('vhBar').appendChild(p); $('vqList').setAttribute('aria-expanded', 'true');
    first = first.querySelector('[aria-current]') || first.firstChild; if (first) first.focus();
    function shut() { p.remove(); document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', key, true); if ($('vqList')) { $('vqList').setAttribute('aria-expanded', 'false'); $('vqList').focus({ preventScroll: true }); } }
    function out(e) { if (!p.contains(e.target) && !e.target.closest('#vqList, #vqCount')) shut(); }
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } }
    document.addEventListener('pointerdown', out, true); document.addEventListener('keydown', key, true);
  }
  function revCount() {
    var n = { ok: 0, part: 0, no: 0, ans: 0, blank: 0, lock: 0, all: 0, checked: 0 };
    revList().forEach(function (i) { if (!isQ(i)) return; n.all++; n[stateOf(i)]++; if (((S.results[i] || {}).status || 'blank') !== 'blank') n.checked++; });
    return n;
  }
  function barPaint(l, n, at, all, end) {
    var k = at < 0 ? l.length : l.indexOf(at), t;
    $('vqList').textContent = at < 0 ? end ? 'Review your answers' : 'All ' + n.all + ' questions' : isQ(at) ? 'Question ' + Q(at).num + ' of ' + n.all : 'Note';
    $('vqBack').disabled = k <= 0;
    $('vqNext').disabled = k >= l.length - (all || !end ? 1 : 0);
    t = document.querySelector('#vqCount .vq-segs'); t.textContent = '';
    l.forEach(function (i) { if (isQ(i)) t.appendChild(mk('i', 'st-' + stateOf(i) + (i === at ? ' here' : ''))); });
    t = (n.all - n.blank - n.lock) + ' of ' + n.all + ' answered' + (n.ok ? ', ' + n.ok + ' right' : '');
    document.querySelector('#vqCount .vq-words').textContent = t;
    $('vqCount').setAttribute('aria-label', t + (n.part ? ', ' + n.part + ' partly right' : '') + (n.no ? ', ' + n.no + ' not right yet' : '') + (n.lock ? ', ' + n.lock + ' locked' : '') + '. See all the questions.');
    t = $('vqGrade'); t.hidden = !S.showGrade; t.textContent = 'Grade so far: '; t.appendChild(mk('b', null, n.checked ? S.grade + ' / ' + S.maxPoints : 'none yet'));
    $('vqAll').textContent = all ? 'One at a time' : 'All questions'; $('vqAll').title = all ? 'Show one question at a time' : 'Show every question, and scroll';
  }
  function revPaint() {
    if (LV) { livePaint(); return; }
    if (!REV || !$('vhBar')) return;
    if (PRESS) { LATE = true; return; }
    var l = revList(), n = revCount(), at, k, sig, end = $('vqEnd');
    if (!REV.end) REV.at = watchAt(l);
    else if (REV.at !== -1 && l.indexOf(REV.at) === -1) REV.at = revFirst();   // he took that one out
    at = REV.at; k = at < 0 ? l.length : l.indexOf(at);
    sig = JSON.stringify([at, REV.all, REV.end, openQ, peeks(), l.map(function (i) { return [i, stateOf(i), Q(i).num, !!Q(i).hidden]; }), S.grade, S.showGrade, S.maxPoints, S.locked, S.shut, S.turnedIn, n.checked]);
    if (sig === REV.sig) return;
    REV.sig = sig;
    $('app').classList.toggle('vh-all', REV.all); $('app').classList.toggle('vh-peek', peeks());
    l.forEach(function (i) { var s = $('slot' + i); if (s) s.toggleAttribute('data-now', i === at); });
    end.toggleAttribute('data-now', at < 0);
    barPaint(l, n, at, REV.all, REV.end);
    $('vqBack2').disabled = k <= 0; $('vqNext2').hidden = at < 0;
    $('vqNext2').textContent = k === l.length - 1 ? 'Review your answers \u203a' : 'Next \u203a';
    if (REV.end) $('vqNote').firstChild.textContent = S.shut ? 'You can look at your work here and play the video again.' : S.locked ? 'Your answers are locked. You can still play the video again.' :
      'You\'ve watched the whole video. Answer or fix any question on the right. You can play any part again.';
    end.textContent = '';
    if (at < 0 && !REV.end) {
      var w = end.appendChild(mk('div', 'sum'));
      w.appendChild(mk('h2', null, 'Every question has come up'));
      w.appendChild(mk('p', null, 'Watch to the end of the video. Then you can look over all your answers.'));
      revTiles(w);
    } else if (at < 0) {
      var s = end.appendChild(mk('div', 'sum')), h = s.appendChild(mk('h2', null, 'Review your answers')), left = n.all - n.ok;
      h.tabIndex = -1;
      s.appendChild(mk('p', null, [[n.ok, 'right'], [n.part, 'partly right'], [n.no, 'not right yet'], [n.ans, 'not checked yet'], [n.blank, 'not answered']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1]; }).join(', ') + '.'));
      s.appendChild(mk('p', null, !left ? 'Every answer is right. Nice work!' : S.locked ? 'Click a question to look at it.' : 'Click a question to go back to it. You can fix answers ' + SAYS.until + '.'));
      revTiles(s);
    }
  }

  /* ---------- the same bar while the class watches together (Donny, 2026-12-30: "the toolbar still looks different in live mode") ----------
     LV: { at: the question the bar is about, look: a locked one they look at (-1: none), all: every question at once }. A question the class hasn't got to is
     locked. When his screen opens one, it is on the page whatever they were looking at (showLiveQ). From 900 pixels on; on a phone it is the old page. */
  var LV = null;
  function liveBar() {
    var app = $('app'), host = $('livehost'), head, top;
    if (!host || !S.live || $('vhBar')) return;
    head = mk('div', 'vh-head'); top = mk('div'); top.id = 'vhTop';
    while (app.firstChild && (app.firstChild.tagName === 'H1' || app.firstChild.classList.contains('who'))) head.appendChild(app.firstChild);
    if (head.firstChild) head.firstChild.title = head.firstChild.textContent;
    app.insertBefore(top, app.firstChild); app.insertBefore(head, top);
    app.classList.add('vh-bars', 'vh-livebar');
    LV = { at: -1, look: -1, all: false };
    top.appendChild(revBar());
    livePaint();
  }
  function livePaint() {
    var l, n, at;
    if (!LV || !S || !S.live || !$('vhBar')) return;
    l = revList(); n = revCount();
    if (LV.look >= 0 && !isLock(LV.look)) LV.look = -1;
    at = LV.look >= 0 ? LV.look : LV.all && l.indexOf(LV.at) !== -1 ? LV.at : l.indexOf(liveShown) !== -1 ? liveShown : l.filter(isLock)[0];
    LV.at = at == null ? -1 : at;
    barPaint(l, n, LV.at, LV.all, false);
  }
  function liveLock(i, back) {
    var c = mk('div', 'item vq-lock'), r;
    c.appendChild(mk('p', 'vq-lkt', 'Question ' + Q(i).num + ' is locked'));
    c.appendChild(mk('p', null, 'It opens when your class gets to it.'));
    if (back) { r = c.appendChild(mk('div', 'vq-lkb')); r.appendChild(bt('\u2039 Back to ' + (S.live.q >= 0 ? nameOf(S.live.q) : 'the live lesson'), 'blue', function () { showLiveQ(); })); }
    return c;
  }
  function liveShow(i, focus) {
    var host = $('livehost'), s;
    if (!host || i < 0) return;
    if (LV.all) { LV.at = i; livePaint(); s = $('slot' + i); if (s) { host.scrollTop += s.getBoundingClientRect().top - host.getBoundingClientRect().top - 2; if (focus && !S.locked) toField(firstField(s)); } return; }
    if (liveShown !== i) revLeave(liveShown);
    if (isLock(i)) { window.liveShown = -1; tightest = 0; host.textContent = ''; host.appendChild(liveLock(i, true)); LV.look = i; livePaint(); size(); return; }
    if (i === S.live.q) showLiveQ(); else showLiveQ(i);
    if (focus && !S.locked) toField(firstField(host));
  }
  // The class finished the video together (the first question after it went up): every question is open on their pages, and they go through them on their own
  // (Donny, 2026-12-31: "after the live view together all the questions should be unlocked"). The server says so too (all, SelfCheckWatch.gs). What his screen puts up after
  // that takes along who is still on the question before it; who went on by themselves stays where they are
  var STAY = 0, BOARD = -1, GOT = null;
  function allOf(l, all) {
    if (!all && !l.some(function (i) { return Q(i) && Q(i).t == null; })) return l;
    return bringAll(S.questions.map(function (q, i) { return q.out ? -1 : i; }).filter(function (i) { return i >= 0; }));
  }
  function allIn() { return !!S && S.mode === 'live' && !!S.live && S.live.opened.some(function (i) { return Q(i).t == null; }); }
  // Their words come with one request, each page at its own moment: not one for every question of every student
  function bringAll(l) {
    var st = S;
    if (GOT !== S.live.id) { GOT = S.live.id; setTimeout(function () { if (S === st && S.questions.some(function (q) { return q.hidden && !q.out; })) merge().then(function () { if (S === st) drawLiveChips(); }); }, 2500 + rnd(5000)); }
    return l;
  }
  function follow(go) {
    var q = S && S.live ? S.live.q : -1, l;
    if (q >= 0) BOARD = q;
    STAY = !allIn() || !$('livehost') ? 0 : liveShown >= 0 && liveShown !== BOARD || LV && (LV.all || LV.look >= 0) ? 1 : 2;   // 2: with the board, until it has nothing up
    try {
      go();
      l = S && S.live;
      if (l && l.q >= 0) BOARD = l.q;
    } finally { STAY = 0; }
  }
  function allNext(box, i) {
    var l = revList(), at = l.indexOf(i), rest = l.slice(at + 1).concat(l.slice(0, at < 0 ? 0 : at)).filter(function (k) { return stateOf(k) !== 'ok'; }), to = rest[0];
    if (to == null) { box.textContent = 'You can fix any answer until your teacher ends the lesson.'; return; }
    box.appendChild(bt('Go to question ' + Q(to).num + ' \u203a', 'secondary', function () { if (LV) liveShow(to, true); else showLiveQ(to); })).id = 'vhNextQ';
  }
  function liveAll(on) {
    var host = $('livehost'), at = LV.at;
    if (!on) { showLiveQ(); return; }
    revLeave(liveShown);
    window.liveShown = -1; LV.look = -1; LV.all = true; tightest = 0; host.textContent = '';
    revList().forEach(function (i) { var s = mk('div', 'slot'); s.id = 'slot' + i; host.appendChild(s); liveSlot(i, s); });
    LV.at = at < 0 ? revList()[0] : at;
    size(); liveShow(LV.at);
  }
  function liveSlot(i, s) {
    s.textContent = '';
    if (isLock(i)) { s.appendChild(liveLock(i)); return; }
    if (!Q(i).hidden) { buildCard(i, s); return; }
    s.appendChild(mk('div', 'item vq-wait')).appendChild(mk('p', null, 'Loading question ' + Q(i).num + '\u2026'));
    api.run('revealQuestion', [i, 0, 0], function (q) { if (!q) return; S.questions[i] = q; if (LV && LV.all && $('slot' + i) === s) liveSlot(i, s); }, function () {});
  }

  /* ---------- the teacher's preview: skipping around (Donny, 2026-12-30: "Currently it forces me to watch the whole video") ----------
     The video's own bar always let him, but it hides while the video plays. The timeline under it is always there: a click on it goes to that part, and a
     number the video hasn't reached yet goes to its question. A student's dots stay locked until the video has been there. */
  var HOP = -1;                                   // the question to show once the jump to the end has arrived
  function hops() { return !!S && !!S.teacher && S.mode === 'self' && !EMBED && !T; }
  function hopDot(i, old) {
    var b = bt(old.textContent, old.className.replace(' locked', ''), function () { hopTo(i); });
    b.style.left = old.style.left; b.title = old.title.replace(' comes up', ''); b.setAttribute('aria-label', b.title);
    return b;
  }
  // What is open closes first (typed words are checked on the way, as with Continue), and the video doesn't play on by itself
  function hopOff() { BACK = -1; if (openQ >= 0) { window.openFrom = 'nav'; leaveQuestion(); } else if (openQ !== -1) closeQuestionOverlay(); }
  function hopTo(i, this1) {   // this1 = this question; else the number at the end of the timeline = the first one after the video
    if (!P || !P.ready) return;
    var at = qt(i);
    hopOff(); P.pause();
    if (at == null) { HOP = this1 ? i : endOrder().filter(function (k) { return !Q(k).out && isQ(k); })[0]; if (HOP == null) HOP = i; return hopEnd(); }
    P.seek(at); window.maxW = Math.max(maxW, at); window.lastT = at; armed[i] = false;
    openQuestion(i, 'video');
    drawChips(); drawTimeline(at); syncList(true);
  }
  function hopEnd() { P.pause(); window.maxW = endT(); P.seek(endT()); }   // (tickSelf sees the end and opens the questions)
  function hopLine(e) {
    if (e.target.closest('.mk') || !P || !P.ready || !endT()) return;
    var r = $('tl').getBoundingClientRect(), t = VS + (endT() - VS) * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    hopOff();
    if (t > endT() - 1) return hopEnd();
    P.seek(t); window.maxW = Math.max(maxW, t);
    drawChips(); drawTimeline(t); syncList(true);
  }

  /* captions: the words file next to a class video (waves.mp4, waves.vtt), in a bar under the picture like the other assignments' player (video-player.js), so
     they never cover it. Full screen shows only the video's box: there the browser draws them over it. On or off is remembered */
  function captions(v) {
    var vd = document.querySelector('#stage video'), u;
    if (!vd || !v || v.kind !== 'file') return;
    try { u = new URL(v.url, location.href); } catch (e) { return; }
    if (!/\.\w+$/.test(u.pathname)) return;
    u.pathname = u.pathname.replace(/\.\w+$/, '.vtt'); u.hash = '';
    fetch(u.href, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (text) {
      if (!/^\uFEFF?WEBVTT/.test(text) || !vd.isConnected) return;
      var tr = mk('track'), b = mk('button', 'vh-cc', 'CC'), bar = mk('div', 'vh-cap'), on = wanted();
      tr.kind = 'captions'; tr.label = 'English'; tr.srclang = 'en'; tr.src = URL.createObjectURL(new Blob([text], { type: 'text/vtt' }));
      vd.appendChild(tr);
      function wanted() { try { return localStorage.getItem(CAPTIONS) !== 'off'; } catch (e) { return true; } }
      function apply() {
        var mode = !on ? 'disabled' : stageFull() && !T ? 'showing' : 'hidden';   // (his screen keeps the bar, in full screen too)
        if (tr.track.mode !== mode) tr.track.mode = mode;
        if (bar.hidden !== !on) { bar.hidden = !on; size(); }
        b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Captions: on' : 'Captions: off'; b.setAttribute('aria-label', 'Captions');
      }
      function line() { bar.textContent = [].map.call(tr.track.activeCues || [], function (c) { return c.getCueAsHTML ? c.getCueAsHTML().textContent : c.text; }).join(' ').replace(/\s+/g, ' '); }
      b.type = 'button';
      b.addEventListener('click', function (e) { e.stopPropagation(); on = !on; apply(); try { localStorage.setItem(CAPTIONS, on ? 'on' : 'off'); } catch (x) { /* for this visit */ } });
      $('stage').appendChild(b);
      bar.id = 'vhCap'; bar.hidden = true; $('stage').parentNode.insertBefore(bar, $('stage').nextSibling);
      tr.track.addEventListener('cuechange', line);
      apply();
      vd.textTracks.addEventListener('change', function () { var m = tr.track.mode; if (m === 'showing') on = true; else if (m === 'disabled') on = false; apply(); });   // (the video's own menu has it too)
      document.addEventListener('fullscreenchange', function () { if (vd.isConnected) apply(); });
    }).catch(function () { /* no captions this time */ });
  }

  /* Settings > Stop copying: no copying of a question's words, and the questions are covered while the page isn't the one in use (Google Lens). Never
     the video, and never for the teacher */
  var UNCOVER = function () {}, OPENED = '';
  // The class watches together (Donny, 2026-12-30: "i want the question to automatically open on the student screen"): a question that opens is never
  // covered, also when the student clicked somewhere else before. While it is up on the board it isn't covered at all (2026-12-31: a click on another window
  // covered it again, and everybody can read it on the projector anyway). A question they went to on their own is covered as always.
  function onBoard() { return !!S && S.mode === 'live' && !!S.live && S.live.q >= 0 && liveShown === S.live.q; }
  function opensItself(older) {
    if (older || !S || !S.live) return;
    var i = S.live.q, x = i >= 0 && !Q(i).hidden ? S.live.id + ':' + Q(i).id : i >= 0 ? OPENED : '';
    if (x && x !== OPENED) UNCOVER();
    OPENED = x;
  }
  function guards() {
    function card(t) { t = t && t.nodeType !== 1 ? t.parentElement : t; return !!RAW && !RAW.preview && !!t && !!t.closest && !!t.closest('.item') && !t.closest('textarea'); }
    ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function (n) {
      document.addEventListener(n, function (e) {
        if (!RAW || !RAW.blockCopy || !card(e.target)) return;
        e.preventDefault();
        if (n === 'copy' || n === 'cut') toast('Copying is turned off for this assignment. Answer in your own words.');
      }, true);
    });
    var root = document.documentElement, mouse = false, seenAt = 0, blind = false;
    function lens(on) {
      on = on && !!RAW && !!RAW.lensGuard && !RAW.preview && !T && !onBoard();
      if (root.classList.contains('vh-lens') === on) return;
      root.classList.toggle('vh-lens', on);
      if (!on) seenAt = Date.now();
    }
    // "Click here to see it again": that click only uncovers. What is under it (a choice, Check) couldn't be seen yet. The window's focus uncovers a moment before
    document.addEventListener('pointerdown', function () { blind = root.classList.contains('vh-lens') || Date.now() - seenAt < 250; }, true);
    document.addEventListener('click', function (e) {
      if (!blind) return;
      blind = false;
      if (e.detail && e.target.closest && e.target.closest('.item')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    UNCOVER = function () { mouse = false; lens(false); };
    function used() { var a = document.activeElement; return document.hasFocus() || a && a.tagName === 'IFRAME'; }
    window.addEventListener('blur', function () { setTimeout(function () { if (!used()) lens(true); }, 60); });
    window.addEventListener('focus', function () { if (!mouse) lens(false); });
    document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY <= 0) { mouse = true; lens(true); } });
    ['mouseover', 'pointerdown', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { mouse = false; if (used()) lens(false); }, true); });
  }

  /* ---------- more questions after the video (SelfCheckPart2.gs) ---------- */
  // They open once the video is finished, on /pass/test/?a=<id>&part=2. S.turnedIn is here only "the video part is done".
  function MORE() { return RAW && RAW.part2 && RAW.part2.n || 0; }
  function moreWords() { return MORE() === 1 ? 'the last question' : 'the last ' + MORE() + ' questions'; }
  function secondWords(box, meta) {
    var fin = $('finishBtn'), go = S.turnedIn || S.teacher;
    box.classList.toggle('vh-more', !!go);   // it stays when this is closed or locked: only the answers in the video are
    if (fin && !/^Saving/.test(fin.textContent)) { fin.textContent = 'Go on to ' + moreWords(); if (go) fin.disabled = false; }
    meta.textContent = S.teacher ? 'Students go on here once the video is finished. Both parts make one grade.' :
      S.shut ? (go ? 'You finished the video. This assignment is closed.' : 'This assignment closed before you finished the video.') :
      go ? (S.locked ? 'Your answers in the video are locked.' : 'You finished the video. You can still fix answers here.') :
      'When the video is over, go on to ' + moreWords() + '. Both parts make one grade.';
    size();
  }
  function onToSecond() {
    leaving = true;
    try { if (S && !S.teacher && !S.shut) sessionStorage.setItem('ps8-second', JSON.stringify({ a: id, at: now(), m: CP.mark() })); } catch (e) { /* the start screen comes first */ }
    if (window.P && P.pause) try { P.pause(); } catch (e) { /* no video */ }
    toast('Opening ' + moreWords() + '\u2026', 9000);
    location.assign(TEST + '?a=' + id + '&part=2' + location.hash);
  }
  // The teacher's screen for this grade (test-screens.js, the class website's /screens page), when the grade shows. With questions after the video it
  // comes after those instead. Turning in again shows one only when the grade moved to another range.
  function screenAfter() {
    if (!window.SCK_SCREENS || !RAW || !RAW.scr || !S.showGrade || MORE()) return;
    SCK_SCREENS.after({ who: RAW.scr, id: id, att: 1, fresh: true, score: S.grade, outOf: S.maxPoints, line: S.grade + ' / ' + S.maxPoints, words: 'Your Video Check is turned in. Now click Mark as done in Google Classroom.', button: 'Done' });
  }
  // Watched far enough? The server has the last word (scP2Seen)
  function seenAll() { return S.turnedIn || !S.preventSkip || S.mode !== 'self' || Math.max(maxW, S.watched || 0) >= endT() - 2; }
  function finishVideo(was) {
    if (!MORE()) return was();
    if (S.teacher || S.locked || S.turnedIn && !savesRunning() && !unsavedQuestions().length && !LINE.length) return onToSecond();
    if (!seenAll()) return toast('Watch the video to the end first. Then ' + moreWords() + ' open' + (MORE() === 1 ? 's' : '') + '.', 6000);
    var n = countColors().blank;
    if (n && !S.turnedIn) return askConfirm('You still have ' + n + ' unanswered question' + (n === 1 ? '' : 's') + ' in the video. You can come back to ' + (n === 1 ? 'it' : 'them') + ' later. Go on?', window.doFinish, 'Go on');
    window.doFinish();
  }

  /* ---------- one question, for the editor's preview ---------- */
  function one() {
    document.documentElement.classList.add('vh-one');
    var focus = HTMLElement.prototype.focus, tall = 0;   // the teacher is typing in the editor: this frame never takes the cursor until it is clicked
    HTMLElement.prototype.focus = function () {};
    document.addEventListener('pointerdown', function () { HTMLElement.prototype.focus = focus; }, { once: true, capture: true });
    function tell() { var h = Math.min(900, Math.ceil(document.querySelector('.wrap').getBoundingClientRect().height)); if (h === tall) return; tall = h; try { window.parent.postMessage({ sckEmbedH: h }, location.origin); } catch (e) { /* not in a frame */ } }
    function note(text) { window.cpFail(new Error(text)); $('loading').querySelector('button').remove(); }
    window.cpStep(0, 'Loading the question…');
    if (window.ResizeObserver) new ResizeObserver(tell).observe(document.querySelector('.wrap'));
    ASK.getStudentState([], function (st) {
      if (st.needSignIn) return note('Sign in again to see the question.');
      window.S = st;
      var i = place(ONE);
      if (i < 0) return note('Students don\'t get this question in the video. A Video Check asks multiple choice, true or false and written questions that are finished, and shows notes.');
      post('checkWatchShow', { q: ONE, pos: 80000, dur: 80000 }).then(function (r) {
        S.questions[i] = toQ(r.question); S.mode = 'self'; S.locked = false;
        cur = S.answers.slice(); saved = S.checkedAnswers.slice(); draftSaved = S.answers.slice();
        var app = window.clearApp();
        document.title = S.title;
        buildCard(i, app);
        if (Q(i).t != null) app.appendChild(mk('p', 'vh-at', 'The video stops for this at ' + fmt(Q(i).t) + '.')); else app.appendChild(mk('p', 'vh-at', 'This comes after the video.'));
        tell();
      }).catch(function (e) { note(said(e)); });
    }, function (e) { note(said(e)); });
  }

  /* ---------- the internet, other tabs, closing the page, new page code ---------- */
  window.addEventListener('offline', function () { if (S && S.mode !== 'wait' && !T) toast('No internet right now. Your answers are kept here and save when it comes back.', 6000); });
  window.addEventListener('online', function () { wake(); if (S && (LINE.length || PROG) && !busy) flush(); });
  window.addEventListener('storage', function (e) { if (e.key !== 'ps8-tests-pass-v1' || !RAW || away) return; same().catch(function () { /* asked again with the next save */ }); });
  window.addEventListener('pageshow', function (e) { if (e.persisted && CP && CP.mark() !== mark) { leaving = true; location.reload(); } });   // Back, after someone else signed in
  function typedDrafts() {   // a written answer in the middle of being typed goes along as a draft
    if (!S || !S.questions || S.locked || S.mode === 'wait' || EMBED) return;
    S.questions.forEach(function (q, i) { if (typedQ(q) && !q.hidden && answerOf(i) && answerOf(i) !== saved[i] && answerOf(i) !== draftSaved[i] && !pending[i]) push(IDS[i], answerOf(i), true, null); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden || !RAW || RAW.preview || T || away) return; typedDrafts(); if (S && S.mode === 'self' && !PROG) saveProgressNow(); keep(); flush(); });
  window.addEventListener('pagehide', function () {
    if (!RAW || RAW.preview || T || away || !S || S.mode === 'wait' || EMBED) return;
    typedDrafts(); keep();
    if ((LINE.length || wNow() > progSaved + 0.5) && !HALT && (CP.oneLink || CP.mark() === mark)) CP.leave('checkWatchSave', Object.assign({ id: id }, RAW.grace ? { grace: RAW.grace } : {}, body(LINE, false)));
  });
  // Before the page's own (this file comes first). No "Leave site?" box when it is this page that goes on; one more reason for it: a checked answer that waits
  window.addEventListener('beforeunload', function (e) {
    if (leaving || away || EMBED) { e.stopImmediatePropagation(); return; }
    if (S && !S.teacher && LINE.some(function (x) { return !x.d; })) { e.preventDefault(); e.returnValue = ''; }
  });

  // New code (like NEW CODE in self-check-test.js): the build stamps the page's files in /pass/test/version.json. An open page loads itself again only while a
  // class waits, before the video was started, or long after it ended: never in a video or a live lesson, and never with something that isn't saved
  var verMine = '', verWant = false, touched = now(), played = false;
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (n) { document.addEventListener(n, function () { touched = now(); }, { capture: true, passive: true }); });
  function quiet() {
    var still = now() - touched;
    if (!S || T || S.mode === 'live' || LINE.length || busy || PROG || DONE || window.cpCardOpen || away || !$('confirmBox').hidden) return false;
    if (S.mode === 'wait') return still > 4000;
    if (Object.keys(typedNow()).length || S.teacher && KEEP || openQ >= 0 || !P || P.state() === 'playing' || P.state() === 'buffering') return false;
    return !played ? still > 60000 : reachedEnd && maxW <= progSaved + 1 && still > 300000;
  }
  function verAsk() {
    fetch(TEST + 'version.json?t=' + now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var v = j && typeof j.v === 'string' ? j.v : '';
      if (v && !verMine) verMine = v; else if (v && v !== verMine) verWant = true;
    }, function () { /* no internet right now: asked again later */ });
  }
  if (!EMBED) {
    verAsk(); setInterval(verAsk, 180000);
    setInterval(function () { if (window.P && P.state && P.state() === 'playing') played = true; if (verWant && quiet()) { leaving = true; location.reload(); } }, 1000);
  }
})();

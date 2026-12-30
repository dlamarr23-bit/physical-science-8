/* THE LIVE LESSON'S HOST (2026-12-29, DESIGN-live-lesson.md). /pass/test/lesson/?a=<id> is the old Live Lesson's own student page (live-lesson/Index.html)
   and /pass/test/lesson/teacher/?a=<id>&mode=remote or board its Teacher.html, put here by scripts/test-lesson.js, so they look and work the way everyone
   knows them. This file stands where those pages talked to a lesson's Google Sheet, and turns that into this program's requests (SelfCheckLesson.gs).
   WHAT IS SENT: LINE has every answer the server hasn't confirmed, each with a count k that only goes up. Every save carries all of them, so one that got
   lost is there again, and the same one twice changes nothing. They are also on the device until they are saved, under this student's own key (never a name).
   THE LESSON: his remote tells the class's room each move, and the room tells every page at once. Google is asked now and then in case the room is away.
   PICTURES come from Google's picture address, are kept on the device, and only when that address doesn't answer from the program itself. */
(function () {
  'use strict';
  var CP = window.IS8ClassPass, TEST = '/pass/test/', HANDED = 'ps8-lesson-open', KEPT = 'livelesson-pending:ps8:', KEPT_DAYS = 14, DIED = 'missing notlesson changed bad period slides deck setup'.split(' ');
  var id = (/[?&]a=([a-z0-9]{4,20})\b/.exec(location.search) || [])[1] || '', TEACH = /\/lesson\/teacher\//.test(location.pathname), leaving = false;
  if (!id) { location.replace('/404.html'); return; }
  var SHOW = /[?&]show=1\b/.test(location.search) && window.parent !== window;   // one slide on his Questions tab (assets/lesson-views.js)
  function $(x) { return document.getElementById(x); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function now() { return Date.now(); }
  function rnd(ms) { return Math.floor(Math.random() * ms); }
  function go(url) { leaving = true; location.replace(url); }
  function again() { leaving = true; location.reload(); }
  function goTest() { go(TEST + location.search + location.hash); }
  window.addEventListener('beforeunload', function (e) { if (leaving) e.stopImmediatePropagation(); });   // on purpose: what isn't saved is on the device

  /* ---------- the names the student page has from its Class Pass block ---------- */
  window.CP_SITE = true;
  window.cpIsSignInError = function (err) { return !!err && err.code === 'signin'; };
  window.cpTakeState = function () { return null; };
  window.cpNeedSignIn = function () { return false; };
  window.cpSignOut = function () { leaving = true; CP.signOut(); };
  window.cpStep = function (n, text) {
    var ld = $('loading'); ld.hidden = false; ld.textContent = '';
    ld.appendChild(mk('div', null, text)); var bar = mk('div', 'lh-bar'); bar.appendChild(mk('span')); ld.appendChild(bar);
    clearTimeout(slowT); slowT = setTimeout(function () { if (!ld.hidden && bar.isConnected) { ld.appendChild(mk('p', null, 'Still working. This can take a moment.')); ld.appendChild(againBtn()); } }, 15000);
  };
  var slowT = 0, openT = 0;
  function againBtn() { var b = mk('button', 'lh-again', 'Try again'); b.type = 'button'; b.onclick = again; return b; }
  window.cpStatus = function (text) { var ld = $('loading'); clearTimeout(slowT); ld.hidden = false; ld.textContent = ''; ld.appendChild(mk('div', null, text)); ld.appendChild(againBtn()); };

  /* ---------- signing in ---------- */
  function signSpot(box, words, after) {
    var spot = mk('div', 'lh-spot'), msg = mk('p', 'cp-msg'); msg.setAttribute('role', 'status');
    if (CP.oneLink) { box.appendChild(mk('p', null, 'This link stopped working. Ask your teacher for a new one.')); return; }
    box.appendChild(mk('p', null, words)); box.appendChild(spot); box.appendChild(msg);
    spot.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.tp-google')) { leaving = true; setTimeout(function () { leaving = false; }, 8000); } }, true);
    CP.signInButton(spot, msg, after);
  }
  window.cpCard = function (box, info) { signSpot(box, info.again ? 'Your sign-in ran out. Sign in again to open your lesson.' : 'Sign in with Class Pass so your answers save and go to your teacher.', again); };
  var card = null, away = false;
  function over(title) { var back = mk('div', 'lh-over'), c = mk('div', 'lh-card'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-label', title); c.appendChild(mk('h2', null, title)); back.appendChild(c); document.body.appendChild(back); card = back; return c; }
  function signedOut() {
    if (card || away) return;
    keep();
    signSpot(over('You were signed out'), TEACH ? 'Your sign-in ran out. Sign in again to go on.' : 'Your answers are safe on this device. Sign in again and keep going.', function () {
      if (TEACH || JSON.stringify(CP.who().user || {}) !== child) { again(); return; }
      mark = CP.mark(); card.remove(); card = null; fails = 0; flush();
    });
  }
  // One browser, one sign-in: when someone else signed in (another tab of a shared Chromebook), this page never sends this student's answers as theirs
  var mark = '', child = '';
  function remember() { mark = CP.mark(); child = JSON.stringify(CP.who().user || {}); }
  function sameOne() {
    if (!mark || CP.oneLink || !CP.mark() || CP.mark() === mark) return true;
    if (JSON.stringify(CP.who().user || {}) === child) { mark = CP.mark(); return true; }
    if (!away) { keep(); away = true; if (card) card.remove(); var c = over('Someone else signed in'); c.appendChild(mk('p', null, 'Another person signed in on this computer, so this page stopped. Answers that aren\'t saved yet are kept here for the one who typed them.')); c.appendChild(againBtn()).textContent = 'Open it for ' + ((CP.who().user || {}).first || 'them'); }
    return false;
  }

  /* ---------- requests ---------- */
  function fault(r) {
    var no = !!r && (r.error === 'signin' || r.error === 'closed' || r.error === 'wait' || r.error === 'over' || r.error === 'Not found.' || DIED.indexOf(r.error) !== -1), limit = !!r && /a lot/.test(r.message || '');
    var e = new Error((!no ? 'BUSY: ' : r.error === 'closed' ? 'CLOSED: ' : r.error === 'wait' ? 'NOT OPEN: ' : '') + (r && r.message || 'The class website didn\'t answer. Try again in a minute.'));
    e.code = no ? r.error : 'busy'; e.again = !no; e.limit = limit; return e;
  }
  function offline() { var e = new Error('NETWORK: ' + (navigator.onLine === false ? 'No internet right now. Check the Wi-Fi.' : 'The class website didn\'t answer. Try again in a minute.')); e.code = 'net'; e.again = true; return e; }
  function post(action, data, once) {
    if (!sameOne()) return new Promise(function () {});
    return new Promise(function (ok, no) {
      var t = setTimeout(function () { no(offline()); }, 45000);
      CP.send(action, Object.assign({ id: id }, data), once).then(function (r) { clearTimeout(t); if (r && r.ok) ok(r); else no(fault(r)); }, function () { clearTimeout(t); no(offline()); });
    });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ---------- pictures: { id, v, u } ---------- */
  var PV = {}, NOCORS = false, picBusy = {}, picLine = [], picRuns = 0;
  function slides() { return TEACH ? window.T && T.slides || [] : window.S && S.slides || []; }
  function shownId() { var s = null; try { s = TEACH ? window.curSlide() : S && S.slides ? S.slides[AT] : null; } catch (e) { s = null; } return s ? s.id : ''; }
  function sweep(list) { (list || []).forEach(function (s) { if (PICS[s.id] && PV[s.id] !== s.v) delete PICS[s.id]; }); }   // he changed the deck: a new picture
  function viaFetch(u) {
    if (NOCORS) return Promise.reject(new Error('cors'));
    return fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (!b || !/^image\//.test(b.type) || !b.size) throw new Error('none'); return b; });
  }
  function viaImage(u) { return new Promise(function (ok, no) { var i = new Image(), t = setTimeout(no, 20000); i.referrerPolicy = 'no-referrer'; i.onload = function () { clearTimeout(t); ok(u); }; i.onerror = function () { clearTimeout(t); no(new Error('none')); }; i.src = u; }); }
  function dataBlob(d) { var m = /^data:([^;]+);base64,(.*)$/.exec(d || ''); return m ? window.picBlob({ mime: m[1], data: m[2] }) : null; }
  function viaServer(o) { return post('checkLessonPics', o).then(function (r) { return r.got || {}; }); }
  // A picture's bytes (what lies on top of a GIF needs them), its address as the way out for an ordinary one
  function onePic(s) {
    return viaFetch(s.u).catch(function () {
      return viaImage(s.u).then(function (u) { NOCORS = true; return u; }, function () { return viaServer({ slides: [s.id] }).then(function (g) { var b = dataBlob(g[s.id]); if (!b) throw new Error('none'); return b; }); });
    });
  }
  function gotPic(s, x) {
    PICS[s.id] = typeof x === 'string' ? x : URL.createObjectURL(x); PV[s.id] = s.v;
    if (typeof x !== 'string') window.picsToDevice([{ s: s, b: x }]);
    paint(s.id);
  }
  var paintT = 0;
  function paint(sid) {
    if (TEACH) { clearTimeout(paintT); paintT = setTimeout(window.draw, sid === shownId() ? 0 : 400); return; }
    if (S && S.slides && sid === shownId() && !window.quickOn()) { var img = document.querySelector('.sl img.pic'), w = document.querySelector('.sl > .wait'); if (!img && w) { img = mk('img', 'pic'); img.alt = window.slide().prompt || 'Slide ' + window.slide().n; img.src = PICS[sid]; w.replaceWith(img); } else if (!img) window.showSlide(); }
  }
  // Two at a time, the slide on screen and the next one first, the rest slowly: a whole class asks for the same ones through one school connection
  function loadPics(ids) {
    var by = {}; slides().forEach(function (s) { by[s.id] = s; });
    var list = ids.map(function (i) { return by[i]; }).filter(function (s) { return s && s.u && !s.locked && !PICS[s.id] && !picBusy[s.id]; });
    if (!list.length) return;
    list.forEach(function (s) { picBusy[s.id] = true; });
    window.picsFromDevice(list, function (got) {
      list.forEach(function (s) { if (got[s.id]) { PICS[s.id] = URL.createObjectURL(got[s.id]); PV[s.id] = s.v; delete picBusy[s.id]; paint(s.id); } else picLine.push(s); });
      for (var i = 0; i < 2; i++) nextPic();
    });
  }
  function nextPic() {
    if (picRuns > 1 || !picLine.length) return;
    var all = slides(), at = all.map(function (s) { return s.id; }).indexOf(shownId());
    function far(s) { var i = all.map(function (x) { return x.id; }).indexOf(s.id); return i < at ? 1000 + at - i : i - at; }
    picLine.sort(function (a, b) { return far(a) - far(b); });
    var s = picLine.shift(), calm = far(s) > 1;
    picRuns++;
    onePic(s).then(function (x) { gotPic(s, x); }, function () { s.miss = (s.miss || 0) + 1; setTimeout(function () { delete picBusy[s.id]; loadPics([s.id]); }, Math.min(60000, 4000 * s.miss) + rnd(3000)); }).then(function () {
      if (PICS[s.id]) delete picBusy[s.id];
      return calm && !TEACH ? wait(300 + rnd(500)) : null;
    }).then(function () { picRuns--; nextPic(); });
  }
  function media(keys, ok, fail) {   // one moving picture, the way the page wants it
    var key = keys[0], m = null;
    slides().forEach(function (s) { (s.fx && s.fx.media || []).forEach(function (x) { if (x.key === key) m = x; }); });
    if (!m) return fail(new Error('none'));
    viaFetch(m.u).catch(function () { return viaServer({ keys: [key] }).then(function (g) { return dataBlob(g[key]); }); }).then(function (b) { var o = {}; if (b) o[key] = { blob: b }; ok({ media: o }); }, fail);
  }
  function pictures() {   // the page's own functions for them
    var was = window.picBlob;
    window.picBlob = function (p) { return p.blob || was(p); };
    window.loadPictures = function (ids) { loadPics(ids); };
    window.fetchPictures = function (ids) { loadPics(ids); };
  }

  /* ---------- SHOW: how one slide looks, inside his Questions tab ----------
     The page around it (this website only) hands over the lesson and says which slide. Nothing is asked of Google but a picture, and nothing is ever saved. */
  function shows(draw) {
    pictures();
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || e.source !== window.parent || !e.data || !e.data.lsShow) return;
      sweep(e.data.lsShow.slides); draw(e.data.lsShow); window.parent.postMessage({ ls: 'drawn' }, location.origin);
    });
    document.addEventListener('keydown', function (e) { if ((e.key === 'Escape' || /^Arrow(Left|Right)$/.test(e.key)) && !/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName || '')) window.parent.postMessage({ ls: 'key', key: e.key }, location.origin); });
    window.parent.postMessage({ ls: 'ready' }, location.origin);
  }
  function showStudent() {
    window.cpRun = function (fn, a, ok, fail) {
      if (fn === 'getSlideMedia') return media(a[0], ok, fail);
      if (fn === 'saveAnswer') { var s = S.slides[window.idxOf(a[0])]; setTimeout(function () { ok(window.cpAnswerCounts(s && s.mark, a[1])); }, 0); }
    };
    shows(function (d) {
      window.cpTakeState = function () { return { mode: 'live', title: d.title, ratio: d.ratio, name: 'A student', email: 'show', period: '', via: '', slides: d.slides, answers: {}, counts: {}, why: {}, notes: {}, live: { id: 'show', n: 1, cur: d.at, slide: d.at, opened: [d.at], lock: false, quick: null, room: '' } }; };
      window.SAVE = {}; window.studentBoot();
    });
  }
  function showBoard() {
    try { if (window.CH) CH.close(); } catch (e) { /* none */ } window.CH = null;   // a lesson he really teaches in this browser never moves it
    window.api = function (fn, keys) { return new Promise(function (ok, no) { if (fn === 'teacherMedia') media(keys, ok, no); }); };
    window.periodName = function () { return 'Your class'; };
    shows(function (d) {
      window.T = { title: d.title, slides: d.slides, periods: [], closed: false, live: { id: 'show', n: 1, period: '', cur: d.at, opened: [d.at], lock: false, show: false, names: false, key: false, quick: null } };
      window.ST = null; window.setRatio(d.ratio); loadPics([d.at]); window.draw();
    });
  }

  /* ---------- the room ---------- */
  var RM = null;
  function roomOk() { return !!(RM && RM.up && RM.host); }
  function room(url, key, hear) {   // key: only his remote has it
    if (RM && RM.url === url && RM.key === key) return;
    roomStop();
    if (!url || !window.WebSocket || !/^wss:\/\/|^ws:\/\/(127\.0\.0\.1|localhost)[:\/]/.test(url)) return;
    RM = { url: url, key: key, hear: hear, up: false, host: false, tries: 0, t: 0, ws: null }; connect(RM);
  }
  function roomStop() { var r = RM; RM = null; if (r) { clearTimeout(r.t); clearInterval(r.beat); if (r.ws) { r.ws.onclose = r.ws.onmessage = r.ws.onopen = null; try { r.ws.close(); } catch (e) { /* closing */ } } } }
  function connect(r) {
    var ws, heard = now(), asked = 0;
    function lost() {
      if (RM !== r || r.ws !== ws) return;
      clearInterval(r.beat); r.up = r.host = false; r.ws = null; r.tries++;
      r.t = setTimeout(function () { connect(r); }, Math.min(30000, 600 * Math.pow(2, Math.min(6, r.tries - 1))) + rnd(1500));
      r.hear({ t: 'away' });
    }
    try { ws = r.ws = new WebSocket(r.url + (r.key ? '?host=' + encodeURIComponent(r.key) : '')); } catch (e) { return lost(); }
    ws.onopen = function () { if (RM !== r) return; r.up = true; r.tries = 0; heard = now(); asked = 0; if (r.key) r.hear({ t: 'up' }); };
    ws.onclose = lost;
    ws.onmessage = function (e) {
      heard = now(); var m = null; if (RM !== r) return;
      try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'state' || m.t === 'host') r.host = m.t === 'host' ? !!m.on : !!m.host;
      if (m.t === 'error') { r.up = false; return; }
      r.hear(m);
    };
    // A connection can be half dead (Wi-Fi that changed hands): it is asked for a sign of life, and let go when none comes
    clearInterval(r.beat);
    r.beat = setInterval(function () {
      if (asked > heard && now() - asked > 4000 || ws.readyState === 0 && now() - heard > 15000) { ws.onclose = null; try { ws.close(); } catch (e) { /* gone */ } lost(); return; }
      if (ws.readyState === 1 && !(asked > heard)) { asked = now(); try { ws.send('ping'); } catch (e) { /* closing */ } }
    }, 7000);
  }

  /* ====================== the student's page ====================== */
  var RAW = null, OFF = 0, KNOWN = {}, KEEP = {}, TAB = now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  function nextK(q) { var k = Math.ceil(Math.max(now() + OFF, (KNOWN[q] || 0) + 1)); KNOWN[q] = k; return k; }

  /* kept on the device */
  function hash(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = a * 33 ^ s.charCodeAt(i); b = b * 31 ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function shelf() { return KEPT + id + ':' + hash(String(RAW.email).toLowerCase() + '|' + id) + ':'; }
  function keep() {
    if (TEACH || !RAW || RAW.teacher || away) return;
    try {
      var list = LINE.filter(function (e) { return !/^quick:/.test(e.q); }).map(function (e) { return { q: e.q, a: e.a, k: e.k }; });
      if (list.length) localStorage.setItem(shelf() + TAB, JSON.stringify(list)); else localStorage.removeItem(shelf() + TAB);
    } catch (e) { /* a private window keeps nothing */ }
  }
  function gather() {
    if (RAW.teacher) return;
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf(KEPT) === 0; }).forEach(function (k) {
        if (!(now() - parseInt(k.split(':').pop(), 36) < KEPT_DAYS * 86400000)) { localStorage.removeItem(k); return; }
        if (k.indexOf(shelf()) !== 0 || k === shelf() + TAB) return;
        (JSON.parse(localStorage.getItem(k) || '[]') || []).forEach(function (e) { var had = LINE.filter(function (x) { return x.q === e.q; })[0]; if (!had) LINE.push({ q: e.q, a: e.a, k: e.k, cb: [] }); else if (e.k > had.k) { had.a = e.a; had.k = e.k; } });
        localStorage.removeItem(k);
      });
    } catch (e) { /* the same */ }
  }

  /* opening */
  function open(st) {
    if (RAW && RAW.email !== st.email) LINE = [];
    RAW = st; if (st.now) OFF = st.now - now();
    remember(); ENDED = false;
    st.via = st.teacher || CP.oneLink ? '' : 'code';
    if (st.teacher) st.name = 'Teacher preview';
    if (st.mode === 'wait') { roomStop(); return st; }
    gather(); sweep(st.slides);
    Object.keys(st.k || {}).forEach(function (q) { KNOWN[q] = Math.max(KNOWN[q] || 0, st.k[q]); });
    LINE = LINE.filter(function (e) { KNOWN[e.q] = Math.max(KNOWN[e.q] || 0, e.k); return true; });
    LINE.forEach(function (e) {   // typed here and not saved yet: it stays on the page
      var s = st.slides.filter(function (x) { return x.id === e.q; })[0];
      if (s && !(st.k[e.q] >= e.k)) { st.answers[e.q] = e.a; st.counts[e.q] = window.cpAnswerCounts(s.mark, e.a).ok; }
    });
    if (st.mode === 'live') { SEEN = { l: st.live.id, n: st.live.n || 0 }; room(st.live.room, '', heard); clock(st.live.id); } else roomStop();
    if (LINE.length) setTimeout(flush, 500 + rnd(2500));
    return st;
  }
  function handed() {   // what /pass/test/ asked for a moment ago (self-check.js, playLesson): used once, and only with the same sign-in
    var h = null;
    try { h = JSON.parse(sessionStorage.getItem(HANDED) || 'null'); sessionStorage.removeItem(HANDED); } catch (e) { h = null; }
    return h && h.a === id && h.m === CP.mark() && now() - h.at >= 0 && now() - h.at < 60000 && h.s && h.s.mode ? h.s : null;
  }

  /* time on the lesson: this page's seconds on screen, always sent as a total. A reload goes on counting */
  var CLK = { l: '', pg: '', s: 0 }, tickAt = 0;
  function clock(l) {
    if (CLK.l === l) return;
    var h = null; try { h = JSON.parse(sessionStorage.getItem('ps8-lesson-clock') || 'null'); } catch (e) { h = null; }
    CLK = h && h.l === l ? h : { l: l, pg: Math.random().toString(36).slice(2, 10), s: 0 }; tickAt = now();
  }
  setInterval(function () {
    var t = now(), d = (t - tickAt) / 1000; tickAt = t;
    if (TEACH || SHOW || !window.S || S.mode !== 'live' || document.visibilityState !== 'visible') return;
    CLK.s += Math.min(5, Math.max(0, d));
    try { sessionStorage.setItem('ps8-lesson-clock', JSON.stringify(CLK)); } catch (e) { /* only until a reload */ }
  }, 1000);
  function here(o) { if (S && S.mode === 'live') { o.live = CLK.l; o.pg = CLK.pg; o.secs = Math.round(CLK.s); o.vis = document.visibilityState === 'visible'; } return o; }

  /* saving */
  var LINE = [], DONE = null, busy = false, fails = 0, sentAt = 0, flushT = 0, since = 0, pill = null;
  function push(q, a, cb) {
    var e = LINE.filter(function (x) { return x.q === q; })[0];
    if (!e) LINE.push(e = { q: q, cb: [] });
    e.a = JSON.parse(JSON.stringify(a == null ? '' : a)); e.k = nextK(q); if (cb) e.cb.push(cb);
    keep();
  }
  function flush() {
    clearTimeout(flushT);
    if (busy || !window.S || S.mode === 'wait' || away || card || !LINE.length && !DONE) return;
    var ms = sentAt + (fails ? [5000, 15000, 30000, 60000][Math.min(3, fails - 1)] : DONE ? 0 : S.mode === 'live' ? 7000 : 3000) - now();   // a whole class writes at the same moment
    if (ms > 0) { flushT = setTimeout(flush, ms + rnd(fails ? 2000 : 300)); return; }
    var list = LINE.slice(), ks = list.map(function (e) { return e.k; }), done = DONE, b = here({ list: list.map(function (e) { return { q: e.q, a: e.a, k: e.k }; }) });
    if (done) b.done = true;
    if (S.teacher) b.kept = KEEP;
    busy = true; sentAt = now();
    post('checkLessonSave', b).then(function (r) { busy = false; got(r, list, ks, done); }, function (e) { busy = false; missed(e, list, done); });
  }
  function has(r, k, q) { return (r[k] || []).indexOf(q) !== -1; }
  function got(r, list, ks, done) {
    fails = 0; since = 0; say('');
    if (r.now) OFF = r.now - now();
    if (r.rec) KEEP = r.rec;
    if (r.grade != null) S.grade = r.grade;
    Object.keys(r.open || {}).forEach(function (s) { swapSlide(r.open[s]); });
    var why = r.why || {}, mine = false;
    list.forEach(function (e, i) {
      var qk = r.quick === e.q, out = has(r, 'closed', e.q) || has(r, 'locked', e.q) ? r.message || 'This lesson is closed.' : has(r, 'big', e.q) ? 'Your drawing is too big to save. Erase some of it.' : has(r, 'dropped', e.q) || has(r, 'over', e.q) ? 'That question isn\'t in the lesson any more.' : '';
      if (!out && !qk && !has(r, 'kept', e.q)) return;   // not yet (his next slide got here before Google knew): it goes again
      if (e.k === ks[i]) LINE = LINE.filter(function (x) { return x !== e; });
      else if (!out) return;   // changed meanwhile: that one goes next
      if (!out && !qk && !e.cb.length) { S.counts[e.q] = !!(r.counts || {})[e.q]; S.why[e.q] = why[e.q] || ''; mine = true; }   // kept on the device from before
      e.cb.splice(0).forEach(function (c) { if (out) c.no(new Error((has(r, 'big', e.q) ? 'DRAWFULL: ' : 'CLOSED: ') + out)); else c.ok({ ok: !!(r.counts || {})[e.q], why: why[e.q] || '', grade: r.grade }); });
    });
    keep(); if (mine && S.slides) { window.drawFoot(); window.drawNavMarks(); }
    if (done && r.turnedIn) { DONE = null; done.ok({ turnedIn: r.turnedIn, grade: r.grade, locked: !!r.lock }); }
    if (r.mode && r.mode !== S.mode && S.mode !== 'closed' && !LINE.length && r.mode !== 'wait') ASKED = 0;   // the lesson began or ended: asked at the next look
    flush();
  }
  function missed(e, list, done) {
    fails++; since = since || now();
    if (e.code === 'signin') { signedOut(); return; }
    if (e.code === 'notlesson') { keep(); goTest(); return; }
    if (e.code === 'wait') { keep(); window.stopTimers(); window.studentBoot(); return; }
    if (done && fails > 2) { DONE = null; done.no(e); }
    if (now() - since > 20000 || e.code === 'missing') say(e.code === 'missing' ? 'This lesson isn\'t on your list right now. Your answers are kept on this device. Tell your teacher.' : 'Your answers aren\'t saved yet. They are kept on this device and save by themselves.');
    flush();
  }
  function say(text) {
    if (!text) { if (pill) pill.remove(); pill = null; return; }
    if (pill) { pill.firstChild.textContent = text; return; }
    pill = mk('div', 'lh-pill'); pill.setAttribute('role', 'status'); pill.appendChild(mk('span', null, text));
    var x = mk('button', null, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close this message'); x.onclick = function () { pill.hidden = true; }; pill.appendChild(x); document.body.appendChild(pill);
  }
  window.addEventListener('online', function () { fails = 0; sentAt = 0; flush(); });
  window.addEventListener('pagehide', function () { keep(); if (!TEACH && window.S && S.mode === 'live' && LINE.length && !away && !card) CP.leave('checkLessonSave', here({ id: id, list: LINE.map(function (e) { return { q: e.q, a: e.a, k: e.k }; }) })); });

  /* following the lesson */
  var SEEN = { l: '', n: 0 }, ASKED = 0, ENDED = false, LOW = 0;
  function swapSlide(s) {   // an answer slide opened: its words and picture
    var i = s ? window.idxOf(s.id) : -1; if (i < 0) return;
    var shut = S.slides[i].locked; S.slides[i] = s; sweep([s]); loadPics([s.id]);
    if (!shut) return;
    if (i === AT && !window.quickOn()) window.showSlide(); else window.drawNavMarks();
  }
  function follow(L, slide, google) {
    if (!L || !window.S || S.mode !== 'live' || L.id !== SEEN.l) return;
    if ((L.n || 0) < SEEN.n && !(google && !roomOk() && ++LOW > 3)) return;   // older than what the page shows
    LOW = 0; SEEN.n = L.n || 0; L.room = S.live.room;
    if (slide) swapSlide(slide);
    window.followLive(L);
  }
  function heard(m) {
    if (m.t === 'end') { ENDED = true; return; }
    if (m.t === 'away') { ASKED = 0; return; }
    if ((m.t === 'open' || m.t === 'state' && m.host) && m.question && m.question.id) follow(m.question, m.question.slide, false);
    if (m.t === 'state' && m.ended) ENDED = true;
  }
  var ASK = {
    getStudentState: function (a, ok, fail) {
      clearTimeout(openT);
      CP.ready(function (s) {
        if (!s.signedIn) return ok({ needSignIn: true, title: 'Live Lesson' });
        var had = handed(); if (had) return ok(open(had));
        CP.send('checkOpen', { id: id }).then(function (r) {
          if (r && r.lesson) return RAW && RAW.email !== r.lesson.email && LINE.length ? sameOne() && ok(open(r.lesson)) : ok(open(r.lesson));
          if (r && r.error === 'signin') return ok({ needSignIn: true, title: 'Live Lesson', again: true });
          if (r && r.items) return goTest();   // not a Live Lesson (any more)
          var e = fault(r); if (e.again) openT = setTimeout(window.studentBoot, 8000 + rnd(6000)); fail(e);
        }, function () { openT = setTimeout(window.studentBoot, 8000 + rnd(6000)); fail(offline()); });
      });
    },
    saveAnswer: function (a, ok, fail) { push(a[0], a[1], { ok: ok, no: fail }); flush(); },
    turnIn: function (a, ok, fail) { DONE = { ok: ok, no: fail }; flush(); },
    signOut: function (a, ok) { keep(); ok(); },
    getSlideMedia: function (a, ok, fail) { media(a[0], ok, fail); },
    livePoll: function (a, ok, fail) {
      var st = S, live = S.mode === 'live';
      if (S.teacher) { setTimeout(function () { if (S === st) ok({ on: false, closed: false }); }, 60000); return; }
      if (ENDED) { setTimeout(function () { ENDED = false; if (S === st) ok({ on: false }); }, rnd(9000)); return; }   // not the whole class in the same second
      if (live && roomOk() && now() - ASKED < 25000 || live && busy) { setTimeout(function () { ok(null); }, 0); return; }
      ASKED = now() + rnd(6000);
      post('checkLessonPoll', here({})).then(function (r) {
        if (S !== st) return;
        if (r.on && live) { var l = r.live; r.live = null; if (l.id !== SEEN.l) return window.studentBoot(); follow(l, r.slide, true); r.live = S.live; }
        else if (r.on || S.mode === 'wait' && r.open) { setTimeout(function () { if (S === st) ok(r); }, rnd(4000)); return; }
        r.closed = r.closed && !r.open || S.mode === 'closed' && r.closed;
        ok(r);
      }, function (e) { if (S !== st) return; ASKED = 0; if (e.code === 'signin') { signedOut(); setTimeout(function () { fail(offline()); }, 5000); return; } fail(e); });
    }
  };
  window.cpRun = function (fn, args, ok, fail) { (ASK[fn] || function (a, y, n) { n(new Error('Unknown request.')); })(args || [], ok || function () {}, fail || function () {}); };

  window.cpAppBoot = function (start) {
    if (!CP) { window.cpStatus('Class Pass did not load. Reload the page to try again.'); return; }
    if (SHOW) { showStudent(); return; }
    pictures();
    window.signedOutMidway = signedOut;
    // Every poll in the live lesson draws nothing by itself: the room and follow() do
    CP.ready(function (s) {
      if (s.signedIn && CP.isTeacher() && /[?&]mode=(remote|board)\b/.test(location.search)) { go(TEST + 'lesson/teacher/' + location.search); return; }
      start();
    });
  };

  /* ====================== his remote and the board ====================== */
  var N = 0, SIG = '', TURN = Promise.resolve();
  function sigOf(l) { return JSON.stringify([l.id, l.cur, !!l.lock, !!l.show, !!l.names, !!l.key, l.quick ? l.quick.id : '']); }
  function tell(force) {   // to the room: how the lesson stands on this remote
    if (BOARD || !T || !T.live || !RM || !RM.key) return;
    var l = T.live, sig = sigOf(l), i = l.quick ? 0 : Math.max(0, window.idxOf(l.cur)), s = l.quick ? null : window.slideOf(l.cur);
    if (sig === SIG && !force) return;
    if (sig !== SIG) N = l.n > N ? l.n : SIG ? N + 1 : N;
    SIG = sig;
    if (!RM.up || !RM.ws) return;
    var k = l.quick, m = { t: 'open', q: i, question: { id: l.id, n: N, cur: l.cur, slide: s && s.open || undefined, opened: l.opened, lock: !!l.lock, show: !!l.show, names: !!l.names, key: !!l.key, quick: k ? { id: k.id, t: k.t, prompt: k.prompt, o: k.o || [], m: !!k.m } : null } };
    try { RM.ws.send(JSON.stringify(m)); } catch (e) { /* told when it is back */ }
  }
  function boardHears(m) {
    var q = m.question, l = window.T && T.live;
    if (m.t === 'end' && l) { window.reloadState(); return; }
    if (m.t !== 'open' && !(m.t === 'state' && m.host) || !q || !l || q.id !== l.id || q.n < (l.n || 0)) return;
    var moved = l.cur !== q.cur;
    T.live = Object.assign({}, l, { n: q.n, cur: q.cur, opened: q.opened, lock: q.lock, show: q.show, names: q.names, key: q.key, quick: q.quick });
    window.holdLive(); if (moved) window.ST = null; window.draw();
  }
  function state(r) {
    if (r.live && r.live.n > N) N = r.live.n;
    sweep(r.slides); r.execUrl = 'here';
    if (r.live && r.room) { if (BOARD) room(r.room.url, '', boardHears); else room(r.room.url, r.room.key, function (m) { if (m.t === 'up') tell(true); }); } else roomStop();
    if (r.live && !SIG) SIG = sigOf(r.live); else if (!r.live) { SIG = ''; N = 0; }
    return r;
  }
  function full() { return post('checkLessonState', {}).then(state); }
  // What moves the class goes out one at a time and in order, and is sent until Google has it, unless he has gone on meanwhile
  var MOVES = 0;
  function move(action, data, still) {
    var l = T.live && T.live.id, n = 0, me = ++MOVES; data.live = l;
    var p = TURN.then(function go() {
      if (!T.live || T.live.id !== l) return new Promise(function () {});
      if (still && !still()) return T.live;
      return post(action, data, true).then(function (r) { if (r.live.n > N) N = r.live.n; return me === MOVES ? r.live : T.live; }, function (e) {   // (he has clicked on since: what this remote shows is newer than that answer)
        if (e.code === 'over') { window.reloadState(); return new Promise(function () {}); }
        if (!e.again) throw e;
        if (++n === 3) window.toast('Google is slow right now. Still trying...', 5000);
        return wait(Math.min(8000, 800 * n) + rnd(400)).then(go);
      });
    });
    TURN = Promise.race([p.then(function () {}, function () {}), wait(60000)]);
    return p;
  }
  var TELL = {
    getTeacherState: full,
    moreClasses: function () { return Promise.resolve({ classes: [] }); },   // (every class it is assigned to is on the list already)
    liveStart: function (p) { return post('checkLessonStart', { period: p }); },
    liveGo: function (s) { return move('checkLessonGo', { slide: s }, function () { return T.live.cur === s; }); },
    liveSet: function (o) { return move('checkLessonSet', { set: o }); },
    liveQuick: function (q) { return move('checkLessonQuick', { quick: q || null }); },
    liveStatus: function () { return TURN.then(function () { return post('checkLessonStatus', {}); }); },   // (after what he clicked)
    liveStar: function (k, on) { return post('checkLessonStar', { code: k, on: !!on }); },
    liveEnd: function () {
      return post('checkLessonEnd', { live: T.live && T.live.id }).then(function () { if (RM && RM.key && RM.ws) try { RM.ws.send('{"t":"end"}'); } catch (e) { /* they hear it from Google */ } roomStop(); return full(); });
    },
    sendNote: function (k, s, text) { return post('checkLessonNote', { code: k, slide: s, text: text }); },
    teacherAnswers: function (s, p) { return post('checkLessonAnswers', p ? { slide: s, period: p } : { slide: s }); },
    teacherMedia: function (keys) { return new Promise(function (ok, no) { media(keys, ok, no); }); },
    setPeriodOpen: function (p, on) { return post('checkLessonClass', { period: p, open: !!on }).then(function (r) { return r.periods; }); },
    setClosed: function (on) { return post('checkEdit', { ids: [id], set: { open: !on } }).then(full); }
  };
  window.lsTeacherBoot = function (start) {
    if (!CP) { $('loading').textContent = 'Class Pass did not load. Reload the page to try again.'; return; }
    if (SHOW) { showBoard(); return; }
    pictures();
    window.api = function (fn) {
      var a = [].slice.call(arguments, 1);
      if (!TELL[fn]) return Promise.reject(new Error('Unknown request.'));
      return TELL[fn].apply(null, a).catch(function (e) { if (e && e.code === 'signin') { signedOut(); return new Promise(function () {}); } e.message = String(e.message).replace(/^(BUSY|NETWORK|CLOSED|NOT OPEN): /, ''); throw e; });
    };
    var hear = window.CH && CH.onmessage;   // the remote and the board in one browser: this lesson's own channel
    try { if (window.CH) CH.close(); window.CH = new BroadcastChannel('livelesson:ps8:' + id); CH.onmessage = hear; } catch (e) { window.CH = null; }
    var hold = window.changedHere; window.changedHere = function () { tell(false); if (T.live) T.live.n = Math.max(T.live.n || 0, N); hold(); };
    window.pollEvery = function () { return T && T.live ? BOARD ? 2500 : 3000 : BOARD ? 4000 : 10000; };
    var name = window.periodName; window.periodName = function (p) { return /^test$/i.test(p) ? 'the Test class' : name(p); };
    var paintAll = window.drawRemote; window.drawRemote = function () {
      paintAll();
      [].forEach.call(document.querySelectorAll('.top a.plain'), function (a) { a.href = location.pathname + '?a=' + id + '&mode=board'; });
    };
    CP.ready(function (s) {
      if (!s.signedIn) { var ld = $('loading'); ld.textContent = ''; ld.classList.add('lh-sign'); signSpot(ld, 'Sign in to open your lesson.', again); return; }
      if (!CP.isTeacher()) { go(TEST + 'lesson/?a=' + id); return; }
      remember(); start();
    });
  };

  /* New code (as in video-host.js): an open page loads itself again only while a class waits, or after five quiet minutes with everything saved. Never in a lesson */
  var ver = '', want = false, touched = now();
  ['pointerdown', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { touched = now(); }, true); });
  function verAsk() { fetch(TEST + 'version.json?t=' + now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { var v = j && typeof j.v === 'string' ? j.v : ''; if (v && !ver) ver = v; else if (v && v !== ver) want = true; }, function () { /* later */ }); }
  if (SHOW) return;
  verAsk(); setInterval(verAsk, 180000);
  setInterval(function () {
    if (!want || card || away || LINE.length || busy || DONE) return;
    var still = now() - touched, calm = TEACH ? window.T && !T.live && still > 300000 : window.S && (S.mode === 'wait' ? still > 4000 : S.mode !== 'live' && !S.teacher && still > 300000);
    if (calm) again();
  }, 2000);
})();

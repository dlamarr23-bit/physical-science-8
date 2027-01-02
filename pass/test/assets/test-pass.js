/* CLASS PASS FOR TESTS (2026-12-19). Donny: "have it function with class pass". The test pages (/pass/test/?a=<id> for
   students, /pass/tests/ for the teacher) sign in the way every other Class Pass page on the class website does:
   - Google is asked quietly first (prompt=none) for the school account this device used before (localStorage
     "classpass-me", the same note Self-Check and Video Check keep), so a school Chromebook shows no box at all;
   - otherwise a card with Sign in with Google, where the student picks their school account;
   - Google answers to /pass/ (the one address registered on Class Pass's client), and the Class Pass page hands
     the answer straight back here (the forwarder at the top of class-pass/pass.html).
   The Assessments web app (one Apps Script project for every test) checks Google's answer itself (signIn in
   Leaderboard.gs) and hands back a signed pass, kept here under "ps8-tests-pass-v1" for 180 days. The pass holds a
   random code, never a name or an email. Every request is a POST of plain-text JSON to the web app (no preflight).

   window.IS8ClassPass (the name the kit's pages use): ready(fn), send(action, data), signInButton(spot, msg, done),
   signOut(), who(). On localhost a pretend class stands in for Google (assessments/dev/local-backend.mjs). */
(function () {
  'use strict';

  // KIT SETUP: the Assessments web app address (Deploy > Web app, ends in /exec). Empty = the pages say tests aren't set up.
  var APP_URL = 'https://script.google.com/macros/s/AKfycbzZoYmGMZj8R0lxgKIRu7s6ZRm6HwIEyBooypwKMv2fWu5RMAECRm5Xyqj544X2Xpg3gQ/exec';   // Donny's "Assessments (tests)" project, deployment "Tests web app" (2026-12-19)
  // Class Pass's own Google client (Cloud project "Video Check sign-in", Audience Internal): the same one every sheet uses.
  var CLIENT_ID = '3149691222-tatln28vl1l2e57nprt4t4lco0d9q5p1.apps.googleusercontent.com';
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (LOCAL) APP_URL = 'http://localhost:8797';
  var LOCAL_PEOPLE = [['teacher', 'Teacher'], ['s101', 'Ava M. (period 1)'], ['s102', 'Ben T. (period 1)'], ['s103', 'Cora L. (period 1)'], ['s201', 'Finn W. (period 2)'], ['s401', 'Iris N. (period 4)']];

  var KEY = 'ps8-tests-pass-v1';         // { pass, user, at }
  var GOOGLE = 'ps8-tests-google';       // sessionStorage: { n: nonce, back: this page's address, h: its place after the #, s: quiet try }
  var QUIET = 'ps8-tests-quiet';         // sessionStorage: when this tab last asked Google quietly
  var DAYS = 180;

  // The Launchpad and what it shows in its frame never go to Google by themselves: the Launchpad has a button for it (2026-12-23)
  var CALM = /^\/launchpad(\.html)?\/?$/.test(location.pathname) || /[?&]in=launchpad(&|$)/.test(location.search);
  // where on the page to come back to: an open assignment, a box, or the window Copy from Pear talks to. Never a #share= pass.
  function place(h) { return /^#(pear|new\/[a-z]+|(test|assignments)(\/[\w%.~-]+)*)$/.test(String(h || '')) ? h : ''; }

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private window */ } }
  function json(k) { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // A one-person link from the teacher page (Copy link for one student): /pass/test/?a=ID#share=PASS. That pass opens this
  // one test as that student, on this page only: it is never kept, so the device's own sign-in stays as it was. (A review game's page is
  // /pass/test/game/, a Video Check's /pass/test/video/, a Live Lesson's /pass/test/lesson/: self-check.js goes on to it with the same link.)
  var SHARE = /^\/pass\/test\/?((game|video|lesson)\/)?$/.test(location.pathname) && /[?&]a=[a-z0-9]{4,20}\b/.test(location.search)
    ? ((/^#share=([A-Za-z0-9_.-]{20,600})$/.exec(location.hash || '') || [])[1] || '') : '';
  function stored() {
    if (SHARE) return { pass: SHARE, user: {}, at: Date.now() };
    var s = json(KEY); return s && s.pass && Date.now() - (Number(s.at) || 0) < DAYS * 86400000 ? s : null;
  }
  function keep(s) { if (!SHARE) put(KEY, s ? JSON.stringify(s) : null); }
  // The school account this device signed in with last (any Class Pass page): { e, g, at }. Kept 14 days, like Class Pass.
  function me() { var m = json('classpass-me'); return m && m.e && Date.now() - (Number(m.at) || 0) < 14 * 86400000 ? m : null; }
  function remember(email) {
    if (!/^[^@\s"<>]+@[^@\s"<>]+\.[a-z]{2,}$/i.test(String(email || ''))) return;
    put('classpass-me', JSON.stringify({ e: String(email).toLowerCase(), g: true, at: Date.now() }));
    put('classpass-out', null);
  }
  // A Video Check with more questions after its video (SelfCheckPart2.gs): which part this page is. Every request says so.
  var PART = /^\/pass\/test\/video\/?$/.test(location.pathname) ? 1 : Number((/[?&]part=([12])\b/.exec(location.search) || [])[1]) || 0;
  function state(s) {
    s = s || stored();
    var u = (s && s.user) || {};
    return { signedIn: !!s, teacher: !!u.teacher, guest: false, user: u, setUp: !!APP_URL };
  }

  /* ---------- one request ----------
     Apps Script runs about 30 requests at a time for the teacher's account: a busy moment (a class starting
     together) is tried again a little later, three times. */
  function api(body, tries) {
    tries = tries || 0;
    if (!APP_URL) return Promise.resolve({ error: 'setup', message: 'Assignments are not set up on this website yet. Tell your teacher.' });
    return fetch(APP_URL, { method: 'POST', body: JSON.stringify(body), credentials: 'omit', redirect: 'follow' })
      .then(function (res) { return res.json(); })
      .then(function (r) {
        if (r && r.error === 'busy' && tries < 3) return later(body, tries);
        return r;
      }, function (err) {
        if (tries >= 3) throw err;
        return later(body, tries);
      });
  }
  function later(body, tries) {
    return new Promise(function (r) { setTimeout(r, 1000 * Math.pow(2, tries) + Math.random() * 1000); }).then(function () { return api(body, tries + 1); });
  }
  /* ---------- the assignment is asked for right away (2026-12-31) ----------
     Donny: "the start up for assignments is slower than I would like". Google needs 2 to 4 seconds for any answer, so the student page asks for its
     assignment the moment this file is here, while the rest of the page is still loading, and a sign-in brings the assignment along (route in
     Leaderboard.gs). The page's own checkOpen then gets that answer (self-check.js, openOne). Not for the teacher's one-question frames, and
     not right after a video (ps8-second), where Start is asked instead. */
  var FIRST = (function () {
    if (!/^\/pass\/test\/?$/.test(location.pathname) || /[?&](embed|live|preview)=1\b/.test(location.search)) return '';
    try { if (sessionStorage.getItem('ps8-second')) return ''; } catch (e) { /* no session storage */ }
    return (/[?&]a=([a-z0-9]{4,20})\b/.exec(location.search) || [])[1] || '';
  })();
  var early = null;   // { at, who, p }: its answer, or the wait for it, and whose sign-in asked. Used once.
  function whose() { var s = stored(); return s ? s.pass : ''; }
  // Its start screen from the class website, asked for at the same moment (test-cover.js): { id, p }, or null when Google will be asked to sign in first
  var coverP = null;
  function askCover() {
    if (!FIRST || PART || coverP) return;
    coverP = { id: FIRST, p: fetch('/api/cover/' + FIRST, { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) };
  }
  function step(name) { if (window.SCK_LOAD) window.SCK_LOAD.step(name); }   // test-loading.js

  // once: not tried again here, the page sends a newer one itself (video-host.js: the live lesson)
  function send(action, data, once) {
    if (early && action === 'checkOpen' && data && data.id === FIRST && Object.keys(data).length === 1) {
      var had = early;
      early = null;
      if (Date.now() - had.at < 60000 && had.who === whose()) return had.p;   // (another student can have signed in on another tab)
    }
    var s = stored();
    var body = { action: action, pass: s ? s.pass : '' };
    if (PART) body.part = PART;
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    // sent again when the answer got lost: the server must know it is the same one (scSameAsk in SelfCheck.gs)
    if (action === 'checkMake' || action === 'checkQuestionAddMany') body.once = hex(12);
    return api(body, once ? 3 : 0).then(function (r) {
      if (r && r.error === 'signin') keep(null);   // the next page load signs in again (quietly where it can)
      return r;
    });
  }

  // The page is being closed (video-host.js): one request that the browser still sends. No second try and no answer to wait for; what it carries is
  // also kept on the device.
  function leave(action, data) {
    var s = stored();
    if (!s || !APP_URL) return;
    try { fetch(APP_URL, { method: 'POST', keepalive: true, credentials: 'omit', body: JSON.stringify(Object.assign({ action: action, pass: s.pass }, PART ? { part: PART } : {}, data)) }).catch(function () {}); } catch (e) { /* too long to send this way */ }
  }

  /* ---------- Google ---------- */
  function hex(n) {
    var a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  // silent: no box (Google answers at once, or says it needs the student). hint: the account to ask for.
  function google(opt) {
    opt = opt || {};
    var nonce = '';
    try {
      nonce = hex(16) + '.tests';
      sessionStorage.setItem(GOOGLE, JSON.stringify({ n: nonce, back: location.pathname.replace(/^\/pass\/test\/(game|video|lesson|lesson\/teacher)\/$/, '/pass/test/') + location.search, h: place(location.hash), s: !!opt.silent }));
    } catch (e) { nonce = ''; }
    if (!nonce) return false;
    var p = { client_id: CLIENT_ID, redirect_uri: location.origin + '/pass/', response_type: 'id_token', scope: 'openid email',
              nonce: nonce, state: 'tests', hd: '*' };
    if (opt.silent) p.prompt = 'none';
    else if (!opt.hint) p.prompt = 'select_account';
    if (opt.hint) p.login_hint = opt.hint;
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams(p).toString());
    return true;
  }
  // Back from Google (the Class Pass page sent Google's answer on, after the #)? Takes it out of the address bar.
  function takeBack() {
    var h = location.hash.length > 1 ? new URLSearchParams(location.hash.slice(1)) : null;
    if (!h || h.get('state') !== 'tests' || !(h.get('id_token') || h.get('error'))) return null;
    var want = null;
    try { want = JSON.parse(sessionStorage.getItem(GOOGLE) || 'null'); sessionStorage.removeItem(GOOGLE); } catch (e) { want = null; }
    try { history.replaceState(null, '', location.pathname + location.search + place(want && want.h)); } catch (e) { /* fine */ }
    return { token: h.get('id_token') || '', error: h.get('error') || '', want: want || {} };
  }
  function claims(t) {
    try {
      var p = String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (p.length % 4) p += '=';
      return JSON.parse(decodeURIComponent(escape(atob(p))));
    } catch (e) { return null; }
  }
  // At most one quiet try a minute in a tab, so a refusal can never loop.
  function mayTryQuietly() {
    try {
      if (Date.now() - (Number(sessionStorage.getItem(QUIET)) || 0) < 60000) return false;
      sessionStorage.setItem(QUIET, String(Date.now()));
      return true;
    } catch (e) { return false; }
  }

  var note = '';   // why the last sign-in didn't work, for the card
  function finish(credential) {
    step('sign');
    askCover();
    return api({ action: 'signin', credential: credential, open: FIRST || undefined, part: FIRST && PART || undefined }).then(function (r) {
      if (!r || !r.pass) { note = (r && (r.message || r.error)) || 'Sign-in did not work. Try again.'; return null; }
      var s = { pass: r.pass, user: r.user || {}, at: Date.now() };
      keep(s);
      var c = claims(credential);
      if (c && c.email) remember(c.email);
      if (r.opened && (!r.opened.error || r.opened.error === 'missing')) early = { at: Date.now(), who: r.pass, p: Promise.resolve(r.opened) };
      return s;
    }, function () { note = 'The assignments did not answer. Check the internet connection and try again.'; return null; });
  }

  /* ---------- ready ---------- */
  var readyP = null;
  function boot() {
    var back = takeBack();
    if (back) {
      if (back.error) {
        // A quiet try that needs the student: Google's own page once (consent), else the card.
        if (back.want.s && back.error === 'consent_required' && me()) { google({ hint: me().e }); return new Promise(function () {}); }
        if (!back.want.s) note = back.error === 'access_denied' ? 'Google sign-in was canceled. Press Sign in with Google to try again.' : 'Google sign-in did not work here (' + back.error + '). Try again.';
        return Promise.resolve(state(null));
      }
      var c = claims(back.token);
      if (!c || !back.want.n || c.nonce !== back.want.n) { note = 'That Google sign-in did not start on this page. Press Sign in with Google again.'; return Promise.resolve(state(null)); }
      return finish(back.token).then(function (s) { return state(s); });
    }
    var s = stored();
    if (s || LOCAL || CALM || !APP_URL) return Promise.resolve(state(s));
    // Nobody signed in on this page yet: ask Google quietly, unless someone pressed Sign out on this device.
    var m = me();
    if ((m || !get('classpass-out')) && mayTryQuietly() && google({ silent: true, hint: m ? m.e : '' })) return new Promise(function () {});
    return Promise.resolve(state(null));
  }
  if (FIRST) {
    if (stored()) askCover();
    readyP = boot();
    readyP.then(function (s) { if (s.signedIn && !early) { step('open'); early = { at: Date.now(), who: whose(), p: send('checkOpen', { id: FIRST }) }; early.p.catch(function () {}); } });
  }
  function ready(fn) {
    if (!readyP) readyP = new Promise(function (r) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', r); else r(); }).then(boot);
    readyP.then(fn);
  }

  /* ---------- the sign-in button ---------- */
  function signInButton(spot, msg, after) {
    spot.textContent = '';
    if (note && msg) { msg.className = 'cp-msg bad'; msg.textContent = note; }
    if (LOCAL) {
      spot.appendChild(el('p', 'cp-msg', 'Local test copy. Sign in as:'));
      LOCAL_PEOPLE.forEach(function (p) {
        var b = el('button', 'sck-btn secondary tp-local', p[1]);
        b.type = 'button';
        b.setAttribute('data-local-signin', p[0]);
        b.addEventListener('click', function () {
          if (msg) { msg.className = 'cp-msg'; msg.textContent = 'Signing in...'; }
          finish('local:' + p[0]).then(function (s) {
            if (!s) { if (msg) { msg.className = 'cp-msg bad'; msg.textContent = note; } return; }
            if (after) after(state(s));
          });
        });
        spot.appendChild(b);
      });
      return;
    }
    var b = el('button', 'sck-btn tp-google');
    b.type = 'button';
    b.appendChild(el('span', 'tp-g', 'G'));
    b.appendChild(document.createTextNode(' Sign in with Google'));
    b.addEventListener('click', function () {
      if (!google({})) { if (msg) { msg.className = 'cp-msg bad'; msg.textContent = 'This browser blocks a step Google sign-in needs (a private window can do that). Try a regular window.'; } }
    });
    spot.appendChild(b);
    spot.appendChild(el('p', 'cp-msg', 'Use your school Google account.'));
  }

  function signOut() {
    keep(null);
    put('classpass-me', null);
    put('classpass-out', '1');
    return Promise.resolve(state(null));
  }

  window.IS8ClassPass = { ready: ready, send: send, signInButton: signInButton, signOut: signOut, who: function () { return state(); },
    mark: function () { var s = stored(); return s ? String(s.pass).slice(-12) : ''; },   // tells two sign-ins apart (game-host.js, video-host.js), says nothing about who
    leave: leave, cover: function () { return coverP; },
    part: function (n) { if (n != null) PART = n; return PART; },
    oneLink: !!SHARE, teacher: send, isTeacher: function () { return state().teacher; } };
})();

/* The Video Check on the teacher's page (2026-12-24, DESIGN-video-check.md): times and links as the server reads them (ASG_VT), the small
   player his Settings and the question editor share (ASG_VBOX), its card on Settings (ASG_VIDEO) and its own Results with Students,
   Questions and Live now (ASG_VIDEO_RESULTS). assignments-page.js and question-editor.js put them in place and only call these.

   A Video Check is Classwork with the setting tsWatch on; the server is apps-script/SelfCheckWatch.gs. checkTestResults and checkTestLive
   send vd = { w, of, share: 0 to 1 or null, checked, count, tries, live }. A student who only watched has vd and no score yet.
   Buttons carry data-vd (Settings) and data-v2 (Results). */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return String(Math.round(Number(n) * 100) / 100); }
  function many(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function color(p) { return p == null ? '' : p >= 80 ? 'good' : p >= 60 ? 'mid' : 'low'; }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  /* ================= times and links ================= */
  // Seconds; null = blank, NaN = not a time. The same reading as scVdTime (SelfCheckWatch.gs), and a time of day out of a spreadsheet
  // file ("12:01:05 AM", "1:05:00") is the minutes and seconds he typed, never a clock.
  function read(v) {
    if (v === '' || v == null) return null;
    if (typeof v === 'number') return isFinite(v) && v >= 0 ? v : NaN;
    var s = String(v).trim().replace(/^'/, '').toLowerCase(), m;
    if (!s) return null;
    if ((m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(am|pm)$/.exec(s))) {
      var h = Number(m[1]), mi = Number(m[2]), se = m[3] ? Number(m[3]) : 0;
      if (m[4] === 'pm' && h < 12) h += 12;
      if (m[4] === 'am' && h === 12) h = 0;
      return se === 0 ? h * 60 + mi : h * 3600 + mi * 60 + se;
    }
    if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    if ((m = /^(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(s))) return Number(m[1]) * 60 + Number(m[2]);
    if ((m = /^(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/.exec(s))) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    if ((m = /^(?:(\d+)\s*m(?:in(?:ute)?s?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?)?$/.exec(s)) && (m[1] || m[2])) return Number(m[1] || 0) * 60 + Number(m[2] || 0);
    return NaN;
  }
  // 65 -> "1:05", 65.5 -> "1:05.5", 3665 -> "1:01:05"
  function clock(sec) {
    if (sec == null || sec === '' || isNaN(sec)) return '';
    var t = Math.max(0, Math.round(Number(sec) * 10)), s = Math.floor(t / 10), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), two = function (n) { return (n < 10 ? '0' : '') + n; };
    return (h ? h + ':' + two(m) : String(m)) + ':' + two(s % 60) + (t % 10 ? '.' + t % 10 : '');
  }
  var DRIVE = 'Google Drive videos can\'t stop for a class at once. Pick a class video or use a YouTube link.';
  // { kind: 'youtube' | 'file' | 'drive' | 'none' | 'bad', vid, src, say }
  function link(v) {
    var s = String(v == null ? '' : v).trim(), m;
    if (!s) return { kind: 'none', say: 'No video yet. Paste a YouTube link or pick a class video.' };
    m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i.exec(s);
    if (m || /^[\w-]{11}$/.test(s)) return { kind: 'youtube', vid: m ? m[1] : s, say: '' };
    if (/^https:\/\/(drive|docs)\.google\.com\//i.test(s)) return { kind: 'drive', say: DRIVE };
    if (/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1):)[^\s"'<>\\]+\.(mp4|webm)([?#]\S*)?$/i.test(s)) return { kind: 'file', src: s, say: '' };
    return { kind: 'bad', say: 'That isn\'t a YouTube link or an https link to an .mp4 or .webm video.' };
  }
  // The Pause at times of a list, top to bottom: { by: { key: what is wrong }, late: [keys out of order] }. rows: [{ key, v, skip }]
  function order(rows, end) {
    var last = -1, by = {}, late = [], blank = [];
    rows.forEach(function (r) {
      if (r.skip) return;
      var t = read(r.v);
      if (t != null && isNaN(t)) { by[r.key] = 'Couldn\'t read the time "' + r.v + '". Type minutes and seconds, like 1:05. For now it\'s asked after the video ends'; return; }
      if (t == null) { blank.push(r.key); return; }
      late = late.concat(blank); blank = [];   // asked after the video, but a question under it has a time
      if (t < last) late.push(r.key);
      if (end != null && !isNaN(end) && t > end) by[r.key] = clock(t) + ' is after the video ends (' + clock(end) + '), so it\'s asked after the video ends. Change its time if it should stop the video';
      last = Math.max(last, t);
    });
    return { by: by, late: late };
  }
  root.ASG_VT = { read: read, clock: clock, link: link, order: order, DRIVE: DRIVE, HEAD: 'Pause at (m:ss)', 
    // the kinds a video can stop for (SC_VD_PARTS in SelfCheckWatch.gs), and what the others are called; those come after the video (the second part, SelfCheckPart2.gs)
    KINDS: 'choice select tf drop drop2 grid areas written short exact elements match sort order dragwords label labeldrag table mixed note'.split(' '),
    NOT: { draw: 'A drawing', upload: 'A photo', stars: 'A star game', trials: 'A timed trials table', graph: 'A graph', look: 'A graph', elementword: 'An element word' },
    live: function (id) { return '/pass/test/video/?a=' + encodeURIComponent(id) + '&mode=live'; } };

  /* ================= the small player ================= */
  var ytWait = null;
  function ytReady(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    if (ytWait) { ytWait.push(cb); return; }
    ytWait = [cb];
    var was = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (was) was(); var l = ytWait || []; ytWait = null; l.forEach(function (f) { f(); }); };
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = function () { ytWait = null; s.remove(); };   // asked again with the next video
    document.head.appendChild(s);
  }
  // One element that plays the video and knows its time. Moving a YouTube frame starts it over, so whoever holds it leaves it in place;
  // the last time is kept anyway and it opens there again.
  var LAST = {};
  root.ASG_VBOX = function (known) {   // known: called when the video's length is there
    var B = { len: 0, key: null, vd: null, yt: null, file: null, timer: 0 }, box = el('div', 'vd-box'), stage = el('div', 'vd-stage'), clk = el('div', 'vd-clock', '<b>0:00</b><span></span>');
    box.appendChild(stage); box.appendChild(clk);
    function now() {
      try {
        if (B.file) return B.file.currentTime;
        if (B.yt && B.yt.getCurrentTime) { var t = B.yt.getCurrentTime(); return typeof t === 'number' ? t : null; }
      } catch (e) { /* not loaded yet */ }
      return null;
    }
    function dur() { try { var d = B.file ? B.file.duration : B.yt && B.yt.getDuration ? B.yt.getDuration() : 0; return isFinite(d) && d > 0 ? d : 0; } catch (e) { return 0; } }
    function tick() {
      if (!box.isConnected) return;
      var t = now(), d = dur(), b = clk.firstChild, s = clk.lastChild, words = t == null ? '-:--' : clock(Math.floor(t)), of = d ? 'of ' + clock(Math.floor(d)) : '';
      if (b.textContent !== words) b.textContent = words;
      if (s.textContent !== of) s.textContent = of;
      if (t) LAST[B.key] = t;
      if (d && B.len !== d) { B.len = d; if (known) known(); }
    }
    function say(words) { stage.innerHTML = '<p class="vd-say">' + esc(words) + '</p>'; }
    function clear() { B.len = 0; B.vd = B.yt = B.file = null; stage.innerHTML = ''; }
    function set(v) {
      var x = link(v), k = x.kind + ':' + (x.vid || x.src || '');
      if (B.key === k) return x;
      clear(); B.key = k; B.vd = x;
      var ok = x.kind === 'file' || x.kind === 'youtube';
      box.classList.toggle('off', !ok); clk.hidden = !ok;
      if (!ok) { say(x.say); return x; }
      if (x.kind === 'file') {
        var f = B.file = document.createElement('video');
        f.controls = true; f.preload = 'metadata'; f.setAttribute('playsinline', ''); f.setAttribute('controlsList', 'nodownload noremoteplayback'); f.title = 'The video';
        f.src = x.src + (LAST[k] ? '#t=' + LAST[k] : '');
        f.addEventListener('error', function () { if (B.file === f) { B.file = null; clk.hidden = true; say('This video didn\'t play here. Check the link.'); } });
        f.addEventListener('timeupdate', tick); f.addEventListener('seeked', tick); f.addEventListener('loadedmetadata', tick);
        stage.appendChild(f);
      } else {
        var i = document.createElement('iframe');
        i.title = 'The video'; i.allow = 'fullscreen; encrypted-media; picture-in-picture; autoplay'; i.setAttribute('allowfullscreen', ''); i.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        i.src = 'https://www.youtube-nocookie.com/embed/' + x.vid + '?enablejsapi=1&rel=0&playsinline=1&origin=' + encodeURIComponent(location.origin) + (LAST[k] ? '&start=' + Math.floor(LAST[k]) : '');
        stage.appendChild(i);
        ytReady(function () {
          if (B.key !== k || !i.isConnected && !stage.contains(i)) return;
          var p = new window.YT.Player(i, { events: {
            onReady: function () { if (B.key === k) { B.yt = p; tick(); } },
            onError: function (e) { if (B.key !== k) return; B.yt = null; clk.hidden = true; say(e.data === 101 || e.data === 150 ? 'The owner of this YouTube video doesn\'t let other sites play it. Pick a different video.' : e.data === 100 ? 'This YouTube video was taken down or is private.' : 'This YouTube video didn\'t play here. Check the link.'); }
          } });
        });
      }
      return x;
    }
    function pause() { try { if (B.file) B.file.pause(); else if (B.yt && B.yt.pauseVideo) B.yt.pauseVideo(); } catch (e) { /* nothing is playing */ } }
    // Stops it and gives the spot. YouTube's clock runs up to a second ahead while it plays and only tells the right time once it has stopped
    function spot(cb) {
      var y = B.yt, key = B.key, end = Date.now() + 1500, st = y && y.getPlayerState ? y.getPlayerState() : 2;
      if (st !== 1 && st !== 3) { var t = now(); pause(); cb(t); return; }
      pause();
      (function look() {
        if (B.key !== key || B.yt !== y) return;
        if (y.getPlayerState() !== 2 && Date.now() < end) { setTimeout(look, 60); return; }
        setTimeout(function () { if (B.key === key && B.yt === y) { tick(); cb(now()); } }, 350);
      })();
    }
    clearInterval(B.timer); B.timer = setInterval(tick, 300);
    return { el: box, clock: clk, again: function () { if (B.yt || B.vd && B.vd.kind === 'youtube') B.key = null; },   // its frame was taken off the page and put back: start it over where it was
       set: set, now: now, spot: spot, dur: dur, tick: tick,
      seek: function (t) { try { if (B.file) { B.file.pause(); B.file.currentTime = t; } else if (B.yt) { B.yt.seekTo(t, true); if (B.yt.pauseVideo) B.yt.pauseVideo(); } else return false; } catch (e) { return false; } return true; },
      pause: pause };
  };

  /* ================= Settings ================= */
  // ctx: { root, main, ask, problem, toast, render(), sv(id, key), set(id, values, words) }
  root.ASG_VIDEO = function (ctx) {
    var W = { box: null, host: null, bad: {} };   // bad: a time he typed that is no time, kept in its box until he fixes it
    function timeIn(P, id, k, label, ph, small) {
      var bad = W.bad[id + k], v = bad != null ? bad : P.sv(id, k), t = read(v);
      return '<div class="num"><label for="t-' + k + '">' + label + '</label><input id="t-' + k + '" type="text" autocomplete="off" placeholder="' + ph + '" value="' + esc(t == null || isNaN(t) ? v == null ? '' : v : clock(t)) + '" data-vt="' + k + '" data-id="' + esc(id) + '" data-fk="t-' + k + '"><small>' + small + '</small></div>';
    }
    // P: the page's pieces { sv, tg, numIn, textIn, seg, dep, all (questions a video can stop for), after (of them, after the video), left (how many it can't use) }
    function cardHtml(a, P) {
      var id = a.id, on = P.sv(id, 'tsWatch') === true;
      var b = P.tg(id, 'tsWatch', 'Stop a video for questions', on ? 'The video stops at each question. They answer, press Check, then Continue.' : 'Students watch a video that stops at each question. Play it for the whole class at once, or let them watch on their own.');
      if (!on) return b;
      var x = link(P.sv(id, 'vdLink')), ok = x.kind === 'file' || x.kind === 'youtube', pts = a.points || 10;
      b += '<div class="vd-two"><div>' + P.textIn(id, 'vdLink', 'The video', 'Paste a YouTube link', '');
      b += '<div class="inl">' + (window.VIDEO_PICK ? VIDEO_PICK.button('data-vd="pick" data-id="' + esc(id) + '"') : '') + '</div>';
      if (!ok) b += '<div class="warn">' + esc(x.say) + (x.kind === 'drive' ? ' To use this one, put it on the class video site first, then pick it here.' : '') + '</div>';
      b += '<div class="nums">' + timeIn(P, id, 'vdStart', 'Start at', '0:00', 'skips an intro') + timeIn(P, id, 'vdEnd', 'End at', 'the end', 'stops before the credits') + '</div>';
      if (ok) b += '<div class="inl vd-set"><span class="why">Play it to the right spot, then:</span><button class="b sm" type="button" data-vd="start" data-id="' + esc(id) + '">Start here</button><button class="b sm" type="button" data-vd="end" data-id="' + esc(id) + '">End here</button></div>';
      ['vdStart', 'vdEnd'].forEach(function (k) { var t = read(W.bad[id + k] != null ? W.bad[id + k] : P.sv(id, k)); if (t != null && isNaN(t)) b += '<div class="warn">' + (k === 'vdStart' ? 'Start at' : 'End at') + ': type minutes and seconds, like 1:05.</div>'; });
      var s0 = read(P.sv(id, 'vdStart')), e0 = read(P.sv(id, 'vdEnd')); if (s0 && e0 && e0 <= s0) b += '<div class="warn">The end is before the start, so there is nothing to watch.</div>';
      b += '</div><div>' + (ok ? '<div id="asgVdBox" class="vd-spot" data-link="' + esc(P.sv(id, 'vdLink')) + '"></div>' : '') + '</div></div>';
      b += P.solo('How will they watch it?', P.sv(id, 'vdWait') === true ? 'You play it on the projector and the questions pop up on their screens. A class can watch it on its own after you end its live lesson.' : 'They can start right away. You can still play it live with a class.',
        P.seg(id, 'vdWait', [[true, 'Together first, then on their own'], [false, 'On their own']]) + '<p class="nm mt4"><a class="b sm" href="' + esc(root.ASG_VT.live(id)) + '" target="_blank" rel="noopener">▶ Live lesson</a> <span class="why">The screen for the projector. It opens in a new tab.</span></p>');
      var two = P.sv(id, 'vdPart2') === true;
      b += P.tg(id, 'vdPart2', 'More questions after the video, on their own page', two ? 'A question with a Pause at time stops the video. The ones with no time open on the next page when the video is over, with the video beside them. Both parts make one grade.' : 'For any kind of question, with Check answer, corrections and Help me write, and the video beside them. Both parts make one grade.');
      if (two && P.all) b += P.after && P.after < P.all ? '' : '<div class="warn">' + (P.after ? 'No question has a Pause at time, so nothing stops the video.' : 'Every question has a Pause at time, so there is no second page. Clear the time of the ones that should come after the video.') + ' <button type="button" data-act="tab" data-v="questions">Go to the Questions tab ›</button></div>';
      b += P.tg(id, 'vdSkip', 'Students can skip ahead', 'Off = they can go back any time, but not past the furthest part they have watched.');
      b += P.tg(id, 'vdRetry', 'Full credit when a choice is fixed on a later try', 'Off = a multiple choice question that is right after a wrong try is yellow.');
      if (!two) b += P.tg(id, 'showGrade', 'Show students their grade as they go', 'It changes with each answer they check.');
      b += P.tg(id, 'lockAfterTurnIn', 'Students can still fix answers after "I\'m finished"', 'Until it closes. Off = I\'m finished locks their answers.', '', true);
      b += '<div class="means mt">' + (P.all ? 'It has <b>' + many(P.all, 'question') + '</b>' + (P.after ? P.after === P.all ? ', all asked <b>after the video</b>' + (two ? '' : '. Give them a Pause at time on the Questions tab') : ', <b>' + P.after + '</b> of them after the video' : '') + '. ' : 'It has no questions yet. ') + '' + (two ? 'The ones that stop the video turn' : 'Each one turns') + ' green, yellow or red when they check it. ' + (two ? 'Both parts together make' : 'That makes') + ' the grade out of ' + many(pts, 'point') + '. Notes have no points.</div>';
      if (P.left) b += '<div class="warn">' + (P.left === 1 ? '1 question isn\'t a kind that can stop a video, or has no right choice yet, so students don\'t get it.' : P.left + ' questions aren\'t a kind that can stop a video, or have no right choice yet, so students don\'t get them.') + ' <button type="button" data-act="tab" data-v="questions">Look on the Questions tab ›</button></div>';
      return b;
    }
    // The player lies over the spot each redraw leaves, so it goes on where it was
    function place() {
      var spot = ctx.main.querySelector('#asgVdBox');
      if (!spot) { if (W.box) { W.box.pause(); W.host.style.display = 'none'; } return; }
      if (!W.box) { W.box = root.ASG_VBOX(); W.host = el('div', 'asg asg-vdbox'); W.host.appendChild(W.box.el); document.body.appendChild(W.host); }
      W.box.set(spot.dataset.link);
      W.host.style.display = 'block';
      var rc = spot.getBoundingClientRect();
      W.host.style.width = rc.width + 'px';
      spot.style.height = W.host.offsetHeight + 'px';
      rc = spot.getBoundingClientRect();
      W.host.style.left = (rc.left + window.scrollX) + 'px'; W.host.style.top = (rc.top + window.scrollY) + 'px';
    }
    ctx.root.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-vd]'); if (!t || t.disabled) return;
      var v = t.dataset.vd, id = t.dataset.id, now, set = {};
      if (v === 'pick') { VIDEO_PICK.open({ ask: ctx.ask, now: ctx.sv(id, 'vdLink'), pick: function (l, title) { ctx.set(id, { vdLink: l }, 'Video: ' + title); ctx.render(); } }); return; }
      now = W.box && W.box.now();
      if (now == null) { ctx.toast('The video isn\'t ready yet. Type the time in the box.', null, true); return; }
      W.box.spot(function (now) {
        if (now == null) return;
        set[v === 'start' ? 'vdStart' : 'vdEnd'] = clock(v === 'start' && now < 1 ? 0 : Math.round(now * 10) / 10);
        delete W.bad[id + Object.keys(set)[0]];
        ctx.set(id, set); ctx.render();
      });
    });
    ctx.root.addEventListener('change', function (e) {
      var t = e.target, k = t.dataset && t.dataset.vt, id, v, set = {};
      if (t.dataset && t.dataset.sset === 'vdLink') { ctx.render(); return; }
      if (!k) return;
      id = t.dataset.id; v = read(t.value); delete W.bad[id + k];
      if (v != null && isNaN(v)) W.bad[id + k] = t.value; else { set[k] = clock(v); ctx.set(id, set); }
      ctx.render();
    });
    return { card: cardHtml, place: place };
  };

  /* ================= Results ================= */
  // One element of its own, like assignments-game.js: the page moves it into the spot each redraw leaves and never rebuilds it.
  // ctx: { askNow, problem, toast, history(id, kid), className(p) }
  root.ASG_VIDEO_RESULTS = function (ctx) {
    var R = { id: '', tab: 'students', data: null, live: null, err: '', busy: false, at: 0, per: 'all', sort: 'az', qsort: 'order', open: '', q: '', miss: false, timer: 0, later: 0, listAt: 0 };
    var node = document.createElement('div'); node.className = 'rsx gmx vdx';
    var LIVE_MS = 15000, REST_MS = 60000, STATE = { r: 'ok', p: 'half', w: 'no', b: 'blank', g: 'wait', u: 'ok' };
    function load(quiet) {
      if (!R.id || R.busy) return;
      var id = R.id, live = R.tab === 'live';
      R.busy = true; if (!quiet) paint();
      var done = function (x) {
        R.busy = false;
        if (id !== R.id) { load(true); return; }
        if (!x || !x.ok) R.err = ctx.problem(x);
        else { R.err = ''; R.at = Date.now(); if (live) R.live = x; else R.data = x; }
        paint();
        if (live !== (R.tab === 'live')) load(true);   // he went to the other view meanwhile
      };
      ctx.askNow(live ? 'checkTestLive' : 'checkTestResults', live ? { id: id, period: 'all' } : { id: id }).then(done, function () { done(null); });
    }
    function all() { return R.tab === 'live' ? R.live && R.live.rows : R.data && R.data.students; }
    // the Test class is not one of "All classes", unless it is the only one
    function kids() { var l = all() || [], real = l.some(function (k) { return k.period !== 'Test'; }); return l.filter(function (k) { return R.per === 'all' ? !real || k.period !== 'Test' : String(k.period) === R.per; }); }
    function outOf() { var d = R.tab === 'live' ? R.live : R.data; return d ? d.outOf : 0; }
    function byName(x, y) { return String(x.name).localeCompare(String(y.name)); }
    function begun(k) { return !!(k.vd && (k.vd.w > 0 || k.vd.checked) || k.score != null); }
    function W(video, lesson) { return R.lesson ? lesson : video; }   // a Live Lesson's Results are these too, with its own words

    function paint() {
      var f = document.activeElement;
      if (R.listAt && Date.now() - R.listAt < 15000 || f && node.contains(f) && f.dataset.pts && f.value !== f.defaultValue) { clearTimeout(R.later); R.later = setTimeout(paint, 1000); return; }   // a list he has open, or points he is typing, aren't pulled away
      var key = f && node.contains(f) ? f.dataset.k : '', y = window.scrollY;
      if (!all()) { node.innerHTML = '<div class="rs-empty">' + (R.err ? esc(R.err) + ' <button class="b sm" type="button" data-v2="reload">Try again</button>' : 'Loading...') + '</div>'; return; }
      node.innerHTML = bar() + (R.err ? '<div class="warn">' + esc(R.err) + ' These are the last numbers that came.</div>' : '') + (R.tab === 'live' ? liveTab() : R.tab === 'questions' ? questionsTab() : studentsTab());
      if (key) { var b = Array.prototype.filter.call(node.querySelectorAll('[data-k]'), function (x) { return x.dataset.k === key; })[0]; if (b) b.focus({ preventScroll: true }); }
      window.scrollTo(window.scrollX, y);
    }
    function pick(name, cur, opts, label) { return '<select class="field" data-vch="' + name + '" data-k="' + name + '" aria-label="' + label + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
    function bar() {
      var pers = [];
      all().forEach(function (k) { if (k.period && pers.indexOf(String(k.period)) === -1) pers.push(String(k.period)); });
      pers.sort(function (x, y) { return x.localeCompare(y, undefined, { numeric: true }); });
      var h = '<div class="rs-bar"><span class="gm-sum">' + summary() + '</span>';
      if (pers.length > 1) h += pick('per', R.per, [['all', 'All classes']].concat(pers.map(function (p) { return [p, ctx.className(p)]; })), 'Which class');
      if (R.tab === 'questions') h += pick('qsort', R.qsort, [['order', 'In order'], ['hard', 'Hardest first']], 'Sort the questions');
      else h += pick('sort', R.sort, [['az', 'A to Z'], ['low', 'Lowest grade first'], ['less', W('Watched the least first', 'In the live lesson the least')]], 'Sort the students');
      return h + '<button class="b sm" type="button" data-v2="reload" data-k="reload">↻ ' + (R.busy ? 'Checking...' : 'Check again') + '</button></div>';
    }
    function summary() {
      var l = kids(), on = l.filter(begun), fin = on.filter(function (k) { return k.sub; });
      if (R.tab === 'live') return '<b>' + (on.length - fin.length) + '</b> working on it, <b>' + fin.length + '</b> finished, <b>' + (l.length - on.length) + '</b> not started <span class="why">(checks again every 15 seconds)</span>';
      if (!on.length) return 'Nobody has started yet.';
      var sc = on.filter(function (k) { return k.score != null; }), avg = sc.reduce(function (n, k) { return n + (Number(k.score) || 0); }, 0) / (sc.length || 1);
      return '<b>' + on.length + ' of ' + l.length + '</b> started, <b>' + fin.length + '</b> finished' + (sc.length ? ', average grade <b>' + (Math.round(avg * 10) / 10) + ' / ' + num(outOf()) + '</b>' : '');
    }
    function share(k) { return k.vd ? k.vd.share == null ? k.vd.w : k.vd.share * 1e6 : -1; }
    function sorted(l) {
      l = l.slice();
      if (R.sort === 'low') return l.sort(function (x, y) { return (x.score != null ? x.score : 1e9) - (y.score != null ? y.score : 1e9) || byName(x, y); });
      if (R.sort === 'less') return l.sort(function (x, y) { return share(x) - share(y) || byName(x, y); });
      return l.sort(byName);
    }
    function per(k) { return R.per === 'all' ? ' <small class="faint">' + esc(/^\d+$/.test(k.period) ? 'P' + k.period : ctx.className(k.period)) + '</small>' : ''; }
    function grade(k) { return k.score == null ? '<span class="faint">-</span>' : '<b>' + num(k.score) + '</b> <span class="faint">/ ' + num(outOf()) + '</span>'; }
    // How far into the video: a bar when its length is known (their page sends it), else the minutes and seconds
    function watched(k) {
      var v = k.vd; if (!v || !(v.w > 0)) return '<span class="faint">' + W('Not yet', 'Not there') + '</span>';
      if (v.share == null) return '<b>' + clock(Math.floor(v.w)) + '</b>';
      var p = Math.round(v.share * 100);
      if (R.lesson) return '<span class="gm-pct"><b>' + p + '%</b><i><i class="' + (p >= 100 ? 'ok' : 'wait') + '" style="width:' + Math.min(100, p) + '%"></i></i></span>';
      return '<span class="gm-pct" title="' + clock(Math.floor(v.w)) + (v.of ? ' of ' + clock(Math.floor(v.of)) : '') + '"><b>' + p + '%</b><i><i class="' + (p >= 100 ? 'ok' : 'wait') + '" style="width:' + p + '%"></i></i></span>';
    }
    function checked(k) { return k.vd ? k.vd.checked + ' <span class="faint">of ' + k.vd.count + '</span>' : '<span class="faint">-</span>'; }
    function where(k) { return k.sub ? '<span class="rs-badge ok">Finished</span>' : k.vd && k.vd.live ? '<span class="rs-badge wait">In the live lesson</span>' : k.vd && k.vd.checked ? '<span class="rs-badge wait">Working</span>' : '<span class="rs-badge wait">' + W('Watching', 'Opened it') + '</span>'; }

    /* Students: how much they watched, the grade and their tries. A row opens to their answers. */
    function studentsTab() {
      var l = sorted(kids());
      if (!l.length) return '<div class="rs-empty">No students in this class yet.</div>';
      var h = '<div class="card gm-tablebox"><table class="gm-table"><thead><tr><th>Student</th><th>Grade</th><th>' + W('Watched', 'Live lesson') + '</th><th>' + W('Checked', 'Slides answered') + '</th>' + W('<th title="Multiple choice answers that were wrong">Wrong tries</th>', '') + '<th></th></tr></thead><tbody>';
      l.forEach(function (k) {
        var has = begun(k), can = !!k.cells, on = R.open === k.code && can;
        h += '<tr class="' + (has ? 'has' : 'off') + (on ? ' on' : '') + '"><td>' + (can ? '<button type="button" class="gm-name" data-v2="kid" data-v="' + esc(k.code) + '" data-k="kid-' + esc(k.code) + '" aria-expanded="' + !!on + '"><span aria-hidden="true">' + (on ? '▾' : '▸') + '</span> ' + esc(k.name) + '</button>' : '<span class="gm-name">' + esc(k.name) + '</span>') + per(k) + '</td>';
        if (!has) h += '<td class="faint" colspan="5">Hasn\'t started yet</td></tr>';
        else h += '<td data-sc="' + esc(k.code) + '">' + grade(k) + (k.late ? ' <span class="rs-badge half" title="Late work lost points">late</span>' : '') + '</td><td>' + watched(k) + '</td><td>' + checked(k) + '</td>' + (R.lesson ? '' : '<td>' + (k.vd && k.vd.tries || 0) + '</td>') + '<td>' + where(k) + (Object.keys(k.again || {}).length ? ' <span class="rs-badge again" title="They fixed an answer after you gave it points">Changed</span>' : '') + '</td></tr>';
        if (on) h += '<tr class="gm-more"><td colspan="6">' + answers(k) + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }
    function letter(n) { return String.fromCharCode(65 + n); }
    function picks(it) { return !!it.choices && !/^(match|sort|order|dragwords|labeldrag|dropdown|grid|mixed)$/.test(it.kind); }
    function words(it, raw, k) {
      if (k && k.words && k.words[it.id]) return k.words[it.id];
      if (it.kind === 'boxes') return String(raw || '').split('|').map(function (x, j) { return (j + 1) + '. ' + (x.trim() || 'blank'); }).join(', ');
      if (it.kind === 'grid') return String(raw || '').split(',').map(function (p, j) { return ((it.rows || [])[j] || j + 1) + ': ' + ((it.choices || [])[Number(p) - 1] || 'blank'); }).join('; ');
      if (it.kind === 'dropdown') return String(raw || '').split(',').map(function (p) { return (it.choices || [])[Number(p) - 1] || 'blank'; }).join(', ');
      if (!it.choices) return String(raw || '');
      return String(raw || '').split(',').map(function (p) { return Number(p) - 1; }).filter(function (n) { return n >= 0 && it.choices[n] != null; }).map(function (n) { return letter(n) + '. ' + it.choices[n]; }).join(', ');
    }
    function ask1(it) { return R.lesson ? String(it.q || '').replace(/^Slide \d+: ?/, '') : it.q; }
    function nm(it) { return R.lesson ? 'Slide ' + (it.slide || it.n) : 'Q' + it.n; }
    function shownA(it, raw, k) { return R.lesson && it.does === 'drag' ? 'Placed them on the slide' : esc(words(it, raw, k)).replace(/\n/g, '<br>'); }
    function rightWords(it) { return picks(it) ? (it.right || []).map(function (n) { return letter(n) + '. ' + (it.choices[n] || ''); }).join(', ') : it.rightText || ''; }
    // Points he gives by hand: blank goes back to the points it earned by itself
    function ptsBox(k, it, c) {
      if (c[0] === 'b' || it.unscored) return '';
      var hand = c[3] != null;
      return '<span class="rs-pts"><input type="number" min="0" max="' + it.of + '" step="0.5" value="' + esc(hand ? c[3] : c[1]) + '" data-pts="' + esc(k.code + '|' + it.id) + '" data-key="' + esc(k.keys && k.keys[it.id] || '') + '" data-k="pts-' + esc(k.code + '|' + it.id) + '" aria-label="Points for ' + esc(k.name) + ' on question ' + it.n + '" title="' + (hand ? 'You gave these points. Empty the box to take them back.' : 'Type other points to give them by hand.') + '"> / ' + num(it.of) + (hand ? ' <small>by you</small>' : '') + '</span>';
    }
    function answers(k) {
      var mine = R.data.items, miss = mine.filter(function (it) { return /^[wp]$/.test((k.cells[it.id] || ['b'])[0]); });
      var h = '<div class="gm-hd"><span>' + (R.lesson ? (k.vd && k.vd.share ? 'In the live lesson <b>' + Math.round(k.vd.share * 100) + '%</b> of the time. ' : '') : k.vd && k.vd.w > 0 ? 'Watched to <b>' + clock(Math.floor(k.vd.w)) + '</b>' + (k.vd.of ? ' of ' + clock(Math.floor(k.vd.of)) : '') + '. ' : '') + 'Change the points of an answer in its box.</span>';
      h += '<span class="rs-pills"><button type="button" class="rs-pill' + (R.miss ? '' : ' on') + '" data-v2="miss" data-v="" data-k="m0">All ' + mine.length + '</button><button type="button" class="rs-pill' + (R.miss ? ' on' : '') + '" data-v2="miss" data-v="1" data-k="m1">' + W('Yellow or red ', 'Doesn\'t count yet ') + miss.length + '</button><button type="button" class="b sm" data-v2="hist" data-v="' + esc(k.code) + '" data-k="hist">Answer history</button></span></div>';
      if (k.late && window.ASG_GRADES) h += window.ASG_GRADES.late(k, outOf());
      var shown = R.miss ? miss : mine;
      if (!shown.length) return h + '<p class="why">' + (R.miss ? W('Nothing yellow or red.', 'Every answer counts.') : 'No questions yet.') + '</p>';
      return h + '<ul class="gm-as">' + shown.map(function (it) {
        var c = k.cells[it.id] || ['b', 0, ''], s = STATE[c[0]] || 'blank', ag = k.again && k.again[it.id];
        return '<li class="' + s + '"><b>' + nm(it) + '</b><span class="q">' + esc(ask1(it)) + '</span><span class="a">' + (c[0] === 'b' ? '<span class="faint">Not answered yet</span>' : shownA(it, c[2], k) + (s === 'ok' || s === 'wait' || !rightWords(it) ? '' : '<small>' + (picks(it) || it.kind !== 'typed' && it.kind !== 'short' ? 'Right: ' : 'A strong answer: ') + esc(rightWords(it)) + '</small>') + (ag ? '<small class="ag">Changed after you gave it points</small>' : '')) + '</span><span class="p">' + ptsBox(k, it, c) + '</span></li>';
      }).join('') + '</ul>';
    }

    /* Questions: green, yellow and red, over the students who answered it */
    function stat(it) {
      var s = { n: 0, r: 0, p: 0, w: 0, earned: 0, picks: {}, tries: 0 };
      kids().forEach(function (k) {
        var c = k.cells && k.cells[it.id];
        if (!c || c[0] === 'b') return;
        s.n++; if (s[c[0]] != null && /^[rpw]$/.test(c[0])) s[c[0]]++; s.earned += Number(c[1]) || 0;
        if (picks(it)) String(c[2]).split(',').forEach(function (p) { var n = Number(p) - 1; s.picks[n] = (s.picks[n] || 0) + 1; });
      });
      s.pct = s.n && it.of ? Math.round(s.earned / (s.n * it.of) * 100) : null;
      return s;
    }
    function questionsTab() {
      var l = R.data.items.map(function (it) { return { it: it, s: stat(it) }; });
      if (!l.length) return '<div class="rs-empty">' + W('This video has no questions students can get yet.', 'No slide has a question yet.') + '</div>';
      if (R.qsort === 'hard') l.sort(function (x, y) { return (x.s.pct == null ? 101 : x.s.pct) - (y.s.pct == null ? 101 : y.s.pct) || x.it.n - y.it.n; });
      var h = '<p class="why nm">Click a ' + W('question', 'slide') + ' to see what they answered.</p><div class="card gm-tablebox"><table class="gm-table q"><thead><tr><th>' + W('Question', 'Slide') + '</th><th>' + W('Green, yellow, red', 'Counts, not yet') + '</th><th>Points earned</th><th class="r">Answered by</th></tr></thead><tbody>';
      l.forEach(function (x) {
        var it = x.it, s = x.s, on = R.q === it.id, w = function (n, c) { return n ? '<i class="' + c + '" style="width:' + n / s.n * 100 + '%"></i>' : ''; };
        h += '<tr class="has' + (on ? ' on' : '') + '"><td><button type="button" class="gm-name" data-v2="q" data-v="' + esc(it.id) + '" data-k="q-' + esc(it.id) + '" aria-expanded="' + on + '"><span aria-hidden="true">' + (on ? '▾' : '▸') + '</span> <b>' + nm(it) + '</b> <span class="gm-qt">' + esc(ask1(it)) + '</span></button>' + (it.full ? ' <span class="rs-badge ok">full points</span>' : '') + '</td>';
        h += '<td>' + (s.n ? '<span class="vd-mix" role="img" aria-label="' + s.r + ' green, ' + s.p + ' yellow, ' + s.w + ' red" title="' + s.r + ' green, ' + s.p + ' yellow, ' + s.w + ' red">' + w(s.r, 'ok') + w(s.p, 'half') + w(s.w, 'no') + '</span>' : '<span class="faint">-</span>') + '</td><td>' + (s.pct == null ? '<span class="faint">-</span>' : '<b class="' + color(s.pct) + '">' + s.pct + '%</b>') + '</td><td class="r">' + s.n + '</td></tr>';
        if (on) h += '<tr class="gm-more"><td colspan="4">' + spread(it, s) + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }
    function spread(it, s) {
      var h = '';
      if (picks(it)) h = it.choices.map(function (t, n) {
        var c = s.picks[n] || 0, ok = (it.right || []).indexOf(n) !== -1;
        return '<div class="rs-ch' + (ok ? ' right' : '') + '"><span>' + letter(n) + '. ' + esc(t) + (ok ? ' <b class="good">✓</b>' : '') + '</span><span class="faint">' + many(c, 'student') + (s.n ? ', ' + Math.round(c / s.n * 100) + '%' : '') + '</span></div>';
      }).join('');
      else {
        var l = kids().filter(function (k) { var c = k.cells && k.cells[it.id]; return c && c[0] !== 'b'; }).sort(byName);
        h = (it.rightText ? '<p class="why nm">' + (it.kind === 'typed' || it.kind === 'short' || R.lesson ? 'A strong answer: ' : 'Right: ') + esc(it.rightText) + '</p>' : '') + (l.length ? '<ul class="gm-as">' + l.map(function (k) { var c = k.cells[it.id]; return '<li class="' + (STATE[c[0]] || 'blank') + ' w"><span class="q"><b>' + esc(k.name) + '</b>' + per(k) + '</span><span class="a">' + shownA(it, c[2], k) + '</span><span class="p">' + ptsBox(k, it, c) + '</span></li>'; }).join('') + '</ul>' : '<p class="why">Nobody has answered it yet.</p>');
      }
      return h + '<p class="nm mt4"><button type="button" class="b sm" data-v2="full" data-v="' + esc(it.id) + '" data-k="full">' + (it.full ? '✓ Everyone has full points. Take it back' : 'Give everyone who answered full points') + '</button></p>';
    }

    /* Live now: where each student is, while they watch */
    function ago(t) { var s = Math.max(0, Math.round(((R.live.now || Date.now()) - t) / 1000)); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? many(Math.round(s / 3600), 'hour') + ' ago' : new Date(t).toLocaleDateString([], { month: 'numeric', day: 'numeric' }); }
    function liveTab() {
      var l = sorted(kids());
      if (!l.length) return '<div class="rs-empty">No students in this class yet.</div>';
      var h = '<div class="card gm-tablebox"><table class="gm-table live"><thead><tr><th>Student</th><th>Now</th><th>' + W('Watched', 'Live lesson') + '</th><th>' + W('Checked', 'Slides answered') + '</th><th>Grade</th><th>Last save</th></tr></thead><tbody>';
      l.forEach(function (k) {
        var has = begun(k);
        h += '<tr class="' + (has ? '' : 'off') + '"><td><span class="gm-name">' + esc(k.name) + '</span>' + per(k) + (k.accom ? ' <small class="faint" title="Accommodations">' + esc(k.accom) + '</small>' : '') + '</td>';
        if (!has) { h += '<td class="faint" colspan="5">Hasn\'t started yet</td></tr>'; return; }
        h += '<td>' + where(k) + '</td><td>' + watched(k) + '</td><td>' + checked(k) + '</td><td>' + grade(k) + '</td><td class="faint">' + (k.last ? esc(ago(k.last)) : '') + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }

    node.addEventListener('click', function (e) {
      e.stopPropagation();
      var t = e.target.closest('[data-v2]'); if (!t || t.disabled) return;
      var v = t.dataset.v;
      switch (t.dataset.v2) {
        case 'reload': load(false); return;
        case 'kid': R.open = R.open === v ? '' : v; R.miss = false; paint(); return;
        case 'miss': R.miss = !!v; paint(); return;
        case 'q': R.q = R.q === v ? '' : v; paint(); return;
        case 'hist': var k = R.data.students.filter(function (x) { return x.code === v; })[0]; if (k) ctx.history(R.id, k); return;
        case 'full':
          var it = R.data.items.filter(function (x) { return x.id === v; })[0], on = !it.full, id = R.id;
          t.disabled = true; t.textContent = 'Saving...';
          ctx.askNow('checkFullAll', { id: id, q: it.id, on: on }).then(function (x) {
            if (!x || !x.ok) { ctx.toast('Not saved: ' + ctx.problem(x), null, true); paint(); return; }
            ctx.toast(on ? 'Everyone who answered ' + nm(it) + ' has full points.' : nm(it) + ' goes by its own answers again.');
            load(true);
          }, function () { ctx.toast('Not saved: ' + ctx.problem(null), null, true); paint(); });
      }
    });
    function savePts(t) {
      var key = t.dataset.pts.split('|'), it = R.data.items.filter(function (x) { return x.id === key[1]; })[0], raw = t.value.trim(), pts = raw === '' ? null : Number(raw), was = t.defaultValue;
      if (pts != null && !(pts >= 0 && pts <= it.of)) { ctx.toast('Give between 0 and ' + num(it.of) + ' points.', null, true); t.value = was; return; }
      t.classList.add('saving'); t.defaultValue = t.value;   // (saved now: the next answer from the server may draw it again)
      ctx.askNow('checkTestGrade', { id: R.id, code: key[0], qid: it.id, pts: pts, key: t.dataset.key || undefined }).then(function (x) {
        t.classList.remove('saving');
        if (!x || !x.ok) { t.defaultValue = was; t.value = was; ctx.toast(x && x.error === 'changed' ? ctx.problem(x) : 'Not saved: ' + ctx.problem(x), null, true); if (x && x.error === 'changed') load(true); return; }
        ctx.toast(pts == null ? nm(it) + ' goes by its own points again.' : 'Saved: ' + num(pts) + ' / ' + num(it.of) + ' on ' + nm(it) + '.');
        load(true);
      }, function () { t.classList.remove('saving'); t.defaultValue = was; t.value = was; ctx.toast('Not saved: ' + ctx.problem(null), null, true); });
    }
    node.addEventListener('pointerdown', function (e) { R.listAt = e.target.tagName === 'SELECT' ? Date.now() : 0; });
    node.addEventListener('focusout', function () { R.listAt = 0; });
    ['input', 'keydown', 'keyup'].forEach(function (ev) { node.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter' && e.target.dataset && e.target.dataset.pts) e.target.blur(); }); });
    node.addEventListener('change', function (e) { e.stopPropagation(); if (e.target.dataset.pts) { savePts(e.target); return; } var n = e.target.dataset.vch; if (!n) return; R[n] = e.target.value; R.listAt = 0; paint(); });

    return {
      node: node,
      mount: function (spot, a, tab, lesson) {
        var fresh = R.id !== a.id || R.lesson !== !!lesson, turned = R.tab !== tab;
        if (fresh) { R.lesson = !!lesson; R.id = a.id; R.data = R.live = null; R.err = ''; R.per = 'all'; R.open = R.q = ''; R.miss = false; }
        R.tab = tab;
        if (node.parentNode !== spot) spot.appendChild(node);
        if (fresh || turned || !R.timer) { paint(); load(!!all()); }
        if (turned || !R.timer) { clearInterval(R.timer); R.timer = setInterval(function () { if (document.hidden || !document.body.contains(node)) return; load(true); }, tab === 'live' ? LIVE_MS : REST_MS); }
      },
      stop: function () { clearInterval(R.timer); R.timer = 0; },
      reload: function () { load(true); }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

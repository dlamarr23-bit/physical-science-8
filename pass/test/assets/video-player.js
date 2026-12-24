/* VIDEO PLAYER (2026-12-22): our own player for a link to a video file (.mp4, .webm, .m4v), like the ones on the class video site.
   QKINDS.embed (question-kinds.js) uses it on the student page and in the teacher's Student view; YouTube and Drive keep their own players.

   Captions: the same link ending in .vtt. When that file is there, the spoken words show in a bar BELOW the picture (never on it), with a
   Captions button (remembered on this device) and a Transcript (every line, the one being said is marked, a click or Enter jumps to it).
   No file, or one that can't be read = none of those buttons, and nothing is said about it.

   window.VIDEO_PLAYER = { make(x, box, opener) -> box      x = { src, link }; box = the .qk-video element; opener(link, class, words) = a new tab button
                           parse(text) -> [{ a, b, t }]     the lines of a .vtt file: start and end in seconds, and the words }
   The same video in the next question keeps its player, and the speed is kept for the visit. */
(function () {
  var KEY = 'ps8-video-captions', SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2], files = {}, count = 0, rate = 1, last = null;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function wanted() { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } }
  function keep(on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* only for this visit then */ } }
  function secs(t) { var p = t.replace(',', '.').split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; }
  function clock(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // &amp; &rsquo; &#8217; &#x27; ... : the browser knows them all, and a text box never runs anything
  var ta = document.createElement('textarea');
  function decode(t) { return t.replace(/&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);/gi, function (c) { ta.innerHTML = c; return ta.value; }).replace(/[\u200e\u200f]/g, ''); }
  // Read line by line, so a missing empty line never puts a time on the screen: a line with --> always starts a new caption
  var TIMES = /^\s*((?:\d+:)?\d\d:\d\d[.,]\d{3})[ \t]+-->[ \t]+((?:\d+:)?\d\d:\d\d[.,]\d{3})/;
  function parse(text) {
    text = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (!/^WEBVTT(?=[ \t\n]|$)/.test(text)) return [];
    var out = [], cur = null;
    function done() {
      if (!cur) return;
      var t = decode(cur.l.join(' ').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
      if (t && cur.b > cur.a) out.push({ a: cur.a, b: cur.b, t: t });
      cur = null;
    }
    text.split('\n').forEach(function (l) {
      if (l.indexOf('-->') !== -1) {
        var m = TIMES.exec(l);
        if (cur && /^\s*\d+\s*$/.test(cur.l[cur.l.length - 1] || '')) cur.l.pop();   // the number of this caption, not words of the one above
        done();
        if (m) cur = { a: secs(m[1]), b: secs(m[2]), l: [] };
      } else if (!l.trim()) done();
      else if (cur) cur.l.push(l);
    });
    done();
    return out.sort(function (x, y) { return x.a - y.a; });
  }
  // The words of a video, or null when the site could not say just now. Words, or a real "not there", are remembered for the visit, so
  // the same video in another question asks for nothing.
  function cuesFor(src) {
    var u, k;
    try { u = new URL(src, location.href); } catch (e) { return Promise.resolve([]); }
    if (!window.fetch || !/\.\w+$/.test(u.pathname)) return Promise.resolve([]);
    u.pathname = u.pathname.replace(/\.\w+$/, '.vtt'); u.hash = ''; k = u.href;
    if (!files[k]) {
      files[k] = fetch(k, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
        if (r.ok) return r.text().then(parse);
        if (r.status === 404 || r.status === 410) return [];
        throw new Error('busy');
      }).catch(function () { delete files[k]; return null; });
    }
    return files[k];
  }

  function make(x, box, opener) {
    // The next question has the same video: the same player goes on. (Put back in the same moment it was taken off the page, it does not
    // even stop.) Only on the student page, which shows one question at a time.
    if (last && last.src === x.src && last.shown && !last.box.isConnected && document.querySelector('.sck-ts-app')) { last.again(); return last.box; }
    var id = 'qkv' + (++count), frame = el('div', 'qk-frame'), v = el('video'), bar = el('div', 'qkv-bar'), me = { src: x.src, box: box, shown: false, again: again }, cues = [], now = -2, timer = 0, on = wanted();
    var cap = null, capBtn = null, trBtn = null, tr = null, lines = [], held = 0, longest = '', settled = false;
    last = me;
    box.classList.add('qkv');
    v.controls = true; v.preload = 'metadata'; v.setAttribute('playsinline', ''); v.title = 'Video';
    // the browser's own full screen would show the picture without the words under it, so the Full screen button here does it
    v.setAttribute('controlsList', 'nodownload nofullscreen noplaybackrate');
    v.src = x.src;
    frame.appendChild(v);
    box.appendChild(frame);

    /* the picture's own shape, so there are no black bars at its sides */
    v.addEventListener('loadedmetadata', function () { if (v.videoWidth && v.videoHeight) { box.style.setProperty('--qkv-r', String(v.videoWidth / v.videoHeight)); fit(); } });
    v.addEventListener('error', function () {
      if (frame.querySelector('.qkv-bad')) return;
      var b = el('div', 'qkv-bad'); b.setAttribute('role', 'alert');
      b.appendChild(el('b', null, 'This video did not load.'));
      var again = el('button', 'qkv-btn', 'Try again'); again.type = 'button';
      again.addEventListener('click', function () { frame.removeChild(b); v.load(); });
      b.appendChild(again);
      frame.appendChild(b);
    });

    function name(b, words) { b.textContent = b.title = words; }
    function btn(words, pressed) { var b = el('button', 'qkv-btn'); name(b, words); b.type = 'button'; if (pressed != null) b.setAttribute('aria-pressed', String(pressed)); return b; }
    var sp = el('select', 'qkv-speed');
    sp.setAttribute('aria-label', 'Speed'); sp.title = 'How fast it plays';
    SPEEDS.forEach(function (n) { var o = el('option', null, n + 'x speed'); o.value = String(n); o.selected = n === rate; sp.appendChild(o); });
    sp.addEventListener('change', function () { rate = v.defaultPlaybackRate = v.playbackRate = Number(sp.value); });
    v.defaultPlaybackRate = v.playbackRate = rate;   // the speed picked before, for the whole visit
    bar.appendChild(sp);

    /* Full screen: the whole player, so the words stay under the picture. In a test that is already full screen the browser comes back
       to it after. Where the browser says no, the player fills the window instead (a popover, so nothing on the page is above it). */
    var full = btn('Full screen'), filling = false, watch = null;
    function isFull() { return document.fullscreenElement === box || filling; }
    function sized() {
      var f = isFull();
      box.classList.toggle('full', f);
      name(full, f ? 'Close full screen' : 'Full screen');
      // the page put a message up (a break, a pause, time is up): it must be seen
      if (f && !watch) { watch = new MutationObserver(function (l) { if (l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && (/dialog/.test(n.getAttribute('role') || '') || n.querySelector('[role=dialog], [role=alertdialog]')); }); })) close(); }); watch.observe(document.body, { childList: true, subtree: true }); }
      if (!f && watch) { watch.disconnect(); watch = null; }
      fit();
      mark(true);
    }
    function esc(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); full.focus(); } }
    function fill() { if (!box.showPopover || !box.isConnected) return; box.setAttribute('popover', 'manual'); box.showPopover(); filling = true; document.addEventListener('keydown', esc, true); sized(); }
    function close() {
      if (document.fullscreenElement === box) document.exitFullscreen().catch(function () {});
      if (!filling) return;
      filling = false; document.removeEventListener('keydown', esc, true);
      if (box.isConnected) box.hidePopover();
      box.removeAttribute('popover'); sized();
    }
    full.addEventListener('click', function () {
      if (isFull()) close();
      else if (document.fullscreenEnabled && box.requestFullscreen) box.requestFullscreen().catch(fill);
      else fill();
    });
    box.addEventListener('fullscreenchange', sized);
    bar.appendChild(full);
    bar.appendChild(opener(x.link, 'qk-vopen', 'Open in a small window'));
    box.appendChild(bar);

    /* the words */
    function at(t) {
      // two at once: the one that started last, then the longer one again
      for (var k = cues.length - 1; k >= 0; k--) if (cues[k].a <= t + 0.02 && t < cues[k].b) return k;
      return -1;
    }
    function paint() {
      if (!cues.length) return;
      var k = at(v.currentTime);
      if (k === now) return;
      now = k;
      cap.firstChild.textContent = k < 0 ? '' : cues[k].t; cap.scrollTop = 0;
      mark();
    }
    // The line being said, kept in view in the transcript's own box unless the student is reading somewhere else in it
    function mark(jump) {
      if (!tr || tr.hidden) return;
      var k = now;
      if (k < 0) for (k = cues.length - 1; k > 0 && cues[k].a > v.currentTime; k--) { /* between lines: the last one said */ }
      lines.forEach(function (b, i) { if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      if (!lines[k] || (!jump && Date.now() < held)) return;
      if (tr.contains(document.activeElement) && !jump) return;
      tabTo(k);
      tr.scrollTop = lines[k].offsetTop - (tr.clientHeight - lines[k].offsetHeight) / 2;
    }
    function tabTo(k) { lines.forEach(function (b, i) { b.tabIndex = i === k ? 0 : -1; }); }
    function hold() { held = Date.now() + 5000; }
    function drawTranscript() {
      tr = el('div', 'qkv-tr'); tr.id = id + 't'; tr.hidden = true;
      tr.setAttribute('role', 'group'); tr.setAttribute('aria-label', 'Transcript. Up and down arrows move, Enter plays from that line.');
      cues.forEach(function (c, k) {
        var b = el('button', 'qkv-line'); b.type = 'button'; b.tabIndex = k ? -1 : 0;
        b.appendChild(el('span', 'qkv-time', clock(c.a))); b.appendChild(el('span', null, c.t));
        b.addEventListener('click', function () { held = 0; tabTo(k); v.currentTime = c.a + 0.01; paint(); });
        lines.push(b); tr.appendChild(b);
      });
      tr.addEventListener('keydown', function (e) {
        var k = lines.indexOf(document.activeElement), to = { ArrowDown: k + 1, ArrowUp: k - 1, Home: 0, End: lines.length - 1 }[e.key];
        if (k < 0 || to == null || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        if (lines[to]) { tabTo(to); lines[to].focus(); }
      });
      ['wheel', 'touchmove', 'pointerdown'].forEach(function (n) { tr.addEventListener(n, hold, { passive: true }); });
      box.appendChild(tr);
    }
    function setCap(want) { on = want; cap.hidden = !on; fit(); name(capBtn, on ? 'Captions: on' : 'Captions: off'); capBtn.setAttribute('aria-pressed', String(on)); }
    function words(list) {
      if (!list.length) return;
      cues = list; longest = list.reduce(function (m, c) { return c.t.length > m.length ? c.t : m; }, '');
      cap = el('div', 'qkv-cap'); cap.appendChild(el('span')); cap.setAttribute('role', 'group'); cap.setAttribute('aria-label', 'Captions');
      box.insertBefore(cap, bar);
      capBtn = btn('', on);
      capBtn.addEventListener('click', function () { setCap(!on); keep(on); });
      trBtn = btn('Transcript', false); trBtn.setAttribute('aria-controls', id + 't'); trBtn.setAttribute('aria-expanded', 'false'); trBtn.removeAttribute('aria-pressed');
      trBtn.addEventListener('click', function () {
        var open = tr.hidden;
        tr.hidden = !open; box.classList.toggle('reading', open);
        trBtn.setAttribute('aria-expanded', String(open)); name(trBtn, open ? 'Hide transcript' : 'Transcript');
        fit();
        if (open) { held = 0; mark(true); }
      });
      bar.insertBefore(trBtn, bar.firstChild); bar.insertBefore(capBtn, trBtn);
      setCap(on);
      drawTranscript();
      box.classList.add('has-words');
      now = -2; paint();
      if (!v.paused) go();
    }
    /* The room for the picture. Beside one question the picture gets what is left on the screen after the words, the buttons and all that is
       above the video (the question, side text). It is worked out from the things around it and never from the picture itself, so it is set
       once and stays put. Beside all the questions, and in full screen, the style sheet does it. */
    var seen = null, wide = 0, zoomed = null;
    function fit() {
      if (!box.isConnected) return;
      box.classList.remove('tight');
      size();
      var side = box.closest('.qk-side'), app = box.closest('.sck-ts-app'), art = box.closest('.sck-ts-q');
      if (!side || !app || !art || isFull()) return;
      var z = box.getBoundingClientRect().width / box.offsetWidth || 1, pane = box.closest('.sck-ts-qpane'), foot = app.querySelector('.sck-ts-foot');   // z: Display > Zoom
      var end = pane ? pane.getBoundingClientRect().bottom : window.innerHeight - (foot ? foot.offsetHeight : 0), up = pane ? pane.scrollTop : window.scrollY;
      // all questions on one page: the question's own card fits between the bars, wherever it is on the page
      var one = app.classList.contains('allq');
      if (one) { var bars = 0; ['.sck-ts-bar', '.sck-tp', '.sck-ts-help'].forEach(function (s) { var b = app.querySelector(s); if (b) bars += b.offsetHeight; }); end -= pane ? pane.getBoundingClientRect().top : bars; }
      function left() {
        if (one) up = 8 - art.getBoundingClientRect().top;
        var a = art.getBoundingClientRect(), s = side.getBoundingClientRect(), f = frame.getBoundingClientRect(), cols = side.closest('.qk-cols') || side, c = cols.getBoundingClientRect();
        var area = cols.querySelector('.sck-ts-answer'), below = area && area.getBoundingClientRect().top >= s.bottom - 1;
        // (the player's own end, not the column's: the column can be stretched by the answers next to it)
        var own = box.getBoundingClientRect().bottom - f.bottom, under = below ? a.bottom - f.bottom : own + a.bottom - c.bottom;
        if (!settled && !cap) under += 59 * z;   // the words are on their way
        var room = (end - (f.top + up) - under - 14 * z) / z;
        // answers under the video that can't fit too: the player itself still fits the screen
        return below && room < 150 ? Math.min(300, (end - own) / z - 60) : room;
      }
      var h = left();
      // too little, with the transcript open: the caption bar goes away (the transcript marks the line being said)
      if (h < 110 && tr && !tr.hidden && cap && !cap.hidden) { box.classList.add('tight'); h = left(); }
      function set() { box.style.setProperty('--qkv-h', Math.max(80, Math.floor(h)) + 'px'); }
      set();
      h = left(); set();   // again: a page that was too tall had a scroll bar, which made everything narrower
    }
    // How many lines the longest words need here: 2, or 3 and then the bar scrolls. The same for the whole video, so nothing moves.
    function size() {
      if (!cap || cap.hidden) return;
      var sp = cap.firstChild, was = sp.textContent;
      cap.style.setProperty('--qkv-n', '2');
      sp.textContent = longest;
      if (cap.scrollHeight > cap.clientHeight + 1) box.style.setProperty('--qkv-n', '3'); else box.style.setProperty('--qkv-n', '2');
      cap.style.removeProperty('--qkv-n');
      sp.textContent = was;
    }
    function look() {
      if (!window.ResizeObserver) { fit(); return; }
      if (seen) seen.disconnect();
      seen = new ResizeObserver(function (l) {
        if (!box.isConnected) return;
        me.shown = true;
        var w = box.offsetWidth;
        // its own height changes when the picture does: only a new width, or something above it, counts
        if (w === wide && l.every(function (e) { return e.target === box; })) return;
        wide = w; fit();
      });
      seen.observe(box);
      for (var p = box.previousElementSibling; p; p = p.previousElementSibling) seen.observe(p);
      var head = box.closest('.sck-ts-q') && box.closest('.sck-ts-q').querySelector('.sck-ts-qhead');
      if (head) seen.observe(head);
      if (zoomed) zoomed.disconnect();
      var app = box.closest('.sck-ts-app');
      if (app) { zoomed = new MutationObserver(fit); zoomed.observe(app, { attributes: true, attributeFilter: ['style'] }); }   // Display > Zoom
      wide = 0; fit();
    }
    function later() { Promise.resolve().then(function () { if (box.isConnected) look(); }); }   // once the page has put it in its place, before anything is drawn
    function again() { later(); if (!v.paused) go(); }
    window.addEventListener('resize', function () { fit(); });
    later();

    function go() { clearInterval(timer); if (cues.length) timer = setInterval(function () { if (!v.isConnected) { clearInterval(timer); if (filling) close(); return; } paint(); }, 100); }
    v.addEventListener('play', go);
    v.addEventListener('pause', function () { clearInterval(timer); paint(); });
    v.addEventListener('seeking', paint); v.addEventListener('seeked', paint); v.addEventListener('timeupdate', paint);
    // No answer just now (the site was busy, no internet): asked again a few times, and when it is played
    var tries = 0, asking = false, wait = 0;
    function askWords() {
      if (asking || settled) return;
      asking = true; tries++; clearTimeout(wait);
      cuesFor(x.src).then(function (list) {
        asking = false;
        if (list) { settled = true; words(list); fit(); }
        else if (tries < 4) wait = setTimeout(function () { if (box.isConnected) askWords(); }, [2000, 8000, 30000][tries - 1]);
      });
    }
    v.addEventListener('play', function () { if (tries < 12) askWords(); });
    askWords();
    return box;
  }
  window.VIDEO_PLAYER = { make: make, parse: parse };
})();

/* THE SCREEN AFTER TURNING IN (Donny, 2026-12-31: "I would like to automate this process where one of these pops up automatically if their score meets
   the criteria"). His pictures fill the page for a moment, with the score under them; See my results closes it.
   He chooses them on the class website's /screens page: score ranges, and which assignment types each one is for. Which one a student gets, and what they
   have seen already, is the website's work (physical-science-8 app-source/server/screens.js and game-server/src/screens.js).
   Used by the Test and Classwork page (showDone in self-check-test.js), the Video Check page (video-host.js), and /screens itself, for Try it. It brings its
   own look, so it needs no stylesheet. The results never wait for it: no answer in 4 seconds = no screen. */
(function () {
  'use strict';
  var ASK_MS = 4000, CSS = '.scrn{position:fixed;inset:0;z-index:2147483000;background:#0b0e14;overflow:hidden;font-family:Poppins,system-ui,"Segoe UI",sans-serif;display:flex;flex-direction:column}' +
    'html.scrn-on{overflow:hidden!important;scrollbar-gutter:auto!important}.scrn *{box-sizing:border-box}' +
    '.scrn-blur{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(24px) brightness(.5)}' +
    '.scrn-pic{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}' +
    '.scrn-in{position:relative;width:min(100vw,calc((100vh - var(--foot,78px)) * 2.02));width:min(100vw,calc((100dvh - var(--foot,78px)) * 2.02));max-height:100%;aspect-ratio:2.02;animation:scrnIn .45s cubic-bezier(.2,1.3,.4,1)}' +
    '.scrn-in>*{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border:0;display:block}' +
    '.scrn-in iframe{pointer-events:none}' +
    'a.scrn-in{cursor:pointer}' +
    '@keyframes scrnIn{from{transform:scale(.55);opacity:0}}' +
    '.scrn-foot{position:relative;min-height:78px;background:#fff;color:#1b1f2a;display:flex;flex-wrap:wrap;align-items:center;gap:8px 22px;padding:10px 28px;font-size:18px;line-height:1.3}' +
    '.scrn-foot b{font-size:34px;line-height:1;font-weight:700;white-space:nowrap}.scrn-foot em{font-style:normal;font-weight:800;font-size:34px;line-height:1;color:#1d4ed8}' +
    '.scrn-foot p{flex:1 1 160px;margin:0;font-weight:600;color:#4a5063}' +
    '.scrn-b{display:inline-flex;align-items:center;border:0;border-radius:8px;font:700 19px/1.2 Poppins,system-ui,"Segoe UI",sans-serif;padding:14px 26px;min-height:52px;background:#1f6b45;color:#fff;cursor:pointer;text-decoration:none}' +
    '.scrn-b:hover{background:#17543a}.scrn-b.ec{background:#f4b400;color:#1b1f2a}.scrn-b.ec:hover{background:#ffc62b}' +
    '.scrn-b:focus-visible,a.scrn-in:focus-visible{outline:4px solid #1d4ed8;outline-offset:3px}' +
    '@media(max-width:700px){.scrn{--foot:150px}.scrn-foot{padding:10px 14px;font-size:16px}.scrn-foot b,.scrn-foot em{font-size:26px}.scrn-b{font-size:17px;padding:12px 18px}}' +
    '@media(prefers-reduced-motion:reduce){.scrn-in{animation:none}}';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function still() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  var OWN = /^(\/assets\/screens\/[a-z0-9-]+\.(mp4|webp)|\/api\/images\/[0-9a-f]{64})$/, SLIDE = /^https:\/\/docs\.google\.com\/presentation\/d\/e\/[\w-]+\/embed$/;

  // The moving picture: a clip, a picture or GIF he added, or a published Google Slide (its GIFs move by themselves)
  function art(s) {
    var n;
    if (SLIDE.test(s.src)) { n = el('iframe'); n.title = s.n || 'A screen from your teacher'; n.src = s.src + '?start=false&loop=false&rm=minimal'; n.tabIndex = -1; return n; }
    if (/\.mp4$/.test(s.src) && !still()) {
      n = el('video'); n.muted = true; n.loop = true; n.autoplay = true; n.playsInline = true; n.setAttribute('muted', ''); n.setAttribute('playsinline', '');
      if (s.still) n.poster = s.still;
      n.setAttribute('role', 'img'); n.setAttribute('aria-label', s.n || ''); n.disablePictureInPicture = true;
      n.src = s.src;
      // a clip that can't play is still his picture
      n.addEventListener('error', function () { if (s.still && n.parentNode) n.parentNode.replaceChild(pic(s.still, s.n), n); });
      var p = n.play && n.play(); if (p && p.catch) p.catch(function () {});
      return n;
    }
    return pic(/\.mp4$/.test(s.src) ? s.still : s.src, s.n);
  }
  function pic(src, name) { var n = el('img'); n.alt = name || ''; n.src = src; n.draggable = false; return n; }

  // o: { s, ec, score: '34 / 40', pct: 85, words, button, closed() }
  function show(o) {
    if (!o.s || !(OWN.test(o.s.src) || SLIDE.test(o.s.src))) return null;
    if (!document.getElementById('scrnCss')) { var st = el('style'); st.id = 'scrnCss'; st.textContent = CSS; document.head.appendChild(st); }
    var old = document.querySelector('.scrn'); if (old) old.remove();
    var box = el('div', 'scrn'), back = document.activeElement, over = false;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', o.s.n || 'A screen from your teacher');
    var behind = o.s.still || (OWN.test(o.s.src) && !/\.mp4$/.test(o.s.src) ? o.s.src : '');
    if (behind) { var bl = el('div', 'scrn-blur'); bl.style.backgroundImage = 'url("' + behind + '")'; box.appendChild(bl); }
    var mid = el('div', 'scrn-pic'), inn = el(o.ec ? 'a' : 'div', 'scrn-in');
    if (o.ec) { inn.href = '/extra-credit'; inn.target = '_blank'; inn.rel = 'noopener'; inn.setAttribute('aria-label', (o.s.n || 'Extra Credit') + '. Opens the Extra Credit page.'); }   // one of his says Click on me
    inn.appendChild(art(o.s)); mid.appendChild(inn); box.appendChild(mid);
    var foot = el('div', 'scrn-foot');
    if (o.score) foot.appendChild(el('b', null, o.score));
    foot.appendChild(el('em', null, o.pct + '%'));
    foot.appendChild(el('p', null, o.words || ''));
    if (o.ec) { var ec = el('a', 'scrn-b ec', 'Extra Credit'); ec.href = '/extra-credit'; ec.target = '_blank'; ec.rel = 'noopener'; foot.appendChild(ec); }
    var go = el('button', 'scrn-b', o.button || 'See my results'); go.type = 'button'; foot.appendChild(go);
    box.appendChild(foot);
    function close() {
      if (over) return; over = true;
      document.removeEventListener('keydown', keys, true);
      box.remove();
      document.documentElement.classList.remove('scrn-on');
      if (back && back.focus && document.contains(back)) back.focus();
      if (o.closed) o.closed();
    }
    function keys(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var all = [].slice.call(box.querySelectorAll('a[href], button')), i = all.indexOf(document.activeElement);
      e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
    go.addEventListener('click', close);
    document.addEventListener('keydown', keys, true);
    document.body.appendChild(box);
    document.documentElement.classList.add('scrn-on');
    go.focus();
    return { close: close };
  }

  function ask(r) {
    var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ASK_MS);
    return fetch('/api/screens/pick', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(r), signal: c ? c.signal : undefined })
      .then(function (x) { return x.ok ? x.json() : null; }).catch(function () { return null; }).then(function (x) { clearTimeout(t); return x; });
  }
  // The whole percent a range is looked up with: rounding never makes a 100% out of less
  function percent(score, outOf) { var p = outOf > 0 ? score / outOf * 100 : 0, n = Math.round(p); return Math.max(0, Math.min(100, p < 100 && n >= 100 ? 99 : n)); }

  // After turning in, or when turned in work is opened again. o: { who: { k, t } from Google, id, att, fresh, preview, score, outOf, pct, waits (the score doesn't show
  // yet), line, words, again(open) (puts the button that shows it again) }. Gives a promise: done when the student has closed it, or there is none.
  function after(o) {
    return new Promise(function (done) {
      var w = o.who;
      if (!w || !w.t || (!w.k && !o.preview) || (o.preview && !o.fresh) || (!o.waits && !(o.outOf > 0))) return done();
      var r = { a: o.id + (o.att > 1 ? '#' + o.att : ''), t: w.t, f: o.fresh ? 1 : 0 }, p = o.waits ? 0 : o.pct == null ? percent(o.score, o.outOf) : percent(o.score < o.outOf ? Math.min(99, o.pct) : o.pct, 100);
      if (o.preview) r.pv = 1; else r.k = w.k;
      if (o.waits) { if (o.preview) return done(); r.w = 1; } else r.p = p;
      ask(r).then(function (x) {
        if (!x || !x.s || (o.gone && o.gone())) return done();
        var open = function (then) { if (!show({ s: x.s, ec: x.ec, score: o.line, pct: o.waits || o.pct == null ? p : o.pct, words: o.words, button: o.button, closed: then })) { if (then) then(); } };
        if (o.again) o.again(function () { open(); });
        if (x.again) return done();
        open(done);
      });
    });
  }
  window.SCK_SCREENS = { show: show, after: after, art: art, percent: percent };
})();

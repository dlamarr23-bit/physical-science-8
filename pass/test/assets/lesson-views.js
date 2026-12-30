/* What the projector and a student's screen show for each slide, on the Live Lesson's Questions tab (Donny, 2026-12-29: "see what the projector view will be as
   well as the student view for each slide"). Nothing is drawn here: every view is the real page (/pass/test/lesson/ and its board) in a frame, made small.
   With &show=1 those pages ask Google for nothing and save nothing (lesson-host.js, SHOW): this file hands them the slide, with what he is typing right now.
   Frames are made when their card comes near the screen and let go when it is far away. A frame that moves in the page loads again, so they live in .lv-pair,
   which the editor (tests/sheet-editor.js) never draws again while he types. */
(function (root) {
  'use strict';
  var KINDS = [['board', 'Projector', 1280, 720], ['student', 'Student', 1366, 657]], TYPES = { text: 'Write words', number: 'Type a number', choice: 'Choice', poll: 'Poll', draw: 'Draw', drag: 'Drag', answer: 'Answer slide', none: 'No question' };
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function kindOf(k) { return KINDS.filter(function (x) { return x[0] === k; })[0]; }

  // o: { id(): the lesson, deck(): { title, ratio, slides } or null }
  root.LESSON_VIEWS = function (o) {
    var frames = [], row = function () { return null; }, big = null, last = 'board', near = null, far = null;

    /* ---------- a frame ---------- */
    function make(kind, u, box, live) {
      var K = kindOf(kind), f = mk('iframe'), F = { kind: kind, u: u, f: f, box: box, ready: false, t: 0, live: live };
      f.title = K[1] + ' view'; f.width = K[2]; f.height = K[3]; f.style.width = K[2] + 'px'; f.style.height = K[3] + 'px';
      if (!live) { f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); }
      f.src = '/pass/test/lesson/' + (kind === 'board' ? 'teacher/' : '') + '?a=' + encodeURIComponent(o.id()) + (kind === 'board' ? '&mode=board' : '') + '&show=1';
      box.appendChild(f); frames.push(F); fit(F);
      return F;
    }
    function drop(F) { clearTimeout(F.t); frames.splice(frames.indexOf(F), 1); F.f.remove(); F.box.classList.remove('on'); }
    function fit(F) { var K = kindOf(F.kind), w = F.box.clientWidth; if (w) F.f.style.transform = 'scale(' + w / K[2] + ')'; }
    var sizes = root.ResizeObserver ? new ResizeObserver(function (l) { l.forEach(function (e) { frames.forEach(function (F) { if (F.box === e.target) fit(F); }); }); }) : null;

    /* ---------- what it shows ---------- */
    function tell(F) {
      var d = o.deck(), at = d && d.slides.filter(function (s) { return s.id === F.u; })[0];
      if (!F.ready || !at || !F.f.contentWindow) return;
      var mine = function (s) { var r = row(s.id); return r ? r.now : s.mark; };
      // Only this slide has a picture and moving things: the others are there for "slide 5 of 59"
      var list = d.slides.map(function (s) {
        var m = mine(s), x = { id: s.id, n: s.n, v: s.v, mark: m, prompt: s.prompt, cut: s.cut, pic: false, u: '', fx: null };
        if (s === at) { x.pic = !!s.u; x.u = s.u; x.fx = s.fx; }
        if (m.t === 'answer') x.forN = (d.slides.filter(function (y) { return y.id === m.f; })[0] || {}).n || 0;
        return x;
      });
      F.f.contentWindow.postMessage({ lsShow: JSON.parse(JSON.stringify({ title: d.title, ratio: d.ratio, at: F.u, slides: list })) }, location.origin);
    }
    function soon(F, ms) { clearTimeout(F.t); F.t = setTimeout(function () { tell(F); }, ms); }
    root.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || !e.data.ls) return;
      var F = frames.filter(function (x) { return x.f.contentWindow === e.source; })[0];
      if (!F) return;
      if (e.data.ls === 'ready') { F.ready = true; tell(F); }
      else if (e.data.ls === 'drawn') F.box.classList.add('on');
      else if (e.data.ls === 'key' && big && F.live) key(e.data.key);
    });

    /* ---------- the two small ones in a card ---------- */
    function fill(p) {
      var u = p.getAttribute('data-lv'), r = row(u);
      if (!r) return;
      KINDS.forEach(function (K) {
        var v = mk('div', 'lv-v lv-' + K[0]), box = mk('div', 'lv-box'), b = mk('button', 'lv-go'), src = r.src;
        if (src) { var i = mk('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.src = src; box.appendChild(i); }   // until the page has drawn
        b.type = 'button'; b.title = 'Make it bigger'; b.setAttribute('aria-label', K[1] + ' view of slide ' + r.slide + ', bigger');
        b.addEventListener('click', function () { open(K[0], u, b); });
        v.appendChild(box); v.appendChild(mk('span', 'lv-cap', K[1])); v.appendChild(b); p.appendChild(v);
      });
    }
    function show(p) {
      if (p.lvOn || !p.isConnected) return;
      p.lvOn = true;
      KINDS.forEach(function (K) { var box = p.querySelector('.lv-' + K[0] + ' .lv-box'); if (!box) return; make(K[0], p.getAttribute('data-lv'), box, false); if (sizes) sizes.observe(box); });
    }
    function hide(p) { p.lvOn = false; frames.filter(function (F) { return p.contains(F.box); }).forEach(drop); }
    if (root.IntersectionObserver) {
      near = new IntersectionObserver(function (l) { l.forEach(function (e) { var p = e.target; clearTimeout(p.lvT); if (e.isIntersecting) p.lvT = setTimeout(function () { show(p); }, 180); }); }, { rootMargin: '150px' });   // (not the ones he scrolls past)
      far = new IntersectionObserver(function (l) { l.forEach(function (e) { if (!e.isIntersecting) { clearTimeout(e.target.lvT); hide(e.target); } }); }, { rootMargin: '600px' });
    }
    function look(box, byU) {   // the editor drew its cards
      row = byU;
      frames.filter(function (F) { return !F.box.isConnected; }).forEach(drop);
      [].forEach.call(box.querySelectorAll('.lv-pair'), function (p) { if (p.firstChild) return; fill(p); if (near) { near.observe(p); far.observe(p); } else show(p); });
    }

    /* ---------- one, big ---------- */
    function open(kind, u, from) {
      if (big) return;
      var d = mk('dialog', 'lv-big'), h = mk('div', 'lv-top'), seg = mk('div', 'lv-seg'), stage = mk('div', 'lv-stage'), foot = mk('p', 'lv-say');
      big = { d: d, u: u, from: from, box: {}, stage: stage, foot: foot, seg: seg };
      d.setAttribute('aria-label', 'What the class sees');
      seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Which screen');
      KINDS.forEach(function (K) { var b = mk('button', '', K[1]); b.type = 'button'; b.setAttribute('data-kind', K[0]); b.addEventListener('click', function () { pick(K[0]); }); seg.appendChild(b); });
      big.back = arrow('‹', 'The slide before', -1); big.where = mk('b', 'lv-where'); big.next = arrow('›', 'The next slide', 1);
      var x = mk('button', 'lv-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close);
      [seg, big.back, big.where, big.next, x].forEach(function (n) { h.appendChild(n); });
      d.appendChild(h); d.appendChild(stage); d.appendChild(foot);
      d.addEventListener('close', done); d.addEventListener('click', function (e) { if (e.target === d) close(); });
      d.addEventListener('keydown', function (e) { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); key(e.key); } });
      document.body.appendChild(d); d.showModal(); root.addEventListener('resize', size);
      pick(kind); seg.querySelector('[aria-pressed="true"]').focus();
    }
    function arrow(t, say, by) { var b = mk('button', 'lv-ar', t); b.type = 'button'; b.setAttribute('aria-label', say); b.addEventListener('click', function () { step(by); }); return b; }
    function ids() { var d = o.deck(); return d ? d.slides.map(function (s) { return s.id; }) : []; }
    function pick(kind) {
      last = kind;
      if (!big.box[kind]) { var b = big.box[kind] = mk('div', 'lv-box'); big.stage.appendChild(b); make(kind, big.u, b, true); }
      Object.keys(big.box).forEach(function (k) { big.box[k].hidden = k !== kind; });
      [].forEach.call(big.seg.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-kind') === kind)); });
      words(); size();
    }
    function size() {
      if (!big) return;
      var K = kindOf(last), w = big.stage.clientWidth, h = big.stage.clientHeight, s = Math.min(w / K[2], h / K[3]), b = big.box[last];
      b.style.width = Math.floor(K[2] * s) + 'px'; b.style.height = Math.floor(K[3] * s) + 'px';
      frames.forEach(function (F) { if (F.box === b) fit(F); });
    }
    function words() {
      var d = o.deck(), all = ids(), i = all.indexOf(big.u), r = row(big.u);
      big.where.textContent = 'Slide ' + (r ? r.slide : i + 1) + ' of ' + (d && d.slides.length ? d.slides[d.slides.length - 1].n : all.length) + (r ? ': ' + TYPES[r.now.t] : '');
      big.back.disabled = i < 1; big.next.disabled = i >= all.length - 1;
      big.foot.textContent = last === 'board' ? 'What the class sees on the projector while you teach it live.' : 'What a student sees on a Chromebook while you teach it live. You can try it: nothing is saved.';
    }
    function step(by) {
      var all = ids(), u = all[all.indexOf(big.u) + by];
      if (!u) return;
      big.u = u; frames.forEach(function (F) { if (F.live) { F.u = u; tell(F); } }); words();
    }
    function key(k) { if (k === 'Escape') close(); else step(k === 'ArrowLeft' ? -1 : 1); }
    function close() { if (big) big.d.close(); }
    function done() {
      var b = big; if (!b) return;
      big = null; root.removeEventListener('resize', size); frames.filter(function (F) { return F.live; }).forEach(drop); b.d.remove();
      if (b.from && b.from.isConnected) b.from.focus({ preventScroll: true });
    }

    return {
      look: look,
      changed: function (u) { frames.forEach(function (F) { if (F.u === u) soon(F, 200); }); },   // he changed what students do on it
      fresh: function () { frames.forEach(function (F) { soon(F, 0); }); }   // the deck's videos and moving pictures came, or new slides
    };
  };
})(window);

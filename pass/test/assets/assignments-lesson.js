/* The Live Lesson on the teacher's page (2026-12-29, DESIGN-live-lesson.md): the Questions tab (his Google Slides deck, brought over and updated here, and
   what students do on each slide), its card on Settings, and the words its Results use (the Video Check's Results, assignments-video.js).
   What students do on a slide is edited with the editor of the old Live Lesson Sheets (tests/sheet-editor.js), put inside this page.
   The server is apps-script/SelfCheckLesson.gs. Buttons carry data-ls. */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function many(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function page(id, mode) { return '/pass/test/lesson/teacher/?a=' + encodeURIComponent(id) + '&mode=' + mode; }
  function buttons(id, big) {
    return '<a class="b ' + (big ? 'main ' : 'sm ') + 'vd-live" href="' + esc(page(id, 'remote')) + '" target="_blank" rel="noopener" title="Start the lesson, move the slides and see every answer. Your laptop or phone.">☰ Remote</a> ' +
      '<a class="b ' + (big ? '' : 'sm ') + 'vd-live" href="' + esc(page(id, 'board')) + '" target="_blank" rel="noopener" title="The slide and the answers you show, for the computer on the projector.">▶ Projector</a>';
  }
  root.ASG_LT = { page: page, buttons: buttons };

  // ctx: { main, ask, problem, toast, confirm(title, text, yes, go), pic, IN, changed(id) }
  root.ASG_LESSON = function (ctx) {
    var VIEWS = root.LESSON_VIEWS && root.LESSON_VIEWS({ id: function () { return X.id; }, deck: function () { return X.d; } });
    var X = { id: '', d: null, err: '', job: null, other: false, typed: '' }, node = null, ED = null, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

    /* ================= Settings ================= */
    function cardHtml(a, P) {
      var id = a.id, on = P.sv(id, 'tsLesson') === true, pts = a.points || 10, stay = Number(P.sv(id, 'lsStay')); if (!isFinite(stay)) stay = 0.2;
      var b = P.tg(id, 'tsLesson', 'Teach slides live', on ? 'Your Google Slides are on every student\'s screen, with a question on any slide you like.' : 'Put your Google Slides on every student\'s screen, with questions on the slides.');
      if (!on) return b;
      var live = Math.round(pts * stay * 100) / 100, ans = Math.round((pts - live) * 100) / 100;
      b += P.solo('How will they do it?', P.sv(id, 'lsWait') === true ? 'A class gets the slides when you start its live lesson. After you end it, that class goes Self Paced.' : 'They can start right away, Self Paced. You can still teach it live with a class.',
        P.seg(id, 'lsWait', [[true, 'Together first, then Self Paced'], [false, 'Self Paced']]) + '<p class="nm mt4">' + buttons(id) + ' <span class="why">Each opens in a new tab.</span></p>');
      b += '<div class="means mt"><b>' + many(ans, 'point') + '</b> for answering the question slides, and <b>' + many(live, 'point') + '</b> for being there for the live lesson.</div>';
      b += '<div class="nums mt">' + P.numIn(id, 'lsStay', 'Being there counts (%)', 'of the grade. 20 of 10 points = 2 points', 'pct') + P.numIn(id, 'lsPresent', 'All of it from (%)', '80 leaves room for a slow start', 'pct') + P.numIn(id, 'roundTo', 'Round grades to', '0.5 = half points, 1 = whole') + '</div>';
      b += P.tg(id, 'lsAbsent', 'Absent students can earn those points too', 'By answering every question slide, Self Paced.');
      b += P.tg(id, 'showGrade', 'Show students their grade as they go', 'It changes with each slide they answer.');
      b += P.tg(id, 'blockPaste', 'No pasting into answers', 'They have to type in their own words.');
      b += P.tg(id, 'lockAfterTurnIn', 'Students can still add to answers after "I\'m finished"', 'Until it closes. Off = I\'m finished locks their answers.', '', true);
      return b + '<p class="why nm mt"><button type="button" data-act="tab" data-v="questions" class="b sm">The slides are on the Questions tab ›</button></p>';
    }

    /* ================= Questions ================= */
    function bar() {
      var d = X.d, j = X.job, none = !d.slides.length, h = '';
      if (j) return '<div class="ls-job" role="status"><b>' + esc(j.say) + '</b><div class="ls-bar"><span style="width:' + Math.round(j.part * 100) + '%"></span></div><small>Keep this page open until it is done.</small></div>';
      if (none || X.other) h += '<label class="se-lab" for="lsLink">' + (none ? 'Your Google Slides link' : 'The link of the other deck') + '</label><div class="ls-row"><input class="field" id="lsLink" type="text" autocomplete="off" placeholder="https://docs.google.com/presentation/d/..." value="' + esc(X.typed || (none ? d.link : '')) + '"><button type="button" class="b main" data-ls="get">Get the slides</button>' + (none ? '' : '<button type="button" class="b" data-ls="cancel">Cancel</button>') + '</div>' +
        (none ? '<p class="why nm mt4">Open your deck in Google Slides, copy the address at the top, and paste it here. Questions you already made with the Class Pass panel or Pear Deck come over with it.</p>' : '<p class="why nm mt4">A slide that is in both decks keeps its question.</p>');
      else h += '<div class="ls-row"><b class="ls-deck">' + esc(d.title || 'Your deck') + '</b><span class="why">' + many(d.slides.length, 'slide') + ', ' + many(d.slides.filter(function (s) { return !/^(none|answer)$/.test(s.mark.t); }).length, 'question') + (d.at ? '. Pictures from ' + new Date(d.at).toLocaleString([], { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '') + '</span><span class="pt-grow"></span>' +
        '<button type="button" class="b main sm" data-ls="get" title="Press this after you change the deck in Google Slides">↻ Update the slides</button><a class="b sm" target="_blank" rel="noopener" href="' + esc(d.link) + '">Open the deck</a><button type="button" class="b sm" data-ls="other">Use another deck</button></div>';
      if (d.stale && !X.other) h += '<div class="warn">The deck was changed, and students still have the old slides. Press Update the slides.</div>';
      if (!none && !d.stale && !d.other && d.slides.some(function (s) { return s.mark.t !== 'answer' && !(s.fx && s.fx.bar) !== (s.mark.t === 'none') && !s.cut; })) h += '<div class="means mt">You changed what students do on a slide. Press Update the slides to change the banner on it too.</div>';
      if (!none && d.slides.some(function (s) { return !s.u; })) h += '<div class="warn">Some slides have no picture yet. Press Update the slides.</div>';
      if (X.err) h += '<div class="warn">' + esc(X.err) + '</div>';
      (X.notes || []).forEach(function (n) { h += '<div class="means mt">' + esc(n) + '</div>'; });
      return h;
    }
    function paint() {
      if (!node) return;
      var top = node.querySelector('.ls-top'), f = document.activeElement, was = f && f.id === 'lsLink';
      if (!X.d) { top.innerHTML = '<p class="kit-say">' + (X.err ? esc(X.err) + ' <button type="button" class="b sm" data-ls="again">Try again</button>' : 'Opening the slides...') + '</p>'; return; }
      top.innerHTML = bar();
      if (was && node.querySelector('#lsLink')) node.querySelector('#lsLink').focus();
      node.querySelector('.ls-ed').hidden = !X.d.slides.length || !!X.job;
    }
    // The editor's requests, as this program's
    function ask(action, q) {
      var id = X.id;
      if (action === 'checkSheetOpen') return ctx.ask('checkLessonSlides', { id: id }).then(function (r) {
        if (!r || !r.ok) return r;
        X.d = r; paint(); if (VIEWS) { VIEWS.fresh(); moving(id, r); }
        return { ok: true, kind: 'live', title: r.title, link: '', deck: r.link, cols: [], last: -1, video: {}, students: r.slides.reduce(function (n, s) { return Math.max(n, s.done || 0); }, 0),
          slides: r.slides.map(function (s) { return { id: s.id, n: s.n, mark: s.mark, done: s.done, words: s.prompt || '', cut: s.cut, pic: true, src: s.u }; }) };
      });
      if (action === 'checkSheetSlide') return ctx.ask('checkLessonMark', { id: id, slide: q.slide, was: q.was, mark: q.mark }).then(function (r) { if (r && r.ok) { X.d.slides.forEach(function (s) { if (s.id === q.slide) s.mark = r.mark; }); if (!X.job && !X.other) paint(); ctx.changed(id); } return r; });
      if (action === 'checkSheetSlidePics') return ctx.ask('checkLessonPics', { id: id, slides: q.slides });
      return Promise.resolve({ error: 'bad', message: 'Unknown request.' });
    }
    // The views also need the videos and moving pictures, which only what his remote gets has: they come a moment later
    function moving(id, d) {
      if (!d.slides.some(function (s) { return s.moving; })) return;
      ctx.ask('checkLessonState', { id: id }).then(function (r) {
        if (!r || !r.ok || X.d !== d) return;
        var by = {}; (r.slides || []).forEach(function (s) { by[s.id] = s; });
        d.slides.forEach(function (s) { var t = by[s.id]; if (t && t.fx && t.v === s.v) s.fx = t.fx; }); VIEWS.fresh();
      }, function () { /* the views stand still */ });
    }
    function load() {
      var id = X.id;
      if (ED) { ED.open(id); return; }
      ED = root.SHEET_EDITOR({ box: node.querySelector('.ls-ed'), ask: ask, problem: function (r) { X.err = ctx.problem(r); if (!X.d) paint(); return ctx.problem(r); }, pic: ctx.pic, IN: ctx.IN, inside: true, views: VIEWS });
      ED.open(id);
    }
    // The deck, step by step: read it, its pictures a few at a time (Google makes about one a second), then what moves
    function get(link) {
      var id = X.id, all = 0, notes = [], tries = 0;
      function say(t, p) { if (X.id === id) { X.job = { say: t, part: p }; paint(); } }
      function must(r) { if (!r || !r.ok) throw r || null; return r; }
      function pics(left) {
        if (!left.length) return null;
        say('Getting the slide pictures: ' + (all - left.length) + ' of ' + all, 0.1 + 0.8 * (all - left.length) / (all || 1));
        var now = left.slice(0, 8), rest = left.slice(8);
        return ctx.ask('checkLessonPicture', { id: id, slides: now }).then(function (r) {
          must(r);
          tries = r.made.length ? 0 : tries + 1;
          if (tries > 5) { notes.push(many(left.length, 'slide') + ' got no picture from Google. Wait a few minutes, then press Update the slides.'); return null; }
          if (r.slow) say('Google wants a short break. Going on by itself in a moment...', 0.1 + 0.8 * (all - rest.length - r.left.length) / all);
          return wait(r.slow ? 20000 : tries ? 3000 : 0).then(function () { return pics(tries ? rest.concat(r.left) : r.left.concat(rest)); });
        });
      }
      X.err = ''; X.notes = []; X.job = null; say('Reading your deck...', 0.04);
      ctx.ask('checkLessonDeck', link == null ? { id: id } : { id: id, link: link }).then(function (r) {
        must(r); all = r.ids.length; X.other = false; X.typed = '';
        if (r.dress) notes.push(r.dress);
        if (r.lost && r.lost.length) notes.push('Students answered ' + (r.lost.length === 1 ? 'slide ' + r.lost[0] + ', which isn\'t' : 'slides ' + r.lost.join(', ') + ', which aren\'t') + ' in the deck any more. Those answers don\'t count now.');
        return Promise.resolve(pics(r.ids)).then(function () { say(r.gifs ? 'Getting the moving pictures...' : 'Almost done...', 0.94); return ctx.ask('checkLessonMoving', { id: id }); });
      }).then(function (r) { must(r); notes = notes.concat(r.notes || []); done(''); }, function (r) { done(ctx.problem(r)); }).catch(function (r) { done(ctx.problem(r)); });
      function done(err) { ctx.changed(id); if (X.id !== id) return; X.job = null; X.err = err; X.notes = notes; if (!err) ctx.toast('The slides are ready.'); paint(); ED.reload(); }
    }
    function place() {
      var spot = ctx.main.querySelector('#asgLesson');
      if (!spot) return;
      if (!node) {
        node = document.createElement('div'); node.className = 'ls-box'; node.innerHTML = '<div class="ls-top"></div><div class="ls-ed"></div>';
        node.addEventListener('input', function (e) { e.stopPropagation(); if (e.target.id === 'lsLink') X.typed = e.target.value; });
        node.addEventListener('change', function (e) { e.stopPropagation(); });
        node.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && e.target.id === 'lsLink') node.querySelector('[data-ls="get"]').click(); });
        node.addEventListener('click', function (e) {
          e.stopPropagation();
          var t = e.target.closest('[data-ls]'), v = t && t.dataset.ls, el = node.querySelector('#lsLink');
          if (!v) return;
          if (v === 'other') { X.other = true; X.typed = ''; paint(); node.querySelector('#lsLink').focus(); }
          else if (v === 'cancel') { X.other = false; X.err = ''; paint(); }
          else if (v === 'again') { X.err = ''; paint(); load(); }
          else if (v === 'get') { if (el && !el.value.trim()) { X.err = 'Paste the link of your Google Slides first.'; paint(); node.querySelector('#lsLink').focus(); return; } get(el ? el.value.trim() : null); }
        });
      }
      if (node.parentNode !== spot) spot.appendChild(node);
      if (X.id !== spot.dataset.a) { X = { id: spot.dataset.a, d: null, err: '', job: null, other: false, typed: '' }; paint(); load(); }
    }
    return { card: cardHtml, place: place, busy: function () { return !!X.job; } };
  };
})(window);

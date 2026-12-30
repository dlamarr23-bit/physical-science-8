/* VIDEO CHECK, QUESTIONS WITH MORE THAN ONE PLACE TO ANSWER (2026-12-30; assessments/DESIGN-video-parts.md, part A)
   Matching, sort into groups, put in order, drag words, drag labels, dropdowns, match tables, mixed, label a picture, data tables, one or two words and click the
   picture, while the video is stopped. The page (video-check/Index.html) calls these from its question card and from the teacher's live screen; the drawing itself is
   question-kinds.js, question-tables.js and picture-labels.js, the same as on other Classwork. Loaded by scripts/test-video.js, before video-host.js.

   window.VC_PARTS = {
     kinds         the kinds drawn here            fixed   those whose choices are fixed: a red Check is a wrong try
     take(q, o)    what toQ (video-host.js) puts in a question for this page
     lead(q)       the words before the first blank, or null when the question's own words are used
     card(q, i, box, o)    a student's: o = { get(), set(answer), pick(n), locked }
     show(q, i, box, answer)    only to look at, with an answer in green (the teacher's screen)
     paint(box, result)    result = { status, marks } once checked, else null      redraw(box)   its answer was changed somewhere else
     right(q)      the right answer in the form an answer has (the teacher's page only: the server sends it there)
     fields        what can have the cursor
   }
   Answers are the server's own text (SelfCheckKinds.gs), kept and sent as it is. */
(function () {
  var LIKE = { match: 1, sort: 1, order: 1, dragwords: 1, labeldrag: 1, dropdown: 1, grid: 1, mixed: 0, boxes: 0, table: 0, exact: 0, elements: 0 };
  var FIELDS = ['kind', 'grid', 'blanks', 'reuse', 'boxes', 'fill', 'items', 'parts', 'table', 'cols'];
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function plain(t) { return window.SCK_RICH ? SCK_RICH.plain(t) : String(t == null ? '' : t); }
  function rich(n, t) { if (window.SCK_RICH && SCK_RICH.has(String(t))) SCK_RICH.into(n, String(t)); else n.textContent = t; }
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  // the question as question-kinds.js reads it
  function item(q) { return Object.assign({ id: q.id, q: q.text, img: q.img || '', imgCaption: q.imgCaption || '', choices: q.choices }, q.part || {}); }

  function take(q, o) {
    if (q.areas) { o.areas = q.areas; o.ownPic = true; return; }
    o.type = 'part'; o.fixed = LIKE[q.kind] === 1; o.ownPic = /^(labeldrag|boxes)$/.test(q.kind);
    if (q.choices) o.choices = q.choices;
    o.part = {};
    FIELDS.forEach(function (k) { if (q[k] != null) o.part[k] = q[k]; });
    if (q.rightText) o.rightText = q.rightText;
    if (q.key) o.key = q.key;
  }
  function lead(q) {
    if (!q.part || !/^(dropdown|dragwords|mixed)$/.test(q.part.kind)) return null;
    var b = el('span', 'sck-rich');
    b.appendChild(QKINDS.lead(item(q)));
    if (!b.textContent.trim() && !b.querySelector('img')) b.textContent = q.part.kind === 'dropdown' ? 'Choose the best answer in each box.' : q.part.kind === 'dragwords' ? 'Fill in each blank with a word from the word bank.' : 'Fill in each box.';
    return b;
  }

  /* the two this program draws in self-check-test.js, for this page */
  function tone(n, m) { n.classList.toggle('ck-ok', m === true); n.classList.toggle('ck-no', m === false); }
  function grid(it, area, ctx) {
    var t = el('table', 'vp-grid'), hr = el('tr'), body = el('tbody'), head = el('thead'), rows = [], v = String(ctx.get()).split(',');
    hr.appendChild(el('th', null, ''));
    it.choices.forEach(function (c) { var th = el('th'); th.scope = 'col'; rich(th, c.t); hr.appendChild(th); });
    head.appendChild(hr); t.appendChild(head);
    it.grid.forEach(function (words, r) {
      var tr = el('tr'), th = el('th'); th.scope = 'row'; rich(th, words); tr.appendChild(th);
      it.choices.forEach(function (c, k) {
        var td = el('td'), lab = el('label'), inp = el('input');
        inp.type = 'radio'; inp.name = 'vp-' + it.id + '-' + r + (ctx.readOnly ? '-look' : ''); inp.value = String(k + 1); inp.checked = v[r] === inp.value; inp.disabled = !!ctx.readOnly;
        inp.setAttribute('aria-label', plain(words) + ': ' + plain(c.t));
        inp.addEventListener('change', function () { var a = String(ctx.get()).split(','); while (a.length < it.grid.length) a.push(''); a[r] = inp.value; ctx.set(a.slice(0, it.grid.length).join(',')); });
        lab.appendChild(inp); td.appendChild(lab); tr.appendChild(td);
      });
      body.appendChild(tr); rows.push(tr);
    });
    t.appendChild(body); area.appendChild(t);
    return { mark: function (m) { rows.forEach(function (tr, r) { tone(tr, m ? m[r] : null); }); } };
  }
  function boxes(it, area, ctx) {
    var B = it.boxes || [], v = String(ctx.get()).split('|').map(function (x) { return x.trim(); }), nodes;
    while (v.length < B.length) v.push('');
    nodes = B.map(function (b, k) {
      var t = el('textarea', 'vp-lbox');
      t.rows = 1; t.maxLength = 80; t.value = v[k]; t.spellcheck = false; t.autocomplete = 'off'; t.placeholder = String(k + 1); t.disabled = !!ctx.readOnly;
      t.setAttribute('aria-label', 'Box ' + (k + 1) + (b.label && !/^Box \d+$/.test(b.label) ? ' (' + b.label + ')' : ''));
      t.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
      t.addEventListener('input', function () {
        if (/[\r\n]/.test(t.value)) t.value = t.value.replace(/\s*[\r\n]+\s*/g, ' ');
        v[k] = t.value.replace(/\|/g, '/');
        ctx.set(v.some(function (x) { return x.trim(); }) ? v.slice(0, B.length).join(' | ') : '');
      });
      return t;
    });
    area.appendChild(el('p', 'vp-hint', it.fill ? 'Fill in the boxes.' : 'Type a label in each box.'));
    if (it.img) {
      var wrap = el('div', 'vp-lpic'), im = el('img');
      im.src = it.img; im.alt = it.imgCaption || 'Picture to label'; wrap.appendChild(im);
      nodes.forEach(function (t, k) { var b = B[k]; t.style.left = b.x + '%'; t.style.top = b.y + '%'; t.style.width = b.w + '%'; t.style.height = b.h + '%'; wrap.appendChild(t); });
      area.appendChild(wrap);
      if (window.PIC_LABELS) PIC_LABELS({ wrap: wrap, img: im, holder: area, nodes: nodes, boxes: B, reserve: 330, minW: 56, minH: 30, cells: !!it.fill });
      if (it.imgCaption) area.appendChild(el('p', 'vp-hint', it.imgCaption));
    } else {
      var list = el('div', 'vp-llist');
      nodes.forEach(function (t, k) { var row = el('label', 'vp-lrow'); row.appendChild(el('b', null, String(k + 1))); row.appendChild(t); list.appendChild(row); });
      area.appendChild(list);
    }
    return { mark: function (m) { nodes.forEach(function (t, k) { tone(t, m ? m[k] : null); }); } };
  }
  function line(it, area, ctx) {   // exact words, or the names of elements
    var inp = el('input', 'vp-line');
    inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.value = ctx.get(); inp.maxLength = 500; inp.disabled = !!ctx.readOnly;
    inp.placeholder = it.kind === 'elements' ? 'Type the element names' : 'Type your answer'; inp.setAttribute('aria-label', 'Your answer');
    inp.addEventListener('input', function () { ctx.set(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (ctx.enter) ctx.enter(); } });
    area.appendChild(inp);
    area.appendChild(el('p', 'vp-hint', it.kind === 'elements' ? 'Write the element names, with commas between them.' : 'Capital letters and spaces count.'));
    return { mark: function (m) { tone(inp, m && m.length ? m.every(Boolean) : null); } };
  }

  function draw(q, box, ctx) {
    var it = item(q), k = it.kind, view;
    box.textContent = '';
    ctx.seed = hash(q.id); ctx.big = function (src, alt) { if (window.zoomPicture) zoomPicture(src, alt); };
    if (q.areas) {
      var picks = function () { return String(ctx.get()).split(',').filter(String).map(Number); };   // from 0 on this page, as every multiple choice
      view = QKINDS.areas(it = Object.assign(it, { areas: q.areas }), { is: function (n) { return picks().indexOf(n - 1) !== -1; }, pick: ctx.readOnly ? null : function (n) { ctx.pick(n - 1); }, shut: function () { return !!ctx.readOnly; }, key: ctx.look });
      box.appendChild(view);
      return { mark: function (m, status) { box.setAttribute('data-s', status || ''); view.paint(); } };
    }
    view = (k === 'grid' ? grid : k === 'boxes' ? boxes : k === 'exact' || k === 'elements' ? line : QKINDS.draw[k])(it, box, ctx) || {};
    return view;
  }
  function guard(q, i, box) {   // Settings, Block pasting: as in a written answer (the page's blockPaste)
    if (window.blockPaste) [].forEach.call(box.querySelectorAll('textarea, input[type="text"], input:not([type])'), function (f) { blockPaste(f, i); });
  }
  function card(q, i, box, o) {
    box.vp = { draw: function () {
      box.vp.last = '';
      box.vp.view = draw(q, box, { get: o.get, set: o.set, pick: o.pick, readOnly: o.locked, marks: null, enter: function () { var b = document.getElementById('b' + i); if (b) b.click(); } });
      guard(q, i, box);
    } };
    box.vp.draw();
  }
  function show(q, i, box, answer) {
    if (!box) return;
    box.classList.add('vp-look');
    var has = answer !== '' && answer != null, note, v = draw(q, box, { get: function () { return has ? String(answer) : ''; }, set: function () {}, readOnly: true, marks: has ? null : [], look: has });
    if (has && /^(grid|boxes|exact|elements)$/.test(q.part && q.part.kind) && v.mark) v.mark(Array.apply(null, Array(60)).map(function () { return true; }));
    if (has && q.rightText && !/^(match|sort|order|dragwords|labeldrag|dropdown|grid|mixed)$/.test(q.part && q.part.kind)) { note = el('div', 'vp-key'); note.textContent = q.rightText.split(' | ').join('\n'); box.appendChild(note); }
  }
  function paint(box, res) {
    var v = box.vp && box.vp.view, now = res ? JSON.stringify([res.status, res.marks || 0]) : '';
    if (!v || !v.mark || now === box.vp.last && !box.hasAttribute('data-s')) return;
    box.vp.last = now;
    v.mark(res && res.marks || null, res && res.status);
  }
  // On the live screen: the server's answer key for this question, or a space so that the words are shown for a kind that has none
  function right(q) { return q.areas ? (q.correct || []).join(',') : q.key || (q.rightText ? ' ' : ''); }

  window.VC_PARTS = { kinds: Object.keys(LIKE), take: take, lead: lead, card: card, show: show, paint: paint, right: right, redraw: function (box) { if (box && box.vp) box.vp.draw(); },
    fields: '.partbox button:not(:disabled), .partbox select, .partbox input, .partbox [tabindex="0"]' };
})();

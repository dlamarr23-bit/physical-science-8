/* QUESTION KINDS (2026-12-22): how matching, sort into groups, drag words, drag labels, put in order, mixed (boxes in a
   sentence) and dropdown questions are drawn. The student page (self-check-test.js) and the teacher's question editor
   (question-editor.js) both use it, so a question looks the same in both. The contract is DESIGN-question-editor.md, part 6.

   window.QKINDS = {
     draw: { match, sort, dragwords, labeldrag, order, mixed, dropdown }   draw[kind](it, area, ctx) -> view
     lead(it)            the words before the first blank, to go beside the question's number (a fragment; it may be empty)
     embed(link)         a video or a page in a frame, with "Video not showing?" under it, or null for a link that can't be used.
                         BrainPOP can't be shown in a frame, so it gets a card with a big button instead. Either button sends the event 'qk-video-open' (it bubbles) so the test page knows the student didn't wander off.
     side(it, ctx)       the side column (picture, then side panel, then side video) or null
     layout(it, area, sideEl)   puts the side column and the answers side by side; answers the element to show.
                         No sideEl = side(it) makes it; false = no side column.
     words(it, answer)   an answer in plain words      right(it, right)   the right answer in plain words
     answered(it, answer)   true once any part is filled in
     speak(it, seed)     the choices, cards and boxes for Read aloud
     kinds               the names in draw
   }
   ctx = { get(): the answer now, set(answer), readOnly, marks: [true | false ...] or null, seed, spell(input), say(text), big(src, alt) }
   readOnly with no marks shows every filled place in green (the editor's answer key).
   view = { mark(list or null): color each place, lock(on): stop or allow changes }. Nothing here is drawn again on a pick.

   Answers: dropdown, dragwords, labeldrag "2,,1" (choice number per place), match and sort "2,1,3" (choice number per row),
   order "k3,a1,b2" (ids), mixed a JSON list of strings ('' when every part is blank).
   Every drag also works by a tap (tap a word, tap a place) and by the keyboard. The page never has a right answer. */
(function () {
  var SVG = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var ICON = {
    grip: SVG('M9 4h2v3H9zm4 0h2v3h-2zM9 10h2v3H9zm4 0h2v3h-2zM9 16h2v3H9zm4 0h2v3h-2z'),
    up: SVG('M7.4 15.4 12 10.8l4.6 4.6L18 14l-6-6-6 6z'),
    down: SVG('M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z'),
    check: SVG('M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'),
    big: SVG('M5 5h5v2H7v3H5zm9 0h5v5h-2V7h-3zM5 14h2v3h3v2H5zm12 0h2v5h-5v-2h3z'),
    small: SVG('M8 5h2v5H5V8h3zm6 0h2v3h3v2h-5zm-9 9h5v5H8v-3H5zm9 0h5v2h-3v3h-2z'),
    out: SVG('M19 19H5V5h6V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6h-2zM14 3v2h3.6l-9.8 9.8 1.4 1.4L19 6.4V10h2V3z')
  };
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', GAP = /_{3,}/, DRAG_PX = 6;

  /* ---------------- small pieces ---------------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(cls) { var b = el('button', cls); b.type = 'button'; return b; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function plain(t) { return window.SCK_RICH ? SCK_RICH.plain(t) : String(t == null ? '' : t); }
  function rich(node, t) {
    if (window.SCK_RICH) return SCK_RICH.into(node, t);
    String(t == null ? '' : t).split('\n').forEach(function (p, i) { if (i) node.appendChild(el('br')); if (p) node.appendChild(document.createTextNode(p)); });
    return node;
  }
  function words1(c) { return c ? plain(c.t).replace(/\s+/g, ' ').trim() || (c.img ? 'a picture' : '') : ''; }
  // a choice, a word or a card: its picture and its words
  function face(c, alt) {
    var f = el('span', 'qk-face');
    if (c.img) { var im = el('img'); im.src = c.img; im.alt = words1(c) === 'a picture' ? alt || 'A picture' : ''; im.draggable = false; f.appendChild(im); }
    if (c.t) f.appendChild(rich(el('span', 'qk-t'), c.t));
    return f;
  }
  function hashText(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // The order a word bank or the cards are shown in: mixed for each student (the teacher may have typed them in the right order).
  // No seed (the editor) = as typed.
  function mixed(n, it, seed) {
    var a = [], k;
    for (k = 0; k < n; k++) a.push(k);
    if (!seed) return a;
    var r = seeded(hashText(seed + '|' + it.id + '|bank'));
    for (k = n - 1; k > 0; k--) { var j = Math.floor(r() * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t; }
    return a;
  }
  // "2,,1" -> [2, 0, 1] (0 = blank), always n long
  function nums(answer, n, max) {
    var p = String(answer == null ? '' : answer).split(','), out = [];
    for (var k = 0; k < n; k++) { var v = /^\s*\d+\s*$/.test(p[k] || '') ? Number(p[k]) : 0; out.push(v >= 1 && v <= max ? v : 0); }
    return out;
  }
  function join(v) { return v.some(function (x) { return x; }) ? v.map(function (x) { return x || ''; }).join(',') : ''; }
  function parts(answer, n) {
    var p = [], out = [];
    if (String(answer || '').trim()) { try { p = JSON.parse(answer); } catch (e) { p = []; } }
    if (!Array.isArray(p)) p = [];
    for (var k = 0; k < n; k++) out.push(p[k] == null ? '' : String(p[k]));
    return out;
  }
  function say(ctx, t) { if (ctx.say) ctx.say(t); }
  // yes, no, part or nothing for one mark
  function tone(m) { return m === true || m === 1 ? 'ok' : m === false || m === 0 ? 'no' : typeof m === 'number' || m === 'partial' || m === 'part' ? 'part' : ''; }
  var TONE = { ok: 'right', no: 'not right', part: 'partly right' };
  function paintTone(node, t) { ['ok', 'no', 'part'].forEach(function (c) { node.classList.toggle('qk-' + c, c === t); }); }

  /* ---------------- a sentence with blanks ---------------- */
  // The question's formatted words, cut at the line where the first ___ is: lead = the lines before it (shown beside the
  // number), body = the rest, blanks = an empty span for each ___.
  function sentence(q) {
    var root = el('div', 'qk-sent'), nodes = [], blanks = [], n, lead = document.createDocumentFragment();
    rich(root, q);
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while ((n = walk.nextNode())) if (GAP.test(n.nodeValue)) nodes.push(n);
    nodes.forEach(function (t) {
      var frag = document.createDocumentFragment(), bits = t.nodeValue.split(/_{3,}/);
      bits.forEach(function (x, k) {
        if (x) frag.appendChild(document.createTextNode(x));
        if (k < bits.length - 1) { var b = el('span', 'qk-gap'); blanks.push(b); frag.appendChild(b); }
      });
      t.parentNode.replaceChild(frag, t);
    });
    if (!blanks.length) { while (root.firstChild) lead.appendChild(root.firstChild); return { lead: lead, body: root, blanks: blanks }; }
    var BLOCK = /^(TABLE|UL|OL|DIV)$/, cut = null, how = '', up = blanks[0];
    var blockOf = function (x) { var top = null; for (x = x.parentNode; x && x !== root; x = x.parentNode) if (BLOCK.test(x.nodeName)) top = x; return top; };
    for (up = up.parentNode; up && up !== root; up = up.parentNode) if (BLOCK.test(up.nodeName)) { cut = up; how = 'before'; }
    if (!cut) each(root.querySelectorAll('br,table,ul,ol,div'), function (x) {
      if (blockOf(x) || !(blanks[0].compareDocumentPosition(x) & Node.DOCUMENT_POSITION_PRECEDING)) return;
      cut = x; how = x.nodeName === 'BR' ? 'br' : 'after';
    });
    if (cut) {
      var r = document.createRange();
      r.setStart(root, 0);
      if (how === 'after') r.setEndAfter(cut); else r.setEndBefore(cut);
      lead = r.extractContents();
      if (how === 'br') cut.parentNode.removeChild(cut);
    }
    trim(lead); trim(root);
    return { lead: lead, body: root, blanks: blanks };
  }
  function trim(node) {
    var gone = function (x) { return x && (x.nodeName === 'BR' || (x.nodeType === 3 && !x.nodeValue.trim())); };
    while (gone(node.firstChild)) node.removeChild(node.firstChild);
    while (gone(node.lastChild)) node.removeChild(node.lastChild);
  }
  function hasGaps(it) { return it.kind === 'dropdown' || it.kind === 'dragwords' || it.kind === 'mixed'; }
  function lead(it) {
    if (hasGaps(it)) return sentence(it.q).lead;
    var d = el('div'), f = document.createDocumentFragment();
    rich(d, it.q);
    while (d.firstChild) f.appendChild(d.firstChild);
    return f;
  }

  /* ---------------- dragging ---------------- */
  // One drag at a time, with the mouse, a finger or a pen. o.from(target) -> { node, ... } or null (nothing to drag there);
  // o.over(x, y, piece) -> the place under the pointer or null; o.drop(piece, place); o.live(piece, x, y) while moving (put in order).
  // A press that hardly moves stays a click, so tapping works the same everywhere.
  // Gives back { stop() }: a drag under way goes back to where it started (the question was just locked).
  function dragging(host, o) {
    var d = null, quietUntil = 0;
    function scroller(n) { for (n = n.parentElement; n; n = n.parentElement) { var c = getComputedStyle(n); if (/(auto|scroll)/.test(c.overflowY) && n.scrollHeight > n.clientHeight + 2) return n; } return document.scrollingElement; }
    function start(e) {
      var r = d.p.node.getBoundingClientRect(), g = d.p.node.cloneNode(true);
      d.on = true;
      d.dx = d.x - r.left; d.dy = d.y - r.top;
      g.removeAttribute('id');
      g.classList.add('qk-ghost');
      g.setAttribute('aria-hidden', 'true');
      var cs = getComputedStyle(d.p.node), k = r.height / (d.p.node.offsetHeight || r.height || 1);
      g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
      g.style.fontSize = parseFloat(cs.fontSize) * k + 'px'; g.style.fontFamily = cs.fontFamily;
      (host.closest('.sck-ts-app') || document.body).appendChild(g);
      d.ghost = g;
      d.p.node.classList.add('qk-lift');
      host.classList.add('qk-dragging');
      d.roll = scroller(host);
      try { host.setPointerCapture(d.id); } catch (x) { /* fine */ }
      if (o.start) o.start(d.p);
      move(e);
    }
    function move(e) {
      if (!d || e.pointerId !== d.id) return;
      if (!d.on) { if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < DRAG_PX) return; start(e); return; }
      if (e.cancelable) e.preventDefault();
      d.ghost.style.transform = 'translate(' + (e.clientX - d.dx) + 'px,' + (e.clientY - d.dy) + 'px)';
      // near the top or the bottom of what scrolls: scroll a little
      if (d.roll) {
        var b = d.roll === document.scrollingElement ? { top: 50, bottom: window.innerHeight - 50 } : d.roll.getBoundingClientRect();
        if (e.clientY < b.top + 24) d.roll.scrollTop -= 12; else if (e.clientY > b.bottom - 24) d.roll.scrollTop += 12;
      }
      if (o.live) { o.live(d.p, e.clientX, e.clientY); return; }
      var at = o.over(e.clientX, e.clientY, d.p);
      if (at !== d.at) { if (d.at) d.at.classList.remove('qk-over'); if (at) at.classList.add('qk-over'); d.at = at; }
    }
    function end(e, drop) {
      if (!d || (e && e.pointerId !== d.id)) return;
      var was = d;
      d = null;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel); document.removeEventListener('keydown', key, true);
      if (!was.on) return;
      quietUntil = Date.now() + 80;   // the click that follows a drag is not a tap
      if (was.at) was.at.classList.remove('qk-over');
      was.p.node.classList.remove('qk-lift');
      host.classList.remove('qk-dragging');
      if (was.ghost.parentNode) was.ghost.parentNode.removeChild(was.ghost);
      if (drop) o.drop(was.p, was.at); else if (o.cancel) o.cancel(was.p);
    }
    function up(e) { end(e, true); }
    function cancel(e) { end(e, false); }
    function key(e) { if (e.key === 'Escape' && d && d.on) { e.stopPropagation(); end(null, false); } }
    host.addEventListener('pointerdown', function (e) {
      if (d || e.button > 0) return;
      var p = o.from(e.target);
      if (!p) return;
      d = { p: p, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, at: null };
      window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel); document.addEventListener('keydown', key, true);
    });
    host.addEventListener('click', function (e) { if (Date.now() < quietUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
    return { stop: function () { if (d) end(null, false); } };
  }
  function under(x, y, sel, host) {
    var n = document.elementFromPoint(x, y);
    n = n && n.closest ? n.closest(sel) : null;
    return n && host.contains(n) ? n : null;
  }

  /* ---------------- word banks: drag words, drag labels, matching ---------------- */
  // o = { places: [button per place], name(k): what to call place k, bankName, tip }. A place holds one piece.
  function bankAndPlaces(it, host, bank, ctx, o) {
    var choices = it.choices || [], v = nums(ctx.get(), o.places.length, choices.length), pick = null, chips = {}, off = !!ctx.readOnly, marks = ctx.marks || null;
    var list = el('div', 'qk-chips');
    bank.appendChild(list);
    mixed(choices.length, it, ctx.seed).forEach(function (i) {
      var b = btn('qk-chip');
      b.setAttribute('data-n', String(i + 1));
      b.insertAdjacentHTML('afterbegin', ICON.grip);
      b.appendChild(face(choices[i], 'Picture ' + LETTERS.charAt(i)));
      chips[i + 1] = b;
      list.appendChild(b);
    });
    o.places.forEach(function (p, k) { p.setAttribute('data-k', String(k)); });
    function used(n) { return !it.reuse && v.indexOf(n) !== -1; }
    function paint() {
      Object.keys(chips).forEach(function (n) {
        var b = chips[n], gone = used(Number(n));
        b.classList.toggle('used', gone);
        b.disabled = gone || off;
        b.classList.toggle('picked', !!pick && pick.from === -1 && pick.n === Number(n));
        b.setAttribute('aria-pressed', pick && pick.from === -1 && pick.n === Number(n) ? 'true' : 'false');
        if (gone) b.setAttribute('aria-hidden', 'true'); else b.removeAttribute('aria-hidden');
      });
      host.classList.toggle('qk-picking', !!pick);
      o.places.forEach(function (p, k) {
        var c = choices[v[k] - 1];
        if (p.getAttribute('data-v') !== String(v[k])) {
          p.textContent = '';
          p.appendChild(c ? face(c, 'Picture ' + LETTERS.charAt(v[k] - 1)) : el('span', 'qk-empty', o.number ? String(k + 1) : ''));
          p.setAttribute('data-v', String(v[k]));
        }
        p.classList.toggle('full', !!c);
        p.classList.toggle('picked', !!pick && pick.from === k);
        var t = marks ? (c ? tone(marks[k]) : '') : off && c ? 'ok' : '';
        paintTone(p, t);
        p.disabled = off;
        p.setAttribute('aria-label', o.name(k) + ': ' + (c ? words1(c) + (pick && pick.from === k ? ', picked up' : '') : 'empty') + (t && marks ? ', ' + TONE[t] : ''));
      });
      if (o.fit) o.fit();   // the boxes on a picture are as big as their labels
    }
    function commit(words) { marks = null; pick = null; ctx.set(join(v)); paint(); if (words) say(ctx, words); }
    function put(k, p) {
      if (p.from === k) { pick = null; paint(); return; }
      var had = v[k];
      if (p.from >= 0) v[p.from] = had; else if (!it.reuse) v = v.map(function (x) { return x === p.n ? 0 : x; });
      v[k] = p.n;
      commit(words1(choices[p.n - 1]) + ' put in ' + o.name(k) + '.');
    }
    function back(k) { if (!v[k]) return; var w = words1(choices[v[k] - 1]); v[k] = 0; commit(w + ' put back.'); }
    function firstFree() { for (var k = 0; k < v.length; k++) if (!v[k]) return o.places[k]; return o.places[0]; }
    host.addEventListener('click', function (e) {
      if (off) return;
      var chip = e.target.closest('.qk-chip'), place = e.target.closest('.qk-place'), byKey = e.detail === 0;
      if (chip && host.contains(chip)) {
        var n = Number(chip.getAttribute('data-n'));
        pick = pick && pick.from === -1 && pick.n === n ? null : { n: n, from: -1 };
        paint();
        if (pick) { say(ctx, words1(choices[n - 1]) + ' picked up. Choose where it goes.'); if (byKey) firstFree().focus(); }
        return;
      }
      if (place && host.contains(place)) {
        var k = Number(place.getAttribute('data-k'));
        if (pick && pick.from === k) { back(k); return; }   // tapped twice: back to the bank
        if (pick) {
          put(k, pick);
          if (byKey) { var next = list.querySelector('.qk-chip:not(.used)'); if (next && v.some(function (x) { return !x; })) next.focus(); }
          return;
        }
        if (v[k]) { pick = { n: v[k], from: k }; paint(); say(ctx, words1(choices[v[k] - 1]) + ' picked up.'); } else say(ctx, o.tip);
        return;
      }
      if (pick && e.target.closest('.qk-bank')) { if (pick.from >= 0) back(pick.from); else { pick = null; paint(); } }
    });
    host.addEventListener('keydown', function (e) {
      if (off) return;
      var place = e.target.closest && e.target.closest('.qk-place');
      if (place && /^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); back(Number(place.getAttribute('data-k'))); }
      if (e.key === 'Escape' && pick) { e.stopPropagation(); pick = null; paint(); }
    });
    var drag = dragging(host, {
      from: function (t) {
        if (off) return null;
        var c = t.closest('.qk-chip:not(.used)'), p = t.closest('.qk-place.full');
        if (c) return { node: c, n: Number(c.getAttribute('data-n')), from: -1 };
        if (p) { var k = Number(p.getAttribute('data-k')); return { node: p, n: v[k], from: k }; }
        return null;
      },
      start: function () { pick = null; paint(); },
      over: function (x, y, p) { var at = under(x, y, '.qk-place', host); return at || (p.from >= 0 ? under(x, y, '.qk-bank', host) : null); },
      drop: function (p, at) {
        if (at && at.classList.contains('qk-place')) put(Number(at.getAttribute('data-k')), p);
        else if (p.from >= 0) back(p.from);   // dropped away from every place: back to the bank
      }
    });
    paint();
    return { mark: function (m) { marks = m || null; paint(); }, lock: function (on) { off = !!on; if (off) { drag.stop(); pick = null; } paint(); } };
  }

  function dragwords(it, area, ctx) {
    var s = sentence(it.q), box = el('div', 'qk qk-words'), bank = el('div', 'qk-bank'), total = s.blanks.length;
    bank.appendChild(el('div', 'qk-bankname', 'Word bank'));
    s.blanks.forEach(function (g) { g.appendChild(btn('qk-place')); });
    var places = s.blanks.map(function (g) { return g.firstChild; });
    // a blank is as wide as the longest word in the bank, so its size tells nothing and the line doesn't jump
    var long = (it.choices || []).reduce(function (m, c) { return Math.max(m, words1(c).length); }, 4);
    box.style.setProperty('--qk-gap', Math.min(18, Math.max(6, long * 0.62 + 1.6)).toFixed(1) + 'em');
    box.appendChild(bank); box.appendChild(s.body);
    if (!ctx.readOnly) area.appendChild(el('p', 'qk-tip', 'Drag each word to its blank. Or tap a word, then tap a blank.'));
    area.appendChild(hold(box));
    return bankAndPlaces(it, box, bank, ctx, { places: places, name: function (k) { return 'Blank ' + (k + 1) + ' of ' + total; }, tip: 'Pick a word first.' });
  }

  function labeldrag(it, area, ctx) {
    var box = el('div', 'qk qk-labels'), bank = el('div', 'qk-bank'), bx = it.boxes || [], places = [];
    bank.appendChild(el('div', 'qk-bankname', 'Labels'));
    box.appendChild(bank);
    var right = el('div', 'qk-picside');
    if (it.img) {
      var wrap = el('div', 'qk-lpic'), im = el('img', 'qk-limg');
      im.src = it.img; im.alt = it.imgCaption || 'Picture to label'; im.draggable = false;
      wrap.appendChild(im);
      bx.forEach(function (b) {
        var p = btn('qk-place');
        p.style.left = b.x + '%'; p.style.top = b.y + '%'; p.style.width = b.w + '%'; p.style.height = (b.h || 10) + '%';
        places.push(p); wrap.appendChild(p);
      });
      right.appendChild(wrap);
      var fit = window.PIC_LABELS && PIC_LABELS({ wrap: wrap, img: im, holder: right, nodes: places, boxes: bx, reserve: it.check || it.hint ? 374 : 270, minW: 46, minH: 40 });   // picture-labels.js
      if (it.imgCaption) right.appendChild(el('p', 'qk-cap', it.imgCaption));
    } else bx.forEach(function (b, k) {
      var row = el('div', 'qk-row'), p = btn('qk-place');
      row.appendChild(el('b', 'qk-n', String(k + 1))); row.appendChild(p);
      places.push(p); right.appendChild(row);
    });
    box.appendChild(right);
    if (!ctx.readOnly) area.appendChild(el('p', 'qk-tip', 'Drag each label to its box. Or tap a label, then tap a box.'));
    area.appendChild(hold(box));
    return bankAndPlaces(it, box, bank, ctx, { places: places, number: true, fit: fit, name: function (k) { return 'Box ' + (k + 1) + ' of ' + bx.length; }, tip: 'Pick a label first.' });
  }

  function match(it, area, ctx) {
    var box = el('div', 'qk qk-match'), rows = el('div', 'qk-rows'), bank = el('div', 'qk-bank'), places = [], g = it.grid || [];
    g.forEach(function (t) {
      var row = el('div', 'qk-row'), p = btn('qk-place');
      row.appendChild(rich(el('div', 'qk-left'), t)); row.appendChild(p);
      places.push(p); rows.appendChild(row);
    });
    bank.appendChild(el('div', 'qk-bankname', 'Answers'));
    box.appendChild(rows); box.appendChild(bank);
    if (!ctx.readOnly) area.appendChild(el('p', 'qk-tip', 'Drag each answer to its match. Or tap an answer, then tap a box.'));
    area.appendChild(hold(box));
    return bankAndPlaces(it, box, bank, ctx, { places: places, name: function (k) { return 'Match for ' + (plain(g[k]).slice(0, 80) || 'row ' + (k + 1)); }, tip: 'Pick an answer first.' });
  }

  /* ---------------- sort into groups ---------------- */
  function sort(it, area, ctx) {
    var g = it.grid || [], groups = it.choices || [], v = nums(ctx.get(), g.length, groups.length), pick = -1, off = !!ctx.readOnly, marks = ctx.marks || null;
    var box = el('div', 'qk qk-sort'), bank = el('div', 'qk-bank'), list = el('div', 'qk-chips'), done = el('span', 'qk-empty', 'Every card is in a group.'), cols = el('div', 'qk-groups');
    bank.appendChild(el('div', 'qk-bankname', 'Cards'));
    bank.appendChild(list); bank.appendChild(done);
    var order = mixed(g.length, it, ctx.seed), cards = [], bodies = [], heads = [];
    order.forEach(function (i) {
      var b = btn('qk-chip qk-card');
      b.setAttribute('data-c', String(i));
      b.insertAdjacentHTML('afterbegin', ICON.grip);
      b.appendChild(face({ t: g[i] }));
      cards[i] = b;
    });
    groups.forEach(function (c, k) {
      var col = el('div', 'qk-group'), h = btn('qk-ghead'), b = el('div', 'qk-gbody');
      col.setAttribute('data-g', String(k + 1));
      col.setAttribute('role', 'group');
      col.setAttribute('aria-label', words1(c));
      h.appendChild(face(c, 'Group ' + (k + 1)));
      col.appendChild(h); col.appendChild(b); cols.appendChild(col);
      bodies.push(b); heads.push(h);
    });
    box.appendChild(bank); box.appendChild(cols);
    if (!ctx.readOnly) area.appendChild(el('p', 'qk-tip', 'Drag each card to its group. Or tap a card, then tap a group.'));
    area.appendChild(hold(box));
    function paint() {
      var left = 0;
      order.forEach(function (i) {
        var b = cards[i], home = v[i] ? bodies[v[i] - 1] : list;
        if (!v[i]) left++;
        if (b.parentNode !== home) home.appendChild(b);
        b.classList.toggle('picked', pick === i);
        b.setAttribute('aria-pressed', pick === i ? 'true' : 'false');
        b.disabled = off;
        var t = marks ? (v[i] ? tone(marks[i]) : '') : off && v[i] ? 'ok' : '';
        paintTone(b, t);
        b.setAttribute('aria-label', plain(g[i]) + (v[i] ? ', in ' + words1(groups[v[i] - 1]) : ', not in a group yet') + (t && marks ? ', ' + TONE[t] : ''));
      });
      done.hidden = left > 0;
      heads.forEach(function (h, k) { h.disabled = off; h.setAttribute('aria-label', (pick === -1 ? 'Group: ' : 'Put it in: ') + words1(groups[k])); });
      box.classList.toggle('qk-picking', pick !== -1);
    }
    function put(i, n) {
      pick = -1;
      if (v[i] === n) { paint(); return; }
      v[i] = n; marks = null;
      ctx.set(join(v));
      paint();
      say(ctx, plain(g[i]) + (n ? ' put in ' + words1(groups[n - 1]) + '.' : ' put back.'));
    }
    function nextCard() { return list.querySelector('.qk-card'); }
    box.addEventListener('click', function (e) {
      if (off) return;
      var card = e.target.closest('.qk-card'), col = e.target.closest('.qk-group'), i = card ? Number(card.getAttribute('data-c')) : -1, byKey = e.detail === 0;
      if (pick !== -1 && i === pick) { if (v[i]) put(i, 0); else { pick = -1; paint(); } if (card.focus) card.focus(); return; }
      if (pick !== -1 && col) { put(pick, Number(col.getAttribute('data-g'))); if (byKey && nextCard()) nextCard().focus(); return; }
      if (i !== -1) { pick = i; paint(); say(ctx, plain(g[i]) + ' picked up. Choose a group.'); if (byKey && heads[0]) heads[0].focus(); return; }
      if (pick !== -1 && e.target.closest('.qk-bank')) put(pick, 0);
    });
    box.addEventListener('keydown', function (e) {
      if (off) return;
      var card = e.target.closest && e.target.closest('.qk-card');
      if (card && /^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); put(Number(card.getAttribute('data-c')), 0); card.focus(); }
      if (e.key === 'Escape' && pick !== -1) { e.stopPropagation(); var was = cards[pick]; pick = -1; paint(); was.focus(); }
    });
    var drag = dragging(box, {
      from: function (t) { var c = off ? null : t.closest('.qk-card'); return c ? { node: c, i: Number(c.getAttribute('data-c')) } : null; },
      start: function () { pick = -1; paint(); },
      over: function (x, y, p) { return under(x, y, '.qk-group', box) || (v[p.i] ? under(x, y, '.qk-bank', box) : null); },
      drop: function (p, at) { if (at) put(p.i, at.classList.contains('qk-group') ? Number(at.getAttribute('data-g')) : 0); }
    });
    paint();
    return { mark: function (m) { marks = m || null; paint(); }, lock: function (on) { off = !!on; if (off) { drag.stop(); pick = -1; } paint(); } };
  }

  /* ---------------- put in order ---------------- */
  function orderIds(it, answer) {
    var all = (it.items || []).map(function (x) { return String(x.id); }), out = [];
    String(answer || '').split(',').forEach(function (x) { x = x.trim(); if (all.indexOf(x) !== -1 && out.indexOf(x) === -1) out.push(x); });
    var some = out.length > 0;
    all.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
    return { ids: out, some: some };
  }
  function order(it, area, ctx) {
    var got = orderIds(it, ctx.get()), ids = got.ids, given = got.some, off = !!ctx.readOnly, marks = ctx.marks || null, pick = '', byId = {}, rows = {};
    var box = el('div', 'qk qk-order'), list = el('ol', 'qk-olist'), keep = btn('qk-keep');
    keep.appendChild(document.createTextNode('This order is my answer'));
    (it.items || []).forEach(function (x) { byId[x.id] = x; });
    ids.forEach(function (id) {
      var li = el('li', 'qk-ord'), main = btn('qk-omain'), up = btn('qk-mv'), dn = btn('qk-mv');
      li.setAttribute('data-id', id);
      main.insertAdjacentHTML('afterbegin', ICON.grip);
      main.appendChild(el('b', 'qk-n'));
      main.appendChild(face(byId[id]));
      up.innerHTML = ICON.up; dn.innerHTML = ICON.down;
      up.setAttribute('data-mv', '-1'); dn.setAttribute('data-mv', '1');
      li.appendChild(main); li.appendChild(up); li.appendChild(dn);
      rows[id] = li;
    });
    box.appendChild(list); box.appendChild(keep);
    if (!ctx.readOnly) area.appendChild(el('p', 'qk-tip', 'Drag the cards into the right order, or use the arrows. Number 1 is first.'));
    area.appendChild(hold(box));
    function paint() {
      ids.forEach(function (id, k) {
        var li = rows[id], w = words1(byId[id]), b = li.querySelectorAll('button');
        if (list.children[k] !== li) list.insertBefore(li, list.children[k] || null);
        li.querySelector('.qk-n').textContent = String(k + 1);
        li.classList.toggle('picked', pick === id);
        var t = marks ? tone(marks[k]) : off && given ? 'ok' : '';
        paintTone(li, t);
        b[0].setAttribute('aria-label', 'Number ' + (k + 1) + ': ' + w); b[0].setAttribute('aria-pressed', pick === id ? 'true' : 'false');
        b[1].setAttribute('aria-label', 'Move up: ' + w); b[2].setAttribute('aria-label', 'Move down: ' + w);
        b[0].disabled = off; b[1].disabled = off || k === 0; b[2].disabled = off || k === ids.length - 1;
      });
      box.classList.toggle('qk-picking', !!pick);
      keep.hidden = given || off;
    }
    function commit() { given = true; marks = null; pick = ''; ctx.set(ids.join(',')); paint(); }
    function moveTo(id, k) {
      k = Math.max(0, Math.min(ids.length - 1, k));
      var at = ids.indexOf(id);
      if (at === k) { pick = ''; paint(); return; }
      ids.splice(at, 1); ids.splice(k, 0, id);
      commit();
      say(ctx, words1(byId[id]) + ' is number ' + (k + 1) + '.');
    }
    keep.addEventListener('click', function () { if (!off) { commit(); say(ctx, 'Order saved.'); } });
    box.addEventListener('click', function (e) {
      var li = e.target.closest('.qk-ord'), b = e.target.closest('button');
      if (off || !li || !b) return;
      var id = li.getAttribute('data-id'), mv = Number(b.getAttribute('data-mv')) || 0;
      if (mv) { moveTo(id, ids.indexOf(id) + mv); if (b.disabled) li.querySelector('button').focus(); else b.focus(); return; }
      if (pick && pick !== id) { moveTo(pick, ids.indexOf(id)); return; }
      pick = pick === id ? '' : id;
      paint();
      if (pick) say(ctx, words1(byId[id]) + ' picked up. Choose the card whose place it takes, or use the arrow keys.');
    });
    box.addEventListener('keydown', function (e) {
      var li = e.target.closest && e.target.closest('.qk-ord');
      if (off || !li) return;
      var id = li.getAttribute('data-id'), f = document.activeElement;
      if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); moveTo(id, ids.indexOf(id) + (e.key === 'ArrowUp' ? -1 : 1)); if (f && f.focus) f.focus(); }
      if (e.key === 'Escape' && pick) { e.stopPropagation(); pick = ''; paint(); }
    });
    var before = null;
    var drag = dragging(box, {
      from: function (t) { var m = off ? null : t.closest('.qk-omain'); return m ? { node: m.parentNode, id: m.parentNode.getAttribute('data-id') } : null; },
      start: function () { pick = ''; before = ids.slice(); },
      live: function (p, x, y) {
        // the card goes where the pointer is: before the first card whose middle is below it
        var rest = ids.filter(function (i) { return i !== p.id; }), k = 0;
        rest.forEach(function (i, j) { var r = rows[i].getBoundingClientRect(); if (y > r.top + r.height / 2) k = j + 1; });
        if (ids.indexOf(p.id) !== k) { rest.splice(k, 0, p.id); ids = rest; paint(); }
      },
      drop: function () { if (before.join() !== ids.join()) commit(); else paint(); },
      cancel: function () { ids = before; paint(); }
    });
    paint();
    return { mark: function (m) { marks = m || null; paint(); }, lock: function (on) { off = !!on; if (off) { drag.stop(); pick = ''; } paint(); } };
  }

  /* ---------------- dropdowns in a sentence ---------------- */
  function select(opts, label) {
    var s = el('select', 'qk-sel'), o0 = el('option', null, 'Choose');
    o0.value = ''; s.appendChild(o0);
    opts.forEach(function (o) { var x = el('option', null, o.t); x.value = o.v; s.appendChild(x); });
    s.setAttribute('aria-label', label);
    return s;
  }
  function dropdown(it, area, ctx) {
    var s = sentence(it.q), box = el('div', 'qk qk-drop'), total = s.blanks.length, off = !!ctx.readOnly, marks = ctx.marks || null, v = nums(ctx.get(), total, (it.choices || []).length);
    if (it.dtable && it.dtable.cols && it.dtable.cols.length) area.appendChild(table(it.dtable));
    var opts = (it.choices || []).map(function (c, k) { return { v: String(k + 1), t: words1(c) }; });
    var sels = s.blanks.map(function (g, k) {
      var x = select(opts, 'Box ' + (k + 1) + ' of ' + total);
      x.value = v[k] ? String(v[k]) : '';
      x.addEventListener('change', function () { v[k] = Number(x.value) || 0; marks = null; ctx.set(join(v)); paint(); });
      g.appendChild(x);
      return x;
    });
    function paint() { sels.forEach(function (x, k) { x.disabled = off; paintTone(x.parentNode, marks ? (v[k] ? tone(marks[k]) : '') : off && v[k] ? 'ok' : ''); }); }
    box.appendChild(s.body);
    area.appendChild(box);
    paint();
    return { mark: function (m) { marks = m || null; paint(); }, lock: function (on) { off = !!on; paint(); } };
  }
  function table(t) {
    var tb = el('table', 'sck-ts-data qk-table'), hr = el('tr'), h = el('thead'), b = el('tbody');
    t.cols.forEach(function (c) { hr.appendChild(el('th', null, c)); });
    h.appendChild(hr); tb.appendChild(h);
    (t.rows || []).forEach(function (r) { var tr = el('tr'); r.forEach(function (x) { tr.appendChild(el('td', null, x)); }); b.appendChild(tr); });
    tb.appendChild(b);
    return tb;
  }

  /* ---------------- mixed: number, word, dropdown, choices and written boxes in a sentence ---------------- */
  function mixedKind(it, area, ctx) {
    var s = sentence(it.q), P = it.parts || [], total = P.length, v = parts(ctx.get(), total), off = !!ctx.readOnly, marks = ctx.marks || null, boxes = [], sets = [];
    var box = el('div', 'qk qk-mixed');
    function commit(k, x) { v[k] = x; marks = null; ctx.set(v.some(function (y) { return y.trim() !== ''; }) ? JSON.stringify(v) : ''); paint(); }
    // Enter in a one-line box goes on to the next box
    function onward(k) { for (var j = k + 1; j < boxes.length; j++) { var f = boxes[j] && boxes[j].querySelector('input,select,textarea,button'); if (f) { f.focus(); return; } } }
    P.forEach(function (p, k) {
      var g = s.blanks[k], name = 'Box ' + (k + 1) + ' of ' + total;
      // fewer ___ than parts (a question being typed): the rest go under the sentence
      if (!g) { g = el('span', 'qk-gap'); s.body.appendChild(g); }
      boxes[k] = g;
      if (p.k === 'drop') {
        var x = select((p.o || []).map(function (o) { return { v: String(o.id), t: words1(o) }; }), name);
        x.value = v[k];
        if (x.selectedIndex === -1) x.value = '';
        x.addEventListener('change', function () { commit(k, x.value); });
        g.appendChild(x);
        sets[k] = function () { x.disabled = off; };
      } else if (p.k === 'choice') {
        g.classList.add('qk-block');
        var list = el('div', 'qk-opts'), pics = (p.o || []).length > 1 && (p.o || []).every(function (o) { return o.img; }), n = Number(it.cols) || (pics ? Math.min(4, p.o.length) : 1);
        list.setAttribute('role', p.multi ? 'group' : 'radiogroup');
        list.setAttribute('aria-label', name + (p.multi ? ', select all that apply' : ''));
        list.style.setProperty('--qk-c', String(n));
        if (n > 1) list.classList.add('many');
        if (pics) list.classList.add('pics');
        if (p.multi && !ctx.readOnly) g.appendChild(el('span', 'qk-tip', 'Select all that apply.'));
        var bs = (p.o || []).map(function (o, j) {
          var b = btn('qk-opt'), l = el('span', 'qk-letter', LETTERS.charAt(j));
          b.setAttribute('role', p.multi ? 'checkbox' : 'radio');
          if (p.multi) { var c = el('span', 'qk-box'); c.innerHTML = ICON.check; b.appendChild(c); }
          b.appendChild(l); b.appendChild(face(o, 'Choice ' + LETTERS.charAt(j)));
          b.addEventListener('click', function () {
            var now = v[k] ? v[k].split(',') : [], at = now.indexOf(String(o.id));
            if (p.multi) { if (at === -1) now.push(String(o.id)); else now.splice(at, 1); now = (p.o || []).map(function (y) { return String(y.id); }).filter(function (y) { return now.indexOf(y) !== -1; }); } else now = [String(o.id)];
            commit(k, now.join(','));
          });
          list.appendChild(b);
          return b;
        });
        list.addEventListener('keydown', function (e) {
          if (!/^Arrow/.test(e.key)) return;
          var i = bs.indexOf(document.activeElement);
          if (i === -1) return;
          e.preventDefault();
          bs[(i + (/Up|Left/.test(e.key) ? -1 : 1) + bs.length) % bs.length].focus();
        });
        g.appendChild(list);
        sets[k] = function () { var now = v[k] ? v[k].split(',') : []; bs.forEach(function (b, j) { b.setAttribute('aria-checked', now.indexOf(String(p.o[j].id)) !== -1 ? 'true' : 'false'); b.disabled = off; }); };
      } else if (p.k === 'long') {
        g.classList.add('qk-block');
        var ta = el('textarea', 'qk-long');
        ta.rows = 2; ta.value = v[k]; ta.placeholder = 'Type your answer here'; ta.spellcheck = false;
        ta.setAttribute('aria-label', name);
        var grow = function () { ta.style.height = 'auto'; ta.style.height = Math.min(320, ta.scrollHeight + 4) + 'px'; };
        ta.addEventListener('input', function () { grow(); commit(k, ta.value); });
        g.appendChild(ta);
        if (ctx.spell && !ctx.readOnly) ctx.spell(ta);
        if (p.min) g.appendChild(el('span', 'qk-tip', 'Write at least ' + p.min + (Number(p.min) === 1 ? ' complete sentence.' : ' complete sentences.')));
        setTimeout(function () { if (ta.isConnected && ta.value) grow(); }, 0);
        sets[k] = function () { ta.readOnly = off; };
      } else {
        var num = p.k === 'number', inp = el('input', 'qk-in' + (num ? ' num' : ''));
        inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 200;
        if (num) inp.inputMode = 'decimal';
        inp.value = v[k];
        inp.setAttribute('aria-label', name + (num ? ', a number' : ''));
        var fit = function () { inp.style.width = Math.max(num ? 5.5 : 9, Math.min(24, inp.value.length * 0.62 + 2)) + 'em'; };
        inp.addEventListener('input', function () { fit(); commit(k, inp.value); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); onward(k); } });
        fit();
        g.appendChild(inp);
        if (!num && ctx.spell && !ctx.readOnly) ctx.spell(inp);
        sets[k] = function () { inp.readOnly = off; };
      }
    });
    // a choice list or a big box ends its own line, so the line break after it would leave a gap
    each(s.body.querySelectorAll('.qk-block'), function (g) { var n = g.nextSibling; while (n && n.nodeType === 3 && !n.nodeValue.trim()) n = n.nextSibling; if (n && n.nodeName === 'BR') n.parentNode.removeChild(n); });
    function paint() {
      sets.forEach(function (f, k) { if (f) f(); if (boxes[k]) paintTone(boxes[k], v[k].trim() === '' ? '' : marks ? tone(marks[k]) : off ? 'ok' : ''); });
    }
    box.appendChild(s.body);
    area.appendChild(hold(box));
    paint();
    return { mark: function (m) { marks = m || null; paint(); }, lock: function (on) { off = !!on; paint(); } };
  }

  // a wrapper whose own width decides one column or two (a question beside a video is narrow on a wide screen)
  function hold(box) { var h = el('div', 'qk-hold'); h.appendChild(box); return h; }

  /* ---------------- click the picture (SelfCheckAreas.gs) ----------------
     it.areas: [[[x, y], ...], ...] in percents of the picture. The numbers never move: an answer says "Area 3".
     ctx: { is(n), out(n), pick(n), shut(), key (the right ones in green) } with n from 1. Answers the box; box.paint() colors it again after a pick. */
  function areas(it, ctx) {
    var NS = 'http://www.w3.org/2000/svg', box = el('div', 'qk qk-areas'), wrap = el('div', 'qk-lpic qk-apic'), im = el('img', 'qk-limg'), list = [];
    im.src = it.img; im.alt = it.imgCaption || 'Picture with ' + it.areas.length + ' areas to click'; im.draggable = false;
    wrap.appendChild(im);
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none');
    wrap.appendChild(s);
    var size = function (p) { var a = 0; p.forEach(function (c, i) { var d = p[(i + 1) % p.length]; a += c[0] * d[1] - d[0] * c[1]; }); return Math.abs(a); };
    // the biggest first, so a small area inside a big one is on top of it
    it.areas.map(function (p, i) { return { p: p, n: i + 1 }; }).filter(function (x) { return !(it.choices && it.choices[x.n - 1] && it.choices[x.n - 1].gone); })
      .sort(function (x, y) { return size(y.p) - size(x.p); }).forEach(function (x) {
        var g = document.createElementNS(NS, 'polygon'), no = el('span', 'qk-anum', String(x.n));
        g.setAttribute('points', x.p.map(function (c) { return c.join(','); }).join(' '));
        g.setAttribute('class', 'qk-area');
        g.setAttribute('data-area', String(x.n));
        if (ctx.pick) {
          g.setAttribute('role', 'checkbox'); g.setAttribute('tabindex', '0');
          g.addEventListener('click', function () { if (!ctx.shut || !ctx.shut()) { ctx.pick(x.n); paint(); } });
          g.addEventListener('keydown', function (e) { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!ctx.shut || !ctx.shut()) { ctx.pick(x.n); paint(); } });
        }
        var c = x.p.slice().sort(function (a, b) { return a[0] + a[1] - b[0] - b[1]; })[0];
        no.style.left = c[0] + '%'; no.style.top = c[1] + '%'; no.setAttribute('aria-hidden', 'true');
        s.appendChild(g); wrap.appendChild(no);
        list.push({ g: g, no: no, n: x.n });
      });
    function paint() {
      list.forEach(function (x) {
        var on = !!ctx.is(x.n), out = !!(ctx.out && ctx.out(x.n)), key = on && !!ctx.key;
        x.g.classList.toggle('on', on); x.g.classList.toggle('out', out);
        x.no.classList.toggle('on', on); x.no.classList.toggle('out', out);
        x.g.setAttribute('aria-label', 'Area ' + x.n + (out ? ', crossed out' : ''));
        if (ctx.pick) x.g.setAttribute('aria-checked', on ? 'true' : 'false');
        x.g.classList.toggle('right', key); x.no.classList.toggle('right', key);
      });
    }
    box.appendChild(wrap);
    if (it.imgCaption) box.appendChild(el('p', 'qk-cap', it.imgCaption));
    box.paint = paint;
    paint();
    return box;
  }

  /* ---------------- the side column ---------------- */
  function side(it, ctx) {
    ctx = ctx || {};
    var box = el('div', 'qk-side'), any = false;
    // a label question's boxes sit on its picture, and a drawing is made on it: neither shows it here
    if (it.img && !it.areas && !/^(boxes|draw|labeldrag)$/.test(it.kind)) {
      var fig = el('figure', 'sck-ts-fig qk-fig'), im = el('img');
      im.src = it.img; im.alt = it.imgCaption || ctx.alt || 'Picture for this question';
      if (ctx.big) im.addEventListener('click', function () { ctx.big(im.src, im.alt); });
      fig.appendChild(im);
      if (it.imgCaption) fig.appendChild(el('figcaption', null, it.imgCaption));
      box.appendChild(fig);
      any = true;
    }
    if (it.side && plainOr(it.side)) {
      var p = rich(el('div', 'qk-panel'), it.side);
      if (ctx.big) p.addEventListener('click', function (e) { if (e.target.nodeName === 'IMG') ctx.big(e.target.src, e.target.alt || 'Picture'); });
      box.appendChild(p);
      any = true;
    }
    if (it.sideVideo) { var vid = embed(it.sideVideo); if (vid) { box.appendChild(vid); box.classList.add('has-video'); any = true; } }
    return any ? box : null;
  }
  function plainOr(t) { return plain(t).trim() || /<img\s/i.test(t); }
  function layout(it, area, sideEl) {
    if (sideEl == null) sideEl = side(it);
    if (!sideEl) return area;
    var h = el('div', 'qk-hold'), at = /^(right|above|below)$/.test(it.imgAt) ? it.imgAt : 'left', w = Number(it.sideW);
    var c = el('div', 'qk-cols at-' + at);
    w = w >= 30 && w <= 70 ? w : 50;
    c.style.setProperty('--qk-side', w + 'fr'); c.style.setProperty('--qk-ans', (100 - w) + 'fr');
    // the same order for the eye, the keyboard and a screen reader
    if (at === 'right' || at === 'below') { c.appendChild(area); c.appendChild(sideEl); } else { c.appendChild(sideEl); c.appendChild(area); }
    h.appendChild(c);
    return h;
  }

  /* ---------------- videos ---------------- */
  function secs(t) { var m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(String(t || '')); return m ? (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0) : 0; }
  // what to show for a link: { kind: 'yt' | 'file' | 'drive' | 'site', src, link }, { kind: 'away', name, link } for a site that only works in its own tab, or null
  function videoOf(link) {
    var s = String(link || '').trim(), m = /<iframe[^>]*\ssrc=["']([^"']+)["']/i.exec(s), u;
    if (m) s = m[1].replace(/&amp;/g, '&');
    if (/^\/\//.test(s)) s = 'https:' + s;
    if (/^(www\.|youtu\.be\/|youtube\.com\/|drive\.google\.com\/)/i.test(s)) s = 'https://' + s;
    try { u = new URL(s); } catch (e) { return null; }
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname))) return null;
    var host = u.hostname.replace(/^(www|m|music)\./, ''), id = '';
    if (host === 'youtu.be') id = u.pathname.split('/')[1];
    else if (/^youtube(-nocookie)?\.com$/.test(host)) id = u.searchParams.get('v') || (/^\/(?:embed|shorts|live|v)\/([\w-]+)/.exec(u.pathname) || [])[1] || '';
    if (/^[\w-]{11}$/.test(id || '')) {
      var st = secs(u.searchParams.get('start') || u.searchParams.get('t')), en = secs(u.searchParams.get('end'));
      return { kind: 'yt', src: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1' + (st ? '&start=' + st : '') + (en ? '&end=' + en : ''), link: u.href };
    }
    if (host === 'drive.google.com') {
      var f = /^\/file\/(?:u\/\d+\/)?d\/([\w-]{20,})/.exec(u.pathname), d = f ? f[1] : /^[\w-]{20,}$/.test(u.searchParams.get('id') || '') ? u.searchParams.get('id') : '';
      if (d) return { kind: 'drive', src: 'https://drive.google.com/file/d/' + d + '/preview', link: u.href };
    }
    // a folder is a list of files, not a video, and Google won't show it in a frame
    if (host === 'drive.google.com' && /\/folders\//.test(u.pathname)) return null;
    // BrainPOP refuses to load inside another page and needs its own sign-in
    if (/(^|\.)brainpop\.com$/.test(host)) return { kind: 'away', name: 'BrainPOP', link: u.href };
    // his simulations: a short /sims/<name> link of the class website is the sim library's page of that name
    var sm = host === 'physical-science-8.pages.dev' ? /^\/sims\/([\w-]+)\/?$/.exec(u.pathname) : host === 'sim-library-87y.pages.dev' ? /^\/([\w-]+)(?:\/(?:index\.html)?)?$/.exec(u.pathname) : null;
    // /sims?sim=<name> and /sims#sim=<name> open that simulation too (sims.html)
    if (!sm && host === 'physical-science-8.pages.dev' && /^\/sims(\.html)?\/?$/.test(u.pathname)) sm = /^[?#](?:.*&)?(sim)=([\w-]+)/.exec(u.search) || /^[?#](?:.*&)?(sim)=([\w-]+)/.exec(u.hash);
    if (sm && sm[2]) { sm = [sm[0], sm[2]]; u.searchParams.delete('sim'); }
    if (sm) {   // (?mode=symbols and the like stay; the look is the page's)
      u.searchParams.delete('theme');
      var sl = 'https://sim-library-87y.pages.dev/' + sm[1].toLowerCase() + '/' + u.search;
      return { kind: 'sim', src: sl, link: sl };
    }
    if (/\.(mp4|webm|m4v)$/i.test(u.pathname)) return { kind: 'file', src: u.href, link: u.href };
    if (host === 'vimeo.com' && /^\/\d+/.test(u.pathname)) return { kind: 'yt', src: 'https://player.vimeo.com/video/' + /^\/(\d+)/.exec(u.pathname)[1], link: u.href };
    return { kind: 'site', src: u.href, link: u.href };
  }
  // what the teacher should know about a link they pasted: { bad: true | false, say } or null
  function linkSay(link) {
    var s = String(link || '').trim();
    if (!s) return null;
    if (!/^(https:\/\/|http:\/\/localhost:)[^\s"'<>\\]+$/i.test(s)) return { bad: true, say: 'The link must start with https://' };
    if (/^https:\/\/drive\.google\.com\/.*\/folders\//i.test(s)) return { bad: true, say: 'That is a link to a folder. Open the folder, right-click one video, then click Share and Copy link.' };
    var x = videoOf(s);
    return x && x.kind === 'drive' ? { bad: false, say: 'Students can only watch this if the video is shared with them in Google Drive.' } : null;
  }
  // what: 'sim' = the link is a simulation wherever it comes from (PhET), so its words say so
  function embed(link, what) {
    var x = videoOf(link);
    if (!x) return null;
    var sim = x.kind === 'sim' || (what === 'sim' && x.kind === 'site'), box = el('div', 'qk-video ' + (x.kind === 'sim' ? 'sim site' : x.kind));
    if (x.kind === 'away') {
      var card = el('div', 'qk-away');
      card.appendChild(el('b', 'qk-awayname', 'Watch on ' + x.name));
      card.appendChild(opener(x.link, 'qk-awaybtn', 'Open the ' + x.name + ' video'));
      card.appendChild(el('span', 'qk-awaytip', 'Come back to this tab to answer the questions.'));
      box.appendChild(card);
      return box;
    }
    if (x.kind === 'file' && window.VIDEO_PLAYER) return VIDEO_PLAYER.make(x, box, opener);   // video-player.js: captions, transcript, speed
    var frame = el('div', 'qk-frame'), v;
    if (x.kind === 'file') {
      v = el('video');
      v.controls = true; v.preload = 'metadata'; v.setAttribute('playsinline', ''); v.setAttribute('controlsList', 'nodownload');
    } else {
      v = el('iframe');
      v.setAttribute('allow', 'fullscreen; encrypted-media; picture-in-picture; autoplay');
      v.setAttribute('allowfullscreen', '');
      v.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    }
    v.title = sim ? 'Simulation' : 'Video';
    if (x.kind === 'sim') {   // its light or dark look follows the page (test-side.js)
      v.setAttribute('data-sim', x.src); v.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-downloads'); v.setAttribute('allow', 'fullscreen');
      x.src += (x.src.indexOf('?') === -1 ? '?' : '&') + 'theme=' + (window.SCK_SIDE && SCK_SIDE.isDark() ? 'dark' : 'light');
    }
    v.src = x.src;
    frame.appendChild(v);
    box.appendChild(frame);
    var row = el('div', 'qk-vrow');
    row.appendChild(bigger(box, sim ? 'simulation' : 'video'));
    row.appendChild(opener(x.link, 'qk-vopen', (sim ? 'Simulation' : 'Video') + ' not showing? Open it in a small window'));
    box.appendChild(row);
    return box;
  }
  /* MAKE IT BIGGER (2026-12-23): the same video or simulation fills this page, so nobody leaves full screen and it never starts over (a frame
     that moves on the page would). A popover: nothing on the page is above it, and it closes when the page puts a message up. */
  function bigger(box, what) {
    var b = el('button', 'qk-vopen qk-vbig'), on = false, watch = null;
    b.type = 'button';
    function face() { b.innerHTML = on ? ICON.small : ICON.big; b.appendChild(document.createTextNode(on ? 'Make it smaller' : 'Make it bigger')); b.title = on ? 'Back to its place on the page' : 'Fill the page with this ' + what; }
    function esc(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); set(false); } }
    function set(want) {
      if (want === on) return;
      if (want && (!box.showPopover || !box.isConnected)) return;
      on = want;
      if (on) {
        box.setAttribute('popover', 'manual'); box.classList.add('big'); box.showPopover();
        document.addEventListener('keydown', esc, true);
        watch = new MutationObserver(function (l) { if (!box.isConnected || l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && (/dialog/.test(n.getAttribute('role') || '') || !!n.querySelector('[role*="dialog"]')); }); })) set(false); });
        watch.observe(document.body, { childList: true, subtree: true });
      } else {
        watch.disconnect(); watch = null;
        document.removeEventListener('keydown', esc, true);
        if (box.isConnected) box.hidePopover();
        box.classList.remove('big'); box.removeAttribute('popover');
      }
      face();
      if (box.isConnected) b.focus({ preventScroll: true });
    }
    face();
    b.addEventListener('click', function () { set(!on); });
    if (!box.showPopover) b.hidden = true;   // an old browser: the small window is still there
    return b;
  }
  /* A LINK TO A VIDEO OR A SIMULATION OPENS ON THIS PAGE (2026-12-23, Donny: the Watch button of a Doc went to a new tab). host = the page's own box, so
     being in the video still counts as being on the page. false = this link can't show here (a website, BrainPOP): open it another way. */
  var shutNow = null;
  function shutHere() { if (shutNow) shutNow(); }
  // clock() = the time left, shown in its bar
  function openHere(link, host, name, clock) {
    var x = videoOf(link);
    if (!x || !/^(yt|drive|file|sim)$/.test(x.kind) || !host) return false;
    var back = document.activeElement, pop = el('div', 'qk-pop'), bar = el('div', 'qk-popbar'), shut = el('button', 'qk-popx', 'Close'), box = embed(link), watch;
    if (!pop.showPopover || !box) return false;
    shutHere();
    [].forEach.call(document.querySelectorAll('video'), function (v) { try { v.pause(); } catch (e) { /* fine */ } });
    pop.setAttribute('popover', 'manual'); pop.setAttribute('aria-label', x.kind === 'sim' ? 'Simulation' : 'Video'); pop.setAttribute('role', 'group');
    shut.type = 'button';
    bar.appendChild(el('b', 'qk-popname', String(name || '').replace(/\s+/g, ' ').trim().slice(0, 90) || (x.kind === 'sim' ? 'Simulation' : 'Video')));
    var left = el('span', 'qk-popclock'), tick = clock && setInterval(time, 500);
    function time() { var t = clock ? clock() : ''; if (left.textContent !== t) left.textContent = t; }
    time();
    bar.appendChild(left);
    bar.appendChild(shut);
    pop.appendChild(bar); pop.appendChild(box);
    // mine: the student closed it, so the keyboard goes back to the link. A message or a cover has the keyboard already.
    function done(mine) {
      if (!pop) return;
      shutNow = null; clearInterval(tick);
      watch.disconnect(); document.removeEventListener('keydown', key, true);
      var p = pop; pop = null;
      if (p.parentNode) p.parentNode.removeChild(p);
      if (mine === true && back && back.isConnected && back.focus) back.focus({ preventScroll: true });
    }
    // Keys stay here, so the page behind doesn't move to another question
    function key(e) { if (e.key === 'Escape') { if (pop.querySelector('.full')) return; e.preventDefault(); e.stopPropagation(); done(true); } }
    pop.addEventListener('keydown', function (e) { e.stopPropagation(); });
    shut.addEventListener('click', function () { done(true); });
    shutNow = done;
    host.appendChild(pop);
    pop.showPopover();
    document.addEventListener('keydown', key, true);
    // the page puts a message up (time is up, a pause, a cover): it must be seen
    watch = new MutationObserver(function (l) { if (!pop.isConnected || l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && (/dialog/.test(n.getAttribute('role') || '') || !!n.querySelector('[role*="dialog"]')); }); })) done(); });
    watch.observe(document.body, { childList: true, subtree: true });
    shut.focus({ preventScroll: true });
    return true;
  }
  /* A link that has to leave the page (BrainPOP, a page the teacher linked): its own small window, with no tabs and no toolbar. Gives the window, or null
     when the browser says no (then the link opens the usual way). */
  var outWin = null;
  function openOut(link) {
    var sw = screen.availWidth || 1366, sh = screen.availHeight || 700, w = Math.min(1100, sw - 60), h = Math.min(760, sh - 60), win = null;
    try { if (outWin && !outWin.closed) outWin.close(); } catch (e) { /* gone */ }
    try { win = window.open(link, '_blank', 'popup=yes,width=' + w + ',height=' + h + ',left=' + Math.round((sw - w) / 2) + ',top=' + Math.round((sh - h) / 2)); } catch (e) { /* no */ }
    if (win) { try { win.opener = null; } catch (e) { /* fine */ } }
    outWin = win;
    return win;
  }
  // A button that opens the video in its own small window and tells the page, so it doesn't count as leaving
  function opener(link, cls, words) {
    var a = el('a', cls), tell = function (e) {
      if (e.button === 2) return;
      var win = e.type === 'click' && !e.ctrlKey && !e.metaKey && !e.shiftKey ? openOut(link) : null;
      if (win) e.preventDefault();
      a.dispatchEvent(new CustomEvent('qk-video-open', { bubbles: true, detail: { link: link, win: win } }));
    };
    a.href = link; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = ICON.out;
    a.appendChild(document.createTextNode(words));
    a.addEventListener('click', tell);
    a.addEventListener('auxclick', tell);
    return a;
  }

  /* ---------------- answers in words ---------------- */
  function lines(it, answer) {
    var a = String(answer == null ? '' : answer).trim(), c = it.choices || [], w = function (n) { return n ? words1(c[n - 1]) : '(blank)'; };
    if (!a) return [];
    if (it.kind === 'dropdown' || it.kind === 'dragwords') return nums(a, Math.max(it.blanks || 0, a.split(',').length), c.length).map(function (n, k) { return 'Blank ' + (k + 1) + ': ' + w(n); });
    if (it.kind === 'labeldrag') return nums(a, (it.boxes || []).length, c.length).map(function (n, k) { return (k + 1) + '. ' + w(n); });
    if (it.kind === 'match' || it.kind === 'grid') return nums(a, (it.grid || []).length, c.length).map(function (n, k) { return plain(it.grid[k]) + ': ' + w(n); });
    if (it.kind === 'sort') {
      var v = nums(a, (it.grid || []).length, c.length), out = [];
      c.forEach(function (g, k) { var l = it.grid.filter(function (x, i) { return v[i] === k + 1; }).map(plain); out.push(words1(g) + ': ' + (l.join(', ') || '(none)')); });
      var left = it.grid.filter(function (x, i) { return !v[i]; }).map(plain);
      if (left.length) out.push('Not in a group: ' + left.join(', '));
      return out;
    }
    if (it.kind === 'order') return orderIds(it, a).ids.map(function (id, k) { return (k + 1) + '. ' + words1((it.items || []).filter(function (x) { return String(x.id) === id; })[0]); });
    if (it.kind === 'mixed') {
      var P = it.parts || [];
      return parts(a, P.length).map(function (x, k) {
        if (x.trim() && P[k].o) x = x.split(',').map(function (id) { return words1(P[k].o.filter(function (o) { return String(o.id) === id; })[0]) || id; }).join('; ');
        return 'Box ' + (k + 1) + ': ' + (x.trim() || '(blank)');
      });
    }
    return [a];
  }
  function words(it, answer) { return lines(it, answer).join('\n'); }
  // right: the list the server sends (choice numbers, ids, or an answer per part), or an answer string
  function right(it, r) {
    if (r == null || r === '') return '';
    if (Array.isArray(r)) r = it.kind === 'mixed' ? JSON.stringify(r.map(function (x) { return Array.isArray(x) ? x.join(',') : x == null ? '' : String(x); })) : r.map(function (x) { return x && x.id != null ? x.id : x; }).join(',');
    return words(it, r);
  }
  function answered(it, answer) {
    var a = String(answer == null ? '' : answer).trim();
    if (!a) return false;
    if (it.kind === 'mixed') return parts(a, (it.parts || []).length).some(function (x) { return x.trim() !== ''; });
    return a.split(',').some(function (x) { return x.trim() !== ''; });
  }
  function speak(it, seed) {
    var c = it.choices || [], bank = function (list, n) { return mixed(n, it, seed).map(function (i) { return list[i]; }).join(', ') + '.'; }, out = [];
    var q = hasGaps(it) ? plain(it.q).replace(/_{3,}/g, ', blank, ') : plain(it.q);
    out.push(q);
    if (it.kind === 'dropdown') out.push('The choices are: ' + c.map(words1).join(', ') + '.');
    if (it.kind === 'dragwords') out.push('The words are: ' + bank(c.map(words1), c.length));
    if (it.kind === 'labeldrag') out.push('The labels are: ' + bank(c.map(words1), c.length));
    if (it.kind === 'match') { (it.grid || []).forEach(function (r) { out.push(plain(r) + '.'); }); out.push('The answers are: ' + bank(c.map(words1), c.length)); }
    if (it.kind === 'sort') { out.push('The groups are: ' + c.map(words1).join(', ') + '.'); out.push('The cards are: ' + bank((it.grid || []).map(plain), (it.grid || []).length)); }
    if (it.kind === 'order') out.push('Put these in order: ' + (it.items || []).map(words1).join('. ') + '.');
    if (it.kind === 'mixed') (it.parts || []).forEach(function (p, k) { if (p.o) out.push('Box ' + (k + 1) + '. ' + p.o.map(function (o, j) { return (p.k === 'choice' ? LETTERS.charAt(j) + '. ' : '') + words1(o); }).join('. ') + '.'); });
    return out.join(' ');
  }

  var draw = { match: match, sort: sort, dragwords: dragwords, labeldrag: labeldrag, order: order, mixed: mixedKind, dropdown: dropdown };
  window.QKINDS = { draw: draw, areas: areas, kinds: Object.keys(draw), lead: lead, embed: embed, openOut: openOut, openHere: openHere, shutHere: shutHere, linkSay: linkSay, side: side, layout: layout, words: words, right: right, answered: answered, speak: speak };
})();

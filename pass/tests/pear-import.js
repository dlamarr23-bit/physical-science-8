/* Bringing in a test from Pear Assessment (Donny, 2026-12-19).
   The "Copy from Pear" bookmark (pear-copy.js) reads a test on assessment.peardeck.com with the teacher's own Pear
   sign-in and hands it to My tests. This file turns Pear's questions into rows for the Questions tab, in the cells
   the question editor (../test/assets/assignments-page.js) and the grader read:
     multiple choice / select all / true or false  -> the same kinds
     match table (choiceMatrix), sort into groups (classification), put in order (orderList, sortList), matching (matchList),
     drag words into a sentence (clozeDragDrop), drag labels onto a picture (clozeImageDragDrop) -> the same kinds (2026-12-23;
     before that they became match tables, dropdowns and typed labels)
     dropdowns (clozeDropDown) -> Dropdown when every menu has the same words, Mixed answers when each has its own
     type in a blank (clozeText) -> Short answer (one blank) or Mixed answers (more blanks)
     labels to type on a picture (clozeImageText) -> Label a picture; labels to pick (clozeImageDropDown) -> Drag labels
     graphs and drawings -> Draw; essays and math -> Written answer, graded by hand
   Anything that changed on the way in is listed (changes), so the page can tell the teacher.
   PEAR_IMPORT.convert(test, { rich: html -> cell text, plain: html -> one line of text }) answers
   { title, rows: [{ cells, kind, n, from }], pics: [picture links], changes: [{ n, text }], points, counts }.
   It runs in the teacher's browser only; dev/kinds-check.mjs tries it on made-up Pear questions. */
(function (root) {
  var MAX_CHOICES = 12, MAX_ORDER = 20, PICTURE = 'Picture (Drive or https link)';
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
  var BLANK = /<(textdropdown|textinput|response|mathinput|paragraphnumber)\b([^>]*?)(?:\/>|>\s*(?:<\/\1>)?)/gi;

  function str(v) { return v == null ? '' : String(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }
  function idOf(attrs) { var m = /\bid\s*=\s*"([^"]+)"/i.exec(attrs || ''); return m ? m[1] : ''; }
  function lc(s) { return str(s).toLowerCase().trim(); }
  // Choice k for a Right choice cell: "#10" when a choice says 10, since "10" alone would be that one
  function no(k, cells) { for (var i = 1; k > 9 && i <= 30; i++) if (String(cells['Choice ' + i] == null ? '' : cells['Choice ' + i]).trim() === String(k)) return '#' + k; return String(k); }
  // A word list cell splits on , ; and new lines, and + @ "NOT " are special there: an answer keeps its words only
  function keyWord(s) { return str(s).replace(/[,;\n\r]+/g, ' ').replace(/[+@]/g, ' ').replace(/^\s*NOT\s+/i, '').replace(/\s+/g, ' ').trim(); }
  function uniq(list) { var seen = {}, out = []; list.forEach(function (x) { var k = lc(x); if (x && !seen[k]) { seen[k] = 1; out.push(x); } }); return out; }

  // An ID for an item of a Blanks cell, from its words (never its place, which would give the order away)
  function idFor(words, seen) {
    var h = 5381, t = str(words), i, id;
    do { for (i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; id = 'p' + h.toString(36).slice(-6); t += '+'; } while (seen[id]);
    seen[id] = 1;
    return id;
  }

  // The pictures in a piece of Pear's HTML, in order (https only)
  function picsIn(html) {
    var out = [], re = /<img\b[^>]*?\bsrc\s*=\s*"([^"]+)"/gi, m;
    while ((m = re.exec(str(html)))) if (/^https:\/\//i.test(m[1])) out.push(m[1].replace(/&amp;/g, '&'));
    return out;
  }
  function dropPic(html, url) {
    var done = false;
    return str(html).replace(/<img\b[^>]*>/gi, function (t) {
      if (done) return t;
      var m = /\bsrc\s*=\s*"([^"]+)"/i.exec(t);
      if (m && m[1].replace(/&amp;/g, '&') === url) { done = true; return ''; }
      return t;
    });
  }
  // Pear's blanks (dropdown, typed box, drag box) in the order they appear, each turned into ___
  function blanks(html, mark) {
    var ids = [];
    var out = str(html).replace(BLANK, function (t, tag, attrs) {
      if (/paragraphnumber/i.test(tag)) return '';
      ids.push(idOf(attrs));
      return mark ? mark(ids.length) : ' ___ ';
    });
    return { html: out, ids: ids };
  }

  function convert(test, opt) {
    opt = opt || {};
    var rich = opt.rich || function (h) { return str(h).replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim(); };
    var plain = opt.plain || function (h) { return rich(h).replace(/<img [^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
    var one = function (h) { return plain(h).replace(/\s+/g, ' ').trim(); };
    var rows = [], pics = [], changes = [], counts = {}, n = 0, total = 0, section = '';
    var keepPic = function (u) { if (u && pics.indexOf(u) === -1) pics.push(u); return u; };
    var said = function (text) { changes.push({ n: n, text: text }); };
    var groups = arr(test && test.itemGroups);

    // The question text, its first picture moved to the Picture column (beside the answers), the rest kept in place
    function stem(html, cells, noPic) {
      var h = str(html), p = noPic ? [] : picsIn(h);
      if (p.length) { cells['Picture (Drive or https link)'] = keepPic(p[0]); h = dropPic(h, p[0]); }
      picsIn(h).forEach(keepPic);
      var t = rich(h);
      return t;
    }
    function choiceCell(html) {
      var p = picsIn(html), h = str(html);
      if (p.length) { keepPic(p[0]); h = dropPic(h, p[0]); picsIn(h).forEach(keepPic); }
      var t = one(h);   // a choice is plain words (the test page draws it as text), its picture on the last line
      return p.length ? (t ? t + '\n' : '') + p[0] : t;
    }
    function scoreOf(q, item, many) {
      var v = q && q.validation && q.validation.validResponse && q.validation.validResponse.score;
      var s = num(v, NaN);
      if (!isFinite(s) && item && item.itemLevelScoring) s = num(item.itemLevelScore, NaN) / (many || 1);
      if (!isFinite(s) || s < 0) s = 1;
      return Math.round(s * 100) / 100;
    }
    function add(cells, kind, from, pts) {
      if (kind !== 'note') { cells.Points = String(pts); total += pts; }
      if (section) cells.Section = section;   // a strip with the Pear section's name over its questions
      rows.push({ cells: cells, kind: kind, n: kind === 'note' ? 0 : n, from: from });
      counts[kind] = (counts[kind] || 0) + 1;
    }
    function valid(q) { return (q.validation && q.validation.validResponse && q.validation.validResponse.value); }
    function answersOf(q) {
      if (q.groupPossibleResponses) { var g = [].concat.apply([], arr(q.possibleResponseGroups).map(function (x) { return arr(x && x.responses); })); if (g.length) return g; }
      return arr(q.possibleResponses);
    }
    // Another right answer for the whole question: only some kinds can keep one, so say it
    function otherRight(q) { if (alts(q).length) said('also took another answer as right; only the main one came over, so check its answers.'); }
    // The place of a word in a list: the very same word first (CO is not Co), then without capitals
    function wordAt(list, w) { var k = w ? list.indexOf(w) : -1; return k !== -1 || !w ? k : list.map(lc).indexOf(lc(w)); }
    function alts(q) { return arr(q.validation && q.validation.altResponses).map(function (a) { return a && a.value; }); }

    // ---- each kind of Pear question ----
    function multipleChoice(q, pts) {
      var opts = arr(q.options), cells = { Question: '' };
      cells.Question = stem(q.stimulus, cells);
      var vals = arr(valid(q)), right = [];
      vals.forEach(function (v) {
        var i = typeof v === 'number' ? v : opts.map(function (o) { return o && o.value; }).indexOf(v);
        if (i >= 0 && right.indexOf(i) === -1) right.push(i);
      });
      var labels = opts.map(function (o) { return one(o && o.label); });
      if (opts.length === 2 && /^true$/i.test(labels[0]) && /^false$/i.test(labels[1]) && right.length <= 1 && !q.multipleResponses) {
        cells['Answer type'] = 'true/false';
        if (right.length) cells['Right choice'] = right[0] === 0 ? 'TRUE' : 'FALSE';
        return add(cells, 'tf', q.type, pts);
      }
      if (opts.length > MAX_CHOICES) said('had ' + opts.length + ' choices; the first ' + MAX_CHOICES + ' came over.');
      opts.slice(0, MAX_CHOICES).forEach(function (o, i) { cells['Choice ' + (i + 1)] = choiceCell(o && o.label); });
      right = right.filter(function (i) { return i < MAX_CHOICES; }).sort(function (a, b) { return a - b; });
      var sel = !!q.multipleResponses || right.length > 1;
      cells['Answer type'] = sel ? 'multiple select' : 'multiple choice';
      if (right.length) cells['Right choice'] = right.map(function (i) { return no(i + 1, cells); }).join(', ');
      if (alts(q).length) said('had other answers Pear also took; only the main answer key came over.');
      add(cells, sel ? 'select' : 'choice', q.type, pts);
    }

    // A match table: rows, column heads and each row's right column (0 based, -1 = none)
    function grid(q, pts, qtext, rowNames, heads, right, from, pic) {
      var cells = { Question: '' };
      if (pic) cells['Picture (Drive or https link)'] = pic;
      cells.Question = qtext != null ? qtext : stem(q.stimulus, cells);
      heads.slice(0, MAX_CHOICES).forEach(function (h, i) { cells['Choice ' + (i + 1)] = h || 'Column ' + (i + 1); });
      cells['Grid rows'] = rowNames.map(function (r, j) { return r || 'Row ' + (j + 1); }).join('\n');
      cells['Right choice'] = right.map(function (c) { return c >= 0 && c < MAX_CHOICES ? no(c + 1, cells) : ''; }).join(', ');
      cells['Answer type'] = 'grid';
      add(cells, 'grid', from, pts);
    }
    // Matching, sort into groups, drag words and drag labels: choices = the answers (words, or words and a picture link), right = one per place (from 0)
    function places(type, kind, cells, choices, right, pts, from) {
      var list = choices.map(function (c, i) { return { c: c, i: i }; });
      if (list.length > MAX_CHOICES) {
        var room = MAX_CHOICES - uniq(right.map(String)).length;
        if (room < 0) return false;
        list = list.filter(function (x) { if (right.indexOf(x.i) !== -1) return true; if (room > 0) { room--; return true; } return false; });
        said('had ' + choices.length + ' answers to pick from; the right ones and the first wrong ones came over (' + MAX_CHOICES + ' at most).');
      }
      list.forEach(function (x, i) { cells['Choice ' + (i + 1)] = x.c; });
      cells['Right choice'] = right.map(function (r) { return no(list.map(function (x) { return x.i; }).indexOf(r) + 1, cells); }).join(', ');
      cells['Answer type'] = type;
      add(cells, kind, from, pts);
      return true;
    }
    // One line of a Grid rows or Blanks cell: its words, and its picture
    function cardCell(html) {
      var p = picsIn(html);
      p.forEach(keepPic);
      return (one(html) + p.map(function (u) { return ' <img ' + u + '>'; }).join('')).trim();
    }
    function choiceMatrix(q, pts) {
      var stems = arr(q.stems).map(one), heads = arr(q.options).map(one), v = valid(q), ids = arr(q.responseIds), many = false;
      var right = stems.map(function (s, j) {
        var hit = [];
        if (Array.isArray(v)) { var x = v[j]; (Array.isArray(x) ? x : x == null ? [] : [x]).forEach(function (c) { if (typeof c === 'number') hit.push(c); }); }
        else if (v && typeof v === 'object') arr(ids[j]).forEach(function (rid, c) { if (v[rid]) hit.push(c); });
        if (hit.length > 1) many = true;
        return hit.length ? hit[0] : -1;
      });
      if (many) said('let a row have more than one right column; each row keeps its first one.');
      grid(q, pts, null, stems, heads, right, q.type);
    }
    function classification(q, pts) {
      var items = answersOf(q).map(function (r) { return typeof r === 'string' ? { id: r, label: r } : { id: r.id || r.value, label: r.value != null && r.id ? r.value : r.label }; });
      var ui = q.uiStyle || {}, cols = arr(ui.columnTitles).map(one), rowT = arr(ui.rowTitles).map(one);
      var cl = arr(q.classifications), v = valid(q), heads = [], colOf = {};
      if (cl.length) cl.forEach(function (c, k) {
        var h = [rowT[c.rowIndex], cols[c.columnIndex]].filter(Boolean).join(': ');
        heads.push(h || 'Group ' + (k + 1)); colOf[c.id] = k;
      });
      else cols.forEach(function (h, k) { heads.push(h || 'Group ' + (k + 1)); });
      var right = items.map(function () { return -1; }), twice = false;
      var put = function (k, rid) {
        var at = -1;
        items.forEach(function (it, j) { if (at === -1 && (it.id === rid || (typeof rid === 'number' && j === rid))) at = j; });
        if (at === -1) return;
        if (right[at] !== -1 && right[at] !== k) twice = true; else right[at] = k;
      };
      if (Array.isArray(v)) v.forEach(function (list, k) { arr(list).forEach(function (rid) { put(k, rid); }); });
      else if (v && typeof v === 'object') Object.keys(v).forEach(function (cid) { var k = cid in colOf ? colOf[cid] : -1; if (k !== -1) arr(v[cid]).forEach(function (rid) { put(k, rid); }); });
      otherRight(q);
      if (twice) said('put one card in two groups; it keeps the first.');
      var cells = { Question: '' }, cards = items.map(function (it, j) { return { t: cardCell(it.label), r: right[j] }; });
      cells.Question = stem(q.stimulus, cells);
      if (heads.length < 2 || heads.length > MAX_CHOICES || !cards.some(function (c) { return c.r >= 0; })) { said('is sort into groups with no answer key this page could read; set each card\'s group on the card.'); return grid(q, pts, cells.Question, items.map(function (it) { return one(it.label); }), heads, right, q.type, cells[PICTURE]); }
      if (cards.some(function (c) { return c.r < 0; })) said('had cards that belong in no group; they were left out: ' + cards.filter(function (c) { return c.r < 0; }).map(function (c) { return one(c.t) || '(a picture)'; }).join(', ') + '.');
      cards = cards.filter(function (c) { return c.r >= 0; });
      cells['Grid rows'] = cards.map(function (c) { return c.t; }).join('\n');
      places('sort into groups', 'sort', cells, heads, cards.map(function (c) { return c.r; }), pts, q.type);
    }
    function order(q, pts) {
      var list = [], pos = [];
      if (q.type === 'sortList') {
        list = arr(q.source).map(cardCell);
        pos = list.map(function () { return -1; });
        arr(valid(q)).forEach(function (src, p) { if (typeof src === 'number' && src >= 0 && src < list.length) pos[src] = p; });
      } else if (Array.isArray(q.list)) {
        list = q.list.map(function (x) { return cardCell(x && typeof x === 'object' ? x.label || x.value : x); });
        pos = list.map(function () { return -1; });
        var v = valid(q);
        if (Array.isArray(v)) v.forEach(function (src, p) { if (typeof src === 'number' && src >= 0 && src < list.length) pos[src] = p; });
        else if (v && typeof v === 'object') q.list.forEach(function (x, j) { var k = x && x.value; if (k in v) pos[j] = num(v[k], -1); });
      } else if (q.list && typeof q.list === 'object') {
        var keys = Object.keys(q.list), v2 = valid(q) || {};
        list = keys.map(function (k) { return cardCell(q.list[k]); });
        pos = keys.map(function (k) { return k in v2 ? num(v2[k], -1) : -1; });
      }
      // every place used once: the right order is known
      var by = pos.map(function (p, j) { return { p: p, t: list[j] }; }).sort(function (a, b) { return a.p - b.p; });
      if (list.length > 1 && list.length <= MAX_ORDER && by.every(function (x, k) { return x.t && x.p >= 0 && (!k || x.p > by[k - 1].p); })) {
        var cells = { Question: '' }, seen = {};
        cells.Question = stem(q.stimulus, cells);
        cells.Blanks = JSON.stringify(by.map(function (x) { return { id: idFor(x.t, seen), t: x.t }; }));
        cells['Answer type'] = 'put in order';
        return add(cells, 'order', q.type, pts);
      }
      if (list.length > MAX_CHOICES) { said('put ' + list.length + ' things in order; that is too many for a Match table, so it is a Written answer you grade by hand.'); return written(q, pts, true); }
      said('is put in order with no answer key this page could read; it is a Match table, so pick each one\'s place on the card.');
      grid(q, pts, null, list, ORD.slice(0, list.length), pos, q.type);
    }

    // A dropdown in a sentence: every menu offers the same words (Choice 1..n), each ___ has its right one
    function dropdown(q, pts, text, words, rightWords, from, pic) {
      var cells = { Question: text };
      if (pic) cells['Picture (Drive or https link)'] = pic;
      // the words in Pear's order; past 12, the right ones and the first wrong ones
      var all = uniq(words.concat(rightWords.filter(String))), list = all;
      if (all.length > MAX_CHOICES) {
        var need = uniq(rightWords.filter(String)).map(lc), room = MAX_CHOICES - need.length;
        list = all.filter(function (w) { if (need.indexOf(lc(w)) !== -1) return true; if (room > 0) { room--; return true; } return false; });
        said('had ' + all.length + ' words for its menus; the right ones and the first wrong ones came over (' + MAX_CHOICES + ' at most).');
      }
      if (rightWords.some(function (w) { return !w; })) said('has a menu with no right word set in Pear; pick it on the card.');
      list.forEach(function (w, i) { cells['Choice ' + (i + 1)] = w; });
      cells['Right choice'] = rightWords.map(function (w) { var i = list.map(lc).indexOf(lc(w)); return i === -1 ? '' : no(i + 1, cells); }).join(', ');
      cells['Answer type'] = 'dropdown';
      add(cells, 'drop', from, pts);
    }
    function clozeDropDown(q, pts) {
      var cells = {}, b = blanks(q.stimulus), text = stem(b.html, cells);
      var opts = q.options, v = valid(q), words = [], rightW = [];
      var ri = {}; arr(q.responseIds).forEach(function (r) { if (r) ri[r.id] = r.index; });
      b.ids.forEach(function (id, j) {
        var idx = id in ri ? ri[id] : j;
        var o = Array.isArray(opts) ? opts[idx] : opts && opts[id];
        arr(o).forEach(function (w) { words.push(one(w)); });
        var r = '';
        if (Array.isArray(v)) { var e = v.filter(function (x) { return x && typeof x === 'object' && x.id === id; })[0] || v[idx]; r = e && typeof e === 'object' ? e.value : e; }
        rightW.push(one(r));
      });
      var sets = b.ids.map(function (id, j) { var o = Array.isArray(opts) ? opts[id in ri ? ri[id] : j] : opts && opts[id]; return arr(o).map(one).map(lc).sort().join('|'); });
      var also = b.ids.map(function () { return []; });
      alts(q).forEach(function (a) {
        var w = b.ids.map(function (id, j) { var e = arr(a).filter(function (x) { return x && typeof x === 'object' && x.id === id; })[0] || arr(a)[id in ri ? ri[id] : j]; return one(e && typeof e === 'object' ? e.value : e); });
        w.forEach(function (x, j) { if (x && x !== rightW[j]) also[j].push(x); });
      });
      if (sets.some(function (x) { return x !== sets[0]; })) {
        var left = [];
        var parts = b.ids.map(function (id, j) {
          var o = Array.isArray(opts) ? opts[id in ri ? ri[id] : j] : opts && opts[id], seen = {}, list = arr(o).map(one).filter(function (w, i, all) { return w && all.indexOf(w) === i; }), k;
          var fewer = list.filter(function (w) { return also[j].indexOf(w) === -1; });
          if (fewer.length > 1 && fewer.length < list.length) { left = left.concat(list.filter(function (w) { return fewer.indexOf(w) === -1; })); list = fewer; }
          k = wordAt(list, rightW[j]);
          if (k === -1 && rightW[j]) { list.push(rightW[j]); k = list.length - 1; }
          if (list.length > MAX_CHOICES || list.length < 2 || k === -1) return null;
          var y = list.map(function (w) { return { id: idFor(w, seen), t: w }; });
          return { k: 'drop', o: y, r: [y[k].id] };
        });
        if (parts.length <= MAX_ORDER && parts.every(Boolean)) {
          if (left.length) said('took more than one answer as right. A menu has one right answer here, so the other right one was taken off its menu: ' + left.join(', ') + '.');
          else otherRight(q);
          cells.Question = text; cells.Blanks = JSON.stringify(parts); cells['Answer type'] = 'mixed';
          return add(cells, 'mixed', q.type, pts);
        }
        said('had different words in each menu; now every menu offers all of them.');
      }
      otherRight(q);
      dropdown(q, pts, text, words, rightW, q.type, cells['Picture (Drive or https link)']);
    }
    function clozeDragDrop(q, pts) {
      var cells = {}, b = blanks(q.stimulus), text = stem(b.html, cells);
      var opts = arr(q.options).map(function (o) { return o && typeof o === 'object' ? { v: o.value, t: one(o.label), c: choiceCell(o.label) } : { v: o, t: one(o), c: choiceCell(o) }; });
      var ri = {}; arr(q.responseIds).forEach(function (r) { if (r) ri[r.id] = r.index; });
      var v = arr(valid(q)), at = [];
      otherRight(q);
      var rightW = b.ids.map(function (id, j) {
        var e = v[id in ri ? ri[id] : j];
        if (e && typeof e === 'object') e = e.value != null ? e.value : e.id;
        var hit = opts.filter(function (o) { return o.v === e; })[0];
        at.push(hit ? opts.indexOf(hit) : wordAt(opts.map(function (o) { return o.t; }), one(e)));
        return hit ? hit.t : one(e);
      });
      if (b.ids.length && opts.length && opts.every(function (o) { return o.c; }) && at.every(function (k) { return k >= 0; })) { cells.Question = text; if (places('drag words', 'dragwords', cells, opts.map(function (o) { return o.c; }), at, pts, q.type)) return; }
      said('was drag words into the blanks; each blank is a dropdown now.');
      dropdown(q, pts, text, opts.map(function (o) { return o.t; }), rightW, q.type, cells['Picture (Drive or https link)']);
    }
    function matchList(q, pts) {
      var cells = {}, text = stem(q.stimulus, cells);
      var resp = answersOf(q);
      resp = resp.map(function (r) { var h = r && typeof r === 'object' ? (r.label != null ? r.label : r.value) : r; return { v: r && typeof r === 'object' ? r.value : r, t: one(h), pic: picsIn(h)[0] || '' }; });
      var list = arr(q.list).map(function (x) { return x && typeof x === 'object' ? { v: x.value, t: one(x.label), c: cardCell(x.label) } : { v: x, t: one(x), c: cardCell(x) }; });
      var v = valid(q);
      otherRight(q);
      var at = list.map(function (it, j) {
        var e = Array.isArray(v) ? v[j] : v && typeof v === 'object' ? v[it.v] : '', k = -1;
        resp.forEach(function (r, i) { if (k === -1 && r.v === e) k = i; });
        return k;
      });
      if (list.length && resp.length > 1 && at.every(function (k) { return k >= 0; })) {
        cells.Question = text;
        cells['Grid rows'] = list.map(function (it) { return it.c; }).join('\n');
        if (places('matching', 'match', cells, resp.map(function (r) { return r.pic ? (r.t ? r.t + '\n' : '') + keepPic(r.pic) : r.t; }), at, pts, q.type)) return;
      }
      var rightW = list.map(function (it, j) {
        var e = Array.isArray(v) ? v[j] : v && typeof v === 'object' ? v[it.v] : '';
        var hit = resp.filter(function (r) { return r.v === e; })[0];
        return hit ? hit.t : one(e);
      });
      text = (text ? text + '\n' : '') + list.map(function (it) { return it.t + ': ___'; }).join('\n');
      said('was matching; each item has a dropdown of the answers now.');
      dropdown(q, pts, text, resp.map(function (r) { return r.t; }), rightW, q.type, cells['Picture (Drive or https link)']);
    }
    function clozeText(q, pts) {
      var v = valid(q), many = 0;
      var b0 = blanks(q.stimulus);
      many = b0.ids.length;
      var answersFor = function (id, j) {
        var out = [];
        var pick = function (val) {
          if (Array.isArray(val)) { var e = val.filter(function (x) { return x && typeof x === 'object' && x.id === id; })[0] || val[j]; out.push(keyWord(e && typeof e === 'object' ? e.value : e)); }
          else if (val && typeof val === 'object') out.push(keyWord(val[id]));
        };
        pick(v); alts(q).forEach(pick);
        return uniq(out.filter(String));
      };
      var cells = {};
      if (many <= 1) {
        var b = blanks(q.stimulus, function () { return ' _____ '; });
        cells.Question = stem(b.html, cells);
        cells['Answer type'] = 'short';
        cells['Idea 1 key words'] = answersFor(b.ids[0], 0).join(', ');
        return add(cells, 'short', q.type, pts);
      }
      if (many <= MAX_ORDER) {
        var parts = b0.ids.map(function (id, j) {
          var a = answersFor(id, j), n = a[0] && /^-?\d+(\.\d+)?$/.test(a[0]);
          return !a.length ? null : n && a.length === 1 ? { k: 'number', a: a[0], tol: 0 } : { k: 'text', keys: a.join(', ') };
        });
        if (parts.every(Boolean)) {
          cells.Question = stem(b0.html, cells); cells.Blanks = JSON.stringify(parts); cells['Answer type'] = 'mixed';
          return add(cells, 'mixed', q.type, pts);
        }
      }
      var b2 = blanks(q.stimulus, function (k) { return ' (' + k + ') _____ '; });
      cells.Question = stem(b2.html, cells) + '\nType the missing words in order, 1 to ' + many + '.';
      b2.ids.forEach(function (id, j) { cells['Idea ' + (j + 1) + ' key words'] = answersFor(id, j).join(', '); cells['Idea ' + (j + 1) + ' hint'] = '[blank ' + (j + 1) + '] What goes in blank ' + (j + 1) + '?'; });
      cells['Allow short answer (x = skip the minimum length)'] = 'x';
      said('had ' + many + ' blanks to type in; it is a Written answer now that checks for each blank\'s word.');
      add(cells, 'written', q.type, pts);
    }
    function labels(q, pts) {
      var cells = { Question: '' };
      cells.Question = stem(q.stimulus, cells, true);
      var img = str(q.imageUrl);
      if (!/^https:\/\//i.test(img)) { said('is a picture to label, but its picture did not come with it, so it is a Written answer you grade by hand.'); return written(q, pts, true); }
      cells['Picture (Drive or https link)'] = keepPic(img);
      var resp = arr(q.responses), io = q.imageOptions || {};
      var W = num(q.imageWidth, 0) || num(q.imageOriginalWidth, 0) || 600;
      var H = W * (num(q.imageOriginalHeight, 0) / (num(q.imageOriginalWidth, 0) || 1)) || num(q.imageHeight, 0) || 400;
      var dx = num(io.x, 0), dy = num(io.y, 0), v = valid(q);
      var opts = arr(q.options);
      var textOf = function (k, r, whole) {   // whole = the label as it is in the list, its picture too
        var out = [], keyWordOf = keyWord, one0 = one;
        if (whole) { keyWordOf = function (x) { return x; }; one0 = choiceCell; }
        var one1 = function (val) {
          if (q.type === 'clozeImageDragDrop') {
            if (Array.isArray(val)) {
              var e = val.filter(function (x) { return x && typeof x === 'object' && x.containerIndex === k; })[0];
              if (e) arr(e.optionIds).forEach(function (oid) { var o = opts.filter(function (x) { return x && x.id === oid; })[0]; if (o) out.push(keyWordOf(one0(o.value))); });
              else if (val[k] != null && typeof val[k] !== 'object') out.push(keyWordOf(one0(val[k])));
              else if (Array.isArray(val[k])) val[k].forEach(function (w) { out.push(keyWordOf(one0(w))); });
            }
          } else if (Array.isArray(val)) out.push(keyWordOf(one0(val[k])));
          else if (val && typeof val === 'object') out.push(keyWordOf(one0(val[r && r.id])));
        };
        one1(v); if (!whole) alts(q).forEach(one1);
        return uniq(out.filter(String));
      };
      var boxes = [], keys = [], wholes = [], bare = 0;
      resp.forEach(function (r, k) {
        var words = textOf(k, r), whole = q.type === 'clozeImageText' ? [] : textOf(k, r, true);
        if (!words.length && !whole.length) { bare++; return; }
        wholes.push(whole.length === 1 ? whole[0] : '');
        var x = (num(r.left, 0) - dx) / W * 100, y = (num(r.top, 0) - dy) / H * 100, w = num(r.width, 120) / W * 100, h = num(r.height, 32) / H * 100;
        var f = function (z) { return Math.round(Math.max(0, Math.min(100, z)) * 10) / 10; };
        boxes.push('Box ' + (boxes.length + 1) + ': ' + f(x) + ', ' + f(y) + ', ' + f(Math.min(w, 100 - x)) + ', ' + f(Math.min(h, 100 - y)));
        keys.push(words.join(', '));
      });
      if (!boxes.length) { said('is a picture to label with no right labels set in Pear, so it is a Written answer you grade by hand.'); return written(q, pts, true); }
      if (bare) said('had ' + bare + (bare === 1 ? ' box' : ' boxes') + ' with no right label set in Pear; left out.');
      cells['Boxes on picture'] = boxes.join('\n');
      if (q.type !== 'clozeImageText') {
        var all = q.type === 'clozeImageDragDrop' ? opts.map(function (o) { return choiceCell(o && typeof o === 'object' ? o.value : o); }) : [].concat.apply([], arr(q.options).map(arr)).map(one);
        all = all.filter(function (w, i) { return w && all.indexOf(w) === i; });
        if (alts(q).length) otherRight(q);
        var low = all.map(function (w) { return lc(keyWord(one(w))); }), ats = keys.map(function (k, j) { var a = wholes[j] ? all.indexOf(wholes[j]) : -1; return a !== -1 ? a : k ? low.indexOf(lc(k)) : -1; });
        if (all.length && ats.every(function (k) { return k >= 0; })) {
          if (q.type === 'clozeImageDropDown') said('let students pick each label from a menu; now they drag the labels.');
          if (places('drag labels', 'labeldrag', cells, all, ats, pts, q.type)) return;
        }
      }
      keys.forEach(function (k, j) { cells['Idea ' + (j + 1) + ' key words'] = k; });
      cells['Answer type'] = 'label';
      if (q.type !== 'clozeImageText') {
        var bank = q.type === 'clozeImageDragDrop' ? opts.map(function (o) { return one(o && typeof o === 'object' ? o.value : o); }) : [].concat.apply([], arr(q.options).map(arr)).map(one);
        bank = uniq(bank.filter(String));
        if (bank.length) cells.Question = (cells.Question ? cells.Question + '\n' : '') + 'Labels to use: ' + bank.join(', ');
        said('let students ' + (q.type === 'clozeImageDragDrop' ? 'drag' : 'pick') + ' the labels; now they type them (the labels to use are listed under the question).');
      }
      add(cells, 'label', q.type, pts);
    }
    function draw(q, pts) {
      var cells = { Question: '' };
      cells.Question = stem(blanks(q.stimulus).html, cells);
      var src = q.image && (q.image.source || q.image.url);
      if (!cells['Picture (Drive or https link)'] && /^https:\/\//i.test(str(src))) cells['Picture (Drive or https link)'] = keepPic(src);
      cells['Answer type'] = 'draw';
      said('was a ' + (q.type === 'graph' ? 'graph to plot' : 'drawing') + '; students draw it now, and you give the points when you look at the drawings.');
      add(cells, 'draw', q.type, pts);
    }
    function written(q, pts, quiet) {
      var cells = { Question: '' };
      cells.Question = stem(blanks(q.stimulus, function () { return ' _____ '; }).html, cells);
      cells['Grade by hand'] = 'x';
      if (q.sampleAnswer && typeof q.sampleAnswer === 'string' && one(q.sampleAnswer)) cells['Example answer'] = one(q.sampleAnswer).slice(0, 2000);
      if (!quiet && !/^essay/.test(q.type || '')) said('was a kind this program does not have (' + (q.title || q.type) + '); it is a Written answer you grade by hand.');
      add(cells, 'written', q.type, pts);
    }
    function shortText(q, pts) {
      var cells = { Question: '' };
      cells.Question = stem(q.stimulus, cells);
      var words = uniq([valid(q)].concat(alts(q)).map(function (x) { return keyWord(one(x)); }).filter(String));
      if (!words.length) return written(q, pts, true);
      cells['Answer type'] = 'short';
      cells['Idea 1 key words'] = words.join(', ');
      add(cells, 'short', q.type, pts);
    }
    function note(html, title) {
      var cells = { Question: '' };
      cells.Question = (title ? '<b>' + title + '</b>\n' : '') + stem(html, cells);
      cells['Answer type'] = 'note';
      add(cells, 'note', 'passage', 0);
    }

    groups.forEach(function (g) {
      section = groups.length > 1 && g && g.groupName ? str(g.groupName).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) : '';
      arr(g && g.items).forEach(function (item) {
        var data = (item && item.data) || {};
        arr(data.resources).forEach(function (r) { if (r && (r.content || r.stimulus)) note(r.content || r.stimulus, one(r.heading || r.title || '')); });
        var qs = arr(data.questions);
        var real = qs.filter(function (q) { return q && !/^(passage|sectionLabel|text|video|protractor|calculator)$/.test(q.type); }).length;
        qs.forEach(function (q) {
          if (!q || !q.type) return;
          if (/^(passage|sectionLabel|text)$/.test(q.type)) { note(q.content || q.stimulus || q.heading, one(q.heading || '')); return; }
          if (/^(video|protractor|calculator|ruler)$/.test(q.type)) return;
          n++;
          var pts = scoreOf(q, item, real);
          switch (q.type) {
            case 'multipleChoice': return multipleChoice(q, pts);
            case 'choiceMatrix': return choiceMatrix(q, pts);
            case 'classification': return classification(q, pts);
            case 'orderList': case 'sortList': return order(q, pts);
            case 'clozeDropDown': return clozeDropDown(q, pts);
            case 'clozeDragDrop': return clozeDragDrop(q, pts);
            case 'matchList': return matchList(q, pts);
            case 'clozeText': return clozeText(q, pts);
            case 'clozeImageText': case 'clozeImageDragDrop': case 'clozeImageDropDown': return labels(q, pts);
            case 'graph': case 'highlightImage': case 'drawing': case 'fractionEditor': return draw(q, pts);
            case 'shortText': return shortText(q, pts);
            default: return written(q, pts);
          }
        });
      });
    });

    var title = str(test && test.title).replace(/[\u2190-\u2BFF\u2600-\u27BF\uFE0F\u200D]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, '').replace(/\s+/g, ' ').trim();
    return { title: title, rows: rows, pics: pics, changes: changes, points: Math.round(total * 100) / 100, counts: counts };
  }

  root.PEAR_IMPORT = { origin: 'https://assessment.peardeck.com', convert: convert };
})(typeof window !== 'undefined' ? window : globalThis);

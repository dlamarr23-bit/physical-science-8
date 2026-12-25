/* BRINGING IN A Questions.csv (2026-12-23): the file Donny's Claude skills make for a Self-Check, a review game or a Video Check (and a
   Questions tab saved from My tests), as a new Classwork or at the end of an assignment that is there.
   The reading is self-check-import.js's own (SC_IMPORT.convert with file: true), which must be loaded first, so every kind of question comes in
   from a file the same way as from a Self-Check's Google Sheet. This file only knows the file: its commas, a Video Check's columns, and the
   Questions tab of My tests itself.
     CSV_IMPORT.parse(text)            -> [[cell, ...], ...]
     CSV_IMPORT.convert(text, title)   -> what SC_IMPORT.convert answers, and { bad } for a file that isn't one of these. Works in Node.
     CSV_IMPORT.open(ctx)              -> the box on My tests (assignments-page.js csvOpen). ctx.into: { id, title } or null */
(function (root) {
  'use strict';
  var PIC = 'Picture (Drive or https link)';
  var OWN = /^(grid rows|blanks|students can check|side panel|side video|section|answer spot|rubric rows|box hints|show table from|hint|hint 2|hint 3)$/;
  function str(v) { return v == null ? '' : String(v); }
  function lc(v) { return str(v).trim().toLowerCase(); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // The file's words. Excel's plain "CSV" isn't UTF-8: read that way, every ° and curly quote in it would be lost.
  function decode(buf) { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { return new TextDecoder('windows-1252').decode(buf); } }

  function parse(text) {
    text = str(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    var out = [], row = [], cell = '', q = false, i, c, sep = /^[^\n",]*\t/.test(text) || /^"[^"]*"\t/.test(text) ? '\t' : ',';
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else if (c !== '\r') cell += c; }
      else if (c === '"' && cell === '') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); out.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); out.push(row); }
    var full = function (r) { return r.some(function (x) { return x.trim(); }); };
    while (out.length && !full(out[0])) out.shift();
    while (out.length && !full(out[out.length - 1])) out.pop();
    return out;   // blank rows in the middle stay, so "Row 7" is row 7 of the file
  }

  // A Video Check's file, as the same columns a Self-Check has
  function fromVideo(rows) {
    var h = rows[0].map(lc), at = function (re) { for (var i = 0; i < h.length; i++) if (re.test(h[i])) return i; return -1; };
    var C = { t: at(/^pause at/), type: at(/^type/), q: at(/^question$/), ch: at(/^choices/), hint: at(/^hint when wrong/) }, keep = [];
    h.forEach(function (x, i) { if (/^(picture|idea \d+ |points|explanation)/.test(x)) keep.push(i); });
    var head = ['Question', 'Answer type', 'Right choice'], i, times = [], miss = [];
    for (i = 1; i <= 8; i++) head.push('Choice ' + i);
    keep.forEach(function (k) { head.push(rows[0][k]); });
    var out = [head];
    rows.slice(1).forEach(function (r) {
      var ty = lc(r[C.type]), list = str(r[C.ch]).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(String), right = [];
      list = list.slice(0, 8).map(function (x, j) { if (/^\*/.test(x)) { right.push(j + 1); return x.replace(/^\*\s*/, ''); } return x; });
      var multi = /choice|select/.test(ty) && list.length, row = [r[C.q], multi ? (right.length > 1 ? 'select all' : 'multiple choice') : /note/.test(ty) ? 'note' : '', multi ? right.join(', ') : ''];
      for (i = 0; i < 8; i++) row.push(multi ? list[i] || '' : '');
      keep.forEach(function (k) { row.push(r[k]); });
      times.push(str(r[C.t]).trim()); miss.push(str(r[C.hint]).trim());
      out.push(row);
    });
    return { rows: out, times: times, miss: miss };
  }

  // A Questions tab of My tests itself: its cells are ready. A question others draw from (a lab table, a graph's numbers) gets a new ID, since
  // the assignment it goes into can have a question with the old one.
  function own(rows, title) {
    var head = rows[0].map(function (x) { return x.trim(); }), out = [], byId = {}, pics = [], counts = {}, total = 0, changed = [];
    rows.slice(1).forEach(function (r, ri) {
      var cells = {}, id = '';
      head.forEach(function (h, i) { var v = str(r[i]); if (/^(q ?id|question id|id)$/i.test(h)) id = v.trim(); else if (h && v.trim()) cells[h] = v; });
      if (!str(cells.Question).trim()) return;
      var ty = lc(cells['Answer type']) || 'written', note = ty === 'note';
      counts[ty] = (counts[ty] || 0) + 1;
      if (!note) total += str(cells.Points).trim() === '' ? 1 : Number(cells.Points) || 0;
      if (/^https:\/\//i.test(str(cells[PIC])) && pics.indexOf(cells[PIC]) === -1) pics.push(cells[PIC]);
      out.push({ cells: cells, kind: note ? 'note' : ty, n: ri + 1, row: ri + 2 });
      if (id) byId[id] = cells;
    });
    var asked = 0;   // questions only, as the page numbers them
    out.forEach(function (x) {
      if (x.kind !== 'note') asked++;
      var c = x.cells, now = asked, gone = false, show = head.filter(function (h) { return /^show table from/i.test(h); })[0], conf = head.filter(function (h) { return /^table config/i.test(h); })[0];
      var id = function (v) {   // an ID, or the Nth row of the tab
        v = str(v).trim();
        var s = byId[v] || (/^\d{1,3}$/.test(v) && out[v - 1] ? out[v - 1].cells : null);
        if (!s) { gone = true; return ''; }
        return s.ID || (s.ID = root.SC_IMPORT.newId());
      };
      if (show && c[show]) { var j = root.SC_IMPORT.json(c[show]); c[show] = id(j && j.showTable ? j.showTable : c[show]); if (!c[show]) delete c[show]; }
      var g = conf && c[conf] ? root.SC_IMPORT.json(c[conf]) : null;
      if (g && g.graph && Array.isArray(g.graph.lines)) { g.graph.lines.forEach(function (L) { if (L && typeof L === 'object') L.from = id(L.from) || L.from; }); c[conf] = JSON.stringify(g); }
      if (gone) changed.push({ n: x.n, now: now, row: x.row, text: 'uses the table of a question that isn\'t in this file. Pick another one on its card.' });
    });
    return { title: title, link: '', rows: out, settings: {}, points: 10, total: total, pics: pics, temp: {}, counts: counts, changed: changed, left: [], notes: [] };
  }

  function convert(text, title) {
    var rows = parse(text), h = (rows[0] || []).map(lc), video = null;
    if (rows.length < 2 || h.indexOf('question') === -1) return { bad: 'This isn\'t a Questions.csv. Its first row has to have a column named Question.' };
    title = str(title).trim();
    if (h.some(function (x) { return OWN.test(x); })) return webPics(own(rows, title));
    if (/^pause at/.test(h[0]) || h.some(function (x) { return /^pause at/.test(x); })) { video = fromVideo(rows); rows = video.rows; }
    var c = root.SC_IMPORT.convert({ title: title, link: '', head: rows[0].map(function (x) { return x.trim(); }), rows: rows.slice(1), settings: {}, temp: [], file: true });
    if (c.game) c.game = { settings: null };
    if (video) c.rows.forEach(function (x) { if (x.n && video.miss[x.row - 2]) x.cells['Feedback if missed'] = video.miss[x.row - 2]; });
    // a file has no settings, so only what is about its questions is told
    c.settings = {};
    c.notes = c.notes.filter(function (t) { return /^(Sentence starters|Word banks) came over|^Photo questions/.test(t); }).map(function (t) { return t.replace(/, as they were/, ''); });
    if (video) c.notes.push('The video doesn\'t come with the file. The questions were made to stop it at ' + video.times.filter(String).join(', ') + '. You can add the video in Settings, beside the questions.');
    if (c.counts.stars) c.notes.push('Star games only work in Classwork.');
    return webPics(c);
  }
  // Pictures on a web site are copied into Question pictures; Drive ones stay where they are
  function webPics(c) {
    var drive = c.pics.filter(function (u) { return /^https:\/\/(drive|docs)\.google\.com\//i.test(u); });
    c.pics = c.pics.filter(function (u) { return drive.indexOf(u) === -1; });
    if (c.game) c.game.pics = c.pics.length + drive.length;
    if (drive.length) c.notes.push(plural(drive.length, 'picture') + (drive.length === 1 ? ' is' : ' are') + ' in your Google Drive and ' + (drive.length === 1 ? 'stays' : 'stay') + ' there. Students only see a picture that is shared with anyone with the link.');
    return c;
  }

  /* ================= the box on My tests ================= */
  var NAMES = root.SC_IMPORT ? root.SC_IMPORT.names : {};
  function open(ctx) {
    var doc = root.document, esc = ctx.esc, conv = null, raw = null, busy = false, into = ctx.into, $ = function (id) { return doc.getElementById(id); };
    var say = function (t, bad) { var p = $('csvSay'); if (p) { p.textContent = t; p.className = bad ? 'warn' : 'gf-tip'; } };
    var ul = function (items) { return '<ul class="pear-changes">' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; };
    var show = function (h, fn) { ctx.openLayer(h, 'pear-dlg'); var b = $('csvBox'); if (b) b.addEventListener('click', function (e) { var x = e.target.closest('[data-csv]'); if (x && !busy) fn(x.getAttribute('data-csv')); }); };
    var wrap = function (h) { return '<div id="csvBox">' + h + '</div>'; };
    var lock = function (on) { busy = on; Array.prototype.forEach.call($('csvBox').querySelectorAll('button, input'), function (x) { x.disabled = on; }); };

    var pick = function (err) {
      show(wrap('<h2>Bring in a Questions.csv</h2><p class="lede">' + (into ? 'Its questions go at the end of <b>' + esc(into.title) + '</b>.' : 'Its questions become a new Classwork, closed until you open it.') + ' Files made for a Self-Check, a review game or a Video Check all work.</p>' +
        '<label class="csv-drop" id="csvDrop">Drag the file here<br><span class="b main">Choose the file</span><input type="file" id="csvFile" accept=".csv,text/csv,.tsv,.txt" aria-label="Choose the file"></label>' +
        '<p id="csvSay" class="gf-tip" aria-live="polite"></p><div class="dlg-foot"><button class="b" type="button" data-csv="close">Cancel</button></div>'), act);
      if (err) say(err, true);
      var drop = $('csvDrop');
      $('csvFile').addEventListener('change', function () { take(this.files && this.files[0]); });
      ['dragover', 'dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.toggle('on', n === 'dragover'); if (n === 'drop') take(e.dataTransfer.files && e.dataTransfer.files[0]); }); });
    };
    var take = function (f) {
      if (!f) return;
      if (/\.xlsx?$/i.test(f.name)) { say('That is an Excel file. Save it as a CSV first, then pick that one.', true); return; }
      if (f.size > 4e6) { say('That file is too big to be a Questions.csv.', true); return; }
      f.arrayBuffer().then(function (buf) {
        var t = decode(buf), c, name = f.name.replace(/\.\w+$/, '').replace(/\s*\(\d+\)$/, '').replace(/[_-]+/g, ' ').trim();
        try { c = convert(t, /^questions$/i.test(name) ? '' : name.replace(/\s*questions$/i, '')); } catch (e) { c = { bad: 'This page couldn\'t read that file.' }; }
        if (!c.bad && !c.rows.length) c.bad = 'No questions in that file can come in.' + (c.left.length ? ' ' + c.left[0].text : '');
        if (c.bad) { say(c.bad, true); $('csvFile').value = ''; return; }
        raw = c; conv = c.game && !into ? root.SC_IMPORT.asGame(c) : c; review();
      }, function () { say('That file didn\'t open. Try again.', true); });
    };
    var leftHtml = function () { return ul(conv.left.map(function (x) { return '<b>Row ' + x.row + '</b> "' + esc(x.q) + '": ' + esc(x.text); })); };
    var changedHtml = function () { return ul(conv.changed.map(function (x) { return '<b>' + (x.now ? 'Question ' + x.now : 'Row ' + x.row) + '</b> ' + esc(x.text); })); };
    var saysHtml = function () {
      return (into ? '' : '<p class="lede">It will be ' + (conv.play ? 'a review game (labeled Classwork)' : 'labeled Classwork') + ' and closed. Students can\'t open it until you assign it and open it.</p>') +
        (conv.left.length ? '<p class="lede"><b>Not brought in</b></p>' + leftHtml() : '') + (conv.changed.length ? '<p class="lede"><b>Changed on the way in</b></p>' + changedHtml() : '') +
        (conv.notes.length ? '<p class="lede"><b>Good to know</b></p>' + ul(conv.notes.map(esc)) : '');
    };
    var review = function () {
      var qs = conv.rows.filter(function (r) { return r.kind !== 'note'; }).length;
      var kinds = Object.keys(conv.counts).filter(function (k) { return k !== 'note'; }).map(function (k) { return conv.counts[k] + ' ' + (NAMES[k] || k); }).join(', ');
      show(wrap('<h2>Bring in a Questions.csv</h2><p class="lede big"><b>' + plural(qs, 'question') + '</b>' + (kinds ? ' (' + esc(kinds) + ')' : '') + (conv.counts.note ? ', ' + plural(conv.counts.note, 'reading card') : '') + (conv.left.length ? '. <b>' + plural(conv.left.length, 'row') + ' can\'t come in.</b>' : '.') + '</p>' +
        (into ? '<p class="lede">They go at the end of <b>' + esc(into.title) + '</b>.</p>' : '<div class="form-row"><label for="csvTitle">Name</label><input id="csvTitle" type="text" value="' + esc(conv.title) + '" maxlength="150" placeholder="Like: Kinetic Energy practice" autofocus></div>' +
          '<div class="form-row"><label for="csvUnit">Unit <span class="faint">(optional)</span></label><input id="csvUnit" type="text" list="csvUnits" placeholder="Like: Forces and motion"><datalist id="csvUnits">' + (ctx.units || []).map(function (u) { return '<option value="' + esc(u) + '">'; }).join('') + '</datalist></div>' + (raw.game ? root.SC_IMPORT.gameTick(true) : '')) + '<div id="csvSays">' + saysHtml() + '</div>' +
        '<p id="csvSay" class="gf-tip" aria-live="polite"></p><div class="dlg-foot"><button class="b" type="button" data-csv="back">Pick another file</button><button class="b" type="button" data-csv="close">Cancel</button><button class="b main" type="button" data-csv="go">' + (into ? 'Add the questions' : conv.play ? 'Make the game' : 'Make the Classwork') + '</button></div>'), act);
      var tick = $('siGame');
      if (tick) tick.addEventListener('change', function () { conv = tick.checked ? root.SC_IMPORT.asGame(raw) : raw; $('csvSays').innerHTML = saysHtml(); $('csvBox').querySelector('[data-csv="go"]').textContent = conv.play ? 'Make the game' : 'Make the Classwork'; });
    };
    var act = function (a, x) {
      if (a === 'close') ctx.closeLayer();
      if (a === 'back') pick();
      if (a === 'go') { if (into) add(); else make(); }
      if (a === 'look') ctx.openAssignment(made);
    };
    var made = '';
    var make = function () {
      var t = $('csvTitle').value.trim(), u = $('csvUnit').value.trim();
      if (!t) { say('Type a name for it first.', true); $('csvTitle').focus(); return; }
      lock(true);
      root.SC_IMPORT.make(ctx.askNow, conv, t, u, say, ctx.problem).then(function (r) {
        busy = false;
        if (!r.id) { if ($('csvBox')) { lock(false); say(r.err, true); } else ctx.toast(r.err, null, true); return; }
        made = r.id;
        done('Made ' + esc(t), '<p class="lede big">' + plural(r.added, 'question') + ' came in. It is ' + (r.closed ? 'closed' : 'not assigned') + ', so students can\'t see it yet.</p>', r);
        if (ctx.reload) ctx.reload();
      });
    };
    var done = function (head, h, r) {
      if (r.err) h += '<div class="warn">Not everything came in: ' + esc(r.err) + '</div>';
      if (r.setErr) h += '<div class="warn">Its settings didn\'t save: ' + esc(r.setErr) + ' Look at the Settings tab before you assign it.</div>';
      if (r.shared === false) h += '<p class="lede">Your district didn\'t let the pictures be shared with "anyone with the link", so students may not see them. In Drive, share the Question pictures folder with your students.</p>';
      if (r.old) h += '<p class="lede">' + plural(r.old, 'picture') + ' couldn\'t be copied, so ' + (r.old === 1 ? 'it still shows' : 'they still show') + ' from the old place.</p>';
      show(wrap('<h2>' + head + '</h2>' + h + '<p class="lede">Look over each question once before you assign it.</p><div class="dlg-foot"><button class="b' + (into ? ' main' : '') + '" type="button" data-csv="close">Close</button>' + (into ? '' : '<button class="b main" type="button" data-csv="look">Look at the questions</button>') + '</div>'), act);
    };
    // Into the assignment that is open, after everything waiting to save there
    var add = function () {
      var r = { added: 0, old: 0, err: '' }, got = {}, send = function (action, d) { return ctx.askNow(action, d).then(function (y) { if (!y || !y.ok) throw y; return y; }); };
      lock(true); say('Adding the questions...');
      ctx.line(function () {
        var p = Promise.resolve(), i, chunk = function (list, n, fn) { for (i = 0; i < list.length; i += n) (function (part) { p = p.then(function () { return fn(part); }); })(list.slice(i, i + n)); };
        chunk(conv.pics, 8, function (part) { return send('checkPicturesFromLinks', { id: into.id, urls: part }).then(function (y) { Object.keys(y.got || {}).forEach(function (u) { got[u] = y.got[u]; }); if (y.shared === false) r.shared = false; }, function () { /* the old link stays */ }); });
        chunk(conv.rows, 60, function (part) {
          return send('checkQuestionAddMany', { id: into.id, rows: part.map(function (x) { var c = {}; Object.keys(x.cells).forEach(function (h) { var v = str(x.cells[h]); c[h] = (h === PIC || /^Choice \d+$/.test(h)) && got[v] || v; }); return c; }) })
            .then(function () { r.added += part.filter(function (x) { return x.kind !== 'note'; }).length; });
        });
        return p.then(null, function (x) { r.err = ctx.problem(x); });
      }).then(function () {
        busy = false; r.old = conv.pics.length - Object.keys(got).length;
        done('Added ' + plural(r.added, 'question'), '<p class="lede big">They are at the end of ' + esc(into.title) + '.</p>', r);
        ctx.added();
      });
    };
    pick();
  }
  root.CSV_IMPORT = { parse: parse, decode: decode, convert: convert, open: open };
})(typeof window !== 'undefined' ? window : globalThis);

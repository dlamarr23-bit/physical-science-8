/* Copying an old Self-Check into My tests (Donny, 2026-12-22: the Tests program is the one home, old Self-Checks are copied in and
   the old Sheets are never touched). The server (SelfCheckImport.gs) reads the old Sheet's Questions tab and a few Settings rows; this
   file turns them into rows for this program's Questions tab, in the cells the question editor and the grader read:
     typed answer                         -> Written, the same key words, hints and misconceptions
     choice, truefalse, short, dropdown   -> the same kinds (their tries become the checks students get here)
     boxes on a picture                   -> Label a picture; boxes with no picture -> Several answers in one question
     draw                                 -> Draw, worth 0 as before
     exact, elements, element word        -> the same kinds
     data and trials tables, graphs       -> the same kinds; the question numbers in them become question IDs
     photo uploads, star games, timers    -> the same (question-extras.js)
     clue, example, video -> Hint, Hint 2, Hint 3; each box's hint -> Box hints; [Row] in an Idea hint -> Rubric rows
     the article, two simulations and the video beside the questions -> Settings (make() then reads the article's Google Doc)
     blue section strips -> Section, sentence starters and word banks -> Writing help
     a Video Check stays one: its stops -> Pause at, its hints, video and settings -> the same ones here (watchSheet, asWatch)
   SC_IMPORT.convert(data) is plain work on the data (no page, no Google), so dev/import-check.mjs runs the same file in Node.
     data: what checkSelfCheckRead answers { title, link, head, rows, settings, temp }; file: true for a Questions.csv (csv-import.js)
     -> { title, rows: [{ cells, kind, n, row }], settings, points, pics, temp, counts,
          changed: [{ n, now, row, text }]   what is different, question by question (n = its number in the Self-Check, now = here)
          left:    [{ n, row, q, text }]     questions that can't come over, and why
          notes:   [text]                    what is different about the whole assignment
          article: the Google Doc make() has to read, or '' }
   SC_IMPORT.open(ctx) is the box on My tests. ctx: { askNow (or ask), problem?, toast?, openAssignment(id, tab), reload(), units? } */
(function (root) {
  'use strict';
  var PIC = 'Picture (Drive or https link)', CAP = 'Picture caption', SHORT_OK = 'Allow short answer (x = skip the minimum length)';
  // The same tags self-check-rich.js draws
  var TAG = /<(\/?)(b|strong|i|em|u|s|sup|sub|ul|ol|li|br|color|size|img|mark|a|center|right|table|tr|td|th)(?:\s+([#\w.:\/?=&%~+\-@,;!*()$]{1,400}))?\s*\/?>/gi;
  var FILLER = /^(and|or|the|a|an|of|is|are|it|its|has|have|in|with|contains?|made|atoms?|elements?|plus|also|then|amount|amounts)$/i;

  function str(v) { return v == null ? '' : String(v); }
  function lc(s) { return str(s).trim().toLowerCase(); }
  // Choice k for a Right choice cell: "#10" when a choice says 10, since "10" alone would be that one
  function no(k, cells) { for (var i = 1; k > 9 && i <= 30; i++) if (String(cells['Choice ' + i] == null ? '' : cells['Choice ' + i]).trim() === String(k)) return '#' + k; return String(k); }
  function plural(n, w) { return n + ' ' + (n === 1 ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/.test(w) ? w + 'es' : w + 's'); }
  // Old text was plain words, so something in it that looks like one of our tags must stay words: an invisible space after its <
  // keeps it from being read as a tag. Everything else (x < 5) is plain already.
  function words(t) { return str(t).replace(TAG, function (m) { return '<\u200B' + m.slice(1); }); }
  // Words that go next to ___ blanks of our own: any other ___ would be read as one more blank
  function noBlanks(t) { return str(t).replace(/_{3,}/g, '__'); }
  // A cell Google Sheets would turn into a date, a time or a percent (1/2, 3:05, 50%, May 5) is sent as plain text
  function cellSafe(v) {
    v = str(v);
    if (/^\s*(\d+(\s*,\s*\d+)+|\d+\s*[\/:-]\s*\d+(\s*[\/:-]\s*\d+)?|-?\d+(\.\d+)?\s*%|\d{1,2}(:\d{2}){0,2}\s*[ap]m)\s*$/i.test(v)) return v;   // the server keeps these as text (SC_PANEL_TEXT_CELL)
    return /^\s*(\d{1,4}\s*[\/:\-]\s*\d{1,4}([\/:\-]\s*\d{1,4})?(\s*[ap]m)?|[$]?\s*\d[\d,.]*\s*%|[$]\s*\d[\d,.]*|\d+(\.\d+)?e[+\-]?\d+|\d{1,3}(,\d{3})+(\.\d+)?|0\d+|\d+\.\d*0|true|false|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{1,4}(,?\s*\d{4})?|\d{1,2}[\s\-](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\s*$/i.test(v) ? "'" + v : v;
  }
  function driveId(u) { var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(str(u)); return m ? m[1] : ''; }
  function picOk(u) { u = str(u).trim(); return !!driveId(u) || /^https:\/\/[^\s"'<>\\]+$/i.test(u); }
  function linkOk(u) { return /^https?:\/\/[^\s"'<>\\]+$/i.test(str(u).trim()); }
  // A link as something to click in rich text (only when the tag can hold it), else its address in words
  function linkTag(u, label) { return /^https:\/\/[#\w.:\/?=&%~+\-@,;!*()$]{1,390}$/.test(u) ? '<a ' + u + '>' + words(str(label).replace(/[<>]/g, '')) + '</a>' : words(label) + ': ' + words(u); }
  function isVideo(u) { return /^https:\/\/([\w-]+\.)*(youtube\.com\/(watch|embed|shorts|live)|youtu\.be\/|youtube-nocookie\.com\/embed|vimeo\.com\/\d)/i.test(u) || /^https:\/\/\S+\.(mp4|webm)([?#]\S*)?$/i.test(u); }
  function timerSecs(u) { var m = /^timer\s*:\s*(\d+)$/i.exec(str(u).trim()); return m ? Math.min(86400, Number(m[1])) : 0; }
  function dash(list) { list = list.map(function (x) { return str(x).replace(/\s*\n\s*/g, ' ').trim(); }); while (list.length && !list[list.length - 1]) list.pop(); return list.map(function (x) { return x || '(none)'; }).join('\n'); }
  // An ID for a question others draw from (a copy can go into an assignment that has its own IDs)
  function newId() { var t = 'c'; while (t.length < 9) t += 'abcdefghjkmnpqrstuvwxyz23456789'.charAt(Math.floor(Math.random() * 31)); return t; }
  function json(t) { try { var o = JSON.parse(str(t).replace(/[\u201c\u201d]/g, '"')); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }

  // Key words with nothing in them to look for (a lone comma or +) were skipped by the old grader, so the next idea took their place
  function hasKeys(t) { return str(t).split('+').some(function (g) { return /@\s*(\d+\s*sentences?|clear)|#\s*num/i.test(g) || /[^\s,;]/.test(g.replace(/^\s*NOT\s+/, '').replace(/[\^#]/g, '')); }); }
  // A data or trials table the old page could draw: 2 columns or more with a box to fill in, or things and distances to try
  function tableOk(t) {
    if (t && t.lab && typeof t.lab === 'object') return Array.isArray(t.lab.surfaces) && t.lab.surfaces.some(function (x) { return str(x).trim(); }) && Array.isArray(t.lab.distances) && t.lab.distances.some(function (x) { return Number(x) > 0; });
    return !!t && Array.isArray(t.cols) && t.cols.length > 1 && Array.isArray(t.rows) && t.rows.some(function (row) { return !Array.isArray(row) || t.cols.some(function (c, j) { return row[j] == null || row[j] === ''; }); });
  }

  /* ---------------- reading the old Questions tab (as the old parseQuestions_ does) ---------------- */

  function kindOf(ty, hasBoxes, file) {
    ty = lc(ty);
    if (file && ty === 'note') return 'note';
    if (file && /^(select all|multiple select)$/.test(ty)) return 'choice';
    if (/^(choice|choices|multiple choice|multiple-choice|mc|mcq)$/.test(ty)) return 'choice';
    if (/^(truefalse|true\/false|true-false|true false|true or false|tf|t\/f)$/.test(ty)) return 'truefalse';
    if (/^(short|short answer)$/.test(ty)) return 'short';
    if (/^(dropdown|dropdowns|drop down|drop downs|drop-down|drop-downs)$/.test(ty)) return 'dropdown';
    if (/^(stars?|star game)$/.test(ty)) return 'stars';
    if (/^(draw|drawing|sketch)/.test(ty)) return 'draw';
    if (/^(upload|picture|photo|image)/.test(ty)) return 'upload';
    if (/^(table|data)/.test(ty)) return 'table';
    var t = ty.replace(/[\s_-]+/g, ' ');
    if (/^exact( match| answer| spelling)?$/.test(t)) return 'exact';
    if (/^(elements?|element names?|elements list|list (of )?elements)$/.test(t)) return 'elements';
    if (/^(element ?words?|element spelling|elements? spelling|spell with elements)$/.test(t)) return 'elementword';
    return hasBoxes ? 'boxes' : 'typed';
  }
  function readBoxes(text) {
    var out = [];
    str(text).split(/[;\n]/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var label = '', nums = line, at = line.lastIndexOf(':');
      if (at !== -1) { label = line.slice(0, at).trim(); nums = line.slice(at + 1); }
      var n = nums.split(',').map(function (x) { return parseFloat(x); });
      if (n.length < 3 || n.slice(0, 3).some(isNaN)) return;
      out.push({ label: label, nums: [n[0], n[1], n[2], n.length < 4 || isNaN(n[3]) ? 10 : n[3]] });
    });
    return out;
  }
  // The right choices, 0 based among the filled choices (place: column number -> place)
  function readRight(text, list, place, kind, game) {
    var s = str(text).trim(), out = [];
    if (!s) return out;
    if (game) {   // a review game took any numbers or letters in it, like "1 3"; one named by its words was left out there, and comes over
      s.toUpperCase().split(/[\s,;&+]+|\bAND\b/).forEach(function (p) {
        var k = /^\d+$/.test(p) ? Number(p) : /^[A-F]$/.test(p) ? p.charCodeAt(0) - 64 : 0;
        if (k in place && out.indexOf(place[k]) === -1) out.push(place[k]);
      });
      if (out.length) return out;
    }
    if (kind === 'truefalse') return /^(true|t|1)$/i.test(s) ? [0] : /^(false|f|2)$/i.test(s) ? [1] : [];
    if (/^([1-9]|[a-f])(\s*([,;&+]|\band\b)\s*([1-9]|[a-f]))*$/i.test(s)) {
      s.toUpperCase().split(/[\s,;&+]+|\bAND\b/).forEach(function (p) {
        var k = /^\d$/.test(p) ? Number(p) : /^[A-F]$/.test(p) ? p.charCodeAt(0) - 64 : 0;
        if (k in place && out.indexOf(place[k]) === -1) out.push(place[k]);
      });
      if (out.length) return out;
    }
    var low = lc(s).replace(/\s+/g, ' ');
    list.forEach(function (c, j) { if (lc(c.t).replace(/\s+/g, ' ') === low) out.push(j); });
    return out;
  }
  // One right choice per ___ of a dropdown, or null when the old page didn't show the question either
  function readDrops(text, list, place, blanks) {
    var s = str(text).trim(), bad = false;
    var right = s.split(s.indexOf('|') !== -1 ? /\s*\|\s*/ : /\s*[,;]\s*/).filter(function (p) { return p !== ''; }).map(function (p) {
      if (/^\d$/.test(p) && Number(p) in place) return place[Number(p)];
      var low = lc(p).replace(/\s+/g, ' '), hit = -1;
      list.forEach(function (c, j) { if (hit === -1 && lc(c.t).replace(/\s+/g, ' ') === low) hit = j; });
      if (hit === -1) bad = true;
      return hit;
    });
    return !bad && right.length && right.length === blanks ? right : null;
  }
  // A dropdown whose right answer is choice 1 while another choice is the word "1" reads two ways: each number word goes to its own place
  function untangle(list, right) {
    var clash = right.some(function (r) { return list.some(function (c, j) { return j !== r && c.t === String(r + 1); }); });
    if (!clash) return null;
    var out = [], used = {};
    list.forEach(function (c, j) { if (/^\d{1,2}$/.test(c.t) && Number(c.t) >= 1 && Number(c.t) <= list.length && out[Number(c.t) - 1] == null) { out[Number(c.t) - 1] = j; used[j] = 1; } });
    var rest = list.map(function (c, j) { return j; }).filter(function (j) { return !used[j]; });
    for (var k = 0; k < list.length; k++) if (out[k] == null) out[k] = rest.shift();
    return out;
  }
  function convert(data) {
    if (data.watch) return watchSheet(data);
    data = data || {};
    var file = !!data.file, there = file ? 'in the file' : 'in the Sheet';
    var heads = (data.head || []).map(lc), rowsIn = data.rows || [], set = data.settings || {};
    var at = function (re) { for (var i = 0; i < heads.length; i++) if (re.test(heads[i])) return i; return -1; };
    var C = { section: at(/^section title/), secLabel: at(/^section button text/), secUrl: at(/^section button link/), secImg: at(/^section picture(?! caption)/), secCap: at(/^section picture caption/),
      q: at(/^question$/), img: at(/^picture(?!\s*caption)/), cap: at(/^picture caption/), btnLabel: at(/^question button text/), btnUrl: at(/^question button link/), boxes: at(/^boxes on picture/),
      type: at(/^answer type/), table: at(/^table config/), sentences: at(/^minimum sentences/), short: at(/^allow short answer/), points: at(/^points\b/), right: at(/^right (choice|answer)/),
      explain: at(/^explanation/), tries: at(/^tries\b/), clue: at(/^hint:?\s*clue/), example: at(/^hint:?\s*example/), video: at(/^hint:?\s*(video|link)/), starters: at(/^sentence starters/), bank: at(/^word bank/) };
    if (C.section === -1) C.section = at(/^section$/);
    if (C.type === -1) C.type = at(/^type\b/);
    var choiceCols = [], ideaCols = [], misCols = [], k;
    for (k = 1; k <= 12; k++) {
      var cc = at(new RegExp('^(choice|option) ' + k + '\\b(?!\\s*feedback)'));
      if (cc !== -1) choiceCols.push({ n: choiceCols.length + 1, at: cc, fb: at(new RegExp('^(choice|option) ' + k + '\\s+feedback')) });
    }
    for (k = 1; k <= 20; k++) {
      var ih = at(new RegExp('^idea ' + k + ' hint$')), ik = at(new RegExp('^idea ' + k + ' key words$')), mh = at(new RegExp('^misconception ' + k + ' hint$')), mk = at(new RegExp('^misconception ' + k + ' key words$'));
      if (ih !== -1 || ik !== -1) ideaCols.push({ n: k, hint: ih, keys: ik });
      if (mh !== -1 || mk !== -1) misCols.push({ n: k, hint: mh, keys: mk });
    }
    // A review game's Questions tab has choices and no Answer type column: every question is multiple choice, several right = select all
    var game = C.type === -1 && choiceCols.length > 0 && C.right !== -1;

    var out = [], changed = [], left = [], pics = [], counts = {}, n = 0, here = 0, section = '', total = 0;
    var saw = { tries: false, bank: 0, starters: 0, draw: 0, photo: 0, stars: 0, words: 0 }, refs = [];
    var temp = {}; (data.temp || []).forEach(function (u) { temp[u] = 1; });
    var pic = function (u) { u = str(u).trim(); if (pics.indexOf(u) === -1) pics.push(u); return u; };
    var push = function (cells, kind, num, rowNo, link) {
      Object.keys(cells).forEach(function (h) { if (cells[h] === '') delete cells[h]; });
      if (section) cells.Section = section;
      if (kind !== 'note') { here++; total += Number(cells.Points) || 0; }
      out.push(link ? { cells: cells, kind: kind, n: num, row: rowNo, link: link } : { cells: cells, kind: kind, n: num, row: rowNo });
      counts[kind] = (counts[kind] || 0) + 1;
    };

    rowsIn.forEach(function (r, ri) {
      var rowNo = ri + 2, cell = function (i) { return i === -1 ? '' : str(r[i]).trim(); };
      var newSection = cell(C.section);
      if (newSection) section = noTags(newSection).slice(0, 200);
      // A section's picture, link and timer sat under its blue strip: a Title and text card before its first question
      if (newSection) {
        var sl = cell(C.secUrl), si = cell(C.secImg), card = [], simple = {}, st0 = timerSecs(sl);
        if (st0) { simple['Question button link'] = 'timer:' + st0; simple['Question button text'] = cell(C.secLabel).slice(0, 60); }
        else if (linkOk(sl)) card.push(linkTag(sl, cell(C.secLabel) || 'Open the simulation'));
        if (si && picOk(si)) { simple[PIC] = pic(si); simple[CAP] = cell(C.secCap); }
        if (card.length || simple[PIC] || st0) {
          simple.Question = '<b>' + words(newSection) + '</b>' + (card.length ? '\n' + card.join('\n') : '');
          simple['Answer type'] = 'note';
          push(simple, 'note', 0, rowNo);
        }
      }
      var q = cell(C.q);
      if (!q) return;
      var boxes = readBoxes(cell(C.boxes)), kind = game ? 'choice' : kindOf(cell(C.type), boxes.length > 0, file), all = file && /^(select all|multiple select)$/.test(lc(cell(C.type)));
      var leave = function (text, hidden) { left.push({ n: hidden ? 0 : n, row: rowNo, q: q.replace(/\s+/g, ' ').slice(0, 140), text: text }); };

      // what the old page hid from students: no number there, and nothing to copy
      var list = [], place = {}, right = [];
      if (kind === 'choice' || kind === 'dropdown') {
        choiceCols.forEach(function (c) {
          var v = cell(c.at); if (!v) return;
          place[c.n] = list.length;
          list.push({ t: v.slice(0, kind === 'dropdown' ? 200 : 500), fb: cell(c.fb), pic: kind === 'choice' && !/\s/.test(v) && /^https:\/\//.test(v) && picOk(v) });
        });
      }
      if (kind === 'truefalse') {
        list = [{ t: 'TRUE', fb: '' }, { t: 'FALSE', fb: '' }];
        choiceCols.forEach(function (c) { if (c.n <= 2) list[c.n - 1].fb = cell(c.fb); });
      }
      if (/^(choice|truefalse|dropdown)$/.test(kind)) {
        var blanks = (q.match(/_{3,}/g) || []).length;
        right = kind === 'dropdown' ? (blanks ? readDrops(cell(C.right), list, place, blanks) || [] : []) : readRight(cell(C.right), list, place, kind, game);
        if (list.length < 2 || !right.length) { leave((file ? 'its' : 'students never saw this one: its') + ' choices or its right answer are not finished ' + there + '.', true); return; }
      }
      n++;
      var say = function (text) { changed.push({ n: n, now: here + 1, row: rowNo, text: text }); };

      // a table or graph whose settings can't be read was a typed answer in Self-Check too
      var cfg = json(cell(C.table));
      if (kind === 'table') {
        if (cfg && cfg.graph && typeof cfg.graph === 'object' && Array.isArray(cfg.graph.lines) && cfg.graph.lines.length) kind = 'graph';
        else if (cfg && cfg.lab && tableOk(cfg)) { kind = 'trials'; delete cfg.noGraph; }   // (the old trials table always had its graph)
        else if (!tableOk(cfg)) {
          kind = boxes.length ? 'boxes' : 'typed';
          say('is called a table, but its table settings can\'t be read, so it came over with ' + (boxes.length ? 'its boxes' : 'a Written answer') + ', as students saw it. Change its kind on its card and make the table there.');
        }
      }

      // ---- the parts every question has ----
      var cells = { Question: words(q) }, p = cell(C.points), pts = 1;
      if (p !== '') { pts = parseFloat(p); if (isNaN(pts) || pts < 0) pts = 1; }
      if (pts > 100) { say('was worth ' + pts + ' points; a question here can be worth 100 at most.'); pts = 100; }
      cells.Points = String(pts);
      var img = cell(C.img);
      if (img && kind !== 'elementword') {
        if (picOk(img)) { cells[PIC] = pic(img); cells[CAP] = cell(C.cap).slice(0, 300); }
        else say('has a picture cell that isn\'t a link this program can use, so it came over with no picture.');
      }
      var btn = cell(C.btnUrl), extra = '';
      if (kind === 'stars') { if (linkOk(btn)) cells['Question button link'] = btn; }
      else if (timerSecs(btn)) { cells['Question button link'] = 'timer:' + timerSecs(btn); cells['Question button text'] = cell(C.btnLabel).slice(0, 60); }
      else if (btn && isVideo(btn)) { cells['Side video'] = btn; say('had a video button; now the video plays beside the answers.'); }
      else if (linkOk(btn)) extra = linkTag(btn, cell(C.btnLabel) || 'Open link');

      // {"showTable": 3} = the student's own table from question 3 (a dropdown's Table config is a table of its own)
      if (cfg && cfg.showTable && !/^(dropdown|table|trials|graph)$/.test(kind)) refs.push({ cells: cells, n: Math.round(Number(cfg.showTable)), say: say });

      var tried = /^(choice|truefalse|short|dropdown)$/.test(kind) && !game;
      var hint = [cell(C.clue) && words(cell(C.clue)), cell(C.example) && 'Example: ' + words(cell(C.example)), linkOk(cell(C.video)) && cell(C.video)].filter(Boolean);
      hint.forEach(function (t, j) { cells[j ? 'Hint ' + (j + 1) : 'Hint'] = t.slice(0, 1000); });
      if (hint.length && !tried && !file) say('has ' + plural(hint.length, 'hint') + ' that Self-Check never showed on this kind of question. Students can open ' + (hint.length === 1 ? 'it' : 'them') + ' here.');
      if (tried) saw.tries = true;
      var explain = tried || game ? cell(C.explain).slice(0, 1000) : '';
      if (explain) cells.Explanation = words(explain);

      // the ideas with key words, numbered 1, 2, 3 ... again (box 1 = the first of them, as in the old grader)
      var ideas = [], mis = [];
      // "[Claim] Say what happened" = this idea belongs to the rubric row Claim
      ideaCols.forEach(function (x) {
        var key = cell(x.keys), h = cell(x.hint), tag = /^\[([^\]]{1,40})\]\s*/.exec(h);
        if (tag && kind !== 'dropdown') h = h.slice(tag[0].length);
        if (hasKeys(key)) ideas.push({ keys: key, hint: h, row: tag ? tag[1].trim() : '' });
      });
      misCols.forEach(function (x) { var key = cell(x.keys); if (hasKeys(key)) mis.push({ keys: key, hint: cell(x.hint) }); });
      var putIdeas = function (l) {
        l.forEach(function (x, j) { cells['Idea ' + (j + 1) + ' key words'] = x.keys; cells['Idea ' + (j + 1) + ' hint'] = x.hint || 'Reread the question and add the missing idea.'; });
      };
      var putMis = function () { mis.forEach(function (x, j) { cells['Misconception ' + (j + 1) + ' key words'] = x.keys; cells['Misconception ' + (j + 1) + ' hint'] = x.hint || 'Part of your answer isn\'t right. Reread it and rethink that part.'; }); };
      var auto = true, name = kind;
      // One line for each box. Only a wrong box shows its line, so an empty one says nothing.
      var putBoxHints = function (list) {
        list = list.map(function (t) { return str(t).replace(/\s*\n\s*/g, ' ').trim(); });
        if (list.some(function (t) { return t.length > 300; })) say('has a hint for a box that is longer than 300 letters, so its end is cut off. Shorten it on its card.');
        if (list.some(String)) cells['Box hints'] = dash(list);
      };
      if (ideas.some(function (x) { return x.row; })) {
        if (kind === 'typed') cells['Rubric rows'] = dash(ideas.map(function (x) { return x.row; }));
        else if (/^(short|boxes)$/.test(kind)) say('named rubric rows. Only Written answers have those here, so it is scored the same but without the names.');
      }

      if (kind === 'note') {
        cells['Answer type'] = 'note'; auto = false; delete cells.Points;
      } else if (kind === 'typed') {
        putIdeas(ideas); putMis();
        var ms = parseInt(cell(C.sentences), 10);
        if (ms > 0) cells['Minimum sentences'] = String(Math.min(ms, 20));
        if (/^(x|yes|y|true|1)$/i.test(cell(C.short))) cells[SHORT_OK] = 'x';
      } else if (kind === 'short') {
        cells['Answer type'] = 'short';
        putIdeas(ideas); putMis();
        if (!ideas.length) { cells['Answer type'] = ''; cells[SHORT_OK] = 'x'; name = 'typed'; say('has no right answer ' + there + ', so any answer counts, as before. It is a Written answer now.'); }
      } else if (kind === 'choice' || kind === 'truefalse') {
        if (kind === 'choice' && !game && !all && right.length > 1) { say('named more than one right choice; only the first one counted, so only that one came over.'); right = right.slice(0, 1); }
        var many = right.length > 1 || all;
        if (kind === 'choice') {
          list.forEach(function (c, j) { cells['Choice ' + (j + 1)] = c.pic ? pic(c.t) : c.t; });
          cells['Answer type'] = many ? 'multiple select' : 'multiple choice';
          cells['Right choice'] = right.slice().sort(function (a, b) { return a - b; }).map(function (x) { return no(x + 1, cells); }).join(', ');
          if (many) name = 'select';
        } else {
          cells['Answer type'] = 'true/false';
          cells['Right choice'] = right[0] === 0 ? 'TRUE' : 'FALSE';
        }
        // feedback on a right choice was never shown
        list.forEach(function (c, j) { if (c.fb && right.indexOf(j) === -1) cells['Choice ' + (j + 1) + ' feedback'] = c.fb.slice(0, 1000); });
      } else if (kind === 'dropdown') {
        var order = untangle(list, right);
        if (order) { right = right.map(function (x) { return order.indexOf(x); }); list = order.map(function (j) { return list[j]; }); say('has numbers for choices; their order in the menus changed so each number reads one way.'); }
        var same = right.every(function (x) { return x === right[0]; });
        list.forEach(function (c, j) { cells['Choice ' + (j + 1)] = c.t; if (c.fb && !(same && j === right[0])) cells['Choice ' + (j + 1) + ' feedback'] = c.fb.slice(0, 1000); });
        cells['Answer type'] = 'dropdown';
        cells['Right choice'] = right.map(function (x) { return no(x + 1, cells); }).join(', ');
        var boxHints = [];
        for (var b = 0; b < right.length; b++) {
          var hc = ideaCols.filter(function (x) { return x.n === b + 1; })[0], hw = hc ? cell(hc.hint) : '';
          boxHints.push(hw);
        }
        putBoxHints(boxHints);
        if (cfg && Array.isArray(cfg.cols) && Array.isArray(cfg.rows)) {
          var td = function (tag, v) { return '<' + tag + '>' + words(noBlanks(v)) + '</' + tag + '>'; };
          cells['Side panel'] = '<table><tr>' + cfg.cols.map(function (v) { return td('th', v); }).join('') + '</tr>' +
            cfg.rows.slice(0, 40).map(function (row) { row = Array.isArray(row) ? row : [row]; return '\n<tr>' + cfg.cols.map(function (v, j) { return td('td', row[j]); }).join('') + '</tr>'; }).join('') + '</table>';
          say('had a small table above it; the table is beside the answers now.');
        }
      } else if (kind === 'boxes') {
        // (the old grader: a box past the last idea took anything)
        var keyed = boxes.length <= ideas.length;
        if (!cells[PIC] && keyed) {
          name = 'mixed';
          cells['Answer type'] = 'mixed';
          cells.Question = noBlanks(cells.Question) + '\n' + boxes.map(function (x, j) { return (x.label ? words(noBlanks(x.label)) : 'Box ' + (j + 1)) + ': ___'; }).join('\n');
          cells.Blanks = JSON.stringify(boxes.map(function (x, j) { return { k: 'text', keys: ideas[j].keys }; }));
          putBoxHints(boxes.map(function (x, j) { return ideas[j].hint; }));
          say('was a list of boxes to type in; it is one question with ' + plural(boxes.length, 'blank') + ' now.');
        } else {
          name = 'label';
          cells['Answer type'] = 'label';
          cells['Boxes on picture'] = boxes.slice(0, 60).map(function (x, j) { return (x.label || 'Box ' + (j + 1)) + ': ' + x.nums.join(', '); }).join('\n');
          putIdeas(ideas.slice(0, boxes.length));
          // the old boxes showed their names; here a box shows its number
          var names = boxes.map(function (x, j) { return x.label && !/^box \d+$/i.test(x.label) ? (j + 1) + '. ' + x.label : ''; }).filter(String);
          if (names.length && !cells[PIC]) cells.Question += '\n' + words(names.join('\n'));
          if (!keyed) say('has ' + plural(boxes.length - ideas.length, 'box') + ' with no answer to check, so any words were right there. Add the answers on its card.');
          if (boxes.length > 60) say('has more than 60 boxes; the first 60 came over.');
        }
      } else if (kind === 'draw') {
        cells['Answer type'] = 'draw'; auto = false; cells.Points = '0'; saw.draw++;
        say('is a drawing. Self-Check never graded drawings, so it is worth 0 points. Give it points on its card if you want to score the drawings yourself.');
      } else if (kind === 'upload') {
        cells['Answer type'] = 'photo'; auto = false; saw.photo++;
        if (!file) say('asks for a photo. Self-Check never graded photos. Here you score it, and it is worth ' + plural(pts, 'point') + ' (type 0 on its card if it shouldn\'t count).');
      } else if (kind === 'stars') {
        cells['Answer type'] = 'stars'; auto = false; saw.stars++;
      } else if (kind === 'table' || kind === 'trials') {
        cells['Answer type'] = kind === 'table' ? 'data table' : 'trials table';
        cells['Table config'] = JSON.stringify(cfg);
        putIdeas(ideas.slice(0, 3));
      } else if (kind === 'graph') {
        cells['Answer type'] = 'graph';
        var look = cfg.graph.labels === false;
        if (look) { name = 'note'; auto = false; delete cells.Points; } else putIdeas(ideas.slice(0, 4));
        refs.push({ cells: cells, graph: cfg, say: look ? function (t) { changed.push({ n: n, now: 0, row: rowNo, text: t }); } : say });
      } else {   // exact, elements, element word: the hint for a wrong answer is Idea 1's
        cells['Answer type'] = kind === 'elementword' ? 'element word' : kind;
        var ans = [], help = ideaCols.length ? cell(ideaCols[0].hint) : '';
        ideaCols.forEach(function (x) { cell(x.keys).split(kind === 'exact' ? /\r?\n|;/ : /\r?\n/).forEach(function (a) { a = a.trim(); if (a && ans.indexOf(a) === -1) ans.push(a); }); });
        if (kind === 'elements') { var els = []; ans.join(' ').split(/[^A-Za-z]+/).forEach(function (w) { if (w && !FILLER.test(w) && els.indexOf(w.toLowerCase()) === -1) els.push(w.toLowerCase()); }); ans = [els.join(', ')].filter(String); }
        if (kind === 'elementword') ans = parseInt(ans[0], 10) >= 1 ? [String(parseInt(ans[0], 10))] : [];
        else if (!ans.length) say('has no right answer ' + there + ' yet, so every answer is wrong. Add it on its card.');
        if (ans.length) cells['Idea 1 key words'] = ans.join('\n');
        if (help) cells['Feedback if missed'] = words(help).slice(0, 1000);
      }
      if (extra) cells.Question += '\n' + extra;
      if (cells.Question.length > 3000) say('has a very long question; students see the first 3,000 letters. Move the reading part to its own card.');
      // sentence starters and the word bank: the same two columns here (Writing help)
      if ((kind === 'typed' || kind === 'short') && /^(short)?$/.test(cells['Answer type'] || '')) {
        var st = cell(C.starters).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(String);
        if (st.length) { cells['Sentence starters (one per line)'] = st.join('\n'); saw.starters++; }
        if (cell(C.bank)) { cells['Word bank (commas between)'] = cell(C.bank); saw.bank++; }
      }
      if (auto) cells['Students can check'] = 'x';
      push(cells, name, n, rowNo, extra && '\n' + extra);
    });

    // Questions that draw from another one: its number in the Self-Check becomes its ID here
    var byN = {}; out.forEach(function (x, j) { if (x.n) byN[x.n] = { cells: x.cells, at: j }; });
    var place = function (cells) { for (var j = 0; j < out.length; j++) if (out[j].cells === cells) return j; return -1; };
    refs.forEach(function (r) {
      var from = function (v) { var s = byN[Math.round(Number(v))]; return s && s.cells !== r.cells ? s : null; }, s;
      var id = function (s) { if (!s.cells.ID) s.cells.ID = newId(); return s.cells.ID; };
      if (r.graph) {
        r.graph.graph.lines.forEach(function (L) {
          if (!L || typeof L !== 'object') return;
          s = from(L.from);
          if (!s) { r.say('is a graph of question ' + str(L.from) + ', which isn\'t here. Pick another question on its card.'); return; }
          if (s.at > place(r.cells)) r.say('is a graph of numbers students type in a later question. Move that question above it.');
          if (L.xcol != null ? s.cells['Answer type'] !== 'data table' : !/^(data table|label|mixed)$/.test(s.cells['Answer type'])) r.say('is a graph of question ' + str(L.from) + ', which has no numbers to graph. Pick another question on its card.');
          L.from = id(s);
        });
        r.cells['Table config'] = JSON.stringify(r.graph);
        return;
      }
      s = from(r.n);
      if (!s || !/^(data|trials) table$/.test(s.cells['Answer type'])) { r.say('showed each student\'s table from question ' + r.n + ', but that one ' + (s ? 'is not a table' : 'isn\'t here') + ', so no table shows.'); return; }
      if (s.at > place(r.cells)) r.say('shows the table of a later question. Move that question above it.');
      r.cells['Show table from'] = id(s);
    });

    /* ---- the whole assignment ---- */
    var notes = [], settings = {}, num = function (key, d) { var v = str(set[key]).trim(), x = parseFloat(v); return isNaN(x) ? d : /%$/.test(v) || (x > 1 && /credit|penalty/.test(key)) ? x / 100 : x; };
    var yes = function (key) { return /^(true|yes|y|1|x|on)$/i.test(str(set[key]).trim()); };
    var pc = function (x) { return Math.round(x * 100) + '%'; };
    settings.tsWhen = 'Immediately';   // a Self-Check always showed the grade
    settings.tsLeave = 'Allowed';      // and never watched for other tabs
    // Only what the old Sheet has a row for: everything else keeps what a new Classwork starts with
    var has = function (key) { return str(set[key]).trim() !== ''; };
    [['shuffle question order', 'shuffleQuestions'], ['shuffle answer choices', 'trShuffle'], ['lock answers after i\'m finished', 'lockAfterTurnIn'], ['give 0 to students who never started', 'zeroForMissing'],
      ['email students about late penalties', 'tsLateMail'], ['block pasting into answers', 'blockPaste'], ['block copying from the page', 'blockCopy'], ['hide questions from google lens', 'hideFromLens'],
      ['show points on each question', 'showPoints'], ['show running grade to students', 'tsProgress'], ['small wins', 'tsWins'], ['say it button', 'tsSay'], ['students can dispute yellow or red answers', 'disputes'],
      ['email me when a student disputes an answer', 'disputeEmail'], ['email the student when i give a disputed answer full credit', 'disputeAccepted'],
      ['levels with stars', 'tsLevels']].forEach(function (x) { if (has(x[0])) settings[x[1]] = yes(x[0]); });
    if (has('late penalty')) settings.latePenalty = num('late penalty', 0.2);
    if (has('close assignments when the quarter ends')) settings.autoClose = yes('close assignments when the quarter ends') ? 'End of the quarter' : 'Never';
    if (has('sign that email as')) settings.disputeSign = /^none$/i.test(str(set['sign that email as']).trim()) ? '' : str(set['sign that email as']).trim();
    var cls = str(set['classroom instructions']).trim();
    if (cls && !/turns? green|mostly green|start over|game/i.test(cls)) settings.classroomText = cls;
    var min = num('minimum characters for green', 25);
    if (has('minimum characters for green') && min >= 0) settings.minLength = Math.round(min);
    var intro = str(set.instructions).trim(), oldIntro = /press check|check answer|green|yellow|colors? itself|i'm finished|tries|on the left|light bulb|one try|full credit|your game/i.test(intro);
    if (intro && !oldIntro) settings.intro = words(intro);

    var fullAt = num('full credit at', game ? 0.7 : 0.85), oldGame = game ? gameParts() : null;
    // What a review game keeps when it stays one (asGame): the old game's own rows, by the same names. A closing day is never put in by itself.
    function gameParts() {
      var g = { gmPerTry: Math.max(0, Math.floor(num('questions per try', 0))), gmStartOver: has('students can start over') ? yes('students can start over') : true, gmFullAt: pc(fullAt > 0 && fullAt <= 1 ? fullAt : 0.7),
        shuffleQuestions: has('shuffle question order') ? yes('shuffle question order') : true, trShuffle: has('shuffle answer choices') ? yes('shuffle answer choices') : true, autoClose: 'Never' };
      ['lockAfterTurnIn', 'zeroForMissing', 'tsLateMail', 'blockCopy', 'hideFromLens', 'latePenalty'].forEach(function (k) { if (settings[k] !== undefined) g[k] = settings[k]; });
      if (has('show running grade to students')) g.showGrade = yes('show running grade to students');
      if (cls && !/turns? green|mostly green|^open the link below and play the review game\./i.test(cls)) g.classroomText = cls;   // (the old ready-made ones: a new game has its own)
      var how = /press check|check answer|turns? green|yellow|colors? itself|light bulb/i.test(intro);   // a Self-Check's directions, not a game's
      if (intro && !how) g.intro = words(intro);
      return { settings: g, closes: yes('close assignments when the quarter ends'), directions: intro ? how ? 'new' : 'old' : '' };
    }
    notes.push('Grading: in Self-Check, green earned full credit, yellow ' + pc(num('credit for yellow', 0.6)) + ' and red ' + pc(num('credit for red', 0.1)) + (fullAt < 1 ? ', and ' + pc(fullAt) + ' right was already full points' : '') +
      '. Here each question earns the share that is right, and only 100% is full points. A student who turns it in under 95% can fix the ones they missed for full credit. For a grade more like the old one, pick Self-Check way under How grades are worked out in Settings (yellow earns 60%, and 85% is full points).');
    notes.push('Checking: students get the number of checks in Settings (2 unless you change it) on each question, and they are never shown the right answer.' +
      (game ? ' In the game, each question had one try.' : saw.tries ? ' In Self-Check, some questions had tries that earned less each time.' : ' In Self-Check, they could check as often as they wanted.'));
    if (intro && oldIntro) notes.push('Directions: yours told students how the old page works, so this one has the usual directions. You can change them in Settings.');
    if (saw.starters || saw.bank) { if (has('starters only after a wrong answer')) settings.tsHelp = yes('starters only after a wrong answer') ? 'After a wrong answer' : 'Any time'; }
    if (saw.starters) notes.push('Sentence starters came over on ' + plural(saw.starters, 'question') + '. Students open them with Help me write ' + (settings.tsHelp === 'Any time' ? 'any time, as before' : 'after a wrong answer') + ' (you can change when in Settings).');
    if (saw.bank) {
      if (has('word bank (checked = on)')) settings.wordBank = yes('word bank (checked = on)');
      var clicks = num('word bank clicks per question', 4);
      if (settings.wordBank && clicks !== 4 && clicks >= 0) settings.wordClicks = Math.round(clicks);
      notes.push('Word banks came over on ' + plural(saw.bank, 'question') + (settings.wordBank ? ' and are on.' : '. They are off, as they were. You can turn them on in Settings.'));
    }
    if (settings.tsLevels) { if (has('unlock levels in order')) settings.tsLevelsLock = yes('unlock levels in order'); notes.push('Levels with stars are on, as they were: each section is a level.'); }
    var mp = str(set['mystery picture']).trim();
    if (/^none$/i.test(mp) || /^https:\/\/[^\s"'<>\\]+$/i.test(mp)) settings.tsWinsPic = mp;

    // beside the questions: the article, two simulations and a video. A one-column Self-Check can keep links it never showed.
    var two = 'two columns (article beside the questions)', hidden = has(two) && !yes(two), side = [], unseen = [], article = '';
    var tab = function (name) { return name.replace(/\s+/g, ' ').slice(0, 24); };
    var doc = str(set['article google doc link']).trim(), docName = tab(str(set['article button name']).trim());
    if (doc && !/^https:\/\/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/(?!e\/)[\w-]{20,}/.test(doc)) notes.push('The article did not come over, because its link isn\'t the link of a Google Doc: ' + doc + ' Open the Doc, copy the address at the top, and paste it in Settings, Article beside the questions.');
    else if (doc && hidden) unseen.push((docName || 'the article') + ', ' + doc);
    else if (doc) { settings.tsArticle = article = doc; if (docName) settings.tsArticleName = docName; side.push('the article' + (docName ? ' (' + docName + ')' : '')); }
    var simKeys = [['tsSim', 'tsSimName'], ['tsSim2', 'tsSim2Name']];
    [['simulation link', 'simulation button name'], ['simulation 2 link', 'simulation 2 button name']].forEach(function (k) {
      var url = str(set[k[0]]).trim(), name = tab(str(set[k[1]]).trim()), video = isVideo(url);
      if (!url) return;
      if (!/^https:\/\/[^\s"'<>\\]+$/i.test(url)) { notes.push('A simulation did not come over, because its link doesn\'t start with https://: ' + url); return; }
      if (hidden) { unseen.push((name || (video ? 'a video' : 'a simulation')) + ', ' + url); return; }
      if (video && settings.tsVideo) { notes.push('The second video did not come over (there is room for one): ' + url); return; }
      var to = video ? ['tsVideo', 'tsVideoName'] : simKeys.shift();
      settings[to[0]] = url; if (name) settings[to[1]] = name;
      side.push((video ? 'the video' : 'the simulation') + (name ? ' (' + name + ')' : ''));
    });
    if (side.length) notes.push('Beside the questions, on the left: ' + side.join(', ') + '. Open the preview once to see that ' + (side.length === 1 ? 'it shows.' : 'they show.'));
    if (unseen.length) notes.push('This Self-Check was set to one column, so students never saw these and they are not on the copy: ' + unseen.join('; ') + '. To show one, paste its link in Settings.');
    if (!game && !doc && set.instructions != null && !(two in set)) notes.push('If its page had an article or a handout built in (like the Friction ones), that part is not in the Sheet, so it did not come over. Put it in a Google Doc and paste the link in Settings, Article beside the questions.');

    if (saw.photo) notes.push('Photo questions wait for you to score them, so a grade is not final until you do.');
    var noHome = [];
    if (has('question number style') && !/^1$/.test(str(set['question number style']).trim())) noHome.push('the question number style (' + str(set['question number style']).trim() + ')');
    if (has('picture box hint text')) noHome.push('the hint words in picture boxes (' + str(set['picture box hint text']).trim() + ')');
    if (num('questions per try', 0) > 0) noHome.push('Questions per try (' + num('questions per try', 0) + '), so students get every question');
    if (game) noHome.push('the game itself: its points, streaks, power-ups and class leaderboard');
    if (noHome.length) notes.push('These have no place here, so they stay in Self-Check: ' + noHome.join('; ') + '.');
    if (data.more) notes.push('That Sheet has more than 400 rows; the first 400 were read.');

    var points = num('points possible', 10);
    out.forEach(function (r) { Object.keys(r.cells).forEach(function (h) { if (!/^(Right choice|ID|Show table from|Table config|Question button link|Blanks)$/.test(h)) r.cells[h] = cellSafe(r.cells[h]); }); });
    return { title: str(data.title).replace(/\s+/g, ' ').trim().slice(0, 150), link: str(data.link), rows: out, settings: settings, points: points > 0 && points <= 1000 ? points : 10,
      total: Math.round(total * 100) / 100, pics: pics, temp: temp, counts: counts, changed: changed, left: left, notes: notes, article: article, game: oldGame, room: !game && isRoom(data) };
  }
  // A review game that stays a review game: the same questions, and what the old game showed and nothing else (it had no hints, buttons or
  // reading cards, so those stay off). conv.game is there only when the questions come from a review game; a file has no settings.
  function asGame(conv) {
    var g = conv.game, c = {}, set = g.settings, rows = conv.rows.filter(function (r) { return r.kind !== 'note'; }).map(function (r) {
      var cells = {};
      Object.keys(r.cells).forEach(function (h) { if (!/^(Students can check|Hint( \d)?|Side video|Question button (link|text))$/.test(h)) cells[h] = r.cells[h]; });
      if (r.link && cells.Question.slice(-r.link.length) === r.link) cells.Question = cells.Question.slice(0, -r.link.length).trim();
      return { cells: cells, kind: r.kind, n: r.n, row: r.row };
    });
    Object.keys(conv).forEach(function (k) { c[k] = conv[k]; });
    var some = function (re) { return rows.filter(function (r) { return Object.keys(r.cells).some(function (h) { return re.test(h); }); }).length; }, parts = [], notes = [], secs = [], used = {};
    rows.forEach(function (r) { var s = r.cells.Section; if (s && secs.indexOf(s) === -1) secs.push(s); Object.keys(r.cells).forEach(function (h) { if (h === PIC || /^Choice \d+$/.test(h)) used[r.cells[h]] = 1; }); });
    c.pics = conv.pics.filter(function (u) { return used[u]; });
    var pics = conv.game.pics || c.pics.length, ex = some(/^Explanation$/), fb = some(/^Choice \d+ feedback$/);
    if (pics) parts.push(plural(pics, 'picture'));
    if (ex) parts.push('explanations on ' + plural(ex, 'question'));
    if (fb) parts.push('feedback for wrong choices on ' + plural(fb, 'question'));
    if (secs.length) parts.push(plural(secs.length, 'part'));
    notes.push('What comes over: ' + (rows.length === 1 ? 'the question with its right choice' : 'all ' + rows.length + ' questions with their right choices') + (parts.length ? ', ' + parts.join(', ') : '') + '.');
    if (set) {
      var per = set.gmPerTry;
      notes.push('Its settings: ' + (per > 0 && per < rows.length ? per + ' questions in each game, picked for each student' : 'every question in each game') + ', full points at ' + set.gmFullAt + ' right, worth ' + plural(conv.points, 'point') + ', students ' + (set.gmStartOver ? 'can play again' : 'can play one time') +
        ', question order ' + (set.shuffleQuestions ? 'mixed' : 'the same for everyone') + ', choices ' + (set.trShuffle ? 'mixed' : 'not mixed') + (set.latePenalty !== undefined ? ', late work ' + (set.latePenalty ? 'loses ' + Math.round(set.latePenalty * 100) + '%' : 'loses nothing') : '') + '.');
      if (g.directions === 'new') notes.push('Directions: yours told students how a Self-Check works, so this one has the game\'s usual directions. You can change them in Settings.');
      if (g.closes) notes.push('The old one closed at the end of the quarter. A review game here never closes by itself. You can pick a day on Assign.');
    } else notes.push('A file has no settings, so the game starts with the usual ones: every question, full points at 70% right, and they can play again. You can change them in Settings.');
    notes.push('Points, streaks, power-ups, Start Over and the leaderboard work like before. The best game is the grade.');
    notes.unshift((set ? 'The old game and its scores stay where they are. ' : 'If you have an old game with these questions, it and its scores stay where they are. ') + 'Everyone starts at 0 points in this one.');
    c.notes = notes.concat(conv.notes.filter(function (t) { return /^That Sheet has more than|^\d+ pictures? (is|are) in your Google Drive/.test(t); }));
    c.changed = conv.changed.filter(function (x) { return !/that Self-Check never showed|had a video button/.test(x.text); });
    c.counts = {}; rows.forEach(function (r) { c.counts[r.kind] = (c.counts[r.kind] || 0) + 1; });
    c.rows = rows; c.settings = set || {}; c.article = ''; c.play = true;
    return c;
  }

  /* ---------------- a Video Check (2026-12-24, DESIGN-video-check.md) ---------------- */
  var AT = 'Pause at (m:ss)';
  // Its rows (the heads first) as the columns a Self-Check has: { rows, times, miss }. The kinds are read as the old page read them (normalizeItem_).
  function fromVideo(rows) {
    var h = rows[0].map(lc), at = function (re) { for (var i = 0; i < h.length; i++) if (re.test(h[i])) return i; return -1; };
    var C = { t: at(/^(pause at|time|stop at)\b/), type: at(/^type/), q: at(/^question$/), ch: at(/^choices/), hint: at(/^hint when wrong/) }, keep = [];
    h.forEach(function (x, i) { if (/^(picture|idea \d+ |points|explanation)/.test(x)) keep.push(i); });
    var head = ['Question', 'Answer type', 'Right choice'], i, times = [], miss = [];
    for (i = 1; i <= 12; i++) head.push('Choice ' + i);
    keep.forEach(function (k) { head.push(rows[0][k]); });
    var out = [head];
    rows.slice(1).forEach(function (r) {
      var ty = lc(r[C.type]), list = str(r[C.ch]).split(/\r?\n/), right = [];
      if (list.length === 1 && list[0].indexOf('|') !== -1) list = list[0].split('|');
      list = list.map(function (x) { return x.trim(); }).filter(function (x) { return x.replace(/^\*\s*/, ''); }).slice(0, 12).map(function (x, j) { if (x.charAt(0) === '*') { right.push(j + 1); return x.replace(/^\*\s*/, ''); } return x; });
      var note = /^(note|n$|info|message|pause)/.test(ty), multi = !note && list.length && (/^(mc|multiple|choice|m$|checkbox)|select/.test(ty) || !/^(open|o$|short|text|written|free|typed)/.test(ty));
      var row = [r[C.q], multi ? (right.length > 1 ? 'select all' : 'multiple choice') : note ? 'note' : '', multi ? right.join(', ') : ''];
      for (i = 0; i < 12; i++) row.push(multi ? list[i] || '' : '');
      keep.forEach(function (k) { row.push(r[k]); });
      times.push(str(r[C.t]).trim()); miss.push(multi ? str(r[C.hint]).trim() : '');
      out.push(row);
    });
    return { rows: out, times: stops(times), miss: miss };
  }
  // Times out of a file, as m:ss. A spreadsheet can write 1:05 as 1:05:00 (an hour and five minutes): that is 1:05, unless other times in it have hours too.
  function stops(times) {
    var hours = times.some(function (t) { return /^\d+:\d{2}:(?!00$)\d{2}$/.test(t); });
    return times.map(function (t) {
      var m = !hours && /^(\d+):(\d{2}):00$/.exec(t), s = m ? Number(m[1]) * 60 + Number(m[2]) : root.ASG_VT ? root.ASG_VT.read(t) : NaN;
      return s == null || isNaN(s) || !root.ASG_VT ? t : root.ASG_VT.clock(s);
    });
  }
  // What checkSelfCheckRead sends for an old Video Check: its questions, and every setting it had
  function watchSheet(data) {
    var v = fromVideo([data.head].concat(data.rows)), c = convert({ title: data.title, link: data.link, head: v.rows[0], rows: v.rows.slice(1), settings: {}, temp: data.temp, more: data.more, file: true });
    var set = data.settings || {}, s = {}, notes = [], has = function (k) { return str(set[k]).trim() !== ''; }, yes = function (k) { return /^(true|yes|y|1|x|on)$/i.test(str(set[k]).trim()); };
    var part = function (k) { var t = str(set[k]).trim(), n = parseFloat(t); return isNaN(n) || n < 0 ? null : /%$/.test(t) || n > 1 ? n / 100 : n; };
    var url = str(set['video link']).trim(), drive = /^https:\/\/(drive|docs)\.google\.com\//i.test(url);
    if (url && !drive) s.vdLink = url;
    [['start video at', 'vdStart'], ['end video at', 'vdEnd'], ['question number style', 'numberStyle']].forEach(function (k) { if (has(k[0])) s[k[1]] = str(set[k[0]]).trim(); });
    s.vdWait = true;   // the usual way now, whatever the old one had (Donny, 2026-12-31)
    [['full credit for multiple choice fixed on a later try', 'vdRetry'], ['show running grade to students', 'showGrade'], ['lock answers after i\'m finished', 'lockAfterTurnIn'],
      ['give 0 to students who never started', 'zeroForMissing'], ['block pasting into answers', 'blockPaste']].forEach(function (k) { if (has(k[0])) s[k[1]] = yes(k[0]); });
    if (has('prevent skipping ahead')) s.vdSkip = !yes('prevent skipping ahead');
    [['credit for green', 'creditGreen'], ['credit for yellow', 'creditYellow'], ['credit for red', 'creditRed'], ['full credit at', 'fullCreditAt']].forEach(function (k) { var p = part(k[0]); if (p != null) s[k[1]] = Math.round(p * 100) + '%'; });
    var min = parseFloat(set['minimum characters for green']), round = parseFloat(set['round grades to nearest']), pts = parseFloat(set['points possible']);
    if (min >= 0) s.minLength = Math.round(min);
    if (round > 0) s.roundTo = round;
    if (str(set.instructions).trim()) s.intro = words(str(set.instructions).trim());
    if (has('classroom instructions')) s.classroomText = str(set['classroom instructions']).trim();
    c.points = pts > 0 && pts <= 1000 ? pts : 10;
    c.watch = { times: v.times, miss: v.miss, settings: s, link: url, drive: drive };
    return asWatch(c);
  }
  // The questions as a Video Check's: the stops and the hints on them, and nothing a video doesn't use. conv.watch is there only when they came from one.
  // A file has no settings, and its video is picked afterwards.
  function asWatch(conv) {
    var w = conv.watch, c = {}, notes = [], after = 0, asked = 0, pt = function (x) { return parseFloat(x) + '%'; };
    Object.keys(conv).forEach(function (k) { c[k] = conv[k]; });
    c.rows = conv.rows.map(function (r) {
      var cells = {}, t = r.cells[AT] || w.times && w.times[r.row - 2] || '', hint = w.miss && w.miss[r.row - 2];
      Object.keys(r.cells).forEach(function (h) { if (!/^(Students can check|Grade by hand)$/.test(h)) cells[h] = r.cells[h]; });
      if (t) cells[AT] = t;
      if (hint) cells['Feedback if missed'] = words(hint);
      if (r.kind !== 'note') { asked++; if (!t) after++; }
      return { cells: cells, kind: r.kind, n: r.n, row: r.row };
    });
    var some = function (re) { return c.rows.filter(function (r) { return Object.keys(r.cells).some(function (h) { return re.test(h); }); }).length; }, n, parts = [];
    if ((n = conv.pics.length + (w.pics || 0))) parts.push(plural(n, 'picture'));
    if ((n = some(/^Feedback if missed$/))) parts.push('hints on ' + plural(n, 'question'));
    if ((n = some(/^Idea \d+ key words$/))) parts.push('key words on ' + plural(n, 'question'));
    if (conv.counts.note) parts.push(plural(conv.counts.note, 'note'));
    notes.push('What comes over: ' + (asked === 1 ? 'the question' : 'all ' + asked + ' questions') + ' with the times the video stops' + (after ? ' (' + (after === asked ? 'all of them come' : after === 1 ? '1 comes' : after + ' come') + ' after the video)' : '') + ', the right answers' + (parts.length ? ', ' + parts.join(', ') : '') + '.');
    if (w.settings) {
      var s = w.settings;
      if (w.drive) notes.unshift('ITS VIDEO DOES NOT COME OVER. It is in Google Drive, and Google Drive videos can\'t stop for a class at once. On Settings, pick the class video or paste a YouTube link. If it isn\'t on the class video site yet, put it there first. The old one was ' + w.link);
      else notes.push(w.link ? 'The video comes over too' + (s.vdStart ? ', starting at ' + s.vdStart : '') + (s.vdEnd ? ', ending at ' + s.vdEnd : '') + ': ' + w.link : 'It had no video link. Pick the video on Settings.');
      notes.push('Its settings: worth ' + plural(conv.points, 'point') + (s.creditYellow ? ', yellow earns ' + pt(s.creditYellow) + (s.creditRed ? ' and red ' + pt(s.creditRed) : '') : '') + (s.fullCreditAt ? ', full points at ' + pt(s.fullCreditAt) : '') +
        (s.vdSkip !== undefined ? ', students ' + (s.vdSkip ? 'can' : 'can\'t') + ' skip ahead' : '') + (s.vdWait !== undefined ? ', ' + (s.vdWait ? 'the class watches it together first' : 'they can watch it on their own right away') : '') + '.');
      notes.unshift('The old one and its scores stay where they are. Nobody has started this one yet.');
    } else notes.push('The video doesn\'t come with the file. Pick it on Settings, or paste a YouTube link. The usual settings are on: the class watches it together first, then on their own.');
    c.notes = notes.concat(conv.notes.filter(function (t) { return /^That Sheet has more than|^\d+ pictures? (is|are) in your Google Drive/.test(t); }));
    // the old page graded these the same way, so nothing changed
    c.changed = conv.changed.filter(function (x) { return !/no key words/i.test(x.text); });
    c.settings = w.settings || {}; c.article = ''; c.video = true;
    return c;
  }
  function watchTick(on) { return '<label class="si-game"><input type="checkbox" id="siWatch"' + (on ? ' checked' : '') + '><span><b>Keep it a Video Check</b><small>The video stops at each question, like the old one. Unticked = ordinary Classwork with the same questions.</small></span></label>'; }
  // What it is called, on the button and in the words above it
  // AN ESCAPE ROOM (2026-12-29): the same questions, with a lock on each (tsEscape). The Net Force one had its 12 force diagrams and the word
  // scramble inside its page, not in its Sheet, so they come from the class website and go into his Question pictures folder like any other.
  var ROOM_PICS = 'https://physical-science-8.pages.dev/pass/test/assets/escape/net-force/';
  function isRoom(data) { return /escape room/i.test(str(data.title) + ' ' + str(data.name)) || /\/pass\/net-force-escape\//.test(str(data.link)); }
  function asEscape(conv) {
    var c = {}, added = 0, dots = 0, net = /net force/i.test(conv.title); Object.keys(conv).forEach(function (k) { c[k] = conv[k]; });
    c.pics = conv.pics.slice();
    c.rows = conv.rows.map(function (r) {
      var o = {}, cells = {}, q; Object.keys(r).forEach(function (k) { o[k] = r[k]; });
      Object.keys(r.cells).forEach(function (h) { cells[h] = /^(Right choice|ID|Table config)$/.test(h) ? r.cells[h] : str(r.cells[h]).replace(/^((?:<[^>]*>)*(?:Problem \d+|Final lock))\s*\u2014\s*/i, '$1, ').replace(/\s*\u2014\s*/g, ': '); });
      q = noTags(str(cells.Question).replace(/<[^>]*>/g, ' '));
      var m = /^problem (\d+)\b/i.exec(q), file = m && Number(m[1]) >= 1 && Number(m[1]) <= 12 ? Number(m[1]) + '.jpg' : /^final lock/i.test(q) ? 'password.png' : '';
      if (net && file && !cells[PIC] && r.kind !== 'note') { cells[PIC] = ROOM_PICS + file; c.pics.push(cells[PIC]); added++; }
      // Self-Check read a number like 3.25 as the two words 3 and 25, so its key says 3 + 25; here it is one number
      if (net) Object.keys(cells).forEach(function (h) { if (/ key words$/.test(h)) cells[h] = cells[h].replace(/^(\d+) \+ (\d+)(?= \+ NOT\b|$)/, function (all, a, b) { dots++; return a + '.' + b; }); });
      o.cells = cells; return o;
    });
    c.settings = {}; Object.keys(conv.settings).forEach(function (k) { if (!/^(intro|tsLevels|tsLevelsLock)$/.test(k)) c.settings[k] = conv.settings[k]; });
    c.settings.tsEscape = true; c.settings.tsChecks = 0;
    c.notes = conv.notes.filter(function (t) { return !/^(Checking:|Directions:|Levels with stars|If its page had)/.test(t); });
    c.notes.unshift('Locks: a question opens when the one before it is right, like the old one. Students can check as often as they want, and they are never shown the right answer.' + (conv.settings.intro || conv.notes.some(function (t) { return /^Directions:/.test(t); }) ? ' It has new directions that say so. You can change them in Settings.' : ''));
    if (added) c.notes.push(plural(added, 'picture') + (added === 1 ? ' was' : ' were') + ' part of the old page, not in its Google Sheet. ' + (added === 1 ? 'It comes' : 'They come') + ' along too: the force diagrams and the word scramble.');
    if (dots) c.notes.push('The answers with a decimal point were saved as two numbers (like 3 + 25 for 3.25). They are one number now.');
    c.escape = true;
    return c;
  }
  function roomTick(on) { return '<label class="si-game"><input type="checkbox" id="siRoom"' + (on ? ' checked' : '') + '><span><b>Keep it an Escape Room</b><small>Every question has a lock, like the old one. Unticked = ordinary Classwork.</small></span></label>'; }
  // As it will be made: a game, an Escape Room, or ordinary Classwork
  function asIs(c) { return c.game ? asGame(c) : c.room ? asEscape(c) : c; }

  function makeWords(c) { return c.escape ? 'Make the Escape Room' : c.play ? 'Make the game' : c.video ? 'Make the Video Check' : 'Make the Classwork'; }
  function whatWords(c) { return c.escape ? 'an Escape Room (labeled Classwork)' : c.play ? 'a review game (labeled Classwork)' : c.video ? 'a Video Check (labeled Classwork)' : 'labeled Classwork'; }

  // The tick box in both boxes that copy (this one and csv-import.js)
  function gameTick(on) { return '<label class="si-game"><input type="checkbox" id="siGame"' + (on ? ' checked' : '') + '><span><b>Keep it a review game</b><small>Students play it for points, like the old one. Unticked = ordinary Classwork.</small></span></label>'; }
  function noTags(t) { return str(t).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); }

  /* ================= the box on My tests ================= */
  var NAMES = { typed: 'written', choice: 'multiple choice', select: 'select all', truefalse: 'true/false', short: 'one word or number', dropdown: 'dropdown', label: 'label a picture', mixed: 'several answers', draw: 'draw', table: 'data table', trials: 'trials table', graph: 'graph', upload: 'photo', stars: 'star game', exact: 'exact answer', elements: 'list the elements', elementword: 'element word' };
  function esc(s) { return str(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Web addresses in our notes, made clickable (after esc)
  function withLinks(t) { return esc(t).replace(/https:\/\/[^\s<>()]+[^\s<>().,]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; }); }
  function dateWords(ms) { try { return new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } }
  function ul(items) { return '<ul class="pear-changes">' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; }

  function open(ctx) {
    ctx = ctx || {};
    var ask = ctx.askNow || ctx.ask, doc = root.document, list = null, videos = [], busy = false, dead = false, before = doc.activeElement;
    if (doc.getElementById('scImport')) return;
    var problem = function (x) { if (ctx.problem) { try { var p = ctx.problem(x); if (p) return p; } catch (e) { /* ours below */ } } return x && x.message && typeof x.message === 'string' ? x.message : 'That didn\'t work. Check your internet, then try again.'; };
    var layer = doc.createElement('div'); layer.className = 'asg asg-layer'; layer.id = 'scImport';
    doc.body.appendChild(layer);
    var $ = function (id) { return doc.getElementById(id); };
    var show = function (h) {
      layer.innerHTML = '<div class="veil"><div class="dlg pear-dlg" role="dialog" aria-modal="true" aria-labelledby="siHead">' + h + '</div></div>';
      var f = layer.querySelector('[autofocus]') || layer.querySelector('button'); if (f) f.focus();
    };
    var close = function () {
      if (busy) return;
      dead = true;
      doc.removeEventListener('keydown', onKey, true);
      if (layer.parentNode) layer.parentNode.removeChild(layer);
      if (before && before.focus && doc.contains(before)) before.focus();
    };
    // Esc closes it; Tab stays inside it
    var onKey = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(layer.querySelectorAll('button, input, a[href]'), function (x) { return !x.disabled && x.offsetParent; });
      if (!f.length) return;
      var i = f.indexOf(doc.activeElement);
      if (i === -1 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    };
    doc.addEventListener('keydown', onKey, true);
    var say = function (t, bad) { var p = $('siSay'); if (p) { p.textContent = t; p.className = bad ? 'warn' : 'gf-tip'; } };
    var lock = function (on) { busy = on; Array.prototype.forEach.call(layer.querySelectorAll('button, input'), function (x) { x.disabled = on; }); };

    /* ---- step 1: which one ---- */
    var pick = function () {
      show('<h2 id="siHead">Copy from Self-Check</h2><p class="lede">Pick an old Self-Check, review game, Video Check or Escape Room. Its questions are copied into a new Classwork here. The old Google Sheet and your students\' work in it are not changed.</p>' +
        '<div class="form-row"><label for="siLink">Paste the link of its Google Sheet</label><input id="siLink" type="text" placeholder="https://docs.google.com/spreadsheets/d/..." autocomplete="off" autofocus></div>' +
        '<p id="siSay" class="gf-tip" aria-live="polite"></p>' +
        '<div class="form-row"><label for="siFind">Or pick one from your Google Drive</label><input id="siFind" type="text" placeholder="Type part of its name" autocomplete="off"></div>' +
        '<div id="siList" style="max-height:230px;overflow:auto"></div>' +
        '<div class="dlg-foot"><button class="b" type="button" data-si="close">Cancel</button><button class="b main" type="button" data-si="read">Read it</button></div>');
      drawList();
      if (list) return;
      Promise.resolve(ask('checkSelfCheckList', {})).then(function (x) {
        list = x && x.ok ? x : { list: [], note: problem(x) };
      }, function (x) { list = { list: [], note: problem(x) }; }).then(function () { if (!dead) drawList(); });
      // His old Video Checks, a list of their own: they join when they come
      Promise.resolve(ask('checkSelfCheckList', { watch: true })).then(function (x) { videos = x && x.ok && x.list || []; }, function () { videos = []; }).then(function () { if (!dead) drawList(); });
    };
    var drawList = function () {
      var box = $('siList'); if (!box) return;
      if (!list) { box.innerHTML = '<p class="faint">Looking in your Google Drive...</p>'; return; }
      var got = list.list.concat(videos.map(function (a) { return { name: a.name, link: a.link, changed: a.changed, video: true }; })).sort(function (a, b) { return videos.length ? b.changed - a.changed : 0; });
      var f = lc(($('siFind') || {}).value), hit = got.filter(function (a) { return lc(a.name).indexOf(f) !== -1; });
      box.innerHTML = hit.slice(0, 60).map(function (a) {
        return '<button type="button" class="b" data-si="one" data-link="' + esc(a.link) + '" style="display:flex;width:100%;justify-content:space-between;gap:12px;text-align:left;margin:0 0 6px"' + (busy ? ' disabled' : '') + '><span>' + esc(a.name || 'No name') + (a.video ? ' <small class="faint">Video Check</small>' : '') + '</span><span class="faint" style="white-space:nowrap">' + esc(a.changed ? dateWords(a.changed) : '') + '</span></button>';
      }).join('') + (hit.length > 60 ? '<p class="faint">' + (hit.length - 60) + ' more. Type part of the name to find one.</p>' : '') +
        (!hit.length ? '<p class="faint">' + esc(list.note || (got.length ? 'No Self-Check has that in its name.' : 'None were found in your Google Drive. Paste the link instead.')) + '</p>' : '');
    };
    var read = function (link) {
      if (busy) return;
      if (!link) { say('Paste the link first, or pick one from the list.', true); $('siLink').focus(); return; }
      lock(true); say('Reading the Self-Check...');
      Promise.resolve(ask('checkSelfCheckRead', { link: link })).then(function (x) {
        lock(false);
        if (!x || !x.ok) { say(problem(x), true); return; }
        var conv;
        try { conv = convert(x); } catch (e) { say('This page couldn\'t read that Self-Check\'s questions.', true); return; }
        review(conv);
      }, function (x) { lock(false); say(problem(x), true); });
    };

    /* ---- step 2: what comes over ---- */
    var conv = null, raw = null;   // raw: as it was read; conv: as it will be made (asGame when the box is ticked)
    var changedHtml = function () { return ul(conv.changed.map(function (c) { return '<b>' + (c.now ? 'Question ' + c.now : 'Graph card') + '</b>' + (c.now !== c.n ? ' (was ' + c.n + ')' : '') + ' ' + withLinks(c.text); })); };
    var leftHtml = function () { return ul(conv.left.map(function (c) { return '<b>' + (c.n ? 'Question ' + c.n : 'Row ' + c.row) + '</b> "' + esc(c.q) + '": ' + esc(c.text); })); };
    // The part of the box that depends on the tick box
    var saysHtml = function (c) {
      return '<p class="lede">It will be ' + whatWords(c) + ', worth ' + c.points + ' points, and closed. Students can\'t open it until you assign it and open it.</p>' +
        (c.left.length ? '<p class="lede"><b>Not copied</b></p>' + leftHtml() : '') +
        (c.changed.length ? '<p class="lede"><b>Changed on the way in</b></p>' + changedHtml() : '') +
        '<p class="lede"><b>Good to know</b></p>' + ul(c.notes.map(withLinks));
    };
    var review = function (c) {
      raw = c; conv = c = asIs(c);
      var qs = c.rows.filter(function (r) { return r.kind !== 'note'; }).length;
      var kinds = Object.keys(c.counts).filter(function (k) { return k !== 'note'; }).map(function (k) { return c.counts[k] + ' ' + (NAMES[k] || k); }).join(', ');
      if (!qs) {
        show('<h2 id="siHead">' + esc(c.title || 'Self-Check') + '</h2><p class="lede big">None of its questions can be copied yet.</p>' + (c.left.length ? leftHtml() : '') +
          '<div class="dlg-foot"><button class="b" type="button" data-si="back">Pick another one</button><button class="b main" type="button" data-si="close">Close</button></div>');
        return;
      }
      var units = (typeof ctx.units === 'function' ? ctx.units() : ctx.units) || [];
      show('<h2 id="siHead">' + (c.video ? 'Copy an old Video Check' : 'Copy from Self-Check') + '</h2><p class="lede big"><b>' + esc(c.title || 'Self-Check') + '</b>: ' + plural(qs, 'question') + ' (' + esc(kinds) + ')' +
        (c.counts.note ? ', ' + plural(c.counts.note, c.video ? 'note' : 'reading card') : '') + (c.left.length ? '. <b>' + plural(c.left.length, 'question') + (c.left.length === 1 ? ' stays' : ' stay') + ' behind.</b>' : '.') +
        (c.pics.length ? ' ' + plural(c.pics.length, 'picture') + ' will be copied into your Question pictures folder.' : '') + '</p>' +
        '<div class="form-row"><label for="siTitle">Name</label><input id="siTitle" type="text" value="' + esc(c.title) + '" maxlength="150" autofocus></div>' +
        '<div class="form-row"><label for="siUnit">Unit <span class="faint">(optional)</span></label><input id="siUnit" type="text" list="siUnits" placeholder="Like: Forces and motion"><datalist id="siUnits">' + units.map(function (u) { return '<option value="' + esc(u) + '">'; }).join('') + '</datalist></div>' +
        (raw.game ? gameTick(true) : raw.room ? roomTick(true) : '') + '<div id="siSays">' + saysHtml(c) + '</div>' +
        '<p id="siSay" class="gf-tip" aria-live="polite"></p><div class="dlg-foot"><button class="b" type="button" data-si="back">Back</button><button class="b" type="button" data-si="close">Cancel</button><button class="b main" type="button" data-si="make">' + makeWords(c) + '</button></div>');
    };

    /* ---- step 3: make it ---- */
    var go = function () {
      var t = $('siTitle').value.trim(), u = $('siUnit').value.trim();
      if (!t) { say('Type a name for it first.', true); $('siTitle').focus(); return; }
      lock(true);
      make(ask, conv, t, u, say, problem).then(function (r) {
        lock(false);
        if (!r.id) { say(r.err, true); return; }
        done(t, r);
        if (ctx.reload) { try { ctx.reload(); } catch (e) { /* the list loads again by itself */ } }
      });
    };
    var done = function (t, r) {
      var h = '<h2 id="siHead">Copied ' + plural(r.added, 'question') + '</h2><p class="lede big">' + esc(t) + ' is on your Launchpad, ' + (r.closed ? 'closed' : 'not assigned yet') + '. Students can\'t see it until you assign it' + (r.closed ? ' and open it' : '') + '.</p>';
      if (conv.escape) h += '<p class="lede">It is an Escape Room: every question has a lock. The old one and its scores are still in its Google Sheet, unchanged.</p>';
      if (conv.play) h += '<p class="lede">It is a review game with the old one\'s settings. The old game and its scores are still in its Google Sheet, unchanged.</p>';
      if (conv.video) h += '<p class="lede">It is a Video Check with the old one\'s stops and settings. The old one and its scores are still in its Google Sheet, unchanged.</p>' + (conv.watch.link && !conv.watch.drive ? '' : '<div class="warn">It has no video yet' + (conv.watch.drive ? ', because the old one was in Google Drive' : '') + '. Pick it on Settings.</div>');
      if (r.err) h += '<div class="warn">Not everything came over: ' + esc(r.err) + ' The questions that did are on the Questions tab. To try again, delete this one and copy it again.</div>';
      if (r.setErr) h += '<div class="warn">Its settings didn\'t save: ' + esc(r.setErr) + ' Look at the Settings tab before you assign it.</div>';
      if (r.artErr) h += '<div class="warn">The article is not showing yet: ' + esc(r.artErr) + ' You can try again in Settings, with Refresh the article.</div>';
      if (r.artNotes.length) h += '<p class="lede"><b>About the article</b></p>' + ul(r.artNotes.map(esc));
      if (r.lost) h += '<p class="lede">' + plural(r.lost, 'picture') + ' had to be left out because Google wouldn\'t send ' + (r.lost === 1 ? 'it' : 'them') + '. Add ' + (r.lost === 1 ? 'it' : 'them') + ' again on the question\'s card.</p>';
      if (r.old) h += '<p class="lede">' + plural(r.old, 'picture') + ' couldn\'t be copied, so ' + (r.old === 1 ? 'it still shows' : 'they still show') + ' from the old place. Check that ' + (r.old === 1 ? 'it shows' : 'they show') + ' in the preview.</p>';
      if (!r.shared) h += '<p class="lede">Your district didn\'t let the pictures be shared with "anyone with the link", so students may not see them. In Drive, share the Question pictures folder with your students.</p>';
      if (conv.changed.length) h += '<p class="lede"><b>Look over the ones that changed</b></p>' + changedHtml();
      if (conv.left.length) h += '<p class="lede"><b>Still in Self-Check</b></p>' + leftHtml();
      show(h + '<div class="dlg-foot"><button class="b" type="button" data-si="close">Close</button><button class="b main" type="button" data-si="look" data-id="' + esc(r.id) + '" autofocus>Look at the questions</button></div>');
    };

    layer.addEventListener('click', function (e) {
      var b = e.target.closest('[data-si]'); if (!b || busy) return;
      var a = b.getAttribute('data-si');
      if (a === 'close') close();
      if (a === 'back') pick();
      if (a === 'one') read(b.getAttribute('data-link'));
      if (a === 'read') read($('siLink').value.trim());
      if (a === 'make') go();
      if (a === 'look') { close(); if (ctx.openAssignment) ctx.openAssignment(b.getAttribute('data-id'), 'questions'); }
    });
    layer.addEventListener('input', function (e) { if (e.target.id === 'siFind') drawList(); });
    layer.addEventListener('change', function (e) { if (!/^si(Game|Room)$/.test(e.target.id)) return; conv = e.target.checked ? asIs(raw) : raw; $('siSays').innerHTML = saysHtml(conv); layer.querySelector('[data-si="make"]').textContent = makeWords(conv); });
    layer.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || busy) return;
      if (e.target.id === 'siLink') { e.preventDefault(); read(e.target.value.trim()); }
      if (e.target.id === 'siTitle' || e.target.id === 'siUnit') { e.preventDefault(); go(); }
    });
    if (!ask) { show('<h2 id="siHead">Copy from Self-Check</h2><p class="lede big">This part of the page didn\'t load. Reload the page, then try again.</p><div class="dlg-foot"><button class="b main" type="button" data-si="close">Close</button></div>'); return; }
    pick();
  }

  // Makes the Classwork: closed first, then its settings, pictures and questions. Never fails: answers
  // { id, added, closed, shared, err (questions), setErr, lost (pictures left out), old (pictures still at their old link),
  //   artErr (why the article doesn't show yet), artNotes (what the article left out) }. Its article is read last: students see it only after that.
  function make(ask, conv, title, unit, say, problem) {
    var r = { id: '', added: 0, closed: false, shared: true, err: '', setErr: '', lost: 0, old: 0, artErr: '', artNotes: [] }, got = {};
    // one request: its answer, or a failure for anything but ok
    var send = function (action, data) { return Promise.resolve(ask(action, data)).then(function (x) { if (!x || !x.ok) throw x; return x; }); };
    var chunks = function (list, size, one) { var at = 0, next = function () { if (at >= list.length) return null; var part = list.slice(at, at + size); at += part.length; return one(part, at).then(next); }; return Promise.resolve().then(next); };
    say(conv.escape ? 'Making the Escape Room...' : conv.play ? 'Making the game...' : conv.video ? 'Making the Video Check...' : 'Making the Classwork...');
    var fresh = { title: title, kind: 'Assessment', type: 'Classwork', group: unit, periods: 'Test', closed: true };   // closed from the start: the Launchpad reads its row at once
    if (conv.play) fresh.game = true;
    if (conv.video) fresh.watch = true;
    if (conv.escape) fresh.escape = true;
    return send('checkMake', fresh).then(function (x) {
      r.id = x.id;
      return send('checkEdit', { ids: [r.id], set: { open: false, points: conv.points } }).then(function () { r.closed = true; }, function (e) { r.setErr = problem(e); });
    }).then(function () {
      // one setting the server doesn't take must not lose the others
      return send('checkSettingMany', { id: r.id, values: conv.settings, push: false }).then(null, function () {
        return chunks(Object.keys(conv.settings), 1, function (k) { var v = {}; v[k[0]] = conv.settings[k[0]]; return send('checkSettingMany', { id: r.id, values: v, push: false }).then(null, function (e) { r.setErr = problem(e); }); });
      });
    }).then(function () {
      var copied = 0, take = function (action, extra) {
        return function (part) {
          copied += part.length;
          say('Copying pictures: ' + copied + ' of ' + conv.pics.length + '...');
          var d = { id: r.id, urls: part }; Object.keys(extra).forEach(function (k) { d[k] = extra[k]; });
          return send(action, d).then(function (y) { Object.keys(y.got || {}).forEach(function (u) { got[u] = y.got[u]; }); if (y.shared === false) r.shared = false; }, function () { /* counted below */ });
        };
      };
      var mine = conv.pics.filter(driveId), web = conv.pics.filter(function (u) { return !driveId(u); });
      return chunks(mine, 4, take('checkSelfCheckPictures', { link: conv.link })).then(function () { return chunks(web, 8, take('checkPicturesFromLinks', {})); });
    }).then(function () {
      var gone = conv.pics.filter(function (u) { return !got[u] && conv.temp[u]; });
      r.lost = gone.length;
      r.old = conv.pics.length - Object.keys(got).length - gone.length;
      var rows = conv.rows.map(function (row) {
        var c = {};
        Object.keys(row.cells).forEach(function (h) {
          var v = String(row.cells[h]);   // a picture is a whole cell: the Picture column or a picture choice
          if (h === PIC || /^Choice \d+$/.test(h)) { if (got[v]) v = got[v]; else if (gone.indexOf(v) !== -1) v = h === PIC ? '' : '(picture ' + h.slice(7) + ')'; }
          if (v !== '') c[h] = v;
        });
        return c;
      });
      return chunks(rows, 60, function (part, at) {
        say('Adding the questions: ' + at + ' of ' + rows.length + '...');
        return send('checkQuestionAddMany', { id: r.id, rows: part }).then(function () { r.added += part.filter(function (c) { return c['Answer type'] !== 'note'; }).length; });
      });
    }).then(null, function (x) { r.err = problem(x); }).then(function () {
      if (!r.id || !conv.article) return;
      say('Getting the article from Google Docs...');
      return send('checkArticleRefresh', { id: r.id, link: conv.article }).then(function (y) { r.artNotes = y.article && y.article.notes || []; }, function (e) { r.artErr = problem(e); });
    }).then(function () { return r; });
  }

  root.SC_IMPORT = { convert: convert, asGame: asGame, asEscape: asEscape, gameTick: gameTick, fromVideo: fromVideo, asWatch: asWatch, watchTick: watchTick, makeWords: makeWords, whatWords: whatWords, open: open, make: make, names: NAMES, newId: newId, json: json };
})(typeof window !== 'undefined' ? window : globalThis);

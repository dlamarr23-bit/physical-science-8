/* Copying an old Self-Check into My tests (Donny, 2026-12-22: the Tests program is the one home, old Self-Checks are copied in and
   the old Sheets are never touched). The server (SelfCheckImport.gs) reads the old Sheet's Questions tab and a few Settings rows; this
   file turns them into rows for this program's Questions tab, in the cells the question editor and the grader read:
     typed answer                         -> Written, the same key words, hints and misconceptions
     choice, truefalse, short, dropdown   -> the same kinds (their tries become the checks students get here)
     boxes on a picture                   -> Label a picture; boxes with no picture -> Several answers in one question
     draw                                 -> Draw, worth 0 as before
     exact, elements                      -> One word or number; element word -> Written, graded by hand
     data tables, graphs, photo uploads, star games -> not copied: they stay in Self-Check for now
     hints -> Hint, blue section strips -> Section, sentence starters and word banks -> Writing help
   SC_IMPORT.convert(data) is plain work on the data (no page, no Google), so dev/import-check.mjs runs the same file in Node.
     data: what checkSelfCheckRead answers { title, link, head, rows, settings, temp }
     -> { title, rows: [{ cells, kind, n, row }], settings, points, pics, temp, counts,
          changed: [{ n, now, row, text }]   what is different, question by question (n = its number in the Self-Check, now = here)
          left:    [{ n, row, q, text }]     questions that can't come over, and why
          notes:   [text]                    what is different about the whole assignment }
   SC_IMPORT.open(ctx) is the box on My tests. ctx: { askNow (or ask), problem?, toast?, openAssignment(id, tab), reload(), units? } */
(function (root) {
  'use strict';
  var PIC = 'Picture (Drive or https link)', CAP = 'Picture caption', SHORT_OK = 'Allow short answer (x = skip the minimum length)';
  var KEEP = 'keep this one in Self-Check for now.';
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
    if (/^\s*(\d+(\s*,\s*\d+)+|\d+\s*[\/:-]\s*\d+(\s*[\/:-]\s*\d+)?|-?\d+(\.\d+)?\s*%)\s*$/.test(v)) return v;   // the server keeps these as text (SC_PANEL_TEXT_CELL)
    return /^\s*(\d{1,4}\s*[\/:\-]\s*\d{1,4}([\/:\-]\s*\d{1,4})?(\s*[ap]m)?|[$]?\s*\d[\d,.]*\s*%|[$]\s*\d[\d,.]*|\d+(\.\d+)?e[+\-]?\d+|\d{1,3}(,\d{3})+(\.\d+)?|0\d+|\d+\.\d*0|true|false|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{1,4}(,?\s*\d{4})?|\d{1,2}[\s\-](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\s*$/i.test(v) ? "'" + v : v;
  }
  function driveId(u) { var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(str(u)); return m ? m[1] : ''; }
  function picOk(u) { u = str(u).trim(); return !!driveId(u) || /^https:\/\/[^\s"'<>\\]+$/i.test(u); }
  function linkOk(u) { return /^https?:\/\/[^\s"'<>\\]+$/i.test(str(u).trim()); }
  // A link as something to click in rich text (only when the tag can hold it), else its address in words
  function linkTag(u, label) { return /^https:\/\/[#\w.:\/?=&%~+\-@,;!*()$]{1,390}$/.test(u) ? '<a ' + u + '>' + words(str(label).replace(/[<>]/g, '')) + '</a>' : words(label) + ': ' + words(u); }
  function isVideo(u) { return /^https:\/\/([\w-]+\.)*(youtube\.com\/(watch|embed|shorts|live)|youtu\.be\/|youtube-nocookie\.com\/embed|vimeo\.com\/\d)/i.test(u) || /^https:\/\/\S+\.(mp4|webm)([?#]\S*)?$/i.test(u); }
  function timerSecs(u) { var m = /^timer\s*:\s*(\d+)$/i.exec(str(u).trim()); return m ? Number(m[1]) : 0; }
  function timeWords(s) { return s % 60 === 0 ? plural(s / 60, 'minute') : s < 60 ? plural(s, 'second') : plural(Math.floor(s / 60), 'minute') + ' ' + plural(s % 60, 'second'); }

  /* ---------------- reading the old Questions tab (as the old parseQuestions_ does) ---------------- */

  function kindOf(ty, hasBoxes) {
    ty = lc(ty);
    if (/^(choice|choices|multiple choice|multiple-choice|mc|mcq)$/.test(ty)) return 'choice';
    if (/^(truefalse|true\/false|true-false|true false|true or false|tf|t\/f)$/.test(ty)) return 'truefalse';
    if (/^(short|short answer)$/.test(ty)) return 'short';
    if (/^(dropdown|dropdowns|drop down|drop downs|drop-down|drop-downs)$/.test(ty)) return 'dropdown';
    if (/^stars?$/.test(ty)) return 'stars';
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
  function readRight(text, list, place, kind) {
    var s = str(text).trim(), out = [];
    if (!s) return out;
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
  // An exact answer as key words for One word or number, or '' when its signs carry the meaning (2+, a < b, 3, 4)
  function wordKey(a) {
    var t = str(a).replace(/[\u2080-\u2089]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); }).replace(/[\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079]/g, function (c) { return String('\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'.indexOf(c)); })
      .replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
    if (!/[A-Za-z0-9]/.test(t) || /[^A-Za-z0-9\s.%'()=\u00b0\/+\-]/.test(t)) return '';
    if (/\.(?!\d)/.test(t) || /[A-Za-z0-9][+\-](?![A-Za-z0-9])/.test(t) || /^\+/.test(t)) return '';
    return t.replace(/\+/g, ' ').replace(/^NOT\b/, 'not').replace(/\s+/g, ' ').trim();
  }

  function convert(data) {
    data = data || {};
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
      if (cc !== -1) choiceCols.push({ n: k, at: cc, fb: at(new RegExp('^(choice|option) ' + k + '\\s+feedback')) });
    }
    for (k = 1; k <= 20; k++) {
      var ih = at(new RegExp('^idea ' + k + ' hint$')), ik = at(new RegExp('^idea ' + k + ' key words$')), mh = at(new RegExp('^misconception ' + k + ' hint$')), mk = at(new RegExp('^misconception ' + k + ' key words$'));
      if (ih !== -1 || ik !== -1) ideaCols.push({ n: k, hint: ih, keys: ik });
      if (mh !== -1 || mk !== -1) misCols.push({ n: k, hint: mh, keys: mk });
    }
    // A review game's Questions tab has choices and no Answer type column: every question is multiple choice, several right = select all
    var game = C.type === -1 && choiceCols.length > 0 && C.right !== -1;

    var out = [], changed = [], left = [], pics = [], counts = {}, n = 0, here = 0, section = '', total = 0;
    var saw = { tries: false, bank: 0, starters: 0, hints: 0, stay: 0, timer: false, draw: 0 };
    var temp = {}; (data.temp || []).forEach(function (u) { temp[u] = 1; });
    var pic = function (u) { u = str(u).trim(); if (pics.indexOf(u) === -1) pics.push(u); return u; };
    var push = function (cells, kind, num, rowNo) {
      Object.keys(cells).forEach(function (h) { if (cells[h] === '') delete cells[h]; });
      if (section) cells.Section = section;
      if (kind !== 'note') { here++; total += Number(cells.Points) || 0; }
      out.push({ cells: cells, kind: kind, n: num, row: rowNo });
      counts[kind] = (counts[kind] || 0) + 1;
    };

    rowsIn.forEach(function (r, ri) {
      var rowNo = ri + 2, cell = function (i) { return i === -1 ? '' : str(r[i]).trim(); };
      var newSection = cell(C.section);
      if (newSection) section = noTags(newSection).slice(0, 200);
      // A section's picture, link and timer sat under its blue strip: a Title and text card before its first question
      if (newSection) {
        var sl = cell(C.secUrl), si = cell(C.secImg), card = [], simple = {};
        if (sl && timerSecs(sl)) { saw.timer = true; card.push('Time for this part: ' + timeWords(timerSecs(sl)) + '.'); }
        else if (linkOk(sl)) card.push(linkTag(sl, cell(C.secLabel) || 'Open the simulation'));
        if (si && picOk(si)) { simple[PIC] = pic(si); simple[CAP] = cell(C.secCap); }
        if (card.length || simple[PIC]) {
          simple.Question = '<b>' + words(newSection) + '</b>' + (card.length ? '\n' + card.join('\n') : '');
          simple['Answer type'] = 'note';
          push(simple, 'note', 0, rowNo);
        }
      }
      var q = cell(C.q);
      if (!q) return;
      var boxes = readBoxes(cell(C.boxes)), kind = game ? 'choice' : kindOf(cell(C.type), boxes.length > 0);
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
        right = kind === 'dropdown' ? (blanks ? readDrops(cell(C.right), list, place, blanks) || [] : []) : readRight(cell(C.right), list, place, kind);
        if (list.length < 2 || !right.length) { leave('students never saw this one: its choices or its right answer are not finished in the Sheet.', true); return; }
      }
      n++;
      var say = function (text) { changed.push({ n: n, now: here + 1, row: rowNo, text: text }); };

      // ---- the kinds that stay in Self-Check ----
      if (kind === 'table') {
        saw.stay++;
        var cfg = null; try { cfg = JSON.parse(cell(C.table).replace(/[\u201c\u201d]/g, '"')); } catch (e) { cfg = null; }
        leave((cfg && cfg.graph ? 'it is a graph; ' : cfg && cfg.lab ? 'it is a trials table that works out averages; ' : 'it is a data table; ') + KEEP);
        return;
      }
      if (kind === 'upload') { saw.stay++; leave('students add a photo; ' + KEEP); return; }
      if (kind === 'stars') { saw.stay++; leave('it is a game that sends stars; ' + KEEP); return; }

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
      if (btn && timerSecs(btn)) { saw.timer = true; extra = 'Time: ' + timeWords(timerSecs(btn)) + '.'; say('had a ' + timeWords(timerSecs(btn)) + ' timer button. There are no timer buttons here, so the time is written under the question.'); }
      else if (btn && isVideo(btn)) { cells['Side video'] = btn; say('had a video button; now the video plays beside the answers.'); }
      else if (linkOk(btn)) extra = linkTag(btn, cell(C.btnLabel) || 'Open link');

      var showT = null;
      if (cell(C.table)) { try { showT = JSON.parse(cell(C.table).replace(/[\u201c\u201d]/g, '"')); } catch (e2) { showT = null; } }
      if (showT && showT.showTable && kind !== 'dropdown') say('showed each student\'s own table from question ' + showT.showTable + '. That table stays in Self-Check, so check that this question still makes sense.');

      var hint = [], tried = /^(choice|truefalse|short|dropdown)$/.test(kind) && !game;
      if (tried) {
        if (cell(C.clue)) hint.push(words(cell(C.clue)));
        if (cell(C.example)) hint.push('Example: ' + words(cell(C.example)));
        if (linkOk(cell(C.video))) hint.push(linkTag(cell(C.video), 'Watch a video'));
        if (hint.length) saw.hints++;
        if (hint.length > 1) say('had ' + hint.length + ' hints to open one at a time; they are together in one Hint now.');
        saw.tries = true;
      }
      var explain = tried || game ? cell(C.explain).slice(0, 1000) : '';
      if (explain) cells.Explanation = words(explain);

      // the ideas with key words, numbered 1, 2, 3 ... again (box 1 = the first of them, as in the old grader)
      var ideas = [], mis = [];
      ideaCols.forEach(function (x) { var key = cell(x.keys); if (key) ideas.push({ keys: key, hint: cell(x.hint) }); });
      misCols.forEach(function (x) { var key = cell(x.keys); if (key) mis.push({ keys: key, hint: cell(x.hint) }); });
      var putIdeas = function (l) {
        l.forEach(function (x, j) { cells['Idea ' + (j + 1) + ' key words'] = x.keys; cells['Idea ' + (j + 1) + ' hint'] = x.hint || 'Reread the question and add the missing idea.'; });
      };
      var putMis = function () { mis.forEach(function (x, j) { cells['Misconception ' + (j + 1) + ' key words'] = x.keys; cells['Misconception ' + (j + 1) + ' hint'] = x.hint || 'Part of your answer isn\'t right. Reread it and rethink that part.'; }); };
      var byHand = function () { cells['Grade by hand'] = 'x'; cells[SHORT_OK] = 'x'; delete cells['Students can check']; };
      var auto = true, name = kind;

      if (kind === 'typed') {
        putIdeas(ideas); putMis();
        var ms = parseInt(cell(C.sentences), 10);
        if (ms > 0) cells['Minimum sentences'] = String(Math.min(ms, 20));
        if (/^(x|yes|y|true|1)$/i.test(cell(C.short))) cells[SHORT_OK] = 'x';
      } else if (kind === 'short') {
        cells['Answer type'] = 'short';
        putIdeas(ideas); putMis();
        if (!ideas.length) { cells['Answer type'] = ''; cells[SHORT_OK] = 'x'; name = 'typed'; say('has no right answer in the Sheet, so any answer counts, as before. It is a Written answer now.'); }
      } else if (kind === 'choice' || kind === 'truefalse') {
        if (kind === 'choice' && !game && right.length > 1) { say('named more than one right choice; only the first one counted, so only that one came over.'); right = right.slice(0, 1); }
        var many = right.length > 1;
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
          if (hw) boxHints.push((right.length > 1 ? 'Box ' + (b + 1) + ': ' : '') + hw);
        }
        if (boxHints.length) cells['Feedback if missed'] = words(boxHints.join('\n')).slice(0, 1000);
        if (showT && Array.isArray(showT.cols) && Array.isArray(showT.rows)) {
          var td = function (tag, v) { return '<' + tag + '>' + words(noBlanks(v)) + '</' + tag + '>'; };
          cells['Side panel'] = '<table><tr>' + showT.cols.map(function (v) { return td('th', v); }).join('') + '</tr>' +
            showT.rows.slice(0, 40).map(function (row) { row = Array.isArray(row) ? row : [row]; return '\n<tr>' + showT.cols.map(function (v, j) { return td('td', row[j]); }).join('') + '</tr>'; }).join('') + '</table>';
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
          var bh = boxes.map(function (x, j) { return ideas[j].hint ? (x.label || 'Box ' + (j + 1)) + ': ' + ideas[j].hint : ''; }).filter(String);
          if (bh.length) cells['Feedback if missed'] = words(bh.join('\n')).slice(0, 1000);
          say('was a list of boxes to type in; it is one question with ' + plural(boxes.length, 'blank') + ' now.');
        } else {
          name = 'label';
          cells['Answer type'] = 'label';
          cells['Boxes on picture'] = boxes.slice(0, 30).map(function (x, j) { return (x.label || 'Box ' + (j + 1)) + ': ' + x.nums.join(', '); }).join('\n');
          putIdeas(ideas.slice(0, boxes.length));
          // the old boxes showed their names; here a box shows its number
          var names = boxes.map(function (x, j) { return x.label && !/^box \d+$/i.test(x.label) ? (j + 1) + '. ' + x.label : ''; }).filter(String);
          if (names.length && !cells[PIC]) cells.Question += '\n' + words(names.join('\n'));
          if (!keyed) say('has ' + plural(boxes.length - ideas.length, 'box') + ' with no answer to check, so any words were right there. Add the answers on its card.');
          if (boxes.length > 30) say('has more than 30 boxes; the first 30 came over.');
        }
      } else if (kind === 'draw') {
        cells['Answer type'] = 'draw'; auto = false; cells.Points = '0'; saw.draw++;
        say('is a drawing. Self-Check never graded drawings, so it is worth 0 points. Give it points on its card if you want to score the drawings yourself.');
      } else if (kind === 'exact') {
        name = 'short';
        var ans = [];
        ideaCols.forEach(function (x) { cell(x.keys).split(/\r?\n|;/).forEach(function (a) { a = a.replace(/\s+/g, ' ').trim(); if (a && ans.indexOf(a) === -1) ans.push(a); }); });
        var keys = ans.map(wordKey);
        if (!ans.length || keys.some(function (x) { return !x; })) {
          name = 'typed'; auto = false; byHand();
          if (ans.length) cells['Example answer'] = words(ans[0]);
          say(ans.length ? 'needs an answer typed exactly (' + ans[0] + '), and this program doesn\'t read those signs, so you grade it by hand.' : 'has no right answer in the Sheet yet, so you grade it by hand.');
        } else {
          cells['Answer type'] = 'short';
          putIdeas([{ keys: keys.join(', '), hint: ideaCols.length ? cell(ideaCols[0].hint) : '' }]);
          if (!cells['Idea 1 hint'] || !ideaCols.length || !cell(ideaCols[0].hint)) cells['Idea 1 hint'] = 'Check each part of your answer and try again.';
          say('was an exact answer; it is One word or number now' + (ans.some(function (a) { return /[a-z][A-Z]|[A-Z]{2}|[A-Z]\d|^[A-Z][a-z]?$/.test(a); }) ? '. Capital letters don\'t count here, so ' + keys[0].toLowerCase() + ' is right too. If the capitals matter, turn on Grade by hand.' : ', so capital letters don\'t matter.'));
        }
      } else if (kind === 'elements') {
        name = 'short';
        var els = [];
        ideaCols.forEach(function (x) { cell(x.keys).split(/[^A-Za-z]+/).forEach(function (w) { w = w.toLowerCase(); if (w && !FILLER.test(w) && els.indexOf(w) === -1) els.push(w); }); });
        if (!els.length) { name = 'typed'; auto = false; byHand(); say('has no elements in the Sheet yet, so you grade it by hand.'); }
        else {
          var two = { aluminum: 'aluminum, aluminium', aluminium: 'aluminum, aluminium', sulfur: 'sulfur, sulphur', sulphur: 'sulfur, sulphur', cesium: 'cesium, caesium', caesium: 'cesium, caesium' };
          var eh = ideaCols.length ? cell(ideaCols[0].hint) : '';
          cells['Answer type'] = 'short';
          putIdeas(els.slice(0, 20).map(function (w) { return { keys: two[w] || w, hint: eh || 'Name every element. Look at each capital letter in the formula.' }; }));
          say('was a list of elements; it is One word or number now and looks for ' + (els.length === 1 ? 'that name' : 'all ' + els.length + ' names') + '. An extra element that doesn\'t belong no longer makes it wrong.');
        }
      } else if (kind === 'elementword') {
        name = 'typed'; auto = false; byHand();
        cells.Question += '\nType your word, then the same word spelled with element symbols.';
        say('asked for a word spelled with element symbols. This program can\'t check that by itself, so it is a Written answer you grade by hand.');
      }
      if (extra) cells.Question += '\n' + extra;
      if (cells.Question.length > 3000) say('has a very long question; students see the first 3,000 letters. Move the reading part to its own card.');
      if (hint.length) cells.Hint = hint.join('\n');
      // sentence starters and the word bank: the same two columns here (Writing help)
      if ((kind === 'typed' || kind === 'short') && /^(short)?$/.test(cells['Answer type'] || '')) {
        var st = cell(C.starters).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(String);
        if (st.length) { cells['Sentence starters (one per line)'] = st.join('\n'); saw.starters++; }
        if (cell(C.bank)) { cells['Word bank (commas between)'] = cell(C.bank); saw.bank++; }
      }
      if (auto) cells['Students can check'] = 'x';
      push(cells, name, n, rowNo);
    });

    /* ---- the whole assignment ---- */
    var notes = [], settings = {}, num = function (key, d) { var v = str(set[key]).trim(), x = parseFloat(v); return isNaN(x) ? d : /%$/.test(v) || (x > 1 && /credit/.test(key)) ? x / 100 : x; };
    var yes = function (key) { return /^(true|yes|y|x|on)$/i.test(str(set[key]).trim()); };
    var pc = function (x) { return Math.round(x * 100) + '%'; };
    settings.tsWhen = 'Immediately';   // a Self-Check always showed the grade
    settings.tsLeave = 'Allowed';      // and never watched for other tabs
    if (yes('shuffle question order')) settings.shuffleQuestions = true;
    if (str(set['shuffle answer choices']).trim() && !yes('shuffle answer choices')) settings.trShuffle = false;
    var min = num('minimum characters for green', 25);
    if (min !== 25 && min >= 0) settings.minLength = Math.round(min);
    var intro = str(set.instructions).trim(), oldIntro = /press check|check answer|green|yellow|colors? itself|i'm finished|tries|on the left|light bulb/i.test(intro);
    if (intro && !oldIntro) settings.intro = words(intro);

    notes.push('Grading: in Self-Check, green earned full credit, yellow ' + pc(num('credit for yellow', 0.6)) + ' and red ' + pc(num('credit for red', 0.1)) + ', and ' + pc(num('full credit at', game ? 0.7 : 0.85)) +
      ' right was already full points. Here each question earns the share that is right, and only 100% is full points. A student who turns it in under 95% can fix the ones they missed for full credit.');
    notes.push('Checking: students get the number of checks in Settings (2 unless you change it) on each question, and they are never shown the right answer.' +
      (saw.tries ? ' In Self-Check, some questions had tries that earned less each time.' : ' In Self-Check, they could check as often as they wanted.'));
    if (intro && oldIntro) notes.push('Directions: yours told students how the Self-Check page works, so this one has the usual directions. You can change them in Settings.');
    if (saw.starters) notes.push('Sentence starters came over on ' + plural(saw.starters, 'question') + '. Students open them with Help me write after a wrong answer (you can change when in Settings).');
    if (saw.bank) {
      if (yes('word bank (checked = on)')) settings.wordBank = true;
      var clicks = num('word bank clicks per question', 4);
      if (settings.wordBank && clicks !== 4 && clicks >= 0) settings.wordClicks = Math.round(clicks);
      notes.push('Word banks came over on ' + plural(saw.bank, 'question') + (settings.wordBank ? ' and are on.' : '. They are off, as they were. You can turn them on in Settings.'));
    }
    if (yes('levels with stars')) notes.push('Levels with stars did not come over. The sections are the parts of the assignment here.');

    var sims = [['simulation link', 'simulation button name'], ['simulation 2 link', 'simulation 2 button name']].map(function (s) { return { url: str(set[s[0]]).trim(), name: str(set[s[1]]).trim() }; }).filter(function (s) { return /^https:\/\/[^\s"'<>\\]+$/i.test(s.url); });
    // a video first, else the simulation: it shows in the pane beside the questions
    sims.sort(function (a, b) { return (isVideo(b.url) ? 1 : 0) - (isVideo(a.url) ? 1 : 0); });
    if (sims.length) {
      settings.tsVideo = sims[0].url;
      notes.push('Beside the questions: ' + (isVideo(sims[0].url) ? 'the video' : 'the simulation' + (sims[0].name ? ' (' + sims[0].name + ')' : '')) + ' is on the left, the questions are on the right. Open the preview once to see that it shows.');
      if (sims[1]) notes.push('The second one did not come over: ' + (sims[1].name ? sims[1].name + ', ' : '') + sims[1].url);
    }
    var doc = str(set['article google doc link']).trim(), dm = /^https:\/\/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([\w-]{20,})/.exec(doc);
    if (doc) notes.push('The article did not come over. ' + (dm ? (sims.length
      ? 'Its Google Doc: https://docs.google.com/document/d/' + dm[1] + '/preview (share it with your students, and put the link in the directions).'
      : 'To show it beside the questions: share the Google Doc with your students, then in Settings paste this in Video beside the questions: https://docs.google.com/document/d/' + dm[1] + '/preview')
      : 'Its link was: ' + doc));
    if (saw.timer) notes.push('Timers did not come over; the time is written in words.');
    if (saw.stay) notes.push('Some of the questions that came over may talk about a table, a graph or a game that stays in Self-Check. Read them once before you assign it.');
    if (data.more) notes.push('That Sheet has more than 400 rows; the first 400 were read.');

    var points = num('points possible', 10);
    out.forEach(function (r) { Object.keys(r.cells).forEach(function (h) { if (h !== 'Right choice') r.cells[h] = cellSafe(r.cells[h]); }); });
    return { title: str(data.title).replace(/\s+/g, ' ').trim().slice(0, 150), link: str(data.link), rows: out, settings: settings, points: points > 0 && points <= 1000 ? points : 10,
      total: Math.round(total * 100) / 100, pics: pics, temp: temp, counts: counts, changed: changed, left: left, notes: notes };
  }
  function noTags(t) { return str(t).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); }

  /* ================= the box on My tests ================= */
  var NAMES = { typed: 'written', choice: 'multiple choice', select: 'select all', truefalse: 'true/false', short: 'one word or number', dropdown: 'dropdown', label: 'label a picture', mixed: 'several answers', draw: 'draw' };
  function esc(s) { return str(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Web addresses in our notes, made clickable (after esc)
  function withLinks(t) { return esc(t).replace(/https:\/\/[^\s<>()]+[^\s<>().,]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; }); }
  function dateWords(ms) { try { return new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } }
  function ul(items) { return '<ul class="pear-changes">' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; }

  function open(ctx) {
    ctx = ctx || {};
    var ask = ctx.askNow || ctx.ask, doc = root.document, list = null, busy = false, dead = false, before = doc.activeElement;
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
      show('<h2 id="siHead">Copy from Self-Check</h2><p class="lede">Pick an old Self-Check. Its questions are copied into a new Classwork here. The old Google Sheet and your students\' work in it are not changed.</p>' +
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
    };
    var drawList = function () {
      var box = $('siList'); if (!box) return;
      if (!list) { box.innerHTML = '<p class="faint">Looking in your Google Drive...</p>'; return; }
      var f = lc(($('siFind') || {}).value), hit = list.list.filter(function (a) { return lc(a.name).indexOf(f) !== -1; });
      box.innerHTML = hit.slice(0, 60).map(function (a) {
        return '<button type="button" class="b" data-si="one" data-link="' + esc(a.link) + '" style="display:flex;width:100%;justify-content:space-between;gap:12px;text-align:left;margin:0 0 6px"' + (busy ? ' disabled' : '') + '><span>' + esc(a.name || 'No name') + '</span><span class="faint" style="white-space:nowrap">' + esc(a.changed ? dateWords(a.changed) : '') + '</span></button>';
      }).join('') + (hit.length > 60 ? '<p class="faint">' + (hit.length - 60) + ' more. Type part of the name to find one.</p>' : '') +
        (!hit.length ? '<p class="faint">' + esc(list.note || (list.list.length ? 'No Self-Check has that in its name.' : 'None were found in your Google Drive. Paste the link instead.')) + '</p>' : '');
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
    var conv = null;
    var changedHtml = function () { return ul(conv.changed.map(function (c) { return '<b>Question ' + c.now + '</b>' + (c.now !== c.n ? ' (was ' + c.n + ')' : '') + ' ' + withLinks(c.text); })); };
    var leftHtml = function () { return ul(conv.left.map(function (c) { return '<b>' + (c.n ? 'Question ' + c.n : 'Row ' + c.row) + '</b> "' + esc(c.q) + '": ' + esc(c.text); })); };
    var review = function (c) {
      conv = c;
      var qs = c.rows.filter(function (r) { return r.kind !== 'note'; }).length;
      var kinds = Object.keys(c.counts).filter(function (k) { return k !== 'note'; }).map(function (k) { return c.counts[k] + ' ' + NAMES[k]; }).join(', ');
      if (!qs) {
        show('<h2 id="siHead">' + esc(c.title || 'Self-Check') + '</h2><p class="lede big">None of its questions can be copied yet.</p>' + (c.left.length ? leftHtml() : '') +
          '<div class="dlg-foot"><button class="b" type="button" data-si="back">Pick another one</button><button class="b main" type="button" data-si="close">Close</button></div>');
        return;
      }
      var units = (typeof ctx.units === 'function' ? ctx.units() : ctx.units) || [];
      show('<h2 id="siHead">Copy from Self-Check</h2><p class="lede big"><b>' + esc(c.title || 'Self-Check') + '</b>: ' + plural(qs, 'question') + ' (' + esc(kinds) + ')' +
        (c.counts.note ? ', ' + plural(c.counts.note, 'reading card') : '') + (c.left.length ? '. <b>' + plural(c.left.length, 'question') + (c.left.length === 1 ? ' stays' : ' stay') + ' behind.</b>' : '.') +
        (c.pics.length ? ' ' + plural(c.pics.length, 'picture') + ' will be copied into your Question pictures folder.' : '') + '</p>' +
        '<div class="form-row"><label for="siTitle">Name</label><input id="siTitle" type="text" value="' + esc(c.title) + '" maxlength="150" autofocus></div>' +
        '<div class="form-row"><label for="siUnit">Unit <span class="faint">(optional)</span></label><input id="siUnit" type="text" list="siUnits" placeholder="Like: Forces and motion"><datalist id="siUnits">' + units.map(function (u) { return '<option value="' + esc(u) + '">'; }).join('') + '</datalist></div>' +
        '<p class="lede">It will be labeled Classwork, worth ' + c.points + ' points, and closed. Students can\'t open it until you assign it and open it.</p>' +
        (c.left.length ? '<p class="lede"><b>Not copied</b></p>' + leftHtml() : '') +
        (c.changed.length ? '<p class="lede"><b>Changed on the way in</b></p>' + changedHtml() : '') +
        '<p class="lede"><b>Good to know</b></p>' + ul(c.notes.map(withLinks)) +
        '<p id="siSay" class="gf-tip" aria-live="polite"></p><div class="dlg-foot"><button class="b" type="button" data-si="back">Back</button><button class="b" type="button" data-si="close">Cancel</button><button class="b main" type="button" data-si="make">Make the Classwork</button></div>');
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
      var h = '<h2 id="siHead">Copied ' + plural(r.added, 'question') + '</h2><p class="lede big">' + esc(t) + ' is in My tests, ' + (r.closed ? 'closed' : 'not assigned yet') + '. Students can\'t see it until you assign it' + (r.closed ? ' and open it' : '') + '.</p>';
      if (r.err) h += '<div class="warn">Not everything came over: ' + esc(r.err) + ' The questions that did are on the Questions tab. To try again, delete this one and copy it again.</div>';
      if (r.setErr) h += '<div class="warn">Its settings didn\'t save: ' + esc(r.setErr) + ' Look at the Settings tab before you assign it.</div>';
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
    layer.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || busy) return;
      if (e.target.id === 'siLink') { e.preventDefault(); read(e.target.value.trim()); }
      if (e.target.id === 'siTitle' || e.target.id === 'siUnit') { e.preventDefault(); go(); }
    });
    if (!ask) { show('<h2 id="siHead">Copy from Self-Check</h2><p class="lede big">This part of the page didn\'t load. Reload the page, then try again.</p><div class="dlg-foot"><button class="b main" type="button" data-si="close">Close</button></div>'); return; }
    pick();
  }

  // Makes the Classwork: closed first, then its settings, pictures and questions. Never fails: answers
  // { id, added, closed, shared, err (questions), setErr, lost (pictures left out), old (pictures still at their old link) }.
  function make(ask, conv, title, unit, say, problem) {
    var r = { id: '', added: 0, closed: false, shared: true, err: '', setErr: '', lost: 0, old: 0 }, got = {};
    // one request: its answer, or a failure for anything but ok
    var send = function (action, data) { return Promise.resolve(ask(action, data)).then(function (x) { if (!x || !x.ok) throw x; return x; }); };
    var chunks = function (list, size, one) { var at = 0, next = function () { if (at >= list.length) return null; var part = list.slice(at, at + size); at += part.length; return one(part, at).then(next); }; return Promise.resolve().then(next); };
    say('Making the Classwork...');
    return send('checkMake', { title: title, kind: 'Assessment', type: 'Classwork', group: unit, periods: 'Test' }).then(function (x) {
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
    }).then(function () { return r; }, function (x) { r.err = problem(x); return r; });
  }

  root.SC_IMPORT = { convert: convert, open: open, make: make };
})(typeof window !== 'undefined' ? window : globalThis);

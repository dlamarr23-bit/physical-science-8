/* THE EDITOR FOR THE OLD GOOGLE SHEETS (2026-12-23, Donny: "I want ... to open the editor for every assignment"). Review Games, Video Checks, Live
   Lessons and the Escape Room keep their own page and Sheet; this changes their questions (server: apps-script/SelfCheckLinked.gs, which says what
   may change once students answered). It shows for #sheet/<Google Sheet id>, beside the page of the new assignments (index.html makes both).
   Made to look like that one's question editor (question-editor.css); what only this one has is in sheet-editor.css (.se-).
   A question here is { u: its own name on this page, row, cells: what the Sheet holds, now: what is typed, at, done: students who answered it, fixed }.
   A Live Lesson's slide holds a mark in cells and now instead. Every request waits for the one before it, since adding or deleting moves the rows. */
(function () {
  'use strict';
  var RE = /^#sheet\/([\w-]{20,80})(?:\/[\w%.~\/-]*)?$/;
  var KIND = { game: 'Review Game', video: 'Video Check', live: 'Live Lesson', escape: 'Escape Room' };
  var MARKS = [['choice', 'Choice'], ['poll', 'Poll (no right answer)'], ['text', 'Write words'], ['number', 'Type a number'], ['draw', 'Draw'], ['drag', 'Drag things onto the slide'], ['answer', 'Answer slide'], ['none', 'No question']];
  var SHAPES = [['dot', 'Dot'], ['star', 'Star'], ['check', 'Check mark'], ['x', 'X'], ['arrow', 'Arrow'], ['word', 'Word label']];
  var COLORS = [['#d62828', 'Red'], ['#1d4ed8', 'Blue'], ['#1f9d55', 'Green'], ['#111111', 'Black'], ['#e0a100', 'Gold']];
  var I = {
    ok: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    pic: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H5V5h14v14zm-5-7-3 3.72L9 13l-3 4h12l-4-5z"/></svg>',
    grip: '<svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true"><g fill="currentColor"><circle cx="6" cy="3" r="1.5"/><circle cx="12" cy="3" r="1.5"/><circle cx="18" cy="3" r="1.5"/><circle cx="6" cy="9" r="1.5"/><circle cx="12" cy="9" r="1.5"/><circle cx="18" cy="9" r="1.5"/></g></svg>'
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var J = JSON.stringify, copy = function (x) { return JSON.parse(J(x)); }, same = function (a, b) { return String(a == null ? '' : a).replace(/\r\n/g, '\n').trim() === String(b == null ? '' : b).replace(/\r\n/g, '\n').trim(); };
  var many = function (n, one, more) { return n + ' ' + (n === 1 ? one : more || one + 's'); };
  var letter = function (i) { return String.fromCharCode(65 + i); };

  // o: { box: where it goes, ask(action, data), problem(answer), pic: { shrink, pick, src }, IN }. inside: part of an assignment's own page (assignments-lesson.js: a Live
  // Lesson made on the site): no name and links on top, and open(id) says which one, not the address.
  // views: how each slide looks to the class (test/assets/lesson-views.js), in the place of its picture. They stay as they are when a card is drawn again
  window.SHEET_EDITOR = function (o) {
    var box = o.box, html = document.documentElement, V = o.views || null;
    var id = '', d = null, rows = [], open = '', find = '', undos = [], names = 0, say = { t: '', bad: false }, line = Promise.resolve(), busy = 0, timer = 0, wait = 0, pics = {}, asked = {}, burst = null, vid = { u: '', t: 0 };
    var going = {}, drawing = false, stale = false, drafts = {};   // going: adding, moving or deleting that isn't done yet. drafts: what wasn't saved when he left a Sheet
    var CLASH = 'This question was changed in the Google Sheet after you opened it here, so your change was not saved over it.';

    /* ---------- the kinds: reading a question ---------- */
    var isLive = function () { return d.kind === 'live'; };
    var byU = function (u) { return rows.filter(function (r) { return r.u === u; })[0] || null; };
    function col(k) { return d.cols.indexOf(k) !== -1; }
    function choiceCols() { return d.cols.filter(function (c) { return /^c\d$/.test(c); }).map(function (c) { return +c.slice(1); }).sort(); }
    // A review game's choices: [{ c: column, v, ok }] with something in them, and the empty lines of the open question
    function gameChoices(cells, blanks) {
      var cols = choiceCols().filter(function (c) { return String(cells['c' + c] || '').trim() || (blanks || []).indexOf(c) !== -1; }), right = [];
      String(cells.right || '').toUpperCase().split(/[\s,;&+]+|\band\b/i).forEach(function (p) { right.push(/^\d+$/.test(p) ? +p : /^[A-F]$/.test(p) ? p.charCodeAt(0) - 64 : 0); });
      return cols.map(function (c) { return { c: c, v: cells['c' + c] || '', ok: right.indexOf(c) !== -1 }; });
    }
    function videoLines(cells) {
      var l = String(cells.choices || '').split(/\r?\n/);
      if (l.length === 1 && l[0].indexOf('|') !== -1) l = l[0].split('|');
      return l.map(function (x) { x = x.trim(); return { v: x.replace(/^\*/, '').trim(), ok: x.charAt(0) === '*' }; });
    }
    function videoType(cells) {
      var t = String(cells.type || '').trim().toLowerCase();
      return /^(mc|multiple|choice|m$|checkbox)/.test(t) ? 'mc' : /^(note|n$|info|message|pause)/.test(t) ? 'note' : /^(open|o$|short|text|written|free|typed)/.test(t) ? 'open' : videoLines(cells).some(function (x) { return x.v; }) ? 'mc' : 'open';
    }
    function time(v) {   // the Pause at cell as m:ss; ~ in front: Google turned it into a time of day
      v = String(v || '').trim();
      var m = /^~(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i.exec(v);
      if (!m) return v.replace(/^~/, '');
      var h = +m[1]; if (/pm/i.test(m[4]) && h < 12) h += 12; if (/am/i.test(m[4]) && h === 12) h = 0;
      return +(m[3] || 0) ? h + ':' + m[2] + ':' + m[3] : h + ':' + m[2];
    }
    function secs(v) { var p = time(v).split(':'); if (!time(v) || p.some(function (x) { return !/^\d+(\.\d+)?$/.test(x); })) return null; return p.reduce(function (a, x) { return a * 60 + Number(x); }, 0); }
    function mss(s) { s = Math.max(0, Math.floor(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = ('0' + s % 60).slice(-2); return h ? h + ':' + ('0' + m).slice(-2) + ':' + x : m + ':' + x; }
    function ideas(cells, w) { var n = 0; for (var i = 1; i <= 20; i++) if (String(cells[w + i + 'h'] || cells[w + i + 'k'] || '').trim()) n = i; return n; }
    function ideaRoom(w) { var n = 0; for (var i = 1; i <= 20; i++) if (col(w + i + 'k')) n = i; return n; }
    // What is still missing before students can use it: '' = nothing
    function missing(r) {
      var c = r.now, l;
      if (isLive()) {
        if ((c.t === 'choice' || c.t === 'poll') && c.o.filter(function (x) { return x.trim(); }).length < 2) return 'type at least two choices';
        if (c.o && (gaps(c.o) || (r.done && c.o.filter(function (x) { return x.trim(); }).length < (r.cells.o || []).length))) return 'type something in every choice';
        if (c.t === 'choice' && c.r && !c.c.some(function (i) { return String(c.o[i] || '').trim(); })) return 'mark the right choice';
        if (c.t === 'number' && c.a.some(function (x) { return x.trim() && !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(x.replace(/,/g, '').trim()); })) return 'the right answer has to be a number';
        if (c.t === 'answer' && !c.f) return 'pick the question it answers';
        return '';
      }
      if (!String(c.q || '').trim()) return 'type the question';
      if (d.kind === 'game') {
        l = gameChoices(c, r.blanks);
        if (r.done && l.some(function (x) { return !x.v.trim() && String(r.cells['c' + x.c] || '').trim(); })) return 'type something in every choice';
        if (l.filter(function (x) { return x.v.trim(); }).length < 2) return 'type at least two choices';
        if (!l.some(function (x) { return x.ok && x.v.trim(); })) return 'click the check beside the right choice';
      }
      if (d.kind === 'video') {
        if (String(c.at || '').trim() && (secs(c.at) == null || (!same(c.at, r.cells.at) && !/^\s*(\d{1,2}:)?\d{1,3}:\d{2}\s*$/.test(c.at)))) return 'type the time as minutes and seconds, like 1:05';
        if (videoType(c) === 'mc') {
          l = videoLines(c).filter(function (x) { return x.v; });
          if (r.done && (l.length < videoLines(r.cells).filter(function (x) { return x.v; }).length || gaps(videoLines(c).map(function (x) { return x.v; })) > gaps(videoLines(r.cells).map(function (x) { return x.v; })))) return 'type something in every choice';
          if (l.length < 2) return 'type at least two choices';
          if (!l.some(function (x) { return x.ok; })) return 'click the check beside the right choice';
        }
      }
      if (String(c.points || '').trim() && !/^\d{1,4}(\.\d+)?$/.test(String(c.points).trim())) return 'points have to be a number';
      if (String(c.sentences || '').trim() && !/^\d{1,2}$/.test(String(c.sentences).trim())) return 'sentences have to be a number';
      return '';
    }
    // Empty choices with a typed one after them
    function gaps(l) { var n = 0, g = 0; l.forEach(function (x) { if (String(x || '').trim()) { g += n; n = 0; } else n++; }); return g; }
    // Is it in the review game, the way the game's own code decides
    function inGame(c) { var l = gameChoices(c).filter(function (x) { return x.v.trim(); }); return !!String(c.q || '').trim() && l.length > 1 && l.some(function (x) { return x.ok; }); }
    // The number students see: a review game's left out questions and a Video Check's notes have none
    function number() {
      var n = 0;
      rows.forEach(function (r) {
        r.n = isLive() ? r.slide : (d.kind === 'game' && !r.isNew && !inGame(r.cells)) || (d.kind === 'video' && videoType(r.now) === 'note') ? 0 : ++n;
      });
    }
    function changed(r) {   // the boxes that differ from the Sheet
      if (isLive()) return J(r.now) === J(r.cells) || J(r.now) === r.okd ? null : { mark: 1 };   // okd: what was typed when the lesson took it (it tidies: blanks go)
      var set = {}, any = false;
      Object.keys(r.now).forEach(function (k) { if (!same(r.now[k], r.cells[k])) { set[k] = r.now[k]; any = true; } });
      return any || r.isNew ? set : null;
    }
    // How far the list is held still by students' answers: the last question nobody may delete, move or put something before
    function held(r) { return d.kind === 'escape' || (r.at !== -1 && r.at <= d.last) || rows.slice(rows.indexOf(r)).some(function (x) { return !x.isNew && x.at !== -1 && x.at <= d.last; }); }

    /* ---------- drawing ---------- */
    function picSrc(v) { return /^\//.test(v) ? v : o.pic.src(v, 700); }
    function isPic(v) { return /^(https:\/\/|\/assets\/__drive\/)\S+$/.test(String(v || '').trim()) && !/["'<>\\]/.test(v); }
    function img(v, cls) { return '<img loading="lazy"' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(picSrc(v)) + '" data-link="' + esc(v) + '" alt="Picture">'; }
    function area(k, v, ph, more, cls) { return '<textarea class="qe-in box ' + (cls || '') + '" rows="1" data-k="' + k + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(ph || k) + '"' + (more || '') + '>' + esc(v) + '</textarea>'; }
    function field(r, k, ph, cls) { return r.fixed[k] ? '<div class="qe-soft">' + esc(r.now[k]) + '<br><small>A formula or a picture inside the cell. Change it in the Google Sheet.</small></div>' : area(k, r.now[k], ph, '', cls); }
    function sub(t, more) { return '<div class="qe-sub">' + t + (more ? ' <span>' + more + '</span>' : '') + '</div>'; }
    function plain(k) { return !/\+|@|#|\^|^\s*NOT\s/.test(String(k || '')); }
    function terms(k) { return String(k || '').split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(String); }

    function choicesClosed(l) {
      return '<div class="qe-chs" style="--c:' + (l.some(function (x) { return x.v.length > 46; }) ? 1 : 2) + '">' + l.map(function (x, i) {
        return '<div class="qe-ch' + (x.ok ? ' right' : '') + '"><span class="qe-lt">' + letter(i) + '</span><span class="qe-ct">' + (isPic(x.v) ? img(x.v) : esc(x.v)) + '</span>' + (x.ok ? '<span class="qe-okm" title="Right answer">' + I.ok + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    function choicesOpen(r, l, room, pictures) {
      var h = '<div class="qe-lns">' + l.map(function (x, i) {
        var pic = pictures && isPic(x.v), stay = r.done && x.old, fixed = pictures && r.fixed['c' + x.c];
        return '<div class="qe-ln' + (x.ok ? ' right' : '') + '"><button type="button" class="qe-ok' + (x.ok ? ' on' : '') + '" data-act="right" data-i="' + i + '" aria-pressed="' + !!x.ok + '" title="' + (x.ok ? 'A right answer. Click to take that back' : 'Click if this is a right answer') + '" aria-label="Choice ' + letter(i) + ' is right">' + I.ok + '</button><span class="qe-lt">' + letter(i) + '</span>' +
          (fixed ? '<span class="qe-lb qe-fix">' + esc(x.v) + ' (change it in the Google Sheet)</span>' : pic ? '<div class="qe-lb"><span class="qe-lpicw">' + img(x.v) + '</span></div>' : '<textarea class="qe-in qe-lb" rows="1" data-ch="' + i + '" placeholder="Type a choice" aria-label="Choice ' + letter(i) + '">' + esc(x.v) + '</textarea>') +
          (pictures && !fixed ? '<button type="button" class="qe-ib" data-act="chpic" data-i="' + i + '" title="' + (pic ? 'Change the picture' : 'Use a picture as this choice') + '" aria-label="Picture for choice ' + letter(i) + '">' + I.pic + '</button>' : '') +
          (stay || l.length < 3 ? '' : '<button type="button" class="qe-x" data-act="chdel" data-i="' + i + '" title="Take this choice out" aria-label="Take out choice ' + letter(i) + '">×</button>') + '</div>';
      }).join('') + '</div>';
      if (room) h += '<button type="button" class="qe-plus" data-act="chadd">+ Add a choice</button>';
      if (r.done) h += '<p class="qe-tip">' + many(r.done, 'student') + ' answered this one, so its choices keep their places: reword them, or add one at the end.</p>';
      return h;
    }
    function gameList(r) {
      return gameChoices(r.now, r.blanks).map(function (x) { x.old = !!String(r.cells['c' + x.c] || '').trim(); return x; });
    }
    function videoList(r) {
      var was = r.isNew ? 0 : videoLines(r.cells).filter(function (x) { return x.v; }).length, l = videoLines(r.now);
      while (l.length < 2) l.push({ v: '', ok: false });
      l.forEach(function (x, i) { x.old = i < was; });
      return l;
    }
    function picture(r) {
      if (!col('img')) return '';
      var v = String(r.now.img || '').trim();
      if (r.fixed.img) return '<div class="qe-soft">This picture is inside the cell of the Google Sheet. Change it there.</div>';
      if (!v) return '<button type="button" class="qe-tb se-addpic" data-act="pic">' + I.pic + ' Add a picture</button><small class="se-hint">or paste one, or drop it here</small>';
      return '<div class="qe-pic">' + (isPic(v) ? img(v) : '<div class="qe-soft">' + esc(v) + '</div>') + '<div class="qe-pict"><button type="button" class="qe-tb" data-act="pic">Change</button><button type="button" class="qe-tb" data-act="picdel">Remove</button></div></div>' + (col('cap') ? area('cap', r.now.cap, 'Words under the picture (optional)', '', 'cap') : '');
    }
    function keys(r, k, ph) {
      var v = String(r.now[k] || '');
      if (!plain(v) || r.asText === k) return area(k, v, 'Key words') + '<p class="qe-tip">Commas: any one of these words. <b>+</b> means the answer needs this too. NOT in capitals: these words can\'t be there.' + (d.kind === 'escape' ? ' @2of: at least two of them.' : '') + '</p>';
      return '<div class="qe-chips" data-chips="' + k + '">' + terms(v).map(function (x, i) { return '<span class="qe-chip">' + esc(x) + '<button type="button" data-act="kdel" data-i="' + i + '" data-key="' + k + '" aria-label="Take out ' + esc(x) + '">×</button></span>'; }).join('') +
        '<input type="text" data-kin="' + k + '" placeholder="' + (ph || '+ word, then Enter') + '" aria-label="Add a key word"></div>';
    }
    function ideasOpen(r, w) {
      var room = ideaRoom(w), n = Math.min(room, Math.max(ideas(r.now, w) + (r.more && r.more[w] || 0), w === 'i' ? 1 : 0)), boxes = d.kind === 'escape' && String(r.now.boxes || '').split(/[;\n]/).filter(function (x) { return x.trim(); }), h = '';
      if (!room) return '';
      h += w === 'i' ? sub('What earns credit', boxes && boxes.length ? 'one for each box on the picture' : 'the answer needs one word from each') : n ? sub('Wrong ideas to catch', 'an answer with one of these gets the hint') : '';
      for (var i = 1; i <= n; i++) {
        var label = w === 'i' ? (boxes && boxes[i - 1] ? 'Box ' + i + ': ' + esc(boxes[i - 1].replace(/:[^:]*$/, '').trim()) : 'Part ' + i) : 'Wrong idea ' + i;
        h += '<div class="qe-part' + (w === 'm' ? ' bad' : '') + '"><div class="qe-parth"><b>' + label + '</b>' + (plain(r.now[w + i + 'k']) && r.asText !== w + i + 'k' ? '<button type="button" class="b link sm" data-act="astext" data-key="' + w + i + 'k">Type it as text</button>' : '') + '</div>' + keys(r, w + i + 'k') +
          '<label class="se-lab">' + (w === 'i' ? 'Hint when it is missing' : 'What students read') + '</label>' + area(w + i + 'h', r.now[w + i + 'h'], w === 'i' ? 'What to think about, without the answer' : 'What to think about') + '</div>';
      }
      if (n < room) h += '<button type="button" class="qe-plus" data-act="idea" data-w="' + w + '">' + (w === 'i' ? '+ Add a part' : '+ Catch a wrong idea') + '</button>';
      return h;
    }
    function youtube(u) { var m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/))([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; }
    function spot(r) {   // the video, beside the pause time
      var u = d.video.link, y = youtube(u), s = secs(r.now.at) || 0;
      if (vid.u !== r.u) return y || /^https:\/\/\S+\.(mp4|webm)(\?|$)/i.test(u) ? '<button type="button" class="qe-tb" data-act="spot">See this spot in the video</button>' : u ? '<a class="qe-tb" target="_blank" rel="noopener" href="' + esc(u) + '">Open the video</a>' : '';
      return y ? '<iframe class="se-vid" src="https://www.youtube-nocookie.com/embed/' + y + '?start=' + Math.max(0, s - 5) + '" title="The video" allow="encrypted-media" allowfullscreen></iframe>'
        : '<div class="se-vidw"><video class="se-vid" controls preload="metadata" src="' + esc(u) + '#t=' + s + '"></video><button type="button" class="qe-tb" data-act="usetime">Pause where the video is now</button></div>';
    }
    function top(r, right) {
      var q = isLive() ? '<div class="qe-qt">' + (esc(r.words) || '<span class="qe-ph">(no words on this slide)</span>') + '</div>' : '<div class="qe-qcol">' + field(r, 'q', videoType(r.now) === 'note' && d.kind === 'video' ? 'Type what students read' : 'Type the question', 'se-q') + '</div>';
      return '<div class="qe-head"><b class="qe-n">' + (r.n || '•') + '</b>' + q + (right || '') + '</div>';
    }
    function pointsBox(r) { return col('points') ? '<label class="qe-ptsin"><input type="text" inputmode="decimal" data-k="points" value="' + esc(r.now.points) + '" placeholder="1" aria-label="Points">' + (String(r.now.points || '1').trim() === '1' ? 'point' : 'points') + '</label>' : ''; }

    function markOpen(r) {
      var m = r.now, h = '<label class="se-lab" for="seKind">What students do on this slide</label><select id="seKind" class="field" data-mk="t"' + (r.done ? ' disabled' : '') + '>' + MARKS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === m.t ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>';
      if (m.t === 'choice' || m.t === 'poll') {
        var was = r.cells.o ? r.cells.o.length : 0, most = m.t === 'choice' ? 6 : 10;
        h += sub('Choices', m.t === 'choice' ? 'click the check beside each right one' : '') + '<div class="qe-lns">' + m.o.map(function (x, i) {
          var ok = m.t === 'choice' && m.c.indexOf(i) !== -1;
          return '<div class="qe-ln' + (ok ? ' right' : '') + '">' + (m.t === 'choice' ? '<button type="button" class="qe-ok' + (ok ? ' on' : '') + '" data-act="right" data-i="' + i + '" aria-pressed="' + ok + '" aria-label="Choice ' + letter(i) + ' is right">' + I.ok + '</button>' : '') + '<span class="qe-lt">' + letter(i) + '</span><input class="qe-in qe-lb" type="text" maxlength="120" data-ch="' + i + '" value="' + esc(x) + '" placeholder="Type a choice" aria-label="Choice ' + letter(i) + '">' +
            (m.o.length < 3 || (r.done && i < was) ? '' : '<button type="button" class="qe-x" data-act="chdel" data-i="' + i + '" aria-label="Take out choice ' + letter(i) + '">×</button>') + '</div>';
        }).join('') + '</div>' + (m.o.length < most ? '<button type="button" class="qe-plus" data-act="chadd">+ Add a choice</button>' : '');
        h += tick('m', m.m, 'Students can pick more than one') + (m.t === 'choice' ? tick('r', m.r, m.m ? 'Only all the right choices together count for points' : 'Only the right choice counts for points') : '');
      }
      if (m.t === 'text') h += '<div class="qe-row"><label class="qe-ptsin">At least <input type="number" min="1" max="60" data-mk="w" value="' + m.w + '" aria-label="Words needed"> words</label></div>' + sub('Sentence starters', 'one on each line, up to 6') + '<textarea class="qe-in box" rows="2" data-mk="st" placeholder="Like: I think that" aria-label="Sentence starters">' + esc(m.st.join('\n')) + '</textarea>';
      if (m.t === 'number') h += sub('Right answers', 'one on each line. Leave it empty if any number is fine') + '<textarea class="qe-in box" rows="1" data-mk="a" placeholder="Like: 15" aria-label="Right answers">' + esc(m.a.join('\n')) + '</textarea>' + tick('r', m.r, 'Only a right number counts for points');
      if (m.t === 'draw') h += '<div class="qe-row"><label class="qe-ptsin">At least <input type="number" min="1" max="30" data-mk="k" value="' + m.k + '" aria-label="Marks needed"> marks with the pen</label></div>';
      if (m.t === 'drag') {
        h += sub('Things to drag') + '<div class="qe-lns">' + m.i.map(function (x, i) {
          return '<div class="qe-ln"><select class="field" data-dg="s" data-i="' + i + '" aria-label="What it is">' + SHAPES.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === x.s ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select><select class="field" data-dg="c" data-i="' + i + '" aria-label="Color">' + (COLORS.some(function (c) { return c[0] === x.c; }) ? COLORS : COLORS.concat([[x.c, 'Its own color']])).map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === x.c ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>' +
            (x.s === 'word' ? '<input class="qe-in qe-lb" type="text" maxlength="24" data-dg="w" data-i="' + i + '" value="' + esc(x.w) + '" placeholder="The word on it" aria-label="The word on it">' : '<span class="qe-lb"></span>') +
            (m.i.length < 2 || (r.done && r.cells.i && i < r.cells.i.length) ? '' : '<button type="button" class="qe-x" data-act="chdel" data-i="' + i + '" aria-label="Take it out">×</button>') + '</div>';
        }).join('') + '</div>' + (m.i.length < 10 ? '<button type="button" class="qe-plus" data-act="chadd">+ Add one more</button>' : '');
      }
      if (m.t === 'answer') h += '<label class="se-lab" for="seFor">The question it answers</label><select id="seFor" class="field" data-mk="f"><option value="">Pick a slide</option>' + rows.filter(function (x) { return /^(text|number|choice|poll|draw|drag)$/.test(x.now.t); }).map(function (x) { return '<option value="' + esc(x.u) + '"' + (x.u === m.f ? ' selected' : '') + '>Slide ' + x.slide + ': ' + esc(x.words.slice(0, 60)) + '</option>'; }).join('') + '</select>';
      if (r.done) h += '<p class="qe-tip">' + many(r.done, 'student') + ' answered this slide, so it keeps its kind, and its choices keep their places.</p>';
      return h;
    }
    function tick(k, on, t) { return '<div><label class="qe-chk"><input type="checkbox" data-mk="' + k + '"' + (on ? ' checked' : '') + '> ' + t + '</label></div>'; }
    function markClosed(m) {
      if (m.t === 'choice' || m.t === 'poll') return choicesClosed(m.o.map(function (x, i) { return { v: x, ok: m.t === 'choice' && m.c.indexOf(i) !== -1 }; })) + (m.m ? '<p class="se-say">Students can pick more than one</p>' : '');
      return '<p class="se-say"><b>' + MARKS.filter(function (x) { return x[0] === m.t; })[0][1] + '</b> ' + (m.t === 'text' ? 'At least ' + many(m.w, 'word') + (m.st.length ? '. Starters: ' + esc(m.st.join(' / ')) : '') : m.t === 'number' ? (m.a.length ? 'Right answer: ' + esc(m.a.join(' or ')) : 'Any number') : m.t === 'draw' ? 'At least ' + many(m.k, 'mark') + ' with the pen' : m.t === 'drag' ? m.i.map(function (x) { return x.s === 'word' ? '"' + esc(x.w) + '"' : x.s; }).join(', ') : m.t === 'answer' && byU(m.f) ? 'for slide ' + byU(m.f).slide : '') + '</p>';
    }
    function slidePic(r) { return V ? '' : r.pic ? '<div class="se-slide" data-slide="' + esc(r.u) + '">' + (pics[r.u] ? '<img src="' + pics[r.u] + '" alt="Slide ' + r.slide + '"' + (r.cut ? ' style="clip-path:inset(0 0 ' + Math.round(r.cut * 100) + '% 0)"' : '') + '>' : '<span>Slide ' + r.slide + '</span>') + '</div>' : ''; }

    function note(r) {   // what is wrong with it, under the question
      var why = missing(r), h = '';
      if (r.dropping) return '<div class="qe-prob"><span>Deleting this one...</span></div>';
      if (r.clash) return '<div class="qe-prob"><b>!</b><span>' + esc(r.clash) + '</span><button type="button" class="qe-tb" data-act="mine">Keep what I typed here</button><button type="button" class="qe-tb" data-act="theirs">Use what the Sheet has</button></div>';
      if (r.refused) return '<div class="qe-prob"><b>!</b><span>Not saved. ' + esc(r.refused) + '</span><button type="button" class="qe-tb" data-act="theirs">Put it back as it was</button></div>';
      if (why && (changed(r) || r.isNew)) h = 'Not saved yet: ' + why + '.';
      else if (why) h = d.kind === 'game' && !inGame(r.cells) ? 'Students don\'t see this question: ' + why + '.' : 'To fix: ' + why + '.';
      else if (d.kind === 'video' && !r.isNew) {
        var i = rows.indexOf(r), t = secs(r.now.at), before = rows.slice(0, i).some(function (x) { var s = secs(x.now.at); return (s == null ? 1e9 : s) > (t == null ? 1e9 : t); });
        if (before) return '<div class="qe-prob"><b>!</b><span>This one comes earlier in the video than a question above it, so the numbers don\'t follow the video.</span>' + (d.last < 0 ? '<button type="button" class="qe-tb" data-act="order">Put it in time order</button>' : '') + '</div>';
      }
      return h ? '<div class="qe-prob"><b>!</b><span>' + h + '</span></div>' : '';
    }
    function foot(r) {
      var h = '<div class="qe-foot">', i = rows.indexOf(r);
      if (!isLive() && d.kind !== 'escape') {
        h += '<button type="button" class="qe-tb" data-act="dup">Duplicate</button>';
        if (!held(r) && !r.isNew) h += '<button type="button" class="qe-tb" data-act="up"' + (i && !held(rows[i - 1]) ? '' : ' disabled') + '>Move up</button><button type="button" class="qe-tb" data-act="down"' + (i < rows.length - 1 && !rows[i + 1].isNew ? '' : ' disabled') + '>Move down</button>';
        if (d.kind === 'game' && col('section') && r.now.section === '') h += '<button type="button" class="qe-tb" data-act="part">Start a section here</button>';
        h += '<i></i>' + (held(r) ? '<span class="se-stay">Can\'t be moved or deleted: students answered</span>' : '<button type="button" class="qe-tb se-del" data-act="del">Delete</button>');
      } else h += (isLive() && d.deck ? '<a class="qe-tb" target="_blank" rel="noopener" href="' + esc(d.deck) + '#slide=id.' + esc(r.u) + '">Open this slide in Google Slides</a>' : '') + '<i></i>';
      return h + '<button type="button" class="b main sm" data-act="close">Done</button></div>';
    }
    function closedCard(r) {
      var c = r.now, h = '', k, l;
      if (isLive()) return '<div class="se-sl">' + slidePic(r) + '<div><div class="qe-head"><b class="qe-n">' + r.slide + '</b><div class="qe-qt">' + (esc(r.words) || '<span class="qe-ph">(no words on this slide)</span>') + '</div></div>' + markClosed(c) + '<div class="se-note">' + note(r) + '</div></div></div>';
      h = '<div class="qe-head"><b class="qe-n">' + (r.n || '•') + '</b><div class="qe-qt se-pre">' + (esc(c.q) || '<span class="qe-ph">(no question yet)</span>') + '</div>' + (d.kind === 'video' ? '<span class="qe-pts">' + (videoType(c) === 'note' ? 'Note, ' : '') + (time(c.at) ? 'at ' + esc(time(c.at)) : 'after the video') + '</span>' : col('points') && String(c.points || '1').trim() !== '1' ? '<span class="qe-pts">' + esc(c.points) + ' points</span>' : '') + '</div>';
      if (d.kind === 'game') k = choicesClosed(gameChoices(c).filter(function (x) { return x.v.trim(); })) + (c.explain ? '<div class="qe-fbls"><div class="qe-fbl can"><b>Explanation</b><span>' + esc(c.explain) + '</span></div></div>' : '');
      else if (d.kind === 'video' && videoType(c) === 'mc') k = choicesClosed(videoLines(c).filter(function (x) { return x.v; })) + (c.hint ? '<div class="qe-fbls"><div class="qe-fbl hi"><b>Hint when wrong</b><span>' + esc(c.hint) + '</span></div></div>' : '');
      else if (d.kind === 'video' && videoType(c) === 'note') k = '';
      else {
        k = ''; l = ideas(c, 'i');
        for (var i = 1; i <= l; i++) if (c['i' + i + 'k']) k += '<div class="se-key"><b>' + (/\S/.test(c.boxes || '') ? 'Box ' : 'Part ') + i + '</b><span class="qe-kws">' + (plain(c['i' + i + 'k']) ? terms(c['i' + i + 'k']) : [c['i' + i + 'k']]).map(function (x) { return '<span class="qe-kw">' + esc(x) + '</span>'; }).join('') + '</span></div>';
        if (!k) k = '<p class="qe-tip">No key words: any answer that is long enough counts.</p>';
      }
      h += '<div class="qe-mid' + (isPic(c.img) ? ' has' : '') + '" style="--s:36fr;--a:64fr">' + (isPic(c.img) ? '<div class="qe-sidecol"><figure class="qe-fig">' + img(c.img) + (c.cap ? '<figcaption>' + esc(c.cap) + '</figcaption>' : '') + '</figure></div>' : '') + '<div class="qe-anscol">' + k + '</div></div>';
      return h + '<div class="se-note">' + note(r) + '</div>';
    }
    function openCard(r) {
      var c = r.now, h = '', ans = '', ty;
      if (isLive()) return '<div class="se-sl open">' + slidePic(r) + '<div>' + top(r) + markOpen(r) + '<div class="se-note">' + note(r) + '</div></div></div>' + foot(r);
      if (d.kind === 'video') {
        ty = videoType(c);
        h = top(r) + '<div class="qe-row se-when"><label class="qe-ptsin">Pause at <input type="text" data-k="at" value="' + esc(time(c.at)) + '" placeholder="1:05" aria-label="Pause at, minutes and seconds"></label><small>' + 'Leave it empty to ask after the video ends.</small><select class="field" data-k="type" aria-label="Kind of question"' + (r.done ? ' disabled' : '') + '>' + [['mc', 'Multiple choice'], ['open', 'Open-ended'], ['note', 'Note']].map(function (x) { return '<option' + (x[0] === ty ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div><div class="se-spot">' + spot(r) + '</div>';
        ans = ty === 'mc' ? sub('Choices', 'click the check beside each right one') + choicesOpen(r, videoList(r), true, false) + (col('hint') ? sub('Hint when the answer is wrong') + field(r, 'hint', 'What to watch again, without the answer') : '')
          : ty === 'open' ? ideasOpen(r, 'i') : '<p class="qe-tip">The video stops and shows these words. Students click to go on.</p>';
      } else if (d.kind === 'game') {
        h = top(r, pointsBox(r));
        var l = gameList(r), free = choiceCols();
        ans = sub('Choices', 'click the check beside each right one. More than one = pick all that are right') + choicesOpen(r, l, l.length < free.length && (!r.done || l[l.length - 1].c < free[free.length - 1]), true) + (col('explain') ? sub('Explanation', 'students read it after they answer') + field(r, 'explain', 'Why that is the right answer') : '');
      } else {
        h = top(r, pointsBox(r));
        ans = ideasOpen(r, 'i') + '<div class="qe-row se-rules">' + (col('sentences') ? '<label class="qe-ptsin">At least <input type="text" inputmode="numeric" data-k="sentences" value="' + esc(c.sentences) + '" placeholder="0" aria-label="Sentences needed"> sentences</label>' : '') + (col('short') ? '<label class="qe-chk"><input type="checkbox" data-k="short"' + (/^(x|yes|y|true|1)$/i.test(c.short) ? ' checked' : '') + '> A short answer is fine</label>' : '') + '</div>' + ideasOpen(r, 'm');
        if (c.boxes) ans += '<p class="qe-tip">Where the boxes sit on the picture is set in the Google Sheet (Boxes on picture).</p>';
        if (c.type || c.table) ans += '<p class="qe-tip">Its answer type is "' + esc(c.type || 'table') + '". That is changed in the Google Sheet.</p>';
      }
      h += '<div class="qe-mid has" style="--s:34fr;--a:66fr"><div class="qe-sidecol">' + picture(r) + '</div><div class="qe-anscol">' + ans + '</div></div>';
      return h + '<div class="se-note">' + note(r) + '</div>' + foot(r);
    }
    function cardHtml(r) {
      var on = r.u === open, strip = !isLive() && (r.now.section || (on && r.part)) ? '<div class="qe-strip"><label><span class="qe-slab">Section</span><input class="qe-sname" type="text" data-sec="' + r.u + '" value="' + esc(r.now.section) + '" placeholder="Name this section" aria-label="Section title"></label></div>' : '';
      return strip + '<article class="qe-card' + (on ? ' open' : '') + (missing(r) || r.clash || r.refused ? ' bad' : '') + '" data-open="' + (on ? '' : r.u) + '" data-u="' + r.u + '"' + (on ? '' : ' tabindex="0"') + '>' + (!held(r) && !isLive() && !r.isNew ? '<button type="button" class="qe-grip" draggable="true" data-grip="1" title="Drag to move this question" aria-label="Drag to move this question">' + I.grip + '</button>' : '') + (on ? openCard(r) : closedCard(r)) + '</article>';
    }
    function draw(r) {   // one question again
      var w = box.querySelector('[data-w="' + r.u + '"]' + (V ? ' > .lv-in' : ''));
      if (V) V.changed(r.u);
      if (w) keep(function () { w.innerHTML = cardHtml(r); });
      peek();
    }
    // Draws without taking the box away from someone who is typing in it: the same box of the same question gets the cursor back, at the same height
    function keep(run) {
      var a = document.activeElement, own = a && box.contains(a) && a.closest('[data-u]'), u = own ? own.getAttribute('data-u') : '', sel = '', v, s = null, e = null, now = box.querySelector('.qe-card.open'), at = now && now.getBoundingClientRect().top, was = now && now.getAttribute('data-u');
      ['data-k', 'data-ch', 'data-kin', 'data-mk', 'data-dg', 'data-sec', 'data-i'].forEach(function (k) { if (a && a.hasAttribute && a.hasAttribute(k)) sel += '[' + k + '="' + a.getAttribute(k) + '"]'; });
      if (!own && !(a && a.hasAttribute && a.hasAttribute('data-sec'))) sel = '';
      if (sel) { sel = a.tagName.toLowerCase() + sel; v = a.value; try { s = a.selectionStart; e = a.selectionEnd; } catch (x) { s = null; } }
      drawing = true;
      try { run(); } finally { drawing = false; }
      if (sel && !a.isConnected) {
        var n = box.querySelector((u ? '[data-u="' + u + '"] ' : '') + sel);
        if (n) { if (n.hasAttribute('data-kin')) n.value = v; n.focus({ preventScroll: true }); if (s != null) try { n.setSelectionRange(s, e); } catch (x) { /* not a text box */ } }
      }
      now = box.querySelector('.qe-card.open');
      if (now && was && now.getAttribute('data-u') === was) { var off = now.getBoundingClientRect().top - at; if (Math.abs(off) > 1) window.scrollBy({ left: 0, top: off, behavior: 'instant' }); }
    }
    function hit(r) { return !find || /^\d+$/.test(find) || (isLive() ? r.words + ' ' + J(r.now) : Object.keys(r.now).map(function (k) { return r.now[k]; }).join(' ')).toLowerCase().indexOf(find.toLowerCase()) !== -1; }
    function list() {
      number();
      var n = 0, h = rows.map(function (r) { var on = hit(r) || r.u === open; if (on) n++; return '<div class="se-w' + (V ? ' lv' : '') + '" data-w="' + r.u + '"' + (on ? '' : ' hidden') + '>' + (V ? '<div class="lv-pair" data-lv="' + esc(r.u) + '"></div><div class="lv-in">' + cardHtml(r) + '</div>' : cardHtml(r)) + '</div>'; }).join('');
      if (find && !n) h += '<div class="qe-none">No question has those words.</div>';
      if (!rows.length) h += '<div class="qe-none">No questions yet.</div>';
      if (!isLive() && d.kind !== 'escape' && !find) h += '<div class="qe-end"><button type="button" class="b main big" data-act="add">+ Add a question</button></div>';
      keep(function () { box.querySelector('.se-list').innerHTML = h; });
      box.querySelector('.se-count').textContent = isLive() ? many(rows.length, 'slide') : many(rows.filter(function (r) { return r.n; }).length, 'question');
      peek();
    }
    function when() {
      if (d.kind === 'live') return 'Students see a change the next time they open the lesson. That can take up to 6 hours if someone had it open today. To make it right away: Google Sheet, Live Lesson > Slides > Update the questions only.';
      return 'Students see a change about a minute later' + (d.kind === 'video' ? ', or when a live lesson that is going on ends.' : ', the next time they load or check.');
    }
    function lockedText() {
      if (!d.students) return '';
      var who = many(d.students, 'student') + ' already answered questions here';
      if (isLive()) return who + '. You can fix words and right answers. On an answered slide, the kind of question and the number of choices stay.';
      if (d.kind === 'escape') return who + '. You can fix words, key words, hints and points.';
      return who + ', and this ' + KIND[d.kind] + ' remembers their answers by question number. So you can fix words, choices and right answers, but questions students got to can\'t be moved or deleted, and new ones go at the end (students who finished get the new one too, so their score can go down until they answer it). To change everything, the students\' answers have to go first: in the Google Sheet, ' + (d.kind === 'video' ? 'Video Check' : 'Self-Check') + ' > Start a new school year (clear student data). That erases their work here, so do it only when you are done with it.';
    }
    function shell() {
      if (o.inside) {
        box.innerHTML = '<div class="se-head"><div class="se-tools"><input class="field" type="search" data-find placeholder="Find words, or type a slide number" aria-label="Find words, or a slide number"><span class="qe-pts se-count" hidden></span><span class="pt-grow"></span><span class="saved se-saved" role="status"></span><button type="button" class="b sm" data-act="undo">Undo</button></div></div>' +
          '<div class="qe"><div class="qe-col">' + (d.students ? '<div class="se-about"><p>' + lockedText() + '</p></div>' : '') + '<div class="se-list"></div></div></div><div class="se-toasts" aria-live="polite"></div>';
        list(); status();
        return;
      }
      var info = o.IN && o.IN.sheetInfo ? o.IN.sheetInfo(id) : null, link = info && info.link || d.link || '';
      if (!/^https:\/\//.test(link)) link = '';
      var name = info && info.title || d.title;
      document.title = name;
      box.innerHTML = '<div class="asg-main"><div class="ap-head se-head">' + (o.IN && o.IN.framed ? '<div class="ap-crumb"><button type="button" data-act="home">‹ Launchpad</button></div>' : '') + '<div class="ap-title"><h1 tabindex="-1">' + esc(name) + '</h1><span class="qe-pts">' + KIND[d.kind] + '</span><span class="qe-pts se-count"></span><span class="pt-grow"></span><span class="saved se-saved" role="status"></span><button type="button" class="b sm" data-act="undo" disabled>Undo</button></div>' +
        '<div class="se-tools"><input class="field" type="search" data-find placeholder="Find words, or type a number" aria-label="Find words, or a question number">' + (isLive() || d.kind === 'escape' ? '' : '<button type="button" class="b main sm" data-act="add">+ Add a question</button>') + '<span class="pt-grow"></span>' +
        (link ? '<a class="b sm" target="_blank" rel="noopener" href="' + esc(link) + '">' + ({ game: 'Preview the game', escape: 'Preview the Escape Room', video: 'Preview the Video Check', live: 'Preview the lesson' })[d.kind] + '</a>' : '') + (d.deck ? '<a class="b sm" target="_blank" rel="noopener" href="' + esc(d.deck) + '">Open the slides</a>' : '') + '<a class="b sm" target="_blank" rel="noopener" href="' + esc(d.url) + '">Open the Google Sheet</a></div></div>' +
        '<div class="qe"><div class="qe-col"><div class="se-about"><p><b>This changes the ' + (isLive() ? 'questions on the slides of your ' : 'questions in your ') + KIND[d.kind] + '.</b> ' + ({ game: 'The game, its points and its leaderboard stay the same.', video: 'The video and its page stay the same.', live: 'The slides themselves are changed in Google Slides.', escape: 'The padlocks and drawings stay the same, so its questions keep their order.' })[d.kind] + ' ' + when() + '</p>' +
        (d.students ? '<details><summary>' + many(d.students, 'student') + ' already answered: what you can change</summary><p>' + lockedText() + '</p><p>Scores students already have stay as they are until you run Recalculate all grades in the Google Sheet\'s menu.</p></details>' : '') +
        '</div><div class="se-list"></div></div></div><div class="se-toasts" aria-live="polite"></div></div>';
      list(); status();
    }
    function status() {
      var el = box.querySelector('.se-saved'), dirty = rows.filter(function (r) { return changed(r); }), stuck = dirty.filter(function (r) { return missing(r) || r.clash || r.refused; }), t = 'All changes saved', cls = '';
      if (!el) return;
      if (say.bad) { t = say.t; cls = 'bad'; }
      else if (stuck.length) { t = 'Not saved yet: ' + (stuck[0].isNew ? 'the new question' : (isLive() ? 'slide ' : 'question ') + (stuck[0].n || '')); cls = 'bad'; }
      else if (busy || dirty.length) { t = 'Saving...'; cls = 'busy'; }
      else if (!say.t) t = '';
      el.className = 'saved se-saved ' + cls; el.textContent = t;
      var u = box.querySelector('[data-act="undo"]'); if (u) u.disabled = !undos.length;
    }
    function toast(text, undo, bad) {
      var w = box.querySelector('.se-toasts'), t = document.createElement('div'), s = document.createElement('span');
      if (!w) return;
      t.className = 'toast' + (bad ? ' bad' : ''); s.textContent = text; t.appendChild(s);
      if (undo) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.addEventListener('click', function () { t.remove(); back(undo); }); t.appendChild(b); }
      while (w.children.length > 1) w.firstChild.remove();
      w.appendChild(t);
      setTimeout(function () { t.remove(); }, bad ? 12000 : undo ? 9000 : 4000);
      return t;
    }
    // The slides' pictures, a few at a time, as they come into view
    var seen = window.IntersectionObserver ? new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) want(e.target.getAttribute('data-slide')); }); }, { rootMargin: '400px' }) : null;
    var wants = [], wantT = 0;
    function peek() { if (!d || !isLive()) return; if (V) { V.look(box, byU); return; } Array.prototype.forEach.call(box.querySelectorAll('.se-slide'), function (n) { if (pics[n.getAttribute('data-slide')]) return; if (seen) seen.observe(n); else want(n.getAttribute('data-slide')); }); }
    function want(u) {
      if (pics[u] || asked['s' + u]) return;
      var r = byU(u); if (r && r.src && !r.noSrc) { pics[u] = r.src; Array.prototype.forEach.call(box.querySelectorAll('.se-slide'), function (n) { if (n.getAttribute('data-slide') === u) n.outerHTML = slidePic(r); }); return; }
      asked['s' + u] = 1; wants.push(u);
      clearTimeout(wantT); wantT = setTimeout(more, 60);
    }
    function more() {
      var now = wants.splice(0, 4), my = id;
      if (!now.length) return;
      o.ask('checkSheetSlidePics', { sheet: my, slides: now }).then(function (x) {
        if (my !== id) return;
        Object.keys(x && x.got || {}).forEach(function (u) { pics[u] = x.got[u]; Array.prototype.forEach.call(box.querySelectorAll('.se-slide'), function (n) { if (n.getAttribute('data-slide') === u) { var r = byU(u); n.outerHTML = slidePic(r); } }); });
        more();
      }, function () { /* the slide's words are enough */ });
    }

    /* ---------- the Sheet ---------- */
    function queue(run) {   // after the request before it
      busy++; status();
      var my = id, p = line.then(function () { return my === id ? run() : null; });
      line = p.then(function () {}, function () {}).then(function () { busy--; status(); });
      return p;
    }
    function take(x, i) { return { u: x.u || 'q' + (++names), row: x.row, cells: x.cells, now: copy(x.cells), at: x.at, done: x.done, fixed: x.fixed || {} }; }
    function takeSlide(s) { return { u: s.id, slide: s.n, cells: s.mark, now: copy(s.mark), done: s.done, words: s.words, cut: s.cut, pic: s.pic, src: s.src, fixed: {}, at: 0 }; }
    // The Sheet as it is now, put onto the questions of this page: each keeps its name here, what is typed and not saved yet, and its Undo. The
    // Sheet may have changed meanwhile, so a question is found by all it holds, then by its words, and by its row number alone only last (its
    // words were changed there). What is typed never goes onto another question, and never over a box changed in the Sheet: that one asks.
    // Answers the questions with something typed that aren't in the Sheet any more.
    function merge(x) {
      Object.keys(x).forEach(function (k) { d[k] = x[k]; });
      var live = isLive(), fresh = live ? x.slides.map(takeSlide) : x.rows.map(take), old = rows.filter(function (r) { return !r.isNew; }), took = fresh.map(function () { return null; });
      var pass = function (fit) { fresh.forEach(function (n, i) { if (took[i]) return; var r = old.filter(function (y) { return took.indexOf(y) === -1 && fit(y, n); })[0]; if (r) took[i] = r; }); };
      var all = function (r, n) { return Object.keys(n.cells).every(function (k) { return same(r.cells[k], n.cells[k]); }); }, q = function (r, n) { return !!String(n.cells.q || '').trim() && same(r.cells.q, n.cells.q); };
      if (live) pass(function (r, n) { return r.u === n.u; });
      else {
        pass(function (r, n) { return r.row === n.row && (r.cells.q === undefined || all(r, n)); });   // no q: just made, its row is known
        pass(function (r, n) { return all(r, n); });
        pass(function (r, n) { return r.row === n.row && q(r, n); });
        pass(q);
        pass(function (r, n) { return r.row === n.row; });
      }
      var gone = old.filter(function (r) { return took.indexOf(r) === -1 && changed(r); }), was = rows;
      rows = fresh.map(function (n, i) {
        var r = took[i], mine, other;
        if (!r) return n;
        mine = changed(r);
        other = r.cells.q === undefined && !live ? [] : live ? (J(r.cells) === J(n.cells) ? [] : ['mark']) : Object.keys(n.cells).filter(function (k) { return !same(r.cells[k], n.cells[k]); });
        if (other.length) undos = undos.filter(function (s) { return s.u !== r.u || s.del || s.add || s.move; });   // Undo must not bring back what the Sheet had before
        ['row', 'cells', 'at', 'done', 'fixed', 'slide', 'words', 'cut', 'pic', 'src'].forEach(function (k) { if (k === 'src' && n.src !== r.src) { delete pics[r.u]; delete asked['s' + r.u]; r.noSrc = false; } r[k] = n[k]; });
        r.now = live ? (mine ? r.now : n.now) : Object.assign(copy(n.cells), mine || {});
        r.isNew = false;
        if (!changed(r)) r.clash = '';
        else if (other.some(function (k) { return k === 'q' || k === 'mark' || k in mine; })) r.clash = CLASH;
        return r;
      });
      // the new ones that aren't in the Sheet yet stay behind the question they are behind
      was.forEach(function (r, i) { if (!r.isNew) return; var up = was.slice(0, i).filter(function (y) { return rows.indexOf(y) !== -1; }).pop(); rows.splice(up ? rows.indexOf(up) + 1 : rows.length, 0, r); });
      if (open && !byU(open)) open = '';
      return gone;
    }
    function load() {
      var my = id;
      clearTimeout(timer); clearTimeout(wait);
      d = null; rows = []; open = ''; find = ''; undos = []; say = { t: '', bad: false }; pics = {}; asked = {}; stale = false; vid.u = '';
      box.innerHTML = '<p class="kit-say">Opening the questions...</p>';
      o.ask('checkSheetOpen', { sheet: my }).then(function (x) {
        if (my !== id) return;
        if (!x || !x.ok) return fail(x);
        d = x; rows = drafts[my] || [];   // what was typed here before and never got saved
        delete drafts[my];
        var n = rows.length, gone = merge(x);
        shell();
        if (n) { flush(); toast(gone.length ? 'A question you were changing isn\'t in the Google Sheet any more.' : 'What you typed here before is still here.', null, !!gone.length); }
      }, function () { if (my === id) fail(null); });
    }
    function fail(x) {
      box.innerHTML = '<div class="asg-main"><div class="qe-none se-fail"><p></p><button type="button" class="b" data-act="again">Try again</button> <a class="b" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/' + esc(id) + '/edit">Open the Google Sheet</a></div></div>';
      box.querySelector('.se-fail p').textContent = o.problem(x);
    }

    function lost(x) { say = { t: x ? o.problem(x) : 'Not saved. Check the internet. Trying again soon.', bad: true }; clearTimeout(wait); wait = setTimeout(flush, 6000); status(); }
    function good() { say = { t: 'ok', bad: false }; }
    function flush() {
      clearTimeout(timer); timer = 0;
      if (!d) return;
      if (stale) { stale = false; queue(function () { return again(null); }); }
      else if (say.bad && !rows.some(function (r) { return changed(r); })) good();
      rows.forEach(function (r) { if (changed(r) && !r.sending && !r.clash && !r.refused && (r.dropping || !missing(r) || (!r.isNew && !isLive() && r.at === -1 && String(r.now.q || '').trim()))) send(r); });
      status();
    }
    function send(r) {
      r.sending = true;
      queue(function () {
        r.sending = false;
        var set = changed(r), was = copy(r.cells), sent = copy(r.now), p;
        if (!set || rows.indexOf(r) === -1) return;
        if (isLive()) p = o.ask('checkSheetSlide', { sheet: id, slide: r.u, was: was, mark: sent });
        else if (r.isNew) {
          var up = rows.slice(0, rows.indexOf(r)).filter(function (x) { return x.row; }).pop(), end = !rows.slice(rows.indexOf(r)).some(function (x) { return x.row; });
          Object.keys(set).forEach(function (k) { if (!String(set[k] || '').trim()) delete set[k]; });
          r.once = r.once || 'add' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
          p = o.ask('checkSheetAdd', { sheet: id, after: end || !up ? -1 : up.row, afterWas: up && up.cells, set: set, once: r.once });
        } else p = o.ask('checkSheetSave', { sheet: id, row: r.row, was: was, set: set, quick: true });
        return p.then(function (x) {
          if (x && x.ok) {
            good();
            if (isLive()) { r.cells = x.mark; r.okd = J(sent); if (x.note) toast(x.note, null, true); if (r.u !== open) { settle(r); draw(r); } }
            else if (r.isNew) {
              // The Sheet may hold what an earlier try sent (its answer got lost), so what is typed now is held against what it says it has.
              var typed = copy(r.now);
              shiftFrom(x.saved); r.row = x.saved; r.cells = {}; r.isNew = false;
              merge(x); r.now = Object.assign(copy(r.cells), typed); r.clash = ''; list();
              if (r.dropping) { r.dropping = false; drop(r, true); }
            }
            else {
              r.cells = Object.assign(was, set, x.now || {});
              Object.keys(x.now || {}).forEach(function (k) { if (same(r.now[k], sent[k])) r.now[k] = x.now[k]; });   // 1.50 is 1.5 there
              if (r.at === -1 && !missing({ now: r.cells, cells: r.cells })) { read1(); } if (r.u !== open) { number(); draw(r); } }
            if (changed(r)) later();
          } else if (r.dropping && x && x.error && !/^(busy|changed)$/.test(x.error)) { r.once = ''; r.dropping = false; drop(r, true); }   // it never got into the Sheet
          else if (x && x.error === 'changed') { return again(r, x.message); }
          else if (x && (x.error === 'answered' || x.error === 'bad')) { r.refused = x.message; notes(r); if (x.error === 'answered') read1(); }
          else lost(x);
        }, function () { lost(null); });
      });
    }
    function read1() { queue(function () { return o.ask('checkSheetOpen', { sheet: id }).then(function (x) { if (x && x.ok && !isLive()) { merge(x); number(); } }, function () {}); }); }
    // A closed slide shows its question the way the lesson keeps it
    function settle(r) { if (isLive() && !changed(r)) { r.now = copy(r.cells); r.okd = ''; } }   // places and who answered, once more
    // The Sheet was changed meanwhile: read it again; the question in the way asks which one to keep
    function again(r, why) {
      var no = function (x) { stale = true; lost(x); };
      return o.ask('checkSheetOpen', { sheet: id }).then(function (x) {
        if (!x || !x.ok) return no(x);
        var gone = merge(x);
        if (r && !r.isNew && rows.indexOf(r) !== -1 && changed(r)) r.clash = why || CLASH;
        if (gone.length) toast('That question isn\'t in the Google Sheet any more, so your change to it wasn\'t saved.', null, true);
        good(); list(); later();
      }, function () { no(null); });
    }
    function later() { status(); clearTimeout(timer); timer = setTimeout(flush, 700); }
    // Add, delete or move: what is typed goes first, then this one
    function change(action, data, then, key) {
      if (key && going[key]) return;   // a second click before the first one is done
      flush();
      going[key] = 1;
      var end = function () { delete going[key]; }, once = action.slice(5, 9) + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      var p = queue(function () {
        var q = data();
        if (!q) return;
        q.sheet = id; q.once = once;
        return o.ask(action, q).then(function (x) {
          if (x && x.ok) { good(); then(x); merge(x); list(); if (open) { var n = box.querySelector('[data-u="' + open + '"]'); if (n) bring(n); } }
          else if (x && x.error === 'changed') { toast(x.message, null, true); return again(null); }
          else toast(o.problem(x), null, true);
        }, function () { toast('That didn\'t go through. Check the internet, then try again.', null, true); return again(null); });   // it may have been done: look
      });
      p.then(end, end);
      return p;
    }

    /* ---------- changing a question ---------- */
    function remember(r, k) {   // for Undo: typing in one box is one step
      var t = Date.now();
      if (burst && burst.u === r.u && burst.k === k && t - burst.t < 4000 && k) { burst.t = t; return; }
      burst = { u: r.u, k: k, t: t };
      undos.push({ u: r.u, now: copy(r.now), blanks: (r.blanks || []).slice() });
      if (undos.length > 60) undos.shift();
    }
    function set(r, k, v, quiet) { if (!quiet) remember(r, k); r.now[k] = v; r.refused = ''; }
    function notes(r) { var n = box.querySelector('[data-u="' + r.u + '"] .se-note'); if (n) n.innerHTML = note(r); status(); }
    function edited(r, redraw) { if (V) V.changed(r.u); if (redraw) draw(r); else notes(r); later(); }
    function setGame(r, l) {   // [{ c, v, ok }] back into the Choice columns, in their places
      choiceCols().forEach(function (c) { r.now['c' + c] = ''; });
      r.blanks = [];
      l.forEach(function (x) { r.now['c' + x.c] = x.v; if (!x.v.trim()) r.blanks.push(x.c); });
      r.now.right = l.filter(function (x) { return x.ok; }).map(function (x) { return x.c; }).join(', ');
    }
    function choicesOf(r) { return isLive() ? null : d.kind === 'game' ? gameList(r) : videoList(r); }
    function putChoices(r, l) { if (d.kind === 'game') setGame(r, l); else r.now.choices = l.map(function (x) { return (x.ok ? '*' : '') + x.v.replace(/\s*\n\s*/g, ' '); }).join('\n'); r.refused = ''; }
    function back(step) {
      burst = null;
      if (step === undefined) step = undos.pop(); else { var i = undos.indexOf(step); if (i === -1) return; undos.splice(i, 1); }
      if (!step) return;
      if (step.del) change('checkSheetAdd', function () { var up = step.after && byU(step.after); return { after: up ? up.row : step.after ? -1 : 1, afterWas: up && up.cells, undo: step.del, set: step.set }; }, function (x) { shiftFrom(x.saved); var r = take({ u: step.u, row: x.saved, cells: {}, at: -1, done: 0 }); rows.push(r); rows.sort(function (a, b) { return (a.row || 1e9) - (b.row || 1e9); }); });
      else if (step.add) { var a = byU(step.add); if (a) drop(a, true); }
      else if (step.move) { var m = byU(step.move); if (m) moveTo(m, step.next ? byU(step.next) : null, true, step.strip); }
      else {
        var r = byU(step.u);
        if (!r) return back();
        r.now = step.now; r.blanks = step.blanks; r.refused = '';
        if (open !== r.u) { openIt(r.u); } else draw(r);
        later();
      }
      status();
    }
    function shiftFrom(row) { rows.forEach(function (r) { if (r.row >= row) r.row++; }); }
    function drop(r, quiet) {
      if (r.dropping) return;
      if (r.isNew && r.once) { r.dropping = true; r.refused = ''; if (open === r.u) open = ''; list(); later(); return; }   // on its way into the Sheet: it goes as soon as it is there
      if (r.isNew && !r.row) { rows.splice(rows.indexOf(r), 1); if (open === r.u) open = ''; undos = undos.filter(function (x) { return x.u !== r.u && x.add !== r.u; }); list(); status(); return; }
      var up = rows[rows.indexOf(r) - 1], cells = copy(r.cells), n = r.n;
      Object.keys(cells).forEach(function (k) { if (!String(cells[k]).trim()) delete cells[k]; });
      if (going['d' + r.u]) return;
      open = open === r.u ? '' : open;
      change('checkSheetDelete', function () { return rows.indexOf(r) === -1 ? null : { row: r.row, was: r.cells }; }, function (x) {
        var row = r.row;
        rows.splice(rows.indexOf(r), 1);
        rows.forEach(function (y) { if (y.row > row) y.row--; });
        undos = undos.filter(function (y) { return y.u !== r.u && y.add !== r.u; });
        if (quiet) return;
        var step = { del: x.undo || 'gone-gone-gone', after: up ? up.u : '', u: r.u, set: cells };
        undos.push(step);
        toast((n ? 'Question ' + n : 'That one') + ' was deleted.', step);
      }, 'd' + r.u);
      list();
    }
    // In front of `next` (null: at the end)
    function moveTo(r, next, quiet, strip) {
      var was = rows[rows.indexOf(r) + 1], end = rows.filter(function (x) { return x.row && x !== r; }).pop();
      if (next === r || (was === next) || (!was && !next)) return;
      change('checkSheetMove', function () { var t = next && next.row ? next : end; return t && rows.indexOf(r) !== -1 && rows.indexOf(t) !== -1 ? { row: r.row, was: r.cells, target: t.row, targetWas: t.cells, below: !(next && next.row), strip: !!strip } : null; }, function (x) {
        var from = r.row, to = x.saved;
        rows.forEach(function (y) { if (y === r || !y.row) return; if (y.row > from && y.row <= to) y.row--; else if (y.row < from && y.row >= to) y.row++; });
        r.row = to;
        rows.sort(function (a, b) { return (a.row || 1e9) - (b.row || 1e9); });
        if (!quiet) undos.push({ move: r.u, next: was ? was.u : '', strip: x.strip });
      }, 'm' + r.u);
    }
    function openIt(u, focus) {
      var old = byU(open), r = byU(u);
      open = r ? u : ''; vid.u = ''; burst = null;
      if (old && old !== r) { settle(old); old.more = null; old.asText = ''; old.part = false; number(); draw(old); }
      if (r) {
        draw(r);
        var n = box.querySelector('[data-u="' + u + '"]');
        if (n) { bring(n); if (focus) { var f = n.querySelector('.se-q, input, textarea, select'); if (f) f.focus({ preventScroll: true }); } }
      }
      flush();
    }
    function add(after) {
      var c = {}, r = rows.filter(function (x) { return x.isNew && !x.once && !x.dropping && !filled(x); })[0];
      if (r) return openIt(r.u, true);   // there is an empty one already
      d.cols.forEach(function (k) { c[k] = ''; });
      r = { u: 'q' + (++names), row: 0, cells: c, now: copy(c), at: -1, done: 0, fixed: {}, isNew: true, blanks: choiceCols().slice(0, 4) };
      if (d.kind === 'video') r.now.type = 'Multiple choice';
      var i = after && rows.indexOf(after) !== -1 && !rows.slice(rows.indexOf(after) + 1).some(function (x) { return x.at !== -1 && x.at <= d.last; }) ? rows.indexOf(after) + 1 : rows.length;
      rows.splice(i, 0, r);
      undos.push({ add: r.u });
      find = ''; box.querySelector('[data-find]').value = ''; open = r.u; list(); openIt(r.u, true); status();
    }

    function filled(r) { return !isLive() && Object.keys(r.now).some(function (k) { return k !== 'type' && String(r.now[k] || '').trim(); }); }

    /* ---------- pictures ---------- */
    function upload(f, r, then) {
      if (!f || !/^image\//.test(f.type)) { toast('That file isn\'t a picture. Use a JPG or PNG.', null, true); return; }
      var t = toast('Adding the picture...'), my = id, data = '';
      o.pic.shrink(f).then(function (p) { data = 'data:' + p.mime + ';base64,' + p.data; return o.ask('checkSheetUpload', { sheet: my, mime: p.mime, data: p.data, name: f.name || 'picture' }); }, function () { return { message: 'That picture could not be opened. Try a JPG or PNG.' }; }).then(function (x) {
        if (t) t.remove();
        if (my !== id || !byU(r.u)) return;
        if (!x || !x.ok) { toast('Picture not added. ' + o.problem(x), null, true); return; }
        asked[x.url] = Promise.resolve({ ok: true, src: data });   // Drive takes a while to show a new picture: this one is here already
        then(x.url); edited(r, true);
      }, function () { if (t) t.remove(); toast('Picture not added. Check the internet, then try again.', null, true); });
    }
    function mainPic(r) { return function (u) { set(r, 'img', u); }; }
    function choicePic(r, i) { return function (u) { var l = choicesOf(r); if (!l[i]) return; remember(r, ''); l[i].v = u; putChoices(r, l); }; }
    // A Drive picture this browser may not open: its data from the server, once for each
    box.addEventListener('error', function (e) {
      var n = e.target, v = n && n.getAttribute && n.getAttribute('data-link'), sl = n && n.tagName === 'IMG' && n.closest('.se-slide'), sr = sl && byU(sl.getAttribute('data-slide'));
      if (sr && sr.src && !sr.noSrc) { sr.noSrc = true; delete pics[sr.u]; want(sr.u); return; }   // Google's picture address doesn't answer here: from the program itself
      if (!v || n.tagName !== 'IMG' || n.getAttribute('data-tried')) return;
      n.setAttribute('data-tried', '1');
      if (!/drive\.google\.com|googleusercontent\.com/.test(v)) { n.className += ' qe-nopic'; n.alt = 'This picture didn\'t open'; return; }
      asked[v] = asked[v] || o.ask('checkSheetPicture', { sheet: id, link: v });
      asked[v].then(function (x) { if (x && x.ok) n.src = x.src; else { n.className += ' qe-nopic'; n.alt = 'This picture didn\'t open. Check that it is still in your Drive'; } }, function () {});
    }, true);

    /* ---------- what the teacher does ---------- */
    box.addEventListener('input', function (e) {
      var t = e.target, r = byU(open), k, v;
      if (!d) return;
      if (t.hasAttribute('data-find')) {
        find = t.value.trim();
        rows.forEach(function (x) { var w = box.querySelector('[data-w="' + x.u + '"]'); if (w) w.hidden = !(hit(x) || x.u === open); });
        if (/^\d+$/.test(find)) jump(+find);
        return;
      }
      if (t.hasAttribute('data-sec')) { r = byU(t.getAttribute('data-sec')); set(r, 'section', t.value); later(); return; }
      if (!r) return;
      if (isLive()) {
        k = t.getAttribute('data-mk'); var m = r.now, i = +t.getAttribute('data-i');
        remember(r, k || t.getAttribute('data-ch') || t.getAttribute('data-dg') + i); r.refused = '';
        if (t.hasAttribute('data-ch')) m.o[+t.getAttribute('data-ch')] = t.value;
        else if (t.hasAttribute('data-dg')) { m.i[i][t.getAttribute('data-dg')] = t.value; if (t.tagName === 'SELECT') return edited(r, true); }
        else if (k === 't') { r.now = fresh(t.value, m); return edited(r, true); }
        else if (k === 'st' || k === 'a') m[k] = t.value.split('\n').map(function (x) { return x.trim(); }).filter(String);
        else if (k === 'w' || k === 'k') { v = Math.round(+t.value); if (v >= 1) m[k] = Math.min(v, k === 'w' ? 60 : 30); }
        else if (k === 'm' && m.t === 'choice') { if (t.checked) m.m = true; else delete m.m; return edited(r, true); }
        else if (k === 'r' || k === 'm') m[k] = t.checked;
        else if (k === 'f') m.f = t.value;
        return edited(r);
      }
      if (t.hasAttribute('data-ch')) { var l = choicesOf(r); remember(r, 'ch' + t.getAttribute('data-ch')); l[+t.getAttribute('data-ch')].v = t.value; putChoices(r, l); return edited(r); }
      if (!t.hasAttribute('data-k')) return;
      k = t.getAttribute('data-k');
      set(r, k, t.type === 'checkbox' ? (t.checked ? 'x' : '') : t.value);
      if (k === 'type') return edited(r, true);
      edited(r);
    });
    function fresh(t, m) {
      return t === 'choice' ? { t: t, o: m.o && m.o.length ? m.o.slice(0, 6) : ['', ''], c: [], r: false } : t === 'poll' ? { t: t, o: m.o && m.o.length ? m.o.slice() : ['', ''], m: false } : t === 'text' ? { t: t, w: 6, st: [] } : t === 'number' ? { t: t, a: [], r: false } : t === 'draw' ? { t: t, k: 3 } : t === 'drag' ? { t: t, i: [{ s: 'dot', c: COLORS[0][0], w: '' }] } : t === 'answer' ? { t: t, f: '' } : { t: 'none' };
    }
    // On the screen, below the header. The cards far away have a guessed height until they are near, so it looks again once they are drawn.
    function bring(el) {
      var tries = 5, head = box.querySelector('.se-head');
      (function near() {
        var a = el.getBoundingClientRect(), t = head.getBoundingClientRect().bottom + 6;
        if (a.top < t || a.bottom > innerHeight - 8) window.scrollBy({ left: 0, top: a.height > innerHeight - t - 20 || a.top < t ? a.top - t - 6 : a.bottom - innerHeight + 14, behavior: 'instant' });
        if (--tries) requestAnimationFrame(near);
      })();
    }
    function jump(n) {
      var r = rows.filter(function (x) { return x.n === n; })[0], el = r && box.querySelector('[data-u="' + r.u + '"]');
      if (!el) return;
      bring(el);
      el.classList.remove('moved'); void el.offsetWidth; el.classList.add('moved');
    }
    function addKey(input) {
      var r = byU(open), k = input.getAttribute('data-kin'), v = input.value.replace(/^[\s,;]+|[\s,;]+$/g, '');
      if (!v || !r) return false;
      var l = terms(r.now[k]);
      terms(v).forEach(function (x) { if (l.indexOf(x) === -1) l.push(x); });
      set(r, k, plain(v) ? l.join(', ') : (l.length && !plain(l.join(', ')) ? l.join(', ') : terms(r.now[k]).concat([v]).join(', ')));
      return k;
    }
    box.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t.hasAttribute && t.hasAttribute('data-kin') && (e.key === 'Enter' || e.key === ',')) {
        e.preventDefault();
        var k = addKey(t); if (!k) return;
        edited(byU(open), true); var n = box.querySelector('[data-kin="' + k + '"]'); if (n) n.focus();
      } else if (e.key === 'Enter' && t.classList && t.classList.contains('qe-card') && t.getAttribute('data-open')) openIt(t.getAttribute('data-open'), true);
      else if (e.key === 'Enter' && t.hasAttribute && t.hasAttribute('data-ch') && !e.shiftKey) { e.preventDefault(); var x = box.querySelector('[data-ch="' + (+t.getAttribute('data-ch') + 1) + '"]') || box.querySelector('.qe-card.open [data-act="chadd"]'); if (x) x.focus(); }
    });
    // A word left in the key word line counts when he clicks somewhere else
    box.addEventListener('focusout', function (e) { var t = e.target; if (!drawing && t.hasAttribute && t.hasAttribute('data-kin') && t.value.trim() && byU(open)) { var r = byU(open), k = addKey(t); if (k) setTimeout(function () { if (open === r.u && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.qe-card.open') && /TEXTAREA|INPUT/.test(document.activeElement.tagName))) draw(r); else t.value = ''; edited(r); }, 150); } });
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null, r = byU(open), i, l;
      if (!b) {
        var c = e.target.closest && e.target.closest('.qe-card[data-open]');
        if (c && c.getAttribute('data-open') && !e.target.closest('a, button')) openIt(c.getAttribute('data-open'), true);
        return;
      }
      if (b.disabled) return;
      var act = b.getAttribute('data-act'), own = b.closest('[data-u]');
      if (own) r = byU(own.getAttribute('data-u'));
      i = +b.getAttribute('data-i');
      if (act === 'again') return load();
      if (act === 'home') { if (o.IN) o.IN.go(''); return; }
      if (act === 'undo') return back();
      if (act === 'add') return add(null);
      if (!r) return;
      if (act === 'close') return openIt('');
      if (act === 'mine') { r.clash = ''; r.refused = ''; draw(r); return later(); }
      if (act === 'theirs') { r.clash = ''; r.refused = ''; r.now = copy(r.cells); r.blanks = []; draw(r); return status(); }
      if (act === 'del') return drop(r);
      if (act === 'dup') return duplicate(r);
      if (act === 'up') return moveTo(r, rows[rows.indexOf(r) - 1]);
      if (act === 'down') return moveTo(r, rows[rows.indexOf(r) + 2] || null);
      if (act === 'order') { var s = secs(r.now.at); s = s == null ? 1e9 : s; return moveTo(r, rows.filter(function (x) { var y = secs(x.now.at); return x !== r && (y == null ? 1e9 : y) > s; })[0] || null); }
      if (act === 'part') { r.part = true; draw(r); var f = box.querySelector('[data-sec="' + r.u + '"]'); if (f) f.focus(); return; }
      if (act === 'spot') { vid.u = r.u; box.querySelector('.qe-card.open .se-spot').innerHTML = spot(r); return; }
      if (act === 'usetime') { var v = box.querySelector('video.se-vid'); if (v) { set(r, 'at', mss(v.currentTime)); box.querySelector('.qe-card.open [data-k="at"]').value = r.now.at; edited(r); } return; }
      if (act === 'pic') return o.pic.pick(function (f2) { upload(f2, r, mainPic(r)); });
      if (act === 'picdel') { set(r, 'img', ''); if (col('cap')) set(r, 'cap', '', true); return edited(r, true); }
      if (act === 'chpic') return o.pic.pick(function (f2) { upload(f2, r, choicePic(r, i)); });
      if (act === 'idea') { var w = b.getAttribute('data-w'); r.more = r.more || {}; r.more[w] = (r.more[w] || 0) + 1; return draw(r); }
      if (act === 'astext') { r.asText = b.getAttribute('data-key'); draw(r); var ta = box.querySelector('[data-k="' + r.asText + '"]'); if (ta) ta.focus(); return; }
      if (act === 'kdel') { var k = b.getAttribute('data-key'); l = terms(r.now[k]); l.splice(i, 1); set(r, k, l.join(', ')); burst = null; return edited(r, true); }
      if (/^(right|chadd|chdel)$/.test(act)) {
        remember(r, ''); r.refused = '';
        if (isLive()) {
          var m = r.now;
          if (act === 'right') { var p = m.c.indexOf(i); if (p === -1) m.c.push(i); else m.c.splice(p, 1); m.c.sort(); if (!m.c.length) m.r = false; if (p === -1 && m.c.length === 2) m.m = true; else if (m.c.length < 2) delete m.m; }   // two right ones: students can pick both
          else if (m.t === 'drag') { if (act === 'chadd') m.i.push({ s: 'dot', c: COLORS[m.i.length % COLORS.length][0], w: '' }); else m.i.splice(i, 1); }
          else if (act === 'chadd') m.o.push('');
          else { m.o.splice(i, 1); if (m.c) m.c = m.c.filter(function (x) { return x !== i; }).map(function (x) { return x > i ? x - 1 : x; }); }
        } else {
          l = choicesOf(r);
          if (act === 'right') l[i].ok = !l[i].ok;
          else if (act === 'chdel') { l.splice(i, 1); if (!r.done) l.forEach(function (x, j) { x.c = choiceCols()[j]; }); }
          else {
            var cols = choiceCols(), lastC = l.length ? l[l.length - 1].c : 0;
            if (d.kind === 'game' && !cols.some(function (c2) { return c2 > lastC; })) l.forEach(function (x, j) { x.c = cols[j]; });
            lastC = l.length ? l[l.length - 1].c : 0;
            l.push({ v: '', ok: false, c: cols.filter(function (c2) { return c2 > lastC; })[0] });
          }
          putChoices(r, l);
        }
        edited(r, true);
        if (act === 'chadd') { l = box.querySelectorAll('.qe-card.open [data-ch]'); if (l.length) l[l.length - 1].focus(); }
      }
    });
    function duplicate(r) {
      if (r.isNew) return toast('Finish this question first.', null, true);
      if (changed(r) && missing(r)) return toast('Finish this question first: ' + missing(r) + '.', null, true);
      var end = rows.slice(rows.indexOf(r) + 1).some(function (x) { return x.at !== -1 && x.at <= d.last; }), u = 'q' + (++names);
      change('checkSheetAdd', function () { return { after: end ? -1 : r.row, afterWas: r.cells, copy: r.row, copyWas: r.cells }; }, function (x) {
        shiftFrom(x.saved);
        rows.push(take({ u: u, row: x.saved, cells: {}, at: -1, done: 0 }));
        rows.sort(function (a, b) { return (a.row || 1e9) - (b.row || 1e9); });
        undos.push({ add: u }); open = u;
        toast(end ? 'The copy is at the end, because students already answered the ones after this question.' : 'Copied. This is the new one.');
      }, 'c' + r.u);
    }
    /* pictures pasted or dropped */
    function imageIn(dt) { return Array.prototype.filter.call(dt && dt.files || [], function (f) { return /^image\//.test(f.type); })[0]; }
    function target(e, r) { var c = e.target.closest && e.target.closest('.qe-ln'), t = c && c.querySelector('[data-act="chpic"]'); return t ? choicePic(r, +t.getAttribute('data-i')) : mainPic(r); }
    document.addEventListener('paste', function (e) {
      var r = id && byU(open), f = r && imageIn(e.clipboardData);
      if (!f || isLive() || !col('img') || r.fixed.img) return;
      e.preventDefault(); upload(f, r, target(e, r));
    });
    var drag = null;
    box.addEventListener('dragstart', function (e) { var g = e.target.closest && e.target.closest('[data-grip]'); if (!g) return; var c = g.closest('.qe-card'); drag = c.getAttribute('data-u'); c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'question'); });
    function clear() { Array.prototype.forEach.call(box.querySelectorAll('.dropb, .dropa, .dropin, .dragging'), function (n) { n.classList.remove('dropb', 'dropa', 'dropin', 'dragging'); }); }
    box.addEventListener('dragend', function () { drag = null; clear(); });
    box.addEventListener('dragover', function (e) {
      if (!d) return;
      var c = e.target.closest && e.target.closest('.qe-card');
      if (drag) {
        Array.prototype.forEach.call(box.querySelectorAll('.dropb, .dropa'), function (n) { n.classList.remove('dropb', 'dropa'); });
        var r = c && byU(c.getAttribute('data-u'));
        if (!r || r.u === drag || r.isNew) return;
        var b = c.getBoundingClientRect(), low = e.clientY > b.top + b.height / 2;
        if (!low && held(r)) return;
        if (low && rows[rows.indexOf(r) + 1] && held(rows[rows.indexOf(r) + 1])) return;
        e.preventDefault(); c.classList.add(low ? 'dropa' : 'dropb');
      } else if (Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) { e.preventDefault(); if (c && c.classList.contains('open') && !isLive()) c.classList.add('dropin'); }
    });
    box.addEventListener('drop', function (e) {
      if (!d) return;
      var c = e.target.closest && e.target.closest('.qe-card'), at = c && byU(c.getAttribute('data-u')), low = c && c.classList.contains('dropa'), ok = c && (low || c.classList.contains('dropb'));
      if (drag) { e.preventDefault(); var r = byU(drag); drag = null; clear(); if (r && at && ok) moveTo(r, low ? rows[rows.indexOf(at) + 1] || null : at); return; }
      if (!(e.dataTransfer.files || []).length) return;
      e.preventDefault(); clear();
      var f = imageIn(e.dataTransfer);
      if (at && at.u === open && !isLive() && col('img') && !at.fixed.img && f) upload(f, at, target(e, at));
    });
    window.addEventListener('beforeunload', function (e) {
      if (!id || !d) return;
      flush();
      if (busy || rows.some(function (r) { return changed(r); })) { e.preventDefault(); e.returnValue = ''; }
    });

    /* ---------- the address ---------- */
    function route() {
      var m = RE.exec(location.hash), to = m ? m[1] : '';
      html.classList.toggle('at-sheet', !!to);
      if (to === id) return;
      if (id && d) flush();   // on its way to another one: what is typed is sent now
      line.then(function () {
        if (to !== (RE.exec(location.hash) || [])[1] && to) return;
        // What Google wouldn't take, or isn't finished, waits here until this Sheet is opened again
        var left = id && d ? rows.filter(function (r) { return changed(r) && (!r.isNew || filled(r)); }) : [];
        if (left.length) {
          left.forEach(function (r) { r.sending = false; });
          drafts[id] = left;
          if (o.IN && o.IN.toast) o.IN.toast('Not saved yet: a question in ' + d.title + '. Open its editor again to finish.', null, true);
        }
        id = to; if (to) load(); else { d = null; rows = []; box.innerHTML = ''; } });
    }
    function openHere(to) { if (id && d) flush(); line.then(function () { id = to; load(); }); }
    if (!o.inside) { window.addEventListener('hashchange', route); route(); }
    // reload: signed in again. What isn't saved is sent; with nothing waiting, everything is read again.
    return { reload: function () { if (!id) return; if (d && rows.some(function (r) { return changed(r); })) flush(); else load(); }, busy: function () { return busy > 0; }, open: openHere };
  };
  window.SHEET_EDITOR.at = function () { var m = RE.exec(location.hash); return m ? m[1] : ''; };
})();

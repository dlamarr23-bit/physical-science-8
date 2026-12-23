/* My tests, the grades side of an assignment (2026-12-23; server: SelfCheckGrades.gs): when each class closes at the end of the quarter,
   a due date for one class, Send grades now and Send and return for one period, Classwork's own usual settings, the Self-Check way of
   grading, a student's answer history with Put back, and Start a new school year.
   assignments-page.js makes one ASG_GRADES(ctx) and puts its pieces where they go. Its buttons carry data-gr, never data-act. */
(function () {
  'use strict';
  var QEND = 'End of the quarter';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return ('0' + n).slice(-2); }
  function day(ms) { var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function when(ms) { return new Date(ms).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function num(n) { return String(Math.round(Number(n) * 100) / 100); }
  function stamp(ms) { return new Date(ms).toLocaleString([], { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }

  // ctx: { S, ask, problem, toast, render, layer(html, cls), close(), root, find(id), sv(id, key), has(id, key), isWork(a), className(p), periods(a), setInfo(id, info), reload() }
  window.ASG_GRADES = function (ctx) {
    var Q = {}, per = {}, said = {}, dlg = null;
    function el(id) { return document.getElementById(id); }
    function bad(id, text) { var e = el(id); if (e) { e.className = text ? 'warn' : ''; e.textContent = text || ''; } }

    /* ---------------- closing at the end of the quarter (Assign tab) ---------------- */
    function askQuarter(id, again) {
      Q[id] = { at: Date.now(), data: again && Q[id] && Q[id].data || null, busy: true };
      ctx.ask('checkQuarters', { id: id }).then(function (x) { Q[id] = { at: Date.now(), data: x && x.ok ? x : null, err: x && x.ok ? '' : ctx.problem(x) }; ctx.render(); },
        function () { Q[id] = { at: Date.now(), data: null, err: ctx.problem(null) }; ctx.render(); });
    }
    function quarterHtml(a) {
      if (ctx.sv(a.id, 'autoClose') !== QEND) return '';
      var q = Q[a.id], key = a.due + '|' + ctx.periods(a).join();
      if (!q || q.key !== undefined && q.key !== key) { askQuarter(a.id, true); q = Q[a.id]; }
      q.key = key;
      var h = '<div class="arow"><span class="lbl">When each class closes<small>at the start of class</small></span><div class="gr-closes">', d = q.data;
      if (!d) h += '<span class="why">' + (q.err ? esc(q.err) : 'Looking up the quarter...') + '</span>';
      else if (!d.closes.length) h += '<span class="why">Pick classes above to see their closing times.</span>';
      else if (!d.closes.some(function (c) { return c.at; })) h += '<div class="warn">The last day of the quarter isn\'t known yet, so this stays open. ' + esc(d.problem || '') + ' Type the dates in Quarter dates.</div>';
      else h += d.closes.map(function (c) { return '<span class="gr-close"><b>' + esc(ctx.className(c.period)) + '</b> ' + (c.at ? esc(when(c.at)) : 'no date yet') + '</span>'; }).join('');
      return h + '<button class="b link sm" type="button" data-gr="quarters" data-id="' + esc(a.id) + '">Quarter dates and class times</button></div></div>';
    }
    function quartersDlg(d) {
      dlg = { kind: 'quarters', id: dlg.id, d: d };
      var P = d.periods, cell = function (row, p, v) { return '<td><input class="field" type="time" value="' + esc(v || '') + '" data-qt="' + row + '" data-p="' + p + '" data-was="' + esc(v || '') + '" aria-label="Period ' + p + '"></td>'; };
      var h = '<h2>Quarter dates and class times</h2><p class="lede">New Classwork closes on the last day of the quarter, when each class starts. The dates come from Google Classroom. Type a date only to change it. These are the same for every assignment.</p>';
      if (d.problem) h += '<div class="warn">' + esc(d.problem) + ' Type the last day of each quarter below.</div>';
      h += '<div class="gr-scroll"><table class="gr-q"><tr><th></th><th>Last day</th>' + P.map(function (p) { return '<th>Period ' + p + '</th>'; }).join('') + '</tr>';
      d.quarters.forEach(function (q, i) {
        h += '<tr><th>' + esc(q.name) + '</th><td><input class="field" type="date" value="' + esc(q.end) + '" data-qe="' + i + '" aria-label="Last day of ' + esc(q.name) + '"></td>' + P.map(function (p) { return cell(i, p, q.times[p]); }).join('') + '</tr>';
      });
      h += '<tr class="gr-gap"><td colspan="' + (P.length + 2) + '">When class starts</td></tr>';
      [['usual', 'Most days'], ['thursday', 'Thursdays']].forEach(function (r) { h += '<tr><th>' + r[1] + '</th><td></td>' + P.map(function (p) { return cell(r[0], p, d[r[0]][p]); }).join('') + '</tr>'; });
      h += '</table></div><div id="grQSay"></div><div class="dlg-foot"><button class="b" type="button" data-gr="qask">Ask Google Classroom again</button><button class="b" type="button" data-gr="close">Cancel</button><button class="b main" type="button" data-gr="qsave">Save</button></div>';
      ctx.layer(h, 'gr-wide');
    }
    function openQuarters(id, again) {
      dlg = { kind: 'quarters', id: id };
      ctx.layer('<h2>Quarter dates and class times</h2><p class="lede">Loading...</p><div id="grQSay"></div><div class="dlg-foot"><button class="b" type="button" data-gr="close">Close</button></div>', 'gr-wide');
      ctx.ask('checkQuarters', { id: id, ask: !!again }).then(function (x) { if (!el('grQSay')) return; if (x && x.ok) quartersDlg(x); else bad('grQSay', ctx.problem(x)); }, function () { bad('grQSay', ctx.problem(null)); });
    }
    function saveQuarters(b) {
      var d = dlg.d, out = { id: dlg.id, usual: {}, thursday: {}, quarters: d.quarters.map(function (q) { return { end: '', times: Object.assign({}, q.own) }; }) };
      ctx.root.querySelectorAll('[data-qe]').forEach(function (e) { out.quarters[e.dataset.qe].end = e.value; });
      ctx.root.querySelectorAll('[data-qt]').forEach(function (e) {
        var r = e.dataset.qt, p = e.dataset.p;
        if (r === 'usual' || r === 'thursday') { if (e.value) out[r][p] = e.value; return; }
        if (e.value !== e.dataset.was) { if (e.value) out.quarters[r].times[p] = e.value; else delete out.quarters[r].times[p]; }
      });
      b.disabled = true; bad('grQSay', '');
      ctx.ask('checkQuartersSet', out).then(function (x) {
        if (!x || !x.ok) { b.disabled = false; bad('grQSay', ctx.problem(x)); return; }
        Q = {}; ctx.close(); ctx.toast('Quarter dates saved.'); ctx.render();
      }, function () { b.disabled = false; bad('grQSay', ctx.problem(null)); });
    }

    /* ---------------- one class's due date (Assign, Each class right now) ---------------- */
    function dueBtn(a, c) { return c.state === 'deleted' ? '' : ' <button class="b link sm" type="button" data-gr="due" data-id="' + esc(a.id) + '" data-c="' + esc(c.courseId || c.id || '') + '" data-p="' + esc(c.period) + '">Change</button>'; }
    function dueDlg(id, course, p) {
      var a = ctx.find(id), cr = ctx.S.D[id] && ctx.S.D[id].cr, c = cr && cr.classes.filter(function (x) { return String(x.period) === p && (!course || (x.courseId || x.id) === course); })[0];
      if (!a || !c) return;
      dlg = { kind: 'due', id: id, course: course, p: p };
      var posted = c.state === 'PUBLISHED' || c.state === 'DRAFT', at = c.due || a.due;
      ctx.layer('<h2>Due date for ' + esc(ctx.className(p)) + '</h2><p class="lede">Only this class. ' + (posted ? 'It changes in Google Classroom right away.' : 'It is used when this goes to Google Classroom.') + ' Late work for this class goes by this date.</p>' +
        '<div class="inl"><input class="field" id="grDay" type="date" value="' + (at ? day(at) : '') + '" aria-label="Due day"><input class="field" id="grTime" type="time" value="' + (at ? hm(at) : '23:59') + '" aria-label="Due time"></div><div id="grDSay"></div>' +
        '<div class="inl mt"><button class="b sm" type="button" data-gr="dueNone">No due date for this class</button>' + (c.ownDue ? '<button class="b sm" type="button" data-gr="dueSame">Same as the other classes (' + (a.due ? esc(when(a.due)) : 'no due date') + ')</button>' : '') + '</div>' +
        '<div class="dlg-foot"><button class="b" type="button" data-gr="close">Cancel</button><button class="b main" type="button" data-gr="dueSave">Save</button></div>', 'small');
    }
    function dueSend(b, more) {
      var d = dlg, req = Object.assign({ id: d.id, course: d.course, period: d.p }, more);
      b.disabled = true; bad('grDSay', '');
      ctx.ask('checkDueSet', req).then(function (x) {
        if (!x || !x.ok) { b.disabled = false; bad('grDSay', ctx.problem(x)); return; }
        delete Q[d.id]; ctx.setInfo(d.id, x.info); ctx.close(); ctx.toast('Due date changed for ' + ctx.className(d.p) + '.'); ctx.render();
      }, function () { b.disabled = false; bad('grDSay', ctx.problem(null)); });
    }

    /* ---------------- Send grades now (Results) ---------------- */
    function sendHtml(a) {
      var id = esc(a.id), s = said[a.id], ps = ctx.periods(a);
      var h = '<div class="gr-send"><b>Grades in Google Classroom</b>';
      if (a.grades === 'off') return h + '<span class="why">Off. Grades don\'t go to Classroom for this one (Assign tab).</span></div>';
      if (ps.length > 1) h += '<select class="field" data-grper="' + id + '" aria-label="Which class\'s grades"><option value="">All classes</option>' + ps.map(function (p) { return '<option value="' + esc(p) + '"' + (per[a.id] === String(p) ? ' selected' : '') + '>' + esc(ctx.className(p)) + '</option>'; }).join('') + '</select>';
      h += '<button class="b sm" type="button" data-gr="send" data-id="' + id + '"' + (s && s.busy ? ' disabled' : '') + '>Send grades now</button><button class="b sm" type="button" data-gr="back" data-id="' + id + '"' + (s && s.busy ? ' disabled' : '') + '>Send and return</button>';
      h += '<span class="' + (s && !s.busy ? s.bad ? 'gr-bad' : 'gr-ok' : 'why') + '" role="status">' + (s ? esc(s.text) : (a.open === false ? 'This one is closed. Points you give still go by themselves, but after you change an answer key, press Send grades now.' : 'Changed grades also go by themselves every 10 minutes on school days.') + ' A grade you typed in Classroom is never changed.') + '</span></div>';
      return h;
    }
    function send(id, back) {
      if (document.activeElement && document.activeElement.dataset.grper) document.activeElement.blur();   // the page does not redraw while a list has the cursor
      var p = per[id] || '';
      said[id] = { busy: true, text: back ? 'Sending and returning...' : 'Sending...' }; ctx.render();
      var done = function (x) { said[id] = x && x.ok ? { text: String(x.grades || x.status || 'Sent.') } : { bad: true, text: ctx.problem(x) }; ctx.render(); };
      ctx.ask('checkSync', p || back ? { id: id, period: p, giveBack: !!back } : { id: id }).then(done, function () { done(null); });
    }
    function backDlg(id) {
      dlg = { kind: 'back', id: id };
      var p = per[id];
      ctx.layer('<h2>Send and return the grades?</h2><p class="lede big">' + (p ? esc(ctx.className(p)) : 'Every class') + ' gets their grade back in Google Classroom now, turned in or not. Students see it there right away. This can\'t be taken back.</p><div class="dlg-foot"><button class="b" type="button" data-gr="close">Cancel</button><button class="b main" type="button" data-gr="backGo">Send and return</button></div>', 'small');
    }

    /* ---------------- Settings ---------------- */
    // For a Classwork, picking Test or Practice changes only when scores show: never a time limit or the saved Test settings
    function typeVals(v) { return { tsType: v, tsWhen: v === 'Test' ? 'When released' : 'Immediately', tsWhat: 'Correct and missed questions', tsFbRight: true, tsFbWrong: true }; }
    function wayHtml(a, seg) {
      if (!ctx.has(a.id, 'tsWay')) return '';
      var on = ctx.sv(a.id, 'tsWay') === 'Self-Check way';
      return '<div class="tg solo"><div class="t"><b>How grades are worked out</b><span>' + (on ? 'A partly right question earns at least 60%, and 85% right is full points. Grades round to half points. No grade goes down.' : 'Each question earns the share that is right. Self-Check way = partly right earns at least 60%, and 85% right is full points, like your older Self-Checks.') + '</span>' + seg + '</div></div>';
    }

    /* ---------------- answer history (Results > Students) ---------------- */
    function historyDlg(id, code, name, after) {
      dlg = { kind: 'hist', id: id, code: code, name: name, after: after || dlg && dlg.after };
      ctx.layer('<h2>Answer history: ' + esc(name) + '</h2><div id="grHist"><p class="why">Loading...</p></div><div class="dlg-foot"><button class="b" type="button" data-gr="close">Close</button></div>', 'gr-hist');
      ctx.ask('checkHistory', { id: id, code: code }).then(function (x) {
        var e = el('grHist'); if (!e) return;
        if (!x || !x.ok) { e.innerHTML = '<div class="warn">' + esc(ctx.problem(x)) + '</div>'; return; }
        if (!x.list.length) { e.innerHTML = '<p class="why">Nothing here yet. Each check and each time they turn it in is kept from now on.</p>'; return; }
        dlg.list = x.list;
        e.innerHTML = '<p class="lede">Newest first. If answers were lost, open a line and put them back. What they have now is kept here too. If the student has it open, ask them to reload the page after.</p>' + x.list.map(function (r, i) {
          var diff = r.answers.filter(function (y) { return !y.same; });
          return '<details class="gr-line"' + (i === 0 ? ' open' : '') + '><summary><b>' + esc(r.at ? stamp(r.at) : 'Earlier') + '</b> ' + esc(r.what) + ' <span class="why">' + (r.answers.length === 1 ? 'question ' + r.answers[0].n : r.answers.length + ' answers') + (diff.length ? ', ' + diff.length + ' different now' : ', same as now') + '</span></summary>' +
            r.answers.map(function (y) { return '<div class="gr-a"><span class="gr-n">Q' + y.n + '</span><span class="gr-t">' + esc(y.text) + '</span>' + (y.same ? '<span class="why">same as now</span>' : '<button class="b sm" type="button" data-gr="put" data-i="' + i + '" data-q="' + esc(y.id) + '">Put back</button>') + '</div>'; }).join('') +
            (diff.length > 1 ? '<button class="b sm main" type="button" data-gr="put" data-i="' + i + '">Put back all ' + diff.length + '</button>' : '') + '</details>';
        }).join('');
      }, function () { var e = el('grHist'); if (e) e.innerHTML = '<div class="warn">' + esc(ctx.problem(null)) + '</div>'; });
    }
    function putBack(b) {
      var d = dlg, r = d.list[Number(b.dataset.i)], ids = b.dataset.q ? [b.dataset.q] : r.answers.filter(function (y) { return !y.same; }).map(function (y) { return y.id; });
      b.disabled = true; b.textContent = 'Putting back...';
      ctx.ask('checkHistoryRestore', { id: d.id, code: d.code, row: r.row, qids: ids }).then(function (x) {
        if (!x || !x.ok) { b.disabled = false; b.textContent = 'Try again'; ctx.toast(ctx.problem(x), null, true); return; }
        ctx.toast(x.n === 1 ? 'The answer is back.' : x.n + ' answers are back.');
        if (d.after) d.after();
        if (dlg === d && el('grHist')) historyDlg(d.id, d.code, d.name);
      }, function () { b.disabled = false; b.textContent = 'Try again'; ctx.toast(ctx.problem(null), null, true); });
    }

    /* ---------------- a new school year (under the list) ---------------- */
    var WORDS = 'new school year';
    function yearLink() { return '<button class="b link sm" type="button" data-gr="year">🎒 Start a new school year</button>'; }
    function yearDlg() {
      dlg = { kind: 'year' };
      ctx.layer('<h2>Start a new school year?</h2><ul class="gr-year"><li>Every assignment is cleared of <b>all</b> student answers and scores.</li><li>A copy of last year\'s work goes to a folder in your Google Drive first.</li><li>Your questions and settings stay. Scores are hidden and retakes are closed again.</li><li>Nothing is deleted in last year\'s Google Classrooms.</li></ul>' +
        '<div class="form-row"><label for="grYear">To clear it all, type <b>' + WORDS + '</b></label><input id="grYear" type="text" autocomplete="off" autofocus></div><div id="grYSay" role="status"></div><div class="dlg-foot"><button class="b" type="button" data-gr="close">Cancel</button><button class="b danger" type="button" data-gr="yearGo" disabled>Clear every student\'s work</button></div>', 'small');
    }
    function yearGo(b) {
      var d = dlg, box = el('grYear'), words = box.value;
      b.disabled = true; box.disabled = true;
      (function step(last, tries) {
        ctx.ask('checkNewYear', { confirm: words }).then(function (x) {
          var say = el('grYSay'); if (dlg !== d || !say) return;
          if (!x || !x.ok) { say.className = 'warn'; say.textContent = ctx.problem(x); b.disabled = false; box.disabled = false; return; }
          var y = x.year || {}, left = Number(y.left) || 0;
          if (left && (left !== last || tries < 3)) { say.className = 'okay'; say.textContent = 'Working... ' + left + ' to go. You can close this: it finishes by itself.'; setTimeout(function () { step(left, left === last ? tries + 1 : 0); }, 600); return; }
          say.className = (y.problems || []).length ? 'warn' : 'okay';
          say.innerHTML = (x.note ? 'This was already done today.' : left ? left + ' are left. They finish by themselves in a little while.' : 'Done. Every assignment is ready for new students.') + (y.folderUrl ? ' <a href="' + esc(y.folderUrl) + '" target="_blank" rel="noopener">Open last year\'s work</a>' : '') + ((y.problems || []).length ? '<br>' + (y.problems || []).map(function (p) { return esc(typeof p === 'string' ? p : (p.title || '') + ' ' + (p.why || p.message || '')); }).join('<br>') : '');
          b.hidden = true; b.previousElementSibling.textContent = 'Close'; ctx.reload();
        }, function () { var say = el('grYSay'); if (say) { say.className = 'warn'; say.textContent = ctx.problem(null); b.disabled = false; box.disabled = false; } });
      })(-1, 0);
    }

    /* ---------------- clicks ---------------- */
    ctx.root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gr]'); if (!b || b.disabled) return;
      var k = b.dataset.gr, id = b.dataset.id;
      e.stopPropagation();
      if (k === 'close') { dlg = null; ctx.close(); }
      else if (k === 'quarters') openQuarters(id);
      else if (k === 'qask') openQuarters(dlg.id, true);
      else if (k === 'qsave') saveQuarters(b);
      else if (k === 'due') dueDlg(id, b.dataset.c, b.dataset.p);
      else if (k === 'dueSave') { if (!el('grDay').value) { bad('grDSay', 'Pick a day first.'); return; } dueSend(b, { due: el('grDay').value + 'T' + (el('grTime').value || '23:59') }); }
      else if (k === 'dueNone') dueSend(b, { due: '' });
      else if (k === 'dueSame') dueSend(b, { same: true });
      else if (k === 'send') send(id, false);
      else if (k === 'back') backDlg(id);
      else if (k === 'backGo') { id = dlg.id; ctx.close(); send(id, true); }
      else if (k === 'put') putBack(b);
      else if (k === 'year') yearDlg();
      else if (k === 'yearGo') yearGo(b);
    }, true);
    ctx.root.addEventListener('change', function (e) { var t = e.target; if (t.dataset.grper) { per[t.dataset.grper] = t.value; delete said[t.dataset.grper]; ctx.render(); } }, true);
    ctx.root.addEventListener('input', function (e) {
      if (e.target.id !== 'grYear') return;
      var b = ctx.root.querySelector('[data-gr="yearGo"]'); if (b) b.disabled = e.target.value.trim().toLowerCase() !== WORDS;
    }, true);

    return { quarterHtml: quarterHtml, dueBtn: dueBtn, sendHtml: sendHtml, typeVals: typeVals, wayHtml: wayHtml, history: historyDlg, yearLink: yearLink };
  };

  /* ---------------- pieces for Results (assignments-results.js) ---------------- */
  var FIRST = { r: 'right', p: 'partly right', w: 'not right' };
  window.ASG_GRADES.num = num;
  // One student on one question: checks used, and how the first try went
  window.ASG_GRADES.tries = function (k, it) {
    var t = k.tries && k.tries[it.id]; if (!t) return '';
    return '<span class="gr-tries">' + (t[0] ? t[0] + (t[0] === 1 ? ' check used' : ' checks used') : 'No checks used') + (t[1] ? ' · first try ' + FIRST[t[1]] : '') + '</span>';
  };
  // One question, every student: { n, right, pct, checks } (null when nobody tried it)
  window.ASG_GRADES.first = function (kids, it) {
    var n = 0, r = 0, c = 0, m = 0;
    kids.forEach(function (k) { var t = k.tries && k.tries[it.id]; if (!t) return; m++; c += t[0]; if (t[1]) { n++; if (t[1] === 'r') r++; } });
    return m ? { n: n, right: r, pct: n ? Math.round(r / n * 100) : null, checks: Math.round(c / m * 10) / 10 } : null;
  };
  window.ASG_GRADES.late = function (k, outOf) {
    return k.late ? '<div class="gr-late">Late work: ' + num(k.late.onTime) + ' / ' + num(outOf) + ' at the due date, ' + num(k.late.now) + ' now. Late points lose ' + k.late.off + '%, so the grade is <b>' + num(k.late.grade) + ' / ' + num(outOf) + '</b>.</div>' : '';
  };
})();

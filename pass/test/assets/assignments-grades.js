/* My tests, the grades side of an assignment (2026-12-23; server: SelfCheckGrades.gs): when each class closes at the end of the quarter,
   the due date with a time for each class (the Due row, 2026-12-23) and a date for one class, Send grades now and Send and return for one period, Classwork's own usual settings, the Self-Check way of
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

  // ctx: { S, ask, problem, toast, render, layer(html, cls), close(), root, find(id), sv(id, key), has(id, key), isWork(a), className(p), periods(a), setInfo(id, info), reload(),
  //        setDue(id, {day, mode, time, times}, {due, dueDay, dues}) holds a new due date until Save, picking(id, key) = that setting was changed and not saved yet }
  window.ASG_GRADES = function (ctx) {
    var QT = null;   // the quarters and the class start times, as last heard (the same for every assignment)
    var picked = {};  // he pressed Quarter end (or another closing choice) on these and saved it since this page opened
    var Q = {}, per = {}, said = {}, dlg = null;
    function el(id) { return document.getElementById(id); }
    function bad(id, text) { var e = el(id); if (e) { e.className = text ? 'warn' : ''; e.textContent = text || ''; } }

    /* ---------------- closing at the end of the quarter (Assign tab) ---------------- */
    function askQuarter(id, again) {
      Q[id] = { at: Date.now(), data: again && Q[id] && Q[id].data || null, busy: true };
      ctx.ask('checkQuarters', { id: id }).then(function (x) { if (x && x.ok) { QT = x; setTimeout(function () { again2(id); }, 0); } Q[id] = { at: Date.now(), data: x && x.ok ? x : null, err: x && x.ok ? '' : ctx.problem(x) }; ctx.render(); },
        function () { Q[id] = { at: Date.now(), data: null, err: ctx.problem(null) }; ctx.render(); });
    }
    function quarterHtml(a) {
      if (ctx.sv(a.id, 'autoClose') !== QEND) return '';
      var q = Q[a.id], key = a.due + '|' + (a.testDue || 0) + '|' + ctx.periods(a).join();
      if (!q || q.key !== undefined && q.key !== key) { askQuarter(a.id, true); q = Q[a.id]; }
      q.key = key;
      var h = '<div class="arow"><span class="lbl">When each class closes<small>at the start of class</small></span><div class="gr-closes">', d = q.data;
      if (!d) h += '<span class="why">' + (q.err ? esc(q.err) : 'Looking up the quarter...') + '</span>';
      else if (d.stays && !picked[a.id] && !ctx.picking(a.id, 'autoClose')) h += '<span class="why">This one was made before assignments could close this way, so it stays open. Press Quarter end again and Save to close it then.</span>';
      else if (!d.closes.length) h += '<span class="why">Check classes above to see their closing times.</span>';
      else if (d.closes.some(function (c) { return !c.test; }) && !d.closes.some(function (c) { return c.at && !c.test; })) h += '<div class="warn">The last day of the quarter isn\'t known yet, so this stays open. ' + esc(d.problem || '') + ' Type the dates in Quarter dates.</div>';
      else h += d.closes.map(function (c) { return '<span class="gr-close"><b>' + esc(ctx.className(c.period)) + '</b> ' + (c.at ? esc(when(c.at)) + (c.at < Date.now() && a.open !== false ? ' (already past)' : '') : c.test ? 'stays open' : 'no date yet') + '</span>'; }).join('');
      return h + '<button class="b link sm" type="button" data-gr="quarters" data-id="' + esc(a.id) + '">Quarter dates and class times</button></div></div>';
    }
    function pName(p) { return 'Period ' + p; }
    function quartersDlg(d) {
      dlg = { kind: 'quarters', id: dlg.id, d: d };
      var P = d.periods, cell = function (row, p, v) { return '<td><input class="field" type="time" value="' + esc(v || '') + '" data-qt="' + row + '" data-p="' + p + '" data-was="' + esc(v || '') + '" aria-label="' + pName(p) + '"></td>'; };
      var h = '<h2>Quarter dates and class times</h2><p class="lede">Used for due dates and for closing when each class starts. The dates come from Google Classroom. Type a date only to change it. These are the same for every assignment. A due date you already saved keeps its times.</p>';
      if (d.problem) h += '<div class="warn">' + esc(d.problem) + ' Type the last day of each quarter below.</div>';
      h += '<div class="gr-scroll"><table class="gr-q"><tr><th></th><th>Last day</th>' + P.map(function (p) { return '<th>' + pName(p) + '</th>'; }).join('') + '</tr>';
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
        Q = {}; QT = x; ctx.close(); ctx.toast('Quarter dates saved.'); ctx.render();
      }, function () { b.disabled = false; bad('grQSay', ctx.problem(null)); });
    }

    /* ---------------- Due (Assign tab) ----------------
       One day, then "When each class starts" (a time for each class, from his class start times) or "Same time for every class" (as it always
       was). a.dueDay = that day when each class has its own time, a.dues = those times (a class that isn't in it: its start time), a.due = the
       latest. Nothing is saved until Save (ctx.setDue).
       The Test class (only for trying things out) never gets the others' date: none, or one of its own (a.testDue), set in the same small window
       as any class's own date and saved right there. Given only to it, a.due / a.dueDay are the day kept for classes picked later. */
    var TEST = 'Test';
    function hasTest(a) { return ctx.periods(a).indexOf(TEST) !== -1; }
    function testOnly(a) { var p = ctx.periods(a); return p.length > 0 && p.every(function (x) { return x === TEST; }); }
    function shownDue(a) { return testOnly(a) ? a.testDue || 0 : a.due || 0; }   // what counts as its due date on the list and everywhere it is said
    function testSay(a) {   // for the lines that say everything in words
      if (!hasTest(a)) return '';
      if (a.testDue) return ' The Test class is due <b>' + esc(when(a.testDue)) + '</b>.';
      return testOnly(a) ? ' <b>No due date</b> (just for trying things out).' : a.due || a.dueDay ? ' No due date for the Test class.' : '';
    }
    function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
    function msOf(d, t) { var x = new Date(d + 'T' + (t || '23:59')).getTime(); return isFinite(x) ? x : 0; }
    function dayName(d) { return new Date(d + 'T12:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); }
    // When this class starts that day, 'HH:MM' ('' = not known yet). The same rules as scGrTimeOn on the server.
    function startOf(d, p) {
      if (!QT) return '';
      var q = QT.quarters.filter(function (x) { return x.end === d; })[0] || {}, t = Object.assign({}, QT.usual, new Date(d + 'T12:00').getDay() === 4 ? QT.thursday : {}, q.own || {});
      return t[p] || Object.keys(t).filter(function (k) { return k !== 'Test' && t[k]; }).map(function (k) { return t[k]; }).sort()[0] || '23:59';
    }
    // Every class it is given to: { p, ms (0 = no due date), start, off (another day) }. from: whose classes (a after a class was picked)
    function dueRows(a, from) {
      return ctx.periods(from || a).map(function (p) {
        if (p === TEST) return { p: p, ms: a.testDue || 0, start: '', test: true };
        var s = startOf(a.dueDay, p), had = a.dues && a.dues[p], ms = had ? Math.max(0, had) : s ? msOf(a.dueDay, s) : -1;
        return { p: p, ms: ms, start: s, off: ms >= 0 && (!ms || day(ms) !== a.dueDay) };
      });
    }
    function timesOf(a, from) { return dueRows(a, from).map(function (r) { return r.p + ' ' + r.ms; }).join(); }
    function plainStarts(a) { return dueRows(a).every(function (r) { return r.test || r.ms < 0 || !r.off && hm(r.ms) === r.start; }); }
    function dueLine(a) {
      if (testOnly(a)) return 'For classes you pick later: due ' + (a.dueDay ? dayName(a.dueDay) + ' when each class starts' : when(a.due));
      return 'Due ' + dayName(a.dueDay) + (plainStarts(a) ? ' when each class starts' : ', each class at its own time');
    }
    function dueSay(a) {   // each class's own time is in the table under this line
      if (testOnly(a)) return testSay(a);
      return ' Due <b>' + esc(dayName(a.dueDay)) + (plainStarts(a) ? ' when each class starts' : '') + '</b>' + (plainStarts(a) ? '' : ', each class at its own time') + '.' + testSay(a);
    }
    // When one class is due (ms; 0 = no due date, -1 = its start time isn't known yet)
    function dueOn(a, p) { var r = dueRows(a).filter(function (x) { return x.p === p; })[0]; return r ? r.ms : -1; }
    function firstDue(a) {
      if (testOnly(a)) return a.testDue || 0;
      var r = a.dueDay ? dueRows(a).filter(function (x) { return x.ms > 0 && !x.test; })[0] : null; return r ? r.ms : a.due;
    }
    /* His usual dates (2026-12-24: "I need a separate way to add a due date and a close date. All my assignments are due one week after they
       assigned but I leave them open until the last day of the quarter"). Due = full credit until then; Closes = no more work at all; they are two
       rows. A Classwork with no due date gets the week by itself when he picks how it goes to Google Classroom, and one that never closes gets the
       last day of the quarter. Both show on the page and wait for Save. AUTO = the day put in this way: it follows the day it is posted until
       he picks another. NO = he took the due date off here, so it isn't put back. Never on one that is in Google Classroom already. */
    var AUTO = {}, NO = {}, FRESH = {}, SHUT = {};   // FRESH = put in on this visit, SHUT = its closing too
    // In the last week of a quarter: its last day, so the due date never comes after the work closed
    function lastBefore(from, to) { return (QT ? QT.quarters.map(function (q) { return q.end; }).filter(function (e) { return e && e > from && e < to; }).sort()[0] : '') || ''; }
    function weekDay(a, from) { from = from || ctx.givenAt(a); var d = new Date(from); d.setDate(d.getDate() + 7); return lastBefore(day(from), day(d.getTime())) || day(d.getTime()); }
    function weekDue(a) { var d = weekDay(a); if (a.dueDay !== d) dueClass(a, d, {}, !!a.dueDay && !plainStarts(a)); AUTO[a.id] = d; }
    function usual(a) {
      if (!a || a.game || testOnly(a) || !ctx.isWork(a) || ctx.given(a)) return;   // students have it already: nothing moves by itself. A review game never gets a due date or a closing day by itself
      var was = ctx.postedFor(a);
      // saved on an earlier visit as one week after its posting day: it still follows that day
      if (was && a.dueDay && AUTO[a.id] === undefined && a.dueDay === weekDay(a, was)) AUTO[a.id] = a.dueDay;
      if (a.dueDay && AUTO[a.id] === a.dueDay) weekDue(a);
      else if (a.due || a.dueDay || NO[a.id] || !ctx.givenNew(a)) return;
      else { weekDue(a); FRESH[a.id] = 1; }
      if (FRESH[a.id] && ctx.has(a.id, 'autoClose') && ctx.sv(a.id, 'autoClose') === 'Never' && !ctx.picking(a.id, 'autoClose')) { ctx.setClose(a.id, QEND); SHUT[a.id] = 1; }
    }
    // The quarter dates or his settings came after the due date was put in: worked out again, unless he saved it already
    function again2(id) { var a = ctx.find(id); if (a && AUTO[id] && ctx.posting(a)) { usual(a); ctx.render(); } }
    // Not yet picked again: what was put in by itself, and isn't saved, goes away with it
    function unusual(a) {
      if (FRESH[a.id] && AUTO[a.id] === a.dueDay) dueSame(a, '');
      if (SHUT[a.id]) ctx.dropClose(a.id);
      forgetAuto(a.id);
    }
    function forgetAuto(id) { delete AUTO[id]; delete NO[id]; delete FRESH[id]; delete SHUT[id]; }
    function needTimes(a) {
      if (QT) return '';
      if (!Q[a.id]) askQuarter(a.id);
      return Q[a.id].err || '';
    }
    function dueHtml(a) {
      var err = needTimes(a), id = ' data-id="' + esc(a.id) + '"', d = a.dueDay || (a.due ? day(a.due) : ''), wk = weekDay(a);
      if (testOnly(a)) return '<div class="arow"><span class="lbl">Due</span><div class="inl"><span class="why">' + (a.testDue ? esc(when(a.testDue)) + ', only for the Test class. Press Change in the table to move it.' : 'The Test class needs no due date. Press Set one in the table if you want to try one.') + '</span></div></div>';
      var h = '<div class="arow"><span class="lbl">Due<small>full credit until then</small></span><div class="inl"><input class="field" type="date" value="' + d + '" data-grd="day"' + id + ' data-fk="dueday" aria-label="Due day">';
      h += '<button class="b sm' + (d === wk ? ' on' : '') + '" type="button" data-gr="dweek"' + id + ' title="One week after students get it (or the last day of the quarter, if that comes first), when each class starts">' + (QT && QT.quarters.some(function (q) { return q.end === wk; }) ? 'Last day of the quarter' : ctx.given(a) ? '1 week from today' : '1 week after it\'s assigned') + ' (' + esc(dayName(wk)) + ')</button>';
      h += (d ? '<button class="b link" type="button" data-gr="dnone"' + id + '>No due date</button>' : '<span class="why">No due date. Pick a day to give it one.</span>') + (d && AUTO[a.id] === d && ctx.draft(a) ? '<span class="why">Counted from today. If you post the draft on a later day, change this too.</span>' : '')
        + (ctx.posting(a) && firstDue(a) && firstDue(a) <= ctx.givenAt(a) ? '<span class="warn">This is due before students get it.</span>' : '') + '</div></div>';
      var rest = restHtml(a, err);
      return h + '<div class="arow gr-due" data-due-rest="' + esc(a.id) + '"' + (rest ? '' : ' hidden') + '>' + rest + '</div>';
    }
    // Under the day: when each class starts, or one time for all. The times of single classes stay closed until he asks for them, or one is
    // not at its start time. '' = nothing to show (no due date). The Test class's own date is in the table (Set one).
    var TIMES = {};
    function restHtml(a, err) {
      if (!a.due && !a.dueDay || testOnly(a)) return '';
      var id = ' data-id="' + esc(a.id) + '"', cls = !!a.dueDay, seg = function (v, on, t) { return '<button type="button" class="' + (on ? 'on' : '') + '" data-gr="dmode"' + id + ' data-v="' + v + '" aria-pressed="' + on + '">' + t + '</button>'; };
      var h = '<span class="lbl">Time</span><div><div class="inl"><div class="seg">' + seg('class', cls, 'When each class starts') + seg('same', !cls, 'Same time for every class') + '</div>';
      if (!cls) return h + '<input class="field" type="time" value="' + hm(a.due) + '" data-grd="time"' + id + ' data-fk="duetime" aria-label="Due time"></div></div>';
      var rows = dueRows(a).filter(function (r) { return !r.test; }), open = TIMES[a.id] || !plainStarts(a);
      if (rows.length && !open) h += '<button class="b link sm" type="button" data-gr="dtimes"' + id + '>Different time for a class</button>';
      h += (ctx.sv(a.id, 'autoClose') === QEND ? '' : '<button class="b link sm" type="button" data-gr="quarters"' + id + '>Quarter dates and class times</button>') + '</div>';   // that row has its own
      if (err && !QT) h += '<div class="warn">' + esc(err) + ' Your class times could not be looked up. It still uses them when you press Save.</div>';
      if (!rows.length) return h + '<p class="why">Check classes above to see their times.</p></div>';
      if (!open) return h + '</div>';
      return h + '<div class="gr-times">' + rows.map(function (r) {
        var x = id + ' data-p="' + esc(r.p) + '"', name = '<b>' + esc(ctx.className(r.p)) + '</b>';
        if (r.off) return '<span class="gr-time off">' + name + '<span>' + esc(r.ms ? when(r.ms) : 'No due date') + '</span><button class="b link sm" type="button" data-gr="dstart"' + x + '>Same day as the others</button></span>';
        return '<label class="gr-time">' + name + '<input class="field" type="time" value="' + (r.ms > 0 ? hm(r.ms) : '') + '" data-grd="class"' + x + ' data-fk="due-' + esc(r.p) + '" aria-label="Due time for ' + esc(ctx.className(r.p)) + '">' +
          (r.ms > 0 && r.start && hm(r.ms) !== r.start ? '<button class="b link sm" type="button" data-gr="dstart"' + x + ' title="Back to when this class starts">Starts ' + esc(clock(msOf(a.dueDay, r.start))) + '</button>' : '') + '</label>';
      }).join('') + '</div></div>';
    }
    // The part under the day is drawn again right away, unless the cursor is in it
    function duePaint(a) {
      var e = document.querySelector('[data-due-rest="' + a.id + '"]');
      var d = document.querySelector('[data-grd="day"]');
      if (d && d !== document.activeElement) d.value = a.dueDay || (a.due ? day(a.due) : '');
      if (!e || e.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      e.innerHTML = restHtml(a, ''); e.hidden = !e.innerHTML;
    }
    function keepDue(a, spec, now) { ctx.setDue(a.id, spec, now); duePaint(a); }
    // Every class on this day. times: { period: 'HH:MM' } for the ones that don't go by their start time; keep: classes on another day stay there.
    function dueClass(a, d, times, stay) {
      var send = {}, dues = {}, last = 0, had = stay ? dueRows(a) : [];
      ctx.periods(a).forEach(function (p) {
        if (p === TEST) return;
        var r = had.filter(function (x) { return x.p === p; })[0], t = times[p] || (r && !r.off && r.ms > 0 ? hm(r.ms) : '') || startOf(d, p);
        if (r && r.off && !times[p]) { dues[p] = r.ms || -1; last = Math.max(last, r.ms); return; }
        if (!t) return;
        send[p] = t; dues[p] = msOf(d, t); last = Math.max(last, dues[p]);
      });
      keepDue(a, { day: d, mode: 'class', times: send }, { due: last || (testOnly(a) ? 0 : msOf(d)), dueDay: d, dues: dues });
    }
    function dueSame(a, d, t) { keepDue(a, { day: d, mode: 'same', time: t || '23:59' }, { due: d ? msOf(d, t) : 0, dueDay: '', dues: null }); }
    function onDue(t) {
      var a = ctx.find(t.dataset.id), k = t.dataset.grd, v = t.value;
      if (!a) return;
      if (k === 'day') {
        if (!v || v < '2000' || v === (a.dueDay || a.due && day(a.due))) return;   // empty, or a year still being typed
        if (a.due && !a.dueDay) dueSame(a, v, hm(a.due)); else dueClass(a, v, {});   // a new one starts on "when each class starts"; another day = that day's start times
      } else if (k === 'time') { if (v) dueSame(a, day(a.due), v); }
      else if (v) { var one = {}; one[t.dataset.p] = v; dueClass(a, a.dueDay, one, true); }
    }
    function duePress(k, b) {
      var a = ctx.find(b.dataset.id), one = {};
      if (!a) return;
      if (k === 'dtimes') { TIMES[a.id] = 1; duePaint(a); }
      else if (k === 'dweek') { delete NO[a.id]; weekDue(a); }
      else if (k === 'dnone') { NO[a.id] = 1; dueSame(a, ''); }
      else if (k === 'dmode') { if ((b.dataset.v === 'class') === !!a.dueDay) return; if (a.dueDay) dueSame(a, a.dueDay, '23:59'); else dueClass(a, day(a.due), {}); }
      else if (k === 'dstart') { one[b.dataset.p] = startOf(a.dueDay, b.dataset.p) || '23:59'; dueClass(a, a.dueDay, one, true); }
    }
    // The same choice for the picked ones on the list
    var B = { day: day(Date.now() + 7 * 86400000), way: 'class', time: '23:59' };
    function bulkHtml() {
      return '<span class="why">Due</span><input class="field" type="date" id="bulkDay" data-grb="day" value="' + B.day + '" aria-label="Due day for the picked"><select class="field" id="bulkWay" data-grb="way" aria-label="Due time for the picked"><option value="class">when each class starts</option><option value="same"' + (B.way === 'same' ? ' selected' : '') + '>at one time</option></select>' +
        '<input class="field" type="time" id="bulkTime" data-grb="time" value="' + B.time + '" aria-label="Due time"' + (B.way === 'same' ? '' : ' hidden') + '>';
    }
    function bulkDue() {
      if (!B.day) return null;
      return B.way === 'same' ? { due: B.day + 'T' + B.time + '@same', words: when(msOf(B.day, B.time)) } : { due: B.day + '@class', words: dayName(B.day) + ' when each class starts' };
    }

    /* ---------------- one class's due date (Assign, Each class right now) ---------------- */
    function dueBtn(a, c) { return c.state === 'deleted' ? '' : ' <button class="b link sm" type="button" data-gr="due" data-id="' + esc(a.id) + '" data-c="' + esc(c.courseId || c.id || '') + '" data-p="' + esc(c.period) + '">' + (c.period === TEST && !c.due ? 'Set one' : 'Change') + '</button>'; }
    function dueDlg(id, course, p) {
      var a = ctx.find(id), cr = ctx.S.D[id] && ctx.S.D[id].cr, c = cr && cr.classes.filter(function (x) { return String(x.period) === p && (!course || (x.courseId || x.id) === course); })[0], test = p === TEST;
      if (!c && test) c = { period: p, due: a && a.testDue || 0 };   // picked just now, or Classroom has not answered yet
      if (!a || !c) return;
      dlg = { kind: 'due', id: id, course: course || String(c.courseId || ''), p: p };
      var posted = c.state === 'PUBLISHED' || c.state === 'DRAFT', at = c.due || (test ? 0 : a.due);
      ctx.layer('<h2>Due date for ' + esc(ctx.className(p)) + '</h2><p class="lede">Only this class. ' + (posted ? 'It changes in Google Classroom right away.' : 'It is used when this goes to Google Classroom.') + (test ? ' Without one it stays open for trying things out. With one, it closes by it if you picked a closing choice.' : ' Late work for this class goes by this date.') + '</p>' +
        '<div class="inl"><input class="field" id="grDay" type="date" value="' + (at ? day(at) : '') + '" aria-label="Due day"><input class="field" id="grTime" type="time" value="' + (at ? hm(at) : '23:59') + '" aria-label="Due time"></div><div id="grDSay"></div>' +
        '<div class="inl mt">' + (test && !at ? '' : '<button class="b sm" type="button" data-gr="dueNone">No due date for this class</button>') + (c.ownDue && !test ? '<button class="b sm" type="button" data-gr="dueSame">' + (a.dueDay ? 'When this class starts on ' + esc(dayName(a.dueDay)) : 'Same as the other classes (' + (a.due ? esc(when(a.due)) : 'no due date') + ')') + '</button>' : '') + '</div>' +
        '<div class="dlg-foot"><button class="b" type="button" data-gr="close">Cancel</button><button class="b main" type="button" data-gr="dueSave">Save</button></div>', 'small');
    }
    function dueSend(b, more) {
      var d = dlg, req = Object.assign({ id: d.id, course: d.course, period: d.p }, more);
      b.disabled = true; bad('grDSay', '');
      ctx.ask('checkDueSet', req).then(function (x) {
        if (!x || !x.ok) { b.disabled = false; bad('grDSay', ctx.problem(x)); return; }
        var a = ctx.find(d.id);
        if (a && d.p === TEST) a.testDue = more.due ? new Date(more.due).getTime() || 0 : 0;
        else if (a && a.dueDay) { a.dues = null; ctx.reload(); }   // the list has every class's time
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
      var game = !!(ctx.find(id) || {}).game;   // a review game's answers stand as they were given: nothing to put back
      ctx.layer('<h2>Answer history: ' + esc(name) + '</h2><div id="grHist"><p class="why">Loading...</p></div><div class="dlg-foot"><button class="b" type="button" data-gr="close">Close</button></div>', 'gr-hist');
      ctx.ask('checkHistory', { id: id, code: code }).then(function (x) {
        var e = el('grHist'); if (!e) return;
        if (!x || !x.ok) { e.innerHTML = '<div class="warn">' + esc(ctx.problem(x)) + '</div>'; return; }
        if (!x.list.length) { e.innerHTML = '<p class="why">Nothing here yet. Each check and each time they turn it in is kept from now on.</p>'; return; }
        dlg.list = x.list;
        e.innerHTML = (game ? '<p class="lede">Newest first: what they picked, each time it was saved.</p>' : '<p class="lede">Newest first. If answers were lost, open a line and put them back. What they have now is kept here too. If the student has it open, ask them to reload the page after.</p>') + x.list.map(function (r, i) {
          var diff = r.answers.filter(function (y) { return !y.same; });
          return '<details class="gr-line"' + (i === 0 ? ' open' : '') + '><summary><b>' + esc(r.at ? stamp(r.at) : 'Earlier') + '</b> ' + esc(r.what) + ' <span class="why">' + (r.answers.length === 1 ? 'question ' + r.answers[0].n : r.answers.length + ' answers') + (game ? '' : diff.length ? ', ' + diff.length + ' different now' : ', same as now') + '</span></summary>' +
            r.answers.map(function (y) { return '<div class="gr-a"><span class="gr-n">Q' + y.n + '</span><span class="gr-t">' + esc(y.text) + '</span>' + (game ? '' : y.same ? '<span class="why">same as now</span>' : '<button class="b sm" type="button" data-gr="put" data-i="' + i + '" data-q="' + esc(y.id) + '">Put back</button>') + '</div>'; }).join('') +
            (diff.length > 1 && !game ? '<button class="b sm main" type="button" data-gr="put" data-i="' + i + '">Put back all ' + diff.length + '</button>' : '') + '</details>';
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
      else if (/^d(week|none|mode|start|times)$/.test(k)) duePress(k, b);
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
    ctx.root.addEventListener('change', function (e) { var t = e.target; if (t.dataset.grd) onDue(t); if (t.dataset.grb) { B[t.dataset.grb] = t.value || (t.dataset.grb === 'time' ? '23:59' : ''); if (el('bulkTime')) el('bulkTime').hidden = B.way !== 'same'; } if (t.dataset.grper) { per[t.dataset.grper] = t.value; delete said[t.dataset.grper]; ctx.render(); } }, true);
    ctx.root.addEventListener('input', function (e) {
      if (e.target.id !== 'grYear') return;
      var b = ctx.root.querySelector('[data-gr="yearGo"]'); if (b) b.disabled = e.target.value.trim().toLowerCase() !== WORDS;
    }, true);

    return { testOnly: testOnly, testSay: testSay, shownDue: shownDue, dueHtml: dueHtml, dueSay: dueSay, dueLine: dueLine, dueOn: dueOn, firstDue: firstDue, times: timesOf, bulkHtml: bulkHtml, bulkDue: bulkDue, usual: usual, forget: function (id, close) { delete Q[id]; if (close) picked[id] = 1; }, unusual: unusual, dropped: forgetAuto, quarterDay: function (d) { return !!QT && QT.quarters.some(function (q) { return q.end === d; }); }, quarterHtml: quarterHtml, dueBtn: dueBtn, sendHtml: sendHtml, typeVals: typeVals, wayHtml: wayHtml, history: historyDlg, yearLink: yearLink };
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

/* DISPUTE AN ANSWER (2026-12-22; the old Self-Check's contest.js): "Think your answer is right? Dispute it" under a missed or partly
   right answer, after a Check (Classwork) and on the results. The sheet decides whether it may be sent (SelfCheckDispute.gs) and sends
   back dq { on, sent: { question: [{ a: the answer, at, st: open | full | points | keep, re, pts, of, now, alt: kept beside the answer that counts }] } } with every save, so
   the teacher's decision and reply show up here by themselves. self-check-test.js makes one: SCK_DISPUTE(ctx). */
(function () {
  'use strict';
  function trim(v) { return String(v == null ? '' : v).trim(); }
  // An answer as the sheet keeps it: a mixed question's boxes are trimmed one by one.
  function tidy(it, v) {
    v = trim(v);
    if (it.kind !== 'mixed' || v.charAt(0) !== '[') return v;
    try { return JSON.stringify(JSON.parse(v).map(trim)); } catch (e) { return v; }
  }

  // ctx: { el, button, modal, ask(action, data), problem(r), num, stamp, id(), saving(), saveNow(), words(it, answer), name(it), answer(it),
  //        check(it) -> its shown result, full(it, answer), notFull(it, the result before), result(it), repaint(it) }
  window.SCK_DISPUTE = function (ctx) {
    var el = ctx.el, on = false, sent = {}, gave = {}, spots = {};   // spots: each question's line on the page

    function load(dq) { on = !!(dq && dq.on); sent = dq && dq.sent || {}; gave = {}; }
    function find(it, answer) { return (sent[it.id] || []).filter(function (d) { return tidy(it, d.a) === tidy(it, answer); })[0] || null; }
    function can(it) { return on && !/^(draw|note|upload|stars)$/.test(it.kind) && it.points !== 0; }

    // The page's own copy of that answer when only spaces are different
    function asHere(it, a) { var here = ctx.answer(it); return tidy(it, here) === tidy(it, a) ? here : a; }
    // Full credit locks that answer on the sheet, so the page shows that same one; taken back, it opens again.
    function apply(items) {
      items.forEach(function (it) {
        var d = (sent[it.id] || []).filter(function (x) { return x.st === 'full' && x.now; })[0];
        if (d) { gave[it.id] = gave[it.id] || { was: ctx.result(it) }; ctx.full(it, asHere(it, d.a)); } else if (gave[it.id]) { var was = gave[it.id].was; delete gave[it.id]; if (was && was.a != null) was.a = asHere(it, was.a); ctx.notFull(it, was); }
      });
    }
    function got(dq, items) { if (!dq) return; on = !!dq.on; sent = dq.sent || {}; if (items) apply(items); }

    function said(box, d) {
      box.classList.add('said');
      var t = d.st === 'full' ? 'You disputed this answer, and your teacher gave it full credit.' :
        d.st === 'points' ? 'You disputed this answer. Your teacher looked at it' + (d.pts == null ? '.' : ' and gave it ' + ctx.num(d.pts) + ' of ' + ctx.num(d.of) + ' points.') :
        d.st === 'keep' ? 'You disputed this answer. Your teacher looked at it, and the score stays the same.' :
        'You disputed this answer (' + ctx.stamp(d.at) + '). Your teacher will look at it.';
      box.appendChild(el('p', 'sck-dpsaid', t));
      if (d.re) box.appendChild(el('p', 'sck-dpreply', 'Your teacher replied: ' + d.re));
    }
    function link(box, it) {
      var b = el('button', 'sck-dplink', 'Think your answer is right? Dispute it');
      b.type = 'button';
      b.addEventListener('click', function () { ask(it, box); });
      box.appendChild(b);
    }
    // One line under an answer: the link, or what happened with its dispute. missed: the page shows this answer as missed.
    function fill(box, it, missed) {
      var d = find(it, ctx.answer(it));
      box.textContent = '';
      box.classList.remove('said');
      if (d && (on || d.st !== 'open')) said(box, d);
      else if (missed && can(it) && trim(ctx.answer(it))) link(box, it);
    }
    // During the work: at the end of the row with Check answer (the link), or a line of its own under it (what happened).
    function add(it, home) { var spot = spots[it.id] = el('div', 'sck-dp'); spot.it = it; spot.key = ''; home.appendChild(spot); }
    function paint(it) {
      var spot = spots[it.id];
      if (!spot) return;
      var c = ctx.check(it), missed = !!c && /^(partial|incorrect)$/.test(c.status), d = find(it, ctx.answer(it));
      var key = JSON.stringify([missed, d, on]);
      if (spot.key === key) return;
      spot.key = key;
      fill(spot, it, missed);
    }
    // A disputed answer that scored lower than the one that counts: turned in while fixing, and still the teacher's to decide.
    function beside(box, it, d) {
      var w = ctx.words(it, d.a).replace(/\s+/g, ' ').trim();
      box.appendChild(el('p', 'sck-dpsaid', 'You also disputed another answer: "' + (w.length > 160 ? w.slice(0, 157) + '...' : w) + '". ' +
        (d.st === 'open' ? 'Your teacher will look at it. If it earns more points, it will count instead.' :
          'Your teacher looked at it' + (d.st === 'points' && d.pts != null ? ' and gave it ' + ctx.num(d.pts) + ' of ' + ctx.num(d.of) + ' points' : '') + '. The answer above still counts.')));
      if (d.re) box.appendChild(el('p', 'sck-dpreply', 'Your teacher replied: ' + d.re));
    }
    // On the results.
    function line(it, o) {
      var box = el('div', 'sck-dp');
      fill(box, it, /^(partial|incorrect)$/.test(o.status) && !o.waiting && !o.unscored);
      (sent[it.id] || []).forEach(function (d) { if (d.alt && (on || d.st !== 'open')) beside(box, it, d); });
      return box;
    }

    function ask(it, box) {
      var answer = ctx.answer(it), body = el('div', 'sck-dpbox'), note = el('textarea'), msg = el('p', 'sck-dpmsg'), busy = false, send, m, over = false;
      body.appendChild(el('p', null, 'Think your answer is right and it was marked wrong? Send it to your teacher, who can give you more points.'));
      body.appendChild(el('b', null, 'Your answer'));
      body.appendChild(el('div', 'sck-dpans', ctx.words(it, answer).trim()));
      var lb = el('label', null, 'Why is your answer right? (You can leave this blank.)');
      note.id = 'sckDpWhy'; lb.htmlFor = note.id; note.maxLength = 400;
      body.appendChild(lb); body.appendChild(note);
      msg.setAttribute('role', 'status'); body.appendChild(msg);
      var stop = function (text) { busy = false; send.disabled = false; msg.textContent = text; };
      var go = function (t0) {
        if (over || !m.card.isConnected) return;
        // the newest answer must be on the sheet first
        if (ctx.saving()) {
          if (Date.now() - t0 > 60000) { stop('Your answer is still saving. Wait a minute, then press Send again.'); return; }
          msg.textContent = 'Saving your answer first...';
          ctx.saveNow();
          setTimeout(function () { go(t0); }, 500);
          return;
        }
        msg.textContent = 'Sending...';
        ctx.ask('checkTestDispute', { id: ctx.id(), qid: it.id, answer: answer, note: note.value }).then(function (r) {
          if (r && r.ok && r.preview) { stop('Preview: nothing is sent. A student\'s dispute shows up in Results, Disputes.'); return; }
          if (!r || !r.ok) { stop(r && r.message || ctx.problem(r)); return; }
          over = true;
          got(r.dq);
          m.close();
          if (box === spots[it.id]) { box.key = ''; paint(it); } else { var more = line(it, { status: '' }); box.parentNode.replaceChild(more, box); }
          ctx.repaint(it);
          ctx.sayIt('Sent. Your teacher will look at it.');
        }, function () { stop(ctx.problem(null)); });
      };
      m = ctx.modal('Dispute ' + ctx.name(it), body, [
        { label: 'Cancel', cls: 'soft', go: function () { over = true; } },
        { label: 'Send to my teacher', cls: 'go', keep: true, go: function () { if (busy) return; busy = true; send.disabled = true; go(Date.now()); } }
      ], { focus: note });
      send = m.card.querySelector('.sck-ts-btn.go');
    }
    return { load: load, got: got, apply: apply, add: add, paint: paint, line: line };
  };
})();

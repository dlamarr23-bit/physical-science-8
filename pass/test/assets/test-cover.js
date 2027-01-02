/* THE START SCREEN BEFORE GOOGLE ANSWERS (Donny, 2026-12-31: "try to speed up opening of assignment"). Google needs 3 to 5 seconds, but the title, the
   directions, the picture and the numbers are the same for everybody, so the class website keeps a copy (GET /api/cover/<id>, SelfCheckCover.gs and
   app-source/server/cover.js in physical-science-8). It is on the page in about half a second, and students read while the questions come behind it.
     Google's answer always takes its place (closed, the due date, a password). Start pressed before it is here: the loading screen until it is, then
   the questions open by themselves. Never on a device where this student has started or turned it in: those go straight to their work, as before.
     window.SCK_COVER: words(card, o) = the part of the start screen both draw (self-check-test.js, showStart); early() = Start was pressed, answered once;
   off() = something else takes its place; mark(id, how) = '' | 's' started | 'd' turned in, for this student on this device. */
(function () {
  'use strict';
  var CP = window.IS8ClassPass, LOAD = window.SCK_LOAD || {}, KEY = 'ps8-cover-seen', UNLIMITED = 999;
  var over = false, pressed = false, shown = false, full = false, slow = 0;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function plural(n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); }

  /* ---- the words of the start screen: directions and picture side by side, the numbers, the tools, the rules ---- */
  // o: { A: { points, part2 }, T: the test's rules, intro, count, attempt: this try's number or 0 }
  function words(card, o) {
    var T = o.T, lead = card, W = function (t) { return T.label === 'Classwork' ? t.replace(/\b([Aa])n assessment\b/g, '$1 classwork').replace(/\bassessment\b/g, 'classwork').replace(/\bAssessment\b/g, 'Classwork') : t; };
    // The directions and the picture sit side by side, so the start screen fits without scrolling.
    if (o.intro && T.picture) { lead = el('div', 'sck-ts-startrow'); card.appendChild(lead); }
    if (o.intro) lead.appendChild(window.SCK_RICH ? SCK_RICH.into(el('div', 'sck-ts-intro'), o.intro) : el('div', 'sck-ts-intro', o.intro));   // formatted directions (self-check-rich.js)
    if (T.picture) { var pic = el('img', 'sck-ts-startpic'); pic.src = T.picture; pic.alt = ''; lead.appendChild(pic); }
    var facts = el('dl', 'sck-ts-facts');
    function fact(k, v) { var d = el('div'); d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, v)); facts.appendChild(d); }
    fact('Questions', String(o.count));
    fact('Points', String(o.A.points));
    fact('Time limit', T.minutes ? plural(T.minutes, 'minute') : 'None');
    fact('Attempts', o.attempt && T.attempts > 1 ? 'Attempt ' + o.attempt + (T.attempts >= UNLIMITED ? '' : ' of ' + T.attempts) : T.attempts >= UNLIMITED ? 'Unlimited' : String(T.attempts || 1));
    card.appendChild(facts);
    var tl = (T.tools || []).slice(); if (T.calc) tl.push(T.calc.toLowerCase() + ' calculator'); if (T.reference) tl.push('reference sheet');
    if (tl.length) {
      var tp = el('p', 'sck-ts-toolsline');
      tp.appendChild(el('b', null, 'Tools you can use: '));
      tp.appendChild(document.createTextNode(tl.map(function (x, k) { return k ? x.toLowerCase() : x; }).join(', ') + '.'));
      card.appendChild(tp);
    }
    var rules = [];
    if (T.minutes) rules.push('The clock starts when you press Start and keeps running if you leave the page.');
    if (T.leave !== 'off') rules.push((T.free ? '' : W('The assessment opens full screen, and it stays covered until it is full screen again. ')) + W('If you leave the assessment page') + (T.free ? '' : ' or put it side by side with something else') + ', your teacher can see it' + (T.leave === 'pause' ? ', and after ' + plural(T.leaveMax, 'time') + W(' your assessment pauses.') : '.'));
    if (T.leave !== 'off') rules.push('Using the GoGuardian button at the top doesn\'t count as leaving.');
    if (T.oneSitting) rules.push(W('Finish in one sitting: if you close or reload the page, your assessment pauses until your teacher lets you back in.'));
    if (T.noBack) rules.push('You can\'t go back to a question once you move on.');
    if (o.A.part2) rules.unshift('These are the questions after the video. The video is beside them, so you can watch any part again. Both parts make one grade.');
    if (rules.length) { var ul = el('ul', 'sck-ts-rules'); rules.forEach(function (r) { ul.appendChild(el('li', null, r)); }); card.appendChild(ul); }
  }

  /* ---- what this student has done with it on this device: { "<id>": [whose, 's' | 'd', when] } ---- */
  function seen() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function whose() { return CP && CP.mark ? CP.mark() : ''; }
  function mark(id, how) {
    if (!id || !whose()) return;
    var all = seen(), was = all[id];
    if (how ? was && was[0] === whose() && was[1] === how : !was) return;
    if (how) all[id] = [whose(), how, Date.now()]; else delete all[id];
    var ids = Object.keys(all).sort(function (a, b) { return all[b][2] - all[a][2]; });
    ids.slice(60).forEach(function (k) { delete all[k]; });
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* the loading screen as before, or the start screen first */ }
  }

  /* ---- the screen itself ---- */
  function off() { over = true; clearInterval(slow); }
  function leaveFull() { if (!full) return; full = false; try { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); } catch (e) { /* fine */ } }
  function draw(id, c) {
    var root = document.getElementById('sckRoot'), T = c && c.test, was = seen()[id], s = CP.who(), teacher = s.teacher;
    if (over || !root || !T || c.none || (!teacher && was && was[0] === whose())) return;
    shown = true;
    root.innerHTML = '';
    root.className = 'sck-root sck-ts';
    document.title = c.title + ' | Classwork';
    if (window.PAGE_STYLES) PAGE_STYLES.use(c.styles !== false);
    document.documentElement.classList.add('classwork');
    var card = el('section', 'sck-ts-start sck-ts-cover'), top = el('div', 'sck-ts-starttop'), name = s.user && s.user.first ? ((s.user.first || '') + (s.user.lastInitial ? ' ' + s.user.lastInitial + '.' : '')).trim() : '';
    if (teacher) {
      var tb = el('div', 'sck-ts-tbar'), mid = el('span', 'sck-ts-tgrow');
      tb.appendChild(el('span', 'sck-ts-ttag', 'Teacher preview'));
      mid.appendChild(el('span', 'sck-ts-tnote', 'This is what students see. Nothing you answer here is saved.'));
      tb.appendChild(mid);
      root.appendChild(tb);
    }
    top.appendChild(el('span', 'sck-ts-type', 'Classwork'));
    // (the box is as wide as what is in it, so the same links and buttons are here as on the real one)
    var end = el('span', 'sck-ts-whoend'), who = el('span', 'sck-ts-who', teacher ? '' : name ? 'Signed in as ' + name : 'Signed in with Class Pass'), links = window.SCK_SESSION, out = links && links.outLink(teacher);
    if (out) who.appendChild(out);
    end.appendChild(who);
    if (links) end.appendChild(links.helpLink('sck-ts-btn soft small help'));
    top.appendChild(end);
    card.appendChild(top);
    card.appendChild(el('h1', 'sck-ts-title', c.title));
    if (c.due) card.appendChild(el('p', 'sck-ts-due wait', 'Getting your due date...'));
    words(card, { A: c, T: T, intro: c.intro, count: T.count, attempt: 0 });
    var msg = el('p', 'sck-ts-msg', 'Your questions are on the way.'), row = el('div', 'sck-ts-startbtns'), go = el('button', 'sck-ts-btn go', 'Start classwork'), t0 = Date.now();
    msg.setAttribute('role', 'status');
    card.appendChild(msg);
    go.type = 'button';
    go.addEventListener('click', function () { press(T); });
    var back = el('a', 'sck-ts-btn soft', teacher ? 'Close preview' : 'Back to Google Classroom');
    back.href = teacher ? '/pass/tests/#assignments' : 'https://classroom.google.com/h';
    if (teacher) back.addEventListener('click', function (e) { if (window.opener && !window.opener.closed) { e.preventDefault(); window.close(); } });
    row.appendChild(back);
    row.appendChild(go);
    card.appendChild(row);
    root.appendChild(card);
    if (window.PAGE_STYLES) PAGE_STYLES.pick(top);
    slow = setInterval(function () { var t = Date.now() - t0; if (t > 8000) msg.textContent = t > 25000 ? 'This is taking longer than usual. Reload the page to try again.' : 'Still getting your questions. Your screen is not frozen.'; }, 1000);
    if (LOAD.done) LOAD.done();
    go.focus();
  }
  function press(T) {
    if (pressed || over) return;
    pressed = true;
    // Full screen has to be asked for in the click itself: by the time the questions are here it is too late (startFull in self-check-test.js)
    try { if (T.leave !== 'off' && document.fullscreenEnabled && !document.fullscreenElement) { full = true; document.documentElement.requestFullscreen().catch(function () { full = false; }); } } catch (e) { full = false; }
    if (LOAD.again) LOAD.again('open');
  }

  window.SCK_COVER = { words: words, mark: mark, off: function () { off(); leaveFull(); },
    // Google's answer is here. true = Start was pressed already. Whoever asks takes care of the full screen from now on
    early: function () { off(); var p = pressed; pressed = false; if (p) full = false; return p; }, shown: function () { return shown; } };

  var cover = CP && CP.cover && CP.cover();
  if (cover) cover.p.then(function (c) { draw(cover.id, c); }).catch(function (e) { if (window.console) console.warn('cover: ' + (e && e.message || e)); });
})();

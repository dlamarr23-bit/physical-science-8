/* Copy from Pear (Donny, 2026-12-19): what the "Copy from Pear" bookmark runs on a Pear Assessment page
   (assessment.peardeck.com). My tests turns the test into questions (pear-import.js, assignments-page.js pearReceive).
   1. It finds the open test's ID in the page address (Pear's Review and Edit pages have it).
   2. It reads that test from Pear's own server the way Pear's page does, with the sign-in Pear's page already keeps
      (localStorage "tokens"). The sign-in is used only for that one read and never leaves Pear's page.
   3. It shows a small box; "Open on my Launchpad" opens the tests page (/pass/tests/#pear, which goes on to the Launchpad once the test is made) in a new tab and hands it the test, only to that tab
      and only once that tab says it is ready (postMessage, checked both ways by origin).
   No browser pop-ups: everything it says is in its box. The bookmark itself (made by My tests, pearHelpDlg) only loads
   this file, so a fix here reaches the bookmark without making it again. */
(function () {
  // My tests is the page next to this file (/pass/tests/ on the class website and in the practice copy)
  var HOME = 'https://physical-science-8.pages.dev', DIR = '/pass/tests/';
  try {
    var me = document.currentScript && document.currentScript.src;
    if (me) { var u = new URL(me); HOME = u.origin; DIR = u.pathname.replace(/[^\/]*$/, ''); }
  } catch (e) { /* keep the class website */ }
  if (typeof window.PEAR_COPY_HOME === 'string' && /^https?:\/\/[^\/\s]+$/.test(window.PEAR_COPY_HOME)) { HOME = window.PEAR_COPY_HOME; DIR = '/pass/tests/'; }   // a practice copy on this computer
  var PAGE = HOME + DIR + '#pear';
  var DROP = ['tts', 'alignment', 'hints', 'variable', 'tags', 'authorDifficulty', 'depthOfKnowledge', 'bloomsTaxonomy', 'analytics', 'versionId', 'previousQuestionId', 'standards', 'curriculums', 'collections', 'authors', 'sharedWith', 'createdBy'];

  var old = document.getElementById('ps8PearBox');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  if (window.__ps8PearListen) { window.removeEventListener('message', window.__ps8PearListen); window.__ps8PearListen = null; }

  var box = document.createElement('div');
  box.id = 'ps8PearBox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Copy from Pear');
  box.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2147483647;width:360px;max-width:calc(100vw - 32px);box-sizing:border-box;background:#fff;color:#14213d;' +
    'border:3px solid #1d3f73;border-radius:16px;box-shadow:0 14px 44px rgba(0,0,0,.35);font:15px/1.45 Poppins,"Segoe UI",Arial,sans-serif;padding:16px 18px;text-align:left';
  var head = document.createElement('div');
  head.style.cssText = 'display:flex;align-items:center;gap:8px;font-weight:800;font-size:17px;margin:0 0 8px';
  head.appendChild(document.createTextNode('Copy from Pear'));
  var grow = document.createElement('span'); grow.style.flex = '1'; head.appendChild(grow);
  var x = document.createElement('button');
  x.type = 'button'; x.textContent = '\u00d7'; x.setAttribute('aria-label', 'Close');
  x.style.cssText = 'border:0;background:none;font-size:24px;line-height:1;cursor:pointer;color:#14213d;padding:0 4px';
  x.onclick = function () { close(); };
  head.appendChild(x);
  var body = document.createElement('div');
  var foot = document.createElement('div');
  foot.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap';
  box.appendChild(head); box.appendChild(body); box.appendChild(foot);
  document.body.appendChild(box);

  function close() {
    if (box.parentNode) box.parentNode.removeChild(box);
    if (window.__ps8PearListen) { window.removeEventListener('message', window.__ps8PearListen); window.__ps8PearListen = null; }
  }
  // parts: strings, or [text, true] for bold
  function say(parts, buttons, bad) {
    body.textContent = '';
    var p = document.createElement('p');
    p.style.cssText = 'margin:0;color:' + (bad ? '#9b1c1c' : '#14213d');
    (Array.isArray(parts) ? parts : [parts]).forEach(function (t) {
      if (Array.isArray(t)) { var b = document.createElement('b'); b.textContent = t[0]; p.appendChild(b); }
      else p.appendChild(document.createTextNode(t));
    });
    body.appendChild(p);
    foot.textContent = '';
    (buttons || [['Close', close]]).forEach(function (bt, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = bt[0];
      b.style.cssText = 'font:700 15px Poppins,"Segoe UI",Arial,sans-serif;border-radius:10px;padding:9px 16px;cursor:pointer;' +
        (i === (buttons || []).length - 1 && buttons ? 'background:#1d3f73;color:#fff;border:2px solid #1d3f73' : 'background:#fff;color:#1d3f73;border:2px solid #1d3f73');
      b.onclick = bt[1];
      foot.appendChild(b);
    });
  }

  if (!/(^|\.)(peardeck|edulastic)\.com$/i.test(location.hostname)) {
    say(['This button works on Pear Assessment. Open one of your assessments there (Test library, then click the test), then click ', ['Copy from Pear'], ' again.']);
    return;
  }
  var path = location.pathname + location.hash;
  var at = path.indexOf('/tests/'), ids = (at === -1 ? '' : path.slice(at)).match(/[0-9a-f]{24}/g);
  var id = ids && ids[0];
  if (!id) {
    say(['Open the assessment first: in Pear, go to your Test library and click the assessment so it opens (its Review page). Then click ', ['Copy from Pear'], ' again.']);
    return;
  }
  var tok = '';
  try {
    var keys = JSON.parse(localStorage.getItem('tokens') || '[]');
    var key = keys.filter(function (k) { return /role:teacher/.test(k); })[0] || keys[0];
    tok = key ? localStorage.getItem(key) || '' : '';
  } catch (e) { tok = ''; }
  if (!tok) { say('Pear isn\'t signed in on this tab. Sign in to Pear, open the assessment, then try again.', null, true); return; }

  say('Reading the assessment from Pear...', [['Close', close]]);
  fetch('/api/test/' + id + '?data=true&requestLatest=true', { headers: { Authorization: tok }, credentials: 'include' }).then(function (r) {
    if (r.status === 401 || r.status === 403) throw new Error('Pear wouldn\'t share this assessment with this sign-in. Reload the Pear page, then try again.');
    if (!r.ok) throw new Error('Pear didn\'t send the assessment (error ' + r.status + '). Reload the Pear page, then try again.');
    return r.json();
  }).then(function (j) {
    var t = j && (j.result || j);
    if (!t || !Array.isArray(t.itemGroups)) throw new Error('Pear sent something that isn\'t an assessment. Open the assessment\'s Review page, then try again.');
    var slim = JSON.parse(JSON.stringify({ title: t.title, itemGroups: t.itemGroups.map(function (g) {
      return { groupName: g.groupName, items: (g.items || []).map(function (it) {
        return { itemLevelScoring: it.itemLevelScoring, itemLevelScore: it.itemLevelScore, maxScore: it.maxScore, data: { questions: (it.data && it.data.questions) || [], resources: (it.data && it.data.resources) || [] } };
      }) };
    }) }, function (k, v) { return DROP.indexOf(k) !== -1 ? undefined : v; }));
    var n = 0;
    slim.itemGroups.forEach(function (g) { g.items.forEach(function (it) { it.data.questions.forEach(function (q) { if (q && !/^(passage|sectionLabel|text|video|protractor|calculator|ruler)$/.test(q.type)) n++; }); }); });
    if (!n) throw new Error('This assessment has no questions yet.');
    var title = String(t.title || 'this assessment').replace(/\s+/g, ' ').trim();
    var w = null;
    var ready = function () {
      say([[title], ': ' + n + ' question' + (n === 1 ? '' : 's') + ' ready.'], [['Close', close], ['Open on my Launchpad', open]]);
    };
    var open = function () {
      w = window.open(PAGE, '_blank');   // always a new tab, so it always knows this Pear tab opened it
      if (!w) { say('Chrome kept the new tab from opening. Click Open on my Launchpad again.', [['Close', close], ['Open on my Launchpad', open]], true); return; }
      // Signing in leaves that page, and the new tab may forget this one, so the test can't always go over by itself then: click again
      say(['Your Launchpad is opening in a new tab and the assessment goes over by itself. If it asks you to sign in, sign in, then come back here and click ', ['Open on my Launchpad'], ' again.'], [['Close', close], ['Open on my Launchpad', open]]);
    };
    window.__ps8PearListen = function (e) {
      if (e.origin !== HOME || !w || e.source !== w || !e.data || typeof e.data !== 'object') return;
      if (e.data.ps8Pear === 'ready') w.postMessage({ ps8Pear: 'test', from: 'pear', test: slim }, HOME);
      else if (e.data.ps8Pear === 'got') say([[title], ' went over. Finish there: check the name, then click Make the assessment. You can close this box.'], [['Close', close]]);
    };
    window.addEventListener('message', window.__ps8PearListen);
    ready();
  }).catch(function (err) {
    say(String((err && err.message) || 'Pear didn\'t answer. Reload the Pear page, then try again.').replace(/^TypeError: .*/, 'Pear didn\'t answer. Reload the Pear page, then try again.'), null, true);
  });
})();

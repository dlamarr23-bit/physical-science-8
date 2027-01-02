/* My tests: a picture for each type of assignment (2026-12-23, Donny: "I want icons to display for the different assignments instead of
   the generic link"). The small icon in front of a name on the list, and on the Assign tab the picture Google Classroom shows beside the
   link, with a box to pick another one (checkLook, kept in the list row's Kit data as look; '' = by itself).
   The files are the class website's: /assets/type-icons/<key>.png and /assets/previews/<key>-card.jpg (drawn by physical-science-8
   app-source/type-pictures). A file that is missing just isn't shown.
   keyFor is the same rule as scPreviewKind in SelfCheck.gs: change both (dev/pictures-types-check.mjs compares them). Buttons carry data-pic. */
(function () {
  'use strict';
  var LIST = [['test', 'Assessments'], ['classwork', 'Classwork'], ['self-check', 'Self-Check'], ['reading', 'Reading'], ['lab', 'Lab'], ['sim', 'Sim'], ['practice-set', 'Practice Set'],
    ['video-check', 'Video Check'], ['brainpop', 'BrainPOP'], ['live-lesson', 'Live Lesson'], ['review-game', 'Review Game'], ['escape-room', 'Escape Room'], ['game', 'Game'], ['other', 'Assignment']];
  var NAME = {}; LIST.forEach(function (l) { NAME[l[0]] = l[1]; });
  var WORDS = {
    'sim': 'sim', 'simulation': 'sim', 'lab': 'lab', 'reading': 'reading', 'article': 'reading',
    'practice set': 'practice-set', 'practice': 'practice-set', 'self check': 'self-check',
    'review game': 'review-game', 'review': 'review-game', 'game': 'game',
    'escape room': 'escape-room', 'escape': 'escape-room', 'video check': 'video-check', 'video': 'video-check',
    'test': 'test', 'quiz': 'test', 'practice test': 'test', 'practice quiz': 'test', 'classwork': 'classwork',
    'live lesson': 'live-lesson', 'll': 'live-lesson', 'brainpop': 'brainpop', 'brain pop': 'brainpop', 'other': 'other', 'assignment': 'other'
  };
  var ENDS = /(?:^|[\s:-])(review game|escape room|practice set|video check|live lesson|self[ -]check|practice|quiz|test|lab|sim|simulation|reading|article|classwork|game|review|escape|video)$/i;
  function word(w) { w = String(w || '').trim().toLowerCase().replace(/[_-]+/g, ' '); return Object.prototype.hasOwnProperty.call(WORDS, w) ? WORDS[w] : ''; }
  function keyFor(type, title, look) {
    if (look && NAME[look]) return look;
    var t = String(title || '').replace(/[^\x20-\x7e\u2013\u2014]+/g, ' ').replace(/^[^A-Za-z]+/, ''), m = /^([A-Za-z][A-Za-z -]{1,18}?)\s*(?:#?\s*\d+(?:\.\d+)*)?\s*[:|\u2013\u2014-]\s+/.exec(t);
    if (/^brain ?pop\b/i.test(t)) return 'brainpop';
    var front = m && word(m[1]);
    if (front) return front;
    var end = ENDS.exec(t.replace(/[^A-Za-z)]+$/, '').replace(/\([^()]*\)$/, '').replace(/[^A-Za-z]+$/, ''));
    return (end && word(end[1])) || word(type) || 'test';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ctx: { root, find(id), problem, toast, render, saving(n), layer(html, cls), close(), send(req) }
  window.ASG_PICS = function (ctx) {
    var wait = {};   // id -> the pick on its way to the list, so a reload in between doesn't show the old one
    function look(a) { return a.id in wait ? wait[a.id].v : a.look || ''; }
    function key(a) { return keyFor(a.type, a.title, look(a)); }
    function img(k) { return '<img class="pic-i" src="/assets/type-icons/' + k + '.png" width="24" height="24" alt="" data-pic-img>'; }
    function icon(a) { var k = key(a); return img(k).replace('alt=""', 'alt="" title="' + esc(NAME[k]) + '"'); }
    function big(k) { return '<img src="/assets/previews/' + k + '-card.jpg" alt="" data-pic-img>'; }
    function card(a) {
      var k = key(a);
      return '<div class="att pic"><button type="button" class="atticon pic-b" data-pic="pick" data-id="' + esc(a.id) + '" title="Click to change the picture" aria-label="The picture is ' + esc(NAME[k]) + '. Click to change it">' + big(k) + '</button>' +
        '<span class="attx"><b>' + esc(a.title) + '</b><small>' + esc(location.host) + '</small></span></div>';
    }
    function posted(a) { return (a.posted || []).length > 0; }
    function note(a) { return '<p class="why pic-n">Click the picture to change it.' + (posted(a) ? ' What is in Google Classroom already keeps the picture it has. A new post uses this one.' : '') + '</p>'; }
    function pick(id) {
      var a = ctx.find(id); if (!a) return;
      var mine = look(a), now = key(a), auto = keyFor(a.type, a.title, '');
      var h = '<h2>Pick a picture</h2><p class="lede">It shows beside the link in Google Classroom, and as the small icon on your list.' + (posted(a) ? ' What is in Google Classroom already keeps the picture it has.' : '') + '</p><div class="pic-grid">';
      LIST.forEach(function (l) { var on = l[0] === now; h += '<button type="button" class="pic-t' + (on ? ' on' : '') + '" data-pic="set" data-id="' + esc(id) + '" data-v="' + l[0] + '" aria-pressed="' + on + '"' + (on ? ' autofocus' : '') + '>' + big(l[0]) + l[1] + '</button>'; });
      h += '</div><p class="why pic-auto">' + (mine ? '<button class="b link sm" type="button" data-pic="set" data-id="' + esc(id) + '" data-v="">Pick by its name and label (' + esc(NAME[auto]) + ')</button>' : 'Picked by its name and label. Click one to change it.') + '</p>';
      ctx.layer(h + '<div class="dlg-foot"><button class="b" type="button" data-pic="close">Close</button></div>', 'pic-dlg');
    }
    function set(id, v, back) {
      var a = ctx.find(id); if (!a) return;
      var was = look(a), mine = { v: v };
      if (v === was) return;
      wait[id] = mine; ctx.render(); ctx.saving(1);
      var done = function (x) {
        ctx.saving(-1);
        var now = ctx.find(id), good = x && x.ok;
        if (now && good) { now.look = v; if (x.link) now.link = x.link; }
        // kept a little longer: a list asked for before the save can still come in with the old one
        if (good) setTimeout(function () { if (wait[id] === mine) delete wait[id]; }, 30000); else if (wait[id] === mine) delete wait[id];
        if (good) ctx.toast(back ? 'The picture is back.' : 'The picture is ' + NAME[keyFor(a.type, a.title, v)] + ' now.', back ? null : function () { set(id, was, true); });
        else ctx.toast('The picture was not saved: ' + ctx.problem(x), null, true);
        ctx.render();
      };
      ctx.send({ id: id, look: v }).then(done, function () { done(null); });
    }
    ctx.root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-pic]'); if (!b) return;
      if (b.dataset.pic === 'pick') pick(b.dataset.id);
      else if (b.dataset.pic === 'set') { ctx.close(); set(b.dataset.id, b.dataset.v); }
      else ctx.close();
    });
    // a picture the site doesn't have (yet): its place stays plain
    ctx.root.addEventListener('error', function (e) { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-pic-img')) { if (e.target.className === 'pic-i') e.target.remove(); else e.target.style.visibility = 'hidden'; } }, true);
    return { icon: icon, img: img, card: card, note: note };
  };
  window.ASG_PICS.keyFor = keyFor;
  window.ASG_PICS.list = LIST;
})();

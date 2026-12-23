/* PICK A CLASS VIDEO (2026-12-22): the teacher's box with every video on the class video site, for Settings > Video beside the
   questions and a question's Side video. Only the teacher page loads this file, and the server sends the list to nobody else.

   VIDEO_PICK.open({ ask(action, data) -> promise, now: the link used now, pick(link, title) })
   VIDEO_PICK.button(attributes) -> the button's HTML
   Not set up yet: the box says what to do and has a place to paste the list address (SelfCheckVideo.gs keeps it). */
(function () {
  var last = null;   // the list, for this visit
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(words, cls, go) { var b = el('button', cls || 'b', words); b.type = 'button'; b.addEventListener('click', go); return b; }
  function clock(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function flat(t) { return String(t).toLowerCase().replace(/[\u2018\u2019']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }

  function open(o) {
    var back = document.activeElement, box = el('dialog', 'vpk'), head = el('div', 'vpk-head'), body = el('div', 'vpk-body');
    var h = el('h2', null, 'Pick a class video'); h.id = 'vpkH'; box.setAttribute('aria-labelledby', 'vpkH');
    head.appendChild(h); head.appendChild(btn('Close', 'b sm', function () { box.close(); }));
    box.appendChild(head); box.appendChild(body);
    box.addEventListener('close', function () { box.remove(); if (back && back.isConnected) back.focus(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    ['keydown', 'input', 'change'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(box);
    box.showModal();
    function say(text, bad) { body.innerHTML = ''; var p = el('p', bad ? 'vpk-bad' : 'vpk-say', text); p.setAttribute('role', bad ? 'alert' : 'status'); body.appendChild(p); return p; }
    function ask(action, data, then) {
      o.ask(action, data).then(function (r) { if (box.isConnected) then(r && r.ok ? r : null, r && r.message ? r.message : 'The list did not load. Try again in a minute.'); },
        function () { if (box.isConnected) then(null, 'No answer. Check the internet and try again.'); });
    }
    function load(fresh) {
      say('Getting your videos...');
      ask('checkClassVideos', { fresh: !!fresh }, function (r, why) {
        if (!r) { say(why, true); foot(false); return; }
        if (!r.setUp) { setUp(); return; }
        last = r.videos; list();
      });
    }
    function foot(count) {
      var f = el('div', 'vpk-foot');
      if (count) f.appendChild(el('span', null, last.length + (last.length === 1 ? ' video' : ' videos')));
      f.appendChild(btn('Look again', 'b sm', function () { load(true); }));
      f.appendChild(btn('Change the list address', 'b sm', setUp));
      body.appendChild(f);
    }
    function setUp() {
      body.innerHTML = '';
      body.appendChild(el('p', null, 'Do this once, and every video on your class video site shows here.'));
      var ol = el('ol');
      ['Open PowerShell in your class-videos folder.', 'Type npm run list and press Enter.', 'Copy the list address at the bottom. It has /list/ in it.', 'Paste it here and click Save.'].forEach(function (t) { ol.appendChild(el('li', null, t)); });
      body.appendChild(ol);
      var form = el('form', 'vpk-row'), inp = el('input'), go = el('button', 'b main', 'Save'), msg = el('p', 'vpk-bad');
      inp.type = 'url'; inp.placeholder = 'https://.../list/....json'; inp.setAttribute('aria-label', 'List address'); inp.autocomplete = 'off';
      msg.setAttribute('role', 'alert'); go.type = 'submit';
      form.noValidate = true;
      form.appendChild(inp); form.appendChild(go); body.appendChild(form); body.appendChild(msg);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!inp.value.trim()) { msg.textContent = 'Paste the list address first.'; inp.focus(); return; }
        go.disabled = true; go.textContent = 'Checking...'; msg.textContent = '';
        ask('checkClassVideosSet', { address: inp.value.trim() }, function (r, why) {
          if (r) { last = r.videos; list(); return; }
          go.disabled = false; go.textContent = 'Save'; msg.textContent = why; inp.focus();
        });
      });
      body.appendChild(el('p', 'vpk-say', 'Keep this address to yourself: it shows every video. Students only get the video you pick.'));
      if (last) body.appendChild(btn('Back to the list', 'b sm', list));
      inp.focus();
    }
    function list() {
      body.innerHTML = '';
      if (!last.length) { say('There are no videos on your class video site yet.'); foot(true); return; }
      var inp = el('input'), ul = el('ul', 'vpk-list'), none = el('p', 'vpk-say');
      inp.type = 'search'; inp.placeholder = 'Type to find a video'; inp.setAttribute('aria-label', 'Find a video'); inp.autocomplete = 'off';
      none.setAttribute('role', 'status');
      last.forEach(function (v) {
        var li = el('li'), b = btn('', 'vpk-v' + (v.link === o.now ? ' on' : ''), function () { box.close(); o.pick(v.link, v.t); });
        b.appendChild(el('b', null, v.t));
        b.appendChild(el('span', null, (v.link === o.now ? 'Picked now \u00b7 ' : '') + (v.secs ? clock(v.secs) + ' \u00b7 ' : '') + (v.cap ? 'Captions' : 'No captions')));
        li.appendChild(b); li._t = flat(v.t + ' ' + v.g); ul.appendChild(li);
      });
      inp.addEventListener('input', function () {
        var w = flat(inp.value).split(' ').filter(String), n = 0;
        Array.prototype.forEach.call(ul.children, function (li) { var hit = w.every(function (x) { return li._t.indexOf(x) !== -1; }); li.hidden = !hit; if (hit) n++; });
        none.textContent = n ? '' : 'No video with those words.';
      });
      inp.addEventListener('keydown', function (e) { if (e.key !== 'ArrowDown') return; var f = ul.querySelector('li:not([hidden]) button'); if (f) { e.preventDefault(); f.focus(); } });
      body.appendChild(inp); body.appendChild(none); body.appendChild(ul);
      foot(true);
      inp.focus();
    }
    if (last) list(); else load(false);
  }
  window.VIDEO_PICK = { open: open, button: function (attrs) { return '<button type="button" class="b sm vpk-btn" ' + attrs + '>Pick a class video</button>'; } };
})();

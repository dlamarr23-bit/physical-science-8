/* OTHER ANSWER KINDS on the student page (2026-12-23). self-check-test.js makes one of these (window.QEXTRAS(H)) and asks it to draw:
     stars        a sim library game in the question; its stars are the answer (Classwork only)
     upload       a photo or a screenshot: drag it in, paste it or choose it
     exact, elements, elementword   one or two words, typed beside or under the question
     a countdown timer (Question button link = timer:120), rubric rows, a hint for each box, and hints opened one at a time
   Copied from self-check/questions.js (never changed there): the timer (timerSecs to timerButton), the picture box (uploadBox, pictureFrom,
   shrinkPicture, sendPicture, showMyUpload) and STARS FROM A GAME with its leaderboard (starsUrlOk to starsLine).
   The server: apps-script/SelfCheckStars.gs, SelfCheckExtras.gs, SelfCheckUploads.gs. The look: question-extras.css.
   window.QEXTRAS.starsWords(text) is used by the teacher's Results too. */
(function () {
  'use strict';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* ---------------- countdown timer ---------------- */
  function timerSecs(u) { var m = /^timer\s*:\s*(\d+)$/i.exec(String(u || '').trim()); return m && +m[1] >= 1 && +m[1] <= 86400 ? +m[1] : 0; }
  function timerText(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function timerTitle(label, secs) {
    var t = String(label || '').trim().replace(/^(open|show|start|use|run)\s+(a|an|the|your)?\s*/i, '');
    return t && !/^timer$/i.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : timerText(secs) + ' timer';
  }
  function timerButton(label, secs) {
    var panel = el('div', 'qx-timer'); panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', timerTitle(label, secs));
    var num = el('div', 'qx-tnum', timerText(secs)); num.setAttribute('role', 'timer');
    var go = el('button', 'qx-btn sck-ts-btn go', 'Start'), reset = el('button', 'qx-btn sck-ts-btn soft', 'Reset');   // the page's own buttons, so every style can color them
    go.type = reset.type = 'button';
    panel.appendChild(el('div', 'qx-ttitle', timerTitle(label, secs))); panel.appendChild(num); panel.appendChild(go); panel.appendChild(reset);
    var left = secs * 1000, endAt = 0, tick = 0, audio = null;
    function show() {
      num.textContent = left <= 0 ? 'Time\'s up!' : timerText(Math.ceil(left / 1000));
      panel.className = 'qx-timer' + (left <= 0 ? ' done' : tick ? ' running' : '');
      go.textContent = tick ? 'Pause' : left < secs * 1000 && left > 0 ? 'Resume' : 'Start';
      go.disabled = left <= 0;
    }
    function stop() { clearInterval(tick); tick = 0; }
    function step() { left = endAt - Date.now(); if (left <= 0) { left = 0; stop(); beep(); } show(); }
    function beep() {
      try {
        if (!audio) return;
        [0, 0.35, 0.7].forEach(function (t) {
          var o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t;
          o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
          g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.4, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
          o.start(at); o.stop(at + 0.27);
        });
      } catch (e) { /* no sound here */ }
    }
    go.addEventListener('click', function () {
      if (tick) { step(); stop(); show(); return; }
      if (left <= 0) return;
      try {   // the click lets the page make the beep later
        if (!audio) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); }
        if (audio && audio.resume) audio.resume();
      } catch (e) { /* no sound here */ }
      endAt = Date.now() + left; tick = setInterval(step, 250); show();
    });
    reset.addEventListener('click', function () { stop(); left = secs * 1000; show(); });
    show();
    return panel;
  }
  function timerOf(it) { var l = it && it.links && it.links[0], s = l ? timerSecs(l.url) : 0; return s ? { label: l.label, secs: s } : null; }

  /* ---------------- pictures ---------------- */
  var UPLOAD_MAX_PX = 1600;
  function pictureFrom(dt) {
    if (!dt) return null;
    var k, list = dt.files || [];
    for (k = 0; k < list.length; k++) if (/^image\//.test(list[k].type)) return list[k];
    var items = dt.items || [];
    for (k = 0; k < items.length; k++) if (items[k].kind === 'file' && /^image\//.test(items[k].type)) { var f = items[k].getAsFile(); if (f) return f; }
    return null;
  }
  // A picture file -> { data (base64 JPEG), mime, url }, longest side UPLOAD_MAX_PX
  function shrinkPicture(file, done, fail) {
    var src = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      try {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, UPLOAD_MAX_PX / Math.max(w, h, 1));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);   // see-through PNGs get a white background
        g.drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(src);
        done({ data: url.split(',')[1], mime: 'image/jpeg', url: url });
      } catch (e) { URL.revokeObjectURL(src); fail(); }
    };
    img.onerror = function () { URL.revokeObjectURL(src); fail(); };
    img.src = src;
  }

  /* ---------------- stars, as words (the same reading and writing as SelfCheckStars.gs) ---------------- */
  function starsList(text) {
    var out = [], re = /level\s*(\d{1,2})\s*:\s*(\d+(?:\.\d+)?)\s*star/gi, m;
    while ((m = re.exec(String(text || ''))) !== null) { var n = +m[1]; if (n >= 1 && n <= 12) out[n - 1] = Math.max(out[n - 1] || 0, Math.max(0, Math.min(5, Math.floor(+m[2] * 2) / 2))); }
    for (var k = 0; k < out.length; k++) if (out[k] == null) out[k] = 0;
    return out;
  }
  function starsText(list, score) {
    var t = list.map(function (s, k) { return 'Level ' + (k + 1) + ': ' + s + (s === 1 ? ' star' : ' stars'); }).join(' | ');
    return score > 0 ? (t ? t + ' | ' : '') + 'Best score: ' + Math.round(score) : t;
  }
  function starsScore(text) { var m = /best\s*score\s*:\s*(\d{1,8})/i.exec(String(text || '')); return m ? +m[1] : 0; }
  function starsWords(text) {
    var list = starsList(text), score = starsScore(text);
    return list.map(function (s, k) { return 'Level ' + (k + 1) + ' ' + s + '★'; }).join(' · ') + (score ? (list.length ? ' · ' : '') + 'Best score ' + score.toLocaleString('en-US') : '');
  }
  function starsUrlOk(u) {
    u = String(u || '');
    if (/^https:\/\/([a-z0-9-]+\.)+pages\.dev(:\d+)?([\/?#]|$)/i.test(u)) return u;
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(u) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? u : '';
  }

  // H: { el, button, say, ask, problem, stamp, id(), att(), preview, embed, get(it), set(it, text), put(it, link) (kept without a save),
  //      locked(it), gone(), over(), busy(), sending(on), paused(), done(message), name(it), rich(node, text), fit() }
  window.QEXTRAS = function (H) {
    var pics = {}, says = {}, sending = {}, failedPics = {}, timers = {}, opened = {}, games = {};   // games: each star game on the page (one, or all questions on one page)

    /* ---------- a photo or a screenshot ---------- */
    var spots = {};   // each picture box: { it, zone, prev, dz, big, pick, meta }
    function spotNow() { var it = H.now && H.now(), s = it && spots[it.id]; return s && s.zone.isConnected ? s : null; }
    function meta(it, text, tone) { says[it.id] = [text, tone || '']; var spot = spots[it.id]; if (spot) { spot.meta.textContent = text; spot.meta.className = 'qx-meta' + (tone ? ' ' + tone : ''); } }
    function paintPic(it) {
      var spot = spots[it.id];
      if (!spot) return;
      var url = pics[it.id], has = !!url || !!H.get(it);
      spot.prev.hidden = !url; if (url && spot.prev.src !== url) spot.prev.src = url;
      spot.zone.classList.toggle('has', !!url);
      spot.big.textContent = has ? 'Picture added. Want to use a different one?' : 'Add your picture here';
      spot.pick.querySelector('span').textContent = has ? 'Choose a different picture' : 'Choose a picture';
      spot.pick.disabled = !!sending[it.id] || H.locked(it);
    }
    function upload(it, area) {
      var zone = el('div', 'qx qx-drop'); zone.tabIndex = 0;
      zone.setAttribute('role', 'group'); zone.setAttribute('aria-label', 'Your picture for ' + H.name(it));
      var prev = el('img', 'qx-prev'); prev.alt = 'Your picture'; prev.hidden = true;
      var dz = el('div', 'qx-dz'), big = el('b'), pick = H.button('Choose a picture', 'soft'), file = el('input'), m = el('p', 'qx-meta');
      dz.appendChild(big);
      dz.appendChild(el('span', null, 'Drag a picture onto this box, or press Ctrl+V to paste it. A photo or a screenshot works.'));
      file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
      m.setAttribute('role', 'status');
      dz.appendChild(pick); dz.appendChild(file); dz.appendChild(m);
      zone.appendChild(prev); zone.appendChild(dz);
      area.appendChild(zone);
      spots[it.id] = { it: it, zone: zone, prev: prev, big: big, pick: pick, meta: m };
      pick.addEventListener('click', function (e) {
        e.stopPropagation();
        document.dispatchEvent(new CustomEvent('qk-video-open', { detail: { ms: 180000 } }));   // the file window takes the focus: not leaving the page
        file.click();
      });
      file.addEventListener('change', function () { if (file.files && file.files[0]) send(it, file.files[0]); file.value = ''; });
      prev.addEventListener('click', function () { if (H.big) H.big(prev.src, 'Your picture'); });
      ['dragenter', 'dragover'].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add('over'); }); });
      ['dragleave', 'dragend'].forEach(function (t) { zone.addEventListener(t, function () { zone.classList.remove('over'); }); });
      zone.addEventListener('drop', function (e) {
        e.preventDefault(); e.stopPropagation(); zone.classList.remove('over');
        var f = pictureFrom(e.dataTransfer);
        if (f) send(it, f); else meta(it, 'That wasn\'t a picture. Drag in a picture file, or use Choose a picture.', 'bad');
      });
      if (says[it.id]) meta(it, says[it.id][0], says[it.id][1]);
      paintPic(it);
      if (H.get(it) && !pics[it.id] && !H.preview && !sending[it.id]) mine(it);
      return { mark: function () {}, lock: function () { paintPic(it); } };
    }
    // Ctrl+V anywhere on the page while the picture box shows, unless a box to type in has the cursor
    document.addEventListener('paste', function (e) {
      var spot = spotNow();
      if (!spot && H.room && H.room()) {   // all questions on one page: the picture box nearest the middle of the screen
        var mid = window.innerHeight / 2, far = function (s) { var r = s.zone.getBoundingClientRect(); return r.bottom < 90 || r.top > window.innerHeight - 60 ? 1e9 : Math.abs((r.top + r.bottom) / 2 - mid); };
        spot = Object.keys(spots).map(function (k) { return spots[k]; }).filter(function (s) { return s.zone.isConnected && !H.locked(s.it) && far(s) < 1e9; }).sort(function (a, b) { return far(a) - far(b); })[0];
      }
      if (!spot || H.gone() || document.querySelector('.sck-ts-modal') || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      e.preventDefault();
      var f = pictureFrom(e.clipboardData);
      if (f) send(spot.it, f);
      else meta(spot.it, 'There\'s no picture to paste. Take a screenshot or copy a picture first, then press Ctrl+V here.', 'bad');
    });
    function send(it, file) {
      if (sending[it.id] || H.gone() || H.locked(it)) return;
      if (!/^image\//.test(file.type || '')) { meta(it, 'That file isn\'t a picture. Use a photo or a screenshot (JPG or PNG).', 'bad'); return; }
      var att = H.att(), old = pics[it.id], tries = 0;
      sending[it.id] = true; delete failedPics[it.id]; meta(it, 'Getting your picture ready...'); paintPic(it);
      var stop = function (words) { delete sending[it.id]; failedPics[it.id] = true; pics[it.id] = old; if (!old) delete pics[it.id]; meta(it, words, 'bad'); paintPic(it); H.say(words); };
      shrinkPicture(file, function (pic) {
        pics[it.id] = pic.url; paintPic(it); H.fit();
        meta(it, 'Saving your picture...');
        var failed = function (r) {
          if (++tries >= 4) { stop('Your picture didn\'t save. ' + (r ? H.problem(r) : 'Check your Wi-Fi, then add it again.')); return; }
          meta(it, 'Saving your picture... (still trying)');
          setTimeout(turn, 2500 * tries);
        };
        var turn = function () {
          if (att !== H.att()) { delete sending[it.id]; return; }   // a new try started: the last try's picture never goes into it
          if (H.busy()) { setTimeout(turn, 400); return; }
          H.sending(true);
          H.ask('checkUpload', { id: H.id(), q: it.id, mime: pic.mime, data: pic.data, att: att }).then(function (r) {
            H.sending(false);
            if (r && r.ok) {
              delete sending[it.id];
              if (att !== H.att()) return;
              H.put(it, r.answer || 'preview');
              meta(it, H.preview ? 'Preview: your picture is not saved.' : 'Picture saved ' + H.clock() + '. To change it, add a different one.', H.preview ? '' : 'ok');
              paintPic(it); H.say('Picture saved.');
            }
            else if (r && r.error === 'paused') { stop('Not saved: your teacher paused this.'); H.paused(); }
            else if (r && r.error && !/^(busy|sheet)$/.test(r.error)) stop(H.problem(r));
            else failed(r);
          }, function () { H.sending(false); failed(null); });
        };
        turn();
      }, function () { stop('This picture can\'t be opened here. Take a screenshot of it, or save it as a JPG or PNG, then try again.'); });
    }
    // After a reload: the picture the student already added (it is only in the teacher's Drive, so it comes through the sheet)
    function mine(it) {
      meta(it, 'Loading your picture...');
      H.ask('checkMyUpload', { id: H.id(), q: it.id }).then(function (r) {
        if (sending[it.id] || pics[it.id]) return;
        if (r && r.ok && /^image\/(png|jpeg|gif|webp)$/.test(String(r.mime)) && r.data) { pics[it.id] = 'data:' + r.mime + ';base64,' + r.data; meta(it, 'Your picture is saved. To change it, add a different one.', 'ok'); }
        else meta(it, 'Your picture is saved.', 'ok');
        paintPic(it); H.fit();
      }, function () { meta(it, 'Your picture is saved. (It can\'t be shown right now.)', 'ok'); });
    }
    // Submitting: a picture on its way is saved first. done(true) = nothing is waiting, and none of those failed meanwhile.
    function flush(ms, done) {
      var t0 = Date.now(), ids = Object.keys(sending);
      (function wait() { if (!Object.keys(sending).length) { done(!ids.some(function (id) { return failedPics[id]; })); return; } if (Date.now() - t0 > ms) { done(false); return; } setTimeout(wait, 300); })();
    }

    /* ---------- a star game ---------- */
    window.addEventListener('message', function (e) {
      var d = e.data;
      var id = Object.keys(games).filter(function (k) { return games[k].frame.contentWindow && games[k].frame.contentWindow === e.source; })[0], G = games[id];
      if (!G || e.origin !== G.origin || !d || typeof d !== 'object') return;
      if (d.simStarsReady) { if (d.leaderboard) G.board = true; tell(G); board(G); }
      if (d.simBoardWant) { G.board = true; board(G); }
      if (typeof d.simHeight === 'number' && isFinite(d.simHeight)) { G.want = Math.round(d.simHeight); fitGame(G); }
      if (d.simStars && Array.isArray(d.simStars.levels)) got(G, d.simStars.levels, d.simStars.score);
    });
    // The game gets the height it asks for, up to the room over the bottom bar: the whole game shows without scrolling the page
    // (a falling game's tubes are at its bottom). A taller one scrolls inside its frame, or opens full screen.
    function fitGame(G) {
      if (!G.frame.isConnected) return;
      var f = G.frame, r = f.getBoundingClientRect(), pane = f.closest('.sck-ts-qpane'), foot = document.querySelector('.sck-ts-foot'), zoom = f.offsetWidth ? r.width / f.offsetWidth : 1;
      var room = pane ? pane.getBoundingClientRect().bottom - r.top - pane.scrollTop : window.innerHeight - (foot ? foot.offsetHeight : 0) - r.top - window.scrollY;
      var all = H.room ? H.room() : 0;   // all questions on one page: the game and its question fit between the bars
      if (all) room = all - (r.top - f.closest('.sck-ts-q').getBoundingClientRect().top) - 8;
      f.style.height = Math.round(Math.max(pane ? 300 : 320, Math.min(G.want || 2400, room / (zoom || 1) - 34))) + 'px';
    }
    window.addEventListener('resize', function () { Object.keys(games).forEach(function (k) { fitGame(games[k]); }); });
    function stars(it, area) {
      delete games[it.id];
      var box = el('div', 'qx qx-stars'), line = el('div', 'qx-sline'), url = starsUrlOk(it.game);
      line.setAttribute('role', 'status');
      if (!url) { line.textContent = it.game ? 'This game can\'t show here. Tell your teacher.' : 'This game can\'t be played on an assessment. Go on to the next question.'; box.appendChild(line); area.appendChild(box); return { mark: function () {}, lock: function () {} }; }
      var src = url;
      try { var u = new URL(url); u.searchParams.set('theme', document.documentElement.classList.contains('night') ? 'dark' : 'light'); src = u.href; } catch (e) { /* as it is */ }
      var f = el('iframe', 'qx-game');
      f.title = 'Game for ' + H.name(it); f.setAttribute('allow', 'fullscreen');
      var G = games[it.id] = { it: it, frame: f, line: line, box: box, origin: new URL(src).origin, last: starsScore(H.get(it)) };
      if (H.room && H.room()) f.loading = 'lazy';
      f.addEventListener('load', function () { tell(G); });
      f.src = src;
      var top = el('div', 'qx-stop'), full = H.button('Full screen', 'soft small');
      top.appendChild(line); if (f.requestFullscreen && document.fullscreenEnabled) top.appendChild(full);
      full.addEventListener('click', function () { f.requestFullscreen().catch(function () { H.say('Full screen isn\'t allowed here.'); }); });
      box.appendChild(top); box.appendChild(f); area.appendChild(box);
      starLine(G); fitGame(G);
      return { keep: true, mark: function () {}, lock: function () {} };   // keep: never drawn again while it shows (the game would start over)
    }
    function starLine(G) {
      var list = starsList(H.get(G.it)), words = starsWords(H.get(G.it)), sum = list.reduce(function (a, b) { return a + b; }, 0);
      G.line.textContent = words ? 'Your best: ' + words + (H.preview ? '   (Preview: not saved)' : '') : 'Play the game. Your best stars on each level save here by themselves, and they are your points.';
      G.box.className = 'qx qx-stars' + (!list.length ? '' : list.every(function (x) { return x >= 4; }) ? ' ok' : sum ? ' part' : ' no');
      fitGame(G);   // the line may take two rows now
    }
    // What the game hears: the stars this student already has. own: this page keeps them, not the device. unlockAll: the teacher's preview.
    function tell(G) {
      if (!G.frame.contentWindow) return;
      var a = H.get(G.it), note = H.preview ? 'Preview: stars are not saved.' : 'Your best stars on each level save to this assignment by themselves.';
      try { G.frame.contentWindow.postMessage({ simStars: { best: starsList(a), bestScore: starsScore(a), own: true, unlockAll: !!H.preview, compact: true, note: note } }, G.origin); } catch (e) { /* the frame is gone */ }
    }
    function got(G, levels, score) {
      if (H.gone()) return;
      var was = H.get(G.it), before = starsList(was), best = starsScore(was), now = levels.slice(0, 12).map(function (x) { x = Number(x); return isFinite(x) ? Math.max(0, Math.min(5, Math.floor(x * 2) / 2)) : 0; });
      var n = Math.max(before.length, now.length), out = [], up = now.length > before.length;
      for (var k = 0; k < n; k++) { out.push(Math.max(before[k] || 0, now[k] || 0)); if (out[k] > (before[k] || 0)) up = true; }
      score = Math.round(Number(score));
      if (isFinite(score) && score > best) { best = Math.min(99999999, score); up = true; }
      if (!up) return;
      H.set(G.it, starsText(out, best));
      starLine(G);
    }
    // The class leaderboard, when the game asked for one. One request at a time; a failure just leaves the old board.
    function board(g) {
      if (!g || !g.board) return;
      if (g.busy) { g.more = true; return; }
      g.busy = true; g.more = false;
      H.ask('checkTestBoard', { id: H.id() }).then(function (b) {
        g.busy = false;
        try { if (b && b.ok && !b.off && g.frame.contentWindow) g.frame.contentWindow.postMessage({ simBoard: { period: b.period, mine: b.mine, all: b.all } }, g.origin); } catch (e) { /* the frame is gone */ }
        if (g.more) board(g);
      }, function () { g.busy = false; });
    }

    /* ---------- one or two words ---------- */
    function short(it, area, hint, place) {
      var inp = el('input', 'sck-ts-short');
      inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 200; inp.value = H.get(it); inp.placeholder = place;
      inp.setAttribute('aria-labelledby', H.qid ? H.qid(it) : 'sckTsQ');
      inp.setAttribute('autocapitalize', 'off');
      inp.addEventListener('input', function () { H.set(it, inp.value); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); H.next(); } });
      area.appendChild(inp);
      area.appendChild(el('p', 'qx sck-ts-hint', hint));
    }
    function elementword(it, area) {
      var parts = String(H.get(it) || '').split('|').map(function (x) { return x.trim(); }), list = el('div', 'qx qx-two');
      (it.boxes || []).slice(0, 2).forEach(function (b, k) {
        var row = el('label', 'qx-tworow'), t = el('input', 'sck-ts-lbox');
        row.appendChild(el('span', null, b.label || (k ? 'In element symbols' : 'Your word')));
        t.type = 'text'; t.maxLength = 80; t.autocomplete = 'off'; t.spellcheck = false; t.setAttribute('autocapitalize', 'off'); t.value = parts[k] || '';
        t.placeholder = k ? 'like BaCoN' : 'like bacon';
        t.addEventListener('input', function () { parts[k] = t.value.replace(/\|/g, '/'); H.set(it, (parts[0] || parts[1]) ? (parts[0] || '') + ' | ' + (parts[1] || '') : ''); });
        row.appendChild(t); list.appendChild(row);
      });
      area.appendChild(list);
      area.appendChild(el('p', 'qx sck-ts-hint', 'Each element symbol starts with a capital letter.'));
    }

    /* ---------- what goes with any question ---------- */
    // Right after a question's answers are drawn: the timer above them, the rubric's row names under them
    function add(it, area) {
      var art = area.parentNode;
      if (art && art.classList) art.classList.toggle('qx-beside', /^(exact|elements|elementword)$/.test(it.kind) && !art.classList.contains('has-fig') && !area.querySelector('.sck-ts-lpic'));   // the box beside the question (question-extras.css)
      var t = timerOf(it);
      if (t) { var node = timers[it.id] = timers[it.id] || timerButton(t.label, t.secs); node.classList.add('qx'); area.insertBefore(node, area.firstChild); }
      if (it.rubric && it.rubric.length) {
        var r = el('p', 'qx qx-rubnames'); r.appendChild(el('b', null, 'Your answer is scored on: ')); it.rubric.forEach(function (x) { r.appendChild(el('span', 'qx-chip', x)); });
        area.appendChild(r);
      }
    }
    // Hints one at a time, inside the hint box: node = the box, already holding the first
    function steps(it, node, moved) {
      if (!it.hints) return;
      var n = Math.max(1, opened[it.id] || 1);
      node.textContent = '';
      it.hints.slice(0, n).forEach(function (t, k) {
        var row = el('div', 'qx-step'), v = /^https:\/\/\S+$/.test(t) && window.QKINDS ? QKINDS.embed(t) : null;
        row.appendChild(el('b', null, it.hints.length > 1 ? 'Hint ' + (k + 1) + ': ' : 'Hint: '));
        if (v) row.appendChild(v); else { var s = el('span'); H.rich(s, t); row.appendChild(s); }
        node.appendChild(row);
      });
      if (n >= it.hints.length) return;
      var b = H.button('Next hint (' + (n + 1) + ' of ' + it.hints.length + ')', 'soft small');
      b.addEventListener('click', function () { opened[it.id] = n + 1; steps(it, node, moved); H.say('Hint ' + (n + 1) + '.'); moved(node.lastChild); });
      node.appendChild(b);
    }
    // Rubric rows and box hints, under a Check's words or in the review. o: { rubric, tips }
    function told(node, o) {
      if (o && o.rubric && o.rubric.length) {
        var r = el('div', 'qx-rub');
        o.rubric.forEach(function (x) { var c = el('span', 'qx-chip ' + (x.got >= x.of ? 'ok' : x.got ? 'part' : 'no')); c.appendChild(el('b', null, x.t)); c.appendChild(document.createTextNode(' ' + x.got + '/' + x.of)); r.appendChild(c); });
        node.appendChild(r);
      }
      if (o && o.tips && o.tips.length) {
        var u = el('ul', 'qx-tips');
        o.tips.forEach(function (x) { var li = el('li'); li.appendChild(el('b', null, 'Box ' + x.n + ': ')); li.appendChild(document.createTextNode(x.t)); u.appendChild(li); });
        node.appendChild(u);
      }
    }
    return {
      render: {
        stars: stars, upload: upload, elementword: function (it, area) { if (it.img && it.boxes) return H.boxes(it, area); return elementword(it, area); },
        exact: function (it, area) { return short(it, area, 'Capital letters and spaces count.', 'Type your answer'); },
        elements: function (it, area) { return short(it, area, 'Write the element names, with commas between them.', 'Type the element names'); }
      },
      add: add, steps: steps, told: told, flush: flush,
      left: function () { Object.keys(games).forEach(function (k) { if (!games[k].frame.isConnected) delete games[k]; }); },
      playing: function () { return Object.keys(games).some(function (k) { return games[k].frame.isConnected; }); },
      waiting: function () { return !!Object.keys(sending).length; },
      // a save came back: a new best score is on the class leaderboard now
      saved: function () { Object.keys(games).forEach(function (k) { var G = games[k], s = starsScore(H.get(G.it)); if (G.board && s > G.last) { G.last = s; board(G); } }); },
      words: function (it, a) { return it.kind === 'upload' ? 'a picture' : it.kind === 'stars' ? starsWords(a) : it.kind === 'elementword' ? String(a).split('|').map(function (x) { return x.trim() || '(blank)'; }).join(' = ') : null; },
      reset: function () { pics = {}; says = {}; failedPics = {}; opened = {}; timers = {}; games = {}; spots = {}; }
    };
  };
  window.QEXTRAS.timer = timerButton; window.QEXTRAS.timerOf = timerOf; window.QEXTRAS.timerSecs = timerSecs; window.QEXTRAS.timerText = timerText;
  window.QEXTRAS.starsWords = starsWords;
})();

/* BESIDE THE QUESTIONS (2026-12-23): the left side when it holds more than a video: an article from a Google Doc, simulations and the video, each on its
   own tab. self-check-test.js puts the box where the video goes (videoBeside), so the bar between the sides and the narrow screen work the same.
   A video alone never comes here. The server's side is SelfCheckArticle.gs; the teacher's preview (side-pick.js) draws the article with article().

   SCK_SIDE.make(o)       o = { id, side: T.side, video: link, ask(action, data), big(src, alt), start: width } -> the box
   SCK_SIDE.width(id, w)  the width this student left the bar at (0 = never moved); with w, keeps it
   SCK_SIDE.article(html, big) -> the article, built again from a short list of tags
   Beside Jump to: Find a word (findBox), which Ctrl+F opens too.
   SCK_SIDE.early(id, side)  gets the article and its first pictures while the start screen is still up (Classwork: the class website's copy)
   A tab's frame is made the first time its tab is opened, then only hidden: a simulation keeps its place while the question or tab changes. */
(function () {
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* ---------------- the class website's copy of the article (2026-12-31) ----------------
     Google takes 4 seconds for it, the website a tenth of one (/api/article/<id>/<code>, the code comes with the questions). Classwork only. '' = it has none: ask Google. */
  var copies = {}, COPY_MS = 9000;
  function copy(id, v) {
    var k = id + '/' + v;
    if (!copies[k]) copies[k] = new Promise(function (done) {
      var t = setTimeout(function () { done(''); }, COPY_MS);
      function end(html) { clearTimeout(t); done(html); }
      try {
        fetch('/api/article/' + encodeURIComponent(id) + '/' + encodeURIComponent(v), { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; })
          .then(function (r) { end(r && r.html && r.v === v ? r.html : ''); }).catch(function () { end(''); });
      } catch (e) { end(''); }
    });
    return copies[k];
  }
  function early(id, side) {
    if (!side || !side.art) return;
    copy(id, side.art.v).then(function (html) {
      (String(html).match(/<img src="[^"]+"/g) || []).slice(0, 4).forEach(function (m) { var u = m.slice(10, -1).replace(/&amp;/g, '&'), im; if (PIC.test(u)) { im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = u; } });
    });
  }

  /* ---------------- what this student left ---------------- */
  function kept(id) { try { return JSON.parse(localStorage.getItem('ps8-side:' + id) || '{}') || {}; } catch (e) { return {}; } }
  function keep(id, more) { var k = kept(id); Object.keys(more).forEach(function (x) { k[x] = more[x]; }); try { localStorage.setItem('ps8-side:' + id, JSON.stringify(k)); } catch (e) { /* only for now, then */ } }
  function width(id, w) { if (w) { keep(id, { w: w }); return w; } w = Number(kept(id).w); return w >= 25 && w <= 75 ? w : 0; }

  /* ---------------- the article, from a short list of tags (as safeArticle in Self-Check's two-column page) ---------------- */
  var TAGS = { h2: 1, h3: 1, p: 1, b: 1, i: 1, u: 1, sup: 1, sub: 1, br: 1, ul: 1, ol: 1, li: 1, div: 1, span: 1, figure: 1, figcaption: 1, table: 1, tbody: 1, tr: 1, th: 1, td: 1, a: 1, img: 1 };
  var CLS = /^(arttitle|artsub|artgo|artq|arta|artfig|artwide|artrow|arttxt|artpair|artbox|arttable|artnopic)$/;
  var PIC = /^(https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]+&sz=w\d+|https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+|\/assets\/__drive\/[\w.-]+)$/;
  function article(html, big) {
    var from = new DOMParser().parseFromString('<body>' + String(html || ''), 'text/html').body, art = el('div', 'tsd-art'), heads = 0;
    (function copy(a, b) {
      Array.prototype.forEach.call(a.childNodes, function (n) {
        if (n.nodeType === 3) { b.appendChild(document.createTextNode(n.nodeValue)); return; }
        if (n.nodeType !== 1) return;
        var t = n.tagName.toLowerCase();
        if (/^(script|style|iframe|object|embed|svg|math|template)$/.test(t)) return;
        if (!TAGS[t]) { copy(n, b); return; }
        if (t === 'img') { var pic = picture(n, big); if (pic) b.appendChild(pic); return; }
        var x = el(t);
        String(n.className || '').split(/\s+/).forEach(function (c) { if (CLS.test(c)) x.classList.add(c); });
        if (t === 'a') {
          var h = n.getAttribute('href') || '';
          if (!/^https?:\/\/[^\s"'<>\\]+$/i.test(h)) { copy(n, b); return; }
          x.href = h; x.target = '_blank'; x.rel = 'noopener noreferrer';
          // the teacher put this link here, so opening it isn't leaving. A plain click is the page's own (self-check-test.js, HIS LINKS); this is the middle button
          x.addEventListener('auxclick', function (ev) { if (ev.button !== 2) x.dispatchEvent(new CustomEvent('qk-video-open', { bubbles: true, detail: { link: h } })); });
        }
        if (t === 'h3') { x.id = 'tsd-h' + heads++; x.tabIndex = -1; }
        if (t === 'ol' && Number(n.getAttribute('start')) > 1) x.start = Number(n.getAttribute('start'));
        if (t === 'td' || t === 'th') ['colSpan', 'rowSpan'].forEach(function (k) { if (n[k] > 1 && n[k] < 40) x[k] = n[k]; });
        b.appendChild(x);
        copy(n, x);
      });
    }(from, art));
    return art;
  }
  // A picture opens big when it is clicked. One that doesn't load (Google is busy) is asked for again by itself, then with a click.
  function picture(n, big) {
    var src = n.getAttribute('src') || '', alt = (n.getAttribute('alt') || '').slice(0, 400), im = el('img'), tries = 0;
    if (!PIC.test(src)) return null;
    im.alt = alt; im.draggable = false;
    ['width', 'height'].forEach(function (k) { var v = Math.round(Number(n.getAttribute(k))); if (v > 0 && v < 3000) im.setAttribute(k, v); });
    im.setAttribute('referrerpolicy', 'no-referrer');
    im.addEventListener('error', function () {
      if (++tries <= 3) { setTimeout(function () { im.removeAttribute('src'); im.src = src; }, tries * 1500 + Math.random() * 1500); return; }
      var b = el('button', 'tsd-again', 'This picture didn\'t load. Try again'); b.type = 'button';
      b.addEventListener('click', function (e) { e.stopPropagation(); tries = 0; b.replaceWith(im); im.src = src; });
      im.replaceWith(b);
    });
    im.src = src;
    if (big) {
      var show = function () { big(src.replace(/&sz=w\d+$/, '&sz=w1600'), alt); };
      im.tabIndex = 0; im.setAttribute('role', 'button'); im.setAttribute('aria-label', (alt || 'Picture') + '. Open it bigger'); im.title = 'Open it bigger';
      im.addEventListener('click', show);
      im.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    }
    return im;
  }

  /* ---------------- find a word in the article (Donny, 2026-12-31: "add a way to search article text next to jump to") ----------------
     The browser's own Ctrl+F takes the keyboard out of the page, so the Google Lens cover hides the words (self-check-rules.js). So Ctrl+F (and F3) opens this
     box instead whenever an article is there. The places are marked with CSS highlights: the article itself is never changed. */
  var finder = null, MARKS = window.CSS && CSS.highlights && window.Highlight;
  document.addEventListener('keydown', function (e) {
    var f = e.key === 'F3' || ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && String(e.key).toLowerCase() === 'f');
    if (f && finder && finder.open()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  // One letter for one letter, so a place in the text is a place on the page: small letters, plain quotes and dashes, every space the same
  function plain(s) {
    return String(s).replace(/[\s\u00a0]/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2014\u2212]/g, '-')
      .replace(/[^\x00-\x7f]/g, function (c) { var l = c.toLowerCase(); return l.length === 1 ? l : c; }).toLowerCase();
  }
  // -> { text, nodes: [[start, text node]] }. A new line of the article is a line break, so a search never runs from one paragraph into the next.
  function words(art) {
    var out = [], nodes = [], n = 0;
    function add(s) { out.push(s); n += s.length; }
    (function walk(x) {
      for (var c = x.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { nodes.push([n, c]); add(plain(c.nodeValue)); continue; }
        if (c.nodeType !== 1) continue;
        var line = !/^(B|I|U|SUP|SUB|SPAN|A)$/.test(c.tagName);
        if (line) add('\n');
        walk(c);
        if (line) add('\n');
      }
    }(art));
    return { text: out.join(''), nodes: nodes };
  }
  function find(art, q) {
    q = plain(q).trim();
    if (!q || (q.length < 2 && /[a-z]/.test(q))) return null;   // one letter is everywhere: wait for the next
    var w = art.tsdWords || (art.tsdWords = words(art)), re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ +/g, ' +'), 'g'), hits = [], m, k = 0;
    function at(i, end) {   // the text node that holds letter i
      while (k > 0 && w.nodes[k][0] > i) k--;
      while (k < w.nodes.length - 1 && w.nodes[k + 1][0] <= i) k++;
      var d = i - w.nodes[k][0] + (end ? 1 : 0); return [w.nodes[k][1], Math.min(d, w.nodes[k][1].length)];
    }
    while (hits.length < 999 && (m = re.exec(w.text))) { var r = document.createRange(), a = at(m.index), b = at(m.index + m[0].length - 1, true); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]); hits.push(r); }
    return hits;
  }
  // -> { el, art(article, panel), on(shown) }: the box beside Jump to
  function findBox(openTab) {
    var box = el('div', 'tsd-find'), inp = el('input'), say = el('span', 'tsd-findn'), up = btn('\u25b2', 'The one before'), down = btn('\u25bc', 'The next one'), shut = btn('\u2715', 'Clear the search'), art = null, p = null, hits = null, now = 0, timer = 0;
    function btn(t, name) { var b = el('button', 'tsd-findb', t); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); return b; }
    inp.type = 'text'; inp.placeholder = 'Find a word'; inp.setAttribute('aria-label', 'Find a word in the article'); inp.title = 'Find a word in the article (Ctrl + F)'; inp.maxLength = 80;
    inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('enterkeyhint', 'search');
    say.setAttribute('role', 'status');
    box.setAttribute('role', 'search'); box.hidden = true;
    [inp, say, up, down, shut].forEach(function (x) { box.appendChild(x); });
    function mark() {
      if (!MARKS) return;
      CSS.highlights.delete('tsd-hit'); CSS.highlights.delete('tsd-now');
      if (!hits || !hits.length) return;
      var all = new Highlight(), one = new Highlight(hits[now]); hits.forEach(function (r, i) { if (i !== now) all.add(r); }); one.priority = 1;
      CSS.highlights.set('tsd-hit', all); CSS.highlights.set('tsd-now', one);
    }
    function paint() {
      var some = !!(hits && hits.length);
      box.classList.toggle('on', !!inp.value); box.classList.toggle('none', !!hits && !some);
      say.textContent = !hits ? '' : some ? (now + 1) + ' of ' + (hits.length === 999 ? '999+' : hits.length) : 'Not found';
      up.disabled = down.disabled = !some;
      mark();
    }
    function go() {
      var r = hits && hits[now]; if (!r) return;
      var side = r.startContainer.parentNode.closest('.arttable'), a = r.getBoundingClientRect(), b = p.getBoundingClientRect();
      if (side) { var s = side.getBoundingClientRect(); if (a.left < s.left || a.right > s.right) side.scrollLeft += a.left - s.left - 40; }
      if (a.top < b.top + 8 || a.bottom > b.bottom - 30) p.scrollTop += a.top - b.top - b.height / 3;
    }
    function look() { clearTimeout(timer); timer = 0; hits = art ? find(art, inp.value) : null; now = 0; paint(); go(); }
    function step(by) { if (timer) { look(); return; } if (!hits || !hits.length) return; now = (now + by + hits.length) % hits.length; paint(); go(); }
    function clear() { inp.value = ''; look(); }
    inp.addEventListener('input', function () { box.classList.toggle('on', !!inp.value); clearTimeout(timer); timer = setTimeout(look, 180); });
    inp.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
      else if (e.key === 'Escape') { e.preventDefault(); if (inp.value) clear(); else inp.blur(); }
      e.stopPropagation();   // typing here is never an answer or a shortcut of the page
    });
    up.addEventListener('click', function () { step(-1); }); down.addEventListener('click', function () { step(1); });
    shut.addEventListener('click', function () { clear(); inp.focus(); });
    if (MARKS) { CSS.highlights.delete('tsd-hit'); CSS.highlights.delete('tsd-now'); }
    finder = { open: function () { if (!art || !box.parentNode || !box.parentNode.parentNode || !box.parentNode.parentNode.offsetParent) return false; openTab(); inp.focus({ preventScroll: true }); inp.select(); return true; } };
    return { el: box, art: function (a, panel) { art = a; p = panel; if (inp.value) look(); }, on: function (v) { box.hidden = !(v && art); } };
  }

  /* ---------------- the box ---------------- */
  function make(o) {
    var s = o.side || {}, box = el('div', 'tsd'), list = [], now = -1, mem = kept(o.id);
    if (s.art) list.push({ k: 'art', name: s.art.n || 'Article' });
    (s.sims || []).forEach(function (x, i) { list.push({ k: 'sim' + (i + 1), name: x.n || (s.sims.length > 1 && i ? 'Simulation 2' : 'Simulation'), link: x.u, sim: true }); });
    if (o.video) list.push({ k: 'video', name: s.vn || 'Video', link: o.video });
    var top = el('div', 'tsd-top'), tabs = el('div', 'tsd-tabs'), jump = el('select', 'tsd-jump');
    tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Beside the questions');
    jump.setAttribute('aria-label', 'Jump to a part of the article'); jump.hidden = true;
    list.forEach(function (t, i) {
      var b = t.tab = el('button', 'tsd-tab'), p = t.panel = el('div', 'tsd-panel ' + t.k);
      b.type = 'button'; b.title = t.name; b.appendChild(el('span', null, t.name)); b.id = 'tsd-t' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'tsd-p' + i);
      p.id = 'tsd-p' + i; p.hidden = true;
      if (list.length > 1) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); } else { p.setAttribute('role', 'region'); p.setAttribute('aria-label', t.name); }
      b.addEventListener('click', function () { show(i, true); });
      b.addEventListener('keydown', function (e) {
        var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : -9;
        if (to === -9) return;
        e.preventDefault(); to = (to + list.length) % list.length; show(to, true); list[to].tab.focus();
      });
      tabs.appendChild(b);
      p.classList.toggle('scrolls', t.k === 'art');
      box.appendChild(p);
    });
    if (list.length > 1) top.appendChild(tabs);
    top.appendChild(jump);
    var seek = findBox(function () { list.forEach(function (t, i) { if (t.k === 'art') show(i, true); }); });
    top.appendChild(seek.el);
    box.insertBefore(top, box.firstChild);
    function head() { var a = list[now] && list[now].k === 'art', d = a && jump.options.length > 0; jump.hidden = !(a && jump.options.length > 2); seek.on(d); top.hidden = list.length < 2 && !d; }

    function show(i, mine) {
      if (i === now || !list[i]) return;
      now = i;
      list.forEach(function (t, j) { var on = i === j; t.panel.hidden = !on; t.tab.setAttribute('aria-selected', String(on)); t.tab.tabIndex = on ? 0 : -1; });
      var t = list[i];
      if (!t.made) { t.made = true; if (t.k === 'art') load(t); else frame(t); }
      if (t.back) t.back();
      head();
      if (mine) keep(o.id, { tab: t.k });
    }
    function frame(t) {
      var v = window.QKINDS ? QKINDS.embed(t.link, t.sim ? 'sim' : '') : null;
      t.panel.appendChild(v || el('p', 'tsd-say', 'This link doesn\'t work. Tell your teacher.'));
    }

    /* the article: asked for once per visit (kept for this tab with its own code), then its place is found again */
    function load(t) {
      var key = 'ps8-art:' + o.id, saved = null, tries = 0;
      try { saved = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) { saved = null; }
      if (saved && saved.v === s.art.v && saved.html) { draw(saved.html); return; }
      if (o.quick) { say('Getting the article...'); copy(o.id, s.art.v).then(function (html) { if (html) got(html); else ask(); }); } else ask();
      function got(html) { try { sessionStorage.setItem(key, JSON.stringify({ v: s.art.v, html: html })); } catch (e) { /* asked again next time */ } draw(html); }
      function say(text, again) {
        t.panel.innerHTML = '';
        var p = el('p', 'tsd-say', text); p.setAttribute('role', 'status'); t.panel.appendChild(p);
        if (again) { var b = el('button', 'tsd-again', 'Try again'); b.type = 'button'; b.addEventListener('click', function () { tries = 0; ask(); }); p.appendChild(el('br')); p.appendChild(b); }
      }
      function ask() {
        say('Getting the article...');
        o.ask('checkArticle', { id: o.id, v: s.art.v }).then(function (r) {
          if (r && r.ok && r.html) { got(r.html); return; }
          bad(r && r.message);
        }, function () { bad(''); });
      }
      function bad(why) { if (++tries < 3) { setTimeout(ask, tries * 2500 + Math.random() * 2000); return; } say(why || 'The article didn\'t load. Check the internet, then press Try again.', true); }
      function draw(html) {
        var art = article(html, o.big), p = t.panel, moved = 0, still = 0, at = mem.at || null;
        p.innerHTML = ''; p.tabIndex = 0; p.appendChild(art);
        jump.innerHTML = '';
        jump.appendChild(new Option('Jump to...', ''));
        Array.prototype.forEach.call(art.querySelectorAll('h3'), function (h) { jump.appendChild(new Option(h.textContent.slice(0, 70), h.id)); });
        jump.onchange = function () {
          var h = jump.value && art.querySelector('#' + jump.value); jump.selectedIndex = 0;
          if (!h) return;
          p.scrollTop += h.getBoundingClientRect().top - p.getBoundingClientRect().top - 4;
          h.focus({ preventScroll: true });
        };
        seek.art(art, p);
        // the place: which piece is at the top, and how far into it. It holds while the bar is dragged, a picture loads or the tab changes.
        var kids = art.children;
        function where() {
          var y = p.getBoundingClientRect().top;
          for (var i = 0; i < kids.length; i++) { var r = kids[i].getBoundingClientRect(); if (r.height && r.bottom > y + 1) return [i, Math.max(-40, y - r.top) / r.height]; }
          return null;
        }
        t.back = function () {
          if (!at || !kids[at[0]] || p.hidden || !p.clientHeight) return;
          var r = kids[at[0]].getBoundingClientRect();
          still = Date.now();
          p.scrollTop += r.top - p.getBoundingClientRect().top + at[1] * r.height;
        };
        p.addEventListener('scroll', function () {
          if (p.hidden || Date.now() - still < 120) return;
          at = p.scrollTop < 4 ? [0, 0] : where();
          clearTimeout(moved); moved = setTimeout(function () { keep(o.id, { at: at }); }, 400);
        }, { passive: true });
        art.addEventListener('load', t.back, true);
        if (window.ResizeObserver) new ResizeObserver(t.back).observe(p);
        if (now !== -1 && list[now] === t) { t.back(); head(); }
      }
    }
    var first = 0;
    list.forEach(function (t, i) { if (t.k === mem.tab) first = i; });
    show(first);
    return box;
  }

  /* ---------------- simulations and the page's light or dark look ----------------
     The sims take ?theme= when they open and the message { simTheme: 'dark' | 'light' } after that, and send the same message when their own button is pressed
     (as simBare / simThemed / tellSimTheme in Self-Check's two-column page). Every frame QKINDS.embed marks data-sim is in it, one beside a single question too. */
  function isDark() { return document.documentElement.classList.contains('night') || !!document.querySelector('.sck-ts-app:is([data-contrast="reverse"], [data-contrast="blue"])'); }
  function frames() { return Array.prototype.slice.call(document.querySelectorAll('iframe[data-sim]')); }
  function origin(f) { try { return new URL(f.getAttribute('data-sim')).origin; } catch (e) { return ''; } }
  var told = null;
  function tell(f) { try { f.contentWindow.postMessage({ simTheme: isDark() ? 'dark' : 'light' }, origin(f)); } catch (e) { /* not ready: it opened with ?theme= */ } }
  function look() { var d = isDark(); if (d === told) return; told = d; frames().forEach(tell); }
  new MutationObserver(look).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-contrast'], subtree: true });
  document.addEventListener('load', function (e) { if (e.target && e.target.matches && e.target.matches('iframe[data-sim]')) tell(e.target); }, true);
  window.addEventListener('message', function (e) {
    var t = e.data && e.data.simTheme;
    if (t !== 'dark' && t !== 'light') return;
    if (!frames().some(function (f) { return f.contentWindow === e.source && origin(f) === e.origin; })) return;
    if ((t === 'dark') !== isDark() && window.PAGE_STYLES && PAGE_STYLES.set) PAGE_STYLES.set(t === 'dark');   // Classwork only: a Test has no dark page
  });

  window.SCK_SIDE = { early: early, make: make, width: width, article: article, isDark: isDark };
}());

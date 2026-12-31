/* SPELLING HELP for the tests (2026-12-19). Donny: "right click is disabled so build a suggestion box for misspelled words
   like the image". A misspelled word in a written answer gets a red wavy line; a click (or right-click) on it opens
   "Did you mean:" with up to three words and Keep it. Chrome's own spell check is turned off in these boxes, since its
   suggestions live in the right-click menu.
   Words: words-en.txt next to this file (dev/make-words.mjs: SCOWL English words + the class website's science words),
   the test's own words (SckSpell.attach's extra), and the words this student kept (localStorage).
   The line is drawn by a see-through copy of the box's text laid over the box (.sck-sp-mirror, pointer-events none),
   so the box itself is never changed.
   SckSpell.attach(box, { extra: 'the test's words', who: 'student', host: element for the box of choices })
   SckSpell.refresh() after the page's text size changes. SckSpell.known / suggest / ready for tests. */
(function () {
  'use strict';
  var SRC = (document.currentScript && document.currentScript.src) || '';
  var LIST_URL = SRC ? SRC.replace(/[^\/?#]*(?:[?#].*)?$/, 'words-en.txt').replace('/test/b/', '/test/assets/') : 'assets/words-en.txt';   // (/b/: the packed files, scripts/test-bundle.js)
  var KEEP_KEY = 'sck-ts-spell-keep';
  var KEEP_MAX = 400;
  var RANK = null;              // word -> rank: 0 the commonest ... 5 the rarest (null until the list is here)
  var LEN = [];                 // LEN[n] = the words with n letters, for suggestions
  var SOUND = null;             // sound key -> words (made the first time a suggestion is wanted)
  var EXTRA = {};               // the test's own words
  var BOOK = {};                // words the class website's chapters use (marked "@b" in the list)
  var loading = null;
  var ALL = [];                 // every box with spelling help
  var who = '';
  var keep = keepLoad();
  var pop = null, popFor = null;

  // Words shorter than this are never marked (a, an, to, units like kg, symbols like Fe)
  var MIN_LEN = 3;
  // Endings with an apostrophe
  var NT = { do: 1, does: 1, did: 1, is: 1, are: 1, was: 1, were: 1, has: 1, have: 1, had: 1, could: 1, should: 1, would: 1, must: 1, might: 1, need: 1 };
  var SAID = { "can't": 1, "won't": 1, "shan't": 1, "ain't": 1, "y'all": 1, "o'clock": 1, "let's": 1 };
  var PRON = { i: 1, you: 1, he: 1, she: 1, it: 1, we: 1, they: 1, that: 1, there: 1, what: 1, who: 1, here: 1, where: 1, how: 1, when: 1, why: 1 };

  /* ---------------- the word list ---------------- */

  function load() {
    if (loading) return loading;
    loading = fetch(LIST_URL, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('words ' + r.status);
      return r.text();
    }).then(parse).catch(function () { /* no list = nothing is marked */ });
    return loading;
  }

  // Front coded: "@<rank>" starts a section, each line is one base-36 digit (letters shared with the word before) + the rest.
  function parse(txt) {
    var rank = new Map(), r = 0, prev = '', book = false;
    txt.split(/\r?\n/).forEach(function (line) {
      if (!line || line.charAt(0) === '#') return;
      if (line.charAt(0) === '@') { book = line === '@b'; r = Number(line.slice(1)) || 0; prev = ''; return; }
      var w = prev.slice(0, parseInt(line.charAt(0), 36)) + line.slice(1);
      prev = w;
      if (book) { BOOK[w] = 1; return; }
      if (rank.has(w)) return;
      rank.set(w, r);
      (LEN[w.length] = LEN[w.length] || []).push(w);
    });
    if (rank.size > 1000) { RANK = rank; setTimeout(soundMap, 1500); }
  }

  // 0 the commonest ... 5 the rarest; a word of this test or of the chapters counts as commoner
  function rankOf(w) {
    var r = RANK && RANK.has(w) ? RANK.get(w) : 5;
    if (EXTRA[w] === 1) return Math.min(r, 1) - 1;
    return BOOK[w] === 1 ? Math.min(r, 2) - 0.5 : r;
  }
  function has(w) { return (RANK && RANK.has(w)) || EXTRA[w] === 1 || keep.has(w); }

  // A test's words: its questions, choices and passages (never an answer key: the page has none).
  function addWords(text) {
    String(text || '').replace(/<[^>]*>/g, ' ').replace(/(^|[^A-Za-z0-9_@\/.'’-])([A-Za-z]{3,24})(?=$|[^A-Za-z0-9_@\/'’-])/g, function (m, a, w) {
      if (!/[A-Z]/.test(w.slice(1))) EXTRA[w.toLowerCase()] = 1;
      return m;
    });
  }

  /* ---------------- is it a word? ---------------- */

  // tok: the word as typed; first: it starts a sentence. A capitalized word in the middle of a sentence is taken as a name.
  function known(tok, first) {
    if (!RANK) return true;
    var t = String(tok).replace(/’/g, "'"), letters = t.replace(/'/g, '');
    if (letters.length < MIN_LEN) return true;
    if (/^[A-Z]+$/.test(letters) && letters.length <= 5) return true;   // DNA, NASA, KE
    if (/[A-Z]/.test(letters.slice(1)) && !/^[A-Z]+$/.test(letters)) return true;   // MixedCase: a name or a code
    var lw = t.toLowerCase();
    if (has(lw)) return true;
    if (!first && /^[A-Z][a-z]/.test(t)) return true;
    if (SAID[lw]) return true;
    var m = /^(.+?)(n't|'s|'ll|'re|'ve|'d|'m|')$/.exec(lw);
    if (m) {
      if (m[2] === "n't") return NT[m[1]] === 1;
      return has(m[1]) || PRON[m[1]] === 1;
    }
    return false;
  }

  /* ---------------- suggestions ---------------- */

  // Keys next to each other on the keyboard: a slip of the finger costs less than any other wrong letter.
  var NEAR = (function () {
    var rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], near = {};
    var add = function (x, y) { if (x && y) { near[x + y] = 1; near[y + x] = 1; } };
    rows.forEach(function (row, r) {
      for (var i = 0; i < row.length; i++) {
        add(row[i], row[i + 1]);
        if (r < 2) { add(row[i], rows[r + 1][i - 1]); add(row[i], rows[r + 1][i]); }
      }
    });
    return near;
  })();
  function swapCost(x, y) { return x === y ? 0 : NEAR[x + y] || (/[aeiouy]/.test(x) && /[aeiouy]/.test(y)) ? 0.8 : 1; }

  // How far apart two words are: a wrong letter 1 (0.8 for a key next to it or one vowel for another), a letter left out
  // or added 1 (0.6 for a doubled letter), two letters side by side swapped 0.7. More than max = max + 1.
  function dist(a, b, max) {
    var la = a.length, lb = b.length, i, j;
    if (Math.abs(la - lb) > max) return max + 1;
    var p2 = null, p1 = [0], cur;
    for (j = 1; j <= lb; j++) p1[j] = p1[j - 1] + addCost(b, j - 1);
    for (i = 1; i <= la; i++) {
      cur = [p1[0] + addCost(a, i - 1)];
      var low = cur[0];
      for (j = 1; j <= lb; j++) {
        var x = a.charAt(i - 1), y = b.charAt(j - 1);
        var v = Math.min(p1[j] + addCost(a, i - 1), cur[j - 1] + addCost(b, j - 1), p1[j - 1] + swapCost(x, y));
        if (i > 1 && j > 1 && x === b.charAt(j - 2) && a.charAt(i - 2) === y && x !== y) v = Math.min(v, p2[j - 2] + 0.7);
        cur[j] = v;
        if (v < low) low = v;
      }
      if (low > max + 1e-9) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }
  // A letter that only doubles its neighbor (begining / beginning) 0.6, a vowel (enrgy / energy) 0.8
  function addCost(w, k) { var c = w.charAt(k); return c === w.charAt(k - 1) || c === w.charAt(k + 1) ? 0.6 : /[aeiouy]/.test(c) ? 0.8 : 1; }

  // The quick first pass over every word of about the right length: each change counts 1 (no arrays made per word).
  var R0 = new Int32Array(64), R1 = new Int32Array(64), R2 = new Int32Array(64);
  function quick(a, ac, b, max) {
    var la = a.length, lb = b.length, i, j, t, v, d;
    if (la > 60 || lb > 60 || Math.abs(la - lb) > max) return max + 1;
    var p2 = R2, p1 = R1, cur = R0;
    for (j = 0; j <= lb; j++) p1[j] = j;
    for (i = 1; i <= la; i++) {
      cur[0] = i;
      var low = i, x = ac[i - 1];
      for (j = 1; j <= lb; j++) {
        var y = b.charCodeAt(j - 1);
        v = p1[j - 1] + (x === y ? 0 : 1);
        d = p1[j] + 1; if (d < v) v = d;
        d = cur[j - 1] + 1; if (d < v) v = d;
        if (i > 1 && j > 1 && x === b.charCodeAt(j - 2) && ac[i - 2] === y) { d = p2[j - 2] + 1; if (d < v) v = d; }
        cur[j] = v;
        if (v < low) low = v;
      }
      if (low > max) return max + 1;
      t = p2; p2 = p1; p1 = cur; cur = t;
    }
    return p1[lb];
  }

  // Words that sound alike get the same key: becuz and because are both "bks".
  function sound(w) {
    w = w.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return '';
    w = w.replace(/^(kn|gn|pn|wr)/, function (x) { return x.charAt(1); }).replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/gh/g, '')
      .replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/dg/g, 'j');
    var key = (/[aeiouy]/.test(w.charAt(0)) ? 'a' : w.charAt(0)) + w.slice(1).replace(/[aeiouyhw]/g, '');
    return key.replace(/(.)\1+/g, '$1');
  }
  function soundMap() {
    if (SOUND || !RANK) return SOUND;
    SOUND = new Map();
    RANK.forEach(function (r, w) {
      if (w.length < MIN_LEN) return;
      var k = sound(w), list = SOUND.get(k);
      if (list) list.push(w); else SOUND.set(k, [w]);
    });
    return SOUND;
  }

  // Up to n words the student may have meant, commonest and closest first, written the way the student wrote theirs
  // (Capital first letter, ALL CAPS) and with their 's kept.
  function suggest(word, n) {
    n = n || 3;
    if (!RANK) return [];
    var typed = String(word).replace(/’/g, "'"), w = typed.toLowerCase(), tail = '';
    var m = /('s|s')$/.exec(w);
    if (m && !has(w) && w.length > 4) { tail = m[1] === "'s" ? "'s" : "'"; w = w.slice(0, m[1] === "'s" ? -2 : -1); }
    w = w.replace(/'/g, '');
    var L = w.length, max = L <= 4 ? 1 : L <= 7 ? 2 : 3, score = new Map(), key = soundMap() ? sound(w) : '';
    // Closest first, then commonest; the first letters and the last one are usually typed right.
    var add = function (c, sc) {
      if (c === w) return;
      var pre = 0;
      while (pre < 4 && pre < c.length && c.charAt(pre) === w.charAt(pre)) pre++;
      sc += 0.3 * rankOf(c) + (pre ? -0.1 * (pre - 1) : 0.7) - (c.charAt(c.length - 1) === w.charAt(L - 1) ? 0.1 : 0) - (key && sound(c) === key ? 0.2 : 0);
      if (!score.has(c) || score.get(c) > sc) score.set(c, sc);
    };
    var wc = new Int32Array(L);
    for (var k = 0; k < L; k++) wc[k] = w.charCodeAt(k);
    var near = function (c) { if (quick(w, wc, c, max) <= max) add(c, dist(w, c, max)); };
    for (var len = Math.max(MIN_LEN - 1, L - max); len <= L + max; len++) (LEN[len] || []).forEach(near);
    Object.keys(EXTRA).forEach(near);
    var same = (soundMap() && SOUND.get(sound(w))) || [];
    same.forEach(function (c) { if (Math.abs(c.length - L) <= 3) { var d = dist(w, c, max + 2); if (d <= max + 2) add(c, Math.min(d, 1.2 + 0.2 * d)); } });
    var out = [];
    score.forEach(function (sc, c) { out.push([sc, c]); });
    out.sort(function (a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : 1); });
    return out.slice(0, n).map(function (x) { return caseLike(typed, x[1]) + tail; });
  }

  function caseLike(typed, w) {
    var letters = typed.replace(/[^A-Za-z]/g, '');
    if (letters.length > 1 && letters === letters.toUpperCase()) return w.toUpperCase();
    if (/^[A-Z]/.test(letters)) return w.charAt(0).toUpperCase() + w.slice(1);
    return w;
  }

  /* ---------------- the words in a box ---------------- */

  var WORD_RE = /[A-Za-z]+(?:['’][A-Za-z]+)*(?:['’](?=[^A-Za-z]|$))?/g;

  // [{ s, e, w, first }] for every word that is checked (not inside a link or an email, not next to a number).
  function words(text) {
    var out = [], m;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(text))) {
      var s = m.index, w = m[0], e = s + w.length;
      // A closing quote mark after a word that doesn't end in s isn't part of it
      if (/['’]$/.test(w) && !/s['’]$/i.test(w)) { w = w.slice(0, -1); e--; }
      var before = text.charAt(s - 1), after = text.charAt(e);
      if (/[0-9_@\/\\]/.test(before) || /[0-9_@]/.test(after)) continue;
      var a = s, b = e;
      while (a > 0 && !/\s/.test(text.charAt(a - 1))) a--;
      while (b < text.length && !/\s/.test(text.charAt(b))) b++;
      var chunk = text.slice(a, b);
      if (/:\/\/|www\.|@|\.[a-z]{2,}\/|\.(com|org|net|edu|gov|io|dev)\b/i.test(chunk)) continue;
      var k = s - 1;
      while (k >= 0 && /[\s"'“”‘’(\[]/.test(text.charAt(k)) && text.charAt(k) !== '\n') k--;
      out.push({ s: s, e: e, w: w, first: k < 0 || /[.!?\n:]/.test(text.charAt(k)) });
    }
    return out;
  }

  function flagged(S) {
    if (!RANK) return [];
    var text = S.box.value, t = S.typing;
    return words(text).filter(function (x) {
      if (t >= 0 && x.s <= t && t <= x.e) return false;   // still being typed
      return !known(x.w, x.first);
    });
  }

  /* ---------------- the red line ---------------- */

  function esc(s) { return s.replace(/[&<>]/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'; }); }

  function paint(S) {
    if (!S.box.isConnected) { drop(S); return; }
    var text = S.box.value, bad = flagged(S), html = '', at = 0;
    bad.forEach(function (b) {
      html += esc(text.slice(at, b.s)) + '<span class="sck-sp-bad" data-s="' + b.s + '">' + esc(text.slice(b.s, b.e)) + '</span>';
      at = b.e;
    });
    S.mir.innerHTML = html + esc(text.slice(at)) + '\u200b';
    S.bad = bad;
    place(S);
  }

  var COPY = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontVariant', 'fontStretch', 'letterSpacing', 'wordSpacing', 'lineHeight',
    'textTransform', 'textIndent', 'textAlign', 'tabSize', 'direction', 'paddingTop', 'paddingBottom', 'paddingLeft',
    'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'];

  function place(S) {
    var box = S.box, m = S.mir;
    if (!box.isConnected) return;
    var cs = getComputedStyle(box);
    COPY.forEach(function (k) { m.style[k] = cs[k]; });
    var bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0;
    var bar = Math.max(0, box.offsetWidth - bl - br - box.clientWidth);   // a scroll bar takes room from the text
    m.style.paddingRight = ((parseFloat(cs.paddingRight) || 0) + bar) + 'px';
    m.style.width = box.offsetWidth + 'px';
    m.style.height = box.offsetHeight + 'px';
    m.style.left = box.offsetLeft + 'px';
    m.style.top = box.offsetTop + 'px';
    // A table cell can be the box's offsetParent without holding the copy: line them up by what is on screen.
    var a = box.getBoundingClientRect(), b = m.getBoundingClientRect(), k = m.offsetWidth ? b.width / m.offsetWidth : 1;
    if (k > 0 && (Math.abs(a.left - b.left) > 0.5 || Math.abs(a.top - b.top) > 0.5)) {
      m.style.left = (box.offsetLeft + (a.left - b.left) / k) + 'px';
      m.style.top = (box.offsetTop + (a.top - b.top) / k) + 'px';
    }
    m.scrollTop = box.scrollTop;
    m.scrollLeft = box.scrollLeft;
  }

  function drop(S) {
    var i = ALL.indexOf(S);
    if (i !== -1) ALL.splice(i, 1);
    if (S.ro) S.ro.disconnect();
    if (popFor === S) close();
  }

  /* ---------------- Did you mean ---------------- */

  function close() {
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popFor = null;
  }

  function wordAt(S, from, to) {
    for (var i = 0; i < S.bad.length; i++) { var b = S.bad[i]; if (b.s <= to && from <= b.e) return b; }
    return null;
  }

  function open(S, b) {
    close();
    var word = S.box.value.slice(b.s, b.e), list = suggest(word, 3);
    var p = document.createElement('div');
    p.className = 'sck-sp-pop';
    p.setAttribute('role', 'menu');
    p.setAttribute('aria-label', 'Spelling of ' + word);
    var head = document.createElement('div');
    head.className = 'sck-sp-h';
    head.textContent = list.length ? 'Did you mean:' : 'No spelling ideas for this word.';
    p.appendChild(head);
    var button = function (text, cls, fn) {
      var x = document.createElement('button');
      x.type = 'button'; x.className = cls; x.textContent = text; x.setAttribute('role', 'menuitem');
      // The box keeps the typing cursor
      x.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      x.addEventListener('mousedown', function (e) { e.preventDefault(); });
      x.addEventListener('click', function (e) { e.preventDefault(); fn(); });
      p.appendChild(x);
    };
    list.forEach(function (w) { button(w, 'sck-sp-s', function () { use(S, b, word, w); }); });
    var line = document.createElement('div');
    line.className = 'sck-sp-line';
    p.appendChild(line);
    button('Keep it', 'sck-sp-keep', function () { keepWord(word); close(); });
    (S.host && S.host.isConnected ? S.host : document.body).appendChild(p);
    pop = p; popFor = S;
    var span = S.mir.querySelector('[data-s="' + b.s + '"]');
    var r = (span || S.box).getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    var top = r.bottom + 4 + h > window.innerHeight - 8 && r.top - 4 - h >= 8 ? r.top - 4 - h : r.bottom + 4;
    p.style.left = left + 'px';
    p.style.top = top + 'px';
  }

  // A locked answer (checked right, or turned in) can't change, so its words get no suggestions
  function locked(S) { return S.box.readOnly || S.box.disabled; }

  function use(S, b, was, w) {
    var box = S.box;
    close();
    if (locked(S)) return;
    if (box.value.slice(b.s, b.e) !== was) { paint(S); return; }   // the words moved
    box.focus();
    box.setSelectionRange(b.s, b.e);
    var ok = false;
    // execCommand keeps Ctrl+Z working and sends the box's input event, which saves the answer
    try { ok = document.execCommand('insertText', false, w); } catch (e) { ok = false; }
    if (!ok || box.value.slice(b.s, b.s + w.length) !== w) {
      box.value = box.value.slice(0, b.s) + w + box.value.slice(b.e);
      box.setSelectionRange(b.s + w.length, b.s + w.length);
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }
    S.typing = -1;
    paint(S);
  }

  function keepLoad() {
    try {
      var list = JSON.parse(localStorage.getItem(KEEP_KEY + (who ? ':' + who : '')) || '[]');
      return new Set(Array.isArray(list) ? list.filter(function (w) { return typeof w === 'string' && w.length <= 40; }) : []);
    } catch (e) { return new Set(); }
  }
  function keepWord(word) {
    var w = String(word).replace(/’/g, "'").toLowerCase();
    keep.add(w);
    var list = Array.from(keep).slice(-KEEP_MAX);
    try { localStorage.setItem(KEEP_KEY + (who ? ':' + who : ''), JSON.stringify(list)); } catch (e) { /* kept for this page only */ }
    ALL.slice().forEach(paint);
  }

  /* ---------------- boxes ---------------- */

  function attach(box, o) {
    if (!box || box.__sckSpell) return box && box.__sckSpell;
    o = o || {};
    if (o.who && String(o.who) !== who) { who = String(o.who).toLowerCase().slice(0, 80); keep = keepLoad(); }
    if (o.extra) addWords(o.extra);
    box.spellcheck = false;
    box.setAttribute('spellcheck', 'false');
    var S = { box: box, host: o.host || null, bad: [], typing: -1, mir: document.createElement('div') };
    box.__sckSpell = S;
    ALL.push(S);
    S.mir.className = 'sck-sp-mirror' + (box.tagName === 'INPUT' ? ' one' : '');
    S.mir.setAttribute('aria-hidden', 'true');
    box.insertAdjacentElement('afterend', S.mir);
    var settle = function () { if (S.typing !== -1) { S.typing = -1; paint(S); } else place(S); };
    box.addEventListener('input', function () { S.typing = box.selectionStart; if (popFor === S) close(); paint(S); });
    box.addEventListener('scroll', function () { S.mir.scrollTop = box.scrollTop; S.mir.scrollLeft = box.scrollLeft; });
    box.addEventListener('keyup', function (e) { if (/^(Arrow|Home|End|Page)/.test(e.key)) settle(); else place(S); });
    box.addEventListener('focus', function () { place(S); });
    box.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== box) settle(); }, 0); });
    box.addEventListener('click', function () {
      settle();
      if (locked(S)) { close(); return; }
      if (box.selectionStart !== box.selectionEnd) return;
      var b = wordAt(S, box.selectionStart, box.selectionStart);
      if (b) open(S, b); else close();
    });
    if (window.ResizeObserver) { S.ro = new ResizeObserver(function () { place(S); }); S.ro.observe(box); }
    load().then(function () { paint(S); });
    return S;
  }

  // A right-click on a marked word opens the same box (the page blocks the browser's own menu anyway).
  window.addEventListener('contextmenu', function (e) {
    var box = e.target, S = box && box.__sckSpell;
    if (!S || locked(S)) return;
    S.typing = -1;
    paint(S);
    var b = wordAt(S, box.selectionStart, box.selectionEnd);
    if (!b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open(S, b);
  }, true);
  document.addEventListener('pointerdown', function (e) { if (pop && !pop.contains(e.target) && (!popFor || e.target !== popFor.box)) close(); }, true);
  document.addEventListener('keydown', function (e) { if (pop && e.key === 'Escape') { close(); } }, true);
  window.addEventListener('resize', function () { close(); ALL.slice().forEach(place); });
  window.addEventListener('scroll', function (e) { if (pop && !(e.target && e.target.nodeType === 1 && pop.contains(e.target))) close(); }, true);

  window.SckSpell = {
    attach: attach,
    refresh: function () { ALL.slice().forEach(paint); },
    ready: load,
    known: function (w, first) { return known(w, !!first); },
    suggest: suggest,
    soundReady: function () { return !!soundMap(); },
    addWords: addWords,
    close: close
  };
})();

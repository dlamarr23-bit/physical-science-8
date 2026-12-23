/* LAB TABLES AND GRAPHS (2026-12-23): data tables students fill in, the timed trials table with its stopwatch, graphs that draw
   themselves, and a copy of an earlier table beside a question. apps-script/SelfCheckTables.gs has the config and the grading.
   The graphs and the trials table are the older Self-Check's (self-check/questions.js: drawTableGraph, drawPairsGraph, drawLab,
   drawGraphQ), drawn by one function here.

   Loads after question-kinds.js and adds itself to QKINDS (draw.table, draw.trials, draw.graph, and what they need in words,
   right, answered, speak and side), so the test page, the editor and Results use it like the other kinds.

   window.QTABLES = {
     is(it)                      a table, trials table or graph question
     only(it, area, ctx)         the graph of a title and text card ("Students only look at it"); answers a view or null
     show(it, answer, marks, answerOf)   an answered table and graph, only to read (results). Marks: one per box, then the labels
     after(list)                 the questions with each graph after the table it draws (a shuffled preview)
     tint(items, id)             the color of the graph line that draws this table
     busy()                      a stopwatch is running, or has a time that isn't in a box yet (not one left alone for 10 minutes)
     reset()                     the stopwatches back to 0 (turned in, a new attempt)
   }
   ctx, besides question-kinds.js's: answer(id): another question's answer now; no(id): its number on this page (0 = not here);
   tint(id); over(box): how many pixels too tall the question is; zoom().
   Answers: tables {"v":[every box, row by row],"t":title,"x":x-axis label,"y":y-axis label}; graphs {"x","y","x2","t"}. */
(function () {
  if (!window.QKINDS) return;
  var NS = 'http://www.w3.org/2000/svg', KINDS = /^(table|trials|graph)$/;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function is(it) { return !!it && KINDS.test(it.kind); }

  /* ---------------- answers ---------------- */
  function read(it, answer) {
    var a = null, T = it && it.table;
    try { a = JSON.parse(String(answer || 'null')); } catch (e) { a = null; }
    if (Array.isArray(a)) {   // the older Self-Check once saved the whole second column
      var old = a, v = [];
      if (T) T.rows.forEach(function (row, r) { row.forEach(function (c, k) { if (c === null) v.push(k === 1 && old[r] != null ? String(old[r]) : ''); }); });
      a = { v: v };
    }
    a = a && typeof a === 'object' ? a : {};
    var s = function (x) { return x == null || typeof x === 'object' ? '' : String(x); };
    return { v: (Array.isArray(a.v) ? a.v : []).map(s), t: s(a.t), x: s(a.x), y: s(a.y), x2: s(a.x2) };
  }
  // A typed number as a graph reads it: 4637, 4,637, 4 637 and 4637 J are all 4637.
  function num(s) {
    var m = /-?(\d+\.?\d*|\.\d+)/.exec(String(s == null ? '' : s).replace(/\u2212/g, '-').replace(/,/g, '').replace(/(\d) (?=\d{3}(?!\d))/g, '$1'));
    return m ? Number(m[0]) : NaN;
  }
  function boxCount(rows) { return rows.reduce(function (n, r) { return n + r.filter(function (c) { return c === null; }).length; }, 0); }
  // The table with the numbers in it: rows of numbers (NaN for an empty box or words)
  function grid(rows, v, given) {
    var n = 0;
    return rows.map(function (row) { return row.map(function (c) { if (c === null) return num(v[n++]); return c === '' ? NaN : given ? num(c) : typeof c === 'number' ? c : /^\s*-?[\d.,]+\s*$/.test(c) ? num(c) : NaN; }); });
  }
  // The numbers in another question's boxes, in order
  function boxNumbers(src, answer) {
    var a = String(answer || '');
    if (!src) return [];
    if (src.rows) return read({ table: src }, a).v.map(num);
    if (src.kind === 'boxes') return a.split('|').map(num);
    if (src.kind === 'mixed') { try { return JSON.parse(a || '[]').map(num); } catch (e) { return []; } }
    return [num(a)];
  }
  function noUnit(h) { return String(h == null ? '' : h).replace(/\s*\([^)]*\)\s*$/, '').trim(); }

  /* ---------------- drawing a graph ---------------- */
  function nice(range) { var raw = range / 5, mag = Math.pow(10, Math.floor(Math.log(raw || 1) / Math.LN10 + 1e-9)), f = raw / mag; return (f <= 1.0001 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag; }
  function fmt(v) { var r = Math.round(v * 1000) / 1000; return Math.abs(r) >= 10000 ? r.toLocaleString('en-US') : String(r); }
  function mark(c, x, y, r) {
    if (c === 1) return '<rect class="lg-mark" x="' + (x - r) + '" y="' + (y - r) + '" width="' + 2 * r + '" height="' + 2 * r + '"/>';
    if (c === 2) return '<polygon class="lg-mark" points="' + x + ',' + (y - r - 1) + ' ' + (x + r + 1) + ',' + (y + r) + ' ' + (x - r - 1) + ',' + (y + r) + '"/>';
    if (c === 3) return '<polygon class="lg-mark" points="' + x + ',' + (y - r - 2) + ' ' + (x + r + 2) + ',' + y + ' ' + x + ',' + (y + r + 2) + ' ' + (x - r - 2) + ',' + y + '"/>';
    return '<circle class="lg-mark" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  }
  // When the points bend upward from 0, 0 (stopping distance and speed), the a of y = a times x squared; else 0: a straight best-fit line.
  function curve(pts, origin) {
    if (pts.filter(function (p) { return p[0] > 0; }).length < 3 || pts.some(function (p) { return p[0] < 0 || p[1] < 0; })) return 0;
    var m = pts.length, x4 = 0, x2y = 0, sxx = 0, sxy = 0, sx = 0, sy = 0;
    pts.forEach(function (p) { var q = p[0] * p[0]; x4 += q * q; x2y += q * p[1]; sxx += q; sxy += p[0] * p[1]; sx += p[0]; sy += p[1]; });
    var a = x2y / x4, slope = sxy / sxx, b0 = 0, d = m * sxx - sx * sx;
    if (!origin) { if (!d) return 0; slope = (m * sxy - sx * sy) / d; b0 = (sy - slope * sx) / m; }
    var miss = function (f) { return pts.reduce(function (t, p) { var e = p[1] - f(p[0]); return t + e * e; }, 0); };
    return a > 0 && miss(function (x) { return a * x * x; }) < miss(function (x) { return slope * x + b0; }) * 0.5 ? a : 0;
  }
  /* M = { series: [{ name, c: marker 0 to 3, color, top, pts: [[x, y]], dash, wide }], fit: dots and one best-fit line (else a line
     through the points of each), origin: lines start at 0, 0, xs: numbers the bottom always shows, xsTop, top, ticks: only these
     numbers along the bottom, empty: words when there is nothing to draw } -> the inside of an svg, M.w wide and M.h tall */
  function plot(M) {
    var W = M.w = M.w || 600, H = M.h = M.h || 380, L = 64, R = W - 20, Tp = M.top ? 40 : 14, B = H - 32, h = [], all = [], bend = 0, one = M.series[0];
    M.series.forEach(function (s) { all = all.concat(s.pts.map(function (p) { return p[1]; })); });
    if (M.fit && one) { bend = curve(one.pts, M.origin); if (bend) { var xb = Math.max.apply(null, one.pts.map(function (p) { return p[0]; })); all.push(bend * xb * xb); } }
    var tall = Math.max.apply(null, all.concat([0])), yMin = Math.min.apply(null, all.concat([0])), yMax = tall > 0 || yMin < 0 ? tall : 1, ys = nice(yMax - yMin || 1);
    yMax = Math.ceil(yMax / ys - 1e-9) * ys; yMin = Math.floor(yMin / ys + 1e-9) * ys;
    var axis = function (top) {
      var xs = ((top ? M.xsTop : M.xs) || []).slice();
      M.series.forEach(function (s) { if (!!s.top === top) s.pts.forEach(function (p) { xs.push(p[0]); }); });
      xs = xs.filter(isFinite);
      var hi = Math.max.apply(null, xs.concat([0])), lo = Math.min.apply(null, xs.concat([0])); if (!(hi > lo)) hi = lo + 1;
      var st = nice(hi - lo), line = M.series.filter(function (s) { return !!s.top === top; })[0];
      if (!M.ticks) { hi = Math.ceil(hi / st - 1e-9) * st; lo = Math.floor(lo / st + 1e-9) * st; }
      return { lo: lo, hi: hi, st: st, line: line, X: function (v) { return Math.round((L + (v - lo) / (hi - lo) * (R - L)) * 10) / 10; } };
    };
    var bot = axis(false), up = M.top ? axis(true) : null;
    var Y = function (v) { return Math.round((B - (v - yMin) / (yMax - yMin || 1) * (B - Tp)) * 10) / 10; };
    var tick = function (x, y, at, t, s) { h.push('<text class="tg-tick' + (s && M.top ? ' tg-col lg-' + s.c : '') + '"' + (s && M.top ? own(s) : '') + ' x="' + x + '" y="' + y + '" text-anchor="' + at + '">' + esc(t) + '</text>'); };
    for (var gy = yMin; gy <= yMax + ys / 2; gy += ys) { h.push('<line class="tg-grid" x1="' + L + '" x2="' + R + '" y1="' + Y(gy) + '" y2="' + Y(gy) + '"/>'); tick(L - 8, Y(gy) + 4, 'end', fmt(gy)); }
    if (M.ticks) M.ticks.forEach(function (v) { tick(bot.X(v), B + 20, 'middle', fmt(v)); });
    else for (var gx = bot.lo; gx <= bot.hi + bot.st / 2; gx += bot.st) tick(bot.X(gx), B + 20, 'middle', fmt(gx), bot.line);
    if (up) { for (gx = up.lo; gx <= up.hi + up.st / 2; gx += up.st) tick(up.X(gx), Tp - 12, 'middle', fmt(gx), up.line); h.push('<line class="tg-axis" x1="' + L + '" x2="' + R + '" y1="' + Tp + '" y2="' + Tp + '"/>'); }
    var y0 = Y(Math.max(yMin, Math.min(0, yMax)));
    h.push('<line class="tg-axis" x1="' + L + '" x2="' + R + '" y1="' + y0 + '" y2="' + y0 + '"/><line class="tg-axis" x1="' + L + '" x2="' + L + '" y1="' + Tp + '" y2="' + B + '"/>');
    var lines = [], marks = [], any = false, clamp = function (v) { return Math.max(yMin, Math.min(yMax, v)); };
    if (M.fit && one) {
      var pts = one.pts, px = pts.map(function (p) { return p[0]; }), x1 = Math.max.apply(null, px), x0 = Math.min.apply(null, px), seg = function (a, b, slope, b0) { lines.push('<line class="tg-fit" x1="' + bot.X(a) + '" y1="' + Y(clamp(slope * a + b0)) + '" x2="' + bot.X(b) + '" y2="' + Y(clamp(slope * b + b0)) + '"/>'); };
      any = pts.length > 0;
      var sx = 0, sy = 0, sxx = 0, sxy = 0, m = pts.length;
      pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
      if (bend) { var d = []; for (var s = 0; s <= 40; s++) { var cx = x1 * s / 40; d.push((s ? 'L' : 'M') + bot.X(cx) + ' ' + Y(clamp(bend * cx * cx))); } lines.push('<path class="tg-fit" fill="none" d="' + d.join(' ') + '"/>'); }
      else if (M.origin && sxx) seg(Math.min(0, x0), Math.max(0, x1), sxy / sxx, 0);
      else if (!M.origin && m >= 2 && m * sxx - sx * sx) { var sl = (m * sxy - sx * sy) / (m * sxx - sx * sx); seg(x0, x1, sl, (sy - sl * sx) / m); }
      pts.forEach(function (p) { marks.push('<circle class="tg-dot" cx="' + bot.X(p[0]) + '" cy="' + Y(p[1]) + '" r="5.5"><title>' + esc(fmt(p[0]) + ', ' + fmt(p[1])) + '</title></circle>'); });
    } else M.series.forEach(function (s) {
      if (!s.pts.length) return;
      any = true;
      var A = s.top && up ? up : bot, path = (M.origin ? [[0, 0]] : []).concat(s.pts);
      if (path.length > 1) lines.push('<polyline class="lg-line lg-' + s.c + (s.dash ? ' tg-dash' : s.wide ? ' tg-wide' : '') + '"' + own(s) + ' points="' + path.map(function (p) { return A.X(p[0]) + ',' + Y(p[1]); }).join(' ') + '"/>');
      s.pts.forEach(function (p) { marks.push('<g class="lg-' + s.c + '"' + own(s) + '>' + mark(s.c, A.X(p[0]), Y(p[1]), s.wide ? 8 : 6) + '<title>' + esc((s.name ? s.name + ': ' : '') + fmt(p[0]) + ', ' + fmt(p[1])) + '</title></g>'); });
    });
    if (!any && M.empty) String(M.empty).split('\n').forEach(function (t, i) { h.push('<text class="tg-empty" x="' + (L + R) / 2 + '" y="' + ((Tp + B) / 2 - 8 + i * 22) + '" text-anchor="middle">' + esc(t) + '</text>'); });
    return h.concat(lines, marks).join('');
  }
  /* The graph gets lower until the question fits the screen, never under 190 pixels (165 beside an article). Too tall even then: the table and the graph
     take turns, with two buttons (a trials table is wide, so its graph is under it). */
  var SHOWN = {}, LOW = 190;
  function fitGraph(zone, g, ctx, both, id) {
    if (!ctx.over || !zone.isConnected) return;
    var z = ctx.zoom ? ctx.zoom() : 1, tabs = zone.querySelector('.qt-tabs');
    if (tabs) tabs.remove();
    zone.classList.remove('one-t', 'one-g');
    var low = zone.closest('.sck-ts-qpane') ? 165 : LOW;
    var room = function () { return Math.max(240, Math.min(760, g.svg.parentNode.clientWidth - (g.svg.previousSibling ? 46 : 0))); };
    var go = function () {
      var w, h; g.size(null); w = room(); h = Math.min(380, w * 0.62); g.size(w, h);
      var much = ctx.over(zone) / z;
      if (much > 0) { h = Math.max(low, h - much); g.size(Math.min(w, h * 2.3), h); }
      return ctx.over(zone) > 1;
    };
    if (!go() || !both || !ctx.fits) return;
    tabs = el('div', 'qt-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Show the table or the graph');
    var put = function (k) { SHOWN[id] = k; zone.classList.toggle('one-t', k === 't'); zone.classList.toggle('one-g', k === 'g'); each(tabs.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === k)); }); if (k === 'g') go(); };
    [['t', 'Table'], ['g', 'Graph']].forEach(function (x) { var b = el('button', '', x[1]); b.type = 'button'; b.setAttribute('data-k', x[0]); b.addEventListener('click', function () { put(x[0]); }); tabs.appendChild(b); });
    zone.insertBefore(tabs, zone.firstChild); put(SHOWN[id] || 't');
  }
  function own(s) { return s.color ? ' style="--lg:' + s.color + '"' : ''; }
  function byX(a, b) { return a[0] - b[0]; }
  function fine(p) { return isFinite(p[0]) && isFinite(p[1]); }

  /* ---------------- what each question graphs ---------------- */
  // Pairs of columns: the words of each pair's first heading before a colon ("Trial 1: Scale A (N)" -> Trial 1)
  function pairNames(T) {
    var out = [];
    for (var k = 0; k + 1 < T.cols.length; k += 2) { var c = String(T.cols[k] || ''), at = c.indexOf(':'); out.push((at > 0 ? c.slice(0, at) : noUnit(T.cols[k + 1]) || 'Columns ' + (k + 1) + ' and ' + (k + 2)).trim().slice(0, 30)); }
    return out;
  }
  function labMath(T, v) {   // { ctl: the control's average, avg: [surface][distance] (minus the control) }
    var L = T.lab, at = 0, n = v.map(num), mean = function (from) { var t = 0; for (var k = 0; k < L.tests; k++) { if (!isFinite(n[from + k])) return NaN; t += n[from + k]; } return t / L.tests; };
    var ctl = L.control ? mean(0) : 0; if (L.control) at = L.tests;
    return { ctl: ctl, avg: L.surfaces.map(function () { return L.distances.map(function () { var m = mean(at); at += L.tests; return m - ctl; }); }) };
  }
  function modelOf(it, a, ctx) {
    var T = it.table, G = it.graph;
    if (T && T.lab) {
      var m = labMath(T, a.v), wait = T.lab.control && !isFinite(m.ctl);
      return { series: T.lab.surfaces.map(function (s, k) { return { name: s, c: k % 4, pts: T.lab.distances.map(function (d, j) { return [d, m.avg[k][j]]; }).filter(fine) }; }), origin: true, xs: T.lab.distances, ticks: [0].concat(T.lab.distances),
        empty: wait ? 'Fill in the control test first.\nThe graph takes the control\'s own time away.' : 'Your lines appear here as you fill in the table.' };
    }
    if (T) {
      var g = grid(T.rows, a.v), M = { origin: !!T.origin, empty: 'Your points appear here\nas you fill in the table.' };
      if (T.pairs) M.series = pairNames(T).map(function (n, k) { return { name: n, c: k % 4, wide: !k, dash: !!k, pts: g.map(function (r) { return [r[2 * k], r[2 * k + 1]]; }).filter(fine).sort(byX) }; });
      else { M.fit = true; M.series = [{ name: '', c: 0, pts: g.map(function (r) { return [r[0], r[1]]; }).filter(fine) }]; M.xs = T.rows.map(function (r) { return typeof r[0] === 'number' ? r[0] : NaN; }); }
      return M;
    }
    var S = it.srcs || {}, top = G.lines.some(function (L) { return L.top; }), missing = {}, xs = [], xsTop = [];
    var out = { origin: G.origin !== false, top: top, xs: xs, xsTop: xsTop, series: G.lines.map(function (L, k) {
      var src = S[L.from], ans = ctx.answer ? ctx.answer(L.from) : '', pts;
      if (L.x) { var ys = boxNumbers(src, ans); L.x.forEach(function (x) { (L.top ? xsTop : xs).push(x); }); pts = L.x.map(function (x, j) { return [x, ys[j]]; }).filter(fine); }
      else { var g = src && src.rows ? grid(src.rows, read({ table: src }, ans).v) : []; pts = g.map(function (r) { return [r[L.xcol], r[L.col]]; }).filter(fine).sort(byX); }
      if (!pts.length) missing[L.from] = true;
      return { name: L.name || lineName(L, src, k), c: k % 4, color: L.color, top: L.top, pts: pts };
    }) };
    out.empty = 'Your points appear here when you\nfill in the boxes in ' + names(Object.keys(missing), ctx) + '.';
    return out;
  }
  function lineName(L, src, k) { return src && src.cols && L.col != null ? noUnit(src.cols[L.col]) || 'Line ' + (k + 1) : 'Line ' + (k + 1); }
  function names(ids, ctx) {
    var n = ids.map(function (id) { return ctx.no ? ctx.no(id) : 0; }).filter(Boolean).sort(function (a, b) { return a - b; });
    if (!n.length || n.length < ids.length) return ids.length > 1 ? 'earlier questions' : 'an earlier question';
    return n.length === 1 ? 'question ' + n[0] : 'questions ' + n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  }

  /* ---------------- the pieces ---------------- */
  function svgNode(cls, box) { var s = document.createElementNS(NS, 'svg'); s.setAttribute('class', cls); s.setAttribute('viewBox', box); return s; }
  // Label places in the order they are graded: [key, words in the empty box]
  function labelsOf(it) {
    var G = it.graph;
    if (G) { if (G.labels === false) return []; var top = G.lines.some(function (L) { return L.top; }), o = [['x', top ? 'Type the bottom axis label' : 'Type the x-axis label'], ['y', 'Type the y-axis label']]; if (top) o.push(['x2', 'Type the top axis label']); if (G.title) o.push(['t', 'Type a title for your graph']); return o; }
    return it.table && !it.table.noGraph ? [['t', 'Type a title for your graph'], ['x', 'Type the x-axis label'], ['y', 'Type the y-axis label']] : [];
  }
  // The graph with its labels. field(key, words): the box (or the words) of one label.
  function graphBox(it, ctx, field) {
    var box = el('div', 'qt-graph'), L = {}, svg = svgNode('tgraph', '0 0 600 380'), mid = el('div', 'qt-mid'), key;
    labelsOf(it).forEach(function (x) { L[x[0]] = field(x[0], x[1]); });
    svg.setAttribute('role', 'img');
    if (L.t) box.appendChild(L.t);
    if (L.x2) box.appendChild(L.x2);
    if (L.y) { var y = el('div', 'qt-y'); y.appendChild(L.y); mid.appendChild(y); }
    mid.appendChild(svg); box.appendChild(mid);
    if (L.x) box.appendChild(L.x);
    var M = modelOf(it, read(it, ''), ctx);
    if (M.series.length > 1) {
      key = el('ul', 'qt-key'); key.setAttribute('aria-label', 'Which line is which');
      M.series.forEach(function (s) {
        var li = el('li'), sw = svgNode('lg-' + s.c, '0 0 36 16');
        sw.setAttribute('aria-hidden', 'true');
        if (s.color) sw.style.setProperty('--lg', s.color);
        sw.innerHTML = '<line class="lg-line' + (s.dash ? ' tg-dash' : s.wide ? ' tg-wide' : '') + '" x1="2" y1="8" x2="34" y2="8"/>' + mark(s.c, 18, 8, 5);
        li.appendChild(sw); li.appendChild(document.createTextNode(s.name + (M.top ? s.top ? ' (numbers along the top)' : ' (numbers along the bottom)' : '')));
        key.appendChild(li);
      });
      box.appendChild(key);
    }
    var last = null, size = null, me;
    return me = { node: box, svg: svg,
      // w and h: the size on the screen in pixels (null: as wide as it can be), so its words never get small
      size: function (w, h) { size = w ? [Math.round(w), Math.round(h)] : null; svg.style.flex = size ? 'none' : ''; svg.style.width = size ? size[0] + 'px' : ''; box.style.setProperty('--gh', size ? size[1] + 'px' : '236px'); if (last) me.draw(last); },
      draw: function (a) {
      last = a;
      var m = modelOf(it, a, ctx), n = m.series.reduce(function (t, s) { return t + s.pts.length; }, 0);
      if (size) { m.w = size[0]; m.h = size[1]; }
      svg.innerHTML = plot(m); svg.setAttribute('viewBox', '0 0 ' + m.w + ' ' + m.h);
      svg.setAttribute('aria-label', 'Graph with ' + n + (n === 1 ? ' point' : ' points') + (m.series.length > 1 ? ', one line for each of ' + m.series.map(function (s) { return s.name; }).join(', ') : ''));
    } };
  }
  // A table. cell(n, label): the box (or the words) of box n.
  function tableNode(T, tint, cell) {
    var t = el('table', 'dtable'), hr = el('tr'), tb = el('tbody'), n = 0;
    if (tint) { t.classList.add('tcolor'); t.style.setProperty('--tcol', tint); }
    T.cols.forEach(function (c) { var th = el('th', null, c); th.scope = 'col'; hr.appendChild(th); });
    t.appendChild(el('thead')).appendChild(hr);
    T.rows.forEach(function (row, r) {
      var tr = el('tr'), first = row[0] != null && String(row[0]).trim() !== '' ? noUnit(T.cols[0]) + ' ' + row[0] : 'row ' + (r + 1);
      row.forEach(function (c, k) { var td = el('td'); if (c === null) { td.appendChild(cell(n++, (T.cols[k] || 'Column ' + (k + 1)) + ', ' + first)); td.className = 'in'; } else td.textContent = String(c); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }
  function wrapNode(cls, node) { var w = el('div', cls); w.appendChild(node); return w; }
  // The trials tables: { ctl: the control's (or null), main, averages(v) }
  function labNodes(T, cell) {
    var L = T.lab, one = L.tests === 1, n = 0, k, tr, out = { ctl: null }, ctlAvg = null, avg = [];
    var th = function (row, t, cs, rs) { var h = el('th', null, t); if (cs > 1) h.colSpan = cs; if (rs > 1) h.rowSpan = rs; row.appendChild(h); return h; };
    var box = function (row, label) { var td = el('td', 'in'); td.appendChild(cell(n++, label)); row.appendChild(td); };
    if (L.control) {
      var c = el('table', 'dtable lab ctl'), hr = el('tr'), b = el('tbody');
      th(hr, 'Control');
      for (k = 1; k <= L.tests; k++) th(hr, one ? 'Time (s)' : 'Test ' + k + ' (s)');
      if (!one) th(hr, 'Average (s)');
      c.appendChild(el('thead')).appendChild(hr);
      tr = el('tr'); tr.appendChild(el('td', 'name', L.control));
      for (k = 1; k <= L.tests; k++) box(tr, L.control + (one ? '' : ', test ' + k));
      if (!one) tr.appendChild(ctlAvg = el('td', 'avg'));
      b.appendChild(tr); c.appendChild(b); out.ctl = c;
    }
    var t = el('table', 'dtable lab'), h1 = el('tr'), h2 = el('tr'), head = el('thead'), tb = el('tbody');
    th(h1, 'Surface', 1, one ? 1 : 2);
    L.distances.forEach(function (d) { th(h1, d + ' ' + L.unit + (one ? ' (s)' : ''), L.tests); });
    if (!one) {
      th(h1, 'Average (s)', L.distances.length);
      L.distances.forEach(function () { for (var j = 1; j <= L.tests; j++) th(h2, 'Test ' + j); });
      L.distances.forEach(function (d) { th(h2, d + ' ' + L.unit); });
    }
    head.appendChild(h1); if (!one) head.appendChild(h2); t.appendChild(head);
    L.surfaces.forEach(function (name, s) {
      tr = el('tr'); tr.appendChild(el('td', 'name', name)); avg[s] = [];
      L.distances.forEach(function (d) { for (var j = 1; j <= L.tests; j++) box(tr, name + ', ' + d + ' ' + L.unit + (one ? '' : ', test ' + j)); });
      if (!one) L.distances.forEach(function (d, j) { avg[s][j] = el('td', 'avg'); tr.appendChild(avg[s][j]); });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    out.main = t;
    out.averages = function (v) {
      var m = labMath(T, v), say = function (x) { return isFinite(x) ? (Math.round(x * 1000) / 1000).toFixed(3) : ''; };
      if (ctlAvg) ctlAvg.textContent = say(m.ctl);
      if (!one) m.avg.forEach(function (r, s) { r.forEach(function (x, j) { avg[s][j].textContent = say(x); }); });
    };
    out.note = one ? '' : 'Average = the ' + L.tests + ' tests added up, then divided by ' + L.tests + (L.control ? ', minus the control\'s average' : '') + '.';
    return out;
  }

  /* ---------------- the stopwatch ---------------- */
  // Kept for each question, so it goes on while the student looks at another one.
  var SW = {}, beat = 0;
  function clock(ms) { var s = Math.max(0, ms) / 1000; if (s < 60) return s.toFixed(3); var m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(3); }
  function now(w) { return w.acc + (w.run ? performance.now() - w.t0 : 0); }
  function running() { return Object.keys(SW).some(function (k) { return SW[k].run; }); }
  function busy() { return Object.keys(SW).some(function (k) { var w = SW[k]; return (w.run || w.acc > 0) && performance.now() - w.t0 < 600000; }); }
  function reset() { SW = {}; }
  function pulse() { beat = 0; Object.keys(SW).forEach(function (k) { var w = SW[k]; if (w.run && w.num && w.num.isConnected) w.num.textContent = clock(now(w)); }); if (running()) beat = requestAnimationFrame(pulse); }
  function watchOf(id) { return SW[id] || (SW[id] = { run: false, t0: 0, acc: 0, at: -1 }); }
  // cells: the boxes; put(k, text): types a time in box k
  function watchBox(id, cells, put) {
    var w = watchOf(id), box = el('div', 'qt-watch'), time = el('div', 'time'), btns = el('div', 'btns'), hint = el('div', 'say'), off = false;
    w.num = el('span', null, clock(now(w))); time.appendChild(w.num); time.appendChild(el('small', null, 's')); time.setAttribute('role', 'timer'); time.setAttribute('aria-label', 'Stopwatch');
    var btn = function (cls, t) { var b = el('button', cls, t); b.type = 'button'; btns.appendChild(b); return b; };
    var go = btn('go', 'Start'), use = btn('use', 'Use this time'), reset = btn('reset', 'Reset');
    box.appendChild(time); box.appendChild(btns); box.appendChild(hint);
    // the box clicked last, else the first empty one
    var target = function () { if (cells[w.at]) return w.at; for (var k = 0; k < cells.length; k++) if (!cells[k].value.trim()) return k; return -1; };
    var paint = function () {
      go.textContent = w.run ? 'Stop' : 'Start'; go.classList.toggle('on', w.run);
      go.disabled = off; reset.disabled = off || !(now(w) > 0); use.disabled = off || w.run || !(w.acc > 0) || target() === -1;
      var k = target(); hint.textContent = '';
      if (k === -1) { hint.textContent = 'Every box is full. Click a box to time it again.'; return; }
      hint.appendChild(document.createTextNode('The next time goes in: ')); hint.appendChild(el('b', null, cells[k].getAttribute('aria-label') + (cells[k].value.trim() ? ' (it takes the place of ' + cells[k].value.trim() + ')' : '')));
    };
    go.addEventListener('click', function () { if (w.run) { w.acc = now(w); w.run = false; w.num.textContent = clock(w.acc); } else { w.run = true; w.t0 = performance.now(); if (!beat) beat = requestAnimationFrame(pulse); } paint(); });
    reset.addEventListener('click', function () { w.run = false; w.acc = 0; w.num.textContent = clock(0); paint(); });
    use.addEventListener('click', function () {
      var k = target(); if (k === -1 || w.run || !(w.acc > 0)) return;
      put(k, (w.acc / 1000).toFixed(3));
      w.acc = 0; w.num.textContent = clock(0); w.at = -1;
      for (var j = 1; j <= cells.length; j++) { var i = (k + j) % cells.length; if (!cells[i].value.trim()) { w.at = i; break; } }
      if (w.at !== -1) cells[w.at].focus({ preventScroll: true });
      paint();
    });
    paint();
    return { node: box, paint: paint, pick: function (k) { w.at = k; paint(); }, lock: function (on) { off = on; if (on && w.run) { w.acc = now(w); w.run = false; } paint(); } };
  }

  /* ---------------- a question students answer ---------------- */
  function tone(m) { return m === true || m === 1 ? 'ok' : m === false || m === 0 ? 'no' : m == null ? '' : 'part'; }
  function draw(it, area, ctx) {
    ctx = ctx || {};
    var T = it.table, a = read(it, ctx.get ? ctx.get() : ''), marks = ctx.marks || null, off = !!ctx.readOnly, zone = el('div', 'qk qt qt-k-' + it.kind), fields = [], cells = [], labs = {}, labKeys = labelsOf(it), n = T ? boxCount(T.rows) : 0, watch = null, lab = null, g = null;
    while (a.v.length < n) a.v.push('');
    var tidy = function (s) { return String(s).replace(/\s+/g, ' ').replace(/\u2212/g, '-').trim(); };
    var save = function () {
      var o = {}, any = a.v.some(function (x) { return tidy(x); });
      if (T) { o.v = a.v.map(tidy); o.t = tidy(a.t); o.x = tidy(a.x); o.y = tidy(a.y); } else { o.x = tidy(a.x); o.y = tidy(a.y); if (it.graph.title) o.t = tidy(a.t); if (it.graph.lines.some(function (L) { return L.top; })) o.x2 = tidy(a.x2); }
      labKeys.forEach(function (x) { if (tidy(a[x[0]])) any = true; });
      marks = null; ctx.set(any ? JSON.stringify(o) : ''); paint();
    };
    var typing = function (inp, put) {
      inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false;
      inp.addEventListener('input', function () { put(inp.value); save(); redraw(); });
      inp.addEventListener('keydown', function (e) {
        var k = fields.indexOf(inp), c = cells.indexOf(inp), to = null;
        if (e.key === 'Enter') to = fields.slice(k + 1).filter(function (f) { return f.offsetParent; })[0];
        else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && c !== -1) {   // the box above or below
          var td = inp.parentNode, tr = td.parentNode, i = Array.prototype.indexOf.call(tr.children, td);
          for (tr = e.key === 'ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling; tr && !to; tr = e.key === 'ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling) to = tr.children[i] && tr.children[i].querySelector('input');
        } else return;
        e.preventDefault(); if (to) { to.focus(); to.select(); }
      });
      return inp;
    };
    var cell = function (k, label) {
      var inp = typing(el('input', 'tcell'), function (v) { a.v[k] = v; });
      inp.inputMode = 'decimal'; inp.maxLength = 20; inp.value = a.v[k] || ''; inp.setAttribute('aria-label', label);
      inp.addEventListener('focus', function () { if (watch) watch.pick(k); });
      cells[k] = inp; fields.push(inp);
      return inp;
    };
    var label = function (k, words) {
      var inp = typing(el('input', 'tlabel tl-' + k), function (v) { a[k] = v; });
      inp.maxLength = k === 't' ? 120 : 80; inp.placeholder = words; inp.value = a[k] || ''; inp.setAttribute('aria-label', words);
      labs[k] = inp;
      return inp;
    };
    var left = null;
    if (T && T.lab) {
      lab = labNodes(T, cell);
      left = el('div', 'qt-left');
      watch = watchBox(it.id, cells, function (k, v) { a.v[k] = v; cells[k].value = v; save(); redraw(); });
      var bar = el('div', 'qt-bar'); bar.appendChild(watch.node);
      if (lab.ctl) bar.appendChild(wrapNode('qt-scroll', lab.ctl));
      left.appendChild(bar);
      left.appendChild(wrapNode('qt-scroll', lab.main));
      if (lab.note) left.appendChild(el('p', 'qt-note', lab.note));
    } else if (T) left = wrapNode('qt-left qt-scroll', tableNode(T, ctx.tint ? ctx.tint(it.id) : '', cell));
    if (left) { zone.appendChild(left); if (T.rows.length > 9) zone.classList.add('tight'); }
    if (it.graph || !T.noGraph) {
      g = graphBox(it, ctx, label);
      if (it.graph) g.node.appendChild(el('p', 'qt-note', from(it, ctx)));
      zone.appendChild(g.node);
      ['t', 'x2', 'y', 'x'].forEach(function (k) { if (labs[k]) fields.push(labs[k]); });
    } else zone.classList.add('alone');
    area.appendChild(zone);

    function redraw() { if (g) g.draw(a); if (lab) lab.averages(a.v); if (watch) watch.paint(); }
    function paint() {
      var set = function (node, inp, m, blankNo) { var t = marks ? inp.value.trim() || blankNo ? tone(m) : '' : ''; ['ok', 'no', 'part'].forEach(function (c) { node.classList.toggle('qt-' + c, c === t); }); inp.readOnly = off; };
      // an empty box turns red in a plain table; a table with math or trials is filled in over a whole class
      cells.forEach(function (inp, k) { set(inp.parentNode, inp, marks ? marks[k] : null, T && !T.math && !T.lab); });
      labKeys.forEach(function (x, k) { set(labs[x[0]], labs[x[0]], marks ? marks[cells.length + k] : null, false); });
      if (watch) watch.lock(off);
    }
    function fit() { if (g) fitGraph(zone, g, ctx, !!T, it.id); }
    redraw(); paint();
    return { mark: function (m) { marks = m || null; paint(); }, lock: function (on) { off = !!on; paint(); }, fit: fit };
  }
  // "The points come from your numbers in question 2. Mass goes up the side and Volume goes along the bottom."
  function from(it, ctx) {
    var ids = [], S = it.srcs || {}, cols = it.graph.lines.filter(function (L) { return L.col != null; }), bot = cols.filter(function (L) { return !L.top; })[0], top = cols.filter(function (L) { return L.top; })[0], name = function (L, k) { var s = S[L.from]; return s && s.cols ? noUnit(s.cols[k]) : ''; };
    it.graph.lines.forEach(function (L) { if (ids.indexOf(L.from) === -1) ids.push(L.from); });
    var up = bot ? name(bot, bot.col) : '', b = bot ? name(bot, bot.xcol) : '', t = top ? name(top, top.xcol) : '';
    return 'The points come from your numbers in ' + names(ids, ctx) + '.' + (up && b ? ' ' + up + ' goes up the side and ' + b + ' goes along the bottom' + (t ? ', with ' + t + ' along the top.' : '.') : '');
  }
  function only(it, area, ctx) {
    if (!it.graph) return null;
    var zone = el('div', 'qk qt qt-only'), g = graphBox(it, ctx, function () { return null; });
    g.node.appendChild(el('p', 'qt-note', from(it, ctx)));
    zone.appendChild(g.node); area.appendChild(zone); g.draw(read(it, ''));
    return { mark: function () {}, lock: function () {}, fit: function () { fitGraph(zone, g, ctx, false, it.id); } };
  }

  /* ---------------- only to read ---------------- */
  function show(it, answer, marks, answerOf) {
    var T = it.table, a = read(it, answer), n = T ? boxCount(T.rows) : 0, zone = el('div', 'qk qt qt-show qt-k-' + it.kind), ctx = { answer: answerOf || function () { return ''; } }, keys = labelsOf(it).map(function (x) { return x[0]; });
    var words = function (cls, v, m) { var s = el('span', cls + (marks && tone(m) ? ' qt-' + tone(m) : ''), v || ''); if (!v) { s.classList.add('none'); s.textContent = '(blank)'; } return s; };
    var cell = function (k) { return words('val', a.v[k], marks ? marks[k] : null); };
    if (T) {
      var left = el('div', 'qt-left qt-scroll');
      if (T.lab) { var lab = labNodes(T, cell); if (lab.ctl) left.appendChild(lab.ctl); left.appendChild(lab.main); lab.averages(a.v); } else left.appendChild(tableNode(T, '', cell));
      zone.appendChild(left);
    }
    if (it.graph || !T.noGraph) { var g = graphBox(it, ctx, function (k) { return words('lab', a[k], marks ? marks[n + keys.indexOf(k)] : null); }); zone.appendChild(g.node); g.draw(a); }
    return zone;
  }
  // A copy of question it.show's table, with the numbers typed there
  function copy(it, ctx) {
    var src = it.srcs && it.srcs[it.show];
    if (!src || !src.rows) return null;
    var a = read({ table: src }, ctx.answer ? ctx.answer(it.show) : ''), no = ctx.no ? ctx.no(it.show) : 0, box = el('div', 'qk qt qt-copy');
    box.appendChild(el('div', 'cap', 'Your table from ' + (no ? 'question ' + no : 'an earlier question')));
    var cell = function (k) { var s = el('span', 'val', a.v[k] || ''); if (!a.v[k]) s.classList.add('none'); return s; };
    if (src.lab) { var lab = labNodes(src, cell), w = el('div', 'qt-scroll'); if (lab.ctl) w.appendChild(lab.ctl); w.appendChild(lab.main); lab.averages(a.v); box.appendChild(w); }
    else box.appendChild(wrapNode('qt-scroll', tableNode(src, ctx.tint ? ctx.tint(it.show) : '', cell)));
    return box;
  }

  /* ---------------- into QKINDS ---------------- */
  var was = { words: QKINDS.words, right: QKINDS.right, answered: QKINDS.answered, speak: QKINDS.speak, side: QKINDS.side, layout: QKINDS.layout };
  ['table', 'trials', 'graph'].forEach(function (k) { QKINDS.draw[k] = draw; if (QKINDS.kinds.indexOf(k) === -1) QKINDS.kinds.push(k); });
  var NAMES = { t: 'Title', x: 'Bottom label', y: 'Side label', x2: 'Top label' };
  QKINDS.words = function (it, answer) {
    if (!is(it)) return was.words(it, answer);
    var a = read(it, answer), out = [], n = 0;
    if (!String(answer || '').trim()) return '';
    if (it.table) it.table.rows.forEach(function (r) { out.push(r.map(function (c) { return c === null ? a.v[n++] || '(blank)' : String(c).trim(); }).filter(String).join(', ')); });
    labelsOf(it).forEach(function (x) { out.push(NAMES[x[0]] + ': ' + (a[x[0]] || '(blank)')); });
    return out.join('\n');
  };
  QKINDS.right = function (it, r) { return is(it) ? String(r || '').split(' | ').join('\n') : was.right(it, r); };
  QKINDS.answered = function (it, answer) {
    if (!is(it)) return was.answered(it, answer);
    var a = read(it, answer); return a.v.concat([a.t, a.x, a.y, a.x2]).some(function (x) { return x.trim() !== ''; });
  };
  QKINDS.speak = function (it, seed) {
    if (!is(it)) return was.speak(it, seed);
    var t = window.SCK_RICH ? SCK_RICH.plain(it.q) : String(it.q || ''), T = it.table;
    if (T && T.lab) t += ' A table of times in seconds. The surfaces are ' + T.lab.surfaces.join(', ') + '. The distances are ' + T.lab.distances.join(', ') + ' ' + T.lab.unit + '.';
    else if (T) t += ' A table to fill in. The columns are ' + T.cols.join(', ') + '.';
    if (labelsOf(it).length) t += ' ' + labelsOf(it).map(function (x) { return x[1]; }).join('. ') + '.';
    return t;
  };
  QKINDS.side = function (it, ctx) {
    var box = was.side(it, ctx), c = it.show ? copy(it, ctx || {}) : null;
    if (c) { if (!box) box = el('div', 'qk-side'); box.appendChild(c); box.classList.add('has-table'); }
    return box;
  };
  QKINDS.layout = function (it, area, sideEl) { return was.layout(it, area, sideEl == null ? QKINDS.side(it, {}) || false : sideEl); };

  // Shuffled: a question that draws from another comes after it, in the same part (as scTbAfter in SelfCheckTables.gs)
  function after(list) {
    for (var pass = 0; pass < 5; pass++) {
      var moved = false;
      list.slice().forEach(function (it) {
        if (!it.srcs) return;
        var at = list.indexOf(it), to = -1;
        list.forEach(function (x, k) { if (it.srcs.hasOwnProperty(x.id) && (x.section || '') === (it.section || '')) to = Math.max(to, k); });
        if (to > at) { list.splice(at, 1); list.splice(to, 0, it); moved = true; }
      });
      if (!moved) break;
    }
    return list;
  }
  function tint(items, id) { var out = ''; (items || []).forEach(function (it) { if (!out && it.graph) it.graph.lines.forEach(function (L) { if (!out && L.col != null && L.color && L.from === id) out = L.color; }); }); return out; }
  window.QTABLES = { is: is, only: only, show: show, after: after, tint: tint, busy: busy, reset: reset, labels: labelsOf };
})();

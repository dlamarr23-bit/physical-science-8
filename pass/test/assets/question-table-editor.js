/* THE EDITOR OF LAB TABLES AND GRAPHS (2026-12-23): the data table grid, the math a column checks, the trials table, the lines of a
   graph and "Show their table from". question-editor.js draws the card and keeps the data; this file turns the "Table config" cell
   into boxes and buttons and back. What the cell holds is the older Self-Check's config (SelfCheckTables.gs reads it), and a setting
   this page doesn't know stays in it.

   window.QE_TABLE = {
     KINDS, CELL            for the list of kinds
     kind(type, config)     table, trials, graph, or note (a graph students only look at), or ''
     only(type, config)     a graph students only look at
     blank(kind)            the config of a new one
     item(config)           { table } or { graph } as students get it, or { error }
     grid(H), html(H, k)    the grid of a data table; everything under it
     write, run, pick, next, paste    typing, buttons (data-qe="tb..."), menus and check boxes (data-tb), Enter, pasting
     problems(type, config, q) what is not finished, in plain words
     lay(H)                 the "Show their table from" menu in Layout
   }
   H, from question-editor.js: { r, id, cfg, get, put, others(), graphs(), esc, keys, x, plus, sub, change, sure, focus, say }. */
(function () {
  'use strict';
  var COL = 'Table config', SHOW = 'Show table from';
  var OPS = { sub: ['Subtract', '-', '−'], add: ['Add', '+', '+'], mul: ['Multiply', '*', '×'], div: ['Divide', '/', '÷'], avg: ['Average', '+', '+'] };
  var DENS = [['blocks', 'How many blocks'], ['mass', 'Mass'], ['length', 'Length'], ['width', 'Width'], ['height', 'Height'], ['volume', 'Volume'], ['density', 'Density']];
  var COLORS = [['', 'Auto'], ['#0072b2', 'Blue'], ['#c04e00', 'Orange'], ['#00795a', 'Green'], ['#a23b8e', 'Purple'], ['#b3261e', 'Red'], ['#5b6570', 'Gray']];
  var LABS = { t: 'Title', x: 'Along the bottom', y: 'Up the side', x2: 'Along the top' };

  function parse(text) { var t = null; try { t = JSON.parse(String(text || '').replace(/[\u201c\u201d]/g, '"')); } catch (e) { t = null; } return t && typeof t === 'object' && !Array.isArray(t) ? t : null; }
  function typeOf(type) { type = String(type || '').toLowerCase().trim(); return /^((data|lab) )?table$/.test(type) ? 'table' : /^(timed )?trials( table)?$/.test(type) ? 'trials' : type === 'graph' ? 'graph' : ''; }
  function kind(type, config) {
    var k = typeOf(type), c = k && parse(config);
    if (!k || !c) return k;
    if (c.lab) return 'trials';
    if (c.graph) return c.graph.labels === false ? 'note' : 'graph';
    return c.cols ? 'table' : k;
  }
  function only(type, config) { return !!typeOf(type) && kind(type, config) === 'note'; }
  function blank(k) {
    return JSON.stringify(k === 'trials' ? { lab: { surfaces: ['Surface 1', 'Surface 2'], distances: [20, 40, 60], tests: 3, unit: 'cm', control: false } } :
      k === 'graph' ? { graph: { lines: [{ name: '', from: '', col: 1, xcol: 0 }] } } : { cols: ['Time (s)', 'Distance (m)'], rows: [[0, null], [1, null], [2, null], [3, null]] });
  }
  function isNum(v) { return /^-?(\d+\.?\d*|\.\d+)$/.test(String(v).trim()); }
  function box(v) { return v === null || v === undefined || v === ''; }
  function noUnit(h) { return String(h == null ? '' : h).replace(/\s*\([^)]*\)\s*$/, '').trim(); }
  function name(t, c) { return noUnit(t.cols[c]) || 'Column ' + (c + 1); }

  /* ---------------- as students get it ---------------- */
  function item(text) {
    var t = parse(text);
    if (!t) return { error: true };
    if (t.graph) {
      var g = { lines: (t.graph.lines || []).map(function (L) { var o = { name: String(L.name || ''), from: String(L.from == null ? '' : L.from), top: L.top === true, color: /^#[0-9a-f]{6}$/i.test(L.color || '') ? L.color : undefined }; if (L.col != null && L.xcol != null) { o.col = Number(L.col); o.xcol = Number(L.xcol); } else o.x = (L.x || []).map(function (v) { return v === '' || v === null ? NaN : Number(v); }); return o; }) };
      if (t.graph.origin === false) g.origin = false;
      if (t.graph.labels === false) g.labels = false; else if (t.graph.title === true) g.title = true;
      return { graph: g };
    }
    if (t.lab) {
      var L = t.lab, s = (L.surfaces || []).map(function (x) { return String(x).trim(); }).filter(String).slice(0, 6), d = (L.distances || []).map(Number).filter(function (x) { return isFinite(x) && x > 0; }).slice(0, 6), n = Math.min(5, Math.max(1, Math.round(Number(L.tests)) || 3)), unit = String(L.unit || 'cm').trim() || 'cm', ctl = L.control === false ? '' : String(L.control == null ? 'Ramp only (control)' : L.control).trim();
      if (!s.length || !d.length) return { error: true };
      var cols = ['Surface', 'Distance (' + unit + ')'], rows = [], e = function () { var b = []; for (var j = 0; j < n; j++) b.push(null); return b; };
      for (var k = 1; k <= n; k++) cols.push('Test ' + k + ' (s)');
      if (ctl) rows.push([ctl, ''].concat(e()));
      s.forEach(function (x) { d.forEach(function (y) { rows.push([x, y].concat(e())); }); });
      return { table: { cols: cols, rows: rows, lab: { surfaces: s, distances: d, tests: n, unit: unit, control: ctl }, noGraph: t.noGraph === true } };
    }
    if (!t.cols || !t.cols.length || !t.rows || !t.rows.length) return { error: true };
    return { table: { cols: t.cols.map(String), rows: t.rows.map(function (r) { return t.cols.map(function (_, c) { return box(r[c]) ? null : r[c]; }); }), pairs: t.pairs === true && t.cols.length >= 4 && t.cols.length % 2 === 0, origin: t.origin === true, noGraph: t.noGraph === true || t.cols.length < 2, math: !!t.calc } };
  }
  function boxes(rows) { return rows.reduce(function (n, r) { return n + r.filter(function (v) { return v === null; }).length; }, 0); }

  /* ---------------- the math of a column ---------------- */
  // "col1 - col2" -> { op, terms: ['c1', 'c2'] } (a column is c and its number, a number is itself), or null when it is longer than the builder
  function readMath(f) {
    var s = String(f || '').toLowerCase().replace(/\s+/g, '').replace(/[x×]/g, '*').replace(/÷/g, '/'), m = /^\((.+)\)\/(\d+)$/.exec(s), t, avg = false;
    if (m && !/[()\-*\/]/.test(m[1]) && m[1].split('+').length === Number(m[2])) { s = m[1]; avg = true; }
    if (/[()]/.test(s)) return null;
    var op = ['-', '+', '*', '/'].filter(function (o) { return s.indexOf(o) > 0; });
    if (op.length > 1) return null;
    t = op.length ? s.split(op[0]) : [s];
    if (t.some(function (x) { return x !== '' && x !== '?' && !/^(col\d+|\d*\.?\d+)$/.test(x); })) return null;
    if ((op[0] === '-' || op[0] === '/') && t.length > 2) return null;
    if (t.length < 2) t.push('?');
    return { op: avg ? 'avg' : { '-': 'sub', '+': 'add', '*': 'mul', '/': 'div' }[op[0]] || 'sub', terms: t.map(function (x) { return /^col/.test(x) ? 'c' + x.slice(3) : x === '?' ? '' : x; }) };
  }
  function writeMath(m) {
    var t = m.terms.map(function (x) { return x === '' ? '?' : x.charAt(0) === 'c' ? 'col' + x.slice(1) : x; });
    return m.op === 'avg' ? '(' + t.join(' + ') + ') / ' + t.length : t.join(' ' + OPS[m.op][1] + ' ');
  }
  function sayMath(t, f) { return String(f).replace(/col\s*(\d+)/gi, function (_, c) { return name(t, Number(c)); }).replace(/\s*\*\s*/g, ' × ').replace(/\s*\/\s*/g, ' ÷ '); }
  function density(calc) { return !!calc && (DENS.some(function (d) { return calc[d[0]] != null; }) || !!calc.edge); }
  // After columns moved: map[old] = new place, or -1 when it is gone
  function moveCalc(t, map) {
    if (!t.calc) return;
    var out = {};
    Object.keys(t.calc).forEach(function (k) {
      var m = /^col\s*(\d+)$/i.exec(k), v = t.calc[k];
      if (m) {
        var gone = map[Number(m[1])] < 0 || map[Number(m[1])] == null, f = String(v).replace(/col\s*(\d+)/gi, function (_, c) { if (!(map[Number(c)] >= 0)) gone = true; return 'col' + map[Number(c)]; });
        if (!gone) out['col' + map[Number(m[1])]] = f;
      } else if (DENS.some(function (d) { return d[0] === k; })) { if (map[Number(v)] >= 0) out[k] = map[Number(v)]; }
      else out[k] = v;
    });
    if (Object.keys(out).length) t.calc = out; else delete t.calc;
  }

  /* ---------------- drawing the boxes ---------------- */
  function sel(H, what, now, list, say) { return '<select data-tb="' + what + '" aria-label="' + H.esc(say) + '">' + list.map(function (o) { return '<option value="' + H.esc(o[0]) + '"' + (String(o[0]) === String(now) ? ' selected' : '') + '>' + H.esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  function chk(what, on, words, off) { return '<label class="qe-chk"><input type="checkbox" data-tb="' + what + '"' + (on ? ' checked' : '') + (off ? ' disabled' : '') + '> ' + words + '</label>'; }
  function inp(H, f, v, ph, cls) { return '<input class="qe-in box' + (cls ? ' ' + cls : '') + '" type="text" autocomplete="off" value="' + H.esc(v == null ? '' : v) + '" data-f="tb:' + f + '" placeholder="' + H.esc(ph) + '" aria-label="' + H.esc(ph) + '">'; }
  function small(act, d, sign, say, off) { return '<button type="button" class="tb-b" data-qe="' + act + '"' + d + (off ? ' disabled' : '') + ' title="' + say + '" aria-label="' + say + '">' + sign + '</button>'; }

  function grid(H) {
    var t = parse(H.cfg), n, h;
    if (!t || !t.cols || !t.rows) return '<p class="qe-tip">This table can\'t be read. <button type="button" class="b sm" data-qe="tbnew">Start a new table</button></p>';
    n = t.cols.length;
    h = H.sub('The table', 'click a cell\'s corner to switch it: your number or word, or a box students fill in') + '<div class="qe-scroll"><table class="qe-tb"><thead><tr class="tools"><th></th>';
    t.cols.forEach(function (_, c) {
      var m = !!(t.calc && t.calc['col' + c]), d = ' data-i="' + c + '"';
      h += '<th><span class="tb-ct">' + small('tbcl', d, '‹', 'Move column ' + (c + 1) + ' left', !c) + small('tbcr', d, '›', 'Move column ' + (c + 1) + ' right', c === n - 1) + small('tbcall', d, '☐', 'Make the whole column student boxes') + small('tbcdel', d, '×', 'Take out column ' + (c + 1), n < 2) + '</span>' +
        '<button type="button" class="tb-math' + (m ? ' on' : '') + '" data-qe="tbmath"' + d + ' aria-pressed="' + m + '" title="Students find these numbers with math, and the page checks it">Students work this out</button></th>';
    });
    h += '<th></th></tr><tr><th></th>' + t.cols.map(function (x, c) { return '<th class="hd"><textarea class="qe-in" rows="1" data-f="tb:c:' + c + '" placeholder="Heading ' + (c + 1) + '" aria-label="Heading ' + (c + 1) + '">' + H.esc(x) + '</textarea></th>'; }).join('') + '<th></th></tr></thead><tbody>';
    t.rows.forEach(function (row, r) {
      h += '<tr><th>' + small('tbrup', ' data-i="' + r + '"', '‹', 'Move row ' + (r + 1) + ' up', !r) + '</th>';
      for (var c = 0; c < n; c++) {
        var b = box(row[c]), d = ' data-i="' + r + '" data-c="' + c + '"', at = 'Row ' + (r + 1) + ', ' + name(t, c);
        h += b ? '<td class="stu"><button type="button" data-qe="tbcell"' + d + ' title="Click to type your own number or word here" aria-label="' + H.esc(at) + ': students fill this in. Click to type your own.">Student box</button></td>' :
          '<td><input type="text" autocomplete="off" value="' + H.esc(String(row[c]).trim()) + '" data-f="tb:v:' + r + ':' + c + '" aria-label="' + H.esc(at) + '"><button type="button" class="tb-sw" data-qe="tbcell"' + d + ' title="Make it a student box" aria-label="' + H.esc(at) + ': make it a student box">☐</button></td>';
      }
      h += '<th>' + small('tbrdel', ' data-i="' + r + '"', '×', 'Take out row ' + (r + 1), t.rows.length < 2) + '</th></tr>';
    });
    return h + '</tbody></table></div>' + (t.rows.length < 60 ? H.plus('tbradd', 'Add a row') : '') + (n < 16 ? H.plus('tbcadd', 'Add a column') : '') + '<p class="qe-tip">You can paste a table from Google Sheets: click the first cell and press Ctrl and V. Put the unit after the heading, like Mass (g).</p>';
  }

  function mathHtml(H, t) {
    var h = '', keys = t.calc ? Object.keys(t.calc).filter(function (k) { return /^col\d+$/i.test(k); }) : [];
    keys.sort(function (a, b) { return Number(a.slice(3)) - Number(b.slice(3)); }).forEach(function (k) {
      var c = Number(k.slice(3)), m = readMath(t.calc[k]), cols = t.cols.map(function (_, j) { return ['c' + j, name(t, j)]; }).filter(function (x) { return x[0] !== 'c' + c; });
      h += '<div class="tb-rule"><b>' + H.esc(name(t, c)) + '</b> = ';
      if (!m) h += '<span class="tb-long">' + H.esc(sayMath(t, t.calc[k])) + '</span> <button type="button" class="b sm" data-qe="tbmathnew" data-i="' + c + '">Start over</button>';
      else {
        h += sel(H, 'mop:' + c, m.op, Object.keys(OPS).map(function (o) { return [o, OPS[o][0]]; }), 'What students do') + ' ';
        m.terms.forEach(function (x, j) {
          var num = x !== '' && x.charAt(0) !== 'c';
          h += (j ? '<span class="tb-op">' + (m.op === 'avg' ? 'and' : OPS[m.op][2]) + '</span>' : '') + sel(H, 'mt:' + c + ':' + j, num ? '#' : x, [['', 'Pick a column']].concat(cols, [['#', 'A number']]), 'Part ' + (j + 1) + ' of the math') + (num ? inp(H, 'm:' + c + ':' + j, x === '0' ? '' : x, 'Number', 'num') : '') + (j > 1 ? H.x('tbtdel', c, 'Take this one out', ' data-p="' + j + '"') : '');
        });
        if (/^(add|mul|avg)$/.test(m.op) && m.terms.length < 6) h += H.plus('tbtadd', 'one more', ' data-i="' + c + '"');
      }
      h += '</div>';
    });
    if (h) h = H.sub('The math it checks', 'with each student\'s own numbers, row by row') + h;
    var C = t.calc || {}, col = [['', 'Not in the table']].concat(t.cols.map(function (_, j) { return [j, name(t, j)]; }));
    if (density(t.calc)) h += H.sub('Density check', 'blocks: volume = length × width × height, density = mass ÷ volume') + '<div class="tb-dens">' + DENS.map(function (d) { return '<label>' + d[1] + sel(H, 'dn:' + d[0], C[d[0]] == null ? '' : C[d[0]], col, d[1] + ' column') + '</label>'; }).join('') +
      '<label>One block is this wide (cm)<span class="qe-row">' + inp(H, 'e:0', C.edge ? C.edge[0] : '', 'from', 'num') + ' to ' + inp(H, 'e:1', C.edge ? C.edge[C.edge.length - 1] : '', 'to', 'num') + '</span></label></div><p class="qe-tip">With the size of one block, wrong ruler readings are caught too. Students never see these numbers.</p><button type="button" class="b sm" data-qe="tbdoff">Turn the density check off</button>';
    else h += H.plus('tbdon', 'Check density math (blocks)');
    return h;
  }
  // Key words and a hint for each label of a graph, in the order they are graded
  function labelsHtml(H, list) {
    return H.sub('Labels students type', 'any words count when a line here is empty') + list.map(function (k, j) {
      return '<div class="tb-lab"><b>' + LABS[k] + '</b><div>' + H.keys('Idea ' + (j + 1) + ' key words', '+ key word, then Enter') + inp(H, 'h:' + (j + 1), H.get('Idea ' + (j + 1) + ' hint'), 'Hint when it is wrong (optional)') + '</div></div>';
    }).join('');
  }
  function gLabels(G) { var top = (G.lines || []).some(function (L) { return L.top; }), o = ['x', 'y']; if (top) o.push('x2'); if (G.title) o.push('t'); return o; }

  function html(H, k) {
    var t = parse(H.cfg), h = '', i, n;
    if (k === 'table') {
      if (!t || !t.cols) return '';
      n = t.cols.length;
      h = mathHtml(H, t) + H.sub('Graph') + chk('graph', !t.noGraph && n > 1, 'Draw a graph from this table', n < 2);
      if (!t.noGraph && n > 1) {
        h += '<div class="tb-in">' + (n >= 4 && n % 2 === 0 ? chk('pairs', t.pairs, 'Each two columns make their own line') : '') + chk('origin', t.origin, 'Lines start at 0, 0') +
          '<p class="qe-tip">' + (t.pairs && n >= 4 ? 'In each two columns, the first goes along the bottom and the second goes up the side.' : H.esc(name(t, 0)) + ' goes along the bottom and ' + H.esc(name(t, 1)) + ' goes up the side, with one best-fit line.') + ' For other lines, add a Graph question after this one.</p></div>' + labelsHtml(H, ['t', 'x', 'y']);
      }
      return h;
    }
    if (k === 'trials') {
      if (!t || !t.lab) return '<p class="qe-tip">This table can\'t be read. <button type="button" class="b sm" data-qe="tbnew">Start a new table</button></p>';
      var L = t.lab, s = L.surfaces || [], d = L.distances || [];
      h = '<div class="tb-two"><div>' + H.sub('Surfaces', 'or anything you test') + s.map(function (x, j) { return '<div class="tb-li">' + inp(H, 's:' + j, x, 'Surface ' + (j + 1)) + (s.length > 1 ? H.x('tbsdel', j, 'Take out this surface') : '') + '</div>'; }).join('') + (s.length < 6 ? H.plus('tbsadd', 'Add a surface') : '') + '</div>' +
        '<div>' + H.sub('Distances') + d.map(function (x, j) { return '<div class="tb-li">' + inp(H, 'd:' + j, x, 'A number', 'num') + '<span>' + H.esc(L.unit || 'cm') + '</span>' + (d.length > 1 ? H.x('tbddel', j, 'Take out this distance') : '') + '</div>'; }).join('') + (d.length < 6 ? H.plus('tbdadd', 'Add a distance') : '') + '</div>' +
        '<div>' + H.sub('Tests of each') + '<div class="qe-seg">';
      for (i = 1; i <= 5; i++) h += '<button type="button" data-qe="tbtests" data-v="' + i + '" class="' + (Number(L.tests || 3) === i ? 'on' : '') + '" aria-pressed="' + (Number(L.tests || 3) === i) + '">' + i + '</button>';
      h += '</div><label class="qe-inl">Unit ' + inp(H, 'u', L.unit || 'cm', 'cm', 'num') + '</label>' + chk('ctl', L.control !== false, 'A control test, taken away from every average') + (L.control !== false ? inp(H, 'k', L.control == null ? 'Ramp only (control)' : L.control, 'Name of the control') : '') + '</div></div>';
      h += '<p class="qe-tip">Students get a stopwatch. The averages and the graph fill in by themselves, with a line for each surface.</p>' + chk('graph', !t.noGraph, 'Draw a graph from this table');
      return h + (t.noGraph ? '' : labelsHtml(H, ['t', 'x', 'y']));
    }
    if (!t || !t.graph) return '<p class="qe-tip">This graph can\'t be read. <button type="button" class="b sm" data-qe="tbnew">Start a new graph</button></p>';
    var G = t.graph, src = H.others();
    if (!src.length) h += '<p class="qe-tip bad">A graph draws numbers from an earlier question. Put this one after a data table (or a question with number boxes).</p>';
    h += H.sub('Lines', 'where the points come from');
    (G.lines || []).forEach(function (Ln, j) {
      var from = src.filter(function (x) { return x.id === String(Ln.from) || String(x.nth) === String(Ln.from); })[0], cols = from && from.shape.cols;
      h += '<div class="tb-line"><div class="qe-row"><b>' + (j + 1) + '</b>' + sel(H, 'lf:' + j, from ? from.id : '', [['', 'Pick a question']].concat(src.map(function (x) { return [x.id, x.num + '. ' + x.q]; })), 'Question for line ' + (j + 1)) + inp(H, 'ln:' + j, Ln.name, 'Name of this line') +
        '<span class="tb-cols">' + COLORS.map(function (c) { var on = (Ln.color || '') === c[0]; return '<button type="button" data-qe="tbcolor" data-i="' + j + '" data-v="' + c[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" title="' + c[1] + '" aria-label="' + c[1] + '"' + (c[0] ? ' style="background:' + c[0] + '"' : '') + '>' + (c[0] ? '' : 'A') + '</button>'; }).join('') + '</span>' + ((G.lines || []).length > 1 ? H.x('tbldel', j, 'Take out this line') : '') + '</div>';
      if (from) {
        if (cols) h += '<div class="qe-row"><label>Up the side ' + sel(H, 'ly:' + j, Ln.x ? 'x' : Ln.col, (Ln.col < 0 ? [[-1, 'Pick a column']] : []).concat(cols.map(function (x, c) { return [c, noUnit(x) || 'Column ' + (c + 1)]; }), Ln.x ? [['x', 'Every box, in order']] : []), 'Column up the side') + '</label>' + (Ln.x ? '' : '<label>' + (Ln.top ? 'Along the top ' : 'Along the bottom ') + sel(H, 'lx:' + j, Ln.xcol, (Ln.xcol < 0 ? [[-1, 'Pick a column']] : []).concat(cols.map(function (x, c) { return [c, noUnit(x) || 'Column ' + (c + 1)]; })), 'Column along the bottom') + '</label>') + '</div>';
        if (!cols || Ln.x) { n = Math.min(40, cols ? boxes(from.shape.rows) : from.shape.n); h += '<div class="qe-row"><span>' + (Ln.top ? 'Along the top' : 'Along the bottom') + ', for each box:</span>'; for (i = 0; i < n; i++) h += '<label class="tb-x">' + (i + 1) + inp(H, 'lv:' + j + ':' + i, (Ln.x || [])[i], 'Number for box ' + (i + 1), 'num') + '</label>'; h += '</div>'; }
      }
      if ((G.lines || []).length > 1) h += chk('lt:' + j, Ln.top, 'Its numbers go along the top (a second scale)');
      h += '</div>';
    });
    if ((G.lines || []).length < 4) h += H.plus('tbladd', 'Add a line');
    h += H.sub('Graph') + '<div class="tb-in">' + chk('gorigin', G.origin !== false, 'Lines start at 0, 0') + (G.labels === false ? '' : chk('gtitle', G.title, 'Students give it a title')) + chk('glook', G.labels === false, 'Students only look at it (no labels, no points)') + '</div>';
    return h + (G.labels === false ? '' : labelsHtml(H, gLabels(G)));
  }

  /* ---------------- changing it ---------------- */
  function save(H, t) { H.put(COL, JSON.stringify(t)); }
  function given(v) { v = String(v).trim(); return v === '' ? ' ' : isNum(v) && String(Number(v)) === v ? Number(v) : v; }
  function write(H, f, v) {
    var p = f.split(':'), t = parse(H.cfg), i = Number(p[2]), j = Number(p[3]), one = v.replace(/\s*\n\s*/g, ' ');
    if (p[1] === 'h') { H.put('Idea ' + i + ' hint', one); return; }
    if (!t) return;
    var G = t.graph, L = t.lab, m;
    if (p[1] === 'c') t.cols[i] = one;
    else if (p[1] === 'v') t.rows[i][j] = given(one);
    else if (p[1] === 'm') { m = readMath(t.calc && t.calc['col' + i]); if (!m) return; m.terms[j] = /^(\d+\.?\d*|\.\d+)$/.test(one.trim()) ? one.trim() : '0'; t.calc['col' + i] = writeMath(m); }
    else if (p[1] === 'e') { var e = t.calc.edge ? [t.calc.edge[0], t.calc.edge[t.calc.edge.length - 1]] : ['', '']; e[i] = isNum(one) ? Number(one) : ''; e = e.filter(function (x) { return x !== ''; }); if (e.length) t.calc.edge = e; else delete t.calc.edge; }
    else if (p[1] === 's') L.surfaces[i] = one;
    else if (p[1] === 'd') L.distances[i] = isNum(one) ? Number(one) : one.trim();
    else if (p[1] === 'u') L.unit = one.trim();
    else if (p[1] === 'k') L.control = one;
    else if (p[1] === 'ln') G.lines[i].name = one;
    else if (p[1] === 'lv') { var x = G.lines[i].x = G.lines[i].x || []; while (x.length <= j) x.push(''); x[j] = isNum(one) ? Number(one) : ''; }
    save(H, t);
  }
  // Graphs of other questions that draw this table's columns follow a column that moved. A column taken out is -1: the graph asks for another one.
  function followed(H, map) {
    H.graphs().forEach(function (g) {
      var t = parse(g.cfg), hit = false;
      (t.graph.lines || []).forEach(function (L) { if ((String(L.from) === H.id || String(L.from) === String(H.nth)) && L.col != null) { [['col', 1], ['xcol', 0]].forEach(function (k) { var to = map[Number(L[k[0]])]; if (to !== Number(L[k[0]])) { L[k[0]] = to >= 0 ? to : -1; hit = true; } }); } });
      if (hit) g.put(JSON.stringify(t));
    });
  }
  function moveCol(H, from, to) {
    var t = parse(H.cfg), map = t.cols.map(function (_, c) { return c; }), order = map.slice();
    order.splice(from, 1); if (to >= 0) order.splice(to, 0, from);
    map = map.map(function (c) { return order.indexOf(c); });
    t.cols = order.map(function (c) { return t.cols[c]; }); t.rows = t.rows.map(function (r) { return order.map(function (c) { return r[c] === undefined ? null : r[c]; }); });
    moveCalc(t, map); save(H, t); followed(H, map);
  }
  var DROP = 'Students\' numbers are kept by place, box 1, box 2 and so on, so numbers already typed can land in another box after this. Scores can go up or down.';
  function run(H, act, d) {
    var t = parse(H.cfg), i = Number(d.i), j = Number(d.p), c = Number(d.c), G = t && t.graph, L = t && t.lab, m;
    var ch = function (fn) { H.change(fn); }, ask = function (title, fn, f) { H.sure(title, DROP, 'Change it', function () { H.change(fn); if (f) H.focus(f); }); }, col = 'col' + i;
    var fresh = function () { return parse(H.now()); };   // the answer can come after a wait
    switch (act) {
      case 'tbnew': ch(function () { H.put(COL, blank(H.kind)); }); return;
      case 'tbcell': ask(box(t.rows[i][c]) ? 'Type your own number here?' : 'Make this a student box?', function () { t = fresh(); t.rows[i][c] = box(t.rows[i][c]) ? ' ' : null; save(H, t); }, box(t.rows[i][c]) ? 'tb:v:' + i + ':' + c : ''); return;
      case 'tbcall': ask('Make this whole column student boxes?', function () { t = fresh(); t.rows.forEach(function (r) { r[i] = null; }); save(H, t); }); return;
      case 'tbradd': ch(function () { t.rows.push(t.cols.map(function (_, k) { return t.rows.length && !box(t.rows[t.rows.length - 1][k]) ? ' ' : null; })); save(H, t); }); H.focus('tb:v:' + (t.rows.length - 1) + ':0'); return;
      case 'tbrdel': ask('Take out this row?', function () { t = fresh(); t.rows.splice(i, 1); save(H, t); }); return;
      case 'tbrup': ask('Move this row?', function () { t = fresh(); t.rows.splice(i - 1, 0, t.rows.splice(i, 1)[0]); save(H, t); }); return;
      case 'tbcadd': ask('Add a column of student boxes?', function () { t = fresh(); t.cols.push(''); t.rows.forEach(function (r) { r.push(null); }); save(H, t); }, 'tb:c:' + t.cols.length); return;
      case 'tbcdel': ask('Take out this column?', function () { moveCol(H.again(), i, -1); }); return;
      case 'tbcl': ask('Move this column?', function () { moveCol(H.again(), i, i - 1); }); return;
      case 'tbcr': ask('Move this column?', function () { moveCol(H.again(), i, i + 1); }); return;
      case 'tbmath':
        if (t.calc && t.calc[col]) { ch(function () { delete t.calc[col]; if (!Object.keys(t.calc).length) delete t.calc; save(H, t); }); return; }
        m = [i - 2, i - 1].filter(function (x) { return x >= 0; });
        var go = function () { t = fresh(); t.rows.forEach(function (r) { r[i] = null; }); t.calc = t.calc || {}; t.calc[col] = writeMath({ op: 'sub', terms: m.length === 2 ? ['c' + m[0], 'c' + m[1]] : [m.length ? 'c' + m[0] : '', ''] }); save(H, t); };
        if (t.rows.every(function (r) { return box(r[i]); })) ch(go); else ask('Make this whole column student boxes?', go);
        return;
      case 'tbmathnew': ch(function () { t.calc[col] = '? - ?'; save(H, t); }); return;
      case 'tbtadd': ch(function () { m = readMath(t.calc[col]); m.terms.push(''); t.calc[col] = writeMath(m); save(H, t); }); return;
      case 'tbtdel': ch(function () { m = readMath(t.calc[col]); m.terms.splice(j, 1); t.calc[col] = writeMath(m); save(H, t); }); return;
      case 'tbdon': ch(function () {   // the columns whose headings say it
        var D = {}; t.calc = t.calc || {};
        DENS.forEach(function (x) { t.cols.forEach(function (h, k) { if (D[x[0]] == null && new RegExp('^\\s*' + (x[0] === 'blocks' ? '(number of |how many )?(blocks|cubes)' : x[0]), 'i').test(h)) D[x[0]] = k; }); });
        if (!Object.keys(D).length) D.density = t.cols.length - 1;
        Object.keys(D).forEach(function (k) { t.calc[k] = D[k]; }); save(H, t);
      }); return;
      case 'tbdoff': ch(function () { DENS.forEach(function (x) { delete t.calc[x[0]]; }); delete t.calc.edge; if (!Object.keys(t.calc).length) delete t.calc; save(H, t); }); return;
      case 'tbsadd': ask('Add a surface?', function () { t = fresh(); t.lab.surfaces.push('Surface ' + (t.lab.surfaces.length + 1)); save(H, t); }); return;
      case 'tbsdel': ask('Take out this surface?', function () { t = fresh(); t.lab.surfaces.splice(i, 1); save(H, t); }); return;
      case 'tbdadd': ask('Add a distance?', function () { t = fresh(); var a = t.lab.distances, n = a.length, step = n > 1 ? a[n - 1] - a[n - 2] : a[0]; a.push(isFinite(step) && step > 0 ? a[n - 1] + step : 10 * (n + 1)); save(H, t); }); return;
      case 'tbddel': ask('Take out this distance?', function () { t = fresh(); t.lab.distances.splice(i, 1); save(H, t); }); return;
      case 'tbtests': ask('Change how many tests?', function () { t = fresh(); t.lab.tests = Number(d.v); save(H, t); }); return;
      case 'tbladd': ch(function () { var last = G.lines[G.lines.length - 1] || {}; G.lines.push(last.x ? { name: '', from: '', x: [] } : { name: '', from: last.from || '', col: last.col == null ? 1 : last.col, xcol: last.xcol || 0 }); save(H, t); }); return;
      case 'tbldel': ch(function () { labelMove(H, G, function () { G.lines.splice(i, 1); }); save(H, t); }); return;
      case 'tbcolor': ch(function () { if (d.v) G.lines[i].color = d.v; else delete G.lines[i].color; save(H, t); }); return;
    }
  }
  // The key words belong to a label, not to a place: they move when a label comes or goes
  function labelMove(H, G, fn) {
    var was = {}, old = gLabels(G), now;
    old.forEach(function (k, j) { was[k] = [H.get('Idea ' + (j + 1) + ' key words'), H.get('Idea ' + (j + 1) + ' hint')]; });
    fn(); now = gLabels(G);
    for (var j = 0; j < Math.max(old.length, now.length); j++) { var v = was[now[j]] || ['', '']; H.put('Idea ' + (j + 1) + ' key words', v[0]); H.put('Idea ' + (j + 1) + ' hint', v[1]); }
  }
  // A menu or a check box (data-tb)
  function pick(H, what, x) {
    var p = what.split(':'), t = parse(H.cfg), i = Number(p[1]), j = Number(p[2]), v = x.value, on = x.checked, G = t && t.graph, m;
    if (p[0] === 'show') { H.change(function () { H.put(SHOW, v); }); return; }
    if (!t) return;
    if (p[0] === 'ctl') { x.checked = !on; H.sure(on ? 'Add a control test?' : 'Take out the control test?', DROP, 'Change it', function () { H.change(function () { t = parse(H.now()); t.lab.control = on ? 'Ramp only (control)' : false; save(H, t); }); }); return; }
    H.change(function () {
      if (p[0] === 'graph') { if (on) delete t.noGraph; else t.noGraph = true; }
      else if (p[0] === 'pairs') { if (on) { t.pairs = true; t.origin = true; } else delete t.pairs; }
      else if (p[0] === 'origin') { if (on) t.origin = true; else delete t.origin; }
      else if (p[0] === 'mop') { m = readMath(t.calc['col' + i]); m.op = v; if (/sub|div/.test(v)) m.terms = m.terms.slice(0, 2); t.calc['col' + i] = writeMath(m); }
      else if (p[0] === 'mt') { m = readMath(t.calc['col' + i]); m.terms[j] = v === '#' ? '0' : v; t.calc['col' + i] = writeMath(m); }
      else if (p[0] === 'dn') { if (v === '') delete t.calc[p[1]]; else t.calc[p[1]] = Number(v); if (!density(t.calc)) t.calc.density = t.cols.length - 1; }
      else if (p[0] === 'lf') {
        var L = G.lines[i], s = H.others().filter(function (o) { return o.id === v; })[0]; L.from = v;
        if (s && s.shape.cols) { delete L.x; if (!(L.col >= 0 && L.col < s.shape.cols.length)) L.col = Math.min(s.shape.cols.length - 1, s.shape.lab ? 2 : 1); if (!(L.xcol >= 0 && L.xcol < s.shape.cols.length)) L.xcol = s.shape.lab ? 1 : 0; }
        else if (s) { delete L.col; delete L.xcol; L.x = (L.x || []).slice(0, s.shape.n); while (L.x.length < s.shape.n) L.x.push(''); }
      }
      else if (p[0] === 'ly') { if (v !== 'x') { delete G.lines[i].x; G.lines[i].col = Number(v); if (G.lines[i].xcol == null) G.lines[i].xcol = 0; } }
      else if (p[0] === 'lx') G.lines[i].xcol = Number(v);
      else if (p[0] === 'lt') labelMove(H, G, function () { if (on) G.lines[i].top = true; else delete G.lines[i].top; });
      else if (p[0] === 'gorigin') { if (on) delete G.origin; else G.origin = false; }
      else if (p[0] === 'gtitle') labelMove(H, G, function () { if (on) G.title = true; else delete G.title; });
      else if (p[0] === 'glook') { if (on) G.labels = false; else delete G.labels; H.put('Points', on ? '0' : '3'); }
      save(H, t);
    });
  }
  // Enter goes to the box under it
  function next(f) { var p = f.split(':'); return p[1] === 'c' ? ['tb:v:0:' + p[2]] : p[1] === 'v' ? ['tb:v:' + (Number(p[2]) + 1) + ':' + p[3], 'tb:v:0:' + (Number(p[3]) + 1)] : /^[sd]$/.test(p[1]) ? ['tb:' + p[1] + ':' + (Number(p[2]) + 1)] : []; }
  // A table copied from a sheet: fills from this cell on, and makes rows and columns when there are too few. An empty cell is a student box.
  function paste(H, f, text) {
    var p = f.split(':'), t = parse(H.cfg), rows = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(function (l) { return l.split('\t'); });
    if (!t || !t.cols || !/^[cv]$/.test(p[1]) || (rows.length < 2 && rows[0].length < 2)) return false;
    H.sure('Paste this table here?', DROP, 'Paste it', function () {
      H.change(function () {
        t = parse(H.now());
        var c0 = Number(p[1] === 'c' ? p[2] : p[3]), r0 = Number(p[2]);
        if (p[1] === 'c') { rows[0].forEach(function (x, k) { if (c0 + k < 16) t.cols[c0 + k] = x.trim(); }); rows = rows.slice(1); r0 = 0; }
        rows.forEach(function (l, i) { if (r0 + i >= 60) return; var r = t.rows[r0 + i] = t.rows[r0 + i] || []; l.forEach(function (x, k) { if (c0 + k < 16) r[c0 + k] = x.trim() === '' ? null : given(x); }); });
        var n = Math.min(16, Math.max(t.cols.length, Math.max.apply(null, t.rows.map(function (r) { return r.length; }))));
        while (t.cols.length < n) t.cols.push('');
        t.rows.forEach(function (r) { for (var k = 0; k < n; k++) if (r[k] === undefined) r[k] = null; });
        save(H, t);
      });
    });
    return true;
  }

  function problems(type, config, others) {
    var t = parse(config), k = typeOf(type), out = [], i;
    if (!t) return [k === 'graph' ? 'The graph isn\'t set up yet' : 'The table isn\'t set up yet'];
    if (t.graph) {
      (t.graph.lines || []).forEach(function (L, j) {
        if (!String(L.from || '')) out.push('Line ' + (j + 1) + ' of the graph has no question picked yet');
        else if (L.x && (!L.x.length || L.x.some(function (v) { return v === '' || v === null || !isFinite(Number(v)); }))) out.push('Line ' + (j + 1) + ' of the graph needs a number along the bottom for each box');
        else if (!L.x && !(L.col >= 0 && L.xcol >= 0)) out.push('Line ' + (j + 1) + ' of the graph needs a column picked');
      });
      if (!(t.graph.lines || []).length) out.push('The graph has no lines yet');
    } else if (t.lab) {
      if (!(t.lab.surfaces || []).some(function (x) { return String(x).trim(); })) out.push('The table needs at least one surface');
      if (!(t.lab.distances || []).some(function (x) { return Number(x) > 0; })) out.push('The table needs at least one distance (a number)');
      else (t.lab.distances || []).forEach(function (x, j) { if (!(Number(x) > 0)) out.push('Distance ' + (j + 1) + ' must be a number above 0, so its boxes are left out'); });
    } else if (t.cols) {
      if (!(t.rows || []).some(function (r) { return t.cols.some(function (_, c) { return box(r[c]); }); })) out.push('The table has no student boxes yet. Click the corner of a cell to make it one');
      i = t.cols.filter(function (x) { return !String(x).trim(); }).length;
      if (i) out.push(i === 1 ? 'A column has no heading' : i + ' columns have no heading');
      Object.keys(t.calc || {}).forEach(function (c) { if (/^col\d+$/.test(c)) { if (String(t.calc[c]).indexOf('?') !== -1) out.push('The math for ' + name(t, Number(c.slice(3))) + ' isn\'t finished'); else if (String(t.calc[c]).indexOf('col') === -1) out.push('The math for ' + name(t, Number(c.slice(3))) + ' needs at least one column'); else if ((readMath(t.calc[c]) || { terms: [] }).terms.indexOf('0') !== -1) out.push('The math for ' + name(t, Number(c.slice(3))) + ' needs its number typed'); } });
    } else out.push('The table isn\'t set up yet');
    return out;
  }
  function lay(H) {
    var list = H.others().filter(function (x) { return x.shape.rows; }), now = H.get(SHOW).trim(), hit = list.filter(function (x) { return x.id === now || String(x.nth) === now; })[0];
    if (!list.length && !now) return '';
    return '<div><b>Show their table from</b>' + sel(H, 'show', hit ? hit.id : now, [['', 'No table']].concat(now && !hit ? [[now, 'A question that isn\'t here']] : [], list.map(function (x) { return [x.id, x.num + '. ' + x.q]; })), 'Show their table from') + '</div>';
  }

  window.QE_TABLE = {
    KINDS: [['table', 'Data table', 'data table'], ['trials', 'Timed trials table', 'trials table'], ['graph', 'Graph', 'graph']],
    CFG: COL, SHOW: SHOW, kind: kind, only: only, blank: blank, item: item, boxes: boxes, grid: grid, html: html, write: write, run: run, pick: pick, next: next, paste: paste, problems: problems, lay: lay
  };
})();

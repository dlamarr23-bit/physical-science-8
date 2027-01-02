// MADE BY class-tools scripts/test-fast.js (npm run build there) from the assignments program's own grading code. Never edit this file.
// It grades one pressed "Check answer" for checkroom.js. There is no answer key in it: the questions are only in the room.
export const GRADER = 'f487284641d1';
// The MD5 the program uses to keep a long answer short (scHash). The letters outside plain English are handled as Google does it: UTF-8.
function scHash(s) {
  const b = new TextEncoder().encode(String(s)), n = ((b.length + 8) >> 6) + 1, w = new Int32Array(n * 16), K = scHash.K || (scHash.K = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0));
  const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  for (let i = 0; i < b.length; i++) w[i >> 2] |= b[i] << (i % 4 * 8);
  w[b.length >> 2] |= 0x80 << (b.length % 4 * 8); w[n * 16 - 2] = b.length * 8;
  let h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
  for (let o = 0; o < w.length; o += 16) {
    let [a, c, d, e] = h;
    for (let i = 0; i < 64; i++) {
      const q = i >> 4, f = q === 0 ? c & d | ~c & e : q === 1 ? e & c | ~e & d : q === 2 ? c ^ d ^ e : d ^ (c | ~e), g = [i, 5 * i + 1, 3 * i + 5, 7 * i][q] % 16, r = R[q * 4 + i % 4], t = a + f + K[i] + w[o + g] | 0;
      a = e; e = d; d = c; c = c + (t << r | t >>> 32 - r) | 0;
    }
    h = [h[0] + a | 0, h[1] + c | 0, h[2] + d | 0, h[3] + e | 0];
  }
  return h.map((x) => [0, 8, 16, 24].map((k) => (x >>> k & 255).toString(16).padStart(2, '0')).join('')).join('').slice(0, 12);
}

var scGrading = (function () {
var SC_FS_V = '';
var SC_WORDS = { correct: 'Got it', partial: 'Almost', incorrect: 'Not yet', blank: '' };
var SC_MAX_ANSWER = 5000;
var SC_SETTINGS = SC_SETTINGS || [];
var SC_HOOKS = SC_HOOKS || {};
var SC_READERS = SC_READERS || [];
var SC_HS_TYPES = /^(click the picture|click on the picture|click on a picture|hot ?spots?)$/;
var SC_HS_MAX = 12, SC_HS_CORNERS = 60;
function scHsIs(row) { return SC_HS_TYPES.test(String(row.cell(/^answer type/) || '').trim().toLowerCase()); }
function scHsRead(text) {
  return String(text == null ? '' : text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(String).slice(0, SC_HS_MAX).map(function (l) {
    var pts = l.split(/\s+/).map(function (p) {
      var m = /^(\d{1,3}(?:\.\d+)?),(\d{1,3}(?:\.\d+)?)$/.exec(p);
      return m && +m[1] <= 100 && +m[2] <= 100 ? [Math.round(m[1] * 100) / 100, Math.round(m[2] * 100) / 100] : null;
    });
    return pts.length >= 3 && pts.length <= SC_HS_CORNERS && pts.indexOf(null) === -1 ? pts : null;
  });
}
var SC_DP_FULL = 'Your teacher gave this answer full credit.';
function scDpHas(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function scDpOf(rec, id, key) { var d = rec && rec.teach && rec.teach.d && rec.teach.d[id]; return scDpHas(d, key) ? d[key] : null; }
function scDpFull(it, rec, st, answer) {
  if (!answer || !rec || !rec.teach || !rec.teach.d) return false;
  var key = scTsTeachKey(st, answer), d = scDpOf(rec, it.id, key), p = scTsGivenFor(rec, it.id, key);
  return !!d && d.st === 'full' && p != null && p >= scTsOf(it);
}
function scEsOrder(a, q, who) {
  var list = q.items.map(function (it) { return { id: it.id, section: it.section, kind: it.kind, srcs: it.srcs }; });
  if (q.settings.shuffleQuestions && typeof scRlShuffle === 'function') list = scRlShuffle(list, who.code + '|' + a.id);
  return list.map(function (x) { return x.id; });
}
function scEsPassed(it, rec, st, rules, answer) {
  if (it.kind === 'note') return true;
  answer = String(answer || '').trim();
  if (!scTsCanCheck(it)) return !!answer;
  var ck = st.ck && st.ck[it.id];
  if (ck && ck.n && (ck.s === 'correct' || rules.checks && ck.n >= rules.checks)) return true;
  if (scDpFull(it, rec, st, answer)) return true;
  return !!(ck && ck.n && answer && ck.a === scTsCkKey(answer) && scGrade(it, answer, scTsBare(rec, it.id)).status === 'correct');
}
function scEsLocked(a, who, q, rec, st, rules, it) {
  if (!q.escape) return '';
  if (st.ck && st.ck[it.id] && st.ck[it.id].n) return '';
  var by = {}, n = 0, answers = st.fix ? scTsFixAnswers(rec, st) : rec.answers || {}, ids = scEsOrder(a, q, who), stop = '';
  q.items.forEach(function (x) { by[x.id] = x; });
  for (var i = 0; i < ids.length && ids[i] !== it.id; i++) {
    var x = by[ids[i]];
    if (x.kind !== 'note') n++;
    if (st.fix && (st.fix.ids || []).indexOf(x.id) === -1) continue;
    if (!scEsPassed(x, rec, st, rules, answers[x.id])) { stop = 'This question is locked. ' + (scTsCanCheck(x) ? 'Get question ' + n + ' right' : 'Answer question ' + n) + ' to open it.'; break; }
  }
  return stop;
}
var SC_EX_FB = /^(exact|elements|elementword|stars|upload)$/;
function scExLines(text) { return String(text == null ? '' : text).split(/\r?\n/).map(function (x) { x = x.trim(); return x === '-' || x === '(none)' ? '' : x; }); }
function scExNames(item) { return scOnce((item.rubric || []).map(function (x) { return x.t; })); }
function scExRows(item, answer) {
  var raw = String(answer == null ? '' : answer).trim();
  if (!item.rubric || !raw || item.byHand || !item.ideas.length) return null;
  var toks = scTokens(raw), by = {};
  item.rubric.forEach(function (x) {
    var idea = item.ideas.filter(function (i) { return i.n === x.n; })[0], r = by['r' + x.t] = by['r' + x.t] || { t: x.t, got: 0, of: 0 };
    if (!idea) return;
    r.of++;
    if (scGroupsMet(idea.groups, toks, raw, null)) r.got++;
  });
  return scExNames(item).map(function (t) { return by['r' + t]; });
}
function scExBoxes(item, marks) {
  if (!item.boxHints || !marks) return null;
  var out = [];
  marks.forEach(function (m, k) { if (m !== true && item.boxHints[k]) out.push({ n: k + 1, t: item.boxHints[k] }); });
  return out.length ? out : null;
}
function scExTell(item, answer, g, o, fb) {
  if (g.byTeacher || g.full || g.unscored || g.byHand || g.status === 'blank') return o;
  var rows = fb ? scExRows(item, answer) : null, tips = fb && g.status !== 'correct' ? scExBoxes(item, g.marks) : null;
  if (rows) o.rubric = rows;
  if (tips) o.tips = tips;
  return o;
}
function scExShort(item, res, c, part, out) {
  if (!/^(exact|elements|elementword)$/.test(item.kind)) return c;
  if (res.parts) out.marks = res.parts.map(function (p) { return p === 'correct'; });
  if (c < 1 && (item.kind === 'elementword' || /So close!|Write the names|Check the spelling|You named/.test(res.message || ''))) out.said = true;
  return c >= 1 || part ? c : 0;
}
function scFsCheck(p, t, st, req) {
  var q = p.q, it = q.items.filter(function (x) { return x.id === String(req.q || ''); })[0];
  if (q.watch) return scFsWatch(it, req, st);
  if (!scTsCanCheck(it)) return { error: 'nocheck', message: SC_TS_NOTES.noCheck };
  var answers = scTsAnswers(q, req.answers), rules = scTsRules(q.settings);
  if (t.pv) return scTsCheckPreview(null, req, q, answers, it);
  q.items.forEach(function (x) { if ((x.kind === 'draw' || x.kind === 'upload') && req.answers && req.answers[x.id]) answers[x.id] = '1'; });
  if (st.fix && st.fix.ids.indexOf(it.id) === -1) return { error: 'nocheck', message: SC_TS_NOTES.noCheck, left: 0 };
  var rec = { code: t.c, answers: answers, extra: { ts: st }, checks: 0 };
  if (st.fix) st.fix.a = {};
  if (q.escape) rules.shut = function (x) { return scEsLocked({ id: p.id }, { code: t.c }, q, rec, st, rules, x); };
  return scTsCheckNow(q, rec, st, rules, it, answers[it.id]);
}
function scFsWatch(it, req, st) {
  if (!it || it.kind === 'note') return { error: 'nocheck', message: SC_TS_NOTES.noCheck };
  var seen = st.vn = st.vn || {}, had = seen[it.id] || { n: 0, a: '' }, text = scVdText1(it, req.a), n = Math.max(had.n, Math.min(40, Math.floor(Number(req.n)) || 0)), tries = {};
  if (scVdWrong(it, text)) seen[it.id] = { n: had.a === String(text).slice(0, 90) ? had.n : Math.min(40, n + 1), a: String(text).slice(0, 90) };
  tries[it.id] = []; while (tries[it.id].length < n) tries[it.id].push(tries[it.id].length + 1);
  return { result: scVdRes(scGrade(it, text, { code: '', answers: {}, extra: { vd: { n: tries } } })) };
}
function scFsKeep(st) {
  var ck = {}, out = { ck: ck };
  Object.keys(st.ck || {}).forEach(function (id) { var c = st.ck[id]; if (c && c.n) ck[id] = { n: c.n, a: c.a, s: c.s }; });
  if (st.wn) out.wn = st.wn;
  if (st.fix) out.fix = { n: st.fix.n, ids: st.fix.ids };
  if (st.vn) out.vn = st.vn;
  return out;
}
function scFsJoin(room, ticket) {
  var out = { ck: {}, wn: ticket.wn || {} }, more = false;
  [ticket.ck, room && room.ck].forEach(function (from, k) {
    Object.keys(from || {}).forEach(function (id) { var had = out.ck[id]; if (!had || from[id].n >= had.n) { if (k && (!had || from[id].n > had.n)) more = true; out.ck[id] = from[id]; } });
  });
  if (room && room.wn && (more || !ticket.wn)) out.wn = room.wn;
  if (ticket.fix) out.fix = ticket.fix;
  if (room && room.vn) out.vn = room.vn;
  return out;
}
var SC_MIN_LENGTH = 25;
var SC_HELD_CREDIT = 0.6;
var SC_IDEAS = 60;
var SC_NEGATORS = { not: 1, no: 1, never: 1, without: 1, nothing: 1, none: 1, neither: 1, nor: 1, cannot: 1,
  dont: 1, doesnt: 1, isnt: 1, arent: 1, wasnt: 1, werent: 1, wont: 1, cant: 1, didnt: 1, hasnt: 1, havent: 1,
  hadnt: 1, shouldnt: 1, couldnt: 1, wouldnt: 1, aint: 1 };
var SC_CLAUSE = { but: 1, and: 1, so: 1, because: 1, although: 1, while: 1, however: 1, then: 1, since: 1, which: 1, that: 1 };
var SC_SMALL_WORDS = { the: 1, a: 1, an: 1, is: 1, are: 1, was: 1, were: 1, be: 1, been: 1, being: 1, it: 1, its: 1,
  they: 1, them: 1, their: 1, there: 1, this: 1, that: 1, these: 1, those: 1, because: 1, so: 1, when: 1, if: 1,
  then: 1, than: 1, of: 1, to: 1, in: 1, on: 1, at: 1, by: 1, for: 1, from: 1, with: 1, as: 1, and: 1, or: 1, but: 1,
  not: 1, no: 1, will: 1, would: 1, can: 1, could: 1, should: 1, has: 1, have: 1, had: 1, do: 1, does: 1, did: 1,
  into: 1, onto: 1, out: 1, up: 1, down: 1, which: 1, who: 1, what: 1, how: 1, why: 1, while: 1, after: 1,
  before: 1, since: 1, until: 1, also: 1, very: 1, too: 1, i: 1, we: 1, you: 1, he: 1, she: 1, his: 1, her: 1,
  our: 1, your: 1, my: 1, me: 1, us: 1, more: 1, less: 1, same: 1, each: 1, other: 1, makes: 1, make: 1, causes: 1, cause: 1 };
function scTokens(text) {
  var s = String(text == null ? '' : text).toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[₀-₉]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); })
    .replace(/[²³]/g, function (c) { return c === '²' ? '2' : '3'; })
    .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bshan't\b/g, 'shall not')
    .replace(/([a-z])n't\b/g, '$1 not')
    .replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1');
  var out = [], re = /-?\d+(?:\.\d+)?|[a-z]+|%|[.!?;:,]/g, m;
  while ((m = re.exec(s))) {
    var t = m[0];
    if (/^[.!?;:,]$/.test(t)) { if (out.length && out[out.length - 1] !== '|') out.push('|'); continue; }
    if (t.charAt(0) === '-' && m.index > 0 && !/[\s(\[]/.test(s.charAt(m.index - 1))) t = t.slice(1);
    out.push(t);
  }
  return out;
}
function scIsNumber(t) { return /^-?\d+(?:\.\d+)?$/.test(t); }
function scWords(toks) { return toks.filter(function (t) { return t !== '|'; }); }
function scSentences(raw) {
  return String(raw == null ? '' : raw).split(/[.!?]+(?:\s+|$)/).filter(function (p) {
    return p.split(/\s+/).filter(function (w) { return /[a-z0-9]/i.test(w); }).length >= 3;
  }).length;
}
function scClearlyWritten(raw) {
  var text = String(raw == null ? '' : raw).trim();
  if (!/[.!?]["')\]]*$/.test(text)) return false;
  var pieces = text.split(/[.!?]+["')\]]*(?:\s+|$)/).map(function (p) { return p.trim(); }).filter(String);
  if (pieces.length < 3) return false;
  return pieces.every(function (p) {
    var first = /[A-Za-z0-9]/.exec(p), n = p.split(/\s+/).filter(function (w) { return /[a-z0-9]/i.test(w); }).length;
    return n >= 4 && first && !/[a-z]/.test(first[0]);
  });
}
function scParseKeys(text) {
  return String(text == null ? '' : text).split('+').map(function (g) {
    var m, neg = /^\s*NOT\s+/.test(g);
    if (neg) { g = g.replace(/^\s*NOT\s+/, ''); if (/^\s*@/.test(g)) return null; }
    if ((m = /^\s*@(\d{1,2})\s*sentences?\s*$/i.exec(g))) return { sentences: +m[1] };
    if (/^\s*@clear\s*$/i.test(g)) return { clear: true };
    var atLeast = 0;
    if ((m = /^\s*@(\d{1,2})\s*of\s+/i.exec(g))) { atLeast = +m[1]; g = g.slice(m[0].length); }
    var terms = g.split(/[,;\n]/).map(function (t) {
      t = t.trim();
      if (/^#\s*num$/i.test(t)) return { num: true };
      var start = /^\^\s*[a-z0-9]/i.test(t);
      var toks = scWords(scTokens(start ? t.replace(/^\^\s*/, '') : t));
      return toks.length ? { toks: toks, start: start } : null;
    }).filter(Boolean);
    if (!terms.length) return null;
    if (neg) return { none: terms };
    if (atLeast) return { atLeast: atLeast, any: terms };
    return { any: terms };
  }).filter(Boolean);
}
function scWordMatch(word, key, last) {
  if (scIsNumber(key)) return scIsNumber(word) && Number(word) === Number(key);
  if (word === key) return true;
  if (!last) return false;
  if (key.length >= 4) {
    if (word.indexOf(key) === 0) return true;
    return key.charAt(key.length - 1) === 'e' && key.length >= 5 && word.indexOf(key.slice(0, -1)) === 0;
  }
  return ['s', 'es', 'ed', 'ing', 'd', 'r', 'er'].some(function (end) { return word === key + end; });
}
function scNegated(toks, i) {
  for (var k = i - 1; k >= 0 && k >= i - 3; k--) {
    if (SC_NEGATORS[toks[k]]) return true;
    if (SC_CLAUSE[toks[k]] || toks[k] === '|') return false;
  }
  return false;
}
function scFind(toks, term) {
  if (term.num) {
    var at = [];
    toks.forEach(function (t, i) { if (scIsNumber(t) && !scNegated(toks, i)) at.push([i, 1]); });
    return at;
  }
  var k = term.toks, n = k.length, out = [];
  var ownNot = !!SC_NEGATORS[k[0]];
  for (var i = 0; i + n <= toks.length; i++) {
    if (term.start && i > 0) break;
    var ok = true;
    for (var j = 0; j < n && ok; j++) ok = scWordMatch(toks[i + j], k[j], j === n - 1);
    if (ok && (ownNot || !scNegated(toks, i))) out.push([i, n]);
  }
  return out;
}
function scGroupsMet(groups, toks, raw, used) {
  for (var g = 0; g < groups.length; g++) {
    var grp = groups[g];
    if (grp.sentences) { if (scSentences(raw) < grp.sentences) return false; continue; }
    if (grp.clear) { if (!scClearlyWritten(raw)) return false; continue; }
    if (grp.none) {
      for (var a = 0; a < grp.none.length; a++) if (scFind(toks, grp.none[a]).length) return false;
      continue;
    }
    var got = 0;
    for (var t = 0; t < grp.any.length; t++) {
      var hits = scFind(toks, grp.any[t]);
      if (hits.length) { got++; if (used) hits.forEach(function (h) { for (var x = 0; x < h[1]; x++) used[h[0] + x] = true; }); if (!grp.atLeast) break; }
    }
    if (got < (grp.atLeast || 1)) return false;
  }
  return true;
}
var SC_COPY_RUN = 4;
var SC_COPY_SHARE = 0.6;
function scCopySpans(question, toks) {
  var q = scWords(scTokens(question)), at = [];
  toks.forEach(function (t, i) { if (t !== '|') at.push(i); });
  if (at.length < 5 || q.length < SC_COPY_RUN) return null;
  var a = at.map(function (i) { return toks[i]; }), runs = {}, copied = {};
  for (var i = 0; i + SC_COPY_RUN <= q.length; i++) runs[q.slice(i, i + SC_COPY_RUN).join(' ')] = true;
  for (var j = 0; j + SC_COPY_RUN <= a.length; j++) {
    if (runs[a.slice(j, j + SC_COPY_RUN).join(' ')]) for (var k = 0; k < SC_COPY_RUN; k++) copied[j + k] = true;
  }
  var n = Object.keys(copied).length;
  if (!n) return null;
  var rest = toks.slice(), own = 0;
  a.forEach(function (w, x) {
    if (copied[x]) rest[at[x]] = '|';
    else if (!SC_SMALL_WORDS[w] && (scIsNumber(w) || w.length >= 3)) own++;
  });
  return { share: n / a.length, own: own, rest: rest };
}
function scToFinish(question) {
  var parts = String(question == null ? '' : question).split(/[.!?:]+(?=\s|$)|\n/).filter(function (p) { return /__/.test(p); });
  return parts.length ? { toks: scTokens(parts.join('. ')), blanks: parts.join(' ').match(/__+/g).length } : null;
}
function scFinished(fin, ideas, rest, raw) {
  if (rest.filter(function (t) { return t !== '|' && !SC_CLAUSE[t] && t !== 'if'; }).length < fin.blanks) return false;
  return ideas.every(function (idea) {
    if (scGroupsMet(idea.groups, rest, raw, null)) return true;
    var theirs = idea.groups.filter(function (g) {
      return g.any && !g.any.every(function (t) { return scFind(fin.toks, t.num ? t : { toks: t.toks }).length; });
    });
    return !theirs.length || theirs.some(function (g) { return scGroupsMet([g], rest, raw, null); });
  });
}
var SC_KINDS = SC_KINDS || {};
function scListLike(raw, toks, keyWords) {
  toks = scWords(toks);
  if (toks.length < 5) return false;
  var small = toks.filter(function (t) { return SC_SMALL_WORDS[t]; }).length;
  if (small / toks.length >= 0.15) return false;
  var commas = (String(raw).match(/,/g) || []).length;
  return commas >= 2 || keyWords >= 3;
}
function scGrade(item, answer, rec) {
  var h = SC_KINDS[item.kind];
  var res = h && h.grade ? h.grade(item, answer, rec || null) : scGradeTyped(item, answer);
  SC_READERS.forEach(function (rd) { if (rd.grade) res = rd.grade(item, answer, res) || res; });
  if (!res.flags) res.flags = [];
  var hooks = typeof SC_HOOKS !== 'undefined' && SC_HOOKS.result || [];
  for (var k = 0; k < hooks.length; k++) res = hooks[k](item, answer, rec || null, res) || res;
  return res;
}
function scOnce(list) { return list.filter(function (t, i) { return list.indexOf(t) === i; }); }
function scGradeTyped(item, answer) {
  var raw = String(answer == null ? '' : answer).trim();
  if (!raw) return { status: 'blank', message: '', flags: [] };
  var toks = scTokens(raw), flags = [];
  var used = {}, met = 0, missing = [];
  item.ideas.forEach(function (idea) {
    if (scGroupsMet(idea.groups, toks, raw, used)) met++;
    else missing.push(idea.hint);
  });
  var mis = item.mis.filter(function (m) { return scGroupsMet(m.groups, toks, raw, null); }).map(function (m) { return m.hint; });
  missing = scOnce(missing); mis = scOnce(mis);
  var check = mis.length ? 'Check this: ' + mis.join(' ') + ' ' : '';
  if (toks.some(function (t, i) { return SC_NEGATORS[t] && i < toks.length - 1; }) && item.ideas.some(function (idea) {
    return !scGroupsMet(idea.groups, toks, raw, null) && scGroupsMet(idea.groups, toks.filter(function (t) { return !SC_NEGATORS[t]; }), raw, null);
  })) flags.push('not');
  var minLen = item.shortOk ? 0 : item.grading ? item.grading.min : SC_MIN_LENGTH, total = item.ideas.length, out;
  if (!total) {
    if (raw.length < minLen) out = { status: 'partial', message: check + 'Good start. Explain a little more (at least ' + minLen + ' characters).' };
    else out = check ? { status: 'partial', message: check.trim() } : { status: 'correct', message: 'Answer recorded, nice work!' };
  } else {
    var sc = 'Score: ' + met + '/' + total + '. ', frac = met / total;
    var status = met === total ? 'correct' : met === 0 ? 'incorrect' : 'partial';
    if (check) frac = Math.min(frac, SC_HELD_CREDIT);
    if (status === 'correct' && check) out = { status: 'partial', message: 'Almost! Your answer uses the right words, but part of it shows a common mix-up. Check this: ' + mis.join(' '), frac: frac };
    else if (status === 'correct' && raw.length < minLen) out = { status: 'partial', message: sc + 'You used the right words, but that\'s too short to show your thinking. Explain in a full sentence or two (at least ' + minLen + ' characters).', frac: Math.min(frac, SC_HELD_CREDIT) };
    else if (status === 'correct' && item.type === 'long' && scListLike(raw, toks, Object.keys(used).length)) {
      flags.push('list');
      out = { status: 'partial', message: sc + 'You used the right words. Now write them as a sentence that explains your thinking.', frac: Math.min(frac, SC_HELD_CREDIT) };
    }
    else if (status === 'correct') out = { status: 'correct', message: sc + 'Nice work, you covered the key ideas!', frac: frac };
    else if (status === 'partial') out = { status: 'partial', message: sc + 'Good start! ' + check + 'Still missing: ' + missing.join(' '), frac: frac };
    else out = { status: 'incorrect', message: sc + check + missing.join(' '), frac: frac };
  }
  var cp = item.q ? scCopySpans(item.q, toks) : null, fin = cp ? scToFinish(item.q) : null;
  if (cp && cp.share >= SC_COPY_SHARE && (total
    ? item.ideas.filter(function (idea) { return scGroupsMet(idea.groups, cp.rest, raw, null); }).length < met
    : cp.own < 2) && !(fin && scFinished(fin, item.ideas.filter(function (idea) { return scGroupsMet(idea.groups, toks, raw, null); }), cp.rest, raw))) {
    flags.push('copy');
    var own = fin ? 'Finish the sentence: put your own words in every blank.'
      : 'Most of your answer repeats the question. Answer it in your own words: say what happened and why.';
    if (out.status === 'correct') out = { status: 'partial', message: own, frac: typeof out.frac === 'number' ? Math.min(out.frac, SC_HELD_CREDIT) : undefined };
    else out.message = own + ' ' + out.message;
  }
  if (item.minSentences) {
    var have = scSentences(raw);
    if (have < item.minSentences) {
      var tip = 'Write at least ' + item.minSentences + (item.minSentences === 1 ? ' complete sentence, ending with a period' : ' complete sentences, each ending with a period') + ' (you have ' + have + ').';
      if (out.status === 'correct') out = { status: 'partial', message: out.message.replace(/Nice work, you covered the key ideas!|Answer recorded, nice work!/, 'You have the key ideas. ') + tip, frac: typeof out.frac === 'number' ? Math.min(out.frac, SC_HELD_CREDIT) : undefined };
      else out.message += ' ' + tip;
    }
  }
  out.message = out.message.replace(/\s+/g, ' ').trim();
  if (typeof out.frac === 'number') out.frac = Math.round(out.frac * 1000) / 1000;
  out.flags = flags;
  return out;
}
function scAnswerText(item, answer) {
  var h = SC_KINDS[item.kind];
  return h && h.text ? String(h.text(item, answer) || '') : String(answer == null ? '' : answer);
}
var SC_GR_WAY = 'Self-Check way';
function scGrTried(st, id, status, checked) {
  var ck = st.ck && st.ck[id], old = checked && (ck && ck.n > 1 || st.fix && !st.fcIn);
  var f = st.fc = st.fc || {}, x = f[id] = f[id] || [old && ck ? ck.n - 1 : 0, old ? '' : { correct: 'r', partial: 'p' }[status] || 'w'];
  if (checked) x[0]++;
}
function scHpWrites(p) { return !!p && (p.k === 'text' || p.k === 'long'); }
function scHpShort(item, answer, c) {
  if (!item.hp || !(c > 0)) return null;
  var res = scMdHelperRule(item, answer, { status: c >= 1 ? 'correct' : 'partial', message: '', frac: c });
  return res.message && res.frac < c || res.message && c < 1 ? { c: Math.min(c, SC_HELD_CREDIT), message: res.message } : null;
}
function scHpMixed(item, answer, res) {
  if (!item.hp || !res || res.status === 'blank' || !res.marks) return res;
  var list = scKdMixedList(item, answer), tips = [], sum = 0, full = 0, held = false;
  if (!list) return res;
  var marks = item.parts.map(function (p, k) {
    var s = scKdPartClean(p, list[k]), f = scKdPartFrac(p, s);
    if (scHpWrites(p) && s && f > 0) {
      var h = scMdHelperRule({ kind: p.k === 'long' ? 'typed' : 'short', starters: item.starters, words: item.words, wrongWords: item.wrongWords }, s, { status: 'partial', message: '', frac: f });
      if (h.message) { held = true; f = Math.min(f, SC_HELD_CREDIT); if (tips.indexOf(h.message) === -1) tips.push(h.message); }
    }
    sum += f;
    if (f >= 1) full++;
    return f >= 1 ? true : f > 0 ? 'partial' : false;
  });
  if (!held) return res;
  var out = {};
  Object.keys(res).forEach(function (k) { out[k] = res[k]; });
  out.status = 'partial'; out.marks = marks; out.frac = sum / marks.length;
  out.message = (full ? scKdCount(full, marks.length, 'blanks') + ' ' : '') + tips.join(' ');
  return out;
}
function scHpTip(item, answer, o) {
  if (!item.hp || o.status === 'correct') return o;
  var list = item.kind === 'mixed' ? scKdMixedList(item, answer) || [] : null, seen = [];
  var add = function (kind, s) {
    if (!String(s || '').trim()) return;
    var h = scMdHelperRule({ kind: kind, starters: item.starters, words: item.words, wrongWords: item.wrongWords }, s, { status: 'partial', message: '' });
    if (h.message && seen.indexOf(h.message) === -1 && String(o.message).indexOf(h.message) === -1) seen.push(h.message);
  };
  if (list) item.parts.forEach(function (p, k) { if (scHpWrites(p)) add(p.k === 'long' ? 'typed' : 'short', list[k]); });
  else add(item.kind, answer);
  if (seen.length) o.message = (o.message ? o.message + ' ' : '') + seen.join(' ');
  return o;
}
var SC_KD_MAX_PARTS = 20;
var SC_KD_MAX_OPTIONS = 12;
var SC_KD_MAX_ITEMS = 20;
var SC_KD_NUMBER = 60, SC_KD_WORDS = 300, SC_KD_LONG = 4000;
var SC_KD_MAX_JSON = 12000;
function scKdPlain(s) {
  return String(s == null ? '' : s).replace(/<img\s+[^>]*>/gi, ' (picture) ')
    .replace(/<\/?(?:b|strong|i|em|u|s|sup|sub|ul|ol|li|br|color|size|mark|a|center|right|table|tr|td|th)(?:\s+[^<>]{1,400})?\s*\/?>/gi, '')
    .replace(/\s+/g, ' ').trim();
}
function scKdLow(s) { return scKdPlain(s).toLowerCase(); }
function scKdChoiceWords(c) { return !c ? '' : scKdPlain(c.t) || (c.img ? '(picture)' : ''); }
function scKdLink(v) { v = String(v || '').trim(); return /^https:\/\/[^\s"'<>\\]+$/i.test(v) ? v.slice(0, 1000) : ''; }
function scKdWidth(v) { var n = Math.round(Number(String(v == null ? '' : v).replace('%', ''))); return n >= 30 && n <= 70 ? n : 0; }
function scKdBlankCount(q) { return (String(q).match(/_{3,}/g) || []).length; }
function scKdFeedback(item, row, what) {
  if (item.ideas.length || item.mis.length) row.problem('it is a ' + what + ' question, so its Idea and Misconception key words are ignored.');
  item.ideas = []; item.mis = [];
  delete item.example; delete item.wrong; delete item.minSentences;
  var ex = row.cell(/^explanation/), mf = row.cell(/^feedback if missed/);
  if (ex) item.explain = ex.slice(0, 1000);
  if (mf) item.missFb = mf.slice(0, 1000);
}
function scKdCount(ok, n, what) { return ok + ' of ' + n + ' ' + what + ' ' + (ok === 1 ? 'is' : 'are') + ' right.'; }
function scKdChoices(row) {
  var choices = [], place = {};
  scTrChoiceCells(row).forEach(function (c) {
    if (!c.value) return;
    var both = scTrChoicePic(c.value), pic = both ? '' : scTrPicture(c.value);
    var ch = both ? { t: both.t.slice(0, 500), img: both.img } : pic ? { t: '', img: pic } : { t: c.value.slice(0, 500) };
    if (c.fb) ch.fb = c.fb.slice(0, 1000);
    place[c.n] = choices.length;
    choices.push(ch);
  });
  return { choices: choices, place: place };
}
function scKdRight(text, choices, place) {
  text = String(text == null ? '' : text).trim();
  if (!text) return [];
  return text.split(text.indexOf('|') !== -1 ? /\s*\|\s*/ : /\s*[,;]\s*/).filter(function (p) { return p !== ''; }).map(function (p) {
    var num = p.replace(/^#(?=\d{1,2}$)/, '');
    if (/^\d{1,2}$/.test(num) && place.hasOwnProperty(Number(num))) return place[Number(num)];
    var low = scKdLow(p), n = -1;
    choices.forEach(function (c, k) { if (n === -1 && c.t && scKdLow(c.t) === low) n = k; });
    return n;
  });
}
var SC_KD_WORDS_FOR = {
  match: { name: 'matching', choice: 'answers on the right', each: 'row', eachs: 'rows', min: 2 },
  sort: { name: 'sort into groups', choice: 'groups', each: 'card', eachs: 'cards', min: 2 },
  dragwords: { name: 'drag words', choice: 'words in the word bank', each: '___ blank', eachs: '___ blanks', min: 1 },
  labeldrag: { name: 'drag labels', choice: 'labels', each: 'box', eachs: 'boxes', min: 1 }
};
function scKdPlaceRead(item, row) {
  var w = SC_KD_WORDS_FOR[item.kind], hide = ', so students don\'t see it yet. ', n;
  scKdFeedback(item, row, w.name);
  if (item.kind === 'match' || item.kind === 'sort') {
    var raw = row.cell(/^grid rows/);
    var rows = raw.split(raw.indexOf('\n') !== -1 ? /\s*\n\s*/ : /\s*\|\s*/).filter(function (r) { return r !== ''; });
    if (!rows.length) { row.problem('it is a ' + w.name + ' question with no ' + w.eachs + hide + 'Type one ' + w.each + ' per line in Grid rows.'); return false; }
    item.grid = rows.map(function (r) { return r.slice(0, 500); });
    n = rows.length;
  } else if (item.kind === 'dragwords') {
    n = scKdBlankCount(item.q);
    if (!n) { row.problem('it is a drag words question with no ___ (three underscores) in it' + hide + 'Type ___ in the question where each word goes.'); return false; }
    item.blanks = n;
  } else {
    n = (item.boxes || []).length;
    if (!n) { row.problem('it is a drag labels question with no boxes on its picture' + hide + 'Add a picture and put a box where each label goes.'); return false; }
    if (!item.img) { row.problem('it is a drag labels question with no picture' + hide + 'Add the picture the labels go on.'); return false; }
  }
  var got = scKdChoices(row);
  if (got.choices.length < w.min) {
    row.problem('it is a ' + w.name + ' question with ' + (got.choices.length ? 'only one of its ' : 'no ') + w.choice + hide + 'Type them in Choice 1, Choice 2 ...');
    return false;
  }
  var right = scKdRight(row.cell(/^right choice/), got.choices, got.place);
  if (right.length !== n || right.indexOf(-1) !== -1) {
    row.problem('the Right choice cell needs one choice number for each of its ' + n + ' ' + (n === 1 ? w.each : w.eachs) + ', in order, like ' +
      (n === 1 ? '2' : n === 2 ? '2, 1' : '2, 1, 3') + ', so students don\'t see this question yet.');
    return false;
  }
  item.choices = got.choices;
  item.right = right;
  if (item.kind !== 'sort' && right.some(function (x, k) { return right.indexOf(x) !== k; })) item.reuse = true;
  return true;
}
function scKdPlaces(item) { return item.right.length; }
function scKdPicks(item, answer) {
  var p = String(answer == null ? '' : answer).split(','), out = [];
  for (var k = 0; k < scKdPlaces(item); k++) {
    var t = String(p[k] == null ? '' : p[k]).trim(), n = /^\d{1,3}$/.test(t) ? Number(t) - 1 : -1;
    out.push(n >= 0 && n < item.choices.length ? n : -1);
  }
  return out;
}
function scKdSame(item, x, y) {
  if (x === y) return true;
  if (x < 0 || y < 0) return false;
  var a = item.choices[x], b = item.choices[y];
  return scKdLow(a.t) === scKdLow(b.t) && (a.img || '') === (b.img || '');
}
var SC_KD_PLACE = {
  parts: true,
  read: scKdPlaceRead,
  clean: function (item, v) {
    var p = scKdPicks(item, v);
    return p.every(function (n) { return n === -1; }) ? '' : p.map(function (n) { return n === -1 ? '' : n + 1; }).join(',');
  },
  grade: function (item, answer) {
    var p = scKdPicks(item, answer), w = SC_KD_WORDS_FOR[item.kind], ok = 0, said = [];
    if (p.every(function (n) { return n === -1; })) return { status: 'blank', message: '' };
    var marks = p.map(function (n, k) {
      var y = scKdSame(item, n, item.right[k]);
      if (y) ok++;
      else if (n !== -1 && item.choices[n].fb && said.indexOf(item.choices[n].fb) === -1) said.push(item.choices[n].fb);
      return y;
    });
    return { status: ok === p.length ? 'correct' : ok ? 'partial' : 'incorrect', message: ok === p.length ? 'That\'s right!' : scKdCount(ok, p.length, item.kind === 'dragwords' ? 'blanks' : w.eachs),
      marks: marks, frac: ok / p.length, said: said.join(' ') };
  },
  pub: function (item, out) {
    out.choices = item.choices.map(function (c) { return c.img ? { t: c.t || '', img: c.img } : { t: c.t }; });
    if (item.grid) out.grid = item.grid.slice();
    if (item.kind === 'dragwords') out.blanks = item.blanks;
    if (item.kind === 'labeldrag') scMdBoxPub(item, out);
    if (item.reuse) out.reuse = true;
  },
  text: function (item, answer) {
    var p = scKdPicks(item, answer);
    if (p.every(function (n) { return n === -1; })) return '';
    return scKdPlaceWords(item, p);
  },
  rightOut: function (item) { return item.right.map(function (n) { return n + 1; }); },
  rightWords: function (item) { return scKdPlaceWords(item, item.right); }
};
function scKdPlaceWords(item, picks) {
  return picks.map(function (n, k) {
    var name = item.grid ? scKdPlain(item.grid[k]).slice(0, 60) + ': ' : item.kind === 'labeldrag' ? (scKdPlain(item.boxes[k] && item.boxes[k].label) || 'Box ' + (k + 1)) + ': ' : '';
    return name + (n === -1 ? '(blank)' : scKdChoiceWords(item.choices[n]));
  }).join(' | ');
}
function scKdKind(types, base) { var k = { types: types }; Object.keys(base).forEach(function (n) { k[n] = base[n]; }); return k; }
function scKdJson(text) {
  text = String(text == null ? '' : text).trim();
  var v = null;
  try { v = JSON.parse(text); } catch (e) { try { v = JSON.parse(text.replace(/[“”]/g, '"')); } catch (e2) { v = null; } }
  return Array.isArray(v) ? v : null;
}
function scKdIdOk(id) { return /^[A-Za-z0-9_-]{1,12}$/.test(id); }
function scKdOrderRead(item, row) {
  scKdFeedback(item, row, 'put in order');
  var cell = row.cell(/^blanks$/), hide = ', so students don\'t see it yet. ', list = [], seen = {}, bad = '';
  if (cell) {
    var js = scKdJson(cell);
    if (!js) { row.problem('its list of items (the Blanks cell) can\'t be read' + hide + 'Open the question in the editor and save it again.'); return false; }
    js.forEach(function (x) {
      var id = String(x && x.id == null ? '' : x && x.id), t = String(x && x.t == null ? '' : x && x.t).trim();
      if (!t) return;
      if (!scKdIdOk(id) || seen[id]) { bad = bad || t; return; }
      seen[id] = true;
      list.push({ id: id, t: t.slice(0, 500) });
    });
    if (bad) { row.problem('the item "' + scKdPlain(bad).slice(0, 60) + '" has no ID of its own' + hide + 'Open the question in the editor and save it again.'); return false; }
  } else {
    var raw = row.cell(/^grid rows/), times = {};
    raw.split(raw.indexOf('\n') !== -1 ? /\s*\n\s*/ : /\s*\|\s*/).forEach(function (t) {
      if (!t) return;
      times[t] = (times[t] || 0) + 1;
      list.push({ id: 'h' + scHash('order|' + item.id + '|' + t + '|' + times[t]).slice(0, 7), t: t.slice(0, 500) });
    });
  }
  if (list.length < 2) { row.problem('it is a put in order question with ' + (list.length ? 'only one item' : 'no items') + hide + 'Type at least two items, in the right order.'); return false; }
  if (list.length > SC_KD_MAX_ITEMS) { row.problem('it is a put in order question with more than ' + SC_KD_MAX_ITEMS + ' items' + hide + 'Use fewer items.'); return false; }
  item.order = list;
  return true;
}
function scKdOrderRanks(item, answer) {
  var at = {}, used = {};
  item.order.forEach(function (x, k) { at[x.id] = k; });
  var ids = String(answer == null ? '' : answer).split(',').map(function (x) { return x.trim(); }).filter(function (x, k, all) { return at.hasOwnProperty(x) && all.indexOf(x) === k; });
  return ids.map(function (id) {
    var t = scKdLow(item.order[at[id]].t);
    for (var k = 0; k < item.order.length; k++) if (!used[k] && scKdLow(item.order[k].t) === t) { used[k] = true; return k; }
    return at[id];
  });
}
function scKdOrderMixed(item) {
  var list = item.order.map(function (x) { return { x: x, h: scHash('mix|' + item.id + '|' + x.id + '|' + x.t) }; })
    .sort(function (a, b) { return a.h < b.h ? -1 : a.h > b.h ? 1 : 0; }).map(function (y) { return y.x; });
  if (list.length > 2) {
    var ranks = scKdOrderRanks(item, list.map(function (x) { return x.id; }).join(','));
    if (ranks.every(function (r, k) { return r === k; })) list.push(list.shift());
  }
  return list.map(function (x) { return { id: x.id, t: x.t }; });
}
function scKdNumber(v) {
  var s = String(v == null ? '' : v).toLowerCase().replace(/[\u2212\u2013\u2014]/g, '-').replace(/\u00a0/g, ' ')
    .replace(/[⁰¹²³⁴-⁹]+/g, function (c) { return '^' + c.split('').map(function (x) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(x); }).join(''); }).replace(/⁻/g, '^-').replace(/\^-\^/g, '^-')
    .trim().replace(/^[a-zλ]{1,12}\s*=\s*/, '').replace(/^[=~≈$]\s*/, '').replace(/^([+-])\s+(?=[\d.])/, '$1')
    .replace(/(\d)[, ](?=\d{3}(?!\d))/g, '$1');
  var f = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(s);
  if (f) return Number(f[2]) ? Number(f[1]) / Number(f[2]) : NaN;
  var m = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:\s*[x×*]\s*10\s*\^?\s*([+-]?\d+)|e([+-]?\d+))?\s*(.*)$/.exec(s);
  if (!m) return NaN;
  var unit = m[4].replace(/[.\s]+$/, '');
  if (unit && (!/^[a-zµμω°%\/][a-z0-9µμω°%\/^·*().\- ]{0,40}$/.test(unit) || /(^|[^a-zµμω^\-])\d/.test(unit) || /\s-?\d/.test(unit) || /\b(or|and|to)\b/.test(unit))) return NaN;
  var n = Number(m[1]) * Math.pow(10, Number(m[2] || m[3] || 0));
  return isFinite(n) ? n : NaN;
}
function scKdOptions(o) {
  var out = [], seen = {}, bad = '';
  (Array.isArray(o) ? o : []).slice(0, SC_KD_MAX_OPTIONS).forEach(function (x) {
    x = x && typeof x === 'object' ? x : {};
    var id = String(x.id == null ? '' : x.id), t = String(x.t == null ? '' : x.t).trim(), img = scMdImageUrl(x.img);
    if (!t && !img) return;
    if (!scKdIdOk(id) || seen[id]) { bad = 'has a choice with no ID of its own. Open the question in the editor and save it again'; return; }
    seen[id] = true;
    var y = { id: id, t: t.slice(0, 500) };
    if (img) y.img = img;
    out.push(y);
  });
  return bad ? { error: bad } : out.length < 2 ? { error: 'needs at least two choices' } : out;
}
function scKdKeyGroups(keys) { return scParseKeys(String(keys == null ? '' : keys).replace(/\|/g, ',')); }
function scKdPart(p) {
  p = p && typeof p === 'object' ? p : {};
  var k = String(p.k || '');
  if (k === 'number') {
    var a = scKdNumber(p.a), tol = Math.abs(Number(p.tol)) || 0;
    if (isNaN(a)) return { error: 'needs its right number' };
    return { k: k, a: String(p.a).trim().slice(0, 40), n: a, tol: isFinite(tol) ? tol : 0 };
  }
  if (k === 'text') {
    var g = scKdKeyGroups(p.keys);
    return g.length ? { k: k, keys: String(p.keys).slice(0, 2000), groups: g } : { error: 'needs its right answer (the words to look for)' };
  }
  if (k === 'drop' || k === 'choice') {
    var o = scKdOptions(p.o);
    if (o.error) return o;
    var have = o.map(function (x) { return x.id; }), r = (Array.isArray(p.r) ? p.r : p.r == null || p.r === '' ? [] : [p.r]).map(String).filter(function (id, i, all) { return have.indexOf(id) !== -1 && all.indexOf(id) === i; });
    if (!r.length) return { error: 'needs its right choice marked' };
    if (k === 'drop') return { k: k, o: o, r: r.slice(0, 1) };
    var multi = p.multi === true || r.length > 1;
    return { k: k, o: o, r: r, multi: multi };
  }
  if (k === 'long') {
    var keys = (Array.isArray(p.keys) ? p.keys : p.keys ? [p.keys] : []).map(function (x) { return String(x == null ? '' : x).trim().slice(0, 2000); }).filter(String);
    var min = Math.floor(Number(p.min));
    return { k: k, keys: keys, ideas: keys.map(function (x, i) { return { n: i + 1, hint: 'Add more detail.', keys: x, groups: scKdKeyGroups(x) }; }).filter(function (x) { return x.groups.length; }), min: min >= 1 && min <= 20 ? min : 0 };
  }
  return { error: 'has no kind of answer picked' };
}
function scKdMixedRead(item, row) {
  scKdFeedback(item, row, 'mixed');
  var hide = ', so students don\'t see it yet. ', n = scKdBlankCount(item.q), js = scKdJson(row.cell(/^blanks$/));
  if (!js || !js.length) { row.problem('it is a mixed question with no answers set up (the Blanks cell)' + hide + 'Open the question in the editor and set up each blank.'); return false; }
  if (!n) { row.problem('it is a mixed question with no ___ (three underscores) in it' + hide + 'Put a blank in the question where each answer goes.'); return false; }
  if (n !== js.length) { row.problem('it has ' + n + ' ___ ' + (n === 1 ? 'blank' : 'blanks') + ' in the question but ' + js.length + (js.length === 1 ? ' answer' : ' answers') + ' set up' + hide + 'Open the question in the editor and fix its blanks.'); return false; }
  if (n > SC_KD_MAX_PARTS) { row.problem('it has more than ' + SC_KD_MAX_PARTS + ' blanks' + hide + 'Split it into two questions.'); return false; }
  var parts = js.map(scKdPart), ok = true;
  parts.forEach(function (p, i) { if (p.error) { ok = false; row.problem('blank ' + (i + 1) + ' ' + p.error + ', so students don\'t see this question yet.'); } });
  if (!ok) return false;
  parts.forEach(function (p, i) { if (p.k === 'long' && !p.ideas.length) row.problem('blank ' + (i + 1) + ' is a written answer with no key words, so anything a student writes there counts as right.'); });
  item.parts = parts;
  return true;
}
function scKdFromDropdown(item, v) {
  if (!/^\s*\d{0,2}(\s*,\s*\d{0,2})*\s*$/.test(String(v)) || !/\d/.test(String(v))) return null;
  var words = function (p) { return p.k === 'drop' ? JSON.stringify(p.o.map(function (x) { return scKdLow(x.t) + '|' + (x.img || ''); })) : ''; };
  var first = words(item.parts[0]);
  if (!first || item.parts.some(function (p) { return words(p) !== first; })) return null;
  var n = String(v).split(',');
  return item.parts.map(function (p, k) { var x = p.o[Number(n[k]) - 1]; return x ? x.id : ''; });
}
function scKdMixedList(item, v) {
  if (v == null || v === '') return item.parts.map(function () { return ''; });
  var js = v;
  if (typeof v === 'string') { try { js = JSON.parse(v); } catch (e) { return scKdFromDropdown(item, v); } }
  if (!Array.isArray(js)) return scKdFromDropdown(item, v);
  return item.parts.map(function (p, k) { var x = js[k]; return typeof x === 'string' || typeof x === 'number' ? String(x) : ''; });
}
function scKdPartClean(p, s) {
  s = String(s == null ? '' : s).trim();
  if (p.k === 'drop' || p.k === 'choice') {
    var picked = s.split(',').map(function (x) { return x.trim(); }), out = p.o.filter(function (x) { return picked.indexOf(x.id) !== -1; }).map(function (x) { return x.id; });
    return (p.k === 'choice' && p.multi ? out : picked.length === 1 ? out.slice(0, 1) : []).join(',');
  }
  return s.slice(0, p.k === 'long' ? SC_KD_LONG : p.k === 'number' ? SC_KD_NUMBER : SC_KD_WORDS).replace(/[\ud800-\udbff]$/, '').trim();
}
function scKdMixedClean(item, v) {
  var list = scKdMixedList(item, v);
  if (!list) return '';
  list = list.map(function (s, k) { return scKdPartClean(item.parts[k], s); });
  if (!list.some(String)) return '';
  var text = JSON.stringify(list);
  while (text.length > SC_KD_MAX_JSON) {
    var big = 0;
    list.forEach(function (s, k) { if (s.length > list[big].length) big = k; });
    list[big] = list[big].slice(0, Math.max(0, Math.floor(list[big].length * 0.8))).replace(/[\ud800-\udbff]$/, '');
    text = JSON.stringify(list);
  }
  return text;
}
function scKdPartFrac(p, s) {
  if (!s) return 0;
  if (p.k === 'number') { var n = scKdNumber(s); return !isNaN(n) && Math.abs(n - p.n) <= p.tol + 1e-9 * Math.max(Math.abs(p.n), p.tol) ? 1 : 0; }
  if (p.k === 'text') return scGroupsMet(p.groups, scTokens(s), s, null) ? 1 : 0;
  if (p.k === 'long') {
    if (!p.ideas.length && !p.min) return 1;
    var g = scGradeTyped({ q: '', type: 'side', shortOk: true, ideas: p.ideas, mis: [], minSentences: p.min }, s);
    return typeof g.frac === 'number' ? g.frac : g.status === 'correct' ? 1 : g.status === 'partial' ? 0.5 : 0;
  }
  var words = function (id) { var x = p.o.filter(function (y) { return y.id === id; })[0]; return x ? scKdLow(x.t) + '|' + (x.img || '') : ''; };
  var right = p.r.map(words), picks = s.split(',').map(words), ok = 0, wrong = 0;
  if (!p.multi) return right.indexOf(picks[0]) !== -1 ? 1 : 0;
  picks.forEach(function (w) { var i = right.indexOf(w); if (i !== -1) { ok++; right.splice(i, 1); } else wrong++; });
  return Math.max(0, (ok - wrong) / p.r.length);
}
function scKdPartWords(p, s) {
  if (!s) return '(blank)';
  if (p.k !== 'drop' && p.k !== 'choice') return s;
  return s.split(',').map(function (id) { return scKdChoiceWords(p.o.filter(function (x) { return x.id === id; })[0]); }).filter(String).join(' + ') || '(blank)';
}
function scKdPartRight(p) { return p.k === 'number' ? p.a : p.k === 'text' ? p.keys.split(/[|,;\n+]/)[0].trim() : p.k === 'long' ? '' : p.r.join(','); }
var SC_LS_DRAW_MAX = 45000, SC_LS_TEXT_MAX = 5000, SC_LS_GIF_MAX = 4500000, SC_LS_PIC_MAX = 4 * 1024 * 1024;
function scLsText(item, a) {
  var m = item.mark, t = m.t, s = typeof a === 'string' ? a : '';
  if (a == null || a === '') return '';
  if (t === 'text') return String(a).slice(0, SC_LS_TEXT_MAX).trim();
  if (t === 'number') return String(a).slice(0, 40).trim();
  if (t === 'choice' || t === 'poll') {
    var picks = typeof a === 'string' ? scTrPicks(item, a) : [].concat(a).map(Number).filter(function (k, i, l) { return k >= 0 && k < m.o.length && Math.floor(k) === k && l.indexOf(k) === i; }).sort(function (x, y) { return x - y; });
    if (!m.m) picks = picks.slice(0, 1);
    return picks.map(function (k) { return k + 1; }).join(',');
  }
  if (t === 'drag') {
    var list = Array.isArray(a) ? a : s.split(';').map(function (p) { p = p.split(','); return { x: p[0], y: p[1], on: p[2] === '1' }; }), at = function (x) { return Math.round(Math.min(1, Math.max(0, Number(x) || 0)) * 1000) / 1000; };
    return list.slice(0, m.i.length).map(function (p) { p = p || {}; return at(p.x) + ',' + at(p.y) + ',' + (p.on ? 1 : 0); }).join(';');
  }
  if (t === 'draw') return /^\d+ marks? #\w+$/.test(s) ? s : '';
  return '';
}
function scLsValue(item, text) {
  var t = item.mark.t;
  text = String(text || '');
  if (!text) return null;
  if (t === 'choice' && !item.mark.m) return Number(text.split(',')[0]) - 1;
  if (t === 'choice' || t === 'poll') return text.split(',').map(function (x) { return Number(x) - 1; });
  if (t === 'drag') return text.split(';').map(function (p) { p = p.split(','); return { x: Number(p[0]), y: Number(p[1]), on: p[2] === '1' }; });
  if (t === 'draw') return parseInt(text, 10) || 0;
  return text;
}
function scLsCounts(item, text) { return cpAnswerCounts(item.mark, scLsValue(item, text)); }
function scLsGrade(item, answer) {
  var s = String(answer == null ? '' : answer).trim(), c;
  if (!s) return { status: 'blank', message: '', flags: [], credit: 0 };
  c = scLsCounts(item, s);
  return { status: c.ok ? 'correct' : 'partial', message: c.why || '', flags: [], credit: c.ok ? 1 : 0 };
}
var CP_MARK_TYPES = ["text", "number", "choice", "poll", "draw", "drag", "answer", "none"];
var CP_MARK_QUESTIONS = ["text", "number", "choice", "poll", "draw", "drag"];
var CP_MARK_SHAPES = ["dot", "star", "check", "x", "arrow", "word"];
var CP_MARK_COLORS = ["#d62828", "#1d4ed8", "#1f9d55", "#111111", "#e0a100"];
var CP_MARK_LIMITS = { opts: 6, pollOpts: 10, drag: 10, starters: 6, numbers: 5, text: 120, words: [1, 60], marks: [1, 30] };
function cpMarkIsQuestion(m) { return !!m && CP_MARK_QUESTIONS.indexOf(m.t) !== -1; }
function cpMarkText_(s, max) { return String(s == null ? "" : s).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max || CP_MARK_LIMITS.text); }
function cpMarkInt_(n, range, dflt) { n = Math.round(Number(n)); if (!isFinite(n)) n = dflt; return Math.max(range[0], Math.min(range[1], n)); }
function cpMarkClean(m) {
  if (!m || typeof m !== "object" || CP_MARK_TYPES.indexOf(m.t) === -1) return null;
  var t = m.t, out = { t: t }, L = CP_MARK_LIMITS;
  var list = function (a, max) { return (Array.isArray(a) ? a : []).map(function (x) { return cpMarkText_(x); }).filter(function (x) { return x; }).slice(0, max); };
  if (t === "text") { out.w = cpMarkInt_(m.w, L.words, 6); out.st = list(m.st, L.starters); }
  if (t === "number") {
    out.a = list(m.a, L.numbers).map(function (x) { return x.replace(/,/g, ""); }).filter(function (x) { return cpMarkNumber_(x) != null; });
    out.r = !!m.r && out.a.length > 0;
  }
  if (t === "choice") {
    out.o = list(m.o, L.opts);
    out.c = (Array.isArray(m.c) ? m.c : []).map(Number).filter(function (i, k, a) { return i >= 0 && i < out.o.length && Math.floor(i) === i && a.indexOf(i) === k; }).sort();
    out.r = !!m.r && out.c.length > 0;
    if (m.m) out.m = true;
  }
  if (t === "poll") { out.o = list(m.o, L.pollOpts); out.m = !!m.m; }
  if (t === "draw") out.k = cpMarkInt_(m.k, L.marks, 3);
  if (t === "drag") {
    out.i = (Array.isArray(m.i) ? m.i : []).slice(0, L.drag).map(function (x) {
      x = x || {};
      var s = CP_MARK_SHAPES.indexOf(x.s) !== -1 ? x.s : "dot";
      var c = /^#[0-9a-f]{6}$/i.test(String(x.c || "")) ? String(x.c).toLowerCase() : CP_MARK_COLORS[0];
      return { s: s, c: c, w: s === "word" ? (cpMarkText_(x.w, 24) || "Label") : "" };
    });
  }
  if (t === "answer") out.f = cpMarkText_(m.f, 80);
  return out;
}
function cpMarkNumber_(s) {
  s = String(s == null ? "" : s).replace(/,/g, "").trim();
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  var n = Number(s);
  return isFinite(n) ? n : null;
}
function cpPicksRight(m, a) {
  var p = (Array.isArray(a) ? a : a == null || a === "" ? [] : [a]).map(Number).filter(function (i, k, l) { return i >= 0 && i < m.o.length && l.indexOf(i) === k; });
  return p.length > 0 && p.every(function (i) { return m.c.indexOf(i) !== -1; }) && (!m.m || p.length === m.c.length);
}
function cpAnswerCounts(m, a) {
  m = cpMarkClean(m);
  if (!cpMarkIsQuestion(m)) return { ok: false, why: "" };
  if (a == null || a === "") return { ok: false, why: "Not answered yet." };
  if (m.t === "text") {
    var w = (String(a).trim().match(/\S+/g) || []).length;
    return w >= m.w ? { ok: true, why: "" } : { ok: false, why: w + " of " + m.w + " words." };
  }
  if (m.t === "number") {
    var n = cpMarkNumber_(a);
    if (n == null) return { ok: false, why: "Type a number." };
    if (!m.r) return { ok: true, why: "" };
    var right = m.a.some(function (x) { var k = cpMarkNumber_(x); return k != null && Math.abs(k - n) <= Math.max(1e-9, Math.abs(k) * 1e-6); });
    return right ? { ok: true, why: "" } : { ok: false, why: "Only a correct answer counts on this slide." };
  }
  if (m.t === "choice") {
    if (!(Array.isArray(a) ? a : [a]).some(function (i) { i = Number(i); return i >= 0 && i < m.o.length; })) return { ok: false, why: "Pick an answer." };
    return !m.r || cpPicksRight(m, a) ? { ok: true, why: "" } : { ok: false, why: m.m ? "Pick all the right answers and no wrong ones. Only that counts on this slide." : "Only a correct answer counts on this slide." };
  }
  if (m.t === "poll") {
    var picks = (Array.isArray(a) ? a : [a]).map(Number).filter(function (k) { return k >= 0 && k < m.o.length; });
    return picks.length ? { ok: true, why: "" } : { ok: false, why: "Pick an answer." };
  }
  if (m.t === "draw") {
    var k = Array.isArray(a) ? a.length : Number(a) || 0;
    return k >= m.k ? { ok: true, why: "" } : { ok: false, why: k + " of " + m.k + " marks." };
  }
  if (m.t === "drag") {
    var moved = (Array.isArray(a) ? a : []).filter(function (p) { return p && p.on; }).length;
    return moved ? { ok: true, why: "" } : { ok: false, why: "Drag at least one onto the slide." };
  }
  return { ok: false, why: "" };
}
var scMdMaxStarters = 6, scMdMaxWords = 16, scMdMaxBoxes = 60;
var scMdWordMin = 5;
function scMdDriveId(u) {
  var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(String(u || ''));
  return m ? m[1] : '';
}
function scMdImageUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  var id = scMdDriveId(u);
  if (id) return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1600';
  if (/^https:\/\/[^\s"'<>\\]+$/i.test(u) || /^\/(?!\/)[^\s"'<>\\]*$/.test(u)) return u;
  return '';
}
function scMdButtonUrl(text) {
  var s = String(text || '').trim(), m;
  if (/^https:\/\/[^\s"'<>\\]+$/i.test(s) || /^\/(?!\/)[^\s"'<>\\]*$/.test(s)) return s.slice(0, 1000);
  m = /^timer\s*:\s*(\d+)$/i.exec(s);
  return m && +m[1] >= 1 && +m[1] <= 86400 ? 'timer:' + (+m[1]) : '';
}
function scMdIsTimer(u) { return /^timer:\d+$/.test(String(u || '')); }
function scMdButton(row, textRe, linkRe, plain, what) {
  var link = row.cell(linkRe);
  if (!link) return null;
  var u = scMdButtonUrl(link);
  if (!u) { row.problem('the ' + what + ' button link must start with https:// or /, or be a timer like timer:120 (seconds), so it is left out.'); return null; }
  return { label: (row.cell(textRe) || (scMdIsTimer(u) ? 'Show the timer' : plain)).slice(0, 80), url: u };
}
function scMdParseBoxes(text) {
  var boxes = [], warnings = [];
  String(text == null ? '' : text).split(/[;\n]/).forEach(function (line) {
    line = line.trim();
    if (!line || boxes.length >= scMdMaxBoxes) return;
    var label = '', nums = line, ci = line.lastIndexOf(':');
    if (ci !== -1) { label = line.slice(0, ci).trim(); nums = line.slice(ci + 1); }
    var n = nums.split(',').map(function (x) { return parseFloat(x); });
    if (n.length < 3 || n.slice(0, 3).some(isNaN)) { warnings.push('the box "' + line.slice(0, 60) + '" needs at least 3 numbers: left, top, width (height is optional).'); return; }
    var pc = function (v) { return Math.max(0, Math.min(100, v)); };
    boxes.push({ label: (label || 'Box ' + (boxes.length + 1)).slice(0, 60), x: pc(n[0]), y: pc(n[1]), w: pc(n[2]), h: isNaN(n[3]) ? 10 : pc(n[3]) });
  });
  return { boxes: boxes, warnings: warnings };
}
function scMdSplitBoxes(answer, n) {
  var parts = String(answer == null ? '' : answer).split('|').map(function (p) { return p.trim(); });
  while (parts.length < n) parts.push('');
  return parts.slice(0, n);
}
function scMdIdea(item, n) { return item.ideas.filter(function (x) { return x.n === n; })[0] || null; }
function scMdParseRules(text) {
  var out = { by: {}, empty: false, bad: [], any: false };
  String(text == null ? '' : text).split('\n').forEach(function (line) {
    line = line.trim();
    if (!line) return;
    if (/^empty rows?\s*:\s*(ok|x|yes)$/i.test(line)) { out.empty = true; return; }
    var m = /^([\d,\s]+):\s*(.*)$/.exec(line), v = m && m[2].trim(), r = null, x;
    if (m && /^any$/i.test(v)) r = { k: 'any' };
    else if (m && (x = /^(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?)$/i.exec(v))) r = { k: 'num', a: Math.min(+x[1], +x[2]), b: Math.max(+x[1], +x[2]) };
    else if (m && (x = /^box\s*(\d+)\s*[-\u2212]\s*box\s*(\d+)$/i.exec(v))) r = { k: 'sub', a: +x[1], b: +x[2] };
    if (!m) { out.bad.push('the Box rules line "' + line.slice(0, 60) + '" can\'t be read.'); return; }
    m[1].split(',').forEach(function (n) { n = parseInt(n, 10); if (!n) return; out.any = true; out.by[n] = r || { k: 'bad' }; });
  });
  return out;
}
function scMdRuleProblems(item) {
  var R = item.boxRules, n = item.boxes.length, out = R.bad.slice(), num = function (k) { var r = R.by[k]; return k >= 1 && k <= n && (!r || r.k === 'num'); };
  if (R.empty && !scMdBoxRows(item.boxes).tidy) out.push('extra rows can stay empty only when the boxes line up in even rows and columns. Until then every box counts.');
  for (var k = 1; k <= n; k++) {
    var r = R.by[k];
    if (!r) { if (!scMdIdea(item, k)) out.push('box ' + k + ' has no right answer yet.'); }
    else if (r.k === 'bad') out.push('the rule for box ' + k + ' isn\'t finished.');
    else if (r.k === 'sub' && (r.a === r.b || r.a === k || r.b === k || !num(r.a) || !num(r.b))) out.push('box ' + k + ' subtracts two boxes, and they have to be two other boxes with numbers in them.');
  }
  return out;
}
function scMdNumber(text) {
  var s = String(text == null ? '' : text).replace(/\u02da/g, '\u00b0').normalize('NFKC').trim().replace(/[\u2010-\u2015\u2212]/g, '-').replace(/(\d),(?=\d{3}(\D|$))/g, '$1');
  var m = /^([-+]?(?:\d+\.?\d*|\.\d+))\s*(?:[a-z\u00b0\u03bc](?:\^?[23])?|[%\/. ]){0,20}$/i.exec(s);
  return m ? Number(m[1]) : null;
}
function scMdBoxRows(boxes) {
  var rows = [], at = [];
  boxes.map(function (b, k) { return { k: k, m: b.y + b.h / 2, h: b.h }; }).sort(function (a, b) { return a.m - b.m || a.k - b.k; }).forEach(function (x) {
    var r = rows[rows.length - 1];
    if (r && Math.abs(x.m - r.m) <= Math.min(x.h, r.h) / 2) r.list.push(x.k); else rows.push(r = { m: x.m, h: x.h, list: [x.k] });
    at[x.k] = rows.length - 1;
  });
  rows = rows.map(function (r) { return r.list; });
  return { rows: rows, at: at, tidy: rows.length > 1 && rows[0].length > 1 && rows.every(function (l) { return l.length === rows[0].length; }) };
}
function scMdRulesGrade(item, answer) {
  var R = item.boxRules, n = item.boxes.length, parts = scMdSplitBoxes(answer, n), marks = [], score = 0, total = 0, unmet = [];
  if (!parts.some(String)) return { status: 'blank', message: '', parts: parts.map(function () { return 'blank'; }) };
  var T = R.empty ? scMdBoxRows(item.boxes) : null;
  if (T && !T.tidy) T = null;
  var used = T && T.rows.map(function (l) { return l.some(function (k) { return parts[k]; }); });
  var say = { word: [], blank: [], num: [], first: [], neg: [], sub: [] };
  for (var k = 0; k < n; k++) {
    if (T && !used[T.at[k]]) { marks.push('skip'); continue; }
    total++;
    var r = R.by[k + 1], idea = r ? null : scMdIdea(item, k + 1), p = parts[k], ok = false, v = scMdNumber(p);
    if (!p) { marks.push('blank'); say.blank.push(k); continue; }
    if (!r) { ok = !idea || scGroupsMet(idea.groups, scTokens(p), p, null); if (!ok) { if (idea.hint === 'Add more detail.') say.word.push(k); else unmet.push(idea.hint); } }
    else if (r.k === 'any') ok = true;
    else if (r.k === 'num') { ok = v !== null && v >= r.a && v <= r.b; if (!ok) say.num.push(k); }
    else if (r.k === 'sub') {
      var a = scMdNumber(parts[r.a - 1]), b = scMdNumber(parts[r.b - 1]);
      if (a === null || b === null) say.first.push(k);
      else {
        var want = Math.abs(a - b);
        ok = v !== null && v >= 0 && scTbMathClose(v, want) === 'ok';
        if (!ok) say[v !== null && v < 0 && scTbMathClose(-v, want) === 'ok' ? 'neg' : 'sub'].push(k);
      }
    }
    marks.push(ok ? 'correct' : 'incorrect');
    if (ok) score++;
  }
  var names = function (l) {
    var t = l.slice(0, 4).map(function (k) { var s = item.boxes[k].label; return /^box \d+$/i.test(s) ? 'box ' + (k + 1) : s; });
    return t.join(', ') + (l.length > 4 ? ' and ' + (l.length - 4) + ' more' : '') + '.';
  };
  var frac = Math.round(score / total * 1000) / 1000, sc = 'Score: ' + score + '/' + total + '. ';
  if (score === total) return { status: 'correct', message: sc + 'Nice work, every box is right!', parts: marks, frac: 1 };
  if (score && frac >= 1) frac = 0.999;
  if (say.blank.length) unmet.push('Still empty: ' + names(say.blank));
  if (say.word.length) unmet.push('Look again at: ' + names(say.word));
  if (say.num.length) unmet.push('Check these numbers, or measure again: ' + names(say.num));
  if (say.first.length) unmet.push('Fill in the two numbers to subtract first: ' + names(say.first));
  if (say.neg.length) unmet.push('Write the difference as a positive number: ' + names(say.neg));
  if (say.sub.length) unmet.push('Subtract again (bigger number minus smaller number): ' + names(say.sub));
  return { status: score ? 'partial' : 'incorrect', message: sc + scOnce(unmet).join(' '), parts: marks, frac: frac };
}
function scMdBoxGrade(item, answer) {
  if (item.boxRules) return scMdRulesGrade(item, answer);
  var n = item.boxes.length, parts = scMdSplitBoxes(answer, n), marks = [], score = 0, unmet = [], filled = 0;
  for (var k = 0; k < n; k++) {
    var idea = scMdIdea(item, k + 1);
    if (!parts[k]) { marks.push('blank'); if (idea) unmet.push(idea.hint); continue; }
    filled++;
    var ok = !idea || scGroupsMet(idea.groups, scTokens(parts[k]), parts[k], null);
    marks.push(ok ? 'correct' : 'incorrect');
    if (ok) score++; else unmet.push(idea.hint);
  }
  if (!filled) return { status: 'blank', message: '', parts: marks };
  var sc = 'Score: ' + score + '/' + n + '. ', frac = Math.round(score / n * 1000) / 1000;
  if (score === n) return { status: 'correct', message: sc + 'Nice work, every box is right!', parts: marks, frac: frac };
  if (!score) return { status: 'incorrect', message: sc + scOnce(unmet).join(' '), parts: marks, frac: frac };
  return { status: 'partial', message: sc + 'Good start! Still missing: ' + scOnce(unmet).join(' '), parts: marks, frac: frac };
}
function scMdBoxText(item, answer) {
  var parts = scMdSplitBoxes(answer, item.boxes.length);
  if (!parts.some(String)) return '';
  return parts.map(function (p, k) { return item.boxes[k].label + ': ' + p; }).join(' | ');
}
function scMdBoxPub(item, out) {
  out.boxes = item.boxes.map(function (b) { return { label: b.label, x: b.x, y: b.y, w: b.w, h: b.h }; });
  if (item.boxRules) out.fill = true;
  if (item.img) out.img = item.img;
  if (item.imgCaption) out.imgCaption = item.imgCaption;
}
var scMdElementList = ('H Hydrogen He Helium Li Lithium Be Beryllium B Boron C Carbon N Nitrogen O Oxygen F Fluorine Ne Neon Na Sodium ' +
  'Mg Magnesium Al Aluminum Si Silicon P Phosphorus S Sulfur Cl Chlorine Ar Argon K Potassium Ca Calcium Sc Scandium Ti Titanium ' +
  'V Vanadium Cr Chromium Mn Manganese Fe Iron Co Cobalt Ni Nickel Cu Copper Zn Zinc Ga Gallium Ge Germanium As Arsenic Se Selenium ' +
  'Br Bromine Kr Krypton Rb Rubidium Sr Strontium Y Yttrium Zr Zirconium Nb Niobium Mo Molybdenum Tc Technetium Ru Ruthenium ' +
  'Rh Rhodium Pd Palladium Ag Silver Cd Cadmium In Indium Sn Tin Sb Antimony Te Tellurium I Iodine Xe Xenon Cs Cesium Ba Barium ' +
  'La Lanthanum Ce Cerium Pr Praseodymium Nd Neodymium Pm Promethium Sm Samarium Eu Europium Gd Gadolinium Tb Terbium ' +
  'Dy Dysprosium Ho Holmium Er Erbium Tm Thulium Yb Ytterbium Lu Lutetium Hf Hafnium Ta Tantalum W Tungsten Re Rhenium Os Osmium ' +
  'Ir Iridium Pt Platinum Au Gold Hg Mercury Tl Thallium Pb Lead Bi Bismuth Po Polonium At Astatine Rn Radon Fr Francium Ra Radium ' +
  'Ac Actinium Th Thorium Pa Protactinium U Uranium Np Neptunium Pu Plutonium Am Americium Cm Curium Bk Berkelium Cf Californium ' +
  'Es Einsteinium Fm Fermium Md Mendelevium No Nobelium Lr Lawrencium Rf Rutherfordium Db Dubnium Sg Seaborgium Bh Bohrium ' +
  'Hs Hassium Mt Meitnerium Ds Darmstadtium Rg Roentgenium Cn Copernicium Nh Nihonium Fl Flerovium Mc Moscovium Lv Livermorium ' +
  'Ts Tennessine Og Oganesson').split(' ');
var scMdSymbols = {}, scMdNames = {};
var scMdSpellings = { aluminium: 'aluminum', sulphur: 'sulfur', caesium: 'cesium' };
var scMdFiller = /^(and|or|the|a|an|of|is|are|it|its|has|have|in|with|contains?|made|atoms?|elements?|plus|also|then|amount|amounts)$/;
var scMdRuleNames = { exact: 'exact answer', elements: 'elements', elementword: 'element word' };
function scMdIsSymbol(s) { return Object.prototype.hasOwnProperty.call(scMdSymbols, s); }
function scMdSquish(s) {
  return String(s == null ? '' : s).replace(/[₀-₉]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); })
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)); })
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
}
function scMdElementName(w) {
  w = String(w || '').toLowerCase();
  w = scMdSpellings[w] || w;
  return Object.prototype.hasOwnProperty.call(scMdNames, w) ? w : '';
}
function scMdRuleRead(item, row, rule) {
  var name = scMdRuleNames[rule];
  var keys = row.cells(/^idea (\d+) key words/).map(function (c) { return c.value; }).filter(String);
  var hint = row.cell(/^idea 1 hint/).replace(/^\[[^\]]{1,40}\]\s*/, '');
  if (hint) item.ruleHint = hint.slice(0, 1000);
  item.ideas = [];
  if (item.mis.length) { row.problem('this is an ' + name + ' question, so its Misconception key words are ignored.'); item.mis = []; }
  if (item.minSentences) { row.problem('this is an ' + name + ' question, so its Minimum sentences is ignored.'); delete item.minSentences; }
  if (rule === 'exact') {
    var ans = [];
    keys.forEach(function (k) { String(k).split(/\r?\n|;/).forEach(function (a) { a = scMdSquish(a); if (a && ans.indexOf(a) === -1) ans.push(a.slice(0, 200)); }); });
    item.exact = ans;
    if (!ans.length) row.problem('this is an exact answer with no answer yet, so every answer is red. Type the right answer, exactly, in Idea 1 key words.');
  } else if (rule === 'elements') {
    var names = [], bad = [];
    keys.forEach(function (k) {
      String(k).split(/[^A-Za-z]+/).forEach(function (w) {
        if (!w || scMdFiller.test(w.toLowerCase())) return;
        var nm = scMdElementName(w);
        if (!nm) { if (bad.indexOf(w) === -1) bad.push(w); return; }
        if (names.indexOf(nm) === -1) names.push(nm);
      });
    });
    item.elements = names;
    if (bad.length) row.problem('"' + bad.join('", "') + '" in its key words ' + (bad.length === 1 ? 'is not an element name, so it is' : 'are not element names, so they are') + ' left out. Type the element names, commas between (like carbon, oxygen).');
    if (!names.length) row.problem('this is an elements question with no elements yet, so every answer is red. Type the element names in Idea 1 key words, commas between (like carbon, oxygen).');
  } else {
    var mn = parseInt(keys[0], 10);
    item.minLetters = mn >= 1 && mn <= 20 ? mn : scMdWordMin;
    if (keys[0] && !(mn >= 1 && mn <= 20)) row.problem('this is an element word: its Idea 1 key words can only be the fewest letters a word needs (like 5), so it uses ' + scMdWordMin + '.');
    var two = [{ label: 'Your word', x: 0, y: 0, w: 0, h: 0 }, { label: 'In element symbols', x: 0, y: 0, w: 0, h: 0 }];
    if (item.boxes && item.boxes.length !== 2) { row.problem('this is an element word, which has exactly two boxes (the word, then its symbols), so its picture boxes are ignored.'); item.boxes = null; }
    if (!item.boxes && item.img) { row.problem('this is an element word, whose two boxes sit beside the question, so its picture is left out.'); delete item.img; delete item.imgCaption; }
    item.boxes = item.boxes || two;
  }
  return true;
}
function scMdExactGrade(item, answer) {
  var a = scMdSquish(answer), keys = item.exact || [];
  if (!a) return { status: 'blank', message: '' };
  for (var k = 0; k < keys.length; k++) if (a === keys[k]) return { status: 'correct', message: 'Exactly right!', frac: 1 };
  var low = a.toLowerCase();
  if (keys.some(function (x) { return x.toLowerCase() === low; })) return { status: 'incorrect', message: 'So close! Check your capital and lowercase letters: they have to match exactly.', frac: 0 };
  var noSp = low.replace(/\s/g, '');
  if (keys.some(function (x) { return x.toLowerCase().replace(/\s/g, '') === noSp; })) return { status: 'incorrect', message: 'So close! Check the spaces in your answer.', frac: 0 };
  return { status: 'incorrect', message: item.ruleHint || 'Not yet. Check each part of your answer and try again.', frac: 0 };
}
function scMdElementsGrade(item, answer) {
  var want = item.elements || [], raw = String(answer == null ? '' : answer).trim();
  if (!raw) return { status: 'blank', message: '' };
  var named = [], symbols = [], unknown = [];
  raw.split(/[^A-Za-z]+/).forEach(function (w) {
    if (!w) return;
    var nm = scMdElementName(w);
    if (nm) { if (named.indexOf(nm) === -1) named.push(nm); return; }
    if (scMdFiller.test(w.toLowerCase())) return;
    if (scMdIsSymbol(w)) { if (symbols.indexOf(w) === -1) symbols.push(w); return; }
    if (unknown.indexOf(w) === -1) unknown.push(w);
  });
  var right = named.filter(function (n) { return want.indexOf(n) !== -1; }), extra = named.length - right.length, tips = [];
  if (symbols.length) tips.push('Write the names of the elements, not their symbols (' + symbols.slice(0, 3).join(', ') + ').');
  if (unknown.length) tips.push('Check the spelling of: ' + unknown.slice(0, 3).join(', ') + '.');
  if (extra) tips.push(extra === 1 ? 'One element you listed isn\'t in it.' : extra + ' of the elements you listed aren\'t in it.');
  if (!want.length) return { status: 'incorrect', message: 'This question has no answer yet. Tell your teacher.', frac: 0 };
  var frac = right.length / want.length;
  if (right.length === want.length && !tips.length) return { status: 'correct', message: 'All ' + want.length + ' elements, nice work!', frac: 1 };
  if (right.length < want.length) tips.push(right.length ? 'You named ' + right.length + ' of the ' + want.length + ' elements.' : (item.ruleHint || 'Look at each capital letter in the formula: each one starts a new element.'));
  if (!right.length) return { status: 'incorrect', message: tips.join(' '), frac: 0 };
  if (right.length === want.length) frac = Math.min(frac, SC_HELD_CREDIT);
  return { status: 'partial', message: 'Good start! ' + tips.join(' '), frac: Math.round(frac * 1000) / 1000 };
}
function scMdElementSymbols(s) {
  var t = String(s == null ? '' : s).replace(/[\s\-–·.,]+/g, ''), out = [], bad = [];
  if (/[^A-Za-z]/.test(t)) return { list: null, bad: [], other: true };
  var lead = /^[a-z]+/.exec(t);
  if (lead) { bad.push(lead[0]); t = t.slice(lead[0].length); }
  (t.match(/[A-Z][a-z]*/g) || []).forEach(function (p) { if (scMdIsSymbol(p)) out.push(p); else bad.push(p); });
  return bad.length ? { list: null, bad: bad } : { list: out, bad: [] };
}
function scMdElementWordGrade(item, answer) {
  var parts = scMdSplitBoxes(answer, 2), word = parts[0].replace(/\s+/g, ''), sym = parts[1], min = item.minLetters || scMdWordMin;
  if (!word && !sym) return { status: 'blank', message: '', parts: ['blank', 'blank'] };
  var marks = ['blank', 'blank'], tips = [];
  if (word) {
    var wordOk = /^[A-Za-z]+$/.test(word) && word.length >= min;
    marks[0] = wordOk ? 'correct' : 'incorrect';
    if (!wordOk) tips.push(/[^A-Za-z]/.test(word) ? 'Your word should be letters only.' : 'Your word needs at least ' + min + ' letters ("' + word + '" has ' + word.length + ').');
  } else tips.push('Type your word in the first box.');
  var sp = sym ? scMdElementSymbols(sym) : null;
  if (sp && !sp.list) {
    marks[1] = 'incorrect';
    tips.push(sp.other ? 'Use only element symbols in the second box (letters, no numbers).' :
      (sp.bad.length === 1 ? '"' + sp.bad[0] + '" isn\'t an element symbol.' : 'These aren\'t element symbols: ' + sp.bad.slice(0, 3).join(', ') + '.') +
      ' Each symbol starts with a capital letter, like C or Ba.');
  } else if (sp) {
    var spelled = sp.list.join('').toLowerCase();
    if (word && spelled !== word.toLowerCase()) { marks[1] = 'incorrect'; tips.push('Your symbols spell "' + spelled + '", but your word is "' + word.toLowerCase() + '".'); }
    else marks[1] = 'correct';
  } else tips.push('Spell your word with element symbols in the second box.');
  var score = (marks[0] === 'correct' ? 1 : 0) + (marks[1] === 'correct' ? 1 : 0);
  if (score === 2) return { status: 'correct', message: 'Nice! ' + word.toLowerCase() + ' = ' + sp.list.join('') + ', all real element symbols.', parts: marks, frac: 1 };
  if (!score) return { status: 'incorrect', message: tips.join(' '), parts: marks, frac: 0 };
  return { status: 'partial', message: 'Good start! ' + tips.join(' '), parts: marks, frac: 0.5 };
}
function scMdHelpersFrom(s, w) {
  var out = { starters: [], words: [], wrong: [], warnings: [] };
  function add(list, x, max) { x = String(x).replace(/\s+/g, ' ').trim().slice(0, max); if (x && list.indexOf(x) === -1) list.push(x); return x; }
  String(s == null ? '' : s).split(/\r?\n|\|/).forEach(function (x) { add(out.starters, x, 160); });
  String(w == null ? '' : w).split(/,|\r?\n/).forEach(function (x) {
    var bad = /^\s*!/.test(x), t = add(out.words, String(x).replace(/^\s*!+/, ''), 40);
    if (bad && t && out.wrong.indexOf(t) === -1) out.wrong.push(t);
  });
  if (out.starters.length > scMdMaxStarters) { out.warnings.push('only the first ' + scMdMaxStarters + ' sentence starters show.'); out.starters.length = scMdMaxStarters; }
  if (out.words.length > scMdMaxWords) { out.warnings.push('only the first ' + scMdMaxWords + ' words of the word bank show.'); out.words.length = scMdMaxWords; }
  out.wrong = out.wrong.filter(function (x) { return out.words.indexOf(x) !== -1; });
  if (out.words.length && out.wrong.length === out.words.length) out.warnings.push('every word in the word bank is marked wrong with a !, so no word in it is right.');
  return out;
}
function scMdHelpersFit(item) { return item.kind === 'typed' || item.kind === 'short' || item.kind === 'mixed'; }
function scMdPad(s) { return ' ' + String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9%\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; }
function scMdBankUse(item, answer) {
  var v = scMdPad(answer), used = 0, wrong = 0;
  var bad = (item.wrongWords || []).map(scMdPad);
  (item.words || []).map(scMdPad).filter(function (p) { return p.trim().length >= 2; })
    .sort(function (a, b) { return b.length - a.length; })
    .forEach(function (p) {
      var hit = false, at;
      while ((at = v.indexOf(p)) !== -1) { hit = true; v = v.slice(0, at) + ' | ' + v.slice(at + p.length); }
      if (hit) { used++; if (bad.indexOf(p) !== -1) wrong++; }
    });
  return { used: used, wrong: wrong, own: v.split(' ').filter(function (x) { return /[a-z0-9]/.test(x); }).length };
}
function scMdHelperRule(item, answer, res) {
  if (!res || res.status === 'blank' || !(item.starters || item.words) || !scMdHelpersFit(item)) return res;
  if (item.kind === 'mixed') return scHpMixed(item, answer, res);
  var raw = String(answer == null ? '' : answer), tips = [];
  if (item.starters && /_{2,}/.test(raw)) tips.push('Type over the ___ blank from your sentence starter.');
  if (item.words) {
    var u = scMdBankUse(item, raw);
    if (u.wrong) tips.push('A word you used from the word bank doesn\'t fit here (some of its words are wrong on purpose). Find it and fix it.');
    if (item.kind === 'typed' && u.used >= 2 && u.own < u.used + 2) tips.push('Use the word bank words in your own complete sentences: clicking words isn\'t enough.');
  }
  if (!tips.length) return res;
  var out = {};
  Object.keys(res).forEach(function (k) { out[k] = res[k]; });
  if (typeof res.frac === 'number') out.frac = Math.min(res.frac, SC_HELD_CREDIT);
  if (res.status === 'correct') { out.status = 'partial'; out.message = 'Almost! ' + tips.join(' '); }
  else out.message = (res.message ? String(res.message).trim() + ' ' : '') + tips.join(' ');
  return out;
}
function scMdSection(r) {
  var out = {}, pic = r.cell(/^section picture(?!\s*caption)/);
  var b = scMdButton(r, /^section button text/, /^section button link/, 'Open the simulation', 'section');
  if (b) out.links = [b];
  if (pic) {
    var p = scMdImageUrl(pic);
    if (p) { out.img = p; var cap = r.cell(/^section picture caption/); if (cap) out.imgCaption = cap.slice(0, 300); }
    else r.problem('the section picture must be a Google Drive share link or an https:// picture address, so it is left out.');
  }
  return Object.keys(out).length ? out : null;
}
function scMdRead(item, row, sectionRow) {
  if (sectionRow && !sectionRow.scMdRead) {
    sectionRow.scMdRead = true;
    var sec = scMdSection(sectionRow);
    if (sec) item.secMedia = sec;
  }
  if (row !== sectionRow && row.cell(/^section picture(?!\s*caption)/)) row.problem('a Section picture only shows on a row that also has a Section title (it goes right under that blue strip), so it is left out.');
  var pic = row.cell(/^picture(?!\s*caption)/);
  if (pic) {
    var p = scMdImageUrl(pic);
    if (p) {
      item.img = p; var cap = row.cell(/^picture caption/); if (cap) item.imgCaption = cap.slice(0, 300);
      var at = String(row.cell(/^picture place/) || '').trim().toLowerCase();
      if (at === 'above' || at === 'below' || at === 'right') item.imgAt = at;
    }
    else row.problem('the picture must be a Google Drive share link or an https:// picture address, so it is left out.');
  }
  var b = scMdButton(row, /^question button text/, /^question button link/, 'Open link', 'question');
  if (b) item.links = [b];
  var bx = row.cell(/^boxes on picture/);
  if (bx) {
    var pb = scMdParseBoxes(bx);
    pb.warnings.forEach(function (w) { row.problem(w); });
    if (pb.boxes.length) {
      if (item.kind === 'typed' || item.kind === 'boxes') {
        item.kind = 'boxes';
        item.type = 'long';
        item.boxes = pb.boxes;
        var ru = String(row.cell(/^box rules/) || '').trim() ? scMdParseRules(row.cell(/^box rules/)) : null;
        if (ru && (ru.any || ru.empty || ru.bad.length)) { item.boxRules = ru; scMdRuleProblems(item).forEach(function (w) { row.problem(w); }); }
        else if (item.ideas.length !== pb.boxes.length) row.problem('this question has ' + pb.boxes.length + ' boxes on the picture but ' + item.ideas.length + ' ideas with key words. Box 1 uses Idea 1, box 2 uses Idea 2, and so on, so these should match.');
        if (item.mis.length) { row.problem('misconceptions only check typed answers (not picture boxes), so this question\'s are ignored.'); item.mis = []; }
      } else if (item.kind === 'elementword' || item.kind === 'labeldrag') item.boxes = pb.boxes;
      else row.problem('picture boxes only work on typed answers (Answer type blank) and element word questions, so this question\'s are ignored.');
    }
  }
  if (/^(x|yes|y|true)$/i.test(String(row.cell(/^grade by hand/) || '').trim())) item.byHand = true;
  var st = row.cell(/^sentence starters/), wb = row.cell(/^word bank/);
  if (/^\s*none\s*\.?\s*$/i.test(st)) { st = ''; if (scMdHelpersFit(item)) item.noStarters = true; }
  if (st || wb) {
    if (scMdHelpersFit(item)) {
      var hp = scMdHelpersFrom(st, wb);
      if (hp.starters.length) item.starters = hp.starters;
      if (hp.words.length) item.words = hp.words;
      if (hp.wrong.length) item.wrongWords = hp.wrong;
      hp.warnings.forEach(function (w) { row.problem(w); });
    } else row.problem('this question has Sentence starters or a Word bank, but they only show on questions students write an answer to, so they are ignored.');
  }
}
function scMdPub(item, out) {
  if (item.img && item.kind !== 'boxes' && item.kind !== 'elementword') { out.img = item.img; if (item.imgCaption) out.imgCaption = item.imgCaption; if (item.imgAt) out.imgAt = item.imgAt; }
  if (item.links) out.links = item.links;
  if (item.secMedia) out.secMedia = item.secMedia;
  if (scMdHelpersFit(item)) {
    if (item.starters && item.starters.length) { out.starters = item.starters; if (item.startLong) out.startLong = true; }
    if (item.words && item.words.length) { out.words = item.words; if (item.wrongWords && item.wrongWords.length) out.wordTrap = true; }
  }
}
var SC_RL_FULL_NOTE = 'Your teacher gave this answer full credit.';
function scRlText(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function scRlName(s) { return scRlText(s).toLowerCase(); }
function scRlPeriodKey(p) { var m = /\d+/.exec(String(p == null ? '' : p)); return m ? String(Number(m[0])) : String(p == null ? '' : p).trim().toLowerCase(); }
function scRlHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function scRlRandom(seed) {
  var a = scRlHash(seed) || 1;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function scRlShuffle(items, seed) {
  var out = [], run = [];
  var flush = function () {
    if (!run.length) return;
    var rnd = scRlRandom(seed + '|order|' + run[0].id);
    for (var k = run.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), x = run[k]; run[k] = run[j]; run[j] = x; }
    out = out.concat(run);
    run = [];
  };
  var cur = '';
  items.forEach(function (it, i) { var s = it.section || cur; if (i && s !== cur) flush(); cur = s; run.push(s === (it.section || '') ? it : Object.assign({}, it, { section: s })); });
  flush();
  return scTbAfter(out);
}
function scRlCredited(item, answer, rec) {
  if (!rec || !(item.fullAll || (item.full && item.full.length))) return false;
  var text = scRlText(scAnswerText(item, answer));
  if (!text) return false;
  if (item.fullAll) return true;
  var name = scRlName(rec.name), per = scRlPeriodKey(rec.period);
  return item.full.some(function (e) { return (e.c ? e.c === String(rec.code).replace(/~2$/, '') : e.n === name && (!e.p || e.p === per)) && e.a === text; });
}
function scRlFullResult(res) {
  var out = {};
  Object.keys(res || {}).forEach(function (k) { out[k] = res[k]; });
  out.status = 'correct';
  out.frac = 1;
  out.credit = 1;
  out.flags = [];
  out.full = true;
  out.message = SC_RL_FULL_NOTE + ' If you change it, it gets checked against the answer key again.';
  return out;
}
var SC_ST_GAME = 'https://sim-library-87y.pages.dev/atom-challenge/';
var SC_ST_GOAL = 4, SC_ST_LEVELS = 12, SC_ST_TOP = 10;
function scStUrl(u) {
  u = String(u || '').trim();
  if (!u) return SC_ST_GAME;
  var w = /^https:\/\/physical-science-8\.pages\.dev\/sims\/([a-z0-9-]+)\/?(?:[?#].*)?$/i.exec(u);
  if (w) return 'https://sim-library-87y.pages.dev/' + w[1].toLowerCase() + '/';
  if (/^https:\/\/([a-z0-9-]+\.)+pages\.dev(?::\d+)?(?:[\/?#][^\s"'<>\\]*)?$/i.test(u)) return u;
  return /^http:\/\/(localhost|127\.0\.0\.1)(?::\d+)?\/[^\s"'<>\\]*$/i.test(u) ? u : '';
}
function scStParse(answer) {
  var out = [], re = /level\s*(\d{1,2})\s*:\s*(\d+(?:\.\d+)?)\s*star/gi, m;
  while ((m = re.exec(String(answer || ''))) !== null) {
    var n = +m[1];
    if (n >= 1 && n <= SC_ST_LEVELS) out[n - 1] = Math.max(out[n - 1] || 0, Math.max(0, Math.min(5, Math.floor(+m[2] * 2) / 2)));
  }
  for (var i = 0; i < out.length; i++) if (out[i] == null) out[i] = 0;
  return out;
}
function scStScore(answer) {
  var m = /best\s*score\s*:\s*(\d{1,8})/i.exec(String(answer || ''));
  return m ? Math.min(99999999, +m[1]) : 0;
}
function scStText(list, score) {
  var t = list.map(function (s, i) { return 'Level ' + (i + 1) + ': ' + s + (s === 1 ? ' star' : ' stars'); }).join(' | ');
  return score > 0 ? (t ? t + ' | ' : '') + 'Best score: ' + Math.round(score) : t;
}
function scStMerge(before, after) {
  var a = scStParse(before), b = scStParse(after), n = Math.max(a.length, b.length), out = [], score = Math.max(scStScore(before), scStScore(after));
  for (var i = 0; i < n; i++) out.push(Math.max(a[i] || 0, b[i] || 0));
  return n || score ? scStText(out, score) : '';
}
function scStGrade(item, answer) {
  var s = scStParse(answer);
  if (!s.length) return { status: 'blank', message: '', frac: 0 };
  var sum = 0, goal = 0;
  s.forEach(function (x) { sum += x; if (x >= SC_ST_GOAL) goal++; });
  var frac = Math.round(sum / (5 * s.length) * 1000) / 1000;
  if (goal === s.length) return { status: 'correct', frac: frac, message: '4 stars or more on every level. Great work!' + (frac < 1 ? ' More stars on any level raise your grade.' : '') };
  if (sum > 0) return { status: 'partial', frac: frac, message: goal + ' of ' + s.length + ' levels have 4 stars. Only your best on each level counts.' };
  return { status: 'incorrect', frac: 0, message: 'No stars yet. Play Level 1 in the game.' };
}
var SC_TB_ROWS = 60, SC_TB_COLS = 16, SC_TB_CELL = 40;
var SC_TB_BOX = 20;
var SC_TB_BOXES = SC_TB_ROWS * SC_TB_COLS;
function scTbConfig(text) {
  var t;
  try { t = JSON.parse(String(text || '').replace(/[\u201c\u201d]/g, '"')); } catch (e) { t = null; }
  if (!t || typeof t !== 'object') return { error: text ? 'its Table config can\'t be read' : 'its table isn\'t set up yet' };
  if (t.lab && typeof t.lab === 'object') { var lab = scTbLab(t.lab); if (lab.table && t.noGraph === true) lab.table.noGraph = true; return lab; }
  if (t.graph && typeof t.graph === 'object') return scTbGraph(t.graph);
  if (!Array.isArray(t.cols) || !t.cols.length || !Array.isArray(t.rows) || !t.rows.length) return { error: 'its table needs headings and at least one row' };
  if (t.cols.length > SC_TB_COLS) return { error: 'its table has more than ' + SC_TB_COLS + ' columns' };
  var cols = t.cols.map(function (x) { return String(x == null ? '' : x).slice(0, SC_TB_CELL); }), n = cols.length, inputs = 0;
  var rows = t.rows.slice(0, SC_TB_ROWS).map(function (row) {
    var out = [];
    for (var k = 0; k < n; k++) {
      var v = Array.isArray(row) ? row[k] : null;
      if (v === null || v === undefined || v === '') { out.push(null); inputs++; }
      else out.push(typeof v === 'number' ? v : String(v).slice(0, SC_TB_CELL));
    }
    return out;
  });
  if (!inputs) return { error: 'its table has no boxes for students to fill in. Click a cell to make it a student box' };
  var table = { cols: cols, rows: rows, inputs: inputs };
  if (t.pairs === true && n >= 4 && n % 2 === 0) table.pairs = true;
  if (t.origin === true) table.origin = true;
  if (t.noGraph === true || n < 2) table.noGraph = true;
  if (t.calc && typeof t.calc === 'object' && Object.keys(t.calc).length) {
    var c = scTbCalc(t.calc, n);
    if (c.error) return c;
    table.calc = c.calc;
  }
  return { table: table };
}
var SC_TB_CALC = ['blocks', 'mass', 'length', 'width', 'height', 'volume', 'density'];
function scTbCalc(c, nCols) {
  var out = {}, math = 0;
  for (var i = 0; i < SC_TB_CALC.length; i++) {
    var k = SC_TB_CALC[i];
    if (c[k] == null) continue;
    var v = Math.round(Number(c[k]));
    if (!(v >= 0 && v < nCols)) return { error: 'its density check uses a column that isn\'t there (' + k + ')' };
    out[k] = v;
  }
  if (Array.isArray(c.edge) && c.edge.length) {
    var e = c.edge.map(Number).filter(function (x) { return isFinite(x) && x > 0; });
    if (e.length) out.edge = [Math.min.apply(null, e), Math.max.apply(null, e)];
  }
  for (var key in c) {
    var mk = /^col\s*(\d+)$/i.exec(key);
    if (!mk) continue;
    var col = Number(mk[1]), f = scTbFormula(c[key], nCols);
    if (!(col < nCols)) return { error: 'its math is on a column that isn\'t there (column ' + (col + 1) + ')' };
    if (f.error) return { error: 'the math of column ' + (col + 1) + ' isn\'t finished (' + f.error + ')' };
    if (f.cols.indexOf(col) !== -1) return { error: 'the math of column ' + (col + 1) + ' uses its own column' };
    out['col' + col] = f.text;
    math++;
  }
  if (out.volume == null && out.density == null && !out.edge && !math) return { error: 'its math check has nothing to check yet' };
  return { calc: out };
}
function scTbFormula(text, nCols) {
  var src = String(text == null ? '' : text), toks = [], re = /\s*(col\s*\d+|\d+(?:\.\d+)?|\.\d+|[-+*\/()x\u00d7\u00f7])/gi, m, at = 0;
  while (at < src.length && (m = re.exec(src)) && m.index === at) { toks.push(m[1].toLowerCase().replace(/\s+/g, '')); at = re.lastIndex; }
  if (src.slice(at).trim() || !toks.length) return { error: 'pick columns, numbers and + - x or \u00f7' };
  var k = 0, cols = [];
  function expr() { var a = term(); while (toks[k] === '+' || toks[k] === '-') { var op = toks[k++]; a = { op: op, a: a, b: term() }; } return a; }
  function term() { var a = factor(); while (/^[*\/x\u00d7\u00f7]$/.test(toks[k] || '')) { var op = /[\/\u00f7]/.test(toks[k++]) ? '/' : '*'; a = { op: op, a: a, b: factor() }; } return a; }
  function factor() {
    var t = toks[k++];
    if (t === '-') return { neg: factor() };
    if (t === '(') { var e = expr(); if (toks[k++] !== ')') throw new Error('a ( has no )'); return e; }
    if (/^col\d+$/.test(t || '')) { var n = Number(t.slice(3)); if (!(n < nCols)) throw new Error('column ' + (n + 1) + ' isn\'t in the table'); if (cols.indexOf(n) === -1) cols.push(n); return { c: n }; }
    if (/^(\d+(\.\d+)?|\.\d+)$/.test(t || '')) return { n: Number(t) };
    throw new Error(t ? '"' + t + '" is in the wrong place' : 'it ends too soon');
  }
  try { var ast = expr(); if (k < toks.length) throw new Error('"' + toks[k] + '" is in the wrong place'); }
  catch (e) { return { error: e.message }; }
  if (!cols.length) return { error: 'it needs at least one column' };
  return { ast: ast, cols: cols, text: scTbSay(ast) };
}
function scTbSay(n, words, names) {
  var W = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by' };
  if (n.c != null) return words ? names[n.c] : 'col' + n.c;
  if (n.n != null) return String(n.n);
  if (n.neg) return '-' + scTbSay(n.neg, words, names);
  function side(x, right) {
    var t = scTbSay(x, words, names), low = x.op === '+' || x.op === '-';
    return x.op && (low && (n.op === '*' || n.op === '/' || (right && n.op === '-')) || (right && x.op === '/' && n.op === '/')) ? '(' + t + ')' : t;
  }
  return side(n.a, false) + ' ' + (words ? W[n.op] : n.op) + ' ' + side(n.b, true);
}
function scTbEval(n, val) {
  if (n.n != null) return n.n;
  if (n.c != null) { var v = val(n.c); return v === null || isNaN(v) ? null : v; }
  if (n.neg) { var x = scTbEval(n.neg, val); return x === null ? null : -x; }
  var a = scTbEval(n.a, val), b = scTbEval(n.b, val);
  if (a === null || b === null) return null;
  return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : b === 0 ? null : a / b;
}
function scTbLab(L) {
  var text = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); };
  var surfaces = (Array.isArray(L.surfaces) ? L.surfaces : []).map(function (s) { return text(s, 30); }).filter(String).slice(0, 6);
  var distances = (Array.isArray(L.distances) ? L.distances : []).map(Number).filter(function (d) { return isFinite(d) && d > 0 && d < 100000; }).slice(0, 6);
  var tests = Math.round(Number(L.tests)), unit = text(L.unit == null ? 'cm' : L.unit, 10) || 'cm';
  if (!(tests >= 1 && tests <= 5)) tests = 3;
  var control = L.control === false ? '' : text(L.control == null ? 'Ramp only (control)' : L.control, 40);
  if (!surfaces.length) return { error: 'its trials table needs at least one surface (or thing to test)' };
  if (!distances.length) return { error: 'its trials table needs at least one distance (a number)' };
  var cols = ['Surface', 'Distance (' + unit + ')'], rows = [], inputs = 0, k;
  for (k = 1; k <= tests; k++) cols.push('Test ' + k + ' (s)');
  var blanks = function () { var b = []; for (var j = 0; j < tests; j++) b.push(null); return b; };
  if (control) { rows.push([control, ''].concat(blanks())); inputs += tests; }
  surfaces.forEach(function (s) { distances.forEach(function (d) { rows.push([s, d].concat(blanks())); inputs += tests; }); });
  return { table: { cols: cols, rows: rows, inputs: inputs, lab: { surfaces: surfaces, distances: distances, tests: tests, unit: unit, control: control } } };
}
function scTbGraph(G) {
  var lines = (Array.isArray(G.lines) ? G.lines : []).slice(0, 8).map(function (L) {
    L = L && typeof L === 'object' ? L : {};
    var o = { name: String(L.name == null ? '' : L.name).trim().slice(0, 40), from: String(L.from == null ? '' : L.from).trim().slice(0, 20), top: L.top === true };
    if (L.col != null && L.xcol != null) { o.col = Math.round(Number(L.col)); o.xcol = Math.round(Number(L.xcol)); }
    else o.x = (Array.isArray(L.x) ? L.x : []).slice(0, 40).map(function (v) { return v === '' || v === null ? NaN : Number(v); });
    if (/^#[0-9a-f]{6}$/i.test(String(L.color || ''))) o.color = String(L.color).toLowerCase();
    return o;
  });
  if (!lines.length) return { error: 'its graph has no lines yet' };
  for (var k = 0; k < lines.length; k++) {
    if (!lines[k].from) return { error: 'line ' + (k + 1) + ' of the graph has no question picked to take its numbers from' };
    if (lines[k].x) {
      if (lines.length > 4) return { error: 'a graph of numbers typed in boxes can have 4 lines at most' };
      if (!lines[k].x.length || lines[k].x.some(function (v) { return !isFinite(v); })) return { error: 'line ' + (k + 1) + ' of the graph needs the numbers along the bottom (one for each box)' };
    } else if (!(lines[k].col >= 0 && lines[k].xcol >= 0)) return { error: 'line ' + (k + 1) + ' of the graph needs its two columns picked' };
  }
  if (lines.every(function (L) { return L.top; })) lines.forEach(function (L) { L.top = false; });
  var g = { lines: lines };
  if (G.origin === false) g.origin = false;
  if (G.labels === false) g.labels = false;
  else if (G.title === true) g.title = true;
  return { graph: g };
}
function scTbHasTop(item) { return item.graph.lines.some(function (L) { return L.top; }); }
function scTbLabels(item) {
  if (item.graph) {
    if (item.graph.labels === false) return [];
    var top = scTbHasTop(item), out = [['x', top ? 'Label the bottom axis (the numbers along the bottom).' : 'Label the x-axis (along the bottom).'], ['y', 'Label the y-axis (up the side).']];
    if (top) out.push(['x2', 'Label the top axis (the numbers along the top).']);
    if (item.graph.title) out.push(['t', 'Give your graph a title.']);
    return out;
  }
  return item.table.noGraph ? [] : [['t', 'Give your graph a title.'], ['x', 'Label the x-axis (along the bottom).'], ['y', 'Label the y-axis (up the side).']];
}
function scTbRead(item, row) {
  var what = { table: 'data table', trials: 'trials table', graph: 'graph' }[item.kind], c = scTbConfig(row.cell(/^table config/));
  item.ideas = []; item.mis = [];
  delete item.example; delete item.wrong; delete item.minSentences;
  if (c.error) { row.problem('it is a ' + what + ' question and ' + c.error + ', so students don\'t see it yet.'); return false; }
  item.kind = c.graph ? 'graph' : c.table.lab ? 'trials' : 'table';
  item.type = item.kind;
  if (c.graph) item.graph = c.graph; else item.table = c.table;
  if (c.graph && c.graph.labels === false) {
    item.kind = 'note'; item.type = 'note';
    return true;
  }
  item.labels = scTbLabels(item).map(function (L, k) {
    var keys = row.cell(new RegExp('^idea ' + (k + 1) + ' key words')), hint = row.cell(new RegExp('^idea ' + (k + 1) + ' hint')).replace(/^\[[^\]]{1,40}\]\s*/, '').slice(0, 600);
    return { k: L[0], keys: keys, groups: scParseKeys(keys), hint: hint, say: hint || L[1] };
  });
  var ex = row.cell(/^explanation/), mf = row.cell(/^feedback if missed/);
  if (ex) item.explain = ex.slice(0, 1000);
  if (mf) item.missFb = mf.slice(0, 1000);
  return true;
}
function scTbAfter(list) {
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
function scTbIsNumber(s) { return /^-?(\d+\.?\d*|\.\d+)$/.test(String(s).replace(/,/g, '')); }
function scTbNum(s) { s = String(s == null ? '' : s).replace(/,/g, '').trim(); return s === '' ? null : scTbIsNumber(s) ? Number(s) : NaN; }
function scTbWords(s, n) { return String(s == null || typeof s === 'object' ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n).replace(/[\ud800-\udbff]$/, '').trim(); }
function scTbAnswer(item, answer, more) {
  var a = answer, n = item.table ? item.table.inputs : 0;
  if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } }
  if (Array.isArray(a)) {
    var old = a, v = [];
    if (item.table) item.table.rows.forEach(function (row, r) { row.forEach(function (c, k) { if (c === null) v.push(k === 1 && old[r] != null ? old[r] : ''); }); });
    a = { v: v };
  }
  a = a && typeof a === 'object' ? a : {};
  var vals = (Array.isArray(a.v) ? a.v : []).slice(0, more ? SC_TB_BOXES : n).map(function (x) { return scTbWords(x, SC_TB_BOX).replace(/\u2212/g, '-'); });
  while (vals.length < n) vals.push('');
  while (vals.length > n && !vals[vals.length - 1]) vals.pop();
  return { v: vals, t: scTbWords(a.t, 120), x: scTbWords(a.x, 80), y: scTbWords(a.y, 80), x2: scTbWords(a.x2, 80) };
}
function scTbClean(item, value) {
  if (value == null || value === '') return '';
  var a = scTbAnswer(item, value, true), out;
  if (item.graph) {
    if (!a.x && !a.y && !a.x2 && !a.t) return '';
    out = { x: a.x, y: a.y };
    if (item.graph.title) out.t = a.t;
    if (scTbHasTop(item)) out.x2 = a.x2;
    return JSON.stringify(out);
  }
  if (!a.t && !a.x && !a.y && !a.v.some(String)) return '';
  return JSON.stringify({ v: a.v, t: a.t, x: a.x, y: a.y });
}
function scTbClose(given, truth) { var d = Math.abs(given - truth), a = Math.abs(truth); return d <= a * 0.02 || d <= 0.05 ? 'ok' : d <= a * 0.08 ? 'close' : 'bad'; }
function scTbMathClose(given, want) { var d = Math.abs(given - want), a = Math.abs(want); return d <= 0.0501 || d <= a * 0.005 ? 'ok' : d <= 0.1501 || d <= a * 0.03 ? 'close' : 'bad'; }
function scTbColName(h) { var s = String(h == null ? '' : h).replace(/\s*\([^)]*\)\s*$/, '').trim(); return s || 'that column'; }
function scTbCells(T, vals) {
  var C = T.calc, cells = [], tips = [], at = 0;
  var density = SC_TB_CALC.concat(['edge']).some(function (k) { return C[k] != null; });
  var math = Object.keys(C).filter(function (k) { return /^col\d+$/.test(k); }).map(function (k) { var f = scTbFormula(C[k], T.cols.length); return f.error ? null : { col: Number(k.slice(3)), f: f }; }).filter(Boolean);
  var names = T.cols.map(scTbColName);
  T.rows.forEach(function (row, r) {
    var box = {}, k;
    for (k = 0; k < row.length; k++) if (row[k] === null) box[k] = at++;
    var val = function (col) { if (col == null) return null; if (box.hasOwnProperty(col)) return scTbNum(vals[box[col]]); return row[col] == null ? null : typeof row[col] === 'number' ? row[col] : scTbNum(row[col]); };
    var set = function (col, st, tip) { if (col == null || !box.hasOwnProperty(col)) return; cells[box[col]] = st; if (tip && tips.length < 3) tips.push(name + ': ' + tip); };
    var nBlocks = C.blocks != null ? Number(row[C.blocks]) : r + 1;
    if (!(nBlocks > 0)) nBlocks = r + 1;
    var unit0 = (/\(([^)]{1,12})\)\s*$/.exec(String(T.cols[0] || '')) || [])[1] || '';
    var name = row[0] != null && String(row[0]).trim() !== '' ? typeof row[0] === 'number' ? density ? row[0] + (row[0] === 1 ? ' block' : ' blocks') : unit0 ? row[0] + ' ' + unit0 : names[0] + ' ' + row[0] : String(row[0]) : 'Row ' + (r + 1);
    Object.keys(box).forEach(function (col) { var v = scTbNum(vals[box[col]]); cells[box[col]] = v === null ? 'blank' : isNaN(v) ? 'bad' : 'ok'; if (v !== null && isNaN(v) && tips.length < 3) tips.push(name + ': use numbers only, like 12.4, with no units.'); });
    var m = val(C.mass), L = val(C.length), W = val(C.width), H = val(C.height), V = val(C.volume), D = val(C.density);
    var has = function (x) { return x !== null && !isNaN(x); };
    if (C.mass != null && has(m) && !(m > 0)) set(C.mass, 'bad', 'the mass from the scale should be more than 0 g.');
    if (C.edge) {
      var lo = C.edge[0], hi = C.edge[1];
      [['length', L], ['width', W]].forEach(function (p) { if (has(p[1]) && (p[1] < lo - 0.05 || p[1] > hi + 0.05)) set(C[p[0]], 'bad', 'measure the ' + p[0] + ' again, in centimeters, from the 0 mark of the ruler.'); });
      if (has(H) && (H < nBlocks * lo - 0.1 || H > nBlocks * hi + 0.1)) set(C.height, 'bad', nBlocks === 1 ? 'measure the height again, in centimeters, from the 0 mark of the ruler.' : 'measure the whole stack again. ' + nBlocks + ' blocks should be about ' + nBlocks + ' times as tall as 1 block.');
    }
    var dims = L > 0 && W > 0 && H > 0, lwh = dims ? L * W * H : null;
    if (C.volume != null && has(V)) {
      if (!dims) set(C.volume, 'bad', 'type the length, width and height first, then multiply them.');
      else {
        var cv = scTbClose(V, lwh);
        if (cv === 'ok') set(C.volume, 'ok');
        else if (cv === 'close') set(C.volume, 'close', 'your volume is close. Check your rounding.');
        else if (scTbClose(V, L + W + H) === 'ok') set(C.volume, 'bad', 'it looks like you added. Volume = length \u00d7 width \u00d7 height.');
        else set(C.volume, 'bad', 'volume = length \u00d7 width \u00d7 height. Multiply your three measurements again.');
      }
    }
    if (C.density != null && has(D)) {
      var vol = V > 0 ? V : lwh;
      if (!(m > 0)) set(C.density, 'bad', 'type the mass first, then divide it by the volume.');
      else if (!(vol > 0)) set(C.density, 'bad', 'find the volume first, then divide the mass by it.');
      else {
        var cd = scTbClose(D, m / vol);
        if (cd !== 'ok' && lwh) { var c2 = scTbClose(D, m / lwh); if (c2 === 'ok' || (c2 === 'close' && cd === 'bad')) cd = c2; }
        if (cd === 'ok') set(C.density, 'ok');
        else if (cd === 'close') set(C.density, 'close', 'your density is close. Check your rounding.');
        else if (scTbClose(D, vol / m) === 'ok') set(C.density, 'bad', 'it looks like you divided volume by mass. Density = mass \u00f7 volume.');
        else if (scTbClose(D, m * vol) === 'ok') set(C.density, 'bad', 'it looks like you multiplied. Density = mass \u00f7 volume.');
        else set(C.density, 'bad', 'density = mass \u00f7 volume. Divide your mass by your volume again.');
      }
    }
    math.forEach(function (M) {
      var given = val(M.col);
      if (!has(given) || !box.hasOwnProperty(M.col)) return;
      var want = scTbEval(M.f.ast, val), say = scTbSay(M.f.ast, true, names), what = names[M.col];
      if (want === null) {
        var miss = M.f.cols.filter(function (k) { return !has(val(k)); }).map(function (k) { return names[k]; });
        return miss.length ? set(M.col, 'close', 'fill in ' + miss.join(' and ') + ' first, then find ' + what + '.') : set(M.col, 'close', 'you can\'t divide by 0. Check the numbers in this row.');
      }
      var cm = scTbMathClose(given, want), rule = what + ' = ' + say + (/\.$/.test(say) ? '' : '.');
      if (cm === 'ok') set(M.col, 'ok');
      else if (cm === 'close') set(M.col, 'close', what + ' is close but not quite right. ' + rule);
      else if (Math.abs(want) > 1e-9 && scTbMathClose(given, -want) === 'ok') set(M.col, 'bad', 'it looks like you subtracted the other way. ' + rule);
      else set(M.col, 'bad', rule + ' Do the math again with the numbers in this row.');
    });
  });
  return { cells: cells, tips: tips, allOk: cells.length > 0 && cells.every(function (c) { return c === 'ok'; }) };
}
function scTbGrade(item, answer) {
  var a = scTbAnswer(item, answer), T = item.table, L = item.labels || [], typed = a.v.filter(String).length;
  if (!typed && !L.some(function (x) { return a[x.k]; })) return { status: 'blank', message: '' };
  var marks = [], todo = [], score = 0, all = L.length + (T ? 1 : 0), frac = 0, start = '';
  if (T) {
    var filled = a.v.filter(scTbIsNumber).length, calc = T.calc ? scTbCells(T, a.v) : null, ok = filled === a.v.length && (!calc || calc.allOk);
    marks = calc ? calc.cells.map(function (c) { return c === 'ok' ? true : c === 'close' ? 'partial' : false; }) : a.v.map(function (v) { return scTbIsNumber(v); });
    if (ok) score++;
    else {
      if (filled < a.v.length) todo.push('Fill in a number for every box in the table (' + filled + ' of ' + a.v.length + ' done' + (typed > filled ? '. Use numbers only, like 2.5' : '') + ').');
      if (calc) {
        var good = calc.cells.filter(function (c) { return c === 'ok'; }).length;
        frac = good / calc.cells.length;
        start = good + ' of ' + calc.cells.length + ' boxes check out. ';
        if (calc.tips.length) todo.push('Check these boxes: ' + calc.tips.join(' '));
      }
    }
  }
  L.forEach(function (x) {
    var s = a[x.k], ok = !!s && (!x.groups.length || scGroupsMet(x.groups, scTokens(s), s, null));
    marks.push(ok);
    if (ok) score++; else todo.push(x.say);
  });
  frac = score === all ? 1 : (score + frac) / all;
  return { status: frac >= 1 ? 'correct' : frac > 0 ? 'partial' : 'incorrect', marks: marks, frac: frac,
    message: frac >= 1 ? T ? L.length ? 'Nice work: your table is complete and your graph is labeled!' : 'Nice work: every box in your table is right!' : 'Nice work: every part of your graph is labeled!' : start + (score && !start ? 'Good start! ' : '') + todo.join(' ') };
}
var SC_TB_NAMES = { t: 'Title', x: 'Bottom label', y: 'Side label', x2: 'Top label' };
function scTbText(item, answer) {
  if (!answer) return '';
  var a = scTbAnswer(item, answer), out = [], T = item.table, at = 0;
  if (T) T.rows.forEach(function (row, r) {
    var got = row.map(function (c) { return c === null ? a.v[at++] || '(blank)' : String(c).trim(); }).filter(String);
    out.push(got.join(', '));
  });
  (item.labels || []).forEach(function (x) { out.push(SC_TB_NAMES[x.k] + ': ' + (a[x.k] || '(blank)')); });
  return out.join(' | ');
}
function scTbRight(item) {
  var out = [], T = item.table, C = T && T.calc;
  if (C) {
    var names = T.cols.map(scTbColName);
    Object.keys(C).forEach(function (k) { if (/^col\d+$/.test(k)) { var f = scTbFormula(C[k], T.cols.length); if (!f.error) out.push(names[Number(k.slice(3))] + ' = ' + scTbSay(f.ast, true, names)); } });
    if (C.volume != null) out.push(names[C.volume] + ' = length \u00d7 width \u00d7 height');
    if (C.density != null) out.push(names[C.density] + ' = mass \u00f7 volume');
    if (C.edge) out.push('Each block is ' + (C.edge[0] === C.edge[1] ? C.edge[0] : C.edge[0] + ' to ' + C.edge[1]) + ' cm on a side');
  } else if (T) out.push('A number in every box');
  (item.labels || []).forEach(function (x) { out.push(SC_TB_NAMES[x.k] + ': ' + (x.groups.length ? 'needs ' + x.keys : 'any words')); });
  return out.join(' | ');
}
function scTbPub(item, out) {
  if (item.table) {
    var T = item.table, t = { cols: T.cols, rows: T.rows };
    ['pairs', 'origin', 'noGraph', 'lab'].forEach(function (k) { if (T[k]) t[k] = T[k]; });
    if (T.calc) t.math = true;
    out.table = t;
  }
  if (item.graph) out.graph = item.graph;
  if (item.show) out.show = item.show;
  if (item.srcs) out.srcs = item.srcs;
}
function scTbKind(types) {
  return { types: types, parts: true, read: scTbRead, clean: scTbClean, grade: scTbGrade, text: scTbText, rightOut: scTbRight, rightWords: scTbRight };
}
var SC_TS_TOOLS = ['Bookmark', 'Cross out', 'Highlighter', 'Line reader', 'Magnifier', 'Scratch pad', 'Zoom and contrast', 'Read aloud'];
var SC_TS_TOOLS_DEF = SC_TS_TOOLS.filter(function (t) { return t !== 'Read aloud'; });
var SC_TS_CALCS = ['None', 'Basic', 'Scientific'];
var SC_TS_KINDS = ['choice', 'truefalse', 'dropdown', 'short', 'typed', 'grid', 'boxes', 'draw', 'note', 'match', 'sort', 'dragwords', 'labeldrag', 'order', 'mixed',
  'table', 'trials', 'graph',
  'stars', 'upload', 'exact', 'elements', 'elementword'];
var SC_TS_NOTES = {
  notHere: 'This is an assessment. Reload the page to keep going.',
  notStarted: 'Press Start first. Reload the page to try again.',
  done: 'You already submitted this assessment.',
  closed: 'This assessment is closed.',
  timeUp: 'Time is up. Your assessment was submitted with the answers you saved.',
  paused: 'Your assessment is paused. Ask your teacher to let you back in.',
  password: 'That password isn\'t right. Check the board or ask your teacher.',
  noAgain: 'You have used all your tries on this assessment.',
  noCheck: 'This question can\'t be checked while you work.',
  checkBlank: 'Answer the question first, then press Check.',
  checksUsed: 'You have used all your checks on this question. You can still change your answer.',
  noFix: 'There is nothing to correct right now.',
  notOpen: 'Retakes aren\'t open yet. Your teacher will tell you when you can take it again.',
  teacher: 'Not found.'
};
var SC_TS_UNLIMITED = 999;
function scTsRules(v) {
  v = v || {};
  var type = v.tsType === 'Practice' ? 'Practice' : 'Test';
  var when = /^(Immediately|Right after submitting)$/.test(v.tsWhen) ? 'now' : /^(When released|When I release them)$/.test(v.tsWhen) ? 'release' : type === 'Test' ? 'release' : 'now';
  var what = v.tsWhat === 'Score only' ? 'score' : 'feedback';
  var n = function (x, d, lo, hi) { x = Math.floor(Number(x)); return isFinite(x) && x >= lo ? Math.min(x, hi) : d; };
  var tools = [];
  String(v.tsTools == null ? SC_TS_TOOLS_DEF.join(',') : v.tsTools).split(/\s*[,;\n]\s*/).forEach(function (t) {
    var hit = SC_TS_TOOLS.filter(function (x) { return x.toLowerCase() === t.toLowerCase(); })[0];
    if (hit && tools.indexOf(hit) === -1) tools.push(hit);
  });
  var fixAt = Number(String(v.tsFixAt == null || v.tsFixAt === '' ? 95 : v.tsFixAt).replace('%', ''));
  if (fixAt > 0 && fixAt <= 1) fixAt = Math.round(fixAt * 1000) / 10;
  return Object.assign(scWnRules(v), { checks: n(v.tsChecks, 2, 0, 99), fix: v.tsFix !== false, fixAt: fixAt > 0 && fixAt <= 100 ? fixAt : 95,
    way: v.tsWay === SC_GR_WAY, video: scKdLink(v.tsVideo), videoW: scKdWidth(v.tsVideoWidth) || 50, styles: v.tsStyles !== false,
    type: type, when: when, what: what, fbRight: v.tsFbRight !== false, fbWrong: v.tsFbWrong !== false, released: v.tsReleased === true, partial: v.tsEval !== 'All or nothing',
    minutes: n(v.tsMinutes, 0, 0, 600), attempts: String(v.tsAttempts).trim() === '0' ? SC_TS_UNLIMITED : n(v.tsAttempts, 1, 1, 20), password: String(v.tsPassword || '').trim(),
    oneSitting: v.tsOneSitting === true, noBack: v.tsNoBack === true,
    leave: v.tsLeave === 'Allowed' ? 'off' : v.tsLeave === 'Pause after warnings' ? 'pause' : 'warn', leaveMax: n(v.tsLeaveMax, 3, 1, 50),
    skipAlert: v.tsSkipAlert === true, spell: v.tsSpell !== false, tools: tools, calc: SC_TS_CALCS.indexOf(v.tsCalc) > 0 ? v.tsCalc : '',
    reference: scTsPicture(v.tsReference), picture: scTsPicture(v.tsPicture), bands: scTsBands(v.tsBands),
    shuffleChoices: v.trShuffle !== false,
    retakeSelf: v.tsRetakes === 'Students start them on their own' || (v.tsRetakes !== 'Only when I open retakes' && type === 'Practice'),
    retakesOpen: v.tsRetakesOpen === true });
}
function scTsPicture(v) {
  v = String(v || '').trim();
  if (/^\/[\w\/.-]+\.(png|jpe?g|gif|webp|svg)$/i.test(v)) return v;
  if (!/^https:\/\/\S+$/.test(v) || /["'<>\\]/.test(v)) return '';
  var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(v);
  return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1600' : v;
}
function scTsBands(text) {
  var out = [];
  String(text == null ? '' : text).split(/\s*[,;\n]\s*/).forEach(function (p) {
    var m = /^(.+?)\s+(\d+(?:\.\d+)?)\s*%?$/.exec(p.trim());
    if (m) out.push({ name: m[1].slice(0, 40), min: Math.max(0, Math.min(1, Number(m[2]) / 100)) });
  });
  if (!out.length) out = [{ name: 'Proficient', min: 0.7 }, { name: 'Basic', min: 0.5 }, { name: 'Below basic', min: 0 }];
  return out.sort(function (a, b) { return b.min - a.min; });
}
function scTsGridRead(item, row) {
  var raw = row.cell(/^grid rows/), rows = raw.split(raw.indexOf('\n') !== -1 ? /\s*\n\s*/ : /\s*\|\s*/).filter(function (r) { return r !== ''; });
  var heads = row.cells(/^choice (\d+)\b(?!\s*feedback)/).map(function (c) { return { n: Number(c.m[1]), t: c.value }; })
    .filter(function (c) { return c.t; }).sort(function (a, b) { return a.n - b.n; });
  if (rows.length < 1) { row.problem('it is a grid (match table) question with no Grid rows, so students don\'t see it yet. Type one statement per line in Grid rows.'); return false; }
  if (heads.length < 2) { row.problem('it is a grid (match table) question with fewer than two column heads. Type them in Choice 1, Choice 2 (like True and False).'); return false; }
  var place = {};
  heads.forEach(function (h, k) { place[h.n] = k; });
  var s = row.cell(/^right choice/), parts = s ? s.split(s.indexOf('|') !== -1 ? /\s*\|\s*/ : /\s*[,;]\s*/).filter(function (p) { return p !== ''; }) : [];
  var right = parts.map(function (p) {
    if (/^\d$/.test(p) && place.hasOwnProperty(Number(p))) return place[Number(p)];
    if (/^#?\d{1,2}$/.test(p) && p.length > 1) return scTrNumber(p, heads.map(function (h) { return h.t.toLowerCase(); }), place, row.problem);
    var low = p.toLowerCase(), n = -1;
    heads.forEach(function (h, k) { if (n === -1 && h.t.toLowerCase() === low) n = k; });
    if (n === -1 && /^[tf]$/i.test(p)) heads.forEach(function (h, k) { if (n === -1 && h.t.charAt(0).toLowerCase() === low) n = k; });
    return n;
  });
  if (right.length !== rows.length || right.indexOf(-1) !== -1) {
    row.problem('the Right choice cell needs one answer for each of the ' + rows.length + ' grid rows, in order, like 1, 2, 1 (or True, False, True), so students don\'t see this question yet.');
    return false;
  }
  item.grid = rows.map(function (r) { return r.slice(0, 500); });
  item.choices = heads.map(function (h) { return { t: h.t.slice(0, 500) }; });
  item.right = right;
  item.ideas = [];
  item.mis = [];
  var ex = row.cell(/^explanation/);
  if (ex) item.explain = ex.slice(0, 1000);
  var mf0 = row.cell(/^feedback if missed/);
  if (mf0) item.missFb = mf0.slice(0, 1000);
  return true;
}
function scTsGridPicks(item, answer) {
  var p = String(answer == null ? '' : answer).split(/\s*,\s*/), out = [];
  for (var k = 0; k < item.grid.length; k++) {
    var n = /^\d+$/.test(p[k] || '') ? Number(p[k]) - 1 : -1;
    out.push(n >= 0 && n < item.choices.length ? n : -1);
  }
  return out;
}
function scTsGrade(item, answer, res) {
  var s = String(answer == null ? '' : answer).trim(), out = { status: 'blank', message: '', flags: [], credit: 0 };
  if (!s) return out;
  var part = item.ts.partial, c = 0, wrongFb = [];
  if (item.kind === 'choice' || item.kind === 'truefalse') {
    var p = scTrPicks(item, s);
    if (!p.length) return out;
    if (item.ts.game) c = scTrSame(p, item.right) ? 1 : 0;
    else if (!scTrMulti(item)) { p = p.slice(0, 1); c = p[0] === item.right[0] ? 1 : 0; }
    else {
      var r = p.filter(function (n) { return item.right.indexOf(n) !== -1; }).length, w = p.length - r;
      c = scTrSame(p, item.right) ? 1 : part ? Math.max(0, (r - w) / item.right.length) : 0;
    }
    p.forEach(function (n) { if (item.right.indexOf(n) === -1 && item.choices[n] && item.choices[n].fb) wrongFb.push(item.choices[n].fb); });
  } else if (item.kind === 'dropdown' || item.kind === 'grid') {
    var picks = item.kind === 'grid' ? scTsGridPicks(item, s) : scTrDropPicks(item, s);
    if (picks.every(function (n) { return n === -1; })) return out;
    var ok = 0;
    out.marks = picks.map(function (n, k) { if (n === item.right[k]) ok++; return n === item.right[k]; });
    c = ok === picks.length ? 1 : part ? ok / picks.length : 0;
    if (item.kind === 'dropdown') picks.forEach(function (n, k) { if (n !== -1 && n !== item.right[k] && item.choices[n].fb) wrongFb.push(item.choices[n].fb); });
  } else if (SC_KINDS[item.kind] && SC_KINDS[item.kind].parts) {
    if (res.status === 'blank') return out;
    if (res.marks) out.marks = res.marks;
    c = res.frac >= 1 ? 1 : part || SC_KINDS[item.kind].share ? Number(res.frac) || 0 : 0;
    if (res.said) wrongFb.push(res.said);
    if (c < 1 && !wrongFb.length) out.message = res.message || '';
  } else if (item.kind === 'boxes') {
    if (res.status === 'blank') return out;
    out.marks = (res.parts || []).map(function (p) { return p === 'correct' || p === 'skip'; });
    var fr = typeof res.frac === 'number' ? res.frac : 0;
    c = fr >= 1 ? 1 : part ? fr : 0;
    if (item.boxRules && c < 1) wrongFb.push(String(res.message).replace(/^Score: \d+\/\d+\.\s*/, ''));
  } else if (item.kind === 'short') {
    var g = scTrShort(item, s);
    c = g.status === 'correct' ? 1 : g.status === 'partial' && part ? 0.5 : 0;
    var held = scHpShort(item, s, c);
    if (held) { c = part ? held.c : 0; out.message = held.message; }
  } else {
    if (res.status === 'blank') return out;
    c = typeof res.frac === 'number' ? res.frac : ({ correct: 1, partial: 0.5 })[res.status] || 0;
    out.flags = res.flags || [];
    if (item.ts.unscored) { out.status = res.status; out.message = ''; out.credit = 0; out.unscored = true; return out; }
    if (item.ts.byHand) { out.status = 'incorrect'; out.message = ''; out.credit = 0; out.byHand = true; return out; }
    c = scExShort(item, res, c, part, out);
    out.message = c >= 1 ? 'Correct.' : res.message || '';
  }
  c = Math.round(c * 1000) / 1000;
  out.status = c >= 1 ? 'correct' : c > 0 ? 'partial' : 'incorrect';
  out.credit = c;
  if (c < 1 && wrongFb.length) out.said = true;
  if (!out.message) out.message = c >= 1 ? 'Correct.' : wrongFb.length ? scOnce(wrongFb).join(' ') : c > 0 ? 'Partly right.' : 'Not quite.';
  return out;
}
function scTsTeachKey(st, answer) { return (st && st.att || 1) + ':' + scHash(String(answer == null ? '' : answer).trim()); }
function scTsGivenFor(rec, id, key) {
  var p = rec && rec.teach && rec.teach.p && rec.teach.p[id];
  return p && p.hasOwnProperty(key) ? p[key] : undefined;
}
function scTsGiven(rec, id, answer) {
  var st = rec && rec.extra && rec.extra.ts, has = rec && rec.teach && rec.teach.p && rec.teach.p[id], v;
  if (has) { v = scTsGivenFor(rec, id, scTsTeachKey(st, answer)); if (v !== undefined) return v; }
  return st && st.tp && st.tp[id] != null ? st.tp[id] : null;
}
function scTsAnswers(q, sent) {
  var out = {};
  if (!sent || typeof sent !== 'object') return out;
  q.items.forEach(function (it) {
    if (sent[it.id] == null || it.kind === 'draw' || it.kind === 'upload' || it.kind === 'note') return;
    var hk = SC_KINDS[it.kind];
    if (hk && hk.clean) { out[it.id] = hk.clean(it, sent[it.id]); return; }
    var v = String(sent[it.id]).slice(0, SC_MAX_ANSWER).trim();
    out[it.id] = v;
  });
  return out;
}
function scTsCanCheck(it) { return !!(it && it.canCheck && it.kind !== 'note' && it.kind !== 'stars' && it.ts && !it.ts.unscored && !it.ts.byHand && SC_TS_KINDS.indexOf(it.kind) !== -1); }
function scTsCkKey(s) { s = String(s == null ? '' : s); return s.length > 80 ? '#' + scHash(s) : s; }
function scTsBare(rec, id, keep) {
  var ts = rec.extra && rec.extra.ts, old = ts && ts.tp && ts.tp[id] != null, has = !keep && rec.teach && rec.teach.p && rec.teach.p[id];
  if (!old && !has) return rec;
  var copy = function (o) { var y = {}; Object.keys(o).forEach(function (k) { y[k] = o[k]; }); return y; }, out = copy(rec);
  if (old) { out.extra = copy(rec.extra); out.extra.ts = copy(ts); out.extra.ts.tp = copy(ts.tp); delete out.extra.ts.tp[id]; }
  if (has) { out.teach = copy(rec.teach); out.teach.p = copy(rec.teach.p); delete out.teach.p[id]; }
  return out;
}
function scTsLeft(rules, used) { return rules.checks ? Math.max(0, rules.checks - (used || 0)) : -1; }
function scTsCheckOut(it, g, rules, answer) {
  var o = { id: it.id, status: g.status, message: '' };
  if (g.marks) o.marks = g.marks;
  if (g.status === 'correct') o.message = rules.fbRight && it.explain ? it.explain : g.full ? g.message : 'That\'s right!';
  else if (rules.fbWrong && g.said) o.message = g.message;
  else if (rules.fbWrong && it.missFb) o.message = it.missFb;
  else o.message = String(it.kind === 'typed' && !rules.fbWrong || g.said ? '' : g.message || '').replace(/^Score: \d+\/\d+\.\s*/, '') || (g.status === 'partial' ? 'Partly right.' : 'Not quite.');
  if (g.status === 'correct') o.locked = true;
  if (rules.progress && g.status === 'partial') o.credit = Math.round((g.credit || 0) * 1000) / 1000;
  return scExTell(it, answer, g, o, rules.fbWrong);
}
function scTsCheckNow(q, rec, st, rules, it, answer) {
  var all = st.ck = st.ck || {}, ck = all[it.id] || { n: 0 }, key = scTsCkKey(answer);
  if (!answer) return { error: 'blank', message: SC_TS_NOTES.checkBlank, left: scTsLeft(rules, ck.n) };
  var shut = rules.shut ? rules.shut(it) : scWnLocked(q, rec, st, rules, it), was = ck.n ? ck.s : st.fix ? 'incorrect' : '';
  if (shut) return { error: 'level', message: shut, left: scTsLeft(rules, ck.n) };
  if (scDpFull(it, rec, st, answer)) return { check: { id: it.id, status: 'correct', message: SC_DP_FULL, locked: true, left: scTsLeft(rules, ck.n) } };
  var same = ck.n > 0 && ck.a === key;
  if (!same && rules.checks && ck.n >= rules.checks) return { error: 'checks', message: SC_TS_NOTES.checksUsed, left: 0 };
  var g = scGrade(it, answer, scTsBare(rec, it.id));
  if (g.status === 'blank') return { error: 'blank', message: SC_TS_NOTES.checkBlank, left: scTsLeft(rules, ck.n) };
  var o = scHpTip(it, answer, scTsCheckOut(it, g, rules, answer));
  if (!same) { ck.n++; rec.checks = (rec.checks || 0) + 1; scGrTried(st, it.id, o.status, true); }
  ck.a = key; ck.s = o.status; ck.msg = String(o.message).slice(0, 300);
  if (o.marks) ck.m = o.marks.map(function (x) { return x === 'partial' ? 2 : x ? 1 : 0; }); else delete ck.m;
  all[it.id] = ck;
  o.left = scTsLeft(rules, ck.n);
  return { check: o, wins: same ? (rules.wins ? scWnPub(st) : null) : scWnChecked(q, st, rules, it, was, o.status) };
}
function scTsCheckPreview(a, req, q, answers, it) {
  var rules = scTsRules(q.settings), s = answers[it.id] || '', now = Date.now(), used = Math.max(0, Math.floor(Number(req.used)) || 0);
  var g = s ? scGrade(it, s, null) : { status: 'blank' };
  if (g.status === 'blank') return { error: 'blank', message: SC_TS_NOTES.checkBlank, preview: true, left: scTsLeft(rules, used) };
  var o = scHpTip(it, s, scTsCheckOut(it, g, rules, s));
  o.left = scTsLeft(rules, used + 1);
  return { ok: true, preview: true, saved: now, end: 0, check: o };
}
function scTsFixAnswers(rec, st) {
  var out = {}, mine = st.fix && st.fix.a || {};
  Object.keys(rec.answers || {}).forEach(function (k) { out[k] = rec.answers[k]; });
  Object.keys(mine).forEach(function (k) { if (mine[k]) out[k] = mine[k]; else delete out[k]; });
  return out;
}
function scTsOf(it) { return it.pointsSet ? it.points : 1; }
function scTsPlain(s, n) { return String(s || '').replace(/<img\s+[^>]*>/gi, ' (picture) ').replace(/_{3,}/g, '___').replace(/\*\*|__|~~|\[\/?[a-z]+\]/gi, '').replace(/\s+/g, ' ').trim().slice(0, n || 400); }
var SC_TR_HINTS = ['clue', 'example', 'video'];
var SC_TR_NOTES = {
  repeat: 'You already tried that one. (That didn\'t use a try.)',
  repeatDrop: 'You already tried those answers. (That didn\'t use a try.)',
  dropBlank: 'Choose an answer in every box. (That didn\'t use a try.)',
  hint: 'Open a hint (the light bulb) before you try again.',
  right: 'You already got this one right.',
  out: 'You\'re out of tries for this one.',
  retry: 'Couldn\'t check yet. Your answer is still here. Wait a minute, then press Check again.'
};
function scTrPicture(v) {
  v = String(v || '').trim();
  if (!/^https:\/\/\S+$/.test(v)) return '';
  var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(v);
  if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000';
  return /["'<>\\]/.test(v) ? '' : v;
}
function scTrChoicePic(v) {
  var lines = String(v || '').split('\n'), last = scTrPicture(lines[lines.length - 1]);
  if (lines.length < 2 || !last) return null;
  lines.pop();
  var t = lines.join('\n').trim();
  return t ? { t: t, img: last } : null;
}
function scTrChoiceCells(row) {
  var fbs = scTrFeedbackCells(row);
  return row.cells(/^choice (\d+)\b(?!\s*feedback)/).map(function (c) { return { n: Number(c.m[1]), value: c.value, fb: fbs[c.m[1]] || '' }; })
    .sort(function (x, y) { return x.n - y.n; });
}
function scTrFeedbackCells(row) {
  var fbs = {};
  row.cells(/^choice (\d+) feedback/).forEach(function (c) { fbs[c.m[1]] = c.value; });
  return fbs;
}
function scTrNumber(p, words, place, warn) {
  var m = /^(#?)(\d{1,2})$/.exec(p);
  if (!m) return null;
  var n = place.hasOwnProperty(Number(m[2])) ? place[Number(m[2])] : -1, said = -1;
  if (p.length === 1) return n;
  words.forEach(function (w, k) { if (said === -1 && w === p) said = k; });
  if (said === -1) return n;
  if (warn && n !== -1 && n !== said && !m[1]) {
    warn('Right choice "' + p + '" is read as the choice that says "' + p + '", not as Choice ' + p + '. For Choice ' + p + ', type #' + p + '.');
  }
  return said;
}
function scTrRight(text, choices, place, kind, warn) {
  var s = String(text == null ? '' : text).trim(), out = [];
  if (!s) return out;
  if (kind === 'truefalse') { var tf = /^(true|t|1)$/i.test(s) ? 0 : /^(false|f|2)$/i.test(s) ? 1 : -1; return tf === -1 ? [] : [tf]; }
  var plain = function (x) { return x.toLowerCase().replace(/\s+/g, ' '); }, words = choices.map(function (ch) { return ch.img ? '' : plain(ch.t); });
  var same = function () { var l = []; words.forEach(function (w, n) { if (w && w === plain(s)) l.push(n); }); return l; };
  var two = /\d{2}|#/.test(s);
  if (two && same().length) { scTrNumber(s, words, place, warn); return same(); }
  if (/^(#?[1-9]\d?|[a-f])(\s*([,;&+]|\band\b)\s*(#?[1-9]\d?|[a-f]))*$/i.test(s)) {
    var lost = false;
    s.toUpperCase().split(/[\s,;&+]+|\bAND\b/).forEach(function (p) {
      if (!p) return;
      var k = /^[A-F]$/.test(p) ? p.charCodeAt(0) - 64 : 0, n = k ? (place.hasOwnProperty(k) ? place[k] : -1) : scTrNumber(p, words, place, warn);
      if (n === -1 && p.length > 1) lost = true;
      if (n >= 0 && out.indexOf(n) === -1) out.push(n);
    });
    if (out.length && !lost) return out.sort(function (a, b) { return a - b; });
  }
  return same();
}
function scTrChoicesFrom(item, row) {
  var kind = item.kind, cells = scTrChoiceCells(row), choices = [], place = {}, colOf = [];
  if (kind === 'truefalse') {
    choices = [{ t: 'TRUE' }, { t: 'FALSE' }]; place = { 1: 0, 2: 1 }; colOf = [1, 2];
    var fbs = scTrFeedbackCells(row);
    [1, 2].forEach(function (n) { if (fbs[n]) choices[n - 1].fb = fbs[n].slice(0, 1000); });
  } else {
    if (!cells.length) { row.problem('it is a multiple choice question, but the Questions tab has no Choice 1, Choice 2 ... columns. Add them.'); return null; }
    cells.forEach(function (c) {
      if (!c.value) { if (c.fb) row.problem('Choice ' + c.n + ' feedback has no Choice ' + c.n + ' to go with, so it\'s ignored.'); return; }
      var both = scTrChoicePic(c.value), pic = both ? '' : scTrPicture(c.value);
      var ch = both ? { t: both.t.slice(0, 500), img: both.img } : pic ? { t: '', img: pic } : { t: c.value.slice(0, 500) };
      if (c.fb) ch.fb = c.fb.slice(0, 1000);
      place[c.n] = choices.length; colOf.push(c.n);
      choices.push(ch);
    });
    if (choices.length < 2) { row.problem('it is a multiple choice question with ' + (choices.length ? 'only one choice' : 'no choices') + ', so students don\'t see it yet. Type at least two choices in the Choice columns.'); return null; }
  }
  if (kind === 'choice' && (/select|checkbox/i.test(row.cell(/^answer type/)) || scHsIs(row))) item.selectAll = true;
  var text = row.cell(/^right choice/), right = scTrRight(text, choices, place, kind, row.problem);
  if (!right.length) {
    row.problem('the Right choice cell' + (text ? ' ("' + text + '") doesn\'t match one of its ' + choices.length + ' choices' : ' is empty') + ', so students don\'t see this ' +
      (kind === 'truefalse' ? 'true/false question yet. Type TRUE or FALSE.' : 'multiple choice question yet. Type the number of the right choice, like 2 (or the right choice\'s own words). For select all that apply, type every right one: 1, 3.'));
    return null;
  }
  right.forEach(function (n) {
    if (choices[n].fb) row.problem('Choice ' + colOf[n] + ' is a right choice, so its feedback is never shown (Choice feedback is for wrong choices; the Explanation is shown instead).');
  });
  return { choices: choices, right: right };
}
function scTrDropFrom(item, row) {
  var blanks = (String(item.q).match(/_{3,}/g) || []).length, cells = scTrChoiceCells(row), choices = [], place = {};
  if (!blanks) { row.problem('it is a dropdown question with no ___ (three underscores) in it, so students don\'t see it yet. Type ___ in the question where each dropdown goes.'); return null; }
  cells.forEach(function (c) {
    if (!c.value) { if (c.fb) row.problem('Choice ' + c.n + ' feedback has no Choice ' + c.n + ' to go with, so it\'s ignored.'); return; }
    if (scTrPicture(c.value)) row.problem('Choice ' + c.n + ' is a link, but a dropdown can only show words, so students see the link itself.');
    var ch = { t: c.value.slice(0, 200) };
    if (c.fb) ch.fb = c.fb.slice(0, 1000);
    place[c.n] = choices.length;
    choices.push(ch);
  });
  if (choices.length < 2) { row.problem('it is a dropdown question with ' + (choices.length ? 'only one choice' : 'no choices') + ', so students don\'t see it yet. Type the options every dropdown offers in Choice 1, Choice 2 ...'); return null; }
  var s = row.cell(/^right choice/);
  if (!s) { row.problem('the Right choice cell is empty, so students don\'t see this dropdown question yet. Type one answer for each ___, in order, separated by commas, like 2, 3, 2 (or the words: 1/2, equal to, 1/2).'); return null; }
  var parts = s.split(s.indexOf('|') !== -1 ? /\s*\|\s*/ : /\s*[,;]\s*/).filter(function (p) { return p !== ''; }), right = [], bad = [], said = 0, unsure = [];
  parts.forEach(function (p) {
    var low = p.toLowerCase().replace(/\s+/g, ' '), byText = -1, n = -1;
    var words = choices.map(function (ch) { return ch.t.toLowerCase().replace(/\s+/g, ' '); });
    byText = words.indexOf(low);
    if (/^#?\d{1,2}$/.test(p) && p.length > 1) n = scTrNumber(p, words, place, row.problem);
    else if (/^\d$/.test(p) && place.hasOwnProperty(Number(p))) {
      n = place[Number(p)];
      if (byText !== -1 && byText !== n) unsure.push('Right choice "' + p + '" is read as Choice ' + p + ' (' + choices[n].t + '), not the option "' + choices[byText].t + '". Use the choice numbers to be sure.');
    } else { n = byText; if (n !== -1) said++; }
    if (n === -1) bad.push(p);
    right.push(n);
  });
  if (said) unsure.forEach(function (t) { row.problem(t); });
  if (bad.length) { row.problem('Right choice ' + bad.map(function (b) { return '"' + b + '"'; }).join(', ') + ' doesn\'t match one of its ' + choices.length + ' choices, so students don\'t see this dropdown question yet. Use the choice numbers (2 = Choice 2) or the choices\' own words.'); return null; }
  if (right.length !== blanks) { row.problem('the Right choice cell has ' + right.length + (right.length === 1 ? ' answer' : ' answers') + ', but the question has ' + blanks + ' ___ ' + (blanks === 1 ? 'box' : 'boxes') + ', so students don\'t see it yet. Type one answer for each ___, in order, separated by commas.'); return null; }
  if (choices[right[0]].fb && right.every(function (m) { return m === right[0]; })) row.problem('"' + choices[right[0]].t + '" is the right answer in every box, so its Choice feedback is never shown.');
  return { choices: choices, right: right };
}
function scTrTable(text) {
  var t;
  try { t = JSON.parse(String(text).replace(/[“”]/g, '"')); } catch (e) { return { table: null, warn: 'the Table config isn\'t valid JSON (check the quotes, commas and brackets), so the table is left out. Example: {"cols":["Mammal","Mass (kg)"],"rows":[["lion",125],["wildebeest",250]]}' }; }
  if (!t || !Array.isArray(t.cols) || !t.cols.length || !Array.isArray(t.rows)) return { table: null, warn: 'the Table config needs "cols" (the column names) and "rows" (a list of rows), so the table is left out.' };
  var n = Math.min(t.cols.length, 12), empty = 0;
  var txt = function (v) { if (v == null || v === '') { empty++; return ''; } return String(v).slice(0, 200); };
  var out = { cols: t.cols.slice(0, n).map(txt), rows: t.rows.slice(0, 40).map(function (row) {
    var r = Array.isArray(row) ? row.slice(0, n) : [row];
    while (r.length < n) r.push(null);
    return r.map(txt);
  }) };
  return { table: out, warn: empty ? 'the Table config has ' + empty + ' empty ' + (empty === 1 ? 'cell' : 'cells') + ' (null). A dropdown\'s table is only for reading, so ' + (empty === 1 ? 'it shows' : 'they show') + ' blank.' : '' };
}
function scTrNumberQ(item) {
  var terms = [];
  item.ideas.forEach(function (idea) { idea.groups.forEach(function (g) { (g.any || []).forEach(function (t) { terms.push(t); }); }); });
  return terms.length > 0 && terms.every(function (t) { return t.toks && t.toks.length === 1 && scIsNumber(t.toks[0]); });
}
function scTrRead(item, row) {
  var kind = item.kind;
  if (kind === 'choice' || kind === 'truefalse' || kind === 'dropdown') {
    var got = kind === 'dropdown' ? scTrDropFrom(item, row) : scTrChoicesFrom(item, row);
    if (!got) return false;
    item.choices = got.choices;
    item.right = got.right;
    if (item.ideas.length || item.mis.length) row.problem('it is a ' + (kind === 'truefalse' ? 'true/false' : kind === 'dropdown' ? 'dropdown' : 'multiple choice') + ' question, so its Idea and Misconception key words are ignored (Right choice grades it).');
    item.ideas = [];
    item.mis = [];
    if (kind === 'dropdown') {
      item.blanks = got.right.length;
      var tc = row.cell(/^table config/);
      if (tc) { var dt = scTrTable(tc); if (dt.table) item.dtable = dt.table; if (dt.warn) row.problem(dt.warn); }
    }
  } else {
    item.shortOk = true;
    if (item.minSentences) { row.problem('a short question is one line, so its Minimum sentences is ignored.'); delete item.minSentences; }
    if (!item.ideas.length) row.problem('it is a short question with no Idea key words, so any answer is right on the first try.');
    if (scTrNumberQ(item)) item.numberQ = true;
  }
  var mf = row.cell(/^feedback if missed/);
  if (mf) item.missFb = mf.slice(0, 1000);
  var ex = row.cell(/^explanation/);
  if (ex) item.explain = ex.slice(0, 1000);
  else if (!mf) row.problem('there is no Explanation, so students only see that it\'s done. Type a short reason in Explanation (they see it once they get it right or run out of tries).');
  var tv = row.cell(/^tries\b/);
  if (tv !== '') {
    if (/^\d+$/.test(tv) && +tv >= 1 && +tv <= 10) item.tries = +tv;
    else row.problem('Tries "' + tv + '" isn\'t a whole number from 1 to 10, so this question uses Settings.');
  }
  var hints = {}, hv = row.cell(/^hint:?\s*video/);
  var clue = row.cell(/^hint:?\s*clue/), example = row.cell(/^hint:?\s*example/);
  if (clue) hints.clue = clue.slice(0, 1000);
  if (example) hints.example = example.slice(0, 1000);
  if (hv) {
    if (/^https:\/\/[^\s"'<>\\]+$/i.test(hv)) hints.video = hv;
    else row.problem('the Hint: video or link cell must be an https:// link, so it\'s left out.');
  }
  if (Object.keys(hints).length) item.hints = hints;
  return true;
}
function scTrCredits(text) {
  var out = [];
  String(text == null ? '' : text).split(/[,;\s]+/).forEach(function (p) {
    var n = parseFloat(p);
    if (isNaN(n)) return;
    if (/%$/.test(p) || n > 1) n = n / 100;
    out.push(Math.max(0, Math.min(1, n)));
  });
  return out.length ? out : [1];
}
function scTrRulesFrom(item, values) {
  var v = function (key) { var d = scTrSetting(key); return values && values[key] != null && values[key] !== '' ? values[key] : d.def; };
  var key = item.kind === 'truefalse' ? 'trTriesTf' : item.kind === 'short' ? 'trTriesShort' : 'trTriesChoice';
  var max = Math.floor(Number(item.tries || v(key)));
  var wrong = Number(v('trWrongCredit'));
  return { max: max >= 1 ? Math.min(max, 10) : 1, credits: scTrCredits(v('trCredit')), wrong: isNaN(wrong) ? 0 : Math.max(0, Math.min(1, wrong > 1 ? wrong / 100 : wrong)),
    hint: v('trHintFirst') === true, shuffle: v('trShuffle') === true };
}
function scTrSetting(key) { return SC_SETTINGS.filter(function (d) { return d.key === key; })[0] || {}; }
function scTrRules(item) { return item.tr || scTrRulesFrom(item, null); }
function scTrPicks(item, answer) {
  var out = [];
  String(answer == null ? '' : answer).split(/[\s,]+/).forEach(function (p) {
    var n = /^\d+$/.test(p) ? Number(p) - 1 : -1;
    if (n >= 0 && n < item.choices.length && out.indexOf(n) === -1) out.push(n);
  });
  return out.sort(function (a, b) { return a - b; });
}
function scTrDropPicks(item, answer) {
  var p = String(answer == null ? '' : answer).split(/\s*,\s*/), out = [];
  for (var k = 0; k < item.blanks; k++) {
    var n = /^\d+$/.test(p[k] || '') ? Number(p[k]) - 1 : -1;
    out.push(n >= 0 && n < item.choices.length ? n : -1);
  }
  return out;
}
function scTrSame(a, b) { return a.length === b.length && a.every(function (x, k) { return x === b[k]; }); }
function scTrDrop(item, answer) {
  var p = scTrDropPicks(item, answer), wrong = [];
  if (p.indexOf(-1) !== -1) return { status: 'blank', message: '' };
  var marks = p.map(function (n, k) { if (n !== item.right[k]) wrong.push(k); return n === item.right[k]; });
  if (!wrong.length) return { status: 'correct', message: 'That\'s right!', marks: marks };
  var said = wrong.map(function (k) { return item.choices[p[k]].fb || ''; });
  var msg = said.every(function (m) { return !m; })
    ? (item.missFb || (wrong.length === 1 ? 'That isn\'t the right answer.' : 'The red boxes aren\'t the right answers yet.'))
    : wrong.map(function (k, j) { return (wrong.length > 1 ? 'Box ' + (k + 1) + ': ' : '') + (said[j] || 'That isn\'t the right answer.'); }).join(' ');
  return { status: wrong.length < p.length ? 'partial' : 'incorrect', message: msg, marks: marks };
}
function scTrShort(item, raw) {
  var g = scGradeTyped(item, raw);
  if (g.status === 'correct') return { status: 'correct', message: 'That\'s right!' };
  var toks = scTokens(raw), missing = [], mis = [];
  item.ideas.forEach(function (idea) { if (!scGroupsMet(idea.groups, toks, raw, null)) missing.push(idea.hint); });
  item.mis.forEach(function (m) { if (scGroupsMet(m.groups, toks, raw, null)) mis.push(m.hint); });
  if (mis.length) return { status: g.status === 'incorrect' ? 'incorrect' : 'partial', message: 'Check this: ' + mis.join(' ') };
  return { status: g.status, message: (g.status === 'partial' ? 'Good start! Still missing: ' : '') + missing.join(' ') };
}
function scTrOne(item, answer) {
  var s = String(answer == null ? '' : answer).trim();
  if (!s) return { status: 'blank', message: '' };
  if (item.kind === 'short') return scTrShort(item, s);
  if (item.kind === 'dropdown') return scTrDrop(item, s);
  var p = scTrPicks(item, s);
  if (!p.length) return { status: 'blank', message: '' };
  if (!scTrMulti(item)) p = p.slice(0, 1);
  if (scTrSame(p, item.right)) return { status: 'correct', message: 'That\'s right!' };
  var said = p.filter(function (n) { return item.right.indexOf(n) === -1 && item.choices[n].fb; }).map(function (n) { return item.choices[n].fb; });
  return { status: 'incorrect', message: said.length ? said.join(' ') : item.missFb || 'That isn\'t the right answer.' };
}
function scTrHasHints(item) { return !!(item.hints && Object.keys(item.hints).length); }
function scTrState(item, t) {
  var a = t && t.a || [], tr = scTrRules(item), rightTry = 0;
  for (var k = 0; k < a.length && !rightTry; k++) if (scTrOne(item, a[k]).status === 'correct') rightTry = k + 1;
  var used = a.length, done = !!rightTry || used >= tr.max;
  var hinted = (t && t.h || []).some(function (h) { return h.after >= used; });
  var needHint = tr.hint && scTrHasHints(item) && !done && used > 0 && !hinted;
  return { used: used, max: tr.max, left: done ? 0 : Math.max(0, tr.max - used), done: done, rightTry: rightTry, needHint: needHint,
    credit: rightTry ? tr.credits[Math.min(rightTry, tr.credits.length) - 1] : used ? tr.wrong : 0,
    status: rightTry ? 'correct' : !used ? 'blank' : done ? 'incorrect' : 'partial' };
}
function scTrOrder(item, seed, used) {
  var n = item.choices ? item.choices.length : 0, order = [], k;
  for (k = 0; k < n; k++) order.push(k + 1);
  if (item.kind !== 'choice' || !scTrRules(item).shuffle) return order;
  var str = String(seed) + '|' + item.id + '|' + used, h = 1779033703 ^ str.length, a;
  for (k = 0; k < str.length; k++) { h = Math.imul(h ^ str.charCodeAt(k), 3432918353); h = h << 13 | h >>> 19; }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); a = (h ^= h >>> 16) >>> 0;
  var rand = function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (k = n - 1; k > 0; k--) { var j = Math.floor(rand() * (k + 1)), x = order[k]; order[k] = order[j]; order[j] = x; }
  return order;
}
function scTrFeedback(item, t, seed) {
  var st = scTrState(item, t), a = t && t.a || [], drop = item.kind === 'dropdown', multi = !!(item.choices && !drop && (item.right.length > 1 || item.selectAll));
  var out = { status: st.status, word: SC_WORDS[st.status] || '', message: '', credit: st.credit,
    tries: { used: st.used, max: st.max, left: st.left, needHint: st.needHint, done: st.done, rightTry: st.rightTry } };
  if (item.choices && !drop) {
    out.order = scTrOrder(item, seed, st.used);
    var wrong = [];
    if (!multi) a.forEach(function (x) { var n = scTrPicks(item, x)[0]; if (n != null && n !== item.right[0] && wrong.indexOf(n + 1) === -1) wrong.push(n + 1); });
    out.wrong = wrong;
  }
  if (!st.used) return out;
  var last = a[st.used - 1];
  if (drop) {
    var lp = scTrDropPicks(item, last);
    out.picks = lp.map(function (n) { return n + 1; });
    out.marks = lp.map(function (n, k) { return n === item.right[k]; });
  } else if (multi) out.picks = scTrPicks(item, last).map(function (n) { return n + 1; });
  if (st.rightTry) {
    out.message = 'That\'s right!' + (st.rightTry > 1 ? ' Right on try ' + st.rightTry + ', so it earns ' + Math.round(st.credit * 100) + '%.' : '');
  } else if (st.done) {
    var picked = item.choices && !drop && !multi ? item.choices[scTrPicks(item, last)[0]] : null;
    out.message = (picked && picked.fb ? picked.fb + ' ' : '') + SC_TR_NOTES.out + (drop ? ' The right answers are shown in green.' : item.choices ? ' The right answer is shown in green.' : '');
  } else {
    out.message = scTrOne(item, last).message;
  }
  if (st.done) {
    if (item.right) out.right = item.right.map(function (n) { return n + 1; });
    if (multi) out.wrong = out.picks.filter(function (n) { return out.right.indexOf(n) === -1; });
    if (item.explain) { out.explain = item.explain; out.message += ' ' + item.explain; }
  }
  return out;
}
function scTrTriesOf(item, answer, rec) {
  if (rec) return rec.extra && rec.extra.tries && rec.extra.tries[item.id] || { a: [], h: [] };
  var s = String(answer == null ? '' : answer).trim();
  return { a: s ? [s] : [], h: [] };
}
function scTrText(item, answer) {
  if (!item.choices) return String(answer == null ? '' : answer);
  if (item.kind === 'dropdown') return scTrDropPicks(item, answer).map(function (n) { return n === -1 ? '(blank)' : item.choices[n].t; }).join(' | ');
  if (item.kind === 'truefalse') return scTrPicks(item, answer).map(function (n) { return item.choices[n].t; }).join('');
  return scTrPicks(item, answer).map(function (n) { var c = item.choices[n]; return item.areas ? c.t : String.fromCharCode(65 + n) + '. ' + (c.t || '(picture)'); }).join(' + ');
}
var SC_TR_KIND = {
  read: scTrRead,
  grade: function (item, answer, rec) {
    var f = scTrFeedback(item, scTrTriesOf(item, answer, rec), rec ? rec.code : 'preview');
    return { status: f.status, message: f.message };
  },
  credit: function (item, answer, rec) { return scTrState(item, scTrTriesOf(item, answer, rec)).credit; },
  firstTry: function (item, rec) { var st = scTrState(item, scTrTriesOf(item, '', rec || { extra: {} })); return st.used ? st.rightTry === 1 : null; },
  settings: function (item, values) { item.tr = scTrRulesFrom(item, values); },
  pub: function (item, out) {
    if (item.choices) out.choices = item.choices.map(function (c) { return c.img ? { t: c.t || '', img: c.img } : { t: c.t }; });
    if (scTrMulti(item)) out.multi = true;
    if (item.kind === 'dropdown') { out.blanks = item.blanks; if (item.dtable) out.dtable = item.dtable; }
    if (item.kind === 'short' && item.numberQ) out.numberQ = true;
    if (item.hints) { out.hints = {}; SC_TR_HINTS.forEach(function (k) { if (item.hints[k]) out.hints[k] = item.hints[k]; }); }
  },
  text: scTrText
};
function scTrMulti(item) { return !!item && item.kind === 'choice' && (item.right.length > 1 || !!item.selectAll); }
function scTrKind(types) {
  var k = { types: types };
  Object.keys(SC_TR_KIND).forEach(function (n) { k[n] = SC_TR_KIND[n]; });
  return k;
}
var scUpSaid = { draw: 'Drawing saved. Thanks!', upload: 'Picture added. Thanks!' };
function scUpLink(id) { return 'https://drive.google.com/file/d/' + id + '/view'; }
function scUpIdOf(answer) {
  var m = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})\/view$/.exec(String(answer == null ? '' : answer).trim());
  return m ? m[1] : '';
}
function scUpSaved(rec, qid) {
  var u = rec && rec.extra && rec.extra.uploads;
  return u && u[qid] && u[qid].id ? u[qid] : null;
}
function scUpRead(item, row) {
  var what = item.kind === 'draw' ? 'a drawing' : 'a picture upload';
  if (item.ideas.length || item.mis.length) row.problem('this is ' + what + ', which isn\'t graded, so its key words are ignored.');
  if (item.example || item.wrong) row.problem('this is ' + what + ', so its example answers are ignored.');
  if (item.pointsSet) row.problem('this is ' + what + ', which isn\'t graded, so its Points are ignored.');
  item.ideas = [];
  item.mis = [];
  delete item.example;
  delete item.wrong;
  delete item.minSentences;
  item.type = 'long';
}
function scUpGrade(item, answer, rec) {
  var id = scUpIdOf(answer);
  if (!id) return { status: 'blank', message: '' };
  if (rec) { var up = scUpSaved(rec, item.id); if (!up || up.id !== id) return { status: 'blank', message: '' }; }
  return { status: 'correct', message: scUpSaid[item.kind] || scUpSaid.upload };
}
function scVdPicks(item) { return !(item.ts && item.ts.lesson) && item.kind === 'choice' || item.kind === 'truefalse'; }
var SC_VD_PARTS = { match: 1, sort: 1, order: 1, dragwords: 1, labeldrag: 1, dropdown: 1, grid: 1, mixed: 0, boxes: 0, table: 0, exact: 0, elements: 0 };
function scVdParts(item) { return !(item.ts && item.ts.lesson) && SC_VD_PARTS.hasOwnProperty(item.kind); }
function scVdWrong(item, text) {
  if (!text) return false;
  if (scVdParts(item)) return SC_VD_PARTS[item.kind] === 1 && scVdPartsGrade(item, text).status === 'incorrect';
  if (!scVdPicks(item)) return false;
  var p = scTrPicks(item, text); return p.length > 0 && !scTrSame(p, item.right);
}
function scVdPartsGrade(item, s) {
  var h = SC_KINDS[item.kind], raw = h.grade(item, s, null) || {}, g = scTsGrade(item, s, raw), out = { status: g.status };
  if (item.kind === 'boxes' && raw.message) g.message = raw.message;
  if (g.status === 'blank') return { status: 'blank', message: '' };
  if (g.status !== 'correct') out.status = g.credit >= 0.5 ? 'partial' : 'incorrect';
  out.message = out.status === 'correct' ? 'Correct, nice work!' : (out.status === 'partial' ? 'Partly right. ' : 'Not quite. ') + [String(g.message || '').replace(/^(Partly right|Not quite)\.\s*/, '').replace(/^Score: \d+\/\d+\.\s*/, ''), g.said ? '' : item.missFb || ''].filter(String).join(' ');
  out.message = out.message.trim();
  if (g.marks) out.marks = g.marks;
  return out;
}
function scVdText1(item, answer) {
  if (item.ts && item.ts.lesson) return scLsText(item, answer);
  if (scVdPicks(item)) return scTrPicks(item, answer).map(function (n) { return n + 1; }).join(',');
  if (scVdParts(item) && SC_KINDS[item.kind].clean) return SC_KINDS[item.kind].clean(item, answer);
  return String(answer == null ? '' : answer).slice(0, SC_MAX_ANSWER).trim();
}
function scVdTries(rec, id) { var vd = rec && rec.extra && rec.extra.vd, n = vd && vd.n && vd.n[id]; return n ? n.length : 0; }
function scVdGrade(item, answer, rec, res) {
  var s = String(answer == null ? '' : answer).trim(), out = { status: 'blank', message: '', flags: [], credit: 0 };
  if (!s || item.kind === 'note') return out;
  if (scVdPicks(item)) {
    var p = scTrPicks(item, s), n = item.right.length, many = n > 1;
    if (!p.length) return out;
    if (scTrSame(p, item.right)) {
      var again = scVdTries(rec, item.id) > 0 && !item.ts.retry;
      out.status = again ? 'partial' : 'correct';
      out.message = again ? 'Correct now! It took more than one try, so this one counts for partial credit.' : 'Correct, nice work!';
    } else {
      var fb = scOnce(p.filter(function (k) { return item.right.indexOf(k) === -1 && item.choices[k] && item.choices[k].fb; }).map(function (k) { return item.choices[k].fb; })).concat(item.missFb || []).join(' ');
      out.status = 'incorrect';
      out.message = 'Not quite. ' + (fb ? fb + ' ' : '') + (many && p.length !== n ? 'This question has ' + n + ' right answers, and you picked ' + p.length + '. ' : '') +
        (many ? 'Pick the ' + n + ' right answers, then press Check again.' : 'Pick another answer and press Check again.');
    }
  } else if (scVdParts(item)) {
    var w = scVdPartsGrade(item, s), late = w.status === 'correct' && SC_VD_PARTS[item.kind] === 1 && scVdTries(rec, item.id) > 0 && !item.ts.retry;
    out.status = late ? 'partial' : w.status;
    out.message = late ? 'Correct now! It took more than one try, so this one counts for partial credit.' : w.message;
    if (w.marks) out.marks = w.marks;
  } else {
    var g = item.kind === 'short' ? scTrShort(item, s) : res || {};
    out.status = g.status || 'blank';
    out.message = item.kind === 'short' && g.status === 'correct' ? 'Correct, nice work!' : g.message || '';
    out.flags = g.flags || [];
  }
  out.credit = item.grading.credit[out.status] || 0;
  return out;
}
function scVdRes(res) { var o = { status: res.status, message: res.message }; if (res.marks) o.marks = res.marks; return o; }
function scWnRules(v) { return { progress: v.tsProgress === true, wins: v.tsWins === true, winsPic: String(v.tsWinsPic || '').trim(), sayIt: v.tsSay === true, levels: v.tsLevels === true, levelsLock: v.tsLevelsLock !== false }; }
function scWnTitle(t, k) {
  var m = /^\s*(stage|level)\s*(\d+)\s*[:.)\-]\s*(.*)$/i.exec(t), b = /^\s*boss(\s*level)?\s*[:.)\-]\s*(.*)$/i.exec(t);
  if (b) return { key: 'boss', name: b[2].trim() || 'Boss level', boss: true };
  if (m) return { key: m[1].toLowerCase() + m[2], name: m[3].trim(), num: m[2], boss: false };
  return { key: 's' + k, name: t.trim(), boss: false };
}
function scWnNice(s) {
  if (/[a-z]/.test(s)) return s;
  s = s.toLowerCase().replace(/\b(ke|gpe|pe|dna|usa|phet)\b/g, function (w) { return w.toUpperCase(); });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function scWnLevels(q) {
  var out = [], cur = null;
  q.items.forEach(function (it) {
    var s = scTsPlain(it.section, 120);
    if (s && s !== cur) {
      var t = scWnTitle(s, out.length), last = out[out.length - 1];
      if (!last || last.key !== t.key) {
        if (last && last.key === '') { last.key = t.key; last.boss = t.boss; last.num = t.num; }
        else out.push(last = { key: t.key, boss: t.boss, num: t.num, names: [], ids: [], skip: [] });
      }
      last.names.push(t.name);
      cur = s;
    }
    if (!out.length) out.push({ key: '', names: [], ids: [], skip: [] });
    var L = out[out.length - 1];
    L.ids.push(it.id);
    if (it.kind === 'note' || !it.ts || it.ts.unscored) L.skip.push(it.id);
  });
  if (out.length < 2) return null;
  return out.map(function (L) {
    var same = L.names.every(function (n) { return n === L.names[0]; });
    return { name: scWnNice(same && L.names[0] ? L.names[0] : L.boss ? 'Boss level' : 'Stage ' + (L.num || '')), boss: !!L.boss, ids: L.ids, skip: L.skip };
  });
}
function scWnCleared(L, by, rec, st) {
  return L.ids.every(function (id) {
    if (L.skip.indexOf(id) !== -1) return true;
    var ck = st.ck && st.ck[id], a = String(rec.answers && rec.answers[id] || '').trim();
    return scTsCanCheck(by[id]) ? !!(ck && ck.n) || scDpFull(by[id], rec, st, a) : !!a;
  });
}
function scWnLocked(q, rec, st, rules, it) {
  if (!rules.levels || !rules.levelsLock || st.fix) return '';
  var list = scWnLevels(q), by = {}, n = -1;
  if (!list) return '';
  q.items.forEach(function (x) { by[x.id] = x; });
  list.forEach(function (L, k) { if (L.ids.indexOf(it.id) !== -1) n = k; });
  return n > 0 && !scWnCleared(list[n - 1], by, rec, st) ? 'Level ' + (n + 1) + ' is locked. Check every answer in Level ' + n + ' to open it.' : '';
}
function scWnPub(st) { var w = st && st.wn || {}; return { s: w.s || 0, b: w.b || 0, g: Object.keys(w.g || {}) }; }
function scWnChecked(q, st, rules, it, was, now) {
  if (!rules.wins) return null;
  var w = st.wn = st.wn || {}, got = [], earn = function (k) { w.g = w.g || {}; if (!w.g[k]) { w.g[k] = 1; got.push(k); } };
  if (now === 'correct') {
    w.s = (w.s || 0) + 1; w.b = Math.max(w.b || 0, w.s);
    earn(was ? 'comeback' : 'first');
    if (w.s >= 5) earn('hot');
  } else w.s = 0;
  if (!st.fix && q.items.filter(scTsCanCheck).every(function (x) { var c = st.ck && st.ck[x.id]; return x.id === it.id || !!(c && c.n); })) earn('finisher');
  var out = scWnPub(st);
  if (got.length) out.got = got;
  return out;
}
SC_READERS.push({
  read: function (item, row) {
    if (item.kind !== 'choice' || !scHsIs(row)) return;
    var list = scHsRead(row.cell(/^click areas/)), n = scTrChoiceCells(row).filter(function (c) { return c.value; }).length;
    if (!scMdImageUrl(row.cell(/^picture(?!\s*caption)/))) { row.problem('it is a click the picture question with no picture, so students don\'t see it yet. Add its picture.'); return false; }
    if (list.length < 2 || list.length !== n || list.indexOf(null) !== -1) { row.problem('the areas on its picture can\'t be read, so students don\'t see it yet. Open the question and draw at least 2 areas.'); return false; }
    item.areas = list;
  },
  pub: function (item, out) { if (item.areas) out.areas = item.areas; }
});
SC_READERS.push({
  read: function (item, row) {
    if (SC_EX_FB.test(item.kind)) {
      var ex = row.cell(/^explanation/), mf = row.cell(/^feedback if missed/);
      if (ex) item.explain = ex.slice(0, 1000);
      if (mf) item.missFb = mf.slice(0, 1000);
    }
    var steps = [row.cell(/^hint 2$/), row.cell(/^hint 3$/)].filter(String).map(function (x) { return x.slice(0, 1000); });
    if (steps.length) item.tips = steps;
    var rub = row.cell(/^rubric rows/);
    if (rub && item.kind === 'typed') {
      var hand = /^(x|yes|y|true)$/i.test(String(row.cell(/^grade by hand/) || '').trim());
      item.rubric = scExLines(rub).slice(0, SC_IDEAS).map(function (t, k) { return { n: k + 1, t: t.slice(0, 80) }; }).filter(function (x) { return x.t; });
      if (!hand) item.rubric = item.rubric.filter(function (x) {
        if (item.ideas.some(function (i) { return i.n === x.n; })) return true;
        row.problem('the rubric row "' + x.t + '" has no key words, so it is left out.');
        return false;
      });
      if (!item.rubric.length) delete item.rubric;
    }
    var bh = row.cell(/^box hints/);
    if (bh && /^(dropdown|mixed)$/.test(item.kind)) {
      item.boxHints = scExLines(bh).slice(0, 20).map(function (t) { return t.slice(0, 300); });
      if (!item.boxHints.some(String)) delete item.boxHints;
    }
  },
  pub: function (item, out) { if (item.rubric) out.rubric = scExNames(item); }
});
SC_KINDS.match = scKdKind(/^(match|matching|match(ing)? pairs?|match(ing)? items?)$/, SC_KD_PLACE);
SC_KINDS.sort = scKdKind(/^(sort|sorting|sort into (groups?|categories)|groups|categories|categorize)$/, SC_KD_PLACE);
SC_KINDS.dragwords = scKdKind(/^(drag words?|drag the words?|dragwords|drag and drop|word bank blanks)$/, SC_KD_PLACE);
SC_KINDS.labeldrag = scKdKind(/^(drag labels?|drag the labels?|labeldrag|label drag)$/, SC_KD_PLACE);
SC_KINDS.order = {
  types: /^(order|ordering|put in order|put (them|these) in order|sequence|steps in order)$/,
  parts: true,
  read: scKdOrderRead,
  clean: function (item, v) {
    var have = {};
    item.order.forEach(function (x) { have[x.id] = true; });
    return String(v == null ? '' : v).split(',').map(function (x) { return x.trim(); }).filter(function (id) { var ok = have[id] === true; have[id] = false; return ok; }).join(',');
  },
  grade: function (item, answer) {
    var r = scKdOrderRanks(item, answer), n = item.order.length, ok = 0;
    if (!r.length) return { status: 'blank', message: '' };
    for (var k = 1; k < r.length; k++) if (r[k - 1] < r[k]) ok++;
    var frac = ok / (n - 1);
    return { status: frac >= 1 ? 'correct' : frac > 0 ? 'partial' : 'incorrect', message: frac >= 1 ? 'That\'s right!' : frac > 0 ? 'Some of it is in the right order.' : 'It isn\'t in the right order yet.', frac: frac };
  },
  pub: function (item, out) { out.items = scKdOrderMixed(item); },
  text: function (item, answer) {
    var by = {};
    item.order.forEach(function (x) { by[x.id] = scKdPlain(x.t); });
    return String(answer == null ? '' : answer).split(',').filter(function (id) { return by.hasOwnProperty(id.trim()); }).map(function (id, k) { return (k + 1) + '. ' + by[id.trim()]; }).join(' | ');
  },
  rightOut: function (item) { return item.order.map(function (x) { return x.id; }); },
  rightWords: function (item) { return item.order.map(function (x, k) { return (k + 1) + '. ' + scKdPlain(x.t); }).join(' | '); }
};
SC_KINDS.mixed = {
  types: /^(mixed|mixed (question|answers?)|multi-?part|multi part)$/,
  parts: true,
  read: scKdMixedRead,
  clean: scKdMixedClean,
  grade: function (item, answer) {
    var list = scKdMixedList(item, answer);
    if (list) list = list.map(function (s, k) { return scKdPartClean(item.parts[k], s); });
    if (!list || !list.some(String)) return { status: 'blank', message: '' };
    var sum = 0, full = 0;
    var marks = list.map(function (s, k) { var f = scKdPartFrac(item.parts[k], s); sum += f; if (f >= 1) full++; return f >= 1 ? true : f > 0 ? 'partial' : false; });
    var frac = full === list.length ? 1 : sum / list.length;
    return { status: frac >= 1 ? 'correct' : frac > 0 ? 'partial' : 'incorrect', message: frac >= 1 ? 'That\'s right!' : list.length === 1 ? '' : scKdCount(full, list.length, 'blanks'), marks: marks, frac: frac };
  },
  pub: function (item, out) {
    out.blanks = item.parts.length;
    out.parts = item.parts.map(function (p) {
      var o = { k: p.k };
      if (p.o) o.o = p.o.map(function (x) { return x.img ? { id: x.id, t: x.t, img: x.img } : { id: x.id, t: x.t }; });
      if (p.k === 'choice') o.multi = !!p.multi;
      if (p.k === 'long') o.min = p.min;
      return o;
    });
  },
  text: function (item, answer) {
    var list = scKdMixedList(item, answer);
    if (!list || !list.some(String)) return '';
    return list.map(function (s, k) { return scKdPartWords(item.parts[k], scKdPartClean(item.parts[k], s)); }).join(' | ');
  },
  rightOut: function (item) { return item.parts.map(scKdPartRight); },
  rightWords: function (item) {
    return item.parts.map(function (p) {
      return p.k === 'number' ? p.a + (p.tol ? ' (within ' + p.tol + ')' : '') : p.k === 'text' ? p.keys : p.k === 'long' ? (p.keys.length ? 'key words: ' + p.keys.join(' / ') : '(any answer)') : scKdPartWords(p, p.r.join(','));
    }).join(' | ');
  }
};
SC_READERS.push({
  read: function (item, row) {
    var cols = row.cell(/^choice layout/), side = row.cell(/^side panel/), vid = row.cell(/^side video/), w = row.cell(/^side width/), at = row.cell(/^picture place/).toLowerCase();
    if (/^[1-4](\s*columns?)?$/i.test(cols)) item.cols = Number(cols.charAt(0));
    else if (cols && !/^auto(matic)?$/i.test(cols)) row.problem('Choice layout must be 1, 2, 3 or 4 (columns), so it is automatic for now.');
    if (side) item.side = side.slice(0, 12000);
    if (vid) {
      var link = scKdLink(vid);
      if (link) item.sideVideo = link; else row.problem('the video beside the question must be a link that starts with https://, so it is left out.');
    }
    if (w) { var n = scKdWidth(w); if (n) item.sideW = n; else row.problem('Side width must be a number from 30 to 70, so half the screen is used for now.'); }
    if (/^(above|below|right)$/.test(at) && (item.side || item.sideVideo || at === 'right')) item.imgAt = at;
    var hint = row.cell(/^hint$/);
    if (hint) item.tip = hint.slice(0, 1000);
    if (/^(x|yes|y|true)$/i.test(row.cell(/^students can check/))) item.canCheck = true;
  },
  pub: function (item, out) {
    if (item.cols) out.cols = item.cols;
    if (item.side) out.side = item.side;
    if (item.sideVideo) out.sideVideo = item.sideVideo;
    if (item.sideW) out.sideW = item.sideW;
    if (item.imgAt && (item.side || item.sideVideo || item.imgAt === 'right')) out.imgAt = item.imgAt;
  }
});
(function () {
  for (var i = 0; i < scMdElementList.length; i += 2) {
    scMdSymbols[scMdElementList[i]] = scMdElementList[i + 1].toLowerCase();
    scMdNames[scMdElementList[i + 1].toLowerCase()] = scMdElementList[i];
  }
})();
SC_READERS.push({
  read: function (item, row, sectionRow) { scMdRead(item, row, sectionRow); },
  pub: function (item, out) { scMdPub(item, out); },
  grade: function (item, answer, res) { return scMdHelperRule(item, answer, res); }
});
SC_KINDS.boxes = {
  types: /^(label|labels|label a picture|labels on a picture|picture boxes|boxes)$/,
  read: function (item, row) {
    if (!item.boxes) { item.boxes = []; row.problem('this is a label a picture question with no boxes on its picture yet, so students have nothing to fill in.'); }
    var ex = row.cell(/^explanation/), mf = row.cell(/^feedback if missed/);
    if (ex) item.explain = ex.slice(0, 1000);
    if (mf) item.missFb = mf.slice(0, 1000);
  },
  grade: function (item, answer) { return scMdBoxGrade(item, answer); },
  pub: scMdBoxPub,
  text: scMdBoxText
};
SC_KINDS.note = {
  types: /^(note|notes|title|title and text|text|info|information|reading)$/,
  read: function (item, row) {
    if (item.ideas.length || item.mis.length) row.problem('this is a title and text card, which has no answer, so its key words are ignored.');
    item.ideas = []; item.mis = []; delete item.example; delete item.wrong; delete item.minSentences;
  },
  grade: function () { return { status: 'blank', message: '' }; },
  ungraded: function () { return true; }
};
SC_KINDS.exact = {
  types: /^exact([\s_-]+(match|answer|spelling))?$/,
  read: function (item, row) { return scMdRuleRead(item, row, 'exact'); },
  grade: function (item, answer) { return scMdExactGrade(item, answer); },
  rightWords: function (item) { return (item.exact || []).join('  or  '); },
  side: function () { return true; }
};
SC_KINDS.elements = {
  types: /^(elements?|element[\s_-]+names?|elements[\s_-]+list|list[\s_-]+(of[\s_-]+)?elements)$/,
  read: function (item, row) { return scMdRuleRead(item, row, 'elements'); },
  grade: function (item, answer) { return scMdElementsGrade(item, answer); },
  rightWords: function (item) { return (item.elements || []).join(', '); },
  side: function () { return true; }
};
SC_KINDS.elementword = {
  types: /^(element[\s_-]*words?|element[\s_-]+spelling|elements?[\s_-]+spelling|spell[\s_-]+with[\s_-]+elements)$/,
  read: function (item, row) { return scMdRuleRead(item, row, 'elementword'); },
  grade: function (item, answer) { return scMdElementWordGrade(item, answer); },
  rightWords: function (item) { return 'Any word of ' + (item.minLetters || scMdWordMin) + ' or more letters spelled with element symbols (like bacon = BaCoN)'; },
  pub: scMdBoxPub,
  text: scMdBoxText
};
(SC_HOOKS.result = SC_HOOKS.result || []).push(function (item, answer, rec, res) {
  return scRlCredited(item, answer, rec) ? scRlFullResult(res) : res;
});
SC_KINDS.stars = {
  types: /^(stars?|star[\s_-]+game)$/,
  parts: true,
  share: true,
  read: function (item, row) {
    if (item.ideas.length || item.mis.length) row.problem('this is a star game, so its key words are ignored (the game\'s stars are its points).');
    item.ideas = []; item.mis = []; delete item.example; delete item.wrong; delete item.minSentences; delete item.links;
    var link = row.cell(/^question button link/), url = scStUrl(link);
    if (!url) { row.problem('the star game\'s link isn\'t one of your simulations on pages.dev, so it shows the Atom Challenge.'); url = SC_ST_GAME; }
    item.game = url;
  },
  grade: function (item, answer) { return scStGrade(item, answer); },
  pub: function (item, out) { if (item.game && !item.gameOff) out.game = item.game; },
  text: function (item, answer) { return scStMerge('', answer); },
  clean: function (item, v) { return scStMerge('', String(v == null ? '' : v).slice(0, 2000)); },
  rightOut: function () { return []; },
  rightWords: function () { return '5 stars on every level'; }
};
SC_KINDS.table = scTbKind(/^((data|lab) )?table$/);
SC_KINDS.trials = scTbKind(/^(timed )?trials( table)?$/);
SC_KINDS.graph = scTbKind(/^graph$/);
SC_READERS.push({
  read: function (item, row) {
    var from = row.cell(/^show table from/), m;
    if (!from && !/^(table|trials|graph)$/.test(item.kind) && (m = /^\s*\{\s*"showTable"\s*:\s*"?([A-Za-z0-9_-]{1,20})"?\s*\}\s*$/.exec(row.cell(/^table config/)))) from = m[1];
    if (from) item.showFrom = from.slice(0, 20);
  },
  pub: scTbPub
});
SC_KINDS.grid = {
  types: /^(grid|match table|matching table|table match|matrix)$/,
  read: scTsGridRead,
  grade: function (item, answer) {
    var p = scTsGridPicks(item, answer);
    if (p.every(function (n) { return n === -1; })) return { status: 'blank', message: '' };
    var ok = p.filter(function (n, k) { return n === item.right[k]; }).length;
    return { status: ok === p.length ? 'correct' : ok ? 'partial' : 'incorrect', message: ok === p.length ? 'That\'s right!' : ok + ' of ' + p.length + ' rows are right.', frac: ok / p.length };
  },
  pub: function (item, out) { out.grid = item.grid.slice(); out.choices = item.choices.map(function (c) { return { t: c.t }; }); },
  text: function (item, answer) {
    return scTsGridPicks(item, answer).map(function (n, k) { return item.grid[k].slice(0, 30) + ': ' + (n === -1 ? '(blank)' : item.choices[n].t); }).join(' | ');
  }
};
(SC_HOOKS.result = SC_HOOKS.result || []).push(function (item, answer, rec, res) {
  if (!item || !item.ts) return res;
  var tp = scTsOf(item) > 0 && !item.ts.unscored && String(answer == null ? '' : answer).trim() ? scTsGiven(rec, item.id, answer) : null;
  if (tp != null) {
    var c = Math.max(0, Math.min(1, Number(tp) / scTsOf(item)));
    c = Math.round(c * 1000) / 1000;
    return { status: c >= 1 ? 'correct' : c > 0 ? 'partial' : 'incorrect', message: 'Scored by your teacher.', flags: [], credit: c, byTeacher: true };
  }
  if (typeof scRlCredited === 'function' && scRlCredited(item, answer, rec)) return res;
  if (item.ts.watch) return scVdGrade(item, answer, rec, res);
  if (item.ts.lesson) return scLsGrade(item, answer);
  return scTsGrade(item, answer, res);
});
SC_KINDS.choice = scTrKind(/^(choice|choices|multiple choice|multiple-choice|mc|mcq|multiple select|multi select|multiple-select|select all|select all that apply|checkbox|checkboxes|click the picture|click on the picture|click on a picture|hot ?spots?)$/);
SC_KINDS.truefalse = scTrKind(/^(truefalse|true\/false|true-false|true false|true or false|tf|t\/f)$/);
SC_KINDS.short = scTrKind(/^(short|short answer)$/);
SC_KINDS.dropdown = scTrKind(/^(dropdown|dropdowns|drop down|drop downs|drop-down|drop-downs)$/);
SC_KINDS.draw = {
  types: /^(draw|drawing|sketch)([\s_-]+pad)?$/,
  read: function (item, row) { scUpRead(item, row); },
  grade: function (item, answer, rec) { return scUpGrade(item, answer, rec); },
  ungraded: function (item) { return !(item && item.ts && item.ts.byHand); },
  text: function (item, answer) { var id = scUpIdOf(answer); return id ? scUpLink(id) : ''; }
};
SC_KINDS.upload = {
  types: /^(upload|picture|photo|image)([\s_-]+upload)?$/,
  read: function (item, row) { scUpRead(item, row); },
  grade: function (item, answer, rec) { return scUpGrade(item, answer, rec); },
  ungraded: function (item) { return !(item && item.ts && item.ts.byHand); },
  text: function (item, answer) { var id = scUpIdOf(answer); return id ? scUpLink(id) : ''; }
};
SC_READERS.push({ read: function (item, row) { var t = row.cell(/^pause at\b/); if (t !== '') item.pauseAt = t; } });
return { check: scFsCheck, keep: scFsKeep, join: scFsJoin };
})();
export const check = scGrading.check, keep = scGrading.keep, join = scGrading.join;

/* Class TV: what shows on a day (Donny, 2027-01-01). The planner (class-tv.js) and the TV (tv.js) both use this, so the plan is always what plays.

   lib   assets/tv/library.json: the slides from his six Google slideshows, never changed (so "back to the original" always works)
   st    what he saved (/api/tv, app-source/server/tv.js): { set, w: { "2027-01-11": week }, s: { id: a slide he changed or made, or 0 = deleted } }
   set   order { ann unit clock joke look: [ids] }, kinds [kinds of day], per { 1..5: [periods in order] }, looks [Mon..Fri], clock, secs, jsecs, jd (the answer waits,
         seconds), tr "fade" "cube" "none", rows ["sched" "clock" "unit" "joke"] in order, no { sched: 1 } = never, jk { date: joke shown }, back { joke: 1 } = may be used
         again, out { joke: 1 } = marked used, jbg [backgrounds the jokes take turns with], backs [backgrounds he added], pics [pictures he added]
   week  (its Monday) pk [{ id, d: "11111", r: 1 = every week }], days { 0..4: { k: kind, rows, look, jk, ns nc nu nj: 1 = without the schedule, clock, unit, joke } }
   kind  { id, n: name, rows: [[name, from, to]], "P" = the next period, per: [periods] when it is not the day's own order, cal: words of the calendar that pick it, wd: [weekdays], look } */
(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(require("./draw.js")); else root.PS8Plan = make(root.PS8Draw); })(typeof self !== "undefined" ? self : this, function (D) {
"use strict";
const R = (s) => s.split("|").map((x) => { const m = /^(.*) (\d+:\d\d) (\d+:\d\d)$/.exec(x); return [m[1], m[2], m[3]]; });
const KINDS = [
  { id: "reg", n: "Regular day", rows: R("P 8:10 9:05|P 9:10 9:58|Brunch 9:58 10:13|DEAR 10:18 10:33|P 10:33 11:21|P 11:26 12:14|Lunch 12:14 12:49|P 12:54 1:42|P 1:47 2:35") },
  { id: "nodear", n: "Regular day, no DEAR", rows: R("P 8:10 9:05|P 9:10 9:58|Brunch 9:58 10:33|P 10:33 11:21|P 11:26 12:14|Lunch 12:14 12:49|P 12:54 1:42|P 1:47 2:35") },
  { id: "late", n: "Late start", wd: [3], rows: R("P 9:02 9:49|P 9:54 10:36|Brunch 10:36 10:52|P 10:57 11:39|P 11:44 12:26|Lunch 12:26 1:01|P 1:06 1:48|P 1:53 2:35") },
  { id: "min", n: "Minimum day", cal: "minimum day", rows: R("P 8:10 8:45|P 8:50 9:20|P 9:25 9:55|Brunch 9:55 10:15|P 10:20 10:50|P 10:55 11:25|P 11:30 12:00") },
  { id: "bm123", n: "Block minimum day, Periods 1, 2, 3", cal: "block minimum day periods 1 2 3", per: [1, 2, 3], look: "l21", rows: R("P 8:10 9:20|P 9:25 10:30|Brunch 10:30 10:50|P 10:55 12:00") },
  { id: "bm456", n: "Block minimum day, Periods 4, 5, 6", cal: "block minimum day periods 4 5 6", per: [4, 5, 6], look: "l21", rows: R("P 8:10 9:20|P 9:25 10:30|Brunch 10:30 10:50|P 10:55 12:00") },
  { id: "drill", n: "Drill day", cal: "drill", rows: R("DRILL 9:02 9:37|P 9:42 10:25|P 10:30 11:05|Brunch 11:05 11:20|P 11:25 12:00|P 12:05 12:40|Lunch 12:40 1:15|P 1:20 1:55|P 2:00 2:35") },
  { id: "caaspp", n: "CAASPP prep", cal: "caaspp test prep", look: "l6", rows: R("P 9:02 9:45|P 9:50 10:25|Brunch 10:25 10:40|CAASPP 10:45 11:25|P 11:25 12:00|P 12:05 12:40|Lunch 12:40 1:15|P 1:20 1:55|P 2:00 2:35") },
  { id: "regis", n: "Registration", look: "l14", rows: R("Registration 8:10 8:30|P 8:35 9:25|P 9:30 10:17|Brunch 10:17 10:32|P 10:37 11:24|P 11:29 12:16|Lunch 12:16 12:51|P 12:56 1:43|P 1:48 2:35") },
  { id: "assem", n: "Assembly", rows: R("Assembly 8:15 9:05|P 9:10 10:00|Brunch 10:00 10:15|P 10:20 11:00|P 11:05 11:45|P 11:50 12:30|Lunch 12:30 1:05|P 1:10 1:50|P 1:55 2:35") },
  { id: "bts", n: "Back to School Night", per: [1, 2, 3, 4, 5, 6], look: "l25", rows: R("P 6:30 6:45|P 6:50 7:00|P 7:05 7:15|P 7:20 7:30|P 7:35 7:45|P 7:50 8:00") }
];
const PER = { 1: [1, 2, 3, 4, 5, 6], 2: [1, 3, 4, 5, 6, 2], 3: [1, 4, 5, 6, 2, 3], 4: [1, 5, 6, 2, 3, 4], 5: [1, 6, 2, 3, 4, 5] };
const ROWS = ["sched", "clock", "unit", "joke"], NO = { sched: "ns", clock: "nc", unit: "nu", joke: "nj" };
const P = { KINDS, PER, ROWS, NO, lib: null, st: { set: {}, w: {}, s: {} }, cal: [], topics: {} };

/* ---------------- dates ---------------- */
const p2 = (n) => String(n).padStart(2, "0");
P.iso = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
P.day = (iso) => new Date(iso + "T12:00");
P.add = (iso, n) => { const d = P.day(iso); d.setDate(d.getDate() + n); return P.iso(d); };
P.monday = (iso) => P.add(iso, -((P.day(iso).getDay() + 6) % 7));
P.wd = (iso) => P.day(iso).getDay();   // 1 = Monday
P.events = (iso) => P.cal.filter((e) => e.d <= iso && (e.e || e.d) >= iso);
P.off = (iso) => { const w = P.wd(iso); return w === 0 || w === 6 || P.events(iso).some((e) => e.off); };
P.setCal = (years) => { P.cal = Object.values(years || {}).flatMap((y) => y.events || []); };

/* ---------------- slides ---------------- */
const set = () => P.st.set || {};
P.slide = (id) => { const s = P.st.s[id]; if (s === 0) return null; if (s) return { ...s, id }; const l = P.lib.slides[id]; return l ? (l.id = id, l) : null; };
P.changed = (id) => !!P.st.s[id] && !!P.lib.slides[id];
P.list = (c) => {   // the slides of a kind in his order, new ones first
  const o = (set().order || {})[c] || [], all = P.lib.order[c].concat(Object.keys(P.st.s).filter((i) => P.st.s[i] && P.st.s[i].c === c && !P.lib.slides[i])), have = new Set(o), made = all.filter((i) => !have.has(i) && !P.lib.slides[i]), rest = all.filter((i) => !have.has(i) && P.lib.slides[i]);
  return [...new Set([...made, ...o, ...rest])].filter((i) => { const s = P.slide(i); return s && s.c === c; });
};
P.kinds = () => set().kinds || KINDS;
P.kind = (id) => P.kinds().find((k) => k.id === id);
P.week = (mon) => {   // a week he has not touched starts with the slides marked "every week"
  const w = P.st.w[mon]; if (w) return w;
  const before = Object.keys(P.st.w).filter((m) => m < mon).sort().pop();
  return { pk: before ? (P.st.w[before].pk || []).filter((x) => x.r).map((x) => ({ ...x })) : [], days: {} };
};
const dayOf = (iso) => (P.week(P.monday(iso)).days || {})[P.wd(iso) - 1] || {};
P.dayOf = dayOf;

/* ---------------- the schedule ---------------- */
const plain = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
P.autoKind = (iso) => {
  const say = P.events(iso).map((e) => " " + plain(e.t) + " "), hit = P.kinds().filter((k) => k.cal && say.some((t) => t.includes(" " + plain(k.cal) + " "))).sort((a, b) => plain(b.cal).length - plain(a.cal).length)[0];
  return hit || P.kinds().find((k) => (k.wd || []).includes(P.wd(iso))) || P.kinds()[0];
};
P.kindOf = (iso) => P.kind(dayOf(iso).k) || P.autoKind(iso);
P.perOf = (iso, k) => (k && k.per) || (set().per || {})[P.wd(iso)] || PER[P.wd(iso)] || PER[1];
P.lines = (rows, per) => { let n = 0; return rows.map((r) => (r[0] === "P" ? "Per. " + (per[n++] || n) : r[0]) + " - " + r[1] + " - " + r[2]); };
P.rowsOf = (iso) => dayOf(iso).rows || P.kindOf(iso).rows;
P.lookOf = (iso) => { const k = P.kindOf(iso), l = [dayOf(iso).look, k.look, (set().looks || P.lib.day)[P.wd(iso) - 1], P.list("look")[0]].find((x) => x && P.slide(x)); return l; };
P.sched = (iso) => { const l = P.slide(P.lookOf(iso)); return l ? D.forDay(l, iso, P.lines(P.rowsOf(iso), P.perOf(iso, P.kindOf(iso))), "sched") : null; };
const mins = (t) => { const [h, m] = t.split(":").map(Number); return (h < 7 ? h + 12 : h) * 60 + m; }, hm = (n) => { const h = Math.floor(n / 60); return (h > 12 ? h - 12 : h) + ":" + p2(n % 60); };
P.mins = mins; P.hm = hm;
// Taking row i out. how: "" = the other times stay, "stretch" = the row before it lasts until the next one begins, "up" = the later rows start earlier
P.without = (rows, i, how) => {
  const r = rows.map((x) => x.slice()), next = r[i + 1], prev = r[i - 1], gone = r[i]; r.splice(i, 1);
  if (how === "stretch" && prev) r[i - 1][2] = next ? next[1] : gone[2];
  if (how === "up" && next) { const by = mins(next[1]) - mins(gone[1]); for (let k = i; k < r.length; k++) { r[k][1] = hm(mins(r[k][1]) - by); r[k][2] = hm(mins(r[k][2]) - by); } }
  return r;
};

/* ---------------- jokes ---------------- */
P.picked = () => { const o = {}; for (const m in P.st.w) for (const i in P.st.w[m].days || {}) { const j = P.st.w[m].days[i].jk; if (j) o[P.add(m, +i)] = j; } return o; };   // date: the joke he chose himself
P.shown = (now) => { const o = {}, a = { ...(set().jk || {}), ...P.picked() }; for (const d of Object.keys(a).sort()) if (d < now) o[a[d]] = d; return o; };   // joke: the last day it was on
P.used = (now) => { const back = set().back || {}, o = { ...(set().out || {}), ...P.shown(now) }; for (const i of P.lib.order.joke) if (P.lib.slides[i].old && !back[i] && !o[i]) o[i] = 1; for (const i in back) if (o[i] && (o[i] === 1 || o[i] <= back[i])) delete o[i]; return o; };
const START = "2027-01-11";
// The next unused joke, one each school day: the same answer on every computer. The planner writes down the ones whose day has come (P.freeze).
P.jokeOf = (iso, now) => {
  const own = dayOf(iso).jk, jk = set().jk || {}; if (own && P.slide(own)) return own; if (jk[iso]) return P.slide(jk[iso]) ? jk[iso] : null;
  const last = Object.keys(jk).sort().pop(), from = last && last >= START ? P.add(last, 1) : START; if (iso < from) return null;
  const mine = P.picked(), used = P.used(from), taken = new Set(Object.values(mine).concat(Object.values(jk).filter((j) => !(set().back || {})[j]))), line = P.list("joke").filter((j) => !used[j] && !taken.has(j)); if (!line.length) return null;
  let n = 0; for (let d = from; d < iso; d = P.add(d, 1)) if (!P.off(d) && !mine[d] && n < 9999) n++;
  return line[n % line.length];
};
P.freeze = (now) => { const jk = { ...(set().jk || {}) }, last = Object.keys(jk).sort().pop(); let more = 0; for (let d = last && last >= START ? P.add(last, 1) : START; d <= now; d = P.add(d, 1)) if (!P.off(d)) { const j = P.jokeOf(d); if (j) { jk[d] = j; more++; } } return more ? jk : null; };
// The joke as it plays: the answer waits a little, and its background when the jokes take turns with some
P.joke = (id) => {
  const s = P.slide(id); if (!s) return null; const wait = (set().jd === undefined ? 3 : set().jd) * 1000, l = set().jbg || [], n = P.lib.order.joke.indexOf(id) + 1 || id.length * 7;
  return { ...s, bg: l.length && !s.own ? D.backOf(l[n % l.length]) : s.bg, o: s.o.filter((p) => !(l.length && !s.own && p.g)).map((p) => p.an && !p.an.x ? { ...p, an: { ...p.an, d: p.an.d + wait } } : p) };
};
D.backOf = (m) => /^#/.test(m) ? { c: m } : typeof m === "object" ? { c: m } : { m };

/* ---------------- a day ---------------- */
P.topic = (iso) => { const k = Object.keys(P.topics).filter((d) => d <= iso).sort().pop(); return k ? P.topics[k] : ""; };
P.autoUnit = (iso) => { const t = P.topic(iso), hit = t && P.lib.topics.find((x) => new RegExp(x[0], "i").test(t)); return hit && P.slide(hit[1]) ? hit[1] : null; };
P.ticked = (iso, c) => (P.week(P.monday(iso)).pk || []).filter((x) => x.d[P.wd(iso) - 1] === "1").map((x) => x.id).filter((id) => { const s = P.slide(id); return s && s.c === c; });
P.cell = (iso, row) => {   // the slides of one of the first four rows
  if (row !== "sched" && dayOf(iso)[NO[row]]) return [];
  if (row === "sched") return dayOf(iso).ns ? [] : ["sched"];
  if (row === "joke") { const j = P.jokeOf(iso); return j ? [j] : []; }
  const t = P.ticked(iso, row); if (t.length) return t;
  if (row === "clock") { const c = [set().clock, "c8", P.list("clock")[0]].find((x) => x && P.slide(x)); return c ? [c] : []; }
  const u = P.autoUnit(iso); return u ? [u] : [];
};
P.ended = (s, now) => { const l = s.o.filter((p) => p.to && D.live(p.t)); return l.length > 0 && l.every((p) => { const t = D.until(p, now); return t && t.getTime() < now.getTime() - 36e5 && !/^\d\d:\d\d$/.test(p.to); }); };
// Everything that plays on a day, in order: [{ id, c, s: the slide, sec }]
P.show = (iso, now) => {
  const out = [], d = now || new Date(), S = set(), secs = S.secs || 12, put = (id, c, s) => { if (s && !P.ended(s, d)) out.push({ id, c, s, sec: s.sec || (c === "joke" ? S.jsecs || 20 : secs) }); };
  if (!P.off(iso)) {
    for (const row of S.rows || ROWS) if (!(S.no || {})[row]) for (const id of P.cell(iso, row)) put(id, row, row === "sched" ? P.sched(iso) : row === "joke" ? P.joke(id) : P.slide(id));
    for (const id of P.ticked(iso, "ann")) put(id, "ann", P.slide(id));
  }
  if (!out.length) { const c = P.slide(S.clock || "c8") || P.slide(P.list("clock")[0]); if (c) put(c.id, "clock", c); }
  return out;
};
return P;
});

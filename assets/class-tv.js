/* The Class TV planner (class-tv.html, Donny 2027-01-01), for the teacher only: what plays on the classroom TV each day of a week.
   The schedule, clock, unit and joke fill themselves in (assets/tv/plan.js); announcements are picked from pictures of the slides, with a button for
   each day. Everything saves by itself (/api/tv, app-source/server/tv.js) and shows on the TV a moment later. The slide editor, new slides and
   importing are in class-tv-edit.js, which shares window.CTV. He asked to click instead of type wherever that is possible. */
(function () {
"use strict";
const D = PS8Draw, P = PS8Plan, $ = (i) => document.getElementById(i), E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), copy = (x) => JSON.parse(JSON.stringify(x));
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], LET = ["M", "T", "W", "TH", "F"], ROWN = { sched: ["Schedule", "The date and times fill in"], clock: ["Clock", "Real time and countdowns"], unit: ["Unit", "From your Lesson Plans"], joke: ["Joke", "The next unused one"] };
const KINDN = { ann: "Announcements", unit: "Units", clock: "Clocks and countdowns", joke: "Jokes", look: "Schedule looks" };
const C = window.CTV = { E, copy, DAYS, LET, KINDN, $ }; let mon = "", V = {}, ready = false, plan = null, tvs = { n: 0, at: null };
const today = () => P.iso(new Date()), dayIso = (i) => P.add(mon, i), short = (iso) => { const d = P.day(iso); return (d.getMonth() + 1) + "/" + d.getDate(); };

/* ---------------- saving ---------------- */
C.api = function (method, path, body, type) {
  const headers = { "X-IS8-Editor": "1" }; if (body !== undefined) headers["content-type"] = type || "application/json";
  return fetch("/api/" + path, { method, credentials: "same-origin", cache: "no-store", headers, body: body === undefined ? undefined : type ? body : JSON.stringify(body) })
    .then((r) => r.json().catch(() => ({})).then((d) => { if (!r.ok) { const e = new Error(d.error || "The site did not answer. Try again in a minute."); e.status = r.status; e.data = d; throw e; } return d; }));
};
const stat = (t, bad) => { $("ctvStat").textContent = t; $("ctvStat").className = "ctv-stat" + (bad ? " bad" : ""); };
const now = (key) => { const m = /^(w|s)-(.+)$/.exec(key); return m ? P.st[m[1]][m[2]] : P.st.set; }, here = (key, val) => { const m = /^(w|s)-(.+)$/.exec(key); if (!m) { P.st.set = val || {}; D.still = P.st.set.still || {}; } else if (val === null || val === undefined) delete P.st[m[1]][m[2]]; else P.st[m[1]][m[2]] = val; };
const wait = {}, busy = {}; let fails = 0;
function save(key) { clearTimeout(wait[key]); wait[key] = setTimeout(() => send(key), 350); stat("Saving..."); }
function send(key, force) {
  if (busy[key]) { busy[key] = 2; return; } delete wait[key]; busy[key] = 1; const v = now(key);
  C.api("PUT", "tv/" + key, { val: v === undefined ? null : v, base: V[key] || 0, force: force === true }).then((d) => {
    V[key] = Math.max(V[key] || 0, d.v); fails = 0; const more = busy[key] === 2; delete busy[key]; if (more) send(key); else if (!Object.keys(wait).length && !Object.keys(busy).length) stat("Saved");
  }, (err) => {
    delete busy[key]; stat("Not saved", true);
    if (err.status === 409) { V[key] = err.data.v; return ask("Changed on another computer", "<p>This was changed somewhere else after this page opened. Which one do you want to keep?</p>", [["The other computer's", () => { here(key, err.data.val); draw(); stat("Saved"); }, "alt"], ["The one on this page", () => send(key, true)]]); }
    wait[key] = setTimeout(() => send(key), Math.min(60000, 5000 * ++fails));
    if (err.status === 401) { toast("Not saved: you are signed out. Sign in with the teacher password."); window.PS8Pass.teacherSignIn(); } else if (err.status === 400 || err.status === 413) { clearTimeout(wait[key]); delete wait[key]; toast("Not saved: " + err.message); } else toast("Not saved: " + err.message + " It tries again by itself.");
  });
}
addEventListener("beforeunload", (e) => { if (Object.keys(wait).length || Object.keys(busy).length || (C.dirty && C.dirty())) { e.preventDefault(); e.returnValue = ""; } });
let undo = null;
// change(words for the message, { key: new value, ... }): on the page now, on the site and the TV a moment later, with Undo
C.change = function (msg, list) { undo = Object.keys(list).map((k) => [k, now(k) === undefined ? null : copy(now(k))]); for (const k in list) { here(k, list[k]); save(k); } draw(); if (msg) toast(msg, true); };
const setTo = C.setTo = (msg, more) => C.change(msg, { set: { ...copy(P.st.set), ...more } });
const weekTo = (msg, f) => { const w = copy(P.week(mon)); w.pk = w.pk || []; w.days = w.days || {}; f(w); C.change(msg, { ["w-" + mon]: w }); };
const dayTo = (msg, i, more) => weekTo(msg, (w) => { w.days[i] = { ...(w.days[i] || {}), ...more }; for (const k in w.days[i]) if (w.days[i][k] === null || w.days[i][k] === undefined || w.days[i][k] === 0) delete w.days[i][k]; });
let tt = 0; const TO = $("ctvToast");
C.toMain = () => $("ctv").append(TO);   // the message sits in the open box; before a box closes or is drawn again, it comes out
const toast = C.toast = (m, back) => {
  const t = TO; t.textContent = m; ([$("ctvPick"), $("ctvEd"), $("ctvDlg")].find((d) => d.open) || $("ctv")).append(t);
  if (back) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Undo"; b.onclick = () => { for (const [k, v] of undo || []) { here(k, v); save(k); } draw(); if (reopen) reopen(); t.hidden = true; }; t.append(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 8000);
};

/* ---------------- boxes ---------------- */
let reopen = null;   // draws the open box again (after Undo, or a change from another computer)
const open = C.open = (html, cls, again) => { const d = $("ctvDlg"), up = TO.parentNode === d; if (up) C.toMain(); d.className = "ctv-dlg " + (cls || ""); d.innerHTML = html; if (!d.open) d.showModal(); if (up && !TO.hidden) d.append(TO); reopen = again || null; fill(d); };
const close = C.close = () => { reopen = null; C.toMain(); $("ctvDlg").close(); $("ctvDlg").innerHTML = ""; };
const head = C.head = (t, extra) => '<div class="ctv-dh"><h2 id="ctvDt">' + t + "</h2>" + (extra || "") + '<button type="button" class="ctv-x" data-a="close" aria-label="Close">&times;</button></div>';
const ask = C.ask = (t, body, list) => { const d = $("ctvPick"); C.toMain(); d.className = "ctv-dlg small"; d.innerHTML = '<div class="ctv-dh"><h2 id="ctvPt">' + E(t) + '</h2></div><div class="ctv-pad">' + body + '</div><div class="ctv-df">' + list.map((x, i) => '<button type="button" class="' + (x[2] ? "ctv-b " + x[2] : "btn") + '" data-i="' + i + '">' + E(x[0]) + "</button>").join("") + "</div>"; d.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) { const f = list[b.dataset.i][1]; C.toMain(); d.close(); d.innerHTML = ""; d.onclick = null; if (f) f(d); } }; if (!d.open) d.showModal(); };
for (const i of ["ctvDlg", "ctvPick"]) $(i).addEventListener("click", (e) => { if (e.target === $(i) && i === "ctvDlg") close(); });
$("ctvDlg").addEventListener("close", () => { reopen = null; C.toMain(); });

/* ---------------- pictures of slides: drawn when they come on the screen ---------------- */
const SL = new Map(); let sn = 0;
const pic = C.pic = (s, how) => { const k = "p" + (++sn); if (SL.size > 3000) SL.clear(); SL.set(k, s); return '<span class="ctv-pic" data-p="' + k + '"' + (how ? ' data-how="' + how + '"' : "") + "></span>"; };
const see = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { see.unobserve(e.target); paint(e.target); } }), { rootMargin: "300px" });
function paint(el) { const s = SL.get(el.dataset.p); if (!s) return; D.need([s]).then(() => { if (!el.isConnected) return; el.innerHTML = D.draw(s, el.dataset.how || "small"); el._s = s; }); }
const fill = C.fill = (root) => root.querySelectorAll(".ctv-pic:empty").forEach((e) => see.observe(e));
// a slide moves while the mouse is on it
document.addEventListener("mouseover", (e) => { const c = e.target.closest && e.target.closest("[data-mv]"); if (!c || c._on) return; const p = c.querySelector(".ctv-pic"); if (!p || !p._s) return; c._on = setTimeout(() => { p.innerHTML = D.draw(p._s, "edit"); }, 250); c.addEventListener("mouseleave", () => { clearTimeout(c._on); c._on = 0; if (p.isConnected) p.innerHTML = D.draw(p._s, "small"); }, { once: true }); });
setInterval(() => { document.querySelectorAll(".ctv-pic").forEach((p) => { if (p._s && p._s.o.some((o) => D.live(o.t))) D.tick(p, () => p._s); }); }, 1000);

/* ---------------- the week ---------------- */
function draw() {
  if (!ready) return; const a = dayIso(0), b = dayIso(4), da = P.day(a), db = P.day(b), m = (d) => d.toLocaleDateString("en-US", { month: "long" });
  $("ctvWeek").textContent = m(da) + " " + da.getDate() + " to " + (m(da) === m(db) ? "" : m(db) + " ") + db.getDate(); $("ctvNow").hidden = mon === home();
  const T = today(), S = P.st.set, off = DAYS.map((_, i) => P.off(dayIso(i)));
  const offName = (i) => { const e = P.events(dayIso(i)).find((x) => x.off); return e ? e.t.replace(/\s*\n\s*/g, " ") : "No school"; };
  let h = '<div class="ctv-t" role="table" aria-label="What plays each day"><div class="ctv-r ctv-hr" role="row"><div class="ctv-l" role="columnheader"><b>Kind of day</b><button type="button" class="ctv-a" data-a="kinds">Add or change kinds</button></div>' + DAYS.map((d, i) => {
    const iso = dayIso(i), k = P.kindOf(iso), own = P.dayOf(iso).k; return '<div class="ctv-c' + (iso === T ? " today" : "") + (off[i] ? " off" : "") + '" role="columnheader"><div class="ctv-d"><b>' + d.slice(0, 3) + " " + short(iso) + "</b>" + (iso === T ? "<em>Today</em>" : "") + (off[i] ? "" : '<a class="ctv-a" href="/tv.html?day=' + iso + '" target="_blank" rel="noopener" title="Plays ' + d + '&#39;s slides in a new tab">Play</a>') + "</div>" +
      (off[i] ? "<span>" + E(offName(i)) + "</span>" : '<select data-kind="' + i + '" aria-label="Kind of day on ' + d + '"><option value="">' + E(P.autoKind(iso).n) + (own ? " (usual)" : "") + "</option>" + P.kinds().filter((x) => x !== P.autoKind(iso) || own === x.id).map((x) => '<option value="' + E(x.id) + '"' + (own === x.id ? " selected" : "") + ">" + E(x.n) + "</option>").join("") + '<option value="+">+ Add a kind of day...</option></select>') + "</div>";
  }).join("") + "</div>";
  for (const r of S.rows || P.ROWS) {
    if ((S.no || {})[r]) continue;
    h += '<div class="ctv-r" role="row"><div class="ctv-l" role="rowheader"><b>' + ROWN[r][0] + "</b><small>" + ROWN[r][1] + "</small></div>" + DAYS.map((d, i) => {
      const iso = dayIso(i); if (off[i]) return '<div class="ctv-c off" role="cell"></div>'; const ids = P.cell(iso, r), s = ids.map((id) => r === "sched" ? P.sched(iso) : r === "joke" ? P.joke(id) : P.slide(id)).filter(Boolean), gone = s.length && s.every((x) => P.ended(x, new Date(iso + "T08:00")));
      return '<div class="ctv-c' + (iso === T ? " today" : "") + '" role="cell"><button type="button" class="ctv-s' + (s.length > 1 ? " two" : "") + '" data-a="cell" data-r="' + r + '" data-i="' + i + '" data-mv aria-label="' + ROWN[r][0] + " on " + d + ": " + E(s.map((x) => x.n || "").join(", ") || "none") + '. Click to change it.">' + (s.length ? s.slice(0, 2).map((x) => pic(x)).join("") + (s.length > 2 ? "<i>+" + (s.length - 2) + "</i>" : "") + (gone ? "<i>Countdown is over</i>" : "") : '<span class="ctv-none">' + (r === "joke" && !P.dayOf(iso).nj ? iso < T ? "" : "No unused jokes" : "None") + "</span>") + "</button></div>";
    }).join("") + "</div>";
  }
  const w = P.week(mon), pk = (w.pk || []).filter((x) => { const s = P.slide(x.id); return s && s.c === "ann"; });
  h += '<div class="ctv-bar"><h2>Announcements</h2><span>' + (pk.length ? "Click a day to turn a slide on or off. They play in this order." : "Nothing picked for this week yet.") + '</span><button type="button" class="btn" data-a="pick" data-c="ann">+ Choose announcements</button></div>';
  pk.forEach((x, n) => {
    const s = P.slide(x.id); h += '<div class="ctv-r ctv-ann" role="row" data-id="' + x.id + '"><div class="ctv-l" role="rowheader"><button type="button" class="ctv-a ctv-n" data-a="edit" data-id="' + x.id + '" title="Edit this slide">' + E(s.n) + '</button><span class="ctv-mini"><button type="button" class="ctv-sq" data-a="up" data-id="' + x.id + '" aria-label="Move up"' + (n ? "" : " disabled") + '>&#9650;</button><button type="button" class="ctv-sq" data-a="down" data-id="' + x.id + '" aria-label="Move down"' + (n < pk.length - 1 ? "" : " disabled") + '>&#9660;</button><button type="button" class="ctv-a bad" data-a="drop" data-id="' + x.id + '">Remove</button></span><label class="ctv-chk"><input type="checkbox" data-rep="' + x.id + '"' + (x.r ? " checked" : "") + "> Every week</label></div>" + DAYS.map((d, i) => off[i] ? '<div class="ctv-c off" role="cell"></div>' : '<div class="ctv-c' + (dayIso(i) === T ? " today" : "") + '" role="cell"><button type="button" class="ctv-s' + (x.d[i] === "1" ? "" : " no") + '" data-a="tick" data-id="' + x.id + '" data-i="' + i + '" data-mv aria-pressed="' + (x.d[i] === "1") + '" aria-label="' + E(s.n) + " on " + d + '">' + (x.d[i] === "1" ? pic(s) : '<span class="ctv-none">+</span>') + "</button></div>").join("") + "</div>";
  });
  if (!pk.length) { const before = Object.keys(P.st.w).filter((k) => k < mon && (P.st.w[k].pk || []).length).sort().pop(); h += '<div class="ctv-empty"><button type="button" class="ctv-b alt" data-a="pick" data-c="ann">Open the pictures of your announcement slides</button>' + (before ? '<button type="button" class="ctv-b alt" data-a="last" data-v="' + before + '">Use the ones from the week of ' + short(before) + "</button>" : "") + "</div>"; }
  $("ctvApp").innerHTML = h + "</div>"; fill($("ctvApp")); drawTv();
}
C.draw = draw;
const home = () => { let d = today(); if (P.wd(d) === 6) d = P.add(d, 2); else if (P.wd(d) === 0) d = P.add(d, 1); let m = P.monday(d); for (let n = 0; n < 12 && [0, 1, 2, 3, 4].every((i) => P.off(P.add(m, i))); n++) m = P.add(m, 7); return m; };
function drawTv() {
  const a = tvs.at, s = a && (a.id === "sched" ? { n: "the schedule" } : P.slide(a.id)), on = tvs.n > 0;
  $("ctvTv").innerHTML = '<span class="ctv-dot' + (on ? " on" : "") + '"></span><span class="ctv-now">' + (on ? "<b>TV is on.</b> " + (a && a.blank ? "The screen is dark." : s ? "Now: " + E(s.n) + " (" + a.n + " of " + a.of + ")" : "") : '<b>TV is off.</b> <button type="button" class="ctv-a" data-a="tvhelp">How to open it</button>') + "</span>" + (on ? '<button type="button" class="ctv-sq" data-a="cmd" data-v="prev" aria-label="TV: the slide before">&#9664;</button><button type="button" class="ctv-sq wide" data-a="cmd" data-v="' + (a && (a.hold || a.blank) ? "play" : "hold") + '">' + (a && (a.hold || a.blank) ? "Play" : "Pause") + '</button><button type="button" class="ctv-sq" data-a="cmd" data-v="next" aria-label="TV: the next slide">&#9654;</button>' + (a && a.blank ? "" : '<button type="button" class="ctv-sq wide" data-a="cmd" data-v="blank">Dark</button>') : "");
}

/* ---------------- pictures of all the slides, with M T W TH F ---------------- */
let pk = { c: "ann", q: "" };
const days = (id) => { const x = (P.week(mon).pk || []).find((q) => q.id === id); return x ? x.d : "00000"; };
function tick(id, i, all) {
  weekTo("", (w) => {
    let x = w.pk.find((q) => q.id === id); if (!x) w.pk.push(x = { id, d: "00000" }); const school = [0, 1, 2, 3, 4].filter((k) => !P.off(dayIso(k)));
    if (all) { const on = school.every((k) => x.d[k] === "1"); x.d = [0, 1, 2, 3, 4].map((k) => !on && school.includes(k) ? "1" : "0").join(""); } else x.d = [...x.d].map((v, k) => k === i ? (v === "1" ? "0" : "1") : v).join("");
    // a slide turned off on every day in the pictures leaves the week
    if (x.d === "00000" && $("ctvDlg").open) w.pk = w.pk.filter((q) => q !== x);
  });
}
const dayBtns = (id) => '<span class="ctv-dd" role="group" aria-label="Days">' + LET.map((l, i) => '<button type="button" data-a="ptick" data-id="' + id + '" data-i="' + i + '" aria-label="' + DAYS[i] + '" aria-pressed="' + (days(id)[i] === "1") + '"' + (P.off(dayIso(i)) ? ' disabled title="No school"' : "") + ">" + l + "</button>").join("") + '<button type="button" class="all" data-a="pall" data-id="' + id + '">All</button></span>';
function picker(c, keep) {
  if (c) pk.c = c; const d = $("ctvDlg"), top = keep && d.querySelector(".ctv-cards") ? d.scrollTop : 0;
  open(head("Pick slides for " + $("ctvWeek").textContent, '<span class="ctv-tabs">' + ["ann", "unit", "clock"].map((k) => '<button type="button" data-a="ptab" data-c="' + k + '" aria-pressed="' + (pk.c === k) + '">' + KINDN[k] + "</button>").join("") + '</span><input type="search" id="pkQ" placeholder="Find a slide" aria-label="Find a slide" value="' + E(pk.q) + '">') +
    '<p class="ctv-tip">Click the days each slide should play. Drag a slide to sort them, or click <b>To the top</b>: the ones you use most can be first.' + (pk.c === "unit" ? " With no unit slide picked, the one for that day's topic in your Lesson Plans plays." : pk.c === "clock" ? " You can pick a clock and a countdown for the same day." : "") + '</p><div class="ctv-cards" id="pkCards">' + cards() + "</div>", "wide", () => picker(null, true)); d.scrollTop = top;
}
const cards = () => { const q = pk.q.toLowerCase().trim(), l = P.list(pk.c).filter((id) => { const s = P.slide(id); return !q || (s.n + " " + s.o.map((o) => o.t || "").join(" ")).toLowerCase().includes(q); }); return l.map((id) => card(id)).join("") || '<p class="ctv-tip">No slide has those words.</p>'; };
const card = (id) => { const s = P.slide(id); return '<div class="ctv-card' + (days(id) !== "00000" ? " on" : "") + '" data-id="' + id + '" draggable="true"><button type="button" class="ctv-s" data-a="edit" data-id="' + id + '" data-mv aria-label="Edit ' + E(s.n) + '">' + pic(s) + "</button>" + dayBtns(id) + '<div class="ctv-cn"><b>' + E(s.n) + '</b><span><button type="button" class="ctv-a" data-a="top" data-id="' + id + '">To the top</button><button type="button" class="ctv-a" data-a="edit" data-id="' + id + '">Edit</button></span></div></div>'; };
const order = C.order = (c, l, msg) => setTo(msg || "", { order: { ...(P.st.set.order || {}), [c]: l } });
let drag = null;
$("ctvDlg").addEventListener("dragstart", (e) => { const c = e.target.closest && e.target.closest(".ctv-card[draggable]"); if (!c) return; drag = c; c.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", c.dataset.id); } catch (x) { /* fine */ } });
$("ctvDlg").addEventListener("dragover", (e) => { if (!drag) return; const c = e.target.closest(".ctv-card"); e.preventDefault(); if (!c || c === drag) return; const r = c.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2; if (after ? c.nextSibling !== drag : c.previousSibling !== drag) c.parentNode.insertBefore(drag, after ? c.nextSibling : c); });
$("ctvDlg").addEventListener("drop", (e) => { if (drag) e.preventDefault(); });
$("ctvDlg").addEventListener("dragend", () => {
  if (!drag) return; drag.classList.remove("drag"); const c = drag.parentNode.dataset.c || pk.c, seen = [...drag.parentNode.querySelectorAll(".ctv-card")].map((x) => x.dataset.id), all = P.list(c), id = drag.dataset.id; drag = null;
  const at = seen.indexOf(id), rest = all.filter((x) => x !== id), before = seen[at + 1]; rest.splice(before ? rest.indexOf(before) : rest.indexOf(seen[at - 1]) + 1, 0, id); if (rest.join() !== all.join()) order(c, rest, "Moved.");
});

/* ---------------- the schedule of one day ---------------- */
let sc = { i: 0, gap: null };
const h24 = (t) => { const m = P.mins(t); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }, h12 = (v) => { const [h, m] = v.split(":").map(Number); return (h > 12 ? h - 12 : h || 12) + ":" + String(m).padStart(2, "0"); };
C.h24 = h24; C.h12 = h12;
const WORDS = ["Brunch", "DEAR", "Lunch", "CAASPP", "DRILL", "Assembly", "Registration", "Rally"];
// The rows of a schedule, used for one day and for a kind of day
const rowsHtml = C.rowsHtml = (rows, per) => { let n = 0; return '<table class="ctv-rows"><thead><tr><th>What</th><th>Starts</th><th>Ends</th><th></th></tr></thead><tbody>' + rows.map((r, i) => { const p = r[0] === "P", k = p ? n++ : 0, nm = p ? (per ? "Per. " + (per[k] || k + 1) : ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"][k] + " period") : r[0], list = WORDS.includes(nm) || p ? WORDS : WORDS.concat(nm); return '<tr data-row="' + i + '"><td><select data-w="n" aria-label="What row ' + (i + 1) + ' is"><option value="P"' + (p ? " selected" : "") + ">" + (p ? nm : "A period") + "</option>" + list.map((w) => "<option" + (w === nm ? " selected" : "") + ">" + E(w) + "</option>").join("") + '<option value="+">Something else...</option></select></td><td><input type="time" data-w="a" value="' + h24(r[1]) + '" aria-label="Starts"></td><td><input type="time" data-w="b" value="' + h24(r[2]) + '" aria-label="Ends"></td><td><button type="button" class="ctv-a" data-a="rowadd" data-i="' + i + '" title="Add a row under this one">+ Row</button><button type="button" class="ctv-a bad" data-a="rowdel" data-i="' + i + '">Delete</button></td></tr>'; }).join("") + "</tbody></table>"; };
const gapHtml = C.gapHtml = (g) => { if (!g) return ""; const p = g.rows[g.i - 1], x = g.rows[g.i + 1], r = g.rows[g.i], name = (q) => q[0] === "P" ? "the period before it" : q[0]; return '<div class="ctv-gap" role="status"><b>' + E(r[0] === "P" ? "The period" : r[0]) + " is gone. What about its time?</b>" + (p ? '<button type="button" class="ctv-b alt" data-a="gap" data-v="stretch">Stretch ' + E(name(p)) + " to " + (x ? x[1] : r[2]) + "</button>" : "") + (x ? '<button type="button" class="ctv-b alt" data-a="gap" data-v="up">Start everything after it ' + (P.mins(x[1]) - P.mins(r[1])) + " minutes earlier</button>" : "") + '<button type="button" class="ctv-b link" data-a="gap" data-v="">Leave the other times alone</button></div>'; };
C.rowSet = (rows, i, w, v) => { const r = rows.map((x) => x.slice()); if (w === "n") r[i][0] = v; else if (v) r[i][w === "a" ? 1 : 2] = h12(v); return r; };
C.rowAdd = (rows, i) => { const r = rows.map((x) => x.slice()), a = P.mins(r[i][2]), b = r[i + 1] ? Math.max(a + 5, P.mins(r[i + 1][1])) : a + 30; r.splice(i + 1, 0, ["DEAR", P.hm(a), P.hm(b)]); return r; };
function sched(i) {
  sc.i = i; const iso = dayIso(i), own = P.dayOf(iso), rows = P.rowsOf(iso), per = P.perOf(iso, P.kindOf(iso)), look = P.lookOf(iso), wd = P.wd(iso), d = $("ctvDlg"), top = d.scrollTop;
  open(head("Schedule for " + DAYS[i] + " " + short(iso)) + '<div class="ctv-two"><div><div class="ctv-big">' + pic(P.sched(iso), "edit") + '</div><p class="ctv-tip">' + E(P.kindOf(iso).n) + (own.rows ? ", changed for this day" : "") + '. The date and times are never typed on the slide: they fill in from here.</p><div class="ctv-line">' + (own.rows ? '<button type="button" class="ctv-b alt" data-a="rowsback">Back to the usual times</button><button type="button" class="ctv-b alt" data-a="rowskind">Keep this as a new kind of day</button>' : "") + '<button type="button" class="ctv-b alt" data-a="nosched">' + (own.ns ? "Show the schedule this day" : "No schedule slide this day") + "</button></div></div><div>" + gapHtml(sc.gap) + rowsHtml(rows, per) + '</div></div><div class="ctv-h"><h3>Its look</h3><button type="button" class="ctv-b alt" data-a="edit" data-id="' + look + '">Edit this look</button>' + ((P.st.set.looks || P.lib.day)[wd - 1] === look ? "<span>This is the look for every " + DAYS[i] + ".</span>" : '<button type="button" class="ctv-b alt" data-a="lookall">Use this look every ' + DAYS[i] + "</button>") + '<button type="button" class="ctv-b alt" data-a="newlook">+ New look</button></div><div class="ctv-strip">' + P.list("look").map((id) => '<button type="button" class="ctv-s" data-a="look" data-id="' + id + '" data-mv aria-pressed="' + (id === look) + '" title="' + E(P.slide(id).n) + '">' + pic(D.forDay(P.slide(id), iso, P.lines(rows, per))) + "</button>").join("") + "</div>", "wide", () => sched(i)); d.scrollTop = top;
}
const rowsTo = (rows, msg) => { dayTo(msg, sc.i, { rows }); sched(sc.i); };

/* ---------------- jokes ---------------- */
let jk = { i: 0, q: "", show: "new" };
function jokes(i, keep) {
  jk.i = i; const iso = dayIso(i), d = $("ctvDlg"), top = keep ? d.scrollTop : 0, id = P.jokeOf(iso), used = P.used(today()), own = P.dayOf(iso), q = jk.q.toLowerCase().trim(), all = P.list("joke"), fresh = all.filter((j) => !used[j]), l = (jk.show === "new" ? fresh : all.filter((j) => used[j])).filter((j) => !q || P.slide(j).n.toLowerCase().includes(q));
  open(head("Joke for " + DAYS[i] + " " + short(iso), '<span class="ctv-tabs"><button type="button" data-a="jtab" data-v="new" aria-pressed="' + (jk.show === "new") + '">Not used yet (' + fresh.length + ')</button><button type="button" data-a="jtab" data-v="old" aria-pressed="' + (jk.show === "old") + '">Used (' + (all.length - fresh.length) + ')</button></span><input type="search" id="jkQ" placeholder="Find a joke" aria-label="Find a joke" value="' + E(jk.q) + '">') +
    '<div class="ctv-line ctv-pad2">' + (own.nj ? "<b>No joke this day.</b>" : id ? "<b>Now: " + E(P.slide(id).n) + "</b>" : "") + (own.jk || own.nj ? '<button type="button" class="ctv-b alt" data-a="jauto">Use the next unused joke</button>' : "") + (own.nj ? "" : '<button type="button" class="ctv-b alt" data-a="jnone">No joke this day</button>') + '<button type="button" class="ctv-b alt" data-a="jbg">Backgrounds for the jokes</button><button type="button" class="btn" data-a="newjoke">+ New joke</button></div><p class="ctv-tip">' + (jk.show === "new" ? "Each school day takes the next one by itself, and after its day it moves to Used. Click a joke to use it on " + DAYS[i] + "." : "These do not come up again by themselves. Click one to use it anyway, or put it back with the unused ones.") + '</p><div class="ctv-cards" id="jkCards">' + l.map((j) => '<div class="ctv-card' + (j === id ? " on" : "") + '"><button type="button" class="ctv-s" data-a="jset" data-id="' + j + '" data-mv aria-label="Use this joke: ' + E(P.slide(j).n) + '">' + pic(P.joke(j)) + '</button><div class="ctv-cn"><span><button type="button" class="ctv-a" data-a="edit" data-id="' + j + '">Edit</button>' + (used[j] ? '<button type="button" class="ctv-a" data-a="jback" data-id="' + j + '">Put it back with the unused</button>' + (used[j] !== 1 ? "<small>Shown " + short(used[j]) + "</small>" : "") : '<button type="button" class="ctv-a" data-a="jout" data-id="' + j + '">Mark as used</button>') + "</span></div></div>").join("") + "</div>", "wide", () => jokes(i, true)); d.scrollTop = top;
}

/* ---------------- settings ---------------- */
const num = (id, v, lo, hi, step, unit) => '<span class="ctv-num"><button type="button" class="ctv-sq" data-a="num" data-k="' + id + '" data-v="' + Math.max(lo, v - step) + '" aria-label="Less">&minus;</button><b>' + v + " " + unit + '</b><button type="button" class="ctv-sq" data-a="num" data-k="' + id + '" data-v="' + Math.min(hi, v + step) + '" aria-label="More">+</button></span>';
function settings() {
  const S = P.st.set, tr = S.tr || "fade", rows = S.rows || P.ROWS, l = S.jbg || [];
  open(head("Settings") + '<div class="ctv-pad ctv-set"><section><h3>Time on the TV</h3><div class="ctv-sl"><span>Each slide</span>' + num("secs", S.secs || 12, 4, 60, 1, "seconds") + '</div><div class="ctv-sl"><span>Each joke</span>' + num("jsecs", S.jsecs || 20, 6, 60, 1, "seconds") + '</div><div class="ctv-sl"><span>The punchline waits</span>' + num("jd", S.jd === undefined ? 3 : S.jd, 0, 15, 1, "seconds") + '</div><p>The punchline then comes on the way each slide says (most of yours slide in from the right for 5 seconds). One slide can have its own time: open it with Edit.</p></section><section><h3>From one slide to the next</h3><div class="ctv-tabs">' + [["fade", "Fade"], ["cube", "Cube"], ["none", "Just change"]].map((x) => '<button type="button" data-a="tr" data-v="' + x[0] + '" aria-pressed="' + (tr === x[0]) + '">' + x[1] + "</button>").join("") + "</div><p>Your TV ADS slides used Fade. Your jokes used Cube.</p></section><section><h3>What plays, in order</h3>" + rows.map((r, n) => '<div class="ctv-sl"><label class="ctv-chk"><input type="checkbox" data-norow="' + r + '"' + ((S.no || {})[r] ? "" : " checked") + "> " + ROWN[r][0] + '</label><span><button type="button" class="ctv-sq" data-a="rowup" data-i="' + n + '" aria-label="Earlier"' + (n ? "" : " disabled") + ">&#9650;</button></span></div>").join("") + '<p>Announcements play after these, in the order on the planner. Then it starts over.</p></section><section><h3>Backgrounds for the jokes</h3><p>' + (l.length ? "The jokes take turns with " + l.length + (l.length === 1 ? " background." : " backgrounds.") : "Each joke has the background it was made with.") + '</p><button type="button" class="ctv-b alt" data-a="jbg">Choose backgrounds</button></section><section><h3>The TV itself</h3><p>On the TV&#39;s own device, open</p><p class="ctv-url">' + E(location.host) + '/tv</p><div class="ctv-line"><button type="button" class="ctv-b alt" data-a="copytv">Copy the address</button><a class="ctv-b alt" href="/tv.html" target="_blank" rel="noopener">See it here</a><button type="button" class="ctv-b alt" data-a="tvhelp">Steps</button></div></section></div>', "wide", settings);
}
const tvHelp = () => open(head("Open the slideshow on the TV") + '<div class="ctv-pad"><ol class="ctv-ol"><li>On the TV&#39;s own device, open Chrome.</li><li>Go to <b>' + E(location.host) + "/tv</b> (no sign-in).</li><li>Click anywhere once. It fills the whole screen.</li><li>Leave it on. New days, and every change you make here, show up by themselves.</li></ol><p><b>To have it open by itself each morning:</b> in Chrome on that device, go to Settings, On startup, Open a specific page, Add a new page, and use the same address.</p><p>Keys on that device: arrows = next and back, space = pause, B = dark, F = full screen.</p></div>", "small");

/* ---------------- kinds of day ---------------- */
let kd = { id: "", gap: null };
const kindTo = (msg, k) => { setTo(msg, { kinds: P.kinds().map((x) => x.id === k.id ? k : x) }); kinds(); };
function kinds() {
  const all = P.kinds(), k = all.find((x) => x.id === kd.id) || all[0], d = $("ctvDlg"), top = d.scrollTop; kd.id = k.id; const perAll = P.st.set.per || {};
  open(head("Kinds of day") + '<div class="ctv-kinds"><div class="ctv-kl">' + all.map((x) => '<button type="button" data-a="kpick" data-id="' + E(x.id) + '" aria-pressed="' + (x === k) + '">' + E(x.n) + "</button>").join("") + '<button type="button" class="ctv-plus" data-a="knew">+ New kind of day</button></div><div class="ctv-pad"><div class="ctv-line"><input type="text" id="kdN" value="' + E(k.n) + '" maxlength="50" aria-label="Name"><button type="button" class="ctv-b alt" data-a="kcopy">Make a copy</button><button type="button" class="ctv-b bad" data-a="kdel"' + (all.length < 2 ? " disabled" : "") + '>Delete</button></div>' + gapHtml(kd.gap) + rowsHtml(k.rows, k.per || null) +
    '<h3>When is it used by itself?</h3><div class="ctv-sl"><span>Every</span><span class="ctv-dd">' + LET.map((l, i) => '<button type="button" data-a="kwd" data-i="' + (i + 1) + '" aria-label="' + DAYS[i] + '" aria-pressed="' + (k.wd || []).includes(i + 1) + '">' + l + '</button>').join("") + '</span></div><label class="ctv-sl"><span>When your class calendar says</span><input type="text" id="kdCal" value="' + E(k.cal || "") + '" placeholder="for example: minimum day" maxlength="60"></label><p class="ctv-tip">' + (k === all[0] ? "This is the first one on the list, so it is every other day." : "You can also pick it for any day on the planner.") + '</p><h3>Which periods?</h3><div class="ctv-tabs"><button type="button" data-a="kper" data-v="" aria-pressed="' + !k.per + '">That day&#39;s order</button><button type="button" data-a="kper" data-v="1" aria-pressed="' + !!k.per + '">Always the same ones</button></div>' + (k.per ? '<p class="ctv-tip">Click the periods in the order they meet: <b>' + (k.per.join(", ") || "none yet") + '</b></p><span class="ctv-dd">' + [1, 2, 3, 4, 5, 6].map((n) => '<button type="button" data-a="kpn" data-v="' + n + '" aria-pressed="' + k.per.includes(n) + '">' + n + "</button>").join("") + '<button type="button" class="all" data-a="kpn" data-v="0">Clear</button></span>' : '<table class="ctv-per"><tbody>' + DAYS.map((x, i) => "<tr><th>" + x + "</th>" + (perAll[i + 1] || P.PER[i + 1]).map((n, j) => '<td><button type="button" class="ctv-sq' + (C.swap && C.swap[0] === i && C.swap[1] === j ? " on" : "") + '" data-a="swap" data-i="' + i + '" data-j="' + j + '">' + n + "</button></td>").join("") + "</tr>").join("") + '</tbody></table><p class="ctv-tip">To change a day&#39;s order, click two of its periods and they trade places. This is for every kind of day.</p>') +
    '<h3>Its look</h3><div class="ctv-tabs"><button type="button" data-a="klook" data-id="" aria-pressed="' + !k.look + '">That weekday&#39;s look</button></div><div class="ctv-strip">' + P.list("look").map((id) => '<button type="button" class="ctv-s" data-a="klook" data-id="' + id + '" data-mv aria-pressed="' + (k.look === id) + '" title="' + E(P.slide(id).n) + '">' + pic(D.forDay(P.slide(id), dayIso(0), P.lines(k.rows, k.per || P.PER[1]))) + "</button>").join("") + "</div></div></div>", "wide", kinds); d.scrollTop = top;
}
const newKind = (from, name) => { const id = "k" + Date.now().toString(36); setTo("Added. Change its name and times.", { kinds: [...P.kinds(), { id, n: name || "New kind of day", rows: copy(from) }] }); kd = { id, gap: null }; kinds(); const e = $("kdN"); if (e) { e.focus(); e.select(); } return id; };

/* ---------------- clicks ---------------- */
const A = C.A = {
  close, wk: (b) => { const v = +b.dataset.v; mon = v ? P.add(mon, v) : home(); draw(); topics(); }, kinds: () => { kd.gap = null; kinds(); }, set: settings, tvhelp: tvHelp,
  cmd: (b) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: "cmd", c: b.dataset.v })); }, copytv: () => navigator.clipboard.writeText(location.origin + "/tv").then(() => toast("Copied."), () => toast("It did not copy. The address is " + location.host + "/tv")),
  cell: (b) => { const r = b.dataset.r, i = +b.dataset.i; if (r === "sched") { sc.gap = null; sched(i); } else if (r === "joke") jokes(i); else { pk.q = ""; picker(r); } },
  pick: (b) => { pk.q = ""; picker(b.dataset.c); }, ptab: (b) => { pk.q = ""; picker(b.dataset.c); }, ptick: (b) => { tick(b.dataset.id, +b.dataset.i); again(b); }, pall: (b) => { tick(b.dataset.id, 0, true); again(b); }, tick: (b) => tick(b.dataset.id, +b.dataset.i),
  top: (b) => { order(pk.c, [b.dataset.id, ...P.list(pk.c).filter((x) => x !== b.dataset.id)], "Now it is first."); $("pkCards").prepend(b.closest(".ctv-card")); },
  up: (b) => move(b.dataset.id, -1), down: (b) => move(b.dataset.id, 1), drop: (b) => weekTo("Removed from this week. The slide itself is still with your announcements.", (w) => { w.pk = w.pk.filter((x) => x.id !== b.dataset.id); }),
  last: (b) => weekTo("These are the ones from that week.", (w) => { w.pk = copy(P.st.w[b.dataset.v].pk); }),
  look: (b) => { dayTo("", sc.i, { look: b.dataset.id }); sched(sc.i); }, lookall: () => { const iso = dayIso(sc.i), l = (P.st.set.looks || P.lib.day).slice(), id = P.lookOf(iso); l[P.wd(iso) - 1] = id; const w = copy(P.week(mon)); w.days = w.days || {}; if (w.days[sc.i]) delete w.days[sc.i].look; C.change("This look is now for every " + DAYS[sc.i] + ".", { set: { ...copy(P.st.set), looks: l }, ["w-" + mon]: w }); sched(sc.i); },
  nosched: () => { dayTo("", sc.i, { ns: P.dayOf(dayIso(sc.i)).ns ? 0 : 1 }); sched(sc.i); }, rowsback: () => { sc.gap = null; rowsTo(null, "These are the usual times again."); }, rowskind: () => { const iso = dayIso(sc.i), r = P.rowsOf(iso); dayTo("", sc.i, { rows: null }); const id = newKind(r, P.kindOf(iso).n + " (changed)"); dayTo("", sc.i, { k: id }); },
  rowdel: (b) => { const i = +b.dataset.i, k = !!b.closest(".ctv-kinds"), g = k ? kd : sc, rows = k ? P.kind(kd.id).rows : P.rowsOf(dayIso(sc.i)); if (rows.length < 2) return; g.gap = { rows: copy(rows), i }; const r = P.without(rows, i, ""); if (k) kindTo("", { ...P.kind(kd.id), rows: r }); else rowsTo(r, ""); },
  gap: (b) => { const k = !!b.closest(".ctv-kinds"), g = k ? kd : sc, r = P.without(g.gap.rows, g.gap.i, b.dataset.v); g.gap = null; if (k) kindTo("", { ...P.kind(kd.id), rows: r }); else rowsTo(r, ""); },
  rowadd: (b) => { const k = !!b.closest(".ctv-kinds"); (k ? kd : sc).gap = null; if (k) kindTo("", { ...P.kind(kd.id), rows: C.rowAdd(P.kind(kd.id).rows, +b.dataset.i) }); else rowsTo(C.rowAdd(P.rowsOf(dayIso(sc.i)), +b.dataset.i), ""); },
  jtab: (b) => { jk.show = b.dataset.v; jokes(jk.i); }, jset: (b) => { const back = P.used(today())[b.dataset.id] ? { back: { ...(P.st.set.back || {}), [b.dataset.id]: today() } } : null; if (back) P.st.set = { ...P.st.set, ...back }, save("set"); dayTo("That joke is on " + DAYS[jk.i] + ".", jk.i, { jk: b.dataset.id, nj: 0 }); jokes(jk.i, true); }, jauto: () => { dayTo("", jk.i, { jk: null, nj: 0 }); jokes(jk.i); }, jnone: () => { dayTo("", jk.i, { nj: 1, jk: null }); jokes(jk.i); },
  jback: (b) => { const o = { ...(P.st.set.out || {}) }; delete o[b.dataset.id]; setTo("It is with the unused jokes again.", { out: o, back: { ...(P.st.set.back || {}), [b.dataset.id]: today() } }); jokes(jk.i, true); }, jout: (b) => { const k = { ...(P.st.set.back || {}) }; delete k[b.dataset.id]; setTo("Marked as used.", { back: k, out: { ...(P.st.set.out || {}), [b.dataset.id]: 1 } }); jokes(jk.i, true); },
  num: (b) => { setTo("", { [b.dataset.k]: +b.dataset.v }); settings(); }, tr: (b) => { setTo("", { tr: b.dataset.v }); settings(); }, rowup: (b) => { const i = +b.dataset.i, r = (P.st.set.rows || P.ROWS).slice(); [r[i - 1], r[i]] = [r[i], r[i - 1]]; setTo("", { rows: r }); settings(); },
  kpick: (b) => { kd = { id: b.dataset.id, gap: null }; C.swap = null; kinds(); $("ctvDlg").scrollTop = 0; }, knew: () => newKind(P.kinds()[0].rows), kcopy: () => { const k = P.kind(kd.id); newKind(k.rows, k.n + " (copy)"); }, kdel: () => { const k = P.kind(kd.id); setTo(k.n + " is deleted.", { kinds: P.kinds().filter((x) => x.id !== kd.id) }); kd = { id: "", gap: null }; kinds(); },
  kwd: (b) => { const k = copy(P.kind(kd.id)), n = +b.dataset.i, on = (k.wd || []).includes(n); k.wd = on ? k.wd.filter((x) => x !== n) : [...(k.wd || []), n]; setTo("", { kinds: P.kinds().map((x) => x.id === k.id ? k : on ? x : { ...x, wd: (x.wd || []).filter((y) => y !== n) }) }); kinds(); },
  kper: (b) => { const k = copy(P.kind(kd.id)); if (b.dataset.v) k.per = k.per || [1, 2, 3, 4, 5, 6].slice(0, k.rows.filter((r) => r[0] === "P").length); else delete k.per; kindTo("", k); }, kpn: (b) => { const k = copy(P.kind(kd.id)), n = +b.dataset.v; k.per = !n ? [] : k.per.includes(n) ? k.per.filter((x) => x !== n) : [...k.per, n]; kindTo("", k); }, klook: (b) => { const k = copy(P.kind(kd.id)); if (b.dataset.id) k.look = b.dataset.id; else delete k.look; kindTo("", k); },
  swap: (b) => { const i = +b.dataset.i, j = +b.dataset.j, s = C.swap; if (!s || s[0] !== i || s[1] === j) { C.swap = s && s[0] === i && s[1] === j ? null : [i, j]; return kinds(); } const all = { ...P.PER, ...(P.st.set.per || {}) }, l = all[i + 1].slice(); [l[s[1]], l[j]] = [l[j], l[s[1]]]; C.swap = null; setTo("Those two periods traded places on " + DAYS[i] + ".", { per: { ...(P.st.set.per || {}), [i + 1]: l } }); kinds(); }
};
const again = (b) => { const c = b.closest(".ctv-card"), id = b.dataset.id; if (!c) return; c.classList.toggle("on", days(id) !== "00000"); c.querySelectorAll('[data-a="ptick"]').forEach((x) => x.setAttribute("aria-pressed", days(id)[x.dataset.i] === "1")); };
const move = (id, by) => weekTo("", (w) => { const l = w.pk.filter((x) => { const s = P.slide(x.id); return s && s.c === "ann"; }), i = l.findIndex((x) => x.id === id), o = l[i + by]; if (!o) return; const a = w.pk.indexOf(l[i]), b = w.pk.indexOf(o); [w.pk[a], w.pk[b]] = [w.pk[b], w.pk[a]]; });
$("ctv").addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b, e); });
$("ctv").addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.kind !== undefined) { const i = +t.dataset.kind; if (t.value === "+") { t.value = P.dayOf(dayIso(i)).k || ""; const id = newKind(P.kindOf(dayIso(i)).rows); dayTo("", i, { k: id }); return; } dayTo("", i, { k: t.value || null, rows: null }); const b = P.dayOf(dayIso(i)); if (b.look && P.kindOf(dayIso(i)).look) dayTo("", i, { look: null }); return; }
  if (t.dataset.rep) weekTo(t.checked ? "It comes back every week, on the same days." : "Only this week.", (w) => { const x = w.pk.find((q) => q.id === t.dataset.rep); if (t.checked) x.r = 1; else delete x.r; });
  if (t.dataset.norow) { const no = { ...(P.st.set.no || {}) }; if (t.checked) delete no[t.dataset.norow]; else no[t.dataset.norow] = 1; setTo("", { no }); }
  if (t.dataset.w) {
    const k = !!t.closest(".ctv-kinds"), i = +t.closest("[data-row]").dataset.row, rows = k ? P.kind(kd.id).rows : P.rowsOf(dayIso(sc.i)), put = (v) => { const r = C.rowSet(rows, i, t.dataset.w, v); (k ? kd : sc).gap = null; if (k) kindTo("", { ...P.kind(kd.id), rows: r }); else rowsTo(r, ""); };
    if (t.value === "+") return ask("What is this row?", '<input type="text" id="askT" maxlength="24" aria-label="Name of the row">', [["Cancel", () => (k ? kinds() : sched(sc.i)), "alt"], ["Use it", () => { const v = askV.trim(); if (v) put(v); else if (k) kinds(); else sched(sc.i); }]]), $("askT").oninput = (q) => { askV = q.target.value; }, askV = "", $("askT").focus();
    put(t.value);
  }
  if (t.id === "kdN") { const v = t.value.replace(/\s+/g, " ").trim(); if (v) kindTo("", { ...P.kind(kd.id), n: v }); }
  if (t.id === "kdCal") { const x = copy(P.kind(kd.id)); x.cal = t.value.replace(/\s+/g, " ").trim(); if (!x.cal) delete x.cal; kindTo(x.cal ? "Days whose calendar box has those words are now this kind." : "", x); }
});
let askV = "", qt = 0;
$("ctv").addEventListener("input", (e) => { if (e.target.id === "pkQ") { pk.q = e.target.value; clearTimeout(qt); qt = setTimeout(() => { $("pkCards").innerHTML = cards(); fill($("pkCards")); }, 150); } if (e.target.id === "jkQ") { jk.q = e.target.value; clearTimeout(qt); qt = setTimeout(() => { const at = e.target.selectionStart; jokes(jk.i); const q = $("jkQ"); q.focus(); q.setSelectionRange(at, at); }, 250); } });
C.back = () => { if (reopen) reopen(); };

/* ---------------- the live line: the TV, and his other computers ---------------- */
let ws = null, tries = 0, pinger = 0;
function listen() {
  clearInterval(pinger); try { ws = new WebSocket(location.origin.replace(/^http/, "ws") + "/api/tv/ws"); } catch (e) { return setTimeout(listen, 30000); }
  ws.onopen = () => { tries = 0; pinger = setInterval(() => { try { ws.send("ping"); } catch (e) { /* closing */ } }, 25000); };
  ws.onmessage = (e) => { if (e.data === "pong") return; let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === "tvs") { tvs = { n: m.n, at: m.at }; drawTv(); }
    if (m.t === "put" && !(V[m.key] >= m.v) && !wait[m.key] && !busy[m.key]) { V[m.key] = m.v; here(m.key, m.val); draw(); C.back(); } };
  ws.onclose = () => { clearInterval(pinger); tvs = { n: 0, at: null }; if (ready) drawTv(); setTimeout(listen, Math.min(30000, 2000 * ++tries)); };
}

/* ---------------- who is looking, loading ---------------- */
const msg = (t, bad) => { const s = $("ctvMsg"); s.textContent = t || ""; s.className = "cp-msg" + (bad ? " bad" : ""); s.hidden = !t; };
function locked() {
  const sv = Boolean(window.PS8Pass.studentView && window.PS8Pass.studentView()); $("ctvLockedText").textContent = sv ? "You are in student view, and students can't open this page." : "This page is only for Mr. LaMarr. Sign in with the teacher password to see your slides.";
  $("ctvSignIn").textContent = sv ? "Leave student view" : "Teacher sign in"; $("ctvLocked").hidden = false; $("ctvApp").hidden = true; document.body.classList.add("ctv-out"); msg(""); stat("");
}
// each day's topic, from the Lesson Plans
function topics() { if (!plan || !window.PS8Agenda) return; try { P.topics = Object.fromEntries(window.PS8Agenda.agendaFor(plan, P.add(mon, 6)).days.map((d) => [d.d, d.topic])); } catch (e) { P.topics = {}; } draw(); }
let loading = false;
function load() {
  if (loading) return; loading = true;
  return Promise.all([C.api("GET", "lesson-plans"), fetch("/assets/tv/library.json").then((r) => r.json()), C.api("GET", "tv"), C.api("GET", "calendar").catch(() => ({}))]).then(([lp, lib, st, cal]) => {
    plan = lp.plan; P.lib = lib; D.media = lib.media; D.fonts = lib.fonts; for (const k in st.items) { V[k] = st.items[k].v; here(k, st.items[k].val); } P.setCal((cal.cal || cal).years);
    ready = true; const q = new URLSearchParams(location.search).get("week"); mon = /^\d{4}-\d\d-\d\d$/.test(q || "") ? P.monday(q) : home(); document.body.classList.remove("ctv-out"); msg(""); stat(""); $("ctvLocked").hidden = true; $("ctvApp").hidden = false; topics(); draw(); listen();
    const jk2 = P.freeze(today()); if (jk2) { P.st.set = { ...P.st.set, jk: jk2 }; save("set"); }   // the jokes whose day has come are written down as used
  }, (err) => { if (err.status === 401) return locked(); msg(err.message + " Reload the page to try again.", true); }).then(() => { loading = false; });
}
function look(v) { if (v && v.teacher) { if (!ready) load(); else if ($("ctvApp").hidden) { $("ctvLocked").hidden = true; $("ctvApp").hidden = false; document.body.classList.remove("ctv-out"); } return; } if (v && v.checked === false) return; if (ready && (Object.keys(wait).length || (C.dirty && C.dirty()))) return; locked(); }
$("ctvSignIn").onclick = () => { if (window.PS8Pass.studentView && window.PS8Pass.studentView()) window.PS8Pass.setStudentView(false); else window.PS8Pass.teacherSignIn(); };
C.iso = dayIso; C.mon = () => mon; C.sample = (s) => D.forDay(s, dayIso(0), P.lines(P.kinds()[0].rows, P.PER[1]), s.id); C.today = today; C.addTo = (id, d) => weekTo("", (w) => { if (!w.pk.some((x) => x.id === id)) w.pk.push({ id, d: d || "00000" }); });
function start() { window.PS8Pass.onChange(look); look(window.PS8Pass.view()); }
if (window.PS8Pass) start(); else document.addEventListener("DOMContentLoaded", start);
})();

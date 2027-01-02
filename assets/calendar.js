/* ============================================================
   The class calendar (calendar.html), Donny 2026-12-31: his Google Slides calendar as a page of the site.

   - Students see one school year: the newest one he shows that has started (a year starts counting on July 1, so a
     new one takes over by itself in the summer). It opens on this month; in July, and outside the school year, on the
     cover. Each month has its own address (/calendar#oct, /calendar#cover).
   - Signed in with the teacher password (not in Student view), a click on a day opens it: words, a picture, a link,
     a hidden link (his Easter eggs), No school, a last day (breaks), and a weekly repeat. Words and pictures can be
     dragged to another day. Every change saves by itself, with Undo.
   - New school year makes the next one from this one: the days off come from his Lesson Plans' school calendar when it
     has that year (else from the usual pattern), and everything else lands on the same weekday of the same week of
     school. He checks the list, and the new year stays hidden from students until he presses Show students.

   The calendar is kept on the site (/api/calendar, server/worker.js). Until the first save the page shows
   calendar/start.json, which is what was on his slides. An event:
     {id, d: day, e: last day (breaks), t: words, img, alt: the picture's name, u: link, hide: hidden link (an Easter
      egg: on the picture at x, y in percent, else on the last emoji in the words, else on the day's number),
      off: no school, k: "first" or "last" day of school}
   ============================================================ */
(() => {
"use strict";

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const nid = () => "e" + Math.random().toString(36).slice(2, 10);
const copy = (v) => JSON.parse(JSON.stringify(v));

/* ---------------- days: always "2026-08-11" ---------------- */
const D = (s) => new Date(s + "T00:00:00Z");
const iso = (d) => d.toISOString().slice(0, 10);
const plus = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const dow = (s) => D(s).getUTCDay();
const weekday = (s) => dow(s) > 0 && dow(s) < 6;
const monday = (s) => plus(s, -((dow(s) + 6) % 7));
const daysApart = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const fmt = (s, o) => D(s).toLocaleDateString("en-US", Object.assign({timeZone:"UTC"}, o));
const long = (s) => fmt(s, {weekday:"long", month:"long", day:"numeric"});
const short = (s) => fmt(s, {weekday:"short", month:"short", day:"numeric"});
const span = (a, b) => b && b > a ? short(a) + " to " + short(b) : short(a);
const TODAY = (() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); })();
// the nth weekday (1 = Monday) of a month; n = -1 is the last one
const nth = (y, m, wd, n) => {
  if (n < 0) { let s = iso(new Date(Date.UTC(y, m, 0))); while (dow(s) !== wd) s = plus(s, -1); return s; }
  let s = iso(new Date(Date.UTC(y, m - 1, 1))); while (dow(s) !== wd) s = plus(s, 1); return plus(s, 7 * (n - 1));
};

const MONTHS = [["aug",8],["sep",9],["oct",10],["nov",11],["dec",12],["jan",1],["feb",2],["mar",3],["apr",4],["may",5],["jun",6]];
const y0 = (key) => +key.slice(0, 4);
const keyOf = (y) => y + "-" + String((y + 1) % 100).padStart(2, "0");
const monthName = (i) => fmt("2026-" + String(MONTHS[i][1]).padStart(2, "0") + "-15", {month:"long"});
const monthStart = (key, i) => (y0(key) + (MONTHS[i][1] < 8 ? 1 : 0)) + "-" + String(MONTHS[i][1]).padStart(2, "0") + "-01";
const inYear = (key, d) => d >= monthStart(key, 0) && d <= (y0(key) + 1) + "-06-30";
const monthOf = (key, d) => inYear(key, d) ? MONTHS.findIndex((m) => m[1] === +d.slice(5, 7)) : -1;

/* ---------------- what is on the page ---------------- */
let S = null, base = 0, year = "", at = -1, teacher = false, plans = null, undo = [], loadedAs = null;
const app = $("#cal"), strip = $("#calStrip"), dlg = $("#calDlg");
const Y = () => S.years[year];
const endOf = (e) => e.e || e.d;
const on = (d, list) => (list || Y().events).filter((e) => e.d <= d && d <= endOf(e));
const nameOf = (e) => e.t.replace(/\s*\n\s*/g, " ") || e.alt || (e.u ? "Hidden link" : "Picture");

function pickYear() {
  const keys = Object.keys(S.years).filter((k) => S.years[k].show).sort();
  const started = keys.filter((k) => y0(k) + "-07-01" <= TODAY);
  return started.pop() || keys[0] || Object.keys(S.years).sort()[0];
}
function fromHash() {
  const h = location.hash.slice(1).toLowerCase();
  const i = MONTHS.findIndex((m) => m[0] === h);
  return i >= 0 ? i : h === "cover" ? -1 : monthOf(year, TODAY);
}

/* ---------------- drawing ---------------- */
const HOUSE = '<svg viewBox="0 0 48 46" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 23 24 4l8 7V6h7v11l6 6h-5v17a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V23z"/><rect x="19" y="21" width="10" height="10" rx="1"/></svg>';
const out = (u, cls, inner, label) => '<a class="' + cls + '" href="' + esc(u) + '" target="_blank" rel="noopener"' + (label ? ' aria-label="' + esc(label) + '"' : "") + ">" + inner + "</a>";

// His five Easter eggs from the slides moved to the site's Easter eggs (2026-12-31, assets/eggs.js, which draws the spots):
// their old links go, so an egg is never there twice.
const MOVED = /\/e\/2PACX-1v(?:Twaot33UF6|Ra_kZ4OfNS9|QOaqXc6Lygb|RDJEefrTgsc|RCYBDHpsQXw)/;
function noOldEggs(cal) {
  if (cal.cover && MOVED.test(cal.cover.u)) cal.cover.u = "";
  Object.values(cal.years).forEach((y) => y.events.forEach((e) => { if (MOVED.test(e.u)) { delete e.u; delete e.hide; delete e.x; delete e.y; } }));
  return cal;
}

function wordsHTML(e) {
  let t = esc(e.t);
  if (e.u && !e.img) {
    if (!e.hide) t = out(e.u, "", t);
    else {
      const all = Array.from(e.t.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)), last = all[all.length - 1];
      if (last) t = esc(e.t.slice(0, last.index)) + out(e.u, "cal-egg", last[0], "Hidden link") + esc(e.t.slice(last.index + last[0].length));
    }
  }
  return '<div class="cal-ev" data-id="' + e.id + '">' + t + "</div>";
}
const eggOnNumber = (e) => e.u && e.hide && !e.img && !/\p{Extended_Pictographic}/u.test(e.t);

function dayHTML(d, col) {
  const list = on(d), pic = list.find((e) => e.img), words = list.filter((e) => e.t), egg = list.find(eggOnNumber), n = +d.slice(8);
  const cls = ["cal-day", "c" + col, pic ? "pic" : "", list.some((e) => e.off) ? "off" : "", d === TODAY ? "today" : "", pic || words.length ? "" : "empty"].filter(Boolean).join(" ");
  let h = '<div class="' + cls + '" data-d="' + d + '"' + (teacher ? ' tabindex="0" role="button" aria-label="Edit ' + long(d) + '"' : "") + ">";
  if (pic) {
    const img = '<img src="' + esc(pic.img) + '" alt="' + esc(pic.alt || "") + '" draggable="false">';
    h += '<div class="cal-pic" data-id="' + pic.id + '">' + (pic.u && !pic.hide ? out(pic.u, "", img) : img) + "</div>";
    if (pic.u && pic.hide) h += '<a class="cal-spot" style="left:' + pic.x + "%;top:" + pic.y + '%" href="' + esc(pic.u) + '" target="_blank" rel="noopener" aria-label="Hidden link"></a>';
  }
  if (words.length) h += '<div class="cal-words">' + words.map(wordsHTML).join("") + "</div>";
  return h + '<span class="cal-num" data-w="' + fmt(d, {weekday:"short"}) + '">' + (egg ? out(egg.u, "cal-egg", n, "Hidden link") : "<span>" + n + "</span>") + "</span></div>";
}

function monthHTML(i) {
  const first = monthStart(year, i), mo = first.slice(0, 7);
  let d = monday(first);
  if (!weekday(first)) d = plus(monday(first), 7);
  let cells = "", busy = false;
  for (let r = 0; r < 5; r++, d = plus(d, 7)) for (let c = 0; c < 5; c++) {
    const x = plus(d, c);
    if (x.slice(0, 7) !== mo) { cells += '<div class="cal-day blank c' + c + '"></div>'; continue; }
    if (on(x).some((e) => e.t || e.img)) busy = true;
    cells += dayHTML(x, c);
  }
  return '<section class="cal-month" aria-label="' + monthName(i) + " " + first.slice(0, 4) + '"><div class="cal-side"><button class="cal-home" type="button" data-go="-1" aria-label="Calendar cover" title="Calendar cover">' + HOUSE +
    "</button><h2>" + monthName(i).toUpperCase() + '</h2></div><div><div class="cal-wk" aria-hidden="true">' + ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((w) => "<span>" + w + "</span>").join("") +
    '</div><div class="cal-grid">' + cells + "</div>" + (busy || teacher ? "" : '<p class="cal-empty-month">Nothing on the calendar this month yet.</p>') + "</div></section>";
}

// The cover, drawn so the years change by themselves. Big first letters, like the words on his slide.
function coverHTML() {
  const caps = (t, big, small) => Array.from(t).map((ch) => '<tspan font-size="' + (/[\p{Ll}.]/u.test(ch) ? small : big) + '">' + esc(ch.toUpperCase()) + "</tspan>").join("");
  const line = (id, t, y, w, fill, edge, shade) => {
    const inner = caps(t, 262, 216), fit = ' x="28" y="' + y + '" textLength="' + w + '" lengthAdjust="spacingAndGlyphs"';
    return '<text aria-hidden="true"' + fit + ' transform="translate(13 9)" fill="' + shade + '" stroke="' + shade + '" stroke-width="18" stroke-linejoin="round">' + inner + "</text>" +
      '<text id="' + id + '" aria-hidden="true"' + fit + ' fill="' + fill + '" stroke="' + edge + '" stroke-width="' + (edge === "#fff" ? 11 : 20) + '" stroke-linejoin="round" paint-order="stroke">' + inner + "</text>";
  };
  const years = y0(year) + " - " + (y0(year) + 1);
  return '<section class="cal-cover"><svg viewBox="0 0 1600 735" role="img" aria-label="' + esc(S.cover.a + " " + S.cover.b + " " + years) + '">' +
    line("cvA", S.cover.a, 243, 1120, "#000", "#fff", "#000") + line("cvB", S.cover.b, 482, 1090, "#fff", "#000", "#fff") +
    line("cvC", years, 704, 1100, "#000", "#fff", "#000") +
    '<image id="cvFlame" href="/assets/calendar/flame.webp" width="74" height="94" visibility="hidden"/>' +
    '<image href="/assets/calendar/face.webp" x="1146" y="54" width="466" height="681"/>' +
    (S.cover.u ? '<a href="' + esc(S.cover.u) + '" target="_blank" rel="noopener" aria-label="Hidden link" style="cursor:default"><circle cx="1308" cy="406" r="15" fill="transparent"/></a>' : "") + "</svg></section>";
}
// his flame burns on top of the first i of the second line
function flame() {
  const t = $("#cvB"), f = $("#cvFlame");
  if (!t || !f) return;
  const i = S.cover.b.toLowerCase().indexOf("i");
  if (i < 0) return;
  try {
    const b = t.getExtentOfChar(i);
    f.setAttribute("x", b.x + b.width / 2 - 37); f.setAttribute("y", 482 - 158 - 84); f.setAttribute("visibility", "visible");
  } catch (e) { /* no flame rather than one in the wrong place */ }
}

function draw() {
  document.body.classList.toggle("cal-teacher", teacher);
  app.innerHTML = '<nav class="cal-tabs" aria-label="Months">' + MONTHS.map((m, i) => '<button class="cal-tab" type="button" data-go="' + i + '" aria-label="' + monthName(i) + '"' + (i === at ? ' aria-current="true"' : "") + ">" + m[0] + "</button>").join("") + "</nav>" +
    (at < 0 ? coverHTML() : monthHTML(at));
  document.title = (at < 0 ? "Calendar" : monthName(at) + " Calendar") + " · Physical Science 8";
  if (at < 0) { flame(); if (document.fonts) document.fonts.load('40px "Luckiest Guy"').then(flame, () => {}); }
  // long days get smaller words, so nothing hides under the edge or the number
  $$(".cal-words", app).forEach((w) => { const c = w.parentNode; if (w.offsetHeight + w.offsetTop > c.clientHeight - 2) w.classList.add("tight"); });
  if (teacher) $$(".cal-ev,.cal-pic", app).forEach((x) => { x.draggable = true; });
  const cur = $('.cal-tab[aria-current="true"]', app), bar = $(".cal-tabs", app);
  if (cur && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - bar.offsetLeft - bar.clientWidth / 2 + cur.offsetWidth / 2;
  drawStrip();
}
function go(i) {
  at = Math.max(-1, Math.min(MONTHS.length - 1, i));
  history.replaceState(null, "", "#" + (at < 0 ? "cover" : MONTHS[at][0]));
  draw();
}

/* ---------------- the teacher's strip ---------------- */
let statText = "", statBad = false;
function stat(t, bad) { statText = t; statBad = Boolean(bad); const s = $(".cal-stat", strip); if (s) { s.textContent = t; s.classList.toggle("bad", statBad); } }

// days off in his Lesson Plans that this year's calendar doesn't have
function missingOff() {
  const C = plans && plans.cal && plans.cal[year];
  if (!C) return [];
  const offDays = new Set();
  Y().events.filter((e) => e.off).forEach((e) => { for (let x = e.d; x <= endOf(e); x = plus(x, 1)) offDays.add(x); });
  const found = [];
  (C.off || []).forEach((o) => {
    let run = null;
    for (let x = o.a; x <= o.b; x = plus(x, 1)) {
      if (!weekday(x)) continue;
      if (offDays.has(x) || !inYear(year, x)) { run = null; continue; }
      if (run) run.e = x; else found.push(run = {d:x, e:x, t:o.t});
    }
  });
  return found;
}

function drawStrip() {
  strip.hidden = !teacher;
  if (!teacher) return;
  const keys = Object.keys(S.years).sort(), lastKey = keys[keys.length - 1], next = keyOf(y0(lastKey) + 1), miss = missingOff();
  const due = TODAY >= (y0(lastKey) + 1) + "-05-01";
  strip.innerHTML = "<p>" + (at < 0 ? "<b>Only you see this.</b> Open a month to change its days." : "<b>Only you see this.</b> Click a day to change it, or drag something to another day.") + "</p>" +
    '<span class="cal-stat' + (statBad ? " bad" : "") + '" role="status">' + esc(statText) + "</span>" +
    (statBad ? '<button class="cal-btn" type="button" data-act="again">Save again</button>' : "") +
    (keys.length > 1 ? keys.map((k) => '<button class="cal-btn" type="button" data-year="' + k + '" aria-pressed="' + (k === year) + '">' + k + "</button>").join("") : "") +
    (at < 0 ? '<button class="cal-btn" type="button" data-act="cover">Change the cover</button>' : "") +
    '<button class="cal-btn" type="button" data-act="egg">Hide an Easter egg</button>' +
    (miss.length ? '<button class="cal-btn" type="button" data-act="missing">' + miss.length + (miss.length === 1 ? " day off to add" : " days off to add") + "</button>" : "") +
    '<button class="cal-btn" type="button" data-act="earlier">Earlier copy</button>' +
    '<button class="cal-btn' + (due ? " go" : "") + '" type="button" data-act="next">Make ' + next + "</button>" +
    (Y().show ? "" : '<div class="cal-hidden-note"><span><b>Students can’t see ' + year + " yet.</b> Once you show it, it takes over by itself on July 1, " + y0(year) + '.</span><button class="cal-btn go" type="button" data-act="show">Show students</button><button class="cal-btn warn" type="button" data-act="drop">Delete ' + year + "</button></div>");
}

/* ---------------- saving ---------------- */
function api(method, path, body, type) {
  const headers = {"X-IS8-Editor":"1"};
  if (type) headers["content-type"] = type; else if (body !== undefined) headers["content-type"] = "application/json";
  return fetch("/api/" + path, {method, credentials:"same-origin", cache:"no-store", headers, body: body === undefined ? undefined : type ? body : JSON.stringify(body)})
    .then((r) => r.json().catch(() => ({})).then((d) => {
      if (!r.ok) { const e = new Error(d.error || "The site did not answer. Try again in a minute."); e.status = r.status; throw e; }
      return d;
    }));
}
let timer = 0, sending = false, dirty = false;
function save() { dirty = true; stat("Saving…"); clearTimeout(timer); timer = setTimeout(send, 500); }
function send(force) {
  if (sending) return;
  clearTimeout(timer); sending = true; dirty = false;
  api("PUT", "calendar", {cal:S, base, force:force === true}).then((d) => {
    sending = false; base = d.saved;
    if (dirty) send(); else { stat("Saved"); drawStrip(); }
  }, (err) => {
    sending = false;
    if (err.status === 409) {
      if (confirm("The calendar was changed on another computer since this page opened.\n\nOK = keep what is on THIS page (the other change is lost).\nCancel = open the other computer’s calendar (your last change here is lost).")) { send(true); return; }
      load().then(() => toast("This is the newer calendar."));
      return;
    }
    dirty = true;
    stat("Not saved", true); drawStrip();
    toast("Not saved: " + (err.status === 401 ? "you are signed out. Sign in with the teacher password, then press Save again." : err.message));
  });
}
window.addEventListener("beforeunload", (e) => { if (dirty || sending) { e.preventDefault(); e.returnValue = ""; } });

function change(fn, msg) {
  undo.push({S:copy(S), year}); if (undo.length > 40) undo.shift();
  fn(); draw(); save();
  toast(msg, () => { const u = undo.pop(); if (!u) return; S = u.S; year = u.year; draw(); save(); toast("Put back."); });
}
let tt = 0, tUndo = null;
function toast(text, back) {
  const t = $("#calToast");
  $("span", t).textContent = text; $("button", t).hidden = !back; tUndo = back || null;
  t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), back ? 9000 : 6000);
}
$("#calToast button").addEventListener("click", () => { const u = tUndo; $("#calToast").classList.remove("show"); if (u) u(); });

/* ---------------- dialogs ---------------- */
let onBody = null;
function openDlg(title, body, foot) {
  dlg.innerHTML = '<header><h2 id="calDlgT">' + esc(title) + '</h2><button class="cal-x" type="button" data-act="close" aria-label="Close">&times;</button></header><div class="cal-body">' + body + '</div><div class="cal-foot"><span class="cal-err" role="alert" hidden></span>' + foot + "</div>";
  if (!dlg.open) dlg.showModal();
}
function closeDlg() { onBody = null; W = null; if (dlg.open) dlg.close(); dlg.innerHTML = ""; }
function oops(t) { const e = $(".cal-err", dlg); e.textContent = t; e.hidden = !t; }
dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeDlg(); });

/* ---- one day ---- */
let W = null; // the day being changed: {d, list, gone, pick: the card choosing a picture}
function openDay(d, more) {
  W = {d, list:copy(on(d)), gone:[], pick:-1};
  if (!W.list.length || more) W.list.push({id:nid(), d, t:""});
  drawDay();
  const t = $$("textarea", dlg).pop(); if (t) t.focus();
}
function knownPics() {
  const m = new Map();
  Object.keys(S.years).sort().forEach((k) => S.years[k].events.forEach((e) => { if (e.img && !m.has(e.img)) m.set(e.img, e.alt || ""); }));
  return m;
}
function cardHTML(e, i) {
  const spot = e.img && e.u && e.hide;
  return '<div class="cal-card" data-i="' + i + '"><div><div class="cal-thumb' + (e.img ? " has" : "") + (spot ? " spot" : "") + '">' + (e.img ? '<img src="' + esc(e.img) + '" alt="">' : "Drop or paste<br>a picture here") +
    (spot ? '<i style="left:' + e.x + "%;top:" + e.y + '%"></i>' : "") + '</div><div class="cal-pbtns"><button class="cal-btn" type="button" data-act="pick">' + (e.img ? "Change" : "Add a picture") + "</button>" +
    (e.img ? '<button class="cal-btn" type="button" data-act="nopic">Remove</button>' : "") + "</div></div><div>" +
    "<label>Words" + (e.img ? " on the picture (can be empty)" : "") + '<textarea data-f="t" maxlength="300" rows="2">' + esc(e.t) + "</textarea></label>" +
    (e.img ? '<label>What the picture says (for read aloud)<input type="text" data-f="alt" maxlength="150" value="' + esc(e.alt) + '"></label>' : "") +
    '<label>Link (if there is one)<input type="url" data-f="u" value="' + esc(e.u) + '" placeholder="https://"></label>' +
    (e.u && e.hide ? '<label class="ck"><input type="checkbox" data-f="hide"' + (e.hide ? " checked" : "") + "> Hide the link (Easter egg)</label>" + (spot ? '<p class="cal-hint">Click the picture on the left to move the hidden spot.</p>' : "") : "") +
    '<label class="ck"><input type="checkbox" data-f="off"' + (e.off ? " checked" : "") + "> No school</label></div>" +
    '<div class="cal-two" style="grid-column:1/-1"><label>Day<input type="date" data-f="d" value="' + e.d + '"></label><label>Last day (for a break)<input type="date" data-f="e" value="' + esc(e.e) + '"></label><label>Repeat every week until<input type="date" data-f="rep" value="' + esc(e.rep) + '"></label></div>' +
    (W.pick === i ? '<div class="cal-pick"><p><b>Pick one you have used,</b> or paste one with Ctrl+V.</p><button class="cal-btn go" type="button" data-act="file">Choose from this computer</button><div class="cal-picks">' +
      Array.from(knownPics()).map((p) => '<button type="button" data-pic="' + esc(p[0]) + '" title="' + esc(p[1]) + '" aria-label="' + esc(p[1] || "Picture") + '"><img src="' + esc(p[0]) + '" alt="" loading="lazy"></button>').join("") + "</div></div>" : "") +
    '<div style="grid-column:1/-1;text-align:right"><button class="cal-btn warn" type="button" data-act="del">Delete this</button></div></div>';
}
function drawDay() {
  const top = $(".cal-body", dlg) ? $(".cal-body", dlg).scrollTop : 0;
  openDlg(long(W.d), W.list.map(cardHTML).join("") || '<p class="cal-hint">Nothing on this day.</p>',
    '<button class="cal-btn" type="button" data-act="more">+ Add another to this day</button><span class="sp"></span><button class="cal-btn" type="button" data-act="close">Cancel</button><button class="cal-btn go" type="button" data-act="saveday">Save</button>');
  $(".cal-body", dlg).scrollTop = top;
}
const cardOf = (el) => { const c = el.closest(".cal-card"); return c ? +c.dataset.i : -1; };
dlg.addEventListener("input", (e) => {
  const f = e.target.dataset.f, i = cardOf(e.target);
  if (!W || !f || i < 0) return;
  const ev = W.list[i], was = Boolean(ev.u);
  ev[f] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  if (f === "hide" && ev.hide && ev.x == null) { ev.x = 50; ev.y = 50; }
  if (f === "hide") drawDay();
  if (f === "u" && Boolean(ev.u) !== was && e.inputType !== "insertText" && e.inputType !== "deleteContentBackward") drawDay();
});
dlg.addEventListener("change", (e) => { if (W && e.target.dataset.f === "u") drawDay(); });

function saveDay() {
  const list = W.list.filter((e) => e.t.trim() || e.img || (e.u || "").trim());
  const ids = new Set(W.list.map((e) => e.id).concat(W.gone)), add = [];
  for (const e of list) {
    e.t = e.t.trim(); e.u = (e.u || "").trim();
    if (e.u && !/^https?:\/\//i.test(e.u)) e.u = "https://" + e.u;
    const nm = nameOf(e);
    if (!e.d || !weekday(e.d)) return oops("“" + nm + "” is on a weekend. The calendar shows Monday to Friday.");
    if (!inYear(year, e.d)) return oops("“" + nm + "” is outside " + year + " (August to June).");
    if (e.e && e.e < e.d) return oops("The last day of “" + nm + "” is before its first day.");
    if (e.e && !inYear(year, e.e)) return oops("The last day of “" + nm + "” is outside " + year + ".");
    if (e.rep && e.rep <= e.d) return oops("“Repeat every week until” for “" + nm + "” has to be after its day.");
    const rep = e.rep, c = {id:e.id, d:e.d, t:e.t};
    if (e.e && e.e > e.d) c.e = e.e;
    if (e.img) { c.img = e.img; c.alt = (e.alt || "").trim(); }
    if (e.u) { c.u = e.u; if (e.hide) { c.hide = true; c.x = e.x == null ? 50 : e.x; c.y = e.y == null ? 50 : e.y; } }
    if (e.off) c.off = true;
    if (e.k) c.k = e.k;
    add.push(c);
    if (rep) for (let x = plus(c.d, 7); x <= rep && inYear(year, x); x = plus(x, 7)) {
      if (on(x).some((o) => o.off)) continue;
      const r = copy(c); r.id = nid(); r.d = x; delete r.k; if (c.e) r.e = plus(x, daysApart(c.d, c.e)); add.push(r);
    }
  }
  const d = W.d;
  closeDlg();
  change(() => { Y().events = Y().events.filter((e) => !ids.has(e.id)).concat(add).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); }, "Changed " + long(d) + ".");
}

/* ---- pictures ---- */
// A still picture is made 800px wide at most; a moving one (GIF or animated WebP) is kept as it is.
async function shrink(file) {
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  if (file.type === "image/webp" && head.length > 21 && String.fromCharCode(...head.subarray(12, 16)) === "VP8X" && head[20] & 2) return file;
  let bmp;
  try { bmp = await createImageBitmap(file); } catch (e) { throw new Error("That picture could not be read."); }
  const k = Math.min(1, 800 / bmp.width), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const b = await new Promise((r) => c.toBlob(r, "image/webp", .86));
  if (!b) throw new Error("That picture could not be read.");
  return b;
}
async function addPicture(file, i) {
  if (!W || !W.list[i] || !file) return;
  if (!/^image\//.test(file.type)) return oops("That is not a picture.");
  const mine = W; // the day could be closed while this uploads
  oops("Adding the picture…");
  try {
    const b = await shrink(file), d = await api("POST", "images", b, b.type || file.type);
    if (W !== mine) return;
    setPic(i, d.url, "");
  } catch (e) { if (W === mine) oops(e.status === 401 ? "You are signed out. Sign in with the teacher password, then try again." : e.message); }
}
function setPic(i, url, alt) { const e = W.list[i]; e.img = url; e.alt = alt; W.pick = -1; drawDay(); const a = $('.cal-card[data-i="' + i + '"] [data-f="alt"]', dlg); if (a && !alt) a.focus(); }
const filePick = $("#calFile");
let fileFor = -1;
filePick.addEventListener("change", () => { const f = filePick.files[0]; filePick.value = ""; if (f) addPicture(f, fileFor); });
dlg.addEventListener("paste", (e) => {
  const f = Array.from(e.clipboardData.files || []).find((x) => /^image\//.test(x.type));
  if (!W || !f) return;
  e.preventDefault();
  let i = cardOf(e.target); if (i < 0) i = W.pick >= 0 ? W.pick : W.list.length - 1;
  addPicture(f, i);
});
dlg.addEventListener("dragover", (e) => { if (W && Array.from(e.dataTransfer.types).includes("Files")) { e.preventDefault(); $$(".cal-thumb", dlg).forEach((t) => t.classList.toggle("drop", t.contains(e.target))); } });
dlg.addEventListener("drop", (e) => { if (!W || !e.dataTransfer.files.length) return; e.preventDefault(); let i = cardOf(e.target); if (i < 0) i = W.list.length - 1; addPicture(e.dataTransfer.files[0], i); });

/* ---- the cover ---- */
function openCover() {
  openDlg("The cover", '<label>Top line<input type="text" id="cvTop" maxlength="40" value="' + esc(S.cover.a) + '"></label><label>Second line<input type="text" id="cvSecond" maxlength="40" value="' + esc(S.cover.b) + '"></label><p class="cal-hint">The years change by themselves.</p>',
    '<span class="sp"></span><button class="cal-btn" type="button" data-act="close">Cancel</button><button class="cal-btn go" type="button" data-act="savecover">Save</button>');
}

/* ---- a new school year ---- */
// The usual days off, used when his Lesson Plans don't have that year yet (the same pattern as lesson-plans.js makeYear).
function usualYear(y) {
  const off = [], o = (a, b, t) => off.push({a, b:b || a, t});
  o(nth(y, 9, 1, 1), 0, "Labor Day"); o(nth(y, 10, 1, 1), 0, "Fall Break");
  const v = y + "-11-11"; o(dow(v) === 6 ? plus(v, -1) : dow(v) === 0 ? plus(v, 1) : v, 0, "Veterans Day");
  const th = nth(y, 11, 4, 4); o(plus(th, -3), plus(th, 1), "Thanksgiving Break");
  const d22 = y + "-12-22", ws = dow(d22) === 0 ? plus(d22, 1) : dow(d22) === 6 ? plus(d22, 2) : monday(d22);
  o(ws, plus(ws, 18), "Winter Break"); o(nth(y + 1, 1, 1, 3), 0, "Martin Luther King Jr. Day");
  const pd = nth(y + 1, 2, 1, 3); o(plus(pd, -3), pd, "Presidents’ Day Holiday");
  const sb = nth(y + 1, 4, 1, 2); o(sb, plus(sb, 4), "Spring Break"); o(nth(y + 1, 5, 1, -1), 0, "Memorial Day");
  return off;
}
let N = null; // the new year being made: {key, from, first, last, rows, src}
function planYear(first, last) {
  const from = Object.keys(S.years).sort().pop(), key = keyOf(y0(from) + 1), old = S.years[from].events, C = plans && plans.cal && plans.cal[key];
  const oFirst = old.find((e) => e.k === "first"), oLast = old.find((e) => e.k === "last");
  if (!first) first = (C && C.first) || (oFirst ? plus(oFirst.d, 364) : nth(y0(key), 8, 2, 2));
  const move = daysApart(monday(oFirst ? oFirst.d : plus(first, -364)), monday(first));
  if (!last) last = (C && C.last) || (oLast ? plus(oLast.d, move) : "");
  const rows = [], row = (g, e, extra) => rows.push(Object.assign({g, yes:true, ev:e}, extra)), used = new Set();
  const offs = (C ? C.off : usualYear(y0(key))).filter((o) => inYear(key, o.a)).slice().sort((a, b) => a.a < b.a ? -1 : 1);
  offs.forEach((o) => {
    // his own words (and picture) for the same holiday last year
    const same = old.filter((e) => e.off && !used.has(e.id) && Math.abs(daysApart(plus(e.d, move), o.a)) <= 9).sort((a, b) => Math.abs(daysApart(plus(a.d, move), o.a)) - Math.abs(daysApart(plus(b.d, move), o.a)))[0];
    const e = same ? copy(same) : {t:o.t, off:true};
    if (same) used.add(same.id);
    // the same id as last year, so an Easter egg hidden on it comes along
    e.id = same ? same.id : nid(); e.d = o.a; if (o.b > o.a) e.e = o.b; else delete e.e;
    row("off", e);
  });
  old.forEach((e) => {
    if (used.has(e.id)) return;
    const c = copy(e);
    c.d = e.k === "first" ? first : e.k === "last" && last ? last : plus(e.d, move);
    if (e.e) c.e = plus(c.d, daysApart(e.d, e.e));
    row(e.k ? "ends" : e.off ? "off" : e.img ? "pics" : "rest", c, {was:e.d});
  });
  rows.sort((a, b) => a.ev.d < b.ev.d ? -1 : a.ev.d > b.ev.d ? 1 : 0);
  N = {key, from, first, last, rows, src: C ? (C.est ? "est" : "plans") : "usual"};
}
function rowNote(r) {
  const d = r.ev.d;
  if (!r.yes) return "";
  if (!inYear(N.key, d)) return "Not in " + N.key;
  if (!weekday(d)) return "That is a weekend";
  if (!r.ev.t && !r.ev.img) return ""; // a hidden link on its own can sit on a day off
  if (!r.ev.off && N.rows.some((o) => o.yes && o.ev.off && o.ev.d <= d && d <= endOf(o.ev))) return "That is a day off";
  if (!r.ev.off && (d < N.first || (N.last && d > N.last))) return "School is not in session";
  return "";
}
function drawYear() {
  const top = $(".cal-body", dlg) ? $(".cal-body", dlg).scrollTop : 0;
  const rows = (g) => N.rows.map((r, i) => {
    if (r.g !== g) return "";
    const hey = rowNote(r), nm = nameOf(r.ev);
    return '<div class="cal-row' + (r.yes ? "" : " no") + (r.ev.img ? "" : " bare") + '"><input type="checkbox" data-n="' + i + '"' + (r.yes ? " checked" : "") + ' aria-label="Bring ' + esc(nm) + '">' + (r.ev.img ? '<img src="' + esc(r.ev.img) + '" alt="">' : "") +
      '<span class="nm">' + esc(nm) + (r.ev.img && r.ev.t ? "<small>" + esc(r.ev.alt) + "</small>" : "") + (hey ? '<small class="hey">' + hey + "</small>" : "") + "<small>" + span(r.ev.d, r.ev.e) + (r.was ? " (was " + short(r.was) + ")" : "") + '</small></span><input type="date" data-nd="' + i + '" value="' + r.ev.d + '" aria-label="Day for ' + esc(nm) + '"></div>';
  }).join("");
  const offNote = {plans:"From the school calendar on your Lesson Plans page.", est:"From your Lesson Plans page, where they are still marked as a best guess. Check them against the district calendar.", usual:"A best guess from the usual pattern, since your Lesson Plans don’t have " + N.key + " yet. Check them against the district calendar."}[N.src];
  openDlg("Make " + N.key, '<h3>1. First and last day of school</h3><div class="cal-two"><label>First day<input type="date" id="nyFirst" value="' + N.first + '"></label><label>Last day<input type="date" id="nyLast" value="' + N.last + '"></label></div><p class="cal-hint">Changing the first day moves the assessments and events below with it.</p>' +
    "<h3>2. Days off</h3><p class=\"cal-hint\">" + offNote + "</p>" + rows("off") +
    "<h3>3. Assessments and pictures</h3><p class=\"cal-hint\">Same weekday, same week of school as " + N.from + ". Uncheck what you don’t want.</p>" + rows("pics") +
    "<h3>4. School events</h3>" + rows("rest"),
    '<span class="cal-hint" style="margin:0">Students won’t see it until you say so.</span><span class="sp"></span><button class="cal-btn" type="button" data-act="close">Cancel</button><button class="cal-btn go" type="button" data-act="makeyear">Make ' + N.key + "</button>");
  $(".cal-body", dlg).scrollTop = top;
}
dlg.addEventListener("change", (e) => {
  const t = e.target;
  if (!N) return;
  if (t.id === "nyFirst" || t.id === "nyLast") { const f = $("#nyFirst", dlg).value, l = $("#nyLast", dlg).value; if (f) { planYear(f, t.id === "nyLast" ? l : ""); drawYear(); } }
  else if (t.dataset.n) { N.rows[+t.dataset.n].yes = t.checked; drawYear(); }
  else if (t.dataset.nd && t.value) { const r = N.rows[+t.dataset.nd], n = daysApart(r.ev.d, t.value); r.ev.d = t.value; if (r.ev.e) r.ev.e = plus(r.ev.e, n); drawYear(); }
  else if (t.dataset.m) { N.miss[+t.dataset.m].yes = t.checked; }
});
function makeYear() {
  const bad = N.rows.filter((r) => r.yes && (!inYear(N.key, r.ev.d) || !weekday(r.ev.d)));
  if (bad.length) return oops("“" + nameOf(bad[0].ev) + "” needs a school day, Monday to Friday, August to June.");
  const key = N.key, events = N.rows.filter((r) => r.yes).map((r) => r.ev);
  closeDlg(); N = null;
  change(() => { S.years[key] = {show:false, events}; year = key; at = 0; }, "Made " + key + ". Only you can see it for now.");
}

/* ---- days off his Lesson Plans have and the calendar doesn't ---- */
function openMissing() {
  const list = missingOff().map((o) => ({yes:true, o}));
  N = {miss:list};
  openDlg("Days off to add", '<p class="cal-hint">These are on the school calendar in your Lesson Plans' + (plans.cal[year].est ? " (still marked there as a best guess)" : "") + ", but not on this calendar.</p>" +
    list.map((r, i) => '<div class="cal-row bare"><input type="checkbox" data-m="' + i + '" checked aria-label="Add ' + esc(r.o.t) + '"><span class="nm">' + esc(r.o.t) + "<small>" + span(r.o.d, r.o.e) + (on(r.o.d).length ? " (that day also has " + esc(nameOf(on(r.o.d)[0])) + ")" : "") + "</small></span></div>").join(""),
    '<span class="sp"></span><button class="cal-btn" type="button" data-act="close">Cancel</button><button class="cal-btn go" type="button" data-act="addmissing">Add the checked ones</button>');
}

/* ---------------- clicks ---------------- */
const ACT = {
  close: () => { N = null; closeDlg(); },
  more: () => { W.list.push({id:nid(), d:W.d, t:""}); drawDay(); $$("textarea", dlg).pop().focus(); },
  saveday: saveDay,
  pick: (b) => { const i = cardOf(b); W.pick = W.pick === i ? -1 : i; drawDay(); },
  nopic: (b) => { const e = W.list[cardOf(b)]; delete e.img; delete e.alt; drawDay(); },
  del: (b) => { const e = W.list.splice(cardOf(b), 1)[0]; W.gone.push(e.id); W.pick = -1; drawDay(); },
  file: (b) => { fileFor = cardOf(b); filePick.click(); },
  cover: openCover,
  egg: () => { if (window.PS8Eggs) window.PS8Eggs.hide(); },
  savecover: () => { const a = $("#cvTop").value.trim(), b = $("#cvSecond").value.trim(); closeDlg(); change(() => { S.cover = {a:a || "Mr. LaMarr", b:b || "Science", u:S.cover.u || ""}; }, "Changed the cover."); },
  next: () => { planYear(); drawYear(); },
  makeyear: makeYear,
  missing: openMissing,
  addmissing: () => { const add = N.miss.filter((r) => r.yes).map((r) => { const e = {id:nid(), d:r.o.d, t:r.o.t, off:true}; if (r.o.e > r.o.d) e.e = r.o.e; return e; }); N = null; closeDlg(); if (add.length) change(() => { Y().events = Y().events.concat(add); }, "Added " + add.length + (add.length === 1 ? " day off." : " days off.")); },
  show: () => change(() => { Y().show = true; }, "Students will see " + year + (y0(year) + "-07-01" > TODAY ? " starting July 1." : " now.")),
  drop: () => { const k = year; if (confirm("Delete the whole " + k + " calendar?")) change(() => { delete S.years[k]; year = pickYear(); }, "Deleted " + k + "."); },
  again: () => send(),
  earlier: () => {
    api("GET", "calendar/earlier").then((d) => {
      if (!d.cal) return toast("There is no earlier copy yet. One is kept the first time you change something each day.");
      if (confirm("Go back to the calendar as it was on " + new Date(d.saved).toLocaleString([], {month:"long", day:"numeric", hour:"numeric", minute:"2-digit"}) + "?")) change(() => { S = noOldEggs(d.cal); if (!S.years[year]) year = pickYear(); }, "This is the earlier calendar.");
    }, (e) => toast(e.message));
  }
};
document.addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]");
  if (act && (dlg.contains(act) || strip.contains(act))) { ACT[act.dataset.act](act); return; }
  const g = e.target.closest("[data-go]"); if (g) { go(+g.dataset.go); return; }
  const y = e.target.closest("[data-year]"); if (y) { year = y.dataset.year; draw(); return; }
  const p = e.target.closest("[data-pic]"); if (p && W) { const u = p.dataset.pic; setPic(cardOf(p), u, knownPics().get(u)); return; }
  const th = e.target.closest(".cal-thumb.spot"); if (th && W) { const r = th.getBoundingClientRect(), ev = W.list[cardOf(th)]; ev.x = Math.round((e.clientX - r.left) / r.width * 1000) / 10; ev.y = Math.round((e.clientY - r.top) / r.height * 1000) / 10; drawDay(); return; }
  const day = e.target.closest(".cal-day[data-d]");
  if (day && teacher) { e.preventDefault(); openDay(day.dataset.d); }
});
document.addEventListener("keydown", (e) => {
  if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || /^(?:INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (teacher && (e.key === "Enter" || e.key === " ") && e.target.matches(".cal-day[data-d]")) { e.preventDefault(); openDay(e.target.dataset.d); }
  else if (S && e.key === "ArrowRight" && at < MONTHS.length - 1) { e.preventDefault(); go(at + 1); }
  else if (S && e.key === "ArrowLeft" && at > -1) { e.preventDefault(); go(at - 1); }
});
window.addEventListener("hashchange", () => { if (S) { at = fromHash(); draw(); } });

/* ---- dragging to another day ---- */
let drag = null;
app.addEventListener("dragstart", (e) => { const x = teacher && e.target.closest && e.target.closest("[data-id]"); if (!x) return; drag = {id:x.dataset.id, from:x.closest(".cal-day").dataset.d}; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "calendar"); });
app.addEventListener("dragover", (e) => { const c = drag && e.target.closest(".cal-day[data-d]"); $$(".over", app).forEach((x) => x !== c && x.classList.remove("over")); if (c) { e.preventDefault(); c.classList.add("over"); } });
app.addEventListener("drop", (e) => {
  const c = drag && e.target.closest(".cal-day[data-d]"); if (!c) return;
  e.preventDefault();
  const n = daysApart(drag.from, c.dataset.d), ev = Y().events.find((x) => x.id === drag.id); drag = null;
  if (!ev || !n) return draw();
  const to = plus(ev.d, n); if (!inYear(year, to)) return draw();
  change(() => { const x = Y().events.find((q) => q.id === ev.id); x.d = to; if (x.e) x.e = plus(x.e, n); }, "Moved " + nameOf(ev) + " to " + short(c.dataset.d) + ".");
});
app.addEventListener("dragend", () => { drag = null; $$(".over", app).forEach((x) => x.classList.remove("over")); });

/* ---------------- starting ---------------- */
function load() {
  return fetch("/api/calendar", {cache:"no-store", credentials:"same-origin"}).then((r) => r.ok ? r.json() : {}, () => ({})).then((d) => {
    if (d.cal && d.cal.years && Object.keys(d.cal.years).length) return d;
    return fetch("/assets/calendar/start.json").then((r) => r.json()).then((cal) => ({cal, saved:0}));
  }).then((d) => {
    const firstTime = !S;
    S = noOldEggs(d.cal); base = d.saved || 0; undo = []; dirty = false; stat("");
    if (!S.cover) S.cover = {a:"Mr. LaMarr", b:"Science", u:""};
    if (firstTime || !S.years[year]) { year = pickYear(); at = fromHash(); }
    draw();
  }, () => { app.innerHTML = '<p class="cp-msg bad">The calendar did not open. Check the internet and reload the page.</p>'; });
}
function look(v) {
  const t = Boolean(v && v.teacher);
  if (loadedAs === t) return;
  loadedAs = t;
  if (!t) { teacher = false; if (dlg.open) closeDlg(); if (S) { year = pickYear(); draw(); } return; }
  // signed in: the years students can't see yet come too, and his Lesson Plans' school calendar
  api("GET", "lesson-plans").then((d) => { plans = d.plan; if (S && teacher) drawStrip(); }, () => {});
  load().then(() => { teacher = loadedAs; if (S) draw(); });
}
load();
const start = () => { window.PS8Pass.onChange(look); look(window.PS8Pass.view()); };
if (window.PS8Pass) start(); else document.addEventListener("DOMContentLoaded", () => { if (window.PS8Pass) start(); });
})();

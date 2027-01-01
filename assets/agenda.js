/* ============================================================
   The daily agenda (agenda.html), Donny 2026-12-31: layout 3 of his mockups, the week strip in the unit's color.

   One link for everyone: /agenda always opens to today, in this week. It fills itself in from his Lesson Plans
   (/api/agenda, app-source/server/agenda.js): the server only sends today and the days before it. On a weekend it shows
   Friday; during a break it says when class is back. /agenda?day=2027-01-21 opens one day (Lesson Plans' "See the full
   page" uses it). The Share link button is for the teacher, and copies the one link to post on Google Classroom.
   ============================================================ */
(() => {
"use strict";
const root = document.getElementById("agenda"), STD = window.PS8Agenda.STANDARDS;
const LINK = "https://physical-science-8.pages.dev/agenda";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const D = (s) => new Date(s + "T00:00:00Z");
const plus = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const dow = (s) => D(s).getUTCDay();
const monday = (s) => plus(s, -((dow(s) + 6) % 7));
const fmt = (s, o) => D(s).toLocaleDateString("en-US", Object.assign({timeZone:"UTC"}, o));
const long = (s) => fmt(s, {weekday:"long", month:"long", day:"numeric"});
const offOn = (d) => A.off.find((o) => o.a <= d && d <= o.b);
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

let A = null, byDay = {}, day = "", week = "", got = 0;
const last = () => A.days.length ? A.days[A.days.length - 1].d : "";
const teacher = () => Boolean(window.PS8Pass && window.PS8Pass.view().teacher);

// what the link opens: today's agenda, or Friday's on a weekend, or this week of a break with nothing open
function goToday() {
  week = monday(A.today); day = byDay[A.today] ? A.today : "";
  if (!day && dow(A.today) % 6 === 0) { const l = last(); if (l >= week) day = l; }
}

const arrow = (n, label, off) => '<button type="button" class="ag-round" data-week="' + n + '" aria-label="' + label + '"' + (off ? " disabled" : "") + ">" + (n < 0 ? "&#8249;" : "&#8250;") + "</button>";
function tab(d) {
  const o = byDay[d], off = offOn(d), head = "<b>" + fmt(d, {weekday:"long"}) + "</b>" + fmt(d, {month:"short", day:"numeric"}) + (d === A.today ? ", today" : "");
  if (o) return '<button type="button" class="ag-day" data-day="' + d + '" aria-pressed="' + (d === day) + '">' + head + "<br>" + (o.items.length ? plural(o.items.length, "assignment") : "Learning objective") + "</button>";
  const why = off ? esc(off.t) : (A.first && d < A.first) || (A.last && d > A.last) ? "No class" : d > A.today ? "Opens that day" : "No class";
  return '<div class="ag-day shut">' + head + '<br><span title="' + why + '">' + why + "</span></div>";
}
function box(x) {
  const inner = '<img src="/assets/type-icons/' + esc(x.p) + '.png" width="60" height="60" alt=""><span><span class="nm">' + esc(x.t) + "</span>" + (x.s ? '<span class="sm">' + esc(x.s) + "</span>" : "") + "</span>";
  return "<li>" + (x.u ? '<a class="ag-box" href="' + esc(x.u) + '" target="_blank" rel="noopener">' + inner + "</a>" : '<div class="ag-box">' + inner + "</div>") + "</li>";
}
function standard(c) {
  const s = STD[c]; if (!s) return "";
  return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener" title="Read more about this standard"><b>' + esc(c) + "</b>" + esc(s.name) + "</a><p>" + esc(s.words) + "</p></li>";
}
function noClass() {
  const off = offOn(week) || offOn(plus(week, 4)), now = week === monday(A.today), l = last();
  const t = (now && offOn(A.today)) || off;
  return '<div class="ag-none"><img src="/assets/mascot.png" alt=""><h2>' + (now ? "No class today" : "No class this week") + (t ? ": " + esc(t.t) : "") + "</h2>" +
    (A.next ? "<p>The next agenda opens " + long(A.next) + ".</p>" : "") + (l ? '<button type="button" class="ag-pill" data-day="' + l + '">See the last agenda, ' + fmt(l, {weekday:"short", month:"short", day:"numeric"}) + "</button>" : "") + "</div>";
}
function draw(focus) {
  const o = byDay[day], home = o || byDay[last()], unit = home ? home.unit : "u0", lw = last() ? monday(A.today) : week;
  if (unit === "u0") document.body.removeAttribute("data-unit"); else document.body.dataset.unit = unit;
  const note = '<p class="ag-note">Agendas are subject to change. If an assignment link is not working, it has not been shared with your period yet.</p>';
  root.innerHTML = '<div class="ag-wk"><h1>Week of ' + fmt(week, {month:"long", day:"numeric"}) + "</h1>" +
    (week !== monday(A.today) || (byDay[A.today] && day !== A.today) ? '<button type="button" class="ag-pill" data-today>Back to this week</button>' : "") +
    arrow(-1, "Week before", !A.first || week <= monday(A.first)) + arrow(1, "Week after", week >= lw) +
    (teacher() ? '<button type="button" class="ag-pill" data-copy>Copy link for Google Classroom</button>' : "") + "</div>" +
    '<div class="ag-days">' + [0, 1, 2, 3, 4].map((n) => tab(plus(week, n))).join("") + "</div>" +
    (!o ? '<div class="ag-sheet none">' + noClass() + "</div>" :
      '<div class="ag-sheet"><section class="ag-side" aria-label="Learning objective and standards">' +
        (o.art ? '<img class="ag-art" src="/assets/chapter-art/' + esc(o.art) + '.jpg" alt="">' : '<img class="ag-art mas" src="/assets/mascot.png" alt="">') +
        '<div class="ag-pad"><span class="ag-lab">Learning objective</span><p class="ag-goal">' + esc(o.goal) + "</p>" + (o.std.length ? '<ul class="ag-std" aria-label="NGSS standards">' + o.std.map(standard).join("") + "</ul>" : "") + "</div></section>" +
      '<section class="ag-work"><h2>' + long(o.d) + (o.topic ? ": " + esc(o.topic) : "") + "</h2>" +
        (o.items.length ? '<ul class="ag-boxes' + (o.items.length > 6 ? " many" : "") + '">' + o.items.map(box).join("") + "</ul>" : '<p class="ag-empty">No assignment links for this day.</p>') + note + "</section></div>");
  // a day with long standards: a slimmer picture and smaller standards, so it still fits a Chromebook without scrolling
  const sheet = root.querySelector(".ag-sheet");
  if (o && innerWidth > 860 && sheet.getBoundingClientRect().bottom + scrollY > innerHeight) sheet.classList.add("tight");
  const sel = root.querySelector('.ag-day[aria-pressed="true"]');
  if (sel) { const strip = sel.parentNode; if (strip.scrollWidth > strip.clientWidth) strip.scrollLeft = sel.offsetLeft - 20; if (focus) sel.focus({preventScroll:true}); }
}
let tm;
function toast(s) { const t = document.getElementById("agToast"); t.textContent = s; t.classList.add("on"); clearTimeout(tm); tm = setTimeout(() => t.classList.remove("on"), 3500); }

root.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || !A) return;
  if (b.dataset.day) { day = b.dataset.day; week = monday(day); draw(true); }
  else if (b.dataset.week) {
    week = plus(week, 7 * b.dataset.week);
    const days = A.days.filter((x) => monday(x.d) === week).map((x) => x.d);
    if (week === monday(A.today)) goToday(); else day = days[days.length - 1] || "";
    draw();
  } else if ("today" in b.dataset) { goToday(); draw(); }
  else if ("copy" in b.dataset) (navigator.clipboard ? navigator.clipboard.writeText(LINK) : Promise.reject()).then(() => toast("Link copied. Post it once: it always opens to today's agenda."), () => window.prompt("Copy this link:", LINK));
});

function load(first) {
  return fetch("/api/agenda", {cache:"no-store"}).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((d) => {
    const was = A && A.today; got = Date.now(); A = d; byDay = Object.fromEntries(d.days.map((x) => [x.d, x]));
    const want = first && (/[?&]day=(\d{4}-\d{2}-\d{2})/.exec(location.search) || [])[1];
    if (want && byDay[want]) { day = want; week = monday(want); } else if (first || was !== d.today) goToday();
    draw();
  }).catch(() => { if (first) root.innerHTML = '<p class="cp-msg bad" role="alert">The agenda did not open. Reload the page to try again.</p>'; });
}
// a page left open (a Chromebook that was asleep) gets the new day by itself
document.addEventListener("visibilitychange", () => { if (!document.hidden && A && Date.now() - got > 5 * 6e4) load(false); });
function start() { if (window.PS8Pass) window.PS8Pass.onChange(() => { if (A) draw(); }); load(true); }
if (window.PS8Pass) start(); else document.addEventListener("DOMContentLoaded", start);
})();

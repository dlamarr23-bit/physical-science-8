/* Made by scripts/test-wins.js (npm run build). Never edit this file: change self-check/boost.js or self-check/levels.js.
   window.SC_WINS: badges, pictures, icons, celebrate(points, max), and Say it (say.use(host) first; host: { field(), meta(text, bad), buttons(on) }). */
(function () {
'use strict';
/* what the Self-Check pieces ask of their page */
var S = { locked: false }, host = null;
function boostField() { return host && host.field(); }
function setMeta(i, text, color) { if (host) host.meta(text, color === "#cc0000"); }
function boostSayButtons() { if (host) host.buttons(!!boostSay.rec); }

/* ---- self-check/boost.js ---- */
var BOOST_HOT = 5;   // green answers in a row for the Hot Streak badge
var BOOST_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
var BOOST_FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="#cc0000" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 12c.6 1.6 2 2.4 2 4a2 2 0 0 1-4 0c0-1 .5-1.8 1-2.3.2.8.6 1.2 1 1.2 0-1.2-.4-2 0-2.9z" fill="#ffd966"/></svg>';
var WIN_BADGES = [
  { k: "first", name: "First Try", how: "Green on the first Check", color: "#c9daf8",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>' },
  { k: "comeback", name: "Comeback", how: "Fixed a yellow or red answer", color: "#d9ead3",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 1 2.3 5.7"/><path d="M4 19v-5h5"/></svg>' },
  { k: "hot", name: "Hot Streak", how: BOOST_HOT + " green answers in a row", color: "#fce5cd",
    icon: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="#ff9900" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>' },
  { k: "finisher", name: "Finisher", how: "Checked every question", color: "#fff2cc",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6" fill="#38761d"/></svg>' }
];
var BOOST_PICS = [
  '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="bpSky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fa8dc"/><stop offset="1" stop-color="#d0e4f5"/></linearGradient></defs>' +
  '<rect width="400" height="300" fill="url(#bpSky1)"/><circle cx="330" cy="58" r="30" fill="#ffd966" stroke="#f1c232" stroke-width="5"/>' +
  '<path d="M40 60q12-10 24 0q12-10 24 0" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M190 40q10-8 20 0q10-8 20 0" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M0 236 Q80 196 160 230 T400 220 V300 H0z" fill="#93c47d"/><path d="M0 262 Q120 234 240 262 T400 254 V300 H0z" fill="#6aa84f"/>' +
  '<g stroke="#7f6000" stroke-width="4"><path d="M50 196V250M90 120V244M130 84V240M170 112V236M210 182V240M250 200V240M290 146V236M330 118V232M370 150V228"/></g>' +
  '<path d="M10 214C60 200 90 70 135 80C180 90 190 204 245 204C290 204 300 112 333 116C366 120 380 160 400 160" fill="none" stroke="#cc0000" stroke-width="12" stroke-linecap="round"/>' +
  '<path d="M10 214C60 200 90 70 135 80C180 90 190 204 245 204C290 204 300 112 333 116C366 120 380 160 400 160" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/>' +
  '<g transform="translate(205 170) rotate(30)"><rect x="-24" y="-18" width="48" height="24" rx="6" fill="#1b4587" stroke="#111" stroke-width="3"/><circle cx="-12" cy="-26" r="7" fill="#f9cb9c" stroke="#111" stroke-width="2"/><circle cx="10" cy="-26" r="7" fill="#f9cb9c" stroke="#111" stroke-width="2"/><path d="M-12-33l-6-10M10-33l6-10" stroke="#111" stroke-width="3" stroke-linecap="round"/></g></svg>',
  '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="bpSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1a3a"/><stop offset="1" stop-color="#3d5a99"/></linearGradient></defs>' +
  '<rect width="400" height="300" fill="url(#bpSky2)"/><g fill="#fff"><circle cx="40" cy="40" r="2"/><circle cx="90" cy="90" r="1.6"/><circle cx="150" cy="30" r="2.2"/><circle cx="300" cy="120" r="1.6"/><circle cx="350" cy="40" r="2"/><circle cx="60" cy="150" r="1.4"/><circle cx="250" cy="60" r="1.8"/><circle cx="370" cy="190" r="1.5"/><circle cx="20" cy="220" r="1.5"/></g>' +
  '<circle cx="320" cy="70" r="28" fill="#f3f3f3"/><circle cx="332" cy="62" r="26" fill="#2b4478"/>' +
  '<rect x="236" y="120" width="14" height="150" fill="#999" stroke="#555" stroke-width="2"/><path d="M236 140h-20M236 180h-20M236 220h-20" stroke="#777" stroke-width="5"/>' +
  '<g transform="translate(190 110)"><path d="M0-80C14-62 18-40 18-10V40H-18V-10C-18-40-14-62 0-80z" fill="#f3f3f3" stroke="#111" stroke-width="3"/><circle cy="-30" r="9" fill="#6fa8dc" stroke="#111" stroke-width="3"/>' +
  '<path d="M-18 10L-36 44H-18zM18 10L36 44H18z" fill="#cc0000" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M-12 44Q0 120 12 44z" fill="#ff9900"/><path d="M-6 44Q0 90 6 44z" fill="#ffd966"/></g>' +
  '<g fill="#e6e6e6" stroke="#bbb" stroke-width="2"><circle cx="140" cy="262" r="30"/><circle cx="185" cy="270" r="34"/><circle cx="235" cy="266" r="30"/><circle cx="100" cy="280" r="26"/><circle cx="280" cy="282" r="26"/></g><rect y="284" width="400" height="16" fill="#555"/></svg>',
  '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="bpSky3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3b8f"/><stop offset=".6" stop-color="#f6935a"/><stop offset="1" stop-color="#ffd27f"/></linearGradient></defs>' +
  '<rect width="400" height="300" fill="url(#bpSky3)"/><g fill="#5a5a66" opacity=".85"><circle cx="200" cy="60" r="34"/><circle cx="240" cy="44" r="28"/><circle cx="165" cy="40" r="24"/><circle cx="225" cy="80" r="26"/></g>' +
  '<path d="M60 300L170 120H230L340 300z" fill="#5b3a29" stroke="#2e1d14" stroke-width="3" stroke-linejoin="round"/><path d="M170 120H230L215 140H185z" fill="#ff5a1f"/>' +
  '<path d="M190 124C186 170 160 210 150 300H172C180 230 200 180 200 124zM210 124C216 180 250 230 262 300H244C232 240 214 190 210 124z" fill="#ff7b00"/>' +
  '<g fill="#ffb300" stroke="#cc0000" stroke-width="2"><circle cx="160" cy="98" r="7"/><circle cx="246" cy="92" r="6"/><circle cx="200" cy="96" r="8"/><circle cx="130" cy="120" r="5"/><circle cx="272" cy="118" r="5"/></g>' +
  '<rect y="270" width="400" height="30" fill="#2e86c1"/><path d="M0 276q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#aed6f1" stroke-width="3"/></svg>',
  '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="300" fill="#0d1030"/>' +
  '<g fill="#fff"><circle cx="30" cy="30" r="1.8"/><circle cx="120" cy="60" r="1.4"/><circle cx="350" cy="30" r="2"/><circle cx="380" cy="140" r="1.4"/><circle cx="40" cy="250" r="1.8"/><circle cx="330" cy="260" r="1.6"/><circle cx="200" cy="20" r="1.4"/><circle cx="90" cy="180" r="1.2"/><circle cx="260" cy="280" r="1.4"/></g>' +
  '<path d="M300 70L360 40" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="300" cy="70" r="4" fill="#fff"/>' +
  '<ellipse cx="200" cy="160" rx="150" ry="34" fill="none" stroke="#c9a66b" stroke-width="12" transform="rotate(-14 200 160)"/>' +
  '<circle cx="200" cy="160" r="70" fill="#e8c27a" stroke="#8a6d3b" stroke-width="3"/><path d="M134 140q66-14 132 0M132 166q68-12 136 0M140 190q60-10 120 0" stroke="#c99a50" stroke-width="7" fill="none"/>' +
  '<path d="M60 196A150 34 -14 0 0 340 124" fill="none" stroke="#e0c08a" stroke-width="12" transform="rotate(0)"/>' +
  '<circle cx="72" cy="78" r="16" fill="#bbb" stroke="#888" stroke-width="2"/><circle cx="66" cy="74" r="3" fill="#999"/></svg>'
];
var BOOST_FW_CLASSIC = ["#2a62c4", "#f1c232", "#e06666", "#6aa84f", "#8e7cc3"];
var boostFwRunning = null;
function boostFwColors() {
  var cs = getComputedStyle(document.documentElement), out = [];
  ["--s-accent", "--s-strip", "--s-btn", "--s-intro", "--s-line"].forEach(function (v) {
    var c = cs.getPropertyValue(v).trim();
    if (/^#[0-9a-f]{6}$/i.test(c) && out.indexOf(c) < 0 && !/^#(f[0-9a-f]){3}$/i.test(c) && !/^#([0-3][0-9a-f]){3}$/i.test(c)) out.push(c);   // skip near-white and near-black
  });
  return out.length >= 2 ? out.concat(["#ffd75e"]) : BOOST_FW_CLASSIC;
}
function boostFwStop() { if (boostFwRunning) boostFwRunning(); }
var BOOST_MOMENTS = {
  coins: { styles: ["pixel", "ghost", "arcade"], line: "Level clear!" },
  rocket: { styles: ["cosmic"], line: "Mission complete." },
  ocean: { styles: ["ocean"], line: "Making waves." },
  pow: { styles: ["comic", "sketch", "manga", "monster", "popart"], line: "POW! Every point." },
  hearts: { styles: ["hearts", "mixtape", "popheart"], line: "A perfect match." },
  clover: { styles: ["clover", "gold"], line: "You found the pot of gold." },
  petals: { styles: ["blossom", "fieldday", "butterfly"], line: "In full bloom." },
  bats: { styles: ["potion"], line: "Spooky good." },
  snow: { styles: ["snow", "garland", "gingerbread", "sweater"], line: "Snow-tastic." }
}
function boostMomentFor() {
  var st = document.documentElement.getAttribute("data-style") || "";
  for (var k in BOOST_MOMENTS) if (BOOST_MOMENTS[k].styles.indexOf(st) >= 0) return k;
  return "fireworks";
}
function boostCelebrate(points, max) {
  boostFwStop();
  var banner = document.createElement("div");
  banner.className = "fwbanner"; banner.setAttribute("role", "status");
  banner.textContent = points + " / " + max + ". Perfect score!";
  var moment = boostMomentFor();
  banner.setAttribute("data-moment", moment);
  var sm = document.createElement("small"); sm.textContent = moment === "fireworks" ? "Every point. Nice work." : BOOST_MOMENTS[moment].line; banner.appendChild(sm);
  document.body.appendChild(banner);
  requestAnimationFrame(function () { banner.classList.add("on"); });
  var hideBanner = setTimeout(function () { banner.classList.remove("on"); setTimeout(function () { banner.remove(); }, 400); }, 5400);
  var calm = false;   // Donny: "I want the full animation" (2026.12.10): every student gets the full show, even when the computer asks for less motion
  var cv = document.createElement("canvas"); cv.className = "fwcanvas"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var ctx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), W, H;
  if (!ctx) { cv.remove(); boostFwRunning = function () { clearTimeout(hideBanner); banner.remove(); boostFwRunning = null; }; return; }
  function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener("resize", size);
  var colors = boostFwColors(), rockets = [], sparks = [], flashes = [], t0 = performance.now(), raf = 0, END = 6800;
  function stop() { cancelAnimationFrame(raf); removeEventListener("resize", size); cv.remove(); clearTimeout(hideBanner); banner.remove(); boostFwRunning = null; }
  boostFwRunning = stop;
  if (moment !== "fireworks") { boostMoment(); return; }
  if (calm) {   // less motion: still bursts that fade in and out where they are (nothing flies or falls)
    var still = [];
    for (var q = 0; q < 6; q++) still.push({ at: q * 450, x: W * (0.12 + 0.76 * Math.random()), y: H * (0.18 + 0.4 * Math.random()), r: 50 + Math.random() * 40, c: colors[q % colors.length] });
    var calmFrame = function (now) {
      var t = now - t0; ctx.clearRect(0, 0, W, H);
      still.forEach(function (b) {
        var age = t - b.at; if (age < 0 || age > 2200) return;
        ctx.globalAlpha = age < 500 ? age / 500 : Math.max(0, 1 - (age - 500) / 1700);
        ctx.strokeStyle = b.c; ctx.lineWidth = 4; ctx.lineCap = "round";
        for (var i = 0; i < 18; i++) { var a = i / 18 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * b.r * .35, b.y + Math.sin(a) * b.r * .35); ctx.lineTo(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r); ctx.stroke(); }
      });
      ctx.globalAlpha = 1;
      if (t < 5600) raf = requestAnimationFrame(calmFrame); else stop();
    };
    raf = requestAnimationFrame(calmFrame);
    return;
  }
  // The style's own moment: shapes that fly, fall, float or swim over the page for about 6 seconds, then clean up like the fireworks.
  function boostMoment() {
    var P = [], todo = [], last = t0, u = Math.min(W, H) / 800, head = getComputedStyle(document.documentElement).getPropertyValue("--s-head").trim() || "Impact, Arial, sans-serif";
    function R(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function at(ms, fn) { todo.push({ at: ms, fn: fn }); }
    function add(o) {
      var p = { x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, rot: R(0, 6.28), vr: 0, life: 3, age: 0, s: 10, c: "#fff", k: "rect", sway: 0, sw: 3, glow: false, tw: 0 };
      for (var key in o) p[key] = o[key];
      P.push(p); return p;
    }
    function shape(p) {
      var s = p.s, i, a, r;
      ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
      if (p.k === "coin") {   // an 8-bit coin that spins
        var w = Math.max(0.15, Math.abs(Math.cos(p.age * 7))), q = s / 6;
        ctx.rotate(-p.rot); ctx.scale(w, 1);
        ctx.fillStyle = "#8a5a00"; ctx.fillRect(-2 * q, -3 * q, 4 * q, 6 * q); ctx.fillRect(-3 * q, -2 * q, 6 * q, 4 * q);
        ctx.fillStyle = "#f9c23c"; ctx.fillRect(-2 * q, -2 * q, 4 * q, 4 * q); ctx.fillRect(-q, -2.4 * q, 2 * q, 4.8 * q);
        ctx.fillStyle = "#fff6c2"; ctx.fillRect(-1.5 * q, -1.5 * q, q, 2 * q);
      } else if (p.k === "heart") {
        ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.bezierCurveTo(-s * .9, -s * .2, -s * .4, -s * .85, 0, -s * .35); ctx.bezierCurveTo(s * .4, -s * .85, s * .9, -s * .2, 0, s * .35); ctx.fill();
      } else if (p.k === "clover") {
        for (i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * 2.094); ctx.beginPath(); ctx.arc(0, -s * .32, s * .28, 0, 7); ctx.fill(); ctx.restore(); }
        ctx.lineWidth = s * .1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * .1, s * .4, s * .3, s * .6); ctx.stroke();
      } else if (p.k === "petal") {
        ctx.scale(1, .55 + .45 * Math.cos(p.age * p.sw)); ctx.beginPath(); ctx.ellipse(0, 0, s * .55, s * .3, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.ellipse(-s * .15, -s * .05, s * .2, s * .08, 0, 0, 7); ctx.fill();
      } else if (p.k === "bat") {   // wings flap
        ctx.rotate(-p.rot); ctx.scale(1, .35 + .65 * Math.abs(Math.sin(p.age * 14)));
        ctx.beginPath(); ctx.moveTo(0, -s * .12); ctx.quadraticCurveTo(-s * .3, -s * .45, -s, -s * .2); ctx.quadraticCurveTo(-s * .75, -s * .05, -s * .7, s * .15);
        ctx.quadraticCurveTo(-s * .5, 0, -s * .35, s * .2); ctx.quadraticCurveTo(-s * .2, s * .05, 0, s * .25); ctx.quadraticCurveTo(s * .2, s * .05, s * .35, s * .2);
        ctx.quadraticCurveTo(s * .5, 0, s * .7, s * .15); ctx.quadraticCurveTo(s * .75, -s * .05, s, -s * .2); ctx.quadraticCurveTo(s * .3, -s * .45, 0, -s * .12); ctx.fill();
      } else if (p.k === "snow") {
        ctx.lineWidth = Math.max(1.5, s * .09); ctx.lineCap = "round";
        for (i = 0; i < 6; i++) { ctx.rotate(1.047); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * .5); ctx.moveTo(0, -s * .3); ctx.lineTo(-s * .12, -s * .42); ctx.moveTo(0, -s * .3); ctx.lineTo(s * .12, -s * .42); ctx.stroke(); }
      } else if (p.k === "bubble") {
        ctx.rotate(-p.rot); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.fillStyle = "rgba(120,210,245,.22)";
        ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "rgba(11,59,87,.35)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-s * .18, -s * .18, s * .08, 0, 7); ctx.fill();
      } else if (p.k === "fish") {
        var tail = Math.sin(p.age * 12) * .25;
        ctx.rotate(-p.rot); if (p.vx < 0) ctx.scale(-1, 1);
        ctx.beginPath(); ctx.ellipse(0, 0, s * .55, s * .3, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-s * .45, 0); ctx.lineTo(-s * .85, -s * .3 + tail * s * .3); ctx.lineTo(-s * .85, s * .3 + tail * s * .3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s * .28, -s * .06, s * .09, 0, 7); ctx.fill();
        ctx.fillStyle = "#0b3b57"; ctx.beginPath(); ctx.arc(s * .3, -s * .06, s * .045, 0, 7); ctx.fill();
      } else if (p.k === "star") {
        ctx.beginPath(); for (i = 0; i < 10; i++) { r = i % 2 ? s * .22 : s * .5; a = i * .628 - 1.57; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      } else if (p.k === "dot") {
        ctx.rotate(-p.rot); ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill();
      } else if (p.k === "rocket") {   // points up; its flame flickers
        ctx.rotate(-p.rot); var f = 1 + Math.random() * .35;
        ctx.fillStyle = "#ffb547"; ctx.beginPath(); ctx.moveTo(-s * .18, s * .62); ctx.quadraticCurveTo(0, s * (.62 + .9 * f), s * .18, s * .62); ctx.fill();
        ctx.fillStyle = "#fff6c2"; ctx.beginPath(); ctx.moveTo(-s * .09, s * .62); ctx.quadraticCurveTo(0, s * (.62 + .5 * f), s * .09, s * .62); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = "#102448"; ctx.lineJoin = "round";
        ctx.fillStyle = "#e84a4a"; ctx.beginPath(); ctx.moveTo(-s * .28, s * .1); ctx.lineTo(-s * .52, s * .62); ctx.lineTo(-s * .26, s * .55); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * .28, s * .1); ctx.lineTo(s * .52, s * .62); ctx.lineTo(s * .26, s * .55); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f4f8ff"; ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .42, -s * .5, s * .3, s * .62); ctx.lineTo(-s * .3, s * .62); ctx.quadraticCurveTo(-s * .42, -s * .5, 0, -s); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#5ad1ff"; ctx.beginPath(); ctx.arc(0, -s * .3, s * .14, 0, 7); ctx.fill(); ctx.stroke();
      } else if (p.k === "pow") {   // a comic burst with a word: it slams in, holds, then fades
        var k2 = p.age < .2 ? p.age / .2 * 1.15 : p.age < .3 ? 1.15 - (p.age - .2) * 1.5 : 1;
        ctx.rotate(-p.rot + p.tilt); ctx.scale(k2, k2);
        ctx.beginPath(); for (i = 0; i < 24; i++) { r = i % 2 ? s * .6 : s * (.95 + p.jag[i] * .1); a = i / 24 * 6.283; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
        ctx.fillStyle = "#ffe14d"; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = "#111"; ctx.lineJoin = "round"; ctx.stroke();
        ctx.font = Math.round(s * .42) + "px " + head; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 6; ctx.strokeStyle = "#111"; ctx.strokeText(p.word, 0, 2); ctx.fillStyle = p.c; ctx.fillText(p.word, 0, 2);
      } else {   // confetti
        ctx.scale(1, Math.cos(p.age * p.sw * 2)); ctx.fillRect(-s / 2, -s / 4, s, s / 2);
      }
    }
    function burstAt(x, y, cols, n) {
      for (var i = 0; i < n; i++) { var a = i / n * 6.283 + R(-.05, .05), sp = R(80, 340) * u * 1.3;
        add({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 140 * u, drag: .975, k: "dot", s: R(1.8, 3.2), c: pick(cols), life: R(1.3, 2), glow: true, tw: R(10, 25) }); }
    }
    var styleCols = colors;
    if (moment === "coins") {
      for (var i = 0; i < 60; i++) at(i * 25, function () { add({ x: W / 2 + R(-40, 40), y: H * .62, vx: R(-380, 380) * u, vy: -R(500, 900) * u * 1.1, g: 1500 * u, k: "coin", s: R(20, 28), life: 3, rot: 0 }); });
      for (i = 0; i < 40; i++) add({ x: R(0, W), y: R(0, H * .7), k: "dot", s: pick([3, 4, 5]), c: pick(styleCols.concat(["#ffffff"])), life: R(1, 2.4), tw: R(8, 16), rot: 0, vy: -20 });
    } else if (moment === "rocket") {
      var rk = add({ x: W / 2, y: H + 90, k: "rocket", s: 56, life: 2.6, rot: 0 });
      rk.fly = true;
      for (i = 0; i < 70; i++) add({ x: R(0, W), y: R(0, H), k: "star", s: R(6, 14), c: pick(["#ffffff", "#ffb547", "#9cc0f5"]), life: R(2, 3.6), tw: R(5, 12), vy: R(-10, 10) });
      at(2300, function () { burstAt(W / 2, H * .2, ["#ffb547", "#5ad1ff", "#ffffff", "#9cc0f5"], 140); });
    } else if (moment === "ocean") {
      for (i = 0; i < 90; i++) at(R(0, 1800), function () { add({ x: R(0, W), y: H + 30, vy: -R(120, 260) * u * 1.2, k: "bubble", s: R(10, 34), life: 6, sway: R(30, 70), sw: R(2, 4), rot: 0 }); });
      for (i = 0; i < 14; i++) (function (dir) { at(i * 160, function () { add({ x: dir > 0 ? -60 : W + 60, y: H * R(.25, .8), vx: dir * R(220, 340) * u * 1.3, k: "fish", s: R(34, 54), c: pick(["#ff805b", "#ffb547", "#19b7c6", "#ff9ad5"]), life: 7, sway: 40, sw: 4, rot: 0 }); }); })(i % 2 ? 1 : -1);
    } else if (moment === "pow") {
      [["POW!", "#ff4d4d", .27, .48, -.18], ["BAM!", "#2f6bf2", .73, .44, .2], [points + "/" + max + "!", "#8e44c8", .5, .72, -.07]].forEach(function (w, j) {
        at(j * 420, function () {
          var jag = []; for (var q = 0; q < 24; q++) jag.push(Math.random());
          add({ x: W * w[2], y: H * w[3], k: "pow", word: w[0], c: w[1], tilt: w[4], s: Math.min(150, Math.max(90, W / 7)), life: 1.7, rot: 0, jag: jag });
          for (var q2 = 0; q2 < 18; q2++) { var a = R(0, 6.28); add({ x: W * w[2], y: H * w[3], vx: Math.cos(a) * R(200, 420), vy: Math.sin(a) * R(200, 420), drag: .93, k: "dot", s: R(2.5, 4.5), c: "#111111", life: .7 }); }
        });
      });
    } else if (moment === "hearts") {
      for (i = 0; i < 70; i++) at(R(0, 1600), function () { add({ x: R(0, W), y: H + 30, vy: -R(160, 300) * u * 1.2, k: "heart", s: R(16, 34), c: pick(["#ef5d8f", "#f04d58", "#ff9ad5", "#a7395e", "#f8cc60"]), life: 6, sway: R(40, 90), sw: R(2, 4), vr: R(-.6, .6), rot: R(-.3, .3) }); });
    } else if (moment === "clover") {
      for (i = 0; i < 55; i++) at(R(0, 1500), function () { add({ x: R(0, W), y: -30, vy: R(200, 340) * u, g: 200 * u, k: "coin", s: R(20, 28), life: 5, rot: 0 }); });
      for (i = 0; i < 40; i++) at(R(0, 1500), function () { add({ x: R(0, W), y: -30, vy: R(80, 160) * u, k: "clover", s: R(18, 30), c: pick(["#2e9e5b", "#a5db52", "#125c43"]), life: 6, sway: R(40, 80), sw: R(2, 3), vr: R(-2, 2) }); });
    } else if (moment === "petals") {
      for (i = 0; i < 110; i++) at(R(0, 2200), function () { add({ x: R(-100, W), y: -20, vx: R(40, 110), vy: R(150, 260) * u, k: "petal", s: R(14, 24), c: pick(["#f48fb1", "#ea637b", "#f7b6c8", "#d9486b"]), life: 7, sway: R(50, 100), sw: R(1.5, 3), vr: R(-2, 2) }); });
    } else if (moment === "bats") {
      for (i = 0; i < 34; i++) at(R(0, 1400), function () { var left = Math.random() < .5; add({ x: left ? R(0, W * .4) : R(W * .6, W), y: H + 30, vx: (left ? 1 : -1) * R(60, 220), vy: -R(260, 420) * u * 1.2, k: "bat", s: R(22, 40), c: pick(["#1a1024", "#3b1f4f"]), life: 5, sway: R(40, 80), sw: R(3, 6), rot: 0 }); });
      for (i = 0; i < 40; i++) add({ x: R(0, W), y: R(H * .3, H), vy: -R(20, 60), k: "dot", s: R(2, 4), c: pick(["#ff8c1a", "#b6ff3b", "#ffd166"]), life: R(1.5, 3), glow: true, tw: R(6, 14) });
    } else if (moment === "snow") {
      for (i = 0; i < 120; i++) at(R(0, 2000), function () { add({ x: R(0, W), y: -20, vy: R(60, 130) * u, k: "snow", s: R(12, 28), c: pick(["#ffffff", "#dff1ff", "#b9dcf7"]), life: 8, sway: R(30, 70), sw: R(1, 2.5), vr: R(-1, 1), edge: true }); });
    }
    function step(now) {
      var t = now - t0, dt = Math.min(50, now - last) / 1000; last = now;
      todo = todo.filter(function (d) { if (d.at <= t) { d.fn(); return false; } return true; });
      ctx.clearRect(0, 0, W, H);
      var cur = P; P = [];   // shapes added while drawing (smoke, bursts) join the new list and start next frame
      cur.forEach(function (p) {
        p.age += dt; if (p.age > p.life) return;
        if (p.fly) {   // the rocket climbs faster and faster, puffing smoke
          var k = Math.min(1, p.age / 2.3); p.y = H + 90 - (H * .8 + 90) * k * k; p.x = W / 2 + Math.sin(k * 20) * 4;
          if (k >= 1) return;
          for (var m = 0; m < 3; m++) add({ x: p.x + R(-8, 8), y: p.y + p.s * .9, vx: R(-50, 50), vy: R(60, 160), drag: .95, k: "dot", s: R(4, 9), c: pick(["rgba(230,236,250,.9)", "#cdd8ee", "#ffffff"]), life: R(.8, 1.6), rot: 0 });
        } else {
          var d = Math.pow(p.drag, dt * 60);
          p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt + Math.sin(p.age * p.sw) * p.sway * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        }
        if (p.y > H + 120 || (p.y < -200 && p.vy < 0)) return;
        var a = Math.min(1, p.age * 6) * Math.min(1, (p.life - p.age) / Math.min(.8, p.life * .4));
        if (p.tw) a *= .55 + .45 * Math.sin(p.age * p.tw);
        ctx.save(); ctx.globalAlpha = Math.max(0, a);
        if (p.glow) { ctx.globalCompositeOperation = "lighter"; ctx.shadowBlur = 12; ctx.shadowColor = p.c; }
        if (p.edge) { ctx.shadowBlur = 3; ctx.shadowColor = "rgba(40,70,110,.55)"; }   // snow shows on a white page too
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); shape(p); ctx.restore();
        P.push(p);
      });
      if ((t < 6000 || P.length || todo.length) && t < 9000) raf = requestAnimationFrame(step); else stop();
    }
    raf = requestAnimationFrame(step);
  }
  var KINDS = ["peony", "ring", "willow", "peony", "crossette", "peony", "ring", "willow"];
  function addRocket(at, x, ty, kind, c) { rockets.push({ at: at, x: x, y: H + 10, ty: ty, kind: kind, c: c, done: false }); }
  for (var k = 0; k < 13; k++) addRocket(k * 270 + Math.random() * 140, W * (0.1 + 0.8 * Math.random()), H * (0.14 + 0.3 * Math.random()), KINDS[k % KINDS.length], colors[k % colors.length]);
  [0.2, 0.4, 0.6, 0.8].forEach(function (fx, j) { addRocket(4000 + j * 90, W * fx, H * (0.16 + 0.12 * Math.random()), j % 2 ? "willow" : "peony", colors[j % colors.length]); });   // the finale
  function spark(x, y, vx, vy, c, o) {
    o = o || {};
    sparks.push({ x: x, y: y, vx: vx, vy: vy, c: c, life: 1, decay: o.decay || 0.009 + Math.random() * 0.004, w: o.w || 2.2 + Math.random() * 1.8,
                  g: o.g == null ? 0.05 : o.g, drag: o.drag || 0.982, tw: !!o.tw, crackle: !!o.crackle, small: !!o.small });
  }
  function burst(r) {
    var big = Math.min(W, H) / 150, c2 = colors[(colors.indexOf(r.c) + 1) % colors.length];
    flashes.push({ x: r.x, y: r.y, life: 1, r: 70 + big * 12 });
    if (r.kind === "willow") {   // long gold strands that drift down and glitter
      for (var i = 0; i < 110; i++) { var a = Math.random() * Math.PI * 2, s = big * (0.4 + Math.random() * 0.8);
        spark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, i % 3 ? "#ffd75e" : "#fff4c2", { decay: 0.0055 + Math.random() * 0.003, g: 0.035, drag: 0.972, tw: true, w: 2 }); }
      return;
    }
    var n = r.kind === "ring" ? 70 : 130;
    for (var j = 0; j < n; j++) {
      var a1 = (j / n) * Math.PI * 2 + Math.random() * 0.06, s1 = r.kind === "ring" ? big * 1.3 * (0.95 + Math.random() * 0.1) : big * (0.35 + Math.random() * 0.9);
      spark(r.x, r.y, Math.cos(a1) * s1, Math.sin(a1) * s1, j % 4 === 0 ? "#ffffff" : (j % 3 === 0 ? c2 : r.c), { tw: Math.random() < 0.55, crackle: r.kind === "crossette" || Math.random() < 0.18 });
    }
    if (r.kind === "ring") for (var m = 0; m < 40; m++) { var a2 = Math.random() * Math.PI * 2, s2 = big * Math.random() * 0.5; spark(r.x, r.y, Math.cos(a2) * s2, Math.sin(a2) * s2, "#ffffff", { tw: true, w: 1.6 }); }
  }
  function frame(now) {
    var t = now - t0;
    ctx.globalCompositeOperation = "destination-out";   // fade what was drawn before: bright trails behind every spark
    ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    flashes.forEach(function (f) {
      var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, "rgba(255,255,255," + (0.85 * f.life) + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); f.life -= 0.12;
    });
    flashes = flashes.filter(function (f) { return f.life > 0; });
    rockets.forEach(function (r) {
      if (r.done || t < r.at) return;
      r.y -= Math.max(7, (r.y - r.ty) * 0.085);
      ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.9) spark(r.x + (Math.random() - 0.5) * 3, r.y + 6, (Math.random() - 0.5) * 0.6, 1 + Math.random(), "#ffd75e", { decay: 0.04, w: 1.6, g: 0.03, small: true });
      if (r.y - r.ty < 4) { r.done = true; burst(r); }
    });
    var born = [];
    sparks.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.life -= p.decay;
      if (p.life <= 0) return;
      if (p.crackle && p.life < 0.45) { p.crackle = false; for (var c = 0; c < 4; c++) { var a = Math.random() * Math.PI * 2; born.push([p.x, p.y, Math.cos(a) * 1.4, Math.sin(a) * 1.4]); } }
      var alpha = Math.min(1, p.life * 1.4);
      if (p.tw && p.life < 0.75) alpha *= Math.random() < 0.45 ? 0.12 : 1;   // shimmer: the spark flickers as it dies
      ctx.globalAlpha = alpha * 0.28; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.w * 2.4, 0, Math.PI * 2); ctx.fill();   // glow
      ctx.globalAlpha = alpha; ctx.strokeStyle = p.c; ctx.lineWidth = p.w; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke();
      if (!p.small) { ctx.fillStyle = "#ffffff"; ctx.globalAlpha = alpha * 0.9; ctx.beginPath(); ctx.arc(p.x, p.y, p.w * 0.45, 0, Math.PI * 2); ctx.fill(); }   // white-hot center
    });
    born.forEach(function (b) { spark(b[0], b[1], b[2], b[3], "#ffffff", { decay: 0.05, w: 1.5, tw: true, g: 0.02 }); });
    ctx.globalAlpha = 1;
    sparks = sparks.filter(function (p) { return p.life > 0; });
    if (t < END || sparks.length) raf = requestAnimationFrame(frame); else stop();
  }
  raf = requestAnimationFrame(frame);
}
var boostSay = { i: -1, rec: null, win: null, id: "", timer: 0, err: false };
function boostSpeech() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
function boostMicHere() {
  try { if (document.featurePolicy && document.featurePolicy.allowsFeature) return document.featurePolicy.allowsFeature("microphone"); } catch (e) {}
  try { return window.top === window; } catch (e) { return false; }
}
function boostListen(i) {
  var R = boostSpeech(), rec;
  try { rec = new R(); } catch (e) { setMeta(i, "Say it doesn't work in this browser. Type your answer instead.", "#cc0000"); return; }
  rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true;
  boostSay.i = i; boostSay.rec = rec;
  rec.onresult = function (e) {
    var heard = "";
    for (var k = e.resultIndex; k < e.results.length; k++) {
      var r = e.results[k];
      if (r.isFinal) boostSayAdd(i, r[0].transcript); else heard += r[0].transcript;
    }
    if (boostSay.rec === rec) setMeta(i, heard.trim() ? "Hearing: " + heard.trim() : "Listening. Talk now, then press Stop.", "#666");
  };
  rec.onerror = function (e) { boostSayError(i, e && e.error); };
  rec.onend = function () { if (boostSay.rec === rec) boostSayStop(true); };
  try { rec.start(); } catch (e) { boostSay.rec = null; boostSay.i = -1; setMeta(i, "Say it couldn't start. Press Say it again.", "#cc0000"); return; }
  boostSayButtons();
  setMeta(i, "Listening. Talk now, then press Stop.", "#666");
  var f = boostField(i);
  if (f) f.focus();
}
function boostSayError(i, code) {
  var t = {
    "not-allowed": "The microphone is blocked here. Click the icon at the left end of the address bar, set Microphone to Allow, then press Say it again.",
    "service-not-allowed": "The microphone is blocked here. Click the icon at the left end of the address bar, set Microphone to Allow, then press Say it again.",
    "no-speech": "Say it didn't hear anything. Press Say it and talk a little closer to the computer.",
    "audio-capture": "Say it can't find a microphone on this computer. Type your answer instead.",
    "network": "Say it needs the internet to turn talking into words. Check the Wi-Fi, then press Say it again."
  }[String(code)];
  if (code === "aborted") return;
  boostSay.err = true;
  setMeta(i, t || "Say it stopped. Press Say it to try again.", "#cc0000");
}
function boostSayAdd(i, t) {
  var f = boostField(i);
  t = String(t || "").replace(/\s+/g, " ").trim();
  if (!f || !t || f.disabled || S.locked) return;
  var v = f.value;
  if (!v.trim() || /[.!?]\s*$/.test(v)) t = t.charAt(0).toUpperCase() + t.slice(1);
  var nv = v + (v && !/\s$/.test(v) ? " " : "") + t;
  if (f.maxLength > 0 && nv.length > f.maxLength) nv = nv.slice(0, f.maxLength);
  f.value = nv;
  f.dispatchEvent(new Event("input", { bubbles: true }));
}
function boostSayStop(ended) {
  var i = boostSay.i;
  clearInterval(boostSay.timer); boostSay.timer = 0;
  if (boostSay.rec) { var r = boostSay.rec; boostSay.rec = null; try { r.stop(); } catch (e) {} }
  if (boostSay.win) { var w = boostSay.win; boostSay.win = null; if (!ended) { try { w.close(); } catch (e) {} } }
  boostSay.i = -1; boostSay.id = "";
  boostSayButtons();
  if (i >= 0 && !boostSay.err && document.getElementById("m" + i)) {
    var f = boostField(i), changed = f && f.value.trim() && (typeof saved === "undefined" || f.value.trim() !== String(saved[i] || ""));
    setMeta(i, changed ? "Not checked yet. Fix any word Say it got wrong, then press Check." : "", "#b45f06");
  }
}

/* ---- self-check/levels.js ---- */
var LV_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.85 5.9 6.45.8-4.75 4.45 1.2 6.4L12 17l-5.75 3.15 1.2-6.4L2.7 9.3l6.45-.8z"/></svg>';
var LV_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
var LV_LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
var LV_CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#ffd966" stroke="#ffd966" stroke-width="1.5" stroke-linejoin="round"/></svg>';

window.SC_WINS = {
  HOT: BOOST_HOT, MIC: BOOST_MIC, FLAME: BOOST_FLAME, badges: WIN_BADGES, pics: BOOST_PICS, celebrate: boostCelebrate, calm: boostFwStop,
  STAR: LV_STAR, CHECK: LV_CHECK, LOCK: LV_LOCK, CROWN: LV_CROWN,
  say: { can: function () { return !!(boostSpeech() && boostMicHere()); }, on: function () { return !!boostSay.rec; }, bad: function () { return boostSay.err; }, use: function (h) { host = h; },
    start: function () { boostSay.err = false; boostListen(0); }, stop: function () { boostSayStop(false); } }
};
})();

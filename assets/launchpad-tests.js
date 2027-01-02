/* One page (Donny, 2026-12-23): "it seems redundant having a test page and a launchpad. can we just merge the test page onto the
   launchpad?" A test opens ON the Launchpad: a full-size view under the site's top bar, with "‹ Launchpad" to go back to the same place
   in the list. The view is a frame of /pass/tests/?in=launchpad (class-tools assessments/web/tests/, its in-launchpad.js is the other
   side of this), so the two pages' styles never clash. It stays loaded once opened, so the next test opens at once.
   Address: /launchpad#test/<id>/<tab>. The history is this page's: the frame only ever replaces its own address.
   An old assignment (a Review Game, Video Check, Live Lesson or Escape Room, whose questions live in its own Google Sheet) opens the same way in
   its editor: /launchpad#sheet/<card id>, with the frame at #sheet/<Google Sheet id>. The card id is only known once the list is read, so that
   address waits for it (listed).
   Boxes: the same frame with only a box showing over the Launchpad (+ New, Recently deleted, a new school year). #new/<which> opens one.
   Google can't sign in inside a frame, so the sign-in for the tests happens here and comes back to the same address (test-pass.js).
   launchpad.html calls LP_TESTS_VIEW(ctx) once. ctx: back(id), made(ids), deleted(ids), units(), carded(id), titleOf(id), toast(text, undo, bad),
   signed() (the tests' sign-in changed), student() (student view is on), loaded() (the list is read), sheetCard(card or sheet id) (an old
   assignment's {id, sheet, test}), sheetInfo(sheet id) (its {title, kind, link}). Here an old assignment's path is "sheet/<sheet id>". */
window.LP_TESTS_VIEW = function(ctx){
  "use strict";
  var FRAME = "/pass/tests/?in=launchpad";
  var box = null, bar = null, wait = null, frame = null, api = null, mode = "", want = "", job = "", last = "", timer = 0, stale = false, title0 = document.title;
  var card0 = "", started = false;   // card0: the open old assignment's card

  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
  function button(text, cls, go){ var b = el("button", "lp-btn" + (cls ? " " + cls : ""), text); b.type = "button"; b.addEventListener("click", go); return b; }
  function who(){ var c = window.IS8ClassPass; return c ? c.who() : {}; }
  function signedIn(){ var s = who(); return Boolean(s.setUp && s.signedIn && s.teacher); }

  /* ---------- the view ---------- */
  function build(){
    if(box) return;
    box = el("div", "lp-tests"); box.hidden = true;
    bar = el("div", "lp-tests-bar"); bar.hidden = true;
    wait = el("div", "lp-tests-wait"); wait.setAttribute("role", "status");
    box.appendChild(bar); box.appendChild(wait);
    document.body.appendChild(box);
    window.addEventListener("resize", under);
  }
  function under(){ var t = document.querySelector(".topbar"); if(box) box.style.setProperty("--lp-under", (t ? t.offsetHeight : 0) + "px"); }
  // m: "page" (under the top bar), "box" (over everything, see-through) or "" (put away; the frame stays loaded)
  function show(m){
    if(!box && !m) return;
    build(); under();
    var was = mode;
    mode = m;
    box.hidden = !m;
    box.className = "lp-tests" + (m ? " " + m : "");
    document.body.classList.toggle("lp-testing", m === "page");
    document.documentElement.style.overflow = m ? "hidden" : "";
    document.documentElement.style.scrollbarGutter = m === "box" ? "stable" : "";   // the list behind a box doesn't shift
    Array.prototype.forEach.call(document.querySelectorAll("main.lp, #lpPanel"), function(n){ n.inert = Boolean(m); });
    var top = document.querySelector(".topbar"); if(top) top.inert = m === "box";
    document.title = m === "page" ? (ctx.titleOf(last) || "Assignment") + " · Launchpad" : title0;
    if(m && api && frame) frame.focus();
    if(was && !m){ var id = was === "page" ? last : ""; ctx.back(id); }
  }
  function say(node){ wait.textContent = ""; if(node){ wait.appendChild(node); wait.hidden = false; } else wait.hidden = true; }
  function opening(){
    var c = el("div", "lp-tests-card");
    c.appendChild(el("p", null, "Opening..."));
    c.appendChild(button("‹ Launchpad", "alt", leave));
    say(c);
  }
  function load(hash){
    opening();
    if(frame) return;   // it is on its way: ready() takes it to what is wanted by then
    frame = el("iframe", "lp-tests-frame");
    frame.title = "Your assignments";
    frame.src = FRAME + hash;
    box.appendChild(frame);
    timer = setTimeout(function(){
      var c = el("div", "lp-tests-card");
      c.appendChild(el("p", null, "This is taking a long time. Check the internet connection, then try again."));
      var r = el("div", "lp-btns"); r.appendChild(button("Try again", "", function(){ drop(); if(job) run(job); else open(want); })); r.appendChild(button("‹ Launchpad", "alt", leave));
      c.appendChild(r); say(c);
    }, 30000);
  }
  function drop(){ clearTimeout(timer); if(frame) frame.remove(); frame = null; api = null; }

  /* ---------- the address ---------- */
  function setHash(h, push){
    if(location.hash === h) return;
    try { history[push ? "pushState" : "replaceState"](null, "", h || location.pathname + location.search); } catch(e){ /* the address stays as it was */ }
  }
  function isSheet(path){ return /^sheet\//.test(path || ""); }
  function idIn(path){ return String(path || "").split("/").slice(0, isSheet(path) ? 2 : 1).join("/"); }
  // a path as this page's address
  function addr(path){ return isSheet(path) ? "#sheet/" + card0 + path.slice(idIn(path).length) : "#test/" + path; }
  // the frame to a path. An old assignment's address is written straight into the frame (only the part after # changes, so nothing reloads)
  function goTo(path){
    if(isSheet(path)) frame.contentWindow.location.replace(FRAME + "#" + path);
    else api.go(path);
  }
  function open(path){
    want = path; job = ""; last = idIn(path);
    show("page");
    if(!signedIn()){
      if(!api){ drop(); card(); return; }
      ranOut();   // the page he was on may hold typing that isn't saved: it stays, under the yellow bar
    }
    if(!api){ load(isSheet(path) ? "#" + path : "#assignments/" + path); return; }
    say(null);
    goTo(path);
  }
  function leave(){
    want = ""; job = "";
    if(/^#(test|new|sheet)\//.test(location.hash)) setHash("", true);
    if(api) api.go(""); else drop();
    show("");
  }
  // one of the tests page's own boxes, with nothing behind it but the Launchpad
  function run(what){
    job = what; want = "";
    show("box");
    if(!signedIn()){ if(api) stale = true; else drop(); setHash("#new/" + what); card(); return; }
    if(!api){ load("#assignments"); return; }
    say(null); job = "";
    api.go("");
    setTimeout(function(){ api.run(what); }, 0);
  }
  function route(){
    var h = location.hash, m = /^#test\/([a-z0-9]{4,20}(?:\/[\w%.~-]+){0,3})\/?$/.exec(h), n = /^#new\/([a-z]+)$/.exec(h), s = /^#sheet\/([\w-]{6,100})((?:\/[\w%.~-]+){0,3})\/?$/.exec(h);
    if(ctx.student()) return;
    if(s){ toSheet(s[1], s[2]); return; }
    if(m){ if(m[1] !== want || mode !== "page") open(m[1]); }
    else if(n){ setHash(""); run(n[1]); }
    else if(mode === "page"){ want = ""; if(api) api.go(""); else drop(); show(""); }
  }
  function toSheet(id, tab){
    if(!started || !ctx.loaded()) return;   // listed() or start() comes back to it
    var c = ctx.sheetCard(id);
    if(!c){
      want = ""; setHash(""); if(mode === "page"){ if(api) api.go(""); else drop(); show(""); }
      ctx.toast("That assignment isn't on this list any more.", null, true);
      return;
    }
    if(c.test){ setHash("#test/" + c.test + "/questions"); route(); return; }   // it was brought into the new format since
    card0 = c.id;
    var path = "sheet/" + c.sheet + tab;
    setHash(addr(path));
    if(path !== want || mode !== "page") open(path);
  }
  window.addEventListener("hashchange", route);

  /* ---------- signing in to the tests ---------- */
  // Google's button (or the practice list on this computer), with what it is for. after(): signed in as the teacher
  function signIn(into, after){
    var s = who(), spot = el("div", "lp-signin"), msg = el("p", "cp-msg"); msg.setAttribute("role", "status");
    if(s.signedIn && !s.teacher){ into.appendChild(el("p", null, "This computer is signed in to the assignments as a student. Sign in with your own school account.")); }
    into.appendChild(spot); into.appendChild(msg);
    if(!window.IS8ClassPass){ msg.textContent = "The assignments' sign-in didn't load. Reload this page."; return; }
    if(!s.setUp){ msg.textContent = "Assignments aren't connected to their web app yet."; return; }
    window.IS8ClassPass.signInButton(spot, msg, function(st){
      if(!st || !st.teacher){ msg.className = "cp-msg bad"; msg.textContent = "That is a student's account. Pick the teacher's."; return; }
      signedAgain(); ctx.signed(); after();
    });
  }
  // it ran out while a test is open: what is on the page stays until he signs in
  function ranOut(){
    build(); stale = true;
    if(!bar.hidden) return;
    bar.textContent = "";
    bar.appendChild(el("p", null, "Your sign-in for the assignments ran out, so nothing saves until you sign in again."));
    signIn(bar, function(){});
    bar.hidden = false;
  }
  // signed in from the bar, or from a box somewhere else on the page: the open test reads everything again
  function signedAgain(){ if(bar) bar.hidden = true; if(stale && api) api.reload(); stale = false; }
  function card(){
    if(bar) bar.hidden = true;   // one place to sign in at a time
    var c = el("div", "lp-tests-card");
    c.appendChild(el("h2", null, "Sign in to your assignments"));
    c.appendChild(el("p", null, (isSheet(want) ? "Changing this assignment's questions uses" : "Your assignments use") + " your school Google account. You stay signed in on this computer."));
    signIn(c, function(){ if(job) run(job); else if(want) open(want); else show(""); });
    c.appendChild(button("‹ Launchpad", "alt", leave));
    say(c);
  }

  /* ---------- what the tests page tells this one (in-launchpad.js) ---------- */
  window.LP_TESTS = {
    ready: function(a){
      clearTimeout(timer); api = a;
      if(mode) say(null);
      if(job){ var j = job; job = ""; api.run(j); }
      else if(want) goTo(want);
      else show("");
      if(mode) frame.focus();
    },
    // where it is now. path "" = its list, which never shows here; boxed = a box is open over it
    at: function(path, how, boxed){
      if(path){
        want = path; last = idIn(path);
        if(isSheet(path)){ var c = ctx.sheetCard(card0); if(!c || c.sheet !== last.slice(6)){ c = ctx.sheetCard(last.slice(6)); card0 = c ? c.id : last.slice(6); } }
        setHash(addr(path), how === "push");
        if(mode !== "page") show("page"); else document.title = (ctx.titleOf(last) || "Assignment") + " · Launchpad";
        return;
      }
      if(how !== "push" && mode === "page" && isSheet(want)) return;   // an old assignment's editor, or a box over it: not the tests page's list
      if(how === "push"){ want = ""; setHash("", true); }
      if(boxed) show("box");
      else if(!job && !/^#(test|sheet)\//.test(location.hash)) show("");
    },
    signin: function(){
      if(frame && api){
        ranOut();
        if(!mode) ctx.signed();
        return;
      }
      drop(); if(mode) card();
      ctx.signed();
    },
    toast: function(text, undo, bad){ ctx.toast(text, undo, bad); return true; },
    made: function(id){ ctx.made([id]); },
    deleted: function(ids){ ctx.deleted(ids); },
    sheetInfo: function(id){ return ctx.sheetInfo(id); },   // {title, kind, link}: what the old assignment's editor shows and previews; null = not on the list
    units: function(){ return ctx.units(); },
    carded: function(id){ return ctx.carded(id); }
  };

  return {
    // once at the start: reads Google's answer if there is one (that puts the place back in the address), then opens what the address says
    start: function(){
      var go = function(){ started = true; ctx.signed(); route(); };
      if(window.IS8ClassPass) window.IS8ClassPass.ready(go); else go();
    },
    listed: function(){ if(/^#sheet\//.test(location.hash)) route(); },   // the list is read
    run: run, signIn: signIn, signedIn: signedIn, who: who,
    isOpen: function(){ return Boolean(mode); },
    // the site's teacher signed out, or student view: nothing of the tests stays on the page
    lock: function(){ drop(); want = job = ""; if(bar) bar.hidden = true; if(mode){ if(/^#(test|new|sheet)\//.test(location.hash)) setHash(""); show(""); } }
  };
};

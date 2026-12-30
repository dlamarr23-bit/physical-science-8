/* One page (Donny, 2026-12-23): "it seems redundant having a test page and a launchpad. can we just merge the test page onto the
   launchpad?" The Launchpad (/launchpad) is the one place now. This page is only shown inside it:
   - in the Launchpad's frame (/pass/tests/?in=launchpad#assignments/<id>/<tab>): no top bar and no list, just the open assignment, or
     just a box over the Launchpad (New, Copy from ..., Recently deleted, a new school year). The Launchpad keeps the address and
     Back / Forward (physical-science-8 assets/launchpad-tests.js; it puts LP_TESTS on its window for this file).
     An old Review Game, Video Check, Live Lesson or the Escape Room opens in the same frame at #sheet/<Google Sheet id> (sheet-editor.js): the
     Launchpad's go('sheet/<id>') shows it, and at('sheet/<id>') says it is open. LP_TESTS.sheetInfo(id) gives its card's { title, link }.
   - opened by itself it goes on to /launchpad, same assignment and tab, so old links in emails and bookmarks still work. Not at #pear:
     the Copy from Pear bookmark talks to that window. Once the assignment is made and its box is closed, it goes on too.
   On the practice server (serve-web.mjs) there is no Launchpad, so there the page works by itself as it always did.
   Loaded first, before the page draws. assignments-page.js calls go, toast, arrived and mount. */
(function () {
  'use strict';
  var html = document.documentElement, P = null, page = null, sheet = null, pending = '', hadBox = false, leaving = false;
  var SHEET = /^#sheet\/[\w-]{20,80}(\/[\w%.~\/-]*)?$/;
  var MADE = 'ps8-lp-made';   // new assignments still to get their card (localStorage, read by the Launchpad)
  try { if (/[?&]in=launchpad(&|$)/.test(location.search) && window.parent !== window) P = window.parent.LP_TESTS || null; } catch (e) { P = null; }
  var here = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || !!window.PS8_LAUNCHPAD;   // is there a Launchpad on this site
  var outside = !P && here;
  function away(hash) {
    if (leaving) return;
    leaving = true;
    var m = /^#assignments\/(.+)$/.exec(hash || '');
    location.replace('/launchpad' + (m ? '#test/' + m[1] : SHEET.test(hash || '') ? hash : ''));
  }
  // Google's sign-in answer stays until test-pass.js has read it
  if (outside && location.hash !== '#pear' && !/[#&]state=tests(&|$)/.test(location.hash)) away(location.hash);
  if (P) html.classList.add('in-lp');
  else if (outside) html.classList.add('in-lp', 'in-pear');

  // this page's own address with another hash, written out in full: when the Launchpad starts the move, a bare "#..." would be the Launchpad's
  function at(to) { return location.pathname + location.search + (SHEET.test('#' + to) ? '#' + to : '#assignments' + (to ? '/' + to : '')); }
  function path() { if (SHEET.test(location.hash)) return location.hash.slice(1); var m = /^#assignments\/(.+)$/.exec(location.hash); return m ? m[1] : ''; }
  function isList() { return !SHEET.test(location.hash) && page.view() === 'list'; }
  // a box is open: this page's, or Copy from a Self-Check, which has a layer of its own
  function box() { return !!(page && (page.layer.firstChild || document.getElementById('scImport'))); }
  function check() {
    var open = box();
    html.classList.toggle('has-box', open);
    if (P) { if (isList()) P.at('', '', open); return; }
    if (open) { hadBox = true; return; }
    if (hadBox) (function wait(n) { if (box()) return; if (page.busy() && n) setTimeout(function () { wait(n - 1); }, 300); else away(pending ? '#assignments/' + pending : ''); })(40);
  }
  var IN = {
    framed: !!P,
    isLeaving: function () { return leaving; },
    // Google's sign-in came back here, or this window has nothing left to do
    done: function () { if (outside && location.hash !== '#pear') { away(location.hash); return true; } return false; },
    needSignIn: function () { if (P) P.signin(); return !!P; },
    // the page moves to another assignment or tab: the Launchpad's address keeps the history, this one is only replaced
    go: function (to) {
      if (P) { P.at(to, 'push', false); location.replace(at(to)); return true; }
      if (outside) { pending = to; return true; }
      return false;
    },
    arrived: function () {
      if (!P || !page) return;
      var list = isList();
      html.classList.toggle('at-list', list);
      P.at(list ? '' : path(), '', box());
    },
    toast: function (text, undo, bad) { return !!(P && page && (isList() || !path()) && P.toast(text, undo, bad)); },
    units: function () { return P ? P.units() : []; },
    carded: function (id) { return !P || P.carded(id); },
    made: function (id) {
      if (!id || !here) return;
      if (P) { P.made(id); return; }
      try { var l = JSON.parse(localStorage.getItem(MADE) || '[]'); if (l.indexOf(id) === -1) l.push(id); localStorage.setItem(MADE, JSON.stringify(l)); } catch (e) { /* the Launchpad says it isn't on the list */ }
    },
    // every answer the page gets: a new assignment gets its card, a deleted one loses it
    answered: function (action, data, r) {
      if (!r) return;
      if (r.error === 'signin' && P) P.signin();
      if (!r.ok) return;
      if ((action === 'checkMake' || action === 'checkDuplicate') && r.id) IN.made(r.id);
      else if (action === 'checkUndelete') IN.made(data.id);
      else if (action === 'checkDelete' && P) P.deleted((r.deleted || []).map(function (d) { return d.id; }));
    },
    // sheet-editor.js is up: { reload() }. Its Launchpad card's name and student link, when the Launchpad gives them
    sheet: function (x) { sheet = x; window.addEventListener('hashchange', function () { if (SHEET.test(location.hash)) IN.arrived(); }); },
    sheetInfo: function (id) { try { return P && P.sheetInfo ? P.sheetInfo(id) : null; } catch (e) { return null; } },
    // assignments-page.js is up. x: { layer, view(), busy(), act(name, el), main, reload() }
    mount: function (x) {
      if (!P && !outside) return;   // the practice server
      page = x;
      new MutationObserver(check).observe(x.layer, { childList: true });
      new MutationObserver(check).observe(document.body, { childList: true });
      if (!P) { html.classList.add('at-list'); check(); return; }
      IN.arrived();
      P.ready({
        go: function (to) { if (at(to) === location.pathname + location.search + location.hash) IN.arrived(); else location.replace(at(to)); },
        reload: function () { x.reload(); if (sheet) sheet.reload(); },
        // the Launchpad's + New menu and the links under its list: this page's own boxes
        run: function (what) {
          var el = function (v) { return { dataset: { v: v } }; };
          if (what === 'test' || what === 'classwork' || what === 'game' || what === 'video' || what === 'lesson' || what === 'escape') { x.act('new', el()); x.act('nwLabel', el(what === 'test' ? 'Test' : what === 'game' ? 'Review game' : what === 'video' ? 'Video Check' : what === 'lesson' ? 'Live Lesson' : what === 'escape' ? 'Escape Room' : 'Classwork')); }
          else if (what === 'pear') x.act('pearHelp', el());
          else if (what === 'selfcheck') x.act('scImport', el());
          else if (what === 'csv') x.act('csvImport', el());
          else if (what === 'deleted') x.act('delList', el());
          else if (what === 'year') { var y = x.main.querySelector('[data-gr="year"]'); if (y) y.click(); }
          if (!box()) P.at('', '', false);
        }
      });
    }
  };
  window.IN_LAUNCHPAD = IN;
})();

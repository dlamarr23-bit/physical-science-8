/* PAGE STYLES ON CLASSWORK (2026-12-22, Donny: "I want themes to carry over as well, except on tests"). The Self-Check Style list, seasons and saved pick
   (styles-shared.js, made from self-check/styles.js) on the student page, with its light and dark button. self-check-test.js calls:
     PAGE_STYLES.use(on)       on = Classwork with the setting on. Off (every Test) takes every style off the page, whatever was picked before
     PAGE_STYLES.pick(box)     puts the Style dropdown and the light / dark button at the end of box (nothing when off)
   Both picks are kept in this browser only, under the same names Self-Check uses, so one pick shows on both. With no light or dark pick the page is light. */
(function () {
  var S = window.PS8_STYLES, html = document.documentElement, on = false, DARK = 'selfcheck-theme';
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-1-6h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM3.5 4.9l1.4-1.4 2.9 2.9-1.4 1.4zm12.7 12.7 1.4-1.4 2.9 2.9-1.4 1.4zM3.5 19.1l2.9-2.9 1.4 1.4-2.9 2.9zM16.2 6.4l2.9-2.9 1.4 1.4-2.9 2.9z"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.7 14.6A9 9 0 0 1 9.4 3.3 9 9 0 1 0 20.7 14.6z"/></svg>';
  function dark(now) {
    html.classList.toggle('night', now);
    if (now) html.setAttribute('data-theme', 'dark'); else html.removeAttribute('data-theme');
    Array.prototype.forEach.call(document.querySelectorAll('.sck-st-dark'), face);
  }
  function face(b) {
    var night = html.classList.contains('night');
    b.innerHTML = night ? SUN : MOON;
    b.title = night ? 'Light page' : 'Dark page';
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(night));
  }
  function savedDark() { try { return localStorage.getItem(DARK) === 'dark'; } catch (e) { return false; } }
  function use(yes) {
    on = !!yes && !!S;
    html.classList.toggle('has-styles', on);
    if (on) { S.apply(S.saved(), false); dark(savedDark()); }
    else { html.removeAttribute('data-style'); dark(false); }
  }
  function pick(box, before) {
    if (!on || !box) return;
    var hold = document.createElement('span'), b = document.createElement('button');
    hold.className = 'sck-st styleslot';
    b.type = 'button'; b.className = 'sck-st-dark';
    face(b);
    b.addEventListener('click', function () {
      var now = !html.classList.contains('night');
      try { localStorage.setItem(DARK, now ? 'dark' : 'light'); } catch (e) { /* only for now, then */ }
      dark(now);
    });
    hold.appendChild(b);
    box.insertBefore(hold, before || null);
    S.start();   // fills every .styleslot on the page
  }
  // a simulation's own light / dark button was pressed (test-side.js): the page follows
  function set(now) { if (!on) return; try { localStorage.setItem(DARK, now ? 'dark' : 'light'); } catch (e) { /* only for now, then */ } dark(now); }
  window.PAGE_STYLES = { use: use, pick: pick, set: set };
}());

/* MADE BY scripts/test-styles.js FROM self-check/styles.js. Don't edit it here: change it there, then npm run build. */
(function () {
/* ============================== PAGE STYLES (@@STYLES-BEGIN) ==============================
   THE SAME BLOCK is in the one-column page (self-check/Index.html) and the two-column page (self-check/custom/reading-activity/Index.html):
   change it only in self-check/styles.js (and its CSS in self-check/styles.css), then run npm run build, which copies it into both pages.
   2026.12.03 (Donny: "keep my formatting as the default but add the dropdown at the top for students to choose their style").
   A Style dropdown in the top bar, next to Help and the light / dark button. Classic (the page as it always was) is the default; the
   student's pick is remembered on this device (localStorage "selfcheck-style", like the light / dark choice) and comes back on every
   Self-Check they open. Every style has a light and a dark look, so the light / dark button keeps working with any of them.
   ONLY THE LOOK CHANGES: html[data-style="<id>"] (no attribute = Classic) switches colors, fonts, borders and shapes in styles.css.
   Grading, the green / yellow / red answer colors, saving, levels and every question type are untouched.
   SPEED: the CSS for all styles is small and always there. A style's fonts load only when a student picks it (one Google Fonts
   stylesheet, display=swap, so the text shows at once in a plain font and switches when the font arrives). Classic loads nothing new.
   HOLIDAY STYLES (2026.12.03b, Donny: "add some for the holiday that are only available for a limited time ... Start day will be the day
   after thanksgiving each year"): an entry with until: "dec" or "feb" shows in the dropdown (under "Holiday (limited time)") only from the
   Friday after Thanksgiving through Dec 31 or the end of February, every year, by the device's date. Out of season a student who picked it
   sees Classic (the saved choice stays, so it comes back next season unless they pick another style).
   REVIEW GAME (2026.12.03c, Donny: "let's do something similar for the review game"): this same block runs on the review game page, with
   the same STYLES and the same saved pick, so a student's style follows them between Self-Checks and review games. The game's look for each
   style is in self-check/gamestyles.css (its page has no Self-Check classes); its dropdowns go in its two .styleslot spots.
   VIDEO CHECK (2026.12.18b, Donny: "add themes to video check"): this same block runs on video-check/Index.html too (same STYLES, same saved
   pick, its dropdown in the .styleslot at the top right), with styles.css for the class names it shares with Self-Check and
   video-check/videostyles.css for its own parts (video frame, choices, timeline, live lesson screen).
   SEASONAL STYLES (2026.12.10): an entry with season: "jan" (New Year), "feb" (Valentine's Day), "mar" (St. Patrick's Day), "spring" (March 18 to May 31) or "oct"
   (Halloween) shows under "Seasonal (limited time)" only in that window (STYLE_SEASONS), every year; out of season it shows Classic like a holiday one.
   ADD A STYLE: one entry in STYLES below (id, name, its Google Fonts families) and one html[data-style="<id>"] section in styles.css
   (its light and dark colors). Then npm run build, the tests (dev/stylestests.js), and a release. */
var STYLE_KEY = "selfcheck-style";
var STYLES = [
  { id: "classic", name: "Classic" },
  { id: "ink", name: "Editorial Ink", fonts: "family=Fraunces:opsz,wght@9..144,600;9..144,700" },
  { id: "magazine", name: "Magazine", fonts: "family=DM+Serif+Display:ital@0;1&family=Libre+Franklin:wght@400;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400" },
  { id: "notebook", name: "Field Notebook", fonts: "family=Kalam:wght@400;700&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "sticker", name: "Bold Sticker", fonts: "family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800" },
  { id: "arcade", name: "Save File", fonts: "family=Press+Start+2P&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "comic", name: "Comic Panel", fonts: "family=Bangers&family=Comic+Neue:ital,wght@0,400;0,700;1,700" },
  { id: "zine", name: "Skate Zine", fonts: "family=Archivo+Black&family=Archivo:ital,wght@0,400;0,600;0,700;1,500" },
  { id: "varsity", name: "Varsity", fonts: "family=Graduate&family=Barlow:ital,wght@0,400;0,500;0,600;0,700;1,500" },
  { id: "trail", name: "Trail Map", fonts: "family=Zilla+Slab:ital,wght@0,600;0,700;1,600&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  // NEW STYLES (2026.12.03d, Donny: "let's add all for now"): open to everyone for now (he is thinking about students earning some later).
  { id: "pixel", name: "Pixel Dungeon", fonts: "family=Press+Start+2P&family=Rubik:ital,wght@0,400;0,500;0,700;0,800;1,500;1,700" },
  { id: "cosmic", name: "Cosmic Mission", fonts: "family=Space+Grotesk:wght@500;700&family=Nunito+Sans:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "music", name: "Music Studio", fonts: "family=Righteous&family=Outfit:wght@400;600;700;800" },
  { id: "ocean", name: "Ocean Explorer", fonts: "family=Fredoka:wght@500;600;700&family=Outfit:wght@400;600;700;800" },
  { id: "manga", name: "Manga Quest", fonts: "family=Bungee&family=Nunito+Sans:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "neon", name: "Neon Arcade", fonts: "family=Orbitron:wght@700;800&family=Nunito+Sans:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "sketch", name: "Ink Sketch", fonts: "family=Bangers&family=Patrick+Hand&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  // TWO MORE (2026.12.03g, from Donny's slide pictures).
  { id: "memphis", name: "90s Memphis", fonts: "family=Rubik+Mono+One&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "popart", name: "Pop Collage", fonts: "family=Anton&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  // FIVE NEW STYLES (2027.01.01, Donny: new colors and fonts, a colored article side).
  { id: "mesa", name: "Mesa Sunset", fonts: "family=Bowlby+One&family=Lexend:wght@400;600;700;800" },
  { id: "citrus", name: "Citrus Splash", fonts: "family=Lilita+One&family=Figtree:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "plum", name: "Plum Punch", fonts: "family=Syne:wght@700;800&family=Manrope:wght@400;600;700;800" },
  { id: "diner", name: "Cherry Diner", fonts: "family=Shrikhand&family=Work+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "greenhouse", name: "Moss and Marigold", fonts: "family=Alfa+Slab+One&family=Karla:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  // HOLIDAY STYLES (2026.12.03b): only in the dropdown from the day after Thanksgiving to the end of December ("dec") or of February ("feb").
  { id: "snow", name: "Snow Day", until: "feb", fonts: "family=Fredoka:wght@500;600;700&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "garland", name: "Candy Cane Garland", until: "dec", fonts: "family=Mountains+of+Christmas:wght@700&family=Bitter:wght@600;700;800&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "lights", name: "Festival of Lights", until: "dec", fonts: "family=Suez+One&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "gingerbread", name: "Gingerbread House", until: "feb", fonts: "family=Sniglet:wght@400;800&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  { id: "sweater", name: "Cozy Sweater", until: "feb", fonts: "family=Bitter:wght@700;800;900&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600" },
  // SEASONAL STYLES (2026.12.10): only in their season (STYLE_SEASONS below): jan = New Year, feb = Valentine's Day, mar = St. Patrick's Day, spring = March 18 to May 31, oct = Halloween.
  { id: "startbright", name: "Start Bright", season: "jan", fonts: "family=Bungee&family=Outfit:wght@400;600;700;800" },
  { id: "afterglow", name: "Afterglow", season: "jan", fonts: "family=Righteous&family=DM+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "midnight", name: "Midnight Spark", season: "jan", fonts: "family=Orbitron:wght@700;800;900&family=Nunito+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "hearts", name: "Pixel Hearts Co-op", season: "feb", fonts: "family=Press+Start+2P&family=Rubik:ital,wght@0,400;0,500;0,700;0,800;1,500;1,700" },
  { id: "mixtape", name: "Friendship Mixtape", season: "feb", fonts: "family=Righteous&family=Outfit:wght@400;600;700;800" },
  { id: "popheart", name: "Pop Heart Studio", season: "feb", fonts: "family=Bungee&family=DM+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "clover", name: "Clover Quest", season: "mar", fonts: "family=Press+Start+2P&family=Rubik:ital,wght@0,400;0,500;0,700;0,800;1,500;1,700" },
  { id: "gold", name: "Green and Gold Game Day", season: "mar", fonts: "family=Barlow+Condensed:ital,wght@0,700;0,800;1,700;1,800&family=Outfit:wght@400;600;700;800" },
  { id: "blossom", name: "Blossom Club", season: "spring", fonts: "family=Mochiy+Pop+One&family=Noto+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "fieldday", name: "Spring Field Day", season: "spring", fonts: "family=Barlow+Condensed:ital,wght@0,700;0,800;1,700;1,800&family=Outfit:wght@400;600;700;800" },
  { id: "butterfly", name: "Butterfly Field Notes", season: "spring", fonts: "family=Space+Grotesk:wght@500;700&family=DM+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" },
  { id: "potion", name: "Potion Lab", season: "oct", fonts: "family=Chakra+Petch:wght@600;700&family=IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,600" },
  { id: "ghost", name: "Haunted Arcade", season: "oct", fonts: "family=Press+Start+2P&family=Rubik:ital,wght@0,400;0,500;0,700;0,800;1,500;1,700" },
  { id: "monster", name: "Monster Comics", season: "oct", fonts: "family=Bungee&family=Nunito+Sans:ital,wght@0,400;0,600;0,700;0,800;1,600" }
];
var STYLE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.4-1.9-.3-.9.3-1.9 1.3-1.9H17a4 4 0 0 0 4-4c0-5.5-4-10.2-9-10.2z"/>' +
  '<circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7.2" r="1.2"/><circle cx="15" cy="7.6" r="1.2"/></svg>';
var STYLE_FONTS_LOADED = {};

/** The style a student picked on this device, or "classic". */
function styleSaved() {
  var s = null;
  try { s = localStorage.getItem(STYLE_KEY); } catch (e) { s = null; }
  return styleInSeason(styleFind(s)) && styleFind(s) ? s : "classic";   // a holiday style after its season shows Classic
}
function styleFind(id) {
  for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i];
  return null;
}
/** Today, on this device (a function so the tests can pick the date). */
function styleToday() { return new Date(); }
/** The Friday after Thanksgiving (the fourth Thursday of November) in a year. */
function styleSeasonStart(year) {
  var d = new Date(year, 10, 1), thu = 1 + ((4 - d.getDay() + 7) % 7) + 21;
  return new Date(year, 10, thu + 1);
}
/** A style with no "until" is always offered. A holiday style is offered from the day after Thanksgiving through Dec 31 ("dec")
    or through the last day of February ("feb"). */
/** SEASONAL STYLES (2026.12.10, Donny: Valentine's Day and St. Patrick's Day "for the whole month", Spring from March 18 to the end of May,
    Halloween all of October; New Year all of January): an entry's season names one window, the same every year, by the device's date (first and last day included). */
var STYLE_SEASONS = { jan: [1, 1, 1, 31], feb: [2, 1, 2, 29], mar: [3, 1, 3, 31], spring: [3, 18, 5, 31], oct: [10, 1, 10, 31] };
function styleInSeason(st, now) {
  if (st && st.season) {
    var w = STYLE_SEASONS[st.season], t = now || styleToday();
    if (!w) return false;
    var md = (t.getMonth() + 1) * 100 + t.getDate();
    return md >= w[0] * 100 + w[1] && md <= w[2] * 100 + w[3];
  }
  if (!st || !st.until) return true;
  now = now || styleToday();
  var m = now.getMonth(), day = new Date(now.getFullYear(), m, now.getDate());
  if (m === 10 || m === 11) return day >= styleSeasonStart(now.getFullYear());
  if (m === 0 || m === 1) return st.until === "feb";
  return false;
}
function styleNow() { return document.documentElement.getAttribute("data-style") || "classic"; }
/** Loads one style's fonts, once (Classic has none: the page's own Poppins). */
function styleLoadFonts(st) {
  if (!st || !st.fonts || STYLE_FONTS_LOADED[st.id]) return;
  STYLE_FONTS_LOADED[st.id] = true;
  var l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?" + st.fonts + "&display=swap";
  l.setAttribute("data-style-fonts", st.id);
  document.head.appendChild(l);
}
/** Shows a style (and remembers it when save is true). An unknown id is Classic. */
function applyStyle(id, save) {
  var st = styleFind(id);
  if (!st || !styleInSeason(st)) st = STYLES[0];
  if (st.id === "classic") document.documentElement.removeAttribute("data-style");
  else { styleLoadFonts(st); document.documentElement.setAttribute("data-style", st.id); }
  if (save) { try { if (st.id === "classic") localStorage.removeItem(STYLE_KEY); else localStorage.setItem(STYLE_KEY, st.id); } catch (e) {} }
  Array.prototype.forEach.call(document.querySelectorAll("select.stylesel"), function (sel) { if (sel.value !== st.id) sel.value = st.id; });
  return st.id;
}
/** Puts a Style dropdown in each spot made for one (an element with class "styleslot": the review game has two, its start screen and its
    top bar), else first in the top bar (the Self-Check pages), and shows the saved style. Runs once, before the page draws; running it
    again (the tests do, to change the date) rebuilds the lists. */
function stylesStart() {
  var slots = Array.prototype.slice.call(document.querySelectorAll(".styleslot"));
  if (!slots.length) { var bar = document.querySelector(".topbar"); if (bar) slots = [bar]; }
  slots.forEach(function (slot, k) {
    var old = slot.querySelector("label.stylepick");
    if (old) old.remove();
    var lab = document.createElement("label");
    lab.className = "stylepick";
    lab.title = "Change how the page looks";
    lab.innerHTML = STYLE_ICON + '<span class="stylelbl">Style</span>';
    var sel = document.createElement("select");
    if (k === 0) sel.id = "styleSel";
    sel.className = "stylesel";
    sel.setAttribute("aria-label", "Page style");
    var holiday = null, seasonal = null;
    STYLES.forEach(function (st) {
      if (!styleInSeason(st)) return;   // a holiday or seasonal style out of season isn't offered
      var o = document.createElement("option");
      o.value = st.id; o.textContent = st.name;
      if (st.until) {
        if (!holiday) { holiday = document.createElement("optgroup"); holiday.label = "Holiday (limited time)"; sel.appendChild(holiday); }
        holiday.appendChild(o);
      } else if (st.season) {
        if (!seasonal) { seasonal = document.createElement("optgroup"); seasonal.label = "Seasonal (limited time)"; sel.appendChild(seasonal); }
        seasonal.appendChild(o);
      } else sel.appendChild(o);
    });
    sel.addEventListener("change", function () { applyStyle(sel.value, true); });
    lab.appendChild(sel);
    slot.insertBefore(lab, slot.firstChild);
  });
  applyStyle(styleSaved(), false);
}

/* ============================== (@@STYLES-END) ============================== */
window.PS8_STYLES = { list: STYLES, start: stylesStart, saved: styleSaved, apply: applyStyle, now: styleNow };
}());

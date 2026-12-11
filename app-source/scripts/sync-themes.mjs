// Copies the Self-Check / review game page styles (Donny's Style dropdown:
// Classic, Editorial Ink, ... Snow Day, Halloween ...) from the class-tools
// repository into Mole Hunt, so the students' Mole Hunt screen offers the very
// same styles (Donny, 2026-12-10: "using the custom themes I already made").
//
//   node app-source/scripts/sync-themes.mjs [path to class-tools]
//
// (default: ../class-tools next to this repository). It reads
//   class-tools/self-check/styles.js       the STYLES list and STYLE_SEASONS
//   class-tools/self-check/gamestyles.css  each style's colors and fonts for a game
// and writes
//   app/assets/molehunt-themes-data.js     the list (with each style's colors)
// Run it again after adding or changing a style in class-tools, then
// node app-source/build.mjs and push.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');
const tools = resolve(process.argv[2] || resolve(repo, '..', 'class-tools'));
const stylesJs = readFileSync(resolve(tools, 'self-check', 'styles.js'), 'utf8');
const gameCss = readFileSync(resolve(tools, 'self-check', 'gamestyles.css'), 'utf8');

// The STYLES array and STYLE_SEASONS, as written in styles.js (plain object
// literals: id, name, fonts, until, season).
const list = stylesJs.match(/var STYLES = (\[[\s\S]*?\n\]);/);
const seasons = stylesJs.match(/var STYLE_SEASONS = (\{[^\n]*\});/);
if (!list || !seasons) throw new Error('Could not find STYLES or STYLE_SEASONS in styles.js');
const STYLES = new Function('return ' + list[1])();
const SEASONS = new Function('return ' + seasons[1])();

// Each style's own colors: the html[data-style="<id>"] { --x:...; } blocks.
const vars = {};
for (const m of gameCss.matchAll(/html\[data-style="([a-z0-9-]+)"\]\s*\{([^}]*)\}/g)) {
  const set = {};
  for (const d of m[2].matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) set[d[1]] = d[2].trim();
  if (Object.keys(set).length) vars[m[1]] = Object.assign(vars[m[1]] || {}, set);
}

// Light or dark surface: picks the matching mole / scientist / highlighter inks.
function lum(hex) {
  const h = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return 1;
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const out = STYLES.map((st) => {
  const v = vars[st.id];
  const x = { id: st.id, name: st.name };
  if (st.fonts) x.fonts = st.fonts;
  if (st.until) x.until = st.until;
  if (st.season) x.season = st.season;
  if (st.id !== 'classic') {
    if (!v) { console.warn('No game colors for ' + st.id + ': left out'); return null; }
    const chip = !v['g-chip'] || v['g-chip'] === 'transparent' ? v.card : v['g-chip'];
    x.tone = lum(v.card) < 0.2 ? 'dark' : 'light';
    x.vars = {
      bg: v['g-bg'] || v.bg2, stage: v.bg2 || v.bg1, onstage: v['g-onstage'] || v.ink,
      ink: v.ink, muted: v.muted, card: v.card, chip, line: v.line, gold: v.gold,
      bw: v['g-bw'] || '2px', r: v['g-r'] || '12px', shadow: v['g-shadow'] || 'none',
      t0: v.t0, t1: v.t1, t2: v.t2, t3: v.t3, tink: v['g-tink'] || '#fff',
      head: v['g-head'] || 'inherit', body: v['g-body'] || 'inherit', q: v['g-q'] || v['g-body'] || 'inherit',
      sec: v['g-sec'] || v.ink, secbg: v['g-secbg'] || chip
    };
    // Answer buttons: the style's tile ink when it reads well on that tile
    // (4.5:1), else white or near-black, whichever reads better.
    ['t0', 't1', 't2', 't3'].forEach((t, i) => {
      const tile = x.vars[t];
      const pick = [x.vars.tink, '#ffffff', '#141414'].filter((c) => /^#[0-9a-f]{6}$/i.test(c) && /^#[0-9a-f]{6}$/i.test(tile || ''));
      if (!pick.length) { x.vars['tk' + i] = x.vars.tink; return; }
      const cr = (c) => { const a = lum(c), b = lum(tile); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
      x.vars['tk' + i] = cr(pick[0]) >= 4.5 ? pick[0] : pick.sort((a, b) => cr(b) - cr(a))[0];
    });
  }
  return x;
}).filter(Boolean);

const file = resolve(repo, 'app', 'assets', 'molehunt-themes-data.js');
writeFileSync(file, `/* Made by app-source/scripts/sync-themes.mjs from class-tools/self-check/styles.js and gamestyles.css
   (${new Date().toISOString().slice(0, 10)}). Do not edit: change the styles in class-tools, then run that script again. */
window.MH_THEMES = {
 seasons: ${JSON.stringify(SEASONS)},
 styles: [
${out.map((x) => '  ' + JSON.stringify(x)).join(',\n')}
 ]
};
`);
console.log('Wrote ' + out.length + ' styles to ' + file);

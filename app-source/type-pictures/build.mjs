// Draws the assignment type pictures and icons (art.mjs) with headless Chrome:
//   node app-source/type-pictures/build.mjs [big] [small] [name ...]
// big: assets/previews/<key>.jpg (1200 x 630) and <key>-square.jpg (900 x 900, no words) for the six new types.
// small: assets/type-icons/<key>.png (96 x 96, see-through outside the drawing) for all 14. Nothing named = everything.
// The wobble, the paper and the grain are SVG filters, so the pictures match the eight from 2026-11-13.
// CHROME=<path> when Chrome is somewhere else. No packages needed.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { BIG, SMALL, C, marks } from './art.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const args = process.argv.slice(2), only = args.filter((a) => a !== 'big' && a !== 'small');
const want = (kind, key) => (!args.some((a) => a === 'big' || a === 'small') || args.includes(kind)) && (!only.length || only.includes(key));

const seedOf = (s) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7);
/** A soft uneven blob around cx, cy (closed curve through eight points). */
function blob(cx, cy, rx, ry, seed) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.25, k = 1 + 0.055 * Math.sin(seed + i * 2.3);
    pts.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]);
  }
  let d = `M${pts[0].map((n) => n.toFixed(1)).join(' ')}`;
  for (let i = 0; i < 8; i++) {
    const [a, b, e, f] = [-1, 0, 1, 2].map((k) => pts[(i + k + 8) % 8]);
    d += ` C${(b[0] + (e[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (e[1] - a[1]) / 6).toFixed(1)} ${(e[0] - (f[0] - b[0]) / 6).toFixed(1)} ${(e[1] - (f[1] - b[1]) / 6).toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${C.blob}"/>`;
}
function bigSvg(key, W, H) {
  const seed = seedOf(key), wide = W > H, k = wide ? 0.86 : 1.02, cx = W / 2, cy = H / 2 + (wide ? 6 : 4);
  const spots = wide ? [[70, 520], [1130, 80], [150, 70], [1110, 545]] : [[48, 846], [846, 60], [60, 60], [850, 838]];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
  <filter id="wob" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="fiber" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves="3" seed="${seed + 3}"/><feColorMatrix type="matrix" values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  1.1 0 0 0 -.42"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed + 5}"/><feColorMatrix type="matrix" values="0 0 0 0 .22  0 0 0 0 .18  0 0 0 0 .14  1.5 0 0 0 -.66"/></filter>
  <filter id="light" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="${seed + 9}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .98  0 0 0 0 .94  1.6 0 0 0 -.74"/></filter></defs>
  <rect width="${W}" height="${H}" fill="${C.cream}"/>
  <g filter="url(#wob)">${blob(cx, cy, wide ? 415 : 432, wide ? 348 : 392, seed)}${marks(BIG[key].marks, spots)}<g transform="translate(${cx} ${cy}) scale(${k})">${BIG[key].draw}</g></g>
  <rect width="${W}" height="${H}" filter="url(#fiber)" opacity=".2"/><rect width="${W}" height="${H}" filter="url(#grain)" opacity=".3"/><rect width="${W}" height="${H}" filter="url(#light)" opacity=".3"/></svg>`;
}
// A thin cream edge all the way around keeps the navy outline readable on a dark page.
function smallSvg(key) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-2 -2 100 100"><defs>
  <filter id="wob" x="-2" y="-2" width="100" height="100" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="${seedOf(key)}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feMorphology in="d" operator="dilate" radius="2.4" result="fat"/><feGaussianBlur in="fat" stdDeviation=".5" result="soft"/><feFlood flood-color="${C.white}"/><feComposite in2="soft" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="d"/></feMerge></filter></defs>
  <g filter="url(#wob)">${SMALL[key]}</g></svg>`;
}

const jobs = [];
for (const key of Object.keys(BIG)) if (want('big', key)) {
  jobs.push({ svg: bigSvg(key, 1200, 630), w: 1200, h: 630, file: `assets/previews/${key}.jpg` });
  jobs.push({ svg: bigSvg(key, 900, 900), w: 900, h: 900, file: `assets/previews/${key}-square.jpg` });
}
for (const key of Object.keys(SMALL)) if (want('small', key)) jobs.push({ svg: smallSvg(key), w: 96, h: 96, clear: true, file: `assets/type-icons/${key}.png` });
if (!jobs.length) { console.log('No picture has that name.'); process.exit(1); }

const dir = mkdtempSync(join(tmpdir(), 'type-pictures-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--hide-scrollbars', '--disable-gpu', '--no-first-run', '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
try {
  let port = '';
  for (let i = 0; i < 100 && !port; i++) { await wait(150); try { port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { /* not up yet */ } }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let n = 0; const open = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (open.has(m.id)) { const [ok, no] = open.get(m.id); open.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } };
  const cdp = (method, params = {}) => new Promise((ok, no) => { open.set(++n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params })); });
  const frame = (await cdp('Page.getFrameTree')).frameTree.frame.id;
  for (const j of jobs) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: j.w, height: j.h, deviceScaleFactor: j.clear ? 4 : 1, mobile: false });
    await cdp('Emulation.setDefaultBackgroundColorOverride', j.clear ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
    await cdp('Page.setDocumentContent', { frameId: frame, html: '<!doctype html><style>body{margin:0}svg{display:block}</style>' + j.svg });
    await cdp('Runtime.evaluate', { expression: 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))', awaitPromise: true });
    let shot = await cdp('Page.captureScreenshot', { format: j.clear ? 'png' : 'jpeg', ...(j.clear ? {} : { quality: 84 }) });
    // an icon is drawn four times as big and made smaller, so its edges are smooth
    if (j.clear) shot = { data: (await cdp('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const i = new Image(); i.src = 'data:image/png;base64,${shot.data}'; await i.decode();
      const v = document.createElement('canvas'); v.width = v.height = 96; const g = v.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 96, 96);
      return v.toDataURL('image/png').split(',')[1]; })()` })).result.value };
    const file = join(ROOT, j.file);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(shot.data, 'base64'));
    console.log(j.file + '  ' + Math.round(shot.data.length * 0.75 / 1024) + ' KB');
  }
  await cdp('Browser.close').catch(() => {});
} catch (e) { console.error(e); failed = true; }
if (failed) chrome.kill();
await Promise.race([new Promise((r) => chrome.on('exit', r)), wait(4000)]);
try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* the temp folder stays */ }
process.exit(failed ? 1 : 0);

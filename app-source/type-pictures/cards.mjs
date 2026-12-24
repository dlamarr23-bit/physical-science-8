// The pictures Google Classroom's link cards show: /assets/previews/<type>-card.jpg, made from <type>-square.jpg.
//
// Classroom's thumbnail of a link is always 105 x 70, shown in a white square, so there is white above and below it whatever the picture
// (checked 2026-12-23 with other sites too). So here the paper around the drawing is white: the bars can't be seen, and the drawing is
// bigger. The paper (and the little marks on it) is found from the edges in; the biggest shape left is the drawing with its blue blob.
//
//   node app-source/type-pictures/cards.mjs          (needs Chrome; CHROME=<path> if it isn't found)
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("../../assets/previews/", import.meta.url));
const TYPES = ["self-check", "reading", "lab", "video-check", "review-game", "escape-room", "practice-set", "sim", "test", "classwork", "live-lesson", "brainpop", "game", "other"];
const exe = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
if (!exe) throw new Error("Chrome wasn't found (set CHROME=<path>).");
// little marks that touch the blob, taken off by hand: the corners of a shape around them in the square picture, along the blob's edge
const MARKS = { "practice-set": [[0, 225], [66, 225], [42, 300], [0, 300]], "escape-room": [[0, 180], [114, 180], [56, 284], [0, 284]] };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9371, profile = mkdtempSync(join(tmpdir(), "cards-"));
const chrome = spawn(exe, ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile, "--no-first-run", "about:blank"], { stdio: "ignore" });

// runs in the page
async function make(src, mark) {
  const img = new Image(); img.src = src; await img.decode();
  const w = img.width, h = img.height, c = new OffscreenCanvas(w, h), g = c.getContext("2d", { willReadFrequently: true });
  g.filter = "blur(2px)"; g.drawImage(img, 0, 0); g.filter = "none";          // the paper's grain evened out, only for finding it
  const d = g.getImageData(0, 0, w, h).data, paper = new Uint8Array(w * h), T = 4;
  const isPaper = (p) => { const r = d[p * 4], b = d[p * 4 + 2]; return r > 205 && r - b > 4; };      // cream: more red than blue; the blob is the other way round
  const q = [];
  const put = (p) => { if (!paper[p] && isPaper(p)) { paper[p] = 1; q.push(p); } };
  for (let x = 0; x < w; x++) for (let y = 0; y < T; y++) { paper[y * w + x] = paper[(h - 1 - y) * w + x] = 1; q.push(y * w + x, (h - 1 - y) * w + x); }
  for (let y = 0; y < h; y++) { put(y * w + T); put(y * w + w - 1 - T); }
  while (q.length) { const p = q.pop(), x = p % w; if (x) put(p - 1); if (x < w - 1) put(p + 1); if (p >= w) put(p - w); if (p < w * (h - 1)) put(p + w); }
  if (mark) { const path = new Path2D(); mark.forEach((p) => path.lineTo(p[0], p[1])); path.closePath(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g.isPointInPath(path, x, y)) paper[y * w + x] = 1; }
  // the biggest shape that isn't paper
  const seen = new Uint8Array(w * h); let best = [];
  for (let s = 0; s < w * h; s++) {
    if (paper[s] || seen[s]) continue;
    const list = [s]; seen[s] = 1;
    for (let i = 0; i < list.length; i++) { const p = list[i], x = p % w; for (const n of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (n >= 0 && n < w * h && !paper[n] && !seen[n]) { seen[n] = 1; list.push(n); } }
    if (list.length > best.length) best = list;
  }
  const mask = new ImageData(w, h); let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (const p of best) { mask.data[p * 4 + 3] = 255; const x = p % w, y = (p / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const m = new OffscreenCanvas(w, h); m.getContext("2d").putImageData(mask, 0, 0);
  const cut = new OffscreenCanvas(w, h), k = cut.getContext("2d");
  k.filter = "blur(1.2px)"; k.drawImage(m, 0, 0); k.filter = "none"; k.globalCompositeOperation = "source-in"; k.drawImage(img, 0, 0);
  const W = 900, H = 600, out = new OffscreenCanvas(W, H), o = out.getContext("2d"), bw = x1 - x0 + 1, bh = y1 - y0 + 1, z = Math.min(W / bw, H / bh);
  o.fillStyle = "#fff"; o.fillRect(0, 0, W, H); o.imageSmoothingQuality = "high";
  o.drawImage(cut, x0, y0, bw, bh, (W - bw * z) / 2, (H - bh * z) / 2, bw * z, bh * z);
  const bytes = new Uint8Array(await (await out.convertToBlob({ type: "image/jpeg", quality: 0.86 })).arrayBuffer());
  let t = ""; for (let i = 0; i < bytes.length; i += 0x8000) t += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { box: [x0, y0, x1, y1], jpg: btoa(t) };
}

try {
  let tab;
  for (let i = 0; i < 100 && !tab; i++) { await wait(100); try { tab = (await (await fetch("http://127.0.0.1:" + PORT + "/json")).json()).find((t) => t.type === "page"); } catch { /* starting */ } }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let n = 0; const waiting = {};
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (waiting[m.id]) waiting[m.id](m); };
  const run = (expression) => new Promise((res, rej) => { const id = ++n; waiting[id] = (m) => (m.result && !m.result.exceptionDetails ? res(m.result.result.value) : rej(new Error(JSON.stringify(m).slice(0, 400)))); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } })); });
  for (const t of TYPES) {
    const r = await run(`(${make})("data:image/jpeg;base64,${readFileSync(join(DIR, t + "-square.jpg")).toString("base64")}", ${JSON.stringify(MARKS[t] || null)})`);
    writeFileSync(join(DIR, t + "-card.jpg"), Buffer.from(r.jpg, "base64"));
    console.log(t, "drawing", r.box.join(" "), Math.round(r.jpg.length * 0.75 / 1024) + " KB");
  }
  ws.close();
} finally {
  chrome.kill(); await wait(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* the temp folder is cleaned later */ }
}

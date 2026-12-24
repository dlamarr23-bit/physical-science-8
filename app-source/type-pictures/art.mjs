// The drawings behind the assignment type pictures (Donny, 2026-12-23: "follow the editorial style of my site and come up with
// different icons for the different assignment types"). build.mjs in this folder turns them into the files the site uses.
// BIG: the six new pictures, drawn around 0,0 (about 780 wide, 640 high). SMALL: the 14 little icons, on a 96 x 96 square.
// The other eight big pictures (sim, lab, reading, practice-set, self-check, review-game, escape-room, video-check) are from 2026-11-13.

export const C = {
  navy: '#2c3b59', slate: '#4e6080', white: '#f3eee4', cream: '#e9e3d6', blob: '#cad6e2', blue: '#a4b9cd', sage: '#9aae93', mustard: '#dcb155',
  terra: '#c66f59', orange: '#d9844a', peach: '#e9ba96', tan: '#d3c9ba', line: '#b1a595', brown: '#9c6a4e', fair: '#f0d3b8',
};
const at = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${v}"`).join('');
/** One shape: its fill and the navy outline. */
const p = (d, fill = 'none', w = 8, stroke = C.navy) =>
  `<path d="${d}"${at({ fill, stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })}/>`;
const c = (x, y, r, fill = 'none', w = 8, stroke = C.navy) => `<circle${at({ cx: x, cy: y, r, fill, stroke, 'stroke-width': w })}/>`;
const box = (x, y, w, h, r, fill = 'none', sw = 8, stroke = C.navy) =>
  `<rect${at({ x, y, width: w, height: h, rx: r, fill, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' })}/>`;
const line = (d, w = 8, color = C.line) => p(d, 'none', w, color);
const turn = (deg, x, y, s) => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`;
const move = (x, y, s, k = 1, deg = 0) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${k})">${s}</g>`;
/** A five-point star around x, y. */
const star = (x, y, r, fill, w = 8, deg = 0) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (deg - 90 + i * 36) * Math.PI / 180, q = i % 2 ? r * 0.46 : r;
    d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
  }
  return p(d + 'Z', fill, w);
};
/** A pencil standing on its point at 0,0, len long. */
const pencil = (len, half, w = 8, body = C.mustard) => {
  const t = half * 2.1, e = len - half * 2.3, f = len - half * 1.3;
  return p(`M0 0 L${-half} ${-t} L${half} ${-t} Z`, C.white, w) +
    p(`M${-half * 0.36} ${-t * 0.36} L0 0 L${half * 0.36} ${-t * 0.36} Z`, C.navy, w * 0.6) +
    box(-half, -e, half * 2, e - t, 2, body, w) + line(`M${half * 0.3} ${-e + w} L${half * 0.3} ${-t - w}`, w * 0.6, C.navy) +
    box(-half, -f, half * 2, f - e, 2, C.tan, w) +
    p(`M${-half} ${-f} L${-half} ${-len + half * 0.5} Q${-half} ${-len} ${-half * 0.4} ${-len} L${half * 0.4} ${-len} Q${half} ${-len} ${half} ${-len + half * 0.5} L${half} ${-f} Z`, C.terra, w);
};
/** A raised hand on a sleeve: the outline goes on first, so the fingers read as one hand. Fingers up, wrist at 0,0. */
const hand = (skin, sleeve, w = 8) => {
  const f = [[-39, -96, -47, -176, 30], [-13, -100, -14, -204, 31], [14, -100, 19, -196, 31], [40, -92, 50, -164, 28], [-42, -48, -88, -98, 31]];
  const palm = 'M-54 -104 Q-58 -40 -34 -16 L-31 30 L33 30 L36 -14 Q58 -44 55 -104 Z';
  const caps = (extra, color) => f.map(([a, b, x, y, t]) => line(`M${a} ${b} L${x} ${y}`, t + extra, color)).join('');
  return caps(w * 2, C.navy) + p(palm, C.navy, w * 2) + caps(0, skin) + p(palm, skin, 0.1, skin) +
    line('M-34 -28 Q2 -34 6 -78', w * 0.6, C.navy) +
    p('M-56 30 Q0 16 58 30 L78 260 L-76 260 Z', sleeve, w) + p('M-62 24 Q0 8 64 24 L66 58 Q0 42 -64 58 Z', C.white, w);
};
const bulb = (w) =>
  p('M-34 60 Q-36 36 -58 14 Q-82 -12 -80 -44 Q-74 -112 0 -116 Q74 -112 80 -44 Q82 -12 58 14 Q36 36 34 60 Z', C.mustard, w) +
  line('M-46 -56 Q-40 -82 -14 -88', w, C.white) + line('M-20 56 L-26 -10 L0 8 L26 -10 L20 56', w * 0.7, C.navy) +
  box(-32, 60, 64, 20, 8, C.tan, w * 0.85) + box(-26, 80, 52, 18, 8, C.tan, w * 0.85) + line('M-9 104 L9 104', w * 1.3, C.navy);

export const BIG = {
  // an answer sheet, filled in and checked, with a pencil
  test: {
    draw: turn(5, 0, 0, box(-262, -276, 420, 556, 14, C.tan)) +
      turn(-4, 0, 0, box(-284, -290, 424, 566, 14, C.white) +
        line('M-240 -236 L-60 -238', 13, C.navy) + line('M-20 -236 L90 -238', 8) + line('M-240 -196 L96 -198', 7) +
        [-124, -28, 68, 164].map((y, r) => c(-226, y, 7, C.navy, 4) + [0, 1, 2, 3].map((k) => {
          const x = -166 + k * 62, on = [1, 3, 0, 2][r] === k;
          return c(x, y, 23, on ? C.navy : C.white, 7);
        }).join('') + line(`M-240 ${y + 48} L96 ${y + 48}`, 4, C.tan)).join('') +
        line('M60 -128 L76 -108 L112 -156', 15, C.orange) + line('M60 -32 L76 -12 L112 -60', 15, C.orange) + line('M60 64 L76 84 L112 36', 15, C.orange)) +
      move(104, 206, pencil(520, 34), 1, 26),
    marks: 'plus,wave,ring,dot',
  },
  // an open notebook with a pencil lying on it
  classwork: {
    draw: p('M-386 -190 L386 -190 Q398 -190 398 -178 L398 232 Q398 244 386 244 L-386 244 Q-398 244 -398 232 L-398 -178 Q-398 -190 -386 -190 Z', C.sage) +
      p('M0 -186 Q-90 -246 -362 -220 L-362 208 Q-90 184 0 226 Z', C.white) + p('M0 -186 Q90 -246 362 -220 L362 208 Q90 184 0 226 Z', C.white) +
      line('M-316 -168 Q-200 -178 -130 -168', 13, C.navy) +
      [-116, -66, -16, 34, 84, 134].map((y, i) => line(`M-316 ${y} Q-160 ${y - 14} ${i % 3 === 2 ? -150 : -56} ${y + (i % 3 === 2 ? -8 : 8)}`, 7)).join('') +
      line('M64 -146 L64 24 L300 20', 7, C.navy) + line('M66 18 Q130 -4 164 -58 T292 -138', 8, C.orange) +
      c(164, -58, 9, C.orange, 5) + c(236, -112, 9, C.orange, 5) + line('M64 78 Q160 64 318 74', 7) + line('M64 126 Q120 116 178 120', 7) +
      line('M0 -186 L0 226', 8, C.navy) + [-130, -60, 10, 80, 150].map((y) => line(`M-26 ${y} Q0 ${y - 26} 26 ${y}`, 9, C.navy)).join('') +
      move(150, 176, pencil(330, 27), 1, 42),
    marks: 'ring,plus,wave,dot',
  },
  // a television with a bright idea on it (an own drawing, not BrainPOP's logo or characters)
  brainpop: {
    draw: line('M-30 -206 L-150 -318 M30 -206 L128 -330', 9, C.navy) + c(-152, -320, 14, C.orange) + c(130, -332, 14, C.orange) +
      p('M-60 -204 Q0 -262 60 -204 Z', C.slate) +
      line('M-200 236 L-236 300 M200 236 L236 300', 15, C.navy) +
      box(-366, -206, 732, 446, 46, C.orange) + line('M-338 -146 L-338 150', 9, C.peach) + box(-306, -160, 474, 354, 40, C.navy) + box(-282, -136, 426, 306, 30, C.blob) +
      move(-69, 20, bulb(8), 1.02) +
      line('M-214 -36 L-184 -28 M-198 -104 L-172 -84 M76 -36 L46 -28 M60 -104 L34 -84 M-206 50 L-180 38 M68 50 L42 38', 9, C.orange) +
      c(264, -100, 40, C.white) + line('M264 -100 L282 -124', 9, C.navy) + c(264, 10, 40, C.white) + line('M264 10 L240 0', 9, C.navy) +
      line('M226 92 L304 92 M226 122 L304 122 M226 152 L304 152', 9, C.navy),
    marks: 'spark,plus,ring,wave',
  },
  // the board at the front with a question on it, and raised hands
  'live-lesson': {
    draw: line('M0 -276 L0 -308', 10, C.navy) + box(-366, -282, 732, 40, 16, C.navy) + box(-336, -244, 672, 416, 6, C.white) + box(-350, 168, 700, 22, 10, C.slate) +
      line('M-276 -186 L74 -190', 14, C.navy) + line('M-276 -144 L-40 -146', 8) +
      p('M-270 40 L-270 -34 L-216 -34 L-216 40 Z', C.sage) + p('M-200 40 L-200 -104 L-146 -104 L-146 40 Z', C.mustard) + p('M-130 40 L-130 -62 L-76 -62 L-76 40 Z', C.terra) +
      line('M-292 42 L-54 42', 8, C.navy) +
      c(206, -112, 86, C.blob) + line('M174 -134 Q178 -166 208 -166 Q240 -164 238 -134 Q236 -112 206 -102 L206 -84', 14, C.navy) + c(206, -56, 5, C.navy, 7) +
      move(-212, 262, hand(C.brown, C.orange), 0.86, -5) + move(24, 206, hand(C.peach, C.sage), 1) + move(246, 256, hand(C.fair, C.terra), 0.86, 6),
    marks: 'ring,wave,plus,dot',
  },
  // a game controller
  game: {
    draw: line('M0 -170 Q-8 -240 46 -252 T120 -318', 10, C.navy) +
      p('M-262 -150 Q-250 -196 -196 -196 L-138 -196 Q-104 -196 -96 -160 Z M262 -150 Q250 -196 196 -196 L138 -196 Q104 -196 96 -160 Z', C.slate) +
      p('M-214 -170 Q-120 -182 0 -164 Q120 -182 214 -170 Q306 -158 340 -46 Q386 104 372 184 Q356 262 288 246 Q240 232 184 144 Q158 104 112 104 L-112 104 Q-158 104 -184 144 Q-240 232 -288 246 Q-356 262 -372 184 Q-386 104 -340 -46 Q-306 -158 -214 -170 Z', C.sage) +
      line('M-222 -138 Q-286 -126 -310 -40', 10, C.white) +
      p('M-232 -112 L-184 -112 L-184 -72 L-144 -72 L-144 -24 L-184 -24 L-184 16 L-232 16 L-232 -24 L-272 -24 L-272 -72 L-232 -72 Z', C.white) + c(-208, -48, 10, C.navy, 4) +
      c(208, -104, 28, C.mustard) + c(208, 12, 28, C.terra) + c(150, -46, 28, C.blob) + c(266, -46, 28, C.orange) +
      box(-52, -98, 104, 60, 14, C.navy) + star(0, -66, 20, C.mustard, 3) + c(-86, 40, 40, C.slate) + c(-86, 40, 20, C.navy, 4) + c(86, 40, 40, C.slate) + c(86, 40, 20, C.navy, 4),
    marks: 'spark,dot,plus,ring',
  },
  // a sheet with a folded corner, a star and a paper clip
  other: {
    draw: turn(7, 0, 0, box(-214, -262, 460, 548, 14, C.blue)) +
      turn(-3, 0, 0, p('M-238 -284 L104 -284 L234 -154 L234 268 Q234 282 220 282 L-224 282 Q-238 282 -238 268 Z', C.white) + p('M104 -284 L104 -168 Q104 -154 118 -154 L234 -154 Z', C.tan) +
        star(0, -8, 148, C.mustard, 9, -4) + line('M-62 -22 L-32 -28 M-12 -92 L-4 -112', 10, C.white) +
        line('M-180 176 L176 172', 9) + line('M-180 224 L60 222', 9) +
        line('M-176 -190 L-176 -300 Q-176 -334 -146 -334 Q-116 -334 -116 -300 L-116 -168 Q-116 -146 -134 -146 Q-152 -146 -152 -168 L-152 -286', 11, C.orange)),
    marks: 'plus,ring,wave,dot',
  },
};

/** Little marks in the corners: spots are [x, y] in the picture. */
export function marks(names, spots) {
  const M = {
    plus: (x, y) => line(`M${x - 15} ${y} L${x + 15} ${y} M${x} ${y - 15} L${x} ${y + 15}`, 6),
    wave: (x, y) => line(`M${x - 26} ${y} Q${x - 13} ${y - 20} ${x} ${y} T${x + 26} ${y}`, 6),
    ring: (x, y) => c(x, y, 14, 'none', 6, C.blue),
    dot: (x, y) => c(x, y, 9, C.orange, 1, C.orange),
    spark: (x, y) => p(`M${x} ${y - 26} Q${x + 5} ${y - 5} ${x + 26} ${y} Q${x + 5} ${y + 5} ${x} ${y + 26} Q${x - 5} ${y + 5} ${x - 26} ${y} Q${x - 5} ${y - 5} ${x} ${y - 26} Z`, C.orange, 5),
  };
  return names.split(',').map((n, i) => (spots[i] ? M[n](spots[i][0], spots[i][1]) : '')).join('');
}

// The little icons: thick outline, one or two fills, on 96 x 96.
const S = 6;
export const SMALL = {
  'self-check': box(8, 11, 80, 34, 8, C.white, S) + p('M16 11 L40 11 L40 45 L16 45 Q8 45 8 37 L8 19 Q8 11 16 11 Z', C.sage, S) + line('M17 28 L23 34 L32 21', 6, C.white) + line('M52 28 L74 28', S) +
    box(8, 51, 80, 34, 8, C.white, S) + p('M16 51 L40 51 L40 85 L16 85 Q8 85 8 77 L8 59 Q8 51 16 51 Z', C.terra, S) + line('M18 62 L30 74 M30 62 L18 74', 6, C.white) + line('M52 68 L74 68', S),
  reading: turn(-5, 48, 48, box(10, 12, 62, 70, 5, C.white, S) + line('M22 27 L60 27', 9, C.navy) + line('M22 42 L36 42 M22 54 L34 54 M22 67 L48 67', S)) +
    line('M72 70 L86 84', 11, C.navy) + line('M75 73 L85 83', 5, C.orange) + c(59, 56, 18, C.blue, S),
  lab: p('M20 12 L44 12 M23 12 L23 70 Q23 84 32 84 Q41 84 41 70 L41 12', C.white, S) + p('M26 42 L38 42 L38 70 Q38 81 32 81 Q26 81 26 70 Z', C.orange, 1, C.orange) + p('M23 12 L23 70 Q23 84 32 84 Q41 84 41 70 L41 12', 'none', S) +
    p('M55 12 L55 70 Q55 84 64 84 Q73 84 73 70 L73 12', C.white, S) + p('M58 28 L70 28 L70 70 Q70 81 64 81 Q58 81 58 70 Z', C.blue, 1, C.blue) + p('M55 12 L55 70 Q55 84 64 84 Q73 84 73 70 L73 12 M52 12 L76 12', 'none', S) +
    box(9, 46, 78, 13, 4, C.slate, S),
  'video-check': box(7, 12, 82, 58, 8, C.blob, S + 2) + c(48, 41, 18, C.orange, 5) + p('M43 33 L56 41 L43 49 Z', C.white, 3, C.white) + p('M38 71 L58 71 L62 86 L34 86 Z', C.tan, S),
  'review-game': line('M28 22 Q10 18 12 34 Q14 48 32 48 M68 22 Q86 18 84 34 Q82 48 64 48', S, C.navy) + p('M25 11 L71 11 Q72 56 48 58 Q24 56 25 11 Z', C.orange, S) + star(48, 32, 13, C.white, 2.5) +
    p('M43 58 L53 58 L53 70 L43 70 Z', C.orange, S) + box(29, 72, 38, 13, 4, C.navy, S),
  'escape-room': line('M27 44 L27 30 Q27 11 48 11 Q69 11 69 30 L69 44', 16, C.navy) + line('M27 44 L27 30 Q27 11 48 11 Q69 11 69 30 L69 44', 5, C.tan) + box(13, 41, 70, 45, 9, C.orange, S) + c(48, 59, 6, C.navy, 3) + line('M48 60 L48 72', 7, C.navy),
  test: turn(-4, 42, 48, box(9, 9, 60, 78, 6, C.white, S) + c(24, 28, 6, C.navy, 3.5) + line('M39 28 L56 28', S) + c(24, 48, 6, C.white, 4.5) + line('M39 48 L52 48', S) + line('M20 66 L27 74 L39 58', 8, C.orange)) + move(54, 84, pencil(66, 9.5, 5), 1, 26),
  classwork: box(6, 20, 84, 66, 7, C.sage, S) + p('M48 24 Q34 10 14 15 L14 74 Q34 69 48 80 Z', C.white, S) + p('M48 24 Q62 10 82 15 L82 74 Q62 69 48 80 Z', C.white, S) + line('M24 32 L37 34 M24 45 L37 47 M24 58 L37 60', 5) + move(57, 66, pencil(58, 8.5, 5), 1, 30),
  brainpop: line('M40 24 L26 9 M56 24 L70 9', S, C.navy) + line('M26 84 L22 90 M70 84 L74 90', 7, C.navy) + box(7, 23, 82, 61, 11, C.orange, S) + box(18, 33, 60, 41, 8, C.blob, 5) +
    p('M42 63 Q42 59 38 55 Q33 50 34 44 Q37 34 48 34 Q59 34 62 44 Q63 50 58 55 Q54 59 54 63 Z', C.mustard, 4.5) + line('M43 69 L53 69', 5, C.navy),
  'live-lesson': box(8, 14, 80, 54, 4, C.white, S) + line('M9 13 L87 13', 10, C.navy) + line('M20 30 L34 30 M20 42 L30 42 M66 30 L77 30 M69 42 L77 42', 5) + move(48, 68, hand(C.orange, C.sage, 13), 0.24),
  'practice-set': c(44, 52, 36, C.white, S) + c(44, 52, 23, C.blue, 5) + c(44, 52, 10, C.orange, 5) + line('M44 52 L78 18', 6, C.navy) + p('M72 24 L74 10 L84 5 L83 14 L92 14 L86 23 Z', C.peach, 4.5),
  sim: box(14, 13, 68, 50, 6, C.white, S + 2) + p('M24 27 L24 54 L64 54 Z', C.blue, 5) + turn(34, 44, 33, box(38, 26, 15, 10, 2, C.orange, 4)) + p('M4 67 L92 67 L88 82 Q87 84 84 84 L12 84 Q9 84 8 82 Z', C.tan, S),
  game: line('M48 28 Q46 14 60 11', 5, C.navy) + p('M26 28 Q48 24 70 28 Q82 30 87 50 Q93 76 84 81 Q74 85 65 69 Q63 65 57 65 L39 65 Q33 65 31 69 Q22 85 12 81 Q3 76 9 50 Q14 30 26 28 Z', C.sage, S) +
    line('M28 38 L28 54 M20 46 L36 46', 7, C.white) + c(70, 39, 5.5, C.mustard, 2) + c(62, 51, 5.5, C.terra, 2),
  other: turn(-3, 48, 48, p('M17 8 L58 8 L80 30 L80 82 Q80 88 74 88 L22 88 Q16 88 16 82 L16 14 Q16 8 22 8 Z', C.white, S) + p('M58 8 L58 30 L80 30 Z', C.tan, S) + star(47, 55, 25, C.mustard, 5)),
};

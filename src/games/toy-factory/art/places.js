// Six places for the six nights (DESIGN.md 6.4): every opening is its own room, not the same wall with other windows.
//   1 the bench shop at dusk, 2 the stone cellar of the windmill, 3 the loft under the roof, 4 the sorting hall with its belt,
//   5 the open tower in a gale, 6 the shelf room on Midwinter Eve.
import { PAL as C } from './palette.js';
import { rng, vgrad, rrect, lacquer, REDL, beads, glow, lantern, woodGrain, grain, gearShape, miniHorse, rosette, leaf, cScroll, TAU } from './paint.js';

const ink = C.ink;

/** The openings of a place, in the logical picture; null leaves the theme's own windows. */
export function placeWindows(n, lw, lh, wallBottom) {
  if (n !== 5) return null;
  return [{ kind: 'rect', x: lw * 0.09, y: 92, w: lw * 0.82, h: wallBottom - 92 - 34, open: true }];
}

function stoneWall(g, lw, wb) {
  const r = rng(11); const bh = 46, bw = 104;
  for (let y = 0, row = 0; y < wb + bh; y += bh, row += 1) {
    for (let x = row % 2 ? -bw / 2 : 0; x < lw; x += bw) {
      const j = r();
      g.fillStyle = vgrad(g, y, y + bh, [[0, `hsl(222 ${20 + j * 10}% ${22 + j * 8}%)`], [1, `hsl(226 26% ${11 + j * 5}%)`]]); g.fillRect(x, y, bw, bh);
      g.strokeStyle = '#080c18'; g.lineWidth = 3.4; g.strokeRect(x, y, bw, bh);
      g.fillStyle = 'rgba(190,215,255,.07)'; g.fillRect(x + 4, y + 4, bw - 8, 3);
      if (j > 0.7) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + bw * 0.3, y + 8); g.lineTo(x + bw * 0.45, y + bh - 10); g.stroke(); }
    }
  }
  // a timber beam across the vault with iron straps
  g.fillStyle = vgrad(g, 0, 56, [[0, '#4a3322'], [1, '#2a1c12']]); g.fillRect(0, 10, lw, 46); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(0, 10, lw, 46);
  woodGrain(g, 0, 10, lw, 46, 4, 'rgba(255,255,255,.07)');
  g.fillStyle = '#1b1b24'; for (let x = 90; x < lw; x += 230) { g.fillRect(x, 6, 16, 54); g.strokeRect(x, 6, 16, 54); g.fillStyle = C.goldLo; g.beginPath(); g.arc(x + 8, 20, 2.4, 0, TAU); g.arc(x + 8, 46, 2.4, 0, TAU); g.fill(); g.fillStyle = '#1b1b24'; }
  g.fillStyle = vgrad(g, 56, wb, [[0, 'rgba(4,6,14,.5)'], [0.3, 'rgba(4,6,14,0)'], [1, 'rgba(4,6,14,.35)']]); g.fillRect(0, 56, lw, wb - 56);
}

function loftWall(g, lw, wb) {
  g.fillStyle = vgrad(g, 0, wb, [[0, '#2b1d15'], [1, '#3a281c']]); g.fillRect(0, 0, lw, wb);
  for (let x = 0; x < lw; x += 58) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, wb); g.stroke(); g.fillStyle = 'rgba(255,214,150,.05)'; g.fillRect(x + 6, 0, 5, wb); }
  woodGrain(g, 0, 0, lw, wb, 21, 'rgba(255,224,170,.06)');
  const ridge = wb * 0.46, mid = lw / 2;
  // the sloping ceiling: dark planks running up the slope
  g.fillStyle = vgrad(g, 0, ridge, [[0, '#120c09'], [1, '#22160f']]);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(lw, 0); g.lineTo(lw, ridge); g.lineTo(mid, 0); g.lineTo(0, ridge); g.closePath();
  g.fillStyle = vgrad(g, 0, ridge, [[0, '#0f0a08'], [1, '#26180f']]); g.beginPath(); g.moveTo(0, 0); g.lineTo(mid, 0); g.lineTo(0, ridge); g.closePath(); g.fill(); g.beginPath(); g.moveTo(lw, 0); g.lineTo(mid, 0); g.lineTo(lw, ridge); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,214,150,.07)'; g.lineWidth = 2; for (let k = 1; k < 7; k += 1) { const t = k / 7; g.beginPath(); g.moveTo(0, ridge * t); g.lineTo(mid * (1 - t), 0); g.moveTo(lw, ridge * t); g.lineTo(lw - mid * (1 - t), 0); g.stroke(); }
  // rafters, collar beam and king post
  const beam = (x0, y0, x1, y1, w) => { g.lineCap = 'butt'; g.strokeStyle = ink; g.lineWidth = w + 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#5b3b27'; g.lineWidth = w; g.stroke(); g.strokeStyle = 'rgba(255,220,170,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0 - w * 0.3); g.lineTo(x1, y1 - w * 0.3); g.stroke(); };
  beam(0, ridge, mid, 0, 30); beam(lw, ridge, mid, 0, 30);
  const cy = wb * 0.3, cx0 = lw * 0.174, cx1 = lw * 0.826;
  beam(cx0, cy, cx1, cy, 24); beam(mid, 0, mid, cy, 22);
  beam(mid - 150, cy, mid, cy - 80, 14); beam(mid + 150, cy, mid, cy - 80, 14);
  g.fillStyle = '#1b1b24'; for (const x of [cx0 + 12, cx1 - 12, mid]) { g.beginPath(); g.arc(x, cy, 5, 0, TAU); g.fill(); g.strokeStyle = C.goldLo; g.lineWidth = 2; g.stroke(); }
}

function hallColumns(g, lw, wb) {
  for (const x of [lw * 0.5]) {
    g.save();
    g.fillStyle = vgrad(g, 0, wb, [[0, C.redHi], [0.5, C.red], [1, C.redLo]]); rrect(g, x - 26, 0, 52, wb, 4); g.fill(); g.strokeStyle = ink; g.lineWidth = 3.4; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - 17, 0, 6, wb);
    g.strokeStyle = C.goldLo; g.lineWidth = 2; for (let y = 24; y < wb - 20; y += 36) { g.beginPath(); g.moveTo(x - 26, y); g.lineTo(x + 26, y); g.stroke(); }
    lacquer(g, x - 40, 0, 80, 22, 4, [C.goldHi, C.gold, C.goldLo], { line: 2.6, sheen: 0.3 }); lacquer(g, x - 38, wb - 26, 76, 26, 4, [C.goldHi, C.gold, C.goldLo], { line: 2.6, sheen: 0.3 });
    rosette(g, x, wb * 0.5, 17, C.cream, C.sky, C.gold);
    g.restore();
  }
}

/** Paint the wall of place n (the part of the picture that has holes cut into it). */
export function placeWall(g, n, lw, wb) {
  if (n === 2) stoneWall(g, lw, wb);
  else if (n === 3) loftWall(g, lw, wb);
  else return false;
  return true;
}
export function placeColumns(g, n, lw, wb) { if (n === 4) hallColumns(g, lw, wb); }

// ------------------------------------------------------------------------------------------------ floors and what stands on them
const planks = (g, lw, y0, lh, base, seed) => {
  g.fillStyle = vgrad(g, y0, lh, [[0, base[0]], [0.12, base[1]], [1, base[2]]]); g.fillRect(0, y0, lw, lh - y0);
  const r = rng(seed); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2;
  for (let y = y0 + 34, k = 1; y < lh; y += 20 + k * 9, k += 1) { g.beginPath(); g.moveTo(0, y); g.lineTo(lw, y); g.stroke(); for (let x = r() * 160; x < lw; x += 150 + r() * 120) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 20 + k * 9); g.stroke(); } }
  woodGrain(g, 0, y0, lw, lh - y0, seed + 2, 'rgba(255,255,255,.05)');
};
const crate = (g, x, y, w, h, col = '#5b3b27') => { g.fillStyle = vgrad(g, y, y + h, [[0, col], [1, '#2c1b10']]); g.fillRect(x, y, w, h); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; for (let k = 1; k < 4; k += 1) { g.beginPath(); g.moveTo(x, y + (h * k) / 4); g.lineTo(x + w, y + (h * k) / 4); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 3, y + 3, w - 6, 4); g.strokeStyle = C.goldLo; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + w - 4, y + h - 4); g.stroke(); };
const barrel = (g, x, y, w, h) => { g.fillStyle = vgrad(g, y, y + h, [[0, '#6b4a30'], [1, '#2c1b10']]); g.beginPath(); g.moveTo(x + w * 0.1, y); g.quadraticCurveTo(x - w * 0.08, y + h / 2, x + w * 0.1, y + h); g.lineTo(x + w * 0.9, y + h); g.quadraticCurveTo(x + w * 1.08, y + h / 2, x + w * 0.9, y); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#1b1b24'; g.lineWidth = 6; for (const t of [0.18, 0.8]) { g.beginPath(); g.moveTo(x + w * 0.02, y + h * t); g.lineTo(x + w * 0.98, y + h * t); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + w * 0.2, y + 4, 6, h - 8); };

function rug(g, cx, cy, rx, ry) {
  g.save(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, cy + 6, rx, ry, 0, 0, TAU); g.fill();
  g.fillStyle = vgrad(g, cy - ry, cy + ry, [[0, C.redHi], [1, C.redLo]]); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = 3.4; g.stroke();
  g.strokeStyle = C.goldHi; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx * 0.88, ry * 0.8, 0, 0, TAU); g.stroke();
  g.setLineDash([2, 12]); g.lineCap = 'round'; g.strokeStyle = C.cream; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, rx * 0.76, ry * 0.64, 0, 0, TAU); g.stroke(); g.setLineDash([]);
  for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU; rosette(g, cx + Math.cos(a) * rx * 0.58, cy + Math.sin(a) * ry * 0.5, 9, C.cream, C.sky, C.gold); }
  g.restore();
}

/** The floor of place n, from the wall's foot to the bottom, and what stands on it. */
export function placeFloor(g, n, lw, lh, wb) {
  const r = rng(n * 5 + 3);
  if (n === 2) { // flagstones
    g.fillStyle = vgrad(g, wb, lh, [[0, '#1d2234'], [1, '#0b0e18']]); g.fillRect(0, wb, lw, lh - wb);
    g.strokeStyle = '#06080f'; g.lineWidth = 3;
    for (let y = wb + 30, k = 0; y < lh + 60; y += 30 + k * 10, k += 1) { g.beginPath(); g.moveTo(0, y); g.lineTo(lw, y); g.stroke(); for (let x = (k % 2) * 90 + r() * 30; x < lw; x += 150 + k * 18) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 30 + k * 10); g.stroke(); } }
    g.fillStyle = 'rgba(190,215,255,.05)'; g.fillRect(0, wb, lw, 10);
    g.fillStyle = vgrad(g, wb - 14, wb + 12, [[0, '#3a4262'], [1, '#1d2234']]); g.fillRect(0, wb - 14, lw, 24); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(-4, wb - 14, lw + 8, 24);
    barrel(g, lw * 0.02, wb + 44, 96, 128); barrel(g, lw * 0.02 + 88, wb + 70, 84, 112); crate(g, lw * 0.9, wb + 30, 88, 84); crate(g, lw * 0.9 + 22, wb - 30, 66, 64, '#6a4630');
    // sacks of flour
    g.fillStyle = vgrad(g, wb, lh, [[0, '#d8c9aa'], [1, '#8a7a5a']]); for (const [x, y] of [[lw * 0.8, wb + 90], [lw * 0.8 + 56, wb + 104]]) { g.beginPath(); g.ellipse(x, y, 40, 30, 0, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(x - 10, y - 26); g.lineTo(x + 10, y - 26); g.stroke(); }
    return;
  }
  if (n === 5) { // the deck of the tower, snow on it, the rail
    planks(g, lw, wb, lh, ['#2a2232', '#1b1520', '#0a070c'], 77);
    g.fillStyle = vgrad(g, wb - 4, wb + 40, [[0, '#EAF1F8'], [1, 'rgba(220,232,242,.0)']]); g.fillRect(0, wb - 4, lw, 40);
    lacquer(g, -6, wb - 12, lw + 12, 16, 3, REDL, { line: 2.5, sheen: 0.4 });
    for (let x = 30; x < lw; x += 120) { g.fillStyle = vgrad(g, wb - 70, wb, [[0, '#5b3b27'], [1, '#2c1b10']]); g.fillRect(x, wb - 72, 16, 66); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x, wb - 72, 16, 66); }
    g.fillStyle = '#EAF1F8'; for (const [x, y, w] of [[lw * 0.05, lh * 0.9, 280], [lw * 0.83, lh * 0.88, 240]]) { g.beginPath(); g.ellipse(x + w / 2, y, w / 2, 40, 0, Math.PI, 0); g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); }
    // wind: long slanting streaks of snow
    g.strokeStyle = 'rgba(234,241,248,.5)'; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = 0; i < 46; i += 1) { const x = r() * lw, y = r() * lh * 0.9, l = 50 + r() * 90; g.globalAlpha = 0.2 + r() * 0.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l, y + l * 0.2); g.stroke(); } g.globalAlpha = 1;
    return;
  }
  // wood floors for the shop, the loft, the hall and the eve
  const base = n === 3 ? ['#2f2016', '#241810', '#0d0906'] : ['#26191F', '#1B1217', '#0A070C'];
  planks(g, lw, wb, lh, base, 31 + n);
  g.fillStyle = ink; g.fillRect(0, wb - 3, lw, 6);
  lacquer(g, -6, wb - 10, lw + 12, 16, 3, REDL, { line: 2.5, sheen: 0.4 }); beads(g, 8, wb - 2, lw - 8, wb - 2, 2.6, 5, C.goldHi);
  if (n === 1) { // the long bench, with brushes, a mallet and bare toys waiting for paint
    const x0 = lw * 0.62, w = lw * 0.36, ty = wb + 38;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x0 + 10, ty + 46, w, 14);
    for (const x of [x0 + 10, x0 + w - 28]) { g.fillStyle = vgrad(g, ty, lh, [[0, C.red], [1, C.redLo]]); g.fillRect(x, ty + 14, 18, lh - ty - 30); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x, ty + 14, 18, lh - ty - 30); }
    lacquer(g, x0, ty, w, 26, 6, REDL, { line: 2.8, sheen: 0.4 }); beads(g, x0 + 14, ty + 13, x0 + w - 14, ty + 13, 2.4, 4, C.goldHi);
    miniHorse(g, x0 + 60, ty - 4, 1.1, '#E2C28F'); miniHorse(g, x0 + 130, ty - 4, 1.1, '#E2C28F');
    g.fillStyle = vgrad(g, ty - 40, ty, [[0, C.sky], [1, C.skyLo]]); rrect(g, x0 + w - 110, ty - 38, 34, 38, 6); g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); for (let i = 0; i < 3; i += 1) { g.save(); g.translate(x0 + w - 94 + i * 8, ty - 38); g.rotate(-0.2 + i * 0.25); g.fillStyle = '#8a6a3a'; g.fillRect(-2, -34, 4, 36); g.fillStyle = [C.redHi, C.cream, C.gold][i]; g.fillRect(-4, -46, 8, 14); g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeRect(-4, -46, 8, 14); g.restore(); }
    crate(g, lw * 0.03, wb + 62, 86, 78); 
  }
  if (n === 3) { crate(g, lw * 0.04, wb + 52, 96, 86); crate(g, lw * 0.04 + 10, wb + 8, 76, 52, '#6a4630'); crate(g, lw * 0.86, wb + 40, 110, 96); g.fillStyle = vgrad(g, wb, lh, [[0, '#e8cf8c'], [1, '#b8944a']]); for (let i = 0; i < 24; i += 1) { g.beginPath(); g.ellipse(lw * 0.86 + 8 + r() * 94, wb + 38 + r() * 10, 12, 4, r() * 2, 0, TAU); g.fill(); } miniHorse(g, lw * 0.86 + 40, wb + 54, 1, C.redHi); miniHorse(g, lw * 0.86 + 80, wb + 54, 1, C.sky); }
  if (n === 4) { // the sorting belt along the floor
    const by = wb + 78;
    g.fillStyle = vgrad(g, by, by + 44, [[0, '#2c2230'], [1, '#100b12']]); g.fillRect(0, by, lw, 44); g.strokeStyle = ink; g.lineWidth = 3.4; g.strokeRect(-4, by, lw + 8, 44);
    g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2; for (let x = 8; x < lw; x += 26) { g.beginPath(); g.moveTo(x, by + 4); g.lineTo(x - 7, by + 40); g.stroke(); }
    lacquer(g, -6, by + 40, lw + 12, 12, 3, REDL, { line: 2.4, sheen: 0.3 });
    const cols = [C.redHi, C.sky, '#E2C28F', '#5A4A66', C.skyLo]; for (let i = 0; i < 9; i += 1) miniHorse(g, lw * (0.06 + i * 0.115), by + 12, 1.1, cols[i % cols.length]);
  }
  if (n === 6) { // a red rug under the figures and a stool with returned toys
    rug(g, lw * 0.5, wb + (lh - wb) * 0.46, lw * 0.3, (lh - wb) * 0.3);
    crate(g, lw * 0.05, wb + 56, 84, 72); miniHorse(g, lw * 0.05 + 22, wb + 54, 0.9, '#8aa0b8'); miniHorse(g, lw * 0.05 + 60, wb + 54, 0.8, '#B58B7A');
    g.strokeStyle = '#d8c9aa'; g.lineWidth = 4; g.beginPath(); g.moveTo(lw * 0.05 + 52, wb + 28); g.lineTo(lw * 0.05 + 60, wb + 52); g.stroke(); // a bandage ribbon
  }
}

/** Extra things on the wall of the sixth night: a shelf of returned toys, mended and not yet mended. */
export function eveShelves(g, lw, wb) {
  const x0 = lw * 0.04, sw = Math.min(330, lw * 0.34), y = wb * 0.62;
  lacquer(g, x0, y, sw, 14, 4, REDL, { line: 2.4 }); g.fillStyle = ink; g.fillRect(x0 + 18, y + 14, 8, 22); g.fillRect(x0 + sw - 26, y + 14, 8, 22);
  const cols = ['#8aa0b8', C.redHi, '#B58B7A', C.sky, '#E2C28F'];
  for (let i = 0; i < 4; i += 1) miniHorse(g, x0 + 44 + i * ((sw - 80) / 3), y - 2, 0.82, cols[i]);
  // a lit candle between them
  glow(g, x0 + sw / 2, y - 40, 36, '246,215,122', 0.5);
}
export { glow, lantern, grain, gearShape, leaf, cScroll };

// ------------------------------------------------------------------------------------------------ the painted panels
/** What each wainscot panel carries: rosemaling in brush strokes, a painted horse, a nesting doll. One mix per night. */
const MOTIFS = { 1: ['tulip', 'horse', 'rose', 'doll', 'tulip'], 2: ['rose', 'doll', 'tulip', 'horse'], 3: ['horse', 'tulip', 'doll', 'rose'], 4: ['rose', 'horse', 'tulip', 'doll'], 5: ['doll', 'rose', 'horse', 'tulip'], 6: ['doll', 'horse', 'rose', 'tulip', 'doll'] };
const INKED = (g, w = 2.4) => { g.strokeStyle = ink; g.lineWidth = w; g.lineJoin = 'round'; };
function ring(g, cx, cy, rx, ry) {
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.strokeStyle = C.goldLo; g.lineWidth = 3; g.stroke();
  g.setLineDash([1, 9]); g.lineCap = 'round'; g.strokeStyle = C.cream; g.lineWidth = 3.2; g.beginPath(); g.ellipse(cx, cy, rx - 7, ry - 7, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
}
export function panelMotif(g, night, i, cx, cy, k) {
  const list = MOTIFS[night] || MOTIFS[1]; const kind = list[(i + night) % list.length]; const flip = i % 2 ? -1 : 1;
  g.save(); g.globalAlpha = 0.9;
  if (kind === 'rose') {
    cScroll(g, cx - 34 * k * flip, cy + 4 * k, 17 * k, flip > 0 ? 160 : 20, 8 * k, C.sky, ink); cScroll(g, cx + 30 * k * flip, cy + 12 * k, 12 * k, flip > 0 ? 20 : 160, 6 * k, C.cream, ink);
    leaf(g, cx - 18 * k, cy + 26 * k, 30 * k, Math.PI * 0.85, C.skyLo); leaf(g, cx + 20 * k, cy + 24 * k, 24 * k, Math.PI * 0.12, C.skyLo);
    rosette(g, cx, cy - 2 * k, 27 * k, i % 2 ? C.cream : C.redHi, i % 2 ? C.sky : C.cream, C.gold);
  } else if (kind === 'tulip') {
    leaf(g, cx - 4 * k, cy + 38 * k, 46 * k, Math.PI * 0.62 * flip + (flip < 0 ? Math.PI * 0.76 : 0), C.skyLo); leaf(g, cx + 4 * k, cy + 38 * k, 40 * k, Math.PI * 0.38 * flip + (flip < 0 ? Math.PI * 1.24 : 0), C.sky);
    INKED(g, 7 * k); g.beginPath(); g.moveTo(cx, cy + 44 * k); g.quadraticCurveTo(cx + 6 * k * flip, cy + 20 * k, cx, cy + 4 * k); g.stroke(); g.strokeStyle = C.skyLo; g.lineWidth = 3.4 * k; g.stroke();
    const petal = (x, y, rx, ry, rot, col) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = col; g.fill(); INKED(g, 2.4); g.stroke(); };
    petal(cx - 15 * k, cy - 8 * k, 10 * k, 22 * k, -0.5, C.cream); petal(cx + 15 * k, cy - 8 * k, 10 * k, 22 * k, 0.5, C.sky); petal(cx, cy - 14 * k, 12 * k, 25 * k, 0, C.redHi);
    g.fillStyle = C.goldHi; for (const [dx, dy] of [[0, -22], [-3, -12], [3, -12], [0, -3]]) { g.beginPath(); g.arc(cx + dx * k, cy + dy * k, 2.4 * k, 0, TAU); g.fill(); }
    cScroll(g, cx - 34 * k, cy + 22 * k, 10 * k, 170, 6 * k, C.cream, ink); cScroll(g, cx + 34 * k, cy + 22 * k, 10 * k, 10, 6 * k, C.cream, ink);
  } else if (kind === 'horse') {
    ring(g, cx, cy, 50 * k, 58 * k);
    g.save(); g.translate(cx, 0); g.scale(flip, 1); miniHorse(g, 0, cy + 22 * k, 1.75 * k, night % 2 ? C.redHi : C.sky); g.restore();
    rosette(g, cx - 34 * k, cy - 44 * k, 10 * k, C.cream, C.sky, C.gold); rosette(g, cx + 34 * k, cy - 44 * k, 10 * k, C.cream, C.sky, C.gold);
  } else {
    ring(g, cx, cy, 44 * k, 60 * k);
    const body = g.createLinearGradient(0, cy - 20 * k, 0, cy + 50 * k); body.addColorStop(0, C.redHi); body.addColorStop(1, C.red);
    g.beginPath(); g.ellipse(cx, cy + 16 * k, 28 * k, 38 * k, 0, 0, TAU); g.fillStyle = body; g.fill(); INKED(g, 2.6); g.stroke();
    g.beginPath(); g.ellipse(cx, cy + 24 * k, 19 * k, 24 * k, 0, 0, TAU); g.fillStyle = C.cream; g.fill(); INKED(g, 2); g.stroke();
    rosette(g, cx, cy + 26 * k, 14 * k, C.redHi, C.cream, C.gold);
    g.beginPath(); g.arc(cx, cy - 22 * k, 18 * k, 0, TAU); g.fillStyle = C.skin; g.fill(); INKED(g, 2.6); g.stroke();
    g.beginPath(); g.arc(cx, cy - 25 * k, 19 * k, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(cx + 19 * k, cy - 18 * k); g.quadraticCurveTo(cx, cy - 12 * k, cx - 19 * k, cy - 18 * k); g.closePath(); g.fillStyle = C.sky; g.fill(); INKED(g, 2.4); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(cx - 6 * k, cy - 18 * k, 1.9 * k, 0, TAU); g.arc(cx + 6 * k, cy - 18 * k, 1.9 * k, 0, TAU); g.fill();
    g.fillStyle = 'rgba(194,58,52,.6)'; g.beginPath(); g.arc(cx - 11 * k, cy - 13 * k, 3 * k, 0, TAU); g.arc(cx + 11 * k, cy - 13 * k, 3 * k, 0, TAU); g.fill();
  }
  g.restore();
}

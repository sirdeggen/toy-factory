// Interior pictures: the workshop in six moods (DESIGN.md 6.4). Each painter draws in two layers so that live aurora and
// snow can sit between them: 'back' is what is seen through the windows, 'fore' is the wall with the windows cut out.
import { PAL as C } from './palette.js';
import { placeWindows, placeWall, placeColumns, placeFloor, eveShelves } from './places.js';
import { rng, vgrad, rrect, archPath, lacquer, beads, panel, glow, hangingLamp, lantern, sky, moon, pines, snowGround, grain, woodGrain, rosemalingBand, rosette, leaf, cScroll, aurora, gearShape, miniHorse, TAU } from './paint.js';

export const THEMES = {
  1: { name: 'bench', sky: 'snow', lamp: 0.16, windows: 'transom3', warm: 1, stars: 90, moon: false },
  2: { name: 'cellar', sky: 'moon', lamp: 0.5, windows: 'skylight', warm: 0.7, stars: 200, moon: true },
  3: { name: 'loft', sky: 'snow', lamp: 0.5, windows: 'round', warm: 0.9, stars: 60, moon: false },
  4: { name: 'hall', sky: 'aurora', lamp: 0.5, windows: 'tall2', warm: 1, stars: 160, moon: false },
  5: { name: 'tower', sky: 'dawn', lamp: 0.85, windows: 'high', warm: 0.5, stars: 20, moon: false },
  6: { name: 'eve', sky: 'aurora', lamp: 0.5, windows: 'transom3', warm: 1.25, stars: 170, moon: false },
};

/** The windows of a theme as logical rectangles { kind, x, y, w, h } in an lw x lh picture. */
export function windowsOf(th, lw, lh) {
  const top = Math.min(lh * 0.1, 96);
  switch (th.windows) {
    case 'transom3': { const w = (lw - 120) / 3 - 24; return [0, 1, 2].map((i) => ({ kind: 'arch', x: 60 + i * (w + 36), y: top, w, h: Math.min(150, lh * 0.34) })); }
    case 'skylight': return [{ kind: 'round', x: lw * 0.58, y: top + 6, w: Math.min(lw * 0.34, 250), h: Math.min(lw * 0.34, 250) }, { kind: 'arch', x: 60, y: top + 20, w: 130, h: 150 }];
    case 'round': return [{ kind: 'round', x: lw * 0.06, y: top + 10, w: 170, h: 170 }, { kind: 'arch', x: lw * 0.7, y: top + 20, w: 150, h: 140 }];
    case 'tall2': return [0, 1].map((i) => ({ kind: 'arch', x: 70 + i * (lw - 140 - lw * 0.28) , y: top, w: lw * 0.28, h: Math.min(180, lh * 0.4) }));
    case 'high': return [{ kind: 'arch', x: lw * 0.55, y: top - 4, w: lw * 0.36, h: Math.min(170, lh * 0.38) }];
    default: return [];
  }
}
const holePath = (g, wd) => (wd.kind === 'round' ? (g.beginPath(), g.arc(wd.x + wd.w / 2, wd.y + wd.h / 2, wd.w / 2, 0, TAU)) : wd.kind === 'rect' ? rrect(g, wd.x, wd.y, wd.w, wd.h, 22) : archPath(g, wd.x, wd.y, wd.w, wd.h));

function skyThrough(g, th, wd, lw, lh) {
  const r = rng(wd.x | 0 || 3);
  g.save(); holePath(g, wd); g.clip();
  const dawn = th.sky === 'dawn';
  sky(g, wd.x, wd.y, wd.w, wd.h + 40, dawn ? { top: '#2A4F86', mid: '#6FA0C8', low: '#E9B889', stars: 8, seed: 5 } : { stars: th.stars, seed: wd.x | 0 });
  if (th.moon && wd.kind === 'round') moon(g, wd.x + wd.w * 0.62, wd.y + wd.h * 0.38, wd.w * 0.18);
  // far pines and snow
  const base = wd.y + wd.h - 8;
  pines(g, wd.x, wd.x + wd.w, base, wd.h * 0.2, wd.h * 0.42, dawn ? '#3C6E9A' : C.nightHi, dawn ? '#6FA0C8' : '#2A4F86', 20, 14, (wd.x | 0) + 3);
  pines(g, wd.x - 10, wd.x + wd.w + 10, base + 14, wd.h * 0.18, wd.h * 0.34, C.pine, C.pineHi, 30, 20, (wd.x | 0) + 9);
  snowGround(g, wd.x, wd.x + wd.w, base - 6, 40, 4);
  g.restore();

}

/** Wall of black lacquer planks with red-bead battens, a gold rail and a rosemaling band. */
function wall(g, lw, lh, th, wallBottom) {
  const plank = 62;
  for (let x = 0, i = 0; x < lw; x += plank, i += 1) {
    g.fillStyle = vgrad(g, 0, wallBottom, [[0, i % 2 ? '#241B27' : '#2A2030'], [0.7, i % 2 ? '#16101A' : '#1A141C'], [1, '#0C080E']]); g.fillRect(x, 0, plank + 1, wallBottom);
    g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x + 6, 0, 4, wallBottom);
    g.strokeStyle = '#0A070C'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, wallBottom); g.stroke();
  }
  woodGrain(g, 0, 0, lw, wallBottom, 12, 'rgba(255,255,255,.035)');
}

function propsFor(g, n, lw, lh, wallBottom) {
  const r = rng(n * 17 + 1);
  const shelfY = wallBottom * 0.64;
  const shelf = (x0, sw) => { lacquer(g, x0, shelfY, sw, 14, 4, [C.redHi, C.red, C.redLo], { line: 2.4 }); g.fillStyle = C.ink; g.fillRect(x0 + 18, shelfY + 14, 8, 22); g.fillRect(x0 + sw - 26, shelfY + 14, 8, 22); };
  if (n === 1 || n === 4) { // a shelf of paint pots
    const x0 = lw * 0.62, sw = Math.min(330, lw * 0.34); shelf(x0, sw);
    for (let i = 0; i < 5; i += 1) { const px = x0 + 22 + (i * (sw - 44)) / 5; rrect(g, px, shelfY - 30, 26, 30, 6); g.fillStyle = [C.sky, C.redHi, C.cream, C.skyLo, C.gold][i]; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(px + 4, shelfY - 26, 4, 20); g.fillStyle = '#0E0B0F'; g.fillRect(px - 2, shelfY - 36, 30, 8); rosette(g, px + 13, shelfY - 14, 7, C.cream, C.skyLo, C.gold); }
  }
  if (n === 2) { // gear boards and the windmill axle
    g.fillStyle = vgrad(g, 0, wallBottom, [[0, '#3a2a1a'], [1, '#1a110a']]); rrect(g, lw * 0.34, 18, 34, wallBottom - 10, 6); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(lw * 0.34 + 6, 24, 5, wallBottom - 24);
    for (let k = 0; k < 4; k += 1) { g.save(); g.translate(lw * 0.34 + 17, 70 + k * 52); g.rotate(k * 0.4); g.fillStyle = C.red; g.strokeStyle = C.ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -4); g.lineTo(-90, -14); g.lineTo(-92, 14); g.lineTo(0, 4); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    gearShape(g, lw * 0.16, wallBottom * 0.72, 72, 24, C.red, 0.1); gearShape(g, lw * 0.16 + 108, wallBottom * 0.72 + 14, 48, 16, C.skyLo, 0.3); gearShape(g, lw * 0.16 + 62, wallBottom * 0.72 - 74, 24, 8, C.gold, 0.5);
    gearShape(g, lw * 0.86, wallBottom * 0.5, 56, 16, C.skyLo, 0.2); gearShape(g, lw * 0.86 - 86, wallBottom * 0.5 + 40, 30, 8, C.gold, 0.1);
  }
  if (n === 3) { // strings of drying toys
    g.strokeStyle = C.ink; g.lineWidth = 3;
    for (const [y0, y1, cols] of [[wallBottom * 0.32, wallBottom * 0.4, [C.redHi, C.sky, C.cream, C.sky, C.redHi]], [wallBottom * 0.5, wallBottom * 0.44, [C.sky, C.cream, C.redHi, C.cream, C.sky]]]) {
      g.beginPath(); g.moveTo(lw * 0.04, y0); g.quadraticCurveTo(lw * 0.5, y0 + 26, lw * 0.96, y1); g.stroke();
      cols.forEach((col, i) => { const t = (i + 0.7) / (cols.length + 0.4); const x = lw * (0.04 + 0.92 * t); const y = y0 + (y1 - y0) * t + 26 * 4 * t * (1 - t) + 6; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke(); miniHorse(g, x, y + 50, 0.9, col); });
    }
  }
  if (n === 4) { // hanging lanterns along the hall
    for (let i = 0; i < 5; i += 1) lantern(g, lw * (0.1 + i * 0.2) + 20, 34 + (i % 2) * 20, 1.15, true);
  }
  if (n === 5) { // steel gears on the wall and a long crank rod
    gearShape(g, lw * 0.18, wallBottom * 0.62, 84, 24, '#4C86B3', 0.2); gearShape(g, lw * 0.18 + 130, wallBottom * 0.62 + 30, 56, 16, C.gold, 0.5); gearShape(g, lw * 0.9, wallBottom * 0.55, 60, 16, '#4C86B3', 0.7);
    g.strokeStyle = C.ink; g.lineWidth = 12; g.beginPath(); g.moveTo(lw * 0.18, wallBottom * 0.62); g.lineTo(lw * 0.18, 0); g.stroke(); g.strokeStyle = C.gold; g.lineWidth = 6; g.beginPath(); g.moveTo(lw * 0.18, wallBottom * 0.62); g.lineTo(lw * 0.18, 0); g.stroke();
  }
  if (n === 6) { // a garland of gold stars and a shelf of lit candles
    g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(lw * 0.25, 70, lw * 0.5, 22); g.quadraticCurveTo(lw * 0.75, 74, lw, 18); g.stroke();
    for (let i = 0; i < 14; i += 1) { const t = i / 13; const x = lw * t; const y = t < 0.5 ? 14 + (22 - 14) * 0 + 4 * 0 + (1 - Math.pow(2 * t - 0.5 * 2 + 0, 2)) * 0 : 0; void y; const yy = 16 + Math.sin(t * Math.PI * 2 * 1) * 0; void yy; const yc = (t < 0.5 ? 14 + (1 - (2 * t - 0.5) ** 2 * 4) * 0 : 0); void yc; const ya = 18 + 34 * Math.sin(Math.PI * ((t * 2) % 1)); g.save(); g.translate(x, ya + 6); g.rotate(i * 0.4); g.fillStyle = C.goldHi; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 10; k += 1) { const rr = k % 2 ? 6 : 13; const a = (k / 10) * TAU; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); g.restore(); glow(g, x, ya + 6, 30, '246,215,122', 0.4); }
    const x0 = lw * 0.62, sw = Math.min(330, lw * 0.34); shelf(x0, sw);
    for (let i = 0; i < 5; i += 1) { const px = x0 + 30 + (i * (sw - 60)) / 4; g.fillStyle = C.cream; g.fillRect(px, shelfY - 28, 10, 28); g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(px, shelfY - 28, 10, 28); glow(g, px + 5, shelfY - 36, 26, '246,215,122', 0.8); g.fillStyle = C.goldHi; g.beginPath(); g.ellipse(px + 5, shelfY - 34, 4, 7, 0, 0, TAU); g.fill(); }
  }

}

function floorAndBench(g, lw, lh, wallBottom, th) {
  // the bench top: dark lacquered wood in perspective-free planks with a gold edge line
  g.fillStyle = vgrad(g, wallBottom, lh, [[0, '#26191F'], [0.1, '#1B1217'], [1, '#0A070C']]); g.fillRect(0, wallBottom, lw, lh - wallBottom);
  woodGrain(g, 0, wallBottom, lw, lh - wallBottom, 31, 'rgba(255,255,255,.05)');
  g.fillStyle = C.ink; g.fillRect(0, wallBottom - 3, lw, 6);
  lacquer(g, -6, wallBottom - 10, lw + 12, 16, 3, [C.redHi, C.red, C.redLo], { line: 2.5, sheen: 0.4 });
  beads(g, 8, wallBottom - 2, lw - 8, wallBottom - 2, 2.6, 5, C.goldHi);

}

/** @param layer 'back' | 'fore' */
export function paintInterior(g, W, H, layer, night = 1, opts = {}) {
  const th = THEMES[night] || THEMES[1];
  const s = Math.max(0.5, W >= H ? Math.min(W / 1024, H / 768) : Math.min(W / 768, H / 1024));
  const lw = W / s, lh = H / s;
  g.save(); g.scale(s, s);
  const wallBottom = Math.min(lh * 0.56, lh - 300);
  const wins = (opts.place && placeWindows(night, lw, lh, wallBottom)) || windowsOf(th, lw, lh);
  if (layer === 'back') {
    g.fillStyle = '#0A1428'; g.fillRect(0, 0, lw, lh);
    for (const wd of wins) skyThrough(g, th, wd, lw, lh);
  } else {
    // wall with holes
    g.save();
    g.beginPath(); g.rect(0, 0, lw, lh);
    for (const wd of wins) { if (wd.kind === 'rect') { g.rect(wd.x, wd.y, wd.w, wd.h); } else if (wd.kind === 'round') { g.moveTo(wd.x + wd.w, wd.y + wd.h / 2); g.arc(wd.x + wd.w / 2, wd.y + wd.h / 2, wd.w / 2, 0, TAU, true); } else { const rr = wd.w / 2; g.moveTo(wd.x, wd.y + wd.h); g.lineTo(wd.x + wd.w, wd.y + wd.h); g.lineTo(wd.x + wd.w, wd.y + rr); g.arc(wd.x + rr, wd.y + rr, rr, 0, Math.PI, true); g.closePath(); } }
    g.clip('evenodd');
    const placed = opts.place && placeWall(g, night, lw, wallBottom);
    if (!placed) wall(g, lw, lh, th, wallBottom);
    if (opts.place) placeColumns(g, night, lw, wallBottom);
    // lower wainscot panels
    const ph = wallBottom * 0.34, py = wallBottom - ph - 12;
    const plain = opts.place && (night === 2 || night === 3 || night === 5);
    for (let x = 14, i = 0; !plain && x < lw - 30; x += 150, i += 1) {
      panel(g, x, py, 136, ph, { r: 8, bead: ph > 100 });
      const cx = x + 68, cy = py + ph / 2, k = Math.min(1, ph / 150);
      g.save(); g.globalAlpha = 0.62;
      cScroll(g, cx - 30 * k, cy + 6 * k, 15 * k, 160, 7 * k, C.sky, C.ink); cScroll(g, cx + 30 * k, cy + 6 * k, 15 * k, 20, 7 * k, C.sky, C.ink);
      leaf(g, cx - 14 * k, cy + 18 * k, 26 * k, Math.PI * 0.85, C.skyLo); leaf(g, cx + 14 * k, cy + 18 * k, 26 * k, Math.PI * 0.15, C.skyLo);
      rosette(g, cx, cy, 24 * k, i % 2 ? C.cream : C.sky, i % 2 ? C.sky : C.cream, i % 3 === 0 ? C.redHi : C.gold);
      g.restore();
    }
    if (!plain) rosemalingBand(g, 20, lw - 20, py - 26, 13, 5 + night);
    else if (night !== 5) rosemalingBand(g, 20, lw - 20, py + 4, 13, 5 + night);
    g.restore();
    // window frames
    for (const wd of wins) {
      g.save(); holePath(g, wd); g.lineWidth = 12; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 7; g.strokeStyle = C.lacq; g.stroke();
      g.lineWidth = 2; g.strokeStyle = C.gold; g.save(); holePath(g, wd); g.clip(); g.lineWidth = 7; g.strokeStyle = C.gold; g.beginPath();
      const cx = wd.x + wd.w / 2; if (!wd.open) { g.moveTo(cx, wd.y); g.lineTo(cx, wd.y + wd.h); g.moveTo(wd.x, wd.y + wd.h * 0.52); g.lineTo(wd.x + wd.w, wd.y + wd.h * 0.52); } g.stroke(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); g.restore();
      holePath(g, wd); g.lineWidth = 3; g.strokeStyle = C.gold; g.stroke();
      // sill
      g.restore();
      if (!wd.open) lacquer(g, wd.x - 12, wd.y + wd.h - 2, wd.w + 24, 14, 4, [C.redHi, C.red, C.redLo], { line: 2.4 });
    }
    if (opts.place) placeFloor(g, night, lw, lh, wallBottom); else floorAndBench(g, lw, lh, wallBottom, th);
    if (opts.props) propsFor(g, night, lw, lh, wallBottom);
    if (opts.place && night === 6) eveShelves(g, lw, wallBottom);
    // wall lanterns between the windows
    for (const wd of wins.slice(0, -1)) lantern(g, wd.x + wd.w + 18, Math.min(wd.y + 110, wallBottom * 0.55), 1, true);
    // lamp light pools
    const lampX = lw * 0.5;
    if (opts.lamp) hangingLamp(g, lampX, 0, 52, 1);
    glow(g, lampX, wallBottom * 0.5, lw * 0.4, th.sky === 'dawn' ? '200,224,245' : '246,215,122', 0.2 * th.warm);
    glow(g, lampX, wallBottom + 14, lw * 0.34, '246,215,122', 0.22 * th.warm);
    // cold light falling from each window across the wall, a warm pool where the work happens, a soft vignette
    for (const wd of wins) { const x0 = wd.x + wd.w * 0.12, x1 = wd.x + wd.w * 0.88, y0 = wd.y + wd.h; g.fillStyle = th.sky === 'dawn' ? 'rgba(200,224,245,.10)' : 'rgba(127,180,214,.07)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 + wd.w * 0.5, wallBottom); g.lineTo(x0 - wd.w * 0.3, wallBottom); g.closePath(); g.fill(); }
    glow(g, lw * 0.5, wallBottom * 0.82, lw * 0.55, '246,200,110', 0.22 * th.warm);
    const vg = g.createRadialGradient(lw / 2, lh * 0.42, Math.min(lw, lh) * 0.35, lw / 2, lh * 0.42, Math.max(lw, lh) * 0.8); vg.addColorStop(0, 'rgba(5,3,8,0)'); vg.addColorStop(1, 'rgba(5,3,8,.55)'); g.fillStyle = vg; g.fillRect(0, 0, lw, lh);
    grain(g, 0, 0, lw, lh, 0.1);
  }
  g.restore();
}

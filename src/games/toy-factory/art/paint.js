// Canvas painting kit for the scenes (DESIGN.md 6.3). Everything is flat painted shape, ink keyline, a hard
// specular band and a little texture; nothing uses a blur or ctx.filter (WebKit), so a bake is cheap.
import { PAL as C, AURORA } from './palette.js';

export const rng = (seed = 1) => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
export const TAU = Math.PI * 2;
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export { hexA };

export function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
export function rrect(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + rr, y); g.arcTo(x + w, y, x + w, y + h, rr); g.arcTo(x + w, y + h, x, y + h, rr); g.arcTo(x, y + h, x, y, rr); g.arcTo(x, y, x + w, y, rr); g.closePath();
}
export function archPath(g, x, y, w, h) { const r = w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }

// ---- brush strokes (rosemaling): a tapered polygon along a sampled curve
export function brushPoly(g, pts, w0, w1) {
  const n = pts.length; const L = []; const R = [];
  for (let i = 0; i < n; i += 1) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const t = i / (n - 1); const taper = Math.min(1, t * 6 + 0.35) * Math.min(1, (1 - t) * 5 + 0.1); const w = ((w0 + (w1 - w0) * t) * taper) / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  g.beginPath(); g.moveTo(...L[0]); L.forEach((p) => g.lineTo(...p)); R.reverse().forEach((p) => g.lineTo(...p)); g.closePath();
}
const arcPts = (cx, cy, r, a0, a1, steps = 14) => Array.from({ length: steps + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / steps; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export function cScroll(g, cx, cy, r, rot, w, fill, ink = C.ink) {
  g.save(); g.translate(cx, cy); g.rotate((rot * Math.PI) / 180); g.translate(-cx, -cy);
  const pts = [...arcPts(cx, cy, r, 0.3, 4.3, 18), ...arcPts(cx + Math.cos(4.3) * r * 0.25, cy + Math.sin(4.3) * r * 0.25, r * 0.55, 4.3, 6.3, 8)];
  brushPoly(g, pts, w, w * 0.45); g.fillStyle = fill; g.fill();
  if (ink) { g.strokeStyle = ink; g.lineWidth = Math.max(0.8, r * 0.07); g.stroke(); }
  g.restore();
}
export function rosette(g, cx, cy, s, petal = C.cream, rim = C.sky, heart = C.gold) {
  for (let i = 0; i < 5; i += 1) {
    const a = ((i * 72 - 90) * Math.PI) / 180; const px = cx + Math.cos(a) * s * 0.52, py = cy + Math.sin(a) * s * 0.52;
    g.save(); g.translate(px, py); g.rotate((i * 72 * Math.PI) / 180);
    g.beginPath(); g.ellipse(0, 0, s * 0.3, s * 0.42, 0, 0, TAU); g.fillStyle = petal; g.fill(); g.strokeStyle = C.ink; g.lineWidth = Math.max(0.8, s * 0.07); g.stroke();
    g.beginPath(); g.ellipse(0, -s * 0.04, s * 0.12, s * 0.22, 0, 0, TAU); g.fillStyle = rim; g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
    g.restore();
  }
  g.beginPath(); g.arc(cx, cy, s * 0.26, 0, TAU); g.fillStyle = heart; g.fill(); g.strokeStyle = C.ink; g.lineWidth = Math.max(0.8, s * 0.07); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(cx - s * 0.07, cy - s * 0.08, s * 0.07, 0, TAU); g.fill();
}
/** A little painted leaf: a pointed ellipse with a vein. */
export function leaf(g, x, y, len, rot, fill = C.sky) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.38, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.38, 0, 0); g.fillStyle = fill; g.fill();
  g.strokeStyle = C.ink; g.lineWidth = Math.max(0.8, len * 0.05); g.stroke();
  g.beginPath(); g.moveTo(len * 0.12, 0); g.lineTo(len * 0.8, 0); g.strokeStyle = 'rgba(255,255,255,.45)'; g.stroke();
  g.restore();
}
/** A band of repeating rosemaling between x0 and x1 at height y: flowers, C-scrolls and leaves in cream, sky and gold. */
export function rosemalingBand(g, x0, x1, y, s = 18, seed = 3) {
  const r = rng(seed); const step = s * 3.1; let k = 0;
  for (let x = x0 + step / 2; x < x1 - step / 4; x += step, k += 1) {
    const up = k % 2 ? -1 : 1;
    cScroll(g, x - step * 0.5, y, s * 0.5, up > 0 ? 200 : 20, s * 0.3, C.sky, C.ink);
    leaf(g, x - s * 0.5, y, s * 0.9, -0.5 * up + (r() - 0.5) * 0.2, C.skyLo);
    leaf(g, x + s * 0.5, y, s * 0.9, Math.PI + 0.5 * up + (r() - 0.5) * 0.2, C.skyLo);
    rosette(g, x, y, s * (k % 3 === 0 ? 1 : 0.8), k % 2 ? C.cream : C.sky, k % 2 ? C.sky : C.cream, k % 3 === 0 ? C.redHi : C.gold);
  }
}

// ---- texture
let grainTile = null;
export function grainPattern(g) {
  if (!grainTile) {
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    const t = c.getContext('2d'); const r = rng(77);
    for (let i = 0; i < 2600; i += 1) { t.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.35)'; t.fillRect((r() * 256) | 0, (r() * 256) | 0, 1, 1); }
    grainTile = c;
  }
  return g.createPattern(grainTile, 'repeat');
}
export function grain(g, x, y, w, h, alpha = 0.14) { g.save(); g.globalAlpha = alpha; g.fillStyle = grainPattern(g); g.fillRect(x, y, w, h); g.restore(); }
/** Long low-contrast wood-grain streaks (three sine strokes per plank). */
export function woodGrain(g, x, y, w, h, seed = 5, tint = 'rgba(255,255,255,.05)') {
  const r = rng(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = tint; g.lineWidth = 1.2;
  for (let i = 0; i < Math.max(4, h / 12); i += 1) { const yy = y + r() * h; const a = 1 + r() * 3, f = 0.004 + r() * 0.01, p = r() * 6; g.beginPath(); for (let xx = x; xx <= x + w; xx += 12) { const v = yy + Math.sin(xx * f + p) * a; if (xx === x) g.moveTo(xx, v); else g.lineTo(xx, v); } g.stroke(); }
  g.restore();
}

// ---- lacquer
/** A lacquered rounded rectangle: ink keyline, three-stop face, a hard sheen band on the top third, a glint. */
export function lacquer(g, x, y, w, h, r, [hi, mid, lo], { line = 2.5, sheen = 0.32 } = {}) {
  rrect(g, x, y, w, h, r); g.fillStyle = vgrad(g, y, y + h, [[0, hi], [0.55, mid], [1, lo]]); g.fill();
  if (line) { g.strokeStyle = C.ink; g.lineWidth = line; g.stroke(); }
  if (sheen) {
    g.save(); rrect(g, x + 1, y + 1, w - 2, h - 2, r); g.clip();
    g.fillStyle = vgrad(g, y, y + h * 0.4, [[0, `rgba(255,255,255,${sheen})`], [1, 'rgba(255,255,255,0)']]); g.fillRect(x, y, w, h * 0.4);
    g.restore();
  }
}
export const LACQ = [C.lacqHi, C.lacq, '#0A070C'];
export const REDL = [C.redHi, C.red, C.redLo];
/** A row of red beads along a line (used on frames, rails and panels). */
export function beads(g, x0, y0, x1, y1, r = 3.4, gap = 4, col = C.red) {
  const len = Math.hypot(x1 - x0, y1 - y0); const n = Math.max(1, Math.floor(len / (r * 2 + gap)));
  for (let i = 0; i <= n; i += 1) { const t = i / n; const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, TAU); g.fill(); }
}
/** A panel of black lacquer with a gold keyline, a red bead border and a faint diagonal glint. */
export function panel(g, x, y, w, h, { r = 10, bead = true, glint = true } = {}) {
  lacquer(g, x, y, w, h, r, LACQ, { line: 2.4, sheen: 0.16 });
  g.save(); rrect(g, x, y, w, h, r); g.clip();
  if (glint) { g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.28, y + h); g.lineTo(x + w * 0.62, y); g.lineTo(x + w * 0.44, y); g.closePath(); g.fill(); }
  g.restore();
  g.strokeStyle = C.goldLo; g.lineWidth = 1.4; rrect(g, x + 5, y + 5, w - 10, h - 10, Math.max(2, r - 4)); g.stroke();
  if (bead && w > 60 && h > 60) { beads(g, x + 14, y + 14, x + w - 14, y + 14, 3, 3.5); beads(g, x + 14, y + h - 14, x + w - 14, y + h - 14, 3, 3.5); }
}

// ---- light
export function glow(g, cx, cy, r, col = '246,215,122', a = 0.8) {
  const gr = g.createRadialGradient(cx, cy, 2, cx, cy, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.45, `rgba(${col},${a * 0.28})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
}
/** A lamp-lit trapezoid of light on a floor or wall. */
export function lightTrap(g, x0, y0, x1, y1, wTop, wBot, a = 0.18) {
  g.fillStyle = `rgba(246,215,122,${a})`; g.beginPath(); g.moveTo(x0 - wTop / 2, y0); g.lineTo(x0 + wTop / 2, y0); g.lineTo(x1 + wBot / 2, y1); g.lineTo(x1 - wBot / 2, y1); g.closePath(); g.fill();
}
export function lantern(g, x, y, s = 1, lit = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -16); g.stroke();
  if (lit) glow(g, 0, 6, 44, '246,215,122', 0.65);
  g.fillStyle = C.red; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(-8, -16); g.lineTo(8, -16); g.lineTo(11, -10); g.lineTo(-11, -10); g.closePath(); g.fill(); g.stroke();
  rrect(g, -11, -10, 22, 28, 5); g.fillStyle = lit ? C.goldHi : '#8a7a54'; g.fill(); g.stroke();
  g.strokeStyle = C.goldLo; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-4, -10); g.lineTo(-4, 18); g.moveTo(4, -10); g.lineTo(4, 18); g.stroke();
  g.fillStyle = C.red; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(-11, 18); g.lineTo(11, 18); g.lineTo(8, 24); g.lineTo(-8, 24); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
export function hangingLamp(g, x, y, drop, s = 1) {
  g.strokeStyle = C.ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + drop); g.stroke();
  glow(g, x, y + drop + 20 * s, 150 * s, '246,215,122', 0.55);
  g.save(); g.translate(x, y + drop); g.scale(s, s);
  g.fillStyle = vgrad(g, 0, 22, [[0, C.redHi], [1, C.redLo]]); g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(26, 22); g.lineTo(-26, 22); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.stroke();
  g.strokeStyle = C.gold; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-16, 12); g.lineTo(16, 12); g.stroke();
  g.fillStyle = C.goldHi; g.beginPath(); g.ellipse(0, 25, 12, 7, 0, 0, TAU); g.fill(); g.stroke();
  g.restore();
}

// ---- sky and outdoors
export function sky(g, x, y, w, h, { seed = 11, stars = 150, top = '#060D1E', mid = C.nightHi, low = '#2A4F86' } = {}) {
  g.fillStyle = vgrad(g, y, y + h, [[0, top], [0.55, mid], [1, low]]); g.fillRect(x, y, w, h);
  const r = rng(seed); g.fillStyle = '#fff';
  const n = Math.round(stars * Math.min(1.6, (w * h) / (1024 * 400)));
  for (let i = 0; i < n; i += 1) { g.globalAlpha = 0.25 + r() * 0.6; const big = r() < 0.1; g.fillRect(x + r() * w, y + r() * h * 0.75, big ? 2.2 : 1.2, big ? 2.2 : 1.2); }
  g.globalAlpha = 1;
}
/** Three flat aurora ribbons: a sine-sum lower edge, an upper edge 26 to 50 px higher, an ink outline and a bright line. */
// Curtains of light: hundreds of vertical rays that hang up from a bright hem which waves across the sky. Each ray is one
// scaled rectangle with the same unit gradient, so the whole sky is cheap enough to redraw twenty times a second.
export function aurora(g, x, y, w, h, phase = 0, { alphaK = 1 } = {}) {
  const hex = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  AURORA.forEach(([deep, edge], k) => {
    const base = [0.62, 0.74, 0.48][k], amp = [h * 0.07, h * 0.06, h * 0.05][k], a = [0.9, 0.78, 0.66][k] * alphaK;
    const step = Math.max(2.4, w / 300);
    g.save();
    const gr = g.createLinearGradient(0, -1, 0, 0);
    gr.addColorStop(0, hex(deep, 0)); gr.addColorStop(0.5, hex(deep, 0.5)); gr.addColorStop(0.88, hex(edge, 0.95)); gr.addColorStop(1, hex('#ffffff', 0.9));
    g.fillStyle = gr;
    for (let xx = 0, i = 0; xx <= w + step; xx += step, i += 1) {
      const hem = y + h * base + Math.sin(xx * 0.007 + base * 9 + phase) * amp + Math.sin(xx * 0.019 + 2 - phase * 1.3) * amp * 0.3;
      const len = h * 0.2 + h * 0.1 * Math.sin(xx * 0.012 + base * 5 + phase * 0.7) + h * 0.045 * Math.sin(xx * 0.031);
      const ray = 0.5 + 0.5 * Math.sin(i * 1.9 + k * 2.3) * Math.sin(i * 0.43 - phase * 3 + k);
      g.globalAlpha = a * (0.38 + 0.62 * ray);
      g.save(); g.translate(x + xx, hem); g.scale(1, len); g.fillRect(0, -1, step + 0.6, 1); g.restore();
    }
    g.restore();
  });
}
export function moon(g, mx, my, r = 40) {
  g.strokeStyle = 'rgba(244,235,217,.22)'; g.lineWidth = 2; for (const k of [r * 1.5, r * 1.85]) { g.beginPath(); g.arc(mx, my, k, 0, TAU); g.stroke(); }
  g.fillStyle = C.cream; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill();
  g.fillStyle = 'rgba(160,150,130,.35)'; for (const [dx, dy, k] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.17], [0.35, -0.35, 0.12]]) { g.beginPath(); g.arc(mx + dx * r, my + dy * r, k * r, 0, TAU); g.fill(); }
  g.strokeStyle = C.gold; g.lineWidth = 2.4; g.beginPath(); g.arc(mx, my, r * 1.18, 0, TAU); g.stroke(); g.strokeStyle = C.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(mx, my, r * 1.01, 0, TAU); g.stroke();
}
export function pines(g, x0, x1, baseY, hMin, hMax, col, rim, step, jitter, seed = 4) {
  const r = rng(seed);
  for (let x = x0 - 20; x < x1 + 20; x += step + r() * jitter) {
    const h = hMin + r() * (hMax - hMin); const w = h * 0.34; g.fillStyle = col; g.beginPath(); g.moveTo(x, baseY - h);
    for (let t = 1; t <= 5; t += 1) { const yy = baseY - h + (h * t) / 5; g.lineTo(x + w * (t / 5) * (1 - 0.1 * (t % 2)), yy - 4); g.lineTo(x + w * (t / 5) * 0.55, yy - 4); }
    g.lineTo(x + 4, baseY); g.lineTo(x - 4, baseY);
    for (let t = 5; t >= 1; t -= 1) { const yy = baseY - h + (h * t) / 5; g.lineTo(x - w * (t / 5) * 0.55, yy - 4); g.lineTo(x - w * (t / 5) * (1 - 0.1 * (t % 2)), yy - 4); }
    g.closePath(); g.fill();
    g.strokeStyle = rim; g.globalAlpha = 0.5; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, baseY - h); g.lineTo(x - w * 0.9, baseY - 6); g.stroke(); g.globalAlpha = 1;
  }
}
/** The ground in every outdoor picture is glazed ice: a deep blue lacquer with a white specular sweep, a black keyline and a drift of snow along its edge. */
export const ICE_STOPS = [[0, '#4F83B8'], [0.3, '#2B5790'], [1, '#12274C']];
export function iceFill(g, x0, x1, y, y1) { g.fillStyle = vgrad(g, y, y1, ICE_STOPS); g.fillRect(x0, y, x1 - x0, y1 - y); }
export function snowGround(g, x0, x1, y, depth, seed = 8, snow = false) {
  const r = rng(seed); const yb = y + Math.min(depth, 620); const W = x1 - x0; const stops = snow ? [[0, '#F1F6FB'], [0.5, '#CFE0EE'], [1, '#8FB1CF']] : ICE_STOPS;
  const edge = (x) => y + Math.sin(x * 0.012 + seed) * 6;
  const poly = () => { g.beginPath(); g.moveTo(x0, yb + 40); g.lineTo(x0, edge(x0)); for (let x = x0; x <= x1; x += 20) g.lineTo(x, edge(x)); g.lineTo(x1, yb + 40); g.closePath(); };
  g.save(); poly(); g.fillStyle = vgrad(g, y, yb, stops); g.fill(); g.clip();
  // the specular sweep and two short glints, flat bands as on lacquer
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x0 + W * 0.18, y); g.lineTo(x0 + W * 0.36, y); g.lineTo(x0 + W * 0.12, yb); g.lineTo(x0 - W * 0.06, yb); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(x0 + W * 0.42, y); g.lineTo(x0 + W * 0.47, y); g.lineTo(x0 + W * 0.3, yb); g.lineTo(x0 + W * 0.25, yb); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(223,238,250,.5)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < Math.max(4, (W / 160) | 0); i += 1) { const gx = x0 + r() * W; const gy = y + 26 + r() * Math.max(10, Math.min(depth, 400) - 40); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + 40 + r() * 70, gy + (r() - 0.5) * 8); g.stroke(); }
  g.strokeStyle = 'rgba(223,238,250,.22)'; g.lineWidth = 1.2; for (let i = 0; i < Math.max(5, (W / 120) | 0); i += 1) { const gx = x0 + r() * W; const gy = y + 20 + r() * Math.max(10, Math.min(depth, 400) - 30); g.beginPath(); g.moveTo(gx, gy); g.quadraticCurveTo(gx + 40, gy - 6, gx + 90 + r() * 60, gy + 4); g.stroke(); }
  g.restore();
  // the drift along the edge, with its keyline
  g.fillStyle = C.snow; g.beginPath(); g.moveTo(x0, edge(x0) - 3); for (let x = x0; x <= x1; x += 20) g.lineTo(x, edge(x) - 3); for (let x = x1; x >= x0; x -= 20) g.lineTo(x, edge(x) + 5 + ((x / 20) % 2) * 3); g.closePath(); g.fill();
  g.strokeStyle = C.ink; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, edge(x0) + 6); for (let x = x0; x <= x1; x += 20) g.lineTo(x, edge(x) + 5 + ((x / 20) % 2) * 3); g.stroke();
  g.fillStyle = 'rgba(191,224,240,.8)'; for (let i = 0; i < ((x1 - x0) / 40) | 0; i += 1) g.fillRect(x0 + r() * (x1 - x0), y + 14 + r() * Math.max(8, Math.min(depth, 300) - 16), 1.8, 1.8);
}
/** Footprint ovals across the snow. */
export function footprints(g, x, y, n, dx, dy) { g.fillStyle = 'rgba(14,26,52,.45)'; for (let i = 0; i < n; i += 1) { g.beginPath(); g.ellipse(x + dx * i, y + dy * i + (i % 2) * 7, 6, 3.4, 0.2, 0, TAU); g.fill(); } }

/** A small timber house with a steep snowy roof, a red door and two gold windows. (x, y) is the bottom centre. */
export function house(g, x, y, w, h, { smoke = true, lit = true } = {}) {
  const bx = x - w / 2, by = y - h * 0.6;
  g.fillStyle = vgrad(g, by, y, [[0, '#2C2230'], [1, '#100B12']]); g.fillRect(bx, by, w, h * 0.6); g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(bx, by, w, h * 0.6);
  g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let i = 1; i < 12; i += 1) { g.beginPath(); g.moveTo(bx, by + (i * h * 0.6) / 12); g.lineTo(bx + w, by + (i * h * 0.6) / 12); g.stroke(); }
  g.fillStyle = C.red; g.beginPath(); g.moveTo(bx - w * 0.07, by + 2); g.lineTo(x, y - h); g.lineTo(bx + w * 1.07, by + 2); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke();
  g.fillStyle = C.snow; g.beginPath(); g.moveTo(bx - w * 0.07, by + 2); g.lineTo(x, y - h); g.lineTo(bx + w * 1.07, by + 2); g.lineTo(bx + w * 1.07 - 10, by - 6); for (let i = 0; i < 8; i += 1) g.lineTo(bx + w * 1.0 - (i * w * 1.0) / 7, by - 4 - ((i % 2) * 6)); g.lineTo(bx - w * 0.07 + 10, by - 6); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#1A141C'; g.fillRect(x + w * 0.28, y - h - 8, w * 0.1, h * 0.28); g.strokeRect(x + w * 0.28, y - h - 8, w * 0.1, h * 0.28);
  const wy = by + h * 0.12, ww = w * 0.2, wh = h * 0.24;
  for (const wx of [bx + w * 0.14, bx + w * 0.66]) {
    if (lit) glow(g, wx + ww / 2, wy + wh / 2, ww * 2.2, '246,215,122', 0.5);
    g.fillStyle = lit ? C.goldHi : '#2a3a5a'; g.fillRect(wx, wy, ww, wh); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.strokeRect(wx, wy, ww, wh);
    g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    g.fillStyle = C.red; g.fillRect(wx - 5, wy - 4, ww + 10, 5); g.strokeRect(wx - 5, wy - 4, ww + 10, 5);
  }
  const dw = w * 0.2, dh = h * 0.34; g.fillStyle = vgrad(g, y - dh, y, [[0, C.redHi], [1, C.redLo]]); g.fillRect(x - dw / 2, y - dh, dw, dh); g.strokeStyle = C.ink; g.strokeRect(x - dw / 2, y - dh, dw, dh);
  g.fillStyle = C.gold; g.beginPath(); g.arc(x + dw * 0.25, y - dh * 0.45, 3, 0, TAU); g.fill();
  rosette(g, x, y - dh * 0.62, dw * 0.28, C.cream, C.sky, C.gold);
  if (smoke) { g.fillStyle = 'rgba(244,235,217,.85)'; for (let i = 0; i < 6; i += 1) { g.beginPath(); g.arc(x + w * 0.33 + i * 7 + Math.sin(i) * 5, y - h - 22 - i * 13, 6 + i * 1.8, 0, TAU); g.fill(); g.strokeStyle = 'rgba(14,11,15,.5)'; g.lineWidth = 1; g.stroke(); } }
}
export function sleighShape(g, x, y, s = 1, parcels = 6) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // runner
  g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-96, 24); g.lineTo(80, 24); g.quadraticCurveTo(112, 24, 112, -12); g.stroke();
  g.strokeStyle = C.red; g.lineWidth = 5; g.beginPath(); g.moveTo(-96, 24); g.lineTo(80, 24); g.quadraticCurveTo(112, 24, 112, -12); g.stroke();
  g.strokeStyle = C.goldHi; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-90, 22); g.lineTo(78, 22); g.stroke();
  g.fillStyle = C.ink; g.fillRect(-60, 14, 6, 12); g.fillRect(40, 14, 6, 12);
  // body
  g.beginPath(); g.moveTo(-88, -26); g.lineTo(80, -26); g.quadraticCurveTo(100, -22, 94, 4); g.lineTo(76, 16); g.lineTo(-80, 16); g.quadraticCurveTo(-92, 6, -88, -26); g.closePath();
  g.fillStyle = vgrad(g, -26, 16, [[0, C.lacqHi], [1, '#0A070C']]); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
  g.strokeStyle = C.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(-82, -18); g.lineTo(76, -18); g.stroke();
  for (let i = 0; i < 6; i += 1) rosette(g, -60 + i * 29, -3, 8, C.cream, C.sky, i % 2 ? C.redHi : C.gold);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-84, -25, 170, 5);
  // prow: a horse head
  g.beginPath(); g.moveTo(86, -24); g.quadraticCurveTo(110, -56, 104, -88); g.lineTo(112, -102); g.lineTo(124, -96); g.lineTo(128, -80); g.quadraticCurveTo(116, -78, 118, -64); g.quadraticCurveTo(116, -36, 96, -22); g.closePath();
  g.fillStyle = vgrad(g, -100, -20, [[0, C.redHi], [1, C.redLo]]); g.fill(); g.stroke();
  g.fillStyle = C.cream; g.beginPath(); g.arc(116, -86, 3, 0, TAU); g.fill(); g.fillStyle = C.ink; g.beginPath(); g.arc(116, -86, 1.6, 0, TAU); g.fill();
  g.strokeStyle = C.goldHi; g.lineWidth = 2; g.beginPath(); g.moveTo(98, -34); g.quadraticCurveTo(110, -56, 106, -82); g.stroke();
  g.restore();
}

/** A flat painted gear on a canvas: ink outline, face, gold ring, spoke windows, hub. */
export function gearShape(g, cx, cy, R, teeth, face = C.red, rot = 0) {
  const tooth = Math.max(3, R * 0.11);
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.beginPath();
  for (let i = 0; i < teeth; i += 1) { const a = (i / teeth) * TAU, d = Math.PI / teeth; for (const [da, rr] of [[-0.62, R - tooth], [-0.42, R + tooth], [0.42, R + tooth], [0.62, R - tooth]]) { const x = Math.cos(a + da * d * 2) * rr, y = Math.sin(a + da * d * 2) * rr; if (i === 0 && da === -0.62) g.moveTo(x, y); else g.lineTo(x, y); } }
  g.closePath(); g.fillStyle = vgrad(g, -R, R, [[0, face], [1, 'rgba(0,0,0,.55)']]); g.fill(); g.lineWidth = Math.max(2, R * 0.05); g.strokeStyle = C.ink; g.stroke();
  g.strokeStyle = C.gold; g.lineWidth = Math.max(1.4, R * 0.03); g.beginPath(); g.arc(0, 0, R * 0.8, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(14,11,15,.8)'; for (let i = 0; i < 6; i += 1) { const a0 = (i / 6) * TAU + 0.2, a1 = ((i + 1) / 6) * TAU - 0.2; g.beginPath(); g.arc(0, 0, R * 0.66, a0, a1); g.arc(0, 0, R * 0.3, a1, a0, true); g.closePath(); g.fill(); }
  g.fillStyle = C.gold; g.beginPath(); g.arc(0, 0, R * 0.2, 0, TAU); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
  g.restore();
}
/** A tiny painted horse silhouette for drying lines and shelves. */
export function miniHorse(g, x, y, s, col, mane = C.cream) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = C.ink; g.fillStyle = col;
  const body = () => { rrect(g, -22, -16, 44, 22, 10); g.fill(); g.stroke(); rrect(g, 10, -34, 12, 26, 6); g.fill(); g.stroke(); rrect(g, 16, -40, 18, 12, 6); g.fill(); g.stroke(); for (const lx of [-17, -7, 5, 14]) { rrect(g, lx, 2, 7, 18, 3); g.fill(); g.stroke(); } };
  body(); g.fillStyle = mane; g.beginPath(); g.arc(11, -34, 5, 0, TAU); g.arc(10, -24, 5, 0, TAU); g.fill(); g.fillStyle = C.cream; g.fillRect(-8, -16, 14, 14); g.strokeStyle = C.gold; g.lineWidth = 1.6; g.strokeRect(-8, -16, 14, 14);
  g.restore();
}

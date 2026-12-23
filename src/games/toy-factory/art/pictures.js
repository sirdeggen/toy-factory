// The picture-book paintings: title, prologue, yards, ending (DESIGN.md 6.4, 6.9). Each painter draws one layer
// ('back' = sky, 'fore' = land) of a W x H picture; A is the height of the part that stays visible above the plaque.
import { PAL as C } from './palette.js';
import { paintInterior } from './interiors.js';
import { iceFill, rng, vgrad, rrect, lacquer, LACQ, REDL, glow, lantern, sky, moon, pines, snowGround, footprints, house, sleighShape, rosette, grain, woodGrain, aurora, TAU, hexA } from './paint.js';

const unit = (W, H) => (W >= H ? Math.min(W / 1024, H / 768) : Math.min(W / 768, H / 1024));
const SKIES = {
  evening: { top: '#0b1530', mid: '#2a3f78', low: '#d98a7a', stars: 60 },
  night: { top: '#060D1E', mid: '#16305A', low: '#2A4F86', stars: 170 },
  deep: { top: '#040914', mid: '#0d1d3c', low: '#1d3a6a', stars: 220 },
  aurora: { top: '#060D1E', mid: '#16305A', low: '#2A4F86', stars: 160 },
  dawn: { top: '#2a4f86', mid: '#7fb4d6', low: '#f2c9a0', stars: 10 },
  noon: { top: '#16305A', mid: '#4C86B3', low: '#f0b894', stars: 40 },
};

/** Sky, stars, moon, and (in the fore layer) three depths of pines, ground and fog. Returns the horizon y. */
function land(g, W, H, A, layer, o = {}) {
  const u = unit(W, H); const hy = A * (o.horizon ?? 0.66);
  const sk = SKIES[o.sky || 'night'];
  if (layer === 'back') {
    sky(g, 0, 0, W, hy + 40, { top: sk.top, mid: sk.mid, low: sk.low, stars: sk.stars, seed: o.seed || 11 });
    iceFill(g, 0, W, hy, H);
    if (o.moon !== false) moon(g, o.moonX ?? W * 0.8, o.moonY ?? A * 0.22, (o.moonR || 40) * u);
    return hy;
  }
  pines(g, 0, W, hy - 6 * u, 60 * u, 110 * u, '#16305A', '#2A4F86', 22 * u, 14 * u, 4);
  const fog = vgrad(g, hy - 100 * u, hy + 10, [[0, 'rgba(42,79,134,0)'], [1, 'rgba(42,79,134,.55)']]); g.fillStyle = fog; g.fillRect(0, hy - 100 * u, W, 110 * u + 10);
  if (o.farLights) for (let i = 0; i < o.farLights; i += 1) { const x = W * (0.12 + (i * 0.76) / o.farLights); glow(g, x, hy - 14 * u, 22 * u, '246,215,122', 0.8); g.fillStyle = C.goldHi; g.fillRect(x - 3 * u, hy - 17 * u, 6 * u, 5 * u); }
  snowGround(g, 0, W, hy, H - hy, o.seed || 8);
  return hy;
}
const nearPines = (g, W, y, u, seed = 9) => { pines(g, -30, W * 0.2, y, 130 * u, 230 * u, C.pine, C.pineHi, 40 * u, 20 * u, seed); pines(g, W * 0.82, W + 30, y, 120 * u, 220 * u, C.pine, C.pineHi, 40 * u, 20 * u, seed + 3); };

function lanternPost(g, x, y, u) { g.fillStyle = C.ink; g.fillRect(x - 3 * u, y - 120 * u, 6 * u, 120 * u); g.fillStyle = C.red; g.fillRect(x - 7 * u, y - 14 * u, 14 * u, 14 * u); lantern(g, x, y - 112 * u, 1.1 * u, true); }


/** The far shore: a row of small dark houses with lit windows and a thread of smoke, drawn along the line at y. */
function farVillage(g, x0, x1, y, u, seed = 3) {
  const r = rng(seed); let x = x0;
  while (x < x1) {
    const w = (22 + r() * 22) * u, h = (14 + r() * 12) * u;
    g.fillStyle = '#0d1d3c'; g.strokeStyle = '#06101f'; g.lineWidth = 1.6; g.fillRect(x, y - h, w, h); g.strokeRect(x, y - h, w, h);
    g.beginPath(); g.moveTo(x - 3 * u, y - h); g.lineTo(x + w / 2, y - h - 11 * u); g.lineTo(x + w + 3 * u, y - h); g.closePath(); g.fillStyle = '#16305A'; g.fill(); g.stroke();
    if (r() > 0.25) { glow(g, x + w * 0.5, y - h * 0.45, 16 * u, '246,215,122', 0.8); g.fillStyle = C.goldHi; g.fillRect(x + w * 0.3, y - h * 0.7, w * 0.22, h * 0.34); }
    if (r() > 0.6) { g.fillStyle = C.goldHi; g.fillRect(x + w * 0.68, y - h * 0.7, w * 0.14, h * 0.3); }
    x += w + (10 + r() * 26) * u;
  }
}

// ---------------------------------------------------------------------------------------------- the title
function title(g, W, H, layer) {
  const u = unit(W, H); const port = H > W;
  const phone = W < 600;
  const hy = H * (phone ? 0.6 : port ? 0.64 : 0.72);
  if (layer === 'back') {
    sky(g, 0, 0, W, hy + 30, { stars: 190, seed: 21 });
    // the moon sits clear of the sign: right of it on a wide screen, in the open sky beside the house on a tall one
    moon(g, phone ? W * 0.8 : port ? W * 0.82 : W * 0.78, phone ? H * 0.38 : port ? H * 0.31 : H * 0.4, (phone ? 34 : port ? 46 : 40) * u);
    iceFill(g, 0, W, hy, H);
    return;
  }
  pines(g, 0, W, hy - 4 * u, 70 * u, 130 * u, '#16305A', '#2A4F86', 22 * u, 14 * u, 4);
  g.fillStyle = vgrad(g, hy - 120 * u, hy, [[0, 'rgba(42,79,134,0)'], [1, 'rgba(42,79,134,.6)']]); g.fillRect(0, hy - 120 * u, W, 120 * u);
  // the workshop
  const hx = phone ? W * 0.5 : port ? W * 0.46 : W * 0.43, hw = (phone ? 330 : port ? 400 : 360) * u, hh = (phone ? 220 : port ? 280 : 270) * u;
  glow(g, hx, hy - 30 * u, 280 * u, '246,215,122', 0.16);
  pines(g, hx - hw * 0.9, hx + hw * 0.9, hy + 8 * u, 90 * u, 150 * u, C.pine, C.pineHi, 34 * u, 20 * u, 31);
  snowGround(g, 0, W, hy, H - hy, 8);
  house(g, hx, hy + 30 * u, hw, hh, {});
  // light on the snow
  g.fillStyle = 'rgba(246,215,122,.16)'; g.beginPath(); g.moveTo(hx - hw * 0.3, hy + 24 * u); g.lineTo(hx - hw * 0.02, hy + 24 * u); g.lineTo(hx - hw * 0.4, hy + 130 * u); g.lineTo(hx - hw * 0.7, hy + 130 * u); g.closePath(); g.fill();
  footprints(g, W * 0.12, H * 0.9, 6, 22 * u, -8 * u);
  nearPines(g, W, hy + 40 * u, u);
  // the sleigh with parcels, a lantern post
  const F = phone ? 1.1 : port ? 1.15 : 1.4; const uu = u * F;
  const sx = phone ? W * 0.26 : port ? W * 0.24 : W * 0.82, sy = phone ? H * 0.745 : port ? H * 0.835 : H * 0.8;
  sleighShape(g, sx, sy, (phone ? 0.78 : port ? 1.05 : 0.95) * uu);
  const gifts = [[-40, -30, C.sky], [-8, -38, '#6E4F6E'], [26, -30, C.red], [-22, -66, C.gold]];
  gifts.forEach(([dx, dy, col], i) => { const gx = sx + dx * uu, gy = sy + dy * uu; g.fillStyle = col; rrect(g, gx - 14 * uu, gy - 12 * uu, 28 * uu, 22 * uu, 4); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.stroke(); g.fillStyle = C.cream; g.fillRect(gx - 2 * uu, gy - 12 * uu, 4 * uu, 22 * uu); if (i === 3) rosette(g, gx, gy - 12 * uu, 6 * uu); });
  lanternPost(g, phone ? W * 0.82 : port ? W * 0.64 : W * 0.66, hy + (phone ? 40 : 70) * u, u);
  // a drift of painted snow under the buttons, so they stand on something
  const bandH = phone ? 190 : port ? 130 : 120; g.fillStyle = vgrad(g, H - bandH - 30, H, [[0, 'rgba(191,224,240,0)'], [0.4, '#C9DDEC'], [1, '#9DBAD2']]); g.beginPath(); g.moveTo(0, H - bandH + 10); g.quadraticCurveTo(W * 0.25, H - bandH - 22, W * 0.5, H - bandH + 4); g.quadraticCurveTo(W * 0.78, H - bandH + 28, W, H - bandH - 8); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.8; g.stroke();
  // the drift is painted like the rest: a blue shadow band under its crest, ski tracks, and the tops of a fence at both ends
  g.save(); g.clip(); g.fillStyle = 'rgba(76,134,179,.35)'; g.beginPath(); g.moveTo(0, H - bandH + 30); g.quadraticCurveTo(W * 0.3, H - bandH + 4, W * 0.55, H - bandH + 26); g.quadraticCurveTo(W * 0.8, H - bandH + 50, W, H - bandH + 22); g.lineTo(W, H - bandH + 44); g.quadraticCurveTo(W * 0.8, H - bandH + 72, W * 0.55, H - bandH + 50); g.quadraticCurveTo(W * 0.3, H - bandH + 28, 0, H - bandH + 54); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(76,134,179,.55)'; g.lineWidth = 2; g.lineCap = 'round'; for (const k of [0.3, 0.45]) { g.beginPath(); g.moveTo(W * 0.04, H - bandH * k); g.quadraticCurveTo(W * 0.3, H - bandH * (k + 0.1), W * 0.62, H - bandH * (k - 0.05)); g.stroke(); }
  g.restore();
  for (const [x0, n] of [[W * 0.01, 5], [W * 0.84, 5]]) for (let i = 0; i < n; i += 1) { const x = x0 + i * 26 * u; g.fillStyle = '#2C2230'; g.fillRect(x, H - bandH - 16 * u + (i % 2) * 3, 10 * u, 30 * u); g.strokeStyle = C.ink; g.lineWidth = 2.2; g.strokeRect(x, H - bandH - 16 * u + (i % 2) * 3, 10 * u, 30 * u); }
  grain(g, 0, 0, W, H, 0.06);
}

// -------------------------------------------------------------------------------------------- the prologue
function prologue(n, g, W, H, layer, A) {
  const u = unit(W, H);
  if (n === 1) { // the polar night with a blue noon band
    const hy = A * 0.7;
    if (layer === 'back') {
      sky(g, 0, 0, W, hy + 30, { top: '#050a18', mid: '#0d1d3c', low: '#0d1d3c', stars: 240, seed: 3 });
      const band = vgrad(g, hy - 150 * u, hy, [[0, 'rgba(76,134,179,0)'], [0.7, 'rgba(76,134,179,.8)'], [1, 'rgba(240,184,148,.9)']]); g.fillStyle = band; g.fillRect(0, hy - 150 * u, W, 150 * u + 2);
      iceFill(g, 0, W, hy, H);
      moon(g, W * 0.78, A * 0.29, 44 * u);
    } else {
      pines(g, 0, W, hy - 2, 50 * u, 90 * u, '#16305A', '#2A4F86', 20 * u, 12 * u, 6);
      farVillage(g, W * 0.06, W * 0.64, hy - 2, u * 1.1, 9);
      snowGround(g, 0, W, hy, H - hy, 5);
      pines(g, -20, W + 20, hy + 70 * u, 100 * u, 200 * u, C.pine, C.pineHi, 60 * u, 40 * u, 12);
    }
    return;
  }
  if (n === 2) { // Kallby from above: roofs and lit windows
    if (layer === 'back') { g.fillStyle = vgrad(g, 0, H, [[0, '#0d1d3c'], [1, '#16305A']]); g.fillRect(0, 0, W, H); sky(g, 0, 0, W, A * 0.2, { stars: 60 }); return; }
    snowGround(g, 0, W, A * 0.34, H, 14, true);
    const r = rng(5);
    for (let row = 0; row < 2; row += 1) for (let i = 0; i < 4 + row; i += 1) {
      const x = W * (0.14 + i * (row ? 0.19 : 0.23)) + (r() - 0.5) * 24 * u, y = A * (0.56 + row * 0.28); const s = (0.85 + row * 0.3) * u;
      house(g, x, y, 128 * s, 98 * s, { smoke: i % 2 === 0, lit: true });
      pines(g, x + 70 * s, x + 110 * s, y + 4, 50 * s, 100 * s, C.pine, C.pineHi, 30 * s, 16 * s, 3 + i + row);
    }
    // a lantern path winds between the roofs, and big pines stand at both edges, so the village has a foreground
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 14 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.05, A * 0.95); g.bezierCurveTo(W * 0.3, A * 0.74, W * 0.62, A * 0.98, W * 0.96, A * 0.7); g.stroke();
    for (let i = 0; i < 6; i += 1) { const t = i / 5; const x = W * (0.07 + t * 0.88), y = A * (0.92 - Math.sin(t * Math.PI * 1.2) * 0.11 - t * 0.2); glow(g, x, y - 18 * u, 26 * u, '246,215,122', 0.7); lantern(g, x, y - 6 * u, 0.7 * u, true); }
    nearPines(g, W, A * 1.02, u, 17);
    grain(g, 0, 0, W, H, 0.06);
    return;
  }
  if (n === 3) { // the frozen fjord and Isby's lights
    const hy = A * 0.5;
    if (layer === 'back') {
      sky(g, 0, 0, W, hy + 20, { stars: 160, seed: 8 }); moon(g, W * 0.82, A * 0.27, 36 * u);
      iceFill(g, 0, W, hy, H);
      return;
    }
    pines(g, 0, W, hy + 4, 30 * u, 60 * u, '#0d1d3c', '#16305A', 16 * u, 10 * u, 4);
    farVillage(g, W * 0.3, W * 0.98, hy + 3, u * 1.15, 4);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; const r = rng(2); for (let i = 0; i < 12; i += 1) { g.beginPath(); const x = r() * W, y = hy + 30 * u + r() * (A - hy - 40 * u); g.moveTo(x, y); g.lineTo(x + 60 * u, y + (r() - 0.5) * 30 * u); g.lineTo(x + 110 * u, y + (r() - 0.5) * 40 * u); g.stroke(); }
    // the buried road: a long mound with posts
    g.fillStyle = vgrad(g, A * 0.6, A, [[0, '#F4F8FC'], [1, '#B9CFE2']]); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.1, A * 0.92); g.quadraticCurveTo(W * 0.4, A * 0.62, W * 0.9, hy + 20 * u); g.lineTo(W * 0.9, hy + 40 * u); g.quadraticCurveTo(W * 0.45, A * 0.8, W * 0.2, A * 0.98); g.closePath(); g.fill(); g.stroke();
    for (let i = 0; i < 5; i += 1) { const t = i / 4; const x = W * (0.16 + t * 0.7), y = A * (0.92 - t * 0.32); g.fillStyle = C.ink; g.fillRect(x - 2 * u, y - 40 * u * (1 - t * 0.5), 4 * u, 40 * u * (1 - t * 0.5)); g.fillStyle = C.red; g.fillRect(x - 4 * u, y - 44 * u * (1 - t * 0.5), 8 * u, 8 * u * (1 - t * 0.5)); }
    // the signpost to Isby stands in the drift at the left, its arrow plate painted red with a gold edge
    { const px = W * 0.37, py = A * 0.88; g.fillStyle = C.ink; g.fillRect(px - 5 * u, py - 150 * u, 10 * u, 150 * u); g.fillStyle = '#5a3a2a'; g.fillRect(px - 2.5 * u, py - 150 * u, 5 * u, 150 * u);
      g.save(); g.translate(px + 8 * u, py - 128 * u); g.rotate(-0.05);
      g.beginPath(); g.moveTo(0, -20 * u); g.lineTo(96 * u, -20 * u); g.lineTo(124 * u, 0); g.lineTo(96 * u, 20 * u); g.lineTo(0, 20 * u); g.closePath(); g.fillStyle = vgrad(g, -20 * u, 20 * u, [[0, C.redHi], [1, C.redLo]]); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
      g.strokeStyle = C.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(5 * u, -14 * u); g.lineTo(94 * u, -14 * u); g.lineTo(114 * u, 0); g.lineTo(94 * u, 14 * u); g.lineTo(5 * u, 14 * u); g.closePath(); g.stroke();
      g.fillStyle = C.goldHi; g.font = `${Math.round(24 * u)}px "Berkshire Swash", serif`; g.textBaseline = 'middle'; g.fillText('Isby', 14 * u, 2 * u); g.restore();
      g.fillStyle = C.snow; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.ellipse(px, py + 2 * u, 70 * u, 16 * u, 0, 0, TAU); g.fill(); g.stroke(); }
    return;
  }
  if (n === 4) { // a lone sleigh in a shed under cloth
    if (layer === 'back') { g.fillStyle = vgrad(g, 0, H, [[0, '#1c1420'], [1, '#0A070C']]); g.fillRect(0, 0, W, H); return; }
    for (let x = 0; x < W; x += 70 * u) { g.fillStyle = x % 140 === 0 ? '#231a27' : '#1a141c'; g.fillRect(x, 0, 70 * u + 1, A); g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x + 6, 0, 4, A); g.strokeStyle = '#0A070C'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, A); g.stroke(); }
    woodGrain(g, 0, 0, W, A, 4);
    g.fillStyle = vgrad(g, A * 0.7, H, [[0, '#26191F'], [1, '#0A070C']]); g.fillRect(0, A * 0.7, W, H - A * 0.7);
    // a high window: one blue shaft
    g.fillStyle = 'rgba(127,180,214,.2)'; g.beginPath(); g.moveTo(W * 0.1, 0); g.lineTo(W * 0.24, 0); g.lineTo(W * 0.62, A * 0.78); g.lineTo(W * 0.4, A * 0.78); g.closePath(); g.fill();
    lacquer(g, W * 0.1, A * 0.05, W * 0.14, A * 0.16, 12, LACQ); g.fillStyle = C.nightHi; rrect(g, W * 0.105, A * 0.07, W * 0.13, A * 0.12, 8); g.fill();
    const cx = W * 0.5, cy = A * 0.74; sleighShape(g, cx, cy, 1.5 * u);
    // the cloth: a heavy blue-grey sheet over the whole sleigh
    g.fillStyle = vgrad(g, cy - 140 * u, cy + 20 * u, [[0, '#5E7C93'], [1, '#3b5063']]); g.strokeStyle = C.ink; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(cx - 200 * u, cy + 30 * u); g.quadraticCurveTo(cx - 190 * u, cy - 60 * u, cx - 110 * u, cy - 80 * u); g.quadraticCurveTo(cx - 20 * u, cy - 130 * u, cx + 120 * u, cy - 90 * u); g.quadraticCurveTo(cx + 200 * u, cy - 70 * u, cx + 210 * u, cy + 30 * u); for (let i = 0; i < 9; i += 1) g.lineTo(cx + (210 - i * 52) * u, cy + (30 + (i % 2) * 16) * u); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; for (let i = 0; i < 5; i += 1) { g.beginPath(); g.moveTo(cx - 150 * u + i * 70 * u, cy - 60 * u); g.quadraticCurveTo(cx - 140 * u + i * 70 * u, cy - 10 * u, cx - 160 * u + i * 70 * u, cy + 24 * u); g.stroke(); }
    g.fillStyle = C.red; g.beginPath(); g.arc(cx + 150 * u, cy - 80 * u, 9 * u, 0, TAU); g.fill(); g.stroke();
    glow(g, W * 0.82, A * 0.32, 160 * u, '246,215,122', 0.25); lantern(g, W * 0.82, A * 0.2, 1.4 * u, true);
    return;
  }
  // 5: six lanterns hang from a carved beam, the first one lit, over the village and the ice
  const hy = A * 0.66;
  if (layer === 'back') { sky(g, 0, 0, W, hy + 20, { stars: 200, seed: 15, top: '#050a18', mid: '#0d1d3c', low: '#16305A' }); iceFill(g, 0, W, hy, H); return; }
  pines(g, 0, W, hy - 2, 50 * u, 90 * u, '#16305A', '#2A4F86', 20 * u, 12 * u, 6);
  farVillage(g, W * 0.04, W * 0.96, hy - 2, u * 1.2, 5);
  snowGround(g, 0, W, hy, H - hy, 5);
  // the beam: red lacquer with a gold keyline and a painted flower at each end
  const by = Math.max(100, A * 0.17), bh = 30 * u; lacquer(g, -10, by, W + 20, bh, 8, REDL, { line: 3.4, sheen: 0.3 });
  g.strokeStyle = C.gold; g.lineWidth = 2.4; g.beginPath(); g.moveTo(10, by + bh / 2); g.lineTo(W - 10, by + bh / 2); g.stroke();
  for (let i = 0; i < 6; i += 1) { const t = (i + 0.7) / 6.6; const x = W * t; rosette(g, x, by + bh / 2, bh * 0.34, C.cream, C.sky, C.gold); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(x, by + bh); g.lineTo(x, by + bh + (46 + (i % 2) * 22) * u); g.stroke(); lantern(g, x, by + bh + (74 + (i % 2) * 22) * u, 1.5 * u, i === 0); }
  grain(g, 0, 0, W, H, 0.05);
}

// ---------------------------------------------------------------------------------------------- the yard
const YARD_SKY = { 1: 'evening', 2: 'night', 3: 'deep', 4: 'aurora', 5: 'dawn', 6: 'noon' };
function yard(g, W, H, layer, night, A) {
  const u = unit(W, H); const port = H > W;
  const hy = land(g, W, H, A, layer, { sky: YARD_SKY[night], horizon: port ? 0.62 : 0.5, moon: [2, 3, 4].includes(night), moonX: W * (night === 3 ? 0.6 : 0.7), moonY: A < 650 ? 128 : Math.max(A * 0.17, 192), seed: 30 + night, farLights: night === 6 ? 4 : 0 });
  if (layer === 'back') return;
  nearPines(g, W, hy + 60 * u, u, 20 + night);
  // the workshop wall at the left with its lit windows and the door
  const hx = port ? W * 0.22 : W * 0.14; house(g, hx, hy + 50 * u, 300 * u, 230 * u, { smoke: true });
  // fence
  g.strokeStyle = C.ink; g.lineWidth = 3; g.fillStyle = '#2C2230';
  for (let x = W * 0.02; x < W; x += 40 * u) { if (x > hx - 160 * u && x < hx + 160 * u) continue; g.fillRect(x, hy + 36 * u, 8 * u, 34 * u); g.strokeRect(x, hy + 36 * u, 8 * u, 34 * u); }
  g.beginPath(); g.moveTo(0, hy + 48 * u); g.lineTo(W, hy + 48 * u); g.moveTo(0, hy + 60 * u); g.lineTo(W, hy + 60 * u); g.stroke();
  snowGround(g, 0, W, hy + 74 * u, H, 40 + night);
  lanternPost(g, W * (port ? 0.95 : 0.94), hy + 150 * u, u);
  footprints(g, W * 0.28, hy + 150 * u, 7, 26 * u, 3 * u);
  grain(g, 0, 0, W, H, 0.06);
}

// ------------------------------------------------------------------------------------------------ ending
function ending(n, g, W, H, layer, A) {
  const u = unit(W, H);
  if (n === 1) { // the ice at blue noon under a huge aurora
    const hy = A * 0.58;
    if (layer === 'back') { sky(g, 0, 0, W, hy + 20, { top: '#16305A', mid: '#4C86B3', low: '#f0b894', stars: 40, seed: 3 }); iceFill(g, 0, W, hy, H); return; }
    pines(g, 0, W, hy + 6, 40 * u, 80 * u, '#3C6E9A', '#6fa0c8', 18 * u, 12 * u, 5);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; const r = rng(7); for (let i = 0; i < 14; i += 1) { const x = r() * W, y = hy + 20 * u + r() * (H - hy - 40 * u); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80 * u, y + (r() - 0.5) * 30 * u); g.stroke(); }
    return;
  }
  if (n === 2) { // the far shore with lanterns
    const hy = A * 0.55;
    if (layer === 'back') { sky(g, 0, 0, W, hy + 20, { top: '#0b1530', mid: '#2a3f78', low: '#9fb0d0', stars: 70 }); iceFill(g, 0, W, hy, H); return; }
    pines(g, 0, W, hy + 4, 60 * u, 120 * u, '#16305A', '#2A4F86', 22 * u, 14 * u, 6);
    snowGround(g, 0, W, hy + 40 * u, H, 12);
    for (let i = 0; i < 9; i += 1) { const x = W * (0.06 + i * 0.11); const y = hy + (70 + (i % 3) * 22) * u; g.fillStyle = C.ink; g.fillRect(x - 2 * u, y - 46 * u, 4 * u, 46 * u); lantern(g, x, y - 36 * u, 0.9 * u, true); }
    nearPines(g, W, hy + 90 * u, u, 3);
    return;
  }
  if (n === 3) { // the children carrying parcels by the shore
    const hy = A * 0.58;
    if (layer === 'back') { sky(g, 0, 0, W, hy + 20, SKIES.noon && { top: '#16305A', mid: '#4C86B3', low: '#f0b894', stars: 30 }); iceFill(g, 0, W, hy, H); return; }
    pines(g, 0, W, hy + 4, 60 * u, 120 * u, '#3C6E9A', '#6fa0c8', 22 * u, 14 * u, 7);
    snowGround(g, 0, W, hy + 30 * u, H, 4);
    for (let i = 0; i < 6; i += 1) lantern(g, W * (0.06 + i * 0.17), hy + 40 * u, 0.9 * u, true);
    return;
  }
  if (n === 4) return paintInterior(g, W, H, layer, 6, { props: true, lamp: false });
  // 5: a lit window across the ice and a child opening a parcel
  const hy = A * 0.5;
  if (layer === 'back') { sky(g, 0, 0, W, hy + 20, { stars: 200, seed: 33 }); iceFill(g, 0, W, hy, H); return; }
  pines(g, 0, W, hy + 4, 30 * u, 70 * u, '#0d1d3c', '#16305A', 16 * u, 10 * u, 9);
  house(g, W * 0.5, hy + 60 * u, 190 * u, 150 * u, { smoke: true });
  // a lit window, big, with a child at the sill
  lacquer(g, W * 0.32, A * 0.62, W * 0.36, A * 0.3, 20, LACQ);
  g.fillStyle = C.goldHi; rrect(g, W * 0.34, A * 0.66, W * 0.32, A * 0.22, 14); g.fill(); glow(g, W * 0.5, A * 0.78, W * 0.3, '246,215,122', 0.4);
  // a child at the sill, opening a red parcel
  const cx = W * 0.5, cy = A * 0.8;
  g.fillStyle = '#3a1f1a'; g.beginPath(); g.ellipse(cx, cy - 34 * u, 24 * u, 26 * u, 0, 0, TAU); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke();
  g.fillStyle = C.skin; g.beginPath(); g.ellipse(cx, cy - 28 * u, 18 * u, 20 * u, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = C.ink; g.beginPath(); g.arc(cx - 7 * u, cy - 30 * u, 2.4 * u, 0, TAU); g.arc(cx + 7 * u, cy - 30 * u, 2.4 * u, 0, TAU); g.fill();
  g.strokeStyle = C.red; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy - 22 * u, 6 * u, 0.2, Math.PI - 0.2); g.stroke();
  g.fillStyle = C.sky; g.beginPath(); g.ellipse(cx, cy + 30 * u, 44 * u, 34 * u, 0, Math.PI, 0); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke();
  g.fillStyle = C.red; rrect(g, cx - 34 * u, cy + 8 * u, 68 * u, 40 * u, 6); g.fill(); g.stroke(); g.fillStyle = C.cream; g.fillRect(cx - 4 * u, cy + 8 * u, 8 * u, 40 * u);
  g.strokeStyle = C.goldHi; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy + 8 * u); g.quadraticCurveTo(cx - 24 * u, cy - 16 * u, cx - 14 * u, cy + 6 * u); g.moveTo(cx, cy + 8 * u); g.quadraticCurveTo(cx + 24 * u, cy - 16 * u, cx + 14 * u, cy + 6 * u); g.stroke();
}

// ---------------------------------------------------------------------------------------------- the hub
function hub(g, W, H, layer, night, A) {
  paintInterior(g, W, H, layer, night || 6, { props: false, lamp: false });

}

/** Paint picture `key` (see story.js) into W x H. */
export function paintPicture(key, g, W, H, layer, { A = H, night = 1 } = {}) {
  g.save();
  if (key === 'title') title(g, W, H, layer);
  else if (/^pr[1-5]$/.test(key)) prologue(Number(key[2]), g, W, H, layer, A);
  else if (/^open[1-6]$/.test(key)) paintInterior(g, W, H, layer, Number(key[4]), { props: true, lamp: false, place: true });
  else if (key === 'letter') paintInterior(g, W, H, layer, night, { props: true, lamp: false, place: true });
  else if (/^yard[1-6]$/.test(key)) yard(g, W, H, layer, Number(key[4]), A);
  else if (/^end[1-5]$/.test(key)) ending(Number(key[3]), g, W, H, layer, A);
  else if (key === 'hub') hub(g, W, H, layer, night, A);
  else if (key === 'run') paintInterior(g, W, H, layer, night, { props: true, lamp: false });
  else title(g, W, H, layer);
  g.restore();
}
export const LIVE_OF = (key) => {
  if (key === 'title') return { aurora: true, snow: 40, top: 360, alphaK: 1 };
  if (key === 'pr1') return { aurora: true, snow: 24, top: 340 };
  if (key === 'open4' || key === 'open6' || key === 'yard4' || key === 'yard6' || key === 'end1' || key === 'end2') return { aurora: true, snow: key.startsWith('yard') ? 30 : 0, top: 360 };
  if (key === 'open5') return { aurora: false, snow: 110 };
  if (/^(open1|open3|yard[1235]|pr[13])$/.test(key)) return { aurora: false, snow: 36 };
  return null;
};
void hexA;

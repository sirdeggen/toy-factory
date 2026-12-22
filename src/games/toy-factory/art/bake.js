// Baking and the live layer (DESIGN.md 6.3). A scene's static layers are painted once per size into canvases; the live
// canvas (aurora and snow) runs at quarter resolution, pauses when hidden and stands still under reduced motion.
import { aurora } from './paint.js';

export const dprFor = () => Math.min(globalThis.devicePixelRatio || 1, 2);
export const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Paint `fn(g, W, H)` into a canvas element sized to its box, at the device ratio (capped at 2). */
export function paintCanvas(doc, canvas, W, H, fn, dpr = dprFor()) {
  canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
  canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t0 = performance.now();
  fn(g, W, H);
  return performance.now() - t0;
}

/**
 * The live canvas: drifting aurora ribbons across the top part and falling snow, drawn small and scaled up by CSS.
 * opts: { aurora: bool, snow: number of flakes, top: aurora region height in css px, seed }
 */
export function createLive(doc, canvas, opts = {}) {
  const k = 0.25;
  let W = 0, H = 0, raf = 0, last = 0, t0 = performance.now(), alive = true;
  const flakes = [];
  let seed = opts.seed || 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function size(w, h) {
    W = Math.max(8, Math.round(w * k)); H = Math.max(8, Math.round(h * k));
    canvas.width = W; canvas.height = H; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    flakes.length = 0; for (let i = 0; i < (opts.snow || 0); i += 1) flakes.push({ x: rnd() * W, y: rnd() * H, v: 0.5 + rnd() * 1.1, r: 0.6 + rnd() * 0.9, p: rnd() * 6 });
    draw(0);
  }
  function draw(dt) {
    const g = canvas.getContext('2d'); g.clearRect(0, 0, W, H);
    const still = reducedMotion();
    const ph = still ? 1 : ((performance.now() - t0) / 60000) * Math.PI * 2 * 2;
    if (opts.aurora) { g.save(); g.beginPath(); g.rect(0, 0, W, (opts.top || H) * k); g.clip(); aurora(g, 0, 0, W, (opts.top || H * 4) * k, ph, { alphaK: opts.alphaK ?? 1 }); g.restore(); }
    if (opts.snow && !still) {
      g.fillStyle = 'rgba(221,232,242,.9)';
      for (const f of flakes) { f.y += f.v * dt * 0.04; f.x += Math.sin(f.p + f.y * 0.05) * 0.12; if (f.y > H) { f.y = -2; f.x = rnd() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); }
    } else if (opts.snow) { g.fillStyle = 'rgba(221,232,242,.9)'; for (const f of flakes) { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); } }
  }
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (doc.hidden || reducedMotion()) { last = now; return; }
    if (now - last < 50) return;
    const dt = last ? now - last : 50; last = now;
    draw(dt);
  }
  raf = requestAnimationFrame(frame);
  return { size, stop() { alive = false; cancelAnimationFrame(raf); } };
}

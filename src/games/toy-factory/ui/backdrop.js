import { h } from './dom.js';
import { paintCanvas, createLive } from '../art/bake.js';

/**
 * The painted picture behind a scene: a back canvas, the live canvas (aurora, snow) and a fore canvas.
 * paint(g, W, H, layer) is called for 'back' and 'fore' on every (debounced) resize.
 * opts: { live: { aurora, snow, top }, fore: bool }
 */
export function backdrop(app, el, paint, { live = null, fore = true, onSize = null } = {}) {
  const { doc } = app;
  const back = h(doc, 'canvas', 'bg'); const liveC = h(doc, 'canvas', 'live'); const front = h(doc, 'canvas', 'fg');
  back.setAttribute('aria-hidden', 'true'); liveC.setAttribute('aria-hidden', 'true'); front.setAttribute('aria-hidden', 'true');
  el.prepend(back); if (live) el.insertBefore(liveC, back.nextSibling); if (fore) el.insertBefore(front, (live ? liveC : back).nextSibling);
  const lv = live ? createLive(doc, liveC, live) : null;
  let t = 0; let last = '';
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const k = `${W}x${H}`; if (k === last) return; last = k;
    paintCanvas(doc, back, W, H, (g) => paint(g, W, H, 'back'));
    if (fore) paintCanvas(doc, front, W, H, (g) => paint(g, W, H, 'fore'));
    lv?.size(W, H);
    onSize?.(W, H);
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, last ? 150 : 0); }) : null;
  ro?.observe(el);
  draw();
  return { redraw() { last = ''; draw(); }, destroy() { clearTimeout(t); ro?.disconnect(); lv?.stop(); } };
}

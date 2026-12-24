// A scroller that says so, and that a finger can move. Where more lies beyond an edge, that edge fades, so that nothing
// seems cut off. src/guards.js stops every touchmove on the page (so that nothing zooms or bounces), which also stops the
// browser from panning a scroller: so a scroller here is moved by its own drag, made of pointer events, and the touch
// action of everything in it is none (shapes/scroll.css). A drag that starts on a control of its own (a tile, a gear, a
// peg) belongs to that control; any other drag, on a button that acts on a click too, moves the scroller and the click that
// follows it is swallowed. A mouse wheel and the keys move it as the browser says.
const FADE = ['more-up', 'more-down', 'more-left', 'more-right'];
export const DRAG_SLOP = 8;

/** The scroll state of an element as the four "more beyond this edge" flags (pure, for the tests). */
export function edges({ scrollTop, scrollLeft, clientHeight, clientWidth, scrollHeight, scrollWidth }, slack = 2) {
  return { up: scrollTop > slack, down: scrollTop + clientHeight < scrollHeight - slack, left: scrollLeft > slack, right: scrollLeft + clientWidth < scrollWidth - slack };
}
/** Where a scroller goes when the finger that took it at `from` (scroll position `start`) is now at `now` (pure). */
export function dragTo(start, from, now, { maxX, maxY }) {
  const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
  return { left: clamp(start.left - (now.x - from.x), maxX), top: clamp(start.top - (now.y - from.y), maxY) };
}
export const NO_DRAG = '.tile, .ftile, .rod, .socket, .pegbtn, .trayslot, .swatch, [data-nodrag]';

export function markScroller(el) {
  el.classList.add('scroller');
  const sync = () => { const e = edges(el); FADE.forEach((c, i) => el.classList.toggle(c, [e.up, e.down, e.left, e.right][i])); };
  el.addEventListener('scroll', sync, { passive: true });
  let ro = null; let mo = null;
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(sync); ro.observe(el); }
  if (typeof MutationObserver === 'function') { mo = new MutationObserver(sync); mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
  // drag to scroll
  let d = null; let swallow = false;
  const room = () => ({ maxX: el.scrollWidth - el.clientWidth, maxY: el.scrollHeight - el.clientHeight });
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const r = room(); if (r.maxX < 3 && r.maxY < 3) return;
    if (e.target.closest?.(NO_DRAG) && el.contains(e.target.closest(NO_DRAG))) return;
    d = { id: e.pointerId, from: { x: e.clientX, y: e.clientY }, start: { left: el.scrollLeft, top: el.scrollTop }, moved: false };
  });
  el.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) { if (Math.hypot(e.clientX - d.from.x, e.clientY - d.from.y) < DRAG_SLOP) return; d.moved = true; try { el.setPointerCapture(e.pointerId); } catch { /* fake */ } }
    const p = dragTo(d.start, d.from, { x: e.clientX, y: e.clientY }, room()); el.scrollLeft = p.left; el.scrollTop = p.top;
  });
  const end = (e) => { if (!d || e.pointerId !== d.id) return; if (d.moved) { swallow = true; setTimeout(() => { swallow = false; }, 60); try { el.releasePointerCapture(e.pointerId); } catch { /* ok */ } } d = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
  sync();
  return { sync, stop() { ro?.disconnect(); mo?.disconnect(); el.removeEventListener('scroll', sync); } };
}

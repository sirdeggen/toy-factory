// A scroller that says so: where more lies beyond an edge, that edge fades, so that nothing seems cut off and a child
// knows to draw her finger over it. Everything reachable only by scrolling lives in one of these.
const FADE = ['more-up', 'more-down', 'more-left', 'more-right'];

/** The scroll state of an element as the four "more beyond this edge" flags (pure, for the tests). */
export function edges({ scrollTop, scrollLeft, clientHeight, clientWidth, scrollHeight, scrollWidth }, slack = 2) {
  return { up: scrollTop > slack, down: scrollTop + clientHeight < scrollHeight - slack, left: scrollLeft > slack, right: scrollLeft + clientWidth < scrollWidth - slack };
}

export function markScroller(el) {
  el.classList.add('scroller');
  const sync = () => { const e = edges(el); FADE.forEach((c, i) => el.classList.toggle(c, [e.up, e.down, e.left, e.right][i])); };
  el.addEventListener('scroll', sync, { passive: true });
  let ro = null; let mo = null;
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(sync); ro.observe(el); }
  if (typeof MutationObserver === 'function') { mo = new MutationObserver(sync); mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
  sync();
  return { sync, stop() { ro?.disconnect(); mo?.disconnect(); el.removeEventListener('scroll', sync); } };
}

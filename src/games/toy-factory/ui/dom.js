// Small DOM helpers. Everything DOM-facing takes its document as an argument so tests can pass fakes.
export const h = (doc, tag, cls = '', html = '', attrs = {}) => {
  const el = doc.createElement(tag);
  if (cls) el.className = cls;
  if (html) el.innerHTML = html;
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) el.setAttribute(k, v);
  return el;
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function centre(el) {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return null;
  return { x: Math.round(cx), y: Math.round(cy) };
}

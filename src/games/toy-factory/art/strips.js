// Pattern strips for the Wall and the parcel cards: a program drawn as a painted textile band of small tiles,
// and a finished gear plate drawn from its real geometry.
import { PAL as C } from './palette.js';
import { parse } from '../machine.js';
import { boardOf, byId } from '../puzzles.js';
import { teethOf, pegMap } from '../gears.js';

const PAINT = { r: C.redHi, b: C.sky, k: '#4a3a52' };
const LOOKC = { 'c=r': C.redHi, 'c=b': C.sky, 'c=k': '#4a3a52', 'c=.': '#E2C28F', 'k=H': C.gold, 'k=R': C.goldHi, 'k=D': C.cream, 'f=1': C.goldHi };
const box = (x, w, col, glyph = '') => `<rect x="${x}" y="2" width="${w}" height="26" rx="4" fill="${col}" stroke="${C.ink}" stroke-width="1.6"/>${glyph}`;
function atom(x, n) {
  switch (n.t) {
    case 'paint': return [22, box(x, 22, '#1A141C', `<circle cx="${x + 11}" cy="15" r="7" fill="${PAINT[n.v]}" stroke="${C.ink}" stroke-width="1.4"/>`)];
    case 'dab': return [22, box(x, 22, '#1A141C', `<circle cx="${x + 11}" cy="15" r="4.6" fill="${C.cream}"/>`)];
    case 'flower': return [22, box(x, 22, '#1A141C', `<circle cx="${x + 11}" cy="15" r="6" fill="${C.goldHi}" stroke="${C.ink}" stroke-width="1"/><circle cx="${x + 11}" cy="15" r="2.2" fill="${C.redHi}"/>`)];
    case 'cloth': return [22, box(x, 22, '#1A141C', `<path d="M${x + 4} 11 q4 -4 7 0 t7 0 v9 q-4 4 -7 0 t-7 0z" fill="${C.cream}"/>`)];
    case 'next': return [22, box(x, 22, '#1A141C', `<path d="M${x + 5} 15 h11 m-4 -4 l4 4 l-4 4" stroke="${C.goldHi}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)];
    default: return [22, box(x, 22, '#1A141C', `<rect x="${x + 8}" y="8" width="6" height="14" fill="${C.gold}"/>`)];
  }
}
function lay(list, x) {
  let out = ''; let cx = x;
  for (const n of list) {
    if (n.t === 'stop') continue;
    let w, s;
    if (n.t === 'rep' || n.t === 'end') {
      const [iw, inner] = lay(n.body, cx + 22); w = 22 + iw + 8;
      s = `<rect x="${cx}" y="0" width="${w}" height="30" rx="6" fill="${C.red}" stroke="${C.ink}" stroke-width="1.8"/><circle cx="${cx + 11}" cy="15" r="6" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.2"/>${n.t === 'rep' ? `<text x="${cx + 11}" y="18.5" text-anchor="middle" font-family="Berkshire Swash" font-size="9" fill="${C.ink}">${n.n}</text>` : `<path d="M${cx + 9} 20 V8 l7 3 l-7 3" fill="${C.goldHi}" stroke="${C.ink}" stroke-width="1"/>`}${inner}`;
    } else if (n.t === 'if') {
      const [yw, yin] = lay(n.yes, cx + 24); const [nw, nin] = lay(n.no, cx + 24 + yw + 10);
      w = 24 + yw + 10 + nw + 6;
      s = `<rect x="${cx}" y="0" width="${w}" height="30" rx="6" fill="#1A141C" stroke="${C.gold}" stroke-width="1.8"/><circle cx="${cx + 12}" cy="15" r="7.5" fill="${LOOKC[`${n.a}=${n.v}`] || '#3a3040'}" stroke="${C.ink}" stroke-width="1.4"/>${yin}<path d="M${cx + 24 + yw + 4} 4 v22" stroke="${C.gold}" stroke-width="1.2" stroke-dasharray="2 2"/>${nin}`;
    } else [w, s] = atom(cx, n);
    out += s; cx += w + 3;
  }
  return [Math.max(0, cx - x - 3), out];
}
/** A program as a textile band. Returns an SVG string whose viewBox fits the content. */
export function stripSvg(railText, { cls = '' } = {}) {
  let tree; try { tree = parse(railText); } catch { tree = []; }
  const [w, body] = lay(tree, 8);
  const W = Math.max(60, w + 16);
  return `<svg class="strip-svg ${cls}" viewBox="0 0 ${W} 40" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="1" y="1" width="${W - 2}" height="38" rx="6" fill="${C.cream}" stroke="${C.gold}" stroke-width="2"/><path d="M1 36 H${W - 1}" stroke="${C.sky}" stroke-width="2" stroke-dasharray="3 3"/><g transform="translate(0 4)">${body}</g></svg>`;
}
const FACE = { 1: C.goldHi, 2: C.sky, 3: C.redHi };
/** A finished gear plate: the real peg layout with the gears she placed. */
export function gearStripSvg(puzzleId, placed) {
  const p = byId(puzzleId); const b = p && boardOf(p);
  if (!b) return '';
  const pm = pegMap(b); const xs = Object.values(pm).map((q) => q[0]), ys = Object.values(pm).map((q) => q[1]);
  const x0 = Math.min(...xs) - 3, x1 = Math.max(...xs) + 3, y0 = Math.min(...ys) - 3, y1 = Math.max(...ys) + 3;
  const gears = [{ peg: b.driver.peg, r: b.driver.r, col: '#4a3a52' }, ...(b.fixed || []).map((f) => ({ ...f, col: '#4a3a52' })), ...Object.entries(placed || {}).map(([peg, r]) => ({ peg, r, col: FACE[r] }))];
  const g = gears.map((q) => { const [x, y] = pm[q.peg]; return `<circle cx="${x}" cy="${y}" r="${q.r}" fill="${q.col}" stroke="${C.ink}" stroke-width=".35"/><circle cx="${x}" cy="${y}" r="${q.r + 0.38}" fill="none" stroke="${C.ink}" stroke-width=".3" stroke-dasharray="${(2 * Math.PI * q.r) / teethOf(q.r) / 1.6} ${(2 * Math.PI * q.r) / teethOf(q.r) / 1.6}"/><circle cx="${x}" cy="${y}" r="${q.r * 0.22}" fill="${C.gold}"/>`; }).join('');
  return `<svg class="strip-svg gear" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="1" fill="#101a30"/>${Object.values(pm).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".25" fill="${C.gold}"/>`).join('')}${g}</svg>`;
}

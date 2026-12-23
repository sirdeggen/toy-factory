// Generators for everything she touches (DESIGN.md 6.3 to 6.8): plain strings in, SVG strings out.
// Fonts inside these strings (Berkshire Swash, Andika) are page fonts, so the strings are only ever used as
// inline SVG in the document, never as an image source.
import { PAL as C, TOY_FILL as FILL } from './palette.js';

// ---- shared gradients (one hidden svg; every symbol refers to them by id)
export function defs() {
  const g = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  return `<svg width="0" height="0" style="position:absolute"><defs>
    ${Object.entries(FILL).map(([k, v]) => g('g-' + k, ...v)).join('')}
    ${g('g-gold', C.goldHi, C.gold, C.goldLo)}
    ${g('g-cream', '#FFF8EA', C.cream, '#D8C9AA')}
    ${g('g-lacq', C.lacqHi, C.lacq, '#0A070C')}
    ${g('g-redl', C.redHi, C.red, C.redLo)}
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="sheen-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.18" /><feComposite in2="SourceGraphic" operator="in"/></filter>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${C.goldHi}" stop-opacity=".55"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient>
  </defs></svg>`;
}

const out = (parts, w = 7) => `<g fill="${C.ink}" stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${parts}</g>`;
const paint = (parts, fill) => `<g fill="${fill}" stroke="none">${parts}</g>`;

// ---- brush strokes: a tapered stroke along a quadratic or cubic path as a filled shape (rosemaling "C" scrolls)
export function brushPath(pts, w0, w1) {
  // pts = [[x,y],...] sampled polyline; returns outline polygon string with a rounded start drop and taper
  const n = pts.length; const L = []; const R = [];
  for (let i = 0; i < n; i += 1) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const t = i / (n - 1);
    const taper = Math.min(1, t * 6 + 0.35) * Math.min(1, (1 - t) * 5 + 0.1);
    const w = (w0 + (w1 - w0) * t) * taper / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  return 'M' + L.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'L' + R.reverse().map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
}
export function arc(cx, cy, r, a0, a1, steps = 14) {
  const pts = []; for (let i = 0; i <= steps; i += 1) { const a = a0 + (a1 - a0) * i / steps; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pts;
}
// a C-scroll: an arc that curls into a small spiral end
export function cScroll(cx, cy, r, rot, w, fill) {
  const pts = [...arc(cx, cy, r, 0.3, 4.3, 18), ...arc(cx + Math.cos(4.3) * r * 0.25, cy + Math.sin(4.3) * r * 0.25, r * 0.55, 4.3, 6.3, 8)];
  return `<path transform="rotate(${rot} ${cx} ${cy})" d="${brushPath(pts, w, w * 0.45)}" fill="${fill}"/>`;
}
// rosemaling rosette: five petals made of two C-scrolls each, a gold heart
export function rosette(cx, cy, s, petal = C.cream, rim = C.sky, heart = C.gold) {
  let g = '';
  for (let i = 0; i < 5; i += 1) {
    const a = (i * 72 - 90) * Math.PI / 180; const px = cx + Math.cos(a) * s * 0.52, py = cy + Math.sin(a) * s * 0.52;
    g += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${s * 0.3}" ry="${s * 0.42}" transform="rotate(${i * 72} ${px.toFixed(1)} ${py.toFixed(1)})" fill="${petal}" stroke="${C.ink}" stroke-width="${Math.max(1, s * 0.07)}"/>`;
    g += `<ellipse cx="${(px + Math.cos(a) * s * 0.05).toFixed(1)}" cy="${(py + Math.sin(a) * s * 0.05).toFixed(1)}" rx="${s * 0.12}" ry="${s * 0.22}" transform="rotate(${i * 72} ${px.toFixed(1)} ${py.toFixed(1)})" fill="${rim}" opacity=".9"/>`;
  }
  return g + `<circle cx="${cx}" cy="${cy}" r="${s * 0.26}" fill="${heart}" stroke="${C.ink}" stroke-width="${Math.max(1, s * 0.07)}"/><circle cx="${cx - s * 0.07}" cy="${cy - s * 0.08}" r="${s * 0.07}" fill="#fff" opacity=".7"/>`;
}
export const goldFlower = (cx, cy, s) => rosette(cx, cy, s, 'url(#g-gold)', C.goldHi, C.redHi);

const EMBLEM = {
  r: (x, y, s) => `<path d="M${x} ${y + s * 0.9} C${x - s * 1.3} ${y + s * 0.1} ${x - s * 0.7} ${y - s} ${x} ${y - s * 0.25} C${x + s * 0.7} ${y - s} ${x + s * 1.3} ${y + s * 0.1} ${x} ${y + s * 0.9}Z" fill="${C.cream}" opacity=".92"/>`,
  b: (x, y, s) => `<path d="M${x} ${y - s} C${x + s * 0.2} ${y - s * 0.3} ${x + s * 0.9} ${y + s * 0.1} ${x + s * 0.6} ${y + s * 0.65} C${x + s * 0.3} ${y + s * 1.1} ${x - s * 0.3} ${y + s * 1.1} ${x - s * 0.6} ${y + s * 0.65} C${x - s * 0.9} ${y + s * 0.1} ${x - s * 0.2} ${y - s * 0.3} ${x} ${y - s}Z" fill="${C.cream}" opacity=".92"/>`,
  k: (x, y, s) => `<path d="M${x + s * 0.5} ${y - s} A${s} ${s} 0 1 0 ${x + s * 0.5} ${y + s} A${s * 0.75} ${s * 0.75} 0 1 1 ${x + s * 0.5} ${y - s}Z" fill="${C.cream}" opacity=".92"/>`,
};
const dotAt = (x, y, r = 3.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.cream}" stroke="${C.ink}" stroke-width="1"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="#fff"/>`;
const gloss = (d, extra = '') => `<path d="${d}" fill="url(#sheen)" ${extra}/>`;

// ---- toys. viewBox 0 0 120 120, facing right.
const HORSE = `
  <rect x="22" y="50" width="68" height="38" rx="17"/>
  <rect x="76" y="22" width="22" height="56" rx="10" transform="rotate(20 87 50)"/>
  <rect x="90" y="12" width="30" height="20" rx="9.5" transform="rotate(24 105 22)"/>
  <path d="M95 18 L98 4 L106 15Z"/>
  <rect x="27" y="78" width="13" height="30" rx="6"/><rect x="46" y="80" width="13" height="28" rx="6"/>
  <rect x="64" y="80" width="13" height="28" rx="6"/><rect x="79" y="76" width="13" height="32" rx="6"/>
  <path d="M26 58 C8 52 2 74 11 94 C18 88 21 74 32 70Z"/>`;
const ROOSTER = `
  <ellipse cx="58" cy="74" rx="34" ry="28"/>
  <circle cx="86" cy="38" r="17"/>
  <path d="M30 70 C14 64 8 48 10 32 C24 38 34 50 42 62Z"/><path d="M28 78 C12 82 2 70 4 56 C18 58 28 66 36 72Z"/>
  <path d="M96 32 L116 40 L97 48Z"/>
  <circle cx="82" cy="16" r="6"/><circle cx="91" cy="14" r="6"/><circle cx="76" cy="21" r="5"/>
  <rect x="48" y="92" width="7" height="18" rx="3"/><rect x="66" y="92" width="7" height="18" rx="3"/>
  <path d="M36 112 H58 M60 112 H80" stroke-width="7"/>`;
const DOLL = `
  <path d="M60 6 C90 6 101 44 99 76 C97 100 80 114 60 114 C40 114 23 100 21 76 C19 44 30 6 60 6Z"/>`;

const SLOTS = {
  H: [[51, 59], [61, 59], [51, 68], [61, 68], [51, 77], [61, 77], [56, 63.5], [56, 72.5]],
  R: [[58, 82], [64, 85], [70, 85], [76, 82], [80, 76], [56, 74], [60, 68], [72, 66]],
  D: [[34, 98], [42, 104], [52, 107], [64, 107], [74, 104], [84, 98], [32, 88], [88, 88]],
};
const FLOWER_AT = { H: [32, 70, 12], R: [66, 75, 10], D: [60, 91, 11] };
const DOT_R = { H: 2.8, R: 2.6, D: 2.5 };
// the grain of raw pine, drawn only on a bare toy: long dark strokes along the body, so that it reads as unpainted wood
const GRAIN = (d) => `<g fill="none" stroke="#7A5230" stroke-width="1.5" stroke-linecap="round" opacity=".55">${d}</g>`;
const GRAIN_H = GRAIN('<path d="M26 62 C44 58 70 60 88 62 M26 72 C44 68 68 72 86 70 M30 82 C46 80 66 82 84 80"/><path d="M88 26 L94 62 M84 32 L90 58"/><path d="M30 96 V104 M50 96 V104 M68 96 V104 M83 96 V104"/>');
const GRAIN_R = GRAIN('<path d="M30 70 C44 62 70 62 88 72 M28 80 C44 72 72 74 86 84 M38 88 C50 84 70 86 80 92"/>');
const GRAIN_D = GRAIN('<path d="M34 22 C30 44 28 64 34 90 M46 14 C42 44 40 76 46 108 M74 14 C78 44 80 76 74 108 M86 22 C90 44 92 64 86 90"/>');
const SILHOUETTE = { H: HORSE, R: ROOSTER, D: DOLL };
const chalkFlower = (x, y, s) => `<g fill="none" stroke="${C.cream}" stroke-width="1.5" stroke-dasharray="2.4 2.4" stroke-linecap="round">${Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return `<circle cx="${(x + Math.cos(a) * s * 0.55).toFixed(1)}" cy="${(y + Math.sin(a) * s * 0.55).toFixed(1)}" r="${(s * 0.38).toFixed(1)}"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${(s * 0.24).toFixed(1)}"/></g>`;

/** A flower with a bite taken out of it: the chipped horse of night 4. */
const chippedFlower = (x, y, s, body) => `${goldFlower(x, y, s)}<path d="M${x + s * 0.2} ${y - s * 1.1} L${x + s * 1.3} ${y - s * 0.2} L${x + s * 0.5} ${y + s * 0.5} Z" fill="${body}" stroke="${C.ink}" stroke-width="1"/><circle cx="${x + s * 1.1}" cy="${y + s * 1.5}" r="1.8" fill="url(#g-gold)"/><circle cx="${x + s * 1.7}" cy="${y + s * 1.2}" r="1.3" fill="url(#g-gold)"/>`;

/**
 * A toy: { k: H|R|D, c: .|r|b|k, d: 0..8, f: 0|1 }. Options: ghost (the chalk picture of the Order), ring (a match),
 * want (a toy to compare with: faint chalk marks show only what is missing), chipped (the chipped flower).
 */
const MOTIF_AT = { H: [56, 54], R: [66, 63], D: [60, 79] };
/** The cosmetic motif the child chose at the Toy Bench (0 rose, 1 tulip, 2 leaf), drawn small on the saddle, wing or apron. */
function motifSvg(kind, m) {
  const [x, y] = MOTIF_AT[kind];
  if (m === 1) return `<g transform="translate(${x} ${y})"><path d="M-4 -4 C-4 3 4 3 4 -4 L2 -1 L0 -5 L-2 -1Z" fill="${C.redHi}" stroke="${C.ink}" stroke-width=".9" stroke-linejoin="round"/><path d="M0 2 V6" stroke="${C.skyLo}" stroke-width="1.4"/></g>`;
  if (m === 2) return `<g transform="translate(${x} ${y})"><path d="M-5 3 Q0 -7 5 -3 Q2 5 -5 3Z" fill="${C.skyLo}" stroke="${C.ink}" stroke-width=".9" stroke-linejoin="round"/><path d="M-4 2 L3 -2" stroke="${C.skyHi}" stroke-width=".8"/></g>`;
  return rosette(x, y, 4.6, C.cream, C.sky, C.redHi);
}

export function toySvg(t, size = 120, { ghost = false, ring = false, want = null, chipped = false } = {}) {
  const fill = t.c === '.' ? 'url(#g-.)' : `url(#g-${t.c})`;
  const parts = SILHOUETTE[t.k];
  let body = '';
  if (ghost) {
    // chalk on the dark card: a body that shows its colour (a black toy stays dark with a pale rim, it is never painted lavender),
    // a bright dashed outline, big ink-ringed dots, a big flower, and the colour as a solid swatch below
    const dark = t.c === 'k'; const tint = dark ? '#1A1222' : (FILL[t.c] || FILL['.'])[0];
    body += dark ? `<g fill="${tint}">${parts}</g><g fill="none" stroke="#9C8BC0" stroke-width="5" stroke-linejoin="round" opacity=".85">${parts}</g>` : `<g fill="#fff" opacity=".2">${parts}</g><g fill="${tint}" opacity=".85">${parts}</g>`;
    body += `<g fill="none" stroke="${C.cream}" stroke-width="2.8" stroke-dasharray="5 3.6" stroke-linejoin="round" stroke-linecap="round">${parts}</g>`;
    if (t.k === 'D') body += `<g fill="none" stroke="${C.cream}" stroke-width="2.2" stroke-dasharray="4 3" opacity=".85"><path d="M36 48 C36 28 84 28 84 48 C84 66 36 66 36 48Z"/></g>`;
    const gr = t.k === 'D' ? 5.2 : DOT_R[t.k] + 2;
    // a doll's dots stand in neat rows on its body (the toy's own dots run round the apron hem, which on a small ghost is a clump)
    const rowX = (n) => Array.from({ length: n }, (_, i) => 60 + (i - (n - 1) / 2) * 17);
    const dollDots = (d) => (d <= 4 ? rowX(d).map((x) => [x, 78]) : [...rowX(Math.ceil(d / 2)).map((x) => [x, 71]), ...rowX(Math.floor(d / 2)).map((x) => [x, 85])]);
    (t.k === 'D' ? dollDots(t.d) : SLOTS[t.k].slice(0, t.d)).forEach(([x, y]) => { body += `<circle cx="${x}" cy="${y}" r="${gr}" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/>`; });
    if (t.c !== '.') body += `<circle cx="60" cy="118" r="7" fill="${(FILL[t.c])[1]}" stroke="${C.cream}" stroke-width="2.6"/>`;
    if (t.f) { const [fx, fy, fs] = t.k === 'D' ? [60, 102, 11] : FLOWER_AT[t.k]; body += chalkFlower(fx, fy, fs * 1.3); }
    if (t.c !== '.') body += EMBLEM[t.c](...({ H: [78, 66, 5], R: [42, 70, 5], D: [60, 76, 3.4] }[t.k]));
    return `<svg width="${size}" height="${size}" viewBox="-4 -4 128 128"><ellipse cx="60" cy="112" rx="40" ry="6" fill="#000" opacity=".25"/>${body}</svg>`;
  }
  const bare = t.c === '.'; const mane = bare ? '#7A5230' : C.cream;
  const flowerAt = FLOWER_AT[t.k];
  const flower = t.f ? (chipped ? chippedFlower(...flowerAt, (FILL[t.c] || FILL['.'])[1]) : goldFlower(...flowerAt)) : '';
  const dots = SLOTS[t.k].slice(0, t.d).map(([x, y]) => dotAt(x, y, DOT_R[t.k])).join('');
  const motif = Number.isInteger(t.m) ? motifSvg(t.k, t.m) : '';
  const emblem = t.c !== '.' ? EMBLEM[t.c](...({ H: [78, 66, 5], R: [42, 70, 5], D: [60, 76, 3.4] }[t.k])) : '';
  if (t.k === 'H') {
    body = out(HORSE) + paint(HORSE, fill) + (bare ? GRAIN_H : '');
    body += gloss('M26 56 C30 48 70 48 86 52 C70 54 40 54 26 62Z');
    body += `<rect x="43" y="50" width="26" height="38" fill="${C.cream}" opacity=".95"/><rect x="43" y="50" width="26" height="38" fill="none" stroke="${C.gold}" stroke-width="2.4"/><rect x="47" y="54" width="18" height="30" fill="none" stroke="${C.sky}" stroke-width="1.4" stroke-dasharray="3 2"/>`;
    body += motif + dots + flower;
    body += `<path d="M78 40 q10 -2 18 -10" stroke="${C.gold}" stroke-width="2.4" fill="none"/><circle cx="106" cy="24" r="2.8" fill="${C.ink}"/><circle cx="105" cy="23" r=".9" fill="#fff"/>`;
    body += emblem;
    body += `<path d="M82 14 C72 8 66 16 70 22 C62 22 60 32 68 34 C60 38 62 48 70 48 C64 54 68 62 76 60 L84 54 L86 20Z" fill="${mane}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/><path d="M72 20 q4 -3 8 -1 M68 32 q4 -3 9 0 M69 46 q4 -3 8 0" stroke="${bare ? '#3E2814' : C.sky}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    body += `<path d="M93 30 L104 22 M98 34 L112 28" stroke="${C.gold}" stroke-width="2.2" fill="none"/>`;
  } else if (t.k === 'R') {
    body = out(ROOSTER) + paint(ROOSTER, fill) + (bare ? GRAIN_R : '');
    body += `<path d="M10 32 C24 38 34 50 42 62" stroke="${C.cream}" stroke-width="2" fill="none"/><path d="M4 56 C18 58 28 66 36 72" stroke="${C.cream}" stroke-width="2" fill="none"/>`;
    body += `<path d="M96 32 L116 40 L97 48Z" fill="url(#g-gold)"/><circle cx="82" cy="16" r="5" fill="${C.redHi}"/><circle cx="91" cy="14" r="5" fill="${C.redHi}"/><circle cx="76" cy="21" r="4" fill="${C.redHi}"/>`;
    body += `<path d="M52 78 C52 62 76 60 84 70 C80 90 56 92 52 78Z" fill="${C.cream}" opacity=".95" stroke="${C.gold}" stroke-width="2"/>`;
    body += motif + dots + flower + gloss('M34 60 C40 50 70 46 86 56 C66 56 46 60 34 70Z');
    body += `<circle cx="90" cy="34" r="2.8" fill="${C.ink}"/><circle cx="89" cy="33" r=".9" fill="#fff"/>` + emblem;
  } else {
    body = out(DOLL, 8) + paint(DOLL, fill) + (bare ? GRAIN_D : '');
    body += `<path d="M31 46 C30 14 90 14 89 46 C88 74 32 74 31 46Z" fill="${bare ? 'url(#g-redl)' : 'url(#g-gold)'}" stroke="${C.ink}" stroke-width="2.4"/>`;
    body += Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.08 + i * 0.105); return `<circle cx="${(60 + Math.cos(a) * 26).toFixed(1)}" cy="${(46 + Math.sin(a) * 26).toFixed(1)}" r="2.2" fill="${C.cream}" stroke="${C.ink}" stroke-width=".8"/>`; }).join('');
    body += `<path d="M36 48 C36 28 84 28 84 48 C84 66 36 66 36 48Z" fill="${C.skin}" stroke="${C.ink}" stroke-width="2.2"/>`;
    body += `<circle cx="50" cy="48" r="2.7" fill="${C.ink}"/><circle cx="70" cy="48" r="2.7" fill="${C.ink}"/><circle cx="49" cy="47" r=".9" fill="#fff"/><circle cx="69" cy="47" r=".9" fill="#fff"/><circle cx="44" cy="55" r="4.4" fill="${C.redHi}" opacity=".6"/><circle cx="76" cy="55" r="4.4" fill="${C.redHi}" opacity=".6"/><path d="M54 59 q6 4.6 12 0" stroke="${C.red}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    body += `<path d="M30 80 C42 70 78 70 90 80 C96 100 82 110 60 110 C38 110 24 100 30 80Z" fill="${C.cream}" stroke="${C.gold}" stroke-width="2.4"/>`;
    body += motif + dots + flower;
    body += `<path d="M28 40 C28 16 48 8 60 8 C44 20 36 40 36 74 C26 64 24 52 28 40Z" fill="#fff" opacity=".24"/>` + emblem;
  }
  let marks = '';
  if (want) {
    if (want.d > t.d) SLOTS[t.k].slice(t.d, want.d).forEach(([x, y]) => { marks += `<circle cx="${x}" cy="${y}" r="${DOT_R[t.k] + 0.4}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-dasharray="1.6 1.8" opacity=".9"/><circle cx="${x}" cy="${y}" r="${DOT_R[t.k]}" fill="none" stroke="${C.cream}" stroke-width="1" stroke-dasharray="1.6 1.8"/>`; });
    if (want.f && !t.f) marks += `<g opacity=".95">${chalkFlower(...FLOWER_AT[t.k])}</g>`;
    if (want.c !== t.c) marks += `<g fill="none" stroke="${(FILL[want.c] || FILL['.'])[0]}" stroke-width="3" stroke-dasharray="5 4" stroke-linejoin="round" opacity=".95">${parts}</g>`;
  }
  const ringSvg = ring ? `<ellipse cx="60" cy="114" rx="46" ry="7" fill="none" stroke="url(#g-gold)" stroke-width="4"/>` : '';
  return `<svg width="${size}" height="${size}" viewBox="-4 -4 128 128"><ellipse cx="60" cy="112" rx="40" ry="6" fill="#000" opacity=".35"/>${ringSvg}${body}${marks}</svg>`;
}

// ---- gears
export function gearSvg(teeth, r, { spin = 0, label = true, face = 'g-redl', inlay = true, tooth = 3.2 } = {}) {
  const R = r, ro = R + tooth, ri = R - tooth * 1.06; const pts = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = (i / teeth) * Math.PI * 2; const d = Math.PI / teeth;
    for (const [da, rr] of [[-0.62, ri], [-0.42, ro], [0.42, ro], [0.62, ri]]) pts.push([Math.cos(a + da * d * 2) * rr, Math.sin(a + da * d * 2) * rr]);
  }
  const path = 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
  const hub = R * 0.33; const spokes = [];
  for (let i = 0; i < 6; i += 1) {
    const a0 = (i / 6) * Math.PI * 2 + 0.18, a1 = ((i + 1) / 6) * Math.PI * 2 - 0.18; const r0 = hub + 3, r1 = R * 0.72;
    spokes.push(`M${Math.cos(a0) * r0} ${Math.sin(a0) * r0}L${Math.cos(a0 + 0.05) * r1} ${Math.sin(a0 + 0.05) * r1}A${r1} ${r1} 0 0 1 ${Math.cos(a1 - 0.05) * r1} ${Math.sin(a1 - 0.05) * r1}L${Math.cos(a1) * r0} ${Math.sin(a1) * r0}A${r0} ${r0} 0 0 0 ${Math.cos(a0) * r0} ${Math.sin(a0) * r0}Z`);
  }
  let g = `<g transform="rotate(${spin})"><path d="${path}" fill="${C.ink}" stroke="${C.ink}" stroke-width="${Math.max(3.4, tooth * 0.9)}" stroke-linejoin="round"/><path d="${path}" fill="url(#${face})"/>`;
  g += `<circle r="${R * 0.82}" fill="none" stroke="url(#g-gold)" stroke-width="1.6"/>`;
  g += spokes.map((d) => `<path d="${d}" fill="${C.ink}" opacity=".82"/>`).join('');
  if (inlay) for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; g += `<circle cx="${(Math.cos(a) * R * 0.77).toFixed(1)}" cy="${(Math.sin(a) * R * 0.77).toFixed(1)}" r="${Math.max(1.1, R * 0.045)}" fill="${C.cream}"/>`; }
  g += `<circle r="${hub}" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.6"/><path d="${path}" fill="url(#sheen-d)" transform="scale(.97)"/></g>`;
  if (label) g += `<text y="${R * 0.09 + 3}" text-anchor="middle" font-family="Berkshire Swash" font-size="${Math.max(14, R * 0.46)}" fill="${C.ink}">${teeth}</text>`;
  return g;
}


// ---- the Toy Bench's own furniture: a lacquered turntable under the toy, and the pots and brushes beside it
/** The turntable: a red lacquer disc seen from a little above, a gold ring, a ring of painted flowers, on a black plinth. */
export function turntableSvg() {
  const flowers = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.08 + i * 0.105); const x = 260 + Math.cos(a) * 196, y = 54 + Math.sin(a) * 30; return rosette(x, y, 11, C.cream, C.sky, i % 2 ? C.redHi : C.gold); }).join('');
  return `<svg viewBox="0 0 520 150" width="100%" aria-hidden="true" overflow="visible">
    <path d="M150 96 L370 96 L390 142 L130 142Z" fill="url(#g-lacq)" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M142 118 H378" stroke="url(#g-gold)" stroke-width="4"/><path d="M160 104 H360" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>
    <ellipse cx="260" cy="66" rx="246" ry="52" fill="${C.ink}"/><ellipse cx="260" cy="58" rx="240" ry="48" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="260" cy="58" rx="226" ry="40" fill="none" stroke="url(#g-gold)" stroke-width="3.4"/><ellipse cx="260" cy="58" rx="214" ry="34" fill="none" stroke="${C.cream}" stroke-width="2.4" stroke-dasharray="1 9" stroke-linecap="round"/>
    <ellipse cx="260" cy="52" rx="170" ry="26" fill="#000" opacity=".28"/>${flowers}
    <path d="M60 40 C130 22 250 20 340 26" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/></svg>`;
}
/** Three pots of paint (red, blue, black) and a jar of brushes. */
export function benchPropsSvg() {
  const pot = (x, col, hi) => `<g transform="translate(${x} 0)"><path d="M0 28 Q0 10 22 10 Q44 10 44 28 V50 Q44 60 22 60 Q0 60 0 50Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="3"/><ellipse cx="22" cy="14" rx="19" ry="7" fill="${col}" stroke="${C.ink}" stroke-width="2.4"/><ellipse cx="17" cy="12.5" rx="7" ry="2.4" fill="${hi}" opacity=".8"/><path d="M4 40 H40" stroke="${C.gold}" stroke-width="3"/></g>`;
  const brush = (x, rot, col) => `<g transform="translate(${x} 18) rotate(${rot})"><path d="M0 0 V-62" stroke="${C.ink}" stroke-width="9" stroke-linecap="round"/><path d="M0 0 V-62" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/><path d="M-5 -62 L0 -86 L5 -62Z" fill="${col}" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"/></g>`;
  return `<svg viewBox="0 0 250 100" width="100%" aria-hidden="true" overflow="visible">${pot(0, '#C23A34', '#FF9C8F')}${pot(50, '#3F7FB3', '#BFE0F0')}${pot(100, '#24192A', '#7a6a8a')}
    ${brush(196, -12, '#C23A34')}${brush(214, 8, '#3F7FB3')}<path d="M180 28 Q180 14 205 14 Q230 14 230 28 V62 Q230 70 205 70 Q180 70 180 62Z" fill="url(#g-b)" stroke="${C.ink}" stroke-width="3"/><path d="M184 44 H226" stroke="${C.gold}" stroke-width="3"/>
    <path d="M10 92 q12 -14 24 0 q12 -14 24 0 M120 94 q10 -12 22 0" fill="none" stroke="#C9A36B" stroke-width="4" stroke-linecap="round"/></svg>`;
}

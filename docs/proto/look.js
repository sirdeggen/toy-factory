// Generators for the look sheet. Plain strings in, SVG strings out; no dependencies.
export const C = {
  ink: '#0E0B0F', lacq: '#1A141C', lacqHi: '#2C2230',
  red: '#8E1B1F', redHi: '#C23A34', redLo: '#5C0F14',
  cream: '#F4EBD9', sky: '#7FB4D6', skyLo: '#4C86B3', skyHi: '#BFE0F0',
  gold: '#E2B04A', goldHi: '#F6D77A', goldLo: '#9A6A1E',
  night: '#0A1428', nightHi: '#16305A', pine: '#0F2A2A', pineHi: '#1F4A48', snow: '#DDE8F2',
  aurG: '#5CE6B0', aurV: '#9B7BE8', aurR: '#E86BA8', skin: '#F2D0B1',
};
const FILL = { '.': ['#E2C28F', '#C9A36B', '#9A7440'], r: [C.redHi, C.red, C.redLo], b: ['#78B4DE', '#3F7FB3', '#245482'], k: ['#5A4A66', '#24192A', '#0A070C'] };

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

export function toySvg(t, size = 120, { ghost = false, ring = false } = {}) {
  const [hi, mid, lo] = FILL[t.c] || FILL['.'];
  const fill = t.c === '.' ? 'url(#g-.)' : `url(#g-${t.c})`;
  let body = '', ink = '';
  if (t.k === 'H') {
    body = out(HORSE) + paint(HORSE, fill);
    body += gloss('M26 56 C30 48 70 48 86 52 C70 54 40 54 26 62Z');
    body += `<rect x="43" y="50" width="26" height="38" fill="${C.cream}" opacity=".95"/><rect x="43" y="50" width="26" height="38" fill="none" stroke="${C.gold}" stroke-width="2.4"/><rect x="47" y="54" width="18" height="30" fill="none" stroke="${C.sky}" stroke-width="1.4" stroke-dasharray="3 2"/>`;
    const slots = [[51, 59], [61, 59], [51, 68], [61, 68], [51, 77], [61, 77], [56, 63.5], [56, 72.5]];
    for (let i = 0; i < t.d; i += 1) body += dotAt(...slots[i], 2.8);
    if (t.f) body += goldFlower(32, 70, 12);
    body += `<path d="M78 40 q10 -2 18 -10" stroke="${C.gold}" stroke-width="2.4" fill="none"/><circle cx="106" cy="24" r="2.8" fill="${C.ink}"/><circle cx="105" cy="23" r=".9" fill="#fff"/>`;
    if (t.c !== '.') body += EMBLEM[t.c](78, 66, 5);
    body += `<path d="M82 14 C72 8 66 16 70 22 C62 22 60 32 68 34 C60 38 62 48 70 48 C64 54 68 62 76 60 L84 54 L86 20Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/><path d="M72 20 q4 -3 8 -1 M68 32 q4 -3 9 0 M69 46 q4 -3 8 0" stroke="${C.sky}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    body += `<path d="M93 30 L104 22 M98 34 L112 28" stroke="${C.gold}" stroke-width="2.2" fill="none"/>`;
  } else if (t.k === 'R') {
    body = out(ROOSTER) + paint(ROOSTER, fill);
    body += `<path d="M10 32 C24 38 34 50 42 62" stroke="${C.cream}" stroke-width="2" fill="none"/><path d="M4 56 C18 58 28 66 36 72" stroke="${C.cream}" stroke-width="2" fill="none"/>`;
    body += `<path d="M96 32 L116 40 L97 48Z" fill="url(#g-gold)"/><circle cx="82" cy="16" r="5" fill="${C.redHi}"/><circle cx="91" cy="14" r="5" fill="${C.redHi}"/><circle cx="76" cy="21" r="4" fill="${C.redHi}"/>`;
    body += `<path d="M52 78 C52 62 76 60 84 70 C80 90 56 92 52 78Z" fill="${C.cream}" opacity=".95" stroke="${C.gold}" stroke-width="2"/>`;
    const slots = [[58, 82], [64, 85], [70, 85], [76, 82], [80, 76], [56, 74], [60, 68], [72, 66]];
    for (let i = 0; i < t.d; i += 1) body += dotAt(...slots[i], 2.6);
    if (t.f) body += goldFlower(66, 75, 10);
    body += gloss('M34 60 C40 50 70 46 86 56 C66 56 46 60 34 70Z');
    body += `<circle cx="90" cy="34" r="2.8" fill="${C.ink}"/><circle cx="89" cy="33" r=".9" fill="#fff"/>`;
    if (t.c !== '.') body += EMBLEM[t.c](42, 70, 5);
  } else {
    body = out(DOLL, 8) + paint(DOLL, fill);
    body += `<path d="M31 46 C30 14 90 14 89 46 C88 74 32 74 31 46Z" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2.4"/>`;
    body += Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.08 + i * 0.105); return `<circle cx="${(60 + Math.cos(a) * 26).toFixed(1)}" cy="${(46 + Math.sin(a) * 26).toFixed(1)}" r="2.2" fill="${C.cream}" stroke="${C.ink}" stroke-width=".8"/>`; }).join('');
    body += `<path d="M36 48 C36 28 84 28 84 48 C84 66 36 66 36 48Z" fill="${C.skin}" stroke="${C.ink}" stroke-width="2.2"/>`;
    body += `<circle cx="50" cy="48" r="2.7" fill="${C.ink}"/><circle cx="70" cy="48" r="2.7" fill="${C.ink}"/><circle cx="49" cy="47" r=".9" fill="#fff"/><circle cx="69" cy="47" r=".9" fill="#fff"/><circle cx="44" cy="55" r="4.4" fill="${C.redHi}" opacity=".6"/><circle cx="76" cy="55" r="4.4" fill="${C.redHi}" opacity=".6"/><path d="M54 59 q6 4.6 12 0" stroke="${C.red}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    body += `<path d="M30 80 C42 70 78 70 90 80 C96 100 82 110 60 110 C38 110 24 100 30 80Z" fill="${C.cream}" stroke="${C.gold}" stroke-width="2.4"/>`;
    const slots = [[34, 98], [42, 104], [52, 107], [64, 107], [74, 104], [84, 98], [32, 88], [88, 88]];
    for (let i = 0; i < t.d; i += 1) body += dotAt(...slots[i], 2.5);
    if (t.f) body += goldFlower(60, 91, 11);
    body += `<path d="M28 40 C28 16 48 8 60 8 C44 20 36 40 36 74 C26 64 24 52 28 40Z" fill="#fff" opacity=".24"/>`;
    if (t.c !== '.') body += EMBLEM[t.c](60, 76, 3.4);
  }
  const wrap = ghost ? 'opacity=".42"' : '';
  const ringSvg = ring ? `<ellipse cx="60" cy="114" rx="46" ry="7" fill="none" stroke="url(#g-gold)" stroke-width="4"/>` : '';
  return `<svg width="${size}" height="${size}" viewBox="-4 -4 128 128" ${wrap}><ellipse cx="60" cy="112" rx="40" ry="6" fill="#000" opacity=".35"/>${ringSvg}${body}</svg>`;
}

// ---- gears
export function gearSvg(teeth, r, { spin = 0, label = true, face = 'g-redl', inlay = true } = {}) {
  const R = r, ro = R + 3.2, ri = R - 3.4; const pts = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = (i / teeth) * Math.PI * 2; const d = Math.PI / teeth;
    for (const [da, rr] of [[-0.62, ri], [-0.42, ro], [0.42, ro], [0.62, ri]]) pts.push([Math.cos(a + da * d * 2) * rr, Math.sin(a + da * d * 2) * rr]);
  }
  const path = 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
  const hub = R * 0.26; const spokes = [];
  for (let i = 0; i < 6; i += 1) {
    const a0 = (i / 6) * Math.PI * 2 + 0.18, a1 = ((i + 1) / 6) * Math.PI * 2 - 0.18; const r0 = hub + 3, r1 = R * 0.72;
    spokes.push(`M${Math.cos(a0) * r0} ${Math.sin(a0) * r0}L${Math.cos(a0 + 0.05) * r1} ${Math.sin(a0 + 0.05) * r1}A${r1} ${r1} 0 0 1 ${Math.cos(a1 - 0.05) * r1} ${Math.sin(a1 - 0.05) * r1}L${Math.cos(a1) * r0} ${Math.sin(a1) * r0}A${r0} ${r0} 0 0 0 ${Math.cos(a0) * r0} ${Math.sin(a0) * r0}Z`);
  }
  let g = `<g transform="rotate(${spin})"><path d="${path}" fill="${C.ink}" stroke="${C.ink}" stroke-width="3.4" stroke-linejoin="round"/><path d="${path}" fill="url(#${face})"/>`;
  g += `<circle r="${R * 0.82}" fill="none" stroke="url(#g-gold)" stroke-width="1.6"/>`;
  g += spokes.map((d) => `<path d="${d}" fill="${C.ink}" opacity=".82"/>`).join('');
  if (inlay) for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; g += `<circle cx="${(Math.cos(a) * R * 0.77).toFixed(1)}" cy="${(Math.sin(a) * R * 0.77).toFixed(1)}" r="${Math.max(1.1, R * 0.045)}" fill="${C.cream}"/>`; }
  g += `<circle r="${hub}" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.6"/><path d="${path}" fill="url(#sheen-d)" transform="scale(.97)"/></g>`;
  if (label) g += `<text y="${R * 0.09 + 3}" text-anchor="middle" font-family="Berkshire Swash" font-size="${Math.max(11, R * 0.34)}" fill="${C.ink}">${teeth}</text>`;
  return g;
}

// ---- tiles: door plates. 76 x 92. icon drawn in a 60 x 52 box.
export const plate = (w, h, body, { fill = 'g-lacq', edge = C.gold } = {}) => {
  const c = 12, n = 8;
  const d = `M${c} 0 H${w / 2 - n * 2} L${w / 2 - n} ${n * 0.8} H${w / 2 + n} L${w / 2 + n * 2} 0 H${w - c} L${w} ${c} V${h - 6} Q${w} ${h} ${w - 6} ${h} H6 Q0 ${h} 0 ${h - 6} V${c}Z`;
  return `<path d="${d}" fill="${C.ink}" transform="translate(0 4)" opacity=".55"/><path d="${d}" fill="url(#${fill})" stroke="${C.ink}" stroke-width="2"/>
  <path d="${d}" transform="translate(4 4) scale(${(w - 8) / w} ${(h - 8) / h})" fill="none" stroke="${edge}" stroke-width="1.6"/>
  <path d="M${c} 2 H${w - c} L${w - 2} ${c} V${h * 0.38} H2 V${c}Z" fill="url(#sheen-d)"/>${body}`;
};
const ICON = {
  paint: (col) => `<g transform="translate(38 26) rotate(-28)"><rect x="-4" y="-26" width="8" height="22" rx="3" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.6"/><rect x="-5" y="-6" width="10" height="9" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.4"/><path d="M-5 3 C-6 14 0 20 0 20 C0 20 6 14 5 3Z" fill="${col}" stroke="${C.ink}" stroke-width="1.6"/></g><ellipse cx="22" cy="46" rx="14" ry="5" fill="${col}" stroke="${C.ink}" stroke-width="1.6"/>`,
  dab: () => `<rect x="35" y="8" width="5" height="30" rx="2" transform="rotate(20 37 22)" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.4"/><circle cx="26" cy="38" r="9" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><circle cx="23" cy="35" r="2.6" fill="#fff"/>`,
  flower: () => goldFlower(30, 28, 22),
  next: () => `<g transform="translate(26 28)"><circle r="14" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/><circle r="5" fill="${C.ink}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-2.5" y="-18.5" width="5" height="6" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.2" transform="rotate(${i * 45})"/>`).join('')}</g><path d="M40 44 H56 M50 38 L57 44 L50 50" stroke="${C.cream}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  cloth: () => `<path d="M8 22 C20 12 40 32 54 20 L54 40 C40 52 20 32 8 42Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><path d="M14 30 C24 26 36 38 48 30" stroke="${C.sky}" stroke-width="2.4" fill="none"/>`,
};
export function tileSvg(code, w = 76, h = 92) {
  const word = { Pr: 'Red', Pb: 'Blue', Pk: 'Black', d: 'Dab', f: 'Flower', n: 'Next', c: 'Cloth' }[code];
  const col = { Pr: C.redHi, Pb: C.sky, Pk: '#3A2F40' }[code];
  const icon = code[0] === 'P' ? ICON.paint(col) : ICON[{ d: 'dab', f: 'flower', n: 'next', c: 'cloth' }[code]]();
  return `<svg width="${w}" height="${h + 6}" viewBox="0 0 ${w} ${h + 6}">${plate(w, h, `<g transform="translate(8 10)">${icon}</g><text x="${w / 2}" y="${h - 10}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="14" fill="${C.cream}">${word}</text>`)}</svg>`;
}
export function repeatSvg(w = 150, h = 96, n = 4) {
  const beads = Array.from({ length: 8 }, (_, i) => `<circle cx="${22 + i * 15}" cy="18" r="6" fill="${i < n ? 'url(#g-gold)' : '#3A3040'}" stroke="${C.ink}" stroke-width="1.4"/>`).join('');
  return `<svg width="${w}" height="${h + 6}" viewBox="0 0 ${w} ${h + 6}">${plate(w, h, `<path d="M12 18 H${w - 12}" stroke="${C.gold}" stroke-width="1.6"/>${beads}<rect x="10" y="32" width="${w - 20}" height="${h - 42}" rx="12" fill="#0A070C" stroke="${C.gold}" stroke-width="1.4"/><text x="${w / 2}" y="${h - 14}" text-anchor="middle" font-family="Berkshire Swash" font-size="30" fill="${C.goldHi}">${n}</text>`, { fill: 'g-redl' })}</svg>`;
}

// ---- carved frame (nine-slice made by drawing): symmetrical, gold keyline, red bead, corner scrolls
export function frameSvg(w, h) {
  const rr = 22;
  const rect = (i, r) => `M${i + r} ${i} H${w - i - r} A${r} ${r} 0 0 1 ${w - i} ${i + r} V${h - i - r} A${r} ${r} 0 0 1 ${w - i - r} ${h - i} H${i + r} A${r} ${r} 0 0 1 ${i} ${h - i - r} V${i + r} A${r} ${r} 0 0 1 ${i + r} ${i}Z`;
  const corner = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><g stroke="${C.ink}" stroke-width="1.4">${cScroll(20, 20, 11, 215, 5, C.cream)}${cScroll(20, 20, 6.5, 35, 3.4, C.sky)}</g><circle cx="9" cy="9" r="3" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1"/></g>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${rect(0, rr)}" fill="url(#g-lacq)" stroke="${C.ink}" stroke-width="3"/>
   <path d="${rect(5, rr - 4)}" fill="none" stroke="${C.gold}" stroke-width="1.8"/><path d="${rect(11, rr - 8)}" fill="none" stroke="${C.red}" stroke-width="6"/><path d="${rect(11, rr - 8)}" fill="none" stroke="${C.redHi}" stroke-width="1.6" opacity=".7" transform="translate(0 -1.6)"/>
   <path d="${rect(18, rr - 12)}" fill="none" stroke="${C.gold}" stroke-width="1.2"/>
   <path d="M${w / 2 - 22} 0 L${w / 2} 14 L${w / 2 + 22} 0Z" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/>${corner(4, 4, 1, 1)}${corner(w - 4, 4, -1, 1)}${corner(4, h - 4, 1, -1)}${corner(w - 4, h - 4, -1, -1)}</svg>`;
}
export function buttonSvg(label, w = 220, h = 84, primary = true) {
  return `<svg width="${w}" height="${h + 6}" viewBox="0 0 ${w} ${h + 6}">${plate(w, h, `<text x="${w / 2}" y="${h / 2 + 10}" text-anchor="middle" font-family="Berkshire Swash" font-size="30" fill="${C.goldHi}" stroke="${C.ink}" stroke-width="3" paint-order="stroke">${label}</text>`, { fill: primary ? 'g-redl' : 'g-lacq' })}</svg>`;
}

// ---- people (bust): flat, keyline, round cheeks, a little lacquer gloss
const face = (cx, cy, w = 34, h = 38) => `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${C.skin}" stroke="${C.ink}" stroke-width="2.4"/><ellipse cx="${cx - w * 0.28}" cy="${cy + h * 0.14}" rx="${w * 0.12}" ry="${h * 0.09}" fill="${C.redHi}" opacity=".55"/><ellipse cx="${cx + w * 0.28}" cy="${cy + h * 0.14}" rx="${w * 0.12}" ry="${h * 0.09}" fill="${C.redHi}" opacity=".55"/>`;
const eyes = (cx, cy, d = 10, mood = 'glad') => `<g><ellipse cx="${cx - d}" cy="${cy}" rx="2.7" ry="${mood === 'glad' ? 3.2 : 3.6}" fill="${C.ink}"/><ellipse cx="${cx + d}" cy="${cy}" rx="2.7" ry="${mood === 'glad' ? 3.2 : 3.6}" fill="${C.ink}"/><circle cx="${cx - d - 0.9}" cy="${cy - 1.2}" r="1" fill="#fff"/><circle cx="${cx + d - 0.9}" cy="${cy - 1.2}" r="1" fill="#fff"/></g>`;
export function tottSvg(size = 200) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">
  <ellipse cx="100" cy="188" rx="52" ry="8" fill="#000" opacity=".35"/>
  <path d="M52 188 C48 140 62 118 100 118 C138 118 152 140 148 188Z" fill="#5E7C93" stroke="${C.ink}" stroke-width="3"/>
  <path d="M70 132 C90 142 110 142 130 132" stroke="${C.gold}" stroke-width="3" fill="none"/><circle cx="100" cy="150" r="5" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.6"/>
  <ellipse cx="62" cy="170" rx="13" ry="12" fill="${C.redHi}" stroke="${C.ink}" stroke-width="2.4"/><ellipse cx="138" cy="170" rx="13" ry="12" fill="${C.redHi}" stroke="${C.ink}" stroke-width="2.4"/>
  <path d="M70 188 h22 v8 h-26 z M108 188 h22 v8 h-18 z" fill="${C.lacq}" stroke="${C.ink}" stroke-width="2"/>
  <circle cx="100" cy="92" r="30" fill="${C.skin}" stroke="${C.ink}" stroke-width="3"/>
  <path d="M68 98 C64 138 82 152 100 152 C118 152 136 138 132 98 C122 112 112 108 100 108 C88 108 78 112 68 98Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="3"/>
  <circle cx="100" cy="98" r="9" fill="#E9A48C" stroke="${C.ink}" stroke-width="2.4"/><circle cx="97" cy="94" r="2.4" fill="#fff" opacity=".8"/>
  ${eyes(100, 84, 14)}
  <path d="M64 80 C60 40 84 14 112 8 C106 22 124 26 136 80 C120 66 80 66 64 80Z" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="3"/>
  <path d="M112 8 C124 0 140 4 142 20 C132 12 124 14 112 8Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="2.4"/><circle cx="142" cy="21" r="6" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/>
  <path d="M64 80 C80 70 120 70 136 80" stroke="${C.gold}" stroke-width="3.4" fill="none"/>
  ${[78, 92, 106, 120].map((x, i) => `<circle cx="${x}" cy="${72 - (i % 2) * 2}" r="2.4" fill="${C.cream}"/>`).join('')}
  <path d="M74 36 C78 22 90 14 98 12" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>
  </svg>`;
}
export function audreySvg(size = 200) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">
  <ellipse cx="100" cy="190" rx="50" ry="8" fill="#000" opacity=".35"/>
  <path d="M138 70 C170 76 176 120 156 150 C150 128 148 100 132 90Z" fill="#E2BD5F" stroke="${C.ink}" stroke-width="3"/>
  <path d="M54 190 C50 146 64 122 100 122 C136 122 150 146 146 190Z" fill="${C.skyLo}" stroke="${C.ink}" stroke-width="3"/>
  <path d="M66 190 C66 156 76 140 100 140 C124 140 134 156 134 190Z" fill="url(#g-lacq)" stroke="${C.gold}" stroke-width="2.4"/>
  <path d="M72 182 H128" stroke="${C.gold}" stroke-width="2"/>${[84, 100, 116].map((x) => `<circle cx="${x}" cy="168" r="2.2" fill="${C.cream}"/>`).join('')}
  <ellipse cx="60" cy="168" rx="12" ry="11" fill="${C.cream}" stroke="${C.ink}" stroke-width="2.4"/><ellipse cx="140" cy="168" rx="12" ry="11" fill="${C.cream}" stroke="${C.ink}" stroke-width="2.4"/>
  <path d="M74 190 h20 v8 h-24 z M106 190 h20 v8 h-16 z" fill="${C.lacq}" stroke="${C.ink}" stroke-width="2"/>
  <path d="M66 96 C60 56 140 56 134 96 C128 80 76 80 66 96Z" fill="#E2BD5F" stroke="${C.ink}" stroke-width="3"/>
  ${face(100, 100, 66, 70)}
  <path d="M62 78 C58 36 82 22 100 22 C118 22 142 36 138 78 C126 62 74 62 62 78Z" fill="url(#g-b)" stroke="${C.ink}" stroke-width="3"/>
  ${[76, 90, 104, 118, 130].map((x, i) => `<circle cx="${x}" cy="${46 + (i % 2) * 4}" r="3.2" fill="${C.cream}"/>`).join('')}
  <rect x="60" y="72" width="80" height="9" rx="4.5" fill="url(#g-cream)" stroke="${C.ink}" stroke-width="2.4"/>
  ${eyes(100, 98, 15)}<path d="M92 118 q8 7 16 0" stroke="${C.red}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M70 34 C76 28 86 24 94 24" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>
  </svg>`;
}
export function ylvaSvg(size = 200) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">
  <ellipse cx="100" cy="190" rx="54" ry="8" fill="#000" opacity=".35"/>
  <path d="M46 190 C40 140 60 116 100 116 C140 116 160 140 154 190Z" fill="url(#g-lacq)" stroke="${C.ink}" stroke-width="3"/>
  <path d="M64 190 C60 150 74 134 100 134 C126 134 140 150 136 190Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="3"/>
  ${rosette(100, 164, 16, C.cream, C.sky)}${cScroll(80, 150, 9, 0, 5, C.sky)}${cScroll(120, 150, 9, 180, 5, C.sky)}
  <ellipse cx="62" cy="168" rx="13" ry="12" fill="#B9C9E6" stroke="${C.ink}" stroke-width="2.4"/><ellipse cx="138" cy="168" rx="13" ry="12" fill="#B9C9E6" stroke="${C.ink}" stroke-width="2.4"/>
  <circle cx="100" cy="32" r="17" fill="#B9B4BE" stroke="${C.ink}" stroke-width="3"/>
  <path d="M60 92 C56 50 72 26 100 26 C128 26 144 50 140 92 C134 70 66 70 60 92Z" fill="#B9B4BE" stroke="${C.ink}" stroke-width="3"/>
  ${face(100, 92, 50, 56)}
  <path d="M60 66 C74 48 126 48 140 66 C136 74 120 62 100 62 C80 62 64 74 60 66Z" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="2.4"/>
  <g fill="none" stroke="${C.ink}" stroke-width="3"><circle cx="84" cy="90" r="11"/><circle cx="116" cy="90" r="11"/><path d="M95 90 H105"/></g><g fill="${C.skyHi}" opacity=".28"><circle cx="84" cy="90" r="10"/><circle cx="116" cy="90" r="10"/></g>
  ${eyes(100, 90, 16, 'calm')}<path d="M90 110 q10 8 20 0" stroke="${C.red}" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// ---- sky strip: night gradient, aurora ribbons, moon, three layers of pines, snow
export function paintSky(canvas) {
  const W = canvas.width, H = canvas.height; const g = canvas.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#060D1E'); sky.addColorStop(0.55, C.nightHi); sky.addColorStop(1, '#2A4F86');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#fff'; for (let i = 0; i < 150; i += 1) { g.globalAlpha = 0.25 + rnd() * 0.6; g.fillRect(rnd() * W, rnd() * H * 0.7, rnd() < 0.1 ? 2.2 : 1.2, rnd() < 0.1 ? 2.2 : 1.2); } g.globalAlpha = 1;
  // aurora: three flat painted ribbons, opaque bright lower edge fading up, crisp bottom line, no haze
  for (const [base, amp, deep, edge, a] of [[0.30, 16, '#0E7A6A', '#6BF0BE', 0.92], [0.38, 14, '#4A2F9A', '#B7A0FF', 0.8], [0.20, 12, '#9A2F6E', '#FF9CC8', 0.7]]) {
    const ys = []; const lens = [];
    for (let x = 0; x <= W; x += 4) { ys.push(H * base + Math.sin(x * 0.007 + base * 9) * amp + Math.sin(x * 0.019 + 2) * amp * 0.3); lens.push(26 + 16 * Math.sin(x * 0.012 + base * 5) + 8 * Math.sin(x * 0.031)); }
    g.globalAlpha = a;
    g.beginPath(); g.moveTo(0, ys[0]); ys.forEach((y, i) => g.lineTo(i * 4, y)); for (let i = ys.length - 1; i >= 0; i -= 1) g.lineTo(i * 4, ys[i] - lens[i]); g.closePath();
    const gr = g.createLinearGradient(0, H * base - 90, 0, H * base + 30); gr.addColorStop(0, deep); gr.addColorStop(1, edge); g.fillStyle = gr; g.fill();
    g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
    g.strokeStyle = '#fff'; g.globalAlpha = a * 0.8; g.lineWidth = 2; g.beginPath(); ys.forEach((y, i) => (i ? g.lineTo(i * 4, y - 3) : g.moveTo(0, y - 3))); g.stroke();
    g.globalAlpha = 1;
  }
  // moon with a ring
  const mx = W * 0.82, my = H * 0.24;
  g.strokeStyle = 'rgba(244,235,217,.22)'; g.lineWidth = 2; for (const r of [60, 74]) { g.beginPath(); g.arc(mx, my, r, 0, 7); g.stroke(); }
  g.fillStyle = C.cream; g.beginPath(); g.arc(mx, my, 40, 0, 7); g.fill();
  g.fillStyle = 'rgba(160,150,130,.35)'; for (const [dx, dy, r] of [[-12, -8, 9], [10, 12, 7], [14, -14, 5]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, 7); g.fill(); }
  g.strokeStyle = C.gold; g.lineWidth = 2.4; g.beginPath(); g.arc(mx, my, 47, 0, 7); g.stroke(); g.strokeStyle = C.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(mx, my, 40.5, 0, 7); g.stroke();
  // pines in three layers
  const pines = (y, hMin, hMax, col, rim, step, jitter) => {
    for (let x = -20; x < W + 20; x += step + rnd() * jitter) {
      const h = hMin + rnd() * (hMax - hMin); const w = h * 0.34; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h);
      for (let t = 1; t <= 5; t += 1) { const yy = y - h + (h * t) / 5; g.lineTo(x + w * (t / 5) * (1 - 0.1 * (t % 2)), yy - 4); g.lineTo(x + w * (t / 5) * 0.55, yy - 4); }
      g.lineTo(x + 4, y); g.lineTo(x - 4, y);
      for (let t = 5; t >= 1; t -= 1) { const yy = y - h + (h * t) / 5; g.lineTo(x - w * (t / 5) * 0.55, yy - 4); g.lineTo(x - w * (t / 5) * (1 - 0.1 * (t % 2)), yy - 4); }
      g.closePath(); g.fill();
      g.strokeStyle = rim; g.globalAlpha = 0.5; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - w * 0.9, y - 6); g.stroke(); g.globalAlpha = 1;
    }
  };
  pines(H * 0.80, 60, 110, '#16305A', '#2A4F86', 22, 14);
  const fog = g.createLinearGradient(0, H * 0.55, 0, H * 0.82); fog.addColorStop(0, 'rgba(42,79,134,0)'); fog.addColorStop(1, 'rgba(42,79,134,.55)'); g.fillStyle = fog; g.fillRect(0, H * 0.5, W, H * 0.4);
  pines(H * 0.9, 90, 170, C.pine, C.pineHi, 30, 18);
  g.fillStyle = C.snow; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.93); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.93 + Math.sin(x * 0.012) * 6); g.lineTo(W, H); g.fill();
  const lamp = g.createRadialGradient(300, H * 0.84, 4, 300, H * 0.84, 90); lamp.addColorStop(0, 'rgba(246,215,122,.8)'); lamp.addColorStop(1, 'rgba(246,215,122,0)'); g.fillStyle = lamp; g.beginPath(); g.arc(300, H * 0.84, 90, 0, 7); g.fill();
}

// ---- assemble the sheet
const el = document.querySelector('#sheet');
const sky = document.createElement('canvas'); sky.id = 'sky'; sky.width = 1280; sky.height = 330; el.append(sky);
const put = (x, y, html, cls = 'row') => { const d = document.createElement('div'); d.className = cls; d.style.left = x + 'px'; d.style.top = y + 'px'; d.innerHTML = html; el.append(d); return d; };
document.body.insertAdjacentHTML('afterbegin', defs());
const draw = () => {
  paintSky(sky);
  const cap = (t) => `<div class="cap">${t}</div>`;
  put(40, 336, [['H', 'r', 3, 1], ['R', 'b', 0, 1], ['D', 'k', 4, 0], ['H', '.', 0, 0], ['H', 'b', 8, 0], ['R', 'r', 2, 0]].map(([k, c, d, f]) => `<div>${toySvg({ k, c, d, f }, 150)}${cap(`${k}${c}${d}${f ? 'f' : '-'}`)}</div>`).join(''));
  put(40, 520, `<div>${toySvg({ k: 'H', c: 'b', d: 2, f: 0 }, 110, { ring: true })}${cap('matched: gold ring')}</div><div>${toySvg({ k: 'H', c: 'b', d: 2, f: 0 }, 110, { ghost: true })}${cap('ghost of the order')}</div>`);
  const gx = 700, gy = 350; const u = 12;
  put(gx, gy, `<svg width="520" height="260" viewBox="0 0 520 260">
    <rect width="520" height="260" rx="22" fill="url(#g-lacq)" stroke="${C.gold}" stroke-width="2"/>
    <g transform="translate(120 130)">${gearSvg(24, 3 * 26, { spin: 0, label: true })}</g>
    <g transform="translate(${120 + 5 * 26} ${130 - 0})">${gearSvg(16, 2 * 26, { spin: 11.25, label: true, face: 'g-b' })}</g>
    <g transform="translate(${120 + 5 * 26 + 3 * 26 + 0} ${130 - 4 * 26 * 0 + 52 * 0})"><g transform="translate(26 0)">${gearSvg(8, 26, { spin: 0, label: true, face: 'g-gold' })}</g></g>
    <path d="M70 40 A62 62 0 0 1 150 38" stroke="${C.goldHi}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M146 28 L152 40 L138 42Z" fill="${C.goldHi}"/>
    </svg>`);
  put(40, 690, ['Pr', 'Pb', 'Pk', 'd', 'f', 'n', 'c'].map((c) => tileSvg(c)).join('') + '<div style="width:8px"></div>' + repeatSvg(150, 96, 5));
  put(860, 640, frameSvg(230, 130) + '<div style="width:14px"></div>' + ``);
  put(540, 920, `${buttonSvg('Begin', 220, 84)}${buttonSvg('Continue', 260, 84)}${buttonSvg('New game', 190, 64, false)}${buttonSvg('Hint', 120, 64, false)}`);
  put(40, 800, tottSvg(150) + audreySvg(150) + ylvaSvg(150) + [['Pr', C.redHi], ['Pb', C.sky]].map(([k, col]) => `<div style="display:flex;gap:6px;flex-direction:column">${['redHi', 'red', 'redLo', 'cream', 'sky', 'skyLo', 'gold', 'goldLo', 'lacq', 'ink'].slice(0, 0)}</div>`).join(''));
  const sw = ['ink', 'lacq', 'redLo', 'red', 'redHi', 'cream', 'skyHi', 'sky', 'skyLo', 'goldHi', 'gold', 'goldLo', 'night', 'nightHi', 'pine', 'snow', 'aurG', 'aurV'];
  put(540, 800, `<div style="display:grid;grid-template-columns:repeat(9,66px);gap:6px">${sw.map((k) => `<div style="background:${C[k]};height:44px;border:1px solid #000;border-radius:6px;font:700 10px Andika;color:${['cream', 'skyHi', 'snow', 'goldHi', 'sky', 'gold', 'aurG'].includes(k) ? '#000' : '#fff'};padding:3px">${k}<br>${C[k]}</div>`).join('')}</div>`);
  document.title = 'ready';
};
(document.fonts?.load ? Promise.all([document.fonts.load('30px "Berkshire Swash"'), document.fonts.load('700 14px Andika')]).catch(() => {}) : Promise.resolve()).then(draw);

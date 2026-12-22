// Wooden toys for the factory. Layered fills, grain, a soft shadow.
// People are the shared peg dolls, so Audrey matches the rest of the shelf.

import { CAST } from '../../cast.js';
import { PALETTE, portrait, svgDocument } from '../../kit/wood.js';

export const PAINT_FILL = {
  ochre: PALETTE.ochre,
  sky: PALETTE.sky,
  sage: PALETTE.sage,
  clay: PALETTE.clay,
  wood: PALETTE.birch,
};

let seq = 0;
let personSeq = 0;

function nextId(prefix) {
  seq += 1;
  return `${prefix}-${seq}`;
}

function pic(id, w, h, body, label = '') {
  return svgDocument(body, { width: w, height: h, id, label });
}

function shadow(id, cx, cy, rx, ry) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${PALETTE.walnut}" opacity="0.16"/>`;
}

/** A billet: face grain, and the rings of the cut end. */
export function woodSvg(id = nextId('wood')) {
  const body = `
    ${shadow(id, 70, 96, 46, 7)}
    <g filter="url(#${id}-shadow)">
      <rect x="18" y="34" width="104" height="46" rx="12" fill="${PALETTE.birch}"/>
      <rect x="18" y="34" width="104" height="46" rx="12" fill="url(#${id}-grain)"/>
      <rect x="34" y="42" width="36" height="8" rx="4" fill="#ffffff" opacity="0.38"/>
      <ellipse cx="108" cy="57" rx="10" ry="16" fill="${PALETTE.oak}"/>
      <ellipse cx="108" cy="57" rx="6" ry="10" fill="none" stroke="${PALETTE.walnut}" stroke-opacity="0.35" stroke-width="1.4"/>
      <ellipse cx="108" cy="57" rx="2.4" ry="4" fill="${PALETTE.walnut}" opacity="0.35"/>
    </g>`;
  return pic(id, 140, 108, body, 'wood');
}

function wheel(cx, cy, on) {
  if (!on) {
    return `<circle cx="${cx}" cy="${cy}" r="8" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-opacity="0.45" stroke-width="2"/>`;
  }
  return `
    <circle cx="${cx}" cy="${cy}" r="11" fill="${PALETTE.walnut}"/>
    <circle cx="${cx}" cy="${cy}" r="6" fill="${PALETTE.oak}"/>
    <circle cx="${cx}" cy="${cy}" r="2.4" fill="${PALETTE.birch}"/>
    <circle cx="${cx - 3}" cy="${cy - 3}" r="1.6" fill="#ffffff" opacity="0.45"/>`;
}

function carBody(id, fill, on) {
  return `
    ${shadow(id, 70, 98, 48, 7)}
    <g filter="url(#${id}-shadow)">
      <path d="M16 58 h92 a12 12 0 0 1 12 12 v12 a10 10 0 0 1 -10 10 H28 a12 12 0 0 1 -12 -12 V70 a12 12 0 0 1 0 -12 z" fill="${fill}"/>
      <path d="M16 58 h92 a12 12 0 0 1 12 12 v12 a10 10 0 0 1 -10 10 H28 a12 12 0 0 1 -12 -12 V70 a12 12 0 0 1 0 -12 z" fill="url(#${id}-grain)"/>
      <path d="M40 40 h40 a8 8 0 0 1 8 8 v12 H34 V48 a8 8 0 0 1 6 -8 z" fill="${PALETTE.sky}"/>
      <path d="M40 40 h40 a8 8 0 0 1 8 8 v4 H36 v-4 a6 6 0 0 1 4 -8 z" fill="#ffffff" opacity="0.35"/>
      <rect x="28" y="64" width="28" height="6" rx="3" fill="#ffffff" opacity="0.28"/>
      ${wheel(36, 86, on)}
      ${wheel(100, 86, on)}
    </g>`;
}

function boatBody(id, fill, on) {
  const sail = on
    ? `<path d="M62 18 v40" stroke="${PALETTE.walnut}" stroke-width="3" stroke-linecap="round"/>
       <path d="M64 20 C88 28 92 48 78 58 H64 Z" fill="${PALETTE.paper}"/>
       <path d="M64 20 C88 28 92 48 78 58 H64 Z" fill="url(#${id}-grain)" opacity="0.85"/>
       <path d="M70 26 c8 4 12 12 8 20" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>`
    : `<circle cx="70" cy="48" r="7" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-opacity="0.4" stroke-width="2"/>`;
  return `
    ${shadow(id, 70, 100, 50, 7)}
    <g filter="url(#${id}-shadow)">
      ${sail}
      <path d="M14 62 h112 l-14 26 H30 Z" fill="${fill}"/>
      <path d="M14 62 h112 l-14 26 H30 Z" fill="url(#${id}-grain)"/>
      <path d="M28 68 h40 l-2 6 H30 Z" fill="#ffffff" opacity="0.3"/>
    </g>`;
}

function duckBody(id, fill, on) {
  return `
    ${shadow(id, 68, 100, 46, 7)}
    <g filter="url(#${id}-shadow)">
      <ellipse cx="58" cy="62" rx="32" ry="22" fill="${fill}"/>
      <ellipse cx="58" cy="62" rx="32" ry="22" fill="url(#${id}-grain)"/>
      <circle cx="92" cy="42" r="14" fill="${fill}"/>
      <circle cx="88" cy="38" r="4" fill="#ffffff" opacity="0.4"/>
      <path d="M104 42 h14 l-12 7 Z" fill="${PALETTE.ochre}"/>
      <circle cx="96" cy="40" r="1.8" fill="${PALETTE.walnut}"/>
      <path d="M40 66 q10 8 24 4" fill="none" stroke="${PALETTE.walnut}" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
      ${wheel(36, 86, on)}
      ${wheel(84, 88, on)}
    </g>`;
}

function blocksBody(id, fill, on) {
  const top = on
    ? `<rect x="48" y="18" width="40" height="22" rx="6" fill="${PALETTE.sage}"/>
       <rect x="48" y="18" width="40" height="22" rx="6" fill="url(#${id}-grain)"/>
       <rect x="54" y="22" width="14" height="5" rx="2.5" fill="#ffffff" opacity="0.35"/>`
    : `<rect x="50" y="28" width="36" height="16" rx="5" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-opacity="0.35" stroke-width="2"/>`;
  return `
    ${shadow(id, 70, 102, 48, 7)}
    <g filter="url(#${id}-shadow)">
      ${top}
      <rect x="28" y="42" width="78" height="24" rx="7" fill="${fill}"/>
      <rect x="28" y="42" width="78" height="24" rx="7" fill="url(#${id}-grain)"/>
      <rect x="36" y="46" width="22" height="6" rx="3" fill="#ffffff" opacity="0.3"/>
      <rect x="18" y="68" width="104" height="22" rx="7" fill="${PALETTE.oak}"/>
      <rect x="18" y="68" width="104" height="22" rx="7" fill="url(#${id}-grain)"/>
    </g>`;
}

function dollBody(id, fill, on) {
  const arms = on
    ? `<rect x="18" y="58" width="22" height="8" rx="4" fill="${PALETTE.oak}"/>
       <rect x="100" y="58" width="22" height="8" rx="4" fill="${PALETTE.oak}"/>
       <circle cx="20" cy="62" r="5" fill="${PALETTE.skin}"/>
       <circle cx="120" cy="62" r="5" fill="${PALETTE.skin}"/>`
    : `<circle cx="28" cy="62" r="6" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-opacity="0.35" stroke-width="2"/>
       <circle cx="112" cy="62" r="6" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-opacity="0.35" stroke-width="2"/>`;
  return `
    ${shadow(id, 70, 102, 36, 7)}
    <g filter="url(#${id}-shadow)">
      <circle cx="70" cy="36" r="16" fill="${PALETTE.skin}"/>
      <ellipse cx="64" cy="30" rx="5" ry="3" fill="#ffffff" opacity="0.4"/>
      <circle cx="64" cy="36" r="1.7" fill="${PALETTE.walnut}"/>
      <circle cx="76" cy="36" r="1.7" fill="${PALETTE.walnut}"/>
      <path d="M64 44 q6 5 12 0" fill="none" stroke="${PALETTE.walnut}" stroke-width="1.6" stroke-linecap="round"/>
      ${arms}
      <path d="M48 52 h44 l8 40 H40 Z" fill="${fill}"/>
      <path d="M48 52 h44 l8 40 H40 Z" fill="url(#${id}-grain)"/>
      <rect x="58" y="60" width="16" height="6" rx="3" fill="#ffffff" opacity="0.28"/>
    </g>`;
}

function topBody(id, fill, on) {
  const string = on
    ? `<path d="M96 28 C112 36 114 58 100 70" fill="none" stroke="${PALETTE.walnut}" stroke-width="2.4" stroke-linecap="round"/>
       <circle cx="112" cy="34" r="5" fill="${PALETTE.ochre}"/>`
    : `<circle cx="98" cy="40" r="6" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-opacity="0.4" stroke-width="2"/>`;
  return `
    ${shadow(id, 64, 102, 36, 7)}
    <g filter="url(#${id}-shadow)">
      ${string}
      <path d="M64 22 L96 78 H32 Z" fill="${fill}"/>
      <path d="M64 22 L96 78 H32 Z" fill="url(#${id}-grain)"/>
      <path d="M64 34 L78 68 H58 Z" fill="#ffffff" opacity="0.22"/>
      <rect x="56" y="78" width="16" height="12" rx="4" fill="${PALETTE.oak}"/>
    </g>`;
}

/** A wooden toy. Before it is cut, it is still a billet. Parts appear once they fit. */
export function toySvg(id, { fill = PALETTE.birch, phase = 'box', pieceId } = {}) {
  const svgId = pieceId || nextId(id || 'toy');
  if (!id || phase === 'cut') return woodSvg(svgId);
  const paint = phase === 'paint' ? PALETTE.birch : (fill || PALETTE.birch);
  const on = phase === 'box';
  let body = carBody(svgId, paint, on);
  if (id === 'boat') body = boatBody(svgId, paint, on);
  else if (id === 'duck') body = duckBody(svgId, paint, on);
  else if (id === 'blocks') body = blocksBody(svgId, paint, on);
  else if (id === 'doll') body = dollBody(svgId, paint, on);
  else if (id === 'top') body = topBody(svgId, paint, on);
  return pic(svgId, 140, 112, body, id);
}

export function partSvg(kind) {
  const id = nextId('part');
  if (kind === 'sail') {
    return pic(id, 120, 100, `
      ${shadow(id, 58, 92, 28, 6)}
      <g filter="url(#${id}-shadow)">
        <path d="M40 12 v70" stroke="${PALETTE.walnut}" stroke-width="4" stroke-linecap="round"/>
        <path d="M44 16 C78 28 82 58 64 74 H44 Z" fill="${PALETTE.paper}"/>
        <path d="M44 16 C78 28 82 58 64 74 H44 Z" fill="url(#${id}-grain)"/>
      </g>`, 'sail');
  }
  if (kind === 'string') {
    return pic(id, 120, 90, `
      ${shadow(id, 60, 80, 30, 6)}
      <path d="M22 58 C40 18 78 16 98 48" fill="none" stroke="${PALETTE.walnut}" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="22" cy="60" r="8" fill="${PALETTE.oak}"/>
      <circle cx="19" cy="57" r="2" fill="#ffffff" opacity="0.4"/>`, 'string');
  }
  if (kind === 'arms') {
    return pic(id, 140, 70, `
      ${shadow(id, 70, 58, 48, 6)}
      <g filter="url(#${id}-shadow)">
        <rect x="14" y="28" width="46" height="14" rx="7" fill="${PALETTE.oak}"/>
        <rect x="14" y="28" width="46" height="14" rx="7" fill="url(#${id}-grain)"/>
        <rect x="80" y="28" width="46" height="14" rx="7" fill="${PALETTE.oak}"/>
        <rect x="80" y="28" width="46" height="14" rx="7" fill="url(#${id}-grain)"/>
        <circle cx="18" cy="35" r="7" fill="${PALETTE.skin}"/>
        <circle cx="122" cy="35" r="7" fill="${PALETTE.skin}"/>
      </g>`, 'arms');
  }
  if (kind === 'stack') {
    return pic(id, 120, 80, `
      ${shadow(id, 60, 70, 36, 6)}
      <g filter="url(#${id}-shadow)">
        <rect x="36" y="12" width="48" height="24" rx="6" fill="${PALETTE.sage}"/>
        <rect x="36" y="12" width="48" height="24" rx="6" fill="url(#${id}-grain)"/>
        <rect x="22" y="38" width="76" height="22" rx="6" fill="${PALETTE.ochre}"/>
        <rect x="22" y="38" width="76" height="22" rx="6" fill="url(#${id}-grain)"/>
      </g>`, 'stack');
  }
  return pic(id, 130, 80, `
    ${shadow(id, 64, 68, 46, 6)}
    <g filter="url(#${id}-shadow)">
      <circle cx="34" cy="40" r="16" fill="${PALETTE.walnut}"/>
      <circle cx="34" cy="40" r="8" fill="${PALETTE.oak}"/>
      <circle cx="34" cy="40" r="3" fill="${PALETTE.birch}"/>
      <circle cx="94" cy="40" r="16" fill="${PALETTE.walnut}"/>
      <circle cx="94" cy="40" r="8" fill="${PALETTE.oak}"/>
      <circle cx="94" cy="40" r="3" fill="${PALETTE.birch}"/>
      <rect x="48" y="36" width="32" height="8" rx="4" fill="${PALETTE.oak}"/>
    </g>`, 'wheels');
}

export function rollerSvg(fill = PALETTE.ochre) {
  const id = nextId('roller');
  return pic(id, 80, 80, `
    ${shadow(id, 40, 70, 22, 5)}
    <g filter="url(#${id}-shadow)">
      <rect x="36" y="8" width="8" height="22" rx="3" fill="${PALETTE.oak}"/>
      <rect x="14" y="28" width="52" height="28" rx="14" fill="${fill}"/>
      <rect x="14" y="28" width="52" height="28" rx="14" fill="url(#${id}-grain)"/>
      <ellipse cx="28" cy="38" rx="8" ry="5" fill="#ffffff" opacity="0.35"/>
    </g>`, 'roller');
}

/** The round blade. It hangs from the top of this picture and swings as one piece. */
export function sawBladeSvg() {
  const id = nextId('blade');
  const teeth = [];
  for (let i = 0; i < 10; i += 1) {
    const a = (Math.PI * 2 * i) / 10;
    const x = 46 + Math.cos(a) * 26;
    const y = 78 + Math.sin(a) * 26;
    teeth.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${PALETTE.walnut}"/>`);
  }
  return pic(id, 92, 120, `
    <rect x="40" y="4" width="12" height="28" rx="5" fill="${PALETTE.oak}"/>
    <g filter="url(#${id}-shadow)">
      <circle cx="46" cy="78" r="30" fill="${PALETTE.birch}"/>
      <circle cx="46" cy="78" r="30" fill="url(#${id}-grain)"/>
      ${teeth.join('')}
      <circle cx="46" cy="78" r="10" fill="${PALETTE.oak}"/>
      <circle cx="46" cy="78" r="3" fill="${PALETTE.birch}"/>
      <circle cx="40" cy="70" r="4" fill="#ffffff" opacity="0.35"/>
    </g>`, 'saw');
}

export function coinSvg() {
  const id = nextId('coin');
  return pic(id, 64, 64, `
    ${shadow(id, 32, 56, 16, 4)}
    <g filter="url(#${id}-shadow)">
      <circle cx="32" cy="32" r="18" fill="${PALETTE.ochre}"/>
      <circle cx="32" cy="32" r="18" fill="url(#${id}-grain)"/>
      <circle cx="32" cy="32" r="8" fill="none" stroke="${PALETTE.walnut}" stroke-opacity="0.45" stroke-width="2"/>
      <ellipse cx="26" cy="26" rx="5" ry="3" fill="#ffffff" opacity="0.4"/>
    </g>`, 'coin');
}

export function giftSvg(toys = []) {
  const id = nextId('gift');
  const icons = toys.slice(0, 3).map((toy, index) => {
    const x = 28 + index * 22;
    const fill = PAINT_FILL[toy === 'boat' ? 'sky' : toy === 'duck' ? 'ochre' : 'sage'];
    return `<rect x="${x}" y="36" width="16" height="12" rx="3" fill="${fill}"/>`;
  }).join('');
  return pic(id, 120, 100, `
    ${shadow(id, 60, 92, 40, 6)}
    <g filter="url(#${id}-shadow)">
      <path d="M18 40 h84 v40 H18 Z" fill="${PALETTE.oak}"/>
      <path d="M18 40 h84 v40 H18 Z" fill="url(#${id}-grain)"/>
      <path d="M18 40 h84 v8 H18 Z" fill="${PALETTE.birch}"/>
      <path d="M58 28 h6 v52 h-6 Z" fill="${PALETTE.ochre}"/>
      <path d="M36 30 h48 v8 H36 Z" fill="${PALETTE.ochre}" opacity="0.9"/>
      ${icons}
    </g>`, 'box');
}

export function sawSvg() {
  return sawBladeSvg();
}

/** The room behind the work: sky, plaster, planks. Machines sit on top of this. */
export function sceneSvg() {
  const planks = [];
  for (let i = 0; i < 7; i += 1) {
    const y = 318 + i * 24;
    planks.push(`<rect x="0" y="${y}" width="640" height="22" fill="${i % 2 ? PALETTE.oak : PALETTE.birch}"/>`);
    planks.push(`<path d="M0 ${y + 6} H640" stroke="${PALETTE.walnut}" stroke-opacity="0.12" stroke-width="1.2"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="tf-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${PALETTE.paper}"/>
        <stop offset="0.55" stop-color="${PALETTE.sky}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="200" fill="url(#tf-sky)"/>
    <ellipse cx="96" cy="78" rx="70" ry="26" fill="${PALETTE.paper}" opacity="0.55"/>
    <ellipse cx="520" cy="64" rx="90" ry="22" fill="${PALETTE.paper}" opacity="0.4"/>
    <ellipse cx="70" cy="168" rx="18" ry="28" fill="${PALETTE.sage}"/>
    <rect x="64" y="168" width="10" height="36" rx="4" fill="${PALETTE.walnut}"/>
    <path d="M0 188 Q160 150 320 188 T640 176 V230 H0 Z" fill="${PALETTE.sage}" opacity="0.85"/>
    <rect x="0" y="210" width="640" height="150" fill="${PALETTE.paper}"/>
    <rect x="0" y="292" width="640" height="36" fill="${PALETTE.birch}"/>
    <rect x="0" y="292" width="640" height="8" fill="${PALETTE.oak}"/>
    <circle cx="118" cy="248" r="16" fill="${PALETTE.paper}"/>
    <circle cx="118" cy="248" r="16" fill="none" stroke="${PALETTE.walnut}" stroke-width="3"/>
    <circle cx="118" cy="248" r="2" fill="${PALETTE.walnut}"/>
    <path d="M118 248 V238 M118 248 L126 252" stroke="${PALETTE.walnut}" stroke-width="2" stroke-linecap="round"/>
    <rect x="28" y="214" width="16" height="110" rx="4" fill="${PALETTE.walnut}" opacity="0.85"/>
    <rect x="210" y="214" width="16" height="110" rx="4" fill="${PALETTE.walnut}" opacity="0.85"/>
    <rect x="430" y="214" width="16" height="110" rx="4" fill="${PALETTE.walnut}" opacity="0.85"/>
    <rect x="596" y="214" width="16" height="110" rx="4" fill="${PALETTE.walnut}" opacity="0.85"/>
    ${planks.join('')}
    <rect x="0" y="452" width="640" height="28" fill="${PALETTE.oak}"/>
  </svg>`;
}

export function neighborSvg() {
  const id = nextId('neighbor');
  return pic(id, 36, 40, `
    <circle cx="18" cy="12" r="7" fill="${PALETTE.skin}"/>
    <path d="M8 34 Q18 18 28 34 Z" fill="${PALETTE.sage}"/>
    <path d="M8 34 Q18 18 28 34 Z" fill="url(#${id}-grain)"/>`, 'neighbor');
}

function icon(body, box = '0 0 64 64') {
  return `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
}

export const HOME = icon(`
  <path d="M10 30 L32 14 L54 30 V52 H40 V38 H24 V52 H10 Z" fill="${PALETTE.birch}" stroke="${PALETTE.walnut}" stroke-width="3" stroke-linejoin="round"/>
`);

export const SPEAKER = icon(`
  <path d="M14 26 H26 L40 16 V48 L26 38 H14 Z" fill="${PALETTE.birch}" stroke="${PALETTE.walnut}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M46 26 Q54 32 46 38" fill="none" stroke="${PALETTE.walnut}" stroke-width="3" stroke-linecap="round"/>
`);

export const PRICE = icon(`
  <rect x="10" y="14" width="44" height="36" rx="6" fill="${PALETTE.sage}"/>
  <rect x="10" y="14" width="44" height="36" rx="6" fill="none" stroke="${PALETTE.walnut}" stroke-width="3"/>
  <circle cx="24" cy="30" r="6" fill="${PALETTE.ochre}"/>
  <circle cx="40" cy="30" r="6" fill="${PALETTE.ochre}"/>
`);

export const HIRE = icon(`
  <circle cx="24" cy="22" r="8" fill="${PALETTE.skin}"/>
  <circle cx="42" cy="24" r="7" fill="${PALETTE.skin}"/>
  <path d="M10 50 Q24 34 38 50 Z" fill="${PALETTE.oak}"/>
  <path d="M30 50 Q42 36 56 50 Z" fill="${PALETTE.sky}"/>
`);

export const GROW = icon(`
  <path d="M8 46 H56 V54 H8 Z" fill="${PALETTE.oak}"/>
  <path d="M16 46 V28 H36 V46 Z" fill="${PALETTE.birch}"/>
  <path d="M40 46 V22 H54 V46 Z" fill="${PALETTE.paper}"/>
  <rect x="22" y="34" width="8" height="8" rx="1" fill="${PALETTE.ochre}"/>
`);

export const CLOSE = icon(`
  <rect x="16" y="12" width="32" height="42" rx="4" fill="${PALETTE.birch}" stroke="${PALETTE.walnut}" stroke-width="3"/>
  <path d="M16 24 H48" stroke="${PALETTE.walnut}" stroke-width="3"/>
  <circle cx="40" cy="36" r="2.6" fill="${PALETTE.walnut}"/>
`);

export const OPEN = icon(`
  <path d="M12 50 V18 H34 L52 30 V50 Z" fill="${PALETTE.birch}" stroke="${PALETTE.walnut}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M34 18 V30 H52" fill="none" stroke="${PALETTE.walnut}" stroke-width="3"/>
`);

export function upgradeSvg(id) {
  if (id === 'window') {
    return icon(`
      <rect x="12" y="14" width="40" height="34" rx="3" fill="${PALETTE.sky}" stroke="${PALETTE.walnut}" stroke-width="3"/>
      <path d="M32 14 V48 M12 30 H52" stroke="${PALETTE.walnut}" stroke-width="2.4"/>
    `);
  }
  if (id === 'bench') {
    return icon(`
      <rect x="8" y="26" width="48" height="12" rx="5" fill="${PALETTE.sage}" stroke="${PALETTE.walnut}" stroke-width="3"/>
      <rect x="16" y="38" width="8" height="14" rx="2" fill="${PALETTE.oak}"/>
      <rect x="40" y="38" width="8" height="14" rx="2" fill="${PALETTE.oak}"/>
    `);
  }
  if (id === 'shelf') {
    return icon(`
      <path d="M8 44 H56" stroke="${PALETTE.oak}" stroke-width="8" stroke-linecap="round"/>
      <rect x="14" y="22" width="10" height="20" rx="4" fill="${PALETTE.ochre}"/>
      <rect x="28" y="16" width="10" height="26" rx="4" fill="${PALETTE.sky}"/>
      <rect x="42" y="22" width="10" height="20" rx="4" fill="${PALETTE.sage}"/>
    `);
  }
  if (id === 'recipes') {
    return icon(`
      <rect x="8" y="34" width="20" height="12" rx="3" fill="${PALETTE.ochre}"/>
      <path d="M36 40 H56 L50 54 H40 Z" fill="${PALETTE.sky}"/>
      <path d="M46 14 L56 32 H36 Z" fill="${PALETTE.clay}"/>
    `);
  }
  return icon(`
    <rect x="6" y="30" width="24" height="16" rx="4" fill="${PALETTE.oak}"/>
    <rect x="34" y="30" width="24" height="16" rx="4" fill="${PALETTE.oak}"/>
    <rect x="10" y="22" width="16" height="10" rx="3" fill="${PALETTE.birch}"/>
    <rect x="38" y="22" width="16" height="10" rx="3" fill="${PALETTE.birch}"/>
  `);
}

export function stepSvg(step) {
  if (step === 'cut') return sawSvg();
  if (step === 'paint') return rollerSvg(PALETTE.ochre);
  if (step === 'part') return partSvg('wheels');
  return giftSvg(['car']);
}

export function gateArt() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 280" aria-hidden="true">
    <ellipse cx="180" cy="250" rx="150" ry="16" fill="${PALETTE.sage}" opacity="0.7"/>
    <path d="M40 150 L180 48 L320 150 Z" fill="${PALETTE.clay}"/>
    <path d="M40 150 L180 48 L320 150 Z" fill="${PALETTE.walnut}" opacity="0.08"/>
    <path d="M58 150 H302 V236 H58 Z" fill="${PALETTE.birch}"/>
    <rect x="78" y="168" width="70" height="52" rx="3" fill="${PALETTE.sky}"/>
    <path d="M113 168 V220 M78 194 H148" stroke="${PALETTE.walnut}" stroke-width="3"/>
    <rect x="168" y="186" width="46" height="50" rx="4" fill="${PALETTE.oak}"/>
    <circle cx="206" cy="212" r="3" fill="${PALETTE.walnut}"/>
    <rect x="230" y="176" width="48" height="28" rx="4" fill="${PALETTE.ochre}"/>
    <circle cx="244" cy="214" r="8" fill="${PALETTE.walnut}"/>
    <circle cx="268" cy="214" r="8" fill="${PALETTE.walnut}"/>
    <circle cx="244" cy="214" r="3" fill="${PALETTE.birch}"/>
    <circle cx="268" cy="214" r="3" fill="${PALETTE.birch}"/>
    <rect x="150" y="118" width="18" height="36" rx="3" fill="${PALETTE.walnut}"/>
  </svg>`;
}

export function checkSvg() {
  return icon(`<path d="M8 18 L16 26 L30 10" fill="none" stroke="${PALETTE.walnut}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, '0 0 40 36');
}

/**
 * One person from the cast, as the shared wooden doll.
 * Grown-ups are a head taller. `id` on the portrait is unique per drawing.
 */
export function personSvg(id, { apron = false } = {}) {
  const cast = CAST[id] || CAST.audrey;
  const grown = Boolean(cast.grownUp);
  const height = grown ? 168 : 142;
  personSeq += 1;
  const doll = portrait(cast.id, { id: `tf-${cast.id}-${personSeq}` });
  const inner = doll.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const defs = (inner.match(/<defs>[\s\S]*?<\/defs>/) || [''])[0];
  const body = inner.replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/<title>[\s\S]*?<\/title>/, '');
  // The shared portrait is 160 by 210. Scale it to this box and stand it on the floor.
  const scale = 80 / 160;
  const y = height - 210 * scale;
  const hem = Math.round(height * 0.64);
  const drop = Math.round(height * 0.2);
  const apronMark = apron
    ? `<path d="M24 ${hem} h32 l6 ${drop} H18 Z" fill="${PALETTE.paper}" stroke="${PALETTE.walnut}" stroke-width="2" stroke-linejoin="round"/>
       <rect x="34" y="${hem + 10}" width="12" height="8" rx="2" fill="${PALETTE.oak}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 ${height}" role="img" aria-hidden="true">${defs}<g transform="translate(0 ${y.toFixed(2)}) scale(${scale})">${body}</g>${apronMark}</svg>`;
}

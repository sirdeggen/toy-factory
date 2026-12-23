// The sleigh and its parcels, as SVG so that they can sit in the DOM and fill up (DESIGN.md 5.1).
import { PAL as C } from './palette.js';
import { toySvg, rosette, goldFlower } from './svg.js';
import { PUZZLES, parcelRow } from '../puzzles.js';
import { parseToy } from './toytext.js';

export const RIBBON = { r: [C.redHi, C.red], b: [C.sky, C.skyLo], g: [C.goldHi, C.gold] };
const WRAP = ['#7C5A3C', '#6E4F6E', '#3F6E6A', '#8E4A3A', '#4C5E86', '#7A6A3A'];

/** One brown-paper parcel with a folk-print wrapper, a ribbon bow and the first toy peeking out. (0,0) is its bottom centre. */
export function parcelSvg(n, ribbon = 'r', toyText = 'Hr0-', { w = 88, h = 64, tied = true } = {}) {
  const paper = WRAP[n % WRAP.length]; const [rh, rl] = RIBBON[ribbon] || RIBBON.r; const x = -w / 2;
  const toy = parseToy(toyText);
  const dots = Array.from({ length: 6 }, (_, i) => `<circle cx="${x + 12 + i * 13}" cy="${-h + 14 + (i % 2) * 20}" r="2.4" fill="${C.cream}" opacity=".85"/>`).join('');
  return `<g class="parcel">
    <g transform="translate(0 ${-h - 18}) scale(.34)">${toy ? toySvg(toy, 120).replace(/<svg[^>]*>|<\/svg>/g, '').replace(/<ellipse cx="60" cy="112"[^>]*\/>/, '') : ''}</g>
    <rect x="${x}" y="${-h}" width="${w}" height="${h}" rx="6" fill="${paper}" stroke="${C.ink}" stroke-width="3"/>
    <rect x="${x + 3}" y="${-h + 3}" width="${w - 6}" height="${h * 0.3}" rx="4" fill="#fff" opacity=".14"/>${dots}
    <path d="M${x} ${-h * 0.5} H${x + w}" stroke="${C.cream}" stroke-width="3" opacity=".5" stroke-dasharray="2 5"/>
    ${tied ? `<rect x="-6" y="${-h}" width="12" height="${h}" fill="${rl}" stroke="${C.ink}" stroke-width="2"/><path d="M0 ${-h} C-20 ${-h - 22} -26 ${-h - 4} 0 ${-h}Z M0 ${-h} C20 ${-h - 22} 26 ${-h - 4} 0 ${-h}Z" fill="${rh}" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="0" cy="${-h}" r="5" fill="${rh}" stroke="${C.ink}" stroke-width="2"/>` : ''}
  </g>`;
}

/**
 * The sleigh: 1 unit = 1 px at width 260. parcels: array of { id, ribbon, night }, stacked by night front to back.
 * opts: { seat: toy|'empty'|null, extras: [{hook,toy}], spare: bool, chipped: bool }
 */
export function sleighSvg(parcels = [], { seat = null, extras = [], spare = false, chipped = false, width = 520, lamp = true, tight = false } = {}) {
  const W = 330, H = 230; const vy = tight ? 14 : 0; const vh = tight ? 196 : H; const stacks = [1, 2, 3, 4, 5, 6].map((n) => parcels.filter((p) => p.night === n));
  let body = '';
  // runners
  body += `<path d="M20 196 H250 Q300 196 296 150" fill="none" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="M20 196 H250 Q300 196 296 150" fill="none" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/><path d="M30 193 H246" stroke="${C.goldHi}" stroke-width="2" opacity=".8"/>`;
  body += `<rect x="86" y="170" width="8" height="26" fill="${C.ink}"/><rect x="206" y="170" width="8" height="26" fill="${C.ink}"/>`;
  // the load: a heap in the bed, the first parcel bottom left and the newest on top, each one with room to be seen
  const ROWS = [7, 6, 4, 2];
  const all = stacks.flat(); let at = 0; const rows = [];
  for (const cap of ROWS) { if (at >= all.length) break; rows.push(all.slice(at, at + cap)); at += cap; }
  const c0 = Math.max(1, Math.min(all.length, ROWS[0]));
  const sc = Math.max(0.36, Math.min(0.54, 205 / (c0 * 84))); const pw = 88 * sc; const step = Math.min(pw * 1.15, 205 / c0);
  for (let r = rows.length - 1; r >= 0; r -= 1) {
    rows[r].forEach((p, k) => {
      const x = 46 + pw / 2 + r * (step / 2) + k * step; const y = 142 - r * 64 * sc * 0.8;
      body += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)})">${parcelSvg(p.num, p.ribbon, p.toy)}</g>`;
    });
  }
  // sleigh body
  body += `<path d="M22 130 H250 Q282 134 276 166 L252 186 H44 Q26 176 22 130Z" fill="url(#g-lacq)" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>`;
  body += `<path d="M30 144 H262" stroke="${C.gold}" stroke-width="3"/><path d="M30 140 H262" stroke="${C.ink}" stroke-width="1" opacity=".6"/>`;
  body += [0, 1, 2, 3, 4, 5].map((i) => `<g>${rosette(52 + i * 38, 166, 11, C.cream, C.sky, i % 2 ? C.redHi : C.gold)}</g>`).join('');
  body += `<path d="M28 132 H248" stroke="#fff" stroke-width="4" opacity=".16"/>`;
  // prow: a horse head
  body += `<path d="M262 134 Q292 110 286 70 L296 46 L312 54 L318 76 Q300 78 304 96 Q302 122 280 146Z" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><circle cx="304" cy="66" r="3.4" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.4"/><circle cx="304" cy="66" r="1.7" fill="${C.ink}"/><path d="M276 124 Q296 104 292 74" fill="none" stroke="${C.goldHi}" stroke-width="3"/><path d="M290 50 q10 -6 18 4" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>`;
  // seat (front corner): empty or holds a toy, with a lantern
  const seatX = 226, seatY = 130;
  body += `<g class="seat" transform="translate(${seatX} ${seatY})"><path d="M-22 0 H22 V-8 H-22Z" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="2.4"/>${seat && seat !== 'empty' ? `<g transform="translate(-30 -62) scale(.5)">${toySvg(seat, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>` : ''}${lamp ? `<path d="M26 -2 V-40" stroke="${C.ink}" stroke-width="3"/><rect x="18" y="-62" width="16" height="22" rx="4" fill="${C.goldHi}" stroke="${C.ink}" stroke-width="2.4"/><path d="M17 -62 L26 -70 L35 -62Z" fill="${C.red}" stroke="${C.ink}" stroke-width="2"/>` : ''}</g>`;
  if (spare) body += `<g transform="translate(246 112) scale(.4)">${toySvg({ k: 'H', c: 'r', d: 3, f: 1 }, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}<path d="M10 60 h60" stroke="${C.goldHi}" stroke-width="6"/></g>`;
  if (chipped) body += `<g transform="translate(176 114) scale(.4)">${toySvg({ k: 'H', c: 'b', d: 2, f: 1 }, 120, { chipped: true }).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>`;
  // back hooks with extras
  body += [0, 1, 2, 3].map((i) => { const ex = extras.find((e) => e.hook === i); return `<g transform="translate(${44 + i * 20} 110)"><path d="M0 0 V14" stroke="${C.ink}" stroke-width="3"/><circle r="4" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.6"/>${ex ? `<g transform="translate(-14 4) scale(.24)">${toySvg(ex.toy, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>` : ''}</g>`; }).join('');
  return `<svg class="sleigh" viewBox="0 ${vy} ${W} ${vh}" width="${width}" height="${(width * vh) / W}" overflow="visible" role="img" aria-label="The sleigh, with ${parcels.length} parcels">${body}</svg>`;
}

/** The parcels of the story so far, in order, ready for sleighSvg. */
export function loadedParcels(story) {
  return PUZZLES.filter((p) => story.loaded.includes(p.id)).map((p) => ({ id: p.id, night: p.ch, num: p.n, ribbon: story.done[p.id]?.ribbon || 'r', toy: parcelRow(p)[0] }));
}
export { goldFlower };

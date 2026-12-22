// Tile and swatch pictures (DESIGN.md 6.8). Icons are drawn in a 60 x 52 box; swatches are round brass-ringed discs.
import { PAL as C } from './palette.js';
import { goldFlower, toySvg } from './svg.js';

const paintIcon = (col) => `<g transform="translate(38 26) rotate(-28)"><rect x="-4" y="-26" width="8" height="22" rx="3" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.6"/><rect x="-5" y="-6" width="10" height="9" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.4"/><path d="M-5 3 C-6 14 0 20 0 20 C0 20 6 14 5 3Z" fill="${col}" stroke="${C.ink}" stroke-width="1.6"/></g><ellipse cx="22" cy="46" rx="14" ry="5" fill="${col}" stroke="${C.ink}" stroke-width="1.6"/><ellipse cx="18" cy="44.6" rx="6" ry="1.6" fill="#fff" opacity=".35"/>`;
const ICON = {
  Pr: paintIcon(C.redHi), Pb: paintIcon(C.sky), Pk: paintIcon('#4a3a52'),
  d: `<rect x="35" y="8" width="5" height="30" rx="2" transform="rotate(20 37 22)" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.4"/><circle cx="26" cy="38" r="9" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><circle cx="23" cy="35" r="2.6" fill="#fff"/>`,
  f: goldFlower(30, 28, 22),
  n: `<g transform="translate(26 28)"><circle r="14" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/><circle r="5" fill="${C.ink}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-2.5" y="-18.5" width="5" height="6" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.2" transform="rotate(${i * 45})"/>`).join('')}</g><path d="M40 44 H56 M50 38 L57 44 L50 50" stroke="${C.cream}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  c: `<path d="M8 22 C20 12 40 32 54 20 L54 40 C40 52 20 32 8 42Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><path d="M14 30 C24 26 36 38 48 30" stroke="${C.sky}" stroke-width="2.4" fill="none"/>`,
  rep: `<path d="M30 4 C46 4 52 24 51 38 C50 48 41 50 30 50 C19 50 10 48 9 38 C8 24 14 4 30 4Z" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="2"/><path d="M17 20 C17 10 43 10 43 20 C43 30 17 30 17 20Z" fill="${C.skin}" stroke="${C.ink}" stroke-width="1.6"/><circle cx="25" cy="20" r="1.6" fill="${C.ink}"/><circle cx="35" cy="20" r="1.6" fill="${C.ink}"/><path d="M14 36 C20 32 40 32 46 36 C48 46 40 49 30 49 C20 49 12 46 14 36Z" fill="${C.cream}" stroke="${C.gold}" stroke-width="1.4"/><circle cx="30" cy="42" r="4" fill="${C.gold}" stroke="${C.ink}" stroke-width="1"/>`,
  if: `<circle cx="30" cy="22" r="16" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/><circle cx="30" cy="22" r="10" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.6"/><circle cx="30" cy="22" r="4.5" fill="${C.ink}"/><circle cx="28.4" cy="20.4" r="1.4" fill="#fff"/><path d="M10 44 H26 M34 44 H50" stroke="${C.goldHi}" stroke-width="4" stroke-linecap="round"/><path d="M14 46 L26 46" stroke="${C.cream}" stroke-width="1" opacity="0"/>`,
  end: `<path d="M26 4 C40 4 46 22 45 36 C44 46 36 48 26 48 C16 48 8 46 7 36 C6 22 12 4 26 4Z" fill="url(#g-redl)" stroke="${C.ink}" stroke-width="2"/><path d="M15 19 C15 10 37 10 37 19 C37 28 15 28 15 19Z" fill="${C.skin}" stroke="${C.ink}" stroke-width="1.6"/><path d="M12 33 C18 30 34 30 40 33 C42 43 34 46 26 46 C18 46 10 43 12 33Z" fill="${C.cream}" stroke="${C.gold}" stroke-width="1.4"/><path d="M46 46 V8" stroke="${C.ink}" stroke-width="3"/><path d="M46 8 L58 13 L46 19Z" fill="${C.goldHi}" stroke="${C.ink}" stroke-width="1.6"/>`,
  stop: `<rect x="24" y="6" width="12" height="30" rx="3" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/><ellipse cx="30" cy="40" rx="15" ry="6" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/><ellipse cx="30" cy="39" rx="7" ry="2.4" fill="${C.ink}"/>`,
};
export const WORD = { Pr: 'Red', Pb: 'Blue', Pk: 'Black', d: 'Dab', f: 'Flower', n: 'Next', c: 'Cloth', rep: 'Repeat', if: 'Look', end: 'Until the end', stop: 'Stop' };
export const SPOKEN = { Pr: 'Red paint', Pb: 'Blue paint', Pk: 'Black paint', d: 'Dab', f: 'Flower', n: 'Next', c: 'Cloth', rep: 'Repeat', if: 'Look', end: 'Until the end', stop: 'Stop peg' };
export const tileIcon = (code, size = 1) => `<svg class="tico" viewBox="0 0 60 52" width="${60 * size}" height="${52 * size}" aria-hidden="true">${ICON[code] || ''}</svg>`;
export const miniDoll = () => `<svg class="tico" viewBox="0 0 60 52" aria-hidden="true">${ICON.rep}</svg>`;

const LOOK_NAMES = { 'c=r': 'Red', 'c=b': 'Blue', 'c=k': 'Black', 'c=.': 'Bare wood', 'k=H': 'A horse', 'k=R': 'A rooster', 'k=D': 'A doll', 'f=1': 'Has a flower' };
export const lookName = (look) => LOOK_NAMES[look] || 'Look';
/** A round brass-ringed swatch: colours show the paint and its emblem, kinds show the toy, f=1 the flower. */
export function swatchSvg(look, size = 56) {
  const [a, v] = look.split('=');
  const disc = (fill) => `<circle cx="30" cy="30" r="23" fill="${fill}" stroke="${C.ink}" stroke-width="2"/>`;
  let inner = '';
  if (a === 'c') {
    const fill = { r: 'url(#g-r)', b: 'url(#g-b)', k: 'url(#g-k)', '.': 'url(#g-.)' }[v];
    inner = disc(fill) + ({ r: `<path d="M30 42 C18 33 20 22 26 22 C28 22 30 25 30 25 C30 25 32 22 34 22 C40 22 42 33 30 42Z" fill="${C.cream}"/>`, b: `<path d="M30 17 C32 24 40 28 37 36 C35 42 25 42 23 36 C20 28 28 24 30 17Z" fill="${C.cream}"/>`, k: `<path d="M34 17 A13 13 0 1 0 34 43 A10 10 0 1 1 34 17Z" fill="${C.cream}"/>`, '.': '' })[v];
  } else if (a === 'k') {
    inner = disc(C.nightHi).replace(C.nightHi, '#24192A') + `<g transform="translate(11 12) scale(.32)">${toySvg({ k: v, c: '.', d: 0, f: 0 }, 120).replace(/<svg[^>]*>|<\/svg>/g, '').replace(/<ellipse cx="60" cy="112"[^>]*\/>/, '')}</g>`;
  } else {
    inner = disc('#24192A') + goldFlower(30, 30, 20);
  }
  return `<svg viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2.4"/>${inner}<path d="M10 24 A22 22 0 0 1 30 8" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/></svg>`;
}

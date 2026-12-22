// The people (DESIGN.md 6.7): flat painted folk figures with a keyline, round cheeks, dot eyes with a glint, visible
// mittens and boots. Each figure is a 200 x 200 picture, head to boots; states are pose changes of arms, head and eyes.
import { PAL as C } from './palette.js';
import { CAST } from '../../../cast.js';
import { rosette, cScroll } from './svg.js';

const ink = C.ink;
const mitten = (x, y, col, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="12" transform="rotate(${rot} ${x} ${y})" fill="${col}" stroke="${ink}" stroke-width="2.4"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="4" ry="2.4" fill="#fff" opacity=".3"/>`;
const sleeve = (x0, y0, x1, y1, col, w = 18) => `<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${ink}" stroke-width="${w + 5}" stroke-linecap="round"/><path d="M${x0} ${y0} L${x1} ${y1}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const boots = () => `<path d="M68 188 h24 v9 h-30 z M108 188 h24 v9 h-18 z" fill="${C.lacq}" stroke="${ink}" stroke-width="2.4"/>`;
const shadow = (rx = 50) => `<ellipse cx="100" cy="192" rx="${rx}" ry="8" fill="#000" opacity=".35"/>`;
const faceSvg = (cx, cy, w, h) => `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${C.skin}" stroke="${ink}" stroke-width="2.8"/><ellipse cx="${cx - w * 0.28}" cy="${cy + h * 0.14}" rx="${w * 0.12}" ry="${h * 0.09}" fill="${C.redHi}" opacity=".55"/><ellipse cx="${cx + w * 0.28}" cy="${cy + h * 0.14}" rx="${w * 0.12}" ry="${h * 0.09}" fill="${C.redHi}" opacity=".55"/>`;
const eyesSvg = (cx, cy, d = 14, state = 'idle') => {
  if (state === 'dizzy') return [-d, d].map((o) => `<path d="M${cx + o} ${cy} m0 0 a2 2 0 1 1 3 2 a4 4 0 1 1 -6 -3 a6.5 6.5 0 1 1 9 5" stroke="${ink}" stroke-width="1.6" fill="none"/>`).join('');
  const ry = state === 'glad' ? 2.4 : 3.4;
  const glint = state === 'glad' ? '' : `<circle cx="${cx - d - 0.9}" cy="${cy - 1.2}" r="1" fill="#fff"/><circle cx="${cx + d - 0.9}" cy="${cy - 1.2}" r="1" fill="#fff"/>`;
  const glad = state === 'glad' ? [-d, d].map((o) => `<path d="M${cx + o - 4} ${cy + 1} q4 -6 8 0" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('') : '';
  return state === 'glad' ? glad : `<g class="eyes"><ellipse cx="${cx - d}" cy="${cy}" rx="2.8" ry="${ry}" fill="${ink}"/><ellipse cx="${cx + d}" cy="${cy}" rx="2.8" ry="${ry}" fill="${ink}"/>${glint}</g>`;
};
const smile = (cx, cy, w = 8, open = false) => (open ? `<path d="M${cx - w} ${cy} q${w} ${w * 1.5} ${w * 2} 0 q-${w} 4 -${w * 2} 0Z" fill="${C.red}" stroke="${ink}" stroke-width="2"/>` : `<path d="M${cx - w} ${cy} q${w} ${w * 0.9} ${w * 2} 0" stroke="${C.red}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
const wrap = (inner, size, cls = '') => `<svg class="person ${cls}" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true" overflow="visible">${inner}</svg>`;

// ---------------------------------------------------------------------------------------------- Tott
export function tottSvg(size = 200, state = 'idle') {
  const up = state === 'glad';
  const arms = up
    ? `${sleeve(60, 140, 44, 108, '#5E7C93', 16)}${sleeve(140, 140, 156, 108, '#5E7C93', 16)}${mitten(42, 102, C.redHi, -20)}${mitten(158, 102, C.redHi, 20)}`
    : state === 'thinking'
      ? `${mitten(62, 170, C.redHi)}${sleeve(140, 150, 120, 134, '#5E7C93', 16)}${mitten(118, 130, C.redHi)}`
      : state === 'working'
        ? `${mitten(62, 170, C.redHi)}${sleeve(140, 150, 156, 172, '#5E7C93', 16)}${mitten(158, 176, C.redHi)}`
        : `${mitten(62, 170, C.redHi)}${mitten(138, 170, C.redHi)}`;
  const tilt = state === 'thinking' ? 6 : state === 'dizzy' ? -9 : 0;
  const eyes = state === 'glad' ? eyesSvg(100, 84, 14, 'glad') : eyesSvg(100, 84, 14, state === 'dizzy' ? 'dizzy' : 'idle');
  const puff = state === 'glad' ? 'transform="translate(100 120) scale(1.06) translate(-100 -120)"' : '';
  return wrap(`${shadow(52)}<g class="torso"><path d="M52 188 C48 140 62 118 100 118 C138 118 152 140 148 188Z" fill="#5E7C93" stroke="${ink}" stroke-width="3"/>
  <path d="M70 132 C90 142 110 142 130 132" stroke="${C.gold}" stroke-width="3" fill="none"/><circle cx="100" cy="150" r="5" fill="url(#g-gold)" stroke="${ink}" stroke-width="1.6"/>
  <path d="M62 176 C78 184 122 184 138 176" stroke="rgba(14,11,15,.25)" stroke-width="2" fill="none"/>${boots()}${arms}</g>
  <g class="head" transform="rotate(${tilt} 100 120)"><circle cx="100" cy="92" r="30" fill="${C.skin}" stroke="${ink}" stroke-width="3"/>
  <g ${puff}><path d="M68 98 C64 138 82 152 100 152 C118 152 136 138 132 98 C122 112 112 108 100 108 C88 108 78 112 68 98Z" fill="${C.cream}" stroke="${ink}" stroke-width="3"/><path d="M84 124 q6 6 12 2 M104 128 q6 4 12 -2" stroke="#d8c9aa" stroke-width="2" fill="none"/></g>
  <circle cx="100" cy="98" r="9" fill="#E9A48C" stroke="${ink}" stroke-width="2.4"/><circle cx="97" cy="94" r="2.4" fill="#fff" opacity=".8"/>
  ${eyes}
  <path d="M64 80 C60 40 84 14 112 8 C106 22 124 26 136 80 C120 66 80 66 64 80Z" fill="url(#g-redl)" stroke="${ink}" stroke-width="3"/>
  <g class="tassel"><path d="M112 8 C124 0 140 4 142 20 C132 12 124 14 112 8Z" fill="${C.cream}" stroke="${ink}" stroke-width="2.4"/><circle cx="142" cy="21" r="6" fill="${C.cream}" stroke="${ink}" stroke-width="2"/></g>
  <path d="M64 80 C80 70 120 70 136 80" stroke="${C.gold}" stroke-width="3.4" fill="none"/>
  ${[78, 92, 106, 120].map((x, i) => `<circle cx="${x}" cy="${72 - (i % 2) * 2}" r="2.4" fill="${C.cream}"/>`).join('')}
  <path d="M74 36 C78 22 90 14 98 12" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/></g>`, size, `tott ${state}`);
}

// -------------------------------------------------------------------------------------------- Audrey
export function audreySvg(size = 200, state = 'idle') {
  const up = state === 'glad';
  const arms = up
    ? `${sleeve(66, 146, 46, 112, C.skyLo, 16)}${sleeve(134, 146, 154, 112, C.skyLo, 16)}${mitten(44, 106, C.cream, -20)}${mitten(156, 106, C.cream, 20)}`
    : state === 'thinking' ? `${mitten(60, 168, C.cream)}${sleeve(140, 152, 118, 138, C.skyLo, 16)}${mitten(116, 136, C.cream)}` : `${mitten(60, 168, C.cream)}${mitten(140, 168, C.cream)}`;
  return wrap(`${shadow(50)}<path d="M138 70 C170 76 176 120 156 150 C150 128 148 100 132 90Z" fill="${CAST.audrey.hair}" stroke="${ink}" stroke-width="3"/>
  <g class="torso"><path d="M54 190 C50 146 64 122 100 122 C136 122 150 146 146 190Z" fill="${C.skyLo}" stroke="${ink}" stroke-width="3"/>
  <path d="M66 190 C66 156 76 140 100 140 C124 140 134 156 134 190Z" fill="url(#g-lacq)" stroke="${C.gold}" stroke-width="2.4"/>
  <path d="M72 182 H128" stroke="${C.gold}" stroke-width="2"/>${[84, 100, 116].map((x) => `<circle cx="${x}" cy="168" r="2.2" fill="${C.cream}"/>`).join('')}${boots()}${arms}</g>
  <g class="head" transform="rotate(${state === 'thinking' ? 6 : 0} 100 120)"><path d="M66 96 C60 56 140 56 134 96 C128 80 76 80 66 96Z" fill="${CAST.audrey.hair}" stroke="${ink}" stroke-width="3"/>
  ${faceSvg(100, 100, 66, 70)}
  <path d="M62 78 C58 36 82 22 100 22 C118 22 142 36 138 78 C126 62 74 62 62 78Z" fill="url(#g-b)" stroke="${ink}" stroke-width="3"/>
  ${[76, 90, 104, 118, 130].map((x, i) => `<circle cx="${x}" cy="${46 + (i % 2) * 4}" r="3.2" fill="${C.cream}"/>`).join('')}
  <rect x="60" y="72" width="80" height="9" rx="4.5" fill="url(#g-cream)" stroke="${ink}" stroke-width="2.4"/>
  <path d="M67 84 C76 78 88 86 100 90 C112 86 124 78 133 84 C132 92 124 90 118 91 C110 93 90 93 82 91 C76 90 68 92 67 84Z" fill="${CAST.audrey.hair}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
  ${eyesSvg(100, 100, 15, state)}<path d="M81 96 l-4 -3 M119 96 l4 -3" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>${smile(100, 118, state === 'glad' ? 9 : 7, state === 'glad')}
  <path d="M70 34 C76 28 86 24 94 24" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/></g>`, size, `audrey ${state}`);
}

// ---------------------------------------------------------------------------------------------- Ylva
export function ylvaSvg(size = 200, state = 'idle', warm = false) {
  const mit = warm ? '#E9A9A0' : '#B9C9E6';
  const up = state === 'glad';
  const arms = up ? `${sleeve(60, 150, 46, 116, '#1A141C', 18)}${sleeve(140, 150, 154, 116, '#1A141C', 18)}${mitten(44, 108, mit, -20)}${mitten(156, 108, mit, 20)}` : `<g class="${warm ? '' : 'shiver'}">${mitten(62, 168, mit)}${mitten(138, 168, mit)}</g>`;
  return wrap(`${shadow(54)}<g class="torso"><path d="M46 190 C40 140 60 116 100 116 C140 116 160 140 154 190Z" fill="url(#g-lacq)" stroke="${ink}" stroke-width="3"/>
  <path d="M64 190 C60 150 74 134 100 134 C126 134 140 150 136 190Z" fill="${C.cream}" stroke="${ink}" stroke-width="3"/>
  <g stroke="${ink}" stroke-width="1.4">${cScroll(80, 150, 9, 0, 5, C.sky)}${cScroll(120, 150, 9, 180, 5, C.sky)}</g>${rosette(100, 164, 16, C.cream, C.sky)}${boots()}${arms}</g>
  <g class="head" transform="rotate(${state === 'thinking' ? 5 : 0} 100 120)"><circle cx="100" cy="32" r="17" fill="#B9B4BE" stroke="${ink}" stroke-width="3"/><path d="M94 24 q6 -6 12 0" stroke="#fff" stroke-width="3" opacity=".4" fill="none"/>
  <path d="M60 92 C56 50 72 26 100 26 C128 26 144 50 140 92 C134 70 66 70 60 92Z" fill="#B9B4BE" stroke="${ink}" stroke-width="3"/>
  ${faceSvg(100, 92, 50, 56)}
  <path d="M60 66 C74 48 126 48 140 66 C136 74 120 62 100 62 C80 62 64 74 60 66Z" fill="url(#g-redl)" stroke="${ink}" stroke-width="2.4"/>
  <g fill="none" stroke="${ink}" stroke-width="3"><circle cx="84" cy="90" r="11"/><circle cx="116" cy="90" r="11"/><path d="M95 90 H105"/></g><g fill="${C.skyHi}" opacity=".28"><circle cx="84" cy="90" r="10"/><circle cx="116" cy="90" r="10"/></g>
  ${eyesSvg(100, 90, 16, state)}${smile(100, 108, state === 'glad' ? 10 : 8, state === 'glad')}</g>`, size, `ylva ${state}`);
}

// ------------------------------------------------------------------------------ the children and parents
const HAIRSTYLES = {
  long: (c) => `<path d="M58 70 C50 100 50 140 62 160 C72 150 74 130 72 100Z M142 70 C150 100 150 140 138 160 C128 150 126 130 128 100Z" fill="${c}" stroke="${ink}" stroke-width="3"/>`,
  bun: (c) => `<circle cx="100" cy="30" r="17" fill="${c}" stroke="${ink}" stroke-width="3"/>`,
  short: () => '', swept: () => '', ponytail: () => '',
};
const hairTop = (c, style) => {
  if (style === 'swept') return `<path d="M64 84 C58 38 100 18 138 50 C140 60 132 62 128 60 C112 50 84 60 80 84Z" fill="${c}" stroke="${ink}" stroke-width="3"/>`;
  if (style === 'short') return `<path d="M64 84 C58 44 80 28 100 28 C122 28 142 44 136 84 C128 62 112 56 100 56 C86 56 72 62 64 84Z" fill="${c}" stroke="${ink}" stroke-width="3"/>`;
  return `<path d="M64 88 C56 36 144 36 136 88 C128 62 112 54 100 54 C86 54 72 62 64 88Z" fill="${c}" stroke="${ink}" stroke-width="3"/>`;
};
const LOOKS = {
  mia: { coat: C.red, trim: C.cream, hat: null, dots: true },
  luke: { coat: '#3F7FB3', trim: C.lacq, hat: null },
  olivia: { coat: C.lacq, trim: C.redHi, hat: null, scarf: C.cream },
  hugh: { coat: C.red, trim: C.cream, hat: { col: C.redHi, band: C.sky }, scarf: '#9a9aa6' },
  bella: { coat: '#4C86B3', trim: C.cream, hat: null, shawl: C.sky },
  tristan: { coat: C.lacq, trim: C.gold, hat: { col: '#2a2230', band: C.lacq, fur: true }, scarf: C.redHi },
  mommy: { coat: C.lacq, trim: C.gold, hat: null, lantern: true },
  daddy: { coat: '#7a1a1e', trim: C.lacq, hat: null, lantern: true, stripe: true },
};
export function personSvg(id, size = 200, state = 'idle') {
  const cast = CAST[id], look = LOOKS[id];
  if (!cast || !look) return '';
  const up = state === 'glad';
  const mit = look.coat === C.lacq ? C.cream : C.cream;
  const arms = up ? `${sleeve(62, 146, 46, 112, look.coat, 17)}${sleeve(138, 146, 154, 112, look.coat, 17)}${mitten(44, 106, mit, -20)}${mitten(156, 106, mit, 20)}`
    : look.lantern ? `${mitten(60, 168, mit)}${sleeve(140, 150, 150, 160, look.coat, 16)}${mitten(150, 164, mit)}<path d="M150 150 V128" stroke="${ink}" stroke-width="2"/><g transform="translate(150 118)"><circle r="22" fill="rgba(246,215,122,.35)"/><rect x="-8" y="-4" width="16" height="22" rx="4" fill="${C.goldHi}" stroke="${ink}" stroke-width="2"/><path d="M-9 -4 L0 -12 L9 -4Z" fill="${C.red}" stroke="${ink}" stroke-width="2"/></g>`
      : `${mitten(60, 168, mit)}${mitten(140, 168, mit)}`;
  const coat = `<path d="M54 190 C50 144 64 122 100 122 C136 122 150 144 146 190Z" fill="${look.coat}" stroke="${ink}" stroke-width="3"/>
    <path d="M100 124 V190" stroke="${look.trim}" stroke-width="4" opacity=".85"/><path d="M58 182 H142" stroke="${look.trim}" stroke-width="5"/>
    ${[142, 156, 170].map((y) => `<circle cx="108" cy="${y}" r="3" fill="url(#g-gold)" stroke="${ink}" stroke-width="1"/>`).join('')}
    ${look.dots ? [72, 84, 116, 128].map((x, i) => `<circle cx="${x}" cy="${150 + (i % 2) * 14}" r="3" fill="${C.cream}"/>`).join('') : ''}
    ${look.stripe ? `<path d="M56 160 H144 M56 172 H144" stroke="${C.lacq}" stroke-width="4"/>` : ''}
    ${look.scarf ? `<path d="M72 124 C90 140 110 140 128 124 L130 138 C110 152 90 152 70 138Z" fill="${look.scarf}" stroke="${ink}" stroke-width="2.6"/>` : ''}
    ${look.shawl ? `<path d="M56 140 C80 126 120 126 144 140 L136 168 C110 150 90 150 64 168Z" fill="${look.shawl}" stroke="${ink}" stroke-width="2.6"/>${rosette(100, 150, 12, C.cream, C.sky)}` : ''}`;
  const hat = look.hat ? `<path d="M62 74 C58 30 142 30 138 74 C124 62 76 62 62 74Z" fill="${look.hat.col}" stroke="${ink}" stroke-width="3"/><rect x="60" y="68" width="80" height="11" rx="5" fill="${look.hat.band}" stroke="${ink}" stroke-width="2.4"/>${look.hat.fur ? `<path d="M60 68 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0" stroke="${ink}" stroke-width="2.6" fill="#d8d0c8"/>` : `<circle cx="100" cy="30" r="7" fill="${C.cream}" stroke="${ink}" stroke-width="2"/>`}` : '';
  const hairCol = cast.hair;
  const ty = cast.style === 'long' ? 0 : 0;

  return wrap(`${shadow(48)}${HAIRSTYLES[cast.style]?.(hairCol) || ''}<g class="torso">${coat}${boots()}${arms}</g>
  <g class="head" transform="rotate(${state === 'thinking' ? 6 : 0} 100 120)">${faceSvg(100, 100, 62, 66)}${look.hat ? hat : hairTop(hairCol, cast.style)}
  ${eyesSvg(100, 100, 14, state)}${smile(100, 116, state === 'glad' ? 9 : 7, state === 'glad')}<path d="M72 54 C78 46 88 42 96 42" stroke="#fff" stroke-width="4" fill="none" opacity=".3" stroke-linecap="round"/></g>`, size, `kid ${id} ${state}`);
}
export const FIGURES = { tott: tottSvg, audrey: audreySvg, ylva: ylvaSvg };
export const figureSvg = (id, size = 200, state = 'idle', opts) => (FIGURES[id] ? FIGURES[id](size, state, opts) : personSvg(id, size, state));

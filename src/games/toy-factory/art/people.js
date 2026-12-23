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
// A girl of five or six in a folk dress: red bodice and skirt, a white apron painted with a flower, blue sleeves and cap,
// round open eyes, a golden ponytail with a red ribbon, mittens with a thumb.
const gMitten = (x, y, col, rot = 0, flip = 1) => `<g transform="rotate(${rot} ${x} ${y})"><ellipse cx="${x + 9 * flip}" cy="${y - 3}" rx="5.5" ry="8" transform="rotate(${28 * flip} ${x + 9 * flip} ${y - 3})" fill="${col}" stroke="${ink}" stroke-width="2.2"/><ellipse cx="${x}" cy="${y}" rx="12.5" ry="11.5" fill="${col}" stroke="${ink}" stroke-width="2.4"/><path d="M${x - 11} ${y + 5} H${x + 8}" stroke="${C.skyLo}" stroke-width="3.4"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="4" ry="2.4" fill="#fff" opacity=".5"/></g>`;
const bigEyes = (cx, cy, d, state) => {
  if (state === 'glad') return [-d, d].map((o) => `<path d="M${cx + o - 5.5} ${cy + 2} q5.5 -8 11 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('');
  const look = state === 'thinking' ? [2.2, -2] : [0, 0.4];
  return [-d, d].map((o) => `<g class="eye"><ellipse cx="${cx + o}" cy="${cy}" rx="6" ry="7" fill="#fff" stroke="${ink}" stroke-width="1.8"/><circle cx="${cx + o + look[0]}" cy="${cy + look[1]}" r="4.2" fill="#3A2A2E"/><circle cx="${cx + o + look[0]}" cy="${cy + look[1]}" r="2.3" fill="${ink}"/><circle cx="${cx + o + look[0] - 1.5}" cy="${cy + look[1] - 2}" r="1.5" fill="#fff"/></g>`).join('')
    + [-d, d].map((o) => `<path d="M${cx + o - 7} ${cy - 11} q7 -5 14 0" stroke="#B88A3E" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('');
};
export function audreySvg(size = 200, state = 'idle') {
  const up = state === 'glad';
  const arms = up
    ? `${sleeve(66, 148, 46, 114, C.skyLo, 16)}${sleeve(134, 148, 154, 114, C.skyLo, 16)}${gMitten(44, 108, C.cream, -20, -1)}${gMitten(156, 108, C.cream, 20, 1)}`
    : state === 'thinking' ? `${gMitten(60, 170, C.cream, 0, -1)}${sleeve(138, 152, 118, 138, C.skyLo, 16)}${gMitten(114, 134, C.cream, -10, -1)}`
      : state === 'point' ? `${gMitten(60, 170, C.cream, 0, -1)}${sleeve(134, 150, 172, 130, C.skyLo, 16)}<path d="M178 122 L198 110" stroke="${ink}" stroke-width="11" stroke-linecap="round"/><path d="M178 122 L198 110" stroke="${C.cream}" stroke-width="6" stroke-linecap="round"/>${gMitten(172, 130, C.cream, -30, 1)}`
        : state === 'hold' ? `${sleeve(66, 152, 74, 168, C.skyLo, 16)}${sleeve(134, 152, 126, 168, C.skyLo, 16)}<g transform="rotate(-5 100 162)"><rect x="68" y="142" width="64" height="44" rx="4" fill="url(#g-cream)" stroke="${ink}" stroke-width="2.6"/><path d="M76 154 H124 M76 162 H116 M76 170 H108" stroke="#8a6a3a" stroke-width="2" stroke-linecap="round"/><circle cx="118" cy="176" r="6" fill="${C.redHi}" stroke="${ink}" stroke-width="1.8"/></g>${gMitten(68, 170, C.cream, 0, -1)}${gMitten(132, 170, C.cream, 0, 1)}`
          : `${gMitten(60, 170, C.cream, 0, -1)}${gMitten(140, 170, C.cream, 0, 1)}`;
  const gold = CAST.audrey.hair;
  const tail = `<g class="tail"><path d="M134 66 C176 62 190 112 168 158 C164 170 152 176 146 166 C158 140 156 108 136 94Z" fill="${gold}" stroke="${ink}" stroke-width="3"/><path d="M150 84 C168 94 172 124 160 154 M144 94 C156 108 156 130 150 150" stroke="#C99A36" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M158 76 C170 82 176 96 174 108" stroke="#fff" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/></g>`;
  const ribbon = `<g class="ribbon" transform="translate(8 2) rotate(-8 134 82)"><path d="M134 80 C124 66 120 82 134 82 C148 82 146 66 134 80Z" fill="${C.redHi}" stroke="${ink}" stroke-width="2.2"/><path d="M134 82 q-6 14 -2 22 M134 82 q8 12 6 20" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M134 82 q-6 14 -2 22 M134 82 q8 12 6 20" stroke="${C.redHi}" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="134" cy="81" r="3.6" fill="${C.red}" stroke="${ink}" stroke-width="1.8"/></g>`;
  const dress = `<g class="torso">
  <path d="M50 190 C46 156 62 126 100 126 C138 126 154 156 150 190Z" fill="url(#g-redl)" stroke="${ink}" stroke-width="3"/>
  <path d="M56 184 H144" stroke="${C.gold}" stroke-width="4"/><path d="M58 178 H142" stroke="${ink}" stroke-width="1.4" stroke-dasharray="1 7" stroke-linecap="round"/>
  <path d="M78 190 C76 164 82 142 100 140 C118 142 124 164 122 190Z" fill="url(#g-cream)" stroke="${ink}" stroke-width="2.6"/>
  <g transform="translate(100 164)"><g stroke="${ink}" stroke-width="1.2">${cScroll(-9, 4, 7, 0, 4, C.sky)}${cScroll(9, 4, 7, 180, 4, C.sky)}</g><circle r="5" fill="${C.redHi}" stroke="${ink}" stroke-width="1.4"/><circle r="1.8" fill="${C.goldHi}"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${(Math.cos(a * Math.PI / 180) * 8.4).toFixed(1)}" cy="${(Math.sin(a * Math.PI / 180) * 8.4).toFixed(1)}" rx="3.6" ry="2.4" transform="rotate(${a} ${(Math.cos(a * Math.PI / 180) * 8.4).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * 8.4).toFixed(1)})" fill="${C.cream}" stroke="${ink}" stroke-width="1"/>`).join('')}</g>
  <path d="M70 128 C80 140 120 140 130 128" stroke="${C.gold}" stroke-width="3" fill="none"/><path d="M76 134 L84 146 M124 134 L116 146" stroke="${C.goldHi}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M62 176 C80 172 90 182 98 178" stroke="rgba(255,255,255,.14)" stroke-width="5" fill="none" stroke-linecap="round"/>${boots()}${arms}</g>`;
  const mouth = state === 'glad' || state === 'point' ? `<path d="M90 114 q10 14 20 0 q-10 5 -20 0Z" fill="${C.red}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M95 118 q5 4 10 0" stroke="#E9807A" stroke-width="2" fill="none"/>`
    : state === 'thinking' ? `<path d="M94 116 q6 3 12 -1" stroke="${C.red}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
      : `<path d="M91 114 q9 9 18 0" stroke="${C.red}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  return wrap(`${shadow(50)}${tail}${dress}
  <g class="head" transform="rotate(${state === 'thinking' ? 5 : 0} 100 120)"><path d="M64 100 C54 56 146 56 136 100 C132 82 70 82 64 100Z" fill="${gold}" stroke="${ink}" stroke-width="3"/>
  ${faceSvg(100, 102, 68, 70)}
  <path d="M62 78 C58 36 82 22 100 22 C118 22 142 36 138 78 C126 62 74 62 62 78Z" fill="url(#g-b)" stroke="${ink}" stroke-width="3"/>
  ${[76, 90, 104, 118, 130].map((x, i) => `<circle cx="${x}" cy="${46 + (i % 2) * 4}" r="3.2" fill="${C.cream}"/>`).join('')}
  <rect x="60" y="72" width="80" height="9" rx="4.5" fill="url(#g-cream)" stroke="${ink}" stroke-width="2.4"/>
  <path d="M66 86 C76 76 88 84 100 90 C112 84 124 76 134 86 C132 94 124 90 118 91 C110 93 90 93 82 91 C76 90 68 94 66 86Z" fill="${gold}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M78 84 C84 80 90 84 94 88 M122 84 C116 80 110 84 106 88" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>
  ${bigEyes(100, 103, 15, state)}${mouth}
  <path d="M70 34 C76 28 86 24 94 24" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>${ribbon}</g>`, size, `audrey ${state}`);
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

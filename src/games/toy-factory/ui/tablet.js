import { bindPress } from '../../../press.js';
import { h } from './dom.js';
import { ICONS } from './icons.js';

/**
 * A tablet: a lacquered door-plate button. opts: { label, icon, kind: ''|'primary'|'big'|'row'|'sm', name (hook name),
 * onPress, repeat, w, h, label2 }. Every label is also the accessible name.
 */
export function tablet(doc, { label, icon, kind = '', name, onPress, repeat = false, w, hh, sub, aria } = {}) {
  const b = h(doc, 'button', `tab ${kind}`.trim(), '', { type: 'button', 'aria-label': aria || label, 'data-btn': name });
  if (icon) b.insertAdjacentHTML('beforeend', ICONS[icon] || '');
  if (label) b.insertAdjacentHTML('beforeend', `<span class="lab">${label}${sub ? `<small class="sub">${sub}</small>` : ''}</span>`);
  if (w) b.style.setProperty('--w', typeof w === 'number' ? `${w}px` : w);
  if (hh) b.style.setProperty('--h', `${hh}px`);
  if (onPress) bindPress(b, (e) => { if (b.disabled || b.classList.contains('off')) return; onPress(e); }, { repeat });
  return b;
}
export const setLabel = (b, text) => { const l = b.querySelector('.lab'); if (l) l.textContent = text; b.setAttribute('aria-label', text); };

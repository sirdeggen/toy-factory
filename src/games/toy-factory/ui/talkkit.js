// A picture scene: a painted picture filling the screen, people standing in it, and the speech plaque below.
import { h } from './dom.js';
import { backdrop } from './backdrop.js';
import { tablet } from './tablet.js';
import { hud } from './hud.js';
import { paintPicture, LIVE_OF } from '../art/pictures.js';
import { figureSvg } from '../art/people.js';
import { isCompact } from '../layout.js';

export const plaqueHeight = () => (isCompact(innerWidth, innerHeight) ? 92 : innerWidth < 560 ? 274 : innerHeight > innerWidth ? 214 : 176);

/**
 * opts: { pic, night, title, sub, hint, read }. Returns { el, setPic, setFigures, setLine, plaque, next, speaker, hud }.
 * The plaque's Next tablet calls opts.onNext; the speaker icon and the text repeat the line.
 */
export function talkKit(app, opts = {}) {
  const { doc } = app;
  const el = h(doc, 'div', `scene talkscene ${opts.cls || ''}`);
  let pic = opts.pic; let night = opts.night || 1; let live = null; let liveKey = null;
  const area = () => Math.max(300, el.clientHeight - (opts.noPlaque ? 0 : plaqueHeight() + 32 + (parseFloat(getComputedStyle(el).paddingBottom) || 0)));
  const bd = backdrop(app, el, (g, W, Hh, layer) => paintPicture(pic, g, W, Hh, layer, { A: area(), night }), { live: LIVE_OF(pic) });
 
  const H = hud(app, { title: opts.title || '', sub: opts.sub || '', hint: !!opts.hint, read: opts.read !== false, onHint: opts.onHint });
  const figs = h(doc, 'div', 'figs');
  const plaque = h(doc, 'div', 'plaque frame');
  const name = h(doc, 'span', 'name');
  const text = h(doc, 'div', 'text', '', { role: 'button', tabindex: '0', 'aria-label': 'Read again' });
  const speaker = tablet(doc, { label: 'Read', icon: 'read', name: 'read2', aria: 'Read again', onPress: () => app.readAgain() });
  const next = tablet(doc, { label: opts.nextLabel || 'Next', icon: 'next', kind: 'primary', name: 'talk-next', onPress: () => opts.onNext?.() });
  next.style.setProperty('--w', '96px');
  plaque.append(name, text, speaker, next);
  text.addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  el.append(H.el, figs);
  if (!opts.noPlaque) el.append(plaque);
  app.setSink((line) => { if (!line) { text.textContent = ''; name.textContent = ''; return; } name.textContent = line.name || ''; text.textContent = line.text; plaque.classList.remove('flip'); void plaque.offsetWidth; plaque.classList.add('flip'); });
  const api = {
    el, plaque, next, speaker, hud: H, figs, text,
    setPic(key, n = night) { if (key === pic && n === night) return; pic = key; night = n; bd.redraw(); el.classList.remove('fadepic'); void el.offsetWidth; el.classList.add('fadepic'); },
    setFigures(list, state = 'idle') {
      figs.replaceChildren(...list.map((id, i) => { const f = h(doc, 'div', `fig fig${i} n${list.length} ${id}`, figureSvg(id, 260, state)); f.dataset.who = id; return f; }));
    },
    setFigState(id, state) { const f = figs.querySelector(`[data-who="${id}"]`); if (f) f.innerHTML = figureSvg(id, 260, state); },
    destroy() { bd.destroy(); },
    redraw: () => bd.redraw(),
  };
  return api;
}

// Mending the chipped horse (DESIGN.md 2.4, 6.9 item 18): the cloth, then the flower, by hand.
import { h } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { talkKit } from '../ui/talkkit.js';
import { toySvg } from '../art/svg.js';
import { tileEl } from '../ui/railview.js';
import { tottSvg } from '../art/people.js';
import { afterChoice } from '../story.js';

export async function mountChip(app, params) {
  const { doc, S } = app; const story = S.story;
  const kit = talkKit(app, { pic: 'open4', night: 4, title: 'Mending', noPlaque: true, cls: 'chipscene' });
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname">Tott</span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  let phase = 'chipped'; // chipped -> wiped -> whole
  const hero = h(doc, 'div', 'hero chiphero');
  const chest = h(doc, 'div', 'chipchest chest plank'); const cloth = tileEl(doc, 'c'); const flower = tileEl(doc, 'f'); chest.append(cloth, flower);
  const done = tablet(doc, { label: 'Done', icon: 'yes', kind: 'primary', name: 'next', onPress: () => finish() }); done.hidden = true; done.classList.add('loadnext');
  const draw = () => { hero.innerHTML = phase === 'chipped' ? toySvg({ k: 'H', c: 'b', d: 2, f: 1 }, 300, { chipped: true }) : phase === 'wiped' ? toySvg({ k: 'H', c: 'b', d: 2, f: 0 }, 300, { want: { k: 'H', c: 'b', d: 2, f: 1 } }) : toySvg({ k: 'H', c: 'b', d: 2, f: 1 }, 300, { ring: true }); };
  const press = (code) => (e) => { e.preventDefault(); if (code === 'c' && phase === 'chipped') { phase = 'wiped'; app.sfx.cue('cloth'); hero.classList.add('wipe'); setTimeout(() => hero.classList.remove('wipe'), 340); } else if (code === 'f' && phase === 'wiped') { phase = 'whole'; app.sfx.cue('flower'); done.hidden = false; app.say('chip.mended'); app.sfx.cue('match'); } else if (code === 'f' && phase === 'chipped') { app.say('chip.cloth'); app.sfx.cue('knock'); cloth.classList.remove('pulsering'); void cloth.offsetWidth; cloth.classList.add('pulsering'); return; } else return; draw(); };
  cloth.addEventListener('pointerdown', press('c')); flower.addEventListener('pointerdown', press('f'));
  async function finish() { if (app.busy) return; story.mendedDone = true; story.choice.chip = 'mended'; app.save(); await app.goDest(afterChoice('chip', { ...story, choice: { ...story.choice, chip: 'sent' } }, 4)); }
  draw(); const tott = h(doc, 'div', 'chipfigs', tottSvg(220, 'working')); kit.el.append(strip, tott, hero, chest, done); app.say('chip.hand'); app.setAt({ scene: 'chip', night: 4 });
  return { el: kit.el, state: () => ({ screen: 'chip', line: app.line?.id || null, busy: false, tile: null }), tile: (c) => { const b = chest.querySelector(`[data-tile="${c}"]`); const r = b?.getBoundingClientRect(); return r ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null; }, destroy() { kit.destroy(); } };
}

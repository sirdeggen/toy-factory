import { h } from './dom.js';
import { tablet } from './tablet.js';

/**
 * The HUD (DESIGN.md 6.9): Home first at the top left, the banner plaque, then Hint, Read again, Voice, Sound at the right.
 * opts: { title, sub, hint, read }.
 */
export function hud(app, { title = '', sub = '', hint = false, read = true, onHint, back = null } = {}) {
  const { doc } = app;
  const el = h(doc, 'div', 'hud');
  el.append(tablet(doc, { label: 'Home', icon: 'home', name: 'home', onPress: () => { app.sfx.cue('tock'); app.onHome(); } }));
  const banner = h(doc, 'div', 'banner frame plank-less', `<span class="bt">${title}</span>${sub ? `<small>${sub}</small>` : ''}`);
  el.append(banner);
  const right = h(doc, 'div', 'right');
  if (back) right.append(tablet(doc, { label: 'Back', icon: 'back', name: 'back', onPress: () => { app.sfx.cue('tock'); back(); } }));
  if (hint) right.append(tablet(doc, { label: 'Hint', icon: 'hint', name: 'hint', onPress: () => { app.sfx.cue('hint'); onHint?.(); } }));
  if (read) right.append(tablet(doc, { label: 'Repeat', aria: 'Read again', icon: 'read', name: 'read', onPress: () => app.readAgain() }));
  const voice = tablet(doc, { label: 'Voice', icon: 'voice', name: 'voice', onPress: () => { app.toggle('voice'); sync(); } });
  const sound = tablet(doc, { label: 'Sound', icon: 'sound', name: 'sound', onPress: () => { app.toggle('sound'); sync(); } });
  const sync = () => { voice.classList.toggle('off-state', !app.S.set.voice); sound.classList.toggle('off-state', !app.S.set.sound); voice.setAttribute('aria-pressed', String(app.S.set.voice)); sound.setAttribute('aria-pressed', String(app.S.set.sound)); };
  sync();
  right.append(voice, sound);
  el.append(right);
  return { el, banner, setTitle(t, s = '') { banner.innerHTML = `<span class="bt">${t}</span>${s ? `<small>${s}</small>` : ''}`; }, sync };
}

/** A solid lacquer strip carrying one line of text, with its speaker icon: the "line strip" of the puzzle scenes. */
export function strip(app, cls = 'strip') {
  const { doc } = app;
  const el = h(doc, 'div', `${cls} plank`);
  const name = h(doc, 'span', 'sname');
  const text = h(doc, 'button', 'stext', '', { type: 'button', 'aria-label': 'Read again' });
  el.append(name, text);
  text.addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  return { el, set(line) { name.textContent = line?.name || ''; name.hidden = !line?.name; text.textContent = line?.text || ''; el.classList.toggle('empty', !line); } };
}

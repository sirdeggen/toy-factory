// The title scene (DESIGN.md 6.9 item 1), the New-game question and the grown-ups' note.
import { h, wait } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { hud } from '../ui/hud.js';
import { backdrop } from '../ui/backdrop.js';
import { paintPicture, LIVE_OF } from '../art/pictures.js';
import { tottSvg, audreySvg } from '../art/people.js';
import { goldFlower } from '../art/svg.js';
import { VOICE_CREDIT } from '../../../sound.js';
import { continueLabel } from '../story.js';
import { markScroller } from '../ui/scroll.js';

export async function mountTitle(app, params = {}) {
  const { doc, S } = app;
  try { await Promise.race([document.fonts?.load?.('64px "Berkshire Swash"'), wait(900)]); } catch { /* fonts API missing */ }
  const el = h(doc, 'div', 'scene titlescene');
  const bd = backdrop(app, el, (g, W, Hh, layer) => paintPicture('title', g, W, Hh, layer), { live: LIVE_OF('title') });
  const hasSave = app.hasSave();
  // top right: sound, voice, grown-ups
  const top = h(doc, 'div', 'toprow');
  const sync = () => { voice.classList.toggle('off-state', !S.set.voice); sound.classList.toggle('off-state', !S.set.sound); };
  const sound = tablet(doc, { label: 'Sound', icon: 'sound', name: 'sound', onPress: () => { app.toggle('sound'); sync(); } });
  const voice = tablet(doc, { label: 'Voice', icon: 'voice', name: 'voice', onPress: () => { app.toggle('voice'); sync(); } });
  const book = tablet(doc, { label: 'Grown-ups', icon: 'book', name: 'grownups', onPress: () => openNote() });
  sync(); top.append(book, voice, sound);
  const home = tablet(doc, { label: 'Home', icon: 'home', name: 'home', onPress: () => { app.sfx.cue('tock'); app.onHome(); } }); home.classList.add('tophome');
  // the sign that carries the name
  const sign = h(doc, 'div', 'sign frame', `<span class="rose">${rose()}</span><h1>Toy Factory</h1><span class="rose">${rose()}</span>`);
  let pressTimer = 0;
  sign.addEventListener('pointerdown', () => { clearTimeout(pressTimer); pressTimer = setTimeout(openNote, 1200); });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) sign.addEventListener(t, () => clearTimeout(pressTimer));
  const friends = h(doc, 'div', 'friends', `<div class="f audrey">${audreySvg(300, 'glad')}</div><div class="f tott">${tottSvg(210, 'idle')}</div>`);
  const row = h(doc, 'div', 'titlebtns');
  const begin = hasSave
    ? [tablet(doc, { label: 'New game', icon: 'free', kind: 'row', name: 'new', onPress: () => openConfirm() }), tablet(doc, { label: 'Continue', sub: label(), icon: 'next', kind: 'primary', name: 'continue', onPress: () => cont() }), tablet(doc, { label: 'Free play', icon: 'bench', kind: 'row', name: 'freeplay', onPress: () => app.go('hub') })]
    : [tablet(doc, { label: 'Begin', icon: 'next', kind: 'primary', name: 'begin', onPress: () => start() }), tablet(doc, { label: 'Free play', icon: 'bench', kind: 'row', name: 'freeplay', onPress: () => app.go('hub') })];
  row.append(...begin);
  el.append(sign, friends, home, top, row);
  function label() { return continueLabel(S.story); }
  async function start() { if (app.busy) return; app.sfx.cue('tock'); app.ambient.sync(); app.reset(); app.S.story.started = true; app.S.story.at = { scene: 'talk', night: 1, beat: 0, puzzle: null, key: 'prologue' }; app.save(); await app.go('talk', { key: 'prologue' }); }
  async function cont() { if (app.busy) return; app.sfx.cue('tock'); app.ambient.sync(); await app.resume(); }
  let overlay = null; let screen = 'title';
  function openConfirm() {
    if (overlay) return; screen = 'confirm'; app.sfx.cue('tock');
    overlay = h(doc, 'div', 'overlay');
    const card = h(doc, 'div', 'confirmcard frame');
    card.innerHTML = `<div class="storybook">${tottSvg(170, 'thinking')}<span class="book"></span></div><p class="q"></p>`;
    const keep = tablet(doc, { label: 'Keep my story', icon: 'book', kind: 'row', name: 'keep-story', onPress: () => closeOverlay() });
    const again = tablet(doc, { label: 'Begin again', icon: 'free', kind: 'row', name: 'confirm-new', onPress: () => { app.sfx.cue('tock'); app.reset(); app.go('title', {}, { door: true }); } });
    keep.style.setProperty('--w', '220px'); again.style.setProperty('--w', '220px');
    const bt = h(doc, 'div', 'btnrow'); bt.append(keep, again);
    const shelf = S.free.shelf.length ? h(doc, 'div', 'shelfnote', `Your ${S.free.shelf.length} toy${S.free.shelf.length > 1 ? 's' : ''} stay on the shelf.`) : null;
    card.append(...[shelf, bt].filter(Boolean)); overlay.append(card); el.append(overlay);
    app.say('confirm.say'); card.querySelector('.q').textContent = app.line?.text || '';
  }
  function openNote() {
    if (overlay) return; screen = 'grownups'; app.sfx.cue('tock');
    overlay = h(doc, 'div', 'overlay');
    const card = h(doc, 'div', 'notecard frame', `<h2>For grown-ups</h2><div class="notebody"><h3>What this teaches</h3><p>First programming without a screen full of code: a sequence of steps (order matters), loops (repeat), a question that picks what happens (if), and finding a mistake by stepping through (debugging). Toy attributes (kind, colour, marks) are the data. Gears: touching gears turn opposite ways, idlers, tooth ratio and speed, chains. It also practises close comparison with a picture, and mending.</p><h3>A question to talk about</h3><p>"Which tile did Tott need twice? Could one tile do the job of two?" or "What happens if you swap two tiles?"</p><h3>Something to do away from the screen</h3><p>Wrap something small in paper for someone, or sort a handful of buttons by colour, then by size, saying the rule aloud. A real pair of gears (two jar lids with cardboard teeth) shows the opposite turning.</p><h3>Credits</h3><p>Code-drawn art, sound and story made for Audrey. Fonts: Berkshire Swash and Andika (SIL Open Font Licence, files in the fonts folder). ${VOICE_CREDIT}</p></div>`);
    markScroller(card.querySelector('.notebody'));
    const close = tablet(doc, { label: 'Close', icon: 'close', name: 'close', onPress: () => closeOverlay() }); close.classList.add('closebtn');
    card.append(close); overlay.append(card); el.append(overlay);
  }
  function closeOverlay() { overlay?.remove(); overlay = null; screen = 'title'; app.sfx.cue('tock'); }
  if (params.confirm && hasSave) setTimeout(() => openConfirm(), 250); else setTimeout(() => app.say('title.say', { speak: true }), 400);
  return {
    el, state: () => ({ screen, line: app.line?.id || null, busy: false, puzzleId: null }),
    destroy() { bd.destroy(); clearTimeout(pressTimer); },
  };
}
const rose = () => `<svg viewBox="0 0 60 60" width="44" height="44" aria-hidden="true">${goldFlower(30, 30, 26)}</svg>`;

// Visiting what she has built: the Sleigh and the Pattern Wall (DESIGN.md 5.1, 5.2, 6.9 items 15 and 16).
import { h, centre } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { talkKit } from '../ui/talkkit.js';
import { toySvg } from '../art/svg.js';
import { sleighSvg, loadedParcels } from '../art/sleigh.js';
import { renderTree } from '../ui/railview.js';
import { parse } from '../machine.js';
import { PUZZLES, byId, crates } from '../puzzles.js';
import { parseToy } from '../art/toytext.js';
import { WORDS, LINES } from '../lines.js';
import { CHILD } from '../story.js';
import { CAST } from '../../../cast.js';
import { gearSvg } from '../art/svg.js';

const num2 = (n) => String(n).padStart(2, '0');

export async function mountSleigh(app, params = {}) {
  const { doc, S } = app; const story = S.story;
  const kit = talkKit(app, { pic: `yard${Math.max(1, Math.min(6, params.night || app.night()))}`, night: params.night || app.night(), title: 'The sleigh', noPlaque: true, cls: 'sleighvisit' });
  const host = h(doc, 'div', 'sleighhost big visit'); const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname">Ylva</span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  let placing = null; let card = null;
  const parcels = loadedParcels(story);
  function draw() {
    host.innerHTML = sleighSvg(parcels, { seat: story.choice.seat === 'toy' ? story.choice.seatToy : 'empty', extras: S.sleigh.extras, spare: story.choice.spare === 'gave', chipped: story.choice.chip === 'sent' && !story.done['returned-toys'], width: 640 });
    // invisible buttons over each parcel stack, the seat and the four hooks
    const svg = host.querySelector('svg'); void svg;
  }
  draw();
  const list = h(doc, 'div', 'parcellist');
  PUZZLES.filter((p) => story.loaded.includes(p.id)).forEach((p, i) => { const b = tablet(doc, { label: `${p.n}`, kind: 'sm', name: `parcel:${i}`, aria: `Parcel: ${p.title}`, onPress: () => openCard(p) }); b.classList.add('pbtn'); list.append(b); });
  const hooks = h(doc, 'div', 'hooks'); [0, 1, 2, 3].forEach((i) => { const ex = S.sleigh.extras.find((e) => e.hook === i); const b = tablet(doc, { label: '', kind: 'sm', name: `hook:${i}`, aria: `Hook ${i + 1}${ex ? ', a toy hangs here' : ''}`, onPress: () => { if (placing) { S.sleigh.extras = S.sleigh.extras.filter((e) => e.hook !== i).concat([{ hook: i, toy: { ...placing } }]).slice(0, 4); app.save(); placing = null; app.sfx.cue('drop'); render(); } else if (ex) { S.sleigh.extras = S.sleigh.extras.filter((e) => e.hook !== i); app.save(); render(); } } }); b.insertAdjacentHTML('beforeend', ex ? toySvg(ex.toy, 44) : '<i class="hookdot"></i>'); hooks.append(b); });
  const tray = h(doc, 'div', 'shelftray');
  S.free.shelf.forEach((t, i) => { const b = tablet(doc, { label: '', kind: 'sm toytab', name: `shelf:${i}`, aria: 'A toy of mine', onPress: () => { placing = { ...t }; render(); } }); b.insertAdjacentHTML('beforeend', toySvg(t, 52)); tray.append(b); });
  const back = tablet(doc, { label: 'Back', icon: 'back', kind: 'big', name: 'back', onPress: () => app.go(params.from === 'hub' ? 'hub' : 'rest', { night: params.night || app.night(), ending: params.ending, noPause: true }) });
  const wall = tablet(doc, { label: 'Wall', icon: 'wall', kind: 'big', name: 'hub:wall', onPress: () => app.go('wall', { from: 'sleigh', night: params.night, ending: params.ending }) });
  const bar = h(doc, 'div', 'visitbar'); bar.append(back, wall);
  kit.el.append(strip, host, list, hooks, tray, bar);
  function render() { draw(); tray.classList.toggle('placing', !!placing); hooks.classList.toggle('placing', !!placing); }
  function openCard(p) {
    card?.remove(); const child = CAST[CHILD[p.ch]]; const c = (crates(p)[0] || {}); const want = (c.want || p.parcel || 'Hr0-').split(' ');
    card = h(doc, 'div', 'overlay'); const f = h(doc, 'div', 'parcelcard frame');
    f.innerHTML = `<h2>${p.title}</h2><p class="who">For ${child?.name || 'a child'} of Isby</p><div class="trow">${want.map((t) => toySvg(parseToy(t), 74)).join('')}</div>`;
    const done = story.done[p.id]; const pat = h(doc, 'div', 'patstrip');
    if (done?.rail) { renderTree(doc, pat, parse(done.rail)); pat.classList.add('mini'); }
    f.append(pat);
    const watch = tablet(doc, { label: 'Watch', icon: 'watch', kind: 'row', name: 'watch', onPress: () => app.go(p.kind === 'gear' ? 'gear' : 'line', { puzzle: p.id, watch: true, from: 'sleigh' }) });
    const close = tablet(doc, { label: 'Close', icon: 'close', kind: 'row', name: 'close', onPress: () => { card.remove(); card = null; } });
    const bt = h(doc, 'div', 'btnrow'); bt.append(watch, close); f.append(bt); card.append(f); kit.el.append(card);
  }
  app.say('sleigh.say'); app.setAt({ scene: 'rest', night: app.night() });
  return { el: kit.el, state: () => ({ screen: 'sleigh', line: app.line?.id || null, busy: false }), parcel: (i) => centre(list.children[i]), destroy() { kit.destroy(); } };
}

export async function mountWall(app, params = {}) {
  const { doc, S } = app; const story = S.story;
  const kit = talkKit(app, { pic: 'hub', night: 6, title: 'The Wall', noPlaque: true, cls: 'wallvisit' });
  const frame = h(doc, 'div', 'wallframe frame'); const seals = h(doc, 'div', 'seals'); const grid = h(doc, 'div', 'strips');
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname">Ylva</span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  WORDS.filter((w) => story.words.includes(w)).forEach((w) => { const b = h(doc, 'button', 'seal', `<span>${w}</span>`, { type: 'button', 'aria-label': `Word: ${w}`, 'data-seal': w }); b.addEventListener('pointerdown', (e) => { e.preventDefault(); app.sayText({ id: `w.${w}`, ...LINES[`w.${w}`] }); }); seals.append(b); });
  PUZZLES.filter((p) => story.done[p.id]).forEach((p) => {
    const d = story.done[p.id]; const b = h(doc, 'button', 'pstrip', '', { type: 'button', 'aria-label': `Pattern: ${p.title}`, 'data-pattern': p.id });
    const art = h(doc, 'div', 'pat');
    if (p.kind === 'gear' || !d.rail) art.innerHTML = `<svg viewBox="0 0 120 70">${gearSvg(24, 22, { face: 'g-redl', label: false }).replace(/^/, '<g transform="translate(30 36)">') + '</g>'}<g transform="translate(78 28)">${gearSvg(16, 15, { face: 'g-b', label: false })}</g></svg>`;
    else { renderTree(doc, art, parse(d.rail)); art.classList.add('mini'); }
    b.append(art, h(doc, 'span', 'ptag', p.title));
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); app.sfx.cue('tock'); app.go(p.kind === 'gear' ? 'gear' : 'line', { puzzle: p.id, watch: true, from: 'wall' }); });
    grid.append(b);
  });
  S.free.patterns.forEach((pt, i) => { const b = h(doc, 'button', 'pstrip mine', '', { type: 'button', 'aria-label': `My pattern ${i + 1}` }); const art = h(doc, 'div', 'pat mini'); try { renderTree(doc, art, parse(pt.rail)); } catch { /* skip */ } b.append(art, h(doc, 'span', 'ptag', 'Mine')); b.addEventListener('pointerdown', (e) => { e.preventDefault(); app.go('freeline', { pattern: pt, from: 'wall' }); }); grid.append(b); });
  frame.append(seals, grid);
  const back = tablet(doc, { label: 'Back', icon: 'back', kind: 'big', name: 'back', onPress: () => app.go(params.from === 'sleigh' ? 'sleigh' : 'hub', { night: params.night, ending: params.ending }) });
  const toSleigh = tablet(doc, { label: 'Sleigh', icon: 'sleigh', kind: 'big', name: 'hub:sleigh', onPress: () => app.go('sleigh', { from: 'wall', night: params.night, ending: params.ending }) });
  const bar = h(doc, 'div', 'visitbar'); bar.append(back, toSleigh);
  kit.el.append(strip, frame, bar); app.say('wall.say');
  return { el: kit.el, state: () => ({ screen: 'wall', line: app.line?.id || null, busy: false }), destroy() { kit.destroy(); } };
}
void byId; void num2;

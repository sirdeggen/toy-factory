// Visiting what she has built: the Sleigh and the Pattern Wall (DESIGN.md 5.1, 5.2, 6.9 items 15 and 16).
import { h, centre } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { talkKit } from '../ui/talkkit.js';
import { toySvg } from '../art/svg.js';
import { sleighSvg, loadedParcels, parcelSvg } from '../art/sleigh.js';

import { PUZZLES, byId, crates, parcelRow } from '../puzzles.js';
import { parseToy } from '../art/toytext.js';
import { WORDS } from '../lines.js';
import { CHILD } from '../story.js';
import { CAST } from '../../../cast.js';
import { stripSvg, gearStripSvg } from '../art/strips.js';
import { markScroller } from '../ui/scroll.js';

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
    host.innerHTML = sleighSvg(parcels, { seat: story.choice.seat === 'toy' ? story.choice.seatToy : 'empty', extras: S.sleigh.extras, spare: story.choice.spare === 'gave', chipped: story.choice.chip === 'sent' && !story.done['returned-toys'], width: 640, tight: true });
    // invisible buttons over each parcel stack, the seat and the four hooks
    const svg = host.querySelector('svg');
  }
  draw();
  // the parcels may be more than fit beside the sleigh: the list scrolls (and says so), so each is opened by a click
  const list = h(doc, 'div', 'parcellist tapscroll'); markScroller(list);
  PUZZLES.filter((p) => story.loaded.includes(p.id)).forEach((p, i) => { const b = tablet(doc, { label: '', kind: 'sm', name: `parcel:${i}`, aria: `Parcel: ${p.title}` }); b.addEventListener('click', () => openCard(p)); b.classList.add('pbtn'); b.insertAdjacentHTML('beforeend', `<svg viewBox="-60 -110 120 120" width="54" height="54" aria-hidden="true" overflow="visible">${parcelSvg(p.n, story.done[p.id]?.ribbon || 'r', parcelRow(p)[0], { tied: true })}</svg>`); list.append(b); });
  const hooks = h(doc, 'div', 'hooks');
  const HOOK = '<svg class="hookico" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 V13 Q16 24 9 24 Q4 24 4 19" fill="none" stroke="#0E0B0F" stroke-width="7" stroke-linecap="round"/><path d="M16 3 V13 Q16 24 9 24 Q4 24 4 19" fill="none" stroke="#F6D77A" stroke-width="3.6" stroke-linecap="round"/><circle cx="16" cy="4" r="3" fill="#F6D77A" stroke="#0E0B0F" stroke-width="1.6"/></svg>';
  function drawHooks() {
    hooks.replaceChildren();
    [0, 1, 2, 3].forEach((i) => {
      const ex = S.sleigh.extras.find((e) => e.hook === i);
      const b = tablet(doc, { label: `Hook ${i + 1}`, kind: 'hook', name: `hook:${i}`, aria: `Hook ${i + 1}${ex ? ', a toy hangs here' : ''}`, onPress: () => {
        const now = S.sleigh.extras.find((e) => e.hook === i);
        if (placing) { S.sleigh.extras = S.sleigh.extras.filter((e) => e.hook !== i).concat([{ hook: i, toy: { ...placing } }]).slice(0, 4); app.save(); placing = null; app.sfx.cue('drop'); render(); }
        else if (now) { S.sleigh.extras = S.sleigh.extras.filter((e) => e.hook !== i); app.save(); render(); }
      } });
      b.insertAdjacentHTML('afterbegin', ex ? toySvg(ex.toy, 40) : HOOK); hooks.append(b);
    });
  }
  drawHooks();
  // her toys may be more than fit: the tray scrolls (and says so), so each toy is chosen by a click, not by touching down
  const tray = h(doc, 'div', 'shelftray tapscroll'); markScroller(tray);
  S.free.shelf.forEach((t, i) => { const b = tablet(doc, { label: '', kind: 'sm toytab', name: `shelf:${i}`, aria: 'A toy of mine' }); b.addEventListener('click', () => { placing = { ...t }; render(); }); b.insertAdjacentHTML('beforeend', toySvg(t, 52)); tray.append(b); });
  const back = tablet(doc, { label: 'Back', icon: 'back', kind: 'big', name: 'back', onPress: () => { const r = params.ret || { scene: 'rest', params: { night: params.night || app.night(), ending: params.ending, noPause: true } }; app.go(r.scene, r.params); } });
  const wall = tablet(doc, { label: 'Wall', icon: 'wall', kind: 'big', name: 'hub:wall', onPress: () => app.go('wall', { ret: params.ret, night: params.night, ending: params.ending }) });
  const bar = h(doc, 'div', 'visitbar'); bar.append(back, wall);
  const stack = h(doc, 'div', 'visitstack'); stack.append(list);
  const hookbar = h(doc, 'div', 'hookbar'); const group = (name, body) => { const g = h(doc, 'div', 'hgroup'); g.append(h(doc, 'span', 'hlab', name), body); return g; }; hookbar.append(group('My toys', tray), group('Hooks', hooks)); hookbar.hidden = !(S.free.shelf.length || S.sleigh.extras.length);
  kit.el.append(strip, host, hookbar, stack, bar);
  kit.setFigures(['tott', 'audrey', 'ylva'], 'glad'); kit.figs.classList.add('visitfigs'); kit.el.classList.toggle('hashooks', !hookbar.hidden);
  function render() { draw(); drawHooks(); tray.classList.toggle('placing', !!placing); hooks.classList.toggle('placing', !!placing); }
  function openCard(p) {
    card?.remove(); const child = CAST[CHILD[p.ch]]; const c = (crates(p)[0] || {}); const want = (c.want || p.parcel || 'Hr0-').split(' ');
    card = h(doc, 'div', 'overlay'); const f = h(doc, 'div', 'parcelcard frame');
    f.innerHTML = `<h2>${p.title}</h2><p class="who">For ${child?.name || 'a child'} of Isby</p><div class="trow">${want.map((t) => toySvg(parseToy(t), 74)).join('')}</div>`;
    const done = story.done[p.id]; const pat = h(doc, 'div', 'patstrip');
    pat.innerHTML = p.kind === 'gear' ? gearStripSvg(p.id, done?.gears) : stripSvg(done?.rail || p.solutions[0]);
    f.append(pat);
    const watch = tablet(doc, { label: 'Watch', icon: 'watch', kind: 'row', name: 'watch', onPress: () => app.go(p.kind === 'gear' ? 'gear' : 'line', { puzzle: p.id, watch: true, ret: { scene: 'sleigh', params } }) });
    const close = tablet(doc, { label: 'Close', icon: 'close', kind: 'row', name: 'close', onPress: () => { card.remove(); card = null; } });
    const bt = h(doc, 'div', 'btnrow'); bt.append(watch, close); f.append(bt); card.append(f); kit.el.append(card);
  }
  app.say(S.free.shelf.length ? 'sleigh.hang' : 'sleigh.say');
  return { el: kit.el, state: () => ({ screen: 'sleigh', line: app.line?.id || null, busy: false }), parcel: (i) => centre(list.children[i]), destroy() { kit.destroy(); } };
}

export async function mountWall(app, params = {}) {
  const { doc, S } = app; const story = S.story;
  const kit = talkKit(app, { pic: 'hub', night: 6, title: 'The Wall', noPlaque: true, cls: 'wallvisit' });
  const frame = h(doc, 'div', 'wallframe frame'); const seals = h(doc, 'div', 'seals'); const grid = h(doc, 'div', 'strips'); markScroller(seals); markScroller(grid);
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname">Ylva</span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  WORDS.filter((w) => story.words.includes(w)).forEach((w) => { const b = h(doc, 'button', 'seal', `<span>${w}</span>`, { type: 'button', 'aria-label': `Word: ${w}`, 'data-seal': w }); b.addEventListener('pointerdown', (e) => { e.preventDefault(); app.sayText({ id: `w.${w}`, ...LINES[`w.${w}`] }); }); seals.append(b); });
  PUZZLES.filter((p) => story.done[p.id]).forEach((p) => {
    const d = story.done[p.id]; const b = h(doc, 'button', 'pstrip', '', { type: 'button', 'aria-label': `Pattern: ${p.title}`, 'data-pattern': p.id });
    const art = h(doc, 'div', 'pat'); art.innerHTML = p.kind === 'gear' ? gearStripSvg(p.id, d.gears) : stripSvg(d.rail || p.solutions[0]);
    b.append(art, h(doc, 'span', 'ptag', p.title));
    b.addEventListener('click', () => { app.sfx.cue('tock'); app.go(p.kind === 'gear' ? 'gear' : 'line', { puzzle: p.id, watch: true, ret: { scene: 'wall', params } }); });
    grid.append(b);
  });
  S.free.patterns.forEach((pt, i) => { const b = h(doc, 'button', 'pstrip mine', '', { type: 'button', 'aria-label': `My pattern ${i + 1}` }); const art = h(doc, 'div', 'pat'); art.innerHTML = stripSvg(pt.rail); b.append(art, h(doc, 'span', 'ptag', 'Mine')); b.addEventListener('click', () => { app.go('freeline', { pattern: pt, ret: { scene: 'wall', params } }); }); grid.append(b); });
  frame.append(seals, grid);
  const back = tablet(doc, { label: 'Back', icon: 'back', kind: 'big', name: 'back', onPress: () => { const r = params.ret || { scene: 'hub', params: {} }; app.go(r.scene, r.params); } });
  const toSleigh = tablet(doc, { label: 'Sleigh', icon: 'sleigh', kind: 'big', name: 'hub:sleigh', onPress: () => app.go('sleigh', { ret: params.ret, night: params.night, ending: params.ending }) });
  const bar = h(doc, 'div', 'visitbar'); bar.append(back, toSleigh);
  kit.el.append(strip, frame, bar); app.say('wall.say');
  return { el: kit.el, state: () => ({ screen: 'wall', line: app.line?.id || null, busy: false }), destroy() { kit.destroy(); } };
}
void byId;

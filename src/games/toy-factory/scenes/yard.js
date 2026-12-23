// The scenes at the sleigh yard: the line running (nights 2 and 5), the choices, loading the parcels, and resting.
import { h, wait, centre } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { talkKit } from '../ui/talkkit.js';
import { toySvg } from '../art/svg.js';
import { sleighSvg, parcelSvg, loadedParcels, RIBBON } from '../art/sleigh.js';
import { parseToy } from '../art/toytext.js';
import { byId, puzzlesOfNight, parcelRow } from '../puzzles.js';
import { afterRun, afterChoice, afterLoad, nextNightTalk, unloaded } from '../story.js';
import { reducedMotion } from '../art/bake.js';

// ------------------------------------------------------------------------------------------- the line runs
export async function mountRun(app, params) {
  const { doc, S } = app; const night = params.night;
  const kit = talkKit(app, { pic: 'run', night, title: `Night ${night}`, onNext: () => go(), cls: 'run' });
  kit.setFigures(['audrey', 'tott'], 'glad'); kit.figs.classList.add('runfigs');
  const belt = h(doc, 'div', 'runbelt'); const lane = h(doc, 'div', 'lane'); belt.append(lane);
  const toys = night === 2 ? ['Rr0f', 'Rr0f', 'Rr0f'] : ['Hb2f', 'Hb2f', 'Hb2f'];
  const make = (t, cls = '') => { const d = h(doc, 'div', `rtoy ${cls}`, toySvg(parseToy(t), 120)); return d; };
  toys.forEach((t, i) => { const d = make(t); d.style.animationDelay = `${i * 1.6}s`; lane.append(d); });
  if (night === 2) { const d = make('Hr3f', 'shiny'); d.style.animationDelay = '5.2s'; lane.append(d); }
  kit.el.append(belt);
  app.sayLater(night === 2 ? ['c2.run', 'spare.1', 'spare.2'] : ['c5.run']);
  async function go() { if (app.busy) return; app.sfx.cue('tock'); await app.goDest(afterRun(S.story, night)); }
  app.setAt({ scene: 'run', night });
  return { el: kit.el, state: () => ({ night, line: app.line?.id || null, busy: false }), destroy() { kit.destroy(); } };
}

// --------------------------------------------------------------------------------------------- the choices
export async function mountChoice(app, params) {
  const { doc, S } = app; const story = S.story; const kind = params.kind; const night = params.night;
  const kit = talkKit(app, { pic: kind === 'seat' ? 'yard6' : `yard${night}`, night, title: kind === 'seat' ? 'The last seat' : kind === 'chip' ? 'A chipped horse' : 'The spare horse', cls: `choice ${kind === 'seat' ? 'seat' : ''}`, noPlaque: false, onNext: () => {} });
  kit.next.hidden = true; kit.setFigures(['audrey'], 'idle');
  const stage = h(doc, 'div', 'choicepic'); const tablets = h(doc, 'div', 'choicetabs'); kit.el.append(stage, tablets);
  let chosen = false; let picking = false;
  const T = (label, icon, name, fn) => { const b = tablet(doc, { label, icon, kind: 'big wide-big', name, onPress: () => { if (chosen) return; fn(); } }); return b; };
  app.setAt({ scene: 'choice', night, key: kind });
  if (kind === 'spare') {
    stage.innerHTML = `<div class="hero shiny">${toySvg({ k: 'H', c: 'r', d: 3, f: 1 }, 260)}<i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i></div>`;
    app.sayLater(['spare.1', 'spare.2']);
    tablets.append(T('Keep it on my shelf', 'bench', 'choice:0', () => pick('kept')), T('Put it in the sleigh', 'sleigh', 'choice:1', () => pick('gave')));
    const pick = async (v) => { chosen = true; story.choice.spare = v; if (v === 'kept' && S.free.shelf.length < 12) S.free.shelf.push({ k: 'H', c: 'r', d: 3, f: 1, m: 0 }); app.save(); app.sfx.cue('match'); app.sayLater([`spare.${v === 'kept' ? 'kept' : 'gave'}`]); await wait(3200); await app.goDest(afterChoice('spare', story, night)); };
  } else if (kind === 'chip') {
    stage.innerHTML = `<div class="hero">${toySvg({ k: 'H', c: 'b', d: 2, f: 1 }, 260, { chipped: true })}</div>`;
    app.sayLater(['chip.1', 'chip.2']);
    tablets.append(T('Mend it now', 'clear', 'choice:0', () => pick('mended')), T('Send it as it is', 'sleigh', 'choice:1', () => pick('sent')));
    const pick = async (v) => { chosen = true; story.choice.chip = v; app.save(); app.sfx.cue('tock'); if (v === 'sent') { app.sayLater(['chip.sent']); await wait(2600); } await app.goDest(afterChoice('chip', story, night)); };
  } else {
    stage.innerHTML = `<div class="hero seatpic">${sleighSvg(loadedParcels(story), { seat: 'empty', extras: S.sleigh.extras, spare: story.choice.spare === 'gave', width: 440 })}</div>`;
    app.sayLater(['c6.end.1', 'c6.end.2']); app.earn('lacquer');
    const shelf = S.free.shelf;
    const shelfRow = h(doc, 'div', 'seatshelf');
    if (shelf.length) shelfRow.append(h(doc, 'span', 'shelflabel', 'From my shelf'));
    shelf.forEach((t, i) => { const b = tablet(doc, { label: '', kind: 'sm toytab', name: `seat:${i}`, aria: 'A toy of mine', onPress: () => { if (chosen) return; pickToy(t); } }); b.insertAdjacentHTML('beforeend', toySvg(t, 52)); shelfRow.append(b); });
    tablets.append(shelfRow);
    const row2 = h(doc, 'div', 'choicetabs2'); row2.append(T('Make one now', 'bench', 'choice:make', () => app.go('bench', { from: 'seat' })), T('Leave the seat empty', 'rest', 'choice:none', () => { chosen = true; story.choice.seat = 'none'; app.save(); app.sayLater(['c6.none']); setTimeout(() => app.goDest(afterChoice('seat', story, night)), 2800); }));
    tablets.append(row2);
    const pickToy = async (t) => { chosen = true; story.choice.seat = 'toy'; story.choice.seatToy = { ...t }; app.save(); stage.innerHTML = `<div class="hero seatpic">${sleighSvg(loadedParcels(story), { seat: t, extras: S.sleigh.extras, spare: story.choice.spare === 'gave', width: 440 })}</div>`; app.sfx.cue('match'); app.sayLater(['c6.gave']); await wait(3200); await app.goDest(afterChoice('seat', story, night)); };

  }
  return { el: kit.el, state: () => ({ night, line: app.line?.id || null, busy: false, screen: 'choice' }), destroy() { kit.destroy(); } };
}

// ----------------------------------------------------------------------------------------------- loading
export async function mountLoad(app, params) {
  const { doc, S } = app; const story = S.story; const night = params.night;
  const kit = talkKit(app, { pic: `yard${night}`, night, title: `Night ${night}`, sub: 'Wrap and load', nextLabel: 'Next', onNext: () => finish(), cls: 'load' });
  kit.plaque.hidden = true;
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname">Ylva</span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  const list = puzzlesOfNight(night);
  let ribbon = 'r'; let flying = false; const tied = new Set();
  const table = h(doc, 'div', 'ptable'); const sleighHost = h(doc, 'div', 'sleighhost'); const spool = h(doc, 'div', 'spool');
  kit.setFigures(['ylva', 'audrey', 'tott'], 'idle'); kit.figs.classList.add('loadfigs');
  const items = list.map((p, i) => { const b = h(doc, 'button', 'pbox', '', { type: 'button', 'aria-label': `Parcel ${i + 1}: ${p.title}`, 'data-parcel': String(i) }); b.dataset.id = p.id; const isDone = story.loaded.includes(p.id); b.innerHTML = `<svg viewBox="-60 -110 120 120" width="132" height="132" overflow="visible">${parcelSvg(p.n, 'r', parcelRow(p)[0], { tied: false })}</svg>`; if (isDone) b.hidden = true; return b; });
  items.forEach((b) => table.append(b));
  ['r', 'b', 'g'].forEach((c) => { const b = tablet(doc, { label: '', kind: 'sm', name: `ribbon:${c}`, aria: `${{ r: 'Red', b: 'Blue', g: 'Gold' }[c]} ribbon`, onPress: () => { ribbon = c; spool.querySelectorAll('.tab').forEach((x) => x.classList.remove('on')); b.classList.add('on'); app.sfx.cue('tock'); } }); b.insertAdjacentHTML('beforeend', `<i class="spoolbead" style="background:${RIBBON[c][0]}"></i>`); if (c === 'r') b.classList.add('on'); spool.append(b); });
  const drawSleigh = () => { sleighHost.innerHTML = sleighSvg(loadedParcels(story), { seat: 'empty', extras: S.sleigh.extras, spare: story.choice.spare === 'gave', chipped: story.choice.chip === 'sent' && !story.done['returned-toys'], width: Math.min(440, innerWidth - 40), tight: true }); };
  drawSleigh();
  const sleighBtn = h(doc, 'button', 'sleighbtn', '', { type: 'button', 'data-btn': 'sleigh', 'aria-label': 'Sleigh' }); sleighHost.append(sleighBtn);
  const next = kit.next; next.hidden = true; next.classList.add('loadnext');
  kit.el.append(strip, table, sleighHost, spool); kit.el.append(next);
  app.sayLater(['load.1']);
  let held = null; let drag = null;
  const ids = () => items.filter((b) => !b.hidden);
  // tap a parcel: tie it; tap the sleigh (or drag): load it
  kit.el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.pbox'); if (b && !flying) { e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, b, moved: false }; try { kit.el.setPointerCapture(e.pointerId); } catch { /* fake */ } return; }
    if (e.target.closest('.sleighbtn') && held && !flying) { e.preventDefault(); toSleigh(held); }
  });
  kit.el.addEventListener('pointermove', (e) => { if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) { drag.moved = true; drag.b.classList.add('dragging'); tie(drag.b); } if (drag.moved) { const r = kit.el.getBoundingClientRect(); drag.b.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px) scale(1.08)`; } });
  const upH = (e) => { if (!drag) return; const d = drag; drag = null; d.b.classList.remove('dragging'); d.b.style.transform = ''; try { kit.el.releasePointerCapture(e.pointerId); } catch { /* ok */ } if (d.moved) { const s = sleighHost.getBoundingClientRect(); if (e.clientX >= s.left && e.clientX <= s.right && e.clientY >= s.top && e.clientY <= s.bottom) toSleigh(d.b); return; } if (!tied.has(d.b)) { tie(d.b); held = d.b; } else { held = d.b; d.b.classList.add('held'); } };
  kit.el.addEventListener('pointerup', upH); kit.el.addEventListener('pointercancel', upH);
  function tie(b) {
    if (tied.has(b)) return; tied.add(b); app.sfx.cue('tie'); held = b;
    const id = b.dataset.id; const p = byId(id);
    b.innerHTML = `<svg viewBox="-60 -110 120 120" width="132" height="132" overflow="visible">${parcelSvg(p.n, ribbon, parcelRow(p)[0], { tied: true })}</svg>`; b.dataset.ribbon = ribbon; b.classList.add('tying'); setTimeout(() => b.classList.remove('tying'), reducedMotion() ? 200 : 700);
    items.forEach((x) => x.classList.remove('held')); b.classList.add('held');
  }
  async function toSleigh(b) {
    if (flying) return; if (!tied.has(b)) tie(b);
    flying = true; const id = b.dataset.id; const from = b.getBoundingClientRect(); const to = sleighHost.getBoundingClientRect();
    const dx = to.left + to.width * 0.45 - (from.left + from.width / 2), dy = to.top + to.height * 0.35 - (from.top + from.height / 2);
    const dur = reducedMotion() ? 120 : 420;
    b.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(1.05)` }, { transform: `translate(${dx}px, ${dy}px) scale(.55)` }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
    await wait(dur + 40);
    b.hidden = true; held = null; story.loaded.push(id); story.done[id].ribbon = b.dataset.ribbon || ribbon; app.save(); app.sfx.cue('drop'); drawSleigh(); sleighHost.append(sleighBtn); sleighHost.classList.add('thump'); setTimeout(() => sleighHost.classList.remove('thump'), 300);
    flying = false;
    if (!ids().length) { table.hidden = true; spool.hidden = true; app.sayLater(['load.done']); setTimeout(() => { next.hidden = false; next.classList.add('pulse'); }, reducedMotion() ? 600 : 2600); }
  }
  async function finish() {
    if (app.busy) return; app.sfx.cue('tock');
    const cLine = { 1: 'c1.end', 2: 'c2.end', 3: 'c3.end', 4: null, 5: 'c5.end', 6: null }[night];
    app.finishNight(night);
    await app.goDest(afterLoad(story, night).scene === 'rest' ? { scene: 'rest', night, said: cLine } : afterLoad(story, night));
  }
  if (!ids().length) { next.hidden = false; table.hidden = true; spool.hidden = true; }
  app.setAt({ scene: 'load', night });
  return {
    el: kit.el,
    state: () => ({ night, line: app.line?.id || null, parcels: { total: list.length, loaded: list.filter((p) => story.loaded.includes(p.id)).length }, busy: flying, screen: 'load' }),
    parcel: (i) => centre(items[i]?.hidden ? null : items[i]), tile: () => null,
    destroy() { kit.destroy(); },
  };
}

// ------------------------------------------------------------------------------------------------ resting
export async function mountRest(app, params) {
  const { doc, S } = app; const story = S.story; const night = params.night || 1; const ending = !!params.ending;
  const kit = talkKit(app, { pic: `yard${night}`, night, title: ending ? 'Midwinter Eve' : `Night ${night}`, sub: 'Rest', nextLabel: '', cls: 'rest', noPlaque: true });
  kit.setFigures(['ylva', 'tott', 'audrey'], 'glad'); kit.figs.classList.add('restfigs');
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname"></span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  const sleighHost = h(doc, 'div', 'sleighhost big'); sleighHost.innerHTML = sleighSvg(loadedParcels(story), { seat: story.choice.seat === 'toy' ? story.choice.seatToy : 'empty', extras: S.sleigh.extras, spare: story.choice.spare === 'gave', width: 560, chipped: story.choice.chip === 'sent' && !story.done['returned-toys'] });
  const tabs = h(doc, 'div', 'resttabs');
  const stay = tablet(doc, { label: 'Stay and look', icon: 'watch', kind: 'big rest', name: 'rest-stay', onPress: () => app.go('sleigh', { ret: { scene: 'rest', params: { night, ending, noPause: true } }, night, ending }) });
  const nextN = ending ? tablet(doc, { label: 'Begin again', icon: 'next', kind: 'big rest', name: 'rest-next', onPress: () => app.go('title', { confirm: true }) }) : night < 6 ? tablet(doc, { label: 'Next night', icon: 'next', kind: 'big rest', name: 'rest-next', onPress: () => { app.goDest(nextNightTalk(night)); } }) : null;
  const free = tablet(doc, { label: 'Free play', icon: 'bench', kind: 'big rest', name: 'rest-free', onPress: () => app.go('hub') });
  tabs.append(stay, ...(nextN ? [nextN] : []), free);
  let pause = null;
  kit.el.append(sleighHost, strip, tabs);
  if (nextN && ending) nextN.addEventListener('pointerdown', (e) => { e.stopPropagation(); }, true);
  if (ending) { nextN.replaceWith((() => { const b = tablet(doc, { label: 'Begin again', icon: 'next', kind: 'big rest', name: 'rest-next', onPress: () => app.go('title', { confirm: true }) }); return b; })()); }
  app.setAt({ scene: 'rest', night });
  if (params.ending) app.sayLater(['end.11']);
  else {
    const lines = [`rest.${night}`]; if (params.said) lines.unshift(params.said);
    app.sayLater(lines);
    if (app.pauseDue() && !params.noPause) {
      app.sitting.paused = true;
      pause = h(doc, 'div', 'pauseplaque frame', '<p></p>'); pause.querySelector('p').textContent = 'The lamps are low. We could rest, and go on tomorrow.';
      const row = h(doc, 'div', 'btnrow'); row.append(tablet(doc, { label: 'Rest here', icon: 'rest', kind: 'row', name: 'pause-rest', onPress: () => app.onHome() }), tablet(doc, { label: 'Keep going', icon: 'next', kind: 'row', name: 'pause-go', onPress: () => { pause.remove(); pause = null; } }));
      pause.append(row); kit.el.append(pause); setTimeout(() => app.say('pause.1'), 3500);
    }
  }
  return { el: kit.el, state: () => ({ night, screen: pause ? 'pause' : 'rest', line: app.line?.id || null, busy: false }), destroy() { kit.destroy(); } };
}
void unloaded;

// The workshop hub (free play) and the Toy Bench (DESIGN.md 5.3, 5.4, 6.9 items 11 and 12).
import { h } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { talkKit } from '../ui/talkkit.js';
import { toySvg, gearSvg, turntableSvg, benchPropsSvg } from '../art/svg.js';
import { sleighSvg, loadedParcels } from '../art/sleigh.js';
import { tottSvg } from '../art/people.js';
import { cleanToy } from '../save.js';
import { markScroller } from '../ui/scroll.js';

const objSvg = {
  bench: () => `<svg viewBox="0 0 240 200"><path d="M20 120 H220 V140 H20Z" fill="url(#g-redl)" stroke="#0E0B0F" stroke-width="4"/><path d="M36 140 V190 M204 140 V190" stroke="#0E0B0F" stroke-width="12"/><path d="M36 140 V190 M204 140 V190" stroke="#8E1B1F" stroke-width="6"/><rect x="60" y="100" width="120" height="20" rx="6" fill="url(#g-lacq)" stroke="#0E0B0F" stroke-width="3"/><g transform="translate(60 -10) scale(.95)">${toySvg({ k: 'H', c: 'b', d: 3, f: 1 }, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}</g><circle cx="196" cy="108" r="12" fill="url(#g-gold)" stroke="#0E0B0F" stroke-width="3"/></svg>`,
  freeline: () => `<svg viewBox="0 0 240 200"><rect x="8" y="140" width="224" height="28" rx="8" fill="url(#g-lacq)" stroke="#E2B04A" stroke-width="3"/><g transform="translate(14 54) scale(.55)">${toySvg({ k: 'H', c: 'r', d: 2, f: 0 }, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}</g><g transform="translate(84 54) scale(.55)">${toySvg({ k: 'R', c: 'b', d: 0, f: 1 }, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}</g><g transform="translate(154 54) scale(.55)">${toySvg({ k: 'D', c: 'k', d: 4, f: 0 }, 120).replace(/<svg[^>]*>|<\/svg>/g, '')}</g><rect x="8" y="22" width="224" height="14" rx="5" fill="url(#g-gold)" stroke="#0E0B0F" stroke-width="3"/><g transform="translate(88 -30) scale(.5)">${tottSvg(200).replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`,
  garden: () => `<svg viewBox="0 0 240 200"><g transform="translate(100 100)">${gearSvg(24, 78, { face: 'g-redl', label: true })}</g><g transform="translate(190 60)">${gearSvg(16, 34, { face: 'g-b', label: true })}</g><g transform="translate(210 140)">${gearSvg(8, 18, { face: 'g-gold', label: false })}</g></svg>`,
  sleigh: (story) => `<svg viewBox="0 0 240 200"><path d="M30 190 V70 Q30 20 120 20 Q210 20 210 70 V190Z" fill="#16305A" stroke="#E2B04A" stroke-width="6"/><path d="M30 190 V70 Q30 20 120 20 Q210 20 210 70 V190Z" fill="none" stroke="#0E0B0F" stroke-width="3"/><g transform="translate(18 40) scale(.76)">${sleighSvg(loadedParcels(story), { width: 300 }).replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`,
  wall: () => `<svg viewBox="0 0 240 200"><rect x="12" y="14" width="216" height="176" rx="10" fill="url(#g-lacq)" stroke="#0E0B0F" stroke-width="4"/><rect x="18" y="20" width="204" height="164" rx="8" fill="none" stroke="#8E1B1F" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round"/>${[0, 1, 2].map((i) => `<g transform="translate(${34 + i * 64} 44)"><rect width="52" height="104" rx="4" fill="#F4EBD9" stroke="#E2B04A" stroke-width="3"/><rect x="6" y="10" width="14" height="18" rx="3" fill="#C23A34"/><rect x="24" y="10" width="14" height="18" rx="3" fill="#7FB4D6"/><rect x="6" y="36" width="32" height="12" rx="3" fill="#E2B04A"/><rect x="6" y="56" width="14" height="18" rx="3" fill="#7FB4D6"/></g>`).join('')}</svg>`,
};

export async function mountHub(app) {
  const { doc, S } = app; const story = S.story;
  const kit = talkKit(app, { pic: 'hub', night: 6, title: 'The workshop', noPlaque: true, cls: 'hub' });
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname"></span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  const objs = h(doc, 'div', 'hubobjs');
  const mk = (id, label, scene, svg, name, extra = {}) => { const b = h(doc, 'button', `hubobj ${id}`, `<span class="pic">${svg}</span><span class="hlabel">${label}</span>`, { type: 'button', 'aria-label': label, 'data-btn': name }); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (app.busy) return; app.sfx.cue('tock'); app.go(scene, { from: 'hub', ret: { scene: 'hub', params: {} }, ...extra }); }); return b; };
  objs.append(mk('bench', 'Toy Bench', 'bench', objSvg.bench(), 'hub:bench'), mk('freeline', 'Free Line', 'freeline', objSvg.freeline(), 'hub:line'));
  if (story.done['two-routes']) objs.append(mk('garden', 'Gear Garden', 'garden', objSvg.garden(), 'hub:garden'));
  objs.append(mk('sleigh', 'Sleigh', 'sleigh', objSvg.sleigh(story), 'hub:sleigh'), mk('wall', 'Wall', 'wall', objSvg.wall(), 'hub:wall'));
  // the way back into the story: the title offers Continue, which says where she will land
  kit.hud.el.querySelector('.right').prepend(tablet(doc, { label: 'Story', icon: 'book', name: 'story', onPress: () => { app.sfx.cue('tock'); app.go('title'); } }));
  kit.setFigures(['tott', 'audrey', 'ylva'], 'idle'); kit.figs.classList.add('hubfigs');
  kit.el.append(strip, objs);
  if (S.note.oldShelf) { app.say('shelf.old'); S.note.oldShelf = false; app.save(); } else app.say('hub.say');
  return { el: kit.el, state: () => ({ screen: 'hub', line: app.line?.id || null, busy: false }), destroy() { kit.destroy(); } };
}

// ------------------------------------------------------------------------------------------------ the Toy Bench
const KINDS = [['H', 'Horse'], ['R', 'Rooster'], ['D', 'Doll']]; const COLS = [['.', 'Bare'], ['r', 'Red'], ['b', 'Blue'], ['k', 'Black']]; const MOTIFS = [['rose', 'Rose'], ['tulip', 'Tulip'], ['leaf', 'Leaf']];
export async function mountBench(app, params = {}) {
  const { doc, S } = app;
  let toy = S.free.bench ? { ...S.free.bench } : { k: 'H', c: 'r', d: 0, f: 0, m: 0 };
  const undo = []; let removed = null; let removedTimer = 0;
  const kit = talkKit(app, { pic: 'hub', night: 6, title: 'Toy Bench', noPlaque: true, cls: 'bench' });
  const stage = h(doc, 'div', 'lathe frame'); const swing = h(doc, 'div', 'swing'); stage.append(h(doc, 'div', 'spotcone'), h(doc, 'div', 'turntable', turntableSvg()), swing, h(doc, 'div', 'benchprops', benchPropsSvg()));
  const ctl = h(doc, 'div', 'benchctl frame'); const shelfEl = h(doc, 'div', 'shelfstrip'); markScroller(shelfEl);
  const strip = h(doc, 'div', 'loadstrip plank', '<span class="sname">Tott</span><button class="stext" type="button"></button>');
  strip.querySelector('.stext').addEventListener('pointerdown', (e) => { e.preventDefault(); app.readAgain(); });
  app.setSink((l) => { strip.querySelector('.sname').textContent = l?.name || ''; strip.querySelector('.stext').textContent = l?.text || ''; });
  const row = (cls, label) => { const r = h(doc, 'div', `crow ${cls}`); if (label) r.append(h(doc, 'span', 'rlabel', label)); return r; };
  const kindRow = row('kinds'); const colRow = row('cols'); const dotRow = row('dots dotsflow', ''); const flowRow = dotRow; const motifRow = row('motifs');
  const set = (patch) => { undo.push({ ...toy }); toy = { ...toy, ...patch }; S.free.bench = { ...toy }; app.save(); app.sfx.cue('tock'); render(); };
  const kindTabs = KINDS.map(([k, n]) => { const b = tablet(doc, { label: n, kind: 'big', name: `kind:${k}`, onPress: () => set({ k }) }); b.insertAdjacentHTML('afterbegin', toySvg({ k, c: '.', d: 0, f: 0 }, 38)); return b; });
  const colTabs = COLS.map(([c, n]) => { const b = tablet(doc, { label: n, kind: 'sm col', name: `col:${c}`, onPress: () => set({ c }) }); b.insertAdjacentHTML('afterbegin', `<i class="chip ${c === '.' ? 'bare' : c}"></i>`); return b; });
  const minus = tablet(doc, { label: '', icon: 'minus', kind: 'sm', name: 'dots-', aria: 'Fewer dots', repeat: true, onPress: () => toy.d > 0 && set({ d: toy.d - 1 }) });
  const plus = tablet(doc, { label: '', icon: 'plus', kind: 'sm', name: 'dots+', aria: 'More dots', repeat: true, onPress: () => toy.d < 8 && set({ d: toy.d + 1 }) });
  const dnum = h(doc, 'div', 'dnum', '0', { 'aria-live': 'polite' });
  const flower = tablet(doc, { label: 'Flower', icon: 'flower', kind: 'big flowtab', name: 'flower', onPress: () => set({ f: toy.f ? 0 : 1 }) });
  const motifTabs = MOTIFS.map(([m, n], i) => tablet(doc, { label: n, kind: 'sm', name: `motif:${i}`, onPress: () => set({ m: i }) }));
  kindRow.append(...kindTabs); colRow.append(...colTabs); dotRow.append(minus, dnum, plus, flower); motifRow.append(...motifTabs);
  const put = tablet(doc, { label: 'Put on my shelf', icon: 'bench', kind: 'primary', name: 'putshelf', onPress: () => putOn() });
  const bUndo = tablet(doc, { label: 'Undo', icon: 'undo', kind: 'sm', name: 'undo', repeat: true, onPress: () => { const t = undo.pop(); if (t) { toy = t; S.free.bench = { ...toy }; app.save(); render(); } } });
  const bRemove = tablet(doc, { label: 'Take off shelf', icon: 'trash', kind: 'sm', name: 'removeshelf', onPress: () => removeShelf() }); bRemove.hidden = true;
  const bBack = tablet(doc, { label: 'Back', icon: 'back', kind: 'sm', name: 'back', onPress: () => (params.from === 'seat' ? app.go('choice', { kind: 'seat', night: 6 }) : app.go('hub')) });
  ctl.append(kindRow, colRow, dotRow, motifRow, h(doc, 'div', 'crow acts'));
  ctl.lastChild.append(bUndo, bRemove, bBack, put);
  let sel = -1;
  function putOn() {
    if (S.free.shelf.length >= 12) { put.classList.add('shake'); setTimeout(() => put.classList.remove('shake'), 400); return; }
    S.free.shelf.push(cleanToy(toy)); sel = -1; app.save(); app.sfx.cue('match'); render();
  }
  function removeShelf() {
    if (sel < 0) return; removed = { toy: S.free.shelf[sel], at: sel }; S.free.shelf.splice(sel, 1); sel = -1; app.save(); render();
    clearTimeout(removedTimer); removedTimer = setTimeout(() => { removed = null; render(); }, 10000);
  }
  function render() {
    swing.innerHTML = toySvg(toy, 300) + '';
    swing.setAttribute('aria-label', 'The toy on the bench'); dnum.textContent = String(toy.d);
    kindTabs.forEach((b, i) => b.classList.toggle('on', KINDS[i][0] === toy.k)); colTabs.forEach((b, i) => b.classList.toggle('on', COLS[i][0] === toy.c)); motifTabs.forEach((b, i) => b.classList.toggle('on', i === toy.m)); flower.classList.toggle('on', !!toy.f);
    put.querySelector('.lab').textContent = S.free.shelf.length >= 12 ? 'Shelf is full' : 'Put on my shelf'; put.setAttribute('aria-label', put.querySelector('.lab').textContent);
    bRemove.hidden = sel < 0; bUndo.classList.toggle('off', !undo.length);
    shelfEl.replaceChildren(...Array.from({ length: 12 }, (_, i) => { const t = S.free.shelf[i]; const b = h(doc, 'button', `slot${t ? '' : ' empty'}${sel === i ? ' sel' : ''}`, t ? toySvg(t, 56) : '', { type: 'button', 'aria-label': t ? `Shelf toy ${i + 1}` : 'Empty place', 'data-slot': String(i) }); if (t) b.addEventListener('click', () => { sel = sel === i ? -1 : i; if (sel >= 0) { toy = { ...t }; S.free.bench = { ...toy }; } render(); }); return b; }));
    if (removed) { const b = tablet(doc, { label: 'Put back', icon: 'undo', kind: 'sm', name: 'putback', onPress: () => { if (removed) { S.free.shelf.splice(removed.at, 0, removed.toy); removed = null; app.save(); render(); } } }); shelfEl.append(b); }
  }
  kit.el.append(strip, stage, ctl, shelfEl);
  render(); app.say('bench.say');

  return { el: kit.el, state: () => ({ screen: 'bench', line: app.line?.id || null, busy: false, toy: { ...toy } }), destroy() { kit.destroy(); clearTimeout(removedTimer); } };
}

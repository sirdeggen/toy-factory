// The Line scene: the pattern machine at its bench (DESIGN.md 3.3, 6.9 item 6). Puzzles, the Free Line and the chip mending
// share it. All input is pointer events on one root, so a mouse drag (the gate) and a finger behave the same.
import { h, clamp, centre, wait } from '../ui/dom.js';
import { tablet, setLabel } from '../ui/tablet.js';
import { hud, strip } from '../ui/hud.js';
import { backdrop } from '../ui/backdrop.js';
import { renderTree, tileEl, caretPoints, key } from '../ui/railview.js';
import { createRowView } from '../ui/rowview.js';
import { swatchSvg, lookName, tileIcon, WORD } from '../art/tiles.js';

import { paintInterior } from '../art/interiors.js';
import { createRail, newNode, pickCaret, pickInRoom, codeOf, listAt } from '../rail.js';
import { run, row as parseRow, same, show, look, parse } from '../machine.js';
import { lineGuide, applyEdit, rung, firstDifferent } from '../hints.js';
import { byId, boardOf, solvesPuzzle } from '../puzzles.js';
import { beltStep } from '../gears.js';
import { WORDS_OF_PUZZLE, afterSolve } from '../story.js';
import { reducedMotion } from '../art/bake.js';
import { ICONS } from '../ui/icons.js';
import { isCompact, minHit, chestGrid } from '../layout.js';
import { markScroller } from '../ui/scroll.js';

const HAND_CODES = ['Pr', 'Pb', 'Pk', 'd', 'f', 'n', 'c'];
const MAGNET = 56;
const stripStops = (t) => t.replace(/\s*@\s*/g, ' ').replace(/\s+/g, ' ').trim();
const num2 = (n) => String(n).padStart(2, '0');

export async function mountLine(app, params = {}) {
  const { doc, S } = app;
  const P = params.puzzle ? byId(params.puzzle) : null;
  const free = !P;
  const story = S.story;
  const budget = P ? P.budget : 24;
  const night = P ? P.ch : params.night || 6;
  const chestCodes = P ? P.chest : ['Pr', 'Pb', 'Pk', 'd', 'f', 'n', ...(story.words.includes('loop') || story.done['six-dots'] ? ['c'] : [])];
  const freeFrames = free ? ['rep', 'if', 'end'].filter((c) => (c === 'rep' && story.done['six-dots']) || (c === 'if' && story.done['flowers-for-red']) || (c === 'end' && story.done['returned-toys'])) : [];
  const chest = free ? [...chestCodes, ...freeFrames] : chestCodes;
  const looks = P ? P.looks || [] : ['c=r', 'c=b', 'c=k', 'c=.', 'k=H', 'k=R', 'k=D', 'f=1'];
  const hasStepFast = free || P.n >= 7;
  const hasStop = free || (P && P.peg);
  const gearbox = P?.kind === 'both';

  // ---- session of this puzzle
  // a solved puzzle is read-only: watching or playing it again never changes the story or her saved rail
  const replay = !!(P && story.done[P.id]);
  const rec = replay ? story.done[P.id] : null;
  let cur = !replay && story.cur?.id === P?.id ? story.cur : null;
  if (P && !replay && !cur) cur = story.cur = { id: P.id, rail: '', gears: {}, hint: 0, hand: P.hand === true, crate: 0 };
  const mine = cur || { rail: '', gears: {}, hint: 0, hand: false, crate: 0 };
  // a rail she saved before a puzzle changed may no longer do the job (puzzle 19 now wants a flower); watching it shows a working one
  const savedWorks = (text) => { try { return solvesPuzzle(P, parse(text), P.kind === 'both' ? beltStep(boardOf(P), rec.gears || {}) : 1); } catch { return false; } };
  const replayRail = replay ? (rec.rail && (P.kind !== 'both' || savedWorks(rec.rail)) ? rec.rail : P.solutions[0]) : '';
  const rail = createRail({ budget, text: free ? (app.freeRail || '') : replay ? replayRail : (mine.rail || P.given || '') });
  if (P && cur && !cur.rail && P.given) cur.rail = P.given;
  let hand = P ? mine.hand : false;
  let hintLevel = P ? mine.hint : 0;
  let crateIdx = P ? mine.crate : 0;
  let bonusOn = false;
  let gears = P?.kind === 'both' ? { ...((replay ? rec.gears : mine.gears) || {}) } : {};
  const crateList = () => (P ? (bonusOn && P.bonus ? [P.bonus] : P.crates) : [{ row: freeRowText(), want: null }]);
  let freeRow = free ? (app.freeRow || 'Hr0- Rb0- Dk0- Hb0- Rr0- D.0-') : '';
  function freeRowText() { return freeRow; }
  const crate = () => crateList()[clamp(crateIdx, 0, crateList().length - 1)];
  const startRow = () => parseRow(crate().row);
  const wantRow = () => (crate().want ? parseRow(crate().want) : null);
  const step = () => (gearbox ? beltStep(boardOf(P), gears) : 1);

  let liveRow = startRow(); let liveP = step() < 0 ? liveRow.length - 1 : 0;
  let running = false, abort = false, paused = false, resume = null, stepSession = null;
  let matched = false, solved = false;
  let fast = false; let closeSaid = false; let busyUntil = 0; let selected = null; let dragging = null; let railEls = null; let carPts = [];
  let hintEdits = []; let rungNow = 0; let lastActivity = performance.now(); let idleCount = 0; let popup = null; let destroyed = false;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!destroyed) fn(); }, ms); timers.add(t); return t; };

  // ---- DOM
  const el = h(doc, 'div', `scene line night${night}${free ? ' free' : ''}${P && P.crates.length > 1 ? ' crated' : ''}`);
  const H = hud(app, { title: free ? 'Free Line' : `Night ${P.ch}`, sub: free ? '' : P.title, hint: !free && !replay, onHint: () => pressHint(), back: free ? () => { const r = params.ret || { scene: 'hub', params: {} }; app.go(r.scene, r.params); } : null });
  const win = h(doc, 'div', 'win');
  const rowv = createRowView(app, { order: !free, editable: free });
  win.append(rowv.el);
  const tabs = h(doc, 'div', 'crate-tabs'); win.append(tabs);
  const ln = strip(app);
  const railbox = h(doc, 'div', 'railbox plank'); markScroller(railbox);
  const railin = h(doc, 'div', 'railin');
  const caretLayer = h(doc, 'div', 'caretlayer');
  railbox.append(railin);
  const lower = h(doc, 'div', 'lower');
  const chestEl = h(doc, 'div', 'chest plank');
  const shelfA = h(doc, 'div', 'shelf a'); const shelfB = h(doc, 'div', 'shelf b');
  chestEl.append(shelfA, shelfB);
  const controls = h(doc, 'div', 'controls');
  lower.append(chestEl, controls);
  const hintPanel = h(doc, 'div', 'hintpanel plank'); hintPanel.hidden = true;
  const fly = h(doc, 'div', 'fly'); fly.hidden = true;
  const space = h(doc, 'div', 'hudspace');
  el.append(H.el, space, win, ln.el, railbox, lower, hintPanel, fly);
  // on a wide screen the spoken line is written in the banner (the window gets the strip's height); when a line would
  // not fit in two lines there, the strip comes back for as long as that line is up, so that no line is ever cut
  const fitLine = () => {
    const wide = H.btext.offsetParent !== null && getComputedStyle(H.btext).display !== 'none';
    const over = wide && H.btext.scrollHeight > H.btext.clientHeight + 3;
    el.classList.toggle('stripon', over); if (wide || over) layoutAll();
  };
  app.setSink((line) => { ln.set(line); H.setLine(line); el.classList.remove('stripon'); if (line) requestAnimationFrame(fitLine); requestAnimationFrame(() => { capRail(); });});

  // the chest
  const tileCodes = chest.filter((c) => !['rep', 'if', 'end'].includes(c));
  tileCodes.forEach((c) => shelfA.append(tileEl(doc, c)));
  const frames = chest.filter((c) => ['rep', 'if', 'end'].includes(c));
  chestEl.classList.toggle('one', !(frames.length || hasStop));
  if (frames.length || hasStop) {
    frames.forEach((c) => shelfB.append(tileEl(doc, c)));
    if (hasStop) shelfB.append(tileEl(doc, 'stop'));
  } else shelfB.hidden = true;

  // controls
  const bUndo = tablet(doc, { label: 'Undo', icon: 'undo', name: 'undo', repeat: true, onPress: () => { if (paused) stopRun(); if (busy()) return; if (rail.undo()) { app.sfx.cue('tock'); staleFull(); changed(); } } });
  const bClear = tablet(doc, { label: 'Clear', icon: 'clear', name: 'clear', onPress: () => { if (paused) stopRun(); if (busy()) return; if (rail.clear()) { app.sfx.cue('tock'); staleFull(); changed(); } } });
  const bHand = tablet(doc, { label: 'Hand', icon: 'hand', name: 'hand', onPress: () => toggleHand() });
  const bFast = tablet(doc, { label: 'Fast', icon: 'fast', name: 'fast', onPress: () => { fast = !fast; bFast.classList.toggle('on', fast); app.sfx.cue('tock'); } });
  const bStep = tablet(doc, { label: 'Step', icon: 'step', name: 'step', onPress: () => doStep() });
  const bAnother = tablet(doc, { label: 'Another crate', icon: 'crate', kind: 'big', name: 'another', onPress: () => anotherCrate() });
  const bTeach = tablet(doc, { label: 'Teach Tott', icon: 'teach', kind: 'big primary', name: 'teach', onPress: () => teach() });
  const bGear = tablet(doc, { label: 'Gearbox', icon: 'gearbox', kind: 'big', name: 'gearbox', onPress: () => openGearbox() });
  const bPlay = tablet(doc, { label: 'Play', icon: 'play', kind: 'primary', name: 'play', onPress: () => (paused ? resume?.() : running ? stopRun() : doPlay()) });
  const bStop = bPlay;
  const bNext = tablet(doc, { label: params.watch ? 'Back' : 'Next', icon: params.watch ? 'back' : 'next', kind: 'primary', name: 'next', onPress: () => goNext() });
  const bWall = tablet(doc, { label: 'Wall', aria: 'Hang on the wall', icon: 'wall', kind: 'primary', name: 'hang', onPress: () => hangOnWall() });
  const bShuffle = tablet(doc, { label: 'Shuffle', icon: 'shuffle', name: 'shuffle', kind: 'sm', onPress: () => shuffleRow() });
  const bShelf = tablet(doc, { label: 'My shelf', icon: 'bench', name: 'fromshelf', kind: 'sm', onPress: () => rowFromShelf() });
  const crow1 = h(doc, 'div', 'crow1'); const crow2 = h(doc, 'div', 'crow2');
  crow1.append(bUndo, bClear, bHand);
  if (hasStepFast) crow1.append(bFast, bStep);
  const slot = h(doc, 'div', 'cslot'); if (gearbox) slot.append(bGear);
  slot.append(bAnother, bTeach, bWall);
  crow2.append(slot, bPlay, bNext);
  controls.append(crow1, crow2);
  if (free) win.append(h(doc, 'div', 'rowtools')), win.querySelector('.rowtools').append(bShuffle, bShelf);
  bNext.hidden = true; bTeach.hidden = true; bAnother.hidden = true; bWall.hidden = !free;
  if (!P?.hand && !free) { /* Hand stays available on every line puzzle */ }

  // ---- the picture
  const night6 = night;
  const bd = backdrop(app, el, (g, W, Hh, layer) => paintInterior(g, W, Hh, layer, night6, {}), { live: { aurora: [4, 6].includes(night6), snow: [1, 3, 6].includes(night6) ? 40 : 0, top: 330 }, onSize: () => layoutAll() });

  // ---------------------------------------------------------------------------------------------- helpers
  const busy = () => (running && !paused) || performance.now() < busyUntil || app.busy;
  const crateWant = () => wantRow();
  function save() {
    if (P && cur && !story.done[P.id]) { cur.rail = rail.text(); cur.hint = hintLevel; cur.hand = hand; cur.crate = crateIdx; cur.gears = gears; story.cur = cur; }
    if (P && !story.done[P.id]) app.setAt({ scene: 'line', puzzle: P.id });
    if (free) { app.freeRow = freeRow; app.freeRail = rail.text(); }
    app.save();
  }
  // on a phone the crate tabs (puzzle 17) stand in a column of their own at the right of the row
  const sizeOpts = (W) => ({ reserve: P && P.crates.length > 1 ? (isCompact(innerWidth, innerHeight) ? 130 : W < 560 ? 76 : 0) : 0 });
  function layoutAll() {
    const W = win.clientWidth, Hh = win.clientHeight;
    el.style.setProperty('--chestcols', String(chestGrid(chest.length + (hasStop ? 1 : 0), innerHeight - 8).cols));
    capRail();
    if (W) rowv.size(W, Hh, sizeOpts(W));
    fitRail();
    measureCarets();
    placeHint();
  }
  // on a phone on its side the rail box may be as tall as leaves the window its 110 px: the strip and the tools come first
  function capRail() {
    if (!isCompact(innerWidth, innerHeight)) { el.style.removeProperty('--railmax'); return; }
    const used = (ln.el.offsetHeight || 60) + (controls.offsetHeight || 56) + 8 + 5 * 3 + 110;
    const max = Math.max(62, Math.round(innerHeight - used));
    if (el.style.getPropertyValue('--railmax') !== `${max}px`) el.style.setProperty('--railmax', `${max}px`);
  }
  function renderRow(opts = {}) {
    rowv.setRow(liveRow, { want: opts.compare ? crateWant() : null, rings: opts.rings || false, animate: opts.animate || [] });
  }
  function resetRow(animate = false) {
    liveRow = startRow(); liveP = step() < 0 ? liveRow.length - 1 : 0;
    rowv.setCount(liveRow.length); rowv.setOrder(crateWant());
    renderRow(); rowv.setP(liveP, animate); rowv.tott('idle'); rowv.ringAll(false);
    layoutAll();
    tabsRender();
  }
  function tabsRender() {
    tabs.replaceChildren();
    if (!P || P.crates.length < 2 || bonusOn) return;
    P.crates.forEach((c, i) => { const b = tablet(doc, { label: String.fromCharCode(65 + i), kind: 'sm', name: `crate:${i}`, aria: `Crate ${String.fromCharCode(65 + i)}`, onPress: () => { if (busy()) return; crateIdx = i; resetRow(); save(); tabsRender(); } }); b.classList.toggle('on', i === crateIdx); tabs.append(b); });
  }
  // A rail that cannot fit one scaled line at a tile of 60 px or more (a phone, or the window of a phone on its side) is
  // never scaled down: its tiles keep their size and wrap onto more lines, and the rail box scrolls when it is too tall.
  function fitRail() {
    const box = railbox.clientWidth - 28; if (box <= 0) return;
    railin.style.transform = ''; railin.style.width = ''; railin.style.height = ''; railbox.classList.remove('wrapmode');
    const lst = railin.firstElementChild; if (!lst) { railbox.style.removeProperty('--rh'); return; }
    lst.querySelectorAll(':scope > .gslot').forEach((g) => g.remove());
    const nat = lst.scrollWidth, natH = lst.scrollHeight;
    let k = Math.min(1, box / Math.max(1, nat));
    const phone = innerWidth < 600; const room = (el.clientHeight || 700) - (phone ? 80 : 92) - (phone ? 150 : 160) - (ln.el.offsetParent ? ln.el.offsetHeight : 0) - (lower.offsetHeight || 170) - 28 - (phone ? 30 : 60);
    // prefer a 200 px window; give it up (down to 160 px) only to keep the tiles at 88 percent or more
    const kw = k; const k200 = Math.max(90, Math.min(230, room - 40)) / Math.max(1, natH); const k160 = Math.max(90, Math.min(230, room)) / Math.max(1, natH);
    k = Math.min(kw, k200);
    if (k < 0.88) k = Math.min(kw, Math.max(k, Math.min(0.88, k160)));
    k = clamp(k, rail.tree.some((n) => n.body || n.yes) ? 0.5 : 0.84, 1);
    // never below the finger size: where one scaled line does not allow that, the rail wraps instead
    const tileW = Math.min(railin.querySelector('.tile')?.offsetWidth || 76, railin.querySelector('.rod') ? 66 : 999); const kMin = Math.min(1, minHit(innerWidth, innerHeight) / tileW);
    const wrap = free || isCompact(innerWidth, innerHeight) || kw < Math.max(kMin, rail.tree.some((n) => n.body || n.yes) ? 0 : 0.84);
    if (!wrap) k = Math.max(k, kMin);
    if (wrap) {
      railbox.classList.add('wrapmode'); railin.dataset.k = '1';
      // as tall as the tiles need, but the window keeps 180 px; beyond that the rail box scrolls
      if (!isCompact(innerWidth, innerHeight)) { const padY = (parseFloat(getComputedStyle(el).paddingTop) || 0) + (parseFloat(getComputedStyle(el).paddingBottom) || 0); const rest = (el.clientHeight || 700) - padY - (phone ? 80 : 92) - (free ? 136 : 180) - (ln.el.offsetParent ? ln.el.offsetHeight + 6 : 0) - (lower.offsetHeight || 170) - 30; railbox.style.maxHeight = `${Math.max(76, rest)}px`; } else railbox.style.maxHeight = '';
      drawGhosts(lst, box); return;
    }
    railbox.style.maxHeight = '';
    railin.style.transformOrigin = 'left top'; railin.style.transform = k < 1 ? `scale(${k})` : '';
    railin.style.width = k < 1 ? `${100 / k}%` : '';
    railin.style.height = `${natH * k}px`;
    railin.dataset.k = String(k);
    drawGhosts(lst, box / k);
  }
  // the empty places of the rail: faint doll shapes with a number, so an empty rail is a target and not a void
  function drawGhosts(list, room) {
    if (free) return;
    const wrapped = railbox.classList.contains('wrapmode');
    const kids = [...list.children].filter((c) => !c.classList.contains('gslot'));
    // wrapped, only the line she is on counts: the end of the last tile, not the widest line
    const end = !kids.length ? 0 : wrapped ? kids[kids.length - 1].offsetLeft + kids[kids.length - 1].offsetWidth : Math.max(...kids.map((c) => c.offsetLeft + c.offsetWidth));
    const used = rail.size(); const remaining = free ? 6 : budget - used;
    const tw = (railin.querySelector('.tile')?.offsetWidth || chestEl.querySelector('.tile')?.offsetWidth || 72) + 8;
    const n = Math.max(0, Math.min(remaining, Math.floor((room - end - (end ? 8 : 0) + 8) / tw), 12));
    const th = railin.querySelector('.tile')?.offsetHeight || 88;
    for (let i = 0; i < n; i += 1) list.append(h(doc, 'div', 'gslot', `<b>${used + i + 1}</b>`, { 'aria-hidden': 'true' }));
    list.querySelectorAll(':scope > .gslot').forEach((g) => { g.style.height = `${th}px`; g.style.width = `${tw - 8}px`; });
  }
  function drawRail() {
    railEls = renderTree(doc, railin, rail.tree, { lookWord: lookName });
    railin.append(caretLayer);
    fitRail();
    measureCarets();
    if (selected && selected.from) railEls.nodeEls && markLifted();
  }
  function measureCarets() {
    if (!railEls) return;
    carPts = caretPoints(rail.tree, railEls.listEls);
    const ir = railin.getBoundingClientRect(); const k = Number(railin.dataset.k || 1);
    caretLayer.replaceChildren(...carPts.map((c) => { const i = h(doc, 'i', 'caret'); i.style.left = `${(c.x - ir.left) / k - 3}px`; i.style.top = `${(c.y - ir.top) / k - c.h / k / 2}px`; i.style.height = `${c.h / k}px`; i.dataset.path = key(c.path); i.dataset.index = String(c.index); return i; }));
    caretLayer.classList.toggle('show', !!(selected || dragging));
  }
  function markLifted() { const sel = selected?.from; if (!sel) return; const n = listAt(rail.tree, sel.path)?.[sel.index]; const e = railEls.nodeEls.get(n); e?.classList.add('lifted'); }
  function changed(keepHint = false) {
    if (!keepHint) clearHint();
    drawRail(); save(); nudge();
    setPlayState();
    if (hand) replayByHand(); else { liveRow = startRow(); liveP = step() < 0 ? liveRow.length - 1 : 0; renderRow(); rowv.setP(liveP, false); rowv.ringAll(false); matched = false; }
    bUndo.classList.toggle('off', !rail.canUndo()); bClear.classList.toggle('off', !rail.tree.length);
    updateButtons();
  }
  // by hand, the toy follows the rail: after an Undo or a Clear the rail is replayed on a fresh toy, so what she sees is what is written
  function replayByHand() {
    const r = run(rail.tree, startRow(), { step: step() });
    liveRow = r.row; liveP = r.p;
    const want = crateWant(); const now = !!want && rail.size() > 0 && same(liveRow, want);
    matched = now; renderRow({ rings: now }); rowv.ringAll(now); rowv.setP(liveP, false);
  }
  function setPlayState() { setLabel(bPlay, running ? 'Stop' : 'Play'); bPlay.querySelector('.ico')?.remove(); bPlay.insertAdjacentHTML('afterbegin', ICONS[running ? 'stop' : 'play']); }
  function updateButtons() {
    bHand.classList.toggle('on', hand);
    bTeach.hidden = !(hand && matched && !solved && P && P.hand);
    bAnother.hidden = !(P && P.bonus && matched && !bonusOn && !(running));
    bNext.hidden = params.watch ? false : !(solved && P && matched);
    bPlay.hidden = free ? false : false;
    bStep.classList.toggle('off', false);
    controls.classList.toggle('has-next', !bNext.hidden);
    capRail();
  }

  // -------------------------------------------------------------------------------- placing tiles by hand or drag
  function addTileNow(code, path, index) {
    const node = newNode(code);
    const res = rail.insert(path, index, node);
    if (res.full) { bounce(); app.say(chest.includes('rep') ? 'rail.full' : 'rail.full2'); app.sfx.cue('knock'); return false; }
    app.sfx.cue('drop');
    changed();
    const e = railEls.nodeEls.get(node); if (e) { e.classList.add('settle'); later(() => e.classList.remove('settle'), 260); }
    if (code === 'f' && !story.words.includes('rosemaling') && P?.n === 3) { app.earn('rosemaling'); }
    return true;
  }
  const staleFull = () => { if (app.line?.id?.startsWith('rail.full')) app.sayText(null); };
  function bounce() { railbox.classList.remove('bounce'); void railbox.offsetWidth; railbox.classList.add('bounce'); }
  function useByHand(code) {
    if (busy()) return;
    if (!HAND_CODES.includes(code)) return selectTile(code);
    // the first toy is painted once: a second colour covers the first one, and the rail writes down only the one that stayed
    const lastTile = rail.tree[rail.tree.length - 1];
    if (P?.n === 1 && /^P[rbk]$/.test(code) && lastTile && lastTile.t === 'paint') { rail.remove([], rail.tree.length - 1); replayByHand(); }
    if (rail.size() >= budget) { bounce(); app.say('rail.full2'); app.sfx.cue('knock'); return; }
    const node = newNode(code);
    const r = run([node], liveRow, { p0: liveP, step: step() });
    const before = liveRow[liveP];
    liveRow = r.row; liveP = r.p;
    rail.insert([], rail.tree.length, node);
    app.sfx.cue({ Pr: 'paint', Pb: 'paint', Pk: 'paint', d: 'dab', f: 'flower', n: 'next', c: 'cloth' }[code]);
    const idx = r.p === liveP && code !== 'n' ? liveP : liveP;
    rowv.tott('working');
    const at = code === 'n' ? liveP - step() : liveP;
    if (code === 'n') { rowv.cogTurn(); rowv.setP(liveP); } else { rowv.paintStroke(at, code === 'd' ? 'd' : code === 'f' ? 'g' : code === 'c' ? 'w' : null); }
    renderRow({ animate: [at] });
   
    drawRail(); save(); updateButtons(); nudge();
    if (rail.size() === 1 && !story.cur.handSaid) { story.cur.handSaid = true; app.say('p01.hand'); }
    later(() => rowv.tott('idle'), 700);
    const want = crateWant();
    if (want && same(liveRow, want) && !matched) {
      matched = true; rowv.ringAll(true); renderRow({ rings: true }); rowv.glad(); app.sfx.cue('match'); updateButtons();
      if (P.n === 1 || P.n === 2) { app.say(`p${num2(P.n)}.done`); if (P.n === 1) app.earn('attribute'); }
      bTeach.classList.add('pulse');
    } else if (want && !same(liveRow, want)) { matched = false; rowv.ringAll(false); renderRow(); updateButtons(); }
    rowv.setP(liveP);
  }
  function selectTile(code, from = null) {
    clearSelection();
    selected = from ? { from, code } : { code };
    el.classList.add('has-sel');
    (from ? railEls.nodeEls.get(listAt(rail.tree, from.path)?.[from.index]) : chestEl.querySelector(`[data-tile="${code}"]`))?.classList.add(from ? 'lifted' : 'sel');
    measureCarets(); app.sfx.cue('lift');
    if (from) showTakeOff(from);
  }
  function showTakeOff(from) {
    removeTakeOff();
    const e = railEls.nodeEls.get(listAt(rail.tree, from.path)?.[from.index]); if (!e) return;
    const r = e.getBoundingClientRect(); const er = el.getBoundingClientRect();
    const b = tablet(doc, { label: 'Take off', icon: 'trash', kind: 'sm', name: 'takeoff', onPress: () => { rail.remove(from.path, from.index); clearSelection(); app.sfx.cue('drop'); changed(); } });
    b.classList.add('takeoff'); b.style.left = `${r.left - er.left + r.width / 2 - 32}px`; b.style.top = `${Math.min(r.bottom - er.top + 4, er.height - 140)}px`; el.append(b);
  }
  const removeTakeOff = () => el.querySelector('.takeoff')?.remove();
  function clearSelection() {
    selected = null; el.classList.remove('has-sel'); removeTakeOff();
    chestEl.querySelectorAll('.sel').forEach((n) => n.classList.remove('sel')); railin.querySelectorAll('.lifted').forEach((n) => n.classList.remove('lifted'));
    caretLayer.classList.remove('show');
  }
  function placeSelected(c) {
    if (!selected) return;
    const sel = selected;
    if (sel.from) { const res = rail.move(sel.from, { path: c.path, index: c.index }); clearSelection(); if (res.ok) { app.sfx.cue('drop'); changed(); } return; }
    const ok = addTileNow(sel.code, c.path, c.index);
    if (ok && !(sel.double)) clearSelection();
  }

  // ---- pointer engine
  let down = null;
  el.addEventListener('pointerdown', (e) => {
    lastActivity = performance.now(); nudge();
    if (paused && e.target.closest('[data-tile],.rod,.socket')) stopRun();
    if (popup && !e.target.closest('.pop')) closePopup();
    const t = e.target.closest('[data-tile]');
    const rod = e.target.closest('.rod'); const sock = e.target.closest('.socket');
    if (rod && !dragging && !busy()) { e.preventDefault(); e.stopPropagation(); return setBead(rod, e.clientX); }
    if (sock && !busy()) { e.preventDefault(); e.stopPropagation(); return openLookPopup(sock); }
    const ghostT = e.target.closest('[data-ghost]');
    if (ghostT) { e.preventDefault(); e.stopPropagation(); return applyOneHint(); }
    if (!t || busy() || e.target.closest('.tab')) { if (selected && !e.target.closest('.tab') && !busy()) tapEmpty(e); return; }
    e.preventDefault();
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, el: t, src: t.dataset.src, code: t.dataset.tile, path: t.dataset.path ? JSON.parse(t.dataset.path) : null, index: Number(t.dataset.index), moved: false };
    try { el.setPointerCapture(e.pointerId); } catch { /* no capture in fakes */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 8) { down.moved = true; beginDrag(e); }
    if (dragging) moveDrag(e);
  });
  const end = (e, cancel = false) => {
    if (!down || e.pointerId !== down.id) return;
    const d = down; down = null;
    try { el.releasePointerCapture(e.pointerId); } catch { /* ok */ }
    if (dragging) return endDrag(e, cancel);
    if (!cancel) tapTile(d);
  };
  el.addEventListener('pointerup', (e) => end(e));
  el.addEventListener('pointercancel', (e) => end(e, true));

  function tapTile(d) {
    if (d.src === 'chest') {
      if (hand && HAND_CODES.includes(d.code)) return useByHand(d.code);
      if (selected && !selected.from && selected.code === d.code) { selected.double = true; return clearSelection(); }
      return selectTile(d.code);
    }
    // a tile on the rail
    if (selected?.from && selected.from.index === d.index && key(selected.from.path) === key(d.path)) return clearSelection();
    if (selected && !selected.from) {
      // a tile set down on a doll, an Until or an If goes into the room she touched, however wide the room is
      const inRoom = d.el.classList.contains('ftile') ? roomCaret(carPts, d.x, d.y) : null;
      if (inRoom) return placeSelected(inRoom);
      const c = pickCaret(carPts, d.el.getBoundingClientRect().left + 4, d.el.getBoundingClientRect().top + 30, 80); if (c) return placeSelected(c);
    }
    selectTile(d.code, { path: d.path, index: d.index });
  }
  function tapEmpty(e) {
    if (!selected) return;
    const r = railbox.getBoundingClientRect();
    const inRail = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (inRail) { const c = pickCaret(carPts, e.clientX, e.clientY, 1e9); if (c) return placeSelected(c); }
    clearSelection();
  }
  function beginDrag(e) {
    dragging = { ...down }; selected = null; el.classList.add('has-sel'); removeTakeOff();
    fly.hidden = false; fly.className = `fly ${down.src}`;
    fly.innerHTML = down.src === 'chest' || !down.el.classList.contains('ftile') ? down.el.outerHTML : `<div class="ftile-ghost">${down.el.querySelector('.fhead')?.outerHTML || ''}</div>`;
    fly.firstElementChild?.classList.remove('sel', 'lifted');
    if (down.src === 'rail') down.el.classList.add('lifted');
    app.sfx.cue('lift');
    selected = null; measureCarets(); caretLayer.classList.add('show');
    moveDrag(e);
  }
  function moveDrag(e) {
    const er = el.getBoundingClientRect();
    fly.style.left = `${e.clientX - er.left}px`; fly.style.top = `${e.clientY - er.top}px`;
    const c = nearestCaret(e.clientX, e.clientY);
    caretLayer.querySelectorAll('.near').forEach((n) => n.classList.remove('near'));
    if (c) caretLayer.children[carPts.indexOf(c)]?.classList.add('near');
  }
  function nearestCaret(x, y) {
    const usable = dragging?.src === 'rail' ? carPts.filter((c) => !insideOwn(c, dragging)) : carPts;
    return roomCaret(usable, x, y) || pickCaret(usable, x, y, MAGNET);
  }
  /** The nearest drop place of the innermost room under the point, at any distance (null when no room is under it). */
  function roomCaret(points, x, y) {
    if (!railEls) return null;
    const rooms = [...railEls.listEls].filter(([k]) => k !== '[]').map(([k, e]) => { const r = e.getBoundingClientRect(); return { key: k, left: r.left - 10, top: r.top - 6, right: r.right + 10, bottom: r.bottom + 6 }; });
    return pickInRoom(rooms, points, x, y);
  }
  const insideOwn = (c, d) => { const own = [...d.path, d.index]; return c.path.length > own.length && own.every((v, i) => c.path[i] === v); };
  function endDrag(e, cancel) {
    const d = dragging; dragging = null; fly.hidden = true; fly.innerHTML = '';
    caretLayer.classList.remove('show'); caretLayer.querySelectorAll('.near').forEach((n) => n.classList.remove('near'));
    el.classList.remove('has-sel'); railin.querySelectorAll('.lifted').forEach((n) => n.classList.remove('lifted'));
    if (cancel) return;
    const c = nearestCaret(e.clientX, e.clientY);
    const rr = railbox.getBoundingClientRect();
    const overRail = e.clientX >= rr.left && e.clientX <= rr.right && e.clientY >= rr.top && e.clientY <= rr.bottom;
    const overChest = chestEl.getBoundingClientRect(); const inChest = e.clientX >= overChest.left && e.clientX <= overChest.right && e.clientY >= overChest.top && e.clientY <= overChest.bottom;
    if (d.src === 'chest') {
      if (c) return void addTileNow(d.code, c.path, c.index);
      if (overRail) return void addTileNow(d.code, [], rail.tree.length);
      return;
    }
    if (inChest) { rail.remove(d.path, d.index); app.sfx.cue('drop'); return changed(); }
    const target = c || (overRail ? { path: [], index: rail.tree.length } : null);
    if (target) { const res = rail.move({ path: d.path, index: d.index }, target); if (res.ok) { app.sfx.cue('drop'); changed(); } }
  }
  function setBead(rod, x) {
    const r = rod.getBoundingClientRect(); const n = clamp(Math.floor(((x - r.left) / r.width) * 8) + 1, 2, 8);
    rail.set(JSON.parse(rod.dataset.path), Number(rod.dataset.index), { n }); app.sfx.cue('lift'); changed();
  }
  function openLookPopup(sock) {
    closePopup();
    const pop = h(doc, 'div', 'pop plank'); popup = pop;
    looks.forEach((lk) => { const b = h(doc, 'button', 'swatch', swatchSvg(lk, 56), { type: 'button', 'aria-label': lookName(lk), 'data-look': lk }); b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); const [a, v] = lk.split('='); rail.set(JSON.parse(sock.dataset.path), Number(sock.dataset.index), { a, v }); closePopup(); app.sfx.cue('askYes'); changed(); }); pop.append(b); });
    const r = sock.getBoundingClientRect(); const er = el.getBoundingClientRect();
    el.append(pop);
    const pw = pop.offsetWidth; const left = clamp(r.left - er.left + r.width / 2 - pw / 2, 8, er.width - pw - 8);
    pop.style.left = `${left}px`; pop.style.top = `${Math.max(8, r.top - er.top - pop.offsetHeight - 8)}px`;
  }
  function closePopup() { popup?.remove(); popup = null; }

  // ------------------------------------------------------------------------------------------------ running
  function eventsFor(tree, crateRow) {
    const evs = [];
    const res = run(tree, crateRow, { step: step(), trace: (ev) => evs.push({ tile: ev.tile, p: ev.p, lap: ev.lap, before: ev.row.map((t) => ({ ...t })) }) });
    evs.forEach((ev, i) => { ev.after = evs[i + 1] ? evs[i + 1].before : res.row; ev.pAfter = evs[i + 1] ? evs[i + 1].p : res.p; });
    return { evs, res };
  }
  // a long row (eight toys or more) hurries on from the third toy, so even the last sleigh takes about eight seconds
  const delayFor = (ev) => { const f = fast || (liveRow.length >= 8 && ev.p >= 2); return ev.lap !== undefined ? (f ? 40 : 110) : ['rep', 'end', 'if'].includes(ev.tile.t) ? (f ? 60 : 200) : f ? 160 : 450; };
  async function animateEvent(ev) {
    const tile = ev.tile;
    const tEl = railEls.nodeEls.get(tile);
    if (ev.lap !== undefined) {
      app.sfx.cue('lap'); const beads = tEl?.querySelectorAll('.bead'); const b = beads?.[ev.lap]; b?.classList.add('flick'); later(() => b?.classList.remove('flick'), 160);
      tEl?.classList.add('glow'); later(() => tEl?.classList.remove('glow'), delayFor(ev)); return;
    }
    tEl?.classList.add('glow'); tEl?.scrollIntoView?.({ block: 'nearest' });
    rowv.tott('working');
    const code = codeOf(tile);
    if (tile.t === 'next') { app.sfx.cue('next'); rowv.cogTurn(); rowv.setP(ev.pAfter); }
    else if (tile.t === 'if') { const yes = look(tile, ev.before[ev.p]); app.sfx.cue(yes ? 'askYes' : 'askNo'); tEl?.classList.add(yes ? 'said-yes' : 'said-no'); }
    else if (['paint', 'dab', 'flower', 'cloth'].includes(tile.t)) {
      app.sfx.cue({ paint: 'paint', dab: 'dab', flower: 'flower', cloth: 'cloth' }[tile.t]);
      if (ev.p >= 0 && ev.p < ev.after.length) { liveRow = ev.after.map((t) => ({ ...t })); if (tile.t === 'paint') rowv.paintStroke(ev.p); else if (tile.t === 'dab') rowv.paintStroke(ev.p, 'd'); else if (tile.t === 'flower') rowv.paintStroke(ev.p, 'g'); renderRow({ animate: [ev.p] }); }
    } else if (tile.t === 'stop') { /* paused by the caller */ }

    await wait(reducedMotion() ? Math.min(delayFor(ev), 160) : delayFor(ev));
    tEl?.classList.remove('glow', 'said-yes', 'said-no');
  }
  async function playOn(evs, res, { stepOnce = false } = {}) {
    for (let i = stepSession ? stepSession.i : 0; i < evs.length; i += 1) {
      if (abort) return false;
      const ev = evs[i];
      if (ev.tile.t === 'stop') { if (stepOnce) { stepSession.i = i + 1; continue; } paused = true; setLabel(bPlay, 'Play'); await new Promise((r) => { resume = r; }); paused = false; resume = null; if (abort) return false; setLabel(bPlay, 'Stop'); continue; }
      await animateEvent(ev);
      if (stepSession) stepSession.i = i + 1;
      // a Step stops where something can be seen: the head of a doll and each lap marker run on to the next real move
      const quiet = ev.lap !== undefined || ['rep', 'end'].includes(ev.tile.t);
      if (stepOnce && !(quiet && i < evs.length - 1)) { return i === evs.length - 1 ? true : 'more'; }
    }
    return true;
  }
  function checkAll(tree) {
    const list = crateList();
    return list.map((c) => { const r = run(tree, parseRow(c.row), { step: step() }); return { ok: !!c.want && same(r.row, parseRow(c.want)), tired: r.tired, row: r.row }; });
  }
  async function doPlay() {
    if (busy() && !paused) return;
    if (paused) { resume?.(); return; }
    abort = false; stepSession = null;
    if (hand) { /* a program run from hand mode first clears the live row */ }
    running = true; setPlayState(); clearHint(); clearSelection();
    resetRowAnimated();
    await wait(reducedMotion() ? 100 : 330);
    const tree = rail.tree;
    const { evs, res } = eventsFor(tree, startRow());
    const finished = await playOn(evs, res);
    running = false; setPlayState();
    if (!finished) { rowv.tott('idle'); return; }
    liveRow = res.row; renderRow(); rowv.setP(res.p);
    finish(tree, res);
  }
  function resetRowAnimated() { liveRow = startRow(); liveP = step() < 0 ? liveRow.length - 1 : 0; renderRow(); rowv.setP(liveP); rowv.ringAll(false); rowv.tott('working'); matched = false; updateButtons(); }
  function stopRun() { abort = true; resume?.(); running = false; paused = false; setPlayState(); resetRow(); }
  async function doStep() {
    if (running && !paused) return;
    if (paused) { resume?.(); return; }
    if (!stepSession) { stepSession = { i: 0, ...eventsFor(rail.tree, startRow()) }; resetRowAnimated(); clearHint(); }
    abort = false; running = true;
    const out = await playOn(stepSession.evs, stepSession.res, { stepOnce: true });
    running = false;
    if (out === true) { const s = stepSession; stepSession = null; liveRow = s.res.row; renderRow(); rowv.setP(s.res.p); finish(rail.tree, s.res); }
  }
  function finish(tree, res) {
    rowv.tott('idle');
    if (free) { renderRow(); return; }
    const outs = checkAll(tree);
    const ok = outs.every((o) => o.ok);
    if (ok) return onMatch(tree);
    matched = false; updateButtons();
    renderRow({ compare: true });
    rowv.tott('thinking'); later(() => rowv.tott('idle'), 1800);
    if (res.tired) app.say('line.tired'), rowv.tott('dizzy'), later(() => rowv.tott('idle'), 1300);
    else if (bonusOn) app.say('bonus.differs');
    else if (P.n === 19 && step() === 1 && !story.cur?.beltSaid) { if (story.cur) story.cur.beltSaid = true; app.say('p19.hint'); bGear.classList.add('pulse'); }
    else if (!closeSaid) { closeSaid = true; app.say('line.close'); }

  }
  async function onMatch(tree) {
    matched = true; busyUntil = performance.now() + 500;
    const rows = renderRowRings();

    const first = !story.done[P.id];
    app.sfx.cue('match'); rowv.glad();
    for (let i = 0; i < liveRow.length; i += 1) later(() => app.sfx.cue('ring', i), i * 80);
    if (bonusOn) app.say('bonus.ok');
    else if (first) {
      app.say(`p${num2(P.n)}.done`);
      for (const w of WORDS_OF_PUZZLE[P.n] || []) app.earn(w, 1200);
      const railText = stripStops(rail.text());
      story.done[P.id] = { rail: railText, gears: P.kind === 'both' ? { ...gears } : null, ribbon: null, shown: false };
      story.cur = null; cur = null; hintLevel = 0;
      solved = true;
    } else { app.say('line.match'); solved = true; }
    if (!first && !bonusOn) solved = true;
    save(); updateButtons();
  }
  function renderRowRings() { renderRow({ rings: true }); rowv.ringAll(true); }
  async function teach() {
    if (busy() || !hand) return;
    hand = false; app.say('p01.teach'); bTeach.hidden = true; bTeach.classList.remove('pulse');
    bHand.classList.remove('on');
    await wait(500);
    cur && (cur.hand = false);
    await doPlay();
  }
  function toggleHand() {
    if (busy()) return;
    hand = !hand; app.sfx.cue('tock');
    resetRow(); matched = false; bTeach.hidden = true; updateButtons(); save();
  }
  function anotherCrate() {
    if (busy() || !P?.bonus) return;
    bonusOn = true; crateIdx = 0; hand = false; app.say('bonus.intro'); resetRow(); matched = false; updateButtons(); bAnother.hidden = true; bNext.hidden = true; tabs.replaceChildren();
  }
  async function goNext() {
    if (app.busy) return;
    if (params.watch) { app.sfx.cue('tock'); abort = true; resume?.(); return app.go(params.ret.scene, params.ret.params); }
    if (busy()) return;
    app.sfx.cue('tock');
    const dest = afterSolve(story, P);
    app.setAt({ scene: 'talk' });
    await app.goDest(dest);
  }
  function openGearbox() {
    if (busy()) return;
    bGear.classList.remove('pulse');
    save();
    app.go('gear', { puzzle: P.id, from: 'line', gearsFrom: gears });
  }

  // ---------------------------------------------------------------------------------------------------- hints
  function pressHint() {
    if (paused) stopRun();
    if (!P || busy() || solved || replay) return;
    hintLevel = Math.min(3, hintLevel + 1); rungNow = hintLevel; lastActivity = performance.now(); idleCount = 2;
    app.say(`hint.${hintLevel}`); showHint(); save();
  }
  function clearHint() {
    hintEdits = []; rungNow = 0;
    el.querySelectorAll('.hintring,.ghostt,.pulsering,[data-ghost]').forEach((n) => { n.classList.remove('hintring', 'pulsering'); if (n.classList.contains('ghostt') || n.dataset.ghost !== undefined) n.remove(); });
    hintPanel.hidden = true; hintPanel.replaceChildren(); rowv.cells().forEach((c) => c.classList.remove('hintring'));
  }
  function showHint() {
    clearHint(); if (!P || !hintLevel) return; rungNow = hintLevel;
    const g = lineGuide(P, rail.text());
    if (!g || !g.edits.length) return;
    hintEdits = g.edits;
    const first = g.edits[0];
    const r = rung(g, hintLevel);
    // rung 1: look here
    const bad = firstDifferent(crate(), rail.tree, step());
    if (bad >= 0) rowv.cellEl(bad)?.classList.add('hintring');
    const target = placeEl(first);
    target?.classList.add('pulsering');
    if (first.type === 'insert' && first.code) chestEl.querySelector(`[data-tile="${first.code === 'paint' ? `P${first.node.v}` : codeOf(first.node)}"]`)?.classList.add('pulsering');
    if (hintLevel === 2) ghostFor(first, 1);
    if (hintLevel >= 3) showAll(g);

  }
  function placeEl(e) {
    if (e.type === 'insert') { const c = carPts.findIndex((c0) => key(c0.path) === key(e.path) && c0.index === e.index); const n = caretLayer.children[c]; n?.classList.add('hintcaret'); return n; }
    if (e.type === 'move') return railEls.nodeEls.get(listAt(rail.tree, e.from.path)?.[e.from.index]);
    const nd = listAt(rail.tree, e.path)?.[e.index]; const t = railEls.nodeEls.get(nd);
    if (e.type === 'count') return t?.querySelector('.rod'); if (e.type === 'look') return t?.querySelector('.socket');
    return t;
  }
  function ghostFor(e, n) {
    caretLayer.classList.add('show');
    const badge = (k) => `<b class="gnum">${k}</b>`;
    if (e.type === 'insert') {
      const c = carPts.findIndex((c0) => key(c0.path) === key(e.path) && c0.index === e.index); const cEl = caretLayer.children[c]; if (!cEl) return;
      const code = codeOf(e.node);
      const g = h(doc, 'button', `ghostt tile t-${code}`, `${['rep', 'if', 'end'].includes(code) ? tileIcon(code) : tileIcon(code)}<span class="word">${WORD[code]}</span>${badge(n)}`, { type: 'button', 'data-ghost': '', 'aria-label': `Hint: put in ${WORD[code]}` });
      g.style.left = cEl.style.left; g.style.top = `${parseFloat(cEl.style.top) + parseFloat(cEl.style.height) / 2 - 46}px`; caretLayer.append(g);
    } else if (e.type === 'remove' || e.type === 'replace') {
      const t = placeEl(e); if (!t) return; t.classList.add('hintring'); t.insertAdjacentHTML('beforeend', `${badge(n)}<span class="outmark" data-ghost>out</span>`);
      if (e.type === 'replace') t.insertAdjacentHTML('beforeend', `<span class="repl" data-ghost>${tileIcon(codeOf(e.node), 0.5)}</span>`);
    } else if (e.type === 'count') { const t = placeEl(e); if (t) { t.classList.add('hintring'); t.insertAdjacentHTML('beforeend', `<span class="gcount" data-ghost>${e.n}</span>`); } }
    else if (e.type === 'look') { const t = placeEl(e); if (t) { t.classList.add('hintring'); t.insertAdjacentHTML('beforeend', `<span class="gcount" data-ghost>${lookName(`${e.a}=${e.v}`)}</span>`); } }
    else if (e.type === 'move') { const t = placeEl(e); t?.classList.add('hintring'); t?.insertAdjacentHTML('beforeend', `${badge(n)}<span class="outmark" data-ghost>move</span>`); }
  }
  function showAll(g) {
    // a ghost of the finished rail with the new pieces numbered, and Do it for me
    hintPanel.hidden = false;
    const solText = g.solution;
    hintPanel.append(h(doc, 'div', 'hp-title', 'Show me: the finished rail'));
    const body = h(doc, 'div', 'hp-body', '', { inert: '', 'aria-hidden': 'true' }); hintPanel.append(body); // a picture of the finished rail: nothing in it is a control
    const preview = createRail({ budget: 99, text: rail.text() });
    const tagged = new Map(); let k = 0;
    for (const e of g.edits) { k += 1; if (e.type === 'insert') { const nn = JSON.parse(JSON.stringify(e.node)); nn._n = k; preview.insert(e.path, e.index, nn, { force: true }); } else { applyEdit(preview, e); } }
   
    renderTree(doc, body, preview.tree, { lookWord: lookName });
    body.querySelectorAll('[data-tile]').forEach((n) => n.classList.add('ghostt'));
    const nodes = []; const collect = (list) => list.forEach((n) => { nodes.push(n); if (n.body) collect(n.body); if (n.yes) { collect(n.yes); collect(n.no); } }); collect(preview.tree);
    const rr = renderTree(doc, body, preview.tree, { lookWord: lookName });
    rr.nodeEls.forEach((e2, n) => { e2.classList.add('ghostt'); if (n._n) e2.insertAdjacentHTML('beforeend', `<b class="gnum">${n._n}</b>`); });
    const doit = tablet(doc, { label: 'Show me', aria: 'Do it for me', icon: 'hand', name: 'doit', onPress: () => doItForMe() }); hintPanel.append(doit);
    placeHint(body);
    let n = 0; for (const e of g.edits) { n += 1; if (e.type !== 'insert' && n <= 9) ghostFor(e, n); }
  }
  // the panel is the window's size and place; the picture in it is scaled down (never up) to fit what is left of it
  function placeHint(body = hintPanel.querySelector('.hp-body')) {
    if (hintPanel.hidden || !body) return;
    const r = win.getBoundingClientRect(), e = el.getBoundingClientRect();
    hintPanel.style.left = `${r.left - e.left}px`; hintPanel.style.top = `${r.top - e.top}px`; hintPanel.style.width = `${r.width}px`; hintPanel.style.height = `${r.height}px`;
    const pic = body.firstElementChild; if (!pic) return;
    body.style.removeProperty('--k'); pic.style.transform = '';
    const title = hintPanel.querySelector('.hp-title'); const doit = hintPanel.querySelector('.tab');
    const availW = r.width - 24 - (doit ? doit.offsetWidth + 10 : 0) - 18, availH = r.height - 16 - (title ? title.offsetHeight + 2 : 0) - 16;
    const w = pic.scrollWidth || pic.offsetWidth || 1, hh = pic.scrollHeight || pic.offsetHeight || 1;
    const k = Math.max(0.3, Math.min(1, availW / w, availH / hh));
    pic.style.transform = `scale(${k})`; body.style.width = `${w * k + 18}px`; body.style.height = `${hh * k + 16}px`;
  }
  async function doItForMe() {
    if (busy()) return;
    const g = lineGuide(P, rail.text()); if (!g) return;
    hintPanel.hidden = true;
    for (const e of g.edits) { applyEdit(rail, e); app.sfx.cue('drop'); drawRail(); await wait(350); }
    clearHint(); changed(true); hintLevel = Math.min(3, hintLevel); save();
  }
  function applyOneHint() {
    if (!hintEdits.length) return;
    const e = hintEdits[0]; applyEdit(rail, e); app.sfx.cue('drop'); changed(); hintLevel = Math.max(0, hintLevel - 1 || 0); hintLevel = 0; save();
  }

  // --------------------------------------------------------------------------------------------- free-line tools
  function shuffleRow() {
    if (busy()) return; const kinds = 'HRD', cols = '.rbk'; const n = 6;
    freeRow = Array.from({ length: n }, () => `${kinds[(Math.random() * 3) | 0]}${cols[(Math.random() * 4) | 0]}0-`).join(' '); resetRow(); save();
  }
  function rowFromShelf() {
    if (busy()) return; const sh = S.free.shelf; if (!sh.length) return shuffleRow();
    freeRow = sh.slice(0, 6).map((t) => `${t.k}${t.c}${t.d}${t.f ? 'f' : '-'}`).join(' '); resetRow(); save();
  }
  function hangOnWall() {
    if (busy() || !free) return;
    const pats = S.free.patterns; const entry = { rail: rail.text(), row: freeRow };
    if (pats.some((p) => p.rail === entry.rail && p.row === entry.row)) { app.sfx.cue('tock'); app.say('wall.dup'); return; }
    const arr = [...pats]; if (arr.length >= 6) arr.shift(); arr.push(entry);
    S.free.patterns = arr; app.save(); app.sfx.cue('seal'); app.say('wall.say');
  }
  if (free) {
    rowv.toys.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.cell'); if (!c || busy()) return; e.preventDefault();
      const i = [...rowv.toys.children].indexOf(c); const toys = parseRow(freeRow);
      const t = toys[i]; const order = ['H.', 'Hr', 'Hb', 'Hk', 'R.', 'Rr', 'Rb', 'Rk', 'D.', 'Dr', 'Db', 'Dk'];
      const nx = order[(order.indexOf(`${t.k}${t.c}`) + 1) % order.length]; toys[i] = { ...t, k: nx[0], c: nx[1] };
      freeRow = toys.map(show).join(' '); resetRow(); save();
    });
  }

  // -------------------------------------------------------------------------------------------------- start up
  // hook helpers
  const sc = {
    el,
    state: () => ({
      rail: rail.text(), railCount: rail.size(), budget, selected: selected ? (selected.code || null) : null,
      row: liveRow.map(show).join(' '), want: crateWant() ? crateWant().map(show).join(' ') : null, crate: crateIdx, crates: P ? P.crates.length : 1,
      gears, tray: null, goals: null, step: step(), matched, solved, busy: busy(), hint: hintLevel, line: app.line?.id || null, puzzleId: P?.id || null, hand, running, paused,
    }),
    tile: (code) => centre(chestEl.querySelector(`[data-src="chest"][data-tile="${code}"]`)),
    slot: (i) => { const top = carPts.filter((c) => c.path.length === 0); const c = i === 'end' ? top[top.length - 1] : top[i]; return c ? centreOfCaret(c) : null; },
    caretList: () => carPts.map((c) => ({ path: c.path, index: c.index, ...clampPt(c.x, c.y) })),
    frames: () => [...railin.querySelectorAll('.ftile')].map((f) => ({ code: f.dataset.tile, path: JSON.parse(f.dataset.path), index: Number(f.dataset.index), rod: centre(f.querySelector(':scope > .fhead .rod')), socket: centre(f.querySelector(':scope > .fhead .socket')) })),
    rod: (pathKey, n) => { const r = [...railin.querySelectorAll('.rod')].find((x) => `${x.dataset.path}|${x.dataset.index}` === pathKey); if (!r) return null; const b = r.getBoundingClientRect(); return { x: Math.round(b.left + (b.width * (n - 0.5)) / 8), y: Math.round(b.top + b.height / 2) }; },
    swatch: (lk) => centre(el.querySelector(`.pop [data-look="${lk}"]`)),
    toy: (i) => centre(rowv.cellEl(i)),
    startAction: { play: () => bPlay.click() },
    destroy() { destroyed = true; clearTimeout(nudgeT); timers.forEach(clearTimeout); bd.destroy(); abort = true; resume?.(); window.removeEventListener('resize', onResize); clearInterval(idleTimer); winObserver?.disconnect(); },
    start() { layoutAll(); },
  };
  function clampPt(x, y) { return { x: Math.round(x), y: Math.round(y) }; }
  function centreOfCaret(c) { return clampPt(c.x, c.y); }
  const onResize = () => { layoutAll(); };
  window.addEventListener('resize', onResize);
  const winObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { const w = win.clientWidth, hh = win.clientHeight; if (w && hh && (w !== lastWin[0] || hh !== lastWin[1])) { lastWin[0] = w; lastWin[1] = hh; rowv.size(w, hh, sizeOpts(w)); measureCarets(); } }) : null;
  const lastWin = [0, 0]; winObserver?.observe(win);
  // a first quiet nudge, never a penalty: after six seconds of nothing, the pot the Order asks for pulses (puzzles 1 and 2)
  let nudgeT = 0;
  const nudge = () => {
    clearTimeout(nudgeT); chestEl.querySelectorAll('.nudge').forEach((n) => n.classList.remove('nudge', 'pulsering'));
    if (!P || replay || solved || (P.n !== 1 && P.n !== 2)) return;
    const want = rail.size() === 0 ? (P.n === 1 ? 'Pr' : 'Pb') : P.n === 2 && rail.text() === 'Pb' ? 'n' : null;
    if (!want) return;
    nudgeT = setTimeout(() => { if (!destroyed && !busy()) chestEl.querySelector(`[data-tile="${want}"]`)?.classList.add('nudge', 'pulsering'); }, 6000);
  };
  const idleTimer = setInterval(() => {
    if (destroyed || running || document.hidden) return;
    if (performance.now() - lastActivity > 25000 && idleCount < 2) { idleCount += 1; lastActivity = performance.now(); rowv.tott('thinking'); later(() => rowv.tott('idle'), 1600); }
  }, 2500);

  // initial state
  rowv.setCount(liveRow.length);
  rowv.setOrder(crateWant());
  chestEl.classList.toggle('no-b', shelfB.hidden); chestEl.classList.toggle('two', !shelfB.hidden);
  drawRail(); resetRow(); updateButtons();
  setPlayState();
  if (replay && !params.watch) { const res = run(rail.tree, startRow(), { step: step() }); liveRow = res.row; renderRow({ rings: true }); rowv.ringAll(true); rowv.setP(res.p); matched = true; solved = true; updateButtons(); }
  if (P) {
    app.prepare([`p${num2(P.n)}.done`, 'hint.1', 'hint.2', 'hint.3', 'line.close', 'rail.full']);
    if (!replay) app.setAt({ scene: 'line', puzzle: P.id });
    if (!app.params.silentIntro) later(() => { app.say(`p${num2(P.n)}.intro`); if (P.n === 17 && story.choice.chip === 'sent') app.sayLater([`p17.intro`, 'p17.chip']); }, 250);
  } else app.say('freeline.say');
  nudge();
  if (hintLevel && P && !solved) later(showHint, 200);
  if (params.watch) { later(() => { if (!destroyed) doPlay(); }, 1100); }
  if (params.pattern) { freeRow = params.pattern.row; rail.load(params.pattern.rail); app.freeRow = freeRow; drawRail(); resetRow(); later(() => doPlay(), 1100); }
 
  return sc;
}

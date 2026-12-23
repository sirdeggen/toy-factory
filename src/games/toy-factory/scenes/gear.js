// The Gearbox scene (DESIGN.md 3.4, 6.9 item 7): a brass plate with pegs, a crank that never stops, gears she places.
// Also the Gear Garden (free play) and the gearbox of the last puzzle.
import { h, wait } from '../ui/dom.js';
import { tablet } from '../ui/tablet.js';
import { hud, strip } from '../ui/hud.js';
import { backdrop } from '../ui/backdrop.js';
import { gearSvg } from '../art/svg.js';
import { tottSvg, audreySvg } from '../art/people.js';
import { paintInterior } from '../art/interiors.js';
import { plateSvg } from '../art/gearplate.js';
import { reducedMotion } from '../art/bake.js';
import { byId, boardOf } from '../puzzles.js';
import { analyse, metAll, meets, phases, phaseAt, frac, beltStep, teethOf } from '../gears.js';
import { gearGuide, rung } from '../hints.js';
import { WORDS_OF_PUZZLE, afterSolve } from '../story.js';
import { isCompact, minHit, gardenPegs, minPegDistance, gearScale, pegButton } from '../layout.js';
import { markScroller } from '../ui/scroll.js';

const FACE = { 1: 'g-gold', 2: 'g-b', 3: 'g-redl' };
const LOADS = { 'meet-the-teeth': ['Drum'], 'the-other-way': ['Drum'], 'two-routes': ['Drum', 'Brush wheel'], 'quicker-wheel': ['Brush wheel'], 'two-speeds': ['Drum', 'Quick brush'], 'nine-turns': ['Brush wheel'], 'last-sleigh': ['Carriage'] };
const num2 = (n) => String(n).padStart(2, '0');
const peg2 = (id) => id.split(',').map(Number);
export const badge = (w) => { const [n, d] = frac(Math.abs(w[0]), w[1]); if (n === 1 && d === 1) return ''; if (d === 1) return `x${n}`; if (n === 1) return `1/${d}`; return n > d ? `x${Math.floor(n / d)} ${n % d}/${d}` : `${n}/${d}`; };

function gardenBoard(extra = []) {
  return { pegs: [...gardenPegs(), ...extra], driver: { peg: '3,3', r: 2, dir: 1 }, fixed: [], tray: { 1: 99, 2: 99, 3: 99 }, goals: [], links: [] };
}

export async function mountGear(app, params = {}) {
  const { doc, S } = app; const story = S.story;
  const P = params.puzzle ? byId(params.puzzle) : null; const garden = !P;
  const back = params.from === 'line' || !!params.watch;
  const replay = !!(P && story.done[P.id]);
  let board = P ? boardOf(P) : gardenBoard();
  if (garden) { const g = S.free.garden; board.links = g?.links ? [...g.links] : []; if (g?.flip) board.driver = { ...board.driver, dir: -1 }; }
  let placed = {};
  if (P) {
    const rec = replay ? story.done[P.id] : null; const cur = !replay && story.cur?.id === P.id ? story.cur : null;
    placed = P.kind === 'both' ? { ...(params.gearsFrom || (replay ? rec.gears : cur?.gears) || {}) } : replay ? { ...(rec.gears || {}) } : { ...(cur?.gears || {}) };
    if (!replay && !cur) story.cur = { id: P.id, rail: '', gears: {}, hint: 0, hand: false, crate: 0 };
  }
  else if (S.free.garden?.gears) placed = { ...S.free.garden.gears };
  else if (garden) placed = { '7,3': 2 }; // the first visit: one gear already turns beside the crank, so the board is not an empty field of pegs
  const names = P ? LOADS[P.id] || [] : [];
  const night = P ? P.ch : 2;
  const undo = []; let selected = null; let drag = null; let met = false; let solvedAt = 0; let solved = !!(replay && P.kind !== 'both'); let hint = P && !replay && story.cur?.id === P.id ? story.cur.hint : 0;
  let crankAngle = 0; let lastT = 0; let raf = 0; let destroyed = false; let jamSaid = false; let chainFrom = null; let shaking = false; let lastTick = 0; let lastTeeth = 0;
  const timers = new Set(); const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!destroyed) fn(); }, ms); timers.add(t); };

  // ---- DOM
  const el = h(doc, 'div', `scene gearscene night${night}${garden ? ' garden' : ''}`);
  const H = hud(app, { title: garden ? 'Gear Garden' : `Night ${P.ch}`, sub: garden ? '' : P.title, hint: !garden && !replay, onHint: () => pressHint(), back: garden ? () => app.go('hub') : null });
  const plate = h(doc, 'div', 'plate frame'); const bgHost = h(doc, 'div', 'bghost'); const svgHost = h(doc, 'div', 'svghost');
  // the board lies in a pan: as big as the window allows, and scrolled (and marked so) only where the pegs need more room
  const pan = h(doc, 'div', 'pan'); const panin = h(doc, 'div', 'panin'); markScroller(pan); pan.append(panin);
  plate.append(bgHost, pan); panin.append(svgHost);
  const pegLayer = h(doc, 'div', 'peglayer');
  // Tott and Audrey stand at the foot of the plate, watching the crank, whenever the board leaves room for them
  const figs = h(doc, 'div', 'gfigs', `<span class="gf gf-tott">${tottSvg(200, 'working')}</span><span class="gf gf-aud">${audreySvg(200, 'idle')}</span>`);
  plate.insertBefore(figs, pan); panin.append(pegLayer);
  const side = h(doc, 'div', 'gside');
  const goalCard = h(doc, 'div', 'goalcard frame'); const trayEl = h(doc, 'div', 'tray plank');
  const ln = strip(app, 'strip gstrip');
  const btns = h(doc, 'div', 'gbtns');
  const bUndo = tablet(doc, { label: 'Undo', icon: 'undo', name: 'undo', repeat: true, onPress: () => doUndo() });
  const bClear = tablet(doc, { label: 'Clear', icon: 'clear', name: 'clear', onPress: () => { if (!Object.keys(placed).length) return; snap(); placed = {}; app.sfx.cue('tock'); changed(); } });
  const bNext = tablet(doc, { label: back ? 'Back' : 'Next', icon: back ? 'back' : 'next', kind: 'primary', name: back ? 'backline' : 'next', onPress: () => goNext(back) });
  const bFlip = tablet(doc, { label: 'Flip crank', icon: 'flip', kind: 'big', name: 'flip', onPress: () => { board.driver = { ...board.driver, dir: -board.driver.dir }; changed(); } });
  const bLink = tablet(doc, { label: 'Chain', icon: 'link', kind: 'sm', name: 'chain', onPress: () => { chainFrom = chainFrom === 'on' ? null : 'on'; bLink.classList.toggle('on', chainFrom === 'on'); } });
  const bBackGarden = tablet(doc, { label: 'Hub', icon: 'free', kind: 'sm', name: 'hub', onPress: () => app.go('hub') });
  btns.append(bUndo, bClear); if (garden) btns.append(bFlip, bLink); bNext.hidden = !(back || solved); btns.append(bNext);

  side.append(goalCard, trayEl, btns);
  const hintInfo = h(doc, 'div', 'ghint'); plate.append(hintInfo);
  const fly = h(doc, 'div', 'gfly'); fly.hidden = true;
  el.append(H.el, h(doc, 'div', 'hudspace'), plate, side, ln.el, fly);
  if (garden) goalCard.hidden = true;
  // as in the Line scene: on a wide screen the line is written in the banner and the board gets the strip's height
  const fitLine = () => {
    const wide = H.btext.offsetParent !== null && getComputedStyle(H.btext).display !== 'none';
    const over = wide && H.btext.scrollHeight > H.btext.clientHeight + 3;
    el.classList.toggle('stripon', over); if (wide || over) layoutAll();
  };
  app.setSink((line) => { ln.set(line); H.setLine(line); el.classList.remove('stripon'); if (line) requestAnimationFrame(fitLine); });
  const bd = backdrop(app, el, (g, W, Hh, layer) => paintInterior(g, W, Hh, layer, night === 6 ? 6 : night, {}), { live: { aurora: false, snow: 0 }, onSize: () => layoutAll() });

  // ---- geometry
  let geo = null; let panned = false;
  function computeGeo() {
    const W = plate.clientWidth, Hh = plate.clientHeight; if (W < 50 || Hh < 50) return null;
    const rot = innerHeight > innerWidth; // the plate rotates when the screen is portrait
    const hit = minHit(innerWidth, innerHeight);
    const xs = board.pegs.map((p) => p[0]), ys = board.pegs.map((p) => p[1]);
    const fit = gearScale(board.pegs, W, Hh, { rot, hit }); const { u, bw, bh } = fit;
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const BW = fit.w, BH = fit.h; // the board's own size: the window's, or more where the pegs need it
    const ox = (BW - bw * u) / 2, oy = (BH - bh * u) / 2;
    const P2 = (x, y) => (rot ? [ox + (maxY - y) * u, oy + (x - minX) * u] : [ox + (x - minX) * u, oy + (y - minY) * u]);
    return { W: BW, Hh: BH, vW: W, vH: Hh, pan: fit.pan, u, rot, P: P2, rot0: rot ? Math.PI / 2 : 0, mb: BH - (oy + bh * u), ms: ox, peg: pegButton(u, minPegDistance(board.pegs), hit) };
  }
  const posOf = (peg) => { const [x, y] = peg2(peg); return geo.P(x, y); };

  // ---- gear drawing
  let svg = null; const spinEls = new Map(); let ph = {}; let an = null;
  function gearGroup(peg, r, kind) {
    const [px, py] = posOf(peg); const R = r * geo.u; const tooth = Math.max(4, geo.u * 0.15);
    const face = kind === 'crank' ? 'g-redl' : kind === 'drum' ? 'g-lacq' : FACE[r];
    let extra = '';
    if (kind === 'crank') extra = `<circle r="${R * 0.55}" fill="none" stroke="#E2B04A" stroke-width="2"/>${[0, 1, 2, 3].map((i) => `<path d="M0 0 L${(R * 0.48).toFixed(1)} -${(R * 0.1).toFixed(1)} L${(R * 0.48).toFixed(1)} ${(R * 0.1).toFixed(1)}Z" transform="rotate(${i * 90 + 20})" fill="#BFE0F0" stroke="#0E0B0F" stroke-width="1.4"/>`).join('')}<circle cx="${R * 0.8}" cy="0" r="${Math.max(5, R * 0.1)}" fill="url(#g-gold)" stroke="#0E0B0F" stroke-width="1.6"/>`;
    if (kind === 'drum') extra = `<circle r="${R * 0.6}" fill="none" stroke="#C23A34" stroke-width="${Math.max(4, R * 0.1)}"/><circle r="${R * 0.6}" fill="none" stroke="#0E0B0F" stroke-width="1"/>`;
    const body = gearSvg(teethOf(r), R, { label: false, face, tooth });
    const inner = body.slice(0, body.indexOf('</g>') + 4);
    const spin = inner.replace(/^<g transform="rotate\([^)]*\)">/, '<g class="spin">').replace('</g>', `${extra}</g>`);
    const fs = Math.max(18, R * 0.5);
    return `<g class="gear ${kind}" data-peg="${peg}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})">${spin}<text y="${(fs * 0.34).toFixed(1)}" text-anchor="middle" font-family="Berkshire Swash" font-size="${fs.toFixed(1)}" fill="#0E0B0F" pointer-events="none">${kind === 'crank' ? '' : teethOf(r)}</text></g>`;
  }
  function arrowFor(peg, r, w, met1) {
    if (!w || w[0] === 0) return '';
    const [px, py] = posOf(peg); const R = r * geo.u + Math.max(4, geo.u * 0.15) + 7; const cw = w[0] > 0; const col = met1 ? '#F6D77A' : '#E2B04A';
    const a0 = -2.2, a1 = -0.9; const x0 = Math.cos(cw ? a0 : a1) * R, y0 = Math.sin(cw ? a0 : a1) * R, x1 = Math.cos(cw ? a1 : a0) * R, y1 = Math.sin(cw ? a1 : a0) * R;
    const ta = (cw ? a1 : a0) + (cw ? 0.5 : -0.5) * Math.PI;
    const hx = x1, hy = y1; const s = 8;
    const head = `<path d="M${hx} ${hy} L${hx - Math.cos(ta - 0.5) * s * -1} ${hy - Math.sin(ta - 0.5) * s * -1} M${hx} ${hy} L${hx + Math.cos(ta + 0.5) * s * -1} ${hy + Math.sin(ta + 0.5) * s * -1}" />`;

    const dir = cw ? 1 : -1; const tx = Math.cos(cw ? a1 : a0), ty = Math.sin(cw ? a1 : a0); const tang = [-ty * dir, tx * dir];
    const tipx = hx + tang[0] * 0, tipy = hy + tang[1] * 0;
    const px1 = tipx - tang[0] * s + tang[1] * s * 0.6, py1 = tipy - tang[1] * s - tang[0] * s * 0.6, px2 = tipx - tang[0] * s - tang[1] * s * 0.6, py2 = tipy - tang[1] * s + tang[0] * s * 0.6;
    return `<g class="arrow" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R.toFixed(1)} ${R.toFixed(1)} 0 0 ${cw ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="#0E0B0F" stroke-width="7" stroke-linecap="round"/><path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R.toFixed(1)} ${R.toFixed(1)} 0 0 ${cw ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/><path d="M${tipx.toFixed(1)} ${tipy.toFixed(1)} L${px1.toFixed(1)} ${py1.toFixed(1)} L${px2.toFixed(1)} ${py2.toFixed(1)}Z" fill="${col}" stroke="#0E0B0F" stroke-width="1.4"/></g>`;
  }
  function pegDots() {
    return board.pegs.map(([x, y]) => { const [px, py] = geo.P(x, y); const id = `${x},${y}`; const used = id === board.driver.peg || placed[id] || (board.fixed || []).some((f) => f.peg === id); return used ? '' : `<g class="peg" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><circle r="15" fill="#0E0B0F" opacity=".5"/><circle r="13.4" fill="none" stroke="#F4EBD9" stroke-width="2.4" stroke-dasharray="2.6 3.2" stroke-linecap="round"/><circle r="11" fill="#0E0B0F" opacity=".55"/><circle r="10" fill="#0E0B0F"/><circle r="8.4" fill="url(#g-gold)" stroke="#9A6A1E" stroke-width="1.2"/><circle r="5.2" fill="none" stroke="#9A6A1E" stroke-width="1" opacity=".7"/><path d="M-3.6 1.8 L3.6 -1.8" stroke="#0E0B0F" stroke-width="2.4" stroke-linecap="round"/><path d="M-5.4 -4.6 A7.2 7.2 0 0 1 1 -7" stroke="#fff" stroke-width="1.8" fill="none" opacity=".75" stroke-linecap="round"/></g>`; }).join('');
  }
  function chainsSvg() {
    return (board.links || []).map(([a, b]) => { const [x1, y1] = posOf(a), [x2, y2] = posOf(b); const len = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(2, Math.round(len / 14)); const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      return `<g class="chain"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0E0B0F" stroke-width="12" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#E2B04A" stroke-width="7" stroke-linecap="round" stroke-dasharray="9 5"/>${[a, b].map((p) => { const [cx, cy] = posOf(p); const rr = Math.max(13, geo.u * 0.6); return `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="url(#g-gold)" stroke="#0E0B0F" stroke-width="2.4"/><circle cx="${cx}" cy="${cy}" r="${rr * 0.62}" fill="none" stroke="#9A6A1E" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${rr * 0.24}" fill="#0E0B0F"/><path d="M${cx - rr * 0.6} ${cy - rr * 0.2} A${rr * 0.65} ${rr * 0.65} 0 0 1 ${cx - rr * 0.05} ${cy - rr * 0.7}" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>`; }).join('')}</g>`; }).join('');
  }
  function goalMarks(metList) {
    return board.goals.map((g, i) => {
      const [px, py] = posOf(g.peg); const ok = metList[i]; const col = ok ? '#F6D77A' : '#F4EBD9';
      const w = g.speed !== undefined ? `x${g.speed}` : ''; const r = geo.u * 1.8;
      const dirTxt = g.dir ? (g.dir > 0 ? '\u21BB' : '\u21BA') : '';
      return `<g class="goalmark" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><circle r="${r.toFixed(1)}" fill="none" stroke="#0E0B0F" stroke-width="6" stroke-dasharray="8 7" opacity=".7"/><circle r="${r.toFixed(1)}" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="8 7"/><g transform="translate(${(r * 0.72).toFixed(1)} ${(-r * 0.72).toFixed(1)})"><circle r="${Math.max(17, geo.u * 0.78)}" fill="url(#g-gold)" stroke="#0E0B0F" stroke-width="2.6"/><circle r="${Math.max(17, geo.u * 0.78) - 4.5}" fill="${ok ? 'url(#g-gold)' : '#1A141C'}" stroke="#9A6A1E" stroke-width="1.6"/><circle cx="0" cy="${-(Math.max(17, geo.u * 0.78) - 2.4)}" r="1.5" fill="#0E0B0F"/><text y="${Math.max(17, geo.u * 0.78) * 0.36}" text-anchor="middle" font-family="Berkshire Swash" font-size="${Math.max(18, geo.u * 0.72)}" fill="${ok ? '#0E0B0F' : '#F6D77A'}">${w || dirTxt}</text></g></g>`;
    }).join('');
  }
  function render() {
    geo = computeGeo(); if (!geo) return;
    an = analyse(board, placed);
    ph = an.valid ? phases(board, placed) : phases(board, {});
    const jamPegs = new Set(); if (an.jam) for (const g of an.gears) jamPegs.add(g.peg);
    const metList = board.goals.map((g) => (an.valid ? meets(board, placed, g) : false));
    let s = `<svg class="boardsvg" width="${geo.W}" height="${geo.Hh}" viewBox="0 0 ${geo.W} ${geo.Hh}">`;
    const [ox0, oy0] = geo.P(Math.min(...board.pegs.map((q) => q[0])), geo.rot ? Math.max(...board.pegs.map((q) => q[1])) : Math.min(...board.pegs.map((q) => q[1])));
    s += pegDots() + chainsSvg();
    s += gearGroup(board.driver.peg, board.driver.r, 'crank');
    for (const f of board.fixed || []) s += gearGroup(f.peg, f.r, 'drum');
    for (const [peg, r] of Object.entries(placed)) s += gearGroup(peg, r, 'loose');
    for (const g of an.gears) { const w = an.at(g.peg); if (w && an.valid) s += arrowFor(g.peg, g.r, w, metList.some((m, i) => m && board.goals[i].peg === g.peg)); }
    for (const g of an.gears) { const w = an.at(g.peg); const t = w && an.valid ? badge(w) : ''; if (t && g.peg !== board.driver.peg) { const [px, py] = posOf(g.peg); s += `<g class="spd" transform="translate(${px.toFixed(1)} ${(py + g.r * geo.u * 0.55).toFixed(1)})"><rect x="-27" y="-15" width="54" height="29" rx="14" fill="#0E0B0F"/><rect x="-25" y="-13" width="50" height="25" rx="12.5" fill="url(#g-gold)" stroke="#9A6A1E" stroke-width="1.4"/><circle cx="-18" cy="0" r="1.8" fill="#9A6A1E"/><circle cx="18" cy="0" r="1.8" fill="#9A6A1E"/><path d="M-14 -9 H12" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/><text y="6" text-anchor="middle" font-family="Berkshire Swash" font-size="18" fill="#0E0B0F">${t}</text></g>`; } }
    s += goalMarks(metList);
    s += '<g class="previewlayer"></g></svg>';
    bgHost.innerHTML = `<svg class="boardsvg" width="${geo.vW}" height="${geo.vH}" viewBox="0 0 ${geo.vW} ${geo.vH}">${plateSvg(geo.vW, geo.vH)}</svg>`; placeFigs();
    panin.style.width = `${geo.W}px`; panin.style.height = `${geo.Hh}px`; pan.classList.toggle('panning', geo.pan);
    svgHost.innerHTML = s; svg = svgHost.firstElementChild;
    spinEls.clear(); svg.querySelectorAll('.gear').forEach((g) => spinEls.set(g.dataset.peg, { spin: g.querySelector('.spin'), jam: jamPegs.has(g.dataset.peg) }));
    // peg buttons
    pegLayer.replaceChildren(...board.pegs.map(([x, y]) => { const id = `${x},${y}`; const [px, py] = geo.P(x, y); const b = h(doc, 'button', 'pegbtn', '', { type: 'button', 'data-peg': id, 'aria-label': placed[id] ? `Peg, ${teethOf(placed[id])} tooth gear here` : `Peg ${id}, empty` }); b.style.left = `${px - geo.peg / 2}px`; b.style.top = `${py - geo.peg / 2}px`; b.style.width = b.style.height = `${geo.peg}px`; return b; }));
    if (geo.pan && !panned) { panned = true; pan.scrollLeft = (geo.W - geo.vW) / 2; pan.scrollTop = (geo.Hh - geo.vH) / 2; } else if (!geo.pan) panned = false;
    applyAngles(0);
    updateGoalCard(metList); updateTray();
    const allMet = board.goals.length > 0 && metList.every(Boolean);
    if (allMet && !met) { met = true; solvedAt = performance.now(); later(checkSolved, 1550); } else if (!allMet) { met = false; }
    if (an.jam && !jamSaid) { jamSaid = true; app.say('gear.jam'); app.sfx.cue('jam'); }
    if (!an.jam) jamSaid = false;
    bUndo.classList.toggle('off', !undo.length); bClear.classList.toggle('off', !Object.keys(placed).length);
  }
  function placeFigs() {
    // Tott and Audrey stand in the bottom corners, behind the gears, and step out of the picture where pegs would crowd them
    if (geo.pan) { figs.hidden = true; return; }
    const size = Math.round(Math.max(0, Math.min(190, geo.Hh * 0.3)));
    const statics = [...board.pegs.map(([x, y]) => ({ at: geo.P(x, y), r: 16 })), ...[board.driver, ...(board.fixed || [])].map((g) => ({ at: posOf(g.peg), r: g.r * geo.u + 8 }))];
    const crowded = (x0) => statics.some(({ at, r }) => at[0] + r > x0 && at[0] - r < x0 + size && at[1] + r > geo.Hh - 16 - size && at[1] - r < geo.Hh - 16);
    const left = size >= 96 && !crowded(20), right = size >= 96 && !crowded(geo.W - 20 - size);
    figs.style.setProperty('--fs', `${size}px`);
    figs.children[0].hidden = !left; figs.children[1].hidden = !right; figs.hidden = !(left || right);
  }
  function applyAngles(t) {
    const base = geoRot0();
    spinEls.forEach(({ spin, jam }, peg) => {
      const p = ph[peg]; let a = p ? phaseAt(p, crankAngle) : 0;
      if (jam) a = (an.gears.length ? 0 : 0) + (reducedMotion() ? 0 : Math.sin(t / 1000 * Math.PI * 28) * 0.026);
      spin?.setAttribute('transform', `rotate(${((a + base) * 180 / Math.PI).toFixed(2)})`);
    });
  }
  const geoRot0 = () => (geo ? geo.rot0 : 0);
  function updateGoalCard(metList) {
    if (!P) return;
    goalCard.innerHTML = '';
    goalCard.append(...board.goals.map((g, i) => { const ok = metList[i]; const row = h(doc, 'div', `goalrow${ok ? ' met' : ''}`); const dir = g.dir ? (g.dir > 0 ? 'Clock hands' : 'Against the clock') : ''; const sp = g.speed !== undefined ? `${g.speed} turn${g.speed > 1 ? 's' : ''} for each crank turn` : ''; row.innerHTML = `<i class="lampsun${ok ? ' on' : ''}"></i><span class="gname">${names[i] || 'Goal'}</span><span class="gtxt">${[dir, sp].filter(Boolean).join(', ')}</span>`; return row; }));
  }
  function updateTray() {
    const used = { 1: 0, 2: 0, 3: 0 }; Object.values(placed).forEach((r) => { used[r] += 1; });
    trayEl.replaceChildren(...[1, 2, 3].filter((r) => (board.tray[r] || 0) > 0).map((r) => {
      const left = garden ? 99 : (board.tray[r] || 0) - used[r];
      const b = h(doc, 'button', `trayslot${left <= 0 ? ' empty' : ''}${selected?.size === r && !selected.from ? ' sel' : ''}`, '', { type: 'button', 'data-size': String(r), 'aria-label': `${teethOf(r)} tooth gear, ${garden ? 'as many as you like' : `${left} left`}` });
      const trayK = isCompact(innerWidth, innerHeight) ? 0.45 : innerWidth < 600 ? 0.55 : innerHeight > innerWidth ? 0.8 : 1; const R = Math.round([32, 46, 62][r - 1] * trayK); b.innerHTML = `<svg width="${R * 2 + 14}" height="${R * 2 + 14}" viewBox="${-R - 7} ${-R - 7} ${R * 2 + 14} ${R * 2 + 14}">${gearSvg(teethOf(r), R, { face: FACE[r], tooth: 3.2 })}</svg>${garden ? '' : `<span class="cnt">${Math.max(0, left)}</span>`}`;
      return b;
    }));
  }
  function layoutAll() { render(); }

  // ---- animation loop
  function frame(now) {
    if (destroyed) return; raf = requestAnimationFrame(frame);
    if (doc.hidden || !geo) { lastT = now; return; }
    const dt = lastT ? Math.min(60, now - lastT) : 16; lastT = now;
    const speed = reducedMotion() ? 0.25 : 1;
    const jammedAll = an?.jam;
    if (!jammedAll) crankAngle += (dt / 4000) * Math.PI * 2 * speed;
    applyAngles(now);
    // gear ticks: one per tooth passing at the crank, at most 12 per second
    const teeth = teethOf(board.driver.r); const passes = Math.floor((crankAngle * teeth) / (Math.PI * 2));
    if (passes !== lastTeeth && now - lastTick > 83 && an?.meshes && !jammedAll && !doc.hidden) { lastTeeth = passes; lastTick = now; app.sfx.cue('tick', teeth); }
  }
  
  // ---- changes
  const snap = () => { undo.push(JSON.stringify(placed)); if (undo.length > 100) undo.shift(); };
  function doUndo() { if (!undo.length) return; placed = JSON.parse(undo.pop()); app.sfx.cue('tock'); changed(false); }
  function changed(record = true) {

    if (P && !story.done[P.id] || (P && P.kind === 'both')) { if (story.cur?.id === P.id) { story.cur.gears = { ...placed }; story.cur.hint = hint; } }
    if (garden) { S.free.garden = { gears: { ...placed }, links: board.links || [], flip: board.driver.dir < 0 }; }
    if (P && !story.done[P.id]) app.setAt({ scene: 'gear', puzzle: P.id });
    app.save(); clearHint(); render();
  }
  function checkSolved() {
    if (destroyed || !P || !met || solved) return;
    const cur2 = analyse(board, placed); if (!cur2.valid || !metAll(board, placed)) return;
    solved = true; busyUntil = performance.now() + 300; app.sfx.cue('match'); app.say('gear.met');
    const first = !story.done[P.id];
    if (P.kind === 'both') { later(() => app.say('p19.hint'), 1600); story.cur = story.cur || { id: P.id, rail: '', gears: {}, hint: 0, hand: false, crate: 0 }; story.cur.gears = { ...placed }; app.save(); bNext.hidden = false; return; }
    if (first) {
      later(() => app.say(`p${num2(P.n)}.done`), 1700);
      for (const w of WORDS_OF_PUZZLE[P.n] || []) app.earn(w, 3000);
      story.done[P.id] = { rail: null, gears: { ...placed }, ribbon: null, shown: false }; story.cur = null;
    } else later(() => app.say('line.match'), 800);
    app.save(); bNext.hidden = false; bNext.classList.add('pulse');
  }
  let busyUntil = 0;
  async function goNext(toLine = false) {
    if (app.busy) return;
    app.sfx.cue('tock');
    if (params.watch) return app.go(params.ret.scene, params.ret.params);
    if (back || toLine) { story.cur = story.cur?.id === P.id ? story.cur : { id: P.id, rail: '', gears: {}, hint: 0, hand: false, crate: 0 }; story.cur.gears = { ...placed }; app.save(); return app.go('line', { puzzle: P.id }); }
    return app.goDest(afterSolve(story, P));
  }

  // ---- hints
  function pressHint() {
    if (!P || solved) return; hint = Math.min(3, hint + 1); app.say(`hint.${hint}`); app.sfx.cue('hint'); showHint(); if (story.cur?.id === P.id) story.cur.hint = hint; app.save();
  }
  let hintEdits = [];
  function clearHint() { hintEdits = []; ln.el.querySelectorAll('.instrip').forEach((n) => n.remove()); svg?.querySelectorAll('.hintg').forEach((n) => n.remove()); pegLayer.querySelectorAll('.hint').forEach((n) => n.classList.remove('hint')); hintInfo.replaceChildren(); }
  function showHint() {
    clearHint(); if (!hint || !svg) return;
    const sol = P.kind === 'both' ? [P.gearSolution] : P.solutions;
    const g = gearGuide(sol, placed); if (!g || !g.edits.length) return;
    const first = g.edits.find((e) => e.type === 'remove') || g.edits[0]; hintEdits = g.edits;
    const r = rung(g, hint);
    const layer = svg.querySelector('.previewlayer');
    const ring = (peg, dotted = false) => { const [px, py] = posOf(peg); layer.insertAdjacentHTML('beforeend', `<circle class="hintg pulsecirc" cx="${px}" cy="${py}" r="${geo.u * 1.2}" fill="none" stroke="#F6D77A" stroke-width="4" ${dotted ? 'stroke-dasharray="5 6"' : ''}/>`); };
    board.goals.forEach((gl) => ring(gl.peg)); ring(first.peg, first.type === 'remove');
    const ghost = (e, n) => { const [px, py] = posOf(e.peg); if (e.type === 'add') layer.insertAdjacentHTML('beforeend', `<g class="hintg" opacity=".55" transform="translate(${px} ${py})">${gearSvg(teethOf(e.r), e.r * geo.u, { face: FACE[e.r], tooth: Math.max(4, geo.u * 0.15) })}<circle r="13" cx="${e.r * geo.u * 0.6}" cy="${-e.r * geo.u * 0.6}" fill="#F6D77A" stroke="#0E0B0F" stroke-width="2"/><text x="${e.r * geo.u * 0.6}" y="${-e.r * geo.u * 0.6 + 5}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="14" fill="#0E0B0F">${n}</text></g>`); else ring(e.peg, true); };
    if (hint === 2) { ghost(first, 1); showTapHint(first); }
    if (hint >= 3) { hintEdits.forEach((e, i) => ghost(e, i + 1)); { // Show me stands in the line's strip when there is one (it never covers a peg there), else in the corner of the plate
      const doit = tablet(doc, { label: 'Show me', aria: 'Do it for me', icon: 'hand', kind: 'row', name: 'doit', w: 150, onPress: () => doItForMe() });
      if (ln.el.offsetParent !== null) { doit.classList.add('instrip'); ln.el.append(doit); hintInfo.replaceChildren(); } else hintInfo.replaceChildren(doit); } }

  }
  function showTapHint(e) { const b = pegLayer.querySelector(`[data-peg="${e.peg}"]`); b?.classList.add('hint'); b?.setAttribute('data-hintedit', e.type); }
  function applyHintEdit(e) { if (e.type === 'remove') delete placed[e.peg]; else placed[e.peg] = e.r; }
  async function doItForMe() { const g = gearGuide(P.kind === 'both' ? [P.gearSolution] : P.solutions, placed); if (!g) return; snap(); for (const e of g.edits) { applyHintEdit(e); app.sfx.cue('drop'); render(); await wait(380); } changed(); }

  // ---- placing gears
  const pegCentre = (id) => { const r = svgHost.getBoundingClientRect(); const [px, py] = posOf(id); return { x: r.left + px, y: r.top + py }; };
  function nearestPeg(x, y, max = 48) {
    const r = svgHost.getBoundingClientRect(); let best = null, bd = max;
    for (const [px, py] of board.pegs) { const id = `${px},${py}`; const [sx, sy] = geo.P(px, py); const d = Math.hypot(r.left + sx - x, r.top + sy - y); if (d <= bd) { bd = d; best = id; } }
    return best;
  }
  const pegBlocked = (id, except = null) => id === board.driver.peg || (board.fixed || []).some((f) => f.peg === id) || (placed[id] && id !== except);
  function preview(peg, size, x, y, from = null) {
    const layer = svg?.querySelector('.previewlayer'); if (!layer) return;
    layer.replaceChildren(); if (!peg) return;
    const test = { ...placed }; if (from) delete test[from]; if (pegBlocked(peg, from)) return;
    test[peg] = size; const a = analyse(board, test); const bump = a.bumps.length > 0; const driven = !!a.at(peg);
    const [px, py] = posOf(peg); const R = size * geo.u;
    layer.innerHTML = `<g class="${bump ? 'wob' : ''}" opacity=".6" transform="translate(${px} ${py})">${gearSvg(teethOf(size), R, { face: FACE[size], tooth: Math.max(4, geo.u * 0.15) })}<circle r="${R + 6}" fill="none" stroke="${bump ? '#F4EBD9' : driven ? '#BFE0F0' : '#E2B04A'}" stroke-width="3" stroke-dasharray="${bump ? '3 5' : '0'}"/></g>`;
   
  }
  function tryPlace(size, peg, from = null) {
    if (!peg || pegBlocked(peg, from)) return false;
    const test = { ...placed }; if (from) delete test[from]; test[peg] = size;
    const a = analyse(board, test);
    if (a.bumps.length) { app.say('gear.bump'); app.sfx.cue('knock'); hopBack(); return false; }
    snap(); placed = test; app.sfx.cue('drop'); changed();
    const a2 = analyse(board, placed);
    if (!a2.at(peg) && !a2.jam) { app.say('gear.idle'); }
    const g = svg.querySelector(`.gear[data-peg="${peg}"]`); g?.classList.add('dropped');
    return true;
  }
  const hopBack = () => { fly.classList.add('hop'); };
  el.addEventListener('pointerdown', (e) => {
    if (app.busy || e.target.closest('.tab')) { return; }
    const slot = e.target.closest('.trayslot'); const pb = e.target.closest('.pegbtn');
    if (slot && !slot.classList.contains('empty')) { e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, size: Number(slot.dataset.size), from: null, moved: false, kind: 'tray' }; try { el.setPointerCapture(e.pointerId); } catch { /* fake */ } return; }
    if (pb) {
      e.preventDefault(); const id = pb.dataset.peg;
      if (chainFrom && garden) { return chainPeg(id); }
      if (placed[id]) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, size: placed[id], from: id, moved: false, kind: 'placed' }; try { el.setPointerCapture(e.pointerId); } catch { /* fake */ } return; }
      if (selected) { const sel = selected; if (tryPlace(sel.size, id, sel.from || null)) clearSel(); return; }
      if (id === board.driver.peg && garden) { board.driver = { ...board.driver, dir: -board.driver.dir }; changed(); return; }
      return;
    }
    if (selected && !e.target.closest('.gside')) clearSel();
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { drag.moved = true; beginDrag(); }
    if (drag.moved) moveDrag(e);
  });
  const up = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; try { el.releasePointerCapture(e.pointerId); } catch { /* ok */ }
    if (d.moved) return endDrag(e, d, cancel);
    if (cancel) return;
    // a tap
    if (d.kind === 'tray') { if (selected && !selected.from && selected.size === d.size) return clearSel(); selectGear(d.size, null); return; }
    if (selected?.from === d.from) return clearSel();
    if (selected && !selected.from) { /* tapped a placed gear while holding a tray gear: nothing to do */ return; }
    selectGear(d.size, d.from);
  };
  el.addEventListener('pointerup', (e) => up(e, false)); el.addEventListener('pointercancel', (e) => up(e, true));
  function selectGear(size, from) { selected = { size, from }; app.sfx.cue('lift'); markRings(true); updateTray(); if (from) svg.querySelector(`.gear[data-peg="${from}"]`)?.classList.add('lifted'); }
  function clearSel() { selected = null; markRings(false); updateTray(); svg?.querySelectorAll('.lifted').forEach((n) => n.classList.remove('lifted')); preview(null); }
  function markRings(on) { pegLayer.classList.toggle('ringing', on); }
  function beginDrag() {
    const dd = drag; selected = null; markRings(true);
    fly.hidden = false; fly.classList.remove('hop');
    const R = dd.size * 14 + 8; fly.innerHTML = `<svg width="${R * 2 + 10}" height="${R * 2 + 10}" viewBox="${-R - 5} ${-R - 5} ${R * 2 + 10} ${R * 2 + 10}">${gearSvg(teethOf(dd.size), R - 4, { face: FACE[dd.size] })}</svg><span class="teeth">${teethOf(dd.size)} teeth</span>`;
    if (dd.from) svg.querySelector(`.gear[data-peg="${dd.from}"]`)?.classList.add('lifted');
    app.sfx.cue('lift');
  }
  function moveDrag(e) { const er = el.getBoundingClientRect(); fly.style.left = `${e.clientX - er.left}px`; fly.style.top = `${e.clientY - er.top}px`; const peg = nearestPeg(e.clientX, e.clientY, 48); preview(peg, drag.size, e.clientX, e.clientY, drag.from); }
  function endDrag(e, d, cancel) {
    fly.hidden = true; markRings(false); preview(null); svg?.querySelectorAll('.lifted').forEach((n) => n.classList.remove('lifted'));
    if (cancel) return;
    const peg = nearestPeg(e.clientX, e.clientY, 48);
    const tr = trayEl.getBoundingClientRect(); const inTray = e.clientX >= tr.left && e.clientX <= tr.right && e.clientY >= tr.top && e.clientY <= tr.bottom;
    if (d.from && inTray) { snap(); delete placed[d.from]; app.sfx.cue('drop'); return changed(); }
    if (peg) tryPlace(d.size, peg, d.from);
  }
  function chainPeg(id) {
    if (!chainFrom || chainFrom === 'on') { chainFrom = id; return; }
    if (chainFrom !== id) { const a = chainFrom, b = id; const exists = (board.links || []).findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a)); board.links = [...(board.links || [])]; if (exists >= 0) board.links.splice(exists, 1); else board.links.push([a, b]); changed(); }
    chainFrom = null; bLink.classList.remove('on');
  }

  // ---- hook
  const sc = {
    el,
    state: () => ({ gears: { ...placed }, tray: (() => { const used = { 1: 0, 2: 0, 3: 0 }; Object.values(placed).forEach((r) => { used[r] += 1; }); return { 1: (board.tray[1] || 0) - used[1], 2: (board.tray[2] || 0) - used[2], 3: (board.tray[3] || 0) - used[3] }; })(), goals: board.goals.map((g) => ({ peg: g.peg, met: an?.valid ? meets(board, placed, g) : false })), step: P ? beltStep(board, placed) : 1, selected: selected ? selected.size : null, matched: !!met, solved, hint, busy: performance.now() < busyUntil, puzzleId: P?.id || null, jam: !!an?.jam, line: app.line?.id || null }),
    peg: (id) => (geo ? pegCentre(id) : null),
    tray: (size) => { const b = trayEl.querySelector(`[data-size="${size}"]`); if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; },
    tile: () => null, slot: () => null, toy: () => null,
    destroy() { destroyed = true; cancelAnimationFrame(raf); bd.destroy(); timers.forEach(clearTimeout); },
    start() { layoutAll(); raf = requestAnimationFrame(frame); },
  };
  if (P) { if (!replay) app.setAt({ scene: 'gear', puzzle: P.id }); later(() => app.say(`p${num2(P.n)}.intro`), 250); } else later(() => app.say('garden.say'), 250);
 
  return sc;
}

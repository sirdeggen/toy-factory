// The row of toys on the belt, the Order hung above it, and Tott's carriage on its rack (DESIGN.md 6.9 item 6).
import { h, clamp } from './dom.js';
import { toySvg } from '../art/svg.js';
import { tottSvg, audreySvg } from '../art/people.js';
import { show, same } from '../machine.js';
import { isCompact, minHit } from '../layout.js';

const KIND = { H: 'horse', R: 'rooster', D: 'doll' };
const COL = { '.': 'Bare wood', r: 'Red', b: 'Blue', k: 'Black' };
export function describeToy(t) {
  const dots = t.d ? `, ${t.d} dot${t.d > 1 ? 's' : ''}` : '';
  return `${COL[t.c]} ${KIND[t.k]}${dots}${t.f ? ', a flower' : ''}`;
}

export function createRowView(app, { order = true, editable = false } = {}) {
  const { doc } = app;
  const el = h(doc, 'div', 'stack');
  const rack = h(doc, 'div', 'rack');
  const carriage = h(doc, 'div', 'carriage', `<div class="tott">${tottSvg(160, 'idle')}</div><div class="brushline"></div><div class="brush"></div>`);
  const ord = h(doc, 'div', `order${order ? '' : ' none'}`);
  const gcells = h(doc, 'div', 'gcells'); ord.append(h(doc, 'span', 'otab', 'Order'), gcells);
  const toys = h(doc, 'div', 'toys');
  const belt = h(doc, 'div', 'belt');
  const aud = h(doc, 'div', 'audrey-peek', audreySvg(240, 'idle'));
  el.append(rack, aud, carriage, ord, toys, belt);
  const pendingSplash = new Map();
  const splash = (i) => {
    const c = toys.children[i]; const tone = pendingSplash.get(i); pendingSplash.delete(i); if (!c) return;
    c.querySelector('.splash')?.remove(); const sp = h(doc, 'i', 'splash', '', { 'data-c': tone || (c.dataset.toy || '')[1] || '.' }); c.append(sp); setTimeout(() => sp.remove(), 700);
  };
  let count = 0; let shown = []; let ghostShown = []; let u = 1; let cell = 100; let p = 0; let tottState = 'idle';
  const view = {
    el, toys, carriage,
    get count() { return count; },
    cells: () => [...toys.children],
    cellEl: (i) => toys.children[i] || null,
    ghostEl: (i) => gcells.children[i] || null,
    /** Lay out for a window of this size. */
    size(W, Hh, { reserve = 0 } = {}) {
      // a phone on its side gives the window what is left over, so it may be a good deal smaller
      const side = typeof innerWidth === 'number' && isCompact(innerWidth, innerHeight);
      u = clamp((Hh - 8) / 308, side || (typeof innerWidth === 'number' && innerWidth <= 600) ? 0.3 : 0.38, 1.7);
      // a row she edits keeps toys of the finger size: what the stack needs is then 202 u + 51 px, and u gives way to that
      if (editable && typeof innerWidth === 'number') u = clamp(Math.min(u, (Hh - 51) / 202), 0.3, 1.7);
      // Audrey has a column of her own on the right, outside the row, the order card and the belt's toys
      const tall = typeof innerHeight === 'number' && innerHeight > innerWidth;
      const A = W >= 560 && !side ? Math.round(clamp(tall ? Math.min(Hh * 0.55, W * 0.3) : Math.min(Hh * 0.8, W * 0.2), 130, 270)) : 0;
      const col = A ? Math.round(A * 0.66 + 10) : reserve;
      const Wr = W - col;
      cell = Math.max(36, Math.min(112 * Math.max(1, u * 0.98), (Wr - 48) / Math.max(1, count)));
      let toy = Math.min(cell, 116 * u);
      // a row she edits is made of controls: each toy is a tap of the finger size or more
      if (editable && typeof innerWidth === 'number') { const hit = minHit(innerWidth, innerHeight); cell = Math.max(cell, Math.min(hit, (Wr - 6) / Math.max(1, count))); toy = Math.max(toy, Math.min(hit, cell)); }
      el.style.setProperty('--u', u.toFixed(3)); el.style.setProperty('--cell', `${cell.toFixed(1)}px`); el.style.setProperty('--toy', `${toy.toFixed(1)}px`);
      aud.hidden = !A; aud.style.setProperty('--aud', `${A}px`); el.style.setProperty('--col', `${col}px`);
      el.style.setProperty('--ghost', `${Math.min(cell * 0.86, 66 * u).toFixed(1)}px`); el.style.setProperty('--rowl', `${((Wr - count * cell) / 2).toFixed(1)}px`); el.style.setProperty('--rown', String(count));
      ord.classList.toggle('tight', (Wr - count * cell) / 2 < 92);
      view.setP(p, false);
    },
    setCount(n) {
      if (n === count) return;
      count = n; toys.replaceChildren(); gcells.replaceChildren(); shown = []; ghostShown = [];
      for (let i = 0; i < n; i += 1) { toys.append(h(doc, 'div', 'cell', '', { role: 'img' })); gcells.append(h(doc, 'div', 'gcell')); }
      el.style.setProperty('--rown', String(n));
    },
    /** Show a row. `want` (an Order or the crate to compare with) draws chalk marks for what is missing on mismatching toys. */
    setRow(row, { want = null, rings = false, animate = [] } = {}) {
      view.setCount(row.length);
      row.forEach((t, i) => {
        const w = want?.[i];
        const mismatch = w && !same([t], [w]);
        const sig = `${show(t)}|${mismatch ? show(w) : ''}|${rings ? 'r' : ''}`;
        if (shown[i] === sig) return;
        const c = toys.children[i];
        c.innerHTML = `<div class="toyin">${toySvg(t, 120, { ring: rings && !mismatch, want: mismatch ? w : null })}</div>`;
        c.setAttribute('aria-label', describeToy(t)); c.dataset.toy = show(t);
        if (animate.includes(i) && shown[i] !== undefined) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
        shown[i] = sig;
        if (pendingSplash.has(i)) splash(i);
      });
    },
    setOrder(want) {
      if (!want) { ord.classList.add('none'); return; }
      ord.classList.remove('none');
      want.forEach((t, i) => { const sig = show(t); if (ghostShown[i] === sig) return; gcells.children[i].innerHTML = toySvg(t, 80, { ghost: true }); gcells.children[i].setAttribute('aria-label', `Order: ${describeToy(t)}`); ghostShown[i] = sig; });
    },
    ringAll(on) { [...toys.children].forEach((c) => c.classList.toggle('ringed', on)); },
    setP(i, animate = true) {
      p = i;
      const x = (Number(el.style.getPropertyValue('--rowl').replace('px', '')) || 0) + (i + 0.5) * cell;
      carriage.style.transition = animate ? '' : 'none';
      carriage.style.setProperty('--cx', `${x.toFixed(1)}px`);
      carriage.classList.toggle('away', i < 0 || i >= count);
      if (!animate) requestAnimationFrame(() => { carriage.style.transition = ''; });
    },
    get p() { return p; },
    tott(state) {
      if (state === tottState) return; tottState = state;
      carriage.querySelector('.tott').innerHTML = tottSvg(160, state);
    },
    glad() { aud.innerHTML = audreySvg(240, 'glad'); setTimeout(() => { aud.innerHTML = audreySvg(240, 'idle'); }, 1800); view.tott('glad'); carriage.classList.add('hop'); setTimeout(() => carriage.classList.remove('hop'), 260); },
    cogTurn() { carriage.classList.remove('cog'); void carriage.offsetWidth; carriage.classList.add('cog'); },
    paintStroke(i, tone = null) {
      const c = toys.children[i]; if (!c) return; c.classList.remove('wipe'); void c.offsetWidth; c.classList.add('wipe');
      // a splash of what just went on (the toy's own colour, cream for a dab, gold for a flower), and the brush dips;
      // the cell is redrawn right after this call, so the splash is added once more by setRow
      pendingSplash.set(i, tone);
      requestAnimationFrame(() => { if (pendingSplash.has(i)) splash(i); });
      carriage.classList.remove('dab'); void carriage.offsetWidth; carriage.classList.add('dab'); setTimeout(() => carriage.classList.remove('dab'), 520);
    },
    pulse(i, on = true) { const c = toys.children[i]; c?.classList.toggle('hintring', on); },
    editable,
  };
  return view;
}

// The rail on screen: a tree of tiles drawn as nested plates, with a caret overlay for drops and a fit that scales the
// whole rail down (never below 0.62) when it would not otherwise fit.
import { h } from './dom.js';
import { tileIcon, WORD, SPOKEN, swatchSvg, lookName, miniDoll } from '../art/tiles.js';
import { codeOf, ROOMS } from '../rail.js';
import { carets } from '../rail.js';

export const key = (path) => JSON.stringify(path);

export function tileEl(doc, code, { src = 'chest', label } = {}) {
  const b = h(doc, 'button', `tile t-${code} ${src}`, `${tileIcon(code)}<span class="word">${WORD[code]}</span>`, { type: 'button', 'data-tile': code, 'data-src': src, 'aria-label': label || SPOKEN[code] });
  return b;
}
const beadsSvg = (n) => Array.from({ length: 8 }, (_, i) => `<i class="bead${i < n ? ' lit' : ''}"></i>`).join('');

/** Draw `tree` into `host`. Returns { listEls, nodeEls }. */
export function renderTree(doc, host, tree, { lookWord = lookName } = {}) {
  const listEls = new Map(); const nodeEls = new Map();
  host.replaceChildren();
  const list = (nodes, path, parent) => {
    parent.dataset.list = key(path); parent.dataset.path = key(path); listEls.set(key(path), parent);
    nodes.forEach((n, i) => parent.append(node(n, path, i)));
    return parent;
  };
  const place = (el, n, path, i) => { el.dataset.src = 'rail'; el.dataset.path = key(path); el.dataset.index = String(i); el.dataset.tile = codeOf(n); nodeEls.set(n, el); return el; };
  const node = (n, path, i) => {
    const code = codeOf(n);
    const num = `tile ${i + 1}`;
    if (n.t === 'rep') {
      const el = place(h(doc, 'div', 'ftile rep', '', { role: 'group', 'aria-label': `Repeat ${n.n} times, ${num}` }), n, path, i);
      const head = h(doc, 'div', 'fhead', `<span class="doll">${miniDoll()}</span><button class="rod" type="button" data-path='${key(path)}' data-index="${i}" aria-label="Repeat count ${n.n}">${beadsSvg(n.n)}</button><span class="belly">${n.n}</span>`);
      el.append(head, list(n.body, [...path, i, 'body'], h(doc, 'div', 'room')));
      return el;
    }
    if (n.t === 'end') {
      const el = place(h(doc, 'div', 'ftile end', '', { role: 'group', 'aria-label': `Until the end, ${num}` }), n, path, i);
      el.append(h(doc, 'div', 'fhead', `<span class="doll">${tileIcon('end')}</span><span class="fword">Until the end</span>`), list(n.body, [...path, i, 'body'], h(doc, 'div', 'room')));
      return el;
    }
    if (n.t === 'if') {
      const el = place(h(doc, 'div', 'ftile if', '', { role: 'group', 'aria-label': `If ${n.a ? lookWord(`${n.a}=${n.v}`) : 'no look yet'}, ${num}` }), n, path, i);
      const sock = h(doc, 'button', `socket${n.a ? '' : ' empty'}`, n.a ? swatchSvg(`${n.a}=${n.v}`, 52) : '<span class="lamp-eye"></span>', { type: 'button', 'data-path': key(path), 'data-index': String(i), 'aria-label': n.a ? `Look: ${lookWord(`${n.a}=${n.v}`)}. Tap to change` : 'Choose a look' });
      const rooms = h(doc, 'div', 'rooms');
      const yes = h(doc, 'div', 'roomwrap yes', '<i class="lamp on"></i><span class="rl">Yes</span>');
      const no = h(doc, 'div', 'roomwrap no', '<i class="lamp"></i><span class="rl">Otherwise</span>');
      yes.append(list(n.yes, [...path, i, 'yes'], h(doc, 'div', 'room'))); no.append(list(n.no, [...path, i, 'no'], h(doc, 'div', 'room')));
      rooms.append(yes, no);
      el.append(h(doc, 'div', 'fhead', ''), rooms); el.firstChild.append(sock);
      return el;
    }
    if (n.t === 'stop') return place(h(doc, 'button', 'tile stoppeg', `${tileIcon('stop')}<span class="word">Stop</span>`, { type: 'button', 'aria-label': `Stop peg, ${num}` }), n, path, i);
    const el = place(tileEl(doc, code, { src: 'rail', label: `${SPOKEN[code]}, ${num}` }), n, path, i);
    return el;
  };
  const top = list(tree, [], h(doc, 'div', 'toplist'));
  host.append(top);
  return { listEls, nodeEls, top };
}

/** Measure caret overlay positions (client px) for every drop place, in rail.carets() order. */
export function caretPoints(tree, listEls) {
  const out = [];
  for (const c of carets(tree)) {
    const el = listEls.get(key(c.path));
    if (!el) continue;
    const kids = [...el.children].filter((k) => k.dataset.index !== undefined || k.classList.contains('tile') || k.classList.contains('ftile'));
    const r = el.getBoundingClientRect();
    let x, y = r.top + r.height / 2, hh = Math.min(r.height, 96);
    if (kids.length === 0) { x = r.left + Math.min(r.width / 2, 40); }
    else if (c.index < kids.length) { const k = kids[c.index].getBoundingClientRect(); x = k.left - 4; y = k.top + k.height / 2; hh = k.height; }
    else { const k = kids[kids.length - 1].getBoundingClientRect(); x = k.right + 4; y = k.top + k.height / 2; hh = k.height; }
    // a finger cannot find a border: the first and last drop places of a room sit inside it
    if (c.path.length) x = Math.min(Math.max(x, r.left + 12), r.right - 12);
    out.push({ path: c.path, index: c.index, x, y, h: hh });
  }
  return out;
}
export const ROOMS_OF = ROOMS;

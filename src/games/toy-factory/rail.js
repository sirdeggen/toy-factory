// The rail model (DESIGN.md 3.3): a tree of tiles with a budget, carets, insert/move/remove and unlimited undo.
// A "list path" addresses one list of tiles: [] is the rail itself, [2, 'body'] the room of the third tile.
import { parse, unparse, size } from './machine.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
export const ROOMS = (node) => (node.t === 'if' ? ['yes', 'no'] : node.body ? ['body'] : []);

export function newNode(code) {
  if (code[0] === 'P' && code.length === 2) return { t: 'paint', v: code[1] };
  switch (code) {
    case 'd': return { t: 'dab' };
    case 'f': return { t: 'flower' };
    case 'c': return { t: 'cloth' };
    case 'n': return { t: 'next' };
    case 'stop': return { t: 'stop' };
    case 'rep': return { t: 'rep', n: 2, body: [] };
    case 'end': return { t: 'end', body: [] };
    case 'if': return { t: 'if', a: null, v: null, yes: [], no: [] };
    default: throw new Error(`unknown tile ${code}`);
  }
}
export const codeOf = (x) => (x.t === 'paint' ? `P${x.v}` : { dab: 'd', flower: 'f', cloth: 'c', next: 'n', stop: 'stop', rep: 'rep', end: 'end', if: 'if' }[x.t]);

export function listAt(tree, path) {
  let list = tree;
  for (let i = 0; i < path.length; i += 2) {
    const node = list[path[i]];
    if (!node) return null;
    list = node[path[i + 1]];
    if (!list) return null;
  }
  return list;
}
export const nodeAt = (tree, path, index) => listAt(tree, path)?.[index] || null;

/** Every list of the tree with its path, in reading order. */
export function lists(tree, path = [], acc = []) {
  acc.push(path);
  tree.forEach((x, i) => { for (const room of ROOMS(x)) lists(x[room], [...path, i, room], acc); });
  return acc;
}
/** Every place a tile could be dropped: [{ path, index }] (a list of n tiles has n + 1 carets). */
export function carets(tree) {
  const out = [];
  for (const path of lists(tree)) { const n = listAt(tree, path).length; for (let i = 0; i <= n; i += 1) out.push({ path, index: i }); }
  return out;
}
export const samePlace = (a, b) => a.index === b.index && a.path.join() === b.path.join();

/** The caret nearest to (x, y) among `points` ([{ path, index, x, y }]) within `max` px, else null. */
export function pickCaret(points, x, y, max = 56) {
  let best = null; let bd = max;
  for (const c of points) { const d = Math.hypot(c.x - x, c.y - y); if (d <= bd) { bd = d; best = c; } }
  return best;
}

/**
 * The drop place of the innermost room under the point, at any distance. `rooms` is [{ key, left, top, right, bottom }]
 * with key the JSON of the room's path; `points` are drop places with a path array. Null when no room is under it.
 */
export function pickInRoom(rooms, points, x, y) {
  let best = null, area = Infinity;
  for (const r of rooms) {
    const a = (r.right - r.left) * (r.bottom - r.top);
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && a < area) { area = a; best = r.key; }
  }
  return best === null ? null : pickCaret(points.filter((c) => JSON.stringify(c.path) === best), x, y, 1e9);
}

export function createRail({ budget = 10, text = '' } = {}) {
  let tree = text ? parse(text) : [];
  const undo = [];
  const api = {
    budget,
    get tree() { return tree; },
    text: () => unparse(tree),
    size: () => size(tree),
    free: () => budget - size(tree),
    canUndo: () => undo.length > 0,
    carets: () => carets(tree),
    snapshot() { undo.push(unparse(tree)); },
    load(t) { undo.length = 0; tree = t ? parse(t) : []; },
    /** Put a node in a place. Returns { ok } or { ok: false, full: true } when the budget is spent. */
    insert(path, index, node, { force = false } = {}) {
      const list = listAt(tree, path);
      if (!list) return { ok: false };
      if (!force && size([node]) + size(tree) > budget) return { ok: false, full: true };
      api.snapshot();
      list.splice(Math.max(0, Math.min(index, list.length)), 0, node);
      return { ok: true };
    },
    remove(path, index) {
      const list = listAt(tree, path);
      if (!list || !list[index]) return null;
      api.snapshot();
      return list.splice(index, 1)[0];
    },
    /** Move a tile (with everything it holds) to another place. */
    move(from, to) {
      const list = listAt(tree, from.path);
      const node = list?.[from.index];
      if (!node) return { ok: false };
      // not into itself
      const own = [...from.path, from.index];
      if (to.path.length > own.length && own.every((v, i) => to.path[i] === v)) return { ok: false };
      api.snapshot();
      list.splice(from.index, 1);
      let { path, index } = to;
      // removing shifted later siblings of the same list, and paths running through them
      if (path.length >= from.path.length && from.path.every((v, i) => path[i] === v)) {
        if (path.length === from.path.length) { if (index > from.index) index -= 1; }
        else if (path[from.path.length] > from.index) { path = path.slice(); path[from.path.length] -= 1; }
      }
      const dest = listAt(tree, path);
      dest.splice(Math.min(index, dest.length), 0, node);
      return { ok: true };
    },
    set(path, index, patch) {
      const node = nodeAt(tree, path, index);
      if (!node) return false;
      api.snapshot();
      Object.assign(node, patch);
      return true;
    },
    undo() { const t = undo.pop(); if (t === undefined) return false; tree = t ? parse(t) : []; return true; },
    clear() { if (!tree.length) return false; api.snapshot(); tree = []; return true; },
    clone: () => clone(tree),
  };
  return api;
}

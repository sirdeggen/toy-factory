// Hints (DESIGN.md 3.6). A rail is mended by single edits: put a tile in, take one off, swap one for another,
// change a repeat count or a look, or move a tile with everything it holds. The guide is the stored solution
// that needs the fewest edits from the rail; the three rungs are made from its edit path.
import { parse, unparse, size, run, same, row } from './machine.js';
import { ROOMS, listAt, lists, createRail } from './rail.js';
import { analyse } from './gears.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const ATOMS = new Set(['paint', 'dab', 'flower', 'cloth', 'next']);
const lookKey = (x) => (x.a ? `${x.a}=${x.v}` : '_');
const same1 = (a, b) => unparse([a]) === unparse([b]);

/** Edit path turning list A into list B: { cost, edits }. Edits are applied left to right on the evolving list. */
function diffList(A, B, path) {
  const memo = new Map();
  const cost = (i, j) => {
    const key = i * 1000 + j;
    if (memo.has(key)) return memo.get(key);
    let best;
    if (i === A.length && j === B.length) best = { c: 0, step: 'end' };
    else {
      const opts = [];
      if (i < A.length && A[i].t === 'stop') opts.push({ c: cost(i + 1, j).c, step: 'skip' });
      if (i < A.length && A[i].t !== 'stop') opts.push({ c: 1 + cost(i + 1, j).c, step: 'del' });
      if (j < B.length) opts.push({ c: size([B[j]]) + cost(i, j + 1).c, step: 'ins' });
      if (i < A.length && j < B.length && A[i].t !== 'stop') {
        const a = A[i], b = B[j];
        if (ATOMS.has(a.t) && ATOMS.has(b.t)) opts.push({ c: (same1(a, b) ? 0 : 1) + cost(i + 1, j + 1).c, step: 'match' });
        else if (a.t === b.t && !ATOMS.has(a.t)) {
          let inner = 0;
          if (a.t === 'rep' && a.n !== b.n) inner += 1;
          if (a.t === 'if' && lookKey(a) !== lookKey(b)) inner += 1;
          for (const room of ROOMS(a)) inner += diffList(a[room], b[room], []).cost;
          opts.push({ c: inner + cost(i + 1, j + 1).c, step: 'match' });
        }
      }
      best = opts.reduce((m, o) => (o.c < m.c ? o : m));
    }
    memo.set(key, best);
    return best;
  };
  const edits = [];
  let i = 0, j = 0, pos = 0;
  while (i < A.length || j < B.length) {
    const { step } = cost(i, j);
    if (step === 'skip') { i += 1; pos += 1; } else if (step === 'del') { edits.push({ type: 'remove', path, index: pos, node: clone(A[i]) }); i += 1; } else if (step === 'ins') {
      const b = B[j];
      const empty = clone(b);
      for (const room of ROOMS(empty)) empty[room] = [];
      edits.push({ type: 'insert', path, index: pos, node: empty, code: b.t });
      for (const room of ROOMS(b)) edits.push(...diffList([], b[room], [...path, pos, room]).edits);
      j += 1; pos += 1;
    } else {
      const a = A[i], b = B[j];
      if (ATOMS.has(a.t)) { if (!same1(a, b)) edits.push({ type: 'replace', path, index: pos, node: clone(b), from: clone(a) }); } else {
        if (a.t === 'rep' && a.n !== b.n) edits.push({ type: 'count', path, index: pos, n: b.n, from: a.n });
        if (a.t === 'if' && lookKey(a) !== lookKey(b)) edits.push({ type: 'look', path, index: pos, a: b.a, v: b.v, from: lookKey(a) });
        for (const room of ROOMS(a)) edits.push(...diffList(a[room], b[room], [...path, pos, room]).edits);
      }
      i += 1; j += 1; pos += 1;
    }
  }
  return { cost: cost(0, 0).c, edits };
}

export function applyEdit(rail, e) {
  switch (e.type) {
    case 'insert': return rail.insert(e.path, e.index, clone(e.node), { force: true }).ok;
    case 'remove': return !!rail.remove(e.path, e.index);
    case 'replace': rail.remove(e.path, e.index); return rail.insert(e.path, e.index, clone(e.node), { force: true }).ok;
    case 'count': return rail.set(e.path, e.index, { n: e.n });
    case 'look': return rail.set(e.path, e.index, { a: e.a, v: e.v });
    case 'move': return rail.move(e.from, e.to).ok;
    default: return false;
  }
}

function moves(tree) {
  const out = [];
  const all = lists(tree);
  for (const lp of all) {
    const L = listAt(tree, lp);
    for (let i = 0; i < L.length; i += 1) {
      if (L[i].t === 'stop') continue;
      for (const lp2 of all) {
        const L2 = listAt(tree, lp2);
        for (let j = 0; j <= L2.length; j += 1) {
          if (lp.join() === lp2.join() && (j === i || j === i + 1)) continue;
          const r = createRail({ budget: 99 });
          r.load(unparse(tree));
          if (r.move({ path: lp, index: i }, { path: lp2, index: j }).ok) out.push({ from: { path: lp, index: i }, to: { path: lp2, index: j }, tree: clone(r.tree) });
        }
      }
    }
  }
  return out;
}

/** The guide for a line puzzle: { solution, edits } for the stored solution that needs the fewest edits. */
export function lineGuide(puzzle, text) {
  const cur = parse(text || '');
  let best = null;
  for (const s of puzzle.solutions) {
    const target = parse(s);
    const direct = diffList(cur, target, []);
    let cand = { solution: s, cost: direct.cost, edits: direct.edits };
    if (direct.cost >= 2 && size(cur) <= 12) {
      for (const m of moves(cur)) {
        const d = diffList(m.tree, target, []);
        if (1 + d.cost < cand.cost) cand = { solution: s, cost: 1 + d.cost, edits: [{ type: 'move', from: m.from, to: m.to }, ...d.edits] };
      }
    }
    if (!best || cand.cost < best.cost || (cand.cost === best.cost && size(target) < size(parse(best.solution)))) best = cand;
  }
  return best;
}

/** First toy (index) whose look differs from the Order for the rail as it stands, or -1. */
export function firstDifferent(crate, tree, step = 1) {
  const r = run(tree, row(crate.row), { step }).row;
  const want = row(crate.want);
  for (let i = 0; i < want.length; i += 1) if (!same([r[i]], [want[i]])) return i;
  return -1;
}

/** Gear puzzle guide: the stored placement closest to the board as it is. Edits: remove, add. */
export function gearGuide(solutions, placed) {
  let best = null;
  for (const s of solutions) {
    const edits = [];
    for (const [peg, r] of Object.entries(placed)) if (s[peg] !== r) edits.push({ type: 'remove', peg, r });
    for (const [peg, r] of Object.entries(s)) if (placed[peg] !== r) edits.push({ type: 'add', peg, r });
    if (!best || edits.length < best.edits.length) best = { solution: s, edits };
  }
  return best;
}

/** The three rungs. Rung 1 points, rung 2 shows the first edit, rung 3 shows them all. */
export function rung(guide, level) {
  if (!guide || !guide.edits.length) return { level, edits: [], first: null };
  if (level <= 1) return { level, edits: [], first: guide.edits[0] };
  if (level === 2) return { level, edits: [guide.edits[0]], first: guide.edits[0] };
  return { level, edits: guide.edits, first: guide.edits[0] };
}
export { analyse };

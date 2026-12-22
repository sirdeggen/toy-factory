// Single-edit neighbours of a program, for "what is the smallest fix" in the debug puzzles.
import { parse, unparse, size } from './vm.mjs';

const clone = (x) => JSON.parse(JSON.stringify(x));
function paths(tree, prefix = []) {
  const out = [];
  tree.forEach((x, i) => {
    out.push({ list: [...prefix, i] });
  });
  return out;
}
// every list (block) in the tree: returns array of getter paths
function lists(tree, path = [], acc = []) {
  acc.push(path);
  tree.forEach((x, i) => {
    if (x.body) lists(x.body, [...path, i, 'body'], acc);
    if (x.yes) { lists(x.yes, [...path, i, 'yes'], acc); lists(x.no, [...path, i, 'no'], acc); }
  });
  return acc;
}
const at = (tree, path) => path.reduce((t, k) => t[k], tree);

export function neighbours(tree, { atoms, reps = [2, 3, 4, 5, 6, 7, 8], conds = [] }) {
  const out = new Map();
  const put = (t) => { const k = unparse(t); if (!out.has(k)) out.set(k, t); };
  for (const lp of lists(tree)) {
    const L = at(tree, lp);
    for (let i = 0; i <= L.length; i += 1) {
      for (const a of atoms) { const t = clone(tree); at(t, lp).splice(i, 0, a); put(t); }
    }
    for (let i = 0; i < L.length; i += 1) {
      { const t = clone(tree); at(t, lp).splice(i, 1); put(t); }
      const x = L[i];
      if (['paint', 'dab', 'flower', 'cloth', 'next'].includes(x.t)) for (const a of atoms) { const t = clone(tree); at(t, lp)[i] = a; put(t); }
      if (x.t === 'rep') for (const n of reps) if (n !== x.n) { const t = clone(tree); at(t, lp)[i].n = n; put(t); }
      if (x.t === 'if') for (const [a, v] of conds) if (a !== x.a || v !== x.v) { const t = clone(tree); at(t, lp)[i].a = a; at(t, lp)[i].v = v; put(t); }
      if (x.t === 'if') { const t = clone(tree); const y = at(t, lp)[i].yes; at(t, lp)[i].yes = at(t, lp)[i].no; at(t, lp)[i].no = y; put(t); }
    }
  }
  // move: take any tile (with what it holds) out and drop it in any other place (one edit, like dragging it)
  for (const lp of lists(tree)) {
    const L = at(tree, lp);
    for (let i = 0; i < L.length; i += 1) {
      const t0 = clone(tree);
      const [piece] = at(t0, lp).splice(i, 1);
      for (const lp2 of lists(t0)) {
        if (lp2.slice(0, lp.length + 1).join() === [...lp, i].join() ) continue;
        const L2 = at(t0, lp2);
        for (let j = 0; j <= L2.length; j += 1) { const t = clone(t0); at(t, lp2).splice(j, 0, clone(piece)); put(t); }
      }
    }
  }
  return [...out.values()];
}

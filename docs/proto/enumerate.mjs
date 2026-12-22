// Counts every program up to a size, merging programs that behave the same on the probe rows.
// Used by verify.mjs for: shortest solution, how many different solutions, and "no solution without X".
import { parse, unparse, run, size, show, MAX_DOTS, row as rowOf, toy } from './vm.mjs';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function probesFor(crates, extra = 10, seed = 7) {
  const rand = rng(seed);
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const rows = crates.map((c) => c.row);
  const lens = [...new Set(crates.map((c) => c.row.length))];
  for (let i = 0; i < extra; i += 1) {
    const n = pick(lens);
    rows.push(Array.from({ length: n }, () => ({ k: pick(['H', 'R', 'D']), c: pick(['.', 'r', 'b', 'k']), d: Math.floor(rand() * 4), f: rand() < 0.4 ? 1 : 0 })));
  }
  return rows;
}

// opts: {budget, atoms:['paint:r',...,'dab','flower','cloth','next'], reps:[2..], loops:{rep,end,if}, conds:[['c','r'],...], step, crates}
export function enumerate(opts) {
  const { budget, crates, step = 1 } = opts;
  const probes = probesFor(crates);
  const finger = (tree) => probes.map((r) => { const o = run(tree, r, { step }); return (o.tired ? 'T' : '') + o.row.map(show).join(',') + '@' + o.p; }).join('|');
  const atoms = [];
  for (const a of opts.atoms) {
    if (a.startsWith('paint:')) atoms.push({ t: 'paint', v: a.slice(6) });
    else atoms.push({ t: a });
  }
  const S = Array.from({ length: budget + 1 }, () => new Map()); // fingerprint -> {count, rep}
  const T = Array.from({ length: budget + 1 }, () => new Map()); // atoms of size k, fingerprint -> {count, rep(tile)}
  S[0].set('empty', { count: 1, rep: [] });
  const add = (map, tree, count) => {
    const key = finger(tree);
    const e = map.get(key);
    if (e) e.count += count; else map.set(key, { count, rep: tree });
  };
  for (let k = 1; k <= budget; k += 1) {
    if (k === 1) for (const a of atoms) add(T[1], [a], 1);
    if (opts.loops?.rep) for (const [, e] of S[k - 1]) if (k - 1 >= 1) for (const n of opts.reps) add(T[k], [{ t: 'rep', n, body: e.rep }], e.count);
    if (opts.loops?.end) for (const [, e] of S[k - 1]) if (k - 1 >= 1) add(T[k], [{ t: 'end', body: e.rep }], e.count);
    if (opts.loops?.if && k >= 2) {
      for (const [a, v] of opts.conds) {
        for (let y = 0; y <= k - 1; y += 1) {
          const nn = k - 1 - y;
          if (y === 0 && nn === 0) continue;
          for (const [, ey] of S[y]) for (const [, en] of S[nn]) add(T[k], [{ t: 'if', a, v, yes: ey.rep, no: en.rep }], ey.count * en.count);
        }
      }
    }
    // sequences of size k = first atom size j, then sequence of size k-j
    for (let j = 1; j <= k; j += 1) {
      for (const [, ea] of T[j]) for (const [, es] of S[k - j]) add(S[k], [...ea.rep, ...es.rep], ea.count * es.count);
    }
  }
  return { S, finger };
}

export function solutionsFor(opts) {
  const { S } = enumerate(opts);
  const { crates, step = 1 } = opts;
  const res = [];
  for (let k = 1; k < S.length; k += 1) {
    let count = 0; let example = null; const all = [];
    for (const [, e] of S[k]) {
      if (crates.every((c) => { const o = run(e.rep, c.row, { step }); return !o.tired && show2(o.row) === show2(c.want); })) { count += e.count; example ??= unparse(e.rep); if (all.length < 40) all.push(unparse(e.rep)); }
    }
    if (count) res.push({ size: k, count, example, all });
  }
  return res;
}
const show2 = (r) => r.map(show).join(' ');

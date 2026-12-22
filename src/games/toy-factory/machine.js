// The pattern machine (DESIGN.md 3.1), promoted from docs/proto/vm.mjs. The parser also accepts @, a stop peg:
// it lives in the rail model, is ignored by run() and costs no budget.
// A toy is {k,c,d,f}: kind H|R|D, colour .|r|b|k, dots 0..8, flower 0|1. Text form: "Hr3f" or "H.0-".
export const KINDS = ['H', 'R', 'D'];
export const COLOURS = ['.', 'r', 'b', 'k'];
export const MAX_DOTS = 8;
export const MAX_RUN = 600; // tile executions before Tott is "tired"
export const MAX_LAPS = 24; // laps of an until-the-end doll

export function toy(text) {
  const m = /^([HRD])([.rbk])([0-8])([f-])$/.exec(text);
  if (!m) throw new Error(`bad toy ${text}`);
  return { k: m[1], c: m[2], d: +m[3], f: m[4] === 'f' ? 1 : 0 };
}
export const show = (t) => `${t.k}${t.c}${t.d}${t.f ? 'f' : '-'}`;
export const row = (list) => (typeof list === 'string' ? list.trim().split(/\s+/) : list).map(toy);
export const showRow = (r) => r.map(show).join(' ');
export const same = (a, b) => a.length === b.length && a.every((t, i) => show(t) === show(b[i]));

// ---- programs: text <-> tree. P r|b|k paint, d dab, f flower, c cloth, n next,
// xN( ... ) repeat, E( ... ) until the end, ?c=r( yes | no ) if (c colour, k kind, f flower).
const TOK = /x\d+\(|E\(|@|\?_\(|\?[ckf]=[^\s(|)]+\(|\||\)|P[rbk]|[dfcn]/y;
export function parse(text) {
  const toks = [];
  const src = text.trim();
  let i = 0;
  while (i < src.length) {
    if (/\s/.test(src[i])) { i += 1; continue; }
    TOK.lastIndex = i;
    const m = TOK.exec(src);
    if (!m) throw new Error(`bad program at ${i}: ${src.slice(i, i + 8)}`);
    toks.push(m[0]);
    i = TOK.lastIndex;
  }
  let p = 0;
  function block(stops) {
    const out = [];
    while (p < toks.length && !stops.includes(toks[p])) {
      const t = toks[p++];
      if (t === '@') out.push({ t: 'stop' });
      else if (t[0] === 'P') out.push({ t: 'paint', v: t[1] });
      else if (t === 'd') out.push({ t: 'dab' });
      else if (t === 'f') out.push({ t: 'flower' });
      else if (t === 'c') out.push({ t: 'cloth' });
      else if (t === 'n') out.push({ t: 'next' });
      else if (t[0] === 'x') { const body = block([')']); p += 1; out.push({ t: 'rep', n: +t.slice(1, -1), body }); }
      else if (t === 'E(') { const body = block([')']); p += 1; out.push({ t: 'end', body }); }
      else if (t[0] === '?') {
        const [a, v] = t === '?_(' ? [null, null] : t.slice(1, -1).split('=');
        const yes = block(['|']); p += 1; const no = block([')']); p += 1;
        out.push({ t: 'if', a, v, yes, no });
      } else throw new Error(`unexpected ${t}`);
    }
    return out;
  }
  const tree = block([]);
  if (p !== toks.length) throw new Error('unbalanced');
  return tree;
}
export function unparse(tree) {
  return tree.map((x) => {
    switch (x.t) {
      case 'paint': return `P${x.v}`;
      case 'dab': return 'd';
      case 'flower': return 'f';
      case 'cloth': return 'c';
      case 'next': return 'n';
      case 'stop': return '@';
      case 'rep': return `x${x.n}(${unparse(x.body)})`;
      case 'end': return `E(${unparse(x.body)})`;
      default: return `?${x.a ? `${x.a}=${x.v}` : '_'}(${unparse(x.yes)}|${unparse(x.no)})`;
    }
  }).join(' ');
}
export function size(tree) {
  return tree.reduce((s, x) => s + (x.t === 'stop' ? 0 : 1) + (x.body ? size(x.body) : 0) + (x.yes ? size(x.yes) + size(x.no) : 0), 0);
}
export const kindsUsed = (tree, set = new Set()) => {
  for (const x of tree) {
    set.add(x.t);
    if (x.body) kindsUsed(x.body, set);
    if (x.yes) { kindsUsed(x.yes, set); kindsUsed(x.no, set); }
  }
  return set;
};

/** Does the look of an if tile match this toy? No toy, or no look chosen yet, never matches. */
export function look(x, t) {
  if (!t || !x.a) return false;
  if (x.a === 'c') return t.c === x.v;
  if (x.a === 'k') return t.k === x.v;
  return !!t.f === (x.v === '1');
}

// ---- the machine. step is the carriage move of one `next` (gearbox): +k right, -k left, 0 stuck.
export function run(tree, start, { step = 1, p0 = null, trace = null } = {}) {
  const r = start.map((t) => ({ ...t }));
  let p = p0 ?? (step < 0 ? r.length - 1 : 0);
  let budget = MAX_RUN;
  let tired = false;
  const at = () => (p >= 0 && p < r.length ? r[p] : null);
  const cond = look;
  function exec(list) {
    for (const x of list) {
      if (tired) return;
      if (x.t === 'stop') { trace?.({ tile: x, p, row: r }); continue; }
      if (--budget < 0) { tired = true; return; }
      const t = at();
      trace?.({ tile: x, p, row: r });
      switch (x.t) {
        case 'paint': if (t) { t.c = x.v; t.d = 0; t.f = 0; } break;
        case 'dab': if (t) t.d = Math.min(MAX_DOTS, t.d + 1); break;
        case 'flower': if (t) t.f = 1; break;
        case 'cloth': if (t) { t.d = 0; t.f = 0; } break;
        case 'next': p += step; break;
        case 'rep': for (let i = 0; i < x.n; i += 1) { if (tired) break; trace?.({ tile: x, p, row: r, lap: i }); exec(x.body); } break;
        case 'end': for (let lap = 0; lap < MAX_LAPS && p >= 0 && p < r.length; lap += 1) { trace?.({ tile: x, p, row: r, lap }); exec(x.body); } break;
        default: exec(cond(x, t) ? x.yes : x.no);
      }
    }
  }
  exec(tree);
  return { row: r, p, tired };
}
export const solves = (tree, crate, opts) => same(run(tree, crate.row, opts).row, crate.want);

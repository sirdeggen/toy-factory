// The gearbox (DESIGN.md 3.2), promoted from docs/proto/gears.mjs, plus the phase maths used for drawing.
// Lattice units: a gear of size r (1,2,3) has 8r teeth and pitch radius r. Two gears mesh when the
// distance between their pegs equals r1 + r2, and bump when it is less. Linked pegs are joined by a chain (equal sprockets): same direction, same speed.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const frac = (n, d = 1) => { const g = gcd(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const mul = (a, b) => frac(a[0] * b[0], a[1] * b[1]);
const eq = (a, b) => a[0] === b[0] && a[1] === b[1];

// board: {pegs:[[x,y],...] (id "x,y") or {id:[x,y]}, posts:[[x,y,r]], links:[[a,b]], driver:{peg,r,dir:+1|-1}, fixed:[{peg,r}], spindles:[peg], tray:{1:n,2:n,3:n}}
// placed: {peg: r}  (loose gears only)
const cache = new WeakMap();
export function pegMap(board) {
  if (!cache.has(board)) cache.set(board, Array.isArray(board.pegs) ? Object.fromEntries(board.pegs.map(([x, y]) => [`${x},${y}`, [x, y]])) : board.pegs);
  return cache.get(board);
}
export function analyse(board, placed) {
  const gears = []; // {peg, r}
  gears.push({ peg: board.driver.peg, r: board.driver.r });
  for (const f of board.fixed || []) gears.push({ peg: f.peg, r: f.r });
  for (const [peg, r] of Object.entries(placed)) gears.push({ peg, r });
  const pos = (peg) => pegMap(board)[peg];
  const bumps = [];
  const meshes = [];
  for (let i = 0; i < gears.length; i += 1) {
    for (let j = i + 1; j < gears.length; j += 1) {
      const a = gears[i], b = gears[j];
      const [ax, ay] = pos(a.peg), [bx, by] = pos(b.peg);
      const d2 = (ax - bx) ** 2 + (ay - by) ** 2, s2 = (a.r + b.r) ** 2;
      const linked = (board.links || []).some(([p, q]) => (p === a.peg && q === b.peg) || (p === b.peg && q === a.peg));
      if (a.peg === b.peg) { bumps.push([a.peg, b.peg]); continue; }
      if (d2 === s2) meshes.push([i, j]);
      else if (d2 < s2 && !linked) bumps.push([a.peg, b.peg]);
    }
    for (const [px, py, pr] of board.posts || []) {
      const [ax, ay] = pos(gears[i].peg);
      if ((ax - px) ** 2 + (ay - py) ** 2 < (gears[i].r + pr) ** 2) bumps.push([gears[i].peg, 'post']);
    }
  }
  const omega = new Array(gears.length).fill(null);
  omega[0] = frac(board.driver.dir, 1);
  let jam = false;
  const byPeg = new Map(gears.map((g, i) => [g.peg, i]));
  const edges = meshes.map(([i, j]) => ({ i, j, kind: 'mesh' }));
  for (const [p, q] of board.links || []) if (byPeg.has(p) && byPeg.has(q)) edges.push({ i: byPeg.get(p), j: byPeg.get(q), kind: 'link' });
  const queue = [0];
  while (queue.length) {
    const u = queue.shift();
    for (const e of edges) {
      if (e.i !== u && e.j !== u) continue;
      const v = e.i === u ? e.j : e.i;
      const w = e.kind === 'link' ? omega[u] : mul(mul(omega[u], frac(-1)), frac(gears[u].r, gears[v].r));
      if (omega[v] === null) { omega[v] = w; queue.push(v); } else if (!eq(omega[v], w)) jam = true;
    }
  }
  const at = (peg) => (byPeg.has(peg) ? omega[byPeg.get(peg)] : undefined);
  return { gears, bumps, meshes: meshes.length, jam, omega, at, valid: !bumps.length && !jam };
}

// goal: {peg, dir?:+1|-1, speed?: n (|omega| = n) | [n,d], speedIn?: [..]}
export function meets(board, placed, goal) {
  const a = analyse(board, placed);
  if (!a.valid) return false;
  const w = a.at(goal.peg);
  if (!w || w === null) return false;
  if (goal.dir && Math.sign(w[0]) !== goal.dir) return false;
  if (goal.speed !== undefined) {
    const want = Array.isArray(goal.speed) ? frac(...goal.speed) : frac(goal.speed);
    if (!eq(frac(Math.abs(w[0]), w[1]), want)) return false;
  }
  return true;
}
export const metAll = (board, placed) => board.goals.every((g) => meets(board, placed, g));

// every way of putting the tray on the empty pegs (gears of one size are identical)
export function allSolutions(board, { limit = 200000, drivenOnly = true } = {}) {
  const free = Object.keys(pegMap(board)).filter((p) => p !== board.driver.peg && !(board.fixed || []).some((f) => f.peg === p));
  const sizes = [1, 2, 3];
  const out = [];
  let seen = 0;
  const placed = {};
  const left = { ...board.tray };
  function go(i) {
    if (++seen > limit * 40) throw new Error('search too big');
    if (i === free.length) {
      if (!metAll(board, placed)) return;
      if (drivenOnly) { const a = analyse(board, placed); if (Object.keys(placed).some((p) => !a.at(p))) return; }
      out.push({ ...placed });
      return;
    }
    go(i + 1);
    for (const r of sizes) {
      if (!left[r]) continue;
      left[r] -= 1; placed[free[i]] = r;
      if (!analyse(board, placed).bumps.length) go(i + 1);
      left[r] += 1; delete placed[free[i]];
    }
  }
  go(0);
  return out;
}
export const gearCount = (sol) => Object.keys(sol).length;
// the part of a solution that matters: gears that touch the chain from the driver to a goal
export function useful(board, sol) {
  const a = analyse(board, sol);
  return Object.keys(sol).filter((p) => a.at(p) !== null && a.at(p) !== undefined).length;
}

// solutions in which no gear can be taken away (no idle or spare gears)
export function essential(board, sols) {
  return sols.filter((s) => Object.keys(s).every((p) => {
    const t = { ...s }; delete t[p];
    return !metAll(board, t);
  }));
}

// ---- drawing helpers (visual only) -----------------------------------------------------------
export const teethOf = (r) => 8 * r;
const TAU = Math.PI * 2;

/**
 * Angles (radians, before the shared turn) so that teeth really mesh: a tooth of the driving gear points at the
 * contact and a gap of the driven gear faces it. Returns { peg: { phase, w } } where the gear's angle at crank
 * angle `a` (radians, clockwise positive) is phase + sign * a * w, and w is the speed in crank turns.
 */
export function phases(board, placed) {
  const an = analyse(board, placed);
  const pos = (peg) => pegMap(board)[peg];
  const res = {};
  const seen = new Set([0]);
  res[an.gears[0].peg] = { phase: 0, w: 1 * board.driver.dir };
  const queue = [0];
  while (queue.length) {
    const u = queue.shift();
    for (let v = 0; v < an.gears.length; v += 1) {
      if (seen.has(v)) continue;
      const a = an.gears[u], b = an.gears[v];
      const [ax, ay] = pos(a.peg), [bx, by] = pos(b.peg);
      const linked = (board.links || []).some(([p, q]) => (p === a.peg && q === b.peg) || (p === b.peg && q === a.peg));
      const meshed = (ax - bx) ** 2 + (ay - by) ** 2 === (a.r + b.r) ** 2;
      if (!meshed && !linked) continue;
      if (!an.omega[v] || !an.omega[u]) continue;
      seen.add(v); queue.push(v);
      const wv = an.omega[v][0] / an.omega[v][1];
      if (linked && !meshed) { res[b.peg] = { phase: res[a.peg].phase, w: wv }; continue; }
      const phi = Math.atan2(by - ay, bx - ax);
      const nA = teethOf(a.r), nB = teethOf(b.r);
      // A's tooth points at phi when A's own angle is phi; B's angle follows -(thetaA - thetaA0) * nA / nB.
      // thetaA(t) = pA + wA*t, so thetaB(t) = thetaB0 - (thetaA(t) - phi) * nA / nB.
      const pA = res[a.peg].phase;
      const thetaB0 = phi + Math.PI - Math.PI / nB;
      res[b.peg] = { phase: thetaB0 - (pA - phi) * nA / nB, w: wv };
    }
  }
  return res;
}
export const phaseAt = (ph, angle) => (ph ? ph.phase + angle * ph.w : 0);
export { TAU };

/** The belt step the carriage pinion gives: a whole speed from 1 to 3 (clockwise right, anticlockwise left), else 0. */
export function beltStep(board, placed) {
  const peg = board.carriage;
  if (!peg) return 1;
  const a = analyse(board, placed);
  if (!a.valid) return 1;
  const w = a.at(peg);
  if (!w) return 1;
  const sp = Math.abs(w[0]) / w[1];
  if (!Number.isInteger(sp) || sp < 1 || sp > 3) return 0;
  return Math.sign(w[0]) * sp;
}

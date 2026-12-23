import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, byNumber, boardOf, gearSolution, crateRows, solvesPuzzle } from '../src/games/toy-factory/puzzles.js';
import { parse, size, kindsUsed, run, same, row } from '../src/games/toy-factory/machine.js';
import { metAll, analyse, allSolutions, essential, beltStep } from '../src/games/toy-factory/gears.js';

const TILE_OF = { paint: (x) => `P${x.v}`, dab: () => 'd', flower: () => 'f', cloth: () => 'c', next: () => 'n', rep: () => 'rep', end: () => 'end', if: () => 'if' };
function usedTiles(tree, set = new Set()) {
  for (const x of tree) {
    set.add(TILE_OF[x.t](x));
    if (x.body) usedTiles(x.body, set);
    if (x.yes) { usedTiles(x.yes, set); usedTiles(x.no, set); }
  }
  return set;
}
const lines = PUZZLES.filter((p) => p.kind !== 'gear');
const gears = PUZZLES.filter((p) => p.kind === 'gear');

test('there are 19 puzzles in 6 nights', () => {
  assert.equal(PUZZLES.length, 19);
  assert.deepEqual([...new Set(PUZZLES.map((p) => p.ch))], [1, 2, 3, 4, 5, 6]);
});
for (const p of lines) {
  const step = p.kind === 'both' ? 3 : 1;
  test(`puzzle ${p.n} ${p.id}: stored solutions solve every crate within the budget with chest tiles only`, () => {
    for (const s of p.solutions) {
      const tree = parse(s);
      assert.ok(size(tree) <= p.budget, `${s} is ${size(tree)} > ${p.budget}`);
      for (const t of usedTiles(tree)) assert.ok(p.chest.includes(t), `${s} uses ${t}`);
      assert.ok(solvesPuzzle(p, tree, step), `${s} does not solve`);
      if (p.bonus) assert.ok(solvesPuzzle({ crates: [p.bonus] }, tree, step), `${s} fails the second crate`);
    }
  });
  if (p.over) test(`puzzle ${p.n}: over-budget programs solve but are too long`, () => {
    for (const o of p.over) {
      const tree = parse(o.p);
      assert.ok(size(tree) > p.budget, `${o.p} fits`);
      assert.ok(solvesPuzzle(p, tree, o.step || step), `${o.p} does not solve`);
    }
  });
  if (p.traps) test(`puzzle ${p.n}: traps do not solve`, () => {
    for (const t of p.traps) {
      const tree = parse(t);
      const ok = solvesPuzzle(p, tree, step) && (!p.bonus || solvesPuzzle({ crates: [p.bonus] }, tree, step));
      assert.equal(ok, false, `${t} solves`);
    }
  });
  if (p.given) test(`puzzle ${p.n}: the given pattern fails`, () => {
    assert.equal(solvesPuzzle(p, parse(p.given), step), false);
  });
}
for (const p of gears) {
  test(`puzzle ${p.n} ${p.id}: the stored gears meet every goal`, () => {
    for (const s of p.solutions) {
      assert.ok(metAll(p.board, s));
      const tray = { ...p.board.tray };
      for (const r of Object.values(s)) { tray[r] -= 1; assert.ok(tray[r] >= 0, 'tray'); }
    }
  });
}
test('gear puzzles: essential solution counts match the design', () => {
  const expect = { 4: 1, 5: 2, 6: 1, 14: 1, 15: 1, 16: 1 };
  for (const p of gears) {
    const ess = essential(p.board, allSolutions(p.board));
    assert.equal(ess.length, expect[p.n], `puzzle ${p.n}: ${ess.length}`);
  }
});
test('puzzle 9 needs two edits, puzzle 18 one move (given patterns differ from solutions)', () => {
  const p9 = byNumber(9), p18 = byNumber(18);
  assert.equal(p9.fix.minEdits, 2);
  assert.equal(size(parse(p9.given)), 5);
  assert.equal(size(parse(p18.given)), 6);
});
test('puzzle 19: the stored gears give belt step 3, and only step 3 fits the rail', () => {
  const p = byNumber(19);
  const b = boardOf(p);
  assert.equal(beltStep(b, gearSolution(p)), 3);
  assert.equal(beltStep(b, {}), 1);
  assert.ok(metAll(b, gearSolution(p)));
  const c = crateRows(p.crates[0]);
  assert.ok(p.solutions.every((s) => same(run(parse(s), c.row, { step: 3 }).row, c.want)));
  assert.ok(size(parse(p.over[0].p)) > p.budget);
});

test('meet the teeth offers a gear that does not reach, and only the one that touches both solves it', async () => {
  const { allSolutions, analyse, metAll } = await import('../src/games/toy-factory/gears.js');
  const { byId, boardOf } = await import('../src/games/toy-factory/puzzles.js');
  const board = boardOf(byId('meet-the-teeth'));
  assert.deepEqual(board.tray, { 1: 1, 2: 1 });
  assert.deepEqual(allSolutions(board), [{ '7,7': 2 }]);
  const small = { '7,7': 1 };
  assert.equal(analyse(board, small).valid, true);
  assert.equal(metAll(board, small), false);
});

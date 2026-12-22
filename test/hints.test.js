import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, byNumber, solvesPuzzle } from '../src/games/toy-factory/puzzles.js';
import { createRail } from '../src/games/toy-factory/rail.js';
import { lineGuide, applyEdit, rung, gearGuide, firstDifferent } from '../src/games/toy-factory/hints.js';
import { parse } from '../src/games/toy-factory/machine.js';

const lines = PUZZLES.filter((p) => p.kind !== 'gear');
const stepOf = (p) => (p.kind === 'both' ? 3 : 1);
function applyAll(p, text) {
  const g = lineGuide(p, text);
  const r = createRail({ budget: p.budget, text });
  for (const e of g.edits) assert.ok(applyEdit(r, e), `${p.n}: ${e.type} failed on ${r.text()}`);
  return { r, g };
}
test('from an empty rail, applying every edit solves every line puzzle', () => {
  for (const p of lines) {
    const { r } = applyAll(p, '');
    assert.ok(solvesPuzzle(p, parse(r.text()), stepOf(p)), `${p.n} ${r.text()}`);
    assert.ok(r.size() <= p.budget);
  }
});
test('from a half-built rail the guide needs fewer edits than from nothing', () => {
  const p = byNumber(3);
  const g0 = lineGuide(p, '');
  const g1 = lineGuide(p, 'Pb d d');
  assert.ok(g1.edits.length < g0.edits.length);
  applyAll(p, 'Pb d d');
});
test('puzzle 9: two edits (a count and a Next); puzzle 18: one move', () => {
  const p9 = byNumber(9), p18 = byNumber(18);
  const g9 = lineGuide(p9, p9.given);
  assert.equal(g9.edits.length, 2);
  assert.deepEqual(g9.edits.map((e) => e.type).sort(), ['count', 'insert']);
  const g18 = lineGuide(p18, p18.given);
  assert.equal(g18.edits.length, 1);
  assert.equal(g18.edits[0].type, 'move');
  const { r } = applyAll(p18, p18.given);
  assert.ok(solvesPuzzle(p18, parse(r.text())));
});
test('rungs: look here points, a partial step is exactly the first edit, show me is all of them', () => {
  const p = byNumber(9);
  const g = lineGuide(p, p.given);
  assert.equal(rung(g, 1).edits.length, 0);
  assert.equal(rung(g, 1).first, g.edits[0]);
  assert.deepEqual(rung(g, 2).edits, [g.edits[0]]);
  assert.equal(rung(g, 3).edits.length, 2);
  const c = p.crates[0];
  assert.equal(firstDifferent(c, parse(p.given)), 1);
  assert.equal(firstDifferent(c, parse(p.solutions[0])), -1);
});
test('gear guide: closest stored placement, removals then additions', () => {
  const p = byNumber(5);
  const g = gearGuide(p.solutions, {});
  assert.equal(g.edits.length, 2);
  const g2 = gearGuide(p.solutions, { '7,5': 2 });
  assert.equal(g2.edits.length, 1);
  const g3 = gearGuide(p.solutions, { '7,10': 1 });
  assert.equal(g3.edits[0].type, 'remove');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, meets, phases, phaseAt, frac, beltStep } from '../src/games/toy-factory/gears.js';

const board = (pegs, extra = {}) => ({ pegs, driver: { peg: '0,0', r: 2, dir: 1 }, fixed: [], tray: {}, goals: [], ...extra });
test('gears mesh at distance r1 + r2 and turn opposite ways', () => {
  const b = board([[0, 0], [4, 0], [8, 0]]);
  const a = analyse(b, { '4,0': 2, '8,0': 2 });
  assert.deepEqual(a.at('4,0'), [-1, 1]);
  assert.deepEqual(a.at('8,0'), [1, 1]);
  assert.equal(a.valid, true);
});
test('closer than r1 + r2 bumps, further does not touch', () => {
  const b = board([[0, 0], [3, 0], [6, 0]]);
  assert.equal(analyse(b, { '3,0': 2 }).bumps.length, 1);
  assert.equal(analyse(board([[0, 0], [5, 0]]), { '5,0': 2 }).at('5,0'), null);
});
test('an idler keeps the speed; 24 to 8 gives three turns', () => {
  const b = board([[0, 0], [4, 0], [8, 0]], { driver: { peg: '0,0', r: 2, dir: 1 } });
  assert.deepEqual(analyse(b, { '4,0': 2, '8,0': 2 }).at('8,0'), [1, 1]);
  const c = board([[0, 0], [4, 0]], { driver: { peg: '0,0', r: 3, dir: 1 } });
  assert.deepEqual(analyse(c, { '4,0': 1 }).at('4,0'), [-3, 1]);
});
test('8, 16 and 24 teeth in a 3-4-5 triangle jam', () => {
  const b = board([[0, 0], [4, 0], [4, 3]], { driver: { peg: '0,0', r: 3, dir: 1 } });
  const a = analyse(b, { '4,0': 1, '4,3': 2 });
  assert.equal(a.bumps.length, 0);
  assert.equal(a.jam, true);
  assert.equal(a.valid, false);
});
test('a chain copies the speed and direction', () => {
  const b = board([[0, 0], [4, 0], [10, 10]], { links: [['4,0', '10,10']] });
  const a = analyse(b, { '4,0': 2, '10,10': 3 });
  assert.deepEqual(a.at('10,10'), a.at('4,0'));
});
test('a post bumps', () => {
  const b = board([[0, 0], [4, 0]], { posts: [[4, 1, 1]] });
  assert.equal(analyse(b, { '4,0': 2 }).bumps.length, 1);
});
test('the drawing phase keeps a tooth of one gear opposite a gap of the other', () => {
  const b = board([[0, 0], [4, 0], [4, 3]], { driver: { peg: '0,0', r: 3, dir: -1 } });
  const placed = { '4,0': 1 };
  const ph = phases(b, placed);
  const phi = 0;
  for (const angle of [0, 0.3, 1.7, 5, 11]) {
    const fracA = ((((phi - phaseAt(ph['0,0'], angle)) * 24) / (2 * Math.PI)) % 1 + 1) % 1;
    const fracB = ((((phi + Math.PI - phaseAt(ph['4,0'], angle)) * 8) / (2 * Math.PI)) % 1 + 1) % 1;
    assert.ok(Math.abs((((fracA + fracB) % 1) + 1) % 1 - 0.5) < 1e-9, `angle ${angle}`);
  }
});
test('belt step is the pinion speed when whole and from 1 to 3', () => {
  const b = board([[0, 0], [5, 0]], { driver: { peg: '0,0', r: 3, dir: 1 }, carriage: '4,0' });
  assert.equal(beltStep(b, {}), 1);
  assert.equal(beltStep({ ...b, pegs: [[0, 0], [4, 0]] }, { '4,0': 1 }), -3);
  assert.deepEqual(frac(6, 4), [3, 2]);
  assert.deepEqual(meets(b, {}, { peg: '5,0' }), false);
});

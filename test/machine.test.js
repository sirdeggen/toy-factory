import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, unparse, size, run, row, showRow, toy, show, MAX_RUN } from '../src/games/toy-factory/machine.js';

const go = (prog, text, opts) => showRow(run(parse(prog), row(text), opts).row);

test('paint covers dots and flower, keeps nothing else', () => {
  assert.equal(go('Pb', 'Hr3f'), 'Hb0-');
  assert.equal(go('d d Pb', 'H.0-'), 'Hb0-');
  assert.equal(go('Pb d d', 'H.0-'), 'Hb2-');
});
test('dab caps at 8, flower is idempotent, cloth keeps the colour', () => {
  assert.equal(go('x8(d) x4(d)', 'H.0-'), 'H.8-');
  assert.equal(go('f f', 'H.0-'), 'H.0f');
  assert.equal(go('c', 'Hr3f'), 'Hr0-');
});
test('next moves by the step: 1, 2, 3, 0 and backwards', () => {
  const r = 'H.0- H.0- H.0- H.0-';
  assert.equal(go('Pb n Pr', r), 'Hb0- Hr0- H.0- H.0-');
  assert.equal(go('Pb n Pr', r, { step: 2 }), 'Hb0- H.0- Hr0- H.0-');
  assert.equal(go('Pb n Pr', r, { step: 3 }), 'Hb0- H.0- H.0- Hr0-');
  assert.equal(go('Pb n Pr', r, { step: 0 }), 'Hr0- H.0- H.0- H.0-');
  assert.equal(go('Pb n Pr', r, { step: -1 }), 'H.0- H.0- Hr0- Hb0-');
});
test('with no toy under the brush nothing happens', () => {
  assert.equal(go('n n Pb', 'H.0- H.0-'), 'H.0- H.0-');
});
test('if looks at the toy and takes Otherwise when there is none', () => {
  assert.equal(go('?c=r(f|Pk)', 'Hr0-'), 'Hr0f');
  assert.equal(go('?c=r(f|Pk)', 'Hb0-'), 'Hk0-');
  assert.equal(go('n ?c=r(f|Pk)', 'Hr0-'), 'Hr0-');
});
test('until the end stops at the last toy and a repeat past the end is harmless', () => {
  assert.equal(go('E(Pb n)', 'H.0- H.0- H.0-'), 'Hb0- Hb0- Hb0-');
  assert.equal(go('x8(Pb n)', 'H.0- H.0-'), 'Hb0- Hb0-');
});
test('Tott gets tired after 600 tiles', () => {
  const r = run(parse('E(x8(x8(x8(d))))'), row('H.0-'));
  assert.equal(r.tired, true);
  assert.ok(MAX_RUN === 600);
});
test('parse and unparse round trip, sizes count frames, stop pegs are free', () => {
  for (const p of ['Pr x6(d)', 'x8(?c=r(Pb|?c=b(Pr|)) n)', 'E(?k=H(c d|) ?k=R(|f) n)', 'x3(Pb x3(d) n)', 'Pb @ d']) assert.equal(unparse(parse(p)), p);
  assert.equal(size(parse('x8(?c=r(Pb|?c=b(Pr|)) n)')), 6);
  assert.equal(size(parse('Pb @ d')), 2);
  assert.deepEqual(parse('@'), [{ t: 'stop' }]);
});
test('bad text throws', () => {
  assert.throws(() => parse('Pz'));
  assert.throws(() => parse('x3(d'));
  assert.throws(() => toy('Hq0-'));
  assert.equal(show(toy('Hr3f')), 'Hr3f');
});

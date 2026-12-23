import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, SHAPE_INSETS, minHit, gardenPegs, minPegDistance, gearScale, pegButton, gearPlate } from '../src/games/toy-factory/layout.js';
import { PUZZLES, boardOf } from '../src/games/toy-factory/puzzles.js';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const insetsOf = (w, h) => (SHAPE_INSETS[w] && (w === 390 || w === 844) ? SHAPE_INSETS[w] : NONE);

test('every peg of every gear board is a round button of the finger size, clear of the next one, at all ten shapes', () => {
  const boards = [...PUZZLES.map((p) => [p.id, boardOf(p)]).filter(([, b]) => b), ['garden', { pegs: gardenPegs() }]];
  assert.equal(boards.length, 8);
  for (const [w, h] of SHAPES) for (const ins of [NONE, insetsOf(w, h)]) {
    const plate = gearPlate(w, h, ins); const hit = minHit(w, h);
    for (const [id, b] of boards) {
      const fit = gearScale(b.pegs, plate.w, plate.h, { rot: h > w, hit }); const d = minPegDistance(b.pegs);
      const btn = pegButton(fit.u, d, hit);
      assert.ok(btn >= hit, `${w}x${h} ${id}: peg button ${btn} px`);
      assert.ok(fit.u * d >= btn - 0.01, `${w}x${h} ${id}: pegs ${fit.u * d} px apart, buttons ${btn}`);
      // with the insets of a notched phone a few boards may scroll a little, never more than a finger's width and a half
      if (id !== 'garden') { const over = Math.max(fit.w - plate.w, fit.h - plate.h); assert.ok(ins === NONE ? !fit.pan : over <= 90, `${w}x${h} ${id}: the board needs ${Math.round(over)} px more than the plate (${Math.round(plate.w)}x${Math.round(plate.h)})`); }
    }
  }
});

test('the board is as big as the window allows, and only a board that cannot fit scrolls', () => {
  const pegs = gardenPegs(); const roomy = gearScale(pegs, 900, 700, { hit: 60 }); assert.ok(!roomy.pan && roomy.u > 21.2 && roomy.w === 900);
  const tight = gearScale(pegs, 330, 300, { hit: 56 }); assert.ok(tight.pan && tight.w > 330 && tight.h > 300 && Math.abs(tight.u * minPegDistance(pegs) - 56) < 0.01);
});


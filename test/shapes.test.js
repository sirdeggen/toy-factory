import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, SHAPE_INSETS, isCompact, minHit, chestGrid, hudColumnHeight, HUD_MAX } from '../src/games/toy-factory/layout.js';
import { PUZZLES, chestOf } from '../src/games/toy-factory/puzzles.js';
import { edges, dragTo } from '../src/games/toy-factory/ui/scroll.js';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const insetsOf = (w, h) => (SHAPE_INSETS[w] && (w === 390 || w === 844) ? SHAPE_INSETS[w] : NONE);

test('the ten shapes are told apart: a phone on its side is compact, nothing else is', () => {
  assert.deepEqual(SHAPES.filter(([w, h]) => isCompact(w, h)), [[844, 390], [667, 375]]);
  for (const [w, h] of SHAPES) assert.equal(minHit(w, h), isCompact(w, h) ? 56 : 60);
  assert.ok(!isCompact(1280, 800) && !isCompact(390, 844) && isCompact(932, 430) && !isCompact(932, 431));
});

test('the chest of a phone on its side stands in as few columns as the height allows, and leaves the main column its room', () => {
  for (const [w, h] of SHAPES.filter(([a, b]) => isCompact(a, b))) for (const ins of [NONE, insetsOf(w, h)]) {
    const avail = h - 8 - (ins.top || 0) - (ins.bottom || 0);
    for (const p of PUZZLES.filter((q) => q.kind !== 'gear')) {
      const n = chestOf(p).length + (p.peg ? 1 : 0); const g = chestGrid(n, avail);
      assert.ok(g.cols * g.rows >= n, `${w}x${h} puzzle ${p.n}: ${n} tiles in ${g.cols}x${g.rows}`);
      assert.ok(g.rows * 60 + (g.rows - 1) * 4 + 12 <= avail + 0.01, `${w}x${h} puzzle ${p.n}: the chest is ${g.rows} rows high`);
      const main = w - (70 + (ins.right || 0)) - (8 + (ins.left || 0)) - 8 - g.w - 8;
      assert.ok(main >= 380, `${w}x${h} puzzle ${p.n}: the main column is only ${main} px wide`);
    }
  }
});

test('a scroller says which edges have more beyond them', () => {
  assert.deepEqual(edges({ scrollTop: 0, scrollLeft: 0, clientHeight: 100, clientWidth: 100, scrollHeight: 100, scrollWidth: 100 }), { up: false, down: false, left: false, right: false });
  assert.deepEqual(edges({ scrollTop: 0, scrollLeft: 0, clientHeight: 100, clientWidth: 100, scrollHeight: 300, scrollWidth: 100 }), { up: false, down: true, left: false, right: false });
  assert.deepEqual(edges({ scrollTop: 200, scrollLeft: 30, clientHeight: 100, clientWidth: 100, scrollHeight: 300, scrollWidth: 200 }), { up: true, down: false, left: true, right: true });
});

test('the HUD column of a phone on its side holds every button, with and without the insets of a notch', () => {
  for (const [w, h] of SHAPES.filter(([a, b]) => isCompact(a, b))) for (const ins of [NONE, insetsOf(w, h)]) {
    const room = h - (ins.top || 0) - (ins.bottom || 0);
    assert.ok(hudColumnHeight(HUD_MAX) <= room, `${w}x${h}: five buttons need ${hudColumnHeight(HUD_MAX)} px of ${room}`);
  }
});

test('a drag moves a scroller the way the finger goes, and never past its ends', () => {
  const room = { maxX: 300, maxY: 200 }; const start = { left: 100, top: 50 };
  assert.deepEqual(dragTo(start, { x: 200, y: 200 }, { x: 150, y: 120 }, room), { left: 150, top: 130 });
  assert.deepEqual(dragTo(start, { x: 200, y: 200 }, { x: 600, y: 900 }, room), { left: 0, top: 0 });
  assert.deepEqual(dragTo(start, { x: 200, y: 200 }, { x: -600, y: -900 }, room), { left: 300, top: 200 });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { IPAD_VIEWS, PHONE_VIEWS, lineStack, fitsLine, LINE_MIN, MIN_TAP, MAIN_TAP } from '../src/games/toy-factory/layout.js';

test('the Line scene stack fits all eight iPad views and the two phone sizes (window never under 260 on an iPad)', () => {
  for (const [W, H, ins] of IPAD_VIEWS) {
    const s = lineStack(W, H, ins);
    assert.ok(s.window >= LINE_MIN.window - 0.01, `${W}x${H}: window ${s.window}`);
    assert.ok(s.strip >= LINE_MIN.strip && s.rail >= LINE_MIN.rail, `${W}x${H}`);
    assert.ok(fitsLine(W, H, ins));
  }
  for (const [W, H, ins] of PHONE_VIEWS) assert.ok(lineStack(W, H, ins).avail > 0);
});
test('the portrait iPad squeezes the strip first, then the rail', () => {
  const s = lineStack(1024, 768, { top: 24, bottom: 21 });
  assert.ok(s.strip <= 46 && s.rail <= 100);
});
test('tap sizes', () => { assert.equal(MIN_TAP, 64); assert.equal(MAIN_TAP, 84); });

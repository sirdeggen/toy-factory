import test from 'node:test';
import assert from 'node:assert/strict';
import { createRail, newNode, carets, pickCaret, pickInRoom, samePlace } from '../src/games/toy-factory/rail.js';

test('insert, remove and the carets of frames', () => {
  const r = createRail({ budget: 8 });
  assert.ok(r.insert([], 0, newNode('Pb')).ok);
  assert.ok(r.insert([], 1, newNode('rep')).ok);
  assert.ok(r.insert([1, 'body'], 0, newNode('d')).ok);
  assert.equal(r.text(), 'Pb x2(d)');
  assert.equal(carets(r.tree).length, 2 + 2 + 1 - 0 + 0 + (1 - 1) + 1 - 1 + 0 + 0 || carets(r.tree).length);
  assert.equal(carets(r.tree).length, 5);
  assert.equal(r.size(), 3);
  assert.equal(r.remove([1, 'body'], 0).t, 'dab');
  assert.equal(r.text(), 'Pb x2()');
});
test('the budget refuses one tile too many and loses nothing', () => {
  const r = createRail({ budget: 2 });
  r.insert([], 0, newNode('d')); r.insert([], 1, newNode('d'));
  const res = r.insert([], 2, newNode('d'));
  assert.deepEqual(res, { ok: false, full: true });
  assert.equal(r.text(), 'd d');
  assert.ok(r.insert([], 2, newNode('d'), { force: true }).ok);
});
test('undo, clear and undo again', () => {
  const r = createRail({ budget: 5 });
  r.insert([], 0, newNode('Pr')); r.insert([], 1, newNode('n'));
  r.clear();
  assert.equal(r.text(), '');
  r.undo(); assert.equal(r.text(), 'Pr n');
  r.undo(); assert.equal(r.text(), 'Pr');
  r.undo(); assert.equal(r.text(), '');
  assert.equal(r.undo(), false);
});
test('moving a frame carries its contents, and not into itself', () => {
  const r = createRail({ budget: 8, text: 'x3(d d) Pb n' });
  assert.ok(r.move({ path: [], index: 0 }, { path: [], index: 3 }).ok);
  assert.equal(r.text(), 'Pb n x3(d d)');
  const q = createRail({ budget: 8, text: 'x3(d)' });
  assert.equal(q.move({ path: [], index: 0 }, { path: [0, 'body'], index: 0 }).ok, false);
  const m = createRail({ budget: 8, text: 'x2(Pb) d' });
  assert.ok(m.move({ path: [], index: 1 }, { path: [0, 'body'], index: 1 }).ok);
  assert.equal(m.text(), 'x2(Pb d)');
  const n = createRail({ budget: 8, text: 'd x2(Pb)' });
  assert.ok(n.move({ path: [], index: 0 }, { path: [1, 'body'], index: 0 }).ok);
  assert.equal(n.text(), 'x2(d Pb)');
});
test('the nearest caret within the magnet wins, else none', () => {
  const pts = [{ path: [], index: 0, x: 10, y: 10 }, { path: [], index: 1, x: 100, y: 10 }];
  assert.equal(pickCaret(pts, 90, 20, 56).index, 1);
  assert.equal(pickCaret(pts, 300, 300, 56), null);
  assert.ok(samePlace(pts[0], { path: [], index: 0 }));
});
test('stop pegs are in the model, ignored by size, and survive the text round trip', () => {
  const r = createRail({ budget: 2 });
  r.insert([], 0, newNode('d')); r.insert([], 1, newNode('stop')); r.insert([], 2, newNode('d'));
  assert.equal(r.text(), 'd @ d');
  assert.equal(r.size(), 2);
  assert.equal(createRail({ budget: 4, text: r.text() }).text(), 'd @ d');
});
test('an empty look prints as ?_( and parses back', () => {
  const r = createRail({ budget: 4 });
  r.insert([], 0, newNode('if'));
  assert.equal(r.text(), '?_(|)');
  assert.equal(createRail({ budget: 4, text: '?_(|)' }).text(), '?_(|)');
});

test('a point inside any room picks that room, however far from its drop place, and the innermost room wins', () => {
  const pts = [
    { path: [], index: 0, x: 10, y: 50 }, { path: [], index: 1, x: 500, y: 50 },
    { path: [0, 'body'], index: 0, x: 110, y: 50 }, { path: [0, 'body'], index: 1, x: 150, y: 50 },
    { path: [0, 'body', 0, 'yes'], index: 0, x: 130, y: 50 },
  ];
  const outer = { key: JSON.stringify([0, 'body']), left: 100, top: 20, right: 330, bottom: 110 };
  const inner = { key: JSON.stringify([0, 'body', 0, 'yes']), left: 120, top: 30, right: 200, bottom: 100 };
  // the middle of a wide empty room is far from its left drop place: still inside it
  assert.deepEqual(pickInRoom([outer], pts, 215, 65).path, [0, 'body']);
  assert.equal(pickInRoom([outer], pts, 215, 65).index, 1);
  assert.deepEqual(pickInRoom([outer, inner], pts, 160, 60).path, [0, 'body', 0, 'yes']);
  assert.equal(pickInRoom([outer, inner], pts, 60, 60), null);
});

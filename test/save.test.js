import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSave, freshSession, migrate, loadSession, saveSession, SAVE_KEY, newGame, nightOfStory, cleanRail, cleanGears } from '../src/games/toy-factory/save.js';
import { byNumber, PUZZLES } from '../src/games/toy-factory/puzzles.js';

const strip = (s) => JSON.parse(JSON.stringify(s));
test('junk gives a fresh session and never throws', () => {
  for (const raw of ['', 'null', '7', '[]', '"x"', '{"v":99,"x":[1,', '{"v":2,"chapter":"zz","done":7,"progress":null}', null, undefined, 12, true]) {
    assert.deepEqual(strip(parseSave(raw)), strip(freshSession()));
  }
});
test('arrays and numbers where objects belong are tolerated', () => {
  const s = parseSave(JSON.stringify({ story: { started: true, done: [1, 2], cur: 5, choice: [], words: 'x', at: 9 }, free: [], sleigh: 4, set: [], note: 1 }));
  assert.equal(s.story.started, true);
  assert.deepEqual(s.story.done, {});
  assert.equal(s.set.voice, true);
  assert.equal(s.story.at.scene, 'talk');
});
test('a puzzle cur restores exactly, and a done puzzle keeps a valid rail', () => {
  const doc = freshSession();
  doc.story.started = true;
  doc.story.done['by-hand'] = { rail: 'Pr', gears: null, ribbon: 'b', shown: false };
  doc.story.cur = { id: 'two-horses', rail: 'Pb n', gears: {}, hint: 2, hand: true, crate: 0 };
  doc.story.at = { scene: 'line', night: 1, beat: 0, puzzle: 'two-horses' };
  const back = parseSave(JSON.stringify(doc));
  assert.equal(back.story.cur.rail, 'Pb n');
  assert.equal(back.story.cur.hint, 2);
  assert.equal(back.story.cur.hand, true);
  assert.equal(back.story.done['by-hand'].rail, 'Pr');
  assert.equal(back.story.at.puzzle, 'two-horses');
});
test('a rail that is too long or uses a missing tile is dropped; gears with a bump are dropped', () => {
  const p1 = byNumber(1), p7 = byNumber(7);
  assert.equal(cleanRail(p1, 'Pr Pr Pr Pr'), null);
  assert.equal(cleanRail(p1, 'Pr d'), null);
  assert.equal(cleanRail(p7, 'Pr x6(d)'), 'Pr x6(d)');
  assert.equal(cleanRail(p7, 'x9(d)'), null);
  assert.equal(cleanRail(p7, 'nonsense'), null);
  const p4 = byNumber(4);
  assert.deepEqual(cleanGears(p4, { '7,7': 2 }), { '7,7': 2 });
  assert.equal(cleanGears(p4, { '7,7': 3 }), null);
  assert.equal(cleanGears(p4, { '99,9': 2 }), null);
  assert.equal(cleanGears(byNumber(5), { '7,5': 2, '7,10': 2, '11,5': 2, '3,9': 2 }), null);
});
test('the night follows the first undone puzzle, and a done puzzle never has a cur', () => {
  const doc = freshSession();
  doc.story.started = true;
  for (const p of PUZZLES.slice(0, 6)) doc.story.done[p.id] = { rail: null, gears: null, ribbon: null, shown: false };
  doc.story.cur = { id: 'six-dots', rail: '', gears: {}, hint: 0, hand: false, crate: 0 };
  const back = parseSave(JSON.stringify(doc));
  assert.equal(nightOfStory(back.story), 3);
  assert.equal(back.story.cur.id, 'six-dots');
  doc.story.done['six-dots'] = { rail: 'Pr x6(d)', gears: null, ribbon: null, shown: false };
  assert.equal(parseSave(JSON.stringify(doc)).story.cur, null);
});
test('v1 saves migrate to a shelf, flat and nested, and hostile variants are safe', () => {
  const full = { v: 1, progress: { coins: 40, price: 2, upgrades: {}, helpers: {}, days: 3, sold: { car: 2, boat: 0, duck: 1, blocks: 5, doll: 1, top: 9 }, spent: 8 }, shop: { open: true } };
  const s = parseSave(JSON.stringify(full));
  assert.equal(s.free.shelf.length, 5);
  assert.equal(s.story.started, false);
  assert.equal(s.note.oldShelf, true);
  assert.deepEqual(s.free.shelf[0], { k: 'H', c: 'b', d: 2, f: 0, m: 0 });
  const flat = parseSave(JSON.stringify({ coins: 3, sold: { car: 1, top: 1, doll: 1, duck: 1, blocks: 1, boat: 1 } }));
  assert.equal(flat.free.shelf.length, 6);
  assert.equal(parseSave(JSON.stringify({ progress: { sold: { car: 0 } } })).note.oldShelf, false);
  assert.equal(migrate({ progress: { sold: 'x' } }).free.shelf.length, 0);
  assert.equal(migrate({ progress: { sold: { car: 'many', top: -3 } } }).free.shelf.length, 0);
});
test('storage that throws on get and set does not break', () => {
  const bad = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  assert.deepEqual(strip(loadSession(bad)), strip(freshSession()));
  assert.equal(saveSession(freshSession(), bad), false);
  const mem = new Map();
  const ok = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const doc = freshSession(); doc.story.started = true; doc.free.shelf.push({ k: 'H', c: 'r', d: 1, f: 1, m: 2 });
  assert.equal(saveSession(doc, ok), true);
  assert.ok(mem.has(SAVE_KEY));
  assert.equal(loadSession(ok).free.shelf[0].m, 2);
});
test('new game keeps the shelf, the bench toy, the patterns and the settings', () => {
  const doc = freshSession();
  doc.story.started = true; doc.free.shelf.push({ k: 'D', c: 'k', d: 5, f: 0, m: 0 }); doc.set.voice = false;
  const n = newGame(doc);
  assert.equal(n.story.started, false);
  assert.equal(n.free.shelf.length, 1);
  assert.equal(n.set.voice, false);
});
test('200 seeded random mutations of a valid save load without throwing', () => {
  const doc = freshSession();
  doc.story.started = true;
  doc.story.done['six-dots'] = { rail: 'Pr x6(d)', gears: null, ribbon: 'r', shown: true };
  doc.story.cur = { id: 'whole-row', rail: 'x6(Pb d n)', gears: {}, hint: 1, hand: false, crate: 0 };
  doc.free.shelf.push({ k: 'H', c: 'r', d: 3, f: 1, m: 1 });
  doc.free.patterns.push({ rail: 'Pb d', row: 'H.0- H.0-' });
  const base = JSON.stringify(doc);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const junk = [null, 7, -1, 1e99, 'x', [], {}, [1, 2], true, 'Pr Pr Pr Pr Pr', { x: 1 }];
  for (let i = 0; i < 200; i += 1) {
    const obj = JSON.parse(base);
    const keys = [];
    const walk = (o, p) => { if (o && typeof o === 'object') for (const k of Object.keys(o)) { keys.push([o, k]); walk(o[k], p + k); } };
    walk(obj, '');
    for (let m = 0; m < 1 + Math.floor(rnd() * 4); m += 1) { const [o, k] = keys[Math.floor(rnd() * keys.length)]; if (rnd() < 0.2) delete o[k]; else o[k] = junk[Math.floor(rnd() * junk.length)]; }
    const s = parseSave(JSON.stringify(obj));
    assert.equal(s.v, 2);
    assert.ok(Array.isArray(s.free.shelf) && s.story.done && typeof s.set.voice === 'boolean');
  }
});

test('a word seal is written down with the puzzle that teaches it, even in an older save', async () => {
  const { WORDS_OF_PUZZLE } = await import('../src/games/toy-factory/story.js');
  const s = freshSession(); s.story.started = true;
  for (const p of PUZZLES.filter((x) => x.n <= 7)) s.story.done[p.id] = { rail: null, gears: null, ribbon: null, shown: false };
  s.story.words = ['tomte'];
  const back = parseSave(JSON.stringify(s));
  for (const n of [1, 3, 4, 5, 7]) for (const w of WORDS_OF_PUZZLE[n]) assert.ok(back.story.words.includes(w), w);
  assert.ok(!back.story.words.includes('if'));
});

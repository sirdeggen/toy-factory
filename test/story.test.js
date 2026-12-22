import test from 'node:test';
import assert from 'node:assert/strict';
import { beatsOf, afterTalk, afterSolve, afterRun, afterLoad, afterChoice, shouldPause, earnWord, unloaded, talkKeys } from '../src/games/toy-factory/story.js';
import { freshSession, newGame } from '../src/games/toy-factory/save.js';
import { byNumber, PUZZLES } from '../src/games/toy-factory/puzzles.js';
import { LINES } from '../src/games/toy-factory/lines.js';
import { IPAD_VIEWS, PHONE_VIEWS, fitsLine, lineStack } from '../src/games/toy-factory/layout.js';

const story = () => freshSession().story;
test('every line id a talk uses exists', () => {
  for (const k of talkKeys()) for (const beat of beatsOf(k, { choice: { spare: 'gave', seat: 'toy' } })) assert.ok(LINES[beat.line], beat.line);
});
test('the prologue and the first opening are 11 beats, and nothing starts the next night by itself', () => {
  assert.equal(beatsOf('prologue', story()).length + beatsOf('open1', story()).length, 11);
  assert.deepEqual(afterTalk('prologue', story()), { scene: 'talk', key: 'open1' });
  assert.deepEqual(afterTalk('open1', story()), { scene: 'line', puzzle: 'by-hand' });
  assert.deepEqual(afterTalk('open2', story()), { scene: 'gear', puzzle: 'meet-the-teeth' });
  assert.equal(afterLoad(story(), 1).scene, 'rest');
});
test('puzzles lead on inside a night; the last of a night goes to run, choice or loading', () => {
  const s = story();
  assert.deepEqual(afterSolve(s, byNumber(1)), { scene: 'line', puzzle: 'two-horses' });
  assert.deepEqual(afterSolve(s, byNumber(3)), { scene: 'load', night: 1 });
  assert.deepEqual(afterSolve(s, byNumber(6)), { scene: 'run', night: 2 });
  assert.deepEqual(afterRun(s, 2), { scene: 'choice', kind: 'spare', night: 2 });
  s.choice.spare = 'kept';
  assert.deepEqual(afterRun(s, 2), { scene: 'load', night: 2 });
  assert.deepEqual(afterSolve(s, byNumber(13)), { scene: 'choice', kind: 'chip', night: 4 });
  s.choice.chip = 'mended';
  assert.deepEqual(afterChoice('chip', s, 4), { scene: 'chip', night: 4 });
  s.choice.chip = 'sent';
  assert.deepEqual(afterChoice('chip', s, 4), { scene: 'load', night: 4 });
  assert.deepEqual(afterSolve(s, byNumber(16)), { scene: 'run', night: 5 });
});
test('the ending needs the seat choice; spare and seat beats appear only when they apply', () => {
  const s = story();
  assert.deepEqual(afterLoad(s, 6), { scene: 'choice', kind: 'seat', night: 6 });
  s.choice.seat = 'none';
  assert.deepEqual(afterLoad(s, 6), { scene: 'talk', key: 'ending' });
  const ids = (st) => beatsOf('ending', st).map((x) => x.line);
  assert.ok(!ids(s).includes('end.spare') && !ids(s).includes('end.seat'));
  s.choice.spare = 'gave'; s.choice.seat = 'toy';
  assert.ok(ids(s).includes('end.spare') && ids(s).includes('end.seat'));
});
test('the pause is offered once per sitting after the third night', () => {
  assert.equal(shouldPause({ nights: 2, paused: false }), false);
  assert.equal(shouldPause({ nights: 3, paused: false }), true);
  assert.equal(shouldPause({ nights: 4, paused: true }), false);
});
test('word seals are earned once; unloaded parcels follow done puzzles', () => {
  const s = story();
  assert.equal(earnWord(s, 'loop'), true);
  assert.equal(earnWord(s, 'loop'), false);
  assert.equal(earnWord(s, 'zzz'), false);
  s.done['by-hand'] = {}; s.done['two-horses'] = {};
  assert.equal(unloaded(s, 1).length, 2);
  s.loaded.push('by-hand');
  assert.equal(unloaded(s, 1).length, 1);
});
test('new game keeps the shelf', () => {
  const d = freshSession(); d.free.shelf.push({ k: 'H', c: 'r', d: 0, f: 0, m: 0 });
  assert.equal(newGame(d).free.shelf.length, 1);
});
test('the line scene stack fits every iPad view and the squeeze never goes under the minimums', () => {
  for (const [W, H, ins] of IPAD_VIEWS) assert.ok(fitsLine(W, H, ins), `${W}x${H} ${JSON.stringify(ins)} ${JSON.stringify(lineStack(W, H, ins))}`);
  assert.equal(PUZZLES.length, 19);
  assert.ok(PHONE_VIEWS.length === 2);
});

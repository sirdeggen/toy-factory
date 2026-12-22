import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES } from '../src/games/toy-factory/lines.js';
import { PUZZLES } from '../src/games/toy-factory/puzzles.js';
import { SPEAKERS } from '../src/sound.js';

const BANNED = /\b(wrong|fail|failed|lose|lost|score|smart|stupid|dumb|bad)\b/i;
test('every line has a speaker, an on field, plain ASCII, at most 12 words and no banned word', () => {
  for (const [id, l] of Object.entries(LINES)) {
    assert.ok(l.on && l.on.length > 3, `${id} has no on`);
    assert.ok(SPEAKERS.includes(l.who), `${id} speaker ${l.who}`);
    assert.match(l.text, /^[\x20-\x7e]+$/, `${id} is not ASCII`);
    assert.ok(l.text.split(/\s+/).length <= 12, `${id} is longer than 12 words`);
    assert.ok(!BANNED.test(l.text), `${id} uses a banned word`);
  }
});
test('every puzzle has an intro and a done line', () => {
  for (const p of PUZZLES) {
    const n = String(p.n).padStart(2, '0');
    assert.ok(LINES[`p${n}.intro`], `p${n}.intro`);
    assert.ok(LINES[`p${n}.done`], `p${n}.done`);
  }
});

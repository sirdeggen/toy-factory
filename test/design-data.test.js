import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const md = readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');
const block = (tag) => new RegExp('```json ' + tag + '\\n([\\s\\S]*?)\\n```').exec(md)[1] + '\n';
for (const [tag, file] of [['puzzles', 'puzzles.json'], ['lines', 'lines.json']]) {
  test(`data/${file} is the ${tag} block of DESIGN.md`, () => {
    assert.equal(readFileSync(new URL(`../src/games/toy-factory/data/${file}`, import.meta.url), 'utf8'), block(tag));
  });
}

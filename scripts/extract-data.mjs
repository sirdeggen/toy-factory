// Copies the two JSON blocks of docs/DESIGN.md into src/games/toy-factory/data byte for byte.
// The design-data test checks the same thing, so the data and the design cannot drift apart.
import { readFileSync, writeFileSync } from 'node:fs';
const md = readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');
for (const [tag, file] of [['puzzles', 'puzzles.json'], ['lines', 'lines.json']]) {
  const m = new RegExp('```json ' + tag + '\\n([\\s\\S]*?)\\n```').exec(md);
  if (!m) throw new Error(`block ${tag} not found`);
  JSON.parse(m[1]);
  writeFileSync(new URL(`../src/games/toy-factory/data/${file}`, import.meta.url), m[1] + '\n');
}
console.log('data extracted');

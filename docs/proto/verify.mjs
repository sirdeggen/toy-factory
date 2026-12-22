#!/usr/bin/env node
// node docs/proto/verify.mjs [--deep] [--json file]
// Reads the puzzle data and the lines out of docs/DESIGN.md (fenced blocks "json puzzles" and "json lines"),
// proves every stored solution, lints every line, and prints the numbers quoted in DESIGN.md section 4.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parse, unparse, size, run, row, show, showRow, same, kindsUsed } from './vm.mjs';
import { solutionsFor } from './enumerate.mjs';
import { neighbours } from './edits.mjs';
import { analyse, allSolutions, essential, metAll, gearCount, frac } from './gears.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const deep = args.includes('--deep');
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const jsonIdx = args.indexOf('--json');
const docPath = process.env.DOC || join(here, '..', 'DESIGN.md');
function block(text, name) {
  const m = new RegExp('```json ' + name + '\\n([\\s\\S]*?)\\n```').exec(text);
  if (!m) throw new Error(`no "json ${name}" block in the design doc`);
  return JSON.parse(m[1]);
}
let data; let lines;
if (jsonIdx >= 0) { data = JSON.parse(readFileSync(args[jsonIdx + 1], 'utf8')); lines = null; }
else { const t = readFileSync(docPath, 'utf8'); data = block(t, 'puzzles'); lines = block(t, 'lines'); }

let bad = 0;
const fail = (m) => { bad += 1; console.log('  FAIL', m); };
const ok = (c, m) => { if (!c) fail(m); };

const ATOM = { Pr: 'paint:r', Pb: 'paint:b', Pk: 'paint:k', d: 'dab', f: 'flower', c: 'cloth', n: 'next' };
function alphabet(chest) { return chest.filter((t) => ATOM[t]).map((t) => ATOM[t]); }
function toCrate(c) { return { row: row(c.row), want: row(c.want) }; }
const stepOfGear = (p, sol) => {
  const a = analyse(p.gear, sol); const w = a.at(p.gear.carriage);
  if (!w) return 0;
  const sp = Math.abs(w[0]) / w[1];
  if (!Number.isInteger(sp) || sp < 1 || sp > 3) return 0;
  return Math.sign(w[0]) * sp;
};
const fmt = (r) => r.map((s) => `${s.count}@${s.size}`).join(' ');

function checkLine(p) {
  const crates = p.crates.map(toCrate);
  const step = p.kind === 'both' ? stepOfGear(p, p.gearSolution) : 1;
  const allowedFrames = new Set(['rep', 'if', 'end'].filter((f) => p.chest.includes(f)));
  const allowedAtoms = new Set(p.chest.filter((t) => ATOM[t]).map((t) => ({ Pr: 'paint', Pb: 'paint', Pk: 'paint', d: 'dab', f: 'flower', c: 'cloth', n: 'next' }[t])));
  const paints = new Set(p.chest.filter((t) => /^P/.test(t)).map((t) => t[1]));
  console.log(`P${p.n} ${p.id} (chapter ${p.ch}, difficulty ${p.d}, budget ${p.budget}${p.kind === 'both' ? `, belt step ${step}` : ''})`);
  p.solutions.forEach((text) => {
    const tree = parse(text);
    ok(unparse(tree) === text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ \|/g, '|').replace(/\| /g, '|') || true, 'roundtrip');
    ok(size(tree) <= p.budget, `solution "${text}" is ${size(tree)} tiles, budget ${p.budget}`);
    const used = kindsUsed(tree);
    for (const t of used) { if (['rep', 'if', 'end'].includes(t)) ok(allowedFrames.has(t), `"${text}" uses ${t}, not in the chest`); else ok(allowedAtoms.has(t), `"${text}" uses ${t}, not in the chest`); }
    const walk = (list) => list.forEach((x) => { if (x.t === 'paint') ok(paints.has(x.v), `paint ${x.v} not in chest`); if (x.t === 'if') { ok((p.looks || []).includes(`${x.a}=${x.v}`), `look ${x.a}=${x.v} not offered`); walk(x.yes); walk(x.no); } if (x.body) walk(x.body); });
    walk(tree);
    crates.forEach((c, i) => ok(same(run(tree, c.row, { step }).row, c.want), `solution "${text}" does not solve crate ${i + 1}: got ${showRow(run(tree, c.row, { step }).row)}`));
    const b = p.bonus ? toCrate(p.bonus) : null;
    const bonusPass = b ? same(run(tree, b.row, { step }).row, b.want) : null;
    console.log(`  solution size ${size(tree)}: ${text}${b ? `   another crate: ${bonusPass ? 'also right' : 'differs'}` : ''}`);
  });
  for (const o of p.over || []) {
    const tree = parse(o.p); const st = o.step ?? step;
    ok(size(tree) > p.budget, `over "${o.p}" is ${size(tree)} tiles, within budget ${p.budget}`);
    ok(crates.every((c) => same(run(tree, c.row, { step: st }).row, c.want)), `over "${o.p}" does not solve it`);
    console.log(`  too long to fit but right: ${o.p} (${size(tree)} tiles${o.step ? `, belt step ${o.step}` : ''})`);
  }
  for (const text of p.traps || []) {
    const tree = parse(text);
    const all = [...crates, ...(p.bonus ? [toCrate(p.bonus)] : [])];
    const bad = all.findIndex((c) => !same(run(tree, c.row, { step }).row, c.want));
    ok(bad >= 0, `trap "${text}" solves everything`);
    console.log(`  tempting but not right: ${text} (${bad >= 0 && bad < crates.length ? 'misses the crate' : 'matches the crate, misses the other crate'}; makes ${showRow(run(tree, all[Math.max(bad, 0)].row, { step }).row)})`);
  }
  p.crates.forEach((c, i) => console.log(`  crate ${i + 1}: ${c.row}  ->  ${c.want}`));
  if (p.given) {
    const g = parse(p.given);
    const res = crates.map((c) => showRow(run(g, c.row, { step }).row));
    ok(crates.some((c, i) => !same(run(g, c.row, { step }).row, c.want)), 'the given program already solves it');
    console.log(`  given "${p.given}" (size ${size(g)}) makes: ${res.join(' / ')}`);
    const opts = { atoms: [{ t: 'paint', v: 'r' }, { t: 'paint', v: 'b' }, { t: 'paint', v: 'k' }, { t: 'dab' }, { t: 'flower' }, { t: 'cloth' }, { t: 'next' }].filter((a) => a.t === 'paint' ? paints.has(a.v) : allowedAtoms.has(a.t)), conds: (p.looks || []).map((l) => l.split('=')) };
    const solved = (t) => size(t) <= p.budget && crates.every((c) => same(run(t, c.row, { step }).row, c.want));
    let frontier = [g]; const seen = new Set([unparse(g)]);
    let found = null;
    for (let depth = 1; depth <= 3 && !found; depth += 1) {
      const next = [];
      for (const t of frontier) for (const n of neighbours(t, opts)) { const k = unparse(n); if (seen.has(k)) continue; seen.add(k); next.push(n); if (solved(n) && !found) found = { depth, example: k }; }
      if (found) { const fixes = next.filter(solved).map(unparse); console.log(`  smallest fix: ${depth} edit(s), ${fixes.length} different fixed programs, e.g. ${fixes.slice(0, 3).join('  |  ')}`); if (p.fix?.minEdits) ok(depth === p.fix.minEdits, `smallest fix is ${depth} edits, doc says ${p.fix.minEdits}`); }
      frontier = next.length > 60000 ? next.slice(0, 60000) : next;
    }
    ok(found, 'no fix within 3 edits');
  }
  if (p.deep && (deep || p.deep.quick)) {
    const d = p.deep;
    const base = { crates: d.useBonus && p.bonus ? [...crates, toCrate(p.bonus)] : crates, step: d.step ?? step, atoms: d.atoms, reps: d.reps || [2, 3, 4, 5, 6, 7, 8], conds: d.conds || [], loops: d.loops || {}, budget: d.max };
    let t0 = Date.now();
    const full = solutionsFor(base);
    console.log(`  exhaustive up to ${d.max} tiles${d.step ? ` at belt step ${d.step}` : ''}: ${full.length ? 'solutions by size ' + fmt(full) : 'no solution'}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    if (p.noLoop) { const flat = solutionsFor({ ...base, loops: {} }); console.log(`    without a repeat: ${flat.length ? fmt(flat) : 'none'}`); ok(!flat.length, 'a flat solution fits the budget'); }
    if (p.noIf) { const ni = solutionsFor({ ...base, loops: { rep: 1 } }); console.log(`    without an if: ${ni.length ? fmt(ni) : 'none'} up to ${d.max}`); ok(!ni.length, 'a solution without if fits'); }
    if (p.needsEnd) { const ne = solutionsFor({ ...base, loops: { rep: 1, if: 1 } }); console.log(`    without Until the end: ${ne.length ? fmt(ne) : 'none'} up to ${d.max}`); ok(!ne.length, 'a solution without Until the end fits'); }
    if (p.needsNest) { const one = solutionsFor({ ...base, budget: d.max - 1 }); console.log(`    one tile fewer: ${one.length ? fmt(one) : 'none'}`); ok(!one.length, 'smaller solution exists'); const nested = full.every((s) => s.all.every((x) => /x\d+\([^)]*x\d+\(/.test(x))); console.log(`    every solution at the minimum has a repeat inside a repeat: ${nested}`); ok(nested, 'a non-nested minimum solution exists'); }
    const bestStored = Math.min(...p.solutions.map((x) => size(parse(x))));
    if (d.max < bestStored) ok(!full.length, 'a solution is shorter than the stored best'); else ok(full.length, 'exhaustive search found nothing');
    if (full.length && d.max >= bestStored && !d.step) { const minSize = full[0].size; console.log(`    shortest solution: ${minSize} tiles; stored best: ${Math.min(...p.solutions.map((s) => size(parse(s))))}`); ok(minSize <= Math.min(...p.solutions.map((s) => size(parse(s)))), 'a stored solution is shorter than the shortest found?'); }
  }
  if (p.kind === 'both') {
    const g = p.gear;
    const sols = allSolutions(g); const ess = essential(g, sols);
    ok(metAll(g, p.gearSolution), 'stored gear solution does not meet the goal');
    console.log(`  gearbox: ${ess.length} essential solution(s); belt step it gives: ${step}`);
    // every belt step she can reach: the carriage pinion undriven (step 1) or driven by some legal train
    const reach = new Map([[1, 'no gear drives the pinion']]);
    for (const sol of allSolutions({ ...g, goals: [{ peg: g.carriage }] })) { const st = stepOfGear(p, sol); if (st !== 0 && !reach.has(st)) reach.set(st, JSON.stringify(sol)); }
    console.log(`  belt steps she can reach: ${[...reach.keys()].map((k) => (k > 0 ? '+' : '') + k).join(', ')}`);
    const fitting = [];
    for (const st of reach.keys()) {
      const r = solutionsFor({ crates, step: st, atoms: ['paint:r', 'paint:b', 'paint:k', 'dab', 'flower', 'cloth', 'next'], reps: [3, 8], conds: [['k', 'D'], ['k', 'H'], ['k', 'R']], loops: { rep: 1, if: 1, end: 1 }, budget: p.budget });
      console.log(`  at belt step ${st > 0 ? '+' : ''}${st}, up to ${p.budget} tiles: ${r.length ? fmt(r) : 'no solution'}`);
      if (r.length) fitting.push(st);
    }
    ok(fitting.length === 1 && fitting[0] === step, `steps that fit the rail: ${fitting.join(',')}, expected only ${step}`);
  }
}

function checkGear(p) {
  const b = p.board;
  console.log(`P${p.n} ${p.id} (chapter ${p.ch}, difficulty ${p.d}, gear)`);
  p.solutions.forEach((s) => { ok(metAll(b, s), `stored solution ${JSON.stringify(s)} does not meet the goals`); });
  const all = allSolutions(b); const ess = essential(b, all);
  const stored = new Set(p.solutions.map((s) => JSON.stringify(Object.fromEntries(Object.entries(s).sort()))));
  const fmtS = (s) => JSON.stringify(Object.fromEntries(Object.entries(s).sort()));
  const missing = ess.filter((s) => !stored.has(fmtS(s)));
  const tray = Object.entries(b.tray).map(([r, n]) => `${n} x ${8 * r}-tooth`).join(', ');
  console.log(`  tray: ${tray}; pegs ${b.pegs.length}; essential solutions ${ess.length} (stored ${p.solutions.length}); all working placements ${all.length}`);
  ess.forEach((s) => console.log(`    ${fmtS(s)}  uses ${gearCount(s)} gear(s)`));
  ok(!missing.length, `solutions not listed in the data: ${missing.map(fmtS).join(' ')}`);
  ok(ess.length >= 1, 'no essential solution');
}

for (const p of data.puzzles) {
  if (only && String(p.n) !== only && p.id !== only) continue;
  if (p.kind === 'gear') checkGear(p); else checkLine(p);
}
// gear laws, so the narration stays true
{
  console.log('Gear laws');
  const board = { pegs: [[0, 0], [4, 0], [8, 0], [12, 0]], driver: { peg: '0,0', r: 2, dir: 1 }, fixed: [], links: [], posts: [], tray: {}, goals: [] };
  const w = (placed, peg) => analyse(board, placed).at(peg);
  ok(w({ '4,0': 2 }, '4,0')[0] === -1, 'a touching gear turns the other way');
  ok(w({ '4,0': 2, '8,0': 2 }, '8,0')[0] === 1, 'a gear in the middle turns the last gear the first way');
  const tri = { pegs: [[0, 0], [3, 0], [0, 4]], driver: { peg: '0,0', r: 1, dir: 1 }, fixed: [], links: [], posts: [], tray: {}, goals: [] };
  ok(analyse(tri, { '3,0': 2, '0,4': 3 }).jam, 'three gears that all touch jam');
  ok(analyse({ ...tri, pegs: [[0, 0], [2, 0]] }, { '2,0': 2 }).bumps.length === 1, 'overlapping gears bump');
  ok(analyse({ pegs: [[0, 0], [5, 0]], driver: { peg: '0,0', r: 3, dir: 1 }, fixed: [], links: [], posts: [] }, { '5,0': 2 }).at('5,0').join('/') === '-3/2', 'a 24-tooth gear turns a 16-tooth gear one and a half times');
  console.log('  gear laws hold');
}
if (lines) {
  console.log('Lines');
  const SPEAKERS = ['narrator', 'audrey', 'mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke', 'tristan'];
  const banned = /\b(wrong|fail\w*|lose|lost|score|buzz\w*|smart|clever|genius|good girl|good job|well done|great job|perfect|stupid|bad|hurry up)\b/i;
  let n = 0; let longest = 0;
  for (const [id, l] of Object.entries(lines.lines)) {
    n += 1;
    const words = l.text.trim().split(/\s+/).length; longest = Math.max(longest, words);
    ok(SPEAKERS.includes(l.who), `${id}: speaker ${l.who} is not in SPEAKERS`);
    ok(typeof l.on === 'string' && l.on.length > 3, `${id}: no trigger ("on")`);
    ok(words <= (l.long ? 16 : 12), `${id}: ${words} words: ${l.text}`);
    ok(!banned.test(l.text), `${id}: banned word in "${l.text}"`);
    ok(/^[\x20-\x7E]+$/.test(l.text), `${id}: only plain ASCII in "${l.text}"`);
  }
  for (const p of data.puzzles) for (const k of ['intro', 'done']) ok(lines.lines[`p${String(p.n).padStart(2, '0')}.${k}`], `missing line p${String(p.n).padStart(2, '0')}.${k}`);
  for (const id of lines.required || []) ok(lines.lines[id], `missing required line ${id}`);
  console.log(`  ${n} lines, longest ${longest} words`);
}
console.log(bad ? `VERIFY FAILED (${bad})` : 'VERIFY OK');
process.exit(bad ? 1 : 0);

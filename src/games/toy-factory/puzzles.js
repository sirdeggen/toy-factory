// The 19 puzzles (data/puzzles.json is the block of docs/DESIGN.md 4.6) and the helpers the scenes use.
import data from './data/puzzles.json' with { type: 'json' };
import { parse, row as parseRow, show, run, same, solves as solvesCrate } from './machine.js';
import { analyse, metAll, beltStep, pegMap } from './gears.js';

export const PUZZLES = data.puzzles;
export const NIGHTS = [1, 2, 3, 4, 5, 6];
const BY_ID = new Map(PUZZLES.map((p) => [p.id, p]));
export const byId = (id) => BY_ID.get(id) || null;
export const byNumber = (n) => PUZZLES.find((p) => p.n === n) || null;
export const nightOf = (p) => p.ch;
export const puzzlesOfNight = (night) => PUZZLES.filter((p) => p.ch === night);
export const isGear = (p) => p.kind === 'gear';
export const isLine = (p) => p.kind !== 'gear';
export const hasGearbox = (p) => p.kind === 'both';
export const nextPuzzle = (p) => PUZZLES.find((q) => q.n === p.n + 1) || null;
export const lastOfNight = (p) => !nextPuzzle(p) || nextPuzzle(p).ch !== p.ch;

/** The Order of a puzzle: its crates as { row, want } with toys parsed, a bonus crate flagged. */
export function crates(p, { bonus = false } = {}) {
  const list = (p.crates || []).map((c) => ({ ...c }));
  if (bonus && p.bonus) return [{ ...p.bonus, bonus: true }];
  return list;
}
export const crateRows = (c) => ({ row: parseRow(c.row), want: parseRow(c.want) });

/** The gear board of a gear puzzle, or the gear half of the last puzzle. */
export function boardOf(p) {
  if (p.kind === 'gear') return p.board;
  if (p.kind === 'both') return p.gear;
  return null;
}
export function gearSolution(p) {
  if (p.kind === 'gear') return p.solutions[0];
  if (p.kind === 'both') return p.gearSolution;
  return null;
}
export const chestOf = (p) => p.chest || [];
export const looksOf = (p) => p.looks || [];

/** The first toys of a puzzle's row, for its parcel. */
export function parcelRow(p) {
  if (p.parcel) return p.parcel.split(' ');
  return (p.crates?.[0]?.want || 'Hr0-').split(' ').slice(0, 3);
}

/** Result of a pattern on a crate: rows and match. */
export function check(tree, crate, step = 1) {
  const r = run(tree, parseRow(crate.row), { step });
  const want = parseRow(crate.want);
  return { row: r.row, tired: r.tired, ok: same(r.row, want) };
}
export function solvesPuzzle(p, tree, step = 1) {
  return (p.crates || []).every((c) => solvesCrate(tree, { row: parseRow(c.row), want: parseRow(c.want) }, { step }));
}
export { parse, show, analyse, metAll, beltStep, pegMap };

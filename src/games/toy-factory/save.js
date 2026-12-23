// Save and load (DESIGN.md section 8). parseSave never throws: every field is checked on its own, the version
// number is not trusted, and a broken or old payload gives a fresh session (or a migrated shelf).
import { PUZZLES, byId, boardOf } from './puzzles.js';
import { parse, size } from './machine.js';
import { analyse } from './gears.js';
import { WORDS } from './lines.js';
import { WORDS_OF_PUZZLE } from './story.js';

export const SAVE_KEY = 'sparkle-toy-factory';
export const VERSION = 2;
export const SCENES = ['talk', 'line', 'gear', 'load', 'run', 'rest', 'choice', 'ending', 'chip'];
const KINDS = 'HRD', COLOURS = '.rbk';

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const int = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d);
const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
const oneOf = (v, list, d = null) => (list.includes(v) ? v : d);

export function cleanToy(raw) {
  const t = plain(raw);
  if (!t || !KINDS.includes(t.k) || typeof t.k !== 'string' || t.k.length !== 1) return null;
  return { k: t.k, c: COLOURS.includes(t.c) && typeof t.c === 'string' && t.c.length === 1 ? t.c : '.', d: int(t.d, 0, 8, 0), f: t.f ? 1 : 0, m: int(t.m, 0, 2, 0) };
}
const cleanToys = (raw, max) => (Array.isArray(raw) ? raw.map(cleanToy).filter(Boolean).slice(0, max) : []);

const TILE = { paint: (x) => `P${x.v}`, dab: () => 'd', flower: () => 'f', cloth: () => 'c', next: () => 'n', rep: () => 'rep', end: () => 'end', if: () => 'if', stop: () => 'stop' };
function walk(tree, fn) { for (const x of tree) { fn(x); if (x.body) walk(x.body, fn); if (x.yes) { walk(x.yes, fn); walk(x.no, fn); } } }

/** A rail text is kept only if it parses, fits the budget and uses only what the puzzle's chest holds. */
export function cleanRail(puzzle, text, { stops = true } = {}) {
  if (typeof text !== 'string' || text.length > 400 || !puzzle || puzzle.kind === 'gear') return null;
  try {
    const tree = parse(text);
    if (size(tree) > puzzle.budget) return null;
    let ok = true;
    walk(tree, (x) => {
      const code = TILE[x.t](x);
      if (code === 'stop') { if (!stops) ok = false; } else if (!puzzle.chest.includes(code)) ok = false;
      if (x.t === 'rep' && !(x.n >= 2 && x.n <= 8)) ok = false;
      if (x.t === 'if' && x.a && !(puzzle.looks || []).includes(`${x.a}=${x.v}`)) ok = false;
    });
    return ok ? text : null;
  } catch { return null; }
}
export function cleanGears(puzzle, raw) {
  const board = puzzle && boardOf(puzzle);
  const g = plain(raw);
  if (!board || !g) return null;
  const pegs = new Set(board.pegs.map(([x, y]) => `${x},${y}`));
  const placed = {};
  const tray = { ...board.tray };
  for (const [peg, r] of Object.entries(g)) {
    if (!pegs.has(peg) || peg === board.driver.peg || (board.fixed || []).some((f) => f.peg === peg)) return null;
    if (![1, 2, 3].includes(r)) return null;
    if (!(tray[r] > 0)) return null;
    tray[r] -= 1; placed[peg] = r;
  }
  const a = analyse(board, placed);
  return a.valid ? placed : null;
}

export function freshSession() {
  return {
    v: VERSION,
    story: { started: false, done: {}, at: null, cur: null, loaded: [], choice: { spare: null, chip: null, seat: null, seatToy: null }, words: [], ended: false },
    free: { shelf: [], bench: null, patterns: [], garden: null },
    sleigh: { extras: [] },
    set: { voice: true, sound: true },
    note: { oldShelf: false },
  };
}

/** The night is never trusted from the file: it is the night of the first undone puzzle (6 when all are done). */
export function nightOfStory(story) {
  const first = PUZZLES.find((p) => !story.done[p.id]);
  return first ? first.ch : 6;
}
export const firstUndone = (story) => PUZZLES.find((p) => !story.done[p.id]) || null;

function cleanStory(raw) {
  const s = freshSession().story;
  const r = plain(raw);
  if (!r) return s;
  s.started = r.started === true;
  const done = plain(r.done) || {};
  for (const [id, d] of Object.entries(done)) {
    const p = byId(id);
    if (!p) continue;
    const e = plain(d) || {};
    s.done[id] = {
      rail: p.kind === 'gear' ? null : cleanRail(p, e.rail, { stops: false }),
      gears: p.kind === 'gear' || p.kind === 'both' ? cleanGears(p, e.gears) : null,
      ribbon: oneOf(e.ribbon, ['r', 'b', 'g']),
      shown: e.shown === true,
    };
  }
  const cur = plain(r.cur);
  const cp = cur && byId(cur.id);
  if (cp && !s.done[cp.id]) {
    s.cur = { id: cp.id, rail: cleanRail(cp, cur.rail) ?? '', gears: cleanGears(cp, cur.gears) ?? {}, hint: int(cur.hint, 0, 3, 0), hand: cur.hand === true, crate: int(cur.crate, 0, Math.max(0, (cp.crates || []).length - 1), 0) };
  }
  s.loaded = Array.isArray(r.loaded) ? [...new Set(r.loaded.filter((id) => byId(id) && s.done[id]))] : [];
  const c = plain(r.choice) || {};
  s.choice = { spare: oneOf(c.spare, ['kept', 'gave']), chip: oneOf(c.chip, ['mended', 'sent']), seat: oneOf(c.seat, ['toy', 'none']), seatToy: cleanToy(c.seatToy) };
  if (s.choice.seat === 'toy' && !s.choice.seatToy) s.choice.seat = null;
  s.words = Array.isArray(r.words) ? [...new Set(r.words.filter((w) => WORDS.includes(w)))] : [];
  // a word is written down with the puzzle that teaches it (older saves lost some when she pressed Next quickly)
  for (const p of PUZZLES) if (s.done[p.id]) for (const w of WORDS_OF_PUZZLE[p.n] || []) if (!s.words.includes(w)) s.words.push(w);
  s.ended = r.ended === true && s.choice.seat !== null;
  const at = plain(r.at);
  if (at && SCENES.includes(at.scene)) {
    const p = at.puzzle ? byId(at.puzzle) : null;
    const ok = !(at.scene === 'line' || at.scene === 'gear') || (p && (at.scene === 'gear') === (p.kind === 'gear'));
    if (ok) s.at = { scene: at.scene, night: nightOfStory(s), beat: int(at.beat, 0, 40, 0), puzzle: p ? p.id : null, key: str(at.key, 24) || null };
  }
  if (!s.at && s.started) {
    const p = s.cur ? byId(s.cur.id) : null;
    s.at = p ? { scene: p.kind === 'gear' ? 'gear' : 'line', night: p.ch, beat: 0, puzzle: p.id, key: null } : { scene: 'talk', night: nightOfStory(s), beat: 0, puzzle: null, key: `open${nightOfStory(s)}` };
  }
  if (s.at) s.at.night = nightOfStory(s);
  return s;
}

const cleanPattern = (raw) => {
  const r = plain(raw);
  if (!r || typeof r.rail !== 'string' || typeof r.row !== 'string' || r.rail.length > 300 || r.row.length > 80) return null;
  try {
    const tree = parse(r.rail);
    const toys = r.row.trim().split(/\s+/);
    if (size(tree) > 24 || toys.length < 1 || toys.length > 10 || !toys.every((t) => /^[HRD][.rbk][0-8][f-]$/.test(t))) return null;
    return { rail: r.rail, row: r.row.trim() };
  } catch { return null; }
};
function cleanGarden(raw) {
  const g = plain(raw);
  if (!g) return null;
  const gears = {};
  for (const [peg, r] of Object.entries(plain(g.gears) || {})) if (/^\d{1,2},\d{1,2}$/.test(peg) && [1, 2, 3].includes(r) && Object.keys(gears).length < 40) gears[peg] = r;
  const links = (Array.isArray(g.links) ? g.links : []).filter((l) => Array.isArray(l) && l.length === 2 && l.every((p) => typeof p === 'string' && /^\d{1,2},\d{1,2}$/.test(p))).slice(0, 12);
  return { gears, links, flip: g.flip === true };
}

export function parseSave(raw) {
  const fresh = freshSession();
  let data;
  try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return fresh; }
  const d = plain(data);
  if (!d) return fresh;
  if (plain(d.story)) {
    const free = plain(d.free) || {};
    const set = plain(d.set) || {};
    return {
      v: VERSION,
      story: cleanStory(d.story),
      free: { shelf: cleanToys(free.shelf, 12), bench: cleanToy(free.bench), patterns: (Array.isArray(free.patterns) ? free.patterns : []).map(cleanPattern).filter(Boolean).slice(0, 6), garden: cleanGarden(free.garden) },
      sleigh: { extras: (Array.isArray(plain(d.sleigh)?.extras) ? d.sleigh.extras : []).map((e) => { const toy = cleanToy(plain(e)?.toy); return toy ? { hook: int(e.hook, 0, 3, 0), toy } : null; }).filter(Boolean).slice(0, 4) },
      set: { voice: set.voice !== false, sound: set.sound !== false },
      note: { oldShelf: plain(d.note)?.oldShelf === true },
    };
  }
  return migrate(d);
}

const V1_TOYS = { car: { k: 'H', c: 'b', d: 2, f: 0, m: 0 }, boat: { k: 'R', c: 'r', d: 0, f: 1, m: 0 }, duck: { k: 'R', c: '.', d: 3, f: 0, m: 0 }, blocks: { k: 'D', c: 'k', d: 5, f: 0, m: 0 }, doll: { k: 'D', c: 'r', d: 0, f: 1, m: 0 }, top: { k: 'H', c: 'k', d: 4, f: 1, m: 0 } };
/** A v1 (shop game) payload keeps only what she sold, as a shelf of up to six toys. Everything else is dropped. */
export function migrate(old) {
  const s = freshSession();
  const progress = plain(old?.progress) || plain(old) || {};
  const sold = plain(progress.sold) || plain(old?.sold);
  if (!sold) return s;
  for (const [kind, toy] of Object.entries(V1_TOYS)) {
    if (typeof sold[kind] === 'number' && sold[kind] >= 1 && s.free.shelf.length < 6) s.free.shelf.push({ ...toy });
  }
  s.note.oldShelf = s.free.shelf.length > 0;
  return s;
}

export function loadSession(storage = globalThis.localStorage) {
  let raw = null;
  try { raw = storage?.getItem(SAVE_KEY) ?? null; } catch { raw = null; }
  return raw ? parseSave(raw) : freshSession();
}
export function saveSession(doc, storage = globalThis.localStorage) {
  try { storage?.setItem(SAVE_KEY, JSON.stringify(doc)); return true; } catch { return false; }
}
export function hasSave(doc) { return !!doc.story.started; }

/** New game: a fresh story and sleigh; the free play shelf, bench toy, patterns, garden and the settings stay. */
export function newGame(doc) {
  const f = freshSession();
  return { ...f, free: doc.free, set: doc.set };
}

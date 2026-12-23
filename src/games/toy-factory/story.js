// The story flow (DESIGN.md 2): pure functions over the saved story. Nothing here starts a night by itself.
import { PUZZLES, byId, nextPuzzle, lastOfNight, puzzlesOfNight, byNumber } from './puzzles.js';
import { LINES, WORDS } from './lines.js';

const b = (line, pic, who = [], extra = {}) => ({ line, pic, who, ...extra });
export const CHILD = { 1: 'mia', 2: 'luke', 3: 'olivia', 4: 'hugh', 5: 'bella', 6: 'tristan' };

const TALKS = {
  prologue: [b('pr.1', 'pr1'), b('pr.2', 'pr2'), b('pr.3', 'pr3'), b('pr.4', 'pr4'), b('pr.5', 'pr5')],
  open1: [b('c1.1', 'open1', ['ylva']), b('c1.2', 'open1', ['ylva']), b('c1.3', 'open1', ['ylva', 'tott'], { word: 'tomte' }), b('c1.4', 'open1', ['ylva', 'tott']), b('c1.5', 'letter', ['mia']), b('c1.6', 'open1', ['ylva', 'tott'])],
  open2: [b('c2.1', 'open2', ['tott']), b('c2.2', 'open2', ['ylva']), b('c2.3', 'open2', ['tott']), b('c2.4', 'letter', ['luke'])],
  open3: [b('c3.1', 'open3', ['ylva']), b('c3.2', 'letter', ['olivia']), b('c3.3', 'open3', ['tott']), b('c3.4', 'open3', ['tott'])],
  open4: [b('c4.1', 'open4', ['ylva']), b('c4.2', 'letter', ['hugh']), b('c4.3', 'open4', ['tott']), b('c4.4', 'open4', ['tott'])],
  open5: [b('c5.1', 'open5', ['ylva']), b('c5.2', 'letter', ['bella']), b('c5.3', 'open5', ['ylva']), b('c5.4', 'open5', ['tott'])],
  open6: [b('c6.1', 'open6', ['ylva']), b('c6.2', 'letter', ['tristan']), b('c6.3', 'open6', ['ylva']), b('c6.3b', 'open6', ['ylva']), b('c6.4', 'open6', ['tott'])],
  ending: [b('end.1', 'end1', ['tott']), b('end.2', 'end1', ['tott'], { word: 'aurora' }), b('end.3', 'end2', ['mommy', 'daddy']), b('end.4', 'end2', ['mommy', 'daddy']), b('end.5', 'end3', ['mia']), b('end.spare', 'end3', ['mia'], { when: (S) => S.choice.spare === 'gave' }), b('end.6', 'end3', ['luke']), b('end.7', 'end3', ['olivia']), b('end.seat', 'end3', ['tristan'], { when: (S) => S.choice.seat === 'toy' }), b('end.8', 'end3', ['hugh', 'bella', 'tristan']), b('end.9', 'end4', ['ylva', 'tott']), b('end.10', 'end4', ['ylva', 'tott']), b('end.11', 'end5')],
};

/** The beats of a talk key, with conditional beats resolved against the story. */
export function beatsOf(key, story) {
  return (TALKS[key] || []).filter((x) => !x.when || x.when(story));
}
export const talkKeys = () => Object.keys(TALKS);
export const openKey = (night) => `open${night}`;
export const talkExists = (key) => !!TALKS[key];

/** What follows the last beat of a talk. */
export function afterTalk(key, story) {
  if (key === 'prologue') return { scene: 'talk', key: 'open1' };
  if (key === 'ending') return { scene: 'rest', night: 6 };
  const night = Number(key.slice(4));
  const first = puzzlesOfNight(night).find((p) => !story.done[p.id]) || puzzlesOfNight(night)[0];
  return { scene: first.kind === 'gear' ? 'gear' : 'line', puzzle: first.id };
}

/** Where Next goes after a puzzle is solved. */
export function afterSolve(story, puzzle) {
  if (!lastOfNight(puzzle)) {
    const n = nextPuzzle(puzzle);
    return { scene: n.kind === 'gear' ? 'gear' : 'line', puzzle: n.id };
  }
  const night = puzzle.ch;
  if (night === 2 || night === 5) return { scene: 'run', night };
  if (night === 4 && !story.choice.chip) return { scene: 'choice', kind: 'chip', night };
  return { scene: 'load', night };
}
/** After the run scene of night 2 or 5. */
export const afterRun = (story, night) => (night === 2 && !story.choice.spare ? { scene: 'choice', kind: 'spare', night } : { scene: 'load', night });
/** After a choice. */
export function afterChoice(kind, story, night) {
  if (kind === 'chip') return story.choice.chip === 'mended' && !story.mendedDone ? { scene: 'chip', night } : { scene: 'load', night };
  if (kind === 'seat') return { scene: 'talk', key: 'ending' };
  return { scene: 'load', night };
}
/** After the last parcel of a night is aboard (and the line load.done was heard). */
export function afterLoad(story, night) {
  if (night === 6) return story.choice.seat ? { scene: 'talk', key: 'ending' } : { scene: 'choice', kind: 'seat', night };
  return { scene: 'rest', night };
}
export const nextNightTalk = (night) => (night >= 6 ? null : { scene: 'talk', key: openKey(night + 1) });

/** The puzzles of a night that are solved but not yet on the sleigh. */
export const unloaded = (story, night) => puzzlesOfNight(night).filter((p) => story.done[p.id] && !story.loaded.includes(p.id));
export const nightComplete = (story, night) => puzzlesOfNight(night).every((p) => story.done[p.id]);
export const nightsDone = (story) => [1, 2, 3, 4, 5, 6].filter((n) => nightComplete(story, n) && puzzlesOfNight(n).every((p) => story.loaded.includes(p.id)));

/**
 * Where Continue goes, from the saved story alone (pure): a { scene, ...params } destination for app.go.
 * Free play never moves the story, so the hub is only ever the target of a finished story.
 */
export function resumeTarget(story) {
  const at = story.at;
  if (!at) return { scene: 'talk', key: 'prologue' };
  if (story.ended || at.scene === 'ending') return { scene: 'hub' };
  const night = Math.max(1, lastNightDone(story) || at.night || 1);
  if (at.scene === 'line' || at.scene === 'gear') return { scene: at.scene, puzzle: at.puzzle };
  if (at.scene === 'talk') return { scene: 'talk', key: at.key && talkExists(at.key) ? at.key : openKey(at.night || 1), beat: at.beat };
  if (at.scene === 'choice') {
    // a choice that is already made is never offered twice (she may have left during the pause after it)
    const kind = at.key || 'spare';
    return story.choice[kind] ? afterChoice(kind, story, night) : { scene: 'choice', night, kind };
  }
  if (at.scene === 'rest' && !lastNightDone(story)) return { scene: 'talk', key: openKey(at.night || 1) };
  if (at.scene === 'chip') return { scene: 'chip', night: 4 };
  return { scene: at.scene, night };
}

/** The last night whose puzzles are all solved (0 when none). */
export const lastNightDone = (story) => [1, 2, 3, 4, 5, 6].filter((n) => nightComplete(story, n)).pop() || 0;

/** The soft pause: after about three nights in one sitting, once. */
export function shouldPause(sitting) { return sitting.nights >= 3 && !sitting.paused; }

export function earnWord(story, word) {
  if (!WORDS.includes(word) || story.words.includes(word)) return false;
  story.words.push(word);
  return true;
}
/** The word seals puzzle number n earns at its first match. */
export const WORDS_OF_PUZZLE = { 1: ['attribute'], 3: ['sequence'], 4: ['gear'], 5: ['idler'], 7: ['loop'], 9: ['bug'], 10: ['nested'], 11: ['if'], 14: ['ratio'], 16: ['chain'] };

/** Text under Continue on the title: where Continue will take her, in a few plain words. */
export function continueLabel(story) {
  if (story.ended) return 'The story so far';
  const t = resumeTarget(story);
  const night = t.night || nightOf(story);
  switch (t.scene) {
    case 'line': case 'gear': return `Night ${byId(t.puzzle)?.ch || night}: ${byId(t.puzzle)?.title || 'the machine'}`;
    case 'talk': return t.key === 'prologue' ? 'The story begins' : t.key === 'ending' ? 'Midwinter Eve' : `Night ${night}: the opening`;
    case 'load': return `Night ${night}: loading the sleigh`;
    case 'run': return `Night ${night}: the line runs`;
    case 'rest': return `Night ${night}: a rest`;
    case 'choice': return { chip: 'A chipped horse', seat: 'The last seat' }[t.kind] || 'The spare horse';
    case 'chip': return 'Mending the horse';
    case 'hub': return 'The workshop';
    default: return `Night ${night}`;
  }
}
const nightOf = (story) => (PUZZLES.find((p) => !story.done[p.id])?.ch ?? 6);
export { LINES, byNumber };

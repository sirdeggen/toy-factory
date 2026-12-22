// window.__sparkleTest (DESIGN.md 9.4): a read-only window for the play script. No setters, no clicks; positions are the
// centre of the visible control in client pixels, or null when it is not on screen.
import { centre } from './ui/dom.js';
import { byId, PUZZLES } from './puzzles.js';
import { reducedMotion } from './art/bake.js';

export function installHook(app) {
  const q = (sel) => centre(app.root.querySelector(`${sel}:not([hidden])`));
  const hook = {
    state() {
      const S = app.S, st = S.story;
      const sc = app.scene?.state?.() || {};
      const puzzle = sc.puzzleId ?? app.params?.puzzle ?? null;
      return {
        screen: (app.scene?.state?.().screen) || app.screen, night: app.screen === 'title' ? null : (puzzle ? byId(puzzle)?.ch : app.params?.night ?? app.night()), puzzleId: puzzle, beat: sc.beat ?? null,
        line: app.line?.id || null, rail: '', railCount: 0, budget: 0, selected: null, row: null, want: null, crate: 0, crates: 0, gears: null, tray: null, goals: null, step: 1,
        matched: false, solved: false, busy: !!(app.busy || sc.busy), hint: 0, done: PUZZLES.filter((p) => st.done[p.id]).map((p) => p.id), parcels: null,
        hasSave: !!st.started, canContinue: !!st.started, started: !!st.started, ended: !!st.ended,
        voiceOn: S.set.voice, soundOn: S.set.sound, reduced: reducedMotion(),
        ...sc,
        busy: !!(app.busy || sc.busy),
      };
    },
    solution(i = 0) { const p = byId(app.scene?.state?.().puzzleId || app.params?.puzzle); return p ? (p.kind === 'gear' ? p.solutions[i] : p.kind === 'both' && app.screen === 'gear' ? p.gearSolution : p.solutions[i]) : null; },
    button(name) { return q(`[data-btn="${name}"]`); },
    tilePoint(code) { return app.scene?.tile?.(code) ?? null; },
    slotPoint(i) { return app.scene?.slot?.(i) ?? null; },
    pegPoint(id) { return app.scene?.peg?.(id) ?? null; },
    trayPoint(size) { return app.scene?.tray?.(size) ?? null; },
    toyPoint(i) { return app.scene?.toy?.(i) ?? null; },
    // beyond the minimum of 9.4: what the line and gear scenes need for frames, beads, looks and parcels
    carets() { return app.scene?.caretList?.() ?? []; },
    frames() { return app.scene?.frames?.() ?? []; },
    rodPoint(pathKey, n) { return app.scene?.rod?.(pathKey, n) ?? null; },
    swatchPoint(look) { return app.scene?.swatch?.(look) ?? null; },
    parcelPoint(i) { return app.scene?.parcel?.(i) ?? null; },
    point(sel) { return q(sel); },
  };
  window.__sparkleTest = hook;
  return hook;
}

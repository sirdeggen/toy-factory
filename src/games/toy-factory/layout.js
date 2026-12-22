// Sizes shared by the tests and the scenes (DESIGN.md 3.8, 6.9). The pictures flex; the controls keep their pixel size.
export const MIN_TAP = 64;
export const MAIN_TAP = 84;
export const HUD = 72;
export const IPAD_VIEWS = [
  [1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }],
  [768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }],
  [1024, 768, { top: 24, right: 0, bottom: 21, left: 0 }],
  [768, 1024, { top: 47, right: 0, bottom: 34, left: 0 }],
  [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1133, 744, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1024, 1366, { top: 24, right: 0, bottom: 20, left: 0 }],
];
export const PHONE_VIEWS = [[390, 844, { top: 47, right: 0, bottom: 34, left: 0 }], [844, 390, { top: 0, right: 47, bottom: 21, left: 47 }]];

// minimum heights of the Line scene's stacked parts (6.9 squeeze order)
export const LINE_MIN = { hud: 84, window: 260, strip: 40, rail: 96, chest: 164, gap: 8 };
export const LINE_WANT = { hud: 92, window: 308, strip: 46, rail: 100, chest: 174, gap: 6 };

/** Heights of the Line scene's parts in a viewport; the window gives up height first, then the strip, then the rail. */
export function lineStack(W, H, ins = { top: 0, bottom: 0 }, { portrait = W < H } = {}) {
  const avail = H - ins.top - ins.bottom;
  const hud = LINE_WANT.hud;
  const bottomRow = portrait ? 84 + 8 : 0;
  const gaps = LINE_WANT.gap * 4;
  let { strip, rail, chest } = LINE_WANT;
  chest += bottomRow;
  const window = avail - hud - strip - rail - chest - gaps;
  const out = { hud, window, strip, rail, chest, gaps, avail };
  if (window >= LINE_MIN.window) return out;
  // squeeze: strip, then rail
  let short = LINE_MIN.window - window;
  const s = Math.min(short, strip - LINE_MIN.strip); strip -= s; short -= s;
  const r = Math.min(short, rail - LINE_MIN.rail); rail -= r; short -= r;
  return { ...out, strip, rail, window: avail - hud - strip - rail - chest - gaps, short };
}
export const fitsLine = (W, H, ins) => { const s = lineStack(W, H, ins); return s.window >= LINE_MIN.window - 0.01 && s.strip >= LINE_MIN.strip; };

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

// ---------------------------------------------------------------------------------------------- window shapes
// Controls and words belong to the window; only the scenery belongs to the picture. A phone on its side (landscape and
// no taller than 430 px) gets its own compact layout in compact.css (the same test as its media query); 56 px taps are
// allowed there, 60 px everywhere else.
export const COMPACT_MAX_H = 430;
export const isCompact = (W, H) => W > H && H <= COMPACT_MAX_H;
export const minHit = (W, H) => (isCompact(W, H) ? 56 : 60);
/** The ten window shapes the game is built and checked for. */
export const SHAPES = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
export const SHAPE_INSETS = { 390: { top: 47, right: 0, bottom: 34, left: 0 }, 844: { top: 0, right: 47, bottom: 21, left: 47 } };

/**
 * The chest of a phone on its side is a panel at the right edge: tiles in as few columns as the height allows.
 * n tiles, availH the height of the window, tile and gap in px. Returns { cols, rows, w } (w is the panel's width).
 */
export function chestGrid(n, availH, { tw = 56, th = 60, gap = 4, pad = 6 } = {}) {
  const rows = Math.max(1, Math.floor((availH - 2 * pad + gap) / (th + gap)));
  const cols = Math.max(1, Math.ceil(n / rows));
  return { cols, rows, w: cols * tw + (cols - 1) * gap + 2 * pad };
}

/** The HUD of a phone on its side is one column of n buttons: its height with 4 px gaps and 4 px edges (insets included). */
export const hudColumnHeight = (n, hit = 56, gap = 4, edge = 4) => 2 * edge + n * hit + (n - 1) * gap;
/** The most buttons any scene puts in the HUD: Home, Hint or Back or Story, Read again, Voice, Sound. */
export const HUD_MAX = 5;

// ---------------------------------------------------------------------------------------------- the gear board
/** The pegs of the Gear Garden: a lattice of four, and a row of pegs between them along the top and the bottom edge. */
export function gardenPegs() {
  const pegs = []; for (let y = 3; y <= 15; y += 4) for (let x = 3; x <= 19; x += 4) pegs.push([x, y]);
  for (const e of [[5, 1], [9, 1], [13, 1], [17, 1], [5, 17], [9, 17], [13, 17], [17, 17]]) pegs.push(e);
  return pegs;
}
/** The shortest distance between two pegs, in board units. */
export function minPegDistance(pegs) {
  let m = Infinity;
  for (let i = 0; i < pegs.length; i += 1) for (let j = i + 1; j < pegs.length; j += 1) m = Math.min(m, Math.hypot(pegs[i][0] - pegs[j][0], pegs[i][1] - pegs[j][1]));
  return m;
}
/**
 * How big a unit of the board is on a plate of W x H px. A peg is a control: its round button must be `hit` px or more
 * and clear of the next one, so a unit is never smaller than hit / (the shortest peg distance). The margins around the
 * pegs (where the big gears hang over) give way before the pegs do; a board that still does not fit is scrolled.
 * rot: the board is turned on a tall window. Returns { u, margin, pad, w, h, pan } (w, h: the board's size in px).
 */
export function gearScale(pegs, W, H, { rot = false, hit = 60 } = {}) {
  const xs = pegs.map((p) => p[0]), ys = pegs.map((p) => p[1]);
  const ex = Math.max(...xs) - Math.min(...xs), ey = Math.max(...ys) - Math.min(...ys);
  const [bw, bh] = rot ? [ey, ex] : [ex, ey];
  const need = hit / minPegDistance(pegs);
  const at = (margin, pad) => ({ margin, pad, u: Math.max(8, Math.min((W - pad) / (bw + margin), (H - pad) / (bh + margin))) });
  let s = at(6, 32);
  for (const [m, p] of [[5, 24], [4.5, 16], [4, 12], [3.5, 8]]) { if (s.u >= need) break; s = at(m, p); }
  const pan = s.u < need; const u = Math.max(s.u, need);
  return { u, margin: s.margin, pad: s.pad, w: Math.max(W, Math.ceil(bw * u + s.margin * u + s.pad)), h: Math.max(H, Math.ceil(bh * u + s.margin * u + s.pad)), pan, bw, bh };
}
/** The size of a peg's round button: 64 px when there is room, never more than the pitch, never less than `hit`. */
export const pegButton = (u, minD, hit = 60) => Math.max(hit, Math.min(64, Math.floor(u * minD)));

/** What the gear scene gives its plate. These numbers are the CSS's (compact.css and game.css) and must be kept equal. */
export const GEAR = { compactSide: 200, phoneSide: 262, strip: 60, phoneStrip: 90, hudw: 70, edge: 8, hudTop: 88 };
/**
 * The size of the gear plate in a window of W x H with these insets, as the scene lays it out (compact.css, game.css).
 * A phone on its side: a column of 200 px at the right, the line along the foot, the HUD column. A phone upright:
 * the whole width, over the tray row and the goal row. Wider windows: the plate takes what the 284 px side column leaves.
 */
export function gearPlate(W, H, ins = {}) {
  const t = ins.top || 0, r = ins.right || 0, b = ins.bottom || 0, l = ins.left || 0;
  if (isCompact(W, H)) return { w: W - (GEAR.hudw + r) - (GEAR.edge + l) - 8 - GEAR.compactSide, h: H - 8 - t - b - GEAR.strip - 5 };
  if (H > W) return { w: W - l - r - (W <= 600 ? 24 : 24), h: H - t - b - GEAR.hudTop - (W <= 600 ? GEAR.phoneStrip : 82) - (W <= 600 ? GEAR.phoneSide : 330) - 10 };
  return { w: W - l - r - 12 - 6 - 284 - 12, h: H - t - b - GEAR.hudTop - (W >= 900 && W / H >= 1.1 ? 12 : 82) };
}

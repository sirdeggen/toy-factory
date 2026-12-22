import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { PAL, TEXT_PAIRS, contrast, cssVars } from '../src/games/toy-factory/art/palette.js';
import { toySvg, gearSvg, defs } from '../src/games/toy-factory/art/svg.js';
import { tileIcon, swatchSvg } from '../src/games/toy-factory/art/tiles.js';
import { tottSvg, audreySvg, ylvaSvg, personSvg } from '../src/games/toy-factory/art/people.js';
import { sleighSvg, parcelSvg } from '../src/games/toy-factory/art/sleigh.js';

const balanced = (svg) => { const open = (svg.match(/<(svg|g|defs|linearGradient|radialGradient|pattern)(\s[^>]*?)?(?<!\/)>/g) || []).length; const close = (svg.match(/<\/(svg|g|defs|linearGradient|radialGradient|pattern)>/g) || []).length; return open === close; };
const ids = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

test('every text pair in the palette has contrast of at least 4.5', () => {
  for (const [a, b] of TEXT_PAIRS) assert.ok(contrast(PAL[a], PAL[b]) >= 4.5, `${a} on ${b}: ${contrast(PAL[a], PAL[b]).toFixed(2)}`);
});
test('the stylesheet carries the same palette values as the code', () => {
  const css = readFileSync(new URL('../src/games/toy-factory/game.css', import.meta.url), 'utf8');
  for (const decl of cssVars().split(';').map((d) => d.trim()).filter(Boolean)) assert.ok(css.includes(decl.replace(': ', ': ')), decl);
});
test('toySvg draws exactly d dot circles for each kind', () => {
  for (const k of 'HRD') for (const d of [0, 1, 3, 8]) {
    const base = (toySvg({ k, c: '.', d: 0, f: 0 }).match(/<circle/g) || []).length;
    const with_ = (toySvg({ k, c: '.', d, f: 0 }).match(/<circle/g) || []).length;
    assert.equal((with_ - base) / 2, d, `${k}${d}`);
  }
});
test('gearSvg(n) has n teeth', () => {
  for (const n of [8, 16, 24]) { const m = /<path d="(M[^"]+)" fill="#0E0B0F"/.exec(gearSvg(n, 50)); assert.ok(m); assert.equal((m[1].match(/L/g) || []).length + 1, n * 4); }
});
test('generators return balanced SVG', () => {
  const pieces = [toySvg({ k: 'H', c: 'r', d: 2, f: 1 }), toySvg({ k: 'R', c: 'b', d: 0, f: 0 }, 80, { ghost: true }), toySvg({ k: 'D', c: 'k', d: 5, f: 1 }, 80, { chipped: true, want: { k: 'D', c: 'r', d: 7, f: 1 } }), `<svg>${gearSvg(16, 40)}</svg>`, tileIcon('Pr'), swatchSvg('c=r'), swatchSvg('k=H'), tottSvg(100), audreySvg(100), ylvaSvg(100), personSvg('mia', 100), personSvg('tristan', 100), sleighSvg([{ id: 'a', night: 1, num: 1, ribbon: 'r', toy: 'Hr0-' }]), `<svg>${parcelSvg(1, 'b', 'Rr0f')}</svg>`];
  for (const p of pieces) assert.ok(balanced(p), p.slice(0, 80));
});
test('the shared definitions have unique ids', () => {
  const list = ids(defs()); assert.equal(new Set(list).size, list.length);
});
test('fonts, licences and the service worker paths exist', () => {
  const dir = new URL('../public/fonts/', import.meta.url);
  for (const f of ['berkshire-swash-latin-400-normal.woff2', 'andika-latin-400-normal.woff2', 'andika-latin-700-normal.woff2', 'OFL-berkshire-swash.txt', 'OFL-andika.txt']) assert.ok(existsSync(new URL(f, dir)), f);
  assert.ok(!readdirSync(dir).some((f) => /fredoka/i.test(f)));
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const required = sw.slice(sw.indexOf('const REQUIRED'), sw.indexOf('];', sw.indexOf('const REQUIRED')));
  for (const m of required.matchAll(/'(\/[^']+)'/g)) { const path = m[1]; if (path === '/' || path === '/index.html') continue; assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), path); }
});

// The palette (DESIGN.md 6.1). One frozen object for code, the same values as CSS custom properties for the stylesheet.
export const PAL = Object.freeze({
  ink: '#0E0B0F', lacq: '#1A141C', lacqHi: '#2C2230',
  red: '#8E1B1F', redHi: '#C23A34', redLo: '#5C0F14',
  cream: '#F4EBD9', sky: '#7FB4D6', skyLo: '#4C86B3', skyHi: '#BFE0F0',
  gold: '#E2B04A', goldHi: '#F6D77A', goldLo: '#9A6A1E',
  night: '#0A1428', nightHi: '#16305A', pine: '#0F2A2A', pineHi: '#1F4A48', snow: '#DDE8F2',
  aurG: '#5CE6B0', aurV: '#9B7BE8', aurR: '#E86BA8', skin: '#F2D0B1',
});
export const TOY_FILL = Object.freeze({ '.': ['#E2C28F', '#C9A36B', '#9A7440'], r: ['#C23A34', '#8E1B1F', '#5C0F14'], b: ['#78B4DE', '#3F7FB3', '#245482'], k: ['#5A4A66', '#24192A', '#0A070C'] });
export const AURORA = Object.freeze([['#0E7A6A', '#6BF0BE'], ['#4A2F9A', '#B7A0FF'], ['#9A2F6E', '#FF9CC8']]);

const kebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
export const cssVars = () => Object.entries(PAL).map(([k, v]) => `--${kebab(k)}: ${v};`).join(' ');

/** Text pairs whose contrast the art test checks (foreground, background). */
export const TEXT_PAIRS = Object.freeze([['cream', 'lacq'], ['cream', 'ink'], ['goldHi', 'red'], ['goldHi', 'redLo'], ['cream', 'red'], ['ink', 'gold'], ['ink', 'goldHi']]);
const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
export function contrast(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

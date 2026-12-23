// The gear plate: a glossy black lacquer panel with a red painted border, a gold inlay, rosemaling in the corners,
// a painted gold mid-line, and a dim framed view of the aurora behind the pegs (DESIGN.md 6.9 item 7).
import { PAL as C } from './palette.js';
import { rosette, cScroll } from './svg.js';

const rnd = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

function corner(cx, cy, sx, sy, k) {
  const flower = rosette(0, 0, 17 * k, C.cream, C.sky, C.redHi);
  const scroll = (x, y, rot, r) => `<g stroke="${C.ink}" stroke-width="1.2">${cScroll(x * k, y * k, r * k, rot, 7 * k, C.sky)}</g>`;
  const leaf = (x, y, rot) => `<ellipse cx="${x * k}" cy="${y * k}" rx="${9 * k}" ry="${3.6 * k}" transform="rotate(${rot} ${x * k} ${y * k})" fill="${C.skyLo}" stroke="${C.ink}" stroke-width="1.4"/>`;
  return `<g transform="translate(${cx} ${cy}) scale(${sx} ${sy})">${leaf(30, 5, 10)}${leaf(5, 30, 80)}${scroll(34, 14, 190, 10)}${scroll(14, 34, 100, 10)}${flower}<circle cx="${30 * k}" cy="${30 * k}" r="${2.6 * k}" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="1.2"/></g>`;
}

export function plateSvg(W, H) {
  const k = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 520));
  const pad = 6; const iw = W - pad * 2, ih = H - pad * 2;
  const rx = 18;
  // the arched view
  const aw = Math.min(W * 0.46, 420), ah = Math.min(H * 0.78, aw * 1.25); const ax = (W - aw) / 2, ay = Math.max(34 * k, (H - ah) * 0.34);
  const arch = `M${ax} ${ay + ah} V${ay + aw / 2} A${aw / 2} ${aw / 2} 0 0 1 ${ax + aw} ${ay + aw / 2} V${ay + ah}Z`;
  const r = rnd(7);
  const stars = Array.from({ length: 26 }, () => `<circle cx="${(ax + r() * aw).toFixed(1)}" cy="${(ay + r() * ah * 0.6).toFixed(1)}" r="${(0.7 + r() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`).join('');
  // aurora curtains: wavy bands made of many vertical streaks, so they read as hanging light, not flat ribbons
  const curtain = (y0, amp, col, op, seed, n = 46) => { const q = rnd(seed); let o = ''; for (let i = 0; i < n; i += 1) { const t = i / (n - 1); const x = ax + t * aw; const y = y0 + Math.sin(t * 5.4 + seed) * amp + Math.sin(t * 11 + seed * 2) * amp * 0.3; const len = ah * (0.16 + q() * 0.14); o += `<rect x="${(x - 2.4).toFixed(1)}" y="${y.toFixed(1)}" width="4.8" height="${len.toFixed(1)}" fill="url(#gp-${col})" opacity="${(op * (0.5 + q() * 0.5)).toFixed(2)}"/>`; } return o; };
  const pines = Array.from({ length: 9 }, (_, i) => { const px = ax + (i + 0.5) * aw / 9 + (r() - 0.5) * 12, ph = ah * (0.13 + r() * 0.1), pb = ay + ah - ah * 0.06; return `<path d="M${px - ph * 0.3} ${pb} L${px} ${pb - ph} L${px + ph * 0.3} ${pb}Z" fill="${C.pine}"/>`; }).join('');
  const view = `<clipPath id="gp-clip"><path d="${arch}"/></clipPath>
    <g clip-path="url(#gp-clip)"><rect x="${ax}" y="${ay}" width="${aw}" height="${ah}" fill="url(#gp-sky)"/>${stars}${curtain(ay + ah * 0.22, ah * 0.05, 'g', 0.42, 3)}${curtain(ay + ah * 0.32, ah * 0.045, 'v', 0.3, 9)}${curtain(ay + ah * 0.14, ah * 0.04, 'r', 0.2, 5)}
    <rect x="${ax}" y="${ay + ah * 0.9}" width="${aw}" height="${ah * 0.1}" fill="${C.snow}" opacity=".28"/>${pines}</g>
    <path d="${arch}" fill="none" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/><path d="${arch}" fill="none" stroke="url(#g-gold)" stroke-width="4.4" stroke-linejoin="round"/>
    <path d="M${ax + aw / 2} ${ay} V${ay + ah} M${ax} ${ay + ah * 0.58} H${ax + aw}" stroke="${C.ink}" stroke-width="6" opacity=".6"/><path d="M${ax + aw / 2} ${ay} V${ay + ah} M${ax} ${ay + ah * 0.58} H${ax + aw}" stroke="${C.gold}" stroke-width="2.4" opacity=".6"/>`;
  const midY = H / 2;
  const dots = Array.from({ length: Math.max(0, Math.floor((W - 160 * k) / 22)) }, (_, i) => `<circle cx="${(80 * k + i * 22).toFixed(1)}" cy="${midY}" r="2.2" fill="${C.goldHi}"/>`).join('');
  return `<defs>
    <radialGradient id="gp-lacq" cx=".5" cy=".38" r=".85"><stop offset="0" stop-color="#3a78b4"/><stop offset=".62" stop-color="#245089"/><stop offset="1" stop-color="#14305a"/></radialGradient>
    <linearGradient id="gp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b1c"/><stop offset=".6" stop-color="#14305a"/><stop offset="1" stop-color="#2a4f86"/></linearGradient>
    ${[['g', '#5CE6B0', '#0E7A6A'], ['v', '#B7A0FF', '#4A2F9A'], ['r', '#FF9CC8', '#9A2F6E']].map(([id, a, b]) => `<linearGradient id="gp-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient>`).join('')}
    <linearGradient id="gp-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".42" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".15"/><stop offset=".58" stop-color="#fff" stop-opacity=".0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <pattern id="gp-grain" width="140" height="6" patternUnits="userSpaceOnUse"><path d="M0 1.5 H140 M0 4.5 H140" stroke="#fff" stroke-opacity=".022" stroke-width="1"/><path d="M12 3 q30 -2.4 60 0 t70 0" stroke="#000" stroke-opacity=".2" stroke-width=".8" fill="none"/></pattern>
  </defs>
  <rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="${rx}" fill="url(#gp-lacq)"/><rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="${rx}" fill="url(#gp-grain)"/>
  ${view}
  <path d="M${80 * k} ${midY} H${W - 80 * k}" stroke="${C.ink}" stroke-width="5" opacity=".5"/><path d="M${80 * k} ${midY} H${W - 80 * k}" stroke="${C.gold}" stroke-opacity=".5" stroke-width="1.6"/>${dots}
  <g transform="translate(${W / 2} ${midY})"><path d="M-12 0 L0 -9 L12 0 L0 9Z" fill="url(#g-gold)" stroke="${C.ink}" stroke-width="2"/></g>
  <rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="${rx}" fill="url(#gp-sheen)"/>
  <rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="${rx}" fill="none" stroke="${C.ink}" stroke-width="3"/>
  <rect x="${pad + 3}" y="${pad + 3}" width="${iw - 6}" height="${ih - 6}" rx="${rx - 3}" fill="none" stroke="${C.red}" stroke-width="9"/>
  <rect x="${pad + 3}" y="${pad + 3}" width="${iw - 6}" height="${ih - 6}" rx="${rx - 3}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2.4" stroke-dasharray="${iw * 0.35} ${iw * 1.4}" transform="translate(0 -2)"/>
  <rect x="${pad + 10}" y="${pad + 10}" width="${iw - 20}" height="${ih - 20}" rx="${rx - 8}" fill="none" stroke="${C.ink}" stroke-width="3"/>
  <rect x="${pad + 10}" y="${pad + 10}" width="${iw - 20}" height="${ih - 20}" rx="${rx - 8}" fill="none" stroke="url(#g-gold)" stroke-width="1.8"/>
  <rect x="${pad + 17}" y="${pad + 17}" width="${iw - 34}" height="${ih - 34}" rx="${rx - 12}" fill="none" stroke="${C.cream}" stroke-opacity=".55" stroke-width="2.4" stroke-dasharray="1 8" stroke-linecap="round"/>
  ${corner(pad + 22, pad + 22, 1, 1, k)}${corner(W - pad - 22, pad + 22, -1, 1, k)}${corner(pad + 22, H - pad - 22, 1, -1, k)}${corner(W - pad - 22, H - pad - 22, -1, -1, k)}`;
}

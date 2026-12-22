import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');

function create(w, h) {
  return { w, h, data: new Uint8ClampedArray(w * h * 4) };
}

function blend(img, x, y, r, g, b, a) {
  if (a <= 0 || x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  const sa = a / 255;
  const da = img.data[i + 3] / 255;
  const out = sa + da * (1 - sa);
  if (out <= 0) return;
  img.data[i] = (r * sa + img.data[i] * da * (1 - sa)) / out;
  img.data[i + 1] = (g * sa + img.data[i + 1] * da * (1 - sa)) / out;
  img.data[i + 2] = (b * sa + img.data[i + 2] * da * (1 - sa)) / out;
  img.data[i + 3] = out * 255;
}

// The Toy Factory palette (docs/DESIGN.md 6.1)
const INK = [14, 11, 15, 255];
const LACQ = [26, 20, 28, 255];
const RED = [142, 27, 31, 255];
const RED_HI = [194, 58, 52, 255];
const CREAM = [244, 235, 217, 255];
const SKY = [127, 180, 214, 255];
const GOLD = [226, 176, 74, 255];
const GOLD_HI = [246, 215, 122, 255];
const GOLD_LO = [154, 106, 30, 255];
const PINE = [15, 42, 42, 255];
const NIGHT_TOP = [6, 13, 30];
const NIGHT_HI = [22, 48, 90];

function fillSolid(img, color) {
  const [r, g, b, a] = color;
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r;
    img.data[i + 1] = g;
    img.data[i + 2] = b;
    img.data[i + 3] = a;
  }
}

function fillCircle(img, cx, cy, rad, color) {
  const [r, g, b, a] = color;
  const y0 = Math.max(0, Math.floor(cy - rad - 1));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + rad + 1));
  const x0 = Math.max(0, Math.floor(cx - rad - 1));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + rad + 1));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const cov = Math.max(0, Math.min(1, rad + 0.75 - d));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov);
    }
  }
}

function fillEllipse(img, cx, cy, rx, ry, color, rot = 0) {
  const [r, g, b, a] = color;
  const pad = Math.max(rx, ry) + 2;
  const y0 = Math.max(0, Math.floor(cy - pad));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + pad));
  const x0 = Math.max(0, Math.floor(cx - pad));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + pad));
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const d = Math.hypot(lx / rx, ly / ry);
      const cov = Math.max(0, Math.min(1, (1 - d) * Math.min(rx, ry) + 0.5));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov);
    }
  }
}

function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function fillPoly(img, pts, color) {
  const [r, g, b, a] = color;
  let minX = img.w;
  let minY = img.h;
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const x0 = Math.max(0, Math.floor(minX));
  const y0 = Math.max(0, Math.floor(minY));
  const x1 = Math.min(img.w - 1, Math.ceil(maxX));
  const y1 = Math.min(img.h - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      let hits = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        if (pointInPoly(x + ox, y + oy, pts)) hits += 1;
      }
      if (hits) blend(img, x, y, r, g, b, a * (hits / 4));
    }
  }
}

function fillGradient(img) {
  for (let y = 0; y < img.h; y += 1) {
    const t = y / (img.h - 1);
    const k = Math.min(1, t * 1.4);
    for (let x = 0; x < img.w; x += 1) {
      const i = (y * img.w + x) * 4;
      img.data[i] = NIGHT_TOP[0] + (NIGHT_HI[0] - NIGHT_TOP[0]) * k;
      img.data[i + 1] = NIGHT_TOP[1] + (NIGHT_HI[1] - NIGHT_TOP[1]) * k;
      img.data[i + 2] = NIGHT_TOP[2] + (NIGHT_HI[2] - NIGHT_TOP[2]) * k;
      img.data[i + 3] = 255;
    }
  }
}

function rectPoly(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
function band(img, u, span, base, amp, phase, thick, deep, edge) {
  const top = []; const bottom = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const y = base + Math.sin(t * 6.3 + phase) * amp;
    top.push([u(t * 100), u(y - thick)]);
    bottom.push([u(t * 100), u(y)]);
  }
  const pts = [...top, ...bottom.reverse()];
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) fillPoly(img, pts.map(([x, y]) => [x + dx * (span / 512), y + dy * (span / 512)]), INK);
  fillPoly(img, pts, deep);
  const line = bottom.map(([x, y]) => [x, y]);
  const edgePts = [...line.map(([x, y]) => [x, y - span * 0.02]), ...line.reverse().map(([x, y]) => [x, y + 0.0])];
  fillPoly(img, edgePts, edge);
}

// each part is [kind, args]; all outlines are drawn first, then all colours, so the horse has one clean keyline
function drawParts(img, parts, ink) {
  for (const pass of ['ink', 'fill']) {
    for (const [kind, a, color] of parts) {
      const grow = pass === 'ink' ? ink : 0;
      const col = pass === 'ink' ? INK : color;
      if (kind === 'ellipse') fillEllipse(img, a[0], a[1], a[2] + grow, a[3] + grow, col, a[4] || 0);
      else if (kind === 'rect') fillPoly(img, rectPoly(a[0] - grow, a[1] - grow, a[2] + grow, a[3] + grow), col);
      else if (kind === 'circle') fillCircle(img, a[0], a[1], a[2] + grow, col);
      else if (kind === 'poly') fillPoly(img, grow ? a.map(([x, y], i) => { const cx = a.reduce((s2, p) => s2 + p[0], 0) / a.length; const cy = a.reduce((s2, p) => s2 + p[1], 0) / a.length; const l = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / l) * grow, y + ((y - cy) / l) * grow]; }) : a, col);
    }
  }
}

function drawScene(img, pad) {
  const s = img.w;
  const span = s - pad * 2;
  const u = (n) => pad + (n / 100) * span;
  const r = (n) => (n / 100) * span;
  const ink = Math.max(2, span * 0.006);
  fillGradient(img);
  // stars
  for (let i = 0; i < 26; i += 1) { const x = (i * 37 + 11) % 100; const y = (i * 53 + 7) % 60; fillCircle(img, u(x), u(y), Math.max(0.8, span * 0.0035), [255, 255, 255, 120 + (i % 3) * 40]); }
  // two aurora bands
  band(img, u, span, 24, 3.2, 0.4, 7, [14, 122, 106, 255], [107, 240, 190, 255]);
  band(img, u, span, 36, 3, 2.2, 6, [74, 47, 154, 255], [183, 160, 255, 255]);
  // pines along the bottom, a lit window beside them
  for (const [x, h] of [[10, 22], [20, 28], [82, 26], [92, 20]]) {
    fillPoly(img, [[u(x), u(96 - h)], [u(x + 8), u(96)], [u(x - 8), u(96)]], INK);
    fillPoly(img, [[u(x), u(97 - h)], [u(x + 6.4), u(95)], [u(x - 6.4), u(95)]], PINE);
  }
  // the disc: a gold ring round black lacquer
  fillCircle(img, u(50), u(52), r(33.6), INK);
  fillCircle(img, u(50), u(52), r(32.6), GOLD);
  fillCircle(img, u(50), u(52), r(30), INK);
  fillCircle(img, u(50), u(52), r(29), LACQ);
  // the red lacquer horse, facing right
  const P = [];
  const horse = [
    ['ellipse', [u(47), u(60), r(17.5), r(9.8)], RED],
    ['ellipse', [u(62), u(49.5), r(6.6), r(10.8), 0.5], RED],
    ['ellipse', [u(68.5), u(40.5), r(8.4), r(4.7), 0.55], RED],
    ['rect', [u(32), u(63), u(37.5), u(78)], RED], ['rect', [u(41), u(65), u(46.5), u(79)], RED], ['rect', [u(50), u(65), u(55.5), u(79)], RED], ['rect', [u(57), u(63), u(62.5), u(78)], RED],
    ['poly', [[u(31), u(54)], [u(24), u(60)], [u(24), u(72)], [u(30), u(63)]], RED],
    ['poly', [[u(63), u(36)], [u(64.5), u(29.5)], [u(68), u(36.5)]], RED],
  ];
  drawParts(img, horse, ink);
  fillEllipse(img, u(44), u(55.2), r(12), r(2.2), [255, 255, 255, 80]);
  fillEllipse(img, u(65), u(46), r(1.8), r(6), [255, 255, 255, 60], 0.5);
  for (const [x, y] of [[58.5, 38.5], [60.2, 43], [62.4, 47.5]]) { fillCircle(img, u(x), u(y), r(2.9), INK); fillCircle(img, u(x), u(y), r(2.3), CREAM); }
  fillPoly(img, rectPoly(u(41), u(54), u(53), u(66)), CREAM);
  fillPoly(img, rectPoly(u(42), u(55), u(52), u(65)), [255, 248, 234, 255]);
  for (const [x, y] of [[44.5, 58], [49.5, 58], [47, 61.5]]) fillCircle(img, u(x), u(y), r(1.4), RED);
  // a gold rosemaling flower on the haunch
  for (let k = 0; k < 5; k += 1) { const a = (k * 72 - 90) * Math.PI / 180; fillEllipse(img, u(35.5) + Math.cos(a) * r(3.2), u(59) + Math.sin(a) * r(3.2), r(2.2), r(2.9), GOLD_HI, a + Math.PI / 2); }
  fillCircle(img, u(35.5), u(59), r(1.8), RED_HI);
  fillCircle(img, u(71), u(39), r(1.1), INK);
  fillEllipse(img, u(73.5), u(43), r(2), r(0.9), SKY, 0.5);
  void P;
}

function drawBorder(img) {
  const w = Math.max(3, Math.round(img.w * 0.012)); const s = img.w;
  for (let k = 0; k < w; k += 1) for (let i = 0; i < s; i += 1) for (const [x, y] of [[i, k], [i, s - 1 - k], [k, i], [s - 1 - k, i]]) { const j = (y * s + x) * 4; img.data[j] = GOLD[0]; img.data[j + 1] = GOLD[1]; img.data[j + 2] = GOLD[2]; img.data[j + 3] = 255; }
}

function render(size, maskable) {
  // drawn at twice the size and averaged down, so every edge is smooth
  const big = create(size * 2, size * 2);
  fillGradient(big);
  drawScene(big, maskable ? size * 0.4 : size * 0.08);
  if (!maskable) drawBorder(big);
  const img = create(size, size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) for (let c = 0; c < 4; c += 1) {
    let t = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) t += big.data[((y * 2 + dy) * big.w + x * 2 + dx) * 4 + c];
    img.data[(y * size + x) * 4 + c] = t / 4;
  }
  return img;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePNG(img) {
  const stride = img.w * 4 + 1;
  const raw = Buffer.alloc(stride * img.h);
  for (let y = 0; y < img.h; y += 1) {
    raw[y * stride] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = [
  ['public/apple-touch-icon.png', 180, false],
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
];

for (const [file, size, maskable] of outputs) {
  const png = encodePNG(render(size, maskable));
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log(file, png.length);
}

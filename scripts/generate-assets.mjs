// Procedural pixel-art asset generator for Casegrid.
// Zero dependencies: writes 8-bit RGBA PNGs with a small encoder.
// Every asset is generated deterministically from the code below, so the
// project owns the full output and can regenerate or tweak it at any time.
//
// Usage:
//   node scripts/generate-assets.mjs          write assets/*.png + manifest
//   node scripts/generate-assets.mjs --sheet  also write /tmp preview sheet
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

/* ---------------------------------------------------------------- PNG ---- */
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/* ------------------------------------------------------------ drawing ---- */
function hex(s) {
  const n = parseInt(s.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const C = {
  out: '#2b2430',
  shadow: '#3a3440',
  white: '#ffffff',
  cream: '#f6efe4',
  wood1: '#b5794a',
  wood2: '#8a5230',
  wood3: '#d9a06b',
  wood4: '#6b4026',
  metal1: '#9aa1a8',
  metal2: '#6f7378',
  metal3: '#c9ced3',
  stone1: '#a8adb5',
  stone2: '#7d838a',
  stone3: '#cdd2d6',
  leaf1: '#6cbf6c',
  leaf2: '#4a9a55',
  leaf3: '#93d98a',
  water1: '#6fb7de',
  water2: '#4f97c4',
  water3: '#a8d8ee',
  red: '#d95d5d', blue: '#5b8dd9', green: '#5fa96b', grey: '#a8adb5',
  purple: '#9b6bc4', turquoise: '#4fb8b0', yellow: '#e6c34a', pink: '#e08fb0',
  brown: '#a5693f', screen: '#8fd3e8', dark: '#3a3440'
};

function shade(c, f) {
  const [r, g, b] = hex(c);
  const k = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return [k(r), k(g), k(b)];
}

class Cv {
  constructor(w, h, fill = null) {
    this.w = w;
    this.h = h;
    this.d = Buffer.alloc(w * h * 4);
    if (fill) this.rect(0, 0, w, h, fill);
  }
  set(x, y, col) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const arr = typeof col === 'string' ? hex(col) : col;
    const [r, g, b] = arr;
    const a = arr.length > 3 ? arr[3] : 255;
    const i = (y * this.w + x) * 4;
    this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = a;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0];
    const i = (y * this.w + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }
  rect(x, y, w, h, col) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col);
  }
  clear(x, y, w, h) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = x + i, py = y + j;
      if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
      const o = (py * this.w + px) * 4;
      this.d[o] = 0; this.d[o + 1] = 0; this.d[o + 2] = 0; this.d[o + 3] = 0;
    }
  }
  box(x, y, w, h, col) { // outline only, 1px
    for (let i = 0; i < w; i++) { this.set(x + i, y, col); this.set(x + i, y + h - 1, col); }
    for (let j = 0; j < h; j++) { this.set(x, y + j, col); this.set(x + w - 1, y + j, col); }
  }
  hline(x1, x2, y, col) { for (let x = x1; x <= x2; x++) this.set(x, y, col); }
  vline(x, y1, y2, col) { for (let y = y1; y <= y2; y++) this.set(x, y, col); }
  ellipse(cx, cy, rx, ry, col, fill = true) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / (rx || 1), dy = (y - cy) / (ry || 1);
        const d = dx * dx + dy * dy;
        if (d <= 1) {
          if (fill || d > 0.45) this.set(x, y, col);
        }
      }
    }
  }
  poly(points, col) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.set(x, y, col);
      }
    }
  }
  // 4-neighbour outline around every opaque pixel
  outline(col = C.out) {
    const src = Buffer.from(this.d);
    const at = (x, y) => (x < 0 || y < 0 || x >= this.w || y >= this.h) ? 0 : src[(y * this.w + x) * 4 + 3];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (at(x, y)) continue;
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) this.set(x, y, col);
      }
    }
  }
  save(path) {
    writeFileSync(path, encodePNG(this.w, this.h, this.d));
  }
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------- sprites ---- */
const OUT = resolve(process.cwd(), 'assets');
const manifest = [];
const produced = [];
function emit(name, cv, note) {
  cv.save(resolve(OUT, name));
  produced.push({ name, cv });
  manifest.push({ file: name, w: cv.w, h: cv.h, source: 'procedural: scripts/generate-assets.mjs', license: 'MIT', note });
}

// --- single props (32x32) ---
function barrel() {
  const c = new Cv(32, 32);
  c.rect(7, 8, 18, 20, C.wood1);
  for (let x = 9; x < 25; x += 3) c.vline(x, 9, 27, C.wood2);
  c.ellipse(16, 9, 9, 3, C.wood3);
  c.ellipse(16, 9, 6, 2, C.wood2);
  c.rect(6, 13, 20, 2, C.metal1);
  c.rect(6, 23, 20, 2, C.metal1);
  c.hline(7, 24, 14, C.metal3);
  c.hline(7, 24, 24, C.metal3);
  c.outline();
  return c;
}

function boulder() {
  const c = new Cv(32, 32);
  c.poly([[4, 21], [7, 13], [12, 8], [21, 6], [27, 12], [29, 20], [25, 26], [10, 27]], C.stone2);
  c.poly([[7, 15], [12, 9], [20, 7], [25, 12], [21, 16], [13, 18]], C.stone1);
  c.poly([[10, 22], [16, 18], [24, 17], [26, 22], [21, 26], [13, 25]], C.stone3);
  c.hline(8, 13, 23, C.stone2);
  c.vline(21, 18, 24, C.stone2);
  c.outline();
  return c;
}

function cactus() {
  const c = new Cv(32, 32);
  c.rect(13, 7, 6, 21, C.leaf1);
  c.rect(7, 14, 6, 3, C.leaf1);
  c.rect(7, 10, 3, 7, C.leaf1);
  c.rect(19, 11, 6, 3, C.leaf1);
  c.rect(22, 7, 3, 7, C.leaf1);
  for (const x of [14, 16, 18]) c.vline(x, 8, 26, C.leaf2);
  c.vline(8, 11, 15, C.leaf2);
  c.vline(23, 8, 12, C.leaf2);
  c.hline(13, 18, 27, C.leaf2);
  c.outline();
  return c;
}

function crate() {
  const c = new Cv(32, 32);
  c.rect(6, 9, 20, 17, C.wood1);
  c.rect(8, 11, 16, 13, C.wood2);
  for (let i = 0; i < 14; i++) {
    c.set(8 + i, 11 + i, C.wood3);
    c.set(23 - i, 11 + i, C.wood3);
  }
  c.box(6, 9, 20, 17, C.wood4);
  c.outline();
  return c;
}

function shelf() {
  const c = new Cv(32, 32);
  c.rect(6, 5, 20, 23, C.wood1);
  c.rect(8, 7, 16, 19, C.wood2);
  c.rect(7, 13, 18, 2, C.wood4);
  c.rect(7, 21, 18, 2, C.wood4);
  const books = [[9, 8, 3, C.red], [13, 9, 3, C.blue], [17, 8, 2, C.yellow], [20, 10, 3, C.green],
    [9, 16, 4, C.purple], [14, 17, 3, C.turquoise], [19, 16, 3, C.pink],
    [9, 24, 5, C.brown], [16, 23, 3, C.blue], [20, 24, 3, C.red]];
  for (const [x, y, w, col] of books) c.rect(x, y, w, 3, col);
  c.outline();
  return c;
}

function table() {
  const c = new Cv(32, 32);
  c.rect(4, 10, 24, 5, C.wood3);
  c.rect(4, 15, 24, 2, C.wood2);
  c.rect(7, 17, 3, 10, C.wood1);
  c.rect(22, 17, 3, 10, C.wood1);
  c.rect(4, 10, 24, 1, C.wood1);
  c.outline();
  return c;
}

function tv() {
  const c = new Cv(32, 32);
  c.rect(4, 10, 24, 17, C.metal2);
  c.rect(7, 13, 14, 11, C.screen);
  c.rect(9, 15, 4, 3, C.water3);
  c.rect(23, 13, 3, 11, C.metal1);
  c.set(24, 16, C.red); c.set(24, 19, C.leaf1); c.set(24, 22, C.yellow);
  c.vline(12, 4, 9, C.metal1);
  c.vline(20, 4, 9, C.metal1);
  c.set(11, 4, C.metal1); c.set(21, 4, C.metal1);
  c.outline();
  return c;
}

function horse() {
  const c = new Cv(32, 32);
  const coat = '#a9713f', light = '#c08a55', mane = '#5b3a22', hoof = '#4a3020';
  c.ellipse(14, 19, 9, 4, coat);
  c.hline(9, 20, 16, light);
  c.ellipse(8, 18, 3, 3, coat);
  c.ellipse(21, 18, 3, 3, coat);
  c.poly([[18, 18], [22, 10], [26, 10], [23, 18]], coat);
  c.poly([[22, 8], [27, 8], [29, 11], [27, 13], [22, 12]], coat);
  c.set(28, 12, mane);
  c.set(26, 10, C.out);
  c.set(22, 6, coat); c.set(25, 6, coat);
  c.vline(20, 9, 17, mane);
  c.set(21, 8, mane);
  c.rect(8, 22, 2, 7, coat); c.rect(8, 29, 2, 1, hoof);
  c.rect(12, 23, 2, 6, coat); c.rect(12, 29, 2, 1, hoof);
  c.rect(19, 23, 2, 6, coat); c.rect(19, 29, 2, 1, hoof);
  c.rect(22, 22, 2, 7, coat); c.rect(22, 29, 2, 1, hoof);
  for (let i = 0; i < 7; i++) c.set(4 + (i % 2), 12 + i, mane);
  c.outline();
  return c;
}

function statue() {
  const c = new Cv(32, 48);
  c.rect(6, 38, 20, 6, C.stone2);
  c.rect(4, 43, 24, 3, C.stone1);
  c.ellipse(16, 14, 4, 4, C.stone1);
  c.rect(13, 18, 7, 17, C.stone1);
  c.rect(10, 19, 3, 10, C.stone2);
  c.rect(19, 19, 3, 10, C.stone2);
  c.rect(13, 34, 7, 4, C.stone2);
  c.rect(15, 10, 3, 2, C.stone2);
  c.vline(16, 20, 33, C.stone3);
  c.outline();
  return c;
}

function chair(color) {
  const c = new Cv(32, 32);
  const base = color, dark = shade(color, 0.65), light = shade(color, 1.25);
  c.rect(9, 6, 14, 10, base);
  c.rect(11, 8, 10, 6, dark);
  c.rect(8, 16, 16, 5, base);
  c.hline(8, 23, 17, light);
  c.rect(7, 17, 2, 8, dark);
  c.rect(23, 17, 2, 8, dark);
  c.rect(10, 21, 3, 7, C.wood2);
  c.rect(19, 21, 3, 7, C.wood2);
  c.outline();
  return c;
}

function bed(color, horizontal) {
  const w = horizontal ? 64 : 32, h = horizontal ? 32 : 64;
  const c = new Cv(w, h);
  const dark = shade(color, 0.7), light = shade(color, 1.3);
  if (horizontal) {
    c.rect(4, 4, 56, 25, C.wood1);
    c.rect(6, 6, 52, 21, C.white);
    c.rect(8, 8, 11, 17, C.cream);
    c.box(8, 8, 11, 17, C.stone3);
    c.rect(21, 5, 39, 23, color);
    c.hline(21, 59, 7, light);
    c.hline(21, 59, 26, dark);
    for (let x = 24; x < 58; x += 6) c.vline(x, 11, 24, dark);
    c.rect(3, 4, 2, 25, C.wood3);
  } else {
    c.rect(3, 4, 26, 56, C.wood1);
    c.rect(5, 7, 22, 50, C.white);
    c.rect(7, 9, 18, 12, C.cream);
    c.box(7, 9, 18, 12, C.stone3);
    c.rect(4, 23, 24, 33, color);
    c.vline(5, 23, 55, light);
    c.vline(26, 23, 55, dark);
    for (let y = 27; y < 54; y += 6) c.hline(7, 24, y, dark);
    c.rect(3, 3, 26, 2, C.wood3);
  }
  c.outline();
  return c;
}

function tarp(color, seed) {
  const c = new Cv(32, 64);
  const dark = shade(color, 0.72), light = shade(color, 1.25), deep = shade(color, 0.55);
  c.rect(4, 4, 24, 56, color);
  c.rect(4, 4, 24, 2, dark);
  c.rect(4, 58, 24, 2, dark);
  c.rect(4, 4, 2, 56, dark);
  c.rect(26, 4, 2, 56, dark);
  c.hline(7, 24, 5, light);
  for (let y = 12; y < 58; y += 10) c.hline(6, 25, y, light);
  for (let x = 10; x < 28; x += 10) c.vline(x, 6, 58, light);
  for (let y = 12; y < 58; y += 10) {
    for (let x = 10; x < 28; x += 10) {
      c.set(x - 1, y - 1, deep); c.set(x + 1, y - 1, deep);
      c.set(x - 1, y + 1, deep); c.set(x + 1, y + 1, deep);
    }
  }
  for (const [x, y] of [[7, 7], [23, 7], [7, 55], [23, 55]]) {
    c.rect(x, y, 2, 2, '#4a4a52');
  }
  c.outline();
  return c;
}

function carLayer(kind) {
  const c = new Cv(64, 32);
  const W = C.white;
  if (kind === 'body') {
    c.rect(6, 17, 52, 7, W);      // lower body
    c.rect(14, 13, 36, 5, W);     // mid
    c.rect(20, 9, 22, 5, W);      // roof
    c.rect(4, 18, 2, 5, W);       // bumpers
    c.rect(58, 18, 2, 5, W);
    c.clear(23, 10, 8, 3);        // windows
    c.clear(33, 10, 7, 3);
  } else if (kind === 'detail') {
    c.hline(6, 57, 20, W);        // belt line
    c.vline(32, 21, 23, W);       // doors
    c.rect(6, 15, 2, 2, W);       // mirrors
    c.rect(56, 15, 2, 2, W);
  } else {
    for (const cx of [16, 48]) {
      c.ellipse(cx, 24, 5, 5, '#2b2430');
      c.ellipse(cx, 24, 2, 2, C.metal1);
    }
  }
  c.outline();
  return c;
}

function plantLayer(kind) {
  const c = new Cv(32, 48);
  const W = C.white, G = '#c9c9c9';
  if (kind === 'leaves') {
    c.ellipse(16, 18, 11, 9, W);
    c.ellipse(9, 12, 6, 5, W);
    c.ellipse(23, 13, 6, 5, G);
    for (let i = 0; i < 4; i++) c.vline(12 + i * 3, 10, 26, G);
  } else {
    c.rect(11, 34, 10, 10, W);
    c.rect(10, 33, 12, 2, G);
    c.vline(16, 24, 33, W);
  }
  c.outline();
  return c;
}

function treeLayer(kind) {
  const c = new Cv(32, 56);
  const W = C.white, G = '#c9c9c9';
  if (kind === 'canopy') {
    c.ellipse(16, 16, 12, 12, W);
    c.ellipse(8, 22, 5, 5, W);
    c.ellipse(24, 22, 5, 5, W);
    c.ellipse(16, 28, 9, 5, W);
    for (let i = 0; i < 6; i++) c.set(10 + i * 2, 10 + (i % 3) * 3, G);
  } else {
    c.rect(13, 34, 6, 18, W);
    c.rect(11, 46, 10, 5, W);
    c.vline(15, 36, 47, G);
  }
  c.outline();
  return c;
}

function shrubLayer(kind) {
  const c = new Cv(32, 32);
  const W = C.white, G = '#c9c9c9';
  c.ellipse(16, 20, 12, 8, W);
  c.ellipse(9, 16, 5, 5, W);
  c.ellipse(23, 16, 5, 5, W);
  if (kind === 'texture') {
    const rand = rng(7);
    for (let i = 0; i < 18; i++) {
      const x = 6 + Math.floor(rand() * 20);
      const y = 14 + Math.floor(rand() * 12);
      c.set(x, y, G);
    }
  }
  c.outline();
  return c;
}

function oil(seed) {
  const c = new Cv(32, 32);
  const rand = rng(seed);
  c.ellipse(16, 17, 11, 7, C.white);
  c.ellipse(12, 14, 5, 3, C.white);
  c.ellipse(21, 20, 4, 3, '#d9d9d9');
  for (let i = 0; i < 10; i++) {
    const a = rand() * Math.PI * 2, r = 8 + rand() * 5;
    c.set(16 + Math.cos(a) * r, 17 + Math.sin(a) * r * 0.7, C.white);
  }
  c.outline();
  return c;
}

function house() {
  const c = new Cv(32, 32);
  c.rect(7, 15, 18, 12, C.cream);
  c.rect(7, 15, 18, 1, C.stone3);
  c.poly([[2, 16], [16, 4], [30, 16]], C.red);
  c.poly([[6, 16], [16, 7], [26, 16]], shade(C.red, 1.15));
  c.rect(13, 20, 6, 7, C.wood2);
  c.set(17, 24, C.yellow);
  c.rect(9, 18, 4, 4, C.screen);
  c.box(9, 18, 4, 4, C.stone2);
  c.rect(22, 18, 3, 4, C.screen);
  c.rect(22, 6, 3, 7, C.stone2);
  c.outline();
  return c;
}

function cardboardBox() {
  const c = new Cv(32, 32);
  const card = '#c9a26b', light = '#e0bd84', dark = '#a57f4c', tape = '#efe0bd';
  c.poly([[7, 11], [25, 11], [21, 7], [11, 7]], light);
  c.rect(7, 11, 18, 17, card);
  c.rect(15, 7, 2, 21, tape);
  c.hline(7, 24, 11, dark);
  c.vline(24, 13, 27, dark);
  c.hline(7, 24, 27, dark);
  c.rect(10, 18, 5, 3, '#f6efe4');
  c.hline(10, 14, 19, dark);
  c.outline();
  return c;
}

function lion() {
  const c = new Cv(32, 32);
  const gold = '#d9a441', mane = '#a5692f', light = '#e8c46a';
  c.ellipse(14, 21, 8, 4, gold);
  c.ellipse(22, 15, 7, 7, mane);
  c.ellipse(23, 15, 4, 4, light);
  c.set(20, 10, mane); c.set(26, 10, mane);
  c.set(25, 14, C.out); c.set(27, 16, C.wood4);
  c.rect(8, 23, 2, 5, mane);
  c.rect(12, 24, 2, 4, mane);
  c.rect(18, 23, 2, 5, mane);
  c.vline(5, 16, 22, mane);
  c.set(4, 23, mane);
  c.outline();
  return c;
}

function weaponRack() {
  const c = new Cv(32, 48);
  c.rect(7, 6, 2, 37, C.wood2);
  c.rect(23, 6, 2, 37, C.wood2);
  c.rect(7, 12, 18, 2, C.wood1);
  c.rect(7, 30, 18, 2, C.wood1);
  c.rect(11, 14, 2, 18, C.metal3);
  c.rect(10, 32, 4, 2, C.wood1);
  c.rect(13, 16, 2, 14, C.metal3);
  c.rect(12, 30, 4, 2, C.wood1);
  c.vline(14, 10, 16, C.metal2);
  c.outline();
  return c;
}

function cashRegister() {
  const c = new Cv(32, 32);
  c.rect(5, 11, 22, 12, C.metal2);
  c.rect(7, 13, 18, 5, C.screen);
  c.rect(9, 14, 4, 2, C.water3);
  for (let x = 8; x < 24; x += 4) c.rect(x, 20, 2, 2, C.metal3);
  c.rect(5, 23, 22, 4, C.metal1);
  c.rect(12, 27, 8, 2, C.dark);
  c.rect(14, 9, 4, 2, C.metal2);
  c.outline();
  return c;
}

function trashCan() {
  const c = new Cv(32, 48);
  const metal = '#9aa1a8', dark = '#6f7378', light = '#c9ced3';
  c.rect(5, 14, 22, 28, metal);
  c.rect(4, 10, 24, 4, metal);
  c.rect(5, 9, 22, 2, light);
  c.rect(14, 6, 4, 3, metal);
  c.vline(15, 7, 9, dark); c.vline(17, 7, 9, dark);
  for (const x of [9, 13, 19, 23]) c.vline(x, 16, 40, dark);
  c.vline(6, 16, 40, light);
  c.hline(5, 26, 41, dark);
  c.rect(12, 42, 7, 2, dark);
  c.rect(19, 40, 2, 2, dark);
  c.outline();
  return c;
}

function debris() {
  const c = new Cv(32, 32);
  const rand = rng(55);
  c.poly([[5, 27], [10, 21], [16, 23], [22, 19], [27, 24], [26, 28], [8, 28]], C.stone2);
  for (let i = 0; i < 7; i++) {
    const x = 7 + Math.floor(rand() * 18);
    const y = 18 + Math.floor(rand() * 8);
    c.rect(x, y, 3, 2, i % 2 ? C.stone1 : C.wood1);
  }
  c.vline(18, 10, 20, C.wood2);
  c.vline(19, 12, 18, C.wood2);
  c.outline();
  return c;
}

function giftBox() {
  const c = new Cv(32, 32);
  c.rect(7, 13, 18, 14, C.red);
  c.rect(15, 13, 2, 14, C.yellow);
  c.rect(7, 19, 18, 2, C.yellow);
  c.ellipse(12, 10, 4, 3, C.yellow);
  c.ellipse(20, 10, 4, 3, C.yellow);
  c.set(16, 10, C.yellow);
  c.outline();
  return c;
}

function locker() {
  const c = new Cv(32, 48);
  c.rect(9, 6, 14, 36, C.metal2);
  c.vline(16, 6, 42, C.metal1);
  c.hline(9, 15, 10, C.metal3);
  c.hline(17, 23, 10, C.metal3);
  c.hline(9, 15, 13, C.metal3);
  c.hline(17, 23, 13, C.metal3);
  c.rect(13, 24, 2, 5, C.metal3);
  c.rect(17, 24, 2, 5, C.metal3);
  c.outline();
  return c;
}

function punchingBag() {
  const c = new Cv(32, 48);
  c.vline(16, 2, 9, C.metal1);
  c.rect(13, 8, 6, 3, C.metal2);
  c.rect(10, 11, 12, 26, C.brown);
  c.ellipse(16, 11, 6, 2, C.brown);
  c.ellipse(16, 37, 6, 2, shade(C.brown, 0.8));
  c.hline(11, 21, 16, C.wood4);
  c.hline(11, 21, 28, C.wood4);
  c.outline();
  return c;
}

function gasPump() {
  const c = new Cv(32, 48);
  c.rect(7, 9, 15, 31, C.red);
  c.rect(9, 12, 11, 8, C.screen);
  c.rect(10, 13, 5, 2, C.water3);
  c.rect(9, 23, 5, 6, C.metal1);
  c.rect(7, 40, 17, 3, C.dark);
  c.vline(23, 18, 34, C.dark);
  c.rect(25, 34, 3, 6, C.metal2);
  c.rect(24, 33, 5, 2, C.metal3);
  c.outline();
  return c;
}

function catapult() {
  const c = new Cv(32, 48);
  c.rect(5, 38, 22, 4, C.wood1);
  c.ellipse(9, 40, 4, 4, C.wood2);
  c.ellipse(23, 40, 4, 4, C.wood2);
  c.rect(12, 20, 2, 18, C.wood2);
  c.rect(20, 20, 2, 18, C.wood2);
  c.rect(10, 20, 14, 2, C.wood1);
  for (let i = 0; i < 16; i++) c.set(10 + i, 28 - i, C.wood3);
  c.rect(24, 8, 5, 5, C.metal2);
  c.ellipse(8, 30, 3, 2, C.wood2);
  c.outline();
  return c;
}

function vase() {
  const c = new Cv(32, 48);
  c.poly([[12, 6], [20, 6], [18, 14], [23, 22], [22, 38], [10, 38], [9, 22], [14, 14]], C.turquoise);
  c.poly([[13, 20], [19, 20], [20, 34], [12, 34]], shade(C.turquoise, 1.2));
  c.rect(11, 5, 10, 2, C.turquoise);
  c.hline(10, 21, 29, shade(C.turquoise, 0.7));
  c.outline();
  return c;
}

function pumpkin() {
  const c = new Cv(32, 32);
  const orange = '#e8892f', dark = '#c56a1c', light = '#f4a94e';
  c.ellipse(16, 21, 11, 8, dark);
  c.ellipse(13, 20, 7, 9, orange);
  c.ellipse(19, 20, 7, 9, orange);
  c.ellipse(16, 20, 6, 9, light);
  c.vline(10, 14, 27, dark);
  c.vline(16, 12, 29, dark);
  c.vline(22, 14, 27, dark);
  c.poly([[15, 8], [18, 8], [19, 12], [14, 12]], '#5d7a3a');
  c.set(19, 9, '#5d7a3a'); c.set(20, 8, '#5d7a3a'); c.set(21, 9, '#5d7a3a');
  c.ellipse(23, 10, 3, 2, C.leaf1);
  c.outline();
  return c;
}

function cow() {
  const c = new Cv(32, 32);
  const white = '#f4f1ea', black = '#3a3440', pink = '#e08fb0', horn = '#e6d3a3';
  c.ellipse(15, 19, 9, 5, white);
  c.ellipse(10, 17, 3, 3, black);
  c.ellipse(18, 21, 3, 2, black);
  c.ellipse(22, 17, 2, 2, black);
  c.rect(22, 12, 6, 6, white);
  c.rect(21, 14, 2, 2, white);
  c.rect(27, 15, 3, 3, pink);
  c.set(28, 16, C.out); c.set(29, 16, C.out);
  c.set(24, 13, C.out);
  c.set(21, 11, white); c.set(26, 10, white);
  c.set(22, 10, horn); c.set(25, 9, horn);
  c.ellipse(16, 23, 3, 2, pink);
  c.rect(8, 23, 2, 6, black);
  c.rect(12, 24, 2, 5, black);
  c.rect(18, 24, 2, 5, black);
  c.rect(22, 23, 2, 6, black);
  c.vline(5, 14, 20, white);
  c.set(4, 21, black); c.set(5, 21, black);
  c.outline();
  return c;
}

function bear() {
  const c = new Cv(32, 32);
  const fur = '#8a5a34', dark = '#6b4026';
  c.ellipse(14, 20, 9, 5, fur);
  c.ellipse(22, 14, 5, 5, fur);
  c.ellipse(20, 9, 2, 2, fur);
  c.ellipse(25, 9, 2, 2, fur);
  c.set(24, 14, C.out);
  c.ellipse(26, 16, 2, 2, dark);
  c.rect(8, 24, 3, 5, dark);
  c.rect(13, 25, 3, 4, dark);
  c.rect(18, 25, 3, 4, dark);
  c.rect(22, 24, 3, 5, dark);
  c.ellipse(5, 17, 2, 2, dark);
  c.outline();
  return c;
}

function pig() {
  const c = new Cv(32, 32);
  const pink = '#e79ab5', light = '#f2b8cd', dark = '#c76f91';
  c.ellipse(14, 19, 9, 5, pink);
  c.ellipse(14, 17, 8, 3, light);
  c.ellipse(23, 17, 5, 5, pink);
  c.rect(26, 17, 4, 4, dark);
  c.set(27, 18, C.out); c.set(29, 18, C.out);
  c.set(24, 15, C.out);
  c.poly([[20, 13], [22, 10], [24, 13]], dark);
  c.poly([[24, 12], [26, 9], [28, 12]], dark);
  c.rect(8, 23, 3, 6, dark);
  c.rect(13, 24, 3, 5, dark);
  c.rect(18, 24, 3, 5, dark);
  c.rect(22, 23, 3, 6, dark);
  c.set(5, 17, dark); c.set(4, 18, dark); c.set(5, 19, dark); c.set(6, 19, dark);
  c.outline();
  return c;
}

function flowers(color, seed) {
  const c = new Cv(32, 32);
  const rand = rng(seed);
  c.vline(16, 14, 27, C.leaf2);
  c.set(13, 20, C.leaf1); c.set(12, 19, C.leaf1);
  c.set(19, 17, C.leaf1); c.set(20, 16, C.leaf1);
  c.ellipse(16, 12, 5, 5, color);
  c.ellipse(11, 12, 3, 3, color);
  c.ellipse(21, 12, 3, 3, color);
  c.ellipse(16, 7, 3, 3, color);
  c.ellipse(16, 17, 3, 3, color);
  c.ellipse(16, 12, 2, 2, C.yellow);
  for (let i = 0; i < 5; i++) c.set(7 + Math.floor(rand() * 18), 22 + Math.floor(rand() * 5), C.leaf3);
  c.outline();
  return c;
}

/* ---------------------------------------------------------------- tiles ---- */
// Rug tiles: purple base so the CSS hue-rotate variant filter works.
const RUG = '#b39ddb', RUG_D = '#7a5fa0', RUG_L = '#c9b8e6';
function rugBase(c) {
  c.rect(0, 0, 32, 32, RUG);
  for (let y = 0; y < 32; y += 4) for (let x = (y / 4) % 2 ? 0 : 2; x < 32; x += 4) c.set(x, y, RUG_L);
}
function rugTile(kind) {
  const c = new Cv(32, 32);
  rugBase(c);
  const B = 3;
  const edge = (side, from = 0, to = 32) => {
    if (side === 'n') c.rect(from, 0, to - from, B, RUG_D);
    if (side === 's') c.rect(from, 32 - B, to - from, B, RUG_D);
    if (side === 'w') c.rect(0, from, B, to - from, RUG_D);
    if (side === 'e') c.rect(32 - B, from, B, to - from, RUG_D);
  };
  // notch = concave inner corner at one diagonal (autotile rounding)
  const notch = (corner, size = 8) => {
    if (corner === 'ne') { edge('n', 32 - size, 32); edge('e', 0, size); }
    if (corner === 'nw') { edge('n', 0, size); edge('w', 0, size); }
    if (corner === 'se') { edge('s', 32 - size, 32); edge('e', 32 - size, 32); }
    if (corner === 'sw') { edge('s', 0, size); edge('w', 32 - size, 32); }
  };
  if (kind === 'single') { edge('n'); edge('e'); edge('s'); edge('w'); }
  if (kind === 'side') edge('n');
  if (kind === 'corner' || kind === 'thinCorner') { edge('n'); edge('e'); }
  if (kind === 'thin') { edge('n'); edge('s'); }
  if (kind === 'thinEnd') { edge('n'); edge('e'); edge('s'); }
  if (kind === 'inner') notch('ne');
  if (kind === 'thinInner') { notch('nw'); notch('sw'); }
  if (kind === 'fourInner') { notch('ne'); notch('nw'); notch('se'); notch('sw'); }
  if (kind === 'sideInner') { edge('n'); notch('sw'); }
  if (kind === 'sideInner2') { edge('n'); notch('sw'); notch('se'); }
  return c;
}

function rugFillTile() {
  const c = new Cv(32, 32);
  rugBase(c);
  return c;
}

function grass(seed) {
  const c = new Cv(32, 32, '#7fb069');
  const rand = rng(seed);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * 32), y = Math.floor(rand() * 32);
    const h = 1 + Math.floor(rand() * 3);
    const col = rand() > 0.5 ? '#6a9c57' : '#96c47f';
    for (let j = 0; j < h; j++) c.set((x + 32) % 32, (y + j + 32) % 32, col);
  }
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(rand() * 32), y = Math.floor(rand() * 32);
    c.set(x, y, '#b7d6a2');
    c.set((x + 1) % 32, y, '#b7d6a2');
  }
  return c;
}

function water(seed) {
  const c = new Cv(32, 32, C.water1);
  const rand = rng(seed);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rand() * 32), y = Math.floor(rand() * 32);
    const w = 2 + Math.floor(rand() * 4);
    for (let j = 0; j < w; j++) c.set((x + j) % 32, y, i % 3 ? C.water2 : C.water3);
  }
  return c;
}

function bus() {
  const c = new Cv(96, 32);
  c.rect(4, 6, 88, 21, C.yellow);
  c.rect(4, 6, 88, 3, shade(C.yellow, 1.2));
  c.rect(6, 11, 11, 8, C.screen);
  c.rect(21, 11, 11, 8, C.screen);
  c.rect(36, 11, 11, 8, C.screen);
  c.rect(51, 11, 11, 8, C.screen);
  c.rect(66, 11, 11, 8, C.screen);
  c.rect(81, 11, 6, 12, C.metal1);       // door
  c.rect(4, 20, 88, 3, shade(C.yellow, 0.72));
  c.hline(4, 91, 26, shade(C.yellow, 0.8));
  c.rect(12, 24, 8, 5, C.dark);
  c.rect(44, 24, 8, 5, C.dark);
  c.rect(76, 24, 8, 5, C.dark);
  c.rect(52, 24, 8, 5, C.dark);
  c.rect(86, 3, 4, 4, C.red);            // route sign
  c.rect(88, 15, 3, 5, C.white);         // headlight
  c.outline();
  return c;
}

/* ------------------------------------------------------------- generate ---- */
mkdirSync(OUT, { recursive: true });

emit('barrel.png', barrel());
emit('boulder.png', boulder());
emit('cactus.png', cactus());
emit('crate.png', crate());
emit('box.png', cardboardBox());
emit('house.png', house());
emit('shelf.png', shelf());
emit('table.png', table());
emit('tv.png', tv());
emit('horse.png', horse());
emit('lion.png', lion());
emit('statue.png', statue());
emit('bus.png', bus());
emit('weapon_rack.png', weaponRack());
emit('cash_register.png', cashRegister());
emit('trash_can.png', trashCan());
emit('debris.png', debris());
emit('gift_box.png', giftBox());
emit('locker.png', locker());
emit('punching_bag.png', punchingBag());
emit('gas_pump.png', gasPump());
emit('catapult.png', catapult());
emit('vase.png', vase());
emit('pumpkin.png', pumpkin());
emit('cow.png', cow());
emit('bear.png', bear());
emit('pig.png', pig());

const chairs = { brown: C.brown, grey: C.grey, purple: C.purple, turquoise: C.turquoise };
for (const [id, col] of Object.entries(chairs)) emit(`chair_${id}.png`, chair(col), `chair variant ${id}`);

const beds = { blue: C.blue, green: C.green, grey: C.grey, purple: C.purple, red: C.red, turquoise: C.turquoise };
for (const [id, col] of Object.entries(beds)) {
  emit(`bed_${id}.png`, bed(col, false), `bed variant ${id} vertical`);
  emit(`bed_${id}_h.png`, bed(col, true), `bed variant ${id} horizontal`);
}

const tarps = { blue: C.blue, green: C.green, pink: C.pink, purple: C.purple, red: C.red, turquoise: C.turquoise, yellow: C.yellow };
let tseed = 11;
for (const [id, col] of Object.entries(tarps)) emit(`tarp_${id}.png`, tarp(col, tseed++), `tarp variant ${id}`);

emit('car_background.png', carLayer('body'), 'car body layer (tinted)');
emit('car_outline.png', carLayer('detail'), 'car detail layer (tinted)');
emit('car_wheels.png', carLayer('wheels'), 'car wheels layer (untinted)');
emit('plant_background.png', plantLayer('leaves'), 'plant leaves layer (tinted)');
emit('plant_outline.png', plantLayer('pot'), 'plant pot layer (tinted)');
emit('tree_background.png', treeLayer('canopy'), 'tree canopy layer (tinted)');
emit('tree_outline.png', treeLayer('trunk'), 'tree trunk layer (tinted)');
emit('shrub_background_solid.png', shrubLayer('base'), 'shrub silhouette (tinted)');
emit('shrub_outline_solid.png', shrubLayer('texture'), 'shrub texture (tinted)');
emit('oil_stain_1.png', oil(21), 'oil stain layer 1 (tinted)');
emit('oil_stain_2.png', oil(22), 'oil stain layer 2 (tinted)');

const flowerCols = { blue: C.blue, orange: '#e08a3c', pink: C.pink, purple: C.purple, red: C.red };
let fseed = 31;
for (const [id, col] of Object.entries(flowerCols)) emit(`flowers_${id}.png`, flowers(col, fseed++), `flowers variant ${id}`);

const rugKinds = ['single', 'side', 'corner', 'thin', 'thinCorner', 'thinEnd'];
const snake = (s) => s.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase());
for (const kind of rugKinds) {
  emit(`rug_${snake(kind)}.png`, rugTile(kind), `rug tile ${kind}`);
}
emit('rug_fill.png', rugFillTile(), 'rug fill tile');

for (let i = 1; i <= 4; i++) emit(`floor_grass${i === 1 ? '' : '_' + i}.png`, grass(i * 13), `grass tile ${i}`);
emit('floor_water.png', water(41), 'water tile');

// manifest + preview
writeFileSync(resolve(OUT, 'asset-manifest.json'), JSON.stringify({ style: 'Casegrid basic pixel art', generatedBy: 'scripts/generate-assets.mjs', assets: manifest }, null, 2));

if (process.argv.includes('--sheet')) {
  const cols = 8, cell = 64, pad = 8, scale = 3, labelH = 0;
  const rows = Math.ceil(produced.length / cols);
  const W = pad + cols * (cell + pad);
  const H = pad + rows * (cell + pad);
  const sheet = new Cv(W, H, '#e9e9ef');
  produced.forEach(({ name, cv }, i) => {
    const ox = pad + (i % cols) * (cell + pad);
    const oy = pad + Math.floor(i / cols) * (cell + pad);
    // checkerboard behind the cell
    for (let y = 0; y < cell; y += 8) for (let x = 0; x < cell; x += 8) {
      sheet.rect(ox + x, oy + y, 8, 8, ((x + y) / 8) % 2 ? '#d6d6de' : '#f7f7fa');
    }
    const size = Math.min(cell / cv.w, (cell - labelH) / cv.h);
    const dw = Math.max(1, Math.round(cv.w * size)), dh = Math.max(1, Math.round(cv.h * size));
    const dx = ox + Math.floor((cell - dw) / 2), dy = oy + Math.floor((cell - labelH - dh) / 2);
    for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
      const sx = Math.min(cv.w - 1, Math.floor(x / size)), sy = Math.min(cv.h - 1, Math.floor(y / size));
      const p = cv.get(sx, sy);
      if (p[3]) sheet.set(dx + x, dy + y, p);
    }
  });
  sheet.save(join(tmpdir(), 'casegrid-sheet.png'));
  writeFileSync(join(tmpdir(), 'casegrid-sheet-order.txt'), produced.map((p) => p.name).join('\n'));
  console.log(`preview sheet: ${join(tmpdir(), 'casegrid-sheet.png')}`);
}

console.log(`generated ${manifest.length} assets in assets/`);

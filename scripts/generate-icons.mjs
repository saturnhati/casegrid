import { deflateSync } from 'zlib';
import { writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'icons');
mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function drawIcon(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const put = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
  };
  const fill = (r, g, b) => { for (let i = 0; i < size * size; i++) { buf[i * 4] = r; buf[i * 4 + 1] = g; buf[i * 4 + 2] = b; buf[i * 4 + 3] = 255; } };
  const fillRect = (x0, y0, x1, y1, r, g, b) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, r, g, b); };

  fill(31, 36, 48);

  const margin = maskable ? Math.round(size * 0.18) : Math.round(size * 0.12);
  const grid = size - margin * 2;
  const x0 = margin;
  const y0 = margin;
  const x1 = x0 + grid;
  const y1 = y0 + grid;
  const cell = grid / 3;
  const thick = Math.max(2, Math.round(size * 0.02));

  const colors = [[231, 76, 60], [79, 110, 247], [39, 174, 96], [243, 156, 18], [155, 89, 182]];

  for (let i = 0; i < 4; i++) {
    const cx = Math.round(x0 + cell * (i % 3));
    const cy = Math.round(y0 + cell * Math.floor(i / 3));
    const c = colors[i];
    fillRect(cx + 1, cy + 1, Math.round(cx + cell) - 1, Math.round(cy + cell) - 1, c[0], c[1], c[2]);
  }

  for (let i = 0; i <= 3; i++) {
    const t = i === 0 || i === 3 ? thick : thick;
    const lx = Math.round(x0 + cell * i);
    fillRect(lx - Math.floor(t / 2), y0, lx + Math.floor((t - 1) / 2), y1, 255, 255, 255);
    const ly = Math.round(y0 + cell * i);
    fillRect(x0, ly - Math.floor(t / 2), x1, ly + Math.floor((t - 1) / 2), 255, 255, 255);
  }

  return encodePNG(size, size, buf);
}

writeFileSync(join(outDir, 'icon-192.png'), drawIcon(192, false));
writeFileSync(join(outDir, 'icon-512.png'), drawIcon(512, false));
writeFileSync(join(outDir, 'maskable-512.png'), drawIcon(512, true));
writeFileSync(join(outDir, 'apple-touch-icon.png'), drawIcon(180, false));
console.log('Icons generated.');

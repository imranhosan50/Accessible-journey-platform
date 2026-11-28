import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSquared)) : 0;
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function colorAt(x, y, size) {
  const sx = (x / size) * 512;
  const sy = (y / size) * 512;
  const progress = sy / 512;
  const bg = [
    Math.round(11 + progress * 5),
    Math.round(34 + progress * 40),
    Math.round(57 + progress * 20)
  ];

  const segments = [[105, 160, 256, 292], [256, 292, 407, 160]];
  const distance = Math.min(...segments.map(([x1, y1, x2, y2]) => distanceToSegment(sx, sy, x1, y1, x2, y2)));
  if (distance <= 20) return [45, 212, 191];
  if (Math.hypot(sx - 256, sy - 370) <= 28) return [255, 255, 255];
  return bg;
}

function makePng(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  let offset = 0;
  for (let y = 0; y < size; y++) {
    raw[offset++] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = colorAt(x + 0.5, y + 0.5, size);
      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

const outputDir = path.resolve('client/public/icons');
fs.mkdirSync(outputDir, { recursive: true });
for (const size of [192, 512]) {
  fs.writeFileSync(path.join(outputDir, `icon-${size}.png`), makePng(size));
  console.log(`Generated icon-${size}.png`);
}

// Custom minimalist tenancy stamp & key seal icon for sg-tenancy-stamp (#f5f3ec ink on #2f5746 sage, brass seal dot #d9a441).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.044;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Document frame (left-aligned crisp outline)
      const left = n * 0.22;
      const right = n * 0.68;
      const top = n * 0.18;
      const bot = n * 0.82;
      const dTop = distToSegment(u, v, left, top, right, top);
      const dBot = distToSegment(u, v, left, bot, right, bot);
      const dLeft = distToSegment(u, v, left, top, left, bot);
      const dRight = distToSegment(u, v, right, top, right, bot * 0.56);
      // Two text lines inside document
      const dL1 = distToSegment(u, v, n * 0.31, n * 0.34, n * 0.56, n * 0.34);
      const dL2 = distToSegment(u, v, n * 0.31, n * 0.48, n * 0.48, n * 0.48);
      const isDoc = Math.min(dTop, dBot, dLeft, dRight) < stroke || Math.min(dL1, dL2) < stroke * 0.78;
      // Brass official stamp seal ring at bottom-right
      const sealCx = n * 0.67;
      const sealCy = n * 0.68;
      const sealDist = Math.hypot(u - sealCx, v - sealCy);
      const isSealRing = Math.abs(sealDist - n * 0.14) < stroke * 0.82;
      const isSealCore = sealDist < n * 0.065;
      const color = (isSealRing || isSealCore) ? 0xd9a441 : isDoc ? 0xf5f3ec : 0x2f5746;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

function crc32(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let i = 0; i < 8; i += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function insideRound(x, y, size, radius) {
  if (x >= radius && x < size - radius) return y >= 0 && y < size;
  if (y >= radius && y < size - radius) return x >= 0 && x < size;
  const cx = x < radius ? radius : size - radius - 1;
  const cy = y < radius ? radius : size - radius - 1;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len));
  const x = x1 + t * dx;
  const y = y1 + t * dy;
  return Math.hypot(px - x, py - y);
}

function draw(size, { maskable = false } = {}) {
  const data = Buffer.alloc(size * size * 4);
  const radius = maskable ? 0 : Math.round(size * 0.22);
  const pad = maskable ? size * 0.18 : size * 0.16;
  const bg = [15, 110, 107, 255];
  const axis = [244, 240, 230, 230];
  const line = [240, 163, 107, 255];
  const dot = [255, 253, 248, 255];
  const x1 = pad;
  const y1 = size - pad * 1.15;
  const x2 = size - pad;
  const y2 = pad * 1.05;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      if (!insideRound(x, y, size, radius)) continue;
      let color = bg;
      const axisX = size * 0.28;
      const axisY = size * 0.72;
      if (Math.abs(x - axisX) < size * 0.012 && y > pad && y < size - pad) color = axis;
      if (Math.abs(y - axisY) < size * 0.012 && x > pad * 0.8 && x < size - pad * 0.7) color = axis;
      if (distToSegment(x, y, x1, y1, x2, y2) < size * 0.028) color = line;
      if (Math.hypot(x - x2, y - y2) < size * 0.045) color = dot;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = color[3];
    }
  }
  return png(size, data);
}

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", draw(192));
writeFileSync("public/icons/icon-512.png", draw(512));
writeFileSync("public/icons/icon-maskable-512.png", draw(512, { maskable: true }));
console.log("icons written");

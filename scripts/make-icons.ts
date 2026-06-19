// Tiny PNG generator for the launcher icons.
// Avoids adding sharp/canvas deps; emits raw PNG bytes via zlib.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

function crc32(buf: Buffer): number {
  let c;
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

function pngFromPixels(width: number, height: number, getPixel: (x: number, y: number) => RGBA): Buffer {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // color type RGBA
  ihdr[10] = 0;  // compression
  ihdr[11] = 0;  // filter
  ihdr[12] = 0;  // interlace
  const raw = Buffer.alloc((width * 4 + 1) * height);
  let p = 0;
  for (let y = 0; y < height; y++) {
    raw[p++] = 0; // filter byte
    for (let x = 0; x < width; x++) {
      const px = getPixel(x, y);
      raw[p++] = px.r;
      raw[p++] = px.g;
      raw[p++] = px.b;
      raw[p++] = px.a;
    }
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Draw a chunky upward arrow on a dark rounded square.
function makeIcon(size: number): Buffer {
  const bg = { r: 10, g: 10, b: 15, a: 255 };
  const accent = { r: 56, g: 189, b: 248, a: 255 };
  const radius = Math.floor(size * 0.22);

  function inRoundedRect(x: number, y: number): boolean {
    const margin = 0;
    const x0 = margin;
    const y0 = margin;
    const x1 = size - margin;
    const y1 = size - margin;
    if (x < x0 || x >= x1 || y < y0 || y >= y1) return false;
    const dxL = x - (x0 + radius);
    const dyT = y - (y0 + radius);
    const dxR = x - (x1 - 1 - radius);
    const dyB = y - (y1 - 1 - radius);
    if (dxL < 0 && dyT < 0) return dxL * dxL + dyT * dyT <= radius * radius;
    if (dxR > 0 && dyT < 0) return dxR * dxR + dyT * dyT <= radius * radius;
    if (dxL < 0 && dyB > 0) return dxL * dxL + dyB * dyB <= radius * radius;
    if (dxR > 0 && dyB > 0) return dxR * dxR + dyB * dyB <= radius * radius;
    return true;
  }

  // arrow shape, shaft + head, points upward, centered.
  // Defined in a normalized space scaled by size.
  function inArrow(x: number, y: number): boolean {
    const cx = size / 2;
    // Head (triangle): apex at (cx, 0.18*size), base at y=0.50*size, half-width 0.30*size
    const apexY = size * 0.18;
    const baseY = size * 0.5;
    const halfHeadW = size * 0.3;
    if (y >= apexY && y <= baseY) {
      const t = (y - apexY) / (baseY - apexY); // 0 at apex, 1 at base
      const w = halfHeadW * t;
      if (Math.abs(x - cx) <= w) return true;
    }
    // Shaft: rect from y=0.42*size to y=0.86*size, half-width 0.13*size
    const shaftTop = size * 0.42;
    const shaftBot = size * 0.86;
    const halfShaftW = size * 0.13;
    if (y >= shaftTop && y <= shaftBot && Math.abs(x - cx) <= halfShaftW) return true;
    return false;
  }

  return pngFromPixels(size, size, (x, y) => {
    if (!inRoundedRect(x, y)) return { r: 0, g: 0, b: 0, a: 0 };
    if (inArrow(x, y)) return accent;
    return bg;
  });
}

const outDir = path.resolve(__dirname, "..", "public");
fs.writeFileSync(path.join(outDir, "icon-192.png"), makeIcon(192));
fs.writeFileSync(path.join(outDir, "icon-512.png"), makeIcon(512));
fs.writeFileSync(path.join(outDir, "favicon.png"), makeIcon(64));
console.log("icons written:", path.join(outDir, "icon-192.png"));

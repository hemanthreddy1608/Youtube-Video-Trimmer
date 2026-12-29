'use strict';

/**
 * Pure Node.js PNG icon generator for Pod Help.
 * Renders crisp 4x supersampled anti-aliased RGBA icons at 16, 32, 48, and 128 px
 * using signed-distance shapes (rounded obsidian badge, teal trim brackets,
 * coral-red clip playhead/scissors highlight).
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.resolve(__dirname, '..', 'pod-help', 'assets');

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function blendOver(dst, src) {
  const sa = src[3] / 255;
  const da = dst[3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return [0, 0, 0, 0];
  const r = (src[0] * sa + dst[0] * da * (1 - sa)) / outA;
  const g = (src[1] * sa + dst[1] * da * (1 - sa)) / outA;
  const b = (src[2] * sa + dst[2] * da * (1 - sa)) / outA;
  return [r, g, b, outA * 255];
}

// Signed distance to a rounded rectangle centered at (cx, cy)
function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - r;
}

// Signed distance to a line segment from (ax, ay) to (bx, by)
function sdSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), py - (ay + b * vy));
}

// Signed distance to a triangle (p0, p1, p2)
function sdTriangle(px, py, x0, y0, x1, y1, x2, y2) {
  const e0x = x1 - x0, e0y = y1 - y0;
  const e1x = x2 - x1, e1y = y2 - y1;
  const e2x = x0 - x2, e2y = y0 - y2;
  const v0x = px - x0, v0y = py - y0;
  const v1x = px - x1, v1y = py - y1;
  const v2x = px - x2, v2y = py - y2;

  const pq0x = v0x - e0x * clamp((v0x * e0x + v0y * e0y) / (e0x * e0x + e0y * e0y), 0, 1);
  const pq0y = v0y - e0y * clamp((v0x * e0x + v0y * e0y) / (e0x * e0x + e0y * e0y), 0, 1);
  const pq1x = v1x - e1x * clamp((v1x * e1x + v1y * e1y) / (e1x * e1x + e1y * e1y), 0, 1);
  const pq1y = v1y - e1y * clamp((v1x * e1x + v1y * e1y) / (e1x * e1x + e1y * e1y), 0, 1);
  const pq2x = v2x - e2x * clamp((v2x * e2x + v2y * e2y) / (e2x * e2x + e2y * e2y), 0, 1);
  const pq2y = v2y - e2y * clamp((v2x * e2x + v2y * e2y) / (e2x * e2x + e2y * e2y), 0, 1);

  const s = Math.sign(e0x * e2y - e0y * e2x);
  const d0 = pq0x * pq0x + pq0y * pq0y;
  const d1 = pq1x * pq1x + pq1y * pq1y;
  const d2 = pq2x * pq2x + pq2y * pq2y;
  const c0 = s * (v0x * e0y - v0y * e0x);
  const c1 = s * (v1x * e1y - v1y * e1x);
  const c2 = s * (v2x * e2y - v2y * e2x);

  const minD = Math.min(d0, d1, d2);
  const minC = Math.min(c0, c1, c2);
  return -Math.sqrt(minD) * Math.sign(minC);
}

function samplePixel(nx, ny, pxSize) {
  const aa = 0.65 / pxSize; // crisp normalized anti-aliasing width

  // Outer rounded badge
  const dBg = sdRoundedBox(nx, ny, 0.5, 0.5, 0.45, 0.45, 0.14);
  const bgAlpha = 1 - smoothstep(-aa, aa, dBg);
  if (bgAlpha <= 0) return [0, 0, 0, 0];

  // Deep obsidian vertical + diagonal gradient
  const gradT = clamp(0.65 * ny + 0.35 * nx, 0, 1);
  let col = [
    mix(22, 10, gradT),
    mix(30, 15, gradT),
    mix(50, 26, gradT),
    bgAlpha * 255
  ];

  // Subtle top-left rim highlight
  const borderDist = Math.abs(dBg + 0.015) - 0.010;
  const borderAlpha = (1 - smoothstep(-aa, aa, borderDist)) * 0.28 * bgAlpha;
  if (borderAlpha > 0) {
    col = blendOver(col, [148, 163, 184, borderAlpha * 255]);
  }

  // Teal trim bracket Left "["
  const bThick = 0.032;
  const dLeftV = sdSegment(nx, ny, 0.20, 0.23, 0.20, 0.72) - bThick;
  const dLeftT = sdSegment(nx, ny, 0.20, 0.23, 0.30, 0.23) - bThick;
  const dLeftB = sdSegment(nx, ny, 0.20, 0.72, 0.30, 0.72) - bThick;
  const dLeft = Math.min(dLeftV, dLeftT, dLeftB);

  // Teal trim bracket Right "]"
  const dRightV = sdSegment(nx, ny, 0.80, 0.23, 0.80, 0.72) - bThick;
  const dRightT = sdSegment(nx, ny, 0.70, 0.23, 0.80, 0.23) - bThick;
  const dRightB = sdSegment(nx, ny, 0.70, 0.72, 0.80, 0.72) - bThick;
  const dRight = Math.min(dRightV, dRightT, dRightB);

  const dBrackets = Math.min(dLeft, dRight);
  const brAlpha = (1 - smoothstep(-aa, aa, dBrackets)) * bgAlpha;
  if (brAlpha > 0) {
    const teal = [45, 212, 191, brAlpha * 255];
    col = blendOver(col, teal);
  }

  // Center Coral-Red Play / Trim Triangle
  const dPlay = sdTriangle(nx, ny, 0.40, 0.32, 0.40, 0.63, 0.67, 0.475);
  const playAlpha = (1 - smoothstep(-aa, aa, dPlay)) * bgAlpha;
  if (playAlpha > 0) {
    const coralGrad = clamp((ny - 0.32) / 0.31, 0, 1);
    const coral = [
      mix(251, 225, coralGrad),
      mix(113, 29, coralGrad),
      mix(133, 72, coralGrad),
      playAlpha * 255
    ];
    col = blendOver(col, coral);
  }

  // Bottom trim timeline bar cleanly separated below brackets
  const dBar = sdSegment(nx, ny, 0.26, 0.82, 0.74, 0.82) - 0.018;
  const barAlpha = (1 - smoothstep(-aa, aa, dBar)) * 0.95 * bgAlpha;
  if (barAlpha > 0) {
    col = blendOver(col, [56, 189, 248, barAlpha * 255]);
  }

  return col;
}

// CRC32 table for PNG chunks
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function renderIcon(size) {
  const ss = 4; // 4x supersampling
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const nx = (x + (sx + 0.5) / ss) / size;
          const ny = (y + (sy + 0.5) / ss) / size;
          const c = samplePixel(nx, ny, size);
          const sa = c[3] / 255;
          r += c[0] * sa;
          g += c[1] * sa;
          b += c[2] * sa;
          a += c[3];
        }
      }
      const samples = ss * ss;
      const avgA = a / samples;
      const idx = (y * size + x) * 4;
      if (avgA > 0.5) {
        const inv = 255 / a;
        rgba[idx] = clamp(Math.round(r * inv), 0, 255);
        rgba[idx + 1] = clamp(Math.round(g * inv), 0, 255);
        rgba[idx + 2] = clamp(Math.round(b * inv), 0, 255);
        rgba[idx + 3] = clamp(Math.round(avgA), 0, 255);
      }
    }
  }
  return encodePNG(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  const filePath = path.join(OUT_DIR, `icon${size}.png`);
  fs.writeFileSync(filePath, png);
  console.log(`Generated ${filePath} (${png.length} bytes)`);
}

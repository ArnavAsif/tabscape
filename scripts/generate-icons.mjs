import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Pure-Node supersampled RGBA PNG generator for crisp Tabscape extension icons (16, 32, 48, 128)
// Visual identity: Rounded squircle in sunlit cream with vibrant Color Splash organic shapes (coral, amber, sky, violet, mint) + clean spark/window motif.

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - r;
}

function blendOver(dst, src) {
  const a = src[3];
  if (a <= 0) return dst;
  const outA = a + dst[3] * (1 - a);
  if (outA <= 0) return [0, 0, 0, 0];
  return [
    (src[0] * a + dst[0] * dst[3] * (1 - a)) / outA,
    (src[1] * a + dst[1] * dst[3] * (1 - a)) / outA,
    (src[2] * a + dst[2] * dst[3] * (1 - a)) / outA,
    outA,
  ];
}

function sampleIcon(u, v) {
  // u, v in [-1, 1]
  const squircle = sdRoundedBox(u, v, 0.88, 0.88, 0.34);
  if (squircle > 0.03) return [0, 0, 0, 0];
  const mask = 1 - smoothstep(-0.015, 0.015, squircle);

  // Warm sunlit ivory canvas base
  let col = [253, 249, 243, 1];

  // Flowing organic color splash blobs inside the squircle
  const blobs = [
    // Coral top-left wave
    { cx: -0.52, cy: -0.45, rx: 0.72, ry: 0.62, rgb: [255, 107, 107], alpha: 0.92 },
    // Warm amber top-right
    { cx: 0.48, cy: -0.42, rx: 0.64, ry: 0.58, rgb: [255, 184, 77], alpha: 0.9 },
    // Sky cyan bottom-left
    { cx: -0.42, cy: 0.52, rx: 0.68, ry: 0.6, rgb: [56, 189, 248], alpha: 0.88 },
    // Soft violet bottom-right
    { cx: 0.48, cy: 0.48, rx: 0.66, ry: 0.64, rgb: [167, 139, 250], alpha: 0.92 },
    // Fresh mint center-bottom accent
    { cx: 0.06, cy: 0.62, rx: 0.46, ry: 0.38, rgb: [52, 211, 153], alpha: 0.85 },
  ];

  for (const b of blobs) {
    const dx = (u - b.cx) / b.rx;
    const dy = (v - b.cy) / b.ry;
    const d = Math.hypot(dx, dy);
    const a = (1 - smoothstep(0.55, 1.05, d)) * b.alpha;
    if (a > 0) {
      col = blendOver(col, [b.rgb[0], b.rgb[1], b.rgb[2], a]);
    }
  }

  // Soft white translucent rounded dashboard card glyph in center
  const card = sdRoundedBox(u, v + 0.03, 0.46, 0.36, 0.14);
  const cardAlpha = (1 - smoothstep(-0.015, 0.015, card)) * 0.95;
  if (cardAlpha > 0) {
    col = blendOver(col, [255, 255, 255, cardAlpha]);
  }

  // Three colorful playful pill widgets inside the white card
  const pill1 = sdRoundedBox(u + 0.18, v - 0.04, 0.16, 0.11, 0.055);
  const p1a = 1 - smoothstep(-0.015, 0.015, pill1);
  if (p1a > 0) col = blendOver(col, [255, 107, 107, p1a]);

  const pill2 = sdRoundedBox(u - 0.18, v - 0.04, 0.16, 0.11, 0.055);
  const p2a = 1 - smoothstep(-0.015, 0.015, pill2);
  if (p2a > 0) col = blendOver(col, [56, 189, 248, p2a]);

  const pill3 = sdRoundedBox(u, v + 0.17, 0.34, 0.075, 0.045);
  const p3a = 1 - smoothstep(-0.015, 0.015, pill3);
  if (p3a > 0) col = blendOver(col, [124, 92, 250, p3a]);

  // Subtle top highlight pill (floating nav bar motif)
  const nav = sdRoundedBox(u, v - 0.48, 0.32, 0.065, 0.05);
  const navA = (1 - smoothstep(-0.015, 0.015, nav)) * 0.92;
  if (navA > 0) col = blendOver(col, [255, 255, 255, navA]);

  return [col[0], col[1], col[2], col[3] * mask];
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = size <= 32 ? 4 : 3;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss;
          const py = y + (sy + 0.5) / ss;
          const u = (px / size) * 2 - 1;
          const v = (py / size) * 2 - 1;
          const c = sampleIcon(u, v);
          r += c[0] * c[3];
          g += c[1] * c[3];
          b += c[2] * c[3];
          a += c[3];
        }
      }
      const samples = ss * ss;
      const outA = a / samples;
      const idx = (y * size + x) * 4;
      if (outA > 0.001) {
        rgba[idx] = Math.round(clamp01(r / a / 255) * 255);
        rgba[idx + 1] = Math.round(clamp01(g / a / 255) * 255);
        rgba[idx + 2] = Math.round(clamp01(b / a / 255) * 255);
        rgba[idx + 3] = Math.round(clamp01(outA) * 255);
      }
    }
  }
  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const png = renderIcon(size);
  fs.writeFileSync(path.join(outDir, `icon-${size}.png`), png);
  console.log(`Generated icons/icon-${size}.png (${png.length} bytes)`);
}

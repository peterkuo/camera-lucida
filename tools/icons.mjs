// Original minimalist optical prism & viewfinder icon for Camera Lucida.
// Drawn procedurally with zero external assets.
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
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((px - x1) * dx + (py - y1) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function blend(bg, fg, alpha) {
  const a = clamp01(alpha);
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

function drawIcon(n) {
  const bgDark = [23, 24, 22];      // #171816 charcoal darkroom
  const bgRing = [37, 39, 35];      // subtle optical lens bevel
  const brass = [200, 155, 82];     // #c89b52 warm optical brass
  const parchment = [242, 239, 232];// #f2efe8 tracing paper ivory
  const prismGlass = [148, 178, 168]; // subtle glass tint

  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2;
  const cy = n / 2;
  const u = n / 100; // normalized 0..100 coordinate unit

  // Equilateral optical prism centered slightly above middle
  const pTop = [cx, 25 * u];
  const pLeft = [27 * u, 69 * u];
  const pRight = [73 * u, 69 * u];

  // Signed area check for triangle fill
  const sign = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const inTriangle = (px, py, a, b, c) => {
    const d1 = sign(px, py, a[0], a[1], b[0], b[1]);
    const d2 = sign(px, py, b[0], b[1], c[0], c[1]);
    const d3 = sign(px, py, c[0], c[1], a[0], a[1]);
    const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
    const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
    return !(hasNeg && hasPos);
  };

  for (let y = 0; y < n; y++) {
    const rowOffset = y * (n * 3 + 1);
    data[rowOffset] = 0;
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let col = bgDark;

      // Subtle concentric radial darkening for depth
      const r = Math.hypot(px - cx, py - cy) / (n * 0.65);
      const v = clamp01(1 - r * r * 0.35);
      col = [Math.round(col[0] * (0.85 + 0.25 * v)), Math.round(col[1] * (0.85 + 0.25 * v)), Math.round(col[2] * (0.85 + 0.25 * v))];

      // Faint viewfinder corner brackets
      const m = 16 * u;
      const bl = 13 * u;
      const bw = 2.6 * u;
      const corners = [
        [m, m, m + bl, m], [m, m, m, m + bl],
        [n - m, m, n - m - bl, m], [n - m, m, n - m, m + bl],
        [m, n - m, m + bl, n - m], [m, n - m, m, n - m - bl],
        [n - m, n - m, n - m - bl, n - m], [n - m, n - m, n - m, n - m - bl]
      ];
      let dCorner = Infinity;
      for (const [x1, y1, x2, y2] of corners) {
        dCorner = Math.min(dCorner, distToSegment(px, py, x1, y1, x2, y2));
      }
      const aCorner = clamp01((bw * 0.5 + 0.9 - dCorner) / 1.4);
      if (aCorner > 0) col = blend(col, brass, aCorner * 0.85);

      // Subtle circular optical plate behind prism
      const ringDist = Math.abs(Math.hypot(px - cx, py - (cy + 2 * u)) - 31 * u);
      const aRing = clamp01((1.2 * u + 0.7 - ringDist) / 1.4);
      if (aRing > 0) col = blend(col, bgRing, aRing * 1.4);

      // Inner translucent paper plane / shadow rectangle tilted slightly
      if (inTriangle(px, py, pTop, pLeft, pRight)) {
        const grad = clamp01((py - 25 * u) / (44 * u));
        col = blend(col, prismGlass, 0.14 + (1 - grad) * 0.1);
      }

      // Dashed / delicate optical axis beam from top-left entering prism, exiting right onto paper line
      const dBeamIn = distToSegment(px, py, 14 * u, 42 * u, 38 * u, 49 * u);
      const dBeamOut = distToSegment(px, py, 62 * u, 49 * u, 86 * u, 60 * u);
      const dAxis = distToSegment(px, py, 38 * u, 49 * u, 62 * u, 49 * u);
      const aIn = clamp01((1.35 * u + 0.7 - dBeamIn) / 1.3);
      const aOut = clamp01((1.35 * u + 0.7 - dBeamOut) / 1.3);
      const aAxis = clamp01((1.0 * u + 0.6 - dAxis) / 1.2);
      if (aIn > 0) col = blend(col, brass, aIn * 0.9);
      if (aAxis > 0) col = blend(col, parchment, aAxis * 0.45);
      if (aOut > 0) col = blend(col, brass, aOut * 0.9);

      // Crisp prism edges
      const dEdge = Math.min(
        distToSegment(px, py, pTop[0], pTop[1], pLeft[0], pLeft[1]),
        distToSegment(px, py, pLeft[0], pLeft[1], pRight[0], pRight[1]),
        distToSegment(px, py, pRight[0], pRight[1], pTop[0], pTop[1])
      );
      const aEdge = clamp01((2.0 * u + 0.8 - dEdge) / 1.3);
      if (aEdge > 0) col = blend(col, parchment, aEdge * 0.96);

      // Tiny baseline ruler / paper edge tick under prism
      const dBase = distToSegment(px, py, 30 * u, 79 * u, 70 * u, 79 * u);
      const aBase = clamp01((1.0 * u + 0.6 - dBase) / 1.2);
      if (aBase > 0) col = blend(col, brass, aBase * 0.55);

      const off = rowOffset + 1 + x * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }

  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  writeFileSync(`icons/app-${n}.png`, drawIcon(n));
}
console.log('Generated camera-lucida icons: 180, 192, 512');

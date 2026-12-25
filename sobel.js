'use strict';

// Pure JavaScript Sobel edge extraction with gentle 3x3 box-gaussian denoising
// and cached gradient magnitudes for responsive threshold adjustment offline.
(function (root) {
  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  function computeEdgeMap(pixels, width, height) {
    const count = width * height;
    const gray = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const o = i * 4;
      const a = pixels[o + 3] / 255;
      // Composite transparent regions onto white so alpha silhouettes produce clean edges.
      const r = pixels[o] * a + 255 * (1 - a);
      const g = pixels[o + 1] * a + 255 * (1 - a);
      const b = pixels[o + 2] * a + 255 * (1 - a);
      gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    }

    // Light 3x3 Gaussian blur [1 2 1; 2 4 2; 1 2 1] / 16 to suppress sensor/paper grain.
    const smooth = new Float32Array(count);
    for (let y = 0; y < height; y++) {
      const y0 = y > 0 ? y - 1 : 0;
      const y2 = y < height - 1 ? y + 1 : height - 1;
      for (let x = 0; x < width; x++) {
        const x0 = x > 0 ? x - 1 : 0;
        const x2 = x < width - 1 ? x + 1 : width - 1;
        smooth[y * width + x] = (
          gray[y0 * width + x0] + 2 * gray[y0 * width + x] + gray[y0 * width + x2] +
          2 * gray[y * width + x0] + 4 * gray[y * width + x] + 2 * gray[y * width + x2] +
          gray[y2 * width + x0] + 2 * gray[y2 * width + x] + gray[y2 * width + x2]
        ) * 0.0625;
      }
    }

    const raw = new Float32Array(count);
    let maxGrad = 0;
    for (let y = 1; y < height - 1; y++) {
      const row0 = (y - 1) * width;
      const row1 = y * width;
      const row2 = (y + 1) * width;
      for (let x = 1; x < width - 1; x++) {
        const tl = smooth[row0 + x - 1];
        const tc = smooth[row0 + x];
        const tr = smooth[row0 + x + 1];
        const ml = smooth[row1 + x - 1];
        const mr = smooth[row1 + x + 1];
        const bl = smooth[row2 + x - 1];
        const bc = smooth[row2 + x];
        const br = smooth[row2 + x + 1];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.hypot(gx, gy);
        raw[row1 + x] = mag;
        if (mag > maxGrad) maxGrad = mag;
      }
    }

    // Normalize gradient strengths into 0..255 (capped denominator so faint sketches stay crisp).
    const scale = maxGrad > 32 ? 255 / Math.min(maxGrad, 680) : 255 / 120;
    const grad = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const v = Math.round(raw[i] * scale);
      grad[i] = v > 255 ? 255 : v;
    }

    return { width, height, grad, maxGrad };
  }

  function renderEdgePixels(edgeMap, threshold, inkMode, outBuffer) {
    const { width, height, grad } = edgeMap;
    const count = width * height;
    const out = outBuffer || new Uint8ClampedArray(count * 4);
    const t = Math.max(4, Math.min(220, Number(threshold) || 48));
    const feather = Math.max(10, t * 0.45);
    const low = Math.max(0, t - feather * 0.55);
    const high = t + feather * 0.85;
    const invSpan = 1 / Math.max(1, high - low);

    const isLight = inkMode === 'light';
    const isPaper = inkMode === 'paper';
    const inkR = isLight ? 255 : 22;
    const inkG = isLight ? 251 : 24;
    const inkB = isLight ? 240 : 21;

    for (let i = 0; i < count; i++) {
      const g = grad[i];
      let strength = 0;
      if (g > low) {
        if (g >= high) strength = 1;
        else {
          const u = (g - low) * invSpan;
          strength = u * u * (3 - 2 * u); // smoothstep anti-aliased stroke
        }
      }
      const o = i * 4;
      if (isPaper) {
        const bgR = 247, bgG = 244, bgB = 236;
        out[o] = clampByte(bgR + (inkR - bgR) * strength);
        out[o + 1] = clampByte(bgG + (inkG - bgG) * strength);
        out[o + 2] = clampByte(bgB + (inkB - bgB) * strength);
        out[o + 3] = 255;
      } else {
        out[o] = inkR;
        out[o + 1] = inkG;
        out[o + 2] = inkB;
        out[o + 3] = clampByte(Math.round(strength * 255));
      }
    }
    return out;
  }

  const api = { computeEdgeMap, renderEdgePixels };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SobelEdge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

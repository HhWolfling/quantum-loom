/**
 * Quantum Loom — Zero-Dependency Canvas Capture (PNG + 5s Looping GIF89a)
 * Shared by Modules 01, 02, 03 (and future modules). Works on file:// and http://.
 */
(() => {
  'use strict';

  /* ── 1. Perceptual Obsidian-to-Gold 256-Color Palette ─────────────────── */
  function buildMineralPalette() {
    const pal = new Uint8Array(256 * 3);
    let idx = 0;

    const push = (r, g, b) => {
      if (idx >= 256) return;
      pal[idx * 3] = Math.max(0, Math.min(255, Math.round(r)));
      pal[idx * 3 + 1] = Math.max(0, Math.min(255, Math.round(g)));
      pal[idx * 3 + 2] = Math.max(0, Math.min(255, Math.round(b)));
      idx++;
    };

    const addRamp = (stops, count) => {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : i / (count - 1);
        const pos = t * (stops.length - 1);
        const j = Math.min(stops.length - 2, Math.floor(pos));
        const f = pos - j;
        const a = stops[j];
        const b = stops[j + 1];
        push(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
      }
    };

    // 180 nonlinear dark-weighted RGB cube entries (smooth shadows & midtones)
    const rg = [5, 18, 46, 98, 172, 255];
    const bl = [8, 28, 72, 152, 255];
    for (let r = 0; r < rg.length; r++) {
      for (let g = 0; g < rg.length; g++) {
        for (let b = 0; b < bl.length; b++) {
          push(rg[r], rg[g], bl[b]);
        }
      }
    }

    // 76 dedicated Quantum Loom mineral ramps (obsidian, amethyst, gold, cyan, blood-orange)
    addRamp([[5, 5, 8], [21, 24, 41], [58, 40, 96], [146, 92, 58], [230, 194, 91], [255, 248, 224]], 30);
    addRamp([[5, 5, 8], [42, 16, 68], [104, 24, 118], [214, 48, 36], [245, 96, 36], [255, 224, 162]], 26);
    addRamp([[5, 5, 8], [18, 48, 66], [56, 164, 182], [77, 238, 234], [125, 226, 209], [228, 254, 255]], 20);

    return pal;
  }

  const PALETTE = buildMineralPalette();
  const COLOR_CACHE = new Int16Array(32768).fill(-1);

  function nearestColor(r, g, b) {
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const cached = COLOR_CACHE[key];
    if (cached !== -1) return cached;

    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < 256; i++) {
      const dr = r - PALETTE[i * 3];
      const dg = g - PALETTE[i * 3 + 1];
      const db = b - PALETTE[i * 3 + 2];
      // Perceptual luminance weighting
      const dist = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    COLOR_CACHE[key] = best;
    return best;
  }

  function quantizeRGBA(rgba) {
    const count = rgba.length >> 2;
    const indices = new Uint8Array(count);
    for (let i = 0, p = 0; i < count; i++, p += 4) {
      indices[i] = nearestColor(rgba[p], rgba[p + 1], rgba[p + 2]);
    }
    return indices;
  }

  /* ── 2. Spec-Compliant GIF89a + LZW Encoder ───────────────────────────── */
  function encodeGIF(width, height, frames, delayCs) {
    const out = [];
    const pushStr = (s) => {
      for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    };
    const pushU16 = (v) => {
      out.push(v & 0xff, (v >> 8) & 0xff);
    };

    // Header & Logical Screen Descriptor (256-color Global Color Table)
    pushStr('GIF89a');
    pushU16(width);
    pushU16(height);
    out.push(0xf7, 0x00, 0x00);

    // Global Color Table (768 bytes)
    for (let i = 0; i < PALETTE.length; i++) out.push(PALETTE[i]);

    // Netscape 2.0 Application Extension (infinite loop)
    out.push(0x21, 0xff, 0x0b);
    pushStr('NETSCAPE2.0');
    out.push(0x03, 0x01, 0x00, 0x00, 0x00);

    // Reusable LZW open-addressing hash table
    const TABLE_SIZE = 8192;
    const TABLE_MASK = TABLE_SIZE - 1;
    const keys = new Int32Array(TABLE_SIZE);
    const vals = new Uint16Array(TABLE_SIZE);
    const sub = new Uint8Array(255);

    for (let f = 0; f < frames.length; f++) {
      const pixels = frames[f];

      // Graphic Control Extension
      out.push(0x21, 0xf9, 0x04, 0x04);
      pushU16(delayCs);
      out.push(0x00, 0x00);

      // Image Descriptor
      out.push(0x2c);
      pushU16(0);
      pushU16(0);
      pushU16(width);
      pushU16(height);
      out.push(0x00);

      // LZW Image Data (minCodeSize = 8)
      const minCodeSize = 8;
      const clearCode = 256;
      const eoiCode = 257;
      out.push(minCodeSize);

      let bitBuf = 0;
      let bitCnt = 0;
      let subLen = 0;

      const flushSub = () => {
        if (subLen > 0) {
          out.push(subLen);
          for (let i = 0; i < subLen; i++) out.push(sub[i]);
          subLen = 0;
        }
      };

      const writeCode = (code, size) => {
        bitBuf |= code << bitCnt;
        bitCnt += size;
        while (bitCnt >= 8) {
          sub[subLen++] = bitBuf & 0xff;
          bitBuf >>= 8;
          bitCnt -= 8;
          if (subLen === 255) flushSub();
        }
      };

      keys.fill(-1);
      let codeSize = minCodeSize + 1; // 9
      let nextCode = eoiCode + 1;     // 258
      writeCode(clearCode, codeSize);

      let prefix = pixels[0];
      for (let i = 1; i < pixels.length; i++) {
        const k = pixels[i];
        const key = (prefix << 8) | k;
        let h = ((key * 2654435761) >>> 19) & TABLE_MASK;
        while (keys[h] !== -1 && keys[h] !== key) {
          h = (h + 1) & TABLE_MASK;
        }

        if (keys[h] === key) {
          prefix = vals[h];
        } else {
          writeCode(prefix, codeSize);
          if (nextCode < 4096) {
            keys[h] = key;
            vals[h] = nextCode++;
            // Encoder runs 1 code ahead of decoder; bump bit width when nextCode exceeds 2^codeSize
            if (nextCode > (1 << codeSize) && codeSize < 12) {
              codeSize++;
            }
          } else {
            writeCode(clearCode, codeSize);
            keys.fill(-1);
            codeSize = minCodeSize + 1;
            nextCode = eoiCode + 1;
          }
          prefix = k;
        }
      }

      writeCode(prefix, codeSize);
      writeCode(eoiCode, codeSize);
      if (bitCnt > 0) {
        sub[subLen++] = bitBuf & 0xff;
      }
      flushSub();
      out.push(0x00); // Block terminator
    }

    out.push(0x3b); // GIF Trailer
    return new Uint8Array(out);
  }

  /* ── 3. Download Helpers & Public API ─────────────────────────────────── */
  function triggerDownload(url, filename, revoke = false) {
    const a = document.createElement('a');
    a.download = filename;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  let activeRecording = false;

  const QuantumCapture = {
    png(canvas, baseName = 'quantum-loom') {
      if (!canvas) return;
      triggerDownload(canvas.toDataURL('image/png'), `${baseName}.png`, false);
    },

    gif5s(canvas, button, baseName = 'quantum-loom', opts = {}) {
      if (!canvas || activeRecording) return;
      activeRecording = true;

      const durationMs = opts.durationMs || 5000;
      const fps = opts.fps || 15;
      const intervalMs = Math.round(1000 / fps);
      const delayCs = Math.max(2, Math.round(100 / fps));
      const totalFrames = Math.round(durationMs / intervalMs);
      const maxWidth = opts.maxWidth || 520;

      const srcW = canvas.width || 640;
      const srcH = canvas.height || 400;
      const scale = Math.min(1, maxWidth / srcW);
      const w = Math.max(64, Math.round(srcW * scale));
      const h = Math.max(64, Math.round(srcH * scale));

      const scratch = document.createElement('canvas');
      scratch.width = w;
      scratch.height = h;
      const sCtx = scratch.getContext('2d', { willReadFrequently: true });

      const frames = [];
      const originalText = button ? button.textContent : '';
      if (button) {
        button.disabled = true;
        button.setAttribute('aria-pressed', 'true');
      }

      const startMs = performance.now();
      let captured = 0;

      const grabFrame = () => {
        sCtx.drawImage(canvas, 0, 0, w, h);
        const rgba = sCtx.getImageData(0, 0, w, h).data;
        frames.push(quantizeRGBA(rgba));
        captured++;

        const remaining = Math.max(0, (durationMs - (performance.now() - startMs)) / 1000);
        if (button) button.textContent = `Rec ${remaining.toFixed(1)}s`;

        if (captured < totalFrames) {
          setTimeout(grabFrame, intervalMs);
        } else {
          if (button) button.textContent = 'Encoding…';
          // Yield one frame so "Encoding…" paints before LZW runs
          setTimeout(() => {
            try {
              const bytes = encodeGIF(w, h, frames, delayCs);
              const blob = new Blob([bytes], { type: 'image/gif' });
              const url = URL.createObjectURL(blob);
              triggerDownload(url, `${baseName}.gif`, true);
            } finally {
              if (button) {
                button.disabled = false;
                button.setAttribute('aria-pressed', 'false');
                button.textContent = originalText;
              }
              activeRecording = false;
            }
          }, 24);
        }
      };

      grabFrame();
    },

    // Exposed for automated verification
    _encodeGIF: encodeGIF,
    _quantizeRGBA: quantizeRGBA
  };

  window.QuantumCapture = QuantumCapture;
})();

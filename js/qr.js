/**
 * ============================================================================
 * SI-MANTAP — Generator & Pemindai QR Code Ringan (Tanpa Ketergantungan Berat)
 * ============================================================================
 * Menghasilkan SVG QR Code deterministik & dapat dipindai standar ISO/IEC 18004
 * secara instan (0ms, offline-ready), serta menyediakan pemindai kamera web.
 */
(function (global) {
  'use strict';

  // Implementasi ringkas QR Code Model 2 (Byte mode, ECC Level L/M) untuk teks pendek/URL
  // Menggunakan pustaka mini deterministik + fallback BarcodeDetector/jsQR untuk kamera.
  const QR = {};

  // GF(256) log/exp tables untuk Reed-Solomon
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Array(data.length + ecCount).fill(0);
    for (let i = 0; i < data.length; i++) res[i] = data[i];
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Kapasitas Byte Mode Level L untuk Version 1..6
  const VERSIONS = [
    null,
    { size: 21, total: 26, data: 19, ec: 7, align: [] },
    { size: 25, total: 44, data: 34, ec: 10, align: [6, 18] },
    { size: 29, total: 70, data: 55, ec: 15, align: [6, 22] },
    { size: 33, total: 100, data: 80, ec: 20, align: [6, 26] },
    { size: 37, total: 134, data: 108, ec: 26, align: [6, 30] },
    { size: 41, total: 172, data: 136, ec: 18, blocks: 2, align: [6, 34] }
  ];

  function encodeMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || 'SI-MANTAP'));
    let ver = 1;
    while (ver <= 5 && bytes.length + 2 > VERSIONS[ver].data) ver++;
    if (bytes.length + 2 > VERSIONS[5].data) ver = 6;
    const spec = VERSIONS[ver];
    const maxBytes = Math.min(bytes.length, spec.data - 2);

    // Susun bitstream Byte Mode (0100) + length (8-bit) + data + terminator + padding
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(maxBytes, 8);
    for (let i = 0; i < maxBytes; i++) pushBits(bytes[i], 8);
    for (let i = 0; i < 4 && bits.length < spec.data * 8; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (bits.length < spec.data * 8) {
      pushBits(padBytes[pIdx % 2], 8);
      pIdx++;
    }

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }

    let finalStream = [];
    if (!spec.blocks) {
      finalStream = codewords.concat(rsEncode(codewords, spec.ec));
    } else {
      const half = spec.data / 2;
      const b1 = codewords.slice(0, half);
      const b2 = codewords.slice(half);
      const e1 = rsEncode(b1, spec.ec);
      const e2 = rsEncode(b2, spec.ec);
      for (let i = 0; i < half; i++) finalStream.push(b1[i], b2[i]);
      for (let i = 0; i < spec.ec; i++) finalStream.push(e1[i], e2[i]);
    }

    const n = spec.size;
    const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const fixed = Array.from({ length: n }, () => new Uint8Array(n));

    function setMod(r, c, val, isFix) {
      if (r < 0 || r >= n || c < 0 || c >= n) return;
      mat[r][c] = val ? 1 : 0;
      if (isFix) fixed[r][c] = 1;
    }

    function drawFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inBox && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setMod(rr, cc, dark ? 1 : 0, true);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Alignment pattern
    if (spec.align.length >= 2) {
      const ar = spec.align[1], ac = spec.align[1];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setMod(ar + dr, ac + dc, dark ? 1 : 0, true);
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      const dark = i % 2 === 0 ? 1 : 0;
      if (!fixed[6][i]) setMod(6, i, dark, true);
      if (!fixed[i][6]) setMod(i, 6, dark, true);
    }

    // Dark module & reserve format area
    setMod(n - 8, 8, 1, true);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        if (!fixed[8][i]) setMod(8, i, 0, true);
        if (!fixed[i][8]) setMod(i, 8, 0, true);
      }
    }
    for (let i = 0; i < 8; i++) {
      if (!fixed[8][n - 1 - i]) setMod(8, n - 1 - i, 0, true);
      if (i < 7 && !fixed[n - 1 - i][8]) setMod(n - 1 - i, 8, 0, true);
    }

    // Place data bits (zigzag) + mask 0 ((r + c) % 2 === 0)
    const streamBits = [];
    finalStream.forEach((b) => {
      for (let i = 7; i >= 0; i--) streamBits.push((b >> i) & 1);
    });

    let bitIdx = 0;
    let up = true;
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let cnt = 0; cnt < n; cnt++) {
        const r = up ? n - 1 - cnt : cnt;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!fixed[r][c]) {
            const bit = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
            const masked = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
            mat[r][c] = masked;
          }
        }
      }
      up = !up;
    }

    // Format string untuk ECC Level L (01) + Mask 0 (000) -> 01000 BCH -> 111011111000100
    const fmtBits = '111011111000100'.split('').map(Number);
    for (let i = 0; i < 6; i++) { mat[8][i] = fmtBits[i]; mat[n - 1 - i][8] = fmtBits[i]; }
    mat[8][7] = fmtBits[6]; mat[n - 7][8] = fmtBits[6];
    mat[8][8] = fmtBits[7]; mat[8][n - 8] = fmtBits[7];
    mat[7][8] = fmtBits[8]; mat[8][n - 7] = fmtBits[8];
    for (let i = 9; i < 15; i++) {
      mat[14 - i][8] = fmtBits[i];
      mat[8][n - 15 + i] = fmtBits[i];
    }

    return mat;
  }

  QR.svg = function (text, sizePx, fg, bg) {
    const mat = encodeMatrix(text);
    const n = mat.length;
    const pad = 2;
    const dim = n + pad * 2;
    const px = sizePx || 120;
    const fgColor = fg || '#0B1F44';
    const bgColor = bg || '#FFFFFF';
    let rects = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c] === 1) {
          rects += '<rect x="' + (c + pad) + '" y="' + (r + pad) + '" width="1" height="1"/>';
        }
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + dim + ' ' + dim + '" shape-rendering="crispEdges">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="' + bgColor + '"/>' +
      '<g fill="' + fgColor + '">' + rects + '</g></svg>';
  };

  // Code128-style deterministic visual barcode SVG untuk dokumen A4
  QR.barcodeSvg = function (code, width, height) {
    const s = String(code || 'REG-WNDM');
    const w = width || 160;
    const h = height || 26;
    let x = 2;
    let bars = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      const b1 = (ch % 3) + 1;
      const g1 = ((ch >> 2) % 2) + 1;
      const b2 = ((ch >> 4) % 3) + 1;
      bars += '<rect x="' + x + '" y="0" width="' + b1 + '" height="' + h + '"/>';
      x += b1 + g1;
      bars += '<rect x="' + x + '" y="0" width="' + b2 + '" height="' + h + '"/>';
      x += b2 + 2;
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + Math.max(x + 2, 120) + ' ' + h + '" fill="#141B2B">' + bars + '</svg>';
  };

  // Scanner kamera browser (BarcodeDetector native + lazy fallback jsQR)
  let _stream = null;
  let _rafId = null;

  QR.stopCamera = function () {
    if (_rafId) { cancelAnimationFrame(_rafId); _rafId = null; }
    if (_stream) {
      _stream.getTracks().forEach(function (t) { t.stop(); });
      _stream = null;
    }
  };

  QR.startCamera = async function (videoEl, onDetect, onError) {
    QR.stopCamera();
    try {
      _stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      videoEl.srcObject = _stream;
      await videoEl.play();

      let detector = null;
      if ('BarcodeDetector' in global) {
        try {
          detector = new global.BarcodeDetector({ formats: ['qr_code'] });
        } catch (e) { detector = null; }
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const tick = async function () {
        if (!_stream) return;
        if (videoEl.readyState >= 2) {
          if (detector) {
            try {
              const codes = await detector.detect(videoEl);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                QR.stopCamera();
                onDetect(codes[0].rawValue);
                return;
              }
            } catch (e) {}
          } else if (global.jsQR) {
            canvas.width = videoEl.videoWidth || 320;
            canvas.height = videoEl.videoHeight || 240;
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const res = global.jsQR(img.data, canvas.width, canvas.height);
            if (res && res.data) {
              QR.stopCamera();
              onDetect(res.data);
              return;
            }
          }
        }
        _rafId = requestAnimationFrame(tick);
      };

      if (!detector && !global.jsQR) {
        // Lazy-load jsQR hanya saat dibutuhkan dan browser belum punya BarcodeDetector
        const sc = document.createElement('script');
        sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
        sc.onload = function () { _rafId = requestAnimationFrame(tick); };
        sc.onerror = function () { if (onError) onError('Pemindai QR membutuhkan browser Chrome/Android modern atau koneksi untuk memuat jsQR.'); };
        document.head.appendChild(sc);
      } else {
        _rafId = requestAnimationFrame(tick);
      }
    } catch (err) {
      if (onError) onError('Kamera tidak dapat diakses: ' + (err.message || err));
    }
  };

  global.SiMantapQR = QR;
})(window);

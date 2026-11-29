/**
 * Pure-JS zero-dependency baseline JPEG (ITU-T T.81 / JFIF DCTDecode) encoder
 * + destructive pixel-burn rasterizer for isomorphic Browser & Node >= 20 execution.
 */

const ZIGZAG = new Uint8Array([
   0,  1,  5,  6, 14, 15, 27, 28,
   2,  4,  7, 13, 16, 26, 29, 42,
   3,  8, 12, 17, 25, 30, 41, 43,
   9, 11, 18, 24, 31, 40, 44, 53,
  10, 19, 23, 32, 39, 45, 52, 54,
  20, 22, 33, 38, 46, 51, 55, 60,
  21, 34, 37, 47, 50, 56, 59, 61,
  35, 36, 48, 49, 57, 58, 62, 63,
]);

const STD_LUM_QUANT = [
  16, 11, 10, 16,  24,  40,  51,  61,
  12, 12, 14, 19,  26,  58,  60,  55,
  14, 13, 16, 24,  40,  57,  69,  56,
  14, 17, 22, 29,  51,  87,  80,  62,
  18, 22, 37, 56,  68, 109, 103,  77,
  24, 35, 55, 64,  81, 104, 113,  92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103,  99,
];

const STD_CHR_QUANT = [
  17, 18, 24, 47, 99, 99, 99, 99,
  18, 21, 26, 66, 99, 99, 99, 99,
  24, 26, 56, 99, 99, 99, 99, 99,
  47, 66, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
];

const STD_DC_LUM_NRCODES = [0, 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const STD_DC_LUM_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const STD_DC_CHR_NRCODES = [0, 0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
const STD_DC_CHR_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const STD_AC_LUM_NRCODES = [0, 0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d];
const STD_AC_LUM_VALUES = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07,
  0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0,
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49,
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69,
  0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7,
  0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5,
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];

const STD_AC_CHR_NRCODES = [0, 0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77];
const STD_AC_CHR_VALUES = [
  0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71,
  0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91, 0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0,
  0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25, 0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26,
  0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48,
  0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68,
  0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87,
  0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5,
  0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3,
  0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda,
  0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];

function buildHuffmanTable(nrcodes, values) {
  const table = new Array(256);
  let pos = 0;
  let code = 0;
  for (let k = 1; k <= 16; k++) {
    for (let j = 1; j <= nrcodes[k]; j++) {
      table[values[pos]] = [code, k];
      pos++;
      code++;
    }
    code <<= 1;
  }
  return table;
}

const YDC_HT = buildHuffmanTable(STD_DC_LUM_NRCODES, STD_DC_LUM_VALUES);
const UVDC_HT = buildHuffmanTable(STD_DC_CHR_NRCODES, STD_DC_CHR_VALUES);
const YAC_HT = buildHuffmanTable(STD_AC_LUM_NRCODES, STD_AC_LUM_VALUES);
const UVAC_HT = buildHuffmanTable(STD_AC_CHR_NRCODES, STD_AC_CHR_VALUES);

const COS_TABLE = (() => {
  const t = new Float64Array(64);
  for (let u = 0; u < 8; u++) {
    for (let x = 0; x < 8; x++) {
      t[u * 8 + x] = Math.cos(((2 * x + 1) * u * Math.PI) / 16);
    }
  }
  return t;
})();

function buildQuantTable(base, quality) {
  const q = Math.max(1, Math.min(100, Math.round(quality)));
  const scale = q < 50 ? Math.floor(5000 / q) : 200 - q * 2;
  const qt = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    let v = Math.floor((base[i] * scale + 50) / 100);
    if (v < 1) v = 1;
    if (v > 255) v = 255;
    qt[ZIGZAG[i]] = v;
  }
  return qt;
}

function fdctAndQuantize(block, qtZigzag, outZigzag) {
  const tmp = new Float64Array(64);
  for (let y = 0; y < 8; y++) {
    for (let u = 0; u < 8; u++) {
      let sum = 0;
      for (let x = 0; x < 8; x++) {
        sum += block[y * 8 + x] * COS_TABLE[u * 8 + x];
      }
      tmp[y * 8 + u] = sum * (u === 0 ? Math.SQRT1_2 * 0.5 : 0.5);
    }
  }
  for (let u = 0; u < 8; u++) {
    for (let v = 0; v < 8; v++) {
      let sum = 0;
      for (let y = 0; y < 8; y++) {
        sum += tmp[y * 8 + u] * COS_TABLE[v * 8 + y];
      }
      const coeff = sum * (v === 0 ? Math.SQRT1_2 * 0.5 : 0.5);
      const zz = ZIGZAG[v * 8 + u];
      outZigzag[zz] = Math.round(coeff / qtZigzag[zz]);
    }
  }
}

function magnitudeBits(val) {
  const absVal = val < 0 ? -val : val;
  let nbits = 0;
  let tmp = absVal;
  while (tmp > 0) {
    nbits++;
    tmp >>= 1;
  }
  const amplitude = val < 0 ? val + ((1 << nbits) - 1) : val;
  return [amplitude, nbits];
}

/**
 * Encodes RGB or RGBA pixels into a baseline JFIF JPEG (`DCTDecode` compatible).
 * @param {Uint8Array} pixels - RGB (length = w*h*3) or RGBA (length = w*h*4)
 * @param {number} width
 * @param {number} height
 * @param {number} [quality=88]
 * @returns {Uint8Array}
 */
export function encodeRgbToJpeg(pixels, width, height, quality = 88) {
  if (width <= 0 || height <= 0) {
    throw new RangeError('JPEG width and height must be positive integers');
  }
  const channels = pixels.length === width * height * 4 ? 4 : 3;
  if (pixels.length < width * height * channels) {
    throw new RangeError('Pixel buffer too small for specified width and height');
  }

  const yQt = buildQuantTable(STD_LUM_QUANT, quality);
  const uvQt = buildQuantTable(STD_CHR_QUANT, quality);

  const bytes = [];
  const pushByte = (b) => bytes.push(b & 0xff);
  const pushWord = (w) => {
    bytes.push((w >> 8) & 0xff, w & 0xff);
  };

  // SOI
  pushWord(0xffd8);

  // APP0 JFIF
  pushWord(0xffe0);
  pushWord(16);
  for (const c of [0x4a, 0x46, 0x49, 0x46, 0x00]) pushByte(c); // "JFIF\0"
  pushByte(1);
  pushByte(1);
  pushByte(1); // DPI units
  pushWord(144);
  pushWord(144);
  pushByte(0);
  pushByte(0);

  // DQT
  pushWord(0xffdb);
  pushWord(2 + 65 + 65);
  pushByte(0);
  for (let i = 0; i < 64; i++) pushByte(yQt[i]);
  pushByte(1);
  for (let i = 0; i < 64; i++) pushByte(uvQt[i]);

  // SOF0 (Baseline DCT, 4:4:4 sampling for crisp redacted edges!)
  pushWord(0xffc0);
  pushWord(17);
  pushByte(8);
  pushWord(height);
  pushWord(width);
  pushByte(3);
  pushByte(1); pushByte(0x11); pushByte(0);
  pushByte(2); pushByte(0x11); pushByte(1);
  pushByte(3); pushByte(0x11); pushByte(1);

  // DHT
  const writeHuffSegment = (htId, nrcodes, values) => {
    pushByte(htId);
    for (let i = 1; i <= 16; i++) pushByte(nrcodes[i]);
    for (let i = 0; i < values.length; i++) pushByte(values[i]);
  };
  pushWord(0xffc4);
  pushWord(
    2 +
      (1 + 16 + STD_DC_LUM_VALUES.length) +
      (1 + 16 + STD_AC_LUM_VALUES.length) +
      (1 + 16 + STD_DC_CHR_VALUES.length) +
      (1 + 16 + STD_AC_CHR_VALUES.length)
  );
  writeHuffSegment(0x00, STD_DC_LUM_NRCODES, STD_DC_LUM_VALUES);
  writeHuffSegment(0x10, STD_AC_LUM_NRCODES, STD_AC_LUM_VALUES);
  writeHuffSegment(0x01, STD_DC_CHR_NRCODES, STD_DC_CHR_VALUES);
  writeHuffSegment(0x11, STD_AC_CHR_NRCODES, STD_AC_CHR_VALUES);

  // SOS
  pushWord(0xffda);
  pushWord(12);
  pushByte(3);
  pushByte(1); pushByte(0x00);
  pushByte(2); pushByte(0x11);
  pushByte(3); pushByte(0x11);
  pushByte(0);
  pushByte(63);
  pushByte(0);

  let bitBuf = 0;
  let bitCount = 0;
  const writeBits = (code, len) => {
    bitBuf = (bitBuf << len) | (code & ((1 << len) - 1));
    bitCount += len;
    while (bitCount >= 8) {
      bitCount -= 8;
      const b = (bitBuf >>> bitCount) & 0xff;
      pushByte(b);
      if (b === 0xff) pushByte(0x00);
    }
  };

  const encodeDu = (duZigzag, prevDc, dcHt, acHt) => {
    const diff = duZigzag[0] - prevDc;
    if (diff === 0) {
      writeBits(dcHt[0][0], dcHt[0][1]);
    } else {
      const [amp, nbits] = magnitudeBits(diff);
      writeBits(dcHt[nbits][0], dcHt[nbits][1]);
      writeBits(amp, nbits);
    }

    let end0pos = 63;
    while (end0pos > 0 && duZigzag[end0pos] === 0) end0pos--;
    if (end0pos === 0) {
      writeBits(acHt[0x00][0], acHt[0x00][1]);
      return duZigzag[0];
    }

    let i = 1;
    while (i <= end0pos) {
      const startPos = i;
      while (duZigzag[i] === 0 && i <= end0pos) i++;
      let nrZeroes = i - startPos;
      while (nrZeroes >= 16) {
        writeBits(acHt[0xf0][0], acHt[0xf0][1]);
        nrZeroes -= 16;
      }
      const [amp, nbits] = magnitudeBits(duZigzag[i]);
      const sym = (nrZeroes << 4) | nbits;
      writeBits(acHt[sym][0], acHt[sym][1]);
      writeBits(amp, nbits);
      i++;
    }
    if (end0pos !== 63) {
      writeBits(acHt[0x00][0], acHt[0x00][1]);
    }
    return duZigzag[0];
  };

  const yBlock = new Float64Array(64);
  const uBlock = new Float64Array(64);
  const vBlock = new Float64Array(64);
  const zzOut = new Int32Array(64);

  let dcY = 0;
  let dcU = 0;
  let dcV = 0;

  for (let by = 0; by < height; by += 8) {
    for (let bx = 0; bx < width; bx += 8) {
      for (let py = 0; py < 8; py++) {
        const sy = Math.min(by + py, height - 1);
        for (let px = 0; px < 8; px++) {
          const sx = Math.min(bx + px, width - 1);
          const idx = (sy * width + sx) * channels;
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];
          const k = py * 8 + px;
          yBlock[k] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
          uBlock[k] = -0.168736 * r - 0.331264 * g + 0.5 * b;
          vBlock[k] = 0.5 * r - 0.418688 * g - 0.081312 * b;
        }
      }
      fdctAndQuantize(yBlock, yQt, zzOut);
      dcY = encodeDu(zzOut, dcY, YDC_HT, YAC_HT);
      fdctAndQuantize(uBlock, uvQt, zzOut);
      dcU = encodeDu(zzOut, dcU, UVDC_HT, UVAC_HT);
      fdctAndQuantize(vBlock, uvQt, zzOut);
      dcV = encodeDu(zzOut, dcV, UVDC_HT, UVAC_HT);
    }
  }

  if (bitCount > 0) {
    writeBits((1 << (8 - bitCount)) - 1, 8 - bitCount);
  }

  // EOI
  pushWord(0xffd9);
  return new Uint8Array(bytes);
}

// Compact 5x7 uppercase/ASCII bitmap glyphs for deterministic headless page rendering & watermarks
const GLYPHS_5X7 = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  'A': [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'B': [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  'C': [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  'D': [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
  'E': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  'F': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  'G': [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  'H': [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'I': [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  'J': [0x07, 0x02, 0x02, 0x02, 0x12, 0x12, 0x0c],
  'K': [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  'L': [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  'M': [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  'N': [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  'O': [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'P': [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  'Q': [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  'R': [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  'S': [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  'T': [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  'U': [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'V': [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  'W': [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  'X': [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  'Y': [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  'Z': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x06, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  '-': [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  ':': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
};

function drawBitmapText(rgb, width, height, text, startX, startY, scale, color, diagonal = false) {
  const upper = String(text || '').toUpperCase();
  const [cr, cg, cb] = color;
  let cursorX = startX;
  let cursorY = startY;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const rows = GLYPHS_5X7[ch] || GLYPHS_5X7[' '];
    for (let ry = 0; ry < 7; ry++) {
      const mask = rows[ry];
      for (let rx = 0; rx < 5; rx++) {
        if ((mask >> (4 - rx)) & 1) {
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const px = Math.round(cursorX + rx * scale + sx);
              const py = Math.round(cursorY + ry * scale + sy);
              if (px >= 0 && px < width && py >= 0 && py < height) {
                const idx = (py * width + px) * 3;
                rgb[idx] = cr;
                rgb[idx + 1] = cg;
                rgb[idx + 2] = cb;
              }
            }
          }
        }
      }
    }
    cursorX += 6 * scale;
    if (diagonal) cursorY -= 2 * scale;
  }
}

/**
 * Renders a deterministic clean rasterized document page with solid burn-in boxes
 * and optional diagonal watermark into a baseline JPEG (`DCTDecode`), 100% in JS memory.
 */
export function renderRedactedPageJpeg({
  widthPx = 612,
  heightPx = 792,
  visibleLines = [],
  burnBoxes = [],
  watermarkText = '',
  quality = 88,
} = {}) {
  const rgb = new Uint8Array(widthPx * heightPx * 3);
  // Warm clean paper ground (#FCFCFA)
  for (let i = 0; i < rgb.length; i += 3) {
    rgb[i] = 252;
    rgb[i + 1] = 252;
    rgb[i + 2] = 250;
  }

  // Subtle top border bar
  for (let y = 24; y < 30 && y < heightPx; y++) {
    for (let x = 36; x < widthPx - 36; x++) {
      const idx = (y * widthPx + x) * 3;
      rgb[idx] = 30;
      rgb[idx + 1] = 41;
      rgb[idx + 2] = 59;
    }
  }

  // Render non-redacted safe visible lines as raster pixels (no PDF text stream!)
  let lineY = 56;
  for (const line of visibleLines) {
    drawBitmapText(rgb, widthPx, heightPx, String(line).slice(0, 44), 40, lineY, 2, [28, 34, 44], false);
    lineY += 28;
    if (lineY > heightPx - 48) break;
  }

  // Destructive burn-in solid rectangles (irrevocably overwrites underlying pixels!)
  for (const box of burnBoxes) {
    const bx = Math.max(0, Math.round(box.x || 0));
    const by = Math.max(0, Math.round(box.y || 0));
    const bw = Math.max(1, Math.round(box.width || 0));
    const bh = Math.max(1, Math.round(box.height || 0));
    const fill = Array.isArray(box.rgb) && box.rgb.length === 3 ? box.rgb : [12, 15, 20];
    for (let y = by; y < Math.min(heightPx, by + bh); y++) {
      for (let x = bx; x < Math.min(widthPx, bx + bw); x++) {
        const idx = (y * widthPx + x) * 3;
        rgb[idx] = fill[0];
        rgb[idx + 1] = fill[1];
        rgb[idx + 2] = fill[2];
      }
    }
  }

  // Optional diagonal security watermark
  if (watermarkText && String(watermarkText).trim()) {
    drawBitmapText(
      rgb,
      widthPx,
      heightPx,
      String(watermarkText).trim().slice(0, 28),
      Math.round(widthPx * 0.14),
      Math.round(heightPx * 0.62),
      3,
      [185, 190, 198],
      true
    );
  }

  const jpegBytes = encodeRgbToJpeg(rgb, widthPx, heightPx, quality);
  return {
    jpegBytes,
    widthPx,
    heightPx,
    burnBoxesApplied: burnBoxes.length,
  };
}

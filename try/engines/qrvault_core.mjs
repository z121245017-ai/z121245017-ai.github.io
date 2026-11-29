/**
 * QrVault Permanent ISO/IEC 18004 Compiler, 14-Day Ransom-QR Trap Auditor,
 * Pre-Press Contrast/Polarity Verifier & EC Level H Center-Logo Occlusion Engine.
 *
 * Zero external dependencies. Runs identically in Node.js >= 20 and offline browsers.
 */

export const ENGINE_VERSION = '1.0.0';

// ISO/IEC 18004 Table 25 Format Information 2-bit EC indicators
export const EC_LEVEL_BITS = {
  L: 0b01,
  M: 0b00,
  Q: 0b11,
  H: 0b10,
};

export const EC_RECOVERY_PCT = {
  L: 7,
  M: 15,
  Q: 25,
  H: 30,
};

// Alignment pattern center coordinates for Versions 1..20 (ISO/IEC 18004 Annex E)
export const ALIGN_CENTERS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
];

// [ecCodewordsPerBlock, totalBlocks] for Versions 1..20 across L, M, Q, H (ISO/IEC 18004 Table 9)
export const RS_BLOCK_SPECS = [
  null,
  { L: [7, 1], M: [10, 1], Q: [13, 1], H: [17, 1] },       // V1  (26 cw)
  { L: [10, 1], M: [16, 1], Q: [22, 1], H: [28, 1] },      // V2  (44 cw)
  { L: [15, 1], M: [26, 1], Q: [18, 2], H: [22, 2] },      // V3  (70 cw)
  { L: [20, 1], M: [18, 2], Q: [26, 2], H: [16, 4] },      // V4  (100 cw)
  { L: [26, 1], M: [24, 2], Q: [18, 4], H: [22, 4] },      // V5  (134 cw)
  { L: [18, 2], M: [16, 4], Q: [24, 4], H: [28, 4] },      // V6  (172 cw)
  { L: [20, 2], M: [18, 4], Q: [18, 6], H: [26, 5] },      // V7  (196 cw)
  { L: [24, 2], M: [22, 4], Q: [22, 6], H: [26, 6] },      // V8  (242 cw)
  { L: [30, 2], M: [22, 5], Q: [20, 8], H: [24, 8] },      // V9  (292 cw)
  { L: [18, 4], M: [26, 5], Q: [24, 8], H: [28, 8] },      // V10 (346 cw)
  { L: [20, 4], M: [30, 5], Q: [28, 8], H: [24, 11] },     // V11 (404 cw)
  { L: [24, 4], M: [22, 8], Q: [26, 10], H: [28, 11] },    // V12 (466 cw)
  { L: [26, 4], M: [22, 9], Q: [24, 12], H: [22, 16] },    // V13 (532 cw)
  { L: [30, 4], M: [24, 9], Q: [20, 16], H: [24, 16] },    // V14 (581 cw)
  { L: [22, 6], M: [24, 10], Q: [30, 12], H: [24, 18] },   // V15 (655 cw)
  { L: [24, 6], M: [28, 10], Q: [24, 17], H: [30, 16] },   // V16 (733 cw)
  { L: [28, 6], M: [28, 11], Q: [28, 16], H: [28, 19] },   // V17 (815 cw)
  { L: [30, 6], M: [26, 13], Q: [28, 18], H: [28, 21] },   // V18 (901 cw)
  { L: [28, 7], M: [26, 14], Q: [26, 21], H: [26, 25] },   // V19 (991 cw)
  { L: [28, 8], M: [26, 16], Q: [30, 20], H: [28, 25] },   // V20 (1085 cw)
];

// 62 curated expiring dynamic-QR SaaS domains & opaque link-shortener hosts
export const DYNAMIC_RANSOM_HOSTS = [
  'qrco.de',
  'qr-code-generator.com',
  'qr.codes',
  'qr-codes.io',
  'qrfy.com',
  'qr.io',
  'qrcode-tiger.com',
  'qrtiger.com',
  'qr1.be',
  'scanova.io',
  'qrd.by',
  'me-qr.com',
  'qrplanet.com',
  'beaconstac.com',
  'uniqode.com',
  'uqr.to',
  'flowcode.com',
  'flow.page',
  'hovercode.com',
  'qr.net',
  'pageloot.com',
  'qrcodechimp.com',
  'qr.link',
  'qrcodedynamic.com',
  'myqrcode.com',
  'trueqrcode.com',
  'online-qrcode-generator.com',
  'qrbatch.com',
  'kaywa.com',
  'qrstuff.com',
  'qrs.ly',
  'goqr.me',
  'qrcreator.com',
  'viralqr.com',
  'otix.co',
  'blinq.me',
  'linktr.ee',
  'taplink.cc',
];

export const LINK_SHORTENER_HOSTS = [
  'bit.ly',
  'bitly.com',
  'tinyurl.com',
  't.co',
  'ow.ly',
  'buff.ly',
  'rebrand.ly',
  'rb.gy',
  'cutt.ly',
  'short.io',
  'is.gd',
  'v.gd',
  'tiny.cc',
  'bl.ink',
  'snip.ly',
  'shorturl.at',
  'dub.co',
  'dub.sh',
  's.id',
  't.ly',
  'lnkd.in',
  'urlz.fr',
  'soo.gd',
  'gg.gg',
];

export const TRACKING_QUERY_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'utm_name',
  'utm_reader',
  'utm_viz_id',
  'utm_pubreferrer',
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'twclid',
  'ttclid',
  'li_fat_id',
  'igshid',
  'mc_cid',
  'mc_eid',
  'spm',
  'scm',
  'from_source',
  'vd_source',
  '_hsenc',
  '_hsmi',
  'mkt_tok',
  'yclid',
  'ref_src',
  'si',
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

export function rsComputeRemainder(dataBytes, degree) {
  let gen = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(gen.length + 1);
    for (let j = 0; j < gen.length; j += 1) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
    }
    gen = next;
  }
  const rem = new Uint8Array(degree);
  for (let k = 0; k < dataBytes.length; k += 1) {
    const factor = dataBytes[k] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[degree - 1] = 0;
    for (let j = 0; j < degree; j += 1) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

function encodeUtf8Bytes(str) {
  return new TextEncoder().encode(String(str));
}

function pushBits(arr, val, bitLen) {
  for (let i = bitLen - 1; i >= 0; i -= 1) {
    arr.push((val >>> i) & 1);
  }
}

export function maskBit(mask, r, c) {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      throw new Error(`Unsupported QR mask pattern: ${mask}`);
  }
}

export function buildFunctionGrid(version) {
  if (version < 1 || version > 20) {
    throw new Error(`Unsupported QR version: ${version}`);
  }
  const size = 17 + 4 * version;
  const baseGrid = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunction = Array.from({ length: size }, () => Array(size).fill(false));

  function placeFinder(top, left) {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        isFunction[r][c] = true;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        baseGrid[r][c] = inOuter && (onRing || inCore);
      }
    }
  }

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  const align = ALIGN_CENTERS[version];
  for (const ar of align) {
    for (const ac of align) {
      if ((ar <= 8 && ac <= 8) || (ar <= 8 && ac >= size - 8) || (ar >= size - 8 && ac <= 8)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          isFunction[ar + dr][ac + dc] = true;
          baseGrid[ar + dr][ac + dc] = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i += 1) {
    if (!isFunction[6][i]) {
      isFunction[6][i] = true;
      baseGrid[6][i] = i % 2 === 0;
    }
    if (!isFunction[i][6]) {
      isFunction[i][6] = true;
      baseGrid[i][6] = i % 2 === 0;
    }
  }

  // Dark module and format information reserve slots
  isFunction[size - 8][8] = true;
  baseGrid[size - 8][8] = true;
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    isFunction[8][size - 1 - i] = true;
    if (i < 7) isFunction[size - 1 - i][8] = true;
  }

  // Version information (18 bits BCH(18,6) with generator 0x1f25) for Version >= 7
  if (version >= 7) {
    let rem = version << 12;
    for (let i = 17; i >= 12; i -= 1) {
      if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
    }
    const verBits = (version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const bit = Boolean((verBits >> i) & 1);
      const a = Math.floor(i / 3);
      const b = (i % 3) + size - 11;
      isFunction[a][b] = true;
      baseGrid[a][b] = bit;
      isFunction[b][a] = true;
      baseGrid[b][a] = bit;
    }
  }

  let freeModules = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (!isFunction[r][c]) freeModules += 1;
    }
  }

  return { size, baseGrid, isFunction, freeModules, totalCodewords: Math.floor(freeModules / 8) };
}

export function getVersionSpec(version, ecLevel = 'M') {
  const ec = String(ecLevel || 'M').toUpperCase();
  if (!(ec in EC_LEVEL_BITS)) {
    throw new Error(`Invalid EC level "${ecLevel}". Expected L, M, Q, or H.`);
  }
  const fnGrid = buildFunctionGrid(version);
  const [ecPerBlock, totalBlocks] = RS_BLOCK_SPECS[version][ec];
  const totalEcCodewords = ecPerBlock * totalBlocks;
  const totalDataCodewords = fnGrid.totalCodewords - totalEcCodewords;
  const g2Blocks = totalDataCodewords % totalBlocks;
  const g1Blocks = totalBlocks - g2Blocks;
  const g1DataPerBlock = Math.floor(totalDataCodewords / totalBlocks);
  const g2DataPerBlock = g1DataPerBlock + 1;
  const countBits = version <= 9 ? 8 : 16;

  // Byte mode overhead: 4 mode bits + countBits (plus optional 12 bits if UTF-8 ECI enabled)
  const maxBytePayload = Math.floor((totalDataCodewords * 8 - 4 - countBits) / 8);

  return {
    version,
    ecLevel: ec,
    size: fnGrid.size,
    freeModules: fnGrid.freeModules,
    remainderBits: fnGrid.freeModules % 8,
    totalCodewords: fnGrid.totalCodewords,
    totalDataCodewords,
    totalEcCodewords,
    ecPerBlock,
    totalBlocks,
    g1Blocks,
    g1DataPerBlock,
    g2Blocks,
    g2DataPerBlock,
    countBits,
    maxBytePayload,
  };
}

function writeFormatBits(grid, size, ecLevel, mask) {
  const ecBits = EC_LEVEL_BITS[ecLevel];
  const data5 = (ecBits << 3) | mask;
  let rem = data5 << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  const fmt = ((data5 << 10) | rem) ^ 0x5412;

  const tl = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const br = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8],
    [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5],
    [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1],
  ];

  for (let k = 0; k < 15; k += 1) {
    const bit = Boolean((fmt >> (14 - k)) & 1);
    grid[tl[k][0]][tl[k][1]] = bit;
    grid[br[k][0]][br[k][1]] = bit;
  }
}

function hasFinderLikeAt(line, idx) {
  // 1:1:3:1:1 pattern: D L D D D L D
  if (
    !line[idx] ||
    line[idx + 1] ||
    !line[idx + 2] ||
    !line[idx + 3] ||
    !line[idx + 4] ||
    line[idx + 5] ||
    !line[idx + 6]
  ) {
    return false;
  }
  const leftWhite = idx >= 4 && !line[idx - 4] && !line[idx - 3] && !line[idx - 2] && !line[idx - 1];
  const rightWhite =
    idx + 10 < line.length && !line[idx + 7] && !line[idx + 8] && !line[idx + 9] && !line[idx + 10];
  return leftWhite || rightWhite;
}

export function scoreMaskPenalty(grid) {
  const n = grid.length;
  let n1 = 0;
  let n2 = 0;
  let n3 = 0;
  let darkCount = 0;

  // N1 (row runs >= 5) + dark count + N3 (row 1:1:3:1:1)
  for (let r = 0; r < n; r += 1) {
    const row = grid[r];
    let runLen = 1;
    if (row[0]) darkCount += 1;
    for (let c = 1; c < n; c += 1) {
      if (row[c]) darkCount += 1;
      if (row[c] === row[c - 1]) {
        runLen += 1;
      } else {
        if (runLen >= 5) n1 += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) n1 += 3 + (runLen - 5);
    for (let c = 0; c <= n - 7; c += 1) {
      if (hasFinderLikeAt(row, c)) n3 += 40;
    }
  }

  // N1 (col runs >= 5) + N3 (col 1:1:3:1:1)
  const colBuf = new Array(n);
  for (let c = 0; c < n; c += 1) {
    for (let r = 0; r < n; r += 1) colBuf[r] = grid[r][c];
    let runLen = 1;
    for (let r = 1; r < n; r += 1) {
      if (colBuf[r] === colBuf[r - 1]) {
        runLen += 1;
      } else {
        if (runLen >= 5) n1 += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) n1 += 3 + (runLen - 5);
    for (let r = 0; r <= n - 7; r += 1) {
      if (hasFinderLikeAt(colBuf, r)) n3 += 40;
    }
  }

  // N2: 2x2 solid blocks
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        n2 += 3;
      }
    }
  }

  // N4: dark ratio deviation from 50%
  const totalModules = n * n;
  const k = Math.floor((Math.abs(darkCount * 20 - totalModules * 10) + totalModules - 1) / totalModules) - 1;
  const n4 = Math.max(0, k) * 10;

  return n1 + n2 + n3 + n4;
}

export function encodeQrSymbol(text, options = {}) {
  const ecLevel = String(options.ecLevel || 'M').toUpperCase();
  if (!(ecLevel in EC_LEVEL_BITS)) {
    throw new Error(`Invalid EC level "${options.ecLevel}". Expected L, M, Q, or H.`);
  }
  const payload = encodeUtf8Bytes(String(text));
  const includeUtf8Eci = Boolean(options.includeUtf8Eci);
  const eciOverheadBits = includeUtf8Eci ? 12 : 0;

  let chosenSpec = null;
  const minVersion = options.minVersion ? Math.max(1, Math.min(20, Number(options.minVersion))) : 1;
  for (let v = minVersion; v <= 20; v += 1) {
    const spec = getVersionSpec(v, ecLevel);
    const neededBits = eciOverheadBits + 4 + spec.countBits + payload.length * 8;
    if (neededBits <= spec.totalDataCodewords * 8) {
      chosenSpec = spec;
      break;
    }
  }
  if (!chosenSpec) {
    throw new Error(`QR_PAYLOAD_TOO_LONG: ${payload.length} UTF-8 bytes exceeds Version 20-${ecLevel} capacity`);
  }

  const bits = [];
  if (includeUtf8Eci) {
    pushBits(bits, 0b0111, 4);     // ECI mode indicator
    pushBits(bits, 26, 8);         // ECI Designator 000026 = UTF-8
  }
  pushBits(bits, 0b0100, 4);       // Byte mode indicator
  pushBits(bits, payload.length, chosenSpec.countBits);
  for (let i = 0; i < payload.length; i += 1) {
    pushBits(bits, payload[i], 8);
  }

  const maxDataBits = chosenSpec.totalDataCodewords * 8;
  const terminator = Math.min(4, maxDataBits - bits.length);
  pushBits(bits, 0, terminator);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords = new Uint8Array(chosenSpec.totalDataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b += 1) val = (val << 1) | bits[i + b];
    dataCodewords[byteIdx++] = val;
  }
  const padBytes = [0xec, 0x11];
  let padToggle = 0;
  while (byteIdx < chosenSpec.totalDataCodewords) {
    dataCodewords[byteIdx++] = padBytes[padToggle++ % 2];
  }

  // Split into Group 1 and Group 2 Reed-Solomon blocks
  const dataBlocks = [];
  const ecBlocks = [];
  let cursor = 0;
  for (let b = 0; b < chosenSpec.g1Blocks; b += 1) {
    const slice = dataCodewords.subarray(cursor, cursor + chosenSpec.g1DataPerBlock);
    cursor += chosenSpec.g1DataPerBlock;
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeRemainder(slice, chosenSpec.ecPerBlock));
  }
  for (let b = 0; b < chosenSpec.g2Blocks; b += 1) {
    const slice = dataCodewords.subarray(cursor, cursor + chosenSpec.g2DataPerBlock);
    cursor += chosenSpec.g2DataPerBlock;
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeRemainder(slice, chosenSpec.ecPerBlock));
  }

  // Interleave data codewords then EC codewords per ISO/IEC 18004 §7.6
  const maxBlockLen = chosenSpec.g2Blocks > 0 ? chosenSpec.g2DataPerBlock : chosenSpec.g1DataPerBlock;
  const finalCodewords = [];
  for (let col = 0; col < maxBlockLen; col += 1) {
    for (let b = 0; b < dataBlocks.length; b += 1) {
      if (col < dataBlocks[b].length) {
        finalCodewords.push(dataBlocks[b][col]);
      }
    }
  }
  for (let col = 0; col < chosenSpec.ecPerBlock; col += 1) {
    for (let b = 0; b < ecBlocks.length; b += 1) {
      finalCodewords.push(ecBlocks[b][col]);
    }
  }

  const { size, baseGrid, isFunction } = buildFunctionGrid(chosenSpec.version);
  const streamBits = [];
  for (let i = 0; i < finalCodewords.length; i += 1) {
    pushBits(streamBits, finalCodewords[i], 8);
  }

  let bitCursor = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      const r = upward ? size - 1 - vert : vert;
      for (const c of [right, right - 1]) {
        if (!isFunction[r][c]) {
          baseGrid[r][c] = bitCursor < streamBits.length ? Boolean(streamBits[bitCursor++]) : false;
        }
      }
    }
    upward = !upward;
  }

  const requestedMask =
    options.mask !== undefined && options.mask !== null && options.mask !== 'auto'
      ? Number(options.mask)
      : null;

  if (requestedMask !== null && (!Number.isInteger(requestedMask) || requestedMask < 0 || requestedMask > 7)) {
    throw new Error(`Invalid QR mask "${options.mask}". Expected 0..7 or "auto".`);
  }

  let bestGrid = null;
  let bestMask = 0;
  let bestPenalty = Infinity;
  const penaltiesByMask = [];

  for (let m = 0; m < 8; m += 1) {
    if (requestedMask !== null && m !== requestedMask) {
      penaltiesByMask.push(null);
      continue;
    }
    const candidate = baseGrid.map((row, r) =>
      row.map((val, c) => (isFunction[r][c] ? val : Boolean(val ^ maskBit(m, r, c))))
    );
    writeFormatBits(candidate, size, ecLevel, m);
    const pen = scoreMaskPenalty(candidate);
    penaltiesByMask.push(pen);
    if (pen < bestPenalty) {
      bestPenalty = pen;
      bestMask = m;
      bestGrid = candidate;
    }
  }

  return {
    matrix: bestGrid,
    isFunction,
    version: chosenSpec.version,
    size,
    ecLevel,
    mask: bestMask,
    penalty: bestPenalty,
    penaltiesByMask,
    byteLength: payload.length,
    spec: chosenSpec,
  };
}

export function encodeQrMatrix(text, options = {}) {
  return encodeQrSymbol(text, options).matrix;
}

// ============================================================================
// Permanent Static Payload Compilers (Wi-Fi, vCard 3.0, mailto, tel, CSV)
// ============================================================================

function escapeWifiToken(str) {
  return String(str || '').replace(/([\\;,"':])/g, '\\$1');
}

export function compileWifiPayload({ ssid, password = '', security = 'WPA', hidden = false } = {}) {
  const cleanSsid = String(ssid || '').trim();
  if (!cleanSsid) throw new Error('Wi-Fi SSID is required');
  const secRaw = String(security || 'WPA').toUpperCase();
  const auth = secRaw === 'NONE' || secRaw === 'NOPASS' || !password ? 'nopass' : secRaw === 'WEP' ? 'WEP' : 'WPA';
  const parts = [`WIFI:T:${auth};S:${escapeWifiToken(cleanSsid)};`];
  if (auth !== 'nopass' && password) {
    parts.push(`P:${escapeWifiToken(password)};`);
  }
  if (hidden) {
    parts.push('H:true;');
  }
  parts.push(';');
  return parts.join('');
}

function cleanVcardField(val) {
  return String(val || '')
    .replace(/\r?\n/g, ' ')
    .replace(/([,;\\])/g, '\\$1')
    .trim();
}

export function compileVcardPayload({
  firstName = '',
  lastName = '',
  fullName = '',
  org = '',
  title = '',
  phone = '',
  email = '',
  url = '',
  address = '',
} = {}) {
  const fn = String(fullName || `${firstName} ${lastName}`).trim();
  if (!fn) throw new Error('vCard requires a name (fullName or firstName/lastName)');
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${cleanVcardField(lastName)};${cleanVcardField(firstName)};;;`,
    `FN:${cleanVcardField(fn)}`,
  ];
  if (org) lines.push(`ORG:${cleanVcardField(org)}`);
  if (title) lines.push(`TITLE:${cleanVcardField(title)}`);
  if (phone) lines.push(`TEL;TYPE=CELL:${String(phone).trim()}`);
  if (email) lines.push(`EMAIL;TYPE=INTERNET:${String(email).trim()}`);
  if (url) lines.push(`URL:${String(url).trim()}`);
  if (address) lines.push(`ADR;TYPE=WORK:;;${cleanVcardField(address)};;;;`);
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function compileMailtoPayload({ email, subject = '', body = '' } = {}) {
  const addr = String(email || '').trim();
  if (!addr) throw new Error('mailto recipient address is required');
  const qs = [];
  if (subject) qs.push(`subject=${encodeURIComponent(subject)}`);
  if (body) qs.push(`body=${encodeURIComponent(body)}`);
  return qs.length > 0 ? `mailto:${addr}?${qs.join('&')}` : `mailto:${addr}`;
}

export function compileTelPayload(phone) {
  const cleaned = String(phone || '').replace(/[^\d+*#]/g, '');
  if (!cleaned) throw new Error('Telephone number is required');
  return `tel:${cleaned}`;
}

export function parseBatchCsvRows(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  if (lines.length === 0) return [];

  function splitCsvLine(line) {
    const cols = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  }

  const parsedLines = lines.map(splitCsvLine);
  const firstLower = parsedLines[0].map((c) => c.toLowerCase());
  const hasHeader =
    firstLower.includes('payload') ||
    firstLower.includes('url') ||
    firstLower.includes('label') ||
    firstLower.includes('title');

  let labelIdx = 0;
  let payloadIdx = 1;
  let noteIdx = 2;
  let startRow = 0;

  if (hasHeader) {
    startRow = 1;
    const foundPayload = firstLower.findIndex((c) => c === 'payload' || c === 'url' || c === 'content' || c === 'target');
    const foundLabel = firstLower.findIndex((c) => c === 'label' || c === 'title' || c === 'name');
    const foundNote = firstLower.findIndex((c) => c === 'sublabel' || c === 'note' || c === 'subtitle' || c === 'room');
    if (foundPayload !== -1) payloadIdx = foundPayload;
    if (foundLabel !== -1) labelIdx = foundLabel;
    else if (foundPayload === 0) labelIdx = 1;
    if (foundNote !== -1) noteIdx = foundNote;
  }

  const items = [];
  for (let i = startRow; i < parsedLines.length; i += 1) {
    const cols = parsedLines[i];
    if (cols.length === 1 && cols[0]) {
      items.push({ index: items.length + 1, label: `Sticker #${items.length + 1}`, payload: cols[0], sublabel: '' });
      continue;
    }
    const payload = cols[payloadIdx] || cols[0] || '';
    const label = (labelIdx < cols.length ? cols[labelIdx] : '') || `Sticker #${items.length + 1}`;
    const sublabel = noteIdx < cols.length && noteIdx !== payloadIdx && noteIdx !== labelIdx ? cols[noteIdx] : '';
    if (payload) {
      items.push({ index: items.length + 1, label, payload, sublabel });
    }
  }
  return items;
}

// ============================================================================
// 14-Day Ransom Redirect, Homoglyph & Tracking URL Auditor
// ============================================================================

const CONFUSABLE_NON_ASCII_RE = /[\u0400-\u04FF\u0370-\u03FF]/; // Cyrillic + Greek confusables
const ASCII_LATIN_RE = /[A-Za-z]/;

function matchHostList(hostname, list) {
  const lower = hostname.toLowerCase().replace(/\.$/, '');
  for (const domain of list) {
    if (lower === domain || lower.endsWith(`.${domain}`)) {
      return domain;
    }
  }
  return null;
}

function isPrivateOrLoopbackHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '[::1]') return true;
  const parts = h.split('.');
  if (parts.length === 4 && parts.every((p) => /^\d+$/.test(p))) {
    const [a, b] = parts.map(Number);
    if (a === 127 || a === 10) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  return false;
}

export function cleanTrackingUrl(rawInput, { upgradeHttps = false } = {}) {
  const trimmed = String(rawInput || '').trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { validUrl: false, original: trimmed, cleaned: trimmed, removedParams: [], upgradedHttps: false, bytesSaved: 0 };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { validUrl: false, original: trimmed, cleaned: trimmed, removedParams: [], upgradedHttps: false, bytesSaved: 0 };
  }

  const removedParams = [];
  const trackingSet = new Set(TRACKING_QUERY_PARAMS);
  const keys = Array.from(parsed.searchParams.keys());
  for (const key of keys) {
    const lower = key.toLowerCase();
    if (lower.startsWith('utm_') || trackingSet.has(lower)) {
      removedParams.push(key);
      parsed.searchParams.delete(key);
    }
  }

  let upgraded = false;
  if (upgradeHttps && parsed.protocol === 'http:' && !isPrivateOrLoopbackHost(parsed.hostname)) {
    parsed.protocol = 'https:';
    upgraded = true;
  }

  const cleaned = parsed.toString();
  const origBytes = encodeUtf8Bytes(trimmed).length;
  const cleanBytes = encodeUtf8Bytes(cleaned).length;

  return {
    validUrl: true,
    original: trimmed,
    cleaned,
    removedParams,
    upgradedHttps: upgraded,
    bytesSaved: Math.max(0, origBytes - cleanBytes),
  };
}

export function auditQrPayload(rawPayload, { ecLevel = 'M' } = {}) {
  const text = String(rawPayload || '').trim();
  const findings = [];
  let payloadKind = 'text';
  let displayHost = '';

  if (/^WIFI:/i.test(text)) {
    payloadKind = 'wifi';
    if (!/;;\s*$/.test(text)) {
      findings.push({
        id: 'WIFI_MISSING_TERMINATOR',
        severity: 'MEDIUM',
        title: 'Wi-Fi payload missing trailing double semicolon (;;)',
        remediation: 'Terminate WIFI: payloads with ;; so iOS and Android parsers do not truncate passwords.',
      });
    }
    if (/T:WEP;/i.test(text)) {
      findings.push({
        id: 'WIFI_DEPRECATED_WEP',
        severity: 'MEDIUM',
        title: 'Deprecated WEP wireless authentication',
        remediation: 'Switch router & QR payload to WPA/WPA2 (T:WPA;) for modern mobile compatibility.',
      });
    }
  } else if (/^BEGIN:VCARD/i.test(text)) {
    payloadKind = 'vcard';
    if (!/END:VCARD\s*$/i.test(text)) {
      findings.push({
        id: 'VCARD_UNCLOSED',
        severity: 'HIGH',
        title: 'Unclosed BEGIN:VCARD payload missing END:VCARD',
        remediation: 'Ensure vCard 3.0 ends with END:VCARD.',
      });
    }
  } else if (/^mailto:/i.test(text)) {
    payloadKind = 'mailto';
  } else if (/^tel:/i.test(text)) {
    payloadKind = 'tel';
  } else if (/^(?:javascript|vbscript|data):/i.test(text)) {
    payloadKind = 'dangerous_uri';
    findings.push({
      id: 'DANGEROUS_URI_SCHEME',
      severity: 'CRITICAL',
      title: 'Executable or opaque URI scheme blocked by mobile QR scanners',
      remediation: 'Encode a direct https:// destination, WIFI:, BEGIN:VCARD, mailto:, or tel: URI.',
    });
  } else if (/^file:\/\//i.test(text)) {
    payloadKind = 'local_file_uri';
    findings.push({
      id: 'LOCAL_FILE_URI_UNREACHABLE',
      severity: 'HIGH',
      title: 'Local file:// URI cannot open on customer smartphones',
      remediation: 'Host the document on your own https:// domain before printing.',
    });
  } else if (/^https?:\/\//i.test(text)) {
    payloadKind = 'url';
    let parsed = null;
    try {
      parsed = new URL(text);
    } catch {
      findings.push({
        id: 'MALFORMED_URL',
        severity: 'HIGH',
        title: 'Malformed HTTP/HTTPS URL syntax',
        remediation: 'Fix URL syntax before generating permanent print artwork.',
      });
    }

    if (parsed) {
      const host = parsed.hostname;
      displayHost = host;

      const ransomMatch = matchHostList(host, DYNAMIC_RANSOM_HOSTS);
      if (ransomMatch) {
        findings.push({
          id: 'RANSOM_DYNAMIC_QR_TRAP',
          severity: 'CRITICAL',
          matchedDomain: ransomMatch,
          title: `14-Day Expiring Dynamic-QR SaaS Redirect Detected (${ransomMatch})`,
          remediation:
            'Unwrap the redirect and encode your final https:// destination URL directly so printed menus, packaging, and signage never pause behind a monthly paywall.',
        });
      }

      const shortenerMatch = matchHostList(host, LINK_SHORTENER_HOSTS);
      if (shortenerMatch) {
        findings.push({
          id: 'OPAQUE_SHORTENER_REDIRECT',
          severity: 'HIGH',
          matchedDomain: shortenerMatch,
          title: `Opaque Third-Party Link Shortener Detected (${shortenerMatch})`,
          remediation:
            'Replace third-party shorteners with your own direct https:// URL to prevent link rot, interstitial ads, and quishing blocks.',
        });
      }

      if (host.toLowerCase().split('.').some((lbl) => lbl.startsWith('xn--'))) {
        findings.push({
          id: 'PUNYCODE_HOMOGLYPH_HOST',
          severity: 'CRITICAL',
          title: `Punycode IDN Lookalike Hostname (${host})`,
          remediation:
            'Verify character-by-character against homoglyph spoofing (xn-- IDN) and print the verified ASCII brand domain beneath the QR code.',
        });
      }

      if (CONFUSABLE_NON_ASCII_RE.test(text) && ASCII_LATIN_RE.test(text)) {
        findings.push({
          id: 'MIXED_SCRIPT_CONFUSABLE',
          severity: 'HIGH',
          title: 'Mixed Latin + Cyrillic/Greek Homoglyph Characters in URL',
          remediation: 'Replace confusable Cyrillic/Greek lookalike characters with canonical ASCII.',
        });
      }

      if (parsed.protocol === 'http:') {
        findings.push({
          id: 'CLEARTEXT_HTTP_PROTOCOL',
          severity: 'HIGH',
          title: 'Cleartext http:// URL Vulnerable to Captive-Portal & MITM Tampering',
          remediation: 'Upgrade destination to https:// before committing to print.',
        });
      }

      if (isPrivateOrLoopbackHost(host)) {
        findings.push({
          id: 'PRIVATE_LAN_DESTINATION',
          severity: 'HIGH',
          title: `Private LAN or Loopback Host (${host}) Unreachable Outside Local Network`,
          remediation: 'Replace local staging IP/localhost with your public production https:// URL.',
        });
      }

      if (parsed.username || parsed.password) {
        findings.push({
          id: 'EMBEDDED_URL_CREDENTIALS',
          severity: 'CRITICAL',
          title: 'Credentials Embedded in URL userinfo@host',
          remediation: 'Never print credentials inside URL userinfo; also commonly abused for phishing host spoofing.',
        });
      }
    }
  }

  const cleanedInfo = cleanTrackingUrl(text, { upgradeHttps: false });
  if (cleanedInfo.removedParams.length > 0) {
    findings.push({
      id: 'TRACKING_QUERY_CLUTTER',
      severity: 'LOW',
      removedParams: cleanedInfo.removedParams,
      bytesSaved: cleanedInfo.bytesSaved,
      title: `Strippable Tracking Parameters Inflating QR Density (${cleanedInfo.removedParams.join(', ')})`,
      remediation: `Strip ${cleanedInfo.removedParams.length} tracking parameter(s) to save ${cleanedInfo.bytesSaved} bytes and enlarge physical module width.`,
    });
  }

  let beforeVersion = null;
  let afterVersion = null;
  try {
    if (text.length > 0) {
      beforeVersion = encodeQrSymbol(text, { ecLevel }).version;
      afterVersion = encodeQrSymbol(cleanedInfo.cleaned || text, { ecLevel }).version;
    }
  } catch {
    // Exceeds V20 capacity
  }

  const riskLevel = findings.some((f) => f.severity === 'CRITICAL')
    ? 'CRITICAL'
    : findings.some((f) => f.severity === 'HIGH')
      ? 'HIGH'
      : findings.some((f) => f.severity === 'MEDIUM')
        ? 'MEDIUM'
        : findings.length > 0
          ? 'LOW'
          : 'SAFE';

  return {
    payloadKind,
    displayHost,
    riskLevel,
    isPermanentSafe: !findings.some((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH'),
    originalByteLength: encodeUtf8Bytes(text).length,
    cleanedUrl: cleanedInfo.cleaned,
    removedTrackingParams: cleanedInfo.removedParams,
    bytesSavedByCleaning: cleanedInfo.bytesSaved,
    versionBeforeClean: beforeVersion,
    versionAfterClean: afterVersion,
    findings,
  };
}

// ============================================================================
// Pre-Press Contrast (WCAG 2.1 + Inverted Polarity) & EC-H Logo Occlusion
// ============================================================================

export function parseHexColor(colorStr) {
  const s = String(colorStr || '').trim();
  const m6 = s.match(/^#?([0-9a-fA-F]{6})$/);
  if (m6) {
    const hex = m6[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      hex: `#${hex.toUpperCase()}`,
    };
  }
  const m3 = s.match(/^#?([0-9a-fA-F]{3})$/);
  if (m3) {
    const [r, g, b] = m3[1].split('').map((c) => parseInt(c + c, 16));
    const to2 = (v) => v.toString(16).padStart(2, '0').toUpperCase();
    return { r, g, b, hex: `#${to2(r)}${to2(g)}${to2(b)}` };
  }
  const mRgb = s.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (mRgb) {
    const r = Math.min(255, Number(mRgb[1]));
    const g = Math.min(255, Number(mRgb[2]));
    const b = Math.min(255, Number(mRgb[3]));
    const to2 = (v) => v.toString(16).padStart(2, '0').toUpperCase();
    return { r, g, b, hex: `#${to2(r)}${to2(g)}${to2(b)}` };
  }
  throw new Error(`Invalid color format "${colorStr}". Use #RRGGBB, #RGB, or rgb(r,g,b).`);
}

export function relativeLuminance({ r, g, b }) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function auditPrePressContrast({
  fgColor = '#111827',
  bgColor = '#FFFFFF',
  quietZoneModules = 4,
  physicalSizeMm = 28,
  version = 4,
} = {}) {
  const fg = parseHexColor(fgColor);
  const bg = parseHexColor(bgColor);
  const fgLum = relativeLuminance(fg);
  const bgLum = relativeLuminance(bg);

  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  const contrastRatio = Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
  const isInvertedPolarity = bgLum <= fgLum;
  const wcagPass = contrastRatio >= 4.5;
  const printAaaGrade = contrastRatio >= 7.0 && !isInvertedPolarity && quietZoneModules >= 4;

  const sizeModules = 17 + 4 * version + quietZoneModules * 2;
  const moduleWidthMm = Math.round((physicalSizeMm / sizeModules) * 1000) / 1000;
  const maxScanDistanceCm = Math.round(physicalSizeMm); // ~10:1 scan distance rule (mm * 10 = mm -> /10 = cm)

  const warnings = [];
  if (!wcagPass) {
    warnings.push({
      id: 'LOW_WCAG_CONTRAST',
      severity: 'CRITICAL',
      detail: `Foreground/background contrast is ${contrastRatio}:1 (minimum 4.5:1 required, >= 7.0:1 recommended for print).`,
    });
  }
  if (isInvertedPolarity) {
    warnings.push({
      id: 'INVERTED_DARK_BACKGROUND',
      severity: 'HIGH',
      detail:
        'Inverted light-on-dark QR polarity detected (background luminance <= module luminance). Many POS CCD scanners and older mobile WebViews fail without dark-on-light reflectance.',
    });
  }
  if (quietZoneModules < 4) {
    warnings.push({
      id: 'INSUFFICIENT_QUIET_ZONE',
      severity: 'HIGH',
      detail: `Quiet zone is ${quietZoneModules} module(s); ISO/IEC 18004 mandates >= 4 light modules around all 4 sides.`,
    });
  }
  if (moduleWidthMm < 0.38) {
    warnings.push({
      id: 'MODULE_TOO_SMALL_FOR_PRINT',
      severity: 'MEDIUM',
      detail: `Physical module width is ${moduleWidthMm} mm (< 0.38 mm threshold); increase sticker width or strip URL tracking clutter.`,
    });
  }

  return {
    fgHex: fg.hex,
    bgHex: bg.hex,
    fgLuminance: Math.round(fgLum * 10000) / 10000,
    bgLuminance: Math.round(bgLum * 10000) / 10000,
    contrastRatio,
    wcagAaPass: wcagPass,
    printAaaGrade,
    isInvertedPolarity,
    quietZoneModules,
    moduleWidthMm,
    recommendedMaxScanDistanceCm: maxScanDistanceCm,
    passedPrePress: wcagPass && !isInvertedPolarity && quietZoneModules >= 4,
    warnings,
  };
}

export function calculateLogoOcclusionBudget({
  version = 4,
  ecLevel = 'H',
  logoAreaPct = 14,
} = {}) {
  const spec = getVersionSpec(version, ecLevel);
  const { size, isFunction } = buildFunctionGrid(version);
  const totalModules = size * size;

  // Reed-Solomon error correction capacity (unknown error codewords t = floor(ecPerBlock / 2),
  // reserving ISO Table 9 protection codewords p on V1 L/M/Q)
  const isoReserveP =
    version === 1 ? (spec.ecLevel === 'L' ? 2 : spec.ecLevel === 'M' ? 2 : spec.ecLevel === 'Q' ? 1 : 0) : 0;
  const maxCorrectablePerBlock = Math.max(0, Math.floor((spec.ecPerBlock - isoReserveP) / 2));
  const maxErrorCodewords = maxCorrectablePerBlock * spec.totalBlocks;

  // Keep >= 45% of Reed-Solomon capacity in reserve for physical smudges, glare, and paper curvature
  const safeLogoCodewordBudget = Math.floor(maxErrorCodewords * 0.55);

  const requestedPct = Math.max(0, Math.min(40, Number(logoAreaPct) || 0));
  let cutoutSide = requestedPct <= 0 ? 0 : Math.max(3, Math.round(Math.sqrt((requestedPct / 100) * totalModules)));
  if (cutoutSide > 0 && cutoutSide % 2 === 0) cutoutSide -= 1; // Odd side keeps exact center symmetry on odd QR grid

  const evaluateSide = (side) => {
    if (side <= 0) {
      return {
        cutoutSide: 0,
        startIdx: 0,
        endIdx: -1,
        occludedModules: 0,
        occludedAreaPct: 0,
        damagedDataModules: 0,
        damagedFunctionModules: 0,
        touchesCriticalFinderOrFormat: false,
        estimatedDamagedCodewords: 0,
      };
    }
    const half = Math.floor(side / 2);
    const center = Math.floor(size / 2);
    const startIdx = center - half;
    const endIdx = center + half;
    let damagedData = 0;
    let damagedFunc = 0;
    let touchesCritical = false;

    for (let r = startIdx; r <= endIdx; r += 1) {
      for (let c = startIdx; c <= endIdx; c += 1) {
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        // Critical zones: finders/format (<=8 on corners) or timing lines (row 6 / col 6)
        if (
          r === 6 ||
          c === 6 ||
          (r <= 8 && c <= 8) ||
          (r <= 8 && c >= size - 8) ||
          (r >= size - 8 && c <= 8)
        ) {
          touchesCritical = true;
        }
        if (isFunction[r][c]) damagedFunc += 1;
        else damagedData += 1;
      }
    }

    // Worst-case codeword impact: conservative ~5.5 occluded data bits per affected codeword due to 2-col zig-zag
    const estimatedDamagedCodewords = Math.ceil(damagedData / 5.5);
    return {
      cutoutSide: side,
      startIdx,
      endIdx,
      occludedModules: side * side,
      occludedAreaPct: Math.round(((side * side) / totalModules) * 1000) / 10,
      damagedDataModules: damagedData,
      damagedFunctionModules: damagedFunc,
      touchesCriticalFinderOrFormat: touchesCritical,
      estimatedDamagedCodewords,
    };
  };

  let maxRecommendedSide = 0;
  for (let s = 3; s <= size - 16; s += 2) {
    const ev = evaluateSide(s);
    if (!ev.touchesCriticalFinderOrFormat && ev.estimatedDamagedCodewords <= safeLogoCodewordBudget) {
      maxRecommendedSide = s;
    } else {
      break;
    }
  }

  const currentEval = evaluateSide(cutoutSide);
  const remainingErrorCodewords = Math.max(0, maxErrorCodewords - currentEval.estimatedDamagedCodewords);
  const remainingSafetyMarginPct =
    maxErrorCodewords > 0 ? Math.round((remainingErrorCodewords / maxErrorCodewords) * 1000) / 10 : 0;

  const safeForPrint =
    cutoutSide === 0 ||
    (spec.ecLevel === 'H' &&
      !currentEval.touchesCriticalFinderOrFormat &&
      currentEval.estimatedDamagedCodewords <= safeLogoCodewordBudget);

  let recommendation = 'Ready for permanent vector print.';
  if (cutoutSide > 0 && spec.ecLevel !== 'H') {
    recommendation = `Switch Error Correction from ${spec.ecLevel} to Level H (30%) before placing a center logo.`;
  } else if (currentEval.touchesCriticalFinderOrFormat) {
    recommendation = 'Center logo overlaps finder/format/timing modules; shrink logo ratio immediately.';
  } else if (currentEval.estimatedDamagedCodewords > safeLogoCodewordBudget) {
    recommendation = `Logo consumes ${currentEval.estimatedDamagedCodewords}/${maxErrorCodewords} error codewords; reduce logo side to <= ${maxRecommendedSide}x${maxRecommendedSide} modules.`;
  }

  return {
    version,
    size,
    ecLevel: spec.ecLevel,
    maxErrorCodewords,
    safeLogoCodewordBudget,
    maxRecommendedSideModules: maxRecommendedSide,
    maxRecommendedAreaPct: Math.round(((maxRecommendedSide * maxRecommendedSide) / totalModules) * 1000) / 10,
    ...currentEval,
    remainingErrorCodewords,
    remainingSafetyMarginPct,
    safeForPrint,
    recommendation,
  };
}

// ============================================================================
// Vector SVG, Lossless 300-DPI Binary PNG & A4 Batch Print Sheet Renderers
// ============================================================================

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderQrSvg(text, options = {}) {
  const ecLevel = options.logoText ? options.ecLevel || 'H' : options.ecLevel || 'M';
  const quietZone = options.quietZone !== undefined ? Math.max(0, Number(options.quietZone)) : 4;
  const modulePx = options.modulePx !== undefined ? Math.max(2, Number(options.modulePx)) : 10;
  const fgHex = parseHexColor(options.fgColor || '#111827').hex;
  const bgHex = parseHexColor(options.bgColor || '#FFFFFF').hex;
  const rounded = options.moduleShape === 'rounded';

  const encoded = encodeQrSymbol(text, {
    ecLevel,
    mask: options.mask,
    minVersion: options.logoText ? Math.max(3, Number(options.minVersion || 3)) : options.minVersion,
  });

  const { matrix, size, version } = encoded;
  const logoText = options.logoText ? String(options.logoText).trim().slice(0, 4) : '';
  let cutout = null;

  if (logoText) {
    const budget = calculateLogoOcclusionBudget({
      version,
      ecLevel: encoded.ecLevel,
      logoAreaPct: options.logoAreaPct !== undefined ? Number(options.logoAreaPct) : 13,
    });
    const side = Math.min(
      budget.cutoutSide || 5,
      budget.maxRecommendedSideModules > 0 ? budget.maxRecommendedSideModules : 5
    );
    if (side >= 3) {
      const half = Math.floor(side / 2);
      const center = Math.floor(size / 2);
      cutout = { side, start: center - half, end: center + half };
    }
  }

  const totalModules = size + quietZone * 2;
  const dim = totalModules * modulePx;
  const shapes = [];

  if (rounded) {
    const rx = Math.round(modulePx * 0.28 * 10) / 10;
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (cutout && r >= cutout.start && r <= cutout.end && c >= cutout.start && c <= cutout.end) continue;
        if (matrix[r][c]) {
          shapes.push(
            `<rect x="${(c + quietZone) * modulePx}" y="${(r + quietZone) * modulePx}" width="${modulePx}" height="${modulePx}" rx="${rx}"/>`
          );
        }
      }
    }
  } else {
    // Compact single SVG <path> without sub-pixel seam lines in PDF/print RIPs
    const dParts = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (cutout && r >= cutout.start && r <= cutout.end && c >= cutout.start && c <= cutout.end) continue;
        if (matrix[r][c]) {
          const x = (c + quietZone) * modulePx;
          const y = (r + quietZone) * modulePx;
          dParts.push(`M${x} ${y}h${modulePx}v${modulePx}h-${modulePx}z`);
        }
      }
    }
    shapes.push(`<path d="${dParts.join('')}"/>`);
  }

  let logoMarkup = '';
  if (cutout && logoText) {
    const boxX = (cutout.start + quietZone) * modulePx;
    const boxY = (cutout.start + quietZone) * modulePx;
    const boxW = cutout.side * modulePx;
    const pad = Math.max(2, Math.round(modulePx * 0.45));
    const innerX = boxX + pad;
    const innerY = boxY + pad;
    const innerW = boxW - pad * 2;
    const fontSize = Math.max(10, Math.round(innerW * (logoText.length <= 2 ? 0.52 : 0.36)));
    logoMarkup = [
      `<rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxW}" rx="${Math.round(modulePx * 0.8)}" fill="${bgHex}"/>`,
      `<rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerW}" rx="${Math.round(modulePx * 0.6)}" fill="${fgHex}"/>`,
      `<text x="${boxX + boxW / 2}" y="${boxY + boxW / 2 + fontSize * 0.35}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-weight="800" font-size="${fontSize}" fill="${bgHex}">${escapeXml(logoText)}</text>`,
    ].join('');
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${dim}" height="${dim}" shape-rendering="${rounded ? 'geometricPrecision' : 'crispEdges'}"><rect width="${dim}" height="${dim}" fill="${bgHex}"/><g fill="${fgHex}">${shapes.join('')}</g>${logoMarkup}</svg>`;
}

// IEEE 802.3 CRC-32 & Adler-32 for zero-dependency 300-DPI PNG + UTF-8 Bit-11 ZIP
const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

export function crc32Bytes(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32Bytes(bytes) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function writeU32BE(arr, offset, val) {
  arr[offset] = (val >>> 24) & 0xff;
  arr[offset + 1] = (val >>> 16) & 0xff;
  arr[offset + 2] = (val >>> 8) & 0xff;
  arr[offset + 3] = val & 0xff;
}

function makePngChunk(typeAscii, dataBytes) {
  const out = new Uint8Array(12 + dataBytes.length);
  writeU32BE(out, 0, dataBytes.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = typeAscii.charCodeAt(i);
  out.set(dataBytes, 8);
  const crc = crc32Bytes(out.subarray(4, 8 + dataBytes.length));
  writeU32BE(out, 8 + dataBytes.length, crc);
  return out;
}

export function renderQrPngBytes(text, options = {}) {
  const ecLevel = options.logoCutout ? options.ecLevel || 'H' : options.ecLevel || 'M';
  const quietZone = options.quietZone !== undefined ? Math.max(0, Number(options.quietZone)) : 4;
  const scale = options.modulePx !== undefined ? Math.max(2, Number(options.modulePx)) : 8;
  const fg = parseHexColor(options.fgColor || '#000000');
  const bg = parseHexColor(options.bgColor || '#FFFFFF');
  const dpi = options.dpi !== undefined ? Math.max(72, Number(options.dpi)) : 300;

  const encoded = encodeQrSymbol(text, {
    ecLevel,
    mask: options.mask,
    minVersion: options.logoCutout ? Math.max(3, Number(options.minVersion || 3)) : options.minVersion,
  });

  const { matrix, size, version } = encoded;
  let cutout = null;
  if (options.logoCutout) {
    const budget = calculateLogoOcclusionBudget({
      version,
      ecLevel: encoded.ecLevel,
      logoAreaPct: options.logoAreaPct !== undefined ? Number(options.logoAreaPct) : 12,
    });
    const side = Math.min(
      budget.cutoutSide || 5,
      budget.maxRecommendedSideModules > 0 ? budget.maxRecommendedSideModules : 5
    );
    if (side >= 3) {
      const half = Math.floor(side / 2);
      const center = Math.floor(size / 2);
      cutout = { side, start: center - half, end: center + half };
    }
  }

  const totalModules = size + quietZone * 2;
  const dim = totalModules * scale;
  const rowStride = 1 + dim * 3;
  const rawScanlines = new Uint8Array(dim * rowStride);

  for (let py = 0; py < dim; py += 1) {
    const rowOffset = py * rowStride;
    rawScanlines[rowOffset] = 0; // PNG filter 0 (None)
    const mr = Math.floor(py / scale) - quietZone;
    for (let px = 0; px < dim; px += 1) {
      const mc = Math.floor(px / scale) - quietZone;
      let isDark = false;
      if (mr >= 0 && mr < size && mc >= 0 && mc < size) {
        if (cutout && mr >= cutout.start && mr <= cutout.end && mc >= cutout.start && mc <= cutout.end) {
          // Render clean framed center emblem inside cutout
          const onInnerBadge =
            mr > cutout.start && mr < cutout.end && mc > cutout.start && mc < cutout.end;
          isDark = onInnerBadge;
        } else {
          isDark = matrix[mr][mc];
        }
      }
      const c = isDark ? fg : bg;
      const pOff = rowOffset + 1 + px * 3;
      rawScanlines[pOff] = c.r;
      rawScanlines[pOff + 1] = c.g;
      rawScanlines[pOff + 2] = c.b;
    }
  }

  // RFC 1950 + RFC 1951 stored deflate stream (universal across Node + Browser without zlib dependency)
  const blockMax = 65535;
  const numBlocks = Math.max(1, Math.ceil(rawScanlines.length / blockMax));
  const zlibBuf = new Uint8Array(2 + numBlocks * 5 + rawScanlines.length + 4);
  zlibBuf[0] = 0x78;
  zlibBuf[1] = 0x01;
  let zPtr = 2;
  for (let b = 0; b < numBlocks; b += 1) {
    const start = b * blockMax;
    const slice = rawScanlines.subarray(start, Math.min(rawScanlines.length, start + blockMax));
    const isLast = b === numBlocks - 1 ? 1 : 0;
    const len = slice.length;
    const nlen = (~len) & 0xffff;
    zlibBuf[zPtr++] = isLast;
    zlibBuf[zPtr++] = len & 0xff;
    zlibBuf[zPtr++] = (len >>> 8) & 0xff;
    zlibBuf[zPtr++] = nlen & 0xff;
    zlibBuf[zPtr++] = (nlen >>> 8) & 0xff;
    zlibBuf.set(slice, zPtr);
    zPtr += len;
  }
  writeU32BE(zlibBuf, zPtr, adler32Bytes(rawScanlines));

  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, dim);
  writeU32BE(ihdr, 4, dim);
  ihdr[8] = 8;  // 8-bit RGB
  ihdr[9] = 2;  // colorType 2
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // pHYs 300-DPI print resolution metadata (pixels per meter, unit=1)
  const ppm = Math.round(dpi / 0.0254);
  const phys = new Uint8Array(9);
  writeU32BE(phys, 0, ppm);
  writeU32BE(phys, 4, ppm);
  phys[8] = 1;

  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const cIhdr = makePngChunk('IHDR', ihdr);
  const cPhys = makePngChunk('pHYs', phys);
  const cIdat = makePngChunk('IDAT', zlibBuf);
  const cIend = makePngChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(sig.length + cIhdr.length + cPhys.length + cIdat.length + cIend.length);
  let ptr = 0;
  for (const part of [sig, cIhdr, cPhys, cIdat, cIend]) {
    out.set(part, ptr);
    ptr += part.length;
  }
  return out;
}

export function renderA4PrintSheetSvg(rows, {
  sheetTitle = 'QrVault Permanent Static Print Sheet (A4 · 300 DPI)',
  ecLevel = 'H',
  fgColor = '#111827',
  bgColor = '#FFFFFF',
  columns = 3,
  logoText = '',
} = {}) {
  const items = Array.isArray(rows) ? rows : parseBatchCsvRows(rows);
  if (items.length === 0) {
    throw new Error('At least 1 batch row is required to compile an A4 print sheet');
  }
  // A4 @ 300 DPI = 2480 x 3508 px (210mm x 297mm)
  const pageW = 2480;
  const pageH = 3508;
  const cols = Math.max(2, Math.min(4, Number(columns) || 3));
  const marginX = 130;
  const marginTop = 210;
  const gapX = 56;
  const gapY = 56;
  const cardW = Math.floor((pageW - marginX * 2 - gapX * (cols - 1)) / cols);
  const cardH = Math.round(cardW * 1.18);
  const maxRowsPerPage = Math.max(1, Math.floor((pageH - marginTop - 120 + gapY) / (cardH + gapY)));
  const visibleItems = items.slice(0, cols * maxRowsPerPage);

  const fgHex = parseHexColor(fgColor).hex;
  const bgHex = parseHexColor(bgColor).hex;
  const cardsMarkup = [];

  for (let idx = 0; idx < visibleItems.length; idx += 1) {
    const item = visibleItems[idx];
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = marginX + col * (cardW + gapX);
    const y = marginTop + row * (cardH + gapY);

    const qrBoxSize = Math.round(cardW * 0.72);
    const qrX = x + Math.round((cardW - qrBoxSize) / 2);
    const qrY = y + 36;

    const encoded = encodeQrSymbol(item.payload, {
      ecLevel: logoText ? 'H' : ecLevel,
      minVersion: logoText ? 3 : 1,
    });
    const totalMods = encoded.size + 8; // 4-module ISO quiet zone on each side
    const modPx = Math.floor(qrBoxSize / totalMods);
    const actualQrDim = totalMods * modPx;
    const qrInnerX = qrX + Math.floor((qrBoxSize - actualQrDim) / 2);
    const qrInnerY = qrY + Math.floor((qrBoxSize - actualQrDim) / 2);

    let cutout = null;
    if (logoText) {
      const budget = calculateLogoOcclusionBudget({ version: encoded.version, ecLevel: encoded.ecLevel, logoAreaPct: 12 });
      const side = Math.min(budget.cutoutSide || 5, budget.maxRecommendedSideModules || 5);
      if (side >= 3) {
        const half = Math.floor(side / 2);
        const center = Math.floor(encoded.size / 2);
        cutout = { side, start: center - half, end: center + half };
      }
    }

    const dParts = [];
    for (let r = 0; r < encoded.size; r += 1) {
      for (let c = 0; c < encoded.size; c += 1) {
        if (cutout && r >= cutout.start && r <= cutout.end && c >= cutout.start && c <= cutout.end) continue;
        if (encoded.matrix[r][c]) {
          const mx = qrInnerX + (c + 4) * modPx;
          const my = qrInnerY + (r + 4) * modPx;
          dParts.push(`M${mx} ${my}h${modPx}v${modPx}h-${modPx}z`);
        }
      }
    }

    let badgeSvg = '';
    if (cutout && logoText) {
      const bx = qrInnerX + (cutout.start + 4) * modPx;
      const by = qrInnerY + (cutout.start + 4) * modPx;
      const bw = cutout.side * modPx;
      const pad = Math.max(4, Math.round(modPx * 0.4));
      const fs = Math.max(16, Math.round((bw - pad * 2) * 0.42));
      badgeSvg = [
        `<rect x="${bx}" y="${by}" width="${bw}" height="${bw}" rx="10" fill="${bgHex}"/>`,
        `<rect x="${bx + pad}" y="${by + pad}" width="${bw - pad * 2}" height="${bw - pad * 2}" rx="8" fill="${fgHex}"/>`,
        `<text x="${bx + bw / 2}" y="${by + bw / 2 + fs * 0.35}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="${fs}" fill="${bgHex}">${escapeXml(logoText.slice(0, 4))}</text>`,
      ].join('');
    }

    const audit = auditQrPayload(item.payload, { ecLevel: encoded.ecLevel });
    const footerLine = item.sublabel || audit.displayHost || item.payload.slice(0, 34);

    cardsMarkup.push(
      [
        `<g>`,
        `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3" stroke-dasharray="14 10"/>`,
        `<rect x="${qrInnerX}" y="${qrInnerY}" width="${actualQrDim}" height="${actualQrDim}" fill="${bgHex}"/>`,
        `<path d="${dParts.join('')}" fill="${fgHex}"/>`,
        badgeSvg,
        `<text x="${x + cardW / 2}" y="${qrY + qrBoxSize + 52}" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Microsoft YaHei,sans-serif" font-weight="800" font-size="32" fill="#0F172A">${escapeXml(item.label.slice(0, 26))}</text>`,
        `<text x="${x + cardW / 2}" y="${qrY + qrBoxSize + 94}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="22" fill="#475569">${escapeXml(footerLine.slice(0, 38))}</text>`,
        `<text x="${x + cardW / 2}" y="${qrY + qrBoxSize + 132}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-weight="700" font-size="18" fill="#0F5B4F">STATIC ISO-18004 · V${encoded.version}-${encoded.ecLevel} · NEVER EXPIRES</text>`,
        `</g>`,
      ].join('')
    );
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pageW} ${pageH}" width="210mm" height="297mm">`,
    `<rect width="${pageW}" height="${pageH}" fill="#FFFFFF"/>`,
    `<text x="${marginX}" y="118" font-family="system-ui,-apple-system,Segoe UI,Microsoft YaHei,sans-serif" font-weight="800" font-size="44" fill="#0F172A">${escapeXml(sheetTitle)}</text>`,
    `<text x="${marginX}" y="162" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="24" fill="#475569">${visibleItems.length} static vector sticker(s) · 300 DPI A4 (210 × 297 mm) · Zero redirect servers</text>`,
    cardsMarkup.join(''),
    `</svg>`,
  ].join('');
}

// ============================================================================
// UTF-8 Bit-11 (0x0800) Deterministic Store ZIP Builder & Verifier
// ============================================================================

export const ZIP_UTF8_FLAG = 0x0800;

function writeU16LE(arr, offset, val) {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >>> 8) & 0xff;
}

function writeU32LE(arr, offset, val) {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >>> 8) & 0xff;
  arr[offset + 2] = (val >>> 16) & 0xff;
  arr[offset + 3] = (val >>> 24) & 0xff;
}

function readU16LE(arr, offset) {
  return arr[offset] | (arr[offset + 1] << 8);
}

function readU32LE(arr, offset) {
  return (arr[offset] | (arr[offset + 1] << 8) | (arr[offset + 2] << 16) | (arr[offset + 3] << 24)) >>> 0;
}

export function buildStoreZip(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 29;

  for (const entry of entries) {
    const cleanName = String(entry.name).replace(/\\/g, '/').replace(/^\/+/, '');
    const nameBytes = encodeUtf8Bytes(cleanName);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : encodeUtf8Bytes(entry.data);
    const crc = crc32Bytes(dataBytes);

    const local = new Uint8Array(30 + nameBytes.length + dataBytes.length);
    writeU32LE(local, 0, 0x04034b50);
    writeU16LE(local, 4, 20);
    writeU16LE(local, 6, ZIP_UTF8_FLAG);
    writeU16LE(local, 8, 0);
    writeU16LE(local, 10, 0);
    writeU16LE(local, 12, dosDate);
    writeU32LE(local, 14, crc);
    writeU32LE(local, 18, dataBytes.length);
    writeU32LE(local, 22, dataBytes.length);
    writeU16LE(local, 26, nameBytes.length);
    writeU16LE(local, 28, 0);
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);
    localChunks.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    writeU32LE(central, 0, 0x02014b50);
    writeU16LE(central, 4, 20);
    writeU16LE(central, 6, 20);
    writeU16LE(central, 8, ZIP_UTF8_FLAG);
    writeU16LE(central, 10, 0);
    writeU16LE(central, 12, 0);
    writeU16LE(central, 14, dosDate);
    writeU32LE(central, 16, crc);
    writeU32LE(central, 20, dataBytes.length);
    writeU32LE(central, 24, dataBytes.length);
    writeU16LE(central, 28, nameBytes.length);
    writeU16LE(central, 30, 0);
    writeU16LE(central, 32, 0);
    writeU16LE(central, 34, 0);
    writeU16LE(central, 36, 0);
    writeU32LE(central, 38, entry.executable ? (0o100755 << 16) >>> 0 : (0o100644 << 16) >>> 0);
    writeU32LE(central, 42, offset);
    central.set(nameBytes, 46);
    centralChunks.push(central);

    offset += local.length;
  }

  const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const eocd = new Uint8Array(22);
  writeU32LE(eocd, 0, 0x06054b50);
  writeU16LE(eocd, 4, 0);
  writeU16LE(eocd, 6, 0);
  writeU16LE(eocd, 8, entries.length);
  writeU16LE(eocd, 10, entries.length);
  writeU32LE(eocd, 12, centralSize);
  writeU32LE(eocd, 16, offset);
  writeU16LE(eocd, 20, 0);

  const out = new Uint8Array(offset + centralSize + 22);
  let ptr = 0;
  for (const c of localChunks) {
    out.set(c, ptr);
    ptr += c.length;
  }
  for (const c of centralChunks) {
    out.set(c, ptr);
    ptr += c.length;
  }
  out.set(eocd, ptr);
  return out;
}

export function parseStoreZip(zipBytes) {
  const buf = zipBytes instanceof Uint8Array ? zipBytes : new Uint8Array(zipBytes);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (readU32LE(buf, i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('Invalid ZIP archive: EOCD signature missing');
  const count = readU16LE(buf, eocdOffset + 10);
  let ptr = readU32LE(buf, eocdOffset + 16);
  const decoder = new TextDecoder('utf-8');
  const entries = [];

  for (let i = 0; i < count; i += 1) {
    if (readU32LE(buf, ptr) !== 0x02014b50) {
      throw new Error(`Invalid Central Directory signature at ${ptr}`);
    }
    const centralFlags = readU16LE(buf, ptr + 8);
    const compSize = readU32LE(buf, ptr + 20);
    const uncompSize = readU32LE(buf, ptr + 24);
    const nameLen = readU16LE(buf, ptr + 28);
    const extraLen = readU16LE(buf, ptr + 30);
    const commentLen = readU16LE(buf, ptr + 32);
    const localOffset = readU32LE(buf, ptr + 42);
    const name = decoder.decode(buf.subarray(ptr + 46, ptr + 46 + nameLen));
    const localFlags = readU16LE(buf, localOffset + 6);

    entries.push({
      name,
      compressedBytes: compSize,
      uncompressedBytes: uncompSize,
      utf8Bit11: Boolean((centralFlags & ZIP_UTF8_FLAG) && (localFlags & ZIP_UTF8_FLAG)),
    });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

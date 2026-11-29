/**
 * PixelVault Pure Binary Image Forensics & Lossless Metadata / aCropalypse Scrubber Engine v1.0.0
 * Zero external dependencies. Runs identically in Node.js (Uint8Array/Buffer) and Browser (Uint8Array)
 * with strict connect-src 'none' compatibility and zero Canvas generation loss.
 */

export const ENGINE_VERSION = '1.0.0';

export const CRC32_TABLE = (() => {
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

export function crc32TwoSlices(a, b) {
  let crc = 0xffffffff;
  for (let i = 0; i < a.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ a[i]) & 0xff] ^ (crc >>> 8);
  }
  for (let i = 0; i < b.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ b[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function adler32Bytes(bytes) {
  let s1 = 1;
  let s2 = 0;
  const MOD = 65521;
  let i = 0;
  while (i < bytes.length) {
    const end = Math.min(i + 5552, bytes.length);
    while (i < end) {
      s1 += bytes[i++];
      s2 += s1;
    }
    s1 %= MOD;
    s2 %= MOD;
  }
  return ((s2 << 16) | s1) >>> 0;
}

export function toUint8Array(input) {
  if (input instanceof Uint8Array) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  if (Array.isArray(input)) {
    return Uint8Array.from(input);
  }
  throw new TypeError('Expected Uint8Array or ArrayBuffer image byte stream');
}

function readU16BE(b, o) {
  return ((b[o] << 8) | b[o + 1]) >>> 0;
}

function readU32BE(b, o) {
  return (((b[o] << 24) >>> 0) + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3])) >>> 0;
}

function readU16LE(b, o) {
  return (b[o] | (b[o + 1] << 8)) >>> 0;
}

function readU32LE(b, o) {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | ((b[o + 3] << 24) >>> 0)) >>> 0;
}

function writeU16BE(b, o, v) {
  b[o] = (v >>> 8) & 0xff;
  b[o + 1] = v & 0xff;
}

function writeU32BE(b, o, v) {
  b[o] = (v >>> 24) & 0xff;
  b[o + 1] = (v >>> 16) & 0xff;
  b[o + 2] = (v >>> 8) & 0xff;
  b[o + 3] = v & 0xff;
}

function writeU16LE(b, o, v) {
  b[o] = v & 0xff;
  b[o + 1] = (v >>> 8) & 0xff;
}

function writeU32LE(b, o, v) {
  b[o] = v & 0xff;
  b[o + 1] = (v >>> 8) & 0xff;
  b[o + 2] = (v >>> 16) & 0xff;
  b[o + 3] = (v >>> 24) & 0xff;
}

function concatUint8Arrays(chunks) {
  let total = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    total += chunks[i].length;
  }
  const out = new Uint8Array(total);
  let ptr = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    out.set(chunks[i], ptr);
    ptr += chunks[i].length;
  }
  return out;
}

function asciiFromBytes(b, start = 0, end = b.length) {
  let s = '';
  const lim = Math.min(b.length, end);
  for (let i = start; i < lim; i += 1) {
    s += String.fromCharCode(b[i]);
  }
  return s;
}

function utf8FromBytes(b) {
  return new TextDecoder('utf-8', { fatal: false }).decode(b);
}

function latin1FromBytes(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 1) {
    s += String.fromCharCode(b[i]);
  }
  return s;
}

function utf8ToBytes(str) {
  if (str instanceof Uint8Array) return str;
  return new TextEncoder().encode(String(str));
}

function bytesToHexPreview(b, maxBytes = 16) {
  const n = Math.min(b.length, maxBytes);
  const parts = [];
  for (let i = 0; i < n; i += 1) {
    parts.push(b[i].toString(16).padStart(2, '0').toUpperCase());
  }
  return parts.join(' ') + (b.length > maxBytes ? ' ...' : '');
}

/**
 * Pure-JS RFC 1950 / RFC 1951 Zlib & Deflate implementation (works identically in Node and Browser without node:zlib).
 */
const DEFLATE_LEN_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
  35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
];
const DEFLATE_LEN_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
  3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DEFLATE_DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
  257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DEFLATE_DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
  7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const DEFLATE_CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

function buildCanonicalHuffman(codeLengths) {
  let maxBits = 0;
  for (let i = 0; i < codeLengths.length; i += 1) {
    if (codeLengths[i] > maxBits) maxBits = codeLengths[i];
  }
  if (maxBits === 0) {
    return { maxBits: 1, byLen: [new Map(), new Map()] };
  }
  const blCount = new Int32Array(maxBits + 1);
  for (let i = 0; i < codeLengths.length; i += 1) {
    const len = codeLengths[i];
    if (len > 0) blCount[len] += 1;
  }
  const nextCode = new Int32Array(maxBits + 1);
  let code = 0;
  for (let bits = 1; bits <= maxBits; bits += 1) {
    code = (code + blCount[bits - 1]) << 1;
    nextCode[bits] = code;
  }
  const byLen = Array.from({ length: maxBits + 1 }, () => new Map());
  for (let sym = 0; sym < codeLengths.length; sym += 1) {
    const len = codeLengths[sym];
    if (len > 0) {
      byLen[len].set(nextCode[len], sym);
      nextCode[len] += 1;
    }
  }
  return { maxBits, byLen };
}

const FIXED_LIT_TABLE = (() => {
  const lens = new Uint8Array(288);
  for (let i = 0; i <= 143; i += 1) lens[i] = 8;
  for (let i = 144; i <= 255; i += 1) lens[i] = 9;
  for (let i = 256; i <= 279; i += 1) lens[i] = 7;
  for (let i = 280; i <= 287; i += 1) lens[i] = 8;
  return buildCanonicalHuffman(lens);
})();

const FIXED_DIST_TABLE = (() => {
  const lens = new Uint8Array(32);
  lens.fill(5);
  return buildCanonicalHuffman(lens);
})();

export function inflateZlibSync(zlibBytes, maxOutputBytes = 16 * 1024 * 1024) {
  const src = toUint8Array(zlibBytes);
  if (src.length < 6) {
    throw new Error('Zlib stream too short (< 6 bytes)');
  }
  const cmf = src[0];
  const flg = src[1];
  if ((cmf & 0x0f) !== 8) {
    throw new Error(`Unsupported Zlib compression method: ${cmf & 0x0f}`);
  }
  if (((cmf << 8) + flg) % 31 !== 0) {
    throw new Error('Invalid Zlib FCHECK header checksum');
  }
  if ((flg & 0x20) !== 0) {
    throw new Error('Zlib preset FDICT dictionary is not supported');
  }

  let bytePos = 2;
  let bitBuf = 0;
  let bitCount = 0;

  const ensureBits = (n) => {
    while (bitCount < n) {
      if (bytePos >= src.length) {
        throw new Error('Unexpected end of deflate bitstream');
      }
      bitBuf |= src[bytePos++] << bitCount;
      bitCount += 8;
    }
  };

  const readBits = (n) => {
    if (n === 0) return 0;
    ensureBits(n);
    const val = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return val;
  };

  const decodeSymbol = (table) => {
    let code = 0;
    for (let len = 1; len <= table.maxBits; len += 1) {
      ensureBits(1);
      code = (code << 1) | (bitBuf & 1);
      bitBuf >>>= 1;
      bitCount -= 1;
      const sym = table.byLen[len].get(code);
      if (sym !== undefined) return sym;
    }
    throw new Error('Invalid Huffman prefix code in deflate stream');
  };

  let out = new Uint8Array(Math.min(Math.max(256, src.length * 4), maxOutputBytes));
  let outPos = 0;
  const pushByte = (b) => {
    if (outPos >= maxOutputBytes) {
      throw new Error(`Inflated payload exceeds safety limit (${maxOutputBytes} bytes)`);
    }
    if (outPos >= out.length) {
      const grown = new Uint8Array(Math.min(maxOutputBytes, out.length * 2));
      grown.set(out);
      out = grown;
    }
    out[outPos++] = b;
  };

  let bfinal = 0;
  while (bfinal === 0) {
    bfinal = readBits(1);
    const btype = readBits(2);

    if (btype === 0) {
      // Stored uncompressed block: align to next byte boundary
      bitBuf = 0;
      bitCount = 0;
      if (bytePos + 4 > src.length) {
        throw new Error('Truncated stored deflate block header');
      }
      const len = readU16LE(src, bytePos);
      const nlen = readU16LE(src, bytePos + 2);
      bytePos += 4;
      if (((len ^ 0xffff) & 0xffff) !== nlen) {
        throw new Error('Stored deflate block LEN/NLEN complement mismatch');
      }
      if (bytePos + len > src.length) {
        throw new Error('Truncated stored deflate block data');
      }
      for (let i = 0; i < len; i += 1) {
        pushByte(src[bytePos++]);
      }
    } else if (btype === 1 || btype === 2) {
      let litTable = FIXED_LIT_TABLE;
      let distTable = FIXED_DIST_TABLE;

      if (btype === 2) {
        const hlit = readBits(5) + 257;
        const hdist = readBits(5) + 1;
        const hclen = readBits(4) + 4;
        const clLens = new Uint8Array(19);
        for (let i = 0; i < hclen; i += 1) {
          clLens[DEFLATE_CL_ORDER[i]] = readBits(3);
        }
        const clTable = buildCanonicalHuffman(clLens);
        const totalCodes = hlit + hdist;
        const codeLens = new Uint8Array(totalCodes);
        let idx = 0;
        while (idx < totalCodes) {
          const sym = decodeSymbol(clTable);
          if (sym <= 15) {
            codeLens[idx++] = sym;
          } else if (sym === 16) {
            if (idx === 0) throw new Error('Invalid repeat code 16 at start of dynamic Huffman table');
            const prev = codeLens[idx - 1];
            const rep = 3 + readBits(2);
            for (let r = 0; r < rep && idx < totalCodes; r += 1) codeLens[idx++] = prev;
          } else if (sym === 17) {
            const rep = 3 + readBits(3);
            for (let r = 0; r < rep && idx < totalCodes; r += 1) codeLens[idx++] = 0;
          } else if (sym === 18) {
            const rep = 11 + readBits(7);
            for (let r = 0; r < rep && idx < totalCodes; r += 1) codeLens[idx++] = 0;
          } else {
            throw new Error(`Invalid code-length symbol ${sym}`);
          }
        }
        litTable = buildCanonicalHuffman(codeLens.subarray(0, hlit));
        distTable = buildCanonicalHuffman(codeLens.subarray(hlit));
      }

      while (true) {
        const sym = decodeSymbol(litTable);
        if (sym === 256) break;
        if (sym < 256) {
          pushByte(sym);
        } else {
          const lenIdx = sym - 257;
          if (lenIdx < 0 || lenIdx >= DEFLATE_LEN_BASE.length) {
            throw new Error(`Invalid deflate length symbol ${sym}`);
          }
          const length = DEFLATE_LEN_BASE[lenIdx] + readBits(DEFLATE_LEN_EXTRA[lenIdx]);
          const distSym = decodeSymbol(distTable);
          if (distSym < 0 || distSym >= DEFLATE_DIST_BASE.length) {
            throw new Error(`Invalid deflate distance symbol ${distSym}`);
          }
          const distance = DEFLATE_DIST_BASE[distSym] + readBits(DEFLATE_DIST_EXTRA[distSym]);
          if (distance > outPos) {
            throw new Error('Deflate back-reference exceeds output start');
          }
          for (let k = 0; k < length; k += 1) {
            pushByte(out[outPos - distance]);
          }
        }
      }
    } else {
      throw new Error('Reserved deflate block type 3');
    }
  }

  // Align to byte boundary and check Adler-32 trailer if present
  bitBuf = 0;
  bitCount = 0;
  const result = out.subarray(0, outPos);
  if (bytePos + 4 <= src.length) {
    const expectedAdler = readU32BE(src, bytePos);
    const actualAdler = adler32Bytes(result);
    if (expectedAdler !== actualAdler) {
      throw new Error('Zlib Adler-32 trailer checksum mismatch');
    }
  }
  return result;
}

export function deflateStoredZlibSync(rawBytes) {
  const raw = toUint8Array(rawBytes);
  const blocks = [];
  // RFC 1950 header: CMF=0x78 (deflate, 32K window), FLG=0x01 (0x7801 % 31 === 0)
  blocks.push(new Uint8Array([0x78, 0x01]));

  let offset = 0;
  if (raw.length === 0) {
    blocks.push(new Uint8Array([0x01, 0x00, 0x00, 0xff, 0xff]));
  } else {
    while (offset < raw.length) {
      const chunkLen = Math.min(65535, raw.length - offset);
      const isFinal = offset + chunkLen >= raw.length ? 1 : 0;
      const hdr = new Uint8Array(5);
      hdr[0] = isFinal; // BFINAL=0/1, BTYPE=00 (stored)
      writeU16LE(hdr, 1, chunkLen);
      writeU16LE(hdr, 3, (~chunkLen) & 0xffff);
      blocks.push(hdr);
      blocks.push(raw.subarray(offset, offset + chunkLen));
      offset += chunkLen;
    }
  }

  const trailer = new Uint8Array(4);
  writeU32BE(trailer, 0, adler32Bytes(raw));
  blocks.push(trailer);
  return concatUint8Arrays(blocks);
}

/**
 * Format detection (PNG / JPEG / WebP).
 */
export function detectImageFormat(bytes) {
  const b = toUint8Array(bytes);
  if (
    b.length >= 8 &&
    b[0] === 0x89 &&
    b[1] === 0x50 &&
    b[2] === 0x4e &&
    b[3] === 0x47 &&
    b[4] === 0x0d &&
    b[5] === 0x0a &&
    b[6] === 0x1a &&
    b[7] === 0x0a
  ) {
    return 'png';
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    return 'jpeg';
  }
  if (
    b.length >= 12 &&
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50
  ) {
    return 'webp';
  }
  return 'unknown';
}

/**
 * Little-Endian ('II') & Big-Endian ('MM') TIFF / EXIF / GPS / IFD1 Embedded Thumbnail Parser.
 */
const TIFF_TYPE_SIZES = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  6: 1, // SBYTE
  7: 1, // UNDEFINED
  8: 2, // SSHORT
  9: 4, // SLONG
  10: 8, // SRATIONAL
};

const IFD0_TAG_NAMES = {
  0x010e: 'ImageDescription',
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x013b: 'Artist',
  0x8298: 'Copyright',
  0x8769: 'ExifIFDPointer',
  0x8825: 'GPSInfoIFDPointer',
};

const EXIF_SUB_TAG_NAMES = {
  0x9003: 'DateTimeOriginal',
  0x9004: 'DateTimeDigitized',
  0x9286: 'UserComment',
  0xa420: 'ImageUniqueID',
  0xa430: 'CameraOwnerName',
  0xa431: 'BodySerialNumber',
  0xa433: 'LensMake',
  0xa434: 'LensModel',
  0xa435: 'LensSerialNumber',
};

export function parseTiffExif(tiffSlice) {
  const buf = toUint8Array(tiffSlice);
  if (buf.length < 8) {
    return { valid: false, reason: 'TIFF slice shorter than 8 bytes' };
  }

  let littleEndian = false;
  if (buf[0] === 0x49 && buf[1] === 0x49) {
    littleEndian = true;
  } else if (buf[0] === 0x4d && buf[1] === 0x4d) {
    littleEndian = false;
  } else {
    return { valid: false, reason: 'Missing II or MM TIFF byte-order header' };
  }

  const r16 = (off) => (littleEndian ? readU16LE(buf, off) : readU16BE(buf, off));
  const r32 = (off) => (littleEndian ? readU32LE(buf, off) : readU32BE(buf, off));
  const rS32 = (off) => r32(off) | 0;

  const magic = r16(2);
  if (magic !== 0x002a) {
    return { valid: false, reason: `Unexpected TIFF magic 0x${magic.toString(16)}` };
  }

  const ifd0Offset = r32(4);
  if (ifd0Offset < 8 || ifd0Offset + 2 > buf.length) {
    return { valid: false, reason: 'IFD0 offset out of bounds' };
  }

  const readEntryValue = (type, count, valOrOffsetFieldPos) => {
    const unit = TIFF_TYPE_SIZES[type] || 1;
    const byteLen = unit * count;
    let dataPos = valOrOffsetFieldPos;
    if (byteLen > 4) {
      dataPos = r32(valOrOffsetFieldPos);
      if (dataPos + byteLen > buf.length) return null;
    } else if (dataPos + byteLen > buf.length) {
      return null;
    }

    if (type === 2) {
      // ASCII (trim trailing NULs)
      const slice = buf.subarray(dataPos, dataPos + byteLen);
      return utf8FromBytes(slice).replace(/\0+$/g, '').trim();
    }
    if (type === 1 || type === 7) {
      if (count === 1) return buf[dataPos];
      return buf.subarray(dataPos, dataPos + byteLen);
    }
    if (type === 3) {
      const vals = [];
      for (let i = 0; i < count; i += 1) vals.push(r16(dataPos + i * 2));
      return count === 1 ? vals[0] : vals;
    }
    if (type === 4) {
      const vals = [];
      for (let i = 0; i < count; i += 1) vals.push(r32(dataPos + i * 4));
      return count === 1 ? vals[0] : vals;
    }
    if (type === 5) {
      const vals = [];
      for (let i = 0; i < count; i += 1) {
        const num = r32(dataPos + i * 8);
        const den = r32(dataPos + i * 8 + 4);
        vals.push({ num, den, float: den !== 0 ? num / den : 0 });
      }
      return count === 1 ? vals[0] : vals;
    }
    if (type === 10) {
      const vals = [];
      for (let i = 0; i < count; i += 1) {
        const num = rS32(dataPos + i * 8);
        const den = rS32(dataPos + i * 8 + 4);
        vals.push({ num, den, float: den !== 0 ? num / den : 0 });
      }
      return count === 1 ? vals[0] : vals;
    }
    return null;
  };

  const walkIfd = (ifdOffset) => {
    if (!ifdOffset || ifdOffset + 2 > buf.length) {
      return { entries: new Map(), nextIfdOffset: 0 };
    }
    const entryCount = r16(ifdOffset);
    const entries = new Map();
    const maxSafeEntries = Math.min(entryCount, 256);
    let cursor = ifdOffset + 2;
    for (let i = 0; i < maxSafeEntries; i += 1) {
      if (cursor + 12 > buf.length) break;
      const tag = r16(cursor);
      const type = r16(cursor + 2);
      const count = r32(cursor + 4);
      const val = readEntryValue(type, count, cursor + 8);
      if (val !== null) {
        entries.set(tag, val);
      }
      cursor += 12;
    }
    const nextIfdOffset = cursor + 4 <= buf.length ? r32(cursor) : 0;
    return { entries, nextIfdOffset };
  };

  const ifd0 = walkIfd(ifd0Offset);
  const fields = {};
  for (const [tag, val] of ifd0.entries.entries()) {
    const name = IFD0_TAG_NAMES[tag];
    if (name && name !== 'ExifIFDPointer' && name !== 'GPSInfoIFDPointer') {
      fields[name] = val;
    }
  }

  // Exif SubIFD
  const exifPtr = ifd0.entries.get(0x8769);
  if (typeof exifPtr === 'number' && exifPtr > 0 && exifPtr < buf.length) {
    const subIfd = walkIfd(exifPtr);
    for (const [tag, val] of subIfd.entries.entries()) {
      const name = EXIF_SUB_TAG_NAMES[tag];
      if (!name) continue;
      if (tag === 0x9286 && val instanceof Uint8Array) {
        // UserComment starts with 8-byte character code prefix ("ASCII\0\0\0" or "UNICODE\0")
        const rawBody = val.length > 8 ? val.subarray(8) : val;
        fields.UserComment = utf8FromBytes(rawBody).replace(/\0+$/g, '').trim();
      } else {
        fields[name] = val;
      }
    }
  }

  // GPS IFD -> RATIONAL DMS to signed decimal degrees
  let gps = null;
  const gpsPtr = ifd0.entries.get(0x8825);
  if (typeof gpsPtr === 'number' && gpsPtr > 0 && gpsPtr < buf.length) {
    const gpsIfd = walkIfd(gpsPtr);
    const latRefRaw = String(gpsIfd.entries.get(0x0001) || 'N').trim().toUpperCase();
    const latVals = gpsIfd.entries.get(0x0002);
    const lonRefRaw = String(gpsIfd.entries.get(0x0003) || 'E').trim().toUpperCase();
    const lonVals = gpsIfd.entries.get(0x0004);
    const altRef = gpsIfd.entries.get(0x0005);
    const altVal = gpsIfd.entries.get(0x0006);
    const gpsDate = gpsIfd.entries.get(0x001d);

    if (Array.isArray(latVals) && latVals.length === 3 && Array.isArray(lonVals) && lonVals.length === 3) {
      const latAbs = latVals[0].float + latVals[1].float / 60 + latVals[2].float / 3600;
      const lonAbs = lonVals[0].float + lonVals[1].float / 60 + lonVals[2].float / 3600;
      const latitude = Number(((latRefRaw === 'S' ? -1 : 1) * latAbs).toFixed(6));
      const longitude = Number(((lonRefRaw === 'W' ? -1 : 1) * lonAbs).toFixed(6));
      const dmsString = `${latVals[0].float.toFixed(0)}° ${latVals[1].float.toFixed(0)}' ${latVals[2].float.toFixed(2)}" ${latRefRaw}, ${lonVals[0].float.toFixed(0)}° ${lonVals[1].float.toFixed(0)}' ${lonVals[2].float.toFixed(2)}" ${lonRefRaw}`;

      gps = {
        latitude,
        longitude,
        latRef: latRefRaw,
        lonRef: lonRefRaw,
        dms: dmsString,
        ...(altVal && typeof altVal.float === 'number'
          ? { altitudeMeters: Number(((altRef === 1 ? -1 : 1) * altVal.float).toFixed(2)) }
          : {}),
        ...(typeof gpsDate === 'string' && gpsDate ? { dateStamp: gpsDate } : {}),
      };
    }
  }

  // IFD1 Embedded Thumbnail (`JPEGInterchangeFormat` 0x0201 + `JPEGInterchangeFormatLength` 0x0202)
  let embeddedThumbnail = null;
  if (ifd0.nextIfdOffset > 0 && ifd0.nextIfdOffset < buf.length) {
    const ifd1 = walkIfd(ifd0.nextIfdOffset);
    const thumbOffset = ifd1.entries.get(0x0201);
    const thumbLength = ifd1.entries.get(0x0202);
    if (
      typeof thumbOffset === 'number' &&
      typeof thumbLength === 'number' &&
      thumbOffset > 0 &&
      thumbLength > 4 &&
      thumbOffset + thumbLength <= buf.length
    ) {
      const thumbSlice = buf.slice(thumbOffset, thumbOffset + thumbLength);
      const hasJpegSig = thumbSlice[0] === 0xff && thumbSlice[1] === 0xd8;
      let thumbWidth = null;
      let thumbHeight = null;
      if (hasJpegSig) {
        const dims = extractJpegDimensionsQuick(thumbSlice);
        thumbWidth = dims.width;
        thumbHeight = dims.height;
      }
      embeddedThumbnail = {
        offsetInTiff: thumbOffset,
        byteLength: thumbLength,
        validJpegSignature: hasJpegSig,
        width: thumbWidth,
        height: thumbHeight,
        bytes: thumbSlice,
      };
    }
  }

  return {
    valid: true,
    endianness: littleEndian ? 'II' : 'MM',
    fields,
    gps,
    embeddedThumbnail,
  };
}

function extractJpegDimensionsQuick(jpegBytes) {
  let ptr = 2;
  while (ptr + 4 <= jpegBytes.length) {
    if (jpegBytes[ptr] !== 0xff) {
      ptr += 1;
      continue;
    }
    while (ptr < jpegBytes.length && jpegBytes[ptr] === 0xff) ptr += 1;
    if (ptr >= jpegBytes.length) break;
    const marker = jpegBytes[ptr++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (ptr + 2 > jpegBytes.length) break;
    const segLen = readU16BE(jpegBytes, ptr);
    if (segLen < 2 || ptr + segLen > jpegBytes.length) break;
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (segLen >= 7) {
        return {
          height: readU16BE(jpegBytes, ptr + 3),
          width: readU16BE(jpegBytes, ptr + 5),
        };
      }
    }
    ptr += segLen;
  }
  return { width: null, height: null };
}

/**
 * Classifies AI workflow / prompt / Adobe XMP / C2PA text chunks.
 */
function classifyMetadataTextLeak(keyword, text, containerChunk) {
  const keyLower = String(keyword || '').trim().toLowerCase();
  const sample = String(text || '');
  const trimmed = sample.trim();

  if (
    keyLower === 'workflow' ||
    keyLower === 'prompt' ||
    (trimmed.startsWith('{') &&
      /("KSampler"|"CheckpointLoaderSimple"|"CLIPTextEncode"|"VAEDecode"|"LoraLoader")/.test(trimmed))
  ) {
    // Extract node/checkpoint summary safely
    const ckptMatches = [...trimmed.matchAll(/"([^"]+\.(?:safetensors|ckpt|pt|gguf))"/gi)].map((m) => m[1]);
    return {
      category: 'AI_WORKFLOW_GRAPH',
      severity: 'HIGH',
      title: `ComfyUI Node Graph / Prompt Leak (${containerChunk}:${keyword || 'json'})`,
      detail:
        ckptMatches.length > 0
          ? `Exposes full ComfyUI JSON workflow (${sample.length} chars) including model weights: ${[...new Set(ckptMatches)].slice(0, 3).join(', ')}.`
          : `Exposes proprietary ComfyUI generation prompt/workflow JSON (${sample.length} chars).`,
      preview: trimmed.slice(0, 180),
    };
  }

  if (
    keyLower === 'parameters' ||
    keyLower === 'sd-metadata' ||
    keyLower === 'invokeai_metadata' ||
    (/\bSteps:\s*\d+/i.test(sample) && /\b(?:Sampler|CFG scale|Seed|Model):/i.test(sample))
  ) {
    return {
      category: 'AI_PROMPT_PARAMETERS',
      severity: 'HIGH',
      title: `Stable Diffusion / Forge Prompt & LoRA Parameters (${containerChunk}:${keyword || 'parameters'})`,
      detail: `Exposes raw generation prompt, negative prompt, seed, and sampler settings (${sample.length} chars).`,
      preview: trimmed.replace(/\s+/g, ' ').slice(0, 180),
    };
  }

  if (
    keyLower === 'xml:com.adobe.xmp' ||
    keyLower === 'xmp' ||
    sample.includes('x:xmpmeta') ||
    sample.includes('http://ns.adobe.com/xap/1.0/')
  ) {
    const hasAi = /comfyui|stable\s*diffusion|midjourney|firefly|dalle|c2pa/i.test(sample);
    return {
      category: hasAi ? 'XMP_AI_PROVENANCE' : 'XMP_DOCUMENT_HISTORY',
      severity: hasAi ? 'HIGH' : 'MEDIUM',
      title: `Adobe XMP Packet (${containerChunk})`,
      detail: `Contains XML document history, creator tool, or edit identifiers (${sample.length} chars).`,
      preview: trimmed.replace(/\s+/g, ' ').slice(0, 180),
    };
  }

  return {
    category: 'ANCILLARY_TEXT_METADATA',
    severity: 'LOW',
    title: `Embedded Text Chunk (${containerChunk}${keyword ? `:${keyword}` : ''})`,
    detail: `Contains ${sample.length} chars of non-pixel text metadata.`,
    preview: trimmed.replace(/\s+/g, ' ').slice(0, 140),
  };
}

function pushExifFindings(findings, exifInfo, sourceLabel) {
  if (!exifInfo || !exifInfo.valid) return;

  if (exifInfo.gps) {
    findings.push({
      category: 'EXIF_GPS_COORDINATES',
      severity: 'CRITICAL',
      source: sourceLabel,
      title: `Exact EXIF GPS Coordinates (${exifInfo.gps.latitude}, ${exifInfo.gps.longitude})`,
      detail: `DMS ${exifInfo.gps.dms} embedded in ${exifInfo.endianness}-endian TIFF GPSIFD.`,
      coordinates: exifInfo.gps,
    });
  }

  if (exifInfo.embeddedThumbnail) {
    const th = exifInfo.embeddedThumbnail;
    const dimNote = th.width && th.height ? ` (${th.width}x${th.height})` : '';
    findings.push({
      category: 'EXIF_EMBEDDED_THUMBNAIL',
      severity: 'HIGH',
      source: sourceLabel,
      title: `Embedded IFD1 Uncropped Thumbnail JPEG${dimNote}`,
      detail: `Retains a ${th.byteLength}-byte secondary JPEG inside EXIF IFD1 that frequently preserves pre-crop regions.`,
      thumbnailBytes: th.byteLength,
      thumbnailWidth: th.width,
      thumbnailHeight: th.height,
    });
  }

  const deviceParts = [
    exifInfo.fields.Make,
    exifInfo.fields.Model,
    exifInfo.fields.LensModel,
    exifInfo.fields.BodySerialNumber ? `SN:${exifInfo.fields.BodySerialNumber}` : null,
    exifInfo.fields.LensSerialNumber ? `LensSN:${exifInfo.fields.LensSerialNumber}` : null,
    exifInfo.fields.CameraOwnerName ? `Owner:${exifInfo.fields.CameraOwnerName}` : null,
    exifInfo.fields.Artist ? `Artist:${exifInfo.fields.Artist}` : null,
    exifInfo.fields.Software ? `SW:${exifInfo.fields.Software}` : null,
    exifInfo.fields.DateTimeOriginal || exifInfo.fields.DateTime || null,
  ].filter(Boolean);

  if (deviceParts.length > 0) {
    const hasSerialOrOwner = Boolean(
      exifInfo.fields.BodySerialNumber ||
        exifInfo.fields.LensSerialNumber ||
        exifInfo.fields.CameraOwnerName ||
        exifInfo.fields.Artist
    );
    findings.push({
      category: 'EXIF_DEVICE_AND_SERIAL',
      severity: hasSerialOrOwner ? 'HIGH' : 'MEDIUM',
      source: sourceLabel,
      title: `Camera / Device Fingerprint & Timestamp (${sourceLabel})`,
      detail: deviceParts.join(' · '),
    });
  }

  if (exifInfo.fields.UserComment) {
    const leak = classifyMetadataTextLeak('UserComment', exifInfo.fields.UserComment, sourceLabel);
    findings.push({ ...leak, source: sourceLabel });
  }
}

/**
 * PNG Binary Chunk Walker & Forensic Scanner.
 */
const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_STRIP_TYPES = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'caBX', 'jumb']);

export function inspectPngBytes(bytes) {
  const buf = toUint8Array(bytes);
  if (detectImageFormat(buf) !== 'png') {
    throw new Error('Invalid PNG signature');
  }

  const chunks = [];
  const findings = [];
  const extractedTexts = [];
  let exif = null;
  let width = null;
  let height = null;
  let bitDepth = null;
  let colorType = null;
  let ptr = 8;
  let iendEndOffset = null;
  let invalidCrcCount = 0;

  while (ptr + 12 <= buf.length) {
    const length = readU32BE(buf, ptr);
    const type = asciiFromBytes(buf, ptr + 4, ptr + 8);
    const dataStart = ptr + 8;
    const dataEnd = dataStart + length;
    const crcEnd = dataEnd + 4;
    if (crcEnd > buf.length) {
      findings.push({
        category: 'TRUNCATED_CHUNK',
        severity: 'HIGH',
        source: `PNG:${type}`,
        title: `Truncated PNG Chunk (${type})`,
        detail: `Declared ${length} bytes at offset ${ptr}, exceeding file end (${buf.length}).`,
      });
      break;
    }

    const typeSlice = buf.subarray(ptr + 4, ptr + 8);
    const dataSlice = buf.subarray(dataStart, dataEnd);
    const declaredCrc = readU32BE(buf, dataEnd);
    const computedCrc = crc32TwoSlices(typeSlice, dataSlice);
    const crcValid = declaredCrc === computedCrc;
    if (!crcValid) {
      invalidCrcCount += 1;
      findings.push({
        category: 'PNG_CRC_MISMATCH',
        severity: 'MEDIUM',
        source: `PNG:${type}`,
        title: `CRC-32 Checksum Mismatch on ${type} Chunk`,
        detail: `Declared 0x${declaredCrc.toString(16).padStart(8, '0')}, computed 0x${computedCrc.toString(16).padStart(8, '0')}.`,
      });
    }

    chunks.push({
      type,
      offset: ptr,
      length,
      totalBytes: 12 + length,
      crc: declaredCrc,
      crcValid,
      strippable: PNG_STRIP_TYPES.has(type),
    });

    if (type === 'IHDR' && length >= 13) {
      width = readU32BE(dataSlice, 0);
      height = readU32BE(dataSlice, 4);
      bitDepth = dataSlice[8];
      colorType = dataSlice[9];
    } else if (type === 'tEXt') {
      const nul = dataSlice.indexOf(0);
      const keyword = nul >= 0 ? latin1FromBytes(dataSlice.subarray(0, nul)) : 'tEXt';
      const valBytes = nul >= 0 ? dataSlice.subarray(nul + 1) : dataSlice;
      const text = utf8FromBytes(valBytes);
      extractedTexts.push({ chunk: 'tEXt', keyword, text });
      findings.push({ ...classifyMetadataTextLeak(keyword, text, 'PNG tEXt'), source: `PNG:tEXt:${keyword}` });
    } else if (type === 'zTXt') {
      const nul = dataSlice.indexOf(0);
      if (nul >= 0 && nul + 2 <= dataSlice.length) {
        const keyword = latin1FromBytes(dataSlice.subarray(0, nul));
        const compMethod = dataSlice[nul + 1];
        const compPayload = dataSlice.subarray(nul + 2);
        if (compMethod === 0) {
          try {
            const inflated = inflateZlibSync(compPayload);
            const text = utf8FromBytes(inflated);
            extractedTexts.push({ chunk: 'zTXt', keyword, text, compressedBytes: compPayload.length });
            findings.push({ ...classifyMetadataTextLeak(keyword, text, 'PNG zTXt'), source: `PNG:zTXt:${keyword}` });
          } catch (err) {
            findings.push({
              category: 'ANCILLARY_TEXT_METADATA',
              severity: 'MEDIUM',
              source: `PNG:zTXt:${keyword}`,
              title: `Compressed zTXt Chunk (${keyword})`,
              detail: `Contains ${compPayload.length} compressed metadata bytes (${err.message}).`,
            });
          }
        }
      }
    } else if (type === 'iTXt') {
      const nul1 = dataSlice.indexOf(0);
      if (nul1 >= 0 && nul1 + 3 <= dataSlice.length) {
        const keyword = utf8FromBytes(dataSlice.subarray(0, nul1));
        const compFlag = dataSlice[nul1 + 1];
        const compMethod = dataSlice[nul1 + 2];
        let cursor = nul1 + 3;
        const nul2 = dataSlice.indexOf(0, cursor);
        if (nul2 >= 0) {
          cursor = nul2 + 1;
          const nul3 = dataSlice.indexOf(0, cursor);
          if (nul3 >= 0) {
            const bodySlice = dataSlice.subarray(nul3 + 1);
            try {
              const rawTextBytes = compFlag === 1 && compMethod === 0 ? inflateZlibSync(bodySlice) : bodySlice;
              const text = utf8FromBytes(rawTextBytes);
              extractedTexts.push({ chunk: 'iTXt', keyword, text, compressed: compFlag === 1 });
              findings.push({ ...classifyMetadataTextLeak(keyword, text, 'PNG iTXt'), source: `PNG:iTXt:${keyword}` });
            } catch (err) {
              findings.push({
                category: 'ANCILLARY_TEXT_METADATA',
                severity: 'MEDIUM',
                source: `PNG:iTXt:${keyword}`,
                title: `Compressed iTXt Chunk (${keyword})`,
                detail: `Contains ${bodySlice.length} bytes (${err.message}).`,
              });
            }
          }
        }
      }
    } else if (type === 'eXIf') {
      const tiffStart =
        dataSlice.length >= 6 && asciiFromBytes(dataSlice, 0, 4) === 'Exif'
          ? dataSlice.subarray(6)
          : dataSlice;
      exif = parseTiffExif(tiffStart);
      if (exif.valid) {
        pushExifFindings(findings, exif, 'PNG:eXIf');
      } else {
        findings.push({
          category: 'EXIF_RAW_CHUNK',
          severity: 'MEDIUM',
          source: 'PNG:eXIf',
          title: 'Embedded PNG eXIf Chunk',
          detail: `${length} bytes of raw EXIF payload.`,
        });
      }
    } else if (type === 'tIME' && length === 7) {
      const yr = readU16BE(dataSlice, 0);
      const mo = String(dataSlice[2]).padStart(2, '0');
      const dy = String(dataSlice[3]).padStart(2, '0');
      const hr = String(dataSlice[4]).padStart(2, '0');
      const mn = String(dataSlice[5]).padStart(2, '0');
      const sc = String(dataSlice[6]).padStart(2, '0');
      const iso = `${yr}-${mo}-${dy}T${hr}:${mn}:${sc}Z`;
      findings.push({
        category: 'TIMESTAMP_METADATA',
        severity: 'LOW',
        source: 'PNG:tIME',
        title: `PNG Modification Timestamp (${iso})`,
        detail: `Exposes exact UTC modification timestamp ${iso} in tIME chunk.`,
      });
    } else if (type === 'caBX' || type === 'jumb') {
      findings.push({
        category: 'C2PA_PROVENANCE_MANIFEST',
        severity: 'MEDIUM',
        source: `PNG:${type}`,
        title: `C2PA / JUMBF Content Credentials Chunk (${type})`,
        detail: `Contains ${length} bytes of C2PA provenance and signing tool metadata.`,
      });
    }

    ptr = crcEnd;
    if (type === 'IEND') {
      iendEndOffset = ptr;
      break;
    }
  }

  const trailingBytes = iendEndOffset !== null && buf.length > iendEndOffset ? buf.length - iendEndOffset : 0;
  let trailingPreviewHex = '';
  if (trailingBytes > 0) {
    const tail = buf.subarray(iendEndOffset);
    trailingPreviewHex = bytesToHexPreview(tail, 16);
    findings.push({
      category: 'ACROPALYPSE_TRAILING_BYTES',
      severity: 'CRITICAL',
      source: 'PNG:Post-IEND',
      title: `aCropalypse Trailing Bytes After IEND (${trailingBytes} bytes)`,
      detail: `Detected ${trailingBytes} un-truncated trailing bytes after PNG IEND chunk (CVE-2023-21036 / CVE-2023-28303 crop-leak signature: ${trailingPreviewHex}).`,
      trailingBytes,
      trailingPreviewHex,
    });
  }

  return {
    format: 'png',
    byteLength: buf.length,
    width,
    height,
    bitDepth,
    colorType,
    chunkCount: chunks.length,
    invalidCrcCount,
    chunks,
    trailingBytes,
    trailingPreviewHex,
    extractedTexts,
    exif,
    findings,
  };
}

/**
 * JPEG Binary Marker Walker, SOS Entropy Byte-Stuffing & RST0..RST7 Scanner.
 */
function isJpegStandaloneMarker(marker) {
  return marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7);
}

function isJpegSofMarker(marker) {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  );
}

function markerName(m) {
  if (m === 0xd8) return 'SOI';
  if (m === 0xd9) return 'EOI';
  if (m === 0xda) return 'SOS';
  if (m === 0xdb) return 'DQT';
  if (m === 0xc4) return 'DHT';
  if (m === 0xdd) return 'DRI';
  if (m === 0xfe) return 'COM';
  if (m >= 0xe0 && m <= 0xef) return `APP${m - 0xe0}`;
  if (m >= 0xd0 && m <= 0xd7) return `RST${m - 0xd0}`;
  if (isJpegSofMarker(m)) return `SOF${m - 0xc0}`;
  return `0xFF${m.toString(16).toUpperCase().padStart(2, '0')}`;
}

export function inspectJpegBytes(bytes) {
  const buf = toUint8Array(bytes);
  if (detectImageFormat(buf) !== 'jpeg') {
    throw new Error('Invalid JPEG SOI (FF D8) signature');
  }

  const segments = [
    {
      marker: 0xd8,
      name: 'SOI',
      offset: 0,
      totalBytes: 2,
      strippable: false,
    },
  ];
  const findings = [];
  const extractedTexts = [];
  let exif = null;
  let width = null;
  let height = null;
  let components = null;
  let eoiEndOffset = null;
  let ptr = 2;

  while (ptr < buf.length) {
    // Advance to 0xFF marker prefix
    if (buf[ptr] !== 0xff) {
      ptr += 1;
      continue;
    }
    const markerStart = ptr;
    while (ptr < buf.length && buf[ptr] === 0xff) {
      ptr += 1;
    }
    if (ptr >= buf.length) break;
    const marker = buf[ptr++];
    if (marker === 0x00) {
      continue;
    }

    const name = markerName(marker);
    if (marker === 0xd9) {
      eoiEndOffset = ptr;
      segments.push({
        marker,
        name: 'EOI',
        offset: markerStart,
        totalBytes: ptr - markerStart,
        strippable: false,
      });
      break;
    }

    if (isJpegStandaloneMarker(marker)) {
      segments.push({
        marker,
        name,
        offset: markerStart,
        totalBytes: ptr - markerStart,
        strippable: false,
      });
      continue;
    }

    if (ptr + 2 > buf.length) {
      findings.push({
        category: 'TRUNCATED_SEGMENT',
        severity: 'HIGH',
        source: `JPEG:${name}`,
        title: `Truncated JPEG ${name} Segment Header`,
        detail: `Unexpected EOF at offset ${ptr}.`,
      });
      break;
    }

    const segLen = readU16BE(buf, ptr);
    if (segLen < 2 || ptr + segLen > buf.length) {
      findings.push({
        category: 'TRUNCATED_SEGMENT',
        severity: 'HIGH',
        source: `JPEG:${name}`,
        title: `Out-of-Bounds JPEG ${name} Segment Length (${segLen})`,
        detail: `Segment at offset ${markerStart} exceeds buffer size (${buf.length}).`,
      });
      break;
    }

    const payload = buf.subarray(ptr + 2, ptr + segLen);
    const segEnd = ptr + segLen;
    const isStrippable = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;

    if (isJpegSofMarker(marker) && payload.length >= 6) {
      height = readU16BE(payload, 1);
      width = readU16BE(payload, 3);
      components = payload[5];
    } else if (marker === 0xe0 && payload.length > 16) {
      // APP0 JFIF/JFXX thumbnail check
      if (asciiFromBytes(payload, 0, 5) === 'JFIF\0') {
        const xThumb = payload[12] || 0;
        const yThumb = payload[13] || 0;
        if (xThumb > 0 && yThumb > 0) {
          findings.push({
            category: 'JFIF_EMBEDDED_THUMBNAIL',
            severity: 'MEDIUM',
            source: 'JPEG:APP0',
            title: `JFIF APP0 Uncompressed Thumbnail (${xThumb}x${yThumb})`,
            detail: `Contains ${xThumb * yThumb * 3} bytes of uncompressed RGB thumbnail inside APP0.`,
          });
        }
      } else if (asciiFromBytes(payload, 0, 5) === 'JFXX\0') {
        findings.push({
          category: 'JFIF_EMBEDDED_THUMBNAIL',
          severity: 'HIGH',
          source: 'JPEG:APP0:JFXX',
          title: 'JFXX APP0 Extension Thumbnail',
          detail: `Contains ${payload.length} bytes of embedded JFXX thumbnail metadata.`,
        });
      }
    } else if (marker === 0xe1) {
      if (
        payload.length >= 6 &&
        payload[0] === 0x45 &&
        payload[1] === 0x78 &&
        payload[2] === 0x69 &&
        payload[3] === 0x66 &&
        payload[4] === 0x00 &&
        payload[5] === 0x00
      ) {
        const parsedExif = parseTiffExif(payload.subarray(6));
        if (parsedExif.valid) {
          exif = parsedExif;
          pushExifFindings(findings, parsedExif, 'JPEG:APP1:Exif');
        } else {
          findings.push({
            category: 'EXIF_RAW_CHUNK',
            severity: 'MEDIUM',
            source: 'JPEG:APP1:Exif',
            title: 'JPEG APP1 EXIF Segment',
            detail: `${payload.length} bytes (${parsedExif.reason}).`,
          });
        }
      } else if (asciiFromBytes(payload, 0, 29) === 'http://ns.adobe.com/xap/1.0/\0') {
        const xmpText = utf8FromBytes(payload.subarray(29));
        extractedTexts.push({ chunk: 'APP1:XMP', keyword: 'XMP', text: xmpText });
        findings.push({ ...classifyMetadataTextLeak('XMP', xmpText, 'JPEG APP1 XMP'), source: 'JPEG:APP1:XMP' });
      } else if (asciiFromBytes(payload, 0, 35) === 'http://ns.adobe.com/xmp/extension/\0') {
        const xmpExt = utf8FromBytes(payload.subarray(35));
        extractedTexts.push({ chunk: 'APP1:XMPExt', keyword: 'XMPExtension', text: xmpExt });
        findings.push({
          category: 'XMP_DOCUMENT_HISTORY',
          severity: 'MEDIUM',
          source: 'JPEG:APP1:XMPExt',
          title: 'Adobe Extended XMP Segment (APP1)',
          detail: `Contains ${payload.length} bytes of extended XMP metadata.`,
        });
      } else {
        findings.push({
          category: 'VENDOR_APP_METADATA',
          severity: 'LOW',
          source: 'JPEG:APP1',
          title: 'Vendor APP1 Metadata Segment',
          detail: `Contains ${payload.length} bytes of APP1 application metadata.`,
        });
      }
    } else if (marker === 0xeb) {
      // APP11 C2PA / JUMBF
      const asciiSample = asciiFromBytes(payload, 0, Math.min(payload.length, 64));
      const isJumbf = asciiSample.includes('JP') || /c2pa|jumb/i.test(asciiSample);
      findings.push({
        category: isJumbf ? 'C2PA_PROVENANCE_MANIFEST' : 'VENDOR_APP_METADATA',
        severity: isJumbf ? 'MEDIUM' : 'LOW',
        source: 'JPEG:APP11',
        title: isJumbf ? 'C2PA / JUMBF Provenance Segment (APP11)' : 'APP11 Metadata Segment',
        detail: `Contains ${payload.length} bytes of ${isJumbf ? 'JUMBF / C2PA Content Credentials' : 'APP11'} payload.`,
      });
    } else if (marker === 0xed) {
      // APP13 Photoshop IPTC (8BIM)
      const isPs = asciiFromBytes(payload, 0, 14) === 'Photoshop 3.0\0' || asciiFromBytes(payload, 0, 4) === '8BIM';
      findings.push({
        category: 'PHOTOSHOP_IPTC_METADATA',
        severity: 'MEDIUM',
        source: 'JPEG:APP13',
        title: isPs ? 'Photoshop 3.0 / 8BIM IPTC Metadata (APP13)' : 'APP13 Metadata Segment',
        detail: `Contains ${payload.length} bytes of ${isPs ? 'Photoshop IPTC authorship, caption & edit blocks' : 'APP13 metadata'}.`,
      });
    } else if (marker >= 0xe2 && marker <= 0xef) {
      const isIcc = marker === 0xe2 && asciiFromBytes(payload, 0, 12) === 'ICC_PROFILE\0';
      const isMpf = marker === 0xe2 && asciiFromBytes(payload, 0, 4) === 'MPF\0';
      findings.push({
        category: isMpf ? 'MPF_SECONDARY_IMAGE' : 'VENDOR_APP_METADATA',
        severity: isMpf ? 'HIGH' : 'LOW',
        source: `JPEG:${name}`,
        title: isMpf
          ? 'Multi-Picture Format (MPF) Secondary Image Directory (APP2)'
          : isIcc
            ? `Embedded ICC Color Profile (${name})`
            : `Application Metadata Segment (${name})`,
        detail: `Contains ${payload.length} bytes in ${name}.`,
      });
    } else if (marker === 0xfe) {
      const comText = utf8FromBytes(payload);
      extractedTexts.push({ chunk: 'COM', keyword: 'Comment', text: comText });
      findings.push({ ...classifyMetadataTextLeak('Comment', comText, 'JPEG COM'), source: 'JPEG:COM' });
    }

    if (marker === 0xda) {
      // SOS: Walk entropy-coded scan cleanly past FF 00 byte-stuffing and RST0..RST7 markers!
      let scanCursor = segEnd;
      let stuffedCount = 0;
      let rstCount = 0;
      while (scanCursor < buf.length) {
        if (buf[scanCursor] !== 0xff) {
          scanCursor += 1;
          continue;
        }
        const ffStart = scanCursor;
        while (scanCursor < buf.length && buf[scanCursor] === 0xff) {
          scanCursor += 1;
        }
        if (scanCursor >= buf.length) break;
        const nextByte = buf[scanCursor];
        if (nextByte === 0x00) {
          // Byte-stuffed literal 0xFF inside entropy stream
          stuffedCount += 1;
          scanCursor += 1;
          continue;
        }
        if (nextByte >= 0xd0 && nextByte <= 0xd7) {
          // Restart marker RST0..RST7 inside entropy stream
          rstCount += 1;
          scanCursor += 1;
          continue;
        }
        // Found next real JPEG marker (e.g., EOI FF D9, or next DHT/SOS in progressive JPEG)
        scanCursor = ffStart;
        break;
      }

      segments.push({
        marker,
        name: 'SOS',
        offset: markerStart,
        headerBytes: segEnd - markerStart,
        entropyBytes: scanCursor - segEnd,
        totalBytes: scanCursor - markerStart,
        stuffedFF00Count: stuffedCount,
        restartMarkerCount: rstCount,
        strippable: false,
      });
      ptr = scanCursor;
      continue;
    }

    segments.push({
      marker,
      name,
      offset: markerStart,
      payloadOffset: ptr + 2,
      payloadLength: payload.length,
      totalBytes: segEnd - markerStart,
      strippable: isStrippable,
    });
    ptr = segEnd;
  }

  const trailingBytes = eoiEndOffset !== null && buf.length > eoiEndOffset ? buf.length - eoiEndOffset : 0;
  let trailingPreviewHex = '';
  if (trailingBytes > 0) {
    const tail = buf.subarray(eoiEndOffset);
    trailingPreviewHex = bytesToHexPreview(tail, 16);
    findings.push({
      category: 'ACROPALYPSE_TRAILING_BYTES',
      severity: 'CRITICAL',
      source: 'JPEG:Post-EOI',
      title: `Trailing Ghost Bytes After JPEG FF D9 (${trailingBytes} bytes)`,
      detail: `Detected ${trailingBytes} un-truncated ghost bytes after JPEG EOI marker (${trailingPreviewHex}).`,
      trailingBytes,
      trailingPreviewHex,
    });
  }

  return {
    format: 'jpeg',
    byteLength: buf.length,
    width,
    height,
    components,
    segmentCount: segments.length,
    segments,
    trailingBytes,
    trailingPreviewHex,
    extractedTexts,
    exif,
    findings,
  };
}

/**
 * WebP RIFF Chunk Walker & Forensic Scanner.
 */
const WEBP_STRIP_CHUNKS = new Set(['EXIF', 'XMP ']);

export function inspectWebpBytes(bytes) {
  const buf = toUint8Array(bytes);
  if (detectImageFormat(buf) !== 'webp') {
    throw new Error('Invalid RIFF....WEBP header');
  }

  const declaredRiffSize = readU32LE(buf, 4);
  const riffLimit = Math.min(buf.length, 8 + declaredRiffSize + (declaredRiffSize % 2));
  const chunks = [];
  const findings = [];
  const extractedTexts = [];
  let exif = null;
  let width = null;
  let height = null;
  let vp8xFlags = null;

  let ptr = 12;
  while (ptr + 8 <= riffLimit) {
    const fourCC = asciiFromBytes(buf, ptr, ptr + 4);
    const chunkSize = readU32LE(buf, ptr + 4);
    const dataStart = ptr + 8;
    const dataEnd = dataStart + chunkSize;
    const paddedEnd = dataEnd + (chunkSize % 2);
    if (dataEnd > buf.length) {
      findings.push({
        category: 'TRUNCATED_CHUNK',
        severity: 'HIGH',
        source: `WebP:${fourCC}`,
        title: `Truncated WebP ${fourCC} Chunk`,
        detail: `Declared ${chunkSize} bytes at offset ${ptr}, exceeding buffer length (${buf.length}).`,
      });
      break;
    }

    const payload = buf.subarray(dataStart, dataEnd);
    chunks.push({
      fourCC,
      offset: ptr,
      chunkSize,
      paddedTotalBytes: Math.min(buf.length, paddedEnd) - ptr,
      strippable: WEBP_STRIP_CHUNKS.has(fourCC),
    });

    if (fourCC === 'VP8X' && payload.length >= 10) {
      vp8xFlags = payload[0];
      width = (payload[4] | (payload[5] << 8) | (payload[6] << 16)) + 1;
      height = (payload[7] | (payload[8] << 8) | (payload[9] << 16)) + 1;
    } else if (fourCC === 'VP8L' && payload.length >= 5 && payload[0] === 0x2f && width === null) {
      const b1 = payload[1];
      const b2 = payload[2];
      const b3 = payload[3];
      const b4 = payload[4];
      width = (b1 | ((b2 & 0x3f) << 8)) + 1;
      height = ((b2 >>> 6) | (b3 << 2) | ((b4 & 0x0f) << 10)) + 1;
    } else if (fourCC === 'VP8 ' && payload.length >= 10 && width === null) {
      if (payload[3] === 0x9d && payload[4] === 0x01 && payload[5] === 0x2a) {
        width = readU16LE(payload, 6) & 0x3fff;
        height = readU16LE(payload, 8) & 0x3fff;
      }
    } else if (fourCC === 'EXIF') {
      const tiffSlice =
        payload.length >= 6 && asciiFromBytes(payload, 0, 6) === 'Exif\0\0'
          ? payload.subarray(6)
          : payload;
      const parsed = parseTiffExif(tiffSlice);
      if (parsed.valid) {
        exif = parsed;
        pushExifFindings(findings, parsed, 'WebP:EXIF');
      } else {
        findings.push({
          category: 'EXIF_RAW_CHUNK',
          severity: 'MEDIUM',
          source: 'WebP:EXIF',
          title: 'WebP EXIF Metadata Chunk',
          detail: `Contains ${chunkSize} bytes of EXIF metadata.`,
        });
      }
    } else if (fourCC === 'XMP ') {
      const xmpText = utf8FromBytes(payload);
      extractedTexts.push({ chunk: 'XMP ', keyword: 'XMP', text: xmpText });
      findings.push({ ...classifyMetadataTextLeak('XMP', xmpText, 'WebP XMP'), source: 'WebP:XMP' });
    }

    ptr = paddedEnd;
  }

  const expectedEnd = 8 + declaredRiffSize + (declaredRiffSize % 2);
  const trailingBytes = buf.length > expectedEnd ? buf.length - expectedEnd : 0;
  let trailingPreviewHex = '';
  if (trailingBytes > 0) {
    trailingPreviewHex = bytesToHexPreview(buf.subarray(expectedEnd), 16);
    findings.push({
      category: 'ACROPALYPSE_TRAILING_BYTES',
      severity: 'CRITICAL',
      source: 'WebP:Post-RIFF',
      title: `Trailing Ghost Bytes After WebP RIFF Container (${trailingBytes} bytes)`,
      detail: `Detected ${trailingBytes} extra bytes past declared RIFF container boundary (${trailingPreviewHex}).`,
      trailingBytes,
      trailingPreviewHex,
    });
  }

  return {
    format: 'webp',
    byteLength: buf.length,
    declaredRiffSize,
    width,
    height,
    vp8xFlags,
    chunkCount: chunks.length,
    chunks,
    trailingBytes,
    trailingPreviewHex,
    extractedTexts,
    exif,
    findings,
  };
}

/**
 * Unified Forensic Scanner across PNG / JPEG / WebP.
 */
export function inspectImageBytes(bytes, options = {}) {
  const buf = toUint8Array(bytes);
  const format = detectImageFormat(buf);
  if (format === 'unknown') {
    throw new Error('Unsupported image format: expected PNG, JPEG, or WebP binary header');
  }

  let report;
  if (format === 'png') report = inspectPngBytes(buf);
  else if (format === 'jpeg') report = inspectJpegBytes(buf);
  else report = inspectWebpBytes(buf);

  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const f of report.findings) {
    if (counts[f.severity] !== undefined) counts[f.severity] += 1;
  }

  const riskLevel =
    counts.CRITICAL > 0
      ? 'CRITICAL'
      : counts.HIGH > 0
        ? 'HIGH'
        : counts.MEDIUM > 0
          ? 'MEDIUM'
          : counts.LOW > 0
            ? 'LOW'
            : 'CLEAN';

  return {
    filename: options.filename || `image.${format}`,
    ...report,
    summary: {
      riskLevel,
      totalFindings: report.findings.length,
      criticalCount: counts.CRITICAL,
      highCount: counts.HIGH,
      mediumCount: counts.MEDIUM,
      lowCount: counts.LOW,
      hasGps: Boolean(report.exif?.gps),
      hasEmbeddedThumbnail: Boolean(report.exif?.embeddedThumbnail),
      hasTrailingBytes: report.trailingBytes > 0,
      hasAiWorkflow: report.findings.some(
        (f) => f.category === 'AI_WORKFLOW_GRAPH' || f.category === 'AI_PROMPT_PARAMETERS'
      ),
    },
  };
}

/**
 * Lossless Zero-Generation-Loss Binary Stripper (PNG / JPEG / WebP).
 * Preserves 100% exact compressed pixel streams (IDAT / SOS / VP8 / VP8L) without re-encoding.
 */
function buildPngChunk(typeStr, dataBytes) {
  const data = toUint8Array(dataBytes);
  const out = new Uint8Array(12 + data.length);
  writeU32BE(out, 0, data.length);
  for (let i = 0; i < 4; i += 1) {
    out[4 + i] = typeStr.charCodeAt(i) & 0xff;
  }
  out.set(data, 8);
  const crc = crc32Bytes(out.subarray(4, 8 + data.length));
  writeU32BE(out, 8 + data.length, crc);
  return out;
}

export function scrubPngBytes(bytes, options = {}) {
  const buf = toUint8Array(bytes);
  if (detectImageFormat(buf) !== 'png') {
    throw new Error('Invalid PNG signature');
  }
  const stripColorProfile = Boolean(options.stripColorProfile);
  const outChunks = [PNG_SIGNATURE];
  const removedChunks = [];
  let ptr = 8;
  let sawIend = false;
  let trailingTruncatedBytes = 0;

  while (ptr + 12 <= buf.length) {
    const length = readU32BE(buf, ptr);
    const type = asciiFromBytes(buf, ptr + 4, ptr + 8);
    const totalChunkLen = 12 + length;
    if (ptr + totalChunkLen > buf.length) {
      throw new Error(`Cannot scrub truncated PNG chunk ${type} at offset ${ptr}`);
    }

    const shouldStrip = PNG_STRIP_TYPES.has(type) || (stripColorProfile && type === 'iCCP');
    if (type === 'IEND') {
      outChunks.push(buildPngChunk('IEND', new Uint8Array(0)));
      sawIend = true;
      trailingTruncatedBytes = buf.length - (ptr + totalChunkLen);
      break;
    }

    if (shouldStrip) {
      removedChunks.push({ type, bytes: totalChunkLen });
    } else {
      outChunks.push(buf.subarray(ptr, ptr + totalChunkLen));
    }
    ptr += totalChunkLen;
  }

  if (!sawIend) {
    throw new Error('Invalid PNG stream: missing IEND terminator chunk');
  }

  const cleanBytes = concatUint8Arrays(outChunks);
  return {
    format: 'png',
    originalBytes: buf.length,
    cleanedBytes: cleanBytes.length,
    bytesSaved: buf.length - cleanBytes.length,
    removedItems: removedChunks,
    trailingBytesTruncated: trailingTruncatedBytes,
    cleanBytes,
  };
}

export function scrubJpegBytes(bytes, options = {}) {
  const buf = toUint8Array(bytes);
  if (detectImageFormat(buf) !== 'jpeg') {
    throw new Error('Invalid JPEG signature');
  }
  const keepIccProfile = Boolean(options.keepIccProfile);
  const outParts = [new Uint8Array([0xff, 0xd8])];
  const removedSegments = [];
  let ptr = 2;
  let sawEoi = false;
  let trailingTruncatedBytes = 0;

  while (ptr < buf.length) {
    if (buf[ptr] !== 0xff) {
      ptr += 1;
      continue;
    }
    const markerStart = ptr;
    while (ptr < buf.length && buf[ptr] === 0xff) ptr += 1;
    if (ptr >= buf.length) break;
    const marker = buf[ptr++];
    if (marker === 0x00) continue;

    const name = markerName(marker);
    if (marker === 0xd9) {
      outParts.push(new Uint8Array([0xff, 0xd9]));
      sawEoi = true;
      trailingTruncatedBytes = buf.length - ptr;
      break;
    }

    if (isJpegStandaloneMarker(marker)) {
      outParts.push(new Uint8Array([0xff, marker]));
      continue;
    }

    if (ptr + 2 > buf.length) {
      throw new Error(`Truncated JPEG ${name} header at offset ${markerStart}`);
    }
    const segLen = readU16BE(buf, ptr);
    const segEnd = ptr + segLen;
    if (segLen < 2 || segEnd > buf.length) {
      throw new Error(`Out-of-bounds JPEG ${name} segment at offset ${markerStart}`);
    }

    if (marker === 0xda) {
      // Preserve SOS header + 100% exact entropy-coded scan stream byte-for-byte
      let scanCursor = segEnd;
      while (scanCursor < buf.length) {
        if (buf[scanCursor] !== 0xff) {
          scanCursor += 1;
          continue;
        }
        const ffStart = scanCursor;
        while (scanCursor < buf.length && buf[scanCursor] === 0xff) scanCursor += 1;
        if (scanCursor >= buf.length) break;
        const nextByte = buf[scanCursor];
        if (nextByte === 0x00 || (nextByte >= 0xd0 && nextByte <= 0xd7)) {
          scanCursor += 1;
          continue;
        }
        scanCursor = ffStart;
        break;
      }
      outParts.push(buf.subarray(markerStart, scanCursor));
      ptr = scanCursor;
      continue;
    }

    const payload = buf.subarray(ptr + 2, segEnd);

    // Strip JFXX thumbnail or trim JFIF APP0 uncompressed RGB thumbnail cleanly to standard 16-byte JFIF header
    if (marker === 0xe0) {
      if (payload.length >= 14 && asciiFromBytes(payload, 0, 5) === 'JFIF\0' && (payload[12] > 0 || payload[13] > 0)) {
        const cleanApp0 = new Uint8Array(18);
        cleanApp0[0] = 0xff;
        cleanApp0[1] = 0xe0;
        writeU16BE(cleanApp0, 2, 16);
        cleanApp0.set(payload.subarray(0, 12), 4);
        cleanApp0[16] = 0;
        cleanApp0[17] = 0;
        outParts.push(cleanApp0);
        removedSegments.push({ type: 'APP0:JFIF-Thumbnail', bytes: segEnd - markerStart - 18 });
        ptr = segEnd;
        continue;
      }
      if (payload.length >= 5 && asciiFromBytes(payload, 0, 5) === 'JFXX\0') {
        removedSegments.push({ type: 'APP0:JFXX', bytes: segEnd - markerStart });
        ptr = segEnd;
        continue;
      }
    }

    const isIcc = marker === 0xe2 && payload.length >= 12 && asciiFromBytes(payload, 0, 12) === 'ICC_PROFILE\0';
    const shouldStrip =
      marker === 0xfe ||
      (marker >= 0xe1 && marker <= 0xef && !(keepIccProfile && isIcc));

    if (shouldStrip) {
      removedSegments.push({ type: name, bytes: segEnd - markerStart });
    } else {
      outParts.push(buf.subarray(markerStart, segEnd));
    }
    ptr = segEnd;
  }

  if (!sawEoi) {
    throw new Error('Invalid JPEG stream: missing EOI (FF D9) marker');
  }

  const cleanBytes = concatUint8Arrays(outParts);
  return {
    format: 'jpeg',
    originalBytes: buf.length,
    cleanedBytes: cleanBytes.length,
    bytesSaved: buf.length - cleanBytes.length,
    removedItems: removedSegments,
    trailingBytesTruncated: trailingTruncatedBytes,
    cleanBytes,
  };
}

export function scrubWebpBytes(bytes) {
  const buf = toUint8Array(bytes);
  if (detectImageFormat(buf) !== 'webp') {
    throw new Error('Invalid RIFF....WEBP header');
  }

  const declaredRiffSize = readU32LE(buf, 4);
  const riffLimit = Math.min(buf.length, 8 + declaredRiffSize + (declaredRiffSize % 2));
  const keptChunks = [];
  const removedChunks = [];
  let ptr = 12;

  while (ptr + 8 <= riffLimit) {
    const fourCC = asciiFromBytes(buf, ptr, ptr + 4);
    const chunkSize = readU32LE(buf, ptr + 4);
    const dataStart = ptr + 8;
    const dataEnd = dataStart + chunkSize;
    const paddedEnd = dataEnd + (chunkSize % 2);
    if (dataEnd > buf.length) {
      throw new Error(`Truncated WebP chunk ${fourCC} at offset ${ptr}`);
    }

    if (WEBP_STRIP_CHUNKS.has(fourCC)) {
      removedChunks.push({ type: fourCC, bytes: Math.min(buf.length, paddedEnd) - ptr });
    } else if (fourCC === 'VP8X' && chunkSize >= 10) {
      // Clear EXIF (0x08) and XMP (0x04) feature flags in VP8X byte 0
      const cloned = buf.slice(ptr, ptr + 8 + chunkSize + (chunkSize % 2));
      cloned[8] &= ~(0x08 | 0x04);
      keptChunks.push(cloned);
    } else {
      const rawChunkLen = 8 + chunkSize;
      if (chunkSize % 2 === 1) {
        const padded = new Uint8Array(rawChunkLen + 1);
        padded.set(buf.subarray(ptr, ptr + rawChunkLen), 0);
        padded[rawChunkLen] = 0x00;
        keptChunks.push(padded);
      } else {
        keptChunks.push(buf.subarray(ptr, ptr + rawChunkLen));
      }
    }
    ptr = paddedEnd;
  }

  const expectedEnd = 8 + declaredRiffSize + (declaredRiffSize % 2);
  const trailingTruncatedBytes = buf.length > expectedEnd ? buf.length - expectedEnd : 0;

  const bodyBytes = concatUint8Arrays(keptChunks);
  const header = new Uint8Array(12);
  header.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  writeU32LE(header, 4, 4 + bodyBytes.length);
  header.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP

  const cleanBytes = concatUint8Arrays([header, bodyBytes]);
  return {
    format: 'webp',
    originalBytes: buf.length,
    cleanedBytes: cleanBytes.length,
    bytesSaved: buf.length - cleanBytes.length,
    removedItems: removedChunks,
    trailingBytesTruncated: trailingTruncatedBytes,
    cleanBytes,
  };
}

export function extractCompressedPixelDigest(bytes) {
  const buf = toUint8Array(bytes);
  const fmt = detectImageFormat(buf);
  if (fmt === 'png') {
    const idatSlices = [];
    let ptr = 8;
    while (ptr + 12 <= buf.length) {
      const len = readU32BE(buf, ptr);
      const type = asciiFromBytes(buf, ptr + 4, ptr + 8);
      if (ptr + 12 + len > buf.length) break;
      if (type === 'IDAT' || type === 'fdAT') {
        idatSlices.push(buf.subarray(ptr + 8, ptr + 8 + len));
      }
      if (type === 'IEND') break;
      ptr += 12 + len;
    }
    const merged = concatUint8Arrays(idatSlices);
    return { format: 'png', streamBytes: merged.length, crc32: crc32Bytes(merged) };
  }
  if (fmt === 'jpeg') {
    const info = inspectJpegBytes(buf);
    const sosSlices = info.segments
      .filter((s) => s.name === 'SOS')
      .map((s) => buf.subarray(s.offset, s.offset + s.totalBytes));
    const merged = concatUint8Arrays(sosSlices);
    return { format: 'jpeg', streamBytes: merged.length, crc32: crc32Bytes(merged) };
  }
  if (fmt === 'webp') {
    const info = inspectWebpBytes(buf);
    const pixSlices = info.chunks
      .filter((c) => c.fourCC === 'VP8 ' || c.fourCC === 'VP8L' || c.fourCC === 'ALPH' || c.fourCC === 'ANMF')
      .map((c) => buf.subarray(c.offset + 8, c.offset + 8 + c.chunkSize));
    const merged = concatUint8Arrays(pixSlices);
    return { format: 'webp', streamBytes: merged.length, crc32: crc32Bytes(merged) };
  }
  throw new Error('Unsupported image format for pixel digest');
}

export function verifyLosslessPixelParity(originalBytes, cleanedBytes) {
  const before = extractCompressedPixelDigest(originalBytes);
  const after = extractCompressedPixelDigest(cleanedBytes);
  return {
    identical:
      before.format === after.format &&
      before.streamBytes > 0 &&
      before.streamBytes === after.streamBytes &&
      before.crc32 === after.crc32,
    format: before.format,
    pixelStreamBytes: before.streamBytes,
    beforeCrc32Hex: '0x' + before.crc32.toString(16).padStart(8, '0').toUpperCase(),
    afterCrc32Hex: '0x' + after.crc32.toString(16).padStart(8, '0').toUpperCase(),
  };
}

export function scrubImageBytes(bytes, options = {}) {
  const buf = toUint8Array(bytes);
  const beforeReport = inspectImageBytes(buf, options);
  let res;
  if (beforeReport.format === 'png') res = scrubPngBytes(buf, options);
  else if (beforeReport.format === 'jpeg') res = scrubJpegBytes(buf, options);
  else res = scrubWebpBytes(buf, options);

  const afterReport = inspectImageBytes(res.cleanBytes, options);
  const pixelParity = verifyLosslessPixelParity(buf, res.cleanBytes);

  return {
    ...res,
    pixelParity,
    beforeSummary: beforeReport.summary,
    afterSummary: afterReport.summary,
    beforeFindings: beforeReport.findings,
    afterFindings: afterReport.findings,
  };
}

/**
 * Deterministic Synthetic Image & Forensic Fixture Generators (100% pure JS, renderable in Chrome!).
 */
export function buildTiffExifBytes({
  endian = 'II',
  make = 'Apple',
  model = 'iPhone 16 Pro',
  software = '18.1',
  dateTimeOriginal = '2026:11:28 19:35:12',
  bodySerial = 'F2L9X0EXAMPLE',
  lensModel = 'iPhone 16 Pro back camera 6.765mm f/1.78',
  gps = {
    latRef: 'N',
    latDms: [
      [37, 1],
      [46, 1],
      [2974, 100],
    ],
    lonRef: 'W',
    lonDms: [
      [122, 1],
      [25, 1],
      [990, 100],
    ],
  },
  thumbnailBytes = null,
} = {}) {
  const le = endian !== 'MM';
  const pool = [];
  let poolOffset = 0;

  // Dynamic writer buffer
  const out = new Uint8Array(8192 + (thumbnailBytes ? thumbnailBytes.length : 0));
  const w16 = (off, v) => (le ? writeU16LE(out, off, v) : writeU16BE(out, off, v));
  const w32 = (off, v) => (le ? writeU32LE(out, off, v) : writeU32BE(out, off, v));

  out[0] = le ? 0x49 : 0x4d;
  out[1] = le ? 0x49 : 0x4d;
  w16(2, 0x002a);
  w32(4, 8); // IFD0 starts at 8

  // Layout plan:
  // IFD0: 5 entries (Make, Model, Software, ExifIFDPointer, GPSInfoIFDPointer) -> 2 + 5*12 + 4 = 66 bytes (8..74)
  // ExifSubIFD: 3 entries (DateTimeOriginal, BodySerialNumber, LensModel) -> 2 + 3*12 + 4 = 42 bytes
  // GPSIFD: 4 entries (LatRef, Lat, LonRef, Lon) -> 2 + 4*12 + 4 = 54 bytes
  // IFD1 (optional): 2 entries (0x0201, 0x0202) -> 2 + 2*12 + 4 = 30 bytes
  const hasGps = Boolean(gps);
  const hasThumb = Boolean(thumbnailBytes && thumbnailBytes.length > 0);
  const ifd0Count = 4 + (hasGps ? 1 : 0);
  const ifd0Start = 8;
  const exifIfdStart = ifd0Start + 2 + ifd0Count * 12 + 4;
  const gpsIfdStart = exifIfdStart + 2 + 3 * 12 + 4;
  const ifd1Start = hasGps ? gpsIfdStart + 2 + 4 * 12 + 4 : exifIfdStart + 2 + 3 * 12 + 4;
  let heapPtr = hasThumb ? ifd1Start + 2 + 2 * 12 + 4 : ifd1Start;

  const allocBytes = (bytes) => {
    const start = heapPtr;
    out.set(bytes, start);
    heapPtr += bytes.length;
    if (heapPtr % 2 === 1) out[heapPtr++] = 0;
    return start;
  };

  const allocAscii = (str) => {
    const b = utf8ToBytes(str + '\0');
    return { count: b.length, bytes: b };
  };

  const writeEntry = (cursor, tag, type, count, inlineBytesOrPtr, isOffset) => {
    w16(cursor, tag);
    w16(cursor + 2, type);
    w32(cursor + 4, count);
    if (isOffset) {
      w32(cursor + 8, inlineBytesOrPtr);
    } else if (inlineBytesOrPtr instanceof Uint8Array) {
      out.set(inlineBytesOrPtr.subarray(0, 4), cursor + 8);
    } else {
      w32(cursor + 8, inlineBytesOrPtr);
    }
  };

  const writeAsciiEntry = (cursor, tag, str) => {
    const { count, bytes } = allocAscii(str);
    if (count <= 4) {
      const pad = new Uint8Array(4);
      pad.set(bytes);
      writeEntry(cursor, tag, 2, count, pad, false);
    } else {
      const off = allocBytes(bytes);
      writeEntry(cursor, tag, 2, count, off, true);
    }
  };

  const writeRational3Entry = (cursor, tag, triples) => {
    const rBuf = new Uint8Array(24);
    for (let i = 0; i < 3; i += 1) {
      if (le) {
        writeU32LE(rBuf, i * 8, triples[i][0]);
        writeU32LE(rBuf, i * 8 + 4, triples[i][1]);
      } else {
        writeU32BE(rBuf, i * 8, triples[i][0]);
        writeU32BE(rBuf, i * 8 + 4, triples[i][1]);
      }
    }
    const off = allocBytes(rBuf);
    writeEntry(cursor, tag, 5, 3, off, true);
  };

  // Write IFD0
  w16(ifd0Start, ifd0Count);
  let c0 = ifd0Start + 2;
  writeAsciiEntry(c0, 0x010f, make);
  c0 += 12;
  writeAsciiEntry(c0, 0x0110, model);
  c0 += 12;
  writeAsciiEntry(c0, 0x0131, software);
  c0 += 12;
  writeEntry(c0, 0x8769, 4, 1, exifIfdStart, true);
  c0 += 12;
  if (hasGps) {
    writeEntry(c0, 0x8825, 4, 1, gpsIfdStart, true);
    c0 += 12;
  }
  w32(c0, hasThumb ? ifd1Start : 0);

  // Write ExifSubIFD
  w16(exifIfdStart, 3);
  let ce = exifIfdStart + 2;
  writeAsciiEntry(ce, 0x9003, dateTimeOriginal);
  ce += 12;
  writeAsciiEntry(ce, 0xa431, bodySerial);
  ce += 12;
  writeAsciiEntry(ce, 0xa434, lensModel);
  ce += 12;
  w32(ce, 0);

  // Write GPSIFD
  if (hasGps) {
    w16(gpsIfdStart, 4);
    let cg = gpsIfdStart + 2;
    writeAsciiEntry(cg, 0x0001, gps.latRef || 'N');
    cg += 12;
    writeRational3Entry(cg, 0x0002, gps.latDms);
    cg += 12;
    writeAsciiEntry(cg, 0x0003, gps.lonRef || 'E');
    cg += 12;
    writeRational3Entry(cg, 0x0004, gps.lonDms);
    cg += 12;
    w32(cg, 0);
  }

  // Write IFD1 Embedded Thumbnail
  if (hasThumb) {
    const thumbData = toUint8Array(thumbnailBytes);
    const thumbOff = allocBytes(thumbData);
    w16(ifd1Start, 2);
    let ct = ifd1Start + 2;
    writeEntry(ct, 0x0201, 4, 1, thumbOff, true);
    ct += 12;
    writeEntry(ct, 0x0202, 4, 1, thumbData.length, true);
    ct += 12;
    w32(ct, 0);
  }

  return out.slice(0, heapPtr);
}

/**
 * Builds a standards-compliant, browser-decodable baseline SOF0 JPEG in pure JS.
 */
export function buildMinimalValidJpegBytes({
  width = 32,
  height = 24,
  lumaValue = 148,
  includeStuffedFF00 = true,
  includeRestartMarkers = false,
} = {}) {
  const parts = [];
  // SOI
  parts.push(new Uint8Array([0xff, 0xd8]));

  // APP0 JFIF 1.01
  parts.push(
    new Uint8Array([
      0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    ])
  );

  // DQT (Table 0: uniform quant = 8)
  const dqt = new Uint8Array(2 + 2 + 1 + 64);
  dqt[0] = 0xff;
  dqt[1] = 0xdb;
  writeU16BE(dqt, 2, 67);
  dqt[4] = 0x00;
  dqt.fill(8, 5);
  parts.push(dqt);

  // SOF0 (Baseline DCT, 8-bit, 1-component grayscale for crisp compact validity)
  const sof0 = new Uint8Array(2 + 2 + 1 + 2 + 2 + 1 + 3);
  sof0[0] = 0xff;
  sof0[1] = 0xc0;
  writeU16BE(sof0, 2, 11);
  sof0[4] = 8;
  writeU16BE(sof0, 5, height);
  writeU16BE(sof0, 7, width);
  sof0[9] = 1; // 1 component
  sof0[10] = 1; // ID 1
  sof0[11] = 0x11; // 1x1 sampling
  sof0[12] = 0; // quant table 0
  parts.push(sof0);

  // DHT DC Table 0: 1-bit code `0` -> category 0 (diff 0); 2-bit code `10` -> category 4 (diff -15..+15)
  const dhtDc = new Uint8Array(2 + 2 + 1 + 16 + 2);
  dhtDc[0] = 0xff;
  dhtDc[1] = 0xc4;
  writeU16BE(dhtDc, 2, 21);
  dhtDc[4] = 0x00; // DC class 0, id 0
  dhtDc[5] = 1; // 1 code of length 1 (`0` -> sym 0)
  dhtDc[6] = 1; // 1 code of length 2 (`10` -> sym 4)
  dhtDc[21] = 0x00;
  dhtDc[22] = 0x04;
  parts.push(dhtDc);

  // DHT AC Table 0: 1-bit code `0` -> 0x00 (EOB)
  const dhtAc = new Uint8Array(2 + 2 + 1 + 16 + 1);
  dhtAc[0] = 0xff;
  dhtAc[1] = 0xc4;
  writeU16BE(dhtAc, 2, 20);
  dhtAc[4] = 0x10; // AC class 1, id 0
  dhtAc[5] = 1; // 1 code of length 1 (`0` -> sym 0x00 EOB)
  dhtAc[21] = 0x00;
  parts.push(dhtAc);

  const mcuCols = Math.ceil(width / 8);
  const mcuRows = Math.ceil(height / 8);
  const totalMcus = mcuCols * mcuRows;

  if (includeRestartMarkers && totalMcus >= 2) {
    // DRI: restart interval = 1 MCU
    parts.push(new Uint8Array([0xff, 0xdd, 0x00, 0x04, 0x00, 0x01]));
  }

  // SOS header
  parts.push(new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00]));

  // Encode MCU bitstream (MSB-first per JPEG ITU T.81, stuffing 0x00 after any 0xFF byte!)
  const scanBytes = [];
  let bitAcc = 0;
  let bitLen = 0;
  const emitBits = (val, nBits) => {
    for (let i = nBits - 1; i >= 0; i -= 1) {
      bitAcc = (bitAcc << 1) | ((val >>> i) & 1);
      bitLen += 1;
      if (bitLen === 8) {
        scanBytes.push(bitAcc);
        if (bitAcc === 0xff) scanBytes.push(0x00);
        bitAcc = 0;
        bitLen = 0;
      }
    }
  };
  const flushPadOnes = () => {
    if (bitLen > 0) {
      emitBits((1 << (8 - bitLen)) - 1, 8 - bitLen);
    }
  };

  for (let m = 0; m < totalMcus; m += 1) {
    if (m === 0 && includeStuffedFF00) {
      // Category 4 (`10`) + 4-bit amplitude `15` (`1111`) + EOB (`0`) + 1-pad (`1`...)
      const amp = Math.max(1, Math.min(15, Math.round((lumaValue - 128) / 2) || 15));
      emitBits(0b10, 2);
      emitBits(amp, 4);
      emitBits(0b0, 1); // EOB
    } else {
      emitBits(0b0, 1); // DC diff 0
      emitBits(0b0, 1); // AC EOB
    }
    if (includeRestartMarkers && m < totalMcus - 1) {
      flushPadOnes();
      scanBytes.push(0xff, 0xd0 + (m % 8));
    }
  }
  flushPadOnes();
  if (includeStuffedFF00 && !scanBytes.some((b, idx) => b === 0xff && scanBytes[idx + 1] === 0x00)) {
    // Append an aligned 0xFF 0x00 pad byte before EOI if needed to exercise byte-stuffing
    scanBytes.push(0xff, 0x00);
  }
  parts.push(new Uint8Array(scanBytes));
  parts.push(new Uint8Array([0xff, 0xd9]));

  return concatUint8Arrays(parts);
}

export function createSyntheticLeakyPng(options = {}) {
  const width = options.width || 64;
  const height = options.height || 48;

  // Build crisp emerald/slate RGB pixels
  const rawScanlines = new Uint8Array(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * (1 + width * 3);
    rawScanlines[rowOff] = 0; // Filter None
    for (let x = 0; x < width; x += 1) {
      const px = rowOff + 1 + x * 3;
      const border = x < 3 || y < 3 || x >= width - 3 || y >= height - 3;
      rawScanlines[px] = border ? 15 : 22 + ((x * 2) & 0x3f);
      rawScanlines[px + 1] = border ? 91 : 98 + ((y * 2) & 0x5f);
      rawScanlines[px + 2] = border ? 79 : 88 + (((x + y) * 2) & 0x4f);
    }
  }

  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, width);
  writeU32BE(ihdr, 4, height);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const comfyWorkflowJson = JSON.stringify({
    last_node_id: 9,
    version: 0.4,
    nodes: [
      { id: 4, type: 'CheckpointLoaderSimple', widgets_values: ['flux1-dev-fp8.safetensors'] },
      { id: 5, type: 'LoraLoader', widgets_values: ['client_confidential_pack_v4.safetensors', 0.85, 0.85] },
      { id: 6, type: 'CLIPTextEncode', widgets_values: ['unreleased Q4 campaign product hero, studio rim light'] },
      { id: 8, type: 'KSampler', widgets_values: [4819204712, 'fixed', 28, 3.5, 'euler', 'simple', 1] },
    ],
  });

  const textWorkflowPayload = concatUint8Arrays([utf8ToBytes('workflow\0'), utf8ToBytes(comfyWorkflowJson)]);

  const a1111Params =
    'unreleased campaign hero mockup, <lora:client_confidential_pack_v4:0.85>\nNegative prompt: watermark, blurry\nSteps: 28, Sampler: DPM++ 2M Karras, CFG scale: 6.5, Seed: 4819204712, Model: juggernautXL_v9';
  const ztxtPayload = concatUint8Arrays([
    utf8ToBytes('parameters\0'),
    new Uint8Array([0]),
    deflateStoredZlibSync(utf8ToBytes(a1111Params)),
  ]);

  const xmpXml =
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description xmp:CreatorTool="Adobe Photoshop 26.1 (Macintosh)" photoshop:AuthorsPosition="Internal Design Lead"/></rdf:RDF></x:xmpmeta>';
  const itxtPayload = concatUint8Arrays([
    utf8ToBytes('XML:com.adobe.xmp\0'),
    new Uint8Array([0, 0]), // uncompressed iTXt
    utf8ToBytes('\0\0'),
    utf8ToBytes(xmpXml),
  ]);

  const exifTiff = buildTiffExifBytes({ endian: 'MM' });

  const timePayload = new Uint8Array(7);
  writeU16BE(timePayload, 0, 2026);
  timePayload[2] = 11;
  timePayload[3] = 28;
  timePayload[4] = 21;
  timePayload[5] = 42;
  timePayload[6] = 19;

  const idatCompressed = deflateStoredZlibSync(rawScanlines);

  // Simulated 184-byte aCropalypse un-truncated screenshot tail after IEND (CVE-2023-21036)
  const ghostTail = utf8ToBytes(
    'IDAT\x78\x9cACROPALYPSE_RESIDUAL_UNCROPPED_WINDOW_BUFFER_CVE_2023_21036_SECRET_ACCOUNT_HEADER_ROW_DO_NOT_SHARE_0123456789ABCDEF_END_RESIDUAL_TAIL_STREAM_PADDING_BYTES_4200!!'
  );

  return concatUint8Arrays([
    PNG_SIGNATURE,
    buildPngChunk('IHDR', ihdr),
    buildPngChunk('tEXt', textWorkflowPayload),
    buildPngChunk('zTXt', ztxtPayload),
    buildPngChunk('iTXt', itxtPayload),
    buildPngChunk('eXIf', exifTiff),
    buildPngChunk('tIME', timePayload),
    buildPngChunk('IDAT', idatCompressed),
    buildPngChunk('IEND', new Uint8Array(0)),
    options.omitTrailing ? new Uint8Array(0) : ghostTail,
  ]);
}

function makeJpegAppSegment(markerByte, payloadBytes) {
  const p = toUint8Array(payloadBytes);
  const seg = new Uint8Array(4 + p.length);
  seg[0] = 0xff;
  seg[1] = markerByte;
  writeU16BE(seg, 2, p.length + 2);
  seg.set(p, 4);
  return seg;
}

export function createSyntheticLeakyJpeg(options = {}) {
  const baseJpeg = buildMinimalValidJpegBytes({
    width: options.width || 32,
    height: options.height || 24,
    lumaValue: 156,
    includeStuffedFF00: true,
    includeRestartMarkers: Boolean(options.includeRestartMarkers),
  });

  // Uncropped 48x32 embedded thumbnail JPEG inside IFD1
  const thumbJpeg = buildMinimalValidJpegBytes({
    width: 48,
    height: 32,
    lumaValue: 132,
    includeStuffedFF00: false,
  });

  const tiffBytes = buildTiffExifBytes({
    endian: options.endian || 'II',
    gps: options.gps || {
      latRef: 'N',
      latDms: [
        [31, 1],
        [13, 1],
        [4944, 100],
      ],
      lonRef: 'E',
      lonDms: [
        [121, 1],
        [28, 1],
        [2532, 100],
      ],
    },
    thumbnailBytes: options.omitThumbnail ? null : thumbJpeg,
  });

  const app1Exif = makeJpegAppSegment(0xe1, concatUint8Arrays([utf8ToBytes('Exif\0\0'), tiffBytes]));

  const xmpPacket = concatUint8Arrays([
    utf8ToBytes('http://ns.adobe.com/xap/1.0/\0'),
    utf8ToBytes(
      '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description stEvt:softwareAgent="Adobe Photoshop Lightroom Classic 14.0" dc:creator="Internal Field Audit"/></rdf:RDF></x:xmpmeta>'
    ),
  ]);
  const app1Xmp = makeJpegAppSegment(0xe1, xmpPacket);

  const app11C2pa = makeJpegAppSegment(
    0xeb,
    utf8ToBytes('JP\x00\x00\x00\x1cc2pa.claim.generator=InternalStudioSigner/1.0')
  );
  const app13Iptc = makeJpegAppSegment(0xed, utf8ToBytes('Photoshop 3.0\x008BIM\x04\x04\x00\x00\x00\x00\x00\x12ConfidentialShoot'));
  const comSeg = makeJpegAppSegment(0xfe, utf8ToBytes('Steps: 24, Sampler: Euler a, CFG scale: 7, Seed: 99182736, Model: sdxl_v1'));

  const ghostTail = options.omitTrailing
    ? new Uint8Array(0)
    : utf8ToBytes('GHOST_JPEG_POST_FFD9_TRAILING_BYTES_UNCROPPED_RECEIPT_FOOTER_LINE_9981273645!!');

  // Splice metadata segments right after SOI + APP0 (offset 20)
  return concatUint8Arrays([
    baseJpeg.subarray(0, 20),
    app1Exif,
    app1Xmp,
    app11C2pa,
    app13Iptc,
    comSeg,
    baseJpeg.subarray(20),
    ghostTail,
  ]);
}

export function createSyntheticLeakyWebp(options = {}) {
  // Valid 1x1 lossless VP8L bitstream (decodable by Chrome & libwebp)
  const vp8lPayload = new Uint8Array([
    0x2f, 0x00, 0x00, 0x00, 0x00, 0x88, 0x88, 0x08, 0x10, 0x00, 0x00, 0x00,
  ]);

  const vp8xPayload = new Uint8Array(10);
  vp8xPayload[0] = 0x08 | 0x04; // EXIF (0x08) + XMP (0x04) present
  // width-1 = 0, height-1 = 0 (1x1)

  const exifPayload = buildTiffExifBytes({
    endian: 'II',
    thumbnailBytes: null,
  });

  const xmpPayload = utf8ToBytes(
    '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description comfyui:workflow="{&quot;nodes&quot;:[{&quot;type&quot;:&quot;KSampler&quot;,&quot;widgets_values&quot;:[&quot;secret_lora.safetensors&quot;]}]}"/></rdf:RDF></x:xmpmeta>'
  );

  const makeRiffChunk = (fourCC, payload) => {
    const p = toUint8Array(payload);
    const pad = p.length % 2;
    const out = new Uint8Array(8 + p.length + pad);
    for (let i = 0; i < 4; i += 1) out[i] = fourCC.charCodeAt(i) & 0xff;
    writeU32LE(out, 4, p.length);
    out.set(p, 8);
    return out;
  };

  const body = concatUint8Arrays([
    makeRiffChunk('VP8X', vp8xPayload),
    makeRiffChunk('VP8L', vp8lPayload),
    makeRiffChunk('EXIF', exifPayload),
    makeRiffChunk('XMP ', xmpPayload),
  ]);

  const riffHdr = new Uint8Array(12);
  riffHdr.set([0x52, 0x49, 0x46, 0x46], 0);
  writeU32LE(riffHdr, 4, 4 + body.length);
  riffHdr.set([0x57, 0x45, 0x42, 0x50], 8);

  const tail = options.includeTrailing ? utf8ToBytes('WEBP_POST_RIFF_TRAILING_BYTES_EXAMPLE') : new Uint8Array(0);
  return concatUint8Arrays([riffHdr, body, tail]);
}

/**
 * Pure-JS UTF-8 Bit-11 (0x0800) Store ZIP writer & verifier (Store method 0 for universal Node/Browser batch clean export).
 */
export const ZIP_UTF8_FLAG = 0x0800;

export function buildStoreZip(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 29;

  for (const entry of entries) {
    const cleanName = String(entry.name).replace(/\\/g, '/').replace(/^\/+/, '');
    const nameBytes = utf8ToBytes(cleanName);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : utf8ToBytes(entry.data);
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

  return concatUint8Arrays([...localChunks, ...centralChunks, eocd]);
}

export function parseStoreZip(zipBytes) {
  const buf = toUint8Array(zipBytes);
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
    const lNameLen = readU16LE(buf, localOffset + 26);
    const lExtraLen = readU16LE(buf, localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;

    entries.push({
      name,
      compressedBytes: compSize,
      uncompressedBytes: uncompSize,
      utf8Bit11: Boolean((centralFlags & ZIP_UTF8_FLAG) && (localFlags & ZIP_UTF8_FLAG)),
      data: buf.subarray(dataStart, dataStart + compSize),
    });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export function formatForensicReportMarkdown(report, scrubResult = null) {
  const lines = [
    `# PixelVault Image Forensic Certificate — \`${report.filename}\``,
    '',
    `- **Format**: \`${report.format.toUpperCase()}\`${report.width && report.height ? ` (\`${report.width}x${report.height}\`)` : ''}`,
    `- **Original Size**: \`${report.byteLength}\` bytes`,
    `- **Risk Level**: **\`${report.summary.riskLevel}\`** (\`${report.summary.totalFindings}\` finding(s))`,
  ];

  if (scrubResult) {
    lines.push(
      `- **Scrubbed Size**: \`${scrubResult.cleanedBytes}\` bytes (\`${scrubResult.bytesSaved}\` bytes stripped, \`${scrubResult.trailingBytesTruncated}\` trailing bytes truncated)`
    );
    lines.push(
      `- **Pixel Stream Parity**: \`${scrubResult.pixelParity.identical ? '100% IDENTICAL (ZERO GENERATION LOSS)' : 'MISMATCH'}\` (\`CRC32 ${scrubResult.pixelParity.beforeCrc32Hex} -> ${scrubResult.pixelParity.afterCrc32Hex}\`)`
    );
  }

  lines.push('', '## Findings', '');
  if (report.findings.length === 0) {
    lines.push('- Clean binary container: 0 non-pixel metadata or trailing-byte leaks detected.');
  } else {
    for (const f of report.findings) {
      lines.push(`- **[${f.severity}] \`${f.category}\` (${f.source})** — ${f.title}: ${f.detail}`);
    }
  }
  return lines.join('\n') + '\n';
}

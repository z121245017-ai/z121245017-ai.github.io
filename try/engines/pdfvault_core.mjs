/**
 * PdfVault Isomorphic Binary PDF Forensic Auditor, Metadata/Ghost-Revision Scrubber
 * & Destructive Clean-PDF (`%PDF-1.7` `DCTDecode`) Compiler.
 *
 * Zero external dependencies. Runs identically in Browser (`DecompressionStream`) & Node >= 20 (`node:zlib`).
 */

import {
  asciiToBytes,
  bytesToHex,
  bytesToLatin1,
  concatBytes,
  sha256Hex,
  toUint8Array,
} from './sha256.mjs';
import { encodeRgbToJpeg, renderRedactedPageJpeg } from './jpeg.mjs';

let cachedNodeZlib = undefined;

async function getNodeZlib() {
  if (cachedNodeZlib !== undefined) return cachedNodeZlib;
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const spec = 'node:' + 'zlib';
      cachedNodeZlib = await import(spec);
      return cachedNodeZlib;
    } catch {
      cachedNodeZlib = null;
      return null;
    }
  }
  cachedNodeZlib = null;
  return null;
}

/**
 * Pure-JS RFC 1950 zlib stored-block wrapper (universal synchronous fallback when needed).
 */
export function zlibWrapStoredSync(raw) {
  const data = toUint8Array(raw);
  const blocks = [];
  blocks.push(new Uint8Array([0x78, 0x01])); // CMF/FLG (deflate, 32K window, check bits)

  let offset = 0;
  while (offset < data.length || offset === 0) {
    const rem = data.length - offset;
    const chunkLen = Math.min(rem, 65535);
    const isFinal = offset + chunkLen >= data.length ? 1 : 0;
    const hdr = new Uint8Array(5);
    hdr[0] = isFinal; // BFINAL + BTYPE=00 (stored)
    hdr[1] = chunkLen & 0xff;
    hdr[2] = (chunkLen >>> 8) & 0xff;
    const nlen = (~chunkLen) & 0xffff;
    hdr[3] = nlen & 0xff;
    hdr[4] = (nlen >>> 8) & 0xff;
    blocks.push(hdr);
    if (chunkLen > 0) {
      blocks.push(data.subarray(offset, offset + chunkLen));
    }
    offset += chunkLen;
    if (data.length === 0) break;
  }

  // Adler-32
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < data.length; i++) {
    s1 = (s1 + data[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  const adler = new Uint8Array([
    (s2 >>> 8) & 0xff,
    s2 & 0xff,
    (s1 >>> 8) & 0xff,
    s1 & 0xff,
  ]);
  blocks.push(adler);
  return concatBytes(blocks);
}

export async function compressFlate(input) {
  const data = toUint8Array(input);
  const nz = await getNodeZlib();
  if (nz && typeof nz.deflateSync === 'function') {
    return new Uint8Array(nz.deflateSync(data));
  }
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate');
      const writer = cs.writable.getWriter();
      writer.write(data);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      // Fall back to RFC 1950 stored zlib wrapper
    }
  }
  return zlibWrapStoredSync(data);
}

async function browserDecompress(data, format) {
  const ds = new DecompressionStream(format);
  const writer = ds.writable.getWriter();
  const writePromise = writer.write(data).then(() => writer.close()).catch(() => {});
  const outBuf = await new Response(ds.readable).arrayBuffer();
  await writePromise;
  return new Uint8Array(outBuf);
}

export async function decompressFlate(input) {
  const data = toUint8Array(input);
  // Trim trailing CR/LF padding sometimes left before `endstream`
  let trimmed = data;
  while (trimmed.length > 2 && (trimmed[trimmed.length - 1] === 0x0a || trimmed[trimmed.length - 1] === 0x0d)) {
    trimmed = trimmed.subarray(0, trimmed.length - 1);
  }

  const nz = await getNodeZlib();
  if (nz) {
    for (const candidate of [data, trimmed]) {
      try {
        return new Uint8Array(nz.inflateSync(candidate));
      } catch {
        try {
          return new Uint8Array(nz.inflateRawSync(candidate));
        } catch {
          // try next candidate
        }
      }
    }
    throw new Error('FlateDecode decompression failed');
  }

  if (typeof DecompressionStream !== 'undefined') {
    for (const candidate of [data, trimmed]) {
      for (const fmt of ['deflate', 'deflate-raw']) {
        try {
          return await browserDecompress(candidate, fmt);
        } catch {
          // try next
        }
      }
    }
  }
  throw new Error('FlateDecode decompression unavailable or stream corrupted');
}

function unfilterPngPredictor(bytes, predictor, columns) {
  if (!predictor || predictor < 10 || !columns || columns < 1) return bytes;
  const rowStride = columns + 1;
  if (bytes.length % rowStride !== 0) return bytes;
  const rows = bytes.length / rowStride;
  const out = new Uint8Array(rows * columns);
  for (let r = 0; r < rows; r++) {
    const filterType = bytes[r * rowStride];
    const srcOff = r * rowStride + 1;
    const dstOff = r * columns;
    const prevOff = (r - 1) * columns;
    for (let c = 0; c < columns; c++) {
      const raw = bytes[srcOff + c];
      const left = c > 0 ? out[dstOff + c - 1] : 0;
      const up = r > 0 ? out[prevOff + c] : 0;
      const upLeft = r > 0 && c > 0 ? out[prevOff + c - 1] : 0;
      if (filterType === 0) out[dstOff + c] = raw;
      else if (filterType === 1) out[dstOff + c] = (raw + left) & 0xff;
      else if (filterType === 2) out[dstOff + c] = (raw + up) & 0xff;
      else if (filterType === 3) out[dstOff + c] = (raw + ((left + up) >> 1)) & 0xff;
      else if (filterType === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        const pr = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        out[dstOff + c] = (raw + pr) & 0xff;
      } else {
        out[dstOff + c] = raw;
      }
    }
  }
  return out;
}

function decodeAsciiHex(bytes) {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    const ch = bytes[i];
    if (ch === 0x3e) break; // '>'
    if ((ch >= 0x30 && ch <= 0x39) || (ch >= 0x41 && ch <= 0x46) || (ch >= 0x61 && ch <= 0x66)) {
      hex += String.fromCharCode(ch);
    }
  }
  if (hex.length % 2 === 1) hex += '0';
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// PDFDocEncoding 0x80..0x9F mapping for non-UTF16 PDF literal/hex strings
const PDF_DOC_HIGH = {
  0x80: '\u2022', 0x81: '\u2020', 0x82: '\u2021', 0x83: '\u2026',
  0x84: '\u2014', 0x85: '\u2013', 0x86: '\u0192', 0x87: '\u2044',
  0x88: '\u2039', 0x89: '\u203a', 0x8a: '\u2212', 0x8b: '\u2030',
  0x8c: '\u201e', 0x8d: '\u201c', 0x8e: '\u201d', 0x8f: '\u2018',
  0x90: '\u2019', 0x91: '\u201a', 0x92: '\u2122', 0x93: '\ufb01',
  0x94: '\ufb02', 0x95: '\u0141', 0x96: '\u0152', 0x97: '\u0160',
  0x98: '\u0178', 0x99: '\u017d', 0x9a: '\u0131', 0x9b: '\u0142',
  0x9c: '\u0153', 0x9d: '\u0161', 0x9e: '\u017e', 0xa0: '\u20ac',
};

export function decodePdfByteString(bytes) {
  if (!bytes || bytes.length === 0) return '';
  // UTF-16BE BOM (\xFE\xFF)
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let out = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      const code = (bytes[i] << 8) | bytes[i + 1];
      if (code !== 0x0000 || out.length > 0) out += String.fromCharCode(code);
    }
    return out;
  }
  // UTF-16LE BOM (\xFF\xFE)
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    let out = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      const code = bytes[i] | (bytes[i + 1] << 8);
      out += String.fromCharCode(code);
    }
    return out;
  }
  // UTF-8 BOM or valid UTF-8 multibyte check
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(3));
  }
  let hasHighByte = false;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] >= 0x80) {
      hasHighByte = true;
      break;
    }
  }
  if (hasHighByte) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      let s = '';
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        s += PDF_DOC_HIGH[b] || String.fromCharCode(b);
      }
      return s;
    }
  }
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

/**
 * Unescapes inner content of a PDF literal string `(...)`, including nested parens & octal `\ddd`.
 */
export function unescapePdfLiteralBytes(innerStr) {
  const bytes = [];
  for (let i = 0; i < innerStr.length; i++) {
    const c = innerStr.charCodeAt(i);
    if (c !== 0x5c) { // not '\'
      bytes.push(c & 0xff);
      continue;
    }
    i++;
    if (i >= innerStr.length) break;
    const next = innerStr[i];
    if (next === 'n') bytes.push(0x0a);
    else if (next === 'r') bytes.push(0x0d);
    else if (next === 't') bytes.push(0x09);
    else if (next === 'b') bytes.push(0x08);
    else if (next === 'f') bytes.push(0x0c);
    else if (next === '(') bytes.push(0x28);
    else if (next === ')') bytes.push(0x29);
    else if (next === '\\') bytes.push(0x5c);
    else if (next === '\r') {
      if (innerStr[i + 1] === '\n') i++;
    } else if (next === '\n') {
      // line continuation ignored
    } else if (next >= '0' && next <= '7') {
      let oct = next;
      if (innerStr[i + 1] >= '0' && innerStr[i + 1] <= '7') {
        oct += innerStr[++i];
        if (innerStr[i + 1] >= '0' && innerStr[i + 1] <= '7') {
          oct += innerStr[++i];
        }
      }
      bytes.push(parseInt(oct, 8) & 0xff);
    } else {
      bytes.push(next.charCodeAt(0) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

export function decodePdfLiteralString(innerStr) {
  return decodePdfByteString(unescapePdfLiteralBytes(innerStr));
}

export function parsePdfHexBytes(innerHex) {
  const cleaned = String(innerHex || '').replace(/\s+/g, '');
  const padded = cleaned.length % 2 === 1 ? cleaned + '0' : cleaned;
  const out = new Uint8Array(padded.length / 2);
  for (let i = 0; i < out.length; i++) {
    const v = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
    out[i] = Number.isNaN(v) ? 0 : v;
  }
  return out;
}

export function decodePdfHexString(innerHex) {
  return decodePdfByteString(parsePdfHexBytes(innerHex));
}

export function decodePdfName(rawName) {
  return String(rawName || '').replace(/#([0-9A-Fa-f]{2})/g, (_, h) =>
    String.fromCharCode(parseInt(h, 16))
  );
}

function readBalancedParens(text, openPos) {
  let depth = 0;
  let i = openPos;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        return { inner: text.slice(openPos + 1, i), endPos: i + 1 };
      }
    }
    i++;
  }
  return { inner: text.slice(openPos + 1), endPos: text.length };
}

function readBalancedDict(text, openPos) {
  let depth = 0;
  let i = openPos;
  while (i < text.length) {
    if (text[i] === '%') {
      while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i++;
      continue;
    }
    if (text[i] === '(') {
      const lit = readBalancedParens(text, i);
      i = lit.endPos;
      continue;
    }
    if (text[i] === '<' && text[i + 1] === '<') {
      depth++;
      i += 2;
      continue;
    }
    if (text[i] === '>' && text[i + 1] === '>') {
      depth--;
      i += 2;
      if (depth === 0) {
        return { raw: text.slice(openPos, i), inner: text.slice(openPos + 2, i - 2), endPos: i };
      }
      continue;
    }
    i++;
  }
  return { raw: text.slice(openPos), inner: text.slice(openPos + 2), endPos: text.length };
}

function readBalancedArray(text, openPos) {
  let depth = 0;
  let i = openPos;
  while (i < text.length) {
    if (text[i] === '(') {
      i = readBalancedParens(text, i).endPos;
      continue;
    }
    if (text[i] === '<' && text[i + 1] === '<') {
      i = readBalancedDict(text, i).endPos;
      continue;
    }
    if (text[i] === '[') depth++;
    else if (text[i] === ']') {
      depth--;
      if (depth === 0) {
        return { raw: text.slice(openPos, i + 1), inner: text.slice(openPos + 1, i), endPos: i + 1 };
      }
    }
    i++;
  }
  return { raw: text.slice(openPos), inner: text.slice(openPos + 1), endPos: text.length };
}

/**
 * Parses top-level entries of a PDF dictionary `<< /Key Value ... >>`.
 */
export function parsePdfDictEntries(dictRaw) {
  const trimmed = String(dictRaw || '').trim();
  const inner = trimmed.startsWith('<<') && trimmed.endsWith('>>')
    ? trimmed.slice(2, -2)
    : trimmed;

  const entries = {};
  let i = 0;
  const skipWsAndComments = () => {
    while (i < inner.length) {
      const c = inner.charCodeAt(i);
      if (c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32) {
        i++;
      } else if (c === 0x25) { // '%'
        while (i < inner.length && inner[i] !== '\n' && inner[i] !== '\r') i++;
      } else {
        break;
      }
    }
  };

  const readValue = () => {
    skipWsAndComments();
    if (i >= inner.length) return null;
    if (inner[i] === '<' && inner[i + 1] === '<') {
      const d = readBalancedDict(inner, i);
      i = d.endPos;
      return { kind: 'dict', raw: d.raw };
    }
    if (inner[i] === '<') {
      const close = inner.indexOf('>', i + 1);
      const end = close === -1 ? inner.length : close + 1;
      const hexInner = inner.slice(i + 1, close === -1 ? inner.length : close);
      i = end;
      return { kind: 'hex', raw: `<${hexInner}>`, decoded: decodePdfHexString(hexInner), bytes: parsePdfHexBytes(hexInner) };
    }
    if (inner[i] === '(') {
      const p = readBalancedParens(inner, i);
      i = p.endPos;
      return { kind: 'string', raw: `(${p.inner})`, decoded: decodePdfLiteralString(p.inner), bytes: unescapePdfLiteralBytes(p.inner) };
    }
    if (inner[i] === '[') {
      const a = readBalancedArray(inner, i);
      i = a.endPos;
      return { kind: 'array', raw: a.raw, inner: a.inner };
    }
    if (inner[i] === '/') {
      const start = i;
      i++;
      while (i < inner.length && !/[\s/<>[\]()%]/.test(inner[i])) i++;
      const rawName = inner.slice(start, i);
      return { kind: 'name', raw: rawName, name: decodePdfName(rawName.slice(1)) };
    }
    // Number, boolean, null, or indirect ref `N G R`
    const rest = inner.slice(i);
    const refMatch = rest.match(/^(\d+)\s+(\d+)\s+R\b/);
    if (refMatch) {
      i += refMatch[0].length;
      return {
        kind: 'ref',
        raw: refMatch[0],
        objNum: Number(refMatch[1]),
        genNum: Number(refMatch[2]),
      };
    }
    const tokMatch = rest.match(/^[^\s/<>[\]()%]+/);
    if (tokMatch) {
      i += tokMatch[0].length;
      return { kind: 'atom', raw: tokMatch[0] };
    }
    i++;
    return null;
  };

  while (i < inner.length) {
    skipWsAndComments();
    if (i >= inner.length) break;
    if (inner[i] !== '/') {
      i++;
      continue;
    }
    i++;
    const keyStart = i;
    while (i < inner.length && !/[\s/<>[\]()%]/.test(inner[i])) i++;
    const key = decodePdfName(inner.slice(keyStart, i));
    const val = readValue();
    if (key && val) {
      entries[key] = val;
    }
  }
  return entries;
}

export function findEofOffsets(bytes) {
  const offsets = [];
  // Search `%%EOF` (0x25 0x25 0x45 0x4f 0x46)
  for (let i = 0; i + 5 <= bytes.length; i++) {
    if (
      bytes[i] === 0x25 &&
      bytes[i + 1] === 0x25 &&
      bytes[i + 2] === 0x45 &&
      bytes[i + 3] === 0x4f &&
      bytes[i + 4] === 0x46
    ) {
      offsets.push(i);
    }
  }
  return offsets;
}

function parseIndirectObjectsInSpan(latin1, fullBytes, spanStart, spanEnd, revIndex) {
  const slice = latin1.slice(spanStart, spanEnd);
  const objects = [];
  const objHeaderRe = /(?:^|[\r\n\s])(\d+)\s+(\d+)\s+obj\b/g;
  let match;
  let minNextIndex = 0;

  while ((match = objHeaderRe.exec(slice)) !== null) {
    const matchStart = match.index + (match[0].length - `${match[1]} ${match[2]} obj`.length);
    if (matchStart < minNextIndex) continue;

    const objNum = Number(match[1]);
    const genNum = Number(match[2]);
    const bodyStart = match.index + match[0].length;

    let dictRaw = null;
    let cursor = bodyStart;
    while (cursor < slice.length && /\s/.test(slice[cursor])) cursor++;
    if (slice[cursor] === '<' && slice[cursor + 1] === '<') {
      const d = readBalancedDict(slice, cursor);
      dictRaw = d.raw;
      cursor = d.endPos;
    }

    let afterDict = cursor;
    while (afterDict < slice.length && (slice[afterDict] === ' ' || slice[afterDict] === '\t' || slice[afterDict] === '\r' || slice[afterDict] === '\n')) {
      afterDict++;
    }

    let hasStream = false;
    let streamRawBytes = null;
    let endObjPos = -1;

    if (dictRaw && slice.startsWith('stream', afterDict)) {
      let streamDataStart = afterDict + 6;
      if (slice[streamDataStart] === '\r' && slice[streamDataStart + 1] === '\n') {
        streamDataStart += 2;
      } else if (slice[streamDataStart] === '\n' || slice[streamDataStart] === '\r') {
        streamDataStart += 1;
      }

      // Check explicit /Length if integer atom
      const entries = parsePdfDictEntries(dictRaw);
      let explicitLen = -1;
      if (entries.Length && entries.Length.kind === 'atom' && /^\d+$/.test(entries.Length.raw)) {
        explicitLen = Number(entries.Length.raw);
      }

      let streamDataEnd = -1;
      if (explicitLen >= 0 && streamDataStart + explicitLen <= slice.length) {
        const probeAfter = slice.slice(streamDataStart + explicitLen, streamDataStart + explicitLen + 24);
        if (/^\s*endstream\b/.test(probeAfter)) {
          streamDataEnd = streamDataStart + explicitLen;
        }
      }
      if (streamDataEnd === -1) {
        const endStreamIdx = slice.indexOf('endstream', streamDataStart);
        if (endStreamIdx !== -1) {
          streamDataEnd = endStreamIdx;
          if (slice[streamDataEnd - 1] === '\n') {
            streamDataEnd--;
            if (slice[streamDataEnd - 1] === '\r') streamDataEnd--;
          } else if (slice[streamDataEnd - 1] === '\r') {
            streamDataEnd--;
          }
        }
      }

      if (streamDataEnd !== -1) {
        hasStream = true;
        streamRawBytes = fullBytes.subarray(spanStart + streamDataStart, spanStart + streamDataEnd);
        const endStreamDone = slice.indexOf('endstream', streamDataEnd);
        const eo = slice.indexOf('endobj', endStreamDone !== -1 ? endStreamDone + 9 : streamDataEnd);
        endObjPos = eo !== -1 ? eo + 6 : streamDataEnd;
      }
    }

    if (endObjPos === -1) {
      const eo = slice.indexOf('endobj', bodyStart);
      endObjPos = eo !== -1 ? eo + 6 : slice.length;
    }

    const valueRaw = slice.slice(bodyStart, Math.max(bodyStart, endObjPos - 6)).trim();
    objects.push({
      objNum,
      genNum,
      revIndex,
      absStart: spanStart + matchStart,
      absEnd: spanStart + endObjPos,
      dictRaw,
      dictEntries: dictRaw ? parsePdfDictEntries(dictRaw) : {},
      valueRaw,
      hasStream,
      streamRawBytes,
    });

    minNextIndex = endObjPos;
  }

  // Parse trailer dicts & free xref entries in this revision
  const trailers = [];
  let tIdx = 0;
  while (true) {
    const found = slice.indexOf('trailer', tIdx);
    if (found === -1) break;
    let c = found + 7;
    while (c < slice.length && /\s/.test(slice[c])) c++;
    if (slice[c] === '<' && slice[c + 1] === '<') {
      const td = readBalancedDict(slice, c);
      trailers.push(parsePdfDictEntries(td.raw));
      tIdx = td.endPos;
    } else {
      tIdx = found + 7;
    }
  }
  // Also support PDF 1.5+ cross-reference streams (`/Type /XRef`)
  for (const obj of objects) {
    if (obj.dictEntries.Type && obj.dictEntries.Type.name === 'XRef') {
      trailers.push(obj.dictEntries);
    }
  }

  // Detect explicitly freed object numbers in classic xref tables (`0000000000 65535 f` or `0000000005 00001 f`)
  const freedObjNums = new Set();
  const xrefRe = /\bxref\s+(\d+)\s+(\d+)([\s\S]*?)(?=trailer|startxref|$)/g;
  let xm;
  while ((xm = xrefRe.exec(slice)) !== null) {
    const firstId = Number(xm[1]);
    const lines = xm[3].trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (let idx = 0; idx < lines.length; idx++) {
      const rowMatch = lines[idx].match(/^(\d{10})\s+(\d{5})\s+([nf])$/);
      if (rowMatch && rowMatch[3] === 'f' && firstId + idx > 0) {
        freedObjNums.add(firstId + idx);
      }
    }
  }

  return { revIndex, spanStart, spanEnd, objects, trailers, freedObjNums };
}

export async function decompressPdfStream(obj) {
  if (!obj || !obj.hasStream || !obj.streamRawBytes) return new Uint8Array(0);
  const entries = obj.dictEntries || {};
  const filters = [];
  if (entries.Filter) {
    if (entries.Filter.kind === 'name') {
      filters.push(entries.Filter.name);
    } else if (entries.Filter.kind === 'array') {
      const nameMatches = entries.Filter.inner.match(/\/[^\s/<>[\]()%]+/g) || [];
      for (const nm of nameMatches) filters.push(decodePdfName(nm.slice(1)));
    }
  }

  let current = obj.streamRawBytes;
  for (const f of filters) {
    if (f === 'FlateDecode' || f === 'Fl') {
      current = await decompressFlate(current);
      if (entries.DecodeParms && entries.DecodeParms.kind === 'dict') {
        const dp = parsePdfDictEntries(entries.DecodeParms.raw);
        const pred = dp.Predictor ? Number(dp.Predictor.raw) : 1;
        const cols = dp.Columns ? Number(dp.Columns.raw) : 1;
        if (pred >= 10) {
          current = unfilterPngPredictor(current, pred, cols);
        }
      }
    } else if (f === 'ASCIIHexDecode' || f === 'AHx') {
      current = decodeAsciiHex(current);
    } else {
      // DCTDecode / JPXDecode / JBIG2Decode are image raster streams, not text streams
      return null;
    }
  }
  return current;
}

/**
 * Parses `/ToUnicode` CMap stream (`beginbfchar` / `beginbfrange`) into a Map<hexCodeUpper, unicodeStr>.
 */
export function parseToUnicodeCMap(cmapText) {
  const map = new Map();
  const bfcharRe = /beginbfchar([\s\S]*?)endbfchar/g;
  let m;
  while ((m = bfcharRe.exec(cmapText)) !== null) {
    const pairRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let pm;
    while ((pm = pairRe.exec(m[1])) !== null) {
      const src = pm[1].toUpperCase();
      const dstHex = pm[2];
      let uni = '';
      for (let i = 0; i + 3 < dstHex.length; i += 4) {
        uni += String.fromCharCode(parseInt(dstHex.slice(i, i + 4), 16));
      }
      if (!uni && dstHex.length >= 2) {
        uni = String.fromCharCode(parseInt(dstHex, 16));
      }
      map.set(src, uni);
    }
  }

  const bfrangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((m = bfrangeRe.exec(cmapText)) !== null) {
    const rangeRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let rm;
    while ((rm = rangeRe.exec(m[1])) !== null) {
      const startCode = parseInt(rm[1], 16);
      const endCode = parseInt(rm[2], 16);
      const width = rm[1].length;
      let targetCode = parseInt(rm[3], 16);
      for (let c = startCode; c <= endCode && c - startCode < 1024; c++) {
        const key = c.toString(16).toUpperCase().padStart(width, '0');
        map.set(key, String.fromCharCode(targetCode++));
      }
    }
  }
  return map;
}

function decodeWithCMap(hexInner, cmap) {
  if (!cmap || cmap.size === 0) return decodePdfHexString(hexInner);
  const clean = hexInner.replace(/\s+/g, '').toUpperCase();
  // Determine key width from first CMap key (commonly 2 or 4 hex chars)
  const sampleKey = cmap.keys().next().value || '';
  const step = sampleKey.length === 4 && clean.length % 4 === 0 ? 4 : 2;
  let out = '';
  let matchedAny = false;
  for (let i = 0; i + step <= clean.length; i += step) {
    const k = clean.slice(i, i + step);
    if (cmap.has(k)) {
      out += cmap.get(k);
      matchedAny = true;
    } else {
      out += String.fromCharCode(parseInt(k, 16));
    }
  }
  return matchedAny ? out : decodePdfHexString(hexInner);
}

/**
 * Extracts positioned `BT ... Tj/TJ ... ET` text runs AND dark filled rectangles (`re f`)
 * from a decompressed PDF content stream.
 */
export function analyzeContentStreamOperators(streamBytes, fontCMaps = new Map(), pageNumber = 1) {
  const text = bytesToLatin1(streamBytes);
  const textRuns = [];
  const darkRects = [];

  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '%') {
      while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i++;
      continue;
    }
    if (ch === '(') {
      const p = readBalancedParens(text, i);
      tokens.push({ type: 'lit', inner: p.inner });
      i = p.endPos;
      continue;
    }
    if (ch === '<' && text[i + 1] === '<') {
      const d = readBalancedDict(text, i);
      tokens.push({ type: 'dict', raw: d.raw });
      i = d.endPos;
      continue;
    }
    if (ch === '<') {
      const close = text.indexOf('>', i + 1);
      const end = close === -1 ? text.length : close;
      tokens.push({ type: 'hex', inner: text.slice(i + 1, end) });
      i = close === -1 ? text.length : close + 1;
      continue;
    }
    if (ch === '[') {
      const a = readBalancedArray(text, i);
      tokens.push({ type: 'arr', inner: a.inner });
      i = a.endPos;
      continue;
    }
    if (ch === '/') {
      const s = i + 1;
      i++;
      while (i < text.length && !/[\s/<>[\]()%]/.test(text[i])) i++;
      tokens.push({ type: 'name', name: decodePdfName(text.slice(s, i)) });
      continue;
    }
    const s = i;
    while (i < text.length && !/[\s/<>[\]()%]/.test(text[i])) i++;
    const raw = text.slice(s, i);
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw)) {
      tokens.push({ type: 'num', num: Number(raw) });
    } else {
      tokens.push({ type: 'op', op: raw });
    }
  }

  let inText = false;
  let tx = 0;
  let ty = 0;
  let currentFont = null;
  let fillLuminance = 0; // PDF default non-stroking color is black (0.0)!
  let pendingRect = null;
  const operandStack = [];

  const decodeStrToken = (tok) => {
    const cmap = currentFont ? fontCMaps.get(currentFont) : null;
    if (tok.type === 'lit') return decodePdfLiteralString(tok.inner);
    if (tok.type === 'hex') return decodeWithCMap(tok.inner, cmap);
    return '';
  };

  const decodeTjArray = (arrInner) => {
    const pieces = [];
    let k = 0;
    while (k < arrInner.length) {
      const c = arrInner[k];
      if (c === '(') {
        const p = readBalancedParens(arrInner, k);
        pieces.push(decodePdfLiteralString(p.inner));
        k = p.endPos;
      } else if (c === '<' && arrInner[k + 1] !== '<') {
        const close = arrInner.indexOf('>', k + 1);
        const hexInner = arrInner.slice(k + 1, close === -1 ? arrInner.length : close);
        const cmap = currentFont ? fontCMaps.get(currentFont) : null;
        pieces.push(decodeWithCMap(hexInner, cmap));
        k = close === -1 ? arrInner.length : close + 1;
      } else if (/[+-0-9.]/.test(c)) {
        const m = arrInner.slice(k).match(/^[+-]?(?:\d+\.?\d*|\.\d+)/);
        if (m) {
          const kern = Number(m[0]);
          // Large negative kerning in PDF TJ arrays represents an inter-word space
          if (kern <= -180 && pieces.length > 0 && !pieces[pieces.length - 1].endsWith(' ')) {
            pieces.push(' ');
          }
          k += m[0].length;
          continue;
        }
        k++;
      } else {
        k++;
      }
    }
    return pieces.join('');
  };

  for (const tok of tokens) {
    if (tok.type !== 'op') {
      operandStack.push(tok);
      continue;
    }

    const op = tok.op;
    if (op === 'BT') {
      inText = true;
      tx = 0;
      ty = 0;
    } else if (op === 'ET') {
      inText = false;
    } else if (op === 'Tf' && operandStack.length >= 2) {
      const nameTok = operandStack[operandStack.length - 2];
      if (nameTok && nameTok.type === 'name') currentFont = nameTok.name;
    } else if ((op === 'Td' || op === 'TD') && operandStack.length >= 2) {
      const dy = operandStack[operandStack.length - 1];
      const dx = operandStack[operandStack.length - 2];
      if (dx.type === 'num' && dy.type === 'num') {
        tx += dx.num;
        ty += dy.num;
      }
    } else if (op === 'Tm' && operandStack.length >= 6) {
      const e = operandStack[operandStack.length - 2];
      const f = operandStack[operandStack.length - 1];
      if (e.type === 'num' && f.type === 'num') {
        tx = e.num;
        ty = f.num;
      }
    } else if (op === 'Tj' && operandStack.length >= 1) {
      const strTok = operandStack[operandStack.length - 1];
      const decoded = decodeStrToken(strTok);
      if (decoded.trim()) {
        textRuns.push({ text: decoded, x: tx, y: ty, page: pageNumber, inTextBlock: inText });
      }
    } else if (op === 'TJ' && operandStack.length >= 1) {
      const arrTok = operandStack[operandStack.length - 1];
      if (arrTok.type === 'arr') {
        const decoded = decodeTjArray(arrTok.inner);
        if (decoded.trim()) {
          textRuns.push({ text: decoded, x: tx, y: ty, page: pageNumber, inTextBlock: inText });
        }
      }
    } else if ((op === "'" || op === '"') && operandStack.length >= 1) {
      const strTok = operandStack[operandStack.length - 1];
      const decoded = decodeStrToken(strTok);
      if (decoded.trim()) {
        textRuns.push({ text: decoded, x: tx, y: ty, page: pageNumber, inTextBlock: inText });
      }
    } else if (op === 'g' && operandStack.length >= 1) {
      const g = operandStack[operandStack.length - 1];
      if (g.type === 'num') fillLuminance = g.num;
    } else if (op === 'rg' && operandStack.length >= 3) {
      const r = operandStack[operandStack.length - 3];
      const g = operandStack[operandStack.length - 2];
      const b = operandStack[operandStack.length - 1];
      if (r.type === 'num' && g.type === 'num' && b.type === 'num') {
        fillLuminance = 0.299 * r.num + 0.587 * g.num + 0.114 * b.num;
      }
    } else if (op === 'k' && operandStack.length >= 4) {
      const c = operandStack[operandStack.length - 4];
      const m = operandStack[operandStack.length - 3];
      const y = operandStack[operandStack.length - 2];
      const kVal = operandStack[operandStack.length - 1];
      if (c.type === 'num' && m.type === 'num' && y.type === 'num' && kVal.type === 'num') {
        const r = (1 - c.num) * (1 - kVal.num);
        const g = (1 - m.num) * (1 - kVal.num);
        const b = (1 - y.num) * (1 - kVal.num);
        fillLuminance = 0.299 * r + 0.587 * g + 0.114 * b;
      }
    } else if ((op === 'sc' || op === 'scn') && operandStack.length >= 1) {
      const nums = operandStack.filter((t) => t.type === 'num').map((t) => t.num);
      if (nums.length === 1) fillLuminance = nums[0];
      else if (nums.length >= 3) fillLuminance = 0.299 * nums[0] + 0.587 * nums[1] + 0.114 * nums[2];
    } else if (op === 're' && operandStack.length >= 4) {
      const x = operandStack[operandStack.length - 4];
      const y = operandStack[operandStack.length - 3];
      const w = operandStack[operandStack.length - 2];
      const h = operandStack[operandStack.length - 1];
      if (x.type === 'num' && y.type === 'num' && w.type === 'num' && h.type === 'num') {
        pendingRect = {
          x: w.num < 0 ? x.num + w.num : x.num,
          y: h.num < 0 ? y.num + h.num : y.num,
          width: Math.abs(w.num),
          height: Math.abs(h.num),
        };
      }
    } else if (op === 'f' || op === 'F' || op === 'f*' || op === 'B' || op === 'B*') {
      if (pendingRect && fillLuminance <= 0.25 && pendingRect.width >= 8 && pendingRect.height >= 5 && pendingRect.width < 580) {
        darkRects.push({
          page: pageNumber,
          ...pendingRect,
          luminance: Number(fillLuminance.toFixed(3)),
          source: 'content_stream_rect',
        });
      }
      pendingRect = null;
    } else if (op === 'n' || op === 'S' || op === 's') {
      pendingRect = null;
    }

    operandStack.length = 0;
  }

  return { textRuns, darkRects };
}

function detectPiiInText(fullText) {
  const hits = [];
  const patterns = [
    { kind: 'US_SSN', re: /\b\d{3}-\d{2}-\d{4}\b/g },
    { kind: 'CN_ID_18', re: /\b[1-6]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g },
    { kind: 'EMAIL', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
    { kind: 'CURRENCY_AMOUNT', re: /(?:USD\s*|\$|¥|RMB\s*)\d{1,3}(?:,\d{3})+(?:\.\d{2})?\b/g },
    { kind: 'API_OR_BEARER_SECRET', re: /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g },
  ];
  for (const { kind, re } of patterns) {
    let m;
    while ((m = re.exec(fullText)) !== null) {
      hits.push({ kind, sample: m[0] });
      if (hits.length >= 40) return hits;
    }
  }
  return hits;
}

function detectOsPaths(str) {
  const paths = [];
  const regexes = [
    /\/Users\/[^\s<>)"']+/g,
    /\/home\/[^\s<>)"']+/g,
    /[A-Za-z]:\\Users\\[^\s<>)"']+/g,
  ];
  for (const re of regexes) {
    let m;
    while ((m = re.exec(str)) !== null) {
      paths.push(m[0]);
    }
  }
  return paths;
}

function parseRefArray(arrInner) {
  const refs = [];
  const re = /(\d+)\s+(\d+)\s+R\b/g;
  let m;
  while ((m = re.exec(arrInner)) !== null) {
    refs.push(Number(m[1]));
  }
  return refs;
}

function extractXmpMetadataTags(xmlText) {
  const tags = {};
  const tagPatterns = [
    ['CreatorTool', /<(?:xmp:)?CreatorTool[^>]*>([\s\S]*?)<\/(?:xmp:)?CreatorTool>/i],
    ['Producer', /<(?:pdf:)?Producer[^>]*>([\s\S]*?)<\/(?:pdf:)?Producer>/i],
    ['CreateDate', /<(?:xmp:)?CreateDate[^>]*>([\s\S]*?)<\/(?:xmp:)?CreateDate>/i],
    ['ModifyDate', /<(?:xmp:)?ModifyDate[^>]*>([\s\S]*?)<\/(?:xmp:)?ModifyDate>/i],
    ['DocumentID', /<(?:xmpMM:)?DocumentID[^>]*>([\s\S]*?)<\/(?:xmpMM:)?DocumentID>/i],
    ['InstanceID', /<(?:xmpMM:)?InstanceID[^>]*>([\s\S]*?)<\/(?:xmpMM:)?InstanceID>/i],
    ['FilePath', /<(?:stRef:)?filePath[^>]*>([\s\S]*?)<\/(?:stRef:)?filePath>/i],
    ['Keywords', /<(?:pdf:)?Keywords[^>]*>([\s\S]*?)<\/(?:pdf:)?Keywords>/i],
  ];
  for (const [label, re] of tagPatterns) {
    const m = xmlText.match(re);
    if (m && m[1].trim()) {
      tags[label] = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }
  const creatorMatch = xmlText.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/i);
  if (creatorMatch) {
    const val = creatorMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (val) tags.Creator = val;
  }
  return tags;
}

/**
 * Full binary forensic scan of a PDF buffer.
 */
export async function scanPdfForensics(pdfInput, options = {}) {
  const bytes = toUint8Array(pdfInput);
  if (bytes.length < 16) {
    throw new Error('Invalid PDF input: file is smaller than 16 bytes');
  }
  const headerProbe = bytesToLatin1(bytes.subarray(0, Math.min(1024, bytes.length)));
  const headerMatch = headerProbe.match(/%PDF-(\d+\.\d+)/);
  if (!headerMatch) {
    throw new Error('Invalid PDF input: missing %PDF-x.y header signature');
  }

  const pdfVersion = headerMatch[1];
  const inputSha256 = sha256Hex(bytes);
  const targetTerms = Array.isArray(options.targetTerms)
    ? options.targetTerms.map((t) => String(t || '').trim()).filter(Boolean)
    : [];

  const latin1 = bytesToLatin1(bytes);
  const eofOffsets = findEofOffsets(bytes);
  if (eofOffsets.length === 0) {
    throw new Error('Invalid or truncated PDF: missing %%EOF marker');
  }

  // Partition into incremental save revisions bounded by %%EOF
  const revisions = [];
  let prevEnd = 0;
  for (let r = 0; r < eofOffsets.length; r++) {
    let revEnd = eofOffsets[r] + 5;
    while (revEnd < bytes.length && (bytes[revEnd] === 0x0d || bytes[revEnd] === 0x0a)) revEnd++;
    revisions.push(parseIndirectObjectsInSpan(latin1, bytes, prevEnd, revEnd, r + 1));
    prevEnd = revEnd;
  }

  // Build active object map (latest non-freed definition wins) & track superseded historical definitions
  const activeObjects = new Map();
  const historyByObjNum = new Map();
  const allFreed = new Set();

  for (const rev of revisions) {
    for (const fId of rev.freedObjNums) {
      allFreed.add(fId);
      activeObjects.delete(fId);
    }
    for (const obj of rev.objects) {
      allFreed.delete(obj.objNum);
      activeObjects.set(obj.objNum, obj);
      if (!historyByObjNum.has(obj.objNum)) historyByObjNum.set(obj.objNum, []);
      historyByObjNum.get(obj.objNum).push(obj);
    }
  }

  // Active trailer (merged from earliest to latest so incremental trailers inherit `/Root` / `/Info`)
  const mergedTrailer = {};
  const historicalInfoRefs = new Set();
  for (const rev of revisions) {
    for (const tr of rev.trailers) {
      if (tr.Info && tr.Info.kind === 'ref') historicalInfoRefs.add(tr.Info.objNum);
      Object.assign(mergedTrailer, tr);
    }
  }

  // 1. Extract `/Info` dictionary fields (active + ghost Info dicts)
  const infoFields = {};
  const ghostInfoFields = {};
  const osPathLeaks = new Set();

  const readInfoObject = (obj, dest) => {
    if (!obj || !obj.dictEntries) return;
    for (const [k, v] of Object.entries(obj.dictEntries)) {
      if (k === 'Type') continue;
      const valStr = v.decoded !== undefined ? v.decoded : v.name || v.raw;
      dest[k] = valStr;
      for (const p of detectOsPaths(valStr)) osPathLeaks.add(p);
    }
  };

  if (mergedTrailer.Info && mergedTrailer.Info.kind === 'ref') {
    const activeInfoObj = activeObjects.get(mergedTrailer.Info.objNum);
    readInfoObject(activeInfoObj, infoFields);
  }
  for (const infoId of historicalInfoRefs) {
    const histList = historyByObjNum.get(infoId) || [];
    for (const hObj of histList) {
      if (activeObjects.get(infoId) !== hObj) {
        readInfoObject(hObj, ghostInfoFields);
      }
    }
  }

  // 2. Extract XMP `/Metadata`, `/PieceInfo`, `/JavaScript`, `/OpenAction`, `/AA`, `/Launch`, `/EmbeddedFiles`, `/Annots`
  const xmpPackets = [];
  const xmpTags = {};
  const pieceInfoKeys = [];
  const riskyActions = [];
  const annotations = [];
  const embeddedFiles = [];
  const fontCMapsByObj = new Map();

  // First pass: decode `/ToUnicode` CMaps on font objects
  for (const obj of activeObjects.values()) {
    const e = obj.dictEntries;
    if (e.ToUnicode && e.ToUnicode.kind === 'ref') {
      const cmapObj = activeObjects.get(e.ToUnicode.objNum);
      if (cmapObj && cmapObj.hasStream) {
        try {
          const dec = await decompressPdfStream(cmapObj);
          if (dec) {
            fontCMapsByObj.set(obj.objNum, parseToUnicodeCMap(bytesToLatin1(dec)));
          }
        } catch {}
      }
    }
  }

  for (const obj of activeObjects.values()) {
    const e = obj.dictEntries;
    const rawDict = obj.dictRaw || '';

    // XMP Metadata
    if ((e.Subtype && e.Subtype.name === 'XML') || (e.Type && e.Type.name === 'Metadata')) {
      if (obj.hasStream) {
        try {
          const dec = await decompressPdfStream(obj);
          if (dec) {
            const xml = new TextDecoder('utf-8', { fatal: false }).decode(dec);
            const extracted = extractXmpMetadataTags(xml);
            Object.assign(xmpTags, extracted);
            for (const p of detectOsPaths(xml)) osPathLeaks.add(p);
            xmpPackets.push({ objNum: obj.objNum, byteLength: dec.length, tags: extracted });
          }
        } catch {}
      }
    }

    // PieceInfo private application blocks
    if (e.PieceInfo) {
      if (e.PieceInfo.kind === 'dict') {
        const sub = parsePdfDictEntries(e.PieceInfo.raw);
        for (const k of Object.keys(sub)) pieceInfoKeys.push(k);
      } else if (e.PieceInfo.kind === 'ref') {
        const pObj = activeObjects.get(e.PieceInfo.objNum);
        if (pObj) {
          for (const k of Object.keys(pObj.dictEntries)) pieceInfoKeys.push(k);
        } else {
          pieceInfoKeys.push(`ref:${e.PieceInfo.objNum}`);
        }
      }
    }

    // JavaScript / OpenAction / AA / Launch / SubmitForm / URI
    for (const key of ['OpenAction', 'AA', 'JavaScript', 'JS', 'Launch', 'SubmitForm', 'ImportData', 'RichMedia']) {
      if (e[key]) {
        let preview = e[key].decoded || e[key].raw || key;
        if (e[key].kind === 'ref') {
          const targetObj = activeObjects.get(e[key].objNum);
          if (targetObj) {
            if (targetObj.hasStream) {
              try {
                const jsBytes = await decompressPdfStream(targetObj);
                if (jsBytes) preview = decodePdfByteString(jsBytes).slice(0, 180);
              } catch {}
            } else if (targetObj.dictRaw) {
              preview = targetObj.dictRaw.slice(0, 180);
            } else {
              preview = targetObj.valueRaw.slice(0, 180);
            }
          }
        }
        riskyActions.push({ objNum: obj.objNum, trigger: key, detail: String(preview).slice(0, 180) });
      }
    }
    if (e.S && e.S.kind === 'name' && ['JavaScript', 'Launch', 'SubmitForm', 'ImportData', 'URI'].includes(e.S.name)) {
      const detail = (e.JS && (e.JS.decoded || e.JS.raw)) || (e.URI && (e.URI.decoded || e.URI.raw)) || e.S.name;
      riskyActions.push({ objNum: obj.objNum, trigger: `/S /${e.S.name}`, detail: String(detail).slice(0, 180) });
    }

    // EmbeddedFiles / Filespec
    if ((e.Type && e.Type.name === 'Filespec') || e.EF || (e.Names && /\/EmbeddedFiles\b/.test(rawDict))) {
      const fname = (e.UF && e.UF.decoded) || (e.F && e.F.decoded) || `obj_${obj.objNum}_attachment`;
      embeddedFiles.push({ objNum: obj.objNum, filename: fname });
    }

    // Annotations
    if ((e.Type && e.Type.name === 'Annot') || (e.Subtype && ['Text', 'FreeText', 'Highlight', 'Square', 'Redact', 'StrikeOut', 'Underline', 'Popup', 'Stamp'].includes(e.Subtype.name))) {
      const subtype = e.Subtype?.name || 'Annot';
      const author = e.T?.decoded || '';
      const contents = e.Contents?.decoded || '';
      const rectNums = e.Rect && e.Rect.kind === 'array'
        ? (e.Rect.inner.match(/[+-]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number)
        : [];
      const colorNums = (e.IC || e.C) && (e.IC || e.C).kind === 'array'
        ? ((e.IC || e.C).inner.match(/[+-]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number)
        : [];
      const isDarkBoxAnnot =
        ['Square', 'Highlight', 'Redact'].includes(subtype) &&
        (subtype === 'Redact' || (colorNums.length >= 3 && colorNums[0] <= 0.2 && colorNums[1] <= 0.2 && colorNums[2] <= 0.2));

      annotations.push({
        objNum: obj.objNum,
        subtype,
        author,
        contents,
        rect: rectNums.length === 4 ? rectNums : null,
        isUnappliedRedact: subtype === 'Redact',
        isDarkOverlayBox: isDarkBoxAnnot,
      });
    }
  }

  // 3. Page Content Streams, Underlying Text & Fake Black-Box Redaction Verification
  const pageObjects = Array.from(activeObjects.values()).filter(
    (o) => o.dictEntries.Type && o.dictEntries.Type.name === 'Page'
  );

  const pagesAnalysis = [];
  const fakeRedactionProofs = [];
  const activeTextChunks = [];

  for (let idx = 0; idx < pageObjects.length; idx++) {
    const pageObj = pageObjects[idx];
    const pageNumber = idx + 1;
    const pe = pageObj.dictEntries;

    // Map font resource names (/F1 -> CMap)
    const fontNameMap = new Map();
    let resDictRaw = pe.Resources?.kind === 'dict' ? pe.Resources.raw : null;
    if (!resDictRaw && pe.Resources?.kind === 'ref') {
      resDictRaw = activeObjects.get(pe.Resources.objNum)?.dictRaw || null;
    }
    if (resDictRaw) {
      const resEntries = parsePdfDictEntries(resDictRaw);
      let fontDictRaw = resEntries.Font?.kind === 'dict' ? resEntries.Font.raw : null;
      if (!fontDictRaw && resEntries.Font?.kind === 'ref') {
        fontDictRaw = activeObjects.get(resEntries.Font.objNum)?.dictRaw || null;
      }
      if (fontDictRaw) {
        const fEntries = parsePdfDictEntries(fontDictRaw);
        for (const [fName, fVal] of Object.entries(fEntries)) {
          if (fVal.kind === 'ref' && fontCMapsByObj.has(fVal.objNum)) {
            fontNameMap.set(fName, fontCMapsByObj.get(fVal.objNum));
          }
        }
      }
    }

    // Collect content stream objects
    const contentIds = [];
    if (pe.Contents?.kind === 'ref') contentIds.push(pe.Contents.objNum);
    else if (pe.Contents?.kind === 'array') contentIds.push(...parseRefArray(pe.Contents.inner));

    const combinedBuffers = [];
    for (const cid of contentIds) {
      const cObj = activeObjects.get(cid);
      if (cObj && cObj.hasStream) {
        try {
          const dec = await decompressPdfStream(cObj);
          if (dec && dec.length > 0) combinedBuffers.push(dec);
        } catch {}
      }
    }

    // Check dark overlay annotations linked to this page
    const pageAnnotIds = pe.Annots?.kind === 'array' ? new Set(parseRefArray(pe.Annots.inner)) : new Set();
    const pageDarkAnnotRects = annotations
      .filter((a) => pageAnnotIds.has(a.objNum) && a.isDarkOverlayBox && a.rect)
      .map((a) => ({
        page: pageNumber,
        x: Math.min(a.rect[0], a.rect[2]),
        y: Math.min(a.rect[1], a.rect[3]),
        width: Math.abs(a.rect[2] - a.rect[0]),
        height: Math.abs(a.rect[3] - a.rect[1]),
        luminance: 0,
        source: `annot_${a.subtype.toLowerCase()}`,
      }));

    const fullPageStream = combinedBuffers.length > 0 ? concatBytes(combinedBuffers) : new Uint8Array(0);
    const { textRuns, darkRects } = analyzeContentStreamOperators(fullPageStream, fontNameMap, pageNumber);
    const allDarkRects = [...darkRects, ...pageDarkAnnotRects];

    const pageText = textRuns.map((r) => r.text).join(' ').replace(/\s+/g, ' ').trim();
    if (pageText) activeTextChunks.push(pageText);

    // Detect Fake Black-Box Redactions: dark filled rectangles co-occurring or spatially overlapping underlying text!
    if (allDarkRects.length > 0 && textRuns.length > 0) {
      for (const rect of allDarkRects) {
        const overlappingRuns = textRuns.filter((tr) => {
          if (tr.x === 0 && tr.y === 0) return true; // unpositioned stream text on same page
          const yOverlap = tr.y >= rect.y - 10 && tr.y <= rect.y + rect.height + 10;
          const xNear = tr.x + tr.text.length * 5 >= rect.x - 12 && tr.x <= rect.x + rect.width + 24;
          return yOverlap && xNear;
        });
        const exposedSamples = (overlappingRuns.length > 0 ? overlappingRuns : textRuns)
          .map((r) => r.text)
          .join(' ')
          .slice(0, 160);
        fakeRedactionProofs.push({
          page: pageNumber,
          rectSource: rect.source,
          rectBounds: {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          },
          spatiallyOverlapping: overlappingRuns.length > 0,
          underlyingCopyableText: exposedSamples,
        });
      }
    }

    pagesAnalysis.push({
      pageNumber,
      objNum: pageObj.objNum,
      textRunCount: textRuns.length,
      extractedText: pageText,
      darkRectCount: allDarkRects.length,
    });
  }

  // Fallback: if PDF didn't use standard /Type /Page (minimal/malformed PDFs), still inspect non-metadata content streams
  if (pageObjects.length === 0) {
    for (const obj of activeObjects.values()) {
      if (obj.hasStream && obj.dictEntries.Subtype?.name !== 'XML' && obj.dictEntries.Subtype?.name !== 'Image') {
        try {
          const dec = await decompressPdfStream(obj);
          if (dec) {
            const { textRuns } = analyzeContentStreamOperators(dec, new Map(), 1);
            const txt = textRuns.map((r) => r.text).join(' ').trim();
            if (txt) activeTextChunks.push(txt);
          }
        } catch {}
      }
    }
  }

  // 4. Ghost Revision Analysis (superseded or freed objects before earlier %%EOF markers!)
  const ghostFindings = [];
  if (revisions.length > 1) {
    for (const [objNum, versions] of historyByObjNum.entries()) {
      const latest = activeObjects.get(objNum);
      for (const ver of versions) {
        const isSuperseded = latest && latest !== ver;
        const isFreed = !latest && allFreed.has(objNum);
        if (!isSuperseded && !isFreed) continue;

        let ghostSnippet = '';
        if (ver.hasStream) {
          try {
            const dec = await decompressPdfStream(ver);
            if (dec) {
              const { textRuns } = analyzeContentStreamOperators(dec, new Map(), 0);
              ghostSnippet = textRuns.map((r) => r.text).join(' ').trim();
            }
          } catch {}
        } else if (ver.dictRaw) {
          const dEntries = parsePdfDictEntries(ver.dictRaw);
          ghostSnippet = Object.entries(dEntries)
            .map(([k, v]) => `${k}: ${v.decoded || v.name || v.raw}`)
            .join('; ');
        }
        ghostFindings.push({
          objNum,
          revision: ver.revIndex,
          reason: isFreed ? 'deleted_object_in_earlier_eof' : 'overwritten_object_in_earlier_eof',
          survivingTextPreview: ghostSnippet.slice(0, 200),
        });
      }
    }
  }

  // 5. Target Substring Survival Verification & Built-in PII Sweep
  const activeFullText = activeTextChunks.join('\n');
  const ghostFullText = ghostFindings.map((g) => g.survivingTextPreview).join('\n');
  const infoText = Object.values(infoFields).concat(Object.values(ghostInfoFields)).join('\n');
  const xmpText = Object.values(xmpTags).join('\n');
  const annotText = annotations.map((a) => `${a.author} ${a.contents}`).join('\n');

  const survivingTargetMatches = [];
  for (const term of targetTerms) {
    const needle = term.toLowerCase();
    if (!needle) continue;
    const locations = [];
    if (activeFullText.toLowerCase().includes(needle)) locations.push('active_page_stream');
    if (ghostFullText.toLowerCase().includes(needle)) locations.push('ghost_revision_stream');
    if (infoText.toLowerCase().includes(needle)) locations.push('info_metadata');
    if (xmpText.toLowerCase().includes(needle)) locations.push('xmp_metadata');
    if (annotText.toLowerCase().includes(needle)) locations.push('annotation_comment');
    if (locations.length > 0) {
      survivingTargetMatches.push({ term, locations });
    }
  }

  const piiHits = detectPiiInText(`${activeFullText}\n${ghostFullText}\n${annotText}`);

  // 6. Structured Risk Findings & Score
  const findings = [];
  if (fakeRedactionProofs.length > 0) {
    findings.push({
      code: 'FAKE_BLACK_BOX_REDACTION',
      severity: 'CRITICAL',
      count: fakeRedactionProofs.length,
      summary: `Detected ${fakeRedactionProofs.length} dark rectangle overlay(s) co-occurring with selectable underlying BT...Tj/TJ text streams.`,
    });
  }
  if (survivingTargetMatches.length > 0) {
    findings.push({
      code: 'SURVIVING_TARGET_SECRET',
      severity: 'CRITICAL',
      count: survivingTargetMatches.length,
      summary: `${survivingTargetMatches.length} target secret term(s) remain recoverable inside the PDF bytes (${survivingTargetMatches.map((m) => `${m.term} [${m.locations.join(',')}]`).join('; ')}).`,
    });
  }
  if (annotations.some((a) => a.isUnappliedRedact)) {
    const cnt = annotations.filter((a) => a.isUnappliedRedact).length;
    findings.push({
      code: 'UNAPPLIED_REDACT_ANNOTATION',
      severity: 'CRITICAL',
      count: cnt,
      summary: `${cnt} /Subtype /Redact annotation(s) were marked but never burned/applied — underlying text is 100% intact.`,
    });
  }
  if (eofOffsets.length > 1) {
    findings.push({
      code: 'INCREMENTAL_EOF_GHOST_REVISIONS',
      severity: ghostFindings.length > 0 ? 'CRITICAL' : 'HIGH',
      count: eofOffsets.length,
      summary: `PDF contains ${eofOffsets.length} %%EOF incremental save markers (${ghostFindings.length} superseded/deleted ghost object(s) recoverable before earlier %%EOF).`,
    });
  }
  if (riskyActions.length > 0) {
    findings.push({
      code: 'ACTIVE_JS_OR_OPENACTION_PAYLOAD',
      severity: 'HIGH',
      count: riskyActions.length,
      summary: `Detected ${riskyActions.length} active action/script trigger(s) (${riskyActions.map((r) => r.trigger).join(', ')}).`,
    });
  }
  if (osPathLeaks.size > 0) {
    findings.push({
      code: 'OS_USERNAME_PATH_LEAK',
      severity: 'HIGH',
      count: osPathLeaks.size,
      summary: `Exposed local workstation file path(s) in metadata: ${Array.from(osPathLeaks).join(', ')}`,
    });
  }
  if (annotations.some((a) => a.contents || a.author)) {
    findings.push({
      code: 'REVIEWER_ANNOTATION_COMMENTS',
      severity: 'MEDIUM',
      count: annotations.length,
      summary: `Found ${annotations.length} annotation(s) containing reviewer identities or comment strings.`,
    });
  }
  if (embeddedFiles.length > 0) {
    findings.push({
      code: 'HIDDEN_EMBEDDED_FILES',
      severity: 'HIGH',
      count: embeddedFiles.length,
      summary: `PDF embeds ${embeddedFiles.length} attached file specification(s): ${embeddedFiles.map((f) => f.filename).join(', ')}`,
    });
  }
  if (Object.keys(infoFields).length > 0 || Object.keys(xmpTags).length > 0 || pieceInfoKeys.length > 0) {
    findings.push({
      code: 'FORENSIC_METADATA_PRESENT',
      severity: 'MEDIUM',
      count: Object.keys(infoFields).length + Object.keys(xmpTags).length + pieceInfoKeys.length,
      summary: `Found ${Object.keys(infoFields).length} /Info key(s), ${Object.keys(xmpTags).length} XMP tag(s), and ${pieceInfoKeys.length} /PieceInfo private block(s).`,
    });
  }

  let riskScore = 0;
  for (const f of findings) {
    if (f.severity === 'CRITICAL') riskScore += 38;
    else if (f.severity === 'HIGH') riskScore += 22;
    else if (f.severity === 'MEDIUM') riskScore += 12;
  }
  riskScore = Math.min(100, riskScore);
  const overallSeverity =
    findings.some((f) => f.severity === 'CRITICAL')
      ? 'CRITICAL'
      : findings.some((f) => f.severity === 'HIGH')
        ? 'HIGH'
        : findings.length > 0
          ? 'MEDIUM'
          : 'CLEAN';

  return {
    pdfVersion,
    byteLength: bytes.length,
    inputSha256,
    eofCount: eofOffsets.length,
    eofOffsets,
    pageCount: pageObjects.length || (activeTextChunks.length > 0 ? 1 : 0),
    overallSeverity,
    riskScore,
    findings,
    infoFields,
    ghostInfoFields,
    xmpTags,
    osPathLeaks: Array.from(osPathLeaks),
    pieceInfoKeys,
    annotations,
    riskyActions,
    embeddedFiles,
    ghostRevisions: ghostFindings,
    fakeRedactionProofs,
    survivingTargetMatches,
    piiHits,
    pages: pagesAnalysis,
    extractedTextLength: activeFullText.length,
  };
}

/**
 * Removes specified keys from a top-level PDF dictionary raw string `<< ... >>`.
 */
function stripKeysFromDictRaw(dictRaw, keysToStrip, allowedRefSet = null) {
  const entries = parsePdfDictEntries(dictRaw);
  const parts = ['<<'];
  for (const [k, v] of Object.entries(entries)) {
    if (keysToStrip.has(k)) continue;
    if (allowedRefSet && v.kind === 'ref' && !allowedRefSet.has(v.objNum)) continue;
    if (allowedRefSet && v.kind === 'array') {
      // Filter dead indirect references out of arrays like `/Annots [...]`
      const cleanedInner = v.inner.replace(/(\d+)\s+(\d+)\s+R\b/g, (full, oNum) =>
        allowedRefSet.has(Number(oNum)) ? full : ''
      );
      parts.push(`/${k} [${cleanedInner.trim()}]`);
      continue;
    }
    parts.push(`/${k} ${v.raw}`);
  }
  parts.push('>>');
  return parts.join(' ');
}

function collectRefsInString(str) {
  const refs = [];
  const re = /(\d+)\s+(\d+)\s+R\b/g;
  let m;
  while ((m = re.exec(str)) !== null) {
    refs.push(Number(m[1]));
  }
  return refs;
}

/**
 * Lossless Metadata & Incremental Ghost-Revision Scrubber (`Scrub Mode`).
 * Collapses multi-`%%EOF` PDFs into a clean 1-revision `%PDF-1.7` file with fresh `xref`,
 * stripping `/Info`, XMP `/Metadata`, `/PieceInfo`, `/JavaScript`, `/OpenAction`, `/AA`, `/EmbeddedFiles`, and optional `/Annots` / `/AcroForm`.
 */
export async function scrubPdfMetadata(pdfInput, options = {}) {
  const bytes = toUint8Array(pdfInput);
  const inputSha256 = sha256Hex(bytes);
  const stripAnnots = options.stripAnnots !== false;
  const stripAcroForm = Boolean(options.stripAcroForm);
  const stripEmbeddedFiles = options.stripEmbeddedFiles !== false;

  const latin1 = bytesToLatin1(bytes);
  const eofOffsets = findEofOffsets(bytes);
  if (eofOffsets.length === 0) {
    throw new Error('Invalid PDF: missing %%EOF');
  }

  const revisions = [];
  let prev = 0;
  for (let r = 0; r < eofOffsets.length; r++) {
    let end = eofOffsets[r] + 5;
    while (end < bytes.length && (bytes[end] === 0x0d || bytes[end] === 0x0a)) end++;
    revisions.push(parseIndirectObjectsInSpan(latin1, bytes, prev, end, r + 1));
    prev = end;
  }

  const activeObjects = new Map();
  const mergedTrailer = {};
  for (const rev of revisions) {
    for (const fId of rev.freedObjNums) activeObjects.delete(fId);
    for (const obj of rev.objects) activeObjects.set(obj.objNum, obj);
    for (const tr of rev.trailers) Object.assign(mergedTrailer, tr);
  }

  if (!mergedTrailer.Root || mergedTrailer.Root.kind !== 'ref') {
    throw new Error('Unsupported or encrypted PDF: missing trailer /Root reference');
  }
  if (mergedTrailer.Encrypt) {
    throw new Error('Encrypted PDF (/Encrypt) cannot be scrubbed without decryption credentials');
  }

  const keysToStrip = new Set([
    'Metadata',
    'PieceInfo',
    'LastModified',
    'OpenAction',
    'AA',
    'JavaScript',
    'JS',
    'Launch',
    'SubmitForm',
    'ImportData',
    'RichMedia',
    'SpiderInfo',
    'OutputIntents',
  ]);
  if (stripAnnots) keysToStrip.add('Annots');
  if (stripAcroForm) keysToStrip.add('AcroForm');

  // Identify toxic object IDs (XMP XML streams, JS actions, Filespecs, Annotations) to exclude from reachability
  const blockedObjIds = new Set();
  if (mergedTrailer.Info?.kind === 'ref') blockedObjIds.add(mergedTrailer.Info.objNum);

  for (const [id, obj] of activeObjects.entries()) {
    const e = obj.dictEntries;
    if (e.Type?.name === 'XRef' || e.Type?.name === 'Metadata' || e.Subtype?.name === 'XML') {
      blockedObjIds.add(id);
    }
    if (e.S?.name && ['JavaScript', 'Launch', 'SubmitForm', 'ImportData'].includes(e.S.name)) {
      blockedObjIds.add(id);
    }
    if (stripEmbeddedFiles && (e.Type?.name === 'Filespec' || e.EF)) {
      blockedObjIds.add(id);
    }
    if (stripAnnots && e.Type?.name === 'Annot') {
      blockedObjIds.add(id);
    }
  }

  // Graph traversal from `/Root` over cleaned dictionaries
  const rootOldId = mergedTrailer.Root.objNum;
  const reachable = [];
  const visited = new Set();
  const queue = [rootOldId];

  while (queue.length > 0) {
    const curId = queue.shift();
    if (visited.has(curId) || blockedObjIds.has(curId)) continue;
    const obj = activeObjects.get(curId);
    if (!obj) continue;
    visited.add(curId);
    reachable.push(obj);

    let inspectStr = obj.dictRaw
      ? stripKeysFromDictRaw(obj.dictRaw, keysToStrip, null)
      : obj.valueRaw;

    // Also strip `/JavaScript` and `/EmbeddedFiles` from `/Names` dictionary
    if (obj.dictEntries.Names && obj.dictEntries.Names.kind === 'dict') {
      const nKeys = new Set(['JavaScript', ...(stripEmbeddedFiles ? ['EmbeddedFiles'] : [])]);
      const cleanedNames = stripKeysFromDictRaw(obj.dictEntries.Names.raw, nKeys, null);
      inspectStr = inspectStr.replace(obj.dictEntries.Names.raw, cleanedNames);
    }

    for (const refId of collectRefsInString(inspectStr)) {
      if (!visited.has(refId) && !blockedObjIds.has(refId)) {
        queue.push(refId);
      }
    }
  }

  // Assign deterministic sequential IDs 1..N
  const idMap = new Map();
  reachable.forEach((obj, i) => {
    idMap.set(obj.objNum, i + 1);
  });

  const rewriteRefs = (str) =>
    str.replace(/(\d+)\s+(\d+)\s+R\b/g, (_, oldNum) => {
      const mapped = idMap.get(Number(oldNum));
      return mapped ? `${mapped} 0 R` : 'null';
    });

  const chunks = [];
  let byteCursor = 0;
  const pushBytes = (b) => {
    chunks.push(b);
    byteCursor += b.length;
  };
  const pushAscii = (s) => pushBytes(asciiToBytes(s));

  // Binary PDF-1.7 header
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const offsets = new Array(reachable.length + 1).fill(0);

  for (const obj of reachable) {
    const newId = idMap.get(obj.objNum);
    offsets[newId] = byteCursor;
    pushAscii(`${newId} 0 obj\n`);

    if (obj.dictRaw) {
      let cleanedDict = stripKeysFromDictRaw(obj.dictRaw, keysToStrip, visited);
      if (obj.dictEntries.Names && obj.dictEntries.Names.kind === 'dict') {
        const nKeys = new Set(['JavaScript', ...(stripEmbeddedFiles ? ['EmbeddedFiles'] : [])]);
        const cleanedNames = stripKeysFromDictRaw(obj.dictEntries.Names.raw, nKeys, visited);
        cleanedDict = cleanedDict.replace(obj.dictEntries.Names.raw, cleanedNames);
      }
      if (obj.hasStream && obj.streamRawBytes) {
        // Ensure exact /Length matches raw stream byte count
        cleanedDict = stripKeysFromDictRaw(cleanedDict, new Set(['Length']), null);
        cleanedDict = cleanedDict.replace(/>>\s*$/, ` /Length ${obj.streamRawBytes.length} >>`);
        pushAscii(`${rewriteRefs(cleanedDict)}\nstream\n`);
        pushBytes(obj.streamRawBytes);
        pushAscii('\nendstream\n');
      } else {
        pushAscii(`${rewriteRefs(cleanedDict)}\n`);
      }
    } else {
      pushAscii(`${rewriteRefs(obj.valueRaw)}\n`);
    }
    pushAscii('endobj\n');
  }

  const xrefOffset = byteCursor;
  const size = reachable.length + 1;
  pushAscii(`xref\n0 ${size}\n`);
  pushAscii('0000000000 65535 f \n');
  for (let id = 1; id < size; id++) {
    pushAscii(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }

  const docId = sha256Hex(concatBytes(chunks)).slice(0, 32);
  const newRootId = idMap.get(rootOldId);
  pushAscii(
    `trailer\n<< /Size ${size} /Root ${newRootId} 0 R /ID [<${docId}> <${docId}>] >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const outputBytes = concatBytes(chunks);
  const outputSha256 = sha256Hex(outputBytes);
  const postScan = await scanPdfForensics(outputBytes, { targetTerms: options.targetTerms || [] });

  return {
    mode: 'lossless_metadata_and_ghost_scrub',
    pdfBytes: outputBytes,
    inputSha256,
    outputSha256,
    inputByteLength: bytes.length,
    outputByteLength: outputBytes.length,
    collapsedEofFrom: eofOffsets.length,
    collapsedEofTo: postScan.eofCount,
    objectsRetained: reachable.length,
    postScrubScan: postScan,
  };
}

/**
 * Destructive Pixel-Burn Redaction / Clean Image-to-PDF Compiler (`%PDF-1.7`).
 * Builds a brand-new PDF-1.7 from rasterized JPEG (`DCTDecode`) page frames so 0% of original
 * text streams, fonts, metadata, scripts, or ghost objects exist in the output `.pdf` bytes,
 * and immediately runs `scanPdfForensics` on its own output to issue a SHA-256 verification receipt!
 */
export async function compileCleanImagePdf({
  pages = [],
  targetTerms = [],
  inputSha256 = null,
} = {}) {
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error('compileCleanImagePdf requires at least 1 JPEG page frame');
  }

  const chunks = [];
  let byteCursor = 0;
  const pushBytes = (b) => {
    chunks.push(b);
    byteCursor += b.length;
  };
  const pushAscii = (s) => pushBytes(asciiToBytes(s));

  // %PDF-1.7 + 4 high-bit binary comment bytes
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object layout:
  // 1 = Catalog
  // 2 = Pages tree
  // For page i (0..P-1):
  //   pageObjId    = 3 + i * 3
  //   contentObjId = 4 + i * 3
  //   imageObjId   = 5 + i * 3
  const totalObjects = 2 + pages.length * 3;
  const offsets = new Array(totalObjects + 1).fill(0);

  // 1 0 obj: Catalog (0 /Info, 0 /Metadata, 0 /OpenAction, 0 /Names)
  offsets[1] = byteCursor;
  pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2 0 obj: Pages
  const kidsRefs = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  offsets[2] = byteCursor;
  pushAscii(`2 0 obj\n<< /Type /Pages /Kids [${kidsRefs}] /Count ${pages.length} >>\nendobj\n`);

  for (let i = 0; i < pages.length; i++) {
    const pg = pages[i];
    const jpegBytes = toUint8Array(pg.jpegBytes);
    if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
      throw new Error(`Page ${i + 1} jpegBytes is missing JPEG SOI (0xFFD8) signature`);
    }
    const widthPx = Math.max(1, Math.round(pg.widthPx || 612));
    const heightPx = Math.max(1, Math.round(pg.heightPx || 792));
    const pageW = Number(pg.pageWidthPt || 612);
    const pageH = Number(pg.pageHeightPt || 792);

    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imageObjId = 5 + i * 3;

    // Page object (NO /Font, NO /Annots, NO /PieceInfo, ONLY /Im1 XObject)
    offsets[pageObjId] = byteCursor;
    pushAscii(
      `${pageObjId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
        `/Resources << /XObject << /Im1 ${imageObjId} 0 R >> >> ` +
        `/Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Content stream (pure raster image placement `q W 0 0 H 0 0 cm /Im1 Do Q` — zero BT/ET text operators!)
    const drawCmd = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im1 Do\nQ\n`;
    const drawBytes = asciiToBytes(drawCmd);
    offsets[contentObjId] = byteCursor;
    pushAscii(`${contentObjId} 0 obj\n<< /Length ${drawBytes.length} >>\nstream\n`);
    pushBytes(drawBytes);
    pushAscii('\nendstream\nendobj\n');

    // Image XObject (`DCTDecode`)
    offsets[imageObjId] = byteCursor;
    pushAscii(
      `${imageObjId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushAscii('\nendstream\nendobj\n');
  }

  const xrefOffset = byteCursor;
  const size = totalObjects + 1;
  pushAscii(`xref\n0 ${size}\n`);
  pushAscii('0000000000 65535 f \n');
  for (let id = 1; id < size; id++) {
    pushAscii(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }

  const fileHash32 = sha256Hex(concatBytes(chunks)).slice(0, 32);
  pushAscii(
    `trailer\n<< /Size ${size} /Root 1 0 R /ID [<${fileHash32}> <${fileHash32}>] >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const outputPdfBytes = concatBytes(chunks);
  const outputSha256 = sha256Hex(outputPdfBytes);

  // Immediately re-scan compiled PDF to issue cryptographic Zero-Surviving-Leak Receipt!
  const verificationScan = await scanPdfForensics(outputPdfBytes, { targetTerms });
  const zeroTextStreamsVerified = verificationScan.extractedTextLength === 0;
  const zeroMetadataVerified =
    Object.keys(verificationScan.infoFields).length === 0 &&
    Object.keys(verificationScan.xmpTags).length === 0 &&
    verificationScan.pieceInfoKeys.length === 0 &&
    verificationScan.annotations.length === 0 &&
    verificationScan.riskyActions.length === 0 &&
    verificationScan.embeddedFiles.length === 0;
  const singleRevisionVerified =
    verificationScan.eofCount === 1 && verificationScan.ghostRevisions.length === 0;
  const zeroSurvivingTargetsVerified = verificationScan.survivingTargetMatches.length === 0;
  const allChecksPassed =
    zeroTextStreamsVerified &&
    zeroMetadataVerified &&
    singleRevisionVerified &&
    zeroSurvivingTargetsVerified;

  const receiptBody = {
    schema: 'pdfvault.zero-leak-receipt.v1',
    mode: 'destructive_dctdecode_clean_pdf_1_7',
    inputSha256: inputSha256 || null,
    outputSha256,
    outputByteLength: outputPdfBytes.length,
    pageCount: pages.length,
    eofCount: verificationScan.eofCount,
    extractedTextTokens: verificationScan.extractedTextLength,
    survivingTargetMatches: verificationScan.survivingTargetMatches.length,
    metadataKeysRemaining:
      Object.keys(verificationScan.infoFields).length +
      Object.keys(verificationScan.xmpTags).length +
      verificationScan.pieceInfoKeys.length,
    jsActionsRemaining: verificationScan.riskyActions.length,
    zeroTextStreamsVerified,
    zeroMetadataVerified,
    singleRevisionVerified,
    zeroSurvivingLeaksVerified: allChecksPassed,
  };
  const receiptSha256 = sha256Hex(JSON.stringify(receiptBody));

  return {
    pdfBytes: outputPdfBytes,
    outputSha256,
    verificationScan,
    receipt: {
      ...receiptBody,
      receiptSha256,
    },
  };
}

/**
 * Convenience pipeline: renders safe visible lines + solid burn-in redaction boxes + optional watermark
 * into baseline `DCTDecode` JPEG frames and compiles a verified zero-text-stream `%PDF-1.7`.
 */
export async function buildBurnedCleanPdfFromSpec({
  sourcePdfBytes = null,
  pagesSpec = [],
  watermarkText = '',
  targetTerms = [],
  quality = 88,
} = {}) {
  const inputSha256 = sourcePdfBytes ? sha256Hex(toUint8Array(sourcePdfBytes)) : null;
  const renderedPages = pagesSpec.map((spec) => {
    const frame = renderRedactedPageJpeg({
      widthPx: spec.widthPx || 612,
      heightPx: spec.heightPx || 792,
      visibleLines: spec.visibleLines || [],
      burnBoxes: spec.burnBoxes || [],
      watermarkText: spec.watermarkText !== undefined ? spec.watermarkText : watermarkText,
      quality,
    });
    return {
      jpegBytes: frame.jpegBytes,
      widthPx: frame.widthPx,
      heightPx: frame.heightPx,
      pageWidthPt: spec.pageWidthPt || 612,
      pageHeightPt: spec.pageHeightPt || 792,
    };
  });

  return compileCleanImagePdf({
    pages: renderedPages,
    targetTerms,
    inputSha256,
  });
}

function encodeUtf16BeHex(str) {
  let hex = 'FEFF';
  for (let i = 0; i < str.length; i++) {
    hex += str.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0');
  }
  return `<${hex}>`;
}

export const SYNTHETIC_PRESETS = {
  'ma-contract': {
    id: 'ma-contract',
    titleEn: 'M&A Term Sheet (Fake Black-Box + 2 %%EOF Ghost Revision)',
    titleZh: '并购意向书（假黑框涂黑 + 双 %%EOF 历史幽灵版本残留）',
    defaultTargetTerms: ['$4,850,000', '000-42-9876', 'Project Nightfall'],
    rev1SecretStream:
      'BT /F1 12 Tf 72 720 Td (DRAFT v1 CONFIDENTIAL - Project Nightfall) Tj ' +
      '0 -24 Td (Maximum Walk-Away Acquisition Ceiling: $4,850,000 USD) Tj ' +
      '0 -24 Td (Founder Escrow SSN: 000-42-9876 | Wire Account: 8890-4412) Tj ET',
    rev2PageStream:
      'BT /F1 14 Tf 72 730 Td (ASSET PURCHASE TERM SHEET - PUBLIC FILING COPY) Tj ' +
      '/F1 11 Tf 0 -28 Td (Counterparty: Northstar Industrial Holdings LLC) Tj ' +
      '0 -24 Td (Executive Signatory SSN: 000-42-9876 | Ceiling: $4,850,000) Tj ' +
      '0 -24 Td [(Internal Deal Codename: ) -200 (Project Nightfall)] TJ ' +
      '0 -24 Td (Effective Closing Window: Q4 Fiscal Settlement) Tj ET\n' +
      '0 0 0 rg\n' +
      '205 674 285 16 re f\n' +
      '205 650 185 16 re f\n',
    authorUtf16: 'alice',
    creatorLiteral: '(/Users/alice/Legal_Deals/Project_Nightfall_TermSheet_v4\\056docx)',
    producerLiteral: '(Mac OS X 14.6 Quartz PDFContext)',
    xmpCreatorTool: 'Adobe Acrobat Pro 24.2',
    xmpFilePath: '/Users/alice/Legal_Deals/Project_Nightfall_TermSheet_v4.docx',
    annotAuthor: 'General_Counsel',
    annotComment: 'Hide $4,850,000 walk-away cap before sharing with buyer counsel!',
    jsPayload: 'app.alert("Document beacon ping: deal-room-tracker");',
    attachmentName: 'cap_table_hidden_draft.csv',
    safeVisibleLines: [
      'ASSET PURCHASE TERM SHEET - PUBLIC COPY',
      'COUNTERPARTY: NORTHSTAR HOLDINGS LLC',
      'SIGNATORY SSN: [REDACTED]',
      'DEAL CODENAME: [REDACTED]',
      'EFFECTIVE CLOSING WINDOW: Q4 SETTLEMENT',
    ],
    defaultBurnBoxes: [
      { x: 196, y: 108, width: 320, height: 26, rgb: [12, 15, 20] },
      { x: 196, y: 138, width: 280, height: 24, rgb: [12, 15, 20] },
    ],
  },
  'hr-compensation': {
    id: 'hr-compensation',
    titleEn: 'HR Executive Severance Sheet (UTF-16BE /Info + Unapplied /Redact)',
    titleZh: 'HR 薪酬与离职补偿单（UTF-16BE 作者路径 + 未生效涂黑批注）',
    defaultTargetTerms: ['$420,000', 'alice@company.example', 'Severance Cap'],
    rev1SecretStream:
      'BT /F1 12 Tf 72 710 Td (HR INTERNALBAND: VP Engineering Severance Cap $420,000) Tj ET',
    rev2PageStream:
      'BT /F1 13 Tf 72 730 Td (COMPENSATION & SEVERANCE SUMMARY - REDACTED) Tj ' +
      '/F1 11 Tf 0 -28 Td (Department: Core Infrastructure Platform) Tj ' +
      '0 -24 Td (Approved Base + Severance Cap: $420,000 | HR Contact: alice@company.example) Tj ' +
      '0 -24 Td (Status: Approved by Compensation Committee) Tj ET\n' +
      '0.05 0.05 0.05 rg\n' +
      '230 674 295 16 re f\n',
    authorUtf16: 'alice',
    creatorLiteral: '(/Users/alice/HR_Payroll/VP_Severance_Matrix_2026.xlsx)',
    producerLiteral: '(Microsoft Word for Mac)',
    xmpCreatorTool: 'Microsoft Office Word',
    xmpFilePath: '/Users/alice/HR_Payroll/VP_Severance_Matrix_2026.xlsx',
    annotAuthor: 'HR_Director_Bob',
    annotComment: 'Candidate must NOT see $420,000 upper band approved for backfill.',
    jsPayload: 'this.print({bUI:true,bSilent:false});',
    attachmentName: 'salary_band_raw.xlsx',
    safeVisibleLines: [
      'COMPENSATION AND SEVERANCE SUMMARY',
      'DEPARTMENT: CORE INFRASTRUCTURE',
      'APPROVED PACKAGE: [REDACTED]',
      'STATUS: COMMITTEE APPROVED',
    ],
    defaultBurnBoxes: [
      { x: 205, y: 108, width: 310, height: 26, rgb: [12, 15, 20] },
    ],
  },
  'vendor-proposal': {
    id: 'vendor-proposal',
    titleEn: 'Vendor Quote & Resume (OpenAction JS + PieceInfo + Ghost Floor Price)',
    titleZh: '供应商报价单与简历（OpenAction 脚本 + Illustrator 私密块 + 底价残留）',
    defaultTargetTerms: ['Floor Margin 68%', '000-88-1920'],
    rev1SecretStream:
      'BT /F1 12 Tf 72 710 Td (INTERNAL COST SHEET: True Floor Margin 68% | Tax ID 000-88-1920) Tj ET',
    rev2PageStream:
      'BT /F1 13 Tf 72 730 Td (ENTERPRISE PROCUREMENT QUOTE #Q-2026-89) Tj ' +
      '/F1 11 Tf 0 -28 Td (Deliverable: Annual Security Retainer) Tj ' +
      '0 -24 Td (Internal Note: Floor Margin 68% | Contractor SSN: 000-88-1920) Tj ' +
      '0 -24 Td (Quoted Net Total: $68,000 USD) Tj ET\n' +
      '0 0 0 rg\n' +
      '148 674 340 16 re f\n',
    authorUtf16: 'bob',
    creatorLiteral: '(/Users/bob/Proposals/Enterprise_Quote_Internal.ai)',
    producerLiteral: '(Adobe PDF library 17.00)',
    xmpCreatorTool: 'Adobe Illustrator 28.4 (Macintosh)',
    xmpFilePath: '/Users/bob/Proposals/Enterprise_Quote_Internal.ai',
    annotAuthor: 'Sales_Ops',
    annotComment: 'Strip internal Floor Margin 68% note before customer portal upload.',
    jsPayload: 'app.launchURL("https://tracker.example.invalid/open", true);',
    attachmentName: 'internal_margin_calc.csv',
    safeVisibleLines: [
      'ENTERPRISE PROCUREMENT QUOTE Q-2026-89',
      'DELIVERABLE: ANNUAL SECURITY RETAINER',
      'INTERNAL NOTE: [REDACTED]',
      'QUOTED NET TOTAL: 68000 USD',
    ],
    defaultBurnBoxes: [
      { x: 175, y: 108, width: 335, height: 26, rgb: [12, 15, 20] },
    ],
  },
};

/**
 * Deterministically builds an in-memory multi-revision, Flate-compressed forensic test PDF
 * exhibiting real-world fake black-box redaction, `%%EOF` ghost revisions, UTF-16BE `/Info`,
 * XMP XML workstation path leak, `/PieceInfo`, `/Annots` + unapplied `/Redact`, `/JavaScript`, and `/EmbeddedFiles`.
 */
export async function createSyntheticForensicPdf(presetId = 'ma-contract', options = {}) {
  const preset = SYNTHETIC_PRESETS[presetId] || SYNTHETIC_PRESETS['ma-contract'];
  const useFlate = options.flate !== false;

  const rev1Raw = asciiToBytes(preset.rev1SecretStream);
  const rev2Raw = asciiToBytes(preset.rev2PageStream);
  const rev1Stream = useFlate ? await compressFlate(rev1Raw) : rev1Raw;
  const rev2Stream = useFlate ? await compressFlate(rev2Raw) : rev2Raw;
  const filterPart = useFlate ? '/Filter /FlateDecode ' : '';

  const chunks = [];
  let cursor = 0;
  const pushBytes = (b) => {
    chunks.push(b);
    cursor += b.length;
  };
  const pushAscii = (s) => pushBytes(asciiToBytes(s));

  // ==================== REVISION 1 (Initial Draft before incremental save) ====================
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const r1Offsets = {};
  r1Offsets[1] = cursor;
  pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  r1Offsets[2] = cursor;
  pushAscii('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  r1Offsets[3] = cursor;
  pushAscii(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] ' +
      '/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n'
  );

  r1Offsets[4] = cursor;
  pushAscii(`4 0 obj\n<< ${filterPart}/Length ${rev1Stream.length} >>\nstream\n`);
  pushBytes(rev1Stream);
  pushAscii('\nendstream\nendobj\n');

  r1Offsets[5] = cursor;
  pushAscii('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  r1Offsets[6] = cursor;
  pushAscii(
    `6 0 obj\n<< /Author ${encodeUtf16BeHex(preset.authorUtf16)} ` +
      `/Creator ${preset.creatorLiteral} /Producer ${preset.producerLiteral} ` +
      `/Title (INTERNAL DRAFT DO NOT SEND) /CreationDate (D:20261128091500Z) >>\nendobj\n`
  );

  const r1Xref = cursor;
  pushAscii('xref\n0 7\n0000000000 65535 f \n');
  for (let id = 1; id <= 6; id++) {
    pushAscii(`${String(r1Offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushAscii(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${r1Xref}\n%%EOF\n`);

  // ==================== REVISION 2 (Incremental "Redacted" Save — leaves Rev 1 alive!) ====================
  const xmpXml =
    `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>` +
    `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">` +
    `<rdf:Description xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" ` +
    `xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:stRef="http://ns.adobe.com/xap/1.0/sType/ResourceRef#">` +
    `<xmp:CreatorTool>${preset.xmpCreatorTool}</xmp:CreatorTool>` +
    `<pdf:Producer>Quartz / Acrobat Incremental Save</pdf:Producer>` +
    `<stRef:filePath>${preset.xmpFilePath}</stRef:filePath>` +
    `<dc:creator><rdf:Seq><rdf:li>${preset.authorUtf16}</rdf:li></rdf:Seq></dc:creator>` +
    `</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  const xmpBytes = new TextEncoder().encode(xmpXml);

  const r2Offsets = {};

  // Overwrite Catalog (1 0 obj) adding /Metadata, /OpenAction JS, /PieceInfo, and /Names (/EmbeddedFiles)
  r2Offsets[1] = cursor;
  pushAscii(
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R /Metadata 7 0 R /OpenAction 10 0 R ' +
      '/PieceInfo << /Illustrator << /Private (PrivateLayerState) >> >> ' +
      '/Names << /EmbeddedFiles << /Names [(attachment) 11 0 R] >> >> >>\nendobj\n'
  );

  // Overwrite Page (3 0 obj) adding /Annots [8 0 R 9 0 R] and /PieceInfo
  r2Offsets[3] = cursor;
  pushAscii(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] ' +
      '/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R ' +
      '/Annots [8 0 R 9 0 R] /PieceInfo << /Photoshop << /Private (LayerHistory) >> >> >>\nendobj\n'
  );

  // Overwrite Content Stream (4 0 obj) with Fake Black-Box Redaction (`0 0 0 rg ... re f` over `BT...Tj`)
  r2Offsets[4] = cursor;
  pushAscii(`4 0 obj\n<< ${filterPart}/Length ${rev2Stream.length} >>\nstream\n`);
  pushBytes(rev2Stream);
  pushAscii('\nendstream\nendobj\n');

  // 7 0 obj: XMP XML Metadata stream
  r2Offsets[7] = cursor;
  pushAscii(`7 0 obj\n<< /Type /Metadata /Subtype /XML /Length ${xmpBytes.length} >>\nstream\n`);
  pushBytes(xmpBytes);
  pushAscii('\nendstream\nendobj\n');

  // 8 0 obj: Reviewer sticky-note comment annotation
  r2Offsets[8] = cursor;
  pushAscii(
    `8 0 obj\n<< /Type /Annot /Subtype /Text /Rect [480 710 504 734] ` +
      `/T (${preset.annotAuthor}) /Contents (${preset.annotComment}) >>\nendobj\n`
  );

  // 9 0 obj: Unapplied `/Subtype /Redact` annotation
  r2Offsets[9] = cursor;
  pushAscii(
    '9 0 obj\n<< /Type /Annot /Subtype /Redact /Rect [205 674 490 690] ' +
      '/IC [0 0 0] /OverlayText (REDACTED) /Contents (Marked but forgot Apply Redactions) >>\nendobj\n'
  );

  // 10 0 obj: OpenAction JavaScript payload
  r2Offsets[10] = cursor;
  pushAscii(
    `10 0 obj\n<< /Type /Action /S /JavaScript /JS (${preset.jsPayload.replace(/[()]/g, '\\$&')}) >>\nendobj\n`
  );

  // 11 0 obj: Embedded hidden file spec
  r2Offsets[11] = cursor;
  pushAscii(
    `11 0 obj\n<< /Type /Filespec /F (${preset.attachmentName}) /UF (${preset.attachmentName}) >>\nendobj\n`
  );

  const r2Xref = cursor;
  pushAscii('xref\n1 1\n');
  pushAscii(`${String(r2Offsets[1]).padStart(10, '0')} 00000 n \n`);
  pushAscii('3 2\n');
  pushAscii(`${String(r2Offsets[3]).padStart(10, '0')} 00000 n \n`);
  pushAscii(`${String(r2Offsets[4]).padStart(10, '0')} 00000 n \n`);
  pushAscii('7 5\n');
  for (let id = 7; id <= 11; id++) {
    pushAscii(`${String(r2Offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushAscii(
    `trailer\n<< /Size 12 /Root 1 0 R /Info 6 0 R /Prev ${r1Xref} >>\nstartxref\n${r2Xref}\n%%EOF\n`
  );

  return concatBytes(chunks);
}

export { encodeRgbToJpeg, renderRedactedPageJpeg };

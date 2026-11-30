import { parseLosslessAst } from '../try/engines/jsonsafe_core.mjs';

export const MAX_EXPORT_BYTES = 2 * 1024 * 1024;
const MAX_DEPTH = 64;
const FORMATS = new Set(['csv', 'json', 'jsonl']);
const IDENTIFIERS = new Set([
  'id', 'order', 'sale_id', 'event_id', 'refund_id', 'order_id', 'transaction_id', 'charge_id',
  'charge', 'payment_intent', 'transaction', 'refund_sale_id', 'source_event_id',
]);
const PRESERVED = new Set([
  ...IDENTIFIERS, 'amount', 'amount_usd', 'amount_captured', 'amount_refunded', 'refund_amount', 'refund_amount_cents',
  'refund_amount_usd', 'price', 'price_cents', 'currency', 'amount_currency', 'listing_currency',
  'timestamp', 'sale_timestamp', 'created', 'created_at', 'updated_at', 'refunded_at',
]);
const KEYS_BY_CATEGORY = {
  email: ['email', 'e_mail', 'email_address', 'receipt_email', 'purchaser_email', 'customer_email_address'],
  name: ['name', 'full_name', 'first_name', 'last_name', 'middle_name', 'given_name', 'family_name', 'surname'],
  phone: ['phone', 'phone_number', 'telephone', 'tel', 'mobile', 'mobile_number', 'cell_phone'],
  address: [
    'address', 'address1', 'address2', 'address_1', 'address_2', 'street', 'street_address',
    'line1', 'line2', 'line_1', 'line_2', 'city', 'province', 'state', 'zip', 'zip_code',
    'postal_code', 'postcode', 'country', 'country_code', 'geo_location',
  ],
  ip: ['ip', 'ip_address', 'ipv4', 'ipv6', 'client_ip', 'user_ip'],
  card: [
    'card', 'credit_card', 'card_number', 'card_last4', 'card_last_4', 'card_exp_month', 'card_exp_year',
    'card_fingerprint', 'pan', 'cvc', 'cvv',
  ],
  credential: [
    'token', 'secret', 'api_key', 'access_token', 'refresh_token', 'access_key', 'client_secret',
    'webhook_secret', 'signing_secret', 'authorization', 'password', 'private_key', 'x_api_key',
    'api_token', 'bearer_token',
  ],
  identifier: [],
};
const FIELDS = new Map(Object.entries(KEYS_BY_CATEGORY).flatMap(([kind, keys]) => keys.map((key) => [key, kind])));
const PREFIXES = ['shipping_', 'billing_', 'customer_', 'buyer_', 'contact_', 'recipient_', 'payer_', 'cardholder_'];
const EMAIL = /(?<![\p{L}\p{N}_.!#$%&'*+\/=?^%-])[\p{L}\p{N}_.!#$%&'*+\/=?^%-]{1,64}@[\p{L}\p{N}_-]{1,63}(?:\.[\p{L}\p{N}_-]{1,63}){1,8}(?![\p{L}\p{N}_-]|\.[\p{L}\p{N}_-])/gu;
const PHONE = /(?<![A-Za-z0-9_./+-])(?:(?:\+\p{Nd}{1,3}[ .-]?)?(?:\(\p{Nd}{3}\)[ .-]?|\p{Nd}{3}[ .-])\p{Nd}{3}[ .-]\p{Nd}{4}|\+[1-9](?:[ .-]?\p{Nd}){6,14}|(?:\+86[ -]?)?1[3-9]\p{Nd}{9})(?![A-Za-z0-9_/+-]|\.\p{Nd})/gu;
const LABELED_PHONE = /((?:(?<![\p{L}\p{N}_])(?:phone|mobile|tel(?:ephone)?|cell)(?:\s+number)?|手机(?:号)?|电话)\s*[:：=#]?\s*)(\+?\p{Nd}{7,15})(?![A-Za-z0-9_/+-]|\.\p{Nd})/giu;

export class ExportInputError extends Error {}

class ExactJsonNumber {
  constructor(lexeme) { this.lexeme = lexeme; }
}

const isObject = (value) => Object.prototype.toString.call(value) === '[object Object]' && !(value instanceof ExactJsonNumber);
const keyName = (value) => value.trim().replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
  .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

function parseRules(rules) {
  if (!isObject(rules) || Object.keys(rules).some((key) => !['fields', 'preserve'].includes(key))) {
    throw new ExportInputError('Rules must be an object with fields or preserve.');
  }
  const { fields = {}, preserve = [] } = rules;
  const selector = (key) => typeof key === 'string' && /^[A-Za-z0-9_. -]{1,100}$/.test(key) && keyName(key);
  if (!isObject(fields) || Object.entries(fields).some(([key, kind]) => !selector(key) || typeof kind !== 'string' || !Object.hasOwn(KEYS_BY_CATEGORY, kind))) {
    throw new ExportInputError('Rules.fields must map field names to supported categories.');
  }
  if (!Array.isArray(preserve) || preserve.some((key) => !selector(key))) {
    throw new ExportInputError('Rules.preserve must be an array of field names.');
  }
  const mapping = new Map(Object.entries(fields).map(([key, kind]) => [keyName(key), kind]));
  const keep = new Set(preserve.map(keyName));
  if (mapping.size !== Object.keys(fields).length || [...mapping.keys()].some((key) => keep.has(key))) {
    throw new ExportInputError('Rules cannot contain duplicate or conflicting normalized selectors.');
  }
  if ([...mapping.keys()].some((key) => PRESERVED.has(key))) {
    throw new ExportInputError('Rules cannot reclassify the protected transaction fields.');
  }
  return { mapping, keep };
}

async function replaceMatches(value, pattern, makeReplacement) {
  const parts = [];
  let cursor = 0;
  for (const match of value.matchAll(pattern)) {
    parts.push(value.slice(cursor, match.index), await makeReplacement(match));
    cursor = match.index + match[0].length;
  }
  return cursor ? parts.join('') + value.slice(cursor) : value;
}

async function newSession(salt, rules) {
  if (!(salt instanceof Uint8Array) || salt.byteLength < 32) {
    throw new ExportInputError('Use a salt of at least 32 random bytes.');
  }
  if (!globalThis.crypto?.subtle) throw new ExportInputError('Open this tool over HTTPS or localhost to use Web Crypto.');
  const { mapping, keep } = parseRules(rules ?? {});
  const key = await globalThis.crypto.subtle.importKey('raw', salt, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const encoder = new TextEncoder();
  const tokens = new Map();
  const counts = new Map();
  const seenProtected = new Set();
  const preserved = (field) => PRESERVED.has(field) || keep.has(field);

  async function alias(value, kind, field) {
    let normalized = value.trim();
    if (kind === 'email') normalized = normalized.toLowerCase();
    if (kind === 'phone') normalized = normalized.replace(/[^\p{Nd}]/gu, '') || normalized;
    const keyText = kind + '\0' + normalized;
    if (!tokens.has(keyText)) {
      const signature = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(keyText));
      tokens.set(keyText, Array.from(new Uint8Array(signature, 0, 12), (byte) => byte.toString(16).padStart(2, '0')).join(''));
    }
    const token = tokens.get(keyText);
    const counterKey = field + '\0' + kind;
    counts.set(counterKey, (counts.get(counterKey) ?? 0) + 1);
    return kind === 'email' ? 'redacted-user-' + token + '@example.test' : 'redacted-' + kind + '-' + token;
  }

  async function inline(value, field) {
    const emails = await replaceMatches(value, EMAIL, ([email]) => alias(email, 'email', field));
    const phones = await replaceMatches(emails, PHONE, ([phone]) => alias(phone, 'phone', field));
    return replaceMatches(phones, LABELED_PHONE, async ([, label, phone]) => label + await alias(phone, 'phone', field));
  }

  function classify(key, value, shopifyOrderName) {
    const normalized = keyName(key);
    if (preserved(normalized)) {
      if (PRESERVED.has(normalized)) seenProtected.add(normalized);
      return { preserve: IDENTIFIERS.has(normalized) ? 'identifier' : true };
    }
    if (mapping.has(normalized)) return { kind: mapping.get(normalized), field: 'configured_field' };
    if (shopifyOrderName && normalized === 'name' && typeof value === 'string' && /^#\d{1,20}$/.test(value)) {
      return { preserve: true };
    }
    const candidates = [normalized, ...PREFIXES.filter((prefix) => normalized.startsWith(prefix)).map((prefix) => normalized.slice(prefix.length))];
    const matched = candidates.find((candidate) => FIELDS.has(candidate));
    return matched ? { kind: FIELDS.get(matched), field: normalized } : {};
  }

  async function visit(value, options = {}, depth = 0) {
    if (depth > MAX_DEPTH) throw new ExportInputError('Export nesting exceeds the supported limit.');
    const { kind, field, preserve } = options;
    if (Array.isArray(value)) {
      const output = [];
      for (const item of value) output.push(await visit(item, { kind, field }, depth + 1));
      return output;
    }
    if (isObject(value)) {
      const fields = new Map();
      for (const [originalKey, originalValue] of Object.entries(value)) {
        const outputKey = await inline(originalKey, 'object_key');
        if (fields.has(outputKey)) throw new ExportInputError('Redaction yields duplicate field names.');
        const optionsForChild = kind ? { kind, field } : classify(originalKey, originalValue, false);
        fields.set(outputKey, await visit(originalValue, optionsForChild, depth + 1));
      }
      return Object.fromEntries(fields);
    }
    if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
      throw new ExportInputError('Parsed input contains a non-finite or unsafe number. Supply the original JSON text for lossless processing.');
    }
    if (!(value instanceof ExactJsonNumber) && value !== null && !['string', 'number', 'boolean'].includes(typeof value)) {
      throw new ExportInputError('Parsed input must contain only JSON values.');
    }
    if (preserve === 'identifier' && typeof value === 'string') {
      return replaceMatches(value, EMAIL, ([email]) => alias(email, 'email', 'identifier'));
    }
    if (preserve) return value;
    const scalar = value instanceof ExactJsonNumber ? value.lexeme : value;
    if (kind && (typeof scalar === 'string' || typeof scalar === 'number') && String(scalar).trim()) {
      return alias(String(scalar), kind, field);
    }
    return typeof value === 'string' ? inline(value, 'inline_text') : value;
  }

  function summarize(format, records) {
    const fields = [...counts.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, replacements]) => {
        const [field, category] = key.split('\0');
        return { field, category, replacements };
      });
    const replacements = fields.reduce((total, field) => total + field.replacements, 0);
    return { format, records, replacements, fields, preservedFields: [...seenProtected].sort() };
  }

  return { visit, classify, inline, summarize };
}

export async function redactRecords(data, { salt, rules } = {}) {
  if (!isObject(data) && !Array.isArray(data)) throw new ExportInputError('JSON must be an object, wrapper, or array.');
  const session = await newSession(salt, rules);
  return {
    data: await session.visit(data),
    summary: session.summarize('json', Array.isArray(data) ? data.length : 1),
  };
}

function convertAst(node) {
  if (node.type === 'number') return new ExactJsonNumber(node.raw);
  if (node.type === 'array') return node.items.map(convertAst);
  if (node.type === 'object') return Object.fromEntries(node.entries.map(({ key, value }) => [key, convertAst(value)]));
  return node.type === 'null' ? null : node.value;
}

function readJson(text) {
  let inString = false;
  let depth = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString && char === '\\') {
      index += 1;
    } else if (char === '"') {
      inString = !inString;
    } else if (!inString && (char === '{' || char === '[')) {
      depth += 1;
      if (depth > MAX_DEPTH) throw new ExportInputError('Export nesting exceeds the supported limit.');
    } else if (!inString && (char === '}' || char === ']')) {
      depth -= 1;
    }
  }
  let parsed;
  try {
    // Reuse the sandbox's JSON tokenizer without inspecting nested strings or tokens.
    parsed = parseLosslessAst(text, { unescapeStrings: false, detectJwt: false });
  } catch {
    throw new ExportInputError('Invalid JSON. Check the export and try again.');
  }
  if (parsed.duplicateKeys.length) throw new ExportInputError('JSON contains duplicate object keys.');
  return convertAst(parsed.ast);
}

function writeJson(value) {
  if (value instanceof ExactJsonNumber) return value.lexeme;
  if (Array.isArray(value)) return '[' + value.map(writeJson).join(',') + ']';
  if (isObject(value)) {
    return '{' + Object.entries(value).map(([key, item]) => JSON.stringify(key) + ':' + writeJson(item)).join(',') + '}';
  }
  return JSON.stringify(value);
}

function readCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let closedQuote = false;

  function finishField() {
    row.push(field);
    field = '';
    closedQuote = false;
  }

  function finishRow() {
    if (row.length || field || closedQuote) {
      finishField();
      rows.push(row);
      row = [];
    }
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
        closedQuote = true;
      } else {
        field += char;
      }
    } else if (char === ',') {
      finishField();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      finishRow();
    } else if (char === '"' && !field && !closedQuote) {
      quoted = true;
    } else {
      if (closedQuote || char === '"') throw new ExportInputError('Invalid CSV quoting. Check the export and try again.');
      field += char;
    }
  }
  if (quoted) throw new ExportInputError('Invalid CSV quoting. Check the export and try again.');
  finishRow();
  return rows;
}

const csvField = (value) => /[,\r\n"]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;

async function redactCsv(text, session) {
  const [headers, ...rows] = readCsv(text);
  const normalized = headers?.map(keyName);
  if (!normalized || normalized.includes('') || new Set(normalized).size !== headers.length) {
    throw new ExportInputError('CSV needs nonempty, unique column names.');
  }
  const safeHeaders = [];
  for (const key of headers) safeHeaders.push(await session.inline(key, 'column_name'));
  if (new Set(safeHeaders).size !== safeHeaders.length) throw new ExportInputError('Redaction yields duplicate column names.');
  const shopifyOrderName = ['name', 'email', 'financial_status', 'id'].every((key) => normalized.includes(key));
  const output = [safeHeaders.map(csvField).join(',')];
  for (const row of rows) {
    if (row.length !== headers.length) throw new ExportInputError('CSV row width does not match the header.');
    const sanitized = [];
    for (const [index, value] of row.entries()) {
      sanitized.push(await session.visit(value, session.classify(headers[index], value, shopifyOrderName)));
    }
    output.push(sanitized.map(csvField).join(','));
  }
  return { text: output.join('\r\n') + '\r\n', summary: session.summarize('csv', rows.length) };
}

export async function redactExport(source, { format, salt, rules } = {}) {
  if (typeof source !== 'string' || source.length > MAX_EXPORT_BYTES || new TextEncoder().encode(source).length > MAX_EXPORT_BYTES) {
    throw new ExportInputError('Upload or paste an export up to 2 MiB.');
  }
  if (!FORMATS.has(format)) throw new ExportInputError('Choose CSV, JSON, or JSONL.');
  const text = source.replace(/^\ufeff/, '');
  const session = await newSession(salt, rules);

  if (format === 'csv') return redactCsv(text, session);
  if (format === 'json') {
    const data = readJson(text);
    if (!isObject(data) && !Array.isArray(data)) throw new ExportInputError('JSON must be an object, wrapper, or array.');
    const output = writeJson(await session.visit(data)) + '\n';
    return { text: output, summary: session.summarize(format, Array.isArray(data) ? data.length : 1) };
  }

  const records = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const record = readJson(line);
    if (!isObject(record)) throw new ExportInputError('Every JSONL record must be an object.');
    records.push(writeJson(await session.visit(record)));
  }
  return { text: records.length ? records.join('\n') + '\n' : '', summary: session.summarize(format, records.length) };
}

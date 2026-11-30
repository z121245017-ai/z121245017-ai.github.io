import { parseLosslessAst } from '../try/engines/jsonsafe_core.mjs';

export const MAX_EXPORT_BYTES = 2 * 1024 * 1024;
const MAX_DEPTH = 64;
const COMPARISONS = ['amount', 'currency', 'refund'];
const FIELDS = ['id', ...COMPARISONS];
const FORMATS = new Set(['auto', 'csv', 'json', 'jsonl']);
const AMOUNT_FORMATS = new Set(['auto', 'dot_decimal', 'comma_decimal']);
const SINGLE_CURRENCY_SYMBOLS = new Map([['€', 'EUR'], ['₹', 'INR']]);
const AMOUNT_BASES = new Map([
  ['gross', 'gross'], ['grossamount', 'gross'],
  ['net', 'net'], ['netamount', 'net'],
  ['fee', 'fee'], ['fees', 'fee'], ['feeamount', 'fee'],
]);
const PROFILE_LABELS = {
  stripe_balance: 'Stripe Balance Transactions',
  shopify_orders: 'Shopify Orders',
  paypal_activity: 'PayPal Activity Download',
  woocommerce_orders: 'WooCommerce Orders',
  bank_activity: 'QuickBooks / Xero-style bank activity',
};
const WRAPPER_KEYS = new Set(['rows', 'records', 'data', 'orders', 'sales', 'payments', 'transactions', 'results', 'items']);
const REFUND_STATUSES = new Map([
  ['true', 'refunded'], ['1', 'refunded'], ['refunded', 'refunded'], ['fully_refunded', 'refunded'],
  ['partially_refunded', 'partially_refunded'], ['partial_refund', 'partially_refunded'],
  ['false', 'not_refunded'], ['0', 'not_refunded'], ['not_refunded', 'not_refunded'],
  ['unrefunded', 'not_refunded'], ['paid', 'not_refunded'], ['succeeded', 'not_refunded'],
  ['captured', 'not_refunded'], ['settled', 'not_refunded'], ['completed', 'not_refunded'],
]);

export class ExportInputError extends Error {}

function parseCsv(text) {
  const records = [];
  let fields = [];
  let field = '';
  let line = 1;
  let startLine = 1;
  let mode = 'field';

  function finishField() {
    fields.push(field);
    field = '';
    mode = 'field';
  }

  function finishRecord() {
    if (fields.length || field || mode === 'after-quote') {
      finishField();
      records.push({ row: startLine, fields });
      fields = [];
    }
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const newline = char === '\n' || char === '\r';
    const crlf = char === '\r' && text[index + 1] === '\n';
    if (mode === 'quoted') {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        mode = 'after-quote';
      } else {
        field += crlf ? '\r\n' : char;
        if (newline) line += 1;
        if (crlf) index += 1;
      }
    } else if (char === ',') {
      finishField();
    } else if (newline) {
      finishRecord();
      line += 1;
      startLine = line;
      if (crlf) index += 1;
    } else if (mode === 'after-quote') {
      throw new ExportInputError('Unexpected character after a quoted CSV field on line ' + line + '.');
    } else if (char === '"') {
      if (field) throw new ExportInputError('Unexpected quote in a CSV field on line ' + line + '.');
      mode = 'quoted';
    } else {
      field += char;
    }
  }
  if (mode === 'quoted') throw new ExportInputError('Unterminated quoted CSV field starting in record on line ' + startLine + '.');
  finishRecord();
  if (!records.length) return { rows: [], columns: [] };
  const columns = records.shift().fields;
  const comparableColumns = columns.map((column) => column.trim().toLowerCase());
  if (comparableColumns.includes('') || new Set(comparableColumns).size !== columns.length) {
    throw new ExportInputError('CSV column names must be nonempty and unique.');
  }
  const rows = records.map(({ row, fields: values }) => {
    if (values.length > columns.length) throw new ExportInputError('CSV row ' + row + ' has more fields than the header.');
    const cells = new Map(values.map((value, index) => [columns[index], value]));
    return { row, cells };
  });
  return { rows, columns };
}

function parseJsonAst(text) {
  let inString = false;
  let depth = 0;
  // Bound recursion before the lossless tokenizer traverses the text.
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString && char === '\\') index += 1;
    else if (char === '"') inString = !inString;
    else if (!inString && (char === '[' || char === '{')) {
      depth += 1;
      if (depth > MAX_DEPTH) throw new ExportInputError('JSON nesting exceeds the supported limit.');
    } else if (!inString && (char === ']' || char === '}')) {
      depth -= 1;
    }
  }
  let parsed;
  try {
    parsed = parseLosslessAst(text, { unescapeStrings: false, detectJwt: false });
  } catch {
    throw new SyntaxError('Invalid JSON.');
  }
  if (parsed.duplicateKeys.length) throw new ExportInputError('JSON contains duplicate object keys.');
  return parsed.ast;
}

function flattenObject(node, cells, prefix = null) {
  for (const { key, value } of node.entries) {
    const escaped = key.replace(/\\/g, '\\\\').replace(/\./g, '\\.');
    const path = prefix === null ? escaped : prefix + '.' + escaped;
    if (value.type === 'object') flattenObject(value, cells, path);
    else if (value.type === 'number') cells.set(path, value.raw);
    else if (value.type === 'array' || value.type === 'null') cells.set(path, null);
    else cells.set(path, value.value);
  }
}

function parseJsonRecords(records) {
  const columns = new Set();
  const rows = records.map(({ node, row }) => {
    if (node.type !== 'object') throw new ExportInputError('JSON export row ' + row + ' must be an object.');
    const cells = new Map();
    flattenObject(node, cells);
    for (const column of cells.keys()) {
      if (column) columns.add(column);
    }
    return { row, cells };
  });
  return { rows, columns: [...columns] };
}

function parseJsonDocument(node) {
  let records = [node];
  if (node.type === 'array') records = node.items;
  if (node.type === 'object') {
    const arrays = node.entries.filter(({ value }) => value.type === 'array');
    const wrapper = arrays.find(({ key }) => WRAPPER_KEYS.has(key));
    if (wrapper) {
      if (arrays.length > 1) throw new ExportInputError('JSON has multiple possible record arrays. Supply just the requested array.');
      records = wrapper.value.items;
    }
  }
  return parseJsonRecords(records.map((record, index) => ({ node: record, row: index + 1 })));
}

function parseJsonLines(text) {
  const records = [];
  for (const [index, line] of text.split(/\r\n|\r|\n/).entries()) {
    if (!line.trim()) continue;
    let node;
    try {
      node = parseJsonAst(line);
    } catch (error) {
      throw new ExportInputError('JSONL line ' + (index + 1) + ': ' + error.message);
    }
    records.push({ node, row: index + 1 });
  }
  return parseJsonRecords(records);
}

export function parseExport(text, format = 'auto') {
  if (typeof text !== 'string') throw new ExportInputError('Export content must be text.');
  if (!FORMATS.has(format)) throw new ExportInputError('Choose CSV, JSON, JSONL, or Auto.');
  if (text.length > MAX_EXPORT_BYTES || new TextEncoder().encode(text).length > MAX_EXPORT_BYTES) {
    throw new ExportInputError('Each export must be 2 MiB or smaller.');
  }
  const content = text.replace(/^\uFEFF/, '');
  const first = content.trimStart()[0];
  if (!first) return { rows: [], columns: [], format: format === 'auto' ? 'csv' : format };
  if (format === 'csv' || (format === 'auto' && first !== '{' && first !== '[')) {
    return { ...parseCsv(content), format: 'csv' };
  }
  if (format === 'jsonl') return { ...parseJsonLines(content), format: 'jsonl' };
  let document;
  try {
    document = parseJsonAst(content);
  } catch (error) {
    if (error instanceof ExportInputError) throw error;
    if (format === 'auto' && first === '{' && /[\r\n]/.test(content)) {
      return { ...parseJsonLines(content), format: 'jsonl' };
    }
    throw new ExportInputError('Invalid JSON. Check the export and try again.');
  }
  return { ...parseJsonDocument(document), format: 'json' };
}

function headerKey(column) {
  return column.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function detectHeaderProfile(input) {
  if (input.format !== 'csv') return { status: 'unknown' };
  const byKey = new Map();
  for (const column of input.columns) {
    const key = headerKey(column);
    if (!key) continue;
    const variants = byKey.get(key);
    if (variants) variants.push(column);
    else byKey.set(key, [column]);
  }
  const has = (...keys) => keys.every((key) => byKey.has(key));
  const any = (...keys) => keys.some((key) => byKey.has(key));
  const pick = (...keys) => {
    const found = keys.flatMap((key) => byKey.get(key) ?? []);
    return found.length === 1 ? found[0] : null;
  };
  const matches = [];
  const stripeItemized = has('balancetransactionid', 'gross', 'fee', 'net', 'currency', 'reportingcategory');
  const stripeDashboard = any('id', 'source') && has('amount', 'fee', 'net', 'currency', 'type', 'createdutc');
  if (stripeItemized || stripeDashboard) matches.push('stripe_balance');
  if (has('name', 'currency', 'financialstatus', 'createdat') && any('total', 'subtotal')) matches.push('shopify_orders');
  if (has('transactionid', 'gross', 'fee', 'net', 'currency', 'status', 'type')) matches.push('paypal_activity');
  if (any('orderid', 'ordernumber') && any('ordertotal', 'total') && any('ordercurrency', 'currency') &&
      has('orderdate', 'status')) matches.push('woocommerce_orders');
  const bankAmount = has('amount');
  const bankSplit = has('debit', 'credit');
  if (!matches.length && has('date') && any('description', 'name', 'payee') && (bankAmount || bankSplit)) {
    matches.push('bank_activity');
  }
  if (!matches.length) return { status: 'unknown' };
  const id = matches[0];
  const competing = matches.length > 1 || [...byKey.values()].some((columns) => columns.length > 1) ||
    (id === 'stripe_balance' && (has('gross', 'amount') || has('balancetransactionid', 'id'))) ||
    (id === 'woocommerce_orders' && (has('ordertotal', 'total') || has('ordercurrency', 'currency'))) ||
    (id === 'bank_activity' && bankAmount && bankSplit);
  if (competing) return { status: 'ambiguous', candidates: matches };
  const notes = ['Verify that both exports use the same type of ID.'];
  const suggestions = { id: null, amount: null, currency: pick('currency'), refund: null };
  let columns;
  if (id === 'stripe_balance') {
    suggestions.id = pick('balancetransactionid', 'id');
    suggestions.amount = pick('gross', 'amount');
    columns = { fee: pick('fee'), net: pick('net'), status: pick('type') ?? pick('reportingcategory'), reference: pick('sourceid', 'source') };
    notes.push('Source identifies a related object. Select a balance transaction ID for matching.');
  } else if (id === 'shopify_orders') {
    suggestions.id = pick('name');
    suggestions.amount = pick('total');
    suggestions.refund = pick('financialstatus');
    columns = { status: suggestions.refund, subtotal: pick('subtotal'), refundedAmount: pick('refundedamount') };
    notes.push('Prepare one complete row per order before comparing an export with extra line items.');
  } else if (id === 'paypal_activity') {
    suggestions.id = pick('transactionid');
    suggestions.amount = pick('gross');
    columns = { fee: pick('fee'), net: pick('net'), status: pick('status'), reference: pick('referencetxnid') };
    notes.push('Confirm order refund state separately from Activity Status and Type.');
  } else if (id === 'woocommerce_orders') {
    suggestions.id = pick('orderid') ?? pick('ordernumber');
    suggestions.amount = pick('ordertotal', 'total');
    suggestions.currency = pick('ordercurrency', 'currency');
    columns = { status: pick('status'), reference: has('orderid') ? pick('ordernumber') : null };
    notes.push('Confirm payment refund state separately from Order Status.');
  } else {
    suggestions.id = pick('transactionid');
    suggestions.amount = pick('amount');
    columns = { debit: pick('debit'), credit: pick('credit') };
    notes.push('Confirm the basis of Amount. Convert Debit and Credit to a signed amount with your account convention.');
  }
  return {
    status: 'detected', id, label: PROFILE_LABELS[id], suggestions,
    columns: Object.fromEntries(Object.entries(columns).filter(([, column]) => column !== null)),
    notes,
  };
}

function describeHeaderProfiles(source, table, sourceMapping, tableMapping) {
  const sourceProfile = detectHeaderProfile(source);
  const tableProfile = detectHeaderProfile(table);
  if (sourceProfile.status === 'unknown' && tableProfile.status === 'unknown') return null;
  return {
    source: { ...sourceProfile, used: sourceMapping.fields },
    table: { ...tableProfile, used: tableMapping.fields },
  };
}

function decimalFromText(text, unitScale = 0) {
  const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d{1,3}))?$/.exec(text);
  if (!match) return null;
  const [, sign, whole = '', fraction, leadingFraction, scientificExponent = '0'] = match;
  const decimals = fraction ?? leadingFraction ?? '';
  const digits = whole + decimals;
  const exponent = Number(scientificExponent);
  if (digits.length > 256 || Math.abs(exponent) > 128) return null;
  return { coefficient: BigInt(sign + digits), scale: decimals.length + unitScale - exponent };
}

function decimalToText({ coefficient, scale }) {
  if (coefficient === 0n) return '0';
  const negative = coefficient < 0n;
  let digits = (negative ? -coefficient : coefficient).toString();
  if (scale <= 0) return (negative ? '-' : '') + digits + '0'.repeat(-scale);
  digits = digits.padStart(scale + 1, '0');
  const fraction = digits.slice(-scale).replace(/0+$/, '');
  return (negative ? '-' : '') + digits.slice(0, -scale) + (fraction ? '.' + fraction : '');
}

function addDecimals(first, second) {
  const scale = Math.max(first.scale, second.scale);
  return {
    scale,
    coefficient: first.coefficient * 10n ** BigInt(scale - first.scale)
      + second.coefficient * 10n ** BigInt(scale - second.scale),
  };
}

function decimalEntry(text, format) {
  if (format === 'comma_decimal') {
    if (/^\d+(?:[eE][+-]?\d{1,3})?$/.test(text)) return text;
    if (/^(?:\d+(?:,\d+)?|,\d+|\d{1,3}(?:\.\d{3})+(?:,\d+)?)$/.test(text)) {
      return text.replaceAll('.', '').replace(',', '.');
    }
    return null;
  }
  if (!text.includes(',')) return text;
  if (!/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(text)) return null;
  // One comma and no dot could be the decimal separator. Only remove it
  // when the caller explicitly selects dot decimals.
  if (format === 'auto' && !text.includes('.') && text.indexOf(',') === text.lastIndexOf(',')) return null;
  return text.replaceAll(',', '');
}

function normalizeAmount(value, { scale, amountFormat }, currency) {
  if (typeof value !== 'string') return null;
  let text = value.trim();
  const accounting = text.startsWith('(') && text.endsWith(')');
  if (accounting) text = text.slice(1, -1).trim();
  let sign = '';
  if (/^[+-]/.test(text)) {
    if (accounting) return null;
    sign = text[0];
    text = text.slice(1).trimStart();
  }
  const prefix = /^(?:([A-Za-z]{3})\s+|([$€£¥₹₩])\s*)/.exec(text);
  const suffix = prefix ? null : /(?:\s+([A-Za-z]{3})|\s*([$€£¥₹₩]))$/.exec(text);
  const marker = prefix ?? suffix;
  const code = marker?.[1]?.toUpperCase() ?? SINGLE_CURRENCY_SYMBOLS.get(marker?.[2]);
  if (code && currency && code !== currency) return null;
  if (prefix) text = text.slice(prefix[0].length);
  if (suffix) text = text.slice(0, -suffix[0].length);
  if (prefix && /^[+-]/.test(text)) {
    if (sign || accounting) return null;
    sign = text[0];
    text = text.slice(1).trimStart();
  }
  // Any sign still inside the token is invalid except an exponent sign.
  if (/^[+-]/.test(text)) return null;
  const valueText = decimalEntry(text, amountFormat);
  return valueText === null ? null : decimalFromText((accounting ? '-' : sign) + valueText, scale);
}

function normalize(value, field) {
  if (value === null || value === undefined) return null;
  if (field === 'id') {
    return typeof value === 'string' && value.trim() && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : null;
  }
  if (field === 'currency') {
    const currency = typeof value === 'string' ? value.trim().toUpperCase() : '';
    return /^[A-Z][A-Z0-9]{2,7}$/.test(currency) ? currency : null;
  }
  const status = String(value).trim().toLowerCase().replace(/[\s-]+/g, '_');
  return REFUND_STATUSES.get(status) ?? null;
}

function readMapping(mapping) {
  const scale = mapping?.amount_scale ?? 0;
  if (!Number.isInteger(scale) || scale < 0 || scale > 18) {
    throw new ExportInputError('Amount scale must be a whole number from 0 through 18.');
  }
  const fields = Object.fromEntries(FIELDS.map((field) => {
    const column = mapping?.[field];
    return [field, column === '' ? null : column ?? null];
  }));
  if (Object.values(fields).some((value) => value !== null && (typeof value !== 'string' || !value))) {
    throw new ExportInputError('Mapped columns must be nonempty column names or null.');
  }
  const amountFormat = mapping?.amount_format ?? 'auto';
  if (!AMOUNT_FORMATS.has(amountFormat)) {
    throw new ExportInputError('Choose auto, dot_decimal, or comma_decimal for the amount format.');
  }
  return { fields, scale, amountFormat };
}

function collectRecords(input, mapping, side, issues) {
  const groups = new Map();
  const unavailable = new Set();
  const badFields = new Set();
  const existingColumns = new Set(input.columns);
  const amounts = new WeakMap();
  for (const field of FIELDS) {
    const column = mapping.fields[field];
    if (column !== null && input.columns.length && !existingColumns.has(column)) {
      unavailable.add(field);
      badFields.add(field);
      issues.push({ side, row: null, field, id: null, reason: 'Mapped column is absent from the export.' });
    }
  }
  for (const { row, cells } of input.rows) {
    const record = { row };
    const currency = normalize(cells.get(mapping.fields.currency), 'currency');
    for (const field of FIELDS) {
      const column = mapping.fields[field];
      const raw = column === null ? null : cells.get(column);
      const value = field === 'amount' ? normalizeAmount(raw, mapping, currency) : normalize(raw, field);
      record[field] = field === 'amount' && value !== null ? decimalToText(value) : value;
      if (field === 'amount' && value !== null) amounts.set(record, value);
      if (column !== null && value === null && !unavailable.has(field)) {
        badFields.add(field);
        const missing = raw === undefined || raw === null || (typeof raw === 'string' && !raw.trim());
        issues.push({ side, row, field, id: record.id, reason: missing ? 'Mapped value is missing.' : 'Mapped value is invalid.' });
      }
    }
    if (record.id !== null) {
      if (!groups.has(record.id)) groups.set(record.id, []);
      groups.get(record.id).push(record);
    }
  }
  return { groups, badFields, amounts };
}

function summarizeAmounts(records, amounts) {
  const totals = new Map();
  for (const record of records) {
    if (record.currency === null || !amounts.has(record)) continue;
    const amount = amounts.get(record);
    const previous = totals.get(record.currency);
    totals.set(record.currency, previous ? addDecimals(previous, amount) : amount);
  }
  return [...totals.keys()].sort().map((currency) => ({ currency, amount: decimalToText(totals.get(currency)) }));
}

function amountBasis(column, format) {
  const leaf = format === 'csv' ? column : column.replace(/\\[\\.]/g, '_').split('.').at(-1);
  const label = leaf.toLowerCase().replace(/[^a-z0-9]/g, '');
  return AMOUNT_BASES.get(label) ?? 'unspecified';
}

function feeMatches(input, mapping, basis, otherBasis, side, drift) {
  const opposite = { gross: 'net', net: 'gross' }[basis];
  if (!opposite || (otherBasis !== opposite && otherBasis !== 'unspecified')) return [];
  const columns = {};
  for (const name of ['gross', 'fee', 'net']) {
    const candidates = input.columns.filter((column) => amountBasis(column, input.format) === name);
    if (candidates.length !== 1) return [];
    [columns[name]] = candidates;
  }
  if (columns[basis] !== mapping.fields.amount) return [];
  const cellsByRow = new Map(input.rows.map(({ row, cells }) => [row, cells]));
  const matches = [];
  for (const { id, source, table, fields } of drift) {
    if (!fields.includes('amount') || !source.currency || source.currency !== table.currency) continue;
    const own = side === 'source' ? source : table;
    const other = side === 'source' ? table : source;
    const cells = cellsByRow.get(own.row);
    const gross = normalizeAmount(cells.get(columns.gross), mapping, own.currency);
    const fee = normalizeAmount(cells.get(columns.fee), mapping, own.currency);
    const net = normalizeAmount(cells.get(columns.net), mapping, own.currency);
    if (!gross || !fee || !net || decimalToText(addDecimals(gross, fee)) !== decimalToText(net)) continue;
    if (other.amount !== decimalToText(opposite === 'gross' ? gross : net)) continue;
    matches.push({ id, sourceRow: source.row, tableRow: table.row, side });
  }
  return matches;
}

function compareAmountBases(source, table, sourceMapping, tableMapping, drift) {
  if (!sourceMapping.fields.amount || !tableMapping.fields.amount) return null;
  const sourceBasis = amountBasis(sourceMapping.fields.amount, source.format);
  const tableBasis = amountBasis(tableMapping.fields.amount, table.format);
  if (sourceBasis === tableBasis) return null;
  return {
    source: sourceBasis,
    table: tableBasis,
    feeMatches: [
      ...feeMatches(source, sourceMapping, sourceBasis, tableBasis, 'source', drift),
      ...feeMatches(table, tableMapping, tableBasis, sourceBasis, 'table', drift),
    ],
  };
}

export function reconcile(source, table, mapping) {
  const sourceMapping = readMapping(mapping?.source);
  const tableMapping = readMapping(mapping?.table);
  if ((sourceMapping.amountFormat !== 'auto' && source.format !== 'csv') ||
      (tableMapping.amountFormat !== 'auto' && table.format !== 'csv')) {
    throw new ExportInputError('Explicit amount separator formats apply only to CSV exports.');
  }
  const issues = [];
  const from = collectRecords(source, sourceMapping, 'source', issues);
  const to = collectRecords(table, tableMapping, 'table', issues);
  const dimensions = {};
  for (const field of FIELDS) {
    const mapped = sourceMapping.fields[field] !== null && tableMapping.fields[field] !== null;
    let status = 'COMPARED';
    if (!mapped) status = 'NOT_COMPARED';
    else if (from.badFields.has(field) || to.badFields.has(field)) status = 'BLOCKED';
    dimensions[field] = status;
  }
  if (dimensions.id === 'NOT_COMPARED') {
    dimensions.id = 'BLOCKED';
    for (const [side, config] of [['source', sourceMapping], ['table', tableMapping]]) {
      if (config.fields.id === null) {
        issues.push({ side, row: null, field: 'id', id: null, reason: 'An order ID mapping is required.' });
      }
    }
  }

  const missing = [];
  const duplicate = [];
  const drift = [];
  const orphan = [];
  const extraRows = [];
  const canMatch = sourceMapping.fields.id !== null && tableMapping.fields.id !== null;
  if (canMatch) {
    for (const [id, rows] of from.groups) {
      if (rows.length > 1) {
        dimensions.id = 'BLOCKED';
        for (const { row } of rows) {
          issues.push({ side: 'source', row, field: 'id', id, reason: 'Source order ID is duplicated.' });
        }
      } else if (!to.groups.has(id) && !to.badFields.has('id')) {
        missing.push(rows[0]);
      }
    }
    for (const [id, rows] of to.groups) {
      if (rows.length > 1) {
        const extras = rows.slice(1);
        duplicate.push({ id, rows, extraAmounts: summarizeAmounts(extras, to.amounts) });
        for (const record of extras) extraRows.push(record);
      }
      const sourceRows = from.groups.get(id) ?? [];
      if (!sourceRows.length && !from.badFields.has('id')) {
        for (const record of rows) orphan.push(record);
      }
      if (sourceRows.length !== 1) continue;
      const sourceRecord = sourceRows[0];
      for (const tableRecord of rows) {
        const fields = COMPARISONS.filter((field) => sourceRecord[field] !== null && tableRecord[field] !== null
          && sourceRecord[field] !== tableRecord[field]);
        if (fields.length) drift.push({ id, source: sourceRecord, table: tableRecord, fields });
      }
    }
  }

  let status = 'COMPARED';
  if (dimensions.id === 'BLOCKED') status = 'BLOCKED';
  else if (COMPARISONS.some((field) => dimensions[field] !== 'COMPARED')) status = 'PARTIAL';
  const basis = compareAmountBases(source, table, sourceMapping, tableMapping, drift);
  const headerProfiles = describeHeaderProfiles(source, table, sourceMapping, tableMapping);
  return {
    status,
    dimensions,
    buckets: {
      MISSING_IN_TABLE: missing,
      DUPLICATE_IN_TABLE: duplicate,
      VALUE_OR_REFUND_DRIFT: drift,
      ORPHAN_IN_TABLE: orphan,
    },
    issues,
    totals: {
      missing: summarizeAmounts(missing, from.amounts),
      duplicate: summarizeAmounts(extraRows, to.amounts),
      orphan: summarizeAmounts(orphan, to.amounts),
    },
    ...(basis ? { amountBasis: basis } : {}),
    ...(headerProfiles ? { headerProfiles } : {}),
  };
}

function csvField(value) {
  return /[",\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
}

export function buildBackfillCsv(result) {
  const rows = result.buckets.MISSING_IN_TABLE.map(({ id, amount, currency, refund }) => {
    const safeId = /^[\s\uFEFF]*[=+@\-＝＋＠－]/u.test(id) ? "'" + id : id;
    return [safeId, amount ?? '', currency ?? '', refund ?? ''].map(csvField).join(',');
  });
  return ['order_id,amount,currency,refund_status', ...rows].join('\r\n') + '\r\n';
}

function markdownText(value) {
  if (value === null) return '—';
  const visible = String(value).replace(/[\r\n\t]/g, ' ');
  const clipped = visible.length > 120 ? visible.slice(0, 119) + '…' : visible;
  return clipped.replace(/[\\&<>\x60*_{}[\]()#+.!|~:=-]/g, (char) => '&#' + char.charCodeAt(0) + ';');
}

export function renderMarkdown(result) {
  const { status, dimensions, buckets, issues, totals } = result;
  const evidence = ({ row, amount, currency, refund }) =>
    'row ' + row + ', ' + (amount ?? '—') + ' ' + (currency ?? '—') + ', ' + markdownText(refund);
  const totalText = (records) => records.length
    ? records.map(({ currency, amount }) => currency + ' ' + amount).join(', ')
    : 'no known amount/currency pairs';
  const lines = [
    '# Source-to-Table Reconciliation',
    '',
    '**Comparison status:** ' + status,
    '',
    '| Dimension | Evidence |',
    '| --- | --- |',
    ...FIELDS.map((field) => '| ' + field + ' | ' + dimensions[field] + ' |'),
    '',
    '| Finding | Count | Known totals by currency |',
    '| --- | ---: | --- |',
    '| Missing in table | ' + buckets.MISSING_IN_TABLE.length + ' | ' + totalText(totals.missing) + ' |',
    '| Duplicate groups in table | ' + buckets.DUPLICATE_IN_TABLE.length + ' | ' + totalText(totals.duplicate) + ' |',
    '| Value or refund drift | ' + buckets.VALUE_OR_REFUND_DRIFT.length + ' | — |',
    '| Orphan rows in table | ' + buckets.ORPHAN_IN_TABLE.length + ' | ' + totalText(totals.orphan) + ' |',
    '',
    'Duplicate totals count rows after the first occurrence within each ID. Amounts without currency evidence do not enter totals.',
  ];
  if (result.headerProfiles) {
    lines.push('', '## CSV header profiles', '');
    for (const side of ['source', 'table']) {
      const profile = result.headerProfiles[side];
      const label = side === 'source' ? 'Source A' : 'Destination B';
      const detail = profile.status === 'detected' ? profile.label : profile.status === 'ambiguous'
        ? 'Ambiguous (' + profile.candidates.map((id) => PROFILE_LABELS[id]).join(', ') + ')' : 'No profile detected';
      const fieldList = (fields) => Object.entries(fields).map(([key, column]) => key + ' → ' + markdownText(column)).join(', ');
      lines.push('- ' + label + ' · ' + detail + '. Used: ' + fieldList(profile.used) + '.');
      if (profile.status === 'detected') {
        lines.push('  - Suggested: ' + fieldList(profile.suggestions) + '.');
        if (Object.keys(profile.columns).length) lines.push('  - Related columns: ' + fieldList(profile.columns) + '.');
        for (const note of profile.notes) lines.push('  - ' + note);
      }
    }
  }
  if (result.amountBasis) {
    const { source, table, feeMatches: matches } = result.amountBasis;
    lines.push('', '## Amount basis check', '',
      'Source: ' + source + '. Destination: ' + table + '. Verify that both columns use the same basis before correcting any rows.');
    for (const match of matches.slice(0, 4)) {
      lines.push('- ' + markdownText(match.id) + ' (source row ' + match.sourceRow + ', destination row ' + match.tableRow +
        '): consistent with ' + match.side + ' Gross + signed Fee = Net. The amount drift remains reported.');
    }
    if (matches.length > 4) lines.push('- ' + (matches.length - 4) + ' more fee matches in the local results.');
  }
  function findings(label, items, describe) {
    if (!items.length) return;
    lines.push('', '## ' + label, '', ...items.slice(0, 4).map((item) => '- ' + describe(item)));
    if (items.length > 4) lines.push('- ' + (items.length - 4) + ' more in the local results.');
  }
  findings('Missing in table', buckets.MISSING_IN_TABLE, (record) => markdownText(record.id) + ' (' + evidence(record) + ')');
  findings('Duplicate groups', buckets.DUPLICATE_IN_TABLE, ({ id, rows, extraAmounts }) =>
    markdownText(id) + ' (table rows ' + rows.slice(0, 12).map(({ row }) => row).join(', ') +
      (rows.length > 12 ? ', …' : '') + '; extra amounts: ' + totalText(extraAmounts) + ')');
  findings('Value or refund drift', buckets.VALUE_OR_REFUND_DRIFT, ({ id, source, table, fields }) =>
    markdownText(id) + ' (' + fields.join(', ') + '): source ' + evidence(source) + ' → table ' + evidence(table));
  findings('Orphan rows', buckets.ORPHAN_IN_TABLE, (record) => markdownText(record.id) + ' (' + evidence(record) + ')');
  findings('Evidence issues', issues, ({ side, row, field, id, reason }) =>
    side + (row === null ? '' : ' row ' + row) + ', ' + field +
      (id === null ? '' : ', ' + markdownText(id)) + ': ' + reason);
  return lines.join('\n') + '\n';
}

export const PRESETS = {
  shopify: {
    sourceFormat: 'csv',
    tableFormat: 'csv',
    sourceText: 'Name,Total,Currency,Financial Status\nSYN-SH-01,22.30,USD,paid\nSYN-SH-02,17.15,USD,refunded\nSYN-SH-03,9.99,USD,paid\nSYN-SH-04,8.40,EUR,paid\n',
    tableText: 'Order ID,Amount,Currency,Refund status\nSYN-SH-01,22.30,USD,false\nSYN-SH-01,22.30,USD,false\nSYN-SH-02,17.15,USD,false\nSYN-SH-99,11,USD,false\n',
    mapping: {
      source: { id: 'Name', amount: 'Total', currency: 'Currency', refund: 'Financial Status', amount_scale: 0 },
      table: { id: 'Order ID', amount: 'Amount', currency: 'Currency', refund: 'Refund status', amount_scale: 0 },
    },
  },
  stripe: {
    sourceFormat: 'jsonl',
    tableFormat: 'csv',
    sourceText: [
      '{"id":"SYN-ST-01","amount":1990,"currency":"usd","refunded":false}',
      '{"id":"SYN-ST-02","amount":4145,"currency":"usd","refunded":false}',
      '{"id":"SYN-ST-03","amount":9007199254740993,"currency":"eur","refunded":false}',
    ].join('\n'),
    tableText: 'Reference,Total,Currency,Refunded\nSYN-ST-01,19.90,USD,false\nSYN-ST-01,19.90,USD,false\nSYN-ST-02,41.46,USD,false\n',
    mapping: {
      source: { id: 'id', amount: 'amount', currency: 'currency', refund: 'refunded', amount_scale: 2 },
      table: { id: 'Reference', amount: 'Total', currency: 'Currency', refund: 'Refunded', amount_scale: 0 },
    },
  },
  gumroad: {
    sourceFormat: 'json',
    tableFormat: 'json',
    sourceText: '{"sales":[{"sale_id":"SYN-GR-01","price_cents":2300,"settlement_currency":"USD","listing_currency":"GBP","refunded":false},{"sale_id":"SYN-GR-02","price_cents":650,"settlement_currency":"USD","listing_currency":"GBP","refunded":true},{"sale_id":"SYN-GR-03","price_cents":1200,"settlement_currency":"USD","listing_currency":"GBP","refunded":false}]}',
    tableText: '{"records":[{"fields":{"Sale ID":"SYN-GR-01","Amount":"23.00","Currency":"GBP","Refunded":false}},{"fields":{"Sale ID":"SYN-GR-02","Amount":"6.50","Currency":"USD","Refunded":false}}]}',
    mapping: {
      source: { id: 'sale_id', amount: 'price_cents', currency: 'settlement_currency', refund: 'refunded', amount_scale: 2 },
      table: { id: 'fields.Sale ID', amount: 'fields.Amount', currency: 'fields.Currency', refund: 'fields.Refunded', amount_scale: 0 },
    },
  },
  paypal: {
    sourceFormat: 'csv',
    tableFormat: 'csv',
    sourceText: '\uFEFFTransaction ID,Gross,Fee,Net,Currency,Refunded\nSYN-PP-01,"$1,234.56",($34.56),"USD 1,200.00",USD,false\nSYN-PP-02,($29.00),$0.00,($29.00),USD,true\nSYN-PP-03,USD 45.00,$0.00,$45.00,USD,false\n',
    tableText: 'Transaction ID,Amount,Currency,Refunded\nSYN-PP-01,"1,200.00 USD",USD,false\nSYN-PP-02,(29.00),USD,true\n',
    mapping: {
      source: { id: 'Transaction ID', amount: 'Gross', currency: 'Currency', refund: 'Refunded', amount_scale: 0 },
      table: { id: 'Transaction ID', amount: 'Amount', currency: 'Currency', refund: 'Refunded', amount_scale: 0 },
    },
  },
};

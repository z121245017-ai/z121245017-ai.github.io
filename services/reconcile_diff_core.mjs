import { parseLosslessAst } from '../try/engines/jsonsafe_core.mjs';

export const MAX_EXPORT_BYTES = 2 * 1024 * 1024;
const MAX_DEPTH = 64;
const COMPARISONS = ['amount', 'currency', 'refund'];
const FIELDS = ['id', ...COMPARISONS];
const FORMATS = new Set(['auto', 'csv', 'json', 'jsonl']);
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
  if (!first) return { rows: [], columns: [] };
  if (format === 'csv' || (format === 'auto' && first !== '{' && first !== '[')) return parseCsv(content);
  if (format === 'jsonl') return parseJsonLines(content);
  let document;
  try {
    document = parseJsonAst(content);
  } catch (error) {
    if (error instanceof ExportInputError) throw error;
    if (format === 'auto' && first === '{' && /[\r\n]/.test(content)) return parseJsonLines(content);
    throw new ExportInputError('Invalid JSON. Check the export and try again.');
  }
  return parseJsonDocument(document);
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

function normalize(value, field, scale) {
  if (value === null || value === undefined) return null;
  if (field === 'id') {
    return typeof value === 'string' && value.trim() && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : null;
  }
  if (field === 'amount') return typeof value === 'string' ? decimalFromText(value.trim(), scale) : null;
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
  return { fields, scale };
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
    for (const field of FIELDS) {
      const column = mapping.fields[field];
      const raw = column === null ? null : cells.get(column);
      const value = normalize(raw, field, mapping.scale);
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

export function reconcile(source, table, mapping) {
  const sourceMapping = readMapping(mapping?.source);
  const tableMapping = readMapping(mapping?.table);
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
};

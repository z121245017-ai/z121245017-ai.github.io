const sale = (eventId, saleId, amount, currency) => ({
  event_id: eventId, event_type: 'sale', sale_id: saleId, amount, currency,
});

const refund = (eventId, saleId, amount, currency) => ({
  event_id: eventId, event_type: 'refund', sale_id: saleId, amount, currency,
});

const gumroad = [
  refund('SYN-GR-REF-101', 'SYN-GR-101', '2.45', 'GBP'),
  sale('SYN-GR-SALE-101', 'SYN-GR-101', '19.99', 'GBP'),
  sale('SYN-GR-SALE-102', 'SYN-GR-102', '32.50', 'EUR'),
];

const shopify = [
  'event_id,event_type,order_id,amount,currency',
  'SYN-SH-REF-551,refund,SYN-SH-551,12.00,USD',
  'SYN-SH-SALE-551,sale,SYN-SH-551,89.00,USD',
  'SYN-SH-SALE-552,sale,SYN-SH-552,49.50,USD',
];

const wpforms = [
  { event_id: 'SYN-WP-UPD-41', event_type: 'update', contact_id: 'SYN-WP-41', value: 'confirmed' },
  { event_id: 'SYN-WP-NEW-41', event_type: 'create', contact_id: 'SYN-WP-41', value: 'pending' },
  { event_id: 'SYN-WP-NEW-42', event_type: 'create', contact_id: 'SYN-WP-42', value: 'pending' },
];

export const PRESETS = {
  gumroad: { label: 'Gumroad → Airtable', format: 'json', text: JSON.stringify(gumroad, null, 2) },
  shopify: { label: 'Shopify → Google Sheets', format: 'csv', text: shopify.join('\n') },
  wpforms: { label: 'WPForms → Capsule CRM', format: 'json', text: JSON.stringify(wpforms, null, 2) },
};

const GATES = ['Normal write', 'Same-ID replay', 'Out-of-order refund/update', 'Missed-event backfill'];
const COLLECTION_KEYS = ['events', 'records', 'sales', 'rows', 'items', 'data'];
const KINDS = new Map([
  ['sale', 'sale'], ['purchase', 'sale'], ['refund', 'refund'],
  ['create', 'create'], ['submission', 'create'], ['update', 'update'],
]);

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
    finishField();
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
    row = [];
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
      continue;
    }
    if (char === ',') {
      finishField();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      finishRow();
    } else if (char === '"' && !field && !closedQuote) {
      quoted = true;
    } else {
      if (closedQuote || char === '"') throw new Error('Invalid CSV quoting. Check the sample and retry.');
      field += char;
    }
  }
  if (quoted) throw new Error('A quoted CSV cell is not closed.');
  finishRow();

  const header = (rows.shift() ?? []).map((key) => key.trim().toLowerCase().replace(/[ -]+/g, '_'));
  if (header.includes('') || new Set(header).size !== header.length) {
    throw new Error('CSV headers must be unique and nonempty.');
  }
  return rows.map((cells, index) => {
    if (cells.length !== header.length) throw new Error(`CSV row ${index + 2} does not match the header.`);
    return Object.fromEntries(header.map((key, fieldIndex) => [key, cells[fieldIndex]]));
  });
}

function readJson(text, format) {
  if (format !== 'jsonl') {
    try {
      return JSON.parse(text);
    } catch {
      if (format === 'json') throw new Error('Invalid JSON. Check the sample and retry.');
    }
  }
  try {
    return text.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
  } catch {
    throw new Error('Invalid JSON or JSONL. Provide one object per line for JSONL.');
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function field(record, names) {
  for (const name of names) {
    if (!Object.hasOwn(record, name)) continue;
    const value = record[name];
    if (value !== null && value !== undefined && String(value).trim() !== '') return value;
  }
  return undefined;
}

function textId(value) {
  if (typeof value !== 'string' && !Number.isSafeInteger(value)) return '';
  const id = String(value).trim();
  return id.length <= 240 && !/[\u0000-\u001f\u007f]/.test(id) ? id : '';
}

function moneyFor(record, kind) {
  let inputs = [
    ['amount_usd', 'USD', false],
    ['price', 'USD', true],
    ['price_cents', 'USD', true],
    ['amount', null, false],
  ];
  if (kind === 'refund') {
    inputs = [
      ['refund_amount_usd', 'USD', false],
      ['refund_amount_cents', 'USD', true],
      ['refund_amount', null, false],
      ...inputs,
    ];
  }
  const descriptor = inputs.find(([key]) => field(record, [key]) !== undefined);
  if (!descriptor) return null;
  const [key, impliedCurrency, cents] = descriptor;
  const raw = record[key];
  if (typeof raw !== 'string' && !(typeof raw === 'number' && Number.isFinite(raw))) return null;
  const currency = String(impliedCurrency ?? field(record, ['amount_currency', 'currency']) ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9]{2,7}$/.test(currency)) return null;

  const match = /^(-?)(\d{1,24})(?:\.(\d{1,18}))?$/.exec(String(raw).trim());
  if (!match || (cents && match[3]) || (kind === 'sale' && match[1])) return null;
  if (typeof raw === 'number' && (match[2] + (match[3] ?? '')).length > 15) return null;

  const digits = cents ? match[2].padStart(3, '0') : match[2];
  const whole = cents ? digits.slice(0, -2) : digits;
  const fraction = cents ? digits.slice(-2) : (match[3] ?? '');
  const magnitude = whole.replace(/^0+(?=\d)/, '') + (fraction ? `.${fraction}` : '');
  return { amount: magnitude.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), currency };
}

function normalize(record) {
  const rawKind = String(field(record, ['event_type', 'kind', 'type']) ?? '').trim().toLowerCase();
  const saleKey = field(record, ['sale_id', 'order_id']);
  const refundKey = field(record, ['refund_id']);
  const inferred = refundKey !== undefined ? 'refund' : (saleKey !== undefined ? 'sale' : '');
  const kind = rawKind ? KINDS.get(rawKind) : inferred;
  const family = kind === 'sale' || kind === 'refund' ? 'sale' : 'contact';
  const recordId = textId(field(record, family === 'sale'
    ? ['sale_id', 'order_id', 'record_id']
    : ['contact_id', 'record_id']));
  let eventKey = field(record, ['event_id', 'entry_id']);
  if (eventKey === undefined && kind === 'sale') eventKey = saleKey;
  if (eventKey === undefined && kind === 'refund') eventKey = refundKey;

  const value = field(record, ['value']);
  const state = family === 'sale' ? moneyFor(record, kind) :
    (typeof value === 'boolean' || (typeof value === 'number' && Number.isSafeInteger(value)) ||
      (typeof value === 'string' && value.trim()) ? { value: String(value) } : null);

  return { kind, family, id: textId(eventKey), recordId, state };
}

export function parseWorkflowSample(sample, format = 'auto') {
  if (!['auto', 'csv', 'json', 'jsonl'].includes(format)) throw new Error('Unknown sample format.');
  const sizeLimit = 256 * 1024;
  if (typeof sample !== 'string' || sample.length > sizeLimit || new TextEncoder().encode(sample).length > sizeLimit) {
    throw new Error('Use a sample no larger than 256 KiB.');
  }
  const text = sample.trim();
  if (!text) return [];
  const useCsv = format === 'csv' || (format === 'auto' && !text.startsWith('{') && !text.startsWith('['));
  let data = useCsv ? readCsv(text) : readJson(text, format);
  if (isRecord(data)) {
    const collections = COLLECTION_KEYS.flatMap((key) => Array.isArray(data[key]) ? [data[key]] : []);
    if (collections.length > 1) throw new Error('The sample has multiple record arrays. Paste one at a time.');
    data = collections[0] ?? [data];
  }
  if (!Array.isArray(data) || data.some((record) => !isRecord(record))) {
    throw new Error('Provide a record object or an array of record objects.');
  }
  return data.map(normalize);
}

function isPrimary(event) {
  return event.kind === 'sale' || event.kind === 'create';
}

function ledger(mode) {
  const rows = [];
  const changes = [];
  const fixed = mode === 'fixed';
  const sameRecord = (row, event) => row.family === event.family && row.recordId === event.recordId;

  function applyChange(row, event) {
    if (event.kind === 'refund') row.refunded = true;
    else row.value = event.state.value;
  }

  function write(event) {
    if (!isPrimary(event)) {
      if (fixed && changes.some((change) => change.id === event.id)) return;
      changes.push(event);
      for (const row of rows.filter((entry) => sameRecord(entry, event))) applyChange(row, event);
      return;
    }

    if (fixed && rows.some((row) => sameRecord(row, event))) return;
    const row = { family: event.family, recordId: event.recordId, ...event.state, refunded: false };
    if (fixed) {
      for (const change of changes.filter((entry) => sameRecord(entry, event))) applyChange(row, change);
    }
    rows.push(row);
  }

  return { rows, changes, write };
}

function matches(row, event, change = null) {
  if (!row || row.recordId !== event.recordId || row.family !== event.family) return false;
  if (event.family === 'contact') return row.value === (change ?? event).state.value;
  return row.amount === event.state.amount && row.currency === event.state.currency && row.refunded === Boolean(change);
}

function check(title, passed, ids, evidence) {
  return { title, status: passed ? 'PASS' : 'FAIL', ids, evidence };
}

function blocked(title, evidence) {
  return { title, status: 'BLOCKED', ids: [], evidence };
}

function replayPrimary(title, event, mode, count) {
  if (!event) return blocked(title, 'Supply a sale or create event with a record ID, event ID and amount/currency or tracked value.');
  const target = ledger(mode);
  for (let retry = 0; retry < count; retry += 1) target.write(event);
  const passed = target.rows.length === 1 && matches(target.rows[0], event);
  return check(title, passed, [event.id],
    `${target.rows.length} row(s) after ${count} write(s). Expected one row matching the source record and values.`);
}

function replayOutOfOrder(events, mode) {
  const primaryById = new Map();
  for (const event of events.filter(isPrimary)) {
    const key = `${event.family}:${event.recordId}`;
    const candidates = primaryById.get(key) ?? [];
    candidates.push(event);
    primaryById.set(key, candidates);
  }
  for (const change of events.filter((event) => !isPrimary(event))) {
    const candidates = primaryById.get(`${change.family}:${change.recordId}`) ?? [];
    const primary = candidates.find((event) => event.id !== change.id &&
      (change.kind === 'refund' ? event.state.currency === change.state.currency : event.state.value !== change.state.value));
    if (!primary) continue;

    const target = ledger(mode);
    target.write(change);
    const emptyBeforePrimary = target.rows.length === 0;
    target.write(primary);
    const row = target.rows[0];
    const valueObserved = change.kind === 'refund' ? `refunded = ${row?.refunded}` :
      (matches(row, primary, change) ? 'updated value retained' : 'old value retained');
    const appliedBeforeRetry = target.rows.length === 1 && matches(row, primary, change);
    target.write(change);
    const passed = emptyBeforePrimary && appliedBeforeRetry && target.changes.length === 1 &&
      target.rows.length === 1 && matches(target.rows[0], primary, change);
    return check(GATES[2], passed, [change.id, primary.id],
      `Refund/update arrived first. Before any retry: ${valueObserved}. After replay: ${target.changes.length} change event(s), expected one.`);
  }
  return blocked(GATES[2], 'Supply a sale and refund in the same currency, or a create and changed update, linked by the same record ID.');
}

function replayBackfill(events, mode) {
  const firstByFamily = new Map();
  for (const event of events.filter(isPrimary)) {
    if (!firstByFamily.has(event.family)) firstByFamily.set(event.family, event);
  }
  const omitted = events.find((event) => isPrimary(event) && event.recordId !== firstByFamily.get(event.family).recordId);
  if (!omitted) return blocked(GATES[3], 'Supply two distinct sale or create records from the same source.');
  const present = firstByFamily.get(omitted.family);
  const source = [present, omitted];
  const target = ledger(mode);
  target.write(present);
  const onlyInitial = target.rows.length === 1 && matches(target.rows[0], present);
  source.forEach(target.write);
  const countAfterFirst = target.rows.length;
  const filled = countAfterFirst === 2 && source.every((event) => target.rows.some((row) => matches(row, event)));
  source.forEach(target.write);
  const passed = onlyInitial && filled && target.rows.length === 2 &&
    source.every((event) => target.rows.some((row) => matches(row, event)));
  return check(GATES[3], passed, [present.id, omitted.id],
    `Intentionally omitted one record. Read ${countAfterFirst} row(s) after backfill and ${target.rows.length} after rerun, expected two both times.`);
}

export function runWorkflowChecks(events, { mode = 'fixed' } = {}) {
  if (mode !== 'fixed' && mode !== 'naive') throw new Error('Unknown replay mode.');
  const usable = events.filter((event) => event.kind && event.id && event.recordId && event.state);
  const byId = new Map();
  const conflicting = usable.some((event) => {
    const previous = byId.get(event.id);
    byId.set(event.id, event);
    return previous && (previous.kind !== event.kind || previous.recordId !== event.recordId ||
      JSON.stringify(previous.state) !== JSON.stringify(event.state));
  });
  const primary = usable.find(isPrimary);
  const checks = conflicting ? GATES.map((title) =>
    blocked(title, 'The same event ID is associated with different data. Supply an unambiguous sample.')) : [
    replayPrimary(GATES[0], primary, mode, 1),
    replayPrimary(GATES[1], primary, mode, 2),
    replayOutOfOrder(usable, mode),
    replayBackfill(usable, mode),
  ];
  const counts = { pass: 0, fail: 0, blocked: 0 };
  for (const item of checks) counts[item.status.toLowerCase()] += 1;
  return { checks, counts, mode };
}

function markdownText(value) {
  return String(value).replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[\\[\](){}#*_!~]/g, '\\$&')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;').replaceAll('`', '&#96;');
}

export function formatWorkflowMarkdown({ checks, counts, mode = 'fixed' }) {
  return [
    '# Workflow acceptance replay',
    '',
    `Scope: ${mode === 'naive' ? 'Naive demonstration ledger' : 'Fixed reference ledger'} in browser memory. An authorized test environment is required to verify live target writes.`,
    '',
    `PASS ${counts.pass} / FAIL ${counts.fail} / BLOCKED ${counts.blocked}`,
    '',
    '| Check | Result | Event IDs | Observed evidence |',
    '| --- | --- | --- | --- |',
    ...checks.map(({ title, status, ids, evidence }) => {
      const eventIds = ids.map((id) => markdownText(id)).join(', ') || '—';
      return `| ${markdownText(title)} | ${markdownText(status)} | ${eventIds} | ${markdownText(evidence)} |`;
    }),
    '',
  ].join('\n');
}

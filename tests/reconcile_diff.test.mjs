import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ExportInputError, MAX_EXPORT_BYTES, PRESETS, buildBackfillCsv,
  parseExport, reconcile, renderMarkdown,
} from '../services/reconcile_diff_core.mjs';

const fields = { id: 'id', amount: 'amount', currency: 'currency', refund: 'refund' };
const mapping = { source: fields, table: fields };
const header = 'id,amount,currency,refund\n';
const compare = (source, table, selections = mapping) =>
  reconcile(parseExport(source), parseExport(table), selections);
const runPreset = ({ sourceText, tableText, sourceFormat, tableFormat, mapping: columns }) =>
  reconcile(parseExport(sourceText, sourceFormat), parseExport(tableText, tableFormat), columns);

test('each synthetic preset proves its intended gaps and verifies duplicate row numbers', () => {
  const expected = {
    shopify: [2, 1, 1, 1],
    stripe: [1, 1, 1, 0],
    gumroad: [1, 0, 2, 0],
  };
  for (const [key, preset] of Object.entries(PRESETS)) {
    const { buckets, status } = runPreset(preset);
    assert.equal(status, 'COMPARED', key);
    assert.deepEqual([
      buckets.MISSING_IN_TABLE.length,
      buckets.DUPLICATE_IN_TABLE.length,
      buckets.VALUE_OR_REFUND_DRIFT.length,
      buckets.ORPHAN_IN_TABLE.length,
    ], expected[key], key);
    assert.ok(buckets.DUPLICATE_IN_TABLE.every(({ rows }) => rows[0].row < rows[1].row));
  }
  const gumroadFields = runPreset(PRESETS.gumroad).buckets.VALUE_OR_REFUND_DRIFT.flatMap(({ fields }) => fields);
  assert.ok(gumroadFields.includes('currency'));
  assert.ok(gumroadFields.includes('refund'));
});

test('JSON integers and decimals compare exactly after minor units are converted', () => {
  const source = '[{"id":1861928374659182593,"amount":900719925474099312.3456789,"currency":"USD","refund":false}]';
  const target = header + '1861928374659182593,9007199254740993.123456789,usd,paid';
  const result = compare(source, target, { source: { ...fields, amount_scale: 2 }, table: fields });
  assert.equal(result.status, 'COMPARED');
  assert.equal(result.buckets.VALUE_OR_REFUND_DRIFT.length, 0);
  const drift = compare(source, target.replace('123456789', '123456788'), {
    source: { ...fields, amount_scale: 2 }, table: fields,
  }).buckets.VALUE_OR_REFUND_DRIFT;
  assert.deepEqual(drift.map(({ id, fields: changes }) => [id, changes]), [['1861928374659182593', ['amount']]]);
});

test('duplicate groups keep physical CSV lines and extra totals by currency, including drift on later lines', () => {
  const source = header + 'SYN-1,5,USD,paid\nSYN-2,0.1,EUR,paid';
  const table = header + 'SYN-1,5,USD,paid\n\nSYN-1,5.10,USD,paid\nSYN-1,0.2,EUR,refunded';
  const { buckets, totals } = compare(source, table);
  assert.deepEqual(buckets.DUPLICATE_IN_TABLE[0].rows.map(({ row }) => row), [2, 4, 5]);
  assert.deepEqual(Object.fromEntries(totals.duplicate.map(({ currency, amount }) => [currency, amount])), { USD: '5.1', EUR: '0.2' });
  assert.deepEqual(buckets.VALUE_OR_REFUND_DRIFT.map(({ table: row }) => row.row), [4, 5]);
  assert.deepEqual(totals.missing, [{ currency: 'EUR', amount: '0.1' }]);
});

test('optional unmapped fields are not compared and mapped empty values block that dimension', () => {
  const source = header + 'SYN-1,2,USD,';
  const target = header + 'SYN-1,2,USD,refunded';
  const partial = compare(source, target, { source: { ...fields, refund: '' }, table: fields });
  assert.equal(partial.dimensions.refund, 'NOT_COMPARED');
  assert.equal(partial.status, 'PARTIAL');
  const blocked = compare(source, target);
  assert.equal(blocked.dimensions.refund, 'BLOCKED');
  assert.equal(blocked.status, 'PARTIAL');
  assert.equal(blocked.buckets.VALUE_OR_REFUND_DRIFT.length, 0);
  assert.ok(blocked.issues.some(({ side, field, row }) => side === 'source' && field === 'refund' && row === 2));
});

test('invalid destination IDs cannot turn uncertain records into a backfill', () => {
  const source = header + 'SYN-1,2,USD,paid';
  const target = header + ',2,USD,paid';
  const result = compare(source, target);
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.buckets.MISSING_IN_TABLE.length, 0);
  assert.equal(buildBackfillCsv(result).trim(), 'order_id,amount,currency,refund_status');
  const ambiguous = compare(source + '\nSYN-1,20,USD,paid', header);
  assert.equal(ambiguous.status, 'BLOCKED');
  assert.equal(ambiguous.buckets.MISSING_IN_TABLE.length, 0);
});

test('a large duplicate group of orphan rows does not exceed the argument limit', () => {
  const rowCount = 145000;
  const result = compare('id\nSYN-SOURCE', 'id\n' + 'SYN-TABLE\n'.repeat(rowCount), {
    source: { id: 'id' }, table: { id: 'id' },
  });
  assert.equal(result.buckets.DUPLICATE_IN_TABLE[0].rows.length, rowCount);
  assert.equal(result.buckets.ORPHAN_IN_TABLE.length, rowCount);
  assert.equal(result.buckets.ORPHAN_IN_TABLE.at(-1).row, rowCount + 1);
});

test('CSV and Markdown exports handle formulas, punctuation and multiline fields', () => {
  const id = '"=SUM(1,2)|""<tag>"""';
  const result = compare(header + id + ',-123.000,USD,false', header);
  const csv = buildBackfillCsv(result);
  const lines = csv.trimEnd().split(/\r?\n/);
  assert.equal(lines[0], 'order_id,amount,currency,refund_status');
  assert.equal(lines[1], '"\'=SUM(1,2)|""<tag>""",-123,USD,not_refunded');
  const markdown = renderMarkdown(result);
  assert.match(markdown, /## Missing in table/);
  assert.doesNotMatch(markdown, /<tag>/);
});

test('valid JSONL, nested values, and multiline CSV preserve source positions', () => {
  const source = parseExport('\n{"nested":{"id":"SYN-1"},"amount":"1","currency":"USD","refund":false}\n', 'jsonl');
  assert.ok(source.columns.includes('nested.id'));
  const target = parseExport('id,amount,currency,refund,notes\nSYN-2,1,USD,true,"first\nsecond"\nSYN-3,1,USD,true,');
  const { buckets } = reconcile(source, target, { source: { ...fields, id: 'nested.id' }, table: fields });
  assert.equal(buckets.MISSING_IN_TABLE[0].row, 2);
  assert.deepEqual(buckets.ORPHAN_IN_TABLE.map(({ row }) => row), [2, 4]);
});

test('oversize and malformed input fail without echoing private data', () => {
  for (const input of [
    '测'.repeat(Math.floor(MAX_EXPORT_BYTES / 3) + 1),
    '{"private-marker":',
    '[{"private-marker":1,"private-marker":2}]',
    'id,amount,id\n1,2,3',
    'id,amount\nprivate-marker,1,extra',
  ]) {
    assert.throws(() => parseExport(input), (error) =>
      error instanceof ExportInputError && !error.message.includes('private-marker'));
  }
});

test('page has a matching module hash, disallows network requests and uses text-safe DOM rendering', () => {
  const page = readFileSync(new URL('../services/reconcile-diff.html', import.meta.url), 'utf8');
  const source = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const hash = createHash('sha256').update(source).digest('base64');
  const csp = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(csp.includes("default-src 'none'"));
  assert.ok(csp.includes("connect-src 'none'"));
  assert.ok(csp.includes("'sha256-" + hash + "'"));
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-/);
  assert.match(source, /\.textContent/);
  assert.doesNotMatch(source, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  assert.doesNotMatch(page, /\s(?:src|href)="https?:\/\//i);
});

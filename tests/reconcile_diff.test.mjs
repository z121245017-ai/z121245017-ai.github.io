import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ExportInputError, MAX_EXPORT_BYTES, PRESETS, buildBackfillCsv,
  detectHeaderProfile, parseExport, reconcile, renderMarkdown,
} from '../services/reconcile_diff_core.mjs';
import { renderReconciliationPrintReport } from '../services/printable_workflow_reports.mjs';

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
    paypal: [1, 0, 1, 0],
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

function monetaryComparison(value, expectedAmount, { format, currency = 'USD', scale = 0 } = {}) {
  return compare(
    header + 'SYN-FIN,"' + value.replaceAll('"', '""') + '",' + currency + ',false',
    header + 'SYN-FIN,' + expectedAmount + ',' + currency + ',false',
    { source: { ...fields, amount_format: format, amount_scale: scale }, table: fields },
  );
}

test('documented CSV shapes suggest columns without assigning payment semantics', () => {
  const cases = [
    ['balance_transaction_id,source_id,gross,fee,net,currency,reporting_category', 'stripe_balance',
      { id: 'balance_transaction_id', amount: 'gross', currency: 'currency', refund: null },
      { fee: 'fee', net: 'net', status: 'reporting_category', reference: 'source_id' }],
    ['Name,Total,Subtotal,Financial Status,Currency,Created at,Refunded Amount', 'shopify_orders',
      { id: 'Name', amount: 'Total', currency: 'Currency', refund: 'Financial Status' },
      { status: 'Financial Status', subtotal: 'Subtotal', refundedAmount: 'Refunded Amount' }],
    ['Transaction ID,Gross,Fee,Net,Currency,Status,Type,Reference Txn ID', 'paypal_activity',
      { id: 'Transaction ID', amount: 'Gross', currency: 'Currency', refund: null },
      { fee: 'Fee', net: 'Net', status: 'Status', reference: 'Reference Txn ID' }],
    ['order_id,order_number,order_total,status,order_currency,order_date', 'woocommerce_orders',
      { id: 'order_id', amount: 'order_total', currency: 'order_currency', refund: null },
      { status: 'status', reference: 'order_number' }],
    ['Date,Description,Amount,Transaction ID,Currency', 'bank_activity',
      { id: 'Transaction ID', amount: 'Amount', currency: 'Currency', refund: null }, {}],
  ];
  for (const [csv, id, suggestions, columns] of cases) {
    const detected = detectHeaderProfile(parseExport('\uFEFF' + csv));
    assert.equal(detected.status, 'detected', csv);
    assert.equal(detected.id, id);
    assert.deepEqual(detected.suggestions, suggestions);
    assert.deepEqual(detected.columns, columns);
  }
});

test('ambiguous or insufficient identity and amount headers cannot silently supply a mapping', () => {
  const detect = (line) => detectHeaderProfile(parseExport(line));
  const stripe = detect('Source,Amount,Fee,Net,Currency,Type,Created (UTC)');
  assert.equal(stripe.id, 'stripe_balance');
  assert.equal(stripe.suggestions.id, null);
  const shop = detect('Name,Subtotal,Currency,Financial Status,Created at');
  assert.equal(shop.id, 'shopify_orders');
  assert.equal(shop.suggestions.amount, null);
  const bank = detect('Date,Description,Debit,Credit');
  assert.equal(bank.suggestions.id, null);
  assert.equal(bank.suggestions.amount, null);
  assert.equal(detect('Date,Description,Amount,Debit,Credit').status, 'ambiguous');
  assert.equal(detect('Order ID,order_id,order_total,status,order_currency,order_date').status, 'ambiguous');
  assert.equal(detect('order_id,order_total,total,status,order_currency,order_date').status, 'ambiguous');
  const conflict = detect('Name,Total,Financial Status,Created at,Currency,Transaction ID,Gross,Fee,Net,Status,Type');
  assert.deepEqual(conflict, { status: 'ambiguous', candidates: ['shopify_orders', 'paypal_activity'] });
  assert.equal(detect('Order,Unknown Column').status, 'unknown');
});

test('profile evidence remains separate from explicit mapping and does not merge Shopify line items', () => {
  const source = 'Name,Total,Subtotal,Financial Status,Currency,Created at,Refunded Amount\n'
    + '#1001,42,32,paid,USD,2026-11-28,0\n#1001,,,,,,';
  const target = header + '#1001,42,USD,paid';
  const result = compare(source, target, {
    source: { id: 'Name', amount: 'Subtotal', currency: 'Currency', refund: 'Financial Status' }, table: fields,
  });
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.headerProfiles.source.suggestions.amount, 'Total');
  assert.equal(result.headerProfiles.source.used.amount, 'Subtotal');
  assert.equal(result.headerProfiles.table.status, 'unknown');
  assert.equal(result.buckets.MISSING_IN_TABLE.length, 0);
  assert.match(renderMarkdown(result), /CSV header profiles[\s\S]*Used:.*amount → Subtotal/);
});

test('accounting affixes and explicit separator styles preserve exact units', () => {
  const examples = [
    ['($19.99)', '-19.99'],
    ['(19.99)', '-19.99'],
    ['$1,234.56', '1234.56'],
    ['USD 1,234.56', '1234.56'],
    ['1,234.56 usd', '1234.56'],
    [' -£45.00 ', '-45', { currency: 'GBP' }],
    ['£-45.00', '-45', { currency: 'GBP' }],
    ['4.50$', '4.5', { currency: 'CAD' }],
    ['+ € 1,20', '1.2', { currency: 'EUR', format: 'comma_decimal' }],
    ['1,234', '1234', { format: 'dot_decimal' }],
    ['1,234', '1.234', { format: 'comma_decimal' }],
    ['1.234,56 EUR', '1234.56', { currency: 'EUR', format: 'comma_decimal' }],
    ['1,234,567', '1234567'],
    ['-1e-3', '-0.001', { format: 'comma_decimal' }],
    ['(1,234.56)', '-12.3456', { scale: 2 }],
    ['USD 9,007,199,254,740,993.0001', '9007199254740993.0001'],
  ];
  for (const [value, expected, options] of examples) {
    const result = monetaryComparison(value, expected, options);
    assert.equal(result.dimensions.amount, 'COMPARED', value);
    assert.deepEqual(result.buckets.VALUE_OR_REFUND_DRIFT, [], value);
  }
});

test('amount comparison blocks ambiguous separators and conflicting currency codes', () => {
  const errors = [
    ['1,234'], ['19,99'], ['1,23.45'], ['1.234,56'], ['$1,234'],
    ['EUR 1.50'], ['€1.00'], ['1.00 ₹'], ['USD 1,23.45'], ['(-1.00)'], ['-$-1.00'], ['$1.00 USD'],
    ['1.23.456,00', { format: 'comma_decimal' }], ['19,99', { format: 'dot_decimal' }],
  ];
  for (const [value, options] of errors) {
    const result = monetaryComparison(value, '0', options);
    assert.equal(result.dimensions.amount, 'BLOCKED', value);
    assert.deepEqual(result.buckets.VALUE_OR_REFUND_DRIFT, []);
  }
  assert.throws(() => monetaryComparison('123', '123', { format: 'guess' }), /Choose auto/);
  const json = '[{"id":"SYN-FIN","amount":1.234,"currency":"USD","refund":false}]';
  assert.throws(() => compare(json, header + 'SYN-FIN,1.234,USD,false', {
    source: { ...fields, amount_format: 'comma_decimal' }, table: fields,
  }), /only to CSV/);
  assert.equal(compare(json, header + 'SYN-FIN,1.234,USD,false').buckets.VALUE_OR_REFUND_DRIFT.length, 0);
});

test('PayPal gross versus destination amount retains drift and cites only exact fee evidence', () => {
  const result = runPreset(PRESETS.paypal);
  assert.equal(result.status, 'COMPARED');
  assert.deepEqual(result.buckets.MISSING_IN_TABLE.map(({ id, amount }) => [id, amount]), [['SYN-PP-03', '45']]);
  assert.deepEqual(result.buckets.VALUE_OR_REFUND_DRIFT.map(({ id, fields: changed }) => [id, changed]), [['SYN-PP-01', ['amount']]]);
  assert.deepEqual(result.amountBasis, {
    source: 'gross', table: 'unspecified',
    feeMatches: [{ id: 'SYN-PP-01', sourceRow: 2, tableRow: 2, side: 'source' }],
  });
  assert.match(renderMarkdown(result), /Gross \+ signed Fee = Net/);
  for (const preset of [
    { ...PRESETS.paypal, sourceText: PRESETS.paypal.sourceText.replace('($34.56)', '($34.55)') },
    { ...PRESETS.paypal, tableText: PRESETS.paypal.tableText.replace('USD,false', 'EUR,false') },
  ]) {
    const changed = runPreset(preset);
    assert.equal(changed.amountBasis.source, 'gross');
    assert.deepEqual(changed.amountBasis.feeMatches, []);
  }
});

test('amount basis respects literal CSV and escaped JSON column names', () => {
  const table = header + 'SYN-1,8,USD,false';
  const variants = [
    ['id,Invoice.Gross,currency,refund\nSYN-1,9,USD,false', 'Invoice.Gross', false],
    ['[{"id":"SYN-1","Invoice.Gross":9,"currency":"USD","refund":false}]', 'Invoice\\.Gross', false],
    ['[{"id":"SYN-1","Invoice":{"Gross":9},"currency":"USD","refund":false}]', 'Invoice.Gross', true],
  ];
  for (const [source, amount, recognized] of variants) {
    const diff = compare(source, table, { source: { ...fields, amount }, table: fields });
    assert.equal(diff.buckets.VALUE_OR_REFUND_DRIFT.length, 1);
    assert.equal(diff.amountBasis?.source === 'gross', recognized);
  }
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
  const canonical = '<link rel="canonical" href="https://z121245017-ai.github.io/services/reconcile-diff.html">';
  assert.doesNotMatch(page.replace(canonical, ''), /\s(?:src|href)=["'](?:https?:)?\/\//i);
});

test('the printable reconciliation keeps actual column mapping, fee drift and the bank review caveat', () => {
  const original = PRESETS.paypal;
  const [columns, ...entries] = original.sourceText.trimEnd().split('\n');
  const paypal = { ...original, sourceText: [columns + ',Status,Type', ...entries.map((entry) => entry + ',Completed,Payment')].join('\n') };
  const html = renderReconciliationPrintReport(runPreset(paypal), paypal.mapping);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /PayPal Activity Download/);
  assert.match(html, /Profiles and columns used/);
  assert.match(html, /QuickBooks \/ Xero-style bank exports, verify what Amount represents/);
  assert.match(html, /Amount basis and same-currency fee check[\s\S]*1 difference is consistent with Gross \+ signed Fee = Net/);
  assert.match(html, /Fee matches remain mismatches/);
  assert.match(html, /SYN-PP-01/);
  assert.match(html, /@media print/);
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /<(?:script|link|iframe|img)\b|\b(?:src|href)=|url\(/i);

  const source = 'Name,Total,Subtotal,Financial Status,Currency,Created at\n#1001,42,32,paid,USD,2026-11-28';
  const overridden = compare(source, header + '#1001,42,USD,paid', {
    source: { id: 'Name', amount: 'Subtotal', currency: 'Currency', refund: 'Financial Status' },
    table: fields,
  });
  const overrideHtml = renderReconciliationPrintReport(overridden);
  assert.match(overrideHtml, /Shopify Orders<\/td><td>Name<\/td><td>Subtotal<\/td>/);
  assert.match(overrideHtml, /No profile detected<\/td><td>id<\/td><td>amount<\/td>/);
});

test('the printable reconciliation escapes actual custom column names and transaction IDs', () => {
  const column = 'Ref <script>&"' + "'";
  const malicious = '<script>alert("synthetic & inert")</script>';
  const selections = { source: { id: column }, table: { id: 'transaction' } };
  const source = JSON.stringify([{ [column]: malicious }, { [column]: 'second' }, { [column]: 'third' }]);
  const result = compare(source, '{"transaction":"other"}', selections);
  assert.equal(result.headerProfiles, undefined);
  const html = renderReconciliationPrintReport(result, selections);
  assert.match(html, /Ref &lt;script&gt;&amp;&quot;&#39;/);
  assert.match(html, /&lt;script&gt;alert\(&quot;synthetic &amp; inert&quot;\)&lt;\/script&gt;/);
  assert.match(html, /1 additional difference in the workbench/);
  assert.doesNotMatch(html, /<\/?script\b/i);
});

test('the landing preview keeps synthetic Shopify results separate from an empty comparison form', () => {
  const page = readFileSync(new URL('../services/reconcile-diff.html', import.meta.url), 'utf8');
  const preview = page.match(/<section class="sample-preview"[\s\S]*?<\/section>/)?.[0];
  assert.match(preview, /Synthetic sample: Shopify → Sheets/);
  assert.match(preview, /id="download-sample-backfill"/);
  assert.match(preview, /href="#compare-exports"/);
  assert.ok(page.indexOf(preview) < page.indexOf('id="compare-exports"'));
  assert.match(page, /downloadBackfill\(sampleResult, 'synthetic-missing-backfill.csv'\)/);
  assert.match(page, /downloadBackfill\(result, 'missing-backfill.csv'\)/);
  assert.doesNotMatch(page, /setInputs\(PRESETS\.shopify\)/);
  assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="\.\.\/assets\/favicon\.svg">/);
  for (const side of ['source', 'table']) {
    assert.match(page, new RegExp('<textarea id="' + side + '-text"[^>]*></textarea>'));
    const details = [...page.matchAll(/<details class="form-controls">([\s\S]*?)<\/details>/g)]
      .map(([, controls]) => controls).find((controls) => controls.includes('id="' + side + '-format"'));
    for (const control of ['format', 'scale', 'amount-format']) {
      assert.match(details, new RegExp('id="' + side + '-' + control + '"'));
    }
    assert.doesNotMatch(details, new RegExp('id="' + side + '-id"'));
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PRESETS,
  formatWorkflowMarkdown,
  parseWorkflowSample,
  runWorkflowChecks,
} from '../services/workflow_checker_core.mjs';

const sale = (id, record = id, amount = '19.99') => ({
  event_id: id, event_type: 'sale', sale_id: record, amount, currency: 'USD',
});

const refund = (id, record, amount = '2.45', currency = 'USD') => ({
  event_id: id, event_type: 'refund', sale_id: record, amount, currency,
});

const run = (rows, mode = 'fixed') =>
  runWorkflowChecks(parseWorkflowSample(JSON.stringify(rows), 'json'), { mode });

for (const [key, preset] of Object.entries(PRESETS)) {
  test(`${preset.label} shows a real four-check comparison`, () => {
    const events = parseWorkflowSample(preset.text, preset.format);
    const before = runWorkflowChecks(events, { mode: 'naive' });
    const after = runWorkflowChecks(events);
    assert.deepEqual(before.checks.map(({ status }) => status), ['PASS', 'FAIL', 'FAIL', 'FAIL']);
    assert.deepEqual(after.checks.map(({ status }) => status), ['PASS', 'PASS', 'PASS', 'PASS']);
    assert.deepEqual(after.counts, { pass: 4, fail: 0, blocked: 0 });
    assert.match(before.checks[1].evidence, /^2 row\(s\) after 2 write\(s\)/);
    assert.match(before.checks[3].evidence, /Read 3 row\(s\) after backfill and 5 after rerun/);
    if (key === 'wpforms') {
      assert.match(before.checks[2].evidence, /Before any retry: old value retained/);
      assert.match(after.checks[2].evidence, /Before any retry: updated value retained/);
      assert.ok(events.some(({ kind }) => kind === 'update'));
      assert.ok(events.every(({ kind }) => kind !== 'refund'));
    } else {
      assert.match(before.checks[2].evidence, /Before any retry: refunded = false/);
      assert.match(after.checks[2].evidence, /Before any retry: refunded = true/);
    }
  });
}

test('a normal sale supports write and replay but leaves absent refund and second sale blocked', () => {
  const result = run([sale('SALE-1')]);
  assert.deepEqual(result.checks.map(({ status }) => status), ['PASS', 'PASS', 'BLOCKED', 'BLOCKED']);
  assert.match(result.checks[2].evidence, /same currency/);
  assert.match(result.checks[3].evidence, /two distinct/);
  assert.deepEqual(result.checks[0].ids, ['SALE-1']);
});

test('a refund in a different currency and an update with the old value do not prove an out-of-order case', () => {
  const monetary = run([sale('S1', 'ORDER'), refund('R1', 'ORDER', '2.00', 'EUR')]);
  assert.equal(monetary.checks[2].status, 'BLOCKED');
  const contact = run([
    { event_id: 'C1', contact_id: 'CONTACT', event_type: 'create', value: 'active' },
    { event_id: 'U1', contact_id: 'CONTACT', event_type: 'update', value: 'active' },
  ]);
  assert.equal(contact.checks[2].status, 'BLOCKED');
});

test('invalid or missing normalized evidence stays blocked without guessing', () => {
  assert.deepEqual(run([]).counts, { pass: 0, fail: 0, blocked: 4 });
  const result = run([
    { event_id: 'NO-AMOUNT', sale_id: 'S1', event_type: 'sale', currency: 'USD' },
    { event_id: 'UNRECOGNIZED', sale_id: 'S2', event_type: 'other', amount: '19.99', currency: 'USD' },
  ]);
  assert.deepEqual(result.counts, { pass: 0, fail: 0, blocked: 4 });
});

test('auto-parses JSONL, JSON record wrappers, and case/space-normalized CSV headers', () => {
  const rows = [sale('EVENT-0001', '0001'), sale('EVENT-0002', '0002'), refund('R-1', '0001')];
  const jsonl = rows.map((row) => JSON.stringify(row)).join('\n');
  const csv = '\uFEFFEvent ID,Event Type,Order ID,Amount,Currency\r\nEVENT-0001,sale,0001,19.99,USD\r\nEVENT-0002,sale,0002,19.99,USD\r\nR-1,refund,0001,2.45,USD\r\n';
  for (const text of [jsonl, JSON.stringify({ records: rows }), csv]) {
    const events = parseWorkflowSample(text);
    assert.equal(events[0].recordId, '0001');
    assert.equal(events[1].recordId, '0002');
    assert.deepEqual(runWorkflowChecks(events).counts, { pass: 4, fail: 0, blocked: 0 });
  }
});

test('CSV quoted commas, doubled quotes, and embedded line endings stay inside the field', () => {
  const data = 'event_id,event_type,order_id,amount,currency,ignored\r\n"event, ""one""",sale,0001,1.20,USD,"line 1\r\nline 2"';
  const [event] = parseWorkflowSample(data, 'csv');
  assert.equal(event.id, 'event, "one"');
  assert.equal(event.recordId, '0001');
  assert.deepEqual(event.state, { amount: '1.2', currency: 'USD' });
});

test('requires quoting unsafe numeric JSON IDs and preserves their quoted digits', () => {
  const unsafe = '[{"event_type":"sale","event_id":9007199254740993,"sale_id":9007199254740995,"amount":8,"currency":"USD"}]';
  const safe = unsafe.replace('9007199254740993', '"9007199254740993"').replace('9007199254740995', '"9007199254740995"');
  const unsafeEvents = parseWorkflowSample(unsafe);
  assert.deepEqual(runWorkflowChecks(unsafeEvents).counts, { pass: 0, fail: 0, blocked: 4 });
  assert.equal(unsafeEvents[0].id, '');
  assert.equal(unsafeEvents[0].recordId, '');
  const [event] = parseWorkflowSample(safe);
  assert.equal(event.id, '9007199254740993');
  assert.equal(event.recordId, '9007199254740995');
});

test('uses Gumroad USD cents without treating listing currency as settlement currency', () => {
  const [gross, change] = parseWorkflowSample(JSON.stringify([
    { sale_id: 'ORDER-UK', price: '1999', currency: 'GBP' },
    { sale_id: 'ORDER-UK', refund_id: 'REFUND-UK', refund_amount_cents: '-325', amount_usd: '19.99', currency: 'GBP' },
  ]));
  assert.deepEqual(gross.state, { amount: '19.99', currency: 'USD' });
  assert.deepEqual(change.state, { amount: '3.25', currency: 'USD' });
  assert.equal(gross.id, 'ORDER-UK');
  assert.equal(change.id, 'REFUND-UK');
  assert.equal(runWorkflowChecks([gross, change]).checks[2].status, 'PASS');
});

test('a conflicting same ID blocks instead of choosing an overwrite order', () => {
  const result = run([sale('SAME', 'ORDER-1', '10.00'), sale('SAME', 'ORDER-1', '10.01')]);
  assert.deepEqual(result.counts, { pass: 0, fail: 0, blocked: 4 });
  assert.match(result.checks[0].evidence, /same event ID/);
});

test('rejects malformed or ambiguous input without including raw sample values', () => {
  assert.throws(() => parseWorkflowSample('{private data', 'json'), /^Error: Invalid JSON\./);
  assert.throws(() => parseWorkflowSample('{private data', 'jsonl'), /^Error: Invalid JSON or JSONL\./);
  assert.throws(() => parseWorkflowSample('order id,order-id\n1,2', 'csv'), /unique and nonempty/);
  assert.throws(() => parseWorkflowSample('a,b\n"unclosed,field', 'csv'), /not closed/);
  assert.throws(() => parseWorkflowSample('a,b\n"closed"characters,b', 'csv'), /Invalid CSV quoting/);
  assert.throws(() => parseWorkflowSample('a,b\n1,2,3', 'csv'), /does not match the header/);
  assert.throws(() => parseWorkflowSample('{"events":[],"records":[]}'), /multiple record arrays/);
  assert.throws(() => parseWorkflowSample('[0]'), /array of record objects/);
  assert.throws(() => parseWorkflowSample('字'.repeat(90_000)), /256 KiB/);
});

test('the English copy report escapes user IDs and excludes fields unrelated to the replay', () => {
  const data = [
    { ...sale('<strong>& | `[name](bad)', 'A'), email: 'redacted@example.test', private_note: 'Ignored extra field' },
  ];
  const markdown = formatWorkflowMarkdown(run(data, 'naive'));
  assert.match(markdown, /Scope: Naive demonstration ledger in browser memory/);
  assert.match(markdown, /authorized test environment/);
  assert.match(markdown, /&lt;strong&gt;&amp; &#124; &#96;/);
  assert.ok(!markdown.includes('<strong>'));
  assert.ok(!markdown.includes('[name](bad)'));
  assert.ok(!markdown.includes('redacted@example.test'));
  assert.ok(!markdown.includes('Ignored extra field'));
});

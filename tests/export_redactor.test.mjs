import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { parseWorkflowSample, runWorkflowChecks } from '../services/workflow_checker_core.mjs';
import {
  ExportInputError, MAX_EXPORT_BYTES, redactExport, redactRecords,
} from '../services/export_redactor_core.mjs';

const page = readFileSync(new URL('../services/export-redactor.html', import.meta.url), 'utf8');
const moduleSource = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const presetSource = page.match(/<script type="application\/json" id="export-presets">([\s\S]*?)<\/script>/)[1];
const presets = JSON.parse(presetSource);
const salt = new Uint8Array(32).fill(7);
const email = 'sample.buyer@example.test';
const phone = '12025550101';
const token = (category, value) => createHmac('sha256', salt).update(category + '\0' + value).digest('hex').slice(0, 24);

test('both browser samples redact personal values and still pass the four workflow checks', async () => {
  assert.deepEqual(Object.keys(presets), ['shopify', 'gumroad']);
  for (const { text, format } of Object.values(presets)) {
    const { text: redacted, summary } = await redactExport(text, { format, salt });
    assert.doesNotMatch(redacted, /sample\.buyer@example\.test|Fixture Avery|42 Sample Lane|555-0101/i);
    assert.ok(redacted.includes('redacted-user-' + token('email', email) + '@example.test'));
    assert.ok(redacted.includes('redacted-phone-' + token('phone', phone)));
    assert.ok(summary.preservedFields.includes('sale_id'));
    assert.ok(summary.preservedFields.includes('refund_id'));
    assert.ok(summary.preservedFields.includes('currency'));
    assert.equal(summary.records, 3);
    assert.ok(summary.fields.some(({ field }) => field === 'email'));
    assert.deepEqual(runWorkflowChecks(parseWorkflowSample(redacted, format)).counts, { pass: 4, fail: 0, blocked: 0 });
    assert.doesNotMatch(JSON.stringify(summary), /sample\.buyer@example\.test|Fixture Avery|SYN-/);
  }
});

test('JSON and JSONL preserve unsafe integers, precise decimals, exponent syntax, and negative zero', async () => {
  const row = '{"sale_id":1861928374659182593,"refund_amount":2.50000000000000000001,"amount":2.80e+1,"price":-0,"email":"sample.buyer@example.test"}';
  for (const [format, value] of [['json', '{"events":[' + row + ']}'], ['jsonl', row + '\r\n' + row]]) {
    const { text, summary } = await redactExport(value, { format, salt });
    assert.match(text, /"sale_id":1861928374659182593/);
    assert.match(text, /"refund_amount":2\.50000000000000000001/);
    assert.match(text, /"amount":2\.80e\+1/);
    assert.match(text, /"price":-0/);
    assert.equal(summary.replacements, format === 'json' ? 1 : 2);
  }
  await assert.rejects(redactRecords({ sale_id: Number('1861928374659182593') }, { salt }), /unsafe number/);
});

test('joins remain deterministic for literal email IDs and lookup aliases rotate by session', async () => {
  const source = [
    { sale_id: email, buyerEmail: email.toUpperCase(), notes: 'Phone: ' + phone },
    { sale_id: email.toUpperCase(), receipt_email: email },
  ];
  const first = await redactRecords(source, { salt });
  const second = await redactRecords(source, { salt });
  assert.deepEqual(first, second);
  const address = 'redacted-user-' + token('email', email) + '@example.test';
  assert.equal(first.data[0].sale_id, address);
  assert.equal(first.data[1].sale_id, address);
  assert.equal(first.data[0].buyerEmail, first.data[1].receipt_email);
  assert.match(first.data[0].notes, new RegExp(token('phone', phone)));
  const third = await redactRecords(source, { salt: new Uint8Array(32).fill(8) });
  assert.notEqual(first.data[0].buyerEmail, third.data[0].buyerEmail);
});

test('CSV does not interpret IDs or amounts, preserves Shopify order numbers and handles quoted fields', async () => {
  const source = [
    'Name,Email,Financial Status,ID,amount,notes',
    '#13800138000,sample.buyer@example.test,paid,000321,28.00,"quote ""ok"",',
    'contact sample.buyer@example.test"',
  ].join('\r\n');
  const { text, summary } = await redactExport(source, { format: 'csv', salt });
  assert.match(text, /#13800138000,redacted-user-[\da-f]+@example\.test,paid,000321,28\.00,"quote ""ok"",\r\ncontact redacted-user-/);
  assert.equal(summary.records, 1);
  assert.equal(summary.replacements, 2);
});

test('JSON keys, nested fields and custom selectors use safe aliases and safe summary fields', async () => {
  const data = '{"sample.buyer@example.test":{"shippingAddress":{"city":"Sample City","country":"Sample Country"},"customCustomer":"Fixture Extra","__proto__":{"customCustomer":"Fixture Inner"}}}';
  const rules = { fields: { customCustomer: 'identifier' } };
  const { text, summary } = await redactExport(data, { format: 'json', salt, rules });
  const result = JSON.parse(text);
  const key = Object.keys(result)[0];
  assert.equal(key, 'redacted-user-' + token('email', email) + '@example.test');
  assert.ok(Object.hasOwn(result[key], '__proto__'));
  assert.equal({}.customCustomer, undefined);
  assert.match(result[key].shippingAddress.country, /^redacted-address-/);
  assert.ok(summary.fields.some(({ field, replacements }) => field === 'configured_field' && replacements === 2));
  assert.ok(summary.fields.some(({ field }) => field === 'shipping_address'));
  assert.doesNotMatch(text + JSON.stringify(summary), /sample\.buyer@example\.test|Sample City|Sample Country|Fixture Inner|Fixture Extra/);
});

test('invalid or overly large input fails without including source data', async () => {
  await assert.rejects(redactExport('{"email":"fixture-private-marker"', { format: 'json', salt }),
    (error) => error instanceof ExportInputError && !error.message.includes('fixture-private-marker'));
  await assert.rejects(redactExport('{"email":"A","email":"B"}', { format: 'json', salt }), /duplicate object keys/);
  await assert.rejects(redactExport('{"email":"A"}\n[]', { format: 'jsonl', salt }), /must be an object/);
  await assert.rejects(redactExport('sale_id,event_id\n1', { format: 'csv', salt }), /row width/);
  await assert.rejects(redactExport('sale_id,Sale ID\n1,2', { format: 'csv', salt }), /unique column names/);
  await assert.rejects(redactExport('"' + '测'.repeat(Math.floor(MAX_EXPORT_BYTES / 3) + 1) + '"', { format: 'json', salt }), /up to 2 MiB/);
  await assert.rejects(redactRecords({ sale_id: '001' }, { salt, rules: { fields: { sale_id: 'identifier' } } }), /protected transaction/);
});

test('strict CSP allows only the hashed runner, local core and text-safe output', () => {
  const expectedHash = createHash('sha256').update(moduleSource).digest('base64');
  const policy = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(policy.includes("script-src 'self' 'sha256-" + expectedHash + "';"));
  assert.ok(policy.includes("connect-src 'none';"));
  assert.ok(policy.includes("default-src 'none';"));
  assert.doesNotMatch(moduleSource, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  const canonical = '<link rel="canonical" href="https://z121245017-ai.github.io/services/export-redactor.html">';
  assert.doesNotMatch(page.replace(canonical, ''), /\s(?:src|href)=["'](?:https?:)?\/\//i);
  assert.match(moduleSource, /output\.value = result\.text/);
});

test('stale local reads cannot replace a newer result, and downloads contain only the redacted result', async () => {
  const element = () => ({
    actions: {}, dataset: {}, value: '', append() {}, replaceChildren() {}, setAttribute() {},
    addEventListener(type, action) { this.actions[type] = action; },
  });
  const buttons = Object.keys(presets).map((key) => ({ ...element(), dataset: { preset: key }, textContent: key }));
  const elements = new Map([...page.matchAll(/\bid="([^"]+)"/g)].map((match) => [match[1], element()]));
  elements.get('export-presets').textContent = presetSource;
  let download;
  let blob;
  const madeLink = { click() { download = this.download; } };
  const document = {
    getElementById: (id) => elements.get(id), querySelectorAll: () => buttons,
    createDocumentFragment: element, createElement: (tag) => tag === 'a' ? madeLink : element(),
    addEventListener() {},
  };
  runInNewContext(moduleSource.replace(/^    import [^\n]+\n/m, ''), {
    document, crypto: globalThis.crypto, TextEncoder, Blob, Uint8Array,
    setTimeout: (fn) => fn(),
    URL: { createObjectURL(value) { blob = value; return 'blob:local'; }, revokeObjectURL() {} },
    ExportInputError, MAX_EXPORT_BYTES, redactExport,
  });
  let resolveRead;
  const drop = elements.get('drop-zone').actions.drop({
    preventDefault() {},
    dataTransfer: { files: [{ name: 'fixture.csv', size: 100, text: () => new Promise((resolve) => { resolveRead = resolve; }) }] },
  });
  assert.equal(elements.get('download-export').disabled, true);
  await buttons[1].actions.click();
  resolveRead(presets.shopify.text);
  await drop;
  assert.match(elements.get('export-status').textContent, /^JSON · 3 records/);
  elements.get('download-export').actions.click();
  assert.equal(download, 'redacted-export.json');
  const contents = await blob.text();
  assert.match(contents, /"sale_id":"SYN-GR-701"/);
  assert.doesNotMatch(contents, /sample\.buyer@example\.test|42 Sample Lane/);
});

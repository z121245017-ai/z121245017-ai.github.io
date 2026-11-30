import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const steps = [
  'blueprint-auditor.html',
  'export-redactor.html',
  'reconcile-diff.html',
  'workflow-checker.html',
  'workflow-acceptance.html',
];

const serviceUrl = (name) => new URL('../services/' + name, import.meta.url);

test('the service index and all five workbench pages link forward and backward in the same order', () => {
  const index = readFileSync(serviceUrl('index.html'), 'utf8');
  const suite = index.match(/<section class="workbench-suite"[^>]*>([\s\S]*?)<\/section>/);
  assert.ok(suite, 'the services homepage has a dedicated suite');
  const suiteLinks = [...suite[1].matchAll(/<a[^>]*\bhref="\.\/([^"]+)"/g)].map(([, link]) => link);
  const migration = 'blueprint-auditor.html?preset=n8n-legacy-bundle';
  assert.deepEqual(suiteLinks.filter((link) => link !== migration), [steps.at(-1), ...steps.slice(0, -1)]);
  assert.ok(index.includes('href="./' + migration + '"'), 'the migration entry selects the approved preset');
  for (const name of steps) {
    const page = readFileSync(serviceUrl(name), 'utf8');
    const nav = page.match(/<nav[^>]*class="[^"]*\bworkbench-steps\b[^"]*"[^>]*>([\s\S]*?)<\/nav>/);
    assert.ok(nav, name + ' has step navigation');
    const anchors = [...nav[1].matchAll(/<a\b[^>]*>/g)].map(([anchor]) => anchor);
    const links = anchors.map((anchor) => anchor.match(/\bhref="\.\/([^"]+)"/)?.[1]);
    assert.deepEqual(links, steps, name);
    assert.deepEqual(links.filter((_, index) => /\baria-current="page"/.test(anchors[index])), [name]);
    for (const link of links) assert.match(readFileSync(serviceUrl(link), 'utf8'), /^<!doctype html>/i, link);
  }
});

test('shared navigation keeps the private tools on their original no-connect policies and hashes', () => {
  for (const name of steps) {
    const page = readFileSync(serviceUrl(name), 'utf8');
    const policy = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
    assert.ok(policy?.includes("connect-src 'none'"), name);
    assert.ok(policy?.includes("object-src 'none'"), name);
    if (name === 'workflow-acceptance.html') continue;
    assert.ok(policy.includes("default-src 'none'"), name);
    assert.doesNotMatch(policy, /script-src[^;]*unsafe-/);
    const script = page.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(script, name + ' has its local runner');
    assert.ok(policy.includes("'sha256-" + createHash('sha256').update(script).digest('base64') + "'"), name);
  }
});

test('the $59 pilot puts the sample and private actions before the technical details', () => {
  const page = readFileSync(serviceUrl('workflow-acceptance.html'), 'utf8');
  const pilot = page.match(/<section class="pilot-hero"[\s\S]+?<\/section>/)?.[0];
  assert.match(pilot, /Missing or duplicate orders in Airtable or Google Sheets\?/);
  assert.match(pilot, /Synthetic sample[\s\S]*EVENT-102[\s\S]*EVENT-101[\s\S]*REFUND-101/);
  assert.match(pilot, /href="#pilot-inquiry">Ask about my workflow/);
  assert.match(pilot, /href="#sample-report">See a sample report/);
  assert.ok(page.indexOf('id="pilot-inquiry"') < page.indexOf('id="sample-report"'));
  assert.match(page, /href="mailto:[^"]+\bbody=/);
  assert.match(page, /data-copy-pilot="address"/);
  assert.match(page, /data-copy-pilot="inquiry"/);
  assert.match(page, /id="pilot-copy-fallback"[^>]*readonly hidden/);
  const policy = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  const script = page.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  assert.match(policy, /connect-src 'none'/);
  assert.ok(policy.includes("script-src 'sha256-" + createHash('sha256').update(script).digest('base64') + "'"));
  assert.doesNotMatch(policy, /script-src[^;]*unsafe-/);
});

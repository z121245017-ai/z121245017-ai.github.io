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
  assert.deepEqual([...suite[1].matchAll(/<a[^>]*\bhref="\.\/([^"]+)"/g)].map(([, link]) => link),
    [steps.at(-1), ...steps.slice(0, -1)]);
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

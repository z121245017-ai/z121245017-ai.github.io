import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const steps = [
  'blueprint-auditor.html',
  'export-redactor.html',
  'reconcile-diff.html',
  'workflow-checker.html',
  'workflow-acceptance.html',
];

const serviceUrl = (name) => new URL('../services/' + name, import.meta.url);

test('all six service mastheads keep the same local NC mark on the portal link', () => {
  // Four tools only permit inline styles. Keep their embedded mark in sync with the services stylesheet.
  const markStyle = (css) => css.match(/\.brand-mark\s*\{([^}]+)\}/)?.[1].replace(/\s+/g, ' ').trim();
  const hubCss = readFileSync(serviceUrl('styles.css'), 'utf8');
  const reference = markStyle(hubCss);
  assert.ok(reference);
  for (const name of ['index.html', ...steps]) {
    const html = readFileSync(serviceUrl(name), 'utf8');
    const header = html.match(/<header\b[^>]*>([\s\S]+?)<\/header>/)?.[1];
    assert.match(header, /<a\b[^>]*href="\.\.\/"[^>]*>\s*<span class="brand-mark" aria-hidden="true">NC<\/span>[\s\S]*?NovaCraft Studio[\s\S]*?<\/a>/, name);
    const stylesheet = name === 'index.html' ? hubCss : html.match(/<style>([\s\S]*?)<\/style>/)[1];
    assert.equal(markStyle(stylesheet), reference, name);
    assert.match(stylesheet, /color-scheme:\s*dark\b/, name);
    assert.match(html, /connect-src 'none'/, name);
  }
});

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

test('the repair and verification offers put the sample and private inquiry before the technical report', () => {
  const page = readFileSync(serviceUrl('workflow-acceptance.html'), 'utf8');
  const pilot = page.match(/<section class="pilot-hero"[\s\S]+?<\/section>/)?.[0];
  assert.match(pilot, /Missing or duplicate orders in Airtable or Google Sheets\?/);
  assert.match(pilot, /\$149[\s\S]*\$59[\s\S]*\$0 upfront/);
  assert.match(pilot, /Synthetic sample[\s\S]*EVENT-102[\s\S]*EVENT-101[\s\S]*REFUND-101/);
  assert.match(pilot, /href="#pilot-inquiry">Ask about my workflow/);
  assert.match(pilot, /href="#sample-report">See a sample report/);
  assert.ok(pilot.indexOf('Synthetic sample') < pilot.indexOf('class="btn-row hero-actions"'));
  assert.ok(page.indexOf('id="pilot-inquiry"') < page.indexOf('id="sample-report"'));
  const offers = [...page.matchAll(/<label class="offer-card">([\s\S]+?)<\/label>/g)].map(([, card]) => card);
  assert.equal(offers.length, 2);
  assert.match(offers[0], /value="Fix \+ Proof \(\$149\)"[^>]* checked>/);
  assert.match(offers[0], /\$149<\/strong> fixed · \$0 upfront[\s\S]*authorized test workspace[\s\S]*event IDs[\s\S]*post-fix re-test/);
  assert.match(offers[1], /\$59<\/strong> fixed · \$0 upfront[\s\S]*agencies[\s\S]*PASS \/ FAIL \/ BLOCKED[\s\S]*re-test once/);
  assert.doesNotMatch(offers[1], /\bchecked\b/);
  assert.match(page, /Pay by PayPal or Base USDC after you accept/);
  assert.match(page, /Multi-system rebuilds and bulk historical data cleanup require a separate quote/);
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

test('mail and clipboard use the selected fixed-price service, including the manual-copy fallback', async () => {
  const page = readFileSync(serviceUrl('workflow-acceptance.html'), 'utf8');
  const link = { href: page.match(/id="pilot-email" href="([^"]+)"/)[1].replaceAll('&amp;', '&') };
  const original = new URL(link.href);
  const offers = [...page.matchAll(/name="pilot-plan" value="([^"]+)"/g)].map(([, value]) => value);
  assert.deepEqual(offers, ['Fix + Proof ($149)', 'Verification Only ($59)']);
  for (const price of ['$149', '$59']) assert.ok(original.searchParams.get('subject').includes(price));
  let choice = offers[0];
  const plans = new EventTarget();
  plans.querySelector = () => ({ value: choice });
  const feedback = {};
  const fallback = { focus() {}, select() { this.selected = true; } };
  const elements = { '#pilot-email': link, '#pilot-plans': plans, '#pilot-copy-feedback': feedback, '#pilot-copy-fallback': fallback };
  const buttons = ['inquiry', 'address'].map((kind) => ({
    dataset: { copyPilot: kind },
    addEventListener(type, callback) { assert.equal(type, 'click'); this.click = callback; },
  }));
  let copied;
  const clipboard = { async writeText(text) { copied = text; } };
  runInNewContext(page.match(/<script>([\s\S]+?)<\/script>/)[1], {
    URL, window: new EventTarget(), navigator: { clipboard },
    document: { querySelector: (selector) => elements[selector], querySelectorAll: () => buttons },
  });
  for (choice of offers) {
    plans.dispatchEvent(new Event('change'));
    const message = new URL(link.href);
    assert.equal(message.pathname, original.pathname);
    assert.ok(message.searchParams.get('subject').includes(choice));
    await buttons[0].click();
    assert.equal(copied, 'Preferred service: ' + choice + '\r\n' + original.searchParams.get('body'));
    assert.equal(message.searchParams.get('body'), copied);
    assert.match(copied, /omit production credentials and real customer data/);
  }
  await buttons[1].click();
  assert.equal(copied, original.pathname);
  clipboard.writeText = async () => { throw Error('Clipboard unavailable'); };
  await buttons[0].click();
  assert.equal(fallback.hidden, false);
  assert.equal(fallback.selected, true);
  assert.equal(fallback.value, new URL(link.href).searchParams.get('body'));
  choice = offers[0];
  plans.dispatchEvent(new Event('change'));
  assert.equal(fallback.hidden, true);
  assert.equal(feedback.textContent, '');
});

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import {
  AuditInputError, MAX_INPUT_BYTES, auditWorkflow, renderMarkdown,
} from '../services/blueprint_auditor_core.mjs';
import { renderBlueprintPrintReport } from '../services/printable_workflow_reports.mjs';

const page = readFileSync(new URL('../services/blueprint-auditor.html', import.meta.url), 'utf8');
const moduleSource = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const presetSource = page.match(/<script type="application\/json" id="blueprint-presets">([\s\S]*?)<\/script>/)[1];
const presets = JSON.parse(presetSource);
const singlePresets = ['make-risky', 'make-hardened', 'n8n-risky', 'n8n-hardened'];
const batchPreset = 'n8n-legacy-bundle';
const presetNames = [...singlePresets, batchPreset];

test('each browser preset has the promised rule coverage and review counts', () => {
  assert.deepEqual(Object.keys(presets), presetNames);
  for (const name of singlePresets) {
    const result = auditWorkflow(presets[name]);
    const platform = name.startsWith('n8n') ? 'n8n' : 'make';
    const risky = name.endsWith('-risky');
    assert.equal(result.platform, platform);
    assert.deepEqual([result.summary.risk, result.summary.manualReview], risky ? [5, 0] : [0, 2]);
    const risks = result.findings.filter(({ status }) => status === 'RISK');
    assert.deepEqual(risks.map(({ rule }) => rule).sort(), risky ? ['H1', 'H2', 'H3', 'H4', 'H5'] : []);
    const marker = 'fixture-only-' + platform + '-auth-marker';
    assert.ok(!JSON.stringify(result).includes(marker));
    assert.ok(!renderMarkdown(result).includes(marker));
    assert.ok(page.includes('data-preset="' + name + '"'));
  }
});

test('the synthetic bundle reports workflow positions and versioned upgrades separately from sync risks', () => {
  const result = auditWorkflow(presets[batchPreset]);
  assert.equal(result.kind, 'batch');
  assert.equal(result.summary.workflows, 2);
  assert.deepEqual(result.workflows.map(({ index }) => index), [1, 2]);
  assert.equal(result.summary.risk, result.workflows.reduce((sum, { result }) => sum + result.summary.risk, 0));
  assert.equal(result.upgrade.summary.blockers, result.workflows.reduce((sum, { result }) => sum + result.upgrade.summary.blockers, 0));
  assert.ok(result.workflows[0].result.upgrade.findings.some(({ rule, version }) => rule === 'U1' && version === '2.0'));
  assert.ok(result.workflows[1].result.upgrade.findings.some(({ rule, version }) => rule === 'U1' && version === '3.0'));
  assert.deepEqual(result.upgrade.instanceChecks.map(({ id }) => id), ['backups', 'database', 'container', 'publish']);
  assert.ok(page.includes('data-preset="' + batchPreset + '"'));
});

test('the HTML permits only the hashed runner and same-origin code, with network connections disabled', () => {
  const hash = createHash('sha256').update(moduleSource).digest('base64');
  const policy = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(policy.includes("script-src 'self' 'sha256-" + hash + "';"));
  assert.ok(policy.includes("connect-src 'none';"));
  assert.ok(policy.includes("default-src 'none';"));
  assert.ok(policy.includes("form-action 'none';"));
  assert.match(policy, /img-src 'self';/);
  assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="\.\.\/assets\/favicon\.svg">/);
  assert.match(moduleSource, /from '\.\/blueprint_auditor_core\.mjs'/);
  assert.doesNotMatch(moduleSource, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  const canonical = '<link rel="canonical" href="https://z121245017-ai.github.io/services/blueprint-auditor.html">';
  const support = 'href="https://support.n8n.io/article/how-do-i-prepare-for-n-8-n-3-0" target="_blank" rel="noopener noreferrer"';
  assert.ok(page.includes(support));
  assert.match(page, /n8n 1\.x support ends December 31, 2026/);
  assert.doesNotMatch(page.replace(canonical, '').replace(support, ''), /\s(?:src|href)=["'](?:https?:)?\/\//i);
});

test('malformed JSON and over-limit byte input fail without echoing their contents', () => {
  const malformed = '{"body":"do-not-disclose-this-marker"';
  assert.throws(() => auditWorkflow(malformed),
    (error) => error instanceof AuditInputError && !error.message.includes('do-not-disclose-this-marker'));
  const oversized = '"' + '测'.repeat(Math.floor(MAX_INPUT_BYTES / 3) + 1) + '"';
  assert.ok(oversized.length < MAX_INPUT_BYTES);
  assert.throws(() => auditWorkflow(oversized), /up to 2 MiB/);
});

// Execute the page runner with a minimal DOM to test input routing and result state.
function mountPage(clipboard, search = '') {
  function element() {
    const actions = {};
    return {
      actions, value: '', textContent: '', dataset: {}, children: [],
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      setAttribute() {},
      addEventListener(name, handler) { actions[name] = handler; },
      focus() {},
      select() {},
    };
  }
  const buttons = presetNames.map((name) => {
    const button = element();
    button.dataset.preset = name;
    button.textContent = name;
    return button;
  });
  const elements = new Map([...page.matchAll(/\bid="([^"]+)"/g)].map((match) => [match[1], element()]));
  elements.get('blueprint-presets').textContent = presetSource;
  const document = {
    documentElement: { lang: 'en' },
    getElementById: (id) => elements.get(id),
    querySelectorAll: (selector) => selector === '[data-preset]' ? buttons : [],
    createElement: element,
    createDocumentFragment: element,
    addEventListener() {},
  };
  runInNewContext(moduleSource.replace(/^    import [^\n]+\n/gm, ''), {
    document, navigator: { clipboard }, location: { search }, URLSearchParams, setTimeout, clearTimeout,
    AuditInputError, MAX_INPUT_BYTES, auditWorkflow, renderMarkdown, renderBlueprintPrintReport,
  });
  return { elements, buttons, document };
}

test('upgrade deep links load a known synthetic preset and surface its blockers before the input', () => {
  const { elements } = mountPage({}, '?preset=n8n-legacy-bundle');
  assert.match(elements.get('run-context').textContent, /^Synthetic sample/);
  assert.equal(elements.get('sample-findings').hidden, false);
  assert.match(elements.get('summary').textContent, /2 workflows.*upgrade blockers/);
  assert.equal(elements.get('sample-blockers').children.length, auditWorkflow(presets[batchPreset]).upgrade.summary.blockers);
  assert.match(JSON.stringify(elements.get('sample-blockers').children), /v2\.0/);
  assert.match(JSON.stringify(elements.get('sample-blockers').children), /v3\.0/);
  assert.ok(page.indexOf('id="results"') < page.indexOf('id="audit-input"'));
  elements.get('blueprint-input').value = presets[batchPreset];
  elements.get('run-audit').actions.click();
  assert.equal(elements.get('run-context').textContent, 'Pasted JSON');
  assert.equal(elements.get('sample-findings').hidden, true);
  assert.equal(elements.get('sample-blockers').children.length, 0);
  assert.equal(elements.get('upgrade-results').hidden, false);
});

test('unknown preset queries fall back to the default sample without echoing query text', () => {
  const { elements } = mountPage({}, '?preset=%3Cimg%3E');
  assert.equal(elements.get('run-context').textContent, 'Synthetic sample · make-risky');
  assert.match(elements.get('summary').textContent, /^Make/);
  assert.equal(elements.get('sample-findings').hidden, true);
});

test('credential and markup in node text never enter result rows or copied Markdown', async () => {
  let copied;
  const { elements } = mountPage({ async writeText(text) { copied = text; } });
  const workflow = {
    nodes: [
      {
        name: '<img src=x onerror=void(0)>',
        type: 'n8n-nodes-base.httpRequest',
        parameters: { headerParameters: { parameters: [{ name: 'Authorization', value: 'Bearer fixture-private-marker' }] } },
      },
    ],
    connections: {},
  };
  elements.get('blueprint-input').value = JSON.stringify(workflow);
  elements.get('run-audit').actions.click();
  const rows = JSON.stringify(elements.get('result-rows').children);
  assert.match(rows, /H4/);
  assert.match(rows, /node 1/i);
  assert.doesNotMatch(rows, /<img|fixture-private-marker/);
  await elements.get('copy-report').actions.click();
  assert.match(copied, /^# Workflow blueprint audit/);
  assert.match(copied, /H4/);
  assert.doesNotMatch(copied, /<img|fixture-private-marker/);
});

test('a late file read cannot replace newer results and oversized files are not read', async () => {
  const { elements, buttons } = mountPage({});
  const drop = (file) => elements.get('drop-zone').actions.drop({
    dataTransfer: { files: [file] }, preventDefault() {},
  });
  let resolveFile;
  drop({
    name: 'fixture.json',
    size: 100,
    text: () => new Promise((resolve) => { resolveFile = resolve; }),
  });
  assert.equal(elements.get('copy-report').disabled, true);
  buttons[3].actions.click();
  resolveFile(presets['make-risky']);
  await new Promise(setImmediate);
  assert.match(elements.get('summary').textContent, /n8n.*0 risk signals.*2 manual review/);

  let read = false;
  drop({ name: 'oversized.json', size: MAX_INPUT_BYTES + 1, text() { read = true; } });
  assert.equal(read, false);
  assert.equal(elements.get('copy-report').disabled, true);
  assert.match(elements.get('summary').textContent, /up to 2 MiB/);
});

test('the runner shows the batch totals and the selected workflow, then resets to single Make results', async () => {
  let copied;
  const { elements, buttons, document } = mountPage({ async writeText(text) { copied = text; } });
  const clickPreset = (name) => buttons.find((button) => button.dataset.preset === name).actions.click();
  clickPreset(batchPreset);
  assert.equal(elements.get('batch-overview').hidden, false);
  assert.equal(elements.get('instance-checks').hidden, false);
  assert.match(elements.get('summary').textContent, /2 workflows.*upgrade blocker/);
  assert.match(elements.get('upgrade-summary').textContent, /^Workflow 1/);
  const [, second] = elements.get('batch-workflows').children[0].children;
  second.children[0].actions.click();
  assert.match(elements.get('upgrade-summary').textContent, /^Workflow 2/);
  assert.match(JSON.stringify(elements.get('upgrade-rows').children), /v3\.0/);
  const locale = elements.get('audit-language');
  locale.value = 'zh';
  locale.actions.change();
  assert.equal(document.documentElement.lang, 'zh-Hans');
  assert.match(elements.get('summary').textContent, /2 条工作流.*升级阻断/);
  assert.match(elements.get('upgrade-summary').textContent, /^工作流 2/);
  await elements.get('copy-report').actions.click();
  assert.match(copied, /Workflow 1/);
  assert.match(copied, /Workflow 2/);
  clickPreset('make-hardened');
  assert.equal(elements.get('batch-overview').hidden, true);
  assert.equal(elements.get('upgrade-results').hidden, true);
  assert.equal(elements.get('instance-checks').hidden, true);
  assert.match(elements.get('summary').textContent, /^Make/);
});

test('the offline printable audit respects locale and groups both workflows and instance checks', () => {
  const result = auditWorkflow(presets[batchPreset]);
  const english = renderBlueprintPrintReport(result, { synthetic: true });
  const chinese = renderBlueprintPrintReport(result, { language: 'zh', synthetic: true });
  assert.match(english, /<html lang="en">/);
  assert.match(english, /Synthetic example[\s\S]*Redaction: raw exports are excluded/);
  assert.match(chinese, /<html lang="zh-Hans">/);
  assert.match(chinese, /合成样例[\s\S]*脱敏状态/);
  for (const html of [english, chinese]) {
    assert.equal([...html.matchAll(/<h3>[^<]+H1–H5<\/h3>/g)].length, 2);
    assert.equal([...html.matchAll(/<h3>[^<]+U1–U8<\/h3>/g)].length, 2);
    assert.equal([...html.matchAll(/<li>/g)].length, 4);
    assert.match(html, /@media print/);
    assert.match(html, /script-src 'none'/);
    assert.doesNotMatch(html, /<(?:script|link|iframe|img)\b|\b(?:src|href)=|url\(/i);
  }
  assert.match(english, /<h2>Workflow 1<\/h2>[\s\S]*<h2>Workflow 2<\/h2>[\s\S]*<h2>Instance-level checks<\/h2>/);
  assert.match(chinese, /<h2>工作流 1<\/h2>[\s\S]*<h2>工作流 2<\/h2>[\s\S]*<h2>实例级人工复核<\/h2>/);
  const make = renderBlueprintPrintReport(auditWorkflow(presets['make-risky']));
  assert.doesNotMatch(make, /<h3>n8n upgrade checks|Instance-level checks|fixture-only-make-auth-marker/i);
  for (const rule of ['H1', 'H2', 'H3', 'H4', 'H5']) assert.match(make, new RegExp('<td>' + rule));
  const wide = auditWorkflow(presets['make-risky']);
  wide.findings.push(wide.findings[0]);
  assert.match(renderBlueprintPrintReport(wide), /1 additional finding in the workbench/);
});

test('printable audit escapes all dynamic text independently of the scanner', () => {
  const result = auditWorkflow(presets['make-risky']);
  result.findings[0].node.label = '<script>&"</script>' + "'";
  const html = renderBlueprintPrintReport(result);
  assert.match(html, /&lt;script&gt;&amp;&quot;&lt;\/script&gt;&#39;/);
  assert.doesNotMatch(html, /<\/?script\b/i);
});

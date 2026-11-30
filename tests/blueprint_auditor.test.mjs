import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import {
  AuditInputError, MAX_INPUT_BYTES, auditWorkflow, renderMarkdown,
} from '../services/blueprint_auditor_core.mjs';

const page = readFileSync(new URL('../services/blueprint-auditor.html', import.meta.url), 'utf8');
const moduleSource = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const presetSource = page.match(/<script type="application\/json" id="blueprint-presets">([\s\S]*?)<\/script>/)[1];
const presets = JSON.parse(presetSource);
const presetNames = ['make-risky', 'make-hardened', 'n8n-risky', 'n8n-hardened'];

test('each browser preset has the promised rule coverage and review counts', () => {
  assert.deepEqual(Object.keys(presets), presetNames);
  for (const name of presetNames) {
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

test('the HTML permits only the hashed runner and same-origin code, with network connections disabled', () => {
  const hash = createHash('sha256').update(moduleSource).digest('base64');
  const policy = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(policy.includes("script-src 'self' 'sha256-" + hash + "';"));
  assert.ok(policy.includes("connect-src 'none';"));
  assert.ok(policy.includes("default-src 'none';"));
  assert.ok(policy.includes("form-action 'none';"));
  assert.match(moduleSource, /from '\.\/blueprint_auditor_core\.mjs'/);
  assert.doesNotMatch(moduleSource, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  const canonical = '<link rel="canonical" href="https://z121245017-ai.github.io/services/blueprint-auditor.html">';
  assert.doesNotMatch(page.replace(canonical, ''), /\s(?:src|href)=["'](?:https?:)?\/\//i);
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
function mountPage(clipboard) {
  function element() {
    const actions = {};
    return {
      actions, value: '', textContent: '', dataset: {}, children: [],
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      setAttribute() {},
      addEventListener(name, handler) { actions[name] = handler; },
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
    getElementById: (id) => elements.get(id),
    querySelectorAll: () => buttons,
    createElement: element,
    createDocumentFragment: element,
    addEventListener() {},
  };
  runInNewContext(moduleSource.replace(/^    import [^\n]+\n/m, ''), {
    document, navigator: { clipboard }, setTimeout, clearTimeout,
    AuditInputError, MAX_INPUT_BYTES, auditWorkflow, renderMarkdown,
  });
  return { elements, buttons };
}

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

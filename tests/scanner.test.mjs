import test from 'node:test';
import assert from 'node:assert/strict';
import { scanManifestText, evaluateLicenseRisk, SCANNER_PRESETS } from '../assets/scanner.mjs';
import { MCP_SERVERS, WEB_WORKBENCHES } from '../assets/catalog.mjs';

test('evaluateLicenseRisk flags SaaS copyleft and commercial-restricted SPDX identifiers while respecting OR elections', () => {
  assert.equal(evaluateLicenseRisk('AGPL-3.0-only').level, 'critical');
  assert.equal(evaluateLicenseRisk('SSPL-1.0').level, 'critical');
  assert.equal(evaluateLicenseRisk('BUSL-1.1').level, 'critical');
  assert.equal(evaluateLicenseRisk('GPL-3.0-or-later').level, 'critical');
  assert.equal(evaluateLicenseRisk('LGPL-2.1-only').level, 'warn');
  assert.equal(evaluateLicenseRisk('MPL-2.0').level, 'warn');
  assert.equal(evaluateLicenseRisk('MIT').level, 'ok');

  const dualOr = evaluateLicenseRisk('(MIT OR AGPL-3.0-only)');
  assert.equal(dualOr.level, 'dual_permissive');
  assert.equal(dualOr.code, 'MIT');

  const dualAnd = evaluateLicenseRisk('(MIT AND AGPL-3.0-only)');
  assert.equal(dualAnd.level, 'critical');
});

test('scanManifestText detects postinstall remote shell, wildcard *, and git+http:// in Sample 1 preset', () => {
  const res = scanManifestText(SCANNER_PRESETS.saas_package_json.content);
  assert.equal(res.ok, true);
  assert.equal(res.verdict, 'BLOCK');
  assert.equal(res.format, 'package.json');
  assert.ok(res.counts.critical >= 4, `expected >=4 critical findings, got ${res.counts.critical}`);

  const ruleIds = new Set(res.findings.map((f) => f.ruleId));
  assert.ok(ruleIds.has('LIFECYCLE_REMOTE_SHELL'), 'should flag curl|sh postinstall and node -e preinstall');
  assert.ok(ruleIds.has('UNPINNED_WILDCARD_SPEC'), 'should flag * and latest dependency specs');
  assert.ok(ruleIds.has('UNENCRYPTED_HTTP_DEP'), 'should flag git+http:// dependency');
  assert.ok(ruleIds.has('LOCAL_PATH_SPEC'), 'should flag file:../ local path dependency');
});

test('scanManifestText detects AGPL-3.0, BUSL-1.1, SSPL-1.0, plaintext HTTP tarball, and hasInstallScript in Sample 2 lockfile v3', () => {
  const res = scanManifestText(SCANNER_PRESETS.contaminated_lockfile.content);
  assert.equal(res.ok, true);
  assert.equal(res.verdict, 'BLOCK');
  assert.equal(res.format, 'package-lock.json (v3)');
  assert.equal(res.scannedPackages, 7);

  const ruleIds = new Set(res.findings.map((f) => f.ruleId));
  assert.ok(ruleIds.has('SAAS_COPYLEFT_LICENSE'), 'should flag AGPL/BUSL/SSPL packages');
  assert.ok(ruleIds.has('LOCKFILE_INSECURE_RESOLVED'), 'should flag plaintext http:// resolved tarball');
  assert.ok(ruleIds.has('MISSING_SRI_INTEGRITY'), 'should flag missing sha512 integrity');
  assert.ok(ruleIds.has('LIFECYCLE_AUTO_HOOK'), 'should flag transitive dependency postinstall');
  assert.ok(ruleIds.has('DUAL_LICENSE_PERMISSIVE_CHOICE'), 'should note permissive MIT branch on (MIT OR AGPL-3.0-only)');
});

test('scanManifestText passes clean pinned baseline with zero critical or warn issues', () => {
  const res = scanManifestText(SCANNER_PRESETS.clean_baseline.content);
  assert.equal(res.ok, true);
  assert.equal(res.verdict, 'PASS');
  assert.equal(res.counts.critical, 0);
  assert.equal(res.counts.warn, 0);
});

test('scanManifestText handles empty input, malformed JSON, and lockfile v1 without throwing', () => {
  const emptyRes = scanManifestText('   ');
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.verdict, 'EMPTY');

  const badRes = scanManifestText('{ "name": "broken", }');
  assert.equal(badRes.ok, false);
  assert.equal(badRes.verdict, 'INVALID_JSON');

  const lockV1 = JSON.stringify({
    name: 'legacy-service',
    lockfileVersion: 1,
    dependencies: {
      'old-tarball': {
        version: '1.0.0',
        resolved: 'http://mirror.pkg-mirror.example/old-tarball-1.0.0.tgz'
      }
    }
  });
  const v1Res = scanManifestText(lockV1);
  assert.equal(v1Res.ok, true);
  assert.equal(v1Res.verdict, 'BLOCK');
  assert.equal(v1Res.counts.critical, 1);
  assert.equal(v1Res.counts.warn, 1);
});

test('catalog exports all 21 containerized MCP servers, 16 @v1 Actions, and 11 live web workbenches', () => {
  assert.equal(MCP_SERVERS.length, 21);
  const expectedMcpSlugs = [
    'qrvault-mcp',
    'lockshield-mcp',
    'seedmask-mcp',
    'pdfvault-mcp',
    'pixelvault-mcp',
    'ledgerbridge-mcp',
    'jsonsafe-mcp',
    'forge-blastguard',
    'novacraft-mcp',
    'zerolock-mcp',
    'apishield-mcp',
    'envguard-mcp',
    'certguard-mcp',
    'cleanhar-mcp',
    'clausediff-mcp',
    'tokendiet-mcp',
    'subcraft-mcp',
    'postman-escape-mcp',
    'qnx-kev-mcp-inspector',
    'cardspecter',
    'novacraft-x402-api'
  ];
  const actualSlugs = new Set(MCP_SERVERS.map((s) => s.slug));
  for (const slug of expectedMcpSlugs) {
    assert.ok(actualSlugs.has(slug), `missing MCP server slug: ${slug}`);
  }
  const actionCount = MCP_SERVERS.filter((s) => s.hasActionV1).length;
  assert.equal(actionCount, 16);

  assert.equal(WEB_WORKBENCHES.length, 11);
  const urls = WEB_WORKBENCHES.map((w) => w.liveUrl);
  assert.ok(urls.includes('https://z121245017-ai.github.io/forge-blastguard/'));
  assert.ok(urls.includes('https://jqsnsdxyin.app.weavefox.cn'));
  assert.ok(urls.includes('https://novacraft-x402-api-981337528602.us-central1.run.app/.well-known/x402.json'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/cardspecter/'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/qnx-kev-mcp-inspector/'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/signal-relay-daily/'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/pm-amm-risk-desk/'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/veilfactor/'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/celo-corridor-agent/'));
  assert.ok(urls.includes('https://z121245017-ai.github.io/crosstape-desk/'));
});

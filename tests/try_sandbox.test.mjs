import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAYMENT_CONFIG,
  PRO_SKUS,
  SANDBOX_SAMPLES,
  SANDBOX_TOOLS,
  runLockShield,
  runJsonSafe,
  runZeroLock,
  runSeedMask,
  runQrVault,
  renderWalletQrSvg,
  runVaultInspector,
  buildSampleLeakyJpegBytes,
  buildSampleLeakyPngBytes,
  buildSampleForensicPdfBytes,
  buildOrderReceipt
} from '../try/sandbox_core.mjs';

test('1. Sandbox registry exports all 6 live tools, valid Pro SKUs ($6.90-$29.00), and verified settlement wallet', () => {
  assert.equal(SANDBOX_TOOLS.length, 6);
  assert.equal(PAYMENT_CONFIG.walletAddress, '0x445F7447532d3e9300194E289C7C023A5f3CFc9E');
  assert.equal(PRO_SKUS[0].id, 'bundle-all-8');
  assert.equal(PRO_SKUS[0].priceUsd, '29.00');
  for (const tool of SANDBOX_TOOLS) {
    assert.ok(tool.cliNpx.includes('npx -y github:z121245017-ai/'));
    assert.ok(tool.dockerCmd.includes('docker build'));
    assert.ok(tool.actionYaml.includes('@v1'));
  }
});

test('2. LockShield detects AGPL-3.0 dependencies and postinstall remote shell hooks in package.json sample', () => {
  const res = runLockShield(SANDBOX_SAMPLES.lockshield.package_json.content);
  assert.equal(res.ok, true);
  assert.equal(res.format, 'package.json');
  assert.equal(res.verdict, 'BLOCK');
  assert.ok(res.criticalCount >= 3);
  const codes = new Set(res.findings.map((f) => f.code));
  assert.ok(codes.has('KNOWN_COPYLEFT_DEPENDENCY'));
  assert.ok(codes.has('LIFECYCLE_REMOTE_SHELL'));
});

test('3. LockShield parses Rust Cargo.lock and flags BUSL-1.1 / AGPL-3.0 contamination + HTTP git source', () => {
  const res = runLockShield(SANDBOX_SAMPLES.lockshield.cargo_lock.content);
  assert.equal(res.ok, true);
  assert.equal(res.format, 'cargo-lock');
  assert.equal(res.verdict, 'BLOCK');
  assert.ok(res.findings.some((f) => f.code.includes('LICENSE_')));
});

test('4. LockShield parses Python uv.lock and flags AGPL-3.0, SSPL-1.0, and BUSL-1.1 SaaS blockers', () => {
  const res = runLockShield(SANDBOX_SAMPLES.lockshield.uv_lock.content);
  assert.equal(res.ok, true);
  assert.equal(res.format, 'uv-lock');
  assert.equal(res.verdict, 'BLOCK');
  assert.ok(res.criticalCount >= 3);
});

test('5. JsonSafe exposes silent IEEE-754 float64 corruption in standard JSON.parse() and infers TS + Zod schemas', () => {
  const res = runJsonSafe(SANDBOX_SAMPLES.jsonsafe.snowflake_webhook.content);
  assert.equal(res.ok, true);
  assert.equal(res.format, 'json');
  assert.ok(res.corruptionDiffs.length >= 3);
  const first = res.corruptionDiffs[0];
  assert.equal(first.exactLiteral, '1861928374659182593');
  assert.notEqual(first.standardJsonParseResult, first.exactLiteral);
  assert.equal(first.corrupted, true);
  assert.match(res.typescriptSchema, /interface WebhookPayload/);
  assert.match(res.zodSchema, /z\.object/);
});

test('6. JsonSafe handles multi-row JSONL trace streams and infers optional/nullable fields cleanly', () => {
  const res = runJsonSafe(SANDBOX_SAMPLES.jsonsafe.discord_events.content);
  assert.equal(res.ok, true);
  assert.equal(res.format, 'jsonl');
  assert.equal(res.rowCount, 2);
  assert.ok(res.corruptionDiffs.length >= 2);
  assert.match(res.typescriptSchema, /retry_after_sec\?:/);
});

test('7. ZeroLock flags PostgreSQL ACCESS EXCLUSIVE table rewrites and generates Expand/Contract SQL', () => {
  const res = runZeroLock(SANDBOX_SAMPLES.zerolock.pg_hazard.content);
  assert.equal(res.ok, true);
  assert.equal(res.dialect, 'pg');
  assert.equal(res.hasAccessExclusive, true);
  assert.ok(res.criticalCount >= 2);
  assert.match(res.phase1ExpandSql, /CONCURRENTLY|NOT VALID/);
});

test('8. ZeroLock audits MySQL 8.0 ALTER TABLE statements for blocking MDL / table-copy operations', () => {
  const res = runZeroLock(SANDBOX_SAMPLES.zerolock.mysql_hazard.content);
  assert.equal(res.ok, true);
  assert.equal(res.dialect, 'mysql');
  assert.ok(res.findings.length >= 1);
  assert.match(res.phase1ExpandSql, /ALGORITHM=/i);
});

test('9. SeedMask preserves cross-table foreign key joins and produces Luhn + GB 11643 Mod 11-2 valid tokens', () => {
  const res = runSeedMask(SANDBOX_SAMPLES.seedmask.sql_dump.content, {
    salt: 'unit-test-fixed-salt-99'
  });
  assert.equal(res.ok, true);
  assert.ok(res.totalPiiScrubbed >= 6);
  assert.equal(res.checksumProof.allCardsLuhnValid, true);
  assert.equal(res.checksumProof.allIdsMod11Valid, true);
  assert.ok(res.checksumProof.syntheticCardCount >= 2);
  assert.ok(res.checksumProof.syntheticIdCount >= 2);
  assert.ok(res.checksumProof.preservedJoinCount >= 3, 'same customer email across 2 tables should map identically');
  assert.ok(!res.sanitizedOutput.includes('founder.chen@novapay-live.io'));
});

test('10. QrVault flags 14-day expiring dynamic-QR ransom hosts, strips utm_* tracking params, and compiles static SVG', () => {
  const res = runQrVault(SANDBOX_SAMPLES.qrvault.ransom_dynamic.content);
  assert.equal(res.ok, true);
  assert.ok(res.ransomCatalogSize >= 60);
  assert.equal(res.riskLevel, 'CRITICAL');
  assert.equal(res.isPermanentSafe, false);
  assert.ok(res.findings.some((f) => f.id === 'RANSOM_DYNAMIC_QR_TRAP'));
  assert.ok(res.removedTrackingParams.includes('utm_source'));
  assert.ok(res.svgMarkup.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));

  const walletSvg = renderWalletQrSvg();
  assert.ok(walletSvg.includes('<path d="M'));
});

test('11. Vault Inspector scans local JPEG & PNG ArrayBuffers for EXIF GPS, ComfyUI workflow JSON, and post-EOF aCropalypse tails', async () => {
  const jpegBytes = buildSampleLeakyJpegBytes();
  const imgRes = await runVaultInspector(jpegBytes.buffer, 'evidence_photo.jpg');
  assert.equal(imgRes.ok, true);
  assert.equal(imgRes.inspectorKind, 'image');
  assert.equal(imgRes.format, 'jpeg');
  assert.equal(imgRes.hasGps, true);
  assert.ok(imgRes.trailingBytes > 20);
  assert.equal(imgRes.pixelParityIdentical, true);

  const pngBytes = buildSampleLeakyPngBytes();
  const pngRes = await runVaultInspector(pngBytes, 'comfy_capture.png');
  assert.equal(pngRes.ok, true);
  assert.equal(pngRes.format, 'png');
  assert.equal(pngRes.hasAiWorkflow, true);
  assert.ok(pngRes.trailingBytes > 50);
});

test('12. Vault Inspector scans local PDF ArrayBuffers for multi-%%EOF ghost revisions, fake redactions, and OS path leaks', async () => {
  const pdfBytes = await buildSampleForensicPdfBytes();
  const pdfRes = await runVaultInspector(pdfBytes.buffer, 'redacted_deal_terms.pdf');
  assert.equal(pdfRes.ok, true);
  assert.equal(pdfRes.inspectorKind, 'pdf');
  assert.equal(pdfRes.riskLevel, 'CRITICAL');
  assert.equal(pdfRes.eofCount, 2);
  assert.ok(pdfRes.fakeRedactionCount >= 1);
  assert.ok(pdfRes.osPathLeaks.length >= 1);
});

test('13. buildOrderReceipt generates verifiable Markdown receipt and pre-filled GitHub fulfillment issue URL', () => {
  const receipt = buildOrderReceipt({
    skuId: 'lockshield-pro',
    networkId: 'base-usdc',
    txHash: '0x9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9911',
    contactHandle: '@alice-sec'
  });
  assert.equal(receipt.sku.priceUsd, '9.90');
  assert.ok(receipt.markdown.includes(PAYMENT_CONFIG.walletAddress));
  assert.ok(receipt.markdown.includes('0x9a8b7c6d5e4f'));
  assert.ok(receipt.issueUrl.startsWith('https://github.com/z121245017-ai/z121245017-ai.github.io/issues/new?'));
});

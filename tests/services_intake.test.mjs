import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildPilotScopePlan, SERVICES_PAYMENT_CONFIG } from '../services/pilots_core.mjs';

test('public issue prefill never includes buyer free text, even with privacy mode off', () => {
  const targetSummary = 'Private staging: https://internal.example.invalid/ and buyer@example.invalid';
  const contactChannel = 'buyer@example.invalid';

  for (const redactPublicIssue of [true, false]) {
    for (const lang of ['en', 'zh']) {
      const plan = buildPilotScopePlan({ targetSummary, contactChannel, redactPublicIssue, lang });
      const defaultPlan = buildPilotScopePlan({ redactPublicIssue, lang });
      const query = new URL(plan.issueUrl).searchParams;
      assert.equal(query.get('title'), plan.issueTitle);
      assert.equal(query.get('body'), plan.publicIssueBody);
      assert.equal(plan.issueUrl, defaultPlan.issueUrl);
      assert.match(plan.publicIssueBody, /Shared privately by email/);
      assert.doesNotMatch(plan.publicIssueBody, /buyer@example\.invalid|internal\.example\.invalid/);
      assert.ok(plan.briefMarkdown.includes(targetSummary));
      assert.ok(plan.briefMarkdown.includes(contactChannel));
    }
  }
});

test('commercial invoice is the default; wallet details require an on-chain choice', () => {
  for (const settlementId of [undefined, 'unsupported']) {
    const plan = buildPilotScopePlan({ settlementId });
    assert.equal(plan.settlement.id, 'commercial-invoice');
    assert.equal(plan.settlement.kind, 'invoice');
    assert.ok(!plan.briefMarkdown.includes(SERVICES_PAYMENT_CONFIG.walletAddress));
  }
  const chainPlan = buildPilotScopePlan({ settlementId: 'base-usdc' });
  assert.equal(chainPlan.settlement.kind, 'onchain');
  assert.ok(chainPlan.briefMarkdown.includes(SERVICES_PAYMENT_CONFIG.walletAddress));
  assert.ok(!chainPlan.issueUrl.includes(SERVICES_PAYMENT_CONFIG.walletAddress));
});

test('the landing page offers private email and both copy actions before any public intake', () => {
  const page = readFileSync(new URL('../services/index.html', import.meta.url), 'utf8');
  const publicAction = page.indexOf('id="openIntakeIssueBtn"');
  assert.ok(publicAction > 0);
  for (const id of ['workflowEmailLink', 'copyWorkflowInquiryBtn', 'copyWorkflowEmailBtn', 'emailIntakeBtn', 'copyBriefMainBtn']) {
    const index = page.indexOf('id="' + id + '"');
    assert.ok(index >= 0 && index < publicAction, id);
  }
  assert.match(page, /id="workflowEmailLink" href="mailto:/);
  assert.match(page, /class="settlement-wallet-row hidden" id="onchainWalletRow"/);
  assert.doesNotMatch(page, /Interactive Sandbox \(6 Tools\)|6-Tool Interactive Sandbox/);
  assert.match(page, /connect-src 'none'/);
});

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value ?? '—').replace(/[&<>"']/g, (char) => ENTITIES[char]);
const cellText = (values, separator = ' · ') => values.filter((value) => value !== null && value !== undefined).join(separator) || '—';

const STYLE = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #eef2ee; color: #172d25; font: 15px/1.45 system-ui, sans-serif; overflow-wrap: anywhere; }
  main { width: min(100% - 24px, 900px); margin: 24px auto; padding: clamp(12px, 4vw, 30px); background: #fff; }
  h1, h2, h3 { margin: 0 0 5px; line-height: 1.2; }
  h1 { font-size: clamp(25px, 6vw, 34px); }
  h2 { margin-top: 18px; font-size: 19px; }
  h3 { margin-top: 12px; font-size: 15px; }
  p { margin: 4px 0; }
  ul { margin: 5px 0; padding-left: 20px; }
  header { border-bottom: 2px solid #295b46; padding-bottom: 9px; }
  .scope, .note { color: #354d42; font-size: .88em; }
  table { width: 100%; table-layout: fixed; border-collapse: collapse; margin: 6px 0 3px; }
  th, td { padding: .38em; text-align: left; vertical-align: top; border-bottom: 1px solid #a4b6ae; }
  thead th { background: #ebf2ed; }
  .finding-evidence th:last-child { width: 56%; }
  .difference-evidence th:last-child { width: 50%; }
  td { white-space: pre-line; }
  @page { margin: 12mm; }
  @media print {
    body { color: #000; background: #fff; font-size: 9pt; line-height: 1.25; }
    main { width: auto; margin: 0; padding: 0; }
    header { padding-bottom: 6px; }
    h1 { font-size: 20pt; }
    h2 { margin-top: 8px; font-size: 12pt; }
    h3 { margin-top: 7px; font-size: 10pt; }
    h1, h2, h3 { margin-bottom: 3px; break-after: avoid; }
    .scope, .note { color: inherit; }
    table { margin: 4px 0 2px; }
    tr { break-inside: avoid; }
    thead { display: table-header-group; }
    td, th { padding: 2px 4px; }
  }
`;

function documentHtml(title, lang, contents) {
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; connect-src 'none'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <title>${escape(title)}</title>
  <style>${STYLE}</style>
</head>
<body><main>${contents}</main></body>
</html>
`;
}

// Every dynamic value is text content. Markup and the language attribute come only from fixed choices.
const heading = (tag, value) => '<' + tag + '>' + escape(value) + '</' + tag + '>';
const paragraph = (value, className = 'note') => '<p class="' + className + '">' + escape(value) + '</p>';
const list = (values) => '<ul>' + values.map((value) => '<li>' + escape(value) + '</li>').join('') + '</ul>';
function table(headers, rows, className = '') {
  return '<table class="' + className + '"><thead><tr>' + headers.map((header) => '<th scope="col">' + escape(header) + '</th>').join('')
    + '</tr></thead><tbody>' + rows.map((row) =>
      '<tr>' + row.map((cell) => '<td>' + escape(cell || cell === 0 ? cell : '—') + '</td>').join('') + '</tr>'
    ).join('') + '</tbody></table>';
}

const AUDIT_ZH_STATUS = {
  RISK_FOUND: '已发现风险', MANUAL_REVIEW: '人工复核', NO_SIGNALS: '未发现已覆盖风险',
  RISK: '风险', BLOCKER: '升级阻断',
};

const AUDIT_ZH_CHECKS = {
  backups: '备份实例数据库和现有凭据的加密密钥，并在测试环境验证可恢复性。',
  database: '升级至 v2.0 前，将 MySQL 或 MariaDB 实例存储迁至 PostgreSQL 或 SQLite。',
  container: '自托管实例计划升级至 v3.0 时，确认使用基于 Docker 的部署，并核对持久化存储。',
  publish: '确认保存和发布是分开的，测试保存的变更后再显式发布。',
};

function auditGroup(title, findings, t, chinese) {
  const highPriority = findings.filter(({ status }) => status !== 'MANUAL_REVIEW');
  const manual = findings.filter(({ status }) => status === 'MANUAL_REVIEW');
  const visible = [...highPriority, ...manual].slice(0, 5);
  const details = visible.length
    ? table([t('Rule', '规则'), t('Node', '节点'), t('Evidence and next step', '证据与下一步')], visible.map((finding) => [
      cellText([finding.rule, finding.version ? 'v' + finding.version : null, chinese ? AUDIT_ZH_STATUS[finding.status] : finding.status]),
      cellText([finding.node.label, finding.node.ref], '\n'),
      cellText([finding.evidence, finding.recommendation], '\n'),
    ]), 'finding-evidence')
    : paragraph(t('No findings in the covered checks.', '当前覆盖的检查未发现异常。'));
  const remaining = findings.length - visible.length;
  return heading('h3', title) + details + (remaining
    ? paragraph(t(remaining + (remaining === 1 ? ' additional finding' : ' additional findings') + ' in the workbench.',
      '另有 ' + remaining + ' 项发现可在工作台查看。')) : '');
}

export function renderBlueprintPrintReport(result, { language = 'en', synthetic = false } = {}) {
  const chinese = language === 'zh';
  const t = (en, zh) => chinese ? zh : en;
  const title = t('Workflow blueprint audit', '工作流蓝图体检');
  const isBatch = result.kind === 'batch';
  const workflowName = (index) => t('Workflow ' + index, '工作流 ' + index);
  const syncTitle = t('Sync risks · H1–H5', '同步风险 · H1–H5');
  const upgradeTitle = t('n8n upgrade checks · U1–U8', 'n8n 升级检查 · U1–U8');
  const workflows = isBatch ? result.workflows : [{ index: 1, result }];
  const checks = result.upgrade?.instanceChecks ?? [];
  const scope = t(
    'Static export evidence. Confirm behavior in an authorized replay and check the target instance before upgrading.',
    '结果基于导出文件的静态证据。请在授权环境回放验证，并在升级前核对目标实例。',
  );
  const redaction = t(
    'Redaction: raw exports are excluded and detected credential values are masked. Review node names before sharing.',
    '脱敏状态：报告省略原始导出，隐藏检出的凭据值。分享前请检查节点名称。',
  );
  return documentHtml(title, t('en', 'zh-Hans'), '<header>' + heading('h1', title)
    + paragraph(cellText([result.platform === 'make' ? 'Make' : 'n8n',
      synthetic ? t('Synthetic example', '合成样例') : null,
      t(result.status, AUDIT_ZH_STATUS[result.status])]), 'scope')
    + paragraph(scope, 'scope') + paragraph(redaction, 'scope') + '</header>'
    + heading('h2', t('Workflow summary', '工作流汇总'))
    + table([t('Workflow', '工作流'), t('Nodes', '节点'), t('H risks / review', 'H 风险 / 复核'),
      t('U blockers / review', 'U 阻断 / 复核')], [
      ...(isBatch ? [[t('All workflows', '全部工作流'), result.summary.nodes,
        result.summary.risk + ' / ' + result.summary.manualReview,
        result.upgrade.summary.blockers + ' / ' + result.upgrade.summary.manualReview]] : []),
      ...workflows.map(({ index, result: workflow }) => [workflowName(index), workflow.summary.nodes,
        workflow.summary.risk + ' / ' + workflow.summary.manualReview,
        workflow.upgrade ? workflow.upgrade.summary.blockers + ' / ' + workflow.upgrade.summary.manualReview : null]),
    ])
    + (chinese ? paragraph('规则证据和建议使用英文，便于与官方文档核对。') : '')
    + workflows.map(({ index, result: workflow }) => '<section>'
      + heading('h2', workflowName(index))
      + auditGroup(syncTitle, workflow.findings, t, chinese)
      + (workflow.upgrade ? auditGroup(upgradeTitle, workflow.upgrade.findings, t, chinese) : '')
      + '</section>').join('')
    + (checks.length ? '<section>' + heading('h2', t('Instance-level checks', '实例级人工复核'))
      + paragraph(t('Confirm separately against the deployment and intended upgrade version.', '请结合部署环境和计划升级的版本单独确认。'))
      + list(checks.map(({ id, version, description }) =>
        'v' + version + ' · ' + t(description, AUDIT_ZH_CHECKS[id] ?? description))) + '</section>' : ''));
}

const FIELDS = { id: 'Order ID', amount: 'Amount', currency: 'Currency', refund: 'Refund' };
const PROFILE_LABELS = {
  stripe_balance: 'Stripe Balance Transactions', shopify_orders: 'Shopify Orders',
  paypal_activity: 'PayPal Activity Download', woocommerce_orders: 'WooCommerce Orders',
  bank_activity: 'QuickBooks / Xero-style bank activity',
};
const AMOUNT_BASE = { gross: 'Gross', net: 'Net', fee: 'Fee', unspecified: 'Unspecified' };
const totalsText = (totals) => cellText(totals.map(({ currency, amount }) => currency + ' ' + amount), ', ');
const recordText = ({ row, amount, currency, refund }) =>
  cellText(['row ' + row, cellText([amount, currency], ' '), refund]);

function profileHeading(profile) {
  if (profile?.status === 'detected') return profile.label;
  if (profile?.status === 'ambiguous') {
    return 'Ambiguous (' + cellText(profile.candidates.map((candidate) => PROFILE_LABELS[candidate] ?? candidate), ', ') + ')';
  }
  return 'No profile detected';
}

export function renderReconciliationPrintReport(result, mapping = {}) {
  const title = 'Source-to-table reconciliation';
  const { amountBasis, buckets, dimensions, headerProfiles, issues, totals } = result;
  const sides = [['Source A', 'source'], ['Destination B', 'table']];
  const bucketRows = [
    ['Missing from destination', buckets.MISSING_IN_TABLE, totals.missing,
      (record) => [record.id, recordText(record)]],
    ['Duplicated in destination', buckets.DUPLICATE_IN_TABLE, totals.duplicate,
      ({ id, rows, extraAmounts }) => [id, 'Destination rows ' + rows.slice(0, 8).map(({ row }) => row).join(', ')
        + (rows.length > 8 ? ' (+' + (rows.length - 8) + ' more)' : '') + ' · Extra amounts ' + totalsText(extraAmounts)]],
    ['Amount, currency or refund mismatch', buckets.VALUE_OR_REFUND_DRIFT, [],
      ({ id, source, table: destination, fields }) => [id, cellText([
        'Source A ' + recordText(source), 'Destination B ' + recordText(destination),
        'Changed ' + fields.map((field) => FIELDS[field]).join(', '),
      ], '\n')]],
    ['No matching source order', buckets.ORPHAN_IN_TABLE, totals.orphan,
      (record) => [record.id, recordText(record)]],
  ];
  const evidence = bucketRows.flatMap(([label, entries, , describe]) =>
    entries.slice(0, 2).map((record) => [label, ...describe(record)]));
  const extraEvidence = bucketRows.reduce((total, [, entries]) => total + Math.max(0, entries.length - 2), 0);
  const feeMatches = amountBasis?.feeMatches ?? [];
  return documentHtml(title, 'en', '<header>' + heading('h1', title)
    + paragraph('Comparison status: ' + result.status, 'scope')
    + paragraph('Compares exported records using the selected columns. Report includes mapped column names and sampled transaction IDs. Review before sharing.', 'scope')
    + '</header>' + heading('h2', 'Profiles and columns used')
    + table(['Export', 'CSV header profile', ...Object.values(FIELDS)], sides.map(([label, side]) => {
      const profile = headerProfiles?.[side];
      const used = profile?.used ?? mapping[side];
      return [label, profileHeading(profile), ...Object.keys(FIELDS).map((field) => used?.[field])];
    }))
    + paragraph('Check that both exports use the same kind of ID and amount basis. For QuickBooks / Xero-style bank exports, verify what Amount represents and the Debit / Credit sign convention.')
    + heading('h2', 'Comparison summary')
    + paragraph(cellText(Object.entries(FIELDS).map(([field, label]) => label + ' ' + dimensions[field])))
    + table(['Finding', 'Count', 'Known totals by currency'], bucketRows.map(([label, entries, knownTotals]) =>
      [label, entries.length, totalsText(knownTotals)]))
    + paragraph('Duplicate totals use rows after the first occurrence. Amounts without currency evidence are excluded. Use the workbench to review every row before making ledger changes.')
    + (evidence.length ? heading('h2', 'Difference details') + table(['Finding', 'Transaction ID', 'Export evidence'], evidence, 'difference-evidence')
      + (extraEvidence ? paragraph(extraEvidence + (extraEvidence === 1 ? ' additional difference' : ' additional differences')
        + ' in the workbench.') : '') : '')
    + (amountBasis ? heading('h2', 'Amount basis and same-currency fee check')
      + paragraph('Source A: ' + AMOUNT_BASE[amountBasis.source] + ' · Destination B: ' + AMOUNT_BASE[amountBasis.table]
        + '. ' + feeMatches.length + (feeMatches.length === 1 ? ' difference is' : ' differences are')
        + ' consistent with Gross + signed Fee = Net. Fee matches remain mismatches.')
      + (feeMatches.length ? table(['Transaction ID', 'Source A row', 'Destination B row', 'Fee evidence'],
        feeMatches.slice(0, 3).map((match) => [match.id, match.sourceRow, match.tableRow,
          match.side === 'source' ? 'Source A' : 'Destination B'])) : '')
      + (feeMatches.length > 3 ? paragraph((feeMatches.length - 3) + ' additional fee matches in the workbench.') : '') : '')
    + (issues.length ? heading('h2', 'Comparison issues (' + issues.length + ')') + list(issues.slice(0, 2).map((issue) =>
      cellText([issue.side === 'source' ? 'Source A' : 'Destination B', issue.row === null ? null : 'row ' + issue.row,
        issue.id, FIELDS[issue.field], issue.reason])))
      + (issues.length > 2 ? paragraph((issues.length - 2) + ' additional issues in the workbench.') : '') : ''));
}

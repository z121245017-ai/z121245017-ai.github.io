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
  runApiShield,
  renderWalletQrSvg,
  runVaultInspector,
  buildSampleLeakyJpegBytes,
  buildSampleLeakyPngBytes,
  buildSampleForensicPdfBytes,
  buildOrderReceipt
} from './sandbox_core.mjs';

const I18N = {
  en: {
    navPortal: '← All 21 MCP Catalog',
    topProBtn: 'Get Pro Offline Suite ($6.90–$29)',
    cspBadge: "CSP connect-src 'none' · 0 Bytes Uploaded",
    glamaBadge: 'Backed by 21 Open-Source MCP Servers & 16 @v1 GitHub Actions',
    heroHeading: 'Interactive Try-Before-You-Buy Engineering Sandbox',
    heroDesc:
      'Try 7 tools in your browser, including OpenAPI compatibility checks. Load a sample or paste your own input to run an audit locally.',
    inputSnippet: 'Input snippet',
    freeTool: 'Free',
    apiInputLabel: 'OpenAPI contracts',
    apiBaseLabel: 'Baseline · JSON or YAML',
    apiHeadLabel: 'Candidate · JSON or YAML',
    apiInputMissing: 'Paste both the baseline and candidate OpenAPI specs.',
    apiInvalidContract: 'Provide two OpenAPI or Swagger specs as JSON or supported YAML.',
    apiVerdict: 'Verdict',
    apiScore: 'Compatibility score',
    apiBreaking: 'breaking changes',
    apiManualNote: 'This comparison is incomplete. Bundle the referenced schemas and run the comparison again before approving the release.',
    apiNoBreaking: 'No breaking changes detected by the supported contract checks.',
    apiBefore: 'Before',
    apiAfter: 'After',
    clearBtn: 'Clear',
    saltLabel: 'HMAC Session Salt:',
    rotateSaltBtn: 'Rotate Salt',
    localGuarantee: 'Runs 100% locally in this browser tab · Network blocked by CSP',
    runBtn: 'Run Engine',
    outputPaneLabel: 'Deterministic Audit & Output',
    copyOutputBtn: 'Copy Output',
    binaryInputLabel: 'Local Image / PDF Binary Input (ArrayBuffer)',
    dropTitle: 'Drop a local PNG, JPEG, WebP, or PDF here — or click to browse',
    dropSub: 'Inspected strictly in browser RAM via File.arrayBuffer(). Zero bytes leave your device.',
    syntheticTitle: 'No risky file handy? Generate an in-memory forensic test binary:',
    sampleJpegLbl: 'Sample JPEG (EXIF GPS + Post-FFD9 Tail)',
    samplePngLbl: 'Sample PNG (ComfyUI + Post-IEND Tail)',
    samplePdfLbl: 'Sample PDF (2× %%EOF Ghost + Fake Redact)',
    binaryOutputLabel: 'Binary Container & Header Findings',
    ossBadge: 'Free & Open Source · MIT License',
    ossDesc: 'Run single-file checks in Claude Desktop, Cursor, local terminals, or pull-request CI pipelines at $0 cost.',
    copyCmd: 'Copy',
    copied: 'Copied!',
    proBadge: 'Pro Commercial Edition · Self-Serve',
    bundleHint: 'or $29.00 All-8 Suite',
    proFeat1: 'Unlimited multi-file & multi-thousand-row batch processing with .zip archive export',
    proFeat2: 'Signed SHA-256 audit receipts, CycloneDX 1.5 SBOMs, and compliance reports',
    proFeat3: 'Single-file portable HTML studio for air-gapped internal team workstations',
    openCheckoutBtn: 'Open Self-Serve Checkout (Base USDC / BSC USDT)',
    bundleCheckoutBtn: '8-in-1 Bundle · $29.00',
    x402Title: 'Need pay-per-call Agent API instead of a license?',
    x402Desc: 'Call our live Cloud Run gateway via Base or Celo USDC micropayments ($0.02–$0.05/call, no API keys or subscriptions).',
    x402RepoLink: 'novacraft-x402-api Repo ↗',
    x402SpecLink: '/.well-known/x402.json ↗',
    copyX402Btn: 'Copy x402 curl',
    footerNote: 'NovaCraft Studio (@z121245017-ai) · Deterministic Offline-First Engineering · Zero Analytics, Zero External Requests.',
    footerHome: 'Developer Portal',
    drawerKicker: 'Self-Serve On-Chain Fulfillment',
    drawerTitle: 'Get NovaCraft Pro Offline Suite',
    step1Label: '1. Choose Single Studio or All-in-One 8-Tool Bundle',
    step2Label: '2. Transfer Exact Amount via Base USDC or BSC USDT',
    amountDueLbl: 'Amount to send:',
    walletNetNote: 'Accepted networks: Base Mainnet (USDC, Chain ID 8453) or BNB Smart Chain (USDT BEP-20, Chain ID 56).',
    copyWalletBtn: 'Copy Address',
    step3Label: '3. Generate & Submit Order Receipt (Verified Every 3 Hours)',
    netFieldLbl: 'Network Used',
    contactFieldLbl: 'Your GitHub Handle',
    txFieldLbl: 'On-Chain Transaction Hash (TxHash)',
    receiptPreviewLbl: 'Order Receipt Template (Local Markdown)',
    copyReceiptBtn: 'Copy Receipt',
    submitIssueBtn: 'Open Pre-Filled GitHub Fulfillment Issue ↗',
    fulfillmentNote:
      'Our automated fulfillment check scans new issues every 3 hours, verifies your Base USDC / BSC USDT transfer on-chain, and replies with your offline .zip package + SHA-256 checksum.'
  },
  zh: {
    navPortal: '← 返回 21 款 MCP 总目录',
    topProBtn: '获取 Pro 离线商业版 ($6.90–$29)',
    cspBadge: "严格 CSP connect-src 'none' · 纯浏览器本地计算，数据不上传",
    glamaBadge: '由 21 款开源容器化 MCP 服务与 16 款 @v1 GitHub Actions 驱动',
    heroHeading: 'NovaCraft 七款工具在线试用',
    heroDesc:
      '在浏览器内试用 7 款工具，包括 OpenAPI 兼容性检查。一键载入示例或粘贴自己的输入，就能在本地运行。',
    inputSnippet: '输入片段',
    freeTool: '免费',
    apiInputLabel: 'OpenAPI 契约',
    apiBaseLabel: '基线版本 · JSON 或 YAML',
    apiHeadLabel: '候选版本 · JSON 或 YAML',
    apiInputMissing: '请粘贴基线和候选版本的 OpenAPI 规范。',
    apiInvalidContract: '请提供两份 JSON 或支持的 YAML 格式的 OpenAPI 或 Swagger 规范。',
    apiVerdict: '发布判断',
    apiScore: '兼容分',
    apiBreaking: '项破坏性变更',
    apiManualNote: '本次比较不完整。请展开引用的 Schema，重新核对后再批准发布。',
    apiNoBreaking: '已覆盖的契约检查未检出破坏性变更。',
    apiBefore: '变更前',
    apiAfter: '变更后',
    clearBtn: '清空',
    saltLabel: 'HMAC 会话盐值：',
    rotateSaltBtn: '随机换盐',
    localGuarantee: '100% 在当前标签页内存运行 · CSP 已物理阻断一切网络外发',
    runBtn: '立即执行分析',
    outputPaneLabel: '确定性审计结论与导出预览',
    copyOutputBtn: '复制结果',
    binaryInputLabel: '拖入本地图片或 PDF（纯本地 ArrayBuffer 扫描）',
    dropTitle: '将本地 PNG、JPEG、WebP 或 PDF 拖入此处，或点击选择文件',
    dropSub: '基于浏览器 File.arrayBuffer() 直接扫描二进制文件头与尾部残留，字节不离开本机。',
    syntheticTitle: '手头没有测试文件？一键在内存中生成真实取证测试样本：',
    sampleJpegLbl: '生成测试 JPEG（含 EXIF 定位 + 尾部截屏残留）',
    samplePngLbl: '生成测试 PNG（含 ComfyUI 节点图 + 尾部残留）',
    samplePdfLbl: '生成测试 PDF（双 %%EOF 历史修订 + 假黑框涂黑）',
    binaryOutputLabel: '二进制容器头与残留层扫描结果',
    ossBadge: '免费开源 · MIT 许可',
    ossDesc: '在 Claude Desktop、Cursor、本地终端或 GitHub PR 流水线免费运行单文件门禁检查。',
    copyCmd: '复制命令',
    copied: '已复制',
    proBadge: 'Pro 完整离线商业版 · 自助获取',
    bundleHint: '或 $29.00 全套 8 合 1',
    proFeat1: '不限行数多文件批处理与干净 .zip 压缩包一键导出',
    proFeat2: '签发 SHA-256 合规回执、CycloneDX 1.5 物料清单与完整审计报告',
    proFeat3: '团队内网免安装单文件 HTML 离线工作台（双击打开即用）',
    openCheckoutBtn: '打开自助链上结算抽屉 (Base USDC / BSC USDT)',
    bundleCheckoutBtn: '8 合 1 全家桶 · $29.00',
    x402Title: '只需智能体按次调用 API，无需买断离线版？',
    x402Desc: '支持通过 Base 或 Celo 主网 USDC 按次微支付调用云端网关（$0.02–$0.05/次，免注册免 API Key）。',
    x402RepoLink: 'novacraft-x402-api 仓库 ↗',
    x402SpecLink: '/.well-known/x402.json ↗',
    copyX402Btn: '复制 x402 curl',
    footerNote: 'NovaCraft Studio (@z121245017-ai) · 坚持确定性与本地优先工程 · 无统计脚本、零外部请求。',
    footerHome: '开发者门户首页',
    drawerKicker: '链上即时结算与自助履约',
    drawerTitle: '获取 NovaCraft Pro 离线商业版套件',
    step1Label: '1. 选择单款 Pro 工作台或 $29.00 全套 8 合 1 开发者工具箱',
    step2Label: '2. 通过 Base (USDC) 或 BSC (USDT) 转入对应金额',
    amountDueLbl: '应付金额：',
    walletNetNote: '支持网络：Base 主网 (USDC, Chain ID 8453) 或 BNB Smart Chain (USDT BEP-20, Chain ID 56)。',
    copyWalletBtn: '复制收款地址',
    step3Label: '3. 生成并提交履约回执单（每 3 小时自动巡检交付）',
    netFieldLbl: '付款链网络',
    contactFieldLbl: '接收交付的 GitHub ID',
    txFieldLbl: '链上交易哈希 (TxHash)',
    receiptPreviewLbl: '本地生成的履约回执单 (Order Receipt Markdown)',
    copyReceiptBtn: '复制履约回执',
    submitIssueBtn: '一键打开预填 GitHub 履约 Issue 提交页 ↗',
    fulfillmentNote:
      '我们的自动化巡检每 3 小时扫描一次新提交的履约 Issue，自动核验链上到账记录并回复交付完整离线 .zip 成品包及 SHA-256 校验码。'
  }
};

const state = {
  lang: 'en',
  activeToolId: 'lockshield',
  activeCmdTab: 'npx',
  primaryCopyPayload: '',
  selectedSkuId: 'lockshield-pro',
  selectedNetworkId: 'base-usdc',
  lastBinarySample: 'pdf'
};

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadInitialState() {
  try {
    const saved = window.localStorage.getItem('novacraft_portal_lang');
    if (saved === 'en' || saved === 'zh') state.lang = saved;
  } catch {
    // Ignore storage blocks
  }

  const hashId = (window.location.hash || '').replace(/^#/, '').trim();
  if (SANDBOX_TOOLS.some((tool) => tool.id === hashId)) {
    state.activeToolId = hashId;
  }
}

function saveLang(lang) {
  try {
    window.localStorage.setItem('novacraft_portal_lang', lang);
  } catch {
    // Ignore
  }
}

async function copyWithFeedback(btnEl, text) {
  const prev = btnEl.textContent;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    btnEl.textContent = t('copied');
    setTimeout(() => {
      btnEl.textContent = prev;
    }, 1200);
  } catch {
    btnEl.textContent = prev;
  }
}

function getActiveTool() {
  return SANDBOX_TOOLS.find((item) => item.id === state.activeToolId) || SANDBOX_TOOLS[0];
}

function applyI18nStatic() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === state.lang);
  });
}

function renderToolRail() {
  const rail = document.getElementById('toolRail');
  rail.setAttribute('aria-label', state.lang === 'zh' ? `${SANDBOX_TOOLS.length} 款互动工具` : `${SANDBOX_TOOLS.length} interactive engines`);
  rail.innerHTML = SANDBOX_TOOLS.map((tool) => {
    const isActive = tool.id === state.activeToolId;
    const badge = state.lang === 'zh' ? tool.badgeZh : tool.badgeEn;
    const sku = PRO_SKUS.find((s) => s.id === tool.skuId);
    return `
      <button type="button" class="tool-tab ${isActive ? 'active' : ''}" data-tool-select="${escapeHtml(tool.id)}">
        <span class="tool-tab-top">
          <span>#${escapeHtml(tool.indexLabel)}</span>
          <span>${sku ? `Pro $${escapeHtml(sku.priceUsd)}` : escapeHtml(t('freeTool'))}</span>
        </span>
        <span class="tool-tab-name">${escapeHtml(tool.name)}</span>
        <span class="tool-tab-sub">${escapeHtml(badge)}</span>
      </button>
    `;
  }).join('');

  rail.querySelectorAll('[data-tool-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.getAttribute('data-tool-select');
      if (nextId && nextId !== state.activeToolId) {
        selectTool(nextId, true);
      }
    });
  });
}

function loadTextSample(toolId, sample) {
  if (toolId === 'apishield') {
    document.getElementById('apiBaseInput').value = sample.base;
    document.getElementById('apiHeadInput').value = sample.head;
  } else {
    document.getElementById('sandboxTextInput').value = sample.content;
  }
}

function renderWorkbenchHeaderAndSamples() {
  const tool = getActiveTool();
  document.getElementById('wbKicker').textContent = `${tool.indexLabel} · ${state.lang === 'zh' ? tool.badgeZh : tool.badgeEn}`;
  document.getElementById('wbTitle').textContent = state.lang === 'zh' ? tool.titleZh : tool.titleEn;
  document.getElementById('wbDesc').textContent = state.lang === 'zh' ? tool.descZh : tool.descEn;

  const sampleBar = document.getElementById('wbSampleBar');
  const toolSamples = SANDBOX_SAMPLES[tool.id];
  if (!toolSamples) {
    sampleBar.innerHTML = '';
    return;
  }

  sampleBar.innerHTML = Object.entries(toolSamples)
    .map(([sampleKey, sampleObj]) => {
      const lbl = state.lang === 'zh' ? sampleObj.labelZh : sampleObj.labelEn;
      return `<button type="button" class="btn btn-mono" data-sample-key="${escapeHtml(sampleKey)}">${escapeHtml(lbl)}</button>`;
    })
    .join('');

  sampleBar.querySelectorAll('[data-sample-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-sample-key');
      const targetSample = SANDBOX_SAMPLES[tool.id]?.[key];
      if (targetSample) {
        loadTextSample(tool.id, targetSample);
        executeCurrentTextTool();
      }
    });
  });
}

function renderConversionSection() {
  const tool = getActiveTool();
  const sku = PRO_SKUS.find((s) => s.id === tool.skuId);

  document.getElementById('ossCardTitle').textContent =
    state.lang === 'zh'
      ? `免费安装 ${tool.name} 开源 MCP / CLI / Action`
      : `Install Free ${tool.name} MCP Server, CLI, or @v1 Action`;

  let cmdStr = tool.cliNpx;
  if (state.activeCmdTab === 'docker') cmdStr = tool.dockerCmd;
  else if (state.activeCmdTab === 'action') cmdStr = tool.actionYaml;
  document.getElementById('ossCmdDisplay').textContent = cmdStr;

  document.querySelectorAll('[data-cmd-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-cmd-tab') === state.activeCmdTab);
  });

  const linksHtml = [
    `<a href="${escapeHtml(tool.repoUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tool.name)} GitHub Repo ↗</a>`,
    tool.secondaryRepoUrl
      ? `<a href="${escapeHtml(tool.secondaryRepoUrl)}" target="_blank" rel="noopener noreferrer">PixelVault GitHub Repo ↗</a>`
      : '',
    `<a href="${escapeHtml(tool.glamaUrl)}" target="_blank" rel="noopener noreferrer">Glama MCP Listing ↗</a>`
  ]
    .filter(Boolean)
    .join('');
  document.getElementById('ossLinksRow').innerHTML = linksHtml;

  document.getElementById('toolProOffer').classList.toggle('hidden', !sku);
  if (!sku) return;

  document.getElementById('proCardTitle').textContent =
    state.lang === 'zh' ? sku.nameZh : sku.nameEn;
  document.getElementById('proSinglePrice').textContent = `$${sku.priceUsd}`;
  document.getElementById('proIncludesText').textContent =
    state.lang === 'zh' ? sku.includesZh : sku.includesEn;
}

function setPrimaryCopyPayload(text) {
  state.primaryCopyPayload = text || '';
  const copyBtn = document.getElementById('copyPrimaryOutputBtn');
  if (state.primaryCopyPayload) {
    copyBtn.classList.remove('hidden');
  } else {
    copyBtn.classList.add('hidden');
  }
}

function renderLockShieldResult(res, container) {
  if (!res.ok) {
    setPrimaryCopyPayload('');
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(res.error)}</div>`;
    return;
  }
  const vClass = res.verdict === 'BLOCK' ? 'verdict-crit' : res.verdict === 'REVIEW' ? 'verdict-warn' : 'verdict-pass';
  const summaryRight = `${res.format} · ${res.scannedCount} pkgs · ${res.criticalCount} critical`;
  setPrimaryCopyPayload(JSON.stringify(res, null, 2));

  const cards = res.findings.length
    ? res.findings
        .map((f) => {
          const title = state.lang === 'zh' ? f.titleZh || f.titleEn : f.titleEn;
          const detail = state.lang === 'zh' ? f.detailZh || f.detailEn : f.detailEn;
          const remedy = state.lang === 'zh' ? f.remedyZh || f.remedyEn : f.remedyEn;
          return `
            <div class="finding-card">
              <div class="finding-head">
                <span class="sev-tag sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span>
                <code>${escapeHtml(f.code)}</code>
                <span>· ${escapeHtml(f.target || '')}</span>
              </div>
              <div class="finding-title">${escapeHtml(title)}</div>
              <div class="finding-detail">${escapeHtml(detail)}</div>
              ${remedy ? `<div class="finding-remedy">${escapeHtml(remedy)}</div>` : ''}
            </div>
          `;
        })
        .join('')
    : `<div class="finding-card">${
        state.lang === 'zh'
          ? '未检出商业传染性许可证、明文依赖源或自动执行脚本钩子。'
          : 'Zero restricted licenses, insecure origins, or install hooks detected.'
      }</div>`;

  container.innerHTML = `
    <div class="verdict-strip ${vClass}">
      <span>Verdict: ${escapeHtml(res.verdict)}</span>
      <span>${escapeHtml(summaryRight)}</span>
    </div>
    ${cards}
  `;
}

function renderJsonSafeResult(res, container) {
  if (!res.ok) {
    setPrimaryCopyPayload('');
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(res.error)}</div>`;
    return;
  }
  const hasCorrupt = res.corruptionDiffs.some((d) => d.corrupted);
  const vClass = hasCorrupt ? 'verdict-crit' : 'verdict-pass';
  const headline =
    state.lang === 'zh'
      ? hasCorrupt
        ? `拦截 ${res.corruptionDiffs.length} 处超 2^53-1 大整数精度静默篡改`
        : `解析成功（${res.rowCount} 行，无大整数精度溢出）`
      : hasCorrupt
        ? `Caught ${res.corruptionDiffs.length} int64 (> 2^53 - 1) silent rounding hazard(s)`
        : `Parsed ${res.rowCount} row(s) cleanly with zero precision loss`;

  const combinedSchema = `// --- TypeScript Interface ---\n${res.typescriptSchema}\n\n// --- Zod v3 Schema ---\n${res.zodSchema}`;
  setPrimaryCopyPayload(combinedSchema);

  const tableRows = res.corruptionDiffs
    .map(
      (d) => `
      <tr>
        <td><code>${escapeHtml(d.path)}</code></td>
        <td class="corrupt-val">${escapeHtml(d.standardJsonParseResult)} (${escapeHtml(d.delta)})</td>
        <td class="exact-val">${escapeHtml(d.exactLiteral)}</td>
      </tr>
    `
    )
    .join('');

  const diffSection = res.corruptionDiffs.length
    ? `
      <div class="sub-heading">${
        state.lang === 'zh'
          ? '原生 JSON.parse() 篡改值 vs JsonSafe 无损词法值'
          : 'Standard JSON.parse() Corruption vs Lossless Lexical Value'
      }</div>
      <table class="diff-table">
        <thead>
          <tr>
            <th>Path</th>
            <th>Standard JSON.parse()</th>
            <th>JsonSafe Exact</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    `
    : '';

  container.innerHTML = `
    <div class="verdict-strip ${vClass}">
      <span>${escapeHtml(headline)}</span>
      <span>${escapeHtml(res.format.toUpperCase())} · unescaped=${res.unescapedCount}</span>
    </div>
    ${diffSection}
    <div class="sub-heading">Inferred TypeScript &amp; Zod Schema</div>
    <pre class="code-preview-block">${escapeHtml(combinedSchema)}</pre>
  `;
}

function renderZeroLockResult(res, container) {
  if (!res.ok) {
    setPrimaryCopyPayload('');
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(res.error)}</div>`;
    return;
  }
  const vClass = res.criticalCount > 0 ? 'verdict-crit' : res.highCount > 0 ? 'verdict-warn' : 'verdict-pass';
  setPrimaryCopyPayload(res.phase1ExpandSql);

  const findingsHtml = res.findings
    .map((f) => {
      const title = state.lang === 'zh' ? f.titleZh || f.titleEn : f.titleEn;
      const why = state.lang === 'zh' ? f.whyZh || f.whyEn || f.impactZh || '' : f.whyEn || f.impactEn || '';
      return `
        <div class="finding-card">
          <div class="finding-head">
            <span class="sev-tag sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span>
            <code>${escapeHtml(f.lockMode || f.ruleId || '')}</code>
            <span>· Line ${escapeHtml(f.line || 1)}</span>
          </div>
          <div class="finding-title">${escapeHtml(title)}</div>
          ${why ? `<div class="finding-detail">${escapeHtml(why)}</div>` : ''}
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="verdict-strip ${vClass}">
      <span>${escapeHtml(res.dialect.toUpperCase())} · Safety ${res.safetyScore}/100 (${escapeHtml(res.verdict)})</span>
      <span>ACCESS EXCLUSIVE: ${res.hasAccessExclusive ? 'YES' : 'NO'}</span>
    </div>
    ${findingsHtml}
    <div class="sub-heading">${
      state.lang === 'zh'
        ? '零停机无锁替代方案 (Phase 1 Expand / Online SQL)'
        : 'Zero-Downtime Replacement Plan (Phase 1 Expand / Online SQL)'
    }</div>
    <pre class="code-preview-block">${escapeHtml(res.phase1ExpandSql)}</pre>
  `;
}

function renderSeedMaskResult(res, container) {
  if (!res.ok) {
    setPrimaryCopyPayload('');
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(res.error)}</div>`;
    return;
  }
  setPrimaryCopyPayload(res.sanitizedOutput);
  const cp = res.checksumProof;

  container.innerHTML = `
    <div class="verdict-strip verdict-pass">
      <span>${
        state.lang === 'zh'
          ? `已脱敏 ${res.totalPiiScrubbed} 处敏感字段（映射 ${res.uniqueEntitiesMapped} 个唯一实体）`
          : `Scrubbed ${res.totalPiiScrubbed} PII tokens (${res.uniqueEntitiesMapped} unique entities)`
      }</span>
      <span>Salt FP: ${escapeHtml(res.saltFingerprint.slice(0, 10))}</span>
    </div>
    <div class="finding-card">
      <div class="finding-head">
        <span class="sev-tag sev-SAFE">LUHN: ${cp.allCardsLuhnValid ? 'PASS' : 'CHECK'}</span>
        <span class="sev-tag sev-SAFE">MOD 11-2 ID: ${cp.allIdsMod11Valid ? 'PASS' : 'CHECK'}</span>
        <span class="sev-tag sev-SAFE">FK JOIN: ${cp.preservedJoinCount >= 2 ? `PRESERVED (${cp.preservedJoinCount}×)` : 'READY'}</span>
      </div>
      <div class="finding-detail">
        ${
          cp.preservedJoinToken
            ? `Deterministic FK Join Token: <code>${escapeHtml(cp.preservedJoinToken)}</code>`
            : ''
        }
        ${cp.sampleValidCard ? ` · Sample Luhn Card: <code>${escapeHtml(cp.sampleValidCard)}</code>` : ''}
        ${cp.sampleValidId ? ` · Sample 18-Digit ID: <code>${escapeHtml(cp.sampleValidId)}</code>` : ''}
      </div>
    </div>
    <div class="sub-heading">${
      state.lang === 'zh' ? '保外键确定性脱敏输出预览' : 'Format-Preserving Sanitized Output'
    }</div>
    <pre class="code-preview-block">${escapeHtml(res.sanitizedOutput)}</pre>
  `;
}

function renderQrVaultResult(res, container) {
  if (!res.ok) {
    setPrimaryCopyPayload('');
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(res.error)}</div>`;
    return;
  }
  setPrimaryCopyPayload(res.svgMarkup);
  const vClass =
    res.riskLevel === 'CRITICAL' || res.riskLevel === 'HIGH'
      ? 'verdict-crit'
      : res.riskLevel === 'MEDIUM'
        ? 'verdict-warn'
        : 'verdict-pass';

  const findingsHtml = res.findings.length
    ? res.findings
        .map(
          (f) => `
        <div class="finding-card">
          <div class="finding-head">
            <span class="sev-tag sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span>
            <code>${escapeHtml(f.id)}</code>
          </div>
          <div class="finding-title">${escapeHtml(f.title)}</div>
          <div class="finding-remedy">${escapeHtml(f.remediation)}</div>
        </div>
      `
        )
        .join('')
    : `<div class="finding-card">${
        state.lang === 'zh'
          ? `已比对 ${res.ransomCatalogSize} 个动态活码劫持与短链域名库：当前目标为永久直连安全地址。`
          : `Checked against ${res.ransomCatalogSize} dynamic-QR trap & shortener hosts: permanent direct URL verified.`
      }</div>`;

  container.innerHTML = `
    <div class="verdict-strip ${vClass}">
      <span>Risk: ${escapeHtml(res.riskLevel)} · ${res.isPermanentSafe ? 'Permanent Direct' : 'Redirect Trap Warning'}</span>
      <span>${res.ransomCatalogSize} Trap Hosts Checked</span>
    </div>
    ${findingsHtml}
    <div class="qr-preview-row">
      <div class="qr-svg-holder">${res.svgMarkup}</div>
      <div class="qr-meta">
        <div class="finding-title">${
          state.lang === 'zh'
            ? '零跳转 ISO/IEC 18004 纯静态矢量 SVG 预览（纠错级 H）'
            : 'Zero-Redirect ISO/IEC 18004 Static Vector SVG (EC Level H)'
        }</div>
        <div class="finding-detail">Encoded Payload: <code>${escapeHtml(res.encodedTarget)}</code></div>
        ${
          res.removedTrackingParams.length
            ? `<div class="finding-remedy">Stripped ${res.removedTrackingParams.length} tracking param(s): ${escapeHtml(res.removedTrackingParams.join(', '))} (-${res.bytesSavedByCleaning} B)</div>`
            : ''
        }
      </div>
    </div>
  `;
}

function renderBinaryInspectorResult(res, container) {
  if (!res.ok) {
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(res.error)}</div>`;
    return;
  }

  const vClass =
    res.riskLevel === 'CRITICAL' || res.riskLevel === 'HIGH'
      ? 'verdict-crit'
      : res.riskLevel === 'MEDIUM'
        ? 'verdict-warn'
        : 'verdict-pass';

  const metaSummary =
    res.inspectorKind === 'pdf'
      ? `PDF · ${res.byteLength} B · %%EOF=${res.eofCount} · FakeRedactions=${res.fakeRedactionCount}`
      : `${res.format.toUpperCase()} (${res.width}×${res.height}) · ${res.byteLength} B · Tail=${res.trailingBytes} B`;

  const highlightBar =
    res.inspectorKind === 'pdf'
      ? `
        <div class="finding-card">
          <div class="finding-head">
            <span class="sev-tag sev-${res.eofCount > 1 ? 'CRITICAL' : 'SAFE'}">%%EOF Markers: ${res.eofCount}</span>
            <span class="sev-tag sev-${res.fakeRedactionCount > 0 ? 'CRITICAL' : 'SAFE'}">Fake Black-Box Redactions: ${res.fakeRedactionCount}</span>
          </div>
          ${
            res.fakeRedactionPreview
              ? `<div class="finding-detail">Recoverable text under dark rectangle: <code>${escapeHtml(res.fakeRedactionPreview)}</code></div>`
              : ''
          }
          ${
            res.osPathLeaks.length
              ? `<div class="finding-remedy">Workstation Path Leak: ${escapeHtml(res.osPathLeaks.join(', '))}</div>`
              : ''
          }
        </div>
      `
      : `
        <div class="finding-card">
          <div class="finding-head">
            <span class="sev-tag sev-${res.hasGps ? 'CRITICAL' : 'SAFE'}">EXIF GPS: ${escapeHtml(res.gpsCoords || 'None')}</span>
            <span class="sev-tag sev-${res.trailingBytes > 0 ? 'CRITICAL' : 'SAFE'}">Post-EOF Tail: ${res.trailingBytes} B</span>
            <span class="sev-tag sev-SAFE">Lossless Strip Saves: ${res.scrubbableBytesSaved} B</span>
          </div>
          <div class="finding-detail">File: <code>${escapeHtml(res.filename)}</code> · Compressed Pixel Parity: ${
            res.pixelParityIdentical ? '100% Identical' : 'Check'
          }</div>
        </div>
      `;

  const cards = res.findings.length
    ? res.findings
        .map(
          (f) => `
        <div class="finding-card">
          <div class="finding-head">
            <span class="sev-tag sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span>
            <code>${escapeHtml(f.code)}</code>
          </div>
          <div class="finding-title">${escapeHtml(f.title)}</div>
          <div class="finding-detail">${escapeHtml(f.detail)}</div>
        </div>
      `
        )
        .join('')
    : `<div class="finding-card">${
        state.lang === 'zh'
          ? '干净二进制容器：未检出 EXIF 定位、截屏尾部残留字节或 PDF 增量修订残留。'
          : 'Clean binary container: zero EXIF GPS, post-EOF trailing bytes, or PDF ghost revisions found.'
      }</div>`;

  container.innerHTML = `
    <div class="verdict-strip ${vClass}">
      <span>Risk: ${escapeHtml(res.riskLevel)}</span>
      <span>${escapeHtml(metaSummary)}</span>
    </div>
    ${highlightBar}
    ${cards}
  `;
}

function renderApiShieldResult(res, container) {
  if (!res.ok) {
    setPrimaryCopyPayload('');
    container.innerHTML = `<div class="verdict-strip verdict-crit">${escapeHtml(t(res.error))}</div>`;
    return;
  }

  const verdictClass = res.verdict === 'BLOCK_RELEASE' ? 'verdict-crit' : res.requiresManualReview ? 'verdict-warn' : 'verdict-pass';
  const findings = res.findings.map((finding) => {
    const title = state.lang === 'zh' ? finding.titleZh : finding.titleEn;
    const impact = state.lang === 'zh' ? finding.impactZh : finding.impactEn;
    const advice = state.lang === 'zh' ? finding.shimAdviceZh : finding.shimAdviceEn;
    return `
      <div class="finding-card">
        <div class="finding-head">
          <span class="sev-tag sev-${escapeHtml(finding.severity)}">${escapeHtml(finding.severity)}</span>
          <code>${escapeHtml(finding.ruleId)}</code>
        </div>
        <div class="finding-title">${escapeHtml(title)}</div>
        <div class="finding-detail"><code>${escapeHtml(finding.method)} ${escapeHtml(finding.path)} · ${escapeHtml(finding.location)}</code></div>
        <div class="finding-detail">${escapeHtml(t('apiBefore'))}: ${escapeHtml(finding.beforeSummary)}<br>${escapeHtml(t('apiAfter'))}: ${escapeHtml(finding.afterSummary)}</div>
        <div class="finding-detail">${escapeHtml(impact)}</div>
        <div class="finding-remedy">${escapeHtml(advice)}</div>
      </div>
    `;
  }).join('');

  const review = res.requiresManualReview ? `
    <div class="finding-card">
      <div class="finding-head"><span class="sev-tag sev-WARN">${escapeHtml(res.reviewStatus)}</span></div>
      <div class="finding-detail">${escapeHtml(t('apiManualNote'))}</div>
      ${res.reviewIssues.map(({ side, location, reference }) => `
        <div class="finding-detail">
          ${escapeHtml(t(side === 'base' ? 'apiBefore' : 'apiAfter'))} ·
          <code>${escapeHtml(location)}</code> · <code>${escapeHtml(reference)}</code>
        </div>
      `).join('')}
    </div>
  ` : '';
  const score = res.compatibilityScore === null ? '' : `
    <span>${escapeHtml(t('apiScore'))}: ${escapeHtml(res.compatibilityScore)}/100</span>
  `;

  container.innerHTML = `
    <div class="verdict-strip ${verdictClass}">
      <span>${escapeHtml(t('apiVerdict'))}: ${escapeHtml(res.verdict)}</span>
      <span>${escapeHtml(res.counts.breaking)} ${escapeHtml(t('apiBreaking'))}</span>
      ${score}
    </div>
    ${review}
    ${findings || (res.requiresManualReview ? '' : `<div class="finding-card">${escapeHtml(t('apiNoBreaking'))}</div>`)}
  `;
  setPrimaryCopyPayload(JSON.stringify(res, null, 2));
}

function executeCurrentTextTool() {
  const tool = getActiveTool();
  if (tool.id === 'vault-inspector') return;

  const rawText = document.getElementById('sandboxTextInput').value;
  const outEl = document.getElementById('textResultContainer');

  if (tool.id === 'lockshield') {
    renderLockShieldResult(runLockShield(rawText), outEl);
  } else if (tool.id === 'jsonsafe') {
    renderJsonSafeResult(runJsonSafe(rawText), outEl);
  } else if (tool.id === 'zerolock') {
    renderZeroLockResult(runZeroLock(rawText), outEl);
  } else if (tool.id === 'seedmask') {
    const saltVal = document.getElementById('seedmaskSaltInput').value;
    renderSeedMaskResult(runSeedMask(rawText, { salt: saltVal }), outEl);
  } else if (tool.id === 'qrvault') {
    renderQrVaultResult(runQrVault(rawText), outEl);
  } else if (tool.id === 'apishield') {
    const base = document.getElementById('apiBaseInput').value;
    const head = document.getElementById('apiHeadInput').value;
    renderApiShieldResult(runApiShield(base, head), outEl);
  }
}

async function runBinarySampleKind(kind) {
  state.lastBinarySample = kind;
  const outEl = document.getElementById('binaryResultContainer');
  if (kind === 'jpeg') {
    const bytes = buildSampleLeakyJpegBytes();
    const res = await runVaultInspector(bytes.buffer, 'sample_field_photo_gps_tail.jpg');
    renderBinaryInspectorResult(res, outEl);
  } else if (kind === 'png') {
    const bytes = buildSampleLeakyPngBytes();
    const res = await runVaultInspector(bytes.buffer, 'sample_comfyui_acropalypse.png');
    renderBinaryInspectorResult(res, outEl);
  } else {
    const bytes = await buildSampleForensicPdfBytes();
    const res = await runVaultInspector(bytes.buffer, 'sample_fake_redacted_contract.pdf');
    renderBinaryInspectorResult(res, outEl);
  }
}

async function handleLocalBinaryFile(file) {
  if (!file) return;
  const outEl = document.getElementById('binaryResultContainer');
  const buf = await file.arrayBuffer();
  const res = await runVaultInspector(buf, file.name || 'local-upload.bin');
  renderBinaryInspectorResult(res, outEl);
}

function selectTool(toolId, loadDefaultSample = true) {
  state.activeToolId = toolId;
  const tool = getActiveTool();
  state.selectedSkuId = tool.skuId || PRO_SKUS[0].id;

  try {
    window.history.replaceState(null, '', `#${tool.id}`);
  } catch {
    // Ignore history API restrictions
  }

  const isBinary = tool.id === 'vault-inspector';
  document.getElementById('textWorkbenchGrid').classList.toggle('hidden', isBinary);
  document.getElementById('binaryWorkbenchGrid').classList.toggle('hidden', !isBinary);
  document.getElementById('seedmaskSaltBar').classList.toggle('hidden', tool.id !== 'seedmask');
  const isContract = tool.id === 'apishield';
  document.getElementById('inputPaneLabel').classList.toggle('hidden', isContract);
  document.getElementById('sandboxTextInput').classList.toggle('hidden', isContract);
  document.getElementById('contractPaneLabel').classList.toggle('hidden', !isContract);
  document.getElementById('contractInputs').classList.toggle('hidden', !isContract);

  renderToolRail();
  renderWorkbenchHeaderAndSamples();
  renderConversionSection();

  if (isBinary) {
    if (loadDefaultSample) {
      runBinarySampleKind(state.lastBinarySample || 'pdf');
    }
  } else {
    const toolSamples = SANDBOX_SAMPLES[tool.id];
    if (loadDefaultSample && toolSamples) {
      const firstSample = Object.values(toolSamples)[0];
      if (firstSample) {
        loadTextSample(tool.id, firstSample);
      }
    }
    executeCurrentTextTool();
  }
}

/* Checkout Drawer Logic */
function populateDrawerOptions() {
  const skuSel = document.getElementById('drawerSkuSelect');
  skuSel.innerHTML = PRO_SKUS.map((s) => {
    const label = state.lang === 'zh' ? `${s.nameZh} — $${s.priceUsd}` : `${s.nameEn} — $${s.priceUsd}`;
    return `<option value="${escapeHtml(s.id)}">${escapeHtml(label)}</option>`;
  }).join('');
  skuSel.value = state.selectedSkuId;

  const netSel = document.getElementById('drawerNetworkSelect');
  netSel.innerHTML = PAYMENT_CONFIG.networks
    .map((n) => {
      const label = state.lang === 'zh' ? n.labelZh : n.labelEn;
      return `<option value="${escapeHtml(n.id)}">${escapeHtml(label)}</option>`;
    })
    .join('');
  netSel.value = state.selectedNetworkId;
}

function refreshDrawerPreview() {
  const skuId = document.getElementById('drawerSkuSelect').value || state.selectedSkuId;
  const networkId = document.getElementById('drawerNetworkSelect').value || state.selectedNetworkId;
  const txHash = document.getElementById('drawerTxInput').value;
  const contactHandle = document.getElementById('drawerContactInput').value;

  state.selectedSkuId = skuId;
  state.selectedNetworkId = networkId;

  const built = buildOrderReceipt({
    skuId,
    networkId,
    txHash,
    contactHandle
  });

  document.getElementById('drawerSkuSummary').textContent =
    state.lang === 'zh' ? built.sku.includesZh : built.sku.includesEn;
  document.getElementById('drawerAmountDue').textContent = `$${built.sku.priceUsd}`;
  document.getElementById('receiptPreviewPre').textContent = built.markdown;
  document.getElementById('submitIssueLink').setAttribute('href', built.issueUrl);
}

function openCheckoutDrawer(preferredSkuId) {
  if (preferredSkuId) {
    state.selectedSkuId = preferredSkuId;
  }
  populateDrawerOptions();
  document.getElementById('walletQrBox').innerHTML = renderWalletQrSvg(PAYMENT_CONFIG.walletAddress);
  refreshDrawerPreview();

  document.getElementById('checkoutBackdrop').classList.remove('hidden');
  document.getElementById('checkoutDrawer').classList.remove('hidden');
}

function closeCheckoutDrawer() {
  document.getElementById('checkoutBackdrop').classList.add('hidden');
  document.getElementById('checkoutDrawer').classList.add('hidden');
}

function bindEvents() {
  // Language switch
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang-btn');
      if (nextLang === 'en' || nextLang === 'zh') {
        state.lang = nextLang;
        saveLang(nextLang);
        applyI18nStatic();
        renderToolRail();
        renderWorkbenchHeaderAndSamples();
        renderConversionSection();
        populateDrawerOptions();
        refreshDrawerPreview();
        if (state.activeToolId === 'vault-inspector') {
          runBinarySampleKind(state.lastBinarySample);
        } else {
          executeCurrentTextTool();
        }
      }
    });
  });

  // Text workbench controls
  document.getElementById('runEngineBtn').addEventListener('click', () => {
    executeCurrentTextTool();
  });

  document.getElementById('clearInputBtn').addEventListener('click', () => {
    if (state.activeToolId === 'apishield') {
      document.getElementById('apiBaseInput').value = '';
      document.getElementById('apiHeadInput').value = '';
    } else {
      document.getElementById('sandboxTextInput').value = '';
    }
    executeCurrentTextTool();
  });

  document.getElementById('rotateSaltBtn').addEventListener('click', () => {
    const rand = Math.random().toString(36).slice(2, 8);
    document.getElementById('seedmaskSaltInput').value = `session-salt-${rand}`;
    executeCurrentTextTool();
  });

  document.getElementById('seedmaskSaltInput').addEventListener('input', () => {
    if (state.activeToolId === 'seedmask') executeCurrentTextTool();
  });

  document.getElementById('copyPrimaryOutputBtn').addEventListener('click', (e) => {
    if (state.primaryCopyPayload) {
      copyWithFeedback(e.currentTarget, state.primaryCopyPayload);
    }
  });

  // Binary dropzone & synthetic samples
  const fileInput = document.getElementById('binaryFileInput');
  const dropzone = document.getElementById('binaryDropzone');

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      handleLocalBinaryFile(fileInput.files[0]);
    }
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleLocalBinaryFile(file);
  });

  document.getElementById('sampleJpegBtn').addEventListener('click', () => runBinarySampleKind('jpeg'));
  document.getElementById('samplePngBtn').addEventListener('click', () => runBinarySampleKind('png'));
  document.getElementById('samplePdfBtn').addEventListener('click', () => runBinarySampleKind('pdf'));

  // Open-source install command tabs & copy
  document.querySelectorAll('[data-cmd-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      state.activeCmdTab = tabBtn.getAttribute('data-cmd-tab') || 'npx';
      renderConversionSection();
    });
  });

  document.getElementById('copyOssCmdBtn').addEventListener('click', (e) => {
    const txt = document.getElementById('ossCmdDisplay').textContent;
    copyWithFeedback(e.currentTarget, txt);
  });

  document.getElementById('copyX402CurlBtn').addEventListener('click', (e) => {
    const curlStr = `curl -sS ${PAYMENT_CONFIG.x402DiscoveryUrl}`;
    copyWithFeedback(e.currentTarget, curlStr);
  });

  // Checkout drawer triggers
  document.getElementById('openDrawerTopBtn').addEventListener('click', () => {
    openCheckoutDrawer(getActiveTool().skuId);
  });

  document.getElementById('openDrawerMainBtn').addEventListener('click', () => {
    openCheckoutDrawer(getActiveTool().skuId);
  });

  document.getElementById('openBundleCheckoutBtn').addEventListener('click', () => {
    openCheckoutDrawer('bundle-all-8');
  });

  document.getElementById('closeDrawerBtn').addEventListener('click', closeCheckoutDrawer);
  document.getElementById('checkoutBackdrop').addEventListener('click', closeCheckoutDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCheckoutDrawer();
  });

  ['drawerSkuSelect', 'drawerNetworkSelect', 'drawerTxInput', 'drawerContactInput'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener('input', refreshDrawerPreview);
    el.addEventListener('change', refreshDrawerPreview);
  });

  document.getElementById('copyWalletBtn').addEventListener('click', (e) => {
    copyWithFeedback(e.currentTarget, PAYMENT_CONFIG.walletAddress);
  });

  document.getElementById('copyReceiptBtn').addEventListener('click', (e) => {
    const md = document.getElementById('receiptPreviewPre').textContent;
    copyWithFeedback(e.currentTarget, md);
  });
}

function init() {
  loadInitialState();
  applyI18nStatic();
  bindEvents();
  selectTool(state.activeToolId, true);
}

init();

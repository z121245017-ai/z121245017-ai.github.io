import {
  SERVICES_PAYMENT_CONFIG,
  TURNAROUND_WINDOWS,
  PILOT_PACKAGES,
  getPilotById,
  renderSettlementWalletQrSvg,
  buildPilotScopePlan
} from './pilots_core.mjs';

const I18N = {
  en: {
    navPortal: '← 21 MCP Catalog',
    navSandbox: 'Interactive Sandbox (6 Tools)',
    navScopeBuilder: 'Scope Builder ↓',
    badgeZeroUpfront: '$0 Upfront · Pay Only After Deliverable Acceptance',
    badgeRecheck: '1 In-Scope Verification Re-Check Included',
    badgeCsp: "CSP connect-src 'none' · Local Scope Builder",
    heroHeading: 'Productized 48h–72h Engineering, CRM QA & 60fps Technical Video Pilots',
    heroLead:
      'Bounded, fixed-price engagements ($29–$79 USD / USDC) built on the same deterministic engines behind our 21 containerized MCP servers, 16 @v1 GitHub Actions, and verified public engineering samples.',
    suiteHeading: 'Workflow Sync Self-Check Suite',
    suiteLead: 'Four zero-upload tools. Your workflows and exports stay in your browser.',
    suitePilot: 'View the $59 acceptance pilot',
    suiteAudit: '1. Audit blueprint',
    suiteAuditDesc: 'Find sync risks in a Make or n8n export.',
    suiteRedact: '2. Redact export',
    suiteRedactDesc: 'Remove recognized personal fields before sharing.',
    suiteReconcile: '3. Reconcile exports',
    suiteReconcileDesc: 'Match sales to the destination and find gaps.',
    suiteCheck: '4. Check four gates',
    suiteCheckDesc: 'Test writes, replays, refunds and backfill.',
    term1Val: '$0.00 Upfront',
    term1Lbl: 'Review & accept deliverables before settling',
    term2Val: '48h – 72h',
    term2Lbl: 'Predictable single-unit turnaround window',
    term3Val: '1 Free Re-Check',
    term3Lbl: 'Post-fix re-test or in-script revision included',
    term4Val: 'USDC / USDT / Invoice',
    term4Lbl: 'Base USDC, BSC USDT, or USD Commercial Invoice',
    pilotsKicker: 'Fixed-Scope Menu · Transparent Boundaries',
    pilotsHeading: 'Choose a Standardized Pilot Package ($29–$79)',
    pilotsSub:
      'Every package defines its exact unit scope, concrete artifacts, live public proof samples, and included verification re-run upfront.',
    currencySub: 'USD / USDC · $0 upfront',
    selectPilotBtn: 'Scope This Pilot ↓',
    selectedPilotBtn: 'Selected in Scope Builder ✓',
    upfrontNoteCard: '$0 upfront · Pay after acceptance',
    builderKicker: 'Interactive Pilot Scope Builder · 0 Bytes Uploaded',
    builderHeading: 'Configure Your Scope & Generate a Zero-Friction Pilot Request',
    builderSub:
      "Runs 100% locally in your browser tab under strict CSP connect-src 'none'. Compute exact deliverables, In-Scope vs Out-of-Scope boundaries, and open a pre-filled request.",
    lblPilotSelect: '1. Select Fixed-Price Pilot Package',
    lblStackSelect: '2. Repository / Workflow / Source Profile',
    lblTurnaroundSelect: '3. Target Turnaround & Milestone Mode',
    lblSettlementSelect: '4. Post-Acceptance Settlement Preference ($0 Upfront)',
    lblTargetSummary: '5. Public Repo URL, Form Stack, or Brief Summary (Optional)',
    placeholderTargetSummary:
      'e.g. Public repo URL, migration PR count, Gravity Forms -> Make -> HubSpot setup, or 60s video topic (never paste secrets or API keys)...',
    lblContact: '6. Contact Handle or Work Email for Intake Response',
    placeholderContact: '@your-github or engineering@company.com',
    lblRedactCheckbox:
      'Private repository or internal staging URL: omit my summary text from the public GitHub Issue link and coordinate privately via my contact email/handle.',
    settlementBoxTitle: 'Post-Acceptance Settlement Reference',
    noPrepayBadge: 'DO NOT PAY UPFRONT',
    copyAddrBtn: 'Copy Address',
    outDelivHeading: 'Concrete Deliverables',
    outBoundaryHeading: 'Explicit Scope Boundary',
    inScopeHeading: '✓ In-Scope (Included)',
    outScopeHeading: '✕ Out-of-Scope (Separate Milestone)',
    briefPreviewLbl: 'Structured Pilot Scope Brief (Markdown)',
    copyBriefBtn: 'Copy Structured Brief',
    openIssueBtn: 'Open Pre-Filled GitHub Pilot Issue ↗',
    copyBriefMainBtn: 'Copy Brief for Email / DM',
    copied: 'Copied!',
    bannerUpfrontSub: '$0.00 Upfront · 1 Free Re-Check',
    intakePatrolNote:
      'Public GitHub Note: If your codebase or CRM is private, post only a public stack summary + contact email. Our automated intake check monitors new issues every 3 hours and responds promptly.',
    footerNote:
      'NovaCraft Studio (@z121245017-ai) · Fixed-Price Engineering Pilots · $0 Upfront · Zero External Analytics.',
    footerPortal: '21 MCP Developer Portal',
    footerSandbox: '6-Tool Interactive Sandbox',
    footerSamples: 'Public Engineering Samples'
  },
  zh: {
    navPortal: '← 21 款 MCP 总目录',
    navSandbox: '六合一在线试用沙盒',
    navScopeBuilder: '需求定界生成器 ↓',
    badgeZeroUpfront: '$0 预付 · 验收交付物满意后再付款',
    badgeRecheck: '每单含原范围内 1 次免费复测/微调',
    badgeCsp: "严格 CSP connect-src 'none' · 纯本地浏览器计算，数据不上传",
    heroHeading: '产品化 48h–72h 技术审计、CRM 防丢单诊断与 60fps 数据视频试点服务',
    heroLead:
      '清晰定界、固定单价（$29–$79 USD / USDC）的专业技术试点服务，底层依托 NovaCraft 公开维护的 21 款容器化 MCP 服务、16 款 @v1 GitHub Actions 与可在线查验的实测工程样品。',
    suiteHeading: '工作流同步自检套件',
    suiteLead: '四款零上传工具。工作流和导出文件都留在浏览器内。',
    suitePilot: '查看 $59 验收试单',
    suiteAudit: '1. 查蓝图',
    suiteAuditDesc: '检查 Make 或 n8n 导出文件中的同步风险。',
    suiteRedact: '2. 脱敏导出',
    suiteRedactDesc: '分享前移除工具识别出的个人信息。',
    suiteReconcile: '3. 双向对账',
    suiteReconcileDesc: '核对源账单与目标表，找出同步差异。',
    suiteCheck: '4. 四关验收',
    suiteCheckDesc: '检查写入、重放、退款和补录。',
    term1Val: '$0.00 零预付',
    term1Lbl: '先审阅并验收交付物，满意后再结算',
    term2Val: '48h – 72h',
    term2Lbl: '单点明确范围，确定性交付周期',
    term3Val: '含 1 次复测/微调',
    term3Lbl: '明文包含修复后复核重测或原稿微调',
    term4Val: 'USDC / USDT / 账单',
    term4Lbl: '支持 Base USDC、BSC USDT 或正式商业账单',
    pilotsKicker: '标准化固定价服务单 · 边界透明无隐藏加价',
    pilotsHeading: '四大标准化固定价试点服务包 ($29–$79)',
    pilotsSub:
      '每款服务包均提前列明适用单元、具体交付产物、公开可查验的实机样品链接以及包含在内的 1 次复核重测条款。',
    currencySub: 'USD / USDC · 零预付',
    selectPilotBtn: '定界并预约此服务 ↓',
    selectedPilotBtn: '已在下方定界器选中 ✓',
    upfrontNoteCard: '$0 预付 · 验收后结算',
    builderKicker: '交互式需求定界与委托单生成器 · 纯本地运行零上传',
    builderHeading: '在线核定交付边界并一键生成试点委托单',
    builderSub:
      "在浏览器标签页本地运行（CSP connect-src 'none' 物理阻断外发），实时生成准确交付清单、包含/不含边界、1 次免费复测条款及预填委托单。",
    lblPilotSelect: '1. 选择固定价试点服务包',
    lblStackSelect: '2. 目标仓库 / 表单链路 / 成片素材类型',
    lblTurnaroundSelect: '3. 期望交付周期与里程碑模式',
    lblSettlementSelect: '4. 验收后结算方式偏好（$0 预付）',
    lblTargetSummary: '5. 公开仓库链接、表单架构或需求摘要（选填，勿贴私钥或敏感密码）',
    placeholderTargetSummary:
      '例如：公开 GitHub 仓库地址、迁移脚本数量、Gravity Forms -> Make -> HubSpot 链路现象，或 60 秒视频主题说明…',
    lblContact: '6. 接收响应的 GitHub ID 或工作邮箱',
    placeholderContact: '@your-github 或 work-email@company.com',
    lblRedactCheckbox:
      '涉及私有仓库或内部测试站点：在公开 GitHub Issue 链接中自动隐去上方具体摘要，仅提交技术栈类型与联系邮箱，待响应后私下交接。',
    settlementBoxTitle: '验收通过后结算参考信息',
    noPrepayBadge: '验收前请勿提前打款',
    copyAddrBtn: '复制收款地址',
    outDelivHeading: '确定性交付清单 (Deliverables)',
    outBoundaryHeading: '明确范围边界 (In-Scope vs Out-of-Scope)',
    inScopeHeading: '✓ 本单包含范围 (In-Scope)',
    outScopeHeading: '✕ 不含范围 (超出按独立里程碑另报)',
    briefPreviewLbl: '结构化试点定界书预览 (Markdown)',
    copyBriefBtn: '复制结构化 Brief',
    openIssueBtn: '一键打开预填 GitHub 试点委托单 ↗',
    copyBriefMainBtn: '一键复制 Brief 文本',
    copied: '已复制',
    bannerUpfrontSub: '$0.00 预付 · 含 1 次免费复测',
    intakePatrolNote:
      '公开委托单提示：若您的代码库或 CRM 含私有信息，可仅填公开摘要并留下联系邮箱，我们的 3 小时自动化巡检会自动捕捉并及时响应对接。',
    footerNote:
      'NovaCraft Studio (@z121245017-ai) · 标准化固定价工程试点 · 零预付验收结算 · 无第三方统计脚本。',
    footerPortal: '21 款 MCP 开发者门户',
    footerSandbox: '六合一在线试用沙盒',
    footerSamples: '公开实测工程样品库'
  }
};

const state = {
  lang: 'en',
  pilotId: 'pilot-01',
  stackPresetId: 'node-pg',
  turnaroundId: 'standard',
  settlementId: 'base-usdc',
  targetSummary: '',
  contactChannel: '',
  redactPublicIssue: false,
  lastBriefMarkdown: ''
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
    if (saved === 'en' || saved === 'zh') {
      state.lang = saved;
    }
  } catch {
    // Ignore storage restrictions
  }

  const hashId = (window.location.hash || '').replace(/^#/, '').trim();
  const matchedPilot = PILOT_PACKAGES.find((p) => p.id === hashId);
  if (matchedPilot) {
    state.pilotId = matchedPilot.id;
    state.stackPresetId = matchedPilot.stackPresets[0].id;
  }
}

function saveLang(lang) {
  try {
    window.localStorage.setItem('novacraft_portal_lang', lang);
  } catch {
    // Ignore storage restrictions
  }
}

async function copyWithFeedback(btnEl, text) {
  const original = btnEl.textContent;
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
      btnEl.textContent = original;
    }, 1300);
  } catch {
    btnEl.textContent = original;
  }
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  const summaryInput = document.getElementById('targetSummaryInput');
  if (summaryInput) {
    summaryInput.setAttribute('placeholder', t('placeholderTargetSummary'));
  }
  const contactInput = document.getElementById('contactInput');
  if (contactInput) {
    contactInput.setAttribute('placeholder', t('placeholderContact'));
  }

  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === state.lang);
  });
}

function renderPilotCards() {
  const grid = document.getElementById('pilotsGrid');
  if (!grid) return;
  const isZh = state.lang === 'zh';

  grid.innerHTML = PILOT_PACKAGES.map((p) => {
    const isSelected = p.id === state.pilotId;
    const title = isZh ? p.titleZh : p.titleEn;
    const unit = isZh ? p.unitScopeZh : p.unitScopeEn;
    const summary = isZh ? p.summaryZh : p.summaryEn;
    const slaBadge = isZh ? p.turnaroundBadgeZh : p.turnaroundBadgeEn;
    const catBadge = isZh ? p.categoryBadgeZh : p.categoryBadgeEn;
    const deliverables = isZh ? p.deliverablesZh : p.deliverablesEn;
    const recheck = isZh ? p.recheckClauseZh : p.recheckClauseEn;

    const samplesHtml = p.sampleLinks
      .map((link) => {
        const lbl = isZh ? link.labelZh : link.labelEn;
        const extAttrs = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a class="sample-link-chip" href="${escapeHtml(link.url)}"${extAttrs}>${escapeHtml(lbl)}</a>`;
      })
      .join('');

    return `
      <article class="pilot-card${isSelected ? ' is-selected' : ''}" id="${escapeHtml(p.id)}">
        <div>
          <div class="pilot-top">
            <div>
              <div class="pilot-meta-tags">
                <span class="pilot-code">${escapeHtml(p.code)}</span>
                <span class="pilot-sla-tag">${escapeHtml(slaBadge)}</span>
                <span class="pilot-sla-tag">${escapeHtml(catBadge)}</span>
              </div>
              <h3 class="pilot-title">${escapeHtml(title)}</h3>
              <div class="pilot-unit">${escapeHtml(unit)}</div>
            </div>
            <div class="pilot-price-box">
              <span class="pilot-price">$${p.priceUsd}</span>
              <span class="pilot-currency">${escapeHtml(t('currencySub'))}</span>
            </div>
          </div>

          <p class="pilot-summary">${escapeHtml(summary)}</p>

          <ul class="pilot-deliv-list">
            ${deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
          </ul>
        </div>

        <div>
          <div class="pilot-recheck-note" style="margin-bottom:10px">${escapeHtml(recheck)}</div>
          <div class="pilot-samples-bar" style="margin-bottom:12px">
            ${samplesHtml}
          </div>
          <div class="pilot-card-footer">
            <span class="upfront-zero-tag">${escapeHtml(t('upfrontNoteCard'))}</span>
            <button type="button" class="btn ${isSelected ? 'btn-primary' : ''}" data-select-pilot="${escapeHtml(p.id)}">
              ${escapeHtml(isSelected ? t('selectedPilotBtn') : t('selectPilotBtn'))}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function populateSelectOptions() {
  const isZh = state.lang === 'zh';
  const pilotSelect = document.getElementById('pilotSelect');
  const stackSelect = document.getElementById('stackSelect');
  const turnaroundSelect = document.getElementById('turnaroundSelect');
  const settlementSelect = document.getElementById('settlementSelect');

  if (pilotSelect) {
    pilotSelect.innerHTML = PILOT_PACKAGES.map((p) => {
      const label = isZh
        ? `${p.code} · $${p.priceUsd} USD — ${p.titleZh} (${p.turnaroundHours}h)`
        : `${p.code} · $${p.priceUsd} USD — ${p.titleEn} (${p.turnaroundHours}h)`;
      return `<option value="${escapeHtml(p.id)}"${p.id === state.pilotId ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    }).join('');
  }

  const activePilot = getPilotById(state.pilotId);
  if (!activePilot.stackPresets.some((s) => s.id === state.stackPresetId)) {
    state.stackPresetId = activePilot.stackPresets[0].id;
  }

  if (stackSelect) {
    stackSelect.innerHTML = activePilot.stackPresets
      .map((s) => {
        const label = isZh ? s.labelZh : s.labelEn;
        return `<option value="${escapeHtml(s.id)}"${s.id === state.stackPresetId ? ' selected' : ''}>${escapeHtml(label)}</option>`;
      })
      .join('');
  }

  if (turnaroundSelect) {
    turnaroundSelect.innerHTML = TURNAROUND_WINDOWS.map((w) => {
      const label = isZh ? w.labelZh : w.labelEn;
      return `<option value="${escapeHtml(w.id)}"${w.id === state.turnaroundId ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    }).join('');
  }

  if (settlementSelect) {
    settlementSelect.innerHTML = SERVICES_PAYMENT_CONFIG.settlementOptions
      .map((s) => {
        const label = isZh ? s.labelZh : s.labelEn;
        return `<option value="${escapeHtml(s.id)}"${s.id === state.settlementId ? ' selected' : ''}>${escapeHtml(label)}</option>`;
      })
      .join('');
  }
}

function renderScopePlanOutput() {
  const isZh = state.lang === 'zh';
  const plan = buildPilotScopePlan({
    pilotId: state.pilotId,
    stackPresetId: state.stackPresetId,
    turnaroundId: state.turnaroundId,
    settlementId: state.settlementId,
    targetSummary: state.targetSummary,
    contactChannel: state.contactChannel,
    redactPublicIssue: state.redactPublicIssue,
    lang: state.lang
  });

  state.lastBriefMarkdown = plan.briefMarkdown;

  const turnaroundHint = document.getElementById('turnaroundHint');
  if (turnaroundHint) {
    turnaroundHint.textContent = isZh ? plan.turnaround.noteZh : plan.turnaround.noteEn;
  }

  const onchainRow = document.getElementById('onchainWalletRow');
  const invoiceNote = document.getElementById('invoiceOnlyNote');
  const settlementInstr = document.getElementById('settlementInstructionText');
  const instrText = isZh ? plan.settlement.instructionZh : plan.settlement.instructionEn;

  if (plan.settlement.kind === 'onchain') {
    if (onchainRow) onchainRow.classList.remove('hidden');
    if (invoiceNote) invoiceNote.classList.add('hidden');
    if (settlementInstr) settlementInstr.textContent = instrText;
  } else {
    if (onchainRow) onchainRow.classList.add('hidden');
    if (invoiceNote) {
      invoiceNote.classList.remove('hidden');
      invoiceNote.textContent = instrText;
    }
  }

  const bannerCode = document.getElementById('outBannerCode');
  const bannerTitle = document.getElementById('outBannerTitle');
  const bannerPrice = document.getElementById('outBannerPrice');
  const bannerSub = document.getElementById('outBannerSub');

  if (bannerCode) {
    bannerCode.textContent = `${plan.pilot.code} · ${plan.effectiveTurnaroundLabel}`;
  }
  if (bannerTitle) {
    bannerTitle.textContent = isZh ? plan.pilot.titleZh : plan.pilot.titleEn;
  }
  if (bannerPrice) {
    bannerPrice.textContent = plan.priceFormatted;
  }
  if (bannerSub) {
    bannerSub.textContent = t('bannerUpfrontSub');
  }

  const delivList = document.getElementById('outDeliverablesList');
  if (delivList) {
    delivList.innerHTML = plan.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('');
  }

  const inList = document.getElementById('outInScopeList');
  if (inList) {
    inList.innerHTML = plan.inScope.map((d) => `<li>${escapeHtml(d)}</li>`).join('');
  }

  const outList = document.getElementById('outOutOfScopeList');
  if (outList) {
    outList.innerHTML = plan.outOfScope.map((d) => `<li>${escapeHtml(d)}</li>`).join('');
  }

  const recheckBanner = document.getElementById('outRecheckBanner');
  if (recheckBanner) {
    recheckBanner.textContent = plan.recheckClause;
  }

  const briefPre = document.getElementById('outBriefPre');
  if (briefPre) {
    briefPre.textContent = plan.briefMarkdown;
  }

  const openIssueBtn = document.getElementById('openIntakeIssueBtn');
  if (openIssueBtn) {
    openIssueBtn.setAttribute('href', plan.issueUrl);
  }
}

function renderAll() {
  applyStaticTranslations();
  renderPilotCards();
  populateSelectOptions();
  renderScopePlanOutput();
}

function initEvents() {
  const qrBox = document.getElementById('settlementQrBox');
  if (qrBox) {
    qrBox.innerHTML = renderSettlementWalletQrSvg();
  }

  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang-btn');
      if (nextLang === 'en' || nextLang === 'zh') {
        state.lang = nextLang;
        saveLang(nextLang);
        renderAll();
      }
    });
  });

  const pilotsGrid = document.getElementById('pilotsGrid');
  if (pilotsGrid) {
    pilotsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-pilot]');
      if (!btn) return;
      const chosenId = btn.getAttribute('data-select-pilot');
      const chosen = getPilotById(chosenId);
      state.pilotId = chosen.id;
      state.stackPresetId = chosen.stackPresets[0].id;
      renderAll();
      const builderEl = document.getElementById('scope-builder');
      if (builderEl && typeof builderEl.scrollIntoView === 'function') {
        builderEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  const pilotSelect = document.getElementById('pilotSelect');
  if (pilotSelect) {
    pilotSelect.addEventListener('change', () => {
      const chosen = getPilotById(pilotSelect.value);
      state.pilotId = chosen.id;
      state.stackPresetId = chosen.stackPresets[0].id;
      renderPilotCards();
      populateSelectOptions();
      renderScopePlanOutput();
    });
  }

  const stackSelect = document.getElementById('stackSelect');
  if (stackSelect) {
    stackSelect.addEventListener('change', () => {
      state.stackPresetId = stackSelect.value;
      renderScopePlanOutput();
    });
  }

  const turnaroundSelect = document.getElementById('turnaroundSelect');
  if (turnaroundSelect) {
    turnaroundSelect.addEventListener('change', () => {
      state.turnaroundId = turnaroundSelect.value;
      renderScopePlanOutput();
    });
  }

  const settlementSelect = document.getElementById('settlementSelect');
  if (settlementSelect) {
    settlementSelect.addEventListener('change', () => {
      state.settlementId = settlementSelect.value;
      renderScopePlanOutput();
    });
  }

  const summaryInput = document.getElementById('targetSummaryInput');
  if (summaryInput) {
    summaryInput.addEventListener('input', () => {
      state.targetSummary = summaryInput.value;
      renderScopePlanOutput();
    });
  }

  const contactInput = document.getElementById('contactInput');
  if (contactInput) {
    contactInput.addEventListener('input', () => {
      state.contactChannel = contactInput.value;
      renderScopePlanOutput();
    });
  }

  const redactCheckbox = document.getElementById('redactPublicCheckbox');
  if (redactCheckbox) {
    redactCheckbox.addEventListener('change', () => {
      state.redactPublicIssue = redactCheckbox.checked;
      renderScopePlanOutput();
    });
  }

  const copyAddrBtn = document.getElementById('copySettlementAddrBtn');
  if (copyAddrBtn) {
    copyAddrBtn.addEventListener('click', () => {
      copyWithFeedback(copyAddrBtn, SERVICES_PAYMENT_CONFIG.walletAddress);
    });
  }

  const copyBriefMiniBtn = document.getElementById('copyBriefMiniBtn');
  if (copyBriefMiniBtn) {
    copyBriefMiniBtn.addEventListener('click', () => {
      copyWithFeedback(copyBriefMiniBtn, state.lastBriefMarkdown);
    });
  }

  const copyBriefMainBtn = document.getElementById('copyBriefMainBtn');
  if (copyBriefMainBtn) {
    copyBriefMainBtn.addEventListener('click', () => {
      copyWithFeedback(copyBriefMainBtn, state.lastBriefMarkdown);
    });
  }
}

loadInitialState();
renderAll();
initEvents();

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
    brandSub: 'Workflow checks',
    navPortal: '← 21 MCP Catalog',
    navSandbox: 'Interactive Sandbox (7 Tools)',
    navOtherPilots: 'Other pilots',
    heroHeading: 'Check workflow sync and n8n upgrades',
    heroLead: 'Find missing orders, duplicate rows and upgrade risks in your browser. For $59, get an evidence report on one existing workflow and one post-fix re-check. Pay after acceptance.',
    workflowEmail: 'Email about my workflow',
    copyInquiry: 'Copy inquiry template',
    copyEmail: 'Copy email address',
    inquiryNote: 'Start with your systems, the symptom and the test setup you have. Keep production keys and real customer data private.',
    inquirySubject: 'Workflow check inquiry',
    inquiryBody: 'Systems (source → automation → destination):\nSymptom (missing rows, duplicates or refund drift):\nTest setup available (staging or redacted exports):\n',
    otherPilots: 'Other fixed-price engineering and video pilots',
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
    suiteUpgrade: 'See a sample n8n upgrade report',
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
    builderSub: 'Choose a pilot and build a scope brief in your browser. Preview the brief before sharing it by email.',
    lblPilotSelect: '1. Select Fixed-Price Pilot Package',
    lblStackSelect: '2. Repository / Workflow / Source Profile',
    lblTurnaroundSelect: '3. Target Turnaround & Milestone Mode',
    lblSettlementSelect: '4. Post-Acceptance Settlement Preference ($0 Upfront)',
    lblTargetSummary: '5. Project summary for private email (optional)',
    placeholderTargetSummary:
      'e.g. Public repo URL, migration PR count, Gravity Forms -> Make -> HubSpot setup, or 60s video topic (never paste secrets or API keys)...',
    lblContact: '6. Reply address or contact for private email (optional)',
    placeholderContact: '@your-github or engineering@company.com',
    lblRedactCheckbox: 'Private project. Hide the public GitHub Issue option.',
    settlementBoxTitle: 'Post-Acceptance Settlement Reference',
    noPrepayBadge: 'DO NOT PAY UPFRONT',
    copyAddrBtn: 'Copy Address',
    outDelivHeading: 'Concrete Deliverables',
    outBoundaryHeading: 'Explicit Scope Boundary',
    inScopeHeading: '✓ In-Scope (Included)',
    outScopeHeading: '✕ Out-of-Scope (Separate Milestone)',
    briefPreviewLbl: 'Structured Pilot Scope Brief (Markdown)',
    copyBriefBtn: 'Copy Structured Brief',
    emailIntake: 'Email this brief privately',
    pilotSubject: 'Pilot inquiry',
    openIssueBtn: 'Open public GitHub Issue draft',
    copyBriefMainBtn: 'Copy private brief',
    copied: 'Copied.',
    copyManually: 'Copy the selected text.',
    bannerUpfrontSub: '$0.00 Upfront · 1 Free Re-Check',
    publicIssueNote: 'The draft contains selected options only. Your summary and contact stay in the private brief.',
    footerNote:
      'NovaCraft Studio (@z121245017-ai) · Fixed-Price Engineering Pilots · $0 Upfront · Zero External Analytics.',
    footerPortal: '21 MCP Developer Portal',
    footerSandbox: '7-Tool Interactive Sandbox',
    footerSamples: 'Public Engineering Samples'
  },
  zh: {
    brandSub: '工作流验收',
    navPortal: '← 21 款 MCP 总目录',
    navSandbox: '七合一在线试用沙盒',
    navOtherPilots: '其他试单',
    heroHeading: '检查工作流漏单与 n8n 升级风险',
    heroLead: '在浏览器中查找漏单、重复记录和升级风险。$59 验收一条已有流程，交付证据报告和一次修后复测，验收后付款。',
    workflowEmail: '邮件咨询我的工作流',
    copyInquiry: '复制询问模板',
    copyEmail: '复制邮箱',
    inquiryNote: '首次联系只需说明系统、症状和可用测试条件。请勿发送生产密钥或真实客户资料。',
    inquirySubject: '工作流验收询问',
    inquiryBody: '系统（来源 → 自动化 → 目标表）：\n症状（漏单、重复记录或退款错账）：\n可用测试条件（测试环境或脱敏导出）：\n',
    otherPilots: '其他固定价工程和视频试单',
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
    suiteUpgrade: '查看 n8n 升级样例报告',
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
    builderSub: '在浏览器中选择试单并生成需求摘要。发邮件前可预览内容。',
    lblPilotSelect: '1. 选择固定价试点服务包',
    lblStackSelect: '2. 目标仓库 / 表单链路 / 成片素材类型',
    lblTurnaroundSelect: '3. 期望交付周期与里程碑模式',
    lblSettlementSelect: '4. 验收后结算方式偏好（$0 预付）',
    lblTargetSummary: '5. 私密邮件的项目摘要（选填）',
    placeholderTargetSummary:
      '例如：公开 GitHub 仓库地址、迁移脚本数量、Gravity Forms -> Make -> HubSpot 链路现象，或 60 秒视频主题说明…',
    lblContact: '6. 私密邮件的回复邮箱或联系方式（选填）',
    placeholderContact: '@your-github 或 work-email@company.com',
    lblRedactCheckbox: '私密项目。隐藏公开 GitHub Issue 选项。',
    settlementBoxTitle: '验收通过后结算参考信息',
    noPrepayBadge: '验收前请勿提前打款',
    copyAddrBtn: '复制收款地址',
    outDelivHeading: '确定性交付清单 (Deliverables)',
    outBoundaryHeading: '明确范围边界 (In-Scope vs Out-of-Scope)',
    inScopeHeading: '✓ 本单包含范围 (In-Scope)',
    outScopeHeading: '✕ 不含范围 (超出按独立里程碑另报)',
    briefPreviewLbl: '结构化试点定界书预览 (Markdown)',
    copyBriefBtn: '复制结构化 Brief',
    emailIntake: '通过私密邮件发送摘要',
    pilotSubject: '试单询问',
    openIssueBtn: '打开公开 GitHub Issue 草稿',
    copyBriefMainBtn: '复制私密摘要',
    copied: '已复制',
    copyManually: '请复制选中的文字。',
    bannerUpfrontSub: '$0.00 预付 · 含 1 次免费复测',
    publicIssueNote: '草稿只包含所选的固定选项。项目摘要和联系方式仅保留在私密委托单中。',
    footerNote:
      'NovaCraft Studio (@z121245017-ai) · 标准化固定价工程试点 · 零预付验收结算 · 无第三方统计脚本。',
    footerPortal: '21 款 MCP 开发者门户',
    footerSandbox: '七合一在线试用沙盒',
    footerSamples: '公开实测工程样品库'
  }
};

const state = {
  lang: 'en',
  pilotId: 'pilot-01',
  stackPresetId: 'node-pg',
  turnaroundId: 'standard',
  settlementId: SERVICES_PAYMENT_CONFIG.defaultSettlementId,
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

function setMailto(linkId, subject, body) {
  const email = SERVICES_PAYMENT_CONFIG.contactEmail;
  const fields = new URLSearchParams({ subject, body });
  const query = fields.toString().replace(/\+/g, '%20');
  document.getElementById(linkId).href = `mailto:${email}?${query}`;
}

async function copyWithFeedback(text, section) {
  const status = document.getElementById(`${section}CopyStatus`);
  const fallback = document.getElementById(`${section}CopyFallback`);
  try {
    await navigator.clipboard.writeText(text);
    fallback.hidden = true;
    status.textContent = t('copied');
  } catch {
    fallback.value = text;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
    status.textContent = t('copyManually');
  }
}

// Previously shared pilot and builder links still open the relevant section.
function revealPilotAnchor() {
  const hash = window.location.hash.slice(1);
  const pilot = PILOT_PACKAGES.find(({ id }) => id === hash);
  if (pilot && pilot.id !== state.pilotId) {
    state.pilotId = pilot.id;
    state.stackPresetId = pilot.stackPresets[0].id;
    renderAll();
  }
  if (hash === 'other-pilots' || hash === 'scope-builder' || pilot) {
    document.getElementById('other-pilots').open = true;
    document.getElementById(hash)?.scrollIntoView();
  }
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.title = state.lang === 'zh'
    ? '工作流同步及 n8n 升级检查 | NovaCraft Studio'
    : 'Workflow Sync and n8n Upgrade Checks | NovaCraft Studio';
  setMailto('workflowEmailLink', t('inquirySubject'), t('inquiryBody'));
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

  const onchain = plan.settlement.kind === 'onchain';
  onchainRow.classList.toggle('hidden', !onchain);
  invoiceNote.classList.toggle('hidden', onchain);
  const qrBox = document.getElementById('settlementQrBox');
  if (onchain) {
    if (!qrBox.firstElementChild) qrBox.innerHTML = renderSettlementWalletQrSvg();
    document.getElementById('settlementWalletCode').textContent = SERVICES_PAYMENT_CONFIG.walletAddress;
    settlementInstr.textContent = instrText;
  } else {
    qrBox.replaceChildren();
    document.getElementById('settlementWalletCode').textContent = '';
    document.getElementById('walletCopyStatus').textContent = '';
    document.getElementById('walletCopyFallback').hidden = true;
    invoiceNote.textContent = instrText;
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

  setMailto('emailIntakeBtn', t('pilotSubject'), plan.briefMarkdown);
  document.getElementById('openIntakeIssueBtn').href = plan.issueUrl;
  document.getElementById('publicIssueOption').hidden = plan.redactPublicIssue;
}

function renderAll() {
  applyStaticTranslations();
  renderPilotCards();
  populateSelectOptions();
  renderScopePlanOutput();
}

function initEvents() {
  document.getElementById('copyWorkflowInquiryBtn').addEventListener('click', () => {
    copyWithFeedback(t('inquiryBody'), 'workflow');
  });
  document.getElementById('copyWorkflowEmailBtn').addEventListener('click', () => {
    copyWithFeedback(SERVICES_PAYMENT_CONFIG.contactEmail, 'workflow');
  });
  window.addEventListener('hashchange', revealPilotAnchor);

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
      copyWithFeedback(SERVICES_PAYMENT_CONFIG.walletAddress, 'wallet');
    });
  }

  const copyBriefMiniBtn = document.getElementById('copyBriefMiniBtn');
  if (copyBriefMiniBtn) {
    copyBriefMiniBtn.addEventListener('click', () => {
      copyWithFeedback(state.lastBriefMarkdown, 'brief');
    });
  }

  const copyBriefMainBtn = document.getElementById('copyBriefMainBtn');
  if (copyBriefMainBtn) {
    copyBriefMainBtn.addEventListener('click', () => {
      copyWithFeedback(state.lastBriefMarkdown, 'brief');
    });
  }
}

loadInitialState();
renderAll();
initEvents();
revealPilotAnchor();

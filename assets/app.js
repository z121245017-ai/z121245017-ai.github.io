import { scanManifestText, SCANNER_PRESETS } from './scanner.mjs';
import { MCP_SERVERS, WEB_WORKBENCHES } from './catalog.mjs';

const I18N = {
  en: {
    navSandbox: 'Interactive Sandbox (7 Tools)',
    navScanner: 'Supply-Chain Scanner',
    navMcp: '21 MCP & Actions',
    navDesks: 'Live Workbenches',
    navGithub: 'GitHub @z121245017-ai',
    eyebrow: 'NovaCraft Engineering Studio · Offline-First DevSecOps & Protocol Tooling',
    heroTitle: 'Deterministic CLI/MCP Security Gates, Financial Calculators & Protocol Workbenches.',
    heroLead: 'Zero-dependency Node.js MCP servers, @v1 GitHub Actions, browser-resident binary & actuarial studios, and HTTP 402 (x402) USDC micropayment endpoints.',
    heroWorkflowCta: '4 Zero-Upload Workflow Sync Tools + $59 Pilot',
    heroSandboxCta: 'Launch Interactive Sandbox (7 Live Tools)',
    heroCatalogCta: 'Browse 21 MCP & @v1 Actions ↓',
    statMcpVal: '21',
    statMcpLbl: 'Containerized MCP Servers',
    statActionsVal: '16',
    statActionsLbl: 'GitHub Actions (@v1)',
    statDesksVal: '11',
    statDesksLbl: 'Live Web & Alipay Desks',
    statCspVal: "connect-src 'none'",
    statCspLbl: 'Browser Scanner Isolation',
    scannerKicker: 'Embedded Local Utility · Runs 100% In-Browser',
    scannerTitle: 'Offline package.json & Lockfile License + postinstall Supply-Chain Quick Scanner',
    scannerSub: 'Paste any package.json or package-lock.json snippet to flag AGPL-3.0 / SSPL / BUSL-1.1 SaaS copyleft contamination, wildcard * or git+http:// specs, and preinstall/postinstall shell hooks.',
    preset1: 'Sample 1: Risky SaaS package.json',
    preset2: 'Sample 2: Lockfile v3 Copyleft',
    presetClean: 'Clean Baseline',
    inputLabel: 'Manifest / Lockfile JSON Input',
    clearBtn: 'Clear',
    runScanBtn: 'Run Static Audit',
    cspNote: "Strict CSP connect-src 'none' · 0 bytes leave this tab",
    tabMcpLabel: 'Containerized MCP Servers & GitHub Actions (@v1)',
    tabDesksLabel: 'Live Web Workbenches & Protocol Demos',
    filterAll: 'All (21)',
    filterAction: 'GitHub Action @v1 (16)',
    filterSecurity: 'Security & CI Gates (11)',
    filterAgent: 'Agent & Data Ops (6)',
    filterSystems: 'Systems & Mainframe (2)',
    filterX402: 'x402 Micropayments (2)',
    searchPlaceholder: 'Search MCP servers, SBOM, SPDX, OFX, PDF, EXIF, QR, OpenAPI, COBOL, QNX...',
    copyMcpJson: 'Copy mcpServers JSON',
    previewSnippet: 'Toggle Config Preview',
    glamaPage: 'Glama Server',
    githubRepo: 'GitHub Repo',
    copyCurl: 'Copy curl Probe',
    copied: 'Copied!',
    copyFix: 'Copy Fix',
    verdictBlock: 'BLOCK · High-Risk Supply-Chain or Copyleft Findings',
    verdictReview: 'REVIEW · Warnings Require Engineering Check',
    verdictPass: 'PASS · Clean Pinned Manifest Baseline',
    pkgsScanned: 'Packages',
    critLabel: 'Critical',
    warnLabel: 'Warn',
    noFindings: 'Zero restricted licenses, mutable specs, or automatic install hooks detected in this manifest.',
    footerNote: 'NovaCraft Studio (@z121245017-ai) · MIT Open Source · Built with strict offline-first engineering.'
  },
  zh: {
    navSandbox: '七合一试用沙盒',
    navScanner: '供应链快扫',
    navMcp: '21 款 MCP 与 Action',
    navDesks: '在线工作台',
    navGithub: 'GitHub @z121245017-ai',
    eyebrow: 'NovaCraft 独立研发工作室 · 离线优先 DevSecOps 与协议工程',
    heroTitle: '确定性 CLI/MCP 安全门禁、金融精算工具与链上协议工作台',
    heroLead: '专注零外部依赖 Node.js MCP 服务、GitHub Actions (@v1) PR 门禁、纯前端二进制与现金流精算台，以及 HTTP 402 (x402) 按次微支付接口。',
    heroWorkflowCta: '4 个零上传工作流同步工具与 $59 试单',
    heroSandboxCta: '打开七合一在线免费试用沙盒 (7 款工具)',
    heroCatalogCta: '浏览 21 款 MCP 与 Action 目录 ↓',
    statMcpVal: '21',
    statMcpLbl: '容器化 MCP 服务',
    statActionsVal: '16',
    statActionsLbl: 'GitHub Actions (@v1) 门禁',
    statDesksVal: '11',
    statDesksLbl: '在线工作台与支付宝轻应用',
    statCspVal: "connect-src 'none'",
    statCspLbl: '浏览器端网络隔离策略',
    scannerKicker: '内嵌本地实用工具 · 纯浏览器端静态解析',
    scannerTitle: '离线 package.json / Lockfile 传染协议与 postinstall 供应链快速扫描器',
    scannerSub: '直接粘贴 package.json 或 package-lock.json 片段，即时排查 AGPL-3.0 / SSPL / BUSL-1.1 商业传染协议、* 通配符与 git+http:// 明文源，以及 preinstall/postinstall 自动执行钩子。',
    preset1: '示例 1：高风险 SaaS package.json',
    preset2: '示例 2：Lockfile v3 传染协议审计',
    presetClean: '合规锁定基线',
    inputLabel: '粘贴 package.json 或 package-lock.json 片段',
    clearBtn: '清空',
    runScanBtn: '立即静态扫描',
    cspNote: "严格 CSP connect-src 'none' · 零网络外发请求",
    tabMcpLabel: '容器化 MCP 服务与 GitHub Actions (@v1)',
    tabDesksLabel: '在线交互工作台与协议演示',
    filterAll: '全部 (21)',
    filterAction: 'GitHub Action @v1 (16)',
    filterSecurity: '安全与隐私门禁 (11)',
    filterAgent: '智能体与数据工程 (6)',
    filterSystems: '实时内核与大型机 (2)',
    filterX402: 'x402 微支付网关 (2)',
    searchPlaceholder: '搜索 MCP 名称、SBOM、OFX、PDF、EXIF、OpenAPI、COBOL、QNX...',
    copyMcpJson: '复制 mcpServers JSON',
    previewSnippet: '展开/收起配置预览',
    glamaPage: 'Glama 主页',
    githubRepo: 'GitHub 仓库',
    copyCurl: '复制 curl 验证命令',
    copied: '已复制',
    copyFix: '复制修复命令',
    verdictBlock: '阻断 (BLOCK) · 发现高危钩子或传染性协议',
    verdictReview: '复核 (REVIEW) · 存在待确认工程告警',
    verdictPass: '通过 (PASS) · 未发现高危供应链与许可证隐患',
    pkgsScanned: '扫描包数',
    critLabel: '高危',
    warnLabel: '告警',
    noFindings: '当前清单未检出受限传染协议、浮动未锁定依赖或自动安装脚本。',
    footerNote: 'NovaCraft Studio (@z121245017-ai) · MIT 开源许可 · 坚持确定性与本地优先工程实践。'
  }
};

const state = {
  lang: 'en',
  activeTab: 'mcp',
  mcpFilter: 'all',
  mcpQuery: '',
  expandedSnippets: new Set(['zerolock-mcp'])
};

function loadSavedLang() {
  try {
    const saved = window.localStorage.getItem('novacraft_portal_lang');
    if (saved === 'en' || saved === 'zh') state.lang = saved;
  } catch {
    // Ignore storage access errors in strict privacy contexts
  }
}

function saveLang(lang) {
  try {
    window.localStorage.setItem('novacraft_portal_lang', lang);
  } catch {
    // Ignore
  }
}

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function copyTextWithFeedback(btnEl, text) {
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
  const searchEl = document.getElementById('mcpSearchInput');
  if (searchEl) {
    searchEl.setAttribute('placeholder', t('searchPlaceholder'));
  }
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === state.lang);
  });
}

function renderScannerResult() {
  const inputEl = document.getElementById('manifestInput');
  const bannerEl = document.getElementById('scannerVerdictBanner');
  const listEl = document.getElementById('scannerFindingsList');
  if (!inputEl || !bannerEl || !listEl) return;

  const res = scanManifestText(inputEl.value);

  if (!res.ok) {
    bannerEl.className = 'verdict-banner is-neutral';
    const msg = state.lang === 'zh' ? res.parseErrorZh : res.parseError;
    bannerEl.innerHTML = `<div class="verdict-left"><span class="verdict-pill">${escapeHtml(res.verdict)}</span><span>${escapeHtml(msg)}</span></div>`;
    listEl.innerHTML = '';
    return;
  }

  let bannerClass = 'verdict-banner is-pass';
  let verdictText = t('verdictPass');
  if (res.verdict === 'BLOCK') {
    bannerClass = 'verdict-banner is-block';
    verdictText = t('verdictBlock');
  } else if (res.verdict === 'REVIEW') {
    bannerClass = 'verdict-banner is-review';
    verdictText = t('verdictReview');
  }

  bannerEl.className = bannerClass;
  bannerEl.innerHTML = `
    <div class="verdict-left">
      <span class="verdict-pill">${escapeHtml(res.format)}</span>
      <span>${escapeHtml(verdictText)}</span>
    </div>
    <div class="verdict-metrics">
      <span>${escapeHtml(t('pkgsScanned'))}: ${res.scannedPackages}</span>
      <span>${escapeHtml(t('critLabel'))}: ${res.counts.critical}</span>
      <span>${escapeHtml(t('warnLabel'))}: ${res.counts.warn}</span>
    </div>
  `;

  if (res.findings.length === 0) {
    listEl.innerHTML = `<div class="finding-card"><div class="finding-detail" style="margin:0">${escapeHtml(t('noFindings'))}</div></div>`;
    return;
  }

  listEl.innerHTML = res.findings
    .map((f, idx) => {
      const title = state.lang === 'zh' ? f.titleZh : f.titleEn;
      const detail = state.lang === 'zh' ? f.detailZh : f.detailEn;
      return `
        <article class="finding-card">
          <div class="finding-top">
            <span class="sev-tag sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)} · ${escapeHtml(f.ruleId)}</span>
            <span class="finding-subject">${escapeHtml(f.subject)}</span>
          </div>
          <div class="finding-title">${escapeHtml(title)}</div>
          <p class="finding-detail">${escapeHtml(detail)}</p>
          <div class="finding-fix">
            <code>${escapeHtml(f.remediation)}</code>
            <button type="button" class="copy-mini" data-copy-fix="${idx}">${escapeHtml(t('copyFix'))}</button>
          </div>
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-copy-fix]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-copy-fix'));
      const item = res.findings[idx];
      if (item) copyTextWithFeedback(btn, item.remediation);
    });
  });
}

function matchesMcpFilter(item) {
  if (state.mcpFilter === 'action' && !item.hasActionV1) return false;
  if (state.mcpFilter === 'security' && item.category !== 'security') return false;
  if (state.mcpFilter === 'agent-ops' && item.category !== 'agent-ops') return false;
  if (state.mcpFilter === 'systems' && item.category !== 'systems') return false;
  if (state.mcpFilter === 'x402' && item.category !== 'x402') return false;

  if (state.mcpQuery) {
    const q = state.mcpQuery.toLowerCase();
    const hay = [
      item.slug,
      item.name,
      item.summaryEn,
      item.summaryZh,
      ...item.tags
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function renderMcpCatalog() {
  const grid = document.getElementById('mcpCardsGrid');
  if (!grid) return;

  const filtered = MCP_SERVERS.filter(matchesMcpFilter);
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="catalog-card"><p class="card-desc">No matching MCP servers for current filter.</p></div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((srv) => {
      const summary = state.lang === 'zh' ? srv.summaryZh : srv.summaryEn;
      const secLabel = state.lang === 'zh' ? srv.secondaryLabelZh : srv.secondaryLabelEn;
      const isExpanded = state.expandedSnippets.has(srv.slug);
      const repoUrl = `https://github.com/z121245017-ai/${srv.slug}`;
      const glamaUrl = `https://glama.ai/mcp/servers/z121245017-ai/${srv.slug}`;

      return `
        <article class="catalog-card" data-mcp-slug="${escapeHtml(srv.slug)}">
          <div>
            <div class="card-head">
              <div>
                <h3 class="card-title">${escapeHtml(srv.name)}</h3>
                <div class="card-slug">z121245017-ai/${escapeHtml(srv.slug)}</div>
              </div>
              <div class="badge-row">
                <span class="status-badge">Glama MCP</span>
                ${srv.hasActionV1 ? '<span class="status-badge action-v1">Action @v1</span>' : ''}
              </div>
            </div>
            <p class="card-desc" style="margin-top:10px">${escapeHtml(summary)}</p>
            <div class="tag-list" style="margin-top:10px">
              ${srv.tags.map((tag) => `<span class="tag-item">${escapeHtml(tag)}</span>`).join('')}
            </div>
          </div>

          <div class="card-footer">
            <div class="link-row">
              <a class="ext-link" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('githubRepo'))} ↗</a>
              <a class="ext-link" href="${escapeHtml(glamaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('glamaPage'))} ↗</a>
            </div>
            <div class="copy-row">
              <button type="button" class="btn btn-mono" data-copy-mcp="${escapeHtml(srv.slug)}">${escapeHtml(t('copyMcpJson'))}</button>
              <button type="button" class="btn btn-mono" data-copy-sec="${escapeHtml(srv.slug)}">${escapeHtml(secLabel)}</button>
              <button type="button" class="copy-mini" data-toggle-preview="${escapeHtml(srv.slug)}">${escapeHtml(t('previewSnippet'))}</button>
            </div>
            <pre class="code-drawer ${isExpanded ? '' : 'hidden'}" id="drawer-${escapeHtml(srv.slug)}"><code>${escapeHtml(srv.mcpJson)}\n\n# ${escapeHtml(secLabel)}\n${escapeHtml(srv.secondarySnippet)}</code></pre>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-copy-mcp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-copy-mcp');
      const srv = MCP_SERVERS.find((s) => s.slug === slug);
      if (srv) copyTextWithFeedback(btn, srv.mcpJson);
    });
  });

  grid.querySelectorAll('[data-copy-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-copy-sec');
      const srv = MCP_SERVERS.find((s) => s.slug === slug);
      if (srv) copyTextWithFeedback(btn, srv.secondarySnippet);
    });
  });

  grid.querySelectorAll('[data-toggle-preview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-toggle-preview');
      if (!slug) return;
      if (state.expandedSnippets.has(slug)) {
        state.expandedSnippets.delete(slug);
      } else {
        state.expandedSnippets.add(slug);
      }
      const drawer = document.getElementById(`drawer-${slug}`);
      if (drawer) drawer.classList.toggle('hidden');
    });
  });
}

function renderWebWorkbenches() {
  const grid = document.getElementById('desksCardsGrid');
  if (!grid) return;

  grid.innerHTML = WEB_WORKBENCHES.map((item) => {
    const badge = state.lang === 'zh' ? item.badgeZh : item.badgeEn;
    const title = state.lang === 'zh' ? item.titleZh : item.titleEn;
    const desc = state.lang === 'zh' ? item.descZh : item.descEn;
    const liveLbl = state.lang === 'zh' ? item.liveLabelZh : item.liveLabelEn;
    const wideClass = item.kind === 'x402-api' ? 'catalog-card featured-wide' : 'catalog-card';

    return `
      <article class="${wideClass}" data-desk-id="${escapeHtml(item.id)}">
        <div>
          <div class="card-head">
            <span class="status-badge">${escapeHtml(badge)}</span>
          </div>
          <h3 class="card-title" style="margin-top:8px">${escapeHtml(title)}</h3>
          <p class="card-desc" style="margin-top:8px">${escapeHtml(desc)}</p>
        </div>

        <div class="card-footer">
          <div class="link-row">
            <a class="btn btn-primary" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(liveLbl)} ↗</a>
            ${item.repoUrl ? `<a class="btn btn-mono" href="${escapeHtml(item.repoUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('githubRepo'))} ↗</a>` : ''}
            ${item.curlSnippet ? `<button type="button" class="btn btn-mono" data-copy-curl="${escapeHtml(item.id)}">${escapeHtml(t('copyCurl'))}</button>` : ''}
          </div>
          ${item.curlSnippet ? `<pre class="code-drawer"><code>${escapeHtml(item.curlSnippet)}</code></pre>` : ''}
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-copy-curl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-copy-curl');
      const found = WEB_WORKBENCHES.find((w) => w.id === id);
      if (found && found.curlSnippet) {
        copyTextWithFeedback(btn, found.curlSnippet);
      }
    });
  });
}

function updateTabVisibility() {
  const mcpPanel = document.getElementById('panelMcp');
  const desksPanel = document.getElementById('panelDesks');
  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    const isAct = btn.getAttribute('data-tab-target') === state.activeTab;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });
  if (mcpPanel && desksPanel) {
    mcpPanel.classList.toggle('hidden', state.activeTab !== 'mcp');
    desksPanel.classList.toggle('hidden', state.activeTab !== 'desks');
  }
}

function initPortal() {
  loadSavedLang();

  const inputEl = document.getElementById('manifestInput');
  if (inputEl && !inputEl.value.trim()) {
    inputEl.value = SCANNER_PRESETS.saas_package_json.content;
  }

  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-lang-btn');
      if (next === 'en' || next === 'zh') {
        state.lang = next;
        saveLang(next);
        applyStaticTranslations();
        renderScannerResult();
        renderMcpCatalog();
        renderWebWorkbenches();
      }
    });
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-preset');
      const preset = key && SCANNER_PRESETS[key];
      if (preset && inputEl) {
        inputEl.value = preset.content;
        renderScannerResult();
      }
    });
  });

  const clearBtn = document.getElementById('clearManifestBtn');
  if (clearBtn && inputEl) {
    clearBtn.addEventListener('click', () => {
      inputEl.value = '';
      renderScannerResult();
    });
  }

  const scanBtn = document.getElementById('runScanBtn');
  if (scanBtn) {
    scanBtn.addEventListener('click', () => renderScannerResult());
  }

  if (inputEl) {
    inputEl.addEventListener('input', () => renderScannerResult());
  }

  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab-target');
      if (target === 'mcp' || target === 'desks') {
        state.activeTab = target;
        updateTabVisibility();
      }
    });
  });

  document.querySelectorAll('[data-nav-jump]').forEach((link) => {
    link.addEventListener('click', () => {
      const targetTab = link.getAttribute('data-nav-jump');
      if (targetTab === 'mcp' || targetTab === 'desks') {
        state.activeTab = targetTab;
        updateTabVisibility();
      }
    });
  });

  document.querySelectorAll('[data-mcp-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.mcpFilter = chip.getAttribute('data-mcp-filter') || 'all';
      document.querySelectorAll('[data-mcp-filter]').forEach((c) => {
        c.classList.toggle('active', c.getAttribute('data-mcp-filter') === state.mcpFilter);
      });
      renderMcpCatalog();
    });
  });

  const searchInput = document.getElementById('mcpSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.mcpQuery = searchInput.value.trim();
      renderMcpCatalog();
    });
  }

  applyStaticTranslations();
  renderScannerResult();
  renderMcpCatalog();
  renderWebWorkbenches();
  updateTabVisibility();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortal);
  } else {
    initPortal();
  }
}

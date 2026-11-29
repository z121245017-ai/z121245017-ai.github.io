/**
 * NovaCraft Studio — Productized Fixed-Price Engineering Pilots & Scope Builder (`services/pilots_core.mjs`)
 * Pure deterministic ES module (`connect-src 'none'`, zero network I/O) + Node >= 20 unit-testable API.
 */

import { renderQrSvg } from '../try/engines/qrvault_core.mjs';

export const SERVICES_PAYMENT_CONFIG = {
  walletAddress: '0x445F7447532d3e9300194E289C7C023A5f3CFc9E',
  upfrontUsd: 0,
  intakeIssueBaseUrl: 'https://github.com/z121245017-ai/z121245017-ai.github.io/issues/new',
  intakePatrolHours: 3,
  settlementOptions: [
    {
      id: 'base-usdc',
      kind: 'onchain',
      labelEn: 'Base Mainnet · USDC (Chain ID 8453 — Pay After Acceptance)',
      labelZh: 'Base 主网 · USDC (Chain ID 8453 · 验收通过后结算)',
      instructionEn:
        'Settle 1:1 in USDC on Base Mainnet (Chain ID 8453) to 0x445F7447532d3e9300194E289C7C023A5f3CFc9E only after you review and accept the pilot deliverables.',
      instructionZh:
        '无需预付；待您审阅并确认验收交付物后，通过 Base 主网 (Chain ID 8453) 按 1:1 转入对应金额 USDC 至 0x445F7447532d3e9300194E289C7C023A5f3CFc9E。'
    },
    {
      id: 'bsc-usdt',
      kind: 'onchain',
      labelEn: 'BNB Smart Chain · USDT BEP-20 (Chain ID 56 — Pay After Acceptance)',
      labelZh: 'BNB Smart Chain · USDT BEP-20 (Chain ID 56 · 验收通过后结算)',
      instructionEn:
        'Settle 1:1 in USDT (BEP-20, Chain ID 56) to 0x445F7447532d3e9300194E289C7C023A5f3CFc9E only after you review and accept the pilot deliverables.',
      instructionZh:
        '无需预付；待您审阅并确认验收交付物后，通过 BNB Smart Chain (Chain ID 56) 按 1:1 转入对应金额 USDT 至 0x445F7447532d3e9300194E289C7C023A5f3CFc9E。'
    },
    {
      id: 'commercial-invoice',
      kind: 'invoice',
      labelEn: 'Standard Commercial Invoice (USD Accounting PDF — Pay After Acceptance)',
      labelZh: '标准商业形式发票 Commercial Invoice（验收通过后凭单结算）',
      instructionEn:
        'Receive a formal itemized USD Commercial Invoice (PDF) upon deliverable acceptance, with optional on-chain USDC/USDT or mutually confirmed corporate payment rail.',
      instructionZh:
        '无需预付；交付物经您验收通过后出具正式英文/双语明细 Commercial Invoice (PDF)，按双方确认的企业入账或链上路径结算。'
    }
  ]
};

export const TURNAROUND_WINDOWS = [
  {
    id: 'standard',
    surchargeUsd: 0,
    labelEn: 'Standard Pilot Window (48h for Pilots 01–03 / 72h for Pilot 04)',
    labelZh: '标准试点周期（Pilot 01–03 为 48 小时 / Pilot 04 为 72 小时）',
    noteEn: 'Fixed pilot rate, $0 upfront. Clock starts once read-only repo/form/script inputs are confirmed.',
    noteZh: '固定标价，零预付。自确认只读仓库、测试表单或成片文稿输入起开始计时。'
  },
  {
    id: 'async-flex',
    surchargeUsd: 0,
    labelEn: 'Flexible Cross-Timezone Async Window (3–5 Business Days)',
    labelZh: '跨时区异步配合窗口（3–5 个工作日，无加价）',
    noteEn: 'Ideal when staging credentials, sample payloads, or script sign-offs happen asynchronously across time zones.',
    noteZh: '适合测试环境准备、脱敏样本交接或文稿确认需跨时区异步沟通的团队，价格不变。'
  },
  {
    id: 'staged-milestone',
    surchargeUsd: 0,
    labelEn: 'Start with 1 Fixed Pilot + Request Multi-Milestone Quote for Larger Scope',
    labelZh: '先按固定价执行首单试点 + 超出范围拆分独立里程碑另报',
    noteEn: 'Runs the single-unit pilot first at the exact fixed price; additional repos, pipelines, or videos are quoted as separate milestones after acceptance.',
    noteZh: '首阶段严格按单点固定价完成试点验收；多仓库、多表单或系列视频在首单验收后按独立里程碑分阶段报价。'
  }
];

export const PILOT_PACKAGES = [
  {
    id: 'pilot-01',
    code: 'PILOT 01',
    priceUsd: 29,
    turnaroundHours: 48,
    turnaroundBadgeEn: '48h Turnaround',
    turnaroundBadgeZh: '48 小时交付',
    categoryBadgeEn: 'SQL & Supply-Chain Gate',
    categoryBadgeZh: '数据库无锁迁移与许可证合规',
    titleEn: 'Zero-Downtime SQL & Lockfile Compliance Audit',
    titleZh: '零停机 SQL 迁移与锁文件供应链合规审计',
    unitScopeEn: '1 Core Repository or Database Migration PR',
    unitScopeZh: '1 个核心代码仓库或数据库迁移 PR',
    summaryEn:
      'Deterministic audit of 1 repository or migration pull request covering AGPL-3.0 / SSPL-1.0 / BUSL-1.1 copyleft contamination, CycloneDX 1.5 SBOM export, PostgreSQL / MySQL ACCESS EXCLUSIVE lock hazards, and non-blocking replacement SQL.',
    summaryZh:
      '针对 1 个核心仓库或迁移 PR 执行 AGPL/SSPL/BUSL 商业传染协议排查、导出 CycloneDX 1.5 标准 SBOM，并逐条定位 PG/MySQL ACCESS EXCLUSIVE 锁表语句与交付分阶段无锁替代 SQL。',
    stackPresets: [
      {
        id: 'node-pg',
        labelEn: 'Node.js / TypeScript (npm / pnpm) + PostgreSQL 14–17',
        labelZh: 'Node.js / TypeScript (npm / pnpm) + PostgreSQL 14–17'
      },
      {
        id: 'python-pg',
        labelEn: 'Python (uv.lock / poetry.lock) + PostgreSQL 14–17',
        labelZh: 'Python (uv.lock / poetry.lock) + PostgreSQL 14–17'
      },
      {
        id: 'rust-mysql',
        labelEn: 'Rust (Cargo.lock) or Polyglot Service + MySQL 8.0',
        labelZh: 'Rust (Cargo.lock) 或多语言仓库 + MySQL 8.0'
      }
    ],
    deliverablesEn: [
      'SPDX boolean license audit flagging AGPL-3.0, SSPL-1.0, BUSL-1.1, unpinned specs, and preinstall/postinstall shell hooks across npm, pnpm, Cargo, Poetry, or uv lockfiles',
      'Machine-readable CycloneDX 1.5 JSON SBOM + SHA-256 verification digest ready for procurement or M&A technical due diligence',
      'Line-by-line PostgreSQL 14–17 / MySQL 8.0 DDL lock-queue hazard report isolating ACCESS EXCLUSIVE table rewrites and metadata lock stalls',
      'Drop-in Expand / Validate / Contract non-blocking SQL migration scripts (CONCURRENTLY, NOT VALID, ALGORITHM=INSTANT/INPLACE) plus emergency rollback SQL'
    ],
    deliverablesZh: [
      '跨 npm / pnpm / Cargo / Poetry / uv 锁文件的 AGPL-3.0、SSPL-1.0、BUSL-1.1 传染协议审计及 preinstall/postinstall 安装脚本风险清单',
      '符合采购与并购技术尽调要求的 CycloneDX 1.5 标准 JSON SBOM 物料清单与 SHA-256 校验摘要',
      'PostgreSQL 14–17 / MySQL 8.0 迁移脚本逐行锁级分析报告，精确定位 ACCESS EXCLUSIVE 全表重写与元数据锁阻塞点',
      '可直接替换执行的分阶段无锁 SQL 迁移脚本（CONCURRENTLY / NOT VALID / ALGORITHM=INSTANT）及紧急回滚 SQL'
    ],
    inScopeEn: [
      '1 core repository (up to 3 lockfiles) and up to 15 SQL migration files or 1 active migration PR',
      '1 post-remediation verification re-check on the updated lockfile and SQL migration PR within the original repo scope'
    ],
    inScopeZh: [
      '1 个核心代码仓库（含最多 3 份锁文件）及 15 个以内 SQL 迁移文件（或 1 个迁移 PR）',
      '买方按建议调整后，包含原仓库与原迁移范围内的 1 次免费复核重测'
    ],
    outOfScopeEn: [
      'Executing write DDL directly against live production databases (we review offline or against redacted schema/migrations)',
      'Legal counsel opinion letters or multi-repository org-wide rollouts (quoted as separate milestones if needed)'
    ],
    outOfScopeZh: [
      '直接连入客户生产数据库执行高危写操作（仅基于迁移脚本、结构导出或只读/测试环境开展确定性审计）',
      '律师事务所法务意见书签章或跨多仓库集团全量盘点（如需扩展可按独立里程碑分阶段报价）'
    ],
    recheckClauseEn:
      'Includes 1 complimentary post-fix verification re-run on the same repository/PR within 14 days of initial delivery. New repositories or net-new feature migrations are scoped separately.',
    recheckClauseZh:
      '明文包含首份报告交付后 14 天内、原约定仓库/PR 范围内的 1 次修复后免费复核重测；新增仓库或全新业务迁移另行按独立里程碑报价。',
    sampleLinks: [
      {
        labelEn: 'Try LockShield Live (/try/)',
        labelZh: '在线实测 LockShield (/try/)',
        url: '../try/#lockshield',
        external: false
      },
      {
        labelEn: 'Try ZeroLock SQL Live (/try/)',
        labelZh: '在线实测 ZeroLock SQL (/try/)',
        url: '../try/#zerolock',
        external: false
      },
      {
        labelEn: 'lockshield-mcp & zerolock-mcp Source ↗',
        labelZh: '开源引擎仓库源码 ↗',
        url: 'https://github.com/z121245017-ai/zerolock-mcp',
        external: true
      }
    ]
  },
  {
    id: 'pilot-02',
    code: 'PILOT 02',
    priceUsd: 49,
    turnaroundHours: 48,
    turnaroundBadgeEn: '48h Turnaround',
    turnaroundBadgeZh: '48 小时交付',
    categoryBadgeEn: 'CRM & Attribution QA',
    categoryBadgeZh: '表单与 CRM 线索防丢单诊断',
    titleEn: 'WordPress / Webhook / CRM Lead-Flow Diagnostic',
    titleZh: 'WordPress 表单 / Webhook / CRM 线索流转诊断',
    unitScopeEn: '1 Core Form-to-CRM Lead Pipeline',
    unitScopeZh: '1 条核心表单至 CRM 获客同步链路',
    summaryEn:
      'Pinpoints silent lead loss, CRM lifecycle backward overwrites, stripped gclid / utm_* ad attribution parameters, and pre/post-upgrade HTML form regressions across 1 Gravity Forms / WPForms -> Make / Zapier -> HubSpot / Salesforce / Capsule CRM workflow.',
    summaryZh:
      '针对 1 条核心表单链路（Gravity Forms / WPForms -> Make / Zapier -> HubSpot / Salesforce / Capsule CRM）排查静默丢单、客户生命周期阶段倒退覆盖、gclid/utm 归因丢失及升级前后 HTML 回归。',
    stackPresets: [
      {
        id: 'gf-make-hubspot',
        labelEn: 'Gravity Forms -> Make / Webhook -> HubSpot CRM',
        labelZh: 'Gravity Forms -> Make / Webhook -> HubSpot CRM'
      },
      {
        id: 'wpforms-zapier-capsule',
        labelEn: 'WPForms -> Zapier / REST -> Capsule CRM or Salesforce',
        labelZh: 'WPForms -> Zapier / REST -> Capsule CRM 或 Salesforce'
      },
      {
        id: 'custom-webhook-crm',
        labelEn: 'Custom Landing Form -> n8n / Make -> CRM Pipeline',
        labelZh: '自定义落地页表单 -> n8n / Make -> CRM 管道'
      }
    ],
    deliverablesEn: [
      'Hop-by-hop payload trace & failure matrix catching HTTP-200 silent drops, missing idempotency keys (duplicate contacts), and rate-limit dead letters',
      'CRM Lifecycle Stage non-regression guard specification preventing returning SQL/Opportunity/Customer contacts from resetting to Subscriber/Lead',
      'Ad attribution persistence audit verifying gclid, fbclid, wbraid, and utm_* survival across redirects, hidden inputs, and webhook mappings',
      'Deterministic pre/post-plugin-upgrade HTML DOM & required-field validation diff checklist + synthetic test-lead replay script'
    ],
    deliverablesZh: [
      '表单到中间件及 CRM 逐跳载荷排查报告，定位 HTTP 200 假成功丢单、缺少幂等键重复建档与超时死信问题',
      'CRM 生命周期防倒退规则表与映射修补方案（防止存量商机/成交老客重填表单后被降级覆盖回初始线索）',
      'gclid / fbclid / utm_* 广告归因字段跨重定向、隐藏域与 Webhook 映射全链路透传核对清单',
      'WordPress 插件/主题升级前后关键表单 DOM 结构与必填校验回归比对表 + 脱敏测试单重放脚本'
    ],
    inScopeEn: [
      '1 core lead-capture form, 1 Make/Zapier/n8n automation scenario (or webhook handler), and 1 target CRM object pipeline',
      '1 post-fix end-to-end synthetic test-lead replay and HTML/CRM verification re-check on the same pipeline'
    ],
    inScopeZh: [
      '1 张核心获客表单、1 条 Make/Zapier/n8n 自动化工作流（或 Webhook 接口）及对应 CRM 目标对象映射',
      '买方或团队应用修复方案后，包含原链路上的 1 次脱敏测试单端到端重放与回归复测'
    ],
    outOfScopeEn: [
      'Full CRM historical database deduplication/cleanup across tens of thousands of legacy records (available as a separate milestone)',
      'Custom WordPress theme visual redesign or paid third-party SaaS subscription fees'
    ],
    outOfScopeZh: [
      '存量数万条历史 CRM 脏数据的全库洗库合并（如需历史洗库可在试点后拆分为独立里程碑）',
      '整站视觉改版设计或第三方商业插件/SaaS 平台订阅费代付'
    ],
    recheckClauseEn:
      'Includes 1 post-fix synthetic lead replay & regression verification pass on the exact audited form-to-CRM pipeline within 14 days. Additional forms or CRM pipelines are quoted per unit.',
    recheckClauseZh:
      '明文包含首份诊断交付后 14 天内、同一表单至 CRM 链路上的 1 次修复后脱敏重放复测；其余表单或新业务线按单独立报价。',
    sampleLinks: [
      {
        labelEn: 'Live Sample: Gravity Forms → HubSpot Sync Guard ↗',
        labelZh: '实测样品：Gravity Forms → HubSpot 防倒退护栏 ↗',
        url: 'https://z121245017-ai.github.io/novacraft-samples/rets-gform-crm-sync-guard/',
        external: true
      },
      {
        labelEn: 'Live Sample: WPForms → Capsule CRM Attribution Guard ↗',
        labelZh: '实测样品：WPForms → Capsule CRM 幂等与归因样品 ↗',
        url: 'https://z121245017-ai.github.io/novacraft-samples/wpforms-capsule-crm-sync/',
        external: true
      }
    ]
  },
  {
    id: 'pilot-03',
    code: 'PILOT 03',
    priceUsd: 69,
    turnaroundHours: 48,
    turnaroundBadgeEn: '48h Turnaround',
    turnaroundBadgeZh: '48 小时交付',
    categoryBadgeEn: '1080p60 · -16 LUFS Video',
    categoryBadgeZh: '1080p60 数据动效与产品成片',
    titleEn: '60s Programmatic 2D Data & Product Explainer Video',
    titleZh: '60 秒程序化 2D 数据可视化与技术产品演示成片',
    unitScopeEn: 'Up to 60s · 1920×1080 @ 60fps · -16 LUFS',
    unitScopeZh: '60 秒内 · 1920×1080 @ 60fps · -16 LUFS 标准响度',
    summaryEn:
      'Code-driven 1920×1080 @ 60fps 2D data motion, system architecture flow, or developer product launch video rendered from your script/voiceover or open-source repository — featuring flicker-free restrained palettes, -16 LUFS loudness normalization, and crisp captions.',
    summaryZh:
      '基于买方提供的文稿/配音音轨或开源代码仓库，程序化逐帧渲染零闪烁护眼配色的 1920×1080 @ 60fps 2D 数据可视化、架构流转或产品发布成片，完成 -16 LUFS 响度校准并附带清晰字幕。',
    stackPresets: [
      {
        id: 'visual-essay-vo',
        labelEn: 'Buyer Script / Voiceover -> 60fps 2D Data & Metric Motion',
        labelZh: '买方文稿 / 配音音轨 -> 60fps 2D 数据曲线与指标演进成片'
      },
      {
        id: 'oss-product-launch',
        labelEn: 'Open-Source Repo / CLI / API -> 60fps Architecture Walkthrough',
        labelZh: '开源仓库 / CLI / API -> 60fps 架构流转与终端实机演示成片'
      },
      {
        id: 'benchmark-explainer',
        labelEn: 'Benchmark CSV / Financial Data -> 60fps Comparative Chart Clip',
        labelZh: '评测基准 CSV / 财务指标 -> 60fps 对比图表叙事短片'
      }
    ],
    deliverablesEn: [
      'Master MP4 (H.264, 1920×1080 @ exact 60fps, progressive scan) with frame-continuous 2D canvas/SVG data interpolation and restrained low-glare editorial color grading',
      'Broadcast-clean audio mix normalized to -16 LUFS (-1.5 dBTP true-peak ceiling) integrating buyer voiceover and/or royalty-safe background score',
      'Burned-in high-legibility subtitle version for muted feed autoplay + clean uncaptioned master + standalone .srt caption file',
      'Beat-by-beat visual storyboard manifest and 3 high-resolution 1920×1080 PNG keyframe stills for thumbnails or documentation'
    ],
    deliverablesZh: [
      '1920×1080 @ 60fps 高帧率主成片 MP4（H.264 逐帧连续插值渲染，无闪烁克制护眼配色，杜绝静态 PPT 伪视频）',
      '严格校准至 -16 LUFS（真峰值 <= -1.5 dBTP）的混音音轨，支持贴合买方人声配音或免版税商用背景音乐',
      '适配静音自动播放的硬字幕成片 + 无字幕净版母片 + 独立时间轴对齐 .srt 字幕文件',
      '分镜头时间轴说明表与 3 张 1920×1080 高清关键静帧 PNG（可直接用于视频封面或发布文档）'
    ],
    inScopeEn: [
      '1 landscape 16:9 video up to 60 seconds rendered programmatically from 1 approved script, voiceover track, or open-source tool workflow',
      '1 timing, caption, or layout revision re-render within the approved 60-second script and data dataset'
    ],
    inScopeZh: [
      '基于 1 份确认定稿的 60 秒内脚本、配音音轨或开源工具实操流程，渲染 1 支 16:9 (1920×1080 @ 60fps) 成片',
      '包含已确认 60 秒脚本与数据集范围内的 1 次节奏、字号版式或配色微调重渲染'
    ],
    outOfScopeEn: [
      'On-camera human actors, 3D character rigging, or licensed mainstream pop music purchases',
      'Full script rewrites after rendering or multi-aspect-ratio (9:16 + 1:1) re-layouts (available as add-on milestones)'
    ],
    outOfScopeZh: [
      '真人出镜实拍、复杂三维角色骨骼绑定或需额外付费采购的商业流行音乐版权',
      '成片渲染完成后推翻原定文稿重写，或多画幅（9:16 竖版重排）衍生剪辑（可按附加里程碑另报）'
    ],
    recheckClauseEn:
      'Includes 1 in-scope pacing, typography, or chart-layout revision pass (with full 60fps + -16 LUFS re-export) within the approved 60s script. Post-delivery script changes are quoted separately.',
    recheckClauseZh:
      '明文包含原定 60 秒确认文稿范围内的 1 次节奏、字幕排版或图表样式微调重渲染（含完整 60fps 与 -16 LUFS 重新导出）；改稿重写另行计价。',
    sampleLinks: [
      {
        labelEn: 'Watch Live 1920×1080 @ 60fps (-16 LUFS) Sample Page ↗',
        labelZh: '查看刚上线的 1920×1080 @ 60fps (-16 LUFS) 实机成片页 ↗',
        url: 'https://z121245017-ai.github.io/novacraft-samples/talon-visual-essay-storyboard/',
        external: true
      }
    ]
  },
  {
    id: 'pilot-04',
    code: 'PILOT 04',
    priceUsd: 79,
    turnaroundHours: 72,
    turnaroundBadgeEn: '72h Turnaround',
    turnaroundBadgeZh: '72 小时交付',
    categoryBadgeEn: 'OpenAPI & Release CI Pack',
    categoryBadgeZh: 'OpenAPI 契约与发版安全门禁',
    titleEn: 'OpenAPI Contract & Pre-Release Security Readiness Pack',
    titleZh: 'OpenAPI 契约防破损与发版前安全门禁全套搭建',
    unitScopeEn: '1 Service API Spec + Release CI Pipeline (72h)',
    unitScopeZh: '1 套服务 API 规范与发版门禁流水线（72 小时）',
    summaryEn:
      'End-to-end pre-release security and contract readiness gate for 1 service: OpenAPI 3.x contravariant/covariant breaking-change blocking, X.509 TLS chain & private/public key modulus pairing checks, .env cross-parser drift detection, and frontend bundle secret-leak CI automation.',
    summaryZh:
      '针对 1 套核心服务完成发版前四大确定性门禁审计与 CI 接入：OpenAPI 3.x 逆变/协变破坏性变更拦截、TLS 证书链与公私钥配对校验、.env 跨解析器漂移排雷及前端构建包泄密阻断。',
    stackPresets: [
      {
        id: 'openapi-gh-actions',
        labelEn: 'OpenAPI 3.x + Docker Compose + GitHub Actions PR Gate',
        labelZh: 'OpenAPI 3.x + Docker Compose + GitHub Actions PR 门禁'
      },
      {
        id: 'gateway-tls-env',
        labelEn: 'Node/Go API Gateway + Custom TLS Chain + Multi-Stage .env',
        labelZh: 'Node/Go API 网关 + 自定义 TLS 证书链 + 多环境 .env 配置'
      },
      {
        id: 'fullstack-bundle-guard',
        labelEn: 'REST API + Next.js / Vite Frontend Bundle Leak Guard',
        labelZh: 'REST API + Next.js / Vite 前端打包产物泄密拦截门禁'
      }
    ],
    deliverablesEn: [
      'OpenAPI 3.x baseline vs candidate contract audit catching tightened request fields, dropped enum values, narrowed types, and unsafe >2^53-1 integer precision loss',
      'Offline X.509 TLS certificate chain order, SAN hostname coverage, expiration window, and RSA/ECDSA private-to-public key pairing verification report (zero private key upload needed via local CLI)',
      '.env / .env.example / docker-compose.yml cross-parser quote, inline-# comment, and variable-expansion drift audit + frontend dist/ secret & personal-path leak report',
      'Reproducible zero-dependency GitHub Actions workflow (.github/workflows/) + local pre-release CLI script so your team can run every gate offline on future releases'
    ],
    deliverablesZh: [
      'OpenAPI 3.x 基线与候选版本契约比对报告，精准拦截请求参数收紧、枚举删减、响应类型收窄与 64 位大整数精度丢失风险',
      'X.509 TLS 证书链顺序、SAN 域名覆盖、到期窗口与公私钥配对校验脚本与报告（私钥无需外发，支持买方本地离线核验）',
      '.env / .env.example / docker-compose 跨解析器引号、行内注释与变量展开漂移排查 + 前端构建产物敏感凭据与本机路径泄露扫描报告',
      '可复跑的零外部依赖 GitHub Actions 门禁工作流配置与本地发版前一键检查脚本，后续每次发版均可团队自主离线运行'
    ],
    inScopeEn: [
      '1 service repository (up to 2 OpenAPI 3.x specs, 1 deployment compose/.env set, and 1 frontend build target)',
      '1 full pre-release gate verification re-run after your team applies contract/config fixes and merges the CI workflow'
    ],
    inScopeZh: [
      '1 个核心服务仓库（含最多 2 份 OpenAPI 3.x 规范文件、1 套部署环境变量配置与 1 个前端构建产物目录）',
      '买方完成契约/配置修复并合入门禁脚本后，包含原服务范围内的 1 次免费全量复测'
    ],
    outOfScopeEn: [
      'Offensive penetration testing, live DDoS load generation, or SOC2/ISO27001 external auditor certification',
      'Refactoring legacy backend business logic across microservices (available as separate engineering milestones)'
    ],
    outOfScopeZh: [
      '对外部生产系统发起攻击性渗透测试、压测打流或第三方持牌机构 SOC2 / ISO27001 认证盖章',
      '跨多个微服务的业务代码重构开发（如需深度改造可拆分为后续独立工程里程碑）'
    ],
    recheckClauseEn:
      'Includes 1 full verification re-test across the OpenAPI spec, .env/Compose config, and CI workflow within 14 days of delivery. Additional microservices are scoped as independent milestones.',
    recheckClauseZh:
      '明文包含首份门禁包交付后 14 天内、原服务范围内的 1 次全量配置与契约修复复测；其余微服务接入按独立里程碑另报。',
    sampleLinks: [
      {
        labelEn: 'apishield-mcp (OpenAPI 3.x Gate) ↗',
        labelZh: 'apishield-mcp 契约门禁源码 ↗',
        url: 'https://github.com/z121245017-ai/apishield-mcp',
        external: true
      },
      {
        labelEn: 'certguard-mcp & envguard-mcp ↗',
        labelZh: 'certguard-mcp & envguard-mcp 源码 ↗',
        url: 'https://github.com/z121245017-ai/certguard-mcp',
        external: true
      },
      {
        labelEn: 'Try JsonSafe Contract Sandbox (/try/)',
        labelZh: '在线实测 JsonSafe 契约沙盒 (/try/)',
        url: '../try/#jsonsafe',
        external: false
      }
    ]
  }
];

export function getPilotById(pilotId) {
  return PILOT_PACKAGES.find((p) => p.id === pilotId) || PILOT_PACKAGES[0];
}

export function renderSettlementWalletQrSvg(address = SERVICES_PAYMENT_CONFIG.walletAddress) {
  return renderQrSvg(address, {
    ecLevel: 'M',
    modulePx: 5,
    quietZone: 3,
    fgColor: '#16181d',
    bgColor: '#ffffff'
  });
}

/**
 * Pure deterministic Pilot Scope & Intake Brief Calculator.
 * Runs 100% locally in browser memory or Node unit tests with zero external requests.
 */
export function buildPilotScopePlan({
  pilotId = 'pilot-01',
  stackPresetId = '',
  turnaroundId = 'standard',
  settlementId = 'base-usdc',
  targetSummary = '',
  contactChannel = '',
  redactPublicIssue = false,
  lang = 'en'
} = {}) {
  const isZh = lang === 'zh';
  const pilot = getPilotById(pilotId);
  const stackPreset =
    pilot.stackPresets.find((s) => s.id === stackPresetId) || pilot.stackPresets[0];
  const turnaround =
    TURNAROUND_WINDOWS.find((w) => w.id === turnaroundId) || TURNAROUND_WINDOWS[0];
  const settlement =
    SERVICES_PAYMENT_CONFIG.settlementOptions.find((s) => s.id === settlementId) ||
    SERVICES_PAYMENT_CONFIG.settlementOptions[0];

  const cleanTarget = String(targetSummary || '').trim();
  const cleanContact = String(contactChannel || '').trim();

  const defaultTargetFallback = isZh
    ? '（未填写公开仓库/站点摘要——可仅描述技术栈规模，敏感地址私下交接）'
    : '(No public repo/URL entered — share only high-level stack summary here if private)';
  const defaultContactFallback = isZh
    ? '@your-github 或 work-email@company.com'
    : '@your-github or eng-lead@company.com';

  const localTargetDisplay = cleanTarget || defaultTargetFallback;
  const publicIssueTargetDisplay = redactPublicIssue
    ? '[Redacted for public GitHub Issue — private repo/staging details will be shared directly via the contact channel]'
    : cleanTarget || '[Public summary only — share private repo/staging access after intake response]';
  const contactDisplay = cleanContact || defaultContactFallback;

  const effectiveSlaEn =
    turnaround.id === 'standard'
      ? `${pilot.turnaroundHours}h Fixed-Scope Pilot`
      : turnaround.id === 'async-flex'
        ? `3–5 Business Days (Flexible Async, Base ${pilot.turnaroundHours}h Scope)`
        : `${pilot.turnaroundHours}h Initial Pilot ($${pilot.priceUsd}) + Separate Milestone Quote for Extended Scope`;

  const effectiveSlaZh =
    turnaround.id === 'standard'
      ? `${pilot.turnaroundHours} 小时标准固定价试点`
      : turnaround.id === 'async-flex'
        ? `3–5 个工作日跨时区异步交付（保持 ${pilot.turnaroundHours}h 单点范围）`
        : `首单 ${pilot.turnaroundHours} 小时固定价试点 ($${pilot.priceUsd}) + 扩展范围独立里程碑报价`;

  const priceFormatted = `$${pilot.priceUsd}.00 USD`;

  const deliverables = isZh ? pilot.deliverablesZh : pilot.deliverablesEn;
  const inScope = isZh ? pilot.inScopeZh : pilot.inScopeEn;
  const outOfScope = isZh ? pilot.outOfScopeZh : pilot.outOfScopeEn;
  const recheckClause = isZh ? pilot.recheckClauseZh : pilot.recheckClauseEn;

  const briefLines = isZh
    ? [
        `### NovaCraft 固定价技术服务试点委托单 (${pilot.code} · $${pilot.priceUsd} USD)`,
        ``,
        `- **所选服务包**: ${pilot.code} — ${pilot.titleZh} (${pilot.titleEn})`,
        `- **固定标价与付款节点**: \`${priceFormatted}\`（**\`$0.00\` 预付 · 验收交付物满意后再付款**）`,
        `- **标准定界单元**: ${pilot.unitScopeZh}`,
        `- **目标技术栈 / 链路类型**: ${stackPreset.labelZh}`,
        `- **交付周期偏好**: ${effectiveSlaZh}`,
        `- **验收后结算偏好**: ${settlement.labelZh}`,
        ...(settlement.kind === 'onchain'
          ? [`- **验收后收款地址 (Base USDC / BSC USDT)**: \`${SERVICES_PAYMENT_CONFIG.walletAddress}\`（请勿提前打款）`]
          : [`- **账单形式**: 验收通过后出具正式 USD Commercial Invoice 明细单`]),
        `- **项目公开摘要 / 仓库或站点说明**: ${localTargetDisplay}`,
        `- **接收响应的联系渠道**: \`${contactDisplay}\``,
        ``,
        `#### 1. 确定性交付清单 (Deliverables)`,
        ...pilot.deliverablesZh.map((d, idx) => `${idx + 1}. ${d}`),
        ``,
        `#### 2. 明确边界 (In-Scope vs Out-of-Scope)`,
        `- **包含范围 (In-Scope)**:`,
        ...pilot.inScopeZh.map((item) => `  - ${item}`),
        `- **不含范围 (Out-of-Scope，超出按独立里程碑另报)**:`,
        ...pilot.outOfScopeZh.map((item) => `  - ${item}`),
        ``,
        `#### 3. 1 次免费复测与修订承诺`,
        `> ${pilot.recheckClauseZh}`
      ]
    : [
        `### NovaCraft Fixed-Price Pilot Scope Brief (${pilot.code} · $${pilot.priceUsd} USD)`,
        ``,
        `- **Selected Pilot**: ${pilot.code} — ${pilot.titleEn}`,
        `- **Fixed Price & Payment Terms**: \`${priceFormatted}\` (**\`$0.00\` upfront · settle only after deliverable acceptance**)`,
        `- **Bounded Unit**: ${pilot.unitScopeEn}`,
        `- **Target Stack / Workflow**: ${stackPreset.labelEn}`,
        `- **Turnaround Window**: ${effectiveSlaEn}`,
        `- **Post-Acceptance Settlement**: ${settlement.labelEn}`,
        ...(settlement.kind === 'onchain'
          ? [`- **Settlement Wallet (Base USDC / BSC USDT)**: \`${SERVICES_PAYMENT_CONFIG.walletAddress}\` (do NOT send funds upfront)`]
          : [`- **Invoice Format**: Itemized USD Commercial Invoice (PDF) issued upon acceptance`]),
        `- **Target Repo / Site / Brief Summary**: ${localTargetDisplay}`,
        `- **Contact Handle / Work Email**: \`${contactDisplay}\``,
        ``,
        `#### 1. Concrete Deliverables`,
        ...pilot.deliverablesEn.map((d, idx) => `${idx + 1}. ${d}`),
        ``,
        `#### 2. Explicit Scope Boundary (In-Scope vs Out-of-Scope)`,
        `- **In-Scope**:`,
        ...pilot.inScopeEn.map((item) => `  - ${item}`),
        `- **Out-of-Scope (quoted as separate milestones if requested)**:`,
        ...pilot.outOfScopeEn.map((item) => `  - ${item}`),
        ``,
        `#### 3. Included Verification Re-Check / Revision Clause`,
        `> ${pilot.recheckClauseEn}`
      ];

  const briefMarkdown = briefLines.join('\n');

  // Public GitHub Issue body is always clear, structured English/bilingual-friendly for fast 3h triage,
  // and honors redactPublicIssue so private URLs/secrets are never accidentally posted publicly.
  const issueTitle = `[Pilot Request] ${pilot.code}: ${pilot.titleEn} ($${pilot.priceUsd} · $0 Upfront)`;
  const publicIssueBody = [
    `### NovaCraft Fixed-Price Pilot Intake Request`,
    ``,
    `- **Selected Pilot**: \`${pilot.code}\` — ${pilot.titleEn}`,
    `- **Fixed Pilot Rate**: \`$${pilot.priceUsd}.00 USD\` (\`$0.00\` upfront · pay after acceptance)`,
    `- **Target Stack / Pipeline**: \`${stackPreset.labelEn}\``,
    `- **Requested Turnaround**: \`${effectiveSlaEn}\``,
    `- **Post-Acceptance Settlement Preference**: \`${settlement.labelEn}\``,
    `- **Public Context Summary**: ${publicIssueTargetDisplay}`,
    `- **Contact Channel (GitHub / Work Email)**: \`${contactDisplay}\``,
    ``,
    `#### Agreed Pilot Scope & Re-Check Boundary`,
    `- **Bounded Unit**: ${pilot.unitScopeEn}`,
    `- **Included Re-Check**: ${pilot.recheckClauseEn}`,
    ``,
    `> **Privacy & Patrol Note**: Do not paste private keys, credentials, or unredacted customer PII in public GitHub Issues. Our automated intake check scans new pilot issues every ${SERVICES_PAYMENT_CONFIG.intakePatrolHours} hours and will reach out via your contact channel to confirm read-only inputs.`
  ].join('\n');

  const params = new URLSearchParams({
    title: issueTitle,
    body: publicIssueBody
  });

  return {
    pilot,
    stackPreset,
    turnaround,
    settlement,
    priceUsd: pilot.priceUsd,
    upfrontUsd: 0,
    priceFormatted,
    effectiveTurnaroundLabel: isZh ? effectiveSlaZh : effectiveSlaEn,
    isMultiMilestone: turnaround.id === 'staged-milestone',
    redactPublicIssue: Boolean(redactPublicIssue),
    deliverables,
    inScope,
    outOfScope,
    recheckClause,
    briefMarkdown,
    issueTitle,
    publicIssueBody,
    issueUrl: `${SERVICES_PAYMENT_CONFIG.intakeIssueBaseUrl}?${params.toString()}`
  };
}

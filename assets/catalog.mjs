/**
 * NovaCraft Studio (@z121245017-ai) — Verified Public Catalog
 * 13 Glama-verified Containerized MCP Servers & GitHub Actions (@v1)
 * + Interactive Web Workbenches, Alipay Pro Light App & x402 Gateway.
 */

export const MCP_SERVERS = [
  {
    slug: 'zerolock-mcp',
    name: 'ZeroLock MCP',
    category: 'security',
    hasActionV1: true,
    tags: ['PostgreSQL 14-17', 'MySQL 8.0', 'GitHub Action @v1', 'Stdio MCP'],
    summaryEn: 'Audits PostgreSQL 14-17 and MySQL 8.0 DDL migrations offline for ACCESS EXCLUSIVE lock queues, table rewrites, and zero-downtime Expand/Contract plans.',
    summaryZh: '离线审计 PostgreSQL 14-17 与 MySQL 8.0 DDL 迁移中的 ACCESS EXCLUSIVE 锁队列、全表重写风险，并生成零停机改写方案。',
    mcpJson: `{
  "mcpServers": {
    "zerolock": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/zerolock-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/zerolock-mcp@v1
  with:
    paths: prisma/migrations
    dialect: pg`
  },
  {
    slug: 'apishield-mcp',
    name: 'ApiShield MCP',
    category: 'security',
    hasActionV1: true,
    tags: ['OpenAPI 3.1', 'Swagger 2.0', 'GitHub Action @v1', 'RFC 8594'],
    summaryEn: 'Detects breaking OpenAPI 3.0/3.1, Swagger 2.0, and JSON payload changes using contravariant request and covariant response rules plus RFC 8594 Sunset headers.',
    summaryZh: '基于请求逆变与响应协变规则检测 OpenAPI 3.0/3.1、Swagger 2.0 及 JSON 载荷破坏性变更，并生成兼容性网关补丁。',
    mcpJson: `{
  "mcpServers": {
    "apishield": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/apishield-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- uses: z121245017-ai/apishield-mcp@v1
  with:
    base-file: openapi/v1.yaml
    head-file: openapi/v2.yaml`
  },
  {
    slug: 'envguard-mcp',
    name: 'EnvGuard MCP',
    category: 'security',
    hasActionV1: true,
    tags: ['.env Drift', 'Docker Compose', 'GitHub Action @v1', 'Secret Gate'],
    summaryEn: 'Catches 3-runtime .env parser divergence (dotenv, Docker, systemd), NEXT_PUBLIC_/VITE_ bundle secret leaks, and 4-way Docker Compose drift.',
    summaryZh: '拦截 dotenv / Docker / systemd 三端解析差异、前端 NEXT_PUBLIC_/VITE_ 密钥外泄，以及 .env.example 与 Compose 四向漂移。',
    mcpJson: `{
  "mcpServers": {
    "envguard": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/envguard-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/envguard-mcp@v1
  with:
    workspace: .`
  },
  {
    slug: 'certguard-mcp',
    name: 'CertGuard MCP',
    category: 'security',
    hasActionV1: true,
    tags: ['X.509 Chain', 'RFC 6125 SAN', 'GitHub Action @v1', 'SPKI Parity'],
    summaryEn: 'Verifies X.509 PEM/CRT chains, SPKI private-key/CSR parity, RFC 6125 wildcard SAN matching, and SHA-256 public-key pins without network calls.',
    summaryZh: '纯离线校验 X.509 证书链顺序、私钥/CSR SPKI 配对一致性、RFC 6125 通配符 SAN 匹配及到期阈值。',
    mcpJson: `{
  "mcpServers": {
    "certguard": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/certguard-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/certguard-mcp@v1
  with:
    paths: certs
    min-days-remaining: '30'`
  },
  {
    slug: 'cleanhar-mcp',
    name: 'CleanHAR MCP',
    category: 'security',
    hasActionV1: true,
    tags: ['HAR 1.2', 'HMAC Redaction', 'GitHub Action @v1', 'PII Scrub'],
    summaryEn: 'Scrubs HAR 1.2 captures, DevTools cURL dumps, Cookies, and JWTs using correlation-preserving HMAC-SHA256 pseudonyms safe for bug reports and PR fixtures.',
    summaryZh: '对 HAR 1.2 抓包、DevTools cURL 导出及 Bearer/JWT/Cookie 凭证执行保持关联性的 HMAC-SHA256 脱敏清洗。',
    mcpJson: `{
  "mcpServers": {
    "cleanhar": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/cleanhar-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/cleanhar-mcp@v1
  with:
    paths: fixtures,docs
    fail-on-secrets: 'true'`
  },
  {
    slug: 'clausediff-mcp',
    name: 'ClauseDiff MCP',
    category: 'agent-ops',
    hasActionV1: true,
    tags: ['Contract Redline', '.docx Tracked', 'GitHub Action @v1', 'Unicode Spoof'],
    summaryEn: 'Myers O(ND) contract & SLA redline differ with .docx w:del tracked-deletion extraction, homoglyph/bidi spoof detection, and obligation-flip scanning.',
    summaryZh: '基于 Myers O(ND) 的合同与 SLA 修订比对引擎，支持提取 .docx 隐藏修订删除项、同形异义字符欺骗与数字条款突变。',
    mcpJson: `{
  "mcpServers": {
    "clausediff": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/clausediff-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- uses: z121245017-ai/clausediff-mcp@v1
  with:
    paths: docs/legal
    baseline-ref: origin/main`
  },
  {
    slug: 'tokendiet-mcp',
    name: 'TokenDiet MCP',
    category: 'agent-ops',
    hasActionV1: true,
    tags: ['Prompt Cache', 'Schema Weight', 'GitHub Action @v1', '9 LLMs'],
    summaryEn: 'Measures MCP JSON Schema token bloat, models multi-turn prompt-cache TTL cliffs across 9 LLM pricing tiers, and gates CLAUDE.md/AGENTS.md budgets in CI.',
    summaryZh: '量化 MCP 工具 Schema 静态 Token 开销，模拟 9 款主流模型多轮缓存过期成本，并在 PR 中守卫 AGENTS.md 预算。',
    mcpJson: `{
  "mcpServers": {
    "tokendiet": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/tokendiet-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/tokendiet-mcp@v1
  with:
    workspace: .
    max-baseline-tokens: '12000'`
  },
  {
    slug: 'subcraft-mcp',
    name: 'SubCraft MCP',
    category: 'agent-ops',
    hasActionV1: true,
    tags: ['SRT / VTT', 'FCPXML 1.9', 'GitHub Action @v1', 'CPS Linter'],
    summaryEn: 'Reflows 9:16 and 16:9 captions, heals NLE timecode overlaps and drift, merges bilingual FCPXML 1.9 timelines, and lints >18 CPS reading speed in PRs.',
    summaryZh: '支持横竖屏字幕自动重排、时间轴重叠与漂移修复、双语 FCPXML 1.9 合成及 PR 语速字宽静态检查。',
    mcpJson: `{
  "mcpServers": {
    "subcraft": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/subcraft-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/subcraft-mcp@v1
  with:
    paths: captions
    preset: cinema_16_9`
  },
  {
    slug: 'postman-escape-mcp',
    name: 'Postman Escape MCP',
    category: 'security',
    hasActionV1: true,
    tags: ['Bruno .bru', 'Hurl .hurl', 'GitHub Action @v1', 'Secret Gate'],
    summaryEn: 'Migrates Postman v2.1 Collections and HAR captures into Git-native Bruno (.bru) and Hurl (.hurl) suites while blocking unredacted API tokens in CI.',
    summaryZh: '将 Postman 集合与 HAR 抓包无损迁移为 Git 原生 Bruno (.bru) 与 Hurl (.hurl) 测试集，并拦截明文凭证入库。',
    mcpJson: `{
  "mcpServers": {
    "postman-escape": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/postman-escape-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Action @v1 YAML',
    secondaryLabelZh: '复制 Action @v1 配置',
    secondarySnippet: `- uses: actions/checkout@v4
- uses: z121245017-ai/postman-escape-mcp@v1
  with:
    paths: api-collections
    fail-on-secrets: 'true'`
  },
  {
    slug: 'qnx-kev-mcp-inspector',
    name: 'QNX .kev Inspector MCP',
    category: 'systems',
    hasActionV1: false,
    tags: ['QNX SDP 8.0', 'IPC Deadlock', 'Priority Inversion', 'Docker MCP'],
    summaryEn: 'Deterministic QNX Neutrino SDP 8.0 kernel trace (.kev & traceprinter) analyzer detecting synchronous Send/Reply cycles, priority inversion, and ISR WCET breaches.',
    summaryZh: '确定性 QNX Neutrino SDP 8.0 内核追踪 (.kev) 分析器，精准定位同步消息死锁环、优先级反转与中断 WCET 超限。',
    mcpJson: `{
  "mcpServers": {
    "qnx-kev-inspector": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "ghcr.io/z121245017-ai/qnx-kev-mcp-inspector:latest"]
    }
  }
}`,
    secondaryLabelEn: 'Copy CLI Trace Audit',
    secondaryLabelZh: '复制 CLI 诊断命令',
    secondarySnippet: `npx -y github:z121245017-ai/qnx-kev-mcp-inspector analyze adas_ipc_deadlock`
  },
  {
    slug: 'cardspecter',
    name: 'CardSpecter Mainframe MCP',
    category: 'systems',
    hasActionV1: false,
    tags: ['COBOL Copybook', 'IBM CP037 EBCDIC', 'COMP-3 BCD', 'Hollerith 80-Col'],
    summaryEn: 'Compiles COBOL Copybooks (REDEFINES, OCCURS, COMP-3) into exact byte offsets, JSON Schema, and SQL NUMERIC DDL; encodes/decodes CP037 EBCDIC & 80-column card decks.',
    summaryZh: '将大型机 COBOL Copybook 编译为精确字节偏移、JSON Schema 与 SQL DDL，支持 CP037 EBCDIC / COMP-3 双向编解码与穿孔卡取证。',
    mcpJson: `{
  "mcpServers": {
    "cardspecter": {
      "command": "npx",
      "args": ["-y", "-p", "github:z121245017-ai/cardspecter", "cardspecter-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy CLI Demo Command',
    secondaryLabelZh: '复制 CLI 演示命令',
    secondarySnippet: `npx -y github:z121245017-ai/cardspecter demo banking_ach_1974`
  },
  {
    slug: 'novacraft-mcp',
    name: 'NovaCraft x402 Bridge MCP',
    category: 'x402',
    hasActionV1: false,
    tags: ['x402 Bridge', 'Stdio & HTTP', 'Solidity Triage', 'Token Brief'],
    summaryEn: 'Zero-dependency stdio & CLI MCP bridge connecting Claude Desktop, Cursor, and IDE agents to NovaCraft x402 security & storyboard endpoints.',
    summaryZh: '零依赖 Stdio 与 CLI 桥接器，支持本地 IDE 智能体一键列出并调用 NovaCraft x402 合约排障与代币风险评估工具。',
    mcpJson: `{
  "mcpServers": {
    "novacraft": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/novacraft-mcp"]
    }
  }
}`,
    secondaryLabelEn: 'Copy Catalog CLI',
    secondaryLabelZh: '复制 CLI 查询命令',
    secondarySnippet: `npx -y github:z121245017-ai/novacraft-mcp --cli novacraft_catalog '{}'`
  },
  {
    slug: 'novacraft-x402-api',
    name: 'NovaCraft x402 HTTP MCP',
    category: 'x402',
    hasActionV1: false,
    tags: ['HTTP 402', 'Base & Celo USDC', 'Streamable /mcp', 'Cloud Run'],
    summaryEn: 'Production Streamable HTTP MCP (2025-06-18) & REST gateway settled per request in Base/Celo USDC via x402 v2 (solidity_triage, token_risk_brief, video_storyboard).',
    summaryZh: '生产级 Streamable HTTP MCP 与 REST 网关，支持通过 Base / Celo 主网 USDC 按次微支付结算合约审计与链上风控调用。',
    mcpJson: `{
  "mcpServers": {
    "novacraft-x402": {
      "url": "https://novacraft-x402-api-981337528602.us-central1.run.app/mcp"
    }
  }
}`,
    secondaryLabelEn: 'Copy x402 curl Probe',
    secondaryLabelZh: '复制 x402 curl 验证',
    secondarySnippet: `curl -sS https://novacraft-x402-api-981337528602.us-central1.run.app/.well-known/x402.json`
  }
];

export const WEB_WORKBENCHES = [
  {
    id: 'novacraft-x402-gateway',
    kind: 'x402-api',
    badgeEn: 'Live HTTP 402 · Base & Celo USDC',
    badgeZh: '生产在线 · Base & Celo USDC 微支付',
    titleEn: 'NovaCraft x402 Pay-Per-Call Security & MCP Gateway',
    titleZh: 'NovaCraft x402 按次微支付安全审计网关',
    descEn: 'Live x402 v2 discovery document and Streamable HTTP /mcp server ($0.02-$0.05 USDC on eip155:8453) serving deterministic Solidity triage, DEX/GoPlus token risk briefs, and launch storyboards.',
    descZh: '支持 HTTP 402 Payment Required 协议的云端安全网关（单次 $0.02–$0.05 USDC），提供智能合约漏洞初筛、代币流动性风控简报与分镜生成接口。',
    liveUrl: 'https://novacraft-x402-api-981337528602.us-central1.run.app/.well-known/x402.json',
    liveLabelEn: 'Open /.well-known/x402.json',
    liveLabelZh: '查看 /.well-known/x402.json',
    repoUrl: 'https://github.com/z121245017-ai/novacraft-x402-api',
    curlSnippet: `curl -sS https://novacraft-x402-api-981337528602.us-central1.run.app/.well-known/x402.json

curl -sS -X POST https://novacraft-x402-api-981337528602.us-central1.run.app/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Mcp-Protocol-Version: 2025-06-18" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`
  },
  {
    id: 'mortgage-cashflow-alipay-pro',
    kind: 'fintech-cn',
    badgeEn: 'Alipay Light App · Deterministic Actuarial',
    badgeZh: '支付宝端轻应用 · 确定性金融精算',
    titleEn: '房贷提前还贷与现金流精算 Pro (Mortgage Prepayment & Cashflow Desk)',
    titleZh: '房贷提前还贷与现金流精算 Pro',
    descEn: 'Interactive Chinese household liability calculator modeling equal-installment vs equal-principal schedules, shorten-term vs reduce-payment breakeven months, LPR repricing, and opportunity-cost curves.',
    descZh: '面向家庭资产负债决策的在线精算工具：精确对比缩短年限与减少月供总利息差额、违约金回本月份、公积金+商贷组合测算与理财机会成本平衡线。',
    liveUrl: 'https://jqsnsdxyin.app.weavefox.cn',
    liveLabelEn: 'Launch Alipay Web App',
    liveLabelZh: '打开在线精算专业版',
    repoUrl: null,
    curlSnippet: null
  },
  {
    id: 'cardspecter-workbench',
    kind: 'systems',
    badgeEn: 'GitHub Pages · Mainframe Binary Studio',
    badgeZh: '在线工作台 · 大型机二进制解析',
    titleEn: 'CardSpecter — Hollerith 80-Column & IBM CP037 / COMP-3 Studio',
    titleZh: 'CardSpecter — 80 列穿孔卡与 COBOL Copybook 字节编译器',
    descEn: 'Interactive IBM 029 keypunch simulator, COBOL Copybook byte-offset & REDEFINES layout visualizer, and forensic packed-decimal (COMP-3) hex decoder.',
    descZh: '浏览器端 IBM 029 穿孔卡片模拟、COBOL Copybook 字节对齐与 REDEFINES 联合体可视化及 COMP-3 压缩十进制取证解码台。',
    liveUrl: 'https://z121245017-ai.github.io/cardspecter/',
    liveLabelEn: 'Open Live Studio',
    liveLabelZh: '打开在线工作台',
    repoUrl: 'https://github.com/z121245017-ai/cardspecter',
    curlSnippet: null
  },
  {
    id: 'qnx-kev-workbench',
    kind: 'systems',
    badgeEn: 'GitHub Pages · RTOS Kernel Forensics',
    badgeZh: '在线工作台 · 实时内核追踪诊断',
    titleEn: 'QNX Neutrino SDP 8.0 Kernel Trace (.kev) Forensic Inspector',
    titleZh: 'QNX Neutrino SDP 8.0 内核追踪 (.kev) 死锁与抖动分析台',
    descEn: 'Visualizes QNX 8.0 IPC wait-for graphs, _NTO_CHF_FIXED_PRIORITY starvation windows, and cyclic EtherCAT interrupt dispatch p99 jitter directly in the browser.',
    descZh: '在浏览器内复现并可视化 QNX 8.0 同步消息死锁图、固定优先级反转饥饿窗口及工业总线中断响应 p99 抖动。',
    liveUrl: 'https://z121245017-ai.github.io/qnx-kev-mcp-inspector/',
    liveLabelEn: 'Open Trace Inspector',
    liveLabelZh: '打开内核诊断台',
    repoUrl: 'https://github.com/z121245017-ai/qnx-kev-mcp-inspector',
    curlSnippet: null
  },
  {
    id: 'signal-relay-daily',
    kind: 'interactive',
    badgeEn: 'GitHub Pages · Spatial Circuit Puzzle',
    badgeZh: '在线交互 · 每日空间逻辑电路',
    titleEn: 'Signal Relay (信号中继) — Deterministic 60s Logic-Gate Grid',
    titleZh: 'Signal Relay (信号中继) — 每日空间电路与逻辑门推演',
    descEn: 'Seeded daily spatial routing & boolean logic-gate puzzle with deterministic solver verification, zero-latency canvas controls, and shareable run receipts.',
    descZh: '基于确定性种子生成的每日 60 秒空间电路布线与布尔逻辑门推演应用，内置可解性证明与零延迟交互。',
    liveUrl: 'https://z121245017-ai.github.io/signal-relay-daily/',
    liveLabelEn: 'Play Daily Board',
    liveLabelZh: '进入今日棋盘',
    repoUrl: 'https://github.com/z121245017-ai/signal-relay-daily',
    curlSnippet: null
  },
  {
    id: 'pm-amm-risk-desk',
    kind: 'protocol',
    badgeEn: 'GitHub Pages · Quantitative Market Microstructure',
    badgeZh: '量化工作台 · 预测市场做市风控',
    titleEn: 'pm-AMM Risk Desk — Gaussian LVR & Multi-Outcome Coherence Studio',
    titleZh: 'pm-AMM Risk Desk — 高斯预测市场 LVR 与多结果无套利风控台',
    descEn: 'Models Paradigm Gaussian pm-AMM invariant curves, dynamic time-to-expiry LVR decay, exact-quote slippage, and cross-outcome probability sum arbitrage.',
    descZh: '精确建模高斯 pm-AMM 恒定函数曲线、临近交割动态 LVR 衰减、精确报价滑点与多结果概率和偏离套利检测。',
    liveUrl: 'https://z121245017-ai.github.io/pm-amm-risk-desk/',
    liveLabelEn: 'Open Risk Studio',
    liveLabelZh: '打开量化风控台',
    repoUrl: 'https://github.com/z121245017-ai/pm-amm-risk-desk',
    curlSnippet: null
  },
  {
    id: 'veilfactor-zk-invoice',
    kind: 'protocol',
    badgeEn: 'GitHub Pages · Zero-Knowledge RWA',
    badgeZh: '协议演示 · 零知识应收账款防重质押',
    titleEn: 'VeilFactor — Zero-Knowledge Invoice Double-Pledge & Covenant Desk',
    titleZh: 'VeilFactor — 零知识发票防重复质押与选择性披露工作台',
    descEn: 'Nullifier-based invoice double-pledge prevention, private buyer concentration covenant proofs, and auditor selective disclosure built on Midnight Compact 0.36.',
    descZh: '基于零知识 Nullifier 防止应收账款一票多融，支持买方集中度隐私契约证明与审计员最小范围选择性披露。',
    liveUrl: 'https://z121245017-ai.github.io/veilfactor/',
    liveLabelEn: 'Open ZK Desk',
    liveLabelZh: '打开零知识工作台',
    repoUrl: 'https://github.com/z121245017-ai/veilfactor',
    curlSnippet: null
  },
  {
    id: 'celo-corridor-agent',
    kind: 'protocol',
    badgeEn: 'GitHub Pages · Stablecoin FX & ERC-8004',
    badgeZh: '协议演示 · 跨币种稳定币清算走廊',
    titleEn: 'Celo Corridor Agent — Mento Stablecoin FX Router & ERC-8004 Identity',
    titleZh: 'Celo Corridor Agent — 稳定币跨境汇率路由与链上代理验证',
    descEn: 'Autonomous Mento multi-currency stablecoin FX routing (USDm / EURm / BRLm) paired with on-chain ERC-8004 agent identity and bounded execution guardrails.',
    descZh: '面向 Mento 多币种稳定币走廊的汇率比价、滑点限额守卫与 ERC-8004 链上身份结算控制台。',
    liveUrl: 'https://z121245017-ai.github.io/celo-corridor-agent/',
    liveLabelEn: 'Open FX Console',
    liveLabelZh: '打开清算控制台',
    repoUrl: 'https://github.com/z121245017-ai/celo-corridor-agent',
    curlSnippet: null
  },
  {
    id: 'sosovalue-crosstape',
    kind: 'protocol',
    badgeEn: 'GitHub Pages · Orderbook & Basis Analytics',
    badgeZh: '量化工作台 · 跨所盘口与基差监控',
    titleEn: 'CrossTape Desk — SoSoValue ETF Flow & SoDEX Orderbook Risk Desk',
    titleZh: 'CrossTape Desk — ETF 资金流向与链上订单簿深度风控台',
    descEn: 'Combines ETF net-inflow regime signals with orderbook depth imbalance, execution TWAP slicing, and funding/basis guardrail alerts.',
    descZh: '聚合现货 ETF 净流入信号、链上订单簿买卖深度失衡指标、TWAP 拆单测算与基差风控阈值提醒。',
    liveUrl: 'https://z121245017-ai.github.io/crosstape-desk/',
    liveLabelEn: 'Open CrossTape Desk',
    liveLabelZh: '打开盘口风控台',
    repoUrl: 'https://github.com/z121245017-ai/crosstape-desk',
    curlSnippet: null
  },
  {
    id: 'novacraft-chrome-tools',
    kind: 'browser-ext',
    badgeEn: 'GitHub Pages · 6 Local-First MV3 Extensions',
    badgeZh: '浏览器扩展集 · 6 款纯本地 MV3 工具',
    titleEn: 'NovaCraft Browser Tools — Privacy-First Chrome MV3 Suite',
    titleZh: 'NovaCraft 浏览器工具集 — 6 款纯本地 Chrome MV3 扩展',
    descEn: 'Unified directory for TableSnap, BlurShield, ChatVault, ClipScribe, RedNote Guard, and NovaGuard x402 with narrow host permissions and local execution.',
    descZh: '汇总 TableSnap 表格导出、BlurShield 截图脱敏、ChatVault 对话归档、ClipScribe 字幕提取等 6 款最小权限扩展。',
    liveUrl: 'https://z121245017-ai.github.io/novacraft-tools/',
    liveLabelEn: 'Browse 6 Extensions',
    liveLabelZh: '浏览 6 款扩展',
    repoUrl: 'https://github.com/z121245017-ai/novacraft-tools',
    curlSnippet: null
  }
];

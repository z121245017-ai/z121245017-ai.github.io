# NovaCraft Studio (`z121245017-ai.github.io`)

Official developer portal and embedded static analysis workbench for **NovaCraft Studio (`@z121245017-ai`)** — offline-first DevSecOps CLI/MCP gates, deterministic financial calculators, and protocol engineering.

- **Live Portal**: [https://z121245017-ai.github.io/](https://z121245017-ai.github.io/)
- **Interactive 6-Tool Sandbox (`/try/`)**: [https://z121245017-ai.github.io/try/](https://z121245017-ai.github.io/try/) ([`try/index.html`](./try/index.html))
- **GitHub Organization / Profile**: [https://github.com/z121245017-ai](https://github.com/z121245017-ai)

---

## Architecture & Security Posture

1. **Strict Network Isolation (`connect-src 'none'`)**:
   - [index.html](./index.html) enforces `Content-Security-Policy: default-src 'self'; connect-src 'none'; object-src 'none';` with zero external fonts, analytics scripts, or third-party trackers.
2. **Embedded Offline `package.json` & Lockfile Quick Scanner ([`assets/scanner.mjs`](./assets/scanner.mjs))**:
   - Inspects `package.json` and `package-lock.json` (`v1`–`v3`) directly in memory:
     - **SaaS Copyleft & Commercial-Restricted Licenses**: Flags `AGPL-3.0`, `SSPL-1.0`, `BUSL-1.1`, `Commons-Clause`, `Elastic-2.0`, and `GPL-2.0/3.0` while accurately handling dual-licensed SPDX `OR` expressions such as `(MIT OR AGPL-3.0-only)`.
     - **Install-Time Shell Hooks**: Detects `preinstall`, `install`, `postinstall`, and `prepare` commands (`curl | sh`, `wget`, `node -e`, `bash -c`, and transitive `hasInstallScript: true`).
     - **Mutable & Unencrypted Dependency Specs**: Catches wildcard `"*"`, `"latest"`, unencrypted `git+http://` / `http://` tarballs, unpinned git refs, and missing `sha512` Subresource Integrity digests.
3. **Interactive 6-in-1 Try-Before-You-Buy Sandbox ([`try/index.html`](./try/index.html))**:
   - Browser-resident, network-isolated (`connect-src 'none'`) live sandbox covering **LockShield**, **JsonSafe**, **ZeroLock**, **SeedMask**, **QrVault**, and **PdfVault / PixelVault** binary `ArrayBuffer` forensics, paired with open-source `npx` / Docker / `@v1` GitHub Action snippets and a self-serve Base `USDC` / BSC `USDT` checkout drawer.
4. **Bilingual Engineering Catalog ([`assets/catalog.mjs`](./assets/catalog.mjs))**:
   - **21 Containerized MCP Servers & 16 `@v1` GitHub Actions** with one-click `mcpServers` JSON and workflow YAML copy buttons.
   - **11 Live Web Workbenches & Protocol Demos**, including the Alipay Pro Light App (*房贷提前还贷与现金流精算 Pro*) and the `x402` Base/Celo `USDC` HTTP 402 gateway.

---

## Running Unit Tests Locally

Requires Node.js >= 20 (uses built-in `node:test`, zero external `npm install` packages required):

```bash
npm test
```

---

## License

Released under the [MIT License](./LICENSE).

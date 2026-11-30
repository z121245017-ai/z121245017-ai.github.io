import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const site = 'https://z121245017-ai.github.io';
const pages = [
  '/',
  '/try/',
  '/services/',
  '/services/workflow-acceptance.html',
  '/services/blueprint-auditor.html',
  '/services/export-redactor.html',
  '/services/reconcile-diff.html',
  '/services/workflow-checker.html',
];
const read = (route) => readFileSync(new URL('..' + route, import.meta.url), 'utf8');
const readPage = (route) => read(route.endsWith('/') ? route + 'index.html' : route);
const captures = (input, pattern) => [...input.matchAll(pattern)].map(([, value]) => value);

test('robots allows discovery and advertises the same-origin sitemap with all eight page URLs', () => {
  const robots = read('/robots.txt');
  assert.deepEqual(captures(robots, /^Sitemap: (\S+)$/gm), [site + '/sitemap.xml']);
  assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
  assert.doesNotMatch(robots, /^Disallow:\s+\S+/mi);

  const sitemap = read('/sitemap.xml');
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">\n/);
  assert.match(sitemap, /\n<\/urlset>\n$/);
  assert.deepEqual(captures(sitemap, /<url><loc>([^<]+)<\/loc><\/url>/g), pages.map((route) => site + route));
});

test('canonical URLs and text preview metadata match real pages without adding third-party assets', () => {
  const titles = new Set();
  for (const route of pages) {
    const html = readPage(route);
    const head = html.match(/<head>([\s\S]+?)<\/head>/i)?.[1];
    assert.ok(head, route + ' has no document head');
    const url = site + route;
    const canonical = '<link rel="canonical" href="' + url + '">';
    assert.deepEqual(captures(html, /<link rel="canonical" href="([^"]+)">/g), [url]);
    assert.ok(head.includes(canonical));
    assert.deepEqual(captures(head, /<meta property="og:url" content="([^"]+)">/g), [url]);
    assert.deepEqual(captures(head, /<meta property="og:type" content="([^"]+)">/g), ['website']);
    assert.deepEqual(captures(head, /<meta name="twitter:card" content="([^"]+)">/g), ['summary']);
    const pageTitles = captures(head, /<meta property="og:title" content="([^"]+)">/g);
    const descriptions = captures(head, /<meta property="og:description" content="([^"]+)">/g);
    assert.equal(pageTitles.length, 1);
    assert.equal(descriptions.length, 1);
    assert.ok(pageTitles[0].trim() && descriptions[0].trim(), route + ' has blank preview copy');
    titles.add(pageTitles[0]);
    const sameOriginOgUrl = '<meta property="og:url" content="' + url + '">';
    assert.doesNotMatch(head.replace(sameOriginOgUrl, ''), /<meta\b[^>]*(?:name|property)="(?:og|twitter):[^"]+"[^>]*content="(?:https?:)?\/\//i);
    assert.doesNotMatch(html.replace(canonical, ''), /<(?:script|link|img|source|iframe)\b[^>]*\b(?:src|href)=["'](?:https?:)?\/\//i);
  }
  assert.equal(titles.size, pages.length);
});

test('home-page primary CTA goes to the workflow self-check suite and retains sandbox and catalog links', () => {
  const heroActions = readPage('/').match(/<div class="hero-cta-row">([\s\S]+?)<\/div>/)?.[1];
  assert.ok(heroActions);
  assert.deepEqual(captures(heroActions, /<a class="[^"]+" href="([^"]+)"/g), ['./services/', './try/', '#catalog']);
  assert.match(heroActions, /<a class="btn btn-primary hero-cta-primary" href="\.\/services\/" data-i18n="heroWorkflowCta">4 Zero-Upload Workflow Sync Tools \+ \$59 Pilot<\/a>/);
  assert.match(readPage('/services/'), /Workflow Sync Self-Check Suite/);
});

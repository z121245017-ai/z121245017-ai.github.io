import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const site = 'https://z121245017-ai.github.io';
const workbenchPreview = '/assets/og-workflow-workbench.png';
const pilotPreview = '/assets/og-workflow-pilot-event102.png';
const pilotRoute = '/services/workflow-acceptance.html';
const pages = [
  '/',
  '/try/',
  '/services/',
  pilotRoute,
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

for (const preview of [workbenchPreview, pilotPreview]) {
  test(preview + ' is a 1200 by 630 PNG under 150 KB', () => {
    const png = readFileSync(new URL('..' + preview, import.meta.url));
    assert.ok(png.length < 150_000, 'Preview exceeds the size budget');
    assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    assert.equal(png.readUInt32BE(8), 13);
    assert.equal(png.toString('ascii', 12, 16), 'IHDR');
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
  });
}

test('canonical URLs and sharing metadata match real pages and the same-origin preview image', () => {
  const titles = new Set();
  for (const route of pages) {
    const html = readPage(route);
    const head = html.match(/<head>([\s\S]+?)<\/head>/i)?.[1];
    assert.ok(head, route + ' has no document head');
    const url = site + route;
    const previewUrl = site + (route === pilotRoute ? pilotPreview : workbenchPreview);
    const canonical = '<link rel="canonical" href="' + url + '">';
    assert.deepEqual(captures(html, /<link rel="canonical" href="([^"]+)">/g), [url]);
    assert.ok(head.includes(canonical));
    assert.deepEqual(captures(head, /<meta property="og:url" content="([^"]+)">/g), [url]);
    assert.deepEqual(captures(head, /<meta property="og:type" content="([^"]+)">/g), ['website']);
    assert.deepEqual(captures(head, /<meta property="og:image" content="([^"]+)">/g), [previewUrl]);
    assert.deepEqual(captures(head, /<meta property="og:image:type" content="([^"]+)">/g), ['image/png']);
    assert.deepEqual(captures(head, /<meta property="og:image:width" content="([^"]+)">/g), ['1200']);
    assert.deepEqual(captures(head, /<meta property="og:image:height" content="([^"]+)">/g), ['630']);
    assert.deepEqual(captures(head, /<meta name="twitter:card" content="([^"]+)">/g), ['summary_large_image']);
    assert.deepEqual(captures(head, /<meta name="twitter:image" content="([^"]+)">/g), [previewUrl]);
    const previewAlt = captures(head, /<meta property="og:image:alt" content="([^"]+)">/g);
    assert.equal(previewAlt.length, 1);
    assert.ok(previewAlt[0].trim());
    assert.deepEqual(captures(head, /<meta name="twitter:image:alt" content="([^"]+)">/g), previewAlt);
    const pageTitles = captures(head, /<meta property="og:title" content="([^"]+)">/g);
    const descriptions = captures(head, /<meta property="og:description" content="([^"]+)">/g);
    assert.equal(pageTitles.length, 1);
    assert.equal(descriptions.length, 1);
    assert.ok(pageTitles[0].trim() && descriptions[0].trim(), route + ' has blank preview copy');
    if (route === pilotRoute) {
      assert.match(previewAlt[0], /Synthetic sample.*EVENT-102.*\$49\.00.*missing/);
      assert.match(pageTitles[0], /One order never made it to Sheets\./);
      assert.match(descriptions[0], /\$149.*\$59.*\$0 upfront/);
    }
    titles.add(pageTitles[0]);
    const otherMeta = head
      .replace('<meta property="og:url" content="' + url + '">', '')
      .replace('<meta property="og:image" content="' + previewUrl + '">', '')
      .replace('<meta name="twitter:image" content="' + previewUrl + '">', '');
    assert.doesNotMatch(otherMeta, /<meta\b[^>]*(?:name|property)="(?:og|twitter):[^"]+"[^>]*content="(?:https?:)?\/\//i);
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

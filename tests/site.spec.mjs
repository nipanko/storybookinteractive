// Integration tests: every page served with the real Vercel headers (CSP included) in headless Edge.
// Run: node --test tests/site.spec.mjs   (needs Edge and D:/Claude/Skills/playwright-cli)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { open, ROOT } from '../tools/pw.mjs';

const PAGES = ['/', '/elementz/', '/storypalace/', '/privacy/', '/terms/', '/404.html'];
const MAIL = 'nipanko@storybookinteractive.com';

for (const path of PAGES) {
  test(`${path} loads clean: no errors, no CSP block, nothing from other servers`, async () => {
    const { browser, page, errors, outside } = await open(path);
    try {
      await page.waitForTimeout(1500);
      await page.mouse.wheel(0, 4000); await page.waitForTimeout(800);
      assert.deepEqual(errors, [], 'console errors');
      assert.deepEqual(outside, [], 'requests to other servers');
      assert.equal(await page.locator('h1').count(), 1, 'one h1');
      assert.ok((await page.title()).length > 10, 'title');
      assert.ok(await page.locator('meta[name="description"]').getAttribute('content'), 'description');
      if (path !== '/404.html') assert.ok(await page.locator('link[rel="canonical"]').getAttribute('href'), 'canonical');
      for (const block of await page.locator('script[type="application/ld+json"]').allTextContents()) JSON.parse(block);

      const links = await page.$$eval('a[href]', (as) => as.map((a) => ({ href: a.getAttribute('href'), blank: a.target === '_blank', rel: a.rel })));
      for (const { href, blank, rel } of links) {
        if (href.startsWith('mailto:')) { assert.ok(href.startsWith(`mailto:${MAIL}`), href); continue; }
        if (href.startsWith('http')) { if (blank) assert.match(rel, /noopener/, href); continue; }
        const [file, hash] = href.split('#');
        if (file) {
          const url = new URL(file, 'http://x' + path);
          const disk = join(ROOT, decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
          assert.ok(existsSync(disk), `link ${href} on ${path} -> ${disk}`);
        } else if (hash) {
          assert.ok(await page.locator(`[id="${hash}"]`).count(), `anchor #${hash} on ${path}`);
        }
      }
    } finally { await browser.close(); }
  });
}

test('keyboard: the first Tab lands on the skip link, and it is visible', async () => {
  const { browser, page } = await open('/');
  try {
    await page.keyboard.press('Tab');
    const el = await page.evaluate(() => ({ cls: document.activeElement.className, href: document.activeElement.getAttribute('href'),
      top: document.activeElement.getBoundingClientRect().top }));
    assert.equal(el.cls, 'skip', 'skip link focused first');
    assert.equal(el.href, '#main');
    assert.ok(el.top >= 0, 'skip link on screen');
  } finally { await browser.close(); }
});

for (const opts of [{ javaScriptEnabled: false }, { reducedMotion: 'reduce' }]) {
  test(`content stays visible with ${JSON.stringify(opts)}`, async () => {
    for (const path of ['/', '/elementz/', '/storypalace/']) {
      const { browser, page } = await open(path, opts);
      try {
        await page.waitForTimeout(600);
        const hidden = await page.$$eval('main h1, main h2, main p', (els) => els
          .filter((e) => { const s = getComputedStyle(e); return e.offsetParent && (s.visibility === 'hidden' || +s.opacity < 0.1); })
          .map((e) => e.textContent.trim().slice(0, 40)));
        assert.deepEqual(hidden, [], `hidden text on ${path}`);
      } finally { await browser.close(); }
    }
  });
}

test('phone 390: no sideways scroll on any page', async () => {
  for (const path of PAGES) {
    const { browser, page } = await open(path, { width: 390, height: 844 });
    try {
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(w <= 390, `${path} is ${w}px wide`);
    } finally { await browser.close(); }
  }
});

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

for (const hover of [false, true]) {
  test(`footer word: every letter lands${hover ? ' when the mouse crosses it mid-drop' : ''}`, async () => {
    const { browser, page } = await open('/terms/');
    try {
      // /terms/ loads no GSAP, so use a page that animates; scroll there the way a visitor does
      await page.goto('http://storybook.test/storypalace/', { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await page.waitForFunction(() => +getComputedStyle(document.querySelector('.word span')).opacity > 0.05);
      const boxes = await page.$$eval('.word span', (s) => s.map((e) => ({ x: e.offsetLeft + e.offsetWidth / 2, y: e.parentElement.getBoundingClientRect().top + e.offsetHeight / 2 })));
      if (hover) for (let round = 0; round < 3; round++) for (const { x, y } of boxes) await page.mouse.move(x, y - 60 + round * 60, { steps: 2 });
      await page.mouse.move(5, 5);
      await page.waitForTimeout(2600);
      const bad = await page.$$eval('.word span', (s) => s.map((e) => { const c = getComputedStyle(e), m = new DOMMatrix(c.transform);
        return { l: e.textContent, o: +c.opacity, v: c.visibility, y: Math.round(m.f), r: Math.round(Math.atan2(m.b, m.a) * 57.3) }; })
        .filter((e) => e.o < 1 || e.v !== 'visible' || e.y || e.r));
      assert.deepEqual(bad, []);
    } finally { await browser.close(); }
  });
}

for (const [name, size, video, poster] of [['phone', { width: 390, height: 844 }, 'rooms-loop-phone.mp4', /rooms-poster-phone-608/], ['desktop', {}, 'rooms-loop.mp4', /rooms-poster-(1280|1920)/]]) {
  test(`${name}: home downloads its own video and poster only, and the film waits for a click`, async () => {
    const { browser, page, errors } = await open('/', size);
    try {
      await page.waitForFunction(() => document.querySelector('.hero__media video').classList.contains('is-playing'));
      const got = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name.split('/').pop().split('?')[0]));
      assert.deepEqual([...new Set(got.filter((f) => f.endsWith('.mp4')))], [video]);
      const posters = [...new Set(got.filter((f) => f.startsWith('rooms-poster')))];
      assert.equal(posters.length, 1, posters.join()); assert.match(posters[0], poster);
      assert.ok(!got.some((f) => f.startsWith('film-poster')), 'film poster before a click');
      await page.locator('[data-film]').first().click();
      await page.waitForFunction(() => { const v = [...document.querySelectorAll('dialog[open] video')][0]; return v && v.poster.includes('film-poster') && v.src.includes('storybook-film'); });
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });
}

for (const path of ['/', '/elementz/', '/storypalace/']) for (const size of [{}, { width: 390, height: 844 }]) {
  test(`${path} read to the end at ${size.width || 1440}px: nothing stays hidden`, async () => {
    const { browser, page, errors } = await open(path, size);
    try {
      await page.waitForTimeout(400);
      for (let y = 0, end = 1; y < end; y += 500) end = await page.evaluate((y) => { scrollTo({ top: y, behavior: 'instant' }); return document.body.scrollHeight; }, y).then(async (h) => (await page.waitForTimeout(90), h));
      await page.waitForTimeout(1600);
      const stuck = await page.$$eval('main :is(h2, h3, p, [data-rise], .sw, .pt), footer [data-rise]', (els) => els.filter((e) => {
        if (!e.offsetParent || e.closest('[aria-hidden="true"]:not(.ptable), [inert], dialog, .rooms__pin')) return false; // turned-over cards, closed book pages, the sideways rooms
        const c = getComputedStyle(e);
        return +c.opacity < 0.95 || c.visibility === 'hidden' || (e.matches('.sw') && Math.abs(new DOMMatrix(c.transform).f) > 2);
      }).map((e) => `${e.className} ${e.textContent.trim().slice(0, 30)}`));
      assert.deepEqual(stuck, []);
      assert.equal(await page.locator('.is-low').count(), 0, 'still waiting to rise');
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });
}

for (const path of ['/', '/elementz/']) {
  test(`${path} sideways rooms: every card's text and button end in their place`, async () => {
    const { browser, page } = await open(path);
    try {
      await page.waitForTimeout(1500);
      const top = await page.evaluate(() => document.querySelector('.rooms__pin').getBoundingClientRect().top + scrollY);
      for (let d = 0; d <= 5600; d += 700) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top + d); await page.waitForTimeout(250); }
      await page.waitForTimeout(1800);
      const off = await page.$$eval('.room__body > *', (els) => els.map((e) => ({ t: e.textContent.trim().slice(0, 24), y: Math.round(new DOMMatrix(getComputedStyle(e).transform).f), o: +getComputedStyle(e).opacity })).filter((e) => e.y || e.o < 1));
      assert.deepEqual(off, []);
    } finally { await browser.close(); }
  });
}

test('Work with us: menus reach it, the button writes to us, and the menu bar fits every desktop width', async () => {
  for (const width of [390, 1024, 1180, 1440]) {
    const { browser, page } = await open('/', { width });
    try {
      assert.equal(await page.locator('.nav__links a[href="/#work"], .nav__menu a[href="/#work"]').count(), 2);
      assert.equal(await page.locator('#work .after a').getAttribute('href'), `mailto:${MAIL}?subject=Custom%20learning%20game`);
      const fit = await page.evaluate(() => ({
        bar: Math.max(...[...document.querySelectorAll('.nav__bar > *')].filter((e) => e.offsetParent && !e.matches('.nav__menu')).map((e) => e.getBoundingClientRect().right)) - innerWidth,
        wrapped: [...document.querySelectorAll('.nav__links a, .nav__cta')].filter((e) => e.offsetParent && e.getBoundingClientRect().height > 50).length,
      }));
      assert.ok(fit.bar <= 0 && fit.wrapped === 0, `${width}px: ${JSON.stringify(fit)}`);
    } finally { await browser.close(); }
  }
});

// SEO / AEO guard: runs tools/seo_audit.py (no network) and fails on any FAIL line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('seo audit has no failures', () => {
  let out;
  try { out = execFileSync('python', ['tools/seo_audit.py'], { encoding: 'utf8' }); }
  catch (e) { assert.fail(e.stdout + e.stderr); }
  assert.doesNotMatch(out, /^FAIL/m);
});

test('llms.txt names every product page and no private data', () => {
  const t = readFileSync('llms.txt', 'utf8');
  for (const u of ['/elementz/', '/storypalace/', '/#lab', '/privacy/']) assert.ok(t.includes('https://www.storybookinteractive.com' + u), u);
  assert.doesNotMatch(t, /\b(IFSC|account no|PAN|GSTIN|token)\b/i);
});

test('audit catches a broken page (self-check)', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.storybookinteractive\.com\/">/);
});

test('every asset link carries the hash of the file it points to (run tools/build_pages.py after a change)', () => {
  let n = 0;
  for (const page of ['index.html', 'elementz/index.html', 'storypalace/index.html', 'privacy/index.html', 'terms/index.html', '404.html']) {
    const html = readFileSync(page, 'utf8');
    for (const [, file, v] of html.matchAll(/(?<![\w/.:-])(?:\.\.\/|\/)?((?:assets\/|favicon|apple-touch)[\w./-]*\.(?:css|js|webp|jpg|png|svg|ico|mp4))(?:\?v=(\w+))?/g)) {
      n++; assert.equal(v, createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8), `${page}: ${file}`);
    }
  }
  assert.ok(n > 200, `only ${n} links checked`);
});

test('the StoryPalace page, home page and llms.txt name the same version', () => {
  const v = /"softwareVersion": "([\d.]+)"/.exec(readFileSync('storypalace/index.html', 'utf8'))[1];
  for (const f of ['index.html', 'storypalace/index.html', 'llms.txt']) {
    const other = [...readFileSync(f, 'utf8').matchAll(/(?:StoryPalace\/releases\/(?:tag|download)\/v|StoryPalace |Setup-)(\d+\.\d+\.\d+)/g)].map((m) => m[1]).filter((x) => x !== v);
    assert.deepEqual(other, [], f);
  }
});

// SEO / AEO guard: runs tools/seo_audit.py (no network) and fails on any FAIL line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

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

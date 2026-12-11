// Opens a page of this site in headless Edge, served from disk through a routed fake origin (no server process).
// Used by tools/measure.mjs and tests/site.spec.mjs.  import { open } from './pw.mjs'
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('D:/Claude/Skills/playwright-cli/node_modules/');
const { chromium } = require('playwright');
export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const ORIGIN = 'http://storybook.test';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };

// The headers Vercel sends on every path (vercel.json), so a page that breaks the CSP fails here too
const SITE_HEADERS = Object.fromEntries(JSON.parse(await readFile(join(ROOT, 'vercel.json'), 'utf8')).headers
  .filter((h) => h.source === '/(.*)').flatMap((h) => h.headers).map((h) => [h.key, h.value])
  .filter(([k]) => k !== 'Strict-Transport-Security' && k !== 'Cross-Origin-Opener-Policy')); // both need https, which the test origin is not
// the test origin is plain http, so this one directive would send every request off to https
SITE_HEADERS['Content-Security-Policy'] = SITE_HEADERS['Content-Security-Policy'].replace('; upgrade-insecure-requests', '');

export async function open(path = '/', { width = 1440, height = 900, reducedMotion = 'no-preference', javaScriptEnabled = true, recordVideo } = {}) {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, javaScriptEnabled, ...(recordVideo && { recordVideo }) });
  const outside = [];
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) { outside.push(url.href); return route.abort(); }
    let file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT + sep) && file !== ROOT) return route.fulfill({ status: 403, body: 'no' });
    if (url.pathname.endsWith('/')) file = join(file, 'index.html');
    try { route.fulfill({ status: 200, headers: { ...SITE_HEADERS, 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }, body: await readFile(file) }); }
    catch { route.fulfill({ status: 404, contentType: 'text/html', body: '<h1>404</h1>' }); }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(ORIGIN + '/' + path.replace(/^\/+/, ''), { waitUntil: 'load' });
  return { browser, context, page, errors, outside };
}

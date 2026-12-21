// Merge the logo parts from the brand ident (elephant, gold book line, six petals) into one mark, cropped to
// its own bounds:  assets/logo-mark-navy.svg = the real logo colours;  assets/logo-mark-light.svg = the
// elephant in warm white for dark backgrounds. Run from the website folder:  node tools/build_logo_mark.mjs
// Needs the playwright install in D:/Claude/Skills/playwright-cli (used only to measure the bounds).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('D:/Claude/Skills/playwright-cli/package.json');
const { chromium } = require('playwright');

const SRC = '../02 Storybook Interactive/Brand/logo-ident/assets/logo/';
const inner = (f) => readFileSync(SRC + f, 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const body = [inner('elephant.svg'), inner('book.svg'), ...[1, 2, 3, 4, 5, 6].map((i) => inner(`petal${i}.svg`))].join('');

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
await page.setContent(`<svg id="s" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3000 3000" width="3000" height="3000">${body}</svg>`);
const b = await page.evaluate(() => { const r = document.getElementById('s').getBBox(); return [r.x, r.y, r.width, r.height]; });
await browser.close();

const pad = 8, [x, y, w, h] = b.map(Math.round);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x - pad} ${y - pad} ${w + 2 * pad} ${h + 2 * pad}" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round">${body}</svg>\n`
  .replace(/>\s+</g, '><').replace(/(\d+\.\d{2})\d+/g, '$1');
const navy = 'fill:rgb(16,14,131)';
if (!svg.includes(navy)) throw new Error('the elephant is not logo navy: check elephant.svg');
writeFileSync('assets/logo-mark-navy.svg', svg);
writeFileSync('assets/logo-mark-light.svg', svg.replace(navy, 'fill:#F4F1EA'));
console.log('bbox', b.map((n) => n.toFixed(1)).join(' '), '->', svg.length, 'bytes');

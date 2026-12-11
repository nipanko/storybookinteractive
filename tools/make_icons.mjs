// Favicons and app icons from the logo mark: the elephant in warm white and the petals in pink on
// the site's navy. Run from the website folder:  node tools/make_icons.mjs
// Writes favicon.svg, favicon-32.png, apple-touch-icon.png (180), logo-512.png, icon-192.png, icon-512.png.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('D:/Claude/Skills/playwright-cli/package.json');
const { chromium } = require('playwright');

const mark = readFileSync('assets/logo-mark-light.svg', 'utf8');
const vb = mark.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const inner = mark.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
// the mark is taller than wide: fit its height to 76% of the square and centre it
const [x, y, w, h] = vb, side = h / 0.76, ox = x - (side - w) / 2, oy = y - (side - h) / 2;
const square = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ox.toFixed(1)} ${oy.toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}" style="fill-rule:evenodd;clip-rule:evenodd"><rect x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" rx="${(side * rx).toFixed(1)}" fill="#0B0B24"/>${inner}</svg>`;
writeFileSync('favicon.svg', square(0.22) + '\n');

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
for (const [name, px, rx] of [['favicon-32.png', 32, 0.22], ['apple-touch-icon.png', 180, 0], ['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['logo-512.png', 512, 0]]) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${px}px;height:${px}px}</style>${square(rx)}`);
  await page.screenshot({ path: name, omitBackground: true });
  console.log(name, px);
}
await browser.close();

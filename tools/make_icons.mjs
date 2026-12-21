// Favicons and app icons: the real logo (navy elephant, gold book line, pink petals) on white, so the browser
// tab, the phone home screen and Google's results all match it. Run from the website folder:
//   node tools/build_logo_mark.mjs && node tools/make_icons.mjs
// Writes favicon.svg, favicon.ico (16, 32, 48), favicon-48/96.png, apple-touch-icon.png (180), icon-192/512.png, logo-512.png.
// Google wants a square icon, 48 px or a multiple of it, at an address that does not change.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('D:/Claude/Skills/playwright-cli/package.json');
const { chromium } = require('playwright');

const mark = readFileSync('assets/logo-mark-navy.svg', 'utf8');
const [x, y, w, h] = mark.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const inner = mark.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
// fill: how much of the square the mark's height takes; rx: corner; small icons lose the thin gold outline, which blurs
const square = ({ fill, rx = 0, small = false }) => {
  const side = h / fill, ox = (x - (side - w) / 2).toFixed(1), oy = (y - (side - h) / 2).toFixed(1), s = side.toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ox} ${oy} ${s} ${s}" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round"><rect x="${ox}" y="${oy}" width="${s}" height="${s}" rx="${(side * rx).toFixed(1)}" fill="#fff"/>${small ? inner.replace(/stroke:rgb\(212,203,55\);stroke-width:7\.5px;?/, '') : inner}</svg>`;
};
const tab = square({ fill: .9, rx: .16, small: true });
writeFileSync('favicon.svg', tab + '\n');

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
const png = async (svg, px, path) => {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${px}px;height:${px}px}</style>${svg}`);
  return page.screenshot({ ...(path && { path }), omitBackground: true });
};
await png(tab, 32, 'favicon-32.png'); // the address the site used first: kept alive
await png(tab, 48, 'favicon-48.png');
await png(tab, 96, 'favicon-96.png');
const app = square({ fill: .76 }); // room for the round masks phones and Google put over it
for (const [name, px] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512], ['logo-512.png', 512]]) await png(app, px, name);

// favicon.ico: a header, one 16-byte entry per size, then the PNGs
const sizes = [16, 32, 48], pngs = [];
for (const px of sizes) pngs.push(await png(tab, px));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((px, i) => {
  const o = 6 + 16 * i;
  head[o] = head[o + 1] = px; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i].length;
});
writeFileSync('favicon.ico', Buffer.concat([head, ...pngs]));
await browser.close();

// Share cards (1200x630) for X, WhatsApp, LinkedIn and search: a picture from the page with its
// headline in the same paper box the hero uses. Run from the website folder after the pictures exist:
//   node tools/make_share_images.mjs
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
const require = createRequire('D:/Claude/Skills/playwright-cli/package.json');
const { chromium } = require('playwright');

const here = (p) => pathToFileURL(resolve(p)).href;
const CARDS = [
  { out: 'share.jpg', img: 'assets/img/rooms-poster-1920.webp', pos: '50% 40%', title: 'Games that teach school science', line: 'ELEMENTZ and StoryPalace, by Storybook Interactive' },
  { out: 'elementz/share.jpg', img: 'assets/img/bowood-table-1920.webp', pos: '50% 20%', title: 'ELEMENTZ, a chemistry adventure', line: 'Stand in the labs where the elements were found' },
  { out: 'storypalace/share.jpg', img: 'assets/img/sp-walk-1440.webp', pos: '50% 60%', side: 'right', title: 'StoryPalace, a free memory palace app', line: 'Windows, macOS and Linux. Offline, open source' },
];

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of CARDS) {
  const html = `<!doctype html><html><head><style>
    @font-face { font-family: IS; src: url(${here('assets/fonts/instrument-serif-latin.woff2')}); }
    @font-face { font-family: IN; src: url(${here('assets/fonts/instrument-sans-latin.woff2')}); font-weight: 400 600; }
    html, body { margin: 0; width: 1200px; height: 630px; background: #0b0b24; overflow: hidden; }
    .bg { position: absolute; inset: 24px; border-radius: 20px; background: linear-gradient(#0b0b24d9, #0b0b2400 24%), url(${here(c.img)}) ${c.pos} / cover; }
    .box { position: absolute; ${c.side || 'left'}: 56px; bottom: 56px; max-width: 640px; padding: 36px 40px; border-radius: 14px; background: #f4f1ea; color: #0b0b24; }
    h1 { margin: 0; font: 400 64px/1.02 IS, Georgia, serif; letter-spacing: -0.012em; }
    p { margin: 16px 0 0; font: 500 22px/1.35 IN, system-ui, sans-serif; color: #57596a; }
    .mark { position: absolute; top: 52px; left: 56px; display: flex; align-items: center; gap: 12px; color: #f4f1ea; font: 500 22px IN, system-ui, sans-serif; text-shadow: 0 1px 8px rgb(0 0 0 / .5); }
    .mark img { height: 44px; }
  </style></head><body><div class="bg"></div>
  <div class="mark"><img src="${here('assets/logo-mark-light.svg')}" alt="">Storybook Interactive</div>
  <div class="box"><h1>${c.title.replace(", ", ",<br>")}</h1><p>${c.line}</p></div></body></html>`;
  mkdirSync('.taste-skill', { recursive: true });
  writeFileSync('.taste-skill/share-card.html', html);
  await page.goto(here('.taste-skill/share-card.html'), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: c.out, type: 'jpeg', quality: 86 });
  console.log(c.out);
}
unlinkSync('.taste-skill/share-card.html');
await browser.close();

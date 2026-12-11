// node tools/measure.mjs /elementz/ "#experiment" [width] [height]: the section's box and its lowest blocks
import { open } from './pw.mjs';
const [path = '/', sel = 'main > section', w = 1440, h = 900] = process.argv.slice(2);
const { browser, page } = await open(path, { width: +w, height: +h });
await page.waitForTimeout(800);
console.log(JSON.stringify(await page.evaluate((sel) => {
  const s = document.querySelector(sel), top = s.getBoundingClientRect().top + scrollY;
  const rows = [...s.querySelectorAll('*')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.bottom + scrollY - top), e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')]; });
  rows.sort((a, b) => b[0] - a[0]);
  const cs = getComputedStyle(s);
  return { height: Math.round(s.getBoundingClientRect().height), pad: [cs.paddingTop, cs.paddingBottom], lowest: rows.slice(0, 8) };
}, sel), null, 1));
await browser.close();

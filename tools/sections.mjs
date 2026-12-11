// Prints each section's height, padding and content height at one or more sizes: node tools/sections.mjs <page> 820x1180 768x1024
import { open } from './pw.mjs';
const [path = 'index.html', ...sizes] = process.argv.slice(2);
for (const s of sizes.length ? sizes : ['820x1180', '768x1024']) {
  const [width, height] = s.split('x').map(Number);
  const { browser, page } = await open(path, { width, height, reducedMotion: 'reduce' });
  await page.waitForTimeout(1500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('main > section, body > footer')].map((sec) => {
    const r = sec.getBoundingClientRect(), cs = getComputedStyle(sec);
    let lo = Infinity, hi = -Infinity;
    for (const el of sec.querySelectorAll('h1,h2,h3,p,li,img,svg,a,button,dl,figure,video,.panel,.frame')) {
      const b = el.getBoundingClientRect();
      if (b.height < 2 || b.width < 2 || getComputedStyle(el).visibility === 'hidden') continue;
      lo = Math.min(lo, b.top); hi = Math.max(hi, b.bottom);
    }
    const pics = [...sec.querySelectorAll('.panel, .frame, .pw-stage, .bw-stage')].filter((el) => !el.parentElement.closest('.panel, .frame')).map((el) => Math.round(el.getBoundingClientRect().height)).filter((h) => h > 20);
    return `${(sec.id || sec.className.split(' ')[0]).padEnd(12)} h ${Math.round(r.height)}  pad ${parseInt(cs.paddingTop)}/${parseInt(cs.paddingBottom)}  content ${Math.round(hi - lo)}  room ${Math.round(r.height - parseInt(cs.paddingTop) - parseInt(cs.paddingBottom))}  pics ${pics.join(',')}`;
  }));
  console.log(s); console.log(rows.join('\n'));
  await browser.close();
}

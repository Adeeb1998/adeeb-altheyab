// Generates the social sharing images (public/assets/og-ar.png, og-en.png).
// Requires Playwright. Run: node tools/og.mjs   (only needed if the name/tagline changes)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const b64 = (f) => readFileSync(`${root}public/fonts/${f}`).toString('base64');
const browser = await chromium.launch();
for (const lang of ['ar', 'en']) {
  const t = JSON.parse(readFileSync(`${root}content/${lang}.json`, 'utf8'));
  const html = `<html lang="${lang}" dir="${t.dir}"><style>
  @font-face{font-family:D;src:url(data:font/woff2;base64,${b64(lang === 'ar' ? 'amiri-arabic-700-normal.woff2' : 'fraunces-latin-wght-normal.woff2')})}
  @font-face{font-family:B;src:url(data:font/woff2;base64,${b64(lang === 'ar' ? 'ibm-plex-sans-arabic-arabic-400-normal.woff2' : 'ibm-plex-sans-latin-400-normal.woff2')})}
  body{margin:0;width:1200px;height:630px;background:#0f1915;color:#f5f1e9;display:flex;flex-direction:column;justify-content:space-between;padding:70px 80px;box-sizing:border-box;font-family:B;
    background-image:radial-gradient(700px 500px at ${lang === 'ar' ? '10%' : '90%'} 20%,rgba(163,124,72,.25),transparent 65%)}
  .n{font-size:26px;color:#d0b182;letter-spacing:${lang === 'ar' ? '0' : '.18em'};text-transform:uppercase}
  h1{font-family:D;font-weight:${lang === 'ar' ? 700 : 380};font-size:${lang === 'ar' ? 78 : 86}px;line-height:${lang === 'ar' ? 1.4 : 1.05};margin:0;max-width:980px;letter-spacing:${lang === 'ar' ? 0 : '-.02em'}}
  em{font-style:normal;color:#d0b182}
  .r{font-size:24px;color:#a9b3ac}
  </style><body><div class="n">${t.ui.name}</div><h1>${t.hero.headline}</h1><div class="r">${t.hero.roles.slice(0, 3).join('  ·  ')}</div></body></html>`;
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}public/assets/og-${lang}.png` });
}
await browser.close();
console.log('✓ og images');

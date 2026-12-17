// Generates the social sharing images (public/assets/og-ar.jpg, og-en.jpg) shown in WhatsApp, LinkedIn and X previews.
// Requires Playwright. Run: node tools/og.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const b64 = (f) => readFileSync(`${root}${f}`).toString('base64');
const browser = await chromium.launch();
for (const lang of ['ar', 'en']) {
  const t = JSON.parse(readFileSync(`${root}content/${lang}.json`, 'utf8')), ar = lang === 'ar';
  const html = `<html lang="${lang}" dir="${t.dir}"><style>
  @font-face{font-family:F;src:url(data:font/woff2;base64,${b64('public/fonts/fraunces-latin-wght-normal.woff2')})}
  @font-face{font-family:FI;src:url(data:font/woff2;base64,${b64('public/fonts/fraunces-latin-wght-italic.woff2')})}
  @font-face{font-family:A;src:url(data:font/woff2;base64,${b64('public/fonts/amiri-arabic-700-normal.woff2')})}
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;background:#0f1915;color:#f5f1e9;position:relative;overflow:hidden;
    background-image:radial-gradient(600px 500px at ${ar ? '20%' : '80%'} 40%,rgba(163,124,72,.3),transparent 65%),radial-gradient(800px 300px at 50% 115%,rgba(208,177,130,.25),transparent 70%)}
  .top{position:absolute;top:56px;${ar ? 'right' : 'left'}:70px;display:flex;align-items:center;gap:16px;font-family:${ar ? 'A' : 'F'};font-size:${ar ? 38 : 32}px}
  .top svg{width:58px;height:58px}
  h1{position:absolute;top:168px;${ar ? 'right' : 'left'}:70px;width:650px;font-family:${ar ? 'A' : 'F'};font-weight:${ar ? 700 : 380};font-size:${ar ? 74 : 76}px;line-height:${ar ? 1.36 : 1.05};letter-spacing:${ar ? 0 : '-.025em'}}
  h1 em{font-style:${ar ? 'normal' : 'italic'};font-family:${ar ? 'A' : 'FI'};color:#d0b182}
  .ph{position:absolute;bottom:0;${ar ? 'left' : 'right'}:60px;width:400px;height:530px;border-radius:999px 999px 0 0;overflow:hidden;border:1px solid rgba(208,177,130,.4)}
  .ph img{width:100%;height:100%;object-fit:cover;object-position:center top}
  .url{position:absolute;bottom:54px;${ar ? 'right' : 'left'}:70px;font-family:F;font-size:34px;direction:ltr}
  .m{position:absolute;bottom:104px;${ar ? 'right' : 'left'}:70px;font-family:FI;font-style:italic;font-size:26px;color:#d0b182;direction:ltr}
  </style><body>
  <div class="top"><svg viewBox="0 0 48 48"><path d="M10 43V22a14 14 0 0 1 28 0v21" fill="none" stroke="#f5f1e9" stroke-width="2" stroke-linecap="round"/><g stroke="#d0b182" stroke-width="1.7" stroke-linecap="round"><path d="M24 23.5v-3.2"/><path d="M18.2 27l-2.2-2.2"/><path d="M29.8 27l2.2-2.2"/></g><path d="M18.6 34a5.4 5.4 0 0 1 10.8 0z" fill="#d0b182"/><path d="M15 34h18" stroke="#f5f1e9" stroke-width="1.8" stroke-linecap="round"/></svg><span>${t.ui.name}</span></div>
  <h1>${t.hero.headline}</h1>
  <div class="ph"><img src="data:image/webp;base64,${b64('public/assets/portrait.webp')}"></div>
  <div class="m">Stay Positive.</div><div class="url">adeebaltheyab.com</div></body></html>`;
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250);
  await page.screenshot({ path: `${root}public/assets/og-${lang}.jpg`, type: 'jpeg', quality: 86 });
}
await browser.close();
console.log('✓ og images');

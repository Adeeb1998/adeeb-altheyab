// Renders the logo files in ./brand (mark + wordmark, dark and light). Run: node tools/logo.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const b64 = (f) => readFileSync(`${root}public/fonts/${f}`).toString('base64');
const mark = (fg, sun) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M10 43V22a14 14 0 0 1 28 0v21" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round"/><g stroke="${sun}" stroke-width="1.7" stroke-linecap="round"><path d="M24 23.5v-3.2"/><path d="M18.2 27l-2.2-2.2"/><path d="M29.8 27l2.2-2.2"/></g><path d="M18.6 34a5.4 5.4 0 0 1 10.8 0z" fill="${sun}"/><path d="M15 34h18" stroke="${fg}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
writeFileSync(`${root}brand/logo-mark-dark.svg`, mark('#0f1915', '#a37c48'));
writeFileSync(`${root}brand/logo-mark-light.svg`, mark('#f5f1e9', '#d0b182'));
const browser = await chromium.launch();
for (const [name, bg, fg, sun] of [['on-dark', '#0f1915', '#f5f1e9', '#d0b182'], ['on-light', '#f5f1e9', '#0f1915', '#a37c48']]) {
  const html = `<style>
  @font-face{font-family:F;src:url(data:font/woff2;base64,${b64('fraunces-latin-wght-normal.woff2')})}
  @font-face{font-family:A;src:url(data:font/woff2;base64,${b64('amiri-arabic-700-normal.woff2')})}
  body{margin:0;width:1600px;height:900px;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;gap:56px}
  svg{width:300px;height:300px}.t{display:flex;flex-direction:column;gap:6px}
  .en{font-family:F;font-weight:380;font-size:104px;letter-spacing:-.02em;line-height:1}
  .ar{font-family:A;font-weight:700;font-size:78px;line-height:1.5;direction:rtl;text-align:left}
  .m{font-family:F;font-style:italic;font-size:34px;color:${sun};margin-top:10px}
  </style><body>${mark(fg, sun)}<div class="t"><div class="en">Adeeb Altheyab</div><div class="ar">أديب الذياب</div><div class="m">Stay Positive.</div></div></body>`;
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}brand/logo-${name}.png` });
  const sq = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  await sq.setContent(`<body style="margin:0;width:1024px;height:1024px;background:${bg};display:grid;place-items:center"><div style="width:620px">${mark(fg, sun)}</div></body>`);
  await sq.screenshot({ path: `${root}brand/logo-mark-${name}.png` });
}
await browser.close(); console.log('✓ logo files in brand/');

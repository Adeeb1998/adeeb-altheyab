# موقع أديب الذياب — Adeeb Altheyab

موقع شخصي ثنائي اللغة (العربية `/` والإنجليزية `/en/`)، ثابت بالكامل وبلا أي اعتماديات.

## تحديث المحتوى

| ماذا تريد أن تغيّر؟ | الملف |
|---|---|
| النصوص العربية | `content/ar.json` |
| النصوص الإنجليزية | `content/en.json` |
| البريد، لينكدإن، واتساب، النطاق، وضع المسودة | `content/site.json` |
| الصورة الشخصية (نسبة 3:4، يفضّل 1200×1600) | `public/assets/portrait.jpg` |
| السيرة الذاتية | أي ملف PDF داخل `public/cv/` |
| الألوان والخطوط | المتغيرات أعلى `src/styles.css` |

لإضافة محطة في الرحلة أو مبدأ أو رقم: أضف عنصراً جديداً إلى القائمة المناسبة في ملفَي اللغة.

## البناء والمعاينة

```bash
node build.mjs
```

```bash
npm run preview
```

الناتج في `dist/`. يطبع أمر البناء قائمة بالعناصر الناقصة.

## قبل النشر النهائي

في `content/site.json`: اجعل `draft` تساوي `false`، وضع الرابط الحقيقي في `url`، والنطاق في `customDomain`، ورمز التحقق من Google Search Console في `googleSiteVerification`.

النشر تلقائي عبر GitHub Pages عند كل `push` إلى `main` (انظر `.github/workflows/deploy.yml`). مجلد `dist/` يعمل كذلك كما هو على Cloudflare Pages أو Firebase Hosting.

صور المشاركة الاجتماعية تُعاد توليدها بـ `node tools/og.mjs` (يتطلب Playwright) عند تغيير الاسم أو العبارة الرئيسية.

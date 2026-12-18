// Zero-dependency static site generator.
// Usage: node build.mjs   →  outputs ./dist
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const json = (p) => JSON.parse(read(p));
const out = (p, s) => { mkdirSync(new URL('./dist/' + p + '/../', import.meta.url), { recursive: true }); writeFileSync(new URL('./dist/' + p, import.meta.url), s); };
const has = (p) => existsSync(new URL(p, import.meta.url));

const site = json('./content/site.json');
const langs = { ar: json('./content/ar.json'), en: json('./content/en.json') };
const SITE_URL = site.url.replace(/\/$/, '');
const pathOf = { ar: '/', en: '/en/' };
const BASE_PATH = new URL(SITE_URL + '/').pathname;

const mapData = json('./content/map.json');
function mapBlock(m, base) {
  const { width: W, height: H, points, regions, visitedOnly } = mapData;
  const regionOf = (id) => Object.keys(regions).find((r) => regions[r].includes(id));
  const arcs = Object.keys(points).filter((id) => id !== 'sa' && !visitedOnly.includes(id)).map((id) => {
    const [x1, y1] = points.sa, [x2, y2] = points[id], dist = Math.hypot(x2 - x1, y2 - y1);
    return `<path data-region="${regionOf(id)}" d="M${x1} ${y1}Q${(x1 + x2) / 2} ${((y1 + y2) / 2 - dist * 0.3).toFixed(1)} ${x2} ${y2}" pathLength="1"/>`;
  }).join('');
  const pins = Object.entries(points).map(([id, [x, y]]) => `<span class="map__pin${visitedOnly.includes(id) ? ' map__pin--visit' : ''}" data-region="${regionOf(id)}" style="left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%"></span>`).join('');
  return `<div class="wrap"><div class="map" data-map>
      <div class="map__head"><p class="kicker" data-reveal>${m.title}</p><p class="map__legend"><span class="map__key"></span>${m.legendPartner}<span class="map__key map__key--visit"></span>${m.legendVisit}</p></div>
      <div class="map__stage" dir="ltr" data-reveal aria-hidden="true" data-cursor="${attr(m.hint)}"><img src="${base}assets/world-dots.svg" alt="" width="${W}" height="${H}" loading="lazy" decoding="async"><svg class="map__arcs" viewBox="0 0 ${W} ${H}">${arcs}</svg>${pins}</div>
      <div class="map__ui">
        <div class="map__tabs" role="tablist" aria-label="${attr(m.hint)}">${m.regions.map((r, i) => `<button role="tab" id="map-tab-${r.id}" data-region="${r.id}" aria-controls="map-panel-${r.id}" aria-selected="${i === 0}"${i === 0 ? '' : ' tabindex="-1"'}>${r.name}</button>`).join('')}</div>
        <div class="map__panels">${m.regions.map((r, i) => `<div class="map__panel" role="tabpanel" id="map-panel-${r.id}" aria-labelledby="map-tab-${r.id}"${i === 0 ? '' : ' hidden'}><h3>${r.places}</h3><p>${r.text}</p></div>`).join('')}</div>
      </div>
    </div></div>`;
}

function storyBlock(s) {
  return `<section class="story" id="story" data-story aria-label="${attr(s.kicker)}">
    <div class="story__sticky">
      <p class="kicker story__kicker">${s.kicker}</p>
      <svg class="story__scene" viewBox="250 20 690 480" role="img" aria-label="${attr(s.label)}">
        <defs><radialGradient id="story-glow" cx="595" cy="470" r="470" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d0b182" stop-opacity=".55"/><stop offset=".45" stop-color="#a37c48" stop-opacity=".18"/><stop offset="1" stop-color="#a37c48" stop-opacity="0"/></radialGradient><clipPath id="story-sky"><rect x="0" y="0" width="1200" height="470"/></clipPath></defs>
        <rect data-s="glow" x="-400" y="-400" width="2000" height="1400" fill="url(#story-glow)"/>
        <g data-s="rain" class="story__rain" opacity="0"><path d="M343 280v18"/><path d="M674 243v14"/><path d="M719 77v18"/><path d="M869 362v10"/><path d="M493 178v14"/><path d="M634 84v10"/><path d="M608 210v18"/><path d="M305 249v10"/><path d="M410 108v14"/><path d="M542 91v10"/><path d="M301 70v18"/><path d="M766 289v10"/><path d="M471 326v18"/><path d="M482 269v10"/><path d="M811 137v10"/><path d="M424 254v18"/><path d="M682 99v18"/><path d="M694 255v18"/><path d="M507 40v10"/><path d="M566 343v18"/><path d="M601 50v14"/><path d="M505 135v14"/><path d="M693 348v18"/><path d="M880 91v10"/><path d="M333 114v14"/><path d="M508 266v10"/><path d="M554 44v10"/><path d="M626 191v10"/><path d="M685 77v10"/><path d="M366 86v18"/><path d="M503 338v14"/><path d="M538 47v10"/><path d="M667 230v18"/><path d="M754 105v18"/></g>
        <path data-s="arch" class="story__arch" d="M335 470V300a260 260 0 0 1 520 0v170" pathLength="1"/>
        <g clip-path="url(#story-sky)"><g data-s="sun"><g data-s="rays" class="story__rays"><path d="M595 396v-30"/><path d="M552 412l-20-20"/><path d="M638 412l20-20"/></g><circle cx="595" cy="470" r="50" class="story__sun"/></g></g>
        <path class="story__ground" d="M290 470h610"/>
        <path data-s="thread" class="story__thread" d="M436 240C500 110 650 190 597 414" pathLength="1" stroke-dashoffset="1"/>
        <g transform="translate(-34 0)"><path data-s="tangle" class="story__tangle" d="M464.1 227.5C475.8 225.8 521.2 218.3 522.6 218.8C524.0 219.3 489.3 229.2 471.0 230.0C452.6 230.9 427.9 219.3 430.9 223.1C433.9 226.9 488.4 252.8 486.1 249.0C483.9 245.1 433.0 203.6 419.7 203.9C406.3 204.2 404.4 255.3 419.2 250.5C434.1 245.7 471.9 177.0 494.0 179.9C516.1 182.7 530.8 254.2 529.8 264.8C528.8 275.3 509.5 250.1 489.1 232.6C468.6 215.2 430.6 187.6 427.5 177.4C424.4 167.1 472.7 177.3 473.5 181.5C474.3 185.7 443.9 190.8 431.6 198.3C419.2 205.7 405.5 207.6 411.7 218.7C417.9 229.7 450.5 250.3 462.6 253.5C474.8 256.7 470.9 238.2 472.4 234.9C473.8 231.6 471.5 243.6 470.0 236.9C468.4 230.3 452.4 195.5 464.7 201.6C477.1 207.7 522.2 259.7 531.7 267.6C541.2 275.5 529.1 255.2 512.2 241.1C495.3 227.0 460.8 208.9 447.1 197.1C433.4 185.4 432.7 179.3 443.8 182.5C455.0 185.6 489.2 207.0 503.0 212.8C516.8 218.7 508.2 203.3 513.0 211.6C517.7 219.8 547.8 257.2 526.8 254.0C505.8 250.7 431.8 207.0 408.1 195.3" pathLength="1" stroke-dashoffset="1"/></g>
        <g transform="translate(-34 0)"><g data-s="a" class="story__a"><path d="M470 455L532 414L560 468"/><g data-s="a-torso"><path d="M470 455V352"/><path d="M470 374L506 408L530 416"/><circle cx="470" cy="324" r="24"/></g></g></g>
        <g transform="translate(34 0)"><g data-s="b" class="story__b"><path d="M720 455L660 414L632 468"/><path d="M720 455V352"/><path d="M720 374L676 384L640 378"/><circle cx="720" cy="324" r="24"/></g></g>
      </svg>
      <div class="story__text"><ol class="story__captions">${s.captions.map((c, i) => `<li${i === s.captions.length - 1 ? ' class="is-on"' : ''}>${c}</li>`).join('')}</ol><p class="story__motto" data-s="motto" dir="ltr">${s.motto}</p></div>
      <div class="story__controls"><button type="button" class="story__play" data-story-play><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>${s.play}</button><button type="button" class="story__skip" data-story-skip>${s.skip}</button></div>
      <div class="story__dots" aria-hidden="true">${s.captions.map((c, i) => `<i${i === s.captions.length - 1 ? ' class="is-on"' : ''}></i>`).join('')}</div>
    </div>
  </section>`;
}

const css = read('./src/styles.css');
const js = read('./src/main.js');
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);

const portrait = ['webp', 'jpg', 'jpeg', 'png'].map((e) => `portrait.${e}`).find((f) => has('./public/assets/' + f));

const strip = (s) => s.replace(/<[^>]+>/g, '');
const attr = (s) => strip(String(s)).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');

const logo = `<svg class="logo" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M10 43V22a14 14 0 0 1 28 0v21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><g class="logo__rays" stroke-width="1.7" stroke-linecap="round"><path d="M24 23.5v-3.2"/><path d="M18.2 27l-2.2-2.2"/><path d="M29.8 27l2.2-2.2"/></g><path class="logo__sun" d="M18.6 34a5.4 5.4 0 0 1 10.8 0z"/><path d="M15 34h18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const waNumber = (site.contact.whatsapp || '').replace(/\D/g, '');
const wa = (msg) => `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
const check = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const arrow = `<svg class="arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;

function page(lang) {
  const t = langs[lang];
  const other = lang === 'ar' ? 'en' : 'ar';
  const base = lang === 'ar' ? '' : '../';
  const canonical = SITE_URL + pathOf[lang];
  const sameAs = [site.contact.linkedin].filter(Boolean);
  const ld = {
    '@context': 'https://schema.org', '@type': 'ProfilePage', inLanguage: lang, url: canonical,
    mainEntity: {
      '@type': 'Person', name: t.ui.name, alternateName: langs[other].ui.name, url: SITE_URL + '/',
      jobTitle: t.meta.jobTitle, description: t.meta.description, knowsAbout: t.meta.knowsAbout,
      ...(portrait ? { image: `${SITE_URL}/assets/${portrait}` } : {}), ...(sameAs.length ? { sameAs } : {}),
    },
  };
  const NAV = ['home', 'paths', 'how', 'story', 'why', 'impact', 'journey', 'experience', 'credentials', 'ai', 'beyond', 'ambition', 'contact'];
  const navItems = NAV.map((id, i) => `<li><a href="#${id}"><span class="num">${pad(i + 1)}</span><span>${t.nav[id]}</span></a></li>`).join('');
  const cvs = site.cvs || [];
  const cvLinks = (cls) => cvs.map((c) => `<a class="${cls}" data-cursor="${attr(t.ui.cursor.download)}" href="${base}cv/${c.file}" download><span>${c[lang]}</span><small>PDF</small></a>`).join('');
  const cvMenu = (extra = '') => !cvs.length ? '' : cvs.length === 1
    ? `<a class="btn btn--ghost ${extra}" href="${base}cv/${cvs[0].file}" download>${t.ui.cv}${arrow}</a>`
    : `<details class="cvmenu ${extra}"><summary class="btn btn--ghost">${t.ui.cv}<svg class="cvmenu__chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></summary><div class="cvmenu__list">${cvLinks('cvmenu__item')}</div></details>`;
  const book = (msg, cls = 'btn btn--light') => `<a class="${cls}" data-cursor="${attr(t.ui.cursor.contact)}" href="${wa(msg)}" target="_blank" rel="noopener">${t.ui.book}${arrow}</a>`;
  const portraitHtml = portrait
    ? `<img src="${base}assets/${portrait}" alt="${attr(t.ui.portraitAlt)}" width="900" height="1200" fetchpriority="high" decoding="async">`
    : '';
  const photo = (p, cls) => `<figure class="${cls}" data-reveal><img src="${base}photos/${p.src}.webp" alt="${attr(p.caption)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"><figcaption>${p.caption}</figcaption></figure>`;

  const acts = t.journey.acts.map((a, ai) => `
      <div class="act" data-act>
        <aside class="act__aside">
          <div class="act__sticky">
            <span class="act__num">${pad(ai + 1)} / ${pad(t.journey.acts.length)}</span>
            <h3 class="act__label">${a.label}</h3>
                        <p class="act__summary">${a.summary}</p>
          </div>
        </aside>
        <div class="act__track"><span class="act__line" aria-hidden="true"><i></i></span>
        <ol class="act__list">
          ${a.milestones.map((m) => `
          <li class="ms" data-reveal>
            <span class="ms__dot" aria-hidden="true"></span>
            <span class="ms__tag" ${/^\+?[\d,]+\+?$/.test(m.tag) ? 'data-figure dir="ltr"' : ''}>${m.tag}</span>${m.date ? `<span class="ms__date" dir="ltr">${m.date}</span>` : ''}
            <h4 class="ms__title">${m.title}</h4>
            ${m.place ? `<p class="ms__place">${m.place}</p>` : ''}
            <p class="ms__body">${m.body}</p>
            ${m.gain ? `<p class="ms__gain"><span>${t.ui.gain}</span>${m.gain}</p>` : ''}
          </li>`).join('')}
        </ol></div>
      </div>`).join('');

  const stats = t.impact.stats;
  const impactTabs = stats.map((s, i) => `
        <button class="stat" data-cursor="${attr(t.ui.cursor.explore)}" role="tab" id="stat-tab-${i}" aria-controls="stat-panel-${i}" aria-selected="${i === 0}" ${i === 0 ? '' : 'tabindex="-1"'} data-reveal style="--d:${i * 0.12}s">
          <span class="stat__value" dir="ltr"><span data-count="${s.value}">${s.value.toLocaleString('en-US')}</span><sup>+</sup></span>
          <span class="stat__label">${s.label}</span>
          <span class="stat__more">${t.ui.explore}${arrow}</span>
        </button>`).join('');
  const impactPanels = stats.map((s, i) => `
        <div class="stat-panel" role="tabpanel" id="stat-panel-${i}" aria-labelledby="stat-tab-${i}" ${i === 0 ? '' : 'hidden'}>
          <p class="stat-panel__for"><span dir="ltr">${s.value.toLocaleString('en-US')}+</span> ${s.label}</p>
          <div><h4>${t.impact.labels.nature}</h4><p>${s.nature}</p></div>
          <div><h4>${t.impact.labels.value}</h4><p>${s.valueText}</p></div>
          <div class="stat-panel__note"><h4>${t.impact.labels.note}</h4><p>${s.note}</p></div>
        </div>`).join('');

  const paths = t.paths.items.map((x, i) => `<div class="help__panel path" role="tabpanel" id="path-panel-${i}" aria-labelledby="path-tab-${i}"${i === 0 ? '' : ' hidden'}>
          <div>${x.who ? `<p class="path__who">${x.who}</p>` : ''}<h3>${x.listTitle}</h3><ul>${x.points.map((pt) => `<li>${check}<span>${pt}</span></li>`).join('')}</ul></div>
          <aside><p class="path__start-title">${x.startTitle}</p><p class="path__start">${x.start}</p>${book(x.msg, 'btn help__wa')}</aside>
        </div>`).join('');

  const xp = t.experience.items.map((x, i) => `
      <li class="xp" data-reveal>
        <div class="xp__meta"><p class="xp__date">${x.date.split(' · ').map((part, k) => k === 0 ? `<bdi dir="ltr">${part}</bdi>` : part).join(' · ')}</p><p class="xp__org">${x.org}</p></div>
        <div class="xp__body">
          <h3 class="xp__role">${x.role}</h3>
          ${x.groups.map((g) => `${g.title ? `<h4 class="xp__group">${g.title}</h4>` : ''}<ul class="xp__points">${g.points.map((pt) => `<li>${pt}</li>`).join('')}</ul>`).join('')}
          ${x.tools ? `<p class="xp__tools">${x.tools}</p>` : ''}
          ${x.photos ? `<div class="xp__photos">${x.photos.map((p) => photo(p, 'xp__photo')).join('')}</div>` : ''}
        </div>
      </li>`).join('');

  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(t.meta.title)}</title>
<meta name="description" content="${attr(t.meta.description)}">
<meta name="author" content="${attr(t.ui.name)}">
${site.draft ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
${site.googleSiteVerification ? `<meta name="google-site-verification" content="${attr(site.googleSiteVerification)}">` : ''}
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="ar" href="${SITE_URL}/">
<link rel="alternate" hreflang="en" href="${SITE_URL}/en/">
<link rel="alternate" hreflang="x-default" href="${SITE_URL}/">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="${attr(t.ui.name)}">
<meta property="og:title" content="${attr(t.meta.title)}">
<meta property="og:description" content="${attr(t.meta.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}/assets/og-${lang}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${lang === 'ar' ? 'ar_SA' : 'en_US'}">
<meta property="og:locale:alternate" content="${lang === 'ar' ? 'en_US' : 'ar_SA'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f1915">
<meta name="color-scheme" content="only light">
<meta name="darkreader-lock">
<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${base}fonts/${lang === 'ar' ? 'amiri-arabic-700-normal' : 'fraunces-latin-wght-normal'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}fonts/${lang === 'ar' ? 'ibm-plex-sans-arabic-arabic-400-normal' : 'ibm-plex-sans-latin-400-normal'}.woff2" as="font" type="font/woff2" crossorigin>
${portrait ? `<link rel="preload" href="${base}assets/${portrait}" as="image" fetchpriority="high">` : ''}
<script>(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('theme')==='dark')d.dataset.theme='dark';if(sessionStorage.getItem('intro')||matchMedia('(prefers-reduced-motion: reduce), (max-width: 52rem)').matches)d.classList.add('no-intro');sessionStorage.setItem('intro','1')}catch(e){d.classList.add('no-intro')}})()</script>
<link rel="stylesheet" href="${base}assets/styles.${hash(css)}.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<a class="skip" href="#paths">${t.ui.skip}</a>
<div class="intro" aria-hidden="true"><svg viewBox="0 0 48 48"><path class="intro__arch" d="M10 43V22a14 14 0 0 1 28 0v21" pathLength="1"/><g class="intro__rays"><path d="M24 23.5v-3.2"/><path d="M18.2 27l-2.2-2.2"/><path d="M29.8 27l2.2-2.2"/></g><path class="intro__sun" d="M18.6 34a5.4 5.4 0 0 1 10.8 0z"/><path class="intro__line" d="M15 34h18" pathLength="1"/></svg><p>${t.ui.name}</p></div>
<div class="cursor" aria-hidden="true"><span></span></div>
<div class="progress" aria-hidden="true"><i></i></div>

<header class="header" data-header>
  <a class="brand" href="#home" aria-label="${attr(t.ui.name)}">${logo}<span class="brand__name">${t.ui.name}</span></a>
  <nav class="header__nav" aria-label="${attr(t.ui.menu)}">${['paths', 'why', 'impact', 'journey', 'experience'].map((id) => `<a href="#${id}" data-nav="${id}">${t.nav[id]}</a>`).join('')}</nav>
  <div class="header__actions">
    <a class="header__cta" href="#contact">${t.nav.contact}</a>
    <button class="theme" data-theme-toggle aria-label="${attr(t.ui.themeLabel)}" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><mask id="moon-${lang}"><rect width="24" height="24" fill="#fff"/><circle class="theme__bite" cx="30" cy="2" r="7.5" fill="#000"/></mask><circle class="theme__disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#moon-${lang})"/><g class="theme__rays" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g></svg></button>
    <a class="lang" href="${lang === 'ar' ? 'en/' : '../'}" hreflang="${other}" lang="${other}">${t.ui.switchLabel}</a>
    <button class="menu-btn" data-menu-toggle aria-expanded="false" aria-controls="menu"><span data-menu-label data-open="${attr(t.ui.menu)}" data-close="${attr(t.ui.close)}">${t.ui.menu}</span><i aria-hidden="true"></i></button>
  </div>
</header>

<nav class="menu" id="menu" aria-label="${attr(t.ui.menu)}" hidden>
  <ol class="menu__list">${navItems}</ol>
  <p class="menu__foot" dir="ltr">${t.footer.tagline}</p>
</nav>

<div class="chapter" aria-hidden="true" data-chapter></div>

<main>
  <section class="hero" id="home" data-section="${t.nav.home}">
    <div class="wrap hero__grid">
      <div class="hero__text">
        <p class="eyebrow hero__in" style="--d:.1s">${t.hero.eyebrow}</p>
        <h1 class="hero__headline hero__in" style="--d:.25s">${t.hero.headline}</h1>
        <p class="hero__sub hero__in" style="--d:.45s">${t.hero.sub}</p>
        <div class="hero__cta hero__in" style="--d:.6s">${book(t.ui.bookMsg)}${cvMenu()}</div>
      </div>
      <figure class="portrait hero__in" style="--d:.35s" data-lens data-cursor="${attr(t.ui.cursor.move)}">${portraitHtml}${portrait ? `<img class="portrait__color" src="${base}assets/${portrait}" alt="" width="900" height="1200" aria-hidden="true">` : ''}</figure>
    </div>
    <ul class="proof wrap">${t.hero.proof.map((p) => `<li>${p}</li>`).join('')}</ul>
  </section>

  <section class="paths" id="paths" data-section="${t.nav.paths}">
    <div class="wrap">
      <header class="section-head"><h2 class="h2" data-reveal>${t.paths.title}</h2></header>
      <div class="help__box" data-tabs data-reveal>
        <div class="help__tabs" role="tablist" aria-label="${attr(t.paths.title)}">${t.paths.items.map((x, i) => `<button role="tab" id="path-tab-${i}" aria-controls="path-panel-${i}" aria-selected="${i === 0}"${i === 0 ? '' : ' tabindex="-1"'}>${x.tab}</button>`).join('')}</div>
        ${paths}
      </div>
    </div>
  </section>

  <section class="philosophy how" id="how" data-section="${t.nav.how}">
    <div class="wrap">
      <h2 class="h2" data-reveal>${t.how.title}</h2>
      <ol class="principles">${t.how.steps.map((p, i) => `<li data-reveal style="--d:${i * 0.06}s"><span class="num">${pad(i + 1)}</span><h3>${p.title}</h3><p>${p.text}</p></li>`).join('')}</ol>
    </div>
  </section>

  ${storyBlock(t.story)}

  <section class="about why" id="why" data-section="${t.nav.why}">
    <div class="wrap about__grid">
      <header>
        <p class="kicker" data-reveal>${t.why.kicker}</p>
        <h2 class="h2" data-reveal>${t.why.title}</h2>
        <figure class="about__photo" data-reveal data-cursor="${attr(t.ui.cursor.light)}" tabindex="0"><img src="${base}photos/flag.webp" alt="${attr(t.why.photoAlt)}" width="933" height="1400" loading="lazy" decoding="async"></figure>
      </header>
      <div class="about__body">
        <p class="lead" data-reveal>${t.why.lead}</p>
        <ul class="why__list">${t.why.points.map((p, i) => `<li data-reveal style="--d:${i * 0.08}s"><span class="num">${pad(i + 1)}</span><h3>${p.label}</h3><p>${p.text}</p></li>`).join('')}</ul>
      </div>
    </div>
  </section>

  <section class="impact" id="impact" data-section="${t.nav.impact}">
    <div class="wrap">
      <header class="section-head">
        <p class="kicker" data-reveal>${t.impact.kicker}</p>
        <h2 class="h2" data-reveal>${t.impact.title}</h2>
        <p class="section-intro" data-reveal>${t.impact.intro}</p>
      </header>
      <div class="stats stats--two" role="tablist" aria-label="${attr(t.nav.impact)}">${impactTabs}</div>
      <div class="stat-panels" data-reveal>${impactPanels}</div>
      <h3 class="kicker achievements__title" data-reveal>${t.impact.achievementsTitle}</h3>
      <ol class="achievements">${t.impact.achievements.map((x, i) => `<li data-reveal style="--d:${(i % 3) * 0.08}s"><span class="num">${pad(i + 1)}</span><h4>${x.title}</h4><p>${x.text}</p></li>`).join('')}</ol>
    </div>
    ${mapBlock(t.map, base)}
  </section>

  <section class="journey" id="journey" data-section="${t.nav.journey}">
    <div class="wrap">
      <header class="section-head">
        <p class="kicker" data-reveal>${t.journey.kicker}</p>
        <h2 class="h2 h2--wide" data-reveal>${t.journey.title}</h2>
      </header>
    </div>
    <div class="journey__pin wrap" data-journey>
      <div class="journey__sticky">
        <div class="journey__track">${acts}</div>
        <div class="journey__bar"><i aria-hidden="true"></i><div class="journey__jump">${t.journey.acts.map((x, i) => `<button type="button" data-jump="${i}">${x.label}</button>`).join('')}<button type="button" class="journey__skip" data-jump="end">${t.ui.journeySkip}${arrow}</button></div></div>
      </div>
    </div>
  </section>

  <section class="experience" id="experience" data-section="${t.nav.experience}">
    <div class="wrap">
      <header class="section-head"><h2 class="h2" data-reveal>${t.experience.title}</h2></header>
      <ol class="xp__list">${xp}</ol>
    </div>
  </section>

  <section class="credentials" id="credentials" data-section="${t.nav.credentials}">
    <div class="wrap">
      <header class="section-head"><h2 class="h2" data-reveal>${t.credentials.title}</h2></header>
      <ul class="cred__list">${t.credentials.items.map((c, i) => `<li data-reveal style="--d:${(i % 2) * 0.06}s">${check}<span>${c}</span></li>`).join('')}</ul>
    </div>
  </section>

  <section class="disc disc--dark" id="ai" data-section="${t.nav.ai}">
    <div class="wrap disc__grid">
      <header class="disc__head">
        <h2 class="disc__title" data-reveal>${t.ai.title}</h2>
        <canvas class="particles" data-particles data-cursor="${attr(t.ui.cursor.scatter)}" width="440" height="440" aria-hidden="true"></canvas>
      </header>
      <div class="disc__body">
        <p class="disc__lead" data-reveal>${t.ai.lead}</p>
        <ul class="disc__points">${t.ai.points.map((p, k) => `<li data-reveal style="--d:${k * 0.06}s">${p}</li>`).join('')}</ul>
      </div>
    </div>
  </section>

  <section class="beyond" id="beyond" data-section="${t.nav.beyond}">
    <div class="wrap">
      <header class="section-head">
        <p class="kicker" data-reveal>${t.beyond.kicker}</p>
        <h2 class="h2" data-reveal>${t.beyond.title}</h2>
      </header>
      <ul class="beyond__grid">${t.beyond.items.map((b, i) => `<li data-reveal style="--d:${i * 0.1}s"><span class="num">${pad(i + 1)}</span><h3>${b.title}</h3><p>${b.text}</p></li>`).join('')}</ul>
      ${t.beyond.gallery ? `<ul class="gallery" data-reveal>${t.beyond.gallery.map((g) => `<li><figure><img src="${base}photos/${g.src}.webp" alt="${attr(g.caption)}" width="825" height="1100" loading="lazy" decoding="async"><figcaption>${g.caption}</figcaption></figure></li>`).join('')}</ul>` : ''}
    </div>
  </section>

  <section class="philosophy ambition" id="ambition" data-section="${t.nav.ambition}">
    <div class="wrap">
      <h2 class="kicker" data-reveal>${t.ambition.title}</h2>
      <div class="philosophy__row">
        <svg class="lamp" data-lamp viewBox="0 0 420 290" role="img" aria-label="${attr(t.ambition.lampLabel)}">
          <defs><radialGradient id="lamp-glow-${lang}"><stop offset="0" stop-color="#d0b182" stop-opacity=".75"/><stop offset=".5" stop-color="#d0b182" stop-opacity=".22"/><stop offset="1" stop-color="#d0b182" stop-opacity="0"/></radialGradient></defs>
          <circle class="lamp__glow" cx="222" cy="176" r="150" fill="url(#lamp-glow-${lang})"/>
          <path class="lamp__ground" d="M30 262h360"/>
          <g class="lamp__sit"><path d="M118 252L166 218L190 260"/><g class="lamp__torso"><path d="M118 252L116 178"/><path d="M116 196L146 222L166 222"/><circle cx="118" cy="154" r="17"/></g></g>
          <g class="lamp__stand"><path d="M300 260L296 176L318 260"/><path d="M296 176L290 104"/><circle cx="288" cy="78" r="17"/><path d="M291 116L256 132L224 136"/><path d="M293 118L310 150L306 176"/></g>
          <g class="lamp__lantern"><path d="M224 136v12"/><path d="M214 152a10 6 0 0 1 20 0"/><rect x="210" y="152" width="28" height="40" rx="6"/><path d="M208 194h32"/><circle class="lamp__flame" cx="224" cy="174" r="6"/></g>
        </svg>
        <p class="ambition__text" data-fill>${t.ambition.text}</p>
      </div>
    </div>
  </section>

  <section class="motto" aria-label="${attr(t.motto.motto)}">
    <div class="motto__rows" aria-hidden="true">
      <div class="motto__track">${Array.from({ length: 8 }, (_, i) => `<span class="motto__main${i % 2 ? ' is-solid' : ''}" dir="ltr">${t.motto.motto}</span><svg class="motto__sun" viewBox="0 0 48 48" aria-hidden="true"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M24 23.5v-5"/><path d="M17 27l-3.4-3.4"/><path d="M31 27l3.4-3.4"/><path d="M12 35h24"/></g><path d="M17 35a7 7 0 0 1 14 0z" fill="currentColor"/></svg>`).join('')}</div>
      <div class="motto__track motto__track--back">${[0, 1, 2, 3].map(() => t.motto.phrases.map((ph) => `<span class="motto__phrase" dir="${t.dir}">${ph}</span><i></i>`).join('')).join('')}</div>
    </div>
    <ul class="sr-only">${t.motto.phrases.map((ph) => `<li>${ph}</li>`).join('')}</ul>
    <p class="motto__sub wrap" data-reveal>${t.motto.mottoSub}</p>
  </section>

  <section class="contact" id="contact" data-section="${t.nav.contact}">
    <div class="contact__sun" aria-hidden="true" data-reveal><i></i></div>
    <div class="wrap contact__grid">
      <div>
        <h2 class="h2 contact__title" data-reveal>${t.contact.title}</h2>
        <p class="contact__lead" data-reveal>${t.contact.lead}</p>
        <a class="btn contact__primary" data-reveal data-cursor="${attr(t.ui.cursor.contact)}" href="${wa(t.ui.bookMsg)}" target="_blank" rel="noopener">${t.ui.waContact}${arrow}</a>
      </div>
      <div class="contact__channels" data-reveal>
        <a class="channel" data-cursor="${attr(t.ui.cursor.open)}" href="mailto:${site.contact.email}"><span class="channel__label">${t.ui.email}</span><span class="channel__value" dir="ltr">${site.contact.email}</span>${arrow}</a>
        <a class="channel" data-cursor="${attr(t.ui.cursor.open)}" href="${site.contact.linkedin}" target="_blank" rel="noopener me"><span class="channel__label">${t.ui.linkedin}</span><span class="channel__value" dir="ltr">${site.contact.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>${arrow}</a>
        ${cvs.map((c) => `<a class="channel channel--cv" data-cursor="${attr(t.ui.cursor.download)}" href="${base}cv/${c.file}" download><span class="channel__label">${t.ui.cv}</span><span class="channel__value channel__value--text">${c[lang]} · PDF</span>${arrow}</a>`).join('')}
        <p class="contact__disclaimer">${t.contact.disclaimer}</p>
      </div>
    </div>
  </section>
</main>

<footer class="footer">
  <div class="wrap footer__grid">
    <p class="footer__name">${t.ui.name}</p>
    <p dir="ltr">${t.footer.tagline}</p>
    <p>© <span dir="ltr">${new Date().getFullYear()}</span> ${t.ui.name}. ${t.footer.rights}</p>
    <a href="#home">${t.ui.backToTop} ↑</a>
  </div>
</footer>
<script src="${base}assets/main.${hash(js)}.js" defer></script>
</body>
</html>
`;
}

function notFound() {
  const a = langs.ar, e = langs.en;
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 — ${a.ui.name}</title><meta name="robots" content="noindex"><link rel="stylesheet" href="${BASE_PATH}assets/styles.${hash(css)}.css"></head><body class="nf"><main><p class="nf__code">404</p><h1>${a.ui.notFoundTitle}</h1><p lang="en" dir="ltr">${e.ui.notFoundTitle}</p><p><a class="btn btn--light" href="${BASE_PATH}">${a.ui.notFoundCta}</a> <a class="btn btn--ghost" href="${BASE_PATH}en/" lang="en">${e.ui.notFoundCta}</a></p></main></body></html>`;
}

// ---------- write ----------
rmSync(new URL('./dist', import.meta.url), { recursive: true, force: true });
mkdirSync(new URL('./dist', import.meta.url), { recursive: true });
cpSync(new URL('./public', import.meta.url), new URL('./dist', import.meta.url), { recursive: true });
out(`assets/styles.${hash(css)}.css`, css);
out(`assets/main.${hash(js)}.js`, js);
out('index.html', page('ar'));
out('en/index.html', page('en'));
out('404.html', notFound());
const today = new Date().toISOString().slice(0, 10);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['ar', 'en'].map((l) => `  <url><loc>${SITE_URL}${pathOf[l]}</loc><lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="ar" href="${SITE_URL}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/"/></url>`).join('\n')}
</urlset>
`);
out('robots.txt', `User-agent: *\n${site.draft ? 'Disallow: /' : 'Allow: /'}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
out('.nojekyll', '');
if (site.customDomain) out('CNAME', site.customDomain + '\n');

const warn = [];
if (site.draft) warn.push('draft=true → الموقع محجوب عن محركات البحث (noindex)');
if (SITE_URL.includes('example.com')) warn.push('url ما زال example.com — حدّثه في content/site.json');
if (!portrait) warn.push('لا توجد صورة: ضع public/assets/portrait.jpg (نسبة 3:4)');
const missingCvs = (site.cvs || []).filter((c) => !has('./public/cv/' + c.file));
for (const c of missingCvs) warn.push(`ملف السيرة غير موجود: public/cv/${c.file}`);
if (missingCvs.length && !process.env.PREVIEW) {
  console.error('✗ لن يُبنى الموقع للنشر وملفات السيرة ناقصة. للمعاينة فقط: PREVIEW=1 node build.mjs');
  process.exit(1);
}
console.log('✓ built dist/' + (warn.length ? '\n! ' + warn.join('\n! ') : ''));

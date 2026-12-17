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

const css = read('./src/styles.css');
const js = read('./src/main.js');
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);

const portrait = ['webp', 'jpg', 'jpeg', 'png'].map((e) => `portrait.${e}`).find((f) => has('./public/assets/' + f));
const cvFile = has('./public/cv') ? readdirSync(new URL('./public/cv', import.meta.url)).find((f) => f.endsWith('.pdf')) : null;

const strip = (s) => s.replace(/<[^>]+>/g, '');
const attr = (s) => strip(String(s)).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');
const SECTION_IDS = ['home', 'about', 'journey', 'impact', 'help', 'psychology', 'education', 'partnerships', 'business', 'ai', 'beyond', 'philosophy', 'contact'];

const logo = `<svg class="logo" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M10 43V22a14 14 0 0 1 28 0v21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><g class="logo__rays" stroke-width="1.7" stroke-linecap="round"><path d="M24 23.5v-3.2"/><path d="M18.2 27l-2.2-2.2"/><path d="M29.8 27l2.2-2.2"/></g><path class="logo__sun" d="M18.6 34a5.4 5.4 0 0 1 10.8 0z"/><path d="M15 34h18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const arrow = `<svg class="arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;

function channels(t) {
  const c = site.contact;
  const defs = [
    ['email', c.email && `mailto:${c.email}`, c.email],
    ['linkedin', c.linkedin, c.linkedin && c.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')],
    ['whatsapp', c.whatsapp && `https://wa.me/${c.whatsapp.replace(/\D/g, '')}`, c.whatsapp],
    ['x', c.x, c.x && c.x.replace(/^https?:\/\/(www\.)?/, '')],
  ];
  return defs.map(([key, href, text]) => {
    const label = t.contact.channels[key];
    if (href) return `<a class="channel" data-cursor="${attr(t.ui.cursor.open)}" href="${attr(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener me"' : ''}><span class="channel__label">${label}</span><span class="channel__value" dir="ltr">${text}</span>${arrow}</a>`;
    if (site.draft) return `<div class="channel is-pending"><span class="channel__label">${label}</span><span class="channel__value">${t.ui.soon}</span></div>`;
    return '';
  }).join('');
}

function page(lang) {
  const t = langs[lang];
  const other = lang === 'ar' ? 'en' : 'ar';
  const base = lang === 'ar' ? '' : '../';
  const canonical = SITE_URL + pathOf[lang];
  const sameAs = [site.contact.linkedin, site.contact.x].filter(Boolean);
  const ld = {
    '@context': 'https://schema.org', '@type': 'ProfilePage', inLanguage: lang, url: canonical,
    mainEntity: {
      '@type': 'Person', name: t.ui.name, alternateName: langs[other].ui.name, url: SITE_URL + '/',
      jobTitle: t.meta.jobTitle, description: t.meta.description, knowsAbout: t.meta.knowsAbout,
      ...(portrait ? { image: `${SITE_URL}/assets/${portrait}` } : {}), ...(sameAs.length ? { sameAs } : {}),
    },
  };
  const cvFiles = { business: 'Adeeb-Altheyab-CV-Business.pdf', psychology: 'Adeeb-Altheyab-CV-Psychology.pdf' };
  const cvBtn = () => Object.entries(cvFiles).filter(([, f]) => has('./public/cv/' + f))
    .map(([k, f]) => `<a class="channel channel--cv" data-cursor="${attr(t.ui.cursor.download)}" href="${base}cv/${f}" download><span class="channel__label">PDF</span><span class="channel__value channel__value--text">${t.contact.cvs[k]}</span>${arrow}</a>`).join('');

  const navItems = SECTION_IDS.map((id, i) => `<li><a href="#${id}"><span class="num">${pad(i + 1)}</span><span>${t.nav[id]}</span></a></li>`).join('');

  const portraitHtml = portrait
    ? `<img src="${base}assets/${portrait}" alt="${attr(t.ui.portraitAlt)}" width="900" height="1200" fetchpriority="high" decoding="async">`
    : `<div class="portrait__placeholder" role="img" aria-label="${attr(t.ui.portraitPlaceholder)}"><span class="portrait__mono">${t.ui.monogram}</span>${site.draft ? `<span class="portrait__note">${t.ui.portraitPlaceholder} · ${t.ui.soon}</span>` : ''}</div>`;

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

  const disciplines = t.disciplines.map((d, i) => `
    <section class="disc ${d.id === 'ai' ? 'disc--dark' : ''}" id="${d.id}" data-section="${t.nav[d.id]}">
      <div class="wrap disc__grid">
        <header class="disc__head">
          <span class="disc__num" data-reveal>${pad(i + 1)}</span>
          <h2 class="disc__title" data-reveal>${d.title}</h2>
          ${d.photo ? `<figure class="disc__photo" data-reveal><img src="${base}photos/${d.photo.src}.webp" alt="${attr(d.photo.caption)}" width="${d.photo.w}" height="${d.photo.h}" loading="lazy" decoding="async"><figcaption>${d.photo.caption}</figcaption></figure>` : ''}
        </header>
        <div class="disc__body">
          <p class="disc__lead" data-reveal>${d.lead}</p>
          <ul class="disc__points">${d.points.map((p, k) => `<li data-reveal style="--d:${k * 0.06}s">${p}</li>`).join('')}</ul>
          ${d.visited ? `<p class="reach__label" data-reveal>${d.visitedTitle}</p><ul class="places" data-reveal>${d.visited.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}
          ${d.note ? `<p class="disc__note" data-reveal>${d.note}</p>` : ''}
        </div>
      </div>
      ${d.map ? mapBlock(d.map, base) : ''}
    </section>`).join('');

  const roles = t.hero.roles.map((r) => `<span>${r}</span>`).join('');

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
<meta property="og:image" content="${SITE_URL}/assets/og-${lang}.png">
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
<script>(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('theme')==='dark')d.dataset.theme='dark';if(sessionStorage.getItem('intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('no-intro');sessionStorage.setItem('intro','1')}catch(e){d.classList.add('no-intro')}})()</script>
<link rel="stylesheet" href="${base}assets/styles.${hash(css)}.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<a class="skip" href="#about">${t.ui.skip}</a>
<div class="intro" aria-hidden="true"><svg viewBox="0 0 48 48"><path class="intro__arch" d="M10 43V22a14 14 0 0 1 28 0v21" pathLength="1"/><g class="intro__rays"><path d="M24 23.5v-3.2"/><path d="M18.2 27l-2.2-2.2"/><path d="M29.8 27l2.2-2.2"/></g><path class="intro__sun" d="M18.6 34a5.4 5.4 0 0 1 10.8 0z"/><path class="intro__line" d="M15 34h18" pathLength="1"/></svg><p>${t.philosophy.motto}</p></div>
<div class="cursor" aria-hidden="true"><span></span></div>
<div class="progress" aria-hidden="true"><i></i></div>

<header class="header" data-header>
  <a class="brand" href="#home" aria-label="${attr(t.ui.name)}">${logo}<span class="brand__name">${t.ui.name}</span></a>
  <nav class="header__nav" aria-label="${attr(t.ui.menu)}">${['about', 'journey', 'impact', 'help', 'philosophy'].map((id) => `<a href="#${id}" data-nav="${id}">${t.nav[id]}</a>`).join('')}</nav>
  <div class="header__actions">
    <a class="header__cta" href="#contact">${t.nav.contact}</a>
    <button class="theme" data-theme-toggle aria-label="${attr(t.ui.themeLabel)}" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><mask id="moon-${lang}"><rect width="24" height="24" fill="#fff"/><circle class="theme__bite" cx="30" cy="2" r="7.5" fill="#000"/></mask><circle class="theme__disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#moon-${lang})"/><g class="theme__rays" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g></svg></button>
    <a class="lang" href="${lang === 'ar' ? 'en/' : '../'}" hreflang="${other}" lang="${other}">${t.ui.switchLabel}</a>
    <button class="menu-btn" data-menu-toggle aria-expanded="false" aria-controls="menu"><span data-menu-label data-open="${attr(t.ui.menu)}" data-close="${attr(t.ui.close)}">${t.ui.menu}</span><i aria-hidden="true"></i></button>
  </div>
</header>

<nav class="menu" id="menu" aria-label="${attr(t.ui.menu)}" hidden>
  <ol class="menu__list">${navItems}</ol>
  <p class="menu__foot">${t.footer.tagline}</p>
</nav>

<div class="chapter" aria-hidden="true" data-chapter></div>

<main>
  <section class="hero" id="home" data-section="${t.nav.home}">
    <div class="wrap hero__grid">
      <div class="hero__text">
        <p class="eyebrow hero__in" style="--d:.1s">${t.hero.eyebrow}</p>
        <h1 class="hero__headline hero__in" style="--d:.25s">${t.hero.headline}</h1>
        <p class="hero__sub hero__in" style="--d:.45s">${t.hero.sub}</p>
        <div class="hero__cta hero__in" style="--d:.6s">
          <a class="btn btn--light" href="#journey">${t.hero.cta}${arrow}</a>
          <a class="btn btn--ghost" data-cursor="${attr(t.ui.cursor.contact)}" href="#contact">${t.hero.cta2}</a>
        </div>
      </div>
      <figure class="portrait hero__in" style="--d:.35s" data-lens data-cursor="${attr(t.ui.cursor.move)}">${portraitHtml}${portrait ? `<img class="portrait__color" src="${base}assets/${portrait}" alt="" width="900" height="1200" aria-hidden="true">` : ''}</figure>
    </div>
    <div class="marquee" aria-hidden="true"><div class="marquee__track">${roles}${roles}${roles}${roles}</div></div>
    <ul class="sr-only">${t.hero.roles.map((r) => `<li>${r}</li>`).join('')}</ul>
  </section>

  <section class="about" id="about" data-section="${t.nav.about}">
    <div class="wrap about__grid">
      <header>
        <p class="kicker" data-reveal>${t.about.kicker}</p>
        <h2 class="h2" data-reveal>${t.about.title}</h2>
        ${t.about.photo ? `<figure class="about__photo" data-reveal><img src="${base}photos/${t.about.photo.src}.webp" alt="${attr(t.about.photo.alt)}" width="933" height="1400" loading="lazy" decoding="async"></figure>` : ''}
      </header>
      <div class="about__body">
        ${t.about.paragraphs.map((p, i) => `<p ${i === 0 ? 'class="lead"' : ''} data-reveal>${p}</p>`).join('')}
      </div>
    </div>
    <div class="wrap">
      <ul class="pillars">${t.about.pillars.map((p, i) => `<li data-reveal style="--d:${i * 0.08}s"><span class="num">${pad(i + 1)}</span><h3>${p.title}</h3><p>${p.text}</p></li>`).join('')}</ul>
    </div>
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
        <div class="journey__bar" aria-hidden="true"><i></i><span>${t.ui.journeyHint}${arrow}</span></div>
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
      <div class="stats" role="tablist" aria-label="${attr(t.nav.impact)}">${impactTabs}</div>
      <div class="stat-panels" data-reveal>${impactPanels}</div>
      <h3 class="kicker achievements__title" data-reveal>${t.impact.achievementsTitle}</h3>
      <ol class="achievements">${t.impact.achievements.map((x, i) => `<li data-reveal style="--d:${(i % 3) * 0.08}s"><span class="num">${pad(i + 1)}</span><h4>${x.title}</h4><p>${x.text}</p></li>`).join('')}</ol>
    </div>
  </section>

  <section class="help" id="help" data-section="${t.nav.help}">
    <div class="wrap">
      <header class="section-head">
        <p class="kicker" data-reveal>${t.help.kicker}</p>
        <h2 class="h2" data-reveal>${t.help.title}</h2>
        <p class="section-intro" data-reveal>${t.help.intro}</p>
      </header>
      <ul class="help__grid">${t.help.items.map((x, i) => `<li data-reveal style="--d:${i * 0.08}s"><p class="help__who">${x.who}</p><h3>${x.title}</h3><ul>${x.points.map((pt) => `<li>${pt}</li>`).join('')}</ul><a class="help__cta" data-cursor="${attr(t.ui.cursor.contact)}" href="#contact">${t.help.cta}${arrow}</a></li>`).join('')}</ul>
    </div>
  </section>

  ${disciplines}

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

  <section class="philosophy" id="philosophy" data-section="${t.nav.philosophy}">
    <div class="wrap">
      <p class="kicker" data-reveal>${t.philosophy.kicker}</p>
      <h2 class="philosophy__statement" data-fill>${t.philosophy.statement}</h2>
      <p class="philosophy__mission" data-reveal>${t.philosophy.mission}</p>
      <h3 class="kicker philosophy__sub" data-reveal>${t.philosophy.principlesTitle}</h3>
      <ol class="principles">${t.philosophy.principles.map((p, i) => `<li data-reveal style="--d:${i * 0.06}s"><span class="num">${pad(i + 1)}</span><h4>${p.title}</h4><p>${p.text}</p></li>`).join('')}</ol>
    </div>
  </section>

  <section class="motto" aria-label="${attr(t.philosophy.motto)}">
    <div class="motto__track" aria-hidden="true"><span>${t.philosophy.motto}</span><span>${t.philosophy.motto}</span><span>${t.philosophy.motto}</span><span>${t.philosophy.motto}</span></div>
    <p class="motto__sub wrap" data-reveal>${t.philosophy.mottoSub}</p>
  </section>

  <section class="contact" id="contact" data-section="${t.nav.contact}">
    <div class="wrap contact__grid">
      <div>
        <p class="kicker" data-reveal>${t.contact.kicker}</p>
        <h2 class="h2 contact__title" data-reveal>${t.contact.title}</h2>
        <p class="contact__lead" data-reveal>${t.contact.lead}</p>
        <ul class="tags" data-reveal>${t.contact.audiences.map((a) => `<li>${a}</li>`).join('')}</ul>
      </div>
      <div class="contact__channels" data-reveal>
        ${channels(t)}
        ${cvBtn()}
        <p class="contact__disclaimer">${t.contact.disclaimer}</p>
      </div>
    </div>
  </section>
</main>

<footer class="footer">
  <div class="wrap footer__grid">
    <p class="footer__name">${t.ui.name}</p>
    <p>${t.footer.tagline}</p>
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
for (const [k, v] of Object.entries(site.contact)) if (!v) warn.push(`contact.${k} فارغ`);
console.log('✓ built dist/' + (warn.length ? '\n! ' + warn.join('\n! ') : ''));

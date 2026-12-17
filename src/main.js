(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---- Reveal on scroll
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('[data-reveal]').forEach((el) => io.observe(el));
  requestAnimationFrame(() => document.documentElement.classList.add('is-ready'));

  // ---- Animated counters
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const cio = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      cio.unobserve(e.target);
      const el = e.target, end = +el.dataset.count;
      if (reduce) { el.textContent = fmt(end); continue; }
      const t0 = performance.now(), dur = 1800;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = fmt(end * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => { if (!reduce) el.textContent = '0'; cio.observe(el); });

  // ---- Impact tabs
  const tabs = $$('.stat[role="tab"]');
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const rtl = document.documentElement.dir === 'rtl';
      const next = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === 'ArrowDown';
      const prev = e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || e.key === 'ArrowUp';
      if (!next && !prev) return;
      e.preventDefault();
      select(tabs[(i + (next ? 1 : -1) + tabs.length) % tabs.length], true);
    });
  });

  // ---- Menu
  const menu = $('#menu'), toggle = $('[data-menu-toggle]'), label = $('[data-menu-label]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', open);
    label.textContent = open ? label.dataset.close : label.dataset.open;
    document.documentElement.classList.toggle('menu-open', open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); }
    else { menu.classList.remove('is-open'); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 450); }
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); } });

  // ---- Scroll-driven: progress bar, header, timeline lines, chapter label
  const bar = $('.progress i'), header = $('[data-header]'), chapter = $('[data-chapter]');
  const acts = $$('[data-act]').map((a) => ({ list: $('.act__list', a), fill: $('.act__line i', a), items: $$('.ms', a) }));
  const sections = $$('[data-section]');
  let lastY = scrollY, ticking = false;

  const update = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    bar.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - vh))})`;
    header.classList.toggle('is-solid', y > vh * 0.7);
    header.classList.toggle('is-hidden', y > vh && y > lastY + 4 && !document.documentElement.classList.contains('menu-open'));
    if (y < lastY - 4 || y < vh) header.classList.remove('is-hidden');
    lastY = y;

    for (const a of acts) {
      const r = a.list.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (vh * 0.6 - r.top) / r.height));
      a.fill.style.transform = `scaleY(${p})`;
      const edge = r.top + r.height * p;
      a.items.forEach((m) => m.classList.toggle('is-passed', m.getBoundingClientRect().top + 14 < edge));
    }

    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= vh * 0.5) current = s;
    const idx = String(sections.indexOf(current) + 1).padStart(2, '0');
    const text = `${idx} — ${current.dataset.section}`;
    if (chapter.textContent !== text) chapter.textContent = text;
    chapter.classList.toggle('is-visible', y > vh * 0.6 && y + vh < document.documentElement.scrollHeight - 160);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();

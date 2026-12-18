(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Phones get the content immediately: word-by-word and scroll-lit text only on wide screens
  const wide = matchMedia('(min-width: 52rem)').matches;

  // ---- Split headings into words so they can rise in one by one
  const split = (el) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = part; frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    const words = $$('.w', el);
    words.forEach((w, i) => w.style.setProperty('--i', i));
    return words;
  };
  if (!reduce && wide) $$('.hero__headline, .h2').forEach((el) => { split(el); el.classList.add('split'); });
  const fillEl = $('[data-fill]');
  const fillWords = fillEl ? (reduce || !wide ? [] : split(fillEl)) : [];
  if (fillWords.length) fillEl.classList.add('fill');

  // ---- Hero: light that follows the pointer, portrait drifting against it
  const hero = $('.hero');
  if (hero && fine && !reduce) {
    const glow = document.createElement('div'); glow.className = 'hero__glow'; glow.setAttribute('aria-hidden', 'true'); hero.prepend(glow);
    const portraitEl = $('.portrait', hero);
    let tx = 0.7, ty = 0.4, x = tx, y = ty, raf = 0;
    const step = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      glow.style.setProperty('--x', (x * 100).toFixed(2) + '%'); glow.style.setProperty('--y', (y * 100).toFixed(2) + '%');
      if (portraitEl) portraitEl.style.setProperty('--shift', `${((0.5 - x) * 22).toFixed(1)}px ${((0.5 - y) * 16).toFixed(1)}px`);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height;
      if (!raf) raf = requestAnimationFrame(step);
    });
    step();
  }

  // ---- Portrait lens: black and white until the pointer brings the colour back
  const lens = $('[data-lens]');
  if (lens && $('.portrait__color', lens) && fine && !reduce && CSS.supports('mask-image', 'none')) {
    lens.classList.add('has-lens');
    const at = (e) => { const r = lens.getBoundingClientRect(); lens.style.setProperty('--lx', `${e.clientX - r.left}px`); lens.style.setProperty('--ly', `${e.clientY - r.top}px`); };
    lens.addEventListener('pointerenter', (e) => { at(e); lens.classList.add('is-lit'); });
    lens.addEventListener('pointermove', at);
    lens.addEventListener('pointerleave', () => lens.classList.remove('is-lit', 'is-full'));
    lens.addEventListener('click', () => lens.classList.toggle('is-full'));
    setTimeout(() => { lens.classList.add('is-lit'); setTimeout(() => { if (!lens.matches(':hover')) lens.classList.remove('is-lit'); }, 1400); }, 1900);
  }

  // ---- Magnetic buttons and tilting cards (mouse only)
  if (fine && !reduce) {
    $$('.btn, .header__cta').forEach((b) => {
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 14}px ${((e.clientY - r.top) / r.height - 0.5) * 10}px`; });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
    $$('.pillars li, .beyond__grid li, .reach__grid > li').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg)`; c.classList.add('is-tilting'); c.style.setProperty('--mx', `${(px + 0.5) * 100}%`); c.style.setProperty('--my', `${(py + 0.5) * 100}%`);
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; c.classList.remove('is-tilting'); });
    });
  }

  // ---- Reveal on scroll
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('[data-reveal], .act__label').forEach((el) => io.observe(el));
  const root = document.documentElement;
  const introOn = !root.classList.contains('no-intro') && !reduce;
  setTimeout(() => root.classList.add('is-ready'), introOn ? 1750 : 30);
  if (introOn) setTimeout(() => root.classList.add('no-intro'), 2700);

  // ---- Theme toggle (remembered on this device)
  const themeBtn = $('[data-theme-toggle]');
  if (themeBtn) {
    const sync = () => themeBtn.setAttribute('aria-pressed', root.dataset.theme === 'dark');
    sync();
    themeBtn.addEventListener('click', () => {
      const dark = root.dataset.theme !== 'dark';
      root.classList.add('theme-fade'); setTimeout(() => root.classList.remove('theme-fade'), 700);
      if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
      try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
      sync();
    });
  }

  // ---- Cursor companion: a ring that follows the pointer and names what you can do
  const cur = $('.cursor');
  if (cur && fine && !reduce) {
    const label = $('span', cur);
    let cx = -100, cy = -100, px = cx, py = cy, on = false;
    const loop = () => { px += (cx - px) * 0.2; py += (cy - py) * 0.2; cur.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; requestAnimationFrame(loop); };
    addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; if (!on) { on = true; px = cx; py = cy; cur.classList.add('is-on'); loop(); } }, { passive: true });
    addEventListener('pointerover', (e) => {
      const tagged = e.target.closest('[data-cursor]'), link = e.target.closest('a, button');
      label.textContent = tagged ? tagged.dataset.cursor : '';
      cur.classList.toggle('has-label', !!tagged);
      cur.classList.toggle('is-link', !tagged && !!link);
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    document.addEventListener('pointerenter', () => cur.classList.add('is-on'));
  }

  // ---- Animated counters
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const cio = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      cio.unobserve(e.target);
      const el = e.target, end = +el.dataset.count;
      if (reduce || !wide) { el.textContent = fmt(end); continue; }
      const t0 = performance.now(), dur = 1800;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = fmt(end * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => { if (!reduce && wide) el.textContent = '0'; cio.observe(el); });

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

  // ---- Partnership map: region tabs light up pins and draw arcs from Riyadh
  const map = $('[data-map]');
  if (map) {
    const mtabs = $$('[role="tab"]', map), marks = $$('.map__pin, .map__arcs path', map);
    let auto = !reduce, timer = 0, idx = 0;
    const show = (tab, focus) => {
      idx = mtabs.indexOf(tab);
      mtabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
      marks.forEach((m) => m.classList.toggle('is-on', m.dataset.region === tab.dataset.region));
      if (focus) tab.focus();
    };
    const stop = () => { auto = false; clearInterval(timer); };
    mtabs.forEach((tab, i) => {
      tab.addEventListener('click', () => { stop(); show(tab); });
      tab.addEventListener('keydown', (e) => {
        const rtl = document.documentElement.dir === 'rtl';
        const next = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight'), prev = e.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
        if (!next && !prev) return;
        e.preventDefault(); stop(); show(mtabs[(i + (next ? 1 : -1) + mtabs.length) % mtabs.length], true);
      });
    });
    $$('.map__pin', map).forEach((pin) => pin.addEventListener('click', () => { stop(); show(mtabs.find((t) => t.dataset.region === pin.dataset.region)); }));
    new IntersectionObserver(([en]) => {
      clearInterval(timer);
      if (!en.isIntersecting) return;
      if (!$('.is-on', map)) show(mtabs[idx]);
      if (auto) timer = setInterval(() => show(mtabs[(idx + 1) % mtabs.length]), 3400);
    }, { threshold: 0.35 }).observe(map);
  }

  // ---- Pillars: tap to open a fuller explanation
  $$('.pillar').forEach((b) => b.addEventListener('click', () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true')));

  // ---- AI section: scattered points that assemble into the logo
  const pc = $('[data-particles]');
  if (pc && pc.getContext) {
    const ctx = pc.getContext('2d'), N = fine ? 300 : 190, NS = 'http://www.w3.org/2000/svg';
    const shapes = [['M10 43V22a14 14 0 0 1 28 0v21', 0.54, 0], ['M14 34h20', 0.13, 0], ['M18.6 34a5.4 5.4 0 0 1 10.8 0', 0.13, 1], ['M24 23.5v-4', 0.06, 1], ['M18.2 27l-2.6-2.6', 0.07, 1], ['M29.8 27l2.6-2.6', 0.07, 1]];
    const tmp = document.createElementNS(NS, 'svg'); tmp.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(tmp);
    const dots = [];
    shapes.forEach(([d, share, gold]) => {
      const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); tmp.append(path);
      const len = path.getTotalLength(), n = Math.max(2, Math.round(N * share));
      for (let k = 0; k < n; k++) { const pt = path.getPointAtLength(len * k / (n - 1)); dots.push({ tx: (pt.x - 24) / 40, ty: (pt.y - 27) / 40, gold, x: Math.random() - 0.5, y: Math.random() - 0.5, vx: (Math.random() - 0.5) * 0.004, vy: (Math.random() - 0.5) * 0.004 }); }
    });
    tmp.remove();
    let size = 440, formed = reduce, visible = false, raf = 0, mx = 9, my = 9;
    const fit = () => { const w = pc.clientWidth || 300, dpr = Math.min(2, devicePixelRatio || 1); size = w * dpr; pc.width = pc.height = size; };
    const paper = () => getComputedStyle(pc).color;
    const draw = () => {
      raf = 0;
      ctx.clearRect(0, 0, size, size);
      const S = size * 0.92, c = size / 2, ink = 'rgba(245,241,233,', gold = 'rgba(208,177,130,';
      for (const d of dots) {
        if (formed) { d.vx += (d.tx - d.x) * 0.012; d.vy += (d.ty - d.y) * 0.012; d.vx *= 0.86; d.vy *= 0.86; }
        else { d.vx += (Math.random() - 0.5) * 0.0006; d.vy += (Math.random() - 0.5) * 0.0006; d.vx *= 0.985; d.vy *= 0.985; if (Math.abs(d.x) > 0.5) d.vx -= Math.sign(d.x) * 0.0015; if (Math.abs(d.y) > 0.5) d.vy -= Math.sign(d.y) * 0.0015; }
        const dx = d.x - mx, dy = d.y - my, q = dx * dx + dy * dy;
        if (q < 0.02) { const f = (0.02 - q) * 0.9; d.vx += dx * f; d.vy += dy * f; }
        d.x += d.vx; d.y += d.vy;
      }
      if (!formed) {
        ctx.lineWidth = Math.max(1, size / 700);
        for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i], b = dots[j], q = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
          if (q < 0.006) { ctx.strokeStyle = ink + (0.22 * (1 - q / 0.006)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(c + a.x * S, c + a.y * S); ctx.lineTo(c + b.x * S, c + b.y * S); ctx.stroke(); }
        }
      }
      const rad = Math.max(1.3, size / 230);
      for (const d of dots) { ctx.fillStyle = (d.gold ? gold : ink) + (d.gold ? '1)' : '.9)'); ctx.beginPath(); ctx.arc(c + d.x * S, c + d.y * S, d.gold ? rad * 1.25 : rad, 0, 6.3); ctx.fill(); }
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };
    fit(); addEventListener('resize', () => { fit(); if (!raf) draw(); });
    if (reduce) { dots.forEach((d) => { d.x = d.tx; d.y = d.ty; }); draw(); }
    const at = (e) => { const r = pc.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - 0.5) / 0.92; my = ((e.clientY - r.top) / r.height - 0.5) / 0.92; };
    pc.addEventListener('pointermove', at);
    pc.addEventListener('pointerleave', () => { mx = my = 9; });
    pc.addEventListener('click', () => { formed = !formed; if (!formed) dots.forEach((d) => { d.vx += (Math.random() - 0.5) * 0.06; d.vy += (Math.random() - 0.5) * 0.06; }); });
    let formTimer = 0;
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting; clearTimeout(formTimer);
      if (visible) { if (!raf) raf = requestAnimationFrame(draw); formTimer = setTimeout(() => { formed = true; }, 1100); }
      else if (!reduce) formed = false;
    }, { threshold: 0.3 }).observe(pc);
  }

  // ---- Generic tab groups (How I can help)
  $$('[data-tabs]').forEach((box) => {
    const ts = $$('[role="tab"]', box);
    const pick = (tab, focus) => { ts.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; }); if (focus) tab.focus(); };
    ts.forEach((tab, i) => {
      tab.addEventListener('click', () => pick(tab));
      tab.addEventListener('keydown', (e) => {
        const rtl = document.documentElement.dir === 'rtl';
        const next = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight'), prev = e.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
        if (!next && !prev) return;
        e.preventDefault(); pick(ts[(i + (next ? 1 : -1) + ts.length) % ts.length], true);
      });
    });
  });

  // ---- Motto band: speeds up under the pointer and while you scroll
  const band = $('.motto'), bandAnims = band ? $$('.motto__track', band).map((el) => el.getAnimations ? el.getAnimations()[0] : null).filter(Boolean) : [], bandAnim = bandAnims[0] || null;
  let bandHover = false, bandBoost = 0, bandTimer = 0;
  const bandRate = () => bandAnims.forEach((an) => { an.playbackRate = (bandHover ? 6 : 1) + bandBoost; });
  if (band && bandAnim) {
    band.addEventListener('pointerenter', () => { bandHover = true; bandRate(); });
    band.addEventListener('pointerleave', () => { bandHover = false; bandRate(); });
  }

  // ---- CV dropdown closes on outside click / Escape
  $$('.cvmenu').forEach((d) => { addEventListener('click', (e) => { if (d.open && !d.contains(e.target)) d.open = false; }); addEventListener('keydown', (e) => { if (e.key === 'Escape') d.open = false; }); });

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
  // ---- Story of hope: an illustrated scene scrubbed by scroll
  const story = $('[data-story]');
  let storyDraw = null;
  if (story && !reduce) {
    story.classList.add('is-live');
    const part = (k) => $(`[data-s="${k}"]`, story);
    const P = { glow: part('glow'), rain: part('rain'), arch: part('arch'), sun: part('sun'), rays: part('rays'), thread: part('thread'), tangle: part('tangle'), a: part('a'), torso: part('a-torso'), b: part('b'), motto: part('motto') };
    const caps = $$('.story__captions li', story), dots = $$('.story__dots i', story);
    const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    const ease = (v) => v * v * (3 - 2 * v);
    let lastCap = -1;
    storyDraw = (vh) => {
      const r = story.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, story.offsetHeight - vh)));
      const drawn = seg(p, 0.01, 0.17), undone = seg(p, 0.44, 0.68);
      P.tangle.setAttribute('stroke-dashoffset', Math.min(1, 1 - drawn + undone).toFixed(3));
      P.rain.setAttribute('opacity', (seg(p, 0, 0.08) * (1 - seg(p, 0.6, 0.84))).toFixed(3));
      P.b.setAttribute('transform', `translate(${((1 - ease(seg(p, 0.2, 0.38))) * 230).toFixed(1)} 0)`);
      P.b.setAttribute('opacity', seg(p, 0.2, 0.3).toFixed(3));
      P.thread.setAttribute('stroke-dashoffset', (1 - ease(seg(p, 0.44, 0.7))).toFixed(3));
      P.thread.setAttribute('opacity', (1 - seg(p, 0.84, 0.96)).toFixed(3));
      P.torso.setAttribute('transform', `rotate(${(24 * (1 - ease(seg(p, 0.5, 0.86)))).toFixed(2)} 470 455)`);
      P.a.setAttribute('opacity', (0.5 + 0.5 * seg(p, 0.45, 0.85)).toFixed(3));
      P.sun.setAttribute('transform', `translate(0 ${((1 - ease(seg(p, 0.64, 0.9))) * 84).toFixed(1)})`);
      P.rays.setAttribute('opacity', seg(p, 0.8, 0.94).toFixed(3));
      P.glow.setAttribute('opacity', ease(seg(p, 0.6, 0.95)).toFixed(3));
      P.arch.setAttribute('stroke-dashoffset', (1 - ease(seg(p, 0.8, 1))).toFixed(3));
      P.motto.style.opacity = seg(p, 0.9, 0.99).toFixed(3);
      const cap = p < 0.2 ? 0 : p < 0.44 ? 1 : p < 0.7 ? 2 : 3;
      if (cap !== lastCap) { lastCap = cap; caps.forEach((c, i) => c.classList.toggle('is-on', i === cap)); dots.forEach((d, i) => d.classList.toggle('is-on', i <= cap)); }
    };
    // play / skip
    const playBtn = $('[data-story-play]', story), skipBtn = $('[data-story-skip]', story);
    let playing = 0;
    const stopPlay = () => { if (playing) { cancelAnimationFrame(playing); playing = 0; playBtn.classList.remove('is-playing'); } };
    const bounds = () => { const top = story.getBoundingClientRect().top + scrollY; return [top, top + story.offsetHeight - innerHeight]; };
    playBtn.addEventListener('click', () => {
      if (playing) { stopPlay(); return; }
      const [a, b] = bounds(), from = scrollY >= b - 4 ? a : Math.max(a, scrollY), dur = 9000 * (b - from) / (b - a), t0 = performance.now();
      playBtn.classList.add('is-playing');
      const tick = (now) => { const k = Math.min(1, (now - t0) / dur); scrollTo({ top: from + (b - from) * k, behavior: 'instant' }); playing = k < 1 ? requestAnimationFrame(tick) : (playBtn.classList.remove('is-playing'), 0); };
      playing = requestAnimationFrame(tick);
    });
    skipBtn.addEventListener('click', () => { stopPlay(); scrollTo({ top: bounds()[1] + innerHeight, behavior: 'smooth' }); });
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, stopPlay, { passive: true }));
  }

  // ---- Journey: on wide screens the three acts travel sideways as you scroll
  const jPin = $('[data-journey]'), jTrack = jPin && $('.journey__track', jPin), jBar = jPin && $('.journey__bar i', jPin);
  const jWide = matchMedia('(min-width: 68rem) and (min-height: 40rem)');
  let jMax = 0, jOn = false;
  const J_RATE = 0.5;
  const jMeasure = () => {
    if (!jPin) return;
    jOn = jWide.matches && !reduce;
    jPin.classList.toggle('is-h', jOn);
    if (!jOn) { jPin.style.height = ''; jTrack.style.transform = ''; return; }
    jMax = Math.max(0, jTrack.scrollWidth - document.documentElement.clientWidth);
    jPin.style.height = `${Math.round(jMax * J_RATE) + innerHeight}px`;
  };
  jMeasure();
  addEventListener('resize', jMeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(jMeasure);
  const jItems = jPin ? $$('.ms', jPin) : [];
  const jActs = jPin ? $$('.act', jPin) : [], jBtns = jPin ? $$('[data-jump]', jPin) : [];
  jBtns.forEach((btn) => btn.addEventListener('click', () => {
    const top = jPin.getBoundingClientRect().top + scrollY;
    if (btn.dataset.jump === 'end') { scrollTo({ top: top + jPin.offsetHeight - 80, behavior: 'smooth' }); return; }
    const act = jActs[+btn.dataset.jump], first = jActs[0];
    const ar = act.getBoundingClientRect(), fr = first.getBoundingClientRect();
    const offset = root.dir === 'rtl' ? fr.right - ar.right : ar.left - fr.left;
    scrollTo({ top: top + Math.min(jMax, offset) * J_RATE + 2, behavior: 'smooth' });
  }));

  const acts = $$('[data-act]').map((a) => ({ list: $('.act__list', a), fill: $('.act__line i', a), items: $$('.ms', a) }));
  const sections = $$('[data-section]');
  const navLinks = $$('[data-nav]'), heroGrid = $('.hero__grid'), lampEl = $('[data-lamp]');
  let lastY = scrollY, ticking = false, lastBandY = scrollY;

  const update = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    bar.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - vh))})`;
    header.classList.toggle('is-solid', y > vh * 0.7);
    header.classList.toggle('is-hidden', y > vh && y > lastY + 4 && !document.documentElement.classList.contains('menu-open'));
    if (y < lastY - 4 || y < vh) header.classList.remove('is-hidden');
    lastY = y;

    if (storyDraw) storyDraw(vh);
    if (bandAnim) { bandBoost = Math.min(8, Math.abs(y - lastBandY) / 12); lastBandY = y; bandRate(); clearTimeout(bandTimer); bandTimer = setTimeout(() => { bandBoost = 0; bandRate(); }, 180); }
    if (jOn) {
      const jr = jPin.getBoundingClientRect(), jp = Math.max(0, Math.min(1, -jr.top / Math.max(1, jPin.offsetHeight - vh)));
      jTrack.style.transform = `translate3d(${((root.dir === 'rtl' ? 1 : -1) * jp * jMax).toFixed(1)}px,0,0)`;
      jBar.style.transform = `scaleX(${jp})`;
      const mid = innerWidth * 0.62;
      let actNow = 0;
      jActs.forEach((act, i) => { const b = act.getBoundingClientRect(); if (root.dir === 'rtl' ? b.right > innerWidth * 0.45 : b.left < innerWidth * 0.55) actNow = i; });
      jBtns.forEach((btn) => btn.classList.toggle('is-on', +btn.dataset.jump === actNow));
      jItems.forEach((m) => { const b = m.getBoundingClientRect(); m.classList.toggle('is-passed', root.dir === 'rtl' ? b.right > innerWidth - mid : b.left < mid); });
    }
    for (const a of jOn ? [] : acts) {
      const r = a.list.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (vh * 0.6 - r.top) / r.height));
      a.fill.style.transform = `scaleY(${p})`;
      const edge = r.top + r.height * p;
      a.items.forEach((m) => m.classList.toggle('is-passed', m.getBoundingClientRect().top + 14 < edge));
    }

    if (heroGrid && !reduce && y < vh * 1.2) { heroGrid.style.transform = `translateY(${(y * 0.18).toFixed(1)}px)`; heroGrid.style.opacity = Math.max(0, 1 - y / (vh * 0.85)).toFixed(3); }
    if (fillWords.length) {
      const r = fillEl.getBoundingClientRect();
      const lit = Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (vh * 0.55 + r.height))) * fillWords.length;
      fillWords.forEach((w, i) => w.classList.toggle('on', i < lit));
      if (lampEl) lampEl.style.setProperty('--lit', (lit / fillWords.length).toFixed(3));
    }

    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= vh * 0.5) current = s;
    const idx = String(sections.indexOf(current) + 1).padStart(2, '0');
    const text = `${idx} — ${current.dataset.section}`;
    if (chapter.textContent !== text) chapter.textContent = text;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === current.id));
    chapter.classList.toggle('is-visible', y > vh * 0.6 && y + vh < document.documentElement.scrollHeight - 160);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();

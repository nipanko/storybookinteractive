/* Storybook Interactive, site v2: every animation and interaction on the home page.
   Works without GSAP (interactions only). With prefers-reduced-motion nothing moves on its own. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const asked = /[?&]motion\b/.test(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !asked;
  if (asked) {
    document.documentElement.classList.add('motion-on');
    // keep motion on while moving between our pages (nothing is stored)
    document.querySelectorAll('a[href^="/"]').forEach((a) => { const u = new URL(a.href); a.href = u.pathname + '?motion' + u.hash; });
  } else if (reduce) {
    const o = document.createElement('a');
    o.className = 'motion-offer';
    o.href = location.pathname + '?motion' + location.hash;
    o.innerHTML = 'Animations are off on this device. <b>Turn on</b>';
    document.body.appendChild(o);
  }
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap;
  const motion = !!G && !reduce;
  if (G) {
    const plugins = [window.ScrollTrigger, window.SplitText, window.DrawSVGPlugin, window.Draggable, window.InertiaPlugin].filter(Boolean);
    G.registerPlugin(...plugins);
  }

  /* ---------- toast ---------- */
  const toastEl = $('.toast');
  let toastT;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.querySelector('span').textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
  };

  /* ---------- nav: glass on scroll, hide going down, phone menu ---------- */
  const nav = $('.nav');
  if (nav) {
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY;
      nav.classList.toggle('is-scrolled', y > 24);
      nav.classList.toggle('is-hidden', y > lastY && y > 400 && !nav.hasAttribute('data-open'));
      lastY = y;
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    const btn = $('.nav__toggle', nav);
    const setOpen = (open) => {
      nav.toggleAttribute('data-open', open);
      btn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn?.addEventListener('click', () => setOpen(!nav.hasAttribute('data-open')));
    $$('.nav__menu a', nav).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.hasAttribute('data-open')) { setOpen(false); btn.focus(); } });
  }

  /* ---------- copy email ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const text = b.dataset.copy;
    try { await navigator.clipboard.writeText(text); toast('Email copied: ' + text); }
    catch { location.href = 'mailto:' + text; }
  }));

  /* ---------- film ---------- */
  const film = $('#film');
  if (film) {
    const v = $('video', film);
    $$('[data-film]').forEach((b) => b.addEventListener('click', () => {
      if (!v.src) { v.poster = v.dataset.poster; v.src = v.dataset.src; }
      film.showModal(); v.play().catch(() => {});
    }));
    film.addEventListener('close', () => v.pause());
    film.addEventListener('click', (e) => { if (e.target === film) film.close(); });
  }

  /* ---------- Ctrl+K page jumper ---------- */
  const pal = $('#pal');
  if (pal) {
    const input = $('input', pal), links = $$('a', pal);
    let idx = 0;
    const visible = () => links.filter((a) => !a.parentElement.hidden);
    const mark = () => { const v = visible(); idx = Math.max(0, Math.min(idx, v.length - 1)); links.forEach((a) => a.setAttribute('aria-selected', String(a === v[idx]))); };
    const open = () => { input.value = ''; links.forEach((a) => (a.parentElement.hidden = false)); idx = 0; mark(); pal.showModal(); input.focus(); };
    $$('[data-pal-open]').forEach((b) => b.addEventListener('click', open));
    addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : open(); } });
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      links.forEach((a) => (a.parentElement.hidden = q && !a.textContent.toLowerCase().includes(q)));
      idx = 0; mark();
    });
    input.addEventListener('keydown', (e) => {
      const v = visible();
      if (e.key === 'ArrowDown') { idx = (idx + 1) % v.length; mark(); e.preventDefault(); }
      if (e.key === 'ArrowUp') { idx = (idx - 1 + v.length) % v.length; mark(); e.preventDefault(); }
      if (e.key === 'Enter' && v[idx]) { pal.close(); location.href = v[idx].href; }
    });
    links.forEach((a) => a.addEventListener('click', () => pal.close()));
    pal.addEventListener('click', (e) => { if (e.target === pal) pal.close(); });
  }

  /* ---------- StoryPalace steps (tabs that swap the app screen) ---------- */
  const steps = $$('.step');
  if (steps.length) {
    const shots = $$('#sp-screens img');
    let cur = 0, timer = null, held = false;
    const DUR = 5000;
    const show = (i, focus) => {
      cur = (i + steps.length) % steps.length;
      steps.forEach((s, k) => { s.setAttribute('aria-selected', String(k === cur)); s.tabIndex = k === cur ? 0 : -1; s.style.setProperty('--p', 0); });
      shots.forEach((im, k) => im.classList.toggle('is-on', k === cur));
      if (focus) steps[cur].focus();
      run();
    };
    const run = () => {
      if (reduce || !G) return;
      timer?.kill();
      timer = G.fromTo(steps[cur], { '--p': 0 }, { '--p': 1, duration: DUR / 1000, ease: 'none', paused: held, onComplete: () => show(cur + 1) });
    };
    steps.forEach((s, k) => {
      s.addEventListener('click', () => show(k));
      s.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, true); }
      });
    });
    const box = steps[0].closest('.sp');
    const hold = (v) => { held = v; v ? timer?.pause() : timer?.resume(); };
    box.addEventListener('pointerenter', () => hold(true));
    box.addEventListener('pointerleave', () => hold(false));
    box.addEventListener('focusin', () => hold(true));
    box.addEventListener('focusout', () => hold(false));
    show(0);
    if (G && window.ScrollTrigger && !reduce) ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onToggle: (st) => (st.isActive ? (!held && timer?.resume()) : timer?.pause()) });
  }

  /* ---------- FAQ: smooth open and close ---------- */
  $$('.qa').forEach((d) => {
    const sum = $('summary', d), body = $('.qa__a', d);
    sum.addEventListener('click', (e) => {
      if (!motion) return;
      e.preventDefault();
      if (d.open) {
        G.to(body, { height: 0, duration: .35, ease: 'power2.inOut', onComplete: () => { d.open = false; body.style.height = ''; } });
      } else {
        d.open = true;
        G.fromTo(body, { height: 0 }, { height: 'auto', duration: .45, ease: 'power3.out', clearProps: 'height' });
      }
    });
  });

  /* ---------- hero video: only with motion allowed and no data saver ---------- */
  const hv = $('.hero__media video');
  if (hv && !reduce && !(navigator.connection && navigator.connection.saveData)) {
    hv.addEventListener('playing', () => hv.classList.add('is-playing'), { once: true });
    addEventListener('load', () => { // after everything the page needs; phones get the small portrait cut
      hv.src = innerWidth < 640 ? hv.dataset.srcPhone : hv.dataset.src;
      hv.play().catch(() => {});
    });
  }

  /* ---------- clay-to-classroom strip: drag with momentum, or arrow keys ---------- */
  const strip = $('[data-strip]');
  if (strip) {
    const rail = $('.strip__rail', strip);
    strip.tabIndex = 0;
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-label', 'From clay model to classroom, five pictures. Drag, or use the arrow keys.');
    const maxX = () => Math.min(0, strip.clientWidth - rail.scrollWidth);
    let drag = null;
    if (G && window.Draggable) {
      drag = Draggable.create(rail, { type: 'x', inertia: !!window.InertiaPlugin && !reduce, edgeResistance: .8, bounds: { minX: maxX(), maxX: 0 }, dragClickables: true })[0];
      addEventListener('resize', () => drag.applyBounds({ minX: maxX(), maxX: 0 }));
    }
    strip.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const x = (G ? G.getProperty(rail, 'x') : 0) + (e.key === 'ArrowRight' ? -360 : 360);
      const to = Math.max(maxX(), Math.min(0, x));
      G ? G.to(rail, { x: to, duration: reduce ? 0 : .5, ease: 'power3.out', onUpdate: () => drag?.update() }) : (rail.style.transform = `translateX(${to}px)`);
    });
  }

  /* ---------- scrolly: the sticky app window shows the step in view (needs ScrollTrigger, not motion) ---------- */
  if (G && window.ScrollTrigger) $$('[data-scrolly]').forEach((box) => {
    box.classList.add('is-live');
    const st = $$('.scrolly__step', box), im = $$('.scrolly__win img', box);
    st.forEach((s, i) => ScrollTrigger.create({ trigger: s, start: 'top 62%', end: 'bottom 38%', onToggle: (t) => {
      if (!t.isActive) return;
      st.forEach((x) => x.classList.toggle('is-on', x === s));
      im.forEach((m, k) => m.classList.toggle('is-on', k === i));
      if (motion) G.fromTo(im[i], { scale: 1.08, filter: 'blur(6px)' }, { scale: 1, filter: 'blur(0px)', duration: 1, ease: 'power3.out' });
    } }));
  });

  if (!motion) return;
  /* =================== everything below moves on its own =================== */
  const ST = window.ScrollTrigger;

  /* progress bar */
  if ($('.progress')) G.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  /* cursor ring */
  const cur = $('.cursor');
  if (cur && fine) {
    const xTo = G.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), yTo = G.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    addEventListener('pointermove', (e) => { cur.classList.add('is-on'); xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    document.addEventListener('pointerover', (e) => cur.classList.toggle('is-big', !!e.target.closest('a, button, [data-strip]')));
  }

  /* magnetic buttons */
  if (fine) $$('[data-magnetic]').forEach((b) => {
    const xTo = G.quickTo(b, 'x', { duration: .5, ease: 'elastic.out(1, .4)' }), yTo = G.quickTo(b, 'y', { duration: .5, ease: 'elastic.out(1, .4)' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .3); yTo((e.clientY - r.top - r.height / 2) * .4); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  /* spotlight cards */
  $$('[data-spot]').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // run fn(el) once, when el is about to scroll into view
  const near = (el, fn) => new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(el); } }, { rootMargin: '400px 0px' }).observe(el);

  document.fonts.ready.then(() => {
    /* ---------- hero entrance ---------- */
    const h1 = $('.hero h1');
    const tl = G.timeline({ defaults: { ease: 'power4.out' } });
    if (h1 && window.SplitText) {
      const split = SplitText.create(h1, { type: 'words,chars', mask: 'words', wordsClass: 'hw', ignore: 'svg' });
      tl.from(split.chars, { yPercent: 110, duration: 1.1, stagger: .022 }, .1);
    }
    const ul = $('.hero h1 .hl path');
    if (ul && window.DrawSVGPlugin) tl.from(ul, { drawSVG: 0, duration: .9, ease: 'power2.inOut' }, .8);
    tl.from('.hero [data-rise]', { y: 30, autoAlpha: 0, duration: .9, stagger: .1 }, .35);
    if ($('.hero .window')) tl.from('.hero .window', { y: 120, rotationX: 24, transformPerspective: 1400, transformOrigin: '50% 100%', autoAlpha: 0, duration: 1.4 }, .5);
    if ($('.hero__cloud')) tl.from('.hero__cloud .tile', { scale: 0, rotation: () => G.utils.random(-40, 40), autoAlpha: 0, duration: 1, ease: 'back.out(1.8)', stagger: { each: .07, from: 'random' } }, .5)
      .from('.hero__foot > *', { y: 20, autoAlpha: 0, duration: .8, stagger: .1 }, .9);
    if ($('.chips')) tl.from('.chips .tile', { scale: 0, rotation: -30, duration: .8, ease: 'back.out(2)', stagger: .08 }, .9);

    /* floating tiles + pointer parallax */
    $$('[data-float]').forEach((t, i) => {
      G.to(t, { y: `+=${G.utils.random(10, 22)}`, rotation: G.utils.random(-6, 6), duration: G.utils.random(2.6, 4), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * .2 });
    });
    const cloud = $('.hero__cloud');
    if (cloud && fine) {
      const tiles = $$('.tile', cloud).map((t) => ({ t, d: parseFloat(getComputedStyle(t).getPropertyValue('--s')) / 150 || .6 }));
      const movers = tiles.map(({ t }) => ({ x: G.quickTo(t, 'xPercent', { duration: 1, ease: 'power3' }), y: G.quickTo(t, 'yPercent', { duration: 1, ease: 'power3' }) }));
      $('.hero').addEventListener('pointermove', (e) => {
        const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
        tiles.forEach(({ d }, i) => { movers[i].x(-nx * 40 * d); movers[i].y(-ny * 40 * d); });
      });
    }
  });

  // everything below the hero is a task of its own, so the browser can paint and take taps in between
  document.fonts.ready.then(() => setTimeout(() => {
    /* the hero picture sinks a little as you leave */
    if ($('.hero__media')) G.to('.hero__media', { yPercent: 14, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* ---------- section headings: words rise out of a mask ---------- */
    $$('[data-split]').forEach((el) => {
      if (el.closest('.hero')) return;
      near(el, () => SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'sw', autoSplit: true, onSplit: (s) => G.from(s.words, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: .05, scrollTrigger: { trigger: el, start: 'top 85%', once: true } }) }));
    });

    /* ---------- everything marked data-rise, in batches ---------- */
    // hidden by a class, not G.set: reading and writing each one in turn made the browser lay the page out 60 times.
    // opacity only, so Tab still reaches a link further down and scrolls it in
    const low = $$('main [data-rise], footer [data-rise]').filter((el) => !el.closest('.hero'));
    low.forEach((el) => el.classList.add('is-low'));
    ST.batch(low, { start: 'top 90%', once: true, onEnter: (els) => {
      G.fromTo(els, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out', stagger: .08, overwrite: true });
      els.forEach((el) => el.classList.remove('is-low'));
    } });

    /* marquee tiles spin a little faster while you scroll */
    const track = $('.marquee__track');
    if (track) ST.create({ start: 0, end: 'max', onUpdate: (s) => { const v = Math.min(4, 1 + Math.abs(s.getVelocity()) / 1200); track.getAnimations().forEach((a) => (a.playbackRate = s.direction < 0 ? -v : v)); } });

    const mm = G.matchMedia();

    /* ---------- the four rooms: pinned, scrolled sideways (desktop) ---------- */
    mm.add('(min-width: 900px)', () => {
      const trackEl = $('.rooms__track'), pin = $('.rooms__pin');
      if (!trackEl) return;
      const dist = () => trackEl.scrollWidth - innerWidth;
      const ride = G.to(trackEl, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: 'center center', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
      G.to('.rooms__bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: pin, start: 'center center', end: () => '+=' + dist(), scrub: true, invalidateOnRefresh: true } });
      $$('.room').forEach((room) => {
        const img = $('.room__img img', room);
        if (img) G.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: room, containerAnimation: ride, start: 'left right', end: 'right left', scrub: true } });
        const year = $('[data-year]', room);
        if (year) {
          const to = +year.dataset.year, o = { v: to - 80 };
          G.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: () => (year.textContent = Math.round(o.v)), scrollTrigger: { trigger: room, containerAnimation: ride, start: 'left 70%', toggleActions: 'play none none reverse' } });
        }
        G.from($$('.room__body > *', room), { y: 50, autoAlpha: 0, duration: .8, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: room, containerAnimation: ride, start: 'left 65%', toggleActions: 'play none none reverse' } });
      });
    });

    /* ---------- statement: the picture opens up, the words light up ---------- */
    const stBg = $('.statement__bg');
    if (stBg) G.to(stBg, { clipPath: 'inset(0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 85%', end: 'top top', scrub: true } });
    $$('[data-words]').forEach((el) => near(el, (p) => {
      const s = SplitText.create(p, { type: 'words', wordsClass: 'w' });
      G.fromTo(s.words, { '--o': .14 }, { '--o': 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    }));

    /* ---------- schools: earlier cards sink as the next one stacks on top ---------- */
    mm.add('(min-width: 801px)', () => {
      const cards = $$('.scard');
      cards.forEach((c, i) => {
        if (i === cards.length - 1) return;
        G.to(c, { scale: .92 + i * .02, '--shade': .5, ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 30%', scrub: true } });
      });
    });

    /* ---------- timeline: its line draws down as you read ---------- */
    $$('[data-timeline]').forEach((t) => G.fromTo($('.timeline__line i', t), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: t, start: 'top 70%', end: 'bottom 55%', scrub: true } }));

    /* ---------- the window tilts up into place ---------- */
    const win = $('.sp .window');
    if (win) G.from(win, { rotationX: 18, y: 80, transformPerspective: 1200, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: win, start: 'top bottom', end: 'center center', scrub: true } });

    /* ---------- footer wordmark: letters drop in, bounce on hover ---------- */
    const letters = $$('.word span');
    if (letters.length) G.from(letters, { yPercent: -120, rotation: () => G.utils.random(-30, 30), autoAlpha: 0, duration: 1.2, ease: 'bounce.out', stagger: .06, scrollTrigger: { trigger: '.word', start: 'top 90%', once: true } });
    // overwrite 'auto', not true: true also kills a letter's drop-in and leaves it invisible
    letters.forEach((l) => l.addEventListener('pointerenter', () => G.fromTo(l, { y: 0 }, { y: -40, duration: .25, ease: 'power2.out', yoyo: true, repeat: 1, overwrite: 'auto' })));

    ST.refresh();
  }));
})();

/* Storybook Interactive, site v2: the extra play layer, loaded after sb.js on every page.
   The quiz works without GSAP; everything else only moves when motion is allowed. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = window.gsap;
  const motion = !!G && (!matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]motion\b/.test(location.search));
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (G && window.ScrambleTextPlugin) G.registerPlugin(window.ScrambleTextPlugin);

  /* small element tiles that fly out of a point: the quiz's right answers and the hero trail use them */
  const ELEMENTS = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Fe Cu Zn Ag Au Hg Pt'.split(' ');
  const COLOURS = ['var(--pink)', 'var(--blue)', 'var(--gold)', 'var(--teal)', 'var(--lime)', 'var(--orange)'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const burst = (layer, x, y, n, spread) => {
    if (!motion || layer.childElementCount > 60) return; // shortcut: hard cap keeps a fast mouse from piling up nodes
    for (let i = 0; i < n; i++) {
      const t = document.createElement('span');
      t.className = 'mini';
      t.textContent = pick(ELEMENTS);
      t.style.setProperty('--c', pick(COLOURS));
      layer.appendChild(t);
      const a = Math.random() * Math.PI * 2, d = spread * (.4 + Math.random() * .6);
      G.set(t, { x, y, xPercent: -50, yPercent: -50, scale: 0, rotation: G.utils.random(-40, 40) });
      G.timeline({ onComplete: () => t.remove() })
        .to(t, { scale: G.utils.random(.7, 1.15), duration: .25, ease: 'back.out(3)' })
        .to(t, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - spread * .5, rotation: '+=' + G.utils.random(-120, 120), duration: 1.1, ease: 'power2.out' }, 0)
        .to(t, { y: '+=' + spread * .9, autoAlpha: 0, duration: .7, ease: 'power2.in' }, .7);
    }
  };

  /* ---------- Name the element: six clues, one tile each ---------- */
  const quiz = $('[data-quiz]');
  if (quiz) {
    quiz.closest("section").hidden = false; // the section stays hidden without JS: its tiles need it
    const Q = [
      ['O', 'In 1774 Joseph Priestley focused sunlight on red calx of mercury and freed me. A candle burned brighter in me.'],
      ['N', 'In 1772 Daniel Rutherford found me in the air left in a closed jar after a candle went out.'],
      ['F', 'Chemists tried for seventy years to free me. Henri Moissan did it with an electric current in 1886.'],
      ['C', 'Diamond and the graphite in your pencil are both made only of me.'],
      ['H', 'I am the lightest element. Henry Cavendish called me "inflammable air".'],
      ['He', 'I was seen in the Sun\'s light during the eclipse of 1868, years before anyone found me on Earth.'],
    ];
    const clue = $('[data-q-clue]', quiz), msg = $('[data-q-msg]', quiz), nEl = $('[data-q-n]', quiz), sEl = $('[data-q-score]', quiz);
    const next = $('[data-q-next]', quiz), tiles = $$('[data-sym]', quiz), layer = $('.quiz__fx', quiz);
    let i = 0, score = 0, locked = false;
    const show = () => {
      locked = false;
      nEl.textContent = `${i + 1} / ${Q.length}`;
      sEl.textContent = `Score ${score}`;
      clue.textContent = Q[i][1];
      msg.textContent = '';
      next.hidden = true;
      tiles.forEach((t) => { t.classList.remove('is-right', 'is-wrong'); t.disabled = false; });
      if (motion) G.fromTo(clue, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out' });
    };
    tiles.forEach((t) => t.addEventListener('click', () => {
      if (locked) return;
      locked = true;
      const right = t.dataset.sym === Q[i][0];
      const answer = tiles.find((x) => x.dataset.sym === Q[i][0]);
      tiles.forEach((x) => { x.disabled = true; });
      answer.classList.add('is-right');
      if (right) {
        score++;
        sEl.textContent = `Score ${score}`;
        msg.textContent = `Right: ${answer.querySelector('.tile__name').textContent}.`;
        if (motion) {
          const r = t.getBoundingClientRect(), b = quiz.getBoundingClientRect();
          burst(layer, r.left - b.left + r.width / 2, r.top - b.top + r.height / 2, 14, 160);
          G.fromTo(t, { scale: 1.18 }, { scale: 1, duration: .6, ease: 'elastic.out(1, .4)' });
        }
      } else {
        t.classList.add('is-wrong');
        msg.textContent = `Not quite. It was ${answer.querySelector('.tile__name').textContent}.`;
        if (motion) G.fromTo(t, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1, .25)' });
      }
      if (i < Q.length - 1) { next.textContent = 'Next clue'; next.hidden = false; return; }
      msg.textContent += ` You named ${score} of ${Q.length}. In ELEMENTZ you run the nitrogen, oxygen and fluorine experiments yourself.`;
      next.textContent = 'Play again';
      next.hidden = false;
    }));
    next.addEventListener('click', () => {
      if (i < Q.length - 1) i++; else { i = 0; score = 0; }
      show();
      clue.focus({ preventScroll: true });
    });
    show();
  }

  /* ---------- count-up numbers ---------- */
  $$('[data-count]').forEach((el) => {
    if (!motion || !window.ScrollTrigger) return;
    const end = +el.dataset.count, o = { v: 0 };
    G.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  if (!motion) return;

  /* ---------- hero: element tiles fly from the pointer, a burst on click ---------- */
  const hero = $('.hero');
  if (hero && fine) {
    const layer = document.createElement('div');
    layer.className = 'hero__fx';
    layer.setAttribute('aria-hidden', 'true');
    hero.appendChild(layer);
    let lx = 0, ly = 0;
    hero.addEventListener('pointermove', (e) => {
      const b = hero.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (Math.hypot(x - lx, y - ly) < 90) return;
      lx = x; ly = y;
      burst(layer, x, y, 1, 70);
    });
    hero.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button')) return;
      const b = hero.getBoundingClientRect();
      burst(layer, e.clientX - b.left, e.clientY - b.top, 10, 150);
    });
  }

  /* ---------- cards tilt toward the pointer ---------- */
  if (fine) $$('.bento .cell, .dl li, .tl, .pw-card, .quiz__box').forEach((c) => {
    G.set(c, { transformPerspective: 900 });
    const rx = G.quickTo(c, 'rotationX', { duration: .5, ease: 'power3' });
    const ry = G.quickTo(c, 'rotationY', { duration: .5, ease: 'power3' });
    const k = c.offsetWidth > 700 ? 2.5 : 6; // big cards tilt less
    c.addEventListener('pointermove', (e) => {
      const b = c.getBoundingClientRect();
      ry(((e.clientX - b.left) / b.width - .5) * k * 2);
      rx(-((e.clientY - b.top) / b.height - .5) * k * 2);
    });
    c.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });

  if (!window.ScrollTrigger) return;

  /* ---------- section labels scramble in ---------- */
  if (window.ScrambleTextPlugin) $$('main .eyebrow').forEach((el) => {
    if (el.children.length) return;
    const text = el.textContent;
    G.to(el, { duration: .9, scrambleText: { text, chars: 'HeLiBeNOFNaMg0123456789', speed: .6 },
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  /* ---------- a soft glow behind the page takes each section's colour ---------- */
  const glow = document.createElement('div');
  glow.className = 'aurora';
  glow.setAttribute('aria-hidden', 'true');
  document.body.prepend(glow);
  $$('main > section').forEach((s) => {
    const label = $('.eyebrow', s);
    const c = label && getComputedStyle(label).getPropertyValue('--c').trim();
    if (!c) return;
    ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%',
      onToggle: (t) => t.isActive && G.to(glow, { '--g': c, duration: 1.2, ease: 'power2.out', overwrite: true }) });
  });
})();

/* ===== second play layer: page wipe, image skew, line drawing, the periodic wall, palace pins ===== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = window.gsap;
  const motion = !!G && (!matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]motion\b/.test(location.search));
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const COLOURS = ['#ff4a97', '#6c78ff', '#f0c453', '#35e3c4', '#b9f259', '#ff9446'];

  /* ---------- the periodic wall: all 118 elements, the four ELEMENTZ rooms lit ---------- */
  const SYM = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe ' +
    'Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');
  // row and column of element z in the usual 18-column table, with the two f-block rows below (rows 9 and 10)
  const place = (z) => z === 1 ? [1, 1] : z === 2 ? [1, 18] : z <= 4 ? [2, z - 2] : z <= 10 ? [2, z + 8] : z <= 12 ? [3, z - 10] : z <= 18 ? [3, z]
    : z <= 36 ? [4, z - 18] : z <= 54 ? [5, z - 36] : z <= 56 ? [6, z - 54] : z <= 71 ? [9, z - 54] : z <= 86 ? [6, z - 68]
    : z <= 88 ? [7, z - 86] : z <= 103 ? [10, z - 86] : [7, z - 100];
  const LIT = { 6: '#ff9446', 7: '#6c78ff', 8: '#ff4a97', 9: '#b9f259' };
  $$('[data-ptable]').forEach((box) => {
    console.assert(SYM.length === 118 && place(118).join() === '7,18' && place(71).join() === '9,17', 'periodic wall data');
    const at = SYM.map((_, i) => place(i + 1));
    box.innerHTML = SYM.map((sym, i) => `<span class="pt${LIT[i + 1] ? ' pt--lit' : ''}" style="grid-area: ${at[i][0]} / ${at[i][1]};${LIT[i + 1] ? ` --c: ${LIT[i + 1]}` : ''}"><i>${i + 1}</i>${sym}</span>`).join('');
    if (!motion) return;
    const cells = [...box.children], o = at[7]; // oxygen: the wave starts at Priestley's room
    // 118 tweens are heavy on a phone, so they are made when the wall is near, not while the page loads
    new IntersectionObserver((es, io) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      G.from(cells, { scale: 0, autoAlpha: 0, duration: .6, ease: 'back.out(2)', delay: (i) => Math.hypot(at[i][0] - o[0], at[i][1] - o[1]) * .045,
        scrollTrigger: { trigger: box, start: 'top 80%', once: true } });
      if (!fine) return;
      const sc = cells.map((el) => G.quickTo(el, 'scale', { duration: .35, ease: 'power3' }));
      box.addEventListener('pointermove', (e) => cells.forEach((el, i) => {
        const b = el.getBoundingClientRect(), d = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2);
        sc[i](1 + Math.max(0, 1 - d / 140) * .55);
      }));
      box.addEventListener('pointerleave', () => sc.forEach((f) => f(1)));
    }, { rootMargin: '400px 0px' }).observe(box);
  });

  /* ---------- the hero storybook: pages turn, one product a spread ---------- */
  $$('[data-book]').forEach((bk) => {
    const leaves = $$('.bk__leaf', bk), n = leaves.length, wrap = bk.parentElement;
    const nav = $('.bk__nav', wrap), count = $('[data-bk-count]', wrap);
    const faces = (k) => [k ? $('.bk__face--back', leaves[k - 1]) : $('.bk__page--left', bk), k < n ? $('.bk__face--front', leaves[k]) : $('.bk__page--right', bk)];
    let k = 0, timer;
    const setInert = () => {
      const on = faces(k);
      [$('.bk__page--left', bk), $('.bk__page--right', bk), ...$$('.bk__face', bk)].forEach((f) => { f.inert = !on.includes(f); });
      count.textContent = `${k + 1} / ${n + 1}`;
    };
    const go = (to) => {
      to = (to + n + 1) % (n + 1);
      while (k !== to) {
        const fwd = to > k, leaf = leaves[fwd ? k : k - 1], idx = fwd ? k : k - 1;
        G && G.set(leaf, { zIndex: 40 });
        const z = fwd ? 10 + idx : 10 + n - idx;
        if (motion) G.to(leaf, { rotationY: fwd ? -180 : 0, duration: 1, ease: 'power2.inOut', delay: Math.abs(to - k) > 1 ? .12 * Math.abs(k - (fwd ? 0 : n)) : 0, onComplete: () => G.set(leaf, { zIndex: z }) });
        else { leaf.style.transform = fwd ? 'rotateY(-180deg)' : ''; leaf.style.zIndex = z; }
        k += fwd ? 1 : -1;
      }
      setInert();
    };
    nav.hidden = false;
    $('[data-bk-next]', wrap).addEventListener('click', () => { stop(); go(k + 1); });
    $('[data-bk-prev]', wrap).addEventListener('click', () => { stop(); go(k - 1); });
    bk.addEventListener('click', (e) => { if (!e.target.closest('a')) { stop(); go(k + 1); } });
    const stop = () => clearInterval(timer);
    if (motion) {
      timer = setInterval(() => { if (!bk.matches(':hover') && !wrap.contains(document.activeElement)) go(k + 1); }, 4500);
      if (fine) { // the book leans toward the pointer
        const rx = G.quickTo(bk, 'rotationX', { duration: .8, ease: 'power3' }), ry = G.quickTo(bk, 'rotationY', { duration: .8, ease: 'power3' });
        G.set(bk, { rotationX: 10, rotationY: -12 });
        addEventListener('pointermove', (e) => { rx(10 - (e.clientY / innerHeight - .5) * 10); ry(-12 + (e.clientX / innerWidth - .5) * 16); });
      }
    }
    setInert();
  });

  /* ---------- Storybook Lab: each question card turns over ---------- */
  $$('.lab').forEach((lab) => {
    lab.classList.add('is-live');
    $$('.lab__card', lab).forEach((c) => {
      const b = $('.lab__flip', c), back = $('.lab__face--back', c), front = $('.lab__face--front', c);
      const set = (open) => { c.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open); back.setAttribute('aria-hidden', !open); front.setAttribute('aria-hidden', open); };
      set(false);
      b.addEventListener('click', () => set(!c.classList.contains('is-open')));
    });
    if (motion && window.ScrollTrigger) G.from($$('.lab__card', lab), { y: 80, rotationX: -25, transformPerspective: 1200, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: .15,
      scrollTrigger: { trigger: lab, start: 'top 70%', once: true } });
  });

  if (!motion) return;

  /* ---------- leaving for another of our pages: a wave of tiles covers the screen ---------- */
  // the tile cover: colour runs from logo pink at (x, y) through brand navy to the page's night blue
  const cover = (x, y) => {
    const w = document.createElement('div');
    w.className = 'wipe';
    w.setAttribute('aria-hidden', 'true');
    const cols = 10, rows = 6, cw = innerWidth / cols, ch = innerHeight / rows;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const tint = G.utils.interpolate(['#e23d8b', '#100e83', '#0b0b2e', '#08081c']);
    const cx = innerWidth / 2, cy = innerHeight / 2, mid = Math.hypot(cx, cy);
    const tiles = [];
    for (let i = 0; i < cols * rows; i++) {
      const tx = (i % cols + .5) * cw, ty = (Math.floor(i / cols) + .5) * ch, t = document.createElement('i');
      t._d = Math.hypot(tx - x, ty - y) / far;      // distance from the click: the wave going out
      t._m = Math.hypot(tx - cx, ty - cy) / mid;    // distance from the middle: the reveal coming in
      t.style.background = tint(Math.min(1, t._d * 1.1));
      w.appendChild(t); tiles.push(t);
    }
    w.insertAdjacentHTML('beforeend', `<div class="wipe__mark"><img src="${$('.nav__logo img').src}" alt="">Storybook</div>`);
    document.body.appendChild(w);
    return { w, tiles, mark: w.lastChild };
  };
  const wipe = (x, y, go) => {
    const { tiles, mark } = cover(x, y);
    G.timeline({ onComplete: go })
      .fromTo(tiles, { scale: 0, borderRadius: '50%' }, { scale: 1.12, borderRadius: '6%', duration: .42, ease: 'power2.out', stagger: (k, t) => t._d * .26 })
      .fromTo(mark, { autoAlpha: 0, y: 18, scale: .9 }, { autoAlpha: 1, y: 0, scale: 1, duration: .4, ease: 'back.out(1.8)' }, .3)
      .to({}, { duration: .12 });
    setTimeout(go, 1400); // shortcut: navigate anyway if a tween is held up (background tab)
  };
  /* arriving from another of our pages: the same cover clears away, from the middle out */
  if (document.documentElement.classList.contains('arriving')) {
    const { w, tiles, mark } = cover(innerWidth / 2, 0);
    G.set(tiles, { scale: 1.12, borderRadius: '6%' });
    document.documentElement.classList.remove('arriving');
    G.timeline({ delay: .08, onComplete: () => w.remove() })
      .to(mark, { autoAlpha: 0, y: -16, scale: .96, duration: .3, ease: 'power2.in' })
      .to(tiles, { scale: 0, borderRadius: '50%', duration: .5, ease: 'power3.inOut', stagger: (k, t) => t._m * .3 }, .12);
  }
  addEventListener('pageshow', (e) => { if (e.persisted) $$('.wipe').forEach((w) => w.remove()); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname) return;
    e.preventDefault();
    let done = false;
    wipe(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, () => { if (!done) { done = true; location.href = u.href; } });
  });

  if (!window.ScrollTrigger) return;

  /* ---------- pictures lean with the speed of the scroll ---------- */
  const imgs = $$('.media img, .cell__img img, .room__img img, .frame img');
  if (imgs.length) {
    const set = G.quickSetter(imgs, 'skewY', 'deg'), k = { v: 0 };
    ScrollTrigger.create({ onUpdate: (st) => {
      const v = G.utils.clamp(-3.5, 3.5, st.getVelocity() / -450);
      if (Math.abs(v) > Math.abs(k.v)) { k.v = v; G.to(k, { v: 0, duration: .8, ease: 'power3', overwrite: true, onUpdate: () => set(k.v) }); }
    } });
  }

  /* ---------- the playable drawings draw their lines as they come into view ---------- */
  $$('[data-draw] svg').forEach((svg) => {
    const lines = $$('path:not([id]), line:not([id]), rect:not([id]), circle:not([id]), polyline:not([id]), ellipse:not([id])', svg)
      .filter((el) => getComputedStyle(el).stroke !== 'none' && !el.closest('[id]:not(svg)'));
    if (!lines.length || !window.DrawSVGPlugin) return;
    G.from(lines, { drawSVG: 0, duration: 1.4, ease: 'power2.inOut', stagger: { amount: .8 }, clearProps: 'strokeDasharray,strokeDashoffset',
      scrollTrigger: { trigger: svg, start: 'top 75%', once: true } });
  });

  /* ---------- StoryPalace hero: the eight planet stops float round the app ---------- */
  $$('[data-pins]').forEach((box) => {
    const names = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
    const spots = [[-5, 12], [-8, 46], [-3, 82], [24, 101], [76, 103], [102, 78], [106, 40], [99, 6]];
    const pins = names.map((n, i) => {
      const p = document.createElement('span');
      p.className = 'pin';
      p.setAttribute('aria-hidden', 'true');
      p.style.cssText = `left: ${spots[i][0]}%; top: ${spots[i][1]}%; --c: ${COLOURS[i % 6]}`;
      p.innerHTML = `<b>${i + 1}</b>${n}`;
      box.appendChild(p);
      return p;
    });
    G.from(pins, { scale: 0, autoAlpha: 0, duration: .7, ease: 'back.out(2.4)', stagger: .09, delay: 1.1 });
    pins.forEach((p, i) => G.to(p, { y: i % 2 ? 10 : -10, rotation: i % 2 ? 4 : -4, duration: 2.4 + i * .2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    if (!fine) return;
    const mv = pins.map((p) => [G.quickTo(p, 'x', { duration: .9, ease: 'power3' }), (p.dataset.k = .5 + Math.random())]);
    addEventListener('pointermove', (e) => {
      const dx = e.clientX / innerWidth - .5;
      mv.forEach(([f], i) => f(dx * 40 * pins[i].dataset.k));
    });
  });
})();

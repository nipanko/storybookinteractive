/* Storybook Interactive: the hero's film frame, run with GSAP.
   - The room loop (a muted 17.5 s video) starts after load on screens 640px and wider, unless the
     visitor asked for reduced motion or to save data; it fades in over its still, pauses off screen,
     and has a pause button (WCAG 2.2.2).
   - "Play our film" plays the brand film inside the frame; Escape, the Close button or the end of
     the film bring the frame back. Without script (or GSAP) the link simply opens the MP4. */
(() => {
  const frame = document.querySelector('[data-film-frame]');
  const g = window.gsap;
  if (!frame || !g) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const t = (s) => (reduce.matches ? 0 : s);
  const loop = frame.querySelector('.site-loop');
  const pause = frame.querySelector('.loop-pause');
  const open = frame.querySelector('[data-film-open]');
  const over = frame.querySelector('.hero__over');
  const ICON_PAUSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 2.5h2.5v9H3.5zM8 2.5h2.5v9H8z"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6L11.6 7z"/></svg>';
  let userPaused = false, filmOpen = false, inView = true, film = null, close = null;

  const loopAllowed = () => !reduce.matches && innerWidth >= 640 && !(navigator.connection && navigator.connection.saveData);
  const play = () => { const p = loop.play(); if (p && p.catch) p.catch(() => {}); };
  const sync = () => {
    pause.innerHTML = loop.paused ? ICON_PLAY : ICON_PAUSE;
    pause.setAttribute('aria-pressed', String(loop.paused));
    pause.setAttribute('aria-label', loop.paused ? 'Play the background video' : 'Pause the background video');
  };

  if (loop && pause) {
    loop.addEventListener('playing', () => {
      g.to(loop, { opacity: 1, duration: t(1.2), ease: 'power2.out' });
      pause.hidden = false;
    }, { once: true });
    loop.addEventListener('play', sync);
    loop.addEventListener('pause', sync);
    pause.addEventListener('click', () => { userPaused = !loop.paused; userPaused ? loop.pause() : play(); });
    const start = () => { if (!loopAllowed()) return; if (!loop.getAttribute('src')) loop.src = loop.dataset.loopSrc; if (inView && !filmOpen && !userPaused) play(); };
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (!loop.getAttribute('src')) return;
      inView && !filmOpen && !userPaused ? play() : loop.pause();
    }).observe(frame);
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 600));
    addEventListener('load', () => later(start), { once: true });
    reduce.addEventListener('change', () => { if (reduce.matches) loop.pause(); });
  }

  const onKey = (e) => { if (e.key === 'Escape') closeFilm(); };

  function openFilm() {
    filmOpen = true;
    if (loop) loop.pause();
    film = document.createElement('video');
    Object.assign(film, { src: open.getAttribute('href'), controls: true, autoplay: true, playsInline: true, className: 'site-film' });
    film.setAttribute('aria-label', 'Storybook Interactive brand film, 47 seconds');
    film.poster = open.dataset.poster || '';
    close = document.createElement('button');
    Object.assign(close, { type: 'button', className: 'site-film-close', textContent: 'Close film' });
    close.addEventListener('click', closeFilm);
    film.addEventListener('ended', closeFilm);
    frame.append(film, close);
    g.timeline({ defaults: { ease: 'power3.out' } })
      .to(over, { autoAlpha: 0, y: 24, duration: t(0.35) })
      .fromTo(film, { autoAlpha: 0, scale: 1.03 }, { autoAlpha: 1, scale: 1, duration: t(0.6) }, '-=0.1')
      .fromTo(close, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: t(0.3) }, '-=0.3');
    film.focus();
    document.addEventListener('keydown', onKey);
  }

  function closeFilm() {
    if (!filmOpen) return;
    filmOpen = false;
    document.removeEventListener('keydown', onKey);
    film.pause();
    const [f, c] = [film, close];
    film = close = null;
    g.timeline({ defaults: { ease: 'power2.inOut' }, onComplete() { f.remove(); c.remove(); if (loop && loop.getAttribute('src') && !userPaused && inView) play(); open.focus(); } })
      .to([f, c], { autoAlpha: 0, duration: t(0.3) })
      .to(over, { autoAlpha: 1, y: 0, duration: t(0.45) }, '-=0.1');
  }

  if (open && over) open.addEventListener('click', (e) => { e.preventDefault(); openFilm(); });
})();

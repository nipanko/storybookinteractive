/* ============================================================
   STORYBOOK INTERACTIVE — studio extras
   The mix-a-molecule mini-game, the StoryPalace video player and the FAQ.
   js/main.js runs the rest of the page. The game's 3D stage is js/scene3d.js (window.SB3D).
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined';

  /* ---------- mini-game: mix a molecule ---------- */
  const ROUNDS = [
    { key: 'H2O', name: 'water', html: 'H<sub>2</sub>O', say: 'H 2 O', need: { H: 2, O: 1 }, fact: 'Water covers about 71% of the Earth.' },
    { key: 'CO2', name: 'carbon dioxide', html: 'CO<sub>2</sub>', say: 'C O 2', need: { C: 1, O: 2 }, fact: 'You breathe it out, and it is the fizz in soda.' },
    { key: 'NaCl', name: 'table salt', html: 'NaCl', say: 'N a C l', need: { Na: 1, Cl: 1 }, fact: 'A soft metal and a poisonous gas make something you eat.' },
    { key: 'O2', name: 'oxygen gas', html: 'O<sub>2</sub>', say: 'O 2', need: { O: 2 }, fact: 'The oxygen you breathe travels in pairs.' },
    { key: 'CH4', name: 'methane', html: 'CH<sub>4</sub>', say: 'C H 4', need: { C: 1, H: 4 }, fact: 'Methane is the main part of natural gas used for cooking.' },
    { key: 'NH3', name: 'ammonia', html: 'NH<sub>3</sub>', say: 'N H 3', need: { N: 1, H: 3 }, fact: 'Ammonia is turned into fertiliser that helps grow food.' },
  ];
  const ATOM_NAME = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Cl: 'chlorine' };

  function initGame() {
    const game = $('#game');
    if (!game) return;
    const el = {
      round: $('#gameRound'), name: $('#gameName'), formula: $('#gameFormula'), picked: $('#gamePicked'), count: $('#gameCount'),
      msg: $('#gameMsg'), mix: $('#gameMix'), clear: $('#gameClear'), stage: $('#stageFormula'),
    };
    let round = 0, flask = [], tries = 0, solved = false, done = false;
    const sky = () => window.SB3D;

    function drawFlask() {
      el.picked.innerHTML = '';
      flask.forEach((sym, i) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atom-' + sym.toLowerCase();
        b.textContent = sym;
        b.setAttribute('aria-label', 'Remove ' + ATOM_NAME[sym]);
        b.addEventListener('click', () => { if (solved) return; flask.splice(i, 1); drawFlask(); });
        li.appendChild(b);
        el.picked.appendChild(li);
      });
      el.count.textContent = flask.length ? '(' + flask.length + (flask.length === 1 ? ' atom)' : ' atoms)') : '(empty)';
      if (sky() && !solved) sky().setAtoms(flask);
    }
    function showRound() {
      const r = ROUNDS[round];
      flask = []; tries = 0; solved = false;
      el.round.textContent = 'Round ' + (round + 1) + ' of ' + ROUNDS.length;
      el.name.textContent = r.name;
      el.formula.innerHTML = r.html;
      el.formula.setAttribute('aria-label', 'Formula: ' + r.say);
      el.msg.textContent = '';
      el.msg.classList.remove('is-win');
      el.stage.textContent = '';
      el.mix.lastChild.textContent = ' Mix';
      el.clear.hidden = false;
      drawFlask();
    }
    function hintFor(r) {
      const parts = Object.keys(r.need).map((s) => r.need[s] + ' ' + ATOM_NAME[s]);
      return r.name.charAt(0).toUpperCase() + r.name.slice(1) + ' needs ' + parts.join(' and ') + '.';
    }
    function check() {
      if (done) { round = 0; done = false; showRound(); return; }
      if (solved) {
        round += 1;
        if (round >= ROUNDS.length) {
          done = true;
          el.round.textContent = 'All ' + ROUNDS.length + ' made';
          el.name.textContent = 'anything you like';
          el.formula.textContent = '';
          el.msg.classList.add('is-win');
          el.msg.innerHTML = '<strong>You made six real molecules.</strong> That is how ELEMENTZ teaches chemistry: by letting you do it.';
          el.mix.lastChild.textContent = ' Play again';
          el.clear.hidden = true;
          return;
        }
        showRound();
        return;
      }
      const r = ROUNDS[round];
      const have = {};
      flask.forEach((s) => { have[s] = (have[s] || 0) + 1; });
      const right = Object.keys(r.need).every((s) => have[s] === r.need[s]) && Object.keys(have).every((s) => r.need[s]);
      if (!flask.length) { el.msg.textContent = 'Your flask is empty. Tap an atom to add it.'; return; }
      if (right) {
        solved = true;
        el.msg.classList.add('is-win');
        el.msg.innerHTML = '<strong>Yes! You made ' + r.name + '.</strong> ' + r.fact;
        el.stage.innerHTML = r.html;
        el.mix.lastChild.textContent = round === ROUNDS.length - 1 ? ' Finish' : ' Next molecule';
        el.clear.hidden = true;
        if (sky()) sky().showMolecule(r.key);
        if (hasGsap && !calm) gsap.fromTo(el.stage, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
      } else {
        tries += 1;
        el.msg.textContent = tries < 2 ? 'Not quite. The small number after a letter tells you how many of that atom to add.' : hintFor(r);
        if (hasGsap && !calm) gsap.fromTo('.mix-flask', { x: -9 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.25)' });
      }
    }

    $$('.atom', game).forEach((b) => {
      b.addEventListener('click', () => {
        if (solved || done) return;
        if (flask.length >= 8) { el.msg.textContent = 'The flask is full. Remove an atom or empty it.'; return; }
        flask.push(b.dataset.atom);
        el.msg.textContent = '';
        drawFlask();
      });
    });
    el.mix.addEventListener('click', check);
    el.clear.addEventListener('click', () => { flask = []; el.msg.textContent = ''; drawFlask(); });
    showRound();
  }

  /* ---------- StoryPalace reel: hover to preview, click for sound ---------- */
  function initReel() {
    const reel = $('#reel');
    const v = $('#reelVideo');
    if (!reel || !v) return;
    const big = $('#reelBig'), play = $('#reelPlay'), mute = $('#reelMute'), seek = $('#reelSeek'), time = $('#reelTime');
    const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let on = false; // true once the visitor has started it with sound

    const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const sync = () => {
      reel.classList.toggle('is-paused', v.paused);
      reel.classList.toggle('is-muted', v.muted);
      play.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
      mute.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Mute');
    };
    function startWithSound() {
      on = true;
      reel.classList.add('is-on');
      v.muted = false;
      v.currentTime = 0;
      v.play().catch(() => {});
      sync();
    }
    big.addEventListener('click', (e) => { e.stopPropagation(); startWithSound(); });
    reel.addEventListener('click', (e) => {
      if (e.target.closest('.reel-bar')) return;
      if (!on) startWithSound(); else { v.paused ? v.play() : v.pause(); }
    });
    play.addEventListener('click', () => { v.paused ? v.play() : v.pause(); });
    mute.addEventListener('click', () => { v.muted = !v.muted; sync(); });
    seek.addEventListener('input', () => { if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; });
    v.addEventListener('timeupdate', () => {
      if (v.duration) { seek.value = Math.round((v.currentTime / v.duration) * 1000); time.textContent = fmt(v.currentTime); }
    });
    ['play', 'pause', 'volumechange'].forEach((ev) => v.addEventListener(ev, sync));
    v.addEventListener('ended', () => { on = false; reel.classList.remove('is-on'); v.currentTime = 0; });

    if (canHover) {
      // silent preview while the pointer is over the poster
      reel.addEventListener('pointerenter', () => { if (!on) { v.muted = true; v.play().catch(() => {}); } });
      reel.addEventListener('pointerleave', () => { if (!on) { v.pause(); v.currentTime = 0; } });
      // the card leans toward the pointer, like holding a phone
      if (hasGsap && !calm) {
        const rx = gsap.quickTo(reel, 'rotationX', { duration: 0.5, ease: 'power3.out' });
        const ry = gsap.quickTo(reel, 'rotationY', { duration: 0.5, ease: 'power3.out' });
        gsap.set(reel, { transformPerspective: 900 });
        reel.addEventListener('pointermove', (e) => {
          const r = reel.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 16);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 12);
        });
        reel.addEventListener('pointerleave', () => { rx(0); ry(0); });
      }
    } else {
      $('#reelTag').textContent = '55 sec · tap to play';
    }
    // stop the sound when the video scrolls away
    new IntersectionObserver((entries) => { if (!entries[0].isIntersecting && !v.paused) v.pause(); }, { threshold: 0.15 }).observe(reel);
    sync();
  }

  /* ---------- FAQ: only one answer open at a time ---------- */
  function initFaq() {
    const items = $$('.faq-list details');
    items.forEach((d) => d.addEventListener('toggle', () => { if (d.open) items.forEach((o) => { if (o !== d) o.open = false; }); }));
  }

  /* ---------- the new sections arrive like the old ones ---------- */
  function initReveals() {
    if (!hasGsap || calm || typeof ScrollTrigger === 'undefined') return;
    const on = (trigger) => ({ trigger, start: 'top 86%', toggleActions: 'play none none none' });
    $$('.game-tile').forEach((el, i) => gsap.from(el, { scrollTrigger: on(el), opacity: 0, y: 50, duration: 0.9, delay: i * 0.12, ease: 'power3.out' }));
    $$('.faq-list details').forEach((el, i) => gsap.from(el, { scrollTrigger: on('.faq-list'), opacity: 0, y: 24, duration: 0.6, delay: i * 0.05, ease: 'power3.out' }));
    const mix = $('.mix');
    if (mix) gsap.from(mix, { scrollTrigger: on(mix), opacity: 0, y: 40, duration: 0.9, ease: 'power3.out' });
  }

  function init() {
    initGame();
    initReel();
    initFaq();
    initReveals();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

// The Bowood experiment on the ELEMENTZ page: tilt the lens onto the calx, let the gas fill the jar, test it
// with a glowing splint. The rules live in bowood.js (tested in tests/bowood.test.mjs); this file only draws.
// No script: the drawing stands still and the steps read as text. Reduced motion: every change is instant.
import { LENS, HEAT_NEEDED, CALX, focus, isFocused, start, heat, testSplint } from './bowood.js';

const root = document.querySelector('[data-bowood]');
if (root) init(root);

function init(root) {
  const g = window.gsap;
  const reduce = { matches: matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion\b/.test(location.search) };
  const t = (s) => (reduce.matches || !g ? 0 : s);
  const $ = (s) => root.querySelector(s);
  const range = $('#bw-angle'), testBtn = $('#bw-test'), resetBtn = $('#bw-reset'), status = $('#bw-status');
  const lens = $('#bw-lens'), cone = $('#bw-cone'), spot = $('#bw-spot'), calx = $('#bw-calx'), gas = $('#bw-gas');
  const bubbles = $('#bw-bubbles'), stopper = $('#bw-stopper'), splint = $('#bw-splint'), ember = $('#bw-ember'), flame = $('#bw-flame');
  const beads = [...root.querySelectorAll('.bw-bead')], steps = [...root.querySelectorAll('.bw-step')];
  const NS = 'http://www.w3.org/2000/svg';
  // pose objects: the tweens move these numbers and paint() writes them as SVG transforms
  const REST = { x: 700, y: 300, r: 155 };
  const pose = { splint: { ...REST }, stopper: { x: 0, y: 0, r: 0 }, flame: { k: 0 } };
  let s = start(), angle = +range.value, raf = 0, last = 0, nextBubble = 0, busy = false;

  root.classList.add('is-live');

  const set = (el, k, v) => el.setAttribute(k, v);
  function paintPose() {
    const p = pose.splint, q = pose.stopper;
    set(splint, 'transform', `translate(${p.x} ${p.y}) rotate(${p.r})`);
    set(stopper, 'transform', `translate(${q.x} ${q.y}) rotate(${q.r} 557 129)`);
    set(flame, 'transform', `scale(${pose.flame.k})`);
  }

  function paintLens() {
    const r = angle * Math.PI / 180, nx = -Math.sin(r) * LENS.half, ny = Math.cos(r) * LENS.half, p = focus(angle);
    set(lens, 'transform', `rotate(${angle} ${LENS.x} ${LENS.y})`);
    set(cone, 'points', `${LENS.x + nx},${LENS.y + ny} ${LENS.x - nx},${LENS.y - ny} ${p.x},${p.y}`);
    set(spot, 'cx', p.x); set(spot, 'cy', p.y);
    const on = isFocused(angle);
    root.classList.toggle('is-focused', on && !s.gas);
    range.setAttribute('aria-valuetext', `${angle} degrees: ${on ? 'the light meets on the calx' : 'the light misses the calx'}`);
  }

  function paintHeat() {
    const f = s.heat / HEAT_NEEDED, k = 1 - 0.5 * f;
    set(calx, 'transform', `translate(${CALX.x} 229) scale(${k}) translate(${-CALX.x} -229)`);
    gas.style.opacity = (0.55 * f).toFixed(3);
    beads.forEach((b, i) => {
      const on = f >= (i + 1) / (beads.length + 1);
      if (on === b.classList.contains('is-on')) return;
      b.classList.toggle('is-on', on);
      if (g) g.fromTo(b, { scale: on ? 0 : 1 }, { scale: on ? 1 : 0, duration: t(0.35), ease: 'back.out(2)', transformOrigin: '50% 50%' });
    });
  }

  function bubble() {
    if (reduce.matches || !g) return;
    const c = document.createElementNS(NS, 'circle');
    const x = CALX.x - 10 + Math.random() * 20;
    set(c, 'class', 'bw-bubble'); set(c, 'cx', x); set(c, 'cy', 214); set(c, 'r', 2 + Math.random() * 2.5);
    bubbles.append(c);
    g.to(c, { attr: { cy: 164 + Math.random() * 12, cx: x + (Math.random() - 0.5) * 30 }, opacity: 0, duration: 1.1 + Math.random() * 0.5, ease: 'sine.out', onComplete: () => c.remove() });
  }

  let said = '';
  function say(text) { if (text !== said) { said = text; status.textContent = text; } }

  function paintSteps() {
    const at = s.flame ? 3 : s.gas ? 2 : (isFocused(angle) || s.heat > 0) ? 1 : 0;
    steps.forEach((li, i) => { li.classList.toggle('is-done', i < at); li.classList.toggle('is-active', i === at); });
    if (s.flame) return;
    if (s.gas) say('The jar is full of a new gas. Test it with the glowing splint.');
    else if (isFocused(angle)) say('The calx is heating up. Hold the light there.');
    else if (s.heat > 0) say('The light slipped off the calx. Tilt the lens back.');
    else say('The light misses the calx. Tilt the lens.');
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    s = heat(s, angle, dt);
    paintHeat();
    if (now > nextBubble) { bubble(); nextBubble = now + 140; }
    if (s.gas) { raf = 0; root.classList.remove('is-focused'); paintSteps(); return; }
    raf = isFocused(angle) ? requestAnimationFrame(tick) : 0;
  }
  function run() {
    if (!raf && isFocused(angle) && !s.gas) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  range.addEventListener('input', () => {
    angle = +range.value;
    paintLens(); paintSteps(); run();
  });

  testBtn.addEventListener('click', () => {
    if (busy || s.flame) return;
    s = testSplint(s);
    if (!g) {   // no GSAP: show the outcome at once
      if (s.flame) { Object.assign(pose.splint, { x: CALX.x, y: 176, r: 0 }); pose.stopper.y = -34; pose.flame.k = 1; paintPose(); finish(); }
      else say('The splint only glows. Heat the calx first to fill the jar with the new gas.');
      return;
    }
    busy = true;
    const into = { x: CALX.x, y: 176, r: 0, duration: t(0.9), ease: 'power2.inOut', onUpdate: paintPose };
    const done = () => { busy = false; if (s.flame) paintSteps(); };   // an early test keeps its hint until the next move
    const tl = g.timeline({ onComplete: done });
    tl.to(pose.stopper, { x: 26, y: -34, r: 24, duration: t(0.45), ease: 'power2.out', onUpdate: paintPose })
      .to(pose.splint, into, '<0.1');
    if (s.flame) {
      tl.to(ember, { attr: { r: 7 }, duration: t(0.15) })
        .to(pose.flame, { k: 1, duration: t(0.5), ease: 'back.out(3)', onUpdate: paintPose })
        .to(pose.flame, { k: 0.86, duration: t(0.18), repeat: 3, yoyo: true, ease: 'sine.inOut', onUpdate: paintPose })
        .add(finish);
    } else {
      tl.call(() => say('The splint only glows. Heat the calx first to fill the jar with the new gas.'))
        .to(pose.splint, { ...REST, duration: t(0.8), ease: 'power2.inOut', onUpdate: paintPose }, `+=${t(1.2)}`)
        .to(pose.stopper, { x: 0, y: 0, r: 0, duration: t(0.4), ease: 'power2.in', onUpdate: paintPose });
    }
  });

  function finish() {
    said = '';
    say('The splint bursts into flame: the gas is oxygen. Mercury is poisonous, so schools make oxygen from hydrogen peroxide.');
    steps.forEach((li) => { li.classList.add('is-done'); li.classList.remove('is-active'); });
    busy = false;
  }

  resetBtn.addEventListener('click', () => {
    if (g) g.killTweensOf([pose.splint, pose.stopper, pose.flame, ember, ...beads]);
    if (raf) cancelAnimationFrame(raf);
    raf = 0; busy = false;
    bubbles.replaceChildren();
    s = start(); angle = 6; range.value = '6';
    Object.assign(pose.splint, REST); Object.assign(pose.stopper, { x: 0, y: 0, r: 0 }); pose.flame.k = 0;
    set(ember, 'r', 5);
    beads.forEach((b) => { b.classList.remove('is-on'); if (g) g.set(b, { scale: 0, transformOrigin: '50% 50%' }); });
    paintPose(); paintLens(); paintHeat(); said = ''; paintSteps();
    range.focus();
  });

  if (g) g.set(beads, { scale: 0, transformOrigin: '50% 50%' });
  paintPose(); paintLens(); paintHeat(); paintSteps();
}

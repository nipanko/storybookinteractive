// The palace walk on the StoryPalace page: walk the app's sample palace stop by stop while the path draws
// itself (the app's "Run the course"), then its punch test: recall a stop, reveal it, mark got it or missed,
// and retest only the misses. Rules and data live in palace.js (tested in tests/palace.test.mjs).
// GSAP: MotionPathPlugin moves the walker along the path, DrawSVGPlugin draws the path. Reduced motion: instant.
import { ROOMS, STOPS, DOOR, route, newWalk, step, newTest, mark } from './palace.js';

const ICONS = {
  thermometer: '<path class="pw-i" d="M-3-11a3 3 0 0 1 6 0v10.5a6 6 0 1 1-6 0z"/><path d="M0-7v8" stroke="#d9534a" stroke-width="2.2" stroke-linecap="round"/><circle cy="4.5" r="3.4" fill="#d9534a"/>',
  lipstick: '<rect class="pw-i" x="-5" y="0" width="10" height="11" rx="1.5"/><path d="M-3.5 0v-6l7-4.5V0z" fill="#e23d8b"/>',
  globe: '<circle r="10" fill="#4a8fd4"/><path class="pw-i" d="M-10 0h20M0-10c5 4 5 16 0 20M0-10c-5 4-5 16 0 20"/>',
  bar: '<rect x="-9" y="-7" width="18" height="14" rx="2" fill="#8a5233"/><path d="M-3-7v14M3-7v14M-9 0h18" stroke="#5e3420" stroke-width="1.4"/>',
  bolt: '<path d="M2-11-6 2h6l-2 9 8-13H0z" fill="#d4af37"/>',
  ring: '<circle cy="3" r="7" fill="none" stroke="#d4af37" stroke-width="2.6"/><path d="M-3.5-6 0-11l3.5 5L0-3z" fill="#9fd1e8"/>',
  ice: '<path d="M-8-2 0-6l8 4v10L0 12l-8-4z" fill="#bfe3f2"/><path class="pw-i" d="M-8-2 0 2l8-4M0 2v10"/>',
  trident: '<path d="M0 11V-5M-6-10v4a6 6 0 0 0 12 0v-4M0-11v6" fill="none" stroke="#3fb5a8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
};

function init(root) {
  const g = window.gsap;
  const plugins = !!(g && window.MotionPathPlugin && window.DrawSVGPlugin);
  if (plugins) g.registerPlugin(window.MotionPathPlugin, window.DrawSVGPlugin);
  const reduce = { matches: matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion\b/.test(location.search) };
  const t = (s) => (reduce.matches || !plugins ? 0 : s);
  const $ = (s) => root.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const base = $('#pw-route-base'), line = $('#pw-route'), stopsG = $('#pw-stops'), marker = $('#pw-marker');
  const where = $('#pw-where'), what = $('#pw-what'), picture = $('#pw-picture'), main = $('#pw-main'), alt = $('#pw-alt'), score = $('#pw-score');

  // the path through every stop, and the share of its length at each stop (the path cut after each curve)
  const d = route([DOOR, ...STOPS]);
  base.setAttribute('d', d);
  line.setAttribute('d', d);
  const [head, ...curves] = d.split('C');
  const probe = document.createElementNS(NS, 'path');
  probe.setAttribute('visibility', 'hidden');
  line.after(probe);
  const total = line.getTotalLength();
  const share = curves.map((_, i) => { probe.setAttribute('d', `${head}C${curves.slice(0, i + 1).join('C')}`); return probe.getTotalLength() / total; });
  probe.remove();

  const stops = STOPS.map((s, i) => {
    const el = document.createElementNS(NS, 'g');
    el.setAttribute('class', 'pw-stop');
    el.setAttribute('transform', `translate(${s.x} ${s.y})`);
    el.innerHTML = `<circle class="pw-stop__ring" r="17"/><g class="pw-stop__icon">${ICONS[s.icon]}</g><text class="pw-stop__q" y="6">?</text><circle class="pw-stop__badge" cx="14" cy="-14" r="8"/><text class="pw-stop__n" x="14" y="-10.5">${i + 1}</text>`;
    stopsG.append(el);
    return el;
  });
  root.classList.add('is-live');

  let mode = 'walk', walk = newWalk(), test = null, revealed = false, busy = false, pos = 0;

  const place = (x, y) => { if (plugins) g.set(marker, { x, y }); else marker.setAttribute('transform', `translate(${x} ${y})`); };
  place(DOOR.x, DOOR.y);
  if (plugins) g.set(line, { drawSVG: '0% 0%' }); else line.style.opacity = '0';

  // walk the marker along the path to a share of its length; draw the path that far when asked
  function go(to, draw) {
    const from = pos;
    pos = to;
    if (!plugins) {
      const p = to === 0 ? DOOR : STOPS[share.indexOf(to)];
      place(p.x, p.y);
      if (draw) line.style.opacity = '1';
      return Promise.resolve();
    }
    const duration = t(0.5 + Math.abs(to - from) * 2.2);
    return new Promise((done) => {
      const tl = g.timeline({ onComplete: done });
      tl.to(marker, { motionPath: { path: line, start: from, end: to }, duration, ease: 'power1.inOut' }, 0);
      if (draw) tl.to(line, { drawSVG: `0% ${to * 100}%`, duration, ease: 'power1.inOut' }, 0);
    });
  }
  function pop(el) {
    el.classList.add('is-seen');
    if (plugins && !reduce.matches) g.fromTo(el.querySelector('.pw-stop__icon'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.45, ease: 'back.out(2.2)' });
  }
  function card(room, title, text) { where.textContent = room; what.textContent = title; picture.textContent = text; }
  const label = (i) => `${ROOMS[STOPS[i].room].name}, stop ${i + 1} of ${STOPS.length}`;

  async function walkOn() {
    if (walk.done) return startTest(newTest());
    walk = step(walk);
    const i = walk.at;
    await go(share[i], true);
    pop(stops[i]);
    card(label(i), STOPS[i].answer, STOPS[i].picture);
    main.textContent = walk.done ? 'Start the test' : 'Walk to the next stop';
  }

  async function startTest(next) {
    mode = 'test';
    test = next;
    score.textContent = '';
    alt.hidden = true;
    test.list.forEach((i) => { stops[i].classList.remove('is-seen', 'is-got', 'is-missed'); stops[i].classList.add('is-quiz'); });
    if (plugins) g.set(line, { drawSVG: '0% 100%' }); else line.style.opacity = '1';
    await home();
    await ask();
  }
  // a test starts at the front door: the walker hops back there instead of walking the whole house backwards
  function home() {
    pos = 0;
    if (!plugins) { place(DOOR.x, DOOR.y); return Promise.resolve(); }
    return new Promise((done) => {
      g.timeline({ onComplete: done }).to(marker, { autoAlpha: 0, duration: t(0.2) }).add(() => place(DOOR.x, DOOR.y)).to(marker, { autoAlpha: 1, duration: t(0.2) });
    });
  }
  async function ask() {
    const i = test.list[test.i];
    revealed = false;
    alt.hidden = true;
    main.textContent = 'Show the answer';
    card(label(i), 'What did you put here?', 'Picture it first, then reveal it.');
    await go(share[i], false);
  }
  function reveal() {
    const i = test.list[test.i];
    revealed = true;
    pop(stops[i]);
    card(label(i), STOPS[i].answer, STOPS[i].picture);
    main.textContent = 'Got it';
    alt.textContent = 'Missed it';
    alt.hidden = false;
  }
  async function judge(got) {
    const i = test.list[test.i];
    stops[i].classList.add(got ? 'is-got' : 'is-missed');
    test = mark(test, got);
    if (!test.done) return ask();
    alt.hidden = true;
    const n = test.missed.length;
    score.textContent = `You remembered ${test.right} of ${test.list.length}.` + (n ? ` Missed: ${test.missed.map((m) => STOPS[m].answer).join(', ')}.` : '');
    card('The test is over', n ? 'Try the ones you missed' : 'Every planet in place', n ? 'A retest asks only the stops you missed, the way the app does it.' : 'That is the whole method: a room you know, a strange picture at each stop, and one walk through it.');
    main.textContent = n ? `Retest the ${n} you missed` : 'Walk it again';
    if (n) { alt.textContent = 'Walk it again'; alt.hidden = false; }
    mode = 'result';
  }
  function reset() {
    mode = 'walk'; walk = newWalk(); test = null; pos = 0;
    stops.forEach((el) => el.classList.remove('is-seen', 'is-quiz', 'is-got', 'is-missed'));
    if (plugins) { g.killTweensOf([marker, line]); g.set(line, { drawSVG: '0% 0%' }); } else line.style.opacity = '0';
    place(DOOR.x, DOOR.y);
    score.textContent = '';
    alt.hidden = true;
    card('Front Door', 'Eight planets in three rooms', 'Each planet has a strange picture in a room you could walk through at home. Walk the path once, then test yourself.');
    main.textContent = 'Start the walk';
  }

  const guard = (fn) => async () => {
    if (busy) return;
    busy = true; root.classList.add('is-busy');
    try { await fn(); } finally { busy = false; root.classList.remove('is-busy'); }
  };
  main.addEventListener('click', guard(async () => {
    if (mode === 'walk') return walkOn();
    if (mode === 'test') return revealed ? judge(true) : reveal();
    if (mode === 'result') return test.missed.length ? startTest(newTest(test.missed)) : reset();
  }));
  alt.addEventListener('click', guard(async () => {
    if (mode === 'test' && revealed) return judge(false);
    if (mode === 'result') return reset();
  }));
}

const root = document.querySelector('[data-palace]');
if (root) init(root);

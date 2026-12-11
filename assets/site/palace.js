// StoryPalace's own sample palace, "The 8 Planets" (MemoryPalace/scripts/sample.gd), laid out as a floor plan
// for the walk on the StoryPalace page. Shared by storypalace.js and tests/palace.test.mjs. Units: SVG pixels.
export const ROOMS = [
  { name: 'Front Door', x: 24, y: 24, w: 168, h: 408 },
  { name: 'Living Room', x: 208, y: 24, w: 408, h: 224 },
  { name: 'Kitchen', x: 208, y: 264, w: 408, h: 168 },
];
export const DOOR = { x: 108, y: 432 };
const RAW = [
  [0, 'Mercury', 'thermometer', 0.52, 0.86, 'A giant thermometer lies on the doormat, its silver mercury boiling over because it sits closest to the sun.'],
  [0, 'Venus', 'lipstick', 0.2, 0.32, 'Venus, goddess of beauty, has scribbled bright lipstick all over the hall mirror.'],
  [1, 'Earth', 'globe', 0.47, 0.5, 'A huge blue globe bounces on the sofa cushions. Home sweet home.'],
  [1, 'Mars', 'bar', 0.3, 0.84, 'A Mars bar melts across the rug and the chocolate turns rusty red.'],
  [1, 'Jupiter', 'bolt', 0.83, 0.42, 'Jupiter, king of the gods, fires lightning out of the TV. It is the biggest planet, so the bolt is enormous.'],
  [2, 'Saturn', 'ring', 0.3, 0.4, "A ring so large it circles the whole teapot, just like Saturn's rings."],
  [2, 'Uranus', 'ice', 0.62, 0.42, 'An ice giant: a block of ice tipped on its side, spinning in the pan.'],
  [2, 'Neptune', 'trident', 0.84, 0.8, "Neptune's trident is stuck in the laundry basket, dripping sea water."],
];
export const STOPS = RAW.map(([room, answer, icon, px, py, picture]) => {
  const r = ROOMS[room];
  return { room, answer, icon, picture, x: Math.round(r.x + px * r.w), y: Math.round(r.y + py * r.h) };
});

// a smooth line through the points (Catmull-Rom as cubic Bezier curves), one curve per stop
const n = (v) => +v.toFixed(1);
export function route(p) {
  let d = `M${p[0].x} ${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${n(b.x + (c.x - a.x) / 6)} ${n(b.y + (c.y - a.y) / 6)} ${n(c.x - (e.x - b.x) / 6)} ${n(c.y - (e.y - b.y) / 6)} ${c.x} ${c.y}`;
  }
  return d;
}

export const newWalk = () => ({ at: -1, done: false });
export function step(w) {
  const at = Math.min(w.at + 1, STOPS.length - 1);
  return { at, done: at === STOPS.length - 1 };
}

// the punch test, as the app runs it: recall a stop, reveal it, mark it got or missed; a retest asks only the misses
const ALL = STOPS.map((_, i) => i);
export const newTest = (list = ALL) => ({ list: list.length ? [...list] : ALL, i: 0, right: 0, missed: [], done: false });
export function mark(t, got) {
  if (t.done) return t;
  const stop = t.list[t.i], i = t.i + 1;
  return { ...t, i, right: t.right + (got ? 1 : 0), missed: got ? t.missed : [...t.missed, stop], done: i >= t.list.length };
}

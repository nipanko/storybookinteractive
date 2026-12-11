// The palace walk's rules (StoryPalace page): node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, STOPS, DOOR, route, newWalk, step, newTest, mark } from '../assets/site/palace.js';

test('the sample palace holds the eight planets in order, in three rooms', () => {
  assert.deepEqual(STOPS.map((s) => s.answer), ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']);
  assert.deepEqual(ROOMS.map((r) => r.name), ['Front Door', 'Living Room', 'Kitchen']);
  assert.deepEqual(STOPS.map((s) => s.room), [0, 0, 1, 1, 1, 2, 2, 2]);
  for (const s of STOPS) assert.ok(s.picture.length > 20 && s.icon, s.answer);
});

test('every stop sits inside its own room on the plan', () => {
  for (const s of STOPS) {
    const r = ROOMS[s.room];
    assert.ok(s.x > r.x && s.x < r.x + r.w && s.y > r.y && s.y < r.y + r.h, s.answer);
  }
});

test('the route starts at the door and ends each curve on a stop', () => {
  const d = route([DOOR, ...STOPS]);
  assert.ok(d.startsWith(`M${DOOR.x} ${DOOR.y}`), d.slice(0, 20));
  const ends = [...d.matchAll(/C[^C]*?(-?[\d.]+) (-?[\d.]+)(?=C|$)/g)].map((m) => [+m[1], +m[2]]);
  assert.deepEqual(ends, STOPS.map((s) => [s.x, s.y]));
});

test('walking moves one stop at a time from the door and stays at the last', () => {
  let w = newWalk();
  assert.equal(w.at, -1);
  for (let i = 0; i < 10; i++) w = step(w);
  assert.equal(w.at, STOPS.length - 1);
  assert.equal(w.done, true);
  assert.equal(step(newWalk()).at, 0);
});

test('the punch test counts got-it marks, lists the misses and ends after eight', () => {
  let t = newTest();
  assert.equal(t.list.length, STOPS.length);
  t = mark(t, true);
  t = mark(t, false);
  assert.equal(t.right, 1);
  assert.deepEqual(t.missed, [1]);
  for (let i = 2; i < STOPS.length; i++) t = mark(t, true);
  assert.equal(t.done, true);
  assert.equal(t.right, 7);
  assert.equal(mark(t, true), t);
});

test('a retest asks only the missed stops, in their order', () => {
  let t = newTest();
  for (const got of [true, false, true, false, true, true, true, false]) t = mark(t, got);
  assert.deepEqual(t.missed, [1, 3, 7]);
  let r = newTest(t.missed);
  assert.deepEqual(r.list, [1, 3, 7]);
  r = mark(mark(mark(r, true), true), false);
  assert.equal(r.done, true);
  assert.deepEqual(r.missed, [7]);
  assert.deepEqual(newTest([]).list, STOPS.map((_, i) => i));
});

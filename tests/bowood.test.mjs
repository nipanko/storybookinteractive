// The Bowood experiment's rules (ELEMENTZ page): node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { LENS, TARGET, TOLERANCE, HEAT_NEEDED, CALX, focus, isFocused, start, heat, testSplint } from '../assets/site/bowood.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('the focus lies one focal length from the lens, along its axis', () => {
  const p = focus(0), q = focus(90);
  assert.ok(near(p.x, LENS.x + LENS.f) && near(p.y, LENS.y));
  assert.ok(near(q.x, LENS.x) && near(q.y, LENS.y + LENS.f));
  assert.deepEqual(CALX, focus(TARGET));
});

test('only angles within the tolerance of the target light the calx', () => {
  assert.equal(isFocused(TARGET), true);
  assert.equal(isFocused(TARGET + TOLERANCE), true);
  assert.equal(isFocused(TARGET - TOLERANCE - 0.01), false);
  assert.equal(isFocused(0), false);
  assert.equal(isFocused(NaN), false);
});

test('heat builds only while the light is focused; the gas comes when it is full', () => {
  let s = start();
  s = heat(s, 0, 1);
  assert.equal(s.heat, 0);
  s = heat(s, TARGET, 1);
  assert.equal(s.heat, 1);
  assert.equal(s.gas, false);
  s = heat(s, TARGET, HEAT_NEEDED);
  assert.equal(s.heat, HEAT_NEEDED);
  assert.equal(s.gas, true);
});

test('a splint before the gas only glows; after it, it bursts into flame', () => {
  const before = testSplint(start());
  assert.equal(before.tested, true);
  assert.equal(before.flame, false);
  assert.equal(testSplint(heat(start(), TARGET, HEAT_NEEDED)).flame, true);
});

test('states are never changed in place, and odd time steps do nothing', () => {
  const s = start(), t = heat(s, TARGET, 1);
  assert.notEqual(s, t);
  assert.equal(s.heat, 0);
  assert.equal(heat(s, TARGET, -5).heat, 0);
  assert.equal(heat(s, TARGET, NaN).heat, 0);
  assert.equal(heat(s, TARGET, Infinity).heat, HEAT_NEEDED);
});

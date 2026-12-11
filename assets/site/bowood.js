// Priestley's oxygen test at Bowood House (1 August 1774) as a small state machine.
// Shared by the ELEMENTZ page (elementz.js) and its tests (tests/bowood.test.mjs). Units: SVG pixels, degrees, seconds.
export const LENS = { x: 300, y: 140, f: 270, half: 46 };
export const TARGET = 18;        // the lens angle below the horizontal whose focus lands on the calx
export const TOLERANCE = 2.5;
export const HEAT_NEEDED = 2.4;  // seconds of focused sunlight that fill the jar with the new gas

export function focus(angle) {
  const r = angle * Math.PI / 180;
  return { x: LENS.x + LENS.f * Math.cos(r), y: LENS.y + LENS.f * Math.sin(r) };
}
export const CALX = focus(TARGET);
export const isFocused = (angle) => Math.abs(angle - TARGET) <= TOLERANCE;
export const start = () => ({ heat: 0, gas: false, tested: false, flame: false });

export function heat(s, angle, dt) {
  if (s.gas || !isFocused(angle) || !(dt > 0)) return s;
  const h = Math.min(HEAT_NEEDED, s.heat + dt);
  return { ...s, heat: h, gas: h >= HEAT_NEEDED };
}
export const testSplint = (s) => ({ ...s, tested: true, flame: s.gas });

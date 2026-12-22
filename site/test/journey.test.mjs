// The walk is plain numbers, so every scroll position can be checked without a screen.
import test from 'node:test'; import assert from 'node:assert/strict';
import { BEATS, MARKS, SCREENS, SHOTS, STOPS, along, createCatch, evaluate } from '../src/journey.js';

test('the camera never jumps', () => {
  for (const upright of [false, true]) {
    let last = evaluate(0, { upright });
    for (let at = 0.01; at <= SCREENS; at += 0.01) {
      const now = evaluate(at, { upright }), step = Math.hypot(...now.camera.p.map((v, i) => v - last.camera.p[i])), turn = Math.hypot(...now.camera.t.map((v, i) => v - last.camera.t[i]));
      assert.ok(step < 4 && turn < 3, `moved ${step.toFixed(2)} and turned ${turn.toFixed(2)} at ${at.toFixed(2)}`);
      assert.ok(now.camera.p.every(Number.isFinite) && now.camera.f > 20 && now.camera.f < 60 && now.camera.p[1] > 4, `odd camera at ${at.toFixed(2)}`); last = now;
    }
  }
});
test('chapters open in order and every one is reachable', () => {
  const seen = []; for (let at = 0; at <= SCREENS + 0.01; at += 0.01) { const c = evaluate(at).chapter; if (c >= 0 && seen.at(-1) !== c) seen.push(c); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(SHOTS.length, MARKS.length); assert.equal(evaluate(SCREENS).chapter, 8);
});
test('scroll outside the walk is held at its ends', () => { assert.deepEqual(evaluate(-5), evaluate(0)); assert.deepEqual(evaluate(999), evaluate(SCREENS)); });
test('with reduced motion the camera only ever rests on a stop', () => {
  const rests = new Set(); for (let at = 0; at <= SCREENS; at += 0.05) rests.add(evaluate(at, { still: true }).camera.p.map(v => v.toFixed(3)).join()); assert.equal(rests.size, 9);
});
test('the hunter walks on, never teleports, and stops within reach of each creature', () => {
  let last = evaluate(0).hunter; for (let at = 0.01; at <= SCREENS; at += 0.01) { const h = evaluate(at).hunter; assert.ok(Math.hypot(h.x - last.x, h.z - last.z) < 2.2, `jump at ${at.toFixed(2)}`); assert.ok(h.s >= last.s - 1e-9, 'walks backwards'); last = h; }
  STOPS.forEach((s, i) => { const h = evaluate((MARKS[i + 1].from + MARKS[i + 1].to) / 2).hunter, d = Math.hypot(h.x - s.at[0], h.z - s.at[1]); assert.ok(d > 1.6 && d < 6, `${s.id} is ${d.toFixed(1)} away`); });
  assert.ok(along(-10).every(Number.isFinite) && along(1e6).every(Number.isFinite));
});
test('one orb catches; the dragon gets out once', () => {
  const plain = createCatch(); assert.equal(plain.throwOrb(), true); assert.equal(plain.throwOrb(), false, 'one orb in the air at a time'); let r = null, t = 0; while (!r && t < 10) { r = plain.update(0.05); t += 0.05; } assert.equal(r, 'caught'); assert.ok(Math.abs(t - BEATS.end) < 0.1); assert.equal(plain.throwOrb(), false, 'nothing left to catch');
  const dragon = createCatch(1), run = () => { dragon.throwOrb(); let q = null; for (let i = 0; i < 200 && !q; i++) q = dragon.update(0.05); return q; }; assert.equal(run(), 'escaped'); assert.equal(dragon.state.phase, 'ready'); assert.equal(run(), 'caught');
});
test('a finished or idle catch ignores time', () => { const c = createCatch(); assert.equal(c.update(1), null); c.throwOrb(true); assert.equal(c.state.phase, 'caught'); assert.equal(c.update(1), null); assert.equal(c.finish(), false); });

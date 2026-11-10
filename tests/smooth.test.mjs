// One Euro hand smoothing (src/smooth.ts). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PoseSmoother } from '../src/smooth.ts';

const pose = (cx) => ({ cx, cy: 0.5, pinch: 1, size: 0.2, fingers: { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 } });

test('the first reading passes straight through', () => {
  assert.equal(new PoseSmoother().smooth(pose(0.3), 1000).cx, 0.3);
});

test('a jump in the hand is followed smoothly, never overshooting', () => {
  const s = new PoseSmoother();
  s.smooth(pose(0.2), 0);
  let last = 0.2;
  for (let i = 1; i <= 60; i++) {
    const cx = s.smooth(pose(0.6), i * 40).cx;
    assert.ok(cx >= last && cx <= 0.6, `step ${i}: ${cx}`);
    last = cx;
  }
  assert.ok(0.6 - last < 0.01, `settles: ${last}`);
});

test('after a gap the hand starts fresh instead of sliding from where it was', () => {
  const s = new PoseSmoother();
  s.smooth(pose(0.2), 0);
  s.smooth(pose(0.2), 40);
  assert.equal(s.smooth(pose(0.8), 640).cx, 0.8);
});

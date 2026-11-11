import { test } from 'node:test';
import assert from 'node:assert/strict';
import { depthGap, MAN_REACH, LADY_REACH } from '../src/control.ts';
import { Puppet, MAN } from '../src/puppets.ts';

const FULL = MAN_REACH + LADY_REACH;

test('puppets at home, or apart by more than both reaches, stay on one plane', () => {
  assert.equal(depthGap(580, 1020), 0);
  assert.equal(depthGap(580, 580 + FULL), 0);
});

test('where the discs overlap, the gap is the one that just clears them', () => {
  for (const dx of [0, 100, 180, 250, 300, FULL - 1]) {
    const gap = depthGap(600, 600 + dx);
    assert.ok(Math.abs(Math.hypot(dx, gap) - FULL) < 1e-6, `dx ${dx}`);
  }
});

test('the gap is widest when they stand side by side and closes smoothly to zero', () => {
  assert.ok(Math.abs(depthGap(700, 700) - FULL) < 1e-9);
  let last = Infinity;
  for (let dx = 0; dx <= FULL; dx += 5) {
    const g = depthGap(0, dx);
    assert.ok(g <= last + 1e-9, `dx ${dx}`);
    last = g;
  }
  assert.ok(depthGap(0, FULL) < 1e-9);
});

test('the gap does not depend on which puppet is on the left', () => {
  assert.equal(depthGap(700, 800), depthGap(800, 700));
});

test('while the puppets pass (man 960, lady 640 at the extremes) they still need a gap', () => {
  assert.ok(depthGap(960, 640) > 0);
});

test('setDepth eases to the target and does not overshoot', () => {
  const p = new Puppet(MAN, 580);
  assert.equal(p.z, 0);
  let peak = -Infinity;
  for (let i = 0; i < 180; i++) {
    p.setDepth(180, 1 / 60);
    peak = Math.max(peak, p.z);
  }
  assert.ok(peak <= 180 + 1e-6, `overshot to ${peak}`);
  assert.ok(p.z > 179, `only reached ${p.z}`);
});

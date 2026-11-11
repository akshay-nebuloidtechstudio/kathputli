// Hand-to-puppet mapping (src/control.ts). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAND_X, LIFT_FROM, MAX_LIFT, SLACK, FOLD_AT, STRAIGHT_AT, MotionMeter, fingerAmount, handMotion, handToPose, isSpinPinch, restPose } from '../src/control.ts';
import { MAX_JUMP } from '../src/puppets.ts';

const MAN_HOME = { x: 580, y: 1000 };
const MAN_RANGE = [460, 960];
const LADY_HOME = { x: 1020, y: 1000 };
const LADY_RANGE = [640, 1140];

const hand = (over = {}) => ({
  cx: 0.3, cy: 0.5, pinch: 1, size: 0.2, ...over,
  fingers: { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1, ...over.fingers },
});
const man = (h) => handToPose(h, MAN_HOME, MAN_RANGE, HAND_X.left);

test('a palm at a quarter and at three quarters of the picture puts each puppet near home', () => {
  // The old mapping pinned both puppets at the outer end of their range here
  assert.ok(Math.abs(man(hand({ cx: 0.25 })).cx - MAN_HOME.x) < 40);
  const lady = handToPose(hand({ cx: 0.75 }), LADY_HOME, LADY_RANGE, HAND_X.right);
  assert.ok(Math.abs(lady.cx - LADY_HOME.x) < 40);
});

test('the puppet reaches both ends of its range and never leaves it', () => {
  assert.equal(man(hand({ cx: 0 })).cx, 460);
  assert.equal(man(hand({ cx: HAND_X.left[1] })).cx, 960);
  assert.equal(man(hand({ cx: 1 })).cx, 960);
});

test('crossed palms cross the puppets: the man follows the palm now on the right, past the lady', () => {
  // Of two hands, the one on the left of the picture is the man's. When the palms swap sides he takes the other one.
  const manNow = man(hand({ cx: 0.7 })).cx;
  const ladyNow = handToPose(hand({ cx: 0.3 }), LADY_HOME, LADY_RANGE, HAND_X.right).cx;
  assert.ok(manNow > ladyNow, `man ${manNow} should be right of lady ${ladyNow}`);
});

test('a hand at any normal height leaves the puppet standing', () => {
  for (const cy of [LIFT_FROM, 0.45, 0.6, 0.8, 1]) assert.equal(man(hand({ cy })).cy, MAN_HOME.y + SLACK);
});

test('raising the palm above LIFT_FROM lifts the puppet, by at most MAX_LIFT', () => {
  const higher = man(hand({ cy: 0.15 })).cy;
  const top = man(hand({ cy: 0 })).cy;
  assert.ok(higher < MAN_HOME.y + SLACK);
  assert.ok(top < higher);
  assert.equal(top, MAN_HOME.y + SLACK - MAX_LIFT);
  assert.ok(MAN_HOME.y - top <= MAX_JUMP, 'stays under the head-string limit');
});

test('fingers up lower the arms and keep head and waist upright; folded, the opposite', () => {
  const up = man(hand());
  assert.deepEqual([up.armLeft, up.armRight, up.head, up.waist], [0, 0, 1, 1]);
  const folded = man(hand({ fingers: { index: 0, middle: 0, ring: 0, pinky: 0 } }));
  assert.deepEqual([folded.armLeft, folded.armRight, folded.head, folded.waist], [1, 1, 0, 0]);
});

test('the rest pose is an open hand at a normal height, at home', () => {
  assert.deepEqual(restPose(MAN_HOME), { cx: MAN_HOME.x, cy: MAN_HOME.y + SLACK, armLeft: 0, armRight: 0, head: 1, waist: 1 });
});

test('thumb on little finger with the other fingers up spins; a closed fist does not', () => {
  assert.equal(isSpinPinch(hand({ pinch: 0.2, fingers: { pinky: 0.4 } })), true);
  assert.equal(isSpinPinch(hand({ pinch: 0.2, fingers: { thumb: 0.2, index: 0, middle: 0, ring: 0, pinky: 0 } })), false);
  assert.equal(isSpinPinch(hand({ pinch: 0.5 })), false);
});

test('finger reading: dead zones at both ends, a smooth rise in between', () => {
  assert.equal(fingerAmount(0), 0);
  assert.equal(fingerAmount(FOLD_AT), 0);
  assert.equal(fingerAmount(STRAIGHT_AT), 1);
  assert.equal(fingerAmount(1), 1);
  // A relaxed ring or little finger (slightly curled) still reads as nearly straight, so the puppet stays upright
  assert.ok(fingerAmount(0.65) > 0.95);
  let last = 0;
  for (let v = 0; v <= 1; v += 0.01) {
    const a = fingerAmount(v);
    assert.ok(a >= last, `rises at ${v}`);
    last = a;
  }
});

// Feeds the meter the way main.ts does: a hand reading every 40 ms, a frame every 1/60 s. Returns the most energy seen.
function meterRun(meter, handAt, from, seconds) {
  let prev = handAt(from);
  let next = from + 0.04;
  let most = 0;
  for (let i = 1; i <= seconds * 60; i++) {
    const t = from + i / 60;
    while (next <= t) {
      const h = handAt(next);
      meter.add(handMotion(prev, h));
      prev = h;
      next += 0.04;
    }
    most = Math.max(most, meter.update(1 / 60));
  }
  return most;
}
// Repeatable random numbers from 0 to 1, so the tests are the same every run
const random = (seed) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

test('a still hand, even with the tracker\'s jitter, does not start the groove', () => {
  const rnd = random(1);
  const jitter = (amount) => amount * (rnd() - 0.5) * 2;
  const still = () => hand({
    cx: 0.3 + jitter(0.002), cy: 0.5 + jitter(0.002),
    fingers: { thumb: 0.9 + jitter(0.01), index: 0.9 + jitter(0.01), middle: 0.9 + jitter(0.01), ring: 0.8 + jitter(0.01), pinky: 0.8 + jitter(0.01) },
  });
  assert.equal(meterRun(new MotionMeter(), still, 0, 3), 0);
});

test('deliberate moves (two fingers folding, or walking the puppet across) do not start the groove', () => {
  const fold = (t) => hand({ fingers: { index: 1 - Math.min(t / 0.3, 1), middle: 1 - Math.min(t / 0.3, 1) } });
  assert.equal(meterRun(new MotionMeter(), fold, 0, 2), 0);
  const walk = (t) => hand({ cx: 0.1 + 0.4 * Math.min(t, 1) });
  assert.equal(meterRun(new MotionMeter(), walk, 0, 2), 0);
});

test('waving and wiggling at random brings the whole groove in within a second, and it dies down after', () => {
  const wild = (t) => hand({
    cx: 0.3 + 0.12 * Math.sin(t * 9), cy: 0.5 + 0.08 * Math.sin(t * 7),
    fingers: {
      thumb: 0.6 + 0.3 * Math.sin(t * 14), index: 0.5 + 0.4 * Math.sin(t * 17 + 1), middle: 0.5 + 0.4 * Math.sin(t * 13 + 2),
      ring: 0.5 + 0.35 * Math.sin(t * 15 + 3), pinky: 0.5 + 0.35 * Math.sin(t * 19 + 4),
    },
  });
  const meter = new MotionMeter();
  assert.ok(meterRun(meter, wild, 0, 1) > 0.8, `energy ${meter.energy}`);
  meterRun(meter, () => hand(), 1, 3);
  assert.ok(meter.energy < 0.1, `still at ${meter.energy}`);
  meter.reset();
  assert.equal(meter.energy, 0);
});

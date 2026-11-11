// Puppet physics (src/puppets.ts). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Puppet, MAN, LADY, STEP_SECONDS, FLOOR_Y, MAX_JUMP } from '../src/puppets.ts';
import { SLACK, MAX_LIFT } from '../src/control.ts';

// follow() runs once per display frame (60 Hz), step() at 120 Hz
function run(puppet, pose, seconds, k) {
  for (let i = 0; i < seconds / STEP_SECONDS; i++) {
    if (i % 2 === 0) puppet.follow(pose, k);
    puppet.step();
  }
}
const finite = (puppet) => Object.values(puppet.joints).every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

for (const [name, spec, homeX] of [['man', MAN, 580], ['lady', LADY, 1020]]) {
  test(`${name}: standing with slack strings keeps the hem on the floor`, () => {
    const p = new Puppet(spec, homeX);
    run(p, { cx: homeX, cy: p.home.y + 18, armLeft: 0, armRight: 0, head: 1, waist: 1 }, 2, 0.12);
    assert.ok(finite(p));
    assert.ok(Math.abs(p.joints.waist.y - (FLOOR_Y - spec.hemY)) < 2, `waist at ${p.joints.waist.y}`);
  });

  // The end of a session: cut strings let the raised arms fall, the floor still holds the hem, and the arms hang up again
  test(`${name}: cut strings let the arms fall, and the arms hang back up when the strings are reattached`, () => {
    const p = new Puppet(spec, homeX);
    const pose = { cx: homeX, cy: p.home.y + 18, armLeft: 0.6, armRight: 0.6, head: 1, waist: 1 };
    run(p, pose, 2, 0.12);
    const raised = p.joints.lh.y;
    p.cutStrings(true);
    run(p, pose, 1.5, 0.12);
    assert.ok(finite(p));
    assert.ok(p.joints.lh.y > raised + 20, `hand fell from ${raised} to ${p.joints.lh.y}`);
    assert.ok(Math.abs(p.joints.waist.y - (FLOOR_Y - spec.hemY)) < 2, `waist at ${p.joints.waist.y}`);
    p.cutStrings(false);
    run(p, pose, 2, 0.12);
    assert.ok(Math.abs(p.joints.lh.y - raised) < 30, `hand back at ${p.joints.lh.y}, was ${raised}`);
  });

  // The worst the app can do: strings jumping between rest and the highest lift the hand mapping reaches,
  // arms flung up, a hop on top, followed at the fastest rate main.ts uses (the circle dance, 25/s),
  // at 60 fps and at the slowest frame the loop allows (dt is clamped to 0.05 s, so 20 fps).
  // Strings teleported in a single frame (k = 1) can beat the clamp by about 30; nothing in the app does that.
  for (const fps of [60, 20]) {
    test(`${name}: sudden yanks at ${fps} fps never throw it past the head-string limit`, () => {
      const p = new Puppet(spec, homeX);
      const crownOnFloor = FLOOR_Y - spec.hemY + spec.crownY;
      const low = { cx: homeX - 120, cy: p.home.y + SLACK, armLeft: 0, armRight: 0, head: 1, waist: 1 };
      const high = { cx: homeX + 120, cy: p.home.y + SLACK - MAX_LIFT, armLeft: 1, armRight: 1, head: 0, waist: 0 };
      const stepsPerFrame = 120 / fps;
      const k = 1 - Math.exp(-25 / fps);
      let highest = Infinity;
      for (let i = 0; i < 4 / STEP_SECONDS; i++) {
        const ms = i * STEP_SECONDS * 1000;
        const up = Math.floor(i / 60) % 2 === 0;
        if (i % 60 === 0 && up) p.startJump(ms);
        p.updateJump(ms);
        // The real frame time goes to follow(), so its springs move as fast as they would in the app
        if (i % stepsPerFrame === 0) p.follow(up ? high : low, k, 1 / fps);
        p.step();
        assert.ok(finite(p), `step ${i}`);
        highest = Math.min(highest, p.joints.crown.y);
      }
      assert.ok(highest >= crownOnFloor - MAX_JUMP - 0.5, `crown reached ${highest}, limit ${crownOnFloor - MAX_JUMP}`);
    });
  }
}

test('a jump rises, lands, and is ready again', () => {
  const p = new Puppet(MAN, 580);
  assert.equal(p.startJump(0), true);
  assert.equal(p.startJump(100), false, 'no second jump mid-air');
  p.updateJump(225);
  assert.ok(p.jumpLift > 60);
  p.updateJump(450);
  assert.equal(p.jumpLift, 0);
  assert.equal(p.startJump(500), true);
});

test('a bent finger bows the head smoothly: it eases in, bobs a little past, and settles', () => {
  const p = new Puppet(MAN, 580);
  const pose = { cx: 580, cy: p.home.y + SLACK, armLeft: 0, armRight: 0, head: 0, waist: 1 };
  const k = 1 - Math.exp(-8 / 60);
  p.follow(pose, k, 1 / 60);
  assert.ok(p.nod > 0 && p.nod < 0.1, `first frame ${p.nod}`);
  let most = 0;
  for (let i = 0; i < 120; i++) {
    p.follow(pose, k, 1 / 60);
    most = Math.max(most, p.nod);
  }
  assert.ok(most > 1 && most <= 1.1, `overshoot ${most}`);
  assert.ok(Math.abs(p.nod - 1) < 0.02, `settled at ${p.nod}`);
});

test('a bow goes down smoothly, dips a little past, rises without rocking back, and the head comes up last', () => {
  const p = new Puppet(LADY, 1020);
  const down = { cx: 1020, cy: p.home.y + SLACK, armLeft: 0, armRight: 0, head: 1, waist: 0 };
  const up = { ...down, waist: 1 };
  const k = 1 - Math.exp(-8 / 60);
  let most = 0;
  for (let i = 0; i < 90; i++) {
    p.follow(down, k, 1 / 60);
    most = Math.max(most, p.bow);
  }
  assert.ok(most > 1 && most <= 1.1, `dip ${most}`);
  assert.ok(Math.abs(p.bow - 1) < 0.03, `bowed to ${p.bow}`);
  let least = 1;
  let headLast = false;
  for (let i = 0; i < 120; i++) {
    p.follow(up, k, 1 / 60);
    least = Math.min(least, p.bow);
    if (p.bow < 0.5 && p.bowLag > p.bow + 0.1) headLast = true;
  }
  assert.ok(least > -0.03, `leaned back to ${least}`);
  assert.ok(headLast, 'the head should still be down as the body comes up');
  assert.ok(Math.abs(p.bow) < 0.02 && Math.abs(p.bowLag) < 0.03, `settled at ${p.bow}, head ${p.bowLag}`);
});

test('the head tilt follows the groove, and goes upright again without it', () => {
  const p = new Puppet(LADY, 1020);
  const plain = { cx: 1020, cy: p.home.y + SLACK, armLeft: 0, armRight: 0, head: 1, waist: 1 };
  const k = 1 - Math.exp(-8 / 60);
  for (let i = 0; i < 120; i++) p.follow({ ...plain, tilt: 0.8 }, k, 1 / 60);
  assert.ok(Math.abs(p.tilt - 0.8) < 0.02, `tilt ${p.tilt}`);
  for (let i = 0; i < 120; i++) p.follow(plain, k, 1 / 60);
  assert.ok(Math.abs(p.tilt) < 0.02, `tilt ${p.tilt}`);
});

test('springs behave the same at 20 fps as at 60 fps', () => {
  const nodAfter = (fps) => {
    const p = new Puppet(LADY, 1020);
    const pose = { cx: 1020, cy: p.home.y + SLACK, armLeft: 1, armRight: 0, head: 0, waist: 1 };
    for (let i = 0; i < fps * 0.3; i++) p.follow(pose, 1 - Math.exp(-8 / fps), 1 / fps);
    return p.nod;
  };
  assert.ok(Math.abs(nodAfter(60) - nodAfter(20)) < 0.01);
});

// The kathputli groove (src/dance.ts). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grooveAt, finaleAt, BEAT_HZ_WILD, HOP, SWAY, PHRASE_BEATS, FINALE_BEAT } from '../src/dance.ts';
import { Puppet, MAN, LADY, STEP_SECONDS, FLOOR_Y, MAX_JUMP } from '../src/puppets.ts';
import { SLACK } from '../src/control.ts';

const groove = () => ({ lift: 0, sway: 0, tilt: 0, armLeft: 0, armRight: 0, head: 1, waist: 1 });
const finite = (puppet) => Object.values(puppet.joints).every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

test('every part of the groove stays in range, for both puppets', () => {
  for (const dir of [-1, 1]) {
    const g = groove();
    for (let b = 0; b < PHRASE_BEATS * 2; b += 0.01) {
      grooveAt(b, dir, g);
      for (const v of [g.armLeft, g.armRight, g.head, g.waist]) assert.ok(v >= 0 && v <= 1, `${v} at beat ${b}`);
      assert.ok(g.lift >= 0 && g.lift <= HOP, `lift ${g.lift} at beat ${b}`);
      assert.ok(Math.abs(g.sway) <= SWAY * 1.4 + 1e-9, `sway ${g.sway} at beat ${b}`);
      assert.ok(Math.abs(g.tilt) <= 1 + 1e-9, `tilt ${g.tilt} at beat ${b}`);
    }
  }
});

test('it lands on every beat and is highest between them, strong beats higher', () => {
  const g = groove();
  for (let beat = 0; beat < PHRASE_BEATS * 2; beat++) assert.ok(grooveAt(beat, 1, g).lift < 1e-9, `beat ${beat}`);
  assert.ok(Math.abs(grooveAt(0.5, 1, g).lift - HOP) < 1e-9);
  assert.ok(grooveAt(1.5, 1, g).lift < HOP * 0.7);
});

test('the man and the lady dance as mirror images', () => {
  const man = groove();
  const lady = groove();
  for (let b = 0; b < PHRASE_BEATS * 2; b += 0.05) {
    grooveAt(b, -1, man);
    grooveAt(b, 1, lady);
    assert.ok(Math.abs(man.sway + lady.sway) < 1e-9 && Math.abs(man.tilt + lady.tilt) < 1e-9, `beat ${b}`);
    assert.equal(man.armLeft, lady.armRight);
    assert.equal(man.armRight, lady.armLeft);
    assert.equal(man.lift, lady.lift);
  }
});

test('the steps and head tilt never jump, between figures or phrases', () => {
  const g = groove();
  grooveAt(0, 1, g);
  let sway = g.sway;
  let tilt = g.tilt;
  for (let i = 1; i < PHRASE_BEATS * 2 * 1000; i++) {
    grooveAt(i / 1000, 1, g);
    assert.ok(Math.abs(g.sway - sway) < 0.5, `sway jumps at beat ${i / 1000}`);
    assert.ok(Math.abs(g.tilt - tilt) < 0.02, `tilt jumps at beat ${i / 1000}`);
    sway = g.sway;
    tilt = g.tilt;
  }
});

test('each phrase ends in a twirl, or every other phrase in two hops', () => {
  const moves = [];
  for (let beat = 0; beat < PHRASE_BEATS * 2; beat++) {
    const move = finaleAt(beat);
    if (move) moves.push(`${beat} ${move}`);
  }
  assert.deepEqual(moves, [`${FINALE_BEAT} twirl`, `${PHRASE_BEATS + FINALE_BEAT} hop`, `${PHRASE_BEATS + FINALE_BEAT + 2} hop`]);
});

// The whole groove as main.ts dances it, at the wild tempo, with its twirls and hops, followed at the groove's rate
for (const [name, spec, homeX, dir] of [['man', MAN, 580, -1], ['lady', LADY, 1020, 1]]) {
  for (const fps of [60, 20]) {
    test(`${name}: the groove at ${fps} fps stays under the head-string limit and really leaves the floor`, () => {
      const p = new Puppet(spec, homeX);
      const g = groove();
      const pose = { cx: homeX, cy: p.home.y + SLACK, armLeft: 0, armRight: 0, head: 1, waist: 1, tilt: 0 };
      const crownOnFloor = FLOOR_Y - spec.hemY + spec.crownY;
      const standing = FLOOR_Y - spec.hemY;
      const stepsPerFrame = 120 / fps;
      const k = 1 - Math.exp(-18 / fps);
      let beats = 0;
      let highest = Infinity;
      let bounce = 0;   // how high the waist rose in the first figure, which has no hops
      for (let i = 0; i < 20 / STEP_SECONDS; i++) {
        if (i % stepsPerFrame === 0) {
          const ms = i * STEP_SECONDS * 1000;
          const before = Math.floor(beats);
          beats += BEAT_HZ_WILD / fps;
          const beat = Math.floor(beats);
          if (beat !== before) {
            const move = finaleAt(beat);
            if (move === 'twirl') p.startTwirl(ms);
            if (move === 'hop') p.startJump(ms);
          }
          grooveAt(beats, dir, g);
          pose.cx = homeX + g.sway;
          pose.cy = p.home.y + SLACK - (p.jumping ? 0 : g.lift);
          pose.armLeft = g.armLeft;
          pose.armRight = g.armRight;
          pose.head = g.head;
          pose.waist = g.waist;
          pose.tilt = g.tilt;
          p.follow(pose, k, 1 / fps);
          p.updateTwirl(ms);
          p.updateJump(ms);
        }
        p.step();
        assert.ok(finite(p), `step ${i}`);
        highest = Math.min(highest, p.joints.crown.y);
        if (beats % PHRASE_BEATS < 4) bounce = Math.max(bounce, standing - p.joints.waist.y);
      }
      assert.ok(highest >= crownOnFloor - MAX_JUMP - 0.5, `crown reached ${highest}, limit ${crownOnFloor - MAX_JUMP}`);
      assert.ok(bounce > 10, `bounced only ${bounce}`);
    });
  }
}

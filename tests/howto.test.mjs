// The How-to-play card timing (src/howtoTiming.ts). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { howToOpenAt, HOW_TO_WINDOWS } from '../src/howtoTiming.ts';

test('the cards open at 1-11 s, 30-40 s and 60-70 s of a session, and nowhere else', () => {
  assert.equal(howToOpenAt(0), false);
  assert.equal(howToOpenAt(999), false);
  assert.equal(howToOpenAt(1000), true);
  assert.equal(howToOpenAt(10999), true);
  assert.equal(howToOpenAt(11000), false);
  assert.equal(howToOpenAt(29999), false);
  assert.equal(howToOpenAt(30000), true);
  assert.equal(howToOpenAt(39999), true);
  assert.equal(howToOpenAt(40000), false);
  assert.equal(howToOpenAt(59999), false);
  assert.equal(howToOpenAt(60000), true);
  assert.equal(howToOpenAt(69999), true);
  assert.equal(howToOpenAt(70000), false);
  assert.equal(howToOpenAt(89000), false);
});

test('every window ends inside the 90 s session (SESSION_SECONDS in src/main.ts)', () => {
  assert.ok(HOW_TO_WINDOWS.every(([from, to]) => from < to && to <= 90000));
});

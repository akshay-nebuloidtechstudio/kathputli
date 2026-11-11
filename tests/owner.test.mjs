import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Owner, OWNER_GRACE_MS } from '../src/owner.ts';

// A face box is about square in pixels, so on a 4:3 camera its height share is 4/3 of its width share
const face = (cx, cy = 0.3, size = 0.15) => ({ cx, cy, size, h: size * 4 / 3 });

test('with the face check off, every hand is taken and nobody is held', () => {
  const o = new Owner();
  assert.deepEqual(o.update(0, null, [{ cx: 0.2, cy: 0.3 }, { cx: 0.8, cy: 0.3 }]), [true, true]);
});

test('the first face with a hand beside it owns the hands; a hand beside another face is ignored', () => {
  const o = new Owner();
  const faces = [face(0.3), face(0.75)];
  assert.deepEqual(o.update(0, faces, [{ cx: 0.25, cy: 0.2 }, { cx: 0.8, cy: 0.2 }]), [true, false]);
  // Still his face in view a moment later: the bystander's hand stays out
  assert.deepEqual(o.update(100, faces, [{ cx: 0.25, cy: 0.2 }, { cx: 0.8, cy: 0.2 }]), [true, false]);
});

test('the owner\'s second hand, out to the side, still counts while his face is the nearest', () => {
  const o = new Owner();
  const faces = [face(0.3), face(0.8)];
  o.update(0, faces, [{ cx: 0.25, cy: 0.2 }]);
  assert.deepEqual(o.update(50, faces, [{ cx: 0.05, cy: 0.4 }, { cx: 0.9, cy: 0.2 }]), [true, false]);
});

test('a hand with no face beside it does not claim the puppets, a hand beside a face does', () => {
  const o = new Owner();
  // Only a stray hand far from the one face: nobody claims, and with no owner the hand is taken as before
  assert.deepEqual(o.update(0, [face(0.2)], [{ cx: 0.9, cy: 0.3 }]), [true]);
  // Now a face appears beside that hand: it claims, and the other face's hand is the one left out
  assert.deepEqual(o.update(10, [face(0.2), face(0.85)], [{ cx: 0.9, cy: 0.3 }, { cx: 0.25, cy: 0.3 }]), [true, false]);
});

test('with no face in view the hands are taken, as they were before the face check', () => {
  const o = new Owner();
  assert.deepEqual(o.update(0, [], [{ cx: 0.3, cy: 0.3 }, { cx: 0.7, cy: 0.3 }]), [true, true]);
});

test('while the owner\'s face is out of view, a hand beside someone else\'s face is not taken', () => {
  const o = new Owner();
  o.update(0, [face(0.3)], [{ cx: 0.3, cy: 0.3 }]);
  assert.deepEqual(o.update(500, [face(0.8)], [{ cx: 0.8, cy: 0.3 }]), [false]);
});

test('the owner is let go once his face has been gone for the grace period, then someone else can take over', () => {
  const o = new Owner();
  o.update(0, [face(0.3)], [{ cx: 0.3, cy: 0.3 }]);
  // Gone, but still within the grace: a hand beside a bystander is still refused
  assert.deepEqual(o.update(OWNER_GRACE_MS - 100, [face(0.8)], [{ cx: 0.8, cy: 0.3 }]), [false]);
  // Gone past the grace: the bystander's hand claims the hands
  assert.deepEqual(o.update(OWNER_GRACE_MS + 100, [face(0.8)], [{ cx: 0.8, cy: 0.3 }]), [true]);
  // And now the first person's hand is the one left out
  assert.deepEqual(o.update(OWNER_GRACE_MS + 200, [face(0.8), face(0.3)], [{ cx: 0.8, cy: 0.3 }, { cx: 0.3, cy: 0.3 }]), [true, false]);
});

test('the owner\'s face coming back within the grace keeps him in charge', () => {
  const o = new Owner();
  o.update(0, [face(0.3)], [{ cx: 0.3, cy: 0.3 }]);
  o.update(1000, [], [{ cx: 0.3, cy: 0.3 }]);
  // His face is back a little way over, with a stranger beside him
  assert.deepEqual(o.update(1200, [face(0.33), face(0.8)], [{ cx: 0.8, cy: 0.3 }, { cx: 0.3, cy: 0.3 }]), [false, true]);
});

test('a face flicker with a bystander in frame does not drop the owner\'s hand', () => {
  const o = new Owner();
  o.update(0, [face(0.3)], [{ cx: 0.3, cy: 0.3 }]);
  // His face is missed for a reading; a stranger's face is in frame; his palm has moved a little
  assert.deepEqual(o.update(50, [face(0.8)], [{ cx: 0.32, cy: 0.3 }]), [true]);
  // A stranger's palm far from his last palms is still refused in the same reading
  assert.deepEqual(o.update(100, [face(0.8)], [{ cx: 0.85, cy: 0.3 }, { cx: 0.32, cy: 0.3 }]), [false, true]);
});

test('a fast head turn of more than one face width does not drop the owner\'s hand', () => {
  const o = new Owner();
  o.update(0, [face(0.3)], [{ cx: 0.3, cy: 0.3 }]);
  // His face jumps 0.18 of the picture (1.2 face widths) in one reading, with a stranger in frame
  assert.deepEqual(o.update(50, [face(0.48), face(0.85)], [{ cx: 0.45, cy: 0.3 }, { cx: 0.85, cy: 0.3 }]), [true, false]);
});

test('a face further back cannot take the hands, even with a hand up first; the person at the front can', () => {
  const o = new Owner();
  const front = face(0.3, 0.3, 0.2);
  const back = face(0.75, 0.25, 0.1);
  // Only the bystander behind has a hand up: it is refused, and nobody owns the hands yet
  assert.deepEqual(o.update(0, [front, back], [{ cx: 0.8, cy: 0.3 }]), [false]);
  // The person at the front raises a hand: they take the hands, and the bystander's hand stays out
  assert.deepEqual(o.update(50, [front, back], [{ cx: 0.8, cy: 0.3 }, { cx: 0.25, cy: 0.35 }]), [false, true]);
});

test('when two people at the front raise a hand together, the nearer (bigger) face takes the hands', () => {
  const o = new Owner();
  const faces = [face(0.3, 0.3, 0.15), face(0.7, 0.3, 0.18)];
  assert.deepEqual(o.update(0, faces, [{ cx: 0.25, cy: 0.3 }, { cx: 0.75, cy: 0.3 }]), [false, true]);
});

test('a hand is matched to a face by up and down as well as across', () => {
  const o = new Owner();
  const mine = face(0.3, 0.3, 0.15);
  const other = face(0.55, 0.15, 0.12);
  o.update(0, [mine, other], [{ cx: 0.3, cy: 0.4 }]);
  // His hand out to the side and low sits right under the other face, but much nearer his own in face sizes
  assert.deepEqual(o.update(50, [mine, other], [{ cx: 0.55, cy: 0.65 }]), [true]);
});

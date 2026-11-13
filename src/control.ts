// How a tracked hand becomes a puppet pose. Pure functions, so tests/control.test.mjs can check them without a browser.

import type { HandPose, Side } from './hands';
import type { Pose } from './puppets';

type Point = { x: number; y: number };

// Each puppet crosses its whole stage range while the palm crosses 80% of the camera picture (10% to 90%), so a palm
// at 30% (man) or 70% (lady) puts that puppet near home. Both use the whole picture, so when the palms cross, the puppets cross too.
export const HAND_X: Record<Side, [number, number]> = { left: [0.1, 0.9], right: [0.1, 0.9] };
// The puppet stands at any normal hand height and only lifts once the palm is above this (0 is the top of the picture)
export const LIFT_FROM = 0.3;
// The most a raised palm pulls the strings up. The first SLACK of it only takes up the slack the puppet stands with,
// so the hem keeps touching the floor while the hand is at a normal height.
export const MAX_LIFT = 80;
export const SLACK = 18;
// Thumb tip to little-finger tip, in palm sizes: under PINCH_CLOSED spins, over PINCH_OPEN arms the next spin
export const PINCH_CLOSED = 0.32;
export const PINCH_OPEN = 0.55;
// A finger reads as up above this
const FINGER_UP = 0.5;
// Fingers rarely read fully straight or fully folded, and a relaxed hand curls the ring and little fingers a bit.
// So a finger counts as fully folded below FOLD_AT and fully straight above STRAIGHT_AT, with a smooth ease in between:
// a relaxed hand leaves the puppet still, and each move still reaches its full size.
export const FOLD_AT = 0.25;
export const STRAIGHT_AT = 0.7;

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

export function fingerAmount(straightness: number): number {
  const t = clamp((straightness - FOLD_AT) / (STRAIGHT_AT - FOLD_AT), 0, 1);
  return t * t * (3 - 2 * t);
}

export function handToPose(hand: HandPose, home: Point, rangeX: [number, number], handX: [number, number]): Pose {
  const across = clamp((hand.cx - handX[0]) / (handX[1] - handX[0]), 0, 1);
  const lift = clamp((LIFT_FROM - hand.cy) / LIFT_FROM, 0, 1) * MAX_LIFT;
  return {
    cx: rangeX[0] + (rangeX[1] - rangeX[0]) * across,
    cy: home.y + SLACK - lift,
    // Index and middle work the arms inverted: a finger held up lowers the arm, a folded finger raises it
    armLeft: 1 - fingerAmount(hand.fingers.index),
    armRight: 1 - fingerAmount(hand.fingers.middle),
    // Folding the little finger bows the head, folding the ring finger bows the waist
    head: fingerAmount(hand.fingers.pinky),
    waist: fingerAmount(hand.fingers.ring),
  };
}

// In a session a puppet whose hand is gone stands at home, the same as an open hand at a normal height
export function restPose(home: Point): Pose {
  return { cx: home.x, cy: home.y + SLACK, armLeft: 0, armRight: 0, head: 1, waist: 1 };
}

// How far each puppet's body and hands reach across the floor from its middle (stage units), for depthGap().
// Both wear the blueprint's wide skirt (hem radius 200), and the hands reach about 150 out on their ropes.
// Together they must stay under the 440 gap between the homes, so the puppets stand on one plane at rest.
export const MAN_REACH = 210;
export const LADY_REACH = 210;

// How far apart in depth (z, towards the camera) the two puppets must stand so their bodies and hands never meet.
// Each is a disc on the floor (x across, z towards the camera). Where the discs overlap in x, they step apart in depth
// until the discs just touch; main.ts gives the lady half the gap in front and the man half behind. 0 when they are clear.
export function depthGap(manX: number, ladyX: number): number {
  const reach = MAN_REACH + LADY_REACH;
  const dx = Math.abs(ladyX - manX);
  if (dx >= reach) return 0;
  return Math.sqrt(reach * reach - dx * dx);
}

// How hard a hand is moving, which decides how much of the groove (src/dance.ts) the puppet dances.
// Palm travel counts PALM_MOTION times, as the palm moves less than the fingers; each finger's change counts as it is.
// A deliberate move (a finger or two, or walking the puppet across) stays under CALM_MOTION per second;
// waving and wiggling at random goes over it, and from WILD_MOTION up the puppet dances the whole groove.
// Guessed from the smoothed readings, not yet tuned with a real hand.
export const PALM_MOTION = 6;
export const CALM_MOTION = 3;
export const WILD_MOTION = 9;
// The motion is averaged over about this long (s); the groove builds up at ENERGY_UP and dies down at ENERGY_DOWN (per s)
const MOTION_SECONDS = 0.6;
const ENERGY_UP = 4;
const ENERGY_DOWN = 1.5;

export function handMotion(a: HandPose, b: HandPose): number {
  const f = a.fingers;
  const g = b.fingers;
  return PALM_MOTION * (Math.abs(b.cx - a.cx) + Math.abs(b.cy - a.cy))
    + Math.abs(g.thumb - f.thumb) + Math.abs(g.index - f.index) + Math.abs(g.middle - f.middle)
    + Math.abs(g.ring - f.ring) + Math.abs(g.pinky - f.pinky);
}

// Fed with handMotion() at each reading and updated every frame. No allocations, as it runs every frame.
export class MotionMeter {
  // Motion per second, averaged
  rate = 0;
  // 0 for a still or deliberate hand, 1 for wild random moves
  energy = 0;
  private pending = 0;

  add(motion: number): void {
    this.pending += motion;
  }

  update(dt: number): number {
    if (dt <= 0) return this.energy;
    const keep = Math.exp(-dt / MOTION_SECONDS);
    this.rate = this.rate * keep + (this.pending / dt) * (1 - keep);
    this.pending = 0;
    const target = clamp((this.rate - CALM_MOTION) / (WILD_MOTION - CALM_MOTION), 0, 1);
    const speed = target > this.energy ? ENERGY_UP : ENERGY_DOWN;
    this.energy += (target - this.energy) * (1 - Math.exp(-dt * speed));
    return this.energy;
  }

  reset(): void {
    this.rate = 0;
    this.energy = 0;
    this.pending = 0;
  }
}

// Thumb on the little finger with the other three fingers up. A closed fist brings those two tips together too,
// so without the three fingers it would spin the puppet.
export function isSpinPinch(hand: HandPose): boolean {
  const f = hand.fingers;
  return hand.pinch < PINCH_CLOSED && f.index > FINGER_UP && f.middle > FINGER_UP && f.ring > FINGER_UP;
}

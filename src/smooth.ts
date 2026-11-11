import type { HandPose } from './hands';

// A hand held still gets heavy smoothing, so camera shake never reaches the puppet.
// A hand moving fast gets little, so the puppet doesn't lag behind it.
// minCutoff sets the shake guard for a still hand. beta sets how fast the smoothing lets go once the hand moves:
// it was 5, and 8 cuts the lag on slow moves without touching a still hand. Set it back to 5 if moving hands look shaky.
const POSITION = { minCutoff: 0.8, beta: 8 };
const FINGER = { minCutoff: 1.5, beta: 1.5 };
const SPEED_CUTOFF = 1;
// After this long without a reading the hand starts fresh, instead of smoothing from where it was
const RESET_MS = 500;

const alpha = (cutoff: number, dt: number): number => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

// A One Euro filter
class Filter {
  private value = 0;
  private speed = 0;
  private started = false;
  private readonly minCutoff: number;
  private readonly beta: number;

  constructor({ minCutoff, beta }: { minCutoff: number; beta: number }) {
    this.minCutoff = minCutoff;
    this.beta = beta;
  }

  reset(): void {
    this.started = false;
  }

  next(v: number, dt: number): number {
    if (!this.started) {
      this.started = true;
      this.value = v;
      this.speed = 0;
      return v;
    }
    this.speed += alpha(SPEED_CUTOFF, dt) * ((v - this.value) / dt - this.speed);
    this.value += alpha(this.minCutoff + this.beta * Math.abs(this.speed), dt) * (v - this.value);
    return this.value;
  }
}

export class PoseSmoother {
  private last = -Infinity;
  private readonly cx = new Filter(POSITION);
  private readonly cy = new Filter(POSITION);
  private readonly thumb = new Filter(FINGER);
  private readonly index = new Filter(FINGER);
  private readonly middle = new Filter(FINGER);
  private readonly ring = new Filter(FINGER);
  private readonly pinky = new Filter(FINGER);
  private readonly pinch = new Filter(FINGER);

  smooth(pose: HandPose, now: number): HandPose {
    const gap = now - this.last;
    this.last = now;
    if (gap > RESET_MS) {
      for (const f of [this.cx, this.cy, this.thumb, this.index, this.middle, this.ring, this.pinky, this.pinch]) f.reset();
    }
    const dt = Math.max(gap, 1) / 1000;
    const { fingers } = pose;
    return {
      cx: this.cx.next(pose.cx, dt),
      cy: this.cy.next(pose.cy, dt),
      fingers: {
        thumb: this.thumb.next(fingers.thumb, dt),
        index: this.index.next(fingers.index, dt),
        middle: this.middle.next(fingers.middle, dt),
        ring: this.ring.next(fingers.ring, dt),
        pinky: this.pinky.next(fingers.pinky, dt),
      },
      pinch: this.pinch.next(pose.pinch, dt),
      size: pose.size,
    };
  }
}

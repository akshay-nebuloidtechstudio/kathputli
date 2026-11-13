// Puppet physics: joints, strings and the twirl. puppet3d.ts draws the result.

const U = 1640;
const PALM = 0.11 * U;
const ITERATIONS = 10;
const TWIRL_SECONDS = 1.6;
const JUMP_SECONDS = 0.45;
// A hop stays well under MAX_JUMP (110), so it never fights the hard head-string clamp
const JUMP_HEIGHT = 70;
const MAX_RISE = 60;
const MAX_TORSO_TILT = 0.22;
const MAX_HEAD_TILT = 0.3;
const AIR_DRAG = 0.975;
const HEM_SPRING = 120;
const HEM_DAMPING = 9;
const HEM_MAX_SWING = 50;
const MAX_YAW = 0.6;
const MIN_X = 4;
const MAX_X = 1596;
// Finger moves ride on damped springs, so they ease in and out instead of starting with a jerk.
// The arms are nearly critically damped; head and waist bob a little past their mark, like a wooden puppet's.
const ARM_HZ = 3.2;
const ARM_DAMPING = 0.8;
const BEND_HZ = 2.4;
const BEND_DAMPING = 0.55;
// A bow dips a little past its mark on the way down, but comes back up firmly, without rocking backwards
const BOW_RISE_DAMPING = 0.8;
// The head follows the bow a moment late (bowLag): it tucks in at the bottom and is the last to come up
const BOW_LAG_HZ = 1.7;
const BOW_LAG_DAMPING = 0.7;
// The groove's head tilt, loose enough to wobble a little, like a wooden head
const TILT_HZ = 2.2;
const TILT_DAMPING = 0.45;
// Springs advance in steps this small, so they behave the same at any frame rate
const SPRING_STEP = 1 / 120;
// Flourishes: the arms lift this far during a hop, and this far during a twirl
const JUMP_ARMS = 0.7;
const TWIRL_ARMS = 0.55;
// Speed given to the head and waist springs on landing a hop, so they bob once
const LAND_NOD = 2.5;
const LAND_BOW = 2;
// Depth (towards the camera) eases to where main.ts wants it. Critically damped, so it never overshoots into the other puppet
const DEPTH_HZ = 3;
const DEPTH_DAMPING = 1;

export const STEP_SECONDS = 1 / 120;
// The stage's front layer starts at y 1644. Up here the front of the hem and its bells stay clear of it.
export const FLOOR_Y = 1580;
// The jump limit, so the hem stays under the marked line: 110 units is 62 px at 1080p, and 126 would touch the line.
export const MAX_JUMP = 110;

type Point = { x: number; y: number };

// Where the strings are held. Fingers run from 0 (bent) to 1 (straight).
export interface Pose {
  cx: number;
  cy: number;
  armLeft: number;
  armRight: number;
  head: number;
  waist: number;
  // Head tilt to the side, -1 to 1 (+ towards stage right). Only the groove (src/dance.ts) sets it.
  tilt?: number;
}

type Joint = 'crown' | 'neck' | 'ls' | 'rs' | 'waist' | 'le' | 'lh' | 're' | 'rh';
type Anchor = 'head' | 'left' | 'right' | 'waist';
interface Particle extends Point { px: number; py: number; inv: number; }
interface Link { a: Joint; b: Joint; len: number; }
interface Rope { joint: Joint; anchor: Anchor; len: number; }

const TORSO: Joint[] = ['neck', 'ls', 'rs', 'waist'];
// What the floor holds up. Built once, because step() runs 120 times a second and must not allocate.
const ON_FLOOR: Joint[] = [...TORSO, 'crown'];
const ANCHORS: readonly Anchor[] = ['head', 'left', 'right', 'waist'];
const newAnchors = (): Record<Anchor, Point> => ({
  head: { x: 0, y: 0 }, left: { x: 0, y: 0 }, right: { x: 0, y: 0 }, waist: { x: 0, y: 0 },
});

// All positions are canvas pixels relative to the waist, measured from the reference art.
export interface PuppetSpec {
  crownY: number;
  neckY: number;
  shoulder: [number, number];
  elbow: [number, number];
  wrist: [number, number];
  hemY: number;
  // The skirt's length from the waist; the rest of hemY is the foot showing below it
  skirtY: number;
  hemRadius: number;
  waistHalf: number;
  bellPitch: number;
}

// Both puppets follow the "Kathputli Models – Complete Blueprint", measured from its front-view drawings (which are stockier than
// its cm labels): of the whole height the head (chin to the top of the turban or veil) is about 30%, chin to belt 23%,
// the skirt 35% and the foot 12%, and the skirt is about two thirds as wide as the puppet is tall.
// hemY is waist to floor (skirt and foot); skirtY is the skirt's own length, so the boot shows below its hem.
// neckY is the head joint, below the chin by the head's own neck (man 24, lady 32, from the head scales in puppet3d.ts),
// and crownY is neckY minus the look's headTop. Elbow and wrist rest where the drawn limbs reach, so the arms hardly stretch.
export const MAN: PuppetSpec = {
  crownY: -311,
  neckY: -116,
  shoulder: [64, -102],
  elbow: [78, -18],
  wrist: [78, 48],
  hemY: 280,
  skirtY: 205,
  // Narrower than hers: a close-fitting, straight-cut lower garment (his churidar and jama skirt) instead of a full bell
  hemRadius: 150,
  waistHalf: 38,
  bellPitch: 0.72,
};

export const LADY: PuppetSpec = {
  // The head sits 20 lower than before, which shortens her visible neck to about 80% and lowers her height
  crownY: -275,
  neckY: -87,
  shoulder: [62, -92],
  elbow: [78, -12],
  wrist: [79, 46],
  hemY: 280,
  // Her skirt reaches almost to the floor, so bare feet stay hidden until a spin lifts it
  skirtY: 262,
  hemRadius: 200,
  waistHalf: 38,
  bellPitch: 1,
};

const WEIGHT: Record<Joint, number> = {
  crown: 0.55, neck: 1, ls: 1, rs: 1, waist: 0.9, le: 1.4, lh: 1.6, re: 1.4, rh: 1.6,
};

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

interface Spring { x: number; v: number; }

// Moves a damped spring on by dt towards target and returns where it is. A module function, not a closure, as follow() runs every frame.
function springTo(s: Spring, target: number, hz: number, damping: number, dt: number): number {
  const w = 2 * Math.PI * hz;
  for (let left = dt; left > 1e-6; left -= SPRING_STEP) {
    const h = Math.min(left, SPRING_STEP);
    s.v += (w * w * (target - s.x) - 2 * damping * w * s.v) * h;
    s.x += s.v * h;
  }
  return s.x;
}
const ease = (p: number): number => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export class Puppet {
  readonly home: Point;
  readonly bellPitch: number;
  readonly spec: PuppetSpec;
  readonly joints = {} as Record<Joint, Particle>;
  readonly anchors: Record<Anchor, Point>;
  armed = true;
  jumpArmed = true;
  landed = false;   // set for one frame when a hop comes down, so main.ts can play the landing tik

  // Built once: step() and stayOnHeadString() run many times a second and must not allocate
  private allJoints: Particle[] = [];

  // What the 3D view reads each frame
  hemX: number;
  facing = 0;
  flare = 0;
  yaw = 0;
  nod = 0;
  bow = 0;
  bowLag = 0;
  tilt = 0;
  z = 0;      // depth towards the camera, eased by setDepth(): when the two pass, the lady is in front and the man behind

  private links: Link[] = [];
  private ropes: Rope[] = [];
  private torsoShape: { joint: Joint; x: number; y: number }[];
  private upperArm: number;
  private lowerArm: number;
  private armLift: number;
  private hemSpeed = 0;
  private twirlStart = -1;
  private jumpStart = -1;
  private jumpLift = 0;
  private jumpArms = 0;
  private cut = false;   // strings cut by cutStrings(): the ropes stop pulling, so gravity takes the puppet
  // Reused by follow() every frame, so it doesn't build a new object each time
  private target = newAnchors();
  private sprung: Pose = { cx: 0, cy: 0, armLeft: 0, armRight: 0, head: 1, waist: 1 };
  private armLeftSpring: Spring = { x: 0, v: 0 };
  private armRightSpring: Spring = { x: 0, v: 0 };
  private nodSpring: Spring = { x: 0, v: 0 };
  private bowSpring: Spring = { x: 0, v: 0 };
  private bowLagSpring: Spring = { x: 0, v: 0 };
  private tiltSpring: Spring = { x: 0, v: 0 };
  private zSpring: Spring = { x: 0, v: 0 };

  constructor(spec: PuppetSpec, homeX: number) {
    this.spec = spec;
    this.bellPitch = spec.bellPitch;

    const waistY = FLOOR_Y - spec.hemY;
    const place = (x: number, y: number): Point => ({ x: homeX + x, y: waistY + y });
    const [sx, sy] = spec.shoulder;
    const [ex, ey] = spec.elbow;
    const [wx, wy] = spec.wrist;
    const rest: Record<Joint, Point> = {
      crown: place(0, spec.crownY), neck: place(0, spec.neckY), waist: place(0, 0),
      ls: place(-sx, sy), rs: place(sx, sy),
      le: place(-ex, ey), re: place(ex, ey),
      lh: place(-wx, wy), rh: place(wx, wy),
    };
    this.hemX = homeX;
    this.upperArm = dist(rest.ls, rest.le);
    this.lowerArm = dist(rest.le, rest.lh);
    // Straight finger: the wrist reaches well above the shoulder, arm nearly straight
    this.armLift = wy - sy + (this.upperArm + this.lowerArm) * 0.85;

    const midX = TORSO.reduce((sum, j) => sum + rest[j].x, 0) / TORSO.length;
    const midY = TORSO.reduce((sum, j) => sum + rest[j].y, 0) / TORSO.length;
    this.torsoShape = TORSO.map((joint) => ({ joint, x: rest[joint].x - midX, y: rest[joint].y - midY }));

    for (const name of Object.keys(rest) as Joint[]) {
      const { x, y } = rest[name];
      this.joints[name] = { x, y, px: x, py: y, inv: WEIGHT[name] };
    }
    this.allJoints = Object.values(this.joints);

    const link = (a: Joint, b: Joint): void => {
      this.links.push({ a, b, len: dist(rest[a], rest[b]) });
    };
    link('crown', 'neck');
    link('ls', 'le'); link('le', 'lh'); link('rs', 're'); link('re', 'rh');

    const headRope = 0.2 * U;
    this.home = { x: homeX, y: rest.crown.y - headRope + 0.95 * PALM };
    const relaxed = this.anchorsFrom({ cx: homeX, cy: this.home.y, armLeft: 0, armRight: 0, head: 1, waist: 1 }, newAnchors());
    this.anchors = relaxed;
    this.ropes = [
      { joint: 'crown', anchor: 'head', len: headRope },
      { joint: 'lh', anchor: 'left', len: dist(relaxed.left, rest.lh) + 8 },
      { joint: 'rh', anchor: 'right', len: dist(relaxed.right, rest.rh) + 8 },
      { joint: 'waist', anchor: 'waist', len: dist(relaxed.waist, rest.waist) },
    ];
  }

  // Writes into `out` instead of returning a new object, because follow() calls it every frame
  private anchorsFrom(pose: Pose, out: Record<Anchor, Point>): Record<Anchor, Point> {
    const armX = this.spec.wrist[0] + 40;
    const armY = pose.cy - 0.44 * PALM;
    out.head.x = pose.cx;
    out.head.y = pose.cy - 0.95 * PALM;
    // Pulling raised hands out to the side as well (tried, 24 units) yanked the man past his head-string limit at 20 fps
    out.left.x = pose.cx - armX;
    out.left.y = armY - pose.armLeft * this.armLift;
    out.right.x = pose.cx + armX;
    out.right.y = armY - pose.armRight * this.armLift;
    out.waist.x = pose.cx;
    out.waist.y = pose.cy - 0.86 * PALM;
    return out;
  }

  // dt is the frame's length in seconds, for the springs
  follow(pose: Pose, k: number, dt = 1 / 60): void {
    // The arms ride on springs, and lift a little more during a hop or a twirl
    const flourish = Math.max(this.jumpArms, this.flare * TWIRL_ARMS);
    const s = this.sprung;
    s.cx = pose.cx;
    s.cy = pose.cy;
    s.armLeft = clamp(springTo(this.armLeftSpring, Math.max(pose.armLeft, flourish), ARM_HZ, ARM_DAMPING, dt), 0, 1.05);
    s.armRight = clamp(springTo(this.armRightSpring, Math.max(pose.armRight, flourish), ARM_HZ, ARM_DAMPING, dt), 0, 1.05);
    const target = this.anchorsFrom(s, this.target);
    for (const name of ANCHORS) {
      this.anchors[name].x += (target[name].x - this.anchors[name].x) * k;
      this.anchors[name].y += (target[name].y - this.anchors[name].y - this.jumpLift) * k;
    }
    // A bent little finger bows the head, a bent ring finger bends the body at the waist.
    // Springy, so they bob a little past the mark before settling. The nod can bob a touch backwards too; the bow
    // comes up firmly instead, and the head follows it a moment late (bowLag, drawn in puppet3d.ts).
    this.nod = clamp(springTo(this.nodSpring, 1 - pose.head, BEND_HZ, BEND_DAMPING, dt), -0.15, 1.1);
    const bowDamping = this.bowSpring.v < 0 ? BOW_RISE_DAMPING : BEND_DAMPING;
    this.bow = clamp(springTo(this.bowSpring, 1 - pose.waist, BEND_HZ, bowDamping, dt), -0.15, 1.1);
    this.bowLag = springTo(this.bowLagSpring, this.bow, BOW_LAG_HZ, BOW_LAG_DAMPING, dt);
    this.tilt = clamp(springTo(this.tiltSpring, pose.tilt ?? 0, TILT_HZ, TILT_DAMPING, dt), -1.2, 1.2);
  }

  // Eases the depth towards `target`. main.ts sets it so two puppets' bodies and hands never meet (see depthGap in control.ts)
  setDepth(target: number, dt: number): void {
    this.z = springTo(this.zSpring, target, DEPTH_HZ, DEPTH_DAMPING, dt);
  }

  // Cuts the strings (true): gravity takes the puppet while the floor still holds its body (see step()). false hangs it back up.
  cutStrings(cut: boolean): void {
    this.cut = cut;
  }

  // True while a hop is in the air, so the groove doesn't bounce on top of it
  get jumping(): boolean {
    return this.jumpStart >= 0;
  }

  step(): void {
    const J = this.joints;
    const gravity = 3 * U * STEP_SECONDS * STEP_SECONDS;
    const all = this.allJoints;

    for (const p of all) {
      const vx = (p.x - p.px) * AIR_DRAG;
      const vy = (p.y - p.py) * AIR_DRAG;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + gravity;
    }

    for (let it = 0; it < ITERATIONS; it++) {
      for (const c of this.links) {
        const a = J[c.a];
        const b = J[c.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const diff = (d - c.len) / d;
        const w = a.inv + b.inv;
        a.x += dx * diff * (a.inv / w);
        a.y += dy * diff * (a.inv / w);
        b.x -= dx * diff * (b.inv / w);
        b.y -= dy * diff * (b.inv / w);
      }
      for (const r of this.ropes) {     // a string only pulls when taut
        const a = this.anchors[r.anchor];
        const p = J[r.joint];
        const d = dist(a, p);
        if (!this.cut && d > r.len) {
          const s = r.len / d;
          p.x = a.x + (p.x - a.x) * s;
          p.y = a.y + (p.y - a.y) * s;
        }
      }
      this.holdTorso();
      this.stayOnHeadString();
      for (const p of all) p.x = clamp(p.x, MIN_X, MAX_X);

      // The ghagra rests on the floor and stops the body sinking, without bouncing it back up
      const sunk = J.waist.y - (FLOOR_Y - this.spec.hemY);
      if (sunk > 0) {
        for (const name of ON_FLOOR) {
          J[name].y -= sunk;
          J[name].py = J[name].y;
        }
      }
    }

    // Elbows are hinges: without this an arm can fold through the body
    this.keepElbowOut(J.le, J.ls, J.lh, -1);
    this.keepElbowOut(J.re, J.rs, J.rh, 1);

    // A sudden jump in the hand tracking must not stretch the arms
    this.limitLength(J.ls, J.le, this.upperArm);
    this.limitLength(J.le, J.lh, this.lowerArm);
    this.limitLength(J.rs, J.re, this.upperArm);
    this.limitLength(J.re, J.rh, this.lowerArm);

    // The hem only follows the waist. If it pushed back, floor hits would kick the puppet into the air
    this.hemSpeed += ((J.waist.x - this.hemX) * HEM_SPRING - this.hemSpeed * HEM_DAMPING) * STEP_SECONDS;
    this.hemX = clamp(this.hemX + this.hemSpeed * STEP_SECONDS, J.waist.x - HEM_MAX_SWING, J.waist.x + HEM_MAX_SWING);

    // The body turns a little towards where it is moving, which shows off the 3D
    const speed = (J.waist.x - J.waist.px) / STEP_SECONDS;
    this.yaw += (clamp(speed * 0.0012, -MAX_YAW, MAX_YAW) - this.yaw) * 0.04;
  }

  // A wooden torso: loose joints could flip inside out, because the neck and shoulders nearly line up.
  private holdTorso(): void {
    const J = this.joints;
    // A plain loop, not reduce(): this runs inside step()'s iterations and must not make closures
    let midX = 0;
    let midY = 0;
    for (const j of TORSO) {
      midX += J[j].x;
      midY += J[j].y;
    }
    midX /= TORSO.length;
    midY /= TORSO.length;
    let dot = 0;
    let cross = 0;
    for (const r of this.torsoShape) {
      const qx = J[r.joint].x - midX;
      const qy = J[r.joint].y - midY;
      dot += r.x * qx + r.y * qy;
      cross += r.x * qy - r.y * qx;
    }
    const tilt = clamp(Math.atan2(cross, dot), -MAX_TORSO_TILT, MAX_TORSO_TILT);
    const c = Math.cos(tilt);
    const n = Math.sin(tilt);
    for (const r of this.torsoShape) {
      J[r.joint].x = midX + r.x * c - r.y * n;
      J[r.joint].y = midY + r.x * n + r.y * c;
    }

    // The wooden head wobbles on the neck, but only so far
    const headLen = dist(J.crown, J.neck);
    const lean = Math.atan2(J.crown.x - J.neck.x, J.neck.y - J.crown.y);
    const held = clamp(lean, tilt - MAX_HEAD_TILT, tilt + MAX_HEAD_TILT);
    const headX = J.neck.x + Math.sin(held) * headLen;
    const headY = J.neck.y - Math.cos(held) * headLen;
    J.crown.px += headX - J.crown.x;
    J.crown.py += headY - J.crown.y;
    J.crown.x = headX;
    J.crown.y = headY;
  }

  // Hard stop: a sudden pull on the arm strings must never throw the puppet above its head string.
  private stayOnHeadString(): void {
    const J = this.joints;
    // Never below where the floor holds the crown, or this and the floor fight and tear the arms apart
    const crownOnFloor = FLOOR_Y - this.spec.hemY + this.spec.crownY;
    const highestCrownY = Math.max(Math.min(this.anchors.head.y + this.ropes[0].len - MAX_RISE, crownOnFloor), crownOnFloor - MAX_JUMP);
    const over = highestCrownY - J.crown.y;
    if (over <= 0) return;
    for (const p of this.allJoints) {
      p.y += over;
      p.py += over;
    }
  }

  private limitLength(from: Point, to: Particle, max: number): void {
    const d = dist(from, to);
    if (d <= max) return;
    const x = from.x + ((to.x - from.x) * max) / d;
    const y = from.y + ((to.y - from.y) * max) / d;
    to.px += x - to.x;
    to.py += y - to.y;
    to.x = x;
    to.y = y;
  }

  private keepElbowOut(elbow: Particle, shoulder: Point, hand: Point, side: -1 | 1): void {
    const midX = (shoulder.x + hand.x) / 2;
    if ((elbow.x - midX) * side >= 0) return;
    // Moves the previous position too, so this adds no speed. As a plain push it lifted the whole puppet.
    const nudge = (midX - elbow.x) * 0.2;
    elbow.x += nudge;
    elbow.px += nudge;
  }

  startTwirl(now: number): boolean {
    if (this.twirlStart >= 0) return false;
    this.twirlStart = now;
    return true;
  }

  updateTwirl(now: number): void {
    if (this.twirlStart < 0) return;
    const p = (now - this.twirlStart) / 1000 / TWIRL_SECONDS;
    if (p >= 1) {
      this.twirlStart = -1;
      this.facing = 0;
      this.flare = 0;
      return;
    }
    this.facing = Math.PI * 2 * ease(p);
    this.flare = Math.sin(Math.PI * p);
  }

  // Folding the thumb from its natural straight rest hops the puppet once, like a little kathputli jump
  startJump(now: number): boolean {
    if (this.jumpStart >= 0) return false;
    this.jumpStart = now;
    return true;
  }

  updateJump(now: number): void {
    if (this.jumpStart < 0) return;
    const p = (now - this.jumpStart) / 1000 / JUMP_SECONDS;
    if (p >= 1) {
      this.jumpStart = -1;
      this.jumpLift = 0;
      this.jumpArms = 0;
      this.landed = true;
      // Head and waist bob once on landing
      this.nodSpring.v += LAND_NOD;
      this.bowSpring.v += LAND_BOW;
      return;
    }
    this.jumpLift = Math.sin(Math.PI * p) * JUMP_HEIGHT;
    this.jumpArms = Math.sin(Math.PI * p) * JUMP_ARMS;
  }
}

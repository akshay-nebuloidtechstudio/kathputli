// Who may steer the puppets. The face check says where the faces are.
// A hand belongs to the face it is nearest, counted in that face's own widths (across) and heights (up and down), so a
// hand below or above one face isn't given to someone standing beside it, and a near (bigger) face reaches further.
// Only someone at the front can take the hands: of the faces with a hand beside them, the biggest takes them, and faces
// much smaller than the biggest in view (people further back) can't, and their hands are refused. While the owner's
// face is in view, other people's hands are ignored. When his face drops out of view for a reading (a head turned, a
// missed frame), his palms still count as long as they carry on from where they were, so a flicker doesn't drop his
// hands. His face has to be gone for OWNER_GRACE_MS before someone else can take over.
// Only face boxes are used: no picture is kept, nobody is recognised. Pure, so tests/owner.test.mjs can check it.

// A face in picture shares (0 to 1): cx and cy are its middle, size its width and h its height. hands.ts mirrors these,
// as it does the palms.
export interface FaceSpot { cx: number; cy: number; size: number; h: number; }
export interface Palm { cx: number; cy: number; }

// How long the owner's face or palms can be out of view before he is let go (a head turned away, a glance down)
export const OWNER_GRACE_MS = 1500;
// A new owner needs a hand within this many of his face's sizes (see `apart`), so a stray hand can't take it
const CLAIM_REACH = 3;
// Only a face at least this share of the biggest face in view can take the hands: people further back look smaller
const CLAIM_SIZE = 0.7;
// The owner's face may move this many face widths between readings and still be him (a fast head turn)
const FACE_REACH = 2.5;
// A palm this far (share of the picture, each way) from one of the owner's last palms is still his
const PALM_REACH = 0.2;

// How far a palm is from a face, in that face's widths across and its heights up and down
const apart = (f: FaceSpot, p: Palm): number =>
  Math.hypot((p.cx - f.cx) / Math.max(f.size, 0.01), (p.cy - f.cy) / Math.max(f.h, 0.01));

// The face nearest a palm, or null if none is within `reach`
function nearestFace(faces: readonly FaceSpot[], p: Palm, reach: number): FaceSpot | null {
  let best: FaceSpot | null = null;
  let bestD = reach;
  for (const f of faces) {
    const d = apart(f, p);
    if (d < bestD) {
      best = f;
      bestD = d;
    }
  }
  return best;
}

export class Owner {
  private held = false;
  private cx = 0;
  private cy = 0;
  private size = 0;
  private lastSeen = -Infinity;
  // The owner's palms at the last reading that counted them, to follow them through a face flicker
  private readonly palms: { cx: number; cy: number }[] = [];
  private palmsAt = -Infinity;

  // faces: null while the face check isn't running, so nobody is shut out. Returns, for each palm, whether it may steer.
  update(now: number, faces: readonly FaceSpot[] | null, palms: readonly Palm[]): boolean[] {
    const accept = palms.map(() => true);
    if (faces === null) return accept;

    // Is the owner's face in view? The face nearest where it was last seen counts as him.
    let mine = this.held ? this.findOwner(faces) : null;
    if (mine) this.remember(mine, now);
    else if (this.held && now - this.lastSeen > OWNER_GRACE_MS) this.release();

    // Nobody holds the hands: the biggest front face with a hand beside it takes them. A hand beside a face further
    // back is refused; a hand beside no face is taken, as before the face check.
    if (!this.held) {
      let biggest = 0;
      for (const f of faces) biggest = Math.max(biggest, f.size);
      let claim: FaceSpot | null = null;
      for (let i = 0; i < palms.length; i++) {
        const near = nearestFace(faces, palms[i], CLAIM_REACH);
        if (!near) continue;
        if (near.size < biggest * CLAIM_SIZE) accept[i] = false;
        else if (!claim || near.size > claim.size) claim = near;
      }
      if (!claim) return accept;
      mine = claim;
      this.held = true;
      this.remember(claim, now);
    }

    // His face in view: his palms are the ones nearest it. Out of view: a palm counts when it carries on from his last
    // palms, or when no face is in view at all. A palm carrying on from his counts either way.
    for (let i = 0; i < palms.length; i++) {
      const p = palms[i];
      const carriesOn = this.followsOwnerPalm(p, now);
      const near = nearestFace(faces, p, Infinity);
      accept[i] = mine ? near === mine || carriesOn : carriesOn || near === null;
    }
    this.rememberPalms(now, palms, accept);
    return accept;
  }

  private findOwner(faces: readonly FaceSpot[]): FaceSpot | null {
    const reach = FACE_REACH * Math.max(this.size, 0.02);
    let best: FaceSpot | null = null;
    let bestD = reach;
    for (const f of faces) {
      const d = Math.hypot(f.cx - this.cx, f.cy - this.cy);
      if (d <= bestD) {
        best = f;
        bestD = d;
      }
    }
    return best;
  }

  private followsOwnerPalm(p: Palm, now: number): boolean {
    if (now - this.palmsAt > OWNER_GRACE_MS) return false;
    for (const q of this.palms) {
      if (Math.abs(q.cx - p.cx) <= PALM_REACH && Math.abs(q.cy - p.cy) <= PALM_REACH) return true;
    }
    return false;
  }

  // Keeps the palms that counted this reading. A reading where none counted keeps the older ones, which expire by time.
  private rememberPalms(now: number, palms: readonly Palm[], accept: boolean[]): void {
    if (!accept.some((a) => a)) return;
    this.palms.length = 0;
    for (let i = 0; i < palms.length; i++) {
      if (accept[i]) this.palms.push({ cx: palms[i].cx, cy: palms[i].cy });
    }
    this.palmsAt = now;
  }

  private release(): void {
    this.held = false;
    this.palms.length = 0;
    this.palmsAt = -Infinity;
  }

  // Copies the values, so the owner doesn't hold on to the caller's array entries
  private remember(f: FaceSpot, now: number): void {
    this.cx = f.cx;
    this.cy = f.cy;
    this.size = f.size;
    this.lastSeen = now;
  }
}

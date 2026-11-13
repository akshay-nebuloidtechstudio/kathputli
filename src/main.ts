import './style.css';
import { createStage } from './stage';
import { createCurtain, wait } from './curtain';
import { createStartScreen } from './start';
import { createHeader } from './header';
import { createFooter } from './footer';
import { Puppet, MAN, LADY, STEP_SECONDS, type Pose } from './puppets';
import { PuppetRenderer } from './puppet3d';
import { HandTracker, type HandPose, type Side } from './hands';
import { FingerGuide, DanceCoach } from './banners';
import { startMusicOnFirstGesture, unlockAudio, playTik } from './audio';
import { setupExit } from './exit';
import { setKey } from './i18n';
import { createHowToPlay } from './howto';
import { HAND_X, PINCH_OPEN, SLACK, MotionMeter, depthGap, handMotion, handToPose, isSpinPinch, restPose } from './control';
import { BEAT_HZ_CALM, BEAT_HZ_WILD, PHRASE_BEATS, finaleAt, grooveAt, type Groove } from './dance';

// A lost hand holds its pose this long. After that, in a session, the puppet stands at home.
const HAND_TIMEOUT_MS = 1000;
const SESSION_SECONDS = 90;
// The timer lights up for the last seconds of a session
const ENDING_SECONDS = 10;
// The end of a session: the puppets crumple for this long (their strings cut, see crumpleRig) before the curtain closes
const CRUMPLE_MS = 1200;
// How far the crumple bows the head and the waist (1 is upright, 0 is folded over)
const CRUMPLE_HEAD = 0.7;
const CRUMPLE_WAIST = 0.9;
// Under the black at the end, the puppets get this long to hang back up before the start screen is shown
const PUPPET_RISE_MS = 700;
// In a session, the raise-your-hands hint shows once the camera has seen no hand for this long
const HINT_AFTER_MS = 1500;
// Wooden tik with hand movement: finger movement needed for one tik, the least gap between tiks, and how fast the build-up fades
const TIK_STEP = 0.15;
const TIK_GAP_MS = 180;
const TIK_DECAY = 4;
// How quickly the strings follow: a tracked hand, the circle dance, a puppet standing by itself, the groove.
// FOLLOW_LIVE was 8: the hand is already smoothed in src/smooth.ts, so this only needs to hide the steps between
// hand readings (~50 ms apart). 16 cuts about 60 ms of lag. Set it back to 8 if the puppets look jerky while moving.
const FOLLOW_LIVE = 16;
const FOLLOW_CIRCLE = 25;
const FOLLOW_IDLE = 10;
const FOLLOW_GROOVE = 14;
// The groove (src/dance.ts). A hand in view always keeps this much of its bounce, step and head tilt, so the puppet
// never stands frozen; wild random hand moves bring in the whole groove (MotionMeter in src/control.ts).
const IDLE_GROOVE = 0.3;
// With more of the groove than this, a pinch-spin or thumb-hop waits for the next beat
const ON_BEAT_FROM = 0.5;
// With more than this, the phrase's own twirl and hops come in too
const FINALE_FROM = 0.6;
// Hand readings further apart than this are a hand coming back, not a move
const MOTION_GAP_MS = 200;
// Dancing wildly, the puppet follows where the hand has been on average (this quickly, per second), not every jerk
const CALM_FOLLOW = 2.5;
// With nobody at the kiosk the two puppets drift this far out and back in, as mirror images, once every two phrases
const WANDER = 90;
// A hand this much smaller than the player's belongs to someone standing further back
const OWNER_MIN_SIZE = 0.6;
// Open and close the hand three times within this window to start the circle dance
const OPEN_WINDOW_MS = 4000;
const CIRCLE_SECONDS = 3.2;
const CIRCLE_CENTRE_X = 800;   // midpoint between the two puppets' homes
const CIRCLE_RADIUS = 220;     // half the gap between the two puppets' homes
const CIRCLE_HEIGHT = 60;
let circleStart = -Infinity;
// The groove's beat clock, shared so the two puppets dance in step. phraseFrom is the whole beat its phrase counts from.
let beats = 0;
let phraseFrom = 0;

interface Session {
  startedAt: number;
  endsAt: number;
  ownerSize: number | null;   // palm size of the player, known once both their hands are in view
}

interface Rig {
  puppet: Puppet;
  rangeX: [number, number];   // keeps each puppet on the stage; the two ranges overlap so the puppets can cross
  handX: [number, number];    // the stretch of the camera picture that moves the puppet across rangeX
  dir: -1 | 1;                // -1 for the man on the left, 1 for the lady on the right: the groove mirrors between them
  hand: HandPose | null;
  handTime: number;
  meter: MotionMeter;         // how wildly the hand moves
  full: number;               // how much of the whole groove the puppet dances, 0 to 1
  calmX: number;              // where the hand has been putting the puppet, on average
  wantTwirl: boolean;         // a pinch-spin or thumb-hop waiting for the next beat
  wantJump: boolean;
  prevFingers: HandPose['fingers'] | null; // last frame's finger readings, for the wooden tik
  tikEnergy: number;          // finger movement since the last tik
  lastTik: number;            // time of the last tik, in ms
  groove: Groove;             // reused by dance() every frame
  base: Pose;                 // reused by wander() every frame
  scratch: Pose;              // reused by dance() and circlePose() every frame, read at once by follow()
}

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
const smooth01 = (v: number): number => v * v * (3 - 2 * v);

// With nobody at the kiosk the puppets dance the groove by themselves, drifting out and back in as mirror images
function wander(rig: Rig): Pose {
  const { home } = rig.puppet;
  const p = rig.base;
  p.cx = home.x + rig.dir * WANDER * Math.sin((Math.PI * beats) / PHRASE_BEATS);
  p.cy = home.y + SLACK;
  p.armLeft = 0;
  p.armRight = 0;
  p.head = 1;
  p.waist = 1;
  return p;
}

// Mixes the groove into the pose the hand asks for. `full` hands it the arms, bows and position (wild moves);
// `body` only adds its bounce, step and head tilt (any hand in view)
function dance(rig: Rig, base: Pose, full: number, body: number): Pose {
  const g = grooveAt(beats - phraseFrom, rig.dir, rig.groove);
  const { puppet } = rig;
  const p = rig.scratch;
  const stand = puppet.home.y + SLACK;
  p.cx = clamp(base.cx + (rig.calmX - base.cx) * full + g.sway * body, rig.rangeX[0], rig.rangeX[1]);
  // The groove bounces from the floor whatever the palm height; a hop does its own lifting
  p.cy = base.cy + (stand - base.cy) * full - (puppet.jumping ? 0 : g.lift * body);
  p.armLeft = base.armLeft + (g.armLeft - base.armLeft) * full;
  p.armRight = base.armRight + (g.armRight - base.armRight) * full;
  p.head = base.head + (g.head - base.head) * full;
  p.waist = base.waist + (g.waist - base.waist) * full;
  p.tilt = g.tilt * body;
  return p;
}

// Average straightness of the four long fingers: near 0 for a closed fist, near 1 for an open hand
function handOpen(hand: HandPose): number {
  const f = hand.fingers;
  return (f.index + f.middle + f.ring + f.pinky) / 4;
}

// Both puppets walk round each other and end where they started. The man (dir -1) starts on the left, the lady on the right
function circlePose(rig: Rig, now: number): Pose {
  const { home } = rig.puppet;
  const p = (now - circleStart) / (CIRCLE_SECONDS * 1000);
  const angle = Math.PI + p * Math.PI * 2 + (rig.dir < 0 ? 0 : Math.PI);
  const out = rig.scratch;
  out.cx = CIRCLE_CENTRE_X + CIRCLE_RADIUS * Math.cos(angle);
  out.cy = home.y - CIRCLE_HEIGHT * Math.sin(angle);
  out.armLeft = 0;
  out.armRight = 0;
  out.head = 1;
  out.waist = 1;
  out.tilt = 0;
  return out;
}

// The end of a session: the strings are cut (Puppet.cutStrings), so gravity takes the arms and head while the floor holds
// the body. The head and waist bow over as `amount` goes from 0 to 1. No hand, no groove, no tiks.
function crumpleRig(rig: Rig, now: number, dt: number, amount: number): void {
  const { puppet } = rig;
  const p = rig.scratch;
  p.cx = puppet.home.x;
  p.cy = puppet.home.y + SLACK;
  p.armLeft = 0;
  p.armRight = 0;
  p.head = 1 - CRUMPLE_HEAD * amount;
  p.waist = 1 - CRUMPLE_WAIST * amount;
  p.tilt = 0;
  puppet.follow(p, 1 - Math.exp(-dt * FOLLOW_IDLE), dt);
  puppet.updateTwirl(now);
  puppet.updateJump(now);
}

// `beat` is the whole beat that started this frame, or null
function updateRig(rig: Rig, now: number, dt: number, inSession: boolean, beat: number | null): boolean {
  const { puppet } = rig;
  const hand = rig.hand !== null && now - rig.handTime < HAND_TIMEOUT_MS ? rig.hand : null;
  const circling = now - circleStart < CIRCLE_SECONDS * 1000;

  // With nobody at the kiosk: the whole groove. In a session: as much as the hand moves wildly, and a little while
  // any hand is in view. With the hand gone the groove dies down and the puppet stands at home; it never dances by itself.
  const energy = rig.meter.update(dt);
  const full = inSession ? smooth01(energy) : 1;
  const body = inSession && hand ? Math.max(full, IDLE_GROOVE) : full;
  rig.full = full;

  const base = hand ? handToPose(hand, puppet.home, rig.rangeX, rig.handX)
    : inSession ? restPose(puppet.home)
    : wander(rig);
  rig.calmX += (base.cx - rig.calmX) * (1 - Math.exp(-dt * CALM_FOLLOW));
  const pose = circling ? circlePose(rig, now) : body > 0 ? dance(rig, base, full, body) : base;

  if (hand) {
    // Touching the thumb to the little finger, with the other fingers up, spins the puppet.
    // Dancing the groove, the spin waits for the next beat.
    if (isSpinPinch(hand) && puppet.armed) {
      if (full > ON_BEAT_FROM) rig.wantTwirl = true;
      else puppet.startTwirl(now);
      puppet.armed = false;
    } else if (hand.pinch > PINCH_OPEN) {
      puppet.armed = true;
    }

    // Folding the thumb down from its natural straight rest (like counting 5 to 4) makes the puppet hop.
    // Guarded by an open pinch so reaching for a pinch-spin doesn't also trigger a jump. In the groove it waits for the beat.
    const { thumb } = hand.fingers;
    if (thumb < 0.35 && hand.pinch > PINCH_OPEN && puppet.jumpArmed) {
      if (full > ON_BEAT_FROM) rig.wantJump = true;
      else puppet.startJump(now);
      puppet.jumpArmed = false;
    } else if (thumb > 0.8) {
      puppet.jumpArmed = true;
    }
  }

  // Wooden tik with the hand: every stretch of finger movement adds to a total, and a tik plays once enough has built up
  // (at most one per TIK_GAP_MS). Starts from zero after a hand comes back, so a jump in the readings doesn't tik.
  rig.tikEnergy *= Math.exp(-dt * TIK_DECAY);
  if (hand) {
    const f = hand.fingers;
    const p = rig.prevFingers;
    if (p) {
      rig.tikEnergy += Math.abs(f.thumb - p.thumb) + Math.abs(f.index - p.index) + Math.abs(f.middle - p.middle)
        + Math.abs(f.ring - p.ring) + Math.abs(f.pinky - p.pinky);
      if (rig.tikEnergy > TIK_STEP && now - rig.lastTik > TIK_GAP_MS) {
        playTik(clamp(rig.tikEnergy * 2, 0.3, 0.7));
        rig.tikEnergy = 0;
        rig.lastTik = now;
      }
    }
    rig.prevFingers = f;
  } else {
    rig.prevFingers = null;
  }

  // On the beat: a waiting spin or hop, and the phrase's own twirl or hops once the puppet is really dancing
  if (beat !== null) {
    if (!circling) {
      const move = full > FINALE_FROM ? finaleAt(beat - phraseFrom) : null;
      if (rig.wantTwirl || move === 'twirl') puppet.startTwirl(now);
      if (rig.wantJump || move === 'hop') puppet.startJump(now);
    }
    rig.wantTwirl = false;
    rig.wantJump = false;
  }

  const calm = hand ? FOLLOW_LIVE : FOLLOW_IDLE;
  const rate = circling ? FOLLOW_CIRCLE : calm + (FOLLOW_GROOVE - calm) * body;
  puppet.follow(pose, 1 - Math.exp(-dt * rate), dt);
  puppet.updateTwirl(now);
  puppet.updateJump(now);
  // A hop landing hits harder than the finger tiks
  if (puppet.landed) {
    puppet.landed = false;
    playTik(1);
  }
  return hand !== null;
}

async function main(): Promise<void> {
  // First, so staff can still exit if loading the puppets or stage fails
  setupExit();
  const stageRoot = document.getElementById('stage') as HTMLElement;

  const man = new Puppet(MAN, 580);
  const lady = new Puppet(LADY, 1020);
  const renderer = new PuppetRenderer();
  await Promise.all([renderer.add(man, 'man'), renderer.add(lady, 'lady')]);
  await createStage(stageRoot, renderer.canvas);
  // Between the puppets and the front frame: the curtain for the start and end of a session (src/curtain.ts)
  const curtain = createCurtain(stageRoot, renderer.canvas);
  // Header's right-hand slot: sound and language on the start screen, the countdown in a session
  const headerRight = createHeader(stageRoot);

  const guide = new FingerGuide(stageRoot);
  // Dance Along with the camera directly below it, however tall the panel grows
  const leftColumn = document.createElement('div');
  leftColumn.className = 'left-column';
  stageRoot.append(leftColumn);
  const coach = new DanceCoach(leftColumn);

  const makeRig = (puppet: Puppet, rangeX: [number, number], handX: [number, number], dir: -1 | 1): Rig => ({
    puppet, rangeX, handX, dir, hand: null, handTime: -Infinity,
    meter: new MotionMeter(), full: 0, calmX: puppet.home.x, wantTwirl: false, wantJump: false,
    prevFingers: null, tikEnergy: 0, lastTik: -Infinity,
    groove: { lift: 0, sway: 0, tilt: 0, armLeft: 0, armRight: 0, head: 1, waist: 1 },
    base: { cx: puppet.home.x, cy: puppet.home.y, armLeft: 0, armRight: 0, head: 1, waist: 1, tilt: 0 },
    scratch: { cx: 0, cy: 0, armLeft: 0, armRight: 0, head: 1, waist: 1, tilt: 0 },
  });
  const rigs: Record<Side, Rig> = {
    left: makeRig(man, [460, 960], HAND_X.left, -1),
    right: makeRig(lady, [640, 1140], HAND_X.right, 1),
  };
  // A new session (or the end of one) starts the groove from a still hand, at the top of its phrase
  const resetGroove = (): void => {
    phraseFrom = Math.floor(beats);
    for (const rig of [rigs.left, rigs.right]) {
      rig.meter.reset();
      rig.wantTwirl = false;
      rig.wantJump = false;
    }
  };

  const timer = document.createElement('div');
  timer.className = 'session-timer';
  timer.hidden = true;
  headerRight.append(timer);
  // Written only when the number changes, not every frame
  let timerShows = -1;
  const showTimer = (secondsLeft: number): void => {
    if (secondsLeft === timerShows) return;
    timerShows = secondsLeft;
    timer.textContent = String(secondsLeft);
    timer.classList.toggle('is-ending', secondsLeft <= ENDING_SECONDS);
  };

  // Tells the player what to do while the camera sees no hands in a session
  const hint = document.createElement('div');
  hint.className = 'hand-hint';
  hint.hidden = true;
  const hintTitle = document.createElement('div');
  hintTitle.className = 'hand-hint-title';
  setKey(hintTitle, 'dance.attract');
  const hintHow = document.createElement('div');
  hintHow.className = 'hand-hint-how';
  setKey(hintHow, 'dance.attract.how');
  hint.append(hintTitle, hintHow);
  stageRoot.append(hint);

  // Glass cards explaining the gestures, sliding in at set times during a session (src/howto.ts)
  const howTo = createHowToPlay(stageRoot);

  // Only hands count while a session runs; once one person shows both hands, nobody else can take over
  let session: Session | null = null;
  // True while the curtain moves (Play, and the end): Play and Back wait. `ending` makes the puppets crumple.
  let busy = false;
  let ending = false;
  let endStart = 0;

  // Play: everything goes black and the curtain opens (src/curtain.ts). The 90 seconds start once it has.
  async function startSession(): Promise<void> {
    if (busy || session) return;
    busy = true;
    try {
      unlockAudio();
      startScreen.hide();
      footer.setSession(true);
      await curtain.opening();
      const now = performance.now();
      session = { startedAt: now, endsAt: now + SESSION_SECONDS * 1000, ownerSize: null };
      resetGroove();
      showTimer(SESSION_SECONDS);
      timer.hidden = false;
    } catch (err) {
      // If the curtain fails, put the stage back so Play still works
      console.error('Curtain failed to open:', err);
      curtain.reset();
      startScreen.show();
      footer.setSession(false);
    } finally {
      busy = false;
    }
  }

  // The end: the 90 seconds are up, or Back is pressed. The puppets let go of their strings and crumple, the view zooms
  // in while the curtain closes, everything goes black, then the start screen comes back. Ignored while the curtain moves.
  async function finishSession(): Promise<void> {
    if (busy || !session) return;
    busy = true;
    try {
      session = null;
      ending = true;
      endStart = performance.now();
      for (const rig of [rigs.left, rigs.right]) {
        rig.hand = null;
        rig.handTime = -Infinity;
      }
      man.cutStrings(true);
      lady.cutStrings(true);
      coach.reset();
      timer.hidden = true;
      hint.hidden = true;
      await wait(CRUMPLE_MS);
      await curtain.closing();
      ending = false;
      man.cutStrings(false);
      lady.cutStrings(false);
      resetGroove();
      startScreen.show();
      footer.setSession(false);
      // Under the black the strings take the weight again and the puppets hang back up
      await wait(PUPPET_RISE_MS);
      await curtain.reveal();
    } catch (err) {
      // If the curtain fails, put everything back so the start screen and Play work again
      console.error('Ending the session failed:', err);
      curtain.reset();
      resetGroove();
      startScreen.show();
      footer.setSession(false);
    } finally {
      ending = false;
      man.cutStrings(false);
      lady.cutStrings(false);
      busy = false;
    }
  }

  const footer = createFooter(stageRoot, headerRight, finishSession);
  const startScreen = createStartScreen(stageRoot, startSession);

  // Music should be playing already by the time someone reaches Play, not start only once they tap it.
  // Browsers still require a real gesture first, so this catches the first tap anywhere on the page.
  startMusicOnFirstGesture();

  new HandTracker()
    .start(leftColumn, (hands) => {
      if (!session) return;
      if (hands.left && hands.right) session.ownerSize = (hands.left.size + hands.right.size) / 2;
      const minSize = (session.ownerSize ?? 0) * OWNER_MIN_SIZE;

      const now = performance.now();
      for (const side of ['left', 'right'] as Side[]) {
        const pose = hands[side];
        if (pose && pose.size >= minSize) {
          const rig = rigs[side];
          // How far the hand moved since its last reading feeds the groove
          if (rig.hand && now - rig.handTime < MOTION_GAP_MS) rig.meter.add(handMotion(rig.hand, pose));
          rig.hand = pose;
          rig.handTime = now;
        }
      }
    }, () => session !== null)
    .catch((err: unknown) => console.error('Hand tracking unavailable:', err));

  // Times of each open hand after a closed one; three in the window start the circle
  const opens: number[] = [];
  // Refilled every frame instead of building a new array (it used to be [..].filter().map() plus a spread)
  const liveHands: HandPose[] = [];
  let wasClosed = false;
  let last = performance.now();
  let acc = 0;
  const frame = (now: number): void => {
    // Asked for first, so one failed frame can't stop the stage for good
    requestAnimationFrame(frame);
    renderer.adapt(now - last);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;

    if (session) {
      const left = Math.ceil((session.endsAt - now) / 1000);
      if (left <= 0) void finishSession();
      else showTimer(left);
    }

    const inSession = session !== null;
    // The beat runs quicker the more wildly anyone dances. Until someone dances the whole groove, its phrase waits
    // in the first figure (moved on 4 beats at a time, so the steps don't jump), so the dance starts from the top.
    const wild = inSession ? Math.max(rigs.left.full, rigs.right.full) : 0;
    const before = Math.floor(beats);
    beats += (BEAT_HZ_CALM + (BEAT_HZ_WILD - BEAT_HZ_CALM) * wild) * dt;
    const beat = Math.floor(beats);
    if (inSession && wild < 0.02 && beat - phraseFrom >= 4) phraseFrom = beat - ((beat - phraseFrom) % 4);
    const onBeat = beat !== before ? beat : null;
    // At the end the puppets crumple (see crumpleRig) instead of dancing, and their hands are not live
    let liveLeft = false;
    let liveRight = false;
    if (ending) {
      const crumple = smooth01(clamp((now - endStart) / CRUMPLE_MS, 0, 1));
      crumpleRig(rigs.left, now, dt, crumple);
      crumpleRig(rigs.right, now, dt, crumple);
    } else {
      liveLeft = updateRig(rigs.left, now, dt, inSession, onBeat);
      liveRight = updateRig(rigs.right, now, dt, inSession, onBeat);
    }
    // Bodies and hands never meet: where the two overlap across the stage, the lady steps forward and the man back
    const gap = depthGap(man.joints.waist.x, lady.joints.waist.x);
    man.setDepth(-gap / 2, dt);
    lady.setDepth(gap / 2, dt);
    liveHands.length = 0;
    if (liveLeft && rigs.left.hand) liveHands.push(rigs.left.hand);
    if (liveRight && rigs.right.hand) liveHands.push(rigs.right.hand);

    let open = 0;
    for (const h of liveHands) open = Math.max(open, handOpen(h));
    if (open < 0.3) {
      wasClosed = true;
    } else if (open > 0.7 && wasClosed) {
      wasClosed = false;
      opens.push(now);
    }
    while (opens.length > 0 && now - opens[0] > OPEN_WINDOW_MS) opens.shift();
    if (opens.length >= 3 && now - circleStart > CIRCLE_SECONDS * 1000) {
      circleStart = now;
      opens.length = 0;
    }

    if (session) {
      // Counted from the last hand the camera saw, or from Play if it has seen none yet
      const lastHand = Math.max(session.startedAt, rigs.left.handTime, rigs.right.handTime);
      const lost = now - lastHand > HINT_AFTER_MS;
      if (hint.hidden === lost) hint.hidden = !lost;
    }
    howTo.update(session ? now - session.startedAt : null);

    guide.show(liveHands[0] ?? null);
    // The coach's steps are hidden, so its finale no longer spins the puppets: it came as a surprise
    coach.update(liveHands, dt);

    acc += dt;
    while (acc >= STEP_SECONDS) {
      man.step();
      lady.step();
      acc -= STEP_SECONDS;
    }

    renderer.render();
  };
  requestAnimationFrame(frame);
}

main().catch((err: unknown) => console.error('Stage failed to load:', err));

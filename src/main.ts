import './style.css';
import { createStage } from './stage';
import { createStartScreen } from './start';
import { createFooter } from './footer';
import { Puppet, MAN, LADY, STEP_SECONDS, MAX_JUMP, type Pose } from './puppets';
import { PuppetRenderer } from './puppet3d';
import { HandTracker, type HandPose, type Side } from './hands';
import { FingerGuide, DanceCoach } from './banners';
import { startMusicOnFirstGesture, unlockAudio } from './audio';

const HAND_TIMEOUT_MS = 450;
const MAX_DROP = 40;
const SESSION_SECONDS = 60;
// A hand this much smaller than the player's belongs to someone standing further back
const OWNER_MIN_SIZE = 0.6;
// Open and close the hand three times within this window to start the circle dance
const OPEN_WINDOW_MS = 4000;
const CIRCLE_SECONDS = 3.2;
const CIRCLE_CENTRE_X = 800;   // midpoint between the two puppets' homes
const CIRCLE_RADIUS = 220;     // half the gap between the two puppets' homes
const CIRCLE_HEIGHT = 60;
let circleStart = -Infinity;

interface Session {
  endsAt: number;
  ownerSize: number | null;   // palm size of the player, known once both their hands are in view
}

interface Rig {
  puppet: Puppet;
  rangeX: [number, number];   // keeps each puppet on its own half of the stage
  phase: number;
  dir: -1 | 1;
  hand: HandPose | null;
  handTime: number;
  nextTwirl: number;
}

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

// With nobody at the kiosk the puppets dance on their own
function demoPose(rig: Rig, t: number): Pose {
  const { home } = rig.puppet;
  const { phase, dir } = rig;
  return {
    cx: home.x + dir * Math.sin(t * 0.62 + phase) * 110,
    // Sits a little low so the hem keeps touching the floor between hops
    cy: home.y + 18 - Math.abs(Math.sin(t * 2.4 + phase)) * 30 + Math.sin(t * 0.37 + phase) * 8,
    armLeft: Math.max(0, Math.sin(t * 1.9 + phase)) * 0.85,
    armRight: Math.max(0, Math.sin(t * 1.9 + phase + Math.PI)) * 0.85,
    head: 0.75 + 0.25 * Math.sin(t * 1.3 + phase),
    waist: 0.85 + 0.15 * Math.sin(t * 0.9 + phase),
  };
}

function handToPose(rig: Rig, hand: HandPose): Pose {
  const { home } = rig.puppet;
  return {
    cx: clamp(800 + (hand.cx - 0.5) * 1600 * 1.35, rig.rangeX[0], rig.rangeX[1]),
    cy: clamp(home.y + (hand.cy - 0.6) * 900, home.y - MAX_JUMP, home.y + MAX_DROP),
    // Index and middle work the arms inverted: a finger held up lowers the arm, a folded finger raises it
    armLeft: 1 - hand.fingers.index,
    armRight: 1 - hand.fingers.middle,
    head: hand.fingers.pinky,
    waist: hand.fingers.ring,
  };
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
  return {
    cx: CIRCLE_CENTRE_X + CIRCLE_RADIUS * Math.cos(angle),
    cy: home.y - CIRCLE_HEIGHT * Math.sin(angle),
    armLeft: 0,
    armRight: 0,
    head: 1,
    waist: 1,
  };
}

function spin(rig: Rig, now: number): void {
  rig.puppet.startTwirl(now);
}

function updateRig(rig: Rig, now: number, t: number, dt: number): boolean {
  const { puppet } = rig;
  const live = rig.hand !== null && now - rig.handTime < HAND_TIMEOUT_MS;
  const circling = now - circleStart < CIRCLE_SECONDS * 1000;
  const pose = circling ? circlePose(rig, now) : live ? handToPose(rig, rig.hand!) : demoPose(rig, t);

  if (live) {
    // Touching the thumb to the little finger spins the puppet
    const { pinch } = rig.hand!;
    if (pinch < 0.32 && puppet.armed) {
      spin(rig, now);
      puppet.armed = false;
    } else if (pinch > 0.55) {
      puppet.armed = true;
    }
    rig.nextTwirl = t + 5;

    // Folding the thumb down from its natural straight rest (like counting 5 to 4) makes the puppet hop.
    // Guarded by pinch > 0.55 so reaching for a pinch-spin doesn't also trigger a jump.
    const thumb = rig.hand!.fingers.thumb;
    if (thumb < 0.35 && pinch > 0.55 && puppet.jumpArmed) {
      puppet.startJump(now);
      puppet.jumpArmed = false;
    } else if (thumb > 0.8) {
      puppet.jumpArmed = true;
    }
  } else if (t > rig.nextTwirl) {
    spin(rig, now);
    rig.nextTwirl = t + 7;
  }

  // Reduced sensitivity: changed from 14 to 8 for live tracking
  puppet.follow(pose, 1 - Math.exp(-dt * (circling ? 25 : live ? 8 : 10)));
  puppet.updateTwirl(now);
  puppet.updateJump(now);
  return live;
}

async function main(): Promise<void> {
  const stageRoot = document.getElementById('stage') as HTMLElement;

  const man = new Puppet(MAN, 580);
  const lady = new Puppet(LADY, 1020);
  const renderer = new PuppetRenderer();
  await Promise.all([renderer.add(man, 'man'), renderer.add(lady, 'lady')]);
  await createStage(stageRoot, renderer.canvas);

  const guide = new FingerGuide(stageRoot);
  // Dance Along with the camera directly below it, however tall the panel grows
  const leftColumn = document.createElement('div');
  leftColumn.className = 'left-column';
  stageRoot.append(leftColumn);
  const coach = new DanceCoach(leftColumn);

  const makeRig = (puppet: Puppet, rangeX: [number, number], phase: number, dir: -1 | 1, nextTwirl: number): Rig => ({
    puppet, rangeX, phase, dir, nextTwirl, hand: null, handTime: -Infinity,
  });
  const rigs: Record<Side, Rig> = {
    left: makeRig(man, [460, 710], 1.3, -1, 8),
    right: makeRig(lady, [890, 1140], 0, 1, 4.5),
  };

  const timer = document.createElement('div');
  timer.className = 'session-timer';
  timer.hidden = true;
  stageRoot.append(timer);

  // Only hands count while a session runs; once one person shows both hands, nobody else can take over
  let session: Session | null = null;

  function startSession(): void {
    unlockAudio();
    session = { endsAt: performance.now() + SESSION_SECONDS * 1000, ownerSize: null };
    startScreen.hide();
    footer.setSession(true);
    timer.textContent = String(SESSION_SECONDS);
    timer.hidden = false;
  }

  function endSession(): void {
    session = null;
    for (const rig of [rigs.left, rigs.right]) {
      rig.hand = null;
      rig.handTime = -Infinity;
    }
    coach.reset();
    startScreen.show();
    footer.setSession(false);
    timer.hidden = true;
  }

  const footer = createFooter(stageRoot, endSession);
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
          rigs[side].hand = pose;
          rigs[side].handTime = now;
        }
      }
    }, () => session !== null)
    .catch((err: unknown) => console.error('Hand tracking unavailable:', err));

  // Times of each open hand after a closed one; three in the window start the circle
  const opens: number[] = [];
  let wasClosed = false;
  let last = performance.now();
  let acc = 0;
  let t = 0;
  const frame = (now: number): void => {
    renderer.adapt(now - last);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    t += dt;

    if (session) {
      const left = Math.ceil((session.endsAt - now) / 1000);
      if (left <= 0) endSession();
      else timer.textContent = String(left);
    }

    const liveLeft = updateRig(rigs.left, now, t, dt);
    const liveRight = updateRig(rigs.right, now, t, dt);
    const liveHands = [liveLeft ? rigs.left.hand : null, liveRight ? rigs.right.hand : null]
      .filter((h): h is HandPose => h !== null);

    const open = liveHands.length > 0 ? Math.max(...liveHands.map(handOpen)) : 0;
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

    guide.show(liveHands[0] ?? null);
    const event = coach.update(liveHands, dt);
    if (event === 'finale') {
      spin(rigs.left, now);
      spin(rigs.right, now);
    }

    acc += dt;
    while (acc >= STEP_SECONDS) {
      man.step();
      lady.step();
      acc -= STEP_SECONDS;
    }

    renderer.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((err: unknown) => console.error('Stage failed to load:', err));

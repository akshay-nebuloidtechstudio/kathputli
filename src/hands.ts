import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { NO_GPU } from './gpu';
import { PoseSmoother } from './smooth';

export type Side = 'left' | 'right';
export type Finger = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';

// cx, cy: palm position on screen, 0..1. Fingers run from 0 (bent) to 1 (straight).
export interface HandPose {
  cx: number;
  cy: number;
  fingers: Record<Finger, number>;
  pinch: number;         // how close the thumb tip is to the little finger tip; low means touching
  size: number;         // palm size on screen; the bigger, the closer to the camera
}

export const FINGER_COLOR: Record<Finger, string> = {
  thumb: '#ff7fae', index: '#efe4cc', middle: '#f4a81d', ring: '#7fd9c4', pinky: '#ff7fae',
};

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const TIPS: [Finger, number][] = [['thumb', 4], ['index', 8], ['middle', 12], ['ring', 16], ['pinky', 20]];
const SIDE_COLOR: Record<Side, string> = { left: '#e8771a', right: '#d6336c' };

// Without a graphics card it reads fewer frames, to leave CPU for the stage
const DETECT_MS = NO_GPU ? 66 : 40;
// How long to wait before asking for the camera, or loading the hand model, again after a failure
const CAMERA_RETRY_MS = 2000;
const MODEL_RETRY_MS = 5000;

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

// The camera can refuse the first ask when the kiosk has just started (still waking up, or held a moment
// longer by the browser that used it last), so this keeps asking until there is a picture, and opens it
// again if the picture stops. Only a refused permission stops it, since asking again can't change that.
async function openCamera(video: HTMLVideoElement): Promise<void> {
  for (let tries = 1; ; tries++) {
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        console.warn('Camera stopped, opening it again');
        void openCamera(video);
      }, { once: true });
      return;
    } catch (err) {
      stream?.getTracks().forEach((track) => track.stop());
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        console.error('Camera permission refused:', err);
        return;
      }
      console.warn(`Camera not ready (try ${tries}), trying again:`, err);
      await wait(CAMERA_RETRY_MS);
    }
  }
}

type Detector = (video: HTMLVideoElement, now: number) => Promise<NormalizedLandmark[][]>;

// Reading a frame takes longer than a display frame, so it happens in a worker and the stage keeps moving
function startWorker(): Promise<Detector> {
  return new Promise((resolve, reject) => {
    const worker = new Worker('/hand-tracking/hand-worker.js');
    let waiting: { done: (hands: NormalizedLandmark[][]) => void; fail: (err: unknown) => void } | null = null;
    // Set once the worker has died, even between frames. A terminated worker never answers, so every later
    // frame fails straight away instead of waiting for ever, and the caller can switch to the main thread.
    let dead: { err: unknown } | null = null;
    const fail = (err: unknown): void => {
      if (dead) return;
      dead = { err };
      worker.terminate();
      reject(err);
      waiting?.fail(err);
      waiting = null;
    };
    worker.onerror = (e) => fail(e.message);
    worker.onmessage = ({ data }) => {
      if (data.type === 'failed') fail(data.message);
      else if (data.type === 'hands') {
        const reply = waiting;
        waiting = null;
        reply?.done(data.landmarks);
      } else resolve(async (video, now) => {
        const frame = await createImageBitmap(video);
        if (dead) {
          frame.close();
          throw dead.err;
        }
        return new Promise((done, failFrame) => {
          waiting = { done, fail: failFrame };
          worker.postMessage({ type: 'frame', frame, time: now }, [frame]);
        });
      });
    };
    worker.postMessage({ type: 'init', wasm: WASM, model: MODEL, cpuOnly: NO_GPU });
  });
}

// The fallback if the worker can't run: works the same, but holds up the stage while it reads a frame
async function startMainThread(): Promise<Detector> {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(WASM);
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode: 'VIDEO' as const,
    numHands: 2,
  });
  const landmarker = await (NO_GPU
    ? HandLandmarker.createFromOptions(vision, options('CPU'))
    : HandLandmarker.createFromOptions(vision, options('GPU'))
      .catch(() => HandLandmarker.createFromOptions(vision, options('CPU'))));
  return async (video, now) => landmarker.detectForVideo(video, now).landmarks;
}

const clamp01 =(v: number): number => Math.max(0, Math.min(1, v));

// The middle of the palm barely moves when fingers fold, so bending a finger doesn't shift the puppet
const PALM_POINTS = [0, 5, 9, 13, 17];
const palmCentre = (lm: NormalizedLandmark[]): { x: number; y: number } => ({
  x: 1 - PALM_POINTS.reduce((sum, i) => sum + lm[i].x, 0) / PALM_POINTS.length,
  y: PALM_POINTS.reduce((sum, i) => sum + lm[i].y, 0) / PALM_POINTS.length,
});

// Where a side's hand is expected once it has been gone a while
const SIDE_START: Record<Side, number> = { left: 0.25, right: 0.75 };
const SIDE_FORGET_MS = 1000;
// Two readings closer than this share of a palm are the same hand seen twice
const SAME_HAND = 0.5;

function toPose(lm: NormalizedLandmark[], aspect: number): HandPose {
  const pt = (i: number): [number, number] => [(1 - lm[i].x) * aspect, lm[i].y];
  const dist = (a: [number, number], b: [number, number]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wrist = pt(0);
  const size = Math.max(dist(pt(9), wrist), 0.001);

  // A straight finger's tip sits much further from the wrist than its knuckle; a bent one barely further
  const straight = (tip: number, knuckle: number): number => {
    const ratio = dist(pt(tip), wrist) / Math.max(dist(pt(knuckle), wrist), 0.001);
    return clamp01((ratio - 1.15) / 0.6);
  };
  // The thumb is straight when its tip is as far from the base as the joints add up to; a folded thumb bends and reads lower
  const thumbLength = dist(pt(1), pt(2)) + dist(pt(2), pt(3)) + dist(pt(3), pt(4));
  const thumb = clamp01((dist(pt(1), pt(4)) / Math.max(thumbLength, 0.001) - 0.75) / 0.2);
  const pinky = straight(20, 17);
  const palm = palmCentre(lm);

  return {
    cx: palm.x,
    cy: palm.y,
    fingers: { thumb, index: straight(8, 5), middle: straight(12, 9), ring: straight(16, 13), pinky },
    pinch: dist(pt(4), pt(20)) / size,
    size,
  };
}

// Goes by screen position: MediaPipe's left/right label flips when fingers curl or the back of the hand shows.
// A lone hand stays with the side it was last on, so crossing the middle doesn't hand it to the other puppet.
function sidesOf(xs: number[], lastX: Record<Side, number>): Side[] {
  if (xs.length === 2) return xs[0] <= xs[1] ? ['left', 'right'] : ['right', 'left'];
  return xs.map((x) => (Math.abs(x - lastX.left) <= Math.abs(x - lastX.right) ? 'left' : 'right'));
}

export class HandTracker {
  // Reports the two hands closest to the camera each frame, so people standing behind are ignored
  async start(parent: HTMLElement, onFrame: (hands: Partial<Record<Side, HandPose>>) => void, isActive: () => boolean): Promise<void> {
    const box = document.createElement('figure');
    box.className = 'cam';
    const video = document.createElement('video');
    video.playsInline = true;
    video.muted = true;
    const overlay = document.createElement('canvas');
    box.append(video, overlay);
    parent.append(box);

    // The camera and the hand model start together and each keeps retrying, so neither waits on the other
    // and a camera that is slow to wake, or a network that isn't up yet at boot, doesn't need a reload.
    // (The camera used to be asked for only after the model had downloaded, and both gave up on one failure.)
    void openCamera(video);
    let detect: Detector | null = null;
    let onMainThread = false;
    const loadDetector = async (mainOnly: boolean): Promise<void> => {
      for (;;) {
        if (!mainOnly) {
          try {
            detect = await startWorker();
            return;
          } catch (err) {
            console.warn('Hand tracking worker failed, using the main thread:', err);
          }
        }
        try {
          detect = await startMainThread();
          onMainThread = true;
          return;
        } catch (err) {
          console.error(`Hand tracking unavailable, trying again in ${MODEL_RETRY_MS / 1000} s:`, err);
        }
        await wait(MODEL_RETRY_MS);
      }
    };
    void loadDetector(false);

    const octx = overlay.getContext('2d')!;
    overlay.width = 320;
    overlay.height = 240;
    let lastTime = -1;
    let lastDetect = -Infinity;
    let busy = false;
    const smoothers: Record<Side, PoseSmoother> = { left: new PoseSmoother(), right: new PoseSmoother() };
    const lastX = { ...SIDE_START };
    const lastSeen: Record<Side, number> = { left: -Infinity, right: -Infinity };

    const tick = (now: number): void => {
      requestAnimationFrame(tick);
      // One frame at a time, at the capped rate, once the model is loaded
      if (!detect || busy || now - lastDetect < DETECT_MS) return;
      // Nothing reads the hands on the start screen: one pass warms the model up, then it rests until Play
      const showing = parent.closest('.show-cam') !== null;
      if (lastTime >= 0 && !showing && !isActive()) return;
      if (video.readyState < 2 || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      lastDetect = now;
      busy = true;
      detect(video, now)
        .then((landmarks) => read(landmarks, showing), (err: unknown) => {
          // The main thread takes over from a failed worker once. Errors after that are only logged
          // (re-creating the landmarker on every error would leak it).
          if (onMainThread) throw err;
          console.warn('Hand tracking worker failed, using the main thread:', err);
          detect = null;
          onMainThread = true;
          void loadDetector(true);
        })
        .catch((err: unknown) => console.error('Hand tracking unavailable:', err))
        .finally(() => { busy = false; });
    };

    const read = (landmarks: NormalizedLandmark[][], showing: boolean): void => {
      const aspect = video.videoWidth / video.videoHeight;
      const closest = landmarks
        .map((lm) => ({ lm, pose: toPose(lm, aspect) }))
        .sort((a, b) => b.pose.size - a.pose.size)
        .slice(0, 2);
      if (closest.length === 2) {
        const [a, b] = [closest[0].pose, closest[1].pose];
        if (Math.hypot((a.cx - b.cx) * aspect, a.cy - b.cy) < a.size * SAME_HAND) closest.pop();
      }
      const time = performance.now();
      for (const side of ['left', 'right'] as Side[]) {
        if (time - lastSeen[side] > SIDE_FORGET_MS) lastX[side] = SIDE_START[side];
      }
      const sides = sidesOf(closest.map((c) => c.pose.cx), lastX);
      const hands: Partial<Record<Side, HandPose>> = {};
      closest.forEach((c, n) => {
        const side = sides[n];
        lastX[side] = c.pose.cx;
        lastSeen[side] = time;
        hands[side] = smoothers[side].smooth(c.pose, time);
      });
      onFrame(hands);

      if (!showing) return;
      octx.clearRect(0, 0, overlay.width, overlay.height);
      closest.forEach(({ lm }, i) => {
        const X = (n: number): number => (1 - lm[n].x) * overlay.width;
        const Y = (n: number): number => lm[n].y * overlay.height;
        octx.strokeStyle = SIDE_COLOR[sides[i]];
        octx.lineWidth = 2;
        octx.beginPath();
        for (const [a, b] of BONES) {
          octx.moveTo(X(a), Y(a));
          octx.lineTo(X(b), Y(b));
        }
        octx.stroke();
        // Same colours as the finger guide, so people can see which finger is which
        for (const [finger, tip] of TIPS) {
          octx.beginPath();
          octx.arc(X(tip), Y(tip), 6, 0, Math.PI * 2);
          octx.fillStyle = FINGER_COLOR[finger];
          octx.fill();
        }
      });
    };
    requestAnimationFrame(tick);
  }
}

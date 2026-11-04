import { HandLandmarker, FilesetResolver, type NormalizedLandmark } from '@mediapipe/tasks-vision';

export type Side = 'left' | 'right';
export type Finger = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';

// cx, cy: palm position on screen, 0..1. Fingers run from 0 (bent) to 1 (straight).
export interface HandPose {
  cx: number;
  cy: number;
  fingers: Record<Finger, number>;
  armLeft: number;      // the finger on the left of the screen, thumb or little finger
  armRight: number;
  pinch: number;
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

const DETECT_MS = 40;

const clamp01 =(v: number): number => Math.max(0, Math.min(1, v));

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
  const thumbOnLeft = pt(2)[0] < pt(17)[0];

  return {
    cx: 1 - lm[9].x,
    cy: lm[9].y,
    fingers: { thumb, index: straight(8, 5), middle: straight(12, 9), ring: straight(16, 13), pinky },
    armLeft: thumbOnLeft ? thumb : pinky,
    armRight: thumbOnLeft ? pinky : thumb,
    pinch: dist(pt(4), pt(8)) / size,
    size,
  };
}

// Goes by screen position: MediaPipe's left/right label flips when fingers curl or the back of the hand shows.
function sidesOf(landmarks: NormalizedLandmark[][]): Side[] {
  const xs = landmarks.map((lm) => 1 - lm[9].x);
  if (xs.length === 2) return xs[0] <= xs[1] ? ['left', 'right'] : ['right', 'left'];
  return xs.map((x) => (x < 0.5 ? 'left' : 'right'));
}

export class HandTracker {
  // Reports the two hands closest to the camera each frame, so people standing behind are ignored
  async start(parent: HTMLElement, onFrame: (hands: Partial<Record<Side, HandPose>>) => void): Promise<void> {
    const vision = await FilesetResolver.forVisionTasks(WASM);
    const options = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: 'VIDEO' as const,
      numHands: 2,
    });
    const landmarker = await HandLandmarker.createFromOptions(vision, options('GPU'))
      .catch(() => HandLandmarker.createFromOptions(vision, options('CPU')));

    const box = document.createElement('figure');
    box.className = 'cam';
    const video = document.createElement('video');
    video.playsInline = true;
    video.muted = true;
    const overlay = document.createElement('canvas');
    box.append(video, overlay);

    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    await video.play();
    parent.append(box);

    const octx = overlay.getContext('2d')!;
    overlay.width = 320;
    overlay.height = 240;
    let lastTime = -1;
    let lastDetect = -Infinity;

    const tick = (now: number): void => {
      requestAnimationFrame(tick);
      // Hand detection runs on the main thread, so it is capped at about 25 a second to leave room for the stage
      if (now - lastDetect < DETECT_MS) return;
      if (video.readyState < 2 || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      lastDetect = now;

      const res = landmarker.detectForVideo(video, now);
      const aspect = video.videoWidth / video.videoHeight;
      const closest = res.landmarks
        .map((lm) => ({ lm, pose: toPose(lm, aspect) }))
        .sort((a, b) => b.pose.size - a.pose.size)
        .slice(0, 2);
      const sides = sidesOf(closest.map((c) => c.lm));
      const hands: Partial<Record<Side, HandPose>> = {};
      closest.forEach((c, n) => { hands[sides[n]] = c.pose; });
      onFrame(hands);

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

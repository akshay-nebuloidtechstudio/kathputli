// Runs hand tracking off the main thread, so the stage keeps drawing while a frame is read.
// A classic worker, not a module, because MediaPipe loads its WASM with importScripts.
self.exports = {};
importScripts('/hand-tracking/vision_bundle.js');
const { FilesetResolver, HandLandmarker, FaceDetector } = self.exports;

let landmarker = null;
// Finds faces too, so src/owner.ts can tell whose hands they are. Null while it isn't running or has stopped.
let faceDetector = null;
let vision = null;
let faceSource = null;
let faceLoading = false;
let faceRestarts = 0;
let retryMs = 5000;
// A face check that keeps breaking while in use is given up after this many reloads
const FACE_RESTARTS = 5;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// The copy kept on the kiosk (public/hand-tracking) when the server has it, otherwise the internet one.
// A missing file comes back as the app's page (the server's fallback), so an HTML answer counts as missing.
async function pick({ local, remote, probe }) {
  try {
    const res = await fetch(probe || local, { method: 'HEAD', cache: 'no-store' });
    if (res.ok && !(res.headers.get('content-type') || '').includes('text/html')) return local;
  } catch { /* not there */ }
  return remote;
}

async function init({ wasm, model, face, cpuOnly, retry }) {
  retryMs = retry;
  vision = await FilesetResolver.forVisionTasks(await pick(wasm));
  const modelPath = await pick(model);
  const options = (delegate) => ({
    baseOptions: { modelAssetPath: modelPath, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
  });
  // On CPU-run WebGL the GPU option still starts, but is far slower than the CPU one
  landmarker = await (cpuOnly
    ? HandLandmarker.createFromOptions(vision, options('CPU'))
    : HandLandmarker.createFromOptions(vision, options('GPU'))
      .catch(() => HandLandmarker.createFromOptions(vision, options('CPU'))));
  // The face check loads in the background, so the hands don't wait for it. Until it is ready nobody is shut out.
  faceSource = face;
  void loadFace();
  self.postMessage({ type: 'ready' });
}

// Keeps trying until the face check loads (say the internet wasn't up yet when the kiosk started), every retryMs.
// Only the first failure is logged, so a kiosk left offline for days doesn't fill the console.
async function loadFace() {
  if (faceLoading) return;
  faceLoading = true;
  for (let tries = 1; ; tries++) {
    try {
      faceDetector = await FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: await pick(faceSource), delegate: 'CPU' },
        runningMode: 'VIDEO',
      });
      if (tries > 1) console.info(`Face check ready after ${tries} tries`);
      break;
    } catch (err) {
      if (tries === 1) console.warn(`Face check unavailable, hands work without it. Trying again every ${retryMs / 1000} s:`, err);
    }
    await wait(retryMs);
  }
  faceLoading = false;
}

const failed = (err) => self.postMessage({ type: 'failed', message: String(err) });

// Faces change slowly, so the face check runs on every FACE_EVERY-th reading and the hands never wait for it
const FACE_EVERY = 4;
let readings = 0;

// Face boxes as shares of the frame (0 to 1), not mirrored. The face check is optional: if it breaks, it is closed
// and loaded again, up to FACE_RESTARTS times, and the hands carry on without it meanwhile.
function readFaces(frame, time) {
  const detector = faceDetector;
  if (!detector) return null;
  try {
    const out = [];
    for (const d of detector.detectForVideo(frame, time).detections) {
      const b = d.boundingBox;
      if (b) out.push({ x: b.originX / frame.width, y: b.originY / frame.height, w: b.width / frame.width, h: b.height / frame.height });
    }
    return out;
  } catch (err) {
    faceDetector = null;
    try { detector.close(); } catch { /* already broken */ }
    if (++faceRestarts <= FACE_RESTARTS) {
      console.warn('Face check stopped, hands carry on without it. Loading it again:', err);
      setTimeout(() => void loadFace(), retryMs);
    } else {
      console.warn('Face check keeps stopping, hands carry on without it from now on:', err);
    }
    return null;
  }
}

self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    init(data).catch(failed);
    return;
  }
  try {
    const landmarks = landmarker.detectForVideo(data.frame, data.time).landmarks;
    // The hands go out at once; the faces follow as their own message, on their turn
    self.postMessage({ type: 'hands', landmarks });
    if (readings++ % FACE_EVERY === 0) {
      self.postMessage({ type: 'faces', faces: readFaces(data.frame, data.time) });
    }
  } catch (err) {
    failed(err);
  } finally {
    data.frame.close();
  }
};

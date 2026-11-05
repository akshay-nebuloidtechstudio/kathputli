// Runs hand tracking off the main thread, so the stage keeps drawing while a frame is read.
// A classic worker, not a module, because MediaPipe loads its WASM with importScripts.
self.exports = {};
importScripts('/hand-tracking/vision_bundle.js');
const { FilesetResolver, HandLandmarker } = self.exports;

let landmarker = null;

async function init({ wasm, model, cpuOnly }) {
  const vision = await FilesetResolver.forVisionTasks(wasm);
  const options = (delegate) => ({
    baseOptions: { modelAssetPath: model, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
  });
  // On CPU-run WebGL the GPU option still starts, but is far slower than the CPU one
  landmarker = await (cpuOnly
    ? HandLandmarker.createFromOptions(vision, options('CPU'))
    : HandLandmarker.createFromOptions(vision, options('GPU'))
      .catch(() => HandLandmarker.createFromOptions(vision, options('CPU'))));
  self.postMessage({ type: 'ready' });
}

const failed = (err) => self.postMessage({ type: 'failed', message: String(err) });

self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    init(data).catch(failed);
    return;
  }
  try {
    self.postMessage({ type: 'hands', landmarks: landmarker.detectForVideo(data.frame, data.time).landmarks });
  } catch (err) {
    failed(err);
  } finally {
    data.frame.close();
  }
};

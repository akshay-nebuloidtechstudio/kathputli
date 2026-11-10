// True when WebGL would run on the CPU: no graphics card, or its driver is blocked
function detectNoGpu(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl === null;
}

export const NO_GPU = detectNoGpu();
if (NO_GPU) console.info('running in low-graphics mode');

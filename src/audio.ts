let ctx: AudioContext | null = null;
const loop = new Audio('/audio/loop.mp3');
loop.loop = true;
loop.volume = 0.5;

export function isMuted(): boolean {
  return loop.muted;
}

export function setMuted(muted: boolean): void {
  loop.muted = muted;
}

export function unlockAudio(): void {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  // Browsers only start sound after a tap, so the loop starts with the first unlock and then keeps going
  if (loop.paused) loop.play().catch(() => {});
}


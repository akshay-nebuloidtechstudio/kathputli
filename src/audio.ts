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

// Pointerdown only counts as a gesture for a mouse; a finger counts on pointerup. Keep listening until the music is really playing.
const GESTURES = ['pointerdown', 'pointerup', 'keydown'];

export function startMusicOnFirstGesture(): void {
  for (const gesture of GESTURES) document.addEventListener(gesture, unlockAudio);
  loop.addEventListener('playing', () => {
    for (const gesture of GESTURES) document.removeEventListener(gesture, unlockAudio);
  }, { once: true });
}

export function unlockAudio(): void {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  // Browsers only start sound after a tap, so the loop starts with the first unlock and then keeps going
  if (loop.paused) loop.play().catch(() => {});
}


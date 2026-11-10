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
  // The kiosk browser allows sound without a tap (--autoplay-policy in kiosk/start-kiosk.bat), so try straight away.
  // Other browsers refuse this quietly, and the first tap starts the music instead.
  unlockAudio();
}

// Browsers only start sound after a tap, so the loop starts with the first unlock and then keeps going
export function unlockAudio(): void {
  if (loop.paused) loop.play().catch(() => {});
}

// Wooden "tik tik": a dry click (short filtered noise) with a quick low knock under it.
// No ringing tone, so it never sounds like crystal. strength 0 to 1 sets how hard it hits.
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function playTik(strength: number): void {
  if (loop.muted) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.02), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    const amp = 0.45 * strength;

    // The click
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2400;
    band.Q.value = 1.2;
    const click = ctx.createGain();
    click.gain.setValueAtTime(amp, t);
    click.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    src.connect(band).connect(click).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.03);

    // The wood knock under it, dropping in pitch
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(650, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.05);
    const knock = ctx.createGain();
    knock.gain.setValueAtTime(amp * 0.8, t);
    knock.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(knock).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  } catch {
    // No audio device: stay silent
  }
}

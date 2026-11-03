let ctx: AudioContext | null = null;

export function unlockAudio(): void {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
}

export function jingle(pitch = 1): void {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  for (let i = 0; i < 8; i++) {
    const t = t0 + i * 0.07 + Math.random() * 0.03;
    const f = (3000 + Math.random() * 2600) * pitch;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.045, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    gain.connect(ctx.destination);
    for (const m of [1, 1.47]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * m;
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  }
}

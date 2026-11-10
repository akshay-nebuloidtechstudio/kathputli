// When the How-to-play cards are on screen during a session (src/howto.ts).
// Each window is [from, to) in milliseconds since Play was pressed. Pure timing, no DOM and no imports,
// so tests/howto.test.mjs can load it.
export const HOW_TO_WINDOWS: readonly (readonly [number, number])[] = [
  [1000, 11000],
  [30000, 40000],
  [60000, 70000],
];

// Plain loop, not .some(): this runs every frame and must not allocate
export function howToOpenAt(elapsedMs: number): boolean {
  for (let i = 0; i < HOW_TO_WINDOWS.length; i++) {
    const [from, to] = HOW_TO_WINDOWS[i];
    if (elapsedMs >= from && elapsedMs < to) return true;
  }
  return false;
}

// The kathputli groove: a 16-beat dance phrase. The puppets dance it by themselves when nobody is at the kiosk,
// and fall into it when a player's hand moves fast and at random (MotionMeter in control.ts), so wild moves still
// look like a proper dance. Kathputli style: the strings jerk the puppet up on every beat and it lands with a thump,
// the arms flick up in turn, the body steps from side to side and the head tilts, it bows in time, and each phrase
// ends in a twirl or two hops. Pure functions, so tests/dance.test.mjs can check them without a browser.

// Beats per second: a quick folk tempo, quicker still the wilder the hand
export const BEAT_HZ_CALM = 2.1;
export const BEAT_HZ_WILD = 2.7;
export const PHRASE_BEATS = 16;
// The phrase's last figure starts here: a twirl in even phrases, hops on this beat and 2 beats later in odd ones
export const FINALE_BEAT = 12;
// How far the strings jerk up on a strong beat. The first 18 (SLACK in control.ts) only takes up the slack it stands with.
export const HOP = 40;
// How far the body steps sideways on each beat, in stage units
export const SWAY = 26;

export interface Groove {
  lift: number;      // strings above their standing height
  sway: number;      // sideways from where the hand puts the puppet
  tilt: number;      // head tilt, -1 to 1, + towards stage right
  armLeft: number;   // 0 down, 1 up, as in Pose
  armRight: number;
  head: number;      // 1 upright, 0 fully nodded
  waist: number;     // 1 upright, 0 fully bowed
}

export type Finale = 'twirl' | 'hop' | null;

const inPhrase = (beat: number): number => ((beat % PHRASE_BEATS) + PHRASE_BEATS) % PHRASE_BEATS;
const isHopPhrase = (beat: number): boolean => Math.floor(beat / PHRASE_BEATS) % 2 !== 0;

// What starts on whole beat `beat`: the phrase's twirl, a hop, or nothing
export function finaleAt(beat: number): Finale {
  const n = inPhrase(beat);
  if (isHopPhrase(beat)) return n === FINALE_BEAT || n === FINALE_BEAT + 2 ? 'hop' : null;
  return n === FINALE_BEAT ? 'twirl' : null;
}

// The groove at `beats`, a running beat count (whole numbers are the beats). dir mirrors it: -1 for the man on the
// left, 1 for the lady on the right, so the two dance as mirror images. Writes into `out`, as it runs every frame.
export function grooveAt(beats: number, dir: -1 | 1, out: Groove): Groove {
  const beat = Math.floor(beats);
  const f = beats - beat;                   // 0 on the beat, nearly 1 just before the next
  const n = inPhrase(beat);
  const hops = isHopPhrase(beat);
  const strong = n % 2 === 0;
  const accent = strong ? 1 : 0.6;
  const pulse = Math.sin(Math.PI * f);      // 0 on the beat (the landing), 1 at the top of the bounce
  // The bounce is pulse squared: it rests on the floor around each beat instead of floating, so it lands with a thump
  const side = Math.cos(Math.PI * beats);   // +1 on strong beats, -1 on weak ones, smooth in between
  let step = 0;    // sideways step, times SWAY
  let roll = 0;    // head tilt
  let bounce = 0;
  // The outer arm is the one away from the other puppet: the man's left, the lady's right
  let outer = 0;
  let inner = 0;
  let head = 1;
  let waist = 1;
  if (n < 4) {
    // Thumka: a bounce on every beat, the arms flick up in turn, the body steps away from the raised arm
    // and the head tilts towards it. The arms stop at about shoulder height: flicked any higher, they snap
    // straight and throw the whole puppet into the air.
    step = 1;
    roll = 0.8;
    bounce = accent;
    outer = strong ? 0.7 : 0.25;
    inner = strong ? 0.25 : 0.7;
    head = 0.7 + 0.3 * pulse;
  } else if (n < 8) {
    // Both hands held high and bigger steps, growing in and fading out so the body never jumps sideways.
    // A lighter bounce, and the hands stay still: with the arms this high, every jerk on them lifts the body.
    step = n === 4 ? 1 + 0.4 * f : n === 7 ? 1.4 * (1 - f) : 1.4;
    roll = n === 4 ? 0.8 + 0.2 * f : n === 7 ? 1 - f : 1;
    bounce = 0.5 * accent;
    outer = 0.8;
    inner = 0.8;
    head = 0.85 + 0.15 * pulse;
  } else if (n < 12) {
    // Jhuk: a quick bow with the head on each strong beat, hands held out low, and a bounce on the weak ones
    const bowing = strong && f < 0.6;
    bounce = strong ? 0 : 0.8;
    outer = 0.3;
    inner = 0.3;
    waist = bowing ? 0.25 : 1;
    head = bowing ? 0.45 : 1;
  } else {
    // Finale (main.ts starts the twirl or the hops): arms out with a light bounce for the twirl. For the hops they
    // stay low, as each hop flings them up by itself (JUMP_ARMS in puppets.ts).
    bounce = hops ? 0 : 0.5 * accent;
    outer = hops ? 0.3 : 0.6;
    inner = outer;
    head = 0.9 + 0.1 * pulse;
    // The steps come back in through the last beat, ready for the next phrase
    if (n === PHRASE_BEATS - 1) {
      step = f;
      roll = 0.8 * f;
    }
  }
  out.lift = HOP * bounce * pulse * pulse;
  out.sway = -dir * SWAY * step * side;
  out.tilt = dir * roll * side;
  out.armLeft = dir < 0 ? outer : inner;
  out.armRight = dir < 0 ? inner : outer;
  out.head = head;
  out.waist = waist;
  return out;
}

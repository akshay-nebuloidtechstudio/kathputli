// The stage curtain. src/main.ts plays it when a session starts and when it ends:
// Play: everything goes black, the closed curtain shows with the view zoomed in on it, it holds, then the curtain opens
// while the view zooms out to the normal stage.
// The end: the view zooms in on the curtain while it closes, then everything goes black.
// The curtain sits between the puppets (the canvas) and the front frame (public/stage/front.png), so the arch and the
// drapes are in front of it. Its box and look are in section 2 of src/style.css. The black cover is above the header,
// the footer and the start screen.

const ZOOM = 1.8;        // how far the view zooms in on the curtain
const FADE_MS = 500;     // everything fades to or from black
const HOLD_MS = 800;     // the closed curtain stays on screen this long before it opens
const OPEN_MS = 2200;    // the curtain opens while the view zooms out
const CLOSE_MS = 1200;   // the view zooms in while the curtain closes

export interface Curtain {
  // Play: black, the closed curtain, then it opens while the view zooms out to normal
  opening(): Promise<void>;
  // The end: the view zooms in on the curtain while it closes, then everything goes black
  closing(): Promise<void>;
  // Everything fades up from black
  reveal(): Promise<void>;
  // Puts the stage back to normal at once, stopping any curtain animation (used if a step fails, so Play still works)
  reset(): void;
}

export const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// Plays keyframes on an element, then leaves it in the last keyframe's state
function run(el: HTMLElement, frames: Keyframe[], ms: number): Promise<void> {
  const anim = el.animate(frames, { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
  return anim.finished.then(() => {
    Object.assign(el.style, frames[frames.length - 1]);
    anim.cancel();
  });
}

export function createCurtain(root: HTMLElement, after: Element): Curtain {
  const cover = document.createElement('div');
  cover.className = 'stage-cover';
  root.append(cover);

  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.hidden = true;
  const left = document.createElement('div');
  left.className = 'curtain-half curtain-left';
  const right = document.createElement('div');
  right.className = 'curtain-half curtain-right';
  curtain.append(left, right);
  // Straight after the puppets' canvas, so the front frame stays in front of the curtain
  after.after(curtain);

  const fade = (from: string, to: string): Promise<void> => run(cover, [{ opacity: from }, { opacity: to }], FADE_MS);

  return {
    async opening() {
      await fade('0', '1');
      // Under the black: the closed curtain, with the view zoomed in on it
      curtain.hidden = false;
      left.style.transform = 'translateX(0)';
      right.style.transform = 'translateX(0)';
      root.style.transform = `scale(${ZOOM})`;
      await fade('1', '0');
      await wait(HOLD_MS);
      await Promise.all([
        run(left, [{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], OPEN_MS),
        run(right, [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], OPEN_MS),
        run(root, [{ transform: `scale(${ZOOM})` }, { transform: 'scale(1)' }], OPEN_MS),
      ]);
      root.style.transform = '';
      curtain.hidden = true;
    },

    async closing() {
      // Open (the halves are off the opening, so nothing shows) while the view zooms in on it
      curtain.hidden = false;
      left.style.transform = 'translateX(-100%)';
      right.style.transform = 'translateX(100%)';
      await Promise.all([
        run(left, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], CLOSE_MS),
        run(right, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], CLOSE_MS),
        run(root, [{ transform: 'scale(1)' }, { transform: `scale(${ZOOM})` }], CLOSE_MS),
      ]);
      await fade('0', '1');
      // Under the black: the normal view, and the curtain away
      root.style.transform = '';
      curtain.hidden = true;
    },

    reveal: () => fade('1', '0'),

    reset() {
      for (const el of [cover, curtain, left, right, root]) {
        for (const anim of el.getAnimations()) anim.cancel();
      }
      cover.style.opacity = '0';
      root.style.transform = '';
      left.style.transform = 'translateX(0)';
      right.style.transform = 'translateX(0)';
      curtain.hidden = true;
    },
  };
}

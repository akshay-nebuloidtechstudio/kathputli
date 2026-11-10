// The side banners: a live finger guide on the right, a follow-along dance on the left.

import { FINGER_COLOR, type Finger, type HandPose } from './hands';
import { setKey, type Key } from './i18n';

const HOLD_SECONDS = 0.35;
const STEP_TIMEOUT_SECONDS = 9;
const CHEER_SECONDS = 1.1;
const FINALE_SECONDS = 4;
// Tracking drops out for moments; only a longer gap means the player really left
const HANDS_GONE_SECONDS = 2.5;

interface GuideRow { finger: Finger; name: Key; does: Key; }

const GUIDE: GuideRow[] = [
  { finger: 'index', name: 'guide.index', does: 'guide.index.does' },
  { finger: 'middle', name: 'guide.middle', does: 'guide.middle.does' },
  { finger: 'ring', name: 'guide.ring', does: 'guide.ring.does' },
  { finger: 'pinky', name: 'guide.pinky', does: 'guide.pinky.does' },
  { finger: 'thumb', name: 'guide.thumb', does: 'guide.thumb.does' },
];

interface Step {
  name: Key;
  how: Key;
  fingers: Finger[];
  done: (h: HandPose) => boolean;
}

const STEPS: Step[] = [
  {
    name: 'step.arms', how: 'step.arms.how', fingers: ['index', 'middle'],
    done: (h) => h.fingers.index > 0.6 && h.fingers.middle > 0.6,
  },
  {
    name: 'step.head', how: 'step.head.how', fingers: ['pinky'],
    done: (h) => h.fingers.pinky < 0.35,
  },
  {
    name: 'step.one', how: 'step.one.how', fingers: ['index'],
    done: (h) => h.fingers.index < 0.4 && h.fingers.middle > 0.5,
  },
  {
    name: 'step.other', how: 'step.other.how', fingers: ['middle'],
    done: (h) => h.fingers.middle < 0.4 && h.fingers.index > 0.5,
  },
  {
    name: 'step.waist', how: 'step.waist.how', fingers: ['ring'],
    done: (h) => h.fingers.ring < 0.35,
  },
  {
    name: 'step.spin', how: 'step.spin.how', fingers: ['thumb', 'pinky'],
    done: (h) => h.pinch < 0.32,
  },
];

function el(tag: string, className: string, parent: HTMLElement, key: Key | null = null): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (key) setKey(node, key);
  parent.append(node);
  return node;
}

export class FingerGuide {
  private bars = new Map<Finger, HTMLElement>();
  private shown: HandPose | null | undefined;

  constructor(stage: HTMLElement) {
    const panel = el('aside', 'banner banner-right', stage);
    el('div', 'banner-title', panel, 'guide.title');
    for (const row of GUIDE) {
      const item = el('div', 'guide-row', panel);
      item.style.setProperty('--finger', FINGER_COLOR[row.finger]);
      el('i', 'guide-dot', item);
      const words = el('div', 'guide-words', item);
      el('div', 'guide-name', words, row.name);
      el('div', 'guide-does', words, row.does);
      const meter = el('div', 'guide-meter', words);
      this.bars.set(row.finger, el('b', '', meter));
    }
    const pinch = el('div', 'guide-row', panel);
    pinch.style.setProperty('--finger', FINGER_COLOR.index);
    el('i', 'guide-dot', pinch);
    const words = el('div', 'guide-words', pinch);
    el('div', 'guide-name', words, 'guide.pinch');
    el('div', 'guide-does', words, 'guide.pinch.does');
    const circle = el('div', 'guide-row', panel);
    circle.style.setProperty('--finger', FINGER_COLOR.index);
    el('i', 'guide-dot', circle);
    const circleWords = el('div', 'guide-words', circle);
    el('div', 'guide-name', circleWords, 'guide.circle');
    el('div', 'guide-does', circleWords, 'guide.circle.does');
    el('div', 'guide-note', panel, 'guide.hands');
  }

  // Each bar moves with the real finger, so people can see what the camera reads
  show(hand: HandPose | null): void {
    // Hands arrive slower than frames, so most frames have nothing new to write
    if (hand === this.shown) return;
    this.shown = hand;
    for (const [finger, bar] of this.bars) {
      bar.style.width = `${(hand ? hand.fingers[finger] : 0) * 100}%`;
    }
  }
}

export type DanceEvent = 'step' | 'finale' | null;

export class DanceCoach {
  private rows: HTMLElement[] = [];
  private big: HTMLElement;
  private how: HTMLElement;
  private dots: HTMLElement;
  private index = 0;
  private held = 0;
  private stepTime = 0;
  private cheer = 0;
  private finale = 0;
  private dancing = false;
  private gone = 0;

  constructor(parent: HTMLElement) {
    const panel = el('aside', 'banner banner-left', parent);
    el('div', 'banner-title', panel, 'dance.title');

    const now = el('div', 'dance-now', panel);
    this.big = el('div', 'dance-big', now);
    this.how = el('div', 'dance-how', now);
    this.dots = el('div', 'dance-fingers', now);

    const list = el('ol', 'dance-list', panel);
    for (const step of STEPS) {
      const li = el('li', '', list);
      el('span', 'dance-list-name', li, step.name);
      this.rows.push(li);
    }
    this.showAttract();
  }

  private showWords(big: Key, how: Key | null, fingers: Finger[] = []): void {
    setKey(this.big, big);
    setKey(this.how, how);
    this.dots.replaceChildren();
    for (const finger of fingers) {
      const dot = el('i', 'guide-dot', this.dots);
      dot.style.setProperty('--finger', FINGER_COLOR[finger]);
    }
  }

  private showAttract(): void {
    this.showWords('dance.attract', 'dance.attract.how');
    this.markRows(-1);
  }

  private showStep(): void {
    const step = STEPS[this.index];
    this.showWords(step.name, step.how, step.fingers);
    this.markRows(this.index);
  }

  private markRows(current: number): void {
    this.rows.forEach((row, i) => {
      row.classList.toggle('is-now', i === current);
      row.classList.toggle('is-done', current >= 0 && i < current);
    });
  }

  // Back to the invitation, ready for the next player
  reset(): void {
    this.finale = 0;
    this.cheer = 0;
    this.gone = 0;
    this.dancing = false;
    this.showAttract();
  }

  // `hands` is a scratch array refilled every frame: read it here, never keep it
  update(hands: readonly HandPose[], dt: number): DanceEvent {
    if (this.finale > 0) {
      this.finale -= dt;
      if (this.finale <= 0) {
        this.dancing = false;
        this.showAttract();
      }
      return null;
    }

    if (hands.length === 0) {
      this.gone += dt;
      if (this.dancing && this.gone >= HANDS_GONE_SECONDS) {
        this.dancing = false;
        this.showAttract();
      }
      return null;
    }
    this.gone = 0;

    if (!this.dancing) {
      this.dancing = true;
      this.index = 0;
      this.held = 0;
      this.stepTime = 0;
      this.cheer = 0;
      this.showStep();
    }

    if (this.cheer > 0) {
      this.cheer -= dt;
      if (this.cheer <= 0) this.showStep();
      return null;
    }

    const step = STEPS[this.index];
    this.stepTime += dt;
    this.held = hands.some(step.done) ? this.held + dt : 0;
    const passed = this.held >= HOLD_SECONDS;

    if (!passed && this.stepTime < STEP_TIMEOUT_SECONDS) return null;

    this.index += 1;
    this.held = 0;
    this.stepTime = 0;

    if (this.index >= STEPS.length) {
      this.finale = FINALE_SECONDS;
      this.showWords('dance.finale', 'dance.finale.how');
      this.markRows(STEPS.length);
      return 'finale';
    }
    if (passed) {
      this.cheer = CHEER_SECONDS;
      // Says what comes next, so the panel is never left without an instruction
      this.showWords('dance.cheer', STEPS[this.index].name);
      this.markRows(this.index);
      return 'step';
    }
    this.showStep();
    return null;
  }
}

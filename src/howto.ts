// The How-to-play glass cards: three gestures on the left, three on the right. They slide in from
// their own edge at the times set in src/howtoTiming.ts, and slide back out. Styles: section 8 of src/style.css.
import { setKey, type Key } from './i18n';
import { howToOpenAt } from './howtoTiming';

interface Gesture {
  finger: string; // icon file in public/gesture-icons/
  name: Key;      // the short name, the same as the start screen row
  how: Key;       // what to do with the finger
}

// The first three of the start screen's six gestures on the left, the last three on the right
const LEFT: Gesture[] = [
  { finger: 'pinky', name: 'guide.pinky.does', how: 'howto.head' },
  { finger: 'ring', name: 'guide.ring.does', how: 'howto.waist' },
  { finger: 'index', name: 'guide.index.does', how: 'howto.one' },
];
const RIGHT: Gesture[] = [
  { finger: 'middle', name: 'guide.middle.does', how: 'howto.other' },
  { finger: 'thumb', name: 'guide.thumb.does', how: 'howto.jump' },
  { finger: 'pinch', name: 'guide.pinch.does', how: 'howto.spin' },
];

function buildCard(side: 'left' | 'right', gestures: Gesture[]): HTMLElement {
  const card = document.createElement('div');
  card.className = `howto-card howto-${side}`;
  for (const gesture of gestures) {
    const row = document.createElement('div');
    row.className = 'howto-item';
    const icon = document.createElement('img');
    icon.className = 'howto-icon';
    icon.src = `/gesture-icons/${gesture.finger}.png`;
    icon.alt = '';
    const text = document.createElement('div');
    text.className = 'howto-text';
    const name = document.createElement('div');
    name.className = 'howto-name';
    setKey(name, gesture.name);
    const how = document.createElement('div');
    how.className = 'howto-how';
    setKey(how, gesture.how);
    text.append(name, how);
    row.append(icon, text);
    card.append(row);
  }
  return card;
}

export interface HowToPlay {
  /** Milliseconds since Play was pressed, or null when no session runs. Safe to call every frame. */
  update(elapsedMs: number | null): void;
}

export function createHowToPlay(stageRoot: HTMLElement): HowToPlay {
  const cards = [buildCard('left', LEFT), buildCard('right', RIGHT)];
  stageRoot.append(...cards);
  // Written only when the state changes, not every frame
  let open = false;
  return {
    update(elapsedMs) {
      const shouldOpen = elapsedMs !== null && howToOpenAt(elapsedMs);
      if (shouldOpen === open) return;
      open = shouldOpen;
      for (const card of cards) card.classList.toggle('howto-open', open);
    },
  };
}

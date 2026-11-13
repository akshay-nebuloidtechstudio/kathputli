// The dark header bar across the top of every screen: event logos on the left, the title and tagline in the
// middle, and a right-hand slot (returned) that holds the sound and language buttons (src/footer.ts) on the
// start screen and the countdown (src/main.ts) in a session.
// The PNGs in public/logos are the official logos, cropped: IITF in its own colours, the black Rajasthan
// emblem turned white so it shows on the dark bar.
import { setKey } from './i18n';

const LOGOS = [
  { id: 'iitf', alt: 'India International Trade Fair' },
  { id: 'rajasthan', alt: 'Government of Rajasthan' },
];

export function createHeader(stage: HTMLElement): HTMLElement {
  const header = document.createElement('header');
  header.className = 'site-header';

  const logos = document.createElement('div');
  logos.className = 'event-logos';
  logos.innerHTML = LOGOS
    .map(({ id, alt }) => `<img class="event-logo event-logo-${id}" src="/logos/${id}.png" alt="${alt}" draggable="false" />`)
    .join('<span class="event-logo-divider" aria-hidden="true"></span>');

  const title = document.createElement('div');
  title.className = 'header-title';
  const digital = document.createElement('span');
  digital.className = 'header-title-digital';
  digital.textContent = 'Digital';
  const main = document.createElement('h1');
  main.className = 'header-title-main';
  setKey(main, 'start.title');
  const tagline = document.createElement('div');
  tagline.className = 'header-tagline';
  setKey(tagline, 'start.tagline');
  title.append(digital, main, tagline);

  const right = document.createElement('div');
  right.className = 'header-right';
  header.append(logos, title, right);
  stage.append(header);
  return right;
}

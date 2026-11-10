// The footer bar: Back on the left while a session runs (the start screen's Play button sits in the middle of
// it). The sound and language buttons go into the header's right-hand slot and hide during a session, when
// the countdown takes their place.

import { LANGUAGES, getLang, setKey, setLang, t, type LangGroup } from './i18n';
import { isMuted, setMuted } from './audio';

const GLOBE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <circle cx="12" cy="12" r="10"/>
  <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>
</svg>`;

const SOUND_ON_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>
</svg>`;

const SOUND_OFF_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>
</svg>`;

export interface Footer {
  // During a session sound and language are hidden, so only hands can change the stage
  setSession(active: boolean): void;
}

export function createFooter(root: HTMLElement, controlsSlot: HTMLElement, onBack: () => void): Footer {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';

  const left = document.createElement('div');
  left.className = 'footer-left';

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'back-button';
  back.hidden = true;
  setKey(back, 'back');
  back.addEventListener('click', onBack);

  // Sound sits just left of the language button, top right in the header
  const sound = document.createElement('button');
  sound.type = 'button';
  sound.className = 'sound-button';
  sound.setAttribute('aria-label', 'Sound');
  const paintSound = (): void => {
    sound.innerHTML = isMuted() ? SOUND_OFF_ICON : SOUND_ON_ICON;
    sound.setAttribute('aria-pressed', String(isMuted()));
  };
  sound.addEventListener('click', () => {
    setMuted(!isMuted());
    paintSound();
  });
  paintSound();
  left.append(back);

  const language = document.createElement('div');
  language.className = 'footer-language';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'language-button';
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.dataset.i18nLabel = 'footer.language';
  button.setAttribute('aria-label', t('footer.language'));
  button.innerHTML = GLOBE_ICON;
  const current = document.createElement('span');
  const caret = document.createElement('span');
  caret.className = 'language-caret';
  caret.textContent = '▼';
  button.append(current, caret);

  // Two groups (International, India), each a two-column grid of "name CODE" buttons
  const menu = document.createElement('div');
  menu.className = 'language-menu';
  menu.setAttribute('role', 'listbox');
  menu.hidden = true;

  const setOpen = (open: boolean): void => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };

  const refresh = (): void => {
    const lang = getLang();
    current.textContent = LANGUAGES.find((l) => l.id === lang)?.name ?? '';
    for (const item of menu.querySelectorAll<HTMLElement>('button')) {
      const selected = item.dataset.lang === lang;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-selected', String(selected));
    }
  };

  const GROUP_TITLES: Record<LangGroup, string> = { world: 'International', india: 'India' };
  for (const group of ['world', 'india'] as const) {
    const title = document.createElement('div');
    title.className = 'language-group-title';
    title.textContent = GROUP_TITLES[group];
    const grid = document.createElement('ul');
    grid.className = 'language-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', GROUP_TITLES[group]);
    for (const { id, name } of LANGUAGES.filter((l) => l.group === group)) {
      const row = document.createElement('li');
      const option = document.createElement('button');
      option.type = 'button';
      option.setAttribute('role', 'option');
      option.dataset.lang = id;
      option.lang = id;
      const label = document.createElement('span');
      label.className = 'language-name';
      label.dir = 'auto';
      label.textContent = name;
      const code = document.createElement('span');
      code.className = 'language-code';
      code.textContent = id.toUpperCase();
      option.append(label, code);
      option.addEventListener('click', () => {
        setLang(id);
        refresh();
        setOpen(false);
        button.focus();
      });
      row.append(option);
      grid.append(row);
    }
    menu.append(title, grid);
  }

  // Testing only: 4 clicks on the language button within 2s shows the camera preview
  const TAP_WINDOW_MS = 2000;
  const TAPS_TO_SHOW_CAM = 4;
  let taps: number[] = [];
  button.addEventListener('click', () => {
    const now = Date.now();
    taps = taps.filter((t) => now - t < TAP_WINDOW_MS);
    taps.push(now);
    if (taps.length >= TAPS_TO_SHOW_CAM) {
      taps = [];
      root.classList.toggle('show-cam');
    }
  });
  button.addEventListener('click', () => setOpen(menu.hasAttribute('hidden')));
  document.addEventListener('click', (event) => {
    if (!language.contains(event.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  language.append(menu, button);
  const controls = document.createElement('div');
  controls.className = 'header-controls';
  controls.append(sound, language);
  controlsSlot.append(controls);
  footer.append(left);
  root.append(footer);
  refresh();

  return {
    setSession(active: boolean): void {
      back.hidden = !active;
      controls.hidden = active;
      // The whole bottom bar (including Back) is removed during a session
      footer.hidden = active;
      setOpen(false);
    },
  };
}

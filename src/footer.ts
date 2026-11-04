// The footer sits above every screen: Back on the left while a session runs, language on the right.

import { LANGUAGES, getLang, setKey, setLang, t } from './i18n';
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
  // During a session the language button is locked, so only hands can change the stage
  setSession(active: boolean): void;
}

export function createFooter(root: HTMLElement, onBack: () => void): Footer {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';

  // The left group always keeps its width, so the language button stays on the right on every screen
  const left = document.createElement('div');
  left.className = 'footer-left';

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'back-button';
  back.hidden = true;
  setKey(back, 'back');
  back.addEventListener('click', onBack);

  // Sound sits just left of the language button, on the right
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
  caret.textContent = '▲';
  button.append(current, caret);

  const menu = document.createElement('ul');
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

  for (const { id, name } of LANGUAGES) {
    const row = document.createElement('li');
    const option = document.createElement('button');
    option.type = 'button';
    option.setAttribute('role', 'option');
    option.dataset.lang = id;
    option.lang = id;
    option.textContent = name;
    option.addEventListener('click', () => {
      setLang(id);
      refresh();
      setOpen(false);
      button.focus();
    });
    row.append(option);
    menu.append(row);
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
  const right = document.createElement('div');
  right.className = 'footer-right';
  right.append(sound, language);
  footer.append(left, right);
  root.append(footer);
  refresh();

  return {
    setSession(active: boolean): void {
      back.hidden = !active;
      footer.classList.toggle('is-locked', active);
      setOpen(false);
    },
  };
}

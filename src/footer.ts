// The footer sits above every screen, so the language button is always there.

import { LANGUAGES, getLang, setKey, setLang, t } from './i18n';

const CAMERA_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
  <circle cx="12" cy="13" r="4"/>
</svg>`;

const GLOBE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <circle cx="12" cy="12" r="10"/>
  <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>
</svg>`;

export function createFooter(root: HTMLElement): void {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';

  const privacy = document.createElement('div');
  privacy.className = 'footer-privacy';
  privacy.innerHTML = CAMERA_ICON;
  const privacyText = document.createElement('span');
  setKey(privacyText, 'footer.privacy');
  privacy.append(privacyText);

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

  button.addEventListener('click', () => setOpen(menu.hasAttribute('hidden')));
  document.addEventListener('click', (event) => {
    if (!language.contains(event.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  language.append(menu, button);

  const eventName = document.createElement('div');
  eventName.className = 'footer-event';
  setKey(eventName, 'footer.event');

  footer.append(privacy, language, eventName);
  root.append(footer);
  refresh();
}

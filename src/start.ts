import { setLang, getLang } from './i18n';

function buildOverlay(): HTMLElement {
  const el = document.createElement('div');
  el.id = 'start-screen';

  // ::before and ::after draw the top two corner brackets; these are the bottom two
  el.innerHTML = `
    <div class="corner-bl"></div>
    <div class="corner-br"></div>

    <div class="ss-top-left">
      <span class="ss-status-dot"></span>
      <span data-i18n="start.status"></span>
    </div>

    <div class="ss-top-right">
      <span data-i18n="start.theatre"></span>
      <span class="ss-badge-outline" data-i18n="start.vision"></span>
    </div>

    <div class="ss-title">
      <div class="ss-title-main" data-i18n="start.title"></div>
      <div class="ss-title-sub" data-i18n="start.subtitle"></div>
    </div>

    <div class="ss-card" data-i18n="start.tagline"></div>

    <div class="ss-btn-wrap" id="ss-btn-wrap">
      <div class="ss-btn-ring"></div>
      <div class="ss-btn">
        <span class="ss-btn-hand">🖐</span>
        <span class="ss-btn-label" data-i18n="start.button"></span>
      </div>
    </div>

    <div class="ss-hint" data-i18n="start.hint"></div>
  `;
  return el;
}

export function createStartScreen(root: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const overlay = buildOverlay();
    root.appendChild(overlay);
    setLang(getLang());

    const btn = overlay.querySelector('#ss-btn-wrap') as HTMLElement;
    btn.addEventListener('click', () => {
      overlay.classList.add('fade-out');
      overlay.addEventListener('animationend', () => {
        overlay.remove();
        resolve();
      }, { once: true });
    });
  });
}

import { setLang, getLang } from './i18n';

export interface StartScreen {
  show(): void;
  hide(): void;
}

// The overlay sits over the blurred puppet stage; Play starts a 60 second session
export function createStartScreen(root: HTMLElement, onPlay: () => void): StartScreen {
  const overlay = document.createElement('div');
  overlay.id = 'start-screen';
  overlay.innerHTML = `
    <div class="ss-title">
      <div class="ss-title-main" data-i18n="start.title"></div>
      <div class="ss-card" data-i18n="start.tagline"></div>
    </div>

    <div class="ss-instructions">
      <div class="ss-instructions-title" data-i18n="guide.title"></div>
      <div class="ss-instructions-grid">
        <div class="ss-instructions-row"><span data-i18n="guide.middle"></span><span data-i18n="guide.middle.does"></span></div>
        <div class="ss-instructions-row"><span data-i18n="guide.ring"></span><span data-i18n="guide.ring.does"></span></div>
        <div class="ss-instructions-row"><span data-i18n="guide.thumb"></span><span data-i18n="guide.thumb.does"></span></div>
        <div class="ss-instructions-row"><span data-i18n="guide.pinky"></span><span data-i18n="guide.pinky.does"></span></div>
        <div class="ss-instructions-row"><span data-i18n="guide.pinch"></span><span data-i18n="guide.pinch.does"></span></div>
        <div class="ss-instructions-row"><span data-i18n="guide.circle"></span><span data-i18n="guide.circle.does"></span></div>
      </div>
      <div class="ss-instructions-note" data-i18n="guide.hands"></div>
    </div>

    <button type="button" class="ss-btn-wrap" id="ss-btn-wrap">
      <span class="ss-btn-ring"></span>
      <span class="ss-btn">
        <span class="ss-btn-label" data-i18n="start.button"></span>
      </span>
    </button>
  `;
  root.appendChild(overlay);
  setLang(getLang());

  overlay.querySelector('#ss-btn-wrap')!.addEventListener('click', onPlay);

  return {
    show: () => overlay.classList.remove('fade-out'),
    hide: () => overlay.classList.add('fade-out'),
  };
}

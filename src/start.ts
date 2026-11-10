import { setLang, getLang } from './i18n';

export interface StartScreen {
  show(): void;
  hide(): void;
}

// Each gesture icon is a hand photo with the finger that controls it highlighted gold
function handIcon(finger: string): string {
  return `<img class="ss-gesture-icon" src="/gesture-icons/${finger}.png" alt="" />`;
}

const HEAD_ICON = handIcon('pinky');
const WAIST_ICON = handIcon('ring');
const ARM_ICON = handIcon('index');
const OTHER_ARM_ICON = handIcon('middle');
const JUMP_ICON = handIcon('thumb');
const SPIN_ICON = handIcon('pinch');

// The overlay sits over the blurred puppet stage; Play starts a 60 second session
export function createStartScreen(root: HTMLElement, onPlay: () => void): StartScreen {
  const overlay = document.createElement('div');
  overlay.id = 'start-screen';
  overlay.innerHTML = `
    <div class="ss-gestures">
      <div class="ss-gesture-row">
        <div class="ss-gesture">${HEAD_ICON}<span data-i18n="guide.pinky.does"></span></div>
        <div class="ss-gesture">${WAIST_ICON}<span data-i18n="guide.ring.does"></span></div>
        <div class="ss-gesture">${ARM_ICON}<span data-i18n="guide.index.does"></span></div>
        <div class="ss-gesture">${OTHER_ARM_ICON}<span data-i18n="guide.middle.does"></span></div>
        <div class="ss-gesture">${JUMP_ICON}<span data-i18n="guide.thumb.does"></span></div>
        <div class="ss-gesture">${SPIN_ICON}<span data-i18n="guide.pinch.does"></span></div>
      </div>
    </div>

    <button type="button" class="ss-btn-wrap" id="ss-btn-wrap">
      <span class="ss-btn-label"></span>
      <span class="ss-btn-diamond">◆</span>
      <span class="ss-btn">
        <span class="ss-play-icon">▶</span>
        <span class="ss-btn-text" data-i18n="start.button"></span>
        <span class="ss-arrow">→</span>
      </span>
      <span class="ss-btn-diamond">◆</span>
      <span class="ss-btn-label"></span>
    </button>
  `;
  root.appendChild(overlay);
  setLang(getLang());

  overlay.querySelector('#ss-btn-wrap')!.addEventListener('click', onPlay);

  // Once faded out it leaves the page: its shine animation stops, and the invisible Play button
  // can't be pressed again (by keyboard focus, say) to restart the session
  overlay.addEventListener('animationend', (e) => {
    if (e.target === overlay && overlay.classList.contains('fade-out')) overlay.style.display = 'none';
  });

  return {
    show: () => {
      overlay.style.display = '';
      overlay.classList.remove('fade-out');
    },
    hide: () => overlay.classList.add('fade-out'),
  };
}

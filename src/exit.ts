// Hidden staff exit: hold anywhere on the left edge of the screen for 3 s, confirm, then type the PIN.
// 3 wrong PINs close the box and the kiosk carries on; staff can try again straight away.

const HOLD_MS = 3000;
const EXIT_PIN = '20262026';
const MAX_TRIES = 3;

export function setupExit(): void {
  const corner = document.createElement('div');
  corner.className = 'exit-corner';
  document.body.append(corner);

  let hold = 0;
  const cancel = () => {
    clearTimeout(hold);
    hold = 0;
  };
  corner.addEventListener('pointerdown', (e) => {
    cancel();
    corner.setPointerCapture(e.pointerId);
    hold = window.setTimeout(() => {
      hold = 0;
      openDialog();
    }, HOLD_MS);
  });
  corner.addEventListener('pointerup', cancel);
  corner.addEventListener('pointercancel', cancel);
  // A long press on a touch screen opens the context menu otherwise
  corner.addEventListener('contextmenu', (e) => e.preventDefault());
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}

function openDialog(): void {
  if (document.querySelector('.exit-overlay')) return;

  const overlay = el('div', 'exit-overlay');
  const box = el('div', 'exit-box');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  overlay.append(box);
  document.body.append(overlay);

  let tries = 0;
  let pin = '';
  let onPin = false;

  const button = (label: string, onTap: () => void, cls = '') => {
    const b = el('button', `exit-btn ${cls}`.trim(), label);
    b.type = 'button';
    b.addEventListener('click', onTap);
    return b;
  };
  const show = (...parts: HTMLElement[]) => {
    box.replaceChildren(...parts);
    box.querySelector('button')?.focus();
  };

  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey, true);
  };

  const dots = el('div', 'exit-dots');
  const msg = el('p', 'exit-msg');
  const draw = () => {
    dots.textContent = '●'.repeat(pin.length) + '○'.repeat(EXIT_PIN.length - pin.length);
  };
  const type = (d: string) => {
    if (pin.length < EXIT_PIN.length) pin += d;
    draw();
  };
  const back = () => {
    pin = pin.slice(0, -1);
    draw();
  };
  const submit = () => {
    if (pin === EXIT_PIN) {
      quit();
      return;
    }
    tries++;
    pin = '';
    draw();
    if (tries >= MAX_TRIES) {
      close();
      return;
    }
    const left = MAX_TRIES - tries;
    msg.textContent = `Wrong PIN. ${left} ${left === 1 ? 'try' : 'tries'} left.`;
  };

  const askPin = () => {
    onPin = true;
    pin = '';
    msg.textContent = '';
    draw();
    const keys = el('div', 'exit-keys');
    for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) keys.append(button(d, () => type(d)));
    keys.append(button('⌫', back), button('0', () => type('0')), button('OK', submit, 'is-ok'));
    show(el('h2', 'exit-title', 'Enter PIN'), dots, msg, keys, button('Cancel', close));
  };

  const quit = () => {
    onPin = false;
    show(el('h2', 'exit-title', 'Closing…'));
    window.close();
    // A page is not always allowed to close its own window; if it is still here, say how to close it
    setTimeout(() => {
      if (!overlay.isConnected) return;
      show(
        el('h2', 'exit-title', 'Could not close'),
        el('p', 'exit-text', 'Press Alt+F4 to close the kiosk.'),
        button('OK', close),
      );
    }, 1000);
  };

  // Only matters if a keyboard is plugged in
  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (onPin && /^[0-9]$/.test(e.key)) {
      e.preventDefault();
      type(e.key);
    } else if (onPin && e.key === 'Backspace') {
      e.preventDefault();
      back();
    } else if (onPin && e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  }
  document.addEventListener('keydown', onKey, true);

  const row = el('div', 'exit-row');
  row.append(button('Yes', askPin, 'is-ok'), button('No', close));
  show(el('h2', 'exit-title', 'Exit?'), row);
}

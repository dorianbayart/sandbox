/** h('button', { type: 'button', onclick }, 'Buy'): a tiny element builder. */
export const h = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};

/** Writes only what changed: called every frame. */
export const setText = (element, text) => {
  if (element.textContent !== text) element.textContent = text;
};

const QUIET_MS = 300; // longer than between two taps in a row, shorter than between two attempts

/** For what appears under a finger that is still tapping: nothing can be pressed for `ms`, nor until the taps stop. */
export const guard = (element, ms = 600) => {
  let endsAt = performance.now() + ms;
  const extend = () => {
    endsAt = Math.max(endsAt, performance.now() + QUIET_MS);
  };
  const check = () => {
    const left = endsAt - performance.now();
    if (left > 0) {
      setTimeout(check, left);
      return;
    }
    element.inert = false;
    removeEventListener('pointerdown', extend, true);
  };
  element.inert = true;
  addEventListener('pointerdown', extend, true);
  check();
};

/**
 * Closes a dialog from its [data-close] buttons and from the backdrop.
 * Not with <form method="dialog">: forms are blocked when the game runs in a sandboxed frame.
 */
export const wireDialog = (dialog) => {
  dialog.addEventListener('click', (event) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    const onBackdrop = event.target === dialog && (x < left || x > right || y < top || y > bottom);
    if (onBackdrop || event.target.closest('[data-close]')) dialog.close();
  });
};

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

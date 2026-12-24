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

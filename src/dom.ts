export function el<K extends keyof HTMLElementTagNameMap> (
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Array<Node | string>
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** Always opens a new tab, so nobody loses their game by following it */
export const link = (text: string, href: string): HTMLAnchorElement =>
  el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeButton (label: string, onClick: () => void, className = ''): HTMLButtonElement {
  const button = el('button', { type: 'button', className }, label);
  button.addEventListener('click', onClick);
  return button;
}

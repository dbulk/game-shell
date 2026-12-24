import { el } from './dom.ts';
import type { Content } from './start.ts';

/** The attributes a page around the game can set to say whose site it is, for observedAttributes */
export const bylineAttributes: readonly string[] = ['byline', 'byline-logo'];

/** What the page around the game wants under the game's name: a logo, by its address, a text, or both. The game's own if it says nothing. */
export function hostByline (element: HTMLElement, own: Content = []): Content {
  const text = element.getAttribute('byline') ?? '';
  const src = element.getAttribute('byline-logo') ?? '';
  if (text === '' && src === '') {
    return own;
  }
  const logo = el('img', { alt: '' });
  logo.addEventListener('error', () => { logo.remove(); }); // rather than a broken picture
  logo.src = src;
  return [...src === '' ? [] : [logo], ...text === '' ? [] : [text]];
}

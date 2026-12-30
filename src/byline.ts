import type { Content } from './start.ts';

/** The attributes a page around the game can set to say whose site it is, for observedAttributes */
export const bylineAttributes: readonly string[] = ['byline'];

/** The text that the page around the game wants under the game's name. The game's own byline if it says nothing. */
export function hostByline (element: HTMLElement, own: Content = []): Content {
  const text = element.getAttribute('byline') ?? '';
  return text === '' ? own : [text];
}

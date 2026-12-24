import { el } from './dom.ts';
import type { Content } from './start.ts';

/** The attributes a page around the game can set to say whose site it is, for observedAttributes */
export const bylineAttributes: readonly string[] = ['byline', 'byline-logo', 'byline-logo-dark'];

/** What the page around the game wants under the game's name: a logo, by its address, a text, or both. The game's own if it says nothing. With byline-logo-dark too, StartScreen shows whichever suits its background. */
export function hostByline (element: HTMLElement, own: Content = []): Content {
  const text = element.getAttribute('byline') ?? '';
  const dark = element.getAttribute('byline-logo-dark') ?? '';
  const src = element.getAttribute('byline-logo') ?? dark;
  if (text === '' && src === '') {
    return own;
  }
  const logo = el('img', { alt: '' });
  logo.addEventListener('error', () => { logo.remove(); }); // rather than a broken picture
  if (dark === '' || dark === src) {
    logo.src = src;
  } else {
    Object.assign(logo.dataset, { light: src, dark }); // for fitLogos to choose from
  }
  return [...src === '' ? [] : [logo], ...text === '' ? [] : [text]];
}

/** Gives each logo that comes in two the one for this background, which is dark if its text is light. Games may be dark whatever the player's setting is. */
export function fitLogos (byline: HTMLElement): void {
  const logos = byline.querySelectorAll<HTMLImageElement>('img[data-dark]');
  if (logos.length === 0) {
    return;
  }
  const { color } = getComputedStyle(byline);
  const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map(Number);
  const light = (red + green + blue) / 3 > (color.startsWith('rgb') ? 127 : 0.5);
  for (const logo of logos) {
    const src = (light ? logo.dataset.dark : logo.dataset.light) ?? '';
    if (logo.getAttribute('src') !== src) {
      logo.src = src;
    }
  }
}

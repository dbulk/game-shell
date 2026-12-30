import { el } from './dom.ts';

/**
 * The logo that the page around the game wants on the credits page, from credits-logo, or nothing. With credits-logo-dark
 * too, StartScreen shows whichever suits its background. The page is made each time it's opened, so there's nothing to observe.
 */
export function hostLogo (element: HTMLElement): HTMLElement[] {
  const dark = element.getAttribute('credits-logo-dark') ?? '';
  const light = element.getAttribute('credits-logo') ?? dark;
  if (light === '') {
    return [];
  }
  const logo = el('img', { className: 'host-logo', alt: '' });
  logo.addEventListener('error', () => { logo.remove(); }); // rather than a broken picture
  if (dark === '' || dark === light) {
    logo.src = light;
  } else {
    Object.assign(logo.dataset, { light, dark }); // for fitLogos to choose from
  }
  return [logo];
}

/** Gives each logo that comes in two the one for this background, which is dark if its text is light. Games may be dark whatever the player's setting is. */
export function fitLogos (page: HTMLElement): void {
  const logos = page.querySelectorAll<HTMLImageElement>('img[data-dark]');
  if (logos.length === 0) {
    return;
  }
  const { color } = getComputedStyle(page);
  const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map(Number);
  const light = (red + green + blue) / 3 > (color.startsWith('rgb') ? 127 : 0.5);
  for (const logo of logos) {
    const src = (light ? logo.dataset.dark : logo.dataset.light) ?? '';
    if (logo.getAttribute('src') !== src) {
      logo.src = src;
    }
  }
}

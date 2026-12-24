/** Whether a key press is for the game. Keys typed into the page around it, such as on its controls, are not. */
export const ownsKey = ({ target }: KeyboardEvent, element: HTMLElement): boolean =>
  target === element || target === document.body || target === document.documentElement;

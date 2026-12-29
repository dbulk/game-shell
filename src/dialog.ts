import { el, makeButton } from './dom.ts';
import { parts, type Content } from './start.ts';

const DELAY = 400; // ms before it can be closed, as a click or key may have been meant for the game

export interface DialogOptions {
  readonly title: string
  readonly content: Content
  /** On the button that closes it */
  readonly action: string
  /** What happens once it's closed, by its button or escape() */
  readonly onClose: () => void
  /** A second button, after the first, that closes it another way */
  readonly other?: { readonly label: string, readonly onClose: () => void }
  /** Whether escape() closes it at the moment. It always does if this is left out. */
  readonly canEscape?: () => boolean
}

/** A panel over the game only, never modal, as that would shut off the whole page around the game. Make what's behind it inert while it's open. */
export class Dialog {
  readonly element = el('dialog');
  private shown: DialogOptions | undefined;
  private shownAt = 0;

  get isOpen (): boolean {
    return this.element.open;
  }

  /** Whether it has been open for long enough that a click or key is meant for it */
  get ready (): boolean {
    return performance.now() - this.shownAt > DELAY;
  }

  show (options: DialogOptions): void {
    const { title, content, action, other } = options;
    this.shown = options;
    this.shownAt = performance.now();
    this.element.ariaLabel = title;
    this.element.replaceChildren(
      el('h2', {}, title),
      ...parts(content),
      makeButton(action, () => { this.close(); }, 'primary'),
      ...other === undefined ? [] : [makeButton(other.label, () => { this.close(other.onClose); })]
    );
    this.element.show();
    this.focus();
    this.element.scrollTop = 0; // a long one is read from the top, and showing it scrolls to its first button
  }

  /** Does nothing in its first moment */
  close (then = this.shown?.onClose): void {
    if (this.isOpen && this.ready) {
      this.element.close();
      then?.();
    }
  }

  /** For the Escape key */
  escape (): void {
    if (this.shown?.canEscape?.() !== false) {
      this.close();
    }
  }

  /** To the button that closes it, not the first one in it, such as a tab of the scores */
  focus (): void {
    this.element.querySelector<HTMLElement>(':scope > .primary')?.focus({ preventScroll: true });
  }
}

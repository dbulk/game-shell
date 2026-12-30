import { bylineAttributes, hostByline } from './byline.ts';
import { CountIn } from './countin.ts';
import { Dialog, type DialogOptions } from './dialog.ts';
import { el, makeButton } from './dom.ts';
import { ownsKey } from './keys.ts';
import { hostLogo } from './logo.ts';
import { Scoreboard } from './scoreboard.ts';
import { MyScores, type Scores } from './scores.ts';
import { StartScreen, type Backdrop, type Content } from './start.ts';
import { Store } from './store.ts';
import { baseStyles, countInStyles, dialogStyles, scoreStyles, startStyles } from './styles.ts';
import { Volume, volumeAttributes, type Channel } from './volume.ts';

/**
 * The start screen shows in title. A stop between levels is a pause too. A dialog is open in paused and over.
 * The game shows, but holds still, in counting.
 */
export type State = 'title' | 'counting' | 'playing' | 'paused' | 'over';

export type { Content };

export interface ShellOptions {
  readonly name: string
  /** What the game's keys in storage start with, such as pebble: */
  readonly prefix: string
  /** The game's own, which go after the shell's */
  readonly styles: string
  /** Under the name on the start screen, unless the page around the game sets byline */
  readonly byline?: Content
  /** The sounds the game has. Just effects if this is left out, and none if it's empty. */
  readonly channels?: readonly Channel[]
  /** Counts 3, 2, 1 before play carries on */
  readonly countIn?: boolean
  /** The way to hold a phone that suits the game best, for the start screen to say */
  readonly best?: 'upright' | 'sideways'
  /** For a game with high scores */
  readonly scores?: {
    /** What the page's service calls them */
    readonly board: string
    /** How a score is written */
    readonly format: (score: number) => string
    /** See MyScores */
    readonly oldKey?: string
  }
}

/** The browser's audio, held by the game */
export interface Audible {
  /** Called from a click or key press, as browsers only allow sound after one */
  unlock: () => void
  /** Called when the game leaves the page. The next unlock() starts it again. */
  close: () => void
}

/** Everything around the rules that isn't about one game: starting, resuming, pausing and ending, dialogs, volume and scores */
export abstract class Shell extends HTMLElement {
  static readonly observedAttributes = [...volumeAttributes, ...bylineAttributes];
  /** The sounds a page around the game can set the volume of, each with an attribute such as effects-volume */
  readonly channels: readonly Channel[];

  /** Set by a page that keeps public scores. Without it, there are only the player's own. */
  scores: Scores | undefined = undefined;

  protected state: State = 'title';
  protected readonly store: Store;
  protected readonly volume: Volume;
  /** The player's own scores. Empty in a game without any. */
  protected readonly mine: MyScores;
  protected readonly sound: Audible | undefined = undefined;
  /** Starts with the header. The game adds the rest. */
  protected readonly page: HTMLElement;
  /** Markup for the start screen to show instead of the game's name */
  protected readonly logo: string | undefined = undefined;
  protected readonly backdrop: Backdrop | undefined = undefined;
  /** What to choose before a new game, such as from choose(). */
  protected readonly choices: HTMLElement | undefined = undefined;
  private readonly options: ShellOptions;
  private start: StartScreen | undefined; // made when the game is first on a page
  private saved = false; // whether there's a game to resume
  private left = false; // whether the game there is was left by Menu, and can be carried on with
  private finding: Promise<void> | undefined; // while it looks for one
  private readonly soundButton = this.button('', () => { this.volume.toggle(); this.showSound(); });
  private readonly pauseButton = this.button('Pause', () => { this.pause(); });
  private readonly dialog = new Dialog();
  private readonly countIn = new CountIn();
  private countNext = true; // whether to count in when play carries on, if the game does at all
  private readonly dialogPlacing = new ResizeObserver(() => { this.placeDialog(); });
  private connection = new AbortController(); // ends when the game leaves the page

  constructor (options: ShellOptions) {
    super();
    const { name, prefix, styles, channels = ['effects'], countIn = false, scores } = options;
    this.options = options;
    this.channels = channels;
    this.store = new Store(prefix);
    this.volume = new Volume(this.store, channels);
    this.mine = new MyScores(this.store, 'mine', scores?.oldKey);
    this.page = el('div', { className: 'page' }, el('header', {}, el('h1', {}, name), this.soundButton, this.pauseButton));
    const allStyles = [
      baseStyles, dialogStyles, startStyles,
      ...scores === undefined ? [] : [scoreStyles],
      ...countIn ? [countInStyles] : [],
      styles
    ].join('');
    this.attachShadow({ mode: 'open' }).append(el('style', {}, allStyles), this.page, ...countIn ? [this.countIn.element] : [], this.dialog.element);
    this.showSound();
  }

  /** Called as each new game begins, to replace the one there is */
  protected abstract newGame (): void;
  /** Called with every change of state but to counting. Whatever moves should do so only while it's playing. */
  protected abstract setPlaying (playing: boolean): void;
  /** Called as the count before play carries on begins, from the click or key press that closed the dialog */
  protected startCount? (): void;
  protected abstract helpContent (): Content;
  protected abstract creditsContent (): Content;
  protected abstract pauseContent (): Content;
  /** Loads the saved game, if there is one, and returns whether there was. Only in a game that saves. If it fails, Play starts a new game. */
  protected findSaved? (): Promise<boolean>;
  /** Adds what the game listens to outside itself, with the signal, which removes it when the game leaves the page */
  protected listen? (signal: AbortSignal): void;
  /** Called with keys meant for the game, while it's playing or counting, so one held through the count works from the start. Escape pauses without it. */
  protected keyDown? (event: KeyboardEvent): void;

  connectedCallback (): void {
    this.connection = new AbortController();
    const { signal } = this.connection;
    window.addEventListener('keydown', this.onKeyDown, { signal });
    document.addEventListener('visibilitychange', this.pause, { signal });
    this.listen?.(signal);
    this.dialogPlacing.observe(this);
    if (this.dialog.isOpen) { // it's back, and carries on from where it was
      this.dialog.focus();
    } else {
      if (this.start === undefined) {
        this.start = this.makeStart();
        this.find();
      }
      this.enter('title');
      this.start.focus();
    }
  }

  disconnectedCallback (): void {
    this.pause();
    this.start?.stop();
    this.connection.abort();
    this.dialogPlacing.disconnect();
    this.sound?.close();
  }

  /** A page that sets effects-volume, from 0 to 1, takes over from the game's own sound button. One that sets byline replaces the game's own. */
  attributeChangedCallback (name: string, _old: string | null, value: string | null): void {
    if (bylineAttributes.includes(name)) {
      this.start?.setByline(this.byline);
    } else {
      this.volume.setAttribute(name, value);
      this.showSound();
    }
  }

  protected button (label: string, onClick: () => void, className = ''): HTMLButtonElement {
    return makeButton(label, onClick, className);
  }

  protected readonly pause = (): void => {
    if (this.state === 'playing' || this.state === 'counting') {
      this.interrupt('Paused', this.pauseContent(), 'Resume');
    }
  };

  /**
   * Pauses with a message of the game's own, such as between levels. With countIn false, play carries on without the count,
   * for when nothing moves until the player does something.
   */
  protected interrupt (title: string, content: Content, action: string, { countIn = true }: { countIn?: boolean } = {}): void {
    this.countNext = countIn;
    this.enter('paused');
    this.placeDialog();
    this.dialog.show({ title, content, action, onClose: () => { this.resume(); }, other: this.menu });
  }

  /** Ends the game and shows how it went. In a game with high scores, the note goes before the player's best. */
  protected finish (title: string, { note = '', score = 0 }: { note?: string, score?: number } = {}): void {
    const { scores: kept } = this.options;
    this.enter('over');
    this.placeDialog();
    const dialog = { title, action: 'Play Again', onClose: () => { this.begin(); }, other: this.menu };
    if (kept === undefined) {
      this.dialog.show({ ...dialog, content: note === '' ? [] : [note] });
      return;
    }
    this.mine.refresh();
    const { best } = this.mine;
    const board = this.scoreboard(this.mine.add(score, Date.now()));
    this.dialog.show({
      ...dialog,
      content: [[note, score > best ? 'Your best yet!' : `Your best is ${kept.format(best)}.`].join(' ').trim(), board.element],
      // Not while it asks for initials, as that would lose the public score. The button still skips them.
      canEscape: () => board.element.querySelector('form') === null
    });
    if (this.scores !== undefined) {
      void board.connect(this.scores, score);
    }
  }

  /** Whether the dialog has been open for long enough that a click is meant for it */
  protected get dialogReady (): boolean {
    return this.dialog.ready;
  }

  /** Goes back to the start screen, where the game that was paused can be resumed */
  private get menu (): DialogOptions['other'] {
    return {
      label: 'Menu',
      onClose: () => {
        this.left = this.state === 'paused' && this.findSaved === undefined;
        this.find(); // the game that was just left may be there to resume
        this.enter('title');
        this.start?.focus();
      }
    };
  }

  private get byline (): Content {
    return hostByline(this, this.options.byline);
  }

  /** Under the header, which stays in use, unless that's beside the play */
  private placeDialog (): void {
    const header = this.page.querySelector('header');
    if (header !== null && !this.page.hidden) {
      const beside = window.getComputedStyle(header).position === 'absolute';
      const below = beside ? 0 : header.getBoundingClientRect().bottom - this.getBoundingClientRect().top + this.scrollTop;
      this.dialog.element.style.setProperty('--below', `${Math.max(0, below)}px`);
    }
  }

  private find (): void {
    const done = (saved: boolean): void => {
      this.finding = undefined;
      this.saved = saved;
      if (this.state === 'title') {
        this.start?.show(saved);
      }
    };
    this.finding = this.findSaved?.().then(done, () => { done(false); });
  }

  /** Play or Resume, on the start screen */
  private leaveStart (resume: boolean): void {
    if (this.finding !== undefined) { // Play was pressed before it could say Resume, and must not replace a saved game
      this.sound?.unlock(); // now, while it's a click
      void this.finding.then(() => {
        if (this.state === 'title' && this.isConnected) {
          this.leaveStart(this.saved);
        }
      });
    } else if (resume && this.left) {
      this.resume(); // the page's scores know of it already
    } else if (resume) {
      this.announce();
      this.resume();
    } else {
      this.begin();
    }
  }

  /** Starts a new game */
  private begin (): void {
    this.left = false;
    this.newGame();
    this.announce();
    this.play();
  }

  private announce (): void {
    this.mine.refresh(); // a game may show the best during play
    this.scores?.start();
  }

  /** Counts in first if the game wants that, as something may be about to hit */
  private resume (): void {
    if (this.options.countIn === true && this.countNext) {
      this.ready();
      this.enter('counting');
      this.countIn.start(() => { this.play(); });
    } else {
      this.play();
    }
  }

  private play (): void {
    this.ready();
    this.enter('playing');
  }

  private ready (): void {
    // Focus is on Play, or on the button that opened the dialog, where Space would press it instead of playing
    (this.shadowRoot?.activeElement as HTMLElement | null)?.blur();
    this.sound?.unlock();
  }

  private enter (state: State): void {
    this.state = state;
    const playing = state === 'playing';
    const active = playing || state === 'counting';
    this.countIn.stop();
    this.page.hidden = state === 'title'; // or it could make the start screen scroll
    for (const part of this.page.children) { // all but the header, or the sound couldn't be changed while a game holds the mouse
      (part as HTMLElement).inert = !active && part.localName !== 'header';
    }
    this.page.classList.toggle('playing', playing);
    this.pauseButton.disabled = !active;
    if (state === 'title') {
      this.start?.show(this.saved || this.left);
    } else {
      this.start?.hide();
    }
    if (state === 'counting') {
      this.startCount?.();
    } else {
      this.setPlaying(playing);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!ownsKey(event, this)) {
      return;
    }
    if (this.state === 'title') {
      if (event.key === 'Escape' && this.start?.back() === true) {
        event.preventDefault();
      }
    } else if (this.state === 'paused' || this.state === 'over') {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.dialog.escape();
      }
    } else if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.pause();
    } else {
      this.keyDown?.(event);
    }
  };

  private makeStart (): StartScreen {
    const { name, scores, best } = this.options;
    const start = new StartScreen({
      name,
      logo: this.logo,
      byline: this.byline,
      backdrop: this.backdrop,
      choices: this.choices,
      best,
      onPlay: () => { this.leaveStart(false); },
      onResume: () => { this.leaveStart(true); },
      pages: {
        ...scores === undefined ? {} : { 'High Scores': () => [this.openScores()] },
        'How to Play': () => this.helpContent(),
        Credits: () => [...hostLogo(this), ...this.creditsContent()]
      }
    });
    this.shadowRoot?.append(start.element);
    return start;
  }

  private openScores (): HTMLElement {
    this.mine.refresh();
    const board = this.scoreboard(-1);
    if (this.scores !== undefined) {
      void board.connect(this.scores);
    }
    return board.element;
  }

  private scoreboard (place: number): Scoreboard {
    const { board = '', format = String } = this.options.scores ?? {};
    return new Scoreboard({ store: this.store, mine: this.mine.entries, place, format, board });
  }

  private showSound (): void {
    this.soundButton.textContent = this.volume.muted ? 'Sound: Off' : 'Sound: On';
    this.soundButton.hidden = !this.volume.playerDecides;
  }
}

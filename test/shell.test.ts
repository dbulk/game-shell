import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { look, press, settle, wait } from './browser.ts';
import type { Scores, Tables } from '../src/scores.ts';
import { choose } from '../src/start.ts';
import { Shell, type Content, type ShellOptions } from '../src/shell.ts';

/** The least a game can be */
class TestGame extends Shell {
  readonly calls: string[] = [];
  readonly keys: string[] = [];
  protected readonly sound = {
    unlock: () => { this.calls.push('unlock'); },
    close: () => { this.calls.push('close'); }
  };

  constructor (options: Partial<ShellOptions> = {}) {
    super({
      name: 'Test',
      prefix: 'test:',
      styles: '.mine {}',
      countIn: true,
      scores: { board: 'main', format: (score) => `${score} points`, oldKey: 'best' },
      ...options
    });
  }

  now (): string { return this.state; }
  loud (): number { return this.volume.of('effects'); }
  /** What it was told, but for the sound */
  told (): string[] { return this.calls.filter((call) => call !== 'unlock' && call !== 'close'); }
  end (score: number, note?: string): void { this.finish(`You got ${score}`, { score, note }); }
  level (options?: { countIn: boolean }): void { this.interrupt('Level 2', ['Well done'], 'Start', options); }
  protected newGame (): void { this.calls.push('new'); }
  protected setPlaying (playing: boolean): void { this.calls.push(playing ? 'go' : 'stop'); }
  protected helpContent (): Content { return ['Press things']; }
  protected creditsContent (): Content { return ['Made by us']; }
  protected pauseContent (): Content { return ['Still here']; }
  protected keyDown ({ key }: KeyboardEvent): void { this.keys.push(key); }
}
customElements.define('test-game', TestGame);

function place (options?: Partial<ShellOptions>): TestGame {
  const game = new TestGame(options);
  document.body.append(game);
  wait(1); // until its dialog can be closed
  return game;
}

function playing (options?: Partial<ShellOptions>): TestGame {
  const game = place(options);
  look(game).click('Play');
  return game;
}

/** Keeps public scores, with nobody on them */
function host (): Scores & { calls: string[] } {
  const calls: string[] = [];
  const empty: Tables = { week: [], all: [] };
  return {
    calls,
    start () { calls.push('start'); },
    async top () { return empty; },
    async submit (_board, initials, score) {
      calls.push(`${initials} ${score}`);
      return { week: [], all: [{ initials, score }] };
    }
  };
}

beforeEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

test('it opens on its start screen, and Play plays', () => {
  const game = place();
  assert.equal(game.now(), 'title');
  assert.equal(look(game).title, 'Test');
  look(game).click('Play');
  assert.equal(game.now(), 'playing');
  assert.equal(look(game).title, '');
  assert.deepEqual(game.told(), ['stop', 'new', 'go']);
});

test('a dialog can not be closed in its first moment', () => {
  const game = playing();
  press('Escape');
  look(game).click('Resume');
  press('Escape');
  assert.equal(game.now(), 'paused');
  wait(0.5);
  press('Escape');
  assert.equal(game.now(), 'counting');
});

test('Escape, the button and hiding the page all pause it, and the same game goes on', () => {
  const game = playing();
  for (const pause of [
    () => { press('Escape'); },
    () => { look(game).click('Pause'); },
    () => { document.dispatchEvent(new Event('visibilitychange')); }
  ]) {
    pause();
    assert.equal(game.now(), 'paused');
    assert.equal(look(game).title, 'Paused');
    wait(1);
    look(game).click('Resume');
    wait(3.1);
    assert.equal(game.now(), 'playing');
  }
  assert.equal(game.calls.filter((call) => call === 'new').length, 1);
});

test('only a game being played can be paused', () => {
  const game = place();
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(look(game).title, 'Test');
  look(game).click('Play');
  game.end(5);
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(game.now(), 'over');
  assert.equal(look(game).title, 'You got 5');
});

test('a game can stop between levels', () => {
  const game = playing();
  game.level();
  assert.equal(game.now(), 'paused');
  assert.match(look(game).text, /Well done/);
  wait(1);
  look(game).click('Start');
  wait(3.1);
  assert.equal(game.now(), 'playing');
  assert.equal(game.calls.filter((call) => call === 'new').length, 1);
});

test('it gets keys only while it is played, and only its own', () => {
  const game = place();
  press('a');
  look(game).click('Play');
  press('b');
  const field = document.createElement('input');
  document.body.append(field);
  press('c', 'c', field);
  press('Escape', 'Escape', field);
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', ctrlKey: true }));
  assert.deepEqual(game.keys, ['b']);
  assert.equal(game.now(), 'playing');
});

test('the end shows how it went against the best before it, and then a new game starts', () => {
  const game = playing();
  game.end(50);
  assert.equal(game.now(), 'over');
  assert.match(look(game).text, /Your best yet!/);
  wait(1);
  look(game).click('Play Again');
  assert.equal(game.now(), 'playing');
  assert.deepEqual(game.told(), ['stop', 'new', 'go', 'stop', 'new', 'go']);
  game.end(20);
  assert.match(look(game).text, /Your best is 50 points\./);
});

test('its pages open inside the start screen, and Back or Escape closes them', () => {
  const game = place();
  for (const [page, text, close] of [
    ['How to Play', /Press things/, () => { look(game).click('Back'); }],
    ['Credits', /Made by us/, () => { press('Escape'); }]
  ] as const) {
    look(game).click(page);
    assert.equal(look(game).title, page);
    assert.match(look(game).text, text);
    close();
    assert.equal(look(game).title, 'Test');
    assert.equal(game.shadowRoot?.activeElement?.textContent, page);
  }
  press('Escape');
  assert.equal(game.now(), 'title');
  assert.deepEqual(game.told(), ['stop']);
});

test('high scores open from the start screen', async () => {
  const game = playing();
  game.end(70);
  game.remove();

  const another = place();
  another.scores = host();
  look(another).click('High Scores');
  await settle();
  assert.equal(another.now(), 'title');
  assert.match(look(another).text, /All time.*This week.*Mine/);
  wait(1);
  look(another).click('Mine');
  assert.match(look(another).text, /70 points/);
  look(another).click('Back');
  look(another).click('Play');
  assert.equal(another.now(), 'playing');
});

test('the page hears of each new game, but not of a pause', () => {
  const game = place();
  const scores = host();
  game.scores = scores;
  look(game).click('Play');
  press('Escape');
  wait(1);
  press('Escape');
  wait(3.1);
  assert.deepEqual(scores.calls, ['start']);
  game.end(0);
  wait(1);
  press('Escape');
  assert.deepEqual(scores.calls, ['start', 'start']);
});

test('Escape does nothing while it asks for initials, and works again after', async () => {
  const game = place();
  const scores = host();
  game.scores = scores;
  look(game).click('Play');
  game.end(30);
  await settle();
  wait(1);
  press('Escape');
  assert.equal(game.now(), 'over');

  const form = game.shadowRoot?.querySelector('form') as HTMLFormElement;
  (form.querySelector('input') as HTMLInputElement).value = 'ABC';
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  await settle();
  assert.deepEqual(scores.calls, ['start', 'ABC 30']);
  press('Escape');
  assert.equal(game.now(), 'playing');
});

test('initials can be skipped with the button', async () => {
  const game = place();
  game.scores = host();
  look(game).click('Play');
  game.end(30);
  await settle();
  wait(1);
  look(game).click('Play Again');
  assert.equal(game.now(), 'playing');
});

test('taken off the page it pauses, lets go of the audio and hears nothing', () => {
  const game = playing();
  assert.equal(game.calls.includes('unlock'), true);
  assert.equal(game.calls.includes('close'), false);
  game.remove();
  assert.equal(game.now(), 'paused');
  assert.equal(game.calls.at(-1), 'close');
  wait(1);
  press('Escape');
  assert.equal(game.now(), 'paused');
});

test('put back on the page it is where it was', () => {
  const game = playing();
  game.remove();
  document.body.append(game);
  assert.equal(look(game).title, 'Paused');
  wait(1);
  press('Escape');
  wait(3.1);
  assert.equal(game.now(), 'playing');
  press('x');
  assert.deepEqual(game.keys, ['x']); // once, not once for each time it was added
  game.end(5);
  game.remove();
  document.body.append(game);
  assert.equal(look(game).title, 'You got 5');
  assert.equal(game.calls.filter((call) => call === 'new').length, 1);
});

test('a page that sets the volume replaces the sound button', () => {
  const game = place();
  const button = [...game.shadowRoot?.querySelectorAll('button') ?? []].find(({ textContent }) => textContent === 'Sound: On');
  assert.equal(button?.hidden, false);
  game.setAttribute('effects-volume', '0.5');
  assert.equal(button?.hidden, true);
  game.removeAttribute('effects-volume');
  assert.equal(button?.hidden, false);
});

test('it plays as loud as the page says, and else as the player does', () => {
  localStorage.setItem('test:muted', 'true');
  const game = place();
  assert.equal(game.loud(), 0);
  look(game).click('Sound: Off');
  assert.equal(game.loud(), 1);
  assert.equal(localStorage.getItem('test:muted'), 'false');
  game.setAttribute('effects-volume', '0.5');
  assert.equal(game.loud(), 0.5);
  game.setAttribute('music-volume', '0.2'); // it has none
  assert.equal(game.loud(), 0.5);
});

test('a game without sound has no button for it', () => {
  const game = place({ channels: [] });
  assert.deepEqual(game.channels, []);
  assert.equal([...game.shadowRoot?.querySelectorAll('button') ?? []].find(({ textContent }) => textContent?.startsWith('Sound'))?.hidden, true);
});

test('without the count-in, play carries on at once', () => {
  const game = playing({ countIn: false });
  press('Escape');
  wait(1);
  press('Escape');
  assert.equal(game.now(), 'playing');
});

test('an interruption can skip the count, even by way of the menu, but the next pause counts again', () => {
  for (const viaMenu of [false, true]) {
    const game = playing();
    game.level({ countIn: false });
    wait(1);
    if (viaMenu) {
      look(game).click('Menu');
      look(game).click('Resume');
    } else {
      look(game).click('Start');
    }
    assert.equal(game.now(), 'playing');
    press('Escape');
    wait(1);
    look(game).click('Resume');
    assert.equal(game.now(), 'counting');
    game.remove();
  }
});

test('an interruption counts in unless told not to', () => {
  const game = playing();
  game.level();
  wait(1);
  look(game).click('Start');
  assert.equal(game.now(), 'counting');
});

test('without high scores there is no button for them, and the end is a plain dialog', () => {
  const game = place({ scores: undefined });
  assert.deepEqual([...game.shadowRoot?.querySelectorAll('.links button') ?? []].map(({ textContent }) => textContent), ['How to Play', 'Credits']);
  look(game).click('Play');
  game.end(5, 'Well played.');
  assert.equal(look(game).text, 'You got 5Well played.Play AgainMenu');
  assert.equal(localStorage.getItem('test:mine'), null);
  wait(1);
  press('Escape');
  assert.equal(game.now(), 'playing');
});

test('a note goes before the best', () => {
  const game = playing();
  game.end(5, 'Well played.');
  assert.match(look(game).text, /Well played\. Your best yet!/);
});

test('a best from before there was a table is kept', () => {
  localStorage.setItem('test:best', '420');
  const game = playing();
  game.end(5);
  assert.match(look(game).text, /Your best is 420 points\./);
});

test('its own styles go after the shell\'s, which has only those it needs', () => {
  const styles = (game: TestGame): string => game.shadowRoot?.querySelector('style')?.textContent ?? '';
  assert.match(styles(place()), /\.count \{[^]*\.mine \{\}$/);
  assert.doesNotMatch(styles(place({ countIn: false, scores: undefined })), /\.count |\.scores /);
});

/** A game that takes its time to find a save */
class SavingGame extends TestGame {
  found: (saved: boolean) => void = () => {};
  failed: () => void = () => {};
  protected findSaved (): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.found = resolve;
      this.failed = () => { reject(new Error('unreadable')); };
    });
  }
}
customElements.define('saving-game', SavingGame);

function saving (options?: Partial<ShellOptions>): SavingGame {
  const game = new SavingGame({ countIn: false, ...options });
  document.body.replaceChildren(game);
  return game;
}

test('a saved game is resumed, even when Play is pressed before it was found', async () => {
  for (const early of [false, true]) {
    const game = saving();
    const scores = host();
    game.scores = scores;
    if (early) {
      look(game).click('Play');
      look(game).click('Play');
      assert.equal(game.now(), 'title');
    }
    game.found(true);
    await settle();
    if (!early) {
      look(game).click('Resume');
    }
    assert.equal(game.now(), 'playing');
    assert.deepEqual(game.told(), ['stop', 'go']);
    assert.deepEqual(scores.calls, ['start']); // as the page lost track of it when it closed
  }
});

test('New Game replaces the saved one only once Play is pressed', async () => {
  const game = saving();
  game.found(true);
  await settle();
  look(game).click('New Game');
  assert.ok(!game.calls.includes('new'));
  look(game).click('Play');
  assert.deepEqual(game.told(), ['stop', 'new', 'go']);
});

test('a saved game counts in too', async () => {
  const game = saving({ countIn: true });
  game.found(true);
  await settle();
  look(game).click('Resume');
  assert.equal(game.now(), 'counting');
  wait(3.1);
  assert.equal(game.now(), 'playing');
});

test('Play starts a new game when there is no save, or it can not be read', async () => {
  for (const end of ['found', 'failed'] as const) {
    const game = saving();
    look(game).click('Play');
    game[end](false);
    await settle();
    assert.equal(game.now(), 'playing');
    assert.deepEqual(game.told(), ['stop', 'new', 'go']);
  }
});

test('the page can put a text in place of the byline', () => {
  const game = new TestGame({ byline: ['by Us'] });
  const byline = (): string | undefined => game.shadowRoot?.querySelector('.byline')?.innerHTML;
  game.setAttribute('byline', 'by <Them>'); // before it's on the page
  document.body.append(game);
  assert.equal(byline(), '<p>by &lt;Them&gt;</p>');
  game.removeAttribute('byline');
  assert.equal(byline(), '<p>by Us</p>');
});

/** The logos on the start screen, with the credits open or not */
const logos = (game: TestGame): HTMLImageElement[] => [...game.shadowRoot?.querySelectorAll<HTMLImageElement>('.start img') ?? []];

test('the page can put its logo on the credits, and only there', () => {
  const game = place();
  look(game).click('Credits');
  assert.deepEqual(logos(game), []);
  look(game).click('Back');
  game.setAttribute('credits-logo', '/logo.svg');
  assert.deepEqual(logos(game), []);
  look(game).click('Credits');
  const [logo] = logos(game);
  assert.equal(logo.getAttribute('src'), '/logo.svg');
  assert.equal(logo.nextElementSibling?.textContent, 'Made by us');
  logo.dispatchEvent(new Event('error'));
  assert.deepEqual(logos(game), []);
});

test('of a light and a dark logo, it shows the one for its background', () => {
  for (const [color, src] of [['rgb(27, 27, 27)', '/light.svg'], ['rgb(242, 242, 242)', '/dark.svg']]) {
    Object.assign(globalThis, { getComputedStyle: () => ({ color }) }); // jsdom's doesn't look into a shadow root
    const game = place();
    game.setAttribute('credits-logo', '/light.svg');
    game.setAttribute('credits-logo-dark', '/dark.svg');
    look(game).click('Credits');
    assert.deepEqual(logos(game).map((logo) => logo.getAttribute('src')), [src]);
  }
});

class ChoosyGame extends TestGame {
  protected readonly choices = choose('Players', [['1', 'One'], ['2', 'Two']], '1', (players) => { this.calls.push(players); });
}
customElements.define('choosy-game', ChoosyGame);

test('with choices, Menu goes back to them from a pause and from the end', () => {
  const game = new ChoosyGame({ scores: undefined });
  document.body.append(game);
  wait(1);
  look(game).click('Two');
  look(game).click('Play');
  press('Escape');
  wait(1);
  look(game).click('Menu');
  assert.equal(game.now(), 'title');
  look(game).click('New Game');
  look(game).click('Play');
  game.end(3);
  wait(1);
  look(game).click('Menu');
  assert.equal(game.now(), 'title');
  assert.deepEqual(game.told().filter((call) => call === '2' || call === 'new'), ['2', 'new', 'new']);
});

test('a paused game left by Menu can be resumed, but one that ended can not', () => {
  const service = host();
  const game = playing();
  game.scores = service;
  press('Escape');
  wait(1);
  look(game).click('Menu');
  assert.equal(game.now(), 'title');
  const play = game.shadowRoot?.querySelector<HTMLElement>('.start .play');
  assert.equal(play?.textContent, 'Resume');
  play?.click();
  wait(3.1);
  assert.equal(game.now(), 'playing');
  assert.equal(game.calls.filter((call) => call === 'new').length, 1);
  assert.deepEqual(service.calls, []); // it's the run they know of already
  game.end(3);
  wait(1);
  look(game).click('Menu');
  look(game).click('Play');
  assert.equal(game.calls.filter((call) => call === 'new').length, 2);
});

test('the page around it hears the start screen open and close', () => {
  const heard: string[] = [];
  const note = ({ type }: Event): void => { heard.push(type); };
  document.body.addEventListener('startopen', note);
  document.body.addEventListener('startclose', note);
  const game = playing();
  press('Escape');
  wait(1);
  look(game).click('Menu');
  document.body.removeEventListener('startopen', note);
  document.body.removeEventListener('startclose', note);
  assert.deepEqual(heard, ['startopen', 'startclose', 'startopen']);
});

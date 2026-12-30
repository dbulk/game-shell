# Game Shell

What goes around the play in a small web game: a start screen, pausing, dialogs, a count-in, volume and high scores. It has no dependencies.

It is a set of little helpers in TypeScript. Each does one thing and works without the others. `Shell` puts them together, for a game that wants the lot.

## Install

It is published as a file on each [release](https://github.com/dbulk/game-shell/releases), not on npm:

```sh
npm install https://github.com/dbulk/game-shell/releases/download/v0.2.0/dbulk-game-shell-0.2.0.tgz
```

Bundle it into your game's script, with Vite or the like.

## Styles

The helpers are plain elements with class names. Their styles are strings, for a `<style>` in your game's shadow root, with your own rules after them:

```ts
import { baseStyles, startStyles, el } from '@dbulk/game-shell';

root.append(el('style', {}, baseStyles + startStyles + myStyles));
```

`baseStyles` is needed by all the others, which are `startStyles`, `dialogStyles`, `scoreStyles` and `countInStyles`. The game fills the box it's given and is measured by it, so give your element a height.

Set the look with these, on `:host` or on a part such as `.start`:

| Variable | For |
|---|---|
| `--fg`, `--bg` | text and what's behind it |
| `--line` | borders |
| `--key` | buttons |
| `--accent` | the main button of a dialog, and a new score |
| `--go`, `--on-go` | Play, and the text on it |
| `--veil` | behind a page that's open in the start screen |

`baseStyles` has light and dark colors for the first four. Your rules come after both, so if you set one of those on `:host`, set it for dark as well.

Everything grows with a box larger than 1000 by 800, so that it isn't tiny in full screen. The unit for it is `--px`, which is a pixel in any box up to that size. Write your own sizes with it to match, such as `calc(12 * var(--px))`. It's worked out from the box where it's used, so don't use it inside a container of your own.

## The helpers

### `Store`

Saves to `localStorage`, under keys with your game's prefix. When storage is blocked or full it carries on, and `load` returns `null`.

```ts
const store = new Store('pebble:');
store.save('level', 3);
store.load('level'); // unknown, so check it
```

### `StartScreen`, `choose`

What a game opens on. Play is always in the same place, whatever else is on it.

```ts
const start = new StartScreen({
  name: 'Pebble',
  logo: '<svg>…</svg>', // instead of the name
  byline: ['by Us'], // texts, elements such as a logo, or both
  backdrop: scene, // see Scene
  choices: choose('Level', [['easy', 'Easy'], ['hard', 'Hard']], 'easy', (level) => { chosen = level; }),
  onPlay: () => { start.hide(); play(); },
  onResume: () => { start.hide(); resume(); },
  pages: { 'How to Play': () => ['Skip it as far as you can.'] }
});
root.append(start.element);
start.show(hasSavedGame); // then Play says Resume, with New Game under it
```

`logo` is put in as markup, so never pass it anything from a user. `back()` is for the Escape key, and `stop()` for when the game leaves the page.

As it opens and closes, it fires `startopen` and `startclose`. They bubble out of the element, so the page around the game can make room for the play, such as by hiding its own bars on a phone.

### `hostByline`

Lets the page around the game say whose site it is, with a text under the game's name:

```html
<pebble-game byline="by Us"></pebble-game>
```

`Shell` does this by itself. Without it, make `bylineAttributes` part of your element's `observedAttributes`, and when one changes:

```ts
start.setByline(hostByline(this, ['by Us'])); // the second is the game's own, for when the page doesn't set one
```

### `hostLogo`, `link`

Lets the page around the game put its logo at the top of the credits:

```html
<pebble-game credits-logo="/logo.svg" credits-logo-dark="/logo-dark.svg"></pebble-game>
```

`credits-logo-dark` is for a logo that needs a light and a dark version. The start screen shows that one where its own text is light, so a game that's always dark gets it whatever the player's setting is.

`Shell` does this by itself. Without it, start the page with `hostLogo`. There is nothing to observe, as the page is made each time it's opened:

```ts
pages: { Credits: () => [...hostLogo(this), el('p', {}, 'Made by ', link('Us', 'https://example.com'))] }
```

`link(text, address)` always opens a new tab, so that nobody loses their game by following it.

### `Scene`

A canvas that moves behind the start screen, and holds still for reduced motion.

```ts
const scene = new Scene(2, (context, width, height, seconds) => { /* draw that moment */ }); // 2 is the moment it holds
```

### `Dialog`

A panel over the game only. It is never modal, so the page around the game stays in use. A click or key in its first 400 ms is ignored, as it may have been meant for the game.

```ts
const dialog = new Dialog();
root.append(dialog.element);
dialog.show({ title: 'Paused', content: ['Take your time.'], action: 'Resume', onClose: resume });
```

Make the game behind it `inert`, and call `escape()` for the Escape key.

### `CountIn`

Counts 3, 2, 1 over the frozen game.

```ts
const countIn = new CountIn();
root.append(countIn.element);
countIn.start(resume); // stop() if it's paused again
```

### `Volume`

The player's sound on or off, until the page around the game sets a volume.

```ts
const volume = new Volume(store, ['effects', 'music']);
volume.toggle();
volume.of('effects'); // 0 to 1
```

For the page's side, make `volumeAttributes` your element's `observedAttributes`, and pass what changes to `setAttribute(name, value)`. When `playerDecides` is false, hide your sound button.

### `MyScores`, `Scoreboard`

The player's own ten best, and the tables. With several tabs open, none loses another's.

```ts
const mine = new MyScores(store, 'mine');
const place = mine.add(1200, Date.now()); // or -1
const board = new Scoreboard({ store, mine: mine.entries, place, format: String, board: 'main' });
root.append(board.element);
```

For public scores, `await board.connect(scores, 1200)`, where `scores` is a `Scores`: an object with `start()`, `top(board)` and `submit(board, initials, score)`. It asks for initials if the score makes a table. To turn some down, reject with an error whose `name` is `InitialsError`.

### The rest

- `el(tag, props, ...children)` makes an element
- `reducedMotion()` says whether the player wants less of it
- `ownsKey(event, element)` says whether a key press is for the game, not for the page around it
- `Counts`, `Comparison` and `Comparisons` are types for a page that counts everyone's finished games

## `Shell`

A base class for the game's element, with all of the above. It has its own import, as it can't be loaded without a browser.

```ts
import { Shell } from '@dbulk/game-shell/shell';

class PebbleGame extends Shell {
  protected readonly sound = new Sound(this.volume); // yours, with unlock() and close()

  constructor () {
    super({
      name: 'Pebble',
      prefix: 'pebble:',
      styles,
      byline: ['by Us'],
      countIn: true, // when play carries on
      scores: { board: 'main', format: String } // for high scores
    });
    this.page.append(canvas);
  }

  protected newGame () { game = new Game(); }
  protected setPlaying (playing: boolean) { if (playing) { loop.start(); } else { loop.stop(); } }
  protected helpContent () { return ['Skip it as far as you can.']; }
  protected creditsContent () { return ['Made by us']; }
  protected pauseContent () { return ['Take your time.']; }
  protected keyDown (event: KeyboardEvent) { /* only keys meant for the game */ }
}
```

- **State** is `title`, `counting`, `playing`, `paused` or `over`. Call `pause()`, `interrupt(title, content, action)` between levels, with `{ countIn: false }` after those if nothing moves until the player does something, and `finish(title, { score, note })` at the end.
- **High scores** and the **count-in** are off unless asked for. Without high scores the game ends in a plain dialog.
- **Your parts of the page** go in `this.page`, after its header. While play is stopped they are `inert`, but the header isn't, so the sound can be changed. `this.page` itself still gets clicks then, so if you listen on it or on `window`, check `this.state`.
- **Saved games:** add `findSaved()`, which loads the save and resolves to whether there was one. Play then says Resume, and never replaces a save that is still loading.
- **Sounds** are `['effects']` unless you pass `channels`. With `[]` there is no sound button.
- **Byline and logo:** the page can replace your byline with `byline`, and put its logo on the credits with `credits-logo` and `credits-logo-dark`.
- `logo`, `backdrop` and `choices` are fields to set. `choices` is such as from `choose()`. Every dialog has a Menu button that goes back to the start screen, where a paused game can be resumed. Keep what's chosen apart from the game being played, as it's for the next one. The option `best`, `'upright'` or `'sideways'`, has the start screen say which way to hold a phone when it's held the other way. `startCount` and `listen(signal)` are there if you need them.

## Development

`npm install`, then `npm test`, `npm run lint` and `npm run build`, which writes `dist/`. Pushing a version tag publishes a release.

## License

[MIT](LICENSE)

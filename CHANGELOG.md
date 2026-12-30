# Changelog

A change that needs edits in games raises the middle number until 1.0, and says here what to edit.

## v0.2.0 - 2026-12-29

- The logo of the page around the game is on the credits page, not the start screen. The page sets it with `credits-logo` and `credits-logo-dark`, and `byline-logo` and `byline-logo-dark` are gone. `Shell` does this by itself. Without it, start your credits with `...hostLogo(this)`
- `link` makes a link that opens a new tab, for the credits. Links on the start screen's pages have the color of the text
- A dialog too long for the box opens at its top, not scrolled down to its button

## v0.1.4 - 2026-12-28

- `interrupt` takes `{ countIn: false }` as a last, optional argument, to carry on without the count, such as at a new level where the ball waits to be launched

## v0.1.3 - 2026-12-24

- Every dialog of a `Shell` game has a Menu button, back to the start screen, where a paused game can be resumed. Before, only a game with `choices` had one. If a choice changes the game being played, keep it for the next one instead
- The start screen fires `startopen` and `startclose`, for the page around the game to make room for the play
- `best`, for `Shell` and `StartScreen`, has the start screen say which way to hold a phone
- With a header placed beside the play, dialogs use the whole height

## v0.1.2 - 2026-12-24

- Everything grows with a box larger than 1000 by 800, so that buttons, dialogs and the start screen aren't tiny in full screen. `baseStyles` has the unit for it, `--px`: write your own sizes as `calc(12 * var(--px))` to match

## v0.1.1 - 2026-12-23

- The page around a game can set `byline` and `byline-logo` on it, to put a text, a logo or both under the game's name. `Shell` does this by itself
- `hostByline`, `bylineAttributes` and `StartScreen`'s `setByline` do the same for a game without `Shell`
- In `Shell`, header buttons that work while play is stopped aren't dimmed, and dialogs open under the header. Disable buttons of your own there that do nothing then
- `Shell` takes `choices` for the start screen. With them, its dialogs have a Menu button to go back and choose again. `Dialog` takes a second button as `other`
- The page can set `byline-logo-dark` too, and start screens show whichever logo suits their background
- A logo in the byline is larger, and shrinks if the game's name leaves it little room

## v0.1.0 - 2026-12-23

- The first version: `Store`, `StartScreen`, `Scene`, `Dialog`, `CountIn`, `Volume`, `MyScores`, `Scoreboard`, `Shell` and their styles

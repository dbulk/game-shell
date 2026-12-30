// Put these in the game's own <style>, with its rules after them

/**
 * What sizes are counted in. It's a pixel in a box of up to 1000 by 800, and grows with a larger one, so that on a big
 * screen everything does and not only the play. Its cqw and cqh are worked out where it's used: an element inside a
 * container of its own gets that one's.
 */
const unit = ':host { --px: max(1px, min(100cqw / 1000, 100cqh / 800)); }';

/** The box, its colors, and buttons. Everything else needs it. */
export const baseStyles = `${unit}
:host {
  --fg: #1b1b1b;
  --bg: #fff;
  --line: #d0d3d6;
  --key: #dfe2e5;
  --accent: #2f6fbd;
  /* Fills the box it's given, and measures itself by it */
  display: block;
  position: relative;
  height: 100%;
  min-height: calc(240 * var(--px));
  overflow: auto;
  container-type: size;
  background: var(--bg);
  color: var(--fg);
  font-family: system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :host {
    --fg: #f2f2f2;
    --bg: #17181a;
    --line: #3d4043;
    --key: #45494d;
  }
}
:host > * { font-size: calc(16 * var(--px)); }
* { box-sizing: border-box; }
[hidden] { display: none !important; }

header { display: flex; align-items: center; gap: calc(8 * var(--px)); }
h1 { flex: 1; margin: 0; font-size: calc(22 * var(--px)); }

button {
  min-height: calc(38 * var(--px));
  padding: 0 calc(14 * var(--px));
  border: 0;
  border-radius: calc(6 * var(--px));
  background: var(--key);
  color: var(--fg);
  font: 600 calc(15 * var(--px)) system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
button:disabled, button[aria-disabled=true] { opacity: .45; cursor: default; }
button:focus-visible { outline: 3px solid #4b8fe2; outline-offset: 2px; }
@media (hover: hover) { button:not(:disabled, [aria-disabled=true]):hover { filter: brightness(.93); } }
.primary { background: var(--accent); color: #fff; }
`;

/** For Dialog */
export const dialogStyles = `${unit}
/* Over the game only, dimming it, as the page around it stays in use */
dialog {
  position: absolute;
  inset: var(--below, 0px) 0 0; /* Shell sets it to where the header ends */
  z-index: 1;
  width: min(calc(320 * var(--px)), calc(100% - calc(32 * var(--px))));
  height: fit-content;
  max-height: calc(100% - var(--below, 0px) - calc(20 * var(--px)));
  margin: auto;
  overflow: auto;
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .45);
  border: 1px solid var(--line);
  border-radius: calc(12 * var(--px));
  background: var(--bg);
  color: var(--fg);
  text-align: center;
}
/* What still works while play is stopped, such as the sound button, isn't dimmed */
.page:not(.playing) header button:not(:disabled) { position: relative; z-index: 2; }
h2 { margin: calc(4 * var(--px)) 0 calc(8 * var(--px)); font-size: calc(20 * var(--px)); }
dialog > .primary + button { margin-left: calc(8 * var(--px)); }
dialog p { margin: 0 0 calc(18 * var(--px)); line-height: 1.5; white-space: pre-line; }
/* No panel but the game's own dimmed screen, unless there's something to read closely or type into */
dialog:not(:has(form)) {
  --fg: #fff;
  --key: rgb(255 255 255 / .2);
  border: 0;
  border-radius: 0;
  background: rgb(0 0 0 / .7);
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .7);
}
dialog:not(:has(form)) h2 { font-size: calc(30 * var(--px)); }
`;

/** For StartScreen */
export const startStyles = `${unit}
/* The start screen. Every measure is of the box, so Play is in the same place in every game. */
.start {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  background: var(--bg);
  color: var(--fg);
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
}
.start canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.main { position: absolute; inset: 0; }
.main[inert] { visibility: hidden; } /* under a page that's open */
.top {
  position: absolute;
  inset: 0 calc(12 * var(--px)) auto;
  box-sizing: border-box;
  height: 50cqh;
  padding: 1cqh 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.5cqh;
}
.start h1 { flex: none; font-size: min(12cqw, 14cqh); line-height: 1; }
.start h1 svg { display: block; fill: currentColor; }
.byline { min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 1cqh; }
.byline p { margin: 0; font-size: clamp(calc(13 * var(--px)), 2.6cqh, calc(17 * var(--px))); opacity: .85; }
/* A logo takes the height it's given here, or less under a tall name */
.byline > :not(p) { max-width: 60cqw; max-height: 15cqh; }
.byline > svg, .byline > img { min-height: 0; height: 15cqh; object-fit: contain; }
.play {
  --height: clamp(calc(46 * var(--px)), 10cqh, calc(60 * var(--px)));
  position: absolute;
  top: 53cqh;
  left: calc(50% - calc(100 * var(--px)));
  width: calc(200 * var(--px));
  height: var(--height);
  background: var(--go, var(--accent));
  color: var(--on-go, #fff);
  font-size: clamp(calc(20 * var(--px)), 4cqh, calc(26 * var(--px)));
}
/* From Play down to the links */
.under {
  position: absolute;
  inset: calc(53cqh + clamp(calc(46 * var(--px)), 10cqh, calc(60 * var(--px)))) calc(8 * var(--px)) calc(2.5cqh + calc(48 * var(--px)));
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  justify-content: center;
  gap: calc(6 * var(--px));
  padding-top: 2cqh;
  overflow: auto;
}
.choices { display: contents; }
.under button { min-height: calc(44 * var(--px)); padding: 0 calc(14 * var(--px)); }
.under [aria-pressed=true] { background: var(--go, var(--accent)); color: var(--on-go, #fff); }
/* Only for a phone, held the other way */
.hint { display: none; width: 100%; margin: 0; font-size: calc(15 * var(--px)); opacity: .85; }
@media (pointer: coarse) {
  @container (orientation: portrait) { .hint.sideways { display: block; } }
  @container (orientation: landscape) { .hint.upright { display: block; } }
}
.links { position: absolute; inset: auto calc(8 * var(--px)) 2.5cqh; display: flex; flex-wrap: wrap; justify-content: center; gap: calc(6 * var(--px)); }
.links button { min-height: calc(44 * var(--px)); padding: 0 calc(12 * var(--px)); }
.sub {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 5cqh calc(16 * var(--px));
  overflow: auto;
  background: var(--veil, var(--bg));
}
/* In the middle, or from the top if it's too long to fit */
.sub h2 { margin: auto 0 calc(12 * var(--px)); font-size: calc(26 * var(--px)); }
.sub > p { max-width: calc(420 * var(--px)); margin: 0 0 calc(16 * var(--px)); line-height: 1.5; white-space: pre-line; }
.sub a { color: inherit; }
.sub > .host-logo { flex: none; max-width: 100%; height: clamp(calc(64 * var(--px)), 18cqh, calc(140 * var(--px))); margin-bottom: calc(16 * var(--px)); object-fit: contain; }
.sub > button { flex: none; min-height: calc(44 * var(--px)); margin-bottom: auto; padding: 0 calc(14 * var(--px)); }
@container (max-height: 400px) {
  .links { bottom: calc(4 * var(--px)); }
  .links button, .under button { min-height: calc(36 * var(--px)); }
  .under { bottom: calc(42 * var(--px)); gap: calc(4 * var(--px)); padding-top: calc(4 * var(--px)); }
}
@container (max-width: 340px) {
  .links { gap: calc(4 * var(--px)); }
  .links button { padding: 0 calc(7 * var(--px)); font-size: calc(14 * var(--px)); }
}
`;

/** For Scoreboard */
export const scoreStyles = `${unit}
.scores { margin-bottom: calc(16 * var(--px)); }
.scores p { margin-bottom: calc(10 * var(--px)); }
.scores form { display: flex; justify-content: center; gap: calc(8 * var(--px)); margin-bottom: calc(14 * var(--px)); }
.slots { --slot: calc(38 * var(--px)); width: calc(var(--slot) * 3); overflow: clip; border-radius: calc(6 * var(--px)); }
.slots:focus-within { outline: 3px solid #4b8fe2; outline-offset: 2px; }
.scores input {
  /* A letter in each slot. One slot wider than what shows, or the space after the last letter scrolls the first out of view. */
  display: block;
  width: calc(var(--slot) * 4);
  height: calc(44 * var(--px));
  padding: 0 0 0 calc((var(--slot) - calc(4 * var(--px)) - 1ch) / 2);
  border: 0;
  border-radius: 0;
  outline: none;
  background: linear-gradient(90deg, var(--key) calc(100% - calc(4 * var(--px))), transparent 0) 0 0 / var(--slot) 100%;
  color: var(--fg);
  font: 700 calc(26 * var(--px)) ui-monospace, monospace;
  letter-spacing: calc(var(--slot) - 1ch);
  text-transform: uppercase;
}
.tabs { display: flex; gap: calc(4 * var(--px)); margin-bottom: calc(8 * var(--px)); }
.tabs button { flex: 1; min-height: calc(32 * var(--px)); padding: 0 calc(4 * var(--px)); font-size: calc(13 * var(--px)); background: none; }
.tabs [aria-pressed=true] { background: var(--key); color: var(--fg); }
.scores ol { margin: 0; padding: 0; list-style: none; counter-reset: place; font-variant-numeric: tabular-nums; }
.scores li { display: flex; gap: calc(10 * var(--px)); padding: 3px calc(8 * var(--px)); border-radius: calc(4 * var(--px)); counter-increment: place; }
.scores li::before { content: counter(place); width: 2ch; text-align: right; opacity: .6; }
.scores li span { flex: 1; text-align: left; }
.scores .new { background: var(--accent); color: #fff; }
.scores .none { justify-content: center; opacity: .6; }
.scores .none::before { content: none; }
.sub > .scores { width: min(calc(288 * var(--px)), 100%); }
`;

/** For CountIn */
export const countInStyles = `
/* The count before play carries on. See-through, so it can't hide the ball. */
.count {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  color: rgb(255 255 255 / .15);
  font: 400 min(36cqw, 36cqh) system-ui, sans-serif;
  -webkit-text-stroke: 3px #fff;
  opacity: .6;
  filter: drop-shadow(0 0 3px rgb(0 0 0 / .7));
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}
`;

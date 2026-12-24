/** Keeps things in the browser, under keys that all start with the prefix, such as pebble:, as games on one site share storage */
export class Store {
  private readonly prefix: string;

  constructor (prefix: string) {
    this.prefix = prefix;
  }

  // Storage can be blocked (private browsing, cookie settings) or full. The game
  // still plays then; it just won't remember anything.

  /** Null if there's nothing, or it can't be read */
  load (key: string): unknown {
    try {
      return JSON.parse(localStorage.getItem(this.prefix + key) ?? 'null');
    } catch {
      return null;
    }
  }

  save (key: string, value: unknown): void {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch { /* As above */ }
  }
}

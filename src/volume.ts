import type { Store } from './store.ts';

/** A kind of sound that a page around the game can set the volume of, with an attribute such as effects-volume */
export type Channel = 'effects' | 'music';

/** The attributes a page can set, for observedAttributes */
export const volumeAttributes: readonly string[] = ['effects-volume', 'music-volume'] satisfies Array<`${Channel}-volume`>;

/** How loud the game should be: the player's own on or off, until the page around the game sets a volume */
export class Volume {
  /** The player's own setting, for every channel that the page hasn't set */
  muted: boolean;
  private readonly store: Store;
  private readonly channels: readonly Channel[];
  private readonly host = new Map<Channel, number>();

  constructor (store: Store, channels: readonly Channel[] = ['effects']) {
    this.store = store;
    this.channels = channels;
    this.muted = store.load('muted') === true;
  }

  /** From 0 to 1 */
  of (channel: Channel): number {
    return this.host.get(channel) ?? (this.muted ? 0 : 1);
  }

  toggle (): void {
    this.muted = !this.muted;
    this.store.save('muted', this.muted);
  }

  /** Takes what attributeChangedCallback is given. Anything but a number, such as an attribute that was removed, leaves it to the player again. */
  setAttribute (name: string, value: string | null): void {
    const channel = this.channels.find((channel) => name === `${channel}-volume`);
    if (channel === undefined) {
      return;
    }
    const volume = value === null ? NaN : Number(value);
    if (Number.isFinite(volume)) {
      this.host.set(channel, Math.min(1, Math.max(0, volume)));
    } else {
      this.host.delete(channel);
    }
  }

  /** Whether the player's own setting still does something. If not, hide the button for it. */
  get playerDecides (): boolean {
    return this.channels.some((channel) => !this.host.has(channel));
  }
}

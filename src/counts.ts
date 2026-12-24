/** How a player's finished games compare with everyone's */
export interface Comparison {
  /** The player's own, as counted by the page around the game */
  readonly mine: number
  /** Everyone's, added up */
  readonly total: number
  readonly players: number
  /** How many players have finished fewer */
  readonly behind: number
}

/** By the name of the board */
export type Comparisons = Partial<Record<string, Comparison>>;

/** What the page around the game provides if it counts everyone's finished games. Both resolve to every board. */
export interface Counts {
  /** A game has been finished */
  add: (board: string) => Promise<Comparisons>
  read: () => Promise<Comparisons>
}

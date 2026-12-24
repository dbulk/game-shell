import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settle } from './browser.ts';
import { Scoreboard } from '../src/scoreboard.ts';
import type { Scores } from '../src/scores.ts';
import { Store } from '../src/store.ts';

const empty = { week: [], all: [] };

async function ask (submit: Scores['submit']): Promise<{ board: Scoreboard, input: () => HTMLInputElement | null, send: (initials: string) => Promise<void> }> {
  const board = new Scoreboard({ store: new Store('rubble:'), mine: [{ score: 30, at: 1 }], place: 0, format: (score) => `$${score}`, board: 'main' });
  await board.connect({ start: () => {}, top: async () => empty, submit }, 30);
  const input = (): HTMLInputElement | null => board.element.querySelector('input');
  return {
    board,
    input,
    async send (initials) {
      (input() as HTMLInputElement).value = initials;
      board.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    }
  };
}

test('it fills in the initials from last time, and keeps the new ones', async () => {
  localStorage.setItem('rubble:initials', '"DAV"');
  const { board, input, send } = await ask(async (_board, initials, score) => ({ week: [], all: [{ initials, score }] }));
  assert.equal(input()?.value, 'DAV');
  await send('EVE');
  assert.equal(localStorage.getItem('rubble:initials'), '"EVE"');
  assert.equal(board.element.querySelector('.new')?.textContent, 'EVE$30');
});

test('initials that are turned down can be changed, and any other error shows the player\'s own', async () => {
  let error = Object.assign(new Error(), { name: 'InitialsError' });
  const { board, input, send } = await ask(() => Promise.reject(error));
  await send('BAD');
  assert.match(board.element.textContent, /Try others/);
  assert.equal(input()?.readOnly, false);
  error = new Error('down');
  await send('EVE');
  assert.equal(input(), null);
  assert.match(board.element.textContent, /still in yours/);
});

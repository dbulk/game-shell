import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { makesTable, MyScores, placeOf } from '../src/scores.ts';
import { Store } from '../src/store.ts';

beforeEach(() => {
  const items = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => { items.set(key, value); }
    }
  });
});

const store = new Store('test:');
const open = (): MyScores => new MyScores(store, 'mine', 'earned');

const table = (...scores: number[]): Array<{ initials: string, score: number }> => scores.map((score) => ({ initials: 'ABC', score }));
const full = table(100, 90, 80, 70, 60, 50, 40, 30, 20, 10);

test('keeps the ten best, highest first, and says where a new one is', () => {
  const mine = open();
  assert.equal(mine.best, 0);
  for (let i = 1; i <= 10; i++) {
    assert.equal(mine.add(i * 10, i), 0);
  }
  assert.equal(mine.add(5, 11), -1);
  assert.equal(mine.add(50, 12), 6); // after the one that was there first
  assert.equal(mine.entries.length, 10);
  assert.equal(mine.best, 100);
  assert.deepEqual(open().entries, mine.entries);
});

test('two tabs keep each other\'s scores', () => {
  const one = open();
  const two = open();
  one.add(100, 1);
  assert.equal(two.add(50, 2), 1);
  assert.equal(one.add(70, 3), 1);
  two.refresh();
  assert.deepEqual(two.entries.map(({ score }) => score), [100, 70, 50]);
  assert.deepEqual(open().entries, two.entries);
});

test('scores last until the page closes when storage is blocked', () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('blocked'); } });
  const mine = open();
  mine.add(100, 1);
  mine.add(50, 2);
  mine.refresh();
  assert.deepEqual(mine.entries.map(({ score }) => score), [100, 50]);
});

test('earning nothing is not a score', () => {
  const mine = open();
  assert.equal(mine.add(0, 1), -1);
  assert.deepEqual(mine.entries, []);
  assert.ok(!makesTable({ week: [], all: [] }, 0));
});

test('a best from before there was a table is kept', () => {
  store.save('earned', 420);
  const mine = open();
  assert.deepEqual(mine.entries, [{ score: 420, at: 0 }]);
  mine.add(500, 1);
  assert.deepEqual(open().entries.map(({ score }) => score), [500, 420]);
});

test('anything else in storage is ignored', () => {
  store.save('mine', [{ score: 'lots', at: 1 }, null, 7, { score: 30, at: 2 }]);
  assert.deepEqual(open().entries, [{ score: 30, at: 2 }]);
  store.save('mine', 'what');
  assert.deepEqual(open().entries, []);
  assert.equal(store.load('mine'), 'what');
});

test('a score makes a table with room, or by beating its last', () => {
  assert.ok(makesTable({ week: table(500), all: full }, 5));
  assert.ok(makesTable({ week: full, all: full }, 11));
  assert.ok(!makesTable({ week: full, all: full }, 10));
});

test('of equal scores, the new one is last', () => {
  assert.equal(placeOf(table(50, 50, 40), { initials: 'ABC', score: 50 }), 1);
  assert.equal(placeOf(full, { initials: 'XYZ', score: 50 }), -1);
});

test('each key keeps its own', () => {
  new MyScores(store, 'mine:easy').add(10, 1);
  assert.deepEqual(new MyScores(store, 'mine:hard').entries, []);
});

test('scores the games have saved so far are still read', () => {
  const mine = '[{"score":8250,"at":1766400000000},{"score":420,"at":0}]';
  for (const [prefix, key, oldKey, saved] of [
    ['rubble:', 'mine', 'earned', mine],
    ['rocket-rubble:', 'mine', 'best', mine],
    ['sudoku:', 'mine:easy', undefined, mine],
    ['rubble:', 'earned', 'earned', '8250'],
    ['rocket-rubble:', 'best', 'best', '8250']
  ] as const) {
    const items: Record<string, string> = { [prefix + key]: saved };
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (name: string) => items[name] ?? null } });
    assert.equal(new MyScores(new Store(prefix), key.startsWith('mine') ? key : 'mine', oldKey).best, 8250, prefix + key);
  }
});

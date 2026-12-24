import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Store, Volume } from '../src/index.ts'; // which loads without a browser

function useStorage (descriptor: PropertyDescriptor): void {
  Object.defineProperty(globalThis, 'localStorage', { ...descriptor, configurable: true });
}

const store = new Store('test:');

test('what is saved can be loaded, and anything unreadable is ignored', () => {
  const items = new Map<string, string>();
  useStorage({
    value: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => { items.set(key, value); }
    }
  });
  assert.equal(store.load('best'), null);
  store.save('best', 4.5);
  assert.equal(store.load('best'), 4.5);
  assert.deepEqual([...items], [['test:best', '4.5']]);
  assert.equal(new Store('other:').load('best'), null);
  items.set('test:best', '{');
  assert.equal(store.load('best'), null);
});

test('blocked storage is no trouble', () => {
  useStorage({ get: () => { throw new Error('blocked'); } });
  store.save('best', 4.5);
  assert.equal(store.load('best'), null);
});

test('the player\'s volume counts for each channel until the page sets that one', () => {
  const volume = new Volume(store, ['effects', 'music']);
  volume.toggle();
  volume.setAttribute('music-volume', '7');
  assert.deepEqual([volume.of('effects'), volume.of('music')], [0, 1]);
  assert.equal(volume.playerDecides, true);
  volume.setAttribute('effects-volume', '0.3');
  assert.equal(volume.of('effects'), 0.3);
  assert.equal(volume.playerDecides, false);
  volume.setAttribute('effects-volume', 'loud');
  assert.equal(volume.of('effects'), 0);
  assert.equal(volume.playerDecides, true);
});

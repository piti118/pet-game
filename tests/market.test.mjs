/* The play market: pretend money that can't be mistaken for coins, and stickers that are kept. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STICKERS } from '../site/src/catalog.js';
import { Money } from '../site/src/money.js';
import { fresh, read } from '../site/src/state.js';

test('there is a sticker for each neighbour and treat', () => {
  assert.equal(STICKERS.length, 15);
  assert.equal(new Set(STICKERS).size, 15);
});

test('a save from before the play market starts without stickers, and odd ones are dropped', () => {
  const { stickers: _, ...old } = fresh();
  assert.deepEqual(read(old).stickers, []);
  for (const odd of ['bunny-cookies', { 0: 'bunny-cookies' }, null, 3])
    assert.deepEqual(read({ ...fresh(), stickers: odd }).stickers, []);
  const mixed = ['bear-pancakes', 'bear-pancakes', 'dog-pancakes', 7, '<b>'];
  assert.deepEqual(read({ ...fresh(), stickers: mixed }).stickers, ['bear-pancakes']);
});

test('leaves count like the coins of the family but never look like them', () => {
  Money.use('yen');
  assert.deepEqual(Money.leaves.coins(), Money.coins());
  assert.equal(Money.leaves.text(3), '300 leaves');
  assert.ok(!Money.leaves.html(3).includes('¥'));
  Money.use('gold');
  assert.equal(Money.leaves.text(1), '1 leaf');
  assert.ok(!Money.leaves.html(3).includes('coin'));
});

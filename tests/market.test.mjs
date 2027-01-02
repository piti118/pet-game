/* The play market: pretend money that can't be mistaken for coins, and stickers that are kept. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STICKERS } from '../site/src/catalog.js';
import { Money } from '../site/src/money.js';
import { fresh, read } from '../site/src/state.js';
import { MOST_TICKETS, addTickets, ticketsFor, useTicket } from '../site/src/tickets.js';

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

test('a math room gives one ticket, and two for the daily quest or a new room without mistakes', () => {
  assert.equal(ticketsFor({ isNew: true, stars: 2, isQuest: false }), 1);
  assert.equal(ticketsFor({ isNew: true, stars: 3, isQuest: false }), 2);
  assert.equal(ticketsFor({ isNew: false, stars: 3, isQuest: false }), 1, 'an easy old room is no shortcut');
  assert.equal(ticketsFor({ isNew: false, stars: 1, isQuest: true }), 2);
});

test('only a few tickets fit, and each pays for one game, also when she leaves halfway', () => {
  const S = { ...fresh(), tickets: MOST_TICKETS - 1 };
  assert.deepEqual([addTickets(S, 2), S.tickets, addTickets(S, 1)], [1, MOST_TICKETS, 0]);
  assert.equal(useTicket(S, 'toString'), false);
  assert.equal(useTicket(S, 'cookies'), true);
  assert.deepEqual([S.tickets, S.playing], [MOST_TICKETS - 1, { r: 'cookies', cooked: false }]);
  assert.equal(useTicket(S, 'cookies'), false, 'the one she has begun comes first');
  assert.equal(useTicket({ ...S, tickets: 0, playing: null }, 'cookies'), false);
});

test('a save from before the tickets starts with two, and odd values are mended', () => {
  const { tickets: _, playing: __, ...old } = fresh();
  assert.deepEqual([read(old).tickets, read(old).playing], [2, null]);
  const odd = (extra) => read({ ...fresh(), ...extra });
  assert.deepEqual([odd({ tickets: 99 }).tickets, odd({ tickets: -1 }).tickets], [MOST_TICKETS, 0]);
  assert.equal(odd({ playing: { r: 'soup', cooked: true } }).playing, null);
});

/* Tickets for the play market. Finishing a math room gives one or two, and cooking and selling once uses one.
   Coins can't buy them, and only a few fit in her pocket, so they can't pile up for days. No screens here. */
import { COOK } from './catalog.js';
import { clamp } from './dom.js';

export const MOST_TICKETS = 5;
const FIRST_TICKETS = 2; // also for a phone that had the play market before there were tickets

/** What a finished room gives: two for the daily quest, or for a new room with every puzzle right the first time. */
export const ticketsFor = ({ isNew, stars, isQuest }) => (isQuest || (isNew && stars === 3) ? 2 : 1);
/** Put tickets in her pocket. Returns how many of them fitted. */
export const addTickets = (S, n) => {
  const before = S.tickets;
  S.tickets = Math.min(MOST_TICKETS, before + n);
  return S.tickets - before;
};
/** Use a ticket to cook something for the play market. Returns false when she has none. */
export const useTicket = (S, recipe) => {
  if (S.playing || S.tickets < 1 || !Object.hasOwn(COOK, recipe)) return false;
  S.tickets--;
  S.playing = { r: recipe, cooked: false };
  return true;
};
/** Take only what looks right from a save. */
export const mendTickets = (saved) => ({
  tickets: Number.isInteger(saved?.tickets) ? clamp(saved.tickets, 0, MOST_TICKETS) : FIRST_TICKETS,
  playing:
    saved?.playing && Object.hasOwn(COOK, saved.playing.r)
      ? { r: saved.playing.r, cooked: saved.playing.cooked === true }
      : null,
});

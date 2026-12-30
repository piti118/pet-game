/* The hand in an example: it goes to what a step touches, and carries the tile if there is one.
   It lives beside the board, because the board is drawn again at every step. */
import { $ } from '../dom.js';

const HAND =
  '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M22 8a7 7 0 0 1 14 0v24l14 4c6 2 8 6 7 12l-3 13c-1 5-5 7-10 7H29c-5 0-8-2-11-6L6 45c-3-5 3-11 8-7l8 6z" fill="#fff" stroke="#4a2030" stroke-width="4" stroke-linejoin="round"/></svg>';
const FROM_BELOW = 90;
const still = window.matchMedia('(prefers-reduced-motion: reduce)');

let hand = null;
const middle = (el) => {
  const box = el.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};
const moveTo = ([x, y], seconds) => {
  if (!hand) {
    hand = Object.assign(document.createElement('div'), { id: 'guide', innerHTML: HAND });
    hand.style.transform = `translate(${x}px, ${y + FROM_BELOW}px)`;
    $('math').append(hand);
    hand.getBoundingClientRect(); // so that it moves from there
  }
  hand.style.transitionDuration = `${seconds}s`;
  hand.style.transform = `translate(${x}px, ${y}px)`;
};
export const Guide = {
  /** Can it move? Not for someone who asked their phone for less motion. */
  moves: () => !still.matches,
  /** Point at an element, or at a place on the screen. */
  goTo(place, seconds) {
    if (place) moveTo(Array.isArray(place) ? place : middle(place), seconds);
  },
  /** Take a tile along to its place. */
  carry(tile, place, seconds) {
    if (!hand || !tile || !place) return;
    const copy = tile.cloneNode(true);
    copy.removeAttribute('data-tile');
    copy.classList.add('carried');
    hand.prepend(copy);
    tile.classList.add('lifted');
    moveTo(middle(place), seconds);
  },
  drop: () => hand?.querySelector('.carried')?.remove(),
  hide() {
    hand?.remove();
    hand = null;
  },
};

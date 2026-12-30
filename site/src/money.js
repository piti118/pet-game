/* Money. Everything she owns is counted in gold coins. A currency only changes how that is shown and
   which coins she counts with, so switching never touches her savings.
   Money.leaves is the pretend money of the play market: the same coins to count with, but as leaves. */
import { ICON } from './art.js';

export const Money = (() => {
  const COIN = ICON.coin;
  // worth: what one gold coin is in this currency. notes: values from here up are paper.
  const SETS = {
    gold: { name: 'Gold coins', sign: '', worth: 1, coins: [1, 5, 10] },
    yen: { name: 'Japanese yen', sign: '¥', worth: 100, coins: [100, 500, 1000], notes: 1000 },
    baht: { name: 'Thai baht', sign: '฿', worth: 10, coins: [10, 20, 50, 100], notes: 20 },
    usd: { name: 'US dollars', sign: '$', worth: 1, coins: [1, 5, 10], notes: 1 },
    eur: { name: 'Euros', sign: '€', worth: 1, coins: [1, 2, 5, 10], notes: 5 },
    gbp: { name: 'British pounds', sign: '£', worth: 1, coins: [1, 2, 5, 10], notes: 5 },
  };
  let cur = SETS.gold;
  const LEAF = ICON.leaf;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    num = (n) => (n * cur.worth).toLocaleString('en-US'),
    // The coins she gives change with, in gold coins, smallest first.
    coins = () => cur.coins.map((c) => ({ n: c / cur.worth, note: !!cur.notes && c >= cur.notes }));
  /* A parent's own currency. The smallest coin must equal one gold coin, or some change could not be given. */
  const check = (o) => {
    const name = String(o?.name || '')
        .trim()
        .slice(0, 20),
      sign = String(o?.sign || '')
        .replace(/[<>&"']/g, '')
        .trim()
        .slice(0, 4),
      worth = Number(o?.worth),
      coins = [...new Set((Array.isArray(o?.coins) ? o.coins : []).map(Number))].sort((a, b) => a - b);
    if (!name) return 'Give it a name';
    if (!sign) return 'Add a sign, such as $ or kr';
    if (!Number.isInteger(worth) || worth < 1 || worth > 100000)
      return 'One gold coin must be a whole number, 1 or more';
    if (coins.length < 2 || coins.length > 6 || coins.some((c) => !Number.isInteger(c) || c < 1))
      return 'List 2 to 6 coins or notes, such as 10, 50, 100';
    if (coins[0] !== worth) return `The smallest one must be ${worth}, the same as one gold coin`;
    if (coins.some((c) => c % worth)) return `Each one must be a multiple of ${worth}`;
    return { name, sign, worth, coins };
  };
  return {
    SETS,
    check,
    COIN,
    use(id, own) {
      cur = id === 'own' && typeof check(own) === 'object' ? check(own) : SETS[id] || SETS.gold;
    },
    get set() {
      return cur;
    },
    html: (n) => `<span class="price">${cur.sign ? esc(cur.sign) + num(n) : COIN + num(n)}</span>`,
    text: (n) => (cur.sign ? cur.sign + num(n) : `${num(n)} ${n === 1 ? 'coin' : 'coins'}`),
    purse: (n) => (cur.sign ? `<b>${esc(cur.sign)}${num(n)}</b>` : `${COIN}<b>${num(n)}</b>`),
    coins,
    face: (n) => esc(cur.sign) + num(n),
    leaves: {
      html: (n) => `<span class="price leaves">${LEAF}${num(n)}</span>`,
      text: (n) => `${num(n)} ${num(n) === '1' ? 'leaf' : 'leaves'}`,
      coins,
      face: num,
    },
  };
})();

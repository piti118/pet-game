/* Everything there is in the game: pets, things to buy and recipes. No logic, so it is safe to import anywhere. */
export const PETS = {
    moko: { n: 'Moko', t: 'mochi pup' },
    kumo: { n: 'Kumo', t: 'cloud kitten' },
    nori: { n: 'Nori', t: 'baby seal' },
    mint: { n: 'Mint', t: 'tiny dragon' },
    pim: { n: 'Pim', t: 'little fawn' },
  },
  KINDS = Object.keys(PETS);
export const FOOD = ['berry', 'rice', 'blue', 'carrot', 'lemon', 'broc'];
// name, price in gold coins, aisle, how many you get, slot for things she wears
export const ITEMS = {
  berry: ['Strawberries', 3, 'food', 3],
  rice: ['Rice balls', 3, 'food', 3],
  blue: ['Blueberries', 3, 'food', 3],
  carrot: ['Carrots', 2, 'food', 3],
  lemon: ['Lemons', 2, 'food', 3],
  broc: ['Broccoli', 2, 'food', 3],
  soap: ['Soap', 5, 'home', 5],
  rain: ['Rainbow soap', 8, 'home', 5],
  power: ['Electricity', 5, 'home', 5],
  bubbles: ['Bubbles', 6, 'home', 3],
  horn: ['Unicorn horn', 20, 'magic', 0, 'head'],
  dress: ['Unicorn dress', 35, 'magic', 0, 'body'],
  unicorn: ['Unicorn room', 50, 'magic', 0, 'room'],
  tiara: ['Rainbow tiara', 45, 'magic', 0, 'head'],
  rwings: ['Rainbow wings', 65, 'magic', 0, 'back'],
  bow: ['Bow', 10, 'wear', 0, 'head'],
  specs: ['Glasses', 12, 'wear', 0, 'face'],
  scarf: ['Scarf', 15, 'wear', 0, 'body'],
  crown: ['Crown', 30, 'wear', 0, 'head'],
  stars: ['Starry room', 30, 'wear', 0, 'room'],
  tie: ['Bow tie', 16, 'wear', 0, 'body'],
  party: ['Party hat', 18, 'wear', 0, 'head'],
  hearts2: ['Heart glasses', 24, 'wear', 0, 'face'],
  ears: ['Bunny ears', 28, 'wear', 0, 'head'],
  phones: ['Headphones', 36, 'wear', 0, 'head'],
  cape: ['Hero cape', 48, 'wear', 0, 'back'],
};
export const GIFTS = {
    star1: ['Star clip', 'head'],
    sailor: ['Sailor hat', 'head'],
    wings: ['Fairy wings', 'back'],
    flower: ['Flower crown', 'head'],
  },
  FRIEND_GIFT = { kumo: 'star1', nori: 'sailor', mint: 'wings', pim: 'flower' };
// What she can cook to sell: ingredients (each one costs 1), the usual price, and how many market days open it.
export const COOK = {
    cookies: { n: 'Cookies', need: { flour: 2, egg: 1, butter: 1 }, fair: 2, after: 0 },
    pancakes: { n: 'Pancakes', need: { flour: 2, egg: 2, milk: 2 }, fair: 3, after: 2 },
    cupcakes: { n: 'Cupcakes', need: { flour: 3, egg: 2, milk: 1, butter: 2 }, fair: 4, after: 4 },
  },
  BATCH = 5,
  WANTS = [
    [1, 2, 1, 1],
    [2, 1, 1, 1],
    [1, 1, 2, 1],
  ];
/* The market's customers. In the play market each one leaves a sticker for each treat it buys. */
export const NEIGHBOURS = { bunny: 'Bunny', chick: 'Chick', bear: 'Bear', frog: 'Frog', mouse: 'Mouse' },
  stickerOf = (who, r) => `${who}-${r}`,
  STICKERS = Object.keys(COOK).flatMap((r) => Object.keys(NEIGHBOURS).map((who) => stickerOf(who, r)));
export const PARTS = { flour: 'Flour', egg: 'Egg', butter: 'Butter', milk: 'Milk' },
  costOf = (r) => Object.values(COOK[r].need).reduce((a, b) => a + b, 0);
export const UNIT = { soap: 'baths', rain: 'baths', power: 'days', bubbles: 'plays' },
  AISLES = { food: 'Food', home: 'Home', toys: 'Toys', rooms: 'Rooms', magic: 'Unicorn', wear: 'Clothes' };
export const nameOf = (k) => (ITEMS[k] || GIFTS[k])[0],
  slotOf = (k) => (ITEMS[k] ? ITEMS[k][4] : GIFTS[k]?.[1]),
  lower = (k) => nameOf(k).toLowerCase();

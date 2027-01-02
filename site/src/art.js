/* The pictures on buttons, shelves and maps: photos of small models, made by scripts/pictures/make.mjs. */
/** A picture as a part of a drawing. */
export const inside = (name, x, y, size) =>
  `<image href="pictures/${name}.webp" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
const pic = (name) => `<svg class="p" viewBox="0 0 32 32" aria-hidden="true">${inside(name, 0, 0, 32)}</svg>`;

const FILES = [
  ...['flour', 'egg', 'butter', 'milk', 'cookies', 'pancakes', 'cupcakes', 'market'], // cooking
  ...['ticket', 'leaf', 'bunny', 'chick', 'bear', 'frog', 'mouse'], // the play market
  ...['berry', 'rice', 'lemon', 'broc', 'blue', 'carrot'],
  ...['bow', 'specs', 'scarf', 'crown', 'horn', 'dress', 'tiara', 'rwings', 'sailor', 'wings', 'flower'], // clothes
  ...['tie', 'party', 'hearts2', 'ears', 'phones', 'cape'],
  ...['plainroom', 'stars', 'unicorn', 'play', 'garden', 'sky'], // rooms
  ...['soap', 'rain', 'power', 'bubbles', 'brush', 'money', 'price', 'gift', 'shop', 'home', 'map'],
  ...[
    'move',
    'bag',
    'paper',
    'carpet',
    'check',
    'plus',
    'list',
    'paw',
    'red-paw',
    'gear',
    'hourglass',
    'give',
  ], // signs
  ...['math', 'read', 'write', 'tidy', 'help', 'shirt', 'bath', 'star', 'teeth'], // lessons and habits
  ...['drop', 'torch', 'bell', 'itch', 'shower', 'towel', 'coin', 'tilt', 'blow', 'bulb', 'sound'], // the games
  ...[
    'tree',
    'palm',
    'shell',
    'mesa',
    'dial',
    'crystal',
    'tower',
    'chest',
    'chest-open',
    'key',
    'bigunicorn',
  ], // the map
  ...['daisy-pink', 'daisy-violet', 'daisy-orange'],
];
export const ICON = Object.fromEntries(FILES.map((name) => [name, pic(name)]));
ICON.star1 = ICON.star;

/* Kept loaded, so that a button that is drawn again does not blink. */
export const loaded = FILES.map((name) => {
  if (typeof Image === 'undefined') return null; // in tests
  const image = new Image();
  image.src = `pictures/${name}.webp`;
  return image;
});

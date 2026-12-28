/* Tests have no web server, so they read the built-in exercise packs from disk. */
import { readFileSync } from 'node:fs';
import { addPack } from '../site/src/exercises.js';

export const loadBuiltInPacks = () => {
  const file = new URL('../site/exercises/basic-math.json', import.meta.url);
  if (!addPack(JSON.parse(readFileSync(file, 'utf8')))) throw new Error('The built-in pack is not valid');
};

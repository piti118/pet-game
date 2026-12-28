/* Tests have no web server, so they read the built-in exercise packs from disk. */
import { readFileSync } from 'node:fs';
import { BUILT_IN, addPack } from '../site/src/exercises.js';

export const loadBuiltInPacks = () => {
  for (const name of BUILT_IN) {
    const file = new URL(`../site/exercises/${name}.json`, import.meta.url);
    if (!addPack(JSON.parse(readFileSync(file, 'utf8'))))
      throw new Error(`The built-in pack ${name} is not valid`);
  }
};

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ICON } from '../site/src/art.js';

test('every picture the game asks for is there, and none is left over', () => {
  const files = readdirSync(join(import.meta.dirname, '../site/pictures'));
  const asked = new Set(Object.values(ICON).map((svg) => svg.match(/pictures\/(.+?)"/)[1]));
  assert.deepEqual(files.sort(), [...asked].sort());
});

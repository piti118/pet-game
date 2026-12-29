/* Copies site/ to dist/ (or another folder), stamps the version, and gives the service worker its list of files.
   No dependencies: `node scripts/build.mjs [version] [folder]`. */
import { createHash } from 'node:crypto';
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

const root = join(import.meta.dirname, '..');
const dist = resolve(process.argv[3] || join(root, 'dist'));
const NOT_CACHED = /(^sw\.js$|LICENSE|OFL\.txt$|README\.md$)/;

const version =
  process.argv[2] ||
  `${new Date().toISOString().slice(0, 16).replace(':', '')}-${(process.env.GITHUB_SHA || 'local').slice(0, 7)}`;
if (!/^[\w.-]+$/.test(version) || version === 'dev') throw new Error(`Not a usable version: ${version}`);

await rm(dist, { recursive: true, force: true });
await cp(join(root, 'site'), dist, { recursive: true });

const versionFile = join(dist, 'src/version.js');
const source = await readFile(versionFile, 'utf8');
const stamped = source.replace("VERSION = 'dev'", `VERSION = '${version}'`);
if (stamped === source) throw new Error('src/version.js has no version to replace');
await writeFile(versionFile, stamped);

const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const paths = entries
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((path) => !NOT_CACHED.test(path))
  .sort();
const files = await Promise.all(
  paths.map(async (path) => {
    const hash = createHash('sha256').update(await readFile(join(dist, path)));
    return [path, `sha256-${hash.digest('base64')}`];
  }),
);
const worker = await readFile(join(dist, 'sw.js'), 'utf8');
await writeFile(join(dist, 'sw.js'), `self.RELEASE = ${JSON.stringify({ version, files })};\n${worker}`);
console.log(`Built ${version}: ${files.length} files work offline`);

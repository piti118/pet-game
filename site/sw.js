/* Keeps a full copy of the game on the phone so it opens without internet.
   The build puts `self.RELEASE = { version, files: [[path, hash], ...] }` above this line.
   It only ever touches its own caches: her progress is in localStorage, which a service worker can't reach. */
const { version, files } = self.RELEASE;
const PREFIX = 'moko-';
const CACHE = PREFIX + version;

self.addEventListener('install', (event) => {
  // Every file is checked against its hash. If one is missing or from another version, the whole update is
  // dropped, the old version keeps working, and the phone tries again later.
  const store = async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(files.map(([path, integrity]) => new Request(path, { integrity, cache: 'no-cache' })));
  };
  event.waitUntil(store());
});

self.addEventListener('activate', (event) => {
  const tidy = async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE);
    await Promise.all(old.map((name) => caches.delete(name)));
    await self.clients.claim();
  };
  event.waitUntil(tidy());
});

self.addEventListener('message', (event) => {
  if (event.data === 'take over') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const answer = async () => {
    const cache = await caches.open(CACHE);
    const key = request.mode === 'navigate' ? 'index.html' : request;
    return (await cache.match(key, { ignoreSearch: true })) || fetch(request);
  };
  event.respondWith(answer());
});

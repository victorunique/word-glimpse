const MANIFEST_URL = '/precache-manifest.json';

async function broadcastStatus(status) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage({ type: 'OFFLINE_STATUS', status });
  }
}

async function fetchManifest() {
  const res = await fetch(MANIFEST_URL, { cache: 'no-store' });
  if (!res.ok) { throw new Error('Manifest unavailable'); }
  return res.json();
}

async function precacheAndVerify() {
  try {
    const manifest = await fetchManifest();
    const cacheName = `wordglimpse-core-${manifest.version}`;
    const cache = await caches.open(cacheName);
    await cache.addAll(manifest.assets);
    const verified = await Promise.all(manifest.assets.map((u) => cache.match(u)));
    const allPresent = verified.every(Boolean);
    await broadcastStatus(allPresent ? 'ready' : 'incomplete');
    return cacheName;
  } catch {
    await broadcastStatus('incomplete');
    return null;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAndVerify());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const manifest = await fetchManifest();
        const activeName = `wordglimpse-core-${manifest.version}`;
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k.startsWith('wordglimpse-core-') && k !== activeName).map((k) => caches.delete(k)));
      } catch {
        /* Keep existing caches if offline during activate */
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'APPLY_UPDATE') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'VERIFY_OFFLINE') {
    event.waitUntil(precacheAndVerify());
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') { return; }
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) { return; }
  if (url.pathname === MANIFEST_URL) { return; }

  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) { return cached; }
      try {
        return await fetch(req);
      } catch {
        if (req.mode === 'navigate') {
          const shell = await caches.match('/index.html');
          if (shell) { return shell; }
        }
        return new Response('Offline', { status: 503 });
      }
    })(),
  );
});

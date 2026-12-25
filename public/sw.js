const CACHE = 'pb-v1'
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE)
  const html = await (await fetch('./', { cache: 'reload' })).text()
  const assets = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1])
  await cache.addAll(['./', ...assets])
})()))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) =>
  Promise.all(keys.filter((k) => k.startsWith('pb-') && k !== CACHE).map((k) => caches.delete(k))))))
self.addEventListener('fetch', (e) => {
  const { request } = e
  // Only the app's own files. External traffic is never intercepted.
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  e.respondWith(fetch(request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))) }
    return res
  }).catch(async () => (await caches.match(request)) ?? (request.mode === 'navigate' && (await caches.match('./'))) || Response.error()))
})

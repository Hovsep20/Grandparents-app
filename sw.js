const shell = 'tatik-shell-v1'
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(shell)
    const response = await fetch('/')
    if (!response.ok) throw new Error('App shell unavailable')
    const html = await response.clone().text()
    await cache.addAll(['/manifest.webmanifest', '/icon-192.png', '/icon-512.png',
      ...Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), match => match[1])])
    await cache.put('/', response)
  })())
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(shell).then(cache => cache.match('/'))))
  } else {
    event.respondWith(caches.match(event.request).then(cached => cached ?? fetch(event.request)))
  }
})

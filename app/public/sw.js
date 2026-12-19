const shell = 'tatik-shell-v3'
const audioCache = 'tatik-fixed-audio-v1'
const fixedAudio = ['hy', 'ru'].flatMap(language =>
  ['greeting', 'notHeard', 'scamCode', 'calmMode'].flatMap(phrase =>
    ['female', 'male'].flatMap(voice => ['slow', 'normal'].map(speed =>
      `/audio/${language}/${phrase}-${voice}-${speed}.mp3`))))
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(shell)
    const response = await fetch('/')
    if (!response.ok) throw new Error('App shell unavailable')
    const html = await response.clone().text()
    await cache.addAll(['/manifest.webmanifest', '/icon-192.png', '/icon-512.png',
      '/fonts/noto-sans-armenian-armenian.woff2', '/fonts/noto-sans-armenian-latin.woff2', '/fonts/noto-sans-cyrillic.woff2',
      ...Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), match => match[1])])
    await cache.put('/', response)
    const audio = await caches.open(audioCache)
    await Promise.all(fixedAudio.map(async path => {
      try {
        const phrase = await fetch(path)
        if (phrase.ok) await audio.put(path, phrase)
      } catch { /* Offline assets may be generated later. */ }
    }))
  })())
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('tatik-shell-') && key !== shell)
    .map(key => caches.delete(key)))))
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(shell).then(cache => cache.match('/'))))
  } else if (url.pathname.startsWith('/audio/')) {
    event.respondWith(caches.open(audioCache).then(async cache => {
      const cached = await cache.match(event.request)
      if (cached) return cached
      const response = await fetch(event.request)
      if (response.ok) await cache.put(event.request, response.clone())
      return response
    }))
  } else {
    event.respondWith(caches.match(event.request).then(cached => cached ?? fetch(event.request)))
  }
})

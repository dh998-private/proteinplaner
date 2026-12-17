// Service Worker: hält die App, den letzten Plan und die Rezeptsammlung offline bereit.
const CACHE = 'proteinplaner-v1';
const SHELL = ['./', './index.html', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // Plan und Rezeptsammlung: immer zuerst frisch aus dem Netz, sonst die letzte gespeicherte Fassung.
  const data = /\/(plan|library)\.enc\.json$/.exec(url.pathname);
  if (data) {
    const name = './' + data[1] + '.enc.json';
    e.respondWith(fetch(e.request, { cache: 'no-store' })
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(name, copy)); } return res; })
      .catch(() => caches.match(name)));
    return;
  }

  // App-Dateien: aus dem Speicher, im Hintergrund aktualisieren.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(cached => {
    const fresh = fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => cached);
    return cached || fresh;
  }));
});

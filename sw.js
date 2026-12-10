// EvoCore One — sempre abre a versão mais nova quando há internet (basta apertar F5) e funciona sem internet com a última versão salva
const CACHE = 'evocore-v4';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./manifest.webmanifest'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
  if (pagina) { e.respondWith(fetch('./index.html?v=' + Date.now(), {cache: 'no-store'}).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copia)).catch(() => {}); } return r; }).catch(() => caches.match('./index.html'))); return; }
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {}); return r; }).catch(() => caches.match(e.request))); });

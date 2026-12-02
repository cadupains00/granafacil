// GranaFácil — service worker (funciona offline depois do primeiro acesso)
const CACHE = 'granafacil-v4';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const put = (req, res) => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; };

  if (url.origin === self.location.origin) {
    // Arquivos do app: rede primeiro (pega atualizações), cache se estiver offline
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' }).then(res => put(e.request, res))
        .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
  } else {
    // Bibliotecas (Tailwind, fonte, ícones, gráficos): cache primeiro
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request).then(res => put(e.request, res)))
    );
  }
});

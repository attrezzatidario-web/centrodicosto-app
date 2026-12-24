/* Centro di Costo — service worker: app utilizzabile anche offline */
const CACHE = 'centro-costo-v352';
const SHELL = ['./', 'index.html', 'style.css', 'cdc.css', 'app.js', 'meta-pixel.js', 'settori.js', 'ore.js', 'auth-fx.js', 'motion.js', 'tour.js', 'analisi.js', 'dipendenti.js', 'foto-crop.js', 'notespese.js', 'cantieri.js', 'cantieri-cad.js', 'magazzino3d.js', 'presenze/index.html', 'presenze/presenze.js', 'presenze/presenze.css', 'presenze/manifest.json', 'tour.css', 'gls-geo.js', 'manifest.json', 'manifest-pv.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // i dati Google passano diretti
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); } // una pagina di errore non va tenuta in memoria
      return r;
    }).catch(async () => {
      // senza rete: la copia esatta; poi lo stesso file senza guardare «?v=» (dopo un aggiornamento in memoria c'è solo quello); la pagina di partenza SOLO per le pagine, mai al posto di un file .js o .css
      const c = await caches.match(e.request) || await caches.match(e.request, { ignoreSearch: true }); if (c) return c;
      if (e.request.mode !== 'navigate') return Response.error();
      return await caches.match(u.pathname.includes('/console/') ? 'console/index.html' : u.pathname.includes('/presenze/') ? 'presenze/index.html' : 'index.html') || Response.error();
    })
  );
});

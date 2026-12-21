/* =========================================================
   Service worker : permet d'ouvrir l'appli sans connexion.
   Changez VERSION à chaque mise à jour des fichiers pour que
   les téléphones récupèrent la nouvelle version.
   ========================================================= */
const VERSION = 'courses-v2';
const FICHIERS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/donnees.js', 'js/exemple.js', 'js/ticket.js', 'js/prix-ouverts.js', 'js/recettes.js', 'js/app.js',
  'icones/icone-192.png', 'icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Fichiers de l'appli : réseau d'abord (pour avoir la dernière version), sinon la copie.
// Outils externes (police, lecture de tickets) : copie d'abord, gardée après le 1er usage.
// Les prix Open Prices ne sont jamais mis en cache.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.hostname === 'prices.openfoodfacts.org') return;
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request)
      .then((rep) => { const copie = rep.clone(); caches.open(VERSION).then((c) => c.put(e.request, copie)); return rep; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
  } else {
    e.respondWith(caches.match(e.request).then((trouve) => trouve || fetch(e.request).then((rep) => {
      if (rep.ok || rep.type === 'opaque') { const copie = rep.clone(); caches.open(VERSION + '-ext').then((c) => c.put(e.request, copie)); }
      return rep;
    })));
  }
});

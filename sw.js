'use strict';

const PREFIJO_CACHE = 'la-plancha-crucena-pwa:' + self.registration.scope + ':';
const VERSION_CACHE = PREFIJO_CACHE + 'v1';
const INICIO = new URL(self.registration.scope);
const CATALOGO = new URL('index.html', INICIO);
const SCRIPT_INSTALACION = new URL('instalar.js', INICIO);

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSION_CACHE).then((cache) => cache.addAll([
      new Request(CATALOGO.href, {cache: 'reload'}),
      new Request(SCRIPT_INSTALACION.href, {cache: 'reload'})
    ]))
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres
      .filter((nombre) => nombre.startsWith(PREFIJO_CACHE) && nombre !== VERSION_CACHE)
      .map((nombre) => caches.delete(nombre)));
    await self.clients.claim();
  })());
});

async function cargarRecurso(solicitud, direccionCache, tipo) {
  try {
    const respuesta = await fetch(solicitud);
    if (respuesta.ok && !respuesta.redirected && respuesta.headers.get('Content-Type')?.includes(tipo)) {
      try {
        const cache = await caches.open(VERSION_CACHE);
        await cache.put(direccionCache, respuesta.clone());
      } catch {
        // Si se agota el espacio, la respuesta en línea sigue funcionando.
      }
    }
    return respuesta;
  } catch {
    return (await caches.match(direccionCache, {cacheName: VERSION_CACHE})) || Response.error();
  }
}

self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return;

  const url = new URL(evento.request.url);
  if (url.origin !== INICIO.origin || url.search) return;

  if (evento.request.mode === 'navigate' && [INICIO.pathname, CATALOGO.pathname].includes(url.pathname)) {
    evento.respondWith(cargarRecurso(evento.request, CATALOGO.href, 'text/html'));
  }

  if (url.pathname === SCRIPT_INSTALACION.pathname) {
    evento.respondWith(cargarRecurso(evento.request, SCRIPT_INSTALACION.href, 'javascript'));
  }
});

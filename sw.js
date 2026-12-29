// Muestra los avisos de mensaje privado aunque la página esté cerrada (Web Push, ver api/_lib/push.js). No guarda ni intercepta nada del sitio.
// Llega { u, n, a }: el código en el chat, el nombre y la foto de quien escribe. Nunca lo que dice el mensaje.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const ventanas = async () => (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).filter(c => c.frameType !== 'nested');
self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json() || {}; } catch { /* aviso vacío: sale sin nombre */ }
  const v = await ventanas();
  if (v.some(c => c.focused)) { v.forEach(c => c.postMessage({d9: 'privado'})); return; }      // está usando la página: el chat se actualiza y no hace falta avisar
  const u = /^[0-9a-f]{12}$/.test(d.u) ? d.u : '', foto = /^https:\/\/[a-z0-9.-]+\.steamstatic\.com\//i.test(d.a || '') ? d.a : '/img/thc-icon-aviso.png';
  await self.registration.showNotification(`${String(d.n || 'Un jugador').slice(0, 40)} quiere comunicarse contigo`, {
    body: 'Desde el chat de delta9quake.com', icon: foto, badge: '/img/thc-aviso-chico.png', lang: 'es',
    tag: 'd9-' + u, renotify: true, data: {u}, actions: [{action: 'responder', title: 'Responder'}]
  });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = (e.notification.data || {}).u || '';
  e.waitUntil((async () => {
    // una pestaña del sitio ya abierta, menos las del juego y el simulador, que no muestran el chat mientras se juega
    const c = (await ventanas()).find(x => { const p = new URL(x.url); return p.origin === self.location.origin && !/^\/(jugar|simulador|ultimo-round)/.test(p.pathname); });
    if (c) { try { await c.focus(); c.postMessage({d9: 'abrir', u}); return; } catch { /* no se dejó traer al frente: se abre otra */ } }
    await self.clients.openWindow('/?privado=' + u);
  })());
});

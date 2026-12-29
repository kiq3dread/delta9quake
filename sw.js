// Muestra los avisos del chat aunque la página esté cerrada (Web Push, ver api/_lib/push.js). No guarda ni intercepta nada del sitio.
// De un privado llega { u, n, a }: el código en el chat, el nombre y la foto de quien escribe. Nunca lo que dice el mensaje.
// Del torneo llega { tipo: 'clave', u, h, s }: la hora y el server del partido, nunca la clave. { tipo: 'prueba' } es el botón Probar.
// A los admins les llega { tipo: 'server', u, k, t, b, f } si se cae un server o vuelve (caidas.js): t y b son los textos; f: queda a la vista hasta que lo toque.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const ventanas = async () => (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).filter(c => c.frameType !== 'nested');
self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json() || {}; } catch { /* aviso vacío: sale sin nombre */ }
  const v = await ventanas(), mostrar = (titulo, o) => self.registration.showNotification(titulo, {icon: '/img/thc-icon-aviso.png', badge: '/img/thc-aviso-chico.png', lang: 'es', renotify: true, ...o});
  if (d.tipo === 'clave') {                                                       // sale siempre, aunque esté usando la página: puede estar en medio de otra cosa. Queda a la vista hasta que la toque
    v.forEach(c => c.postMessage({d9: 'privado'}));
    const h = /^\d{2}:\d{2}$/.test(d.h) ? d.h : '';
    return mostrar(h ? `Tu partido es a las ${h}` : 'Ya viene tu partido', {body: `${d.s ? String(d.s).slice(0, 30) + ' · ' : ''}Toca para ver la clave`, tag: 'd9-clave-' + h, data: {u: /^[0-9a-f]{12}$/.test(d.u) ? d.u : ''}, requireInteraction: true, vibrate: [200, 100, 200, 100, 400], actions: [{action: 'clave', title: 'Ver la clave'}]});
  }
  if (d.tipo === 'server') {
    v.forEach(c => c.postMessage({d9: 'privado'}));
    return mostrar(String(d.t || 'Aviso de los servers').slice(0, 80), {body: String(d.b || '').slice(0, 160), tag: 'd9-server-' + String(d.k || ''), data: {u: /^[0-9a-f]{12}$/.test(d.u) ? d.u : ''}, requireInteraction: !!d.f, ...(d.f ? {vibrate: [400, 150, 400, 150, 400]} : {}), actions: [{action: 'ver', title: 'Ver'}]});
  }
  if (d.tipo === 'prueba') return mostrar('Los avisos funcionan', {body: 'Así te van a llegar los de delta9quake.com', tag: 'd9-prueba', data: {}});
  if (v.some(c => c.focused)) { v.forEach(c => c.postMessage({d9: 'privado'})); return; }      // está usando la página: el chat se actualiza y no hace falta avisar
  const u = /^[0-9a-f]{12}$/.test(d.u) ? d.u : '', foto = /^https:\/\/[a-z0-9.-]+\.steamstatic\.com\//i.test(d.a || '') ? d.a : '/img/thc-icon-aviso.png';
  await mostrar(`${String(d.n || 'Un jugador').slice(0, 40)} quiere comunicarse contigo`, {body: 'Desde el chat de delta9quake.com', icon: foto, tag: 'd9-' + u, data: {u}, actions: [{action: 'responder', title: 'Responder'}]});
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = (e.notification.data || {}).u || '';
  e.waitUntil((async () => {
    // una pestaña del sitio ya abierta, menos las del juego y el simulador, que no muestran el chat mientras se juega
    const c = (await ventanas()).find(x => { const p = new URL(x.url); return p.origin === self.location.origin && !/^\/(jugar|simulador|ultimo-round)/.test(p.pathname); });
    if (c) { try { await c.focus(); c.postMessage({d9: 'abrir', u}); return; } catch { /* no se dejó traer al frente: se abre otra */ } }
    await self.clients.openWindow(u ? '/?privado=' + u : '/');
  })());
});

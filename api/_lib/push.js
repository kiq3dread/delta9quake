// Avisos del chat, para enterarse aunque la página esté cerrada. De mensajes privados y de la clave de un partido del torneo.
// Privados: dos caminos, los dos salen al escribir un privado (chat.js):
//   1. Navegador (Web Push): «kikedread quiere comunicarse contigo» con el botón Responder. Cada persona lo activa en su chat; lo muestra /sw.js.
//   2. Quake: si está jugando en uno de los servers de Delta 9, el plugin avisos_chat.py (ultimo-round/torneo/server) lo pide cada 30 s y se lo muestra solo a ella.
// El aviso lleva quién escribe, nunca lo que dice el mensaje. Máximo uno cada 10 minutos por conversación, y ninguno si la persona ya tiene la página a la vista.
//
// Clave del torneo (avisos.js la deja en el chat 10 minutos antes, o un admin la manda): sale siempre por el navegador, aunque tenga la página abierta y sin
// el límite de 10 minutos. Dice la hora y el server; la clave se ve solo al entrar al chat. En Quake no sale: ahí solo van mensajes entre personas (Enrique).
//
// Se cifra aquí mismo con lo que trae Node (RFC 8291, 8188 y 8292), sin instalar paquetes. La clave que firma los avisos sale de SESSION_SECRET:
// no hay que configurar nada en Vercel, y si SESSION_SECRET cambia, cada navegador se vuelve a anotar solo la próxima vez que abra la página.
//   d9:chat:push:<u>     hash    navegador → { e, p, a, t }      los navegadores donde esa persona aceptó los avisos (máximo 5)
//   d9:chat:aqui:<u>     texto   tiene la página a la vista ahora
//   d9:chat:avisado:<para>:<de>  texto   ya se le avisó de esa persona en los últimos 10 minutos
//   d9:chat:juego        hash    <para>:<de> → { t, n }          lo que falta mostrar dentro de Quake; se borra solo a los 10 minutos
const crypto = require('crypto');
const { codigo, SISTEMA, enTorneo } = require('./avisos');

const PUSH = (u) => 'd9:chat:push:' + u, AQUI = (u) => 'd9:chat:aqui:' + u, AVISADO = (para, de) => `d9:chat:avisado:${para}:${de}`, PRUEBA = (u) => 'd9:chat:avisoprueba:' + u, JUEGO = 'd9:chat:juego';
const CADA = 600, VISTA = 150, DIAS180 = 180 * 86400, NAVEGADORES = 5, SITIO = 'https://www.delta9quake.com';
// Solo los servicios de avisos de los navegadores (Chrome y Edge, Firefox, Safari): la dirección la manda la página, así que no se acepta cualquiera
const SERVICIO = /^https:\/\/(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com|(?:[a-z0-9-]+\.)*push\.apple\.com)\/[\w\-./:=%?&~+]{10,900}$/i;
const b64 = (x) => Buffer.from(x).toString('base64url'), hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();

// ===== La llave que firma =====
let par = null;
function llave() {
  if (par) return par;
  const e = crypto.createECDH('prime256v1');
  for (let i = 0; ; i++) { try { e.setPrivateKey(hmac(process.env.SESSION_SECRET, 'd9:avisos:' + i)); break; } catch { if (i > 9) throw new Error('llave'); } }      // un valor fuera de rango es casi imposible: se prueba el siguiente
  const pub = e.getPublicKey(), jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)), d: b64(Buffer.concat([Buffer.alloc(32), e.getPrivateKey()]).subarray(-32)) };
  return (par = { publica: b64(pub), firma: crypto.createPrivateKey({ key: jwk, format: 'jwk' }) });
}
function permiso(destino) {                        // encabezado Authorization (VAPID)
  const { publica, firma } = llave(), t = `${b64('{"typ":"JWT","alg":"ES256"}')}.${b64(JSON.stringify({ aud: new URL(destino).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITIO }))}`;
  return `vapid t=${t}.${b64(crypto.sign('sha256', Buffer.from(t), { key: firma, dsaEncoding: 'ieee-p1363' }))}, k=${publica}`;
}

// ===== El contenido, cifrado para un solo navegador (aes128gcm) =====
function cifra(texto, p256dh, auth, sal = crypto.randomBytes(16), mia = null) {
  const suya = Buffer.from(p256dh, 'base64url'), e = crypto.createECDH('prime256v1');
  if (mia) e.setPrivateKey(mia); else e.generateKeys();
  const pub = e.getPublicKey(), ikm = hmac(hmac(Buffer.from(auth, 'base64url'), e.computeSecret(suya)), Buffer.concat([Buffer.from('WebPush: info\0'), suya, pub, Buffer.from([1])]));
  const prk = hmac(sal, ikm), cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce), cuerpo = Buffer.concat([c.update(Buffer.concat([Buffer.from(texto), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  return Buffer.concat([sal, Buffer.from([0, 0, 16, 0, pub.length]), pub, cuerpo]);
}
async function manda(s, datos, ttl) {                    // → el código que contesta el servicio. 404 o 410: ese navegador ya no existe
  try {
    const r = await fetch(s.e, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000), body: cifra(JSON.stringify(datos), s.p, s.a),
      headers: { Authorization: permiso(s.e), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' } });
    return r.status;
  } catch { return 0; }
}

// ===== Anotar y borrar navegadores =====
const id = (e) => crypto.createHash('sha256').update(e).digest('hex').slice(0, 16);
const lee = (x) => { try { return JSON.parse(x); } catch { return null; } };
const pares = (h) => (Array.isArray(h) ? Array.from({ length: h.length >> 1 }, (_, i) => [h[2 * i], h[2 * i + 1]]) : Object.entries(h || {}));
function valida(s) {
  if (!s || typeof s.e !== 'string' || !SERVICIO.test(s.e) || !/^[\w-]{86,88}$/.test(s.p) || !/^[\w-]{20,24}$/.test(s.a)) return null;
  const p = Buffer.from(s.p, 'base64url'); if (p.length !== 65 || p[0] !== 4 || Buffer.from(s.a, 'base64url').length !== 16) return null;
  try { crypto.ECDH.convertKey(p, 'prime256v1'); } catch { return null; }      // que sea un punto real de la curva
  return { e: s.e, p: s.p, a: s.a };
}
async function anota(redis, u, x) {
  const s = valida(x); if (!s) return false;
  const [, , h] = await redis([['HSET', PUSH(u), id(s.e), JSON.stringify({ ...s, t: Date.now() })], ['EXPIRE', PUSH(u), DIAS180], ['HGETALL', PUSH(u)]]);
  const viejos = pares(h).map(([k, v]) => [k, (lee(v) || {}).t || 0]).sort((a, b) => b[1] - a[1]).slice(NAVEGADORES).map((v) => v[0]);
  if (viejos.length) await redis([['HDEL', PUSH(u), ...viejos]]);
  return true;
}
const borra = (redis, u, e) => redis([['HDEL', PUSH(u), id(String(e))]]);

// ===== Avisar =====
// A todos los navegadores de alguien (h: su HGETALL). ttl: segundos que vale el aviso si el equipo está apagado. → a cuántos les llegó
async function envia(redis, u, h, datos, ttl) {
  const L = pares(h).map(([k, v]) => ({ k, ...lee(v) })).filter((s) => valida(s)), r = await Promise.all(L.map((s) => manda(s, datos, ttl)));
  const muertos = L.filter((s, i) => r[i] === 404 || r[i] === 410).map((s) => s.k);
  if (muertos.length) await redis([['HDEL', PUSH(u), ...muertos]]);
  return r.filter((x) => x >= 200 && x < 300).length;
}
// partido: la identidad que usa avisos.js, fecha|hora|server|clave. De ahí salen solo la hora y el server. → a cuántos navegadores llegó
async function clave(redis, u, partido) {
  try { const [, hora, server] = partido.split('|'), [h] = await redis([['HGETALL', PUSH(u)]]); return await envia(redis, u, h, { tipo: 'clave', u: SISTEMA, h: hora, s: enTorneo(server) }, 35 * 60); } catch { return 0; }
}
// Uno cualquiera ya armado, por ejemplo el de un server caído (caidas.js)
async function aviso(redis, u, datos, ttl) { try { const [h] = await redis([['HGETALL', PUSH(u)]]); return await envia(redis, u, h, datos, ttl); } catch { return 0; } }
// Uno de prueba a mis propios navegadores. → cuántos lo recibieron, o null si recién pidió otro
async function prueba(redis, u) {
  const [libre, h] = await redis([['SET', PRUEBA(u), '1', 'NX', 'EX', 10], ['HGETALL', PUSH(u)]]);
  return libre ? envia(redis, u, h, { tipo: 'prueba' }, 60) : null;
}
// de: quién escribe, como lo ve el chat ({ u, n, a }). para: el código de quien recibe. Nunca falla hacia afuera: el mensaje ya quedó guardado.
async function avisa(redis, de, para) {
  try {
    const [aqui, h] = await redis([['EXISTS', AQUI(para)], ['HGETALL', PUSH(para)]]);
    if (aqui) return;                                // tiene la página a la vista: lo ve ahí
    const [toca] = await redis([['SET', AVISADO(para, de.u), '1', 'NX', 'EX', CADA]]);
    if (!toca) return;
    await Promise.all([envia(redis, para, h, { u: de.u, n: de.n, a: de.a }, 86400), redis([['HSET', JUEGO, `${para}:${de.u}`, JSON.stringify({ t: Date.now(), n: de.n })], ['EXPIRE', JUEGO, CADA]])]);
  } catch { /* sin aviso: el mensaje igual está en sus privados */ }
}
// Lo pide el PC de los servers: ids = los Steam ID de quienes están conectados a un server. No se guardan. → [{ id, n }]
async function delJuego(redis, ids) {
  const de = new Map((Array.isArray(ids) ? ids : []).map(String).filter((x) => /^7656119\d{10}$/.test(x)).slice(0, 64).map((x) => [codigo(x), x]));
  if (!de.size) return [];
  const [h] = await redis([['HGETALL', JUEGO]]), T = pares(h).map(([k, v]) => ({ k, id: de.get(k.split(':')[0]), ...lee(v) })).filter((x) => x.id && x.n && Date.now() - x.t < CADA * 1000);
  if (!T.length) return [];
  const mios = await redis(T.map((x) => ['HDEL', JUEGO, x.k]));      // HDEL da 1 solo al primero que lo saca: si dos servers preguntan a la vez, sale una vez
  return T.filter((x, i) => mios[i]).map((x) => ({ id: x.id, n: x.n }));
}
const aqui = (u) => ['SET', AQUI(u), '1', 'EX', VISTA], seFue = (redis, u) => redis([['DEL', AQUI(u)]]);
module.exports = { PUSH, llave, cifra, permiso, valida, anota, borra, avisa, clave, aviso, prueba, delJuego, aqui, seFue };

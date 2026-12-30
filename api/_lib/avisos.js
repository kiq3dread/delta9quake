// Las claves del torneo por el chat del sitio: un mensaje privado de «Torneo Δ9» a cada uno de los 4 que juegan.
// Salen solas 10 minutos antes del partido. Vercel gratis no tiene tareas cada minuto: el reloj es el PC de los servers. Los 4 le preguntan a la web
// (avisos_chat.py → chat.js → reloj(), aquí) y ella les dice en cuántos segundos toca la próxima. Si el PC no contesta, igual sale cuando la página
// del jugador avisa que está abierta (chat.js, cada 1 o 2 minutos). Al dejar la clave en el chat también le llega un aviso al celular o al PC (push.js),
// que dice la hora y el server, nunca la clave.
// Un admin también puede mandar una en el momento (acción 'clave' de torneo.js).
//   <lista>:avisos    hash  huella del jugador → [{ t: hora del partido, k: qué partido, x: el mensaje }]      lo arma torneo.js al mandar los partidos
//   <lista>:reloj     zset  k|huella → la hora en que le toca          para que reloj() no tenga que leer todos los mensajes
//   <lista>:avisados  set   k|huella ya entregados, para no repetir
const crypto = require('crypto');
const { huella } = require('./admins');
const LISTAS = ['d9:torneo:1', 'd9:torneo:prueba'], AVISOS = ':avisos', AVISADOS = ':avisados', RELOJ = ':reloj';
const ANTES = 10 * 60e3, DESPUES = 25 * 60e3, DIAS30 = String(30 * 86400), HOST = 'delta9.servebeer.com';
const SISTEMA = 'd9d9d9d9d9d9';      // el código de «Torneo Δ9» en el chat; el de una persona sale de codigo()
const PERFIL = { u: SISTEMA, n: 'Torneo Δ9', a: null, p: null, c: 0, of: 1 };
const codigo = (sid) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update('chat:' + sid).digest('hex').slice(0, 12);
const claveDm = (u) => 'd9:chat:dm:' + [u, SISTEMA].sort().join(':');

// La hora de Chile de un partido en milisegundos. Uno de las 00:30 es de la noche anterior, como en el plugin del server
function horaMs(fecha, hora) {
  const h = Date.parse(`${fecha}T${hora}:00Z`) + (hora < '08' ? 864e5 : 0);
  return h + (h - Date.parse(new Date(h).toLocaleString('sv-SE', { timeZone: 'America/Santiago' }).replace(' ', 'T') + 'Z'));
}
// En modo torneo el server cambia de nombre en la lista del juego (torneo.py, numero_server): los mensajes dicen ese (Enrique, 2026-12-29). El mismo mapa está en torneo.js e inscripcion.js de ultimo-round
const NUMERO = { 'Multi-Mod': 1, 'Multi-Mod 1': 1, 'Multi-Mod 2': 2, 'Multi-Mod 3': 3, Privado: 4 };
const enTorneo = (s) => (NUMERO[s] ? `Modo Torneo Server ${NUMERO[s]}` : s);
const partido = (m) => [m.fecha, m.hora, m.server, m.clave].join('|');
function texto(m) {
  const dia = new Date(horaMs(m.fecha, m.hora)).toLocaleDateString('es-CL', { timeZone: 'America/Santiago', weekday: 'long', day: 'numeric', month: 'long' }), par = (P) => P.map((j) => j.n).join(' + ');
  return `Tu partido del torneo: ${dia}, ${m.hora}\n${NUMERO[m.server] ? `delta9quake.com | ${enTorneo(m.server)} (${m.server})` : m.server}\n${m.fase}${m.mapas ? ' al mejor de 3 · mapas ' + m.mapas.join(', ') : m.mapa ? ' · mapa ' + m.mapa : ''}\n${par(m.rojo)} contra ${par(m.azul)}\n\nPara entrar, en la consola del juego:\n/password ${m.clave}${m.puerto ? `\n/connect ${HOST}:${m.puerto}` : ''}\n\nLa clave es solo para ustedes cuatro. Funciona cuando termina el partido anterior de ese server.`;
}
// Lo que le toca a cada jugador, listo para guardar con HSET
function agenda(partidos) {
  const A = new Map();
  partidos.forEach((m) => [...m.rojo, ...m.azul].forEach((j) => { if (!A.has(j.sh)) A.set(j.sh, []); A.get(j.sh).push({ t: horaMs(m.fecha, m.hora), k: partido(m), x: texto(m) }); }));
  return [...A].flatMap(([sh, L]) => [sh, JSON.stringify(L)]);
}
// Lo mismo para ZADD: a qué hora le toca a cada uno
const horas = (partidos) => partidos.flatMap((m) => [...m.rojo, ...m.azul].flatMap((j) => [String(horaMs(m.fecha, m.hora) - ANTES), partido(m) + '|' + j.sh]));
// Los comandos de Redis que dejan un mensaje en los privados de alguien. u: su código del chat
function mensaje(u, m, t = Date.now()) {
  const i = t.toString(36) + crypto.randomBytes(3).toString('hex'), k = claveDm(u), ult = 'd9:chat:ult:' + u, { u: quien, ...yo } = PERFIL;
  return [['LPUSH', k, JSON.stringify({ i, t, u: SISTEMA, m })], ['LTRIM', k, '0', '99'], ['EXPIRE', k, DIAS30],
    ['HSET', ult, SISTEMA, JSON.stringify({ t, de: SISTEMA, m: m.split('\n')[0].slice(0, 70), ...yo })], ['EXPIRE', ult, DIAS30], ['HSET', 'd9:chat:perfil', SISTEMA, JSON.stringify(PERFIL)]];
}
// ¿A este jugador ya le toca recibir una clave? lotes: las respuestas de los HGET de pide(). redis: varios comandos en una llamada
// Responde qué partidos (k) se entregaron recién, o null
const pide = (sh) => LISTAS.map((l) => ['HGET', l + AVISOS, sh]);
async function entrega(redis, sh, u, lotes) {
  const ahora = Date.now(), T = [];
  lotes.forEach((x, i) => { let L; try { L = JSON.parse(x) || []; } catch { L = []; } L.forEach((a) => { if (ahora >= a.t - ANTES && ahora <= a.t + DESPUES) T.push({ ...a, s: LISTAS[i] + AVISADOS }); }); });
  if (!T.length) return null;
  const nuevos = await redis(T.map((a) => ['SADD', a.s, a.k + '|' + sh])), va = T.filter((a, i) => nuevos[i]);      // SADD da 1 solo la primera vez, aunque haya dos pestañas abiertas
  if (!va.length) return null;
  await redis(va.flatMap((a) => [...mensaje(u, a.x), ['EXPIRE', a.s, DIAS30]]));
  return va.map((a) => a.k);
}
// Entrega todas las que ya tocan, tenga o no la página abierta cada jugador. avisa(u, partidos): el aviso al celular. → segundos hasta la próxima, o null
async function reloj(redis, avisa) {
  const ahora = Date.now(), R = (await redis(LISTAS.map((l) => ['ZRANGEBYSCORE', l + RELOJ, ahora - ANTES - DESPUES, '+inf', 'WITHSCORES', 'LIMIT', 0, 120]))).map((z) => Array.from({ length: (z || []).length >> 1 }, (_, i) => [z[2 * i], +z[2 * i + 1]]));
  for (const [i, l] of LISTAS.entries()) {
    const tocan = R[i].filter((x) => x[1] <= ahora).map((x) => x[0]); if (!tocan.length) continue;
    const [ya] = await redis([['SMISMEMBER', l + AVISADOS, ...tocan]]), shs = [...new Set(tocan.filter((x, j) => !ya[j]).map((x) => x.slice(-20)))]; if (!shs.length) continue;
    const [ids, L] = await redis([['HKEYS', l], ['HMGET', l + AVISOS, ...shs]]), quien = new Map((ids || []).map((x) => [huella(x), x]));      // la lista de inscritos guarda el Steam ID; el calendario, solo la huella
    await Promise.all(shs.map(async (sh, j) => { const sid = quien.get(sh); if (!sid || /^0{6}/.test(sid) || !L[j]) return; /* los simulados del ensayo no tienen chat */ const u = codigo(sid), va = await entrega(redis, sh, u, LISTAS.map((x, n) => (n === i ? L[j] : null))); if (va) await avisa(u, va); }));
  }
  const t = Math.min(Infinity, ...R.flat().map((x) => x[1]).filter((x) => x > ahora));
  return t === Infinity ? null : Math.max(1, Math.ceil((t - Date.now()) / 1000));
}
module.exports = { SISTEMA, AVISOS, AVISADOS, RELOJ, codigo, enTorneo, partido, texto, agenda, horas, mensaje, pide, entrega, reloj, DIAS30 };

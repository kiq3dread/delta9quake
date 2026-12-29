// Las claves del torneo por el chat del sitio: un mensaje privado de «Torneo Δ9» a cada uno de los 4 que juegan.
// Salen solas 10 minutos antes del partido. Vercel gratis no tiene tareas cada minuto, así que no las manda un reloj: cuando la página de un
// jugador avisa que está abierta (chat.js, cada 1 o 2 minutos), chat.js pregunta aquí si ya le toca y se la deja en sus privados.
// Un admin también puede mandar una en el momento (acción 'clave' de torneo.js).
//   <lista>:avisos    hash  huella del jugador → [{ t: hora del partido, k: qué partido, x: el mensaje }]      lo arma torneo.js al mandar los partidos
//   <lista>:avisados  set   k|huella ya entregados, para no repetir
const crypto = require('crypto');
const LISTAS = ['d9:torneo:1', 'd9:torneo:prueba'], AVISOS = ':avisos', AVISADOS = ':avisados';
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
const partido = (m) => [m.fecha, m.hora, m.server, m.clave].join('|');
function texto(m) {
  const dia = new Date(horaMs(m.fecha, m.hora)).toLocaleDateString('es-CL', { timeZone: 'America/Santiago', weekday: 'long', day: 'numeric', month: 'long' }), par = (P) => P.map((j) => j.n).join(' + ');
  return `Tu partido del torneo: ${dia}, ${m.hora}\n${m.server} · ${m.fase}${m.mapa ? ' · mapa ' + m.mapa : ''}\n${par(m.rojo)} contra ${par(m.azul)}\n\nPara entrar, en la consola del juego:\n/password ${m.clave}${m.puerto ? `\n/connect ${HOST}:${m.puerto}` : ''}\n\nLa clave es solo para ustedes cuatro. Funciona cuando termina el partido anterior de ese server.`;
}
// Lo que le toca a cada jugador, listo para guardar con HSET
function agenda(partidos) {
  const A = new Map();
  partidos.forEach((m) => [...m.rojo, ...m.azul].forEach((j) => { if (!A.has(j.sh)) A.set(j.sh, []); A.get(j.sh).push({ t: horaMs(m.fecha, m.hora), k: partido(m), x: texto(m) }); }));
  return [...A].flatMap(([sh, L]) => [sh, JSON.stringify(L)]);
}
// Los comandos de Redis que dejan un mensaje en los privados de alguien. u: su código del chat
function mensaje(u, m, t = Date.now()) {
  const i = t.toString(36) + crypto.randomBytes(3).toString('hex'), k = claveDm(u), ult = 'd9:chat:ult:' + u, { u: quien, ...yo } = PERFIL;
  return [['LPUSH', k, JSON.stringify({ i, t, u: SISTEMA, m })], ['LTRIM', k, '0', '99'], ['EXPIRE', k, DIAS30],
    ['HSET', ult, SISTEMA, JSON.stringify({ t, de: SISTEMA, m: m.split('\n')[0].slice(0, 70), ...yo })], ['EXPIRE', ult, DIAS30], ['HSET', 'd9:chat:perfil', SISTEMA, JSON.stringify(PERFIL)]];
}
// ¿A este jugador ya le toca recibir una clave? lotes: las respuestas de los HGET de pide(). redis: varios comandos en una llamada
const pide = (sh) => LISTAS.map((l) => ['HGET', l + AVISOS, sh]);
async function entrega(redis, sh, u, lotes) {
  const ahora = Date.now(), T = [];
  lotes.forEach((x, i) => { let L; try { L = JSON.parse(x) || []; } catch { L = []; } L.forEach((a) => { if (ahora >= a.t - ANTES && ahora <= a.t + DESPUES) T.push({ ...a, s: LISTAS[i] + AVISADOS }); }); });
  if (!T.length) return false;
  const nuevos = await redis(T.map((a) => ['SADD', a.s, a.k + '|' + sh])), va = T.filter((a, i) => nuevos[i]);      // SADD da 1 solo la primera vez, aunque haya dos pestañas abiertas
  if (!va.length) return false;
  await redis(va.flatMap((a) => [...mensaje(u, a.x), ['EXPIRE', a.s, DIAS30]]));
  return true;
}
module.exports = { SISTEMA, AVISOS, AVISADOS, codigo, partido, texto, agenda, mensaje, pide, entrega, DIAS30 };

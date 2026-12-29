// Chat del sitio (chat.js). Lo atiende api/peleas.js cuando la dirección trae ?chat=…: el plan gratis de Vercel admite
// 12 funciones por publicación y ya hay 12, por eso no tiene un archivo propio en /api.
//   GET  /api/peleas?chat=1   → { configured, mensajes: [{ i, t, n, u, a, p, c, m }] }   los últimos 60, del más viejo al más nuevo
//   GET  /api/peleas?chat=yo  → { logged, u, clan, llave }                              quién está mirando. llave: la pública de los avisos (push.js)
//   POST /api/peleas?chat=1 { m: "texto" }     → { mensaje }     escribe (con sesión de Steam)
//   POST /api/peleas?chat=1 { borrar: "<i>" }  → { borrado }     cada uno borra lo suyo; los del clan, cualquiera
// Conectados y privados (2026-12-22), todo con sesión de Steam:
//   POST /api/peleas?chat=1 { hola: 1, oculto } → { yo, conv: [{ u, t, de, m, n, a, p, c }] }   "tengo la página abierta" (cada 1 o 2 min)
//                                                   y mis conversaciones privadas, de la más nueva a la más vieja. oculto: no aparecer
//   GET  /api/peleas?chat=vivos                 → { vivos: [{ u, n, a, p, c }] }   quién tuvo la página abierta en los últimos 3 minutos
//   GET  /api/peleas?chat=hoy                   → { hoy: [{ u, n, a, p, c, t }] }   quién abrió la página hoy (día de Chile) con sesión; t: la última vez.
//                                                   Quien elige no aparecer sale también de esta lista
//   GET  /api/peleas?chat=semana              → { semana: [{ u, n, a, p, c, t }], desde }   lo mismo, últimos 7 días; desde = las 00:00 de hoy
//   GET  /api/peleas?chat=resumen             → { hoy, semana, visitasHoy, visitasTotal }    solo cantidades, sin sesión
//   POST /api/peleas?chat=1 { visita: 1 }      → { ok }      cuenta una visita (máximo una cada 30 min por conexión; la IP no se guarda)
//   GET  /api/peleas?chat=dm&con=<u>            → { mensajes: [{ i, t, u, m }], el, bloqueado }   una conversación privada (la mía con u)
//   POST /api/peleas?chat=1 { para: "<u>", m }  → { mensaje }     mensaje privado
//   POST /api/peleas?chat=1 { bloquear: "<u>", si } → { bloqueado }   la persona bloqueada no puede escribirte
// «Torneo Δ9» (avisos.js) manda por privado la clave de cada partido a los 4 que juegan, 10 minutos antes: sale en la respuesta de { hola }. No se le puede escribir.
// Avisos de privados con la página cerrada, y dentro de Quake (push.js):
//   POST /api/peleas?chat=1 { avisos: { e, p, a } } → { avisos: true }       este navegador quiere recibirlos · { sinavisos: "<e>" } → { avisos: false }
//   POST /api/peleas?chat=1 { chao: 1 }        → { ok }           dejé de ver la página: desde ahora me pueden avisar
//   POST /api/peleas?chat=1 { probar: 1 }      → { probado: n }   un aviso de prueba a mis navegadores; n: a cuántos llegó
//   POST /api/peleas?chat=juego { ids: [Steam ID], reloj, arriba, caidos, revivido } con el encabezado X-D9-Clave → { avisos: [{ id, n }], reloj, anotado }   lo pide el PC de los servers (online.js).
//                                                   Con reloj: true entrega además las claves del torneo que ya tocan (avisos.js) y responde en cuántos segundos es la próxima, o null.
//                                                   arriba: puertos de servers que se acaban de abrir o volvieron · caidos: puertos que no responden · revivido: [puerto, cuándo se cayó] si el PC lo abrió de nuevo solo. Se les avisa a los admins (caidas.js)
// Los privados guardan los últimos 100 de cada conversación, se borran solos tras 30 días sin mensajes y solo los pueden pedir sus dos participantes.
// Leer el general es público, para que la respuesta quede en la caché de Vercel y no gaste la base; lo demás pide sesión.
// Quién escribe sale de la cookie firmada, nunca de lo que manda la página. El Steam ID no se guarda ni se devuelve:
// u es un código propio del chat (no es la huella sh ni sirve para sacar el Steam ID) y p es el perfil en stats.json.
const crypto = require('crypto');
const { readSession, origin, miembros } = require('./steam');
const avisos = require('./avisos');
const push = require('./push');
const { esDelPc } = require('./online');
const { esAdmin } = require('./admins');
const caidas = require('./caidas');
const stats = require('../../stats.json');

const CLAVE = 'd9:chat', GUARDA = 100, MUESTRA = 60, LARGO = 240, ESPERA = 3;
const VIVOS = 'd9:chat:vivos', PERFIL = 'd9:chat:perfil', VENTANA = 180000, GUARDA_DM = 100, MUESTRA_DM = 60, DIAS30 = 30 * 86400;
const DM = (a, b) => 'd9:chat:dm:' + [a, b].sort().join(':'), ULT = (u) => 'd9:chat:ult:' + u, BLOQ = (u) => 'd9:chat:bloq:' + u;
const VISITAS = 'd9:visitas:total', DIAS7 = 7 * 86400000;
const diaChile = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(Date.now());      // 2026-12-24
const esCodigo = (x) => typeof x === 'string' && /^[0-9a-f]{12}$/.test(x);
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const { codigo } = avisos;
const limpio = (s) => String(s || '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/[\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
  .replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
const base = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

async function redis(cmds) {                       // varios comandos en una sola llamada
  const { url, token } = base();
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
    const j = await r.json();
    if (!r.ok || !Array.isArray(j) || j.some((x) => x.error)) throw new Error('redis');
    return j.map((x) => x.result);
  } finally { clearTimeout(t); }
}
const avisaClaves = (u, va) => Promise.all(va.map((k) => push.clave(redis, u, k)));      // al celular o al PC, además del chat
const lee = (x) => { try { return JSON.parse(x); } catch { return null; } };
const avatar = (a) => (/^https:\/\/[a-z0-9.-]+\.steamstatic\.com\/[\w./-]+$/i.test(String(a || '')) ? a : null);
function perfil(s, u, clan) {                      // cómo se ve alguien en el chat: el nombre del ranking si juega aquí, si no el de Steam
  const sh = huella(s.sid), yo = (stats.players || []).find((p) => p.sh === sh);
  return { u, n: limpio(String((yo && yo.name) || s.n || '').replace(/\^[0-9]/g, '')).slice(0, 32) || 'Jugador de Steam', a: avatar(s.a), p: yo ? yo.id : null, c: clan ? 1 : 0 };
}
function inicioDia(t = Date.now()) {              // las 00:00 de hoy en Chile
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(t).split(':').map(Number);
  return t - ((h * 60 + m) * 60 + s) * 1000 - (t % 1000);
}
const pares = (h) => (Array.isArray(h) ? Array.from({ length: h.length >> 1 }, (_, i) => [h[2 * i], h[2 * i + 1]]) : Object.entries(h || {}));      // lo que devuelve HGETALL

module.exports = async (req, res) => {
  const { url, token } = base(), configured = !!(url && token);
  const fin = (code, obj, cache = 'private, no-store') => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams, que = q.get('chat');
      if (que === 'yo') {
        const s = readSession(req);
        return fin(200, s ? { logged: true, u: codigo(s.sid), clan: miembros().has(s.sid), llave: configured ? push.llave().publica : null } : { logged: false });
      }
      if (que === 'resumen') {
        if (!configured) return fin(200, { configured });
        const [hoy, semana, vh, vt] = await redis([['ZCOUNT', VIVOS, inicioDia(), '+inf'], ['ZCOUNT', VIVOS, Date.now() - DIAS7, '+inf'], ['GET', 'd9:visitas:' + diaChile()], ['GET', VISITAS]]);
        return fin(200, { configured, hoy: +hoy || 0, semana: +semana || 0, visitasHoy: +vh || 0, visitasTotal: +vt || 0 }, 'public, max-age=0, s-maxage=60');
      }
      if (['vivos', 'hoy', 'semana', 'dm'].includes(que)) {
        const s = readSession(req);
        if (!s) return fin(401, { error: 'Inicia sesión con Steam' });
        if (!configured) return fin(200, { configured, vivos: [], hoy: [], semana: [], mensajes: [] });
        const u = codigo(s.sid);
        if (que === 'vivos') {
          const [us] = await redis([['ZREVRANGEBYSCORE', VIVOS, '+inf', Date.now() - VENTANA, 'LIMIT', 0, 100]]);
          const l = (us || []).length ? (await redis([['HMGET', PERFIL, ...us]]))[0] : [];
          return fin(200, { configured, vivos: (l || []).map(lee).filter((x) => x && esCodigo(x.u)) });
        }
        if (que === 'hoy' || que === 'semana') {       // la misma lista de Conectados, desde las 00:00 o de los últimos 7 días; aquí se limpia lo más viejo
          const hoy0 = inicioDia(), desde = que === 'hoy' ? hoy0 : Date.now() - DIAS7, [, z] = await redis([['ZREMRANGEBYSCORE', VIVOS, '-inf', '(' + (Date.now() - DIAS7 - VENTANA)], ['ZREVRANGEBYSCORE', VIVOS, '+inf', desde, 'WITHSCORES', 'LIMIT', 0, 200]]);
          const us = pares(z), l = us.length ? (await redis([['HMGET', PERFIL, ...us.map((x) => x[0])]]))[0] : [];
          return fin(200, { configured, desde: hoy0, [que]: us.map(([, t], i) => ({ ...lee((l || [])[i]), t: +t })).filter((x) => esCodigo(x.u)) });
        }
        const el = q.get('con');
        if (!esCodigo(el) || el === u) return fin(400, { error: 'Conversación no válida' });
        const [lista, p, bloq] = await redis([['LRANGE', DM(u, el), 0, MUESTRA_DM - 1], ['HGET', PERFIL, el], ['SISMEMBER', BLOQ(u), el]]);
        return fin(200, { configured, mensajes: (lista || []).map(lee).filter(Boolean).reverse(), el: lee(p), bloqueado: !!bloq });
      }
      if (!configured) return fin(200, { configured, mensajes: [] });
      const [lista] = await redis([['LRANGE', CLAVE, 0, MUESTRA - 1]]);
      return fin(200, { configured, mensajes: (lista || []).map(lee).filter(Boolean).reverse() }, 'public, max-age=0, s-maxage=3');
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }

    if (new URL(req.url, 'http://x').searchParams.get('chat') === 'juego') {      // el PC de los servers: ¿a alguno de los que juegan le escribieron?
      if (!esDelPc(req)) return fin(403, { error: 'clave incorrecta' });
      let b; try { b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { b = null; }
      if (!configured) return fin(200, { avisos: [], reloj: null });
      const cambios = async () => { const v = b && b.revivido; if (Array.isArray(v)) await caidas.revivio(redis, v[0], v[1]); const L = (x) => (Array.isArray(x) ? x.slice(0, 4) : []); for (const p of L(b && b.arriba)) await caidas.subio(redis, p); for (const p of L(b && b.caidos)) await caidas.cayo(redis, p); };
      const [a, reloj, anotado] = await Promise.all([push.delJuego(redis, b && b.ids), b && b.reloj ? avisos.reloj(redis, avisaClaves).catch(() => 30) : null, cambios().then(() => true, () => false)]);      // si falló, que vuelva a preguntar pronto
      return fin(200, { avisos: a, reloj, anotado });      // anotado: false = la base falló con arriba o caidos, que lo mande de nuevo
    }
    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    if (c && c.visita) {                             // una visita: también cuenta a quien no entra con Steam
      if (!configured) return fin(200, { configured });
      const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const quien = crypto.createHmac('sha256', token).update('visita:' + ip).digest('hex').slice(0, 16), dia = 'd9:visitas:' + diaChile();
      const [nueva] = await redis([['SET', 'd9:visitas:freno:' + quien, '1', 'NX', 'EX', 1800]]);
      if (nueva) await redis([['INCR', VISITAS], ['INCR', dia], ['EXPIRE', dia, 3 * 86400]]);
      return fin(200, { ok: !!nueva });
    }
    const s = readSession(req);
    if (!s) return fin(401, { error: 'Inicia sesión con Steam para escribir' });
    if (!configured) return fin(503, { configured, error: 'Falta conectar la base de datos' });
    const u = codigo(s.sid), clan = miembros().has(s.sid);

    if (c && c.hola) {                               // estoy en la página: aparezco en Conectados (salvo oculto) y veo mis privados
      const yo = perfil(s, u, clan);
      let [, , h, , ...lotes] = await redis([['HSET', PERFIL, u, JSON.stringify(yo)], c.oculto ? ['ZREM', VIVOS, u] : ['ZADD', VIVOS, Date.now(), u], ['HGETALL', ULT(u)], push.aqui(u), ...avisos.pide(huella(s.sid))]);
      const va = await avisos.entrega(redis, huella(s.sid), u, lotes);
      if (va) [[h]] = await Promise.all([redis([['HGETALL', ULT(u)]]), avisaClaves(u, va)]);      // le tocaba la clave de su partido
      if (esAdmin(s)) await redis([['SADD', caidas.ADMINS, u]]);      // a quién avisarle si se cae un server
      const conv = pares(h).map(([k, v]) => ({ ...lee(v), u: k })).filter((x) => esCodigo(x.u) && x.t).sort((a, b) => b.t - a.t).slice(0, 30);
      return fin(200, { yo, conv });
    }

    if (c && c.chao) { await push.seFue(redis, u); return fin(200, { ok: true }); }
    if (c && c.avisos) return (await push.anota(redis, u, c.avisos)) ? fin(200, { avisos: true }) : fin(400, { error: 'Este navegador no entregó una dirección de avisos válida' });
    if (c && c.sinavisos) { await push.borra(redis, u, c.sinavisos); return fin(200, { avisos: false }); }

    if (c && c.probar) { const n = await push.prueba(redis, u); return n === null ? fin(429, { error: 'Espera unos segundos para probar de nuevo' }) : fin(200, { probado: n }); }

    if (c && c.bloquear !== undefined) {
      if (!esCodigo(c.bloquear) || c.bloquear === u || c.bloquear === avisos.SISTEMA) return fin(400, { error: 'No se encontró a esa persona' });
      await redis([[c.si === false ? 'SREM' : 'SADD', BLOQ(u), c.bloquear]]);
      return fin(200, { bloqueado: c.si !== false });
    }

    if (c && c.borrar !== undefined) {
      const [lista] = await redis([['LRANGE', CLAVE, 0, GUARDA - 1]]);
      const cual = (lista || []).find((x) => (lee(x) || {}).i === c.borrar);
      if (!cual) return fin(200, { borrado: String(c.borrar) });                                   // ya no está
      if (lee(cual).u !== u && !clan) return fin(403, { error: 'Solo puedes borrar tus mensajes' });
      await redis([['LREM', CLAVE, 1, cual]]);
      return fin(200, { borrado: c.borrar });
    }

    const m = limpio(c && typeof c.m === 'string' ? c.m.slice(0, 2000) : '');
    if (!m) return fin(400, { error: 'Escribe algo primero' });
    if ([...m].length > LARGO) return fin(400, { error: `Máximo ${LARGO} letras por mensaje` });
    const privado = c.para !== undefined, el = c.para;
    let otro = null;
    if (privado) {                                   // a quién: tiene que haber usado el chat y no tenerte bloqueado
      if (!esCodigo(el) || el === u) return fin(400, { error: 'No se encontró a esa persona' });
      if (el === avisos.SISTEMA) return fin(403, { error: 'Estos avisos son automáticos. Si tienes un problema, escríbele a un admin.' });
      const [p, meBloqueo, laBloquee] = await redis([['HGET', PERFIL, el], ['SISMEMBER', BLOQ(el), u], ['SISMEMBER', BLOQ(u), el]]);
      if (!p) return fin(404, { error: 'Todavía no puede recibir privados: tiene que entrar al chat con Steam' });
      if (meBloqueo) return fin(403, { error: 'Esta persona no recibe tus mensajes' });
      if (laBloquee) return fin(403, { error: 'La bloqueaste: desbloquéala para escribirle' });
      otro = lee(p) || {};
    }
    const [libre] = await redis([['SET', 'd9:chat:freno:' + u, '1', 'NX', 'EX', ESPERA]]);
    if (!libre) return fin(429, { error: 'Muy rápido: espera unos segundos' });
    const yo = perfil(s, u, clan), i = Date.now().toString(36) + crypto.randomBytes(3).toString('hex'), t = Date.now();

    if (privado) {
      const mensaje = { i, t, u, m }, k = DM(u, el), resumen = (x) => JSON.stringify({ t, de: u, m: [...m].slice(0, 70).join(''), n: x.n, a: x.a, p: x.p, c: x.c });
      await redis([['LPUSH', k, JSON.stringify(mensaje)], ['LTRIM', k, 0, GUARDA_DM - 1], ['EXPIRE', k, DIAS30],
        ['HSET', ULT(u), el, resumen(otro)], ['HSET', ULT(el), u, resumen(yo)], ['EXPIRE', ULT(u), DIAS30], ['EXPIRE', ULT(el), DIAS30],
        ['HSET', PERFIL, u, JSON.stringify(yo)]]);
      await push.avisa(redis, yo, el);
      return fin(200, { mensaje });
    }
    const mensaje = { i, t, n: yo.n, u, a: yo.a, p: yo.p, c: yo.c, m };
    await redis([['LPUSH', CLAVE, JSON.stringify(mensaje)], ['LTRIM', CLAVE, 0, GUARDA - 1], ['HSET', PERFIL, u, JSON.stringify(yo)]]);
    return fin(200, { mensaje });
  } catch { return fin(502, { configured, error: 'El chat no responde, intenta de nuevo' }); }
};
module.exports.redis = redis;      // también lo usa torneo.js, para varios comandos en una sola llamada

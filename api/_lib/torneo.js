// Inscripción real del torneo 2v2. Ruta: /api/torneo (vercel.json → api/jugar.js, para no sumar otra función: el plan tiene tope de 12).
//   GET  /api/torneo            → { ahora, abre, estado: 'antes'|'abierta'|'cerrada', cupos, sesion: {n, admin}|null, yo: inscrito|null, inscritos: [{n, sh?, t, s?, f?}] }
//   POST { accion: 'inscribir', acepta: true } · { accion: 'retirar' }                    con la sesión de Steam
//   GET  ?admin=1               → lo mismo, con id (Steam ID) de cada inscrito. Solo admins.
//   POST { accion: 'quitar', id } · { accion: 'skill', id, s } · { accion: 'cerrar' } · { accion: 'abrir' } · { accion: 'vaciar' } (solo la prueba)     solo admins
//   ?prueba=1 → una lista aparte, siempre abierta, para que los admins prueben sin tocar la real.
// Se guarda en el Redis de siempre (KV_*), en un hash por Steam ID. El Steam ID sale solo para los admins; sh solo si el jugador ya está en el ranking.
const crypto = require('crypto');
const { readSession, origin } = require('./steam');
const conocidos = new Set([...(require('../../stats.json').players || []), ...(require('../../comunidad.json').players || [])].map((p) => p.sh).filter(Boolean));

const ABRE = Date.parse('2027-01-04T00:00:00-03:00'), CUPOS = 60, MAXIMO = 200;
// Admins del torneo: la misma huella `sh` de stats.json. Nunca el Steam ID, porque el repo es público.
const ADMINS = new Set(['8fc3b30c653723c0fa39']);      // kikedread
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const esAdmin = (s) => !!s && ADMINS.has(huella(s.sid));

async function redis(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('sin base');
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json(); if (!r.ok || j.error) throw new Error('redis');
  return j.result;
}
const nombre = (s) => String(s || '').replace(/\^[0-9]/g, '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 32) || 'Jugador de Steam';

async function api(req, res) {
  const fin = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'private, no-store'); res.end(JSON.stringify(obj)); };
  const q = new URL(req.url, 'http://x').searchParams, s = readSession(req), admin = esAdmin(s);
  const prueba = q.get('prueba') === '1', verAdmin = q.get('admin') === '1';
  if ((prueba || verAdmin) && !admin) return fin(403, { error: 'Esto es solo para los administradores del torneo.' });
  const LISTA = prueba ? 'd9:torneo:prueba' : 'd9:torneo:1', CERRADA = LISTA + ':cerrada';
  const leer = async () => {
    const [plano, cerrada] = await Promise.all([redis(['HGETALL', LISTA]), redis(['GET', CERRADA])]), L = [];
    for (let i = 0; i < (plano || []).length; i += 2) { try { L.push({ id: plano[i], ...JSON.parse(plano[i + 1]) }); } catch { /* fila dañada: no se muestra */ } }
    L.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    return { L, estado: cerrada ? 'cerrada' : prueba || Date.now() >= ABRE ? 'abierta' : 'antes' };
  };
  const fila = (x) => { const sh = huella(x.id); return { n: x.n, t: x.t, ...(conocidos.has(sh) ? { sh } : {}), ...(x.s != null ? { s: x.s } : {}), ...(verAdmin ? { id: x.id, huella: sh } : {}) }; };
  const responde = async () => { const { L, estado } = await leer(), k = s ? L.findIndex((x) => x.id === s.sid) : -1;
    return fin(200, { ahora: Date.now(), abre: ABRE, estado, cupos: CUPOS, prueba, sesion: s ? { n: nombre(s.n), sh: huella(s.sid), admin } : null, yo: k < 0 ? null : k, inscritos: L.map(fila) }); };
  try {
    if (req.method === 'GET') return await responde();
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'Método no permitido.' }); }
    if (req.headers.origin !== origin(req)) return fin(403, { error: 'Origen no permitido.' });      // solo desde nuestra página
    if (!s) return fin(401, { error: 'Inicia sesión con Steam.' });
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    const accion = c && c.accion;
    if (accion === 'inscribir') {
      if (c.acepta !== true) return fin(400, { error: 'Falta aceptar las reglas.' });
      const { L, estado } = await leer();
      if (estado !== 'abierta') return fin(409, { error: estado === 'antes' ? 'Las inscripciones todavía no abren.' : 'Las inscripciones ya cerraron.' });
      if (L.length >= MAXIMO && !L.some((x) => x.id === s.sid)) return fin(409, { error: 'La lista de espera está llena.' });
      await redis(['HSETNX', LISTA, s.sid, JSON.stringify({ n: nombre(s.n), t: Date.now() })]);      // NX: inscribirse dos veces no cambia el puesto
      return await responde();
    }
    if (accion === 'retirar') {
      if ((await leer()).estado === 'cerrada') return fin(409, { error: 'Las inscripciones ya cerraron. Avísale a un admin.' });
      await redis(['HDEL', LISTA, s.sid]); return await responde();
    }
    if (!admin) return fin(403, { error: 'Acción solo para administradores.' });
    if (accion === 'cerrar') { await redis(['SET', CERRADA, '1']); return await responde(); }
    if (accion === 'abrir') { await redis(['DEL', CERRADA]); return await responde(); }
    if (accion === 'vaciar' && prueba) { await redis(['DEL', LISTA, CERRADA]); return await responde(); }
    if ((accion === 'quitar' || accion === 'skill') && /^\d{17}$/.test(String(c.id))) {
      if (accion === 'quitar') { await redis(['HDEL', LISTA, c.id]); return await responde(); }
      const v = await redis(['HGET', LISTA, c.id]); if (!v) return fin(404, { error: 'Ese jugador no está inscrito.' });
      const o = JSON.parse(v); if (c.s === null) delete o.s; else { if (!Number.isInteger(c.s) || c.s < 0 || c.s > 594) return fin(400, { error: 'El skill va de 0 a 594.' }); o.s = c.s; }
      await redis(['HSET', LISTA, c.id, JSON.stringify(o)]); return await responde();
    }
    return fin(400, { error: 'Acción desconocida.' });
  } catch { return fin(502, { error: 'No se pudo guardar o leer. Intenta de nuevo.' }); }
}
module.exports = { api, esAdmin };

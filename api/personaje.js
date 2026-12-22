// Mini personaje que eligió cada jugador para el simulador (personajes.js).
//   GET  /api/personaje                      → { configured, elegidos: { "<sh>": "<personaje>" } }
//                                        y voces: { "<sh>": "en" | "es" }, el idioma de la voz del Rastaman de quien lo puede elegir
//   POST /api/personaje { voz: "es" }        → cambia ese idioma (solo ELIGE_VOZ)
//   POST /api/personaje { personaje: "puma" } → guarda el de quien inició sesión con Steam ("" vuelve al de siempre)
// Los de TORRE se desbloquean al conquistar los 7 pisos de la Torre Δ9: se revisa en los récords (d9:torre:d) al guardar y al mostrar.
// Cada uno cambia solo el suyo: la cuenta sale de la cookie firmada, nunca de lo que manda la página.
// Se guarda por huella sh (la misma de stats.json), nunca el Steam ID.
//
// Necesita una base Redis de Upstash conectada al proyecto en Vercel (Storage → Upstash → Redis), que crea sola
// las variables KV_REST_API_URL y KV_REST_API_TOKEN. Sin ellas responde configured: false y la página avisa.
const crypto = require('crypto');
const { readSession, origin, miembros } = require('./_lib/steam');
const stats = require('../stats.json');

const PERSONAJES = ['centinela', 'minero', 'condor', 'puma', 'chatarra', 'espectro', 'medusa', 'hongo', 'bandolero', 'golem', 'buzo', 'mantis',
  'rapero', 'flaite', 'zorron', 'che', 'gordo', 'pajero', 'oficinista', 'musculoso', 'alien', 'payaso', 'therian', 'otaku', 'karateca', 'maraca', 'garoto'];
const SOLO_THC = ['rastaman', 'metalero', 'jesus'];          // exclusivos: solo para la lista DELTA9_MIEMBROS
const TORRE = ['militar', 'lagarto', 'hippie', 'punk', 'cagabundo', 'policia'];      // exclusivos: solo para quien conquistó los 7 pisos de la Torre Δ9
const T_DET = 'd9:torre:d', PISOS = 7;                      // la mejor torre de cada huella (la escribe api/jugadas.js): nunca baja, así que nadie los pierde
const conquisto = (d) => { try { return JSON.parse(d).p === PISOS; } catch { return false; } };
const ELIGE_VOZ = ['8fc3b30c653723c0fa39'];                 // huella sh (la pública de stats.json) de quien elige el idioma de la voz de su Rastaman: kikedread
const CLAVE = 'd9:personajes';
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const base = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

async function redis(cmd) {
  const { url, token } = base();
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url, { method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error('redis');
    return j.result;
  } finally { clearTimeout(t); }
}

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
      if (!configured) return fin(200, { configured, elegidos: {} });
      const plano = (await redis(['HGETALL', CLAVE])) || [], elegidos = {};
      const clan = new Set([...miembros().keys()].map(huella));      // quien sale del clan pierde el exclusivo
      const deTorre = []; for (let i = 0; i < plano.length; i += 2) if (TORRE.includes(plano[i + 1])) deTorre.push(i);
      if (deTorre.length) { const det = (await redis(['HMGET', T_DET, ...deTorre.map((i) => plano[i])])) || []; deTorre.forEach((i, k) => { if (conquisto(det[k])) elegidos[plano[i]] = plano[i + 1]; }); }
      for (let i = 0; i < plano.length; i += 2) if (PERSONAJES.includes(plano[i + 1]) || (SOLO_THC.includes(plano[i + 1]) && clan.has(plano[i]))) elegidos[plano[i]] = plano[i + 1];
      const voces = {}; for (const sh of ELIGE_VOZ) { const i = plano.indexOf('voz:' + sh); voces[sh] = i >= 0 && plano[i + 1] === 'es' ? 'es' : 'en'; }
      return fin(200, { configured, elegidos, voces }, 'public, s-maxage=20, stale-while-revalidate=60');
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    const s = readSession(req);
    if (!s) return fin(401, { error: 'inicia sesión con Steam' });
    const sh = huella(s.sid);
    if (!(stats.players || []).some((p) => p.sh === sh)) return fin(403, { error: 'todavía no tienes partidas en nuestros servidores' });
    let cuerpo; try { cuerpo = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { cuerpo = null; }
    if (cuerpo && cuerpo.voz !== undefined) {
      if (!ELIGE_VOZ.includes(sh)) return fin(403, { error: 'ese cambio no está disponible para tu cuenta' });
      if (!['en', 'es'].includes(cuerpo.voz)) return fin(400, { error: 'idioma desconocido' });
      if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
      await redis(['HSET', CLAVE, 'voz:' + sh, cuerpo.voz]);
      return fin(200, { configured, sh, voz: cuerpo.voz });
    }
    const personaje = cuerpo && cuerpo.personaje;
    if (SOLO_THC.includes(personaje)) { if (!miembros().has(s.sid)) return fin(403, { error: 'ese personaje es solo para miembros de THC' }); }
    else if (TORRE.includes(personaje)) { if (configured && !conquisto(await redis(['HGET', T_DET, sh]))) return fin(403, { error: 'ese avatar se desbloquea al conquistar los 7 pisos de la Torre Δ9' }); }
    else if (personaje !== '' && !PERSONAJES.includes(personaje)) return fin(400, { error: 'personaje desconocido' });
    if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
    await redis(personaje ? ['HSET', CLAVE, sh, personaje] : ['HDEL', CLAVE, sh]);
    return fin(200, { configured, sh, personaje: personaje || null });
  } catch { return fin(502, { configured, error: 'no se pudo guardar o leer' }); }
};

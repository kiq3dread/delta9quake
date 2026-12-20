// Canal de Twitch que agregó cada jugador a su perfil (twitch.js).
//   GET  /api/twitch                     → { configured, canales: { "<sh>": "<nick>" } }
//   POST /api/twitch { canal: "nick" }    → guarda el de quien inició sesión con Steam ("" lo quita). Acepta el nick, @nick o el enlace.
// Cada uno cambia solo el suyo: la cuenta sale de la cookie firmada, nunca de lo que manda la página.
// El nick lo escribe el jugador; no se comprueba que el canal sea suyo (eso pediría el login oficial de Twitch).
// Misma base Redis y misma huella sh que api/personaje.js. Para quitar uno a mano: HDEL d9:twitch <sh> en Upstash.
const crypto = require('crypto');
const { readSession, origin } = require('./_lib/steam');
const stats = require('../stats.json');

const CLAVE = 'd9:twitch', NICK = /^[a-z0-9][a-z0-9_]{3,24}$/i;      // reglas de Twitch: 4 a 25 letras, números o _
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const limpiar = (v) => String(v).trim().replace(/^(https?:\/\/)?((www|m)\.)?twitch\.tv\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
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
      if (!configured) return fin(200, { configured, canales: {} });
      const plano = (await redis(['HGETALL', CLAVE])) || [], canales = {};
      for (let i = 0; i < plano.length; i += 2) if (NICK.test(plano[i + 1])) canales[plano[i]] = plano[i + 1];
      return fin(200, { configured, canales }, 'public, s-maxage=20, stale-while-revalidate=60');
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    const s = readSession(req);
    if (!s) return fin(401, { error: 'inicia sesión con Steam' });
    const sh = huella(s.sid);
    let cuerpo; try { cuerpo = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { cuerpo = null; }
    if (!cuerpo || typeof cuerpo.canal !== 'string' || cuerpo.canal.length > 200) return fin(400, { error: 'falta el canal' });
    const canal = limpiar(cuerpo.canal);
    if (canal && !NICK.test(canal)) return fin(400, { error: 'ese nick no es válido en Twitch' });
    if (canal && !(stats.players || []).some((p) => p.sh === sh)) return fin(403, { error: 'todavía no tienes partidas en nuestros servidores' });
    if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
    await redis(canal ? ['HSET', CLAVE, sh, canal] : ['HDEL', CLAVE, sh]);
    return fin(200, { configured, sh, canal: canal || null });
  } catch { return fin(502, { configured, error: 'no se pudo guardar o leer' }); }
};

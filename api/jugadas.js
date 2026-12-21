// Partidas terminadas en /jugar (Simulador Δ9™ · Jugar). Solo con sesión de Steam.
//   GET  /api/jugadas  → { configured, total: {j, g, d}, mias: [...], todas: [...] }
//   POST /api/jugadas { rival: <id de stats.json>, mapa, yo, el, danoYo, danoEl, medallas, dif }
// Quién jugó sale de la cookie firmada; nunca se guarda ni se devuelve el Steam ID (solo la huella sh, y no sale de aquí).
// El resultado lo manda el navegador, así que se puede inventar: sirve de historial, no para ranking ni para stats.json.
// Redis: d9:jugar:todas (últimas 50), d9:jugar:p:<sh> (últimas 30 de cada uno), d9:jugar:t:<sh> (totales).
const crypto = require('crypto');
const { readSession, origin } = require('./_lib/steam');
const stats = require('../stats.json');

const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const limpio = (s) => String(s || '').replace(/\^[0-9]/g, '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 32);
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
const entero = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;

module.exports = async (req, res) => {
  const { url, token } = base(), configured = !!(url && token);
  const fin = (code, obj) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }
    const s = readSession(req);
    if (!s) return fin(401, { error: 'inicia sesión con Steam' });
    if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
    const sh = huella(s.sid), TODAS = 'd9:jugar:todas', MIAS = 'd9:jugar:p:' + sh, TOTAL = 'd9:jugar:t:' + sh;

    if (req.method === 'GET') {
      const [mias, todas, plano] = await redis([['LRANGE', MIAS, 0, 29], ['LRANGE', TODAS, 0, 29], ['HGETALL', TOTAL]]);
      const lee = (l) => (l || []).map((x) => { try { const { sh: de, ...p } = JSON.parse(x); return { ...p, mia: de === sh }; } catch { return null; } }).filter(Boolean);
      const total = { j: 0, g: 0, d: 0 }; for (let i = 0; i < (plano || []).length; i += 2) if (plano[i] in total) total[plano[i]] = +plano[i + 1] || 0;
      return fin(200, { configured, total, mias: lee(mias), todas: lee(todas) });
    }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    const jugadores = stats.players || [], rival = c && jugadores.find((p) => p.id === c.rival), meta = c && Math.max(c.yo, c.el);
    if (!rival || !/^[a-z0-9_-]{2,40}$/i.test(String(c.mapa)) || !entero(c.yo, 7) || !entero(c.el, 7) || c.yo === c.el || ![3, 5, 7].includes(meta)
      || !entero(c.danoYo, 20000) || !entero(c.danoEl, 20000) || !entero(c.medallas, 500) || ![0.6, 1, 1.25].includes(c.dif)) return fin(400, { error: 'partida no válida' });
    const [libre] = await redis([['SET', 'd9:jugar:freno:' + sh, 1, 'NX', 'EX', 10]]);
    if (!libre) return fin(429, { error: 'espera unos segundos' });
    const yo = jugadores.find((p) => p.sh === sh);
    const partida = JSON.stringify({ sh, n: limpio(yo ? yo.name : s.n) || 'Jugador de Steam', r: limpio(rival.name), m: String(c.mapa), y: c.yo, e: c.el, dy: c.danoYo, de: c.danoEl, md: c.medallas, dif: c.dif, f: Date.now() });
    await redis([['LPUSH', MIAS, partida], ['LTRIM', MIAS, 0, 29], ['LPUSH', TODAS, partida], ['LTRIM', TODAS, 0, 49],
      ['HINCRBY', TOTAL, 'j', 1], ['HINCRBY', TOTAL, 'g', c.yo > c.el ? 1 : 0], ['HINCRBY', TOTAL, 'd', c.danoYo]]);
    return fin(200, { configured, ok: true });
  } catch { return fin(502, { configured, error: 'no se pudo guardar o leer' }); }
};

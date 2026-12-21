// Chat del sitio (chat.js). Lo atiende api/peleas.js cuando la dirección trae ?chat=…: el plan gratis de Vercel admite
// 12 funciones por publicación y ya hay 12, por eso no tiene un archivo propio en /api.
//   GET  /api/peleas?chat=1   → { configured, mensajes: [{ i, t, n, u, a, p, c, m }] }   los últimos 60, del más viejo al más nuevo
//   GET  /api/peleas?chat=yo  → { logged, u, clan }                                     quién está mirando
//   POST /api/peleas?chat=1 { m: "texto" }     → { mensaje }     escribe (con sesión de Steam)
//   POST /api/peleas?chat=1 { borrar: "<i>" }  → { borrado }     cada uno borra lo suyo; los del clan, cualquiera
// Leer es público, para que la respuesta quede en la caché de Vercel y no gaste la base; escribir pide sesión.
// Quién escribe sale de la cookie firmada, nunca de lo que manda la página. El Steam ID no se guarda ni se devuelve:
// u es un código propio del chat (no es la huella sh ni sirve para sacar el Steam ID) y p es el perfil en stats.json.
const crypto = require('crypto');
const { readSession, origin, miembros } = require('./steam');
const stats = require('../../stats.json');

const CLAVE = 'd9:chat', GUARDA = 100, MUESTRA = 60, LARGO = 240, ESPERA = 3;
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const codigo = (sid) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update('chat:' + sid).digest('hex').slice(0, 12);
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
const lee = (x) => { try { return JSON.parse(x); } catch { return null; } };
const avatar = (a) => (/^https:\/\/[a-z0-9.-]+\.steamstatic\.com\/[\w./-]+$/i.test(String(a || '')) ? a : null);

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
      if (new URL(req.url, 'http://x').searchParams.get('chat') === 'yo') {
        const s = readSession(req);
        return fin(200, s ? { logged: true, u: codigo(s.sid), clan: miembros().has(s.sid) } : { logged: false });
      }
      if (!configured) return fin(200, { configured, mensajes: [] });
      const [lista] = await redis([['LRANGE', CLAVE, 0, MUESTRA - 1]]);
      return fin(200, { configured, mensajes: (lista || []).map(lee).filter(Boolean).reverse() }, 'public, max-age=0, s-maxage=3');
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    const s = readSession(req);
    if (!s) return fin(401, { error: 'Inicia sesión con Steam para escribir' });
    if (!configured) return fin(503, { configured, error: 'Falta conectar la base de datos' });
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    const u = codigo(s.sid), clan = miembros().has(s.sid);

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
    const [libre] = await redis([['SET', 'd9:chat:freno:' + u, '1', 'NX', 'EX', ESPERA]]);
    if (!libre) return fin(429, { error: 'Muy rápido: espera unos segundos' });
    const sh = huella(s.sid), yo = (stats.players || []).find((p) => p.sh === sh);
    const mensaje = {
      i: Date.now().toString(36) + crypto.randomBytes(3).toString('hex'), t: Date.now(),
      n: limpio(String((yo && yo.name) || s.n || '').replace(/\^[0-9]/g, '')).slice(0, 32) || 'Jugador de Steam',
      u, a: avatar(s.a), p: yo ? yo.id : null, c: clan ? 1 : 0, m,
    };
    await redis([['LPUSH', CLAVE, JSON.stringify(mensaje)], ['LTRIM', CLAVE, 0, GUARDA - 1]]);
    return fin(200, { mensaje });
  } catch { return fin(502, { configured, error: 'El chat no responde, intenta de nuevo' }); }
};

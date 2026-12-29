// Jugar online (online.js + servidor_online.py en el PC del clan). Dos cosas, en funciones que ya existen (el plan gratis de Vercel tiene tope de 12):
//
// api/servers.js?online=1
//   GET  → { url }: dónde está ahora el servidor online (un túnel de Cloudflare: la dirección cambia cuando se reinicia el PC). null si está apagado.
//   POST { url } con el encabezado X-D9-Clave → la guarda 10 minutos (el PC la vuelve a mandar cada 4). La clave vive solo en el PC
//        (C:\Delta9_prueba\online\clave_online.txt); aquí está su sha256, que no sirve para sacarla.
//
// api/steam/me
//   GET  ?online=1     → { ficha }: con la sesión de Steam, una ficha de un solo uso (2 minutos) para entrar al servidor online.
//   POST { ficha }     → { sh, nombre }: el servidor online la canjea para saber quién es. Nunca sale el Steam ID, solo la huella sh.
const crypto = require('crypto');

const HUELLA_CLAVE = 'de2bca980a6474cd609293ad9853b785e652a4114a4636ffef2df27a68dff314';
const URL_K = 'd9:online:url', FICHA = (f) => 'd9:online:f:' + f;
const TUNEL = /^https:\/\/[a-z0-9-]{3,80}\.trycloudflare\.com$/;

async function redis(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('sin base');
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url, { method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error('redis');
    return j.result;
  } finally { clearTimeout(t); }
}
const cuerpo = (req) => { try { return typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}; } catch { return {}; } };
const fin = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'private, no-store'); res.end(JSON.stringify(obj)); };

// ¿Lo pide el PC de los servers? También lo usa el aviso dentro de Quake (push.js)
const esDelPc = (req) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(req.headers['x-d9-clave'] || '')).digest(), Buffer.from(HUELLA_CLAVE, 'hex'));

async function direccion(req, res) {
  try {
    if (req.method === 'GET') return fin(res, 200, { url: (await redis(['GET', URL_K])) || null });
    if (req.method !== 'POST') return fin(res, 405, { error: 'método no permitido' });
    if (!esDelPc(req)) return fin(res, 403, { error: 'clave incorrecta' });
    const url = String(cuerpo(req).url || '');
    if (!TUNEL.test(url)) return fin(res, 400, { error: 'dirección no válida' });
    await redis(['SET', URL_K, url, 'EX', 600]);
    return fin(res, 200, { ok: true });
  } catch { return fin(res, 502, { error: 'no se pudo guardar o leer' }); }
}

async function ficha(req, res, s, sh) {          // s: la sesión (readSession) o null
  try {
    if (req.method === 'GET') {
      if (!s) return fin(res, 401, { error: 'inicia sesión con Steam' });
      const f = crypto.randomBytes(24).toString('base64url');
      await redis(['SET', FICHA(f), JSON.stringify({ sh, nombre: String(s.n || 'Jugador de Steam').slice(0, 40) }), 'EX', 120]);
      return fin(res, 200, { ficha: f });
    }
    if (req.method !== 'POST') return fin(res, 405, { error: 'método no permitido' });
    const f = String(cuerpo(req).ficha || '');
    if (!/^[A-Za-z0-9_-]{20,60}$/.test(f)) return fin(res, 400, { error: 'ficha no válida' });
    const v = await redis(['GETDEL', FICHA(f)]);
    return v ? fin(res, 200, JSON.parse(v)) : fin(res, 404, { error: 'ficha vencida o ya usada' });
  } catch { return fin(res, 502, { error: 'no se pudo guardar o leer' }); }
}

module.exports = { direccion, ficha, esDelPc };

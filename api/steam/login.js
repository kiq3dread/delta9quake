// GET /api/steam/login?next=/stats.html%23miembros → redirige a Steam para iniciar sesión.
// Si ya hay una sesión vigente vuelve directo a next, sin pasar por Steam (para cambiar de cuenta está "Cerrar sesión").
const { origin, readSession } = require('../_lib/steam');

const safeNext = (n) => (typeof n === 'string' && /^\/(?!\/)[\w\-./#?=&%]*$/.test(n) ? n : '/stats.html#miembros');

module.exports = (req, res) => {
  if (!process.env.SESSION_SECRET) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end('<meta charset="utf-8"><p style="font-family:sans-serif">El login con Steam todavía no está configurado (falta SESSION_SECRET en Vercel). <a href="/stats.html">Volver</a></p>');
  }
  const o = origin(req);
  const next = safeNext(new URL(req.url, 'http://x').searchParams.get('next'));
  if (readSession(req)) { res.statusCode = 302; res.setHeader('Location', next); res.setHeader('Cache-Control', 'no-store'); return res.end(); }
  const params = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': `${o}/api/steam/callback?next=${encodeURIComponent(next)}`,
    'openid.realm': o,
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });
  res.statusCode = 302;
  res.setHeader('Location', `https://steamcommunity.com/openid/login?${params}`);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
};
module.exports.safeNext = safeNext;

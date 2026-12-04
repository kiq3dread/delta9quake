// GET /api/steam/callback → Steam vuelve aquí. Se verifica la firma con Steam y se crea la cookie de sesión.
const { origin, makeCookie, summaries } = require('../_lib/steam');
const { safeNext } = require('./login');

const fail = (res, msg) => {
  res.statusCode = 400;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(`<meta charset="utf-8"><p style="font-family:sans-serif">No se pudo iniciar sesión con Steam: ${msg}. <a href="/api/steam/login">Intentar de nuevo</a> · <a href="/stats.html">Volver</a></p>`);
};

module.exports = async (req, res) => {
  if (!process.env.SESSION_SECRET) return fail(res, 'login no configurado');
  const q = Object.fromEntries(new URL(req.url, 'http://x').searchParams);   // claves con punto (openid.*) tal cual
  if (q['openid.mode'] !== 'id_res') return fail(res, 'Steam canceló o no respondió');
  const o = origin(req);
  if (!String(q['openid.return_to'] || '').startsWith(`${o}/api/steam/callback`)) return fail(res, 'dirección de retorno inválida');
  if (q['openid.op_endpoint'] !== 'https://steamcommunity.com/openid/login') return fail(res, 'proveedor inválido');
  const m = /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(String(q['openid.claimed_id'] || ''));
  if (!m) return fail(res, 'cuenta inválida');

  // Confirmar con Steam que la respuesta es auténtica
  const body = new URLSearchParams();
  Object.keys(q).filter((k) => k.startsWith('openid.')).forEach((k) => body.set(k, String(q[k])));
  body.set('openid.mode', 'check_authentication');
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch('https://steamcommunity.com/openid/login', {
      method: 'POST', body, signal: ctrl.signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    clearTimeout(t);
    if (!/is_valid\s*:\s*true/.test(await r.text())) return fail(res, 'Steam no validó la sesión');
  } catch { return fail(res, 'Steam no respondió a tiempo'); }

  const sid = m[1];
  const prof = (await summaries([sid]))[sid] || {};
  res.setHeader('Set-Cookie', makeCookie({ sid, n: prof.name || null, a: prof.avatar || null, exp: Date.now() + 30 * 864e5 }));
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = 302;
  res.setHeader('Location', safeNext(q.next));
  res.end();
};

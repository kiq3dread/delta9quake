// Utilidades compartidas del login con Steam (OpenID 2.0).
// Los archivos con "_" al inicio dentro de /api no se publican como rutas en Vercel.
//
// Variables de entorno (Vercel → Project → Settings → Environment Variables). NUNCA en el repo, que es público:
//   SESSION_SECRET   texto largo al azar para firmar la cookie de sesión (obligatoria)
//   DELTA9_MIEMBROS  Steam ID64 de los integrantes, separados por coma. Opcional ":nombre" (nombre en stats.json)
//                    ej.: 76561198000000001:kikedread I&I,76561198000000002:yisus
//   STEAM_API_KEY    clave de https://steamcommunity.com/dev/apikey (nombre y avatar de Steam). Opcional.
const crypto = require('crypto');

const COOKIE = 'd9s';
const MAX_AGE = 60 * 60 * 24 * 30;   // 30 días

const origin = (req) => {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'delta9quake.com').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return `${proto}://${host}`;
};

const cleanName = (s) => String(s || '').replace(/\^[0-9]/g, '').trim().toLowerCase();

// "id:nombre,id2:nombre2" -> Map(id -> nombre|null)
function miembros() {
  const m = new Map();
  String(process.env.DELTA9_MIEMBROS || '').split(/[,\n;]/).forEach((x) => {
    const i = x.indexOf(':');
    const id = (i < 0 ? x : x.slice(0, i)).trim();
    const name = i < 0 ? '' : x.slice(i + 1).trim();
    if (/^\d{17}$/.test(id)) m.set(id, name || null);
  });
  return m;
}

const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update(data).digest('base64url');

function makeCookie(payload) {
  const data = b64(JSON.stringify(payload));
  return `${COOKIE}=${data}.${sign(data)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}
const clearCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

function readSession(req) {
  if (!process.env.SESSION_SECRET) return null;
  const raw = String(req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const [data, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!data || !sig) return null;
  const good = Buffer.from(sign(data)), got = Buffer.from(sig);
  if (good.length !== got.length || !crypto.timingSafeEqual(good, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (!p.sid || !p.exp || p.exp < Date.now()) return null;
    return p;
  } catch { return null; }
}

// Nombre y avatar de Steam (necesita STEAM_API_KEY). ids: array de Steam ID64
async function summaries(ids) {
  const key = process.env.STEAM_API_KEY;
  if (!key || !ids.length) return {};
  const out = {};
  for (let i = 0; i < ids.length; i += 100) {
    const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(key)}&steamids=${ids.slice(i, i + 100).join(',')}`;
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
      const r = await fetch(url, { signal: ctrl.signal }); clearTimeout(t);
      const j = await r.json();
      (j?.response?.players || []).forEach((p) => { out[p.steamid] = { name: p.personaname, avatar: p.avatarfull || p.avatarmedium || p.avatar, url: p.profileurl }; });
    } catch { /* sin datos de Steam: se muestra el logo */ }
  }
  return out;
}

module.exports = { COOKIE, MAX_AGE, origin, cleanName, miembros, makeCookie, clearCookie, readSession, summaries };

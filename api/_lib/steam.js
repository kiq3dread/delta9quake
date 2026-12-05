// Utilidades compartidas del login con Steam (OpenID 2.0).
// Los archivos con "_" al inicio dentro de /api no se publican como rutas en Vercel.
//
// Variables de entorno (Vercel → Project → Settings → Environment Variables). NUNCA en el repo, que es público:
//   SESSION_SECRET   texto largo al azar para firmar la cookie de sesión (obligatoria)
//   DELTA9_MIEMBROS  Steam ID64 de los integrantes, separados por coma. Opcional ":nombre" (nombre en stats.json)
//                    ej.: 76561198000000001:kikedread I&I,76561198000000002:yisus
//   STEAM_API_KEY    clave de https://steamcommunity.com/dev/apikey. Opcional: sin ella el nombre y avatar se leen del perfil público.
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

// Nombre y avatar de Steam. Con STEAM_API_KEY usa la API oficial (rápida, hasta 100 por llamada);
// sin clave, o para los que falten, lee el perfil público en XML (steamcommunity.com/profiles/<id>/?xml=1).
const xmlTag = (x, t) => { const m = new RegExp(`<${t}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${t}>`).exec(x); return m ? m[1].trim() : null; };
async function getJSON(url, ms = 5000) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try { const r = await fetch(url, { signal: ctrl.signal }); return await r.json(); } finally { clearTimeout(t); }
}
async function getText(url, ms = 5000) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try { const r = await fetch(url, { signal: ctrl.signal, headers: { 'Accept-Language': 'es' } }); return await r.text(); } finally { clearTimeout(t); }
}
async function summaries(ids) {
  const out = {};
  if (!ids.length) return out;
  const key = process.env.STEAM_API_KEY;
  if (key) {
    for (let i = 0; i < ids.length; i += 100) {
      try {
        const j = await getJSON(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(key)}&steamids=${ids.slice(i, i + 100).join(',')}`);
        (j?.response?.players || []).forEach((p) => { out[p.steamid] = { name: p.personaname, avatar: p.avatarfull || p.avatarmedium || p.avatar, url: p.profileurl }; });
      } catch { /* se intenta con el perfil público */ }
    }
  }
  const faltan = ids.filter((id) => !out[id]).slice(0, 40);
  await Promise.all(faltan.map(async (id) => {
    try {
      const x = await getText(`https://steamcommunity.com/profiles/${id}/?xml=1`);
      const name = xmlTag(x, 'steamID'), avatar = xmlTag(x, 'avatarFull') || xmlTag(x, 'avatarMedium');
      if (name || avatar) out[id] = { name, avatar: avatar && avatar.startsWith('https://') ? avatar : null, url: `https://steamcommunity.com/profiles/${id}` };
    } catch { /* sin datos: se muestra el logo de Steam */ }
  }));
  return out;
}

module.exports = { COOKIE, MAX_AGE, origin, cleanName, miembros, makeCookie, clearCookie, readSession, summaries };

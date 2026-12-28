// GET /api/steam/me → quién inició sesión. No devuelve el Steam ID.
// GET ?online=1 y POST { ficha }: la entrada al juego online (api/_lib/online.js).
// { configured, logged, name, avatar, member, player, sh }   player = nombre en stats.json (si está en DELTA9_MIEMBROS)
// sh = sha256("delta9:" + Steam ID) recortado: la página busca el jugador con el mismo players[].sh (lo agrega avatares.py).
const { readSession, miembros, summaries } = require('../_lib/steam');
const { ficha } = require('../_lib/online');
const { huella, esAdmin } = require('../_lib/admins');

module.exports = async (req, res) => {
  const online = new URL(req.url, 'http://x').searchParams.has('online');      // jugar online: ficha de entrada (ver api/_lib/online.js)
  if (online || req.method === 'POST') { const s = readSession(req); return ficha(req, res, s, s && huella(s.sid)); }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  const configured = !!process.env.SESSION_SECRET;
  const s = readSession(req);
  if (!s) return res.end(JSON.stringify({ configured, logged: false }));
  const lista = miembros();
  if (!s.n || !s.a) { const p = (await summaries([s.sid]))[s.sid]; if (p) { s.n = s.n || p.name; s.a = s.a || p.avatar; } }   // sesiones creadas sin nombre ni avatar
  res.end(JSON.stringify({
    configured, logged: true,
    name: s.n || 'Jugador de Steam', avatar: s.a || null,
    member: lista.has(s.sid),               // se revisa en cada visita: sacar a alguien de la lista le quita el acceso
    player: lista.get(s.sid) || null,
    sh: huella(s.sid),
    ...(esAdmin(s) ? { torneo: true } : {}),      // admin del torneo: el menú le muestra la administración
  }));
};

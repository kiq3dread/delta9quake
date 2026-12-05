// GET /api/steam/me → quién inició sesión. No devuelve el Steam ID.
// { configured, logged, name, avatar, member, player }   player = nombre en stats.json (si está en DELTA9_MIEMBROS)
const { readSession, miembros, summaries } = require('../_lib/steam');

module.exports = async (req, res) => {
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
  }));
};

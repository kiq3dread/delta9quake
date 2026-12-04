// GET /api/steam/me → quién inició sesión. No devuelve el Steam ID.
// { configured, logged, name, avatar, member, player }   player = nombre en stats.json (si está en DELTA9_MIEMBROS)
const { readSession, miembros } = require('../_lib/steam');

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  const configured = !!process.env.SESSION_SECRET;
  const s = readSession(req);
  if (!s) return res.end(JSON.stringify({ configured, logged: false }));
  const lista = miembros();
  res.end(JSON.stringify({
    configured, logged: true,
    name: s.n || 'Jugador de Steam', avatar: s.a || null,
    member: lista.has(s.sid),               // se revisa en cada visita: sacar a alguien de la lista le quita el acceso
    player: lista.get(s.sid) || null,
  }));
};

// GET /api/steam/avatars → avatares de Steam de los miembros con nombre en DELTA9_MIEMBROS.
// Responde { avatars: { "<nombre limpio en minúsculas>": "https://avatars.steamstatic.com/..." } } sin Steam ID.
// Los avatares del resto de jugadores llegan en stats.json (players[].avatar), ver DATOS.md.
const { miembros, summaries, cleanName } = require('../_lib/steam');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  const lista = [...miembros()].filter(([, name]) => name);
  const info = await summaries(lista.map(([id]) => id));
  const avatars = {};
  lista.forEach(([id, name]) => { if (info[id]?.avatar && !/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb/.test(info[id].avatar)) avatars[cleanName(name)] = info[id].avatar; });
  res.end(JSON.stringify({ avatars }));
};

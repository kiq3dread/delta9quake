// GET /api/qc-avatars → avatares de Steam de los jugadores registrados en QuakeClub (quakeclub.com).
// QuakeClub publica sus rankings (CA, Duel, CTF) con el Steam ID y el avatar de cada jugador. Se cruzan por
// nombre (sin códigos de color, en minúsculas) con los jugadores de stats.json en la página.
// Responde { avatars: { "<nombre limpio>": "https://avatars.steamstatic.com/..." } } SIN Steam ID (el repo y la web son públicos).
// Si el avatar de QuakeClub es una foto subida a QuakeClub, se pide el de Steam con ese Steam ID.
const { summaries, cleanName } = require('./_lib/steam');

const QC = 'https://quakeclub.com';
const MODOS = ['ca', 'duel', 'ctf', 'tdm', 'ffa'];

async function getJSON(url, ms = 6000) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'delta9quake.com (avatares)', Accept: 'application/json' } });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const jugadores = new Map();   // nombre limpio -> { sid, av }
  await Promise.all(MODOS.map(async (g) => {
    for (let off = 0; off < 1000; off += 100) {
      const j = await getJSON(`${QC}/api/rankings?gameType=${g}&perPage=100&offset=${off}`);
      const L = j?.rankings || [];
      L.forEach((r) => {
        const n = cleanName(r.username);
        if (n && /^\d{17}$/.test(String(r.steamId || '')) && !jugadores.has(n)) jugadores.set(n, { sid: String(r.steamId), av: r.avatar || '' });
      });
      if (L.length < 100) break;
    }
  }));
  const avatars = {};
  const faltan = [];
  jugadores.forEach((x, n) => {
    if (/^https:\/\/avatars[\w.-]*\.steamstatic\.com\//.test(x.av)) avatars[n] = x.av;
    else faltan.push([n, x.sid]);
  });
  const info = await summaries(faltan.map(([, sid]) => sid));
  faltan.forEach(([n, sid]) => { if (info[sid]?.avatar) avatars[n] = info[sid].avatar; });
  const ok = jugadores.size > 0;
  res.setHeader('Cache-Control', ok ? 'public, s-maxage=21600, stale-while-revalidate=86400' : 'public, s-maxage=300');
  res.end(JSON.stringify({ avatars, total: Object.keys(avatars).length }));
};

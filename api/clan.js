// GET /api/clan → plantilla oficial del clan en QuakeClub, para que la pestaña Miembros muestre
// a los integrantes nuevos sin esperar a que armar_web.py (PC del clan) los agregue a stats.json.
// Responde { members: [{ name, role, elo, rank, avatar }] } — nunca el Steam ID (el repo y la web son públicos).
const CLAN = 'delta_9_tetrahidrocannabinol_2t3h1c_9';
const ROL = { FOUNDER: 'Fundador', LEADER: 'Líder', ADMIN: 'Admin', MEMBER: 'Miembro' };

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(`https://quakeclub.com/api/clans/slug/${CLAN}?gameType=ca`, { signal: ctrl.signal, headers: { 'User-Agent': 'delta9quake.com' } });
    clearTimeout(t);
    if (!r.ok) throw new Error('QuakeClub respondió ' + r.status);
    const d = await r.json();
    const lista = (d.clan || d).members || [];
    const members = lista.map((m) => {
      const p = m.player || m.Player || {};
      const av = String(p.avatar || '');
      return {
        name: p.username || '',
        role: ROL[m.role] || 'Miembro',
        elo: p.PlayerRating?.[0]?.rating ?? null,
        rank: p.ranking?.rank ?? null,
        avatar: /^https:\/\/avatars\.steamstatic\.com\//.test(av) ? av : null,
      };
    }).filter((m) => m.name);
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');
    res.end(JSON.stringify({ members }));
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ members: [], error: 'No se pudo leer QuakeClub' }));
  }
};

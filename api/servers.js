// Vercel Serverless Function: estado en vivo de los servidores Δ9-THC.
// Consulta el listado público de ql.syncore.org y devuelve solo nuestros servidores.
// Para agregar/quitar servidores, edita la lista SERVERS.
// La IP del PC del clan es dinámica: si no aparece la dirección exacta, se busca el mismo
// puerto con NAME_TAG en el nombre del servidor (y el botón Entrar usa la dirección encontrada).

const SERVERS = [
  { address: '181.43.46.10:27962', label: 'Multi-Mod', main: true },
  { address: '181.43.46.10:27960', label: 'Rocket Arena 3 · Público' },
  { address: '181.43.46.10:27961', label: 'Bot Training' },
];

const NAME_TAG = /delta9quake\.com/i;
const CLAN_TAG = /Δ9|∆9|THC|delta\s*9/i;
const clean = (s) => String(s || '').replace(/\^\d/g, '').replace(/[░█]/g, '').trim();

module.exports = async (req, res) => {
  const wanted = new Set(SERVERS.map((s) => s.address));
  let found = new Map();
  let error = null;

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch('https://ql.syncore.org/api/servers', { signal: ctrl.signal, headers: { 'User-Agent': 'delta9quake.com' } });
    clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const list = j.servers || j;
    for (const s of list) if (wanted.has(s.address)) found.set(s.address, s);
    // respaldo si cambió la IP: mismo puerto y nuestro nombre
    for (const cfg of SERVERS) {
      if (found.has(cfg.address)) continue;
      const port = cfg.address.split(':')[1];
      const alt = list.find((s) => String(s.address).endsWith(':' + port) && NAME_TAG.test(clean(s.info && s.info.serverName)));
      if (alt) found.set(cfg.address, alt);
    }
  } catch (e) {
    error = String(e.message || e);
  }

  const servers = SERVERS.map((cfg) => {
    const s = found.get(cfg.address);
    const info = (s && s.info) || {};
    const players = ((s && s.players) || [])
      .map((p) => ({ name: clean(p.name), score: p.score ?? 0, time: p.totalConnected || null, member: CLAN_TAG.test(clean(p.name)) }))
      .filter((p) => p.name);
    const addr = (s && s.address) || cfg.address;
    return {
      address: addr,
      label: cfg.label,
      main: !!cfg.main,
      online: !!s,
      name: clean(info.serverName) || cfg.label,
      map: info.map || null,
      mode: info.gameTypeShort || null,
      players: s ? Math.max(0, (info.players || 0) - (info.bots || 0)) : 0,
      bots: info.bots || 0,
      maxPlayers: info.maxPlayers || null,
      list: players,
      connect: 'steam://connect/' + addr,
    };
  });

  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).json({ updated: new Date().toISOString(), source: 'ql.syncore.org', error, servers });
};

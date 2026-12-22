// Partidas terminadas en /jugar (Simulador Δ9™ · Jugar). Solo con sesión de Steam.
//   GET  /api/jugadas  → { configured, total: {j, g, d}, mias: [...], todas: [...] }
//   GET  /api/jugadas?rep=<i> → { rep }: la grabación de una partida (JSON comprimido con gzip, en base64)
//   POST /api/jugadas { rival: <id de stats.json>, mapa, yo, el, danoYo, danoEl, medallas, dif, det, rep }
//   POST /api/jugadas { pvp: { sala, mapa, rota, sc: [rojo, azul], gana, tabla: [{n, eq, k, m, dmg, rw, rl, g}] } } → una partida PvP de las salas online (online.js).
//     La manda cada navegador que jugó: la misma tabla da el mismo id y se guarda una vez (d9:pvp:todas, últimas 50; d9:pvp:p:<sh>, las de cada uno).
//     det (opcional): { s: segundos, r: [[ganó quien juega 0/1, segundos, vida y armor con que quedó el ganador, daño, daño del rival]], w: {yo, el: {arma: [tiros, aciertos, daño]}}, m: {yo, el: {medalla: veces}} }
//     rep (opcional): la grabación; lleva posiciones y tiros dentro del juego, nada de la cuenta
// Quién jugó sale de la cookie firmada; nunca se guarda ni se devuelve el Steam ID (solo la huella sh, y no sale de aquí).
// El resultado lo manda el navegador, así que se puede inventar: sirve de historial, no para ranking ni para stats.json.
// Redis: d9:jugar:todas (últimas 50), d9:jugar:p:<sh> (últimas 30 de cada uno), d9:jugar:t:<sh> (totales),
// d9:jugar:r:<i> (grabación, 90 días) y d9:jugar:reps (las grabaciones que se guardan: las últimas 100).
const crypto = require('crypto');
const zlib = require('zlib');
const { readSession, origin } = require('./_lib/steam');
const stats = require('../stats.json');

const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const limpio = (s) => String(s || '').replace(/\^[0-9]/g, '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 32);
const base = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

async function redis(cmds) {                       // varios comandos en una sola llamada
  const { url, token } = base();
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
    const j = await r.json();
    if (!r.ok || !Array.isArray(j) || j.some((x) => x.error)) throw new Error('redis');
    return j.map((x) => x.result);
  } finally { clearTimeout(t); }
}
const entero = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const ARMAS = ['g', 'mg', 'sg', 'gl', 'rl', 'lg', 'rg', 'pg', 'hmg'], MEDALLAS = ['IMPRESSIVE', 'MIDAIR', 'COMBOKILL', 'HUMILIATION', 'PERFECT', 'REVENGE', 'RAMPAGE', 'HOLYSHIT'];
const REPS = 'd9:jugar:reps', N_REPS = 100, repDe = (i) => 'd9:jugar:r:' + i;
function detalle(d, c) {                           // solo números y nombres conocidos; si algo no calza, la partida se guarda sin detalle
  if (!d || typeof d !== 'object' || !entero(d.s, 3600) || !Array.isArray(d.r) || d.r.length !== c.yo + c.el) return null;
  if (!d.r.every((r) => Array.isArray(r) && r.length === 6 && entero(r[0], 1) && entero(r[1], 200) && entero(r[2], 200) && entero(r[3], 100) && entero(r[4], 5000) && entero(r[5], 5000))) return null;
  if (d.r.filter((r) => r[0]).length !== c.yo) return null;
  const x = { s: d.s, r: d.r, w: { yo: {}, el: {} }, m: { yo: {}, el: {} } };
  for (const q of ['yo', 'el']) {
    const w = (d.w || {})[q] || {}, m = (d.m || {})[q] || {};
    for (const k of ARMAS) { const v = w[k]; if (Array.isArray(v) && v.length === 3 && v[0] && v.every((n) => entero(n, 50000)) && v[1] <= v[0]) x.w[q][k] = v; }
    for (const k of MEDALLAS) if (entero(m[k], 500) && m[k]) x.m[q][k] = m[k];
  }
  return x;
}
function pvpLimpia(c) {                           // solo números, nombres limpios y equipos conocidos
  if (!c || typeof c !== 'object' || !Array.isArray(c.tabla) || c.tabla.length < 2 || c.tabla.length > 8) return null;
  const EQ = ['rojo', 'azul', 'cola'], t = c.tabla.map((p) => p && typeof p === 'object' && EQ.includes(p.eq) && [p.k, p.m, p.dmg, p.rw, p.rl].every((v) => entero(v, 100000)) && (p.g === 0 || p.g === 1)
    ? { n: limpio(p.n) || 'Jugador', eq: p.eq, k: p.k, m: p.m, dmg: p.dmg, rw: p.rw, rl: p.rl, g: p.g } : null);
  if (t.some((x) => !x) || !Array.isArray(c.sc) || c.sc.length !== 2 || !c.sc.every((v) => entero(v, 100))) return null;
  const rota = entero(c.rota, 7200) ? c.rota : 0, gana = ['rojo', 'azul'].includes(c.gana) ? c.gana : '';
  if (rota ? t.filter((x) => x.g).length !== 1 : !gana) return null;
  return { sala: limpio(c.sala).slice(0, 40), m: /^[a-z0-9_.-]{1,40}$/i.test(String(c.mapa)) ? String(c.mapa) : '', rota, sc: [c.sc[0], c.sc[1]], gana, t };
}
function grabacion(b) {                            // que sea de verdad una grabación y no otra cosa ni algo que al abrirse sea enorme
  if (typeof b !== 'string' || b.length > 600000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b)) return null;
  try { const j = JSON.parse(zlib.gunzipSync(Buffer.from(b, 'base64'), { maxOutputLength: 6e6 }).toString('utf8')); return j && j.v === 1 && Array.isArray(j.r) && j.r.length <= 13 ? b : null; } catch { return null; }
}

module.exports = async (req, res) => {
  const { url, token } = base(), configured = !!(url && token);
  const fin = (code, obj) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }
    const s = readSession(req);
    if (!s) return fin(401, { error: 'inicia sesión con Steam' });
    if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
    const sh = huella(s.sid), TODAS = 'd9:jugar:todas', MIAS = 'd9:jugar:p:' + sh, TOTAL = 'd9:jugar:t:' + sh;

    if (req.method === 'GET') {
      const pide = new URL(req.url, 'http://x').searchParams.get('rep');
      if (pide !== null) {
        if (!/^[a-f0-9]{16}$/.test(pide)) return fin(400, { error: 'partida no válida' });
        const [rep] = await redis([['GET', repDe(pide)]]);
        return rep ? fin(200, { rep }) : fin(404, { error: 'esa grabación ya no está' });
      }
      const [mias, todas, plano, reps, pvp, pvpMias] = await redis([['LRANGE', MIAS, 0, 29], ['LRANGE', TODAS, 0, 29], ['HGETALL', TOTAL], ['LRANGE', REPS, 0, N_REPS - 1], ['LRANGE', 'd9:pvp:todas', 0, 29], ['LRANGE', 'd9:pvp:p:' + sh, 0, 49]]);
      const hay = new Set(reps || []), lee = (l) => (l || []).map((x) => { try { const { sh: de, ...p } = JSON.parse(x); return { ...p, mia: de === sh, ver: hay.has(p.i) }; } catch { return null; } }).filter(Boolean);
      const total = { j: 0, g: 0, d: 0 }; for (let i = 0; i < (plano || []).length; i += 2) if (plano[i] in total) total[plano[i]] = +plano[i + 1] || 0;
      const yoPvp = new Set(pvpMias || []), lpvp = (pvp || []).map((x) => { try { const p = JSON.parse(x); return { ...p, mia: yoPvp.has(p.i) }; } catch { return null; } }).filter(Boolean);
      return fin(200, { configured, total, mias: lee(mias), todas: lee(todas), pvp: lpvp });
    }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    if (c && c.pvp) {
      const p = pvpLimpia(c.pvp); if (!p) return fin(400, { error: 'partida no válida' });
      const i = crypto.createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0, 16), MIAS_PVP = 'd9:pvp:p:' + sh;
      const [nueva] = await redis([['SET', 'd9:pvp:x:' + i, 1, 'NX', 'EX', 86400]]);
      const cmds = [['LREM', MIAS_PVP, 0, i], ['LPUSH', MIAS_PVP, i], ['LTRIM', MIAS_PVP, 0, 49]];
      if (nueva) cmds.push(['LPUSH', 'd9:pvp:todas', JSON.stringify({ i, f: Date.now(), ...p })], ['LTRIM', 'd9:pvp:todas', 0, 49]);
      await redis(cmds); return fin(200, { configured, ok: true, i });
    }
    const jugadores = stats.players || [], rival = c && jugadores.find((p) => p.id === c.rival), meta = c && Math.max(c.yo, c.el);
    if (!rival || !/^[a-z0-9_-]{2,40}$/i.test(String(c.mapa)) || !entero(c.yo, 7) || !entero(c.el, 7) || c.yo === c.el || ![3, 5, 7].includes(meta)
      || !entero(c.danoYo, 20000) || !entero(c.danoEl, 20000) || !entero(c.medallas, 500) || ![0.6, 1, 1.25].includes(c.dif)) return fin(400, { error: 'partida no válida' });
    const [libre] = await redis([['SET', 'd9:jugar:freno:' + sh, 1, 'NX', 'EX', 10]]);
    if (!libre) return fin(429, { error: 'espera unos segundos' });
    const yo = jugadores.find((p) => p.sh === sh);
    const i = crypto.randomBytes(8).toString('hex'), x = detalle(c.det, c), rep = grabacion(c.rep);
    const partida = JSON.stringify({ i, sh, pi: yo ? yo.id : null, ri: rival.id, n: limpio(yo ? yo.name : s.n) || 'Jugador de Steam', r: limpio(rival.name), m: String(c.mapa), y: c.yo, e: c.el, dy: c.danoYo, de: c.danoEl, md: c.medallas, dif: c.dif, f: Date.now(), ...(x ? { x } : {}) });
    await redis([['LPUSH', MIAS, partida], ['LTRIM', MIAS, 0, 29], ['LPUSH', TODAS, partida], ['LTRIM', TODAS, 0, 49],
      ['HINCRBY', TOTAL, 'j', 1], ['HINCRBY', TOTAL, 'g', c.yo > c.el ? 1 : 0], ['HINCRBY', TOTAL, 'd', c.danoYo]]);
    let grabada = false;                           // aparte: si falla, la partida ya quedó guardada
    if (rep) try {
      const [, , viejas] = await redis([['SET', repDe(i), rep, 'EX', 90 * 86400], ['LPUSH', REPS, i], ['LRANGE', REPS, N_REPS, -1], ['LTRIM', REPS, 0, N_REPS - 1]]); grabada = true;
      if (viejas && viejas.length) await redis([['DEL', ...viejas.map(repDe)]]);
    } catch { /* sin grabación */ }
    return fin(200, { configured, ok: true, grabada });
  } catch { return fin(502, { configured, error: 'no se pudo guardar o leer' }); }
};

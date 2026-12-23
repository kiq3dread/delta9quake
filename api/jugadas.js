// Partidas terminadas en /jugar (Simulador Δ9™ · Jugar). Solo con sesión de Steam.
//   GET  /api/jugadas  → { configured, total: {j, g, d}, mias: [...], todas: [...] }
//   GET  /api/jugadas?rep=<i> → { rep }: la grabación de una partida (JSON comprimido con gzip, en base64)
//   POST /api/jugadas { rival: <id de stats.json>, mapa, yo, el, danoYo, danoEl, medallas, dif, det, rep }
//   POST /api/jugadas { pvp: { sala, mapa, rota, sc: [rojo, azul], gana, tabla: [{n, eq, k, m, dmg, rw, rl, g}] } } → una partida PvP de las salas online (online.js).
//     La manda cada navegador que jugó: la misma tabla da el mismo id y se guarda una vez (d9:pvp:todas, últimas 50; d9:pvp:p:<sh>, las de cada uno).
//     rs (opcional): las semillas de los rounds terminados. Las sabe solo quien estuvo ahí: con ellas (d9:pvp:k:s:<semilla>, 1 día) se reconoce la misma partida aunque la tabla no calce.
//     corta (opcional): la partida no terminó y llevaba esos rounds. Se guarda sin ganador, y si después sigue la reemplaza la más avanzada (o la terminada) con el mismo id.
//   GET  /api/jugadas?hay=<i> → { hay }: cuántos rounds tiene la grabación que ya se guardó de esa partida PvP (0 si no hay)
//   POST /api/jugadas { pvpRep: { i, rep } } → la grabación de esa partida, solo de quien la jugó. Queda la más completa: la que tiene más rounds.
//     d9:pvp:r:<i> (grabación, 90 días), d9:pvp:reps (las últimas 50) y d9:pvp:nr (de cada una, cuántos rounds y desde cuál). Se piden igual, con ?rep=<i>. Formato en online.js.
//     det (opcional): { s: segundos, r: [[ganó quien juega 0/1, segundos, vida y armor con que quedó el ganador, daño, daño del rival]], w: {yo, el: {arma: [tiros, aciertos, daño]}}, m: {yo, el: {medalla: veces}} }
//     rep (opcional): la grabación; lleva posiciones y tiros dentro del juego, nada de la cuenta
//   GET  /api/jugadas?torre=top → { top: [5 mejores, con foto], jugadas, jugadores }: lo mismo sin sesión, para la portada (caché de 1 minuto)
//   GET  /api/jugadas?torre=1 → { top: [5 mejores], yo: tu mejor torre con su puesto, jugadas, jugadores }: récords del desafío la Torre Δ9
//   POST /api/jugadas { torre: 'empieza' } → { i }: anota cuándo empezó una torre (dura 6 horas y se usa una vez)
//   POST /api/jugadas { torre: { i, p, rw, rl, d, a, s, c, x } } → { mejor, puesto }: cómo terminó. p: pisos superados (0 a 7), rw/rl: rounds ganados y perdidos,
//     d: daño, a: precisión (%), s: segundos de pelea, c: quién lo bajó, x: 1 si abandonó. Cada jugador queda con su mejor torre:
//     más pisos; si empatan, menos tiempo, después más daño y después más rounds ganados (y menos perdidos). Redis: d9:torre:top2 (puntaje por huella), d9:torre:d (el detalle), d9:torre:n (torres terminadas).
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
const P_REPS = 'd9:pvp:reps', P_NR = 'd9:pvp:nr', N_PVP = 50, repPvp = (i) => 'd9:pvp:r:' + i;
const T_TOP = 'd9:torre:top2', T_DET = 'd9:torre:d', T_N = 'd9:torre:n', T_RUN = 'd9:torre:run:', PISOS = 7;
function torreLimpia(t, run) {                    // que los números calcen con una torre de verdad: 2 rounds por piso ganado, 2 perdidos en el que te bajó
  if (!t || typeof t !== 'object') return null;
  const { p, rw, rl, d, a, s, x } = t;
  if (!entero(p, PISOS) || !entero(rw, 2 * PISOS) || !entero(rl, PISOS + 2) || !entero(d, 200000) || !entero(a, 100) || !entero(s, 6 * 3600) || (x !== 0 && x !== 1)) return null;
  if (rw < 2 * p || rw > 2 * p + (p < PISOS ? 1 : 0)) return null;
  if (p === PISOS ? x || rl > PISOS : x ? rl > p + 1 : rl < 2 || rl > p + 2) return null;
  const rounds = rw + rl, pasaron = (Date.now() - run.t) / 1000;      // cada round tiene al menos la cuenta de 3 s y la pausa del final
  if (!rounds || pasaron < rounds * 5 || s > pasaron + 10 || s < rounds * 2 || d > rounds * 1500) return null;
  return { p, rw, rl, d, a, s, x, c: p === PISOS ? '' : limpio(t.c) };
}
const puntaje = (t) => t.p * 1e13 + (99999 - Math.min(99999, t.s)) * 1e8 + Math.min(99999, t.d) * 1e3 + t.rw * 10 + (9 - Math.min(9, t.rl));      // en un solo número: pisos, tiempo, daño y rounds (cabe exacto en un double)
async function armaTop() {                         // el orden se arma solo desde el detalle si todavía no existe (pasó al cambiar el puntaje: si se vuelve a cambiar, basta otro nombre en T_TOP)
  const [d] = await redis([['HGETALL', T_DET]]), l = [];
  for (let i = 0; i + 1 < (d || []).length; i += 2) { try { const p = puntaje(JSON.parse(d[i + 1])); if (Number.isFinite(p)) l.push(p, d[i]); } catch { /* ese no entra */ } }
  if (l.length) await redis([['ZADD', T_TOP, 'NX', ...l]]);
  return l.length / 2;
}
async function leeTop(mas) {                       // los 5 mejores, cuántas torres y cuántos jugadores, más lo que pidan
  const cmds = [['ZREVRANGE', T_TOP, 0, 4], ['GET', T_N], ['ZCARD', T_TOP], ...mas]; let r = await redis(cmds);
  if (!+r[2] && +r[1] && await armaTop()) r = await redis(cmds);
  return r;
}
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
  const rota = entero(c.rota, 7200) ? c.rota : 0, corta = c.corta === undefined ? 0 : entero(c.corta, 999) && c.corta ? c.corta : -1, gana = !corta && ['rojo', 'azul'].includes(c.gana) ? c.gana : '';
  if (corta ? corta < 0 || t.some((x) => x.g) || c.sc[0] + c.sc[1] > corta : rota ? t.filter((x) => x.g).length !== 1 : !gana) return null;
  return { sala: limpio(c.sala).slice(0, 40), m: /^[a-z0-9_.-]{1,40}$/i.test(String(c.mapa)) ? String(c.mapa) : '', rota, sc: [c.sc[0], c.sc[1]], gana, t, ...(corta ? { corta } : {}) };
}
const avance = (p) => p.corta || 1e6;             // cuántos rounds llevaba una partida PvP; la terminada les gana a todas
const leePvp = (x) => { try { const p = JSON.parse(x); return p && typeof p === 'object' ? p : null; } catch { return null; } };
function abre(b) {                                 // que sea de verdad una grabación y no otra cosa ni algo que al abrirse sea enorme
  if (typeof b !== 'string' || b.length > 600000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b)) return null;
  try { const j = JSON.parse(zlib.gunzipSync(Buffer.from(b, 'base64'), { maxOutputLength: 6e6 }).toString('utf8')); return j && j.v === 1 && Array.isArray(j.r) ? j : null; } catch { return null; }
}
const grabacion = (b) => { const j = abre(b); return j && !j.q && j.r.length <= 13 ? b : null; };
function grabacionPvp(b) {                         // cuántos rounds trae y desde cuál; el visor (online.js) revisa todo lo demás al abrirla
  const j = abre(b); if (!j || j.q !== 'pvp' || !Array.isArray(j.jug) || j.jug.length < 2 || j.jug.length > 40 || !j.r.length || j.r.length > 60) return null;
  return j.r.every((r, k) => r && entero(r.n, 999) && r.n > (k ? j.r[k - 1].n : 0) && Array.isArray(r.q) && Array.isArray(r.e)) ? [j.r.length, j.r[0].n] : null;
}

module.exports = async (req, res) => {
  const { url, token } = base(), configured = !!(url && token);
  const fin = (code, obj, cache) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache || 'private, no-store');
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }
    if (req.method === 'GET' && new URL(req.url, 'http://x').searchParams.get('torre') === 'top') {      // la portada: los 5 mejores de la torre, sin sesión
      if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
      const [top, n, total] = await leeTop([]);
      const ids = top || [], det = ids.length ? (await redis([['HMGET', T_DET, ...ids]]))[0] || [] : [];
      const av = (pi) => { const p = pi != null && (stats.players || []).find((x) => x.id === pi); return p && /^https:\/\//.test(p.avatar || '') ? p.avatar : null; };
      const lista = ids.map((_, i) => { try { const x = JSON.parse(det[i]); return { n: x.n, p: x.p, rw: x.rw, rl: x.rl, d: x.d, s: x.s, x: x.x, av: av(x.pi) }; } catch { return null; } }).filter(Boolean);
      return fin(200, { configured, top: lista, jugadas: +n || 0, jugadores: +total || 0 }, 'public, s-maxage=60, stale-while-revalidate=300');      // una URL aparte: la del jugador con sesión nunca sale de la caché
    }
    const s = readSession(req);
    if (!s) return fin(401, { error: 'inicia sesión con Steam' });
    if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
    const sh = huella(s.sid), TODAS = 'd9:jugar:todas', MIAS = 'd9:jugar:p:' + sh, TOTAL = 'd9:jugar:t:' + sh;

    if (req.method === 'GET') {
      if (new URL(req.url, 'http://x').searchParams.get('torre') !== null) {
        const [top, n, total, mia, puesto] = await leeTop([['HGET', T_DET, sh], ['ZREVRANK', T_TOP, sh]]);
        const ids = top || [], det = ids.length ? (await redis([['HMGET', T_DET, ...ids]]))[0] || [] : [];
        const lee = (x, de) => { try { return { ...JSON.parse(x), mia: de === sh }; } catch { return null; } };
        const yo = mia ? lee(mia, sh) : null; if (yo) yo.puesto = puesto == null ? null : puesto + 1;
        return fin(200, { configured, top: ids.map((de, i) => lee(det[i], de)).filter(Boolean), yo, jugadas: +n || 0, jugadores: +total || 0 });
      }
      const cual = new URL(req.url, 'http://x').searchParams.get('hay');
      if (cual !== null) {
        if (!/^[a-f0-9]{16}$/.test(cual)) return fin(400, { error: 'partida no válida' });
        const [nr] = await redis([['HGET', P_NR, cual]]); return fin(200, { hay: parseInt(nr, 10) || 0 });
      }
      const pide = new URL(req.url, 'http://x').searchParams.get('rep');
      if (pide !== null) {
        if (!/^[a-f0-9]{16}$/.test(pide)) return fin(400, { error: 'partida no válida' });
        const [suya, pvp] = await redis([['GET', repDe(pide)], ['GET', repPvp(pide)]]), rep = suya || pvp;
        return rep ? fin(200, { rep }) : fin(404, { error: 'esa grabación ya no está' });
      }
      const [mias, todas, plano, reps, pvp, pvpMias, planoNr] = await redis([['LRANGE', MIAS, 0, 29], ['LRANGE', TODAS, 0, 29], ['HGETALL', TOTAL], ['LRANGE', REPS, 0, N_REPS - 1], ['LRANGE', 'd9:pvp:todas', 0, 29], ['LRANGE', 'd9:pvp:p:' + sh, 0, 49], ['HGETALL', P_NR]]);
      const nr = {}; for (let i = 0; i + 1 < (planoNr || []).length; i += 2) nr[planoNr[i]] = String(planoNr[i + 1]).split(':').map(Number);      // [rounds grabados, desde cuál]
      const hay = new Set(reps || []), lee = (l) => (l || []).map((x) => { try { const { sh: de, ...p } = JSON.parse(x); return { ...p, mia: de === sh, ver: hay.has(p.i) }; } catch { return null; } }).filter(Boolean);
      const total = { j: 0, g: 0, d: 0 }; for (let i = 0; i < (plano || []).length; i += 2) if (plano[i] in total) total[plano[i]] = +plano[i + 1] || 0;
      const yoPvp = new Set(pvpMias || []), unica = new Map();
      for (const p of (pvp || []).map(leePvp)) if (p && (!unica.has(p.i) || avance(p) > avance(unica.get(p.i)))) unica.set(p.i, p);      // si dos navegadores la avanzaron a la vez, queda la más completa
      const lpvp = [...unica.values()].map((p) => ({ ...p, mia: yoPvp.has(p.i), ver: !!nr[p.i], ...(nr[p.i] ? { nr: nr[p.i][0], desde: nr[p.i][1] } : {}) }));
      return fin(200, { configured, total, mias: lee(mias), todas: lee(todas), pvp: lpvp });
    }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    if (c && c.torre === 'empieza') {
      const [libre] = await redis([['SET', 'd9:torre:freno:' + sh, 1, 'NX', 'EX', 5]]);
      if (!libre) return fin(429, { error: 'espera unos segundos' });
      const i = crypto.randomBytes(8).toString('hex');
      await redis([['SET', T_RUN + i, JSON.stringify({ sh, t: Date.now() }), 'EX', 6 * 3600]]);
      return fin(200, { configured, ok: true, i });
    }
    if (c && c.torre && typeof c.torre === 'object') {
      if (!/^[a-f0-9]{16}$/.test(String(c.torre.i))) return fin(400, { error: 'torre no válida' });
      const [vino] = await redis([['GET', T_RUN + c.torre.i], ['DEL', T_RUN + c.torre.i]]);      // se usa una sola vez
      let run = null; try { run = JSON.parse(vino); } catch { run = null; }
      const t = run && run.sh === sh ? torreLimpia(c.torre, run) : null;
      if (!t) return fin(400, { error: 'torre no válida' });
      const yo = (stats.players || []).find((p) => p.sh === sh), pts = puntaje(t);
      const mira = [['ZSCORE', T_TOP, sh], ['ZCARD', T_TOP]]; let [antes, hay] = await redis(mira); if (!+hay && await armaTop()) [antes] = await redis(mira);
      const mejor = antes == null || pts > +antes;
      const cmds = [['INCR', T_N]];
      if (mejor) cmds.push(['ZADD', T_TOP, pts, sh], ['HSET', T_DET, sh, JSON.stringify({ n: limpio(yo ? yo.name : s.n) || 'Jugador de Steam', pi: yo ? yo.id : null, ...t, f: Date.now() })]);
      await redis(cmds);
      const [puesto] = await redis([['ZREVRANK', T_TOP, sh]]);
      return fin(200, { configured, ok: true, mejor, puesto: puesto == null ? null : puesto + 1 });
    }
    if (c && c.pvpRep && typeof c.pvpRep === 'object') {
      const i = String(c.pvpRep.i), g = /^[a-f0-9]{16}$/.test(i) ? grabacionPvp(c.pvpRep.rep) : null; if (!g) return fin(400, { error: 'grabación no válida' });
      const [suyas, antes] = await redis([['LRANGE', 'd9:pvp:p:' + sh, 0, 49], ['HGET', P_NR, i]]);
      if (!(suyas || []).includes(i)) return fin(403, { error: 'esa partida no es tuya' });
      const ya = parseInt(antes, 10) || 0; if (ya >= g[0]) return fin(200, { configured, ok: true, hay: ya });      // ya hay una igual o más completa
      const [, , , , viejas] = await redis([['SET', repPvp(i), c.pvpRep.rep, 'EX', 90 * 86400], ['HSET', P_NR, i, g.join(':')], ['LREM', P_REPS, 0, i], ['LPUSH', P_REPS, i], ['LRANGE', P_REPS, N_PVP, -1], ['LTRIM', P_REPS, 0, N_PVP - 1]]);
      if (viejas && viejas.length) await redis([['DEL', ...viejas.map(repPvp)], ['HDEL', P_NR, ...viejas]]);
      return fin(200, { configured, ok: true, hay: g[0] });
    }
    if (c && c.pvp) {
      const p = pvpLimpia(c.pvp); if (!p) return fin(400, { error: 'partida no válida' });
      const rs = Array.isArray(c.pvp.rs) ? c.pvp.rs.filter((v) => Number.isInteger(v) && v > 0 && v < 2 ** 31).slice(-60) : []; if (p.corta && !rs.length) return fin(400, { error: 'partida no válida' });
      const h = crypto.createHash('sha256').update(JSON.stringify(p) + (p.corta ? ':' + rs[rs.length - 1] : '')).digest('hex').slice(0, 16), MIAS_PVP = 'd9:pvp:p:' + sh, LISTA = 'd9:pvp:todas';
      const claves = [...(p.corta ? [] : ['d9:pvp:k:h:' + h]), ...rs.map((v) => 'd9:pvp:k:s:' + v)], ultima = claves[claves.length - 1];      // el último round terminado es el mismo para todos: ahí se ponen de acuerdo
      const ya = (await redis([['MGET', ...claves]]))[0].filter(Boolean);
      const i = (await redis([['SET', ultima, ya[ya.length - 1] || h, 'NX', 'EX', 86400], ['GET', ultima]]))[1];
      const todas = (await redis([['LREM', MIAS_PVP, 0, i], ['LPUSH', MIAS_PVP, i], ['LTRIM', MIAS_PVP, 0, 49], ...claves.map((k) => ['SET', k, i, 'NX', 'EX', 86400]), ['LRANGE', LISTA, 0, 49]])).pop() || [];
      const suyas = todas.map((x) => [x, leePvp(x)]).filter(([, q]) => q && (q.i === i || q.corta && ya.includes(q.i)));
      const cmds = suyas.filter(([, q]) => avance(q) < avance(p)).map(([x]) => ['LREM', LISTA, 0, x]);      // lo que había quedado a medias de esta misma partida
      if (!suyas.some(([, q]) => avance(q) >= avance(p)) && (await redis([['SET', 'd9:pvp:x:' + i + (p.corta ? ':' + p.corta : ''), 1, 'NX', 'EX', 86400]]))[0]) cmds.push(['LPUSH', LISTA, JSON.stringify({ i, f: Date.now(), ...p })], ['LTRIM', LISTA, 0, 49]);
      if (cmds.length) await redis(cmds);
      return fin(200, { configured, ok: true, i });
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

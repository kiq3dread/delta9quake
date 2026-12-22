// Últimas peleas del simulador, las de todos los visitantes (simulador.html).
//   GET  /api/peleas                                             → { configured, peleas: [ { t, r, b, s, m, mvp, k, q, qn } ] }
//   POST /api/peleas { r: [sh…], b: [sh…], s: [10, 7], m, mvp, k, x } → agrega el resultado de una pelea que terminó
// x (opcional, desde el 22-12) = { p: [[daño, kills, muertes, daño recibido, tiros, aciertos, arma con más kills]…] } en el orden de r y luego b
// r y b = huellas sh de cada equipo · s = rounds ganados por rojo y azul · m = mapa · mvp = quien hizo más daño
// k = 'reto' (solo si quien reta tiene la sesión de Steam de ese jugador), 'partida' (la misma gente de una partida real) o ''.
//
// q = huella sh de quien hizo la pelea, o qn = su nombre de Steam si no tiene partidas en nuestros servidores. Salen de la
// cookie firmada, nunca de lo que manda la página; sin sesión no va ninguno. El Steam ID no se guarda ni se devuelve.
//
// La pelea se juega en el navegador, así que el resultado es de entretención: aquí solo se revisa que sea posible
// (jugadores de stats.json, 10 rounds para el ganador). No se acepta texto libre. Usa la misma base que personaje.js.
const crypto = require('crypto');
const { readSession, origin } = require('./_lib/steam');
const stats = require('../stats.json');
const reales = require('../mapas-reales.json');

const CLAVE = 'd9:peleas', GUARDA = 30, MAX_EQUIPO = 8, ESPERA = 3;   // ESPERA: segundos mínimos entre peleas del mismo visitante
const MAPAS = ['bastion', 'fundicion', 'observatorio', ...Object.keys(reales.nombres)];      // los tres primeros son de las peleas antiguas
const VALIDOS = new Set((stats.players || []).filter((p) => p.sh && p.modes && p.modes.ca && p.modes.ca.rounds > 0).map((p) => p.sh));
const JUGADORES = new Set((stats.players || []).map((p) => p.sh).filter(Boolean));
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const base = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

async function redis(cmd) {
  const { url, token } = base();
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url, { method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error('redis');
    return j.result;
  } finally { clearTimeout(t); }
}

// Devuelve la pelea limpia, solo con los campos conocidos, o null si no es posible
function revisar(c) {
  if (!c || typeof c !== 'object') return null;
  const equipo = (l) => Array.isArray(l) && l.length >= 1 && l.length <= MAX_EQUIPO && l.every((x) => typeof x === 'string' && VALIDOS.has(x));
  if (!equipo(c.r) || !equipo(c.b)) return null;
  const todos = [...c.r, ...c.b];
  if (new Set(todos).size !== todos.length || !todos.includes(c.mvp) || !MAPAS.includes(c.m)) return null;
  const s = c.s;
  if (!Array.isArray(s) || s.length !== 2 || !s.every((x) => Number.isInteger(x) && x >= 0 && x <= 10) || (s[0] === 10) === (s[1] === 10)) return null;
  const ARM = ['lg', 'rg', 'rl', 'sg', 'gl', 'pg', 'mg', ''], n = (v) => Number.isInteger(v) && v >= 0 && v <= 200000;
  const x = c.x && Array.isArray(c.x.p) && c.x.p.length === todos.length && c.x.p.every((v) => Array.isArray(v) && v.length === 7 && v.slice(0, 6).every(n) && v[5] <= v[4] && ARM.includes(v[6])) ? { p: c.x.p.map((v) => v.slice()) } : null;
  return { r: c.r, b: c.b, s: [s[0], s[1]], m: c.m, mvp: c.mvp, k: ['reto', 'partida'].includes(c.k) ? c.k : '', ...(x ? { x } : {}) };
}

module.exports = async (req, res) => {
  if (/[?&]chat=/.test(req.url)) return require('./_lib/chat')(req, res);      // el chat del sitio (ver _lib/chat.js)
  const { url, token } = base(), configured = !!(url && token);
  const fin = (code, obj, cache = 'private, no-store') => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.method === 'GET') {
      if (!configured) return fin(200, { configured, peleas: [] });
      const peleas = ((await redis(['LRANGE', CLAVE, 0, GUARDA - 1])) || []).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
      return fin(200, { configured, peleas }, 'public, max-age=0, s-maxage=2');
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'método no permitido' }); }

    if (req.headers.origin !== origin(req)) return fin(403, { error: 'origen no permitido' });   // solo desde nuestra página
    let cuerpo; try { cuerpo = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { cuerpo = null; }
    const p = revisar(cuerpo);
    if (!p) return fin(400, { error: 'pelea no válida' });
    if (!configured) return fin(503, { configured, error: 'falta conectar la base de datos' });
    const s = readSession(req), yo = s && huella(s.sid);
    if (p.k === 'reto' && !(yo && p.r.length === 1 && p.b.length === 1 && yo === p.r[0])) p.k = '';
    if (yo && JUGADORES.has(yo)) p.q = yo;
    else if (yo) p.qn = String(s.n || '').replace(/\^[0-9]|[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 32) || 'Jugador de Steam';
    // freno por visitante: una marca que se borra sola a los segundos; la IP no se guarda, solo un resumen cifrado con la clave
    const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const quien = crypto.createHmac('sha256', token).update(ip).digest('hex').slice(0, 16);
    if (!(await redis(['SET', 'd9:peleas:freno:' + quien, '1', 'NX', 'EX', ESPERA]))) return fin(429, { configured, error: 'muy seguido' });
    const pelea = { t: Date.now(), ...p };
    await redis(['LPUSH', CLAVE, JSON.stringify(pelea)]);
    await redis(['LTRIM', CLAVE, 0, GUARDA - 1]);
    return fin(200, { configured, pelea });
  } catch { return fin(502, { configured, error: 'no se pudo guardar o leer' }); }
};

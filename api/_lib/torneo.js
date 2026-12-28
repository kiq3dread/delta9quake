// Inscripción real del torneo 2v2. Ruta: /api/torneo (vercel.json → api/jugar.js, para no sumar otra función: el plan tiene tope de 12).
//   GET  /api/torneo            → { ahora, abre, cierra (null si un admin la reabrió después de esa hora), estado: 'antes'|'abierta'|'cerrada', cupos, sesion: {n, admin}|null, yo: inscrito|null, inscritos: [{n, sh?, t, s?, f?}] }
//   POST { accion: 'inscribir', acepta: true } · { accion: 'retirar' }                    con la sesión de Steam
//   GET  ?admin=1               → lo mismo, con id (Steam ID) de cada inscrito. Solo admins.
//   POST { accion: 'quitar', id } · { accion: 'skill', id, s } · { accion: 'cerrar' } · { accion: 'abrir' } · { accion: 'vaciar' } (solo la prueba)     solo admins
//   POST { accion: 'partidos', partidos: [{fecha, hora, server, puerto, fase, clave, mapa, rojo: [{n, sh}×2], azul: […]}] }          solo admins: los partidos sorteados
//   POST { accion: 'sorteo', sorteo } → publica el sorteo en /torneos · { accion: 'borrarsorteo' }          solo admins, con la inscripción cerrada
//   El GET trae sorteo (parejas, grupos y calendario, sin claves) y resultados: las partidas 2v2 de stats.json entre dos parejas del torneo, guardadas aparte porque stats.json solo tiene las últimas.
//   POST { accion: 'resultado', id, a, b, ra, rb, wo } · { accion: 'quitarresultado', id } → resultado a mano o W.O. de un partido del sorteo publicado. Manda sobre el de Estadísticas. Solo admins.
//   Con sesión, el GET trae partidos: solo los de quien pregunta. La clave del server va desde las 08:00 del día del partido, y no la ve nadie más.
//   ?prueba=1 → una lista aparte, siempre abierta, para que los admins prueben sin tocar la real.
// Se guarda en el Redis de siempre (KV_*), en un hash por Steam ID. El Steam ID sale solo para los admins; sh solo si el jugador ya está en el ranking.
const { readSession, origin } = require('./steam');
const PARTIDAS = (require('../../stats.json').matches || []).filter((m) => m.mode === 'ca' && (m.red || []).length === 2 && (m.blue || []).length === 2 && m.scoreRed !== m.scoreBlue && Math.max(m.scoreRed, m.scoreBlue) >= 10);
const conocidos = new Set([...(require('../../stats.json').players || []), ...(require('../../comunidad.json').players || [])].map((p) => p.sh).filter(Boolean));

// La inscripción abre y cierra sola. También están escritas en index.html (data-abre, data-cierra) y, en ultimo-round, en torneos.html, torneo.js e inscripcion.js
const ABRE = Date.parse('2027-01-04T00:00:00-03:00'), CIERRA = Date.parse('2027-01-10T21:00:00-03:00'), CUPOS = 60, MAXIMO = 200;
const { huella, esAdmin } = require('./admins');

async function redis(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('sin base');
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json(); if (!r.ok || j.error) throw new Error('redis');
  return j.result;
}
const nombre = (s) => String(s || '').replace(/\^[0-9]/g, '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 32) || 'Jugador de Steam';

// Partidos sorteados. El día de juego termina a las 08:00 del día siguiente (hora de Chile): un partido de las 00:30 es de la noche anterior.
const noche = () => new Date(Date.now() - 8 * 3600e3).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const texto = (x, n) => String(x || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
function limpiaPartidos(L) {
  if (!Array.isArray(L) || !L.length || L.length > 200) return null;
  const par = (P) => Array.isArray(P) && P.length === 2 && P.every((j) => j && /^[0-9a-f]{20}$/.test(j.sh)) ? P.map((j) => ({ n: nombre(j.n), sh: j.sh })) : null;
  const R = L.map((m) => { const rojo = par(m && m.rojo), azul = par(m && m.azul);
    if (!rojo || !azul || !/^\d{4}-\d{2}-\d{2}$/.test(m.fecha) || !/^\d{2}:\d{2}$/.test(m.hora) || !/^[a-z0-9]{4,20}$/.test(m.clave) || !(m.mapa == null || /^[a-z0-9_-]{2,40}$/.test(m.mapa))) return null;
    return { fecha: m.fecha, hora: m.hora, server: texto(m.server, 30), puerto: Number.isInteger(m.puerto) && m.puerto > 1023 && m.puerto < 65536 ? m.puerto : null, fase: texto(m.fase, 30), clave: m.clave, mapa: m.mapa || null, rojo, azul }; });
  return R.includes(null) ? null : R;
}
function misPartidos(guardado, sh) {
  let g; try { g = JSON.parse(guardado); } catch { g = null; } if (!g) return [];
  const hoy = noche(), dentro = (P) => P.some((j) => j.sh === sh), nom = (P) => P.map((j) => j.n);
  return g.p.filter((m) => m.fecha >= hoy && (dentro(m.rojo) || dentro(m.azul)))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora < '08' ? 1 : 0) - (b.hora < '08' ? 1 : 0) || a.hora.localeCompare(b.hora))
    .map((m) => ({ fecha: m.fecha, hora: m.hora, server: m.server, puerto: m.puerto, fase: m.fase, mapa: m.mapa || null, rojo: nom(m.rojo), azul: nom(m.azul), ...(m.fecha === hoy ? { clave: m.clave } : {}) }));
}

// El sorteo que se publica. Los jugadores van en el orden en que entraron al sorteo, con su skill (s) y su fuerza (f): con eso y la semilla cualquiera lo puede repetir.
function limpiaSorteo(S) {
  const ent = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, hora = (x) => /^\d{2}:\d{2}$/.test(x);
  if (!S || !ent(S.semilla, 1, 4294967295) || !Number.isFinite(Date.parse(S.inicio)) || !S.cfg) return null;
  const J = S.jugadores, P = S.parejas, G = S.grupos, M = S.partidos, c = S.cfg;
  if (![J, P, G, M, c.servers].every(Array.isArray) || J.length < 8 || J.length > 200 || P.length !== Math.floor(J.length / 2) || M.length > 400 || !c.servers.length || c.servers.length > 12) return null;
  if (!J.every((j) => j && /^[0-9a-f]{20}$/.test(j.sh) && Number.isFinite(j.s) && Number.isFinite(j.f))) return null;
  const ids = P.flat(); if (!P.every((p) => Array.isArray(p) && p.length === 2) || !ids.every((i) => ent(i, 0, J.length - 1)) || new Set(ids).size !== ids.length) return null;
  if (!G.every(Array.isArray) || G.flat().length !== P.length || new Set(G.flat()).size !== P.length || !G.flat().every((i) => ent(i, 0, P.length - 1))) return null;
  if (![4, 8, 16].includes(S.llave) || !hora(c.desde) || !hora(c.hasta) || !ent(c.minutos, 10, 90) || !ent(c.topePareja, 100, 1188)) return null;
  if (!M.every((m) => m && ['G', '8', '4', '2', 'F'].includes(m.fase) && Number.isFinite(Date.parse(m.dia)) && hora(m.hora) && (m.fase !== 'G' || (ent(m.g, 0, G.length - 1) && ent(m.j, 0, 20) && ent(m.A, 0, P.length - 1) && ent(m.B, 0, P.length - 1))))) return null;
  return { t: Date.now(), semilla: S.semilla, inicio: new Date(S.inicio).toISOString(), llave: S.llave,
    cfg: { topePareja: c.topePareja, base: c.base === 'motor' ? 'motor' : 'skill', desde: c.desde, hasta: c.hasta, minutos: c.minutos, formato: texto(c.formato, 120), servers: c.servers.map((x) => texto(x, 30)), mapas: (Array.isArray(c.mapas) ? c.mapas : []).filter((x) => /^[a-z0-9_-]{2,40}$/.test(x)).slice(0, 40) },
    jugadores: J.map((j) => ({ n: nombre(j.n), sh: j.sh, s: j.s, f: j.f })), parejas: P, grupos: G,
    partidos: M.map((m, id) => ({ id, fase: m.fase, dia: new Date(m.dia).toISOString(), hora: m.hora, srv: texto(m.srv, 30), tarde: !!m.tarde, ...(m.fase === 'G' ? { g: m.g, j: m.j, A: m.A, B: m.B } : { k: m.k | 0 }) })) };
}
// Partidas de Estadísticas entre dos parejas del torneo: { id, f: fecha, a, b: número de pareja, ra, rb }
function buscaResultados(S) {
  const de = new Map(); S.parejas.forEach((p, i) => de.set(p.map((k) => S.jugadores[k].sh).sort().join(), i));
  const par = (E) => de.get(E.map((j) => j.sh).sort().join());
  return PARTIDAS.filter((m) => Date.parse(m.date) >= S.t && Date.parse(m.date) >= Date.parse(S.inicio) - 12 * 3600e3).map((m) => ({ id: m.id, f: m.date, a: par(m.red), b: par(m.blue), ra: m.scoreRed, rb: m.scoreBlue })).filter((r) => r.a != null && r.b != null);
}

async function api(req, res) {
  const fin = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'private, no-store'); res.end(JSON.stringify(obj)); };
  const q = new URL(req.url, 'http://x').searchParams, s = readSession(req), admin = esAdmin(s);
  const prueba = q.get('prueba') === '1', verAdmin = q.get('admin') === '1';
  if ((prueba || verAdmin) && !admin) return fin(403, { error: 'Esto es solo para los administradores del torneo.' });
  const LISTA = prueba ? 'd9:torneo:prueba' : 'd9:torneo:1', CERRADA = LISTA + ':cerrada', PARTIDOS = LISTA + ':partidos', SORTEO = LISTA + ':sorteo', RESULT = LISTA + ':resultados', MANO = LISTA + ':mano';
  const leeSorteo = async () => { const v = await redis(['GET', SORTEO]); return v ? JSON.parse(v) : null; };
  const leer = async () => {
    const [plano, cerrada] = await Promise.all([redis(['HGETALL', LISTA]), redis(['GET', CERRADA])]), L = [];
    for (let i = 0; i < (plano || []).length; i += 2) { try { L.push({ id: plano[i], ...JSON.parse(plano[i + 1]) }); } catch { /* fila dañada: no se muestra */ } }
    L.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    // CERRADA: '1' la cerró un admin · '0' un admin la reabrió después de CIERRA, y queda abierta hasta que la cierre a mano · nada: manda el reloj
    const t = Date.now(), cierra = prueba || cerrada === '0' ? null : CIERRA;
    return { L, cierra, estado: cerrada === '1' || (cierra && t >= cierra) ? 'cerrada' : prueba || t >= ABRE ? 'abierta' : 'antes' };
  };
  const fila = (x) => { const sh = huella(x.id); return { n: x.n, t: x.t, ...(conocidos.has(sh) ? { sh } : {}), ...(x.s != null ? { s: x.s } : {}), ...(verAdmin ? { id: x.id, huella: sh } : {}) }; };
  // el sorteo publicado y sus resultados. sh de cada jugador: solo si ya está en el ranking
  const publico = async () => { const S = await leeSorteo(); if (!S) return {};
    const plano = (await redis(['HGETALL', RESULT])) || [], R = new Map(); for (let i = 0; i < plano.length; i += 2) R.set(plano[i], JSON.parse(plano[i + 1]));
    const nuevos = buscaResultados(S).filter((r) => !R.has(String(r.id))); if (nuevos.length) { await redis(['HSET', RESULT, ...nuevos.flatMap((r) => [String(r.id), JSON.stringify(r)])]); nuevos.forEach((r) => R.set(String(r.id), r)); }
    const pm = (await redis(['HGETALL', MANO])) || [], mano = {}; for (let i = 0; i < pm.length; i += 2) { const { por, ...x } = JSON.parse(pm[i + 1]); mano[pm[i]] = verAdmin ? { ...x, por } : x; }
    const mio = s ? S.parejas.findIndex((p) => p.some((k) => S.jugadores[k].sh === huella(s.sid))) : -1;
    return { sorteo: { ...S, jugadores: S.jugadores.map((j) => conocidos.has(j.sh) ? j : { n: j.n, s: j.s, f: j.f }) }, resultados: [...R.values()].sort((x, y) => Date.parse(x.f) - Date.parse(y.f)), mano, miPareja: mio < 0 ? null : mio }; };
  const responde = async () => { const [{ L, estado, cierra }, guardado, sorteo] = await Promise.all([leer(), s ? redis(['GET', PARTIDOS]) : null, publico()]), k = s ? L.findIndex((x) => x.id === s.sid) : -1;
    return fin(200, { ahora: Date.now(), abre: ABRE, cierra, estado, cupos: CUPOS, prueba, sesion: s ? { n: nombre(s.n), sh: huella(s.sid), admin } : null, yo: k < 0 ? null : k, inscritos: L.map(fila), ...sorteo,
      ...(guardado ? { partidos: misPartidos(guardado, huella(s.sid)), ...(verAdmin ? { mandados: JSON.parse(guardado).t } : {}) } : {}) }); };
  try {
    if (req.method === 'GET') return await responde();
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fin(405, { error: 'Método no permitido.' }); }
    if (req.headers.origin !== origin(req)) return fin(403, { error: 'Origen no permitido.' });      // solo desde nuestra página
    if (!s) return fin(401, { error: 'Inicia sesión con Steam.' });
    let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
    const accion = c && c.accion;
    if (accion === 'inscribir') {
      if (c.acepta !== true) return fin(400, { error: 'Falta aceptar las reglas.' });
      const { L, estado } = await leer();
      if (estado !== 'abierta') return fin(409, { error: estado === 'antes' ? 'Las inscripciones todavía no abren.' : 'Las inscripciones ya cerraron.' });
      if (L.length >= MAXIMO && !L.some((x) => x.id === s.sid)) return fin(409, { error: 'La lista de espera está llena.' });
      await redis(['HSETNX', LISTA, s.sid, JSON.stringify({ n: nombre(s.n), t: Date.now() })]);      // NX: inscribirse dos veces no cambia el puesto
      return await responde();
    }
    if (accion === 'retirar') {
      if ((await leer()).estado === 'cerrada') return fin(409, { error: 'Las inscripciones ya cerraron. Avísale a un admin.' });
      await redis(['HDEL', LISTA, s.sid]); return await responde();
    }
    if (!admin) return fin(403, { error: 'Acción solo para administradores.' });
    if (accion === 'cerrar') { await redis(['SET', CERRADA, '1']); return await responde(); }
    if (accion === 'abrir') { if (await leeSorteo()) return fin(409, { error: 'El sorteo ya está publicado. Quítalo antes de reabrir las inscripciones.' }); await redis(!prueba && Date.now() >= CIERRA ? ['SET', CERRADA, '0'] : ['DEL', CERRADA]); return await responde(); }
    if (accion === 'vaciar' && prueba) { await redis(['DEL', LISTA, CERRADA, PARTIDOS, SORTEO, RESULT, MANO]); return await responde(); }
    if (accion === 'sorteo') {
      const S = limpiaSorteo(c.sorteo); if (!S) return fin(400, { error: 'El sorteo no viene completo. Sortea de nuevo o recarga la página.' });
      const { L, estado } = await leer(); if (estado !== 'cerrada') return fin(409, { error: 'Cierra las inscripciones antes de publicar el sorteo.' });
      const ins = new Set(L.map((x) => huella(x.id))); if (new Set(S.jugadores.map((j) => j.sh)).size !== S.jugadores.length || !S.jugadores.every((j) => ins.has(j.sh))) return fin(409, { error: 'El sorteo tiene jugadores que no están en esta lista. Lleva la lista al sorteo otra vez.' });
      const antes = await leeSorteo(); if (antes && antes.semilla === S.semilla) S.t = antes.t; else if (Date.parse(S.inicio) < Date.now()) return fin(409, { error: 'La fecha de inicio ya pasó. Cámbiala en Ajustes y sortea otra vez.' }); else await redis(['DEL', RESULT, MANO]);
      await redis(['SET', SORTEO, JSON.stringify(S)]); return await responde();
    }
    if (accion === 'borrarsorteo') { await redis(['DEL', SORTEO, RESULT, MANO]); return await responde(); }
    if (accion === 'resultado' || accion === 'quitarresultado') {
      const S = await leeSorteo(), m = S && Number.isInteger(c.id) ? S.partidos[c.id] : null; if (!m) return fin(404, { error: 'Ese partido no está en el sorteo publicado.' });
      if (accion === 'quitarresultado') { await redis(['HDEL', MANO, String(c.id)]); return await responde(); }
      const par = (x) => Number.isInteger(x) && x >= 0 && x < S.parejas.length, r = (x) => Number.isInteger(x) && x >= 0 && x <= 30;
      if (!par(c.a) || !par(c.b) || c.a === c.b || (m.fase === 'G' && (m.A !== c.a || m.B !== c.b))) return fin(400, { error: 'Las parejas no son las de ese partido. Actualiza la página.' });
      if (!r(c.ra) || !r(c.rb) || (c.ra === c.rb && !(c.wo === true && c.ra === 0 && m.fase === 'G'))) return fin(400, { error: 'El marcador no sirve: tiene que ganar una pareja.' });
      await redis(['HSET', MANO, String(c.id), JSON.stringify({ a: c.a, b: c.b, ra: c.ra, rb: c.rb, wo: c.wo === true, t: Date.now(), por: nombre(s.n) })]); return await responde();
    }
    if (accion === 'partidos') {
      const p = limpiaPartidos(c.partidos); if (!p) return fin(400, { error: 'Los partidos no vienen completos. Sortea de nuevo o recarga la página.' });
      await redis(['SET', PARTIDOS, JSON.stringify({ t: Date.now(), p })]); return await responde();
    }
    if ((accion === 'quitar' || accion === 'skill') && /^\d{17}$/.test(String(c.id))) {
      if (accion === 'quitar') { await redis(['HDEL', LISTA, c.id]); return await responde(); }
      const v = await redis(['HGET', LISTA, c.id]); if (!v) return fin(404, { error: 'Ese jugador no está inscrito.' });
      const o = JSON.parse(v); if (c.s === null) delete o.s; else { if (!Number.isInteger(c.s) || c.s < 0 || c.s > 594) return fin(400, { error: 'El skill va de 0 a 594.' }); o.s = c.s; }
      await redis(['HSET', LISTA, c.id, JSON.stringify(o)]); return await responde();
    }
    return fin(400, { error: 'Acción desconocida.' });
  } catch { return fin(502, { error: 'No se pudo guardar o leer. Intenta de nuevo.' }); }
}
module.exports = { api, esAdmin };

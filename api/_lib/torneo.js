// Inscripción real del torneo 2v2. Ruta: /api/torneo (vercel.json → api/jugar.js, para no sumar otra función: el plan tiene tope de 12).
//   GET  /api/torneo            → { ahora, abre, cierra (null si un admin la reabrió después de esa hora), estado: 'antes'|'abierta'|'cerrada', cupos, sesion: {n, admin}|null, yo: inscrito|null, inscritos: [{n, sh?, t, s?, f?}] }
//   POST { accion: 'inscribir', acepta: true } · { accion: 'retirar' }                    con la sesión de Steam
//   GET  ?admin=1               → lo mismo, con id (Steam ID) de cada inscrito. Solo admins.
//   POST { accion: 'quitar', id } · { accion: 'skill', id, s, cal } (cal: true = sale de !calibracion; en el sorteo cuenta como 10% sobre el promedio si le dio menos) · { accion: 'cerrar' } · { accion: 'abrir' } · { accion: 'vaciar' } (solo la prueba)     solo admins
//   POST { accion: 'partidos', partidos: [{fecha, hora, server, puerto, fase, clave, mapa, mapas?: los 3 de una serie al mejor de 3, rojo: [{n, sh}×2], azul: […]}] }          solo admins: los partidos sorteados
//   POST { accion: 'sorteo', sorteo } → publica el sorteo en /torneos · { accion: 'borrarsorteo' }          solo admins, con la inscripción cerrada
//   El GET trae sorteo (parejas, grupos y calendario, sin claves) y resultados: las partidas 2v2 de stats.json entre dos parejas del torneo, guardadas aparte porque stats.json solo tiene las últimas.
//   POST { accion: 'resultado', id, a, b, ra, rb, wo } · { accion: 'quitarresultado', id } → resultado a mano o W.O. de un partido del sorteo publicado. Manda sobre el de Estadísticas. Solo admins.
//   POST { accion: 'falta', j, m } → el jugador j del sorteo no llegó al partido m · { accion: 'nueva', p, q } o { accion: 'nueva', p, x } → pareja nueva con dos que quedaron solos o con un suplente · { accion: 'deshacer' } → borra el último de esos cambios. Solo admins.
//   Las parejas nuevas no toman el lugar de nadie: juegan el repechaje del viernes (se forman hasta las 18:00 de ese día) y de ahí salen 1 o 2 a las llaves.
//   POST { accion: 'clave', partido } → manda en el momento la clave de un partido por el chat a los 4 que juegan (avisos.js) y les avisa al celular (push.js) → { enviados, faltan, sinAviso: los que no tienen avisos activados }. Las demás salen solas 10 minutos antes. Solo admins.
//   El sorteo publicado no se toca (así cualquiera lo puede repetir): los cambios van aparte y el GET los trae ya aplicados en cambios.
//   Con sesión, el GET trae equipos: en cuántos navegadores tiene los avisos activados (push.js). A un admin (?admin=1), av: 1 en cada inscrito que los tiene.
//   Con sesión, el GET trae partidos: solo los de quien pregunta. La clave del server va desde las 08:00 del día del partido, y no la ve nadie más.
//   POST { accion: 'simulados', jugadores: [{n, s}] } → solo con ?prueba=1: suma jugadores simulados a la lista de prueba, para un ensayo con un solo jugador real. No reciben claves ni avisos.
//   POST { accion: 'calendario', calendario, firma } → el calendario para los servers, con las claves (calendario.js). Lo sube sola la administración. Solo admins. El GET de un admin lo trae en servers: { t, semilla, firma, claves, visto: cuándo lo bajó un server }
//   POST { accion: 'pc', puerto, sorteo, resultados: [{id, a, b, ra, rb, wo, det, f}], tengo } con X-D9-Clave → lo usan los servers (torneo.py): dejan los partidos que cerraron y reciben { v, calendario (null si ya tienen ese) } de la última lista publicada, la real o la de prueba
//   POST { accion: 'orden', encendido } → enciende o apaga el modo torneo en los 4 servers. Solo admins. Apagados preguntan cada 30 segundos con { accion: 'pc', solo: 'orden' }. El GET de un admin trae maquinas: { orden, estados: { puerto: { t, on, p: partido } } }
//   POST { accion: 'mando', puerto, que, v } → un comando para ese server (mando(), más abajo): espera, siguiente, pausa, seguir, cortar, repetir, uno, mapa, sacar o aviso. Queda en su cola 2 minutos y lo toma cuando pregunta. → { n }. Solo admins.
//   POST { accion: 'repetir', id } → borra el resultado de un partido, el puesto a mano y el del server, y se juega de nuevo · { accion: 'auto', si } → encender y apagar solos los 4 servers cada noche de torneo. Solo admins.
//   GET  ?admin=1&solo=estado → { ahora, v, maquinas: { orden, auto, activa: de qué lista leen, estados: con los hechos de cada server } }: lo que mira la administración cada pocos segundos. Mientras alguien mira, los servers preguntan más seguido (mira) con { accion: 'pc', solo: 'mando', estado, hechos }.
//   El GET trae pc: los resultados que cerraron los servers. Manda el de un admin, después el de los servers y después el de Estadísticas.
//   ?prueba=1 → una lista aparte, siempre abierta, para que los admins prueben sin tocar la real. ?prueba=<código> → la misma lista para los invitados a un ensayo, sin ser admins.
//   POST { accion: 'enlace' } → crea ese código (sirve 10 días; el anterior deja de servir) · { accion: 'cerrarenlace' } → lo apaga. Solo admins, con ?prueba=1. El GET de un admin lo trae en enlace: { c, v: hasta cuándo }.
// Se guarda en el Redis de siempre (KV_*), en un hash por Steam ID. El Steam ID sale solo para los admins; sh solo si el jugador ya está en el ranking.
const crypto = require('crypto');
const { readSession, origin } = require('./steam');
const PARTIDAS = (require('../../stats.json').matches || []).filter((m) => m.mode === 'ca' && (m.red || []).length === 2 && (m.blue || []).length === 2 && m.scoreRed !== m.scoreBlue && Math.max(m.scoreRed, m.scoreBlue) >= 10);
const conocidos = new Set([...(require('../../stats.json').players || []), ...(require('../../comunidad.json').players || [])].map((p) => p.sh).filter(Boolean));

// La inscripción abre y cierra sola. También están escritas en index.html (data-abre, data-cierra) y, en ultimo-round, en torneos.html, torneo.js e inscripcion.js
const ABRE = Date.parse('2027-01-04T00:00:00-03:00'), CIERRA = Date.parse('2027-01-10T21:00:00-03:00'), CUPOS = 60, MAXIMO = 200;
const { huella, esAdmin } = require('./admins');
const avisos = require('./avisos');
const push = require('./push');
const cal = require('./calendario');
const { esDelPc } = require('./online');
const ACTIVA = 'd9:torneo:activa', VISTO = 'd9:torneo:visto', ORDEN = 'd9:torneo:orden', ESTADOS = 'd9:torneo:estados', AUTO = 'd9:torneo:auto', MIRA = 'd9:torneo:mira', AHORA = 'd9:torneo:v', MANDOS = (p) => 'd9:torneo:mandos:' + p, HAY = (p) => 'd9:torneo:hay:' + p, NOCHES = (l) => 'd9:torneo:noches:' + l, LISTAS = { real: 'd9:torneo:1', prueba: 'd9:torneo:prueba' };      // de qué lista leen los servers: la última que se publicó
const { redis: tubo } = require('./chat');      // varios comandos en una sola llamada

async function redis(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('sin base');
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json(); if (!r.ok || j.error) throw new Error('redis');
  return j.result;
}
const simulado = (id) => /^0{6}/.test(String(id));      // los jugadores simulados del ensayo: Steam ID falso que empieza con ceros
const nombre = (s) => String(s || '').replace(/\^[0-9]/g, '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 32) || 'Jugador de Steam';

// Partidos sorteados. El día de juego termina a las 08:00 del día siguiente (hora de Chile): un partido de las 00:30 es de la noche anterior.
const noche = () => new Date(Date.now() - 8 * 3600e3).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const texto = (x, n) => String(x || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
function limpiaPartidos(L) {
  if (!Array.isArray(L) || !L.length || L.length > 200) return null;
  const par = (P) => Array.isArray(P) && P.length === 2 && P.every((j) => j && /^[0-9a-f]{20}$/.test(j.sh)) ? P.map((j) => ({ n: nombre(j.n), sh: j.sh })) : null;
  const R = L.map((m) => { const mapas = m && m.mapas == null ? null : m && Array.isArray(m.mapas) && m.mapas.length === 3 && m.mapas.every((x) => /^[a-z0-9_-]{2,40}$/.test(x)) ? m.mapas : NaN, rojo = par(m && m.rojo), azul = par(m && m.azul);
    if (!rojo || !azul || Number.isNaN(mapas) || !/^\d{4}-\d{2}-\d{2}$/.test(m.fecha) || !/^\d{2}:\d{2}$/.test(m.hora) || !/^[a-z0-9]{4,20}$/.test(m.clave) || !(m.mapa == null || /^[a-z0-9_-]{2,40}$/.test(m.mapa))) return null;
    return { fecha: m.fecha, hora: m.hora, server: texto(m.server, 30), puerto: Number.isInteger(m.puerto) && m.puerto > 1023 && m.puerto < 65536 ? m.puerto : null, fase: texto(m.fase, 30), clave: m.clave, mapa: m.mapa || null, ...(mapas ? { mapas } : {}), rojo, azul }; });
  return R.includes(null) ? null : R;
}
function misPartidos(guardado, sh, sirven = (p) => p) {
  let g; try { g = JSON.parse(guardado); } catch { g = null; } if (!g) return [];
  const hoy = noche(), dentro = (P) => P.some((j) => j.sh === sh), nom = (P) => P.map((j) => j.n);
  return sirven(g.p).filter((m) => m.fecha >= hoy && (dentro(m.rojo) || dentro(m.azul)))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora < '08' ? 1 : 0) - (b.hora < '08' ? 1 : 0) || a.hora.localeCompare(b.hora))
    .map((m) => ({ fecha: m.fecha, hora: m.hora, server: m.server, puerto: m.puerto, fase: m.fase, mapa: m.mapa || null, ...(m.mapas ? { mapas: m.mapas } : {}), rojo: nom(m.rojo), azul: nom(m.azul), ...(m.fecha === hoy ? { clave: m.clave } : {}) }));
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
    cfg: { topePareja: c.topePareja, base: c.base === 'elo' || c.base === 'motor' ? c.base : 'skill', desde: c.desde, hasta: c.hasta, minutos: c.minutos, formato: texto(c.formato, 120), servers: c.servers.map((x) => texto(x, 30)), mapas: (Array.isArray(c.mapas) ? c.mapas : []).filter((x) => /^[a-z0-9_-]{2,40}$/.test(x)).slice(0, 40) },
    jugadores: J.map((j) => ({ n: nombre(j.n), sh: j.sh, s: j.s, f: j.f })), parejas: P, grupos: G,
    partidos: M.map((m, id) => ({ id, fase: m.fase, dia: new Date(m.dia).toISOString(), hora: m.hora, srv: texto(m.srv, 30), tarde: !!m.tarde, ...(m.fase === 'G' ? { g: m.g, j: m.j, A: m.A, B: m.B } : { k: m.k | 0 }) })) };
}
// Partidas de Estadísticas entre dos parejas del torneo: { id, f: fecha, a, b: número de pareja, ra, rb }
function buscaResultados(S, C) {
  const de = new Map(), pon = (p, i) => de.set(p.map((k) => C.jugadores[k].sh).sort().join(), i); C.P.forEach((x, i) => pon(x.p, i));
  const par = (E) => de.get(E.map((j) => j.sh).sort().join());
  return PARTIDAS.filter((m) => Date.parse(m.date) >= S.t && Date.parse(m.date) >= Date.parse(S.inicio) - 12 * 3600e3).map((m) => ({ id: m.id, f: m.date, a: par(m.red), b: par(m.blue), ra: m.scoreRed, rb: m.scoreBlue })).filter((r) => r.a != null && r.b != null);
}

// ===== Cambios de parejas: quién no llegó y qué parejas nuevas se armaron =====
const FALTA = 'falta', NUEVA = 'nueva';
// Hora real de un partido. Uno de las 00:30 es de la noche anterior, como en el plugin del server
function horaDe(m) {
  const f = new Date(m.dia).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }), h = Date.parse(`${f}T${m.hora}:00Z`) + (m.hora < '08' ? 864e5 : 0);
  const local = new Date(h).toLocaleString('sv-SE', { timeZone: 'America/Santiago' }).replace(' ', 'T') + 'Z'; return h + (h - Date.parse(local));
}
// El repechaje del viernes: juegan entre ellas las parejas que se armaron con jugadores que quedaron solos. Con 1, contra el mejor tercero que quedó fuera (B sale de las tablas);
// con 2 o 3, todas contra todas y pasa 1; con 4 o más, dos grupos y pasa la primera de cada uno. ids: de la pareja más fuerte a la más débil. Va igual en torneo.js (ultimo-round).
// Usa primero los últimos servers: los primeros quedan para los partidos de grupos atrasados.
function repechaje(ids, c) {
  const n = ids.length, [h, x] = c.desde.split(':').map(Number), srv = c.servers.map((y) => y.split(':')[0].trim()), M = [], ocup = [];
  const pone = (g, A, B, desde) => { let k = desde; for (;; k++) { const o = ocup[k] = ocup[k] || []; if (o.filter((m) => m).length < srv.length && !o.some((m) => m.A === A || (B != null && m.B === A) || m.A === B || m.B === B)) break; }
    const t = h * 60 + x + k * c.minutos, m = { fase: 'R', g, A, B, hora: String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), srv: srv[srv.length - 1 - ocup[k].length] }; ocup[k].push(m); M.push(m); };
  if (n === 1) pone(0, ids[0], null, 2);      // deja dos turnos para los atrasados: de ellos puede depender quién es el tercero
  if (n < 2) return M;
  const G = n < 4 ? [ids.slice()] : [ids.filter((y, k) => k % 4 === 0 || k % 4 === 3), ids.filter((y, k) => k % 4 === 1 || k % 4 === 2)], J = [];
  G.forEach((L, g) => { if (L.length % 2) L.push(null); for (let j = 0; j < L.length - 1; j++) { for (let k = 0; k < L.length / 2; k++) { const A = L[k], B = L[L.length - 1 - k]; if (A != null && B != null) J.push([j, g, A, B]); } L.splice(1, 0, L.pop()); } });
  J.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, g, A, B]) => pone(g, A, B, 0));
  return M;
}
// Cuándo es el repechaje: el viernes del torneo. null si no hay (un ensayo de una noche, o unas llaves que se llenan solo con los dos primeros de cada grupo)
function viernes(S, ini) {
  const dia = new Date(Date.parse(S.inicio) + 4 * 864e5).toISOString(), corte = horaDe({ dia, hora: '18:00' });
  return S.llave > 2 * S.grupos.length && Math.min(...S.partidos.map((m, k) => (m.fase === 'G' ? Infinity : ini[k]))) > horaDe({ dia, hora: S.cfg.desde }) ? { dia, corte } : null;
}
// Cada pareja: p = [jugador, jugador], no cambia nunca · fuera: desde qué hora ya no juega · sale / m: quién no llegó y a qué partido · solo: quién quedó esperando compañero · paso: la pareja nueva donde sigue · nueva: cuándo se formó
// Las parejas nuevas van después de las del sorteo, y sus partidos después de los del sorteo.
function aplica(S, E) {
  const ini = S.partidos.map(horaDe), jugadores = S.jugadores.slice(), P = S.parejas.map((p) => ({ p: p.slice(), solo: null, sale: null, m: null, fuera: null, paso: null, nueva: null })), quienes = new Set(), V = viernes(S, ini);
  const rep = () => { if (!V) return []; const sum = (i) => P[i].p.reduce((a, j) => a + jugadores[j].s, 0); return repechaje(P.map((x, i) => i).filter((i) => P[i].nueva).sort((a, b) => sum(b) - sum(a) || a - b), S.cfg).map((m, k) => ({ id: S.partidos.length + k, dia: V.dia, tarde: false, ...m })); };
  const hora = (id) => (id < ini.length ? ini[id] : horaDe(rep()[id - ini.length] || { dia: V.dia, hora: S.cfg.desde }));
  E.forEach((e) => {
    if (e.k === FALTA) { const x = P.find((y) => (y.fuera == null || (y.solo === e.j && y.m === e.m)) && y.p.includes(e.j)); quienes.add(e.j); if (!x) return;
      if (x.fuera == null) { x.fuera = hora(e.m); x.sale = e.j; x.m = e.m; x.solo = x.p.find((j) => j !== e.j); } else x.solo = null; }
    else { if (e.x) jugadores.push(e.x); [e.p, e.q].forEach((i) => { if (i != null) { P[i].solo = null; P[i].paso = P.length; } });
      P.push({ p: [e.s, e.e], solo: null, sale: null, m: null, fuera: null, paso: null, nueva: e.t }); }
  });
  const R = rep(); return { ini: [...ini, ...R.map(horaDe)], jugadores, P, quienes, rep: R, corte: V && V.corte };
}
// De los partidos mandados a los jugadores, los que siguen en pie: los de dos parejas que todavía juegan
function vigentes(p, C) {
  const par = (sh) => sh.sort().join(), V = new Set(C.P.filter((x) => x.fuera == null).map((x) => par(x.p.map((k) => C.jugadores[k].sh))));
  return p.filter((m) => V.has(par(m.rojo.map((j) => j.sh))) && V.has(par(m.azul.map((j) => j.sh))));
}

// Pone al día el calendario de los servers y las claves programadas de los jugadores, si algo cambió. → { v, c: el calendario que leen los servers } o null si no hay
const pares = (plano) => { const o = {}; for (let i = 0; i < (plano || []).length; i += 2) { try { o[plano[i]] = JSON.parse(plano[i + 1]); } catch { /* fila dañada */ } } return o; };
async function alDia(LISTA, guarda = []) {
  const K = (x) => LISTA + ':' + x, r = (await tubo([...guarda, ['GET', K('sorteo')], ['GET', K('calendario')], ['LRANGE', K('cambios'), '0', '-1'], ['HGETALL', K('resultados')], ['HGETALL', K('mano')], ['HGETALL', K('pc')], ['GET', K('calendario:v')], ['GET', ACTIVA]])).slice(guarda.length);
  const S = r[0] && JSON.parse(r[0]), g = r[1] && JSON.parse(r[1]); if (!S || !g || g.c.sorteo !== S.semilla) return null;
  const E = (r[2] || []).map((x) => JSON.parse(x)), C = aplica(S, E), R = pares(r[3]), nuevos = buscaResultados(S, C).filter((x) => !R[x.id]);
  if (nuevos.length) { await redis(['HSET', K('resultados'), ...nuevos.flatMap((x) => [String(x.id), JSON.stringify(x)])]); nuevos.forEach((x) => { R[x.id] = x; }); }
  if (cal.repechaje(g.c, S, C)) await redis(['SET', K('calendario'), JSON.stringify(g)]);
  const M = cal.estado(S, C, { mano: pares(r[4]), pc: cal.dePC(r[5], S.semilla), resultados: Object.values(R).sort((x, y) => Date.parse(x.f) - Date.parse(y.f)) }), c = cal.arma(g.c, C, M), v = cal.version(c);
  if (v !== r[6]) {
    const cual = LISTA === LISTAS.real ? 'real' : 'prueba', N = {}; c.partidos.forEach((m) => { const t = horaDe({ dia: m.fecha + 'T15:00:00Z', hora: m.hora }); if (!N[m.fecha] || t < N[m.fecha]) N[m.fecha] = t; });
    const L = c.partidos.map((m, i) => ({ ...m, ya: M[i] && M[i].ra != null })).filter((m) => m.rojo && m.azul);
    const todos = L.length ? limpiaPartidos(L.map(manda)) : [], faltan = L.length && L.some((m) => !m.ya) ? limpiaPartidos(L.filter((m) => !m.ya).map(manda)) : [], A = avisos.agenda(vigentes(faltan || [], C)), KA = LISTA + avisos.AVISOS, KR = LISTA + avisos.RELOJ;
    await tubo([['SET', K('calendario:v'), v], ['SET', NOCHES(cual), JSON.stringify(N)], ...(r[7] === cual ? [['SET', AHORA, v]] : []), ...(todos ? [['SET', K('partidos'), JSON.stringify({ t: Date.now(), p: todos })], ['DEL', KA, KR], ...(A.length ? [['HSET', KA, ...A], ['ZADD', KR, ...avisos.horas(vigentes(faltan, C))]] : [])] : [])]);
  }
  return { v, c, M };
}
// Un partido del calendario como lo reciben los jugadores
const jug = (p) => p.jugadores.map((j) => ({ n: j.nombre, sh: j.sh })), manda = (m) => ({ fecha: m.fecha, hora: m.hora, server: m.server, puerto: m.puerto || PUERTOS[m.server] || null, fase: m.fase, clave: m.clave, mapa: m.mapa, ...(m.mapas ? { mapas: m.mapas } : {}), rojo: jug(m.rojo), azul: jug(m.azul) });
const PUERTOS = { 'Multi-Mod': 27962, 'Multi-Mod 1': 27962, 'Multi-Mod 2': 27964, 'Multi-Mod 3': 27965, Privado: 27963 };
// Automático (Enrique, 2026-12-30: «que sea más rápida y automática»): cada noche con partidos, los 4 servers se encienden solos 15 minutos antes del primero
// y se apagan solos 10 minutos después del último. Viene apagado (Enrique, 2026-12-30: «dejemos manual el modo torneo desde la página»): un admin lo prende con { accion: 'auto', si: true }, y lo que ordena a mano manda siempre.
const ANTES = 15 * 60e3, DESPUES = 10 * 60e3, SOLO = 'la pagina', lee = (x) => (x ? JSON.parse(x) : null), ponOrden = (o) => ['SET', ORDEN, JSON.stringify(o)];
async function encendido() {      // → { orden, mira, hoy: si esta noche se juega }
  const [o, auto, real, prueba, mira] = await redis(['MGET', ORDEN, AUTO, NOCHES('real'), NOCHES('prueba'), MIRA]), N = noche(); let orden = lee(o);
  const cual = lee(real)?.[N] ? 'real' : 'prueba', ini = lee(cual === 'real' ? real : prueba)?.[N];
  if (auto === '1' && !(orden && orden.noche === N)) {
    if (ini && Date.now() >= ini - ANTES) { orden = { noche: N, encendido: true, por: SOLO, solo: true, hora: Date.now() / 1000 }; await tubo([ponOrden(orden), ['SET', ACTIVA, cual]]); }
  }
  return { orden, mira: !!mira, hoy: !!ini };
}
async function apagado(orden, auto, x) {      // x: alDia() · → la orden, con el apagado si ya se jugó todo lo de esta noche
  if (!x || auto !== '1' || !orden || !orden.encendido || orden.fijo || orden.noche !== noche()) return orden;
  const H = x.c.partidos.flatMap((m, i) => (m.fecha === orden.noche ? [x.M[i]] : [])), fin = H.length > 0 && H.every((m) => m && m.ra != null); let o = orden;
  if (!fin && !orden.fin) return orden;
  if (!fin) { o = { ...orden }; delete o.fin; } else if (!orden.fin) o = { ...orden, fin: Date.now() }; else if (Date.now() - orden.fin >= DESPUES) o = { noche: orden.noche, encendido: false, por: SOLO, solo: true, hora: Date.now() / 1000 }; else return orden;
  await redis(ponOrden(o)); return o;
}
// Lo que cuenta un server de sí mismo, revisado: p partido llamado · j jugando · f quiénes faltan · h hasta qué hora se los espera · c están los 4 · s partidos ya jugados de la serie · m marcador · g cuánta gente hay. hechos: cómo salieron sus últimos comandos
function limpiaEstado(e, hechos) {
  const ent = (x, b) => (Number.isInteger(x) && x >= 0 && x <= b ? x : null), dos = (x) => (Array.isArray(x) && x.length === 2 && x.every((y) => ent(y, 99) != null) ? x : null);
  return { t: Date.now(), on: e.on === true, p: ent(e.p, 500) || null, j: e.j === true, ver: ent(e.ver, 99) || 1, ...(Array.isArray(e.f) ? { f: e.f.slice(0, 4).map((n) => texto(n, 40)) } : {}), ...(Number.isFinite(e.h) && e.h > 0 ? { h: Math.round(e.h) } : {}), ...(e.c === true ? { c: true } : {}),
    hechos: (Array.isArray(hechos) ? hechos : []).slice(-8).flatMap((h) => (h && Number.isInteger(h.n) ? [{ n: h.n, ok: h.ok === true, t: texto(h.t, 200) }] : [])),
    ...(Array.isArray(e.s) && e.s.length < 6 && e.s.every(dos) && e.s.length ? { s: e.s } : {}), ...(dos(e.m) ? { m: e.m } : {}), ...(ent(e.g, 64) != null ? { g: e.g } : {}) };
}
// Los comandos desde la página. Cada uno sale una sola vez de la cola; el que nadie tomó en 2 minutos ya no vale
const VALE = 120e3, vivos = (L) => (L || []).map(lee).filter((x) => x && Date.now() - x.t < VALE).map(({ n, que, v, por }) => ({ n, que, v, por }));
function mando(que, v) {      // → el valor revisado, o undefined si no sirve
  const ent = (x, a, b) => (Number.isInteger(x) && x >= a && x <= b ? x : undefined);
  if (['siguiente', 'pausa', 'seguir', 'cortar'].includes(que)) return null;
  if (que === 'espera') return ent(v, 1, 60); if (que === 'repetir') return ent(v, 1, 500);
  if (que === 'uno') return Array.isArray(v) && v.length === 2 && v.every((x) => ent(x, 0, 30) != null) && v[0] !== v[1] ? v : undefined;
  if (que === 'mapa') return /^[a-z0-9_-]{2,40}$/.test(v) ? v : undefined;
  if (que === 'sacar' || que === 'aviso') return texto(v, que === 'aviso' ? 140 : 40) || undefined;
}
// Lo que piden los servers. Sin sesión: con la clave del PC
async function delPc(req, fin) {
  if (!esDelPc(req)) return fin(403, { error: 'clave incorrecta' });
  let c; try { c = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { c = null; }
  if (!c || !Number.isInteger(c.puerto)) return fin(400, { error: 'Falta el puerto.' });
  if (c.solo === 'orden') return fin(200, await encendido());
  const P = String(c.puerto), [junto] = await tubo([['MGET', ORDEN, ACTIVA, AUTO, MIRA, AHORA, HAY(P)], ...(c.estado && typeof c.estado === 'object' ? [['HSET', ESTADOS, P, JSON.stringify(limpiaEstado(c.estado, c.hechos))]] : [])]);
  const [oo, act, auto, mira, v, hay] = junto, orden = lee(oo), va = { orden, mira: !!mira, mandos: hay ? vivos((await tubo([['DEL', HAY(P)], ['LPOP', MANDOS(P), '10']]))[1]) : [] };      // la cola se lee solo si hay algo: así cada pregunta le cuesta un comando a la base
  if (c.solo === 'mando') return fin(200, { ...va, v });
  const activa = LISTAS[act], nada = { ...va, v: null, calendario: null }; if (!activa) return fin(200, nada);
  const [s, e] = await tubo([['GET', activa + ':sorteo'], ['LRANGE', activa + ':cambios', '0', '-1']]), S = s && JSON.parse(s); if (!S) return fin(200, nada);
  const guarda = [['SET', VISTO, JSON.stringify({ t: Date.now(), semilla: S.semilla })]];      // la fila de este server se reemplaza entera: si un admin borró un resultado con !torneo repetir, aquí también se borra
  if (c.sorteo === S.semilla && Array.isArray(c.resultados)) guarda.push(['HSET', activa + ':pc', P, JSON.stringify(cal.filas(c.resultados, S, aplica(S, (e || []).map((x) => JSON.parse(x)))))]);
  const x = await alDia(activa, guarda); await avisos.reloj(tubo, (u, va) => Promise.all(va.map((k) => push.clave(tubo, u, k)))).catch(() => {});      // si se definió un cruce a última hora, la clave sale en el momento
  va.orden = await apagado(orden, auto, x);
  return fin(200, x ? { ...va, v: x.v, calendario: c.tengo === x.v ? null : { ...x.c, generado: new Date().toISOString() } } : { ...va, v: null, calendario: null });
}

let mirando = 0;
async function api(req, res) {
  const fin = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'private, no-store'); res.end(JSON.stringify(obj)); };
  if (req.method === 'POST' && req.headers['x-d9-clave']) { try { return await delPc(req, fin); } catch { return fin(502, { error: 'No se pudo guardar o leer.' }); } }
  const q = new URL(req.url, 'http://x').searchParams, s = readSession(req), admin = esAdmin(s);
  const pide = q.get('prueba') || '', prueba = !!pide, verAdmin = q.get('admin') === '1', ENLACE = 'd9:torneo:prueba:enlace';
  const leeEnlace = async () => { const v = await redis(['GET', ENLACE]), e = v ? JSON.parse(v) : null; return e && e.v > Date.now() ? e : null; };
  if (verAdmin && !admin) return fin(403, { error: 'Esto es solo para los administradores del torneo.' });
  if (prueba && !admin) {      // un invitado al ensayo entra con el código del enlace
    if (!/^[0-9a-f]{16}$/.test(pide)) return fin(403, { error: 'Esto es solo para los administradores del torneo.' });
    let e; try { e = await leeEnlace(); } catch { return fin(502, { error: 'No se pudo guardar o leer. Intenta de nuevo.' }); }
    if (!e || e.c !== pide) return fin(403, { error: 'Este enlace de ensayo ya no sirve. Pídele uno nuevo a un admin.' });
  }
  const LISTA = prueba ? 'd9:torneo:prueba' : 'd9:torneo:1', CERRADA = LISTA + ':cerrada', PARTIDOS = LISTA + ':partidos', SORTEO = LISTA + ':sorteo', RESULT = LISTA + ':resultados', MANO = LISTA + ':mano', CAMBIOS = LISTA + ':cambios', PC = LISTA + ':pc', CALENDARIO = LISTA + ':calendario', CALV = LISTA + ':calendario:v', AVISOS = LISTA + avisos.AVISOS, AVISADOS = LISTA + avisos.AVISADOS, RELOJ = LISTA + avisos.RELOJ;
  const agenda = async (p) => { const A = avisos.agenda(p); await tubo([['DEL', AVISOS, RELOJ], ...(A.length ? [['HSET', AVISOS, ...A], ['ZADD', RELOJ, ...avisos.horas(p)]] : [])]); };      // a quién le toca cada clave por el chat, y a qué hora
  const leeCambios = async () => ((await redis(['LRANGE', CAMBIOS, '0', '-1'])) || []).map((x) => JSON.parse(x));
  const leeSorteo = async () => { const v = await redis(['GET', SORTEO]); return v ? JSON.parse(v) : null; };
  const leer = async () => {
    const [plano, cerrada] = await Promise.all([redis(['HGETALL', LISTA]), redis(['GET', CERRADA])]), L = [];
    for (let i = 0; i < (plano || []).length; i += 2) { try { L.push({ id: plano[i], ...JSON.parse(plano[i + 1]) }); } catch { /* fila dañada: no se muestra */ } }
    L.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    // CERRADA: '1' la cerró un admin · '0' un admin la reabrió después de CIERRA, y queda abierta hasta que la cierre a mano · nada: manda el reloj
    const t = Date.now(), cierra = prueba || cerrada === '0' ? null : CIERRA;
    return { L, cierra, estado: cerrada === '1' || (cierra && t >= cierra) ? 'cerrada' : prueba || t >= ABRE ? 'abierta' : 'antes' };
  };
  const fila = (x) => { const sh = huella(x.id); return { n: x.n, t: x.t, ...(conocidos.has(sh) ? { sh } : {}), ...(x.s != null ? { s: x.s } : {}), ...(verAdmin ? { id: x.id, huella: sh, ...(x.cal && x.s != null ? { cal: 1 } : {}), ...(x.sim ? { sim: 1 } : {}) } : {}) }; };
  // el sorteo publicado y sus resultados. sh de cada jugador: solo si ya está en el ranking
  const publico = async () => { const [S, E] = await Promise.all([leeSorteo(), leeCambios()]); if (!S) return {}; const C = aplica(S, E);
    const plano = (await redis(['HGETALL', RESULT])) || [], R = new Map(); for (let i = 0; i < plano.length; i += 2) R.set(plano[i], JSON.parse(plano[i + 1]));
    const nuevos = buscaResultados(S, C).filter((r) => !R.has(String(r.id))); if (nuevos.length) { await redis(['HSET', RESULT, ...nuevos.flatMap((r) => [String(r.id), JSON.stringify(r)])]); nuevos.forEach((r) => R.set(String(r.id), r)); }
    const pm = (await redis(['HGETALL', MANO])) || [], mano = {}; for (let i = 0; i < pm.length; i += 2) { const { por, ...x } = JSON.parse(pm[i + 1]); mano[pm[i]] = verAdmin ? { ...x, por } : x; }
    const [pp, cg, vi] = await tubo([['HGETALL', PC], ...(verAdmin ? [['GET', CALENDARIO], ['GET', VISTO]] : [])]), pc = cal.dePC(pp, S.semilla), g = cg && JSON.parse(cg), visto = vi && JSON.parse(vi);
    const servers = g && g.c.sorteo === S.semilla ? { t: g.t, semilla: S.semilla, firma: g.firma, claves: g.c.partidos.map((m) => m.clave), visto: visto && visto.semilla === S.semilla ? visto.t : null } : null;
    const yo = s ? C.jugadores.findIndex((j) => j.sh === huella(s.sid)) : -1, mio = yo < 0 || C.quienes.has(yo) ? -1 : C.P.findIndex((x) => x.fuera == null && x.p.includes(yo)), ver = (j) => verAdmin || conocidos.has(j.sh) ? j : { n: j.n, s: j.s, f: j.f };
    const cambios = E.length ? { ini: C.ini, extra: C.jugadores.slice(S.jugadores.length).map(ver), parejas: C.P, rep: C.rep, corte: C.corte, lista: E.map((e) => ({ k: e.k, t: e.t, ...(e.k === FALTA ? { j: e.j, m: e.m } : { p: e.p, q: e.q, s: e.s, e: e.e }), ...(verAdmin ? { por: e.por } : {}) })) } : null;
    return { sorteo: { ...S, jugadores: S.jugadores.map((j) => conocidos.has(j.sh) ? j : { n: j.n, s: j.s, f: j.f }) }, resultados: [...R.values()].sort((x, y) => Date.parse(x.f) - Date.parse(y.f)), mano, pc, ...(verAdmin ? { servers } : {}), cambios, afuera: yo >= 0 && C.quienes.has(yo), solo: yo >= 0 && !!C.corte && Date.now() < C.corte && C.P.some((x) => x.solo === yo), miPareja: mio < 0 ? null : mio, sirven: (p) => (E.length ? vigentes(p, C) : p) }; };
  // cómo está cada server. Con esto, además, los servers saben que un admin está mirando y preguntan más seguido
  const maquinas = async () => { const avisa = Date.now() - mirando > 15e3; if (avisa) mirando = Date.now();
    const [[o, auto, v, activa], est] = await tubo([['MGET', ORDEN, AUTO, CALV, ACTIVA], ['HGETALL', ESTADOS], ...(avisa ? [['SET', MIRA, '1', 'EX', '60']] : [])]); return { v: v || null, maquinas: { orden: lee(o), auto: auto === '1', activa: activa || null, estados: pares(est) } }; };
  const responde = async () => { const [{ L, estado, cierra }, guardado, { sirven, ...sorteo }, enlace, equipos] = await Promise.all([leer(), s ? redis(['GET', PARTIDOS]) : null, publico(), prueba && verAdmin ? leeEnlace() : null, s && !verAdmin ? redis(['HLEN', push.PUSH(avisos.codigo(s.sid))]) : 0]), k = s ? L.findIndex((x) => x.id === s.sid) : -1;
    const maq = verAdmin ? await maquinas() : null;
    const conAviso = verAdmin && L.length ? await tubo(L.map((x) => ['EXISTS', push.PUSH(avisos.codigo(x.id))])) : [];      // los admins ven quién tiene los avisos activados
    return fin(200, { ahora: Date.now(), abre: ABRE, cierra, estado, cupos: CUPOS, prueba, sesion: s ? { n: nombre(s.n), sh: huella(s.sid), admin } : null, yo: k < 0 ? null : k, inscritos: L.map((x, i) => (conAviso[i] ? { ...fila(x), av: 1 } : fila(x))), equipos: equipos || 0, ...(prueba && verAdmin ? { enlace } : {}), ...(maq || {}), ...sorteo,
      ...(guardado ? { partidos: sorteo.afuera ? [] : misPartidos(guardado, huella(s.sid), sirven), ...(verAdmin ? { mandados: JSON.parse(guardado).t } : {}) } : {}) }); };
  try {
    if (req.method === 'GET') return verAdmin && q.get('solo') === 'estado' ? fin(200, { ahora: Date.now(), ...await maquinas() }) : await responde();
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
    // Torneos futuros guardados en «Configurar torneo»: los ven y editan todos los admins. No tocan la inscripción ni el torneo en curso
    if (accion === 'configs' || accion === 'guardarconfig' || accion === 'borrarconfig') {
      const CONFIGS = 'd9:torneo:configs', idOk = (x) => /^[a-z0-9]{8}$/.test(x || '');
      if (accion === 'guardarconfig') {
        const g = c.config; if (!g || typeof g !== 'object' || Array.isArray(g) || !idOk(g.id) || typeof g.nombre !== 'string' || !g.nombre.trim()) return fin(400, { error: 'La configuración no es válida.' });
        const v = JSON.stringify({ ...g, por: nombre(s.n), t: Date.now() }); if (v.length > 12000) return fin(413, { error: 'La configuración es demasiado larga. Acorta la lista de jugadores.' });
        if (Number(await redis(['HLEN', CONFIGS])) >= 40 && !(await redis(['HGET', CONFIGS, g.id]))) return fin(409, { error: 'Ya hay 40 torneos guardados. Borra uno primero.' });
        await redis(['HSET', CONFIGS, g.id, v]);
      }
      if (accion === 'borrarconfig') { if (!idOk(c.id)) return fin(400, { error: 'La configuración no es válida.' }); await redis(['HDEL', CONFIGS, c.id]); }
      const p = (await redis(['HGETALL', CONFIGS])) || [], configs = []; for (let i = 1; i < p.length; i += 2) { try { configs.push(JSON.parse(p[i])); } catch { /* fila dañada: no se muestra */ } }
      return fin(200, { configs: configs.sort((a, b) => b.t - a.t) });
    }
    if (accion === 'cerrar') { await redis(['SET', CERRADA, '1']); return await responde(); }
    if (accion === 'abrir') { if (await leeSorteo()) return fin(409, { error: 'El sorteo ya está publicado. Quítalo antes de reabrir las inscripciones.' }); await redis(!prueba && Date.now() >= CIERRA ? ['SET', CERRADA, '0'] : ['DEL', CERRADA]); return await responde(); }
    if (accion === 'enlace' && prueba) { const v = Date.now() + 10 * 864e5; await redis(['SET', ENLACE, JSON.stringify({ c: crypto.randomBytes(8).toString('hex'), v }), 'EX', String(10 * 86400)]); return await responde(); }
    if (accion === 'cerrarenlace' && prueba) { await redis(['DEL', ENLACE]); return await responde(); }
    // Ensayo con jugadores simulados (kike, 2026-12-29): solo en la lista de prueba. No tienen Steam ni chat: no les llega nada
    if (accion === 'simulados' && prueba) {
      const J = Array.isArray(c.jugadores) ? c.jugadores.slice(0, 40) : [], { L } = await leer(), t = Date.now();
      if (!J.length || !J.every((j) => j && typeof j.n === 'string' && Number.isFinite(j.s) && j.s >= 0 && j.s <= 2000)) return fin(400, { error: 'Los jugadores simulados no vienen completos.' });
      const libre = L.filter((x) => simulado(x.id)).length, filas = J.flatMap((j, i) => [String(libre + i + 1).padStart(17, '0'), JSON.stringify({ n: 'Sim ' + nombre(j.n).slice(0, 27), t: t + i, s: Math.round(j.s), sim: 1 })]);
      await redis(['HSET', LISTA, ...filas]); return await responde();
    }
    if (accion === 'vaciar' && prueba) { await redis(['DEL', NOCHES('prueba'), LISTA, CERRADA, PARTIDOS, SORTEO, RESULT, MANO, CAMBIOS, PC, CALENDARIO, CALV, AVISOS, AVISADOS, RELOJ]); return await responde(); }
    if (accion === 'sorteo') {
      const S = limpiaSorteo(c.sorteo); if (!S) return fin(400, { error: 'El sorteo no viene completo. Sortea de nuevo o recarga la página.' });
      const { L, estado } = await leer(); if (estado !== 'cerrada') return fin(409, { error: 'Cierra las inscripciones antes de publicar el sorteo.' });
      const ins = new Set(L.map((x) => huella(x.id))); if (new Set(S.jugadores.map((j) => j.sh)).size !== S.jugadores.length || !S.jugadores.every((j) => ins.has(j.sh))) return fin(409, { error: 'El sorteo tiene jugadores que no están en esta lista. Lleva la lista al sorteo otra vez.' });
      const antes = await leeSorteo(); if (antes && antes.semilla === S.semilla) { S.t = antes.t; if (JSON.stringify([antes.jugadores.map((j) => j.sh), antes.parejas, antes.grupos]) !== JSON.stringify([S.jugadores.map((j) => j.sh), S.parejas, S.grupos])) return fin(409, { error: 'Este sorteo no es igual al publicado, aunque tenga la misma semilla. Quítalo de /torneos antes de publicar este.' }); } else if (prueba ? new Date(S.inicio).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }) < noche() : Date.parse(S.inicio) < Date.now()) return fin(409, { error: 'La fecha de inicio ya pasó. Cámbiala en Ajustes y sortea otra vez.' }); else await redis(['DEL', RESULT, MANO, CAMBIOS, PC, CALENDARIO, CALV, ...(antes ? [PARTIDOS, AVISOS, RELOJ] : [])]);      // las claves del sorteo anterior ya no sirven
      await redis(['SET', SORTEO, JSON.stringify(S)]); return await responde();
    }
    if (accion === 'borrarsorteo') { await redis(['DEL', NOCHES(prueba ? 'prueba' : 'real'), SORTEO, RESULT, MANO, CAMBIOS, PC, CALENDARIO, CALV, PARTIDOS, AVISOS, RELOJ]); return await responde(); }
    if (accion === 'orden') {
      if (c.encendido === true) {      // solo si esta noche hay algo que jugar: si no, los servers quedarían cerrados para todos
        const g = await redis(['GET', CALENDARIO]), hoy = noche(); if (!g || !JSON.parse(g).c.partidos.some((m) => m.fecha === hoy)) return fin(409, { error: 'Esta noche no hay partidos en el calendario publicado.' });
        await redis(['SET', ACTIVA, prueba ? 'prueba' : 'real']);
      }
      const o = lee(await redis(['GET', ORDEN])), fijo = c.encendido === true && o && o.solo && !o.encendido && o.noche === noche();      // se habían apagado solos y un admin los vuelve a encender: quedan así hasta que él los apague
      await redis(ponOrden({ noche: noche(), encendido: c.encendido === true, por: nombre(s.n), hora: Date.now() / 1000, ...(fijo ? { fijo: true } : {}) })); return await responde();
    }
    if (accion === 'auto') { await redis(['SET', AUTO, c.si === false ? '0' : '1']); return await responde(); }
    if (accion === 'mando') {
      const v = mando(c.que, c.v); if (!Object.values(PUERTOS).includes(c.puerto) || v === undefined) return fin(400, { error: 'Ese comando no viene completo. Recarga la página.' });
      const n = await redis(['INCR', 'd9:torneo:mandos:n']); await tubo([['RPUSH', MANDOS(c.puerto), JSON.stringify({ n, t: Date.now(), que: c.que, v, por: nombre(s.n) })], ['EXPIRE', MANDOS(c.puerto), '180'], ['SET', HAY(c.puerto), '1', 'EX', '180'], ['SET', MIRA, '1', 'EX', '60']]); return fin(200, { n });
    }
    if (accion === 'repetir') {      // vuelve a jugarse: sin el resultado puesto a mano y sin el que cerró el server, que lo borra también en su PC
      const S = await leeSorteo(), f = (await redis(['HGETALL', PC])) || [], donde = []; if (!S || !Number.isInteger(c.id)) return fin(404, { error: 'Ese partido no está en el sorteo publicado.' });
      for (let i = 0; i < f.length; i += 2) { const R = lee(f[i + 1]) || []; if (R.some((x) => x.id === c.id && x.q === S.semilla)) donde.push([f[i], R.filter((x) => x.id !== c.id)]); }
      const n = donde.length ? await redis(['INCR', 'd9:torneo:mandos:n']) : null;
      await tubo([['HDEL', MANO, String(c.id)], ...donde.flatMap(([p, R]) => [['HSET', PC, p, JSON.stringify(R)], ['RPUSH', MANDOS(p), JSON.stringify({ n, t: Date.now(), que: 'repetir', v: c.id + 1, por: nombre(s.n) })], ['EXPIRE', MANDOS(p), '180'], ['SET', HAY(p), '1', 'EX', '180']])]);
      await alDia(LISTA); return await responde();
    }
    if (accion === 'calendario') {
      const S = await leeSorteo(); if (!S) return fin(409, { error: 'Primero publica el sorteo.' });
      const v = await redis(['GET', CALENDARIO]), g = v ? JSON.parse(v) : null, x = cal.limpia(c.calendario, S, g && g.c); if (!x) return fin(400, { error: 'El calendario no viene completo. Recarga la página.' });
      await redis(['SET', CALENDARIO, JSON.stringify({ t: Date.now(), firma: texto(c.firma, 40), por: nombre(s.n), c: x })]); await redis(['SET', ACTIVA, prueba ? 'prueba' : 'real']);
      await alDia(LISTA); await avisos.reloj(tubo, (u, va) => Promise.all(va.map((k) => push.clave(tubo, u, k)))).catch(() => {}); return await responde();
    }
    if (accion === 'resultado' || accion === 'quitarresultado') {
      const S = await leeSorteo(), C = S && aplica(S, await leeCambios()), m = S && Number.isInteger(c.id) ? [...S.partidos, ...C.rep][c.id] : null; if (!m) return fin(404, { error: 'Ese partido no está en el sorteo publicado.' });
      if (accion === 'quitarresultado') { await redis(['HDEL', MANO, String(c.id)]); await alDia(LISTA); return await responde(); }
      const par = (x) => Number.isInteger(x) && x >= 0 && x < C.P.length, grupo = m.fase === 'G' || m.fase === 'R', r = (x) => Number.isInteger(x) && x >= 0 && x <= 30;
      if (!par(c.a) || !par(c.b) || c.a === c.b || (grupo && (m.A !== c.a || (m.B != null && m.B !== c.b)))) return fin(400, { error: 'Las parejas no son las de ese partido. Actualiza la página.' });
      if (!r(c.ra) || !r(c.rb) || (c.ra === c.rb && !(c.wo === true && c.ra === 0 && grupo))) return fin(400, { error: 'El marcador no sirve: tiene que ganar una pareja.' });
      if (['2', 'F'].includes(m.fase) && (Math.max(c.ra, c.rb) !== 2 || Math.min(c.ra, c.rb) > 1)) return fin(400, { error: 'Es una serie al mejor de 3: el marcador es 2-0 o 2-1.' });
      await redis(['HSET', MANO, String(c.id), JSON.stringify({ a: c.a, b: c.b, ra: c.ra, rb: c.rb, wo: c.wo === true, t: Date.now(), por: nombre(s.n) })]); await alDia(LISTA); return await responde();
    }
    if (accion === FALTA || accion === NUEVA || accion === 'deshacer') {
      const S = await leeSorteo(); if (!S) return fin(409, { error: 'Todavía no hay un sorteo publicado.' });
      const E = await leeCambios(), { jugadores, P, rep, corte } = aplica(S, E), t = Date.now(), ent = (x, n) => Number.isInteger(x) && x >= 0 && x < n, cerrado = corte && t >= corte; let e;
      if (c.van !== E.length) return fin(409, { error: 'Otro admin hizo un cambio recién. Actualiza y revisa de nuevo.' });
      const claves = async (L) => { const g = await redis(['GET', PARTIDOS]); if (g) await agenda(vigentes(JSON.parse(g).p, aplica(S, L))); };      // a los que ya no juegan un partido no les llega su clave
      if (accion === 'deshacer') {
        const u = E[E.length - 1]; if (!u) return await responde();
        if (u.k === NUEVA && cerrado) return fin(409, { error: 'El repechaje quedó fijo el viernes a las 18:00: esa pareja ya no se puede deshacer.' });
        await redis(['RPOP', CAMBIOS]); await claves(E.slice(0, -1)); await alDia(LISTA); return await responde();
      }
      if (accion === FALTA) {
        const i = ent(c.j, jugadores.length) ? P.findIndex((x) => (x.fuera == null || (x.solo === c.j && x.m === c.m)) && x.p.includes(c.j)) : -1, M = [...S.partidos, ...rep], m = ent(c.m, M.length) ? M[c.m] : null;
        if (i < 0 || !m || ((m.fase === 'G' || (m.fase === 'R' && m.B != null)) && m.A !== i && m.B !== i)) return fin(400, { error: 'Ese jugador no juega ese partido. Actualiza la página.' });
        if (m.fase === 'R' && !cerrado) return fin(409, { error: 'El repechaje queda fijo el viernes a las 18:00. Marca quién no llegó después de esa hora.' });
        e = { k: FALTA, j: c.j, m: c.m };
      } else {
        if (!corte) return fin(409, { error: 'Este torneo no tiene repechaje: no se arman parejas nuevas.' });
        if (cerrado) return fin(409, { error: 'Las parejas nuevas se arman hasta el viernes a las 18:00.' });
        const solo = (i) => ent(i, P.length) && P[i].solo != null; if (!solo(c.p)) return fin(400, { error: 'Ese jugador ya no está solo. Actualiza la página.' });
        if (c.q != null) { if (!solo(c.q) || c.q === c.p) return fin(400, { error: 'Ese jugador ya no está solo. Actualiza la página.' });
          e = { k: NUEVA, p: c.p, q: c.q, s: P[c.p].solo, e: P[c.q].solo };
        } else {
          const x = c.x || {}, usado = jugadores.findIndex((j) => j.sh === x.sh), { L } = await leer();
          if (!L.some((y) => huella(y.id) === x.sh) || (usado >= 0 && P.some((y) => y.p.includes(usado)))) return fin(400, { error: 'Ese suplente no está inscrito o ya jugó en una pareja.' });
          if (![x.s, x.f].every((v) => Number.isFinite(v) && v >= 0 && v <= 2000)) return fin(400, { error: 'Ese suplente todavía no tiene skill. Pónselo en «Inscritos reales».' });
          e = { k: NUEVA, p: c.p, q: null, s: P[c.p].solo, e: usado >= 0 ? usado : jugadores.length, ...(usado >= 0 ? {} : { x: { n: nombre(x.n), sh: x.sh, s: x.s, f: x.f } }) };
        }
      }
      e = { ...e, t, por: nombre(s.n) }; await redis(['RPUSH', CAMBIOS, JSON.stringify(e)]); if (e.k === FALTA) await claves([...E, e]); await alDia(LISTA);
      return await responde();
    }
    if (accion === 'partidos') {
      const p = limpiaPartidos(c.partidos); if (!p) return fin(400, { error: 'Los partidos no vienen completos. Sortea de nuevo o recarga la página.' });
      await redis(['SET', PARTIDOS, JSON.stringify({ t: Date.now(), p })]); await agenda(p); await avisos.reloj(tubo, (u, va) => Promise.all(va.map((k) => push.clave(tubo, u, k)))).catch(() => {}); return await responde();      // las que ya tocan salen enseguida
    }
    if (accion === 'clave') {
      const x0 = Number.isInteger(c.id) ? ((await alDia(LISTA)) || { c: { partidos: [] } }).c.partidos[c.id] : null, p = limpiaPartidos([x0 && x0.rojo && x0.azul ? manda(x0) : c.partido]); if (!p) return fin(400, { error: 'Ese partido todavía no tiene las dos parejas.' });      // id: el partido del calendario publicado
      const m = p[0], x = avisos.texto(m), quien = new Map((await leer()).L.map((y) => [huella(y.id), y.id])), enviados = [], faltan = [], sinAviso = [];
      for (const j of [...m.rojo, ...m.azul]) {
        const id = quien.get(j.sh); if (id && simulado(id)) continue; if (!id) { faltan.push(j.n); continue; }      // a los simulados del ensayo no se les manda nada
        const u = avisos.codigo(id); await tubo([...avisos.mensaje(u, x), ['SADD', AVISADOS, avisos.partido(m) + '|' + j.sh], ['EXPIRE', AVISADOS, avisos.DIAS30]]); enviados.push(j.n);
        if (!await push.clave(tubo, u, avisos.partido(m))) sinAviso.push(j.n);
      }
      return fin(200, { enviados, faltan, sinAviso });
    }
    if ((accion === 'quitar' || accion === 'skill') && /^\d{17}$/.test(String(c.id))) {
      if (accion === 'quitar') { await redis(['HDEL', LISTA, c.id]); return await responde(); }
      const v = await redis(['HGET', LISTA, c.id]); if (!v) return fin(404, { error: 'Ese jugador no está inscrito.' });
      const o = JSON.parse(v); delete o.cal; if (c.s === null) delete o.s; else { if (!Number.isInteger(c.s) || c.s < 0 || c.s > 594) return fin(400, { error: 'El skill va de 0 a 594.' }); o.s = c.s; if (c.cal === true) o.cal = 1; }
      await redis(['HSET', LISTA, c.id, JSON.stringify(o)]); return await responde();
    }
    return fin(400, { error: 'Acción desconocida.' });
  } catch { return fin(502, { error: 'No se pudo guardar o leer. Intenta de nuevo.' }); }
}
module.exports = { api, esAdmin, repechaje, aplica };

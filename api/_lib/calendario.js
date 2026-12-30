// El calendario del torneo para los 4 servers, sin copiar archivos (Enrique, 2026-12-29).
//   1. La administración lo sube al publicar el sorteo, y otra vez si algo cambia: horas, servers, mapas, claves de todos los partidos (también los que todavía no tienen parejas) y handicap.
//   2. Los servers (torneo.py, en ultimo-round) lo piden con la clave del PC y mandan los resultados que cerraron. Aquí se calcula quién pasa y se llenan los cruces.
//   3. Con cada cambio se reprograman las claves de los jugadores (avisos.js): también salen solas las de las semifinales y la final.
// Tiene claves: nunca sale en la respuesta pública. estado() hace lo mismo que ponSorteo(), llenaLlaves() y avanza() de torneo.js (ultimo-round): si cambia uno, cambia el otro.
const crypto = require('crypto');
const SERIES = ['2', 'F'], ORDEN = ['8', '4', '2', 'F'], META = (m) => (SERIES.includes(m.fase) ? 2 : 10), esR = (m) => m.fase === 'R';
const diaCL = (f) => new Date(f).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const siembra = (n) => { let s = [1, 2]; while (s.length < n) { const m = s.length * 2 + 1; s = s.flatMap((x) => [x, m - x]); } return s; };

// Los partidos del sorteo S con sus parejas y marcadores. C: aplica(S, cambios). mano y pc: { id: {a, b, ra, rb, wo} }. resultados: los de Estadísticas. ahora: en milisegundos
function estado(S, C, { mano = {}, pc = {}, resultados = [], ahora = Date.now() }) {
  const M = [...S.partidos, ...C.rep].map((m, id) => ({ A: null, B: null, ...m, id, ra: null, rb: null, ini: C.ini[id], ...(esR(m) && C.rep.length === 1 && m.B == null ? { uno: true } : {}) }));
  const P = C.P.map((x) => ({ ...x, sum: x.p.reduce((a, j) => a + C.jugadores[j].s, 0) })), espera = !!C.corte && ahora < C.corte && P.some((x) => x.solo != null || x.nueva);
  const tabla = (ids, L) => { const F = {}; ids.forEach((id) => { F[id] = { id, g: 0, rf: 0, rc: 0 }; });
    L.filter((m) => m.ra != null).forEach((m) => { if (m.B == null) { F[m.A].g++; return; } const a = F[m.A], b = F[m.B]; a.rf += m.ra; a.rc += m.rb; b.rf += m.rb; b.rc += m.ra; if (m.ra > m.rb) a.g++; else if (m.rb > m.ra) b.g++; });
    return Object.values(F).sort((x, y) => y.g - x.g || (y.rf - y.rc) - (x.rf - x.rc) || y.rf - x.rf || P[y.id].sum - P[x.id].sum); };
  const llena = () => {
    if (M.some((m) => m.fase === 'G' && m.ra == null) || espera) return;
    const prim = M.filter((m) => m.fase === { 16: '8', 8: '4', 4: '2' }[S.llave]); if (prim[0].A != null) return;
    // la que quedó fuera antes de las llaves no entra. La que falla ya en las llaves conserva su lugar y pierde ese partido por W.O.: los cruces no se rehacen
    const parte = Math.min(...prim.map((m) => m.ini)), salio = (id) => P[id].fuera && P[id].fuera < parte;
    const fuera = [], T1 = S.grupos.map((g, gi) => tabla(g, M.filter((m) => m.fase === 'G' && m.g === gi)).filter((x) => !salio(x.id) || !fuera.push(x))), cmp = (x, y) => y.g - x.g || (y.rf - y.rc) - (x.rf - x.rc) || y.rf - x.rf;
    const cl = []; for (let pos = 0; T1.some((t) => t[pos]); pos++) cl.push(...T1.map((t) => t[pos]).filter(Boolean).sort(cmp));
    const n = P.filter((x) => x.nueva).length, R = M.filter(esR), uno = R.length === 1 && R[0].uno ? R[0] : null, corta = S.llave - (n >= 4 ? 2 : n ? 1 : 0);
    if (uno && uno.B == null && uno.ra == null) { if (cl[corta]) uno.B = cl[corta].id; else { uno.ra = 10; uno.rb = 0; uno.wo = uno.auto = true; } }
    if (R.some((m) => m.ra == null)) return;
    const TR = [...new Set(R.map((m) => m.g))].sort().map((g) => { const L = R.filter((m) => m.g === g); return tabla([...new Set(L.flatMap((m) => [m.A, m.B]))].filter((x) => x != null), L).filter((x) => P[x.id].nueva && !salio(x.id)); });
    const gan = TR.map((t) => t[0]).filter((x) => x && (x.g > 0 || (!uno && x.rf > 0))), otros = uno ? [] : TR.flatMap((t) => t.slice(1));
    const pasan = [...cl.slice(0, corta), ...gan, ...cl.slice(corta), ...otros, ...fuera].slice(0, S.llave).map((x) => x.id), o = siembra(S.llave);
    prim.forEach((m, k) => { m.A = pasan[o[2 * k] - 1]; m.B = pasan[o[2 * k + 1] - 1]; });
  };
  const avanza = () => { for (let i = 0; i < ORDEN.length - 1; i++) { const A = M.filter((m) => m.fase === ORDEN[i]), B = M.filter((m) => m.fase === ORDEN[i + 1]); if (!A.length || !B.length) continue;
    A.forEach((m, k) => { if (m.ra == null) return; const w = m.ra > m.rb ? m.A : m.B, d = B[Math.floor(k / 2)]; if (k % 2) d.B = w; else d.A = w; }); } };
  const pierde = (id, m) => !!P[id].fuera && m.ini >= P[id].fuera;
  const porWO = (m) => { if (m.ra != null || m.A == null || m.B == null) return false; const a = pierde(m.A, m), b = pierde(m.B, m); if ((!a && !b) || (a && b && m.fase !== 'G' && !esR(m))) return false; m.ra = a ? 0 : META(m); m.rb = b ? 0 : META(m); m.wo = m.auto = true; return true; };
  const pon = () => { for (let otra = true; otra;) { otra = false; llena(); avanza(); for (const m of M) { const x = [mano[m.id], pc[m.id]].find((y) => y && m.A === y.a && m.B === y.b); if (x && m.ra == null) { m.ra = x.ra; m.rb = x.rb; m.wo = x.wo; m.mano = true; otra = true; } else if (porWO(m)) otra = true; } } };
  for (const r of resultados) {
    pon(); const n = diaCL(Date.parse(r.f) - 8 * 3600e3), m = M.find((y) => !y.usado && (y.ra == null || y.mano) && y.A != null && y.B != null && ((y.A === r.a && y.B === r.b) || (y.A === r.b && y.B === r.a)) && diaCL(y.dia) <= n); if (!m) continue;
    if (m.mano) { m.usado = META(m) === 10; continue; }
    const s = m.A === r.a ? [r.ra, r.rb] : [r.rb, r.ra]; if (META(m) === 10) { m.usado = true; [m.ra, m.rb] = s; continue; }
    (m.det = m.det || []).push(s); const g = [0, 1].map((k) => m.det.filter((x) => x[k] > x[1 - k]).length); if (Math.max(...g) >= 2) { m.usado = true; [m.ra, m.rb] = g; }
  }
  pon(); return M;
}

const texto = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n), HUELLA = /^[0-9a-f]{20}$/, MAPA = /^[a-z0-9_-]{2,40}$/, CLAVE = /^[a-z0-9]{4,20}$/;
// El calendario que sube la administración, revisado campo por campo. antes: el que estaba guardado. Las claves de un mismo sorteo no cambian: los jugadores ya pueden tenerlas. null si no sirve
function limpia(c, S, antes) {
  const total = S.partidos.length, puerto = (x) => (Number.isInteger(x) && x > 1023 && x < 65536 ? x : null);
  if (!c || c.sorteo !== S.semilla || ![c.inscritos, c.servers, c.partidos].every(Array.isArray) || c.inscritos.length > 200 || c.servers.length > 12 || c.partidos.length < total) return null;
  const jug = (j) => (j && HUELLA.test(j.sh) ? { nombre: texto(j.nombre, 40), sh: j.sh, handicap: Number.isInteger(j.handicap) && j.handicap >= 5 && j.handicap <= 100 ? j.handicap : 100 } : null);
  const par = (p) => { if (p == null) return null; const J = Array.isArray(p.jugadores) && p.jugadores.length === 2 ? p.jugadores.map(jug) : [null]; return Number.isInteger(p.pareja) && !J.includes(null) ? { pareja: p.pareja, jugadores: J } : NaN; };
  const viejas = antes && antes.sorteo === c.sorteo ? antes.partidos : [];
  const partidos = c.partidos.slice(0, total).map((m, i) => { if (!m || m.id !== i + 1 || !/^\d{4}-\d{2}-\d{2}$/.test(m.fecha) || !/^\d{2}:\d{2}$/.test(m.hora) || !CLAVE.test(m.clave) || !MAPA.test(m.mapa) || (m.mapas != null && !(Array.isArray(m.mapas) && m.mapas.length === 3 && m.mapas.every((x) => MAPA.test(x))))) return null;
    const rojo = par(m.rojo), azul = par(m.azul); if (Number.isNaN(rojo) || Number.isNaN(azul)) return null;
    const x = { id: m.id, fase: texto(m.fase, 30), grupo: m.grupo == null ? null : texto(m.grupo, 2), fecha: m.fecha, hora: m.hora, server: texto(m.server, 30), puerto: puerto(m.puerto), clave: m.clave, mapa: m.mapa, ...(m.mapas ? { mejorDe: 3, mapas: m.mapas } : {}), rojo, azul, resultado: null };
    if (viejas[i]) x.clave = viejas[i].clave; return x; });
  if (partidos.includes(null)) return null;
  return { torneo: texto(c.torneo, 60), version: 2, sorteo: S.semilla, zona: 'America/Santiago', formato: texto(c.formato, 120), rounds: 10, minutos: Number.isInteger(c.minutos) ? c.minutos : 35, mapaR: MAPA.test(c.mapaR) ? c.mapaR : partidos[0].mapa,
    inscritos: c.inscritos.filter((j) => j).map((j) => ({ nombre: texto(j.nombre, 40), sh: HUELLA.test(j.sh) ? j.sh : null })), servers: c.servers.map((x) => ({ nombre: texto(x && x.nombre, 30), puerto: puerto(x && x.puerto), admin: null })), partidos: [...partidos, ...viejas.slice(total)] };
}
// Los equipos de una pareja, con el nombre y el handicap que traía el calendario
function equipos(c, C) {
  const J = new Map(); c.partidos.forEach((m) => [m.rojo, m.azul].forEach((p) => p && p.jugadores.forEach((j) => J.set(j.sh, j))));
  return (id) => (id == null ? null : { pareja: id + 1, jugadores: C.P[id].p.map((k) => J.get(C.jugadores[k].sh) || { nombre: C.jugadores[k].n, sh: C.jugadores[k].sh, handicap: 100 }) });
}
// Los partidos del repechaje no estaban en el sorteo: se agregan aquí, con su propia clave, cuando se forman las parejas nuevas. Un partido que sigue igual conserva la suya. true si algo cambió
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789', nueva = () => [...crypto.randomBytes(6)].map((x) => LETRAS[x % LETRAS.length]).join('');
function repechaje(c, S, C) {
  const n = S.partidos.length, par = equipos(c, C), antes = c.partidos.slice(n), que = (m) => JSON.stringify([m.fecha, m.hora, m.server, m.rojo && m.rojo.pareja, m.azul && m.azul.pareja]);
  const R = C.rep.map((m, k) => { const x = { id: n + k + 1, fase: 'Repechaje', grupo: null, fecha: diaCL(m.dia), hora: m.hora, server: m.srv, puerto: null, clave: '', mapa: c.mapaR, rojo: par(m.A), azul: par(m.B), resultado: null }, v = antes.find((y) => que(y) === que(x)); x.clave = v ? v.clave : nueva(); return x; });
  if (JSON.stringify(R) === JSON.stringify(antes)) return false; c.partidos = [...c.partidos.slice(0, n), ...R]; return true;
}
// El que leen los servers: el guardado, con los cruces y resultados al día. Sin los que quedaron fuera. Un resultado que solo está en Estadísticas no se pone: si un admin manda a repetir un partido, se tiene que poder jugar de nuevo
function arma(c, C, M) {
  const par = equipos(c, C), sale = new Set([...C.quienes].map((k) => C.jugadores[k].sh)), { mapaR, ...resto } = c;
  return { ...resto, inscritos: c.inscritos.filter((j) => !j.sh || !sale.has(j.sh)), partidos: c.partidos.map((x, i) => { const m = M[i]; return m ? { ...x, rojo: par(m.A), azul: par(m.B), resultado: m.ra != null && (m.mano || m.auto) ? { rojo: m.ra, azul: m.rb } : null } : x; }) };
}
// Lo que cerraron los servers, por partido: { id: {a, b, ra, rb, wo, det?} }. plano: el hash puerto → filas. Si dos servers cerraron el mismo, vale el último
function dePC(plano, semilla) {
  const R = {}; for (let i = 1; i < (plano || []).length; i += 2) { let L; try { L = JSON.parse(plano[i]); } catch { L = []; } L.forEach((x) => { if (x.q === semilla && (!R[x.id] || x.f > R[x.id].f)) R[x.id] = x; }); }
  return Object.fromEntries(Object.entries(R).map(([id, { a, b, ra, rb, wo, det }]) => [id, { a, b, ra, rb, wo, ...(det ? { det } : {}) }]));
}
// Las filas que manda un server, revisadas. total: cuántos partidos hay. Las que no sirven se botan
function filas(L, S, C) {
  const ent = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, M = [...S.partidos, ...C.rep];
  return (Array.isArray(L) ? L.slice(0, 200) : []).flatMap((x) => { const m = x && ent(x.id, 1, M.length) && M[x.id - 1]; if (!m || !ent(x.a, 1, C.P.length) || !ent(x.b, 1, C.P.length) || x.a === x.b || !ent(x.ra, 0, 30) || !ent(x.rb, 0, 30) || x.ra === x.rb) return [];
    const serie = META(m) === 2; if (serie && (Math.max(x.ra, x.rb) !== 2 || Math.min(x.ra, x.rb) > 1)) return [];
    const det = serie && Array.isArray(x.det) && x.det.length === x.ra + x.rb && x.det.every((d) => Array.isArray(d) && d.length === 2 && d.every((y) => ent(y, 0, 30))) ? x.det : null;
    return [{ q: S.semilla, id: x.id - 1, a: x.a - 1, b: x.b - 1, ra: x.ra, rb: x.rb, wo: x.wo === true, f: texto(x.f, 19), ...(det ? { det } : {}) }]; });
}
const version = (c) => crypto.createHash('sha1').update(JSON.stringify(c)).digest('hex').slice(0, 12);
module.exports = { estado, limpia, repechaje, arma, dePC, filas, version };

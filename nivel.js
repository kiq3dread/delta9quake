// Nivel de skill, rango, arquetipo y hexágono. ÚNICO lugar con los 6 atributos y sus fórmulas: lo usan stats.html, simulador.html y jugar.html.
// (Los íconos de los tipos, PSI, siguen siendo copia de stats.html.) Al cambiar algo aquí, subir el ?v= en las tres páginas.
// Clan Arena: D9NV.preparar(stats.json) · D9NV.de(id) → {v, t, sc, est, prov, tipo, arq, rar} · D9NV.placa(d) · D9NV.icono(d, px) · D9NV.hex(d, color)
// D9NV.detalle(atributo, id) → los datos que forman ese atributo: [{n: nombre, w: peso, nota, s: 1 a 99, t: el suyo, med: la mitad del servidor}]
// Otro modo (stats.html): D9NV.medir(jugadores con los datos de ese modo) → {de, grupo, promedio, detalle, crudo}
window.D9NV = (() => {
let PROM = {};
const K0 = '#0e1014';
const PSI = {
  francotirador:`<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 1.5v6.5M12 16v6.5M1.5 12H8M16 12h6.5" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>`,
  electricista:`<path d="M13.5 1.5L4 14h6.5l-1.5 8.5L19 10h-6.5z" fill="currentColor"/>`,
  artillero:`<path d="M14 4c3.4-1.3 6.2-1.2 7-.4s.9 3.6-.4 7l-7.4 7.4-6.6-6.6z" fill="currentColor"/><path d="M6.4 11.6L3 12l-1.5 3 4.4.6zM12.4 17.6L12 21l-3 1.5-.6-4.4z" fill="currentColor" opacity=".75"/><circle cx="15.6" cy="8.4" r="1.7" fill="${K0}"/>`,
  todoterreno:`<path d="M12 1.5l2.4 8.1 8.1 2.4-8.1 2.4L12 22.5l-2.4-8.1L1.5 12l8.1-2.4z" fill="currentColor"/>`,
  asesino:`<path d="M12 2.5c-4.7 0-8 3.2-8 7.6 0 2.6 1.2 4.4 3 5.5V19.5h2.4v-2.2h1.4v2.2h2.4v-2.2h1.4v2.2H17v-3.9c1.8-1.1 3-2.9 3-5.5 0-4.4-3.3-7.6-8-7.6z" fill="currentColor"/><circle cx="8.7" cy="10.6" r="2.1" fill="${K0}"/><circle cx="15.3" cy="10.6" r="2.1" fill="${K0}"/><path d="M12 12.9l-1.3 2.1h2.6z" fill="${K0}"/>`,
  demoledor:`<path d="M12 1l2.1 5.6 5.2-3.1-2.3 5.6 5.9.8-5 3.3 3.9 4.6-5.8-.6.2 6L12 19l-4.2 4.2.2-6-5.8.6 3.9-4.6-5-3.3 5.9-.8-2.3-5.6 5.2 3.1z" fill="currentColor"/>`,
  muralla:`<path d="M12 1.5l8.5 3.2v6.8c0 5.2-3.6 9.2-8.5 11-4.9-1.8-8.5-5.8-8.5-11V4.7z" fill="currentColor"/><path d="M12 5v14.5M6.5 10.5h11" stroke="${K0}" stroke-width="1.6" opacity=".55"/>`,
  ablandador:`<path d="M2.5 7.8L9 3l4.8 4.8-2.1 2.1 9.8 9.8-2.3 2.3-9.8-9.8-2.1 2.1z" fill="currentColor"/>`,
  ojo:`<path d="M1 12s4.2-7.5 11-7.5S23 12 23 12s-4.2 7.5-11 7.5S1 12 1 12z" fill="currentColor"/><circle cx="12" cy="12" r="4" fill="${K0}"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>`,
  impresionante:`<path d="M12 1.5l3.1 6.9 7.4.8-5.6 5 1.6 7.3L12 17.8l-6.5 3.7 1.6-7.3-5.6-5 7.4-.8z" fill="currentColor"/>`,
  talisman:`<path d="M6.5 2.5h11v2h4V7c0 2.8-2.1 5-4.8 5.3A5.6 5.6 0 0113.3 16v2.2H17v3.3H7v-3.3h3.7V16a5.6 5.6 0 01-3.4-3.7C4.6 12 2.5 9.8 2.5 7V4.5h4zm11 4.3v3.4c1.2-.4 2-1.6 2-3V6.8zM6.5 6.8h-2v.4c0 1.4.8 2.6 2 3z" fill="currentColor"/>`,
  pro:`<path d="M1.8 7.5l5.6 4.2L12 3.5l4.6 8.2 5.6-4.2-2.4 13H4.2z" fill="currentColor"/><path d="M12 11.2l3.6 6.3H8.4z" fill="none" stroke="${K0}" stroke-width="1.7" stroke-linejoin="round"/>`,
  nuevo:`<path d="M9 9a3 3 0 115.2 2c-.9.9-2.2 1.4-2.2 3v.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/>`
};
const SK_TIERS = [
  {min:0,   n:'Novato',   c:'#b8743c', c2:'#7a4a22'},
  {min:100, n:'Soldado',  c:'#d5dbe3', c2:'#8b939e'},
  {min:200, n:'Veterano', c:'#ffcc33', c2:'#b8860b'},
  {min:300, n:'Élite',    c:'#5fe3f0', c2:'#1f8fa0'},
  {min:400, n:'Maestro',  c:'#c08bff', c2:'#6c3fc4'},
  {min:500, n:'Leyenda',  c:'#ff5a3d', c2:'#a3170b'}];
const skTier = v => SK_TIERS.reduce((t, x) => v >= x.min ? x : t, SK_TIERS[0]);
const pctl = (arr, v) => { if (v == null || !arr.length) return null; let lo = 0, eq = 0; arr.forEach(x => { if (x < v) lo++; else if (x === v) eq++; });
  return Math.max(1, Math.min(99, Math.round(100 * (lo + eq/2) / arr.length))); };
// ===== Los 6 atributos (desde el 2026-12-22): Ataque, Defensa, Destreza, Inteligencia, Agilidad y Aura =====
// sub = qué es, en corto · mide = lo mismo, hablándole al jugador. Cada uno junta 2 o 3 datos del servidor (c) con su peso (w). f = el dato, más alto es mejor; t = cómo se escribe; real = lo que se muestra si no es f.
// 1) cada dato se compara con los jugadores de 30+ rondas (1 a 99); 2) se promedian con su peso; 3) ese promedio se compara otra vez (1 a 99).
const MINR = 30, MINENC = 50, NEUTRO = 50;        // rondas para ser parte de la comparación · encuentros grabados para medir Agilidad (unas 12 rondas) · lo que vale Agilidad sin medir
const nu = (v, d = 0, s = '') => v == null || !isFinite(v) ? '—' : v.toLocaleString('es-CL', {minimumFractionDigits: d, maximumFractionDigits: d}) + s;
const porR = (p, x) => p.rounds ? x / p.rounds : null;
const med10 = (p, ks) => p.rounds ? 10 * ks.reduce((t, k) => t + ((p.medals || {})[k] || 0), 0) / p.rounds : null;
const mov = (p, k) => p.mov && p.mov.e >= MINENC ? p.mov[k] : null;
const reparto = p => { const v = Object.values(p.weapons || {}).map(w => w.kills || 0).filter(x => x > 0), t = v.reduce((a, b) => a + b, 0);
  return t < 5 ? (p.rounds ? 0 : null) : -v.reduce((a, x) => a + (x/t) * Math.log(x/t), 0) / Math.log(7); };      // 0 = una sola arma · 1 = las 7 por igual
function punteria(p, X) {                         // con cada arma, contra quienes usan esa misma arma: así no gana el que solo usa las fáciles
  let t = 0, s = 0; for (const k in X.armas) { const w = (p.weapons || {})[k], l = X.armas[k]; if (!w || !(w.kills >= 5) || l.length < 6) continue; const q = Math.min(w.kills, 60); t += q; s += q * pctl(l, w.acc); }
  return t ? s / t : pctl(X.acc, p.acc);
}
const RX = [
  {k:'atk', n:'Ataque', ic:'⚔', col:'#ff6a3d', sub:'daño y kills por ronda', mide:'Cuánto daño haces y a cuántos botas en cada ronda.', c:[
    {w:.6, n:'Daño por ronda', f:p => porR(p, p.dmg), t:v => nu(v)},
    {w:.4, n:'Kills por ronda', f:p => porR(p, p.kills), t:v => nu(v, 2)}]},
  {k:'def', n:'Defensa', ic:'🛡', col:'#4e8dff', sub:'muere poco y cuesta botarlo', mide:'Qué tan poco mueres y cuánto les cuesta botarte.', c:[
    {w:.6, n:'Muertes por ronda', nota:'menos es mejor', f:p => p.rounds ? -p.deaths / p.rounds : null, t:v => nu(-v, 2)},
    {w:.4, n:'Daño que aguanta por muerte', f:p => p.rounds ? p.dmgTaken / Math.max(1, p.deaths) : null, t:v => nu(v)}]},
  {k:'des', n:'Destreza', ic:'🎯', col:'#5ef08a', sub:'puntería con cada arma', mide:'Qué tan buena es tu puntería con cada arma que usas.', c:[
    {w:.7, n:'Puntería por arma', nota:'contra quienes usan la misma arma', f:punteria, t:v => nu(v, 0, ' de 99')},
    {w:.3, n:'Medallas de puntería', nota:'cada 10 rondas: Impressive, Accuracy, Midair, Headshot, Perforated', f:p => med10(p, ['IMPRESSIVE', 'ACCURACY', 'MIDAIR', 'HEADSHOT', 'PERFORATED']), t:v => nu(v, 1)}]},
  {k:'int', n:'Inteligencia', ic:'🧠', col:'#c08bff', sub:'elige bien la pelea y el arma', mide:'Si eliges bien cuándo pelear y con qué arma.', c:[
    {w:.4, n:'Daño hecho vs recibido', nota:'sobre 100% gana el intercambio', f:p => p.dmgTaken ? p.dmg / p.dmgTaken : null, t:v => nu(100 * v, 0, '%')},
    {w:.3, n:'Reparto entre armas', nota:'usa el arma que toca, no siempre la misma', f:reparto, t:v => nu(100 * v, 0, '%')},
    {w:.3, n:'Kills con combo', nota:'cada 10 rondas: remata cambiando de arma', f:p => med10(p, ['COMBOKILL']), t:v => nu(v, 2)}]},
  {k:'agi', n:'Agilidad', ic:'⚡', col:'#3fd8e0', sub:'velocidad de reacción en la pelea', mide:'Qué tan rápido reaccionas en la pelea. Correr por el mapa sin pelear no suma.', c:[      // correr por el mapa sin pelear no suma: la velocidad solo cuenta cerca de un golpe. Pegar primero es lo que más se nota en el daño y el K/D
    {w:.6, n:'Pega primero', nota:'de cada encuentro, cuántas veces da el primer golpe', f:p => mov(p, 'p'), t:v => nu(v, 0, '%')},
    {w:.2, n:'Responde al golpe', nota:'cuando le pegan primero, lo devuelve en menos de 1,5 segundos', f:p => mov(p, 'q'), t:v => nu(v, 0, '%')},
    {w:.2, n:'Velocidad en la pelea', nota:'cuánto de la pelea se mueve más rápido que corriendo', f:p => mov(p, 'f'), t:v => nu(v, 1, '%')}]},
  {k:'aur', n:'Aura', ic:'✦', col:'#ffd23f', sub:'gana partidas y deja momentos épicos', mide:'Cuánto pesas en la partida: victorias y momentos épicos.', c:[
    {w:.6, n:'Victorias', nota:'con pocas partidas pesa menos', f:p => p.rounds ? (p.wins + 3) / (p.wins + p.losses + 6) : null, real:p => p.wins + p.losses ? p.wins / (p.wins + p.losses) : null, t:v => nu(100 * v, 0, '%')},
    {w:.4, n:'Momentos épicos', nota:'cada 10 rondas: Excellent, Perfect, First Frag, Humiliation', f:p => med10(p, ['EXCELLENT', 'PERFECT', 'FIRSTFRAG', 'HUMILIATION']), t:v => nu(v, 1)}]}
];
// Los rasgos del arquetipo: el atributo más alto le da el apellido al tipo de jugador
const EPI = {atk:['Devastador','pega más fuerte que casi todos'], def:['Blindado','cuesta un mundo botarlo'], des:['Certero','no regala disparos'],
  int:['Estratega','elige bien cada pelea'], agi:['Veloz','reacciona antes que casi todos'], aur:['Imponente','pesa en cada partida']};
const media = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
const mitad = v => v.length ? v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)] : null;
// medir(jugadores de un modo, con sus datos de ese modo) → de(p) = {sc: {atk, def, des, int, agi, aur}, v: nivel de skill, est: true si Agilidad no está medida}
function medir(L) {
  const pares = L.filter(p => p.rounds >= MINR), X = {armas: {}, acc: pares.map(p => p.acc).filter(x => x != null)};
  for (const k of ['rg', 'lg', 'rl', 'sg']) X.armas[k] = pares.map(p => (p.weapons || {})[k]).filter(w => w && w.kills >= 5).map(w => w.acc);
  const V = RX.map(a => a.c.map(c => pares.map(p => c.f(p, X)).filter(x => x != null)));
  const parte = (i, j, p) => pctl(V[i][j], RX[i].c[j].f(p, X));
  const crudo = (i, p) => { let t = 0, s = 0; RX[i].c.forEach((c, j) => { const q = parte(i, j, p); if (q != null) { t += c.w; s += c.w * q; } }); return t ? Math.round(1e6 * s / t) / 1e6 : null; };      // redondeado: dos iguales quedan empatados
  const B = RX.map((a, i) => pares.map(p => crudo(i, p)).filter(x => x != null)), I = k => RX.findIndex(a => a.k === k);
  const cierra = f => { const sc = {}; let v = 0, est = false; RX.forEach((a, i) => { let s = pctl(B[i], f(i)); if (s == null && a.k === 'agi') { s = NEUTRO; est = true; } sc[a.k] = s; v += s || 0; }); return {sc, v, est}; };
  return {pares, de: p => p.rounds ? cierra(i => crudo(i, p)) : {sc: {}, v: null, est: false},
    grupo: P => cierra(i => media(P.map(p => crudo(i, p)).filter(x => x != null))),      // un equipo: el promedio de los suyos
    promedio: () => cierra(i => media(B[i])).sc,
    crudo: (k, p) => crudo(I(k), p),
    detalle: (k, p) => RX[I(k)].c.map((c, j) => { const f = c.f(p, X), m = mitad(V[I(k)][j]); return {n: c.n, w: c.w, nota: c.nota || '', s: pctl(V[I(k)][j], f), t: f == null ? '—' : c.t(c.real ? c.real(p) : f), med: m == null ? '—' : c.t(m)}; })};
}
// los ejes medidos, del más alto al más bajo (Agilidad sin medir no compite)
const ejes = d => RX.filter(a => d.sc[a.k] != null && !(d.est && a.k === 'agi')).sort((a, b) => d.sc[b.k] - d.sc[a.k]);
const AGI_NOTA = `Agilidad todavía sin medir: sale de las repeticiones de sus partidas y hacen falta ${MINENC} encuentros grabados (unas 12 rondas). Mientras tanto cuenta como el promedio (${NEUTRO}).`;
const CORTO = {atk: 'ATA', def: 'DEF', des: 'DES', int: 'INT', agi: 'AGI', aur: 'AUR'}, VACIO = {rounds: 0, dmg: 0, dmgTaken: 0, kills: 0, deaths: 0, wins: 0, losses: 0, acc: null, weapons: {}, medals: {}};
let DET = () => [];
const M = new Map(), N = new Map(), limpio = s => String(s || '').replace(/\^[0-9]/g, '').trim().toLowerCase();
function preparar(d) {
  M.clear(); N.clear(); const P = d.playstyles || {types: []}, L = (d.players || []).map(p => ({...VACIO, ...(p.modes || {}).ca, id: p.id, name: p.name, style: p.style}));
  const X = medir(L); PROM = X.promedio(); DET = (k, id) => { const p = L.find(x => x.id === id); return p ? X.detalle(k, p) : []; };
  for (const p of L) {
    const o = {v: null, t: null, sc: {}, est: false, prov: p.rounds < MINR, tipo: null, arq: null, rar: ''}, st = p.style;
    if (st && (st.matches || 0) >= (P.minMatches || 3)) o.tipo = P.types.find(t => t.id === st.primary) || null;
    if (p.rounds >= 10) {
      Object.assign(o, X.de(p)); o.t = skTier(o.v);
      const alto = ejes(o)[0]; if (alto) o.arq = o.tipo ? `${o.tipo.name} ${EPI[alto.k][0]}` : `${EPI[alto.k][0]} sin clase`;
    }
    if (o.tipo) o.rar = ((P.rarities || []).find(r => r.id === o.tipo.rarity) || {}).name || '';
    M.set(p.id, o); if (!N.has(limpio(p.name))) N.set(limpio(p.name), o);
  }
}
const NADA = {v: null, t: null, sc: {}, est: false, prov: true, tipo: null, arq: null, rar: ''};
const placa = (d, rango = true) => d && d.v != null ? `<span class="nv${d.prov ? ' prov' : ''}" style="--c:${d.t.c};--c2:${d.t.c2}" title="${d.t.n} · ${d.v} de skill"><b>${d.v}</b>${rango ? `<i>${d.t.n}</i>` : ''}</span>` : rango ? '<span class="nv nada"><i>Sin nivel</i></span>' : '';
const icono = (d, px = 20) => `<svg class="nvi" width="${px}" height="${px}" viewBox="0 0 24 24" aria-hidden="true" style="color:${d && d.tipo ? d.tipo.color : '#7d8590'}">${PSI[d && d.tipo ? d.tipo.id : 'nuevo'] || PSI.nuevo}</svg>`;
function hex(d, col = '#ff6a3d') {                // el hexágono de atributos, chico
  const pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [(100 + r * Math.cos(a)).toFixed(1), (92 + r * Math.sin(a)).toFixed(1)]; }, pol = f => RX.map((a, i) => pt(i, f(a)).join(',')).join(' ');
  return `<svg class="nvh" viewBox="0 0 200 184" role="img" aria-label="Hexágono: ${RX.map(a => `${a.n} ${d.est && a.k === 'agi' ? 'sin medir' : d.sc[a.k] ?? 'sin datos'}`).join(', ')}">${[20, 40, 60].map(r => `<polygon points="${pol(() => r)}" fill="none" stroke="rgba(255,255,255,${r === 60 ? .4 : .13})"/>`).join('')}
    ${d.v == null ? '' : `<polygon points="${pol(a => .6 * Math.max(4, d.sc[a.k] ?? 0))}" fill="${col}" fill-opacity=".4" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`}
    ${RX.map((a, i) => { const [x, y] = pt(i, 78); return `<text x="${x}" y="${+y - 1}" text-anchor="middle" font-size="12" font-weight="600" fill="#aab1bb">${CORTO[a.k]}</text><text x="${x}" y="${+y + 13}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${d.est && a.k === 'agi' ? '~' : ''}${d.sc[a.k] ?? '–'}</text>`; }).join('')}</svg>`;
}
return {preparar, de: id => M.get(id) || NADA, deNombre: n => N.get(limpio(n)) || null, placa, icono, hex, prom: () => PROM, detalle: (k, id) => DET(k, id), medir, ejes, RX, SK_TIERS, skTier, pctl, EPI, MINR, AGI_NOTA};
})();

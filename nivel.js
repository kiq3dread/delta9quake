// Nivel de skill, rango, arquetipo y hexágono de un jugador en Clan Arena, para usarlos fuera de stats.html (hoy: jugar.html).
// Los íconos, los rangos, los 6 ejes y sus fórmulas son COPIA de stats.html: si allá cambian, hay que cambiarlos aquí.
// Uso: D9NV.preparar(stats.json) · D9NV.de(id) → {v, t, sc, prov, tipo, arq, rar} · D9NV.placa(d) · D9NV.icono(d, px) · D9NV.hex(d, color)
window.D9NV = (() => {
let D = {}; const W = () => D.weaponNames || {};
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
const RX = [
  {k:'atk', n:'Ataque',        sub:'daño por ronda',        f:p => p.rounds ? p.dmg / p.rounds : null},
  {k:'acc', n:'Precisión',     sub:'precisión total',       f:p => p.acc},
  {k:'let', n:'Letalidad',     sub:'kills por ronda',       f:p => p.rounds ? p.kills / p.rounds : null},
  {k:'sur', n:'Supervivencia', sub:'muere poco por ronda',  f:p => p.rounds ? -p.deaths / p.rounds : null},
  {k:'agu', n:'Aguante',       sub:'daño hecho vs recibido',f:p => p.dmgTaken ? p.dmg / p.dmgTaken : null},
  {k:'ver', n:'Versatilidad',  sub:'reparte kills entre armas', f:p => { const v = Object.values(p.weapons||{}).map(w => w.kills||0).filter(x => x>0), t = v.reduce((a,b)=>a+b,0);
      if (t < 5) return null; const h = -v.reduce((a,x) => a + (x/t)*Math.log(x/t), 0); return h / Math.log(Math.max(2, Object.keys(W()).length || 6)); }}
];
const pctl = (arr, v) => { if (v == null || !arr.length) return null; let lo = 0, eq = 0; arr.forEach(x => { if (x < v) lo++; else if (x === v) eq++; });
  return Math.max(1, Math.min(99, Math.round(100 * (lo + eq/2) / arr.length))); };
const EPI = {atk:['Devastador','pega más fuerte que casi todos'], acc:['Preciso','no regala disparos'], let:['Implacable','cierra cada kill'],
  sur:['Inmortal','casi no muere'], agu:['Blindado','gana los intercambios de daño'], ver:['Polivalente','domina todo el arsenal']};
const CORTO = {atk: 'ATA', acc: 'PRE', let: 'LET', sur: 'SUP', agu: 'AGU', ver: 'VER'}, VACIO = {rounds: 0, dmg: 0, dmgTaken: 0, kills: 0, deaths: 0, acc: null, weapons: {}};
const M = new Map(), N = new Map(), limpio = s => String(s || '').replace(/\^[0-9]/g, '').trim().toLowerCase();
function preparar(d) {
  D = d; M.clear(); N.clear(); const P = d.playstyles || {types: []}, L = (d.players || []).map(p => ({...VACIO, ...(p.modes || {}).ca, id: p.id, name: p.name, style: p.style}));
  const pares = L.filter(p => p.rounds >= 30), vals = RX.map(a => pares.map(a.f).filter(x => x != null));
  for (const p of L) {
    const o = {v: null, t: null, sc: {}, prov: p.rounds < 30, tipo: null, arq: null, rar: ''}, st = p.style;
    if (st && (st.matches || 0) >= (P.minMatches || 3)) o.tipo = P.types.find(t => t.id === st.primary) || null;
    if (p.rounds >= 10) {
      let t = 0, k = 0; RX.forEach((a, i) => { const s = pctl(vals[i], a.f(p)); o.sc[a.k] = s; if (s != null) { t += s; k++; } });
      if (k) { o.v = t; o.t = skTier(t); }
      const alto = RX.filter(a => o.sc[a.k] != null).sort((a, b) => o.sc[b.k] - o.sc[a.k])[0]; if (alto) o.arq = o.tipo ? `${o.tipo.name} ${EPI[alto.k][0]}` : `${EPI[alto.k][0]} sin clase`;
    }
    if (o.tipo) o.rar = ((P.rarities || []).find(r => r.id === o.tipo.rarity) || {}).name || '';
    M.set(p.id, o); if (!N.has(limpio(p.name))) N.set(limpio(p.name), o);
  }
}
const NADA = {v: null, t: null, sc: {}, prov: true, tipo: null, arq: null, rar: ''};
const placa = (d, rango = true) => d && d.v != null ? `<span class="nv${d.prov ? ' prov' : ''}" style="--c:${d.t.c};--c2:${d.t.c2}" title="${d.t.n} · ${d.v} de skill"><b>${d.v}</b>${rango ? `<i>${d.t.n}</i>` : ''}</span>` : rango ? '<span class="nv nada"><i>Sin nivel</i></span>' : '';
const icono = (d, px = 20) => `<svg class="nvi" width="${px}" height="${px}" viewBox="0 0 24 24" aria-hidden="true" style="color:${d && d.tipo ? d.tipo.color : '#7d8590'}">${PSI[d && d.tipo ? d.tipo.id : 'nuevo'] || PSI.nuevo}</svg>`;
function hex(d, col = '#ff6a3d') {                // el hexágono de atributos, chico
  const pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [(100 + r * Math.cos(a)).toFixed(1), (92 + r * Math.sin(a)).toFixed(1)]; }, pol = f => RX.map((a, i) => pt(i, f(a)).join(',')).join(' ');
  return `<svg class="nvh" viewBox="0 0 200 184" role="img" aria-label="Hexágono: ${RX.map(a => `${a.n} ${d.sc[a.k] ?? 'sin datos'}`).join(', ')}">${[20, 40, 60].map(r => `<polygon points="${pol(() => r)}" fill="none" stroke="rgba(255,255,255,${r === 60 ? .4 : .13})"/>`).join('')}
    ${d.v == null ? '' : `<polygon points="${pol(a => .6 * Math.max(4, d.sc[a.k] ?? 0))}" fill="${col}" fill-opacity=".4" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`}
    ${RX.map((a, i) => { const [x, y] = pt(i, 78); return `<text x="${x}" y="${+y - 1}" text-anchor="middle" font-size="12" font-weight="600" fill="#aab1bb">${CORTO[a.k]}</text><text x="${x}" y="${+y + 13}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${d.sc[a.k] ?? '–'}</text>`; }).join('')}</svg>`;
}
return {preparar, de: id => M.get(id) || NADA, deNombre: n => N.get(limpio(n)) || null, placa, icono, hex};
})();

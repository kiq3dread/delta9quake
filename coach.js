/* Coach Δ9 (coach.html): mira una partida grabada (rounds/<id>-mov.json) como un técnico y dice qué falló en cada round.
   No dibuja nada: recibe los datos y devuelve números y textos. Las medidas salen de las partidas grabadas en los servers de Delta 9 (ver REF).
   D9COACH.lee(m, d) -> partida · .equipo(partida, lado) -> análisis del equipo
   D9COACH.duos(ids, [partidas]) -> parejas y quién entra primero · .tactica(partida, lado) -> cómo hicieron las jugadas de equipo (TAC: lo medido)
   D9COACH.momentos(partida, análisis, round, lado, {ve, tac}) -> lo bueno y lo malo de ese round, para marcarlo sobre la grabación
   D9COACH.armas(partida, k) -> con qué disparó en cada distancia (PVP: lo que rinde cada arma) · .duelo(partida, lado) -> análisis de un 1 contra 1
   Tiempos en cuadros (40 por segundo); distancias en unidades del juego. */
(function () {
  'use strict';
  const S = 40, VEL = 320, CERCA = 750, COBRO = 4 * S, PELEA = 3 * S, DOBLE = 1.5 * S, VENTAJA = 2 * S;      // VEL: velocidad mediana al correr; CERCA: a más de eso (unos 2 s) casi no alcanzan a vengarte
  // promedios de los equipos de 3 o más en las partidas grabadas del server (27 partidas, 425 rounds con ganador; calculado el 25-12-2026)
  const REF = {rounds: 425, primera: 76, cobroGana: 38, sinCobroGana: 21, doble: 73, dobleAntes: 63, juntosAntes: 47, cerca: {cobra: 19, gana: 36}, lejos: {cobra: 10, gana: 26}, ventaja: {'2-1': 89, '3-2': 81, '4-3': 82, '5-4': 77}, venga: 7};

  // ---------- leer la grabación (mismo formato que simulador.html) ----------
  const L = (s, i) => { const c = s.charCodeAt(i); return (c > 92 ? c - 1 : c) - 35; };
  function posiciones(s) {                                 // una cada 0,2 s: [x, y, z, mirada, pisa, salto]
    const o = []; let a = [0, 0, 0], i = 0;
    while (i < s.length) {
      const salto = s[i] === '~';
      if (salto) { a = [1, 3, 5].map(k => L(s, i + k) * 89 + L(s, i + k + 1) - 4000); i += 7; } else { a = [0, 1, 2].map(k => a[k] + L(s, i + k) - 44); i += 3; }
      const m = L(s, i++); o.push([a[0] * 8, a[1] * 8, a[2] * 8, m % 40 * Math.PI / 20, m >= 40, salto]);
    }
    return o;
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const seg = d => d / VEL;
  const num = (n, d = 1) => n.toFixed(d).replace('.', ',');
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  // Al partir el round, dos jugadores pueden aparecer encima: la grabación anota un telefrag, pero el que «muere» sigue jugando. Esa muerte no cuenta.
  function sinFalsas(e) {
    const actua = (k, q) => e.some(x => x[0] > q + 4 && (x[2] === k && 'hsp'.includes(x[1]) || x[3] === k && (x[1] === 'k' || x[1] === 'h' && x[0] > q + 2 * S)));
    const malas = e.filter(x => x[1] === 'k' && (x[4] === 'tf' && x[0] <= 80 || e.some(y => y[1] === 'k' && y[3] === x[3] && y[0] > x[0])) && actua(x[3], x[0]));
    return malas.length ? e.filter(x => !malas.includes(x) && !(x[1] === 'h' && malas.some(k => k[3] === x[3] && Math.abs(k[0] - x[0]) <= 2 && x[4] === k[4]))) : e;
  }
  function lee(m, d) {
    const orden = [...m.red.map(j => ({...j, lado: 'r'})), ...m.blue.map(j => ({...j, lado: 'b'}))];
    const J = d.p.map(sh => orden.find(j => j.sh === sh) || null);      // jugador por su lugar en la grabación
    const rounds = d.r.map((r, i) => {
      const limpio = sinFalsas(r.e); if (limpio !== r.e) r = {...r, e: limpio};
      const P = r.j.map((s, k) => s && J[k] ? posiciones(s) : null), ids = P.map((p, k) => p ? k : -1).filter(k => k >= 0), rival = (a, b) => a >= 0 && J[a] && J[b] && J[a].lado !== J[b].lado;
      const H = r.e.filter(e => e[1] === 'h' && rival(e[2], e[3])).map(e => ({q: e[0], de: e[2], a: e[3], arma: e[4], d: e[5]}));
      const K = r.e.filter(e => e[1] === 'k' && P[e[3]]).map(e => ({q: e[0], de: e[2], a: e[3], arma: e[4], rival: rival(e[2], e[3])}));
      const cae = {}; K.forEach(k => cae[k.a] = k.q);
      const todos = r.e.filter(e => e[1] === 'h');
      return {i, n: r.n, w: r.w, t: r.t, P, ids, H, K, cae, h: r.h, x: r.x || null, q0: H.length ? H[0].q : 0, crudo: r,
        en: (k, q) => { const p = P[k], x = Math.max(0, Math.min(p.length - 1, q / 8)), a = Math.floor(x), u = p[a], v = p[Math.min(p.length - 1, a + 1)], t = x - a; return v[5] ? (t < .5 ? u : v) : [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t, u[3], u[4]]; },
        vivo: (k, q) => !!P[k] && !(cae[k] <= q),
        hp: (k, q) => Math.max(0, (r.h[k] || 300) - todos.reduce((s, e) => s + (e[3] === k && e[0] <= q ? e[5] : 0), 0))};
    });
    let r = 0, b = 0; rounds.forEach(x => { if (x.w === 'r') r++; if (x.w === 'b') b++; x.sc = {r, b}; });
    return {m, d, J, rounds};
  }

  // ---------- lo que pasó en cada muerte ----------
  function muerteDe(G, R, k) {
    const lado = G.J[k.a].lado, mios = R.ids.filter(i => G.J[i].lado === lado && i !== k.a), vivos = mios.filter(i => R.vivo(i, k.q)), yo = R.en(k.a, k.q);
    const cerca = vivos.map(i => ({k: i, d: dist(R.en(i, k.q), yo)})).sort((a, b) => a.d - b.d)[0] || null;
    const golpes = R.H.filter(h => h.a === k.a && h.q <= k.q).reverse(); let t0 = k.q;
    for (const h of golpes) { if (t0 - h.q > PELEA) break; t0 = h.q; }      // desde cuándo lo venían golpeando sin descanso
    const atac = [...new Set(golpes.filter(h => h.q >= t0 && h.q >= k.q - PELEA).map(h => h.de))]; if (k.rival && !atac.includes(k.de)) atac.push(k.de);
    const ayuda = [...new Set(R.H.filter(h => vivos.includes(h.de) && atac.includes(h.a) && h.q >= t0 - 20 && h.q <= k.q + 20).map(h => h.de))];
    const alQueMato = R.H.some(h => vivos.includes(h.de) && h.a === k.de && h.q >= t0 - 20 && h.q <= k.q + 20);
    const cobro = k.rival ? R.K.find(x => x.a === k.de && x.q >= k.q && x.q - k.q <= COBRO && x.rival) : null;
    const hizo = R.H.filter(h => h.de === k.a && h.q >= t0 - 40 && h.q <= k.q).reduce((s, h) => s + h.d, 0);
    const riv = R.ids.filter(i => G.J[i].lado !== lado && R.vivo(i, k.q)).length;
    return {R, q: k.q, a: k.a, de: k.de, arma: k.arma, rival: k.rival, t0, cerca, atac, ayuda, alQueMato, cobro: cobro ? {k: cobro.de, s: (cobro.q - k.q) / S} : null, hizo, mios: vivos.length + 1, riv, solo: !!cerca && cerca.d > CERCA, ultimo: !vivos.length};
  }
  const dobleDe = H => { let t = 0, d = 0; for (const h of H) { t += h.d; if (H.some(g => g.a === h.a && g.de !== h.de && Math.abs(g.q - h.q) <= DOBLE)) d += h.d; } return [d, t]; };

  function equipo(G, lado) {
    const otro = lado === 'r' ? 'b' : 'r', T = {lado, muertes: [], cobradas: 0, solas: 0, cobrables: 0, primera: 0, conPrimera: 0, dobles: 0, dano: 0, ventajas: 0, perdidas: 0, ganados: 0, perdidos: 0, rounds: []};
    for (const R of G.rounds) {
      const gano = R.w === lado, M = R.K.filter(k => G.J[k.a].lado === lado).map(k => muerteDe(G, R, k)), H = R.H.filter(h => G.J[h.de].lado === lado), HR = R.H.filter(h => G.J[h.de].lado === otro);
      const [db, tot] = dobleDe(H), rec = HR.reduce((s, h) => s + h.d, 0); T.dobles += db; T.dano += tot;
      if (R.w === lado) T.ganados++; else if (R.w === otro) T.perdidos++;
      const k1 = R.K.find(k => k.rival); if (k1) { T.conPrimera++; if (G.J[k1.de].lado === lado) T.primera++; }
      const cuenta = M.filter(x => x.rival && !x.ultimo); T.cobrables += cuenta.length; T.cobradas += cuenta.filter(x => x.cobro).length; T.solas += cuenta.filter(x => x.solo).length; T.muertes.push(...M);
      // ventaja de número: solo cuenta si la tuvo 2 segundos o más; si se la devolvieron antes, fue un intercambio (fugaz)
      const v = {[lado]: R.ids.filter(i => G.J[i].lado === lado).length, [otro]: R.ids.filter(i => G.J[i].lado === otro).length}; let vent = null, fugaz = null, fugaces = [];
      R.K.forEach((k, i) => {
        v[G.J[k.a].lado]--; if (!v[otro] || v[lado] <= v[otro]) return;
        const x = {q: k.q, dura: (R.K[i + 1] ? R.K[i + 1].q : R.t) - k.q, de: `${v[lado]}-${v[otro]}`, mios: v[lado], riv: v[otro]}; if (x.dura < VENTAJA) fugaces.push(fugaz = x); else if (!vent || x.mios - x.riv > vent.mios - vent.riv) vent = x;
      });
      if (vent) { T.ventajas++; if (R.w === otro) T.perdidas++; }
      const uno = M.find(x => x.rival), tras = vent && M.find(x => x.rival && x.q > vent.q);
      let causa, clave;
      if (gano) { causa = 'ganado'; clave = null; }
      else if (R.w !== otro) { causa = 'empate'; clave = uno || null; }
      else if (vent && tras) { causa = 'ventaja'; clave = tras; }
      else if (uno && !uno.ultimo && uno.solo && !uno.cobro) { causa = 'solo'; clave = uno; }
      else if (uno && !uno.ultimo && !uno.cobro && !uno.ayuda.length) { causa = 'mirando'; clave = uno; }
      else if (uno && !uno.ultimo && !uno.cobro) { causa = 'sincobrar'; clave = uno; }
      else { causa = 'tiros'; clave = uno || null; }
      T.rounds.push({R, gano, causa, clave, vent, fugaz, fugaces, dano: tot, rec, muertes: M, bueno: gano ? loBueno(G, R, lado) : null});
    }
    return T;
  }
  function loBueno(G, R, lado) {                             // lo mejor de un round ganado: una muerte cobrada, una kill de a dos o la primera kill
    const K = R.K.filter(k => k.rival && G.J[k.de].lado === lado);
    for (const k of K) { const c = R.K.find(x => x.rival && x.de === k.a && x.q <= k.q && k.q - x.q <= COBRO && G.J[x.a].lado === lado); if (c) return {tipo: 'cobro', q: k.q, de: k.de, a: k.a, por: c.a, s: (k.q - c.q) / S, desde: c.q}; }
    for (const k of K) { const o = R.H.filter(h => h.a === k.a && h.de !== k.de && G.J[h.de].lado === lado && h.q <= k.q && k.q - h.q <= 2 * S); if (o.length) return {tipo: 'dedos', q: k.q, de: k.de, a: k.a, por: o[o.length - 1].de, desde: k.q - 2 * S}; }
    return K.length ? {tipo: 'kill', q: K[0].q, de: K[0].de, a: K[0].a, desde: K[0].q - 2 * S} : null;
  }

  // ---------- los dúos ----------
  // Junta todas las partidas dadas en que dos o más de los nuestros jugaron del mismo lado.
  function duos(shs, partidas) {
    const par = {}, clave = (a, b) => a < b ? a + b : b + a, U = Object.fromEntries(shs.map(s => [s, {sh: s, rounds: 0, dano: 0, muertes: 0, primero: 0, solas: 0, cobro: 0, cobrables: 0, doble: 0}])); let nP = 0, nR = 0;
    shs.forEach((a, i) => shs.slice(i + 1).forEach(b => par[clave(a, b)] = {a: a < b ? a : b, b: a < b ? b : a, rounds: 0, cobros: 0, cobrables: 0, dobles: 0, juntos: 0, muestras: 0, entra: {}, gana: {}}));
    for (const G of partidas) {
      const id = Object.fromEntries(shs.map(s => [s, G.J.findIndex(j => j && j.sh === s)]).filter(x => x[1] >= 0)), ls = [...new Set(Object.values(id).map(k => G.J[k].lado))]; let uso = false;
      for (const l of ls) {
        const mios = shs.filter(s => s in id && G.J[id[s]].lado === l); if (mios.length < 2) continue; uso = true;
        for (const R of G.rounds) {
          nR++; const est = mios.filter(s => R.P[id[s]]), M = R.K.filter(k => k.rival && G.J[k.a].lado === l).map(k => muerteDe(G, R, k)), H = R.H.filter(h => G.J[h.de].lado === l), pr = {};
          R.H.forEach(h => { for (const k of [h.de, h.a]) if (!(k in pr)) pr[k] = h.q; });
          est.forEach(s => { const k = id[s], u = U[s]; u.rounds++; u.dano += H.reduce((x, h) => x + (h.de === k ? h.d : 0), 0); });
          M.forEach((x, i) => { const s = est.find(z => id[z] === x.a); if (s) { U[s].muertes++; if (!i) U[s].primero++; if (x.solo) U[s].solas++; } if (!x.ultimo) est.forEach(z => { if (z !== s && R.vivo(id[z], x.q)) { U[z].cobrables++; if (x.cobro && x.cobro.k === id[z]) U[z].cobro++; } }); });
          est.forEach((a, i) => est.slice(i + 1).forEach(b => {
            const p = par[clave(a, b)], ka = id[a], kb = id[b]; p.rounds++;
            for (const x of M) if ((x.a === ka && R.vivo(kb, x.q)) || (x.a === kb && R.vivo(ka, x.q))) { p.cobrables++; if (x.cobro && (x.cobro.k === ka || x.cobro.k === kb)) p.cobros++; }
            const hb = H.filter(h => h.de === kb); for (const h of H) if (h.de === ka && hb.some(g => g.a === h.a && Math.abs(g.q - h.q) <= DOBLE)) p.dobles += h.d;
            for (const h of hb) if (H.some(g => g.de === ka && g.a === h.a && Math.abs(g.q - h.q) <= DOBLE)) p.dobles += h.d;
            for (let q = R.q0; q < R.t; q += 20) { if (!R.vivo(ka, q) || !R.vivo(kb, q)) break; p.muestras++; if (dist(R.en(ka, q), R.en(kb, q)) <= CERCA) p.juntos++; }
            const qa = pr[ka], qb = pr[kb]; if (qa !== undefined || qb !== undefined) { const e = qb === undefined || qa <= qb ? a : b; p.entra[e] = (p.entra[e] || 0) + 1; if (R.w === l) p.gana[e] = (p.gana[e] || 0) + 1; }
          }));
        }
      }
      if (uso) nP++;
    }
    const L2 = Object.values(par).filter(p => p.rounds); const mx = f => Math.max(1e-6, ...L2.map(f));
    const fc = p => p.cobros / Math.max(6, p.cobrables), fd = p => p.dobles / Math.max(1, p.rounds), fj = p => p.juntos / Math.max(1, p.muestras), mc = mx(fc), md = mx(fd), mj = mx(fj);
    L2.forEach(p => { p.nota = fd(p) / md * .45 + fc(p) / mc * .35 + fj(p) / mj * .2; });      // pesa más lo que hace ganar: pegar de a dos y cobrar
    const de = (a, b) => par[clave(a, b)] || {nota: 0, rounds: 0}, n = shs.length; let mejor = null;
    const prueba = g => { const v = g.filter(x => x.length === 2).reduce((s, [a, b]) => s + de(a, b).nota, 0); if (!mejor || v > mejor.v) mejor = {v, g}; };
    if (n === 2) prueba([shs]);
    else if (n === 4) for (const b of shs.slice(1)) prueba([[shs[0], b], shs.slice(1).filter(x => x !== b)]);
    else for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) prueba([[shs[i], shs[j]], shs.filter((_, k) => k !== i && k !== j)]);
    const grupos = mejor ? mejor.g.map(g => g.length === 2 ? {tipo: 'duo', js: g, par: de(...g), lider: lider(de(...g), U)} : {tipo: g.length > 2 ? 'trio' : 'libre', js: g}) : [];
    return {U, par, grupos, partidas: nP, rounds: nR};
  }
  function lider(p, U) {                                     // quién entra primero: fijo si la diferencia es clara, si no, rota
    if (!p.rounds) return null; const {a, b} = p, na = p.entra[a] || 0, nb = p.entra[b] || 0, ga = pct(p.gana[a] || 0, na), gb = pct(p.gana[b] || 0, nb), dif = ga - gb;
    const dps = s => U[s].dano / Math.max(1, U[s].rounds), fijo = na >= 8 && nb >= 8 && Math.abs(dif) >= 15, k = fijo ? (dif > 0 ? a : b) : (dps(a) >= dps(b) ? a : b);
    return {fijo, k, otro: k === a ? b : a, n: {[a]: na, [b]: nb}, gana: {[a]: ga, [b]: gb}, dps: {[a]: Math.round(dps(a)), [b]: Math.round(dps(b))}};
  }

  // ---------- duelos: el arma según la distancia ----------
  // Medido en 40.900 disparos de 59 partidas grabadas (16 al 24-12-2026) con el rival a la vista: daño por segundo disparando, contando la recarga. En media, la LG
  // le gana al rocket en 29 de 29 jugadores y al rail en 22 de 22; de lejos, el rail en 15 de 16. No mide lo que uno se expone: la LG obliga a quedarse mirando al rival.
  // v5: en 1 contra 1 (347 rounds), el que tiene más vida a los 5 s gana el 77 %; con 100 o más de ventaja, el 92 %. duelo: lo normal es que dure 10 s.
  const RECARGA = {rl: .8, rg: 1.5}, ZONAS = ['cerca', 'media', 'lejos'], zona = d => d < 300 ? 'cerca' : d < 800 ? 'media' : 'lejos';
  // uso: cómo se reparte el fuego en el server, en %.
  const PVP = {cerca: {rl: 52, lg: 43, rg: 24, usa: ['rl', 'lg'], uso: {rl: 72, lg: 22, rg: 7}}, media: {lg: 39, rl: 23, rg: 22, usa: ['lg'], uso: {rl: 45, lg: 29, rg: 27}}, lejos: {rg: 20, lg: 10, rl: 9, usa: ['rg'], uso: {rl: 35, lg: 3, rg: 62}}, v5: {g: 77, n: 320, g100: 92}, dura: 10};
  const giroA = (p, z) => Math.abs(((Math.atan2(z[1] - p[1], z[0] - p[0]) - p[3]) * 180 / Math.PI + 540) % 360 - 180);
  function aQuien(G, R, k, q) {                              // el rival al que apunta: el más cercano que tiene al frente
    const p = R.en(k, q); let b = null;
    for (const j of R.ids) { if (G.J[j].lado === G.J[k].lado || !R.vivo(j, q)) continue; const z = R.en(j, q), d = dist(p, z); if (giroA(p, z) > 30 && d > 250) continue; if (!b || d < b.d) b = {j, d}; }
    return b;
  }
  // Cada disparo de rocket, rail y LG con su distancia, los segundos de fuego que ocupa y el daño que hizo.
  function tirosDe(G, R) {
    if (R.fuego) return R.fuego; const o = [];
    for (const e of R.crudo.e) {
      const w = e[3]; if (!(e[1] === 'p' && w === 'rl' || e[1] === 's' && w === 'rg') || !R.P[e[2]] || !R.vivo(e[2], e[0])) continue;
      const b = aQuien(G, R, e[2], e[0]); if (!b) continue; const fin = e[1] === 'p' ? e[4] : e[0];
      o.push({q: e[0], k: e[2], a: b.j, w, d: b.d, s: RECARGA[w], dano: R.H.reduce((s, h) => s + (h.de === e[2] && h.arma === w && Math.abs(h.q - fin) <= 2 ? h.d : 0), 0)});
    }
    R.ids.forEach(k => { const a = (R.crudo.a || [])[k] || []; for (let i = 0; i < a.length; i += 3) {
      if (a[i + 1] !== 'lg' || a[i + 2] !== 1) continue; const f = i + 3 < a.length ? a[i + 3] : R.t;
      for (let q = a[i]; q < f; q += 20) { const z = Math.min(f, q + 20); if (z - q < 4 || !R.vivo(k, q)) break; const b = aQuien(G, R, k, q); if (b) o.push({q, k, a: b.j, w: 'lg', d: b.d, s: (z - q) / S, dano: R.H.reduce((s, h) => s + (h.de === k && h.arma === 'lg' && h.q > q && h.q <= z ? h.d : 0), 0)}); }
    } });
    return R.fuego = o.sort((x, y) => x.q - y.q);
  }
  // Lo que un jugador disparó por zona y arma: s segundos de fuego, d daño. bien: la parte del fuego con el arma que más rinde ahí.
  function armas(G, k, desde = null, hasta = null, solo = null) {
    const o = Object.fromEntries(ZONAS.map(z => [z, {s: 0, d: 0, rl: [0, 0], lg: [0, 0], rg: [0, 0]}]));
    for (const R of solo ? [solo] : G.rounds) for (const t of tirosDe(G, R)) { if (t.k !== k || desde !== null && t.q < desde || hasta !== null && t.q > hasta) continue; const z = o[zona(t.d)]; z.s += t.s; z.d += t.dano; z[t.w][0] += t.s; z[t.w][1] += t.dano; }
    ZONAS.forEach(z => { const x = o[z]; x.bien = x.s ? PVP[z].usa.reduce((s, w) => s + x[w][0], 0) / x.s : null; }); return o;
  }
  // ¿Peleó con el arma que no era? La zona donde más fuego perdió: 1,5 s o más y menos del 35 % con el arma que rinde ahí.
  function malArma(G, k, R, desde = null, hasta = null) {
    const a = armas(G, k, desde, hasta, R); let m = null;
    for (const z of ZONAS) { const x = a[z]; if (x.s < 1.5 || x.bien >= .35) continue; const w = ['rl', 'lg', 'rg'].filter(w => !PVP[z].usa.includes(w)).sort((p, q) => x[q][0] - x[p][0])[0]; if (!m || x[w][0] > m.s) m = {z, w, s: x[w][0], de: x.s, mejor: PVP[z].usa[0]}; }
    return m && {...m, fuego: a} || null;
  }
  // Un duelo (1 contra 1), round por round, desde el lado dado. La causa sale de lo que pasó antes de la muerte.
  function duelo(G, lado) {
    const yo = G.J.findIndex(j => j && j.lado === lado), el = G.J.findIndex(j => j && j.lado !== lado), T = {yo, el, rounds: [], ganados: 0, perdidos: 0, v5: [0, 0], g5: [0, 0], primero: 0, con: 0, soltados: 0, conVentaja: 0};
    for (const R of G.rounds) {
      if (!R.P[yo] || !R.P[el]) continue; const gano = R.w === lado, perdio = R.w && R.w !== lado && R.w !== 'e', K = R.K.filter(k => k.a === yo || k.a === el), fin = K.length ? K[K.length - 1] : null, q5 = R.q0 + 5 * S;
      if (gano) T.ganados++; else if (perdio) T.perdidos++;
      if (R.H.length) { T.con++; if (R.H[0].de === yo) T.primero++; }
      const dif = q => R.hp(yo, q) - R.hp(el, q), a5 = q5 < R.t ? dif(q5) : null; if (a5) { const i = a5 > 0 ? 0 : 1; T.v5[i]++; if (gano) T.g5[i]++; }
      let mejor = {v: 0, q: R.q0}; for (const h of R.H) { const v = dif(h.q); if (fin && h.q < fin.q && v > mejor.v) mejor = {v, q: h.q}; }
      if (mejor.v >= 80) { T.conVentaja++; if (perdio) T.soltados++; }
      const M = fin && fin.a === yo ? muerteDe(G, R, fin) : null, malo = malArma(G, yo, R, null, fin ? fin.q : null);
      let causa = 'ganado'; if (!gano) causa = !perdio ? 'empate' : mejor.v >= 80 ? 'soltado' : a5 !== null && a5 <= -60 ? 'partida' : malo ? 'arma' : 'tiros';
      const suma = k => R.H.reduce((s, h) => s + (h.de === k ? h.d : 0), 0);
      T.rounds.push({R, gano, causa, clave: M, a5, mejor, malo, dano: suma(yo), rec: suma(el), fugaces: [], muertes: M ? [M] : [], bueno: gano && fin ? {tipo: 'kill', q: fin.q, de: yo, a: el, desde: fin.q - 3 * S} : null});
    }
    return T;
  }

  // ---------- jugadas en equipo (2v2, 3v3, 4v4) ----------
  // Medido en 33 partidas y 526 rounds parejos de los servers (16 al 24-12-2026), siempre ANTES de que se decida: se mira una ventana fija y solo cuentan los rounds
  // en que nadie más murió dentro de ella. Si se mide hasta la kill, el resultado se cuela en la medida (así salió inflado el primer cálculo del foco: 74 % en 4v4).
  // foco: primeros 3 s, daño parecido (120 o menos de diferencia): cuántas veces el que lo juntó más en uno hizo la primera kill (kill) y ganó el round (gana, sin diferencia).
  // empuje: con 3-2 o 4-3, a los 4 s: ganados si ya le habían pegado a alguien (rapido) o no (lento). rearme: quedando 3 contra 4, si a los 2 s estaban más juntos o más separados.
  const TAC = {foco: {s: 3, kill: 58, gana: 49, n: 265}, empuje: {s: 4, rapido: {g: 86, n: 172}, lento: {g: 64, n: 22}}, rearme: {junto: {g: 23, n: 57}, suelto: {g: 12, n: 66}}};
  const cercania = (R, ks, q) => ks.reduce((s, i) => s + Math.min(...ks.filter(j => j !== i).map(j => dist(R.en(i, q), R.en(j, q)))), 0) / ks.length;
  function tactica(G, lado) {
    const otro = lado === 'r' ? 'b' : 'r', O = {foco: [], empuje: [], rearme: [], n: Math.min(G.m.red.length, G.m.blue.length)};
    G.rounds.forEach((R, i) => {
      const k1 = R.K.find(k => k.rival), gano = R.w === lado; if (!k1) return; const hasta = Math.min(k1.q, R.q0 + TAC.foco.s * S);
      const junta = l => { const por = {}; let t = 0; R.H.forEach(h => { if (G.J[h.de].lado === l && h.q <= hasta) { por[h.a] = (por[h.a] || 0) + h.d; t += h.d; } }); const a = Object.keys(por).sort((x, y) => por[y] - por[x])[0]; return t ? {p: por[a] / t, a: +a, t} : null; };
      const a = junta(lado), b = junta(otro); if (a && b) O.foco.push({i, p: a.p, a: a.a, riv: b.p, gano, q: hasta});
      R.K.forEach((k, x) => {
        const fin = R.K[x + 1] ? R.K[x + 1].q : R.t, q = k.q + 1, vivos = l => R.ids.filter(j => G.J[j].lado === l && R.vivo(j, q)), mios = vivos(lado), v = {[lado]: mios.length, [otro]: vivos(otro).length}, dif = v[lado] - v[otro]; if (fin - q < VENTAJA || v[otro] < 1) return;
        if (dif === 1 && v[otro] > 1) { const h = R.H.find(z => z.q >= q && mios.includes(z.de)); O.empuje.push({i, s: h ? (h.q - q) / S : 99, de: `${v[lado]} contra ${v[otro]}`, gano, q: k.q}); }
        if (dif === -1 && mios.length > 2) { const d = cercania(R, mios, q) - cercania(R, mios, Math.min(fin - 1, q + 2 * S)); O.rearme.push({i, d, junto: d > 100, suelto: d < -100, de: `${v[lado]} contra ${v[otro]}`, gano, q: k.q}); }
      });
    });
    return O;
  }

  // ---------- lo bueno y lo malo de un round, para marcarlo en la pizarra ----------
  const OJO = 50, CUERPO = 28, sube = (p, h) => [p[0], p[1], p[2] + h];
  // Solo sale de lo que pasó de verdad. Cada momento: {tipo, bien, q: cuadro en que pasa, ks: los que importan, y lo suyo}. ve(a, b): si hay algo tapando entre dos lugares (el mapa en 3D).
  // pr: qué tan importante es; se muestran los más importantes, sin que queden amontonados.
  const MAXMO = 5, LARGO = 34;                             // momentos por round; cuadros que dura cada uno en pantalla (va en cámara lenta)
  const ANTES = 6;                                         // parte un poco antes, para ver cómo pasa; el dibujo empieza cuando ya pasó
  const mala = (G, k, R, q0, q1) => { const m = malArma(G, k, R, q0, q1); if (!m) return null; const t = tirosDe(G, R).filter(x => x.k === k && x.w === m.w && zona(x.d) === m.z && x.q >= q0 && x.q <= q1), u = t[t.length - 1]; return u ? {z: m.z, w: m.w, mejor: m.mejor, s: m.s, q: u.q, riv: u.a} : null; };
  function buenaArma(G, k) {                               // la kill salió con el arma que más daño hace a esa distancia
    const R = k.R, d = dist(R.en(k.de, k.q), R.en(k.a, k.q)), z = zona(d); return PVP[z].usa[0] === k.arma ? {z, w: k.arma} : null;
  }
  function momentos(G, T, x, lado, {ve, tac} = {}) {
    const R = x.R, O = [], i = T.rounds.indexOf(x), vivos = (l, q) => R.ids.filter(k => G.J[k].lado === l && R.vivo(k, q)).length, otro = lado === 'r' ? 'b' : 'r', van = q => ({mios: vivos(lado, q + 1), riv: vivos(otro, q + 1)});
    const pon = (tipo, bien, pr, q, ks, mas = {}) => O.push({tipo, bien, pr, q: Math.round(q), ks: ks.filter(k => k >= 0), ...mas});
    if (T.yo !== undefined) {                              // 1 contra 1
      const {yo, el} = T, fin = R.K.length ? R.K[R.K.length - 1] : null, q5 = R.q0 + 5 * S, hp = q => ({yo: Math.ceil(R.hp(yo, q)), el: Math.ceil(R.hp(el, q))});
      if (R.H.length && (!fin || R.H[0].q < fin.q)) pon('golpe', R.H[0].de === yo, 3, R.H[0].q, [R.H[0].de, R.H[0].a], {de: R.H[0].de, a: R.H[0].a, arma: R.H[0].arma});
      if (x.a5 && Math.abs(x.a5) >= 40 && (!fin || fin.q > q5 + S)) pon('cinco', x.a5 > 0, x.causa === 'partida' ? 9 : 5, q5, [yo, el], {dif: Math.abs(x.a5), hp: hp(q5)});
      if (x.mejor.v >= 80 && !x.gano) pon('arriba', true, 5, x.mejor.q, [yo, el], {dif: x.mejor.v, hp: hp(x.mejor.q)});
      const m = mala(G, yo, R, 0, fin ? fin.q : R.t); if (m) pon('arma', false, x.causa === 'arma' ? 9 : 6, m.q, [yo, el], {...m, k: yo, riv: el});
      if (fin && fin.rival) { const g = fin.de === yo; pon(g ? 'bota' : 'cae', g, 8, fin.q, [yo, el], {de: fin.de, a: fin.a, arma: fin.arma, solto: !g && x.causa === 'soltado' ? x.mejor.v : 0, buena: g && buenaArma(G, {...fin, R})}); }
    } else {
      const k1 = R.K.find(k => k.rival), usadas = new Set();
      x.muertes.forEach(M => {
        const clave = x.clave === M ? 4 : 0, primera = !!k1 && k1.q === M.q && k1.a === M.a; if (!M.rival || M.ultimo) return;
        if (M.cobro) { const q = M.q + Math.round(M.cobro.s * S); usadas.add(q + '-' + M.de); pon('venga', true, primera ? 8 : 6, q, [M.cobro.k, M.de, M.a], {de: M.cobro.k, a: M.de, por: M.a, s: M.cobro.s, primera, ...van(q)}); return; }
        const c = M.cerca, base = {a: M.a, de: M.de, c: c.k, s: seg(c.d), atac: M.atac};
        if (M.solo) pon('solo', false, 6 + clave, M.q, [M.a, M.de, c.k], base);
        else if (!M.ayuda.length) {
          const g = {}; R.H.forEach(h => { if (h.de === c.k && h.q >= M.t0 - 20 && h.q <= M.q + 20) g[h.a] = (g[h.a] || 0) + h.d; }); const otro = +(Object.keys(g).sort((a, b) => g[b] - g[a])[0] ?? -1);      // a quién le estaba pegando mientras tanto
          let n = 0, v = 0; if (ve) for (let q = Math.max(0, M.t0 - 20); q <= M.q; q += 4) { n++; if (ve(sube(R.en(c.k, q), OJO), sube(R.en(M.de, q), CUERPO))) v++; }
          pon(ve && !v ? 'tapado' : 'mirando', false, (ve && !v ? 4 : 6) + clave, M.q, [M.a, M.de, c.k], {...base, visto: ve ? v / n >= .25 : null, otro});
        } else pon('vivo', false, 4 + clave, M.q, [M.a, M.de, ...M.ayuda], {...base, ayuda: M.ayuda, alQueMato: M.alQueMato});
        const m = mala(G, M.a, R, Math.max(0, M.t0 - 80), M.q); if (m && x.causa === 'tiros') pon('arma', false, 5, Math.min(m.q, M.q - LARGO), [M.a, m.riv], {...m, k: M.a});
      });
      const ult = x.muertes.find(M => M.ultimo && M.rival); if (ult && x.causa === 'tiros') { const m = mala(G, ult.a, R, Math.max(0, ult.t0 - 80), ult.q); if (m) pon('arma', false, 5, m.q, [ult.a, m.riv], {...m, k: ult.a}); }
      R.K.forEach(k => {
        if (!k.rival || G.J[k.de].lado !== lado || usadas.has(k.q + '-' + k.a)) return; const v = van(k.q), o = R.H.filter(h => h.a === k.a && h.de !== k.de && G.J[h.de].lado === lado && h.q <= k.q && k.q - h.q <= DOBLE).pop();
        const an = R.K.filter(z => z.q < k.q).pop(), con = an ? van(an.q) : null, mejor = x.bueno && x.bueno.q === k.q ? 3 : 0;
        if (o) pon('dedos', true, 6 + mejor, k.q, [k.de, o.de, k.a], {de: k.de, por: o.de, a: k.a, primera: k === k1, ...v});
        else if (k === k1) pon('primera', true, 5 + mejor, k.q, [k.de, k.a], {de: k.de, a: k.a, arma: k.arma, ...v});
        else if (con && con.mios > con.riv && k.q - an.q <= TAC.empuje.s * S) pon('aprietan', true, 5, k.q, [k.de, k.a], {de: k.de, a: k.a, s: (k.q - an.q) / S, con, ...v});
        else { const b = buenaArma(G, {...k, R}); if (b) pon('justa', true, 1 + mejor, k.q, [k.de, k.a], {de: k.de, a: k.a, ...b, ...v}); else if (!v.riv) pon('cierra', true, 1 + mejor, k.q, [k.de, k.a], {de: k.de, a: k.a, arma: k.arma, ...v}); }
      });
      const lim = TAC.empuje.s * S; (tac ? tac.empuje : []).filter(e => e.i === i && e.s > TAC.empuje.s).forEach(e => { const q = e.q + lim, sig = R.K.find(k => k.q > e.q); if (q < R.t - 20 && (!sig || sig.q > q)) pon('espera', false, x.causa === 'ventaja' ? 9 : 5, q, R.ids.filter(k => R.vivo(k, q) && G.J[k].lado === lado), {...van(e.q), s: e.s}); });
    }
    // los más importantes, con lugar para al menos uno bueno y uno malo; y en orden, cada uno cuando termina el anterior
    const orden = [...O].sort((a, b) => b.pr - a.pr || a.q - b.q), va = [], cabe = m => va.every(z => Math.abs(z.q - m.q) >= LARGO + 4 || z.bien !== m.bien && Math.abs(z.q - m.q) >= 12);
    for (const m of [orden.find(z => z.bien), orden.find(z => !z.bien), ...orden]) if (m && va.length < MAXMO && !va.includes(m) && cabe(m)) va.push(m);
    va.sort((a, b) => a.q - b.q); let libre = 0; va.forEach(m => { m.ini = Math.max(libre, m.q - ANTES, 0); m.fin = Math.min(R.t - 1, m.ini + LARGO); libre = m.fin + 3; });
    return va.filter(m => m.fin - m.ini >= 16);
  }

  window.D9COACH = {momentos, TAC, tactica, PVP, ZONAS, zona, armas, malArma, duelo, lee, equipo, duos, dist, seg, num, pct, REF, S, VEL, CERCA, COBRO, DOBLE};
})();

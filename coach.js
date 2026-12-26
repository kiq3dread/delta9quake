/* Coach Δ9 (coach.html): mira una partida grabada (rounds/<id>-mov.json) como un técnico y dice qué falló en cada round.
   No dibuja nada: recibe los datos y devuelve números y textos. Las medidas salen de las partidas grabadas en los servers de Delta 9 (ver REF).
   D9COACH.lee(m, d) -> partida · .equipo(partida, lado) -> análisis del equipo · .ideal(partida, muerte, {nav, seVe}) -> dónde debió estar el apoyo · .guion(partida, muerte, ideal, {nav, seVe}) -> la jugada completa, cuadro por cuadro
   D9COACH.duos(ids, [partidas]) -> parejas y quién entra primero · .tactica(partida, lado) -> cómo hicieron las jugadas de equipo (TAC: lo medido)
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

  // ---------- qué se debió hacer ----------
  const OJO = 50, CUERPO = 28, sube = (p, h) => [p[0], p[1], p[2] + h];
  const largo = (de, ruta) => { let s = 0, a = de; for (const t of ruta) { s += t.t === 'portal' ? 40 : dist(a, t.p); a = t.p; } return s; };
  // El compañero que podía llegar a un lugar con el rival a la vista y desde otro ángulo; si nadie alcanzaba, dónde debió esconderse el que cayó.
  const pelea0 = M => Math.max(M.t0, M.q - 2.5 * S);        // la pelea que lo mató: si venía golpeado desde mucho antes, solo el tramo final
  function ideal(G, M, {nav, seVe}) {
    const R = M.R, q = M.q, t0 = pelea0(M), ini = Math.max(0, q - 5 * S, Math.min(t0 - 2 * S, q - 3 * S)), T = (q - ini) / S, X = R.en(M.a, q), Y = M.de >= 0 && R.P[M.de] ? R.en(M.de, Math.min(q, t0 + (q - t0) / 2)) : null; if (!Y || !nav) return {ini};
    const lado = G.J[M.a].lado, ve = (a, b) => !seVe || seVe(sube(a, OJO), sube(b, CUERPO)), out = {ini, T};
    const ang = p => { const a = Math.atan2(p[1] - Y[1], p[0] - Y[0]), b = Math.atan2(X[1] - Y[1], X[0] - Y[0]); return Math.abs(((a - b) * 180 / Math.PI + 540) % 360 - 180); };
    // el que ya está peleando con otro no es el primero al que se le pide ayuda
    const ocupa = i => R.H.some(h => (h.de === i || h.a === i) && h.q > ini && h.q < q) ? 350 : 0;
    const mios = R.ids.filter(i => G.J[i].lado === lado && i !== M.a && R.vivo(i, q)).map(i => ({k: i, p: R.en(i, ini)})).sort((a, b) => dist(a.p, X) + ocupa(a.k) - dist(b.p, X) - ocupa(b.k)), alcance = Math.min(T, 3.5) * VEL;
    // el que ya tenía al rival a la vista y no le disparó: no tiene que moverse
    if (seVe && M.rival) {
      let m = null; for (const {k} of mios) {
        if (R.H.some(h => h.de === k && h.a === M.de && h.q >= t0 - 20 && h.q <= q + 20)) continue; let n = 0, v = 0, d = 0;
        for (let z = t0; z <= q; z += 4) { const a = R.en(k, z), b = R.en(M.de, z); n++; d += dist(a, b); if (ve(a, b)) v++; }
        d /= n; if (v / n >= .6 && d < 1100 && (!m || d < m.dist)) m = {k, dist: d};
      }
      if (m) { out.gira = m; out.usa = 'gira'; return out; }
    }
    const cruza = (de, ruta) => { let a = de; return ruta.some(t => { let c = false; for (let i = 0; i <= 6; i++) if (dist([0, 1, 2].map(k => a[k] + (t.p[k] - a[k]) * i / 6), Y) < 200) c = true; a = t.p; return c; }); };
    for (const fino of [true, false]) {                    // primero, algo natural: sin portales, sin pasar por encima del rival y bien de costado
      for (const A of mios.slice(0, 2)) {
        const cel = nav.buena.map(i => nav.P[i]).map(p => ({p, y: dist(p, Y), x: dist(p, X), a: dist(p, A.p)})).filter(c => c.a <= alcance && c.y > 220 && c.y < 950 && c.x > 140 && c.x < 700);
        cel.forEach(c => { const g = ang(c.p); c.g = g; c.v = Math.min(g, 75) / 75 * 1.2 - Math.abs(c.y - 520) / 900 - c.a / alcance * (fino ? .8 : .45); }); cel.sort((a, b) => b.v - a.v);
        let n = 0; for (const c of cel) { if (n++ > 60) break; if (c.g < (fino ? 25 : 14) || !ve(c.p, Y)) continue; const ruta = nav.ruta(nav.cerca(...A.p), nav.cerca(...c.p)), l = largo(A.p, ruta); if (!ruta.length || l > alcance * 1.12 || fino && (ruta.some(t => t.t === 'portal') || cruza(A.p, ruta)) || correr(A.p, ruta, nav).dur > 3.8 * S) continue;
          out.apoyo = {k: A.k, de: A.p, ruta, punto: c.p, s: l / VEL, ang: Math.round(c.g), dist: c.y, ya: dist(R.en(A.k, q), X)}; break; }
        if (out.apoyo) break;
      }
      if (out.apoyo) break;
    }
    // retroceder: el lugar tapado del rival más cercano a los compañeros
    const Xi = R.en(M.a, ini), A = mios[0]; if (A) {
      const At = R.en(A.k, q), base = dist(Xi, At), cel = nav.buena.map(i => nav.P[i]).map(p => ({p, x: dist(p, Xi), a: dist(p, At)})).filter(c => c.x <= alcance && c.x > 120 && c.a < base - 80); cel.sort((a, b) => a.x * .8 + a.a - b.x * .8 - b.a);
      let n = 0; for (const c of cel) { if (n++ > 120) break; if (ve(Y, c.p)) continue; const ruta = nav.ruta(nav.cerca(...Xi), nav.cerca(...c.p)), l = largo(Xi, ruta); if (!ruta.length || l > alcance * 1.12) continue; out.atras = {k: M.a, con: A.k, de: Xi, ruta, punto: c.p, s: l / VEL, queda: c.a}; break; }
    }
    out.usa = out.apoyo ? 'apoyo' : out.atras ? 'atras' : null; return out;
  }

  // ---------- la jugada del coach, de principio a fin ----------
  // Una ruta como la correría una persona: sin esquinas en ángulo recto, partiendo de a poco y con saltos. Devuelve la posición en cada cuadro.
  function correr(de, ruta, nav) {
    const L = [[...de, 1]]; let a = de; const mete = (p, suelo) => L.push([p[0], p[1], p[2], suelo ? 1 : 0]);
    const recta = (b, alto = 0) => { const n = Math.max(1, Math.round(dist(a, b) / 16)); for (let i = 1; i <= n; i++) { const k = i / n; mete([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + Math.sin(k * Math.PI) * alto], !alto); } a = b; };
    const vuelo = {};                                      // índice -> cuadros que dura ese paso (saltadores y portales no van a la velocidad de correr)
    for (const t of ruta) {
      const d = t.dato;
      if (t.t === 'portal') { if (d) recta([d[0], d[1], d[2]]); mete(t.p, false); vuelo[L.length - 1] = 4; L[L.length - 1].portal = true; a = t.p; }
      else if (t.t === 'pad' && d && d.length > 9) { recta([d[0], d[1], d[2]]); const c = [d[6], d[7], d[8]], s = d[9], vz = (c[2] - a[2] + 400 * s * s) / s, n = Math.max(4, Math.round(s * S / 2)), o = a; for (let i = 1; i <= n; i++) { const u = s * i / n; mete([o[0] + (c[0] - o[0]) * i / n, o[1] + (c[1] - o[1]) * i / n, o[2] + vz * u - 400 * u * u], false); vuelo[L.length - 1] = s * S / n; } a = c; recta(t.p); }
      else recta(t.p, t.t === 'salta' || t.t === 'vuela' ? Math.min(70, 20 + dist(a, t.p) * .2) : 0);
    }
    for (let v = 0; v < 16; v++) for (let i = 1; i < L.length - 1; i++) {      // suaviza las esquinas sin salirse del piso
      if (!L[i][3] || !L[i - 1][3] || !L[i + 1][3]) continue; const p = [0, 1, 2].map(k => L[i][k] * .5 + (L[i - 1][k] + L[i + 1][k]) * .25), z = nav.piso(...p);
      if (z !== null && Math.abs(z - p[2]) < 30) { L[i][0] = p[0]; L[i][1] = p[1]; L[i][2] = p[2]; }
    }
    const T = [0]; let suelo = 0; for (let i = 1; i < L.length; i++) T.push(T[i - 1] + (vuelo[i] || dist(L[i - 1], L[i]) / (VEL / S * Math.min(1, .35 + T[i - 1] / 18))));
    const P = L.map((p, i) => { if (!p[3] || !i) { suelo = 0; return p; } suelo += dist(L[i - 1], p); return p; }); suelo = 0;
    const alto = L.map((p, i) => { if (!p[3] || !i) { suelo = 0; return 0; } suelo += dist(L[i - 1], p); return suelo; });
    const dur = T[T.length - 1], total = alto[alto.length - 1];
    const en = t => { if (t <= 0) return L[0]; if (t >= dur) return L[L.length - 1]; let i = 1; while (T[i] < t) i++; const k = (t - T[i - 1]) / Math.max(1e-6, T[i] - T[i - 1]), p = L[i].portal && k < 1 ? L[i - 1] : [0, 1, 2].map(z => L[i - 1][z] + (L[i][z] - L[i - 1][z]) * k);
      const s = alto[i - 1] + ((alto[i] || 0) - alto[i - 1]) * k, salta = L[i][3] && L[i - 1][3] && dur - t > 14 && total > 200 ? 24 * Math.abs(Math.sin(s / 224 * Math.PI)) : 0; return [p[0], p[1], p[2] + salta]; };
    return {en, dur, puntos: P};
  }
  // El guion de «Lo que debieron hacer»: quién espera, quién parte, cuándo entran juntos, y cómo siguen después. t en cuadros desde el comienzo de la jugada.
  // Cada jugador tiene su recorrido completo, cuadro por cuadro (PI): lo que hizo de verdad hasta que la jugada cambia y, desde ahí, siempre en movimiento.
  function guion(G, M, I, o) {
    const g = armaGuion(G, M, I, o); if (!g || I.usa !== 'apoyo' || !I.atras || g.vis >= .5 && g.encima <= 24) return g;
    I.usa = 'atras'; const h = armaGuion(G, M, I, o); if (h && h.tF !== null && h.vis >= Math.min(.6, g.vis)) return h; I.usa = 'apoyo'; return g;      // si desde ahí no se ven con el rival, o ya lo tiene encima, mejor devolverse y pelear de a dos
  }
  function armaGuion(G, M, I, {nav, seVe}) {
    if (!I || !I.usa || !nav) return null; const R = M.R, X = M.a, Y = M.de, t0 = pelea0(M), ve = (a, b) => !seVe || seVe(sube(a, OJO), sube(b, CUERPO)), tope = k => Math.min(R.t - 1, (R.cae[k] ?? 1e9) - 1), en = (k, q) => R.en(k, Math.max(0, Math.min(tope(k), q)));
    const mira = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), O = {X, Y, t0, usa: I.usa, fases: [], sigue: [], Z: -1, tZ: null, tCaeZ: null}, xyz = p => [p[0], p[1], p[2]], PI = {}, L = k => PI[k] = PI[k] || [], ult = k => L(k)[L(k).length - 1];
    const real = (k, a, b) => { for (let q = a; q < b; q++) { const p = en(k, q); L(k).push([p[0], p[1], p[2], p[3]]); } };
    const mete = (k, f, n) => { for (let i = 1; i <= n; i++) { const p = f(i), u = ult(k), d = Math.hypot(p[0] - u[0], p[1] - u[1]); L(k).push([p[0], p[1], p[2], d > .8 && d < 60 ? mira(u, p) : u[3]]); } };
    const vuelta = Math.asin(.96), zigzag = f => Math.asin(.96 * Math.sin(f)) / vuelta;      // de un lado a otro a velocidad pareja, con la vuelta redondeada
    // moverse mientras pelea o espera: de lado a lado frente al rival, por el eje con más piso libre. ok: dónde puede estar. cierra: cuadros en que tiene que volver a donde partió
    let radio = 144;
    const baile = (c, blanco, ok = () => true, cierra = 0) => {
      const va = (x, y, m) => { let z = c[2], d = 0; for (let r = 16; r <= m; r += 16) { const h = nav.piso(c[0] + x * r, c[1] + y * r, z); if (h === null || Math.abs(h - z) > 20 || !ok([c[0] + x * r, c[1] + y * r, h])) break; z = h; d = r; } return d; }; let m = null;
      for (let a = 0; a < 8; a++) { const g = a * Math.PI / 8, x = Math.cos(g), y = Math.sin(g), p = va(x, y, radio), n = va(-x, -y, radio), v = (p + n) * (.55 + .45 * (blanco ? Math.abs(Math.sin(g - mira(c, blanco))) : 1)); if (!m || v > m.v) m = {v, x, y, p, n}; }
      const l = m.p + m.n; if (l < 80) return null; const medio = (m.p - m.n) / 2, aw = Math.min(28, va(-m.y, m.x, 32), va(m.y, -m.x, 32)); let T = 2 * l / (VEL * .82 / S); if (cierra) { if (cierra < T * .6) return null; T = cierra / Math.max(1, Math.round(cierra / T)); }
      const f0 = Math.asin(Math.sin(vuelta * -medio / (l / 2)) / .96), a0 = m.p >= m.n ? f0 : Math.PI - f0; let z = c[2];
      return i => { const f = 2 * Math.PI * i / T, s = medio + l / 2 * zigzag(a0 + f), w = aw * Math.sin(2 * f), x = c[0] + m.x * s - m.y * w, y = c[1] + m.y * s + m.x * w, h = nav.piso(x, y, z); if (h !== null && Math.abs(h - z) < 40) z += (h - z) * .35; return [x, y, z + 14 * Math.abs(Math.sin(i * Math.PI / 28))]; };
    };
    // si no hay espacio: vuelve por donde vino y regresa, a la velocidad en que venía
    const rebobina = (k, atras, n, ok, cierra) => { let d = 0; const m = Math.min(56, atras.length - 1); while (d < m && dist(atras[d], atras[d + 1]) < 45 && (d < 8 || !ok || ok(atras[d + 1]))) d++; if (d < 6) return i => atras[0]; const T = cierra ? n / Math.max(1, Math.round(n / (2 * d))) : 2 * d, amp = cierra ? Math.min(d, T / 2) : d; return i => { const s = amp * (1 - zigzag(Math.PI / 2 + 2 * Math.PI * i / T)) / 2, a = Math.floor(s), q = s - a, u = atras[a], v = atras[Math.min(d, a + 1)]; return [0, 1, 2].map(j => u[j] + (v[j] - u[j]) * q); }; };
    const muevete = (k, hasta, blanco, ok) => { const n = Math.ceil(hasta) - L(k).length + 1; if (n <= 0) return; const c = xyz(ult(k)); mete(k, baile(c, blanco, ok) || rebobina(k, L(k).slice(-60).reverse(), n, ok), n); };
    // la pelea: todos se mueven a la vez; si así dejan de verse, se mueven menos. quien: [jugador, hacia dónde mira, dónde puede estar]; contra: al que le disparan los otros
    const combate = (hasta, quien, contra) => {
      const c0 = xyz(ult(contra));                          // el que desde ahí no lo ve, primero se corre a un lugar cercano desde donde sí
      for (const [k] of quien) if (k !== contra && !ve(ult(k), c0)) { const a = xyz(ult(k)), p = busca(p => dist(p, a) < 440 && dist(p, c0) > 130, p => dist(p, a), p => ve(p, c0), 140); if (p && anda(k, p, 1.4 * S)) { if (k === X) Xp = xyz(ult(k)); else if (k === O.A) Ap = xyz(ult(k)); } }
      const ini = quien.map(q => L(q[0]).length); let m = null;
      for (radio of [144, 96, 64, 48]) {
        quien.forEach((q, i) => { L(q[0]).length = ini[i]; muevete(q[0], hasta, q[1], q[2]); }); const t0 = Math.max(...ini) - 1; let v = 1;
        for (const [k] of quien) if (k !== contra) { let n = 0, s = 0; for (let t = t0; t < hasta; t += 4) { n++; if (ve(pos(k, t), pos(contra, t))) s++; } if (n) v = Math.min(v, s / n); }
        if (!m || v > m.v + .04) m = {v, l: quien.map(q => L(q[0]).slice())}; if (v >= .9) break;
      }
      quien.forEach((q, i) => { PI[q[0]] = m.l[i]; }); radio = 144; if (O.vis === undefined) O.vis = m.v;
    };
    const corta = k => (t => { L(k).length = Math.max(1, Math.min(L(k).length, Math.ceil(t) + 1)); });
    // correr a un lugar desde donde está
    const anda = (k, p, max = 9 * S) => { const a = xyz(ult(k)), r = nav.ruta(nav.cerca(...a), nav.cerca(...p)); if (!r.length) return null; const c = correr(a, r, nav), t = L(k).length - 1; mete(k, c.en, Math.min(max, Math.ceil(c.dur))); return {k, c, t0: t, t1: t + c.dur}; };
    const lugares = nav.buena.map(i => nav.P[i]);
    const busca = (vale, puntos, ok, n = 70) => { const l = []; for (const p of lugares) if (vale(p)) l.push([puntos(p), p]); l.sort((a, b) => a[0] - b[0]); for (let i = 0; i < l.length && i < n; i++) if (ok(l[i][1])) return l[i][1]; return null; };
    const pos = (k, t) => { const l = L(k), x = Math.max(0, Math.min(l.length - 1, t)), a = Math.floor(x), u = l[a], v = l[Math.min(l.length - 1, a + 1)], q = x - a; return Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) > 90 ? u : [u[0] + (v[0] - u[0]) * q, u[1] + (v[1] - u[1]) * q, u[2] + (v[2] - u[2]) * q, u[3]]; };
    O.pos = O.resto = pos; O.vida = (k, t) => R.hp(k, Math.min(O.q0 + t, M.q - 1));
    const pelea = (menos = 0) => { const hp = Math.max(40, Math.max(60, Y >= 0 ? R.hp(Y, t0) : 300) - menos); O.hp = hp; O.dPelea = Math.max(1.5, Math.min(2.8, hp / 86)) * S; O.tCae = O.tF + O.dPelea; O.vidaY = t => t < O.tF ? hp : Math.max(0, hp * (1 - (t - O.tF) / O.dPelea)); O.arma = (a, b) => PVP[zona(dist(a, b))].usa[0]; };
    const golpea = v0 => { const v = O.vida; O.vida = (k, t) => k === X && t > O.tF ? Math.max(Math.min(v0, 25), v0 - 38 * (Math.min(t, O.tCae) - O.tF) / S) : v(k, Math.min(t, O.tF)); };      // el rival también pega: 38 de daño por segundo, lo normal a media distancia (PVP)
    let Xp, Ap;                                            // dónde pelean los dos

    if (I.usa === 'gira') {
      const A = I.gira.k; let c = t0, m = -1; for (let z = t0; z < M.q; z += 3) { let n = 0; for (const w of [-6, 0, 6]) { const y = en(Y, z + w); n += (ve(en(A, z + w), y) ? 1 : 0) + (ve(en(X, z + w), y) ? 1 : 0); } if (n > m) { m = n; c = z; } }
      const q0 = Math.max(0, c - 2.5 * S), yc = en(Y, c); O.A = A; O.q0 = q0; O.tF = c - q0; O.vida = (k, t) => R.hp(k, Math.min(q0 + t, t0 - 1)); pelea(); golpea(O.vida(X, O.tF));
      for (const k of [X, A, Y]) real(k, q0, c + 1); Xp = xyz(en(X, c)); Ap = xyz(en(A, c));
      combate(O.tCae, [[X, yc, p => ve(p, yc)], [A, yc, p => ve(p, yc)], [Y, Xp, p => ve(Ap, p) && ve(Xp, p)]], Y);
      O.fases = [{t: 0, f: 'ya'}, {t: O.tF, f: 'fuego'}, {t: O.tCae, f: 'fin'}];
    } else if (I.usa === 'apoyo') {
      const A = I.apoyo.k, medio = Math.round(t0 + (M.q - t0) / 2); O.A = A;
      // el momento de la pelea: uno en que el apoyo y el que cayó ven al rival al mismo tiempo
      let tm = medio, cX = t0, listo = false; const zs = []; for (let z = t0; z < M.q; z += 3) zs.push(z); zs.sort((a, b) => Math.abs(a - medio) - Math.abs(b - medio));
      for (const z of [medio, ...zs]) { const y = en(Y, z); if (!ve(I.apoyo.punto, y)) continue; const x = zs.filter(w => [-4, 0, 4].every(v => ve(en(X, w + v), y))).sort((a, b) => a - b)[0]; if (x === undefined) continue; tm = z; cX = x; listo = true; break; }
      if (!listo) cX = zs.find(w => ve(en(X, w), en(Y, medio))) ?? t0;
      let td = I.ini, c = correr(I.apoyo.de, I.apoyo.ruta, nav), de = I.apoyo.de;
      for (let v = 0; v < 3; v++) {                        // parte lo más tarde que se puede, para llegar justo a la pelea
        const q = Math.round(Math.max(I.ini, tm - c.dur - 6)); if (q <= td + 3) break; const p = R.en(A, q).slice(0, 3), ruta = nav.ruta(nav.cerca(...p), nav.cerca(...I.apoyo.punto)); if (!ruta.length || ruta.some(t => t.t === 'portal') && !I.apoyo.ruta.some(t => t.t === 'portal')) break;
        const n = correr(p, ruta, nav); if (q + n.dur > tm + .5 * S) break; td = q; c = n; de = p;
      }
      I.apoyo.s = c.dur / S; const q0 = Math.max(0, td - 1.2 * S), tP = td - q0, tL = tP + c.dur; O.q0 = q0; O.camino = c; O.tP = tP; O.tL = tL; O.de = de;
      // el que cayó espera en el último lugar donde el rival no lo veía y todavía no le habían pegado; si siempre estuvo a la vista, se queda antes del primer golpe
      const sano = R.hp(X, q0) - 25; let th = null, tope0 = q0; for (let q = q0; q < t0 - 3; q += 2) { const a = R.en(X, q), b = R.en(Y, q), v = ve(b, a); if (R.hp(X, q) < sano || v && dist(a, b) < 500) break; tope0 = q; if (!v) th = q; }
      O.tapado = th !== null; th = Math.max(q0, (th ?? tope0) - 4); const Xh = xyz(en(X, th)); Xp = xyz(en(X, cX)); Ap = I.apoyo.punto;
      // cuándo el rival queda a la vista del que espera: la pelea parte ahí, y mientras no llega el apoyo, el rival sigue en lo suyo un poco antes
      let q1 = tm; for (let q = q0; q < tm; q += 2) { const y = en(Y, q); if (dist(y, Xh) < 800 && ve(y, Xh)) { q1 = q; break; } }
      for (let z = q1; z < tm; z += 3) { const y = en(Y, z); if (ve(Ap, y) && ve(Xp, y) && dist(y, Xp) < 900 && dist(y, Xp) > 120) { tm = z; break; } } const qy = Math.max(q0, Math.min(tm, q1 - 6)), Yp = xyz(en(Y, tm));
      // de ahí entra derecho a la pelea; si lo que hizo de verdad era igual de corto, repite su propio recorrido
      const rX = nav.ruta(nav.cerca(...Xh), nav.cerca(...Xp)), dX = dist(Xh, Xp) < 40 ? null : rX.length && !rX.some(z => z.t === 'portal') ? correr(Xh, [...rX.slice(0, -1), {p: Xp, t: rX[rX.length - 1].t === 'anda' ? 'anda' : 'salta'}], nav) : null, recto = dX && dX.dur < (cX - th) * .85 ? dX : null;
      const lead = recto ? Math.ceil(recto.dur) : cX - th, tS = Math.ceil(Math.max(th - q0, Math.max(tL, tm - q0) - lead)), espera = tS - (th - q0); O.tF = tS + lead; O.espera = espera > 12; pelea(); O.vida = (k, t) => R.hp(k, k === X ? Math.min(q0 + t, th) : Math.min(q0 + t, td)); golpea(O.vida(X, 1e9));
      real(A, q0, td + 1); mete(A, i => c.en(i), Math.ceil(c.dur)); if (!ve(Ap, Yp)) { const p = busca(p => dist(p, Ap) < 360 && dist(p, Yp) > 130, p => dist(p, Ap), p => ve(p, Yp), 120); if (p) anda(A, p, 1.5 * S); }      // si justo ahí no lo ve, se corre un poco
      real(X, q0, th + 1);
      if (espera > 0) {                                    // mientras espera se devuelve a cubrirse y regresa, justo a tiempo para entrar
        const atras = []; for (let j = 0; j <= 56 && th - j >= 0; j++) atras.push(xyz(en(X, th - j))); let l = 0; for (let j = 1; j < atras.length && dist(atras[j], atras[j - 1]) < 45; j++) l += dist(atras[j], atras[j - 1]); const yh = xyz(en(Y, Math.min(tm, q0 + tS - espera / 2)));
        mete(X, espera > 24 && l < 130 && baile(Xh, Yp, p => O.tapado ? !ve(yh, p) : true, espera) || rebobina(X, atras, espera, null, true), espera);
      }
      if (recto) mete(X, recto.en, lead); else real(X, th + 1, cX + 1);
      real(Y, q0, qy + 1); const pausa = Math.round(O.tF - (tm - q0));
      if (pausa > 0) { const y = xyz(ult(Y)), atras = []; for (let j = 0; j <= 56 && qy - j >= 0; j++) atras.push(xyz(en(Y, qy - j))); mete(Y, pausa > 24 && baile(y, Xh, p => !ve(p, Xh), pausa) || rebobina(Y, atras, pausa, null, true), pausa); }
      real(Y, qy + 1, tm + 1);
      // si el rival ya lo tenía encima, no puede esperar tapado: se defiende hasta que llega el compañero, y los dos pierden vida (roce: segundos que llevan disparándose)
      const roce = [0]; for (let t = 1; t <= O.tF; t++) { const x = pos(X, t), y = pos(Y, t); roce.push(roce[t - 1] + (dist(x, y) < 420 && ve(y, x) ? 1 / S : 0)); } O.encima = roce[roce.length - 1] * S; O.aguanta = O.encima > 24;
      if (O.aguanta) { const en1 = t => roce[Math.max(0, Math.min(roce.length - 1, Math.floor(t)))], v0 = Math.max(60, R.hp(Y, t0)), x0 = O.vida(X, 1e9), va = O.vida, tot = en1(1e9); pelea(25 * tot); const vy = O.vidaY; O.vidaY = t => t < O.tF ? Math.max(40, v0 - 25 * en1(t)) : vy(t); O.roza = t => t < O.tF && en1(t + 1) > en1(t - 1); O.vida = (k, t) => k !== X ? va(k, t) : t < O.tF ? Math.max(Math.min(x0, 40), va(X, t) - 25 * en1(t)) : Math.max(Math.min(x0, 25), Math.max(Math.min(x0, 40), x0 - 25 * tot) - 38 * (Math.min(t, O.tCae) - O.tF) / S); }
      combate(O.tCae, [[A, Yp, p => ve(p, Yp)], [X, Yp, p => ve(p, Yp)], [Y, Xp, p => ve(Ap, p) && ve(Xp, p)]], Y);
      O.fases = [{t: 0, f: 'espera'}, {t: tP, f: 'parte'}, {t: O.tF, f: 'fuego'}, {t: O.tCae, f: 'fin'}];
    } else {
      const A = I.atras.con, c = correr(I.atras.de, I.atras.ruta, nav), q0 = Math.max(0, I.ini - .8 * S), tP = I.ini - q0, tL = tP + c.dur, qL = Math.min(M.q - 1, Math.round(q0 + tL)); Object.assign(O, {A, q0, camino: c, tP, tL, de: I.atras.de, tF: null, tCae: null, hp: null}); O.vida = (k, t) => R.hp(k, Math.min(q0 + t, k === X ? I.ini : M.q - 1));
      real(X, q0, I.ini + 1); mete(X, c.en, Math.ceil(c.dur)); real(A, q0, qL + 1); real(Y, q0, qL + 1); Xp = xyz(ult(X)); Ap = xyz(ult(A));
      const lim = tL + 6 * S; muevete(X, lim, null, p => dist(p, Xp) < 150);
      anda(Y, Xp, 7 * S);                                  // el rival viene a buscarlo y se encuentra con los dos
      let yv = null; for (let t = Math.ceil(tL) + 10; t < Math.min(lim, L(Y).length - 1); t += 2) if (ve(Xp, pos(Y, t))) { yv = xyz(pos(Y, t)); break; }
      // el compañero se para cerca y donde también vea por dónde aparece el rival
      if (dist(Ap, Xp) > 420 || yv && !ve(Ap, yv)) { const cerca = p => dist(p, Xp) > 110 && dist(p, Xp) < 420, p = yv && busca(p => cerca(p) && dist(p, yv) > 150, p => dist(p, Ap), p => ve(p, yv), 160) || (dist(Ap, Xp) > 420 ? busca(cerca, p => dist(p, Ap), () => true) : null); if (p && anda(A, p, 4 * S)) Ap = xyz(ult(A)); }
      muevete(A, lim, null, p => dist(p, Ap) < 150 && (!yv || ve(p, yv)));
      let n = 0; for (let t = Math.ceil(tL) + 10; t < Math.min(lim, L(Y).length - 1); t += 2) { const y = pos(Y, t), a = ve(pos(A, t), y), x = ve(pos(X, t), y); n = a && x ? n + 1 : 0; if (n >= 3 || (a || x) && dist(y, Xp) < 260) { O.tF = t; break; } }
      if (O.tF !== null) { pelea(); golpea(O.vida(X, 1e9)); const y = xyz(pos(Y, O.tF)); Xp = xyz(pos(X, O.tF)); Ap = xyz(pos(A, O.tF)); [X, A, Y].forEach(k => corta(k)(O.tF)); combate(O.tCae, [[X, y, p => ve(p, y)], [A, y, p => ve(p, y)], [Y, Xp, p => ve(Ap, p) && ve(Xp, p)]], Y); }
      O.fases = [{t: 0, f: 'nosolo'}, {t: tP, f: 'vuelve'}, {t: tL, f: 'juntos'}, ...(O.tF !== null ? [{t: O.tF, f: 'fuego'}, {t: O.tCae, f: 'fin'}] : [])];
    }

    // los demás: su recorrido real hasta que la jugada cambia; después, los compañeros van a apoyar y los rivales se cubren
    const A = O.A, mio = G.J[X].lado, act = [X, A, Y], tM = Math.max(0, M.q - 1 - O.q0), otros = R.ids.filter(k => !act.includes(k) && R.vivo(k, O.q0)), vivos = otros.filter(k => R.vivo(k, M.q - 1)), tomado = [Xp, Ap], libre = (p, d = 140) => tomado.every(o => dist(o, p) > d), base = O.tCae ?? O.tL + 3 * S;
    for (const k of otros) {
      real(k, O.q0, O.q0 + tM + 1); if (!vivos.includes(k)) continue; const a = xyz(ult(k)); let p = null;
      if (G.J[k].lado === mio) { if (dist(a, Xp) > 520) p = busca(p => { const d = dist(p, Xp); return d > 170 && d < 520 && libre(p); }, p => dist(p, a), () => true); }
      else p = busca(p => { const d = dist(p, a); return d > 140 && d < 900 && libre(p); }, p => Math.abs(dist(p, a) - 380), p => !ve(Xp, p) && !ve(Ap, p));
      if (p) { anda(k, p, 7 * S); tomado.push(p); } const c = xyz(ult(k)); muevete(k, base + .4 * S, null, p => dist(p, c) < 150);
    }
    // cae el rival y no se quedan mirando: van juntos por el siguiente
    const riv = vivos.filter(k => G.J[k].lado !== mio); let fin = Math.ceil(base + 1.6 * S);
    if (O.tCae !== null && riv.length) {
      const t1 = O.tCae + 8, xa = xyz(pos(X, t1)), Z = riv.map(k => ({k, d: dist(pos(k, t1), xa)})).sort((a, b) => a.d - b.d)[0].k, zc = xyz(pos(Z, t1)), puesto = []; O.Z = Z;
      const cerco = (k, d0, d1, sep) => { const a = xyz(pos(k, t1)); return busca(p => { const d = dist(p, zc); return d > d0 && d < d1 && puesto.every(o => dist(o, p) > sep); }, p => dist(p, a) + .3 * Math.abs(dist(p, zc) - 430), p => ve(p, zc)) || zc; };
      for (const k of [X, A, ...vivos.filter(k => G.J[k].lado === mio)]) { const yo = k === X || k === A, t = yo ? t1 : t1 + 10; muevete(k, t, zc); corta(k)(t); const p = cerco(k, yo ? 240 : 330, yo ? 720 : 950, yo ? 150 : 130); puesto.push(p); const s = anda(k, p, 8 * S); if (s && yo) O.sigue.push(s); muevete(k, O.tCae + 9 * S, zc, p => ve(p, zc)); }
      muevete(Z, O.tCae + 9 * S, null, p => dist(p, zc) < 170);
      let n = 0; for (let t = Math.ceil(O.tCae + 2.1 * S); t < O.tCae + 7 * S; t += 2) { const z = pos(Z, t); n = ve(pos(X, t), z) && ve(pos(A, t), z) ? n + 1 : 0; if (n >= 3) { O.tZ = t; break; } }
      if (O.tZ !== null) { const z = xyz(pos(Z, O.tZ)), x = xyz(pos(X, O.tZ)), a = xyz(pos(A, O.tZ)); const v = Math.max(1, R.hp(Z, M.q - 1)), dz = Math.max(.5, Math.min(2.8, v / 86)) * S; O.tCaeZ = O.tZ + dz; O.vidaZ = t => t < O.tZ ? v : Math.max(0, v * (1 - (t - O.tZ) / dz)); fin = Math.ceil(O.tCaeZ + 1.7 * S); [X, A, Z].forEach(k => corta(k)(O.tZ)); combate(O.tCaeZ, [[X, z, p => ve(p, z)], [A, z, p => ve(p, z)], [Z, x, p => ve(x, p) && ve(a, p)]], Z); }
      else fin = Math.ceil(O.tCae + 4.5 * S);
      O.fases.push({t: O.tCae + .9 * S, f: 'aprietan'}); if (O.tZ !== null) O.fases.push({t: O.tZ, f: 'otra'}, {t: O.tCaeZ, f: 'fin2'});
    }
    O.fin = fin; for (const k of [X, A, ...vivos, ...(O.tCae === null ? [Y] : [])]) { const c = xyz(ult(k)); muevete(k, fin + 2, null, p => dist(p, c) < 150); }
    O.vivos = vivos; O.fases = O.fases.filter((x, i, l) => !i || x.t > l[i - 1].t + 4);
    // el ángulo que de verdad se ve en la jugada, para no prometer «dos lados» cuando le pegan desde el mismo
    if (O.tF !== null) { const zs = []; for (let t = Math.ceil(O.tF); t < O.tCae; t += 4) { const y = pos(Y, t), g = [A, X].map(k => mira(y, pos(k, t))), d = Math.abs(g[0] - g[1]) * 180 / Math.PI; zs.push(d > 180 ? 360 - d : d); } zs.sort((a, b) => a - b); O.ang = Math.round(zs[zs.length >> 1] || 0); O.lados = O.ang >= 30; }
    O.reloj = t => Math.min(R.t - 1, O.q0 + t); O.fase = t => { let i = 0; O.fases.forEach((f, k) => { if (t >= f.t) i = k; }); return i; }; return O;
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

  window.D9COACH = {TAC, tactica, PVP, ZONAS, zona, armas, malArma, duelo, lee, equipo, ideal, guion, duos, dist, seg, num, pct, REF, S, VEL, CERCA, COBRO, DOBLE};
})();

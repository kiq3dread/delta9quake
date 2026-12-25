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
  // El guion de «Lo que debieron hacer»: quién espera, quién parte, cuándo entran juntos y cómo termina. t en cuadros desde el comienzo de la jugada.
  function guion(G, M, I, {nav, seVe}) {
    if (!I || !I.usa) return null; const R = M.R, X = M.a, Y = M.de, t0 = pelea0(M), ve = (a, b) => !seVe || seVe(sube(a, OJO), sube(b, CUERPO)), tope = k => Math.min(R.t - 1, (R.cae[k] ?? 1e9) - 1), en = (k, q) => R.en(k, Math.max(0, Math.min(tope(k), q)));
    // En la pelea se mueven por donde se movieron de verdad, de ida y vuelta, sin cruzar un portal ni meterse donde dejan de verse (ok).
    const tramo = (k, c, ok = () => true) => { const lim = d => { let n = 0; for (; n < 18; n += 2) { const a = en(k, c + d * n), b = en(k, c + d * (n + 2)); if (dist(a, b) > 60 || n >= 4 && !ok(b)) break; } return n; }; return [lim(-1), lim(1)]; };
    const vaiven = (k, c, t, [a, b] = tramo(k, c)) => { const w = Math.max(7, (a + b) / 2), x = Math.sin(t / w); return en(k, c + x * (x < 0 ? a : b)); };
    const mira = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), O = {X, Y, t0, usa: I.usa, fases: [], L: {}};
    const pelea = d => { const hp = Math.max(60, Y >= 0 ? R.hp(Y, t0) : 300); O.hp = hp; O.dPelea = Math.max(1.5, Math.min(2.8, hp / 86)) * S; O.tCae = O.tF + O.dPelea; O.fin = Math.round(O.tCae + 1.6 * S); O.vidaY = t => t < O.tF ? hp : Math.max(0, hp * (1 - (t - O.tF) / O.dPelea)); O.arma = (a, b) => PVP[zona(dist(a, b))].usa[0]; };
    const rumbo = (f, t) => { const a = f(t - 2), b = f(t + 2); return Math.hypot(b[0] - a[0], b[1] - a[1]) > 3 ? mira(a, b) : null; };
    if (I.usa === 'gira') {
      const A = I.gira.k; let c = t0, m = -1; for (let z = t0; z < M.q; z += 3) { let n = 0; for (const w of [-6, 0, 6]) { const y = en(Y, z + w); n += (ve(en(A, z + w), y) ? 1 : 0) + (ve(en(X, z + w), y) ? 1 : 0); } if (n > m) { m = n; c = z; } }
      const q0 = Math.max(0, c - 2.5 * S), yc = en(Y, c), L = {[Y]: tramo(Y, c, p => ve(en(A, c), p) && ve(en(X, c), p)), [X]: tramo(X, c, p => ve(p, yc)), [A]: tramo(A, c, p => ve(p, yc))}; O.A = A; O.q0 = q0; O.tF = c - q0; O.vida = (k, t) => R.hp(k, Math.min(q0 + t, t0 - 1)); pelea();
      O.pos = (k, t) => t < O.tF ? en(k, q0 + t) : vaiven(k, c, t - O.tF, L[k]);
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
      O.tapado = th !== null; th = Math.max(q0, (th ?? tope0) - 4);
      const Yp = en(Y, tm);
      const LX = tramo(X, cX, p => ve(p, Yp)), LY = tramo(Y, tm, p => ve(I.apoyo.punto, p) && ve(en(X, cX), p));
      // de ahí entra derecho a la pelea; si lo que hizo de verdad era igual de corto, repite su propio recorrido
      const Xh = en(X, th).slice(0, 3), Xp = en(X, cX).slice(0, 3), rX = nav.ruta(nav.cerca(...Xh), nav.cerca(...Xp)), dX = dist(Xh, Xp) < 40 ? null : rX.length && !rX.some(z => z.t === 'portal') ? correr(Xh, [...rX.slice(0, -1), {p: Xp, t: rX[rX.length - 1].t === 'anda' ? 'anda' : 'salta'}], nav) : null, recto = dX && dX.dur < (cX - th) * .85 ? dX : null;
      const lead = recto ? recto.dur : cX - th, tS = Math.max(th - q0, Math.max(tL, tm - q0) - lead); O.tF = tS + lead; O.espera = tS - (th - q0) > 12; pelea();
      const n = [-(Yp[1] - I.apoyo.punto[1]), Yp[0] - I.apoyo.punto[0]], ln = Math.hypot(...n) || 1, lado = [1, -1].map(z => { for (const w of [46, 26]) { const p = [I.apoyo.punto[0] + n[0] / ln * w * z, I.apoyo.punto[1] + n[1] / ln * w * z, I.apoyo.punto[2]], h = nav.piso(...p); if (h !== null && Math.abs(h - p[2]) < 24 && ve(p, Yp)) return w; } return 0; });
      const corre = t => c.en(t - tP), quieto = t => {                // esquiva de lado a lado; si hay una pared, solo hacia el lado libre; si no cabe, un poco adelante y atrás por donde vino
        const z = t - tL, [u, v] = lado; if (!u && !v) return c.en(c.dur - 5 * (1 - Math.cos(z / 11))); const s = u && v ? Math.sin(z / 13) : (1 - Math.cos(z / 13)) / 2 * (u ? 1 : -1), w = s >= 0 ? u : v; return [I.apoyo.punto[0] + n[0] / ln * w * s, I.apoyo.punto[1] + n[1] / ln * w * s, I.apoyo.punto[2]]; };
      const aY = mira(Xh, Yp), paso = dist(en(X, th), en(X, th - 7)) > 18 ? 0 : [18, 9].find(w => [-1, 1].every(z => { const h = nav.piso(Xh[0] - Math.sin(aY) * w * z, Xh[1] + Math.cos(aY) * w * z, Xh[2]); return h !== null && Math.abs(h - Xh[2]) < 40; })) || 0;
      O.vida = (k, t) => R.hp(k, k === X ? Math.min(q0 + t, th) : Math.min(q0 + t, td));
      O.pos = (k, t) => {
        if (k === A) return t < tP ? en(A, q0 + t) : t < tL ? [...corre(t), rumbo(corre, t) ?? mira(corre(t), Yp)] : [...quieto(t), mira(quieto(t), Yp)];
        if (k === Y) return q0 + t < tm ? en(Y, q0 + t) : vaiven(Y, tm, t - (tm - q0), LY);
        // mientras espera no se queda de piedra: pasitos de lado, mirando hacia el rival
        const h = th - q0; if (t < h) return en(X, q0 + t); if (t < tS) { const w = Math.min(1, (t - h) / 10) * Math.min(1, (tS - t) / 10), p = en(X, th - 7 * w * (1 - Math.cos((t - h) / 9)) / 2), z = paso * w * Math.sin((t - h) / 8); return [p[0] - Math.sin(aY) * z, p[1] + Math.cos(aY) * z, p[2], aY]; } if (t < O.tF) return recto ? (f => [...f(t), rumbo(f, t) ?? mira(Xh, Xp)])(z => recto.en(z - tS)) : en(X, th + (t - tS)); return vaiven(X, cX, t - O.tF, LX);
      };
      O.fases = [{t: 0, f: 'espera'}, {t: tP, f: 'parte'}, {t: O.tF, f: 'fuego'}, {t: O.tCae, f: 'fin'}].filter((x, i, l) => !i || x.t > l[i - 1].t + 4);
    } else {
      const A = I.atras.con, c = correr(I.atras.de, I.atras.ruta, nav), q0 = Math.max(0, I.ini - .8 * S), tP = I.ini - q0, tL = tP + c.dur; Object.assign(O, {A, q0, camino: c, tP, tL, de: I.atras.de, tF: null, tCae: null, fin: Math.round(tL + 2.4 * S), hp: null, vida: (k, t) => R.hp(k, Math.min(q0 + t, k === X ? I.ini : M.q - 1))});
      const corre = t => c.en(t - tP), qL = q0 + tL, B = en(A, qL), L = {[A]: tramo(A, qL), [Y]: tramo(Y, qL)};
      O.pos = (k, t) => { if (k === X) return t < tP ? en(X, q0 + t) : t < tL ? [...corre(t), rumbo(corre, t) ?? 0] : [...c.en(c.dur - 4 * (1 - Math.cos((t - tL) / 12))).slice(0, 3), mira(I.atras.punto, en(Y, qL))]; const p = q0 + t < qL ? en(k, q0 + t) : vaiven(k, qL, t - tL, L[k]); return k === A && t >= tL ? [p[0], p[1], p[2], mira(B, en(Y, qL))] : p; };
      O.fases = [{t: 0, f: 'nosolo'}, {t: tP, f: 'vuelve'}, {t: tL, f: 'juntos'}].filter((x, i, l) => !i || x.t > l[i - 1].t + 4);
    }
    O.resto = (k, t) => O.q0 + t < M.q - 1 ? en(k, O.q0 + t) : vaiven(k, M.q - 1, O.q0 + t - M.q + 1, O.L[k] = O.L[k] || tramo(k, M.q - 1));      // los demás: su recorrido real, y después se quedan por ahí
    // el ángulo que de verdad se ve en la jugada, para no prometer «dos lados» cuando le pegan desde el mismo
    if (I.usa === 'apoyo') { const zs = []; for (let t = Math.ceil(O.tF); t < O.tCae; t += 4) { const y = O.pos(Y, t), g = [O.A, X].map(k => { const p = O.pos(k, t); return Math.atan2(p[1] - y[1], p[0] - y[0]); }), d = Math.abs(g[0] - g[1]) * 180 / Math.PI; zs.push(d > 180 ? 360 - d : d); } zs.sort((a, b) => a - b); O.ang = Math.round(zs[zs.length >> 1] || 0); O.lados = O.ang >= 30; }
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

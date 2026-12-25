/* Lo que se ve en primera persona, igual en todos los visores del simulador: el arma en la mano, cohetes, granadas, rayos, explosiones, marcas,
   la cara del avatar y las barras de energía y armadura. Un solo lugar: lo usan simulador.html (peleas, partidas reales y mejores jugadas) y
   api/_beta/jugar.html (jugar contra la IA, la torre, online y sus repeticiones). Lo que se cambia aquí cambia en todos. Necesita fps.js y personajes.js.
   D9E.enMano(cam, ejes, s) -> punta del cañón · rail / bala / boom / cohete / granada / plasma · D9E.partes(() => dueño, tope) -> partículas y marcas
   D9E.siente(c, o, ahora) -> gesto de la cara · D9E.caraHud(ctx, o) · D9E.barras(ctx, o) · D9E.mira(ctx, x, y, u, pega) -> la mira que eligió cada uno (D9E.ponMira) */
(() => {
  const D9F = window.D9F, mas = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const VERDE = '#5ef08a', PLASMA = '#8fa8ff', LENTA = new Set(['g', 'gt', 'sg', 'gl', 'rl', 'rg']);      // las que patean de a un tiro

  // ===================== modelos 3D (hechos aquí: cajas y tubos) =====================
  // cada modelo mira hacia +x, con +y a la derecha y +z arriba: [x, y, z, normal x, y, z, r, g, b] por vértice
  const rgb3 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  function cara(M, P, c, centro) {                  // un polígono plano; la normal apunta hacia afuera del centro de la pieza
    const a = P[0], u = mas(P[1], a, -1), v = mas(P[2], a, -1), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], h = mas(P[1], centro, -1);
    const L = (Math.hypot(...n) || 1) * (n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0 ? -1 : 1);
    for (let i = 1; i + 1 < P.length; i++) for (const q of [a, P[i], P[i + 1]]) M.push(...q, n[0] / L, n[1] / L, n[2] / L, ...c);
  }
  function bloque(M, x0, x1, y0, y1, z0, z1, col) {
    const c = rgb3(col), m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], p = i => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    for (const l of [[1, 3, 7, 5], [0, 2, 6, 4], [2, 3, 7, 6], [0, 1, 5, 4], [4, 5, 7, 6], [0, 1, 3, 2]]) cara(M, l.map(p), c, m);
  }
  function tubo(M, x0, x1, r0, r1, y, z, col, n = 8, tapa = col) {      // a lo largo de x; r0 atrás y r1 adelante
    const c = rgb3(col), t = rgb3(tapa), m = [(x0 + x1) / 2, y, z], q = (x, r, i) => [x, y + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r];
    for (let i = 0; i < n; i++) {
      cara(M, r1 ? [q(x0, r0, i), q(x1, r1, i), q(x1, r1, i + 1), q(x0, r0, i + 1)] : [q(x0, r0, i), q(x0, r0, i + 1), [x1, y, z]], c, m);
      if (r1) cara(M, [[x1, y, z], q(x1, r1, i), q(x1, r1, i + 1)], t, m); cara(M, [[x0, y, z], q(x0, r0, i + 1), q(x0, r0, i)], c, m);
    }
  }
  const modelo = f => { const M = []; f(M); return new Float32Array(M); };
  const GRANADA = modelo(M => {                     // cuerpo cuadriculado, cuello de metal, palanca y anillo
    const N = 10, K = 6, p = (i, j) => { const a = j / K * Math.PI, b = i / N * 6.2832; return [-Math.cos(a) * 7.4, Math.sin(a) * Math.cos(b) * 5.6, Math.sin(a) * Math.sin(b) * 5.6]; };
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const c = rgb3((i + j) % 2 ? '#5f8a34' : '#3f6422'); cara(M, j === 0 ? [p(i, 0), p(i, 1), p(i + 1, 1)] : j === K - 1 ? [p(i, j), p(i + 1, j), p(i, K)] : [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], c, [0, 0, 0]); }
    tubo(M, 6.2, 9.4, 2.5, 2.1, 0, 0, '#aab0ba'); bloque(M, 7.6, 9, -1.1, 1.1, 1.5, 4, '#8d949f'); bloque(M, -2, 8.6, -1, 1, 5.4, 6.5, '#c3c9d2'); tubo(M, -1.1, 1.1, 5.9, 5.9, 0, 0, '#d8a531', 10);
  });
  const COHETE = modelo(M => {
    tubo(M, -10, 6, 2.6, 2.6, 0, 0, '#c9ced6'); tubo(M, 6, 13, 2.6, 0, 0, 0, '#d8412f'); tubo(M, 1.5, 3, 2.9, 2.9, 0, 0, '#d8412f'); tubo(M, -12, -10, 3.1, 2.3, 0, 0, '#4a4e57');
    bloque(M, -11, -5, -.4, .4, 2, 6, '#7d2a20'); bloque(M, -11, -5, -.4, .4, -6, -2, '#7d2a20'); bloque(M, -11, -5, 2, 6, -.4, .4, '#7d2a20'); bloque(M, -11, -5, -6, -2, -.4, .4, '#7d2a20');
  });
  const HIERRO = '#3a404b', CLARO = '#7b8594', NEGRO = '#22262e', MADERA = '#7a4a28', GUANTE = '#5b4636';
  const EN_MANO = {                                 // boca: dónde termina el cañón
    g: {boca: [15, 0, 0], m: modelo(M => { bloque(M, -8, 5, -2.6, 2.6, -2.4, 2.4, GUANTE); bloque(M, -8, -2, -3, 3, -2.8, 2.8, HIERRO); bloque(M, 4, 7, -2.9, 2.9, -2.6, 2.6, CLARO); })},
    mg: {boca: [20, 0, .4], m: modelo(M => { bloque(M, -6, 7, -1.5, 1.5, -1.6, 1.8, HIERRO); tubo(M, 7, 20, .75, .75, 0, .4, CLARO, 8, NEGRO); tubo(M, 7, 14, 1.25, 1.25, 0, .4, NEGRO); bloque(M, 0, 3, -.9, .9, -6, -1.6, NEGRO); bloque(M, -4, 5, -.5, .5, 1.8, 2.6, '#c79a3a'); bloque(M, -5, -3, -.9, .9, -5, -1.6, GUANTE); })},
    sg: {boca: [19, 0, .6], m: modelo(M => { tubo(M, 2, 19, 1.05, 1.05, -1.05, .7, CLARO, 8, NEGRO); tubo(M, 2, 19, 1.05, 1.05, 1.05, .7, CLARO, 8, NEGRO); bloque(M, -6, 4, -2.1, 2.1, -1.8, 2, HIERRO); bloque(M, 6, 13, -1.9, 1.9, -2.1, 0, MADERA); bloque(M, -11, -5, -1.2, 1.2, -4, .6, MADERA); })},
    gl: {boca: [15, 0, .4], m: modelo(M => { tubo(M, 4, 15, 2.5, 2.7, 0, .4, '#5d6b46', 10, NEGRO); tubo(M, 13.6, 15.2, 3.1, 3.1, 0, .4, CLARO, 10, NEGRO); tubo(M, -1, 5, 3.7, 3.7, 0, -.6, '#3f4a30', 8); bloque(M, -8, 0, -1.8, 1.8, -2, 2.2, HIERRO); bloque(M, -5, -2.6, -1, 1, -6, -2, GUANTE); bloque(M, -6, 6, -.5, .5, 3, 3.7, '#8ad35f'); })},
    rl: {boca: [19, 0, .6], m: modelo(M => { tubo(M, -10, 15, 2.6, 2.6, 0, .6, '#5a606c', 10, NEGRO); tubo(M, 14, 19, 2.6, 3.7, 0, .6, HIERRO, 10, NEGRO); tubo(M, 7, 8.6, 2.95, 2.95, 0, .6, '#ff5a3a', 10); tubo(M, -2, -.4, 2.95, 2.95, 0, .6, '#ff5a3a', 10); bloque(M, -5, 4, -2, 2, -3.6, -1.2, NEGRO); bloque(M, -3, -.6, -1, 1, -7.4, -3.4, GUANTE); bloque(M, 0, 4, -.5, .5, 3.1, 4.7, CLARO); })},
    lg: {boca: [19, 0, 0], m: modelo(M => { bloque(M, -8, 4, -2, 2, -2, 2, '#4a5870'); tubo(M, 4, 8, 2.4, 1.6, 0, 0, HIERRO, 8, '#9fd8ff'); bloque(M, 6, 19, 1.7, 2.5, -.4, .4, CLARO); bloque(M, 6, 19, -2.5, -1.7, -.4, .4, CLARO); bloque(M, 6, 17, -.4, .4, 1.6, 2.3, CLARO); tubo(M, 8, 13, .7, .4, 0, 0, '#d9f1ff'); bloque(M, -6, 2, -2.2, 2.2, 1, 1.5, '#9fd8ff'); bloque(M, -5, -2.6, -1, 1, -6, -2, GUANTE); })},
    rg: {boca: [23, 0, .3], m: modelo(M => { bloque(M, -9, 6, -1.7, 1.7, -2, 2, HIERRO); bloque(M, 6, 23, -1.3, -.6, -.5, 1.1, CLARO); bloque(M, 6, 23, .6, 1.3, -.5, 1.1, CLARO); bloque(M, 5, 21, -.45, .45, 0, .6, '#5ef08a'); for (const x of [8, 12, 16]) tubo(M, x, x + 1.4, 1.9, 1.9, 0, .3, NEGRO); bloque(M, -6, 3, -1.8, 1.8, .6, 1.1, '#5ef08a'); tubo(M, -4, 3, .8, .8, 0, 3, NEGRO); bloque(M, -5, -2.6, -.9, .9, -6, -2, GUANTE); })},
    pg: {boca: [15, 0, .2], m: modelo(M => { bloque(M, -8, 5, -2.2, 2.2, -2, 2.1, '#49506a'); tubo(M, 5, 15, 2, 1.4, 0, .2, HIERRO, 8, '#c9d4ff'); tubo(M, -4, 3, 1.5, 1.5, 0, 2.7, '#8fa8ff'); for (const x of [6.5, 9.5, 12]) tubo(M, x, x + .9, 2.4, 2.2, 0, .2, '#8fa8ff'); bloque(M, -5, -2.6, -1, 1, -6, -2, GUANTE); })},
    hmg: {boca: [20, 0, .3], m: modelo(M => { bloque(M, -8, 6, -2.2, 2.2, -2, 2.2, '#4b4a40'); bloque(M, -2, 4, -4.6, -2.2, -3.4, .8, '#6f6a3d'); bloque(M, -5, -2.6, -1, 1, -6, -2, GUANTE); bloque(M, -6, 3, -.5, .5, 2.2, 3, '#ffcf5a'); })}
  };
  const CANONES = modelo(M => { for (const a of [0, 2.094, 4.189]) tubo(M, 6, 20, .7, .7, Math.cos(a) * 1.15, Math.sin(a) * 1.15, CLARO, 6, NEGRO); tubo(M, 15, 16.2, 2.1, 2.1, 0, 0, NEGRO); });
  const SIERRA = modelo(M => {
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, q = (r, x) => [8.6, Math.cos(x) * r, Math.sin(x) * r]; cara(M, [[8.6, 0, 0], q(4.2, a), q(6.2, a + .25), q(4.2, a + .63)], rgb3(i % 2 ? '#c8d0dc' : '#98a2b2'), [0, 0, 0]); }
    tubo(M, 7, 9.4, 1.4, 1, 0, 0, '#d8412f');
  });
  EN_MANO.gt = EN_MANO.g;
  // ===================== el arma propia =====================
  // s: {arma, vivo, corre 0-1, paso (suma al caminar), golpe 1 → 0 (retroceso), pum 1 → 0 (fogonazo), zoom 0-1, cambio (baja al cambiar de arma)}
  // devuelve dónde está la punta del cañón, para que de ahí salgan los rayos
  let girador = 0;
  function enMano(cam, {F, R, U}, s) {
    const k = EN_MANO[s.arma] ? s.arma : 'mg', W = EN_MANO[k], corre = s.corre, golpe = s.golpe, pum = s.pum, zoom = s.zoom || 0, g = k === 'g' || k === 'gt', fuerza = {rl: 5, gl: 4.5, sg: 6, rg: 5, g: -7, gt: -7}[k] || 1.4, pasoX = s.paso * 1.6;
    const TAM = .6, x = 17 - golpe * fuerza * .7, y = 7 + Math.sin(pasoX) * .5 * corre - zoom * 1.5, z = -6.4 - Math.abs(Math.cos(pasoX)) * .45 * corre - (s.cambio || 0) * 22 - zoom * 9;
    const sitio = (a, b, c) => mas(mas(mas(cam.p, F, x + a), R, y + b), U, z + c), punta = sitio(...W.boca.map(v => v * TAM)), an = golpe * fuerza * .012;
    if (zoom < .7 && s.vivo) {
      const X = mas(F, U, an), Z = mas(U, F, -an), p = sitio(0, 0, 0); D9F.malla(W.m, p, [X, R, Z], TAM, true);
      if (k === 'hmg' || g) { girador += g ? (golpe > .1 ? .9 : .06) : pum > 0 ? .55 : 0; const c = Math.cos(girador), s = Math.sin(girador); D9F.malla(g ? SIERRA : CANONES, p, [X, mas(R.map(v => v * c), Z, s), mas(Z.map(v => v * c), R, -s)], TAM, true); }
      if (pum > 0 && !g && k !== 'lg') { const col = k === 'pg' ? PLASMA : k === 'rg' ? VERDE : '#ffb84a', q = LENTA.has(k); D9F.punto(punta, (q ? 9 : 6) * pum, col, .85, true); D9F.punto(punta, (q ? 4 : 2.6) * pum, '#fff6dc', 1, true); }
    }
    return punta;
  }

  // ===================== disparos =====================
  const cercaDe = p => q => clamp((dist(q, p) - 20) / 230, .12, 1);      // una explosión en la cara no deja la pantalla en blanco
  function rail(de, a, k, ojo, tope = 90) {         // núcleo recto y una espiral que se abre. k: de 0 a 1, cuánto lleva
    const v = mas(a, de, -1), Lv = Math.hypot(...v) || 1, d = v.map(q => q / Lv), s = Math.hypot(d[0], d[1]) || 1, A1 = [d[1] / s, -d[0] / s, 0], B1 = [A1[1] * d[2], -A1[0] * d[2], A1[0] * d[1] - A1[1] * d[0]];
    const f = Math.max(0, 1 - k * 1.8); if (f) { D9F.rayo(de, a, 11 * f + 2, VERDE, f * .7); D9F.rayo(de, a, 2.6, '#ffffff', f); }
    const n = Math.min(tope, Math.round(Lv / 9)), r = 5 + k * 9; for (let i = 0; i < n; i++) { const g = i * .62, q = mas(mas(mas(de, d, i * 9), A1, Math.cos(g) * r), B1, Math.sin(g) * r); if (dist(q, ojo) > 70) D9F.punto(q, 3.4 * (1 - k * .5), i % 2 ? VERDE : '#c6ffd8', (1 - k) * .85, true); }
  }
  function bala(de, a, k) { const v = mas(a, de, -1), q = Math.min(.75, k * .8); D9F.rayo(mas(de, v, q), mas(de, v, Math.min(1, q + .35)), 2.2, '#ffe3a0', .8 * (1 - k * .5)); }
  function boom(p, k, tam, ojo) {
    const f = cercaDe(ojo)(p), r = tam * f; D9F.punto(p, (70 + k * 150) * r, '#ff6a1f', (1 - k) * (1 - k) * .8 * f, true); if (k < .3) D9F.punto(p, 62 * r * (1 - k), '#fff3cf', (1 - k / .3) * f, true);
    const q = k * 2.2; if (q < 1) D9F.disco([p[0], p[1], p[2] + 1], 40 + q * 110 * r, '#ffb066', (1 - q) * .35);
  }
  function plasma(p, v) { D9F.punto(p, 17, PLASMA, .6, true); D9F.punto(p, 8, '#e8edff', 1, true); D9F.rayo(p, mas(p, v, -.012), 9, PLASMA, .5); }
  function granada(p, a, t, h) {                    // gira en el aire (a) y su luz parpadea cada vez más rápido; h: altura del piso, para la sombra
    const q = a * .7, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(q), sb = Math.sin(q);
    D9F.malla(GRANADA, p, [[ca * cb, ca * sb, sa], [-sb, cb, 0], [-sa * cb, -sa * sb, ca]]);
    if (h !== null && p[2] - h < 160) D9F.disco([p[0], p[1], h + 1.2], 9, '#000000', .45 * clamp(1 - (p[2] - h) / 170, 0, 1));
    const on = Math.sin(t * t * 9 + t * 8) > 0; D9F.punto(p, on ? 11 : 7, '#ff4030', on ? .6 : .2, true);
  }
  function cohete(p, v) {                           // apunta hacia donde va, con su llama atrás
    const s = Math.hypot(...v) || 1, X = v.map(v => v / s), m = Math.hypot(X[0], X[1]) || 1, Y = [X[1] / m, -X[0] / m, 0], Z = [Y[1] * X[2], -Y[0] * X[2], Y[0] * X[1] - Y[1] * X[0]], cola = mas(p, X, -11), f = .8 + Math.random() * .5;
    D9F.malla(COHETE, p, [X, Y, Z]); D9F.punto(cola, 20 * f, '#ff7a2a', .75, true); D9F.punto(cola, 9 * f, '#fff0c8', 1, true); D9F.rayo(cola, mas(cola, X, -30 * f), 11, '#ff9a3a', .8);
  }

  // ===================== partículas y marcas =====================
  // de(): quien las guarda, en .parts, .marcas y .tiembla (se pueden vaciar desde afuera)
  function partes(de, tope = 240) {
    const pocas = tope < 200, azar1 = () => Math.random() * 2 - 1, haciaAfuera = (n, k) => n.map(x => (azar1() + x) * k * (.4 + Math.random() * .6));
    function parte(x) { const J = de(); x.t = 0; J.parts.push(x); if (J.parts.length > tope) J.parts.shift(); }
    function chispas(p, n, col, cuantas, vel) { cuantas = Math.min(40, cuantas); for (let i = 0; i < cuantas; i++) parte({p: mas(p, n, 2), v: haciaAfuera(n, vel), vida: .25 + Math.random() * .3, r: 1.6, col, a: 1, g: 500, chispa: true}); }
    function polvo(p, n) { chispas(p, n, '#ffd9a0', 1, 130); parte({p: mas(p, n, 2), v: n.map(x => x * 22), vida: .35, r: 2, r2: 9, col: '#8d8a84', a: .4}); if (Math.random() < .5) mancha(p, n, 2.6); }
    function sangre(p, cuantas, vel) { cuantas = Math.min(40, cuantas); for (let i = 0; i < cuantas; i++) parte({p: p.slice(), v: haciaAfuera([0, 0, .5], vel), vida: .35 + Math.random() * .35, r: 2.4 + Math.random() * 2, col: i % 3 ? '#a01212' : '#d92a1c', a: .95, g: 700}); }
    function explosion(p, n) {
      const c = mas(p, n, 6);
      for (let i = 0; i < 9; i++) parte({p: c.slice(), v: haciaAfuera(n, 130), vida: .28 + Math.random() * .22, r: 14, r2: 34 + Math.random() * 16, col: i % 3 ? '#ff7a2a' : '#ffc14a', a: .75, luz: true, freno: 4});
      for (let i = 0; i < 6; i++) parte({p: c.slice(), v: mas(haciaAfuera(n, 60), [0, 0, 1], 34), vida: .8 + Math.random() * .5, r: 14, r2: 46, col: i % 2 ? '#3b3a3d' : '#55524f', a: .5, freno: 2, espera: .08});
      chispas(p, n, '#ffcf7a', pocas ? 8 : 16, 380);
    }
    function mancha(p, n, r) { const J = de(); J.marcas.push({p: mas(p, n, .6 + Math.random() * .3), n, r, t: 0}); if (J.marcas.length > 40) J.marcas.shift(); }
    function pasoPartes(dt) {
      const J = de();
      for (const x of J.parts) { x.t += dt; if (x.g) x.v[2] -= x.g * dt; const f = x.freno ? Math.max(0, 1 - x.freno * dt) : 1; for (let i = 0; i < 3; i++) { x.v[i] *= f; x.p[i] += x.v[i] * dt; } }
      J.parts = J.parts.filter(x => x.t < x.vida); for (const x of J.marcas) x.t += dt; J.marcas = J.marcas.filter(x => x.t < 9); J.tiembla = Math.max(0, (J.tiembla || 0) - dt * 1.6);
    }
    function estela(c, d, dt) { c.humo -= dt; if (c.humo <= 0 && c.arma !== 'pg') { const gl = c.arma === 'gl'; c.humo = gl ? .035 : .018; parte({p: mas(c.p, d, -8), v: [0, 0, 14], vida: gl ? .4 : .65, r: 4, r2: gl ? 9 : 17, col: '#9b9ba3', a: .3}); } }
    function pinta(ojo) {
      const cerca = cercaDe(ojo);
      for (const x of de().parts) {
        if (x.espera && x.t < x.espera) continue; const k = x.t / x.vida, a = x.a * (1 - k) * (x.r2 ? cerca(x.p) : 1);
        if (x.chispa) D9F.rayo(x.p, mas(x.p, x.v, -.035), x.r * 1.6, x.col, a); else D9F.punto(x.p, x.r2 ? x.r + (x.r2 - x.r) * Math.sqrt(k) : x.r, x.col, a, !!x.luz);
      }
    }
    const pintaMarcas = () => { for (const m of de().marcas) D9F.marca(m.p, m.n, m.r, '#0a0908', .75 * clamp((9 - m.t) / 2, 0, 1)); };
    return {parte, chispas, polvo, sangre, explosion, mancha, estela, paso: pasoPartes, pinta, pintaMarcas};
  }

  // ===================== la ficha de abajo =====================
  // La cara del avatar, como en los shooters de los 90: se queja, grita, se ríe al matar, se enoja disparando, mira para los lados y parpadea.
  // c: lo que recuerda (parte vacío) · o: {quien, total: vida + armor, vivo, kills, otroVivo (solo 1 contra 1), dispara}
  function siente(c, o, ahora) {
    const dt = Math.min(.1, (ahora - (c.t || ahora)) / 1000);
    if (c.o !== o.quien) Object.assign(c, {o: o.quien, total: o.total, kv: o.kills, otroVivo: !!o.otroVivo, g: 'normal', hasta: 0, fuego: 0, mira: 'normal', cambia: 0});
    c.t = ahora; const pon = (g, ms) => { c.g = g; c.hasta = ahora + ms; }, d = c.total - o.total; c.total = o.total;
    if (d > 0 && o.vivo && !(c.g === 'grita' && ahora < c.hasta)) pon(d >= 55 ? 'grita' : 'dolor', d >= 55 ? 900 : 450);
    if (o.kills > c.kv && o.vivo) pon('risa', 1600); c.kv = o.kills;      // cada kill suya
    if (o.otroVivo != null) { if (c.otroVivo && !o.otroVivo && o.vivo) pon('risa', 1800); c.otroVivo = o.otroVivo; }      // 1 contra 1: botó al otro
    c.fuego = o.dispara ? c.fuego + dt : Math.max(0, c.fuego - dt * 2);
    if (!o.vivo) return 'muerto';
    if (ahora < c.hasta) return c.g;
    if (c.fuego > 1.4) return 'enojo';
    if (ahora > c.cambia) { const r = Math.random(); c.mira = r < .55 ? 'normal' : r < .78 ? 'izq' : 'der'; c.cambia = ahora + (c.mira === 'normal' ? 1400 + Math.random() * 1600 : 500 + Math.random() * 500); }
    if (c.mira === 'normal') { if (!c.parpa || ahora > c.parpa + 130) c.parpa = ahora + 2000 + Math.random() * 3000; else if (ahora > c.parpa) return 'parpadea'; }
    return c.mira;
  }
  // o: {pj, lado, visor, siente, tose, q: vida de 0 a 1, vivo, borde: color, cx, abajo, fw: ancho, u, t}
  function caraHud(ctx, o) {
    if (!window.D9P || !D9P.cara) return;
    const {cx, abajo, fw, u, t, q} = o, gesto = o.tose && o.siente !== 'grita' && o.siente !== 'muerto' ? 'dolor' : o.siente, herida = !o.vivo ? 4 : q >= .8 ? 0 : q >= .6 ? 1 : q >= .4 ? 2 : q >= .2 ? 3 : 4, im = D9P.cara(o.pj, o.lado, o.visor, gesto, herida);
    const bh = fw * .86, bx = cx - fw / 2, by = abajo - bh, e = Math.floor(Math.min((fw - 6 * u) / im.width, (bh - 6 * u) / im.height) * 2) / 2 || 1, iw = im.width * e, ih = im.height * e;      // caja fija; la cara entra entera, en pixeles parejos
    const x = cx - iw / 2, y = abajo - ih - 2 * u, sacude = gesto === 'grita' ? Math.sin(t * 70) * 1.5 * u : 0;
    const fondo = ctx.createLinearGradient(0, by, 0, abajo); fondo.addColorStop(0, 'rgba(30,34,44,.85)'); fondo.addColorStop(1, 'rgba(8,10,15,.85)'); ctx.fillStyle = fondo; ctx.fillRect(bx, by, fw, bh);
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, fw, bh); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x + sacude, y, iw, ih);
    if (o.siente === 'dolor' || o.siente === 'grita') { ctx.fillStyle = 'rgba(255,30,20,.22)'; ctx.fillRect(bx, by, fw, bh); }
    ctx.restore(); ctx.save(); ctx.strokeStyle = o.borde; ctx.lineWidth = 2 * u; ctx.strokeRect(bx, by, fw, bh); ctx.restore();
  }
  // energía (roja) hacia la izquierda y armadura (azul) hacia la derecha de la cara; se vacían hacia el medio
  // o: {vida, armor, topeV, topeA, cx, hy, fw, hg, hb, ha, u, t, chico}
  function barras(ctx, o) {
    const {cx, hy, fw, hg, hb, ha, u, t, chico: TACTIL} = o;
    for (const [s, v, tope, c1, c2, nom] of [[-1, o.vida, o.topeV, '#ff6a55', '#c9201a', 'ENERGÍA'], [1, o.armor, o.topeA, '#6cb6ff', '#1f6fe0', 'ARMADURA']]) {
      const q = clamp(v / tope, 0, 1), x0 = cx + s * hg, bajo = s < 0 && v > 0 && v <= 50, w = hb * q;
      ctx.fillStyle = 'rgba(8,10,15,.62)'; ctx.fillRect(Math.min(x0, x0 + s * hb) - 2 * u, hy - 2 * u, hb + 4 * u, ha + 4 * u);
      const g = ctx.createLinearGradient(0, hy, 0, hy + ha); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.globalAlpha = bajo ? .65 + .35 * Math.sin(t * 9) : 1; ctx.fillRect(Math.min(x0, x0 + s * w), hy, w, ha); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(8,10,15,.55)'; for (let k = 1; k < 4; k++) ctx.fillRect(x0 + s * hb * k / 4 - u * .5, hy, u, ha);
      ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.textAlign = 'center'; ctx.font = `800 ${(TACTIL ? 22 : 34) * u}px Inter, system-ui, sans-serif`; ctx.lineWidth = 4 * u;
      const n = Math.max(0, Math.round(v)), nx = cx + s * (fw / 2 + (hg - fw / 2) / 2), ny = hy + ha / 2 + (TACTIL ? 8 : 12) * u; ctx.strokeText(n, nx, ny); ctx.fillStyle = s < 0 ? (v > 50 ? '#ffffff' : '#ff6a55') : '#cfe5ff'; ctx.fillText(n, nx, ny);
      ctx.textAlign = s < 0 ? 'right' : 'left'; ctx.font = `700 ${(TACTIL ? 9 : 11) * u}px Inter, system-ui, sans-serif`; ctx.lineWidth = 3 * u; ctx.strokeText(nom, x0, hy - 6 * u); ctx.fillStyle = c1; ctx.fillText(nom, x0, hy - 6 * u);
    }
  }
  // cómo se reparten la energía y el armor de un total (las grabaciones traen la suma): el armor se lleva dos tercios de cada golpe mientras dure
  function reparte(total, topeV = 200, topeA = 100) { const falta = Math.max(0, topeV + topeA - total), armor = Math.max(0, topeA - falta * .66); return {vida: Math.max(0, total - armor), armor: Math.min(armor, total)}; }

  // ===================== la mira =====================
  // Cada uno elige tipo, color y tamaño en las opciones de Jugar. Se guarda en este navegador y vale en todos los visores.
  const MIRAS = [['cruz', 'Cruz'], ['cruzp', 'Cruz con punto'], ['llena', 'Cruz cerrada'], ['te', 'Cruz sin línea de arriba'], ['punto', 'Punto'], ['circulo', 'Círculo'], ['circulop', 'Círculo con punto'], ['equis', 'Equis']];
  const CLAVE_M = 'd9-jugar-mira', FABRICA_M = {t: 'cruz', c: '#ffffff', s: 100}, MIRA = {...FABRICA_M}, GOLPE = '#ff4b3e';
  function tomaMira(o) {                            // solo entra lo que sirve
    if (!o || typeof o !== 'object') return; if (MIRAS.some(m => m[0] === o.t)) MIRA.t = o.t; if (/^#[0-9a-f]{6}$/i.test(o.c)) MIRA.c = o.c.toLowerCase();
    if (Number.isFinite(o.s)) MIRA.s = clamp(Math.round(o.s / 10) * 10, 50, 300);
  }
  const leeMira = () => { try { tomaMira(JSON.parse(localStorage.getItem(CLAVE_M))); } catch { /* la de siempre */ } };
  function ponMira(o) { tomaMira(o); try { localStorage.setItem(CLAVE_M, JSON.stringify(MIRA)); } catch { /* sin guardar */ } }
  leeMira(); addEventListener('storage', e => { if (e.key === CLAVE_M) leeMira(); });      // Jugar va dentro del Simulador: si se cambia ahí, el visor de afuera se entera
  // u: lo que mide un punto en la pantalla · pega: acabas de darle a alguien (cambia de color y salen cuatro marcas)
  function mira(ctx, x, y, u, pega, m = MIRA) {
    const k = m.s / 100, r = 9 * u * k, h = 3 * u * k, g = 2 * u * Math.sqrt(k), d = r * .75, [R, G, B] = rgb3(m.c), avisa = R > .75 && G < .55 && B < .5 ? '#ffffff' : GOLPE;      // con la mira roja, el golpe se avisa en blanco
    const L = {cruz: [[-r, 0, -h, 0], [h, 0, r, 0], [0, -r, 0, -h], [0, h, 0, r]], llena: [[-r, 0, r, 0], [0, -r, 0, r]], te: [[-r, 0, -h, 0], [h, 0, r, 0], [0, h, 0, r]], equis: [-1, 1].flatMap(a => [-1, 1].map(b => [a * h * .75, b * h * .75, a * d, b * d]))};
    const lineas = L[m.t === 'cruzp' ? 'cruz' : m.t] || [], punto = {punto: 2.6, cruzp: 1.4, circulop: 1.5}[m.t] * u * k, aro = m.t.startsWith('circulo') ? 8 * u * k : 0;
    ctx.save(); ctx.lineCap = 'butt';
    for (const [col, mas2] of [['rgba(0,0,0,.7)', u], [pega ? avisa : m.c, 0]]) {      // primero el borde oscuro, para que se vea en paredes claras
      ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = g + mas2 * 2; ctx.beginPath();
      for (const [a, b, c, e] of lineas) { ctx.moveTo(x + a, y + b); ctx.lineTo(x + c, y + e); } if (aro) { ctx.moveTo(x + aro, y); ctx.arc(x, y, aro, 0, 6.2832); } ctx.stroke();
      if (punto) { ctx.beginPath(); ctx.arc(x, y, Math.max(punto, .8) + mas2, 0, 6.2832); ctx.fill(); }
    }
    if (pega) { const b = Math.max(7 * u, r * .78), a = b + 7 * u; ctx.strokeStyle = avisa; ctx.lineWidth = 2.5 * u; ctx.beginPath(); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(x + i * b, y + j * b); ctx.lineTo(x + i * a, y + j * a); } ctx.stroke(); }
    ctx.restore();
  }

  window.D9E = {enMano, rail, bala, boom, plasma, granada, cohete, partes, siente, caraHud, barras, reparte, cercaDe, LENTA, mira, MIRA, MIRAS, FABRICA_M, ponMira};
})();

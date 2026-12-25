/* Movimiento, empujes y tiempos de arma iguales a los del server Bot Training (Quake Live, Clan Arena), para jugar.html y online.js.
   Los valores salen de la configuración de ese server; la copia se comprobó repitiendo las teclas de una partida grabada (ver CAMBIOS.md, 2026-12-23).
   D9Q.paso(o, tecla, dt, col, tras) mueve a un jugador -> {salto, cae, sube}. tecla: {f, r, u} de -127 a 127 (adelante, derecha, arriba: 127 salta, -127 agacha), giro, y tope si no son 320. tras(o): se llama en cada paso, para los jump pads
   D9Q.empuja(o, dirección, daño, escala) -> el empuje que recibió · D9Q.explosion(...) -> a quién alcanza, con cuánto daño y qué empuje
   D9Q.arma(o, dispara, ms, recarga, alcanza) -> true cuando sale un tiro · D9Q.pide(o, arma): cambia de arma con sus tiempos
   o: {w: pies, v: velocidad, suelo, agachado} y lo que se guarda aquí: tS (ms desde el último salto), tG (ms sin roce) y gK (si fue por un golpe) */
(function () {
  'use strict';
  const GRAV = 800, CORRE = 320, SALTO = 275, FRENO = 100, ROCE = 6, ACEL = 10, AIRE = 1, AGACHA = .25, PELDANO = 22, LLANO = .7, PEGA = 1.001;
  const ENTRE = 100, SEGUIDO = 500, MAS = .4;      // ms mínimos entre saltos; un salto a menos de 500 ms del anterior sube hasta 40 % más
  const HOP = .55, CUADRO = .004;                  // corriendo solo hacia adelante gana .55 por cuadro, a 250 cuadros por segundo
  const CENTRO = 24, TOPE_E = 120;                 // el centro del cuerpo, desde los pies · el empuje más fuerte
  const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const largo = a => Math.hypot(a[0], a[1], a[2]), unidad = a => { const l = largo(a); return l ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; };
  const corta = (v, n) => { let k = punto(v, n); k = k < 0 ? k * PEGA : k / PEGA; return [v[0] - n[0] * k, v[1] - n[1] * k, v[2] - n[2] * k]; };      // la velocidad que queda al tocar una superficie

  function paso(o, c, dt, col, tras) {
    const n = Math.max(1, Math.ceil(dt / .008 - 1e-6)), h = dt / n, ev = {salto: false, cae: 0, sube: 0};
    for (let i = 0; i < n; i++) { uno(o, c, h, col, ev); if (tras) tras(o); }
    return ev;
  }
  function uno(o, c, h, col, ev) {
    const ms = h * 1000; o.tS = (o.tS ?? 1e6) + ms;
    if (c.u < 0) o.agachado = true; else if (o.agachado && col.libre(o.w)) o.agachado = false;
    if (!col.libre(o.w, o.agachado)) { const q = col.saca(o.w, o.agachado); if (q) o.w = q; }
    col.con(o.agachado, () => {
      const m = {o, c, h, col, ev, v0: o.v.slice(), n: null, anda: false};
      piso(m);
      if (o.tG > 0) { o.tG -= ms; if (o.tG <= 0) { o.tG = 0; o.gK = false; } }
      if (m.anda && puede(m)) { saltar(m); vuela(m); } else if (m.anda) camina(m); else vuela(m);
      piso(m);
    });
  }
  function piso(m) {                              // qué hay bajo los pies
    const {o} = m, g = m.col.traza(o.w, [o.w[0], o.w[1], o.w[2] - .25]); m.n = null; m.anda = false;
    if (!g || o.v[2] > 0 && punto(o.v, g.n) > 10) { o.suelo = false; return; }
    m.n = g.n; if (g.n[2] < LLANO) { o.suelo = false; return; }      // más de 45 grados: resbala
    m.anda = true;
    if (!o.suelo) { m.ev.cae = Math.min(m.ev.cae, m.v0[2]); if (m.v0[2] < -200) o.tG = 250; }
    o.suelo = true;
  }
  const puede = m => m.c.u > 9 && m.o.tS >= ENTRE;      // manteniendo saltar sigue saltando
  function saltar(m) {
    const {o} = m; o.v[2] = SALTO * (o.tS > 0 && o.tS < SEGUIDO ? (SEGUIDO - o.tS) / SEGUIDO * MAS + 1 : 1);
    m.n = null; m.anda = false; o.suelo = false; o.tS = 0; m.ev.salto = true;
  }
  function roce(m) {
    const v = m.o.v, s = m.anda ? Math.hypot(v[0], v[1]) : largo(v); if (s < 1) { v[0] = v[1] = 0; return; }
    if (!m.anda || m.o.gK) return;
    const k = Math.max(0, s - Math.max(s, FRENO) * ROCE * m.h) / s; v[0] *= k; v[1] *= k; v[2] *= k;
  }
  function quiere(m) {                            // hacia dónde y a qué velocidad: saltar o agacharse en el aire resta, porque las teclas se reparten
    const {f, r, u, giro, tope = CORRE} = m.c, t = Math.hypot(f, r, u), cg = Math.cos(giro), sg = Math.sin(giro); let F = [cg, sg, 0], R = [sg, -cg, 0]; if (!t) return [[0, 0, 0], 0];
    if (m.anda) { F = unidad(corta(F, m.n)); R = unidad(corta(R, m.n)); }
    const d = [0, 1, 2].map(i => F[i] * f + R[i] * r), l = largo(d); return [unidad(d), l * tope * Math.max(Math.abs(f), Math.abs(r), Math.abs(u)) / (127 * t)];
  }
  function acelera(m, d, s, a) {
    const v = m.o.v, falta = s - punto(v, d), tope = m.c.tope || CORRE; let q = 0;
    if (falta > 0) q = Math.min(a * m.h * s, falta);
    else if (m.c.f > 0 && !m.c.r) { const h = Math.hypot(v[0], v[1]); if (h <= tope * 2) q = (h > tope ? (tope * 2 - h) / tope * HOP : HOP) * m.h / CUADRO; }
    v[0] += d[0] * q; v[1] += d[1] * q; v[2] += d[2] * q;
  }
  function camina(m) {
    const {o} = m; roce(m); let [d, s] = quiere(m); if (o.agachado) s = Math.min(s, (m.c.tope || CORRE) * AGACHA);
    acelera(m, d, s, o.gK ? AIRE : ACEL); if (o.gK) o.v[2] -= GRAV * m.h;
    o.v = corta(o.v, m.n); if (o.v[0] || o.v[1]) peldano(m, false);
  }
  function vuela(m) { const {o} = m; roce(m); const [d, s] = quiere(m); acelera(m, d, s, AIRE); if (m.n) o.v = corta(o.v, m.n); peldano(m, true); }

  // avanza resbalando por lo que toca. -> true si tocó algo
  function resbala(m, cae) {
    const {o, col, h} = m; let fin = null, prim = o.v.slice(), falta = h, i = 0; const N = [];
    if (cae) { fin = o.v.slice(); fin[2] -= GRAV * h; o.v[2] = (o.v[2] + fin[2]) / 2; prim[2] = fin[2]; if (m.n) o.v = corta(o.v, m.n); }
    if (m.n) N.push(m.n); N.push(unidad(o.v));
    for (; i < 4; i++) {
      const a = o.w, g = col.traza(a, [a[0] + o.v[0] * falta, a[1] + o.v[1] * falta, a[2] + o.v[2] * falta]), t = g ? g.t : 1;
      if (t > 0) o.w = [a[0] + o.v[0] * falta * t, a[1] + o.v[1] * falta * t, a[2] + o.v[2] * falta * t];
      if (!g) break;
      falta -= falta * t; if (N.length >= 5) { o.v = [0, 0, 0]; return true; }
      if (N.some(n => punto(g.n, n) > .99)) { for (let k = 0; k < 3; k++) o.v[k] += g.n[k]; continue; }
      N.push(g.n);
      for (let a = 0; a < N.length; a++) {
        if (punto(o.v, N[a]) >= .1) continue;
        let v = corta(o.v, N[a]), f = fin && corta(fin, N[a]);
        for (let b = 0; b < N.length; b++) {
          if (b === a || punto(v, N[b]) >= .1) continue;
          v = corta(v, N[b]); if (f) f = corta(f, N[b]);
          if (punto(v, N[a]) >= 0) continue;
          const e = unidad(cruz(N[a], N[b])), k = punto(e, o.v); v = [e[0] * k, e[1] * k, e[2] * k]; if (fin) { const q = punto(e, fin); f = [e[0] * q, e[1] * q, e[2] * q]; }      // un rincón: solo se puede ir por la esquina
          for (let z = 0; z < N.length; z++) if (z !== a && z !== b && punto(v, N[z]) < .1) { o.v = [0, 0, 0]; return true; }
        }
        o.v = v; if (fin) fin = f; break;
      }
    }
    if (fin) o.v = fin; if (o.tG > 0) o.v = prim;      // recién caído o golpeado: no pierde la velocidad contra lo que roza
    return i > 0;
  }
  function peldano(m, cae) {                      // lo mismo, subiendo peldaños de hasta 22
    const {o, col} = m, w0 = o.w.slice(), v0 = o.v.slice(); if (!resbala(m, cae)) return;
    const [alto] = col.hasta(w0, [w0[0], w0[1], w0[2] + PELDANO]), sube = alto[2] - w0[2];
    o.w = alto; o.v = v0.slice(); resbala(m, cae);
    const [baja, g] = col.hasta(o.w, [o.w[0], o.w[1], o.w[2] - sube]); o.w = baja; if (g && punto(o.v, g.n) < .001) o.v = corta(o.v, g.n);
    if (!col.traza(w0, o.w)) return;              // se podía ir derecho: no fue un peldaño
    const d = o.w[2] - w0[2]; if (d > 2) m.ev.sube += d;
    if (d <= 0) return;
    if (!m.n && v0[2] > 0) { o.v[0] *= .97; o.v[1] *= .97; }
    const agachado = o.agachado && !m.n && o.v[2] >= 0 && o.tS >= SEGUIDO; if (!puede(m) && !agachado) return;      // con salto apretado, un peldaño impulsa otro salto
    const p = [w0[0] + v0[0] * m.h, w0[1] + v0[1] * m.h, w0[2] + v0[2] * m.h], a = [p[0], p[1], p[2] + PELDANO]; if (!col.libre(a)) return;
    const q = col.traza(a, [p[0], p[1], p[2] - PELDANO]); if (!q || q.n[2] < LLANO) return;
    if (puede(m) || !col.traza(o.w, [o.w[0], o.w[1], o.w[2] - 64], 1)) saltar(m);
  }

  // ===================== golpes =====================
  function empuje(d, dmg, esc) { const k = Math.min(TOPE_E, Math.trunc(dmg * esc)), l = largo(d); return k > 0 && l ? d.map(x => x / l * k * 5) : [0, 0, 0]; }
  function recibe(o, e) {                         // e: la velocidad que suma un golpe. Mientras dura (hasta 200 ms) no hay roce
    const k = largo(e) / 5; if (k < .5) return; for (let i = 0; i < 3; i++) o.v[i] += e[i];
    if (!(o.tG > 0)) { o.tG = Math.min(200, 2 * k); o.gK = true; }
  }
  const alto = o => o.agachado ? 40 : 56;
  // la distancia de un punto al cuerpo (la caja del jugador, con 1 de margen)
  function lejos(p, o) { const f = (x, a, b) => x < a ? a - x : x > b ? x - b : 0; return Math.hypot(f(p[0], o.w[0] - 16, o.w[0] + 16), f(p[1], o.w[1] - 16, o.w[1] + 16), f(p[2], o.w[2] - 1, o.w[2] + alto(o) + 1)); }
  // A: el arma (d, radio, splash, base: el daño con que se calcula el empuje, emp y propio: escalas) · dir: hacia dónde iba · n: la superficie · directo: a quién le pegó de lleno · seVe(a, b)
  function explosion(A, p, n, dir, dueno, directo, cuerpos, seVe) {
    const l = [], a = n ? p.map((x, i) => x + n[i]) : p, b = A.recto && dir ? a.map((x, i) => x - dir[i] * 10) : null;
    for (const o of cuerpos) {
      const mio = o === dueno; if (o === directo) { l.push({o, d: A.d, e: empuje(dir || [0, 0, 1], A.d, A.emp)}); continue; }
      const r = lejos(p, o); if (r > A.radio) continue;
      const m = [o.w[0], o.w[1], o.w[2] + alto(o) / 2], ve = q => [[0, 0], [15, 15], [15, -15], [-15, 15], [-15, -15]].some(([x, y]) => seVe(q, [m[0] + x, m[1] + y, m[2]])); if (!ve(a) || b && !ve(b)) continue;      // detrás de un muro no alcanza
      const k = 1 - r / A.radio, v = [o.w[0] - p[0], o.w[1] - p[1], o.w[2] + CENTRO - p[2] + 24];
      l.push({o, d: mio ? 0 : Math.max(1, Math.trunc(k * A.splash)), e: empuje(v, Math.trunc(k * (A.base || A.splash)), mio && A.propio || A.emp)});      // en CA nadie se daña solo
    }
    return l;
  }
  // el rayo toca el cuerpo (una cápsula)? -> distancia o null
  function toca(p, d, o, L) {
    const R2 = 256, z0 = o.w[2] + 15, z1 = o.w[2] + alto(o) - 15, x = p[0] - o.w[0], y = p[1] - o.w[1]; let m = null;
    const pone = (t, sale) => { if (sale < 0) return; t = Math.max(0, t); if (t <= L && (m === null || t < m)) m = t; };
    const a = d[0] * d[0] + d[1] * d[1], b = x * d[0] + y * d[1], D = b * b - a * (x * x + y * y - R2);      // el tubo
    if (a > 1e-9 && D >= 0) { const s = Math.sqrt(D), t = Math.max(0, (-b - s) / a), z = p[2] + d[2] * t; if (z >= z0 && z <= z1) pone(t, (-b + s) / a); }
    for (const zc of [z0, z1]) { const z = p[2] - zc, q = b + z * d[2], s = q * q - (x * x + y * y + z * z - R2); if (s >= 0) pone(-q - Math.sqrt(s), -q + Math.sqrt(s)); }      // las dos puntas redondas
    return m;
  }

  // ===================== armas =====================
  const BAJA = 200, SUBE = 200;                   // ms en guardar un arma y en sacar la otra
  // Los 20 perdigones van siempre a los mismos lugares: dos anillos de 6 y uno de 8
  const ANILLOS = Array.from({length: 20}, (_, i) => i < 6 ? [4000, (i - 20) * Math.PI / 3] : i < 12 ? [8000, i * Math.PI / 3 + 30] : [12000, i * Math.PI / 4]).map(([r, a]) => [Math.cos(a) * r / 131072, Math.sin(a) * r / 131072]);
  function ejes(d) { let i = 0; for (let k = 1; k < 3; k++) if (Math.abs(d[k]) < Math.abs(d[i])) i = k; const R = unidad([0, 1, 2].map(k => (k === i ? 1 : 0) - d[i] * d[k])); return [R, cruz(d, R)]; }
  function perdigones(d) { const [R, U] = ejes(d); return ANILLOS.map(([x, y]) => unidad([0, 1, 2].map(k => d[k] + R[k] * x + U[k] * y))); }
  function abre(d, s) { if (!s) return d; const [R, U] = ejes(d), a = Math.random() * 6.2832, z = () => Math.random() * 2 - 1, x = Math.cos(a) * z() * s, y = Math.sin(a) * z() * s; return unidad([0, 1, 2].map(k => d[k] + R[k] * x + U[k] * y)); }
  // o.arma: la que tiene en la mano · o.pide: la que pidió · o.tA: ms que faltan · o.eA: '' lista, d disparando, b guardando, s sacando
  function pide(o, k) { o.pide = k; }
  function arma(o, fuego, ms, recarga, alcanza) {
    o.tA = o.tA || 0; o.eA = o.eA || ''; o.pide = o.pide || o.arma; if (o.tA > 0) o.tA -= ms;
    if ((o.tA <= 0 || o.eA !== 'd') && o.pide !== o.arma && o.eA !== 'b') { o.eA = 'b'; o.tA += BAJA; }      // después de disparar hay que esperar la recarga para cambiar
    if (o.tA > 0) return false;
    if (o.eA === 'b') { o.arma = o.pide; o.eA = 's'; o.tA += SUBE; return false; }
    if (o.eA === 's') { o.eA = ''; return false; }
    if (!fuego || alcanza && !alcanza()) { o.tA = 0; o.eA = ''; return false; }
    o.eA = 'd'; o.tA += recarga(o.arma); return true;
  }
  window.D9Q = {GRAV, CORRE, SALTO, CENTRO, BAJA, SUBE, paso, empuje, recibe, explosion, toca, perdigones, abre, pide, arma, alto};
})();

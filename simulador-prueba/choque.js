/* Choques reales del jugador con el mapa, para jugar.html. Los datos vienen en la cabecera de mapas/3d/<mapa>.bin ("c", ver mapas_3d.py);
   un mapa sin ellos sigue con el piso aprendido (pisos.js).
   D9C.crear(d.c) -> {traza(p, q) -> {t: 0 a 1, n: hacia dónde mira} o null, libre(p), piso(p, sube, baja) -> altura o null, mover(o, dt, gravedad, tope, paso) -> chocó (tope: hasta qué pendiente sube, como altura de su normal; sin él, 45 grados. paso: el peldaño más alto que sube caminando; sin él, 18), saca(p) -> lugar libre o null}
   Las posiciones son las de los pies; el cuerpo es la caja del jugador de Quake: 30 x 30 x 56, o 40 de alto agachado (o.agachado; en libre y saca, el último dato). */
(function () {
  'use strict';
  const LADO = 15, ALTO = 56, BAJO = 40, CEL = 128, EPS = .125, SUBE = 18, LLANO = .7;      // LLANO: 45 grados, el piso de Quake
  function crear(c) {
    const S = [], SA = [], grid = new Map(), clave = (x, y) => (x + 512) * 1024 + y + 512;
    // P: planos [x, y, z, d] que miran hacia afuera, ya corridos por el tamaño del cuerpo: basta con mover un punto
    const suma = (P, x0, x1, y0, y1) => {
      const corre = alto => P.map(([x, y, z, d]) => [x, y, z, d + LADO * (Math.abs(x) + Math.abs(y)) + (z < 0 ? -z * alto : 0)]); SA.push(corre(BAJO)); const i = S.push(corre(ALTO)) - 1, f = v => Math.floor(v / CEL);
      for (let x = f(x0 - LADO - 1); x <= f(x1 + LADO + 1); x++) for (let y = f(y0 - LADO - 1); y <= f(y1 + LADO + 1); y++) { const k = clave(x, y), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
    };
    for (const b of c.b) {
      const P = []; let x0 = -4096, x1 = 4096, y0 = -4096, y1 = 4096;
      for (let i = 0; i < b.length; i += 4) { const [x, y, z, d] = b.slice(i, i + 4); P.push([x, y, z, d]); if (x > .999) x1 = d; else if (x < -.999) x0 = -d; else if (y > .999) y1 = d; else if (y < -.999) y0 = -d; }
      suma(P, x0, x1, y0, y1);
    }
    for (let i = 0; i < c.t.length; i += 9) {             // superficies curvas: cada triángulo es una cuña de 4 de grueso
      const p = [0, 3, 6].map(k => c.t.slice(i + k, i + k + 3)), u = resta(p[1], p[0]), v = resta(p[2], p[0]), n = unidad(cruz(v, u)); if (!n) continue;      // el frente, igual que en las caras del dibujo
      const d = punto(n, p[0]), P = [[...n, d], [-n[0], -n[1], -n[2], 4 - d]], M = [0, 1, 2].map(k => [Math.min(p[0][k], p[1][k], p[2][k], ...p.map(q => q[k] - n[k] * 4)), Math.max(p[0][k], p[1][k], p[2][k], ...p.map(q => q[k] - n[k] * 4))]);
      for (let k = 0; k < 3; k++) { const e = unidad(cruz(n, resta(p[(k + 1) % 3], p[k]))); if (e) { const s = punto(e, resta(p[(k + 2) % 3], p[k])) > 0 ? -1 : 1; P.push([e[0] * s, e[1] * s, e[2] * s, punto(e, p[k]) * s]); } }
      for (let k = 0; k < 3; k++) { const a = [0, 0, 0], b = [0, 0, 0]; a[k] = 1; b[k] = -1; P.push([...a, M[k][1]], [...b, -M[k][0]]); }
      suma(P, M[0][0], M[0][1], M[1][0], M[1][1]);
    }
    const marca = new Int32Array(S.length); let vez = 0, A = S;      // A: con qué cuerpo se está midiendo, de pie o agachado
    const con = (ag, f) => { if (!ag) return f(); A = SA; try { return f(); } finally { A = S; } };
    const cada = (p, q, f) => {
      vez++; const F = v => Math.floor(v / CEL);
      for (let x = F(Math.min(p[0], q[0])); x <= F(Math.max(p[0], q[0])); x++) for (let y = F(Math.min(p[1], q[1])); y <= F(Math.max(p[1], q[1])); y++) for (const i of grid.get(clave(x, y)) || []) if (marca[i] !== vez) { marca[i] = vez; if (f(A[i])) return true; }
      return false;
    };
    const libre = p => !cada(p, p, P => { for (const n of P) if (n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - n[3] > -.01) return false; return true; });
    function traza(p, q, menos = 0) {              // menos: con el cuerpo así de más angosto
      let m = 1, nm = null;
      cada(p, q, P => {
        let en = -1, sale = 1, ne = null, fuera = false;
        for (const n of P) {
          const k = n[3] - (menos && menos * (Math.abs(n[0]) + Math.abs(n[1]))), a = n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - k, b = n[0] * q[0] + n[1] * q[1] + n[2] * q[2] - k;
          if (a > 0) fuera = true; if (a > 0 && (b >= EPS || b >= a)) return false; if (a <= 0 && b <= 0) continue;
          if (a > b) { const t = Math.max(0, (a - EPS) / (a - b)); if (t > en) { en = t; ne = n; } } else sale = Math.min(sale, (a + EPS) / (a - b));
        }
        if (fuera && en < sale && en > -1 && en < m) { m = en; nm = ne; }
        return false;
      });
      return nm && {t: m, n: nm};
    }
    const hasta = (p, q) => { const g = traza(p, q); return [g ? [p[0] + (q[0] - p[0]) * g.t, p[1] + (q[1] - p[1]) * g.t, p[2] + (q[2] - p[2]) * g.t] : q.slice(), g]; };
    function piso(p, sube = SUBE, baja = 64) { const a = [p[0], p[1], p[2] + sube]; if (!libre(a)) return null; const [r, g] = hasta(a, [p[0], p[1], p[2] - baja]); return g && g.n[2] >= .7 ? r[2] : null; }
    // avanza resbalando por lo que toca: [lugar, velocidad, chocó con una pared]. sube: va caminando, así que en una subida no pierde velocidad (si no, cada cuadro lo frena de nuevo y se queda pegado a la rampa)
    function desliza(w, v, dt, tope = LLANO, sube = false) {
      let falta = dt, pared = false; const N = []; w = w.slice(); v = v.slice();
      for (let i = 0; i < 5 && falta > 1e-5; i++) {
        const [r, g] = hasta(w, [w[0] + v[0] * falta, w[1] + v[1] * falta, w[2] + v[2] * falta]); w = r; if (!g) break;
        falta *= 1 - g.t; if (g.n[2] < tope) pared = true; N.push(g.n);
        const o = v; v = null;
        for (const n of N) { const q = quita(o, n); if (N.every(m => m === n || punto(q, m) > -.01)) { v = q; if (sube && n === g.n && n[2] >= tope && n[2] < .999) { const a = Math.hypot(...q); if (a > 1e-3) { const k = Math.hypot(...o) / a; v = q.map(x => x * k); } } break; } }
        if (!v) { const e = N.length > 1 && unidad(cruz(N[N.length - 1], N[N.length - 2])); if (!e) { v = [0, 0, 0]; break; } const k = punto(o, e); v = e.map(x => x * k); if (N.some(m => punto(v, m) < -.01)) { v = [0, 0, 0]; break; } }      // un rincón: solo se puede ir por la esquina
      }
      return [w, v, pared];
    }
    // un peldaño alto se sube solo si arriba hay una plataforma (o el peldaño siguiente); por encima de una baranda delgada no se pasa sin saltar
    const sigue = (p, v) => { const h = Math.hypot(v[0], v[1]) || 1, a = [p[0], p[1], p[2] + .2], b = [p[0] + v[0] / h * 60, p[1] + v[1] / h * 60, p[2] + .2]; return !!(traza(a, b) || traza(b, [b[0], b[1], b[2] - SUBE - .4])); };
    // tope: la pendiente más parada que sube caminando (jugar.html: 80 grados para ti). Entre 45 y 80 solo es piso si vas subiendo, de lado o quieto;
    // hacia abajo te despegas y caes como siempre, y si vienes por el aire te agarras solo si vas hacia ella
    function mover(o, dt, grav, tope = LLANO, paso = SUBE) {
      const de = o.w.slice(), v0 = o.v.slice(), suelo = o.suelo && o.v[2] <= 0; if (suelo) v0[2] = 0; else v0[2] -= grav * dt;
      let [w, v, pared] = desliza(de, v0, dt, tope, suelo), salta = false;
      if (pared || Math.hypot(w[0] - de[0], w[1] - de[1]) < .05 && Math.hypot(v0[0], v0[1]) > 1) {      // un escalón (o la unión de dos pisos, que frena sin pared): lo mismo, pero desde 18 más arriba
        const avance = q => Math.hypot(q[0] - de[0], q[1] - de[1]);
        for (const p of suelo && paso > SUBE ? [SUBE, paso] : [SUBE]) {
          if (p > SUBE && !pared) break;
          const [alto] = hasta(de, [de[0], de[1], de[2] + p]), [w2, v2, p2] = desliza(alto, v0, dt, tope, suelo), [baja, g] = hasta(w2, [w2[0], w2[1], w2[2] - (alto[2] - de[2])]);
          if (p > SUBE && (!g || baja[2] - de[2] < SUBE || !sigue(baja, v0))) continue;
          if ((!g || g.n[2] >= tope) && (suelo || g) && (avance(baja) > avance(w) + 1e-4 || Math.hypot(v2[0], v2[1]) > Math.hypot(v[0], v[1]) + 1e-3) && v0[2] <= 0) { w = baja; v = v2; pared = p2; salta = true; }      // aunque avance casi nada se queda con la velocidad: si no, a muchos cuadros por segundo parte de cero cada vez y se pega al escalón
        }
      }
      const [r, g] = hasta(w, [w[0], w[1], w[2] - (suelo ? SUBE : .3)]);
      const hacia = g && g.n[2] < LLANO ? (v0[0] * g.n[0] + v0[1] * g.n[1]) / (Math.hypot(v0[0], v0[1]) || 1) : 0;      // en una pendiente parada: menos de 0 sube, más de 0 baja
      if (g && g.n[2] >= tope && (suelo || v[2] <= 1) && (g.n[2] >= LLANO || (suelo ? hacia < .1 : hacia < -.1))) {
        if (suelo && v[2] > 0) { const h = Math.hypot(v[0], v[1]); if (h > v[2] * .16) { const k = Math.hypot(h, v[2]) / h; v[0] *= k; v[1] *= k; } }      // la velocidad se guarda como si fuera en llano
        w = r; v[2] = 0; o.suelo = true;
      } else {
        if (suelo && v[2] > 0) { const h = Math.hypot(v[0], v[1]); v[2] *= h / Math.hypot(h, v[2]); }      // se acabó la subida: sigue de largo, sin salir disparado hacia arriba
        o.suelo = false;
      }
      if (salta && w[2] - de[2] > 1) o.esc = Math.min(40, (o.esc || 0) + w[2] - de[2]);      // lo que acaba de subir de golpe: la vista lo sigue suave (jugar.html)
      for (let i = 0; i < 3; i++) { o.w[i] = w[i]; o.v[i] = v[i]; }
      return pared;
    }
    function saca(p) {                                     // el lugar libre más cercano, si quedó metido en algo
      if (libre(p)) return p.slice();
      for (let r = 2; r <= 48; r += r < 12 ? 2 : 6) for (const z of [0, r, -r / 2]) for (let k = 0; k < (z ? 9 : 8); k++) { const q = k > 7 ? [p[0], p[1], p[2] + z] : [p[0] + Math.cos(k * Math.PI / 4) * r, p[1] + Math.sin(k * Math.PI / 4) * r, p[2] + z]; if (libre(q)) return q; }
      return null;
    }
    // las celdas del piso aprendido, corridas a donde de verdad se puede estar parado; las que quedan dentro de un muro o en el aire se van. vale(p): otra condición
    function celdas(L, lado, alto, vale) {
      const M = [], C = [], D = [0, 6, -6, 12, -12, 18, -18, 23, -23], O = D.flatMap(x => D.map(y => [x, y])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
      for (const q of L) { const x = (q[0] + .5) * lado, y = (q[1] + .5) * lado, z = q[2] * alto; for (const [i, j] of O) { const h = piso([x + i, y + j, z], 20, 24); if (h !== null && (!vale || vale([x + i, y + j, h]))) { M.push(q); C.push([x + i, y + j, h]); break; } } }
      return [M, C];
    }
    return {traza, con, libre: (p, ag) => con(ag, () => libre(p)), piso, mover: (o, dt, grav, tope, paso) => con(o.agachado, () => mover(o, dt, grav, tope, paso)), saca: (p, ag) => con(ag, () => saca(p)), celdas, hasta, n: S.length};
  }
  const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unidad = a => { const m = Math.hypot(...a); return m < 1e-6 ? null : [a[0] / m, a[1] / m, a[2] / m]; };
  const quita = (v, n) => { let k = punto(v, n); k *= k < 0 ? 1.001 : 1 / 1.001; return [v[0] - n[0] * k, v[1] - n[1] * k, v[2] - n[2] * k]; };
  window.D9C = {crear};
})();

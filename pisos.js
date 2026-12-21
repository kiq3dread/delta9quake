/* Caminos sobre los mapas reales del server, para las peleas simuladas (simulador.html).
   El piso (rounds/mapas/<mapa>.json) son las celdas que pisaron los jugadores en las partidas grabadas.
   D9N.crear(celdas, lado, {pads, tele}) -> nav · nav.ruta(a, b) -> tramos · nav.piso(x, y, z) -> altura del suelo · nav.abierto(p, q) -> 0 a 1 */
(function () {
  'use strict';
  const ALTO = 8, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // extra: {pads: [[x, y, z, cima x, y, z, cae x, y, z, segundos]], tele: [[x, y, z, ancho, fondo, alto, sale x, y, z]]} (mapas/indice.json)
  function crear(L, c, extra) {                                   // L: [[x, y, z]...] en celdas; z en pasos de 8 unidades
    const n = L.length, en = new Map(), clave = (x, y) => x * 4096 + y, sale = L.map(() => []);
    L.forEach(([x, y], i) => { const k = clave(x, y), l = en.get(k); if (l) l.push(i); else en.set(k, [i]); });
    const P = extra && extra.centros || L.map(([x, y, z]) => [(x + .5) * c, (y + .5) * c, z * ALTO]);      // extra.centros: dónde se puede estar parado en cada celda (choque.js)
    const lejos = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
    const une = (i, j, tipo, mas, dato) => sale[i].push([j, lejos(i, j) + Math.abs(P[i][2] - P[j][2]) * .5 + mas, tipo, dato]);
    const pasa = (i, j) => !extra || !extra.pasa || extra.pasa(P[i], P[j]);      // extra.pasa: sin pared entre medio (jugar.html lo pide; el simulador no)
    L.forEach(([x, y, z], i) => {
      for (const [dx, dy] of DIR) {
        let sigue = false;
        for (const j of en.get(clave(x + dx, y + dy)) || []) {
          const d = L[j][2] - z;
          if (!pasa(i, j)) continue;
          if (Math.abs(d) <= 3) { une(i, j, 'anda', 0); sigue = true; } else if (d > 0 && d <= 7) une(i, j, 'salta', 60); else if (d < 0 && d >= -40) une(i, j, 'cae', 30);
        }
        if (!sigue) for (let k = 2; k < 5; k++) {          // salta un hueco
          const js = (en.get(clave(x + dx * k, y + dy * k)) || []).filter(j => L[j][2] - z <= 4 && L[j][2] - z >= -16 && pasa(i, j));
          if (js.length) { js.forEach(j => une(i, j, 'salta', 120)); break; }
        }
      }
    });
    // jump pads y portales: del lugar donde están al lugar donde dejan
    const junto = (x, y, z, r) => { let m = -1, v = r; P.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y) + Math.abs(p[2] - z) * .7; if (d < v) { v = d; m = i; } }); return m; };
    for (const p of extra && extra.pads || []) if (p.length > 6) {
      const i = junto(p[0], p[1], p[2], 150), j = junto(p[6], p[7], p[8], 110); if (i >= 0 && j >= 0 && i !== j) sale[i].push([j, 130, 'pad', p]);
    }
    for (const p of extra && extra.tele || []) { const i = junto(p[0], p[1], p[2], 170), j = junto(p[6], p[7], p[8], 170); if (i >= 0 && j >= 0 && i !== j) sale[i].push([j, 60, 'portal', p]); }
    // zona más grande donde desde cualquier punto se llega a cualquier otro
    const alcanza = (desde, red) => { const v = new Uint8Array(n), p = [desde]; v[desde] = 1; while (p.length) for (const [j] of red[p.pop()]) if (!v[j]) { v[j] = 1; p.push(j); } return v; };
    const alReves = () => { const r = L.map(() => []); sale.forEach((l, i) => l.forEach(e => r[e[0]].push([i]))); return r; };
    const zona = () => {
      const entra = alReves(), visto = new Uint8Array(n); let mejor = [], otras = [];
      for (let i = 0; i < n; i++) if (!visto[i]) {
        const a = alcanza(i, sale), b = alcanza(i, entra), z = []; for (let k = 0; k < n; k++) if (a[k] && b[k] && !visto[k]) { z.push(k); visto[k] = 1; }
        if (z.length > mejor.length) { if (mejor.length) otras.push(mejor); mejor = z; } else otras.push(z);
      }
      return [mejor, otras];
    };
    let [buena, otras] = zona();
    for (let vez = 0; vez < 5; vez++) {                    // los saltadores y ascensores no quedan en el piso: une los pisos grandes por su punto más cercano
      const z = otras.filter(o => o.length >= Math.max(12, n * .03)).sort((a, b) => b.length - a.length); let une1 = 0;
      for (const o of z) {
        let m = null;
        for (const i of buena) for (const j of o) { const d = lejos(i, j); if (d < c * 9) { const v = d + Math.abs(P[i][2] - P[j][2]) * .4; if (!m || v < m[2]) m = [i, j, v]; } }
        if (m) { une(m[0], m[1], 'vuela', 150); une(m[1], m[0], 'vuela', 150); une1++; }
      }
      if (!une1) break; [buena, otras] = zona();
    }
    const vale = new Uint8Array(n); buena.forEach(i => vale[i] = 1);
    const aca = (x, y) => en.get(clave(Math.floor(x / c), Math.floor(y / c)));
    function piso(x, y, z) { let m = null; for (const i of aca(x, y) || []) if (m === null || Math.abs(P[i][2] - z) < Math.abs(m - z)) m = P[i][2]; return m; }
    function cerca(x, y, z) { let m = buena[0], v = 1e9; for (const i of buena) { const d = Math.hypot(P[i][0] - x, P[i][1] - y) + Math.abs(P[i][2] - z) * 2; if (d < v) { v = d; m = i; } } return m; }
    function recto(a, b) {                                 // se puede ir caminando derecho
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(d / (c / 2)); let z = a[2];
      for (let i = 1; i <= k; i++) { const h = piso(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k, z); if (h === null || Math.abs(h - z) > 24 || extra && extra.cabe && !extra.cabe([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k, h])) return false; z = h; }
      return Math.abs(z - b[2]) <= 24;
    }
    function abierto(a, b) {                               // qué parte de la línea entre dos puntos pasa sobre piso conocido
      const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / c)); let s = 0;
      for (let i = 0; i <= k; i++) if (aca(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k)) s++;
      return s / (k + 1);
    }
    function ruta(a, b) {                                  // A*: tramos [{p: punto, t: tipo}] desde el nodo a hasta el b
      const g = new Float64Array(n).fill(1e12), de = new Int32Array(n).fill(-1), tp = [], M = [], listo = new Uint8Array(n);
      const mete = (i, f) => { let k = M.push([f, i]) - 1; while (k) { const p = (k - 1) >> 1; if (M[p][0] <= M[k][0]) break; [M[p], M[k]] = [M[k], M[p]]; k = p; } };
      const saca = () => { const r = M[0], u = M.pop(); if (M.length) { M[0] = u; let k = 0; for (;;) { let h = 2 * k + 1; if (h >= M.length) break; if (h + 1 < M.length && M[h + 1][0] < M[h][0]) h++; if (M[k][0] <= M[h][0]) break; [M[h], M[k]] = [M[k], M[h]]; k = h; } } return r[1]; };
      g[a] = 0; mete(a, 0);
      while (M.length) { const i = saca(); if (i === b) break; if (listo[i]) continue; listo[i] = 1; for (const [j, v, t, dato] of sale[i]) if (vale[j] && g[i] + v < g[j]) { g[j] = g[i] + v; de[j] = i; tp[j] = [t, dato]; mete(j, g[j] + lejos(j, b)); } }
      if (a !== b && de[b] < 0) return [];
      const R = []; for (let i = b; i !== a; i = de[i]) R.push({p: P[i], t: tp[i][0], dato: tp[i][1]}); R.reverse();
      const S = []; let desde = P[a];
      for (let i = 0; i < R.length; i++) {
        if (R[i].t === 'anda') while (i + 1 < R.length && R[i + 1].t === 'anda' && recto(desde, R[i + 1].p)) i++;
        S.push(R[i]); desde = R[i].p;
      }
      return S;
    }
    return {P, buena, piso, cerca, abierto, ruta, parte: buena.length / n};
  }
  window.D9N = {crear};
})();

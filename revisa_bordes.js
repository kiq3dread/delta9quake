/* Revisión de bordes que atrapan en los mapas 3D (herramienta, ninguna página la carga).
   Uso: abrir el juego en un marco (simulador.html, pestaña «Jugar online», o api/_beta/jugar.html?dentro=1 en local), cargar este archivo dentro del marco
   y llamar await revisa2('<mapa>'). Camina 0,4 s en 8 direcciones desde ~260 puntos del piso con el mismo movimiento del juego (choque.js) y cuenta:
   invisible = lo frena algo sin nada dibujado cerca; raro = se queda quieto sin choque; metido = punto dentro de un bloque; encerrado = no sale para ningún lado.
   21-12: 33 mapas, quedan 3 casos normales en Dead and Gone (2 rincones en V y la baranda invisible del mapa original sobre el vacío). */
// Revisión de bordes que atrapan, dentro de jugar.html (usa montar y los choques reales de choque.js).
// Desde puntos del piso donde se puede estar parado, camina 0,4 s en 8 direcciones con el mismo movimiento del juego.
// "pegado": no avanzó (< 12 de 128) aunque adelante hay piso a la misma altura (±18) y no hay pared que se vea.
// "metido": el punto queda dentro de un bloque. "encerrado": no sale en ninguna dirección.
window.revisa = async function (id, N = 260) {
  const j = await montar(null, {id}), col = j.col, e = j.e, nav = j.nav;
  if (!col) return {id, sin: 'sin choques'};
  const P = nav.buena.map(i => nav.P[i]), paso = Math.max(1, Math.floor(P.length / N)), D = Array.from({length: 8}, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
  let pegado = 0, metido = 0, encerrado = 0, n = 0, pruebas = 0; const malos = [];
  for (let i = 0; i < P.length; i += paso) {
    const c = P[i]; n++;
    if (!col.libre(c)) { metido++; malos.push(['metido', ...c.map(Math.round)]); continue; }
    let sale = 0;
    for (const [dx, dy] of D) {
      const o = {w: c.slice(), v: [0, 0, 0], suelo: true};
      for (let f = 0; f < 24; f++) { o.v[0] = dx * 320; o.v[1] = dy * 320; col.mover(o, 1 / 60, 800); }
      const av = Math.hypot(o.w[0] - c[0], o.w[1] - c[1]); if (av > 12) sale++;
      const a = [c[0] + dx * 40, c[1] + dy * 40], h = nav.piso(a[0], a[1], c[2]);
      if (h === null || Math.abs(h - c[2]) > 18) continue;
      if (!e.seVe([c[0], c[1], c[2] + 30], [a[0], a[1], h + 30]) || !e.seVe([c[0], c[1], c[2] + 12], [a[0], a[1], h + 12])) continue;
      pruebas++;
      if (av < 12) { pegado++; if (malos.length < 12) malos.push(['pegado', ...c.map(Math.round), Math.round(Math.atan2(dy, dx) * 180 / Math.PI)]); }
    }
    if (!sale) { encerrado++; malos.push(['encerrado', ...c.map(Math.round)]); }
  }
  return {id, puntos: n, celdas: nav.P.length, unidas: Math.round(nav.parte * 100), pruebas, pegado, metido, encerrado, malos: malos.slice(0, 12)};
};
// detalle de un punto pegado: qué lo frena (altura del choque y si ahí hay algo que se vea)
window.detalle = async function (id, x, y, z, ang) {
  const j = window.__J && window.__J.m.id === id ? window.__J : (window.__J = await montar(null, {id})), col = j.col, e = j.e, dx = Math.cos(ang * Math.PI / 180), dy = Math.sin(ang * Math.PI / 180);
  const r = [];
  for (const h of [1, 10, 19, 30, 45, 55]) {
    const p = [x, y, z + h], q = [x + dx * 60, y + dy * 60, z + h], g = col.traza([x, y, z], [x + dx * 60, y + dy * 60, z]);
    const v = e.golpe(p, q); r.push([h, v ? Math.round(v.t * 60) : '-']);
  }
  const g = col.traza([x, y, z], [x + dx * 60, y + dy * 60, z]), g2 = col.traza([x, y, z + 18], [x + dx * 60, y + dy * 60, z + 18]);
  return {choque: g && [Math.round(g.t * 60), g.n.map(a => +a.toFixed(2))], alto18: g2 && Math.round(g2.t * 60), seVe: r, techo: (() => { const t = col.traza([x, y, z], [x, y, z + 80]); return t && Math.round(t.t * 80); })()};
};
// todo lo que se dibuja (también modelos, rejas y vidrios), para saber si un choque tiene algo visible al frente
function dibujado(e) {
  const V = new Int16Array(e.v), I = e.ix, C = 10, T = [], g = new Map(), k = (x, y) => (x + 4096) * 8192 + y + 4096;
  for (const [tipo, , , i0, n] of e.d.g) if (tipo !== 2 && tipo !== 3) for (let i = i0; i < i0 + n; i += 3) {
    const t = [0, 1, 2].map(m => [V[I[i + m] * C], V[I[i + m] * C + 1], V[I[i + m] * C + 2]]); const id = T.push(t) - 1;
    const f = (m, a) => Math.floor(m(t[0][a], t[1][a], t[2][a]) / 64);
    for (let x = f(Math.min, 0); x <= f(Math.max, 0); x++) for (let y = f(Math.min, 1); y <= f(Math.max, 1); y++) { const q = k(x, y), l = g.get(q); if (l) l.push(id); else g.set(q, [id]); }
  }
  // ¿algún triángulo dibujado dentro de la caja [p - r, p + r]?
  return (p, r) => { const F = v => Math.floor(v / 64); for (let x = F(p[0] - r); x <= F(p[0] + r); x++) for (let y = F(p[1] - r); y <= F(p[1] + r); y++) for (const i of g.get(k(x, y)) || []) if (cajaTri(T[i], p, r)) return true; return false; };
}
function cajaTri(t, c, r) {        // separación de ejes simplificada: caja de lado 2r contra triángulo
  const v = t.map(p => [p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
  for (let a = 0; a < 3; a++) if (Math.min(v[0][a], v[1][a], v[2][a]) > r || Math.max(v[0][a], v[1][a], v[2][a]) < -r) return false;
  const e1 = v[1].map((x, i) => x - v[0][i]), e2 = v[2].map((x, i) => x - v[0][i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const d = n[0] * v[0][0] + n[1] * v[0][1] + n[2] * v[0][2], rad = r * (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]));
  return Math.abs(d) <= rad;
}
// pegados de verdad: lo que frena no tiene nada dibujado cerca (pared invisible)
window.revisa2 = async function (id, N = 260) {
  const j = await montar(null, {id}), col = j.col, nav = j.nav; if (!col) return {id, sin: 1};
  const hay = dibujado(j.e), P = nav.buena.map(i => nav.P[i]), paso = Math.max(1, Math.floor(P.length / N)), D = Array.from({length: 8}, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
  let n = 0, inv = 0, raro = 0, metido = 0, encerrado = 0; const malos = [];
  for (let i = 0; i < P.length; i += paso) {
    const c = P[i]; n++;
    if (!col.libre(c)) { metido++; malos.push(['metido', ...c.map(Math.round)]); continue; }
    let sale = 0;
    for (const [dx, dy] of D) {
      const o = {w: c.slice(), v: [0, 0, 0], suelo: true};
      for (let f = 0; f < 24; f++) { o.v[0] = dx * 320; o.v[1] = dy * 320; col.mover(o, 1 / 60, 800); }
      const av = Math.hypot(o.w[0] - c[0], o.w[1] - c[1]); if (av > 12) { sale++; continue; }
      const h = nav.piso(c[0] + dx * 40, c[1] + dy * 40, c[2]); if (h === null || Math.abs(h - c[2]) > 18) continue;
      // qué lo frena: el punto de choque a la altura del cuerpo
      let g = null, z0 = 0; for (const z of [2, 20, 40]) { g = col.traza([c[0], c[1], c[2] + z], [c[0] + dx * 60, c[1] + dy * 60, c[2] + z]); if (g) { z0 = z; break; } }
      if (!g) { raro++; if (malos.length < 14) malos.push(['raro', ...c.map(Math.round), Math.round(Math.atan2(dy, dx) * 180 / Math.PI)]); continue; }
      const t = g.t * 60, q = [c[0] + dx * (t + 15), c[1] + dy * (t + 15), c[2] + 28];
      if (!hay(q, 28)) { inv++; if (malos.length < 14) malos.push(['invisible', ...c.map(Math.round), Math.round(Math.atan2(dy, dx) * 180 / Math.PI)]); }
    }
    if (!sale) { encerrado++; malos.push(['encerrado', ...c.map(Math.round)]); }
  }
  return {id, puntos: n, unidas: Math.round(nav.parte * 100), invisible: inv, raro, metido, encerrado, malos};
};

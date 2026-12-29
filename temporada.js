/* Portada: escena del cartel «Temporada 1» del Bot Training. Un jugador sube los 12 escalones, gana la insignia de cada uno
   y arriba lo espera D-AI-bot9, que no le quita el ojo de encima. Solo adorno: los nombres son los de botTraining en stats.json.
   Usa los personajes de personajes.js (compartidos con la Torre por window.D9PJ). Se detiene fuera de pantalla y queda quieta con «reducir movimiento». */
(() => {
  'use strict';
  const caja = document.getElementById('temp1'), cv = caja && caja.querySelector('.t1-esc'); if (!cv) return;
  const g = cv.getContext('2d');
  const ESC = [['Novato I', 'Artillero', '#ff7a4d'], ['Novato II', 'Demoledor', '#ffb347'], ['Aprendiz I', 'Muralla', '#4e8dff'], ['Aprendiz II', 'Implacable', '#c58bff'],
    ['Soldado I', 'Electricista', '#9fd8ff'], ['Soldado II', 'Francotirador', '#5ef08a'], ['Veterano I', 'Impresionante', '#ffd23f'], ['Veterano II', 'Todoterreno', '#e0e0d8'],
    ['Maestro I', 'Ojo de halcón', '#3fd8e0'], ['Maestro II', 'Asesino', '#ff4b3e'], ['Gran Maestro I', 'Talismán', '#e8a33c'], ['Gran Maestro II', 'Pro player', '#fff1b8']];
  const QUIEN = ['centinela', 'puma', 'metalero', 'minero', 'karateca', 'rastaman'];
  const PASO = 1.3, SUBE = 12 * PASO, FIN = 3.6, VUELTA = SUBE + FIN, PIE = 38;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches || (navigator.connection || {}).saveData;
  let W = 0, H = 0, t = 0, antes = 0, vista = false, raf = 0;
  const suave = x => x * x * (3 - 2 * x), tope = (x, a, b) => Math.max(a, Math.min(b, x));

  function mide() {
    const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  }
  function dibuja() {
    if (!W) return;
    g.clearRect(0, 0, W, H);
    const e = W < 480 ? 2 : 3, alto = 20 * e, ancho = 16 * e, x0 = W < 480 ? 34 : 70, sw = (W - x0 - 12) / 12, piso = H - PIE;
    const sub = (piso - alto - 34) / 12, X = i => x0 + i * sw + sw / 2, Y = i => i < 0 ? piso : piso - (i + 1) * sub;
    const v = t % VUELTA, quien = QUIEN[Math.floor(t / VUELTA) % QUIEN.length], final = v >= SUBE;
    const k = Math.min(11, Math.floor(v / PASO)), f = final ? 1 : (v - k * PASO) / PASO;      // va del escalón k-1 al k
    const s = tope((f - .5) / .36, 0, 1), listo = s >= 1 ? k : k - 1, salta = s > 0 && s < 1;
    const jx = X(k - 1) + (X(k) - X(k - 1)) * suave(s) - (k === 11 ? sw * .1 * s : 0), jy = Y(k - 1) + (Y(k) - Y(k - 1)) * suave(s) - Math.sin(Math.PI * s) * 16;
    const cae = k === 11 && f > .3, bx = W - 12 - ancho / 2 - (W < 480 ? 0 : 2), by = Y(11);

    // la escalera
    for (let i = 0; i < 12; i++) {
      const x = x0 + i * sw, y = Y(i), on = i <= listo, c = ESC[i][2], nuevo = i === k && !final ? tope(1 - (f - .86) / .14, 0, 1) : 0;
      const gr = g.createLinearGradient(0, y, 0, piso);
      gr.addColorStop(0, on ? c + '66' : '#2c3138'); gr.addColorStop(1, on ? c + '0d' : '#171a1e');
      g.fillStyle = '#14171b'; g.fillRect(x + 1, y, sw - 2, piso - y);
      g.fillStyle = gr; g.fillRect(x + 1, y, sw - 2, piso - y);
      g.fillStyle = on ? c : '#4a515b'; g.fillRect(x + 1, y, sw - 2, 3);
      if (on && nuevo && s >= 1) { g.globalAlpha = nuevo * .6; g.fillStyle = c; g.fillRect(x + 1, y, sw - 2, piso - y); g.globalAlpha = 1; }
      if (sub > 5) { g.font = `700 ${W < 480 ? 12 : 15}px 'Chakra Petch',sans-serif`; g.textAlign = 'center'; g.fillStyle = on ? '#fff' : '#8d95a0'; if (piso - y > 17) g.fillText(i + 1, x + sw / 2, y + (W < 480 ? 15 : 20)); }
    }
    g.fillStyle = '#3a4049'; g.fillRect(0, piso, W, 1);

    // el bot estudia al jugador: haz desde el ojo y mira sobre él
    const ox = bx - ancho * .2, oy = by - alto * .72, px = jx, py = jy - alto * .5;
    if (!cae && !final) {
      const r = alto * .62, a = Math.atan2(py - oy, px - ox), nx = -Math.sin(a) * r * .8, ny = Math.cos(a) * r * .8;
      const h = g.createLinearGradient(ox, oy, px, py); h.addColorStop(0, 'rgba(92,203,124,.42)'); h.addColorStop(1, 'rgba(92,203,124,.06)');
      g.fillStyle = h; g.beginPath(); g.moveTo(ox, oy); g.lineTo(px + nx, py + ny); g.lineTo(px - nx, py - ny); g.fill();
      const q = r + 2 + Math.sin(t * 5) * 1.5, l = 7; g.strokeStyle = '#5ccb7c'; g.lineWidth = 2; g.beginPath();
      for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(px + a1 * q, py + b1 * (q - l)); g.lineTo(px + a1 * q, py + b1 * q); g.lineTo(px + a1 * (q - l), py + b1 * q); }
      g.stroke();
    }
    // el tiro de gracia, desde el escalón 11
    if (k === 11 && !final && f > .2 && f < .48) {
      g.globalAlpha = 1 - (f - .2) / .28; g.strokeStyle = '#5ef08a'; g.lineWidth = 4; g.beginPath(); g.moveTo(jx + ancho * .45, jy - alto * .45); g.lineTo(bx, by - alto * .45); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1;
    }
    if (window.D9P) {
      const pon = (id, lado, x, y, cuadro, mira) => D9P.dibujar(g, id, lado, lado === 'r' ? '#5ccb7c' : '#f0b548', Math.round(x - ancho / 2), Math.round(y - alto), e, cuadro, mira);
      if (cae) { const z = final ? 1 : tope((f - .3) / .5, 0, 1); g.globalAlpha = 1 - z; if (z < 1) pon('chatarra', 'r', bx + z * 14, by, 7, -1); g.globalAlpha = 1; }
      else pon('chatarra', 'r', bx, by, Math.sin(t * 2.4) > .4 ? 8 : 0, -1);
      const brinco = final ? Math.abs(Math.sin((v - SUBE) * 5)) * 9 : 0;
      pon(quien, 'b', jx, jy - brinco, final ? (brinco > 3 ? 4 : 0) : salta ? 4 : k === 11 && f > .2 && f < .4 ? 5 : f < .5 ? (Math.sin(t * 9) > 0 ? 8 : 0) : 0, 1);
    }
    if (final) {                                      // chispas con los colores de las 12 insignias
      const z = v - SUBE;
      for (let i = 0; i < 36; i++) { const a = -Math.PI * (.08 + .84 * ((i * 7) % 36) / 36), u = 60 + (i * 37) % 80, x = jx + Math.cos(a) * u * z, y = jy - alto * .6 + Math.sin(a) * u * z + 60 * z * z; if (y < piso) { g.globalAlpha = tope(2.2 - z, 0, 1); g.fillStyle = ESC[i % 12][2]; g.fillRect(x, y, 4, 4); } }
      g.globalAlpha = 1;
    }
    // el escalón en que va y su insignia
    const n = Math.max(0, listo), T = W < 480 ? 13 : 15, yT = H - 13, fin = final ? ['¡LEYENDA!', '12 de 12 insignias', '#f0b548'] : listo < 0 ? ['Escalón 1 de 12', 'Parte el desafío', '#f0b548'] : [`${n + 1}. ${ESC[n][0]}`, `Insignia ${ESC[n][1]}`, ESC[n][2]];
    g.font = `700 ${T}px 'Chakra Petch',sans-serif`; g.textAlign = 'left'; g.fillStyle = '#f3f1ec'; g.fillText(fin[0], x0, yT);
    g.textAlign = 'right'; g.fillStyle = fin[2]; g.fillText(fin[1], W - 14, yT);
  }
  function cuadro(ms) {
    raf = 0; if (!vista || document.hidden) return;
    t += Math.min(.05, (ms - antes) / 1000 || 0); antes = ms; dibuja(); raf = requestAnimationFrame(cuadro);
  }
  const anda = () => { if (!quieto && vista && !document.hidden && !raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };
  const trae = () => window.D9PJ = window.D9PJ || new Promise((si, no) => { const s = document.createElement('script'); s.src = 'personajes.js?v=13'; s.onload = si; s.onerror = no; document.head.append(s); });
  function parte() {
    if (quieto) t = 6.9 * PASO;
    mide(); dibuja();
    new ResizeObserver(() => { mide(); dibuja(); }).observe(cv);
    new IntersectionObserver(l => { vista = l[l.length - 1].isIntersecting; anda(); }).observe(cv);
    document.addEventListener('visibilitychange', anda);
    trae().then(dibuja, () => {});
    if (document.fonts) document.fonts.ready.then(dibuja);
  }
  if (document.readyState === 'complete') parte(); else addEventListener('load', parte);
})();

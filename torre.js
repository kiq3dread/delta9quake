/* torre.js · el arte de la Torre Δ9 (D9T). Necesita personajes.js; lista() también nivel.js.
   cielo: el fondo (brasas, noche violeta, luna y ruinas) · pose: qué hace un avatar según hace cuánto se prendió su piso
   lista / muestra: los jugadores con nivel, del más bajo al más alto, y 7 al azar (uno por piso) · escena: la torre animada dentro de un recuadro .d9t (torre.css)
   premio: los 6 avatares exclusivos, en miniatura
   La animación completa al entrar al desafío está en api/_beta/jugar.html (columna) y usa cielo y pose. */
window.D9T = (() => {
'use strict';
const N = 7, CALMO = matchMedia('(prefers-reduced-motion: reduce)'), ORO = '#ffb020';
const LOGO = new Image(); LOGO.src = 'img/thc-icon-440.webp';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

function cielo(c, W, H, hz, o = {}) {             // hz: dónde queda el suelo (0 a 1) · o.lx, o.ly: dónde va la luna · o.az: tamaño máximo del dibujo
  const k = Math.min(.6, 2000 / W), g = c.getContext('2d'), lxf = o.lx ?? .5, lyf = o.ly ?? .2; if (c.w === W && c.h === H && c.hz === hz && c.lx === lxf) return; Object.assign(c, {w: W, h: H, hz, lx: lxf});
  c.width = W * k; c.height = H * k; c.style.width = W + 'px'; c.style.height = H + 'px'; let sem = 9; const az = () => (sem = sem * 16807 % 2147483647) / 2147483647, w = c.width, h = c.height, y0 = h * hz;
  let q = g.createLinearGradient(0, y0, 0, 0); [[0, '#8a3420'], [.06, '#5c2130'], [.2, '#33173f'], [.45, '#1a1238'], [.72, '#0c0c22'], [1, '#05060f']].forEach(([p, col]) => q.addColorStop(p, col)); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { const y = az() * az() * y0 * .85, r = az(); g.globalAlpha = (.25 + r * .75) * (1 - y / y0); g.fillStyle = r > .9 ? '#ffd9a8' : '#e6e0ff'; const t = Math.max(1, (r > .93 ? 3.2 : 1.7) * k); g.fillRect(az() * w, y, t, t); }
  g.globalAlpha = 1; const lx = w * lxf, ly = h * lyf, lr = h * .13; q = g.createRadialGradient(lx, ly, lr * .5, lx, ly, lr * 3.2); q.addColorStop(0, 'rgba(178,140,255,.42)'); q.addColorStop(1, 'rgba(178,140,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);      // la luna, detrás de la punta
  q = g.createLinearGradient(lx - lr, ly - lr, lx + lr, ly + lr); q.addColorStop(0, '#e9ddff'); q.addColorStop(1, '#7a5fb8'); g.fillStyle = q; g.beginPath(); g.arc(lx, ly, lr, 0, 7); g.fill(); g.fillStyle = 'rgba(70,48,120,.3)'; [[-.35, -.2, .22], [.3, .15, .3], [-.1, .5, .16], [.45, -.42, .13]].forEach(([a, b, r]) => { g.beginPath(); g.arc(lx + a * lr, ly + b * lr, r * lr, 0, 7); g.fill(); });
  for (let i = 0; i < 26; i++) { const x = az() * w, y = y0 * (.32 + az() * .4), rx = w * (.08 + az() * .16); g.save(); g.translate(x, y); g.scale(1, .1); q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, 'rgba(150,110,190,.2)'); q.addColorStop(1, 'rgba(150,110,190,0)'); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }      // nubes
  for (const [col, a, b, n] of [['#3a1a33', .1, .3, 26], ['#1c0f1f', .05, .19, 34]]) for (let i = 0; i < n; i++) {      // ruinas a lo lejos, con alguna luz prendida
    const x = (i + az() * .8) / n * w, an = w / n * (.35 + az() * .5), al = h * (a + az() * (b - a)); g.fillStyle = col; g.beginPath(); g.moveTo(x, y0 + 2); g.lineTo(x + an * .1, y0 - al * .86); g.lineTo(x + an * .5, y0 - al * (az() > .5 ? 1.1 : .86)); g.lineTo(x + an * .9, y0 - al * .86); g.lineTo(x + an, y0 + 2); g.fill();
    g.fillStyle = '#ff9a4a'; for (let j = 0; j < 3; j++) if (az() > .6) { g.globalAlpha = .7; g.fillRect(x + an * (.3 + az() * .4), y0 - al * (.15 + az() * .6), 3 * k, 5 * k); g.globalAlpha = 1; }
  }
  g.fillStyle = '#120b12'; g.fillRect(0, y0, w, h - y0);
}
function pose(s, i, ahora, jefe) {                // s: ms desde que se prendió su piso → [cuadro, gesto, arma] para D9P.figura
  if (CALMO.matches) return [0, 'normal', ''];
  if (s < 420) return [s % 210 < 105 ? 11 : 0, 'grita', 'arriba'];
  if (s < 1000) return (s - 420) % 290 < 110 ? [5, 'enojo', 'fuerte'] : [0, 'enojo', ''];
  if (s < 2300) return [0, jefe ? 'risa' : 'burla', ''];
  return [(ahora + i * 377) % 1900 > 1000 ? 8 : 0, (ahora + i * 911) % 3700 < 140 ? 'parpadea' : 'normal', ''];
}
// el premio: los avatares exclusivos (torre: true en personajes.js) dentro de cada .d9t-av de raiz. baila: true: celebran
function premio(raiz, baila) {
  for (const e of raiz.querySelectorAll('.d9t-av')) {
    if (e.firstChild) continue; const L = [];
    D9P.LISTA.filter(p => p.torre).forEach((p, i) => { const caja = document.createElement('i'), par = ['som', ''].map(cl => { const c = document.createElement('canvas'); c.width = 18; c.height = 22; c.className = cl; caja.append(c); return c; }); e.append(caja); D9P[baila ? 'bailar' : 'animar'](par[1], p.id, i % 2 ? 'b' : 'r', LARMAS[i % 4], 1); L.push(par); });
    // la sombra en la pared: la misma figura, oscura y más grande; copia sus movimientos mientras se ve
    const copia = () => { for (const [s, c] of L) { const g = s.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1c0522'; g.fillRect(0, 0, 18, 22); } };
    let id = 0; copia(); new IntersectionObserver(v => { clearInterval(id); if (v[v.length - 1].isIntersecting) { copia(); id = setInterval(() => { if (!e.isConnected) clearInterval(id); else if (!document.hidden) copia(); }, 60); } }).observe(e);
  }
}
const limpio = s => String(s || '').replace(/\^[0-9]/g, '');
const lista = (d, elegidos = {}, menos) => (d.players || []).filter(p => p.id !== menos).map(p => ({p, d: D9NV.de(p.id)})).filter(x => x.d.v != null && !x.d.prov).sort((a, b) => a.d.v - b.d.v)
  .map(({p, d}) => ({nombre: limpio(p.name), v: d.v, t: d.t, a: d.tipo ? d.tipo.color : '#7d8590', arq: d.tipo ? d.tipo.name : '', pj: D9P.POR_ID[elegidos[p.sh]] ? elegidos[p.sh] : D9P.porDefecto(p)}));
const muestra = l => l.length < N ? null : Array.from({length: N}, (_, i) => { const g = l.slice(Math.floor(i * l.length / N), Math.floor((i + 1) * l.length / N)); return g[Math.floor(Math.random() * g.length)]; });

// ---- la escena: sube por la torre prendiendo los pisos, muestra el logo, se aleja, se queda un rato completa y vuelve a empezar con otros 7 ----
// Medidas propias (no pixeles): el suelo es y = 0 y la torre sube en negativo. PI: un piso · TW: ancho · BA: la base · LG: el recuadro del logo · AL: las almenas
const PI = 100, TW = 620, BA = 30, LG = 128, AL = 36, ALTO = BA + N * PI + LG + AL, AW = TW - 34, AH = 92, LARMAS = ['#5ef08a', '#ff7a4a', '#a8d8ff', '#ffd23f'];
const T_BASE = 900, T_SUBE = 5200, T_LOGO = 1000, T_LEJOS = 1400, T_QUEDA = 6500, T_VUELVE = 1500, T_FIN = T_BASE + T_SUBE + T_LOGO + T_LEJOS + T_QUEDA + T_VUELVE;
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const caja = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function cuerpo(k) {                              // la torre sin pisos: ladrillos, losas, base, almenas y el recuadro del logo
  const c = lienzo((TW + 60) * k, ALTO * k), g = c.getContext('2d'), x = 30, y = AL; g.scale(k, k);
  let q = g.createLinearGradient(x, 0, x + TW, 0); [[0, '#0f0c16'], [.05, '#3a3050'], [.16, '#1d1829'], [.84, '#1d1829'], [.95, '#3a3050'], [1, '#0f0c16']].forEach(([p, col]) => q.addColorStop(p, col)); g.fillStyle = q; g.fillRect(x, y, TW, ALTO - y);
  g.fillStyle = 'rgba(0,0,0,.34)'; for (let j = 0; j * 13 < ALTO - y; j++) { g.fillRect(x, y + j * 13, TW, 1.4); for (let i = 0; i < TW / 26; i++) g.fillRect(x + i * 26 + (j % 2 ? 13 : 0), y + j * 13, 1.4, 13); }
  q = g.createLinearGradient(x - 14, 0, x + TW + 14, 0); [[0, '#120e1a'], [.1, '#5a4a78'], [.3, '#2a2239'], [.7, '#2a2239'], [.9, '#5a4a78'], [1, '#120e1a']].forEach(([p, col]) => q.addColorStop(p, col)); g.fillStyle = q;
  for (let i = 0; i < 13; i += 2) g.fillRect(x - 14 + i * (TW + 28) / 13, 6, (TW + 28) / 13, 20); g.fillRect(x - 14, 22, TW + 28, 14);
  for (let i = 0; i <= N; i++) { const yy = ALTO - BA - i * PI - 6; q = g.createLinearGradient(0, yy, 0, yy + 7); q.addColorStop(0, '#7a689c'); q.addColorStop(.3, '#2b2339'); q.addColorStop(1, '#120e1a'); g.fillStyle = q; g.fillRect(x - 6, yy, TW + 12, 7); }
  q = g.createLinearGradient(0, ALTO - BA, 0, ALTO); q.addColorStop(0, '#4a3d66'); q.addColorStop(1, '#1c1628'); g.fillStyle = q; [[8, 0], [18, 10], [30, 20]].forEach(([a, b]) => g.fillRect(x - a, ALTO - BA + b, TW + a * 2, BA - b));
  const lx = x + 17, ly = y + 7, lh = LG - 20; caja(g, lx - 3, ly - 3, AW + 6, lh + 6, 13); g.fillStyle = '#07060b'; g.fill(); caja(g, lx, ly, AW, lh, 10); g.fillStyle = '#120d20'; g.fill();
  q = g.createRadialGradient(x + TW / 2, ly + lh / 2, 4, x + TW / 2, ly + lh / 2, AW * .5); q.addColorStop(0, 'rgba(150,80,255,.6)'); q.addColorStop(1, 'rgba(150,80,255,0)'); g.fillStyle = q; g.fill(); g.lineWidth = 3; g.strokeStyle = '#c9a8ff'; g.stroke();
  return c;
}
function ficha(f, i, k) {                         // el recuadro de un piso prendido: número, nick, skill y arquetipo (el avatar se dibuja aparte, porque se mueve)
  const c = lienzo(AW * k, AH * k), g = c.getContext('2d'), jefe = i === N - 1, col = jefe ? ORO : f.t.c; g.scale(k, k); caja(g, 1.5, 1.5, AW - 3, AH - 3, 9);
  g.fillStyle = '#0f0d16'; g.fill(); let q = g.createLinearGradient(0, 0, AW * .6, 0); q.addColorStop(0, f.a); q.addColorStop(1, 'rgba(15,13,22,0)'); g.globalAlpha = .36; g.fillStyle = q; g.fill(); g.globalAlpha = 1;
  g.save(); g.clip(); g.fillStyle = col; g.fillRect(0, 0, 8, AH); g.restore(); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
  g.textBaseline = 'alphabetic'; g.fillStyle = jefe ? ORO : '#fff'; g.textAlign = 'center'; g.font = '800 38px Inter, system-ui, sans-serif'; g.fillText(i + 1, 40, 60);
  g.textAlign = 'left'; g.fillStyle = '#fff'; let t = 34, n = f.nombre; const an = AW - 226; g.font = `800 ${t}px Inter, system-ui, sans-serif`; while (t > 22 && g.measureText(n).width > an) g.font = `800 ${--t}px Inter, system-ui, sans-serif`; while (n.length > 3 && g.measureText(n).width > an) n = n.slice(0, -2) + '…'; g.fillText(n, 208, 42);
  const y = 53, w = 74, h = 29; q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, f.t.c); q.addColorStop(1, f.t.c2); g.fillStyle = q; g.beginPath(); [[208 + 12, y], [208 + w - 12, y], [208 + w, y + h / 2], [208 + w - 12, y + h], [208 + 12, y + h], [208, y + h / 2]].forEach(p => g.lineTo(...p)); g.fill();
  g.fillStyle = '#0b0c0f'; g.textAlign = 'center'; g.font = '800 22px ui-monospace, Consolas, monospace'; g.fillText(f.v, 208 + w / 2, y + 22); g.textAlign = 'left'; g.fillStyle = f.t.c; g.font = '700 24px Inter, system-ui, sans-serif'; g.fillText(f.t.n, 208 + w + 12, y + 23);
  const x2 = 208 + w + 24 + g.measureText(f.t.n).width; g.font = '600 22px Inter, system-ui, sans-serif'; if (f.arq && x2 + g.measureText(f.arq).width < AW - 16) { g.fillStyle = f.a; g.fillText(f.arq, x2, y + 23); }
  return c;
}
function escena(host, o) {                        // o.pisos() → 7 jugadores, del piso 1 al 7 · o.yo() → {pj, a, nombre}: tu avatar al pie de la torre (opcional)
  const c = document.createElement('canvas'), g = c.getContext('2d'), s = document.createElement('canvas'); c.className = 'd9t-c'; c.setAttribute('aria-hidden', 'true'); host.prepend(c);
  let W = 0, H = 0, R = 1, X = 0, S = null, P = null, K = 0, z0 = 1, z1 = 1, gh = 20, ini = 0, ant = 0, ve = false, id = 0, brasas = [], prox = 0;
  const HS = 1.3;
  const sortea = () => { const l = o.pisos(); if (l) P = l.map((f, i) => ({...f, i, t0: 0, arma: LARMAS[Math.floor(Math.random() * LARMAS.length)], c: null})); };
  function mide() {
    W = c.clientWidth; H = c.clientHeight; if (!W || !H) return; R = Math.min(window.devicePixelRatio || 1, 2, 2200 / W); c.width = Math.round(W * R); c.height = Math.round(H * R);
    const e = getComputedStyle(c), x = parseFloat(e.getPropertyValue('--x')) || .5, zona = parseFloat(e.getPropertyValue('--zona')) || .5; X = Math.round(W * x); gh = Math.max(14, H * .055);
    z0 = (H - gh - 8) / ALTO; z1 = clamp(W * zona / (TW + 60), z0 * 1.15, z0 * 2.6); K = z1 * R; S = cuerpo(K); if (P) P.forEach(f => f.c = null);
    cielo(s, W, Math.round(H * HS), (H * HS - gh) / (H * HS), {lx: x + (W > 760 ? .1 : .16), ly: .36});
    brasas = Array.from({length: Math.round(clamp(W / 26, 16, 46))}, () => ({x: Math.random() * W, y: Math.random() * H, v: 14 + Math.random() * 34, r: 1 + Math.random() * 1.8, f: Math.random() * 6})); dibuja(performance.now());
  }
  function dibuja(ahora) {
    if (!S) return; if (!P) sortea(); if (!ini) ini = ahora; const dt = Math.min(.1, (ahora - ant) / 1000); ant = ahora;
    let t = ahora - ini; if (t >= T_FIN) { ini = ahora; t = 0; sortea(); }
    const t1 = T_BASE, t2 = t1 + T_SUBE, t3 = t2 + T_LOGO, t4 = t3 + T_LEJOS, t5 = t4 + T_QUEDA, fijo = CALMO.matches;
    const abajo = z => -(H / 2 - gh) / z, arriba = -ALTO + (H / 2 - 12) / z1; let z = z1, y = abajo(z1), luces = N, apaga = 0;
    if (fijo) { z = z0; y = abajo(z0); }
    else if (t < t2) { const k = suave((t - t1) / T_SUBE); y += (arriba - y) * k; luces = t < t1 ? 1 : 1 + Math.floor((t - t1) / T_SUBE * (N - .35)); }
    else if (t < t3) y = arriba;
    else if (t < t4) { const k = suave((t - t3) / T_LEJOS); z = z1 * Math.pow(z0 / z1, k); y = arriba + (abajo(z0) - arriba) * ((1 / z - 1 / z1) / (1 / z0 - 1 / z1)); }
    else if (t < t5) { z = z0; y = abajo(z0); }
    else { const k = suave((t - t5) / T_VUELVE); z = z0 * Math.pow(z1 / z0, k); y = abajo(z); apaga = clamp((t - t5) / T_VUELVE * 1.6, 0, 1); }
    const suelo = H / 2 - y * z, sy = -(HS - 1) * H * (1 - clamp((suelo - (H - gh)) / Math.max(1, H / 2 - arriba * z1 - (H - gh)), 0, 1));
    g.setTransform(R, 0, 0, R, 0, 0); g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.drawImage(s, 0, sy, W, H * HS);
    g.fillStyle = '#120b12'; if (suelo < H) g.fillRect(0, suelo, W, H - suelo);
    // la torre
    g.setTransform(z * R, 0, 0, z * R, X * R, suelo * R); const pul = fijo ? .5 : .5 + .5 * Math.sin(ahora / 900);
    let q = g.createRadialGradient(0, -ALTO + AL + LG / 2, 20, 0, -ALTO + AL + LG / 2, 520); q.addColorStop(0, `rgba(160,90,255,${.26 + pul * .12})`); q.addColorStop(1, 'rgba(160,90,255,0)'); g.fillStyle = q; g.fillRect(-560, -ALTO - 460, 1120, 1000);
    g.drawImage(S, -TW / 2 - 30, -ALTO, TW + 60, ALTO);
    const ly = -ALTO + AL + 7, lh = LG - 20, cerca = t >= t2 - 300 && t < t4 ? 1 : 0; if (LOGO.complete && LOGO.naturalWidth) { const e = 1 + (fijo ? 0 : (cerca ? .06 : .02) * pul), h = (lh - 8) * e, w = h * LOGO.naturalWidth / LOGO.naturalHeight; g.save(); g.shadowColor = 'rgba(190,140,255,.95)'; g.shadowBlur = (14 + pul * 14) * z * R; g.drawImage(LOGO, -w / 2, ly + lh / 2 - h / 2, w, h); g.restore(); }
    for (const lado of [-1, 1]) {                  // las antorchas a los lados del logo
      const x = lado * AW * .34, a = fijo ? 1 : .86 + .14 * Math.sin(ahora / 90 + lado * 2) * Math.sin(ahora / 57), yy = ly + lh * .62; q = g.createRadialGradient(x, yy - 14, 2, x, yy - 14, 66 * a); q.addColorStop(0, 'rgba(255,170,60,.6)'); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(x - 70, ly + 2, 140, lh - 4);
      g.fillStyle = '#5a4a78'; g.fillRect(x - 5, yy, 10, 26); g.fillRect(x - 11, yy - 4, 22, 7); for (const [r, col] of [[13, '#ff6a2a'], [9, '#ffb020'], [5, '#fff3c4']]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - r, yy - 6); g.quadraticCurveTo(x - r, yy - 6 - r * 1.3, x + (fijo ? 0 : Math.sin(ahora / 120 + lado) * 3), yy - 8 - r * 2.7 * a); g.quadraticCurveTo(x + r, yy - 6 - r * 1.3, x + r, yy - 6); g.fill(); }
    }
    if (P) for (const f of P) {
      const x = -AW / 2, yy = -(BA + (f.i + 1) * PI) + 1, si = f.i < luces; if (yy * z + suelo > H || (yy + AH) * z + suelo < 0) { if (si && !f.t0) f.t0 = ahora; continue; }
      if (si && !f.t0) f.t0 = fijo ? 1 : ahora; const k = si ? 1 - apaga : 0;
      if (k < 1) { caja(g, x + 1.5, yy + 1.5, AW - 3, AH - 3, 9); g.fillStyle = '#0b0911'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2e2641'; g.stroke(); g.fillStyle = '#4b3f66'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '800 38px Inter, system-ui, sans-serif'; g.fillText(f.i + 1, x + 40, yy + 60); g.font = '800 54px Inter, system-ui, sans-serif'; g.fillText('?', x + 132, yy + 66); }
      if (k > 0) {
        if (!f.c) f.c = ficha(f, f.i, K); g.globalAlpha = k; g.drawImage(f.c, x, yy, AW, AH); const s2 = ahora - f.t0, [cu, ge, ar] = pose(s2, f.i, ahora, f.i === N - 1), im = D9P.figura(f.pj, 'b', f.a, cu, {col: f.arma, gesto: ge, arma: ar});
        g.imageSmoothingEnabled = 2 * z * R < 1.6; g.drawImage(im, x + 66, yy + 2, 120, 88); g.imageSmoothingEnabled = true; g.globalAlpha = 1;
        if (!fijo && s2 < 500) { caja(g, x, yy, AW, AH, 10); g.fillStyle = `rgba(255,255,255,${.6 * (1 - s2 / 500)})`; g.fill(); }
      }
    }
    const yo = o.yo && o.yo(); if (yo) {           // tú, al pie de la torre
      const im = D9P.figura(yo.pj, 'r', yo.a, fijo ? 0 : ahora % 1900 > 1000 ? 8 : 0, {col: '#ff7a4a', gesto: fijo ? 'normal' : ahora % 4100 < 140 ? 'parpadea' : 'normal'}), x = -TW / 2 - 150; g.imageSmoothingEnabled = 3 * z * R < 1.6; g.drawImage(im, x - 90, -124, 180, 132); g.imageSmoothingEnabled = true;
      g.textAlign = 'center'; g.font = '800 30px Inter, system-ui, sans-serif'; g.lineWidth = 7; g.strokeStyle = 'rgba(5,4,10,.85)'; g.lineJoin = 'round'; g.strokeText('TÚ', x, -138); g.fillStyle = '#ff8a6a'; g.fillText('TÚ', x, -138);
    }
    // las brasas, por delante
    g.setTransform(R, 0, 0, R, 0, 0); if (!fijo) for (const b of brasas) { b.y -= b.v * dt; b.x += Math.sin(ahora / 700 + b.f) * 10 * dt; if (b.y < -5) { b.y = H + 5; b.x = Math.random() * W; } g.globalAlpha = clamp(b.y / H, 0, 1) * .8; g.fillStyle = b.r > 2 ? '#ffd08a' : '#ff8a3a'; g.fillRect(b.x, b.y, b.r, b.r); } g.globalAlpha = 1;
    if (!fijo && t > t4 && t < t5 && ahora > prox && P) { prox = ahora + 900 + Math.random() * 1300; P[Math.floor(Math.random() * N)].t0 = ahora; }
  }
  let ult = 0; const anda = ahora => { id = 0; if (!ve || document.hidden) return; if (ahora - ult > 30) { ult = ahora; dibuja(ahora); } id = requestAnimationFrame(anda); }, sigue = () => { if (ve && !document.hidden && !CALMO.matches && !id) { if (ant) ini += performance.now() - ant; ant = performance.now(); id = requestAnimationFrame(anda); } };      // el rato que no se vio no cuenta
  new IntersectionObserver(e => { ve = e[e.length - 1].isIntersecting; sigue(); }, {threshold: .02}).observe(c); document.addEventListener('visibilitychange', sigue); CALMO.addEventListener('change', () => { dibuja(performance.now()); sigue(); });
  new ResizeObserver(() => { if (c.clientWidth !== W || c.clientHeight !== H) mide(); }).observe(c); LOGO.decode().catch(() => {}).then(() => { if (CALMO.matches) dibuja(performance.now()); }); document.fonts.ready.then(() => { if (P) P.forEach(f => f.c = null); if (CALMO.matches) dibuja(performance.now()); });
  return {a: ms => { ini = performance.now() - ms; dibuja(performance.now()); }, dibuja};      // a: salta a un momento (para probar)
}
return {N, cielo, pose, lista, muestra, escena, premio, CALMO};
})();

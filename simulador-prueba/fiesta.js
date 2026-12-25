/* fiesta.js · la celebración al conquistar la Torre Δ9 (D9FIESTA). Necesita personajes.js y torre.js; con sonido.js además suena.
   Tres partes: fuegos artificiales y «¡GANASTE!» con tu avatar en lo alto de la torre · los 6 avatares exclusivos, uno por uno, con su baile y su mejor frase · tu puesto entre los 5 mejores.
   D9FIESTA.abrir(host, o) → {pasa, cierra, a}. La usa api/_beta/jugar.html (festeja), que pone los estilos de #fiesta y los botones del final.
   o.pj, o.visor: tu avatar · o.datos: ['7 pisos', '14–3 rounds', …] · o.botones: el html del final · o.alFinal(): llegó al ranking
   o.estado(): null mientras se guarda, o {ok, mejor, puesto, filas: [{k, n, foto, p, s, d, rw, rl, mia}], msg} */
window.D9FIESTA = (() => {
'use strict';
const TAU = Math.PI * 2, CALMO = D9T.CALMO, LOGO = new Image(); LOGO.src = 'img/thc-icon-440.webp';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, salta = x => { x = clamp(x, 0, 1) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };      // salta: llega, se pasa un poco y vuelve
const azar = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.floor(Math.random() * l.length)], letra = (peso, px) => `${peso} ${px}px Inter, system-ui, sans-serif`;
const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// [avatar, su color, grupo de la voz, cuál del grupo, el texto de esa frase (sonido.js: VOCES)]
const SEIS = [['militar', '#9ccf4e', 'gana', 1, '¡Victoria! ¡Veinte lagartijas para todos!'], ['lagarto', '#4fe07a', 'celebra', 1, '¡Te comí como a una mosca!'], ['hippie', '#ffb84d', 'gana', 0, '¡Ganó el amor! Y los rockets.'],
  ['punk', '#ff5fae', 'gana', 0, '¡El punk no ha muerto!'], ['cagabundo', '#d99a5a', 'gana', 0, '¡Ganamos! ¿Dónde está el baño?'], ['policia', '#5aa9ff', 'gana', 1, '¡Todos detenidos! ¡Buen trabajo!']];
const FUEGO = ['#ffd45a', '#ff5a4a', '#5ef08a', '#5ab4ff', '#c98aff', '#ff8ad0', '#ffffff'], T_LETRA = 1650, T_GANA = 6000, T_CAE = 380, T_HABLA = 620, T_FILA = 300;
const OJOS = ['#5ef08a', '#ff7a4a', '#a8d8ff', '#ffd23f'], oscuro = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const FIGURA = (() => {                            // los puntos del fuego artificial con forma de Δ9
  let P = null; return () => { if (P) return P; const c = lienzo(150, 90), g = c.getContext('2d', {willReadFrequently: true}); g.font = '900 88px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Δ9', 75, 78); const d = g.getImageData(0, 0, 150, 90).data; P = [];
    for (let y = 1; y < 89; y += 3) for (let x = 1; x < 149; x += 3) { const en = (a, b) => d[(b * 150 + a) * 4 + 3] > 120; if (en(x, y) && !(en(x - 4, y) && en(x + 4, y) && en(x, y - 4) && en(x, y + 4))) P.push([(x - 75) / 75, (y - 45) / 75]); } return P; };      // solo el borde
})();

function abrir(host, o) {
  const S = window.D9S, son = (k, x) => { if (S && !mudo) S.fx(k, x); };
  host.innerHTML = `<canvas aria-hidden="true"></canvas><p class="oculto" role="status"></p><button type="button" class="fs-s">Saltar</button><div class="fs-b" hidden>${o.botones || ''}</div>`; host.hidden = false; host.classList.remove('fuera');
  const c = host.querySelector('canvas'), g = c.getContext('2d'), voz = host.querySelector('.oculto'), bSalta = host.querySelector('.fs-s'), bFin = host.querySelector('.fs-b'), cielo = lienzo(1, 1), so = lienzo(28, 30);
  let W = 0, H = 0, R = 1, an = true, muro = null, TW = 0, MH = 0, vivo = true, id = 0, ant = 0, fase = 0, t = 0, T = 0, py = 0, hasta = 0, dicho = false, dura = 1, golpe = 0, blanco = 0, sig = T_LETRA + 900, hechas = {}, res = null, fijo = false, mudo = false;
  let P = [], coh = [], luz = [], polvo = []; const fotos = {}, calmo = () => CALMO.matches;

  // ---- medidas y lo que se dibuja una sola vez: el cielo y la punta de la torre ----
  function mide() {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; R = Math.min(window.devicePixelRatio || 1, 2, 2000 / W); c.width = Math.round(W * R); c.height = Math.round(H * R); an = W > H * 1.15;
    D9T.cielo(cielo, W, H, .985, {lx: an ? .84 : .8, ly: an ? .2 : .13}); TW = an ? Math.min(W * .97, H * 2) : W * 1.08; MH = Math.max(26, H * .075);
    const k = R, h = H * .62 + MH; muro = lienzo(TW * k, h * k); const q = muro.getContext('2d'); q.scale(k, k); const L = Math.max(9, H * .018);
    let d = q.createLinearGradient(0, 0, TW, 0); [[0, '#120e1a'], [.06, '#5a4a78'], [.24, '#2f2642'], [.76, '#2f2642'], [.94, '#5a4a78'], [1, '#120e1a']].forEach(([p, col]) => d.addColorStop(p, col));
    q.fillStyle = d; const n = an ? 17 : 9; for (let i = 0; i < n; i += 2) q.fillRect(i * TW / n, 0, TW / n, MH); q.fillRect(0, MH * .56, TW, MH);      // las almenas, atrás
    q.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < n; i += 2) q.fillRect(i * TW / n + TW / n * .82, 0, TW / n * .18, MH * .56);
    d = q.createLinearGradient(TW * .015, 0, TW * .985, 0); [[0, '#0f0c16'], [.07, '#3a3050'], [.22, '#1f192c'], [.78, '#1f192c'], [.93, '#3a3050'], [1, '#0f0c16']].forEach(([p, col]) => d.addColorStop(p, col)); q.fillStyle = d; q.fillRect(TW * .015, MH, TW * .97, h);
    q.fillStyle = 'rgba(0,0,0,.36)'; const F = L * 1.7; for (let j = 0; MH + j * F < h; j++) { q.fillRect(TW * .015, MH + j * F, TW * .97, 1.6); for (let i = 0; i * F * 2 < TW * .95; i++) q.fillRect(TW * .02 + (i * 2 + (j % 2)) * F, MH + j * F, 1.6, F); }
    d = q.createLinearGradient(0, MH - L * .4, 0, MH + L); d.addColorStop(0, '#a593cc'); d.addColorStop(.3, '#4a3d66'); d.addColorStop(1, '#17121f'); q.fillStyle = d; q.fillRect(0, MH - L * .4, TW, L * 1.4);      // la losa donde se paran
    d = q.createLinearGradient(0, MH, 0, h); d.addColorStop(0, 'rgba(5,4,10,0)'); d.addColorStop(1, 'rgba(5,4,10,.85)'); q.fillStyle = d; q.fillRect(0, MH + L, TW, h);
    if (!py || fijo) py = suelo();
  }
  const suelo = () => fase === 0 ? H * (an ? .84 : .8) : fase < 7 ? H * (an ? .8 : .5) : H - Math.max(an ? 78 : 132, H * .13);

  // ---- fuegos artificiales ----
  const TIPOS = ['bola', 'bola', 'doble', 'anillo', 'sauce'];
  function lanza(x, y, tipo, col, ya) {            // un cohete que sube desde atrás de la torre hasta (x, y). ya: revienta al tiro
    if (ya) return revienta({x, y, tipo, col}); const seg = azar(.62, .85); coh.push({x: x + azar(-.05, .05) * W, y: py, x1: x, y1: y, y0: py, t: 0, seg, tipo, col}); coh[coh.length - 1].x0 = coh[coh.length - 1].x; son('pad', {rate: azar(1.9, 2.5), vol: .35, x: x / W});
  }
  function revienta(f) {
    const E = Math.min(W, H * 1.3) * (f.tipo === 'delta' ? .5 : azar(.27, .4)), n = f.tipo === 'anillo' ? 54 : f.tipo === 'sauce' ? 84 : 110, k2 = uno(FUEGO), gira = azar(0, TAU), chato = azar(.3, .8);
    const pon = (vx, vy, col, vida, gr, roce, r) => P.push({x: f.x, y: f.y, vx, vy, t: 0, vida, col, gr, roce, r: (r || 1) * Math.max(1.8, H / 310), b: Math.random()});
    if (f.tipo === 'delta') { for (const [a, b] of FIGURA()) pon(a * E * 2.6, b * E * 2.6, Math.random() < .2 ? '#fff6d0' : f.col, azar(2.1, 2.7), .012, 2.6, 1.35); for (let i = 0; i < 60; i++) { const a = Math.random() * TAU; pon(Math.cos(a) * E * 3.4, Math.sin(a) * E * 3.4, '#c98aff', azar(.8, 1.3), .05, 2.4); } }
    else for (let i = 0; i < n; i++) {
      if (f.tipo === 'anillo') { const a = i / n * TAU, x = Math.cos(a), y = Math.sin(a) * chato; pon((x * Math.cos(gira) - y * Math.sin(gira)) * E * 2.6, (x * Math.sin(gira) + y * Math.cos(gira)) * E * 2.6, f.col, azar(1.3, 1.7), .08, 2.2, 1.2); if (i % 3 === 0) pon(azar(-.7, .7) * E, azar(-.7, .7) * E, k2, azar(.7, 1.1), .1, 2); continue; }
      const z = Math.random() * 2 - 1, a = Math.random() * TAU, q = Math.sqrt(1 - z * z), dentro = f.tipo === 'doble' && i % 3 === 0, v = E * (dentro ? 1.1 : 2.5) * azar(.9, 1.05);
      if (f.tipo === 'sauce') pon(Math.cos(a) * q * E * 1.9, Math.sin(a) * q * E * 1.9 - E * .3, Math.random() < .3 ? '#fff3c4' : '#ffbf4a', azar(1.7, 2.4), .26, 1.7); else pon(Math.cos(a) * q * v, Math.sin(a) * q * v, dentro ? k2 : f.col, azar(1.3, 2), .1, 2.1);
    }
    if (P.length > 2200) P.splice(0, P.length - 2200); luz.push({x: f.x, y: f.y, t: 0, col: f.col, r: E * 2.4}); const x = f.x / W;
    son('boom', {rate: f.tipo === 'delta' ? .7 : azar(1.05, 1.6), vol: f.tipo === 'delta' ? .95 : azar(.28, .5), x}); if (f.tipo === 'sauce' || f.tipo === 'delta') for (let i = 0; i < 5; i++) setTimeout(() => { if (vivo) son('hit', {rate: azar(1.6, 2.6), vol: .22, x}); }, 380 + i * 90);
  }
  function avanza(dt) {
    for (const f of coh) { f.t += dt; const k = clamp(f.t / f.seg, 0, 1), e = 1 - (1 - k) * (1 - k); f.x = f.x0 + (f.x1 - f.x0) * e; f.y = f.y0 + (f.y1 - f.y0) * e; if (k < 1) P.push({x: f.x + azar(-1, 1), y: f.y, vx: azar(-14, 14), vy: azar(20, 70), t: 0, vida: azar(.25, .5), col: '#ffc46a', gr: .1, roce: 1, r: 1.3, b: 0}); else revienta(f); }
    coh = coh.filter(f => f.t < f.seg);
    for (const p of P) { p.t += dt; const q = Math.exp(-p.roce * dt); p.vx *= q; p.vy = p.vy * q + p.gr * H * dt; p.x += p.vx * dt; p.y += p.vy * dt; } P = P.filter(p => p.t < p.vida);
    for (const l of luz) l.t += dt; luz = luz.filter(l => l.t < .5); for (const p of polvo) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; } polvo = polvo.filter(p => p.t < .55);
    golpe = Math.max(0, golpe - dt * 2.6); blanco = Math.max(0, blanco - dt * 2.4);
  }
  const alAzar = () => { const lado = fase === 0 && Math.random() < .7; lanza((lado ? (Math.random() < .5 ? azar(.05, .24) : azar(.76, .95)) : azar(.06, .94)) * W, azar(.07, fase === 7 ? .3 : lado ? .56 : .3) * H, uno(TIPOS), uno(FUEGO)); };      // al ganar, más a los lados: las letras no los tapan
  function quietos() { P = []; coh = []; luz = []; [[.14, .2, 0], [.86, .16, 3], [.5, .1, 4], [.3, .34, 2], [.72, .36, 1]].forEach(([x, y, q]) => { mudo = true; revienta({x: x * W, y: y * H, tipo: 'bola', col: FUEGO[q]}); mudo = false; }); for (let i = 0; i < 26; i++) avanza(.02); luz = []; }      // con «reducir movimiento»: ya reventados y sin moverse

  // ---- avatares ----
  const paso = (pj, ms) => D9P.baile(pj, Math.max(0, ms) / 1000);
  function avatar(pj, lado, x, pie, e, b, gesto, visor) {
    const y = pie - 20 * e + b.dy * e; D9P.dibujar(g, pj, lado, visor, x - 8 * e + b.dx * e, y, e, b.cuadro, b.gira, gesto); if (b.humo != null) D9P.humo(g, x - 8 * e, y, e, b.humo, 2, b.gira);
  }
  const mancha = (x, pie, e, a = .6) => { g.save(); g.translate(x, pie); g.scale(1, .2); const q = g.createRadialGradient(0, 0, 0, 0, 0, e * 9.5); q.addColorStop(0, `rgba(4,1,8,${a})`); q.addColorStop(.6, `rgba(4,1,8,${a * .6})`); q.addColorStop(1, 'rgba(4,1,8,0)'); g.fillStyle = q; g.fillRect(-e * 10, -e * 10, e * 20, e * 20); g.restore(); };
  function sombra(pj, b, x, pie, e, col, a) {      // la misma figura, oscura y más grande, en lo que tiene detrás
    const q = so.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 28, 30); D9P.dibujar(q, pj, 'r', undefined, 6 + b.dx, 7 + b.dy, 1, b.cuadro, b.gira); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, 28, 30);
    g.save(); g.globalAlpha = a; g.imageSmoothingEnabled = false; g.drawImage(so, x - 14 * e, pie - 27 * e, 28 * e, 30 * e); g.restore();
  }

  // ---- letras ----
  const cabe = (s, px, w, peso = 900) => { g.font = letra(peso, px); const m = g.measureText(s).width; return m > w ? px * w / m : px; };
  function dorado(s, x, y, px, al = 'center') {
    g.font = letra(900, px); g.textAlign = al; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = px * .2; g.strokeStyle = 'rgba(20,6,2,.92)'; g.strokeText(s, x, y + px * .03);
    const q = g.createLinearGradient(0, y - px * .76, 0, y); q.addColorStop(0, '#fffbe0'); q.addColorStop(.42, '#ffd85e'); q.addColorStop(.52, '#ff9d1f'); q.addColorStop(1, '#ffe08a'); g.fillStyle = q; g.fillText(s, x, y);
  }
  const linea = (s, x, y, px, col, peso = 800, al = 'center') => { g.font = letra(peso, px); g.textAlign = al; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, px * .24); g.strokeStyle = 'rgba(8,5,16,.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  function parrafo(s, px, w) { g.font = letra(800, px); const l = []; let a = ''; for (const p of s.split(' ')) { const n = a ? a + ' ' + p : p; if (g.measureText(n).width > w && a) { l.push(a); a = p; } else a = n; } l.push(a); return l; }

  // ---- 1: ¡GANASTE! ----
  function ganaste() {
    const y = H * (an ? .35 : .3), px = cabe('¡GANASTE!', Math.min(H * .25, W * .2), W * .9), L = [...'¡GANASTE!']; g.font = letra(900, px); const an2 = L.map(l => g.measureText(l).width), tot = an2.reduce((a, b) => a + b, 0); let x = W / 2 - tot / 2;
    L.forEach((l, i) => {
      const k = calmo() ? clamp((t - 300) / 400, 0, 1) : clamp((t - T_LETRA - i * 75) / 300, 0, 1), cx = x + an2[i] / 2; x += an2[i]; if (!k) return;
      const e = calmo() ? 1 : 2.8 - 1.8 * salta(k), sube = calmo() || t < T_LETRA + 1250 ? 0 : Math.max(0, Math.sin((t - T_LETRA - 1250) / 260 - i * .55)) * px * .07; g.save(); g.globalAlpha = Math.min(1, k * 2); g.translate(cx, y - px * .35 - sube); g.scale(e, e); dorado(l, 0, px * .35, px); g.restore();
    });
    const a = clamp((t - T_LETRA - 1050) / 350, 0, 1), b = clamp((t - T_LETRA - 1450) / 350, 0, 1), p1 = cabe('CONQUISTASTE LA TORRE Δ9', H * .055, W * .88, 800); g.globalAlpha = a; linea('CONQUISTASTE LA TORRE Δ9', W / 2, y + p1 * 1.7, p1, '#fff');
    const s = (o.datos || []).join('  ·  '), p2 = cabe(s, Math.max(14, H * .036), W * .88, 700); g.globalAlpha = b; linea(s, W / 2, y + p1 * 1.7 + p2 * 1.9, p2, '#e2d2ff', 700); g.globalAlpha = 1;
  }

  // ---- 2: los avatares nuevos, uno por uno ----
  function rayos(x, y, r, col, k) {                // el disco iluminado de atrás, con los rayos que giran
    g.save(); g.translate(x, y); g.scale(k, k); let q = g.createRadialGradient(0, 0, r * .9, 0, 0, r * 1.45); q.addColorStop(0, col + '88'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * 1.45, 0, TAU); g.fill();
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.save(); g.clip(); q = g.createRadialGradient(0, r * .1, 0, 0, 0, r); q.addColorStop(0, '#fffbe8'); q.addColorStop(.62, col); q.addColorStop(1, oscuro(col, .55)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
    g.rotate(calmo() ? .2 : T / 5200); g.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.1, i / 12 * TAU, (i + .5) / 12 * TAU); g.fill(); } g.restore();
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.lineWidth = Math.max(3, r * .035); g.strokeStyle = '#ffcf5a'; g.stroke(); g.lineWidth = Math.max(1, r * .01); g.strokeStyle = '#fff3c4'; g.beginPath(); g.arc(0, 0, r * .955, 0, TAU); g.stroke(); g.restore();
  }
  const medidas = () => { const r = an ? Math.min(H * .355, W * .25) : Math.min(W * .4, H * .215), cx = an ? Math.max(W * .27, r * 1.08) : W / 2; return {r, cx, cy: py - r * .9, e: Math.max(3, Math.round(r * 1.32 / 20))}; };
  function presenta() {
    const [pj, col, , , frase] = SEIS[fase - 1], p = D9P.POR_ID[pj], {r, cx, cy, e} = medidas(), k = calmo() ? 1 : salta(t / 420), cae = calmo() ? 1 : clamp((t - 120) / (T_CAE - 120), 0, 1), b = paso(pj, t - T_CAE), pie = py - (1 - cae * cae) * H * .75, habla = dicho && t < T_HABLA + dura * 1000;
    rayos(cx, cy, r, col, Math.max(.01, k)); if (cae === 1) { g.save(); g.beginPath(); g.arc(cx, cy, r * .95, 0, TAU); g.clip(); sombra(pj, b, cx + r * .22, py, e * 1.42, '#1c0522', .5); g.restore(); }
    return {frente() {
      if (cae > .3) mancha(cx, py, e, .7 * cae); avatar(pj, 'r', cx, pie, e, cae < 1 ? {cuadro: 4, dy: 0, dx: 0, gira: 1, humo: null} : b, habla ? (t % 240 < 130 ? 'grita' : 'normal') : t % 2600 < 130 ? 'parpadea' : 'risa', OJOS[(fase - 1) % 4]);
      const x = an ? cx + r * 1.16 : W / 2, w = an ? W - x - W * .035 : W * .88, al = an ? 'left' : 'center', q = clamp((t - 200) / 260, 0, 1), de = calmo() ? 0 : (1 - suave(q)) * W * .06, L = {l: Math.max(12, Math.min(H * .032, w * .05)), t: Math.max(13, Math.min(H * .036, w * .055))};
      let y = an ? py - H * .565 : py + H * .075; const s = `${res && res.ok ? 'NUEVO AVATAR DESBLOQUEADO' : 'AVATAR EXCLUSIVO'} · ${fase} DE 6`, n = p.nombre.toUpperCase();
      g.globalAlpha = q; linea(s, x + de, y, cabe(s, L.l, w, 800), '#ffd45a', 800, al); const px = cabe(n, Math.min(H * (an ? .16 : .085), 130), w); y += px * .98; dorado(n, x + de, y, px, al); y += L.t * 1.75; linea(p.titulo, x + de, y, cabe(p.titulo, L.t, w, 700), '#efe6ff', 700, al); g.globalAlpha = 1;
      const g2 = calmo() ? clamp((t - 400) / 200, 0, 1) : salta((t - T_HABLA + 160) / 300); if (t < T_HABLA - 160) return;      // el globo con su frase: se va escribiendo mientras la dice
      let f = clamp(H * .056, 17, 42), l = parrafo(frase, f, w - f * 1.6); while (l.length > (an ? 3 : 2) && f > 15) l = parrafo(frase, f -= 1, w - f * 1.6); g.font = letra(800, f); const bw = Math.min(w, Math.max(...l.map(z => g.measureText(z).width)) + f * 1.6), bh = l.length * f * 1.24 + f * 1.05, bx = an ? x : W / 2 - bw / 2, by = y + f * (an ? 1.15 : .95);
      g.save(); const ox = an ? bx : W / 2, oy = an ? by + bh / 2 : by; g.translate(ox, oy); g.scale(Math.max(.01, g2), Math.max(.01, g2)); g.translate(-ox, -oy); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = '#fffdf4'; g.beginPath(); g.roundRect(bx, by, bw, bh, f * .5);
      if (an) { const m = by + bh * .5; g.moveTo(bx + 1, m - f * .45); g.lineTo(bx - f * .95, m + f * .1); g.lineTo(bx + 1, m + f * .5); } g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 3; g.strokeStyle = col; g.beginPath(); g.roundRect(bx + 4, by + 4, bw - 8, bh - 8, f * .36); g.stroke();
      const van = calmo() || !dicho ? (calmo() ? 999 : 0) : Math.ceil(frase.length * clamp((t - T_HABLA) / (dura * 850), 0, 1)); let c0 = 0; g.fillStyle = '#1a1020'; g.font = letra(800, f); g.textAlign = 'left'; l.forEach((z, i) => { const s2 = z.slice(0, Math.max(0, van - c0)); c0 += z.length + 1; const x0 = an ? bx + f * .8 : W / 2 - g.measureText(z).width / 2; g.fillText(s2, x0, by + f * 1.42 + i * f * 1.24); }); g.restore();
    }};
  }
  function nichos() {                              // los 6 lugares en el muro: se van llenando
    const q = an ? Math.min(H * .125, W * .085) : Math.min(W / 7.6, H * .08), s = q * .24, y = an ? py + (H - py) * .54 - q / 2 : H - q * 1.35, x0 = W / 2 - (6 * q + 5 * s) / 2;
    SEIS.forEach(([pj, col], i) => { const x = x0 + i * (q + s), si = i < fase, este = i === fase - 1; g.fillStyle = '#0a0811'; g.beginPath(); g.roundRect(x, y, q, q, q * .12); g.fill(); if (si) { g.globalAlpha = este ? .55 : .3; g.fillStyle = col; g.fill(); g.globalAlpha = 1; } g.lineWidth = este ? 3.5 : 2; g.strokeStyle = este ? '#ffd45a' : si ? col : '#4b3f66'; g.stroke();
      if (si) { const e = q / 23; D9P.dibujar(g, pj, 'r', OJOS[i % 4], x + q / 2 - 8 * e, y + q - 21 * e, e, 0, 1); } else { g.fillStyle = '#5a4d78'; g.font = letra(800, q * .5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x + q / 2, y + q * .54); g.textBaseline = 'alphabetic'; } });
  }

  // ---- 3: tu puesto ----
  function foto(f, x, y, q) {
    let im = f.foto && fotos[f.foto]; if (f.foto && !im) { im = fotos[f.foto] = new Image(); im.referrerPolicy = 'no-referrer'; im.src = f.foto; }
    g.save(); g.beginPath(); g.roundRect(x, y, q, q, q * .16); g.fillStyle = '#1e2230'; g.fill(); g.clip(); if (im && im.complete && im.naturalWidth) g.drawImage(im, x, y, q, q); else { g.fillStyle = '#9aa2ad'; g.font = letra(800, q * .5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(((f.n || '').match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase(), x + q / 2, y + q * .54); } g.restore();
  }
  function puesto() {
    const f = res && res.filas || [], n = Math.max(5, f.length), ms = res ? t - hechas.res : -1, bien = res && res.ok && res.puesto, tit = !res ? 'GUARDANDO TU TORRE…' : bien ? `${res.mejor ? '¡QUEDASTE' : 'SIGUES'} #${res.puesto}${res.mejor ? '!' : ''}` : '¡TORRE CONQUISTADA!', sub = !res ? '' : bien ? res.mejor ? 'en los récords de la Torre Δ9' : 'tu récord es mejor que esta torre' : res.msg;
    const px = cabe(tit, Math.min(H * .12, W * .12, 92), W * (an ? .7 : .92)), y = Math.max(px * 1.02, H * .035 + px * .8) + (an ? 0 : 34), p2 = Math.max(13, H * .029), listo = res && ms > n * T_FILA + 250, k = !res ? 1 : calmo() ? 1 : listo || !bien ? salta((ms - (bien ? n * T_FILA + 250 : 0)) / 380) : 0;
    if (res && bien && !listo) { const s = 'TU PUESTO EN LA TORRE'; dorado(s, W / 2, y, cabe(s, px * .7, W * .8)); } else { g.save(); g.translate(W / 2, y - px * .35); g.scale(Math.max(.01, k), Math.max(.01, k)); dorado(tit, 0, px * .35, px); g.restore(); }
    if (sub && (listo || !bien)) linea(sub, W / 2, y + px * .2 + p2 * 1.15, cabe(sub, p2, W * .92, 700), '#efe6ff', 700);
    if (listo && !hechas.puesto) { hechas.puesto = true; son('medalla', {}); if (bien) { if (S) S.medalla(res.puesto === 1 ? 'GODLIKE' : 'EXCELLENT'); if (!calmo()) { golpe = .6; for (const x of [.1, .3, .7, .9]) lanza(x * W, azar(.1, .26) * H, uno(TIPOS), uno(FUEGO)); } } avisa(); }
    const e = Math.max(2, Math.round(Math.min(H * .13, W / 7.6) / 20)), arr = y + px * .2 + p2 * 1.6, w = Math.min(W - 24, 780), x = W / 2 - w / 2, ancho = w > 560, rh = clamp((py - 21 * e - arr - H * .02) / (n + .55), 20, 58), sep = Math.max(3, rh * .1), y0 = arr + rh * .5; if (!f.length) return e;
    g.textBaseline = 'alphabetic'; const col = {p: x + w * .6, s: x + w * .735, d: x + w * .875, r: x + w - rh * .3}, chico = Math.max(9.5, rh * .24); if (ancho) for (const [q, s] of [['p', 'PISOS'], ['s', 'TIEMPO'], ['d', 'DAÑO'], ['r', 'ROUNDS']]) linea(s, col[q], y0 - chico * .5, chico, '#e6dcff', 800, 'right');
    for (let i = 0; i < n; i++) {                  // del último al primero
      const q = calmo() ? 1 : clamp((ms - (n - 1 - i) * T_FILA) / 300, 0, 1); if (q <= 0) continue; if (!hechas['f' + i]) { hechas['f' + i] = true; son('hit', {rate: .8 + (n - i) * .12, vol: .8}); }
      const v = f[i], yy = y0 + i * rh, h = rh - sep, m = i === 0 ? '#ffb020' : i === 1 ? '#c3cbd6' : i === 2 ? '#d08a52' : '#8f7fc0', yo = v && v.mia, xx = x + (1 - suave(q)) * W * .5; g.globalAlpha = q; g.save(); g.translate(xx - x, 0);
      if (yo) { const p = calmo() ? .6 : .5 + .5 * Math.sin(T / 230); g.shadowColor = '#ffd45a'; g.shadowBlur = 10 + 16 * p; } g.fillStyle = yo ? '#33230c' : 'rgba(14,11,22,.93)'; g.beginPath(); g.roundRect(x, yy, w, h, h * .18); g.fill(); g.shadowBlur = 0; const d = g.createLinearGradient(x, 0, x + w * .55, 0); d.addColorStop(0, m + '66'); d.addColorStop(1, m + '00'); g.fillStyle = d; g.fill(); g.lineWidth = yo ? 3 : 1.5; g.strokeStyle = yo ? '#ffd45a' : m; if (!v) g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
      const my = yy + h / 2, f1 = h * .42; g.textAlign = 'center'; g.fillStyle = m; g.font = letra(900, h * .6); g.fillText(v ? v.k : i + 1, x + h * .55, my + h * .22);
      if (!v) { g.textAlign = 'left'; g.fillStyle = '#a79fbd'; g.font = letra(600, h * .34); g.fillText('Puesto libre', x + h * 1.15, my + h * .12); g.restore(); continue; }
      const fq = h * .76, fx = x + h * 1.1; foto(v, fx, my - fq / 2, fq); g.textBaseline = 'alphabetic'; const nx = fx + fq + h * .24, conq = v.p >= D9T.N, pis = conq ? '★ 7/7' : `${v.p}/7`; g.textAlign = 'left';
      g.font = letra(800, h * .38); const nw = (ancho ? col.p - w * .1 : x + w - h * .5 - g.measureText(reloj(+v.s || 0)).width) - nx - (yo ? h * .82 : 0); let nom = v.n || '?'; g.font = letra(800, f1); while (nom.length > 2 && g.measureText(nom).width > nw) nom = nom.replace(/…$/, '').slice(0, -1) + '…'; const ny = my + (ancho ? f1 * .36 : -h * .02); g.fillStyle = '#fff'; g.fillText(nom, nx, ny);
      if (yo) { const tx = nx + g.measureText(nom).width + h * .16; g.font = letra(900, h * .27); const tw = g.measureText('TÚ').width + h * .24; g.fillStyle = '#ffd45a'; g.beginPath(); g.roundRect(tx, ny - f1 * .82, tw, h * .4, h * .08); g.fill(); g.fillStyle = '#1a1020'; g.fillText('TÚ', tx + h * .12, ny - f1 * .82 + h * .3); }
      const da = (+v.d || 0).toLocaleString('es-CL'), ro = `${+v.rw}–${+v.rl}`; g.textAlign = 'right';
      if (ancho) { g.font = letra(800, h * .4); g.fillStyle = conq ? '#ffcf5a' : '#c9a8ff'; g.fillText(pis, col.p, my + h * .15); g.fillStyle = '#fff'; g.fillText(reloj(+v.s || 0), col.s, my + h * .15); g.font = letra(600, h * .38); g.fillStyle = '#ded6ee'; g.fillText(da, col.d, my + h * .15); g.fillText(ro, col.r, my + h * .15); }
      else { g.font = letra(800, h * .38); g.fillStyle = '#fff'; g.fillText(reloj(+v.s || 0), x + w - h * .25, my + h * .14); g.textAlign = 'left'; g.font = letra(600, Math.max(10, h * .25)); g.fillStyle = conq ? '#ffcf5a' : '#c9a8ff'; g.fillText(pis, nx, my + h * .34); const z = g.measureText(pis + '  ').width; g.fillStyle = '#c9c1da'; g.fillText(`${da} daño · ${ro}`, nx + z, my + h * .34); }
      g.restore();
    }
    g.globalAlpha = 1; return e;
  }
  function todos(e) {                              // los 6 bailando, y tú al medio
    const l = SEIS.map(x => x[0]); if (!l.includes(o.pj)) l.splice(3, 0, o.pj); const s = Math.min(W / (l.length + .3), e * 24), x0 = W / 2 - s * (l.length - 1) / 2, mi = l.indexOf(o.pj);      // si ya usas uno de ellos, eres ese
    l.forEach((pj, i) => { const yo = i === mi, x = x0 + i * s, b = paso(pj, t + i * 137); mancha(x, py, e, .75); avatar(pj, yo ? 'r' : i % 2 ? 'b' : 'r', x, py, e, b, (t + i * 911) % 3700 < 140 ? 'parpadea' : 'risa', yo ? o.visor : OJOS[i % 4]); });
    linea('TÚ', x0 + mi * s, py - 20 * e - Math.max(3, e), Math.max(11, e * 3.4), '#ffd45a', 900);
  }

  // ---- el cuadro ----
  function antorcha(x, y, h) {
    const a = calmo() ? 1 : .86 + .14 * Math.sin(T / 90 + x) * Math.sin(T / 57); let q = g.createRadialGradient(x, y - h * .5, 2, x, y - h * .5, h * 2.6 * a); q.addColorStop(0, 'rgba(255,170,60,.5)'); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(x - h * 3, y - h * 3.5, h * 6, h * 6); g.fillStyle = '#6a5a8a'; g.fillRect(x - h * .13, y, h * .26, h * .9); g.fillRect(x - h * .32, y - h * .08, h * .64, h * .2);
    for (const [r, col] of [[.36, '#ff6a2a'], [.25, '#ffb020'], [.14, '#fff3c4']]) { const z = r * h; g.fillStyle = col; g.beginPath(); g.moveTo(x - z, y - h * .1); g.quadraticCurveTo(x - z, y - h * .1 - z * 1.3, x + (calmo() ? 0 : Math.sin(T / 120 + x) * h * .08), y - h * .15 - z * 2.7 * a); g.quadraticCurveTo(x + z, y - h * .1 - z * 1.3, x + z, y - h * .1); g.fill(); }
  }
  function dibuja() {
    if (!muro) return; g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true; g.drawImage(cielo, 0, 0, W, H);
    const m = golpe && !calmo() ? golpe * golpe * H * .014 : 0; g.translate(azar(-m, m), azar(-m, m));
    g.globalCompositeOperation = 'lighter'; for (const l of luz) { const a = 1 - l.t / .5, q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); q.addColorStop(0, l.col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a * a * .42; g.fillStyle = q; g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); }
    g.lineCap = 'round'; for (const p of P) { const k = 1 - p.t / p.vida; if (k < .4 && !calmo() && Math.random() < .35) continue; g.globalAlpha = Math.min(1, k * 1.7); g.strokeStyle = p.col; g.lineWidth = p.r * (.55 + k * .6); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .06, p.y - p.vy * .06 - .1); g.stroke(); if (k > .45 && p.b) { g.globalAlpha = (k - .45) * .5; g.lineWidth *= 3.4; g.stroke(); } }
    for (const f of coh) { g.globalAlpha = 1; g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(f.x, f.y, Math.max(2, H / 260), 0, TAU); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const av = fase > 0 && fase < 7 ? presenta() : null; if (av) { g.setTransform(R, 0, 0, R, 0, 0); g.translate(azar(-m, m), azar(-m, m)); }
    g.imageSmoothingEnabled = true; const mx = W / 2 - TW / 2; g.drawImage(muro, mx, py - MH, TW, muro.height / R); const ah = Math.max(16, H * .04); antorcha(mx + TW * (an ? .035 : .075), py - MH * .55, ah); antorcha(mx + TW * (an ? .965 : .925), py - MH * .55, ah);
    if (luz.length) { g.globalCompositeOperation = 'lighter'; const l = luz[luz.length - 1]; g.globalAlpha = (1 - l.t / .5) * .13; g.fillStyle = l.col; g.fillRect(mx, py - 6, TW, H - py + 6); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }      // el fuego alumbra la torre
    if (fase === 0) {
      const lh = (H - py) * .8; if (LOGO.complete && LOGO.naturalWidth && lh > 24) g.drawImage(LOGO, W / 2 - lh * LOGO.naturalWidth / LOGO.naturalHeight / 2, py + (H - py) * .14, lh * LOGO.naturalWidth / LOGO.naturalHeight, lh);
      const e = Math.max(3, Math.round(Math.min(H * .29, W * .5) / 20)), b = paso(o.pj, t); mancha(W / 2, py, e, .75); avatar(o.pj, 'r', W / 2, py, e, b, t % 900 < 450 ? 'grita' : 'risa', o.visor); ganaste();
    } else if (av) { nichos(); av.frente(); } else todos(puesto());
    for (const p of polvo) { const k = 1 - p.t / .55; g.globalAlpha = k * .7; g.fillStyle = '#cbbbe6'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.6 - k * .6), 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (blanco && !calmo()) { g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = blanco; g.fillStyle = '#fff6da'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  function avisa() {                               // lo mismo, para quien usa lector de pantalla
    voz.textContent = !res ? '' : !(res.ok && res.puesto) ? `Conquistaste la torre. ${res.msg || ''}` : `${res.mejor ? 'Quedaste' : 'Sigues'} en el puesto ${res.puesto} de los récords de la Torre Δ9. ` + (res.filas || []).map(f => `${f.k}: ${f.n}, ${f.p} de 7 pisos, ${reloj(+f.s || 0)}, ${f.d} de daño, ${f.rw} rounds ganados y ${f.rl} perdidos.`).join(' ');
  }

  // ---- el orden de las cosas ----
  function pasa(n) {
    if (!vivo || n > 7) return; const antes = fase; fase = n; t = 0; dicho = false; hasta = 1e9; if (antes) { if (S) S.callar(); } else if (S && n) { S.callar(); if (o.cancion) S.empezar(o.cancion); }
    if (n > 0 && n < 7) { const [pj, col, , , frase] = SEIS[n - 1]; voz.textContent = `${D9P.POR_ID[pj].nombre}: ${frase}`; sig = T + 1500; if (!calmo()) { lanza(azar(.5, .7) * W, azar(.1, .2) * H, 'doble', col); lanza(azar(.82, .95) * W, azar(.12, .32) * H, 'anillo', col); } }
    if (n === 7) { bSalta.hidden = true; bFin.hidden = false; if (o.alFinal) o.alFinal(bFin); sig = T + 300; if (res) hechas.res = 250; }
  }
  function tiempo(dt) {
    t += dt; T += dt; const d = dt / 1000; if (!calmo()) { avanza(d); if (T > sig) { alAzar(); if (fase === 0 && Math.random() < .6) alAzar(); sig = T + (fase === 0 ? azar(190, 360) : fase < 7 ? azar(700, 1300) : t < 9000 ? azar(280, 600) : azar(1100, 2200)); } }
    if (!res) { res = o.estado(); if (res) { hechas.res = t + 150; if (fase === 7) avisa(); } }
    const y = suelo(); py = calmo() ? y : py + (y - py) * (1 - Math.exp(-d * 7)); if (Math.abs(y - py) < .5) py = y;
    if (fase === 0 && t > 60 && !hechas.delta) { hechas.delta = true; if (!calmo()) lanza(W / 2, H * (an ? .34 : .28), 'delta', '#ffc93a'); }      // el primero dibuja Δ9 en el cielo
    if (fase === 0 && t > T_LETRA + 860 && !hechas.golpe) { hechas.golpe = true; if (!calmo()) { golpe = 1; blanco = .45; lanza(W * .16, H * .2, 'doble', '#ff5a4a', true); lanza(W * .84, H * .22, 'doble', '#5ab4ff', true); } son('escudo', {rate: .7, vol: 1.4}); }      // cayó la última letra
    if (fase === 0 && t > T_GANA - 1700 && !hechas.salva) { hechas.salva = true; if (!calmo()) [.08, .22, .36, .64, .78, .92].forEach((x, i) => lanza(x * W, H * (i % 2 ? .13 : .42), i % 2 ? 'sauce' : 'bola', FUEGO[i % FUEGO.length])); }      // la salva final, todos juntos
    if (fase === 0) { if (t > T_GANA && (res || t > T_GANA + 5000)) pasa(1); }
    else if (fase < 7) {
      if (!hechas['c' + fase] && t >= T_CAE) { hechas['c' + fase] = true; son('boom', {rate: 1.5, vol: .4}); if (!calmo()) { golpe = .45; const {cx, e} = medidas(); for (let i = 0; i < 16; i++) polvo.push({x: cx + azar(-5, 5) * e, y: py - azar(0, e), vx: azar(-1, 1) * W * .16, vy: -azar(0, .05) * H, t: 0, r: azar(.4, 1.1) * e}); } }
      if (!dicho && t >= T_HABLA) { dicho = true; const [pj, , que, i, frase] = SEIS[fase - 1], s = S ? S.decir(pj, que, 'premio', {i, x: an ? .35 : .5}) : 0; dura = s || .7 + frase.length * .055; hasta = Math.max(3300, T_HABLA + dura * 1000 + 1000); }
      if (t > hasta) pasa(fase + 1);
    }
  }
  function tic(ahora) { id = 0; if (!vivo || fijo) return; const dt = clamp(ahora - (ant || ahora), 0, 80); ant = ahora; tiempo(dt); dibuja(); id = requestAnimationFrame(tic); }
  function toca() { if (fase === 0 ? T < 1800 : t < 350) return; if (fase < 7) pasa(fase + 1); }      // el que venía disparando no la salta sin querer
  const clic = e => { if (e.target.closest('.fs-b')) return; if (e.target.closest('.fs-s')) { if (T > 500) pasa(7); return; } toca(); };
  const tecla = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (fase < 7 && e.code === 'Escape') { e.preventDefault(); if (T > 1500) pasa(7); } else if (fase < 7 && e.target !== bSalta && ['Space', 'Enter', 'ArrowRight'].includes(e.code)) { e.preventDefault(); if (!e.repeat) toca(); } if (e.code !== 'Tab') e.stopImmediatePropagation(); };      // con la fiesta abierta, el juego no oye el teclado
  const cambio = new ResizeObserver(() => { const w = W, h = H; if (host.clientWidth !== w || host.clientHeight !== h) { mide(); py = suelo(); if (calmo()) quietos(); dibuja(); } });
  function cierra() { if (!vivo) return; vivo = false; cancelAnimationFrame(id); cambio.disconnect(); host.removeEventListener('click', clic); removeEventListener('keydown', tecla, true); if (S) S.parar(); host.classList.add('fuera'); setTimeout(() => { if (!vivo && host.classList.contains('fuera')) { host.hidden = true; host.innerHTML = ''; } }, 260); }
  mide(); if (calmo()) quietos(); host.addEventListener('click', clic); addEventListener('keydown', tecla, true); cambio.observe(host); host.tabIndex = -1; host.focus({preventScroll: true}); voz.textContent = '¡Ganaste! Conquistaste la Torre Δ9.'; id = requestAnimationFrame(tic);
  // a(parte, ms): salta a un momento y, con quieta, se queda ahí (para probar)
  return {pasa, cierra, get fase() { return fase; }, a(n, ms, quieta) { fijo = !!quieta; if (n !== fase) pasa(n); py = suelo(); while (t < ms) tiempo(Math.min(33, ms - t)); dibuja(); if (!fijo && !id) { ant = 0; id = requestAnimationFrame(tic); } }};
}
return {abrir, SEIS};
})();

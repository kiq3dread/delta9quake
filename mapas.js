/* Arenas del simulador: dibujos y plataformas propios de Delta 9, hechos con código (sin imágenes).
   D9M.medidas(id, movil) -> tamaño, plataformas y saltadores · D9M.pintar(g, M) -> fondo fijo · D9M.animar(g, M, t) -> luces y movimiento
   Un salto normal sube unos 100 px y un saltador unos 220: las plataformas respetan eso. */
(function () {
  'use strict';
  const P = (x, w, y) => ({x, w, y});
  const LISTA = [
    {id: 'bastion', nombre: 'Bastión', frase: 'Castillo de piedra, antorchas y luna',
     ancho: {plat: [P(110, 210, 372), P(640, 210, 372), P(375, 210, 285), P(40, 150, 205), P(770, 150, 205)], pads: [345, 615], luces: [[68, 330], [350, 190], [610, 190], [892, 330]]},
     movil: {plat: [P(40, 170, 478), P(390, 170, 478), P(205, 190, 385), P(20, 140, 290), P(440, 140, 290)], pads: [235, 365], luces: [[110, 390], [490, 390], [200, 270], [400, 270]]}},
    {id: 'fundicion', nombre: 'Fundición', frase: 'Acero, cañerías y cobre derretido',
     ancho: {plat: [P(40, 180, 380), P(740, 180, 380), P(370, 220, 376), P(215, 160, 286), P(585, 160, 286), P(400, 160, 198)], pads: [290, 670], luces: [[150, 78], [380, 78], [580, 78], [810, 78]]},
     movil: {plat: [P(15, 150, 480), P(435, 150, 480), P(215, 170, 480), P(100, 160, 388), P(340, 160, 388), P(220, 160, 296)], pads: [190, 410], luces: [[110, 84], [300, 84], [490, 84]]}},
    {id: 'observatorio', nombre: 'Observatorio', frase: 'Bóveda abierta al cielo del desierto',
     ancho: {plat: [P(300, 360, 385), P(70, 190, 335), P(700, 190, 335), P(290, 130, 295), P(540, 130, 295), P(415, 130, 210)], pads: [165, 795], luces: [[130, 150], [290, 110], [670, 110], [830, 150]]},
     movil: {plat: [P(170, 260, 482), P(20, 130, 440), P(450, 130, 440), P(120, 130, 392), P(350, 130, 392), P(235, 130, 302)], pads: [85, 515], luces: [[90, 190], [510, 190], [215, 140], [385, 140]]}}
  ];
  const POR_ID = {}; LISTA.forEach(m => POR_ID[m.id] = m);
  function medidas(id, movil) {
    const m = POR_ID[id] || LISTA[0], k = movil ? m.movil : m.ancho, AW = movil ? 600 : 960, AH = movil ? 640 : 540, SUELO = movil ? 575 : 470;
    return {id: m.id, AW, AH, SUELO, U: movil ? 1.5 : 1, PLAT: [...k.plat, P(0, AW, SUELO)], PADS: k.pads.map(x => ({x, y: SUELO})), luces: k.luces};
  }

  // ---------- ayudas de dibujo ----------
  const az = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };   // azar fijo por posición
  const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
  const caja = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function grad(g, x0, y0, x1, y1, ...cs) { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; }
  function luz(g, x, y, r, c, modo = 'lighter') {
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},.55)`); q.addColorStop(.45, `rgba(${c},.18)`); q.addColorStop(1, `rgba(${c},0)`);
    g.save(); g.globalCompositeOperation = modo; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }
  // sillares de tamaño irregular, cada uno con luz arriba y sombra abajo
  function piedra(g, x0, y0, x1, y1, [r, v, a], alto = 24) {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    for (let y = y0, f = 0; y < y1; y += alto, f++) {
      let x = x0 - az(f, 1) * 40;
      for (let i = 0; x < x1; i++) {
        const w = 30 + az(f, i + 7) * 42, k = .72 + az(i + 3, f) * .5;
        caja(g, rgb(r * k, v * k, a * k), x, y, w, alto);
        caja(g, `rgba(255,235,210,${.05 + az(i, f + 9) * .06})`, x + 1, y + 1, w - 2, 2);
        caja(g, 'rgba(0,0,0,.42)', x, y + alto - 2, w, 2); caja(g, 'rgba(0,0,0,.42)', x + w - 2, y, 2, alto);
        if (az(i, f) > .8) caja(g, 'rgba(0,0,0,.2)', x + 6 + az(f, i) * 12, y + 8, 9, 2);
        if (az(f + 5, i) > .86) caja(g, 'rgba(90,120,70,.18)', x + 3, y + alto - 7, w * .5, 4);
        x += w;
      }
    }
    g.restore();
  }
  function arco(g, x, y, w, h) {                     // ojiva: x,y esquina superior izquierda
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + h * .45); g.quadraticCurveTo(x + w * .08, y + h * .12, x + w / 2, y); g.quadraticCurveTo(x + w * .92, y + h * .12, x + w, y + h * .45); g.lineTo(x + w, y + h); g.closePath();
  }
  function vineta(g, M, f = .62) {
    const q = g.createRadialGradient(M.AW / 2, M.AH * .52, M.AH * .35, M.AW / 2, M.AH * .52, M.AW * .68); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, `rgba(0,0,0,${f})`);
    g.fillStyle = q; g.fillRect(0, 0, M.AW, M.AH);
  }
  function cadena(g, x, y0, y1) { for (let y = y0; y < y1; y += 8) { caja(g, '#17130f', x - 2, y, 5, 7); caja(g, '#5c5044', x - 1, y + 1, 3, 5); caja(g, '#17130f', x, y + 2, 1, 3); } }
  const plats = M => M.PLAT.filter(p => p.y !== M.SUELO);

  // ---------- Bastión ----------
  function bastion(g, M) {
    const {AW, AH, SUELO} = M, c = AW / 2;
    piedra(g, 0, 0, AW, SUELO, [74, 61, 50]);
    // ventanales con la noche detrás
    const vw = AW > 700 ? 92 : 78, vy = AW > 700 ? 40 : 88, vh = AW > 700 ? 130 : 130, xs = AW > 700 ? [c - 250, c, c + 250] : [c - 190, c, c + 190];
    xs.forEach((vx, i) => {
      arco(g, vx - vw / 2 - 9, vy - 12, vw + 18, vh + 20); g.fillStyle = '#2a221b'; g.fill();
      g.save(); arco(g, vx - vw / 2, vy, vw, vh); g.clip();
      caja(g, grad(g, 0, vy, 0, vy + vh, '#1a2340', '#3b3f66', '#6a5570'), vx - vw, vy, vw * 2, vh);
      for (let k = 0; k < 14; k++) caja(g, 'rgba(255,255,255,.7)', vx - vw / 2 + az(k, i) * vw, vy + az(i, k + 4) * vh * .6, 1.5, 1.5);
      if (i === 1) { luz(g, vx + 8, vy + 48, 62, '190,205,255'); g.fillStyle = '#e8ecf6'; g.beginPath(); g.arc(vx + 8, vy + 48, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(150,160,190,.5)'; g.beginPath(); g.arc(vx + 3, vy + 44, 4, 0, 7); g.arc(vx + 13, vy + 54, 3, 0, 7); g.fill(); }
      caja(g, '#1a1511', vx - 2, vy, 4, vh); caja(g, '#1a1511', vx - vw / 2, vy + vh * .5, vw, 4); caja(g, '#1a1511', vx - vw / 2, vy + vh * .75, vw, 3);
      g.restore();
      caja(g, '#514236', vx - vw / 2 - 14, vy + vh + 6, vw + 28, 9); caja(g, '#7a6655', vx - vw / 2 - 14, vy + vh + 6, vw + 28, 2);
    });
    // viga de madera del techo
    caja(g, '#1d140d', 0, 0, AW, 22); caja(g, '#3c2a1b', 0, 2, AW, 14); for (let x = 0; x < AW; x += 64) { caja(g, '#24180f', x, 2, 3, 14); caja(g, '#57402c', x + 8, 5, 40, 1); }
    // portón con reja
    const pw = AW > 700 ? 120 : 110, ph = AW > 700 ? 128 : 122;
    arco(g, c - pw / 2 - 12, SUELO - ph - 14, pw + 24, ph + 14); g.fillStyle = '#4d3f33'; g.fill();
    g.save(); arco(g, c - pw / 2, SUELO - ph, pw, ph); g.clip(); caja(g, grad(g, 0, SUELO - ph, 0, SUELO, '#070605', '#1d120b'), c - pw, SUELO - ph, pw * 2, ph);
    for (let x = c - pw / 2 + 8; x < c + pw / 2; x += 17) caja(g, '#3a3430', x, SUELO - ph, 4, ph); for (let y = SUELO - ph + 24; y < SUELO; y += 26) caja(g, '#322d29', c - pw / 2, y, pw, 4); g.restore();
    // estandartes del clan
    for (const ex of AW > 700 ? [c - 375, c - 125, c + 125, c + 375] : [c - 95, c + 95]) {
      const ey = AW > 700 ? 56 : 100; caja(g, '#1a1410', ex - 24, ey - 5, 48, 5);
      g.fillStyle = grad(g, ex - 20, 0, ex + 20, 0, '#5b1710', '#9a2b1f', '#5b1710'); g.beginPath(); g.moveTo(ex - 20, ey); g.lineTo(ex + 20, ey); g.lineTo(ex + 20, ey + 92); g.lineTo(ex, ey + 76); g.lineTo(ex - 20, ey + 92); g.fill();
      caja(g, '#c79338', ex - 20, ey, 3, 86); caja(g, '#c79338', ex + 17, ey, 3, 86);
      g.fillStyle = '#e9c06a'; g.textAlign = 'center'; g.font = '700 20px "Chakra Petch", sans-serif'; g.fillText('Δ9', ex, ey + 42);
    }
    // pilares
    for (const x of [0, AW - 26]) { piedra(g, x, 22, x + 26, SUELO, [96, 80, 66], 34); caja(g, 'rgba(0,0,0,.45)', x ? x - 5 : 26, 22, 5, SUELO); }
    M.luces.forEach(([x, y]) => luz(g, x, y, 150, '255,140,50'));
    luz(g, c, vy + 60, 210, '90,110,190');
    vineta(g, M);
    plats(M).forEach(p => {
      if (p.y < SUELO - 130) [p.x + 14, p.x + p.w - 14].forEach(x => cadena(g, x, 20, p.y));
      else [p.x + 16, p.x + p.w - 30].forEach(x => { caja(g, '#2a211a', x, p.y + 10, 14, 20); caja(g, '#3b2f25', x + 2, p.y + 10, 5, 16); });
      piedra(g, p.x, p.y, p.x + p.w, p.y + 14, [122, 102, 84], 14);
      caja(g, '#a78e76', p.x, p.y, p.w, 3); caja(g, '#17110d', p.x, p.y + 14, p.w, 3);
    });
    caja(g, '#17110d', 0, SUELO, AW, AH); piedra(g, 0, SUELO, AW, AH, [98, 82, 68], 35); caja(g, '#9c846d', 0, SUELO, AW, 3);
    caja(g, grad(g, 0, SUELO, 0, AH, 'rgba(0,0,0,0)', 'rgba(0,0,0,.65)'), 0, SUELO, AW, AH - SUELO);
  }

  // ---------- Fundición ----------
  function fundicion(g, M) {
    const {AW, AH, SUELO} = M, c = AW / 2;
    caja(g, '#1f2326', 0, 0, AW, AH);
    for (let y = 60, f = 0; y < SUELO; y += 74, f++) for (let x = (f % 2) * -50, i = 0; x < AW; x += 100, i++) {      // planchas con remaches
      const k = .8 + az(i, f) * .4; caja(g, rgb(52 * k, 57 * k, 56 * k), x + 1, y + 1, 98, 72); caja(g, 'rgba(255,255,255,.07)', x + 1, y + 1, 98, 2); caja(g, 'rgba(0,0,0,.4)', x + 1, y + 70, 98, 3);
      for (const [rx, ry] of [[7, 7], [91, 7], [7, 64], [91, 64]]) { caja(g, '#15181a', x + rx, y + ry, 4, 4); caja(g, '#7d847f', x + rx, y + ry, 2, 2); }
      const q = az(i + 2, f + 2);
      if (q > .72) for (let k2 = 0; k2 < 6; k2++) caja(g, '#121517', x + 26, y + 16 + k2 * 7, 48, 3);
      else if (q < .18) { g.fillStyle = 'rgba(150,80,40,.22)'; g.fillRect(x + 12 + az(f, i) * 40, y + 2, 12, 58); g.fillRect(x + 20 + az(f, i) * 40, y + 2, 5, 70); }
    }
    // horno al centro
    const hy = SUELO - (AW > 700 ? 62 : 60), hr = AW > 700 ? 50 : 46;
    caja(g, '#2c2724', c - 92, hy - 86, 184, SUELO - hy + 86); caja(g, '#463d37', c - 92, hy - 86, 184, 6); caja(g, '#14110f', c - 92, hy - 80, 6, SUELO); caja(g, '#14110f', c + 86, hy - 80, 6, SUELO);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; caja(g, '#6b5f56', c + Math.cos(a) * (hr + 11) - 3, hy + Math.sin(a) * (hr + 11) - 3, 6, 6); }
    g.fillStyle = '#171310'; g.beginPath(); g.arc(c, hy, hr + 5, 0, 7); g.fill();
    const q = g.createRadialGradient(c, hy + 12, 4, c, hy, hr); q.addColorStop(0, '#ffe9a6'); q.addColorStop(.4, '#ff9a3a'); q.addColorStop(1, '#8c2c10'); g.fillStyle = q; g.beginPath(); g.arc(c, hy, hr, 0, 7); g.fill();
    for (let x = c - hr + 12; x < c + hr; x += 18) caja(g, '#1b1512', x, hy - hr, 5, hr * 2);
    // cañerías
    const cano = (x0, y, x1, gr, col) => { caja(g, grad(g, 0, y, 0, y + gr, '#111', col, '#0c0c0c'), x0, y, x1 - x0, gr); for (let x = x0 + 30; x < x1; x += 120) { caja(g, '#191b1c', x - 1, y - 4, 14, gr + 8); caja(g, '#8a8f8b', x + 1, y - 3, 3, gr + 6); } };
    cano(0, 112, AW, 18, '#a5633a'); cano(0, 138, AW, 11, '#5f7d6c');
    for (const x of AW > 700 ? [40, 900] : [22, 560]) { caja(g, grad(g, x, 0, x + 22, 0, '#0f0f0f', '#9c5c35', '#0d0d0d'), x, 149, 22, SUELO - 149); for (let y = 190; y < SUELO; y += 90) { caja(g, '#191b1c', x - 4, y, 30, 12); caja(g, '#8a8f8b', x - 3, y + 1, 28, 3); } }
    // cercha del techo
    caja(g, '#0f1112', 0, 0, AW, 64);
    g.strokeStyle = '#4b524f'; g.lineWidth = 5; g.beginPath(); for (let x = -20; x < AW; x += 56) { g.moveTo(x, 56); g.lineTo(x + 28, 10); g.lineTo(x + 56, 56); } g.stroke();
    caja(g, '#5b635f', 0, 4, AW, 8); caja(g, '#5b635f', 0, 52, AW, 10); caja(g, '#8b948f', 0, 52, AW, 2);
    M.luces.forEach(([x, y]) => { caja(g, '#0c0d0e', x - 36, y - 16, 72, 14); caja(g, '#ffe3a8', x - 30, y - 6, 60, 4); luz(g, x, y, 130, '255,190,100'); });
    luz(g, c, hy, 220, '255,110,30');
    for (const x of AW > 700 ? [c - 270, c + 270] : [c - 205, c + 205]) luz(g, x, SUELO - 60, 120, '60,200,110');
    vineta(g, M, .58);
    plats(M).forEach(p => {
      for (const x of [p.x + 12, p.x + p.w - 16]) { caja(g, '#14171880', x, 62, 4, p.y - 62); caja(g, '#4b524f', x + 1, 62, 1, p.y - 62); }
      caja(g, '#30363a', p.x, p.y, p.w, 15); for (let x = p.x + 5; x < p.x + p.w - 6; x += 9) caja(g, '#0d0f10', x, p.y + 5, 5, 6);
      caja(g, '#a2aaa5', p.x, p.y, p.w, 3);
      g.save(); g.beginPath(); g.rect(p.x, p.y + 12, p.w, 5); g.clip(); caja(g, '#d8a426', p.x, p.y + 12, p.w, 5); g.fillStyle = '#16150f'; for (let x = p.x - 8; x < p.x + p.w; x += 14) { g.beginPath(); g.moveTo(x, p.y + 17); g.lineTo(x + 6, p.y + 17); g.lineTo(x + 11, p.y + 12); g.lineTo(x + 5, p.y + 12); g.fill(); } g.restore();
    });
    caja(g, '#14100e', 0, SUELO, AW, AH - SUELO); caja(g, '#4a5150', 0, SUELO, AW, 16); caja(g, '#a2aaa5', 0, SUELO, AW, 3);
    for (let x = 4; x < AW; x += 12) { caja(g, '#23282a', x, SUELO + 6, 6, 3); caja(g, '#23282a', x + 6, SUELO + 11, 6, 3); }
  }

  // ---------- Observatorio ----------
  function observatorio(g, M) {
    const {AW, AH, SUELO} = M, c = AW / 2, hz = SUELO - (AW > 700 ? 120 : 130);
    caja(g, grad(g, 0, 0, 0, hz, '#070a1c', '#141a3e', '#3b2c5e', '#8a4f63'), 0, 0, AW, SUELO);
    // vía láctea y estrellas
    g.save(); g.translate(c, hz * .45); g.rotate(-.42); for (let i = 0; i < 60; i++) luz(g, (az(i, 2) - .5) * AW * 1.3, (az(3, i) - .5) * 60, 30 + az(i, 9) * 46, i % 3 ? '70,80,150' : '130,80,140'); g.restore();
    for (let i = 0; i < 230; i++) { const b = az(i, 5); caja(g, `rgba(${b > .8 ? '255,220,180' : '215,225,255'},${.35 + b * .6})`, az(i, 1) * AW, az(1, i) * hz, b > .93 ? 2.5 : 1.3, b > .93 ? 2.5 : 1.3); }
    // cordillera
    const cerro = (base, alto, col, s) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, SUELO); for (let x = 0; x <= AW; x += 24) g.lineTo(x, base - alto * (.3 + .7 * az(Math.floor(x / 24) * .37 + s, s)) * (.6 + .4 * Math.sin(x / 130 + s))); g.lineTo(AW, SUELO); g.fill(); };
    cerro(hz + 30, 92, '#2c2748', 3); cerro(hz + 62, 74, '#1d1a33', 8);
    // muros bajos y costillas de la bóveda
    piedra(g, 0, SUELO - 62, AW, SUELO, [58, 60, 84], 21); caja(g, '#c08c3f', 0, SUELO - 66, AW, 4); caja(g, '#6b4a1e', 0, SUELO - 62, AW, 2);
    for (const [f, gr] of [[.985, 26], [.7, 19], [.42, 14]]) {
      const w = AW * f / 2;
      for (const [col, e] of [['#0c0d18', gr + 6], ['#3d3f5c', gr], ['#62658a', gr * .3]]) { g.strokeStyle = col; g.lineWidth = e; g.beginPath(); g.moveTo(c - w, SUELO - 60); g.bezierCurveTo(c - w, 130, c - w * .5, 26, c, -14); g.bezierCurveTo(c + w * .5, 26, c + w, 130, c + w, SUELO - 60); g.stroke(); }
    }
    for (const y of [AW > 700 ? 150 : 190]) { g.strokeStyle = '#0c0d18'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, y + 26); g.quadraticCurveTo(c, y - 26, AW, y + 26); g.stroke(); g.strokeStyle = '#b5833a'; g.lineWidth = 5; g.stroke(); }
    // telescopio
    g.save(); g.translate(c, SUELO - 62); g.fillStyle = '#10111d'; g.beginPath(); g.moveTo(-52, 62); g.lineTo(-13, -42); g.lineTo(13, -42); g.lineTo(52, 62); g.fill(); caja(g, '#2c2e46', -8, -42, 5, 104);
    g.translate(0, -50); g.rotate(-.62); caja(g, '#0d0e19', -66, -20, 158, 40); caja(g, grad(g, 0, -17, 0, 17, '#8c6229', '#e0b060', '#553813'), -62, -16, 148, 32); caja(g, '#1a1b2b', -26, -19, 9, 38); caja(g, '#1a1b2b', 44, -19, 9, 38); caja(g, '#0d0e19', 88, -24, 12, 48); caja(g, '#9fd0ff', 98, -19, 3, 38); caja(g, '#1a1b2b', -84, -9, 24, 18); g.restore();
    g.fillStyle = '#c08c3f'; g.beginPath(); g.arc(c, SUELO - 112, 13, 0, 7); g.fill(); g.fillStyle = '#3a2810'; g.beginPath(); g.arc(c, SUELO - 112, 6, 0, 7); g.fill();
    luz(g, c, hz, 260, '120,80,150'); vineta(g, M, .5);
    plats(M).forEach(p => {
      caja(g, '#0b0c16', p.x - 2, p.y, p.w + 4, 20); piedra(g, p.x, p.y, p.x + p.w, p.y + 14, [104, 108, 148], 14); caja(g, '#0b0c16', p.x + p.w, p.y, 2, 16);
      caja(g, '#b9bfe2', p.x, p.y, p.w, 3); caja(g, '#c08c3f', p.x, p.y + 14, p.w, 4); for (let x = p.x + 10; x < p.x + p.w - 8; x += 24) { g.fillStyle = '#c08c3f'; g.beginPath(); g.moveTo(x, p.y + 18); g.lineTo(x + 8, p.y + 18); g.lineTo(x + 4, p.y + 25); g.fill(); }
    });
    caja(g, '#23253a', 0, SUELO, AW, AH - SUELO); for (let x = 0, i = 0; x < AW; x += 40, i++) { caja(g, i % 2 ? '#34375a' : '#2a2c48', x, SUELO, 40, AH - SUELO); g.fillStyle = i % 2 ? '#454a78' : '#3a3d62'; g.beginPath(); g.moveTo(x + 20, SUELO + 9); g.lineTo(x + 34, SUELO + 30); g.lineTo(x + 20, SUELO + 51); g.lineTo(x + 6, SUELO + 30); g.fill(); }
    caja(g, '#b9bfe2', 0, SUELO, AW, 3); caja(g, '#c08c3f', 0, SUELO + 3, AW, 2); caja(g, grad(g, 0, SUELO, 0, AH, 'rgba(0,0,0,0)', 'rgba(0,0,0,.6)'), 0, SUELO, AW, AH - SUELO);
  }
  const PINTA = {bastion, fundicion, observatorio};
  const pintar = (g, M) => { g.save(); PINTA[M.id](g, M); g.restore(); };

  // ---------- lo que se mueve ----------
  const ANIMA = {
    bastion(g, M, t) {
      M.luces.forEach(([x, y], i) => {
        const f = .85 + Math.sin(t * 11 + i * 2) * .1 + Math.sin(t * 23 + i) * .06;
        luz(g, x, y - 4, 58 * f, '255,150,60');
        caja(g, '#1b1511', x - 3, y + 4, 6, 20); caja(g, '#4b3c2f', x - 7, y + 1, 14, 6);
        for (const [c, w, h] of [['#d8481a', 12, 22], ['#ff9a2e', 8, 16], ['#ffe9a0', 4, 9]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w / 2, y + 1); g.quadraticCurveTo(x - w / 2, y - h * .5, x + Math.sin(t * 9 + i) * 3, y - h * f); g.quadraticCurveTo(x + w / 2, y - h * .5, x + w / 2, y + 1); g.fill(); }
      });
    },
    fundicion(g, M, t) {
      const y = M.SUELO + 16, h = M.AH - y;
      caja(g, grad(g, 0, y, 0, M.AH, '#ffb648', '#f2661c', '#8e2409'), 0, y, M.AW, h);
      for (let i = 0; i < 26; i++) { const v = (az(i, 4) * M.AW + t * (18 + az(i, 6) * 22)) % (M.AW + 60) - 60; caja(g, `rgba(255,236,170,${.35 + .3 * Math.sin(t * 2 + i)})`, v, y + 4 + az(2, i) * (h - 10), 18 + az(i, 8) * 40, 2); }
      caja(g, grad(g, 0, y, 0, y + 9, 'rgba(0,0,0,.75)', 'rgba(0,0,0,0)'), 0, y, M.AW, 9);
      for (let i = 0; i < 12; i++) { const k = (t * (.25 + az(i, 3) * .3) + az(i, 7)) % 1; caja(g, `rgba(255,170,70,${(1 - k) * .8})`, az(i, 11) * M.AW + Math.sin(t * 2 + i) * 8, M.SUELO - k * 190, 2, 2); }
      const n = M.AW > 700 ? 270 : 205;                 // tableros de control
      [-n, n].forEach((d, j) => { const x = M.AW / 2 + d - 26, yy = M.SUELO - 74; caja(g, '#0c0f10', x - 4, yy - 4, 60, 46); caja(g, '#0d3a22', x, yy, 52, 26); for (let k = 0; k < 13; k++) { const a = 4 + Math.abs(Math.sin(t * 1.6 + k * .7 + j)) * 18; caja(g, '#4ade8b', x + k * 4, yy + 25 - a, 3, a); } for (let k = 0; k < 4; k++) caja(g, (Math.floor(t * 2) + k + j) % 4 ? '#3b2a17' : '#ffb347', x + 4 + k * 12, yy + 31, 7, 5); });
    },
    observatorio(g, M, t) {
      for (let i = 0; i < 16; i++) { const a = .5 + .5 * Math.sin(t * (1 + az(i, 2) * 2) + i); caja(g, `rgba(255,255,255,${a * .9})`, az(i, 21) * M.AW, az(22, i) * M.SUELO * .4, 2, 2); }
      const k = (t % 9) / .7; if (k < 1) { const x = M.AW * (.2 + az(Math.floor(t / 9), 3) * .5) + k * 130, y = 46 + k * 40; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 34, y - 11); g.stroke(); }
      M.luces.forEach(([x, y], i) => {                  // lámparas colgantes que se mecen
        const a = Math.sin(t * .9 + i * 1.7) * .07, lx = x + Math.sin(a) * y, ly = Math.cos(a) * y;
        g.strokeStyle = '#0c0d18'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(lx, ly); g.stroke();
        luz(g, lx, ly + 8, 62, '255,200,120'); caja(g, '#8c6229', lx - 8, ly - 2, 16, 4); caja(g, '#ffe6b0', lx - 5, ly + 2, 10, 12); caja(g, '#8c6229', lx - 7, ly + 14, 14, 3);
      });
    }
  };
  function animar(g, M, t) {
    ANIMA[M.id](g, M, t);
    for (const p of M.PADS) {                           // saltadores: placa verde con anillos que suben
      caja(g, '#0d120f', p.x - 21, p.y - 3, 42, 6); caja(g, '#4ade6b', p.x - 17, p.y - 4, 34, 3);
      for (let i = 0; i < 3; i++) { const k = (t * .9 + i / 3) % 1; g.strokeStyle = `rgba(74,222,107,${(1 - k) * .6})`; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y - 4 - k * 40, 15 - k * 5, 4, 0, 0, 7); g.stroke(); }
    }
  }
  window.D9M = {LISTA, POR_ID, medidas, pintar, animar};
})();

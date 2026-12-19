/* Portada: mini pelea del anuncio del simulador (.nuevo). Dos personajes de personajes.js al azar, con nombres
   al azar de jugadores de stats.json (3+ partidas de CA) y un diálogo en broma; cuando uno cae entra otra pareja.
   Es solo adorno: los diálogos son inventados y el resultado no usa estadísticas. */
(() => {
  const cv = document.querySelector('.nuevo canvas'); if (!cv || !window.D9P) return;
  const q = cv.getContext('2d'), AN = cv.width, AL = cv.height, SUELO = AL - 2, P = D9P.W, H = D9P.H;
  const ARMAS = [{col: '#5ef08a', d: 2, t: 'rayo'}, {col: '#ff7a4d', d: 2, t: 'cohete'}, {col: '#9fd8ff', d: 1, t: 'rayo'}, {col: '#ffd23f', d: 1, t: 'rayo'}];
  const VISOR = ['#ff7a4d', '#5ef08a', '#9fd8ff', '#ffd23f', '#c08bff', '#e6ebf2'];
  const az = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.floor(Math.random() * l.length)];
  // [abre el rojo, responde el azul]: bromas livianas, sin insultos ni acusaciones de trampa (van con nombres reales)
  const CHARLA = [['¿Tú de nuevo?', 'Vengo por la revancha'], ['Hoy no fallo ni uno', 'Eso dijiste ayer'], ['Mi mamá me dio 5 minutos', 'Te sobran cuatro'],
    ['Te doy ventaja', 'Ya la estoy usando'], ['Es el lag, lo juro', 'El lag te manda saludos'], ['La última y me duermo', 'Dijiste eso hace 3 horas'],
    ['¿Ese rail era para mí?', 'Con mucho cariño'], ['Estoy calentando', '¿Desde 1999?'], ['Se me pegó una tecla', 'Siempre la misma'],
    ['¿Alguien vio mi armadura?', 'La traigo puesta'], ['Tengo un plan', '¿Correr en círculos?'], ['Mira este rocket jump', 'Mira ese techo'],
    ['Jugué sin café', 'Yo sin monitor'], ['Cuidado, vengo inspirado', 'Yo vengo almorzado'], ['¿Amigos?', 'Después de este round']];
  const GANA = ['GG, tú pagas el asado', 'Fue sin querer', 'Ni me despeiné', 'Yo solo iba pasando', '¡Clip para el Discord!', 'Anoten esa', '¿Quién sigue?', 'Mamá, ¡gané!'];
  const caja = cv.parentNode, nom = [...caja.querySelectorAll('.nv-n')], glo = caja.querySelector('.nv-d');
  let F, tiros, chispas, espera, ultimos = [], NOMBRES = [], reloj, guion, habla = null, charlas = [];
  function pareja() {
    const ids = D9P.LISTA.map(p => p.id).filter(id => !ultimos.includes(id)), a = uno(ids), b = uno(ids.filter(x => x !== a));
    ultimos = [a, b];
    F = [a, b].map((id, i) => ({id, lado: i ? 'b' : 'r', visor: uno(VISOR), x: i ? AN + 4 : -P - 4, y: 0, vy: 0, meta: i ? AN - 50 : 34, paso: 0, hp: 9, cd: az(.9, 1.5), golpe: 0, salto: az(.6, 2)}));
    tiros = []; chispas = []; espera = 0; reloj = 0; habla = null; glo.hidden = true;
    const usados = nom.map(e => e.textContent), libres = NOMBRES.filter(x => !usados.includes(x)), n1 = uno(libres), n2 = uno(libres.filter(x => x !== n1));
    nom.forEach((e, i) => { e.textContent = (i ? n2 : n1) || ''; e.hidden = !e.textContent; e.style.opacity = 1; });
    if (!charlas.length) charlas = CHARLA.slice().sort(() => Math.random() - .5);   // no repite hasta usarlas todas
    const [x, y] = charlas.pop(); guion = [[.8, 0, x], [3.2, 1, y]];
  }
  function decir(i, txt, dura) { habla = {i, t: dura}; glo.textContent = txt; glo.className = 'nv-d ' + (i ? 'b' : 'r'); glo.hidden = false; }
  function rotulos() {               // nombres y globo siguen a cada personaje sin salirse de la caja
    const k = cv.clientWidth / AN, ancho = cv.clientWidth;
    const pon = (e, cx, y, min, max) => { const w = e.offsetWidth; e.style.transform = `translate(${Math.round(Math.max(min, Math.min(max - w, cx - w / 2)))}px,${Math.round(y - e.offsetHeight)}px)`; };
    F.forEach((f, i) => { if (!nom[i].hidden) pon(nom[i], (f.x + P / 2) * k, (SUELO - H - 1 - f.y) * k, i ? ancho / 2 + 2 : 4, i ? ancho - 4 : ancho / 2 - 2); });
    if (habla) pon(glo, (F[habla.i].x + P / 2) * k, 29, 5, ancho - 5);
  }
  const centro = f => [f.x + P / 2, SUELO - H / 2 - f.y];
  function golpe(a, d, col) {
    if (a.hp <= 0) return;
    a.hp -= d; a.golpe = .12;
    const [x, y] = centro(a), n = a.hp <= 0 ? 22 : 4;
    for (let i = 0; i < n; i++) chispas.push({x, y, vx: az(-40, 40), vy: az(-55, 10), t: az(.25, .7), col: a.hp <= 0 && i % 2 ? (a.lado === 'r' ? '#ff5a4a' : '#4ea1ff') : col});
    if (a.hp <= 0) { const g = F.indexOf(a) ? 0 : 1; espera = 3; guion = []; nom[1 - g].style.opacity = .35; decir(g, uno(GANA), 2.7); }
  }
  function paso(dt) {
    if (espera > 0 && (espera -= dt) <= 0) return pareja();
    reloj += dt;
    if (habla && (habla.t -= dt) <= 0) { habla = null; glo.hidden = true; }
    if (guion.length && reloj >= guion[0][0]) { const [, i, txt] = guion.shift(); decir(i, txt, 2.3); }
    F.forEach((f, i) => {
      const r = F[1 - i]; if (f.hp <= 0) return;
      f.golpe = Math.max(0, f.golpe - dt);
      const dx = f.meta - f.x;
      if (Math.abs(dx) > 1) { f.x += Math.sign(dx) * Math.min(Math.abs(dx), 34 * dt); f.paso += dt * 8; }
      else { f.paso = 0; f.meta = i ? az(AN * .56, AN - P - 4) : az(4, AN * .44 - P); }
      if (f.y > 0 || f.vy > 0) { f.y = Math.max(0, f.y + f.vy * dt); f.vy -= 190 * dt; if (!f.y) f.vy = 0; }
      else if ((f.salto -= dt) <= 0) { f.vy = r.hp > 0 ? 48 : 58; f.salto = r.hp > 0 ? az(.8, 2.4) : .35; }
      if (r.hp > 0 && f.x > 0 && f.x < AN - P && (f.cd -= dt) <= 0) {
        const A = uno(ARMAS), [x, y] = centro(f), [rx, ry] = centro(r), da = Math.random() < .55, dir = i ? -1 : 1;
        f.cd = az(.45, 1);
        const fy = da ? ry : ry + az(-9, 7);
        if (A.t === 'cohete') tiros.push({t: 'cohete', x: x + dir * 9, y, vx: dir * 105, vy: (fy - y) / Math.max(.1, Math.abs(rx - x) / 105), a: r, da, col: A.col, d: A.d});
        else { tiros.push({t: 'rayo', x: x + dir * 9, y, x2: da ? rx : (i ? 0 : AN), y2: fy, vida: .12, col: A.col}); if (da) golpe(r, A.d, A.col); }
      }
    });
    tiros = tiros.filter(s => {
      if (s.t === 'rayo') return (s.vida -= dt) > 0;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const [ax, ay] = centro(s.a);
      if (s.a.hp > 0 && Math.abs(s.x - ax) < 6 && Math.abs(s.y - ay) < 11) { golpe(s.a, s.d, s.col); return false; }
      return s.x > -4 && s.x < AN + 4;
    });
    chispas = chispas.filter(c => { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 130 * dt; return (c.t -= dt) > 0; });
  }
  function dibujar() {
    q.clearRect(0, 0, AN, AL);
    q.globalAlpha = .3; q.fillStyle = '#4ade6b'; q.fillRect(0, SUELO + 1, AN, 1);
    for (const f of F) if (f.hp > 0) {
      q.globalAlpha = f.golpe > 0 ? .55 : 1;
      D9P.dibujar(q, f.id, f.lado, f.visor, Math.round(f.x), Math.round(SUELO - H - f.y), 1, f.paso && !f.y ? 1 + Math.floor(f.paso) % 2 : 0, f.lado === 'r' ? 1 : -1);
    }
    q.globalAlpha = 1;
    for (const s of tiros) {
      q.fillStyle = q.strokeStyle = s.col;
      if (s.t === 'cohete') { q.fillRect(Math.round(s.x) - 2, Math.round(s.y) - 1, 4, 2); }
      else { q.lineWidth = 1; q.beginPath(); q.moveTo(s.x, s.y); q.lineTo(s.x2, s.y2); q.stroke(); }
    }
    for (const c of chispas) { q.globalAlpha = Math.min(1, c.t * 3); q.fillStyle = c.col; q.fillRect(Math.round(c.x), Math.round(c.y), 1, 1); }
    q.globalAlpha = 1;
  }
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;      // sin animación si la persona pidió menos movimiento
  const posar = () => { pareja(); if (quieto) { F.forEach(f => f.x = f.meta); decir(0, guion[0][2], 1); dibujar(); rotulos(); } };
  posar();
  fetch('stats.json').then(r => r.json()).then(d => {
    NOMBRES = (d.players || []).filter(p => p.modes?.ca?.matches >= 3).map(p => String(p.name).replace(/\^[0-9]/g, '').trim()).filter(Boolean);
    if (NOMBRES.length > 3) posar();
  }).catch(() => {});                                // sin nombres pelean igual
  if (quieto) return;
  let raf = 0, antes = 0;
  const bucle = t => { const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t; paso(dt); dibujar(); rotulos(); raf = requestAnimationFrame(bucle); };
  new IntersectionObserver(([e]) => {                // solo se anima mientras se ve
    cancelAnimationFrame(raf); if (e.isIntersecting) { antes = performance.now(); raf = requestAnimationFrame(bucle); }
  }).observe(cv);
})();

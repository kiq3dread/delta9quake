// Simulador Δ9™ · Jugar online: navegador de servidores y partidas de Clan Arena (hasta 4v4) contra gente de verdad.
// Va dentro de /jugar (api/_beta/jugar.html) y usa su motor: mapa, choques, armas, dibujos y sonidos. Solo cambia de dónde salen los demás:
// en vez del rival simulado, cada jugador manda dónde está y a quién le pegó, y el servidor del PC del clan (servidor_online.py)
// lleva la energía, los rounds y el marcador. El servidor se encuentra en /api/servers?online=1 (la dirección del túnel)
// y quién eres lo dice una ficha de un solo uso de /api/steam/me?online=1.
'use strict';
(() => {
  const EQS = ['rojo', 'azul'], NOM_EQ = {rojo: 'Rojo', azul: 'Azul'}, ATRAS = 100;
  // 1v1 rotativo (como Rocket Arena 3): pelean los dos de 'rojo' y 'azul', el resto espera en la cola (eq 'cola'); a los 5 minutos gana quien ganó más rounds
  const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`, nomJ = (R, id) => (R.jug.get(id) || {}).n || '?';
  const delEquipo = (R, q) => [...R.jug.values()].find(b => b.eq === q),      // ojo: no llamarla «lado», que tapa a lado(o) de jugar.html (de qué lado suena una voz)
    puesto = R => (R.cola || []).indexOf(R.yo) + 1;      // los demás se dibujan 100 ms atrás, entre dos estados recibidos
  let BASE = null, SALAS = [], SEL = null, PING = {}, buscando = null;
  const caja = $('#srv'), ahoraMs = () => performance.now();
  const cuerpoDe = n => Object.assign(cuerpo([0, 0, -1e5]), {vida: 0, armor: 0, arma: 'rl', giro: 0, sube: 0, flash: 0, paso: 0, lgT: 0, golpe: 0, pum: 0, cd: 0, buf: [], ...n});
  const deStats = sh => D && (D.players || []).find(p => p.sh === sh) || null;
  const mapaDe = id => MAPAS.find(m => m.id === id);
  const nomMapa = id => (mapaDe(id) || {}).nombre || id;
  const ping = ms => ms == null ? '…' : `<span class="pg ${ms < 80 ? 'b' : ms < 160 ? 'm' : 'x'}">${ms}</span>`;

  // ===================== navegador de servidores =====================
  // Primero la conexión directa al PC (No-IP con certificado de Let's Encrypt: menos ping y dirección fija). Si no responde, el túnel de Cloudflare.
  const DIRECTA = 'https://delta9.servebeer.com:27970';
  async function buscar() {                       // dónde está el servidor (la dirección del túnel cambia cuando se reinicia el PC)
    if (buscando) return buscando;
    return buscando = (async () => {
      try { const c = new AbortController(), t = setTimeout(() => c.abort(), 2500), r = await fetch(DIRECTA + '/salas', {cache: 'no-store', signal: c.signal}); clearTimeout(t); if (r.ok) { BASE = DIRECTA; buscando = null; return BASE; } } catch { /* sin conexión directa: el túnel */ }
      try { const r = await fetch('/api/servers?online=1', {cache: 'no-store'}); const j = r.ok ? await r.json() : {}; BASE = j.url || null; } catch { BASE = null; }
      buscando = null; return BASE;
    })();
  }
  async function salas() {
    if (!caja || $('#menu').hidden) return;
    if (!BASE) await buscar();
    if (!BASE) return pinta('El servidor del clan está apagado. Prueba más rato.');
    try {
      const u = BASE + '/salas', t0 = ahoraMs(), r = await fetch(u, {cache: 'no-store'}); if (!r.ok) throw 0;
      // el ping es la ida y vuelta de la consulta, sin contar abrir la conexión ni el cifrado (el servidor manda Timing-Allow-Origin)
      const j = await r.json(), e = performance.getEntriesByName(u).filter(x => x.startTime >= t0 - 1 && x.requestStart > 0).pop(), ms = Math.round(e ? e.responseStart - e.requestStart : ahoraMs() - t0); SALAS = j.salas || [];
      for (const s of SALAS) PING[s.id] = PING[s.id] == null ? ms : Math.min(PING[s.id], ms);
      if (!SEL || !SALAS.some(s => s.id === SEL)) SEL = (SALAS.find(s => s.jug.length && s.jug.length < s.max) || SALAS[0] || {}).id;
      pinta();
    } catch { BASE = null; pinta('No se pudo conectar con el servidor del clan. Prueba más rato.'); }
  }
  const FASE = {espera: 'Esperando jugadores', previa: 'Por empezar', cuenta: 'Jugando', pelea: 'Jugando', fin: 'Jugando', final: 'Terminando'};
  function pinta(error) {
    const l = $('#srv-l'), d = $('#srv-d');
    if (error) { l.innerHTML = `<p class="jn">${esc(error)}</p>`; d.innerHTML = ''; return; }
    l.innerHTML = `<table><tr><th>Servidor</th><th class="o">Modo</th><th>Mapa</th><th class="n"><span class="lg">Jugadores</span><span class="ct">Jug.</span></th><th class="n">Ping</th></tr>${SALAS.map(s => `<tr data-s="${esc(s.id)}" tabindex="0" aria-selected="${s.id === SEL}"><td><b>${esc(s.nombre)}</b></td><td class="o">${s.rota ? 'RA3 1v1' : esc(s.modo) + (s.max <= 2 ? ' 1v1' : ' 4v4')}</td><td>${esc(nomMapa(s.mapa))}</td><td class="n">${s.jug.length}/${s.max}</td><td class="n">${ping(PING[s.id])}</td></tr>`).join('')}</table>`;
    const s = SALAS.find(x => x.id === SEL); if (!s) { d.innerHTML = ''; return; }
    const eq = q => s.jug.filter(j => j.eq === q).map(j => `<li>${esc(j.n)}${s.rota ? ` <small>${j.rw || 0} ganados</small>` : ''}</li>`).join('') || '<li class="v">—</li>', lleno = s.jug.length >= s.max;
    const cola = () => (s.cola || []).map(i => s.jug.find(j => j.id === i)).filter(Boolean).map((j, i) => `<li>${i + 1}. ${esc(j.n)}</li>`).join('') || '<li class="v">nadie</li>';
    d.innerHTML = `<div class="sd-m"><img alt="" width="160" height="100" data-m="${esc(s.mapa)}"><div><b>${esc(nomMapa(s.mapa))}</b><small>${FASE[s.fase] || ''}${s.rota ? `${s.ronda && s.fase !== 'espera' ? ` · round ${s.ronda} · quedan ${mmss(s.reloj)}` : ''} · 1v1 rotativo: el que pierde va a la cola; en ${Math.round(s.rota / 60)} minutos gana quien gane más rounds` : `${s.ronda && s.fase !== 'espera' ? ` · round ${s.ronda} · ${s.sc.rojo}–${s.sc.azul}` : ''} · gana el equipo que llega a ${s.meta}`}</small></div></div>
      ${s.rota ? `<div class="sd-e"><div class="rojo"><h3>Peleando</h3><ul>${eq('rojo')}${eq('azul')}</ul></div><div class="azul"><h3>En la cola</h3><ul>${cola()}</ul></div></div>` : `<div class="sd-e"><div class="rojo"><h3>Rojo</h3><ul>${eq('rojo')}</ul></div><div class="azul"><h3>Azul</h3><ul>${eq('azul')}</ul></div></div>`}
      <button id="srv-e" ${lleno || !mapaDe(s.mapa) ? 'disabled' : ''}>${lleno ? 'Lleno' : !mapaDe(s.mapa) ? 'Mapa sin 3D' : 'Entrar'}</button>`;
    const i = d.querySelector('img'); if (i) D9L.foto(i, s.mapa);
  }
  if (caja) {
    caja.addEventListener('click', e => {
      const f = e.target.closest('tr[data-s]'); if (f) { SEL = f.dataset.s; pinta(); return; }
      if (e.target.id === 'srv-r') { PING = {}; salas(); }
      if (e.target.id === 'srv-e') entrar(SEL);
    });
    caja.addEventListener('dblclick', e => { const f = e.target.closest('tr[data-s]'); if (f) entrar(f.dataset.s); });
    caja.addEventListener('keydown', e => { const f = e.target.closest('tr[data-s]'); if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); SEL = f.dataset.s; if (e.key === 'Enter') entrar(SEL); else pinta(); } });
    setInterval(() => { if (!J) salas(); }, 8000);
    const espera = setInterval(() => { if (MAPAS.length) { clearInterval(espera); salas(); } }, 200);
  }

  // ===================== conexión =====================
  async function entrar(id) {
    const b = $('#srv-e'); if (b) { b.disabled = true; b.textContent = 'Conectando…'; }
    const falla = x => { if (b) { b.disabled = false; b.textContent = 'Entrar'; } alert(x); };
    if (!BASE) return falla('El servidor del clan está apagado.');
    let f;
    try { const r = await fetch('/api/steam/me?online=1', {credentials: 'same-origin', cache: 'no-store'}); f = r.ok && (await r.json()).ficha; } catch { /* sin ficha */ }
    if (!f) return falla('Para jugar online hay que iniciar sesión con Steam.');
    let ws; try { ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws'); } catch { return falla('No se pudo conectar con el servidor.'); }
    const R = {ws, sala: null, yo: 0, jug: new Map(), feed: [], chat: [], fase: 'espera', sc: {rojo: 0, azul: 0}, meta: 7, envio: 0, pingT: 0, ms: null, sigue: 0, cargando: false, abierto: false};
    ws.onopen = () => ws.send(JSON.stringify({t: 'hola', f}));
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } recibe(R, m, id).catch(err => console.warn(err)); };
    ws.onclose = () => { if (J && J.red === R) { salir(); alert('Se cortó la conexión con el servidor.'); } else if (!R.abierto) falla('No se pudo conectar con el servidor del clan.'); };
  }
  const manda = (R, o) => { if (R.ws.readyState === 1) R.ws.send(JSON.stringify(o)); };

  async function recibe(R, m, id) {
    const t = m.t;
    if (t === 'ok') { R.abierto = true; R.yo = m.id; manda(R, {t: 'entrar', s: id}); return; }
    if (t === 'error') { if (J && J.red === R) aviso(R, m.x); else { R.ws.close(); alert(m.x); const b = $('#srv-e'); if (b) { b.disabled = false; b.textContent = 'Entrar'; } } return; }
    if (t === 'bienvenida') { R.sala = m.sala; R.meta = m.sala.meta; R.sc = m.sc; R.rota = m.rota || 0; R.reloj = m.reloj; R.cola = m.cola || []; R.mapa = m.mapa; lista(R, m.jug); await empiezaRed(R, m); if (m.voto) votacion(R, m.voto); return; }
    if (!J || J.red !== R) return;
    if (t === 's') return estados(R, m);
    if (t === 'lista') { if (m.cola) R.cola = m.cola; return lista(R, m.jug); }
    if (t === 'p') { R.ms = Math.round(ahoraMs() - m.c); return; }
    if (t === 'tiro') return tiroDe(R, m);
    if (t === 'boom') return boomDe(R, m);
    if (t === 'dmg') return daño(R, m);
    if (t === 'muere') return muere(R, m);
    if (t === 'chat') { R.chat.push({n: m.n, eq: m.eq, x: m.x, t: 0}); D9S.fx('medalla', {vol: .25, rate: 1.6}); return; }
    if (t === 'aviso') return aviso(R, m.x);
    if (t === 'ronda') return ronda(R, m);
    if (t === 'pelea') { J.fase = R.fase = 'pelea'; J.t = 0; R.solo = false; J.msg = {txt: 'FIGHT!', t: .8, col: '#ff5a4a', tam: 1.3}; D9S.locutor('FIGHT', true); D9S.fx('round'); return; }
    if (t === 'finRonda') {
      J.fase = R.fase = 'fin'; R.sc = m.sc;
      if (R.rota) {
        const antes = punta(R); if (m.rw) for (const [id, n] of Object.entries(m.rw)) { const b = R.jug.get(+id); if (b) b.rw = n; }
        const ahora = punta(R), dice = ahora === antes ? null : ahora === 'va' ? 'LEAD' : ahora === 'iguales' ? 'TIED' : 'LOSTLEAD';      // la punta de los rounds ganados, como en el duelo
        setTimeout(() => { if (J && J.red === R) { if (dice) D9S.medalla(dice); if (m.entra && m.entra !== m.sale) D9S.medalla('CHALLENGER'); } }, 400);
        marcador(R); const yo = m.gj === R.yo, fuera = m.sale === R.yo;
        J.msg = {txt: m.gj ? (yo ? 'GANASTE EL ROUND' : `${nomJ(R, m.gj).toUpperCase()} GANA EL ROUND`) : 'EMPATE', sub: m.sale ? (fuera ? `Vas a la cola · entra ${nomJ(R, m.entra)}` : m.entra === R.yo ? `${nomJ(R, m.sale)} va a la cola · ¡te toca!` : `${nomJ(R, m.sale)} va a la cola · entra ${nomJ(R, m.entra)}`) : '', t: 2.6, col: !m.gj ? '#ffb020' : yo ? '#5ef08a' : fuera ? '#ff5a4a' : '#ffb020'};
        return;
      }
      marcador(R); const mio = m.gana && m.gana === eqYo(R);
      J.msg = {txt: m.gana ? `${NOM_EQ[m.gana].toUpperCase()} GANA EL ROUND` : 'EMPATE', sub: `${m.sc.rojo} – ${m.sc.azul}`, t: 2.6, col: !m.gana ? '#ffb020' : mio ? '#5ef08a' : '#ff5a4a'};
      const punto = m.gana && Math.max(m.sc.rojo, m.sc.azul) === R.meta - 1;      // a un round de ganar el partido
      if (m.gana) setTimeout(() => { if (J && J.red === R) { D9S.locutor(m.gana === 'rojo' ? 'RED' : 'BLUE'); if (punto) D9S.medalla('MATCHPOINT'); } }, 400); return;
    }
    if (t === 'final') return final(R, m);
    if (t === 'mapa') { R.mapa = m.m; return cambiaMapa(R, m.m); }
    if (t === 'voto') return votacion(R, m);
    if (t === 'votoFin') { R.voto = null; pintaVoto(R); aviso(R, m.ok ? `Votación aprobada (${m.si}–${m.no}): se cambia a ${nomMapa(m.m)}` : `Votación rechazada (${m.si}–${m.no}): se sigue en este mapa`); D9S.fx('medalla', {vol: .3, rate: m.ok ? 1.2 : .8}); D9S.medalla(m.ok ? 'VOTEYES' : 'VOTENO'); return; }
    if (t === 'espera' || t === 'previa') {
      J.fase = R.fase = t; R.vivo = !(R.rota && eqYo(R) === 'cola'); if (m.sc) R.sc = m.sc; marcador(R); if (t === 'previa') { R.previa = ahoraMs() + m.queda * 1000; D9S.fx('round'); D9S.medalla('PREPARE'); }
      const yo = J.yo; if (yo.vida <= 0 && R.vivo) { yo.vida = VIDA; yo.armor = ARMOR; spawnLibre(); } return;
    }
  }
  const eqYo = R => (R.jug.get(R.yo) || {}).eq;
  // en el 1v1 rotativo: 'va' (vas solo arriba en rounds ganados), 'iguales' (empatado arriba) o 'atras'
  const punta = R => { const yo = (R.jug.get(R.yo) || {}).rw || 0, otros = Math.max(0, ...[...R.jug.values()].filter(b => b.id !== R.yo).map(b => b.rw || 0)); return yo > otros ? 'va' : yo && yo === otros ? 'iguales' : 'atras'; };
  // ===================== votación de mapa (F1 sí, F2 no) =====================
  // Se pide desde el menú (Esc) con «Votar mapa». El servidor la cuenta; aquí solo se muestra y se manda el voto.
  const vj = document.createElement('div'); vj.id = 'votoj'; vj.hidden = true; vj.setAttribute('role', 'status'); $('#juego').append(vj);
  const vcss = document.createElement('style'); vcss.textContent = `#votoj{position:absolute;left:12px;top:112px;z-index:4;width:min(300px,calc(100vw - 24px));padding:9px 11px 10px;background:rgba(8,10,15,.86);border:1px solid #3a3320;border-left:3px solid #ffb020;border-radius:10px;color:#ecebe7;font:600 .84rem/1.35 Inter,system-ui,sans-serif}
    #votoj .vt{display:flex;justify-content:space-between;gap:8px;font:800 .7rem/1 monospace;letter-spacing:.08em;color:#ffb020} #votoj .vm{margin:5px 0 7px;font-size:.95rem} #votoj .vm b{color:#fff} #votoj small{display:block;color:#9aa2ad;font-weight:500}
    #votoj .vb{display:grid;grid-template-columns:1fr 1fr;gap:6px} #votoj button{padding:.42rem .3rem;border-radius:8px;border:1px solid #333b4d;background:#1a1f2b;color:#ecebe7;font:700 .82rem/1 Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
    #votoj button[data-v=si]{border-color:#2f7a48} #votoj button[data-v=no]{border-color:#8a3a33} #votoj button:disabled{opacity:.45;cursor:default} #votoj button.mio{opacity:1;background:#262c3a;outline:2px solid #ffb020}
    #votoj kbd{font:700 .72rem monospace;color:#ffb020;margin-right:4px} @media (max-height:480px){#votoj{top:96px;padding:6px 9px 7px;font-size:.76rem} #votoj .vm{margin:3px 0 5px}}`; document.head.append(vcss);
  function votacion(R, m) { if (!R.voto || R.voto.m !== m.m) D9S.medalla('VOTE'); const antes = R.voto && R.voto.m === m.m ? R.voto.mio : undefined; R.voto = {...m, mio: antes != null ? antes : m.quien === R.yo || undefined, hasta: ahoraMs() + m.queda * 1000}; pintaVoto(R); }
  function pintaVoto(R) {
    const v = R.voto; vj.hidden = !v; if (!v) return;
    const ya = (v.ya || []).includes(R.yo), mio = v.mio, seg = Math.max(0, Math.ceil((v.hasta - ahoraMs()) / 1000));
    vj.innerHTML = `<div class="vt"><span>VOTACIÓN DE MAPA</span><span>${seg} s</span></div><div class="vm">Cambiar a <b>${esc(nomMapa(v.m))}</b><small>La pidió ${esc(v.de)} · ${v.si + v.no} de ${v.n} votaron</small></div>
      <div class="vb"><button type="button" data-v="si"${ya ? ' disabled' : ''}${mio === true ? ' class="mio"' : ''}><kbd>F1</kbd>Sí · ${v.si}</button><button type="button" data-v="no"${ya ? ' disabled' : ''}${mio === false ? ' class="mio"' : ''}><kbd>F2</kbd>No · ${v.no}</button></div>`;
    vj.dataset.s = seg;
  }
  function votar(si) { const R = J && J.red, v = R && R.voto; if (!v || (v.ya || []).includes(R.yo)) return; v.mio = si; v.ya = [...(v.ya || []), R.yo]; v[si ? 'si' : 'no']++; manda(R, {t: 'voto', si}); pintaVoto(R); D9S.fx('medalla', {vol: .2, rate: 1.5}); }
  vj.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) votar(b.dataset.v === 'si'); });
  addEventListener('keydown', e => {
    if (!J || !J.red || (e.code !== 'F1' && e.code !== 'F2')) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && cj.hidden) votar(e.code === 'F1');      // F1 del navegador (ayuda) queda bloqueado mientras se juega online
  }, true);
  function pedirMapa() {
    const R = J && J.red; if (!R) return;
    D9L.elegir({aqui: true, mapas: MAPAS.filter(x => x.id !== R.mapa), actual: R.mapa, elige: id => { manda(R, {t: 'votar', m: id}); if (!TACTIL) tomar(); }});
  }
  function aviso(R, x) { R.chat.push({x, t: 0, aviso: true}); }
  function lista(R, l) {
    const ya = new Set();
    for (const p of l) {
      ya.add(p.id); const st = deStats(p.sh), pj = personaje(st || {id: 0, sh: p.sh});
      let b = R.jug.get(p.id); if (!b) { b = cuerpoDe({id: p.id}); R.jug.set(p.id, b); }
      Object.assign(b, {n: p.n, sh: p.sh, eq: p.eq, k: p.k, m: p.m, dmg: p.dmg, ping: p.ping, rw: p.rw || 0, rl: p.rl || 0, pj, nv: D9NV.de(st ? st.id : null), eqR: p.eq === 'rojo' ? 'r' : 'a'});
    }
    for (const k of [...R.jug.keys()]) if (!ya.has(k)) R.jug.delete(k);
    if (J && J.red === R) { J.yo.pj = (R.jug.get(R.yo) || {}).pj; D9S.voces([...R.jug.values()].map(b => D9S.vozDe(b.pj, VOZ_PJ[b.sh]))); marcador(R); }
  }
  function marcador(R) {                          // el de arriba: rojo a la izquierda, azul a la derecha, con cuántos quedan vivos
    const vivos = q => [...R.jug.values()].filter(b => b.eq === q && (b.id === R.yo ? J.yo.vida > 0 && R.vivo !== false : b.vida > 0)).length, n = q => [...R.jug.values()].filter(b => b.eq === q).length;
    if (R.rota) {                                 // 1v1 rotativo: arriba los dos que pelean, con sus rounds ganados
      const f = {rojo: delEquipo(R, 'rojo'), azul: delEquipo(R, 'azul')};
      J.sc = {yo: f.rojo ? f.rojo.rw : 0, el: f.azul ? f.azul.rw : 0};
      J.lados = EQS.map((q, i) => ({q: i ? 'el' : 'yo', eq: q, nombre: f[q] ? f[q].n : 'Esperando', corto: f[q] ? f[q].n + (f[q].id === R.yo ? ' · tú' : '') : 'Esperando rival', d: {v: null},
        sub: f[q] ? `${f[q].rw} ganados · ${f[q].rl} perdidos` : (R.cola || []).length ? 'entra el siguiente' : 'falta un jugador'}));
      return;
    }
    J.sc = {yo: R.sc.rojo, el: R.sc.azul};
    J.lados = EQS.map((q, i) => ({q: i ? 'el' : 'yo', eq: q, nombre: NOM_EQ[q], corto: NOM_EQ[q] + (eqYo(R) === q ? ' · tú' : ''), d: {v: null},
      sub: R.fase === 'pelea' || R.fase === 'cuenta' ? `${vivos(q)} de ${n(q)} vivos` : `${n(q)} jugador${n(q) === 1 ? '' : 'es'}`}));
  }

  // ===================== entrar al mapa =====================
  async function empiezaRed(R, m) {
    const mp = mapaDe(m.mapa); if (!mp) { R.ws.close(); alert('Este navegador no tiene el mapa ' + m.mapa); return; }
    D9S.empezar(CANCION = D9S.cual(CANCION));
    try {
      J = Object.assign(await montar({id: 0, nombre: '', tipo: null, punt: {}, real: []}, mp), {red: R, meta: m.sala.meta, graba: null});
    } catch (err) { console.warn(err); R.ws.close(); alert('No se pudo cargar ese mapa en 3D.'); const b = $('#srv-e'); if (b) { b.disabled = false; b.textContent = 'Entrar'; } return; }
    J.el = cuerpoDe({}); J.yo = Object.assign(cuerpo([0, 0, 0]), {vida: VIDA, armor: ARMOR, arma: 'rl', cd: 0, giro: 0, sube: 0, golpe: 0, tele: 0, lgT: 0, pj: (R.jug.get(R.yo) || {}).pj});
    J.fase = R.fase = m.fase === 'cuenta' || m.fase === 'pelea' || m.fase === 'fin' || m.fase === 'final' ? m.fase : m.fase;
    R.vivo = m.fase === 'espera' || m.fase === 'previa'; J.n = m.n; J.t = m.fase === 'pelea' ? T_MAX - m.queda : 0;
    if (m.fase === 'previa') R.previa = ahoraMs() + m.queda * 1000;
    spawnLibre(); if (!R.vivo) J.yo.vida = 0;
    marcador(R); J.msg = {txt: m.sala.nombre.toUpperCase(), sub: R.rota ? `${mp.nombre} · 1v1 rotativo · en ${Math.round(R.rota / 60)} minutos gana quien gane más rounds` : `${mp.nombre} · Clan Arena · gana el equipo que llega a ${m.sala.meta}`, t: 3, col: '#ffb020'};
    D9S.voces([...R.jug.values()].map(b => D9S.vozDe(b.pj, VOZ_PJ[b.sh])));
    $('#menu').hidden = true; $('#juego').hidden = false; $('#juego').classList.add('activo'); $('#tactil').hidden = !TACTIL; ponBotones();
    Object.assign(CAL, {k: 1, l: [], antes: 0, malas: 0, listo: false}); medir();
    if (TACTIL) { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch { /* el navegador no deja */ } medir(); }
    if (!TACTIL) J.pausa = true, capa(`<h2>${esc(m.sala.nombre)}</h2><p>${R.rota ? (eqYo(R) === 'cola' ? `Estás en la cola: <b>${puesto(R)}º</b>. Mientras esperas miras la pelea; el que pierde el round sale y entra el siguiente.` : 'Te toca pelear: si pierdes el round, vas a la cola.') + ` En ${Math.round(R.rota / 60)} minutos gana quien gane más rounds.` : `Estás en el equipo <b style="color:${COL_EQ[eqYo(R)]}">${NOM_EQ[eqYo(R)] || ''}</b>.`} Haz clic para tomar el mouse. <b>Esc</b> lo suelta (la partida sigue). <b>T</b> escribe en el chat, <b>Tab</b> muestra la tabla. Para cambiar de mapa: <b>Esc</b> → «Votar mapa»; los demás votan con <b>F1</b> (sí) o <b>F2</b> (no).</p><div class="bts"><button class="si" data-a="seguir">Jugar</button><button data-a="salir">Salir</button></div><div id="ops"></div>`), opciones();
    ultimo = ahoraMs(); requestAnimationFrame(bucle);
    const b = $('#srv-e'); if (b) { b.disabled = false; b.textContent = 'Entrar'; }
  }
  async function cambiaMapa(R, id) {
    const mp = mapaDe(id); if (!mp || R.cargando) return; R.cargando = true;
    J.msg = {txt: 'CAMBIANDO DE MAPA', sub: mp.nombre, t: 3, col: '#ffb020'};
    try { const n = await montar(J.p, mp); if (J && J.red === R) { for (const k of ['e', 'nav', 'col', 'm', 'real']) J[k] = n[k]; J.cohetes = []; J.efectos = []; J.parts = []; J.marcas = []; J.fondo = undefined; R.sc = {rojo: 0, azul: 0}; for (const b of R.jug.values()) b.buf = []; R.vivo = true; J.yo.vida = VIDA; J.yo.armor = ARMOR; spawnLibre(); J.fase = R.fase = 'espera'; marcador(R); capa(''); if (!TACTIL) tomar(); } }
    catch (err) { console.warn(err); salir(); alert('No se pudo cargar el mapa ' + mp.nombre); }
    R.cargando = false;
  }
  // dónde aparece cada uno: todos calculan con la misma semilla los mismos dos lugares lejanos (uno por equipo) y cada uno toma su puesto cerca del suyo
  function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bases(semilla) {
    const nav = J.nav, P = nav.P, r = azar(semilla), al = l => l[Math.floor(r() * l.length)];
    const firme = nav.firme || (nav.firme = nav.buena.filter(i => J.e.golpe([P[i][0], P[i][1], P[i][2] + 40], [P[i][0], P[i][1], P[i][2] - 30]))), donde = firme.length > 50 ? firme : nav.buena; let m = null;
    for (let i = 0; i < 220; i++) { const a = al(donde), b = al(donde), d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), v = Math.abs(d - 1100) / 1100 + r() * .2; if (!m || v < m[2]) m = [a, b, v]; }
    return {donde, a: P[m[0]], b: P[m[1]]};
  }
  // lugares de partida de un round (2026-12-22): uno distinto para cada jugador, al azar y lo más separados posible entre sí,
  // sin lado por equipo (rojos y azules quedan mezclados por el mapa). Con la misma semilla todos calculan la misma lista.
  function puestos(semilla, n) {
    const P = J.nav.P, r = azar(semilla ^ 0x5bd1e995), donde = bases(semilla).donde, al = () => donde[Math.floor(r() * donde.length)], L = [al()];
    while (L.length < n) {
      let m = null;
      for (let i = 0; i < 160; i++) { const c = al(), d = Math.min(...L.map(q => Math.hypot(P[c][0] - P[q][0], P[c][1] - P[q][1]) + Math.abs(P[c][2] - P[q][2]))) * (.8 + r() * .4); if (!m || d > m[1]) m = [c, d]; }
      L.push(m[0]);
    }
    return L.map(i => P[i]);
  }
  function ponEn(p, mira) { const yo = J.yo; Object.assign(yo, cuerpo(p), {vida: VIDA, armor: ARMOR, arma: 'rl', cd: 0, giro: Math.atan2(mira[1] - p[1], mira[0] - p[0]), sube: 0, golpe: 0, tele: 0, lgT: 0, agachado: false, ag: 0}); J.cohetes = J.cohetes.filter(c => c.de !== yo); }
  function spawnLibre() { const B = bases(Math.random() * 1e9), q = B.a.slice(); ponEn(q, B.b); }
  function ronda(R, m) {
    const B = bases(m.semilla), mi = m.lados[R.yo], P = J.nav.P;
    R.sc = m.sc; J.n = m.n; J.fase = R.fase = 'cuenta'; J.cuenta = {q: 3, t: 0}; J.t = 0; J.efectos = []; J.numeros = []; J.marcas = []; J.parts = []; J.cohetes = [];
    for (const b of R.jug.values()) { b.vida = m.lados[b.id] ? VIDA : 0; b.baila = 0; }
    if (mi) {
      const ids = Object.keys(m.lados).map(Number).sort((a, b) => a - b), r = azar(m.semilla ^ 0x2545f491);
      for (let i = ids.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [ids[i], ids[k]] = [ids[k], ids[i]]; }      // a quién le toca cada lugar
      const L = puestos(m.semilla, ids.length), p = L[ids.indexOf(R.yo)] || B.a, c = L.reduce((s, q) => [s[0] + q[0] / L.length, s[1] + q[1] / L.length], [0, 0]);
      const mira = Math.hypot(c[0] - p[0], c[1] - p[1]) > 60 ? c : L.find(q => q !== p) || B.b;      // mirando hacia el centro de la pelea
      ponEn(p.slice(), mira); R.vivo = true;
    } else { R.vivo = false; J.yo.vida = 0; }
    marcador(R); const ids = Object.keys(m.lados).map(Number);
    J.msg = {txt: `ROUND ${m.n}`, sub: R.rota ? `${ids.map(i => nomJ(R, i)).join(' contra ')} · quedan ${mmss(R.reloj)}` : `${R.sc.rojo} – ${R.sc.azul} · ${J.m.nombre}`, t: 1.2, col: '#ffb020'};
  }

  // ===================== cada cuadro =====================
  function paso(dt) {
    const R = J.red, yo = J.yo; if (!R) return; J.t += dt;
    if (!J.pausa) mirarYo(dt); else ent.dx = ent.dy = 0;
    decae(dt); for (const c of R.chat) c.t += dt; R.chat = R.chat.filter(c => c.t < 9).slice(-7); for (const c of R.feed) c.t += dt; R.feed = R.feed.filter(c => c.t < 6).slice(-5);
    J.zoom = clamp(J.zoom + (!J.pausa && (ent.zoom || baja('zoom')) ? 1 : -1) * dt * 8, 0, 1);
    otros(R, dt);
    if (J.fase === 'cuenta') { const c = J.cuenta; c.t -= dt; if (c.t <= 0 && c.q > 0) { J.msg = {txt: String(c.q), t: 1, col: '#ffb020', tam: 1.6}; D9S.locutor(['', 'ONE', 'TWO', 'THREE'][c.q], true); c.q--; c.t = 1; } }
    const vivo = yo.vida > 0 && R.vivo !== false;
    if (vivo) R.mira = null;
    if (vivo && J.fase !== 'final') {      // en la cuenta regresiva se puede mover para ubicarse, pero no disparar
      if (J.pausa) { for (const k in T) T[k] = false; ent.fuego = false; }
      moverYo(dt, J.fase === 'pelea' || J.fase === 'espera' || J.fase === 'previa' || J.fase === 'fin');
    } else if (!vivo) mirarA(R);
    pasoCohetesRed(dt);
    R.envio -= dt; if (R.envio <= 0 && vivo) {   // dónde estoy, 20 veces por segundo
      R.envio = 1 / 20; const g = ((yo.giro % 6.2832) + 6.2832) % 6.2832, r = Math.round;
      manda(R, {t: 'e', w: yo.w.map(r), v: yo.v.map(r), g: r(g * 1000), s: r(yo.sube * 1000), a: ORDEN.indexOf(yo.arma), f: (yo.suelo ? 1 : 0) | (yo.agachado ? 2 : 0) | (J.zoom > .5 ? 4 : 0)});
    }
    R.pingT -= dt; if (R.pingT <= 0) { R.pingT = 2; manda(R, {t: 'p', c: ahoraMs(), ms: R.ms}); }
  }
  function mirarA(R) {                            // muerto: se mira por los ojos de un compañero vivo hasta el próximo round
    const l = [...R.jug.values()].filter(b => b.id !== R.yo && b.vida > 0 && b.eq === eqYo(R)), todos = l.length ? l : [...R.jug.values()].filter(b => b.id !== R.yo && b.vida > 0);
    if (!todos.length) { R.mira = null; return; }
    if (!todos.includes(R.mira)) R.mira = todos[0];
    if (ent.fuego || baja('fuego')) { if (!R.clic) R.mira = todos[(todos.indexOf(R.mira) + 1) % todos.length]; R.clic = true; } else R.clic = false;
    const b = R.mira, yo = J.yo; yo.w = b.w.slice(); yo.giro = b.giro; yo.sube = b.sube; yo.arma = b.arma; yo.ag = b.ag; yo.v = b.v.slice();
  }
  function otros(R, dt) {                         // los demás, entre los dos estados que les tocan
    const tr = ahoraMs() - ATRAS;
    for (const b of R.jug.values()) {
      if (b.id === R.yo) continue;
      b.flash = Math.max(0, b.flash - dt); b.lgT = Math.max(0, b.lgT - dt); b.pum = Math.max(0, (b.pum || 0) - dt);
      const L = b.buf; if (!L.length) continue;
      while (L.length > 2 && L[1].t <= tr) L.shift();
      const a = L[0], c = L[1] || a, k = c === a ? 0 : clamp((tr - a.t) / (c.t - a.t), 0, 1.4), x = b.w.slice(), lejos = Math.hypot(c.w[0] - a.w[0], c.w[1] - a.w[1]) > 200;
      for (let i = 0; i < 3; i++) b.w[i] = lejos ? (k < .5 ? a : c).w[i] : a.w[i] + (c.w[i] - a.w[i]) * k;
      let g = c.g - a.g; g = Math.atan2(Math.sin(g), Math.cos(g)); b.giro = a.g + g * Math.min(1, k); b.sube = a.s + (c.s - a.s) * Math.min(1, k); b.v = c.v.slice();
      b.arma = ORDEN[c.a] || 'rl'; b.suelo = !!(c.f & 1); b.agachado = !!(c.f & 2); b.ag = clamp((b.ag || 0) + (b.agachado ? 1 : -1) * dt * 9, 0, 1);
      if (b.suelo) b.paso += Math.min(40, Math.hypot(b.w[0] - x[0], b.w[1] - x[1])) / 40;
    }
  }
  function estados(R, m) {
    const t = ahoraMs(), yo = J.yo;
    if (m.f === 'pelea') J.t = T_MAX - m.q;
    if (m.r != null) R.reloj = m.r;
    for (const p of m.p) {
      const [id, x, y, z, vx, vy, vz, g, s, a, f, vida, armor, vivo] = p;
      if (id === R.yo) { if (vivo) { if (R.vivo !== false) { yo.vida = vida; yo.armor = armor; } } else if (R.vivo !== false && (J.fase === 'pelea' || J.fase === 'cuenta')) { R.vivo = false; yo.vida = 0; } continue; }
      const b = R.jug.get(id); if (!b) continue;
      const nuevo = !b.vida && vivo; b.vida = vivo ? vida : 0; b.armor = armor;
      if (nuevo) b.buf = [];
      b.buf.push({t, w: [x, y, z], v: [vx, vy, vz], g: g / 1000, s: s / 1000, a, f}); if (b.buf.length > 30) b.buf.shift();
    }
    marcador(R);
  }

  // ===================== tiros =====================
  const enemigos = () => [...J.red.jug.values()].filter(b => b.id !== J.red.yo && b.vida > 0 && b.eq !== eqYo(J.red));
  function pega(R, b, d, k, extra) { if (J.fase !== 'pelea' || d <= 0) return; manda(R, {t: 'hit', a: b.id, d: Math.round(d), k, ...extra}); }
  function primero(p, d, L) { let m = null; for (const b of enemigos()) { const t = choque(p, d, b, L); if (t != null && (!m || t < m[1])) m = [b, t]; } return m; }
  function disparar(o, apunta) {                  // solo los tuyos: tú decides a quién le pegaste y el servidor lo aplica
    const R = J.red, k = o.arma, A = ARMAS[k], st = J.st.yo[k], p = ojo(o); if (R.vivo === false) return;
    o.cd = A.c + Math.max(-.02, Math.min(0, o.cd)); tiro(o, k);
    if (A.vel) {
      let d = apunta; if (A.cae) { const v = [d[0], d[1], d[2] + .2], L = Math.hypot(...v); d = v.map(x => x / L); }
      const ini = mas(mas(p, d, Math.min(18, pared(p, d, 24).L * .7)), [0, 0, 1], -6), off = mas(boca(o, d), ini, -1), id = ++J.ids, v = d.map(x => x * A.vel);
      st.t++; lanzar(o, k, ini, v, off, id); manda(R, {t: 'tiro', k, ini: ini.map(Math.round), v: v.map(Math.round), off: off.map(Math.round), id}); return;
    }
    if (A.perd) {
      const n = new Map(), fins = [];
      for (let i = 0; i < A.perd; i++) {
        const d = abrir(apunta, A.abre), q = pared(p, d, 8192), h = primero(p, d, q.L), fin = mas(p, d, h ? h[1] : q.L);
        if (h) n.set(h[0], (n.get(h[0]) || 0) + 1);
        if (i % 3 === 0) { bala(o, fin, d); fins.push(fin.map(Math.round)); } if (!h && q.n && i % 2) polvo(fin, q.n);
      }
      st.t += A.perd; for (const [b, c] of n) { st.a += c; sangre(pecho(b), Math.min(10, c), 160); pega(R, b, c * A.d, k); marca(b, c * A.d, k); }
      manda(R, {t: 'tiro', k, fins}); return;
    }
    st.t++;
    const d = abrir(apunta, A.abre), q = pared(p, d, A.alcance || 8192), h = primero(p, d, q.L), fin = mas(p, d, h ? h[1] : q.L);
    if (h) { st.a++; if (k !== 'lg' || Math.random() < .3) sangre(fin, k === 'rg' ? 12 : 3, 150); pega(R, h[0], A.d, k); marca(h[0], A.d, k); }
    else if (q.n) { if (k === 'rg') { chispas(fin, q.n, A.col, 12, 220); mancha(fin, q.n, 9); } else if (k === 'lg') { if (Math.random() < .5) chispas(fin, q.n, A.col, 2, 160); } else if (k !== 'g') polvo(fin, q.n); }
    if (k === 'rg') railes(o, !!h);
    if (k !== 'g') rayo(o, fin, k, !!h, d);
    if (k !== 'mg' && k !== 'hmg' || Math.random() < .5) manda(R, {t: 'tiro', k, fin: fin.map(Math.round), pega: !!h});
    else manda(R, {t: 'tiro', k});
  }
  function marca(b, d, k) {                       // el número sobre el que recibió y la mira roja (lo de verdad lo confirma el servidor)
    J.marca = .18; b.flash = .12; J.dmg.yo += d; J.st.yo[k].d += d;
    const n = J.numeros[J.numeros.length - 1], donde = [b.w[0], b.w[1], b.w[2] + 70];
    if (n && n.arma === k && ARMAS[k].c < .2 && n.t < .35) { n.txt += d; n.t = 0; n.p = donde; } else J.numeros.push({arma: k, p: donde, txt: Math.round(d), t: 0, col: d >= 80 ? '#ffd23f' : '#fff'});
    D9S.fx('hit', {rate: Math.max(.8, Math.min(1.4, 1.45 - d / 110))});      // el tic de cuando le pegas: más agudo si es poco daño
  }
  function tiroDe(R, m) {                         // lo que hizo otro: se ve y se oye igual
    const b = R.jug.get(m.de); if (!b || !ARMAS[m.k]) return; const A = ARMAS[m.k], ok = x => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite);
    b.arma = m.k; tiro(b, m.k);
    if (A.vel && ok(m.ini) && ok(m.v)) { lanzar(b, m.k, m.ini, m.v, ok(m.off) ? m.off : [0, 0, 0], 'r' + m.de + '_' + m.id); J.cohetes[J.cohetes.length - 1].lejano = true; return; }
    if (Array.isArray(m.fins)) { for (const f of m.fins.slice(0, 8)) if (ok(f)) bala(b, f, null); return; }
    if (ok(m.fin) && m.k !== 'g') rayo(b, m.fin, m.k, !!m.pega, null);
  }
  function boomDe(R, m) {
    const id = 'r' + m.de + '_' + m.id, c = J.cohetes.find(x => x.id === id), ok = x => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite);
    if (!ok(m.p) || !ARMAS[m.k]) return; if (c) J.cohetes = J.cohetes.filter(x => x !== c); else if (R.yaExploto && R.yaExploto.has(id)) return;
    estallido(id, m.k, m.p, ok(m.n) ? m.n : null);
  }
  function pasoCohetesRed(dt) {
    const R = J.red; R.yaExploto = R.yaExploto || new Set();
    J.cohetes = J.cohetes.filter(c => {
      const A = ARMAS[c.arma], mio = c.de === J.yo; c.t += dt;
      const fin = (p, n, directo) => { if (mio) explotarRed(c, p, n, directo); else { R.yaExploto.add(c.id); if (R.yaExploto.size > 200) R.yaExploto.delete(R.yaExploto.values().next().value); estallido(c.id, c.arma, p, n); } return false; };
      if (A.cae) {
        if (c.t > A.mecha) return fin(c.p, c.quieta ? [0, 0, 1] : null);
        if (c.quieta) { if (mio) for (const o of enemigos()) if (Math.hypot(o.w[0] - c.p[0], o.w[1] - c.p[1]) < RADIO + 6 && c.p[2] > o.w[2] - 8 && c.p[2] < o.w[2] + alto(o)) return fin(c.p, [0, 0, 1], o); return true; }
        c.v[2] -= GRAV * dt;
      }
      const paso = Math.hypot(...c.v) * dt || 1e-6, d = c.v.map(x => x * dt / paso), sig = mas(c.p, d, paso); c.giro += paso * .014;
      if (mio) { const h = primero(c.p, d, paso); if (h) return fin(mas(c.p, d, h[1]), null, h[0]); }
      else if (J.yo.vida > 0 && c.de.eq !== eqYo(R)) { const t = choque(c.p, d, J.yo, paso); if (t != null) { c.p = mas(c.p, d, t); c.quieta = true; c.v = [0, 0, 0]; return c.t < 5; } }      // le llegó a uno: espera el estallido que manda quien disparó
      const q = pared(c.p, d, paso + 3), n = q.n, en = n ? mas(c.p, d, Math.max(0, q.L - 3)) : null;
      if (n) {
        if (!A.cae) return fin(en, n);
        const vn = c.v[0] * n[0] + c.v[1] * n[1] + c.v[2] * n[2]; c.v = mas(c.v, n, -2 * vn).map(x => x * .65); c.p = mas(en, n, 1.5);
        if (n[2] > .2 && Math.hypot(...c.v) < 60) { c.quieta = true; c.v = [0, 0, 0]; } else if (Math.abs(vn) > 60) son('escudo', {w: c.p}, {rate: 1.7, vol: clamp(Math.abs(vn) / 420, .25, .9)});
        return true;
      }
      c.p = sig; estela(c, d, dt); return c.t < 5;
    });
  }
  function explotarRed(c, p, n, directo) {
    const R = J.red, k = c.arma, A = ARMAS[k], aire = directo && enAire(directo);
    estallido(c.id, k, p, n); manda(R, {t: 'boom', id: c.id, k, p: p.map(Math.round), n: n && n.map(x => Math.round(x * 100) / 100)});
    for (const o of [J.yo, ...enemigos()]) {
      if (o.vida <= 0) continue;
      const cc = pecho(o), dd = dist(cc, p), propio = o === J.yo;
      if (dd >= A.radio + 10 && directo !== o) continue;
      const q = clamp(1 - dd / (A.radio + 10), 0, 1), d = directo === o ? A.d : Math.round(A.splash * q);
      const empuje = (propio ? 820 : 420) * Math.max(q, directo === o ? .5 : 0) * A.d / 100, v = mas(cc, p, -1), L = Math.hypot(...v) || 1, e = k === 'pg' ? [0, 0, 0] : [v[0] / L * empuje * .6, v[1] / L * empuje * .6, Math.max(0, v[2] / L + .6) * empuje];
      if (propio) { if (!o.salto && k !== 'pg') { o.v = mas(o.v, e, 1); o.suelo = false; } continue; }      // rocket jump: sin daño propio, como en CA
      if (d > 0) { if (!c.cuenta) { c.st.a++; c.cuenta = true; } pega(R, o, d, k, {e: e.map(Math.round)}); marca(o, d, k); if (directo === o && aire && k !== 'pg') { J.yo.aires = (J.yo.aires || 0) + 1; medalla(J.yo, J.yo.aires === 2 ? 'HOLYSHIT' : 'MIDAIR'); } }
    }
  }
  function daño(R, m) {
    const a = m.a === R.yo ? J.yo : R.jug.get(m.a), de = m.de === R.yo ? J.yo : R.jug.get(m.de); if (!a) return;
    if (a === J.yo) {
      J.yo.vida = m.v; J.yo.armor = m.r; J.yo.golpe = Math.min(1, (J.yo.golpe || 0) + m.d / 60); if (de) J.yo.deDonde = Math.atan2(de.w[1] - J.yo.w[1], de.w[0] - J.yo.w[0]);
      if (Array.isArray(m.e) && (m.e[0] || m.e[1] || m.e[2]) && !J.yo.salto) { J.yo.v = mas(J.yo.v, m.e, 1); if (m.e[2] > 0) J.yo.suelo = false; }
      J.dmg.el += m.d;
    } else { a.vida = m.v; a.armor = m.r; if (de !== J.yo) a.flash = .12; }
    if (m.v > 0 && (m.d < 25 || !D9S.decir(habla(a), 'dolor', a === J.yo ? 'yo' : 'el', {corto: true, x: lado(a)}))) son('dolor', a, {vol: m.d >= 60 ? 1 : .6});
  }
  function muere(R, m) {
    const a = m.a === R.yo ? J.yo : R.jug.get(m.a), de = m.de === R.yo ? J.yo : R.jug.get(m.de); if (!a) return;
    const nom = x => x === J.yo ? (R.jug.get(R.yo) || {}).n : x && x.n;
    R.feed.push({de: nom(de), a: nom(a), k: m.k, eqd: de === J.yo ? eqYo(R) : de && de.eq, eqa: a === J.yo ? eqYo(R) : a.eq, t: 0});
    if (a !== J.yo) sangre(pecho(a), 26, 320);
    a.vida = 0; a.cayo = performance.now(); a.cayoW = a.w.slice(); if (de && de !== a && de !== J.yo) de.festeja = a.cayo + 1500;
    if (a === J.yo) { R.vivo = false; J.yo.kv = 0; J.yo.golpe = 1; J.msg = {txt: 'TE ELIMINARON', sub: de ? `${nom(de)} · ${ARMAS[m.k] ? ARMAS[m.k].nom : ''}` : '', t: 2.4, col: '#ff5a4a'}; }
    son('frag', a); const dura = D9S.decir(habla(a), 'muerte', a === J.yo ? 'yo' : 'el', {x: lado(a)}); if (!dura) son('muerte', a);
    if (de === J.yo && a !== J.yo) {                // tu kill: la campana, y las rachas (dos kills en menos de 3 s, o 3 sin morir)
      D9S.fx('kill'); const t = ahoraMs(); J.yo.kv = (J.yo.kv || 0) + 1;
      if (t - (J.yo.tk || -1e9) < 3000) medalla(J.yo, 'MULTIKILL'); else if (J.yo.kv === 3) medalla(J.yo, 'UNSTOPPABLE'); J.yo.tk = t;
    }
    if (!R.rota && J.fase === 'pelea' && !R.solo && a !== J.yo && J.yo.vida > 0 && R.vivo !== false) {      // Clan Arena: quedaste solo en tu equipo y todavía hay rivales
      const eq = eqYo(R), mios = [...R.jug.values()].filter(b => b.eq === eq && b.id !== R.yo);
      if (mios.length && mios.every(b => b.vida <= 0) && [...R.jug.values()].some(b => b.eq !== eq && b.eq !== 'cola' && b.vida > 0)) { R.solo = true; D9S.medalla('LASTSTAND'); }
    }
    if (de === J.yo) { if (m.k === 'g') medalla(J.yo, 'HUMILIATION'); D9S.decir(habla(J.yo), 'celebra', 'yo', {espera: Math.max(.9, dura * .85)}); J.yo.aires = 0; }
    marcador(R);
  }

  // ===================== pantallas =====================
  async function guardaPvp(R, m) {                // la tabla final la manda cada navegador que jugó; api/jugadas.js junta las repetidas
    try {
      const t = (m.tabla || []).slice(0, 8).map(p => ({n: String(p.n || '').slice(0, 32), eq: p.eq, k: p.k | 0, m: p.m | 0, dmg: Math.round(p.dmg) | 0, rw: p.rw | 0, rl: p.rl | 0, g: m.rota && p.id === m.gana ? 1 : 0}));
      if (t.length < 2) return;
      const r = await fetch('/api/jugadas', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({pvp: {sala: R.sala.nombre, mapa: J.m.id, rota: m.rota ? Math.round(m.rota) : 0, sc: [m.sc.rojo | 0, m.sc.azul | 0], gana: m.rota ? '' : m.gana, tabla: t}})});
      if (r.ok && parent !== window && parent.D9ONLINE) parent.D9ONLINE();
    } catch { /* no se guardó: el juego sigue igual */ }
  }
  function final(R, m) {
    guardaPvp(R, m);
    J.fase = R.fase = 'final'; R.sc = m.sc; marcador(R); if (document.pointerLockElement) document.exitPointerLock();
    if (m.rota) {
      const gano = m.gana === R.yo, c = m.tabla.find(p => p.id === m.gana); if (gano) D9S.ganar(); D9S.decir(habla(J.yo), gano ? 'gana' : 'muerte', 'yo', {espera: .4});
      const w = R.jug.get(m.gana); if (w && w.vida > 0) w.baila = performance.now();      // el que ganó la arena baila
      capa(`<h2 style="color:${gano ? 'var(--verde)' : 'var(--oro)'}">${gano ? '¡Ganaste la arena!' : `Ganó ${esc(c ? c.n : '?')}`}</h2>${BAILA}<p>${esc(J.m.nombre)} · ${Math.round(m.rota / 60)} minutos · ${c ? `${c.rw} rounds ganados` : ''}</p>${tabla(R, m.tabla)}
        <p style="font-size:.82rem">En unos segundos sigue en el próximo mapa.</p><div class="bts"><button class="si" data-a="seguir">Seguir aquí</button><button data-a="salir">Salir del servidor</button></div>`);
      if (w) bailaEn($('#tarj'), [[voz(w), w.eqR || 'r']]);
      return;
    }
    const gano = m.gana === eqYo(R); if (gano) D9S.ganar(); D9S.decir(habla(J.yo), gano ? 'gana' : 'muerte', 'yo', {espera: .4});
    const ganan = [...R.jug.values()].filter(b => b.eq === m.gana); ganan.forEach(b => { if (b.vida > 0) b.baila = performance.now(); });      // los que quedaron en pie bailan
    capa(`<h2 style="color:${gano ? 'var(--verde)' : 'var(--rojo)'}">${gano ? '¡Ganó tu equipo!' : 'Ganó el equipo ' + NOM_EQ[m.gana].toLowerCase()}</h2>${BAILA}<p>${esc(J.m.nombre)} · <b style="color:${COL_EQ.rojo}">${m.sc.rojo}</b> – <b style="color:${COL_EQ.azul}">${m.sc.azul}</b></p>${tabla(R, m.tabla)}
      <p style="font-size:.82rem">En unos segundos sigue en el próximo mapa.</p><div class="bts"><button class="si" data-a="seguir">Seguir aquí</button><button data-a="salir">Salir del servidor</button></div>`);
    bailaEn($('#tarj'), ganan.map(b => [voz(b), b.eqR || 'r']));
  }
  function tabla(R, l) {
    if (R.rota) {                                   // 1v1 rotativo: una sola tabla, por rounds ganados
      const est = p => J.fase === 'final' ? '' : p.eq === 'cola' ? `cola ${(R.cola || []).indexOf(p.id) + 1}º` : 'pelea';
      return `<div class="rt uno"><table class="rojo"><caption>1v1 rotativo · por rounds ganados</caption><tr><th>Jugador</th><th class="n" title="Rounds ganados">G</th><th class="n" title="Rounds perdidos">P</th><th class="n" title="Kills">K</th><th class="n">Daño</th><th class="n">Ping</th></tr>${l.slice().sort((a, b) => b.rw - a.rw || a.rl - b.rl || b.dmg - a.dmg).map(p => `<tr${p.id === R.yo ? ' class="yo"' : ''}><td>${esc(p.n)} <small style="opacity:.6">${est(p)}</small></td><td class="n">${p.rw || 0}</td><td class="n">${p.rl || 0}</td><td class="n">${p.k}</td><td class="n">${p.dmg}</td><td class="n">${p.ping || '–'}</td></tr>`).join('')}</table></div>`;
    }
    const fila = p => `<tr${p.id === R.yo ? ' class="yo"' : ''}><td>${esc(p.n)}</td><td class="n">${p.k}</td><td class="n">${p.m}</td><td class="n">${p.dmg}</td><td class="n">${p.ping || '–'}</td></tr>`;
    return `<div class="rt">${EQS.map(q => `<table class="${q}"><caption>${NOM_EQ[q]} · ${R.sc[q]}</caption><tr><th>Jugador</th><th class="n" title="Kills">K</th><th class="n" title="Muertes">M</th><th class="n">Daño</th><th class="n">Ping</th></tr>${l.filter(p => p.eq === q).sort((a, b) => b.dmg - a.dmg).map(fila).join('') || '<tr><td colspan="5">—</td></tr>'}</table>`).join('')}</div>`;
  }
  let vivoT = 0;
  function vivo(ahora) {                          // la tabla con Tab (o tocando el marcador)
    const v = $('#vivo'), R = J.red, si = !J.pausa && J.fase !== 'final' && (baja('stats') || !!ent.stats);
    if (si && (v.hidden || ahora - vivoT > 300)) { vivoT = ahora; v.innerHTML = `<p><b>${esc(R.sala.nombre)}</b> · ${esc(J.m.nombre)} · round ${J.n} · ${R.rota ? `quedan ${mmss(R.reloj)}` : `gana el equipo que llega a ${R.meta}`}</p>${tabla(R, [...R.jug.values()].map(b => ({id: b.id, n: b.n, eq: b.eq, k: b.k, m: b.m, dmg: b.dmg, ping: b.ping, rw: b.rw, rl: b.rl})))}`; }
    if (v.hidden === si) v.hidden = !si;
  }
  function pausa() {
    const R = J.red; J.pausa = true; ent.fuego = false; for (const k in T) T[k] = false;
    const otro = eqYo(R) === 'rojo' ? 'azul' : 'rojo';
    capa(`<h2>${esc(R.sala.nombre)}</h2><p>${esc(J.m.nombre)} · ${R.rota ? `quedan ${mmss(R.reloj)}${eqYo(R) === 'cola' ? ` · estás ${puesto(R)}º en la cola` : ''}` : `${R.sc.rojo} – ${R.sc.azul}`} · la partida sigue mientras estás aquí</p><div class="bts"><button class="si" data-a="seguir">Volver al juego</button>${R.rota ? '' : `<button data-eq="${otro}">Pasarme al ${NOM_EQ[otro].toLowerCase()}</button>`}<button data-vm ${R.voto ? 'disabled title="Ya hay una votación"' : ''}>🗺 Votar mapa</button><button data-a="salir">Salir del servidor</button></div><div id="ops"></div>`); opciones();
    const b = $('#tarj [data-a=seguir]'), falta = 1150 - (ahoraMs() - soltado); if (!TACTIL && falta > 0) { b.disabled = true; setTimeout(() => { b.disabled = false; }, falta); }
  }
  $('#capa').addEventListener('click', e => { if (e.target.closest('[data-vm]') && J && J.red) return pedirMapa(); const b = e.target.closest('[data-eq]'); if (b && J && J.red) { manda(J.red, {t: 'eq', eq: b.dataset.eq}); tomar(); } });
  function cierra() { vj.hidden = true; const R = J && J.red; if (R) { R.ws.onclose = null; try { manda(R, {t: 'salir'}); R.ws.close(); } catch { /* ya cerrado */ } } $('#chatj').hidden = true; setTimeout(salas, 300); }

  function hud(t, u) {                            // nombres, muertes, chat y avisos
    const R = J.red, W = cv.width, H = cv.height, cx = W / 2, yo = J.yo, ojoYo = ojo(yo);
    if (R.voto && +vj.dataset.s !== Math.max(0, Math.ceil((R.voto.hasta - ahoraMs()) / 1000))) pintaVoto(R);
    ctx.save(); ctx.textAlign = 'center';
    for (const b of R.jug.values()) {
      if (b.id === R.yo || b.vida <= 0 || b === R.mira) continue;
      const mismo = b.eq === eqYo(R); if (!mismo && !J.e.seVe(ojoYo, ojo(b))) continue;
      const q = enPant([b.w[0], b.w[1], b.w[2] + 72]); if (!q) continue;
      const z = clamp(500 / q[2], .7, 1.2) * u, nm = b.n || '', pn = mismo ? `  ${Math.max(0, b.vida)}` : '';
      ctx.font = `600 ${13 * z}px Inter, system-ui, sans-serif`; const w = ctx.measureText(nm + pn).width + 12 * z;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(q[0] - w / 2, q[1] - 18 * z, w, 16 * z); ctx.fillStyle = b.eq === 'rojo' ? '#ffc4bd' : '#b8d8ff'; ctx.fillText(nm + pn, q[0], q[1] - 6 * z);
      if (mismo) { ctx.fillStyle = COL_EQ[b.eq]; ctx.fillRect(q[0] - w / 2, q[1] - 3 * z, w * clamp(b.vida / VIDA, 0, 1), 2 * z); }
    }
    // quién eliminó a quién, arriba a la derecha
    ctx.textAlign = 'right'; ctx.font = `700 ${13 * u}px Inter, system-ui, sans-serif`;
    R.feed.forEach((f, i) => { const y = (TACTIL ? 100 : 92) * u + i * 20 * u, x = W - 14 * u; ctx.globalAlpha = clamp((6 - f.t) / .6, 0, 1); ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(0,0,0,.8)';
      const a = f.a || '?', k = ARMAS[f.k] ? ARMAS[f.k].corto : '', d = f.de || '?'; let xx = x;
      for (const [txt, col] of [[a, COL_EQ[f.eqa] || '#fff'], [` [${k}] `, ARMAS[f.k] ? ARMAS[f.k].col : '#fff'], [d, COL_EQ[f.eqd] || '#fff']]) { ctx.strokeText(txt, xx, y); ctx.fillStyle = col; ctx.fillText(txt, xx, y); xx -= ctx.measureText(txt).width; } });
    ctx.globalAlpha = 1;
    // chat y avisos, abajo a la izquierda
    ctx.textAlign = 'left'; ctx.font = `600 ${13 * u}px Inter, system-ui, sans-serif`; const y0 = TACTIL ? H * .62 : H - 150 * u;
    R.chat.forEach((c, i) => { const y = y0 - (R.chat.length - 1 - i) * 18 * u; ctx.globalAlpha = clamp((9 - c.t) / .8, 0, 1); ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(0,0,0,.8)';
      if (c.aviso) { ctx.strokeText(c.x, 14 * u, y); ctx.fillStyle = '#ffd58a'; ctx.fillText(c.x, 14 * u, y); return; }
      const n = c.n + ': '; ctx.strokeText(n, 14 * u, y); ctx.fillStyle = COL_EQ[c.eq] || '#fff'; ctx.fillText(n, 14 * u, y); const x = 14 * u + ctx.measureText(n).width; ctx.strokeText(c.x, x, y); ctx.fillStyle = '#ecebe7'; ctx.fillText(c.x, x, y); });
    ctx.globalAlpha = 1; ctx.textAlign = 'center';
    // lo que está pasando
    let txt = '', sub = '';
    if (J.fase === 'espera') { txt = 'CALENTAMIENTO'; sub = R.rota ? 'Falta un rival para empezar' : 'Falta al menos un jugador en cada equipo para empezar'; }
    else if (J.fase === 'previa') { txt = 'LA PARTIDA EMPIEZA EN ' + Math.max(0, Math.ceil(((R.previa || 0) - ahoraMs()) / 1000)); sub = R.rota ? `El que pierde el round va a la cola · en ${Math.round(R.rota / 60)} minutos gana quien gane más rounds` : `Gana el equipo que llega a ${R.meta} rounds`; }
    else if (R.rota && eqYo(R) === 'cola' && J.fase !== 'final') { txt = `EN LA COLA · TE TOCA ${puesto(R) === 1 ? 'EN EL PRÓXIMO ROUND' : `EN ${puesto(R)} ROUNDS`}`; sub = R.mira ? `Mirando a ${R.mira.n} · clic para cambiar` : ''; }
    else if ((yo.vida <= 0 || R.vivo === false) && J.fase !== 'final') { txt = 'FUERA HASTA EL PRÓXIMO ROUND'; sub = R.mira ? `Mirando a ${R.mira.n} · clic para cambiar` : 'No queda nadie vivo de tu equipo'; }
    if (txt && !J.msg) { ctx.font = `800 ${20 * u}px Inter, system-ui, sans-serif`; ctx.lineWidth = 4 * u; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const y = cv.height / 2 + 120 * u; ctx.strokeText(txt, cx, y); ctx.fillStyle = '#ffb020'; ctx.fillText(txt, cx, y); ctx.font = `600 ${14 * u}px Inter, system-ui, sans-serif`; ctx.strokeText(sub, cx, y + 22 * u); ctx.fillStyle = '#ecebe7'; ctx.fillText(sub, cx, y + 22 * u); }
    if (R.rota && R.reloj != null && (J.fase === 'cuenta' || J.fase === 'pelea' || J.fase === 'fin')) {      // el reloj de la partida, bajo el marcador
      ctx.textAlign = 'center'; ctx.font = `800 ${15 * u}px Inter, system-ui, sans-serif`; ctx.lineWidth = 4 * u; ctx.strokeStyle = 'rgba(0,0,0,.8)'; const yr = (TACTIL ? 84 : 104) * u, tx = 'QUEDAN ' + mmss(R.reloj);
      ctx.strokeText(tx, cx, yr); ctx.fillStyle = R.reloj <= 30 ? '#ff5a4a' : '#ffb020'; ctx.fillText(tx, cx, yr);
    }
    if (R.ms != null && !TACTIL) { ctx.textAlign = 'right'; ctx.font = `700 ${10 * u}px monospace`; ctx.fillStyle = 'rgba(255,176,32,.7)'; ctx.fillText(`ping ${R.ms} ms`, W - 12 * u, 18 * u); }
    ctx.restore();
  }

  // ===================== chat (T) =====================
  const cj = document.createElement('form'); cj.id = 'chatj'; cj.hidden = true; cj.innerHTML = '<input maxlength="150" autocomplete="off" aria-label="Mensaje para todos en el servidor" placeholder="Mensaje para todos (Enter manda, Esc cierra)">'; $('#juego').append(cj);
  const ci = cj.firstChild;
  cj.addEventListener('submit', e => { e.preventDefault(); const x = ci.value.trim(); if (x && J && J.red) manda(J.red, {t: 'chat', x}); ci.value = ''; cierraChat(); });
  function cierraChat() { cj.hidden = true; ci.blur(); for (const k in T) T[k] = false; }
  ci.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); ci.value = ''; cierraChat(); } });
  ci.addEventListener('keyup', e => e.stopPropagation());
  addEventListener('keydown', e => {
    if (!J || !J.red || J.pausa || !cj.hidden || e.repeat) return;
    if ((e.code === 'KeyT' || e.code === 'KeyY') && !accion(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); cj.hidden = false; for (const k in T) T[k] = false; ent.fuego = false; setTimeout(() => ci.focus(), 0); }
  }, true);
  document.addEventListener('pointerlockchange', () => { if (!cj.hidden && J && J.red) cierraChat(); });

  const cuerpos = () => [...J.red.jug.values()].filter(b => b.id !== J.red.yo && (b.vida > 0 || performance.now() - (b.cayo || -1e9) < 4200) && b !== J.red.mira && b.buf.length);      // los recién caídos quedan tendidos un rato
  window.D9ON = {paso, disparar, hud, vivo, pausa, cierra, salas, cuerpos};
})();

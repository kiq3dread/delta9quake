/* Servidores Δ9-THC en vivo (lee /api/servers). Usado en portada y estadísticas. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cards = document.getElementById('liveServers');
  const pill = document.getElementById('server');

  // últimas partidas de cada servidor (stats.json; las del RA3 las junta oyente_ra3.py)
  const STATS_DE = { '27962': 'Amistosos', '27964': 'Multi-Mod 2', '27965': 'Multi-Mod 3', '27961': 'Entrenamiento', '27960': 'Rocket Arena 3', '27963': 'Privado' };
  let stats = null, lastData = null;
  // foto de Steam al lado de cada nick: la de stats.json (players[].avatar) y, para los miembros que falten, /api/steam/avatars
  const FOTO = {}, clave = n => String(n || '').replace(/\^[0-9]/g, '').trim().toLowerCase(), esUrl = u => /^https:\/\//.test(u || '');
  const STEAMI = '<svg class="sl" viewBox="0 0 32 32" aria-hidden="true"><circle cx="21.2" cy="11.4" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="21.2" cy="11.4" r="2.3" fill="currentColor"/><path d="M17.4 14.6l-6.4 4.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="10.2" cy="20.4" r="3.6" fill="currentColor"/><path d="M2 17.2l6.6 2.7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const foto = n => { const u = FOTO[clave(n)];
    return u ? `<img class="lsav" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span class="lsav none" title="Sin avatar de Steam todavía">${STEAMI}</span>`; };
  const css = document.createElement('style');
  css.textContent = '.lsav{display:inline-block;flex:none;width:16px;height:16px;border-radius:3px;object-fit:cover;vertical-align:middle;margin-right:.3rem;background:#1b2838;box-shadow:0 0 0 1px rgba(102,192,244,.35)}'
    + '.lsav.none{display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#1f3a52,#0f1923);color:#c7d5e0}.lsav.none svg{width:80%;height:80%}'
    + '.srv-list li img.lsav{height:16px;margin-right:0}.srv-list li .lsav.none{margin:0}';
  document.head.append(css);
  const repintar = () => { if (lastData) { renderCards(lastData); renderMembers(lastData); } };
  (window.D9ST || fetch('stats.json').then(r => r.json())).then(d => { stats = d; (d.players || []).forEach(p => { if (esUrl(p.avatar)) FOTO[clave(p.name)] = p.avatar; }); repintar(); }).catch(() => {});
  fetch('/api/steam/avatars').then(r => r.ok ? r.json() : null).then(j => { let hay = false; for (const k in (j && j.avatars) || {}) if (!FOTO[k] && esUrl(j.avatars[k])) { FOTO[k] = j.avatars[k]; hay = true; } if (hay) repintar(); }).catch(() => {});
  const hora = iso => new Date(iso).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Santiago' });
  const sc = n => n < 0 ? 'abandono' : n;
  function ultimas(s) {
    const nombre = STATS_DE[String(s.address).split(':')[1]];
    if (!nombre) return '<p class="srv-empty">Este servidor no guarda estadísticas.</p>';
    if (!stats) return '<p class="srv-empty">Cargando…</p>';
    const ms = stats.matches.filter(m => m.server === nombre).slice(0, 3);
    if (!ms.length) return '<p class="srv-empty">Todavía sin partidas.</p>';
    // dos líneas cortas; la hora y el MVP van en el aviso al pasar el mouse
    const dia = iso => new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', timeZone: 'America/Santiago' });
    return `<div class="srv-last">${ms.map(m => { const ra3 = m.mode === 'ra3';
      return `<a href="stats.html#m-${m.id}" title="${esc(`${hora(m.date)} · ${ra3 ? 'Campeón' : 'MVP'} ${m.mvp || '—'}`)}"><span class="mp">${esc(m.map)}</span><span class="x">${ra3 ? `${(m.red.find(j => j.won) || {}).rounds ?? 0} rondas` : `<b class="sc"><span class="r">${sc(m.scoreRed)}</span> – <span class="b">${sc(m.scoreBlue)}</span></b>`} · ${dia(m.date)}</span></a>`; }).join('')}</div>`;
  }

  // tocar la IP la copia al portapapeles (para pegarla en la consola: connect <ip>)
  if (cards) cards.addEventListener('click', async e => {
    const b = e.target.closest('.srv-ip'); if (!b) return;
    const ok = b.querySelector('.srv-ok');
    try { await navigator.clipboard.writeText(b.dataset.ip); ok.textContent = '¡Copiada!'; }
    catch { const r = document.createRange(); r.selectNodeContents(b.querySelector('code')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); ok.textContent = 'Ctrl+C'; }
    b.classList.add('done'); setTimeout(() => { ok.textContent = 'Copiar'; b.classList.remove('done'); }, 1800);
  });

  function renderCards(data) {
    if (!cards) return;
    lastData = data;
    const ORDEN = ['27962', '27964', '27965', '27961', '27960', '27963'];   // Multi-Mod, Multi-Mod 2, Multi-Mod 3, Bot Training, RA3, Privado
    const pos = s => { const i = ORDEN.indexOf(String(s.address).split(':')[1]); return i < 0 ? 99 : i; };
    cards.innerHTML = [...data.servers].sort((a, b) => pos(a) - pos(b)).map(s => {
      const pct = s.maxPlayers ? Math.round(s.players / s.maxPlayers * 100) : 0;
      const names = s.list.slice(0, 6).map(p => `<li class="${p.member ? 'mem' : ''}">${foto(p.name)}${p.member ? '<img src="img/thc-icon-160.png" alt="THC" title="Miembro Δ9">' : ''}${esc(p.name)}<span>${p.score}</span></li>`).join('');
      const nd = s.unknown;   // no se pudo consultar (vista previa sin internet): ni verde ni rojo
      // una fila por servidor: quién es · mapa y cupos · en curso · últimas partidas · entrar
      const vacio = s.online ? (s.bots ? `Solo bots (${s.bots}) · ¡entra a jugar!` : 'Vacío · ¡sé el primero!') : (nd ? 'El estado en vivo se ve en delta9quake.com' : 'No aparece en el listado ahora');
      return `<div class="srv ${s.online ? '' : nd ? 'nodata' : 'off'} ${s.main ? 'main' : ''}">
        <div class="sf-n"><div class="srv-top" title="${esc(s.name)}"><span class="srv-dot"></span><b>${s.locked ? '🔒 ' : ''}${esc(s.label)}</b>${s.mode ? `<span class="srv-mode">${esc(s.mode)}</span>` : ''}</div>
          <button type="button" class="srv-ip" data-ip="${esc(s.host || s.address)}" title="Copiar la dirección"><code>${esc(s.host || s.address)}</code><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M9 9h11v11H9zM5 15H4V4h11v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span class="srv-ok">Copiar</span></button></div>
        <div class="sf-m"><div class="srv-meta"><span>${s.online ? `<b class="mp">${esc(s.map || '—')}</b>` : nd ? 'Sin datos' : 'Sin respuesta'}</span><span>${s.online ? `<b>${s.players}</b>/${s.maxPlayers ?? '?'}` : ''}</span></div>
          <div class="srv-bar"><i style="width:${pct}%"></i></div></div>
        <div class="sf-j">${names ? `<ul class="srv-list" aria-label="En curso">${names}</ul>` : `<p class="srv-empty">${vacio}</p>`}</div>
        <div class="sf-u" aria-label="Últimas partidas">${ultimas(s)}</div>
        <a class="srv-btn" href="${esc(s.connect)}">▶ Entrar</a>
        ${s.locked ? '<p class="sf-c">Se entra con clave: pídela a un admin. Antes de conectarte escribe <b>/password</b> y la clave en la consola.</p>' : ''}
      </div>`;
    }).join('');
  }

  function renderPill(data) {
    if (!pill) return;
    const main = data.servers.find(s => s.main) || data.servers[0];
    const total = data.servers.reduce((a, s) => a + s.players, 0);
    const anyOn = data.servers.some(s => s.online);
    pill.dataset.live = '1';
    pill.innerHTML = `<span class="dot ${anyOn ? '' : 'off'}"></span>
      <span>${anyOn ? `<b>${total}</b> jugando en ${data.servers.filter(s => s.online).length} servidores${main.online ? ` · ${esc(main.label)}: <b>${esc(main.map)}</b>` : ''}` : 'Servidores sin respuesta'}</span>
      <span class="addr">${esc(main.host || main.address)}</span>
      <a class="btn" href="${esc(main.connect)}">▶ Entrar</a>`;
  }

  function renderMembers(data) {
    const box = document.getElementById('liveMembers');
    if (!box) return;
    const online = data.servers.flatMap(s => s.list.filter(p => p.member).map(p => ({ ...p, server: s.label, connect: s.connect })));
    box.hidden = !online.length;
    box.innerHTML = online.length ? `<b><span class="dot"></span>Miembros Δ9 en línea</b>` + online.map(p =>
      `<a href="${esc(p.connect)}" class="lm">${foto(p.name)}<img src="img/thc-icon-160.png" alt="">${esc(p.name)}<small>${esc(p.server)}</small></a>`).join('') : '';
  }

  function renderSum(data) {
    const el = document.getElementById('srvSum');
    if (!el) return;
    const on = data.servers.filter(s => s.online);
    const players = data.servers.reduce((a, s) => a + s.players, 0);
    const slots = on.reduce((a, s) => a + (s.maxPlayers || 0), 0);
    const bots = data.servers.reduce((a, s) => a + (s.bots || 0), 0);
    const maps = [...new Set(on.map(s => s.map).filter(Boolean))];
    el.innerHTML = `<span>En línea <b>${on.length}/${data.servers.length}</b></span><span>Jugadores <b>${players}</b> de <b>${slots}</b> cupos</span><span>Bots <b>${bots}</b></span><span>Mapas <b>${maps.map(esc).join(', ') || '—'}</b></span>`;
  }


  function renderBar(data) {
    const run = document.getElementById('lbRun');
    if (!run) return;
    const tot = document.getElementById('lbTotal');
    const players = data.servers.reduce((a, s) => a + (s.players || 0), 0);
    const on = data.servers.filter(s => s.online).length;
    if (tot) tot.textContent = `${players} · ${on}/${data.servers.length} ON`;
    const items = data.servers.map(s => {
      const nd = s.unknown, cls = s.online ? '' : nd ? 'nd' : 'off';
      const st = s.online ? '<span class="st on">ONLINE</span>' : nd ? '<span class="st nd">SIN DATOS</span>' : '<span class="st off">OFFLINE</span>';
      const mem = s.list.filter(p => p.member).length;
      const det = s.online ? `<span class="k">MAPA</span><span class="v">${esc(s.map || '—')}</span><span class="k">JUGADORES</span><span class="v">${s.players}/${s.maxPlayers ?? '?'}</span>${mem ? `<span class="k">Δ9</span><span class="v">${mem}</span>` : ''}<a class="go" href="${esc(s.connect)}">▶ ENTRAR</a>` : '';
      return `<span class="lb-item ${cls} ${mem ? 'mem' : ''}"><span class="d"></span><span class="n">${esc(s.label)}</span>${st}${det}</span>`;
    }).join('');
    run.innerHTML = items + items + items + items;   // repetido para que el loop no se corte
  }

  async function load() {
    try {
      let r = await fetch('/api/servers', { cache: 'no-store' }).catch(() => null);
      // fuera de delta9quake.com (vista previa) se pregunta a la web real
      if (!r || !r.ok) r = await fetch('https://www.delta9quake.com/api/servers', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const data = await r.json();
      renderCards(data); renderPill(data); renderMembers(data); renderSum(data); renderBar(data);
      const up = document.getElementById('liveUpdated');
      if (up) up.textContent = 'Actualizado ' + new Date(data.updated).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      // sin estado en vivo: igual se listan los servidores, como apagados
      renderBar({ servers: [{ label: 'Multi-Mod', unknown: true, list: [] }, { label: 'Multi-Mod 2', unknown: true, list: [] }, { label: 'Multi-Mod 3', unknown: true, list: [] }, { label: 'Rocket Arena 3 · Público', unknown: true, list: [] }, { label: 'Bot Training', unknown: true, list: [] }, { label: 'Privado', locked: true, unknown: true, list: [] }] });
      if (cards && !cards.querySelector('.srv')) renderCards({ servers: [
        { address: '181.43.46.10:27962', host: 'delta9.servebeer.com:27962', label: 'Multi-Mod', main: true, online: false, unknown: true, name: 'Multi-Mod', list: [], connect: 'steam://connect/181.43.46.10:27962' },
        { address: '181.43.46.10:27964', host: 'delta9.servebeer.com:27964', label: 'Multi-Mod 2', online: false, unknown: true, name: 'Multi-Mod 2', list: [], connect: 'steam://connect/181.43.46.10:27964' },
        { address: '181.43.46.10:27965', host: 'delta9.servebeer.com:27965', label: 'Multi-Mod 3', online: false, unknown: true, name: 'Multi-Mod 3', list: [], connect: 'steam://connect/181.43.46.10:27965' },
        { address: '181.43.46.10:27960', host: 'delta9.servebeer.com:27960', label: 'Rocket Arena 3 · Público', online: false, unknown: true, name: 'Rocket Arena 3 · Público', list: [], connect: 'steam://connect/181.43.46.10:27960' },
        { address: '181.43.46.10:27961', host: 'delta9.servebeer.com:27961', label: 'Bot Training', online: false, unknown: true, name: 'Bot Training', list: [], connect: 'steam://connect/181.43.46.10:27961' },
        { address: '181.43.46.10:27963', host: 'delta9.servebeer.com:27963', label: 'Privado', locked: true, online: false, unknown: true, name: 'Privado', list: [], connect: 'steam://connect/181.43.46.10:27963' }] });
    }
  }
  load();
  setInterval(load, 60000);

  // ===== servidores PVP del Simulador Δ9 (portada) =====
  // No son de Quake Live: se juegan en el navegador y los atiende servidor_online.py en el PC del clan. Se buscan igual que en online.js:
  // primero la conexión directa y, si no responde, el túnel. Solo se consulta con la sección a la vista, cada 20 segundos.
  const pvp = document.getElementById('pvpServers');
  if (pvp) {
    const DIRECTA = 'https://delta9.servebeer.com:27970', FASE = { espera: 'Esperando jugadores', previa: 'Por empezar', final: 'Terminando' }, PING = {};
    let base = null, mapas = {}, salas = null, aLaVista = false, pidiendo = false;
    const pide = async (u, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
    const deSalas = async b => { const u = b + '/salas', t0 = performance.now(), j = await pide(u, 4000), e = performance.getEntriesByName(u).filter(x => x.startTime >= t0 - 1 && x.requestStart > 0).pop();
      const ms = Math.round(e ? e.responseStart - e.requestStart : performance.now() - t0); base = b; return (j.salas || []).map(s => ({ ...s, ms: PING[s.id] = Math.min(PING[s.id] ?? 1e9, ms) })); };
    const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
    const estado = s => FASE[s.fase] ? FASE[s.fase] + (s.rota ? ' · el que pierde va a la cola' : ` · gana el equipo que llega a ${s.meta}`)
      : s.rota ? `Jugando · round ${s.ronda} · quedan ${mmss(s.reloj)}` : `Jugando · <b class="r">Rojo ${s.sc.rojo}</b> – <b class="b">${s.sc.azul} Azul</b>`;
    function pintaPvp() {
      if (!salas) { pvp.innerHTML = '<p class="srv-empty">Los servidores PVP no responden ahora. Prueba más rato.</p>'; return; }
      pvp.innerHTML = salas.map(s => { const n = s.jug.length, lleno = n >= s.max, map = mapas[s.mapa] || s.mapa;
        return `<div class="srv pv">
          <img class="pv-m" src="mapas/mini/${esc(s.mapa)}.webp?v=1" width="300" height="200" alt="" loading="lazy" onerror="this.onerror=null;this.src='mapas/${esc(s.mapa)}.webp?v=1'">
          <div class="srv-top"><span class="srv-dot"></span><b>${esc(s.nombre.replace(/^Δ9 · /, ''))}</b><span class="srv-mode">${s.rota ? 'RA3 1v1' : 'CA 4v4'}</span><a class="srv-btn" href="simulador.html#sala=${encodeURIComponent(s.id)}">${lleno ? 'Lleno · ver' : '▶ Entrar'}</a></div>
          <div class="srv-meta"><span>Mapa <b>${esc(map)}</b></span><span><b>${n}</b>/${s.max} jugando · ping ${s.ms}</span></div>
          <div class="srv-bar"><i style="width:${Math.round(n / s.max * 100)}%"></i></div>
          <p class="srv-name">${estado(s)}</p>
          ${n ? `<ul class="srv-list">${s.jug.map(j => `<li class="${j.eq === 'rojo' || j.eq === 'azul' ? j.eq : ''}">${foto(j.n)}${esc(j.n)}${j.eq === 'cola' ? '<span>en la cola</span>' : ''}</li>`).join('')}</ul>` : '<p class="srv-empty">Vacío · ¡sé el primero!</p>'}
        </div>`; }).join('');
    }
    async function cargaPvp() {
      if (pidiendo || !aLaVista || document.hidden) return; pidiendo = true;
      try { salas = await deSalas(base || DIRECTA); }
      catch { base = null; try { const j = await pide('/api/servers?online=1', 5000); salas = j.url ? await deSalas(j.url) : null; } catch { salas = null; } }
      pidiendo = false; pintaPvp();
    }
    fetch('mapas-reales.json').then(r => r.json()).then(j => { mapas = j.nombres || {}; if (salas) pintaPvp(); }).catch(() => {});
    new IntersectionObserver(l => { const si = l.some(x => x.isIntersecting), antes = aLaVista; aLaVista = si; if (si && !antes) cargaPvp(); }, { rootMargin: '500px' }).observe(pvp);
    document.addEventListener('visibilitychange', cargaPvp); setInterval(cargaPvp, 20000);
  }
})();

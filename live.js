/* Servidores Δ9-THC en vivo (lee /api/servers). Usado en portada y estadísticas. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cards = document.getElementById('liveServers');
  const pill = document.getElementById('server');

  function renderCards(data) {
    if (!cards) return;
    cards.innerHTML = data.servers.map(s => {
      const pct = s.maxPlayers ? Math.round(s.players / s.maxPlayers * 100) : 0;
      const names = s.list.slice(0, 6).map(p => `<li class="${p.member ? 'mem' : ''}">${p.member ? '<img src="img/thc-icon-160.png" alt="THC" title="Miembro Δ9">' : ''}${esc(p.name)}<span>${p.score}</span></li>`).join('');
      return `<div class="srv ${s.online ? '' : 'off'} ${s.main ? 'main' : ''}">
        <div class="srv-top"><span class="srv-dot"></span><b>${esc(s.label)}</b>${s.mode ? `<span class="srv-mode">${esc(s.mode)}</span>` : ''}</div>
        <p class="srv-name">${esc(s.name)}</p>
        <div class="srv-meta"><span>${s.online ? `Mapa <b>${esc(s.map || '—')}</b>` : 'Sin respuesta'}</span><span>${s.online ? `<b>${s.players}</b>/${s.maxPlayers ?? '?'} jugando` : ''}</span></div>
        <div class="srv-bar"><i style="width:${pct}%"></i></div>
        ${names ? `<ul class="srv-list">${names}</ul>` : `<p class="srv-empty">${s.online ? (s.bots ? `Solo bots (${s.bots}) · ¡entra a jugar!` : 'Vacío · ¡sé el primero!') : 'El servidor no aparece en el listado ahora.'}</p>`}
        <div class="srv-foot"><code>${esc(s.address)}</code><a class="srv-btn" href="${esc(s.connect)}">▶ Entrar</a></div>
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
      <span class="addr">${esc(main.address)}</span>
      <a class="btn" href="${esc(main.connect)}">▶ Entrar</a>`;
  }

  function renderMembers(data) {
    const box = document.getElementById('liveMembers');
    if (!box) return;
    const online = data.servers.flatMap(s => s.list.filter(p => p.member).map(p => ({ ...p, server: s.label, connect: s.connect })));
    box.hidden = !online.length;
    box.innerHTML = online.length ? `<b><span class="dot"></span>Miembros Δ9 en línea</b>` + online.map(p =>
      `<a href="${esc(p.connect)}" class="lm"><img src="img/thc-icon-160.png" alt="">${esc(p.name)}<small>${esc(p.server)}</small></a>`).join('') : '';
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

  async function load() {
    try {
      const r = await fetch('/api/servers', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const data = await r.json();
      renderCards(data); renderPill(data); renderMembers(data); renderSum(data);
      const up = document.getElementById('liveUpdated');
      if (up) up.textContent = 'Actualizado ' + new Date(data.updated).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      if (cards && !cards.children.length) cards.innerHTML = '<p class="srv-empty">No se pudo consultar el estado de los servidores.</p>';
    }
  }
  load();
  setInterval(load, 60000);
})();

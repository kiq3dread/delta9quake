/* Delta9 Quake · página de estadísticas
   Lee stats.json (mismo repo). Para actualizar los datos basta con reemplazar ese archivo. */
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = n => String(n).replace(/\^\d/g, '');           // quita colores de Quake (^1, ^7…)
  const nf = n => Number(n).toLocaleString('es-CL');
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const MODES = { all: 'Todos', ca: 'CA', ffa: 'FFA', tdm: 'TDM', ctf: 'CTF' };
  const COLORS = ['#ff5a1f','#4ea1ff','#3ecf8e','#ffb020','#b06cff','#ff4d8d','#20c5c5','#8f9cff'];

  let D, tab = 'ranking', mode = 'all', q = '', memberNames = new Set();

  const color = name => { let h = 0; for (const c of clean(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
  const avatar = name => `<span class="av" style="background:${color(name)}">${esc(clean(name).replace(/[^\p{L}\p{N}]/gu,'').slice(0,2).toUpperCase() || '?')}</span>`;
  const ago = iso => {
    const m = Math.round((new Date(D.updated) - new Date(iso)) / 60000);
    if (m < 60) return `hace ${m} min`;
    const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`;
    const d = Math.round(h / 24); return d === 1 ? 'hace 1 día' : `hace ${d} días`;
  };
  const fmtDate = iso => new Date(iso).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const match = name => !q || clean(name).toLowerCase().includes(q);

  async function load() {
    try {
      const r = await fetch('stats.json?v=' + Date.now());
      D = await r.json();
      memberNames = new Set(D.members.map(m => m.name));
    } catch (e) {
      $('#panel').innerHTML = empty().replace('Sin resultados', 'No se pudo cargar stats.json'); return;
    }
    header(); render();
  }

  function header() {
    const s = D.server;
    if (!$('#server').dataset.live) $('#server').innerHTML = (s.online == null ? '' : `<span class="dot ${s.online ? '' : 'off'}"></span>
      <span>${s.online ? `${s.players}/${s.maxPlayers} jugando · <b>${esc(s.map)}</b>` : 'Servidor offline'}</span>`) + `
      <span class="addr">${esc(s.address)}</span>
      <a class="btn" href="${esc(s.steamUrl)}">▶ Entrar</a>`;
    $('#season').textContent = D.sample ? `${D.season.name} · en vivo` : D.season.name;
    $('#updated').textContent = `${D.server.name} · actualizado ${fmtDate(D.updated)}`;

    const P = D.players, M = D.matches;
    const rounds = M.reduce((a, m) => a + (m.scoreRed || 0) + (m.scoreBlue || 0), 0);
    $('#kpis').innerHTML = [
      ['Jugadores', P.length], ['Partidas', M.length], ['Rondas', nf(rounds)], ['Miembros', D.members.length]
    ].map(([k, v]) => `<div class="kpi"><small>${k}</small><strong>${v}</strong></div>`).join('');

    const top = P[0];
    const best = (w) => P.reduce((a, p) => p.weapons[w].acc > a.weapons[w].acc ? p : a);
    const dmg = P.reduce((a, p) => p.dmgPerRound > a.dmgPerRound ? p : a);
    const kd = P.reduce((a, p) => p.kills / p.deaths > a.kills / a.deaths ? p : a);
    const items = [
      ['#1 del ranking', top.name, nf(top.elo) + (D.sample ? ' ELO' : ' rating')],
      ['Mejor LG', best('lg').name, best('lg').weapons.lg.acc + '%'],
      ['Mejor rail', best('rg').name, best('rg').weapons.rg.acc + '%'],
      ['Mejor rocket', best('rl').name, best('rl').weapons.rl.acc + '%'],
      ['Más daño por ronda', dmg.name, dmg.dmgPerRound],
      ['Mejor K/D', kd.name, (kd.kills / kd.deaths).toFixed(2)],
      ['Última partida', M[0].map, MODES[M[0].mode]],
    ].map(([k, n, v]) => `<span><img src="img/thc-icon-160.png" alt=""><b>${k}</b> <i>${esc(clean(n))}</i> ${esc(v)}</span>`).join('');
    $('#ticker').innerHTML = items + items;
    $('#sampleNote').innerHTML = D.sample ? '⚠ Datos de ejemplo. Se reemplazan automáticamente cuando el servidor/bot actualice stats.json.'
      : D.source ? `Fuente: <a href="${esc(D.source.url)}" target="_blank" rel="noopener" style="color:var(--green)">${esc(D.source.name)}</a> · ${esc(D.source.note || '')}` : '';
  }

  function filters(show) {
    $('#modeFilter').innerHTML = show ? Object.entries(MODES).map(([k, v]) =>
      `<button class="chip ${k === mode ? 'active' : ''}" data-mode="${k}">${v}</button>`).join('') : '';
  }

  /* ---------- Ranking ---------- */
  function ranking() {
    filters(false);
    const min = D.season.minRounds || 0;
    const rows = D.players.filter(p => p.rounds >= min).sort((a, b) => (b.elo || 0) - (a.elo || 0));
    const shown = rows.map((p, i) => ({ p, i })).filter(({ p }) => match(p.name));
    if (!shown.length) return empty();
    return `<table><thead><tr><th>#</th><th>Jugador</th><th>G–P</th><th class="hide-sm">% Ganados</th>
      <th class="hide-sm">Últimos 5</th><th class="hide-sm">K/D</th><th>Daño/ronda</th><th>${D.sample ? 'ELO' : 'Rating'}</th></tr></thead><tbody>${
      shown.map(({ p, i }) => {
        const g = p.wins + p.losses, diff = i ? rows[i - 1].elo - p.elo : 0;
        const delta = p.eloDelta ? `<span class="${p.eloDelta > 0 ? 'up' : 'down'}">${p.eloDelta > 0 ? '▲' : '▼'}${Math.abs(p.eloDelta)}</span>` : '';
        return `<tr data-player="${p.id}">
          <td class="pos">${i + 1}</td>
          <td><div class="pl">${avatar(p.name)}<div><b>${esc(clean(p.name))}</b>${memberNames.has(p.name) ? '<img class="clanbadge" src="img/thc-icon-160.png" alt="THC" title="Miembro THC Δ9">' : ''}${p.country ? `<span class="flag">${esc(p.country)}</span>` : ''} ${delta}<small>Jugó ${ago(p.lastPlayed)}</small></div></div></td>
          <td><span class="w">${p.wins}</span>–<span class="l">${p.losses}</span></td>
          <td class="hide-sm">${pct(p.wins, g)}%</td>
          <td class="hide-sm"><span class="l5">${p.last5.map(r => `<i class="${r}"></i>`).join('')}</span></td>
          <td class="hide-sm">${(p.kills / p.deaths).toFixed(2)}</td>
          <td>${p.dmgPerRound}</td>
          <td><div class="elo">${p.elo ? nf(p.elo) : '—'}<small>${i ? (diff ? '−' + diff + ' del #' + i : 'igual al #' + i) : 'el primero'}</small></div></td>
        </tr>`; }).join('')}</tbody></table>`;
  }

  /* ---------- Partidas ---------- */
  function partidas() {
    filters(true);
    const list = D.matches.filter(m => (mode === 'all' || m.mode === mode) &&
      (!q || [...m.red, ...m.blue].some(x => match(x.name))));
    if (!list.length) return empty();
    const names = t => t.slice(0, 3).map(x => esc(clean(x.name))).join(', ') + (t.length > 3 ? ` +${t.length - 3}` : '');
    const tbl = (t, title, cls) => `<div><h4 class="${cls}" style="font:700 .7rem var(--display);letter-spacing:.12em;margin-bottom:.3rem">${title}</h4>
      <table><thead><tr><th>Jugador</th><th></th><th>K</th><th>D</th><th>Daño</th></tr></thead><tbody>${
      t.map(x => `<tr><td>${esc(clean(x.name))}</td><td></td><td>${x.kills}</td><td>${x.deaths}</td><td>${nf(x.dmg)}</td></tr>`).join('')}</tbody></table></div>`;
    return `<div class="matches">${list.map(m => {
      const ffa = m.mode === 'ffa';
      return `<div class="match" data-match="${m.id}">
        <span class="mode ${m.mode}">${MODES[m.mode]}</span>
        <span class="team red">${ffa ? 'Ganador: ' + esc(clean(m.red[0].name)) : names(m.red)}</span>
        <span class="score">${ffa ? `<span class="r">${m.scoreRed}</span>` : `<span class="r">${m.scoreRed}</span><span style="color:var(--dim)">:</span><span class="b">${m.scoreBlue}</span>`}</span>
        <span class="team">${ffa ? m.red.length + ' jugadores' : names(m.blue)}</span>
        <span class="mmeta"><b>${esc(m.map)}</b>${fmtDate(m.date)}${m.duration ? ' · ' + Math.round(m.duration / 60) + ' min' : ''}${m.server ? '<br>' + esc(m.server) : ''}</span>
        <div class="mdetail">${ffa ? tbl(m.red, 'Clasificación', '') : tbl(m.red, 'Rojo', 'l') + tbl(m.blue, 'Azul', '')}
          <p style="grid-column:1/-1;font-size:.78rem;color:var(--muted)">MVP: <b style="color:var(--accent2)">${esc(clean(m.mvp))}</b>${m.url ? ` · <a href="${esc(m.url)}" target="_blank" rel="noopener" style="color:var(--green)">Ver en QLStats ↗</a>` : ''}</p></div>
      </div>`; }).join('')}</div>`;
  }

  /* ---------- Armas ---------- */
  function armas() {
    filters(false);
    const P = D.players.filter(p => match(p.name));
    if (!P.length) return empty();
    return `<div class="grid-cards">${Object.entries(D.weaponNames).map(([w, label]) => {
      const top = [...P].sort((a, b) => b.weapons[w].acc - a.weapons[w].acc).slice(0, 6);
      const avg = (P.reduce((a, p) => a + p.weapons[w].acc, 0) / P.length).toFixed(1);
      return `<div class="wcard"><h3>${label}<span>${w.toUpperCase()}</span></h3>
        ${top.map((p, i) => `<div class="wrow"><span class="n">${i + 1}. ${esc(clean(p.name))}</span>
          <span class="v"><span class="bar"><i style="width:${Math.min(100, p.weapons[w].acc * 1.6)}%"></i></span>${p.weapons[w].acc.toFixed(1)}%</span></div>`).join('')}
        <div class="wrow" style="border-top:1px solid var(--line);margin-top:.4rem;padding-top:.6rem"><span class="n">Promedio servidor</span><span class="v">${avg}%</span></div>
      </div>`; }).join('')}</div>`;
  }

  /* ---------- Miembros (bot) ---------- */
  function miembros() {
    filters(false);
    const list = D.members.filter(m => match(m.name));
    if (!list.length) return empty();
    return `<div class="mem">${list.map(m => {
      const span = m.xpNext ? m.xpNext - m.xpLevelStart : 1;
      const prog = m.xpNext ? pct(m.xp - m.xpLevelStart, span) : 100;
      const p = D.players.find(x => x.name === m.name);
      return `<div class="mcard" ${p ? `data-player="${p.id}"` : ''}>
        <div class="mtop">${avatar(m.name)}<div><b>${esc(clean(m.name))}</b><img class="clanbadge" src="img/thc-icon-160.png" alt="THC" title="Miembro THC Δ9">
          <div style="display:flex;gap:.3rem;margin-top:.25rem"><span class="tag role">${esc(m.role)}</span>${m.verified ? '<span class="tag ok">Verificado</span>' : '<span class="tag">Pendiente</span>'}</div></div>
          <div class="lvl">${m.level}<small>${esc(m.levelName)}</small></div></div>
        <div class="xp"><i style="width:${prog}%"></i></div>
        <div class="mfoot"><span>${nf(m.xp)} XP${m.xpNext ? ' / ' + nf(m.xpNext) : ' · nivel máximo'}</span><span>Inscrito ${new Date(m.joined).toLocaleDateString('es-CL')}</span></div>
      </div>`; }).join('')}</div>`;
  }

  /* ---------- Niveles (IA) ---------- */
  function niveles() {
    filters(false);
    const M = D.members, L = D.levels;
    const count = l => M.filter(m => m.level === l).length;
    const tiers = {};
    M.forEach(m => tiers[m.aiTier] = (tiers[m.aiTier] || 0) + 1);
    const maxT = Math.max(...Object.values(tiers));
    const avgLvl = (M.reduce((a, m) => a + m.level, 0) / M.length).toFixed(1);
    const verified = M.filter(m => m.verified).length;
    return `<div class="levels">
      <div class="lcol"><h3>Escalera de niveles</h3><div class="ladder">${[...L].reverse().map(l =>
        `<div class="rung"><span class="n">${l.level}</span><span>${esc(l.name)}</span><span class="c">${nf(l.minXp)} XP</span><span class="cnt">${count(l.level)}</span></div>`).join('')}</div></div>
      <div class="lcol"><h3>Perfil de juego (bot IA)</h3><div class="dist">${Object.entries(tiers).sort((a, b) => b[1] - a[1]).map(([t, n]) =>
        `<div class="drow"><span>${esc(t)}</span><span class="track"><i style="width:${n / maxT * 100}%"></i></span><span>${n}</span></div>`).join('')}</div>
        <div class="kpis" style="grid-template-columns:repeat(3,1fr);margin-top:1.4rem">
          <div class="kpi"><small>Inscritos</small><strong>${M.length}</strong></div>
          <div class="kpi"><small>Verificados</small><strong>${verified}</strong></div>
          <div class="kpi"><small>Nivel prom.</small><strong>${avgLvl}</strong></div></div>
        <div class="aibox"><b>Cómo funciona:</b> el bot de IA suma XP por partidas jugadas, rondas ganadas y precisión, y clasifica el estilo de cada miembro (Precisión, Agresivo, Táctico…) según sus estadísticas. Los miembros se inscriben a través del bot.</div>
      </div></div>`;
  }

  const empty = () => '<div class="empty"><img src="img/thc-icon-160.png" alt="">Sin resultados</div>';
  const VIEWS = { ranking, partidas, armas, miembros, niveles };
  function render() { $('#panel').innerHTML = VIEWS[tab](); }

  /* ---------- Perfil ---------- */
  function profile(id) {
    const p = D.players.find(x => x.id === +id); if (!p) return;
    const g = p.wins + p.losses, m = D.members.find(x => x.name === p.name);
    const recent = D.matches.filter(x => [...x.red, ...x.blue].some(y => y.name === p.name)).slice(0, 5);
    $('#playerBody').innerHTML = `
      <div class="pp-head">${avatar(p.name)}<div><h2>${esc(clean(p.name))}</h2>
        <span class="sub">${m ? `Nivel ${m.level} · ${esc(m.levelName)} · ` : ''}Jugó ${ago(p.lastPlayed)}${p.rankCA ? ` · #${p.rankCA} CA en su región` : ''}${p.qlstats ? ` · <a href="${esc(p.qlstats)}" target="_blank" rel="noopener" style="color:var(--green)">QLStats ↗</a>` : ''}</span></div>
        <button class="x" aria-label="Cerrar">✕</button></div>
      <div class="pp-stats">
        <div><small>${D.sample ? 'ELO' : 'Rating'}</small><strong>${p.elo ? nf(p.elo) : '—'}</strong></div>
        <div><small>Ganados</small><strong>${pct(p.wins, g)}%</strong></div>
        <div><small>K/D</small><strong>${(p.kills / p.deaths).toFixed(2)}</strong></div>
        <div><small>Daño/ronda</small><strong>${p.dmgPerRound}</strong></div></div>
      <div class="pp-body">
        <div><h4>Precisión por arma</h4>${Object.entries(p.weapons).map(([w, v]) =>
          `<div class="wrow"><span class="n">${D.weaponNames[w]}</span><span class="v"><span class="bar"><i style="width:${Math.min(100, v.acc * 1.6)}%"></i></span>${v.acc.toFixed(1)}%</span></div>`).join('')}</div>
        <div><h4>Últimas partidas</h4>${recent.length ? recent.map(x => {
          const me = [...x.red, ...x.blue].find(y => y.name === p.name);
          return `<div class="wrow"><span class="n"><span class="mode ${x.mode}" style="padding:.1rem .35rem;margin-right:.4rem">${MODES[x.mode]}</span>${esc(x.map)}</span><span class="v">${me.kills}/${me.deaths}</span></div>`; }).join('')
          : '<p class="sub">Sin partidas recientes</p>'}
          <h4 style="margin-top:1rem">Totales</h4>
          <div class="wrow"><span class="n">Partidas</span><span class="v">${nf(g)}</span></div>
          <div class="wrow"><span class="n">Kills</span><span class="v">${nf(p.kills)}</span></div></div>
      </div>`;
    $('#player').showModal();
  }

  /* ---------- Eventos ---------- */
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === b));
    tab = b.dataset.tab; history.replaceState(null, '', '#' + tab); render();
  });
  $('#modeFilter').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { mode = c.dataset.mode; render(); } });
  $('#q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
  $('#panel').addEventListener('click', e => {
    const m = e.target.closest('.match'); if (m) return m.classList.toggle('open');
    const p = e.target.closest('[data-player]'); if (p) profile(p.dataset.player);
  });
  $('#player').addEventListener('click', e => { if (e.target.id === 'player' || e.target.closest('.x')) $('#player').close(); });

  window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (VIEWS[t] && t !== tab) document.querySelector(`.tab[data-tab="${t}"]`).click(); });
  const h = location.hash.slice(1);
  if (VIEWS[h]) { tab = h; document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === h)); }
  load();
})();

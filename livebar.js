/* Barra de estado en vivo (servidores) para las paginas internas: estadisticas y Bot Training.
   Misma barra que la portada; se inserta sola arriba de todo y se actualiza cada minuto. */
(() => {
  const puesta = document.getElementById('liveBar');      // las páginas la traen vacía, para que al llenarse no empuje el contenido
  if (puesta && puesta.firstElementChild) return;
  const css = `.livebar *{box-sizing:border-box}.lb-item{flex-direction:row!important;line-height:1!important;font-family:'JetBrains Mono',monospace}.lb-item>span,.lb-item>a{display:inline-block;white-space:nowrap}.livebar{position:relative;z-index:6;height:34px;display:flex;align-items:stretch;overflow:hidden;background:linear-gradient(180deg,#07090b,#0c0f12);border-bottom:1px solid rgba(74,222,107,.35);font:500 .72rem 'JetBrains Mono',monospace;letter-spacing:.06em;color:#c9d1c9;box-shadow:0 0 18px -6px rgba(74,222,107,.5)}
.livebar::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px);z-index:2}
.livebar::after{content:"";position:absolute;top:0;bottom:0;width:120px;left:-120px;pointer-events:none;z-index:2;background:linear-gradient(90deg,transparent,rgba(74,222,107,.18),transparent);animation:lb-sweep 6s linear infinite}
.lb-head{position:relative;z-index:3;flex:none;display:flex;align-items:center;gap:.55rem;padding:0 1rem 0 1.1rem;background:linear-gradient(90deg,#0f1a12,#0c120e);border-right:1px solid rgba(74,222,107,.35);clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%);padding-right:1.4rem}
.lb-head .lb-live{font:700 .66rem var(--display,'Chakra Petch',sans-serif);letter-spacing:.22em;color:#fff;background:var(--accent,#de3424);padding:.12rem .45rem;border-radius:2px;box-shadow:0 0 12px rgba(222,52,36,.6);animation:lb-blink 1.6s steps(1) infinite}
.lb-head b{color:var(--green,#4ade6b);font-weight:700;text-shadow:0 0 8px rgba(74,222,107,.7)}
.lb-track{position:relative;flex:1;overflow:hidden;mask-image:linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent)}
.lb-run{display:flex;width:max-content;height:100%;animation:lb-scroll 38s linear infinite}
.livebar:hover .lb-run{animation-play-state:paused}
.lb-item{display:flex;align-items:center;gap:.5rem;padding:0 1.6rem;white-space:nowrap;border-right:1px dashed rgba(255,255,255,.08)}
.lb-item .lbd{width:8px;height:8px;border-radius:50%;background:var(--green,#4ade6b);box-shadow:0 0 0 0 rgba(74,222,107,.7);animation:lb-ping 1.8s ease-out infinite}
.lb-item.off .lbd{background:#ff4d5e;animation:none;box-shadow:0 0 8px rgba(255,77,94,.8)}
.lb-item.nd .lbd{background:#8b919b;animation:none}
.lb-item .lbn{color:#fff;font-weight:700;text-transform:uppercase}
.lb-item .lbst{font-weight:700;letter-spacing:.14em}
.lb-item .lbst.on{color:var(--green,#4ade6b);text-shadow:0 0 8px rgba(74,222,107,.6)}
.lb-item .lbst.off{color:#ff4d5e;text-shadow:0 0 8px rgba(255,77,94,.6)}
.lb-item .lbst.nd{color:#8b919b}
.lb-item .lbk{color:#7d8790}
.lb-item .lbv{color:var(--accent2,#ff9a3d);font-weight:700}
.lb-item.mem .lbv{color:var(--green,#4ade6b)}
.lb-item a.lbgo{color:var(--green,#4ade6b);border:1px solid rgba(74,222,107,.45);padding:.05rem .45rem;border-radius:3px}
.lb-item a.lbgo:hover{background:rgba(74,222,107,.15)}
@keyframes lb-scroll{to{transform:translateX(-50%)}}
@keyframes lb-sweep{to{left:100%}}
@keyframes lb-ping{0%{box-shadow:0 0 0 0 rgba(74,222,107,.7)}80%,100%{box-shadow:0 0 0 7px rgba(74,222,107,0)}}
@keyframes lb-blink{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){.lb-run,.livebar::after,.lb-item .lbd,.lb-head .lb-live{animation:none}}
@media(max-width:560px){.lb-head .lb-txt{display:none}.lb-run{animation-duration:26s}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const bar = puesta || document.createElement('div');
  bar.className = 'livebar'; bar.id = 'liveBar'; bar.setAttribute('aria-label', 'Estado de los servidores en vivo');
  bar.innerHTML = '<div class="lb-head"><span class="lb-live">LIVE</span><span class="lb-txt">Jugadores <b id="lbTotal">—</b></span></div>' +
    '<div class="lb-track"><div class="lb-run" id="lbRun"><span class="lb-item nd"><span class="lbd"></span><span class="lbst nd">CONECTANDO…</span></span></div></div>';
  if (!puesta) document.body.prepend(bar);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function render(data) {
    const run = document.getElementById('lbRun'), tot = document.getElementById('lbTotal');
    const players = data.servers.reduce((a, s) => a + (s.players || 0), 0);
    const on = data.servers.filter(s => s.online).length;
    tot.textContent = data.servers.some(s => !s.unknown) ? `${players} · ${on}/${data.servers.length} ON` : '—';
    const items = data.servers.map(s => {
      const nd = s.unknown, cls = s.online ? '' : nd ? 'nd' : 'off';
      const stt = s.online ? '<span class="lbst on">ONLINE</span>' : nd ? '<span class="lbst nd">SIN DATOS</span>' : '<span class="lbst off">OFFLINE</span>';
      const mem = (s.list || []).filter(p => p.member).length;
      const det = s.online ? `<span class="lbk">MAPA</span><span class="lbv">${esc(s.map || '—')}</span><span class="lbk">JUGADORES</span><span class="lbv">${s.players}/${s.maxPlayers ?? '?'}</span>${mem ? `<span class="lbk">Δ9</span><span class="lbv">${mem}</span>` : ''}<a class="lbgo" href="${esc(s.connect)}">▶ ENTRAR</a>` : '';
      return `<span class="lb-item ${cls} ${mem ? 'mem' : ''}"><span class="lbd"></span><span class="lbn">${esc(s.label)}</span>${stt}${det}</span>`;
    }).join('');
    run.innerHTML = items + items + items + items;
  }
  async function load() {
    try {
      let r = await fetch('/api/servers', { cache: 'no-store' }).catch(() => null);
      if (!r || !r.ok) r = await fetch('https://www.delta9quake.com/api/servers', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      render(await r.json());
    } catch (e) {
      render({ servers: [{ label: 'Multi-Mod', unknown: true }, { label: 'Multi-Mod 2', unknown: true }, { label: 'Multi-Mod 3', unknown: true }, { label: 'Rocket Arena 3 · Público', unknown: true }, { label: 'Bot Training', unknown: true }, { label: 'Privado', unknown: true }] });
    }
  }
  load(); setInterval(load, 60000);
})();

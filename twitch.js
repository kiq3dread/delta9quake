/* Twitch de cada jugador (api/canal.js). Da el ítem del menú de Steam, la ventana para agregarlo y el enlace del perfil.
   Lo usan stats.html y sesion.js (Bot Training y Simulador). Se abre con cualquier elemento que tenga data-twitch. */
window.D9TW = (() => {
  const ICONO = '<svg class="tw-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.3 1 1.5 5.3V20h5v3h3l3-3h4.2l5.8-5.8V1H4.3Zm16.2 12.3L17 16.8h-5l-3 3v-3H4.8V3h15.7v10.3ZM17 7v5.6h-2V7h2Zm-5.2 0v5.6h-2V7h2Z"/></svg>';
  const NICK = /^[a-z0-9][a-z0-9_]{3,24}$/i, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const limpiar = v => String(v).trim().replace(/^(https?:\/\/)?((www|m)\.)?twitch\.tv\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  let canales = {}, yo = null, d = null;
  try { const u = JSON.parse(sessionStorage.d9tw || 'null'); if (u && Date.now() - u.t < 120000) canales[u.sh] = u.canal; } catch {}      // la lista llega con hasta 1 min de retraso: lo recién guardado manda
  const avisa = () => { pintarMenu(); dispatchEvent(new Event('d9twitch')); };
  const lista = fetch('/api/canal').then(r => r.ok ? r.json() : null).then(j => { if (j && j.canales) { canales = {...j.canales, ...canales}; avisa(); } }).catch(() => {});
  const de = sh => sh && NICK.test(canales[sh] || '') ? canales[sh] : null;

  const st = document.createElement('style'); st.textContent = `
  .tw-ic{width:16px;height:16px;flex:none}
  .stm-menu a[data-twitch]{cursor:pointer}.stm-menu a[data-twitch] .tw-ic{color:#a970ff}
  .stm-menu a[data-twitch] span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:170px}.stm-menu a[data-twitch] .tw-n{text-transform:none;letter-spacing:.03em;color:#dfe9f2}
  .tw-l{display:inline-flex;align-items:center;gap:.4rem;margin-top:.5rem;padding:.3rem .65rem;border-radius:99px;border:1px solid rgba(169,112,255,.5);background:rgba(145,70,255,.14);color:#d9c2ff;font:600 .82rem var(--body,Inter,sans-serif);text-decoration:none;max-width:100%}
  .tw-l:hover{background:#9146ff;border-color:#9146ff;color:#fff}.tw-l b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tw-l.tw-mas{border-style:dashed;background:none;cursor:pointer}
  .tw-d{width:min(420px,calc(100vw - 24px));margin:auto;padding:0;border:1px solid rgba(169,112,255,.5);border-radius:12px;background:#0e1014;color:#ecebe7;box-shadow:0 24px 60px -10px #000}
  .tw-d::backdrop{background:rgba(0,0,0,.72)}
  .tw-d form{padding:1.1rem 1.2rem 1.2rem;display:grid;gap:.75rem}
  .tw-d h2{margin:0;display:flex;align-items:center;gap:.55rem;font:700 1.05rem var(--display,sans-serif);letter-spacing:.04em}.tw-d h2 .tw-ic{width:22px;height:22px;color:#a970ff}
  .tw-d p{margin:0;font-size:.88rem;line-height:1.5;color:#a9adb5}
  .tw-d label{display:flex;align-items:center;border:1px solid #30363f;border-radius:8px;background:#07080a;overflow:hidden}.tw-d label:focus-within{border-color:#a970ff}
  .tw-d label span{padding:0 0 0 .8rem;color:#8b919b;font-size:.95rem}
  .tw-d input{flex:1;min-width:0;padding:.75rem .8rem .75rem .1rem;border:0;outline:0;background:none;color:#fff;font:600 1rem var(--body,Inter,sans-serif)}
  .tw-d .tw-e{min-height:1.3em;color:#ff8a7a}.tw-d .tw-b{display:flex;gap:.5rem;flex-wrap:wrap}
  .tw-d button{min-height:42px;padding:.5rem 1rem;border-radius:8px;border:1px solid #30363f;background:none;color:#ecebe7;font:700 .78rem var(--display,sans-serif);letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
  .tw-d button[value=si]{background:#9146ff;border-color:#9146ff;color:#fff}.tw-d button[data-q]{margin-left:auto;color:#ff8a7a}.tw-d button:disabled{opacity:.55;cursor:default}`;
  document.head.appendChild(st);

  const dentro = () => { const n = de(yo); return ICONO + (n ? `<span>Twitch: <span class="tw-n">${esc(n)}</span></span>` : '<span>Agregar Twitch</span>'); };
  const item = () => `<a href="#" data-twitch role="menuitem">${dentro()}</a>`;
  function pintarMenu() { document.querySelectorAll('.stm-menu a[data-twitch]').forEach(a => { a.innerHTML = dentro(); }); }
  // en el perfil: el enlace al canal; en el propio, sin canal, el botón para agregarlo
  const perfil = (sh, mio) => { const n = de(sh);
    return n ? `<div><a class="tw-l" href="https://www.twitch.tv/${encodeURIComponent(n)}" target="_blank" rel="noopener nofollow ugc" title="Ver su canal de Twitch">${ICONO}<b>${esc(n)}</b></a></div>` : mio ? `<div><a class="tw-l tw-mas" href="#" data-twitch>${ICONO}<b>Agregar mi Twitch</b></a></div>` : ''; };

  function abrir() {
    if (!d) {
      d = document.createElement('dialog'); d.className = 'tw-d'; d.setAttribute('aria-labelledby', 'tw-t');
      d.innerHTML = `<form method="dialog"><h2 id="tw-t">${ICONO}Tu cuenta de Twitch</h2><p>Escribe tu nick o pega el enlace de tu canal. Se verá en tu perfil de Delta 9, con un enlace para que te sigan.</p>
        <label><span>twitch.tv/</span><input name="canal" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="tu_nick" aria-label="Nick de Twitch"></label>
        <p class="tw-e" role="alert"></p><div class="tw-b"><button value="si">Guardar</button><button type="button" data-c>Cancelar</button><button type="button" data-q>Quitar</button></div></form>`;
      document.body.append(d);
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-c]')) d.close(); else if (e.target.closest('[data-q]')) guardar(''); });
      d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const n = limpiar(d.querySelector('input').value); if (!NICK.test(n)) return error('Ese nick no es válido: usa de 4 a 25 letras, números o guion bajo.'); guardar(n); });
    }
    const n = de(yo); d.querySelector('input').value = n || ''; d.querySelector('[data-q]').hidden = !n; error(''); d.showModal(); d.querySelector('input').select();
  }
  const error = t => { d.querySelector('.tw-e').textContent = t; };
  async function guardar(canal) {
    const bs = d.querySelectorAll('button'); bs.forEach(b => b.disabled = true); error('');
    try {
      const r = await fetch('/api/canal', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({canal})}), j = await r.json().catch(() => ({}));
      if (!r.ok) error(r.status === 401 ? 'Tu sesión venció: entra de nuevo con Steam.' : r.status === 403 || r.status === 400 ? `No se guardó: ${j.error || 'revisa el nick'}.` : 'No se pudo guardar. Intenta de nuevo en un rato.');
      else { await lista; canales[yo = j.sh] = j.canal || ''; try { sessionStorage.d9tw = JSON.stringify({sh: j.sh, canal: j.canal || '', t: Date.now()}); } catch {} avisa(); d.close(); }
    } catch { error('No se pudo conectar. Revisa tu conexión o desactiva el bloqueador de anuncios en esta página.'); }
    bs.forEach(b => b.disabled = false);
  }
  document.addEventListener('click', e => { const a = e.target.closest('[data-twitch]'); if (a) { e.preventDefault(); abrir(); } });
  return {item, perfil, soy: sh => { yo = sh || null; pintarMenu(); }};
})();

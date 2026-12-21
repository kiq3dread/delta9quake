/* Sesión de Steam en el encabezado (Bot Training y Simulador): el mismo ícono y menú de Estadísticas.
   Sin sesión: botón para entrar con Steam, que vuelve a la misma página. Con sesión: avatar con "Mi perfil" y "Cerrar sesión".
   Si /api/steam/me no responde, queda el botón de entrar. En la ventana pequeña del simulador (?mini=1) no hace nada. */
(() => {
  const gut = document.querySelector('header.top .gut');
  if (!gut || document.getElementById('stm') || new URLSearchParams(location.search).get('mini') === '1') return;
  const css = `
.stm{margin-left:auto;flex:none;display:flex;align-items:center}
.stm-btn{display:inline-flex;align-items:center;gap:.5rem;padding:.42rem .75rem .42rem .45rem;border-radius:8px;border:1px solid rgba(102,192,244,.45);
  background:linear-gradient(180deg,#1b2838,#121a24);color:#dfe9f2;font:700 .7rem var(--display);letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;
  box-shadow:0 0 14px -6px rgba(102,192,244,.7);transition:border-color .15s,box-shadow .15s}
.stm-btn:hover{border-color:#66c0f4;box-shadow:0 0 18px -4px rgba(102,192,244,.9);color:#fff}
.stm-btn .sl{width:22px;height:22px;flex:none}
.stm-user{position:relative;display:inline-flex;align-items:center}
.stm-av{display:inline-flex;align-items:center;gap:.3rem;padding:.2rem .35rem .2rem .2rem;border-radius:8px;border:1px solid rgba(102,192,244,.35);background:linear-gradient(180deg,#1b2838,#121a24);color:#9fb8cc;cursor:pointer;transition:border-color .15s,box-shadow .15s}
.stm-av:hover,.stm-av[aria-expanded="true"]{border-color:#66c0f4;box-shadow:0 0 14px -4px rgba(102,192,244,.8);color:#fff}
.stm-av .sav{width:30px;height:30px;margin:0}
.stm-car{width:10px;height:6px;transition:transform .15s}
.stm-av .who2{display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;max-width:130px;margin:0 .15rem}
.stm-av .who2 b{max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 .74rem var(--display);letter-spacing:.06em;color:#dfe9f2}
.stm-av .who2 small{font:600 .58rem var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#66c0f4}
.stm-av .who2 small.mb{color:var(--green)}
/* el nombre junto al avatar solo cuando hay espacio; si no, va dentro del menú de usuario */
@media (max-width:1700px){.stm-av .who2{display:none}}
.stm-av[aria-expanded="true"] .stm-car{transform:rotate(180deg)}
.stm-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:50;min-width:210px;padding:.35rem;border-radius:10px;border:1px solid rgba(102,192,244,.4);background:#0e1218;box-shadow:0 18px 40px -12px rgba(0,0,0,.85),0 0 20px -8px rgba(102,192,244,.55)}
.stm-menu[hidden]{display:none}
header.top.stm-open{z-index:10001}
.stm-who{display:flex;flex-direction:column;gap:.15rem;padding:.55rem .7rem .6rem;border-bottom:1px solid var(--line);margin-bottom:.25rem}
.stm-who b{font:700 .8rem var(--display);letter-spacing:.06em;color:#dfe9f2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px}
.stm-who small{font:600 .58rem var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#66c0f4}
.stm-who small.mb{color:var(--green)}
.stm-menu a{display:flex;align-items:center;gap:.6rem;padding:.6rem .7rem;border-radius:7px;font:600 .74rem var(--display);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.stm-menu a svg{width:16px;height:16px;flex:none}
.stm-menu a:hover{color:var(--fg);background:rgba(102,192,244,.1)}
@media (max-width:1700px){.stm .stm-btn span{display:none}.stm .stm-btn{padding:.38rem}}
@media (max-width:860px){.stm{order:3;margin-left:-.9rem}}
.sav{display:inline-block;flex:none;width:20px;height:20px;border-radius:4px;object-fit:cover;vertical-align:middle;margin-right:.4rem;background:#1b2838;
  box-shadow:0 0 0 1px rgba(102,192,244,.35)}
.sav.none{display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#1f3a52,#0f1923);color:#c7d5e0}
.sav.none svg{width:78%;height:78%}
@media (min-width:861px){header.top .nav{margin-right:0}header.top .brand{flex:none}}
@media (min-width:861px) and (max-width:1400px){header.top .nav a{padding:.5rem .55rem;letter-spacing:.07em}}
@media (min-width:861px) and (max-width:960px){header.top .nav a{padding:.5rem .4rem;letter-spacing:.02em}}
@media (min-width:1401px){header.top .nav a{padding:.5rem .48rem;letter-spacing:.06em}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'stm'; el.id = 'stm'; gut.appendChild(el);
  const STEAM = '<svg class="sl" viewBox="0 0 32 32" aria-hidden="true"><circle cx="21.2" cy="11.4" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="21.2" cy="11.4" r="2.3" fill="currentColor"/><path d="M17.4 14.6l-6.4 4.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="10.2" cy="20.4" r="3.6" fill="currentColor"/><path d="M2 17.2l6.6 2.7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const aca = ruta => `/api/steam/${ruta}?next=` + encodeURIComponent((location.pathname + location.hash).replace(/,/g, '%2C'));      // el login no acepta comas sueltas en la dirección
  function pintar(me) {
    const rol = me.member ? 'Miembro Δ9' : 'Steam', quien = `<b>${esc(me.name)}</b><small class="${me.member ? 'mb' : ''}">${rol}</small>`;
    el.innerHTML = me.logged
      ? `<div class="stm-user"><button type="button" class="stm-av" aria-haspopup="true" aria-expanded="false" title="${esc(me.name)} · ${rol}">
          ${me.avatar ? `<img class="sav" src="${esc(me.avatar)}" alt="" referrerpolicy="no-referrer">` : `<span class="sav none">${STEAM}</span>`}<span class="who2">${quien}</span><svg class="stm-car" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
        <div class="stm-menu" role="menu" hidden><div class="stm-who">${quien}</div>
          <a href="stats.html#yo" role="menuitem"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>Mi perfil</a>
          ${window.D9TW ? D9TW.item() : ''}
          <a data-ruta="logout" href="${aca('logout')}" role="menuitem"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.3 7.3a8 8 0 1 0 11.4 0"/></svg>Cerrar sesión</a>
        </div></div>`
      : `<a class="stm-btn" data-ruta="login" href="${aca('login')}" title="Iniciar sesión con Steam" aria-label="Iniciar sesión con Steam">${STEAM}<span>Entrar con Steam</span></a>`;
  }
  const abrir = si => { const m = el.querySelector('.stm-menu'); if (!m) return; m.hidden = !si; m.previousElementSibling.setAttribute('aria-expanded', String(si)); gut.closest('header').classList.toggle('stm-open', si); };
  document.addEventListener('click', e => {
    const a = e.target.closest('#stm [data-ruta]'); if (a) a.href = aca(a.dataset.ruta);      // vuelve a lo que está viendo ahora
    if (e.target.closest('.stm-av')) abrir(el.querySelector('.stm-menu').hidden);
    else if (!e.target.closest('.stm-menu') || e.target.closest('a')) abrir(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });
  pintar({});
  fetch('/api/steam/me', {credentials: 'same-origin'}).then(r => r.ok ? r.json() : null).then(me => { if (me && me.logged) { if (window.D9TW) D9TW.soy(me.sh); pintar(me); } }).catch(() => {});
})();

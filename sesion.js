/* Sesión de Steam para todas las páginas. Primera parte, D9SES: quién entró. Segunda parte: el ícono del encabezado.
   D9SES.yo()       → lo que dice /api/steam/me, preguntado una vez por página y con dos reintentos. null: no se pudo saber (no es lo mismo que "sin sesión").
   D9SES.recuerda() → { n: nombre, a: foto, m: miembro } de la última vez, guardado en este navegador. Solo para dibujar mientras llega la respuesta: no abre nada.
   Un enlace con data-ses vuelve a cargar la página (para "Reintentar"). */
(() => {
  if (window.D9SES) return;
  const K = 'd9-sesion', espera = ms => new Promise(r => setTimeout(r, ms));
  const recuerda = () => { try { const o = JSON.parse(localStorage.getItem(K)); return o && typeof o.n === 'string' ? {n: o.n, a: typeof o.a === 'string' ? o.a : null, m: !!o.m} : null; } catch { return null; } };
  const guarda = me => { try { if (me) localStorage.setItem(K, JSON.stringify({n: String(me.name || ''), a: me.avatar || null, m: !!me.member})); else localStorage.removeItem(K); } catch { /* sin memoria: igual funciona */ } };
  async function una() {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    try { const r = await fetch('/api/steam/me', {credentials: 'same-origin', cache: 'no-store', signal: c.signal}), j = r.ok ? await r.json() : null; if (!j || typeof j.logged !== 'boolean') throw 0; return j; } finally { clearTimeout(t); }
  }
  async function pregunta() {
    for (const ms of [0, 700, 2000]) { if (ms) await espera(ms); try { const me = await una(); guarda(me.logged ? me : null); return me; } catch { /* otra vez */ } }
    return null;
  }
  let p = null;
  // Opciones del menú para los admins del torneo (me.torneo, de /api/steam/me). La página se abre solo con su sesión: esto es nada más el acceso.
  const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const torneo = me => !me || !me.torneo ? '' : [['administracion', 'Administrar el torneo', '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'],
    ['simulador', 'Simulador del torneo', '<path d="M7 4l13 8-13 8z"/>'], ['administracion#ayuda', 'Ayuda admins', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.7M12 16.8v.2"/>']]
    .map(([h, t, d]) => `<a href="/torneo/${h}" role="menuitem">${ico(d)}${t}</a>`).join('');
  window.D9SES = {torneo, recuerda, yo: otra => p = otra || !p ? pregunta() : p};
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('a[href*="/api/steam/logout"]')) guarda(null);
    if (e.target.closest('[data-ses]')) { e.preventDefault(); location.reload(); }
  }, true);
})();
/* El ícono del encabezado (Portada, Bot Training y Simulador), igual al de Estadísticas.
   Sin sesión: botón para entrar con Steam, que vuelve a la misma página. Con sesión: avatar con "Mi perfil" y "Cerrar sesión".
   Mientras se pregunta, o si no se pudo saber, se ve la cuenta de la última vez. En la ventana pequeña del simulador (?mini=1) no hace nada. */
(() => {
  const portada = !document.querySelector('header.top .gut'), gut = document.querySelector('header.top .gut') || document.querySelector('header.top');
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
.stm-av .who2 small{font:600 .58rem var(--mono,ui-monospace,Consolas,monospace);letter-spacing:.1em;text-transform:uppercase;color:#66c0f4}
.stm-av .who2 small.mb{color:var(--green)}
/* el nombre junto al avatar solo cuando hay espacio; si no, va dentro del menú de usuario */
@media (max-width:1700px){.stm-av .who2{display:none}}
.stm-av[aria-expanded="true"] .stm-car{transform:rotate(180deg)}
.stm-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:50;min-width:210px;padding:.35rem;border-radius:10px;border:1px solid rgba(102,192,244,.4);background:#0e1218;box-shadow:0 18px 40px -12px rgba(0,0,0,.85),0 0 20px -8px rgba(102,192,244,.55)}
.stm-menu[hidden]{display:none}
header.top.stm-open{z-index:10001}
.stm-who{display:flex;flex-direction:column;gap:.15rem;padding:.55rem .7rem .6rem;border-bottom:1px solid var(--line);margin-bottom:.25rem}
.stm-who b{font:700 .8rem var(--display);letter-spacing:.06em;color:#dfe9f2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px}
.stm-who small{font:600 .58rem var(--mono,ui-monospace,Consolas,monospace);letter-spacing:.1em;text-transform:uppercase;color:#66c0f4}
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
.stm-esp{visibility:hidden}`
  + (portada ? `
header.top>.nav{margin-left:auto}header.top>.stm{margin-left:1.1rem}
@media (max-width:860px){header.top>.stm{margin-left:.55rem}}
@media (min-width:861px) and (max-width:1120px){header.top>.stm{margin-left:.7rem}}
@media (min-width:861px) and (max-width:960px){header.top>.nav{gap:.7rem}header.top>.stm{margin-left:.4rem}header.top>.brand{font-size:1.1rem}}
@media (max-width:560px){header.top{padding-left:.8rem;padding-right:.8rem}}
@media (max-width:460px){header.top>.brand{font-size:.9rem;gap:.4rem}}
@media (max-width:345px){header.top>.brand{font-size:.72rem}}` : `
@media (min-width:861px){header.top .nav{margin-right:0}header.top .brand{flex:none}}
@media (min-width:861px) and (max-width:1400px){header.top .nav a{padding:.5rem .55rem;letter-spacing:.07em}}
@media (min-width:861px) and (max-width:960px){header.top .nav a{padding:.5rem .4rem;letter-spacing:.02em}}
@media (min-width:1401px){header.top .nav a{padding:.5rem .48rem;letter-spacing:.06em}}`);
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'stm'; el.id = 'stm'; gut.appendChild(el);
  const STEAM = '<svg class="sl" viewBox="0 0 32 32" aria-hidden="true"><circle cx="21.2" cy="11.4" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="21.2" cy="11.4" r="2.3" fill="currentColor"/><path d="M17.4 14.6l-6.4 4.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="10.2" cy="20.4" r="3.6" fill="currentColor"/><path d="M2 17.2l6.6 2.7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const aca = ruta => `/api/steam/${ruta}?next=` + encodeURIComponent((location.pathname + (/[?&]prueba=/.test(location.search) ? location.search : '') + location.hash).replace(/,/g, '%2C'));      // el login no acepta comas sueltas en la dirección
  function pintar(me) {                                        // null: todavía no se sabe
    if (!me) { el.innerHTML = `<span class="stm-btn stm-esp" aria-hidden="true">${STEAM}<span>Entrar con Steam</span></span>`; return; }
    const rol = me.member ? 'Miembro Δ9' : 'Steam', quien = `<b>${esc(me.name)}</b><small class="${me.member ? 'mb' : ''}">${rol}</small>`;
    el.innerHTML = me.logged
      ? `<div class="stm-user"><button type="button" class="stm-av" aria-haspopup="true" aria-expanded="false" title="${esc(me.name)} · ${rol}">
          ${me.avatar ? `<img class="sav" src="${esc(me.avatar)}" alt="" referrerpolicy="no-referrer">` : `<span class="sav none">${STEAM}</span>`}<span class="who2">${quien}</span><svg class="stm-car" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
        <div class="stm-menu" role="menu" hidden><div class="stm-who">${quien}</div>
          <a href="/stats.html#yo" role="menuitem"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>Mi perfil</a>
          ${window.D9TW ? D9TW.item() : ''}${D9SES.torneo(me)}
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
  const deAntes = () => { const o = D9SES.recuerda(); return o && {logged: true, name: o.n, avatar: o.a, member: o.m}; };
  const revisar = otra => D9SES.yo(otra).then(me => { if (me && me.logged && window.D9TW) D9TW.soy(me.sh); pintar(me || deAntes() || {}); });
  pintar(deAntes()); revisar();
  // entró o salió en otra pestaña, o volvió con el botón Atrás: se pregunta de nuevo
  addEventListener('storage', e => { if (e.key === 'd9-sesion') revisar(true); });
  addEventListener('pageshow', e => { if (e.persisted) revisar(true); });
})();

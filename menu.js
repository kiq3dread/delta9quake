/* Menú desplegable en celular (hasta 860 px de ancho) para todas las páginas.
   Agrega un botón ☰ al encabezado (.top) y convierte .nav en un panel que se abre y cierra.
   En computador no cambia nada. */
(() => {
  const top = document.querySelector('header.top'), nav = top && top.querySelector('.nav');
  if (!top || !nav || top.querySelector('.menu-btn')) return;
  const css = `
  .menu-btn{display:none}
  @media (max-width:860px){
    header.top{z-index:30}
    header.top.menu-open{z-index:10000}
    .menu-btn{display:inline-flex;align-items:center;gap:.45rem;margin-left:auto;flex:none;padding:.5rem .7rem;border:1px solid rgba(74,222,107,.45);border-radius:8px;
      background:rgba(10,11,14,.75);color:#ecebe7;font:700 .72rem 'Chakra Petch',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;
      box-shadow:0 0 14px -4px rgba(74,222,107,.55);-webkit-tap-highlight-color:transparent}
    .menu-btn .mb-ic{position:relative;width:18px;height:12px}
    .menu-btn .mb-ic i{position:absolute;left:0;right:0;height:2px;border-radius:2px;background:#4ade6b;transition:transform .25s,opacity .2s,top .25s}
    .menu-btn .mb-ic i:nth-child(1){top:0}.menu-btn .mb-ic i:nth-child(2){top:5px}.menu-btn .mb-ic i:nth-child(3){top:10px}
    header.top.menu-open .menu-btn .mb-ic i:nth-child(1){top:5px;transform:rotate(45deg)}
    header.top.menu-open .menu-btn .mb-ic i:nth-child(2){opacity:0}
    header.top.menu-open .menu-btn .mb-ic i:nth-child(3){top:5px;transform:rotate(-45deg)}
    header.top .nav{display:flex!important;position:absolute;left:10px;right:10px;top:calc(100% + 6px);flex-direction:column;gap:0!important;padding:.4rem;
      overflow:hidden!important;border:1px solid rgba(74,222,107,.4);border-radius:12px;background:#0c0e11;
      box-shadow:0 18px 40px -12px rgba(0,0,0,.85),0 0 22px -8px rgba(74,222,107,.5);
      opacity:0;visibility:hidden;transform:translateY(-8px);transition:opacity .2s,transform .2s,visibility 0s .2s}
    header.top.menu-open .nav{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .2s}
    header.top .nav a{display:block;padding:.8rem 1rem!important;border-radius:8px;font-size:.85rem!important;letter-spacing:.14em;border-bottom:1px solid rgba(255,255,255,.05)}
    header.top .nav a:last-child{border-bottom:0}
    header.top .nav a:hover,header.top .nav a.on{background:rgba(74,222,107,.1)}
    header.top .nav a+a::before,header.top .nav a::after{display:none!important}
    header.top .nav::before{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}
    header.top .nav::after{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,transparent,#4ade6b,#d8ffe0,#4ade6b,transparent);box-shadow:0 0 10px #4ade6b;animation:mb-zap 2.4s steps(1) infinite}
    header.top .nav a{position:relative;transition:background .15s,color .15s,padding .15s}
    header.top .nav a:hover,header.top .nav a.on{color:#fff;padding-left:1.25rem!important;text-shadow:0 0 10px rgba(74,222,107,.7)}
    header.top .nav a:hover::before,header.top .nav a.on::before{content:"";display:block!important;position:absolute;left:.45rem;top:50%;width:3px;height:60%;transform:translateY(-50%);border-radius:2px;background:#4ade6b;box-shadow:0 0 8px #4ade6b,0 0 16px rgba(74,222,107,.6)}
    header.top.menu-open .nav a{animation:mb-in .28s both}
    header.top.menu-open .nav a:nth-child(2){animation-delay:.03s}header.top.menu-open .nav a:nth-child(3){animation-delay:.06s}header.top.menu-open .nav a:nth-child(4){animation-delay:.09s}
    header.top.menu-open .nav a:nth-child(5){animation-delay:.12s}header.top.menu-open .nav a:nth-child(6){animation-delay:.15s}header.top.menu-open .nav a:nth-child(7){animation-delay:.18s}header.top.menu-open .nav a:nth-child(8){animation-delay:.21s}
    @keyframes mb-in{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}
    @keyframes mb-zap{0%,62%,70%,100%{opacity:.35}64%,68%{opacity:1}66%{opacity:.5}}
  }
  @media (max-width:860px) and (prefers-reduced-motion:reduce){header.top .nav::after,header.top.menu-open .nav a{animation:none}}
  @media (max-width:420px){.menu-btn .mb-tx{display:none}.menu-btn{padding:.55rem .6rem}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  if (!nav.id) nav.id = 'nav';
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'menu-btn';
  btn.setAttribute('aria-controls', nav.id); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Abrir menú');
  btn.innerHTML = '<span class="mb-ic" aria-hidden="true"><i></i><i></i><i></i></span><span class="mb-tx">Menú</span>';
  nav.parentNode.insertBefore(btn, nav);
  const set = open => { top.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(!top.classList.contains('menu-open')); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', e => { if (!top.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  addEventListener('resize', () => { if (innerWidth > 860) set(false); });
})();

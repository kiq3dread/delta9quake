// Pestañas fijas en el borde derecho de todas las páginas: Discord y Reclutamiento (QuakeClub).
// Para cambiar los enlaces, edita solo DISCORD_URL o RECLUTA_URL.
(() => {
  if (new URLSearchParams(location.search).get('mini') === '1') return;      // en la ventana pequeña del simulador no caben
  const DISCORD_URL = 'https://discord.gg/mSwPbGa';
  const RECLUTA_URL = 'https://quakeclub.com/clanes/delta_9_tetrahidrocannabinol_2t3h1c_9#ca';
  const ICON_RECLUTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-3.7 0-7 1.9-7 4.6V21h14v-2.4C16 15.9 12.7 14 9 14Zm10-6h-2v2.5h-2.5v2H17V15h2v-2.5h2.5v-2H19V8Z"/></svg>';
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>';

  const css = `
  .side-tabs{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:60;display:flex;flex-direction:column;align-items:flex-end;gap:.5rem}
  .dc-tab{position:relative;display:flex;flex-direction:column;align-items:center;gap:.55rem;
    padding:.9rem .45rem .9rem .5rem;background:#5865F2;color:#fff;border-radius:10px 0 0 10px;
    box-shadow:0 0 0 1px rgba(255,255,255,.12),0 8px 26px -6px rgba(88,101,242,.75);
    font:700 .72rem 'Chakra Petch',system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;text-decoration:none;
    transition:padding .2s,background .2s,box-shadow .2s}
  .dc-tab svg{width:22px;height:22px;flex:none}
  .dc-tab span{writing-mode:vertical-rl}
  .dc-tab:hover{padding-right:.85rem;background:#4752c4;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 0 28px rgba(88,101,242,.9)}
  .dc-tab:focus-visible{outline:2px solid #fff;outline-offset:2px}
  .rc-tab{background:#de3424;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 8px 26px -6px rgba(222,52,36,.75)}
  .rc-tab:hover{background:#b8261a;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 0 28px rgba(222,52,36,.9)}
  @media(max-width:560px){.side-tabs{gap:.35rem}.dc-tab{padding:.65rem .35rem;gap:.4rem;font-size:.62rem}.dc-tab svg{width:18px;height:18px}}
  body:has(#juego:not([hidden])) .side-tabs{display:none}
  @media print{.side-tabs{display:none}}`;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'side-tabs';

  const a = document.createElement('a');
  a.className = 'dc-tab';
  a.href = DISCORD_URL;
  a.target = '_blank';
  a.rel = 'noopener';
  a.title = 'Únete a nuestro Discord';
  a.setAttribute('aria-label', 'Únete al Discord del clan THC Δ9');
  a.innerHTML = ICON + '<span>Discord</span>';

  const r = document.createElement('a');
  r.className = 'dc-tab rc-tab';
  r.href = RECLUTA_URL;
  r.target = '_blank';
  r.rel = 'noopener';
  r.title = 'Postula al clan en QuakeClub';
  r.setAttribute('aria-label', 'Reclutamiento: postula al clan THC Δ9 en QuakeClub');
  r.innerHTML = ICON_RECLUTA + '<span>Reclutamiento</span>';

  wrap.append(a, r);
  document.body.appendChild(wrap);
})();

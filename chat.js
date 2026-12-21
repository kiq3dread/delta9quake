/* Chat del sitio: pestaña en el borde izquierdo de todas las páginas (Discord y Reclutamiento van a la derecha).
   Funciona solo: basta con cargar este archivo en la página. Leer es libre; para escribir se entra con Steam.
   Los mensajes salen de /api/peleas?chat=1 (ver api/_lib/chat.js). Los iconos son dibujos propios: en el mensaje
   viajan como :rl: y aquí se cambian por el dibujo; para agregar uno, suma una línea a ICONOS.
   No aparece en la ventana pequeña del simulador (?mini=1) ni mientras se juega en /jugar. */
(() => {
  if (document.getElementById('d9chat') || new URLSearchParams(location.search).get('mini') === '1') return;
  const URL_CHAT = '/api/peleas?chat=1', LARGO = 240;

  // ===== Iconos: [código, nombre, dibujo en 24x24] =====
  const pecho = (a, b) => `<path d="M4.5 4 9 5.6c1.8 1 4.2 1 6 0L19.5 4 21 10.5l-2.6 2.2L17.5 20 12 22l-5.5-2-.9-7.3L3 10.5z" fill="${a}"/><path d="M12 6.5V22l5.5-2 .9-7.3L21 10.5 19.5 4 15 5.6c-.9.5-1.9.8-3 .9z" fill="${b}"/><path d="M7 11.5h10M7.3 15.5h9.4" stroke="#000" stroke-opacity=".5" stroke-width="1.2"/>`;
  const bandera = (a, b) => `<path d="M5 2.5V22" stroke="#c9ced6" stroke-width="2" stroke-linecap="round"/><path d="M6 3.5c4-2 7 2 14 0l-2.5 5 2.5 5c-7 2-10-2-14 0z" fill="${a}"/><path d="M6 9c4-2 7 2 12 .5l2 4c-7 2-10-2-14 0z" fill="${b}"/>`;
  const letras = (t, a, b) => `<rect x="1" y="5" width="22" height="14" rx="4" fill="${a}"/><rect x="1" y="5" width="22" height="7" rx="4" fill="#fff" opacity=".16"/><text x="12" y="16" text-anchor="middle" font-family="Chakra Petch,system-ui,sans-serif" font-weight="700" font-size="11" fill="${b}">${t}</text>`;
  const ICONOS = [
    ['rl', 'Rocket', '<g transform="rotate(45 12 12)"><path d="M9.4 17h5.2L12 23.5z" fill="#ff8a1f"/><path d="M10.7 17h2.6L12 20.5z" fill="#ffe08a"/><path d="M8.5 11.5 5.3 15v3.5l3.2-1.8zM15.5 11.5l3.2 3.5v3.5l-3.2-1.8z" fill="#c33525"/><path d="M12 .8c2.5 2.4 3.5 5.2 3.5 8.2v8h-7V9c0-3 1-5.8 3.5-8.2z" fill="#d5dae1"/><path d="M12 .8c2.5 2.4 3.5 5.2 3.5 8.2v8H12z" fill="#9aa3af"/><path d="M12 .8c1.7 1.6 2.7 3.4 3.2 5.2H8.8C9.3 4.2 10.3 2.4 12 .8z" fill="#e5432f"/></g>'],
    ['rg', 'Rail', '<path d="M2 22 22 2" stroke="#4ade6b" stroke-width="2.6" stroke-linecap="round"/><path d="M2 22 22 2" stroke="#eafff0" stroke-linecap="round"/><path d="M3.2 15.5c3 .2 5.3 2.5 5.5 5.5M7.2 11.5c3 .2 5.3 2.5 5.5 5.5M11.2 7.5c3 .2 5.3 2.5 5.5 5.5M15.2 3.5c3 .2 5.3 2.5 5.5 5.5" stroke="#ff5fb0" stroke-width="1.7" fill="none" stroke-linecap="round"/>'],
    ['lg', 'Rayo', '<path d="M14.5 1 4 13.5h5.5L7 23 19.5 9H13z" fill="#3aa9ff"/><path d="M13.3 4 7 12h4.7l-2 6.7 6.8-8.2H11z" fill="#e3f5ff"/>'],
    ['pg', 'Plasma', '<circle cx="15" cy="9" r="7.5" fill="#2b5bff" opacity=".45"/><circle cx="15" cy="9" r="5.2" fill="#5f8bff"/><circle cx="14" cy="8" r="2.5" fill="#eaf1ff"/><circle cx="6.5" cy="16.5" r="3.2" fill="#5f8bff" opacity=".8"/><circle cx="6.2" cy="16.2" r="1.3" fill="#eaf1ff"/><circle cx="2.8" cy="21" r="1.5" fill="#5f8bff" opacity=".6"/>'],
    ['gl', 'Granada', '<path d="M10 2.5h5v4h-5z" fill="#8a929e"/><path d="M14.5 3.5 20 6v6.5" stroke="#c9ced6" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="4.5" r="2.3" fill="none" stroke="#f2b632" stroke-width="1.5"/><ellipse cx="12.5" cy="14.5" rx="6.5" ry="7.5" fill="#4d7a35"/><path d="M12.5 7c3.6 0 6.5 3.4 6.5 7.5S16.1 22 12.5 22z" fill="#36591f"/><path d="M6.2 12.5h12.6M6.5 17h12M12.5 7v15" stroke="#1f3512" stroke-width="1.1"/>'],
    ['sg', 'Escopeta', '<g transform="rotate(-35 12 12)"><path d="M8 8.5h15.5v2.6H8zM8 11.7h15.5v2.6H8z" fill="#9aa3af"/><path d="M8 8.5h15.5v1H8zM8 11.7h15.5v1H8z" fill="#dfe3e9"/><path d="M13 14.3h6v2.2h-6z" fill="#8a5a2c"/><path d="M8 8.5v5.8l-3 .5-4.5 4-1-4.5L4 9.5z" fill="#a86d35"/></g>'],
    ['mg', 'Balas', '<path d="M2.5 9.5C2.5 6 4 4 5 2.5 6 4 7.5 6 7.5 9.5zM9.5 7.5C9.5 4 11 2 12 .5c1 1.5 2.5 3.5 2.5 7zM16.5 9.5c0-3.5 1.5-5.5 2.5-7 1 1.5 2.5 3.5 2.5 7z" fill="#c77b3b"/><path d="M2.5 10h5v11h-5zM9.5 8h5v13h-5zM16.5 10h5v11h-5z" fill="#e8bd4a"/><path d="M5 10h2.5v11H5zM12 8h2.5v13H12zM19 10h2.5v11H19z" fill="#b98a22"/><path d="M2 21h6v2H2zM9 21h6v2H9zM16 21h6v2h-6z" fill="#e8bd4a"/>'],
    ['bfg', 'BFG', '<path d="M12 0l2 6 5.5-3.2L17 8.5l6.5 1.5-6 3 4 5.5-6.3-1.5L14 24l-3.5-6L5 21.5 6.5 15 0 13.5 6 10 2.5 4.5 9 6.5z" fill="#2ea84a" opacity=".55"/><circle cx="12" cy="12" r="5.8" fill="#5cf07c"/><circle cx="11" cy="11" r="2.6" fill="#f0fff3"/>'],
    ['gaunt', 'Guantelete', '<path d="M12 0l2 3 3.4-1.4.4 3.6 3.7.3-1.3 3.4L23.5 11l-2.8 2.3 1.8 3.2-3.5.9-.1 3.7-3.5-1.1L13.5 23l-2.4-2.7-3.2 1.8-1-3.5-3.7-.2 1.2-3.5L1.3 13l2.9-2.2L2.5 7.5 6 6.7l.2-3.7 3.5 1.2z" fill="#aab2bd"/><circle cx="12" cy="12" r="6.3" fill="#59616d"/><path d="M12 5.7a6.3 6.3 0 0 1 0 12.6z" fill="#434a54"/><circle cx="12" cy="12" r="2.5" fill="#e5432f"/>'],
    ['quad', 'Quad', '<path d="M12 1l9.5 5.5v11L12 23l-9.5-5.5v-11z" fill="#1d3fd0"/><path d="M12 1l9.5 5.5v11L12 23z" fill="#152f9f"/><path d="M12 3.4l7.5 4.3v8.6L12 20.6l-7.5-4.3V7.7z" fill="none" stroke="#7db4ff" stroke-width="1.2"/><text x="12" y="16" text-anchor="middle" font-family="Chakra Petch,system-ui,sans-serif" font-weight="700" font-size="10.5" fill="#e9f3ff">x4</text>'],
    ['haste', 'Velocidad', '<path d="M2 4h5l5.5 8L7 20H2l5.5-8z" fill="#ffb02e"/><path d="M11 4h5l5.5 8-5.5 8h-5l5.5-8z" fill="#ff7a1a"/>'],
    ['regen', 'Regeneración', '<path d="M20.5 9A9.2 9.2 0 0 0 4 7.5M3.5 15A9.2 9.2 0 0 0 20 16.5" stroke="#ff6b5c" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M3 3.5V9h5.5zM21 20.5V15h-5.5z" fill="#ff6b5c"/><path d="M10.3 7.5h3.4v2.8h2.8v3.4h-2.8v2.8h-3.4v-2.8H7.5v-3.4h2.8z" fill="#fff"/>'],
    ['mega', 'Mega', '<circle cx="12" cy="12" r="10.5" fill="#1f6fe0"/><path d="M12 1.5a10.5 10.5 0 0 1 0 21z" fill="#1757b5"/><path d="M9 5h6v4h4v6h-4v4H9v-4H5V9h4z" fill="#eaf4ff"/><path d="M12 5h3v4h4v6h-4v4h-3z" fill="#b9d8ff"/>'],
    ['ra', 'Armadura roja', pecho('#ee4a36', '#b92c1c')],
    ['ya', 'Armadura amarilla', pecho('#f6c437', '#c8921a')],
    ['frag', 'Frag', '<path d="M12 1.5c5.8 0 9.5 3.8 9.5 9 0 3-1.3 5.3-3.5 6.5v4c0 .8-.6 1.5-1.5 1.5h-9c-.9 0-1.5-.7-1.5-1.5v-4c-2.2-1.2-3.5-3.5-3.5-6.5 0-5.2 3.7-9 9.5-9z" fill="#eceae4"/><path d="M12 1.5c5.8 0 9.5 3.8 9.5 9 0 3-1.3 5.3-3.5 6.5v4c0 .8-.6 1.5-1.5 1.5H12z" fill="#c4c1b8"/><path d="M5 11.5c0-2 1.5-3 3-2.5l2.5 1.5c.3 2.5-.8 4-2.7 4S5 13.5 5 11.5zM19 11.5c0-2-1.5-3-3-2.5l-2.5 1.5c-.3 2.5.8 4 2.7 4S19 13.5 19 11.5zM12 14l1.6 3h-3.2z" fill="#1a1c20"/><path d="M9.5 19.5v3M12 19.5v3M14.5 19.5v3" stroke="#1a1c20" stroke-width="1.2"/>'],
    ['gib', 'Gibs', '<path d="M11 3c2-2.5 5-.5 4.3 2.3 2.7-1.2 5.2 1 3.7 3.4 3.5.3 4 4 1 5 2 2.8-.7 5.3-3.5 3.8-.2 3.5-4.5 4.3-6 1.2-2.5 2.5-6 .3-4.8-3C2.5 16 .8 12 4 10.7 1.5 8 4.3 4.7 7.2 6.3 7.3 3.5 9.5 2.2 11 3z" fill="#b51f1a"/><path d="M8 9c2-2 6-2 8 .5s1 5-1.5 6S9 16 7.8 14 6.5 10.5 8 9z" fill="#e5432f"/><circle cx="10.5" cy="10.5" r="1.4" fill="#ff9d8f"/><circle cx="2.5" cy="20.5" r="1.5" fill="#b51f1a"/><circle cx="21.5" cy="3" r="1.3" fill="#b51f1a"/><circle cx="21" cy="21.5" r="1" fill="#b51f1a"/>'],
    ['headshot', 'Headshot', '<circle cx="12" cy="12" r="8" fill="none" stroke="#ff4f3d" stroke-width="2"/><path d="M12 0v6M12 18v6M0 12h6M18 12h6" stroke="#ff4f3d" stroke-width="2"/><circle cx="12" cy="12" r="2.6" fill="#fff"/>'],
    ['impressive', 'Impresionante', '<path d="M6.5 1h4L13 8H9zM17.5 1h-4L11 8h4z" fill="#3f6fd8"/><circle cx="12" cy="15" r="8" fill="#f2c13c"/><circle cx="12" cy="15" r="5.8" fill="#b98a22"/><path d="m12 10.5 1.3 2.9 3.2.3-2.4 2.1.7 3.2-2.8-1.7L9.2 19l.7-3.2-2.4-2.1 3.2-.3z" fill="#fff3c4"/>'],
    ['excellent', 'Excelente', '<circle cx="12" cy="12" r="11" fill="#8d2be0"/><circle cx="12" cy="12" r="8.8" fill="none" stroke="#e2b8ff" stroke-width="1.2"/><path d="M10.5 5l-5 7.5h3l-1 5.5 5-7.5h-3zM17 6l-5 7.5h3L14 19l5-7.5h-3z" fill="#fff"/>'],
    ['jump', 'Strafe jump', '<path d="M1.5 20c3-9 6.5-9 8.5-1M10 19c2.5-10 6-12 9.5-13" stroke="#4ade6b" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="m14.5 2.5 8.5 1.8-5.5 6.5z" fill="#4ade6b"/><path d="M1 22.5h13" stroke="#8a929e" stroke-width="1.8" stroke-linecap="round"/>'],
    ['roja', 'Equipo rojo', bandera('#ee4a36', '#b92c1c')],
    ['azul', 'Equipo azul', bandera('#4b8bff', '#2c60c9')],
    ['thc', 'THC Δ9', '<path d="M12 1c1.8 3.5 2.2 7 1.3 11 2-3.3 4.5-5.4 7.7-6.5-.8 3.7-2.8 6.5-6 8.3 2.5-.6 5-.3 7.5 1.2-2.7 1.7-5.5 2-8.5 1.2 1.3.8 2.3 2 3 3.8-2-.2-3.6-1-4.5-2.3V23h-1v-5.3C10.6 19 9 19.8 7 20c.7-1.8 1.7-3 3-3.8-3 .8-5.8.5-8.5-1.2 2.5-1.5 5-1.8 7.5-1.2-3.2-1.8-5.2-4.6-6-8.3 3.2 1.1 5.7 3.2 7.7 6.5-.9-4-.5-7.5 1.3-11z" fill="#4ade6b"/>'],
    ['gg', 'GG', letras('GG', '#1f8f3a', '#fff')],
    ['ez', 'EZ', letras('EZ', '#de3424', '#fff')],
  ];
  const dib = Object.fromEntries(ICONOS.map(([k, n, s]) => [k, `<svg class="dci" viewBox="0 0 24 24" role="img" aria-label="${n}"><title>${n}</title>${s}</svg>`]));

  // ===== Estilos =====
  const css = `
#d9chat,#d9chat *{box-sizing:border-box}
#d9chat{--v:#4ade6b;font:400 14px/1.4 Inter,system-ui,sans-serif;color:#e6e4df}
.dc9-tab{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.65rem .35rem;border:0;border-radius:0 9px 9px 0;
  background:rgba(31,143,58,.62);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);color:#fff;cursor:pointer;font:700 .64rem 'Chakra Petch',system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;-webkit-tap-highlight-color:transparent;
  box-shadow:0 0 0 1px rgba(255,255,255,.12),0 6px 18px -8px rgba(74,222,107,.6);transition:padding .2s,background .2s,box-shadow .2s}
.dc9-tab:hover{padding-left:.6rem;background:#187530;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 0 28px rgba(74,222,107,.8)}
.dc9-tab>svg{width:18px;height:18px;flex:none}
.dc9-tab>span{writing-mode:vertical-rl}
.dc9-tab>b{position:absolute;right:-6px;top:-7px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#de3424;color:#fff;font:700 10px/18px 'JetBrains Mono',monospace;letter-spacing:0;text-align:center;box-shadow:0 0 0 2px #0b0c0f}
.dc9-tab>b[hidden]{display:none}
#d9chat :focus-visible{outline:2px solid #fff;outline-offset:2px}
.dc9{position:fixed;left:12px;bottom:12px;z-index:9000;display:flex;flex-direction:column;width:290px;height:min(400px,calc(100dvh - 90px));overflow:hidden;border:1px solid rgba(74,222,107,.35);border-radius:12px;background:rgba(10,12,15,.6);
  backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);
  box-shadow:0 14px 36px -14px rgba(0,0,0,.8)}
.dc9[hidden],#d9chat.abierto .dc9-tab{display:none}
.dc9 header{flex:none;display:flex;align-items:center;gap:.45rem;padding:.2rem .3rem .2rem .65rem;border-bottom:1px solid rgba(74,222,107,.22);background:rgba(20,40,26,.45)}
.dc9 header .dci{width:17px;height:17px}
.dc9 h2{margin:0;flex:1;font:700 .78rem 'Chakra Petch',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff}
.dc9 .d9k-x{display:grid;place-items:center;width:34px;height:32px;padding:0;border:0;border-radius:8px;background:none;color:#b9bdc4;cursor:pointer}
.dc9 .d9k-x:hover{background:rgba(255,255,255,.08);color:#fff}
.dc9-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:.35rem .6rem;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent;text-shadow:0 1px 2px rgba(0,0,0,.85)}
.dc9-d{margin:.45rem 0 .3rem;text-align:center;font:500 10px 'JetBrains Mono',monospace;color:#b4b9c1}
.dc9-m{position:relative;display:grid;grid-template-columns:24px minmax(0,1fr);column-gap:.5rem;padding:.2rem 0}
.dc9-m.d9k-sigue{padding-top:0}
.dc9-m .d9k-av{grid-row:1/3;width:24px;height:24px;margin-top:2px;border-radius:5px;object-fit:cover;background:#1b2838;display:grid;place-items:center;color:#c7d5e0;font:700 12px 'Chakra Petch',system-ui,sans-serif}
.dc9-m .d9k-q{display:flex;align-items:baseline;gap:.45rem;min-width:0}
.dc9-m .d9k-q a,.dc9-m .d9k-q b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 12px 'Chakra Petch',system-ui,sans-serif;color:#e8ebef;text-decoration:none}
.dc9-m.d9k-clan .d9k-q a,.dc9-m.d9k-clan .d9k-q b{color:var(--v)}
.dc9-m .d9k-q a:hover{text-decoration:underline}
.dc9-m time{flex:none;font:500 10px 'JetBrains Mono',monospace;color:#b4b9c1}
.dc9-m p{grid-column:2;margin:0;padding-right:1.6rem;overflow-wrap:anywhere;font-size:13px;line-height:1.35;color:#f0eeea}
.dc9-m .dci{width:18px;height:18px;margin:-3px 1px;vertical-align:middle}
.dc9-m p.d9k-solo .dci{width:28px;height:28px;margin:2px 3px 2px 0}
.dc9-m .d9k-del{position:absolute;right:-6px;bottom:0;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:7px;background:none;color:#b4b9c1;cursor:pointer;opacity:0}
.dc9-m:hover .d9k-del,.dc9-m .d9k-del:focus-visible{opacity:1}
.dc9-m .d9k-del:hover{background:rgba(222,52,36,.2);color:#ff8a7c}
.dc9-m .d9k-del.d9k-ok{opacity:1;width:auto;padding:0 .55rem;background:#de3424;color:#fff;font:600 12px Inter,system-ui,sans-serif}
@media (hover:none){.dc9-m .d9k-del{opacity:.7}}
.dc9-v{margin:1.6rem .8rem;text-align:center;font-size:13px;color:#c3c7ce}
.dc9-v .dci{width:34px;height:34px;margin-bottom:.5rem}
.dc9-n{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-8px);padding:.4rem .8rem;border:0;border-radius:16px;background:#1f8f3a;color:#fff;font:600 12px Inter,system-ui,sans-serif;white-space:nowrap;cursor:pointer;box-shadow:0 6px 18px -4px #000}
.dc9-n[hidden],.dc9-i[hidden],.dc9-e[hidden]{display:none}
.dc9-p{position:relative;flex:none;padding:.4rem .45rem;border-top:1px solid rgba(255,255,255,.1);background:rgba(10,12,15,.35)}
.dc9-i{display:grid;grid-template-columns:repeat(auto-fill,minmax(30px,1fr));gap:1px;max-height:134px;overflow-y:auto;margin-bottom:.35rem}
.dc9-i button{display:grid;place-items:center;height:32px;padding:0;border:0;border-radius:7px;background:none;cursor:pointer}
.dc9-i button:hover{background:rgba(255,255,255,.1)}
.dc9-i .dci{width:21px;height:21px;pointer-events:none}
.dc9-f{display:flex;gap:.3rem;align-items:center;margin:0}
.dc9-f input{flex:1;min-width:0;height:34px;padding:0 .6rem;border:1px solid rgba(255,255,255,.2);border-radius:8px;background:rgba(0,0,0,.4);color:#fff;font:400 13px Inter,system-ui,sans-serif}
.dc9-f input::placeholder{color:#b4b9c1}
#d9chat .dc9-f input:focus{border-color:var(--v);outline:0}
.dc9-f button{flex:none;display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:8px;background:rgba(255,255,255,.1);color:#fff;cursor:pointer}
.dc9-f button:hover,.dc9-f button[aria-expanded="true"]{background:rgba(255,255,255,.2)}
.dc9-f button .dci{width:20px;height:20px;pointer-events:none}
.dc9-f .d9k-env{background:rgba(31,143,58,.85)}.dc9-f .d9k-env:hover{background:#187530}.dc9-f .d9k-env:disabled{opacity:.45;cursor:default}
.dc9-e{margin:0 0 .35rem;font-size:12px;color:#ffb0a4}
.dc9-s{display:flex;align-items:center;justify-content:center;gap:.45rem;min-height:36px;padding:.3rem .6rem;border:1px solid rgba(102,192,244,.55);border-radius:8px;background:rgba(27,40,56,.8);color:#eaf3fa;text-decoration:none;font:700 .74rem 'Chakra Petch',system-ui,sans-serif;letter-spacing:.05em}
.dc9-s:hover{border-color:#66c0f4;background:#22344a}
.dc9-s svg{width:18px;height:18px}
.dc9-a{margin:.3rem 0 0;text-align:center;font-size:11px;color:#c3c7ce}
@media (max-height:480px){.dc9-tab>span{display:none}.dc9{height:calc(100dvh - 24px)}}
@media (max-width:560px){
  .dc9-tab{padding:.55rem .3rem;font-size:.58rem}.dc9-tab>svg{width:16px;height:16px}
  .dc9{--h:min(380px,calc(var(--alto,100dvh) - 16px));left:8px;bottom:auto;top:calc(var(--arriba,0px) + var(--alto,100dvh) - var(--h) - 8px - env(safe-area-inset-bottom,0px));width:min(300px,calc(100vw - 16px));height:var(--h)}
}
@media (pointer:coarse){.dc9-f input{font-size:16px;height:38px}.dc9-f button{width:38px;height:38px}.dc9-i button{height:36px}}
body:has(#juego:not([hidden])) #d9chat{display:none}
@media print{#d9chat{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ===== Armado =====
  const GLOBO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8.5L6 21.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3.5 5.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/></svg>';
  const STEAM = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="21.2" cy="11.4" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="21.2" cy="11.4" r="2.3" fill="currentColor"/><path d="M17.4 14.6l-6.4 4.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="10.2" cy="20.4" r="3.6" fill="currentColor"/><path d="M2 17.2l6.6 2.7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const raiz = document.createElement('div'); raiz.id = 'd9chat';
  raiz.innerHTML = `<button type="button" class="dc9-tab" aria-label="Abrir el chat" title="Chat de la página">${GLOBO}<span>Chat</span><b hidden></b></button>
<section class="dc9" role="dialog" aria-label="Chat de Delta 9" hidden>
  <header>${dib.rl}<h2>Chat Δ9</h2><button type="button" class="d9k-x" aria-label="Cerrar el chat"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2 2 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>
  <div class="dc9-l" role="log" aria-live="polite" tabindex="0" aria-label="Mensajes"><p class="dc9-v">Cargando…</p></div>
  <div class="dc9-p"><button type="button" class="dc9-n" hidden>Mensajes nuevos ↓</button><div class="d9k-pie"></div></div>
</section>`;
  document.body.appendChild(raiz);
  const $ = s => raiz.querySelector(s), tab = $('.dc9-tab'), caja = $('.dc9'), lista = $('.dc9-l'), pie = $('.d9k-pie'), num = $('.dc9-tab>b'), nuevos = $('.dc9-n');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const conIconos = s => esc(s).replace(/:([a-z]{2,10}):/g, (t, k) => Object.hasOwn(dib, k) ? dib[k] : t);
  const soloIconos = s => /^(\s*:[a-z]{2,10}:\s*){1,6}$/.test(s) && [...s.matchAll(/:([a-z]{2,10}):/g)].every(m => Object.hasOwn(dib, m[1]));
  const memo = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* sin guardar */ } return null; };

  let YO = null, abierto = false, MSJ = [], mios = [], pintado = '', visto = +memo('d9chat-visto') || 0, reloj = 0, ultimo = Date.now(), pidiendo = false, configurado = true;
  const fuera = new Set();                                                        // borrados que la caché todavía puede traer

  // ===== Pintar =====
  const dia = t => { const d = new Date(t).toDateString(), a = new Date(); if (d === a.toDateString()) return 'Hoy'; a.setDate(a.getDate() - 1); return d === a.toDateString() ? 'Ayer' : new Date(t).toLocaleDateString('es-CL', {day: 'numeric', month: 'long'}); };
  const hora = t => new Date(t).toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false});
  const alFinal = () => lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60;
  const bajar = () => { lista.scrollTop = lista.scrollHeight; nuevos.hidden = true; };
  const BASURERO = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M6 4V2h4v2M4 4l.7 10h6.6L12 4M6.7 7v4.5M9.3 7v4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function fila(m, ant) {
    const otroDia = !ant || dia(ant.t) !== dia(m.t), junto = !otroDia && ant.u === m.u && m.t - ant.t < 300000, n = esc(m.n);
    const quien = m.p != null ? `<a href="/stats.html#p-${esc(m.p)}" title="Ver sus estadísticas">${n}</a>` : `<b>${n}</b>`;
    const av = /^https:\/\/[a-z0-9.-]+\.steamstatic\.com\//i.test(m.a || '') ? `<img class="d9k-av" src="${esc(m.a)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="d9k-av" aria-hidden="true">${esc([...String(m.n)][0] || '?').toUpperCase()}</span>`;
    const del = YO && YO.logged && (YO.clan || YO.u === m.u) ? `<button type="button" class="d9k-del" data-i="${esc(m.i)}" aria-label="Borrar mensaje de ${n}" title="Borrar">${BASURERO}</button>` : '';
    return (otroDia ? `<div class="dc9-d">${dia(m.t)}</div>` : '')
      + `<div class="dc9-m${m.c ? ' d9k-clan' : ''}${junto ? ' d9k-sigue' : ''}">${junto ? '' : `${av}<div class="d9k-q">${quien}<time datetime="${new Date(m.t).toISOString()}">${hora(m.t)}</time></div>`}<p${soloIconos(m.m) ? ' class="d9k-solo"' : ''}>${conIconos(m.m)}</p>${del}</div>`;
  }
  const visibles = () => { const ids = new Set(MSJ.map(m => m.i)); return [...MSJ, ...mios.filter(m => !ids.has(m.i))].filter(m => !fuera.has(m.i)).sort((a, b) => a.t - b.t); };
  function pintar(forzar) {
    const l = visibles(), fin = l[l.length - 1], marca = l.map(m => m.i).join() + (YO ? YO.u + '' + YO.clan : '') + configurado;
    if (abierto) {
      if (marca !== pintado || forzar) {
        const abajo = !pintado || alFinal(), antes = lista.scrollTop, hay = fin && fin.t > visto && !(YO && fin.u === YO.u);
        lista.innerHTML = l.length ? l.map((m, i) => fila(m, l[i - 1])).join('') : `<div class="dc9-v">${dib.frag}<br>${configurado ? 'Todavía no hay mensajes.<br>¡Haz el primer frag!' : 'El chat todavía no está conectado.'}</div>`;
        pintado = marca;
        if (abajo) bajar(); else { lista.scrollTop = antes; if (hay) nuevos.hidden = false; }
      }
      if (fin && fin.t > visto) memo('d9chat-visto', visto = fin.t);
    }
    const s = l.filter(m => m.t > Math.max(visto, Date.now() - 864e5) && !(YO && m.u === YO.u)).length;
    num.hidden = !s; num.textContent = s > 9 ? '9+' : s;
    tab.setAttribute('aria-label', s ? `Abrir el chat, ${s} ${s === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}` : 'Abrir el chat');
  }
  const error = t => { const e = $('.dc9-e'); if (!e) return; const abajo = alFinal(); e.textContent = t || ''; e.hidden = !t; if (abajo) bajar(); };
  function pintarPie() {
    if (!YO.logged) {
      const vuelve = encodeURIComponent((location.pathname + location.hash).replace(/,/g, '%2C'));      // el login no acepta comas sueltas
      pie.innerHTML = `<a class="dc9-s" href="/api/steam/login?next=${vuelve}">${STEAM}Entrar con Steam para escribir</a><p class="dc9-a">Todos ven tu nombre y tu foto de Steam.</p>`;
      $('.dc9-s').onclick = () => { try { sessionStorage.setItem('d9chat', '1'); } catch { /* al volver no se abre solo */ } };
      return;
    }
    pie.innerHTML = `<p class="dc9-e" role="alert" hidden></p><div class="dc9-i" id="dc9-i" hidden>${ICONOS.map(([k, n]) => `<button type="button" data-k="${k}" title="${n}" aria-label="${n}">${dib[k]}</button>`).join('')}</div>
<form class="dc9-f"><button type="button" class="d9k-ic" aria-label="Iconos de Quake" title="Iconos de Quake" aria-expanded="false" aria-controls="dc9-i">${dib.quad}</button><input type="text" maxlength="${LARGO}" autocomplete="off" enterkeyhint="send" placeholder="Escribe un mensaje" aria-label="Mensaje"><button type="submit" class="d9k-env" aria-label="Enviar" disabled><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3.5 22 12 3 20.5 6 13.2 14 12 6 10.8z" fill="currentColor"/></svg></button></form>`;
    const f = $('.dc9-f'), inp = f.querySelector('input'), env = $('.d9k-env'), ic = $('.d9k-ic'), panel = $('.dc9-i');
    let va = false;
    const listo = () => { env.disabled = va || !inp.value.trim(); };
    const iconos = si => { const abajo = alFinal(); panel.hidden = !si; ic.setAttribute('aria-expanded', String(si)); if (abajo) bajar(); };
    inp.oninput = () => { listo(); error(''); };
    ic.onclick = () => iconos(panel.hidden);
    panel.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? a, pre = inp.value.slice(0, a), pone = `${pre && !/\s$/.test(pre) ? ' ' : ''}:${b.dataset.k}: `, todo = pre + pone + inp.value.slice(z);
      if (todo.length > LARGO) return error(`Máximo ${LARGO} letras por mensaje`);
      inp.value = todo; inp.setSelectionRange(a + pone.length, a + pone.length); listo();
      if (matchMedia('(hover:hover)').matches) inp.focus();                       // en celular no se abre el teclado con cada icono
    };
    f.onsubmit = async e => {
      e.preventDefault(); const m = inp.value.trim(); if (!m || va) return;
      va = true; listo(); error('');
      const r = await manda({m}); va = false;
      if (r.mensaje) { inp.value = ''; iconos(false); mios.push(r.mensaje); ultimo = Date.now(); pintar(); bajar(); programar(); } else error(r.error);
      listo();
    };
  }

  // ===== Datos =====
  async function manda(cuerpo) {
    try {
      const r = await fetch(URL_CHAT, {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo)}), j = await r.json();
      if (r.status === 401) { YO = {logged: false}; pintarPie(); pintar(true); }
      return r.ok ? j : {error: j.error || 'No se pudo enviar, intenta de nuevo'};
    } catch { return {error: 'No se pudo enviar, revisa tu conexión'}; }
  }
  async function traer() {
    if (pidiendo) return; pidiendo = true;
    try {
      const r = await fetch(URL_CHAT, {credentials: 'same-origin'}), j = r.ok ? await r.json() : null;
      if (!j || !Array.isArray(j.mensajes)) throw 0;
      const antes = MSJ.length ? MSJ[MSJ.length - 1].i : '';
      MSJ = j.mensajes.filter(m => m && m.i && m.m && m.t); configurado = j.configured !== false;
      if (MSJ.length && MSJ[MSJ.length - 1].i !== antes) ultimo = Date.now();
      mios = mios.filter(m => Date.now() - m.t < 20000);                          // la respuesta puede venir de la caché, unos segundos atrás
      pintar();
    } catch { if (abierto && !pintado) lista.innerHTML = '<p class="dc9-v">El chat no responde. Reintentando…</p>'; }
    pidiendo = false;
  }
  // abierto: cada 4 s (12 s si nadie escribe hace 2 min) · cerrado: cada 2 min, para el globito · pestaña oculta: nada
  function programar() {
    clearTimeout(reloj); if (document.hidden) return;
    reloj = setTimeout(async () => { await traer(); programar(); }, !abierto ? 120000 : Date.now() - ultimo > 120000 ? 12000 : 4000);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(reloj); else traer().then(programar); });

  // ===== Abrir y cerrar =====
  async function abrir() {
    abierto = true; caja.hidden = false; raiz.classList.add('abierto'); ultimo = Date.now(); pintado = ''; medir();
    if (MSJ.length) pintar(true);
    traer().then(programar);
    if (!YO || !YO.logged) {
      try { const r = await fetch('/api/peleas?chat=yo', {credentials: 'same-origin'}); YO = r.ok ? await r.json() : null; } catch { YO = null; }
      YO = YO || {logged: false}; pintarPie(); if (pintado) pintar(true);
    }
    if (abierto && matchMedia('(hover:hover)').matches) (pie.querySelector('input') || lista).focus({preventScroll: true});
  }
  function cerrar() { abierto = false; caja.hidden = true; raiz.classList.remove('abierto'); programar(); tab.focus({preventScroll: true}); }
  // en celular el panel ocupa lo que deja libre el teclado
  function medir() { const v = window.visualViewport; if (!v || !abierto) return; const abajo = alFinal(); caja.style.setProperty('--alto', v.height + 'px'); caja.style.setProperty('--arriba', v.offsetTop + 'px'); if (abajo) bajar(); }
  if (window.visualViewport) { visualViewport.addEventListener('resize', medir); visualViewport.addEventListener('scroll', medir); }
  tab.onclick = abrir; $('.d9k-x').onclick = cerrar; nuevos.onclick = bajar;
  lista.addEventListener('scroll', () => { if (alFinal()) nuevos.hidden = true; }, {passive: true});
  lista.addEventListener('click', async e => {
    const b = e.target.closest('.d9k-del'); if (!b) return;
    if (!b.classList.contains('d9k-ok')) { b.classList.add('d9k-ok'); b.textContent = '¿Borrar?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('d9k-ok'); b.innerHTML = BASURERO; } }, 4000); return; }
    const i = b.dataset.i, r = await manda({borrar: i});
    if (r.borrado) { fuera.add(i); pintar(true); } else error(r.error);
  });
  // las teclas que se escriben aquí no llegan a los atajos de la página (simulador, buscadores)
  ['keydown', 'keyup', 'keypress'].forEach(t => caja.addEventListener(t, e => { if (t === 'keydown' && e.key === 'Escape') cerrar(); e.stopPropagation(); }));

  let volvio = false; try { volvio = sessionStorage.getItem('d9chat') === '1'; sessionStorage.removeItem('d9chat'); } catch { /* nada */ }
  if (volvio) abrir(); else setTimeout(() => traer().then(programar), 2500);
})();

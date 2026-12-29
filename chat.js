/* Chat del sitio: pestaña en el borde izquierdo de todas las páginas (Discord y Reclutamiento van a la derecha).
   Funciona solo: basta con cargar este archivo en la página. Leer el general es libre; para escribir se entra con Steam.
   Colores, letra y transparencia son los de las tarjetas del sitio (--card de stats.html), con desenfoque para que se lea sobre la página.
   El icono del clan, arriba, abre un menú oculto con quién se conectó hoy (los mismos que aceptan aparecer en Conectados).
   Tiene globos de mensaje, «Conectados» (quién tiene alguna página del sitio abierta
   con sesión de Steam; cada uno puede ocultarse), mensajes privados con bloqueo y un panel de emojis por categorías.
   En «Privados» cada uno puede activar los avisos: le llega «X quiere comunicarse contigo» con el botón Responder aunque tenga la página
   cerrada (los muestra sw.js, los manda api/_lib/push.js). Por ahí llega también el aviso de la clave del torneo; /torneos los activa con D9AVISOS. El botón abre la página con ?privado=<código> y entra directo a esa conversación.
   Todo sale de /api/peleas?chat=… (ver api/_lib/chat.js). Los iconos son dibujos propios: en el mensaje viajan como :rl: y aquí
   se cambian por el dibujo; para agregar uno, suma una línea a ICONOS. Los emojis viajan tal cual (lista en EMOJIS).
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
    ['trofeo', 'Trofeo', '<path d="M7 2.5h10v6.5a5 5 0 0 1-10 0z" fill="#f2c13c"/><path d="M12 2.5h5v6.5a5 5 0 0 1-5 5z" fill="#c8921a"/><path d="M7 4.5H3.5c0 3.5 1.6 5.2 4.2 5.6M17 4.5h3.5c0 3.5-1.6 5.2-4.2 5.6" fill="none" stroke="#f2c13c" stroke-width="1.6"/><path d="M10.5 13.5h3v4h-3z" fill="#c8921a"/><path d="M7 17.5h10V21H7z" fill="#8a5a2c"/><path d="M8.5 18.6h7v1.3h-7z" fill="#f2c13c"/>'],
    ['corona', 'Corona', '<path d="M2.5 8l4.8 4L12 4.5l4.7 7.5 4.8-4-2 11h-15z" fill="#f2c13c"/><path d="M12 4.5l4.7 7.5 4.8-4-2 11H12z" fill="#c8921a"/><path d="M4.6 17.5h14.8V21H4.6z" fill="#b98a22"/><circle cx="12" cy="13.5" r="1.6" fill="#ee4a36"/><circle cx="7.5" cy="15" r="1.1" fill="#4b8bff"/><circle cx="16.5" cy="15" r="1.1" fill="#4ade6b"/>'],
    ['botiquin', 'Botiquín', '<rect x="2" y="5.5" width="20" height="15.5" rx="3" fill="#eceae4"/><path d="M8.5 5.5V3.5h7v2" fill="none" stroke="#9a968d" stroke-width="1.6"/><path d="M10 8.5h4V11h2.5v4H14v2.5h-4V15H7.5v-4H10z" fill="#e23b2e"/>'],
    ['pad', 'Jump pad', '<ellipse cx="12" cy="19" rx="9.5" ry="3.2" fill="#3a3f47"/><ellipse cx="12" cy="18" rx="7" ry="2.3" fill="#ffb02e"/><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" stroke="#ffe08a" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
    ['portal', 'Teleport', '<ellipse cx="12" cy="12" rx="7.5" ry="10.5" fill="#2b1a4d"/><ellipse cx="12" cy="12" rx="7.5" ry="10.5" fill="none" stroke="#b46bff" stroke-width="2"/><ellipse cx="12" cy="12" rx="4.2" ry="6.8" fill="none" stroke="#e2b8ff" stroke-width="1.2" opacity=".8"/><circle cx="12" cy="12" r="1.9" fill="#fff"/>'],
    ['ping', 'Ping', '<path d="M2.5 18h3.5v4H2.5zM8 14h3.5v8H8zM13.5 10H17v12h-3.5z" fill="#4ade6b"/><path d="M19 5.5h3.5V22H19z" fill="#4ade6b" opacity=".3"/>'],
    ['ns', 'Nice shot', letras('NS', '#2c60c9', '#fff')],
    ['wp', 'Well played', letras('WP', '#8d2be0', '#fff')],
    ['ty', 'Gracias', letras('TY', '#0f9c84', '#fff')],
  ];
  const dib = Object.fromEntries(ICONOS.map(([k, n, s]) => [k, `<svg class="dci" viewBox="0 0 24 24" role="img" aria-label="${n}"><title>${n}</title>${s}</svg>`]));
  // ===== Emojis: [ícono de la pestaña, nombre, emojis separados por espacio] =====
  const EMOJIS = [
    ['😀', 'Caras', '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 👾 🤖'],
    ['👍', 'Gestos', '👍 👎 👌 🤌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐️ 🖖 👋 🤝 🙏 ✍️ 💪 🦾 👏 🙌 👐 🤲 🫶 👊 ✊ 🤛 🤜 🫡 🫣 🫠 🙈 🙉 🙊 👀 👁️ 🧠 🦷 👅 👄'],
    ['❤️', 'Corazones y símbolos', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💯 💢 💥 💫 💦 💨 💬 🗯️ 💭 💤 ✅ ❌ ⭕ ❗ ❓ ‼️ ⁉️ ⚠️ 🚫 🔞 🆗 🆒 🆕 🆙 🔝 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪'],
    ['🐶', 'Animales', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🕷️ 🦂 🐢 🐍 🦎 🦖 🐙 🦑 🦀 🐡 🐠 🐟 🐬 🐳 🦈 🐊 🦍 🐘 🦒 🐪 🐄 🐎 🐖 🐑 🐐 🦌 🐕 🐈 🐓 🦃 🦜 🐇 🐿️'],
    ['🍕', 'Comida', '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🌶️ 🌽 🥕 🧄 🧅 🥔 🍞 🥐 🥖 🧀 🥚 🍳 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍣 🍤 🍦 🍩 🍪 🎂 🍰 🍫 🍬 🍭 🍿 🧂 🥤 ☕ 🍵 🧉 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🍾'],
    ['🎮', 'Juegos y deporte', '🎮 🕹️ 🎯 🎲 ♟️ 🃏 🎰 🎳 🏆 🥇 🥈 🥉 🏅 🎖️ ⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 ⛳ 🛹 🏋️ 🤺 🏁 🚩 🎫 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻'],
    ['🔥', 'Cosas', '🔥 💣 🧨 🔫 🗡️ ⚔️ 🛡️ 🔪 🏹 💊 💉 🩸 💎 💰 💸 ⌚ 📱 💻 ⌨️ 🖥️ 🖱️ 🎙️ 📷 📹 📺 📡 🔋 🔌 💡 🔦 🕯️ 🛒 🎁 🎈 🎉 🎊 🪄 🔮 🧿 🗝️ 🔑 🔒 🔓 🔔 🔕 📣 📢 ⏰ ⏳ ⌛ 🚀 🛸 ✈️ 🚗 🏎️ 🏍️ 🚓 🚑 🚒 🌍 🌎 🌙 ⭐ 🌟 ⚡ ☄️ 🌈 ☀️ ⛅ 🌧️ ❄️ ☃️ 🌊 🌵 🌴 🌲 🍀 🌹 🌻'],
    ['🏁', 'Banderas', '🇨🇱 🇦🇷 🇧🇷 🇵🇪 🇧🇴 🇺🇾 🇵🇾 🇨🇴 🇻🇪 🇪🇨 🇲🇽 🇨🇺 🇺🇸 🇨🇦 🇪🇸 🇵🇹 🇫🇷 🇩🇪 🇮🇹 🇬🇧 🇮🇪 🇳🇱 🇧🇪 🇨🇭 🇸🇪 🇳🇴 🇫🇮 🇩🇰 🇵🇱 🇷🇺 🇺🇦 🇹🇷 🇯🇵 🇰🇷 🇨🇳 🇮🇳 🇦🇺 🇳🇿 🇿🇦 🏳️‍🌈 🏴‍☠️ 🏁 🏳️'],
  ].map(([i, n, l]) => [i, n, l.split(' ')]);
  // un mensaje que es solo emojis o iconos (hasta 6) se ve grande y sin globo, como en Telegram
  const EMO = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u20E3)*/u;
  function soloEmojis(s) {
    let r = String(s).trim(), n = 0;
    while (r) {
      const ic = /^:([a-z]{2,10}):/.exec(r), e = !ic && EMO.exec(r);
      if (ic && Object.hasOwn(dib, ic[1])) r = r.slice(ic[0].length); else if (e) r = r.slice(e[0].length); else return false;
      if (++n > 6) return false; r = r.trimStart();
    }
    return n > 0;
  }

  // ===== Estilos =====
  const css = `
#d9chat,#d9chat *{box-sizing:border-box}
#d9chat{--v:#4ade6b;--oro:#ffb020;--rojo:#de3424;--fondo:rgba(20,23,28,.66);--barra:rgba(16,18,23,.62);--entra:rgba(16,18,23,.62);--sale:rgba(24,74,42,.62);--boton:rgba(25,29,35,.7);--line:rgba(255,255,255,.09);--line2:#30363f;--gris:#a3a9b3;--disp:'Chakra Petch',system-ui,sans-serif;font:400 14px/1.4 Inter,system-ui,sans-serif;color:#ecebe7}
.dc9-tab{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.65rem .35rem;border:1px solid var(--line2);border-left:0;border-radius:0 9px 9px 0;
  background:var(--fondo);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#ecebe7;cursor:pointer;font:700 .64rem 'Chakra Petch',system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;-webkit-tap-highlight-color:transparent;
  box-shadow:inset 2px 0 0 var(--v),0 6px 18px -8px rgba(0,0,0,.8);transition:padding .2s,border-color .2s,box-shadow .2s}
.dc9-tab:hover{padding-left:.6rem;border-color:var(--v);box-shadow:inset 2px 0 0 var(--v),0 0 20px -4px rgba(74,222,107,.6)}
.dc9-tab>svg{width:18px;height:18px;flex:none;color:var(--v)}
.dc9-tab>span{writing-mode:vertical-rl}
.dc9-tab>b{position:absolute;right:-6px;top:-7px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#de3424;color:#fff;font:700 10px/18px 'JetBrains Mono',monospace;letter-spacing:0;text-align:center;box-shadow:0 0 0 2px #0b0c0f}
.dc9-tab>b[hidden]{display:none}
#d9chat :focus-visible{outline:2px solid #fff;outline-offset:2px}
.dc9{position:fixed;left:12px;bottom:12px;z-index:9000;display:flex;flex-direction:column;width:350px;height:min(540px,calc(100dvh - 90px));overflow:hidden;border:1px solid var(--line2);border-radius:12px;background:var(--fondo);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 18px 44px -14px rgba(0,0,0,.85)}
.dc9[hidden],#d9chat.abierto .dc9-tab{display:none}
.dc9-h{flex:none;background:var(--barra);border-bottom:1px solid var(--line)}
.dc9-top{display:flex;align-items:center;gap:.55rem;min-height:50px;padding:.3rem .3rem .3rem .6rem}
.d9k-cara{flex:none;display:grid;place-items:center}.d9k-cara>.dci{width:26px;height:26px}
.d9k-cara .d9k-clan{display:grid;place-items:center;width:88px;height:70px;margin-left:-.2rem;padding:0;border:0;border-radius:8px;background:none;cursor:pointer}
.d9k-clan img{display:block;width:84px;height:auto;transition:transform .15s,filter .15s}
.d9k-clan:hover img,.d9k-clan[aria-expanded="true"] img{transform:scale(1.04);filter:drop-shadow(0 0 5px rgba(74,222,107,.75))}
.dc9-hoy{position:absolute;left:8px;right:8px;top:80px;z-index:3;max-height:min(330px,calc(100% - 90px));overflow-y:auto;overscroll-behavior:contain;padding:.15rem .35rem .4rem;border:1px solid var(--line2);border-radius:10px;background:#12151a;box-shadow:0 14px 30px -8px rgba(0,0,0,.9);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.dc9-hoy[hidden]{display:none}
.dc9-hoy .dc9-u{padding:.35rem .4rem}.dc9-hoy .dc9-u .d9k-av{width:34px;height:34px;font-size:14px}
.dc9-hoy .dc9-u.d9k-yo{cursor:default}.dc9-hoy .dc9-u.d9k-yo:hover{background:none}
.dc9-hoy .dc9-v{margin:1.1rem .6rem}
.dc9-res{display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin:.45rem .2rem .5rem}.dc9-res span{padding:.5rem .7rem;border-radius:8px;background:rgba(255,255,255,.05);font-size:12px;color:var(--gris)}.dc9-res b{display:block;font:700 20px/1.2 var(--disp);color:#fff}
.dc9-ran{display:flex;gap:.4rem;margin:0 .2rem .4rem}.dc9-ran button{flex:1;padding:.4rem;border:1px solid var(--line2);border-radius:8px;background:none;color:var(--gris);font:600 13px var(--disp);cursor:pointer}.dc9-ran button[aria-pressed="true"]{background:rgba(74,222,107,.14);border-color:#4ade6b;color:#fff}
.dc9-top .d9k-av{width:36px;height:36px;font-size:15px}
.dc9-ti{flex:1;min-width:0}
.dc9-ti h2{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 15px var(--disp);letter-spacing:.06em;text-transform:none;color:#fff}
.dc9-ti small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--gris)}
.dc9-ti small.d9k-on{color:var(--v)}
.dc9 .d9k-x{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:8px;background:none;color:var(--gris);cursor:pointer}
.dc9 .d9k-x:hover{background:rgba(255,255,255,.08);color:#fff}
.dc9 .d9k-x[hidden]{display:none}
.dc9 .d9k-x.d9k-ok{width:auto;padding:0 .7rem;border-radius:8px;background:var(--rojo);color:#fff;font:600 12.5px Inter,system-ui,sans-serif}
.dc9-t{display:flex;padding:0 .4rem}
.dc9-t[hidden]{display:none}
.dc9-t button{flex:1;display:flex;align-items:center;justify-content:center;gap:.35rem;height:36px;padding:0 .2rem;border:0;border-bottom:2px solid transparent;background:none;color:var(--gris);font:600 12px var(--disp);letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
.dc9-t button:hover{color:#ecebe7}
.dc9-t button[aria-selected="true"]{color:#fff;border-bottom-color:var(--oro)}
.d9k-b{min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:var(--v);color:#0b0c0f;font:700 11px/19px Inter,system-ui,sans-serif;text-align:center}
.d9k-b.d9k-gris{background:var(--line2);color:#ecebe7}
.d9k-b[hidden]{display:none}
.dc9-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:.45rem .55rem .6rem;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent;
  background:none}
.dc9-d{display:flex;justify-content:center;margin:.55rem 0 .4rem}
.dc9-d span{padding:.12rem .6rem;border:1px solid var(--line);border-radius:6px;background:var(--barra);font:600 11.5px var(--disp);letter-spacing:.05em;color:#d5d8dd}
.dc9-m{position:relative;display:flex;align-items:flex-end;gap:.4rem;margin-top:2px}
.dc9-m.d9k-nuevo{margin-top:.45rem}
.dc9-m.d9k-mio{flex-direction:row-reverse}
.d9k-av{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;object-fit:cover;background:var(--line2);color:#fff;font:600 14px Inter,system-ui,sans-serif}
.dc9-m .d9k-av.d9k-hueco{visibility:hidden}
.dc9-m.d9k-mio .d9k-av,.dc9-m.d9k-priv .d9k-av{display:none}
.d9k-g{position:relative;min-width:72px;max-width:min(80%,262px);padding:.3rem .55rem .28rem .6rem;border:1px solid var(--line);border-radius:9px;background:var(--entra)}
.d9k-mio .d9k-g{background:var(--sale);border-color:rgba(74,222,107,.28)}
.d9k-cola .d9k-g{border-bottom-left-radius:2px}
.d9k-mio.d9k-cola .d9k-g{border-bottom-left-radius:9px;border-bottom-right-radius:2px}
.d9k-q{display:flex;align-items:center;gap:.3rem;min-width:0;margin-bottom:1px}
.d9k-q a,.d9k-q b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 13px Inter,system-ui,sans-serif;color:inherit;text-decoration:none}
.d9k-q a:hover{text-decoration:underline}
.d9k-q i{flex:none;padding:0 .3rem;border-radius:5px;background:rgba(74,222,107,.16);color:var(--v);font:700 9.5px/15px 'Chakra Petch',system-ui,sans-serif;font-style:normal;letter-spacing:.06em}
.d9k-pm{flex:none;display:grid;place-items:center;width:22px;height:20px;margin-left:auto;padding:0;border:0;border-radius:6px;background:none;color:var(--gris);cursor:pointer;opacity:0}
.dc9-m:hover .d9k-pm,.d9k-pm:focus-visible{opacity:1}
.d9k-pm:hover{background:rgba(255,255,255,.1);color:#fff}
.d9k-g p{margin:0;font-feature-settings:"calt" 0;overflow-wrap:anywhere;white-space:pre-wrap;font-size:14px;line-height:1.36;color:#f5f6f7}
.d9k-g .dci{width:19px;height:19px;margin:-3px 1px;vertical-align:middle}
.d9k-g time{float:right;display:inline-flex;align-items:center;gap:2px;margin:.42rem -.1rem -.25rem .55rem;font:400 11px Inter,system-ui,sans-serif;color:rgba(255,255,255,.6);white-space:nowrap}
.d9k-mio .d9k-g time{color:rgba(170,240,190,.75)}
.d9k-g time svg{width:15px;height:10px}
.d9k-solo .d9k-g{min-width:0;padding:0;border:0;background:none}
.d9k-solo .d9k-g p{font-size:36px;line-height:1.15}
.d9k-solo .d9k-g .dci{width:44px;height:44px;margin:2px 2px 0 0}
.d9k-solo .d9k-g time{float:none;display:table;margin:.1rem 0 0 auto;padding:0 .4rem;border-radius:9px;background:rgba(0,0,0,.4);color:#ecebe7}
.d9k-solo .d9k-q{padding:.1rem .45rem;border-radius:9px;background:rgba(0,0,0,.4)}
.d9k-del{position:absolute;top:50%;right:-30px;transform:translateY(-50%);display:grid;place-items:center;width:26px;height:26px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.35);color:#d5d8dd;cursor:pointer;opacity:0}
.d9k-mio .d9k-del{right:auto;left:-30px}
.dc9-m:hover .d9k-del,.d9k-del:focus-visible{opacity:1}
.d9k-del:hover{background:rgba(222,52,36,.35);color:#fff}
.d9k-del.d9k-ok{opacity:1;width:auto;padding:0 .6rem;border-radius:13px;background:#de3424;color:#fff;font:600 12px Inter,system-ui,sans-serif}
.dc9-m.d9k-mio{padding-left:34px}.dc9-m:not(.d9k-mio){padding-right:34px}
@media (hover:none){.d9k-del,.d9k-pm{opacity:.75}}
.dc9-v{margin:1.8rem .9rem;text-align:center;font-size:13.5px;color:#d5d8dd}
.dc9-v .dci{width:38px;height:38px;margin-bottom:.5rem}
.dc9-v b{color:#fff}
.dc9-u{display:flex;align-items:center;gap:.7rem;width:100%;padding:.45rem .5rem;border:0;border-radius:11px;background:none;color:inherit;text-align:left;font:inherit;cursor:pointer}
.dc9-u:hover{background:rgba(255,255,255,.05)}
.dc9-u .d9k-av{width:44px;height:44px;font-size:17px}
.d9k-ava{position:relative;flex:none;display:inline-grid}
.d9k-ava.d9k-on::after{content:"";position:absolute;right:0;bottom:1px;width:12px;height:12px;border:2px solid #14171c;border-radius:50%;background:#4ade6b}
.dc9-top .d9k-ava.d9k-on::after{width:11px;height:11px}
.dc9-u .d9k-tx{flex:1;min-width:0}
.dc9-u .d9k-tx>span{display:flex;align-items:center;gap:.35rem;min-width:0}
.dc9-u b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 14px Inter,system-ui,sans-serif;color:#fff}
.dc9-u .d9k-tx i{flex:none;padding:0 .3rem;border-radius:5px;background:rgba(74,222,107,.16);color:var(--v);font:700 9.5px/15px 'Chakra Petch',system-ui,sans-serif;font-style:normal}
.dc9-u small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:var(--gris)}
.dc9-u small .dci{width:15px;height:15px;vertical-align:-3px}
.dc9-u small.d9k-on{color:var(--v)}
.dc9-u aside{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:.25rem;font-size:11.5px;color:var(--gris)}
.dc9-yo{display:flex;align-items:center;gap:.6rem;margin:.1rem 0 .5rem;padding:.55rem .6rem;border:1px solid var(--line);border-radius:9px;background:var(--barra);font-size:13px;color:#d5d8dd}
.dc9-yo .d9k-av{width:34px;height:34px}
.dc9-yo label{display:flex;align-items:center;gap:.45rem;margin-left:auto;font:400 13px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#d5d8dd;cursor:pointer;white-space:nowrap}
.dc9-yo input{width:34px;height:20px;margin:0;appearance:none;-webkit-appearance:none;border-radius:10px;background:var(--line2);position:relative;cursor:pointer;transition:background .15s}
.dc9-yo input::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}
.dc9-yo input:checked{background:var(--v)}.dc9-yo input:checked::after{transform:translateX(14px)}
.dc9-yo.d9k-avi>svg{flex:none;width:24px;height:24px;color:var(--oro)}.dc9-yo.d9k-avi>div{flex:1;min-width:0}.dc9-yo.d9k-avi b{display:block;font:600 13.5px Inter,system-ui,sans-serif;color:#fff}.dc9-yo.d9k-avi small{display:block;font-size:12.5px;line-height:1.35;color:var(--gris)}
.dc9-yo .d9k-prob{padding:0;border:0;background:none;color:var(--oro);font:600 12.5px Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
.dc9-yo input:disabled{opacity:.5;cursor:default}
.dc9-q{display:flex;align-items:center;gap:.5rem;margin:0 0 .4rem;padding:.35rem .3rem .35rem .6rem;border:1px solid rgba(255,176,32,.4);border-radius:9px;background:rgba(255,176,32,.09);font-size:13px;color:#ecebe7}.dc9-q[hidden]{display:none}
.dc9-q>svg{flex:none;width:19px;height:19px;color:var(--oro)}.dc9-q span{flex:1;min-width:0;line-height:1.3}
.dc9-q button{flex:none;min-height:32px;padding:.3rem .75rem;border:0;border-radius:7px;background:var(--oro);color:#14171c;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer}.dc9-q button:disabled{opacity:.6}
.dc9-q .d9k-no{display:grid;place-items:center;width:32px;padding:0;background:none;color:var(--gris)}.dc9-q .d9k-no svg{width:12px;height:12px}
.dc9-sub{margin:.6rem .5rem .25rem;font:600 12px var(--disp);color:var(--gris);text-transform:uppercase;letter-spacing:.06em}
.dc9-n{position:absolute;right:12px;bottom:100%;transform:translateY(-10px);display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid var(--line2);border-radius:9px;background:rgba(25,29,35,.94);color:#ecebe7;box-shadow:0 2px 8px rgba(0,0,0,.5);cursor:pointer}
.dc9-n:hover{border-color:var(--oro)}
.dc9-n[hidden],.dc9-i[hidden],.dc9-e[hidden]{display:none}
.dc9-p{position:relative;flex:none;padding:.4rem .45rem;border-top:1px solid var(--line);background:var(--barra)}
.dc9[data-v="vivos"] .dc9-p,.dc9[data-v="privados"] .dc9-p{display:none}
.dc9-i{display:flex;flex-direction:column;height:236px;margin:-.4rem -.45rem .4rem;border-bottom:1px solid var(--line)}
.d9k-rej{flex:1;min-height:0;overflow-y:auto;padding:.35rem .4rem;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.d9k-rej h3{margin:.15rem .2rem .3rem;font:600 12px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:var(--gris)}
.d9k-gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(36px,1fr))}
.d9k-gr button{display:grid;place-items:center;height:36px;padding:0;border:0;border-radius:9px;background:none;font:23px/1 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;cursor:pointer}
.d9k-gr button:hover{background:rgba(255,255,255,.08)}
.d9k-gr .dci{width:24px;height:24px;pointer-events:none}
.d9k-cat{flex:none;display:flex;gap:1px;padding:.2rem .3rem;overflow-x:auto;border-top:1px solid var(--line);scrollbar-width:none}
.d9k-cat button{flex:none;display:grid;place-items:center;width:34px;height:32px;padding:0;border:0;border-radius:9px;background:none;font:19px/1 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;cursor:pointer;opacity:.6;filter:grayscale(.5)}
.d9k-cat button:hover{opacity:1;filter:none}
.d9k-cat button[aria-pressed="true"]{opacity:1;filter:none;background:rgba(255,255,255,.1)}
.d9k-cat .dci,.d9k-cat svg{width:20px;height:20px;pointer-events:none}
.dc9-f{display:flex;gap:.35rem;align-items:center;margin:0}
.dc9-f .d9k-cj{flex:1;min-width:0;display:flex;align-items:center;height:40px;padding:0 .2rem 0 .1rem;border:1px solid var(--line2);border-radius:9px;background:var(--barra)}
#d9chat .dc9-f .d9k-cj:focus-within{border-color:var(--oro)}
.dc9-f input{flex:1;min-width:0;height:38px;padding:0 .4rem;border:0;background:none;color:#fff;font:400 14px Inter,system-ui,sans-serif}
.dc9-f input::placeholder{color:var(--gris)}
#d9chat .dc9-f input:focus{outline:0}
.dc9-f button{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:8px;background:none;color:var(--gris);cursor:pointer}
.dc9-f button:hover,.dc9-f button[aria-expanded="true"]{color:var(--oro)}
.dc9-f button svg{width:24px;height:24px;pointer-events:none}
.dc9-f .d9k-env{width:40px;height:40px;border:1px solid #e0533f;border-radius:9px;background:linear-gradient(180deg,#c83a2c,#9c2a1f);color:#fff}.dc9-f .d9k-env:hover{color:#fff;filter:brightness(1.15)}.dc9-f .d9k-env:disabled{opacity:.4;cursor:default}
.dc9-f .d9k-env svg{width:21px;height:21px;margin-left:2px}
.dc9-e{margin:0 .2rem .35rem;font-size:12.5px;color:#ffb0a4}
.dc9-bl{display:flex;align-items:center;justify-content:center;gap:.6rem;min-height:40px;font-size:13px;color:#d5d8dd}
.dc9-bl button{padding:.35rem .8rem;border:1px solid var(--line2);border-radius:8px;background:var(--boton);color:#fff;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer}
.dc9-s{display:flex;align-items:center;justify-content:center;gap:.45rem;min-height:38px;padding:.3rem .6rem;border:1px solid rgba(102,192,244,.55);border-radius:8px;background:rgba(27,40,56,.66);color:#eaf3fa;text-decoration:none;font:600 13px Inter,system-ui,sans-serif}
.dc9-s:hover{border-color:#66c0f4;background:#22344a}
.dc9-s svg{width:18px;height:18px}
.dc9-a{margin:.3rem 0 0;text-align:center;font-size:11.5px;color:#a3a9b3}
@media (max-height:480px){.dc9-tab>span{display:none}.dc9{height:calc(100dvh - 24px)}.dc9-i{height:180px}}
@media (max-width:560px){
  .dc9-tab{padding:.55rem .3rem;font-size:.58rem}.dc9-tab>svg{width:16px;height:16px}
  .dc9{--h:min(500px,calc(var(--alto,100dvh) - 16px));left:8px;bottom:auto;top:calc(var(--arriba,0px) + var(--alto,100dvh) - var(--h) - 8px - env(safe-area-inset-bottom,0px));width:min(350px,calc(100vw - 16px));height:var(--h)}
  .dc9-i{height:200px}
}
@media (pointer:coarse){.dc9-f input{font-size:16px}}
body:has(#juego:not([hidden])) #d9chat{display:none}
.dc9-av{position:fixed;left:46px;top:50%;transform:translateY(-50%);z-index:61;display:block;max-width:min(260px,calc(100vw - 110px));padding:.7rem .9rem;border:1px solid var(--oro);border-radius:10px;background:#14171c;color:#ecebe7;text-align:left;font:400 13px/1.35 Inter,system-ui,sans-serif;box-shadow:0 10px 28px -8px rgba(0,0,0,.9);cursor:pointer}
.dc9-av b{display:block;font:700 14px/1.3 var(--disp);color:var(--oro)}.dc9-av:hover{background:#1b1f26}
#d9chat img.d9k-sis{object-fit:contain;background:#0b0c0f}
@media print{#d9chat{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ===== Armado =====
  const GLOBO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8.5L6 21.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3.5 5.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/></svg>';
  const STEAM = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="21.2" cy="11.4" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="21.2" cy="11.4" r="2.3" fill="currentColor"/><path d="M17.4 14.6l-6.4 4.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="10.2" cy="20.4" r="3.6" fill="currentColor"/><path d="M2 17.2l6.6 2.7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const BASURERO = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M6 4V2h4v2M4 4l.7 10h6.6L12 4M6.7 7v4.5M9.3 7v4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const CARITA = svg('<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.3" fill="currentColor"/><circle cx="15" cy="10" r="1.3" fill="currentColor"/><path d="M8 14.2c1.9 2.4 6.1 2.4 8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>');
  const AVION = svg('<path d="M3 11.5 20.5 4l-3.2 16.2-5.4-4.4-3.1 3v-4.6l7.8-7.4-9.6 6z" fill="currentColor"/>');
  const ATRAS = svg('<path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');
  const CERRAR = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2 2 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const BLOQUEO = svg('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M6 6l12 12" stroke="currentColor" stroke-width="1.9"/>');
  const SOBRE = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m3.5 6.5 8.5 7 8.5-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const RELOJ = svg('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>');
  const VISTO = '<svg viewBox="0 0 16 10" aria-hidden="true"><path d="M1.5 5.5 4.5 8.5 11 1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ABAJO = svg('<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');
  const CAMPANA = svg('<path d="M12 3a6 6 0 0 0-6 6v4.2L4.2 17h15.6L18 13.2V9a6 6 0 0 0-6-6Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.8 20a2.4 2.4 0 0 0 4.4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>');
  const CLAN = '<button type="button" class="d9k-clan" aria-label="Quién se conectó" title="Quién se conectó" aria-expanded="false" aria-controls="dc9-hoy"><img src="/img/thc-icon-224.webp" width="84" height="67" alt=""></button>';
  const raiz = document.createElement('div'); raiz.id = 'd9chat';
  raiz.innerHTML = `<button type="button" class="dc9-tab" aria-label="Abrir el chat" title="Chat de la página">${GLOBO}<span>Chat</span><b hidden></b></button>
<section class="dc9" role="dialog" aria-label="Chat de Delta 9" data-v="general" hidden>
  <div class="dc9-h">
    <div class="dc9-top"><button type="button" class="d9k-x d9k-atras" aria-label="Volver" hidden>${ATRAS}</button><span class="d9k-cara">${CLAN}</span><div class="dc9-ti"><h2>Chat Δ9</h2><small></small></div><button type="button" class="d9k-x d9k-bloq" hidden></button><button type="button" class="d9k-x d9k-cerrar" aria-label="Cerrar el chat">${CERRAR}</button></div>
    <div class="dc9-t" role="tablist" aria-label="Partes del chat"><button type="button" role="tab" data-v="general" aria-selected="true">General <span class="d9k-b" hidden></span></button><button type="button" role="tab" data-v="vivos" aria-selected="false">Conectados <span class="d9k-b d9k-gris" hidden></span></button><button type="button" role="tab" data-v="privados" aria-selected="false">Privados <span class="d9k-b" hidden></span></button></div>
  </div>
  <div class="dc9-hoy" id="dc9-hoy" role="region" aria-label="Se conectaron" tabindex="-1" hidden></div>
  <div class="dc9-l" role="log" aria-live="polite" tabindex="0" aria-label="Mensajes"><p class="dc9-v">Cargando…</p></div>
  <div class="dc9-p"><button type="button" class="dc9-n" aria-label="Bajar a los mensajes nuevos" hidden>${ABAJO}</button><div class="d9k-pie"></div></div>
</section>`;
  document.body.appendChild(raiz);
  const $ = s => raiz.querySelector(s), tab = $('.dc9-tab'), caja = $('.dc9'), lista = $('.dc9-l'), pie = $('.d9k-pie'), num = $('.dc9-tab>b'), nuevos = $('.dc9-n');
  const atras = $('.d9k-atras'), cara = $('.d9k-cara'), titulo = $('.dc9-ti h2'), sub = $('.dc9-ti small'), bloq = $('.d9k-bloq'), pestanas = $('.dc9-t'), menuHoy = $('.dc9-hoy');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const conIconos = s => esc(s).replace(/:([a-z]{2,10}):/g, (t, k) => Object.hasOwn(dib, k) ? dib[k] : t);
  const memo = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sin guardar */ } return null; };
  const json = (k, d) => { try { return JSON.parse(memo(k)) || d; } catch { return d; } };

  const SIS = 'd9d9d9d9d9d9';                                                     // «Torneo Δ9»: manda la clave de cada partido (api/_lib/avisos.js) y no recibe mensajes
  let YO = null, DUDA = false, abierto = false, VISTA = 'general', CON = null, MSJ = [], mios = [], DMS = [], misDm = [], VIVOS = null, HOY = null, CONV = [], BLOQ = false;
  let pintado = '', visto = +memo('d9chat-visto') || 0, reloj = 0, rLatido = 0, rVivos = 0, ultimo = Date.now(), pidiendo = false, configurado = true, cargado = false, vuelta = 'privados';
  const leidos = json('d9chat-leidos', {}), fuera = new Set();                    // leidos: hasta cuándo leí cada privado · fuera: borrados que la caché todavía puede traer
  const oculto = () => memo('d9chat-oculto') === '1';
  const logueado = () => !!(YO && YO.logged);

  // ===== Avisos con la página cerrada =====
  const PIDE = /^[0-9a-f]{12}$/.exec(new URLSearchParams(location.search).get('privado') || '');      // se llega así desde el botón Responder de un aviso
  const PUEDE = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const IPHONE = !PUEDE && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;      // Safari los da solo con la página agregada a la pantalla de inicio
  let AVI = false, aviVa = false, aviFalla = '', aviDice = '', revision = null;   // activados aquí · activándose · qué salió mal · respuesta de Probar · revisarAvisos en marcha
  const suscripcion = async () => { const r = await navigator.serviceWorker.getRegistration('/'); return r ? r.pushManager.getSubscription() : null; };
  const bytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const mismaLlave = s => { const k = s.options && s.options.applicationServerKey; return !k || String(new Uint8Array(k)) === String(bytes(YO.llave)); };
  async function suscribir() {                                                    // anota este navegador; se repite cada semana por si el navegador cambió su dirección
    const r = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
    let s = await r.pushManager.getSubscription(); if (s && !mismaLlave(s)) { await s.unsubscribe(); s = null; }
    s = s || await r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: bytes(YO.llave)});
    const k = s.toJSON().keys, x = await manda({avisos: {e: s.endpoint, p: k.p256dh, a: k.auth}}); if (x.error) throw new Error(x.error);
    memo('d9chat-avisos', JSON.stringify({u: YO.u, t: Date.now()})); AVI = true;
  }
  async function activarAvisos(si) {
    if (aviVa) return; aviVa = true; aviFalla = aviDice = ''; pintar(true); avisoDm();
    try {
      if (!si) { const s = await suscripcion(); AVI = false; memo('d9chat-avisos', null); if (s) { await manda({sinavisos: s.endpoint}); await s.unsubscribe(); } }
      else if (await Notification.requestPermission() === 'granted') await suscribir();
      else if (Notification.permission !== 'denied') aviFalla = 'Falta que aceptes el permiso que muestra el navegador.';
    } catch { aviFalla = navigator.brave ? 'Brave los trae apagados: Configuración › Privacidad › «Usar los servicios de Google para mensajes push».' : 'Este navegador no dejó activarlos. Intenta de nuevo.'; }
    aviVa = false; pintar(true); avisoDm();
  }
  async function probarAviso() {
    const r = await manda({probar: 1}); aviDice = r.error || (r.probado ? 'Enviado. Si no lo ves, revisa que las notificaciones del navegador estén permitidas en tu equipo.' : 'No llegó. Apágalos y actívalos de nuevo.');
    pintar(true); return aviDice;
  }
  // Para /torneos (inscripcion.js). estado(): 'sesion' falta entrar con Steam · 'iphone' hay que agregar la página a inicio · 'no' este navegador no puede · 'bloqueado' · 'falta' · 'si'
  window.D9AVISOS = {
    async estado() { if (!YO || DUDA) await quienSoy(); await revision; return !logueado() ? 'sesion' : IPHONE ? 'iphone' : !PUEDE || !YO.llave ? 'no' : AVI ? 'si' : Notification.permission === 'denied' ? 'bloqueado' : 'falta'; },
    async activar() { await activarAvisos(true); return aviFalla; }, probar: probarAviso
  };
  async function revisarAvisos() {                                                // al saber quién entró
    const g = json('d9chat-avisos', null); if (!PUEDE || !g || !logueado()) return;
    try {
      const s = await suscripcion();
      if (g.u !== YO.u) { memo('d9chat-avisos', null); if (s) await s.unsubscribe(); }      // entró otra persona en este navegador: no le tocan los avisos de la anterior
      else if (Notification.permission === 'granted') { if (!s || !mismaLlave(s) || Date.now() - g.t > 7 * 864e5) await suscribir(); AVI = true; }
      pintar(true); avisoDm();
    } catch { /* se intenta la próxima vez */ }
  }
  function filaAvisos() {                                                         // arriba de «Privados»
    if (!PUEDE && !IPHONE || !YO.llave) return '';
    const no = PUEDE && Notification.permission === 'denied';
    const t = IPHONE ? 'En iPhone: toca Compartir, «Agregar a inicio», y abre la página desde ahí.' : no ? 'Los bloqueaste en este navegador. Se permiten en el candado, junto a la dirección.' : aviFalla || aviDice || (AVI ? 'Activados en este navegador.' : 'Privados y claves del torneo, aunque tengas la página cerrada.');
    return `<div class="dc9-yo d9k-avi">${CAMPANA}<div><b>Avisarme si me escriben</b><small>${t}${AVI && !aviDice ? ' <button type="button" class="d9k-prob">Probar</button>' : ''}</small></div>${IPHONE || no ? '' : `<label><input type="checkbox" class="d9k-avis"${AVI ? ' checked' : ''}${aviVa ? ' disabled' : ''} aria-label="Avisarme si me escriben"></label>`}</div>`;
  }
  function avisoDm() {                                                            // en una conversación, a quien no los ha activado
    const c = pie.querySelector('.dc9-q'); if (!c) return;
    c.hidden = !(PUEDE && YO.llave && !AVI && Notification.permission !== 'denied' && memo('d9chat-avisos-no') !== '1');
    c.querySelector('span').textContent = aviFalla || '¿Te avisamos cuando te responda?'; c.querySelector('button').disabled = aviVa;
  }

  // ===== Pintar =====
  const dia = t => { const d = new Date(t).toDateString(), a = new Date(); if (d === a.toDateString()) return 'Hoy'; a.setDate(a.getDate() - 1); return d === a.toDateString() ? 'Ayer' : new Date(t).toLocaleDateString('es-CL', {day: 'numeric', month: 'long'}); };
  const hora = t => new Date(t).toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit', hour12: false});
  const cuando = t => dia(t) === 'Hoy' ? hora(t) : dia(t) === 'Ayer' ? 'Ayer' : new Date(t).toLocaleDateString('es-CL', {day: 'numeric', month: 'short'});
  const alFinal = () => lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60;
  const bajar = () => { lista.scrollTop = lista.scrollHeight; nuevos.hidden = true; };
  const COLORES = ['#ff8e86', '#ffb26b', '#b59cff', '#5fd3bc', '#6ec9ff', '#7fa6ff', '#ff8fcf'];      // como en Telegram: cada uno con su color
  const colorDe = x => x.c ? '#4ade6b' : COLORES[[...String(x.u || x.n || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORES.length];
  const enLinea = u => !!(VIVOS && VIVOS.some(x => x.u === u));
  const foto = (x, on) => {
    const a = x.u === SIS ? '<img class="d9k-av d9k-sis" src="/img/thc-icon-112.webp" alt="">' : /^https:\/\/[a-z0-9.-]+\.steamstatic\.com\//i.test(x.a || '') ? `<img class="d9k-av" src="${esc(x.a)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="d9k-av" aria-hidden="true" style="background:${colorDe(x)}">${esc([...String(x.n || '?')][0].toUpperCase())}</span>`;
    return `<span class="d9k-ava${on ? ' d9k-on' : ''}">${a}</span>`;
  };
  const insignia = x => x.c ? '<i title="Miembro del clan">Δ9</i>' : '';
  function fila(m, ant, sig, quien) {                                             // un globo: general (m trae quién es) o privado (quien)
    const q = quien || m, mio = logueado() && m.u === YO.u, nuevoDia = !ant || dia(ant.t) !== dia(m.t), primero = nuevoDia || ant.u !== m.u || m.t - ant.t >= 300000;
    const ultimoDe = !sig || dia(sig.t) !== dia(m.t) || sig.u !== m.u || sig.t - m.t >= 300000, n = esc(q.n), solo = soloEmojis(m.m);
    const nombre = q.p != null ? `<a href="/stats.html#p-${esc(q.p)}" title="Ver sus estadísticas">${n}</a>` : `<b>${n}</b>`;
    const pm = !quien && logueado() && !mio ? `<button type="button" class="d9k-pm" data-u="${esc(m.u)}" aria-label="Mensaje privado a ${n}" title="Mensaje privado">${SOBRE}</button>` : '';
    const cabeza = !quien && !mio && primero ? `<div class="d9k-q" style="color:${colorDe(q)}">${nombre}${insignia(q)}${pm}</div>` : '';
    const del = !quien && logueado() && (YO.clan || mio) ? `<button type="button" class="d9k-del" data-i="${esc(m.i)}" aria-label="Borrar mensaje" title="Borrar">${BASURERO}</button>` : '';
    const av = quien || mio ? '' : ultimoDe ? foto(q) : '<span class="d9k-av d9k-hueco"></span>';
    return (nuevoDia ? `<div class="dc9-d"><span>${dia(m.t)}</span></div>` : '')
      + `<div class="dc9-m${mio ? ' d9k-mio' : ''}${quien ? ' d9k-priv' : ''}${primero ? ' d9k-nuevo' : ''}${ultimoDe ? ' d9k-cola' : ''}${solo ? ' d9k-solo' : ''}">${av}<div class="d9k-g">${cabeza}<p>${conIconos(m.m)}<time datetime="${new Date(m.t).toISOString()}" title="${esc(new Date(m.t).toLocaleString('es-CL'))}">${hora(m.t)}${mio ? VISTO : ''}</time></p>${del}</div></div>`;
  }
  const visibles = () => { const ids = new Set(MSJ.map(m => m.i)); return [...MSJ, ...mios.filter(m => !ids.has(m.i))].filter(m => !fuera.has(m.i)).sort((a, b) => a.t - b.t); };
  const visiblesDm = () => { const ids = new Set(DMS.map(m => m.i)); return [...DMS, ...misDm.filter(m => !ids.has(m.i))].sort((a, b) => a.t - b.t); };
  const sinLeer = () => CONV.filter(c => logueado() && c.de !== YO.u && c.t > (leidos[c.u] || 0)).length;
  const marcarLeido = (u, t) => { if (t > (leidos[u] || 0)) { leidos[u] = t; const l = Object.entries(leidos).sort((a, b) => b[1] - a[1]).slice(0, 60); memo('d9chat-leidos', JSON.stringify(Object.fromEntries(l))); } };
  const pedirSesion = t => `<div class="dc9-v">${dib.thc}<br>${t}</div>`;

  function cabecera() {                                                           // arriba: el chat y sus pestañas, o la persona del privado
    caja.dataset.v = VISTA; const dm = VISTA === 'dm';
    atras.hidden = !dm; pestanas.hidden = dm; bloq.hidden = !dm || !logueado() || CON.u === SIS;
    if (dm) {
      cara.innerHTML = foto(CON, enLinea(CON.u)); titulo.textContent = CON.n || 'Jugador de Steam';
      const on = enLinea(CON.u); sub.textContent = CON.u === SIS ? 'avisos automáticos · solo los ves tú' : BLOQ ? 'Bloqueado' : on ? 'en línea' : 'privado · solo lo ven ustedes dos'; sub.className = on && !BLOQ ? 'd9k-on' : '';
      if (!bloq.classList.contains('d9k-ok')) { bloq.innerHTML = BLOQUEO; bloq.setAttribute('aria-label', BLOQ ? 'Desbloquear' : 'Bloquear'); bloq.title = BLOQ ? 'Desbloquear' : 'Bloquear'; }
    } else {
      if (!cara.querySelector('.d9k-clan')) cara.innerHTML = CLAN; titulo.textContent = 'Chat Δ9';
      const n = VIVOS ? VIVOS.length : 0; sub.textContent = !logueado() ? 'Entra con Steam para escribir' : n ? `${n} ${n === 1 ? 'conectado' : 'conectados'}` : 'Delta 9'; sub.className = '';
      pestanas.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === VISTA)));
    }
  }
  function contadores(gen) {
    const [bg, bv, bp] = pestanas.querySelectorAll('.d9k-b'), p = sinLeer(), n = VIVOS ? VIVOS.filter(x => !logueado() || x.u !== YO.u).length : 0;
    bg.hidden = !gen; bg.textContent = gen > 9 ? '9+' : gen; bv.hidden = !n; bv.textContent = n; bp.hidden = !p; bp.textContent = p;
    const s = gen + p; num.hidden = !s; num.textContent = s > 9 ? '9+' : s;
    tab.setAttribute('aria-label', s ? `Abrir el chat, ${s} ${s === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}` : 'Abrir el chat');
  }
  function pintar(forzar) {
    const l = visibles(), fin = l[l.length - 1];
    if (abierto) {
      let html = null, marca = VISTA + (YO ? YO.u + '' + YO.clan : '') + configurado;
      if (VISTA === 'general') {
        marca += cargado + l.map(m => m.i).join();
        if (marca !== pintado || forzar) html = l.length ? l.map((m, i) => fila(m, l[i - 1], l[i + 1])).join('') : !cargado ? '<p class="dc9-v">Cargando…</p>' : `<div class="dc9-v">${dib.frag}<br>${configurado ? 'Todavía no hay mensajes.<br>¡Haz el primer frag!' : 'El chat todavía no está conectado.'}</div>`;
      } else if (VISTA === 'dm') {
        const d = visiblesDm(); marca += CON.u + BLOQ + d.map(m => m.i).join();
        if (marca !== pintado || forzar) { const yo = YO.perfil || {n: 'Tú'}; html = d.length ? d.map((m, i) => fila(m, d[i - 1], d[i + 1], m.u === YO.u ? yo : CON)).join('') : `<div class="dc9-v">${foto(CON)}<br><br>Escríbele a <b>${esc(CON.n)}</b>.<br>Solo ustedes dos ven esta conversación.<br>Se borra sola tras 30 días sin mensajes.</div>`; }
        if (d.length) marcarLeido(CON.u, d[d.length - 1].t);
      } else if (VISTA === 'vivos') {
        marca += JSON.stringify(VIVOS) + oculto();
        if (marca !== pintado || forzar) html = !logueado() ? pedirSesion('Entra con Steam para ver quién está conectado y mandar mensajes privados.') : vivosHtml();
      } else {
        marca += JSON.stringify(CONV) + JSON.stringify(leidos) + (VIVOS || []).map(x => x.u).join();
        if (marca !== pintado || forzar) html = !logueado() ? pedirSesion('Entra con Steam para mandar y recibir mensajes privados.') : privadosHtml();
      }
      if (html !== null) {
        const conversa = VISTA === 'general' || VISTA === 'dm', abajo = conversa && (!pintado || alFinal()), antes = lista.scrollTop, cambio = !pintado.startsWith(VISTA);
        lista.innerHTML = html; pintado = marca;
        if (abajo) bajar(); else if (conversa) { lista.scrollTop = antes; nuevos.hidden = false; } else if (cambio) lista.scrollTop = 0; else lista.scrollTop = antes;
      }
      if (VISTA === 'general' && fin && fin.t > visto) memo('d9chat-visto', visto = fin.t);
      cabecera();
    }
    contadores(l.filter(m => m.t > Math.max(visto, Date.now() - 864e5) && !(logueado() && m.u === YO.u)).length);
  }
  function vivosHtml() {
    const yo = YO.perfil || {n: 'Tú', u: YO.u}, otros = (VIVOS || []).filter(x => x.u !== YO.u).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, 'es'));
    return `<div class="dc9-yo">${foto(yo, !oculto())}<span>Tú</span><label>Aparecer conectado <input type="checkbox" class="d9k-vis"${oculto() ? '' : ' checked'} aria-label="Aparecer como conectado"></label></div>`
      + (VIVOS === null ? '<p class="dc9-v">Cargando…</p>' : otros.length ? `<p class="dc9-sub">En línea · ${otros.length}</p>` + otros.map(x => `<button type="button" class="dc9-u" data-u="${esc(x.u)}">${foto(x, true)}<span class="d9k-tx"><span><b>${esc(x.n)}</b>${insignia(x)}</span><small class="d9k-on">en línea</small></span><aside>${SOBRE}</aside></button>`).join('')
        : `<div class="dc9-v">${dib.ping}<br>No hay nadie más conectado ahora.<br>Aquí aparecen los que tienen la página abierta con Steam.</div>`);
  }
  let RES = null, RANGO = 'hoy', DESDE = 0;
  const cifra = v => v == null ? '—' : Number(v).toLocaleString('es-CL');
  function pintarHoy(falla) {                                                     // el menú oculto del icono del clan: resumen y quién se conectó
    const todos = HOY || [], deHoy = todos.filter(x => x.t >= DESDE), l = RANGO === 'hoy' ? deHoy : todos, fila = x => {
      const yo = x.u === YO.u, on = enLinea(x.u), dentro = `${foto(x, on)}<span class="d9k-tx"><span><b>${esc(x.n)}</b>${insignia(x)}</span><small${on ? ' class="d9k-on"' : ''}>${on ? 'en línea' : x.t >= DESDE ? 'última vez ' + hora(x.t) : 'última vez ' + cuando(x.t)}</small></span>`;
      return yo ? `<div class="dc9-u d9k-yo">${dentro}<aside>Tú</aside></div>` : `<button type="button" class="dc9-u" data-u="${esc(x.u)}" title="Mensaje privado">${dentro}<aside>${SOBRE}</aside></button>`;
    };
    const R = RES || {}, pest = (k, t, n) => `<button type="button" data-rango="${k}" aria-pressed="${RANGO === k}">${t} <b>${cifra(n)}</b></button>`;
    menuHoy.innerHTML = `<div class="dc9-res"><span><b>${cifra(R.visitasHoy)}</b>visitas hoy</span><span><b>${cifra(R.visitasTotal)}</b>visitas en total</span></div>
      <div class="dc9-ran">${pest('hoy', 'Hoy', HOY ? deHoy.length : R.hoy)}${pest('semana', '7 días', HOY ? todos.length : R.semana)}</div>`
      + (!logueado() ? '<div class="dc9-v">Entra con Steam para ver quiénes se conectaron.</div>'
      : l.length ? l.map(fila).join('') : `<p class="dc9-v">${falla ? 'No se pudo cargar, intenta de nuevo.' : HOY ? (RANGO === 'hoy' ? 'Todavía no se conecta nadie hoy.' : 'Nadie se ha conectado en los últimos 7 días.') : 'Cargando…'}</p>`);
  }
  async function verHoy(si) {
    menuHoy.hidden = !si; const b = $('.d9k-clan'); if (b) b.setAttribute('aria-expanded', String(si));
    if (!si) return;
    pintarHoy(); menuHoy.scrollTop = 0;
    let falla = false;
    const pide = u => fetch('/api/peleas?chat=' + u, {credentials: 'same-origin'}).then(r => r.ok ? r.json() : null).catch(() => null);
    const [res, j] = await Promise.all([pide('resumen'), logueado() ? pide('semana') : null, logueado() ? traerVivos() : null]);
    if (res && res.configured) RES = res;
    if (j && Array.isArray(j.semana)) { DESDE = j.desde; HOY = j.semana.filter(x => x && x.u && x.t); } else falla = logueado();
    if (!menuHoy.hidden) pintarHoy(falla);
  }
  function privadosHtml() {
    if (!CONV.length) return filaAvisos() + `<div class="dc9-v">${SOBRE.replace('width="15" height="15"', 'width="38" height="38"')}<br><br>No tienes mensajes privados.<br>Abre <b>Conectados</b> o toca ✉ junto a un nombre del general.</div>`;
    return filaAvisos() + CONV.map(c => {
      const nuevo = c.de !== YO.u && c.t > (leidos[c.u] || 0);
      return `<button type="button" class="dc9-u" data-u="${esc(c.u)}">${foto(c, enLinea(c.u))}<span class="d9k-tx"><span><b>${esc(c.n || 'Jugador de Steam')}</b>${insignia(c)}</span><small>${c.de === YO.u ? 'Tú: ' : ''}${conIconos(c.m)}</small></span><aside>${cuando(c.t)}${nuevo ? '<span class="d9k-b">1</span>' : ''}</aside></button>`;
    }).join('');
  }
  const error = t => { const e = $('.dc9-e'); if (!e) return; const abajo = alFinal(); e.textContent = t || ''; e.hidden = !t; if (abajo) bajar(); };

  // ===== Escribir =====
  const RECIENTES = 'd9chat-recientes';
  function panelEmojis() {
    const rec = json(RECIENTES, []).filter(x => typeof x === 'string').slice(0, 24);
    const cats = [...(rec.length ? [['rec', RELOJ, 'Recientes', rec]] : []), ['quake', dib.quad, 'Iconos de Quake', ICONOS.map(([k]) => ':' + k + ':')], ...EMOJIS.map(([i, n, l], j) => ['e' + j, i, n, l])];
    const boton = x => { const ic = /^:([a-z]{2,10}):$/.exec(x); return ic && dib[ic[1]] ? `<button type="button" data-k="${esc(x)}" title="${esc((ICONOS.find(z => z[0] === ic[1]) || [])[1])}">${dib[ic[1]]}</button>` : `<button type="button" data-k="${esc(x)}">${esc(x)}</button>`; };
    return `<div class="d9k-rej">${cats.map(([id, , n, l]) => `<h3 id="dc9-c-${id}">${n}</h3><div class="d9k-gr">${l.map(boton).join('')}</div>`).join('')}</div>`
      + `<div class="d9k-cat">${cats.map(([id, i, n], j) => `<button type="button" data-c="${id}" title="${esc(n)}" aria-label="${esc(n)}" aria-pressed="${j === 0}">${i}</button>`).join('')}</div>`;
  }
  function pintarPie() {
    if (!YO || DUDA && !YO.logged) {                                     // todavía no se sabe, o no se pudo saber: no es lo mismo que no tener sesión
      pie.innerHTML = DUDA ? '<div class="dc9-bl">No se pudo comprobar tu sesión. <button type="button" class="d9k-otra">Reintentar</button></div>' : '<div class="dc9-bl">Comprobando tu sesión…</div>';
      if (DUDA) $('.d9k-otra').onclick = async () => { YO = null; DUDA = false; pintarPie(); await quienSoy(); pintarPie(); pintar(true); if (logueado()) { latido(); traerVivos(); programar(); } };
      return;
    }
    if (!logueado()) {
      const vuelve = encodeURIComponent((location.pathname + (/[?&](?:prueba|privado)=/.test(location.search) ? location.search : '') + location.hash).replace(/,/g, '%2C'));      // el login no acepta comas sueltas
      pie.innerHTML = `<a class="dc9-s" href="/api/steam/login?next=${vuelve}">${STEAM}Entrar con Steam para escribir</a><p class="dc9-a">Todos ven tu nombre y tu foto de Steam.</p>`;
      $('.dc9-s').onclick = () => { try { sessionStorage.setItem('d9chat', '1'); } catch { /* al volver no se abre solo */ } };
      return;
    }
    if (VISTA === 'dm' && CON.u === SIS) { pie.innerHTML = '<div class="dc9-bl">Aviso automático: aquí no se responde.</div>'; return; }
    if (VISTA === 'dm' && BLOQ) {
      pie.innerHTML = `<div class="dc9-bl">La bloqueaste: no puede escribirte. <button type="button" class="d9k-desb">Desbloquear</button></div><p class="dc9-e" role="alert" hidden></p>`;
      $('.d9k-desb').onclick = () => bloquear(false); return;
    }
    pie.innerHTML = `${VISTA === 'dm' ? `<div class="dc9-q" hidden>${CAMPANA}<span></span><button type="button">Activar</button><button type="button" class="d9k-no" aria-label="Ahora no" title="Ahora no">${CERRAR}</button></div>` : ''}<p class="dc9-e" role="alert" hidden></p><div class="dc9-i" id="dc9-i" hidden></div>
<form class="dc9-f"><div class="d9k-cj"><button type="button" class="d9k-ic" aria-label="Emojis e iconos" title="Emojis e iconos" aria-expanded="false" aria-controls="dc9-i">${CARITA}</button><input type="text" maxlength="${LARGO}" autocomplete="off" enterkeyhint="send" placeholder="${VISTA === 'dm' ? 'Mensaje privado…' : 'Mensaje…'}" aria-label="Escribe un mensaje"></div><button type="submit" class="d9k-env" aria-label="Enviar" title="Enviar" disabled>${AVION}</button></form>`;
    const f = $('.dc9-f'), inp = f.querySelector('input'), env = $('.d9k-env'), ic = $('.d9k-ic'), panel = $('.dc9-i');
    if (VISTA === 'dm') { const [si, no] = pie.querySelectorAll('.dc9-q button'); si.onclick = () => activarAvisos(true); no.onclick = () => { memo('d9chat-avisos-no', '1'); avisoDm(); }; avisoDm(); }
    let va = false;
    const listo = () => { env.disabled = va || !inp.value.trim(); };
    const emojis = si => {
      const abajo = alFinal(); if (si && !panel.firstChild) panel.innerHTML = panelEmojis();
      panel.hidden = !si; ic.setAttribute('aria-expanded', String(si)); if (abajo) bajar();
    };
    inp.oninput = () => { listo(); error(''); };
    ic.onclick = () => emojis(panel.hidden);
    panel.addEventListener('click', e => {
      const c = e.target.closest('[data-c]');
      if (c) { panel.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', String(b === c))); const h = panel.querySelector('#dc9-c-' + c.dataset.c); if (h) panel.querySelector('.d9k-rej').scrollTop = h.offsetTop - 6; return; }
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k, a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? a, pre = inp.value.slice(0, a), icono = k.startsWith(':');
      const pone = icono ? `${pre && !/\s$/.test(pre) ? ' ' : ''}${k} ` : k, todo = pre + pone + inp.value.slice(z);
      if ([...todo].length > LARGO) return error(`Máximo ${LARGO} letras por mensaje`);
      inp.value = todo; inp.setSelectionRange(a + pone.length, a + pone.length); listo();
      memo(RECIENTES, JSON.stringify([k, ...json(RECIENTES, []).filter(x => x !== k)].slice(0, 24)));
      if (matchMedia('(hover:hover)').matches) inp.focus();                       // en celular no se abre el teclado con cada emoji
    });
    f.onsubmit = async e => {
      e.preventDefault(); const m = inp.value.trim(); if (!m || va) return;
      va = true; listo(); error('');
      const dm = VISTA === 'dm', para = dm && CON.u, r = await manda(dm ? {para, m} : {m}); va = false;
      if (r.mensaje) {
        inp.value = ''; emojis(false); ultimo = Date.now();
        if (dm) { if (VISTA === 'dm' && CON.u === para) misDm.push(r.mensaje); actualizarConv(para, r.mensaje); } else mios.push(r.mensaje);
        pintar(); bajar(); programar();
      } else error(r.error);
      listo();
    };
  }
  function actualizarConv(u, m) {                                                 // mi privado recién mandado, sin esperar al servidor
    const c = CONV.find(x => x.u === u) || CON; CONV = [{...c, u, t: m.t, de: YO.u, m: [...m.m].slice(0, 70).join('')}, ...CONV.filter(x => x.u !== u)];
  }

  // ===== Datos =====
  async function manda(cuerpo) {
    try {
      const r = await fetch(URL_CHAT, {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo)}), j = await r.json();
      if (r.status === 401) { YO = {logged: false}; DUDA = false; memo('d9chat-yo', null); pintarPie(); pintar(true); }
      return r.ok ? j : {error: j.error || 'No se pudo enviar, intenta de nuevo'};
    } catch { return {error: 'No se pudo enviar, revisa tu conexión'}; }
  }
  async function traer() {
    if (pidiendo) return; pidiendo = true;
    try {
      const r = await fetch(URL_CHAT, {credentials: 'same-origin'}), j = r.ok ? await r.json() : null;
      if (!j || !Array.isArray(j.mensajes)) throw 0;
      const antes = MSJ.length ? MSJ[MSJ.length - 1].i : '';
      MSJ = j.mensajes.filter(m => m && m.i && m.m && m.t); configurado = j.configured !== false; cargado = true;
      if (MSJ.length && MSJ[MSJ.length - 1].i !== antes) ultimo = Date.now();
      mios = mios.filter(m => Date.now() - m.t < 20000);                          // la respuesta puede venir de la caché, unos segundos atrás
      pintar();
    } catch { if (abierto && VISTA === 'general' && !cargado) lista.innerHTML = '<p class="dc9-v">El chat no responde. Reintentando…</p>'; }
    pidiendo = false;
  }
  async function traerDm() {
    if (!CON || !logueado()) return; const u = CON.u;
    try {
      const r = await fetch('/api/peleas?chat=dm&con=' + encodeURIComponent(u), {credentials: 'same-origin'}), j = r.ok ? await r.json() : null;
      if (r.status === 401) { YO = {logged: false}; DUDA = false; memo('d9chat-yo', null); pintarPie(); }
      if (!j || !Array.isArray(j.mensajes) || !CON || CON.u !== u) return;
      const antes = DMS.length ? DMS[DMS.length - 1].i : '', b = !!j.bloqueado;
      DMS = j.mensajes.filter(m => m && m.i && m.m && m.t); if (j.el) CON = {...CON, ...j.el, u};
      if (DMS.length && DMS[DMS.length - 1].i !== antes) ultimo = Date.now();
      misDm = misDm.filter(m => !DMS.some(x => x.i === m.i));
      if (b !== BLOQ) { BLOQ = b; pintarPie(); }
      pintar();
    } catch { /* reintenta en la próxima vuelta */ }
  }
  async function traerVivos() {
    if (!logueado()) return;
    try {
      const r = await fetch('/api/peleas?chat=vivos', {credentials: 'same-origin'}), j = r.ok ? await r.json() : null;
      if (j && Array.isArray(j.vivos)) { VIVOS = j.vivos; pintar(); }
    } catch { /* la lista queda como estaba */ }
  }
  function avisoClave() {                                                         // llegó la clave de un partido: un cartel junto a la pestaña, que abre el mensaje
    const c = CONV.find(x => x.u === SIS), hay = !!(c && c.t > (leidos[SIS] || 0) && !abierto && Date.now() - c.t < 3 * 36e5); let b = raiz.querySelector('.dc9-av');
    if (!hay) { if (b) b.remove(); return; }
    if (b) return; b = document.createElement('button'); b.type = 'button'; b.className = 'dc9-av'; b.innerHTML = /^Tu partido/.test(c.m) ? '<b>Te llegó la clave de tu partido</b><span>Toca para verla</span>' : `<b>${esc(c.m)}</b><span>Toca para ver más</span>`;      // a los admins también les avisa de un server caído
    b.onclick = async () => { const x = CONV.find(y => y.u === SIS); b.remove(); await abrir(); if (x) abrirDm(x); }; raiz.appendChild(b);
  }
  async function latido() {                                                       // "tengo la página abierta" y mis privados
    clearTimeout(rLatido); if (document.hidden) return;
    try {
      const r = await fetch(URL_CHAT, {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({hola: 1, oculto: oculto()})});
      if (r.status === 401) { if (YO && YO.logged) { YO = {logged: false}; DUDA = false; pintarPie(); } memo('d9chat-yo', null); return; }
      const j = r.ok ? await r.json() : null;
      if (j && Array.isArray(j.conv)) {
        if (YO && YO.logged && j.yo) YO.perfil = j.yo;
        const antes = sinLeer(); CONV = j.conv.filter(c => c && c.u && c.t);
        if (CON) { const c = CONV.find(x => x.u === CON.u); if (VISTA === 'dm' && c && c.de !== YO.u && !DMS.some(m => m.t === c.t)) traerDm(); }
        pintar(); avisoClave(); if (sinLeer() > antes && !abierto) tab.animate?.([{transform: 'translateY(-50%) scale(1)'}, {transform: 'translateY(-50%) scale(1.12)'}, {transform: 'translateY(-50%) scale(1)'}], {duration: 450});
      }
    } catch { /* la próxima vuelta */ }
    rLatido = setTimeout(latido, !abierto ? 120000 : VISTA === 'privados' ? 15000 : 60000);
  }
  // general abierto: cada 4 s (12 s si nadie escribe hace 2 min) · privado abierto: igual · cerrado u otra pestaña: el general cada 2 min, para el globito
  function programar() {
    clearTimeout(reloj); clearTimeout(rVivos); if (document.hidden) return;
    const activo = abierto && (VISTA === 'general' || VISTA === 'dm'), pausa = !activo ? 120000 : Date.now() - ultimo > 120000 ? 12000 : VISTA === 'dm' ? 5000 : 4000;
    reloj = setTimeout(async () => { await (abierto && VISTA === 'dm' ? traerDm() : traer()); programar(); }, pausa);
    if (abierto && logueado()) rVivos = setTimeout(async () => { await traerVivos(); programar(); }, VISTA === 'vivos' ? 20000 : 60000);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(reloj); clearTimeout(rVivos); clearTimeout(rLatido);
      if (logueado()) try { navigator.sendBeacon(URL_CHAT, new Blob(['{"chao":1}'], {type: 'application/json'})); } catch { /* el servidor lo nota solo a los 2 minutos */ }      // dejé de mirar: desde ahora me pueden avisar
      return;
    }
    (abierto && VISTA === 'dm' ? traerDm() : traer()).then(programar); if (memo('d9chat-yo') === '1') latido();
  });

  // ===== Moverse =====
  function ir(v) {
    VISTA = v; pintado = ''; nuevos.hidden = true; verHoy(false);
    if (v !== 'dm') { CON = null; DMS = []; misDm = []; BLOQ = false; bloq.classList.remove('d9k-ok'); }
    pintarPie(); pintar(true); programar();
    if (v === 'vivos') traerVivos(); if (v === 'privados' && logueado()) latido(); if (v === 'general') traer();
  }
  function abrirDm(x) {
    if (!logueado() || !x || !x.u || x.u === YO.u) return;
    vuelta = VISTA === 'dm' ? vuelta : VISTA === 'general' ? 'general' : VISTA; CON = {u: x.u, n: x.n, a: x.a, p: x.p, c: x.c}; DMS = []; misDm = []; BLOQ = false;
    verHoy(false); VISTA = 'dm'; pintado = ''; pintarPie(); pintar(true); traerDm().then(programar);
    if (matchMedia('(hover:hover)').matches) { const i = pie.querySelector('input'); if (i) i.focus({preventScroll: true}); }
  }
  const persona = u => (VIVOS || []).find(x => x.u === u) || CONV.find(x => x.u === u) || (HOY || []).find(x => x.u === u) || [...MSJ].reverse().find(m => m.u === u);
  async function bloquear(si) {
    const r = await manda({bloquear: CON.u, si}); if (r.error) return error(r.error);
    BLOQ = !!r.bloqueado; bloq.classList.remove('d9k-ok'); pintarPie(); pintar(true);
  }
  bloq.onclick = () => {
    if (BLOQ) return bloquear(false);
    if (!bloq.classList.contains('d9k-ok')) { bloq.classList.add('d9k-ok'); bloq.textContent = '¿Bloquear?'; setTimeout(() => { if (bloq.classList.contains('d9k-ok')) { bloq.classList.remove('d9k-ok'); cabecera(); } }, 4000); return; }
    bloquear(true);
  };
  pestanas.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== VISTA) ir(b.dataset.v); });
  pestanas.addEventListener('keydown', e => {                                     // flechas entre pestañas
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const l = [...pestanas.querySelectorAll('[data-v]')], i = l.findIndex(b => b.dataset.v === VISTA);
    const b = l[(i + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length]; ir(b.dataset.v); b.focus();
  });
  atras.onclick = () => ir(vuelta);

  // ===== Abrir y cerrar =====
  async function quienSoy() {
    let j = null;
    for (const ms of [0, 1200]) {
      if (ms) await new Promise(r => setTimeout(r, ms));
      try { const r = await fetch('/api/peleas?chat=yo', {credentials: 'same-origin'}); if (r.ok) j = await r.json(); } catch { /* otra vez */ }
      if (j) break;
    }
    DUDA = !j; YO = j || {logged: false}; if (YO.logged) revision = revisarAvisos(); if (j) memo('d9chat-yo', YO.logged ? '1' : null);      // si no respondió, lo que se sabía queda como estaba
    return YO;
  }
  async function abrir() {
    raiz.querySelector('.dc9-av')?.remove(); abierto = true; caja.hidden = false; raiz.classList.add('abierto'); ultimo = Date.now(); pintado = ''; medir();
    pintar(true); (VISTA === 'dm' ? traerDm() : traer()).then(programar);
    if (!logueado()) { if (!YO) pintarPie(); await quienSoy(); pintarPie(); pintar(true); if (logueado()) { latido(); traerVivos(); programar(); } }
    else { if (!pie.firstChild) pintarPie(); traerVivos(); }                      // la sesión ya se sabía (se revisa a los 3 s): falta dibujar dónde escribir
    if (abierto && matchMedia('(hover:hover)').matches) (pie.querySelector('input') || lista).focus({preventScroll: true});
  }
  function cerrar() { verHoy(false); abierto = false; caja.hidden = true; raiz.classList.remove('abierto'); programar(); tab.focus({preventScroll: true}); }
  // en celular el panel ocupa lo que deja libre el teclado
  function medir() { const v = window.visualViewport; if (!v || !abierto) return; const abajo = alFinal(); caja.style.setProperty('--alto', v.height + 'px'); caja.style.setProperty('--arriba', v.offsetTop + 'px'); if (abajo) bajar(); }
  if (window.visualViewport) { visualViewport.addEventListener('resize', medir); visualViewport.addEventListener('scroll', medir); }
  tab.onclick = abrir; $('.d9k-cerrar').onclick = cerrar; nuevos.onclick = bajar;
  cara.addEventListener('click', e => { if (e.target.closest('.d9k-clan')) verHoy(menuHoy.hidden); });
  caja.addEventListener('click', e => { if (!menuHoy.hidden && !e.target.closest('.dc9-hoy, .d9k-clan')) verHoy(false); });
  menuHoy.addEventListener('click', e => { const r = e.target.closest('[data-rango]'); if (r) { RANGO = r.dataset.rango; pintarHoy(); $(`[data-rango="${RANGO}"]`)?.focus(); return; } const b = e.target.closest('button.dc9-u'); if (b) { const x = persona(b.dataset.u); if (x) abrirDm({...x, u: b.dataset.u}); } });
  lista.addEventListener('scroll', () => { if (alFinal()) nuevos.hidden = true; }, {passive: true});
  lista.addEventListener('change', e => { if (e.target.classList.contains('d9k-avis')) return activarAvisos(e.target.checked); if (e.target.classList.contains('d9k-vis')) { memo('d9chat-oculto', e.target.checked ? null : '1'); latido(); setTimeout(traerVivos, 600); } });
  lista.addEventListener('click', async e => {
    if (e.target.closest('.d9k-prob')) return probarAviso();
    const pm = e.target.closest('.d9k-pm, .dc9-u'); if (pm) { const x = persona(pm.dataset.u); return abrirDm(x ? {...x, u: pm.dataset.u} : null); }
    const b = e.target.closest('.d9k-del'); if (!b) return;
    if (!b.classList.contains('d9k-ok')) { b.classList.add('d9k-ok'); b.textContent = '¿Borrar?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('d9k-ok'); b.innerHTML = BASURERO; } }, 4000); return; }
    const i = b.dataset.i, r = await manda({borrar: i});
    if (r.borrado) { fuera.add(i); pintar(true); } else error(r.error);
  });
  // las teclas que se escriben aquí no llegan a los atajos de la página (simulador, buscadores)
  ['keydown', 'keyup', 'keypress'].forEach(t => caja.addEventListener(t, e => {
    if (t === 'keydown' && e.key === 'Escape') { if (!menuHoy.hidden) { verHoy(false); $('.d9k-clan')?.focus(); e.stopPropagation(); return; } const p = $('.dc9-i'); if (p && !p.hidden) { p.hidden = true; $('.d9k-ic').setAttribute('aria-expanded', 'false'); } else if (VISTA === 'dm') ir(vuelta); else cerrar(); }
    e.stopPropagation();
  }));

  // cuenta la visita, una vez por pestaña (el servidor junta las de la misma conexión en 30 minutos)
  try { if (!sessionStorage.getItem('d9visita')) { sessionStorage.setItem('d9visita', '1'); fetch('/api/peleas?chat=1', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: '{"visita":1}'}).catch(() => {}); } } catch { /* nada */ }

  let volvio = false; try { volvio = sessionStorage.getItem('d9chat') === '1'; sessionStorage.removeItem('d9chat'); } catch { /* nada */ }
  const irA = async u => { await abrir(); if (logueado()) abrirDm({...persona(u), u}); };      // directo a la conversación con alguien
  if (PUEDE) navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {}; if (d.d9 === 'privado') { if (logueado()) latido(); } else if (d.d9 === 'abrir') { if (/^[0-9a-f]{12}$/.test(d.u)) irA(d.u); else abrir(); }
  });
  if (PIDE) irA(PIDE[0]).then(() => { if (logueado()) { const q = new URLSearchParams(location.search); q.delete('privado'); history.replaceState(history.state, '', location.pathname + (q.size ? '?' + q : '') + location.hash); } });      // sin sesión queda en la dirección, para seguir después de entrar con Steam
  else if (volvio) abrir(); else setTimeout(() => traer().then(programar), 2500);
  // con sesión de Steam aparece en Conectados y le llegan los avisos de privados aunque no abra el chat. Se pregunta si hay sesión
  // siempre que la vez anterior la había, y si no, una vez por pestaña (y de nuevo al tocar cualquier botón de entrar con Steam)
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href*="/api/steam/login"]')) try { sessionStorage.removeItem('d9chat-revisado'); } catch { /* nada */ } }, true);
  // al cerrar la sesión, este navegador deja de recibir avisos
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href*="/api/steam/logout"]') && memo('d9chat-avisos')) { memo('d9chat-avisos', null); if (PUEDE) suscripcion().then(s => { if (s) { manda({sinavisos: s.endpoint}); s.unsubscribe(); } }).catch(() => {}); } }, true);
  let revisar = memo('d9chat-yo') === '1';
  try { if (!sessionStorage.getItem('d9chat-revisado')) { revisar = true; sessionStorage.setItem('d9chat-revisado', '1'); } } catch { /* nada */ }
  if (revisar) setTimeout(async () => { if (!logueado()) await quienSoy(); if (logueado()) latido(); }, 3000);
})();

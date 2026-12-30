// GET /api/jugar?dentro=1 → el juego (Simulador Δ9™ · Jugar, beta 1.0b), solo para el marco de la pestaña «Jugar online» de simulador.html.
// Ya no hay página /jugar suelta: /jugar (vercel.json) y esta dirección sin ?dentro=1 llevan a /simulador.html#jugar.
// Para cualquiera que inicie sesión con Steam. Sin sesión se ve el candado con la lista de salas del servidor online
// (nombre, modo, mapa, jugadores y ping, se refresca cada 8 s): mirar es libre, entrar pide Steam.
// El juego (jugar.html) vive en el proyecto del juego RPG, repo ultimo-round, carpeta simulador/. Se pide allá y se guarda 1 minuto;
// si ese proyecto no responde, se usa la última copia guardada.
// Las partidas terminadas se guardan con api/jugadas.js.
// GET /torneo/administracion (vercel.json → ?torneo=1) → administración del torneo 2v2 · GET /torneo/simulador (→ ?torneo=sim) → su simulador, en otra página. Solo para los ADMINS de _lib/torneo.js.
// /api/torneo (vercel.json → ?torneo=api) → la inscripción (_lib/torneo.js).
// Va en este archivo y no en uno propio para no sumar otra función al proyecto (son 12).
const { readSession } = require('./_lib/steam');

const { api: apiTorneo, esAdmin } = require('./_lib/torneo');      // los admins están ahí

const candado = (titulo, texto, boton, lista) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Simulador Δ9™ · Jugar</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0e13;color:#e8ecf2;font:16px/1.5 Inter,system-ui,sans-serif}
.c{max-width:420px;margin:20px;padding:28px;border:1px solid #263041;border-radius:14px;background:#121823;text-align:center}
h1{font-size:20px;margin:0 0 8px}p{color:#9aa6b8;margin:0 0 20px}a.b{display:inline-block;padding:12px 20px;border-radius:10px;background:#ff5a4a;color:#fff;font-weight:700;text-decoration:none}
a.v{display:block;margin-top:14px;color:#9aa6b8;font-size:14px}
.c.l{max-width:640px;width:calc(100% - 40px);box-sizing:border-box}
#sl{margin:0 0 22px;text-align:left}#sl h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#9aa6b8;margin:0 0 8px;display:flex;justify-content:space-between}
#sl h2 i{font-style:normal;font-weight:400;text-transform:none;letter-spacing:0}
#sl table{width:100%;border-collapse:collapse;font-size:14px}#sl th{font-weight:600;color:#9aa6b8;font-size:12px;text-align:left;padding:6px 8px;border-bottom:1px solid #263041}
#sl td{padding:8px;border-bottom:1px solid #1b2331;vertical-align:top}#sl .n{text-align:right;white-space:nowrap}#sl .q{color:#9aa6b8;font-size:12px;margin-top:2px}
#sl .r{color:#ff6b5e}#sl .a{color:#5aa9ff}#sl .vacio{color:#9aa6b8;font-size:14px;padding:10px 0}
@media (max-width:480px){#sl .o{display:none}.c{padding:20px}}</style></head>
<body><div class="c${lista ? ' l' : ''}"><h1>${titulo}</h1><p>${texto}</p>${lista ? '<div id="sl" aria-live="polite"><h2>Salas online <i id="sl-e">buscando…</i></h2><div id="sl-t"></div></div>' : ''}${boton}<a class="v" href="/" target="_top">Volver a Delta9 Quake</a></div>${lista ? SALAS_JS : ''}</body></html>`;

// La misma búsqueda que online.js: primero la conexión directa (No-IP), si no responde en 2,5 s el túnel que dice /api/servers?online=1.
// /salas solo trae nombre, equipo y huella de cada jugador; aquí se muestra solo el nombre.
const SALAS_JS = `<script>(() => {
const DIRECTA = 'https://delta9.servebeer.com:27970', t = document.getElementById('sl-t'), e = document.getElementById('sl-e');
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
let BASE = null;
async function base() {
  try { const c = new AbortController(), k = setTimeout(() => c.abort(), 2500), r = await fetch(DIRECTA + '/salas', {cache: 'no-store', signal: c.signal}); clearTimeout(k); if (r.ok) return DIRECTA; } catch { /* sin directa */ }
  try { const r = await fetch('/api/servers?online=1', {cache: 'no-store'}); const j = r.ok ? await r.json() : {}; return j.url || null; } catch { return null; }
}
async function salas() {
  if (document.hidden) return;
  try {
    if (!BASE) BASE = await base();
    if (!BASE) throw 0;
    const t0 = performance.now(), r = await fetch(BASE + '/salas', {cache: 'no-store'}); if (!r.ok) throw 0;
    const j = await r.json(), ms = Math.round(performance.now() - t0), S = j.salas || [];
    e.textContent = S.reduce((a, s) => a + (s.jug || []).length, 0) + ' jugando · ping ~' + ms + ' ms';
    t.innerHTML = S.length ? '<table><tr><th>Servidor</th><th class="o">Modo</th><th class="o">Mapa</th><th class="n">Jugadores</th></tr>' + S.map((s) => {
      const jug = s.jug || [], nombres = jug.map((p) => '<span class="' + (p.eq === 'rojo' ? 'r' : p.eq === 'azul' ? 'a' : '') + '">' + esc(p.n) + '</span>').join(', ');
      return '<tr><td><b>' + esc(s.nombre) + '</b>' + (nombres ? '<div class="q">' + nombres + '</div>' : '') + '</td><td class="o">' + (s.rota ? 'RA3 1v1' : esc(s.modo) + (s.max <= 2 ? ' 1v1' : ' 4v4')) + '</td><td class="o">' + esc(s.mapa) + '</td><td class="n">' + jug.length + '/' + esc(s.max) + '</td></tr>';
    }).join('') + '</table>' : '<div class="vacio">No hay salas abiertas.</div>';
  } catch { BASE = null; e.textContent = ''; t.innerHTML = '<div class="vacio">El servidor online está apagado ahora. Vuelve a mirar en un rato.</div>'; }
}
salas(); setInterval(salas, 8000); document.addEventListener('visibilitychange', salas);
})();</script>`;

const JUEGO = 'https://ultimo-round.vercel.app/simulador/jugar.html';
let copia = null;      // { t, html } mientras la función siga despierta
async function juego() {
  if (copia && Date.now() - copia.t < 60000) return copia.html;
  try {
    const r = await fetch(JUEGO, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('juego ' + r.status);
    const html = await r.text(); if (!/<\/html>\s*$/.test(html)) throw new Error('juego incompleto');
    copia = { t: Date.now(), html };
  } catch (e) { if (!copia) throw e; }
  return copia.html;
}

const ADMIN = 'https://ultimo-round.vercel.app/torneo/';
async function torneo(req, res, pagina) {
  const s = readSession(req);
  if (!s) {
    res.statusCode = 401;
    return res.end(candado('Página privada', 'Es solo para los administradores del torneo.', '<a class="b" href="/api/steam/login?next=' + encodeURIComponent('/torneo/' + pagina) + '">Iniciar sesión con Steam</a>'));
  }
  if (!esAdmin(s)) {
    res.statusCode = 403;
    return res.end(candado('Página privada', 'Tu cuenta no es administradora del torneo.', '<a class="b" href="/torneos">Ir al torneo</a>'));
  }
  try {
    const r = await fetch(ADMIN + pagina + '.html', { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('torneo ' + r.status);
    const html = await r.text(); if (!/<\/html>\s*$/.test(html)) throw new Error('torneo incompleto');
    res.statusCode = 200;
    return res.end(html.replace('<base ', '<script>window.D9ADMIN = 1;</script>\n<base '));
  } catch {
    res.statusCode = 502;
    return res.end(candado('No se pudo abrir la página', 'Intenta de nuevo en un momento.', '<a class="b" href="/torneo/' + pagina + '">Reintentar</a>'));
  }
}

module.exports = async (req, res) => {
  if (/^\/api\/torneo\/?(\?|$)|[?&]torneo=api(&|$)/.test(req.url || '')) return apiTorneo(req, res);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (/^\/torneo\/administracion(\/?$|\/?\?)|[?&]torneo=1(&|$)/.test(req.url || '')) return torneo(req, res, 'administracion');
  if (/^\/torneo\/simulador(\/?$|\/?\?)|[?&]torneo=sim(&|$)/.test(req.url || '')) return torneo(req, res, 'simulador');
  const dentro = /[?&]dentro=1(&|$)/.test(req.url || '');
  if (!dentro) { res.statusCode = 302; res.setHeader('Location', '/simulador.html#jugar'); return res.end(); }
  const s = readSession(req);
  if (!s) {
    res.statusCode = 401;
    return res.end(candado('Simulador Δ9™ · Jugar', 'Juega contra la simulación de un jugador del server o contra otros en las salas online. Mirar es libre; para entrar, inicia sesión con Steam.',
      '<a class="b" href="/api/steam/login?next=' + encodeURIComponent('/simulador.html#jugar') + '" target="_top">Iniciar sesión con Steam para jugar</a>', true));
  }
  let html;
  try { html = await juego(); } catch {
    res.statusCode = 502;
    return res.end(candado('No se pudo abrir el juego', 'Intenta de nuevo en un momento.', '<a class="b" href="/api/jugar?dentro=1">Reintentar</a>'));
  }
  res.statusCode = 200;
  res.end(html);
};

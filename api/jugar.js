// GET /api/jugar?dentro=1 → el juego (Simulador Δ9™ · Jugar, beta 1.0b), solo para el marco de la pestaña «Jugar online» de simulador.html.
// Ya no hay página /jugar suelta: /jugar (vercel.json) y esta dirección sin ?dentro=1 llevan a /simulador.html#jugar.
// Para cualquiera que inicie sesión con Steam.
// El juego está en api/_beta/jugar.html: dentro de /api no se publica como archivo suelto, solo pasa por aquí.
// Las partidas terminadas se guardan con api/jugadas.js.
const fs = require('fs');
const path = require('path');
const { readSession } = require('./_lib/steam');

const candado = (titulo, texto, boton) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Simulador Δ9™ · Jugar</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0e13;color:#e8ecf2;font:16px/1.5 Inter,system-ui,sans-serif}
.c{max-width:420px;margin:20px;padding:28px;border:1px solid #263041;border-radius:14px;background:#121823;text-align:center}
h1{font-size:20px;margin:0 0 8px}p{color:#9aa6b8;margin:0 0 20px}a.b{display:inline-block;padding:12px 20px;border-radius:10px;background:#ff5a4a;color:#fff;font-weight:700;text-decoration:none}
a.v{display:block;margin-top:14px;color:#9aa6b8;font-size:14px}</style></head>
<body><div class="c"><h1>${titulo}</h1><p>${texto}</p>${boton}<a class="v" href="/" target="_top">Volver a Delta9 Quake</a></div></body></html>`;

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const dentro = /[?&]dentro=1(&|$)/.test(req.url || '');
  if (!dentro) { res.statusCode = 302; res.setHeader('Location', '/simulador.html#jugar'); return res.end(); }
  const s = readSession(req);
  if (!s) {
    res.statusCode = 401;
    return res.end(candado('Simulador Δ9™ · Jugar', 'Juega 1 contra 1 contra la simulación de un jugador del server. Para entrar, inicia sesión con Steam.',
      '<a class="b" href="/api/steam/login?next=' + encodeURIComponent('/simulador.html#jugar') + '" target="_top">Iniciar sesión con Steam</a>'));
  }
  res.statusCode = 200;
  res.end(fs.readFileSync(path.join(__dirname, '_beta', 'jugar.html'), 'utf8'));
};

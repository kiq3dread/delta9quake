// GET /jugar → Simulador Δ9™ · Jugar (beta 1.0b). Solo para desarrolladores con sesión de Steam.
// El juego está en api/_beta/jugar.html: dentro de /api no se publica como archivo suelto, solo pasa por aquí.
// Quién entra: la huella sh (la misma de stats.json y api/canal.js, no el Steam ID) en DEVS,
// más las que se agreguen en Vercel con DELTA9_DEVS (huellas separadas por coma).
// Ojo: el repo es público, así que el código del juego se puede leer en GitHub; esto solo decide quién lo juega en la página.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readSession } = require('./_lib/steam');

const DEVS = ['8fc3b30c653723c0fa39'];      // kike
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const devs = () => new Set(DEVS.concat(String(process.env.DELTA9_DEVS || '').split(/[,\s;]+/).filter((x) => /^[0-9a-f]{20}$/.test(x))));

const candado = (titulo, texto, boton) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Simulador Δ9™ · Jugar · solo desarrolladores</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0e13;color:#e8ecf2;font:16px/1.5 Inter,system-ui,sans-serif}
.c{max-width:420px;margin:20px;padding:28px;border:1px solid #263041;border-radius:14px;background:#121823;text-align:center}
h1{font-size:20px;margin:0 0 8px}p{color:#9aa6b8;margin:0 0 20px}a.b{display:inline-block;padding:12px 20px;border-radius:10px;background:#ff5a4a;color:#fff;font-weight:700;text-decoration:none}
a.v{display:block;margin-top:14px;color:#9aa6b8;font-size:14px}</style></head>
<body><div class="c"><h1>${titulo}</h1><p>${texto}</p>${boton}<a class="v" href="/">Volver a Delta9 Quake</a></div></body></html>`;

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const s = readSession(req);
  if (!s) {
    res.statusCode = 401;
    return res.end(candado('Solo desarrolladores', 'Esta beta todavía está en pruebas. Inicia sesión con Steam para ver si tienes acceso.',
      '<a class="b" href="/api/steam/login?next=/jugar">Iniciar sesión con Steam</a>'));
  }
  if (!devs().has(huella(s.sid))) {
    res.statusCode = 403;
    return res.end(candado('Todavía no', 'Esta beta es solo para los desarrolladores de Delta 9. Cuando esté lista va a aparecer en el menú.', ''));
  }
  res.statusCode = 200;
  res.end(fs.readFileSync(path.join(__dirname, '_beta', 'jugar.html'), 'utf8'));
};

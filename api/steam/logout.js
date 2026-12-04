// GET /api/steam/logout → cierra la sesión y vuelve a estadísticas.
const { clearCookie } = require('../_lib/steam');
const { safeNext } = require('./login');

module.exports = (req, res) => {
  res.setHeader('Set-Cookie', clearCookie());
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = 302;
  res.setHeader('Location', safeNext(new URL(req.url, 'http://x').searchParams.get('next')));
  res.end();
};

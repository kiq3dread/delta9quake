// Admins del torneo: la misma huella `sh` de stats.json (sha256 de 'delta9:' + Steam ID, 20 caracteres). Nunca el Steam ID, porque el repo es público.
const crypto = require('crypto');
const ADMINS = new Set(['8fc3b30c653723c0fa39', '3ffb2edbb4a76b6a7635']);      // kikedread, Mike
const huella = (sid) => crypto.createHash('sha256').update('delta9:' + sid).digest('hex').slice(0, 20);
const esAdmin = (s) => !!s && ADMINS.has(huella(s.sid));
module.exports = { huella, esAdmin };

// Avisa a los admins, al celular o al PC (push.js) y en su chat, cuando se cae uno de los 4 servers del torneo y cuando vuelve. Lo pidió Enrique (2026-12-29).
//   Uno caído: los otros lo notan. avisos_chat.py (en cada server) le pregunta a sus vecinos dentro del mismo PC; si uno lleva 3 minutos sin contestar, le avisa a la web.
//   Si uno se cierra solo, el PC lo abre de nuevo en segundos (torneo/server/revivir.py en ultimo-round). Al volver lo cuenta, y a los admins les llega «se cayó y ya volvió».
//   Si se cae 3 veces en media hora, les llega que se está cayendo seguido. Un server pegado (abierto, pero que no contesta) no se cierra a la fuerza: solo se avisa.
//   Al abrirse, cada server avisa que está arriba; si estaba pegado y revivió solo, lo avisa el vecino que lo vio. Así se sabe que volvió.
//   Todos caídos (corte de luz o de internet en el PC): nadie queda para avisar, así que lo nota api/servers.js cuando alguien tiene la página abierta y pasan 4 minutos sin ver ninguno.
// Cada caída se avisa una sola vez, aunque la vean varios.
//   d9:servers:caidos   hash   puerto → desde cuándo                   d9:servers:ninguno  texto  cuándo se dejó de ver a todos (dura 10 minutos)
//   d9:servers:revivio:<puerto>  número  cuántas veces se cayó y volvió solo en la última media hora
//   d9:servers:apagon   texto  ya se avisó que no hay ninguno (6 horas)  d9:chat:admins    set    el código del chat de cada admin: lo anota chat.js cuando entra a la página
const avisos = require('./avisos');
const push = require('./push');
const SERVERS = { 27962: 'Multi-Mod', 27964: 'Multi-Mod 2', 27965: 'Multi-Mod 3', 27963: 'Privado' };
const CAIDOS = 'd9:servers:caidos', NINGUNO = 'd9:servers:ninguno', APAGON = 'd9:servers:apagon', REVIVIO = 'd9:servers:revivio:', ADMINS = 'd9:chat:admins', ESPERA = 4 * 60e3;
const hora = (t) => new Date(t).toLocaleTimeString('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', hour12: false });

async function dile(redis, tag, titulo, detalle, resto, fija) {      // titulo y detalle van en el aviso; en el chat, además, el resto
  const [us] = await redis([['SMEMBERS', ADMINS]]);
  await Promise.all((us || []).map(async (u) => { await redis(avisos.mensaje(u, [titulo, detalle, ...resto].join('\n'))); await push.aviso(redis, u, { tipo: 'server', u: avisos.SISTEMA, k: tag, t: titulo, b: detalle, f: fija ? 1 : 0 }, 6 * 3600); }));
}
const puerto = (p) => (Object.hasOwn(SERVERS, String(p)) ? String(p) : null);
async function cayo(redis, p) {
  const k = puerto(p); if (!k) return;
  const desde = Date.now() - 3 * 60e3, [nuevo] = await redis([['HSETNX', CAIDOS, k, String(desde)]]);
  if (nuevo) await dile(redis, k, `Se cayó el ${SERVERS[k]}`, `No responde desde las ${hora(desde)}.`, ['', 'Si se cerró, el PC lo está abriendo solo. Si no vuelve en unos minutos, hay que mirarlo en el PC: puede estar pegado.', 'Si había un partido del torneo en ese server, al volver sigue en modo torneo.'], true);
}
async function subio(redis, p) {
  const k = puerto(p); if (!k) return;
  const [desde, era, apagon] = await redis([['HGET', CAIDOS, k], ['HDEL', CAIDOS, k], ['GETDEL', APAGON], ['DEL', NINGUNO]]);
  if (apagon) await dile(redis, 'todos', 'Los servers están volviendo', `El ${SERVERS[k]} ya responde.`, [], false);
  else if (era) await dile(redis, k, `Volvió el ${SERVERS[k]}`, `Estuvo caído desde las ${hora(+desde)}.`, [], false);
}
async function revivio(redis, p, desde) {          // se cayó y el PC lo abrió de nuevo antes de que los vecinos avisaran. Va antes de subio
  const k = puerto(p), t = +desde * 1000; if (!k || !(t > Date.now() - 6 * 3600e3 && t < Date.now() + 6e4)) return;
  const [era, , n] = await redis([['HEXISTS', CAIDOS, k], ['SET', REVIVIO + k, '0', 'NX', 'EX', 1800], ['INCR', REVIVIO + k]]);
  if (era) return;                                 // demoró tanto que ya se avisó la caída: subio dice «Volvió»
  if (n === 1) await dile(redis, k, `El ${SERVERS[k]} se cayó y ya volvió`, `Se cayó a las ${hora(t)} y se abrió solo.`, ['', 'Si había una partida, se cortó. Si era del torneo, el server sigue en modo torneo.'], false);
  else if (n === 3) await dile(redis, k, `El ${SERVERS[k]} se está cayendo seguido`, 'Van 3 caídas en media hora.', ['', 'Se sigue abriendo solo, pero hay que revisarlo en el PC.'], true);
}
async function ninguno(redis) {                    // api/servers.js no ve ningún server en el listado público
  const [, desde] = await redis([['SET', NINGUNO, String(Date.now()), 'NX', 'EX', 600], ['GET', NINGUNO]]);
  if (!desde || Date.now() - +desde < ESPERA) return;
  const [nuevo] = await redis([['SET', APAGON, desde, 'NX', 'EX', 6 * 3600]]);
  if (nuevo) await dile(redis, 'todos', 'No responde ningún server', `Desde las ${hora(+desde)}. Puede ser un corte de luz o de internet en el PC.`, ['', 'Si los cerraste a propósito, no hagas nada.'], true);
}
module.exports = { SERVERS, ADMINS, cayo, subio, revivio, ninguno };

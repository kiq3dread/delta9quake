/* Mejores jugadas (rounds/jugadas.json, las calcula jugadas_web.py): cómo se llaman y cómo se cuentan. Lo usan stats.html y simulador.html */
(function () {
  'use strict';
  const ARMA = {rl: 'rocket', rg: 'railgun', lg: 'lightning', sg: 'escopeta', gl: 'granada', pg: 'plasma', mg: 'ametralladora', hmg: 'HMG', gt: 'gauntlet', tf: 'telefrag'};
  const MED = {MIDAIR: 'rocket en el aire', PERFORATED: 'dos con un solo rail', HUMILIATION: 'humillación con gauntlet', IMPRESSIVE: 'rails seguidos', HEADSHOT: 'rail a la cabeza', COMBOKILL: 'combo de armas', REVENGE: 'venganza'};
  const VECES = {2: 'Doble kill', 3: 'Triple kill', 4: 'Cuádruple kill', 5: 'Quíntuple kill'};
  const num = n => String(n).replace('.', ',');
  const UNA = [['MIDAIR', 'Rocket en el aire'], ['HUMILIATION', 'Humillación'], ['HEADSHOT', 'Rail a la cabeza'], ['IMPRESSIVE', 'Rails seguidos'], ['COMBOKILL', 'Combo de armas']];
  function titulo(j) {
    if (j.x > 1) return `1 contra ${j.x}`;
    if (j.k > 1) return VECES[j.k] || `${j.k} kills seguidas`;
    const m = UNA.find(([k]) => (j.m || {})[k]);
    return m ? m[1] : `Kill con ${ARMA[j.w[0]] || 'suerte'}`;
  }
  function detalle(j) {
    const t = titulo(j), l = [];
    if (j.k > 1) l.push(`${j.k} kills en ${num(j.s)} s`);
    l.push(j.w.map(w => ARMA[w] || w).join(', ').replace(/, ([^,]*)$/, ' y $1'));
    for (const k in MED) if ((j.m || {})[k] && !(j.k < 2 && UNA.some(u => u[0] === k && u[1] === t))) l.push(MED[k]);
    if (j.hp > 0 && j.hp <= 60) l.push(`terminó con ${j.hp} de vida`);
    if (j.f) l.push('y ganó la partida');
    return l.join(' · ');
  }
  window.D9J = {titulo, detalle};
})();

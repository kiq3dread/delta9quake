// ===== Identidad por Steam ID (vía la huella "sh") =====
// El Steam ID nunca se publica (el repo es público). Cada jugador trae su huella players[].sh
// (sha256 de "delta9:" + Steam ID, 20 letras; ver DATOS.md). Si las partidas, el MVP, los miembros
// y los tipos de jugador también traen "sh", aquí se reemplaza el nombre que usó en esa partida
// por su NOMBRE ACTUAL. Así todo lo que la página une por nombre queda unido por Steam ID,
// aunque el jugador se cambie el nombre en Steam. Sin "sh" en los datos, no cambia nada.
(function () {
  const clean = s => String(s || '').replace(/\^[0-9]/g, '').trim().toLowerCase();

  function mapa(D) {
    const m = {};
    (D.players || []).forEach(p => { if (p.sh) m[p.sh] = p.name; });
    return m;
  }

  // partidas: matches[].red/blue[].sh, matches[].mvpSh, matches[].leastDmgSh
  function partidas(list, sh2n) {
    (list || []).forEach(m => {
      if (!m || m.__d9) return;
      m.__d9 = true;
      [...(m.red || []), ...(m.blue || [])].forEach(j => {
        const n = j.sh && sh2n[j.sh];
        if (n && n !== j.name) { j.nameThen = j.name; j.name = n; }
      });
      if (m.mvpSh && sh2n[m.mvpSh]) m.mvp = sh2n[m.mvpSh];
      if (m.leastDmgSh && sh2n[m.leastDmgSh]) m.leastDmg = sh2n[m.leastDmgSh];
    });
  }

  function normalizar(D) {
    if (!D) return D;
    const sh2n = mapa(D);
    D.__sh2name = sh2n;
    if (!Object.keys(sh2n).length) return D;
    partidas(D.matches, sh2n);
    // miembros: members[].sh
    (D.members || []).forEach(m => { const n = m.sh && sh2n[m.sh]; if (n && n !== m.name) { m.nameThen = m.name; m.name = n; } });
    // tipos de jugador: playstyles.bySh = { sh: tipo } -> byName con el nombre actual
    const P = D.playstyles;
    if (P && P.bySh) {
      P.byName = P.byName || {};
      Object.entries(P.bySh).forEach(([sh, t]) => { const n = sh2n[sh]; if (n) P.byName[clean(n)] = t; });
    }
    // Bot Training: botTraining.players[].sh y botTraining.recent[].players[].sh, si vienen
    const B = D.botTraining;
    if (B) {
      (B.players || []).forEach(p => { const n = p.sh && sh2n[p.sh]; if (n) p.name = n; });
      [...(B.recent || []), ...(B.history || [])].forEach(r => (r.players || r.humans || []).forEach(j => { const n = j && j.sh && sh2n[j.sh]; if (n) j.name = n; }));
    }
    return D;
  }

  window.D9IDS = { normalizar, partidas, clean };
})();

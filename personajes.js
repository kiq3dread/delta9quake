/* Mini personajes de Delta 9: dibujos propios del clan, en pixel art de 16x20 (miran a la derecha).
   Letras comunes: C color del equipo, c su sombra, V color del arquetipo (ojos o visor). El resto, en la paleta de cada uno.
   Uso: D9P.dibujar(ctx, id, lado, colorArquetipo, x, y, escala, cuadro, mira)   cuadro: 0 quieto, 1 y 2 caminando. */
(function () {
  'use strict';
  const W = 16, H = 20;
  const EQ = {r: {C: '#d6402f', c: '#8d2219'}, b: {C: '#3a86e0', c: '#1d4581'}};
  // pies: 'anda' (mueve las piernas), 'flota' o 'rueda'
  const LISTA = [
    {id: 'centinela', nombre: 'Centinela', frase: 'Armadura pesada y penacho', pies: 'anda', pal: {S: '#b9c0c9', s: '#737c88', G: '#4a3b2c', Y: '#e8b64c'}, px: [
      '....CCC.........', '...CCCCC........', '..CCSSSSSS......', '..C.SSSSSSS.....', '....SSVVVVV.....', '....SSsssss.....', '....sSSSSSs.....', '..SSSssssSSSS...', '.SSSSCCCCCSSSS..', '.SSSCCCCCCCSSS..',
      '.ssSCCcCcCCSss..', '.SS.CCCcCCC.SS..', '.SS.cCCCCCc.SS..', '.ss.GGGYGGG.ss..', '....sSSsSSs.....', '....SSS.SSS.....', '....SSs.SSs.....', '....sss.sss.....', '....SSS.SSS.....', '...ssss.ssss....']},
    {id: 'minero', nombre: 'Minero', frase: 'Casco, lámpara y barba', pies: 'anda', pal: {Y: '#f2c230', y: '#a97f12', L: '#fffbd6', P: '#e0a981', B: '#7a4a26', T: '#c9b48f', K: '#2b2622'}, px: [
      '................', '.....YYYYY......', '....YYYYYYYL....', '....YYYYYYYLL...', '...yyyyyyyyyy...', '....PPPVPVP.....', '....BPPPPPP.....', '....BBBBBBB.....', '..PPBBBBBBBPP...', '.TTTCBBBBBCTTT..',
      '.TTTCCBBBCCTTT..', '.TT.CCCBCCC.TT..', '.PP.CCCCCCC.PP..', '.PP.cCYCYCc.PP..', '....CCCCCCC.....', '....CCC.CCC.....', '....cCC.cCC.....', '....KKK.KKK.....', '....KKK.KKK.....', '....KKKK.KKKK...']},
    {id: 'condor', nombre: 'Cóndor', frase: 'Alas negras y collar blanco', pies: 'anda', pal: {K: '#3b3f47', k: '#23262c', R: '#d98a6a', W: '#f1f1ec', Y: '#e9a93a', y: '#a86f18'}, px: [
      '......RR........', '.....KKKK.......', '....KKKVKK......', '....KKKKKYYY....', '....KKKKKyY.....', '...WWWWWWW......', '..WWWWWWWWW.....', 'KK.CCCCCCCKK....', 'KKKCCCCCCCcKK...', 'KkKCCCCCCCcKK...',
      'KkKcCCCCCc.KK...', 'KkKcCCCCCc.YY...', 'KkK.cCCCc.......', 'Kk..KKKKK.......', 'Kk..KK.KK.......', 'Kk..KK.KK.......', '.k..YY.YY.......', '....YY.YY.......', '....YY.YY.......', '....YYY.YYY.....']},
    {id: 'puma', nombre: 'Puma', frase: 'Felino de la cordillera', pies: 'anda', pal: {O: '#d39a52', o: '#8f6030', W: '#f3e3c6', K: '#2c211a'}, px: [
      '....O...O.......', '....OO.OOO......', '....OOOOOOO.....', '....OOVOOVO.....', '....OOOOWWWK....', '.....OOOWWW.....', '...CCCCCCCCC....', '..CCCCCCCCCCC...', '..OCCCCCCCCCO...', '.OO.CCCcCCC.OO..',
      '.OO.cCCcCCc.OO..', '.oo.OOWWWOO.oo..', '.WW.OOWWWOO.WW..', 'O...KKKKKKK.....', 'O...OOO.OOO.....', 'OO..OOO.OOO.....', '.OO.oOO.oOO.....', '..OOOO..OO......', '....OO..OO......', '....OOO.OOO.....']},
    {id: 'chatarra', nombre: 'Chatarra', frase: 'Robot de fierro con orugas', pies: 'rueda', pal: {G: '#a7a08f', g: '#57524a', K: '#26272b', k: '#15161a', Y: '#e8b64c', R: '#ff8a3c'}, px: [
      '................', '...GGGGGGGG.....', '...GgggggggG....', '...GgVVgVVgG....', '...GgggggggG....', '...GGGGGGGGG....', '.....kkkk.......', '.CCCCCCCCCCCC...', '.CCCCCCCCCCCC...', 'GCCYCCCCCCYCCG..',
      'GcCCCKKKKCCCcG..', 'GcCCCKRRKCCCcG..', 'GcCCCCCCCCCCcG..', 'GG.cccccccc.GG..', '....kkkkkk......', '..KKKKKKKKKKK...', '.KgKgKgKgKgKgK..', '.KKKKKKKKKKKKK..', '.KgKgKgKgKgKgK..', '..KKKKKKKKKKK...']},
    {id: 'espectro', nombre: 'Espectro', frase: 'Una túnica que flota', pies: 'flota', pal: {K: '#101116', W: '#cfe6e2'}, px: [
      '......CCC.......', '.....CCCCC......', '....CCCCCCC.....', '....CCKKKKC.....', '....CKKVKVK.....', '....CKKKKKK.....', '....CCKKKKC.....', '...CCCCCCCCC....', '..CCCCCCCCCCC...', '.CCCcCCCCCcCCC..',
      '.CCc.CCCCC.cCC..', '.WW..CCcCC..WW..', '.W...CCcCC...W..', '....CCCcCCC.....', '....CCcCCcC.....', '...CCCcCCcCC....', '...CcC.CC.CC....', '...C.c.Cc..C....', '.....c..c.......', '................']},
    {id: 'medusa', nombre: 'Medusa', frase: 'Pelo de cables vivos', pies: 'anda', pal: {T: '#2fb79a', P: '#e2b79c', K: '#33363f', G: '#b7923f'}, px: [
      '..T..T..T..T....', '..TT.TT.TT.T....', 'T..TTTTTTTT.T...', 'TT.TTPPPPPTTT...', '.TTTPPVPPVP.....', 'T.TTPPPPPPP.....', 'TT.T.PPPPP......', '.T..C.PP.C......', '...CCCCCCCC.....', '..PCCCCCCCCP....',
      '..PP.CCCCC.PP...', '..GG.cCCCc.GG...', '..GG..KKK..GG...', '....CCCCCCC.....', '....CCcCcCC.....', '....KKK.KKK.....', '....KKK.KKK.....', '.....KK..KK.....', '.....GG..GG.....', '.....GGG.GGG....']},
    {id: 'hongo', nombre: 'Hongo', frase: 'Chico, blando y peligroso', pies: 'anda', pal: {W: '#f6efe2', F: '#e9dcc0', f: '#b3a383', K: '#4b3b2d'}, px: [
      '.....CCCCCC.....', '...CCCWWCCCCC...', '..CCCCWWCCCCCC..', '.CCWCCCCCCWWCCC.', '.CCCCCWCCCWWCCC.', '.cccccccccccccc.', '....FFFFFFF.....', '....FFVFFVF.....', '....FFVFFVF.....', '....FFFFFFF.....',
      '...fFFFKKFFf....', '..FFFFFFFFFFF...', '.FF.FFFFFFF.FF..', '.FF.fFFFFFf.FF..', '....CCCCCCC.....', '....CCCCCCC.....', '....FFF.FFF.....', '....FFF.FFF.....', '....fff.fff.....', '....KKKK.KKKK...']},
    {id: 'bandolero', nombre: 'Bandolero', frase: 'Sombrero ancho y poncho', pies: 'anda', pal: {B: '#8a5a30', b: '#4d3019', P: '#d9a27c', R: '#e9dcb8', W: '#f1e6c9', K: '#2d2a33'}, px: [
      '......BBBB......', '.....BBBBBB.....', '.....BbbbbB.....', '..BBBBBBBBBBBB..', '....PPPVPPV.....', '....RRRRRRR.....', '.....RRRRR......', '...CCCCRRCCC....', '..CCCCCCCCCCC...', '.CCWWCCWWCCWWC..',
      '.CCCCCCCCCCCCC..', 'CCcCCCcCCCcCCCC.', 'CWWCCWWCCWWCCWW.', '..cccccccccccc..', '.PP.KKKKKKK.PP..', '....KKK.KKK.....', '....KKK.KKK.....', '....bbb.bbb.....', '....bbb.bbb.....', '....bbbb.bbbb...']},
    {id: 'golem', nombre: 'Gólem', frase: 'Roca con lava adentro', pies: 'anda', pal: {S: '#837a72', s: '#4c4641', L: '#ff9a2e'}, px: [
      '................', '.....SSSSS......', '.....SVSSV......', '.....SSSSS......', '..CCCCsssCCCC...', '.CCCCSSSSSCCCC..', 'CCCSSSSLSSSCCCC.', 'SSSSSLLLSSSSSSS.', 'SSSsSSLSSLSsSSS.', 'SSs.SSLLLLS.sSS.',
      'SSs.sSSLSSs.sSS.', 'SSS.SSSSSSS.SSS.', 'SSS.CCCCCCC.SSS.', 'SLS.cCCCCCc.SLS.', 'sss.SSScSSS.sss.', '....SSS.SSS.....', '...SSSS.SSSS....', '...SLSS.SSLS....', '...SSSS.SSSS....', '...ssss.ssss....']},
    {id: 'buzo', nombre: 'Buzo', frase: 'Escafandra de bronce', pies: 'anda', pal: {Y: '#cf9440', y: '#85581d', W: '#ffffff', H: '#6b7683', K: '#2a2d33'}, px: [
      '.....YYYYY......', '...YYYYYYYYY....', '..YYYyyyyyyYY...', '..YYyVVVVVVyY...', '..YYyVWVVVVyY...', '..YYyVVVVVVyY...', '..YYYyyyyyyYY...', '...yYYYYYYYy....', '.H.CCCCCCCCC....', 'HHCCCCCCCCCCC...',
      'HHCCcCCYCCcCCC..', 'HH.CCCCCCCC.CC..', 'HH.CCCCCCCC.CC..', 'HH.cKKKYKKc.KK..', '.H..CCCCCCC.....', '....CCC.CCC.....', '....CCC.CCC.....', '....cCC.cCC.....', '....KKK.KKK.....', '...KKKK.KKKKK...']},
    {id: 'mantis', nombre: 'Mantis', frase: 'Cuchillas en vez de manos', pies: 'anda', pal: {N: '#8fbf3f', n: '#567a20', W: '#e8f2d0'}, px: [
      '...N......N.....', '....N....N......', '.....NNNN.......', '...VVNNNNVV.....', '...VVNNNNVV.....', '....NNnnNN......', '......NN........', '...CCCCCCCC.....', '..NCCCCCCCCNN...', '..N.cCCCCc..NN..',
      '.NN..CCCC....NN.', '.N...cCCc.....N.', '.WW...NN....WWW.', '..W..NNNN..WW...', '....NNNNNN......', '....NN..NN......', '...NN....NN.....', '...N......N.....', '...NN.....NN....', '...nn.....nnn...']},
    // exclusivos para miembros del clan (thc: true): nadie los recibe por defecto y /api/personaje los reserva
    {id: 'rastaman', nombre: 'Rastaman', frase: 'Dreadlocks, humo y cero apuro', thc: true, pies: 'anda', pal: {G: '#2f9a48', Y: '#f0c030', R: '#c8322b', P: '#8f5d3c', D: '#33221a', W: '#f1ead8', L: '#ff8a3c', J: '#4f6288', j: '#34415c', K: '#5a3d24'}, px: [
      '.....GGGGG......', '....GGGGGGG.....', '...YYYYYYYYY....', '...RRRRRRRRR....', '..DDPPPPPPP.....', '..DDPPVPPVP.....', '.DDDPPPPPPP.....', '.DDDDDPPDDWWL...', '.DD.DDDDDD......', '.DDCCCCCCCCC....', '.DPCCCCCCCCPP...', '.DPPCCYGRCC.PP..', '.D.PCCYGRCC.PP..', '...PcCCCCCc.P...', '....JJJJJJJ.....', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '....jJJ.jJJ.....', '....KKK.KKK.....', '....KKKK.KKKK...']},
    {id: 'metalero', nombre: 'Metalero', frase: 'Melena, púas y guitarra', thc: true, pies: 'anda', pal: {H: '#5a3a24', F: '#ece6dc', K: '#2d2c36', M: '#c9d0d8', B: '#8a5a30'}, px: [
      '.....HHHHH......', '....HHHHHHH.....', '...HHHHHHHHH....', '...HHFFFFFFH....', '..HHFKVFKVF.....', '..HHFFKFFKF.....', '..HHFFFKKKF.....', '..HHHFFKKF......', '.HHMCKKKKCMH....', '.HHCCKKMKCCM....', '.HFCCKMMKCCFF...', '.HFFCKKKKCC.FF..', '..MM.KKKKK.MMM.M', '..FFBBBBBBBBBBMM', '.CCCCCKMKK......', '..CC.KKK.KKK....', '.CC.KKK.KKK.....', '....KKK.KKK.....', '....MKK.MKK.....', '....KKKK.KKKK...']},
    {id: 'jesus', nombre: 'Jesús', frase: 'El jefe final: ira y paz', thc: true, pies: 'flota', pal: {A: '#ffe27a', H: '#6b4224', P: '#d9a880', W: '#f4efe2', w: '#c9bfa8'}, px: [
      '....AAAAAAA.....', '...A.......A....', '....AAAAAAA.....', '....HHHHHHH.....', '...HHPPPPPP.....', '...HHPVPPVP.....', '...HHPPPPPP.....', '...HHHHPPHH.....', '...HHHHHHH......', '..WHHWHHHWWW....', '.WWWCWWWWWWWW...', '.WWwCCWWWWwWWW..', '.WW.WCCWWW..WWP.', '.PP.WWCCWW...P..', '....wWWCCw......', '...WWWWWCCW.....', '...WWwWWwCC.....', '...WWwWWwWW.....', '..WWWwWWwWWW....', '....PP..PP......']}
  ];
  const POR_ID = {}; LISTA.forEach(p => POR_ID[p.id] = p);

  // ícono de cada arquetipo (7x7)
  const ICONOS = {
    demoledor: ['1..1..1', '.1.1.1.', '..111..', '1111111', '..111..', '.1.1.1.', '1..1..1'],
    muralla: ['1111111', '1111111', '1111111', '1111111', '.11111.', '..111..', '...1...'],
    ablandador: ['1.....1', '.1...1.', '..1.1..', '1..1..1', '.1...1.', '..1.1..', '...1...'],
    francotirador: ['..111..', '.1.1.1.', '1..1..1', '1111111', '1..1..1', '.1.1.1.', '..111..'],
    electricista: ['...111.', '..111..', '.111...', '111111.', '..111..', '.11....', '1......'],
    artillero: ['...1...', '..111..', '..111..', '..111..', '.11111.', '11.1.11', '...1...'],
    impresionante: ['...1...', '...1...', '1111111', '.11111.', '..111..', '.11.11.', '1.....1'],
    todoterreno: ['..111..', '..111..', '1111111', '1111111', '1111111', '..111..', '..111..'],
    asesino: ['.....11', '....111', '...111.', '1.111..', '.111...', '.11....', '1.1....'],
    ojo: ['.......', '..111..', '.1.1.1.', '1.111.1', '.1.1.1.', '..111..', '.......'],
    talisman: ['...1...', '..111..', '.11111.', '1111111', '.11111.', '..111..', '...1...'],
    pro: ['.......', '1..1..1', '1.111.1', '1111111', '1111111', '1111111', '.......']
  };

  const mezcla = (hex, con, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + con * k).toString(16).padStart(2, '0')).join('');
  const cache = {};
  // lienzo de 18x22 ya pintado (con borde oscuro, luz arriba y sombra a la derecha), uno por combinación
  function lienzo(id, lado, visor, cuadro) {
    const p = POR_ID[id] || LISTA[0], k = [p.id, lado, visor, cuadro].join('|');
    if (cache[k]) return cache[k];
    const pal = Object.assign({V: visor}, p.pal, EQ[lado] || EQ.r);
    let g = p.px.map(f => f.split(''));
    if (cuadro && p.pies === 'anda') {            // levanta un pie por vez
      const n = g.map(f => f.slice());
      for (let y = 15; y < H; y++) for (let x = 0; x < W; x++) {
        if ((x < 8) !== (cuadro === 1)) continue;
        n[y][x] = y + 1 < H ? g[y + 1][x] : '.';
      }
      g = n;
    } else if (cuadro === 2 && p.pies === 'rueda') {
      for (const y of [16, 18]) g[y] = g[y].map(c => c === 'K' ? 'g' : c === 'g' ? 'K' : c);
    } else if (cuadro === 2 && p.pies === 'flota') {
      for (let y = 15; y < H; y++) g[y] = ['.', ...g[y].slice(0, W - 1)];
    }
    const hay = (x, y) => y >= 0 && y < H && x >= 0 && x < W && g[y][x] !== '.';
    const c = document.createElement('canvas'); c.width = W + 2; c.height = H + 2;
    const q = c.getContext('2d');
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
      if (!hay(x, y)) {
        if (hay(x - 1, y) || hay(x + 1, y) || hay(x, y - 1) || hay(x, y + 1)) { q.fillStyle = '#08090b'; q.fillRect(x + 1, y + 1, 1, 1); }
        continue;
      }
      const ch = g[y][x]; let col = pal[ch] || '#ff00ff';
      if (ch !== 'V') { if (!hay(x, y - 1)) col = mezcla(col, 255, .22); else if (!hay(x + 1, y)) col = mezcla(col, 0, .22); }
      q.fillStyle = col; q.fillRect(x + 1, y + 1, 1, 1);
    }
    return cache[k] = c;
  }
  // x, y: esquina superior izquierda del dibujo de 16x20
  function dibujar(ctx, id, lado, visor, x, y, esc, cuadro, mira) {
    const c = lienzo(id, lado, visor, cuadro || 0);
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (mira < 0) { ctx.translate(x + W * esc + esc, y - esc); ctx.scale(-1, 1); } else ctx.translate(x - esc, y - esc);
    ctx.drawImage(c, 0, 0, (W + 2) * esc, (H + 2) * esc);
    ctx.restore();
  }
  function icono(ctx, tipo, col, x, y, esc) {
    const g = ICONOS[tipo]; if (!g) return;
    ctx.fillStyle = col;
    g.forEach((f, j) => { for (let i = 0; i < 7; i++) if (f[i] === '1') ctx.fillRect(x + i * esc, y + j * esc, esc + .3, esc + .3); });
  }
  // quien no ha elegido recibe uno fijo según su id de jugador
  // la leyenda de cada uno: [título, historia]
  const HISTORIAS = {
    centinela: ['El último de la muralla', 'Aguantó solo tres noches de asedio con un parlante pegado a la espalda. Cuando el enemigo se rindió, pidió una sola cosa: que por favor bajara el volumen. Lo subió.'],
    minero: ['Dinamita en compás de 4/4', 'Bajó a buscar oro y encontró un riff enterrado a mil metros. Desde entonces pica la roca a doble bombo, y cuando la montaña tiembla, la gente de arriba prende encendedores.'],
    condor: ['Solista de los Andes', 'Nació donde el aire no alcanza ni para gritar, y gritó igual. Baja en picada a 200 por hora con el solo ya empezado, y solo aterriza cuando alguien pide otra.'],
    puma: ['Garra, colmillo y distorsión', 'Le cerraron la puerta de todos los bares de la cordillera, así que tocó en el techo. Esa noche hubo avalancha. Dice que fue el público saltando.'],
    chatarra: ['Cien por ciento fierro', 'Lo armaron con un tractor, dos amplificadores quemados y la batería de un camión. No siente miedo ni dolor, pero si suena un buen riff se le escapa una gota de aceite.'],
    espectro: ['El fantasma del bis', 'Murió en la última canción del mejor concierto de la historia y nadie se atrevió a avisarle. Sigue saliendo al escenario todas las noches. Las luces se apagan solas.'],
    medusa: ['Cabellera de alto voltaje', 'Cada pelo es un cable y cada cable va a un amplificador distinto. Una vez se sacudió la melena y dejó sin luz a tres comunas. Nadie reclamó: todos pedían otra.'],
    hongo: ['Pequeño, psicodélico, letal', 'Brotó debajo de un escenario, regado con cerveza y pogo. Mide medio metro y lo subestiman siempre, justo hasta que empieza el viaje y el piso se pone a cantar.'],
    bandolero: ['Seis cuerdas y seis balas', 'Entró a un duelo al mediodía con una guitarra en la funda equivocada. Tocó un acorde, el otro soltó la pistola y lloró. Hoy recorre el desierto cobrando deudas en aplausos.'],
    golem: ['Roca, pero de verdad', 'Durmió diez mil años dentro de un volcán hasta que una banda ensayó en la ladera. Despertó de golpe, con lava en las venas, y preguntó quién se atrevía a tocar más fuerte.'],
    buzo: ['El bajo más profundo', 'Bajó al fondo del mar a rescatar el bajo perdido de un barco hundido. Volvió treinta años después, con el bajo afinado y un kraken en los coros.'],
    mantis: ['Dos cuchillas, cero perdón', 'Corta el aire tan rápido que suena a solo de guitarra. Rezó una sola vez en su vida: por el alma del que le pidió que tocara una balada.'],
    rastaman: ['El humo que pega', 'Plantó una semilla en la arena y creció una nube. Pelea sin apuro: deja que el rival se canse, que el bajo retumbe y que el tornado verde haga el resto. Después invita a todos.'],
    metalero: ['Siete infiernos de gira', 'Lo echaron del infierno por ruidoso. Volvió al otro día con más parlantes y tres bises. Se amarra la melena solo para dormir, y los vecinos todavía escuchan el eco.'],
    jesus: ['El regreso más esperado', 'Cayó un viernes y volvió el domingo, el mejor bis de todos los tiempos. Convierte el agua en vino, el vino en fiesta y a los fariseos en frags. Después, eso sí, los perdona.']
  };
  LISTA.forEach(p => { [p.titulo, p.historia] = HISTORIAS[p.id]; });
  const LIBRES = LISTA.filter(p => !p.thc), porDefecto = pid => LIBRES[(Number(pid) || 0) % LIBRES.length].id;

  window.D9P = {W, H, LISTA, POR_ID, ICONOS, dibujar, icono, porDefecto};
})();

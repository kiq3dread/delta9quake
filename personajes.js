/* Mini personajes de Delta 9: dibujos propios del clan, en pixel art de 16x20 (miran a la derecha).
   Letras comunes: C color del equipo, c su sombra, V color del arquetipo (ojos o visor). El resto, en la paleta de cada uno.
   Uso: D9P.dibujar(ctx, id, lado, colorArquetipo, x, y, escala, cuadro, mira)
   cuadro: 0 quieto, 1 y 2 caminando, 3 agachado, 4 en el aire, 5 disparando, 6 tendido (muerto), 7 recibe un golpe, 8 respira (hombros abajo),
   9 se inclina hacia adelante, 10 cabezazo (headbang), 11 en puntas de pie. Del 9 al 11 son para bailar.
   D9P.baile(id, segundos): el paso de baile de cada uno al ganar ({cuadro, dy, gira, dx}). D9P.bailar(canvas, id, lado, visor): lo baila en un lienzo.
   Las poses 3 a 11 salen del mismo dibujo, así sirven para todos los personajes; uno puede traer las suyas en poses: {cuadro: dibujo} (Garoto: capoeira, del 12 al 14 solo de él; los de la Torre: su gesto en el 12). D9P.cara: el busto para el cuadro de la cara.
   D9P.fuma, D9P.humo y D9P.humos: el que fuma (fuma: true) echa humo cada tanto y a la tercera calada suelta una nube y tose. Es solo adorno.
   D9P.figura: el rival en primera persona, al doble de detalle con su cara (gesto) y el arma. D9P.animo: qué cara pone según lo que le pasa. */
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
    // serie 2 (2026-12-22): para todos; también entran en el reparto al azar de quien no ha elegido
    {id: 'rapero', nombre: 'Rapero', frase: 'Gorra al revés, cadena y micrófono', serie: 2, pies: 'anda', pal: {K: '#24232a', P: '#a8714f', p: '#7d5236', Y: '#f2c230', J: '#3b5b8c', j: '#283f63', W: '#f2f2f2', M: '#9aa3ad'}, px: [
      '................', '.....KKKKK......', '....KKKKKKK.....', '.KKKKKKKKKK.....', '....PPPPPPP.....', '....PPVPPVP.....', '....PPPPPPP.....', '.....PPppP......', '...CCYYYYYCC....', '..CCCCYYYCCCC...',
      '.PCCCCCYCCCCPMM.', '.PP.CCCCCCC.PMM.', '.PP.cCCCCCc..M..', '....JJJJJJJ.....', '...JJJJJJJJJ....', '...JJJJ.JJJJ....', '...jJJJ.jJJJ....', '...JJJJ.JJJJ....', '...WWWW.WWWW....', '..WWWWW.WWWWW...']},
    {id: 'flaite', nombre: 'Flaite', frase: 'Jockey, buzo y banano', serie: 2, pies: 'anda', pal: {G: '#c9cdd2', g: '#8d939a', P: '#c08a62', B: '#2a2f3a', W: '#f4f4f4', R: '#22252b', Z: '#f4f4f4'}, px: [
      '................', '.....GGGGG......', '....GGGGGGG.....', '....GgggggGGGG..', '....PPPPPPP.....', '....PPVPPVP.....', '....PPPPPPP.....', '.....PPPPP......', '...CCCCCCCCC....', '..CWCCCCCCCWC...',
      '.PCWCRRRRCCWCP..', '.PP.CRRRRCC.PP..', '.PP.cCCCCCc.PP..', '....BBBBBBB.....', '....BBBBBBB.....', '....BWB.BWB.....', '....BWB.BWB.....', '....BWB.BWB.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZ....']},
    {id: 'zorron', nombre: 'Zorrón', frase: 'Lentes, cadena y energética', serie: 2, pies: 'anda', pal: {H: '#1e1b1a', P: '#d8a27a', Y: '#f2c230', J: '#4a6fa5', j: '#33507a', K: '#2b2622', L: '#38c0e0', l: '#1f7d96'}, px: [
      '................', '......HHHH......', '.....HHHHHH.....', '....PHHHHHH.....', '....PPPPPPP.....', '....PVVVVVV.....', '....PPPPPPP.....', '.....PPPPP......', '..CCCCPYPCCCC...', '.CCCCCPYPCCCCC..',
      '.CCC.CPPPCC.CCL.', '.PP..CCCCC..PLl.', '.PP..cCCCc...Ll.', '....JJJJJJJ.....', '....JJJJJJJ.....', '....JJJ.JJJ.....', '....jJJ.jJJ.....', '....JJJ.JJJ.....', '....KKK.KKK.....', '...KKKK.KKKK....']},
    {id: 'che', nombre: 'Che', frase: 'Mate en mano y camiseta a rayas', serie: 2, pies: 'anda', pal: {H: '#3a2418', P: '#e0b08a', K: '#2a1a12', W: '#f2f2ee', M: '#8a5a2e', S: '#c9ced4', N: '#23252c', Z: '#151515'}, px: [
      '................', '....HHHHHH......', '...HHHHHHHH.....', '...HHPPPPPH.....', '...HPPPPPPP.....', '....PPVPPVP.....', '....PPPPPPP.....', '....PPKKKKP.....', '...CWCWCWCWC..S.', '..CCWCWCWCWCC.S.',
      '.PCCWCWCWCWC.MM.', '.PP.CWCWCWC.PMM.', '.PP.cWcWcWc.....', '....NNNNNNN.....', '....NNNNNNN.....', '....NNN.NNN.....', '....NNN.NNN.....', '....NNN.NNN.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZ....']},
    {id: 'gordo', nombre: 'Gordo', frase: 'Hamburguesa y cero cardio', serie: 2, pies: 'anda', pal: {H: '#4b3424', P: '#e8b48e', p: '#b88464', N: '#3a3f4a', Z: '#2a2622', B: '#d9953b', G: '#5fb84a', M: '#6b3a22'}, px: [
      '................', '.....HHHHH......', '....HHHHHHH.....', '....PPPPPPPP....', '...PPPVPPVPP....', '...PPPPPPPPP....', '...pPPPPPPPp....', '....ppPPPpp.....', '..CCCCCCCCCCC...', '.CCCCCCCCCCCCC..',
      'PCCCCCCCCCCCCPBB', 'PCCCCCCCCCCCCPGG', 'PPCCCCCCCCCCCPMM', '..cCCCCCCCCCc.BB', '...cCCCCCCCc....', '....NNN.NNN.....', '....NNN.NNN.....', '....NNN.NNN.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZ....']},
    {id: 'pajero', nombre: 'Pajero', frase: 'Pijama, celular y sueño eterno', serie: 2, pies: 'anda', pal: {H: '#6b4a2b', P: '#e3b28b', W: '#eef0f3', N: '#7f8fb8', n: '#5c6a90', F: '#2d3036', L: '#8fd8ff', Z: '#c0605a'}, px: [
      '..........WW....', '......CCCCWW....', '.....CCCCCC.....', '....HCCCCCCH....', '....HPPPPPPH....', '....PPPPPPP.....', '....PPVVPVV.....', '.....PPPPP......', '...CCCCCCCCC....', '..CCWCCWCCWCC...',
      '.PCCCCCCCCCC.FL.', '.PP.CWCCWCC.PFL.', '.PP.cCCCCCc..F..', '....nnnnnnn.....', '....NNNNNNN.....', '....NWN.NWN.....', '....NNN.NNN.....', '....NWN.NWN.....', '....ZZZ.ZZZ.....', '...ZZZZZ.ZZZZZ..']},
    {id: 'oficinista', nombre: 'Oficinista', frase: 'Corbata, lentes y maletín', serie: 2, pies: 'anda', pal: {H: '#4a3a2c', P: '#e6b996', W: '#f4f4f2', T: '#2c2f38', N: '#30343c', Z: '#1c1c1f', K: '#202020', B: '#6b4423', b: '#432a15'}, px: [
      '................', '.....HHHHH......', '....HHHHHHH.....', '....HPPPPPH.....', '....PPPPPPP.....', '....PKVKKVK.....', '....PPPPPPP.....', '.....PPPPP......', '...CCCWTWCCC....', '..CCCCWTWCCCC...',
      '.CCCCCWTWCCCCC..', '.CC.CCCTCCCC.PP.', '.PP.cCCCCCc.BbB.', '....NNNNNNNBBBBB', '....NNNNNNNBBBBB', '....NNN.NNN.....', '....NNN.NNN.....', '....NNN.NNN.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZ....']},
    {id: 'musculoso', nombre: 'Musculoso', frase: 'Puro bíceps, cero cuello', serie: 2, pies: 'anda', pal: {P: '#c98b5c', p: '#9a6440', H: '#2a1d14', N: '#2f3440', Z: '#262626', W: '#f2f2f2'}, px: [
      '................', '......HHHH......', '.....HPPPPH.....', '.....PPVPVP.....', '.....PPPPPP.....', '.....pPPPPp.....', '...PPPpPPpPPP...', '..PPPPCCCCCPPP..', '.PPPPCCCCCCCPPP.', 'PPPpPCCCCCCCPpPP',
      'PPPp.CCCCCCC.pPP', 'PPp..CCCCCCC..pP', '.PP..cCCCCCc..PP', '.pp..NNNNNNN..pp', '.....NNNNNNN....', '.....PPP.PPP....', '.....PPP.PPP....', '.....pPP.pPP....', '.....WWW.WWW....', '....ZZZZ.ZZZZ...']},
    {id: 'alien', nombre: 'Alien', frase: 'Cabezón, verde y de otro planeta', serie: 2, pies: 'anda', pal: {G: '#7fd36b', g: '#4f9a40', K: '#0d0f12', S: '#c4ccd6'}, px: [
      '...G......G.....', '....G....G......', '....GGGGGG......', '..GGGGGGGGGG....', '.GGGGGGGGGGGG...', '.GGVVVGGGVVVG...', '.GGVVKGGGVVKG...', '..GGGGGGGGGG....', '...GGGgggGG.....', '.....GGGG.......',
      '...CCCCCCCC.....', '..GCCCSSCCCG....', '..G.CCSSCC.G....', '.GG.CCCCCC.GG...', '....CCCCCC......', '....CCC.CC......', '....CCC.CC......', '....cCC.cC......', '....GGG.GG......', '...GGGG.GGG.....']},
    {id: 'payaso', nombre: 'Payaso', frase: 'Peluca de colores y zapatos gigantes', serie: 2, pies: 'anda', pal: {R: '#e8402f', Y: '#f6c933', B: '#3a9ef0', W: '#f8f6f0', K: '#222222', Z: '#e8402f'}, px: [
      '...R.Y.B.R......', '..RYBRYBRYB.....', '.BRYBRYBRYBR....', '.YBWWWWWWWRY....', '.RYWWVWWVWBR....', '..BWWWWWWWRR....', '...WRRRRWW......', '....WWWWW.......', '..YWYWYWYWY.....', '..CCCCCCCCCC....',
      '.WCCYCCCCYCCW...', '.WW.CCCCYCC.WW..', '....CYCCCCYC....', '....CCCCCCCC....', '....CCC..CCC....', '....CCC..CCC....', '....cCC..cCC....', '....CCC..CCC....', '...ZZZZ..ZZZZZ..', '..ZZZZZ..ZZZZZZZ']},
    {id: 'therian', nombre: 'Therian', frase: 'Orejas, cola y alma de lobo', serie: 2, pies: 'anda', pal: {G: '#9aa0a8', g: '#5e646c', W: '#e9ecef', K: '#202226', J: '#3b4a66'}, px: [
      '....G....G......', '....GG..GGG.....', '....GGGGGGG.....', '....GGGGGGGG....', '....GGVGGVGG....', '....GGGGWWWWK...', '....GGGGWWW.....', '.....GGGGG......', '...CCCCCCCCC....', '..CCCCCCCCCCC...',
      '.GCCCCCCCCCC.G..', '.GG.CCCCCCC.GG..', 'GGG.cCCCCCc.gg..', 'GWg.JJJJJJJ.....', 'GWG.JJJJJJJ.....', '.G..JJJ.JJJ.....', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '....GGG.GGG.....', '...GGGG.GGGG....']},
    {id: 'otaku', nombre: 'Otaku', frase: 'Cintillo, lentes y espada de madera', serie: 2, pies: 'anda', pal: {H: '#1f1c24', P: '#efc6a3', W: '#f5f5f5', R: '#d6302b', K: '#222222', B: '#6b6f9a', b: '#474a70', J: '#3b4a66', Z: '#e9e9e9', S: '#b98a52'}, px: [
      '......HHHH......', '.....HHHHHH.....', '....HWWWRWWW....', '....HHHHHHH.....', '....HPPPPPP.....', '....PKVKKVK.....', '....PPPPPPP.....', '.....PPPPP......', '.BB.CCCCCCC.....', 'BBBCCCCCCCCC....',
      'BbBCCWWWCCCCP...', 'BbB.CWRWCCC.PP..', 'BBB.cCCCCCc.PS..', '....JJJJJJJ..S..', '....JJJJJJJ..S..', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZ....']},
    {id: 'karateca', nombre: 'Karateca', frase: 'Kimono, cinturón negro y cintillo', serie: 2, pies: 'anda', pal: {W: '#f6f4ee', w: '#c9c4b6', H: '#1c1714', P: '#d9a57c', K: '#141414'}, px: [
      '................', '.....HHHHH......', '....HHHHHHH.....', '..CCCCCCCCC.....', '.C..PPPPPPP.....', '.C..PPVPPVP.....', '....PPPPPPP.....', '.....PPPPP......', '...WWWPPWWW.....', '..WWWWWPWWWW....',
      '.PWWWWWWWWWWWP..', '.PP.wWWWWWw.PP..', '.PP.KKKKKKKK....', '....WWWWWWWK....', '....WWWWWWW.....', '....WWW.WWW.....', '....WWW.WWW.....', '....wWW.wWW.....', '....PPP.PPP.....', '...PPPP.PPPP....']},
    {id: 'maraca', nombre: 'Maraca', frase: 'Melena, tacos y dos maracas', serie: 2, pies: 'anda', pal: {H: '#f0c64a', h: '#b88f22', P: '#e8b190', R: '#d63a5a', Y: '#f2c230', M: '#e06a2c', m: '#7a4a26', K: '#1d1b20'}, px: [
      '....HHHHHH......', '...HHHHHHHH.....', '..HHHHHHHHHH....', '..HHHPPPPPPH....', '..HHPPVPPVPH....', '..HHPPPPPPPH....', '..HHYPPPRRP.....', '.MMhHPPPPPh.MM..', '.MM.hCCCCCh.MM..', '..m.CCCCCCC..m..',
      '..PCCCCCCCCCP...', '..P.CCCCCCC.P...', '...CCCCCCCCC....', '...CCCCCCCCC....', '..CCCCcCCCCCC...', '..CCCCcCCCCCC...', '..cCCCcCCCCCc...', '....PP...PP.....', '....PP...PP.....', '...KKK..KKKK....']},
    // Garoto (2026-12-22): para todos, pero no entra en el reparto al azar (serie 3), así no le cambia el avatar a quien no ha elegido.
    // poses: cuadros dibujados a mano que reemplazan a los comunes. 3 esquiva, 4 patada voladora, 8 ginga suave; y para bailar: 12 parado de manos, 13 patada alta (meia-lua), 14 ginga.
    {id: 'garoto', nombre: 'Garoto', frase: 'Samba en los pies y capoeira en las patadas', serie: 3, pies: 'anda', pal: {H: '#1d1614', h: '#43322a', P: '#9c6440', W: '#f5f3ea', w: '#c9c4b4', Y: '#f5cf2e', G: '#1f9a4a'}, px: [
      '......HHH.......', '....hHHHHHh.....', '....HHHhHHHH....', '...HHHHHHHHH....', '...HHPPPPPP.....', '....HPVPPVP.....', '....PPPPPPP.....', '.....PPWWW......', '..PPCCPPPCCPP...', '.PPPCCCCCCCPPP..',
      '.PP.CCCYCCC.PP..', '.PP.CCYGYCC.PP..', '.PP.CCCYCCC.PP..', '....YYGYYGY.....', '...YWWWWWWW.....', '...GWWW.WWW.....', '....WWW.WWW.....', '...wWWW.wWWW....', '....PPP.PPP.....', '....PPPP.PPPP...'],
      poses: {
      3: [
      '................', '................', '................', '......HHH.......', '....hHHHHHh.....', '....HHHhHHHH....', '...HHHHHHHHH....', '...HHPPPPPP.....', '....HPVPPVP.....', '....PPPPPPP.....',
      '.....PPWWW......', '..PPCCPPPCCPP...', '.PPPCCCCCCCPPP..', '.PP.CCCYCCC.PP..', '.PP.CCYGYCC.PP..', '....YYGYYGY.....', '..WWWWWWWWWWW...', '..wWWW...WWWWW..', '..PPP.......PPP.', '..PPPP......PPPP'],
      4: [
      '......HHH.......', '....hHHHHHh.....', '....HHHhHHHH....', '...HHHHHHHHH....', '...HHPPPPPP.....', '....HPVPPVP.....', '....PPPPPPP.....', '.....PPWWW......', '..PPCCPPPCCPP...', '.PPPCCCCCCCPPP..',
      '.PP.CCCYCCC.PP..', '.PP.CCYGYCC.PP..', '.PP.CCCYCCC.PP..', '....YYGYYGY.....', '...YWWWWWWWWWPP.', '...GWWWWWWWWWPPP', '..WWWW..........', '..WWW...........', '..PPP...........', '................'],
      8: [
      '................', '......HHH.......', '....hHHHHHh.....', '....HHHhHHHH....', '...HHHHHHHHH....', '...HHPPPPPP.....', '....HPVPPVP.....', '....PPPPPPP.....', '.....PPWWW......', '..PPCCPPPCCPP...',
      '.PPPCCCCCCCPPP..', '.PP.CCCYCCC.PP..', '.PP.CCYGYCC.PP..', '....YYGYYGY.....', '...YWWWWWWW.....', '...WWWW.WWWW....', '..WWWW...WWWW...', '..WWw.....wWW...', '..PPP.....PPP...', '..PPPP....PPPP..'],
      12: [
      'PPP.......PPPP..', '.PPP.....PPP....', '..WWW...WWW.....', '..WWWW.WWWW.....', '....WWWWWWW.....', '....WWWWWWWG....', '....YYGYYGYY....', '....CCCYCCC.....', '....CCYGYCC.....', '....CCCYCCC.....',
      '..PPCCCCCCCPP...', '.PP.CCPPPCC.PP..', '.PP..PPWWW..PP..', '.PP.PPPPPPP.PP..', '.PP.HPVPPVP.PP..', '.PPHHPPPPPP.PP..', '.PPHHHHHHHHHPP..', '.PP.HHHhHHHHPP..', '.PP.hHHHHHh.PP..', 'PPP...HHH...PPP.'],
      13: [
      '...HHH..........', '.hHHHHHh....PPP.', '.HHHhHHHH...PPP.', 'HHHHHHHHH..WWP..', 'HHPPPPPP..WWW...', '.HPVPPVP..WWW...', '.PPPPPPP.WWW....', '..PPWWW..WWW....', 'PPCCPPPCCPWW....', 'PPCCCCCCCPWWW...',
      'PP.CCCYCCCWWW...', '.PPCCYGYCCWWW...', '..P.CCYCCWWWW...', '....YGYYGWWW....', '....WWWWWWWW....', '....WWWWWW......', '.....WWWW.......', '.....wWWW.......', '......PPP.......', '......PPPP......'],
      14: [
      '................', '................', '.......HHH......', '.....hHHHHHh....', '.....HHHhHHHH...', '....HHHHHHHHH...', '....HHPPPPPP....', '.....HPVPPVP.PP.', '.....PPPPPPP.PP.', '......PPWWW.PP..',
      '...PPCCPPPCCPP..', '..PPPCCCCCCCP...', '.PPP.CCCYCCC....', '.PP..CCYGYCC....', '.....YYGYYGY....', '....YWWWWWWWW...', '...WWWW...WWW...', '..WWWw....WWW...', '.PPP......PPP...', 'PPP.......PPPP..']}},
    // exclusivos para miembros del clan (thc: true): nadie los recibe por defecto y /api/personaje los reserva
    {id: 'rastaman', nombre: 'Rastaman', frase: 'Dreadlocks, humo y cero apuro', thc: true, fuma: true, pies: 'anda', pal: {G: '#2f9a48', Y: '#f0c030', R: '#c8322b', P: '#8f5d3c', D: '#33221a', W: '#f1ead8', L: '#ff8a3c', J: '#4f6288', j: '#34415c', K: '#5a3d24'}, px: [
      '.....GGGGG......', '....GGGGGGG.....', '...YYYYYYYYY....', '...RRRRRRRRR....', '..DDPPPPPPP.....', '..DDPPVPPVP.....', '.DDDPPPPPPP.....', '.DDDDDPPDDWWL...', '.DD.DDDDDD......', '.DDCCCCCCCCC....', '.DPCCCCCCCCPP...', '.DPPCCYGRCC.PP..', '.D.PCCYGRCC.PP..', '...PcCCCCCc.P...', '....JJJJJJJ.....', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '....jJJ.jJJ.....', '....KKK.KKK.....', '....KKKK.KKKK...']},
    {id: 'metalero', nombre: 'Metalero', frase: 'Melena, púas y mal genio', thc: true, pies: 'anda', pal: {H: '#5a3a24', F: '#ece6dc', K: '#2d2c36', M: '#c9d0d8', B: '#8a5a30'}, px: [
      '.....HHHHH......', '....HHHHHHH.....', '...HHHHHHHHH....', '...HHFFFFFFH....', '..HHFKVFKVF.....', '..HHFFKFFKF.....', '..HHFFFKKKF.....', '..HHHFFKKF......', '.HHMCKKKKCMH....', '.HHCCKKMKCCM....', '.HFCCKMMKCCFF...', '.HFFCKKKKCC.FF..', '..MM.KKKKK.MMM.M', '..FFBBBBBBBBBBMM', '.CCCCCKMKK......', '..CC.KKK.KKK....', '.CC.KKK.KKK.....', '....KKK.KKK.....', '....MKK.MKK.....', '....KKKK.KKKK...']},
    {id: 'jesus', nombre: 'Jesús', frase: 'El jefe final: ira y paz', thc: true, pies: 'flota', pal: {A: '#ffe27a', H: '#6b4224', P: '#d9a880', W: '#f4efe2', w: '#c9bfa8'}, px: [
      '....AAAAAAA.....', '...A.......A....', '....AAAAAAA.....', '....HHHHHHH.....', '...HHPPPPPP.....', '...HHPVPPVP.....', '...HHPPPPPP.....', '...HHHHPPHH.....', '...HHHHHHH......', '..WHHWHHHWWW....', '.WWWCWWWWWWWW...', '.WWwCCWWWWwWWW..', '.WW.WCCWWW..WWP.', '.PP.WWCCWW...P..', '....wWWCCw......', '...WWWWWCCW.....', '...WWwWWwCC.....', '...WWwWWwWW.....', '..WWWwWWwWWW....', '....PP..PP......']},
    // exclusivos de la Torre Δ9 (torre: true): se desbloquean al conquistar los 7 pisos (/api/personaje lo revisa en los récords). Nadie los recibe por defecto.
    // Cada uno trae un gesto propio en el cuadro 12: saludo militar, lengua afuera, paz y amor, cachos, el confort al aire y el alto del policía.
    {id: 'militar', nombre: 'Militar', frase: 'Casco, balas y cero paciencia', torre: true, pies: 'anda', pal: {G: '#66793f', g: '#3d4d2a', P: '#d3a078', K: '#23262b', Y: '#e3b23c'}, px: [
      '................', '.....GGgGG......', '....GgGGGgG.....', '...GGGgGGGGg....', '...gggggggggg...', '....PPVPPVP.....', '....PgPPPgP.....', '....KPPPPPK.....', '...CCKPPPKCCC...', '..CCCYCCCCCCCC..',
      '.GCCCCYCCCCCCG..', '.GG.CCCYCCC.GG..', '.PP.cCCCYCc.PP..', '.PP.KKKKYKK.PP..', '....GGgGGgG.....', '....GgG.gGG.....', '....GGG.GGg.....', '....gGG.GgG.....', '....KKK.KKK.....', '....KKKK.KKKK...'],
      poses: {12: [
      '................', '.....GGgGG......', '....GgGGGgG.....', '...GGGgGGGGg....', '...gggggggggPP..', '....PPVPPVPPPG..', '....PgPPPgP.GGG.', '....KPPPPPK..GG.', '...CCKPPPKCCCGG.', '..CCCYCCCCCCCC..',
      '.GCCCCYCCCCCC...', '.GG.CCCYCCC.....', '.PP.cCCCYCc.....', '.PP.KKKKYKK.....', '....GGgGGgG.....', '....GgG.gGG.....', '....GGG.GGg.....', '....gGG.GgG.....', '....KKK.KKK.....', '....KKKKKKKK....']}},
    {id: 'lagarto', nombre: 'Lagarto', frase: 'Escamas, cresta y sangre fría', torre: true, pies: 'anda', pal: {N: '#3f9a4b', n: '#266a35', Y: '#e2dc8c', O: '#f08a2e', K: '#2b2a33', W: '#f4f1e2', L: '#ff5470'}, px: [
      '....O.O.........', '...OONNNN.......', '..O.NNNNNN......', '..OONNNVNNVN....', '.O..NNNNNNNNNN..', '..OONNNNNNNNnNn.', '.O..NNNYYYYYYY..', '..O..NNNYYY.....', '...CCCNYYNCCC...', '..CCCCCYYCCCCC..',
      '.NNCCCCYYCCCCNN.', '.NN.CCCYYCC.NN..', '.nN.cCCYYCc.Nn..', '.WW.KKKKKKK.WW..', 'N...NNNnNNN.....', 'NN..NNN.NNN.....', '.NNNNNN.NNN.....', '..nNNNn.nNN.....', '....NNN.NNN.....', '...NNWW.NNWW....'],
      poses: {12: [
      '....O.O.........', '...OONNNN.......', '..O.NNNNNN......', '..OONNNVNNVN....', '.O..NNNNNNNNNN..', '..OONNNNNNNNnNn.', '.O..NNN....LLLLL', '..O.NNNYYYYYY..L', '...CCCNYYNCCC...', 'WW.CCCCYYCCCC.WW',
      'NNCCCCCYYCCCCCNN', '.NCCCCCYYCCCCCN.', '....cCCYYCc.....', '....KKKKKKK.....', 'N...NNNnNNN.....', 'NN..NNN.NNN.....', '.NNNNNN.NNN.....', '..nNNNn.nNN.....', '....NNN.NNN.....', '...NNWW.NNWW....']}},
    {id: 'hippie', nombre: 'Hippie', frase: 'Flores, amor y rockets', torre: true, pies: 'anda', pal: {H: '#a9743a', B: '#7d5226', P: '#e6b48c', K: '#3a2f2a', M: '#ff6fb5', Y: '#ffd447', W: '#fff6e2', J: '#4d76b3', S: '#8a5a30'}, px: [
      '.....HHHHH......', '....HHHHHHH.....', '...HHHHHHHHH....', '...MYMWMYMWM....', '..HHHPPPPPPH....', '..HHKVKPKVKH....', '..HHPPPPPPPH....', '..HHBPPPPPBH....', '..HHBBBBBBBH....', '..HCCBBBBBCHC...',
      '.CCCWCBBBCWCCC..', '.PP.CMCYCCC.PP..', '.PP.CCYYYMC.PP..', '.PP.cWCYCCc.PP..', '....JJJJJJJ.....', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '...JJJJ.JJJJ....', '..JJJJJ.JJJJJ...', '..SSSSS.SSSSS...'],
      poses: {12: [
      '.....HHHHH......', '....HHHHHHH..P.P', '...HHHHHHHHH.P.P', '...MYMWMYMWM.PPP', '..HHHPPPPPPH.PPP', '..HHKVKPKVKH.PP.', '..HHPPPPPPPH.PP.', '..HHBPPPPPBH.PP.', '..HHBBBBBBBHCCC.', '..HCCBBBBBCCCC..',
      '.CCCWCBBBCWCC...', '.PP.CMCYCCC.....', '.PP.CCYYYMC.....', '.PP.cWCYCCc.....', '....JJJJJJJ.....', '....JJJ.JJJ.....', '....JJJ.JJJ.....', '...JJJJ.JJJJ....', '..JJJJJ.JJJJJ...', '..SSSSS.SSSSS...']}},
    {id: 'punk', nombre: 'Punk', frase: 'Mohicano, tachas y cero respeto', torre: true, pies: 'anda', pal: {M: '#ff4fb0', m: '#c02a80', P: '#edc4a4', S: '#d5dbe2', K: '#37353f', W: '#f4f2ec', Z: '#1b1a1f'}, px: [
      '..M..M..M.......', '..MM.MM.MM.M....', '..MMMMMMMMMM....', '...mMMMMMMM.....', '....PmMMMPP.....', '....PPVPPVP.....', '...SPPPPPPS.....', '.....PPPSP......', '..SKKPPPPKKS....', '..KKKCCCCCKKK...',
      '.KKKCWWWWWCKKK..', '.KK.CWKWKWC.KK..', '.KK.CCWWWCC.KK..', '.PS.KSKSKSK.SP..', '....CcCCCcC.....', '....cCc.cCc.....', '....CcC.PPC.....', '....cCc.cCc.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZZ...'],
      poses: {12: [
      '..M..M..M...P..P', '..MM.MM.MM.MP..P', '..MMMMMMMMMMPPPP', '...mMMMMMMM.PPP.', '....PmMMMPP.PPP.', '....PPVPPVP..KK.', '...SPPPPPPS..KK.', '.....PPPSP...KK.', '..SKKPPPPKKSKKK.', '..KKKCCCCCKKKK..',
      '.KKKCWWWWWCKK...', '.KK.CWKWKWC.....', '.KK.CCWWWCC.....', '.PS.KSKSKSK.....', '....CcCCCcC.....', '....cCc.cCc.....', '....CcC.PPC.....', '....cCc.cCc.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZZZZ...']}},
    {id: 'cagabundo', nombre: 'Cagabundo', frase: 'Abrigo roto y confort de emergencia', torre: true, pies: 'anda', pal: {G: '#a5a19a', g: '#77736c', P: '#cf9670', O: '#e0604a', B: '#7a5a3c', b: '#503a26', Y: '#d9b04a', W: '#f7f5ee', K: '#4a4640', N: '#565a4c', Z: '#2c2824'}, px: [
      '......CC........', '....CCCCC.......', '...CCcCCCCC.....', '...ccccccccc....', '..GGPPPPPPG.....', '..GgPPVPPVP.....', '..GGPPPPOOP.....', '..GgGGGGGGGG....', '...GGgGGGgG.....', '..BBGGgGGGBBB...',
      '.BBBBGGGGBBBBB..', '.BBYBCGGCBBbBB..', '.BB.BCCCCBB.BB..', '.PP.BCCCCYB.PP..', '.WWWbbbbbbB.....', '.WKWBBB.BBB.....', '.WWWNNN.NNN.....', '.W..NNN.NPN.....', '.W..ZZZ.ZZZ.....', '...ZZZZ.ZZPP....'],
      poses: {12: [
      '......CC....WWW.', '....CCCCC...WKW.', '...CCcCCCCC.WWW.', '...ccccccccc.PW.', '..GGPPPPPPG.PPW.', '..GgPPVPPVP.BB.W', '..GGPPPPOOP.BB.W', '..GgGGGGGGGGBBW.', '...GGgGGGgG.BBW.', '..BBGGgGGGBBBB.W',
      '.BBBBGGGGBBBB...', '.BBYBCGGCBBb....', '.BB.BCCCCBB.....', '.PP.BCCCCYB.....', '....bbbbbbB.....', '....BBB.BBB.....', '....NNN.NNN.....', '....NNN.NPN.....', '....ZZZ.ZZZ.....', '...ZZZZ.ZZPP....']}},
    {id: 'policia', nombre: 'Policía', frase: 'Gorra, bigote y parte de cortesía', torre: true, pies: 'anda', pal: {N: '#2b3850', n: '#1b2436', K: '#17191f', P: '#dba47c', M: '#3b2618', Y: '#f4c33c', S: '#cfd6de', T: '#6a4a2c'}, px: [
      '................', '....NNNNNNN.....', '...NNNNYYNNN....', '...nnnnYYnnn....', '....KKKKKKKKK...', '....PPVPPVP.....', '....PPPPPPP.....', '....PMMMMMM.....', '...CCCPKPCCC....', '..NCCCCKCCCCN...',
      '.CCCCCCKCYYCCC..', '.CC.CCCKCYC.CC..', '.PP.cCCCCCc.PP..', '.PPTKSKYKKK.PP..', '...TNNNNNNN.....', '...TNNN.NNN.....', '...TNNN.NNN.....', '....nNN.nNN.....', '....KKK.KKK.....', '....KKKK.KKKK...'],
      poses: {12: [
      '................', '....NNNNNNN.....', '...NNNNYYNNN....', '...nnnnYYnnn.P.P', '....KKKKKKKKKP.P', '....PPVPPVP.PPPP', '....PPPPPPP.PPPP', '....PMMMMMM..PP.', '...CCCPKPCCC.CC.', '..NCCCCKCCCCNCC.',
      '.CCCCCCKCYYCCC..', '.CC.CCCKCYC.....', '.PP.cCCCCCc.....', '.PPTKSKYKKK.....', '...TNNNNNNN.....', '...TNNN.NNN.....', '...TNNN.NNN.....', '....nNN.nNN.....', '....KKK.KKK.....', '....KKKK.KKKK...']}},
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
    return cache[k] = pintar(rejilla(p, cuadro), pal);
  }
  function rejilla(p, cuadro) {                    // el dibujo como letras, ya en su pose
    if (p.poses && p.poses[cuadro]) return p.poses[cuadro].map(f => f.split(''));      // pose dibujada a mano
    let g = p.px.map(f => f.split(''));
    if ((cuadro === 1 || cuadro === 2) && p.pies === 'anda') {      // levanta un pie por vez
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
    return pose(g, cuadro);
  }
  const vacia = () => Array(W).fill('.');
  const corre = (f, d) => d < 0 ? [...f.slice(-d), ...Array(-d).fill('.')] : [...Array(d).fill('.'), ...f.slice(0, W - d)];
  function pose(g, cuadro) {                       // poses hechas moviendo filas del mismo dibujo
    if (cuadro === 3) return [vacia(), vacia(), vacia(), ...g.slice(0, 15), ...g.slice(18)];      // agachado: las rodillas se doblan y el cuerpo baja
    if (cuadro === 4) {                           // en el aire: recoge las piernas y las abre
      const n = [...g.slice(0, 17), g[18], g[19], vacia()];
      for (const y of [17, 18]) n[y] = n[y].map((_, x) => x < 8 ? (n[y][x + 1] && x + 1 < 8 ? n[y][x + 1] : '.') : (x > 8 ? n[y][x - 1] : '.'));
      return n;
    }
    if (cuadro === 5) return g.map((f, y) => y < 15 ? corre(f, -1) : f);      // dispara: el torso se va hacia atrás
    if (cuadro === 7) return g.map((f, y) => y < 8 ? corre(f, -1) : f);      // golpe: la cabeza se va hacia atrás
    if (cuadro === 8) return [vacia(), ...g.slice(0, 12), ...g.slice(13)];      // respira: cabeza y hombros bajan un pixel, los pies no se mueven
    if (cuadro === 9) return g.map((f, y) => y < 15 ? corre(f, 1) : f);      // baile: el cuerpo se va hacia adelante (el 5 es hacia atrás)
    if (cuadro === 10) return [vacia(), ...g.slice(0, 12), ...g.slice(13)].map((f, y) => y < 9 ? corre(f, 1) : f);      // baile: cabezazo, la cabeza baja y va adelante
    if (cuadro === 11) return [...g.slice(0, 19), g[19].map((ch, x) => g[18][x] !== '.' ? ch : '.')];      // baile: en puntas de pie (sin la punta de los zapatos; el baile lo sube un pixel)
    if (cuadro === 6) return Array.from({length: W}, (_, y) => Array.from({length: H}, (_, x) => g[x][W - 1 - y]));      // tendido de espaldas: la cabeza atrás y la cara hacia arriba
    return g;
  }
  // lienzo con borde oscuro, luz arriba y sombra a la derecha (mide lo que mida g)
  function pintar(g, pal) {
    const h = g.length, w = g[0].length, hay = (x, y) => y >= 0 && y < h && x >= 0 && x < w && g[y][x] !== '.';
    const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
    const q = c.getContext('2d');
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (!hay(x, y)) {
        if (hay(x - 1, y) || hay(x + 1, y) || hay(x, y - 1) || hay(x, y + 1)) { q.fillStyle = '#08090b'; q.fillRect(x + 1, y + 1, 1, 1); }
        continue;
      }
      const ch = g[y][x]; let col = pal[ch] || '#ff00ff';
      if (!'VXQRr'.includes(ch)) { if (!hay(x, y - 1)) col = mezcla(col, 255, .22); else if (!hay(x + 1, y)) col = mezcla(col, 0, .22); }
      q.fillStyle = col; q.fillRect(x + 1, y + 1, 1, 1);
    }
    return c;
  }
  // la cara de cerca, al doble de detalle, como la del marcador de los shooters de los 90.
  // gesto: normal, izq, der (mira a un lado), dolor (cierra los ojos), grita (golpe fuerte), risa, enojo, muerto. herida: 0 a 4 (manchas de sangre)
  function cara(id, lado, visor, gesto, herida) {
    const p = POR_ID[id] || LISTA[0], k = ['cara', p.id, lado, visor, gesto, herida].join('|');
    if (cache[k]) return cache[k];
    const pal = Object.assign({V: visor, X: '#14090a', Q: '#fffaf0', R: '#b3121a', r: '#6e0a10'}, p.pal, EQ[lado] || EQ.r);
    const base = p.px.map(f => f.split('')), ojos = [];
    base.forEach((f, y) => { if (y < 12) f.forEach((ch, x) => { if (ch === 'V') ojos.push([y, x]); }); });
    const ey = Math.max(...ojos.map(o => o[0])), y0 = base.findIndex(f => f.some(ch => ch !== '.')), y1 = Math.min(H - 1, ey + 3);
    const ox0 = Math.min(...ojos.map(o => o[1])), ox1 = Math.max(...ojos.map(o => o[1]));      // de lado a lado solo la cabeza: los ojos y 3 pixeles por lado
    let x0 = W, x1 = 0; for (let y = y0; y <= y1; y++) base[y].forEach((ch, x) => { if (ch !== '.' && x >= ox0 - 3 && x <= ox1 + 3) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } });
    const g = []; for (let y = y0; y <= y1; y++) for (const _ of [0, 1]) { const f = []; for (let x = x0; x <= x1; x++) f.push(base[y][x], base[y][x]); g.push(f); }      // al doble
    const piel = (y, x) => { const a = base[y - 1] && base[y - 1][x]; return a && a !== '.' && a !== 'V' ? a : 'X'; };
    gestoEn(g, ojos.map(([y, x]) => [(y - y0) * 2, (x - x0) * 2]), ojos.map(([y, x]) => piel(y, x)), gesto);
    if (herida) manchas(g, p.id, herida, 5);      // siempre en los mismos lugares para cada personaje
    const c = pintar(g, pal);
    if (gesto === 'muerto') {                     // gris
      const q = c.getContext('2d'), d = q.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < d.data.length; i += 4) { const m = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; d.data[i] = d.data[i] * .25 + m * .75; d.data[i + 1] = d.data[i + 1] * .25 + m * .75; d.data[i + 2] = d.data[i + 2] * .25 + m * .75; }
      q.putImageData(d, 0, 0);
    }
    return cache[k] = c;
  }
  // los ojos y la boca de un gesto sobre un dibujo al doble: bloques, la esquina de cada ojo (2x2); pieles, la letra de la piel sobre cada ojo
  // gestos: normal, izq, der, dolor, grita, risa, enojo, muerto, y para los rivales: parpadea, sorpresa, apunta (cierra el ojo de atrás) y burla (sonrisa ladeada)
  function gestoEn(g, bloques, pieles, gesto) {
    const h = g.length, w = g[0].length, en = (y, x) => y >= 0 && y < h && x >= 0 && x < w && g[y][x] !== '.';
    const pon = (y, x, ch) => { if (en(y, x)) g[y][x] = ch; };
    const by = Math.max(...bloques.map(b => b[0])), bx0 = Math.min(...bloques.map(b => b[1])), bx1 = Math.max(...bloques.map(b => b[1])) + 1, bm = Math.round((bx0 + bx1) / 2), boca = by + 4;
    bloques.forEach(([y, x], i) => {
      const s = pieles[i];
      if (gesto === 'izq') { g[y][x] = g[y + 1][x] = 'X'; }
      else if (gesto === 'der') { g[y][x + 1] = g[y + 1][x + 1] = 'X'; }
      else if (gesto === 'dolor') { g[y][x] = g[y][x + 1] = s; g[y + 1][x] = g[y + 1][x + 1] = 'X'; }
      else if (gesto === 'grita') { g[y][x] = g[y][x + 1] = g[y + 1][x] = 'Q'; g[y + 1][x + 1] = 'X'; pon(y - 1, x, 'Q'); pon(y - 1, x + 1, 'Q'); }
      else if (gesto === 'risa') { g[y][x] = g[y][x + 1] = 'X'; }
      else if (gesto === 'enojo') { const adentro = x < bm ? x + 1 : x; pon(y - 1, x, 'X'); pon(y - 1, x + 1, 'X'); g[y][adentro] = 'X'; }
      else if (gesto === 'muerto') { g[y][x] = g[y + 1][x + 1] = 'X'; g[y][x + 1] = g[y + 1][x] = s; }
      else if (gesto === 'parpadea') { g[y][x] = g[y][x + 1] = s; g[y + 1][x] = g[y + 1][x + 1] = 'X'; }
      else if (gesto === 'sorpresa') { g[y][x] = g[y][x + 1] = g[y + 1][x] = 'Q'; g[y + 1][x + 1] = 'X'; pon(y - 1, x, 'Q'); pon(y - 1, x + 1, 'Q'); pon(y - 2, x, 'X'); pon(y - 2, x + 1, 'X'); }
      else if (gesto === 'apunta') { if (bloques.length > 1 && x + 1 < bm) { g[y][x] = g[y][x + 1] = s; g[y + 1][x] = g[y + 1][x + 1] = 'X'; } else { pon(y - 1, x, 'X'); pon(y - 1, x + 1, 'X'); } }
      else if (gesto === 'burla') { g[y][x] = g[y][x + 1] = 'X'; if (x + 1 >= bm) pon(y - 1, x + 1, 'X'); }
    });
    if (gesto === 'grita') for (let y = boca; y < boca + 3; y++) for (let x = bm - 2; x < bm + 2; x++) pon(y, x, y === boca + 2 && x > bm - 2 && x < bm + 1 ? 'R' : 'X');
    if (gesto === 'risa') { for (let x = bx0 - 1; x <= bx1 + 1; x++) { pon(boca, x, x === bx0 - 1 || x === bx1 + 1 ? 'X' : 'Q'); pon(boca + 1, x, 'X'); } pon(boca - 1, bx0 - 1, 'X'); pon(boca - 1, bx1 + 1, 'X'); }
    if (gesto === 'enojo' || gesto === 'dolor') for (let x = bm - 2; x < bm + 2; x++) pon(boca + (gesto === 'dolor' ? 1 : 0), x, 'X');
    if (gesto === 'muerto') for (let x = bm - 1; x < bm + 1; x++) { pon(boca, x, 'X'); pon(boca + 1, x, 'X'); }
    if (gesto === 'sorpresa') for (let y = boca; y < boca + 2; y++) for (let x = bm - 1; x < bm + 1; x++) pon(y, x, 'X');
    if (gesto === 'burla') { for (let x = bm - 1; x <= bx1; x++) pon(boca + 1, x, 'X'); pon(boca, bx1 + 1, 'X'); }
    if (gesto === 'apunta') for (let x = bm; x < bm + 2; x++) pon(boca + 1, x, 'X');
  }
  // manchas de sangre (herida 1 a 4), siempre en los mismos lugares para cada personaje; por: cuántas por nivel
  function manchas(g, id, herida, por) {
    const h = g.length, w = g[0].length, en = (y, x) => y >= 0 && y < h && x >= 0 && x < w && g[y][x] !== '.';
    let r = [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7);
    const sitios = []; g.forEach((f, y) => f.forEach((ch, x) => { if (ch !== '.' && !'VXQRr'.includes(ch)) sitios.push([y, x]); }));
    for (let i = 0; i < herida * por && sitios.length; i++) { r = (r * 1103515245 + 12345) >>> 0; const [y, x] = sitios.splice(r % sitios.length, 1)[0]; g[y][x] = i % 3 ? 'R' : 'r'; if (herida > 2 && en(y + 1, x) && !'VXQ'.includes(g[y + 1][x])) g[y + 1][x] = 'r'; }
  }
  // el cuerpo entero al doble de detalle, con la cara (gesto) y manchas de sangre (herida 0 a 4): el dibujo de siempre agrandado y encima solo lo que cambia
  function lienzoG(id, lado, visor, cuadro, gesto, herida) {
    const p = POR_ID[id] || LISTA[0], k = ['g', p.id, lado, visor, cuadro, gesto, herida].join('|');
    if (cache[k]) return cache[k];
    const uno = lienzo(p.id, lado, visor, cuadro), c = document.createElement('canvas'); c.width = uno.width * 2; c.height = uno.height * 2; c.k = 2;
    const q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(uno, 0, 0, c.width, c.height);
    const pal = Object.assign({V: visor, X: '#14090a', Q: '#fffaf0', R: '#b3121a', r: '#6e0a10'}, p.pal, EQ[lado] || EQ.r), tendido = cuadro === 6;
    const g1 = rejilla(p, tendido ? 0 : cuadro), tope = cuadro === 3 ? 15 : cuadro === 8 || cuadro === 10 ? 13 : 12, ojos = [];      // los ojos, en la cabeza (bajan con la pose)
    g1.forEach((f, y) => { if (y < tope) f.forEach((ch, x) => { if (ch === 'V') ojos.push([y, x]); }); });
    const pieles = ojos.map(([y, x]) => { const a = g1[y - 1] && g1[y - 1][x]; return a && a !== '.' && a !== 'V' ? a : 'X'; });
    const doble = m => { const o = []; m.forEach(f => { const d = f.flatMap(ch => [ch, ch]); o.push(d, d.slice()); }); return o; }, gira = m => Array.from({length: m[0].length}, (_, y) => Array.from({length: m.length}, (_, x) => m[x][m[0].length - 1 - y]));
    let antes = doble(g1); const m1 = g1.map(f => f.slice());
    if (herida) manchas(m1, p.id, herida, 3);       // en el cuerpo, manchas de un pixel entero
    let g = doble(m1);
    if (ojos.length && gesto !== 'normal') gestoEn(g, ojos.map(([y, x]) => [y * 2, x * 2]), pieles, gesto);
    if (tendido) { g = gira(g); antes = gira(antes); }      // tendido de espaldas, como la pose 6
    g.forEach((f, y) => f.forEach((ch, x) => { if (ch !== antes[y][x]) { q.fillStyle = pal[ch] || '#ff00ff'; q.fillRect(x + 2, y + 2, 1, 1); } }));
    return cache[k] = c;
  }
  // x, y: esquina superior izquierda del dibujo de 16x20
  // gesto y herida (opcionales): el dibujo al doble de detalle con esa cara y esas manchas
  function dibujar(ctx, id, lado, visor, x, y, esc, cuadro, mira, gesto, herida) {
    const c = (gesto && gesto !== 'normal') || herida ? lienzoG(id, lado, visor, cuadro || 0, gesto || 'normal', herida || 0) : lienzo(id, lado, visor, cuadro || 0), k = c.k || 1;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (mira < 0) { ctx.translate(x + (c.width / k - 1) * esc, y - esc); ctx.scale(-1, 1); } else ctx.translate(x - esc, y - esc);
    ctx.drawImage(c, 0, 0, c.width * esc / k, c.height * esc / k);
    ctx.restore();
  }
  // el rival en primera persona (jugar.html y simulador.html): lienzo de 60x44 con el cuerpo al doble de detalle, su cara y el arma en la mano.
  // o: {col: color del arma, gesto, herida, arma: '' · 'fuerte' (retroceso grande al disparar) · 'baja' (cambiando de arma) · 'arriba' (festeja)}
  function figura(id, lado, visor, cuadro, o = {}) {
    const ap = o.arma === 'fuerte' && cuadro !== 5 ? '' : o.arma || '', gesto = o.gesto || 'normal', herida = o.herida || 0;
    const k = ['f', id, lado, visor, cuadro, o.col, gesto, herida, ap].join('|'); if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = 60; c.height = 44; const g = c.getContext('2d');
    if (cuadro === 6) { dibujar(g, id, lado, visor, 10, 10, 2, 6, 1, gesto, herida); return cache[k] = c; }      // tendido: sin arma
    dibujar(g, id, lado, visor, 14, 2, 2, cuadro, 1, gesto, herida);
    if (cuadro > 11) return cache[k] = c;            // acrobacias: sin arma
    const dx = cuadro === 5 ? (ap === 'fuerte' ? -2 : -1) : cuadro === 9 ? 1 : 0, dy = cuadro === 3 ? 3 : cuadro === 8 ? 1 : 0;      // el arma sigue a las manos: baja al agacharse y al respirar, retrocede al disparar
    const ang = ap === 'baja' ? .95 : ap === 'arriba' ? -.8 : ap === 'fuerte' ? -.22 : 0, mx = (18 + dx) * 2, my = (14 + dy) * 2;      // gira desde la empuñadura
    g.save(); g.translate(mx, my); g.rotate(ang); g.translate(-mx, -my);
    g.fillStyle = '#16181c'; g.fillRect((16 + dx) * 2, (12 + dy) * 2, 24, 6); g.fillRect((17 + dx) * 2, (14 + dy) * 2, 4, 6);
    g.fillStyle = o.col || '#c8ccd4'; g.fillRect((17 + dx) * 2, (12 + dy) * 2, 20, 2);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect((17 + dx) * 2, (12 + dy) * 2, 20, 1);      // brillo arriba del cañón
    g.fillStyle = '#3a3f48'; g.fillRect((26 + dx) * 2 + 1, (13 + dy) * 2, 2, 2);      // la boca del cañón
    g.restore(); return cache[k] = c;
  }
  // qué cara pone un rival según lo que le pasa. st: su memoria entre cuadros ({} la primera vez). ahora: en milisegundos.
  // o: {muerto, vida (energía + armadura), fuego (está disparando), mato (sube con cada kill suya), arma, ve (te tiene a la vista)}
  function animo(st, o, ahora) {
    const dt = Math.min(.1, Math.max(0, (ahora - (st.t ?? ahora)) / 1000)); st.t = ahora;
    if (st.vida == null) Object.assign(st, {vida: o.vida, mato: o.mato || 0, ve: !!o.ve, g: 'normal', hasta: 0, burla: 0, fuego: 0, quieto: 0, parpa: ahora + 800 + Math.random() * 2500});
    const pon = (g, ms) => { st.g = g; st.hasta = ahora + ms; }, d = st.vida - o.vida; st.vida = o.vida;
    if (o.muerto) { st.g = 'muerto'; st.hasta = 0; st.burla = 0; st.ve = false; return 'muerto'; }
    if (d > 0 && !(st.g === 'grita' && ahora < st.hasta)) pon(d >= 55 ? 'grita' : 'dolor', d >= 55 ? 750 : 420);      // golpe fuerte: grita; si no, se queja
    else if ((o.mato || 0) > st.mato) { pon('risa', 1300); st.burla = ahora + 2700; }      // hizo una kill: se ríe y después se burla
    else if (o.ve && !st.ve && ahora >= st.hasta) pon('sorpresa', 520);      // te acaba de ver
    st.mato = o.mato || 0; st.ve = !!o.ve;
    st.fuego = o.fuego ? st.fuego + dt : Math.max(0, st.fuego - dt * 2); st.quieto = o.fuego ? 0 : st.quieto + dt;
    if (ahora < st.hasta) return st.g;
    if (st.burla > ahora) return 'burla';
    if (st.fuego > 1) return 'enojo';                       // mucho rato disparando
    if (o.arma === 'rg' && o.ve && st.quieto > .35) return 'apunta';      // con la rail te apunta con un ojo
    if (ahora > st.parpa + 130) st.parpa = ahora + 1800 + Math.random() * 3400; else if (ahora > st.parpa) return 'parpadea';
    return 'normal';
  }
  function icono(ctx, tipo, col, x, y, esc) {
    const g = ICONOS[tipo]; if (!g) return;
    ctx.fillStyle = col;
    g.forEach((f, j) => { for (let i = 0; i < 7; i++) if (f[i] === '1') ctx.fillRect(x + i * esc, y + j * esc, esc + .3, esc + .3); });
  }
  // quien no ha elegido recibe uno fijo según su id de jugador
  // la leyenda de cada uno: [título, historia]
  const HISTORIAS = {
    centinela: ['El guardia que nadie relevó', 'Le dijeron "cuida esta puerta, vuelvo al tiro" y pasaron 400 años. Entró a la arena a buscar a su relevo y ya lleva 9.000 frags preguntando. La armadura no se la saca: se le trabó el cierre.'],
    minero: ['Cavó hasta la arena', 'Buscaba oro, se pasó de largo y salió por el piso en pleno Clan Arena. Creyó que los rockets eran dinamita gratis y se quedó. Todavía manda a pedir que le paguen las horas extra.'],
    condor: ['Terror de las alturas', 'Nunca aprendió a aterrizar, así que todos sus ataques son accidentes. Una vez lo mandaron a volar de un rocket y dio las gracias por el impulso. Tiene 200 víctimas y cero aterrizajes limpios.'],
    puma: ['Nueve vidas, ocho gastadas', 'Las primeras ocho las perdió haciendo rocket jump en el mismo rincón. Con la novena juega serio. Es el cazador más temido de la cordillera, hasta que alguien le apunta al piso con un láser.'],
    chatarra: ['Garantía vencida', 'Lo construyeron para lavar platos, pero le instalaron el brazo al revés y salió lanzacohetes. Ganó su primer torneo buscando la cocina. Cuando muere no explota: se reinicia y pide actualizar.'],
    espectro: ['Murió y no se enteró', 'Se cayó al vacío en su primera partida y le dio tanta vergüenza que volvió como fantasma a decir que fue lag. Atraviesa paredes, pero igual se queda pegado en las puertas.'],
    medusa: ['Mirada que congela el ping', 'Quien la mira a los ojos queda de piedra. Quien no la mira recibe un rail en la nuca. En mil años nadie encontró la tercera opción. Sus serpientes votan el mapa y siempre gana el mismo.'],
    hongo: ['Medio metro de pura maldad', 'Nació en el rincón húmedo donde campeaban todos y los echó a uno por uno. Es tan chico que los rails le pasan por arriba. Los que se rieron de él hoy son su abono.'],
    bandolero: ['Se busca, vivo o en respawn', 'Robó el quad damage, lo escondió debajo del poncho y negó todo mientras brillaba azul. Ofrecen recompensa por él en doce mapas. Ya la cobró dos veces entregándose solo.'],
    golem: ['Pesa tres toneladas y salta', 'Durmió diez mil años hasta que alguien le practicó rocket jumps en la espalda. Despertó de mal humor y sigue igual. No esquiva los rockets: los rockets le piden permiso.'],
    buzo: ['Se equivocó de lava', 'Vio algo líquido y se tiró un piquero: era lava. Salió caminando, dijo "está rica" y nadie volvió a discutirle nada. Pelea con 80 kilos de bronce encima y todavía no encuentra el mar.'],
    mantis: ['Reza antes de cortarte', 'Parece que está rezando, pero está eligiendo por dónde empezar. Tuvo siete novios y ningún testigo. En la arena saluda siempre con educación, y es lo último que alcanzas a ver.'],
    rastaman: ['El guerrero sin apuro', 'Llegó veinte minutos tarde a su primera batalla y ya habían muerto todos: ganó. Desde entonces usa la misma táctica. Su humo verde confunde al rival, al árbitro y a él mismo, que a veces celebra el round contrario.'],
    metalero: ['El bárbaro que asustó al infierno', 'Cayó a la lava y el diablo lo devolvió con una carta de reclamo. Ataca con la melena en la cara, así que no ve a quién le pega, pero le pega a todos. Se peina solo para los funerales ajenos.'],
    jesus: ['El respawn más famoso', 'Le hicieron frag un viernes y reapareció el domingo con la vida llena. Camina sobre la lava, multiplica los rockets y pone la otra mejilla solo para medirte la distancia. Te perdona siempre, pero después del frag.'],
    rapero: ['El que rimó un frag', 'Llegó a la arena a grabar un videoclip y nadie le avisó que los rockets eran de verdad. Ahora rima cada kill y le pone base al sonido del railgun. Su disco salió en el respawn: vendió cero copias y 4.000 frags.'],
    flaite: ['El que te pidió una moneda', 'Te para en el pasillo de Campgrounds, te pide "una monea pa la micro" y si le dices que no, saca un rocket del banano. Nadie sabe cómo entró a la arena: dicen que se coló por debajo del torniquete.'],
    zorron: ['El rey del carrete', 'Entra al mapa como si fuera la disco: pecho afuera, lentes de noche y una energética en cada mano. No esquiva los rockets porque "no se le arruga a nadie". Muere harto, pero siempre con estilo y oliendo a perfume.'],
    che: ['El que inventó el rocket jump (según él)', 'Asegura que el Quake se inventó en Buenos Aires y que los gringos le copiaron todo. Pelea con el mate en la mano y no lo suelta ni muerto. Si pierde, fue culpa del árbitro, del ping y de la inflación.'],
    gordo: ['El tanque que nadie pidió', 'No esquiva: absorbe. Los rockets le rebotan en la guata y vuelven al que los tiró. Solo abandona la pelea cuando aparece el mega health, porque cree que es una promo de completos.'],
    pajero: ['El que se quedó dormido en el respawn', 'Lleva tres temporadas en la arena y todavía no sabe para qué lado se dispara. Juega con una mano porque con la otra mira el celular. Ganó un torneo entero sin darse cuenta: los rivales se mataron entre ellos tratando de despertarlo.'],
    oficinista: ['Horas extra en la arena', 'Iba a una reunión que pudo ser un correo y se equivocó de piso. Ahora hace frags con un Excel abierto y marca tarjeta entre round y round. Su jefe todavía cree que está de vacaciones.'],
    musculoso: ['El que levantó la arena', 'Confundió el Quad Damage con un pre-entreno y desde entonces no baja la guardia ni el bíceps. Cuando se le acaban las balas, pega con las pesas. Su única debilidad es el día de pierna, que se salta siempre.'],
    alien: ['Vino a conquistar y se quedó jugando', 'Su nave aterrizó en pleno Clan Arena y lo confundieron con un bot. Le gustó tanto que canceló la invasión. Abduce armaduras, teletransporta rockets y todavía no entiende por qué los terrícolas gritan "lag".'],
    payaso: ['El chiste que te mata', 'Lo echaron del circo por exceso de violencia. Con esos zapatos no puede hacer strafe, pero sus globos vienen llenos de granadas. Nadie se ríe de sus chistes; todos se ríen de ti cuando te mata de un pastelazo.'],
    therian: ['El lobo de la arena', 'Dice que es un lobo atrapado en el cuerpo de un jugador y nadie se atreve a contradecirlo. Le aúlla a la luna, olfatea los items y marca territorio en cada spawn. La cola le sirve para equilibrarse en los rocket jumps.'],
    otaku: ['El elegido del anime', 'Vio 900 capítulos y aprendió todas las técnicas, menos esquivar. Antes de cada ataque grita el nombre de la técnica durante cinco segundos, y por eso lo matan. Cuando gana, se lo agradece al poder de la amistad.'],
    karateca: ['Cinturón negro en frags', 'Entrenó 20 años en las montañas para dominar el puño de la mano vacía y llegó a una arena llena de lanzacohetes. No se rindió: aprendió a partir rockets con la mano. Hace una reverencia antes de cada frag.'],
    maraca: ['La reina de la pista', 'Llegó a la arena buscando una fiesta y se quedó porque "aquí hay mejor música". Pelea con dos maracas que suenan antes de cada explosión. Nadie le gana un baile ni un round: los rivales caen mirando la coreografía.'],
    garoto: ['El que esquiva bailando', 'Aprendió capoeira en la playa esquivando olas, después pelotazos y al final rockets. No camina: hace la ginga. Te saca a bailar samba en plena pelea y, cuando por fin agarras el paso, te llega una patada por donde no estabas mirando.'],
    // exclusivos de la Torre Δ9
    militar: ['El general de los 7 pisos', 'Fue a comprar pan y volvió con tres medallas. Duerme con el casco puesto, saluda a la bandera del mapa y le pide permiso al rocket antes de dispararlo. Subió la torre a paso de marcha y todavía no le avisan que la guerra terminó.'],
    lagarto: ['Sangre fría en la torre', 'Era una lagartija de patio hasta que se cayó adentro de un Quad Damage. Trepó los 7 pisos por fuera porque nadie le explicó la escalera. Si le cortas la cola, le crece otra; si le ganas un round, se va a tomar sol y vuelve peor.'],
    hippie: ['Paz, amor y siete victorias', 'Subió a la torre buscando silencio para meditar y terminó mandando a siete tipos al cosmos. Le pone flores al lanzacohetes y le pide perdón al rival antes de cada frag. Dice que no compite: fluye, y casi siempre fluye hacia el primer lugar.'],
    punk: ['El que no pidió permiso', 'Le dijeron que la torre tenía reglas y se la subió para romperlas. Se peina el mohicano con la onda de la railgun y escucha todo al 11. No cree en el sistema, en el ELO ni en el matchmaking, pero igual mira su puesto en el ranking.'],
    cagabundo: ['El rey del callejón', 'Vive debajo del primer piso y conquistó la torre buscando un baño. Pelea con un rollo de confort en la mano por si la pelea se alarga. Nadie se le acerca lo suficiente como para usar el gauntlet, y él lo sabe.'],
    policia: ['La ley del piso siete', 'Llegó por un reclamo de ruidos molestos y se quedó a pasarle un parte a cada jugador. Multa por exceso de velocidad a los que hacen strafe y pide documentos antes de disparar. El último jefe de la torre salió esposado.']
  };
  LISTA.forEach(p => { [p.titulo, p.historia] = HISTORIAS[p.id]; });
  // quien nunca eligió personaje recibe uno al azar entre todos los que no son exclusivos del clan (2026-12-22).
  // Se reparten como cartas: los 26 barajados una vez en un orden fijo y se dan por número de jugador (stats.json, que no cambia),
  // así quedan parejos (3 o 4 de cada uno) y a cada uno le toca siempre el mismo. Sin número (en línea sin estadísticas): por su huella.
  const LIBRES = LISTA.filter(p => !p.thc && !p.torre && p.serie !== 3), fnv = k => { let h = 2166136261; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const BARAJA = LIBRES.map(p => p.id).sort((a, b) => fnv('baraja:' + a) - fnv('baraja:' + b));
  const porDefecto = j => {
    const id = Number(j && typeof j === 'object' ? j.id : j) || 0, sh = j && typeof j === 'object' ? j.sh : '';
    return id > 0 ? BARAJA[(id - 1) % BARAJA.length] : BARAJA[fnv('avatar:' + (sh || '')) % BARAJA.length];
  };

  // Nombre del avatar al lado de su dibujo (2026-12-22): rotulo(canvas, id) envuelve el canvas y le pone el nombre debajo.
  const estilo = document.createElement('style');
  estilo.textContent = '.d9av{display:inline-flex;flex-direction:column;align-items:center;gap:1px;flex:none;vertical-align:middle;line-height:1}' +
    '.d9pjn{font:700 9px/1.1 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#9aa2ad;white-space:nowrap;pointer-events:none}';
  document.head.appendChild(estilo);
  function rotulo(c, id) {
    if (!c || !c.parentNode) return;
    let w = c.parentNode.classList.contains('d9av') ? c.parentNode : null;
    if (!POR_ID[id]) { if (w) w.querySelector('.d9pjn').textContent = ''; return; }
    if (!w) { w = document.createElement('span'); w.className = 'd9av'; c.parentNode.insertBefore(w, c); w.appendChild(c); w.insertAdjacentHTML('beforeend', '<small class="d9pjn"></small>'); }
    w.querySelector('.d9pjn').textContent = POR_ID[id].nombre;
    if (!c.title) c.title = POR_ID[id].nombre + ' · avatar en el simulador';
  }

  // ===================== humo y tos (Rastaman) =====================
  // Una fumada, en segundos. Corta (nivel 1): calada y un poco de humo. Larga (nivel 2): calada honda, aguanta, suelta una nube y tose 4 veces.
  const TOS = [3, 3.5, 3.95, 4.5], DURA = [0, 3.6, 6.2], VERDES = ['#e6eee2', '#cfdfca', '#b4cdae'];
  const alea = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const BOCANADAS = [[], [], []];                   // cada bocanada: [nace, dura, x, y, vx, vy, radio al nacer, radio al final, fuerza, color]
  for (const n of [1, 2]) {
    const L = BOCANADAS[n], fin = n > 1 ? 1.4 : 1, suelta = n > 1 ? 1.9 : 1.2, cuantas = n > 1 ? 30 : 9;
    for (let t = 0, i = 0; t < fin; t += .16, i++) L.push([t, 1.1, 13.5, 6.6, (alea(i, 1) - .5) * 2, 4 + alea(i, 2) * 2, .5, 1.1, .55, 0]);      // hilo de humo de la punta
    for (let i = 0; i < cuantas; i++) L.push([suelta + i / cuantas * (n > 1 ? 1 : .5), (n > 1 ? 1.7 : 1.4) + alea(i, 3) * 1.1, 11.8, 7.4 + alea(i, 8), (n > 1 ? 16 : 8) * (.3 + alea(i, 4)), .3 + Math.pow(alea(i, 5), 1.4) * (n > 1 ? 7 : 3.4), .6, (n > 1 ? 1.7 : 1.4) + alea(i, 6) * 2, n > 1 ? .4 : .42, i % 3]);
    if (n > 1) TOS.forEach((c, j) => { for (let i = 0; i < 7; i++) L.push([c + i * .02, .6 + alea(i, j) * .4, 12, 8, 10 + alea(i, j + 7) * 17, -3.5 + alea(i, j + 9) * 6, .5, 1 + alea(i, j + 3) * .8, .75, 0]); });
  }
  function humos(t, nivel) {                        // las bocanadas a los t segundos: {x, y (en pixeles del dibujo, desde arriba a la izquierda), r, a, c}
    const o = [], fin = Math.max(0, Math.min(1, (DURA[nivel] - t) / .6));
    for (const [n, d, x, y, vx, vy, r0, r1, a, c] of BOCANADAS[nivel] || []) { const e = t - n; if (e < 0 || e > d) continue; const q = e / d; o.push({x: x + vx * (1 - Math.exp(-1.9 * e)) / 1.9 + Math.sin(e * 2.6 + n * 9) * q * 1.3, y: y - vy * e, r: r0 + (r1 - r0) * Math.sqrt(q), a: a * Math.pow(1 - q, 1.1) * Math.min(1, e / .08) * fin, c: VERDES[c]}); }
    return o;
  }
  function humo(ctx, x, y, esc, t, nivel, mira) {   // el humo en pixeles sobre el dibujo (mismos x, y, esc y mira que dibujar)
    ctx.save(); const a0 = ctx.globalAlpha, bar = (cx, cy, w) => ctx.fillRect(mira < 0 ? x + (W - cx - w) * esc : x + cx * esc, y + cy * esc, w * esc, esc);
    if (t < (nivel > 1 ? 1.4 : 1)) { ctx.globalAlpha = a0 * (.55 + .45 * Math.sin(t * 9)); ctx.fillStyle = '#ffe08a'; bar(13, 7, 1); }      // la brasa se aviva al aspirar
    for (const h of humos(t, nivel)) { ctx.globalAlpha = a0 * h.a; ctx.fillStyle = h.c; const n = Math.round(h.r), cx = Math.round(h.x), cy = Math.round(h.y); if (!n) { bar(cx, cy, 1); continue; } ctx.globalAlpha *= .55; for (const k of [n, n - 1]) for (let j = -k; j <= k; j++) { const m = Math.round(Math.sqrt(k * k + .5 - j * j)); bar(cx - m, cy + j, m * 2 + 1); } }      // dos capas: el borde queda más suave
    ctx.restore();
  }
  const tosiendo = t => TOS.some(c => t >= c && t < c + .32);
  const posesTos = t => { if (t < 1.4) return 0; if (t < 1.9) return 11; if (t < TOS[0]) return 9; for (const c of TOS) if (t >= c && t < c + .3) return t < c + .16 ? 10 : 7; return t < 5.4 ? 8 : 0; };
  // Cuándo fuma en la pelea. st: su memoria entre cuadros ({} la primera vez; st.pide = true: usó su poder). t: en segundos.
  // o.baile: si está bailando, en qué segundo de la fumada va (null: baila sin fumar). Devuelve null o {t, nivel, cuadro (null: la pose que tenga), tose (true una sola vez)}
  function fuma(id, st, t, o = {}) {
    if (!POR_ID[id] || !POR_ID[id].fuma || o.muerto) { st.t0 = st.sig = null; st.pide = false; return null; }
    if (o.baile !== undefined) { st.t0 = null; st.sig = t + 3; if (o.baile === null) { st.va = 0; return null; } const tose = (st.va || 0) < TOS[0] && o.baile >= TOS[0]; st.va = o.baile; return {t: o.baile, nivel: 2, cuadro: null, tose}; }
    if (st.t0 != null && (t < st.t0 || t - st.t0 > DURA[st.n])) st.t0 = null;
    if (st.sig == null || st.sig - t > 20) st.sig = t + 1.5 + Math.random() * 3;
    if (st.t0 == null) {
      if (!st.pide && t < st.sig) return null;
      st.van = (st.van || 0) + 1; st.n = st.van % 3 ? 1 : 2; st.t0 = t; st.va = 0; st.pide = false; st.sig = t + DURA[st.n] + 2 + Math.random() * 3;
    }
    const s = t - st.t0, tose = st.n > 1 && st.va < TOS[0] && s >= TOS[0]; st.va = s;
    return {t: s, nivel: st.n, cuadro: st.n > 1 && s >= 1.9 && s < 5 ? posesTos(s) : null, tose};
  }
  // en primera persona, para el que fuma: la nube sube desde abajo de su pantalla. k: qué tan densa
  function nube(ctx, w, h, fu, k = .75) {
    ctx.save();
    humos(fu.t, fu.nivel).forEach((q, i) => { if (q.r < .7) return; const lejos = q.x - 11.5, x = w * (.5 + (i % 2 ? 1 : -1) * (.03 + lejos * .035)), y = h * (.98 - lejos * .03 - (7.6 - q.y) * .035), r = q.r * h * .055, g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, q.c); g.addColorStop(1, q.c + '00'); ctx.globalAlpha = q.a * k; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); });
    ctx.restore();
  }

  // Poses al azar en loop (perfil, elección de avatar, equipos y fichas): animar(canvas, id, lado, visor, mira). Solo redibuja al cambiar de pose.
  const ANIM = new Map(), suave = matchMedia('(prefers-reduced-motion: reduce)');      // con «reducir movimiento»: solo cambios lentos de pose
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const ACCIONES = [
    [34, () => [[0, ri(900, 2200)]]],                                                        // quieto
    [18, () => { const s = []; for (let i = 0; i < ri(3, 5); i++) s.push([1, 170], [2, 170]); return s; }],   // camina
    [12, () => [[3, ri(700, 1300)]]],                                                        // se agacha
    [14, () => [[3, 110], [4, 380, -1], [4, 160], [3, 120]]],                                // salta
    [14, () => { const s = []; for (let i = 0; i < ri(2, 4); i++) s.push([5, 100], [0, 130]); return s; }],   // dispara
    [8, () => [[7, 240], [0, 160], [7, 200]]],                                               // recibe un golpe
  ];
  const TOTAL = ACCIONES.reduce((t, [p]) => t + p, 0);
  function accion(a) {
    if (suave.matches) { if (Math.random() < .3) a.mira = -a.mira; return [[Math.random() < .5 ? 3 : 0, ri(2200, 3800)]]; }
    if (a.id === 'garoto' && Math.random() < .35) return pasos(a.id).slice(...[[16, 20], [20, 25], [41, 47], [0, 16]][ri(0, 3)]).map(([q, ms, dy, gira, dx]) => [q, ms, Math.max(-1, dy), gira, Math.max(-1, Math.min(1, dx))]);      // Garoto: también hace ginga, patada, parada de manos o samba
    if (POR_ID[a.id].fuma && Math.random() < .3) return pasos(a.id).filter(p => p[5] !== undefined);      // Rastaman: fuma, suelta la nube y tose
    if (POR_ID[a.id].torre && Math.random() < .3) return [[0, 180], [12, ri(900, 1500)], [0, 260]];      // los de la Torre: su gesto propio
    let r = Math.random() * TOTAL; for (const [p, f] of ACCIONES) if ((r -= p) < 0) { if (Math.random() < .25) a.mira = -a.mira; return f(); }
    return [[0, 1000]];
  }
  function cuadroDe(c, a, cuadro, dy, gira, dx, hs) {
    const q = c.getContext('2d'), x = Math.round((c.width - W) / 2) + (dx || 0), y = Math.round((c.height - H) / 2) + (dy || 0), m = a.mira * (gira || 1); q.clearRect(0, 0, c.width, c.height);
    dibujar(q, a.id, a.lado, a.visor, x, y, 1, cuadro, m);
    if (hs === undefined) return; humo(q, x, y, 1, hs, 2, m); if (c.width < 24) return;
    q.save(); q.globalCompositeOperation = 'destination-out'; [.8, .55, .3].forEach((v, i) => { q.globalAlpha = v; q.fillRect(i, 0, 1, c.height); q.fillRect(c.width - 1 - i, 0, 1, c.height); }); q.restore();      // la nube se desvanece en el borde
  }
  let reloj = 0;
  function paso() {
    reloj = 0; if (!ANIM.size) return;
    if (!document.hidden) {
      const t = performance.now();
      for (const [c, a] of ANIM) {
        if (!c.isConnected) { ANIM.delete(c); continue; }
        if (t < a.hasta) { if (a.va && a.va[5] !== undefined) cuadroDe(c, a, ...a.va.slice(0, 1), ...a.va.slice(2, 5), a.va[5] + (t - a.desde) / 1000); continue; }      // el humo se mueve entre pose y pose
        if (!a.seq.length) a.seq = a.baila ? pasos(a.id).map(([q, ms, dy, gira, dx, hs]) => [q, ms, Math.max(-1, dy || 0), gira, Math.max(-1, Math.min(1, dx || 0)), hs]) : accion(a);      // bailando: en el lienzo chico los saltos son de un pixel
        const [cuadro, ms, dy, gira, dx, hs] = a.va = a.seq.shift(); a.desde = t; a.hasta = t + ms; cuadroDe(c, a, cuadro, dy, gira, dx, hs);
      }
    }
    reloj = setTimeout(paso, 60);
  }
  function animar(c, id, lado, visor, mira) {
    if (!c) return; if (!POR_ID[id]) return ANIM.delete(c);
    const a = {id, lado: lado || 'r', visor, mira: mira || 1, seq: [], hasta: 0};
    cuadroDe(c, a, 0);
    a.hasta = performance.now() + ri(200, 1500);       // cada uno parte a su tiempo
    ANIM.set(c, a); if (!reloj) reloj = setTimeout(paso, 60);
  }

  // ===================== bailes de victoria =====================
  // Cada personaje tiene su baile al ganar: una seguidilla de pasos con su propio ritmo (ms por tiempo).
  // Un paso: [cuadro, ms, dy (sube con negativo), gira (-1 mira al otro lado), dx]. Usa solo poses de cuerpo entero: sirven para todos los dibujos.
  const MOV = {
    rebote: b => [[8, b], [0, b], [8, b], [0, b]],                                                   // dobla las rodillas al ritmo
    cadera: b => [[9, b], [5, b], [9, b], [5, b]],                                                   // mueve las caderas adelante y atrás
    cabeza: b => Array.from({length: 8}, (_, i) => [i % 2 ? 0 : 10, b / 2]),                         // headbang
    salto: b => [[3, b / 2], [4, b, -3], [4, b / 2, -1], [3, b / 2], [0, b / 2]],
    giro: b => [[0, b / 2], [11, b / 2, 0, -1], [0, b / 2], [11, b / 2, 0, -1], [0, b / 2], [11, b / 2, 0, -1], [0, b / 2], [11, b / 2, 0, -1]],
    sentadilla: b => [[3, b], [11, b], [3, b], [11, b]],
    pasito: b => Array.from({length: 8}, (_, i) => [i % 2 ? 0 : i % 4 ? 2 : 1, b / 2]),
    lado: b => [[0, b / 2, 0, 1, -1], [8, b / 2, 0, 1, -2], [0, b / 2, 0, 1, -1], [0, b / 2], [0, b / 2, 0, 1, 1], [8, b / 2, 0, 1, 2], [0, b / 2, 0, 1, 1], [0, b / 2]],
    estira: b => [[11, b * 1.5], [8, b / 2], [11, b * 1.5], [0, b / 2]],
    patada: b => [[3, b / 2], [4, b, -1], [0, b / 2], [3, b / 2], [4, b, -1, -1], [0, b / 2, 0, -1]],
    temblor: b => Array.from({length: 8}, (_, i) => [i % 2 ? 5 : 9, b / 2]),                       // shimmy rápido
    risa: b => [[7, b / 2], [0, b / 2], [7, b / 2], [0, b / 2], [11, b]],
    // el del Rastaman: la fumada larga (el sexto valor es en qué segundo de la fumada va)
    fumada: () => { const s = [[0, 0], [11, 1.4], [9, 1.9], ...TOS.flatMap(c => [[10, c], [7, c + .16], [8, c + .3]]), [0, 5.4]]; return s.map(([q, t], i) => [q, ((s[i + 1] || [0, DURA[2]])[1] - t) * 1000, q === 11 ? -1 : 0, 1, 0, t]); },
    gesto: b => [[12, b * 2.4], [0, b / 2], [12, b, -1], [12, b * 1.4], [0, b / 2, 0, -1]],            // los de la Torre: su gesto propio (cuadro 12)
    // los del Garoto (usan sus poses de capoeira)
    samba: b => [-1, 0, 1, 0].flatMap(dx => [[1, b * .4, 0, 1, dx], [9, b * .3, -1, 1, dx], [2, b * .4, 0, 1, dx], [5, b * .3, -1, 1, dx]]),      // pies rápidos y caderas, de lado a lado
    ginga: b => [[14, b * 1.3, 0, 1, 1], [8, b * .6], [14, b * 1.3, 0, -1, -1], [8, b * .6, 0, -1]],
    bananeira: b => [[3, b * .6], [12, b * 1.2], [12, b * .8, -1, -1, 1], [12, b * 1.2, 0, 1, 2], [3, b * .6, 0, 1, 1], [0, b * .5]],
    meialua: b => [[14, b * .7], [13, b * 1.2, 0, 1, 1], [3, b * .5], [13, b * 1.2, 0, -1, -1], [8, b * .5]],
  };
  const BAILES = {
    centinela: [230, 'pasito', 'rebote', 'estira', 'rebote'], minero: [200, 'sentadilla', 'pasito', 'risa', 'salto'], condor: [210, 'estira', 'giro', 'patada', 'estira'],
    puma: [170, 'cadera', 'salto', 'temblor', 'giro'], chatarra: [190, 'lado', 'rebote', 'giro', 'lado'], espectro: [240, 'giro', 'estira', 'cadera', 'giro'],
    medusa: [200, 'cadera', 'cabeza', 'temblor', 'estira'], hongo: [180, 'rebote', 'salto', 'rebote', 'sentadilla'], bandolero: [210, 'pasito', 'lado', 'risa', 'giro'],
    golem: [260, 'sentadilla', 'risa', 'estira', 'salto'], buzo: [220, 'lado', 'estira', 'rebote', 'cadera'], mantis: [160, 'patada', 'temblor', 'giro', 'patada'],
    rapero: [190, 'cabeza', 'pasito', 'lado', 'sentadilla'], flaite: [170, 'lado', 'temblor', 'pasito', 'risa'], zorron: [200, 'cadera', 'giro', 'temblor', 'estira'],
    che: [190, 'pasito', 'patada', 'giro', 'salto'], gordo: [180, 'temblor', 'rebote', 'sentadilla', 'temblor'], pajero: [230, 'rebote', 'risa', 'pasito', 'estira'],
    oficinista: [210, 'pasito', 'lado', 'rebote', 'cadera'], musculoso: [240, 'estira', 'sentadilla', 'risa', 'estira'], alien: [170, 'giro', 'temblor', 'salto', 'giro'],
    payaso: [170, 'salto', 'giro', 'risa', 'salto'], therian: [200, 'estira', 'cabeza', 'salto', 'temblor'], otaku: [160, 'giro', 'patada', 'lado', 'salto'],
    karateca: [200, 'patada', 'sentadilla', 'patada', 'estira'], maraca: [170, 'temblor', 'cadera', 'temblor', 'giro'], rastaman: [260, 'cadera', 'fumada', 'rebote', 'cabeza', 'lado'],
    metalero: [150, 'cabeza', 'cabeza', 'salto', 'cabeza'], jesus: [260, 'estira', 'giro', 'estira', 'rebote'],
    garoto: [230, 'samba', 'ginga', 'meialua', 'samba', 'bananeira'],
    militar: [200, 'gesto', 'pasito', 'sentadilla', 'gesto', 'pasito'], lagarto: [210, 'cadera', 'gesto', 'temblor', 'lado'], hippie: [270, 'gesto', 'cadera', 'lado', 'estira'],
    punk: [150, 'cabeza', 'salto', 'gesto', 'cabeza', 'cabeza'], cagabundo: [220, 'rebote', 'temblor', 'gesto', 'pasito'], policia: [210, 'pasito', 'gesto', 'lado', 'sentadilla'],
  };
  const hechos = {};
  function pasos(id) {                              // los pasos del baile de cada uno (el que no tiene baile propio usa uno armado con su nombre)
    if (hechos[id]) return hechos[id];
    let B = BAILES[id];
    if (!B) { let h = 2166136261; for (const ch of 'baile:' + id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; const n = Object.keys(MOV); B = [170 + h % 90, ...[0, 1, 2, 3].map(i => n[(h >>> (i * 5)) % n.length])]; }
    const lento = suave.matches ? 2 : 1;            // con «reducir movimiento»: a la mitad de velocidad y sin saltos
    return hechos[id] = B.slice(1).filter(m => lento < 2 || m !== 'fumada').flatMap(m => MOV[m](B[0] * lento)).map(([q, ms, dy, gira, dx, hs]) => lento > 1 ? [q === 4 || q === 13 || (q === 12 && id === 'garoto') ? 3 : q, ms, 0, gira || 1, 0] : [q, ms, dy || (q === 11 ? -1 : 0), gira || 1, dx || 0, hs]);      // en puntas de pie sube un pixel
  }
  function baile(id, seg) {                         // el paso que toca a los seg segundos de empezar (el baile se repite)
    const P = pasos(POR_ID[id] ? id : LISTA[0].id), largo = P.reduce((s, p) => s + p[1], 0); let t = ((seg * 1000) % largo + largo) % largo;
    for (const [cuadro, ms, dy, gira, dx, hs] of P) { if (t < ms) return {cuadro, dy, gira, dx, humo: hs === undefined ? null : hs + t / 1000}; t -= ms; }
    return {cuadro: 0, dy: 0, gira: 1, dx: 0, humo: null};
  }
  function bailar(c, id, lado, visor, mira) {      // como animar, pero baila
    if (!c) return; if (!POR_ID[id]) return ANIM.delete(c);
    const a = {id, lado: lado || 'r', visor, mira: mira || 1, seq: [], hasta: 0, baila: true};
    cuadroDe(c, a, 0); ANIM.set(c, a); if (!reloj) reloj = setTimeout(paso, 60);
  }

  window.D9P = {W, H, LISTA, POR_ID, ICONOS, dibujar, icono, porDefecto, cara, rotulo, animar, figura, animo, baile, bailar, fuma, humo, humos, nube, tosiendo};
})();

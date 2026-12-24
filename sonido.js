/* Música y efectos del simulador (simulador.html). Todo se calcula aquí: no hay archivos de audio.
   - Música: canciones propias, una por mapa, tocadas como en una consola de 8 bits (pulsos, triángulo y ruido a 60 cuadros
     por segundo). Las melodías están más abajo, en CANCIONES.
   - Efectos: armas, quejidos, saltos y explosiones hechos con osciladores y ruido. No son grabaciones de ningún juego.
   - Al estilo de Quake (2026-12-22): «hit» (el tic al pegarle a alguien, más agudo cuanto menos daño) y «kill» (la campana de tu kill),
     y el anunciador más grave y con eco de arena. Todo propio, hecho aquí.
   El mismo archivo corre en un Worker para calcular sin trabar la página.
   Uso: D9S.medalla('IMPRESSIVE') · D9S.locutor('FIGHT') · D9S.empezar('bastion') · D9S.parar() · D9S.ganar() · D9S.fx('rg', {x: 0..1, rate}) · D9S.ajustar({musica, efectos, vol})
   - De dónde viene (2026-12-22, solo Jugar): fx y decir aceptan lugar, una función que dice dónde está la fuente; ver ubicar(). D9S.oido() en cada cuadro. */
(function () {
  const SR = 32000, CUADRO = Math.round(SR / 60), TAU = Math.PI * 2;

  // ===================== canciones =====================
  // Melodía: un texto por compás, "nota:largo" en semicorcheas (16 por compás; r = silencio). Acordes: "Gm A" = medio compás cada uno.
  // g: guitarra (X suelta, x apagada, - sigue) · b: bajo (r raíz, o octava, f quinta) · k, s, h: bombo, caja, platillo (O abierto)
  // duty (opcional): ancho del pulso de la melodía (.5 suena más lleno, como bronces)
  const CANCIONES = {
    bastion: {nombre: 'Puente levadizo', bpm: 150, partes: {
      A: {ac: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm A', 'Dm'],
        mel: ['d5:3 f5:3 a5:2 g5:2 f5:2 e5:2 f5:2', 'd5:4 f5:2 bb5:4 a5:2 g5:2 f5:2', 'g5:3 e5:3 c5:2 e5:4 g5:4', 'a5:6 g5:2 e5:4 c#5:4',
          'd5:3 f5:3 a5:2 d6:4 c6:2 a5:2', 'bb5:6 a5:2 g5:2 f5:2 d5:4', 'g5:3 bb5:3 d6:2 c#6:4 a5:2 e5:2', 'd6:10 r:2 a4:2 c5:2'],
        g: 'X-xxx-xxX-xxx-xx', b: 'r-rrr-rrr-rro-ro', k: 'x-----x-x-x-----', s: '----x-------x---', h: 'x-x-x-x-x-x-x-O-'},
      B: {ac: ['F', 'C', 'Gm', 'Dm', 'Bb', 'C', 'A', 'A'],
        mel: ['c6:4 a5:4 f5:2 g5:2 a5:4', 'g5:6 e5:2 c5:4 e5:4', 'bb5:4 a5:2 g5:2 d5:4 g5:4', 'a5:6 f5:2 d5:8',
          'd5:2 f5:2 bb5:4 a5:2 bb5:2 d6:4', 'e6:6 d6:2 c6:4 g5:4', 'a5:3 c#6:3 e6:2 g6:4 f6:2 e6:2', 'c#6:4 e6:4 a5:6 r:2'],
        g: 'X-----X-X---X---', b: 'r-o-r-o-r-o-r-f-', k: 'x---x---x---x---', s: '----x-------x---', h: 'x-O-x-O-x-O-x-O-'},
      C: {ac: ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A'], arp: [0, 1, 2, 3, 2, 1, 2, 3, 1, 2, 3, 4, 3, 2, 1, 2],
        g: 'X-------X-----xx', b: 'r-------r-----ro', k: 'x-------x-----x-', s: '--------x-------', h: 'x---x---x---x---'},
    }},
    fundicion: {nombre: 'Cobre vivo', bpm: 166, partes: {
      A: {ac: ['Em', 'Em', 'F', 'Em', 'Em', 'G', 'F', 'B'],
        mel: ['e5:2 e5:1 e5:1 g5:4 e5:2 b5:4 a5:2', 'g5:3 a5:3 g5:2 e5:6 r:2', 'f5:2 f5:1 f5:1 a5:4 f5:2 c6:4 a5:2', 'b5:6 g5:2 e5:8',
          'e5:2 e5:1 e5:1 g5:4 b5:2 e6:4 d6:2', 'd6:3 b5:3 g5:2 b5:4 d6:4', 'c6:4 a5:4 f5:4 a5:4', 'b5:6 a5:2 f#5:4 d#5:4'],
        g: 'X-xxX-xxX-xxX-X-', b: 'r-rrr-rrr-rrr-o-', k: 'x-xxx-xxx-xxx-x-', s: '----x-------x---', h: 'x---x---x---x---'},
      B: {ac: ['C', 'D', 'Em', 'Em', 'C', 'D', 'B', 'B'],
        mel: ['e5:4 g5:4 c6:6 b5:2', 'a5:4 f#5:2 a5:2 d6:6 c6:2', 'b5:8 g5:4 b5:4', 'e6:10 r:2 d6:2 e6:2',
          'e6:4 c6:4 g5:4 c6:4', 'f#6:4 d6:4 a5:4 d6:4', 'd#6:3 f#6:3 b5:2 a5:4 b5:4', 'f#6:6 e6:2 d#6:6 r:2'],
        g: 'X---x-X---x-X-X-', b: 'r-r-o-r-r-o-r-o-', k: 'x--x--x-x--x--x-', s: '----x-------x---', h: 'x-x-x-x-x-x-x-O-'},
      C: {ac: ['Em', 'Em', 'F', 'F', 'Am', 'Am', 'B', 'B'], riff: true,
        mel: ['e4:1 e4:1 r:1 e4:1 g4:2 e4:2 bb4:2 a4:2 g4:2 e4:2', 'e4:1 e4:1 r:1 e4:1 g4:2 a4:2 b4:4 d5:4',
          'f4:1 f4:1 r:1 f4:1 a4:2 f4:2 c5:2 bb4:2 a4:2 f4:2', 'f4:1 f4:1 r:1 f4:1 a4:2 c5:2 f5:4 e5:4',
          'a4:1 a4:1 r:1 a4:1 c5:2 a4:2 e5:2 d5:2 c5:2 a4:2', 'a4:1 a4:1 r:1 a4:1 c5:2 e5:2 a5:4 g5:4',
          'b4:2 d#5:2 f#5:2 a5:2 b5:2 a5:2 f#5:2 d#5:2', 'b5:4 a5:4 f#5:4 d#5:4'],
        g: 'xx-xX-X-X-X-X-X-', b: 'rr-rr-r-r-r-r-r-', k: 'xx-x----x-x-----', s: '----x-------x---', h: '----O-------O---'},
    }},
    observatorio: {nombre: 'Cielo abierto', bpm: 140, partes: {
      A: {ac: ['Eb', 'F', 'Gm', 'Gm', 'Eb', 'F', 'Bb', 'D'],
        mel: ['g5:6 f5:2 eb5:4 g5:4', 'a5:6 g5:2 f5:4 c6:4', 'bb5:8 a5:2 bb5:2 g5:4', 'd5:4 g5:4 a5:4 bb5:4',
          'g5:4 bb5:4 eb6:6 d6:2', 'c6:4 a5:4 f5:4 a5:4', 'd6:6 c6:2 bb5:4 f5:4', 'a5:4 f#5:4 d5:4 r:2 d5:2'],
        g: 'X-x-x-X-x-x-X-x-', b: 'r-r-o-r-r-o-r-o-', k: 'x-----x---x-----', s: '----x-------x---', h: 'x-x-x-x-x-x-x-x-'},
      B: {ac: ['Gm', 'Dm', 'Eb', 'Bb', 'Cm', 'Gm', 'Eb F', 'Gm'],
        mel: ['g5:2 bb5:2 d6:4 r:2 d6:2 c6:2 bb5:2', 'a5:6 f5:2 d5:4 f5:4', 'g5:2 bb5:2 eb6:4 r:2 eb6:2 d6:2 bb5:2', 'f6:6 d6:2 bb5:8',
          'eb6:4 c6:4 g5:4 c6:4', 'd6:4 bb5:4 g5:4 bb5:4', 'g5:2 bb5:2 eb6:4 f5:2 a5:2 c6:4', 'd6:12 r:4'],
        g: 'X---X---X---X-X-', b: 'r-o-r-o-r-o-r-o-', k: 'x---x---x---x-x-', s: '----x-------x---', h: 'x-O-x-O-x-O-x-O-'},
      C: {ac: ['Gm', 'Gm', 'Eb', 'Eb', 'Cm', 'Cm', 'D', 'D'], arp: [0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 4, 3, 2, 1],
        g: 'X---------------', b: 'r-------f---o---', k: 'x---------x-----', s: '------------x---', h: '--x---x---x---x-'},
    }},
    // 2026-12-22: cinco más, una por estilo (rock, metal, thrash, punk y ska). Melodías propias, compuestas para el sitio.
    turbina: {nombre: 'Turbina roja', bpm: 152, partes: {                         // rock
      A: {ac: ['Am', 'F', 'G', 'Em', 'Am', 'F', 'G', 'E'],
        mel: ['a5:2 c6:2 e6:4 d6:2 c6:2 b5:2 c6:2', 'a5:6 c6:2 f6:4 e6:4', 'd6:3 b5:3 g5:2 b5:2 d6:2 g6:4', 'e6:8 d6:2 b5:2 g5:4',
          'a5:2 c6:2 e6:4 a6:4 g6:2 e6:2', 'f6:6 e6:2 c6:4 a5:4', 'b5:3 d6:3 g6:2 f6:2 e6:2 d6:4', 'e6:6 g#5:2 b5:4 e6:4'],
        g: 'X-x-X-x-X-x-X-xx', b: 'r-r-r-r-r-r-o-r-', k: 'x-----x-x-------', s: '----x-------x---', h: 'x-x-x-x-x-x-x-x-'},
      B: {ac: ['F', 'G', 'Am', 'Am', 'F', 'G', 'C', 'E'],
        mel: ['c6:4 a5:4 f5:2 a5:2 c6:4', 'd6:4 b5:4 g5:2 b5:2 d6:4', 'e6:6 d6:2 c6:2 b5:2 a5:4', 'c6:2 b5:2 a5:12',
          'f6:4 e6:2 c6:2 a5:4 c6:4', 'g6:4 f6:2 d6:2 b5:4 d6:4', 'e6:6 c6:2 g5:4 c6:4', 'b5:4 g#5:4 e5:6 r:2'],
        g: 'X---X---X---X-X-', b: 'r-o-r-o-r-o-r-o-', k: 'x-x---x-x-x---x-', s: '----x-------x---', h: 'x-O-x-O-x-O-x-O-'},
      C: {ac: ['Am', 'Am', 'F', 'F', 'G', 'G', 'E', 'E'], arp: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3],
        g: 'X-------X---X-x-', b: 'r-------r---r-o-', k: 'x-------x---x---', s: '----x-------x---', h: 'x---x---x---x---'},
    }},
    yunque: {nombre: 'Yunque de plasma', bpm: 160, partes: {                    // metal
      A: {ac: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'F', 'B'],
        mel: ['e5:3 g5:3 b5:2 a5:2 g5:2 f#5:2 g5:2', 'e5:2 b4:2 e5:4 g5:4 f#5:4', 'g5:3 e5:3 c6:6 b5:2 a5:2', 'a5:4 f#5:4 d6:6 c6:2',
          'e6:3 d6:3 b5:2 g5:2 a5:2 b5:4', 'g5:2 f#5:2 e5:8 b4:4', 'f5:2 a5:2 c6:4 b5:2 a5:2 f5:4', 'd#6:6 b5:2 f#5:4 d#5:4'],
        g: 'X-xxX-xxx-xxX---', b: 'r-rrr-rrr-rrr-rr', k: 'x-xxx-xxx-xxx-xx', s: '----x-------x---', h: 'x---x---x---x---'},
      B: {ac: ['Am', 'C', 'D', 'Em', 'Am', 'C', 'B', 'B'],
        mel: ['a5:4 c6:4 e6:6 d6:2', 'c6:4 e6:4 g6:4 e6:4', 'f#6:6 e6:2 d6:4 a5:4', 'b5:2 e6:2 g6:12',
          'a5:4 c6:4 e6:6 a6:2', 'g6:4 e6:4 c6:4 g5:4', 'f#6:3 d#6:3 b5:2 a5:4 f#5:4', 'b5:12 r:4'],
        g: 'X---x-x-X---x-x-', b: 'r---r-r-r---r-r-', k: 'x-x-x-x-x-x-x-x-', s: '----x-------x---', h: 'O---x---O---x---'},
      C: {ac: ['Em', 'Em', 'F', 'F', 'Em', 'Em', 'B', 'B'], riff: true,
        mel: ['e4:1 e4:1 e4:2 f4:2 e4:2 g4:2 e4:1 e4:1 a4:2 g4:2', 'e4:1 e4:1 e4:2 f4:2 e4:2 b4:4 a4:4',
          'f4:1 f4:1 f4:2 g4:2 f4:2 a4:2 f4:1 f4:1 c5:2 b4:2', 'f4:1 f4:1 f4:2 a4:2 c5:2 e5:4 c5:4',
          'e4:1 e4:1 e4:2 g4:2 b4:2 e5:2 d5:2 b4:2 g4:2', 'e4:1 e4:1 e4:2 f4:2 e4:2 d5:4 b4:4',
          'b4:2 d#5:2 f#5:2 b5:2 a5:2 f#5:2 d#5:2 b4:2', 'b4:4 c5:4 b4:4 a#4:4'],
        g: 'xxxxX-xxxxxxX-x-', b: 'rrrrr-rrrrrrr-r-', k: 'xxxxx-xxxxxxx-x-', s: '----x-------x---', h: '----O-------O---'},
    }},
    sierra: {nombre: 'Sierra eléctrica', bpm: 196, partes: {                    // thrash
      A: {ac: ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Dm', 'Eb', 'A'], riff: true,
        mel: ['d5:1 d5:1 f5:2 d5:1 d5:1 g#5:2 a5:2 d5:2 c6:2 a5:2', 'd5:1 d5:1 f5:2 d5:1 d5:1 a5:2 g5:2 f5:2 e5:2 f5:2',
          'bb5:2 a5:2 f5:2 d5:2 bb4:2 d5:2 f5:2 a5:2', 'a5:4 c#6:4 e6:4 a6:4',
          'd5:1 d5:1 f5:2 d5:1 d5:1 g#5:2 a5:2 d6:2 c6:2 a5:2', 'f5:2 e5:2 d5:2 c#5:2 d5:8',
          'eb5:1 eb5:1 g5:2 eb5:1 eb5:1 bb5:2 a5:2 g5:2 f5:2 eb5:2', 'e5:2 f5:2 g5:2 a5:2 c#6:4 e6:4'],
        g: 'XxxxXxxxXxxxXxxx', b: 'r-r-r-r-r-r-r-r-', k: 'x---x---x---x---', s: '--x---x---x---x-', h: 'x-x-x-x-x-x-x-x-'},
      B: {ac: ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'],
        mel: ['f5:4 bb5:4 d6:6 c6:2', 'c6:4 e6:4 g6:6 f6:2', 'f6:6 e6:2 d6:4 a5:4', 'd6:12 c6:2 d6:2',
          'bb5:4 d6:4 f6:6 e6:2', 'e6:4 g6:4 c6:6 d6:2', 'c#6:3 e6:3 a6:2 g6:2 f6:2 e6:4', 'c#6:4 a5:4 e5:4 c#5:4'],
        g: 'X---X---X---X---', b: 'r---r---r---r-o-', k: 'x-x-x-x-x-x-x-x-', s: '----x-------x---', h: 'O---O---O---O---'},
      C: {ac: ['Dm', 'Dm', 'Gm', 'Gm', 'Bb', 'Bb', 'A', 'A'], arp: [0, 1, 2, 1, 0, 1, 2, 3, 4, 3, 2, 3, 4, 3, 2, 1],
        g: 'XxxxXxxxXxxxXxxx', b: 'r-r-r-r-r-r-r-r-', k: 'x---x---x---x---', s: '--x---x---x---x-', h: 'x-x-x-x-x-x-x-x-'},
    }},
    callejon: {nombre: 'Callejón sin ley', bpm: 184, partes: {                  // punk
      A: {ac: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'],
        mel: ['b5:2 b5:2 b5:2 a5:2 g5:4 d5:4', 'a5:2 a5:2 a5:2 b5:2 a5:4 f#5:4', 'g5:2 g5:2 g5:2 a5:2 b5:4 e5:4', 'c6:6 b5:2 a5:4 g5:4',
          'b5:2 b5:2 d6:2 b5:2 g5:4 b5:4', 'a5:2 a5:2 d6:2 a5:2 f#5:4 a5:4', 'g5:4 a5:4 c6:4 e6:4', 'd6:8 r:4 d5:2 f#5:2'],
        g: 'X-X-X-X-X-X-X-X-', b: 'r-r-r-r-r-r-r-r-', k: 'x-x---x-x-x---x-', s: '----x-------x---', h: 'x-x-x-x-x-x-x-x-'},
      B: {ac: ['C', 'G', 'D', 'Em', 'C', 'G', 'D', 'D'],
        mel: ['e6:4 e6:4 d6:4 c6:4', 'd6:4 b5:4 g5:8', 'a5:4 a5:4 b5:4 c6:4', 'b5:12 r:4',
          'e6:4 e6:4 g6:4 e6:4', 'd6:4 b5:4 g5:4 d6:4', 'f#6:4 e6:4 d6:4 a5:4', 'd6:8 c6:4 a5:4'],
        g: 'X---X---X-X-X---', b: 'r-o-r-o-r-o-r-o-', k: 'x-x-x-x-x-x-x-x-', s: '----x-------x---', h: 'O-x-O-x-O-x-O-x-'},
      C: {ac: ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'D'], riff: true,
        mel: ['e4:2 e4:2 g4:2 e4:2 b4:4 a4:4', 'c5:2 c5:2 e5:2 c5:2 g4:4 e4:4', 'g4:2 g4:2 b4:2 g4:2 d5:4 b4:4', 'f#4:2 f#4:2 a4:2 f#4:2 d5:4 c5:4',
          'e4:2 e4:2 g4:2 b4:2 e5:4 d5:4', 'c5:2 c5:2 e5:2 g5:2 e5:4 c5:4', 'd5:2 d5:2 f#5:2 a5:2 d6:4 c6:4', 'a5:2 f#5:2 d5:2 a4:2 d5:8'],
        g: 'X-x-X-x-X-x-X-x-', b: 'r-r-r-r-r-r-r-r-', k: 'x---x---x---x---', s: '--x---x---x---x-', h: '----O-------O---'},
    }},
    hangar: {nombre: 'Fiesta en el hangar', bpm: 168, partes: {                // ska: la guitarra pica a contratiempo y la melodía suena a bronces
      A: {ac: ['Bb', 'Gm', 'Eb', 'F', 'Bb', 'Gm', 'Cm F', 'Bb'], duty: .5,
        mel: ['f5:2 bb5:2 r:1 d6:3 c6:2 bb5:2 c6:4', 'd6:3 bb5:3 g5:2 r:2 g5:2 bb5:2 d6:2', 'eb6:2 d6:2 eb6:2 g6:4 f6:2 eb6:4', 'c6:6 r:2 a5:2 c6:2 f6:4',
          'f5:2 bb5:2 r:1 d6:3 f6:2 d6:2 bb5:4', 'g5:3 bb5:3 d6:2 r:2 g6:2 f6:2 d6:2', 'eb6:4 c6:2 g5:2 f5:2 a5:2 c6:4', 'bb5:6 r:2 f5:2 g5:2 a5:2 bb5:2'],
        g: '--x---x---x---x-', b: 'r-r-f-o-r-r-f-o-', k: 'x-------x-------', s: '----x-------x---', h: '--x---x---x---x-'},
      B: {ac: ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Gm', 'Eb', 'D'], duty: .5,
        mel: ['g5:2 a5:2 bb5:2 d6:4 c6:2 bb5:2 a5:2', 'g5:6 r:2 d5:2 g5:2 bb5:2 d6:2', 'eb6:3 d6:3 c6:2 bb5:2 g5:2 eb5:4', 'f5:2 a5:2 c6:2 f6:4 eb6:2 d6:2 c6:2',
          'g5:2 a5:2 bb5:2 d6:4 g6:4 f6:2', 'd6:6 r:2 bb5:2 a5:2 g5:4', 'eb6:4 bb5:4 g5:4 eb6:4', 'f#6:4 d6:4 a5:4 f#5:4'],
        g: '--x---x---x-x-x-', b: 'r-r-o-r-r-r-o-r-', k: 'x---x---x---x---', s: '----x-------x---', h: '--x---x---x---x-'},
      C: {ac: ['Bb', 'Bb', 'Eb', 'Eb', 'Cm', 'F', 'Bb', 'F'], arp: [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 4, 3, 2, 1],
        g: '--x---x---x---x-', b: 'r-o-f-o-r-o-f-o-', k: 'x-------x-------', s: '--------x-------', h: '--x---x---x---x-'},
    }},
  };
  // primera vuelta de A una octava abajo; la segunda arriba y con segunda voz
  const ORDEN = [['A', -12, false], ['B', 0, true], ['A', 0, true], ['C', 0, false]];
  const TRIUNFO = {bpm: 150, mel: 'a4:1 d5:1 f#5:1 a5:3 g5:2 b5:2 a5:1 c#6:1 d6:12', ac: [[0, 'D'], [6, 'G'], [10, 'A'], [12, 'D']], largo: 26};

  const SEMI = {c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11}, ALT = {'#': 1, b: -1};
  const midi = n => { const m = /^([a-g])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + SEMI[m[1]] + (ALT[m[2]] || 0); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function acorde(txt) {                                // "Bbm" -> {raiz 0-11, notas 0-11}
    const m = /^([A-G])([#b]?)(m?)$/.exec(txt), raiz = (SEMI[m[1].toLowerCase()] + (ALT[m[2]] || 0) + 12) % 12;
    return {raiz, notas: [raiz, (raiz + (m[3] ? 3 : 4)) % 12, (raiz + 7) % 12]};
  }
  const compas = txt => { let t = 0; return txt.split(' ').map(x => { const [n, l] = x.split(':'), o = {t, n: n === 'r' ? null : midi(n), l: +l}; t += +l; return o; }); };
  const enPaso = (ac, i) => { const l = ac.split(' '); return acorde(l[Math.floor(i / (16 / l.length))]); };

  // ===================== voces de 8 bits =====================
  const azar = semilla => { let s = semilla >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; };
  const RUIDO = (() => { const r = azar(9001), b = new Float32Array(SR); for (let i = 0; i < SR; i++) b[i] = r(); return b; })();
  const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;      // suaviza los saltos del pulso
  // n: nota · dur: muestras · o: {duty, vol, cae: segundos hasta apagarse (0 = sostenida), vib, sube: entra desde más abajo}
  function pulso(buf, ini, n, dur, o) {
    const L = buf.length, cola = Math.min(CUADRO * 2, dur >> 2); let p = 0;
    for (let i = 0, c = 0; i < dur; c++) {
      const t = c / 60;
      let v = o.cae ? Math.max(0, 1 - t / o.cae) : Math.max(.62, 1 - t * .9);
      if (i > dur - cola) v *= (dur - i) / cola;
      v = Math.round(v * 15) / 15 * o.vol;                                         // volumen de 16 pasos, como la consola
      let m = n; if (o.sube && c < 3) m -= (3 - c) * .33; if (o.vib && t > .17) m += Math.sin((t - .17) * TAU * 6) * .22;
      const d = hz(m) / SR, dc = 2 * o.duty - 1;
      for (const f = Math.min(dur, i + CUADRO); i < f; i++) {
        buf[(ini + i) % L] += ((p < o.duty ? 1 : -1) + blep(p, d) - blep((p - o.duty + 1) % 1, d) - dc) * v;
        p += d; if (p >= 1) p--;
      }
    }
  }
  function triangulo(buf, ini, n, dur, vol) {
    const L = buf.length, d = hz(n) / SR, cola = 160; let p = 0;
    for (let i = 0; i < dur; i++) {
      const e = i < 40 ? i / 40 : i > dur - cola ? (dur - i) / cola : 1;
      buf[(ini + i) % L] += (Math.round((p < .5 ? p * 2 : 2 - p * 2) * 15) / 7.5 - 1) * vol * e;       // escalera de 16 peldaños
      p += d; if (p >= 1) p--;
    }
  }
  function ruido(buf, ini, seg, cada, vol, dec) {         // cada: muestras que dura cada valor (más = más grave)
    const L = buf.length, N = Math.round(seg * SR);
    for (let i = 0; i < N; i++) buf[(ini + i) % L] += RUIDO[(Math.floor(i / cada) * 7 + ini) % SR] * vol * Math.exp(-i / SR * dec);
  }
  function golpe(buf, ini, f0, f1, seg, vol) {            // bombo y toms: tono que cae
    const L = buf.length, N = Math.round(seg * SR); let p = 0;
    for (let i = 0; i < N; i++) { const t = i / SR; p += (f1 + (f0 - f1) * Math.exp(-t * 38)) / SR; buf[(ini + i) % L] += Math.sin(p * TAU) * vol * Math.exp(-t * 5 / seg * .8) * Math.min(1, (N - i) / 200); }
  }
  const bombo = (b, i) => { golpe(b, i, 210, 48, .17, .62); ruido(b, i, .012, 2, .25, 200); };
  const caja = (b, i, v = 1) => { ruido(b, i, .17, 2, .36 * v, 20); golpe(b, i, 260, 175, .09, .3 * v); };
  const plato = (b, i, ab) => ruido(b, i, ab ? .16 : .04, 1, ab ? .13 : .11, ab ? 16 : 70);

  function mezclar(L, izq, der, rms) {                   // mismo volumen en todas las canciones, sin saturar feo
    let s = 0; for (let i = 0; i < L; i++) s += izq[i] * izq[i] + der[i] * der[i];
    const g = rms / Math.sqrt(s / (2 * L) || 1);
    for (let i = 0; i < L; i++) { izq[i] = Math.tanh(izq[i] * g * 1.15) / 1.15; der[i] = Math.tanh(der[i] * g * 1.15) / 1.15; }
    return [izq, der];
  }
  function cancion(id) {
    const S = CANCIONES[id], paso = 60 / S.bpm / 4 * SR, n16 = ORDEN.reduce((s, [p]) => s + S.partes[p].ac.length * 16, 0), L = Math.round(n16 * paso);
    const lead = new Float32Array(L), eco = new Float32Array(L), dos = new Float32Array(L), gui = new Float32Array(L), base = new Float32Array(L);
    const en = k => Math.round(k * paso);
    let c0 = 0;
    for (const [nom, oct, voz] of ORDEN) {
      const P = S.partes[nom], nC = P.ac.length;
      ruido(base, en(c0), .9, 1, .2, 5);                  // platillazo al entrar a cada parte
      for (let c = 0; c < nC; c++) {
        const k0 = c0 + c * 16, ult = c === nC - 1;
        if (P.mel) for (const x of compas(P.mel[c])) {
          if (x.n == null) continue;
          const m = x.n + oct, ini = en(k0 + x.t), dur = en(k0 + x.t + x.l) - ini - 60, largo = x.l >= 4;
          pulso(lead, ini, m, dur, {duty: P.duty || (P.riff ? .5 : .25), vol: .35, vib: largo, sube: x.l >= 3});
          pulso(eco, en(k0 + x.t + 3), m, dur, {duty: .125, vol: .11, vib: largo});
          if (voz) {                                      // segunda voz: la nota del acorde que queda justo debajo
            const ac = enPaso(P.ac[c], x.t).notas; let h = m - 3; while (!ac.includes(h % 12)) h--;
            pulso(dos, ini, h, dur, {duty: .25, vol: .15, vib: largo});
          }
        }
        for (let i = 0; i < 16; i++) {
          const ac = enPaso(P.ac[c], i), ini = en(k0 + i);
          if (P.arp) {
            const r = 60 + ac.raiz, esc = [r, ...ac.notas.slice(1).map(x => r + (x - ac.raiz + 12) % 12), r + 12, r + 12 + (ac.notas[1] - ac.raiz + 12) % 12];
            const m = esc[P.arp[i]] + (c % 2 ? 12 : 0), d = en(k0 + i + 1) - ini;
            pulso(lead, ini, m, d, {duty: .25, vol: .24, cae: .22}); pulso(eco, en(k0 + i + 3), m, d, {duty: .125, vol: .1, cae: .2});
          }
          let l = 1; while (i + l < 16 && P.g[i + l] === '-') l++;
          if (P.g[i] !== '-') {                           // guitarra: raíz, quinta y octava, distorsionadas más abajo
            const mudo = P.g[i] === 'x', r = 40 + (ac.raiz - 4 + 12) % 12, d = mudo ? Math.round(paso * .8) : en(k0 + i + l) - ini - 80;
            for (const [s, v] of [[0, 1], [7, .8], [12, .5]]) pulso(gui, ini, r + s, d, {duty: s ? .25 : .5, vol: .3 * v * (mudo ? .8 : 1), cae: mudo ? .09 : 1.6});
          }
          const b = P.b[i]; l = 1; while (i + l < 16 && P.b[i + l] === '-') l++;
          if (b !== '-') triangulo(base, ini, 28 + (ac.raiz - 4 + 12) % 12 + (b === 'o' ? 12 : b === 'f' ? 7 : 0), en(k0 + i + Math.min(l, 4)) - ini - 120, .5);
          if (ult) {                                      // último compás: redoble
            if (i % 8 === 0) bombo(base, ini);
            if ('----x--x--x-xxxx'[i] === 'x') caja(base, ini, i < 12 ? .85 : 1);
            if (i === 9 || i === 11) golpe(base, ini, 320 - i * 12, 120 - i * 3, .2, .4);
          } else {
            if (P.k[i] === 'x') bombo(base, ini); if (P.s[i] === 'x') caja(base, ini);
            if (P.h[i] !== '-') plato(base, ini, P.h[i] === 'O');
          }
        }
      }
      c0 += nC * 16;
    }
    const izq = new Float32Array(L), der = new Float32Array(L); let f1 = 0, f2 = 0;
    for (let v = 0; v < 2; v++) for (let i = v ? 0 : L - 4000; i < L; i++) {       // parte con el final ya sonando: al repetir no se nota el corte
      const x = Math.tanh(gui[i] * 2.6); f1 += (x - f1) * .5; f2 += (f1 - f2) * .5;
      if (v) { const c = lead[i] + base[i]; izq[i] = c + f2 * .3 + dos[i] * .9 + eco[i] * .4; der[i] = c + f2 * .22 + dos[i] * .4 + eco[i]; }
    }
    return mezclar(L, izq, der, .17);
  }
  function triunfo() {
    const T = TRIUNFO, paso = 60 / T.bpm / 4 * SR, L = Math.round(T.largo * paso), a = new Float32Array(L), b = new Float32Array(L), en = k => Math.round(k * paso);
    for (const x of compas(T.mel)) { const d = en(x.t + x.l) - en(x.t) - 60; pulso(a, en(x.t), x.n, d, {duty: .25, vol: .3, vib: x.l > 3}); pulso(b, en(x.t), x.n - (x.l > 3 ? 5 : 12), d, {duty: .5, vol: .16, vib: x.l > 3}); caja(b, en(x.t), .6); }
    T.ac.forEach(([t, ac], i) => { const r = acorde(ac).raiz, fin = T.ac[i + 1] ? T.ac[i + 1][0] : 24; triangulo(a, en(t), 28 + (r - 4 + 12) % 12, en(fin) - en(t) - 200, .5); bombo(a, en(t)); });
    ruido(b, en(12), .9, 1, .22, 5);
    const izq = new Float32Array(L), der = new Float32Array(L);
    for (let i = 0; i < L; i++) { izq[i] = a[i] + b[i] * .7; der[i] = a[i] * .85 + b[i]; }
    return mezclar(L, izq, der, .17);
  }

  // ===================== efectos =====================
  const bajo = () => { let a = 0, b = 0; return (x, f) => { const k = 1 - Math.exp(-TAU * Math.min(f, SR * .45) / SR); a += (x - a) * k; b += (a - b) * k; return b; }; };
  const reson = () => { let a = 0, b = 0; return (x, f, q) => { const w = 2 * Math.sin(Math.PI * f / SR); b += w * a; a += w * (x - b - a / q); return a / q; }; };
  const rampa = (t, a, b, vel) => b + (a - b) * Math.exp(-t * vel);
  const diente = p => 2 * (p % 1) - 1;
  function hacer(seg, fn, grano = 2, pasos = 90) {        // grano y pasos: le quitan calidad, para que suene a juego de los 90
    const N = Math.round(seg * SR), b = new Float32Array(N); let h = 0, max = 0;
    for (let i = 0; i < N; i++) { const t = i / SR; const x = fn(t, i); if (i % grano === 0) h = Math.round(x * pasos) / pasos; b[i] = h * Math.min(1, (N - i) / (SR * .012)); max = Math.max(max, Math.abs(b[i])); }
    for (let i = 0; i < N; i++) b[i] *= .9 / (max || 1);
    return b;
  }
  function voz(seg, f0, f1, vel, F, env, aire) {          // quejido: cuerda vocal áspera más dos resonancias de la boca
    const r = azar(77), a = reson(), b = reson(), lp = bajo(); let p = 0;
    return hacer(seg, t => { p += rampa(t, f0, f1, vel) * (1 + r() * .03) / SR; const x = diente(p) * .7 + r() * aire, k = rampa(t, 1, F[2], vel);
      return lp(Math.tanh((a(x, F[0] * k, 5) * 1.6 + b(x, F[1] * k, 7)) * 2.2), 3600) * env(t); });
  }
  const EFECTOS = {
    rg() { const r = azar(3), lp = bajo(); let p = 0, q = 0; return hacer(.95, t => { p += rampa(t, 2600, 190, 9) / SR; q += rampa(t, 1500, 880, 3) / SR;       // latigazo y zumbido que queda
      return Math.tanh((r() * .6 * Math.exp(-t * 55) + lp(diente(p), rampa(t, 7000, 900, 6)) * .9 * Math.exp(-t * 5) + Math.sin(q * TAU) * Math.sin(t * TAU * 37) * .45 * Math.exp(-t * 3) + Math.sin(TAU * 62 * t) * .7 * Math.exp(-t * 16)) * 2.2); }, 1); },
    rl() { const r = azar(5), lp = bajo(); let p = 0; return hacer(.5, t => { p += rampa(t, 190, 55, 14) / SR; return lp(r(), 500 + 2600 * Math.min(1, t * 6) * Math.exp(-t * 4)) * 1.5 * Math.exp(-t * 6) + Math.sin(p * TAU) * Math.exp(-t * 13); }); },
    boom() { const r = azar(6), lp = bajo(), l2 = bajo(); let p = 0; return hacer(1.05, t => { p += rampa(t, 130, 30, 9) / SR; const x = r();
      return Math.tanh((lp(x, rampa(t, 4200, 150, 7)) * 2.4 * Math.exp(-t * 4.5) + l2(x, 220) * 2 * Math.exp(-t * 2.8) + Math.sin(p * TAU) * 1.1 * Math.exp(-t * 5)) * 1.5); }); },
    lg() { const r = azar(7); let p = 0, h = 0; return hacer(.17, (t, i) => { p += (118 + h * 26) / SR; if (i % 46 === 0) h = r(); return (diente(p) * .6 + diente(p * 3.02) * .3) * (.65 + h * .35) + (i % 3 ? 0 : r() * .35); }, 2, 40); },
    sg() { const r = azar(8), lp = bajo(); let p = 0; const clic = (t, a) => t > a && t < a + .03 ? Math.exp(-(t - a) * 130) : 0;                                // disparo y bombeo
      return hacer(.55, t => { p += rampa(t, 170, 48, 22) / SR; const x = r(); return Math.tanh((lp(x, rampa(t, 8000, 350, 13)) * 1.7 * Math.exp(-t * 11) + Math.sin(p * TAU) * .9 * Math.exp(-t * 16)) * 2.4) + x * .22 * (clic(t, .3) + clic(t, .39)); }); },
    gl() { const r = azar(9), lp = bajo(); let p = 0; return hacer(.3, t => { p += rampa(t, 330, 96, 17) / SR; return Math.sin(p * TAU) * Math.exp(-t * 12) + lp(r(), 1400) * .9 * Math.exp(-t * 32); }); },
    pg() { let p = 0, q = 0; return hacer(.16, t => { p += rampa(t, 1250, 240, 20) / SR; q += 2.01 * rampa(t, 1250, 240, 20) / SR; return ((p % 1 < .25 ? 1 : -1) * .6 + Math.sin(q * TAU) * .5) * Math.exp(-t * 15); }, 2, 30); },
    mg() { const r = azar(11), lp = bajo(); let p = 0; return hacer(.1, t => { p += rampa(t, 260, 85, 40) / SR; return lp(r(), rampa(t, 7000, 900, 45)) * 1.4 * Math.exp(-t * 42) + Math.sin(p * TAU) * .7 * Math.exp(-t * 36); }); },
    dolor: () => voz(.24, 175, 112, 12, [720, 1180, .8], t => Math.min(1, t * 90) * Math.exp(-t * 11), .25),
    muerte: () => voz(.72, 190, 62, 4.2, [760, 1120, .55], t => Math.min(1, t * 60) * Math.exp(-t * 4) * (1 + .3 * Math.sin(t * TAU * 17)), .45),
    salto: () => voz(.13, 120, 190, 16, [520, 980, 1.15], t => Math.min(1, t * 120) * Math.exp(-t * 20), .3),
    pad() { let p = 0; return hacer(.32, t => { p += (160 + 900 * t * t * 9) / SR; return (p % 1 < .5 ? 1 : -1) * Math.exp(-t * 8); }, 2, 15); },
    // pisada de bota: el taco (grave) y la suela que roza; y el golpe de caer de un salto
    paso() { const r = azar(41), lp = bajo(), l2 = bajo(); let p = 0; return hacer(.14, t => { p += rampa(t, 165, 70, 40) / SR; const x = r(), roce = lp(x, 3600) - l2(x, 650);
      return Math.sin(p * TAU) * Math.exp(-t * 34) + roce * 2.6 * (Math.exp(-t * 55) + .55 * Math.exp(-Math.pow((t - .055) / .014, 2))); }, 2, 140); },
    caida() { const r = azar(43), lp = bajo(), l2 = bajo(); let p = 0; return hacer(.24, t => { p += rampa(t, 150, 48, 26) / SR; const x = r(), roce = lp(x, 2800) - l2(x, 420);
      return Math.tanh((Math.sin(p * TAU) * 1.2 * Math.exp(-t * 19) + roce * 2.8 * (Math.exp(-t * 40) + .6 * Math.exp(-Math.pow((t - .045) / .012, 2)))) * 1.3); }, 2, 140); },
    escudo: () => hacer(.35, t => [523, 1237, 1846, 2711].reduce((s, f, i) => s + Math.sin(TAU * f * t) * Math.exp(-t * (9 + i * 5)) / (i + 1), 0), 2, 50),
    hab() { let p = 0; return hacer(.24, t => { p += hz([76, 81, 88][Math.min(2, Math.floor(t * 18))]) / SR; return (p % 1 < .25 ? 1 : -1) * Math.exp(-t * 6); }, 2, 15); },
    medalla() { let p = 0, q = 0; return hacer(.5, t => { const n = hz([72, 79, 84, 91][Math.min(3, Math.floor(t * 22))]); p += n / SR; q += n * 1.5 / SR; return ((p % 1 < .25 ? 1 : -1) * .7 + Math.sin(q * TAU) * .5) * Math.exp(-t * 6); }, 2, 30); },
    frag() {                                              // caja registradora antigua: la palanca cruje, la campanilla da dos golpes (chin chin) y el cajón salta
      const r = azar(21), az = () => r() * .5 + .5, lp = bajo(), l2 = bajo(), l3 = bajo(), l4 = bajo();
      const dientes = Array.from({length: 6}, (_, i) => ({t0: .002 + i * .015 + az() * .004, f: 900 + az() * 1300, v: .5 + az() * .5}));      // el engranaje de la palanca
      const PARC = [[1, 1, 3.6], [1.004, .5, 4.1], [2.01, .34, 7], [2.74, .5, 8.5], [4.07, .22, 15]];                                       // copa de bronce: dos tonos casi iguales que tiritan y parciales metálicos
      const camp = u => { if (u < 0) return 0; let s = 0; for (const [m, v, c] of PARC) s += v * Math.sin(TAU * 2637 * m * u) * Math.exp(-u * c); return s * Math.min(1, u * 2500); };
      return hacer(1.35, t => { const x = r(); let s = 0;
        for (const k of dientes) { const u = t - k.t0; if (u < 0 || u > .06) continue; s += k.v * (Math.sin(TAU * k.f * u) * Math.exp(-u * 130) + x * .7 * Math.exp(-u * 320)); }
        s += Math.sin(TAU * 170 * t) * .9 * Math.exp(-t * 34);                                                                               // el golpe de la tecla
        const g1 = t - .1, g2 = t - .27; s += camp(g1) * .62 + camp(g2) * .8 + (g1 > 0 ? x * .35 * Math.exp(-g1 * 420) : 0) + (g2 > 0 ? x * .4 * Math.exp(-g2 * 420) : 0);
        const c = t - .4; if (c > 0) s += (lp(x, 1900) - l2(x, 420)) * .8 * Math.min(1, c * 40) * Math.exp(-c * 17);                          // el cajón corre
        const q = t - .53; if (q > 0) s += Math.sin(TAU * (92 + 60 * Math.exp(-q * 40)) * q) * 1.1 * Math.exp(-q * 20) + l3(x, 1500) * 1.1 * Math.exp(-q * 45)      // y topa
          + (l4(x, 9000) * .3 + Math.sin(TAU * 5210 * q) * .16 + Math.sin(TAU * 6730 * q) * .12) * Math.exp(-q * 16) * (.5 + .5 * Math.sin(TAU * 31 * q));           // con las monedas adentro
        return Math.tanh(s * .75) * Math.min(1, (1.35 - t) * 5); }, 1, 4000); },
    hit: () => hacer(.075, t => (Math.sin(TAU * 1720 * t) * .8 + Math.sin(TAU * 3440 * t) * .25 + Math.sin(TAU * 5160 * t) * .1) * Math.min(1, t * 900) * Math.exp(-t * 55), 1, 4000),      // tic limpio y corto
    kill() {                                              // dos golpes de campana: el segundo más agudo
      const camp = (u, f) => u < 0 ? 0 : (Math.sin(TAU * f * u) + .5 * Math.sin(TAU * f * 2.76 * u) * Math.exp(-u * 18) + .25 * Math.sin(TAU * f * 5.4 * u) * Math.exp(-u * 40)) * Math.min(1, u * 1500) * Math.exp(-u * 9);
      return hacer(.5, t => camp(t, 1318.5) * .8 + camp(t - .075, 1975.5), 1, 4000); },
    round() { const r = azar(13), lp = bajo(); let p = 0, q = 0; return hacer(.6, t => { p += 110 / SR; q += 164.8 / SR; return lp(diente(p) + diente(q) + diente(p * 2.005) * .5, rampa(t, 3800, 500, 4)) * Math.exp(-t * 4.5) + r() * .5 * Math.exp(-t * 40); }); },
  };
  const calcular = que => que === 'efectos' ? Object.fromEntries(Object.entries(EFECTOS).map(([k, f]) => [k, [f()]])) : {musica: que === 'triunfo' ? triunfo() : cancion(que)};

  if (typeof document === 'undefined') {                 // dentro del Worker
    onmessage = e => { const r = calcular(e.data); postMessage({que: e.data, r}, Object.values(r).flat().map(b => b.buffer)); };
    return;
  }

  // ===================== reproducción =====================
  const FUENTE = document.currentScript && document.currentScript.src, CLAVE = 'd9-sonido', AC = window.AudioContext || window.webkitAudioContext;
  // volumen de cada efecto y segundos mínimos entre dos iguales (a x8 se juntarían demasiados)
  const VOL = {rg: .75, rl: .6, boom: .85, lg: .34, sg: .6, gl: .55, pg: .34, mg: .36, dolor: .36, muerte: .5, salto: .18, paso: 1, caida: .42, pad: .3, escudo: .25, hab: .28, round: .55, medalla: .5, frag: .8, hit: .42, kill: .62};
  // volumen de cada grupo: mandan los efectos y el anunciador; la música y las voces de los personajes van atrás
  const GRUPO = {musica: .62, efectos: .95, voces: .5, anunciador: 1.5}, AGACHA = .3, NIVEL = {musica: 1, efectos: 1, voces: 1, anunciador: 1};      // NIVEL: cuánto sube o baja cada grupo (solo jugar.html lo cambia)
  // voces de los personajes (voces/*.d9v): 2 de dolor, 3 al celebrar, 2 de poder, 2 al caer y 2 al ganar
  const VOCES = {dolor: [0, 1], celebra: [2, 3, 4], poder: [5, 6], muerte: [7, 8], gana: [9, 10]}, RANGO = {tos: 1, dolor: 1, poder: 2, celebra: 3, muerte: 4, gana: 5}, V_SR = 16000;
  const habla = new Map(), turno = {}, hablando = new Map();
  const VER_VOZ = {rapero: 3, zorron: 3, che: 4, otaku: 3, payaso: 3, therian: 3, karateca: 3, maraca: 3, rastaman: 3};      // voces rehechas: la versión obliga a bajarlas de nuevo
  const citas = new Set();
  // anunciador de medallas, cuenta regresiva y ganador: voces/locutor.d9v (clásico, voz de sintetizador hecha para el sitio) o voces/vikingo.d9v
  // (vikingo gótico, voz de IA de vidIQ procesada para el sitio). Ninguna son los audios del juego
  const LOCUTOR = ['IMPRESSIVE', 'EXCELLENT', 'HEADSHOT', 'MIDAIR', 'COMBOKILL', 'REVENGE', 'FIRSTFRAG', 'PERFECT', 'PERFORATED', 'HUMILIATION', 'RAMPAGE', 'HOLYSHIT',
    'THREE', 'TWO', 'ONE', 'FIGHT', 'RED', 'BLUE', 'REDMATCH', 'BLUEMATCH', 'DRAW', 'MULTIKILL', 'DOMINATING', 'UNSTOPPABLE', 'GODLIKE',
    'VOTE', 'VOTEYES', 'VOTENO', 'PREPARE', 'LEAD', 'TIED', 'LOSTLEAD', 'LASTSTAND', 'CHALLENGER', 'MATCHPOINT'];
  const LOC_TONO = .93;                                   // el anunciador suena un poco más grave y lento que la grabación: estilo Quake 3
  const VOZ_ANU = {clasico: ['locutor', 7, LOC_TONO], vikingo: ['vikingo', 1, 1]};      // voz del anunciador: archivo, versión y tono (el vikingo ya viene grave)
  const vozAnu = () => VOZ_ANU[aj.vozAnu] || VOZ_ANU.clasico;
  let anuncia = null, cola = [];
  const EXTRA = {jesus: {dolor: [11, 12], celebra: [13, 14, 15, 16, 17], poder: [18, 19], muerte: [20, 21], gana: [22]}};      // frases de más, al final de su archivo
  // los que tienen otra cantidad de frases. tos: cuando fuma mucho. «-es»: la misma voz en español (la usa quien la eligió en su perfil, /api/personaje)
  const PROPIAS = {rastaman: {dolor: [0, 1], celebra: [2, 3, 4], poder: [5, 6, 7], muerte: [8], gana: [9, 10, 11], tos: [12]},
    'rastaman-es': {dolor: [0, 1], celebra: [2, 3, 4], poder: [5, 6], muerte: [7, 8], gana: [9, 10], tos: [11]}};
  const frasesDe = (pj, que) => PROPIAS[pj] ? PROPIAS[pj][que] || [] : (VOCES[que] || []).concat(EXTRA[pj] && EXTRA[pj][que] || []);
  const CADA = {lg: .09, mg: .07, pg: .06, dolor: .25, salto: .7, paso: .12, caida: .3, pad: .6, boom: .07, escudo: .15, hab: .15, hit: .045}, MAX_VOCES = 18, MAX_LUGAR = 26;
  const aj = {musica: true, efectos: true, voces: true, anunciador: true, vozAnu: 'clasico', vol: .6, cancion: 'azar'};      // cancion: 'azar' o una de CANCIONES
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) for (const k in aj) if (typeof g[k] === typeof aj[k]) aj[k] = g[k]; } catch { /* ajustes de fábrica */ }
  if (!VOZ_ANU[aj.vozAnu]) aj.vozAnu = 'clasico';
  let cx = null, gMaster, gMus, gFx, gVoz, gAnu, obrero, voces = 0, sonando = null, pedida = null, buf = {};
  const hechos = new Map(), ultimo = {};

  function pedir(que) {                                   // calcula una sola vez; en el Worker si se puede
    if (!hechos.has(que)) hechos.set(que, new Promise(ok => {
      const aca = () => setTimeout(() => ok(calcular(que)), 0);
      try {
        const w = obrero || (obrero = new Worker(FUENTE));
        w.addEventListener('message', e => { if (e.data.que === que) ok(e.data.r); }); w.addEventListener('error', aca, {once: true});
        w.postMessage(que);
      } catch { aca(); }
    }));
    return hechos.get(que);
  }
  function sala() {                                       // eco de arena para el anunciador: dos rebotes cerca y una cola oscura de ~1,3 s
    const R = cx.sampleRate, N = Math.round(R * 1.4), b = cx.createBuffer(2, N, R), r = azar(31);
    for (let c = 0; c < 2; c++) {
      const y = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < N; i++) { const t = i / R; lp += (r() - lp) * (.5 - .38 * Math.min(1, t / 1.2)); y[i] = t < .012 ? 0 : lp * Math.exp(-t * 4.2) * .5; }
      for (const [d, g] of [[.047 + c * .011, .55], [.093 + c * .017, .35], [.151, .22]]) y[Math.round(d * R)] += g;
    }
    return b;
  }
  function aBuffer(canales) { const b = cx.createBuffer(canales.length, canales[0].length, SR); canales.forEach((c, i) => b.copyToChannel(c, i)); return b; }
  function volumenes() {
    if (!cx) return; const t = cx.currentTime;
    gMaster.gain.setTargetAtTime(aj.vol * aj.vol * 1.6, t, .03); gMus.gain.cancelScheduledValues(t); gMus.gain.setTargetAtTime(aj.musica ? GRUPO.musica * NIVEL.musica : 0, t, .05); gFx.gain.setTargetAtTime(aj.efectos ? GRUPO.efectos * NIVEL.efectos : 0, t, .02); gVoz.gain.setTargetAtTime(aj.voces ? GRUPO.voces * NIVEL.voces : 0, t, .02); gAnu.gain.setTargetAtTime(aj.anunciador ? GRUPO.anunciador * NIVEL.anunciador : 0, t, .02);
  }
  function abrir() {                                      // los navegadores solo dejan sonar después de un clic
    if (!AC) return false;
    if (!cx) {
      cx = new AC(); gMaster = cx.createGain(); gMus = cx.createGain(); gFx = cx.createGain(); gVoz = cx.createGain(); gAnu = cx.createGain();
      const c = cx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = .004; c.release.value = .16;
      gMaster.gain.value = 0; gMus.connect(gMaster); gFx.connect(gMaster); gVoz.connect(gMaster); gAnu.connect(gMaster); gMaster.connect(c);
      try { const eco = cx.createConvolver(), gEco = cx.createGain(); eco.buffer = sala(); gEco.gain.value = .34; gAnu.connect(eco); eco.connect(gEco); gEco.connect(gMaster); } catch { /* sin eco */ } c.connect(cx.destination); volumenes();
      pedir('efectos').then(r => { for (const k in r) buf[k] = aBuffer(r[k]); });
      const despertar = () => { if (cx.state !== 'running' && !document.hidden) cx.resume().catch(() => {}); };
      document.addEventListener('pointerdown', despertar); document.addEventListener('keydown', despertar);
      document.addEventListener('visibilitychange', () => { if (document.hidden) cx.suspend().catch(() => {}); else cx.resume().catch(() => {}); });
    }
    if (cx.state !== 'running') cx.resume().catch(() => {});
    return true;
  }
  function parar(seg = .35) {
    pedida = null; if (!sonando) return;
    const {src, g} = sonando, t = cx.currentTime; sonando = null;
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, seg / 3); src.stop(t + seg * 1.5);
  }
  function poner(que, b, loop) {
    const src = cx.createBufferSource(), g = cx.createGain(); src.buffer = b; src.loop = loop; src.connect(g); g.connect(gMus); src.start();
    const s = {src, g, que}; sonando = s; src.onended = () => { if (sonando === s) sonando = null; };
  }
  async function tocar(que, loop) {
    parar(.2); pedida = que;
    if (!buf['m-' + que]) {
      const r = await pedir(que); hechos.delete(que);
      if (loop) for (const k in buf) if (k.startsWith('m-') && k !== 'm-triunfo') delete buf[k];      // una sola canción en memoria
      buf['m-' + que] = aBuffer(r.musica);
    }
    if (pedida === que && !sonando) { pedida = null; poner(que, buf['m-' + que], loop); }
  }
  // archivo de voces: 'D9V1', cuántas, largo de cada una, dónde termina el quejido de las de dolor y el audio en ADPCM de 4 bits
  const SUBE = [-1, -1, -1, -1, 2, 4, 6, 8], PASOS = Array.from({length: 89}, (_, i) => Math.round(7 * Math.pow(1.1, i)));
  function leerVoces(ab) {
    const h = new Uint32Array(ab, 0, 2); if (h[0] !== 0x31563944) throw new Error('voces');
    const n = h[1], largos = new Uint32Array(ab, 8, n), corte = new Uint32Array(ab, 8 + n * 4, 2), datos = new Uint8Array(ab, 16 + n * 4); let k = 0;
    const frases = [...largos].map(L => {
      const b = cx.createBuffer(1, L, V_SR), y = b.getChannelData(0); let p = 0, q = 0;
      for (let i = 0; i < L; i++) { const c = i & 1 ? datos[k + (i >> 1)] >> 4 : datos[k + (i >> 1)] & 15, m = c & 7, d = (m * 2 + 1) * PASOS[q] / 8; p = Math.max(-32768, Math.min(32767, p + (c & 8 ? -d : d))); q = Math.max(0, Math.min(88, q + SUBE[m])); y[i] = p / 32768; }
      k += Math.ceil(L / 2); return b;
    });
    return {frases, corte: [...corte].map(x => x / V_SR)};
  }
  // ---- de dónde viene un sonido ----
  // lugar(): {lado: -1 izquierda a 1 derecha, atras: 0 a 1, tapa: 0 a 1 (hay una pared entremedio), vol: 0 a 1}, visto por quien escucha.
  // Se nota con audífonos y con parlantes: el oído del otro lado lo recibe más bajo, más apagado y hasta 0,6 ms después (como en la cabeza de verdad);
  // lo que está detrás o tras una pared suena opaco. Mientras suena se vuelve a preguntar (D9S.oido), así que si giras el sonido gira.
  const ubicados = new Set(), CABEZA = .0006;
  function ubicar(destino, lugar) {
    const ent = cx.createBiquadFilter(), sal = cx.createChannelMerger(2); ent.type = 'lowpass'; ent.Q.value = -3;
    const oidos = [-1, 1].map((l, c) => { const f = cx.createBiquadFilter(), d = cx.createDelay(.01), g = cx.createGain(); f.type = 'lowpass'; f.Q.value = -3; ent.connect(f); f.connect(d); d.connect(g); g.connect(sal, 0, c); return {l, f, d, g}; });
    sal.connect(destino);
    const u = {ent, pon(ya) {
      const q = lugar() || (ya && {lado: 0, atras: 0, tapa: 0, vol: 1}); if (!q) return; const t = cx.currentTime, fija = (p, v) => { if (ya) p.value = v; else p.setTargetAtTime(v, t, .02); };
      const p = .94 * Math.sign(q.lado) * Math.pow(Math.abs(q.lado), .85), v = q.vol * (1 - .2 * q.atras) * (1 - .3 * q.tapa);
      fija(ent.frequency, Math.max(900, 15000 * Math.pow(.17, q.atras) * Math.pow(.09, q.tapa)));
      for (const {l, f, d, g} of oidos) { const lejos = Math.max(0, -l * p); fija(f.frequency, 15000 * Math.pow(.14, lejos)); fija(d.delayTime, CABEZA * lejos); fija(g.gain, v * Math.sin((l * p + 1) * Math.PI / 4)); }
    }, quita() { ubicados.delete(u); sal.disconnect(); }};
    u.pon(true); ubicados.add(u); return u;
  }
  const cargas = new Map();
  function cargarVoz(pj) {                                // una sola vez por personaje, y solo los que pelean. Devuelve cuándo terminó de cargar
    if (!cx || !(pj === 'locutor' ? aj.anunciador : aj.voces)) return Promise.resolve();
    if (habla.has(pj)) return cargas.get(pj) || Promise.resolve();
    habla.set(pj, null);
    const [arch, ver] = pj === 'locutor' ? vozAnu() : [pj, VER_VOZ[pj] || 2], quien = aj.vozAnu, vigente = () => pj !== 'locutor' || quien === aj.vozAnu;      // si cambió de voz mientras cargaba, esta se descarta
    const p = fetch(new URL('voces/' + arch + '.d9v?v=' + ver, FUENTE)).then(r => { if (!r.ok) throw new Error('voces'); return r.arrayBuffer(); })
      .then(ab => { if (vigente()) habla.set(pj, leerVoces(ab)); }).catch(() => { if (vigente()) habla.delete(pj); });
    cargas.set(pj, p); return p;
  }
  function anunciar(en = 0) {                             // en: segundos que espera antes de hablar
    const V = habla.get('locutor'); if (anuncia || !cola.length || !V) return;
    const k = cola.shift(), s = cx.createBufferSource(), g = cx.createGain(), t = cx.currentTime + en; g.gain.value = .85; s.buffer = V.frases[LOCUTOR.indexOf(k)]; s.playbackRate.value = vozAnu()[2]; s.connect(g); g.connect(gAnu); anuncia = {s, g};
    s.onended = () => { if (anuncia && anuncia.s === s) { anuncia = null; anunciar(); } }; s.start(t);
    agachar(t, s.buffer.duration / s.playbackRate.value);
  }
  function agachar(t, dura) { if (aj.musica) { gMus.gain.cancelScheduledValues(t); gMus.gain.setTargetAtTime(AGACHA * NIVEL.musica, t, .05); gMus.gain.setTargetAtTime(GRUPO.musica * NIVEL.musica, t + dura, .25); } }      // la música baja mientras hablan
  function callarLocutor(seg = .05) {
    cola = []; if (anuncia) { const {s, g} = anuncia; anuncia = null; g.gain.setTargetAtTime(0, cx.currentTime, seg / 3); try { s.stop(cx.currentTime + seg * 1.5); } catch { /* ya terminó */ } }
  }
  function callarPersonajes(seg = .05) {
    citas.forEach(clearTimeout); citas.clear(); for (const v of hablando.values()) v.cortar(seg); hablando.clear(); }
  const callar = seg => { callarLocutor(seg); callarPersonajes(seg); };
  const puedeLocutor = () => !!cx && aj.anunciador && cx.state === 'running' && !!habla.get('locutor');

  window.D9S = {
    hay: !!AC, CANCIONES, ajustes: aj, calcular,
    nombre: id => CANCIONES[id] ? CANCIONES[id].nombre : '',
    empezar(id) { if (!abrir() || !CANCIONES[id]) return; if (sonando && sonando.que === id) return; tocar(id, true); if (!buf['m-triunfo']) pedir('triunfo'); },
    temas: () => Object.keys(CANCIONES).filter(k => k !== 'triunfo').map(k => [k, CANCIONES[k].nombre]),
    // la que eligió el visitante o, si es al azar, una distinta de la anterior
    cual(antes) { if (CANCIONES[aj.cancion]) return aj.cancion; const l = Object.keys(CANCIONES).filter(k => k !== 'triunfo' && k !== antes); return l[Math.floor(Math.random() * l.length)]; },
    // elegir la canción: si hay una sonando, cambia al tiro (al azar deja la que suena)
    elegirCancion(id) {
      D9S.ajustar({cancion: CANCIONES[id] ? id : 'azar', musica: true}); const q = sonando ? sonando.que : pedida;
      if (cx && CANCIONES[id] && q && q !== 'triunfo' && q !== id) tocar(id, true);
    },
    ganar() { if (cx) tocar('triunfo', false); },
    parar() { if (cx) { parar(); callar(); } },
    voces(lista) { [...new Set(lista)].forEach(pj => cargarVoz(pj)); cargarVoz('locutor'); },
    // al elegir avatar: el personaje dice una de sus frases al azar (carga su voz si todavía no está).
    // cuando: promesa opcional; habla recién cuando se cumple (el audio se abre ya, con el clic)
    probar(pj, cuando) {
      if (!abrir() || !aj.voces) return;
      Promise.all([cargarVoz(pj), cuando]).then(() => {
        if (!habla.get(pj)) return; if (hablando.has('elige')) hablando.get('elige').cortar(.04), hablando.delete('elige');
        const q = ['celebra', 'poder', 'gana', 'dolor', 'muerte'], que = q[Math.floor(Math.random() * q.length)];
        const ir = () => D9S.decir(pj, que, 'elige'); if (cx.state === 'running') ir(); else cx.resume().then(ir).catch(() => {});
      });
    },
    // qué voz usa un personaje según el idioma que eligió su jugador
    vozDe: (pj, idioma) => idioma === 'es' && PROPIAS[pj + '-es'] ? pj + '-es' : pj,
    anunciadores: [['clasico', '📣 Clásico'], ['vikingo', '🪓 Vikingo gótico']],
    // cambiar la voz del anunciador (se guarda). oir: dice FIGHT apenas carga la nueva, para escucharla
    elegirAnunciador(id, oir) {
      D9S.ajustar({vozAnu: VOZ_ANU[id] ? id : 'clasico', anunciador: true}); if (!abrir()) return;
      cargarVoz('locutor').then(() => { if (oir && puedeLocutor()) D9S.locutor('FIGHT', true); });
    },
    // medalla: de a una; si se juntan muchas, quedan las 2 más nuevas
    medalla(k) { if (!puedeLocutor() || !LOCUTOR.includes(k) || !habla.get('locutor').frases[LOCUTOR.indexOf(k)] || cola.includes(k)) return; cola.push(k); if (k === 'HOLYSHIT') cola = [k]; cola = cola.slice(-2); anunciar(); },
    // cuenta regresiva y ganador. ya: corta lo que esté diciendo; si no, espera a que termine la medalla. Devuelve cuánto falta para que termine de decirlo
    locutor(k, ya) {
      if (!puedeLocutor()) return 0;
      if (ya) callarLocutor(.04); const falta = anuncia ? 1 : ya ? 0 : .65; cola = [k]; anunciar(ya ? 0 : .65);      // el ganador deja sonar antes la caja registradora de la última kill
      return falta + habla.get('locutor').frases[LOCUTOR.indexOf(k)].duration / vozAnu()[2];
    },
    listo: () => !cx || !aj.anunciador || puedeLocutor(),      // para que la primera cuenta no parta sin voz
    hablan: () => !!cx && cx.state === 'running' && (hablando.size > 0 || citas.size > 0 || !!anuncia),      // alguien habla o está por hablar
    callar() { if (cx) callar(.15); },
    olvidar() { citas.forEach(clearTimeout); citas.clear(); },      // las frases que quedaron para después
    // quien: cada peleador habla de a una frase; algo más importante corta lo que venía diciendo.
    // Devuelve cuántos segundos va a hablar, o 0 si no habla.
    // o: x (lado), corto (solo el quejido), espera (segundos), i (cuál frase).
    decir(pj, que, quien, o = {}) {
      const V = habla.get(pj); if (!cx || !V || !aj.voces || cx.state !== 'running' || !frasesDe(pj, que).some(i => V.frases[i])) return 0;
      if (o.espera) { const c = setTimeout(() => { citas.delete(c); D9S.decir(pj, que, quien, {...o, espera: 0}); }, o.espera * 1000); citas.add(c); return 1; }
      const ya = hablando.get(quien), r = RANGO[que];
      if (ya && ya.r >= r) return 0;
      if (!ya && hablando.size >= 2) {                    // más de dos a la vez no se entiende
        const [k, menor] = [...hablando].sort((a, b) => a[1].r - b[1].r)[0];
        if (menor.r >= r) return 0; menor.cortar(.05); hablando.delete(k);
      }
      if (ya) ya.cortar(.04);
      const cuales = frasesDe(pj, que).filter(i => V.frases[i]), n = cuales.length, c = pj + que, i = turno[c] = turno[c] === undefined ? Math.floor(Math.random() * n) : (turno[c] + 1) % n;      // se turnan: no repite la misma
      const s = cx.createBufferSource(), g = cx.createGain(), t = cx.currentTime; s.buffer = V.frases[cuales[o.i ?? i]]; s.connect(g);
      const u = o.lugar && ubicar(gVoz, o.lugar);
      if (u) g.connect(u.ent); else if (cx.createStereoPanner) { const p = cx.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, ((o.x ?? .5) - .5) * 1.1)); g.connect(p); p.connect(gVoz); } else g.connect(gVoz);
      const dura = o.corto ? V.corte[o.i ?? i] || s.buffer.duration : s.buffer.duration, v = {r, cortar(seg) { g.gain.setTargetAtTime(0, cx.currentTime, seg / 3); try { s.stop(cx.currentTime + seg * 1.5); } catch { /* ya terminó */ } }};
      hablando.set(quien, v); s.onended = () => { if (hablando.get(quien) === v) hablando.delete(quien); if (u) u.quita(); }; s.start(t, 0, dura);
      if (r >= 2) agachar(t, dura);
      return dura;
    },
    // x: 0 izquierda, 1 derecha · lugar: de dónde viene (ver ubicar; manda sobre x) · q: quién lo hace, para que dos que disparan lo mismo no se tapen · rate: más agudo o más grave · vol
    fx(k, o = {}) {
      if (!cx || !buf[k] || !aj.efectos || cx.state !== 'running' || voces >= (o.lugar ? MAX_LUGAR : MAX_VOCES) && k !== 'frag') return;
      const t = cx.currentTime, c = k + (o.q ?? ''); if (t - (ultimo[c] || -9) < (CADA[k] || .04)) return; ultimo[c] = t;
      const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = buf[k]; s.playbackRate.value = (o.rate || 1) * (.97 + Math.random() * .06); g.gain.value = VOL[k] * (o.vol || 1);
      const u = o.lugar && ubicar(gFx, o.lugar); s.connect(g);
      if (u) g.connect(u.ent); else if (cx.createStereoPanner) { const p = cx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, ((o.x ?? .5) - .5) * 1.3)); g.connect(p); p.connect(gFx); } else g.connect(gFx);
      voces++; s.onended = () => { voces--; if (u) u.quita(); }; s.start();
    },
    oido() { if (cx && cx.state === 'running') for (const u of ubicados) u.pon(); },      // en cada cuadro: lo que está sonando se acomoda a hacia dónde miras
    niveles(x) { Object.assign(NIVEL, x); volumenes(); return NIVEL; },
    ajustar(x) { const antes = aj.vozAnu; Object.assign(aj, x); if (!VOZ_ANU[aj.vozAnu]) aj.vozAnu = antes;
      if (cx && aj.vozAnu !== antes) { callarLocutor(); habla.delete('locutor'); cargas.delete('locutor'); cargarVoz('locutor'); }      // otra voz: se carga la nueva
      if (cx && !aj.voces) callarPersonajes(); if (cx && !aj.anunciador) callarLocutor(); volumenes(); try { localStorage.setItem(CLAVE, JSON.stringify(aj)); } catch { /* sin guardar */ } },
    estado: () => ({ctx: cx && cx.state, sonando: sonando && sonando.que, pedida, voces, hablando: [...hablando.keys()], personajes: [...habla].filter(x => x[1]).map(x => x[0]), efectos: Object.keys(buf), anuncia: !!anuncia, ubicados: ubicados.size, salida: cx && {cx, gMaster, gVoz, gAnu, gFx, gMus}}),
  };
})();

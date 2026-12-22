/* Las cámaras de las peleas del simulador (simulador.html): primera persona y aérea, con WebGL y sin librerías.
   D9F.cargar(mapa) -> promesa de la escena: mapas/3d/<mapa>.bin (triángulos) y .webp (texturas y luces), hechos con mapas_3d.py en el PC del server.
   D9F.empieza(e, cam, ancho, alto, t) · sprite/punto/rayo/disco · D9F.fin() -> canvas · D9F.proy(p) · e.seVe(a, b)
   D9F.tira(puntos, ancho, color, alfa): una cinta de luz por varios puntos, sin costuras · D9F.lg(de, a, pega, t, color, semilla): el rayo de la LG
   D9F.aerea(e, cam, ancho, alto, res, caja, jugadores, t) -> canvas: el mapa visto desde arriba, en perspectiva (la cámara la mueve camara() de simulador.html)
   Para jugar.html (el simulador no los usa): cam.fov (grados), cam.cara (no dibuja el revés de las paredes), e.golpe(a, b) -> {t, n} del primer choque,
   D9F.malla(modelo, p, ejes, escala, mano), D9F.marca(p, n, radio, color, alfa) y D9F.suave = false antes de empezar (bordes sin suavizar: más rápido).
   Posiciones en unidades del juego, medidas a los pies del jugador: el cuerpo está CUERPO más arriba y los ojos, OJOS. */
(function () {
  'use strict';
  const CUERPO = 28, OJOS = 50, PASO = 20, CEL = 96;
  const VER3D = 4;      // sube cuando los mapas se hacen de nuevo (4: los 33 limpios, 21-12), para no usar los guardados en el navegador
  const imagen = u => new Promise((si, no) => { const q = new Image(); q.onload = () => si(q); q.onerror = no; q.src = u; }).catch(() => null);
  async function cargar(id) {
    const ver = VER3D;
    const [z, img] = await Promise.all([fetch(`mapas/3d/${id}.bin?v=${ver || 2}`).then(r => { if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }),
      imagen(`mapas/3d/${id}.webp?v=${ver || 1}`)]);
    if (!z || !img) return null;
    const n = new DataView(z).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(z, 4, n))), o = 4 + n, v = z.slice(o, o + d.nv * PASO), ix = new Uint32Array(z.slice(o + d.nv * PASO));
    const car = {}; await Promise.all([...new Set(d.g.map(g => g[5]).filter(Boolean))].map(async k => { car[k] = await imagen(`mapas/3d/${k}.webp?v=1`); }));      // carteles del clan, a su tamaño
    return {d, v, ix, img, car, ...vision(d, new Int16Array(v), ix)};
  }
  // si entre dos puntos hay una pared: los triángulos macizos se reparten en cuadros y se prueban solo los del camino
  function vision(d, V, I) {
    const grid = new Map(), k2 = (x, y) => (x + 4096) * 8192 + y + 4096, C = PASO / 2; let una = false;      // una: solo frena el frente de las caras, que es lo que se ve
    for (const [tipo, , , i0, n, , pasan] of d.g) if (tipo === 0 && !pasan) for (let i = i0; i < i0 + n; i += 3) {
      const a = I[i] * C, b = I[i + 1] * C, c = I[i + 2] * C, f = (m, e) => Math.floor(m(V[a + e], V[b + e], V[c + e]) / CEL);
      for (let x = f(Math.min, 0); x <= f(Math.max, 0); x++) for (let y = f(Math.min, 1); y <= f(Math.max, 1); y++) { const k = k2(x, y), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
    }
    const seVe = (p, q) => {
      const D = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], N = Math.ceil(Math.hypot(D[0], D[1]) / (CEL / 3)) || 1, ya = new Set();
      for (let s = 0; s <= N; s++) {
        const k = k2(Math.floor((p[0] + D[0] * s / N) / CEL), Math.floor((p[1] + D[1] * s / N) / CEL)); if (ya.has(k)) continue; ya.add(k);
        for (const i of grid.get(k) || []) {
          const a = I[i] * C, b = I[i + 1] * C, c = I[i + 2] * C, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
          const hx = D[1] * vz - D[2] * vy, hy = D[2] * vx - D[0] * vz, hz = D[0] * vy - D[1] * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-6 || una && det > 0) continue;
          const sx = p[0] - V[a], sy = p[1] - V[a + 1], sz = p[2] - V[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
          const gx = sy * uz - sz * uy, gy = sz * ux - sx * uz, gz = sx * uy - sy * ux, w = (D[0] * gx + D[1] * gy + D[2] * gz) / det; if (w < 0 || u + w > 1) continue;
          const t = (vx * gx + vy * gy + vz * gz) / det; if (t > .01 && t < .99) return false;
        }
      }
      return true;
    };
    // el primer choque entre dos puntos: {t: 0 a 1, n: hacia dónde mira la pared} o null
    const golpe = (p, q) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], N = Math.ceil(Math.hypot(dx, dy) / (CEL / 3)) || 1; let k0 = null, m = 1.000001, mi = -1;
      for (let s = 0; s <= N; s++) {
        const k = k2(Math.floor((p[0] + dx * s / N) / CEL), Math.floor((p[1] + dy * s / N) / CEL)); if (k === k0) continue; k0 = k;
        const l = grid.get(k); if (!l) continue;
        for (const i of l) {
          const a = I[i] * C, b = I[i + 1] * C, c = I[i + 2] * C, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
          const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-6 || una && det > 0) continue;
          const sx = p[0] - V[a], sy = p[1] - V[a + 1], sz = p[2] - V[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
          const gx = sy * uz - sz * uy, gy = sz * ux - sx * uz, gz = sx * uy - sy * ux, w = (dx * gx + dy * gy + dz * gz) / det; if (w < 0 || u + w > 1) continue;
          const t = (vx * gx + vy * gy + vz * gz) / det; if (t >= 0 && t < m) { m = t; mi = i; }
        }
        if (mi >= 0 && m < s / N) break;                  // lo que sigue queda más lejos
      }
      if (mi < 0) return null;
      const a = I[mi] * C, b = I[mi + 1] * C, c = I[mi + 2] * C, n = cruz([V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]], [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]]);
      const L = (Math.hypot(...n) || 1) * (n[0] * dx + n[1] * dy + n[2] * dz > 0 ? -1 : 1);
      return {t: m, n: [n[0] / L, n[1] / L, n[2] / L]};
    };
    return {seVe, golpe, soloFrente: v => { una = v; }};
  }

  // ---------- WebGL ----------
  const CAB = 'precision highp float;', VER = 'uniform vec3 E,R,U,F;uniform vec4 Q;vec4 ve(vec3 p){vec3 d=p-E;float z=dot(d,F);return vec4(dot(d,R)*Q.x,dot(d,U)*Q.y,z*Q.z+Q.w,z);}';
  const RUIDO = 'float h(vec2 p){p=fract(p*vec2(.1031,.1173));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const SH = {
    mundo: ['attribute vec3 a;attribute vec2 b;attribute vec2 k;attribute vec4 c;varying vec2 u;varying vec2 w;varying vec4 q;varying float l;' + VER + 'void main(){u=b/512.;w=k;q=c;l=distance(a,E);gl_Position=ve(a);}',
      CAB + `varying vec2 u;varying vec2 w;varying vec4 q;varying float l;uniform sampler2D X;uniform sampler2D Y;uniform float M;uniform float T;
      void main(){vec2 p=u;if(M>1.5)p+=vec2(sin(T*.7+u.y*5.),cos(T*.6+u.x*5.))*.05;vec4 c=texture2D(X,p);if(M>.5&&M<1.5&&c.a<.45)discard;
        vec3 b=q.a>.5?texture2D(Y,w).rgb:q.rgb;c.rgb=pow(c.rgb*b*1.35,vec3(.82));gl_FragColor=vec4(mix(c.rgb,vec3(.05,.055,.07),.75*(1.-exp(-l*l/2.2e7))),M>1.5&&M<2.5?.62:1.);}`],
    // vista aérea. N0 y N1: caja de lo que se juega; N1.z baja hasta el jugador más alto. J: jugadores (x, y en puntos, distancia, radio) y K: altura de sus pies; lo que los tapa se abre
    aerea: ['attribute vec3 a;attribute vec2 b;attribute vec2 k;attribute vec4 c;varying vec2 u;varying vec2 w;varying vec4 q;varying vec3 p;varying float l;uniform float O;' + VER + 'void main(){u=b/512.;w=k;q=c;p=a;vec4 g=ve(a);l=g.w;g.y-=O*g.w;gl_Position=g;}',
      '#extension GL_OES_standard_derivatives:enable\n' + CAB + `varying vec2 u;varying vec2 w;varying vec4 q;varying vec3 p;varying float l;uniform sampler2D X;uniform sampler2D Y;uniform float M,T;uniform vec3 N0,N1;uniform vec4 J[10];uniform float K[10];
      void main(){if(any(lessThan(p,N0))||any(greaterThan(p,N1)))discard;
        for(int i=0;i<10;i++)if(J[i].w>0.&&l<J[i].z-20.&&p.z>K[i]+26.){float r=distance(gl_FragCoord.xy,J[i].xy)/J[i].w;if(r<.8||r<1.&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.)discard;}
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec2 t=u;if(M>1.5)t+=vec2(sin(T*.7+u.y*5.),cos(T*.6+u.x*5.))*.05;vec4 c=texture2D(X,t);if(M>.5&&M<1.5&&c.a<.45)discard;
        vec3 b=q.a>.5?texture2D(Y,w).rgb:q.rgb;c.rgb=pow(c.rgb*b*1.5,vec3(.78))*mix(.74,1.06,smoothstep(.2,.85,abs(n.z)));gl_FragColor=vec4(c.rgb,M>1.5&&M<2.5?.62:1.);}`],
    cielo: ['attribute vec2 a;varying vec3 d;uniform vec3 R,U,F;uniform vec4 Q;void main(){d=F+R*a.x/Q.x+U*a.y/Q.y;gl_Position=vec4(a,.99999,1.);}',
      CAB + `varying vec3 d;uniform float T;${RUIDO}void main(){vec3 v=normalize(d);vec2 s=v.xy/(abs(v.z)+.22);s=floor(s*70.)/70.;float n=n2(s*2.2+T*.03)*.6+n2(s*5.-T*.02)*.4;
      vec3 c=mix(vec3(.05,.06,.09),vec3(.2,.21,.27),smoothstep(.35,.9,n))*(.5+.8*clamp(v.z+.3,0.,1.));gl_FragColor=vec4(c,1.);}`],
    figura: ['attribute vec3 a;attribute vec2 b;varying vec2 u;varying float l;' + VER + 'void main(){u=b;l=distance(a,E);gl_Position=ve(a);}',
      CAB + `varying vec2 u;varying float l;uniform sampler2D X;uniform vec2 O;void main(){vec4 c=texture2D(X,u);if(c.a<.5)discard;if(O.x<1.&&mod(floor(gl_FragCoord.x/2.)+floor(gl_FragCoord.y/2.),2.)<1.)discard;
      gl_FragColor=vec4(mix(mix(c.rgb*1.08,vec3(1.),O.y),vec3(.05,.055,.07),.6*(1.-exp(-l*l/2.2e7))),1.);}`],
    luz: ['attribute vec3 a;attribute vec4 b;attribute vec2 d;varying vec4 c;varying vec2 u;' + VER + 'void main(){c=b;u=d;gl_Position=ve(a);}',
      CAB + 'varying vec4 c;varying vec2 u;void main(){float r=length(u);if(r>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-r*r));}']
  };
  let G = null, sinGL = false, ahora = null, pila, suma, figs, solido, mano;
  function iniciar() {
    if (G || sinGL) return G;
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', {antialias: D9F.suave, alpha: false, powerPreference: 'high-performance'});
    if (!g || !g.getExtension('OES_element_index_uint') || !g.getExtension('OES_standard_derivatives') || !window.DecompressionStream) { sinGL = true; return null; }
    const P = {};
    for (const k in SH) {
      const p = g.createProgram(); SH[k].forEach((s, i) => { const o = g.createShader(i ? g.FRAGMENT_SHADER : g.VERTEX_SHADER); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); });
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('fps.js', k, g.getProgramInfoLog(p)); sinGL = true; return null; }
      const u = {}, a = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); }
      for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_ATTRIBUTES); i++) { const n = g.getActiveAttrib(p, i).name; a[n] = g.getAttribLocation(p, n); }
      P[k] = {p, u, a};
    }
    cv.addEventListener('webglcontextlost', () => { G = null; });      // si el navegador la suelta, se arma de nuevo en el próximo cuadro
    return G = {cv, g, P, mapa: g.createBuffer(), indice: g.createBuffer(), de: null, tx: [], pant: g.createBuffer(), din: g.createBuffer(), tex: new Map()};
  }
  const punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mas = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const rgb = {}, color = s => rgb[s] || (rgb[s] = [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255));      // '#rrggbb'
  function empieza(e, cam, ancho, alto, t) {               // cam: {p, giro, sube, rueda}
    if (!iniciar()) return false;
    const cp = Math.cos(cam.sube), F = [Math.cos(cam.giro) * cp, Math.sin(cam.giro) * cp, Math.sin(cam.sube)]; let R = [Math.sin(cam.giro), -Math.cos(cam.giro), 0], U = cruz(R, F);
    if (cam.rueda) { const s = Math.sin(cam.rueda), c = Math.cos(cam.rueda), r = R; R = mas(r.map(v => v * c), U, s); U = mas(U.map(v => v * c), r, -s); }
    const tan = Math.tan((cam.fov || (ancho > alto * 1.3 ? 70 : 82)) * Math.PI / 360), n = 2, f = 12000;
    ahora = {e, cara: !!cam.cara, E: cam.p, R, U, F, ancho, alto, t, Q: [alto / ancho / tan, 1 / tan, (f + n) / (f - n), -2 * f * n / (f - n)]}; pila = []; suma = []; figs = []; solido = []; mano = [];
    return true;
  }
  function proy(p) {                                       // [x, y, distancia] en el lienzo, o null si queda atrás
    const d = mas(p, ahora.E, -1), z = punto3(d, ahora.F); if (z < 4) return null;
    return [(1 + punto3(d, ahora.R) * ahora.Q[0] / z) * ahora.ancho / 2, (1 - punto3(d, ahora.U) * ahora.Q[1] / z) * ahora.alto / 2, z];
  }
  const cuad = (l, P, c, a, uv) => { for (const i of [0, 1, 2, 0, 2, 3]) l.push(...P[i], ...c, a, ...uv[i]); };
  const DISCO = [[-1, -1], [1, -1], [1, 1], [-1, 1]], PLENO = [[0, 0], [0, 0], [0, 0], [0, 0]], HAZ = [[-1, 0], [-1, 0], [1, 0], [1, 0]];
  function punto(p, r, col, a, brilla, duro) { const {R, U} = ahora; cuad(brilla ? suma : pila, DISCO.map(([x, y]) => mas(mas(p, R, x * r), U, y * r)), color(col), a, duro ? PLENO : DISCO); }
  function disco(p, r, col, a) { cuad(pila, DISCO.map(([x, y]) => [p[0] + x * r, p[1] + y * r, p[2]]), color(col), a, DISCO); }
  function rayo(a, b, w, col, al) {
    const s = cruz(mas(b, a, -1), mas(a, ahora.E, -1)), m = Math.hypot(...s); if (m < 1e-6) return;
    const k = w / 2 / m; cuad(suma, [mas(a, s, -k), mas(b, s, -k), mas(b, s, k), mas(a, s, k)], color(col), al, HAZ);
  }
  // una cinta de luz que pasa por varios puntos: cada unión comparte sus bordes, así no quedan costuras ni puntos más brillantes
  function tira(P, w, col, al, K) {                         // K (opcional): cuánto del ancho lleva cada punto
    if (P.length < 2) return;
    const c = color(col), S = P.map((p, i) => { const tg = mas(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1), s = cruz(tg, mas(p, ahora.E, -1)), m = Math.hypot(...s) || 1; return s.map(v => v * w * (K ? K[i] : 1) / 2 / m); });
    for (let i = 0; i + 1 < P.length; i++) cuad(suma, [mas(P[i], S[i], -1), mas(P[i + 1], S[i + 1], -1), mas(P[i + 1], S[i + 1], 1), mas(P[i], S[i], 1)], c, al, HAZ);
  }
  // el rayo de la LG: dos hebras que se enroscan y se mueven parejo en el tiempo (no saltan al azar cada cuadro), núcleo blanco,
  // halo, ramitas que chisporrotean y brillo en el cañón y donde pega. t en segundos; semilla: para que dos rayos no se vean iguales
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function lg(de, a, pega, t, col = '#9fd8ff', semilla = 0) {
    const d = mas(a, de, -1), L = Math.hypot(...d); if (L < 2 || !isFinite(L)) return;
    semilla = typeof semilla === 'string' ? [...semilla].reduce((h, c) => h * 31 + c.charCodeAt(0) >>> 0, 7) % 997 : Number(semilla) || 0;      // el id en línea puede ser texto
    const f = d.map(v => v / L); let x = cruz(f, [0, 0, 1]); if (Math.hypot(...x) < .2) x = cruz(f, [1, 0, 0]);
    const mx = Math.hypot(...x); x = x.map(v => v / mx); const y = cruz(f, x), s = semilla * 7.31;
    const n = Math.max(12, Math.min(56, Math.round(L / 16))), amp = Math.min(9, 3 + L / 70);
    const onda = (u, k) => Math.sin(u * 11.3 + t * 26 + k) * .5 + Math.sin(u * 27.1 - t * 41 + k * 2.3) * .32 + Math.sin(u * 63.7 + t * 73 + k * 4.1) * .18;      // de -1 a 1, suave a lo largo y en el tiempo
    const lejos = q => Math.min(1, Math.max(.22, Math.hypot(...mas(q, ahora.E, -1)) / 130));      // cerca de la cámara (si te pega a ti) se mueve menos: no tapa la vista
    const hebra = (k, a0, gira) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, q = mas(de, d, u), e = Math.min(1, u * 7) * Math.min(1, (1 - u) * 12) * a0 * lejos(q), r = u * L / 38 * gira + t * 9 * gira + k;
      const ox = onda(u, k + s) * e + Math.cos(r) * e * .45, oy = onda(u, k + s + 17) * e + Math.sin(r) * e * .45; P.push(mas(mas(q, x, ox), y, oy)); } return P; };
    const brillo = .86 + .14 * Math.sin(t * 97 + s) * Math.sin(t * 61 + s * 2), A = hebra(0, amp, 1), B = hebra(3.1, amp * .8, -1);
    const cerca = p => Math.min(1, Math.max(.3, Math.hypot(...mas(p, ahora.E, -1)) / 180)), KA = A.map(cerca), KB = B.map(cerca);      // junto a la cámara (tu propia LG) más fino: no tapa la pantalla
    tira(A, 26, col, .13 * brillo, KA);                     // halo
    tira(A, 8, col, .5 * brillo, KA); tira(A, 2.4, '#ffffff', .95, KA);
    tira(B, 4.5, col, .42 * brillo, KB); tira(B, 1.3, '#eaf6ff', .7 * brillo, KB);
    const tic = Math.floor(t * 15) + semilla * 101;          // ramitas: cambian 15 veces por segundo, como chispas
    for (let r = 0; r < 2; r++) {
      if (hash(tic * 3 + r) < .35) continue;
      const i0 = 2 + Math.floor(hash(tic * 5 + r * 13) * (n - 4)), q0 = A[i0]; if (lejos(q0) < .6) continue;      // sin ramitas pegadas a la cámara
      const an = hash(tic * 7 + r) * 6.283, lado = mas(x.map(v => v * Math.cos(an)), y, Math.sin(an)), largo = 10 + hash(tic * 11 + r) * 22, P = [q0];
      for (let j = 1; j <= 3; j++) P.push(mas(mas(mas(q0, lado, largo * j / 3), f, largo * j / 3 * .6), x, (hash(tic * 13 + r * 7 + j) - .5) * 7));
      tira(P, 2.6, col, .55 * brillo); tira(P, .9, '#ffffff', .65);
    }
    const kc = Math.max(.12, Math.min(1, Math.hypot(...mas(de, ahora.E, -1)) / 300)); punto(de, (9 + 4 * brillo) * kc, col, .45, true); punto(de, 4 * kc, '#ffffff', .8, true);      // el cañón (el tuyo, chico)
    const kp = cerca(a);      // donde pega: si te pega a ti, junto a la cámara, más chico
    if (pega) { punto(a, (10 + 4 * brillo) * kp, col, .45, true); punto(a, 4 * kp, '#ffffff', .8, true); }      // chico: que se le vea la cara al que recibe
    else { punto(a, (9 + 3 * brillo) * kp, col, .4, true); punto(a, 3 * kp, '#ffffff', .7, true); }
  }
  // una mancha pegada a una pared o al piso (n: hacia dónde mira)
  function marca(p, n, r, col, a) { const u = Math.abs(n[2]) > .9 ? [1, 0, 0] : cruz(n, [0, 0, 1]), m = Math.hypot(...u) || 1, x = u.map(v => v / m), y = cruz(n, x); cuad(pila, DISCO.map(([i, j]) => mas(mas(p, x, i * r), y, j * r)), color(col), a, DISCO); }
  // modelo de triángulos: m = [x, y, z, normal x, y, z, r, g, b...]; ejes: adónde apuntan su x, su y y su z. enMano: el arma propia, que va encima de todo
  function malla(m, p, [X, Y, Z], k = 1, enMano = false) {
    const l = enMano ? mano : solido;
    for (let i = 0; i < m.length; i += 9) {
      const x = m[i] * k, y = m[i + 1] * k, z = m[i + 2] * k, a = m[i + 3], b = m[i + 4], c = m[i + 5];
      const luz = enMano ? .62 + .5 * Math.max(0, c * .85 - a * .35 - b * .3) + .12 * Math.max(0, -c) : .6 + .5 * Math.max(0, X[2] * a + Y[2] * b + Z[2] * c) + .16 * Math.max(0, X[0] * a + Y[0] * b + Z[0] * c);
      l.push(p[0] + X[0] * x + Y[0] * y + Z[0] * z, p[1] + X[1] * x + Y[1] * y + Z[1] * z, p[2] + X[2] * x + Y[2] * y + Z[2] * z, m[i + 6] * luz, m[i + 7] * luz, m[i + 8] * luz, 1, 0, 0);
    }
  }
  // humo del que fuma (D9P.humos): l, las bocanadas en pixeles del dibujo; pie, sus pies; mira: 1 o -1 si la figura va en espejo
  function humo(l, pie, mira) {
    const {R, F} = ahora, m = Math.hypot(R[0], R[1]) || 1;
    for (const h of l) { const d = (h.x + .5 - 8) * 2.8 * mira; punto([pie[0] + R[0] / m * d - F[0] * 5, pie[1] + R[1] / m * d - F[1] * 5, pie[2] + (20 - h.y) * 2.8], h.r * 5.4 + 1.5, h.c, Math.min(.85, h.a * 1.2)); }
  }
  // figura de cara a la cámara y siempre derecha. im: () => canvas; pie: posición de los pies
  function sprite(clave, im, pie, ancho, alto, o = {}) { figs.push({clave, im, pie, ancho, alto, o}); }
  function subir(e) {                                       // deja el mapa en la tarjeta de video: una textura por cuadro de la imagen y otra con todas las luces
    const {g} = G, {col, filas, lado, g: gr} = e.d, c = document.createElement('canvas'), q = c.getContext('2d', {willReadFrequently: true});
    G.tx.forEach(t => g.deleteTexture(t)); G.tx = [];
    const textura = (rep) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); const m = rep ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, m); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, m); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      if (rep) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); } else g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); G.tx.push(t); };
    c.width = c.height = lado; gr.forEach((_, i) => { q.clearRect(0, 0, lado, lado); q.drawImage(e.img, -(i % col) * lado, -Math.floor(i / col) * lado); const k = e.car[gr[i][5]]; if (k) { c.width = k.width; c.height = k.height; q.drawImage(k, 0, 0); } textura(true); if (k) c.width = c.height = lado; });
    const tope = g.getParameter(g.MAX_TEXTURE_SIZE), k = Math.min(1, tope / Math.max(col * lado, filas * lado)); c.width = col * lado * k; c.height = filas * lado * k; q.drawImage(e.img, 0, 0, c.width, c.height); textura(false);
    g.bindBuffer(g.ARRAY_BUFFER, G.mapa); g.bufferData(g.ARRAY_BUFFER, e.v, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.indice); g.bufferData(g.ELEMENT_ARRAY_BUFFER, e.ix, g.STATIC_DRAW); G.de = e;
  }
  function fin() {
    const {g, P, cv} = G, {e, ancho, alto, t} = ahora;
    if (cv.width !== ancho || cv.height !== alto) { cv.width = ancho; cv.height = alto; }
    g.viewport(0, 0, ancho, alto); g.clear(g.DEPTH_BUFFER_BIT);
    const usa = k => { const {p, u} = P[k]; g.useProgram(p); for (const n of 'ERUF') if (u[n]) g.uniform3fv(u[n], ahora[n]); if (u.Q) g.uniform4fv(u.Q, ahora.Q); if (u.T) g.uniform1f(u.T, t % 1000); return P[k]; };
    const attr = (x, l) => { for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i); const total = l.reduce((s, [, n]) => s + n, 0) * 4; let d = 0; for (const [n, k] of l) { g.enableVertexAttribArray(x.a[n]); g.vertexAttribPointer(x.a[n], k, g.FLOAT, false, total, d); d += k * 4; } };
    g.disable(g.BLEND); g.enable(g.DEPTH_TEST); let x;
    if (G.de !== e) subir(e);
    const mundo = agua => {
      x = usa('mundo'); g.bindBuffer(g.ARRAY_BUFFER, G.mapa); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.indice); for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i);
      for (const [n, k, t, norma, d] of [['a', 3, g.SHORT, false, 0], ['b', 2, g.SHORT, false, 6], ['k', 2, g.UNSIGNED_SHORT, true, 10], ['c', 4, g.UNSIGNED_BYTE, true, 14]]) { g.enableVertexAttribArray(x.a[n]); g.vertexAttribPointer(x.a[n], k, t, norma, PASO, d); }
      g.uniform1i(x.u.X, 0); g.uniform1i(x.u.Y, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, G.tx[e.d.g.length]); g.activeTexture(g.TEXTURE0);
      e.d.g.forEach(([tipo, , , i0, n], i) => { if ((tipo === 2) !== agua) return; if (ahora.cara) { if (tipo === 0) g.enable(g.CULL_FACE); else g.disable(g.CULL_FACE); } g.bindTexture(g.TEXTURE_2D, G.tx[i]); g.uniform1f(x.u.M, tipo); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_INT, i0 * 4); });
    };
    if (ahora.cara) { g.frontFace(g.CW); g.cullFace(g.BACK); }
    mundo(false); g.disable(g.CULL_FACE);
    const macizo = l => { if (!l.length) return; x = usa('luz'); g.bindBuffer(g.ARRAY_BUFFER, G.din); g.bufferData(g.ARRAY_BUFFER, new Float32Array(l), g.STREAM_DRAW); attr(x, [['a', 3], ['b', 4], ['d', 2]]); g.drawArrays(g.TRIANGLES, 0, l.length / 9); };
    macizo(solido);
    if (figs.length) {
      x = usa('figura'); g.bindBuffer(g.ARRAY_BUFFER, G.din); g.activeTexture(g.TEXTURE0); g.uniform1i(x.u.X, 0);
      const m = Math.hypot(ahora.R[0], ahora.R[1]) || 1, R = [ahora.R[0] / m, ahora.R[1] / m, 0];
      for (const f of figs) {
        let tx = G.tex.get(f.clave);
        if (!tx) {
          G.tex.set(f.clave, tx = g.createTexture()); g.bindTexture(g.TEXTURE_2D, tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, f.im());
          for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
        } else g.bindTexture(g.TEXTURE_2D, tx);
        const i = mas(f.pie, R, -f.ancho / 2), d = mas(f.pie, R, f.ancho / 2), u = f.o.espejo ? 1 : 0, s = [0, 0, f.alto];
        const Q = [[i, u, 1], [d, 1 - u, 1], [mas(d, s, 1), 1 - u, 0], [mas(i, s, 1), u, 0]], v = []; for (const k of [0, 1, 2, 0, 2, 3]) v.push(...Q[k][0], Q[k][1], Q[k][2]);
        g.uniform2f(x.u.O, f.o.tenue ? .5 : 1, f.o.blanco || 0); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STREAM_DRAW); attr(x, [['a', 3], ['b', 2]]); g.drawArrays(g.TRIANGLES, 0, 6);
      }
    }
    // el cielo al final y solo donde no hay nada delante: es lo más caro de pintar
    g.depthMask(false); x = usa('cielo'); g.bindBuffer(g.ARRAY_BUFFER, G.pant); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); attr(x, [['a', 2]]); g.drawArrays(g.TRIANGLES, 0, 3);
    g.enable(g.BLEND);
    if (e.d.g.some(q => q[0] === 2)) { g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); mundo(true); g.disable(g.CULL_FACE); }
    x = usa('luz'); g.bindBuffer(g.ARRAY_BUFFER, G.din);
    [[pila, g.ONE_MINUS_SRC_ALPHA], [suma, g.ONE]].forEach(([l, modo]) => { if (!l.length) return; g.blendFunc(g.SRC_ALPHA, modo); g.bufferData(g.ARRAY_BUFFER, new Float32Array(l), g.STREAM_DRAW); attr(x, [['a', 3], ['b', 4], ['d', 2]]); g.drawArrays(g.TRIANGLES, 0, l.length / 9); });
    g.depthMask(true);
    if (mano.length) { g.disable(g.BLEND); g.clear(g.DEPTH_BUFFER_BIT); macizo(mano); }
    return cv;
  }
  // cam: {E, R, U, F, S: puntos por unidad a distancia 1, baja: puntos que el centro está más abajo}; jug: [[posición de los pies]...] · caja: [mínimos, máximos]
  function aerea(e, cam, ancho, alto, res, caja, jug, t) {
    if (!iniciar()) return null;
    const {g, P, cv} = G, w = ancho * res, h = alto * res; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (G.de !== e) subir(e);
    const {p, u, a} = P.aerea, n = 20, f = 14000, J = new Float32Array(40), K = new Float32Array(10);
    jug.slice(0, 10).forEach((q, i) => { const d = mas(mas(q, cam.E, -1), [0, 0, 1], CUERPO), z = Math.max(1, punto3(d, cam.F)); J.set([w / 2 + punto3(d, cam.R) * cam.S / z * res, h / 2 - cam.baja * res + punto3(d, cam.U) * cam.S / z * res, z, 105 * cam.S / z * res], i * 4); K[i] = q[2]; });
    g.viewport(0, 0, w, h); g.depthMask(true); g.clearColor(.043, .052, .075, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(p);
    for (const k of 'ERUF') g.uniform3fv(u[k], cam[k]); g.uniform4f(u.Q, 2 * cam.S / ancho, 2 * cam.S / alto, (f + n) / (f - n), -2 * f * n / (f - n)); g.uniform1f(u.O, 2 * cam.baja / alto);
    g.uniform3fv(u.N0, caja[0]); g.uniform3fv(u.N1, caja[1]); g.uniform4fv(u['J[0]'], J); g.uniform1fv(u['K[0]'], K); g.uniform1f(u.T, t % 1000); g.uniform1i(u.X, 0); g.uniform1i(u.Y, 1);
    g.bindBuffer(g.ARRAY_BUFFER, G.mapa); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.indice); for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i);
    for (const [n, k, tp, norma, d] of [['a', 3, g.SHORT, false, 0], ['b', 2, g.SHORT, false, 6], ['k', 2, g.UNSIGNED_SHORT, true, 10], ['c', 4, g.UNSIGNED_BYTE, true, 14]]) { g.enableVertexAttribArray(a[n]); g.vertexAttribPointer(a[n], k, tp, norma, PASO, d); }
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, G.tx[e.d.g.length]); g.activeTexture(g.TEXTURE0);
    const pasa = agua => e.d.g.forEach(([tipo, , , i0, n], i) => { if ((tipo === 2) !== agua) return; if (tipo === 1) g.disable(g.CULL_FACE); else g.enable(g.CULL_FACE); g.bindTexture(g.TEXTURE_2D, G.tx[i]); g.uniform1f(u.M, tipo); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_INT, i0 * 4); });
    g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.frontFace(g.CW); g.cullFace(g.BACK);      // sin el revés de las caras: los techos y la pared más cercana no tapan
    pasa(false);
    if (e.d.g.some(q => q[0] === 2)) { g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); pasa(true); g.depthMask(true); }
    g.disable(g.CULL_FACE);
    return cv;
  }
  window.D9F = {suave: true, aerea, CUERPO, OJOS, cargar, empieza, sprite, humo, punto, disco, marca, malla, rayo, tira, lg, proy, fin, mas, sirve: () => !!iniciar(), ejes: () => ahora};
})();

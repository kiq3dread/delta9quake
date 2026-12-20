/* Vista en primera persona de las peleas del simulador (simulador.html), con WebGL y sin librerías.
   D9F.cargar(mapa) -> promesa de la escena: mapas/3d/<mapa>.bin (triángulos) y .webp (texturas y luces), hechos con mapas_3d.py en el PC del server.
   D9F.empieza(e, cam, ancho, alto, t) · sprite/punto/rayo/disco · D9F.fin() -> canvas · D9F.proy(p) · e.seVe(a, b)
   Posiciones en unidades del juego, medidas a los pies del jugador: el cuerpo está CUERPO más arriba y los ojos, OJOS. */
(function () {
  'use strict';
  const CUERPO = 28, OJOS = 50, PASO = 20, CEL = 96;
  async function cargar(id) {
    const [z, img] = await Promise.all([fetch(`mapas/3d/${id}.bin?v=1`).then(r => { if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }),
      new Promise((si, no) => { const q = new Image(); q.onload = () => si(q); q.onerror = no; q.src = `mapas/3d/${id}.webp?v=1`; }).catch(() => null)]);
    if (!z || !img) return null;
    const n = new DataView(z).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(z, 4, n))), o = 4 + n, v = z.slice(o, o + d.nv * PASO), ix = new Uint32Array(z.slice(o + d.nv * PASO));
    return {d, v, ix, img, seVe: vision(d, new Int16Array(v), ix)};
  }
  // si entre dos puntos hay una pared: los triángulos macizos se reparten en cuadros y se prueban solo los del camino
  function vision(d, V, I) {
    const grid = new Map(), k2 = (x, y) => (x + 4096) * 8192 + y + 4096, C = PASO / 2;
    for (const [tipo, , , i0, n] of d.g) if (tipo === 0) for (let i = i0; i < i0 + n; i += 3) {
      const a = I[i] * C, b = I[i + 1] * C, c = I[i + 2] * C, f = (m, e) => Math.floor(m(V[a + e], V[b + e], V[c + e]) / CEL);
      for (let x = f(Math.min, 0); x <= f(Math.max, 0); x++) for (let y = f(Math.min, 1); y <= f(Math.max, 1); y++) { const k = k2(x, y), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
    }
    return (p, q) => {
      const D = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], N = Math.ceil(Math.hypot(D[0], D[1]) / (CEL / 3)) || 1, ya = new Set();
      for (let s = 0; s <= N; s++) {
        const k = k2(Math.floor((p[0] + D[0] * s / N) / CEL), Math.floor((p[1] + D[1] * s / N) / CEL)); if (ya.has(k)) continue; ya.add(k);
        for (const i of grid.get(k) || []) {
          const a = I[i] * C, b = I[i + 1] * C, c = I[i + 2] * C, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
          const hx = D[1] * vz - D[2] * vy, hy = D[2] * vx - D[0] * vz, hz = D[0] * vy - D[1] * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-6) continue;
          const sx = p[0] - V[a], sy = p[1] - V[a + 1], sz = p[2] - V[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
          const gx = sy * uz - sz * uy, gy = sz * ux - sx * uz, gz = sx * uy - sy * ux, w = (D[0] * gx + D[1] * gy + D[2] * gz) / det; if (w < 0 || u + w > 1) continue;
          const t = (vx * gx + vy * gy + vz * gz) / det; if (t > .01 && t < .99) return false;
        }
      }
      return true;
    };
  }

  // ---------- WebGL ----------
  const CAB = 'precision highp float;', VER = 'uniform vec3 E,R,U,F;uniform vec4 Q;vec4 ve(vec3 p){vec3 d=p-E;float z=dot(d,F);return vec4(dot(d,R)*Q.x,dot(d,U)*Q.y,z*Q.z+Q.w,z);}';
  const RUIDO = 'float h(vec2 p){p=fract(p*vec2(.1031,.1173));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const SH = {
    mundo: ['attribute vec3 a;attribute vec2 b;attribute vec2 k;attribute vec4 c;varying vec2 u;varying vec2 w;varying vec4 q;varying float l;' + VER + 'void main(){u=b/512.;w=k;q=c;l=distance(a,E);gl_Position=ve(a);}',
      CAB + `varying vec2 u;varying vec2 w;varying vec4 q;varying float l;uniform sampler2D X;uniform sampler2D Y;uniform float M;uniform float T;
      void main(){vec2 p=u;if(M>1.5)p+=vec2(sin(T*.7+u.y*5.),cos(T*.6+u.x*5.))*.05;vec4 c=texture2D(X,p);if(M>.5&&M<1.5&&c.a<.45)discard;
        vec3 b=q.a>.5?texture2D(Y,w).rgb:q.rgb;c.rgb=pow(c.rgb*b*1.35,vec3(.82));gl_FragColor=vec4(mix(c.rgb,vec3(.05,.055,.07),.75*(1.-exp(-l*l/2.2e7))),M>1.5&&M<2.5?.62:1.);}`],
    cielo: ['attribute vec2 a;varying vec3 d;uniform vec3 R,U,F;uniform vec4 Q;void main(){d=F+R*a.x/Q.x+U*a.y/Q.y;gl_Position=vec4(a,0.,1.);}',
      CAB + `varying vec3 d;uniform float T;${RUIDO}void main(){vec3 v=normalize(d);vec2 s=v.xy/(abs(v.z)+.22);s=floor(s*70.)/70.;float n=n2(s*2.2+T*.03)*.6+n2(s*5.-T*.02)*.4;
      vec3 c=mix(vec3(.05,.06,.09),vec3(.2,.21,.27),smoothstep(.35,.9,n))*(.5+.8*clamp(v.z+.3,0.,1.));gl_FragColor=vec4(c,1.);}`],
    figura: ['attribute vec3 a;attribute vec2 b;varying vec2 u;varying float l;' + VER + 'void main(){u=b;l=distance(a,E);gl_Position=ve(a);}',
      CAB + `varying vec2 u;varying float l;uniform sampler2D X;uniform vec2 O;void main(){vec4 c=texture2D(X,u);if(c.a<.5)discard;if(O.x<1.&&mod(floor(gl_FragCoord.x/2.)+floor(gl_FragCoord.y/2.),2.)<1.)discard;
      gl_FragColor=vec4(mix(mix(c.rgb*1.08,vec3(1.),O.y),vec3(.05,.055,.07),.6*(1.-exp(-l*l/2.2e7))),1.);}`],
    luz: ['attribute vec3 a;attribute vec4 b;attribute vec2 d;varying vec4 c;varying vec2 u;' + VER + 'void main(){c=b;u=d;gl_Position=ve(a);}',
      CAB + 'varying vec4 c;varying vec2 u;void main(){float r=length(u);if(r>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-r*r));}']
  };
  let G = null, sinGL = false, ahora = null, pila, suma, figs;
  function iniciar() {
    if (G || sinGL) return G;
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', {antialias: true, alpha: false});
    if (!g || !g.getExtension('OES_element_index_uint') || !window.DecompressionStream) { sinGL = true; return null; }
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
    const tan = Math.tan((ancho > alto * 1.3 ? 70 : 82) * Math.PI / 360), n = 2, f = 12000;
    ahora = {e, E: cam.p, R, U, F, ancho, alto, t, Q: [alto / ancho / tan, 1 / tan, (f + n) / (f - n), -2 * f * n / (f - n)]}; pila = []; suma = []; figs = [];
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
  // figura de cara a la cámara y siempre derecha. im: () => canvas; pie: posición de los pies
  function sprite(clave, im, pie, ancho, alto, o = {}) { figs.push({clave, im, pie, ancho, alto, o}); }
  function subir(e) {                                       // deja el mapa en la tarjeta de video: una textura por cuadro de la imagen y otra con todas las luces
    const {g} = G, {col, filas, lado, g: gr} = e.d, c = document.createElement('canvas'), q = c.getContext('2d', {willReadFrequently: true});
    G.tx.forEach(t => g.deleteTexture(t)); G.tx = [];
    const textura = (rep) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); const m = rep ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, m); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, m); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      if (rep) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); } else g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); G.tx.push(t); };
    c.width = c.height = lado; gr.forEach((_, i) => { q.clearRect(0, 0, lado, lado); q.drawImage(e.img, -(i % col) * lado, -Math.floor(i / col) * lado); textura(true); });
    const tope = g.getParameter(g.MAX_TEXTURE_SIZE), k = Math.min(1, tope / Math.max(col * lado, filas * lado)); c.width = col * lado * k; c.height = filas * lado * k; q.drawImage(e.img, 0, 0, c.width, c.height); textura(false);
    g.bindBuffer(g.ARRAY_BUFFER, G.mapa); g.bufferData(g.ARRAY_BUFFER, e.v, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.indice); g.bufferData(g.ELEMENT_ARRAY_BUFFER, e.ix, g.STATIC_DRAW); G.de = e;
  }
  function fin() {
    const {g, P, cv} = G, {e, ancho, alto, t} = ahora;
    if (cv.width !== ancho || cv.height !== alto) { cv.width = ancho; cv.height = alto; }
    g.viewport(0, 0, ancho, alto); g.clear(g.DEPTH_BUFFER_BIT);
    const usa = k => { const {p, u} = P[k]; g.useProgram(p); for (const n of 'ERUF') if (u[n]) g.uniform3fv(u[n], ahora[n]); if (u.Q) g.uniform4fv(u.Q, ahora.Q); if (u.T) g.uniform1f(u.T, t % 1000); return P[k]; };
    const attr = (x, l) => { for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i); const total = l.reduce((s, [, n]) => s + n, 0) * 4; let d = 0; for (const [n, k] of l) { g.enableVertexAttribArray(x.a[n]); g.vertexAttribPointer(x.a[n], k, g.FLOAT, false, total, d); d += k * 4; } };
    g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
    let x = usa('cielo'); g.bindBuffer(g.ARRAY_BUFFER, G.pant); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); attr(x, [['a', 2]]); g.drawArrays(g.TRIANGLES, 0, 3);
    g.enable(g.DEPTH_TEST);
    if (G.de !== e) subir(e);
    const mundo = agua => {
      x = usa('mundo'); g.bindBuffer(g.ARRAY_BUFFER, G.mapa); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.indice); for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i);
      for (const [n, k, t, norma, d] of [['a', 3, g.SHORT, false, 0], ['b', 2, g.SHORT, false, 6], ['k', 2, g.UNSIGNED_SHORT, true, 10], ['c', 4, g.UNSIGNED_BYTE, true, 14]]) { g.enableVertexAttribArray(x.a[n]); g.vertexAttribPointer(x.a[n], k, t, norma, PASO, d); }
      g.uniform1i(x.u.X, 0); g.uniform1i(x.u.Y, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, G.tx[e.d.g.length]); g.activeTexture(g.TEXTURE0);
      e.d.g.forEach(([tipo, , , i0, n], i) => { if ((tipo === 2) !== agua) return; g.bindTexture(g.TEXTURE_2D, G.tx[i]); g.uniform1f(x.u.M, tipo); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_INT, i0 * 4); });
    };
    mundo(false);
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
    g.enable(g.BLEND); g.depthMask(false);
    if (e.d.g.some(q => q[0] === 2)) { g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); mundo(true); }
    x = usa('luz'); g.bindBuffer(g.ARRAY_BUFFER, G.din);
    [[pila, g.ONE_MINUS_SRC_ALPHA], [suma, g.ONE]].forEach(([l, modo]) => { if (!l.length) return; g.blendFunc(g.SRC_ALPHA, modo); g.bufferData(g.ARRAY_BUFFER, new Float32Array(l), g.STREAM_DRAW); attr(x, [['a', 3], ['b', 4], ['d', 2]]); g.drawArrays(g.TRIANGLES, 0, l.length / 9); });
    g.depthMask(true);
    return cv;
  }
  window.D9F = {CUERPO, OJOS, cargar, empieza, sprite, punto, disco, rayo, proy, fin, mas, sirve: () => !!iniciar(), ejes: () => ahora};
})();

/* Buscador de jugadores con avatar de Steam, nivel de skill y ELO. Lo usan simulador.html (Armar pelea) y jugar.html (elegir rival). Necesita nivel.js.
   D9B.buscar(lista, texto, tipos) -> [{p, de, a}] de mejor a peor; cada p: {id, nombre, n: partidas, tipo, elo}
   D9B.preparar(stats) · D9B.foto(id, nombre) -> html · D9B.fila(x, tipos, nota) -> html · D9B.combo(input, {lista, tipos, actual, elegir, retrato}) */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])), clave = s => String(s || '').replace(/\^[0-9]/g, '').trim().toLowerCase();
  // compara sin tildes, símbolos ni números usados como letras (k1llgrave = killgrave, «MgL»FiL0ﾒ = mglfilo)
  const IGUAL = {0: 'o', 1: 'i', l: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', '$': 's', '¥': 'y', '乂': 'x'};
  function plano(txt) {                           // t: texto simplificado · de[k]: de qué letra del original salió t[k] · ini: dónde parten las palabras
    let t = ''; const de = [], ini = new Set([0]), letras = [...txt];
    letras.forEach((c, i) => {
      const s = [...c.normalize('NFKD').toLowerCase()].map(x => IGUAL[x] || x).join('').replace(/[^\p{L}\p{N}]/gu, '');
      if (!s) { ini.add(t.length); return; }
      if (/\p{Lu}/u.test(c) && i && /\p{Ll}/u.test(letras[i - 1])) ini.add(t.length);
      for (const x of s) { t += x; de.push(i); }
    });
    return {t, de, ini, letras};
  }
  function casi(a, b) {                           // ¿son iguales con una sola letra de más, de menos, cambiada o dos invertidas?
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  function buscar(lista, txt, tipos) {            // de–a: lo que calza, para destacarlo
    const q = plano(txt).t, porUso = (a, b) => b.p.n - a.p.n;
    if (!q) return txt.trim() ? [] : lista.map(p => ({p})).sort(porUso);
    const out = [];
    for (const p of lista) {
      const P = p.plano || (p.plano = plano(p.nombre)), k = P.t.indexOf(q), t = tipos[p.tipo];
      let nivel, pos = k;
      if (k === 0) nivel = 0;
      else if (k > 0) { const w = [...P.ini].find(x => x && P.t.startsWith(q, x)); nivel = w ? 1 : 2; if (w) pos = w; }
      else if (q.length >= 4 && [q.length - 1, q.length, q.length + 1].some(n => casi(q, P.t.slice(0, n)))) nivel = 3;
      else if (t && q.length >= 3 && plano(t.name).t.startsWith(q)) nivel = 4;
      else continue;
      out.push({p, nivel, de: pos >= 0 ? P.de[pos] : -1, a: pos >= 0 ? P.de[pos + q.length - 1] : -1});
    }
    return out.sort((a, b) => a.nivel - b.nivel || porUso(a, b));
  }
  // avatares de Steam: los de stats.json y, para los miembros que falten, los de /api/steam/avatars
  const F = {}, esUrl = u => /^https:\/\//.test(u || ''); let EXTRA = {};
  const url = (id, nombre) => EXTRA[clave(nombre)] || F[id] || null;
  const img = u => `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`;
  const foto = (id, nombre) => { const u = url(id, nombre); return `<span class="d9f" data-f="${esc(clave(nombre))}">${esc((String(nombre).match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase())}${u ? img(u) : ''}</span>`; };
  function preparar(d) {
    (d.players || []).forEach(p => { if (esUrl(p.avatar)) F[p.id] = p.avatar; });
    return fetch('/api/steam/avatars').then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.avatars) return; for (const k in j.avatars) if (esUrl(j.avatars[k])) EXTRA[k] = j.avatars[k];
      document.querySelectorAll('.d9f[data-f]').forEach(e => { const u = EXTRA[e.dataset.f]; if (u && !e.querySelector('img')) e.insertAdjacentHTML('beforeend', img(u)); });
    }).catch(() => {});
  }
  function fila(x, tipos, nota) {                 // avatar · nombre · nivel, ELO y tipo
    const c = [...x.p.nombre], t = tipos[x.p.tipo], d = D9NV.de(x.p.id);
    const nom = x.de >= 0 ? esc(c.slice(0, x.de).join('')) + '<mark>' + esc(c.slice(x.de, x.a + 1).join('')) + '</mark>' + esc(c.slice(x.a + 1).join('')) : esc(x.p.nombre);
    return `${foto(x.p.id, x.p.nombre)}<div class="d9q"><span class="d9n">${nom}</span><small>${nota ? esc(nota) : `${D9NV.placa(d)}<span class="d9e">ELO <b>${x.p.elo ?? '—'}</b></span>${t ? `<span class="d9tp" style="color:${t.color}">${esc(t.name)}</span>` : ''}`}</small></div><canvas width="18" height="22"></canvas>`;
  }
  const css = document.createElement('style');      // nombres propios: .d9t es de torre.css y .d9l de mapas_lista.js
  css.textContent = `.d9f{position:relative;flex:none;display:inline-grid;place-items:center;width:38px;height:38px;border-radius:7px;overflow:hidden;background:#1b2838;color:#8b93a0;font:800 1rem/1 system-ui,sans-serif;box-shadow:0 0 0 1px rgba(255,255,255,.14)}.d9f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.d9q{min-width:0}.d9q small{display:flex;flex-wrap:wrap;align-items:center;gap:.1rem .6rem;margin-top:.12rem}.d9n{display:block}.d9e b{color:#fff}
.nv{display:inline-flex;align-items:center;gap:.35em;white-space:nowrap}.nv b{min-width:2.9em;padding:.2em .7em;text-align:center;font:800 1em/1.2 monospace;color:#0b0c0f;background:linear-gradient(180deg,var(--c),var(--c2));clip-path:polygon(16% 0,84% 0,100% 50%,84% 100%,16% 100%,0 50%)}.nv i{font-style:normal;font-weight:700;color:var(--c,#9aa2ad)}.nv.prov b{opacity:.6}
.d9c{position:relative}.d9c>input{width:100%;padding:.65rem 2.2rem .65rem .7rem;border-radius:8px;border:1px solid #2c3240;background:#0c0f15;color:inherit;font-family:inherit;font-size:16px;font-weight:600;line-height:1.3}.d9c>input:focus{outline:2px solid #ffb020;outline-offset:0}.d9c>svg{position:absolute;right:.7rem;top:50%;width:17px;height:17px;margin-top:-8px;color:#8b93a0;pointer-events:none}
.d9bl{position:absolute;z-index:20;left:0;right:0;top:calc(100% + 4px);margin:0;padding:.3rem;list-style:none;max-height:min(21rem,55vh);overflow-y:auto;overscroll-behavior:contain;background:#12151a;border:1px solid #333b4d;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.65)}.d9bl[hidden]{display:none}
.d9bl li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.65rem;align-items:center;padding:.4rem .5rem;border-radius:7px;cursor:pointer}.d9bl li.on{background:#242a33}.d9bl li.nada{display:block;color:#9aa2ad;cursor:default}.d9bl .d9n{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d9bl mark{background:none;color:#ffb020}.d9bl small{font-size:.8rem;color:#9aa2ad}.d9bl canvas{width:27px;height:33px;image-rendering:pixelated}`;
  document.head.prepend(css);
  // tocar un nombre ya marcado lo desmarca después del clic, y lo que se escribe quedaba pegado a él: se marca de nuevo
  function marcaTodo(inp) { const n = inp.selectionEnd - inp.selectionStart; if (!n || n === inp.value.length) setTimeout(() => { if (document.activeElement === inp) inp.select(); }); }
  function combo(inp, o) {                        // caja de texto con sugerencias. actual(): id elegido · elegir(p) · retrato(canvas, p)
    const ul = document.createElement('ul'); ul.className = 'd9bl'; ul.id = inp.id + '-l'; ul.hidden = true; ul.setAttribute('role', 'listbox'); ul.setAttribute('aria-label', 'Jugadores'); inp.after(ul);
    for (const [k, v] of Object.entries({role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': ul.id, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done'})) inp.setAttribute(k, v);
    let res = null, on = -1, limpio = true;      // limpio: todavía no se escribe nada
    const puesto = () => { const p = o.lista().find(x => x.id === o.actual()); inp.value = p ? p.nombre : ''; };
    const marca = k => { const l = ul.children; if (l[on]) { l[on].classList.remove('on'); l[on].setAttribute('aria-selected', 'false'); } on = k; const e = l[k]; if (!e || !res.length) return inp.removeAttribute('aria-activedescendant');
      e.classList.add('on'); e.setAttribute('aria-selected', 'true'); inp.setAttribute('aria-activedescendant', e.id);
      if (e.offsetTop < ul.scrollTop) ul.scrollTop = e.offsetTop - 4; else if (e.offsetTop + e.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = e.offsetTop + e.offsetHeight - ul.clientHeight + 4; };
    const abrir = txt => {
      const T = o.tipos(); res = buscar(o.lista(), txt, T); on = -1;
      ul.innerHTML = res.length ? res.map((x, k) => `<li role="option" id="${ul.id}-${k}" data-k="${k}" aria-selected="false">${fila(x, T)}</li>`).join('') : '<li class="nada">Nadie con ese nombre. Aparecen quienes tienen 3 o más partidas de CA.</li>';
      ul.querySelectorAll('canvas').forEach((c, k) => o.retrato(c, res[k].p)); ul.hidden = false; ul.scrollTop = 0; inp.setAttribute('aria-expanded', 'true');
      marca(txt ? 0 : Math.max(0, res.findIndex(x => x.p.id === o.actual())));
    };
    const cerrar = () => { if (!res) return; res = null; ul.hidden = true; ul.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); puesto(); };      // sin elegir: vuelve el nombre que estaba
    const elige = k => { const x = res && res[k]; if (!x) return; o.elegir(x.p); cerrar(); inp.blur(); };
    inp.addEventListener('focus', () => { limpio = true; inp.select(); abrir(''); if (matchMedia('(pointer: coarse)').matches) setTimeout(() => { const y = inp.getBoundingClientRect().top; if (res && y > 120) scrollBy({top: y - 70, behavior: 'smooth'}); }, 350); });      // en celular sube, para que el teclado no tape la lista
    inp.addEventListener('click', () => { if (!res) { limpio = true; abrir(''); } if (limpio) marcaTodo(inp); });
    inp.addEventListener('blur', cerrar); inp.addEventListener('input', () => { limpio = false; abrir(inp.value); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!res) return abrir(''); const n = res.length; if (n) marca((on + (e.key === 'ArrowDown' ? 1 : -1) + n) % n); }
      else if (e.key === 'Enter' && res) { e.preventDefault(); elige(on); } else if (e.key === 'Escape' && res) { e.preventDefault(); cerrar(); inp.select(); }
    });
    ul.addEventListener('mousedown', e => e.preventDefault());      // que tocar la lista no le quite el foco
    ul.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) elige(+li.dataset.k); });
    puesto(); return {puesto, cerrar};
  }
  window.D9B = {buscar, preparar, foto, url, fila, combo, marcaTodo};
})();

/* Elegir mapa, igual en todos los modos del simulador: simulador.html (Armar pelea) y el juego de «Jugar online» (api/_beta/jugar.html).
   En PC: cuadrícula con la foto de cada mapa y un buscador. En celular: solo la lista, con las letras al costado para saltar.
   D9L.elegir({mapas: [{id, nombre}], actual, elige(id)}) · D9L.foto(img, id): la miniatura (mapas/mini/<id>.webp, o la grande si falta).
   El juego va en un marco: llama al D9L de la página de afuera, para que la ventana use toda la pantalla. */
(function () {
  'use strict';
  const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  const foto = (i, id) => { i.onerror = () => { i.onerror = null; i.src = `/mapas/${id}.webp?v=1`; }; i.src = `/mapas/mini/${id}.webp?v=1`; };
  const CSS = `
.d9l{width:min(1180px,calc(100vw - 1.2rem));max-width:none;height:min(860px,calc(100dvh - 1.2rem));max-height:none;margin:auto;padding:0;border:1px solid var(--line2,#2c3240);border-radius:14px;background:rgba(20,23,28,.66);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:var(--fg,#ecebe7);overflow:hidden;font-family:Inter,system-ui,sans-serif}
.d9l[open]{display:flex;flex-direction:column;position:fixed;inset:0}.d9l::backdrop{background:rgba(0,0,0,.5)}
.d9l header{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;padding:.8rem 1rem;border-bottom:1px solid var(--line2,#2c3240)}.d9l h2{margin:0;font-size:1.05rem}
.d9l header input{flex:1 1 200px;min-width:0;padding:.6rem .8rem;background:rgba(16,18,23,.62);color:inherit;border:1px solid var(--line2,#2c3240);border-radius:8px;font:500 16px Inter,sans-serif}.d9l header input:focus-visible{outline:2px solid var(--gold,#ffb020);outline-offset:1px}
.d9l header button{width:44px;height:44px;border:1px solid var(--line2,#2c3240);border-radius:8px;background:none;color:inherit;font-size:1.3rem;cursor:pointer}
.d9l-c{flex:1;min-height:0;display:flex}
.d9l-l{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.7rem;padding:1rem;align-content:start}
.d9l-l button{min-width:0;display:flex;flex-direction:column;gap:.4rem;padding:.5rem;background:rgba(16,18,23,.62);color:inherit;border:1px solid var(--line2,#2c3240);border-radius:10px;cursor:pointer;text-align:left;transition:border-color .15s,transform .15s}
.d9l-l button:hover,.d9l-l button:focus-visible{border-color:var(--gold,#ffb020);transform:translateY(-2px);outline:0}.d9l-l button.on{border-color:var(--gold,#ffb020);box-shadow:0 0 0 1px var(--gold,#ffb020)}
.d9l-l img{width:100%;height:auto;aspect-ratio:3/2;object-fit:contain}.d9l-l b{overflow-wrap:anywhere;font:700 .88rem "Chakra Petch",sans-serif;letter-spacing:.04em;color:#ffd27a}.d9l-l small{font:500 .68rem ui-monospace,monospace;color:var(--muted,#8b93a3)}
.d9l-l p{grid-column:1/-1;color:var(--muted,#8b93a3);margin:0}.d9l-l h3{display:none}.d9l-a{display:none}
@media(prefers-reduced-motion:reduce){.d9l-l button{transition:none;transform:none!important}}
/* celular: solo la lista, agrupada por letra, y las letras al costado */
@media(max-width:760px){
.d9l{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:100%;max-height:100%;border:0;border-radius:0}.d9l header{padding:.6rem .8rem}.d9l h2{flex:1}.d9l header input{display:none}
.d9l-l{display:block;padding:0 0 1rem}.d9l-l img{display:none}.d9l-l h3{display:block;position:sticky;top:0;margin:0;padding:.35rem 1rem;background:rgba(20,23,28,.94);color:var(--gold,#ffb020);font:700 .8rem "Chakra Petch",sans-serif;z-index:1}
.d9l-l button{width:100%;flex-direction:row;align-items:baseline;justify-content:space-between;gap:.6rem;padding:.85rem 1rem;border:0;border-bottom:1px solid rgba(255,255,255,.07);border-radius:0;background:none;transform:none!important}
.d9l-l button.on{box-shadow:inset 3px 0 0 var(--gold,#ffb020);background:rgba(255,176,32,.12)}.d9l-l b{font-size:1rem}
.d9l-a{display:flex;flex-direction:column;justify-content:center;gap:0;padding:.3rem .15rem;border-left:1px solid rgba(255,255,255,.07);touch-action:none;user-select:none;-webkit-user-select:none}
.d9l-a span{flex:0 1 26px;min-height:16px;width:30px;display:grid;place-items:center;color:var(--gold,#ffb020);font:700 .78rem "Chakra Petch",sans-serif}
}`;
  function elegir({mapas, actual, elige}) {
    const doc = document; let d = doc.getElementById('d9l');
    if (!doc.getElementById('d9l-css')) { const s = doc.createElement('style'); s.id = 'd9l-css'; s.textContent = CSS; doc.head.append(s); }
    if (!d) {
      d = doc.createElement('dialog'); d.id = 'd9l'; d.className = 'd9l'; d.setAttribute('aria-labelledby', 'd9l-t');
      d.innerHTML = '<header><h2 id="d9l-t">Elige el mapa</h2><input type="search" placeholder="Buscar mapa…" aria-label="Buscar mapa" autocomplete="off"><button type="button" aria-label="Cerrar">×</button></header><div class="d9l-c"><div class="d9l-l"></div><nav class="d9l-a" aria-label="Ir a la letra"></nav></div>';
      const l = d.querySelector('.d9l-l'), q = d.querySelector('input'), a = d.querySelector('.d9l-a');
      q.oninput = () => { const t = sinTildes(q.value.trim()); let n = 0; l.querySelectorAll('button').forEach(b => { b.hidden = !b.dataset.q.includes(t); b.style.display = b.hidden ? 'none' : ''; n += !b.hidden; }); l.querySelectorAll('h3').forEach(h => { h.hidden = !!t; }); l.querySelector('p').hidden = n > 0; };
      q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const b = l.querySelector('button:not([hidden])'); if (b) b.click(); } };
      l.onclick = e => { const b = e.target.closest('button'); if (b) { d.close(); if (d._elige) d._elige(b.dataset.m); } };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('header button')) d.close(); });
      // letras: tocar o deslizar el dedo salta a la primera de esa letra (la letra queda pegada arriba: se mide con su primer mapa)
      const ir = e => { const p = e.touches ? e.touches[0] : e, s = doc.elementFromPoint(p.clientX, p.clientY); if (s && s.parentNode === a) { const h = l.querySelector(`h3[data-l="${s.dataset.l}"]`); const b = h && h.nextElementSibling; if (b) l.scrollTop += b.getBoundingClientRect().top - l.getBoundingClientRect().top - h.offsetHeight; } };
      a.addEventListener('pointerdown', e => { try { a.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } ir(e); }); a.addEventListener('pointermove', e => { if (e.buttons) ir(e); });
      doc.body.append(d);
    }
    d._elige = elige;
    const l = d.querySelector('.d9l-l'), a = d.querySelector('.d9l-a'), orden = mapas.slice().sort((x, y) => x.nombre.localeCompare(y.nombre, 'es', {numeric: true}));
    const letra = m => { const c = sinTildes(m.nombre).charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
    let antes = '', html = ''; const letras = [];
    for (const m of orden) {
      const L = letra(m); if (L !== antes) { html += `<h3 data-l="${L}">${L}</h3>`; letras.push(L); antes = L; }
      html += `<button type="button" data-m="${esc(m.id)}" data-q="${esc(sinTildes(m.nombre + ' ' + m.id))}"${m.id === actual ? ' class="on" aria-current="true"' : ''}><img width="300" height="200" loading="lazy" alt=""><b>${esc(m.nombre)}</b><small>${esc(m.id)}</small></button>`;
    }
    l.innerHTML = html + '<p hidden>Ningún mapa se llama así.</p>';
    a.innerHTML = letras.map(L => `<span data-l="${L}">${L}</span>`).join('');
    const movil = (doc.defaultView || window).matchMedia('(max-width:760px)').matches;
    if (!movil) l.querySelectorAll('button img').forEach(i => foto(i, i.parentNode.dataset.m));
    const q = d.querySelector('input'); q.value = ''; q.oninput();
    d.showModal(); d.scrollTop = 0; l.scrollTop = 0; const on = l.querySelector('.on');      // solo se mueve la lista (scrollIntoView también corría la ventana y tapaba el título)
    if (on) l.scrollTop = on.getBoundingClientRect().top - l.getBoundingClientRect().top - (l.clientHeight - on.offsetHeight) / 2;
    if (!movil && (doc.defaultView || window).matchMedia('(hover:hover)').matches) q.focus();
  }
  // dentro del marco del Simulador se abre en la página de afuera (misma dirección), para que tome toda la pantalla
  const afuera = () => { try { if (window.parent !== window && window.parent.D9L && window.parent.D9L !== D9L) return window.parent.D9L; } catch (e) { /* otro sitio */ } return null; };
  const D9L = {elegir: o => { const p = !o.aqui && afuera(); return p ? p.elegir(o) : elegir(o); }, foto};      // aqui: en este documento (el juego en pantalla completa)
  window.D9L = D9L;
})();

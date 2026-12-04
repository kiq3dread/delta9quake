# delta9quake.com · Clan THC Δ9

Sitio del clan **THC Δ9** (Delta 9 Tetrahidrocannabinol) de Quake Live: portada, estado en vivo de los servidores, estadísticas propias de las partidas y Bot Training.

Se publica en **Vercel** desde la rama `main`: cada push queda en línea en 1–2 minutos. No hay build: son páginas HTML estáticas con su CSS y JS adentro.

## Páginas y archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Portada: barra en vivo, cabecera, tarjetas, servidores en vivo, el clan (botón Historia), Quake Club / ioquakelive y cierre con la molécula. |
| `stats.html` | Estadísticas por modo (CA, CTF, Duel, RA3): Resumen, Ranking, Partidas, Armas, Miembros y el perfil de cada jugador (`#p-<id>`). |
| `bot.html` | Bot Training: partidas contra el bot Delta 9. |
| `stats.json` | Todos los datos de estadísticas. Lo sube solo el PC del clan (commits "Estadisticas Delta 9 (automatico)"). Formato en **`DATOS.md`**. |
| `live.js` | Estado en vivo de la portada (tarjetas de servidores y barra). |
| `livebar.js` | La misma barra en vivo para `stats.html` y `bot.html` (se inserta sola). |
| `menu.js` | Menú desplegable en celular para todas las páginas (botón ☰, hasta 860 px). |
| `discord.js` | Pestañas fijas de Discord y Reclutamiento (borde derecho) en todas las páginas. |
| `stats.js`, `styles.css` | Versión anterior de estadísticas: hoy ninguna página los carga (se pueden borrar si nadie los necesita). |
| `api/servers.js` | Función de Vercel que consulta los servidores de juego (`/api/servers`). |
| `img/` | Arte, emblemas, íconos de armas (`arma_*.png`) y medallas (`medalla_*.png`). |

## Avisos para colaboradores

- **Antes de subir, trae lo último** (`git pull --rebase`). El PC del clan sube `stats.json` varias veces al día y hay varias personas (y sesiones de Claude) editando: si no, el push se rechaza o se pisan cambios.
- **No editar `stats.json` a mano** salvo pruebas: lo regenera el PC del clan. El formato y los campos están en `DATOS.md`.
- **Repo público:** nunca subir Steam ID, IP de jugadores, datos del anticheat ni claves.
- **Letras:** Chakra Petch (títulos, menú), Inter (textos) y JetBrains Mono (números). Se probó una tipografía retro en todo el sitio y se descartó porque deformaba la página; mantener estas tres.
- **Fondo de la portada:** gris oscuro liso (`--bg: #1b1d21`); la cabecera y la lava se difuminan hacia ese gris. Estadísticas y Bot Training usan su fondo de Quake III Arena.
- **Celular:** probar siempre en 360–390 px de ancho; nada debe desbordar horizontalmente.
- Revisa `CAMBIOS.md` para ver qué cambió últimamente y por qué.

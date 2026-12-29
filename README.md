# delta9quake.com · Clan THC Δ9

Sitio del clan **THC Δ9** (Delta 9 Tetrahidrocannabinol) de Quake Live: portada, estado en vivo de los servidores, estadísticas propias de las partidas y Bot Training.

Se publica en **Vercel** desde la rama `main`: cada push queda en línea en 1–2 minutos. No hay build: son páginas HTML estáticas con su CSS y JS adentro.

## Páginas y archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Portada: barra en vivo, cabecera, tarjetas, servidores en vivo, el clan (botón Historia), Quake Club / ioquakelive y cierre con la molécula. |
| `stats.html` | Estadísticas por modo (CA, CTF, Duel, RA3): Resumen, Ranking, Partidas, Armas, Miembros y el perfil de cada jugador (`#p-<id>`). |
| `bot.html` | Bot Training: partidas contra el bot Delta 9. |
| `coach.html`, `coach.js` | Coach: revisa una partida grabada como un técnico (lo bueno y lo malo de cada round, dibujado sobre la grabación, dúos y plan). Solo lo ven los miembros, con su sesión de Steam. `coach.js` hace los cálculos y no dibuja; las reglas y los promedios del server están en su comienzo. |
| `stats.json` | Todos los datos de estadísticas. Lo sube solo el PC del clan (commits "Estadisticas Delta 9 (automatico)"). Formato en **`DATOS.md`**. |
| `medidas.css` | Medidas comunes de las cuatro páginas: ancho del contenido, tamaño de los títulos, esquinas y separaciones. Se carga al final del `<head>` y manda sobre los estilos de cada página. |
| `live.js` | Estado en vivo de la portada (tarjetas de servidores y barra). |
| `livebar.js` | La misma barra en vivo para `stats.html`, `bot.html` y `simulador.html` (se inserta sola). |
| **Simulador y Jugar online** | `simulador.html`, el juego (`jugar.html`), `fps.js`, `pisos.js`, `escena.js`, `sonido.js`, `mapas.js`, `mapas_lista.js`, `buscador.js`, `fisica.js`, `choque.js`, `online.js` y `fiesta.js` **no están en este repo**: viven y se editan en `ultimo-round`, carpeta `simulador/`. Aquí se ven en las mismas direcciones de siempre (`rewrites` en `vercel.json`, y `api/jugar.js` para el juego). |
| `sonido.js` | Música y efectos del simulador, generados por código al estilo de 8 bits (sin archivos de audio): una canción propia por mapa, los sonidos de las armas y, al estilo de Quake, el tic al pegar («hit»), la campana de la kill («kill») y el eco de arena del anunciador. Las melodías están en `CANCIONES`. |
| `mapas_lista.js` | Ventana para elegir mapa, igual en Armar pelea y en «Jugar online»: en PC cuadrícula con la foto de cada mapa y buscador; en celular solo la lista, con las letras al costado. |
| `revisa_bordes.js` | Herramienta (ninguna página la carga): revisa en los mapas 3D que no haya bordes invisibles que atrapen al jugador. Cómo usarla, en su primer comentario. |
| `buscador.js` | Buscador de jugadores con avatar de Steam, nivel de skill y ELO, común al simulador (Armar pelea) y al juego de la pestaña «Jugar online» (rival). Necesita `nivel.js`. |
| `voces/` | `locutor.d9v` es el anunciador clásico y `vikingo.d9v` el vikingo gótico, que se elige en el sonido (35 frases cada uno, orden en `LOCUTOR`; los dos en `VOZ_ANU`). Las voces de los 15 personajes, un archivo por personaje (11 frases, 23 Jesús, en ADPCM de 4 bits a 16 kHz). Las lee `sonido.js`; el orden de las frases está en `VOCES`. |
| `menu.js` | Menú desplegable en celular para todas las páginas (botón ☰, hasta 860 px). |
| `discord.js` | Pestañas fijas de Discord y Reclutamiento (borde derecho) en todas las páginas. |
| `chat.js`, `api/_lib/chat.js` | Chat flotante (borde izquierdo) de todas las páginas: basta cargar `chat.js`. Lo atiende `/api/peleas?chat=1`, porque el plan gratis de Vercel admite 12 funciones y ya hay 12. Últimos 100 mensajes en Redis, sin Steam ID; se escribe con sesión de Steam y los del clan pueden borrar. Con los colores y la transparencia del sitio, y tres pestañas: General, Conectados (quién tiene el sitio abierto con Steam en los últimos 3 min; cada uno puede ocultarse) y Privados (100 por conversación, se borran tras 30 días sin mensajes, con bloqueo). El icono del clan, arriba, abre un menú oculto con quién se conectó hoy (`?chat=hoy`, día de Chile). Emojis por categorías e iconos propios de Quake. |
| `sw.js`, `api/_lib/push.js`, `manifest.webmanifest` | Avisos de mensajes privados y de la clave de cada partido del torneo con la página cerrada (Web Push). Los privados salen también dentro de Quake. `avisos_chat.py` (`ultimo-round/torneo/server`, en los 4 servers) pide los de Quake, hace de reloj para las claves y avisa si se cae un server (`api/_lib/caidas.js`: les llega a los admins). Cada persona los activa en «Privados». Cómo funciona, los límites y las claves de Redis, arriba de `push.js`. `sw.js` no guarda archivos del sitio: solo muestra avisos. |
| `api/servers.js` | Función de Vercel que consulta los servidores de juego (`/api/servers`). |
| `api/peleas.js` | Últimas 30 peleas del simulador, de todos los visitantes (`/api/peleas`). Guarda solo huellas `sh`, resultados y, desde el 22-12, daño/kills/muertes/tiros de cada uno (sin texto libre), en la misma base Redis que los personajes. |
| `api/canal.js`, `twitch.js` | Canal de Twitch que cada jugador agrega a su perfil desde el menú de Steam (`/api/canal`; sin "twitch" en la dirección porque algunos bloqueadores de anuncios la cortan). Misma base Redis, por huella `sh`. El nick lo escribe el jugador: no se comprueba que el canal sea suyo. |
| `api/steam/*.js`, `api/_lib/steam.js` | Login con Steam de `stats.html` (ver abajo). |
| `img/` | Arte, emblemas, íconos de armas (`arma_*.png`) y medallas (`medalla_*.png`). |

## Avisos para colaboradores

- **Antes de subir, trae lo último** (`git pull --rebase`). El PC del clan sube `stats.json` varias veces al día y hay varias personas (y sesiones de Claude) editando: si no, el push se rechaza o se pisan cambios.
- **No editar `stats.json` a mano** salvo pruebas: lo regenera el PC del clan. El formato y los campos están en `DATOS.md`.
- **Repo público:** nunca subir Steam ID, IP de jugadores, datos del anticheat ni claves.
- **Letras:** Chakra Petch (títulos, menú), Inter (textos) y JetBrains Mono (números). Se probó una tipografía retro en todo el sitio y se descartó porque deformaba la página; mantener estas tres.
- **Fondo de la portada:** gris oscuro liso (`--bg: #1b1d21`); la cabecera y la lava se difuminan hacia ese gris. Estadísticas y Bot Training usan su fondo de Quake III Arena.
- **Si cambias un archivo que se carga con `?v=`** (`.js`, `.css`, mapas), súbele el número en todas las páginas que lo usan: el navegador lo guarda hasta 1 hora (`headers` en `vercel.json`). Las imágenes, las voces y los mapas también se guardan 1 hora. Las páginas, `stats.json` y `/api` se piden siempre de nuevo.
- **El simulador se edita en el repo `ultimo-round`** (carpeta `simulador/`), con sus propias publicaciones. No lo vuelvas a crear aquí: un archivo con el mismo nombre en este repo tiene prioridad y taparía al bueno. Si un cambio toca los dos repos, publica primero el que agrega lo nuevo. Los respaldos ZIP deben incluir los tres repos.
- **Celular:** probar siempre en 360–390 px de ancho; nada debe desbordar horizontalmente.
- **Google:** cada página tiene `canonical`, descripción y Open Graph en el `<head>`. Si agregas una página nueva, ponle lo mismo y súmala a `sitemap.xml`.
- Revisa `CAMBIOS.md` para ver qué cambió últimamente y por qué.

## Login con Steam

`stats.html` tiene un botón **Entrar con Steam** (OpenID oficial de Steam, sin contraseñas en nuestro sitio). Sirve para desbloquear el **Entrenador** de Miembros, que solo ven los integrantes de Delta 9.

Rutas: `/api/steam/login` → Steam → `/api/steam/callback` (verifica con Steam y crea la cookie firmada `d9s`, 30 días) · `/api/steam/me` (quién está conectado, sin devolver el Steam ID) · `/api/steam/logout` · `/api/steam/avatars` (avatares de los miembros)

**Variables de entorno en Vercel** (Project → Settings → Environment Variables, para Production). Nunca en el repo:

| Variable | Para qué |
|---|---|
| `SESSION_SECRET` | Obligatoria. Texto largo al azar para firmar la cookie (por ejemplo, 40+ letras y números). Si se cambia, todos deben volver a entrar. |
| `DELTA9_MIEMBROS` | Steam ID64 de los integrantes separados por coma, con el nombre que tienen en `stats.json` después de dos puntos: `76561198000000001:kikedread I&I,76561198000000002:yisus`. El nombre es opcional, pero sin él no sale su avatar ni la etiqueta TÚ. Agregar o quitar a alguien = editar la variable y hacer Redeploy. |
| `STEAM_API_KEY` | Opcional. Clave de https://steamcommunity.com/dev/apikey. Sin ella el nombre y el avatar se leen del perfil público de Steam (más lento, y si el perfil es privado se ve el logo). Con ella se usa la API oficial. |
| `KV_REST_API_URL` y `KV_REST_API_TOKEN` | Opcionales. Las crea Vercel al conectar Upstash Redis (Storage). Guardan el personaje del simulador y el Twitch de cada jugador, y las últimas peleas simuladas; sin ellas, ambas cosas quedan solo en el navegador de cada uno. |

### Jugar online (servidor en el PC del clan)

`servidor_online.py` (en el PC, no en el repo) atiende las salas de Clan Arena por WebSocket. La página se conecta primero directo a `https://delta9.servebeer.com:27970` (No-IP, certificado de Let's Encrypt; desde el 22-12) y, si no responde, por un túnel de Cloudflare (`cloudflared`). Manual en el PC: `C:\Delta9_prueba\online\MANUAL_ONLINE.md`. Cada 4 minutos avisa su dirección a `POST /api/servers?online=1` con el encabezado `X-D9-Clave`; la clave está solo en el PC y en `api/_lib/online.js` va su sha256. La página la lee con `GET /api/servers?online=1`. Para entrar, `GET /api/steam/me?online=1` da una ficha de un solo uso (2 minutos) y el servidor la canjea con `POST /api/steam/me` por `{ sh, nombre }`. Usa la misma base Redis (`KV_REST_API_*`); sin ella no se puede jugar online.

## Respaldos en el servidor de Quake

Además de GitHub, se guarda una copia de la web en el PC del servidor de Quake, por si se pierde el repo o la cuenta de Vercel.

- **Archivo:** `delta9quake-respaldo-AAAA-MM-DD.zip` con todos los archivos del sitio y un `RESPALDO.txt` con instrucciones. Sugerencia: guardarlo en una carpeta `respaldos-web` junto a la del servidor.
- **No incluye** las variables de entorno de Vercel (`SESSION_SECRET`, `DELTA9_MIEMBROS`, `STEAM_API_KEY`) ni ningún Steam ID: hay que anotarlas aparte y en privado.
- **Hacer uno nuevo:** en GitHub, botón **Code → Download ZIP** del repo (o `git archive -o delta9quake-respaldo-$(date +%F).zip HEAD`), y copiarlo al servidor. Conviene hacerlo antes de cambios grandes.
- **Verla sin internet:** descomprimir, abrir una terminal en la carpeta y ejecutar `python -m http.server 8080`, luego entrar a `http://localhost:8080`. Las funciones `/api/` solo corren en Vercel.
- **Restaurar:** subir el contenido a un repo nuevo de GitHub, importarlo en Vercel (Framework: Other, sin build), volver a poner las variables de entorno y conectar el dominio `delta9quake.com`.

| Fecha | Contenido |
|---|---|
| 2026-12-04 | Sitio completo (commit `ea9f330`) más el login con Steam, antes de publicarlo. |

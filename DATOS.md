# Datos de estadísticas · delta9quake.com

La página `stats.html` lee todo desde **`stats.json`** (en la raíz de este repo).
Para actualizar la web basta con **reemplazar `stats.json`** y hacer commit. Vercel publica el cambio en segundos.

**Solo datos de los servidores Delta 9.** Mientras `players`, `matches` o `members` estén vacíos, cada pestaña muestra "en preparación" (no se rellenan con datos de otras páginas). Nunca poner Steam ID ni nada del anticheat: el repo es público.

## Estructura de `stats.json`

```jsonc
{
  "updated": "2026-12-01T04:00:00Z",   // fecha ISO de la última actualización
  "sample": false,
  "server": {
    "name": "Delta9 // THC Multi-Mod",
    "address": "delta9quake.com:27960",
    "modes": ["ca", "ffa", "tdm", "ctf"],
    "online": true, "map": "campgrounds", "players": 7, "maxPlayers": 16,
    "steamUrl": "steam://connect/delta9quake.com:27960"
  },
  "season": { "name": "Temporada 1", "start": "2026-11-01", "minRounds": 50 },  // minRounds = rondas para entrar al ranking
  "levels": [ { "level": 1, "name": "Recluta", "minXp": 0 } ],                 // escalera de niveles
  "weaponNames": { "lg": "Lightning Gun", "rg": "Railgun", "rl": "Rocket Launcher", "sg": "Shotgun", "gl": "Grenade Launcher", "pg": "Plasma Gun", "mg": "Machine Gun" },

  "players": [{
    "id": 1, "name": "kikedread", "country": "cl",
    "elo": 1500, "eloDelta": 0,                 // cambio de puesto desde la última actualización
    "wins": 4, "losses": 1, "last5": ["W","W","L","W","W"],
    "dmgPerRound": 266, "kills": 120, "deaths": 90, "rounds": 60,
    "lastPlayed": "2026-11-14T22:00:00Z",
    "weapons": { "lg": { "acc": 31.2, "kills": 40 } /* …una entrada por arma de weaponNames */ },
    "favMode": "ca",
    "avatar": "https://avatars.steamstatic.com/<hash>_full.jpg"   // opcional: avatar de Steam (solo la URL, nunca el Steam ID)
  }],

  "matches": [{
    "id": 1000, "date": "2026-11-30T23:10:00Z", "mode": "ca", "map": "campgrounds",
    "duration": 720, "scoreRed": 10, "scoreBlue": 8,   // en FFA: red = clasificación, blue = []
    "red":  [{ "name": "kikedread", "kills": 18, "deaths": 9, "dmg": 2900 }],
    "blue": [{ "name": "Zorro", "kills": 12, "deaths": 14, "dmg": 2100 }],
    "mvp": "kikedread"
  }],

  "members": [{                                   // miembros del clan
    "name": "kikedread", "discord": "kikedread", "joined": "2026-03-20T00:00:00Z",
    "level": 6, "levelName": "Capitán", "xp": 15277, "xpLevelStart": 12000, "xpNext": 20000,
    "role": "Admin", "verified": true,
    "aiTier": "Táctico"                            // estilo de juego calculado con sus estadísticas
  }]
}
```

**Huella para "Mi perfil" (`players[].sh`, opcional):** sha256 de `"delta9:" + Steam ID`, en hexadecimal, recortado a 20 letras. La agrega `avatares.py` en el PC del clan; `/api/clan` la manda por cada integrante de QuakeClub (así Miembros no repite a quien se cambia el nombre) y `/api/steam/me` calcula la misma huella del que inició sesión y así la página sabe cuál es su perfil y si puede ver su Entrenador. No es el Steam ID ni permite sacarlo directo.

**Avatares de Steam (`players[].avatar`, opcional):** `armar_web.py` puede pedirlos con `ISteamUser/GetPlayerSummaries` (campo `avatarfull`) usando los Steam ID de `partidas.jsonl` y guardar solo la URL. Si falta, la página muestra el logo de Steam. Los agrega `avatares.py` (PC del clan, después de `armar_web.py`): junta los Steam ID de `partidas.jsonl` y los de los rankings públicos de QuakeClub en la base privada `steam_ids.json` y escribe solo la URL del avatar. Los de los miembros también llegan solos desde `/api/steam/avatars` (variable `DELTA9_MIEMBROS` en Vercel, ver `README.md`).

## Jugadores de QuakeClub en el ranking (`comunidad.json`)

Lo escribe `comunidad_web.py` en el PC del clan y lo sube `publicar_web.py`; no editarlo a mano. `players[]`: `sh`, `name`, `country`, `clan`, `avatar`, `elo`, `games`, `wins`, `losses` (del ranking de Clan Arena de QuakeClub, de la temporada), `used` (partidas usadas, hasta 50), `ca` (sus números tal cual en esas partidas) y `sk` (los totales ajustados, con las fórmulas de `skill_web.py`). Nunca lleva Steam ID. Quien ya está en `stats.json` no va aquí. La página muestra solo `elo` y el skill (`sk`); de `ca` usa `rounds`, para saber si llega a las 10 rondas.

Se baja una vez al día, después de publicar y de a una consulta. El respaldo de lo bajado es `quakeclub_50.json`, privado, en el PC del clan.

**Score de cada jugador (`matches[].red/blue[].score`, opcional):** el puntaje del marcador del juego (`pts` en `partidas.jsonl`). Va también en `jugadores/`. En Clan Arena se parece a daño ÷ 100 + kills, pero no es igual: no lo calcules, usa el que viene.

Los nombres pueden traer colores de Quake (`^1`, `^7`…): la página los limpia sola.

**Quién jugó de verdad en un match (`matches[].red/blue[]`):** `quit: true` = abandonó antes del final. Los récords no cuentan a quien tiene `quit`, a quien hizo menos de 50 de daño y 0 kills ni, en Clan Arena, a quien murió bastante menos veces que las rondas que perdió su equipo (no estuvo hasta el final).

**Récords (`records`):** `{"<modo>": {"matches": 213, "kills": {...}, "dmg", "medals", "mvp", "acc", "dpr", "impressive", "mvps"}}`. Los calcula `records()` de `armar_web.py` con **todas** las partidas sin bots de los servidores Delta 9, no solo las de `matches`; nunca con las de QuakeClub. Son solo positivos: no agregar «más muertes» ni «menos daño». Cada uno trae `v` (el valor), `name`, `sh`, `id`, `date` y `map` de la partida; `mvps` (más veces MVP) no lleva partida. `mvp` = el MVP con más `score`; `acc` pide 1.000 de daño; `dpr` (daño por ronda), una partida de CA de 8 rondas o más. Si empatan, queda quien lo logró primero. Un modo con menos de 10 partidas no va.

**`records.json`:** `{"matches": [...]}`, las partidas de esos récords con el formato de `matches[]`, para abrir su detalle aunque ya no estén en `stats.json`. Lo escribe `armar_web.py`; no editarlo a mano.

**ELO de QuakeClub:** la página muestra "sin ELO" cuando `modes[modo].qcGames` es menor que 3, porque QuakeClub parte a todos en 1500. Con `season.minRounds` se reparte el puesto del ranking; quien tiene menos rondas en el modo aparece abajo, sin puesto.

## Bot Training (`botTraining`)

`armar_web.py` deja `matches` (cuántas partidas con bots), `players` (por jugador: `id`, `name`, `matches`, `wins`, `losses`, `kills`, `deaths`, `dmgPerRound`, `acc`, `nivelMax` = el nivel más alto al que le ganó en cualquier match) y `recent`. Después, **`bot_web.py`** (PC del clan, después de `avatares.py`) agrega:

- `players[].rank` (0 a 6, el rango de `rango_bot.db`: sube solo ganando el `!examen`), `rankName` y `elo` (ELO contra el bot, redondeado).
- `rankNames`: `{"0": "Sin rango", "1": "Novato", …, "5": "Maestro", "6": "Gran Maestro"}`.
- `history`: **todas** las partidas con bots, la más nueva primero:
  ```
  {"n": 179, "date": "ISO", "map": "thunderstruck", "mode": "ca", "bots": 1,
   "level": 5,                       // nivel del bot (1-6) o null si no quedó guardado
   "levelSrc": "registro",           // "registro" (rango_bot.db), "servidor" (nivel forzado 5) o null
   "server": "Entrenamiento",        // Entrenamiento, Amistosos, Multi-Mod 2, Multi-Mod 3, Privado o Rocket Arena 3 (por el puerto)
   "exam": false,                    // true = fue un !examen o un !ingreso (tabla examenes)
   "rankUp": null,                   // rango al que subió (solo un !examen ganado), ej. "Aprendiz"
   "scoreBot": 6, "scoreHum": 10,    // -999 = ese equipo se quedó vacío
   "scoreRed": 10, "scoreBlue": 6,   // marcador por equipo (rojo = equipo 1, azul = equipo 2)
   "botsRed": 0, "botsBlue": 1,      // bots de cada equipo (deducido: ver abajo) o null si no cuadra
   "duration": 552, "botQuit": null,
   "players": [{"id": 15, "name": "...", "kills": 10, "deaths": 6, "dmg": 4436, "dmgTaken": 3658, "acc": 28.0,
                "pts": 53, "quit": null, "team": 1, "won": true, "medals": {"IMPRESSIVE": 6},   // team: 1 rojo, 2 azul
                "w": {"rl": [37.3, 1, 1066]}}]}   // por arma: [precisión, kills, daño]
  ```
- `recent`: las 10 primeras de `history` con el formato de siempre (`scoreRed` = bot, `scoreBlue` = humanos) más `level`, `dmgTaken`, `acc` e `id` de cada jugador.

`level` sale de las tablas `partidas` y `examenes` de `rango_bot.db`, que el plugin `rango_bot` llena solo en los match de **una persona contra un bot** que llegan al final. Se une con la partida por Steam ID, mapa y hora (±3 minutos). Si no está ahí pero la partida es del servidor de entrenamiento (puerto 27961) desde el 2026-12-01, `level` = 5 con `levelSrc` = `"servidor"` (`qlx_botNivelForzado "5"` en `minqlx.cfg`). En las demás queda `null` y la página dice "nivel sin dato". `botsRed`/`botsBlue`: las partidas guardan cuántos bots hubo, no en qué equipo. Si un equipo no tiene humanos, son todos de ese; si no, se reparten para que los equipos queden parejos; si el total es impar, `null`. De la tabla `examenes` solo se usan fecha, nivel, resultado y si fue `!examen` propio: nunca el informe (`texto`) ni el admin. Los jugadores van por su `id` y nombre de la web: nunca el Steam ID (`bot_web.py` no escribe nada si encuentra uno).

## Tipos de jugador (`playstyles` y `players[].style`)

Los agrega **`estilos.py`** (junto a `publicar_web.py`, en el PC del clan), justo después de `armar_web.py`. Usa **solo las partidas del servidor Amistosos THC** (puerto 27962) y hacen falta 3 partidas para tener tipo. Si falta ese archivo, `stats.json` queda sin tipos y la página no muestra nada de esto.

```jsonc
"playstyles": {
  "server": "Amistosos THC", "minMatches": 3,
  "types": [ { "id": "francotirador", "name": "Francotirador", "color": "#5ef08a",
               "legend": "Vive de la railgun…", "how": "35% o más de su daño con railgun y 40% o más de precisión con ella" } ],
  "byName": { "naked": "muralla" }          // nombre limpio en minúsculas -> tipo principal (para los íconos en las partidas)
},
"players": [{ …,
  "style": {
    "matches": 21,                          // partidas en Amistosos
    "primary": "muralla",                   // tipo principal: el de mayor rareza que desbloqueó (empate: el que menos jugadores tienen)
    "unlocked": ["francotirador", "muralla"],
    "close": false,                         // true = no desbloquea ninguno y "primary" es el más cercano
    "progress": { "francotirador": 1, "artillero": 0.8 },   // 0 a 1 por tipo
    "metrics": { "kd": 1.19, "dpm": 542, "acc": 37.1 }
  }
}]
```

Las condiciones de cada tipo están en `TIPOS`, dentro de `estilos.py`. Los íconos (SVG) están en `stats.html`, en `PSI`.

**Pro player** (`id: "pro"`, siempre el último de `types`) es el tipo más alto: 8 o más de los otros 11 desbloqueados y 10 partidas o más. Si lo tiene, `primary` es `"pro"`. `metrics.tipos` = cuántos de los 11 tiene y `metrics.rla` = precisión con rocket.

**Rareza:** cada tipo trae `rarity` (`normal`, `infrecuente`, `raro` o `legendario`) y `playstyles.rarities` = `[{"id": "normal", "name": "Normal"}, …]` en orden. `types` viene ordenado de normal a legendario. Las rarezas son fijas, en `RAREZA` de `estilos.py`; los colores de la etiqueta, en `.psr` de `stats.html`.

## Perfil de juego (hexágono, ataque/defensa, skills y arquetipo)

Se calcula **en el navegador**, con los datos del modo elegido que ya trae `players[].modes[modo]`. El único campo aparte es la reacción, `players[].modes.ca.mov` (ver Agilidad).

- **Dónde está el cálculo:** solo en **`nivel.js`** (`RX`, `medir`). Lo usan `stats.html`, `index.html` (la torre) y, en el repo `ultimo-round`, `simulador.html` y `jugar.html`: al cambiarlo, subir el `?v=` en las cuatro. Ahí está también el cuadro que explica cada atributo, igual en todas las páginas: los textos son `mide` (uno si el hexágono es tuyo, otro si es de otro) y cualquier `<svg data-hx="id">` dibujado con `D9NV.zona` lo trae. Cada página puede decir de quién es la sesión (`D9NV.soy`) y de dónde salen los datos (`D9NV.fuente`: `stats.html` lo usa para el modo elegido y para el clan).
- **Comparación:** jugadores del mismo modo con **30 o más rondas** ("servidor"). Cada dato se compara con ellos (percentil 1–99), los datos de un atributo se promedian con su peso y ese promedio se compara otra vez (1–99). Se dibuja una línea fantasma con el promedio del servidor. En Miembros, el hexágono del clan usa el promedio de los miembros (de `members` o con Δ9 en el tag) con 30+ rondas.
- **Atributos (desde el 2026-12-22):**
  - **Ataque** = daño por ronda (60 %) + kills por ronda (40 %).
  - **Defensa** = muertes por ronda, menos es mejor (60 %) + daño recibido por cada muerte (40 %).
  - **Destreza** = precisión con rail, LG, rocket y shotgun, cada una contra quienes usan esa arma (70 %; 5+ kills, si no, precisión total) + medallas de puntería por ronda (30 %: `IMPRESSIVE`, `ACCURACY`, `MIDAIR`, `HEADSHOT`, `PERFORATED`).
  - **Inteligencia** = daño hecho / recibido (40 %) + reparto de kills entre armas (30 %) + `COMBOKILL` por ronda (30 %).
  - **Agilidad** = reacción: pega primero, % de encuentros en que da el primer golpe (60 %) + responde al golpe, % de veces que lo devuelve en menos de 1,5 s (20 %) + tiempo a más de 380 unidades por segundo mientras pelea (20 %; correr normal son 320). Un encuentro es el primer golpe entre dos jugadores que llevaban 2,5 s sin pegarse. Solo Clan Arena. Correr por el mapa sin pelear no suma. Pegar primero pesa más porque es, de las tres, lo que más se relaciona con el daño por ronda y el K/D.
  - **Aura** = victorias, `(ganadas + 3) / (partidas + 6)` para que pocas partidas pesen menos (60 %) + momentos épicos por ronda (40 %: `EXCELLENT`, `PERFECT`, `FIRSTFRAG`, `HUMILIATION`).
- **Datos que usa el skill en Clan Arena (`sk`, desde el 2026-12-25):** `players[].modes.ca.sk` si `stats.json` lo trae; si no, `window.D9SK[sh]` de `skill_qc.js`. Son totales con los mismos nombres de `modes.ca` (`rounds`, `dmg`, `dmgTaken`, `kills`, `deaths`, `wins`, `losses`, `acc`, `weapons`, `medals`), solo para `nivel.js`: ninguna otra tabla los usa. Los escribe `skill_web.py` (PC del clan, lo llama `publicar_web.py`) con las partidas guardadas en `quakeclub_100.json`, que es privado y no va al repo. Las medallas van sumadas por grupo (`IMPRESSIVE` = puntería, `EXCELLENT` = épicos, `COMBOKILL`).
  - Son nuestras partidas + las últimas 100 de CA del jugador en QuakeClub (terminadas, 2 o más por lado).
  - Ajuste por ronda, medido comparando a cada jugador consigo mismo en 3.441 partidas. Por cada 100 de ELO del rival sobre 1.664: daño −8,72, kills −0,0437, muertes +0,0298, daño recibido +3,81. Por cada 100 de los compañeros: −4,95, −0,007, −0,0151, −1,68. Por cada jugador más por lado sobre 3,29: +3,26, +0,0197, +0,0141, +1,18. A cada total se le resta lo que explica el ajuste.
  - Lo de QuakeClub se lleva al nivel de nuestros servidores con los 47 jugadores que tienen datos en los dos: daño −20,2, recibido −10,5, kills −0,075 y muertes −0,036 por ronda; medallas de puntería ×0,80, combo ×0,81; precisión rocket ×1,23 y LG ×1,03.
  - Victorias: ganadas menos las esperadas por ELO, más la mitad de las jugadas. 50 % es lo esperado.
- **Cuadro General (`ovrBox`):** suma de los 6 percentiles (máx. 594) y diferencia porcentual contra la suma del promedio del servidor.
- **Nivel de skill (`skillOf` en `stats.html`, `SK_TIERS` en `nivel.js`):** la misma suma de percentiles, calculada para cada jugador con 10+ rondas y guardada en caché por modo. Rangos cada 100: Novato, Soldado, Veterano, Élite, Maestro, Leyenda.
- **Umbrales:** menos de 10 rondas → solo aviso; 10–29 → referencial, sin skills; 30+ → completo.
- **Agilidad sin medir (`est`):** con menos de 50 encuentros grabados (unas 12 rondas) vale 50, se muestra «~50» y no compite como mejor ni peor atributo.
- **Skills clave:** atributo ≥ 75; arma certera (rg, lg, rl o sg con 20+ kills y percentil ≥ 75 entre 8+ usuarios); medalla con percentil ≥ 80 por ronda y 3+ medallas; tipos de jugador desbloqueados. Se muestran hasta 4.
- **Arquetipo:** `playstyles` (tipo principal, desde `players[].style`) + rasgo del atributo más alto (`EPI` en `nivel.js`): Devastador, Blindado, Certero, Estratega, Veloz o Imponente.
- **Rendimiento del clan (Miembros, función `clanStats`):** partidas del clan = los miembros juegan en el mismo equipo (si hay miembros en ambos lados es interna y no cuenta para ganadas y perdidas). Las recomendaciones del entrenador salen de los mismos atributos (`RX`), de la precisión por arma (5+ kills), de los resultados recientes y de los mapas con 3+ partidas.

## Cómo se va a llenar (plan acordado con yisus, 2026-12-01)

1. **Servidor:** el módulo `estadisticas` de yisus guarda cada match en `baseq3/estadisticas/partidas.jsonl` (por Steam ID, sin bots).
2. **`armar_web.py`** (aparte, fuera del servidor del juego) lee ese archivo, arma `stats.json` con este formato **sin Steam ID** y lo sube a este repo.
3. **Tres tablas con los mismos jugadores de Delta 9:** ranking Delta 9 (de `partidas.jsonl`, fórmula pública de QuakeClub, sin partidas contra bots), ELO de QuakeClub y QLStats.
4. Nivel y estilo de cada miembro, calculados con sus datos reales.

## Historial por jugador (`jugadores/<id>.json`)

`stats.json` trae las últimas 60 partidas del sitio, o todas las de los últimos 8 días si son más (tope 200), para que el MVP y la mejor jugada de la semana no pierdan ninguna. Para que el perfil muestre **las últimas 52 partidas de cada jugador** (y no solo las suyas que caen entre las últimas 52 del sitio), `armar_web.py` escribe además un archivo por jugador (solo los que cambiaron):

```
jugadores/<players[].id>.json
{
  "id": 1,
  "matches": [ ...hasta 52 partidas por modo en que jugó, las más recientes primero... ]
}
```

- Cada partida tiene **exactamente el mismo formato** que `matches[]` de `stats.json` (mismo `id` de partida, `mode`, `date`, `map`, `red`, `blue`, etc.), para que se pueda abrir su detalle (`#m-<id>`).
- Hasta 52 por modo: si jugó CA y RA3, van sus últimas 52 de CA más sus últimas 52 de RA3. La página filtra por el modo elegido, ordena por fecha y muestra 52.
- Igual que `stats.json`: solo partidas de los servidores Delta 9, sin Steam ID ni nada del anticheat.
- Si el archivo no existe, el perfil sigue funcionando como antes y lo indica: "Sus partidas · entre las últimas N del sitio".
- La página lo pide con `?v=<updated>` para no quedarse con una versión vieja en caché.

## Mapas nuevos del simulador (`mapas/`, `mapas-reales.json`)

`mapas_auto.py` (PC del clan, lo llama `publicar_web.py` al final) dibuja la imagen y el 3D de los mapas que ya tienen piso aprendido (`rounds/mapas/<mapa>.json`, 350 lugares o más) y los suma a `mapas/indice.json` y `mapas-reales.json`. Para no molestar a los servidores: un mapa a la vez, con prioridad mínima y solo si no hay ninguna persona conectada. Si alguien entra, se corta y queda para después. Un mapa se vuelve a dibujar si su piso conocido creció un 40 % o más.

Los mapas que ya sirve `delta9quake-recursos` están nombrados en `.vercelignore`: siguen en `mapas/` para que `mapas_auto.py` no los rehaga, pero Vercel no los copia. Si uno de ellos se vuelve a dibujar, súbelo a recursos o quita sus 4 líneas de `.vercelignore`; si no, el sitio sigue mostrando la imagen anterior.

## Round por round (`rounds/`)

Los escribe `rounds_web.py` (PC del clan, lo llama `publicar_web.py`) desde las grabaciones de los servidores, para las partidas de Clan Arena terminadas que están en `stats.json`. Los jugadores van por su huella `sh`. Cada archivo trae `date`: si no coincide con la partida, la página no lo usa. Los de partidas que ya no están en `stats.json` se borran.

Las partidas del Servidor Privado no tienen grabación: `rounds_web.py` las saca de las demos `.dm_91` que graba el servidor (una por jugador), con `demos_web.py` (PC del clan). Las busca por la hora del nombre y el guid de la partida. Los archivos que salen son iguales a los demás, salvo que `m` no trae ACCURACY y que el daño hecho de `d` es el exacto del juego. La reconstrucción manual de `jugadas_web.py --historia` todavía no lee demos.

- **`rounds/<id>.json`**: `{v, date, map, p: [sh...], mov: 0|1, rounds: [...]}`. Cada round: `n` número, `w` quién ganó (`r`, `b`, `e` empate), `s` segundos desde el primer golpe, `k` kills en orden `[segundo, quién (índice en p, -1 nadie), a quién, arma, 1 si era de su equipo]`, `d` `[daño hecho, recibido]` por jugador (`null` = no jugó) y `m` medallas. El daño es aproximado: la suma puede variar un poco del total de la partida.
- **`rounds/<id>-mov.json`**: la repetición. Posición de cada jugador 5 veces por segundo, hacia dónde mira (pasos de 9 grados), arma en la mano, su mira en `y` (giro y altura 20 veces por segundo, en pasos de medio grado; desde el 23-12), proyectiles, disparos, golpes y muertes. El formato exacto está al comienzo de `rounds_web.py`.
- **`rounds/agilidad.json`**: la reacción y la velocidad de cada jugador, acumuladas de todas sus repeticiones (también las que ya se borraron). Lo escribe `agilidad_web.py`, llamado por `publicar_web.py`, y de ahí sale `players[].modes.ca.mov` = `{r: rondas grabadas, v: velocidad media en unidades por segundo, s: % del tiempo a más de 380, e: encuentros, q: % de veces que devuelve el golpe a tiempo, p: % de encuentros en que pega primero, f: % del tiempo peleando a más de 380}`. Agilidad usa `p`, `q` y `f`; `v` y `s` son solo informativos. No borrarlo: lo antiguo no se puede volver a medir.
- **`rounds/mapas/<mapa>.json`**: el piso del mapa, hecho con los lugares que pisaron los jugadores; se completa con cada partida. Desde el 2026-12-23, en 19 mapas con pocas grabaciones el piso inicial está calculado desde el `.bsp` (en el PC del clan, a mano).
- **`mapas/<mapa>.webp`** y **`mapas/indice.json`**: el dibujo de cada mapa del simulador y, por mapa, dónde va (`x`, `y`, `w`, `h`, `giro`), sus jump pads (`pads`) y portales (`tele`). Se generan aparte en el PC del server; un mapa nuevo usa el piso aprendido hasta que se genere su imagen.
- **`mapas/3d/<mapa>.bin`** y **`.webp`**: el mapa en 3D para la primera persona del simulador (`fps.js`). El `.bin` va en gzip: largo de la cabecera (4 bytes), cabecera JSON, puntos de 20 bytes e índices de 32 bits; el `.webp` trae las texturas y, después, las luces, en cuadros de 128 px. Se generan en el PC del server con `mapas_3d.py`; un mapa sin estos archivos solo tiene la cámara aérea.
- **`mapas/mini/<mapa>.webp`**: miniatura del mapa para elegirlo en el simulador. La hace `mapas_3d.py`; si falta, se usa la imagen grande.
- **`rounds/jugadas.json`**: `{v, partidas: {id: jugada}, jugadores: {sh: jugada}}`: la mejor jugada de cada partida de `stats.json` y la histórica de cada jugador. La escribe `jugadas_web.py`, llamado por `rounds_web.py`. Jugada: `c` archivo, `id`, `date`, `map`, `sh`, `p` puntos, `r` round, `k` kills, `s` segundos, `x` contra cuántos quedó solo y ganó (o 0), `hp` vida al terminar, `m` medallas, `w` armas, `f` 1 si con ese round se ganó la partida. Los textos se arman en `jugadas.js`.
- **`rounds/jugadas/<c>.json`**: lo necesario para ver esa jugada sola, aunque la partida ya no esté en `stats.json`: los equipos, el round (mismo formato que `-mov.json`), `q` quién la hizo, `t` `[desde, hasta, última kill]` en cuadros (40 por segundo) y `a` el marcador antes del round.
- **`mapas-reales.json`** (a mano): `aprendidos` = mapas con piso que salen en la lista del simulador y, si están en `mapas/indice.json`, también en Jugar; `nombres` = archivo del mapa → nombre real. Los usan `simulador.html` y `api/peleas.js`.
- La primera persona usa `y` para que la mira haga el recorrido real. Si un round no la trae, la estima con el giro y el rival que tiene al frente.
- Nunca llevan Steam ID, IP, ping, comandos ni nada que haya calculado el anticheat.

## Partidas de otros servidores (`externas/`)

- **`externas/partidas.json`**: `{v, partidas: [...]}`, cada una con el formato de `matches[]` más `externa: true`, `fuente` (enlace original) y `visto` (% del recorrido grabado por jugador, rojos y después azules). Los `id` parten en 900001 para no chocar con los de `stats.json`. Las leen `simulador.html`, `coach.html` (solo las que traen `visto`) y `stats.html` (solo las que traen `suma`). `visto` va únicamente si la partida tiene su `-mov.json`; sin él, el simulador la recrea con los números.
- **`suma`** (opcional): huellas `sh` de los jugadores a quienes la partida les sale en la lista de su perfil de `stats.html`. No va en «Partidas» ni suma a ninguna estadística (hasta el 2026-12-26 sí sumaba a las del perfil). Con `suma`, la partida no sale en el Coach ni en la lista del simulador, solo desde el perfil. `desde`: primer round grabado, si la demo partió tarde. En el `-mov.json`: `ini` = marcador `[rojo, azul]` antes del primer round grabado y `piso` = el piso del mapa (`{c, p}`, igual que `rounds/mapas/`) si el server no lo tiene. El skill no la usa: `skill_web.py` ya trae las de QuakeClub por su lado.
- **`externas/<id>-mov.json`**: igual que `rounds/<id>-mov.json`, más `x` en cada round: por jugador, los tramos `[desde, hasta]` en cuadros en que la grabación no lo vio y su recorrido es estimado. Van en su propia carpeta porque `rounds_web.py` borra de `rounds/` lo que no está en `stats.json`.
- Valen las mismas reglas: nunca Steam ID ni IP.

## Identidad del jugador: Steam ID, no el nombre

El nombre se puede cambiar en Steam en cualquier momento, así que **todos los scripts del PC del clan deben agrupar y unir por Steam ID64**, nunca por nombre. Esto vale para `armar_web.py`, `estilos.py`, `avatares.py` y `bot_web.py`. Como el repo es público, **el Steam ID nunca se publica**: en `stats.json` va solo la huella `sh` = sha256 de `"delta9:" + Steam ID`, en hexadecimal, recortada a 20 letras (la misma que ya usa `/api/steam/me`).

**Qué debe generar cada script:**

| Campo | Qué es |
|---|---|
| `players[]` | **uno por Steam ID**. `name` = su nombre **más reciente**; `id` = número estable para siempre para esa cuenta (no cambia si se cambia el nombre); `sh` = su huella. Opcional: `aliases` = nombres anteriores. |
| `matches[].red[]/blue[].sh` | huella de quien jugó. `name` puede quedar con el nombre que usó en esa partida. |
| `matches[].mvpSh`, `matches[].leastDmgSh` | huellas del MVP y del de menos daño (además de `mvp` y `leastDmg`). |
| `members[].sh` | huella de cada integrante. |
| `playstyles.bySh` | `{ "<sh>": "<tipo principal>" }` (puede seguir viniendo `byName`). |
| `players[].style` | calculado con **todas** las partidas de esa cuenta en Amistosos THC, con cualquier nombre que haya usado. |
| `botTraining.players[].sh`, `botTraining.recent[]/history[].players[].sh` | huellas en Bot Training. |
| `jugadores/<id>.json` | historial con el `id` estable de la cuenta (ver "Historial por jugador"). |

**Qué hace la página** (`ids.js`, en `stats.html` y `bot.html`): al cargar `stats.json`, reemplaza el nombre de cada partida, MVP, miembro y tipo de jugador por el **nombre actual** de la cuenta, buscándolo por `sh`. Así un jugador que se cambió el nombre ve todas sus partidas en su perfil, y en las tablas sale siempre con el nombre de hoy. Mientras los datos no traigan `sh`, la página sigue uniendo por nombre como antes.

**Estado (2026-12-18): hecho.** Los cuatro scripts del PC del clan ya publican todo lo de la tabla, y desde el 2026-12-20 también `jugadores/<id>.json`. Reglas que se decidieron al hacerlo:
- `name` es el último nombre con que la cuenta jugó en los servidores Delta 9. Solo si nunca jugó (por ejemplo, un miembro que aún no entra) se usa su nombre de QuakeClub. `aliases` trae los nombres anteriores, el más reciente primero.
- El `id` de cada cuenta se guarda en `ids_jugadores.json`, en la carpeta de datos del PC del clan (privada, nunca va a este repo). Una cuenta nueva recibe el número siguiente. Al empezar, se llenó con los ids que había, así que ningún perfil cambió de número.
- `estilos.py` y `bot_web.py` cruzan con `players[]` por `sh`. El nombre se usa solo como respaldo, si un jugador viniera sin `sh`.

**Síntoma de que falta esto:** jugadores con partidas suficientes en Amistosos que quedan sin tipo de jugador o con estadísticas partidas (por ejemplo s1mpmato y brave, del clan vzx., y iSuckNiKnow, que perdió su tipo el 17/12).

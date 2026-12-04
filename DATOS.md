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
    "favMode": "ca"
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

Los nombres pueden traer colores de Quake (`^1`, `^7`…): la página los limpia sola.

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
    "primary": "muralla",                   // tipo principal: el desbloqueado más raro del servidor
    "unlocked": ["francotirador", "muralla"],
    "close": false,                         // true = no desbloquea ninguno y "primary" es el más cercano
    "progress": { "francotirador": 1, "artillero": 0.8 },   // 0 a 1 por tipo
    "metrics": { "kd": 1.19, "dpm": 542, "acc": 37.1 }
  }
}]
```

Las condiciones de cada tipo están en `TIPOS`, dentro de `estilos.py`. Los íconos (SVG) están en `stats.html`, en `PSI`.

## Cómo se va a llenar (plan acordado con yisus, 2026-12-01)

1. **Servidor:** el módulo `estadisticas` de yisus guarda cada match en `baseq3/estadisticas/partidas.jsonl` (por Steam ID, sin bots).
2. **`armar_web.py`** (aparte, fuera del servidor del juego) lee ese archivo, arma `stats.json` con este formato **sin Steam ID** y lo sube a este repo.
3. **Tres tablas con los mismos jugadores de Delta 9:** ranking Delta 9 (de `partidas.jsonl`, fórmula pública de QuakeClub, sin partidas contra bots), ELO de QuakeClub y QLStats.
4. Nivel y estilo de cada miembro, calculados con sus datos reales.

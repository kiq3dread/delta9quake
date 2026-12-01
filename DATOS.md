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

## Cómo se va a llenar (plan acordado con yisus, 2026-12-01)

1. **Servidor:** el módulo `estadisticas` de yisus guarda cada match en `baseq3/estadisticas/partidas.jsonl` (por Steam ID, sin bots).
2. **`armar_web.py`** (aparte, fuera del servidor del juego) lee ese archivo, arma `stats.json` con este formato **sin Steam ID** y lo sube a este repo.
3. **Tres tablas con los mismos jugadores de Delta 9:** ranking Delta 9 (de `partidas.jsonl`, fórmula pública de QuakeClub, sin partidas contra bots), ELO de QuakeClub y QLStats.
4. Nivel y estilo de cada miembro, calculados con sus datos reales.

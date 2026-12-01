# Datos de estadísticas · delta9quake.com

La página `stats.html` lee todo desde **`stats.json`** (en la raíz de este repo).
Para actualizar la web, el servidor (plugin minqlx) o el bot de IA solo tienen que **reemplazar `stats.json`** y hacer commit. Vercel publica el cambio en segundos.

Mientras `"sample": true`, la página muestra el aviso de "datos de ejemplo". Ponlo en `false` cuando sean datos reales.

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
  "levels": [ { "level": 1, "name": "Recluta", "minXp": 0 } ],                 // escalera de niveles del bot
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

  "members": [{                                   // miembros inscritos por el bot
    "name": "kikedread", "discord": "kikedread", "joined": "2026-03-20T00:00:00Z",
    "level": 6, "levelName": "Capitán", "xp": 15277, "xpLevelStart": 12000, "xpNext": 20000,
    "role": "Admin", "verified": true,
    "aiTier": "Táctico"                            // estilo de juego que asigna la IA
  }]
}
```

Los nombres pueden traer colores de Quake (`^1`, `^7`…): la página los limpia sola.

## Cómo conectarlo (siguiente paso)

1. **Servidor:** un plugin de minqlx (o un script que lea la base de datos/Redis de minqlx) arma el JSON al terminar cada partida.
2. **Bot de IA:** agrega la lista `members` (inscritos, XP, nivel, estilo) al mismo archivo.
3. **Publicar:** el script hace commit de `stats.json` en este repo (con un token de GitHub o la API de GitHub). Vercel lo despliega automáticamente.

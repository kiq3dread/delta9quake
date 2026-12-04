# Cambios del sitio

Lo más nuevo arriba. Los commits automáticos de `stats.json` no se anotan aquí.

## 2026-12-04

**Perfil de jugador (`stats.html#p-<id>`): nueva sección "Perfil de juego"**
- **Hexágono de 6 atributos**: Ataque, Precisión, Letalidad, Supervivencia, Aguante y Versatilidad. Cada uno va de 1 a 99 y es el percentil del jugador entre los del mismo modo con 30+ rondas. Se superpone el promedio del clan en celeste punteado, y se muestra una nota General (promedio de los seis).
- **Columnas Ataque y Defensa**: daño, kills y muertes por ronda, precisión, arma principal, daño hecho comparado con el recibido, K/D, medallas ofensivas, Revenge y Perfect.
- **Skills clave automáticas** (hasta 4): atributos sobre 75, armas certeras (rail, LG, rocket o shotgun con 20+ kills, en el 75% superior), medallas destacadas y tipos de jugador desbloqueados.
- **Arquetipo** = tipo de jugador de Amistosos THC + rasgo de su mejor atributo (Devastador, Preciso, Implacable, Inmortal, Blindado o Polivalente). Son 66 combinaciones, por ejemplo "Artillero Polivalente".
- **Con pocos datos**: con menos de 10 rondas aparece un aviso en vez del hexágono; de 10 a 29 rondas el hexágono es referencial y no hay skills.
- Detalles técnicos en `DATOS.md` → "Perfil de juego".

**Resumen de estadísticas**
- Se quitó el recuadro "Medallas del clan". En su lugar está la tabla **"Tipos de jugador desbloqueados"**: tipos desbloqueados de 11, tipo principal, los 11 íconos y las partidas. Muestra 10 filas y el resto al deslizar dentro de la tabla.

**Barra en vivo en todas las páginas**
- `livebar.js` agrega a `stats.html` y `bot.html` la misma barra de servidores de la portada (LIVE, jugadores, ONLINE/OFFLINE, mapa, ENTRAR).

**Orden y limpieza**
- `index.html`: se unificó el CSS repetido o pisado por reglas posteriores (cabecera, fondo, servidores, cierre, Quake Club / ioquakelive y footer), sin cambio visual: se comparó píxel a píxel antes y después.
- Se borraron imágenes que ya no se usan: `banner-thc`, `banner-thc2`, `banner-thc3`, `bricks`, `wall-gothic`, `wall-servers`, `qc-bg`, `ql-hero` y `thc-emblem.png`.
- Nuevos `README.md` (guía para colaboradores) y este `CAMBIOS.md`.

## 2026-12-02 / 03 (resumen)
- Portada: cabecera nueva (Doomguy + logo naranja), fondo gris oscuro liso con la cabecera y la lava difuminadas, menú con rayos eléctricos, título DELTA9 QUAKE animado, botón **Historia** del clan, Quake Club e ioquakelive con fondo negro semitransparente y contorno sólido, y servidores antes de las comunidades amigas.
- Emblema THC Δ9 nuevo en todo el sitio; sin el emblema repetido en estadísticas ni en "Únete a la arena".

# Cambios del sitio

Lo más nuevo arriba. Los commits automáticos de `stats.json` no se anotan aquí.

## 2026-12-30

**Torneo: el modo torneo queda manual desde la página (`api/_lib/torneo.js`)**
- Lo pidió Enrique: «dejemos manual el modo torneo desde la página, apagado y encendido». Los 4 servers ya no se encienden ni se apagan solos las noches de torneo: se encienden y se apagan con el botón de la sala de control.
- La casilla «Encender y apagar solos cada noche» viene sin marcar. Si un admin la marca, vuelve lo automático.

**Miembros: la lista del clan volvió a actualizarse sola (`armar_web.py`, en el PC del clan)**
- `stats.json` se había quedado con 7 integrantes desde el 7-12: QuakeClub ahora manda el `steamId` dentro de `player` y ya no manda `joinedAt`, así que el publicador descartaba a todos y usaba la lista guardada.
- Ahora lee los dos formatos y saca la fecha de ingreso del id de QuakeClub (`member_<milisegundos>`). Entraron Telito, vldcl, sone! y gordadomina: 11 miembros, también en la portada.
- Si la respuesta viene sin integrantes, el publicador lo avisa. Respaldo: `armar_web.py.respaldo_2026-12-30-miembros` en `delta9-web`.
- Telito, vldcl, sone!, gordadomina y RickySkull agregados a `DELTA9_MIEMBROS` (Vercel): ya pueden usar el Entrenador y los personajes exclusivos. Esa lista sigue siendo a mano.

**Menú de Steam: los accesos al torneo vuelven a funcionar en todas las páginas (`sesion.js?v=8` en `index.html`, `stats.html`, `bot.html`, `coach.html` y, en `ultimo-round`, el Simulador y las páginas del torneo; `torneo.js?v=52`)**
- Lo pidió Enrique. Esas páginas seguían cargando el menú anterior desde la memoria del navegador, con los accesos de antes de separar el simulador. Ahora todas muestran «Administrar el torneo», «Simulador del torneo» y «Ayuda admins».
- El acceso antiguo (`/torneo/administracion#simulaciones`) lleva al simulador, también si ya se está en la administración.
- Si cambia `sesion.js`, hay que subir su `?v=` en todas esas páginas, de los dos repos.

**Torneo: administración nueva, el simulador en su propia página y todo se maneja desde la web (`api/_lib/torneo.js`, `api/_lib/calendario.js`, `api/jugar.js`, `vercel.json`, `sesion.js?v=7`; en `ultimo-round`: `torneo/noche.js` y `torneo/simulador.html` nuevos, `torneo.js?v=51`, `inscripcion.js?v=19`, `torneo/configurar.js?v=3`, `torneo.css?v=32` y `torneo/server/torneo.py`)**
- Lo pidió Enrique: separar el simulador, dejar la administración limpia, más rápida y automática, y no depender de comandos en el juego. Las reglas, los horarios y los cruces del torneo no cambian.
- `/torneo/administracion` queda con 6 pestañas: Torneo, Inscritos, Resultados, Calendario y claves, Configurar y Ayuda. El simulador se fue a `/torneo/simulador` (solo admins): guarda lo suyo aparte y nunca le habla a la API ni a los servers. La simulación que alguien tuviera guardada pasa sola.
- **Torneo** es la sala de control. Un botón sortea, publica, manda el calendario y las claves, y enciende los servers. Después muestra los 4 en vivo: partido, marcador, quién falta y cuánto queda de espera. Cada comando `!torneo` es un botón: llamar, +5 minutos, no llegó, gana, marcador, repetir, pausar, seguir, cortar, cambiar mapa, sacar a alguien, mandar un mensaje y ver la clave. Los comandos quedan de respaldo.
- Los botones dejan el comando en la web (acción `mando`), el server lo recoge en unos 4 segundos y contesta cómo le fue. Un comando que nadie recogió en 2 minutos ya no vale.
- **Automático:** cada noche con partidos, los 4 servers se encienden solos 15 minutos antes del primero y se apagan 10 minutos después del último. Se saca con una casilla, y lo que ordena un admin manda.
- El modo torneo solo se enciende en las fechas que tienen partidos en el calendario, del torneo o de un ensayo. La página ya lo exigía; ahora también `!torneo on` en el juego.
- Un `torneo.py` nuevo se recarga solo cuando no hay una partida en juego. Ya no hay que escribir `!reload torneo`.
- `torneo.py` quedó instalado y cargado en los 4 servers a las 03:20, y a las 03:28 la versión que solo se enciende en las fechas del calendario. La página les contesta. Las anteriores están en `respaldos/2026-12-30_sala_de_control` y `respaldos/2026-12-30_solo_fechas`. Falta un ensayo con los servers de verdad.
- **Arreglo:** si alguien no llegaba en octavos, cuartos, semifinal o final, la página metía a otra pareja y rehacía los cruces. Ahora esa pareja pierde por W.O. y el rival pasa, como dicen las reglas.

## 2026-12-29

**Torneo: el calendario llega solo a los servers y los resultados vuelven solos (`api/_lib/calendario.js` nuevo, `api/_lib/torneo.js`; `torneo.js?v=49`, `inscripcion.js?v=17` y `torneo/server/torneo.py` en `ultimo-round`)**
- Lo pidió Enrique en el ensayo: había que descargar `calendario.json`, copiarlo al PC y repetirlo en cada fase. Ahora la administración lo sube al publicar el sorteo y los servers lo bajan al escribir `!torneo on` y cada 30 segundos.
- Los servers mandan los partidos que cierran, también los W.O. y los puestos a mano. La web calcula quién pasa, llena los cruces (repechaje incluido) y programa las claves de los jugadores, aunque la administración esté cerrada.
- Manda el resultado de un admin, después el del server y después el de Estadísticas. `!torneo repetir` también lo borra de la página.
- Las claves de un sorteo ya no cambian, aunque se publique de nuevo o se abra en otro navegador. No salen en la respuesta pública.
- Si la web no contesta, los servers siguen con el último calendario. «Descargar calendario (respaldo)» queda para esos casos.

**Modo torneo: los cupos se liberan cuando alguien se va (`torneo/server/torneo.py` en `ultimo-round`)**
- Con el modo encendido, el server expulsaba cada segundo a quien ya se había desconectado, y así su cupo no se liberaba. Apareció en el ensayo de esta noche. Instalado en los 4 servers a las 21:43 (sin la conexión con la página, que falta instalar).

**Torneo: los mensajes dicen el server con su nombre del modo torneo (`api/_lib/avisos.js`, `api/_lib/push.js`; `torneo.js?v=48` e `inscripcion.js?v=16` en `ultimo-round`)**
- Lo pidió Enrique. El mensaje con la clave, el aviso al celular, «Copiar mensaje» y «Tus partidos» dicen «Modo Torneo Server 4 (Privado)»: 1 Multi-Mod, 2 Multi-Mod 2, 3 Multi-Mod 3 y 4 Privado, igual que en la lista del juego.
- Los mensajes que ya estaban programados quedan con el texto anterior hasta que se aprieta otra vez «Mandar a los jugadores».
- `torneo.py` que enciende y apaga los 4 servers juntos quedó instalado en los 4 a las 21:01. Se carga con `!reload torneo` o con el reinicio de las 03:50. El anterior está en `respaldos/2026-12-29_servers_juntos`.

**Torneo: el calendario se veía roto (`torneo.js?v=47`, `inscripcion.js?v=15`, `torneo.css?v=30`, en `ultimo-round`)**
- Lo vio Enrique en el ensayo: sin nombres y con las filas fuera del cuadro. La guía de calibración usaba la misma clase que el calendario (`.cal`) y le cambiaba el diseño. Ahora la guía usa `.nivcal`.

**Los servers se abren solos si se caen (`api/_lib/caidas.js`, `api/_lib/chat.js`; `torneo/server/revivir.py` nuevo y `torneo/server/avisos_chat.py` en `ultimo-round`; `reinicio.bat` de cada server en el PC)**
- Lo pidió Enrique. Si Multi-Mod, Multi-Mod 2, Multi-Mod 3 o Privado se cierra por una falla, se abre de nuevo a los 5 segundos. Si se cae seguido espera cada vez más, hasta 5 minutos.
- Si lo cierran a propósito (Apagar del escritorio, `BAJAR.bat` o `quit`) queda cerrado, como siempre. Lo distingue por la última línea del registro.
- A los admins les llega «se cayó y ya volvió», y si van 3 caídas en media hora, que se está cayendo seguido. Cada caída queda en `caidas.txt`, en la carpeta del server.
- Un server pegado (abierto, pero que no contesta) no se cierra a la fuerza: solo se avisa. No incluye Bot Training.
- `Levantar` y `Reiniciar` del escritorio esperan también al Multi-Mod 3, y los tres .bat muestran si alguno se cayó en los últimos 7 días (`control\estado.ps1`). `Apagar` cierra los 5 servers, sin cambios.
- Probado con un server falso en Windows imitado, y contra el registro de la caída real del 24-12. Todavía no se ha caído uno de verdad con esto puesto.

**Torneo: calibración de los jugadores sin datos (`api/_lib/torneo.js`; `torneo.js?v=46`, `inscripcion.js?v=14`, `torneo.css?v=29`, `torneos.html`, `torneo/administracion.html` y `torneo/server/calibracion.py` en `ultimo-round`)**
- Lo pidió Enrique. Quien se inscribe sin partidas en Delta 9 ni en QuakeClub tiene que ganarle al bot en 3 niveles con `!calibracion`, en Bot Training. Es excluyente y no es `!reto`. Guía en `/torneos#calibracion`.
- Probado en vivo por Enrique el 29-12: pasó ganando en los niveles 3, 6 y 7 (perdió 9 y 8). El cálculo sin sus datos da 226 y su skill real es 228; la fórmula del server le dio 204. Es la prueba de una sola persona. No tocó las estadísticas del bot ni `!reto`.
- «Tu skill»: al entrar con Steam sale solo el resumen del jugador, sin buscar. Sin datos, sale el aviso de la calibración.
- Administración, «Inscritos reales»: botón «Skill de calibración» para quien no está en el ranking. Con ese, la regla del 10% sobre el promedio ya vale en el sorteo real (antes solo en la simulación).

**Aviso al celular de los admins si se cae un server, y el Multi-Mod 3 fijo en la lista (`api/_lib/caidas.js` nuevo, `api/_lib/push.js`, `api/_lib/chat.js`, `api/servers.js`, `sw.js`, `chat.js` v11, `live.js` v18, `livebar.js` v6; `torneo/server/avisos_chat.py` en `ultimo-round`)**
- Lo pidió Enrique: el torneo necesita los 4 servers. Se cuidan entre ellos dentro del PC; si uno lleva 3 minutos sin contestar, les llega a los admins «Se cayó el Multi-Mod 2» y, cuando vuelve, «Volvió». Un reinicio normal demora menos y no avisa.
- Si se caen todos (corte de luz o de internet), nadie queda para avisar: lo nota la página si alguien la tiene abierta, a los 4 minutos.
- Queda también en el chat del admin. Hay que tener los avisos activados en «Privados». No incluye Bot Training ni Rocket Arena 3.
- El Multi-Mod 3 queda siempre encendido (Enrique). Si se cae sale OFFLINE, en vez de desaparecer de la lista. Cerrarlo con `BAJAR.bat` no cuenta como caída.

**Torneo: las semifinales también son al mejor de 3 (`torneo.js?v=45`, `inscripcion.js?v=13`, `torneo.css?v=28` y `torneo/server/torneo.py` en `ultimo-round`; `api/_lib/torneo.js`, `api/_lib/avisos.js`; video en `delta9quake-recursos`)**
- Lo pidió Enrique. Igual que la final: hasta 3 partidos a 10 rounds, cada uno en un mapa distinto, y pasa la pareja que gana 2. Semifinales y final no repiten mapas entre ellas.
- Cada serie tiene 60 minutos, con los 10 de espera: los 2v2 a 10 rounds de los servers duran entre 6 y 11. Las semifinales parten a las 21:00 y la final, a las 22:00 (antes 21:35).
- El calendario y las llaves muestran cómo va la serie mientras se juega y el marcador de cada partido, con enlace a Estadísticas. El mensaje con la clave trae los 3 mapas.
- Modo torneo: `!torneo repetir` borra solo el último partido mientras la serie sigue, y `!torneo prueba serie` y `!torneo lunes serie` juegan una serie con bots.
- El video «Así se juega el torneo» muestra la semifinal y la final al mejor de 3.
- Más tarde se corrigió el video (`?v=3`, 3:24): la pareja nueva sale del grupo y juega el repechaje del viernes. Cambian los tiempos de «Quiénes pasan», «Llaves» y «La final».
- `torneo.py` quedó instalado en los 4 servers (Multi-Mod, Privado, Multi-Mod 2 y Multi-Mod 3) a las 13:18; empieza a funcionar con el reinicio de las 03:50. El anterior está en `respaldos/2026-12-29_semis`. Todavía no se ha probado en Quake Live con jugadores.

**Torneo: repechaje del viernes para los que quedan sin pareja (`api/_lib/torneo.js`; `torneo.js?v=44`, `inscripcion.js?v=12` y `torneo.css` en `ultimo-round`)**
- Lo pidió Enrique: en vez de pasar siempre a los mejores terceros, se guardan 1 o 2 cupos para las parejas nuevas, según cuántas sean.
- Si alguien no llega, su pareja sale del grupo y pierde por W.O. lo que le queda. Su compañero espera otro hasta el viernes a las 18:00. La pareja nueva parte de cero; antes seguía con los puntos y partidos de una de las dos.
- El viernes: 1 pareja nueva juega contra el mejor tercero que quedó fuera; 2 o 3, todas contra todas y pasa 1; 4 o más, dos grupos y pasan 2.
- Cambian las reglas, «Cómo se juega», el calendario, las llaves, «Resultados», el calendario para el server, las claves y la simulación de los servers, donde se elige qué tan seguido falta la gente.
- Al que quedó solo y a sus rivales ya no les llegan las claves de los partidos que no se van a jugar.

**Torneo: la final es al mejor de 3 (`torneo.js`, `torneo/configurar.js` y `torneo/server/torneo.py` en `ultimo-round`; `api/_lib/torneo.js`)**
- Lo decidió Enrique. Son hasta 3 partidos a 10 rounds, cada uno en un mapa distinto. Gana la pareja que gana 2.
- Cambian las reglas, «Cómo se juega», el calendario (la final parte a las 21:35 y tiene reservado hasta las 23:00), las simulaciones, los resultados y el marcador a mano (2-0 o 2-1).
- Modo torneo: entre un partido y otro cambia el mapa, no sale nadie y la clave es la misma. Instalado en los 4 servers el 29-12 a las 13:00; parte con el reinicio de las 03:50.
- Falta rehacer la escena de la final en el video.

**Torneo: las reglas de la calibración calzan con `!calibracion` (`torneo.js` en `ultimo-round`)**
- Decían que había que ganarle al bot en los niveles 3, 6 y 9. El comando baja un nivel si pierdes y se pasa al ganar en 3 niveles distintos, con un solo intento. Enrique aprobó el texto nuevo.

**Torneo: emparejar por skill o por ELO (`torneo.js?v=41`, `torneo/configurar.js?v=2` en `ultimo-round`; `api/_lib/torneo.js`)**
- Lo pidió Enrique. En la administración, «Emparejar por» ya no tiene «Fuerza en el Simulador»: quedan Skill (por defecto) y ELO. Con ELO, quien no tiene ELO cuenta con su skill. El tope por pareja sigue siendo de skill.
- Lo que quedó guardado con la fuerza pasa a skill. Las reglas públicas dicen con qué se comparan las parejas.

**Torneo: los dos videos en la página (`torneo.js?v=40`, `torneo.css?v=26`, `torneos.html` y `torneo/administracion.html` en `ultimo-round`; `videos/` en `delta9quake-recursos`)**
- Lo pidió Enrique. «Así se juega el torneo» (3:15) sale en la pestaña El torneo de `/torneos`, debajo de la inscripción. «Los servers en modo torneo» (3:00) sale en Ayuda admins, que solo ven los administradores.
- Cada uno tiene botones para saltar a una parte. El video se baja recién cuando alguien lo pone.

**Torneo: reglas del server al día y arreglo del modo torneo (`torneo.js?v=39` y `torneo/server/torneo.py` en `ultimo-round`)**
- Lo pidió Enrique: las reglas de `/torneos` estaban desactualizadas. Las del server van ahora juntas en la caja «Reglas en el server», con ready, mano a mano, sin votaciones y salida al terminar. «Sin datos» habla de la calibración (niveles 3, 6 y 9) en vez de la prueba de 4 partidas.
- Modo torneo: en el ensayo del lunes, un partido del Privado terminó 10-8 y no se registró. A minqlx le llegó un dato dañado, se reconectó y perdió el aviso del final. Ahora el resultado se toma también del mensaje original del juego, sin contarlo dos veces.
- `!torneo lunes` se apaga solo si el mapa no acepta bots, en vez de pedirlos sin parar.

**Torneo: 35 minutos por partido (`torneo.js?v=38` en `ultimo-round`)**
- Lo pidió Enrique, para contar los 10 minutos de espera por si alguien se atrasa. Antes eran 25. Cambia en las reglas, el calendario y los ajustes; a los admins que tenían 25 guardado se les pasa a 35 una sola vez.
- Con 60 jugadores y los 4 servers, los grupos parten a las 21:00, 21:35, 22:10 y 22:45. Son 15 partidos en 16 lugares: si falta un server, 3 por noche pasan al viernes de recuperación.

**Torneo: aviso al celular 10 minutos antes de cada partido (`api/_lib/avisos.js`, `api/_lib/push.js`, `api/_lib/chat.js`, `api/_lib/torneo.js`, `sw.js`, `chat.js` v10; `inscripcion.js` v11, `torneo.js` v37, `torneo.css` v25 y `torneo/server/avisos_chat.py` en `ultimo-round`)**
- Lo pidió Enrique: el que no tenía la página abierta no se enteraba de su clave. Ahora le llega «Tu partido es a las 22:15 · Multi-Mod 2», aunque la tenga cerrada. La clave no va en el aviso: se ve al tocarlo, en el chat.
- El reloj son los 4 servers: `avisos_chat.py` le pregunta a la web y ella entrega las claves que ya tocan, con el server vacío o con gente. Con uno abierto basta y a cada jugador le llega una vez. Si ninguno contesta, sale cuando el jugador abre la página, como antes.
- Al inscribirse, `/torneos` ofrece «Activar avisos» y manda uno de prueba. En «Inscritos reales» los admins ven quién los tiene. Al mandar una clave a mano, la página dice a quiénes no les va a sonar.
- Si los partidos se mandan con menos de 10 minutos, las claves que ya tocan salen enseguida.
- En Quake no sale nada de esto: ahí solo van mensajes entre personas.
- Chat: en las claves, una «x» entre números se veía como «×». Corregido.

**Torneo: pestaña «Configurar torneo» (`torneo/configurar.js`, `torneo.js?v=36`, `torneo.css?v=24` en `ultimo-round`; `api/_lib/torneo.js`)**
- Lo pidió Enrique. Junta en una sola pestaña los ajustes del torneo de enero, que estaban en Reglas, y las fechas de sus simulaciones.
- También se arman torneos futuros: 1v1 a 8v8, por sorteo o con clanes armados, todos contra todos, grupos o llaves, de 1 a 14 días. Trae 4 plantillas, dice si cabe en el horario y simula el torneo entero.
- Se guardan para todos los admins (Redis `d9:torneo:configs`, máximo 40). No tocan la inscripción ni el torneo de enero.
- Por ahora solo se preparan y simulan: la inscripción pública y los servers siguen siendo solo 2v2.

**Avisos de mensajes privados con la página cerrada, y dentro de Quake (`api/_lib/push.js` y `sw.js` nuevos, `manifest.webmanifest`, `chat.js` v9, `api/_lib/chat.js`, `api/_lib/online.js`; `torneo/server/avisos_chat.py` en `ultimo-round`)**
- Lo pidió Enrique. En «Privados» se activa «Avisarme si me escriben»: llega «kikedread quiere comunicarse contigo» al PC o al celular, con el botón Responder que abre esa conversación (`/?privado=<código>`).
- No se hizo por Steam: Valve no permite manejar cuentas con bots, y el bot tendría que ser amigo de cada jugador.
- En los servers sale en el chat del juego, solo a esa persona: `<SERVER> kikedread quiere comunicarse contigo desde el chat de delta9quake.com`. Va en Multi-Mod, Multi-Mod 2, Multi-Mod 3 y Privado. En Bot Training no. Los bots y los mensajes automáticos del torneo no cuentan.
- Dice quién escribe, nunca qué. Máximo uno cada 10 minutos por conversación, ninguno si la persona tiene la página a la vista o bloqueó a quien escribe.
- No hay que configurar nada en Vercel: la llave que firma los avisos sale de `SESSION_SECRET`. Quake usa la clave del servidor online (`X-D9-Clave`).
- En iPhone funciona solo con la página agregada a la pantalla de inicio (por eso el manifiesto).

**Chat: el logo de Delta 9 de arriba, casi al doble (`chat.js` v9, `img/thc-icon-224.webp`)**
- Lo pidió Enrique: se veía muy chico.

**Portada: el cartel de la Temporada 1 del Bot Training, más alto y animado (`temporada.js` nuevo, `index.html`)**
- Lo pidió Enrique. A la derecha, un jugador sube los 12 escalones y enciende la insignia de cada uno mientras D-AI-bot9 lo estudia desde arriba; al llegar lo vence y parte otro personaje.
- A la izquierda, una barra muestra cuánto va de la temporada y «Entrar al desafío» pasa a ser un botón.
- La escena se detiene fuera de pantalla y queda quieta con «reducir movimiento» o ahorro de datos. `personajes.js` se baja una sola vez para este cartel y la Torre (`window.D9PJ`).

**Torneo: fechas y horarios de las simulaciones (`torneo.js?v=35`, `torneo/administracion.html` en `ultimo-round`)**
- Lo pidió Enrique. En «Simulaciones › Fechas y horarios» se cambia la fecha de cada uno de los 7 días, la hora del primer partido, el último inicio en grupos, el final de la noche y los minutos por partido.
- Vale solo para las simulaciones de ese navegador. El torneo real, sus reglas y Ajustes no cambian: al llevar la lista real al sorteo vuelven sus fechas.
- «Inscribir 60 jugadores» ahora dice «Inscribir jugadores».

**Torneo: la clave de cada partido llega por el chat, y Chat, Discord y Reclutamiento en todas las páginas (`api/_lib/avisos.js` nuevo, `api/_lib/chat.js`, `api/_lib/torneo.js`, `chat.js` v8, `discord.js` v6, `coach.html`; `torneos.html`, `torneo/administracion.html`, `simulador/simulador.html`, `torneo.js` e `inscripcion.js` en `ultimo-round`)**
- Lo pidió Enrique. «Torneo Δ9» le manda un privado con la clave a cada uno de los 4 que juegan, 10 minutos antes. Un admin la puede mandar en el momento con «Enviar clave».
- No hay tarea cada minuto en Vercel gratis: la entrega sale cuando la página del jugador avisa que está abierta (cada 1 o 2 minutos). Si no tiene ninguna página del sitio abierta, le llega al volver, hasta 25 minutos después de la hora.
- Al que quedó fuera por no llegar no le llegan más claves. Quitar el sorteo borra las claves mandadas.
- Los botones faltaban en el torneo, su administración, el Coach y el Simulador (en estos dos, solo Discord y Reclutamiento). No salen mientras se juega.

**Servers en modo torneo: al terminar un partido salen los que jugaron (`torneo/server/torneo.py` en `ultimo-round`, falta instalarlo en el PC de los servers)**
- Lo pidió Enrique. La clave cambia al terminar el partido y, a los 15 segundos, quedan solo los admins y los 4 que vienen. Si el partido anterior se alarga, no se corta.

**Torneo: enlace de ensayo para invitados (`api/_lib/torneo.js` y `sesion.js`; `torneos.html`, `torneo.js`, `inscripcion.js` y `torneo.css` en `ultimo-round`)**
- Lo pidió Enrique. Un admin crea el enlace en «Inscritos reales › Lista de prueba» y sus invitados se inscriben sin ser admins. Usa la lista de prueba: no se mezcla con la inscripción real ni se ve en `/torneos`.
- El enlace deja de servir a los 10 días o cuando un admin lo apaga. No da permisos de admin.
- En el ensayo todo el torneo se juega en una noche, desde la hora que se elija. Al llevar la lista real vuelven los ajustes del torneo.
- `sesion.js`: al entrar o salir de Steam desde el menú de arriba, la página del ensayo no pierde su código.

**Torneo: 4 servers, se suma el Multi-Mod 3 (`torneo.js?v=33` en `ultimo-round`)**
- Lo pidió Enrique. El calendario, la simulación, los ajustes y las reglas usan Multi-Mod, Privado, Multi-Mod 2 y Multi-Mod 3. Con 60 jugadores son 15 partidos por noche de grupos (4, 4, 4 y 3) y el último parte a las 22:15.
- A los admins que ya tenían guardados los 3 servers de antes se les suma el cuarto una sola vez. Si alguien lo saca en Ajustes, se respeta.

**Multi-Mod 3, 27965, en la lista de servers (`api/servers.js`, `live.js?v=17`, `index.html`, `stats.html`)**
- Lo pidió Enrique. Es el server de reserva del torneo, que se prende y se apaga. Con `soloArriba: true` sale en la portada y en la barra solo mientras responde; apagado no aparece, en vez de salir como OFFLINE.
- No hay que tocar nada al subirlo o bajarlo. Por eso no va en las listas de respaldo de `live.js` y `livebar.js` (las que se usan cuando no hay datos en vivo).

## 2026-12-28

**Torneo: herramienta de parejas nuevas (`api/_lib/torneo.js`; `torneo.js`, `inscripcion.js` y `torneo.css` en `ultimo-round`)**
- Lo pidió Enrique. En «Resultados» de la administración se marca quién no llegó: queda fuera, su partido se pierde por W.O. y su compañero espera en «Jugadores solos».
- La página propone parejas entre los que quedaron solos, o con un suplente si no hay otra que respete el tope. Al confirmar cambian las parejas, el calendario y la tabla de `/torneos`.
- El sorteo publicado no se modifica, así que se puede seguir comprobando con su semilla. Los cambios se muestran aparte y el último se puede deshacer.
- Con una pareja nueva hay que descargar de nuevo el calendario para el server y mandar las claves otra vez.
- El que no llegó sale de `inscritos` en ese calendario: al reemplazarlo en el PC de los servers, ya no puede entrar.

**Torneo: «Cómo se juega» por etapas en Calendario, y ningún partido de grupos después de las 23:00 (`torneo.js` y `torneos.html` en `ultimo-round`)**
- Lo pidió Enrique. `/torneos#calendario` explica las 6 etapas con sus fechas (inscripción, sorteo, grupos, recuperación, octavos y cuartos, semifinales y final), cuántas parejas siguen en cada una, un grupo de ejemplo, los cruces, un partido paso a paso y qué pasa si alguien no llega.
- Marca sola la etapa en curso. Con el sorteo hecho queda plegado arriba del calendario.
- Horario: en cada sorteo quedaban 2 partidos de grupos a las 23:05, y la regla dice que lo que no empieza antes de las 23:00 pasa al viernes. Ahora se reordenan y, con 60 jugadores y 3 servers, el último parte a las 22:40. Si con los servers elegidos no se puede, la administración avisa cuántos hacen falta.

**Torneo: reglas de «Si alguien no llega a jugar» (`torneo.js` en `ultimo-round`)**
- Lo pidió Enrique: el que no llega queda W.O. y su compañero forma pareja nueva con otro que también quedó solo. Ya no es borrador.

**Torneo: el arte de Estadísticas en todas sus páginas (`torneo.css`, `torneo.js`, `inscripcion.js`, `torneo/perfil.js` y `torneo/perfil.css` en `ultimo-round`)**
- Lo pidió Enrique. `/torneos` y `/torneo/administracion` usan las mismas pestañas, tablas, tarjetas, letras y hexágonos de skill que `stats.html`.
- Al tocar un jugador se abre su perfil sin salir del torneo: sus números, su hexágono, sus armas y medallas, su pareja, su grupo y sus partidos. «← Volver» deja la página en la misma pestaña y a la misma altura. También lo tienen quienes solo están en QuakeClub.
- Los partidos se ven como en Partidas: rojo a la izquierda y azul a la derecha.
- Las fotos de Steam salen de `stats.json` y, para los miembros, de `/api/steam/avatars`, igual que en `stats.html`.
- El dibujo del perfil es una copia del de `stats.html`: si cambia aquí, hay que copiarlo allá.

**Torneo: las inscripciones cierran solas el domingo 10 de enero a las 21:00 (`api/_lib/torneo.js`, `index.html`; `torneos.html`, `inscripcion.js` y `torneo.js` en `ultimo-round`)**
- Lo pidió Enrique. La hora está en `CIERRA` de `api/_lib/torneo.js` y se muestra en `/torneos`, en las reglas y en la portada.
- La portada pasa sola de «¡Inscripciones abiertas!» a «Inscripciones cerradas» y, desde el lunes 11 a las 21:00, a «El torneo ya partió».
- Un admin puede cerrar antes o reabrir después de esa hora. Si reabre, queda abierta hasta que la cierre a mano.

**Torneo: mismo fondo, encabezado y login que Estadísticas (`sesion.js` v5, `stats.html`, `api/steam/me.js`, `api/_lib/admins.js`; `torneos.html`, `torneo.css` y `torneo/administracion.html` en `ultimo-round`)**
- Lo pidió Enrique. En las páginas del torneo el menú de arriba solo lleva a la portada y el logo va al inicio del torneo.
- A los admins del torneo, el menú de su perfil de Steam les muestra Configuración del torneo, Simulación y Ayuda admins, en todas las páginas. La lista de admins está ahora en `api/_lib/admins.js`.

**Torneo 2v2: parte el lunes 11 de enero de 2027 (`torneos.html` y `torneo.js` en `ultimo-round`)**
- Lo pidió Enrique. La fecha sale en la portada, arriba en `/torneos`, en las reglas y en el calendario. Se cambia en `INICIO` de `torneo.js` y en los textos de `torneos.html` e `index.html` (portada).
- El calendario usa los tres servers que están andando: Multi-Mod, Privado y Multi-Mod 2. Con 60 jugadores alcanzan. El Multi-Mod 3 se suma cuando Enrique lo suba, en Reglas › Ajustes.
- Las fechas se muestran siempre en hora de Chile, también para quien mira desde otro país.

**Multi-Mod 3 (27965), server de reserva del torneo: preparado y apagado (PC del clan, `C:\Delta9_prueba\servidor_4`)**
- Lo pidió Enrique: listo para subirse, pero solo cuando él diga. Es una copia del Multi-Mod con el modo torneo. Se abre con `SUBIR.bat` y se cierra con `BAJAR.bat` (ver su `LEEME.txt`).
- `SUBIR.bat` cambia `iniciar_delta9.bat`, `estado.ps1` y el firewall. Mientras esté apagado, nada de eso cambia.
- El nombre lo puso Enrique; la carpeta sigue llamándose `servidor_4`. En el calendario del torneo y en `qlx_torneoServer` va igual: «Multi-Mod 3».
- El publicador ya lo conoce como «Multi-Mod 3» (`armar_web.py`, `bot_web.py`, `demos_web.py`, `jugadas_web.py`, `mapas_auto.py`; respaldo en `delta9-web\respaldo-2026-12-28-servidor4`).
- Al subirlo falta en el sitio: `api/servers.js`, `live.js`, `livebar.js`, el color en `stats.html` (donde dice `Amistosos|Multi-Mod 2`) y sumarlo en `HORARIO.servers` de `torneo.js` (`ultimo-round`).

## 2026-12-27

**Torneo 2v2: página pública y administración (`vercel.json`, `api/jugar.js`, `sitemap.xml`; `torneos.html`, `torneo.js` y `torneo/administracion.html` en `ultimo-round`)**
- Lo pidió Enrique. `/torneos` es pública: cuenta regresiva, reglas, cómo se sortean las parejas y una clase corta del skill. Sin simulaciones ni ajustes. `/torneo` lleva ahí.
- `/torneo/administracion` tiene las simulaciones y los ajustes. No está enlazada y se abre solo con la sesión de Steam de los `ADMINS` de `api/_lib/torneo.js`. Va en ese archivo para no sumar otra función.
- La administración tiene la pestaña «Simulaciones», con todas las pruebas del torneo juntas.
- Resultados: en la administración se marca un W.O., un W.O. doble o se corrige un marcador. Manda sobre lo de Estadísticas y rehace las llaves si cambia quién pasa.
- Sorteo público: un admin lo publica desde Parejas y todos ven las parejas, el calendario, las tablas y las llaves en `/torneos`. Los resultados salen de `stats.json` y quedan guardados en la base. Las claves nunca van ahí.
- Inscripción real con Steam (`api/_lib/torneo.js`, `inscripcion.js` en `ultimo-round`): abre sola el 4 de enero a las 00:00. Cada uno se inscribe con su sesión; los admins ven la lista en «Inscritos reales», ponen skill, quitan y cierran. `/torneos?prueba=1` es para probar, solo admins.
- Regla nueva: a los servers se entra con clave, solo admins e inscritos, y la clave cambia en cada partido.
- La clave la cambia el plugin `torneo.py` (modo torneo, en `ultimo-round/torneo/server`; instalado en Multi-Mod, Multi-Mod 2 y Privado). Lo enciende un admin con `!torneo on`.
- Se manda desde la administración, pestaña Torneo, «Mandar a los jugadores» (`api/_lib/torneo.js`, `accion: 'partidos'`). Cada uno ve sus partidos en `/torneos` con su sesión de Steam, y la clave solo el día del partido. No la ve nadie más.
- Mapas: uno por fecha de grupos y uno por fase de las llaves, el mismo para todas las parejas. Se sortean con la semilla entre los 10 de Clan Arena más jugados en el Multi-Mod (`MAPAS` en `torneo.js`; se cambian en Reglas › Ajustes). El server lo pone solo al llamar el partido y cada jugador lo ve junto a su clave.
- Admins de la administración: Enrique y Mike (`ADMINS` en `api/_lib/torneo.js`, por huella `sh`).
- Pestaña nueva «Ayuda admins» en `/torneo/administracion`: la noche paso a paso, los comandos y qué hacer en cada problema.

**Portada: cuenta regresiva del torneo 2v2 (`index.html`)**
- Lo pidió Enrique. Va arriba de «Temporada 1» y cuenta hasta que abren las inscripciones: lunes 4 de enero, 00:00 hora de Chile.
- Al llegar a cero cambia sola a «¡Inscripciones abiertas!». La hora se cambia en `data-abre` (aquí y en `torneos.html`) y en `ABRE` de `torneo.js`. El botón lleva a `/torneos`.
- El arte es del afiche del torneo (`img/torneo-2v2.webp`): va completo arriba, sin sombra ni texto encima, y el reloj en una franja abajo.

**Ranking: solo récords positivos (`stats.html`)**
- Lo pidió Enrique. Salen «Récord de muertes» y «Peor daño». Quedan 8: más kills, mayor daño, más medallas, mejor MVP (el MVP con más score), mejor precisión (con 1.000 de daño o más), más daño por ronda (partidas de CA de 8 rondas o más), más Impressive y más veces MVP.
- Cada uno lleva a su partida; «Más veces MVP» lleva al perfil. En un modo con menos de 10 partidas no se muestra la sección.
- Cuentan todas las partidas guardadas de los servidores Delta 9 sin bots (hoy 213 de CA), no solo las 60 de `stats.json`: un récord ya no se pierde cuando su partida sale de la lista. Nada es de QuakeClub. Si empatan, queda quien lo logró primero.
- Los calcula `armar_web.py` (PC del clan) y van en `stats.json` → `records`; las partidas de esos récords, en `records.json`, que se pide solo al abrir una que ya no está en `stats.json`. Ver `DATOS.md`.
- «Récord de daño en un match», del Resumen, usa el mismo dato.

**Menos descargas repetidas (`bot.html`, y `jugar.html` y `simulador.html` en `ultimo-round`)**
- Bot Training bajaba `stats.json` completo en cada visita (77 KB). Ahora el navegador pregunta si cambió y, si no, usa el que ya tiene. Los datos siguen saliendo al día.
- «Jugar online» y el simulador piden la misma versión de `sonido.js`, `chat.js` y `livebar.js` que el resto de la página, así que no se bajan dos veces.

## 2026-12-26

**Servidor nuevo: Multi-Mod 2, 27964 (`api/servers.js`, `live.js?v=16`, `livebar.js`, `stats.html`)**
- Lo pidió Enrique. Es una copia del Multi-Mod (27962) y va segundo en la lista de servidores.
- Sus partidas salen como «Multi-Mod 2» y cuentan igual que las de Amistosos para el ranking y los tipos de jugador. «Ver partida», el Coach y la mejor jugada salen de sus demos, como en el Privado.

**Lista de servidores en horizontal (`index.html`, `live.js`)**
- Una fila por servidor: nombre y dirección, mapa y cupos, quién está jugando, últimas 3 partidas y «Entrar». En computador pasa de unos 980 a 330 px de alto; en celular, de 1.750 a 810.
- Tocar la dirección la copia, como antes. La hora y el MVP de cada partida, y el nombre completo del servidor, salen al pasar el mouse.

**«Entrar al servidor» de la portada lleva a la lista de servidores (`index.html`, `live.js`)**
- Antes abría Steam directo en el Multi-Mod. Ahora baja a «Únete a la arena» y cada uno elige a cuál entrar. Los botones de cada servidor siguen abriendo Steam.

**Partidas en Delta 9 y en QuakeClub, las dos juntas (`stats.html`)**
- Lo pidió Enrique. Vuelve al ranking la columna «Partidas QC», al lado de «Partidas Δ9»; en celular van las dos bajo el nombre. En el perfil, las de QuakeClub salen bajo el ELO. Miembros ya mostraba las dos.
- Es solo la cantidad de partidas: los demás números siguen siendo únicamente de los servidores Delta 9.

**En el ranking y los perfiles, de QuakeClub quedan solo el ELO y el skill (`stats.html`)**
- Lo pidió Enrique. Ganadas y perdidas, % de victoria, daño, K/D, precisión, armas, medallas y forma salen únicamente de los servidores Delta 9 (`stats.json`).
- Los jugadores del ranking que todavía no juegan aquí muestran ELO y skill, 0 partidas y «—» en el resto. Se les quita la etiqueta verde «QuakeClub», y sale la columna «Partidas QC».
- Las partidas de QuakeClub del perfil (`externas/partidas.json` con `suma`) siguen en su lista, con la etiqueta, pero ya no suman a sus números. El skill y los puestos no cambian.

**Partidas jugadas en Delta 9, en el ranking y en el perfil (`stats.html`)**
- Lo pidió Enrique. El ranking tiene la columna «Partidas Δ9» (se puede ordenar por ella) y, en celular, el número va también bajo el nombre. En el perfil es una casilla nueva: las del modo elegido y, abajo, el total de todos los modos.
- Sale de `matches` de `stats.json`, que cuenta todas y no solo las que se ven en el historial. No cuenta las de bots.
- En celular, las casillas del perfil cambian de orden para que quepa la nueva.

**Una partida cuyo detalle llega después ya no se ve incompleta (`stats.html`, `coach.html` y `simulador.html` en `ultimo-round`)**
- Si alguien abría una partida antes de que se publicara su `rounds/<id>.json`, el navegador guardaba el «no existe» 1 hora, y hasta 1 semana lo mostraba una vez más: sin round por round ni repetición real. Podía pasar con las 5 del Privado del 25-12.
- Los archivos de `rounds/` se piden sin `?v=`: el navegador pregunta cada vez y, si no cambiaron, no los vuelve a bajar.

**El ranking muestra 50 jugadores y se alarga con un botón (`stats.html`)**
- «Ver más jugadores» trae 50 más (`NRANK`). El orden, los puestos y los récords se calculan igual, con todos.
- El buscador sigue buscando entre todos, también los que no están a la vista.

**El ranking de CA suma a los jugadores de QuakeClub que todavía no juegan aquí (`stats.html`, `comunidad.json`, y `comunidad_web.py` en el PC del clan)**
- Son los del ranking de Clan Arena de QuakeClub, con permiso de Forest. No tienen perfil: cuando juegan en nuestros servidores pasan solos a la lista normal.
- Su skill, daño, K/D, precisión, armas y forma salen de sus últimas 50 partidas allá (o las que tengan); ELO, G–P y partidas, del ranking de QuakeClub.
- Se miden contra los jugadores de `stats.json`, sin entrar a la comparación: el skill de los demás no cambia. Tampoco entran a kpis, récords, armas ni miembros.
- El puesto en CA cuenta también las rondas de QuakeClub que ya usa el skill (con 10 o más aquí). Si no, alguien que nunca vino tendría puesto y uno que recién llega no.

**Mapa ts_ca1 («Fly on Rocket») en la partida de QuakeClub, y la lista de mapas siempre al día (`simulador.html`, en `ultimo-round`)**
- El PC del clan ya dibujó ts_ca1: la partida 900004 se ve con el mapa real y en primera persona, y el mapa queda en la lista del simulador.
- El navegador guardaba `mapas/indice.json` hasta 1 hora, así que un mapa recién publicado seguía saliendo como piso simple. Ahora el simulador pregunta cada vez si la lista cambió; si no cambió, no la vuelve a bajar.

**Servidor Privado: Ver partida, Coach, mejor jugada y round por round (`rounds/`)**
- Las partidas de Clan Arena del Privado ya tienen lo mismo que las de los otros servidores, y también cuentan para Agilidad. Entran las 5 del 25-12 (deadandgone, thunderstruck, campgrounds, overkill y hiddenfortress).
- Salen de las demos que graba el propio servidor, una por jugador. Las lee `demos_web.py` (PC del clan, junto a `rounds_web.py`). No cambia nada en el servidor ni en las páginas.
- Comparado con 2 partidas de Amistosos que tenían grabación y demos: los 36 rounds dan el mismo ganador, las mismas kills y las mismas armas. En las 5 del Privado, kills, muertes y daño hecho calzan con el total oficial (el telefrag se suma aparte).
- La medalla Accuracy no va en el detalle por round de estas partidas: la demo y las estadísticas del juego se la dan a jugadores distintos.

**Coach Δ9: la pizarra marca lo bueno y lo malo sobre la grabación real (`coach.html`, `coach.js?v=9`)**
- Lo pidió Enrique, en vez de la jugada simulada. Cada round muestra hasta 5 momentos, en verde (bien) o rojo (mal): vengar, pegar de a dos, primera kill, apretar con ventaja, arma justa, caer solo, nadie ayuda, apoyo tapado, el rival se va vivo, esperar con ventaja, arma equivocada. En 1 contra 1: quién pega primero, la vida a los 5 s, el arma y cómo termina.
- En cada momento el video baja a cámara lenta (no se detiene) y dibuja trazos a mano sobre el mapa: círculos, flechas, segundos de distancia. Nadie se mueve distinto de como se movió. La letra es Kalam (licencia OFL, `fonts/kalam-700.woff2`).
- Los momentos salen en la lista del round y en la barra de tiempo; al tocarlos, el video va ahí. «Ver sin pizarra» lo pasa de corrido.
- El cálculo está en `D9COACH.momentos` (`coach.js`); los textos y el dibujo, en `coach.html`.

**Coach Δ9: se quita «Lo que debieron hacer» (`coach.html`, `coach.js?v=9`)**
- Lo pidió Enrique. Salen el botón, la jugada simulada y el texto de cada round. Queda solo lo que pasó de verdad: la grabación, el diagnóstico, los duelos, los dúos y el plan. Los 1 contra 1 mantienen «Para la próxima» (consejos de arma y distancia).
- Se borró el código que solo servía para eso (`ideal`, `guion`, `correr` en `coach.js`), y el Coach ya no carga `pisos.js`. Si algún día se quiere revisar, está en el commit 26f1706.

**Score de cada jugador en las partidas (`stats.html`, y `armar_web.py` en el PC del clan)**
- La lista de Partidas y el detalle muestran el «Score» de cada jugador: el puntaje del marcador del juego, no uno calculado. El server ya lo guardaba en todas las partidas; `armar_web.py` ahora lo manda en `score`.
- Junto al nombre de cada equipo sale su marcador con GANÓ, PERDIÓ o ABANDONÓ.
- En celular, la lista esconde la precisión para que quepa el score; sigue en el detalle.
- Si una partida no trae `score`, la columna no aparece.

**Coach Δ9: el avatar que eligió cada jugador (`coach.html`, `coach.js?v=8`)**
- El Coach dibujaba siempre el avatar por defecto. Ahora pide los elegidos a `/api/personaje`, igual que el simulador; si demora más de 2,5 s, abre con los de siempre.
- En «Lo que debieron hacer», el que no ve al rival cuando empieza la pelea primero se corre a un lugar cercano desde donde sí. Las jugadas en que uno de los dos casi no lo veía bajan de 31 a 21, de 481.

**Coach Δ9: el compañero se para donde también ve al rival (`coach.js?v=7`)**
- En «Lo que debieron hacer», si el compañero que espera o el que llega a apoyar no veía al rival, se corre a un lugar cercano desde donde sí. Las jugadas en que uno casi no lo veía bajaron de 37 a 31, de 481.

**Partidas de QuakeClub en el perfil (`simulador.html`, `stats.html`, `externas/partidas.json`, `coach.html`)**
- Entran las 5 partidas de CA que kikedread jugó esta noche en QuakeClub (CA #2): quarantine, campgrounds, ts_ca1, overkill y trinity. Llevan la etiqueta verde «QuakeClub» y enlace a la partida original.
- Salen solo en el perfil del jugador. No van en «Partidas», «Últimas partidas» ni en la lista de partidas reales del simulador (ahí siguen solo las externas con grabación).
- Campo nuevo `suma`: las huellas de los jugadores a quienes esa partida les cuenta en el perfil (ganadas y perdidas, kills, muertes, daño, precisión, armas, medallas y últimas 5). Lo suma el navegador (`sumarExternas`), así que `stats.json` no se toca.
- No entran a récords, líderes por partida, MVP de la semana ni kpis. Tampoco cambian el skill: ese ya usa las últimas 100 de QuakeClub y contarlas aquí las duplicaría.
- **Repetición real de las 5** (`externas/900002-mov.json` a `900006-mov.json`), hechas con las demos de kikedread: movimientos, disparos, daño, kills y medallas. Se abren con «▶ Ver» en su historial o «Ver la repetición real» en el detalle. La demo vio entre el 95 y el 98 % de lo que hicieron los 20 jugadores; el resto es estimado y sale medio transparente.
  - Dentro de los rounds, marcador, kills y muertes calzan con QuakeClub. El daño sale de la vida y el escudo de cada uno; a quién se le anota cada golpe es estimado cuando pegan varios a la vez.
  - quarantine parte en el round 4 (`ini`: marcador al empezar; `desde`: primer round grabado), porque entró con la partida empezada.
  - ts_ca1 («Fly on Rocket») no está en los servidores: el PC del clan lo bajó aparte de Steam Workshop (597920398) solo para dibujarlo en la web. Con `rounds/mapas/ts_ca1.json`, `mapas_auto.py` hace su imagen y su 3D cuando no hay nadie jugando; desde ahí se ve con el mapa real y en primera persona, y entra a la lista de mapas del simulador. Hasta entonces se ve el piso simple que viene en la grabación.
- El Coach y la lista del simulador no muestran las externas con `suma`.
- Las grabaciones de `externas/` se piden **sin `?v=`**: con él, un 404 queda guardado 1 hora en el navegador, y a quien abrió la partida antes de que se subiera la grabación le seguía saliendo la recreación.
- De las medallas de QuakeClub solo van Impressive y Excellent: las demás vienen repetidas igual para todo el equipo.

## 2026-12-25

**Detalle de la partida: el resultado sale una vez por equipo (`stats.html`)**
- Se quita la columna «Resultado», que repetía GANÓ o PERDIÓ en cada jugador. Ahora va junto al nombre del equipo, con su score, también en el que perdió.
- En RA3 y todos contra todos la columna se mantiene, porque ahí el resultado es de cada jugador.

**Coach Δ9: el round ya no se corta en la primera muerte y nadie se queda parado (`coach.html`, `coach.js?v=6`)**
- «Lo que pasó» corre hasta que termina el round (antes paraba 1,75 s después de la muerte clave). Al pausar y seguir, continúa donde quedó.
- «Lo que debieron hacer»: cada jugador tiene su recorrido completo (`armaGuion`). El que espera se cubre y vuelve, en la pelea se mueven de lado a lado, los demás compañeros van a apoyar y los otros rivales se cubren. Antes el que esperaba y el que ayudaba pasaban quietos el 35 y el 41 % del tiempo; ahora el 5 %, y en las partidas reales es el 7 %.
- Al caer el rival la jugada sigue: van juntos por el próximo. Si el rival ya estaba encima, se muestra que se defiende mientras llega el apoyo, o que se devuelve con su compañero.
- Los dos lados pierden vida en la simulación.

**El simulador y «Jugar online» pasan al proyecto del juego RPG (`vercel.json`, `api/jugar.js`)**
- `simulador.html`, el juego (antes `api/_beta/jugar.html`) y su motor viven ahora en el repo `ultimo-round`, carpeta `simulador/`. Las direcciones no cambian: el sitio los pide allá.
- Siguen aquí la sesión de Steam, `stats.json`, `rounds/`, `img/`, todo `/api/` y lo que comparten varias páginas (`personajes.js`, `nivel.js`, `skill_qc.js`, `jugadas.js`, `torre.js`). Los mapas y las voces siguen en `delta9quake-recursos`.
- Un cambio del simulador ya no hace una copia nueva de todo el sitio en Vercel. Si toca los dos repos, se publica primero el que agrega lo nuevo.
- Las entradas anteriores que nombran esos archivos se refieren a cuando estaban aquí; su historia sigue en este repo.

**Los mapas repetidos ya no se copian en cada despliegue (`.vercelignore`, `mapas/indice.json`)**
- Al sacar `mapas/` de este repo, el dibujante automático del PC del clan creyó que faltaban los 54 mapas y los volvió a subir, tres por hora. Cada despliegue volvió a pesar 58 MB y el espacio de Vercel llegó a 9,82 de 10 GB.
- `.vercelignore` nombra los 216 archivos que ya sirve `delta9quake-recursos`: siguen en GitHub, para que el dibujante no los rehaga, pero Vercel no los copia. Cada despliegue queda en unos 24,5 MB.
- 19 de esas imágenes habían quedado distintas a las de recursos, y en Servitude y Repent el piso salía gris, sin textura. Vuelven las buenas, y `mapas/indice.json` vuelve a las medidas de esas imágenes (asylum, campgrounds, overkill y trinity).
- **No borrar `mapas/` ni `.vercelignore`.** Un mapa nuevo se publica solo desde aquí. Si se rehace uno que está en la lista, hay que subirlo a `delta9quake-recursos` o quitar sus 4 líneas de `.vercelignore`.
- En Vercel, las versiones antiguas de este proyecto se guardan 1 día (antes 1 semana). Siempre quedan las 3 últimas.

**Simulador: las medallas se suman en una fila y ya no se pisan (`simulador.html`)**
- Antes cada medalla se escribía en grande sobre el jugador y, si salían dos o más juntas, quedaba una encima de otra. Ahora se van sumando en una fila con su ícono, y debajo el nombre y quién la ganó, con el color de su equipo (`medalla` y `pintarMedallas`). Cada una dura 4 segundos; si el mismo jugador la repite, suma x2, x3.
- La fila va abajo al centro, donde menos tapa la pelea. En primera persona sube bajo el nombre del mapa (en celular, justo sobre el tablero de vida).
- Usa los íconos de Estadísticas (`img/medalla_*.png`), también en la lista de cada equipo. Holy shit, Multi kill, Dominating, Unstoppable y Godlike no tenían: se dibujaron para el sitio (`MED_DIBUJO`).

**Skill en las partidas, una sola vez en el ranking y ranking ordenado por skill (`stats.html`)**
- «Partidas»: cada jugador muestra su insignia de skill al lado del nombre, como ya pasaba en el detalle. En el celular ahí se oculta el ícono de tipo de jugador para que el nombre se lea.
- «Ranking»: el skill salía junto al nombre y en su columna. Ahora sale una vez: en el computador, en la columna; en el celular, junto al nombre, porque la columna quedaba fuera de la pantalla.
- El ranking parte ordenado por skill (antes, por ELO) y el título dice por qué está ordenado. En los modos donde nadie tiene skill (CTF y Duel) sigue partiendo por ELO.

**Coach Δ9: «Lo que debieron hacer» es una jugada completa, y barras de vida a los costados (`coach.html`, `coach.js?v=5`)**
- La jugada se cuenta por pasos, con un letrero abajo: uno espera, el otro parte, entran juntos y cae el rival. Antes el que ayudaba se quedaba congelado al llegar, el que moría igual se asomaba solo y al final la imagen saltaba hacia atrás (`guion` y `correr` en `coach.js`).
- Los movimientos salen de los recorridos reales; las corridas nuevas doblan suave, parten de a poco y saltan. Cada uno dispara con el arma de esa distancia y los que no participan se ven tenues.
- Si un compañero ya tenía al rival a la vista, no lo manda a moverse: le pide dispararle (1 de cada 5 jugadas). Evita portales y pasar por encima del rival.
- Las peleas largas se miran desde el tramo final (2,5 s), no desde el primer golpe suelto.
- Barras a los costados con la vida de cada jugador, como en el simulador; el que muere queda en gris. En celular van debajo del mapa.
- «Lo que pasó» también termina donde corresponde, sin volver atrás.
- Solo dice «de dos lados» si en la jugada hay 30° o más entre los dos compañeros; si no, dice que apoya. No propone apoyos de más de 3,8 s corriendo.

**Nivel de skill: suma las últimas 100 partidas de QuakeClub y mira contra quién jugaste (`skill_qc.js`, `nivel.js?v=7`, `stats.html`, `simulador.html`, `index.html`, `jugar.html`)**
- El skill salía solo de nuestros servidores y no miraba al rival: quien había jugado cuatro partidas contra un equipo de 2.500 de ELO quedaba con 150 (v0dkax, diebaso, shelao).
- Ahora cuenta nuestras partidas más las últimas 100 de Clan Arena de cada jugador en QuakeClub (3.544 partidas, con permiso de Forest), ajustadas por el ELO del rival, el de los compañeros y el tamaño del equipo. 42 de los 87 jugadores con skill cambian de rango.
- Prueba: apartando las últimas 20 partidas de 57 jugadores, la relación entre el skill y el daño que hicieron en ellas sube de 0,61 a 0,91.
- Solo cambia el skill y su hexágono, en Clan Arena. ELO, victorias, daño, récords y las demás tablas siguen siendo de nuestros servidores. Agilidad sigue saliendo de nuestras grabaciones.
- Se actualiza solo desde el 25-12 a las 18:24: `skill_web.py` y `quakeclub_100.py` (PC del clan, no están en el repo; los llama `publicar_web.py` después de `agilidad_web.py`) escriben `modes.ca.sk` en `stats.json`. Lo nuevo de QuakeClub se baja una vez al día. `skill_qc.js` queda de reserva por si falta `sk`.
- Respaldo en el PC del clan: `delta9-web\respaldo-2026-12-25-1818-skill`.

**Coach Δ9: revisa también los 1 contra 1, sabe de armas por distancia y corrige errores (`coach.html`, `coach.js?v=4`, `stats.html`)**
- **1 contra 1:** las 23 partidas de duelo grabadas ya se pueden revisar, con su propio diagnóstico (quién pega primero, vida a los 5 s, ventajas que soltó, arma usada) y su plan. El botón «Coach» sale también en esas partidas.
- **Duelos: el arma según la distancia** (sección nueva, en todas las partidas): medido en 40.900 disparos con el rival a la vista (`PVP` en `coach.js`). Daño por segundo: cerca, rocket 52, LG 43, rail 24; media, LG 39, rocket 23, rail 22; lejos, rail 20, LG 10, rocket 9. Muestra con qué dispara cada jugador y qué corregir.
- **Telefrags falsos:** al partir el round dos jugadores pueden aparecer encima y uno «muere» pero sigue jugando. Se contaba como muerto: 19 rounds con cuentas malas. Ya no (`sinFalsas`).
- Con los datos limpios, el empuje queda en 86 % (172) contra 64 % (22), no 52; el rearme, 23 contra 12 %, sigue siendo una pista.
- Si el round se perdió a puntería, ya no recomienda moverse: dice qué arma convenía. Si el compañero cercano tenía una pared al medio, lo dice en vez de culparlo.
- El mapa ya no recorta el piso del que cae cuando muere más arriba que los demás (quedaba sobre un vacío negro). El camino por un portal ya no cruza el mapa con una raya; el apoyo sugerido está a 3,5 s o menos; la repetición va a velocidad real en equipos lentos; y abrir el enlace de una partida que no está avisa en vez de mostrar otra.

**Coach Δ9: números de las jugadas corregidos (`coach.html`, `coach.js?v=3`)**
- «Blanco único» decía que juntar el daño en un rival ganaba el 74 % en 4v4 (62 en 3v3, 58 en 2v2). Estaba inflado: se medía hasta la primera kill, y el que la hace ya juntó su daño en el que murió. Midiendo solo los primeros 3 s, sin muertos y con el mismo daño, hace la primera kill el 57 % de las veces y gana el round el 49 % (257 rounds): ayuda a abrir, no a ganar por sí solo.
- «Empuje» se volvió a medir igual y se mantiene: 86 % si a los 4 s ya le pegaron a alguien (172 veces) y 52 % si no (25).
- Se midieron cuatro jugadas más: entra y remata, dos dúos a un blanco, todos a la vez y dividir (1 contra 2). Ninguna mostró diferencia, así que no se agregan como medidas; las dos primeras quedan para practicar, con el aviso.
- «Daño de a dos»: se aclara que gana más seguido en buena parte porque hace más daño.

**Coach Δ9: jugadas en equipo para 2v2, 3v3 y 4v4 (`coach.html`, `coach.js?v=2`)**
- Sección nueva «Jugadas», según el formato de la partida: los pasos de cada jugada, cómo le salió al equipo y un botón a un round de ejemplo.
- Medido en 33 partidas y 526 rounds parejos (`TAC` en `coach.js`). Blanco único: con un daño parecido, el que más lo junta en un rival gana el 65 % (4v4 74, 3v3 62, 2v2 58). Empuje: con 3-2 o 4-3, pegar antes de 4 s gana el 84 %; más tarde, el 54 % (26 casos; se mantiene descontando la vida de cada equipo).
- Cambia un consejo: con uno más ya no dice «avancen lento», dice que empujen de a dos y rápido. Los datos mostraban lo contrario de lo que aconsejaba.
- Rearme (3 contra 4) va como pista: 27 % si se juntan y 12 % si se separan, con pocos rounds. La formación (4, 3-1, 2-2) no mostró diferencia clara.

**Coach Δ9: revisa las partidas grabadas como un técnico (`coach.html`, `coach.js`, `simulador.html`)**
- Abre la última partida por equipos del clan y dice qué falló en cada round, con la jugada sobre el mapa 3D del simulador: «Lo que pasó» y «Lo que debieron hacer» (un lugar al que el compañero sí alcanzaba a llegar, con el rival a la vista).
- Arma los dos dúos con lo que mejor les ha salido juntos en las últimas partidas, dice quién entra primero, da un plan con metas y una corrección por jugador.
- Criterios medidos en las 27 partidas grabadas de 3 o más por lado: vengar la primera muerte sube los rounds ganados de 21 a 38 %. «Ventaja» solo cuenta si dura 2 segundos o más. Andar juntos por sí solo no decide (47 %), así que no se usa como falla.
- Solo para miembros con sesión de Steam, como el Entrenador del clan. Lleva `noindex` y no está en el menú; se entra desde Simulador → Partidas reales → «Revisar con el Coach».
- Botones en Estadísticas (`stats.html`, `coachB`): en cada partida por equipos grabada (lista de Partidas y ficha de la partida) y arriba de Miembros, con la última del clan. Solo se dibujan para miembros con sesión.

**Página sin enlaces: el juego «Último Round» en `/ultimo-round/` (`vercel.json`)**
- Es el juego de historia del mundial de Cueick. Vive en su propio repo y proyecto (`ultimo-round`); el sitio solo lo sirve en esta dirección, así que aquí no hay archivos suyos.
- A propósito no tiene enlaces, no va en `sitemap.xml` y lleva `noindex`: no agregarla al menú hasta que Enrique lo pida.

**Mapas y voces en un proyecto aparte (`vercel.json`)**
- `mapas/` y `voces/` pasan al repo `delta9quake-recursos`; el sitio los sirve en las mismas direcciones. `mapas/indice.json` se queda aquí.
- Cada despliegue baja de unos 63 a 23 MB. Los cambios de mapas y voces se suben a ese repo; un archivo que se suba aquí tiene prioridad.
- Los respaldos ZIP deben incluir los dos repos.

## 2026-12-24

**Servidores: se suma el server Privado, 27963 (`api/servers.js`, `live.js?v=12`, `livebar.js?v=4`, `index.html`)**
- Cuarta tarjeta, con candado y el aviso de que se entra con clave. La clave no se publica. Con 4 servidores la portada los muestra de a dos.
- Sus partidas salen como «Privado». Mientras el server esté apagado figura «Sin respuesta».

**Perfil de juego resumido (`stats.html`)**
- Los 6 atributos muestran nombre, puntaje y barra; el detalle aparece al pasar el mouse o tocar.
- Precisión por arma y medallas van dentro del perfil, comparadas con el servidor (30+ rondas).
- El entrenador queda tras un botón y los tipos de jugador se abren al tocar el arquetipo.

**Jugar online: la sección de servidores va con los colores de la página (`api/_beta/jugar.html`, `online.js?v=20`)**
- El verde queda solo en la tabla. Letras: verde el servidor, amarillo los títulos y el mapa. Estado, jugadores y ping van en verde, amarillo o rojo según haya lugar, se esté jugando o esté lleno (o el ping sea alto).

**Miembros: el cargo de Sublíder va por cuenta y no por nick (`stats.html`)**
- MikeDaniels jugó como «Mike» y la página lo dejó como Miembro. `ROLES_CLAN` ahora usa la huella (`sh`) en vez del nombre, así el cargo no se pierde si alguien se cambia el nick.

**Hexágono: el texto de Ataque dice «a cuántos mata» en vez de «a cuántos bota» (`nivel.js?v=6`)**

**Estadísticas: «Mejores por arma» y Partidas (`stats.html`)**
- «Mejores por arma»: cada tarjeta con el color de su arma, el icono en su recuadro y una barra de precisión. El icono ya no tapa el nombre.
- Partidas dibuja 20 y un botón trae las demás: abre más rápido, sobre todo en el celular.

**Miembros: tarjetas horizontales con los datos en una tabla (`stats.html`)**
- Cada integrante ocupa una fila: nombre y rol a la izquierda, avatar y hexágono al medio y los datos en una tabla con las mismas columnas para todos. En celular la tabla baja y va en filas.
- **Mike** y yisus son **Sublíder** (`ROLES_CLAN`).
- Tarjetas compactas: de unos 150 a 95 px de alto en PC; en celular la tabla va en dos columnas.
- Bajo el nombre va su **arquetipo** (tipo de jugador + mejor rasgo, desde 10 rondas) y bajo la tabla la barra **Dominio de armas**: qué parte de sus kills hace con cada arma, según el modo elegido.

**Jugar online: los servidores en una tabla verde, estilo servidor de Quake (`api/_beta/jugar.html`, `online.js?v=19`)**
- La lista va en un cuadro verde de consola: luz de encendido, modo, mapa, estado, jugadores con barritas y ping. Arriba, cuántos servidores hay en línea y cuánta gente. En celular se ocultan modo y estado.

**Bot: las partidas de `!reto` ya no salen como casual (`bot.html`)**
- «Examen» pasa a llamarse «Reto». Las 3 primeras partidas contra el escalón 5 de quien ya tiene escalón salen como «Reto · calibración 1, 2 o 3 de 3». A quien va a medias de la calibración todavía no se le puede marcar: el servidor no manda ese dato (`bot_web.py`).

**Simulador: cada frag suena a caja registradora antigua (`sonido.js?v=22`)**
- Reemplaza al palitroque, que sonaba a huesos raspados. Palanca, dos golpes de campanilla («chin chin») y el cajón que salta con monedas. Hecho por código, sin grabaciones de terceros.

**Ranking: una sola lista (`stats.html`)**
- Se quitan los botones «Jugaron en Delta 9» y «Todos». Quedan siempre todos los jugadores: arriba los que tienen puesto y abajo el resto.

**Ranking: los récords de un match solo cuentan a quien terminó la partida (`stats.html`)**
- En Clan Arena, quien murió al menos 3 veces menos que las rondas que perdió su equipo no estuvo hasta el final, aunque el servidor no lo marque con `quit`. «Peor daño» mostraba a alguien que se desconectó (87 de daño, 1 muerte en 8 rondas perdidas).

**Todo el sitio: más fácil de leer, sin cambiar el diseño ni el orden (`legible.css` nuevo, las cuatro páginas)**
- La letra más chica sube de tamaño y los grises se aclaran. Los cuadros y el fondo son un poco más oscuros detrás del texto.
- Se quedan quietos los rayos del menú y el nombre del sitio; la barra de servidores pasa más lento.
- En celular, Chat, Discord y Reclutamiento muestran solo su icono.

**Conectados y visitas, en el menú oculto del chat (`api/_lib/chat.js`, `chat.js?v=7`)**
- El icono del clan muestra visitas de hoy y totales, y quiénes se conectaron hoy y en 7 días (los nombres, con sesión de Steam).
- Las visitas empiezan a contarse al publicar, máximo una cada 30 minutos por conexión. La IP no se guarda, solo un resumen cifrado que se borra solo.

## 2026-12-23

**Portada: arte un poco más arriba, centrado en la primera pantalla (`index.html`, `img/banner-thc8.webp`)**
- En computador el arte sube 4vw (unos 77 px en 1920): el logo y el letrero quedan al centro de la primera pantalla y los botones, más cerca.
- `banner-thc8.webp` reemplaza a `banner-thc7.webp` (borrado): es el mismo arte con el demonio algo más chico y más abajo, para que el menú no lo tape.

**Portada: arte nuevo del clan, completo a todo el ancho y todo el alto (`index.html`, `img/banner-thc7.webp`)**
- Reemplaza a `banner-thc6.webp` (borrado). Es la versión de los soldados con habano, en 2560×1440 y con sus colores originales, sin oscurecer ni recortar.
- En computador y tablet la cabecera mide 16:9 (`56.25vw`): ya no se recorta el cielo cuando la ventana es baja, así que en pantallas bajas los botones quedan un poco más abajo. Solo se funde el borde de abajo con la página.
- En celular se ve todo el alto, centrado en el logo; los soldados quedan a los costados, cortados, para que el logo y el letrero se lean.

**Chat: icono del clan en vez del cohete y menú oculto con quién se conectó hoy (`chat.js?v=6`, `api/_lib/chat.js`, `img/thc-icon-112.webp`)**
- Arriba del chat va el icono del clan. Al tocarlo se abre el menú con todos los que abrieron la página hoy con sesión de Steam: foto, nombre, si están en línea o la hora de la última vez. Tocar a alguien abre un privado.
- El día empieza a las 00:00 de Chile. Lo ve quien entró con Steam; quien apaga «Aparecer conectado» sale también de esta lista. A quien no entra con Steam no se le puede identificar.
- Usa la misma lista de Conectados en Redis (`d9:chat:vivos`), que ahora guarda el día completo en vez de 3 minutos: no gasta más comandos por visita.
- El cohete sigue entre los iconos para escribir (`:rl:`).

**Todo el sitio: revisión de errores, más liviano y secciones con las mismas medidas (`medidas.css` nuevo, las cuatro páginas, `livebar.js`, `live.js`, `vercel.json`)**
- Secciones: las cuatro páginas usan el mismo ancho (1168 px), el mismo tamaño de títulos, las mismas esquinas y separaciones, y el logo y el menú de la portada caen en la misma línea que en las otras. Los datos no cambiaron: ni las cifras ni su tamaño de letra.
- Estadísticas: el ranking entra completo en PC (antes se cortaban «Mejor arma» y «Forma»), con el arma en dos líneas. Las filas de partidas ocupan menos alto, las armas van en 3 columnas, y el MVP y la mejor jugada miden lo mismo. «Rendimiento del clan» usa todo el ancho. Arriba ya no queda un casillero vacío en RA3.
- Bot Training: la escalera va en dos columnas y las insignias quedan alineadas.
- Simulador: mapa, cámara y pantalla completa comparten una fila.
- La página ya no salta al abrir: la barra de servidores y las cifras de arriba guardan su lugar desde el principio (el salto medido bajó de 0,49–1,03 a menos de 0,01). También al entrar directo al ranking, a una partida o a un perfil: el título y las cifras generales ya no aparecen un instante para después irse. En el celular, los botones de modo (CA, CTF…) y la línea «Actualizado…» también guardan su lugar, y el menú ya no se alcanza a ver un instante al abrir la página.
- La portada baja la mitad (3,1 → 1,6 MB en la prueba): `stats.json` se pide una sola vez, las fotos de más abajo cargan al acercarse, y dos animaciones pesan menos (`img/ioquakezero-logo.webp` reemplaza al gif, que queda en `img/`).
- «¿Quién ganaría?» ya no traba la página mientras calcula. El cálculo es el mismo; en 4 vs 4 tarda cerca de 0,7 s más en terminar.
- Archivos con `?v=`, imágenes, voces y mapas: el navegador los guarda 1 hora y los renueva solo. Ver el aviso nuevo en `README.md`.
- Arreglo: Bot Training cargaba una versión anterior de `sesion.js` y `chat.js`.
- Revisado sin errores: todas las vistas de Estadísticas en los cuatro modos, los controles de Bot Training y las partidas reales del simulador.

**Jugar: el menú de Escape, ordenado por secciones (`api/_beta/jugar.html`)**
- Antes era una sola lista larga. Ahora tiene pestañas. En PC: Mouse (sensibilidad y zoom), Teclas (movimiento, combate, armas y otras), Mira y pantalla, y Sonido (volumen y qué suena). En celular: Controles, Mira y Sonido.
- Seguir, Salir y los botones de las salas online quedan siempre a la vista: se desplaza solo la sección abierta. El menú se acuerda de la última que se usó, y con las flechas se pasa de una a otra.
- Celular de lado: la partida a la izquierda y las opciones a la derecha.
- Es el mismo menú contra la IA, en la torre, online y antes de empezar. No se quitó ninguna opción y lo guardado sigue igual.
- Arreglo: al cambiar una tecla, el aviso («Guardado», «Adelante usaba esa tecla…») salía arriba, al lado de «Pantalla completa», fuera de la vista. Ahora sale en Teclas.

**Ficha de jugador: resumen de arriba más chico y «Perfil de juego» como protagonista (`stats.html`)**
- Arriba, el nombre, el avatar y la mejor jugada comparten una fila, y las 8 tarjetas son ahora una sola tira. No se quitó ningún dato: partidas de QuakeClub, rango del bot y arma se ven resumidos, y el detalle del bot sale al pasar el mouse.
- «Perfil de juego» tiene título grande, marco con el color de su tipo de jugador y fondo más oscuro. A la izquierda el hexágono más grande; a la derecha el skill general, el arquetipo y las skills clave; abajo los 6 atributos en 3 columnas.
- El botón «Más» deja el título de la sección a la vista: antes quedaba tapado por el menú fijo.

**Ficha de jugador: el recuadro «Avatar en el simulador» ya no trae el hexágono (`stats.html`)**
- Estaba repetido: el hexágono grande sale más abajo, en el perfil de juego. En Miembros sigue junto al avatar.

**Miembros: quien se cambia el nombre en QuakeClub ya no sale dos veces (`api/clan.js`, `stats.html`)**
- «Mike» era MikeDaniels con otro nombre en QuakeClub y la página lo sumaba como alguien nuevo, con una tarjeta casi vacía. Ahora se unen por cuenta: `/api/clan` manda la misma huella (`sh`) de `stats.json`, nunca el Steam ID. Se muestra el nombre que ya usa la página.

**Portada: nuevo arte del clan (`index.html`, `img/banner-thc6.webp`)**
- Reemplaza a `banner-thc5.webp` (borrado). Mismo tamaño (2400×1210) y alineado con el anterior: el logo, el letrero verde y los soldados caen en el mismo lugar, así que no cambia nada de los estilos.
- Tono algo más oscuro, sobre todo arriba, para que se lean el menú y los textos. Se quitó el difuminado de los costados: el arte llega nítido hasta los bordes; abajo sigue fundiéndose con la página. El demonio flotante se achicó y se bajó un poco: en su lugar original quedaba cortado detrás del menú.

**Miembros: tarjetas más chicas y partidas en el server Delta 9 (`stats.html`)**
- Dato nuevo en cada tarjeta: «Partidas server Δ9», las que jugó en los servidores del clan en el modo elegido (`players[].modes[modo].matches`), debajo de las de QuakeClub.
- En PC caben 5 por fila en vez de 4 y miden 343 px de alto en vez de 455. En celular, 204 en vez de unos 385: los datos van al lado del hexágono.
- El cargo, la skill y el tipo quedan arriba; la foto de Steam, junto al nick. No se quitó ningún dato; los nombres de los datos ya no repiten el modo, que está en el título.

**Qué mide cada atributo, en todos los hexágonos, y el hexágono al lado del avatar en Miembros (`nivel.js?v=5`, `stats.html`, `simulador.html`, `api/_beta/jugar.html`)**
- El cuadro que explica cada atributo (mouse, toque o Tab) ahora sale en la ficha del jugador, el hexágono del clan, Miembros, y en el juego: tu ficha, la del rival y el resultado de la partida. Es uno solo, en `nivel.js`; antes vivía en `simulador.html`.
- Si el hexágono es de otro jugador, el cuadro dice su nombre en vez de «Tú». El del clan muestra el promedio de los miembros.
- Miembros: cada tarjeta muestra el avatar del simulador y su hexágono al lado. En la ficha, el recuadro «Avatar en el simulador» también lo trae, con el avatar más grande. Con menos de 10 rondas no hay hexágono.
- Más grandes: el de la ficha y el del clan, y en el juego el tuyo y el del rival. El cálculo no cambia.

**Simulador, «Tu personaje»: hexágono más grande y qué mide cada atributo (`simulador.html`, `nivel.js?v=4`)**
- El hexágono pasa de 120 a 230 px de ancho en PC, sin alargar la tarjeta. Cada atributo tiene su punto marcado.
- Al pasar el mouse por un atributo (o tocarlo, o llegar con Tab) sale qué mide, con qué datos se calcula, cuánto pesa cada uno y tus números al lado de los del jugador del medio. En PC el cuadro sale a la izquierda para no tapar el hexágono; en celular, debajo.
- Los textos (`mide`) y los datos (`D9NV.detalle`) salen de `nivel.js`, el mismo lugar de las fórmulas. El cálculo no cambia.

**Simulador: arreglado el buscador de jugadores (`buscador.js?v=2`, `simulador.html`, `api/_beta/jugar.html`)**
- En «Armar pelea» y al elegir rival, cada jugador ocupaba unos 400 px de alto con una franja morada, y casi no se veía a quién elegir. Desde el 22-12 el arquetipo usaba la misma clase que el recuadro de la Torre (`.d9t`). Ahora es `.d9tp`.
- La lista del juego compartía clase con la ventana de mapas (`.d9l`) y se desarmaba después de votar un mapa en una PvP. Ahora es `.d9bl`.
- Si se tocaba dos veces la caja, lo escrito se pegaba al nombre anterior y salía «Nadie con ese nombre». Mientras no se escriba, tocar la caja marca el nombre completo.
- En celular la lista de «Armar pelea» usa el ancho de la pantalla: antes cortaba los nombres.

**Online: las PvP que quedan a medias también se guardan y se graban (`online.js?v=18`, `api/jugadas.js`, `simulador.html`)**
- Antes solo se guardaba al llegar al final (7 rounds o los 5 minutos). Ahora, si se va el rival, sales tú, se vota otro mapa o se corta la conexión, queda como «Sin terminar» con los rounds que terminaron (al menos uno) y su «▶ Ver». No tiene ganador y no cuenta en «Más victorias».
- Si después entra alguien y la partida sigue, no sale dos veces: la reemplaza la más avanzada o la terminada. Se reconoce por las semillas de sus rounds, que solo conoce quien estuvo ahí.
- Si el rival se iba justo después de perder el último round, la partida terminada tampoco se guardaba. Ahora sí, con sus cuentas.
- Al cerrar la página de golpe alcanza a salir el resultado; la grabación la sube quien sigue en la sala. El servidor del minijuego no cambia.

**Sesión de Steam: la página ya no pide entrar si sigues conectado (`sesion.js?v=4`, `chat.js?v=5`, `online.js?v=17`, `api/steam/login.js`, `vercel.json`)**
- Antes, mientras se preguntaba quién entró o si esa consulta fallaba una vez, se veía «Entrar con Steam» aunque la sesión (30 días) siguiera vigente. Publicar cambios no la cierra.
- `sesion.js` pregunta por todas las páginas (`D9SES.yo()`), con dos reintentos, y recuerda en el navegador nombre y foto (`d9-sesion`) solo para dibujar mientras espera. Si no se pudo saber, lo dice y ofrece «Reintentar»; pide Steam solo cuando el servidor responde que no hay sesión.
- La portada muestra la cuenta en el encabezado. Estadísticas ya no espera a los avatares ni al clan para mostrarla.
- `/api/steam/login` con una sesión vigente vuelve directo, sin pasar por Steam.
- La portada en `delta9quake.vercel.app` también lleva a `www.delta9quake.com`, donde está la sesión.

**Jugar: elegir la mira (`escena.js?v=2`, `api/_beta/jugar.html`, `simulador.html`)**
- En las opciones (menú y pausa): 8 tipos, 8 colores más uno propio, y tamaño de 50 a 300 %. Se ve de muestra en un fondo oscuro, uno medio y uno claro. Se guarda en el navegador (`d9-jugar-mira`); de fábrica es la de siempre.
- La dibuja `escena.js` para todos: contra la IA, la torre, online, repeticiones y el visor de partidas reales. Con la mira roja, el golpe se avisa en blanco.

**Portada: los servidores PVP del Simulador en la sección Servidores (`index.html`, `live.js?v=10`, `simulador.html`, `online.js?v=16`)**
- Debajo de los de Quake Live y en violeta, «Δ9 Tetrahidrocannabinol PVP»: cada sala con su mapa, jugadores con su foto de Steam, ping y marcador. Se consulta solo con la sección a la vista, cada 20 segundos. El servidor del minijuego no cambia.
- «Entrar» abre `simulador.html#sala=ca1` y entra a esa sala. En el celular la deja elegida y falta tocar Entrar, porque la pantalla completa necesita ese toque. Sin sesión pide entrar con Steam y vuelve a la misma sala.
- Arreglo: en las tarjetas de servidores, el nick de quien no tiene foto de Steam se iba a la derecha.

**Jugar: movimiento, gravedad y armas iguales a los del server Bot Training (`fisica.js`, nuevo; `choque.js?v=7`, `online.js?v=16`, `api/_beta/jugar.html`)**
- `fisica.js` trae los valores y las cuentas del server: gravedad 800, velocidad 320, salto 275 (más alto si se encadena antes de medio segundo), roce, aceleración, bunny hop, agacharse, caída, empuje de cada arma y tiempos de disparo y de cambio de arma. Lo usan las partidas contra la IA, la torre y online, para ti y para el rival.
- Se comparó con partidas grabadas del server, moviendo un personaje con las mismas teclas: en tramos de un cuarto de segundo, 98 de cada 100 terminan a menos de 1 unidad del jugador real. El daño de las explosiones coincide en 169 de 174 (3 puntos o menos de diferencia) y el de la armadura en las 2916 veces.
- Armas: LG 6 por toque (antes 7) y alcance 768; escopeta con su dibujo fijo de perdigones; MG y HMG con su dispersión; granadas que rebotan y se detienen como allá; cambiar de arma toma 0,4 s; el guante solo se gasta si pega.
- Los empujes (rocket jump, plasma, golpes) salen de la misma cuenta que el server. Los jugadores chocan entre ellos: ya no se atraviesan.
- Jump pads: siempre la misma velocidad de lanzamiento y caída normal. Se quitó la caída lenta. Se sigue agarrando desde un poco más lejos (`PAD`).
- **Cambia lo del 23-12 sobre subidas**: vuelven los límites del server, pendientes de hasta 45 grados y peldaños de hasta 22. En las que sí se suben no hay trabas.
- El rival ya no se queda congelado en un borde donde falta el piso aprendido: mira también el piso del mapa.
- Online: el mismo día se corrigió el servidor del minijuego (no está en este repo): el armor se redondea hacia arriba, y en la escopeta perdigón por perdigón, como en el Bot Training. Un escopetazo completo gasta 80 (antes 66).
- `simulador.html`: las peleas de «Armar pelea» usan el daño real de LG, RL y GL y la velocidad y el salto del server. Los pronósticos no se mueven (cada jugador se ajusta a su daño real por round).

**Portada: Bot Training y La Torre más chicos (`index.html`)**
- Temporada 1 pasa de 209 a 81 de alto en PC, en una sola franja con el mismo texto. La Torre pasa de 479 a 302, en tres columnas: el desafío y el premio, la torre, y el Top 5 con todos sus datos.

**Simulador y chat: el mismo fondo y la misma transparencia en todas las ventanas**
- La medida es la de las tarjetas de Estadísticas: `--card` (66 %) sobre la foto de Quake, con desenfoque. La usan ahora los servidores online, tu ficha, el rival y las opciones de Jugar, los menús y la tabla en vivo dentro del juego, la votación de mapa, el elector de mapas, las estadísticas finales, el detalle de una pelea y la ventana pequeña que se abre desde Estadísticas (`?mini=1`), que además repite la misma foto. Siguen sólidos la pantalla de la pelea y los dibujos de la Torre.
- Las ventanas que van encima del juego o de otra página llevan más desenfoque, para que no se mezclen los textos. Medido: los cuadros por segundo no cambian.
- Chat (`chat.js?v=4`): deja los colores azules de Telegram y usa los del sitio, con transparencia.
- Chat, arreglo: a quien ya tenía sesión de Steam y lo abría pasados 3 segundos no le salía dónde escribir hasta cambiar de pestaña.
- Partidas reales: se quitó el historial de simulaciones de abajo. Queda la lista de partidas del server. En Armar pelea y Jugar online el historial sigue.

**Simulador y Jugar: 25 mapas más, los jugados en los servers que faltaban (de 28 a 53)**
- Nuevos: Trinity, Longest Yard, Railyard, Quarantine, Repent, Mid-Life Crisis, Use and Abuse, Leviathan, Servitude, Future Crossings, Divided Crossings, Somewhat Damaged, Electric Head y 12 arenas de Rocket Arena 3 (`ra3map1a`, `3c`, `9b`, `15b`, `15c`, `17a`, `17c`, `ra3mort1a`, `1b`, `ra3magic4b`, `4d` y `5betab`). Con esto está cada mapa que tiene partidas guardadas de los tres servers.
- Seis ya estaban dibujados y no salían en la lista. A los otros 19 les faltaba el piso (dos tenían muy poco), porque se han jugado poco con grabación: ahora se calcula desde el archivo del mapa (por dónde se puede caminar, saltar, caer, subir en jump pad o cruzar un portal, partiendo de donde aparecen los jugadores). En los 12 mapas ya conocidos donde se comparó, el cálculo encuentra entre el 84 % y el 99 % de lo pisado de verdad. Lo que se pise en las próximas partidas se suma igual que siempre.
- En Servitude y Repent la tierra salía casi blanca: si falta la imagen que usa el editor de mapas, ahora se usa la textura base.
- Jugar ya no hace una consulta por cada mapa al abrir: usa `mapas/indice.json`.
- Online (`online.js?v=14`): al pedir cambio de mapa solo salen los que el servidor acepta. Antes «The Try-Out» salía y el servidor lo rechazaba.
- El servidor online del PC (`servidor_online.py`, no está en este repo) acepta votar los 53 desde las 1:37 del 23-12, y al entrar le dice a la página cuáles acepta. La rotación de cada sala no cambia.
- «Jugar online» ya no dice que no se puede jugar contra otra persona: nombra las salas online (por equipos hasta 4 contra 4, y 1 contra 1 rotativo).

**Partidas reales: la mira hace el recorrido real del jugador (`simulador.html`, `rounds/`, `rounds_web.py` en el PC)**
- En primera persona la vista sigue la mira que grabó el servidor: giro y altura 20 veces por segundo, en pasos de medio grado (campo `y`, ver DATOS.md). Antes venía 5 veces por segundo en pasos de 9 grados y sin altura, y al disparar saltaba al rival. Vale para partidas, mejores jugadas y la ventana de Estadísticas.
- A los demás se les ve unos 55 ms atrás, como los veía el jugador con su conexión. Sin eso la mira se adelanta al rival.
- Al disparar: el rayo de la LG sale derecho por la mira y dura mientras se aprieta, y el rail vuelve a ser un rayo (desde el 22-12 salía como una bala).
- Las partidas y jugadas que ya estaban se completaron desde las grabaciones del PC. La de QuakeClub sigue con la mira estimada: se hizo con una demo que no está en el PC.

**Simulador: la misma primera persona en todas partes (`escena.js`, nuevo)**
- El arma en la mano, los cohetes, rayos, explosiones, marcas, la cara y las barras se dibujan en un solo archivo, `escena.js`. Lo usan armar pelea, partidas reales, mejores jugadas, la ventana de Estadísticas, jugar contra la IA, la torre, online y las repeticiones. Lo que se cambia ahí cambia en todos.
- El simulador tenía su propia versión, más vieja: arma plana y un cuadro de «vida + armadura».
- Los cuatro videos de la portada (`img/sim-*`) y la foto de «Jugar online» (`img/jugar.webp`) se grabaron de nuevo con lo de ahora.

**Online: las partidas PvP se guardan y se pueden volver a ver (`online.js?v=13`, `api/jugadas.js`, `simulador.html`)**
- El navegador de cada jugador graba la partida y la sube al terminar. Queda la más completa. Aparece «▶ Ver» en las últimas partidas; se elige por los ojos de quién mirarla, con las mismas teclas de las otras repeticiones.
- Solo desde ahora: las de antes no se grabaron. Se guardan las últimas 50, por 90 días. El servidor del minijuego no cambia.

**Jugar: subidas sin trabarse, hasta 80 grados (`choque.js?v=6`, `api/_beta/jugar.html`)**
- Se suben caminando pendientes de hasta 80 grados (`EMPINA`), a la misma velocidad que en llano. Antes se frenaba en cada cuadro: a la mitad en una de 30 grados, a la cuarta parte en una de 40, y desde 45 no se podía.
- Peldaños de hasta 33 (`PASO`; antes 18), solo si arriba hay una plataforma o el peldaño siguiente: por encima de una baranda delgada no se pasa sin saltar. La vista sube suave en vez de pegar el tirón.
- Vale para ti, para el rival y online. Bajando una pendiente de más de 45 grados te despegas y caes, como antes; al terminar una subida no sales disparado hacia arriba.
- El salto y los jump pads no cambian: en el aire el peldaño sigue siendo de 18. Lo único distinto es que ahora te puedes parar en una pendiente parada si caes yendo hacia ella.
- En los 28 mapas, de 5486 pasos hacia arriba que se prueban derecho, los que no se podían subir bajaron de 126 a 32. Los que quedan son más altos, o no se suben derecho ni con un peldaño de 40.

## 2026-12-22

**Jugar: sonido estéreo para saber dónde está el rival, tecla para caminar y sensibilidad del zoom (`sonido.js?v=20`, `online.js?v=12`, `api/_beta/jugar.html`)**
- Tiros, golpes, saltos, explosiones y voces de los demás suenan desde donde están: de qué lado, más bajo si están lejos y opaco si están detrás o tras una pared. El oído del otro lado lo recibe más bajo, más apagado y hasta 0,6 ms después. Si giras mientras suena, el sonido gira (`desde()` en `jugar.html`, `ubicar()` y `D9S.oido()` en `sonido.js`). Antes solo se cargaba un poco a un lado, al mismo volumen a cualquier distancia.
- Sonidos nuevos, hechos aquí: pasos al correr (`paso`) y golpe al caer de un salto (`caida`). Se oyen hasta 1400 unidades. Los tuyos no suenan, para que no tapen; los de tu equipo, más bajos.
- Lo tuyo (tus armas, el tic y la campana) sigue al centro. Dos jugadores con la misma arma ya no se tapan entre ellos.
- Vale también online y en las repeticiones, incluso las anteriores: los pasos salen del movimiento y no se graban.
- Tecla nueva «Caminar sin ruido» (Shift izquierdo; se cambia en la pausa): a la mitad de la velocidad y sin pasos. Quien ya usaba Shift para otra cosa la tiene en la X. Agachado tampoco se oye. En el celular se camina moviendo poco el palito. El rival simulado no oye: sirve contra gente, online.
- «Sensibilidad con zoom», de 50 % a 400 %, en el menú y en la pausa. 100 % es la de siempre; se guarda en el navegador.
- Las peleas automáticas del simulador suenan igual que antes.

**Hexágono: Agilidad ahora mide la reacción (`nivel.js?v=3`, `stats.html`, `agilidad_web.py` en el PC del clan)**
- Antes era solo velocidad de desplazamiento (media y tiempo a más de 380) y premiaba correr por el mapa sin pelear. Ahora: pega primero en cada encuentro (60 %), devuelve el golpe en menos de 1,5 segundos (20 %) y velocidad mientras pelea (20 %).
- Sale de las mismas repeticiones (64 partidas, 980 rondas). `rounds/agilidad.json` pasa a la versión 2 y `modes.ca.mov` suma `e`, `q`, `p` y `f`.
- Se mide con 50 encuentros grabados (unas 12 rondas); con menos sale «~50».
- Los pesos se eligieron con los 22 jugadores que tienen medición y 40 o más rondas grabadas: pegar primero es lo que más se relaciona con el daño por ronda y el K/D. Son pocos jugadores: conviene revisarlos cuando haya más partidas.
- Cambian el nivel de skill y el arquetipo de quienes tienen Agilidad medida; el resto queda igual. Ayuda, entrenador, skills clave y consejos del clan hablan de reacción.

**Jugar: el salto normal vuelve a ser el de antes; el manejo en el aire queda solo para los jump pads (`api/_beta/jugar.html`)**
- Salto normal, tuyo y del rival: gravedad 800, 251 unidades corriendo y el mismo control de Quake en el aire, con su strafe jump. Lo de más abajo (gravedad 600 y `aire()`) vale solo mientras vuelas de un jump pad (`o.vuela`, `gravDe()`); al aterrizar vuelve el salto normal.
- Los jump pads no cambian: agarran igual de lejos, lanzan igual y se manejan igual.

**Simulador: partidas de otros servidores (`externas/`, `simulador.html`)**
- Primera: THC Δ9 vs WSR en QuakeClub (WSR Privado, overkill, 21-12, 4–10), hecha con la demo de kikedread. Sale en «Partidas reales» entre las de Amistosos, con su servidor de origen: `simulador.html#partida=900001`.
- Tiene repetición por round, primera persona y revancha. No está en `stats.json`: no suma en estadísticas, ELO ni récords.
- A los rivales que la demo no veía se les estima el recorrido y salen medio transparentes (`x` en el `-mov.json`). El daño por golpe y por arma es aproximado; el de la tabla, kills y muertes son los oficiales.

**Jugar: los jump pads que faltaban, sobre todo los que están bajo techo (`mapas/indice.json?v=2`, `api/_beta/jugar.html`)**
- 7 jump pads nuevos: 2 en smash y 1 en awoken, hellsgate, overkill, ra3map13d y ra3mort1c. Faltaban porque el generador solo anotaba los pads cerca del piso que la gente pisó en las partidas grabadas. Ahora también entran los que se ven desde la arena según el mapa original, sin mezclar los de las otras arenas del mismo archivo.
- 4 que estaban en el mapa y no lanzaban: 1 en asylum y 1 en overkill, metidos en un hueco, y los 2 de ra3map13d.
- `cajas` en `indice.json` trae la zona exacta de cada pad (mismo orden que `pads`). El jugador salta si la toca, como en Quake, o si está a 70 del centro sin un muro entremedio (`enPad()`).
- La luz verde va encima del pad también cuando el centro está más arriba que la zona; en los inclinados es un resplandor en vez de un disco cortado (`luzPad()`).
- hiddenfortress y ra3map13d recuperan sus choques: se habían dibujado de nuevo sin ellos.
- El generador automático del PC (`mapas_web.py` y `mapas_3d.py`) quedó con estas mismas reglas y ahora guarda los choques de todos los mapas, para que no se pierdan cuando un mapa se dibuja otra vez. `python mapas_web.py <sitio> --saltos` rehace solo los pads y teleports.

**Torre Δ9: celebración al conquistarla y ranking de 5 (`fiesta.js`, `api/_beta/jugar.html`, `api/jugadas.js`, `index.html`)**
- Al superar los 7 pisos se abre la fiesta: fuegos artificiales (el primero dibuja «Δ9»), «¡GANASTE!» con tu avatar bailando, los 6 avatares exclusivos uno por uno con su baile y su mejor frase, y al final tu puesto entre los 5 mejores. Dura unos 30 segundos. Un clic, Espacio o Enter pasa a lo siguiente; Esc o «Saltar» va al ranking. Después queda la tarjeta de siempre con los números.
- Todo se dibuja en un lienzo (`D9FIESTA.abrir`), con las voces, efectos y música que ya había. El archivo se baja recién en el último piso. Con «reducir movimiento» no hay destellos ni temblores. Si la torre no se pudo guardar, lo dice y no ofrece elegir avatar.
- «Ver mi celebración», en el banner del desafío, la repite con los números de tu récord. Solo lo ve quien ya la conquistó.
- Orden nuevo del ranking: más pisos; si empatan, menos tiempo total; después más daño; después más rounds ganados (y menos perdidos). Antes mandaban los rounds perdidos. Como el puntaje cambió, el orden vive en otra llave de Redis (`d9:torre:top2`) y se arma solo con los récords guardados; la antigua (`d9:torre:top`) ya no se usa.
- Portada: Top 5 en vez de Top 3, con tiempo, daño y rounds de cada uno y el primer lugar destacado. `?torre=top` ahora también trae el daño (`d`).

**Jugar: salto manejable, jump pads más grandes y teleports que salen mirando lejos del muro (`api/_beta/jugar.html`)**
- Salto: los jugadores caen con gravedad 600 en vez de 800 (`CAE`; los proyectiles siguen con `GRAV`). Corriendo, el salto llega a 331 unidades en vez de 256. En el aire va hacia donde te mueves sin perder velocidad y hacia atrás frena (`aire()`); con adelante y un lado a la vez sigue el strafe jump de Quake.
- Jump pads: agarran a 70 del centro en vez de 34 (`PAD`, lo mismo que mide la base dibujada) y también si vienes saltando bajito. Ya no llevan por un arco fijo: lanzan con la velocidad del mapa y se puede corregir en el vuelo. Los que tiran derecho hacia arriba dejan elegir hacia qué lado salir; antes soltaban en el aire. Solo desde 4 puntos pegados bajo el borde de la plataforma sigue el arco fijo.
- Teleports: al salir se mira hacia el lado contrario del muro más cercano, hacia donde hay espacio (`mirada()`).
- El rival de la simulación salta con la misma gravedad y también maneja más en el aire. Lo mismo vale en Jugar online y en la Torre: el servidor no cambia.

**Torre Δ9: 6 avatares exclusivos para quien la conquiste (`personajes.js?v=13`, `api/personaje.js`, `torre.js?v=2`, `torre.css?v=2`, `voces/*.d9v`)**
- Militar, Lagarto, Hippie, Punk, Cagabundo y Policía. Cada uno tiene su leyenda, su baile, un gesto propio (saludo militar, lengua afuera, paz y amor, cachos, el confort al aire y el alto) y 11 frases con su voz. Dibujos, textos y frases originales; el policía no lleva insignias reales.
- Se desbloquean solos al superar los 7 pisos y no se pierden. `/api/personaje` lo revisa en los récords de la torre (`d9:torre:d`, con 7 pisos) al guardar y al mostrar; a los demás les responde que falta conquistarla. El resultado de la torre lo manda el navegador y el servidor solo revisa que sea posible: alcanza para un premio de adorno.
- «Cambiar avatar» los muestra a todos, con candado, hasta qué piso llegó tu mejor torre y un botón al desafío. Tocar uno bloqueado deja oír su voz. Nadie los recibe por defecto: el avatar de los demás no cambia.
- Portada, Jugar online y la presentación sin sesión muestran los 6 en el aviso del premio, sobre un escenario iluminado: cada uno proyecta en la pared una sombra grande que copia sus movimientos (`D9T.premio`). Al conquistar la torre, la pantalla final los hace bailar y ofrece «Elegir mi avatar» (`simulador.html?avatar=1`), solo si la victoria quedó guardada.
- Voces: la voz en español de Windows (Pablo) con un efecto distinto para cada uno. No se gastaron créditos de vidIQ.
- En `personajes.js` llevan `torre: true` y su gesto va en el cuadro 12 (`poses`).

**Simulador y Jugar: el Rastaman ahora es raggamuffin, fuma y tose (`personajes.js?v=12`, `sonido.js?v=19`, `fps.js?v=7`, `online.js?v=11`)**
- Voz nueva en inglés con acento jamaicano: 12 frases y la tos en `voces/rastaman.d9v`. La de siempre, en español, quedó en `voces/rastaman-es.d9v` con la misma tos al final.
- Fuma cada pocos segundos y cada vez que usa su poder. A la tercera calada suelta una nube, se dobla y tose cuatro veces. Se ve desde arriba, en primera persona, en Jugar, en el perfil, al elegir avatar y en su baile de victoria. Es solo adorno: no tapa la mira ni cambia la pelea.
- Idioma de su voz: kikedread puede cambiarlo entre Raggamuffin y Español en su perfil y en «Tu personaje». Nadie más ve los botones, y `/api/personaje` (`{voz}`) rechaza el cambio a otras cuentas. Todos escuchan el idioma que eligió. Se guarda junto a los avatares (`d9:personajes`, campo `voz:<sh>`).
- Los personajes que fuman llevan `fuma: true` en `personajes.js`; los que tienen otra cantidad de frases, su tabla en `PROPIAS` (`sonido.js`).

- **La Torre Δ9, arte nuevo** (portada, Jugar online y la animación de entrada).
  - Animación: el logo THC va grande dentro de la torre, arriba de los pisos, y se prende al final de la subida. Antes de subir se presenta el retador (avatar, foto, nick, skill, arquetipo, los 6 atributos y daño por round, precisión, K/D y victorias); en la vista final su ficha queda junto al botón de comenzar.
  - Portada: recuadro con la torre animada (7 jugadores al azar en cada vuelta) y el top 3. Un clic en cualquier parte lleva al desafío.
  - Jugar online: banner con la misma escena y tu avatar al pie. Sin sesión se ve la presentación del desafío con el botón para entrar con Steam.
  - Aviso: quien conquiste la torre tendrá acceso a avatares exclusivos (son los 6 de la entrada de más arriba).
  - Archivos nuevos: `torre.js` (cielo, poses y escena; lo usan las tres), `torre.css` e `img/thc-icon-440.webp`.

**Simulador y Jugar: avatar nuevo «Garoto» y voz argentina para el Che (`personajes.js?v=11`, `sonido.js?v=18`)**
- Garoto: brasileño, moreno, polera del color del equipo con un rombo, cinturón de cuerda y pantalón blanco de capoeira. Está en la elección de avatar para todos (`api/personaje.js` ya lo acepta), con su leyenda. No entra en el reparto al azar (`serie: 3`), así a nadie que no haya elegido le cambia el avatar.
- Es el primero con poses propias dibujadas a mano (`poses` en `personajes.js`): esquiva baja, patada voladora al saltar, ginga, meia-lua y parado de manos. Al ganar baila samba y mezcla esos pasos de capoeira. En el perfil y en la elección de avatar también los hace.
- El Che habla con acento argentino (antes era español neutro): 11 frases nuevas en `voces/che.d9v`.
- El Garoto habla en portugués de Brasil: 11 frases propias en `voces/garoto.d9v` (2 de dolor, 3 al celebrar, 2 de poder, 2 al caer y 2 al ganar).

**Hexágono nuevo: Ataque, Defensa, Destreza, Inteligencia, Agilidad y Aura (`nivel.js`, `stats.html`, `simulador.html`, `jugar.html`)**
- Reemplazan a Ataque, Precisión, Letalidad, Supervivencia, Aguante y Versatilidad. Cada uno junta 2 o 3 datos reales del servidor (la fórmula está en `DATOS.md` y en «Ayuda skills» de cada ficha).
- El nivel de skill sigue siendo la suma de los seis (máximo 594) con los mismos rangos, así que el número de todos cambia: 23 de los 78 jugadores con nivel cambian de rango.
- Agilidad es la velocidad real, medida en las repeticiones de las partidas (`agilidad_web.py` en el PC del clan → `rounds/agilidad.json` y `modes.ca.mov`). Quien tiene menos de 10 rondas grabadas sale con «~50», el promedio, hasta que juegue.
- La ficha muestra una tarjeta por atributo con los datos que lo forman. Cambian con la misma base el arquetipo (Devastador, Blindado, Certero, Estratega, Veloz, Imponente), las skills clave, los consejos, el entrenador, el hexágono del clan y los rivales de la Torre.
- El cálculo quedó en un solo archivo, `nivel.js`; antes estaba copiado en tres páginas.
- Arreglo: en ventanas de hasta 1220 px de ancho, el recuadro «General» va arriba del hexágono y ya no tapa «Aura».

**Torre Δ9: la columna de rivales al entrar al desafío (`api/_beta/jugar.html`)**
- Al tocar «Entrar al desafío» la cámara sube por la torre desde el piso 1 hasta el piso final. Cada piso se prende al llegar y muestra en un recuadro el avatar de cuerpo entero (con su arma favorita), la foto de Steam, el nick, el skill con su rango, el arquetipo y su habilidad. El borde es del color del rango; el último piso, dorado, se queda más rato.
- Al llegar arriba se aleja, se ve la columna completa con los 7 y aparece el botón «Comenzar». Dura unos 13 segundos y se puede saltar con un clic, el botón «Saltar» o Esc. Con «reducir movimiento» del sistema se muestra directo la columna completa.
- El mapa del piso 1 se carga detrás, así «Comenzar» entra directo a pelear (antes había una tarjeta más). El servidor anota que la torre empezó recién con «Comenzar». Entre un piso y otro todo sigue igual.
- Se acomoda a PC y a celular, parado o de lado. Si sales mientras carga un piso, ya no se abre el juego igual.

**Simulador y Jugar: cada avatar baila al ganar, con su frase de celebración (`personajes.js?v=10`)**
- 3 poses nuevas de cuerpo entero para bailar (sirven para los 29 dibujos): inclinado hacia adelante, cabezazo (headbang) y en puntas de pie.
- 12 pasos (rebote, caderas, headbang, salto, giro, sentadilla, pasito, de lado a lado, puntas de pie, patada, temblor y risa) y un baile propio para cada avatar, con su ritmo: el Metalero hace headbang, el Karateca patadas y sentadillas, el Payaso saltos y giros, el Rastaman se mueve lento con las caderas, etc. `D9P.baile(id, segundos)` da el paso que toca y `D9P.bailar(canvas, id, …)` lo baila en un retrato.
- Simulador: al ganar un round, los que siguen en pie del equipo ganador bailan (guardan el arma y ponen cara de risa) hasta que empieza el siguiente. Al ganar la partida bailan mientras el que más daño hizo dice su frase de «gana», y el marcador final sale cuando la terminó (antes salía a los 2,2 s). En el marcador, los del equipo ganador bailan en su retrato. Funciona en cámara aérea y en primera persona.
- Jugar (1v1, la Torre y online): el que gana baila en la pantalla mientras dice su frase, y la tarjeta del final muestra su avatar bailando (online: todos los del equipo ganador).
- Con «reducir movimiento» del sistema el baile va a la mitad de velocidad y sin saltos.

**Torre Δ9: los rivales usan de verdad la habilidad de su arquetipo (`api/_beta/jugar.html`)**
- Antes casi todas eran números escondidos (5–15% de daño) y el rocket jump del artillero solo salía si le pegabas 50 o más de un golpe: con LG, MG o plasma no saltaba nunca.
- Ahora cada arquetipo la usa cada pocos segundos y se ve su nombre en la pantalla: el artillero hace rocket jump (para acercarse o subir alto, seguirte, cambiar de lado o escapar; sigue disparando en el aire), el demoledor se lanza de frente (Avalancha), la muralla levanta un escudo que se ve, el francotirador salta lejos si te le acercas, el electricista no suelta la LG, el impresionante entra en racha de rail, el todoterreno cambia al arma justa, el asesino se esconde y te embosca, el ojo de halcón te espera apuntando, el pro esquiva cuando le apuntas con rail o rocket y el talismán se salva una vez por round con 1 de vida (Amuleto). Cuando el ablandador te marca, la pantalla dice cuánto te queda.
- Los saltos van a un punto del piso que se elige antes, sin atravesar paredes ni techos (probado en 7 mapas chicos, 81 caídas sin quedar metido en una pared).
- Fuera de la torre el rival juega igual que antes. Arreglado de paso: los números de daño seguidos ya no salen con decimales largos.

**Portada: el desafío «la Torre Δ9» (`index.html`, `simulador.html`, `api/jugadas.js`)**
- Bloque nuevo en la portada, justo debajo del de Temporada 1: qué es la torre, las reglas en corto, los 5 mejores récords con su foto de Steam y el botón «Entrar al desafío».
- El botón lleva a `simulador.html#torre`: abre «Jugar online» y baja hasta la torre. Sin sesión, el login de Steam vuelve ahí mismo.
- `GET /api/jugadas?torre=top`: los 5 mejores sin iniciar sesión (nick, foto, pisos, rounds y tiempo; nada más). Va en una URL aparte con caché de 1 minuto, así la vista con sesión (con tu puesto) nunca sale de la caché.

**Jugar: desafío «la Torre Δ9» con récords (`api/_beta/jugar.html`, `api/jugadas.js`)**
- Panel nuevo debajo de «Servidores online»: las reglas, el dibujo de los 7 pisos con el skill de cada uno, los 5 mejores récords y el botón «Entrar al desafío».
- 7 pisos contra 7 jugadores del server: la lista de jugadores ordenada por skill se parte en 7 tramos y de cada tramo sale uno al azar (primero los que tienen arquetipo). Cada piso es al mejor de 3 en uno de los 7 mapas más chicos (por piso caminable), barajados en cada torre.
- Una sola vida: si pierdes un piso, la torre termina y la siguiente empieza de cero. Salir a mitad cuenta como abandono y guarda lo que llevabas.
- Los rivales pelean con la habilidad de su arquetipo, adaptada al 1 contra 1: Avalancha y Sin freno (Demoledor), Escudo (Muralla), Marca (Ablandador), A la cabeza (Francotirador), Rayo sostenido y Strafe (Electricista), Splash y Rocket jump (Artillero), Racha de rail (Impresionante), Arma justa y Se adapta (Todoterreno), Remate y Se esconde (Asesino), Pulso firme y Mira encima (Ojo de halcón), Amuleto (Talismán), Remate y Esquiva (Pro). Se avisan en pantalla (por ejemplo «ROCKET JUMP» bajo la mira). Solo en la torre: en el modo normal y online no cambia nada.
- Antes de cada piso: contra quién, sus habilidades, el mapa y cómo vas en la torre. Al final: pisos, rounds, daño, precisión y tiempo.
- Récords: la mejor torre de cada jugador, ordenada por pisos, después menos rounds perdidos y después menos tiempo. El servidor da un número de torre al empezar (se usa una sola vez y vence en 6 h) y revisa que los números calcen con una torre de verdad. Se guarda solo el nick y la foto del jugador, nunca el Steam ID.
- Probado en la vista previa: armado de la torre, paso de piso a piso, caída, abandono, conquista, las 12 habilidades y la API con una base de datos de prueba (24 casos).

**Simulador y Jugar: 5 temas nuevos de música (`sonido.js?v=17`)**
- Se suman a los 3 que había, en el mismo estilo de consola de 8 bits: «Turbina roja» (rock), «Yunque de plasma» (metal), «Sierra eléctrica» (thrash), «Callejón sin ley» (punk) y «Fiesta en el hangar» (ska).
- Melodías propias, compuestas para el sitio: no copian ninguna canción de juegos ni de bandas.
- Salen en «Al azar» y se pueden elegir en la lista de canciones. La parte de ska usa un pulso más ancho en la melodía para que suene a bronces (`duty` por parte).

**Jugar: el rival también se mueve en la cuenta regresiva (`api/_beta/jugar.html`)**
- En el 1v1 contra el rival simulado, antes solo tú te podías mover en el 3, 2, 1; el rival esperaba quieto. Ahora los dos se ubican: el rival camina, te busca o se acomoda a la distancia de su arma, pero nadie dispara hasta el FIGHT!
- Si ya te tenía en la mira, igual tarda una fracción de segundo en reaccionar al FIGHT!, como una persona.
- En Jugar online ya se movían todos los jugadores de los dos equipos en la cuenta regresiva.

**Simulador: «Tu personaje» va primero y la pelea (equipos, VS) queda debajo**
- En «Armar pelea», la tarjeta de tu personaje ahora está arriba y la de los equipos («Tu pelea inicial…», rojo VS azul) va justo debajo.

**Simulador: 8 personajes con voces nuevas al estilo de los primeros (`sonido.js?v=16`)**
- Rapero, Zorrón, Che, Otaku, Payaso, Therian, Karateca y Maraca tienen frases nuevas: cortas, en español neutro y sin modismos, como Centinela, Medusa o Puma. Cada uno conserva su tema y su voz; el Che ya no habla argentino y el Otaku ya no habla japonés.
- Flaite, Gordo, Alien, Pajero, Oficinista y Musculoso no cambian.
- Las voces son originales, hechas con IA de vidIQ y procesadas para el sitio. `sonido.js` les pide la versión 3 para que el navegador no use las antiguas.

**Simulador y Jugar: rivales más vivos, caras con gestos y rayo de la LG nuevo (`personajes.js?v=9`, `fps.js?v=6`, `simulador.html`, `api/_beta/jugar.html`)**
- Los rivales en primera persona tienen más animaciones: respiran cuando están quietos, bajan el arma al cambiarla, la levantan al saltar, tienen retroceso con las armas pesadas, rebotan al correr, se agachan un instante al caer de un salto y, al morir, se doblan antes de quedar tendidos.
- Sus caras cambian según lo que pasa: parpadean, se sorprenden cuando te ven, cierran un ojo para apuntar con el rail, gritan con un golpe fuerte, se enojan si disparan seguido, se ríen y se burlan cuando te matan. Con poca vida se les ve la sangre en la cara.
- La cara del rival se dibuja con el doble de detalle, así los gestos se notan aunque esté lejos.
- El rayo de la LG ahora parece un relámpago: dos hebras que se tuercen, centro blanco, halo, chispas que saltan y un brillo donde pega. Cerca de tu cámara es más fino y quieto, para que no tape la vista.
- La cara de tu HUD en Jugar también parpadea.

**Simulador: la frase al elegir avatar ya no se corta (`sonido.js?v=15`)**
- Al elegir avatar la arena se reinicia y eso callaba la frase del personaje apenas empezaba. Ahora la frase suena cuando la vista ya subió a «Tu personaje» y la arena está lista, y se escucha completa. Si no se pudo guardar el avatar, no habla.

**Simulador: al elegir avatar habla y la vista se queda en «Tu personaje» (`sonido.js?v=14`)**
- Al tocar un personaje en «Cambiar avatar», el elegido dice una de sus frases al azar (festejo, poder, victoria, dolor o caída), con su propia voz. Respeta el botón de voces.
- Antes, al elegir uno de abajo, la lista se cerraba y la página quedaba mucho más abajo. Ahora la vista vuelve a «Tu personaje», donde se ve el avatar nuevo.

**Jugar: moverse en la cuenta regresiva y lugares de partida al azar (`online.js?v=10`, `api/_beta/jugar.html`)**
- Al empezar cada round (después de morir, al reaparecer) ya te puedes mover durante el 3, 2, 1 para ubicarte, como en Clan Arena; disparar recién se puede con el FIGHT. Vale en el 1 vs 1 contra la simulación y en el juego online.
- Online, cada jugador parte en un lugar distinto del mapa, elegido al azar y lo más lejos posible de los demás, con los equipos mezclados (antes cada equipo partía amontonado en su lado). Todos parten mirando hacia el centro de la pelea. El servidor no cambió: no hubo que reiniciarlo.

**Simulador: las poses nuevas también dentro de la pelea (`personajes.js?v=8`)**
- En las peleas del simulador (Armar pelea y Partidas reales, cámara aérea y primera persona) los personajes ahora usan las mismas poses de Jugar: se agachan al esconderse o al caer de un salto, recogen las piernas en el aire, retroceden al disparar, echan la cabeza atrás al recibir un golpe y, al morir, quedan tendidos en el piso unos 3 segundos antes de desvanecerse (antes desaparecían al tiro). En primera persona el arma sigue a las manos.
- Los avatares de los equipos en «Armar pelea», de la cabecera de «Partidas reales» y de las fichas de Jugar también hacen sus poses al azar.
- Con «reducir movimiento» activado en el equipo, los avatares ya no quedan quietos: cambian de pose despacio.

**Nombre del avatar al lado de su dibujo y poses animadas en el perfil (`personajes.js?v=7`)**
- Donde sale el avatar del simulador de un jugador ahora va su nombre debajo, en chico: buscador de jugadores, equipos de «Armar pelea», cabecera y tablas de «Partidas reales», marcador final, ficha del rival y tu ficha en Jugar, y la mejor jugada de la semana en Estadísticas.
- En tu ficha del simulador, en el avatar del perfil de Estadísticas y en la lista para elegir avatar, los personajes hacen sus poses al azar en loop: quieto, caminar, agacharse, saltar, disparar y recibir un golpe, y a veces se dan vuelta. Cada uno parte a su tiempo. Si el equipo pide menos movimiento (accesibilidad del sistema), quedan quietos.

**Foto de Steam al lado de cada nick en toda la página, menos el Simulador (`live.js?v=9`)**
- Estadísticas: Resumen (récord de daño, MVP y mejor jugada de la semana, «Más activo» del Bot Training, líderes, campeones, premios), Ranking, Partidas, el detalle de cada partida (tablas, kills en orden, mejor jugada, precisión por arma), Armas, Miembros y el perfil.
- Bot Training: líderes, récords, partidas, insignias, leyendas y actividad, en las dos temporadas. Si alguien jugó con otro nick se busca su foto por su huella, sin mostrar el Steam ID.
- Portada: jugadores conectados en cada servidor y el MVP de las últimas partidas.
- La foto sale de `stats.json` y, para los miembros que falten, de `/api/steam/avatars`. Quien no tiene foto todavía muestra el ícono de Steam.

**Avatares repartidos al azar a quien no ha elegido (`personajes.js?v=6`)**
- Quien nunca eligió su personaje en «Cambiar avatar» ahora recibe uno al azar entre los 26 que son para todos (antes eran solo los 12 primeros, en orden de número de jugador). Los 3 exclusivos de THC no entran en el reparto.
- Se reparten como cartas: los 26 barajados una vez en un orden fijo y se dan por número de jugador, que no cambia. Quedan parejos (3 o 4 jugadores por personaje) y a cada uno le toca siempre el mismo en todas las páginas (estadísticas, simulador y Jugar). Quien juega en línea sin estar en las estadísticas recibe uno por su huella.
- A quien ya eligió no le cambia nada.

**Simulador y Jugar: elegir la voz del anunciador, nuevo «Vikingo gótico» (`sonido.js?v=13`, `voces/vikingo.d9v`)**
- En la barra de sonido del Simulador (al lado de 📣 Anunciador) y en Jugar (antes de empezar y en las opciones de la pausa) hay un menú para elegir la voz: 📣 Clásico (la de siempre, queda de fábrica) o 🪓 Vikingo gótico. Al elegirla dice FIGHT para oírla y queda guardada en el navegador.
- El vikingo es una voz de IA de vidIQ (voz «Harry», las mismas 35 frases del clásico) procesada para el sitio: una sola voz más grave y lenta, rasposa y oscura, en un salón de piedra, con tambor de guerra y un acorde de órgano en re menor en las frases grandes. Sale de `vikingo.py` (fuera del repo), en el mismo formato que `locutor.d9v`.
- El archivo (686 KB) solo se baja si alguien elige esa voz. No se usó ningún audio de juegos ni de paquetes del Workshop.

**Jugar (1v1 y online): más animaciones de los avatares y la cara con emociones (`personajes.js?v=5`, `online.js?v=9`, `api/_beta/jugar.html`)**
- Poses nuevas para todos los personajes, sacadas del mismo dibujo de cada uno: agachado de verdad (antes el dibujo solo se aplastaba; ahora doblan las rodillas y el arma baja con las manos), en el aire con las piernas recogidas, retroceso al disparar, la cabeza hacia atrás al recibir un golpe y tendido de espaldas al morir.
- El que cae queda tendido donde murió unos 4 segundos y después se hunde en el piso (antes desaparecía). El que gana el round o hace la kill da unos saltitos de festejo.
- Cuadro con la cara del avatar abajo al centro, entre energía y armadura, al estilo de los shooters de los 90: mira para los lados, cierra los ojos con cada golpe, grita con los golpes fuertes, se ríe al hacer una kill, frunce el ceño si dispara mucho rato seguido, se va llenando de manchas de sangre a medida que baja la energía y queda gris al morir. Es la cara de cerca del mismo personaje, al doble de detalle; el borde va con el color del equipo.
- Todo es dibujo propio hecho con código a partir de los personajes del simulador.

**Jugar online: 10 frases nuevas del anunciador y arreglo de los sonidos al morir (`online.js?v=8`, `sonido.js?v=12`, `voces/locutor.d9v` v7)**
- Frases nuevas, con la misma voz de Windows y el mismo proceso que las demás (las 25 de antes quedan idénticas, byte por byte): VOTE CALLED y VOTE PASSED / VOTE FAILED en la votación de mapa; PREPARE TO FIGHT al empezar la previa; MATCH POINT cuando un equipo queda a un round de ganar; LAST ONE STANDING cuando quedas solo en tu equipo en Clan Arena; y en el 1v1 rotativo YOU HAVE TAKEN THE LEAD, TIED FOR THE LEAD, YOU HAVE LOST THE LEAD (por rounds ganados) y NEW CHALLENGER cuando entra el siguiente de la cola.
- Arreglo: una función del 1v1 rotativo se llamaba igual que la que ubica de qué lado suena una voz, y cada muerte cortaba el aviso a la mitad: no sonaban la campana de tu kill, MULTI KILL, UNSTOPPABLE, HUMILIATION ni la voz del que cae, y los golpes fuertes no se quejaban. Ahora suenan.
- Todo es propio: no se usó ningún audio de juegos ni de paquetes del Workshop.

**Simulador: los sonidos nuevos también en las peleas de «Armar pelea» y «Partidas reales» (`simulador.html`)**
- Hasta ahora el «hit», el «kill» y las frases de racha solo sonaban en Jugar y Jugar online. Ahora suenan también cuando pelean los personajes solos.
- «Hit»: el tic de cada golpe, más agudo cuanto menos daño. Como se ve la pelea entera, suena más bajo y de a uno cada 0,09 s; mirando en primera persona suena solo el del jugador que sigues.
- «Kill»: las campanas junto al palitroque de cada frag (en primera persona, solo los frags del que sigues).
- El anunciador dice **MULTI KILL** cuando uno solo mata a todo el equipo rival en un round (2 vs 2 o más), **DOMINATING** y **UNSTOPPABLE** cuando un equipo gana 5 y 7 rounds seguidos, y **GODLIKE** después de «Red/Blue wins» si ganaron la partida sin perder un round. Cada una sale con su nombre sobre el jugador (el que más kills lleva del equipo, en las rachas).

**Jugar online: menos ping por la conexión directa (`online.js?v=7`, `servidor_online.py` en el PC)**
- El servidor del PC no desactivaba el algoritmo de Nagle: por la conexión directa (https) Windows retenía cada respuesta chica unos 40 ms esperando el acuse del otro lado. Ahora cada conexión va con `TCP_NODELAY`.
- El ping de la lista de servidores ahora es la ida y vuelta de la consulta, sin contar abrir la conexión ni el cifrado (el servidor manda `Timing-Allow-Origin`). Antes sumaba todo eso y salía bastante más alto que el ping real.

**Chat del sitio al estilo de Telegram: conectados, mensajes privados y emojis (`chat.js?v=3`, `api/_lib/chat.js`)**
- Globos de mensaje como en Telegram: los tuyos a la derecha en verde, los demás a la izquierda con su foto, cada nombre con su color y la marca Δ9 para el clan. Un mensaje de puros emojis o iconos (hasta 6) se ve grande y sin globo.
- Tres pestañas: **General** (el chat de siempre), **Conectados** (quién tiene alguna página del sitio abierta con sesión de Steam en los últimos 3 minutos, aunque no abra el chat; con el interruptor «Aparecer conectado» cada uno se oculta) y **Privados** (tus conversaciones, con los no leídos).
- Mensajes privados: se abren tocando a alguien en Conectados o el sobre ✉ junto a su nombre en el General. Solo los pueden pedir sus dos participantes; se guardan los últimos 100 de cada conversación y se borran solos tras 30 días sin mensajes. Cada uno puede bloquear a otro para que no le escriba. Tienen el mismo freno de 3 segundos que el General.
- Panel de emojis con categorías (recientes, iconos de Quake, caras, gestos, corazones, animales, comida, juegos, cosas y banderas) y 9 iconos de Quake nuevos: trofeo, corona, botiquín, jump pad, teleport, ping, NS, WP y TY. En Windows las banderas se ven como dos letras (Windows no trae dibujos de banderas).
- El número de la pestaña del chat suma los mensajes nuevos del General y los privados sin leer. No se guarda Steam ID ni IP.

**Jugar online: votación de mapa con F1 y F2, como en Quake Live (`online.js?v=6`, `mapas_lista.js?v=8`, `servidor_online.py` en el PC)**
- En el menú del juego (Esc) está «🗺 Votar mapa»: abre la cuadrícula de mapas con buscador y se elige cualquiera de los 27 que tienen 3D.
- A todos les aparece arriba a la izquierda un cuadro con el mapa pedido, quién lo pidió, los votos y los segundos que quedan. Se vota con **F1** (sí) o **F2** (no), o tocando los botones del cuadro en el celular. El que la pide cuenta como sí.
- Pasa apenas más de la mitad de la sala vota sí y se cae si la mitad o más vota no. A los 20 s gana lo que tenga más votos entre los que votaron: si nadie vota en contra, cambia solo. Si estás solo en la sala, cambia al tiro.
- Al cambiar empieza una partida nueva en ese mapa; cuando termina, sigue la rotación normal. Una votación a la vez, y quien pidió una que no pasó espera 30 s para pedir otra.

**Sonidos al estilo de Quake, todos propios (`sonido.js?v=11`, `online.js?v=5`, `voces/locutor.d9v` v6)**
- Nuevo «hit»: el tic cuando le pegas a alguien (en el 1 contra 1 y en Jugar online), más agudo cuanto menos daño, como el hitbeep de Quake Champions. En línea reemplaza al tic de escudo que había.
- Nuevo «kill»: dos golpes de campana en cada kill tuya. El palitroque de cada frag sigue igual.
- El anunciador suena más grave y con eco de arena, al estilo de Quake 3 (se calcula al tocarlo; las voces de los personajes no cambian).
- Frases nuevas del anunciador, con la misma voz y el mismo proceso que las de antes (las 21 anteriores quedan idénticas): MULTI KILL, DOMINATING, UNSTOPPABLE y GODLIKE. En el 1 contra 1: DOMINATING con 5 rounds seguidos, UNSTOPPABLE con 7 y GODLIKE al ganar sin perder un round. En línea: MULTI KILL con dos kills en menos de 3 s y UNSTOPPABLE con 3 kills sin morir. No cuentan en las estadísticas guardadas (api/jugadas.js solo guarda las medallas de antes).
- No se usó ningún audio de juegos ni de los paquetes del Workshop: todo se hace con código o con la voz de Windows.

**Simulador: 14 personajes nuevos con voces propias (`personajes.js`, `api/personaje.js`, `voces/*.d9v`)**
- Rapero, Flaite, Zorrón, Che, Gordo, Pajero, Oficinista, Musculoso, Alien, Payaso, Therian, Otaku, Karateca y Maraca. Son dibujos propios de 16×20 como los demás, toman el color del equipo y cada uno tiene su leyenda cómica de guerrero de la arena.
- Son para todos y se eligen en «Cambiar avatar», pero nadie los recibe por defecto (`serie: 2`): a quien nunca eligió personaje no le cambia el que tenía.
- Cada uno tiene 11 frases (2 de dolor, 3 al celebrar, 2 de habilidad, 2 al caer y 2 al ganar) en chileno; el Che habla argentino y el Otaku mezcla japonés y frases de anime y videojuegos. Son voces sintéticas hechas para el sitio: no hay audio sacado de videos ni voces de personas reales.
- Los archivos de voz solo se descargan para los personajes que están peleando.

**Jugar online: conexión directa al PC del clan por No-IP, con Cloudflare de respaldo (`online.js?v=4`)**
- El juego prueba primero `https://delta9.servebeer.com:27970` (el No-IP del PC, con certificado de Let's Encrypt que se renueva solo). Si no responde en 2,5 s, usa el túnel de Cloudflare como antes. Menos ping y una dirección que no cambia al reiniciar.
- En el PC (fuera del repo): `servidor_online.py` atiende también con https en el puerto 27970 y deja el túnel en 127.0.0.1:27969; `certificado.py` y la tarea «Delta9 certificado jugar online» renuevan el certificado; reglas de firewall para TCP 27970 y 80. Todo explicado en `C:\Delta9_prueba\online\MANUAL_ONLINE.md`.

**Jugar online: las partidas PvP del minijuego se guardan y salen en la lista del Simulador (`online.js?v=3`, `api/jugadas.js`, `simulador.html`)**
- Al terminar una partida en las salas online del minijuego, el navegador de cada jugador manda la tabla final (nombre, equipo, kills, muertes, daño y rounds ganados y perdidos; nada de la cuenta). La misma tabla se guarda una sola vez: `d9:pvp:todas` (últimas 50) y `d9:pvp:p:<sh>` (las de cada uno).
- En la lista salen como **PvP online**, con la sala y el modo (1v1 rotativo o por equipos). El detalle muestra quién ganó, quién hizo más daño y más kills, y la tabla de jugadores. Cuentan para «Solo las mías». Todavía no se graban para verlas de nuevo.
- Es historial: el resultado lo mandan los navegadores, no cuenta para el ranking. No cambia nada en el PC ni en los servidores de Quake Live.

**Simulador: una sola lista de partidas con su tipo (PvE, PvP online o IA vs IA) y el detalle de cada una (`simulador.html`, `api/peleas.js`, `api/_beta/jugar.html`)**
- «Partidas jugadas» del juego y la lista del Simulador ahora son una sola, abajo de la página. Dentro del Simulador el juego ya no muestra la suya; fuera de él sigue igual.
- Cada partida dice qué fue: **PvE · vs avatar IA** (una persona contra la simulación de un jugador), **PvP online** (personas contra personas en las salas del clan) o **IA vs IA** (las simulaciones, con MATCH o RETO si corresponde). Las PvP se guardan desde la entrada de arriba.
- Al tocar una partida se abre su detalle con el estilo de una partida de Estadísticas: marcador grande, quién ganó, mejor round, mejor puntería, medallas, tabla de jugadores (rounds, daño, daño por round, precisión, mejor arma), round por round y armas de cada uno. Las PvE con grabación tienen «▶ Ver repetición», que se abre en el juego; las IA vs IA tienen «↻ Simularla de nuevo».
- Desde hoy las peleas IA vs IA guardan el detalle de cada jugador (daño, kills, muertes, daño recibido, tiros, aciertos y arma con más kills). Las anteriores solo tienen el marcador y quién hizo más daño.
- Botón «Solo las mías» (con sesión de Steam) y, en «Jugar online», tus totales de PvE.

**Simulador: cada apartado muestra su propio resumen, con la opción de ver todas (`simulador.html`)**
- La lista de abajo ahora se ve en los tres apartados y muestra solo lo de ese apartado: «Armar pelea» las peleas armadas y los retos, «Partidas reales» las simulaciones con los jugadores de una partida real (MATCH) y «Jugar online» las partidas 1v1 terminadas en el juego (de `api/jugadas`, solo con sesión de Steam).
- Cada pelea lleva su marca: SIMULADA, RETO, MATCH u ONLINE. Las online muestran el daño de los dos, la dificultad del rival y a quién simulaba.
- Botón «Ver todas las simulaciones»: junta las de los tres apartados, de la más nueva a la más antigua, con cuántas hay de cada tipo.
- Al salir del juego la lista online se vuelve a leer, para que aparezca la partida recién jugada.

## 2026-12-21

**Jugar online: 1v1 rotativo como Rocket Arena 3, pantalla completa y el logo del clan en los menús (`online.js?v=2`, `api/_beta/jugar.html`)**
- La sala «Δ9 · Arena #2» ahora es un 1v1 rotativo (hasta 8 jugadores): pelean dos y el resto espera en la cola mirando la pelea. El que pierde el round va al final de la cola y entra el siguiente; el que gana se queda. A los 5 minutos gana quien ganó más rounds (si empatan: menos perdidos, después más daño).
- Arriba se ven los dos que pelean con sus rounds ganados y el reloj de la partida («QUEDAN 4:12», en rojo los últimos 30 s). En la cola dice cuántos rounds faltan para entrar. Tab y la pantalla final muestran una sola tabla por rounds ganados. La lista de servidores dice quién pelea y quién está en la cola.
- Si se va uno de los que pelean, entra el siguiente de la cola y el round empieza de nuevo. En el rotativo no se cambia de lado.
- Pantalla completa: tecla F (se puede cambiar) o el botón «Pantalla completa» en las opciones del menú; se recuerda y se vuelve a poner al tocar Jugar o Seguir. Sirve en el 1v1 contra el rival simulado y en el online. En celular ya era automática.
- El logo del clan (THC Δ9) arriba de todos los menús del juego (pausa, inicio, fin de partida) y junto a «Servidores online».

**Jugar online de verdad: servidores de Clan Arena en el PC del clan, como en Quake Live (`online.js`, `api/_lib/online.js`)**
- En la pestaña «Jugar online» hay una lista de servidores como la de Quake Live: nombre, modo, mapa, jugadores y ping, con la foto del mapa y quién está en cada equipo. Se entra con «Entrar» o doble clic, con la sesión de Steam.
- Dos salas: «Clan Arena #1» (hasta 4 contra 4) y «Clan Arena #2 · Duelo» (1 contra 1). Gana el primer equipo que llega a 7 rounds; después cambia el mapa solo.
- Como en Quake Live: calentamiento hasta que haya alguien en cada equipo, cuenta 3-2-1, FIGHT, el que muere mira a sus compañeros hasta el round siguiente, tabla con Tab, chat con T, marcador arriba y avisos de quién mató a quién. Esc abre el menú sin parar la partida (volver, cambiarse de equipo o salir).
- El servidor (`servidor_online.py`, no está en el repo) corre en el PC del clan con prioridad baja para no molestar a los servidores de Quake: con 8 jugadores usa cerca del 3 % de un núcleo y 27 MB de memoria. Él decide el daño (tope por arma, sin pegarse a sí mismo ni a compañeros) y los rounds.
- La página llega a él por un túnel de Cloudflare: `api/servers.js?online=1` dice dónde está ahora (el PC la avisa con una clave que solo está en el PC; aquí solo va su huella sha256). Para entrar, `api/steam/me?online=1` da una ficha de un solo uso y el servidor la canjea por el nombre y la huella `sh`. El Steam ID nunca sale.
- Sin funciones nuevas en `/api` (siguen 12). Si el servidor está apagado, la lista lo dice.

**Los 33 mapas sin paredes falsas ni bordes que atrapen, y la ventana de mapas con fotos en todos los modos (`mapas/3d/`, `choque.js`, `mapas_lista.js`)**
- Todos los mapas se hicieron de nuevo como Thunderstruck y Dead and Gone: sin las piezas que no van en Clan Arena, con el cielo abierto y con los choques reales del mapa. En «Jugar online» el jugador, el rival y los tiros chocan con lo que se ve en los 33 (`fps.js?v=5` los baja de nuevo).
- `choque.js?v=5`: en la unión de dos pisos que no calzan justo el jugador ya no se queda pegado sin pared (sube como en un escalón).
- Revisión automática (`revisa_bordes.js`): 260 puntos por mapa caminando en 8 direcciones. Antes del arreglo había jugadores pegados en Tetrahydrocannabinol, Mine Entrance y Dead and Gone; ahora en 32 mapas no queda ninguno y en Dead and Gone quedan 3 que son del mapa original (dos rincones en V y la baranda invisible sobre el vacío).
- Ventana de mapas común (`mapas_lista.js`): la misma de Armar pelea, con la foto de cada mapa, ahora también en «Jugar online» (antes era una lista desplegable). Dentro del juego se abre en la página de afuera, a pantalla completa. En «Partidas reales» cada partida muestra la foto chica de su mapa y su nombre.
- En celular: solo la lista de nombres, agrupada por letra, con las letras al costado para saltar (tocar o deslizar el dedo). Sin fotos ni buscador.
- `mapas_3d.py` (no está en el repo) ahora aplica el arreglo a todos los mapas (`CHOQUES = None`). El del PC del clan sigue siendo el antiguo: si hace un mapa nuevo, sale sin el arreglo.

**Ya no hay página `/jugar`: el 1v1 se juega solo en la pestaña «Jugar online» del Simulador**
- `/jugar` ahora lleva a `simulador.html#jugar` (redirección en `vercel.json`), igual que los links viejos y el inicio de sesión.
- El juego lo sirve `api/jugar.js` solo para el marco de la pestaña (`/api/jugar?dentro=1`, con sesión de Steam); abierto aparte, vuelve a la pestaña.

**El 1v1 se juega dentro de la pestaña «Jugar online», ficha «Tú» con más estadísticas y agacharse**
- Simulador, pestaña «Jugar online»: con sesión de Steam ya no es solo la presentación: están el rival, el mapa, las opciones y las partidas jugadas. El juego va en un marco (`/jugar?dentro=1`, función `jugarDentro` de `simulador.html`) que ocupa toda la pantalla mientras se juega. `/jugar` sigue funcionando solo. El botón de la portada abre la pestaña.
- Ficha «Tú»: 8 datos de Clan Arena, cada uno con el promedio de los jugadores con 30 rounds o más; lo que falta para el rango siguiente, las 4 armas con más kills, atributo más fuerte y más débil, últimas 5 partidas, medallas y avatar.
- Agacharse: tecla C (se puede cambiar) y botón «Agacha» en celular. Como en Quake: 40 de alto en vez de 56, la vista 14 más abajo y a un cuarto de la velocidad; con techo encima no se puede parar (`choque.js?v=3`). El rival todavía no se agacha.

**Jugar: detalle de cada partida y volver a verla (`/jugar`, `api/jugadas.js`)**
- En «Partidas jugadas», «Detalle» abre la partida round por round (quién lo ganó, cuánto duró, con cuánto quedó, daño), la precisión y el daño con cada arma y las medallas de los dos.
- «▶ Ver» (también al terminar) repite la partida en 3D: pausa, barra de tiempo, round anterior y siguiente, velocidad de x¼ a x4, y tres vistas (los ojos de cada uno o desde atrás). Teclas: espacio, flechas, V y Esc.
- La grabación son posiciones y tiros dentro del juego, comprimidos en el navegador; nada de la cuenta de Steam. Se guardan las últimas 100, hasta 90 días. Las partidas de antes no tienen detalle ni grabación.

**Elegir la música, buscador con avatar, skill y ELO, y avatar de Steam en las fichas (`buscador.js`, `sonido.js`, `simulador.html`, `/jugar`)**
- Se puede elegir entre las 3 canciones (Puente levadizo, Cobre vivo, Cielo abierto) o dejarla al azar: en el simulador, junto al botón Música; en `/jugar`, antes de empezar y en la pausa. Cambia al momento y vale para las dos páginas (se guarda en el navegador).
- La lista del buscador muestra avatar de Steam, nivel de skill, ELO y tipo. `/jugar` usa ese mismo buscador para elegir rival; el código es común (`buscador.js`).
- El avatar de Steam sale también en cada jugador de Armar pelea, con su nivel, y en la ficha "Tu personaje".

**«Jugar» pasa del menú a una pestaña del Simulador, y menú sin cortes**
- Se quitó «Jugar» del menú de todas las páginas. Ahora es la pestaña «Jugar online» del Simulador (`simulador.html#jugar`), con una captura del juego y el botón a `/jugar`; sin sesión, el botón lleva a entrar con Steam.
- Portada: el banner del simulador tiene el botón «Juega 1v1 · versión 1.0b».
- Estadísticas, Bot Training y Simulador: con sesión de Steam y entre 1441 y 1700 px de ancho, el nombre junto al avatar tapaba el final del menú. Ahora el nombre se ve al lado del avatar solo desde 1701 px; en el resto, dentro del menú del avatar (`sesion.js?v=3`).

**Thunderstruck y Dead and Gone sin paredes falsas, con choques reales y carteles del clan (`mapas/3d/`, `fps.js`, `choque.js`, `pisos.js`, `/jugar`)**
- Se quitaron las piezas que no van en Clan Arena y el cielo de Dead and Gone, que se dibujaba como un muro de ladrillos verdes.
- En `/jugar`, el jugador, el rival y los tiros usan los choques reales del mapa (`choque.js`, datos en la cabecera del `.bin`) y no el piso aprendido por cuadros: ya no explotan tiros en el aire junto a los bordes ni se queda uno metido en un muro. Los tiros solo chocan con lo que se ve.
- Las escaleras se suben caminando, sin saltar, también partiendo quieto pegado al escalón y a 144 o 240 cuadros por segundo.
- Carteles con los banners que ya usa el server: los dos de Thunderstruck y, en Dead and Gone (que no tiene), los dos estandartes de las torres. `cartel-2x1.webp` y `cartel-bandera.webp`.
- Los demás mapas siguen igual. Estos dos se generaron con una versión nueva de `mapas_3d.py` (lista `CHOQUES`): si `mapas_auto.py` los rehace en el PC del clan con la versión anterior, se pierde el arreglo.

**Jugar: sensibilidad de 0 a 10 y botones a gusto en celular (`/jugar`)**
- Barra de sensibilidad de 0 a 10, de a 0.1, con botones − y +, antes de jugar y en la pausa (PC y celular). Usa la escala de Quake; 5.7 es la «Normal» de antes. Se guarda en el navegador.
- En celular, Pausa → «Mover y cambiar tamaño»: se arrastra cada botón y se agranda o achica (60% a 200%). «De fábrica» los devuelve. También se guarda.

**Chat flotante en todas las páginas (`chat.js`)**
- Pestaña verde en el borde izquierdo (Discord y Reclutamiento siguen a la derecha). Leer es libre; para escribir se entra con Steam. Ventana chica (290x400) y semitransparente; en celular es una tarjeta abajo a la izquierda, sobre el teclado.
- 26 iconos de Quake dibujados para el sitio (armas, poderes, armaduras, medallas, GG, EZ). En el mensaje viajan como `:rl:`, `:quad:`, etc.
- Cada uno borra sus mensajes; los miembros de `DELTA9_MIEMBROS` pueden borrar cualquiera y su nombre sale en verde. Máximo 240 letras y un mensaje cada 3 segundos.
- Se guardan los últimos 100 mensajes en la misma base Redis (`d9:chat`), sin Steam ID. Se ven los últimos 60.
- La API es `/api/peleas?chat=1` (código en `api/_lib/chat.js`) y no un archivo propio, porque ya hay 12 funciones en `/api`, el máximo del plan gratis de Vercel. Otra función nueva también tendría que ir dentro de una existente.
- No aparece en la ventana pequeña del simulador ni mientras se juega en `/jugar`.

**Jugar: estadísticas por equipo, con nivel, rango y arquetipo (`/jugar`)**
- Tab y pantalla final: equipo rojo (tú) y azul (rival) por separado, con foto, nombre y rounds grandes, arquetipo, hexágono, nivel de skill y rango.
- El nivel y el rango salen también en el marcador, sobre el rival, en la pausa, al elegir rival, en tu ficha y en las partidas jugadas.
- Nuevo `nivel.js`: copia de los rangos, ejes, íconos y fórmulas de `stats.html` (Clan Arena). Si allá cambian, hay que cambiarlos aquí.

**Jugar: estadísticas en vivo con Tab (`/jugar`)**
- Manteniendo Tab (se puede cambiar) se ven rounds, daño, precisión por arma y medallas de los dos, sin pausar. En celular, tocando el marcador.

**Jugar: una barra de volumen por sonido (`/jugar`)**
- En la pausa: general, música, efectos, voces y anunciador. 50% es la mezcla de siempre; al soltar la barra se oye una muestra. Se guarda en el navegador.
- `sonido.js?v=9`: agrega `D9S.niveles()`. El simulador no lo usa y suena igual.

**Jugar: energía y armadura al centro (`/jugar`)**
- Abajo al medio, una barra roja a la izquierda (energía) y una azul a la derecha (armadura), con su número. La roja parpadea con 50 o menos.

**«Jugar» en el menú de todas las páginas**
- Lleva a `/jugar`, que pide iniciar sesión con Steam. Dentro del juego hay un enlace para volver al simulador.
- El menú se ajustó para caber entero en todos los anchos (a 1920 px ya se cortaba con el botón «Entrar con Steam»).

**Jugar, beta 1.0b: abierto a cualquiera con sesión de Steam, y partidas jugadas (`/jugar`)**
- Se quitó la lista de desarrolladores de `api/jugar.js` (`DELTA9_DEVS` ya no se usa). Sin sesión, la página pide iniciarla. Sigue fuera del menú y de Google.
- Al final de la página, «Partidas jugadas»: las tuyas, con totales, y las de todos. Se guardan solas al terminar la partida.
- `api/jugadas.js` (nuevo): últimas 30 de cada uno, últimas 50 de todos y totales, en la misma base Redis. Sin Steam ID. El resultado lo manda el navegador, así que no sirve para ranking.

**Jugar, beta 1.0b: todas las armas, zoom, strafe jump, teclas, sonido y medallas (`/jugar`, solo desarrolladores)**
- Las 9 armas (teclas 1 a 9), cada una con su modelo 3D. La granada es una granada: gira, rebota y explota a los 2,5 s; el rocket tiene cuerpo y llama. El rival también las usa todas, con sus favoritas primero.
- Zoom (clic derecho), salto más alto y física de Quake: el strafe jump gana velocidad (se ve en `ups`, tope 950).
- En la pausa: cambiar cualquier tecla y las opciones de sonido, que son las mismas del simulador. Las teclas quedan guardadas en el navegador.
- Medallas en pantalla con anunciador y voces, y resumen al final. Explosiones, chispas, humo, sangre y marcas en las paredes.
- 60 Hz: el 3D se muestra directo, el cielo se pinta solo donde se ve y en tarjetas integradas no se suavizan los bordes (de 16 a 5 ms por cuadro en una Intel HD 530, a 1280x720). Si igual no alcanza, baja sola la resolución.
- `fps.js?v=3`: agrega `golpe`, `malla`, `marca`, `suave`, `cam.fov` y `cam.cara`; el simulador no los usa y se ve igual.

**Simulador Δ9™ · Jugar, beta 1.0b solo para desarrolladores (`/jugar`)**
- 1 contra 1 en primera persona, en PC y celular, contra la simulación de un jugador real del server: recorre el mapa, pelea a su distancia y acierta con su precisión real de cada arma.
- No está en el menú ni en Google. `/jugar` pasa por `api/jugar.js`: sin sesión de Steam pide iniciarla, y solo entra quien esté en la lista de desarrolladores (huella `sh`, más `DELTA9_DEVS` en Vercel). El juego vive en `api/_beta/jugar.html`.
- `pisos.js`: `D9N.crear` acepta `extra.pasa` para no unir celdas con una pared entre medio (el simulador no lo usa).

**Simulador: peleas más fluidas (`simulador.html`)**
- Antes cada personaje disparaba unos 2 s y pasaba 6 a 13 s solo moviéndose y saltando: en un 1v1, dos tercios del tiempo nadie disparaba.
- Ahora, mientras se reubica, sigue tirándole a su rival sin acertar. Esos tiros no hacen daño ni cuentan en la precisión, y no usan el azar de la pelea: quién gana y el pronóstico quedan exactamente iguales (comprobado con 800 partidas por cruce).
- Saltan menos en el mismo lugar: los saltitos son solo para esquivar mientras pelean.
- En 1v1 la pausa más larga sin disparos bajó de 17 a 5 s.

## 2026-12-20

**Portada: el banner del simulador se llama "Simulador Δ9™" (`index.html`)**
- El título decía "Simulador de encuentros"; ahora usa el mismo nombre que el menú.

**Twitch: arreglo al guardar (`api/canal.js`, `twitch.js`)**
- La dirección del servidor pasó de `/api/twitch` a `/api/canal`: algunos bloqueadores de anuncios cortan las que dicen "twitch" y la página mostraba "Revisa tu conexión".
- Si igual falla la conexión, el aviso ahora menciona el bloqueador.

**Portada: banner del simulador con escenas reales animadas (`index.html`, `img/sim-*`)**
- Cuatro videos cortos sin sonido, grabados del simulador: primera persona, cámara aérea, 4 vs 4 y mejor jugada. Pasan solos; también se eligen abajo, y hay botón de pausa.
- El texto invita a revisar las partidas reales y a simular de 1v1 hasta 4vs4.
- Cada video (0,9 MB) se baja cuando le toca y solo corre a la vista. Con ahorro de datos o movimiento reducido quedan las fotos.
- Se quitó `img/simulador.webp`, que ya no se usa.

**El simulador ya puede aparecer en Google (`simulador.html`, `sitemap.xml`)**
- Se quitó la marca `noindex` de cuando la página estaba oculta, y se agregaron `canonical`, Open Graph y su línea en el mapa del sitio.

**Twitch en el perfil (`twitch.js`, `api/twitch.js`, `stats.html`, `sesion.js`)**
- El menú que se abre al tocar el avatar de Steam tiene "Agregar Twitch", en Estadísticas, Bot Training y Simulador. Acepta el nick o el enlace del canal, y se puede cambiar o quitar.
- El perfil del jugador muestra el ícono de Twitch y su nick, con enlace al canal. Cada uno cambia solo el suyo.

**Bot Training Δ9™ y Simulador Δ9™: nombre en el menú y leyenda de derechos (las 4 páginas)**
- El menú principal dice "Bot Training Δ9™" y "Simulador Δ9™". El recuadro de la pelea también se titula "Simulador Δ9™", igual que la pestaña del navegador y todas las ventanas que abre desde Estadísticas ("Simulador Δ9™ · Partida real", "· Reto", "· La revancha", "· Mejor jugada"). Se usa ™ porque las marcas no están inscritas: ® solo cuando estén en INAPI.
- `bot.html` y `simulador.html` llevan al pie una leyenda de propiedad intelectual. El simulador no tenía pie de página.

**Simulador: un clic en la pantalla pausa y otro sigue (`simulador.html`)**
- Vale en las dos cámaras, en pantalla completa y en el celular. En pausa se ve un ▶ grande. Antes de empezar, el clic parte la pelea.
- El clic sobre un personaje ya no abre sus estadísticas en otra pestaña: pausa, como en el resto de la pantalla. Siguen en "Ver stats" y en la tabla final.

**Simulador: el mismo menú de las páginas de estadísticas (`simulador.html`)**
- El menú principal tiene los mismos 8 enlaces, en el mismo orden y con los mismos estilos que Estadísticas y Bot Training. Antes tenía 4.

**Simulador: el anunciador con más energía (`voces/locutor.d9v`)**
- Las 21 frases suenan a grito, más fuertes y con un golpe grave debajo; "Fight!", "Holy shit!" y los ganadores llevan un acorde. La cuenta regresiva quedó más corta.

**Simulador: voz del anunciador mucho más grave (`voces/locutor.d9v`)**
- Las 21 frases pasan de unos 120 a unos 84 Hz, con más cuerpo y eco. Sigue siendo voz de sintetizador hecha para el sitio.

**Simulador: la cámara aérea usa los mapas en 3D (`fps.js`, `simulador.html`, `mapas/3d/`)**
- La vista aérea se dibuja en vivo con el mismo mapa 3D de la primera persona, en perspectiva y desde más arriba: se ve nítida de cerca y de lejos, con las paredes enteras y la luz del mapa.
- Si una pared o un techo tapa a un jugador, se abre un hueco alrededor suyo. Las paredes se cortan un poco más arriba del jugador que está más alto.
- Mientras llega el 3D, o si el navegador no puede, se ve el dibujo plano de antes (`mapas/<mapa>.webp`), que también sigue en la cuadrícula para elegir mapa.
- Los `.bin` se generaron de nuevo: `mapas_3d.py` dejaba las superficies curvas con el frente al revés. En primera persona se ven igual.
- Solo cambia cómo se mira: no toca quién gana ni cómo se mueven.

**Simulador: anunciador con cuenta regresiva y ganador, y palitroque en cada frag (`simulador.html`, `sonido.js`, `voces/locutor.d9v`)**
- Cada round parte con "3, 2, 1, Fight!", con los jugadores quietos en su lugar. A x4 y x8 va directo al "Fight!".
- Al terminar el round el anunciador dice "Red wins", "Blue wins" o "Round draw", y al final quién ganó la partida.
- Cada frag suena a palitroque (bola y pinos), hecho por código como los demás efectos.
- Las voces de los personajes y la música bajan; los efectos y el anunciador suben. Los volúmenes por grupo están en `GRUPO` (`sonido.js`).
- Botón "Anunciador" aparte del de "Voces": se puede silenciar uno y dejar el otro.

**Historial por jugador, semana completa y mapas automáticos (`armar_web.py`, `publicar_web.py` y `mapas_auto.py`, en el PC del clan)**
- `armar_web.py` genera `jugadores/<id>.json` con las últimas 52 partidas de cada cuenta por modo, y el perfil ya no muestra solo las que caían entre las últimas 60 del sitio.
- `stats.json` trae todas las partidas de los últimos 8 días aunque sean más de 60.
- `mapas_auto.py` (nuevo) dibuja la imagen y el 3D de los mapas nuevos, de a uno y solo con los servidores vacíos.

**Mejores jugadas en primera persona, y los mapas del simulador en cuadrícula (`jugadas.js`, `stats.html`, `simulador.html`, `rounds/jugadas.json`)**
- En la lista de partidas, en el resumen y en el detalle hay un botón para ver la mejor jugada de esa partida. Abre la ventana del simulador, por los ojos de quien la hizo, con la última kill en cámara lenta. Solo Clan Arena con grabación.
- En Resumen, al lado del MVP, la mejor jugada de la semana (últimos 7 días).
- En cada perfil, en una franja chica junto al avatar, su mejor jugada histórica.
- Los puntos salen de la grabación: kills seguidas (hasta 6 segundos entre una y otra) y qué tan rápidas, quedar solo contra varios y ganar el round, medallas, poca vida y daño. La fórmula está en `jugadas_web.py`, en el PC del server; no cambia ninguna estadística.
- El simulador elige el mapa en una cuadrícula con la imagen y el nombre de cada uno, con buscador. Las miniaturas están en `mapas/mini/`.
- El texto al final de una jugada ya no sale cortado en pantallas angostas: baja a la línea siguiente.
- En Partidas reales ya no aparecen el cambio de mapa ni "Cómo se calcula": son repeticiones, en el mapa en que se jugaron.

**Simulador: cámara aérea o primera persona, y pantalla completa (`fps.js`, `simulador.html`, `mapas/3d/`)**
- En plena pelea o repetición se cambia de cámara: la aérea de siempre o primera persona, eligiendo por los ojos de quién mirar (parte con quien entró con Steam). En primera persona también se elige tocando a un jugador en las listas de los costados. Si cae, sigue con un compañero.
- Los mapas en primera persona son los del server, con sus paredes, texturas y luces. `mapas/3d/<mapa>.bin` (triángulos) y `.webp` (texturas a 128 px y luces) se generan en el PC del server con `mapas_3d.py`; cada uno se baja solo cuando se usa. Un mapa sin esos archivos queda con la cámara aérea.
- Pantalla completa: la pelea y los controles, que se esconden solos. Teclas: espacio pausa, C cambia de cámara, flechas cambian de jugador, F o Esc para salir.
- Botón de pausa, y girar el teléfono ya no reinicia la pelea.
- Solo cambia cómo se mira: no toca quién gana ni cómo se mueven. En las partidas grabadas el giro es el que hizo cada jugador; la inclinación hacia arriba o abajo se estima, porque no se graba.

**Simulador: mapas reales, jump pads y portales, listas con energía y medallas con sonido (`simulador.html`, `pisos.js`, `sonido.js`)**
- Los 26 mapas de la lista se dibujan con sus paredes, texturas y luces (`mapas/<mapa>.webp`). Si falta la imagen de un mapa, se usa el piso de antes.
- Jump pads en verde con su recorrido y portales en morado con su salida; los peleadores de las peleas armadas los usan para moverse.
- A los costados, la lista de cada equipo con personaje, nombre, energía en número y barra.
- Medallas en la pelea, con el nombre sobre el jugador y un anunciador: Impressive, Excellent, Rocket air, First frag, Perfect, Headshot y Holy shit (3 kills en 4 segundos). En las partidas reales salen las que se ganaron de verdad; Holy shit se calcula con la misma regla.
- La voz del anunciador (`voces/locutor.d9v`) es de sintetizador, hecha para el sitio; no es el audio del juego. Se apaga con las voces de los personajes.

**Perfil: la sección del avatar del simulador es más chica**
- Queda en una franja con el dibujo, el nombre, el título y el botón. La leyenda aparece al dejar el mouse encima y se lee completa en el simulador.

**Jugadores del simulador con link a sus stats, y avatar en el perfil (`simulador.html`, `stats.html`)**
- En el simulador, los nombres de los jugadores llevan a su perfil en otra pestaña. En la pelea, con el mouse encima de un personaje se marca su nombre y el clic abre sus stats.
- El perfil de Estadísticas muestra el avatar del simulador con su leyenda (el elegido en `/api/personaje` o el que le toca). El botón para retar queda en la misma tarjeta; en el perfil propio, el de cambiar avatar.

**Simulador: la pelea inicial es la tuya**
- Quien entró con Steam parte en 1 vs 1 contra el jugador con quien más partidas de CA comparte en `stats.json` (juntos o en contra; si empatan, con quien más se enfrentó). Si no tiene partidas en esa lista, contra el de ELO más parecido. Sin sesión sigue al azar.
- Al pasar a 2, 3 o 4 por lado se quedan los jugadores que ya estaban y el resto se completa al azar.
- Esa pelea no se escribe en la dirección, así se calcula de nuevo en cada visita. Los links compartidos y las peleas que uno arma se respetan.

**Simulador: leyendas nuevas para los 15 personajes**
- Ahora son cómicas y cuentan cómo cada guerrero llegó a la arena; se quitó el tema de la música y el rock.

**Simulador: "Tu personaje" con nick, avatar, resumen y leyendas**
- El nick sale grande, con el rango de skill, el tipo de jugador y el enlace al perfil. El dibujo se llama "Avatar" y lleva su leyenda.
- Resumen de Clan Arena: números principales, las 4 armas con más kills y su precisión, skills, medallas y el hexágono con los mismos 6 atributos de Estadísticas. Si cambia `RX` o `SK_TIERS` en `stats.html`, hay que cambiar `EJES` o `RANGOS` en `simulador.html`.
- Cada uno de los 15 personajes tiene título e historia (`HISTORIAS` en `personajes.js`); también se leen al elegir avatar.

**Simulador: peleas en los mapas reales del server**
- En vez de los 3 escenarios inventados hay una lista con los 26 mapas aprendidos de las partidas grabadas (`rounds/mapas/`), con su nombre real. Parte en Thunderstruck.
- Los personajes caminan, saltan y buscan su distancia por el piso real del mapa, con la misma vista de las repeticiones (`pisos.js` calcula los caminos). Quién gana se calcula igual que antes.
- `mapas-reales.json`: los nombres, sacados de los archivos de los mapas del server. Un mapa nuevo con partidas en `stats.json` aparece solo en la lista cuando ya existe su piso.
- La revancha de una partida real se juega en el mapa de esa partida, si está en la lista.
- La música es una de las 3 canciones al azar en cada pelea, sin repetir la anterior.
- Las peleas guardadas con los escenarios antiguos se siguen viendo; `api/peleas.js` acepta los mapas nuevos.

**Simulador: 12 frases más para Jesús**
- Pasa de 11 a 23 frases. Las nuevas van al final de `voces/jesus.d9v` y se reparten con `EXTRA` en `sonido.js`; los demás personajes siguen con 11.

**Simulador: tu personaje y mapa de la pelea (`simulador.html`)**
- "Tu personaje" muestra el personaje en grande con las estadísticas de CA de quien inició sesión, su arquetipo y sus habilidades. La lista se abre con el botón "Cambiar".
- Los exclusivos THC solo aparecen en la lista de los miembros del clan (antes los demás los veían apagados).
- La pelea muestra el nombre del mapa; en las partidas reales, el mapa donde se jugó.

**Ícono de Steam en Bot Training y Simulador (`sesion.js`, `bot.html`, `simulador.html`)**
- El mismo botón y menú de Estadísticas: entrar con Steam (vuelve a la misma página), "Mi perfil" y "Cerrar sesión". En la ventana pequeña del simulador no aparece.
- Está en un archivo compartido, `sesion.js`; Estadísticas sigue con el suyo, porque su sesión también abre el Entrenador.

**Simulador: tres personajes exclusivos para miembros THC**
- Rastaman, Metalero y Jesús en `personajes.js` (`thc: true`), dibujos propios. Solo cambian el aspecto: no tocan estadísticas ni tipos de jugador, y nadie los recibe por defecto.
- `/api/personaje` solo los guarda y los muestra para cuentas de `DELTA9_MIEMBROS`; quien sale de la lista vuelve a su personaje fijo. Los demás los ven bloqueados con la marca THC.
- Voces propias: 11 frases cada uno (`voces/rastaman.d9v`, `metalero.d9v`, `jesus.d9v`), hechas con voces de catálogo, sin imitar a nadie: eco dub, gutural con distorsión y eco de catedral.
- Portada: se quitó el recuadro chico con la pelea animada bajo los botones (y `anuncio.js`). Queda la tarjeta grande del simulador.

**Round por round y repetición real de las partidas (`stats.html`, `simulador.html`, carpeta `rounds/`)**
- Estadísticas: al abrir una partida hay una fila con sus rounds, del color de quien ganó. Cada uno muestra quién quedó vivo, kills, muertes, daño hecho y recibido, y las kills en orden. El botón "Ver este round" abre su repetición.
- Simulador, "Partidas reales": la partida se repite con los movimientos, armas, disparos, daño, muertes y tiempos que grabó el servidor, sobre un piso armado con los lugares que pisaron los jugadores. Se puede ver completa o por round. Velocidad x1 nueva (tiempo real).
- Si una partida no tiene grabación, todo queda como antes (la pelea recreada). La revancha no cambia.
- Los archivos los hace `rounds_web.py` en el PC del clan (ver DATOS.md). Publicar las posiciones de los jugadores lo autorizó kike.

**Portada: tarjeta del simulador y un poco más de brillo (`index.html`)**
- Tarjeta "Simulador de encuentros" bajo Temporada 1, con botones a "Armar una pelea" y "Ver partidas reales". El dibujo (`img/simulador.webp`) es propio: personajes de `personajes.js` sobre el escenario Fundición de `mapas.js`.
- "Simulador" en el menú de la portada, como en las demás páginas. Se mantiene el anuncio chico bajo los botones.
- Colores en un punto medio entre el tono sobrio del 18 dic y los de antes: rojo `#d0392a`, verde `#5ccb7c`, dorado `#ecaa38`. Arte de la portada y tarjetas más claros, fondo y textos grises un poco más claros. Sin halos de neón. Todo en el bloque "Un poco más de brillo"; las imágenes no cambian.

**Simulador: el link a una partida baja directo hasta ella (`simulador.html`)**
- Al abrir `simulador.html#partida=ID` la página queda en las estadísticas y la pelea de esa partida, no en la lista.

**Simulador: estadísticas de la partida en "Partidas reales" (`simulador.html`)**
- El cuadro de la partida elegida muestra lo que hizo cada jugador: kills, muertes, daño, daño recibido, precisión, precisión por arma y medallas. Se quitó el botón "Ver la partida en Estadísticas".

**Simulador: barra de servidores en vivo (`simulador.html`)**
- La misma barra de arriba que ya tienen la portada, Estadísticas y Bot Training (`livebar.js`). En la ventana pequeña no aparece.

**Estadísticas → Simulador: la partida con sus datos reales y su revancha (`stats.html`, `simulador.html`)**
- El botón de una partida ahora dice "Ver esta pelea animada" y la recrea con los datos que tuvo ese día (antes usaba las estadísticas de hoy). Termina con el marcador real.
- Botón "¿Qué pasaría en la revancha?" arriba y en el marcador final: los mismos equipos con las estadísticas de todas sus partidas, con pronóstico. Desde ahí se puede volver a la partida real.
- El mismo botón está en "Partidas reales" (reemplaza a "¿Y si la juegan de nuevo?").
- Una partida abandonada no tiene marcador: ahí queda "Simular este match", como antes.

**Simulador: apartado "Partidas reales" (`simulador.html`)**
- Lista de las últimas partidas de Clan Arena del server. Al elegir una, la pelea la recrea con la puntería, el daño y las armas que cada jugador tuvo en esa partida, y termina con el marcador real.
- El marcador del final muestra los datos reales: kills, daño, precisión, armas y medallas. El orden de los rounds y los movimientos son recreados, porque `stats.json` no los trae.
- Cada partida tiene su link (`simulador.html#partida=ID`; `#partidas` abre la lista). "¿Y si la juegan de nuevo?" lleva los mismos equipos al simulador normal.
- Estas recreaciones no se guardan en "Últimas peleas".

**Simulador: valores de fábrica (`simulador.html`)**
- Parte en el mapa Fundición y a velocidad x2 (antes Bastión y x4).

**Simulador: voces de los personajes (`voces/`, `sonido.js`, `simulador.html`)**
- Los 12 personajes hablan, cada uno con su voz y 11 frases propias: al recibir un golpe fuerte, al eliminar a un rival, al usar la habilidad de su tipo de jugador, al caer y al ganar la pelea.
- El round siguiente espera a que terminen de hablar; "Saltar round" los calla y sigue de inmediato.
- Hablan dos a la vez como máximo, y la música baja mientras tanto. Botón "Voces" para apagarlas; solo se descargan las de los personajes que pelean.
- Frases originales con actitud de juego de los 90, dichas por voces sintéticas: no hay voces ni frases de otros juegos.

**Simulador: música y sonidos (`simulador.html`, `sonido.js`)**
- Cada mapa tiene su canción propia, rock de consola de 8 bits: "Puente levadizo" (Bastión), "Cobre vivo" (Fundición) y "Cielo abierto" (Observatorio). Parte con la pelea, se repite sin corte y al terminar suena una fanfarria.
- Las armas, explosiones, saltos y quejidos tienen sonido, y cada jugador su propio tono de voz. Se oyen del lado de la arena donde pasan.
- Botones "Música" y "Efectos" y control de volumen junto a la velocidad; lo elegido queda guardado en el navegador. Se calla al cambiar de pestaña.
- Todo es original y se genera por código: no hay audios ni melodías de otros juegos.

**Simulador: parte en 1 vs 1 y buscador de jugadores (`simulador.html`)**
- Al entrar se arma un 1 vs 1 al azar (antes 4 vs 4). Los links compartidos siguen abriendo con sus equipos.
- Cada puesto tiene un buscador que sugiere mientras se escribe, en vez de la lista larga. Ignora símbolos y números usados como letras ("filo" encuentra a «MgL»FiL0ﾒ), perdona una letra equivocada y también busca por tipo de jugador ("artillero"). Se maneja con mouse, dedo o teclado.

**Simulador: últimas peleas con sus resultados (`simulador.html`, `api/peleas.js`)**
- Bajo la arena hay una lista con las últimas peleas simuladas por todos los visitantes: equipos, resultado, mapa, hace cuánto fue, quién hizo más daño y quién la hizo. Muestra 8 y con "Ver más" llega a 30. Arriba van quién ganó más, la más reñida y la mayor paliza de esa lista.
- Cada pelea que termina se agrega sola, también las de la ventana pequeña ("MATCH" para una partida simulada, "RETO" para un reto con Steam). "Revancha" carga esos equipos y el mapa.
- Son de entretención: no cuentan para el ranking ni tocan `stats.json`. La pelea se juega en el navegador, así que `/api/peleas` solo revisa que el resultado sea posible (jugadores de `stats.json`, 10 rounds para el ganador) y acepta una cada 3 segundos por visitante. Guarda huellas `sh`, nunca Steam ID ni IP.
- "La hizo" sale de la sesión de Steam: el nombre del jugador, con enlace a su perfil, o su nombre de Steam si no tiene partidas en nuestros servidores. Sin sesión dice "visitante sin Steam".

## 2026-12-19

**El simulador ya está a la vista (`stats.html`, `bot.html`, `index.html`)**
- "Simulador" se agregó al menú de Estadísticas y al de Bot Training.
- En la portada, bajo los botones, hay un recuadro que lleva al simulador: dos mini personajes peleando, con nombres al azar de jugadores y diálogos inventados en broma (`anuncio.js`). Se detiene cuando no está a la vista y queda quieto si el equipo pide menos movimiento.

**Simular una partida jugada y retar a otro jugador (`stats.html`, `simulador.html`)**
- En el detalle de una partida de CA hay un botón "Simular este match": pelean los mismos jugadores, con sus estadísticas actuales, y se ve el resultado real para comparar. Sirve con equipos desparejos y de más de 4.
- En el perfil de otro jugador hay un botón "Retar en el simulador": 1 vs 1 contra el jugador de quien mira. Es obligatorio entrar con Steam; se reconoce por la huella `sh`, nunca se muestra el Steam ID. Si falta la sesión, al volver de Steam el reto se abre solo.
- Los dos se abren en una ventana pequeña sobre Estadísticas (`simulador.html?mini=1`, con `&partida=ID&r=…&b=…` o `&reto=ID`). Ahí el pronóstico usa 200 partidas y acepta a quienes tienen menos de 3, avisando que pelean casi con el promedio.

**Simulador: pantalla final de estadísticas (`simulador.html`)**
- Al terminar la pelea aparece un marcador como el del juego: ganador, resultado, rounds y duración; por jugador, kills/muertes, daño, daño recibido, precisión, mejor arma y MVP. Al tocar un jugador se ven sus armas (precisión, daño y kills) y sus medallas: Impressive, Excellent, First frag y Perfect.
- Los datos salen de esa pelea, no del historial. El motor los registra solo en la pelea que se ve (`E.det`), no en las 500 del pronóstico.

## 2026-12-18

**Simulador: más peso a las estadísticas y sin atascos en las esquinas (`simulador.html`)**
- Las habilidades de arquetipo ya no regalan rounds. Antes Muralla ganaba unos 16 puntos de probabilidad por round y Asesino unos 6, y eso daba vuelta duelos. Ahora son más suaves y lo que dan se descuenta del daño (tabla `AJUSTE`): con las mismas estadísticas todos los tipos ganan cerca del 50%. Si se cambia una habilidad, hay que volver a medir.
- Revisado con las partidas reales de CA: el daño y las muertes por round predicen quién gana; agregar el ELO no mejora el pronóstico, así que no se usa.
- Los personajes cambian de posición seguido, cruzan al otro lado cuando no tienen espacio y se separan de sus compañeros. Antes podían pasar más de 30 s en un borde; ahora menos de 1 s.

**Simulador de encuentros CA, página oculta (`simulador.html`, `personajes.js`, `mapas.js`, `api/personaje.js`)**
- Mini juego de 1 vs 1 a 4 vs 4, solo Clan Arena: se arman dos equipos con jugadores reales (3 o más partidas de CA), se simulan 500 partidas a 10 rounds con sus estadísticas y se ve la pelea animada. El tipo de jugador decide cómo ataca y cómo se defiende; se puede apagar con "Habilidades".
- 12 personajes y 3 arenas (Bastión, Fundición, Observatorio) **propios de Delta 9**, dibujados con código. No usar modelos, texturas ni mapas de Quake: son de sus autores.
- Cada jugador elige su personaje en "Tu personaje", entrando con Steam. `/api/personaje` guarda solo la huella `sh` y el nombre del personaje, nunca el Steam ID.
- La elección se guarda en la base Upstash Redis `delta9-personajes` (plan Free, conectada al proyecto en Vercel → Storage; variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`). Todos ven el personaje de cada uno. Si la base se desconecta, la elección queda solo en el navegador de cada jugador.
- Está oculta: `noindex`, fuera de `menu.js`, de las demás páginas y de `sitemap.xml`. Se entra por `/simulador.html`. Al lanzarla hay que agregarla al menú y al sitemap, y poner canonical y Open Graph.

**Las estadísticas ya llegan por cuenta de Steam (scripts del PC del clan)**
- `armar_web.py`, `estilos.py`, `avatares.py` y `bot_web.py` agrupan y cruzan por cuenta de Steam, no por nombre. `stats.json` trae la huella `sh` en `players[]`, en cada jugador de `matches[]` (con `mvpSh` y `leastDmgSh`), en `members[]`, en Bot Training y en `playstyles.bySh` (sigue `byName`). El Steam ID no se publica: solo la huella.
- Cada cuenta tiene un `id` fijo para siempre (no cambia si se cambia el nombre); los ids de hoy se mantuvieron. `name` es el último nombre con que jugó en los servidores Delta 9 y `aliases` trae los anteriores.
- Resultado: s1mpmato (hoy sg4_), brave (hoy Arm) e iSuckNiKnow (hoy k1llgrave) recuperaron su tipo de jugador: Asesino, Ojo de halcón y Artillero. Jugadores con tipo: 23 → 27. Mismos 83 jugadores y 60 partidas.
- Respaldo de los scripts y los datos en el PC del clan: `delta9-web\respaldo-2026-12-18-0216`.

**Jugadores identificados por Steam ID (huella `sh`), no por nombre**
- Nuevo `ids.js` (lo cargan `stats.html` y `bot.html`): si `stats.json` trae la huella `sh` en las partidas, el MVP, los miembros, los tipos de jugador y Bot Training, la página une todo por cuenta de Steam y muestra siempre el nombre actual. Un cambio de nombre en Steam ya no parte las estadísticas de nadie.
- Los scripts del PC del clan tienen que empezar a agrupar por Steam ID y publicar esas huellas: qué campos van y dónde, en `DATOS.md` → "Identidad del jugador". Mientras no lo hagan, la página funciona igual que antes, por nombre.
- Motivo: s1mpmato y brave (vzx.) tienen 11 o más partidas en Amistosos y no tienen tipo de jugador, e iSuckNiKnow perdió el suyo el 17/12.

**Portada auto-ajustable en computador (prioridad 1920×1080)**
- El arte ahora siempre cubre todo el ancho (antes, en ventanas bajas como 1920×1080 con barras del navegador, quedaba más angosto y se veían bordes a los costados).
- Si la ventana es baja, se recorta solo el cielo de arriba (hasta 4,2% del ancho; 80 px en 1920) para que el texto y los botones entren en la primera pantalla. El texto empieza justo debajo del letrero verde (70% del alto del arte) y se compactaron un poco sus espacios.
- Probado en 1903×912, 1920×969, 1440×789, 1536×730, 1366×657, 1280×900 y 2560×1290. En 1366×657 los botones quedan a unos 40 px del borde y hay que bajar un poco.

**Portada: tono más sobrio (`index.html`)**
- Paleta menos saturada: rojo `#b23a2e`, verde `#72b088`, dorado `#d4a24c` (antes `#de3424`, `#4ade6b`, `#ffb020`).
- Botones sin halo de neón: "Ver estadísticas" en rojo apagado con sombra suave; "Entrar al servidor" con borde claro neutro; "Entrar" de servidores, "Más" y la etiqueta "Clan THC Δ9" en el mismo rojo.
- Sin brillos verdes en títulos, menú, barra en vivo e historia; tarjetas y servidores con sombra oscura en vez de resplandor; Temporada 1 en dorado apagado.
- Pestañas laterales de Discord y Reclutamiento en tonos más oscuros (solo en la portada; `discord.js` no cambia).
- Arte de fondo con menos saturación y contraste (`banner-thc5.webp`) y el fondo desenfocado de los costados también más apagado.

**Portada en celular (hasta 440 px)**
- El fondo muestra más escena: se ven los dos soldados a los costados, el logo queda debajo de la cabecera (no detrás) y la etiqueta roja empieza justo después del letrero verde "Delta 9 Tetrahydrocannabinol", sin taparlo. Banner de 94vw de alto, imagen a 168vw, bajada 10vw.

**Portada: el soldado de la izquierda recupera protagonismo**
- Se volvió a recortar `img/banner-thc5.webp` (2400×1210) empezando más arriba, para que el soldado de la izquierda entre completo y no quede bajo la cabecera. La franja oscura superior es más angosta y la viñeta de los costados más suave. El banner pasa a `min(50.4vw,88vh)` de alto.

**Miembros: plantilla oficial de QuakeClub (`api/clan.js`, `stats.html`)**
- Los integrantes nuevos del clan en QuakeClub (Telito y vldcl) no salían en Miembros porque la lista viene de `stats.json` (la arma `armar_web.py` en el PC del clan con el registro del bot) y ahí no estaban.
- Nueva función de Vercel `/api/clan`: lee la plantilla pública del clan en QuakeClub y devuelve solo nombre, rol, ELO CA, puesto y la URL del avatar (**nunca el Steam ID**). Caché de 15 minutos.
- `stats.html` (`sumarPlantillaQC`) suma a Miembros a quien está en QuakeClub y falta en `stats.json`, con la etiqueta 『Δ9』 y su ELO de QuakeClub si no tiene uno en nuestros datos. No quita a nadie. Si QuakeClub no responde, la página queda igual que antes.
- Los nombres con códigos de color de Quake (FireHawk, Hitokiri) ahora se ven con sus colores en Miembros, en vez de `^3` y `^1`.
- **Sublíderes:** MikeDaniels y yisus aparecen como **Sublíder**, con borde y rol en cian plateado (el fundador sigue en naranja/dorado). Se definen en `ROLES_CLAN` de `stats.html`, porque QuakeClub solo distingue fundador y miembro. Miembros se ordena ahora: fundador, sublíderes y luego el resto por ELO.
- Pendiente: para que los nuevos puedan ver su perfil y el Entrenador, hay que agregar sus Steam ID a la variable `DELTA9_MIEMBROS` de Vercel (ver README).

**Portada: nuevo arte de fondo (`index.html`)**
- El banner de la portada ahora usa el nuevo arte del clan (logo THC Δ9 con los soldados de Quake), en `img/banner-thc5.webp`. Se recortó al formato del banner centrado en el logo, con leve ajuste de contraste y saturación, viñeta hacia el negro de la página y la franja superior oscurecida para que el menú y "DELTA9 QUAKE" se lean bien.
- Se eliminó el banner anterior (`img/banner-thc4.webp`); también se cambió en el fondo desenfocado de los costados (`.hero::before`).
- El fondo es **más alto** (2400×1111: incluye el suelo y la lava de abajo) y **se funde detrás del texto de bienvenida y de la tarjeta de Temporada 1**: el texto sube sobre la parte baja del arte (oscurecida), y una copia difuminada del arte continúa hacia abajo hasta desvanecerse (`.hero` con más espacio abajo y `main.wrap` con margen negativo encima).

## 2026-12-17

**Bot Training: comenzó la Temporada 1 (17 de diciembre al 16 de enero)** (yisus)
- `index.html`: cartel "Bot Training · Temporada 1" en la portada, con enlace a `bot.html`.
- `bot.html`: portada "La Temporada 1 ya comenzó", con las fechas y los días que quedan. Las Novedades cuentan D-AI-bot9, la calibración de 3 matches, la insignia como llave para subir, la escala 1 contra 1 y los comandos nuevos. Sale "Próximamente" (ya está hecho).
- `bot.html`: el apartado parte de cero con la temporada y la página se muestra también cuando todavía no hay partidas. Las estadísticas anteriores quedan en la pestaña **Pretemporada** (`bot_pretemporada.json`, archivo fijo): no cuentan para la temporada.

**Servidores en vivo: salían caídos porque cambió la IP del PC del clan** (kike)
- La IP pública pasó de `181.43.46.49` a `181.43.46.10`, y la web buscaba nuestros servidores en ql.syncore.org con la IP vieja: los mostraba OFFLINE aunque estaban arriba.
- `api/servers.js`: IP nueva y, si la dirección exacta no aparece, busca el **mismo puerto con "Delta9quake.com" en el nombre** del servidor. El botón ENTRAR usa la dirección encontrada. Así un cambio de IP ya no los deja como caídos.
- `index.html` / `live.js`: IP nueva en el botón "Entrar al servidor" y en el respaldo; el botón se actualiza solo con la dirección real del Multi-Mod.
- Después (pedido de kike): la IP se saca del dominio **`delta9.servebeer.com`** (No-IP, lo mantiene al día el DUC del PC del clan). Las tarjetas muestran y copian `delta9.servebeer.com:puerto` para el `/connect` de la consola; los botones ENTRAR (`steam://`) siguen con la IP que da ese dominio. En celular la dirección va con letra un poco más chica para que la tarjeta no se salga (probado a 360 y 375 px).

## 2026-12-12

**Bot Training: Novedades más llamativas y plegadas** (kike)
- La sección **Novedades** (PR #5 de yisus) ahora es un cartel: etiqueta amarilla "Novedades · 12 dic 2026", título grande en mayúsculas y amarillo "¡Nueva versión del Bot Training!" y la leyenda "12 niveles para entrenar · desafía al Gran Maestro".
- Todo el detalle (escalera, `!reto`, insignias, bots, mapas, comandos) queda **plegado** bajo "▸ Ver todo lo nuevo…"; se abre al tocarlo.
- **Próximamente** (D-AI-bot9) pasa a un recuadro aparte, más discreto (gris, borde punteado), también plegado ("▸ Próximamente · el bot cambia de nombre (ver más)").
- Solo cambia `bot.html` (HTML y CSS). Probado a 375 px y en escritorio.

**Bot Training: la insignia del escalón 4 ahora es Implacable** (yisus)
- La insignia del escalón 4 de Bot Training pasa de "Ablandador, 400 de daño por cada kill" a **Implacable (IPL), "292 de daño por round"** (aviso de kike: por kill solo se lograba perdiendo rounds; Ablandador es un rol de equipo). **Ablandador** queda solo como arquetipo de equipo (estadísticas generales). Mismo id interno (`ablandador`): quien la tenía la conserva. El texto de la tabla Insignias sale de `bot_web.py` (repo delta9-desarrollo) en `stats.json`; la línea en Novedades lo explica.

## 2026-12-10

**Perfil: las últimas 52 partidas del jugador**
- La sección de partidas del perfil ahora muestra **"Sus últimas 52 partidas"** del jugador en el modo elegido, en vez de solo las suyas que caían dentro de las últimas 52 del sitio. Las lee de `jugadores/<id>.json`, que debe generar `armar_web.py` (formato en `DATOS.md` → "Historial por jugador"). Las partidas viejas también abren su detalle.
- Mientras ese archivo no exista, el perfil se ve como antes, pero el subtítulo aclara "entre las últimas N del sitio".

## 2026-12-09

**Estadísticas: resúmenes de partida alineados por columnas**
- **Tarjetas de partida (`stats.html#partidas`):** rojo y azul usan las mismas columnas de ancho fijo con líneas suaves entre columnas; si un equipo tiene menos jugadores (ej. 4 vs 3) se rellena con filas vacías para que cada fila y el Total queden a la misma altura en los dos lados. La tarjeta de Rocket Arena también va alineada.
- **Detalle de partida (`#m-<id>`):** Equipo rojo y Equipo azul comparten exactamente las mismas columnas (como en Bot Training). Las columnas de números tienen ancho fijo y la de Jugador toma el resto; los nombres largos con insignias pasan a una segunda línea en vez de cortarse.
- **Si la grilla no alcanza, se achica la letra:** hasta 1240 px la tabla del detalle usa letra y columnas más chicas (a 1024 px entra entera); en el celular las tarjetas achican la letra y entran completas, y el detalle (10 columnas) achica la letra y se desliza de lado.

**Bot Training: nuevo orden de secciones y del Ranking completo**
- Orden de `bot.html`: Récords, Líderes, Humanos vs Bot, Escalera de niveles, Ranking completo, Partidas recientes, Más activos.
- **Ranking completo** parte ordenado por **nivel ganado** (de mayor a menor) y, si empatan, por **K/D contra el bot**. El K/D también desempata al ordenar por cualquier otra columna.
- Lista plegada: la altura de 5 filas deja espacio para la barra de desplazamiento horizontal (en pantallas angostas tapaba la 5.ª fila).

**Bot Training: Ranking completo y Partidas recientes plegados a 5 filas**
- En `bot.html`, **Ranking completo** y **Partidas recientes** muestran 5 filas y abajo "▼ pasa el cursor para ver…". Al pasar el cursor (o tocar, en el celular) se abren enteras; al salir vuelven a 5 y se cierra el detalle de partida que estuviera abierto. Mientras se escribe en "Buscar jugador" el ranking sigue abierto.

**Bot Training: las partidas casuales por equipo y tablas alineadas**
- **Casuales por equipo:** en "Partidas recientes" las casuales muestran el marcador **equipo rojo – equipo azul** y los nombres con el color de su equipo (ej. "MikeDaniels + 1 bot vs RickySkull, kikedread"). El detalle trae una tabla por equipo, con los bots en el suyo. Los exámenes siguen como bot – humano.
- **Bots de cada equipo:** el archivo de partidas dice cuántos bots hubo, no en qué equipo. Si un equipo no tiene humanos, son todos de ese; si no, se reparten para que los equipos queden parejos. Si no cuadra (3 partidas), la página lo dice. La fila del bot trae stats calculadas (≈) solo cuando todos los humanos están en el otro equipo.
- **Tablas alineadas:** las tablas del detalle (bot, rojo, azul) usan las mismas columnas de ancho fijo, con líneas suaves entre columnas, para que K, M, daño, etc. queden uno bajo el otro.

**Bot Training: partidas recientes con examen o casual y el detalle del match**
- **`bot.html`, nueva sección "Partidas recientes"** (después de la escalera de niveles), en lugar de "Últimas contra el bot": todas las partidas contra el bot, 20 a la vez con "Ver más", y filtros **Todas / Exámenes / Casuales**.
- **Color por tipo:** **dorado = examen** (`!examen` o test `!ingreso`; si ganó un `!examen`, dice a qué rango subió) y **azul = casual** (cualquier otra partida contra el bot).
- **Al tocar una partida se abre el detalle del match como en Amistosos:** fecha, servidor, modo, duración, marcador grande, tabla del bot y de los humanos (K, M, daño, recibido, neto, precisión, mejor arma, medallas) y precisión por arma. El servidor no guarda estadísticas del bot: su fila (≈) sale de lo que hicieron y recibieron los humanos.
- **Nivel del bot:** si no quedó guardado en `rango_bot.db` pero la partida es del servidor de entrenamiento desde el 2026-12-01 (nivel forzado a 5 por yisus), sale "Bot nivel 5 · nivel por defecto del servidor". Antes de esa fecha sigue "nivel sin dato".
- No se publica el informe del entrenador de cada examen ni quién tomó el test: solo que fue examen, su nivel y si subió de rango.

**Bot Training con detalle: nivel del bot, stats finales y rango**
- **Ficha de cada jugador:** la tarjeta "Nivel ganado al bot" pasa a ser **Rango contra el bot**: rango (Novato, Aprendiz, Soldado, Veterano, Maestro o "Sin rango"), partidas y victorias contra el bot, el nivel más alto al que le ganó y su ELO contra el bot. Antes salía "—" para casi todos: solo 5 jugadores tienen ficha en `rango_bot.db`.
- **Nueva sección "Sus partidas contra el bot"** al final de la ficha: todas sus partidas contra el bot con fecha, mapa, **nivel del bot**, marcador bot–humanos, K/M, daño y resultado. Al tocar una se abren sus **stats finales**: kills, muertes, K/D, daño hecho y recibido, precisión, daño por ronda, puntos, duración, precisión/kills/daño por arma, medallas y con quién jugó.
- `stats.html#pb-<id>` abre la ficha bajando directo a esa sección. La usan la tarjeta de rango y `bot.html`.
- **`bot.html`:** al tocar un jugador del ranking se va a sus partidas contra el bot; nueva columna **Rango**; en "Últimas contra el bot" sale el nivel del bot, el daño recibido y la precisión. En Miembros, "Nivel ganado al bot" pasa a "Rango contra el bot".
- **El nivel del bot por partida solo existe para parte de las partidas:** el servidor lo guarda (en `rango_bot.db`) solo en los match de una persona contra un bot que llegan al final, los que cuentan para el rango. En el resto (bots de relleno, varias personas o alguien se fue) sale "nivel sin dato". Hoy son 11 de 168. Para tenerlo en todas, el plugin `estadisticas.py` tendría que anotar el nivel del bot (cambio en el servidor, pendiente de autorización).
- Los datos los agrega `bot_web.py` en el PC del clan (corre después de `avatares.py`, ver `DATOS.md`).

## 2026-12-08

**Insignia de skill: vuelve el número**
- A pedido de Enrique, la insignia corta (listas, líderes, partidas, mejores por arma, tipos) vuelve a ser el hexágono de color **con el número de skill** adentro, como antes; tenue si es provisional (10–29 rondas). La columna Skill del Ranking y la leyenda de rangos también vuelven a la insignia con número, y en la tabla del Ranking vuelve también a la **izquierda de cada jugador**.
- **Nombre de Steam junto al avatar:** vuelve el nombre y "Miembro Δ9" al lado del avatar (en pantallas de más de 1440 px; en las más chicas va solo dentro del menú de usuario). Se ajustó un poco el espacio entre las opciones del menú para que quepa sin cortarse.

**Menú principal y sesión de Steam (`stats.html`)**
- Con la sesión iniciada, el cuadro de Steam (avatar + nombre + Salir) cortaba el menú ("Mi perfi", "Bot Tr", o "Bot Training" desaparecía). Ahora la sesión es solo el **avatar** con una flecha; al tocarlo se abre un **menú de usuario** con nombre, rol (Miembro Δ9 / Steam), **Mi perfil** y **Cerrar sesión**. Se cierra al elegir, al tocar fuera o con Esc, y queda por encima de las pestañas de Discord y Reclutamiento.
- Se quitó **Mi perfil** del menú principal (ahora está en el menú de usuario; `#yo` sigue funcionando).
- Sin sesión, el botón "Entrar con Steam" muestra el texto solo en pantallas de 1700 px o más (si no, solo el ícono).
- Entre 861 y 1100 px de ancho se muestra solo el emblema (sin el texto DELTA9 QUAKE) para que el menú completo quepa.

**Revisión de estadísticas (8 correcciones aprobadas por Enrique)** · plan en el Project "pagina web" (`delta9quake/revision-stats-2026-12-08.md`)
1. **Resumen:** las cifras de arriba dicen "Partidas recientes" y "Rondas recientes" con el rango de fechas, porque `stats.json` trae solo las últimas partidas (los perfiles usan todo el historial).
2. **Récords de un match:** ya no cuentan a quien abandonó (`quit`), no hizo nada (menos de 50 de daño y 0 kills), o se fue a spec / jugó menos de la mitad (campos opcionales `spec` y `time`, documentados en `DATOS.md`; falta que el servidor los envíe). Ej.: sale KAKAROTTO del "Peor daño" con 0 de la partida 1113.
3. **MVP de la semana:** "Jugó N de las M partidas de la semana y fue MVP en X".
4. **ELO:** con menos de 3 partidas en QuakeClub se muestra "sin ELO" / "—" en vez del 1500 por defecto (JohnWilliams, HUNTER7777, Sheep1, etc.).
5. **Ranking:** usa `season.minRounds` (50): con puesto solo quien tiene 50 rondas en el modo; el resto va abajo, sin puesto. El título aclara que el orden es por el ELO de QuakeClub.
6. **Skill provisional:** con 10–29 rondas la insignia se ve tenue y dice "provisional".
7. **Insignia de skill:** en listas, partidas, líderes, buscador y tarjetas ahora es un hexágono con el color del rango (pasa el mouse para ver "Leyenda · 541"). El número grande queda en el perfil y en la columna Skill del Ranking.
8. **Limpieza:** borrados `stats.js` y `styles.css` (ninguna página los usaba).

## 2026-12-07

**Avatares de Steam con los Steam ID de QuakeClub (script del PC del clan)**
- Nuevo `avatares.py` para el PC del clan (va después de `armar_web.py`): baja de los rankings públicos de QuakeClub el Steam ID de cada jugador registrado y lo guarda en la base local privada `steam_ids.json`, junto con los de nuestras partidas (`partidas.jsonl`, que tienen prioridad). Luego pide a Steam el avatar y escribe **solo la URL** en `players[].avatar` de `stats.json`. Los Steam ID nunca llegan al repo.
- `api/steam/avatars.js` descarta el avatar "?" por defecto de Steam (se muestra el logo).

## 2026-12-07

**Mi perfil y Entrenador personal (privado)**
- Nuevo menú **Mi perfil** (`stats.html#yo`): con la sesión de Steam abre el perfil del jugador que inició sesión. Sin sesión pide entrar con Steam.
- Nueva sección **Entrenador** en el perfil de cada jugador: sus ejes más bajos con su número frente a la mitad del servidor, consejos y un ejercicio; sus fortalezas y cómo aprovecharlas; su peor y mejor arma frente a quienes la usan; racha reciente; mejor y peor mapa; siguiente nivel del bot. Solo lo ve **el propio jugador** y los **miembros Δ9** (que pueden ver el de cualquiera); a los demás les sale bloqueado.
- La ayuda "¿Cómo subo mi skill?" ya no muestra los ejes más bajos de un jugador a quien no puede ver su entrenador (solo la explicación general).
- Cómo se reconoce al jugador: `/api/steam/me` devuelve `sh` = sha256("delta9:" + Steam ID) recortado a 20 letras, y `avatares.py` (PC del clan) agrega el mismo `players[].sh` a `stats.json`. Los miembros también por su nombre en `DELTA9_MIEMBROS`. Nunca va el Steam ID.
- Límite: es un bloqueo de la página. Los datos con que se calcula (los de `stats.json`) siguen siendo públicos.

## 2026-12-05

**Descarga de ioquakelive: siempre la versión más nueva (preview incluida)**
- `releases/latest` de GitHub no cuenta las preview: seguía bajando la v3.1.4. Ahora `index.html` pide a la API la lista de versiones y cambia los enlaces a la más nueva (hoy v3.1.5-preview-4, con el arreglo del límite de GitHub). Si la API falla, quedan los enlaces `latest`.
- macOS Intel ya no viene en las versiones nuevas: ese enlace sigue en la v3.1.4.

**Login con Steam: nombre y avatar sin `STEAM_API_KEY`**
- `api/_lib/steam.js`: si no hay clave de la API (o falta algún jugador), el nombre y el avatar se leen del perfil público de Steam (`/profiles/<id>/?xml=1`).
- `api/steam/me.js`: las sesiones que se crearon sin nombre ni avatar los completan al vuelo, sin tener que volver a iniciar sesión.

**Rareza de los tipos de jugador**
- Cada tipo tiene una rareza fija: **Normal** (Demoledor, Ablandador, Muralla), **Infrecuente** (Artillero, Electricista, Francotirador, Impresionante), **Raro** (Asesino, Ojo de halcón, Todoterreno, Talismán) y **Legendario** (Pro player). Se midió con los 18 jugadores de Amistosos con 3+ partidas.
- Etiqueta de color en cada tarjeta de tipo (gris, verde, azul, naranjo), junto a "Su estilo" en el perfil y en el texto al pasar el mouse por un ícono. Los tipos se ordenan de normal a legendario.
- **El tipo principal es ahora el más difícil que desbloqueó** (legendario > raro > infrecuente > normal; empate: el que menos jugadores tienen). Cambiaron Kainen y FiL0: de Francotirador a Ojo de halcón.

**Para que la página aparezca en Google**
- `index.html`, `stats.html` y `bot.html`: títulos y descripciones con lo que la gente busca (Quake Live, Chile, Delta 9, clan, ranking), `canonical` a `https://www.delta9quake.com/...`, `robots` y la vista previa completa al compartir (Open Graph con URL, tamaño y texto de la imagen, y tarjeta grande para X).
- Portada: datos estructurados (JSON-LD) del clan (`Organization`: nombre, otros nombres, logo, 1998, Discord y QuakeClub) y del sitio (`WebSite`). La etiqueta "CLAN THC Δ9 · QUAKE LIVE" pasa a ser el `<h1>`; se ve igual (comparado antes y después, en PC y celular).
- Nuevos `robots.txt` (todo abierto menos `/api/` y los `.md`) y `sitemap.xml` (las 3 páginas).
- Falta, con la cuenta de Google del clan: agregar el dominio en Google Search Console y enviar el sitemap.

**Tipo de jugador nuevo: Pro player (el más alto)**
- Se desbloquea con **8 o más de los 11 tipos y 10 partidas o más** en Amistosos THC. Los 11 juntos no se pueden (Artillero y Todoterreno se contradicen), así que el máximo real es 10. Si lo tiene, siempre es su tipo principal.
- Ícono de corona con un Δ, color dorado claro y un brillo suave (`PSI.pro` y `.psa.pro` en `stats.html`). Lo demás (perfil, tabla de tipos, "de 12", arquetipo) sale solo de `stats.json`.
- Al publicarlo nadie lo tiene: el más cerca es Re1Ko (6 tipos y 8 partidas).

**Artillero pide también precisión**
- Ahora: 50% o más de su daño con rocket launcher **y 30% o más de precisión con él** (métrica `rla`). Nadie perdió el tipo.

## 2026-12-04

**Perfil: recuadro "¿Cómo subo mi skill?"**
- Se abre como ventana encima de la página con el botón **? Ayuda skills** junto al título "Perfil de juego" de la ficha de cada jugador (desde 10 rondas en el modo). Se cierra con la ×, la tecla Esc o tocando fuera. Dice en qué rango va y cuánto le falta para el siguiente, y muestra sus **2 ejes más bajos** con su valor real comparado con la mitad del servidor y 2 consejos para cada uno.
- Un desplegable explica cómo se calcula el nivel (percentiles frente a jugadores con 30+ rondas, por ronda, relativo al resto), cuándo se actualiza y da un consejo para cada uno de los 6 ejes. Los textos están en `TIPS` dentro de `stats.html`.

**Ranking ordenable por skill y buscador de jugadores**
- Ranking: columna nueva **Skill** (al lado del ELO QC) que se ordena tocándola, igual que el ELO, más los botones **Ordenar por: ELO | Skill** junto a los filtros. Al ordenar por skill, los que tienen menos de 10 rondas (sin skill) quedan al final.
- **Buscar player** en la barra de los modos (CA, CTF, DUEL, RA3), visible en todas las secciones de `stats.html`. Mientras escribes muestra hasta 8 jugadores con avatar, nivel de skill y ELO; Enter, clic o las flechas abren la ficha. No distingue mayúsculas ni tildes. En celular queda en su propia fila. El filtro "Buscar jugador" de la tabla del Ranking sigue igual.

**Respaldo de la web en el servidor de Quake**
- Copia completa del sitio (`delta9quake-respaldo-2026-12-04.zip`) para guardar en el PC del servidor, hecha justo antes de publicar el login con Steam. Cómo hacer, ver y restaurar respaldos: `README.md` → "Respaldos en el servidor de Quake".

**Login con Steam y avatares en Estadísticas**
- Botón **Entrar con Steam** arriba a la derecha de `stats.html` (en pantallas angostas queda solo el logo). Con sesión iniciada muestra el avatar y, en pantallas anchas, el nombre de Steam y si es Miembro Δ9; el botón Salir cierra la sesión.
- Funciones nuevas en `api/steam/` (`login`, `callback`, `me`, `logout`, `avatars`) con OpenID de Steam y una cookie firmada. La lista de integrantes (Steam ID64) va en la variable de entorno `DELTA9_MIEMBROS` de Vercel, **nunca en el repo**. Detalles en `README.md` → "Login con Steam".
- **Entrenador de Miembros solo para integrantes:** sin sesión aparece bloqueado con el botón de Steam; con una cuenta que no está en la lista, un aviso. Ojo: las recomendaciones se calculan con `stats.json`, que es público, así que el bloqueo esconde el panel pero no los datos de origen.
- **Avatares de Steam** junto al nombre en Ranking, Líderes, Miembros (con la etiqueta TÚ en tu tarjeta), Ganadas y perdidas por miembro y en grande en el perfil. Si el jugador todavía no tiene avatar se ve el logo de Steam. Los de los miembros salen de `api/steam/avatars`; los del resto, de `players[].avatar` en `stats.json` (ver `DATOS.md`).

**Nivel de skill junto a los nombres**
- Un hexágono con el **total de skill** (suma de los 6 atributos del hexágono, máximo 594) aparece al lado del nombre de cada jugador en Ranking, Líderes, Partidas, Armas, Miembros y el perfil. En las listas va a la izquierda del nombre y el ícono del tipo de jugador a la derecha. En el perfil va en grande junto al título (no en el recuadro del arquetipo).
- El color cambia según el rango: **Novato** 0–99 (bronce), **Soldado** 100–199 (plata), **Veterano** 200–299 (oro), **Élite** 300–399 (celeste), **Maestro** 400–499 (morado), **Leyenda** 500+ (rojo fuego). El cuadro General del hexágono usa el mismo color y nombre. La leyenda está en Ranking.
- Solo aparece con 10 o más rondas en el modo.

**Pestañas de Discord y Reclutamiento al borde derecho**
- `discord.js`: las pestañas pasan del borde izquierdo al derecho en todas las páginas, con el texto en vertical leyéndose de arriba hacia abajo. Al pasar el mouse se estiran hacia la izquierda.

**Miembros: las tarjetas van primero y con energía eléctrica**
- La lista de miembros va arriba y el Rendimiento del clan debajo.
- Cada tarjeta tiene un borde de energía que gira (verde y celeste), un brillo interior, líneas de escaneo, un destello que la recorre y un rayo que chispea en la esquina, cada una a su ritmo. Al pasar el mouse se eleva y el rayo queda encendido. El Fundador va en naranja y dorado.

**Hexágono: cuadro General con la suma de atributos**
- El número grande ahora es la **suma de los 6 atributos** (máximo 594), en el perfil y en el hexágono del clan. Debajo, en chico y discreto, dice cuánto queda sobre o bajo la suma del promedio del servidor (por ejemplo, ▼ 35% bajo el promedio).

**Estadísticas: título y cifras generales solo en Resumen**
- La portada de `stats.html` ("Estadísticas Delta 9" con partidas, jugadores, rondas y récord de daño) se muestra solo en Resumen; en Ranking, Partidas, Armas, Miembros y los perfiles el contenido sube directo.

**Hexágono: línea fantasma del promedio del servidor**
- Detrás del polígono del jugador se ve el promedio del **servidor** (todos los jugadores del modo con 30+ rondas, línea punteada gris). Los textos del perfil ahora dicen "del servidor" en vez de "del clan", porque la comparación es contra todos.

**Miembros: "Rendimiento del clan" con entrenador**
- Cifras del clan en el modo elegido: ganadas y perdidas del clan (partidas donde los miembros juegan en el mismo equipo; las de miembros en ambos lados cuentan como internas), daño por ronda, K/D, precisión y daño neto.
- **Hexágono del clan** (promedio de los miembros con 30+ rondas) contra el promedio del servidor.
- **Gráficos:** ganadas y perdidas por miembro, resultados del clan por día (últimos 14 días con partidas), las últimas 20 partidas (G/P) y precisión por arma del clan contra el servidor.
- **Entrenador:** recomendaciones automáticas con los datos: atributos del clan bajo 45 (qué practicar y un miembro de referente), fortalezas sobre 58, el arma donde más pierde contra el servidor y la más fuerte, racha reciente al alza o a la baja, mejor y peor mapa, y miembros con pocas rondas.

**Menú desplegable en celular (todas las páginas)**
- `menu.js`: hasta 860 px de ancho el menú se esconde tras un botón ☰ (en pantallas de 420 px o menos queda solo el ícono). Se abre como un panel con el estilo del sitio: borde y brillo verdes, líneas de escaneo, un destello eléctrico arriba, aparición escalonada y una barra verde que brilla en la sección actual. Se cierra al elegir una opción, al tocar fuera o con Esc. En computador no cambia nada.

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

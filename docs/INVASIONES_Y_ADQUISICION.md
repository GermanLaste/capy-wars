# Balance de invasiones y adquisición

## Comparación de balance

El 9 de diciembre de 2026 se probaron 480 invasiones por versión. Cada configuración usa 24 semillas consecutivas desde 571 y los cuatro jefes, con los mismos alias y dos NPC. Los lados se invierten en el ensayo desigual. Las bajas se cuentan en el tick del impacto del jefe cuando empieza una nueva reaparición. La métrica comprende bajas repetidas de la misma unidad. No hubo votos, salpicones ni regalos en la medición.

| Sala | Bajas antes → después | Jefes derrotados antes → después (de 96) | Duración media antes → después |
|---|---:|---:|---:|
| 1 vs. 1 | 198 → 83 | 77 → 94 | 13,96 → 11,91 s |
| 5 vs. 5 | 779 → 413 | 96 → 96 | 13,11 → 10,43 s |
| 25 vs. 25 | 2.579 → 863 | 96 → 96 | 10,94 → 9,15 s |
| 35 vs. 15 | 2.173 → 537 | 96 → 96 | 9,86 → 8,45 s |
| 15 vs. 35 | 2.467 → 629 | 96 → 96 | 10,25 → 8,52 s |

Las bajas totales pasaron de 8.196 a 2.525, una caída del 69,2 %. El total pondera las salas grandes por sus bajas; para juzgar el 5 contra 5 mirá su fila. Una sala chica derriba más jefes porque más tropas siguen en pie para atacar. Se bajó un PV por impacto a cada jefe y se fijó un mínimo de 35 PV para que una invasión con solo los dos NPC conserve la retirada. Las zonas y el aviso de 1,5 s se mantienen.

Reproducí la medición con `node --import tsx scripts/balance-invasiones.mjs`. Para la línea base, ejecutá el mismo script junto a la versión `v0.7.1`. El recorrido de navegador se ejecuta con `npm run build` seguido de `node scripts/probar-invasiones.mjs`.

## Qué probar con creadores y espectadores

- TikTok publica un registro para juegos interactivos que vinculan regalos con acciones de juego y documenta duelos LIVE entre coanfitriones. Esto sirve como referencia para la colaboración y para consultar una integración legítima. La elegibilidad de nuestra cuenta y el rendimiento del formato siguen abiertos. [TikTok LIVE Interactive Games](https://cp-game.tiktok.com/interactive-game-registration) · [LIVE Match](https://support.tiktok.com/en/live-gifts-wallet/tiktok-live/live-match)
- Los recortes verticales y los resúmenes de Twitch muestran un flujo para sacar del directo una jugada que se pueda compartir. En CAPY WARS hay que medir si ese recorte trae anfitriones o espectadores que vuelvan. [Clips verticales de Twitch](https://blog.twitch.tv/en/2024/08/28/creating-and-sharing-clips-for-mobile-just-got-easier/) · [Stream Recaps](https://blog.twitch.tv/en/2026/10/20/stream-recaps/)
- La guía de analítica LIVE de TikTok Shop describe espectadores únicos, tiempo de visualización y actividad. Usá los campos que tenga la cuenta del piloto y cruzalos con los comandos registrados sin intentar identificar a espectadores silenciosos. [Métricas LIVE de TikTok](https://seller-us.tiktok.com/university/essay?from=feature_guide&identity=1&knowledge_id=8418309721360171&role=2)

| Prioridad | Formato | Prueba mínima y control | Decisión |
|---|---|---|---|
| 1 | **La jugada del estanque.** Una repetición de 12 s muestra el último golpe, el aporte de ambos bandos y el reparto de naranjas. Cierra con el horario del próximo LIVE. | Usar las marcas del registro para cortar manualmente tres jugadas verticales. Compararlas con tres clips de resultado estático de duración y franjas similares. Mostrar a cinco creadores una demo y observar si pueden arrancar una ronda y generar su propio recorte. | Medir tiempo del operador, pases de clip a demo medidos por enlace y cuántos creadores reservan una segunda sesión. Umbral exploratorio de tres de cinco completando la demo y dos agendando otra prueba. |
| 2 | **La expedición de mañana.** En el cierre, dos siluetas anuncian rutas posibles a la siguiente invasión. Cada identidad elige una gratis y la ruta ganadora cambia el primer terreno de la próxima emisión. | Dos directos anuncian la ruta elegida y dos anuncian solo el próximo horario. El anfitrión carga manualmente la ruta con una preparación predeterminada. Alternar el orden del control y mantener comparables horario y duración. | Comparar la fracción de participantes que mandaron un comando en ambos días, entre quienes pudieron identificarse en el ensayo. Registrar también cuántos entendieron qué cambia mañana. |
| 3 | **Dos tribunas, un monstruo.** Un creador relata Capis y otro Gansos. Tras la invasión, cada tribuna recibe una placa con daño y naranjas para publicar junto al mismo clip. | Un anfitrión opera la cabina y el otro relata, con equipos y turno invertidos en la segunda ronda. Comparar con el mismo formato presentado por una sola persona. | Contar comandos únicos, participantes que eligen revancha, minutos extra de operación y cuántos coanfitriones piden repetir. Probarlo con una dupla antes de automatizar sesiones compartidas. |
| 4 | **Capitanes de rescate.** Cuando se anuncia el área, el chat elige una vez si un grupo pequeño busca cobertura o sostiene el islote. La arena muestra unidades salvadas y control ganado o perdido. | Un solo jefe y dos decisiones predeterminadas, activadas por el operador. Comparar con la invasión automática en rondas de población parecida. | Revisar comandos únicos, si el público puede explicar el costo de cubrirse y cuánto alarga el turno de cabina. Medir también si alguien fuera del chat entiende la zona. |

Primer piloto con creadores. Invitar a cinco anfitriones de gaming o comunidades de animales con experiencia en directo y mostrarles una escena vertical de 20 segundos. Darles una ronda con chat y registro manual. Anotar minutos hasta la primera ronda jugable, ayudas que pidieron, qué clip eligieron y si quieren reservar otra fecha. Para los espectadores, medir participación y retorno en una prueba posterior, con horarios y duración registrados. Estos son criterios de un piloto pequeño. La demanda, el precio y los ingresos requieren resultados de campo.

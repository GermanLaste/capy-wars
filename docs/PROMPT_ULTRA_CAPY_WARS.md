# Ultra prompt de implementación · CAPY WARS LIVE

Copiá este documento completo en un chat de Codex abierto en `GermanLaste/capy-wars`. El encargo es modificar el repo, verificar el resultado y dejar corriendo una demo local lista para jugar. Las propuestas que amplían el maestro se etiquetan como experimentos hasta su validación.

---

## 1. Tu encargo

Sos responsable de diseño competitivo, ingeniería de juego, QA y operación del simulador. Convertí CAPY WARS en un directo vertical de Capibaras contra Gansos que una visita nueva pueda entender con el teléfono en silencio y una persona pueda operar desde el panel. Completá el bloque B, avanzá sobre el bloque C local y dejá una versión jugable con variedad, buenos finales, celebraciones por bando y pruebas repetibles. Quiero que se sienta activo desde el primer mensaje del chat, funcione con cero personas y siga siendo legible bajo carga.

Tomá decisiones reversibles por tu cuenta. Trabajá por cortes que arranquen y se puedan probar desde el chat simulado hasta el overlay. Corregí los hallazgos confirmados dentro del proyecto, empezando por los que bloquean jugar o invalidan resultados, progreso y conciliación. Reservá tiempo para cerrar problemas que aparezcan al ejecutar, volver a probar y dejar evidencia. El resultado del encargo es código funcionando, un simulador abierto y un informe con resultados observados.

### Orden de autoridad y arranque

1. Leé `AGENTS.md`, `docs/ESTADO.md` y el índice de `CAPY_WARS_MASTER.md`. Abrí las secciones 1, 2, 4, 5 y 6 según el bloque. Usá `docs/BALANCE.md`, `docs/PILOTO_LIVE.md`, `docs/GUIA_RAPIDA.md` y la evidencia disponible para reproducir el estado. El maestro define las reglas. Este prompt propone la secuencia, entregables y criterios adicionales para el ensayo local.
2. Registrá commit, versión, estado del árbol y comandos de referencia. Inspeccioná el diff antes de tocar archivos con cambios del dueño. Revisá procesos y puertos de instancias existentes. Si necesitás una nueva, usá otro puerto de loopback y un directorio temporal de datos. Conservá perfiles previos y compatibilidad.
3. Corré las pruebas actuales, el build, los controles de assets, el diagnóstico y un recorrido visual. Abrí `/admin`, `/overlay` y la vista de ensayo si existe. Registrá lo que realmente responde, con puerto y versión. Clasificá cada prueba como verificada, fallida o pendiente y distinguí defectos previos de regresiones.
4. Si mejorar una función requiere cambiar una regla, dejá documentado el motivo, el control de comparación y cómo desactivarla. Usá el maestro para documentar el alcance acordado. Actualizá configuración, contrato, pruebas y guía del host en el mismo cambio. Mantené el stack y las rutas de operación del proyecto.

## 2. Diseñá las rondas que se quieran volver a jugar

| Prioridad | Función | Comportamiento verificable |
|---|---|---|
| B · obligatorio | Revancha con jugada real | Durante 6 s del cierre, mantener marcador y ganador, mostrar una contribución registrada del equipo que perdió y habilitar una nueva elección de bando con `!capi` o `!ganso`. Priorizar fruta, después un salpicón legítimo y finalmente un texto neutro. Mostrar el próximo evento sin inventar una remontada. Confirmar una reserva exactamente una vez y desplegar esa misma identidad al iniciar la siguiente ronda. |
| B · obligatorio | Dos formas de festejar la misma rosa | El operador elige ola inmediata o bandera tras la jugada. En esta comparación, ambas duran 2 s y ocupan la misma región. Usá la misma semilla, entradas, hora de la rosa y salpicón. Si la bandera no puede aparecer dentro de 8 s, registra la omisión. El aviso sale del área del marcador, los comandos y los medidores. |
| B · obligatorio | Tribuna por facción | Reconocer apoyo con el escudo ya resuelto, una reacción lateral y un agregado por bando. Admitir una vía de festejo gratuita compatible con el chat o los likes disponibles. Puede existir una ovación de tribuna entre bandos con un voto gratis por identidad y por ronda, etiqueta propia y conteo aparte. Cualquier volumen de Regalos puede mejorar la celebración visual dentro de los topes. El ganador de la ovación se decide con las acciones gratuitas. |
| B · obligatorio | Catálogo local | Incorporá tormenta lateral, ola, bandera y desfile bajo IDs sintéticos, siguiendo el maestro. Usá los topes de 2, 3, 4 y 5 s del catálogo donde corresponda. Conservá los 2 s idénticos en el experimento ola/bandera. Como máximo una pieza principal por 6 s globales. Agrupá el resto y mantené reconocimientos sin bando genéricos. |
| B · obligatorio | Resumen y repetición | Exportar resultados por ronda, participaciones, órdenes, eventos y Regalos conciliados. La tarjeta de cierre toma datos del servidor. El host puede abrir la misma escena y repetirla desde el mismo estado. Exportá suficiente información para rehacer el ensayo sin datos personales de plataforma. |
| C · obligatorio | Gajo a la deriva | Introducir el evento de la sección 1. Anticipar el destino y hacer del gajo el único objetivo puntuable durante su ventana. Probar ambos recorridos espejados, transición de ida y vuelta, empate y desconexión durante el traslado. Conservar la regla de puntos del maestro y validar la relación temporal con los votos. |
| C · condicionado a pruebas | Rotación de desafíos gratuitos | Mantener lluvia, cocodrilo y gajo legibles antes de añadir otro. Elegir **uno** entre Marea de cáscaras y Naranja de oro solo después de pasar B y C. Usar sus reglas del maestro y probarlo apagado y encendido con semillas pareadas. |
| E · candidato | Copa del Estanque | Si los bloques locales anteriores pasan, preparar una Copa de cinco rondas competitivas con punto, medio punto por empate, trofeo cosmético y revancha libre. Las exhibiciones se ven como tales y quedan fuera de la tabla. Validar recuperación al interrumpir y explicar el resultado con el marcador. |
| E · candidato | Guardia patrocinada | Primero, un ID sintético resalta una Guardia que el equipo consiguió con su stock y voto gratuito en la segunda ventana. La reserva nunca elige la orden. La variante jugable de respaldo requiere las condiciones de la sección 5 y un permiso explícito para esa mecánica antes de considerar su activación comercial. |

**Propuestas de tribuna para ensayar tras completar el catálogo.** Tomá una por vez, medí legibilidad y conservá un interruptor por escena. Los apoyos reconocen lo que hizo el equipo y la intervención competitiva sigue abierta al chat.

| Propuesta | Cómo participa gratis el chat | Qué puede añadir un Regalo autorizado | Qué medir |
|---|---|---|---|
| **Desafío del salpicón** | La meta y los salpicones válidos del equipo resuelven el evento existente. | La mascota del bando celebra su marca real en el lateral después del resultado. | Participación elegible, tiempo hasta el primer salpicón y lectura del ganador. |
| **Selección de la jugada del estanque** | Cuando existan dos hitos registrados, el chat elige cuál ver de nuevo con un voto por identidad. Si solo hay uno, se muestra ese. | Un marco de tribuna reconoce el apoyo en el clip de la jugada ya seleccionada. | Votos únicos, tiempo de permanencia al cierre y repetición percibida. |
| **Bienvenida de la hinchada** | Las altas reales muestran quién se suma. El siguiente grupo de ingresos aparece junto a su escudo. | Un breve festejo de la tribuna del bando junto al aviso existente. | Primeros ingresos, demora al primer comando y casos donde se pierde el texto de alta. |
| **Trofeo de la fecha** | Con Copa habilitada, el trofeo sale del marcador deportivo. | Una pancarta opcional de cada bando se puede incorporar al cierre, con el mismo límite por lado. | Comprensión de la tabla, revancha y carga de operación. |

Los Regalos sintéticos y el módulo de reconocimiento pueden dar mucho espectáculo sin decidir la partida. Preservá en ambos modos los comandos competitivos gratis, la XP y la posibilidad de ganar. Evitá recompensas aleatorias ligadas a un pago, poder acumulable, compra de puntos, escala por costo y mensajes que presionen para regalar. Las interacciones de reconocimiento de un LIVE real, si el titular tiene permiso, empiezan con una sola equivalencia autorizada. La Partida LIVE nativa y el programa de juegos interactivos se comprueban por separado. [Pautas de monetización LIVE](https://www.tiktok.com/live/creators/en-US/rules_and_guidance/live_monetization_guidelines) · [TikTok Interactive Games](https://cp-game.tiktok.com/interactive-game-registration)

## 3. Dale ritmo a la pantalla

Buscá satisfacción visible por cada acción, expectativa antes de un evento y un desenlace que cierre la historia. El host explica qué ocurrió y reacciona en momentos que aportan contexto. Cada señal tiene un disparador del servidor, un sitio fijo, un tiempo de salida y un modo estático.

- **Entré y me vi.** Confirmación de ingreso con escudo y señal sobre el personaje durante hasta 3 s. Con mucha actividad, agrupar altas por bando en una franja. Con 0–3 participantes, señalar un NPC identificado y anticipar la siguiente oportunidad gratuita.
- **La isla cambia de manos.** Pulso del aro en un cambio real de control. Separar quién domina el islote de quién va ganando la ronda. Mostrar el punto al pie del marcador. Evitar un aviso nuevo por cada tick de control.
- **Entregamos la fruta.** Breve trayectoria hacia el depósito, un impacto suave por entrega agrupada y señal distinta cuando se carga una orden. Con poco stock, el HUD enseña lo que falta sin un texto que distraiga.
- **Viene el cocodrilo.** Alerta de 3 s, silueta desde el borde, comando solo en su ventana y dos medidores visibles al mismo tiempo. Mostrar ganador de la Guardia, escape o empate exacto. La captura conserva su lectura durante la jugada.
- **Hubo remontada.** Destacar un cambio de líder verificable y dejar tiempo para leer el tanteador. Cuando el partido esté definido, dar protagonismo a la siguiente jugada gratuita o al aporte verificable del cierre.
- **Subí de rango.** Reconocer la evolución con una aparición corta y una insignia estática. Mostrar la contribución deportiva y resultado antes de una cola de festejos. Agrupar cuando suben varios. Las apariencias conservan los atributos del rol.
- **La revancha empieza.** Cierre de seis segundos, elección de bando y siguiente evento visible. Cuando la próxima ronda empieza, confirmar el despliegue de quienes eligieron en la celebración.
- **La tribuna agradece.** Ola, bandera, tormenta localizada y desfile con lectura reducida. Usar sonido breve y volumen independiente si suma información. La cámara, reloj y marcador quedan fijos. Limitar destellos reiterados, vibración y saltos grandes que impidan seguir el juego.

Prioridad visual: marcador y resultado, instrucción útil, feedback de acción, tribuna, ambientación. Validá en vertical de 360 × 640 y en el lienzo 1080 × 1920. Simulá la interfaz del teléfono para revisar áreas de chat y botones. Probá silencio, contraste, símbolos además de color y movimiento reducido. Usá los assets originales y el pipeline local. Declarar nuevos IDs, licencia, anclaje y alternativa en el manifiesto.

## 4. Cerrá el contrato de apoyo antes de encender el catálogo

- Compartí un esquema versionado para comandos, reacciones y Regalos entre simulador, replays y una futura fuente autorizada. Respetá Zod, los tiempos de origen y recepción y una sola fuente activa. La identidad persistente viene del proveedor seudonimizado o del simulador. Dos personas con el mismo alias siguen teniendo liquidaciones distintas.
- Guardá equipo y ronda en el primer evento válido de la racha. Usá el máximo parcial confirmado solo para el combo y liquidá la cantidad final una vez. Probá parciales fuera de orden, cierre duplicado, racha sin cierre, cierre tardío, evento desconocido y equipo ambiguo. Si el cierre llega tras cambiar el equipo o la ronda, conciliar contra la atribución original. Aplicá caducidad y deduplicación tras reconexión o reinicio del mismo LIVE. Evitá actuar sobre una racha de una jugada vencida.
- Separá el registro de liquidación, su presentación y el estado deportivo. Validá que pausa, silencio, alias ocultos, acumulación y vista comprimida alcancen a toda la pantalla. Ante fallos en una fuente autorizada, seguir con partida gratuita y estado de conexión visible. Al reconectar, mostrar los agregados actuales y saltar animaciones vencidas. La pausa de la fuente real conserva la contabilidad y suspende los efectos.
- Separá unidades de Regalos, Diamantes, recompensas acreditadas y cobro efectivo. La exportación nunca estima dinero con una equivalencia inventada. Hacé visible cuántos eventos se rechazaron, agruparon, duplicaron, omitieron o quedaron pendientes y por qué.
- Implementá local con eventos sintéticos y rotulación visible. Prepará el punto de integración sin credenciales. Verificá las condiciones vigentes y las capacidades de la cuenta antes de cambiar las modalidades habilitadas. Si el permiso práctico sigue pendiente, entregá todas las pruebas locales y registrá qué evidencia precisa falta.

## 5. Buscá y corregí fallos con evidencia

Cubrí los recorridos de jugador, host, persistencia, transporte y presentación. Para cada hallazgo registrá condición, comandos o semilla, observado, esperado, causa, arreglo y verificación. Marcá primero bloqueo de juego, pérdida de datos, atribución incorrecta, quiebres de balance y fallos de operación. Corregí la primera capa que produce el resultado incorrecto. Cerrá cada arreglo con un caso que pueda volver a ejecutarse. Agrupá defectos menores relacionados si comparten causa. Documentá cualquier caso pendiente con el comando más corto que lo reproduce y el bloqueo real.

| Área | Casos mínimos |
|---|---|
| Partida | 0/0, 1/0, 1/1, 3/0, 5/5, 25/25, 35/15, 50/0 y los espejos. Ingreso en cada fase, alta repetida, voto doble, voto sin stock, salpicón fuera de ventana, llegada posterior al anuncio, dos facciones alcanzando la meta en el mismo tick, siguiente ronda con reserva y XP idempotente. |
| Reconocimiento | 0, 1 y 20 Regalos con entradas deportivas idénticas, más ráfaga al límite y apagado a mitad de animación. Compará por tick unidades, HP, posiciones, puntos, fruta, guardia, ganador y XP. Probá reconexión y cambio de ronda mientras una racha está abierta. |
| Evento nuevo y balance | Revisá el primer punto que limita la minoría en 35/15. La proximidad sola dio 0/400 y empeoró el margen medio. Medí ataques que exceden el HP necesario al resolver el mismo tick. Compará como candidato una asignación que reduzca ataques redundantes preservando daño simultáneo y desempate estable. Usá las semillas 571–770 y ambos espejos. Probá un ajuste por vez. |
| Variante táctica | Si se ensaya respaldo según §5 del maestro, una reserva válida por ronda y bando, solo segunda ventana, stock existente y cero votos gratuitos. Cualquier voto válido prevalece. Compará ausencia de Guardia, la misma Guardia por voto y el respaldo. Si supera +3 pp de victoria de la facción favorecida o 2 puntos de margen medio en sala equilibrada, mantené desactivado el respaldo y dejá evidencia. |
| Operación y datos | Pausa/resume, cierre de pestaña, reinicio y vista desfasada. Reloj de juego y reloj real, presión de botones en paralelo, doble clic, resultado mostrado tras reconexión, JSON anterior/corrupto y copia válida, exposición de alias y datos en logs. Probá que las rutas especiales del ensayo dependan del modo local y que la instancia normal siga operativa. |
| Overlay y rendimiento | Revisá que el partido real se vea en el iframe y en `/overlay`. Ensayá inicio frío, escala móvil, carga de media, audio apagado, teclado y recuperación. Hacé una sesión local supervisada de 45–60 min como paso intermedio. Para aceptar C en OBS, aplicá el maestro: 2 h con 50 participantes y ráfaga sintética de 100 eventos/s durante 10 s. Meta de 30 FPS en el 95 % de ventanas de un segundo a 720 × 1280 y p95 del comando aceptado al feedback visual de hasta 1 s. Después, evaluar 1080 × 1920. Registrar CPU, memoria, cuadros perdidos y cola. OBS se acredita únicamente si se abrió y se verificó. |

Reportá resultados sobre pares y denominadores. Usá los umbrales originales del maestro para 5/5 y 35/15. No adoptes un ajuste por reducir margen solamente si la minoría sigue sin ganar. Las incorporaciones del bloque B y sus celebraciones pueden entregarse aunque el experimento de balance requiera otra iteración. El objetivo exploratorio del maestro para 35/15 se mantiene visible.

Para la legibilidad del maestro, cinco personas ven durante cinco segundos un clip mudo con la interfaz social superpuesta. Al menos cuatro deben identificar equipo líder y cómo entrar. En clips separados verificá objetivo activo, bando reconocido y si el apoyo es visual o táctico. Podés usar el ensayo existente de 8–12 adultos como ampliación de la muestra.

## 6. Ejecutá la demo mientras se puede ver

Abrí una ventana visible y compartí la URL local y el orden de la prueba. Usá `/ensayo` si está disponible. En caso contrario, reproducí los mismos pasos desde las rutas normales o un control de ensayo acotado en modo local. Conservá bajo `artifacts/` las capturas o el clip de cada caso si el entorno permite guardarlos.

1. Entrá con un alias de cada bando mediante el punto de entrada normal. Mostrá alta aceptada, captura y una orden votada realmente.
2. Reproducí el cierre de una derrota amplia con una entrega del perdedor. Durante celebración mandá `!ganso` o `!capi`. Verificá en el servidor la reserva y en pantalla que la misma persona aparece en la siguiente ronda aunque no vuelva a mandar el comando. Si el ensayo rápido reinicia antes de la nueva ronda, repetí y ubicá la causa.
3. Volvé al mismo checkpoint del cocodrilo. Con una rosa de prueba durante la ventana, mostrá la ola antes del resultado. Repetí con bandera después del resultado. Mostrá en ambos casos hora de entrada del evento, hora y visibilidad del festejo, marcador, vencedor del cocodrilo y que desapareció el efecto. Las dos pasadas deben dar el mismo resultado deportivo.
4. Mostrá una racha incompleta, un cierre duplicado, una pausa real de la arena y cómo se recupera la escena al recargar. Probá que silenciar efectos mantenga el agregado y el juego. Activá una fuente a la vez.
5. Dejá una ronda libre o la escena más útil abierta y botones para repetir si el entorno lo permite. Explicá el recorrido del LIVE en tres partes: cómo entra el comando, qué resuelve el servidor y qué dibuja el overlay. Decí qué comportamientos se reprodujeron localmente y cuáles requieren fuente, OBS o cuenta.

## 7. Qué entregar antes de cerrar

- Código para jugar B y el alcance local de C que efectivamente pasó su aceptación. Incluir estado del modo ensayo e interruptores de las funciones experimentales. Una sesión puede funcionar con cero Regalos.
- Comandos ejecutados y resultados de `npm test`, `npm run build`, `npm run assets:check`, `npm run doctor`, `npm run test:visual` y los replays. Añadí pruebas solo para cubrir riesgos nuevos o fallos confirmados. Si una falla depende del entorno, identificá el límite y hacé la verificación independiente disponible.
- Archivo de ejemplo exportado con datos sintéticos y conciliación esperada. Evidencia visual vincular a pasos, duración y semilla. Guía operativa de una página con arranque, URL, botones, escena neutra, pausa, apagado de efectos y recuperación.
- Puesta al día de `docs/ESTADO.md` según `AGENTS.md`, junto a cualquier regla del maestro afectada, evidencia de balance y manifiesto de assets. Mantener visibles la ruta de verificación y el próximo paso. Al terminar, informá las diferencias reales frente a la base, las decisiones reversibles que tomaste y lo que quedó pendiente.
- Un plan comercial medible para la siguiente decisión. Usá el piloto de seis sesiones y planilla existentes. Medí comprensión con clips mudos, primeros ingresos, revancha del bando chico, retorno, aportantes únicos por 100 espectadores cuando exista denominador, concentración e ingreso neto cobrado por hora humana. Emparejá horas, reglas y contraste. El ensayo local demuestra funcionamiento. Las sesiones con personas miden interés. Solo la liquidación acredita dinero cobrado.

**Definición de listo.** Una persona puede abrir la arena, jugar gratis, repetir ambas escenas, distinguir sus efectos, recuperar la sesión tras una interrupción y ver de dónde salió cada resultado. Cada afirmación de la entrega remite a una prueba, un replay, una captura o una limitación concreta.

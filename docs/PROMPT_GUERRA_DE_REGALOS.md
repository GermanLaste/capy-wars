# Prompt de implementación · Guerra de regalos

Trabajá en el repositorio local de CAPY WARS como responsable de la simulación y de la cabina de un directo vertical. El encargo es que alguien pueda elegir equipo por chat, entender qué hace cada emoji y ver que un regalo de su bando puede cambiar el ganador. Entregá código ejecutable, evidencia de una partida y una estimación honesta de lo que falta para una emisión real. Usá el documento maestro como especificación y actualizalo cuando esta decisión de diseño cambie una regla.

## 1. Partí de una partida que podamos repetir

Leé la nota de estado y las secciones de juego, fuentes de eventos, desarrollo y aceptación del maestro. Seguí un regalo desde el botón del panel hasta el registro, la ronda y el overlay. Identificá dónde se fija el equipo y qué ocurre cuando se repite un cierre. Conservá una partida de referencia con cinco personas por bando, los mismos NPC, la misma semilla y cero votos automáticos. Agregá al panel una escena explícita para ensayar poderes con esa misma población. El operador tiene que poder volver a empezar desde el panel.

## 2. Diseñá ocho decisiones reconocibles

Dale a cada regalo una regla que se pueda explicar de una sola línea. Indicá quién recibe el beneficio, su magnitud por unidad y, cuando corresponda, cuánto dura. Aprovechá las reglas del juego que el público ya conoce.

| Emoji | Regla por unidad confirmada |
|---|---|
| 🌹 | La tormenta reduce a la mitad la velocidad del rival durante cuatro segundos. |
| 🌊 | La ola acelera a los aliados un 50 % durante cuatro segundos. |
| 🚩 | La bandera suma dos puntos al marcador del bando. |
| 🎺 | El desfile entrega tres naranjas. El depósito de órdenes y el desempate reconocen la entrega. |
| ☄️ | El meteorito causa tres puntos de daño al rival vivo más próximo al objetivo. Un combo sigue con el siguiente cuando cae el primero. |
| ✨ | Las luciérnagas curan hasta dos puntos de salud a cada aliado en pie. |
| 🎉 | El confeti acredita un punto y una naranja al bando. |
| 🥁 | El tambor duplica el daño de ataque aliado durante cuatro segundos. |

Las unidades de una racha extienden la duración hasta el fin de la disputa. El reloj del juego gobierna la pausa y la expiración. La curación respeta la salud máxima. Una baja por meteorito pasa por el mismo código de escudo, impacto y reaparición que cualquier otra baja. Mantené la XP por participación. Durante la celebración protegé el resultado asentado, anunciá el destino del regalo y acreditá los poderes reservados al comenzar la revancha.

## 3. Hacé que la confirmación sea confiable

La autoridad es el servidor. Vinculá cada racha a su identidad y equipo de origen. Un parcial mantiene el contador pendiente. El final acredita la cantidad confirmada una sola vez aunque el operador repita el botón, vuelva a abrir la cabina o llegue otro identificador de evento para el mismo cierre. Guardá en el registro el poder, el bando, la cantidad y la ronda de destino. Un error de escritura tiene que admitir reintento. Distinguí un regalo sin equipo, una entrada vencida y una partida en pausa. La frecuencia de animaciones puede limitarse para que se lea la arena. Aplicá la regla de juego aun cuando dos festejos visuales se agrupen o el operador quite los efectos.

## 4. Diseñá la lectura para alguien que llegó hace tres segundos

Dejá los ocho emojis en el menú. Cada cinco segundos destacá uno y explicá su poder con un verbo, una cifra y el bando afectado. Rotá las explicaciones y conservá el significado de los regalos durante toda la sesión. Reservá un lugar breve para el último regalo confirmado y su cantidad. Que una ráfaga permita seguir leyendo la guía. Indicá claramente cuándo los poderes van a la próxima ronda.

Mostrá actividad de chat en un margen del campo, con tipografía pixelada alojada localmente, alto contraste y una inclinación leve. Cuatro recepciones válidas de `!capi` deben verse como `!capi ×4`. El contador representa mensajes. La población, los votos efectivos y los regalos tienen sus propios contadores. Conservá como máximo tres etiquetas recientes, retiralas cuando cese la actividad y comprobá que una recarga del overlay no fabrique mensajes. Usá los nombres del tema y mantené las etiquetas libres de alias. Probalo en un viewport vertical chico mientras se ven el marcador, el objetivo y el catálogo.

## 5. Demostrá la diferencia en el juego que ve el público

Ejecutá la misma ronda dos veces. Usá la cabina, mandá una racha de cinco banderas para Capibaras, repetí el cierre y exportá el resultado. Contrastá ganador, marcador, cantidad de aplicaciones y unidades de ambos lados. Probá además los siete poderes restantes sobre estado observable. Medí el desplazamiento por tick, inspeccioná el daño y la curación, contá las naranjas y verificá la reserva al pasar de ronda. Revisá la guía completa y el multiplicador del chat desde un navegador. Corré los tests anteriores para detectar regresiones en las escenas de reconocimiento, el audio, la progresión y las órdenes.

## 6. Entregá una decisión de salida al aire

Dejá una arena local jugable y explicá cómo repetir la prueba. Separá el tiempo de preparación de OBS del trabajo de conectar una fuente real de eventos. Identificá qué se verificó en esta cuenta, qué depende de TikTok y qué necesita una muestra autorizada. Usá documentación primaria para describir esas dependencias. Cerrá con una sola propuesta creativa que el anfitrión pueda aceptar por separado y actualizá la nota de estado con el resultado reproducible y la próxima prueba concreta.

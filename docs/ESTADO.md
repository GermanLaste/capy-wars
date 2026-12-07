# Estado de trabajo

**Base para el rediseño · 6 de diciembre de 2026.** La versión 0.3.0 del simulador incluye XP persistente por alias, evoluciones cosméticas a los 30 y 100 XP, lluvia en rondas impares e invasión del cocodrilo en rondas pares. Se retiró del MVP la propuesta del titán antes de comenzar su implementación. La [guía rápida](GUIA_RAPIDA.md) explica cómo jugar.

**Verificación local.** Pasaron las 16 pruebas de reglas y persistencia. Las pruebas de los relojes ahora cubren los segundos de preparación de la lluvia y la transición al aviso del cocodrilo. Pasaron la compilación de producción, el diagnóstico y la validación de los 15 recursos. El recorrido de navegador cubre ingreso, 50 jugadores simulados, lluvia, pausa, recarga, evoluciones y reingreso con XP tras reiniciar el servidor. Para el cocodrilo se comprueban la tregua y sus resultados en la simulación, y el anuncio y la barra de vida mediante una escena de prueba en el overlay.

**Límites de esta base.** El JavaScript del overlay pesa unos 356 kB comprimido. Quedan pendientes la sesión prolongada en OBS y la prueba con público. Si falla la escritura de XP al cierre de ronda, el servidor conserva el resultado y espera a que el guardado tenga éxito. El ensayo acelerado del panel procesa los ticks en la petición.

**Próximo bloque.** Definir con el dueño el cambio visual y el ritmo de recompensas a partir de una ronda de esta versión.

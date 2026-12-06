# Estado de trabajo

**Punto de reanudación · 6 de diciembre de 2026.** Versión 0.2.0 del simulador local. El ingreso muestra el alias y el retrato de la facción. El islote indica qué equipo lo controla. La lluvia de naranjas dura doce segundos, permite recogida y entrega a las bases y se puede adelantar en el panel. [Guía rápida](GUIA_RAPIDA.md)

**Evidencia.** Pasaron siete pruebas del núcleo, TypeScript y la compilación. Se verificaron diez recursos PNG. Con el proyecto compilado, `npm run test:visual` levanta un servidor aislado y comprueba entrada, mensaje duplicado, 50 participantes simulados, lluvia, pausa y recarga del overlay. Las capturas de la prueba a 390 × 700 y del panel de escritorio quedan en `artifacts/visual/`. El público objetivo todavía no participó en una prueba de retención.

**Historial.** El repositorio privado es `GermanLaste/capy-wars`. La etiqueta `v0.1.0` identifica la primera ronda que probó el dueño y `v0.2.0` el incremento visual y de eventos.

**Siguiente tarea.** Implementar XP persistente y verificar que un reinicio conserve una sola liquidación por ronda. Después quedan el cocodrilo, el titán, las evoluciones visuales y el audio. Antes del piloto en vivo, validar OBS, rendimiento prolongado, legibilidad con espectadores y acceso de la cuenta del host.

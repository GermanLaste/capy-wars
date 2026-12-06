# Estado de trabajo

**Punto de reanudación · 6 de diciembre de 2026.** Primera ronda local jugable (v0.1). El servidor administra las dos facciones, la captura del islote, los recursos, la reaparición, el resultado y la siguiente ronda. El panel permite altas, pausa y simulación de 50 espectadores. Las dos vistas muestran el mismo estado. [Guía rápida](GUIA_RAPIDA.md)

**Evidencia actual.** Pasaron cinco pruebas con `npm test`, la compilación con TypeScript estricto y Vite, y la comprobación de los siete PNG. En Brave se envió `!capi` con el alias «Capi Demo», se observó su personaje en el puente, se repitió el comando y el contador siguió en uno. Recargar el panel recuperó la partida. La prueba determinista del simulador cubre 25 participantes por equipo y el final de la ronda. El diagnóstico local detectó Node 20.19.6, Ryzen 5 5500 y 32 GiB de RAM.

**Siguiente tarea.** Implementar la liquidación de XP persistente de la fase 2 y probar que un reinicio conserva una sola liquidación por ronda. Quedan pendientes los eventos especiales, las evoluciones visuales, el audio, la grabación en OBS y los ensayos prolongados de rendimiento. El transporte inicial envía instantáneas completas y se valida en carga antes de ampliar el MVP. [Fases y aceptación](../CAPY_WARS_MASTER.md#4-mvp-por-fases-y-criterios-de-aceptación)

**Pendiente externo.** Verificar en la cuenta del host el acceso a LIVE desde PC, regalos y cobro antes del piloto en vivo.

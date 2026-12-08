# Estado de trabajo

**8 de diciembre de 2026 · Parche v0.7.1.** En la sesión libre se acreditaron dos banderas a Gansos desde un alias sin personaje, con el equipo elegido en el panel. Al inscribir ese alias en Capibaras, la siguiente racha fue para Capibaras. Repetir el cierre registró un duplicado.

En el 5/5 de semilla 571, sin chat ni regalos, todos los jefes hirieron unidades de ambos bandos y recibieron daño de ambos. El cocodrilo cayó en 15 s, el tiburón en 14 s, la medusa en 15 s y la ballena en 17 s. El panel permite elegirlos desde Dirección de cancha. Se probaron las cuatro invasiones y los recibos en Edge vertical, además de 80 pruebas de reglas. Para reproducirlo, compilá y ejecutá `node scripts/probar-invasiones.mjs`. Las capturas y el JSON quedan en `artifacts/visual/invasiones/`.

**Referencia publicada de Guerra de regalos.** El panel ofrece un 5/5 con ocho regalos que afectan velocidad, daño, curación, puntos o naranjas. La guía repasa los ocho poderes en 40 segundos. Los comandos recibidos aparecen agrupados en tipografía pixelada. Los poderes de la celebración quedan para la revancha. [Prompt ejecutado](PROMPT_GUERRA_DE_REGALOS.md) · [Reglas](../CAPY_WARS_MASTER.md#guerra-de-regalos) · [Controles](GUIA_RAPIDA.md#guerra-de-regalos)

**Prueba de campo.** Desde el panel en Edge con la arena a 360 × 640, la semilla 571 dio 24–31 sin regalos y 34–31 con cinco banderas para Capibaras. Se confirmó un parcial, un cierre y una repetición. Se exportó una sola aplicación de diez puntos y un duplicado. El navegador mostró las ocho reglas distintas y `!capi ×4` con cuatro mensajes, sin errores de página. Pasaron 73 pruebas, la compilación, el control de 20 recursos, el diagnóstico local y el recorrido visual. Vite mantiene el aviso de tamaño del paquete de Phaser. [Captura](img/guerra-de-regalos.png) · [Datos del ensayo](resultado-poderes-07.json)

El ensayo anterior en OBS mostró los ocho festejos sobre el mapa, la música de 140 BPM, el relato y el sonido de baja a 720 × 1280. En la modalidad de reconocimiento se repitió el 31–24 de Gansos con cero votos. La verificación del nuevo modo con poderes se hizo en Edge. [Historial de pruebas de arena y OBS](HISTORIAL_ENSAYOS.md)

## Próximo paso

En la cabina, repetir **Probar invasión** en OBS con la interfaz del LIVE superpuesta y confirmar que se reconocen el carril del tiburón y el hueco central de la ballena en un teléfono.

Desde la cuenta del anfitrión, comprobar el acceso para emitir desde esta PC y la disponibilidad de Regalos. Hacer un piloto manual con 20 comandos del chat y comprobar en un segundo teléfono la lectura del HUD con la interfaz social superpuesta. Para automatizar poderes, obtener acceso a la integración de juegos interactivos y muestras autorizadas de un regalo sencillo y una racha. Implementar el adaptador, probar la reconexión y conciliar una partida contra los eventos reales. [Registro de juegos interactivos de TikTok](https://cp-game.tiktok.com/interactive-game-registration) · [Ayuda sobre Regalos](https://support.tiktok.com/es/live-gifts-wallet/gifts/gifts)

Quedan abiertos el análisis de las ventanas por debajo de 30 FPS en el ensayo de dos horas y el piloto comercial de seis sesiones. La regresión corta de poderes verifica causalidad e idempotencia. [Diseño del piloto](PILOTO_LIVE.md)

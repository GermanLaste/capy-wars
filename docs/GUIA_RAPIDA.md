# Probar la primera ronda

Abrí [el panel](http://127.0.0.1:3000/admin) y [el juego](http://127.0.0.1:3000/overlay) en la PC que ejecuta CAPY WARS. El panel incluye una vista en vivo del mismo estanque.

1. En el panel, escribí tu alias y elegí Capibaras o escribí `!capi`. Pulsá **Enviar**. Tu unidad aparece en la base inferior con tu alias. Los gansos empiezan arriba.
2. Repetí el mensaje con el mismo alias. El panel confirma tu equipo y el contador conserva una sola participación. Durante el resultado, las altas se reservan para la próxima ronda.
3. **Simular 50 espectadores** agrega 25 por equipo. Hay además un NPC por bando. El contador del panel incluye a los participantes simulados y excluye los NPC.
4. **Pausar ronda** congela el reloj y el juego. Podés recargar cualquiera de las dos pestañas y recuperar la ronda que corre en el servidor.
5. En los segundos 20–26 y 72–78 de disputa aparece la votación. Usá los botones o enviá `!guardia`, `!atajo` o `!impulso`. Cada tres entregas de tu equipo cargan una orden. Podés votar antes de completar el depósito. El cierre usa el stock de ese instante.
6. Los eventos rotan entre lluvia (segundo 38), cocodrilo (46) y gajo (44). El gajo avisa tres segundos antes y mantiene el aro lateral durante doce. El botón de adelantar sirve para lluvia y cocodrilo.
7. Para el cocodrilo, ingresá antes de la alerta y enviá `!salpicar` durante el evento. Cada bando tiene su propio medidor y hasta 18 segundos para llenarlo. El ganador recibe Guardia para hasta tres aliados en el islote. Un empate en el mismo tick o el vencimiento dejan escapar al cocodrilo. La captura sigue durante todo el evento.

## Cabina del ensayo

- Abrí **Abrir juego** en una pestaña propia y pulsá **Activar voz** junto al carpincho. La lectura usa una voz española instalada en el navegador o sistema. La vista previa del panel muestra los subtítulos y deja la reproducción sonora a la pestaña del juego para evitar eco.
- En **Cabina del directo**, ingresá el alias y un comentario que hayas revisado. **Aprobar y leer** lo pone en la cola. Podés saltar, vaciar la cola o silenciar la voz. Si falta una voz compatible, el comentario se sigue viendo en el globo.
- Para probar una racha, entrá con un alias, elegí un festejo y escribí la cantidad acumulada. **Enviar parcial** muestra el combo. **Confirmar regalo** liquida la cantidad final. **Repetir cierre** demuestra la deduplicación. Una bandera espera una jugada y un desfile espera el cierre hasta ocho segundos. La tribuna admite un festejo principal cada seis segundos. **Alentar gratis** cuenta una ovación por persona y ronda.
- **Ocultar alias** retira nombres y comentarios personales de la arena. La cabina y el JSON de operador conservan el detalle sintético. **Descargar sesión JSON** incluye jugadas, votos, resultados, XP, unidades confirmadas y diagnósticos. Exportá antes de cambiar de escena en el ensayo guiado. Para comparar el JSON con sus eventos de entrada y comprobar cada ganador, usá `node scripts/conciliar.mjs archivo.json`.
- **Revancha** muestra durante seis segundos la contribución de quien perdió. Con `!capi` o `!ganso` reservás una plaza para la siguiente ronda.
- **Desactivar efectos** reduce el movimiento y apaga la tormenta en ambas vistas. El reloj y los comandos siguen disponibles.

## Progreso local

El panel consulta la evolución del alias ingresado. Una persona que participa durante al menos 15 segundos de juego recibe 10 XP al terminar la ronda, gane su equipo o no. Los alias se comparan sin distinguir mayúsculas y con normalización Unicode; las unidades NPC y los 50 participantes simulados no reciben XP. **Ensayar ronda con este alias** completa una ronda del simulador para probar la liquidación.

Guerrero se desbloquea con 30 XP y Legendario con 100 XP. Son apariencias, no mejoras de atributos. El progreso se conserva al reiniciar el servidor en `data/simulator/profiles.json`; en este modo local, la identidad depende del alias y no de una cuenta real de TikTok.

## Cómo se gana una ronda

El marcador cuenta segundos de control. Cada bando aporta hasta seis unidades vivas al islote. Con presión igual, nadie suma. Ante empate final deciden las naranjas entregadas. Cada baja reaparece a los cinco segundos. Si un bando tuvo menos de 15 segundos de presencia inscrita, el cierre dice **Exhibición** y liquida la XP habitual.

**Para volver a encenderlo** abrí una terminal en la carpeta CAPY_WARS. Con Node y npm instalados, la primera instalación usa `npm ci`. Iniciá con `npm start` y mantené esa terminal abierta. Para detener esa instancia, presioná Ctrl+C. La dirección predeterminada usa el puerto 3000. Podés cambiarlo con la variable PORT.

## Repetir la demo visible

En PowerShell, desde la raíz, ejecutá:

```powershell
$env:CAPY_ENSAYO='1'
$env:PORT='3003'
npm.cmd start
```

Abrí [el ensayo](http://127.0.0.1:3003/ensayo). **Votar una Guardia**, **Cierre de revancha**, **Ola inmediata**, **Bandera diferida** y **Gajo a la deriva** cargan puntos de partida reproducibles de semilla 571. **Ronda libre** inicia una partida limpia. El ensayo usa perfiles temporales. Desde otra terminal, `node scripts/demo.mjs` recorre las escenas en Edge y deja la ventana abierta. La arena para captura está en [overlay](http://127.0.0.1:3003/overlay).

Para recuperar una sesión contable tras reiniciar, usá el modo normal con el mismo `CAPY_DATA_DIR` y el mismo `CAPY_LIVE_ID`. Las rachas conservan su atribución original. La nueva partida empieza en preparación. Sin un ID explícito, cada arranque abre una sesión nueva. Para recuperar la vista mientras el servidor sigue activo, recargá la página. Para ensayar con la rotación anterior, configurá `sliceEnabled` en `false` en `config/game.json` y reiniciá.

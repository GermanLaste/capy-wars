# Probar la primera ronda

Abrí [el panel](http://127.0.0.1:3000/admin) y [el juego](http://127.0.0.1:3000/overlay) en la PC que ejecuta CAPY WARS. El panel incluye una vista en vivo del mismo estanque.

1. En el panel, escribí tu alias y elegí Capibaras o escribí `!capi`. Pulsá **Enviar**. Tu unidad aparece en la base inferior con tu alias. Los gansos empiezan arriba.
2. Repetí el mensaje con el mismo alias. El panel confirma tu equipo y el contador conserva una sola participación. Durante el resultado, las altas se reservan para la próxima ronda.
3. **Simular 50 espectadores** agrega 25 por equipo. Hay además un NPC por bando. El contador del panel incluye a los participantes simulados y excluye los NPC.
4. **Pausar ronda** congela el reloj y el juego. Podés recargar cualquiera de las dos pestañas y recuperar la ronda que corre en el servidor.
5. Durante la disputa, **Adelantar lluvia** anticipa el evento de esa ronda. Hay un aviso de tres segundos. Mirá cómo las unidades recogen la fruta del islote y la llevan a su base. Si dejás avanzar la partida, la lluvia empieza sola a los 30 segundos de disputa.
6. En las rondas pares aparece la **Invasión del cocodrilo**. Se anuncia tres segundos antes y empieza automáticamente a los 50 segundos de disputa; también podés usar **Adelantar cocodrilo** en el panel para ensayarla. Durante 18 segundos se detienen los puntos y los combates entre equipos: ambos bandos atacan al jefe. Su barra de vida aparece sobre el islote. Si lo derrotan, las dos bases reciben el mismo refuerzo temporal; si escapa, no hay refuerzo.

## Cabina y combate en 0.4.0

- Abrí **Abrir juego** en una pestaña propia y pulsá **Activar voz** junto al carpincho. La lectura usa una voz española instalada en el navegador o sistema. La vista previa del panel muestra los subtítulos y deja la reproducción sonora a la pestaña del juego para evitar eco.
- En **Cabina del directo**, ingresá el alias y un comentario que hayas revisado. **Aprobar y leer** lo pone en la cola. Podés saltar, vaciar la cola o silenciar la voz. Si falta una voz compatible, el comentario se sigue viendo en el globo.
- Para probar un regalo, indicá cuántas rosas tiene la racha de ese alias y pulsá **🌹 → ⛈️**. La tormenta es cosmética. El lateral muestra los tres aportantes recientes y **Aportes del ensayo** reúne los acumulados de esta sesión. Estos datos son simulados.
- En la ronda del cocodrilo, entrá a un equipo antes de enviar `!salpicar`. Cuando el jefe esté activo, escribilo en el campo de comandos o pulsá **Salpicar al cocodrilo**. Cada alias aporta una vez. La vida máxima del jefe queda fijada al anunciarlo.

## Progreso local

El panel consulta la evolución del alias ingresado. Una persona que participa durante al menos 15 segundos de juego recibe 10 XP al terminar la ronda, gane su equipo o no. Los alias se comparan sin distinguir mayúsculas y con normalización Unicode; las unidades NPC y los 50 participantes simulados no reciben XP. **Ensayar ronda con este alias** completa una ronda del simulador para probar la liquidación.

Guerrero se desbloquea con 30 XP y Legendario con 100 XP. Son apariencias, no mejoras de atributos. El progreso se conserva al reiniciar el servidor en `data/simulator/profiles.json`; en este modo local, la identidad depende del alias y no de una cuenta real de TikTok.

## Cómo se gana una ronda

Los números del marcador son **puntos, no eliminaciones**. Las unidades se golpean y, si caen, reaparecen en su base después de cinco segundos. Una base es el punto de reaparición y el lugar donde se entregan las naranjas. Cada segundo, el bando con más unidades activas en el islote suma un punto; el HUD muestra quién lo controla y desde hace cuánto. Si los puntos terminan empatados, decide quién entregó más naranjas.

**Para volver a encenderlo** abrí una terminal en la carpeta CAPY_WARS. Con Node y npm instalados, la primera instalación usa `npm ci`. Iniciá con `npm start` y mantené esa terminal abierta. Para detener esa instancia, presioná Ctrl+C. La dirección predeterminada usa el puerto 3000. Podés cambiarlo con la variable PORT.

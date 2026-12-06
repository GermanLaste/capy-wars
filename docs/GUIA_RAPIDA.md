# Probar la primera ronda

Abrí [el panel](http://127.0.0.1:3000/admin) y [el juego](http://127.0.0.1:3000/overlay) en la PC que ejecuta CAPY WARS. El panel incluye una vista en vivo del mismo estanque.

1. En el panel, escribí tu alias y elegí Capibaras o escribí `!capi`. Pulsá **Enviar**. Tu unidad aparece en la base inferior con tu alias. Los gansos empiezan arriba.
2. Repetí el mensaje con el mismo alias. El panel confirma tu equipo y el contador conserva una sola participación. Durante el resultado, las altas se reservan para la próxima ronda.
3. **Simular 50 espectadores** agrega 25 por equipo. Hay además un NPC por bando. El contador del panel incluye a los participantes simulados y excluye los NPC.
4. **Pausar ronda** congela el reloj y el juego. Podés recargar cualquiera de las dos pestañas y recuperar la ronda que corre en el servidor.
5. Durante la disputa, **Adelantar lluvia** anticipa el evento de esa ronda. Hay un aviso de tres segundos. Mirá cómo las unidades recogen la fruta del islote y la llevan a su base. Si dejás avanzar la partida, la lluvia empieza sola a los 30 segundos de disputa.

**Para volver a encenderlo** abrí una terminal en la carpeta CAPY_WARS. Con Node y npm instalados, la primera instalación usa `npm ci`. Iniciá con `npm start` y mantené esa terminal abierta. Para detener esa instancia, presioná Ctrl+C. La dirección predeterminada usa el puerto 3000. Podés cambiarlo con la variable PORT.

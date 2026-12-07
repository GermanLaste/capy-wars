# 🍊 CAPY WARS

**Capibaras contra gansos por una terma con forma de naranja.** Elegí un bando, mandá tu animal al islote y defendelo durante una ronda de dos minutos. Cuando asoma el cocodrilo, cada bando intenta espantarlo primero mientras sigue la pelea por el islote.

<p align="center">
  <img src="docs/img/lluvia.png" width="240" alt="Capibaras y gansos disputan el islote durante la lluvia de naranjas">
  <img src="docs/img/salpicar.png" width="240" alt="Los capibaras ganan la Guardia con un salpicón de su bando">
</p>

El juego está pensado para TikTok LIVE. La versión jugable corre en tu PC e incluye un panel para simular el chat, las rachas de Regalos y una multitud de 50 espectadores. La conexión con una cuenta real queda para el piloto. [Estado del proyecto](docs/ESTADO.md)

## Jugá tu primera ronda

Versión 0.6.0 probada en Windows con Node.js 22.23.4 y npm. Desde la raíz del repositorio, ejecutá:

```sh
npm ci
npm start
```

1. Abrí el [panel del estanque](http://127.0.0.1:3000/admin), escribí tu alias y enviá `!capi` o `!ganso`. Buscá tu nombre sobre el animal que entra a la cancha.
2. Pulsá **Simular 50 espectadores** para sumar 25 animales por bando. Cada segundo, la mayor presión en el islote da un punto. Cuentan hasta seis unidades por bando. Si empatan, deciden las naranjas entregadas.
3. Abrí el [juego en vertical](http://127.0.0.1:3000/overlay) en otra pestaña. Para escuchar a **Radio Terma**, pulsá **Activar voz** y aprobá un comentario desde la cabina del panel.

El primer arranque genera el arte y compila el juego. Mantené la terminal abierta mientras jugás. Para cerrar el servidor, usá `Ctrl+C`.

## Qué pasa en el estanque

| Desde el chat o la cabina | Qué ves en la cancha |
| --- | --- |
| `!capi` · `!ganso` | Tu alias entra con el equipo elegido. El primer comando fija tu bando por esa ronda. |
| 🍊 Lluvia de naranjas | La rotación empieza con fruta a ambos lados. Cada tres entregas, tu base carga una orden. |
| `!salpicar` | El segundo evento de la rotación es el cocodrilo. Si estabas en el equipo al anunciarse el evento, podés salpicar una vez. El primero en llegar a su meta gana Guardia. |
| `!guardia` · `!atajo` · `!impulso` | Votá por tu equipo en los segundos 20–26 o 72–78 de disputa. La opción ganadora consume la orden de tu base. |
| Gajo a la deriva | En el tercer evento, el aro cambia de lado durante 12 segundos. Solo el aro activo da puntos. |
| `!alentar` | Una ovación gratuita por persona y ronda para la tribuna de su equipo. |
| Racha simulada | La cabina elige tormenta, ola, bandera o desfile. El cierre confirma las unidades y el lateral reconoce al bando. |
| Revancha | El resultado muestra la jugada del perdedor. Reservá bando para entrar a la siguiente ronda. |

Jugar al menos 15 segundos da **10 XP** al cierre de la ronda. Tu alias conserva el progreso al reiniciar. A los **30 XP** desbloqueás Guerrero y a los **100 XP**, Legendario.

## Desarrollo

El servidor local lleva el reloj, el daño y el puntaje. El panel y la arena reciben la misma partida por WebSocket. La arena usa Phaser 3 y el proyecto está escrito en TypeScript.

| Comando | Para qué sirve |
| --- | --- |
| `npm test` | Prueba las reglas de la ronda, la XP y la cabina. |
| `npm run build` | Genera las imágenes, comprueba los tipos y compila con Vite. |
| `npm run test:visual` | Después del build, recorre el panel y el juego en un navegador local. |

[Guía del operador](docs/GUIA_RAPIDA.md) · [Diseño y requisitos](CAPY_WARS_MASTER.md) · [Retomar el desarrollo con IA](docs/CONTINUAR.md)

# 🍊 CAPY WARS

**Capibaras contra gansos por una terma con forma de naranja.** Elegí un bando, mandá tu animal al islote y defendelo durante una ronda de dos minutos. Cuando asoma el cocodrilo, hay tregua. Hasta un ganso puede salvarle el pellejo a un carpincho con un buen salpicón.

<p align="center">
  <img src="docs/img/lluvia.png" width="240" alt="Capibaras y gansos disputan el islote durante la lluvia de naranjas">
  <img src="docs/img/salpicar.png" width="240" alt="Los dos bandos enfrentan al cocodrilo, que queda con dos puntos de vida después de un salpicón">
</p>

El juego está pensado para TikTok LIVE. La versión jugable corre en tu PC e incluye un panel para simular el chat, las rosas y hasta 50 espectadores. La conexión con una cuenta real queda para el piloto. [Estado del proyecto](docs/ESTADO.md)

## Jugá tu primera ronda

Entorno probado en Windows con Node.js 20.19.6 y npm. Desde la raíz del repositorio, ejecutá:

```sh
npm ci
npm start
```

1. Abrí el [panel del estanque](http://127.0.0.1:3000/admin), escribí tu alias y enviá `!capi` o `!ganso`. Buscá tu nombre sobre el animal que entra a la cancha.
2. Pulsá **Simular 50 espectadores** para sumar 25 animales por bando. Cada segundo de mayoría en el islote da un punto. Si empatan, deciden las naranjas entregadas.
3. Abrí el [juego en vertical](http://127.0.0.1:3000/overlay) en otra pestaña. Para escuchar a **Radio Terma**, pulsá **Activar voz** y aprobá un comentario desde la cabina del panel.

El primer arranque genera el arte y compila el juego. Mantené la terminal abierta mientras jugás. Para cerrar el servidor, usá `Ctrl+C`.

## Qué pasa en el estanque

| Desde el chat o la cabina | Qué ves en la cancha |
| --- | --- |
| `!capi` · `!ganso` | Tu alias entra con el equipo elegido. El primer comando fija tu bando por esa ronda. |
| 🍊 Lluvia de naranjas | En las rondas impares cae fruta a ambos lados. Cada tres entregas, tu base activa un refuerzo temporal. |
| `!salpicar` | En las rondas pares aparece el cocodrilo. Si ya elegiste equipo, podés quitarle vida una vez por invasión. Si cae, ambos bandos reciben el refuerzo. |
| 🌹 → ⛈️ | Una racha de rosas simulada desata una tormenta cosmética. A la izquierda se ve quién la activó y cuántas rosas aportó. |

Jugar al menos 15 segundos da **10 XP** al cierre de la ronda. Tu alias conserva el progreso al reiniciar. A los **30 XP** desbloqueás Guerrero y a los **100 XP**, Legendario.

## Desarrollo

El servidor local lleva el reloj, el daño y el puntaje. El panel y la arena reciben la misma partida por WebSocket. La arena usa Phaser 3 y el proyecto está escrito en TypeScript.

| Comando | Para qué sirve |
| --- | --- |
| `npm test` | Prueba las reglas de la ronda, la XP y la cabina. |
| `npm run build` | Genera las imágenes, comprueba los tipos y compila con Vite. |
| `npm run test:visual` | Después del build, recorre el panel y el juego en un navegador local. |

[Guía del operador](docs/GUIA_RAPIDA.md) · [Diseño y requisitos](CAPY_WARS_MASTER.md) · [Retomar el desarrollo con IA](docs/CONTINUAR.md)

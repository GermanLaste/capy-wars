# 🍊 CAPY WARS

**Capibaras contra gansos por una terma con forma de naranja.** Elegí un bando, mandá tu animal al islote y defendelo durante una ronda de dos minutos. En las invasiones, ambos bandos atacan al jefe mientras disputan el islote. El suelo avisa dónde va a golpear.

<p align="center">
  <img src="docs/img/guerra-de-regalos.png" width="240" alt="Guerra de regalos con cinco banderas para Capibaras, el comando !capi ×4 y la guía de poderes">
  <img src="docs/img/salpicar.png" width="240" alt="Los capibaras ganan la Guardia con un salpicón de su bando">
</p>

El juego está pensado para TikTok LIVE. La versión jugable corre en tu PC e incluye un panel para simular el chat, las rachas de Regalos y una multitud de 50 espectadores. La conexión con una cuenta real queda para el piloto. [Estado del proyecto](docs/ESTADO.md)

## Cambios en v0.7.4

- **Votaciones de 15 segundos.** Del segundo 20 al 35 se vota por chat. Del 72 al 87 se confirma un regalo de orden simulado para Guardia, Atajo o Impulso. Cuenta un voto por participante en cada ventana.
- **Hasta 12 nicks por bando.** En salas con más de 16 unidades se muestran dos columnas con hasta 24 nicks simultáneos, que rotan cada cuatro segundos. El nick se conserva en la revancha.
- **Tarjeta de resultado.** Muestra la orden elegida por cada equipo y el recuento frente a la segunda opción. Indica cuántos aliados recibieron el efecto, cuánta fruta faltó o si la orden se guardó por falta de objetivos.
- En OBS se probaron ambas ventanas con 50 jugadores. Se vieron los 50 nicks a lo largo de la rotación y seis regalos de orden válidos. [Reproducir el ensayo](docs/GUIA_RAPIDA.md#simular-un-live-con-50-espectadores)

## Jugá tu primera ronda

Versión **0.7.4** probada en Windows con Node.js 22.23.4 y npm. Desde la raíz del repositorio, ejecutá:

```sh
npm ci
npm run cabina
```

1. Abrí el [panel del estanque](http://127.0.0.1:3016/admin), escribí tu alias y enviá `!capi` o `!ganso`. Buscá tu nombre sobre el animal que entra a la cancha.
2. Pulsá **Simular 50 espectadores** para sumar 25 animales por bando. Cada segundo, la mayor presión en el islote da un punto. Cuentan hasta seis unidades por bando. Si empatan, deciden las naranjas entregadas.
3. Abrí el [juego en vertical](http://127.0.0.1:3016/overlay) en otra pestaña. Para escuchar a **Radio Terma**, pulsá **Activar audio** y aprobá un comentario desde la cabina del panel.

Desde la sesión inicial podés confirmar un regalo y elegir el bando de prueba si el alias todavía no tiene personaje. Para probar **Guerra de regalos**, elegí **Guerra de regalos · 5 contra 5** en Dirección de cancha. Enviá cinco 🚩 con el alias **Capi 1**. Al confirmar la racha, su equipo suma diez puntos. La guía de la arena explica uno de los ocho poderes cada cinco segundos. La semilla 571 dio 24–31 para Gansos sin regalos y 34–31 para Capibaras con esas banderas. [Prueba y resultados](docs/resultado-poderes-07.json) · [Reglas de los ocho regalos](CAPY_WARS_MASTER.md#guerra-de-regalos)

Desde el mismo panel podés ensayar los seis formatos, escuchar a los dos relatores y ajustar por separado música, impactos y voz. La cabina usa perfiles de ensayo temporales. Para conservar los perfiles entre sesiones, ejecutá `npm start` y abrí el [panel local en el puerto 3000](http://127.0.0.1:3000/admin). Para OBS, esa instancia ofrece una [vista de emisión manual](http://127.0.0.1:3000/overlay?emision=manual&radio=1). El operador carga el chat desde el panel. La conexión automática a Regalos de TikTok queda pendiente.

El primer arranque genera el arte y compila el juego. Mantené la terminal abierta mientras jugás. Para cerrar el servidor, usá `Ctrl+C`.

## Qué pasa en el estanque

| Desde el chat o la cabina | Qué ves en la cancha |
| --- | --- |
| `!capi` · `!ganso` | Tu alias entra con el equipo elegido. El primer comando fija tu bando por esa ronda. |
| 🍊 Lluvia de naranjas | La rotación empieza con fruta a ambos lados. Cada tres entregas, tu base carga una orden. |
| Invasión · `!salpicar` | Las tropas pelean contra el cocodrilo, tiburón, medusa o ballena. El chat suma daño y compite por Guardia. Podés ensayar cada jefe desde Dirección de cancha. |
| Votaciones de 15 s | Del segundo 20 al 35 se vota por chat con `!guardia`, `!atajo` o `!impulso`. Del 72 al 87, confirmá un regalo de orden simulado en la cabina. La tarjeta muestra quién ganó y si se activó la orden. |
| Gajo a la deriva | En el tercer evento, el aro cambia de lado durante 12 segundos. Solo el aro activo da puntos. |
| `!alentar` | Una ovación gratuita por persona y ronda para la tribuna de su equipo. |
| Racha simulada | La cabina ofrece ocho emojis. En Guerra de regalos, cada unidad confirmada aplica su poder una vez. En las escenas de reconocimiento, el equipo recibe un festejo visual. |
| Revancha | El resultado muestra la jugada del perdedor. Tu personaje vuelve automáticamente. Durante el cierre podés reservar otro bando para la próxima ronda. |

Jugar al menos 15 segundos da **10 XP** al cierre de la ronda. En el servidor de perfiles persistentes, tu alias conserva el progreso al reiniciar. A los **30 XP** desbloqueás Guerrero y a los **100 XP**, Legendario.

## Desarrollo

El servidor local lleva el reloj, el daño y el puntaje. El panel y la arena reciben la misma partida por WebSocket. La arena usa Phaser 3 y el proyecto está escrito en TypeScript.

| Comando | Para qué sirve |
| --- | --- |
| `npm test` | Prueba las reglas de la ronda, poderes, rachas, XP y formatos de la cabina. |
| `npm run build` | Genera las imágenes, comprueba los tipos y compila con Vite. |
| `npm run test:visual` | Después del build, recorre el panel y el juego en un navegador local. |

[Guía del operador](docs/GUIA_RAPIDA.md) · [Diseño y requisitos](CAPY_WARS_MASTER.md) · [Retomar el desarrollo con IA](docs/CONTINUAR.md)

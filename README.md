# 🍊 CAPY WARS

**Capibaras contra gansos por una terma con forma de naranja.** Elegí un bando, mandá tu animal al islote y defendelo durante una ronda de dos minutos. En las invasiones, ambos bandos atacan al jefe mientras disputan el islote. El suelo avisa dónde va a golpear.

<p align="center">
  <img src="docs/img/guerra-de-regalos.png" width="240" alt="Guerra de regalos con cinco banderas para Capibaras, el comando !capi ×4 y la guía de poderes">
  <img src="docs/img/salpicar.png" width="240" alt="Los capibaras ganan la Guardia con un salpicón de su bando">
</p>

El juego está pensado para TikTok LIVE. La versión jugable corre en tu PC e incluye un panel para simular el chat, las rachas de Regalos y una multitud de 50 espectadores. La conexión con una cuenta real queda para el piloto. [Estado del proyecto](docs/ESTADO.md)

## Cambios en v0.7.5

- **Modo manual.** `npm run manual` abre la cabina del puerto 3025 con la primera ronda pausada. El operador carga el chat y las dos ventanas de 15 segundos aceptan `!guardia`, `!atajo` e `!impulso`.
- **Bengala de tribuna.** Tras comprobar un apoyo en el LIVE, el operador elige el bando y muestra un agradecimiento al nick durante 4,5 segundos. La cabina deja constancia en el registro de sesión.
- **Mejor jugada opcional.** Cuando hay una jugada disponible, el botón la muestra hasta tres segundos al comienzo del cierre. La revancha conserva su reloj.

Se verificó el modo manual en OBS con 50 jugadores simulados. [Guía para la primera emisión manual](docs/GUIA_RAPIDA.md#primera-emisión-manual)

## Jugá tu primera ronda

Versión **0.7.5** probada en Windows con Node.js 22.23.4 y npm. Desde la raíz del repositorio, ejecutá:

```sh
npm ci
npm run cabina
```

1. Abrí el [panel del estanque](http://127.0.0.1:3016/admin), escribí tu alias y enviá `!capi` o `!ganso`. Buscá tu nombre sobre el animal que entra a la cancha.
2. Pulsá **Simular 50 espectadores** para sumar 25 animales por bando. Cada segundo, la mayor presión en el islote da un punto. Cuentan hasta seis unidades por bando. Si empatan, deciden las naranjas entregadas.
3. Abrí el [juego en vertical](http://127.0.0.1:3016/overlay) en otra pestaña. Para escuchar a **Radio Terma**, pulsá **Activar audio** y aprobá un comentario desde la cabina del panel.

Desde la sesión inicial podés confirmar un regalo y elegir el bando de prueba si el alias todavía no tiene personaje. Para probar **Guerra de regalos**, elegí **Guerra de regalos · 5 contra 5** en Dirección de cancha. Enviá cinco 🚩 con el alias **Capi 1**. Al confirmar la racha, su equipo suma diez puntos. La guía de la arena explica uno de los ocho poderes cada cinco segundos. La semilla 571 dio 24–31 para Gansos sin regalos y 34–31 para Capibaras con esas banderas. [Prueba y resultados](docs/resultado-poderes-07.json) · [Reglas de los ocho regalos](CAPY_WARS_MASTER.md#guerra-de-regalos)

Desde el mismo panel podés ensayar los seis formatos, escuchar a los dos relatores y ajustar por separado música, impactos y voz. La cabina usa perfiles de ensayo temporales. Para conservar los perfiles entre sesiones, ejecutá `npm start` y abrí el [panel local en el puerto 3000](http://127.0.0.1:3000/admin). Para una emisión supervisada, ejecutá `npm run manual` y usá la cabina del puerto 3025. Ambas votaciones reciben chat. El operador copia el chat y activa la Bengala de tribuna tras verificar un apoyo. [Preparar OBS y el modo manual](docs/GUIA_RAPIDA.md#primera-emisión-manual)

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

# Probar la primera ronda

Abrí [el panel](http://127.0.0.1:3000/admin) y [el juego](http://127.0.0.1:3000/overlay) en la PC que ejecuta CAPY WARS. El panel incluye una vista en vivo del mismo estanque.

1. En el panel, escribí tu alias y elegí Capibaras o escribí `!capi`. Pulsá **Enviar**. Tu unidad aparece en la base inferior con tu alias. Los gansos empiezan arriba.
2. Repetí el mensaje con el mismo alias. El panel confirma tu equipo y el contador conserva una sola participación. Tu personaje vuelve automáticamente en cada ronda de esta sesión. Para cambiar de bando, enviá el nuevo equipo durante el resultado. También podés entrar por primera vez en ese momento.
3. **Simular 50 espectadores** agrega 25 por equipo. Hay además un NPC por bando. El contador del panel incluye a los participantes simulados y excluye los NPC.
4. **Pausar ronda** congela el reloj y el juego. Podés recargar cualquiera de las dos pestañas y recuperar la ronda que corre en el servidor.
5. Del segundo 20 al 35, votá por chat con `!guardia`, `!atajo` o `!impulso`. Del 72 al 87, los botones de Guardia, Atajo e Impulso en la cabina confirman un regalo de orden simulado. Cada persona puede votar una vez en cada ventana. El resultado indica qué eligió cada bando, cuántos aliados recibieron la orden o cuánta fruta faltó.
6. La rotación es lluvia (segundo 38), invasión de jefe (46) y gajo (44). En cada nueva invasión cambia la especie. El gajo avisa tres segundos antes de trasladar el aro durante doce.
7. En una invasión, las tropas atacan al jefe automáticamente. Un participante inscrito al aviso puede usar `!salpicar` para aportar daño y competir por Guardia. La barra muestra los PV y el nombre de la habilidad. En **Dirección de cancha → Jefe del ensayo 5 contra 5**, elegí una especie y pulsá **Probar invasión** para empezar en el aviso.

## Cabina del ensayo

- Abrí **Abrir juego** en una pestaña propia y pulsá **Activar audio** junto al carpincho. En una fuente de navegador de OBS podés hacerlo desde **Interactuar**. La apertura, las jugadas y los resultados tienen locuciones locales incluidas. La vista previa del panel mantiene sus subtítulos.
- En **Radio Terma**, ingresá el alias y un comentario revisado. **Aprobar y leer** usa la voz neuronal instalada con `python scripts/instalar-voz.py` (Python 3.11 probado, conexión durante la instalación). Ya instalada funciona sin conexión. Si el motor no está disponible, la arena intenta una voz española local del navegador y mantiene el texto visible. Podés saltar, vaciar la cola o silenciar. Las dos lecturas editoriales usan voces genéricas distintas. Para regenerar sus MP3 en desarrollo, ejecutá el instalador con `--segunda` y luego `python scripts/grabar-radio.py` con FFmpeg disponible.

### Ensayar los seis formatos

Ejecutá `npm run cabina` y abrí [Dirección de cancha](http://127.0.0.1:3016/admin#formatos). **Preparar ensayo de los seis formatos** carga un cierre con una decisión válida y arranca la siguiente disputa con tripulantes inscritos. Queda elegido el alias **Ganso 1**. **Repetir la decisión** muestra la alternativa durante diez segundos. **Volver a la cancha** retira la presentación.

Para escuchar la cabina al abrir OBS, usá `http://127.0.0.1:3016/overlay?radio=1` en una fuente de navegador de 1080 × 1920 y activá **Controlar el audio mediante OBS**. En las propiedades avanzadas de audio de esa fuente, elegí **Monitorización y salida** para escuchar lo que queda grabado. En el ensayo local el fader quedó en −3 dB. Si aparece **Activar audio**, pulsalo desde **Interactuar**.

Para la lancha, pulsá **Largar la lancha** y abrí **Participar con el alias elegido**. Votá una ruta y usá **Dar el relevo** cuando ese alias esté en pista. El siguiente intento muestra la huella de la mejor marca. La cabina guarda el récord en `data/cabina`; el partido y la XP de ensayo usan perfiles temporales. Podés firmar un desafío de terma o fruta durante la disputa. **Abrir la portada** muestra dos titulares del último cierre y recibe votos durante ocho segundos. En **Radio Terma**, cada botón de relator elige quién abre la dupla. Al terminar se muestran los puntos y entregas observados.
- Para probar una racha, entrá con un alias, elegí un festejo y escribí la cantidad acumulada. **Enviar parcial** muestra el combo. **Confirmar regalo** liquida la cantidad final. **Repetir cierre** demuestra la deduplicación. En las escenas de reconocimiento, una bandera espera una jugada y un desfile espera el cierre hasta ocho segundos. La tribuna admite un festejo principal cada seis segundos. **Alentar gratis** cuenta una ovación por persona y ronda.
- **Ocultar alias** retira nombres y comentarios personales de la arena. La cabina y el JSON de operador conservan el detalle sintético. **Descargar sesión JSON** incluye jugadas, votos, resultados, XP, unidades confirmadas y diagnósticos. Al liquidar una ronda con invasión, el campo `boss` guarda el desenlace, los PV, la duración en segundos, el daño aportado y los impactos recibidos por bando. El campo `croc` conserva el registro de salpicones. Exportá antes de cambiar de escena en el ensayo guiado. Para comparar el JSON con sus eventos de entrada y comprobar cada ganador, usá `node scripts/conciliar.mjs archivo.json`.
- **Revancha** muestra durante seis segundos la contribución de quien perdió. Con `!capi` o `!ganso` reservás una plaza para la siguiente ronda.
- **Desactivar efectos** reduce el movimiento y apaga la tormenta en ambas vistas. El reloj y los comandos siguen disponibles.

## Progreso local

El panel consulta la evolución del alias ingresado. Una persona que participa durante al menos 15 segundos de juego recibe 10 XP al terminar la ronda, gane su equipo o no. Los alias se comparan sin distinguir mayúsculas y con normalización Unicode; las unidades NPC y los 50 participantes simulados no reciben XP. **Ensayar ronda con este alias** completa una ronda del simulador para probar la liquidación.

Guerrero se desbloquea con 30 XP y Legendario con 100 XP. Son apariencias, no mejoras de atributos. El progreso se conserva al reiniciar el servidor en `data/simulator/profiles.json`; en este modo local, la identidad depende del alias y no de una cuenta real de TikTok.

## Cómo se gana una ronda

El marcador suma un punto por segundo de control. En Guerra de regalos también suma los puntos de banderas y confeti. Cada bando aporta hasta seis unidades vivas al islote. Con presión igual, nadie suma. Ante empate final deciden las naranjas entregadas. Cada baja reaparece a los cinco segundos. Si un bando tuvo menos de 15 segundos de presencia inscrita, el cierre dice **Exhibición** y liquida la XP habitual.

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

## Operar la tribuna arcade

- En **Dirección de cancha**, **Preparar 5 contra 5 sin votos automáticos** carga dos bandos parejos. Elegí el alias y votá por su bando cuando abra la ventana. Para el ensayo con ocho emojis abrí la arena normal. El catálogo público conserva etiquetas accesibles y el panel guarda los conteos por identidad.
- En la radio podés apagar música, impactos y relato por separado. Muelle suena durante el juego normal a 140 BPM. Marea entra con el aviso de invasión y acompaña la pelea a 156 BPM. Cuando termina, vuelve Muelle. El relator reduce el volumen del fondo y la pausa detiene los tres canales. En OBS usá la URL de la arena con `radio=1` y audio controlado mediante OBS.
- Debajo de los emojis cambia una explicación cada cinco segundos. Cuando entra un regalo aparece su significado y se ve el efecto en la cancha. 🌹 trae lluvia y rayos, 🌊 cruza el estanque, ☄️ deja un cráter, 🚩 planta banderines tras una jugada, ✨ rodea la terma de luciérnagas, 🎉 lanza confeti, 🥁 dibuja ondas y 🎺 despide la ronda con lanchas. Con movimiento reducido aparece una escena fija durante el festejo. Las ocho escenas se ocultan al desactivar efectos.
- Para operar con espectadores reales, iniciá una sesión limpia con `npm start` y usá **Vista para emitir** como fuente de navegador de OBS a 1080 × 1920. Copiá el alias y el comando que veas en el chat al panel. Esa vista oculta el catálogo, los festejos y las menciones a regalos de ensayo. El control de la sesión sigue en el panel. La función nativa de Regalos depende de la cuenta de TikTok. Para reconocer un envío real usá el registro del LIVE del anfitrión.
- Para otra rivalidad editá `config/tema.json`. Por ejemplo, definí Argentina y Brasil con comandos distintos como `!arg` y `!bra`, dos colores, retratos y prefijos de imágenes. Cada prefijo debe tener los PNG de guardian, runner, skirmisher, warrior y legendary. Compilá y reiniciá la instancia. Los comandos originales siguen siendo válidos para reproducir historiales. Una edición completa por países requiere además locuciones y arte del escenario acordes con esa edición.

## Guerra de regalos

Abrí la cabina de ensayo con `npm run cabina` y elegí **Guerra de regalos · 5 contra 5** en Formatos. El botón prepara diez espectadores simulados y dos NPC. La cabina arranca en el puerto 3016 por defecto y muestra las direcciones en la terminal. Usá la vista **Abrir juego** para ver el catálogo del ensayo.

1. Elegí un alias de la partida, por ejemplo **Capi 1**. Enviá cuatro veces `!capi` durante los siguientes cuatro segundos. La etiqueta inclinada cuenta los cuatro mensajes y el personaje conserva una sola plaza.
2. En Regalo de prueba, elegí 🚩 y poné **5** unidades. Probá un parcial, confirmá y repetí el cierre. La primera confirmación agrega diez puntos para Capibaras. La repetición se identifica en el registro del operador.
3. Observá la guía durante 40 segundos para leer los ocho poderes. El renglón superior indica el último regalo, sus unidades y su bando. Al cierre anuncia qué va a la revancha. La pausa contabiliza el regalo sin aplicar poder. Para probarlo desde la sesión inicial, elegí el equipo de prueba junto al selector del regalo. Un personaje inscrito aporta siempre a su propio equipo. El recibo de confirmación aparece junto a los controles del regalo.
4. **Ensayar ronda con este alias** lleva la simulación al resultado. **Descargar sesión JSON** permite comprobar el campo `power` de cada cierre acreditado y la ronda de destino. Volvé a preparar la escena para repetir la semilla. [Catálogo y reglas](../CAPY_WARS_MASTER.md#guerra-de-regalos)

## Simular un LIVE con 50 espectadores

Ejecutá `npm run build` y luego `node scripts/simular-live.mjs`. El guion prepara una invasión en una cabina aislada, agrega el resto de la tribuna, manda comandos, confirma regalos y sigue la partida hasta la revancha. Las capturas, resultados y mensajes sintéticos quedan en `artifacts/visual/live/`.

Durante el aviso de un jefe, su vida se ajusta si se inscriben más personas. Con 50 participantes, cada lateral muestra hasta 12 nicks y los rota cada cuatro segundos. Un personaje conserva su alias en la próxima ronda de la sesión, incluso si reservó el otro bando. La guía de regalos muestra los tres mayores aportes confirmados. Al cerrar una racha de tres o más aparece un agradecimiento al nick. El regalo de orden se registra como voto simulado en el historial de la sesión.

Para guardar también el video de la arena, instalá el grabador con `node node_modules/playwright-core/cli.js install ffmpeg` y ejecutá la prueba con la variable de entorno `CAPY_VIDEO=1`. Las pistas originales están en `assets/arcade/`. TikTok aplica su política de propiedad intelectual también en LIVE. [Política de TikTok](https://t.tiktok.com/legal/page/global/copyright-policy/en)

## Primera emisión manual

1. Ejecutá `npm run manual` y abrí la [cabina en el puerto 3025](http://127.0.0.1:3025/admin). La primera ronda queda pausada en preparación hasta que pulses **Reanudar ronda**.
2. Agregá una fuente de navegador de 1080 × 1920 en OBS y habilitá el audio de la fuente. Desde otro teléfono comprobá el marcador y los comandos con la interfaz social encima. [Fuente de la arena](http://127.0.0.1:3025/overlay?emision=manual&radio=1)
3. Cargá alias y comandos del chat. Las dos ventanas de 15 segundos aceptan `!guardia`, `!atajo` e `!impulso`. En Radio Terma verificá el apoyo en el LIVE, copiá el nick, elegí su tribuna y pulsá **Lanzar bengala**. El reconocimiento dura 4,5 segundos y aparece en el registro local.
4. Si querés mostrar el cierre, pulsá **Mostrar mejor jugada · 3 s**. Aparece al comienzo del resultado si hubo un cambio de líder, la caída de un jefe o una orden aplicada. La repetición se retira sola y comparte el reloj de la revancha. **Volver a la cancha** permite retirarla antes.

Probá la cabina con una cuenta habilitada y un anfitrión presente. El botón de envío en OBS depende de la configuración de emisión de tu cuenta. La cabina registra chat y agradecimientos cargados por el operador.

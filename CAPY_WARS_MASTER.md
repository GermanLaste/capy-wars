# CAPY WARS — La guerra del estanque

**Documento maestro de diseño, desarrollo y pruebas · v1.6 · 6 de diciembre de 2026**

CAPY WARS es un juego vertical para TikTok LIVE. El público elige Capibaras o Gansos desde el chat y ve a su personaje entrar a una batalla automática de dos minutos. Las partidas combinan captura de territorio, progresión visual y momentos de cooperación. La meta comercial es comprobar si un directo entretenido y operable por una sola persona atrae público que vuelve y genera ingresos voluntarios.

**Cómo usarlo.** Abrí la carpeta `CAPY_WARS/` como proyecto y usá GPT-6.2 Astra con razonamiento muy alto. El agente programa, produce los recursos y prueba el juego. Vos evaluás la experiencia y, más adelante, operás el directo. Para empezar o retomar el trabajo, usá el [prompt de arranque](#prompt-de-arranque-para-gpt-62-astra).

**Dónde leer.** Para una regla o un personaje, consultá [Diseño del juego](#1-diseño-del-juego). Para una interfaz o un fallo de conexión, [Especificación técnica](#2-especificación-técnica). Para arte o audio, [Pipeline de assets](#3-pipeline-automático-de-assets). Para decidir si una entrega está lista, [MVP y aceptación](#4-mvp-por-fases-y-criterios-de-aceptación). Para evaluar el piloto, [Validación comercial](#5-validación-comercial). Para ubicar archivos y limitar el contexto de una tarea, [Desarrollo con IA](#6-desarrollo-con-ia).

**Procedencia.** Reconstrucción a partir de la conversación «Comparar planes de investigación» y de los dos informes adjuntos allí, de Claude y Gemini. El informe final de investigación avanzada y el archivo original quedaron fuera del material recuperable. La conversación confirma el concepto, Phaser 3, el estilo 2.5D, el enfoque local y sin compras, el prototipo con 50 espectadores, la progresión y la futura integración TikTok LIVE/OBS. Los nombres de unidades, reglas concretas, arquitectura detallada y umbrales numéricos de este documento son propuestas de implementación. La disponibilidad de la cuenta, el origen permitido de eventos y la viabilidad comercial se validan en las fases indicadas.

## 1. Diseño del juego

**Qué vendemos en el piloto.** La gente entra gratis a defender un bando. Quien disfruta el espectáculo puede regalar una celebración que comparte todo el chat. La primera inversión debe responder dos preguntas. ¿Una persona que ya vio a su animal quiere jugar otra ronda? ¿Lo que efectivamente cobra el dueño compensa el tiempo que le lleva preparar, conducir y mantener el directo?

**Fantasía.** Los capibaras quieren comer naranjas y descansar en sus termas. Los gansos quieren adueñarse del estanque. Es una rivalidad de animales caricaturescos, con trompicones, bocinazos y naranjas voladoras. La identidad visual y sonora es original.

**Participación.** El overlay muestra «Elegí tu equipo · !capi o !ganso», el objetivo, el tiempo restante y el estado de la captura. El primer comando válido de cada espectador fija su equipo para esa ronda. Repetirlo devuelve el estado de su participación, con límite de frecuencia para el aviso. El cambio de bando se habilita al empezar la próxima ronda. El espectador vuelve a entrar con su progreso guardado. La unidad aparece en su base con un alias moderado y un destello de bienvenida. El servidor gobierna el movimiento y los ataques. El jugador puede entrar en cualquier momento de la batalla. Si la ronda ya está en su resumen, queda confirmado para la próxima.

| Fase de una ronda | Duración inicial | Qué ocurre |
|---|---:|---|
| Preparar | 10 s | Vista del estanque, elección de equipo, despliegue desde las dos bases. |
| Disputar | 100 s | Las unidades atraviesan el puente, recogen naranjas y luchan por el islote. Los eventos modifican temporalmente el objetivo. |
| Celebrar | 10 s | Resultado, animación de victoria o empate, XP y desbloqueos. Se anuncia la próxima ronda. |

- **Objetivo.** Cada segundo de disputa vale un punto para el equipo que tenga mayoría de unidades activas en el islote. Con igual presencia se congela el control. El HUD muestra puntos, equipo que controla el islote y tiempo continuo de control. Gana el mayor puntaje. Si hay empate, gana quien acumuló más entregas de naranjas en esa ronda. Si persiste, se declara empate.
- **Economía de la ronda.** Las unidades juntan naranjas automáticamente. Cada tres entregas, la base activa un refuerzo temporal de igual valor para ambos equipos. En la primera versión, construir la base se representa con una mejora visual del puesto. Las bases, los puntos y los refuerzos se reinician en cada ronda.
- **Balance.** Punto de partida de 50 espectadores simulados, una unidad por persona y hasta dos NPC de apoyo por bando para sostener el ritmo inicial. Sus nombres se identifican como NPC y sus acciones quedan fuera de las métricas de público. Las unidades derrotadas reaparecen en su base tras 5 s; las bases también son el punto de entrega de naranjas. Los atributos son espejados por rol para aislar el balance de las diferencias visuales. Configurá tiempos, límites y atributos sin editar el código. Probá equipos 25/25, 35/15 y 50/0. En el último caso, la ronda debe seguir y mostrar el desequilibrio.
- **Progresión.** Una ronda con al menos 15 s de participación otorga 10 XP una sola vez por identidad y ronda, incluso si el equipo pierde. Los hitos iniciales de 30 y 100 XP desbloquean las apariencias Guerrero y Legendario. La XP y los desbloqueos se comparten entre las dos facciones y se conservan entre directos. El refuerzo de la base es temporal. Las apariencias, incluso las legendarias, tienen los mismos atributos que su rol base.

| Rol | Capibaras | Gansos | Comportamiento inicial |
|---|---|---|---|
| Guardianes | Capi Termal | Ganso Casco | Absorben impactos y sostienen el islote. |
| Corredores | Capi Naranjero | Ganso Veloz | Recogen naranjas y vuelven rápido a la base. |
| Hostigadores | Capi Chapuzón | Ganso Bocina | Dispersan la primera línea con ataques caricaturescos. |

Durante el MVP, el servidor asigna el rol al entrar por rotación independiente de cada facción. Las seis unidades tienen siluetas diferenciadas. La apariencia desbloqueada más alta se aplica al entrar en la ronda siguiente.

| Evento | Regla propuesta | Alcance |
|---|---|---|
| Lluvia de naranjas | Aparecen recursos extra en posiciones simétricas durante 12 s. | MVP |
| Invasión del cocodrilo | Tregua de 18 s. Se congela el control y ambos bandos atacan al jefe. Si lo vencen, las bases reciben la misma mejora temporal. El reloj sigue. | MVP |
| Invasión extraterrestre | Evento cómico que cambia temporalmente el terreno. | Después del piloto |

La ronda impar tiene lluvia de naranjas y la par tiene invasión del cocodrilo. Cada evento se anuncia tres segundos antes de empezar. Durante la disputa, el panel permite adelantar el evento programado. La meta editorial es mostrar un momento importante en diez minutos y anunciar el siguiente hito al final del LIVE.

**El primer espectador puede cambiar el desenlace.** Al anunciar al cocodrilo, fijar su vida según los participantes activos y mantenerla visible hasta el final. Calibrar con salas de 1, 3, 10 y 50 personas, incluida una sala con todos en el mismo bando. Una vez que eligió equipo, cada persona puede escribir `!salpicar` una vez durante la invasión. Su animal lanza agua, la vida del jefe baja y el chat ve quién ayudó. El comando es gratuito, opcional e igual para los dos equipos. El servidor reconoce cada aporte una sola vez aunque el mensaje se repita o se reconecte la fuente. En salas grandes se agrupan los avisos para que se siga viendo la pelea. La lluvia conserva su regla de recolección. La partida con solo NPC sigue como demostración identificada.

**Qué invita a volver.** Al terminar la ronda, mostrar una contribución que el servidor haya observado, el resultado colectivo y el próximo evento. Por ejemplo, «Luna dio el último salpicón · ambos bandos ganan refuerzo», solo si su golpe realmente venció al jefe. El panel ofrece esa misma frase al anfitrión para que pueda comentar la jugada. El siguiente ingreso es voluntario y la XP sigue las reglas de participación habituales.

**Ritmo y retención.** Como hipótesis de diseño, el espectador entiende la escena en 3 s, puede escribir el comando en 5 s, ve participar a su unidad en 15 s y encuentra un cambio visible en 30 s. En aproximadamente dos minutos puede ver el desenlace. Al volver otro día, recupera su progreso. De Roblox se toman patrones como la entrada rápida, la evolución visual, el coleccionismo, el humor social, las amenazas cooperativas y las partidas cortas. Las referencias de la conversación fueron Grow a Garden, Steal a Brainrot, 99 Nights in the Forest, Pet Simulator 99, Natural Disaster Survival y Blade Ball. La medición de entrada, permanencia y retorno sigue la lógica de medir cada tramo por separado. [Roblox Creator Hub · Retención](https://create.roblox.com/docs/production/analytics/retention)

### Pantalla, dirección artística y sonido

**Dirección del rediseño.** Queremos una batalla arcade muy dopamínica, inspirada en la energía de las experiencias de Roblox. La referencia es cómo se siente entrar, elegir un bando y esperar el próximo gran momento. El estanque, las mascotas y sus gestos tienen identidad propia. Esta sección describe el objetivo para el rediseño posterior a la versión jugable 0.3.0.

**Qué tiene que verse en un teléfono.** En un fotograma de combate se distinguen primero las dos mascotas enfrentadas y quién lleva ventaja. Al bajar la vista se entiende qué están haciendo los animales en el islote. Cerca de la arena se ve qué evento viene y cuánto falta. Como primera propuesta artística, los animales tienen cabeza grande, poses exageradas y volúmenes de juguete en vista 2.5D. El agua y la vegetación tienen menos contraste que las unidades. Reservar los colores más intensos para los bandos, los impactos y los premios.

| Elemento | Requisito para el rediseño |
|---|---|
| Barra de pelea superior | Una barra horizontal compartida enfrenta el retrato de un capibara a la izquierda y el de un ganso a la derecha. Cada extremo muestra escudo, nombre y puntos. La división refleja la proporción del puntaje real. Con 0–0 o empate queda en el centro. Al cambiar el líder, su retrato festeja una vez. El aro del islote indica por separado quién lo controla ahora. |
| Vida y combate | Cada unidad tiene una barra corta sobre la cabeza que baja con el daño real. Hacerla visible al recibir un golpe, mientras esté herida y al destacar al personaje que acaba de entrar. Al caer, mostrar su retirada y señalar la reaparición en su base tras 5 s. Con 50 unidades, escalonar los indicadores que se superponen y priorizar el combate destacado. El cocodrilo lleva una barra de jefe propia. |
| Próximo evento | Mostrar el nombre, el icono y una cuenta regresiva incluso para quien llega a mitad de ronda, por ejemplo «Cocodrilo en 0:18». El reloj de ronda conserva el rótulo «Fin de ronda». En los últimos 3 s, la señal del evento cobra protagonismo. Al activarse, el mismo espacio pasa a mostrar el objetivo y el tiempo restante. Al terminar, explica el resultado real. En pausa, los dos relojes se congelan. |
| Pertenencia al bando | El escudo acompaña al animal desde el comando de entrada hasta el islote. Capibaras llevan naranja y un emblema de fruta. Gansos llevan azul y una pluma. Al ingresar, una bienvenida como «Luna se suma a los Gansos» coincide con el salto de su unidad. En una remontada, los suplentes de ese bando festejan al borde del campo. Durante la tregua, ambos escudos se vuelven hacia el jefe. |

**Ritmo de atención.** Alternar anticipación, acción y recompensa. Una entrega común se reconoce junto al personaje. En la tercera, se enciende la base al activarse el refuerzo. Una remontada merece un festejo más intenso porque cambia quién va ganando. El gran anuncio queda para el evento, el desenlace o una evolución. Cuando coinciden varios hitos, el resultado de la ronda o la instrucción del evento ocupa el aviso principal y los impactos siguen junto a sus personajes. En el cierre se ve quién ganó, qué progreso obtuvo el espectador destacado y cuándo empieza la próxima ronda.

**Ejemplo de una ronda de cocodrilo.** Un espectador llega con Gansos arriba 18–12 y lee «Cocodrilo en 0:08». Escribe `!capi`, ve su alias sobre un capibara con el escudo naranja y encuentra enseguida a su equipo. A tres segundos, aparecen ondas en el agua. Entra el jefe y el aviso cambia a «¡Ambos bandos al cocodrilo!». Los puntos quedan quietos y cada ataque cooperativo efectivo baja la vida del jefe. Si cae, se iluminan las dos bases por el refuerzo. Si escapa, se lo ve volver al agua. La disputa por el islote recupera el primer plano.

Durante la lluvia caen cuatro pares de naranjas a lo largo de doce segundos. Los personajes disponibles de cada equipo pueden llevar la fruta a su base.

- Lienzo lógico **1080 × 1920**, formato 9:16. Marcador y temporizador arriba, arena en el centro, comandos y avisos en la zona inferior útil. Separá la acción crítica de los bordes y verificá la superposición real del chat y los controles de la aplicación en una vista móvil. En el panel de operación, permití elegir una composición con espacio para el host.
- Mostrá el alias durante el ingreso y al destacar una acción. Agrupá entradas simultáneas y limitá la cantidad de etiquetas visibles. Los avatares son del juego. Cámara, sonido y texto refuerzan los mismos hitos. Usá animaciones de reposo, desplazamiento, ataque, impacto, derrota, victoria y transformación. Evitá destellos repetitivos y habilitá reducción de efectos.
- Audio propio para ingreso, impacto, evento y victoria. El operador regula por separado ambiente, efectos y voz del carpincho. Los subtítulos permiten seguir el chat con el directo silenciado.

#### El carpincho locutor y la guía de regalos

**Derecha · el carpincho presta su voz al chat.** Ubicar un busto de carpincho con micrófono en el lateral derecho, hacia adentro de la columna de controles de TikTok. Cuando llega un comentario apto como «¡Vamos, gansos!», mira hacia la arena, mueve el hocico mientras suena una voz sintética genérica en español y muestra «Luna · ¡Vamos, gansos!» en un globo breve. Lee las palabras del espectador y vuelve al reposo cuando termina el audio. Usar una voz habilitada para emisión comercial, preferentemente local para evitar un costo por mensaje.

Leer un comentario a la vez. Los comandos de juego van al servidor y los mensajes conversacionales pasan por moderación antes de llegar a la voz o al subtítulo. Omitir spam, enlaces, datos personales y mensajes ofensivos. Si se acumulan comentarios, alternar autores y descartar los que hayan perdido actualidad. El anfitrión puede saltar el mensaje actual, vaciar la cola o silenciar al locutor para hablar. Al reconectar, empezar por los comentarios nuevos.

**Izquierda · qué activa cada regalo y quién lo mandó.** La guía presenta una equivalencia que se entiende de un vistazo. Para la maqueta, usar **🌹 = ⛈️** y debajo «Rosa · Tormenta». Si Luna manda tres rosas en una racha, su fila pasa a **Luna · 🌹 ×3 → ⛈️**. El contador sube en el mismo lugar, la nube se infla y, al confirmarse el cierre, descarga una ráfaga breve sobre el borde del estanque. Una fila de otro autor conserva su propio alias y conteo. Mostrar hasta tres aportantes recientes y acumular los regalos confirmados de cada persona durante el LIVE en el resumen del panel. Con movimiento reducido, usar el cambio de icono y contador. La tormenta es un festejo visual y la lluvia de naranjas sigue siendo el evento jugable.

En el simulador, marcar esta equivalencia como ejemplo. Para el LIVE, asociar el emoji al identificador real de un regalo disponible en la cuenta y mostrar únicamente las equivalencias habilitadas. Verificar ambos laterales en una captura vertical con los controles y el chat nativos visibles. La barra de pelea, el jefe y los dos combatientes deben seguir a la vista mientras el locutor habla y entra una racha.

#### El estanque como cancha de los dos bandos

**Una silueta que se recuerde.** El islote debe poder reconocerse en una captura sin logo ni marcador. Como primera propuesta, la pelea ocurre en una terma de piedra con forma de media naranja. Los capibaras tallaron asientos en los gajos y los gansos clavaron un trampolín torcido en el borde. Ambos bandos tienen así un motivo visible para disputarse el mismo lugar. Los gajos enmarcan la zona de captura y el trampolín deja libre la silueta de los combatientes. El nombre y el dibujo definitivos quedan abiertos.

**Una ronda chica también tiene hinchada.** Con cero a tres espectadores, los animales de apoyo de ambos bandos salen al campo desde el arranque, dentro del límite de NPC del apartado de balance. En el borde de la terma, un pequeño grupo de suplentes capibaras y gansos sigue la pelea con la mirada. Los capis golpean el agua con las patas cuando su equipo toma el control y los gansos levantan las alas cuando lo recuperan. Los suplentes son parte del escenario y quedan fuera del puntaje, la XP y el contador de participantes. El primer espectador tiene que poder señalar al animal que acaba de sumar a ese grupo. Con 50 unidades, el detalle y el movimiento de la hinchada pasan a segundo plano.

**Encuadre de la pelea.** Desde el comienzo de la disputa, el plano vertical permanece anclado a la terma. Incluye a los dos rivales, la llegada de refuerzos por ambos accesos y espacio para la silueta completa del cocodrilo. Las bases asoman en los extremos como referencias de origen. Los rótulos de entrega y reaparición aparecen solo al ocurrir esas acciones. Una entrega en la base se confirma con el icono de naranja del bando mientras la pelea sigue a la vista. Los golpes, las bajas y los nuevos ingresos conservan el mismo encuadre. La propuesta inicial es probar toda la disputa con cámara fija, también durante la invasión. La entrada del jefe se anuncia en el agua, dentro del propio plano.

**Actuación de los animales.** Cada golpe debe poder leerse en silencio como una acción entre dos personajes. El capibara planta las patas, baja un hombro y embiste con el cuerpo. El ganso recoge el cuello, abre las alas para equilibrarse y lanza el picotazo. La mirada y la pose inicial señalan al rival. En el contacto, el defensor acusa el golpe en esa dirección y su vida baja una vez. Después, ambos recuperan el equilibrio. Entre golpes, un capibara cambia el peso de pata y un ganso vigila al rival con el cuello erguido. Alternar el momento de esos gestos entre individuos evita que toda la fila se mueva al unísono. Con movimiento reducido, conservar las poses clave, la reacción y la lectura de la vida.

## 2. Especificación técnica

**Stack propuesto.** Windows como plataforma de referencia. Node.js LTS y TypeScript estricto, Phaser 3 y Vite para juego/panel, Fastify y WebSocket para el servicio local, Zod para validar configuración y eventos, Vitest para pruebas. Fijar versiones compatibles con un lockfile al implementar. El servidor resuelve la partida. Phaser se encarga de escenas, sprites, cámara, animaciones, partículas y reproducción. [Repositorio de Phaser 3](https://github.com/phaserjs/phaser/tree/v3.90.0)

```text
Simulador / Replay / Adaptador LIVE validado
  → Normalización, validación, deduplicación y límites de entrada
  → Partida autoritativa y progreso local
  → Estado por WebSocket → Phaser /overlay y vista previa /admin
  → Métricas agregadas y diagnóstico → /admin
```

| Componente | Contrato inicial |
|---|---|
| Fuentes | Contrato único de inicio, parada, estado y eventos. Simulador con semilla, reloj controlable y archivos JSONL sintéticos. La fuente real se activa desde el panel tras la validación de cuenta. Solo una fuente activa. |
| Eventos | Unión versionada. Campos comunes `v`, `source`, `eventId`, `occurredAtMs`, `receivedAtMs`, `participantKey`. Tipos iniciales `chat.command` con equipo, `like.batch` con conteo y `gift` con `giftId`, unidad de racha, conteo acumulado y estado de finalización si el proveedor los soporta. Los datos desconocidos se ignoran con contadores. Normalizá a partir de muestras verificadas. |
| Simulación | Tick fijo propuesto de 20 Hz. Instantáneas iniciales y deltas hasta 10 Hz con `roundId`, `seq`, fase, tiempo restante, bases, puntaje, unidades y evento. El cliente interpola. Si pierde la secuencia, pide una nueva instantánea. Los efectos tienen IDs y caducidad para omitir su repetición al reabrir OBS. |
| Persistencia | JSON local con versión, cola de escritura única, archivo temporal en el mismo directorio, reemplazo seguro y copia anterior recuperable. XP, desbloqueos y clave de liquidación de cada ronda se guardan juntos para tolerar reintentos. Recuperá el último perfil válido si falla una escritura e informalo. El reinicio del servidor empieza una ronda nueva y conserva el progreso ya liquidado. |
| Rutas | `http://127.0.0.1:3000/overlay` de solo lectura, `/admin` para operación y `/health` para diagnóstico. Validá origen y autenticación local de las acciones del panel. Puerto configurable. Sin exposición pública para el MVP. |
| Configuración | `config/game.json` para tiempos, balance, mensajes y eventos. Aplicar los cambios de reglas al inicio de la ronda siguiente. Conservar la última configuración válida y mostrar errores en español. Volumen, pausa y ocultar nombres tienen efecto inmediato. |

**Entrada en vivo.** Autorizá la fuente antes de activar el modo real y validá capacidades disponibles para la cuenta. El adaptador es de solo lectura. Las credenciales y cookies de la cuenta quedan fuera del proyecto. Mantené un identificador estable de jugador mediante HMAC local del identificador de plataforma, con la clave fuera del repositorio. Mostrá alias saneados como texto plano, con longitud máxima y un alias genérico si no pasan el filtro. Guardá métricas agregadas y el perfil mínimo. Los datos de pruebas conservados deben ser sintéticos o anonimizados. Habilitá borrado de un perfil a pedido y purga de registros de operación tras 14 días como valor inicial.

**Duplicados, desconexión y carga.** Descartá el historial previo a la conexión cuando la marca temporal sea confiable y deduplicá entregas por ID estable del proveedor. Para regalos con racha, contabilizá un cierre único con identidad de racha verificada. Las actualizaciones parciales pueden mostrar el combo sin liquidarlo. Ante cierre faltante, vence la animación y el registro queda pendiente de conciliación. Agregá likes y efectos en ventanas breves, limitá avisos por usuario y reducí partículas bajo carga. El procesamiento de regalos queda aislado de las ráfagas de likes. Si se supera el presupuesto, registrá el incidente y hacelo visible al host. Reconectá con espera exponencial y variación aleatoria. Monitoreá la salud del transporte por separado del silencio del chat. El juego conserva su estado y el overlay distingue claramente entre conexión perdida y modo de prueba.

**Operación.** El panel en español muestra fuente, salud, último evento, participantes, ronda y carga. Incluye iniciar, pausar, silenciar, ocultar alias, disparar un evento en ensayo, simular comandos/likes/rachas, volver a una escena neutra y exportar resultados. En vivo, la pausa suspende juego, efectos y aceptación de nuevos comandos hasta reanudar. Identificá el simulador con «MODO PRUEBA» visible. El host inicia y supervisa cada LIVE, explica las reglas y atiende incidencias.

**Proyecto y arranque.** Las responsabilidades de cada carpeta figuran en el apartado 6. Al entregar la aplicación, generá `docs/GUIA_RAPIDA.md` de una página, `docs/ASSETS.md` y `docs/LICENSES.md`. Entregá `npm ci` para instalación, `npm start` para correr la aplicación, `npm run assets:build`, `npm run assets:check`, `npm run doctor` y `npm test`. La instalación de dependencias puede requerir internet. El juego de prueba, una vez instalado, funciona sin conexión.

## 3. Pipeline automático de assets

**Regla de entrega.** Un checkout limpio debe producir todos los recursos necesarios sin que el dueño busque imágenes, abra un editor ni contrate un proveedor. La base es arte procedural de calidad suficiente para probar el directo. Si el agente cuenta con un generador de imágenes, puede mejorar los originales y reemplazarlos por ID, con los mismos contratos de tamaño y anclaje. Los efectos y el audio base se generan localmente.

| ID o conjunto | Salida para el juego | Base automática |
|---|---|---|
| `unit.{capi,ganso}.{guardian,runner,skirmisher}` | Seis PNG RGBA de 256 × 256, pies alineados, vista 3/4. Orientación opuesta por espejo si la silueta lo permite. | Capas procedurales de cuerpo, cara, accesorio y sombras con paletas originales. |
| `skin.{warrior,legendary}` | Accesorios RGBA por facción y rol, con puntos de anclaje declarados. | Formas por capas, borde y brillos moderados. |
| `arena.pond` | Fondo 1080 × 1920 y capas de bases, puente, islote y decorado. | Sombreado e iluminación por capas. La navegación se lee de configuración separada. |
| `ui.orange`, `boss.croc` | PNG RGBA de 192 × 192 para la naranja y 512 × 512 para el cocodrilo. | Siluetas, ojos y accesorios originales, con transformaciones de Phaser. |
| `ui.*`, `fx.*`, `audio.*` | Iconos PNG, atlas y metadatos, efectos de Phaser, sonido procedural o WAV. | Dibujo por código y Web Audio, sin recursos remotos en tiempo de ejecución. |

1. **Declarar.** `assets/manifest.json` lista cada ID, función, formato, dimensiones, transparencia, anclaje, semilla, fuente, licencia, ruta, prompt si aplica y recurso alternativo. `docs/ASSETS.md` se genera desde el manifiesto y explica reemplazos por ID. Separá originales editables y salidas de compilación.
2. **Generar.** `npm run assets:build` produce el set procedural con semilla fija. Para arte opcional generado con IA, el agente solicita variantes desde el entorno autorizado y selecciona la que respete estilo, silueta, encuadre y procedencia. Si falta la herramienta, la cuota o la autorización de uso, se usa la versión procedural automáticamente.
3. **Normalizar.** Recortar con margen suficiente, verificar alfa, escalar, alinear anclajes, optimizar y empaquetar atlas con metadatos. Mantener la misma escala visual entre roles y una versión de manifiesto para invalidar cachés al sustituir recursos.
4. **Animar.** Usar escalas y desplazamientos de Phaser para respiración, rebote de caminata, anticipación de ataque, pequeño retroceso, desvanecimiento, salto de victoria y aura de evolución. Partículas y sombras en capas separadas. Probar todos los estados con los mismos anclajes.
5. **Validar.** `npm run assets:check` detecta archivos faltantes, IDs duplicados, formatos, dimensiones, alfa, anclajes fuera de cuadro y procedencia incompleta. El agente genera una vista de contacto con las seis unidades, las apariencias y el encuadre vertical, y revisa que sean legibles a tamaño de teléfono. Guardá en `docs/LICENSES.md` la procedencia y los permisos de distribución o uso comercial de cada dependencia, fuente, voz y recurso utilizado.

**Prompt base para recursos opcionales.** «Sprite 2.5D original para CAPY WARS, [facción, rol y accesorio del manifiesto], caricatura tropical de formas redondeadas, vista elevada de tres cuartos, luz suave desde arriba a la izquierda, colores del equipo, silueta fuerte, personaje completo centrado, pies visibles, fondo transparente, sin texto ni marcas. Consistente con la lámina aprobada del juego». Para escenarios, sustituir el sujeto por el estanque y especificar el mapa vertical del apartado 1. El manifiesto guarda el prompt completo de cada imagen y los términos aplicables del proveedor.

## 4. MVP por fases y criterios de aceptación

| Fase | Entrega | Aceptación |
|---|---|---|
| 0 · Preparar | Crear proyecto y diagnóstico local. Registrar hardware y una propuesta visual breve. En paralelo, anotar acceso a LIVE, forma de emitir desde PC, regalos, recompensas y cobro para esta cuenta desde Argentina. | El agente deja un camino reproducible para arrancar el desarrollo. Cada dependencia de la cuenta figura como verificada o pendiente con método de comprobación. Las comprobaciones de TikTok pueden esperar mientras se completa la fase local. |
| 1 · Ronda local | Isla vertical, dos facciones, comandos, partida y reinicio, HUD, recursos procedurales y simulador. | Con un arranque local se abre el panel y se ve una ronda completa con 50 espectadores simulados. Un comando válido produce un único personaje y se anuncia resultado o empate. La siguiente ronda restablece su estado. |
| 2 · MVP offline | Seis unidades, lluvia e invasión del cocodrilo, progreso persistente, efectos, panel, indicadores y pruebas reproducibles. Primera grabación en OBS. | Pasa la lista de aceptación local de abajo. Una persona puede arrancar, probar y pausar el juego con la guía breve. El agente entrega una grabación corta de la ronda y resultados de prueba. |
| 3 · Piloto técnico | Captura vertical, fuente autorizada de eventos, pruebas de chat y modo de recuperación. Probar primero el directo en modo supervisado. | Validar al menos 20 comandos reales, una pérdida de conexión y recuperación, contraste de legibilidad móvil y audio en la grabación. Comprobar regalos con una muestra real autorizada si la función está disponible y habilitar sus efectos después de validar el cierre y la deduplicación. El estado de cada capacidad queda documentado. |
| 4 · Piloto comercial | Dos semanas de sesiones comparables, clips y una prueba de formato por vez. | Completar el registro de métricas, horas y costos y aplicar la regla de decisión del apartado 5. La expansión depende de los resultados del piloto. |

### Lista de aceptación local

**Orden de trabajo desde la versión 0.3.0.** La IA retoma la base ya publicada. La tabla anterior conserva las fases del proyecto. Los siguientes incrementos ordenan el trabajo pendiente antes del primer piloto.

| Incremento | Qué entrega la IA | Evidencia para cerrarlo |
|---|---|---|
| 1 · Ronda para una sala chica | Ajustar el jefe y llevar `!salpicar` del simulador al panel y al overlay. | Con una y con tres personas, reproducir dos partidas con iguales entradas y semilla salvo el aporte decisivo. En una escapa y en otra cae. Un mensaje duplicado, tardío o enviado en pausa conserva la vida del jefe. Con 10 y 50, comprobar la duración, el refuerzo simétrico y la legibilidad. |
| 2 · Una cancha reconocible | Una terma, cámara fija, bases en segundo plano, barra superior, vida y una animación de golpe por especie. Mostrar ingreso, aporte y resultado. | Grabar los dos clips del apartado 4, verificar el flujo real en navegador y conservar la grabación móvil para la prueba con personas. El resto del catálogo artístico espera los resultados del piloto. |
| 3 · Un directo medible | Preparar en el panel un resumen por sesión de entradas, aportes, reingresos voluntarios y fallos. Exportar datos agregados y registrar por separado horas, gastos, acreditaciones y cobros. | Dos rondas de ensayo con resultados conocidos reproducen los conteos esperados. Un duplicado, NPC o dato simulado queda fuera de las cifras de público real. Las métricas que dependan del panel de TikTok admiten carga manual. |
| 4 · Piloto supervisado | Con acceso real confirmado, probar la fuente de chat con el carpincho locutor y la guía lateral de regalos con una celebración cosmética. Entregar al dueño una guía de inicio, pausa, cierre y lectura del resumen. | Completar el piloto técnico de la fase 3. Una racha repetida produce una sola celebración. Con y sin regalo, iguales comandos producen iguales resultados y XP. El dueño puede conducir el LIVE desde una sola pantalla de operación. |

- Desde una copia limpia, instalación bloqueada por lockfile, compilación de assets, verificación de dependencias, pruebas y arranque exitoso. Después de instalar, repetir con internet desconectado.
- Ejecutar escenarios balanceado, desequilibrado, desierto, ráfaga, duplicados, reconexión y nombres inválidos. La misma semilla y entradas reproducen la misma secuencia de resultados.
- Verificar join duplicado, cambio de equipo, alta al final de ronda, desempate, cada evento, cierre de racha y expiración parcial. Comparar dos repeticiones con los mismos comandos y distintas cantidades de regalos. Deben tener idénticos resultados de juego y XP.
- Forzar reinicio del overlay durante la batalla y reinicio del servidor tras liquidarla. El overlay recupera el estado, la partida liquidada otorga XP una sola vez y los desbloqueos sobreviven. Restaurar la última copia válida ante un archivo corrupto.
- Ensayo continuo de dos horas con 50 participantes simulados y una ráfaga sintética adicional de 100 eventos/s durante 10 s. Medir con la fuente de navegador de OBS en la PC objetivo. Meta inicial de al menos 30 FPS en el 95 % de ventanas de un segundo a 720 × 1280, y p95 de ingreso a feedback visual local de hasta 1 s para comandos aceptados durante la disputa. Documentar desbordes, memoria y caídas de cuadros. Probar 1080 × 1920 cuando la prueba base sea estable.
- Revisar los controles, audio y textos en una grabación vertical a tamaño de teléfono. Cinco personas de prueba reciben una captura muda durante 5 s y como meta inicial al menos cuatro identifican los equipos y cómo participar.
- Para evaluar el rediseño, mostrar a esas cinco personas un clip vertical mudo, empezando a mitad de una ronda. La meta inicial es que al menos cuatro puedan señalar quién va ganando, cuál es el próximo evento y qué animal recibió daño. En otro clip, comprobar que siguen reconociendo al jefe y su vida durante la tregua con 50 participantes y movimiento reducido.
- Preparar dos clips mudos con el mismo encuadre de combate. En el primero, una persona entra a una ronda casi vacía y ocurre un intercambio de golpes. Comprobar si quien mira distingue a la unidad recién llegada de la hinchada, identifica quién atacó a quién y recuerda un rasgo propio del estanque al terminar. En el segundo, con 50 participantes, comprobar que una baja, una entrega y la llegada del cocodrilo mantienen visible la pelea sin saltos de cámara.

### Ensayo y puesta en vivo

Antes del piloto, la IA prueba el locutor y la guía con eventos simulados. Un comentario aceptado genera una lectura y un subtítulo. Un mensaje bloqueado queda fuera de ambos. Al saltar una lectura cesan el audio y el movimiento del hocico. Dos autores que regalan en simultáneo conservan sus conteos separados, y un cierre de racha duplicado genera un solo festejo. En el piloto, repetir el recorrido con la fuente de chat autorizada y el regalo configurado.

En OBS, agregá una **Fuente de navegador** con la URL de `/overlay`, ancho 1080 y alto 1920, y usá un lienzo vertical. Empezá con una salida de 720 × 1280 a 30 FPS, validando sonido, consumo y cuadros perdidos. Para publicar, usá el método habilitado en la cuenta. En OBS, verificá acceso de emisión antes de depender de RTMP. Si solo está habilitado LIVE Studio, probá captura de ventana o fuente de navegador cuando esté disponible y verificá el audio por separado. Nunca incluyas claves de transmisión en el proyecto. [OBS · Fuente de navegador](https://obsproject.com/kb/browser-source)

TikTok presenta un programa de juegos interactivos para LIVE. Antes del piloto, verificá las condiciones vigentes, alcance del programa, permisos de integración y elegibilidad concreta de la cuenta. Los conectores nombrados en los adjuntos son candidatos de investigación. El alcance del MVP local es independiente de su acceso. Si no hay una fuente permitida y estable, conservá el simulador y la grabación local como evidencia y registrá la fase en vivo como pendiente. [TikTok for Gaming · Interactive Games](https://cp-game.tiktok.com/interactive-game-registration)

## 5. Validación comercial

**Hipótesis.** La presentación «Capibaras vs. Gansos» atrae curiosidad. Ver al propio personaje, reconocer al equipo y recuperar una evolución motiva la vuelta. La cooperación frente al cocodrilo y los finales cerrados generan momentos aprovechables para clips. El piloto prueba estas hipótesis con directos reales y compara su rendimiento con el tiempo humano invertido.

**Monetización.** El chat, la partida y la progresión son gratuitos. Si la cuenta y el formato lo permiten, los regalos voluntarios pueden producir una celebración, un agradecimiento de duración limitada, un efecto de mayor escala o la aparición de un ganso con corona en el borde de la arena. El efecto se describe antes de activarlo, se puede silenciar y carece de impacto en puntaje, poder, XP y acceso. Usá humor apto para el público general, con una sorpresa temática transparente, como la tormenta que festeja la hinchada. El diseño excluye apuestas, premios canjeables, promesas engañosas y presión para regalar. Los likes reales pueden agregarse como un efecto visual y un indicador editorial.

**Primer producto de apoyo.** Probar una única equivalencia de regalo y efecto. El primer festejo propuesto es la tormenta del lateral izquierdo. Al cierre válido, la hinchada reacciona y aparece el alias del aportante. El combate sigue visible. Antes del piloto, el dueño comprueba en su cuenta la emisión desde PC, la fuente permitida de chat, la disponibilidad de regalos, las recompensas y el método de retiro. La IA puede completar los ensayos locales mientras tanto. Si solo está habilitado el chat, la sesión sirve para medir participación y el ingreso potencial queda pendiente. Los Regalos y Diamantes tienen requisitos de edad, ubicación y cuenta. [TikTok · Regalos](https://support.tiktok.com/es/live-gifts-wallet/gifts/gifts) · [TikTok · Diamantes y recompensas](https://support.tiktok.com/es/business-and-creator/video-gifts-on-tiktok/diamonds)

**Retención del rediseño.** Usá la misma versión con jefe jugable en las seis sesiones del piloto. Para evaluar el aspecto o el relato del host, cambiá una variable por par de sesiones y anotá qué se probó. La métrica principal es cuántas personas vuelven a elegir equipo por voluntad propia en la ronda inmediatamente siguiente. Contá una oportunidad por persona y par de rondas consecutivas. El denominador incluye a quienes jugaron la primera de esas rondas, incluso si se fueron antes del final. Excluí la última ronda si la emisión terminó antes de abrir la siguiente. Informá numerador y denominador. Para el retorno entre directos, usá la métrica separada de la tabla.

**Piloto.** Plan inicial de seis sesiones de 45–60 minutos dentro de dos semanas. Primer par para línea base, segundo para ajustar una sola variable, tercer par para repetir la variante con mejores señales. Emparejá horarios y duración cuando sea posible. Anotá tema, condiciones de la cuenta, clips, incidentes y tiempo de operación. Probá primero la claridad del comando y después la frecuencia de eventos. Registrá como métrica ausente cualquier dato que la cuenta o la fuente no ofrezca.

**Cómo conseguir las primeras visitas.** Aprovechá una jugada real de cada par de sesiones para preparar un clip vertical corto. Abrí con la pregunta que resuelve la escena, por ejemplo «¿Alcanza un solo capibara para bajar al jefe?». Mostrá el aporte, el desenlace y el horario del siguiente LIVE. La IA puede preparar el corte y el texto para que el dueño decida su publicación. Registrá el alcance del clip y las visitas al directo por separado. Con poco tráfico, probá otra apertura u horario dentro del presupuesto antes de encargar más contenido. Con entradas suficientes pero escasa repetición de ronda, revisá la partida. Con repetición y pocos cobros, revisá la celebración y cuánto cuesta operar.

| Indicador | Cómo medirlo |
|---|---|
| Activación | Identidades reales con primer ingreso aceptado ÷ espectadores únicos del LIVE, si el panel de TikTok ofrece el denominador. Si falta, usá proporción de participantes entre usuarios de chat observables y etiquetá el cambio de población. |
| Permanencia | Duración media reportada por TikTok y, donde exista, retención al primer minuto. Complementá con proporción de participantes que entran a otra ronda. |
| Retorno | Participantes de una sesión que vuelven a jugar en la siguiente sesión comparable ÷ participantes de la sesión inicial. Medilo con las claves locales. Usá D1 únicamente si hubo emisión al día siguiente. |
| Ingresos y esfuerzo | Recompensas reales acreditadas por hora emitida y por hora humana total. Registrá aparte retiros efectivamente recibidos, moneda, comisiones, electricidad y otros costos incrementales. Calculá la contribución por hora humana dividiendo el importe efectivamente recibido, menos costos aún no descontados, por todas las horas que el dueño dedicó al piloto, incluida la preparación de clips, la supervisión de la IA, los directos y el cierre. Mantené importes en una sola moneda con fecha de conversión si aplica. |
| Operabilidad y calidad | Minutos de preparación y soporte, fallos por hora, tiempo en estado degradado y sesiones completadas. Separá métricas reales de las de simulación. |

**Decisión al cierre.** Valores experimentales para tener una regla de decisión, sin pretensión de referencia de mercado. Fijalos antes de empezar y registrá cualquier cambio.

**Presupuesto del piloto.** Empezar con la PC, los recursos locales y las herramientas ya disponibles. Registrar cualquier consumo incremental de IA junto con las horas del dueño. Antes del primer LIVE, el dueño fija cuánto necesita ganar por hora y cuánto tiempo y dinero está dispuesto a invertir en la prueba. El mínimo de cobro del piloto se calcula como gastos incrementales más horas humanas totales multiplicadas por ese valor por hora. Por ejemplo, con 8 horas, una meta de US$5 por hora y US$8 de gastos, harían falta US$48 efectivamente recibidos. Son valores de ejemplo que el dueño reemplaza con los propios. Un saldo pendiente de retiro se registra como tal.

- **Ampliar** si hay al menos seis sesiones y 30 participantes únicos reales, vuelve en la siguiente sesión comparable al menos el 20 % del grupo medido, hay recompensas acreditadas en al menos dos sesiones y el cobro conciliado alcanza el mínimo por hora del dueño después de gastos. Revisá cuánto del ingreso vino del mayor aportante cuando la plataforma permita atribuirlo. Si un único aporte explica la rentabilidad, repetí un par de sesiones antes de asumir que el ingreso es sostenible.
- **Iterar una vez** si la muestra alcanza y hay gente que vuelve pero no hay señal comercial suficiente, o si la entrada al juego es débil y se observa una fricción concreta. Hacé otro par de sesiones cambiando una sola variable y repetí el cálculo con la misma definición de métricas.
- **Pausar** si la cuenta o el formato no habilitan un piloto verificable, si después de la iteración sigue sin haber retorno y sin una hipótesis concreta que probar, o si operar el directo demanda más de lo que el dueño está dispuesto a sostener. Con una muestra menor al mínimo, la conclusión es «datos insuficientes». Probá otro par de sesiones solo si queda presupuesto o el dueño lo amplía.

## 6. Desarrollo con IA

**Autonomía durante la implementación.** Al iniciar un bloque de desarrollo, la IA toma el primer incremento pendiente del apartado 4, elige valores configurables, escribe y ejecuta las pruebas, corrige fallos y verifica el recorrido en el simulador, panel y overlay. Puede ajustar detalles reversibles de arte, balance e interfaz sin consultar cada paso. Al cerrar el bloque, anota qué probó, dónde ver el resultado y cuál es la siguiente acción. Continúa con el siguiente incremento local mientras esté dentro del alcance acordado. Si falta acceso a la cuenta, prepara el ensayo reproducible y avanza con el trabajo independiente. El dueño conserva las decisiones de gasto, acceso a cuentas, dedicación mínima rentable y operación de cada emisión. La IA distingue siempre evidencia de simulación, resultados con personas y dinero recibido.

### Una especificación y un punto de entrada

Este maestro define el comportamiento esperado, las decisiones de arquitectura y la aceptación. Cuando acordemos cambiar una regla, editá su párrafo o fila aquí y actualizá en el mismo cambio la configuración, el código y las pruebas que dependan de ella. Usá el historial de versiones para consultar reglas anteriores. Si una prueba contradice el maestro, reproducí la diferencia y determiná qué necesita corrección antes de darla por válida.

Guardá el proyecto en el repositorio privado `GermanLaste/capy-wars`. Antes de un cambio grande, identificá el último estado jugable con una etiqueta de versión y verificá que el commit y la etiqueta estén en GitHub. Al cerrar el incremento, subí juntos la implementación, las pruebas y la nota de estado. Los datos locales de participantes, credenciales, dependencias instaladas y grabaciones permanecen en las rutas excluidas por Git.

`AGENTS.md` en la raíz orienta al agente hacia este maestro y hacia [el estado de trabajo](docs/ESTADO.md). Ese estado es una nota breve que se reemplaza al cerrar un bloque. Registra qué funciona, la evidencia para comprobarlo, el siguiente criterio pendiente y los bloqueos reales. El código y los resultados de ejecución permiten verificar cada afirmación. La guía de operación y el inventario de assets se redactan cuando existan funciones y recursos que describir.

### Mapa de carpetas y límites

Todo se ejecuta como una aplicación local. Estas carpetas delimitan responsabilidades dentro del mismo proyecto.

| Ruta | Responsabilidad | Cómo probarla por separado |
|---|---|---|
| `src/game/` | Reglas puras de ronda, unidades, puntaje y XP. Recibe eventos, reloj y semilla como entradas. | Reproducir una secuencia sin navegador, red ni disco y comparar estado final. |
| `src/contracts/` | Tipos y esquemas compartidos de eventos, instantáneas y comandos del panel. | Validar muestras mínimas y revisar productores y consumidores cuando cambie un campo. |
| `src/server/` | Fuentes de eventos, deduplicación, persistencia y transporte local. Invoca el núcleo y publica el estado. | Inyectar eventos sintéticos y observar la instantánea enviada o el perfil guardado. |
| `src/overlay/` | Escenas, animaciones y audio en Phaser. Dibuja el estado recibido. | Cargar una instantánea conocida y comparar la escena con el resultado esperado. |
| `src/admin/` | Operación del host, configuración y métricas visibles. | Ejecutar una acción del panel y comprobar la respuesta del servidor. |
| `assets/`, `config/`, `scripts/` | Originales y manifiesto, valores configurables y herramientas de generación o diagnóstico, respectivamente. | Validar el manifiesto o esquema afectado. Regenerar una salida y comprobar que el juego la carga. |
| `fixtures/`, `tests/` | Muestras sintéticas o anonimizadas y pruebas de reglas, contratos e integración. | Conservar el caso mínimo que reproduce la incidencia y su resultado esperado. |
| `docs/`, `artifacts/`, `data/` | Estado y guías breves, evidencia local de pruebas y datos de ejecución, respectivamente. | Citar el comando, la semilla o el archivo preciso. Los perfiles y registros reales permanecen locales. |

El núcleo de juego puede usar contratos. El servidor invoca el núcleo y concentra los accesos a red, reloj del sistema y disco. Overlay y panel consumen contratos públicos. Para añadir un evento, empezá por su regla y prueba determinista. Extendé el contrato o la presentación cuando el evento necesite transmitir o mostrar algo nuevo.

### Ciclo de trabajo por cambio

1. **Elegí un resultado observable.** Tomá el próximo criterio de aceptación de la fase activa. Por ejemplo, «al repetir `!capi` en la misma ronda, sigue habiendo una sola unidad». Ubicá la regla en el maestro y el punto de entrada que usa el jugador o el host.
2. **Cargá el contexto mínimo suficiente.** Leé el apartado aplicable, buscá el símbolo o evento por nombre y abrí su implementación, sus consumidores directos y la prueba más cercana. Ampliá la lectura si cambia un contrato compartido o si la evidencia señala otra capa. Dependencias instaladas, binarios, atlas, lockfiles y registros extensos quedan fuera de la lectura inicial. Para fallos de instalación sí corresponde inspeccionar la parte relevante del lockfile.
3. **Implementá una unidad verificable.** Seguí los patrones existentes. Si hay cambios locales del usuario, revisalos antes de editar. Si el proyecto usa Git, inspeccioná el diff por tarea y agrupá cambios relacionados para facilitar su revisión y reversión. Un ajuste de reglas que atraviesa varias carpetas debe quedar completo desde la entrada hasta el resultado visible.
4. **Verificá de menor a mayor alcance.** Corré la prueba específica. Si cambian eventos, persistencia o configuración, probá también los consumidores y la recuperación. Si cambia algo visible, ejercitá el flujo normal en la vista correspondiente. Al cerrar la fase, ejecutá sus criterios del apartado 4. Si una prueba falla, conservá el comando y el dato mínimo que reproduce el fallo.
5. **Dejá el punto de reanudación.** Actualizá `docs/ESTADO.md` con resultado, evidencia breve y siguiente paso. Indicá qué falta verificar cuando una prueba necesite la PC del host o acceso a su cuenta. En una sesión que abarque varias tareas, continuá con la siguiente dentro del alcance pedido.

**Ejemplo de diagnóstico.** Si una reconexión duplica un capibara, reproducí dos entregas del mismo evento. Observá en orden el conteo de eventos aceptados por el servidor, las unidades del núcleo, los IDs de la instantánea y los sprites activos. Si la instantánea contiene una unidad y se ven dos sprites, probá el overlay con esa instantánea repetida. Si el estado ya contiene dos unidades, probá la deduplicación y la regla de alta. Corregí la primera capa que produzca un resultado incorrecto y repetí el flujo completo de reconexión.

## Prompt de arranque para GPT-6.2 Astra

```text
Trabajá en la carpeta CAPY_WARS como GPT-6.2 Astra con razonamiento muy alto. Empezá por AGENTS.md y docs/ESTADO.md. Usá CAPY_WARS_MASTER.md como única especificación y consultá los apartados que requiera cada cambio.

Retomá el primer incremento pendiente del apartado 4 desde la versión estable v0.3.0. Empezá por reproducir la invasión con uno y tres espectadores. Aplicá el criterio de aceptación del incremento, verificá el panel y el overlay, guardá la evidencia y actualizá docs/ESTADO.md. Seguí con los incrementos locales del piloto. Para un gasto nuevo o una acción de cuenta, indicá qué decisión hace falta y continuá con el trabajo independiente.
```

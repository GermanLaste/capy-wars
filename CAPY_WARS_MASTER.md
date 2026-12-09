# CAPY WARS — La guerra del estanque

**Documento maestro de diseño, desarrollo y pruebas · v2.2 · 9 de diciembre de 2026**

CAPY WARS es un juego vertical para TikTok LIVE. El chat elige Capibaras o Gansos y juega una guerra caricaturesca por una terma con forma de naranja. Los bandos disputan territorio, votan mejoras y compiten por el cocodrilo. La meta comercial es maximizar el ingreso neto sostenible por hora humana a partir de Regalos voluntarios, con una experiencia que siga generando revancha aunque nadie regale.

**Estado de la implementación.** Este documento define el diseño nuevo. [La nota de estado](docs/ESTADO.md) describe qué se verificó en la versión jugable. La v0.7.0 incorpora Guerra de regalos, el laboratorio de seis formatos, el regreso automático de personajes y la mezcla de Radio Terma. La cabina de ensayo tiene su propio modo 5/5 con poderes por bando. Las rondas alternan lluvia, invasión y gajo. En las invasiones se turnan el cocodrilo, el tiburón, la medusa y la ballena. El panel activa el catálogo sintético por bando y exporta la sesión. Roblox aporta referencias de diseño. El proyecto se mantiene en el stack local y la emisión prevista es TikTok LIVE.

- [1. Diseño del juego](#1-diseño-del-juego) · Rondas, equipos, eventos, mejoras y puesta en pantalla.
  - [Guerra de regalos](#guerra-de-regalos) · Ocho poderes y reglas de la revancha.
- [2. Especificación técnica](#2-especificación-técnica) · Fuentes, regalos, persistencia y operación.
- [3. Pipeline automático de assets](#3-pipeline-automático-de-assets) · Recursos originales y validación.
- [4. MVP por fases y criterios de aceptación](#4-mvp-por-fases-y-criterios-de-aceptación) · Implementación y pruebas.
- [5. Validación comercial](#5-validación-comercial) · Catálogo de Regalos, piloto e ingresos.
- [6. Desarrollo con IA](#6-desarrollo-con-ia) · Módulos, pruebas y entrega.
- [7. Investigación y decisiones](#7-investigación-y-decisiones) · Fuentes fechadas, hipótesis y experimentos.
- [Prompt de arranque para GPT-6.2 Astra](#prompt-de-arranque-para-gpt-62-astra) · Texto listo para pegar en Codex.

## 1. Diseño del juego

La presentación comparte un archivo de tema para los nombres, comandos de registro, retratos, mapa, colores y prefijos de sprites. La simulación mantiene dos claves internas para conservar el historial cuando cambie la temática. La vista de emisión manual toma los comandos que carga el anfitrión y oculta los apoyos de prueba. [Operación y piloto arcade](docs/GUIA_RAPIDA.md#operar-la-tribuna-arcade)

### Guerra de regalos

La sesión libre y los ensayos 5/5 y de jefes aceptan poderes por equipo. El panel permite elegir un equipo de prueba para un alias simulado sin personaje. El equipo inscrito tiene prioridad. El ensayo de reconocimiento conserva su festejo visual. En esta modalidad cada unidad confirmada tiene la siguiente regla fija. La guía destaca un emoji cada cinco segundos y el recibo indica el bando y la cantidad de la última racha. La actividad reciente del chat se agrupa por comando durante la partida. El ranking de la tribuna muestra los tres mayores totales confirmados de la sesión. Un cierre válido de tres unidades o más agradece al alias durante cinco segundos.

| Regalo | Consecuencia para la ronda |
|---|---|
| 🌹 Rosa | Los rivales se mueven al 50 % durante 4 s. |
| 🌊 Ola | Los aliados se mueven al 150 % durante 4 s. |
| 🚩 Bandera | El equipo gana 2 puntos. |
| 🎺 Desfile | Entrega 3 naranjas, válidas para órdenes y desempate. |
| ☄️ Meteorito | Inflige 3 de daño al enemigo vivo más próximo al objetivo. Al caer, el combo continúa sobre el siguiente. |
| ✨ Luciérnagas | Cada aliado en pie recupera hasta 2 PV, con el límite de su rol. |
| 🎉 Confeti | El equipo gana 1 punto y entrega 1 naranja. |
| 🥁 Tambor | Los ataques de aliados causan el doble de daño durante 4 s. |

Las rachas suman tiempo de efecto hasta el fin de la disputa. En preparación, los temporizadores arrancan con el combate. Durante el resultado los regalos se acumulan por tipo y equipo para la revancha. Puntos, fruta y poderes se reinician por ronda. La XP conserva la regla de participación. El registro distingue las unidades contabilizadas de las que acreditaron poder. La escena usa los identificadores sintéticos del proyecto. La modalidad de reconocimiento y el experimento de Guardia conservan sus criterios propios. [Operar Guerra de regalos](docs/GUIA_RAPIDA.md#guerra-de-regalos)

### La ronda y los bandos

El gancho del directo es «Elegí bando. Tomá la terma». El primer comando válido `!capi` o `!ganso` fija la facción de la identidad para toda la ronda. Una entrada durante la disputa despliega al personaje de inmediato. Durante la misma sesión, los personajes vuelven automáticamente en la preparación con su alias y rango ganado. Conservan su rol si siguen en el mismo bando. La primera elección explícita en la celebración reserva equipo para la próxima ronda y tiene prioridad sobre el regreso automático. Las 50 identidades del botón de carga se convocan por ronda. Con más de 16 unidades, la arena rota hasta 12 nicks por bando cada cuatro segundos en los laterales. Un regalo nunca elige bando por su autor.

Una baja en disputa deja una breve salpicadura roja pixelada en la posición del impacto. El control de efectos del operador y la preferencia de movimiento reducido permiten ocultarla. La tribuna del simulador presenta ocho emojis: 🌹, 🌊, 🚩, 🎺, ☄️, ✨, 🎉 y 🥁. Cada regalo activa un festejo acotado por bando. La arena señala el emoji al confirmarse el efecto y anuncia su significado a tecnologías de asistencia. El panel conserva el detalle de unidades. Las bajas tienen diez gotas y un impacto sonoro. Música, relato e impactos cuentan con controles independientes. Una entrega anima el retrato del equipo y un cambio de líder señala al bando que remontó.

El festejo sucede también en el mapa. La rosa desata lluvia con rayos localizados y el meteorito dibuja su trayectoria, impacto y cráter. La ola cruza el agua, los banderines señalan la última jugada, el desfile recorre la orilla en lanchas, las luciérnagas rodean la terma, el confeti parte de las dos orillas y los tambores producen ondas. Cada escena dura la ventana del regalo confirmado y usa una composición fija con movimiento reducido. El marcador, la salud y la XP siguen las reglas de la ronda. Una leyenda visible recorre el catálogo y da prioridad al emoji que acaba de entrar.

| Fase | Duración inicial | Qué ocurre |
|---|---:|---|
| Preparar | 10 s | Elección de bando, despliegue y anuncio del evento. |
| Disputar | 100 s | Captura, naranjas, evento y órdenes de equipo. |
| Celebrar | 10 s | Ganador o empate, jugada verificable, XP y llamada a revancha. |

- **Marcador.** Cada segundo de disputa, la facción con mayor presión efectiva en el objetivo activo gana 1 punto. La presión es el número de unidades vivas dentro del área limitado a seis por bando. Una presión igual congela el puntaje de ese instante. Los combatientes que superan el límite siguen luchando y recogiendo fruta. Las naranjas entregadas resuelven el primer desempate. Si persiste, hay empate. La captura aporta hasta 100 puntos combinados y el HUD distingue líder de ronda y control actual.
- **Población.** Una unidad humana por identidad y hasta dos NPC identificados por bando. Los NPC pueden sostener la pelea y capturar. También pueden entregar fruta y recibir mejoras por las mismas reglas de unidad. Quedan fuera de votos, respuestas al cocodrilo y métricas humanas. El cierre etiqueta como exhibición toda ronda en la que algún bando haya tenido menos de 15 segundos acumulados con al menos una persona inscrita. La ronda y la XP se liquidan igual. La exhibición queda fuera de una futura Copa.
- **Economía.** Cada tres naranjas válidas, la base gana una orden disponible. El depósito guarda una orden. Los nuevos lotes que se completan con el depósito lleno se registran como excedente y conservan su valor para el desempate. En cada ventana, cada identidad vota una vez con `!guardia`, `!atajo` o `!impulso`. Gana la opción con más votos, con empate según el orden fijo Guardia → Atajo → Impulso. Si no hay votos, queda la orden en el depósito. Cada bando paga sus mejoras con su propia fruta.
- **Ventanas.** Del segundo 20 inclusive al 35 exclusivo se vota por chat. Del 72 inclusive al 87 exclusivo el simulador acepta un regalo de orden confirmado por identidad inscrita. Los tres regalos de orden corresponden a Guardia, Atajo e Impulso. El voto de regalo queda en el historial separado de los aportes de Guerra de regalos. La orden se consume con al menos un voto y una orden disponible al cierre. La tarjeta de cierre publica la opción ganadora, los votos frente a la segunda opción y el número de unidades afectadas, el faltante de fruta o la ausencia de objetivos. La duración del efecto termina con el plazo de la orden o al cierre de ronda.
- **Progreso.** Una ronda con 15 s de participación otorga 10 XP una sola vez por identidad, gane o pierda. A 30 y 100 XP se desbloquean Guerrero y Legendario. Las apariencias se comparten entre facciones y se aplican en el próximo ingreso. Atacar, puntuar y reaparecer usan los mismos atributos para todas las apariencias de un rol. Reaparición inicial a los 5 s.

| Rol | Capibaras | Gansos | Función |
|---|---|---|---|
| Guardián | Capi Termal | Ganso Casco | Sostener el objetivo. |
| Corredor | Capi Naranjero | Ganso Veloz | Buscar y devolver fruta. |
| Hostigador | Capi Chapuzón | Ganso Bocina | Abrir espacio en el frente. |

Los dos bandos tienen atributos espejados por rol y rotación de roles independiente. Las diferencias se ven en silueta, sonido y gestos. Los límites y valores de esta sección son parámetros iniciales para simulación.

### Mejoras tácticas

| Orden | Efecto inicial para el propio equipo | Contra y lectura en pantalla |
|---|---|---|
| **Guardia** | Durante 6 s, absorbe hasta el 15 % de la vida máxima en daño por unidad elegible. Al activar, selecciona hasta tres combatientes aliados vivos dentro del objetivo, por menor porcentaje de vida y luego ID. | El rival puede desplazar la pelea o esperar que caduque. Mostrar broquel y contador. |
| **Atajo** | Durante 6 s, +15 % de velocidad para hasta tres corredores propios vivos. Seleccionar al activar por distancia a base y luego ID. | El rival puede concentrar su presión en la ruta de regreso. Mostrar huellas cerca de los corredores. |
| **Impulso** | Durante 6 s, +10 % de velocidad para hasta tres aliados vivos más cercanos al centro del objetivo activo, por distancia y luego ID. Incluye cualquier rol. | El rival puede ocupar el objetivo antes del avance. Mostrar salpicón del color aliado fuera del marcador. |

Sin objetivos elegibles al activar, se devuelve la orden al depósito y se anuncia que quedó disponible. Una mejora aplicada jamás se traslada a otra unidad al caer. La orden caduca al cierre de ronda. Cada bando puede tener una sola mejora táctica activa a la vez. Las mejoras jamás dan puntos, daño directo, curación, control automático ni cambios permanentes de atributos. Los números se ajustan con replays espejados y pruebas con personas.

### Eventos competitivos

Cada ronda tiene un evento, anunciado desde la preparación y resaltado 3 s antes de activarse. La secuencia inicial alterna Lluvia y Cocodrilo. La semilla fija el recorrido de cualquier evento que use variantes. Los eventos adicionales entran de a uno. El panel puede elegir la rotación para el bloque siguiente. En ensayo puede adelantar el evento con la misma alerta, siempre que empiece al menos en el segundo 32 y quede resuelto con cualquier mejora resultante antes de la segunda ventana de voto.

| Evento | Regla y momento inicial | Decisión y límites |
|---|---|---|
| **Lluvia de naranjas** · Primer bloque | En el segundo 38 empieza una lluvia de 12 s. Suelta cuatro pares de frutas en puntos espejados. Cada fruta pertenece al bando que la recoge y cuenta solo al entregarla en su base. | Mandar corredores o sostener la terma. Sin puntaje de evento. La fruta suelta del evento desaparece al terminar y la que se lleva encima conserva su ruta. |
| **Invasión de un jefe** | Segundo 46, hasta 18 s. Los combatientes de ambos bandos se acercan al jefe y lo atacan automáticamente. La captura continúa. | La salud compartida, la zona anunciada y los golpes recibidos determinan la pelea. El chat puede aportar con `!salpicar`. |
| **Gajo a la deriva** · Segundo bloque | Segundo 44, durante 12 s. Un gajo flotante ocupa uno de dos puntos laterales equidistantes de ambas bases. Se muestra el destino durante la alerta y desde la activación es el único objetivo puntuable. | Rotar antes del rival o ganar el cruce. Se mantiene 1 punto/s y el tope de presión. Regresa al centro al cerrar. |
| **Marea de cáscaras** · Candidato | Segundo 44, durante 10 s. Dos cáscaras interrumpen los atajos de fruta en posiciones espejadas. Las rutas largas y el acceso central siguen abiertos. | Elegir entre regresar por el desvío o presionar el islote. Sin daño, puntos extra ni fruta creada. |
| **La naranja de oro** · Candidato | Segundo 44, durante 16 s. Aparece una fruta central visible. Cada portador lleva una sola y su velocidad baja 10 % mientras la lleva. Si cae, la fruta se libera donde cayó y puede recuperarla cualquiera. | Entregarla suma dos entregas al equipo, una sola vez. Si sigue en juego al expirar el evento se retira. No da puntos de captura ni XP extra. |

**Combate contra el jefe.** Cada invasión cambia de especie en orden. El jefe tiene 10 PV más 6 por unidad inscrita, con un mínimo de 35 PV. La vida se actualiza durante el aviso y queda fijada cuando empieza la pelea. Las tropas en un radio de 56 unidades atacan una vez por segundo. Cada cuatro segundos el jefe marca el suelo y golpea tras 1,5 s. Un coletazo de cocodrilo inflige 1 de daño en un óvalo, el tiburón inflige 2 en un carril, la medusa inflige 1 en tres círculos y la ballena inflige 2 en un anillo con centro seguro. Un combatiente recibe como máximo un impacto de cada ataque. Se aplican los escudos y el ciclo de baja y reaparición. Si cae el jefe, el equipo con mayor aporte de ataque gana dos naranjas. En empate recibe una cada uno. Si vence el tiempo, el jefe se retira.

**Salpicones del chat.** Cada participante humano presente al aviso tiene un salpicón gratuito durante el desafío, incluso si su personaje reaparece. Resta 3 PV al jefe. El primer equipo en alcanzar la meta de `max(1, ceil(inscritos / 3))` gana Guardia. Si ambos llegan en el mismo tick, la Guardia queda desierta. El combate contra el jefe continúa hasta la baja o el fin del tiempo. La captura territorial sigue puntuando.

**Entre rondas.** El MVP muestra la revancha y su próximo evento. Después de validar el juego, probar una **Copa del Estanque** de cinco rondas competitivas con un punto por victoria, cero por derrota y medio por empate. Una exhibición se muestra fuera de Copa. Gana el mayor total y si empatan se comparte el título de esa Copa. El trofeo es editorial y no agrega poder ni otorga premios canjeables. El piloto base puede funcionar sin Copa.

### Pantalla, dirección artística y sonido

**Laboratorio local de formatos.** En el panel de ensayo se puede preparar una ronda reproducible. Al cierre de la segunda votación se conserva una alternativa elegible para un solo bando, con los mismos ticks e intervenciones posteriores. La repetición compara el resultado oficial con el alternativo. La última lancha da tres puestos rotativos por bando, ocho segundos de voto gratis de ruta y un relevo por titular en su tramo. Su marca y trayectoria se comparan en el mismo circuito en sesiones posteriores. Un desafío compromete al bando a cinco segundos continuos de control o dos entregas en ocho segundos. La cabina alterna dos lecturas de la jugada y permite elegir entre dos titulares verificables de la ronda con un voto por identidad. Estos formatos se ensayan por separado del marcador y de la XP. Las voces editoriales se reproducen desde archivos locales. Los comentarios aprobados pueden sintetizarse en la PC del host. [Encargo de implementación y protocolo de ensayo](docs/PROMPT_CABINA_Y_COMPETENCIA.md)

- **Cancha e identidad.** Capis naranjas con insignia de fruta y Gansos azules con insignia de pluma. Terma de piedra con forma de media naranja, gradas en los gajos y trampolín torcido. La cámara fija muestra a los dos rivales, el objetivo y por dónde llegan las unidades. Las bases quedan en los extremos. La hinchada de ambientación reacciona sin contar como unidad.
- **Jerarquía vertical.** Lienzo lógico 1080 × 1920. Arriba, marcador, reloj y retratos. En el centro, acción, aro del objetivo y barras de salud junto a unidades heridas o destacadas. Abajo, comando activo y aviso contextual. Usar escudo, texto y forma junto al color. En una invasión se muestran los PV del jefe, el aviso de la habilidad, la zona amenazada y el tiempo restante. En Gajo a la deriva, una flecha anticipa la posición del único objetivo.
- **Laterales.** Mostrar los apoyos dirigidos a una facción en un espacio que deje legibles unidades y marcador, con hasta tres filas y alias opcionales. En el otro lateral, el carpincho locutor lee comentarios aprobados, uno a la vez, con subtítulos, salto, silencio y vaciado de cola. El panel conserva una voz genérica en español con uso comercial verificado antes de emitir. Atrasos, alias ocultos y modo de movimiento reducido tienen salidas legibles.
- **Reacción y clip.** Prioridad para resultado, instrucción del evento y marcador. Limitar pausas de audio, partículas y avisos superpuestos. Una remontada se anuncia solo si efectivamente cambió el líder. Un corte de 8–15 s puede comenzar con «¿Quién espanta al cocodrilo?» y cerrar con el salpicón que ganó la Guardia y la pelea que sigue. Los disparadores guardan marcas temporales para recortar el momento real.

### Presupuesto inicial de balance

- Ejecutar conjuntos de al menos 200 semillas por escenario para 1, 3, 10 y 50 personas, incluidos 1/0, 0/0, 25/25, 35/15 y 50/0. Espejar posiciones, comandos y facciones. Para los mensajeros automáticos usar horarios y tasas declarados. Los espejos comparan estado, resultado y oportunidad de responder, con el color intercambiado.
- En cada escenario equilibrado con agentes equivalentes e inputs variados, objetivo de 45–55 % de victorias por facción entre rondas decididas y menos de 20 % de empates. Reportar tamaño efectivo, empates, diferencia de puntos y casos extremos. Si hay menos de 100 rondas decididas, ampliar semillas o probar nuevas políticas de entrada antes de interpretar.
- En 35/15, objetivo exploratorio de que la facción minoritaria gane al menos 20 % de las rondas decididas con políticas equivalentes por jugador. Medir cuánto puntúan mientras ambos están saturados y cuánta fruta entrega cada lado. Si domina el empate o el volumen de unidades, probar dentro del simulador un área de captura diferente o un límite de presión de 4–8. Eliminar cambios bruscos y ocultos de atributos según vaya el marcador.
- Medir en ejecuciones pareadas cada orden contra su control y cuánto cambia su efecto según el minuto, el marcador y la población. Como señal inicial para ajustar, una orden gratuita por sí sola debería cambiar en promedio no más de 5 puntos de diferencia final ni más de 8 puntos porcentuales de victoria. Estos son umbrales de calibración, pendientes de validación.

## 2. Especificación técnica

**Stack propuesto.** Windows como plataforma de referencia. Node.js LTS y TypeScript estricto, Phaser 3 y Vite para juego/panel, Fastify y WebSocket para el servicio local, Zod para validar configuración y eventos, Vitest para pruebas. Fijar versiones compatibles con un lockfile al implementar. El servidor resuelve la partida. Phaser se encarga de escenas, sprites, cámara, animaciones, partículas y reproducción. [Repositorio de Phaser 3](https://github.com/phaserjs/phaser/tree/v3.90.0)

```text
Simulador / Replay / Adaptador LIVE validado
  → Normalización, validación, deduplicación y límites de entrada
  → Partida autoritativa y progreso local
  → Estado competitivo y visual por WebSocket → Phaser /overlay y vista previa /admin
  → Métricas agregadas y diagnóstico → /admin
```

| Componente | Contrato inicial |
|---|---|
| Fuentes | Contrato único de inicio, parada, estado y eventos. Simulador con semilla, reloj controlable y archivos JSONL sintéticos. La fuente real se activa desde el panel tras la validación de cuenta. Solo una fuente activa. |
| Eventos | Unión versionada. Campos comunes `v`, `source`, `eventId`, `occurredAtMs`, `receivedAtMs`, `participantKey`. Tipos iniciales `chat.command` para ingreso, voto o salpicón, `like.batch` con conteo y `gift` con el contrato de abajo. Los datos desconocidos se ignoran con contadores. Normalizá a partir de muestras verificadas. |
| Simulación | Tick fijo propuesto de 20 Hz. Instantáneas iniciales y deltas hasta 10 Hz con `roundId`, `seq`, fase, tiempo restante, bases, puntaje, unidades y evento. El cliente interpola. Si pierde la secuencia, pide una nueva instantánea. Los efectos tienen IDs y caducidad para omitir su repetición al reabrir OBS. |
| Persistencia | JSON local con versión, cola de escritura única, archivo temporal en el mismo directorio, reemplazo seguro y copia anterior recuperable. XP, desbloqueos y clave de liquidación de cada ronda se guardan juntos para tolerar reintentos. Recuperá el último perfil válido si falla una escritura e informalo. El reinicio del servidor empieza una ronda nueva y conserva el progreso ya liquidado. |
| Rutas | `http://127.0.0.1:3000/overlay` de solo lectura, `/admin` para operación y `/health` para diagnóstico. Validá origen y autenticación local de las acciones del panel. Puerto configurable. Sin exposición pública para el MVP. |
| Configuración | `config/game.json` para tiempos, balance, mensajes y eventos. Aplicar los cambios de reglas al inicio de la ronda siguiente. Conservar la última configuración válida y mostrar errores en español. Volumen, pausa y ocultar nombres tienen efecto inmediato. |

**Entrada en vivo.** Autorizá la fuente antes de activar el modo real y validá capacidades disponibles para la cuenta. El adaptador es de solo lectura. Las credenciales y cookies de la cuenta quedan fuera del proyecto. Mantené un identificador estable de jugador mediante HMAC local del identificador de plataforma, con la clave fuera del repositorio. Mostrá alias saneados como texto plano, con longitud máxima y un alias genérico si no pasan el filtro. Guardá métricas agregadas y el perfil mínimo. Los datos de pruebas conservados deben ser sintéticos o anonimizados. Habilitá borrado de un perfil a pedido y purga de registros de operación tras 14 días como valor inicial.

**Duplicados, desconexión y carga.** Descartá el historial previo a la conexión cuando la marca temporal sea confiable y deduplicá entregas por ID estable del proveedor. Para regalos con racha, contabilizá un cierre único con identidad de racha verificada. Las actualizaciones parciales pueden mostrar el combo sin liquidarlo. Ante cierre faltante, vence la animación y el registro queda pendiente de conciliación. Agregá likes y efectos en ventanas breves, limitá avisos por usuario y reducí partículas bajo carga. El procesamiento de regalos queda aislado de las ráfagas de likes. Si se supera el presupuesto, registrá el incidente y hacelo visible al host. Reconectá con espera exponencial y variación aleatoria. Monitoreá la salud del transporte por separado del silencio del chat. El juego conserva su estado y el overlay distingue claramente entre conexión perdida y modo de prueba.

**Operación.** El panel en español muestra fuente, salud, último evento, participantes, ronda y carga. Incluye iniciar, pausar, silenciar, ocultar alias, disparar un evento en ensayo, simular comandos/likes/rachas, volver a una escena neutra y exportar resultados. En vivo, la pausa suspende juego, efectos y aceptación de nuevos comandos hasta reanudar. Identificá el simulador con «MODO PRUEBA» visible. El host inicia y supervisa cada LIVE, explica las reglas y atiende incidencias.

**Emisión manual.** El servidor dedicado abre la ronda 1 en pausa y ambas ventanas usan chat. La Bengala de tribuna se lanza tras verificar un apoyo en el LIVE y muestra el nick y el bando durante 4,5 segundos. Se registra como agradecimiento manual. La mejor jugada prioriza un cambio de líder, la derrota de un jefe o una orden aplicada. El operador puede mostrarla una vez durante los primeros segundos del cierre. Dura hasta tres segundos dentro del reloj de revancha. [Guía de emisión manual](docs/GUIA_RAPIDA.md#primera-emisión-manual)

**Exportación de invasiones.** Desde v0.7.2, cada ronda liquidada con un jefe contiene un campo `boss` con especie (`kind`), desenlace (`phase`), PV finales y máximos (`hp`, `maxHp`), duración en segundos (`duration`), daño aportado (`damageBy`) e impactos recibidos (`hitUnits`) por bando. El campo `croc` sigue registrando el desafío de salpicones.

**Proyecto y arranque.** Las responsabilidades de cada carpeta figuran en el apartado 6. Al entregar la aplicación, generá `docs/GUIA_RAPIDA.md` de una página, `docs/ASSETS.md` y `docs/LICENSES.md`. Entregá `npm ci` para instalación, `npm start` para correr la aplicación, `npm run assets:build`, `npm run assets:check`, `npm run doctor` y `npm test`. La instalación de dependencias puede requerir internet. El juego de prueba, una vez instalado, funciona sin conexión.

### Enrutamiento de apoyos y contrato de regalos

1. La membresía autoritativa se lee por identidad estable, no por alias. Los votos, la recompensa del evento y la fruta solo afectan a la facción resuelta por el servidor. Capturar el equipo de un regalo al primer evento válido de la racha, o al regalo único, junto con identificador de LIVE y ronda si se conocen. Una actualización posterior o el cambio de facción no reescribe esa atribución. En partida interrumpida, cuando la identidad o el momento resulten ambiguos, guardar el apoyo como sin bando y sin efecto táctico. Evitar atribuir por hora de llegada si la fuente entrega eventos fuera de orden y no permite resolver su origen.
2. Normalizar `source`, `liveSessionId`, `eventId`, `participantKey`, `giftId`, `streakId` cuando corresponda, conteo acumulado, estado de cierre y tiempos de origen y recepción. Las rachas parciales actualizan la vista con el máximo confirmado hasta el momento. Un cierre final válido cuenta una vez y la deduplicación efectiva sobrevive a un reinicio durante el mismo LIVE. Almacenar de forma atómica la liquidación y cualquier efecto autorizado que deba emitirse. El contador financiero registra la cantidad final, no la suma de parciales. Una racha sin cierre vence visualmente y queda pendiente de conciliación. Un cierre tardío válido puede sumar al resumen de su LIVE y bando original, sin acto táctico ni reenvío de una animación ya emitida.
3. La vista de reconocimiento admite hasta una pieza principal cada 6 s globales. Cada bando agrupa excedentes en su fila y conserva sus totales. Un regalo sin bando recibe agradecimiento general si la modalidad lo permite. En pausa, se retienen las liquidaciones contables de la fuente validada y se silencian efectos. Al reanudar, se muestra el agregado actual sin reproducir la cola de animaciones viejas.
4. Los perfiles **ensayo**, **reconocimiento autorizado** e **interactivo autorizado** son excluyentes por origen de eventos. El local admite muestras sintéticas etiquetadas. El real parte sin efectos asociados a Regalos hasta verificar cuenta y modalidad. La integración interactiva requiere permiso para la mecánica exacta. Un modo deshabilitado o degradado continúa la partida gratuita. Deshabilitar una modalidad nunca cambia el resultado de una ronda ya liquidada.
5. Mantener dos flujos hacia el cliente. El marcador competitivo se alimenta del núcleo. El reconocimiento usa su propio estado y caducidad. El registro de liquidación conserva IDs y configuración aplicados, atribución y estado, sin exponer identificadores de plataforma al overlay. Exportar agregados de sesión, diagnósticos y conciliación. No inventar tasa de Monedas, Diamantes o retiros.

## 3. Pipeline automático de assets

Para los incrementos competitivos, reutilizá las seis siluetas, el cocodrilo y la terma existentes. El primer incremento suma iconos legibles de Guardia, Atajo e Impulso. El gajo móvil y las celebraciones del catálogo pueden usar la naranja y los escudos actuales en su primera prueba.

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

| Orden | Entrega | Evidencia mínima |
|---|---|---|
| **Base heredada · v0.4.0** | Simulador, partida en Phaser, panel, XP y tormenta de prueba. | Línea base reproducible con pruebas, build y diagnóstico. La tregua histórica sirve como cobertura de migración. |
| **A · Juego competitivo offline** | Cocodrilo por facción, órdenes gratuitas, captura limitada y HUD correspondiente. | Replays espejados, casos de empate simultáneo y de una persona, dos ventanas de voto y destino exclusivo a aliados. Demostración en el flujo de chat simulado → servidor → overlay. |
| **B · Sesiones y apoyo por equipo** | Resumen/exportación del incremento pendiente, registro de gifts y catálogo sintético dirigido por facción. | Conciliación pareada de rondas y rachas con datos conocidos. La XP existente sobrevive. Una racha que cruza rondas conserva su bando original. |
| **C · Variedad y ensayo técnico** | Gajo a la deriva, modo supervisado, captura vertical, ensayo prolongado y validación móvil. | Aceptación local y verificación de OBS con el hardware objetivo. Si la fuente está autorizada, 20 comandos reales aceptados, una pérdida de conexión con recuperación y una muestra autorizada de cada comportamiento de regalo habilitado. |
| **D · Piloto comercial** | Seis sesiones comparables y prueba de variantes de presentación. | Aplicar la regla de decisión de la sección 5 con costos, horas, retorno y cobros registrados. |
| **E · Expansión** | Evaluar Copa, eventos candidatos y variante interactiva de entrega táctica. | Evidencia del piloto y aprobación específica de TikTok para la variante, con comparación simulada y prueba supervisada antes de ampliar. |

### Lista de aceptación local

- En Guerra de regalos, repetir el 5/5 con la misma semilla y cinco banderas confirmadas. Exigir diez puntos adicionales y una sola acreditación al repetir el cierre. Revisar el carrusel de ocho poderes y el contador de cuatro mensajes en móvil.

- Ejecutar desde instalación por lockfile `npm test`, `npm run build`, `npm run assets:check`, `npm run doctor` y `npm run test:visual` si hay navegador compatible. Repetir el juego ya instalado sin conexión a internet. Probar fuentes deshabilitadas, espera, pausa, reanudación y arranque en ensayo.
- Ronda: ingreso duplicado, reelección y cambio de facción, entrada tardía, 15 s para XP, desempate de fruta, saturación de presión y exhibición. Para cada evento, comprobar alerta, inicio, cierre, empate y lógica de la ronda siguiente. `!salpicar` queda limitado a identidad elegible y ventana de evento. Los replays con el mismo reloj, semilla y entradas producen el mismo resultado.
- Mejoras: votos duplicados, stock insuficiente, falta de unidades elegibles, expiración, cambio de ronda y regreso desde pausa. En replays espejados, permutar equipos permuta destino y resultado. Validar las metas de balance de la sección 1 y registrar qué valor falló si hace falta recalibrar.
- Regalos: racha parcial sin cierre, parciales fuera de orden, cierre repetido y tardío, dos autores con el mismo alias, IDs de regalos desconocidos, origen ambiguo, regalo sin facción, reconexión y caída del proceso. Verificar que en reconocimiento con las mismas entradas de juego y distinta cantidad de Regalos el marcador, unidades y XP sean idénticos. En ensayo de la variante táctica, verificar que como máximo se consume el depósito existente una sola vez por bando en la segunda ventana, exclusivamente ante cero votos gratuitos y una reserva válida, y que el resultado de la variante y el control con la misma orden gratis son idénticos.
- Recuperación: reconectar el overlay durante una pelea y reiniciar el servidor tras liquidar. Verificar XP una sola vez y recuperación de la última copia válida ante corrupción. Separar métricas reales, simuladas y NPC. Un perfil anterior sigue cargando.
- Rendimiento: 2 h con 50 participantes simulados y una ráfaga sintética adicional de 100 eventos/s durante 10 s. Medir en la PC objetivo con OBS. Meta inicial de al menos 30 FPS en el 95 % de ventanas de 1 s a 720 × 1280 y p95 comando aceptado → respuesta visual local de hasta 1 s. Probar 1080 × 1920 después de una ejecución base estable. Registrar CPU, memoria, cuadros perdidos y profundidad de cola.
- Legibilidad: cinco personas miran durante 5 s un clip mudo de mitad de ronda con controles nativos superpuestos. Al menos cuatro identifican equipo líder y cómo entrar. En clips separados identificar el objetivo activo, qué equipo recibió el apoyo y si ese apoyo es una celebración o una táctica. Reprobar si la animación oculta la pelea, el aviso o el reloj.

### Ensayo y puesta en vivo

Antes del piloto, la IA prueba el locutor y la guía con eventos simulados. Un comentario aceptado genera una lectura y un subtítulo. Un mensaje bloqueado queda fuera de ambos. Al saltar una lectura cesan el audio y el movimiento del hocico. Dos autores de facciones distintas que regalan en simultáneo conservan sus conteos y escudos de origen. Un cierre duplicado genera una sola liquidación y como máximo un festejo. En el piloto, repetir el recorrido con la fuente de chat autorizada y el regalo configurado.

La música original de la arena cambia de Muelle a Marea durante el aviso y la pelea de una invasión. Al terminar, vuelve Muelle. Solo suena una pista a la vez, baja durante el relato y se detiene al pausar o apagar música. El guion local `node scripts/simular-live.mjs` ensaya ambos estados con 50 participantes y sigue los comandos y los regalos hasta la revancha. [Guía del ensayo](docs/GUIA_RAPIDA.md#simular-un-live-con-50-espectadores)

En OBS, agregá una **Fuente de navegador** con la URL de `/overlay`, ancho 1080 y alto 1920, y usá un lienzo vertical. Empezá con una salida de 720 × 1280 a 30 FPS, validando sonido, consumo y cuadros perdidos. Para publicar, usá el método habilitado en la cuenta. En OBS, verificá acceso de emisión antes de depender de RTMP. Si solo está habilitado LIVE Studio, probá captura de ventana o fuente de navegador cuando esté disponible y verificá el audio por separado. Nunca incluyas claves de transmisión en el proyecto. [OBS · Fuente de navegador](https://obsproject.com/kb/browser-source)

TikTok presenta un programa de juegos interactivos para LIVE. Antes del piloto, verificá las condiciones vigentes, alcance del programa, permisos de integración y elegibilidad concreta de la cuenta. Los conectores nombrados en los adjuntos son candidatos de investigación. El alcance del MVP local es independiente de su acceso. Si no hay una fuente permitida y estable, conservá el simulador y la grabación local como evidencia y registrá la fase en vivo como pendiente. [TikTok for Gaming · Interactive Games](https://cp-game.tiktok.com/interactive-game-registration)

## 5. Validación comercial

### Catálogo de Regalos y capacidad de cuenta

El dueño del canal busca el mayor ingreso neto sostenible de los LIVE. Los Regalos se envían al creador a través de TikTok. En CAPY WARS, el bando es el destino del reconocimiento o del efecto habilitado. El acceso, la XP y la posibilidad de ganar la partida base son gratuitos. El anfitrión puede explicar qué se verá y agradecer al final de la jugada. Usar rótulos honestos, sin castigar al equipo que recibió menos regalos, fingir públicos o rachas, mostrar importes individuales como presión, ofrecer sorteos pagos ni pedir regalos como condición para continuar.

TikTok documenta Regalos y costos visibles en la interfaz, Diamantes como indicador y recompensas sujetas a elegibilidad. Su Partida LIVE nativa usa Regalos o likes como apoyo puntuable dentro del modo de coanfitrión. TikTok for Gaming también describe un programa de Interactive Games con efectos jugables disparados por Regalos. La política general de elementos virtuales restringe su uso para adquirir bienes y servicios de terceros. Confirmá la modalidad y la autorización para este juego, esta cuenta, territorio y mecánica antes de publicitar equivalencias o activarlas. La documentación pública de webhooks consultada no acredita por sí sola acceso a chat ni Regalos LIVE. [Regalos](https://support.tiktok.com/es/live-gifts-wallet/gifts/gifts) · [Diamantes](https://support.tiktok.com/es/business-and-creator/video-gifts-on-tiktok/diamonds) · [Partida LIVE](https://support.tiktok.com/es/live-gifts-wallet/tiktok-live/live-match) · [Interactive Games](https://cp-game.tiktok.com/interactive-game-registration) · [Política de elementos virtuales](https://t.tiktok.com/legal/page/row/virtual-items/en) · [Webhooks](https://developers.tiktok.com/docs/en/webhooks-events)

Los nombres siguientes son ejemplos de simulador. Verificá disponibilidad, ID, costo visible, capacidad de racha y elegibilidad desde la cuenta antes de mostrar el catálogo real. Los escalones se diferencian por la escena y su alcance visual.

| Familia de regalo | Ejemplo sintético | Reconocimiento para su equipo | Puesta a punto |
|---|---|---|---|
| Entrada | Rosa | **Tormenta de hinchada** sobre el lateral del bando, con escudo y alias opcional. Una racha pinta la nube y cierra con un destello o icono. | 2 s. Primera equivalencia para un ensayo. Rachas mayores aumentan el contador con intensidad visual limitada. |
| Reacción | Corazoncito u otro regalo simple verificado | **Ola de la tribuna** aliada, con movimiento de gradas y grito propio de capis o gansos. | 3 s. Alternativa a la tormenta. Corazoncito tiene además un uso nativo asociado a Club de fans, por lo que se prueba con otro ID si resulta ambiguo. |
| Espectáculo | Regalo medio del catálogo autorizado | **Bandera gigante** con el escudo de la facción y una pequeña escena de la mascota en el borde. | Hasta 4 s. Fuera de la zona de captura y con versión estática. |
| Celebración de cierre | Regalo grande del catálogo autorizado | **Desfile del bando** con naranjas o plumas, y un agradecimiento visible en el cierre actual si alcanza a entrar en la cola. | Hasta 5 s. Se agrupa si coincide con otro desfile. El resultado aparece primero. |
| Desconocido o sin bando | Cualquier ID sin asignar | Agradecimiento general, si está permitido. | Sin animación de facción ni crédito deportivo. |

Para el primer LIVE monetizado verificable, habilitar una sola equivalencia autorizada y mantener el resto del catálogo para pruebas. El texto del panel muestra duración y destino. Los espectadores pueden expresar apoyo con chat y likes sin afectar el resultado. Para el chat, probar «Tu hinchada puede celebrar en su tribuna» y una etiqueta «Rosa · Tormenta Capis» al confirmar una racha del bando.

**Variante de regalo táctico · ensayo primero.** El primer ensayo prueba un patrocinio visual de Guardia con un ID sintético. Un tipo verificado puede reservar la presentación de la Guardia del bando en la segunda ventana, si ese comportamiento está autorizado. El equipo sigue necesitando el mismo stock y el mismo voto gratuito ganador por Guardia. Si coinciden, el regalo etiqueta y celebra esa entrega normal. Nunca elige la orden ni agrega una activación. Si TikTok permite explícitamente una variante con efecto jugable y las simulaciones justifican probarla, el host puede ensayar un segundo formato en el que el regalo reserva una Guardia de respaldo en la segunda ventana y usa la misma orden de fruta. Cualquier voto gratuito válido prevalece. Solo ante cero votos gratuitos puede aplicarse la Guardia sugerida. Se admite una reserva por bando y ronda, válida desde la apertura de la ventana hasta su cierre. La disponibilidad de stock se evalúa al cierre. Regalos adicionales, tardíos, sin equipo, con una reserva vencida por falta de stock o fuera de ventana conservan únicamente su reconocimiento autorizado. El estado de la reserva se muestra si la mecánica está habilitada. Sus topes son los de Guardia, sin escalado por cantidad, costo ni racha. El control de balance compara la Guardia con regalo de respaldo contra la misma orden gratuita explícita y contra la ronda sin Guardia. Antes de activarlo, documentar permisos, mensaje público, modo de apagado y diferencia observada con los mismos replays. Como límite experimental, comparar una facción que recibe el máximo habilitado por ronda con una que recibe cero y mantiene la misma política de voto gratis. Si el respaldo aumenta la tasa de victoria más de 3 puntos porcentuales en una sala equilibrada o desplaza la diferencia media final más de 2 puntos, conservar el modo de reconocimiento y ajustar la variante.

### Piloto e indicadores

Seis sesiones de 45–60 minutos en dos semanas. Sesiones 1–2 establecen línea base. Las 3–4 cambian una sola variable, inicialmente dos presentaciones autorizadas del mismo regalo o dos guiones del host si hay una única presentación. Las 5–6 replican la mejor señal. Emparejar horarios, duración y mezcla de eventos. Registrar visitas por origen si hay datos, fallos, participación y al menos un clip real por par. Los clips prueban comprensión y visita al próximo LIVE. Las impresiones de clips y el alcance de LIVE se registran con sus propios denominadores.

| Indicador | Definición |
|---|---|
| Activación | Primer ingreso real aceptado ÷ espectadores únicos del LIVE, si TikTok da el dato. Si falta, reportar ingresos entre autores observables del chat con su denominador explícito. |
| Revancha | Personas que vuelven a elegir equipo explícitamente para la ronda siguiente ÷ personas que jugaron la anterior y tuvieron una ronda siguiente disponible. El regreso automático del personaje queda fuera del numerador. No contar el cierre de emisión como abandono. |
| Retorno entre sesiones | Participantes de la primera sesión que vuelven a jugar en la siguiente comparable ÷ participantes de la primera. Reportar D1 solo si hubo LIVE al día siguiente. |
| Balance y experiencia | Remontadas reales, empates, diferencia final, tasa de victoria por tamaño relativo, órdenes y participación en el evento. Observar si regalar altera el juego o su percepción y medir el abandono cuando aparece la guía. |
| Regalos | Aportantes únicos ÷ espectadores únicos si existen, número de liquidaciones y unidades por familia y bando, concentración del principal aportante y tasa de apoyos sin atribución. Separar los datos que no se puedan observar. |
| Rentabilidad | Dinero efectivamente recibido menos costos incrementales aún no descontados, dividido por todas las horas humanas de preparar, operar, editar clips y cerrar. Registrar aparte recompensas acreditadas, saldo pendiente, fecha, moneda, costos y comisiones sin doble descuento. |
| Operación | Tiempo degradado, avisos perdidos, menciones moderadas, p95 de latencia y minutos de soporte por sesión. |

**Regla inicial de decisión.** Fijar el mínimo neto por hora y el presupuesto antes de emitir. Ampliar con seis sesiones, al menos 30 participantes únicos reales, retorno de al menos 20 % en el grupo medido, recompensas acreditadas en al menos dos sesiones y cobro neto por hora que alcance el mínimo del dueño. Repetir dos sesiones antes de escalar si un aportante por sí solo explica la rentabilidad. Si hay tráfico y retorno pero el ingreso no alcanza, iterar una sola presentación o franja horaria. Si falta cuenta, muestra o conciliación, mantener esa métrica como pendiente y usar el presupuesto solo si queda una hipótesis concreta para probar. Los porcentajes son reglas internas del piloto.

## 6. Desarrollo con IA

**Autonomía durante la implementación.** Al iniciar un bloque de desarrollo, la IA toma el primer bloque pendiente del apartado 4, elige valores configurables, escribe y ejecuta las pruebas, corrige fallos y verifica el recorrido en el simulador, panel y overlay. Puede ajustar detalles reversibles de arte, balance e interfaz sin consultar cada paso. Al cerrar el bloque, anota qué probó, dónde ver el resultado y cuál es la siguiente acción. Continúa con el siguiente bloque local mientras esté dentro del alcance acordado. Si falta acceso a la cuenta, prepara el ensayo reproducible y avanza con el trabajo independiente. El dueño conserva las decisiones de gasto, acceso a cuentas, dedicación mínima rentable y operación de cada emisión. La IA distingue siempre evidencia de simulación, resultados con personas y dinero recibido.

### Una especificación y un punto de entrada

Este maestro define el comportamiento esperado, las decisiones de arquitectura y la aceptación. Un rediseño acordado puede preceder a su implementación. En ese caso, el estado de trabajo registra la diferencia y el primer criterio pendiente. Al implementar una regla, actualizá en el mismo bloque la configuración, el código y las pruebas que dependan de ella. Usá el historial de versiones para consultar reglas anteriores. Si una prueba contradice el maestro, reproducí la diferencia y determiná qué necesita corrección antes de darla por válida.

Guardá el proyecto en el repositorio privado `GermanLaste/capy-wars`. Antes de un cambio grande, anotá el commit y la versión jugable de partida. Cuando el dueño pida publicar un incremento, subí juntos implementación, pruebas y nota de estado. Los datos locales de participantes, credenciales, dependencias instaladas y grabaciones permanecen en las rutas excluidas por Git.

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

## 7. Investigación y decisiones

Consulta del 7 de diciembre de 2026, hora de Argentina. La concurrencia de Roblox es una señal de atención dentro de esa plataforma. Las métricas de TikTok son de otra población. Cualquier relación con el desempeño de CAPY WARS se trata como hipótesis de piloto.

| Señal | Qué respalda la fuente | Cómo probarla en CAPY WARS |
|---|---|---|
| **Un objeto que explica el conflicto** | En la captura de Popular de Hextic del 7/12, *Steal An Egg* rondaba los 847 mil jugadores simultáneos. Es una observación puntual de un tercero. Roblox confirmó el top 20 trimestral de otros juegos como *Break and Steal an Egg* y *Huss Valley*. Las lecturas parciales de diciembre muestran que ese pico no equivale a mantenerse arriba. [Captura](https://stats.hextic.co.uk/charts/most-popular) · [Roblox Q3](https://s27.q4cdn.com/984876518/files/content_files/Q3-2026-Earnings-Shareholder-Letter.pdf#page=3) · [Datos parciales de diciembre](https://playtimestats.com/most-popular-roblox-games/2026-12) | La naranja sirve de recurso, icono y cancha propia. Mostrar una entrega que activa una orden. Probar si se entiende en cinco segundos y si el clip atrae nuevas visitas al siguiente LIVE. Evitar copiar el ciclo de robo de mascotas. |
| **Rivalidad fácil de iniciar** | *RIVALS* ofrece duelos iniciados desde el escenario. El análisis independiente de Q3 informa una concurrencia más estable que la de algunos éxitos virales de 2025. El seguimiento es observacional. [Experiencia oficial](https://www.roblox.com/games/17625359962/RIVALS) · [Seguimiento Q3](https://rolearn.dev/trend-reports/q3-2026-market-trends/) | Dar entrada inmediata por un comando, ganador comprensible y revancha de 120 s. Comparar Revancha y Retorno. Ante baja activación, cambiar nombre y posición del comando antes de sumar mecánicas. |
| **Retorno por colección y actualizaciones** | *Fisch* y *Fish It* figuraban entre los juegos que PlayTime seguía con más concurrencia típica en el arranque de diciembre. Es una muestra parcial, no un censo. [PlayTime](https://playtimestats.com/most-popular-roblox-games/2026-12) · [Roblox Creator Hub, retención](https://create.roblox.com/docs/production/analytics/retention) | Conservar desbloqueos cosméticos y anticipar la próxima rotación. Probar primero un evento con el tablero habitual. Medir si mejora el retorno sin perjudicar la lectura instantánea. |
| **Chat que forma parte del contenido** | TikTok Next 2026 plantea descubrimiento por comentarios, participación y humor reconocible. Su resumen anual ubica Roblox entre sus juegos destacados en EE. UU. Son señales de formato y mercado con alcances distintos. [TikTok Next](https://newsroom.tiktok.com/introducing-tiktok-next-2026-our-trend-forecast-for-marketers-for-the-year-ahead?lang=en) · [The Year on TikTok](https://newsroom.tiktok.com/the-year-on-tiktok-2026-the-moments-we-already-miss?lang=en) | Mostrar al chat actuando con un comando y al locutor retransmitiendo una reacción moderada. Alternar un clip abierto por el marcador y otro por el evento. Medir visitas al LIVE y primeras entradas, con un ancla comparable entre sesiones. |
| **Apoyo visible, causalidad simple** | La Partida LIVE oficial vincula apoyo a un equipo de coanfitriones. El programa de Interactive Games enumera efectos disparados por Regalos. Ninguna página acredita el acceso de esta cuenta. [Partida LIVE](https://support.tiktok.com/es/live-gifts-wallet/tiktok-live/live-match) · [Interactive Games](https://cp-game.tiktok.com/interactive-game-registration) | Vincular animación y bando con una equivalencia inicialmente visible. Medir comprensión, tasa de aportantes y rentabilidad. Probar una intervención con reglas más complejas solo si aumenta el valor del show y mantiene la integridad de la ronda. |

**Chequeo editorial por semana de piloto.** Filtrar Argentina en Creative Center y mirar ventanas de 7 y 30 días. Registrar fecha, región, ejemplos y por qué serían reconocibles en el directo. Elegir un gancho que funcione con el arte y el sonido propios. No asumir que un tema global o un audio viral sea popular en Argentina ni esté habilitado para uso comercial. [Creative Center, Argentina](https://ads.tiktok.com/creative/creativeCenter/trends?countryCode=AR&period=30) · [Metodología de tendencias](https://ads.tiktok.com/resources/help/article/how-to-use-trends?lang=es-419)

## Prompt de arranque para GPT-6.2 Astra

Abrí el repo privado `GermanLaste/capy-wars` como proyecto local en Codex. Para integrar el rediseño y revisar arquitectura usá **GPT-6.2 Astra con razonamiento muy alto** si está disponible en el selector. Para tareas acotadas con criterio claro, usá **GPT-6.2 Sol con razonamiento alto**. La selección se hace en el cliente antes de pegar el texto. [Guía oficial de selección](https://developers.openai.com/api/docs/guides/model-selection)

~~~text
Trabajá en CAPY WARS como diseñador de sistemas competitivos e ingeniero del repositorio. Tu objetivo es entregar el primer bloque jugable del rediseño, con una ronda original, clara en una pantalla vertical y lista para medir. Capibaras y Gansos compiten entre sí. Los jugadores de cada equipo dirigen sus votos, recursos y acciones a su propio equipo. La meta comercial del proyecto es mejorar el ingreso neto sostenible a partir de Regalos de TikTok LIVE. Usá español rioplatense en la interfaz y la comunicación del proyecto.

ARRANQUE Y PRIORIDADES

1. Leé AGENTS.md, docs/ESTADO.md y el índice de CAPY_WARS_MASTER.md. El maestro es la especificación. Revisá git status, rama, versión y cambios locales. Inspeccioná package.json, config/game.json y el flujo en src/game, src/contracts, src/server, src/admin y src/overlay según el mapa del maestro. Este repositorio local es el punto de partida aunque el enlace público a GitHub no cargue.
2. Reproducí la versión de base con las pruebas del repo. Ubicá los puntos que aún implementan la tregua del cocodrilo y el efecto cosmético sin pertenencia. Identificá qué resultado de la versión actual tiene cobertura y qué regla cambió de forma deliberada. Conservá los perfiles, la XP, los recursos y las rutas normales del operador.
3. Empezá por el bloque A del apartado 4. Entregá, en este orden, una ronda con presión limitada y exhibición, el cocodrilo disputado por facción y las órdenes de fruta con ventana de voto. Hacé cada paso verificable, desde el comando del simulador al cambio de estado y al feedback. Si el bloque A pasa y hay tiempo y alcance, seguí con el resumen de sesión del bloque B. Mantené la integración de Regalos reales y la Copa fuera de la primera entrega.

REGLAS Y EXPERIENCIA

4. Centralizá reloj, ventanas, votación, equipo, objetivos y resolución en el servidor. Usá semilla y reglas parametrizables. Aplicá la misma lógica a ambos bandos. Una identidad elige una facción por ronda y no la cambia hasta la siguiente. Las entradas tardías, duplicados y reinicios siguen los contratos del maestro. Las mejoras temporales de equipo se calculan desde la fruta entregada por ese mismo equipo.
5. Conservá la arena con forma de naranja, la cámara fija, la barra de pelea, los retratos y el locutor moderado. Mostrá dos medidores de salpicón y un único control puntuable. Un clip mudo de mitad de ronda debe poder explicar qué pasó, quién ganó la acción y qué comando sigue disponible. Usá identidad propia de CAPY WARS en texto, arte, sonidos y movimiento.
6. Si hay dos caminos de diseño, elegí el reversible con evidencia local más clara y registrá la decisión. Para investigar tendencias nuevas, usá fecha y mercado, contrastá fuente primaria y medición independiente, y convertí cada señal en una hipótesis con métrica. Priorizá arreglar la lectura de la partida y la revancha antes de añadir otro modo.

REGALOS, DATOS Y PILOTO

7. Cuando el alcance incluya el bloque B, normalizá regalos y rachas sintéticos. Atribuí por identidad estable y facción de origen. Duplicados, actualizaciones y finales tardíos conservan la liquidación y el bando original. Con identidad ambigua o equipo desconocido usá el caso sin bando. Documentá exactamente qué se pudo comprobar sobre LIVE, disponibilidad de regalos, autorización, formato y retiro. El permiso de un programa general no acredita acceso de esta cuenta.
8. Mantené el modo real bloqueado para las capacidades que no estén verificadas. No uses credenciales del dueño desde el repo ni habilites red, emisión, gasto o publicación externos sin autorización. El host debe poder usar el simulador, pausar el juego, moderar al locutor y desactivar efectos. Respetá los criterios del apartado 5 y diferenciá muestras sintéticas, eventos reales, acreditaciones y cobros.
9. En el modo de reconocimiento, la cantidad de regalos no altera una repetición del juego. El laboratorio táctico del apartado 5 tiene alcance propio y conserva el presupuesto de fruta, la prioridad de votos gratuitos y los topes por equipo. Si analizás esa variante, medila contra una Guardia gratis igual y contra un control sin Guardia. Los resultados de simulación no justifican por sí solos activar la variante real.

BALANCE, PRUEBAS Y ENTREGA

10. Probá un solo participante, sala vacía, 1/1, 3/0, 10 repartidos, 25/25, 35/15 y 50/0. Repetí con bandos espejados. Incluí caída, reaparición, saturación, empate en el mismo tick, votos tardíos, pausa y reconexión. Al evaluar el bloque B agregá racha abierta, cierre repetido, autores homónimos y reinicio. Anotá semilla, reloj, población, política de comandos, muestra, empates, resultado y limitaciones. Si no podés sostener un umbral, registrá la observación y reducí el cambio a una hipótesis comprobable.
11. Corré la prueba específica y después npm test, npm run build, npm run assets:check y npm run doctor. Para cambios visibles usá npm run test:visual o una alternativa reproducible en navegador y recorré panel y overlay. Si hardware, OBS o TikTok impiden una prueba real, dejá la prueba correspondiente como pendiente y completá las verificaciones locales independientes.
12. Entregá el incremento funcionando, una demo o captura si el cambio es visible, resultados con sus comandos y un resumen breve de decisiones. Actualizá docs/ESTADO.md reemplazando la nota anterior con el resultado verificado y el siguiente paso concreto. Indicá cualquier diferencia entre maestro, versión implementada y evidencia pendiente. Cuidá los cambios locales del usuario y no realices operaciones irreversibles con Git.
~~~

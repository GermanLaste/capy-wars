# Ensayo del bloque A · 7 de diciembre de 2026

Desde la raíz, `npm run balance` ejecuta la simulación local con reloj fijo de 20 Hz. Se usaron 200 semillas consecutivas (571–770), dos orientaciones por semilla y escenario. Cada par conserva alias, orden de ingreso, reloj y comandos. Se intercambian las facciones y se rotan 180° las posiciones. Cada escenario tiene 200 pares, no 400 semillas independientes. Las semillas pares juegan cocodrilo y las impares, lluvia.

El agente i se inscribe en el tick `(semilla × (i+1) × 17) % 180` de preparación. Vota en cada ventana con demora de 0–4 segundos y alterna las tres órdenes según su índice y la semilla. Intenta salpicar con demora de 0–7 segundos desde la activación. Los NPC capturan y combaten. La medida de saturación cuenta segundos con ambos bandos en el tope, antes de resolver el daño de ese segundo.

| Personas A/B | Victorias A | Victorias B | Empates | Margen medio A−B | Extremos en puntos | Segundos con ambos saturados |
|---|---:|---:|---:|---:|---|---:|
| 0/0 | 0 | 0 | 400 | 0 | 0 a 0 | 0 |
| 1/0 | 400 | 0 | 0 | 77,62 | 35 a 92 | 0 |
| 1/1 | 140 | 132 | 128 | −0,15 | −39 a 39 | 0 |
| 3/0 | 400 | 0 | 0 | 90,04 | 74 a 95 | 0 |
| 5/5 | 192 | 208 | 0 | 1,28 | −58 a 67 | 8 |
| 25/25 | 202 | 184 | 14 | 0,025 | −6 a 8 | 37.746 |
| 35/15 | 400 | 0 | 0 | 80,175 | 46 a 89 | 5.930 |
| 50/0 | 400 | 0 | 0 | 95 | 95 a 95 | 0 |

En los 1.600 pares coincidieron ganador, margen, fruta por lado y medidas de saturación al intercambiar colores. Hubo cero puntos con ambos saturados. En 35/15, A entregó 29.132 naranjas y B entregó 4.358. En 1/1, el 32 % de empates superó el objetivo exploratorio de menos de 20 %. La minoría en 35/15 quedó en 0 % frente a la meta del 20 %.

**Sensibilidad al tope.** En otros 400 replays de 35/15 por ajuste, con tope 4 la ventaja media bajó a 48,485 puntos. Con tope 8 subió a 89,285. En ambos ensayos la mayoría ganó las 400 rondas. El simulador usa el tope de seis.

## Selección de blancos en 35 contra 15

Corré `npm run balance -- --targets`. El control usa el primer rival elegible. La variante elige al rival vivo más cercano dentro del mismo alcance de 32 unidades de juego y desempata distancias equivalentes por ID. Ambos calculan los ataques antes de aplicar el daño simultáneo. Se usaron las semillas 571–770 en ambas orientaciones, con los mismos tiempos de ingreso, votos, salpicones y tope de seis. El control reprodujo el resultado anterior.

| Métrica | Primer rival | Rival más cercano |
|---|---:|---:|
| Victorias de la minoría sobre 400 rondas | 0 | 0 |
| Empates sobre 400 rondas | 0 | 0 |
| Margen medio a favor de la mayoría | 80,175 | 82,795 |
| Segundos con al menos una unidad de la minoría en el islote | 91,895 | 88,980 |
| Segundos con la minoría al tope de presión | 14,825 | 12,205 |
| Bajas medias de la mayoría | 32,225 | 32,920 |
| Bajas medias de la minoría | 89,335 | 98,840 |
| Naranjas entregadas por ronda por la minoría | 10,895 | 6,300 |

La variante achicó el margen de derrota en 100 rondas, lo amplió en 282 y lo igualó en 18. El margen medio aumentó 2,62 puntos, con aumentos tanto en lluvia (+2,71) como en cocodrilo (+2,53). Las bajas cuentan caídas de unidades participantes y excluyen NPC. Los segundos de presencia incluyen NPC y usan la foto del islote al puntuar. Las métricas coincidieron en los 200 pares espejados de cada política. Cada evento aportó 100 pares.

El simulador sigue usando el primer rival elegible. La proximidad por sí sola dejó a la minoría con más bajas y menos presión en estas políticas sintéticas. En 0.6.0 también se probó seleccionar al rival cercano con vida suficiente para recibir otro impacto tras el daño ya asignado en ese tick. La resolución siguió siendo simultánea.

| Política, 400 rondas por fila | Victorias de 15 | Margen medio a favor de 35 | Daño medio que excedió la vida tras escudo | Segundos medios con 15 en el tope de presión |
|---|---:|---:|---:|---:|
| Primer rival elegible | 0 | 80,175 | 533,646 | 14,825 |
| Más cercano | 0 | 82,795 | 436,491 | 12,205 |
| Más cercano con daño pendiente | 0 | 86,225 | 0,964 | 8,775 |

La tercera política redujo ataques redundantes y dejó al equipo pequeño menos tiempo en el tope. Los 200 pares coincidieron en cada política, incluidas bajas y presión. La selección de blanco queda como parámetro de replay y se conserva el control en la arena.

### Rotación del gajo

`npm run balance -- --slice` reproduce el tercer evento con las semillas 571–770 y rota el destino lateral junto a los bandos en el espejo. Hubo cero diferencias entre espejos en las ocho poblaciones (3.200 rondas). En 5/5 hubo 196 victorias de A, 202 de B y 2 empates. En 35/15 la minoría ganó 0/400 y el margen medio fue 79,66. En exhibición 0/0 hubo 354 empates, 18 victorias de A y 28 de B entre los NPC.

## Órdenes gratuitas

En 5/5 se compararon 200 pares por orden y ventana, en la orientación original. A votó la orden indicada en una sola ventana. El control se abstuvo en ambas. B conservó su política habitual. Los efectos se computan sobre todas las rondas asignadas, incluida una votación que termina sin stock o sin objetivo. El cambio en victorias usa el total de rondas como denominador.

| Orden | Margen en la primera ventana | Cambio de victorias en puntos porcentuales | Margen en la segunda ventana | Cambio de victorias en puntos porcentuales |
|---|---:|---:|---:|---:|
| Guardia | +0,160 | −0,5 | +3,005 | +6,0 |
| Atajo | 0,000 | 0,0 | +0,130 | +1,0 |
| Impulso | +0,300 | +0,5 | −0,095 | +1,5 |

Estas políticas quedaron dentro de los umbrales exploratorios de 5 puntos de margen y 8 puntos porcentuales de victoria en 5/5. Falta medir por marcador previo, otras poblaciones y decisiones de personas. El ensayo usa únicamente comandos sintéticos. La revancha, la legibilidad en OBS, el acceso de la cuenta y el ingreso neto requieren evidencia del piloto.

## Quién ganó en la demostración de la tribuna

En la revancha del 8 de diciembre había siete Capibaras y tres Gansos del escenario, y Mora ingresó en Capibaras. Su voto a Guardia se registró pero la pantalla mostró que faltaba fruta. Una votación necesita una orden en el depósito para cambiar la jugada.

Se ejecutaron 1.200 rondas con `node --import tsx scripts/balance-tribuna.ts`. Son 100 semillas (571–670), dos tamaños de plantilla, tres políticas de voto y dos orientaciones. Todos los escenarios empiezan con la ronda de lluvia, un NPC por bando e ingresos durante la preparación. Cada votante elige Guardia un segundo después de abrirse cada ventana. Los resultados siguientes corresponden a las 100 rondas con A en Capibaras.

| A/B | Votación | Gana A | Gana B | Empates | Guardias aplicadas A/B |
|---|---|---:|---:|---:|---:|
| 5/5 | Nadie | 48 | 51 | 1 | 0/0 |
| 5/5 | Solo A | 57 | 43 | 0 | 113/0 |
| 5/5 | Ambos | 46 | 54 | 0 | 113/106 |
| 8/3 | Nadie | 100 | 0 | 0 | 0/0 |
| 8/3 | Solo A | 100 | 0 | 0 | 196/0 |
| 8/3 | Ambos | 100 | 0 | 0 | 196/59 |

Los seis recuentos se repitieron a favor de los mismos grupos al intercambiar colores. En este ensayo aislado el 8/3 explica una ventaja mayor que el voto. Para la próxima prueba de audiencia, usar el escenario parejo y registrar cuántos espectadores vuelven a elegir al perdedor después del cierre.

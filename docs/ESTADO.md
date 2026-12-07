# Estado de trabajo

**7 de diciembre de 2026 · Simulador 0.6.0.** La arena local implementa el bloque B y el evento Gajo a la deriva de C. El chat, los Regalos, las rachas y los resultados de esta versión son sintéticos. El servidor es la autoridad del marcador y la XP. El host dispone de un panel en español, pausa, moderación de voz, control de efectos y ocultación de alias.

## Qué se puede jugar

- Lluvia, cocodrilo y gajo rotan en ese orden. El gajo avisa tres segundos antes de trasladar el único objetivo puntuable durante 12 segundos. Se puede volver a la rotación anterior mediante `sliceEnabled`.
- `!alentar` cuenta una ovación gratuita por identidad y por ronda. El cierre muestra durante seis segundos la fruta o el salpicón del equipo que perdió y acepta reservas para la revancha.
- Tormenta, ola, bandera y desfile tienen topes de 2, 3, 4 y 5 segundos. El experimento ola/bandera los fija en dos segundos. El registro concilia finales y parciales por identidad y racha. Un cierre que cruza rondas conserva el bando de origen. El JSON exporta resultados, votos, XP, diagnósticos y unidades por bando.
- En el ensayo se puede repetir cada escena desde semilla 571. [Guía del operador](GUIA_RAPIDA.md)

## Evidencia

En Edge se verificaron el voto que consumió fruta y activó Guardia, el 94–0 con una naranja del bando perdedor y el despliegue de Luna tras reservar en celebración. En la comparación pareada, la ola apareció durante el cocodrilo y la bandera tras resolverlo. Al segundo 184 las dos pasadas dieron 49–0, fruta 7–2 y Guardia para Gansos. El gajo conservó su estado al pausar y recargar, y al cerrarse el aro regresó al centro. El desfile terminó al cambiar de ronda. Un parcial se pudo retomar tras recargar el panel. La racha de tres más un cierre repetido y otro regalo de tres con efectos apagados dio seis unidades, un duplicado y una sola animación. [Exportación sintética](ejemplo-sesion-06.json)

Pasaron 47 pruebas de reglas, rachas, persistencia y privacidad, el build, la comprobación de 20 recursos, el diagnóstico y el recorrido visual. El recorrido y las capturas de esta PC quedan en `artifacts/visual/arena-06/`. El aviso de Vite sobre el tamaño del paquete de Phaser continúa. Se corrigieron personajes residuales al cambiar de escena, atribución y persistencia de rachas, presentación de efectos vencidos y retraso por reescritura del historial bajo carga.

La ráfaga local envió 1.000 eventos en diez segundos con 50 participantes. Se midieron 20 confirmaciones de aliento en el HUD. Antes de corregir la escritura, su p95 fue de 3.646 ms. En dos repeticiones corregidas se midieron 54 y 47 ms. En la última hubo 1.000 respuestas satisfactorias y 40 unidades de Regalos confirmadas. Reproducir con `node scripts/carga.mjs`. El ensayo de 45 minutos en Edge a 720 × 1280 cargó 50 participantes y dos NPC por ronda. Llegaron 27.000 instantáneas y la mayor separación fue de 281 ms. Las 2.693 ventanas medidas alcanzaron 30 FPS o más en el lienzo (media de 48). Se registraron cero errores de página. El proceso del servidor usó entre 76,09 y 91,55 MiB de memoria residente. Las muestras locales quedan en `artifacts/visual/arena-06/sesion-carga-45min.json`.

En 35/15 hubo 0/400 victorias de la minoría con cada una de tres políticas de blanco. La asignación que evita daño redundante aumentó el margen medio de 80,175 a 86,225. Sigue el primer rival elegible en la arena. El gajo produjo 0 diferencias entre espejos en 1.600 pares. [Informe de balance](BALANCE.md)

## Próximo paso

Probar clips mudos con cinco personas y la interfaz social superpuesta. Registrar cuántas identifican al líder, el ingreso gratuito y el efecto del apoyo. Para aceptar C completo falta OBS en el equipo objetivo durante dos horas con 50 participantes. Para D falta confirmar el acceso de la cuenta y ejecutar el piloto internacional de seis sesiones. Anotar retorno, revancha, aportantes por 100 espectadores cuando haya denominador y cobro neto por hora trabajada. [Diseño del piloto](PILOTO_LIVE.md) · [Planilla](PILOTO_LIVE.xlsx)

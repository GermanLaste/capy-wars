# Recursos de la primera ronda

El manifiesto en `assets/manifest.json` contiene las dimensiones e ID del estanque, seis personajes, dos retratos originales y una naranja. El generador `scripts/assets.mjs` dibuja el mapa y los personajes con una semilla fija y llama a `scripts/portraits.mjs` para las ilustraciones de la interfaz. Desde la raíz, usá `npm run assets:build` y `npm run assets:check`. Las salidas reproducibles viven en `assets/generated/`.

Las tres órdenes tienen insignias originales de 96 × 96. Guardia usa un broquel de gajos, Atajo una huella doble e Impulso una cresta de agua. El panel y las unidades afectadas comparten las mismas imágenes. El gajo usa la naranja existente y la tribuna muestra los retratos del bando. Los ocho festejos se dibujan sobre el mapa desde `src/overlay/regalos-mapa.ts`. El piloto comparativo conserva sus WebM en `docs/piloto-live/`.

Los jefes tienen sprites locales. El cocodrilo usa el PNG de 512 × 512 y el tiburón, la medusa y la ballena usan PNG de 144 × 112 generados desde la misma cuadrícula de píxeles de las unidades. La geometría del aviso se toma de la instantánea del servidor. El manifiesto verifica 23 recursos.

La música arcade y el impacto por baja están en `assets/arcade/`. Los MP3 de Radio Terma y su guion están en `assets/radio/`. El chat utiliza Silkscreen, incluida en `assets/fonts/`. Los nombres, retratos y colores de cada bando se configuran en `config/tema.json`. [Procedencia y regeneración](LICENSES.md)

# Recursos de la primera ronda

El manifiesto en `assets/manifest.json` contiene las dimensiones e ID del estanque, seis personajes, dos retratos originales y una naranja. El generador `scripts/assets.mjs` dibuja el mapa y los personajes con una semilla fija y llama a `scripts/portraits.mjs` para las ilustraciones de la interfaz. Desde la raíz, usá `npm run assets:build` y `npm run assets:check`. Las salidas reproducibles viven en `assets/generated/`.

Las tres órdenes tienen insignias originales de 96 × 96. Guardia usa un broquel de gajos, Atajo una huella doble e Impulso una cresta de agua. El panel y las unidades afectadas comparten las mismas imágenes. En 0.6.0, el gajo usa la naranja existente y la tribuna usa los retratos del bando. Ola y bandera reutilizan los WebM transparentes de `docs/piloto-live/` en el lateral. Con movimiento reducido se muestra el escudo y la señal estática.

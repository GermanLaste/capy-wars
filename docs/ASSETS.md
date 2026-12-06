# Recursos de la primera ronda

El manifiesto en `assets/manifest.json` contiene las dimensiones e ID del estanque, seis personajes, dos retratos originales y una naranja. El generador `scripts/assets.mjs` dibuja el mapa y los personajes con una semilla fija y llama a `scripts/portraits.mjs` para las ilustraciones de la interfaz. Desde la raíz, usá `npm run assets:build` y `npm run assets:check`. Las salidas reproducibles viven en `assets/generated/`.

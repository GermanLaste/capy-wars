# Recursos de la primera ronda

El manifiesto en `assets/manifest.json` contiene las dimensiones e ID del estanque y seis personajes. El generador `scripts/assets.mjs` dibuja pixel art original con una semilla fija, genera PNG y conserva transparencia en los sprites. Desde la raíz, usá `npm run assets:build` y `npm run assets:check`. Los originales editables son las rutinas del generador. Las salidas reproducibles viven en `assets/generated/`.

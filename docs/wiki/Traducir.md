# Traducir

Todo el texto del sistema está en [`lang/es.json`](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/blob/main/lang/es.json) y pasa por el sistema de idiomas de Foundry.

1. Copia `lang/es.json` como `lang/xx.json`, con el código de tu idioma (`en`, `fr`, `de`…).
2. Traduce los textos. No toques las claves ni lo que va entre llaves, como `{nombre}`: es lo que el sistema rellena.
3. Añade el idioma a `languages` en `system.json`.
4. Mándalo como *pull request* o adjúntalo en una [incidencia](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/issues).

- Las claves `hitos.Datos` son las tablas y listas de reglas; `hitos.UI`, el resto de la interfaz.
- Las formas con `.one` y `.other` son el singular y el plural.
- La ventana de soporte se traduce con el bloque `"elfonochasis-soporte"`, con las claves de `TEXTOS` en `module/soporte.mjs`.
- Los compendios se traducen aparte, con el módulo Babele.

Mientras no haya traducción, cualquier otro idioma muestra el texto en español.

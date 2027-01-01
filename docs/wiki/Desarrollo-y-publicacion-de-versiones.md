# Desarrollo y publicación de versiones

Estructura del proyecto:

```
module/       código (modelos de datos, documentos, hojas, dados, socket, aplicaciones, integraciones)
templates/    plantillas Handlebars de hojas, chat y aplicaciones
css/          estilos y temas de cada juego
lang/         traducciones de la interfaz y lang/compendium/<idioma> para los compendios
packs-src/    fuentes JSON de los compendios
packs/        compendios compilados (LevelDB)
assets/       iconos, temas, fuentes y siluetas de token
tools/        compilación de compendios y herramientas de traducción
docs/img/     capturas de este documento
```

**Compendios:** edita los JSON de `packs-src/` y compílalos con

```
npm install
npm run packs
```

**Traducción de compendios:** añade las frases nuevas a `tools/i18n/es-en.json` y regenera con
`python3 tools/i18n/i18n_build.py packs-src tools/i18n/es-en.json lang/compendium/en`.

**Publicación automática.** Cada commit en la rama `main` publica una versión (acción *Publicar versión*):

1. Si la versión de `system.json` aún no está publicada, se usa tal cual; si ya lo está, se sube el último número (2.1.0 → 2.1.1). Para un salto mayor, cambia la versión en `system.json` en ese commit.
2. Se compilan los compendios, se crean la etiqueta `vX.Y.Z` y la release con `system.json` y `hitos.zip`.
3. El bot guarda el `system.json` actualizado en `main` (ese commit no genera otra versión).

Para que un commit no publique versión, añade `[skip release]` al mensaje. También se puede lanzar a mano desde *Actions* indicando una versión. La acción *Comprobar* revisa la sintaxis de los módulos, los JSON y la compilación de los compendios en cada cambio.

Las capturas de `docs/img` se generan sin Foundry, con las plantillas reales y los datos de los compendios: `npm install --no-save handlebars jsdom playwright` y `node tools/capturas/capturar.mjs` (Chrome o Chromium; ruta en `CHROME` si no se encuentra). Qué se captura está en `tools/capturas/capturas.config.mjs`. Después, `python3 tools/capturas/galeria.py` junta la galería de los ocho juegos.

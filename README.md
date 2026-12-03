![screen1]
# Sistema Hitos para Foundry VTT (v14)

Implementación del sistema Hitos de la editorial Nosolorol para Foundry VTT. Desde la versión 2 un solo sistema sirve para todos los juegos que usan Hitos: el director elige el juego del mundo y las hojas, las reglas derivadas, los contadores, el aspecto visual y los compendios se adaptan a él.

## Instalación

Usa la dirección del manifiesto en la pantalla de instalación de sistemas de Foundry VTT:

```
https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/releases/latest/download/system.json
```

Apunta siempre a la última versión publicada, así que Foundry avisará de cada actualización. Requiere Foundry VTT v13 o superior (pensado para la v14).

## Juegos incluidos

Al crear un mundo nuevo aparece el **selector de juego**. También se abre desde *Ajustes → Juego de Hitos* o con el botón de la pestaña de ajustes.

| Juego | Qué cambia |
|---|---|
| Hitos: Guía Genérica | Siete habilidades básicas, salud mental opcional, implantes y mutaciones, razas, superpoderes, psiónica y magia como poderes. |
| Cultos Innombrables | Entereza, Estabilidad mental y Degeneración; Ocultismo y habilidades arcanas; desprevenido −3. |
| Las Corrientes del Tiempo | Tempodinámica. |
| 2084 | Puntos de ciudadanía. |
| Postapocalyptica: Mundo roto | Conocimiento y Gremio, salud mental, Murmullo, implantes y dones de los Despertados. |
| Trauma Unit | Ciberimplantes, Humanidad y Transhumanismo con aviso de ciberneurosis. |
| Unrealms | Razas irreales, habilidad arcana, glifos y puntos de cobertura. |
| Taura | Naturalezas (Disciplina, Ímpetu, Cautela), talentos, cinco hitos, Salud/Fatiga/Posición/Cordura por niveles, PA de armadura, BD física, a distancia y sobrenatural. |

Cada juego tiene su propio tema (colores, tipografía y emblema) en las hojas, los diálogos y las tarjetas del chat.

## Funcionalidades

- Hojas de personaje, PNJ, vehículo y organización hechas con ApplicationV2 y modelos de datos (sin `template.json`).
- Tiradas de 3d10 con el dado central, críticos y pifias (opción de críticos realistas), modificadores por heridas y estado mental.
- Ataques contra la Defensa del objetivo marcado, daño con las letras de Hitos (`m`, `C`, `M`, `mM`, `CM`, `mCM+1d`…), bonificación al daño automática y multiplicador por doble o triple 10.
- **Activar aspectos** desde la tarjeta del chat: repetir dados a favor (dado M o suma de iguales) o en contra (dado m, dobles en negativo), gastando un punto dramático.
- **Aplicar daño** desde el chat a los tokens seleccionados: resta la RD y avisa del daño masivo; en Taura calcula heridas y Fatiga.
- Casillas de Resistencia y Estabilidad mental con daño consolidado (Mayús + clic).
- Aspectos agotables con clic derecho (hitos, rasgos, habilidades, complicación).
- Habilidades extra ilimitadas con categoría, además de las cuatro adicionales personalizables.
- PNJ con puntuaciones derivadas a mano para respetar los perfiles del libro.
- Barras de token invertidas para Resistencia y Estabilidad mental (muestran lo que queda).
- Los datos de mundos de la versión 1.x se cargan sin pérdida.

### Novedades de la 2.1

- **Diálogo de tirada** con dificultades por nombre (Fácil 10 … Casi imposible 35), aspecto previo, modificador y visibilidad. *Mayús + clic* tira sin diálogo; *Alt + clic* tira con un aspecto a favor.
- **Tarjetas** con éxito/fracaso y margen, críticos y pifias animados, varios objetivos con botón de daño por objetivo y **tiradas enfrentadas**.
- **Daño por socket**: los jugadores pueden aplicar daño a PNJ; lo ejecuta el director conectado. Prueba de Aguante a 12 por daño masivo.
- **Drama**: contador junto a cada jugador, *forzar aspecto* (el jugador acepta +1 o rechaza −1), *Descanso* y *Nueva sesión*.
- **Visual**: barras de token coloreadas con marcas de umbral, estados automáticos (herido, incapacitado, moribundo, alterado…), modo bloque para PNJ, siluetas de token y anillos con los colores del juego, pantalla de bienvenida y pausa temática.
- **Calidad de vida**: macros arrastrando armas o poderes, razas que sustituyen a la anterior, **buscador de compendios** con filtros, enlaces `@Tirada[ref+combate|15]`, `@Terror[miedo]` y `@Hitos[Nombre]`, **importador de PNJ** desde texto y compendio de macros.
- **Por juego**: exposición al terror (Cultos), tretas de esgrima con control de Maestría y Toxicidad (Taura), rituales de varios éxitos (Mundo roto), medidor de Transhumanismo (Trauma Unit), gasto de cobertura y alertas de la AIT (Unrealms).
- **Efectos activos** en implantes, razas y pociones; aspectos temporales; secuaces con iniciativa compartida; vehículos con Integridad y daño reducido.
- **Compendios en inglés**: ajuste *Idioma de los compendios*.
- **Integraciones**: Dice So Nice!, Token Action HUD Core, Drag Ruler e Item Piles.

## Compendios

28 compendios organizados por juego en la carpeta *Sistema Hitos*: equipo, implantes, razas, magia, tomos, glifos, alquimia, tretas de esgrima, macros y más de 260 PNJ y criaturas. Las descripciones son resúmenes de reglas redactados para el sistema, con los nombres originales, e indican libro y página. Hay además un diario con la guía del sistema.

Los textos están en español; la traducción al inglés vive en `lang/compendium/en/` y se aplica al vuelo según el ajuste *Idioma de los compendios*. Para regenerarla tras cambiar `packs-src/`, añade las frases nuevas a `tools/i18n/es-en.json` y ejecuta `python3 tools/i18n/i18n_build.py packs-src tools/i18n/es-en.json lang/compendium/en`.

Para editar los compendios modifica los JSON de `packs-src/` y compílalos con:

```
npm install
npm run packs
```

## Publicar una versión

Cada commit en la rama `main` publica una versión nueva automáticamente (acción **Publicar versión**):

1. Si la versión de `system.json` aún no está publicada, se usa tal cual; si ya lo está, se sube el último número (2.1.0 → 2.1.1). Para un salto mayor, cambia tú la versión en `system.json` (por ejemplo a 2.2.0) en ese commit.
2. Se compilan los compendios, se crea la etiqueta `vX.Y.Z` y una release con `system.json` y `hitos.zip`.
3. El bot guarda el `system.json` actualizado en `main` (ese commit no genera otra versión).

Foundry detecta la actualización porque el manifest apunta a la última release. Para que un commit no publique versión, añade `[skip release]` al mensaje. También puedes lanzar la acción a mano desde la pestaña *Actions* indicando una versión.

La acción **Comprobar** revisa la sintaxis de los módulos, los JSON y la compilación de los compendios en cada cambio.

## Idiomas disponibles
- Castellano.
- Inglés.
- Catalán. Gracias a [pixatintes](https://github.com/pixatintes).
- Francés. Gracias a [tissema](https://github.com/tissema).

## Créditos y licencias
- Sistema Hitos de Manuel J. Sueiro, Jokin García y Pedro J. Ramos, publicado por Nosolorol como Open Content bajo la OGL. Los nombres de los juegos, sus ambientaciones y logotipos son propiedad de sus autores y de Nosolorol Ediciones.
- Fuentes incluidas: Oswald, IM Fell English, Black Ops One, Orbitron, Cinzel, Almendra y Playfair Display (SIL OFL 1.1) y Special Elite (Apache 2.0). Ver `assets/fonts`.
- Consolidación de daño y listas de habilidades por ambientación de la versión 1: [statukuo](https://github.com/statukuo).

## Información de interés
Canal del sistema en el servidor de Foundry en español de Discord: [Invitación al servidor](https://discord.com/invite/BpAn2DE3cq)

Página del sistema en Foundry Hub: [Foundry Hub. Hitos](foundryvtt-hub.com/package/hitos/)

[screen1]: https://i.imgur.com/UwJcIEn.jpg "Portada de la Guía Genérica"

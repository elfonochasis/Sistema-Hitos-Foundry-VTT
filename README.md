![screen1]
# Sistema Hitos para Foundry VTT (v14)

Implementación del sistema Hitos de la editorial Nosolorol para Foundry VTT. Desde la versión 2 un solo sistema sirve para todos los juegos que usan Hitos: el director elige el juego del mundo y las hojas, las reglas derivadas, los contadores, el aspecto visual y los compendios se adaptan a él.

## Instalación

Usa la dirección del [manifiesto](https://raw.githubusercontent.com/elfonochasis/Sistema-Hitos-Foundry-VTT/main/system.json) en la pantalla de instalación de sistemas de Foundry VTT. Requiere Foundry VTT v13 o superior (pensado para la v14).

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

## Compendios

26 compendios organizados por juego en la carpeta *Sistema Hitos*: equipo, implantes, razas, magia, tomos, glifos, alquimia y más de 260 PNJ y criaturas. Los compendios contienen datos de juego (puntuaciones, nombres de rasgos y habilidades, ataques); las descripciones remiten al libro y la página correspondientes, así que necesitarás tus manuales para los textos completos. Hay además un diario con la guía del sistema.

Para editar los compendios modifica los JSON de `packs-src/` y compílalos con:

```
npm install
npm run packs
```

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

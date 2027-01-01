# Enlaces en diarios y macros

En cualquier texto enriquecido (diarios, descripciones, chat):

| Enlace | Resultado |
|---|---|
| `@Tirada[ref+combate\|15]{Esquivar}` | Botón que tira Reflejos + Combate a dificultad 15 con el personaje seleccionado. |
| `@Terror[miedo]` | Botón de exposición al terror para el personaje seleccionado. |
| `@Hitos[Necronomicón (Al Azif, original árabe)]` | Enlace al objeto o PNJ de los compendios con ese nombre. |

**Barra de macros:** arrastra un arma o un poder para crear una macro que lo tira con el token seleccionado.

**Compendio de macros:** buscador, nueva sesión, importar PNJ, exposición al terror, tirada rápida, forzar aspecto, descanso del grupo y ayuda.

**API** para tus propias macros:

```js
game.hitos.roll({ attribute: "ref", skill: "percepcion", difficulty: 15 }); // tirada rápida
game.hitos.Dice.promptTerror(actor, "panico");                            // exposición al terror
game.hitos.Drama.forceAspect(actor);                                       // forzar aspecto
game.hitos.newSession();                                                   // nueva sesión
game.hitos.openBrowser();  game.hitos.openImporter();  game.hitos.showWelcome({ force: true });
```

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

![Portada de la Guía Genérica][screen1]

# Sistema Hitos para Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *Hitos* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/Sistema-Hitos-Foundry-VTT?label=versi%C3%B3n)](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/Sistema-Hitos-Foundry-VTT/total?label=descargas)](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/releases)

Implementación del **sistema Hitos** de la editorial Nosolorol para Foundry VTT. Un único sistema sirve para todos los juegos que usan Hitos: el director elige el juego del mundo y las hojas, las reglas derivadas, los contadores, el aspecto visual y los compendios se adaptan a él.

![Las ocho ambientaciones con su propio tema](docs/img/gallery.webp)

> Las capturas de este documento muestran las plantillas y estilos reales del sistema renderizados fuera de Foundry; dentro del programa se verán con el marco de ventanas de Foundry.

## Índice

1. [Instalación](#instalación)
2. [Primeros pasos](#primeros-pasos)
3. [Juegos incluidos](#juegos-incluidos)
4. [La hoja de personaje](#la-hoja-de-personaje)
5. [Tiradas](#tiradas)
6. [Daño y salud](#daño-y-salud)
7. [Drama, aspectos y sesiones](#drama-aspectos-y-sesiones)
8. [Tokens, estados y combate](#tokens-estados-y-combate)
9. [Reglas específicas de cada juego](#reglas-específicas-de-cada-juego)
10. [Efectos activos](#efectos-activos)
11. [Compendios](#compendios)
12. [PNJ: modo bloque e importador](#pnj-modo-bloque-e-importador)
13. [Enlaces en diarios y macros](#enlaces-en-diarios-y-macros)
14. [Ajustes del sistema](#ajustes-del-sistema)
15. [Módulos compatibles](#módulos-compatibles)
16. [Idiomas](#idiomas)
17. [Soporte y otros sistemas](#soporte-y-otros-sistemas)
18. [Desarrollo y publicación de versiones](#desarrollo-y-publicación-de-versiones)
19. [Créditos y licencias](#créditos-y-licencias)

---

## Instalación

En Foundry VTT, en **Sistemas de juego → Instalar sistema**, pega esta dirección de manifiesto:

```
https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/releases/latest/download/system.json
```

El manifiesto apunta siempre a la última versión publicada, así que Foundry avisará de cada actualización desde la pantalla de configuración. También puedes descargar `hitos.zip` desde la [página de versiones](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/releases) y descomprimirlo en `Data/systems/hitos`.

- **Requisitos:** Foundry VTT v13 o superior (pensado para la v14).
- **Actualizar desde la 1.x:** los mundos antiguos se migran automáticamente al abrirlos (los datos se conservan). Haz una copia de seguridad antes, como con cualquier actualización importante.

La [wiki](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## Primeros pasos

1. **Crea un mundo** con el sistema Hitos y entra como director.
2. Se abre el **selector de juego**: elige la ambientación de tu campaña. Puedes cambiarla después en *Ajustes → Juego de Hitos* o con el botón de la pestaña de ajustes; el mundo se recarga y los personajes conservan sus datos.
3. Aparece la **pantalla de bienvenida** con consejos rápidos (se puede volver a abrir con el botón *Ayuda de Hitos* de la pestaña de ajustes).
4. Abre la carpeta **Sistema Hitos** del directorio de compendios: el diario *Guía del sistema Hitos* resume el funcionamiento y los compendios del juego elegido tienen equipo, poderes y PNJ listos para arrastrar.
5. Crea los personajes, asigna a cada jugador el suyo (*Configuración de usuario → Personaje*) para que su Drama aparezca en la lista de jugadores.

![Selector de juego](docs/img/selector.webp)

<details>
<summary>Pantalla de bienvenida</summary>

![Pantalla de bienvenida](docs/img/welcome.webp)

</details>

## Juegos incluidos

| Juego | Qué cambia |
|---|---|
| **Hitos: Guía Genérica** | Siete habilidades básicas, salud mental opcional, implantes y mutaciones, razas de fantasía y ciencia ficción, magia, brujería, psiónica y superpoderes como poderes. |
| **Cultos Innombrables** | Entereza, Estabilidad mental y Degeneración; Ocultismo y habilidades arcanas; poderes superiores y tomos; exposición al terror; desprevenido −3. |
| **Las Corrientes del Tiempo** | Habilidad de Tempodinámica. |
| **2084** | Puntos de ciudadanía. |
| **Postapocalyptica: Mundo roto** | Conocimiento y Gremio en lugar de Cultura y Profesión, salud mental, Murmullo, implantes con beneficios y complicaciones y dones de los Despertados (tecnochamanismo, sacerdocio y sanación). |
| **Trauma Unit** | Ciberimplantes, Humanidad y Transhumanismo con medidor y aviso de ciberneurosis. |
| **Unrealms** | Razas irreales con rasgos y taras, habilidad arcana, glifos y puntos de cobertura con alertas de la AIT. |
| **Taura** | Sin lista de habilidades: naturalezas (Disciplina, Ímpetu, Cautela), talentos, cinco hitos, Salud/Fatiga/Posición/Cordura por niveles, PA de armadura, tretas de esgrima y alquimia con Toxicidad. |

Cada juego tiene su propio **tema**: colores, tipografías, emblema de fondo, dados de Dice So Nice!, anillos de token, tarjetas de chat y pantalla de pausa.

## La hoja de personaje

La hoja tiene cinco pestañas:

| Pestaña | Contenido |
|---|---|
| **Personaje** | Hitos (cinco en Taura), complicación, campos adicionales, aspectos temporales, características con su rasgo y habilidades con su aspecto. En Taura, naturalezas y talentos. |
| **Salud y combate** | Resistencia y Estabilidad mental por casillas (con daño consolidado), Aguante, Entereza, Defensa normal y desprevenido, Iniciativa, bonificaciones al daño, RD y estado. En Taura, contadores de Salud, Fatiga, Posición y Cordura y la Toxicidad. |
| **Poderes** | Magia, habilidades arcanas, glifos, dones, tretas… agrupados por categoría (el nombre de la pestaña cambia según el juego). |
| **Equipo** | Dinero, armas, protecciones, objetos, implantes, razas y la lista de **efectos activos**. |
| **Historia** | Biografía, descripción, notas y, en los PNJ, capacidades especiales. |

![Hoja de Cultos Innombrables](docs/img/sheet-cultos.webp)

Detalles útiles:

- **Clic** en el nombre de una característica, habilidad, arma o poder para tirar.
- **Clic derecho** en un hito, rasgo, habilidad o complicación para tacharlo como **usado**.
- **Mayús + clic** en una casilla de Resistencia la marca como daño consolidado.
- **Habilidades extra** ilimitadas con su categoría, además de las adicionales personalizables.
- En la barra de título: **Descanso** (recupera los aspectos usados), **Evolución** y, en el motor clásico, **Asistente** de creación; para el director, **Forzar aspecto** en personajes y **Modo bloque** y **Exposición al terror** en PNJ.
- **Munición y cargas:** cualquier objeto puede tener *usos* (actual / máximo). Cada ataque o poder gasta uno, la lista lo muestra y el botón de recarga los repone. Sin máximo no se cuentan.
- **Mostrar en el chat:** al hacer clic en un objeto que no se tira (o con el botón de la cabecera de su hoja) se publica su tarjeta con imagen, resumen y descripción.
- Las **habilidades extra** se pueden marcar como **magia**, **brujería** o **psíquicas**, con su icono.
- Al soltar una **raza** o un **linaje** sobre la hoja se sustituye el anterior y se anota en la cabecera.

<details>
<summary>Más capturas: combate en Cultos y Taura, equipo con efectos</summary>

![Salud y combate en Cultos Innombrables](docs/img/combat-cultos.webp)
![Salud y combate en Taura](docs/img/combat-taura.webp)
![Equipo con implantes y efectos activos](docs/img/items-core.webp)

</details>

Otros tipos de actor: **PNJ** (con opción de puntuaciones derivadas a mano para respetar los perfiles del libro y marca de secuaz), **vehículo** (Estructura, Tamaño, Maniobrabilidad y Tecnología, blindaje, Integridad, piloto y armas montadas) y **organización** (puntos de creación, motivación y miembros).

### Asistente de creación y evolución

El **asistente** (motor clásico) pide el nivel de poder de la campaña (Titanes, Héroes, Protagonistas, Gente corriente o uno personalizado para razas con tabla propia) y muestra cuántos puntos de característica y de habilidad quedan, los máximos y los avisos (características a 0, demasiadas o muy pocas habilidades). Al aplicar fija también el Drama.

**Evolución** registra los *cambios* (mover puntos o cambiar un aspecto) y las *mejoras* (añadir puntos a cambio de un punto de Drama máximo, que se descuenta solo). El historial queda en el personaje y cada paso se anuncia en el chat.

## Tiradas

Hitos tira **3d10** y usa el **dado central (C)** más la característica y la habilidad (o la naturaleza en Taura).

### Diálogo de tirada

![Diálogo de tirada normal y de ataque con tretas](docs/img/dialog.webp)

- **Dificultad por su nombre:** Fácil 10, Media 15, Difícil 20, Muy difícil 25, Extremadamente difícil 30 y Casi imposible 35, o un número exacto.
- **Modificador** libre y penalizadores por heridas o estado mental (se pueden desactivar).
- **Aspecto antes de tirar:** a favor (se usa el dado M o la suma de los dados iguales) o en contra (dado m; los repetidos cuentan en negativo), gastando un punto dramático.
- **Visibilidad** de la tirada (pública, privada del director, a ciegas o personal).
- En ataques: **objetivo desprevenido** y, en Taura, la lista de **tretas**.

**Atajos:** `Mayús + clic` tira sin diálogo con las opciones por defecto; `Alt + clic` tira sin diálogo activando un aspecto a favor.

### Tarjeta del chat

![Tarjetas de tirada con los temas de varios juegos](docs/img/chat.webp)

- Los tres dados ordenados con el que cuenta resaltado; críticos (doble o triple 10) y pifias (doble o triple 1) destacados y animados.
- **Resultado contra la dificultad**, éxito o fracaso y **margen**.
- **Desglose** desplegable de todos los modificadores.
- **Objetivos:** si marcas tokens con la tecla `T` antes de atacar, la tarjeta compara con la Defensa de cada uno (normal o desprevenida) e indica si impacta, con un botón de daño por objetivo. Contra vehículos muestra también el daño reducido.
- **Activar aspecto** después de tirar: eliges qué dados conservar y se repiten los demás.
- **Tirada enfrentada** (<kbd>⇄</kbd>): cualquier jugador responde con su personaje y la tarjeta dice quién gana.
- **Aplicar daño**, la mitad o ignorando la armadura.

### Letras de daño

| Notación | Significado |
|---|---|
| `m`, `C`, `M` | Dado menor, central o mayor de la tirada de ataque. |
| `mM`, `CM`, `mCM` | Suma de esos dados (`m+M` también vale). |
| `+1d`, `+2d` | Dados de daño adicionales. |
| `+2` | Bonificación fija. |

La **bonificación al daño** del atacante se suma sola y los **críticos** multiplican el daño (×2 con doble 10, ×3 con triple 10). Con la opción *Críticos y pifias realistas* solo cuenta el triple.

## Daño y salud

- **Aplicar daño** desde la tarjeta afecta a los tokens seleccionados o, si no hay ninguno, a los objetivos alcanzados. Resta la RD (o la PA en Taura).
- Si el actor no es tuyo (un jugador hiriendo a un PNJ), lo aplica automáticamente el **director conectado**.
- La tarjeta de daño se susurra al director y a los propietarios de los actores afectados.
- **Daño masivo:** si el daño iguala o supera el Aguante, la tarjeta ofrece la **prueba de Aguante a 12**; si falla, se pierde toda la Resistencia restante.
- **Moribundo:** al empezar el turno de un personaje moribundo, el director y el jugador reciben el botón de la **prueba de Aguante a 15**. Si falla, muere; con un crítico se estabiliza y deja de tirar hasta que vuelva a recibir daño.
- La **iniciativa** del combate incluye las penalizaciones por heridas.
- **Estados:** Sano, Herido (−2), Incapacitado (−5) y Moribundo según los múltiplos de Aguante; igual con la Estabilidad mental (Alterado, Trastornado, Enloquecido) y la Entereza.
- **Taura:** cada vez que el daño supera el Aguante (con la PA) es una herida en Salud; si no lo supera, un nivel de Fatiga. Las armaduras protegen la mitad contra los tipos de daño que no cubren.

## Drama, aspectos y sesiones

- **Contador de Drama** en la cabecera de la hoja (±, valor máximo y recuperar).
- La **lista de jugadores** muestra el Drama del personaje de cada usuario.
- **Forzar aspecto** (director, barra de la hoja o macro): elige un aspecto del personaje y la situación; el jugador recibe la propuesta y decide **aceptar (+1 Drama)** o **rechazar (−1 Drama)**. El resultado queda en el chat.
- **Descanso** (barra de la hoja): recupera los aspectos tachados.
- **Nueva sesión** (directorio de actores): todos los personajes recuperan su Drama máximo y sus aspectos.
- **Aspectos temporales** en la pestaña *Personaje*: los añaden los rituales completados («Exhausto») o los anotas tú al usar tretas, pociones, etc.

## Tokens, estados y combate

![Tokens con anillos del juego, barras por estado y marcas de umbral](docs/img/tokens.webp)

- Las barras de **Resistencia** y **Estabilidad mental** se dibujan invertidas (muestran lo que queda), **coloreadas** por estado y con **marcas** en los umbrales de herido e incapacitado.
- **Estados automáticos** en el token: herido, incapacitado, moribundo, alterado, trastornado, enloquecido, intoxicado y, en vehículos, dañado, deteriorado y siniestro total.
- **Anillos dinámicos** con los colores del juego para los actores nuevos y **siluetas** de [game-icons.net](https://game-icons.net/) por tipo (humano, criatura, bestia, horror, animal, robot, tecnología, vehículo) en los PNJ de los compendios.
- **Iniciativa:** dado central de 3d10 + Iniciativa + penalizadores. Los empates se resuelven por Reflejos y luego a favor de los jugadores.
- **Secuaces:** los PNJ marcados como secuaces de un mismo actor tiran una sola vez y comparten la iniciativa.

## Reglas específicas de cada juego

### Cultos Innombrables

**Exposición al terror.** Con el botón de calavera de un PNJ (o `@Terror[nivel]` en un diario) se publica una tarjeta; cada jugador pulsa *Resistir* y su personaje tira **Entereza** (dado C + Entereza) contra la dificultad:

| Nivel | Dificultad | Pérdida si supera / si falla |
|---|---|---|
| Desasosiego | 10 | 0 / 1 |
| Estupor | 15 | 1 / m |
| Miedo | 15 | m / M |
| Pánico | 20 | C / CM |
| Horror | 25 | M / mCM |

La pérdida se aplica sola a la Estabilidad mental. Si iguala o supera la Entereza, se tira **Entereza a 12** para encajar la experiencia; si falla, se pierde toda la Estabilidad restante.

Las habilidades arcanas indican sus usos menor, intermedio y mayor (dificultad 10/15/20 y pérdida m/C/M) y los **tomos** enlazan las habilidades y poderes que contienen.

La pérdida se reduce en la **Degeneración** del personaje.

### Taura

- **Tretas de esgrima:** el diálogo de ataque muestra las tretas que tenga el personaje (compendio *Taura · Tretas de esgrima*). Comprueba que la suma de **Maestría** no supere la mitad de los Reflejos, cobra el punto dramático de las de Maestría 4-5, ajusta los niveles de daño y la tarjeta muestra los **beneficios** si impacta o los **perjuicios** si falla.
- **Efectos automáticos de las tretas:** si el ataque acierta, los aspectos que genera la treta («Espadas trabadas», «Desequilibrado»…) pasan a los rivales marcados como objetivo y la Fatiga que causa se les resta; los perjuicios («Expuesto», 1 punto de Fatiga…) se aplican al atacante. Lo que depende del director (derribos, desarmes) queda como nota.
- **Escuelas** (Destreza verdadera, Esgrima común, Espadín, Mano y media, Sable) con su ventaja.
- **Pociones:** botón **Consumir** que suma la **Toxicidad**, resta una dosis y aplica sus efectos temporales. Si la Toxicidad supera el Aguante sin armadura, el personaje queda **intoxicado**. El **descanso** elimina la Toxicidad y recupera la Fatiga.

### Postapocalyptica: Mundo roto

Los rituales tecnochamánicos que exigen **varios éxitos** llevan la cuenta en el propio objeto (2/3 ✓). Al completarse se avisa en el chat y el personaje recibe el aspecto temporal **«Exhausto»**. El **fuerce** (uso menor) cuesta un punto dramático, no se tira y deja el aspecto **«Agotado»**. El descanso quita los dos. Los efectos de **Sometimiento** incluyen la tabla de modificadores de dificultad.

**El Murmullo:** el botón de la oreja en la hoja tira la exposición con la tabla de terror. Cada exposición en la misma zona suma +1 a la dificultad (*Salir de la zona* o descansar lo reinicia). Si el personaje pierde toda su Estabilidad mental, o falla la prueba de Entereza tras una pérdida masiva, gana un punto de Murmullo; el primero añade el aspecto «Afectado por El Murmullo» y la tarjeta describe qué supone el nuevo nivel.

### 2084

El director tiene en la hoja de cada personaje el botón **Expediente** (balanza) para registrar **infracciones** (leve, grave o muy grave, con su sanción editable y el motivo) y **méritos**. El cambio de puntos de ciudadanía se anuncia en nombre del Ministerio y, si el saldo llega a 0, la licencia queda **revocada**.

### Trauma Unit

Medidor de **Transhumanismo frente a Humanidad** en la hoja con la escala de **ciberneurosis** del manual: *alterado* (igual a la Humanidad, −2 social situacional), *ciberneurosis* (mayor, −2 a cualquier acción, que se aplica solo a las tiradas y a la iniciativa), *grave* (el doble, además −5 social) y *perdido en la máquina* (más del doble). Cada cambio de estado se susurra al director y al jugador.

### Unrealms

Lanzar un **glifo** gasta sus puntos de **cobertura**. Si no queda cobertura suficiente, si el glifo lo indica (como *Cremallera*) o con una pifia, el director recibe una **alerta de la AIT**.

### Vehículos

Aguante = Estructura + Tamaño (salvo que se escriba a mano), Resistencia = Aguante × 3. Estados Intacto, Dañado (−2), Deteriorado (−5) y Siniestro total. El blindaje actúa como RD, el daño masivo pide la prueba de Aguante a 12 y las armas personales hacen **un nivel menos de daño** contra vehículos.

Arrastra un personaje a la hoja del vehículo para que sea el **piloto**. **Maniobra** tira Reflejos + la habilidad elegida del piloto + Maniobrabilidad (persecuciones y carreras). Las **armas montadas** se arrastran a la hoja y disparan con los Reflejos y la habilidad del piloto, sin su bonificación de daño. Si no hay piloto asignado se usa el token seleccionado o el personaje del usuario.

### Organizaciones

La hoja controla los **puntos de creación** (10 menor, 15 intermedia, 20 mayor) frente a lo repartido en Recursos, Influencia, Poder y Tamaño, guarda la **motivación** y la lista de **miembros** (arrastra personajes; cada uno con su rango). Al tirar una habilidad, los miembros pueden **sumar un atributo de la organización** desde el diálogo de tirada.

### Tiradas enfrentadas

Si las dos tiradas empatan y no hay crítico ni pifia, la tarjeta lo indica: hay tablas si la acción lo admite y, si no, se repiten.

## Efectos activos

Implantes, razas y pociones de los compendios traen **efectos activos** que modifican las puntuaciones automáticamente. Los efectos de armas y armaduras solo cuentan si están **equipadas**; los de las pociones se aplican al **consumirlas**, con su duración.

Puedes crear tus propios efectos desde la hoja (pestaña *Equipo*) o desde la hoja del objeto. Claves útiles (modo *Sumar*):

| Clave | Efecto |
|---|---|
| `system.atributos.for.value` (`ref`, `vol`, `int`) | Características. |
| `system.habilidades.combate.value` (`ffisica`, `percepcion`…) | Habilidades. |
| `system.bonos.ataque` | Bonificación a las tiradas de ataque. |
| `system.bonos.defensa` | Defensa. |
| `system.bonos.iniciativa` | Iniciativa. |
| `system.bonos.aguante` / `system.bonos.entereza` | Aguante / Entereza. |
| `system.bonos.resistencia` | Resistencia máxima. |
| `system.bonos.rd` | Reducción de daño. |
| `system.bonos.danioCuerpo` / `system.bonos.danioDistancia` | Bonificación al daño. |

## Compendios

29 compendios en la carpeta **Sistema Hitos**, organizados por juego. Las descripciones son resúmenes de reglas redactados para el sistema, con los **nombres originales**, e indican libro y página.

| Juego | Compendios |
|---|---|
| Común | Guía del sistema (diario) · Macros (8) · Tablas aleatorias (15, dos por juego) |
| Guía Genérica | Equipo (16) · Implantes y mutaciones (26) · Razas (8) · Bestiario y PNJ (25) · Personajes arquetípicos (45) |
| Cultos Innombrables | Armas y protecciones (16) · Habilidades arcanas y poderes superiores (60) · Objetos con poderes y tomos (59) · Criaturas de los Mitos (26) · PNJ de las aventuras (5) |
| 2084 | Equipo (30) · Ciudadanos, anticiudadanos y fauna (21) |
| Mundo roto | Armas y protecciones (17) · Implantes (7) · Dones de los Despertados (19) · Arquetipos, bestias y PNJ (78) |
| Trauma Unit | Equipo (30) · Ciberimplantes (27) · Personajes y antagonistas (64) |
| Unrealms | Armas y protecciones (16) · Razas irreales (16) · Glifos oficiales (18) |
| Taura | Razas y linajes (13) · Armamento y armaduras (17) · Alquimia y estilos de lucha (20) · Tretas de esgrima (47) |

Los compendios de los otros juegos aparecen atenuados en el directorio. Los PNJ solo son visibles para el director. Cada PNJ trae una **ficha de interpretación** generada a partir de sus puntuaciones (puntos fuertes, punto débil, papel sugerido y datos de combate) y remite al libro para su historia completa.

Las Corrientes del Tiempo no tiene compendios propios todavía, salvo su tabla de anomalías temporales.

### Buscador de compendios

El botón **Buscar** de los directorios de actores, objetos y compendios abre un buscador con filtros por **juego**, **tipo de documento**, **tipo**, **categoría** y **texto**. Las entradas se pueden arrastrar a las hojas, al mapa o a la barra de macros.

![Buscador de compendios](docs/img/browser.webp)

## PNJ: modo bloque e importador

**Modo bloque** (botón de la barra de título de un PNJ): una vista compacta como la de los libros, con todo editable y tirable desde ahí.

![PNJ en modo bloque](docs/img/statblock.webp)

**Importar PNJ** (directorio de actores, director): pega un bloque de estadísticas con el formato de los manuales y se crea el actor con sus características, habilidades (asignadas por palabras clave), Aguante, Resistencia, Defensa, Iniciativa, bonificación al daño, ataques como armas, protección natural, Entereza y exposición al terror. Por ejemplo:

```
Gul
Concepto: Devorador de cadáveres
FORTALEZA 6 Fuerza antinatural
REFLEJOS 5 Ágil en la oscuridad
VOLUNTAD 3 Hambre
INTELECTO 3 Astuto
HABILIDADES
6 Desgarrar con las garras
5 Olfato
Ocultarse en las criptas 4
Aguante: 7
Resistencia: 21 (RD 1)
Defensa: 16
Iniciativa: 6
Bonificación al daño: +3/+1
Ataques: Garras +12 (C+3) y mordisco +12 (m+3)
Exposición al terror: Miedo (media, m/M)
```

## Enlaces en diarios y macros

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

## Ajustes del sistema

| Ajuste | Ámbito | Para qué sirve |
|---|---|---|
| Juego de Hitos | Mundo | Ambientación del mundo (también desde el selector). |
| Salud mental | Mundo | Activa Entereza y Estabilidad mental en la Guía Genérica. |
| Críticos y pifias realistas | Mundo | Solo el triple 10 es crítico y el triple 1 pifia. |
| Tarjetas de chat temáticas | Mundo | Aplica el tema del juego a las tarjetas del chat. |
| Estados automáticos de salud | Mundo | Pone los iconos de estado en los tokens. |
| Anillos de token del juego | Mundo | Anillo dinámico con los colores del juego en los actores nuevos. |
| Secuaces agrupados en la iniciativa | Mundo | Los secuaces de un mismo PNJ comparten iniciativa. |
| Movimiento por turno | Mundo | Distancia andando para Drag Ruler (correr = doble). |
| Idioma de los compendios | Mundo | Automático, español o inglés. |
| Pantalla de bienvenida | Cliente | Muestra los consejos tras cada actualización. |

## Módulos compatibles

Todos son opcionales; la integración se activa sola si el módulo está instalado.

| Módulo | Integración |
|---|---|
| [Dice So Nice!](https://foundryvtt.com/packages/dice-so-nice) | Dados con los colores de cada juego (categoría *Hitos*). |
| [Token Action HUD Core](https://foundryvtt.com/packages/token-action-hud-core) | Características, habilidades, armas, poderes, iniciativa, Aguante y Entereza desde el HUD. |
| [Item Piles](https://foundryvtt.com/packages/item-piles) | Comercio y botín con el campo *Dinero* como moneda. El precio que usan las tiendas es el campo numérico **Valor** del objeto; si está a 0 se toma el número que aparezca en el texto del precio. |
| [Drag Ruler](https://foundryvtt.com/packages/drag-ruler) | Rangos de andar y correr (a la mitad si el personaje está incapacitado). Hitos no fija una distancia por turno: ajústala en los ajustes del sistema. |
| [Quench](https://foundryvtt.com/packages/quench) | Pruebas automáticas del sistema (dados, daño, documentos y juegos) que se lanzan desde Foundry. |

## Idiomas

- Interfaz: castellano, inglés, catalán (gracias a [pixatintes](https://github.com/pixatintes)) y francés (gracias a [tissema](https://github.com/tissema)). Los textos añadidos en la versión 2 están traducidos en los cuatro idiomas.
- Compendios: castellano e inglés (los nombres propios y las técnicas de esgrima se mantienen en el original).

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

Dentro de Foundry, en **Configurar ajustes → Hitos → Soporte y otros sistemas** o con los botones de la sección **Soporte y comunidad** de la pestaña de ajustes, tienes:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT/issues) o un correo a [elfonochasis@gmail.com](mailto:elfonochasis@gmail.com) con el diagnóstico ya rellenado (versiones, módulos activos y últimos errores de la consola). También puedes copiarlo para pegarlo donde quieras.
- **Más sistemas y módulos:** el catálogo del [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con lo que ya usas marcado, aviso cuando hay una versión nueva y el manifiesto de cada uno listo para copiar.
- **Apoyar el proyecto** en [Ko-fi](https://ko-fi.com/elfonochasis): todo esto se hace en ratos libres y es gratis.

## Desarrollo y publicación de versiones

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

## Créditos y licencias

- Sistema Hitos de Manuel J. Sueiro, Jokin García y Pedro J. Ramos, publicado por Nosolorol como Open Content bajo la OGL. Los nombres de los juegos, sus ambientaciones y logotipos son propiedad de sus autores y de Nosolorol Ediciones. Este sistema no incluye el texto de los manuales: necesitarás tus libros para jugar.
- Iconos de [game-icons.net](https://game-icons.net/) (Lorc, Delapouite y Skoll), bajo licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Detalle en `assets/LICENSE-game-icons.md`.
- Fuentes incluidas: Oswald, IM Fell English, Black Ops One, Orbitron, Cinzel, Almendra y Playfair Display (SIL OFL 1.1) y Special Elite (Apache 2.0). Ver `assets/fonts`.
- Aspecto temático por juego (`css/skins.css`): Cultos como expediente, Guía Genérica como la hoja oficial, 2084 como carné del Protectorado, Mundo roto en cartón y cinta, Trauma Unit como HUD de casco, Unrealms como interfaz con glifos, Taura con retrato en hornacina y Las Corrientes del Tiempo como línea temporal. Los textos largos pasan a la línea siguiente en lugar de cortarse. Diseño en `DESIGN.md`; texturas y fuentes nuevas en `assets/skins/CREDITOS.md` (Courier Prime, Caveat, Barlow Condensed, Rajdhani, Exo 2 y Poiret One, OFL; Permanent Marker, Apache 2.0).
- Consolidación de daño y listas de habilidades por ambientación de la versión 1: [statukuo](https://github.com/statukuo).

## Información de interés

Canal del sistema en el servidor de Foundry en español de Discord: [Invitación al servidor](https://discord.com/invite/BpAn2DE3cq)

Página del sistema en Foundry Hub: [Foundry Hub. Hitos](https://foundryvtt-hub.com/package/hitos/)

[screen1]: https://i.imgur.com/UwJcIEn.jpg "Portada de la Guía Genérica"

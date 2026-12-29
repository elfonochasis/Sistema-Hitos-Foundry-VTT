# Diseño de las fichas de Hitos

Cada juego convierte la ficha en un objeto de su mundo. Solo cambia el aspecto:
las plantillas, los campos (`name`) y las acciones (`data-action`) son los mismos
para todos, así que cualquier cambio de lógica sirve a los ocho temas.

- Estilos: `css/skins.css`, cargado después de `css/hitos.css`. Cada tema va en su
  bloque y empieza por su paleta (`.hitos-theme-<juego>`), que usan también los
  diálogos, el chat, el selector y la bienvenida.
- Arte: `assets/skins/` (WebP, unos 770 KB en total). Créditos en
  `assets/skins/CREDITOS.md`.
- Piezas comunes en las plantillas, ocultas salvo que un tema las use:
  `.hitos-skin-deco` (clip, chip, cinta), `.hitos-skin-stamp` (sello con texto
  traducible `Hitos.Skin.Sello.<tema>`), `.hitos-header__caption` (pie de foto con
  el nombre) y `.hitos-drama__pips` (puntos de drama dibujados).
- Contenedores: la ventana es `hitos-window` y cada pestaña `hitos-tab`. Por debajo
  de 620–640 px los temas con columna lateral la pasan arriba. Por debajo de 600 px
  de pestaña, las listas en dos columnas pasan a una.
- Especificidad: los campos genéricos de cada tema usan
  `.application.hitos.hitos-theme-X :where(input…)`; las reglas de un campo concreto
  añaden el elemento (`input.hitos-attribute__value`) para ganarles.

## Reglas para todos

- Datos siempre en HTML; las imágenes solo son soporte (papel, cuero, madera).
- Ningún texto por debajo de 11 px.
- Una sola familia de iconos (game-icons.net). Sin emojis.
- Brillo y color de alarma solo para lo activo, lo gastado o el peligro.
- Probar con el nombre más largo del compendio y a 520, 780 y 1140 px.

## Cultos Innombrables · Expediente
- Objeto: la carpeta de un investigador, abierta sobre un escritorio de nogal.
- Receta: retrato y filete (columna lateral) con pestañas de índice.
- Paleta: nogal (fondo), manila `#d9bd86` (solapa), papel `#efe7d3` (hoja), tinta `#24201a`, sepia `#7a5b2c`, rojo sello `#a3221b` (único acento).
- Fuentes: Special Elite (nombre y cifras), Courier Prime (texto), Oswald (rótulos), Caveat (pie de foto).
- Forma de los datos: características en círculos de doble anillo; habilidades en una sola columna con línea de puntos; drama en bolas de lacre; casillas cuadradas tachadas a mano.
- Luz: cenital, sombras cortas hacia abajo a la derecha.
- Prohibido: brillo, degradados de color, esquinas redondeadas en la hoja.

## Guía Genérica · Hoja oficial
- Objeto: la hoja impresa del manual básico.
- Receta: formas propias.
- Paleta: papel `#f7f5ef`, tinta `#1c1c1c`, gris `#b9b9b9`, rojo `#c2261d` solo para drama y tiradas.
- Fuentes: Barlow Condensed para todo.
- Forma de los datos: rótulos en versalitas con raya hasta el margen; valores en recuadros negros; pestañas como barra de imprenta.

## 2084 · Carné de ciudadano
- Objeto: la tarjeta de identidad del Protectorado y su formulario.
- Receta: cabecera ilustrada (la tarjeta) más paneles de formulario.
- Paleta: gris oficina `#e3e7ea`, azul ministerio `#1d3a4a`, cian `#9fd8e8`, chip dorado, rojo `#c0392b` para el error.
- Fuentes: Rajdhani.
- Forma de los datos: tarjeta con chip, sello «Protectorado» y franja; drama en círculo; paneles con el canto superior derecho cortado; casillas de salud inclinadas.

## Mundo roto · Cartón y cinta
- Objeto: recortes de cartón y papel pegados con cinta, escritos a rotulador.
- Receta: formas propias con material.
- Paleta: tabla `#2b241c`, cartón, papel `#ede4cf`, rotulador `#111`, rojo óxido `#7d1d11`, pósit `#f2d75a` para el drama.
- Fuentes: Permanent Marker (títulos, cifras), Barlow Condensed (texto).
- Forma de los datos: paneles levemente girados (≤ 0,4°) con cinta; drama en un pósit.
- Prohibido: girar más; los campos deben seguir alineados para escribir.

## Trauma Unit · HUD del casco
- Objeto: la visera del equipo de extracción.
- Receta: terminal.
- Paleta: fondo `#03090f`→`#0b2a3a`, cian `#00e5ff` (interfaz), ámbar `#ffb020` (herida, alarma), rojo `#ff2e63` (consolidado).
- Fuentes: Orbitron (rótulos, cifras), Rajdhani (texto).
- Forma de los datos: marco achaflanado; características y drama en hexágonos; salud en barras continuas; paneles con borde izquierdo.

## Unrealms · Interfaz blanca con glifos
- Objeto: una aplicación limpia de la Agencia, con glifos para quien sabe mirar.
- Receta: formas propias, mínima.
- Paleta: blanco `#fafafa`, tinta `#222`, violeta `#7b61ff` (único acento).
- Fuentes: Poiret One (nombre y cifras grandes), Exo 2 (rótulos y texto).
- Forma de los datos: cifras finas y grandes sobre raya negra; rombos como viñetas; anillos en la esquina; retrato hexagonal; drama en círculo.

## Taura · Retrato en hornacina
- Objeto: una carta de hidalguía sobre cuero.
- Receta: retrato y filete, con pieza protagonista (la hornacina).
- Paleta: cuero, pergamino `#ead9b4`, tinta `#2a1c10`, oro `#b08a3c` (filetes), vino `#6e1f17` (único acento).
- Fuentes: Cinzel (rótulos, cifras), Playfair Display (texto).
- Forma de los datos: retrato en arco; drama en sello de lacre; características en medallones; títulos centrados entre filetes; casillas redondas; pestañas de cuero verticales en el canto derecho.

## Las Corrientes del Tiempo · Línea temporal
- Objeto: el expediente de una agente leído como una cronología.
- Receta: formas propias.
- Paleta: noche `#0e1820`, superficie `#16242f`, verde agua `#5fd0c0`, ámbar `#e0a84a`, rosa `#d0556a` (daño, hito gastado).
- Fuentes: Exo 2.
- Forma de los datos: los hitos son sucesos sobre una línea con degradado de épocas (vertical si la pestaña es estrecha); fichas de característica con filo superior; barras para la salud.

## Descartado
- Generar arte con IA: no había generador; se resolvió con texturas CC0 y CSS.
- Plantillas distintas por juego: se habrían desincronizado. Se conserva una sola y cada tema la recoloca con CSS (rejilla, `order`, `writing-mode`).
- Diario de cuero y tablero de corcho para Cultos, y las otras dos opciones de cada juego: se enseñaron y se eligió una.

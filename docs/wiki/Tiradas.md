# Tiradas

Hitos tira **3d10** y usa el **dado central (C)** más la característica y la habilidad (o la naturaleza en Taura).

### Diálogo de tirada

![Diálogo de tirada normal y de ataque con tretas](https://raw.githubusercontent.com/elfonochasis/Sistema-Hitos-Foundry-VTT/main/docs/img/dialog.webp)

- **Dificultad por su nombre:** Fácil 10, Media 15, Difícil 20, Muy difícil 25, Extremadamente difícil 30 y Casi imposible 35, o un número exacto.
- **Modificador** libre y penalizadores por heridas o estado mental (se pueden desactivar).
- **Aspecto antes de tirar:** a favor (se usa el dado M o la suma de los dados iguales) o en contra (dado m; los repetidos cuentan en negativo), gastando un punto dramático.
- **Visibilidad** de la tirada (pública, privada del director, a ciegas o personal).
- En ataques: **objetivo desprevenido** y, en Taura, la lista de **tretas**.

**Atajos:** `Mayús + clic` tira sin diálogo con las opciones por defecto; `Alt + clic` tira sin diálogo activando un aspecto a favor.

### Tarjeta del chat

![Tarjetas de tirada con los temas de varios juegos](https://raw.githubusercontent.com/elfonochasis/Sistema-Hitos-Foundry-VTT/main/docs/img/chat.webp)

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

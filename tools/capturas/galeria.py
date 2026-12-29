"""Junta las piezas que deja capturar.mjs: cabeceras (galeria-*.png) en gallery.webp,
tarjetas de chat (chat-*.png) en chat.webp y diálogos de tirada (dialogo-*.png) en dialog.webp."""
import pathlib
from PIL import Image
IMG = pathlib.Path(__file__).resolve().parents[2] / "docs" / "img"
JUEGOS = ["core", "cultos", "lcdt", "2084", "mundoroto", "traumaunit", "unrealms", "taura"]
FONDO = (42, 43, 49)


def piezas(prefijo):
    return [Image.open(IMG / f"{prefijo}-{j}.png").convert("RGB") for j in JUEGOS if (IMG / f"{prefijo}-{j}.png").exists()]


def rejilla(lista, columnas, salida, ajustada=False):
    """Coloca las piezas en columnas; con ajustada, cada pieza baja a la columna más corta."""
    if not lista:
        return
    w = max(p.width for p in lista)
    if ajustada:
        alturas = [0] * columnas
        sitios = []
        for p in lista:
            c = alturas.index(min(alturas))
            sitios.append((c * w, alturas[c]))
            alturas[c] += p.height
        lienzo = Image.new("RGB", (w * columnas, max(alturas)), FONDO)
    else:
        h = max(p.height for p in lista)
        sitios = [((i % columnas) * w, (i // columnas) * h) for i in range(len(lista))]
        lienzo = Image.new("RGB", (w * columnas, h * ((len(lista) + columnas - 1) // columnas)), FONDO)
    for p, xy in zip(lista, sitios):
        lienzo.paste(p, xy)
    lienzo.save(IMG / salida, "WEBP", quality=86)
    print(f"captura: docs/img/{salida}")


rejilla(piezas("galeria"), 2, "gallery.webp")
rejilla(piezas("chat"), 2, "chat.webp", ajustada=True)
rejilla(piezas("dialogo"), 2, "dialog.webp", ajustada=True)
for prefijo in ("galeria", "chat", "dialogo"):
    for j in JUEGOS:
        (IMG / f"{prefijo}-{j}.png").unlink(missing_ok=True)

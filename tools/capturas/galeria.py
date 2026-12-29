"""Junta las cabeceras de los ocho juegos (galeria-*.png) en docs/img/gallery.webp."""
import pathlib
from PIL import Image
IMG = pathlib.Path(__file__).resolve().parents[2] / "docs" / "img"
JUEGOS = ["core", "cultos", "lcdt", "2084", "mundoroto", "traumaunit", "unrealms", "taura"]
piezas = [Image.open(IMG / f"galeria-{j}.png").convert("RGB") for j in JUEGOS if (IMG / f"galeria-{j}.png").exists()]
w, h = max(p.width for p in piezas), max(p.height for p in piezas)
lienzo = Image.new("RGB", (w * 2, h * ((len(piezas) + 1) // 2)), (34, 35, 42))
for i, p in enumerate(piezas):
    lienzo.paste(p, ((i % 2) * w, (i // 2) * h))
lienzo.save(IMG / "gallery.webp", "WEBP", quality=86)
for j in JUEGOS:
    (IMG / f"galeria-{j}.png").unlink(missing_ok=True)
print("captura: docs/img/gallery.webp")

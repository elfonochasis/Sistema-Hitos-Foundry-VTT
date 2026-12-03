"""Extrae los segmentos de texto traducibles de packs-src."""
import json, glob, os, re, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
TAG = re.compile(r"(<[^>]+>)")
UUID = re.compile(r"@UUID\[[^\]]+\]\{([^}]*)\}")
FIELDS = ("description", "especial", "concepto", "beneficio", "perjuicio", "rasgos", "taras", "caracteristica", "rasgoComun", "beneficio", "complicacion", "aspectos", "componentes", "dificultad", "duracion", "coste", "ejemplos", "zona")

def texts(doc):
    yield doc["name"]
    s = doc.get("system", {})
    for k in FIELDS:
        v = s.get(k)
        if isinstance(v, str) and v.strip():
            yield v
    for it in doc.get("items", []):
        yield it["name"]
        d = it.get("system", {}).get("description")
        if d: yield d
    for p in doc.get("pages", []):
        yield p["name"]; yield p["text"]["content"]
    for e in doc.get("effects", []):
        yield e["name"]

def segments(html):
    for part in TAG.split(html):
        if not part or part.startswith("<"): continue
        t = part.strip()
        if not t or re.fullmatch(r"[\d\s.,;:+\-−/()%×]+", t): continue
        if UUID.search(t): continue
        yield t

seen = {}
order = []
for f in sorted(glob.glob(os.path.join(SRC, "*/*.json"))):
    pk = os.path.basename(os.path.dirname(f))
    doc = json.load(open(f))
    for t in texts(doc):
        for seg in segments(t):
            if seg not in seen:
                seen[seg] = pk; order.append(seg)
# lotes de ~12 000 caracteres
os.makedirs(OUT, exist_ok=True)
batch, size, n = [], 0, 0
existing = {}
if os.path.exists(os.path.join(OUT, "en.json")):
    existing = json.load(open(os.path.join(OUT, "en.json")))
todo = [s for s in order if s not in existing]
for s in todo:
    batch.append(s); size += len(s)
    if size > 12000:
        json.dump(batch, open(os.path.join(OUT, f"batch_{n:02d}.json"), "w"), ensure_ascii=False, indent=0); n += 1; batch, size = [], 0
if batch:
    json.dump(batch, open(os.path.join(OUT, f"batch_{n:02d}.json"), "w"), ensure_ascii=False, indent=0); n += 1
print(len(order), "segmentos;", len(todo), "pendientes;", n, "lotes")

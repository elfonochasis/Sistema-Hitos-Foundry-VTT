"""Genera lang/compendium/<lang>/<pack>.json a partir del diccionario de segmentos."""
import json, glob, os, re, sys
SRC, DICT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
D = json.load(open(DICT))
TAG = re.compile(r"(<[^>]+>)")
UUID = re.compile(r"(@UUID\[[^\]]+\]\{)([^}]*)(\})")
FIELDS = ("description", "biografia", "especial", "concepto", "beneficio", "perjuicio", "rasgos", "taras", "caracteristica", "rasgoComun",
          "aspectos", "componentes", "dificultad", "duracion", "coste", "ejemplos", "zona", "fuente")
miss = {}
STAT_WORDS = {"Fortaleza": "Strength", "Reflejos": "Reflexes", "Voluntad": "Willpower", "Intelecto": "Intellect",
              "Forma física": "Fitness", "Combate": "Combat", "Percepción": "Perception", "Subterfugio": "Subterfuge",
              "Interacción": "Interaction", "Cultura": "Culture", "Profesión": "Profession", "Ocultismo": "Occultism"}

def name_lookup(n):
    n = n.strip()
    for k in (n, n + ":", n.rstrip(".")):
        if k in D:
            return D[k].rstrip(":") if not n.endswith(":") else D[k]
    # «Nombre 5», «Nombre 3/5/8», «Nombre (1-10 …)»
    m = re.match(r"^(.*?)(\s+[\d/]+\.?|\s*\(.*\)\.?)$", n)
    if m and m.group(1):
        base = name_lookup(m.group(1))
        if base is not None:
            tail = m.group(2)
            tail = D.get(tail.strip(), tail) if tail.strip().startswith("(") and tail.strip() in D else tail
            tail = re.sub(r"\b(" + "|".join(STAT_WORDS) + r")\b", lambda x: STAT_WORDS[x.group(1)], tail)
            return base + tail
    return None

def tr(seg):
    s = seg.strip()
    if not s:
        return seg
    lead, trail = seg[:len(seg) - len(seg.lstrip())], seg[len(seg.rstrip()):]
    out = None
    if s in D:
        out = D[s]
    elif re.fullmatch(r"[\d\s.,;:+\-−/()%×mCMd]+", s):
        out = s
    else:
        m = re.fullmatch(r"Fuente: (.*), pág\. (\d+)\.", s)
        if m:
            out = f"Source: {m.group(1)}, p. {m.group(2)}."
        m = m or None
        if out is None:
            m = re.fullmatch(r"Ataque del perfil: (.*)", s)
            if m:
                inner = m.group(1).replace("y veneno: dificultad", "and venom: difficulty").replace("más tirada de Aguante", "plus Endurance roll").replace("para no quedar aturdido", "to avoid being stunned")
                out = f"Stat block attack: {inner}"
        if out is None:
            m = re.fullmatch(r"(.*), pág\. (\d+)", s)
            if m:
                out = f"{m.group(1)}, p. {m.group(2)}"
        if out is None:
            m = re.fullmatch(r"Iniciativa (\d+); Defensa (\d+); Aguante (\d+); RD (\d+)", s)
            if m:
                out = "Initiative {}; Defence {}; Endurance {}; DR {}".format(*m.groups())
        if out is None:
            m = re.fullmatch(r"Resumen generado a partir de sus puntuaciones\. Su historia, motivaciones y capacidades completas están en (.*), pág\. (\d+)\.", s)
            if m:
                out = f"Summary generated from its scores. Its full story, motivations and abilities are in {m.group(1)}, p. {m.group(2)}."
        if out is None:
            m = re.fullmatch(r"Época: (.*)", s)
            if m and m.group(1) in D:
                out = "Era: " + D[m.group(1)]
        if out is None:
            # listas: «a; b», «a, b», «a o b»
            for sep in ("; ", ", ", " o "):
                if sep in s:
                    parts = s.rstrip(".").split(sep)
                    got = [tr_part(p) for p in parts]
                    if all(g is not None for g in got):
                        joiner = {" o ": " or "}.get(sep, sep)
                        out = joiner.join(got) + ("." if s.endswith(".") else "")
                        break
        if out is None:
            nm = name_lookup(s)
            if nm is not None:
                out = nm
    if out is None:
        miss[s] = miss.get(s, 0) + 1
        return seg
    return lead + out + trail

def tr_part(p):
    p = p.strip()
    if not p:
        return p
    if p in D:
        return D[p]
    if ";" in p or ", " in p or " o " in p:
        r = tr(p)
        return r if r != p else None
    return name_lookup(p)

def tr_html(html):
    if not isinstance(html, str) or not html.strip():
        return None
    parts = TAG.split(html)
    res = []
    for part in parts:
        if not part or part.startswith("<"):
            res.append(part); continue
        if UUID.search(part):
            pieces = re.split(r"(@UUID\[[^\]]+\]\{[^}]*\})", part)
            out = []
            for pc in pieces:
                um = UUID.fullmatch(pc)
                if um:
                    lab = name_lookup(um.group(2)) or um.group(2)
                    out.append(um.group(1) + lab + um.group(3))
                elif pc.strip(" ,;"):
                    out.append(tr(pc))
                else:
                    out.append(pc)
            res.append("".join(out))
        else:
            res.append(tr(part))
    new = "".join(res)
    return new if new != html else None

os.makedirs(OUT, exist_ok=True)
stats = {}
for d in sorted(glob.glob(os.path.join(SRC, "*/"))):
    pk = os.path.basename(d.rstrip("/"))
    out = {}
    for f in sorted(glob.glob(os.path.join(d, "*.json"))):
        doc = json.load(open(f))
        e = {}
        n = tr_html(doc["name"])
        if n: e["name"] = n
        fields = {}
        for k in FIELDS:
            v = doc.get("system", {}).get(k)
            t = tr_html(v) if isinstance(v, str) else None
            if t: fields[f"system.{k}"] = t
        # Rasgos de las puntuaciones, habilidades adicionales, ataques y terror de los PNJ
        sy = doc.get("system", {})
        for grp in ("atributos", "habilidades"):
            for k, v in (sy.get(grp) or {}).items():
                if isinstance(v, dict) and isinstance(v.get("concept"), str):
                    t = tr_html(v["concept"])
                    if t: fields[f"system.{grp}.{k}.concept"] = t
        extra = sy.get("habilidadesExtra")
        if isinstance(extra, list) and extra:
            new = []
            changed = False
            for h in extra:
                h2 = dict(h)
                for k in ("nombre", "name", "concept"):
                    if isinstance(h.get(k), str):
                        t = tr_html(h[k])
                        if t: h2[k] = t; changed = True
                new.append(h2)
            if changed: fields["system.habilidadesExtra"] = new
        for i in range(1, 6):
            h = sy.get(f"hito{i}")
            if isinstance(h, dict) and isinstance(h.get("value"), str):
                t = tr_html(h["value"])
                if t: fields[f"system.hito{i}.value"] = t
        for k in ("ataques", "terror"):
            if isinstance(sy.get(k), str):
                t = tr_html(sy[k])
                if t: fields[f"system.{k}"] = t
        if fields: e["fields"] = fields
        items = {}
        for it in doc.get("items", []):
            x = {}
            nn = tr_html(it["name"])
            if nn: x["name"] = nn
            dd = tr_html(it.get("system", {}).get("description", ""))
            if dd: x["system.description"] = dd
            if x: items[it["_id"]] = x
        if items: e["items"] = items
        pages = {}
        for p in doc.get("pages", []):
            x = {}
            nn = tr_html(p["name"])
            if nn: x["name"] = nn
            cc = tr_html(p["text"]["content"])
            if cc: x["text.content"] = cc
            if x: pages[p["_id"]] = x
        if pages: e["pages"] = pages
        results = {}
        for r in doc.get("results", []):
            x = {}
            for k in ("name", "description", "text"):
                if isinstance(r.get(k), str):
                    t = tr_html(r[k])
                    if t: x[k] = t
            if x: results[r["_id"]] = x
        if results: e["results"] = results
        if isinstance(doc.get("description"), str):
            t = tr_html(doc["description"])
            if t: e.setdefault("fields", {})["description"] = t
        effects = {}
        for ef in doc.get("effects", []):
            nn = tr_html(ef["name"])
            if nn: effects[ef["_id"]] = {"name": nn}
        if effects: e["effects"] = effects
        if e: out[doc["_id"]] = e
    stats[pk] = len(out)
    json.dump(out, open(os.path.join(OUT, f"{pk}.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(stats, indent=0))
print("sin traducir:", len(miss))
json.dump(sorted(miss.items(), key=lambda x: -x[1]), open("/home/claude/i18n/missing.json", "w"), ensure_ascii=False, indent=0)

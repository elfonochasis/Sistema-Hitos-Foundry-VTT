/**
 * Comprueba los archivos de idioma como los carga Foundry: las claves con puntos
 * se expanden a objetos, así que una clave no puede ser a la vez un texto y el
 * prefijo de otra («Hitos.Drama» y «Hitos.Drama.Jugador»). Si lo es, Foundry
 * descarta el archivo entero y la interfaz muestra las claves sin traducir.
 * También avisa de las claves que faltan respecto al español.
 */
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.argv[2] ?? ".", "lang");
const files = fs.readdirSync(dir).filter(f => f.endsWith(".json"));
const base = JSON.parse(fs.readFileSync(path.join(dir, "es.json"), "utf8"));
let errors = 0;

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
  const expanded = {};
  for (const [key, value] of Object.entries(data)) {
    const parts = key.split(".");
    let target = expanded;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (typeof target[p] === "string") {
        console.error(`${file}: «${parts.slice(0, i + 1).join(".")}» es un texto y también el prefijo de «${key}».`);
        errors++;
        target = null;
        break;
      }
      target = target[p] ??= {};
    }
    if (!target) continue;
    const last = parts.at(-1);
    if (target[last] && typeof target[last] === "object") {
      console.error(`${file}: «${key}» es un texto y también el prefijo de otras claves.`);
      errors++;
    } else target[last] = value;
  }
  const missing = Object.keys(base).filter(k => !(k in data));
  if (missing.length) console.warn(`${file}: faltan ${missing.length} claves (se mostrarán en inglés o como clave).`);
}

if (errors) {
  console.error(`${errors} conflictos de claves: Foundry no podría cargar esos idiomas.`);
  process.exit(1);
}
console.log(`Idiomas correctos: ${files.join(", ")}`);

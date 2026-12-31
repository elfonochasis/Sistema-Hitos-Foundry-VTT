/**
 * Importador de PNJ: convierte un bloque de estadísticas en texto, con el
 * formato de los manuales de Hitos, en un actor listo para usar.
 */
import { currentGame } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";

const { DialogV2 } = foundry.applications.api;

const ATTRS = {
  for: /^(fortaleza|for)\b/i,
  ref: /^(reflejos|ref)\b/i,
  vol: /^(voluntad|vol)\b/i,
  int: /^(intelecto|int)\b/i
};

const KEYWORDS = {
  combate: /atac|garra|mordi|arma|golpe|pele|lucha|combate|dispar|pistol|zarpaz|cuchill|tentácul|espada|rifle|esgrima|puñ|matar/i,
  percepcion: /sentid|olfat|vista|visión|oído|detect|percib|vigil|busca|observ|alerta|rastre|percepción/i,
  subterfugio: /ocult|sigil|escond|camufl|silenc|engañ|mentir|acech|sombra|disfraz|robar|infiltr/i,
  ffisica: /correr|volar|nadar|trepar|saltar|forma física|agilidad|fuerza|atlet|escalar|resisten/i,
  interaccion: /intimid|amenaz|convenc|negoci|órdenes|labia|seduc|carism|liderazgo|persuad|encant/i,
  cultura: /saber|conocimiento|cultura|historia|ley|estudi|ciencia|teolog/i
};

/** Analiza el texto y devuelve los datos del actor. */
export function parseStatBlock(text) {
  const lines = String(text).replace(/\r/g, "").split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const out = { name: "", concepto: "", atributos: {}, skills: [], fields: {}, hitos: [] };
  let mode = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Características: «FORTALEZA 4 Rasgo» o con el valor en la línea siguiente.
    const attrKey = Object.keys(ATTRS).find(k => ATTRS[k].test(line));
    if (attrKey && !line.includes(":")) {
      let rest = line.replace(ATTRS[attrKey], "").trim();
      if (!/^\d/.test(rest) && /^\d+/.test(lines[i + 1] ?? "")) rest = `${lines[++i]} ${rest}`.trim();
      const m = rest.match(/^(\d+)\s*(.*)$/);
      if (m) { out.atributos[attrKey] = { value: toInt(m[1]), concept: m[2] }; mode = null; continue; }
    }
    if (/^habilidades\b/i.test(line)) { mode = "skills"; continue; }
    if (/^hitos\b/i.test(line)) { mode = "hitos"; const r = line.replace(/^hitos:?/i, "").trim(); if (r) out.hitos.push(...r.split(/♦|•/).map(s => s.trim()).filter(Boolean)); continue; }
    const field = line.match(/^([A-Za-zÁÉÍÓÚáéíóúñÑ .]+?)\s*:\s*(.*)$/);
    if (field && field[1].length < 40) {
      const key = field[1].trim().toLowerCase();
      out.fields[key] = field[2];
      if (key === "concepto") out.concepto = field[2];
      mode = null;
      continue;
    }
    if (mode === "skills") {
      // «5 Pelea callejera» o «Pelea callejera 5»
      const sm = line.match(/^(\d+)\s+(.+)$/);
      const sm2 = line.match(/^(.+?)\s+\+?(\d+)$/);
      if (sm) { out.skills.push([toInt(sm[1]), sm[2]]); continue; }
      if (sm2) { out.skills.push([toInt(sm2[2]), sm2[1]]); continue; }
    }
    if (mode === "hitos") { out.hitos.push(...line.split(/♦|•/).map(s => s.trim()).filter(Boolean)); continue; }
    if (!out.name && !/\d/.test(line)) out.name = line;
  }
  return out;
}

function classify(name) {
  return Object.keys(KEYWORDS).find(k => KEYWORDS[k].test(name)) ?? null;
}

function parseAttacks(text) {
  const out = [];
  const re = /([A-Za-zÁÉÍÓÚáéíóúñÑüÜ«»"' -]+?)\s*\+\s*(\d+)\s*\(([^)]*)\)/g;
  let m;
  while ((m = re.exec(text ?? ""))) {
    const name = m[1].trim().replace(/^(y|e|o)\s+/, "").replace(/^[,.;:]\s*/, "");
    if (!name || name.length > 40) continue;
    const dmg = m[3].trim();
    const letters = dmg.match(/^\s*([mCM]+(?:\s*\+\s*\d+d)?)/)?.[1]?.replace(/\s/g, "") ?? dmg.split(/[;y]/)[0].replace(/[+-]\s*\d+\s*$/, "").replace(/\s/g, "");
    out.push({ name: name.charAt(0).toUpperCase() + name.slice(1), bonus: toInt(m[2]), damage: letters, raw: dmg });
  }
  return out;
}

const num = (fields, ...keys) => {
  for (const k of keys) {
    const v = fields[k];
    if (v !== undefined) { const m = String(v).match(/-?\d+/); if (m) return toInt(m[0]); }
  }
  return null;
};

/** Construye los datos del actor a partir del texto analizado. */
export function buildActorData(parsed, { name = null, folder = null } = {}) {
  const f = parsed.fields;
  const A = parsed.atributos;
  const FOR = A.for?.value ?? 0, REF = A.ref?.value ?? 0, VOL = A.vol?.value ?? 0, INT = A.int?.value ?? 0;
  const aguante = num(f, "aguante") ?? FOR + Math.floor(VOL / 2);
  const resTxt = f["resistencia"] ?? f["puntos de resistencia"] ?? "";
  const rd = toInt(String(resTxt).match(/RD\s*(\d+)/)?.[1]);
  const habilidades = {};
  const extra = [];
  const pending = [];
  for (const [v, n] of parsed.skills) {
    const cat = classify(n);
    if (cat && !habilidades[cat]) habilidades[cat] = { value: v, concept: n };
    else pending.push([v, n]);
  }
  const order = ["ffisica", "combate", "percepcion", "subterfugio", "interaccion", "cultura", "profesion"];
  for (const [v, n] of pending) {
    const free = order.find(c => !habilidades[c]);
    if (free) habilidades[free] = { value: v, concept: n };
    else extra.push({ nombre: n, categoria: classify(n) ?? "profesion", valor: v, spent: false });
  }
  const bdTxt = Object.entries(f).find(([k]) => k.startsWith("bonificaci"))?.[1] ?? "";
  const bd = String(bdTxt).match(/([+-−]?\d+)\s*(?:\/\s*([+-−]?\d+))?/);
  const attacks = parseAttacks(f["ataques"] ?? f["ataque"] ?? "");
  const system = {
    concepto: parsed.concepto,
    manual: true,
    atributos: Object.fromEntries(Object.entries(A).map(([k, v]) => [k, { value: v.value, concept: v.concept }])),
    habilidades, habilidadesExtra: extra,
    aguante: { value: aguante },
    resistencia: { value: 0, max: num(f, "resistencia", "puntos de resistencia") ?? aguante * 3 },
    rd,
    defensa: { normal: num(f, "defensa") ?? REF + 5, des: num(f, "defensa desprevenido", "defensa desprevenida") ?? (num(f, "defensa") ?? REF + 5) + toInt(currentGame().defenseUnaware) },
    iniciativa: num(f, "iniciativa") ?? REF + Math.floor(INT / 2),
    danio: { cuerpo: toInt(bd?.[1]?.replace("−", "-")), distancia: toInt(bd?.[2]?.replace("−", "-")) },
    ataques: attacks.map(a => `${a.name} +${a.bonus} (${a.raw})`).join(", "),
    terror: f["exposición al terror"] ?? f["exposicion al terror"] ?? ""
  };
  const ent = num(f, "entereza");
  if (ent !== null) {
    system.entereza = { value: ent };
    system.estabilidadMental = { value: 0, max: num(f, "estabilidad mental") ?? ent * 3 };
  }
  parsed.hitos.slice(0, 5).forEach((h, i) => (system[`hito${i + 1}`] = { value: h, spent: false }));
  const items = attacks.map(a => ({
    name: a.name, type: "weapon",
    system: { kind: /pistol|rifle|fusil|escopet|disparo|arco|ballesta|rayo|lanzar|arma de fuego|granada/i.test(a.name) ? "distancia" : "cuerpo", damage: a.damage, description: `<p>+${a.bonus} (${a.raw})</p>` }
  }));
  if (rd) items.push({ name: game.i18n.localize("Hitos.Importar.Proteccion"), type: "armor", system: { rd, equipped: true } });
  return { name: name || parsed.name || game.i18n.localize("Hitos.Importar.SinNombre"), type: "npc", folder, system, items };
}

/** Abre el importador. */
export async function openImporter() {
  const data = await DialogV2.prompt({
    window: { title: game.i18n.localize("Hitos.Importar.Titulo"), icon: "fa-solid fa-file-import" },
    classes: ["hitos", "hitos-dialog", "hitos-importer"],
    position: { width: 560 },
    content: `<p class="hitos-hint">${game.i18n.localize("Hitos.Importar.Ayuda")}</p>
      <div class="form-group"><label>${game.i18n.localize("Hitos.Nombre")}</label><input type="text" name="nombre"/></div>
      <textarea name="texto" rows="16" placeholder="FORTALEZA 4 ...&#10;REFLEJOS 3 ...&#10;HABILIDADES&#10;5 Pelea callejera&#10;Aguante: 6&#10;Defensa: 14&#10;Ataques: Navaja +8 (C+1)"></textarea>`,
    ok: { label: game.i18n.localize("Hitos.Importar.Crear"), icon: "fa-solid fa-user-plus", callback: (ev, button) => ({ name: button.form.elements.nombre.value, text: button.form.elements.texto.value }) },
    rejectClose: false
  });
  if (!data?.text?.trim()) return;
  const parsed = parseStatBlock(data.text);
  if (Object.keys(parsed.atributos).length < 3) return ui.notifications.error(game.i18n.localize("Hitos.Importar.Error"));
  const actor = await Actor.implementation.create(buildActorData(parsed, { name: data.name }));
  actor?.sheet.render({ force: true });
  return actor;
}

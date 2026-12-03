/**
 * Enlaces enriquecidos para diarios, descripciones y chat:
 *  - @Tirada[ref+combate|15]{Texto}   botón de tirada para el personaje seleccionado.
 *  - @Terror[miedo]{Texto}             exposición al terror (Entereza).
 *  - @Hitos[Nombre]{Texto}             enlace al objeto o PNJ de los compendios con ese nombre.
 */
import { ALL_SKILLS } from "./config/games.mjs";
import * as Dice from "./dice/dice.mjs";

const ATTRS = ["for", "ref", "vol", "int"];
let nameIndex = null;

/** Índice nombre → uuid de los compendios del sistema (se construye una vez). */
async function compendiumIndex() {
  if (nameIndex) return nameIndex;
  nameIndex = new Map();
  for (const pack of game.packs) {
    if (!pack.metadata.flags?.hitos?.game && pack.metadata.packageName !== "hitos") continue;
    if (!["Item", "Actor", "JournalEntry"].includes(pack.documentName)) continue;
    const index = await pack.getIndex();
    for (const e of index) {
      const key = e.name.toLowerCase();
      const own = pack.metadata.flags?.hitos?.game;
      const current = game.settings.get("hitos", "gameModule");
      // Si hay nombres repetidos, gana el del juego activo.
      if (!nameIndex.has(key) || own === current) nameIndex.set(key, { uuid: e.uuid ?? `Compendium.${pack.collection}.${pack.documentName}.${e._id}`, type: pack.documentName });
    }
  }
  return nameIndex;
}

function button(icon, label, dataset) {
  const a = document.createElement("a");
  a.classList.add("hitos-inline-roll");
  Object.assign(a.dataset, dataset);
  a.innerHTML = `<i class="${icon}"></i> ${label}`;
  return a;
}

export function registerEnrichers() {
  CONFIG.TextEditor.enrichers.push(
    {
      pattern: /@(?:Tirada|Check)\[([^\]]+)\](?:\{([^}]+)\})?/gi,
      enricher: (match) => {
        const [formula, dif] = match[1].split("|").map(s => s.trim());
        const parts = formula.toLowerCase().split(/[+\s]+/).filter(Boolean);
        const attribute = parts.find(p => ATTRS.includes(p)) ?? "";
        const skill = parts.find(p => ALL_SKILLS.includes(p)) ?? "";
        const label = match[2] ?? `${match[1]}`;
        return button("fa-solid fa-dice-d10", label, { hitosRoll: "check", attribute, skill, difficulty: dif ?? "" });
      }
    },
    {
      pattern: /@Terror\[([^\]]+)\](?:\{([^}]+)\})?/gi,
      enricher: (match) => button("fa-solid fa-brain", match[2] ?? `${game.i18n.localize("Hitos.Terror.Titulo")}: ${match[1]}`, { hitosRoll: "terror", level: match[1].trim().toLowerCase() })
    },
    {
      pattern: /@Hitos\[([^\]]+)\](?:\{([^}]+)\})?/gi,
      enricher: async (match) => {
        const entry = (await compendiumIndex()).get(match[1].trim().toLowerCase());
        const label = match[2] ?? match[1];
        if (!entry) {
          const span = document.createElement("span");
          span.className = "hitos-broken-link";
          span.textContent = label;
          return span;
        }
        const a = document.createElement("a");
        a.className = "content-link";
        a.draggable = true;
        Object.assign(a.dataset, { link: "", uuid: entry.uuid, type: entry.type, tooltip: entry.type });
        a.innerHTML = `<i class="fa-solid fa-book-open"></i>${label}`;
        return a;
      }
    }
  );

  // Un único manejador para todos los botones de tirada en línea.
  document.addEventListener("click", ev => {
    const el = ev.target.closest?.(".hitos-inline-roll[data-hitos-roll]");
    if (!el) return;
    ev.preventDefault();
    const d = el.dataset;
    if (d.hitosRoll === "terror") {
      const actor = Dice.defaultActor();
      if (!actor) return ui.notifications.warn(game.i18n.localize("Hitos.Enfrentada.SinActor"));
      return Dice.rollTerror(actor, Dice.parseTerror(d.level) ?? d.level);
    }
    return Dice.rollFromText({ attribute: d.attribute || null, skill: d.skill || null, difficulty: d.difficulty || null });
  });
}

/**
 * Buscador de compendios de Hitos: reúne objetos y PNJ de todos los compendios
 * del sistema con filtros por juego, tipo, categoría y texto. Las entradas se
 * pueden arrastrar a las hojas, al mapa o a la barra de macros.
 */
import { currentGameId, GAMES } from "../config/games.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const FIELDS = ["img", "type", "system.categoria", "system.kind", "system.damage", "system.coste", "system.tipo", "system.rd", "system.maestria", "system.concepto", "system.beneficio"];

export class HitosBrowser extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hitos-browser",
    classes: ["hitos", "hitos-browser"],
    window: { title: "Hitos.Browser.Titulo", icon: "fa-solid fa-magnifying-glass", resizable: true },
    position: { width: 720, height: 680 },
    actions: {
      open: HitosBrowser.#onOpen
    }
  };

  static PARTS = {
    main: { template: "systems/hitos/templates/apps/browser.hbs", scrollable: [".hitos-browser__list"] }
  };

  /** Filtros actuales. */
  filters = { game: "current", doc: "Item", type: "", category: "", text: "" };
  #entries = null;

  async #load() {
    if (this.#entries) return this.#entries;
    const out = [];
    for (const pack of game.packs) {
      const flags = pack.metadata.flags?.hitos;
      if (pack.metadata.packageName !== "hitos" && !flags?.game) continue;
      if (!["Item", "Actor"].includes(pack.documentName)) continue;
      const index = await pack.getIndex({ fields: FIELDS });
      for (const e of index) {
        out.push({
          uuid: e.uuid ?? `Compendium.${pack.collection}.${pack.documentName}.${e._id}`,
          name: e.name, img: e.img, doc: pack.documentName, type: e.type,
          game: flags?.game ?? "comun", pack: pack.title,
          category: e.system?.categoria ?? e.system?.kind ?? e.system?.tipo ?? "",
          summary: [e.system?.damage, e.system?.rd ? `RD ${e.system.rd}` : "", e.system?.coste, e.system?.maestria ? `M${e.system.maestria}` : "",
            e.system?.concepto, e.system?.beneficio].filter(Boolean).join(" · ")
        });
      }
    }
    out.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
    return (this.#entries = out);
  }

  async _prepareContext(options) {
    const entries = await this.#load();
    const f = this.filters;
    const gameId = currentGameId();
    const text = f.text.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const filtered = entries.filter(e => {
      if (f.game === "current" && ![gameId, "comun"].includes(e.game)) return false;
      if (f.game !== "current" && f.game !== "all" && e.game !== f.game) return false;
      if (e.doc !== f.doc) return false;
      if (f.type && e.type !== f.type) return false;
      if (f.category && e.category !== f.category) return false;
      if (text && !`${e.name} ${e.summary}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(text)) return false;
      return true;
    });
    const scope = entries.filter(e => e.doc === f.doc);
    const types = [...new Set(scope.map(e => e.type))].map(t => ({ value: t, label: game.i18n.localize(`TYPES.${f.doc}.${t}`) }));
    const categories = [...new Set(scope.filter(e => !f.type || e.type === f.type).map(e => e.category).filter(Boolean))]
      .map(c => ({ value: c, label: game.i18n.localize(CONFIG.HITOS.powerCategories[c] ?? CONFIG.HITOS.weaponKind[c] ?? c) }));
    return {
      filters: f,
      games: [{ value: "current", label: game.i18n.localize("Hitos.Browser.JuegoActual") }, { value: "all", label: game.i18n.localize("Hitos.Browser.Todos") },
        ...Object.entries(GAMES).map(([k, g]) => ({ value: k, label: game.i18n.localize(g.label) }))],
      docs: [{ value: "Item", label: game.i18n.localize("DOCUMENT.Items") }, { value: "Actor", label: game.i18n.localize("DOCUMENT.Actors") }],
      types, categories,
      entries: filtered.slice(0, 400),
      count: filtered.length,
      truncated: filtered.length > 400
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const html = this.element;
    html.querySelectorAll("[data-filter]").forEach(el => {
      const ev = el.tagName === "INPUT" ? "input" : "change";
      el.addEventListener(ev, foundry.utils.debounce(() => {
        this.filters[el.dataset.filter] = el.value;
        if (el.dataset.filter === "doc") { this.filters.type = ""; this.filters.category = ""; }
        if (el.dataset.filter === "type") this.filters.category = "";
        this.render({ parts: ["main"] }).then(() => {
          if (ev === "input") {
            const input = this.element.querySelector(`[data-filter="${el.dataset.filter}"]`);
            input?.focus();
            input?.setSelectionRange?.(input.value.length, input.value.length);
          }
        });
      }, ev === "input" ? 250 : 0));
    });
    html.querySelectorAll("[data-uuid][draggable]").forEach(li => {
      li.addEventListener("dragstart", ev => {
        ev.dataTransfer.setData("text/plain", JSON.stringify({ type: li.dataset.doc, uuid: li.dataset.uuid }));
      });
    });
  }

  static async #onOpen(event, target) {
    const doc = await fromUuid(target.closest("[data-uuid]").dataset.uuid);
    doc?.sheet?.render({ force: true });
  }
}

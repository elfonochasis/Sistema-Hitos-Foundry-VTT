import { currentGame, currentGameId, skillLabel, skillVisible, mentalHealthEnabled, ALL_SKILLS } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";
import * as Dice from "../dice/dice.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
const TextEditor = foundry.applications.ux.TextEditor.implementation;

/**
 * Hoja base de los actores de Hitos (ApplicationV2).
 */
export class HitosActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["hitos", "sheet", "actor"],
    position: { width: 780, height: 820 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollAttribute: HitosActorSheet.#onRollAttribute,
      rollSkill: HitosActorSheet.#onRollSkill,
      rollExtra: HitosActorSheet.#onRollExtra,
      rollStat: HitosActorSheet.#onRollStat,
      rollInitiative: HitosActorSheet.#onRollInitiative,
      rollItem: HitosActorSheet.#onRollItem,
      itemCreate: HitosActorSheet.#onItemCreate,
      itemEdit: HitosActorSheet.#onItemEdit,
      itemDelete: HitosActorSheet.#onItemDelete,
      itemToggle: HitosActorSheet.#onItemToggle,
      itemQuantity: HitosActorSheet.#onItemQuantity,
      itemPost: HitosActorSheet.#onItemPost,
      trackBox: HitosActorSheet.#onTrackBox,
      trackStep: HitosActorSheet.#onTrackStep,
      counterBox: HitosActorSheet.#onCounterBox,
      extraAdd: HitosActorSheet.#onExtraAdd,
      extraDelete: HitosActorSheet.#onExtraDelete,
      talentAdd: HitosActorSheet.#onTalentAdd,
      talentDelete: HitosActorSheet.#onTalentDelete,
      dramaStep: HitosActorSheet.#onDramaStep,
      resetDrama: HitosActorSheet.#onResetDrama
    }
  };

  static TABS = {
    primary: {
      tabs: [
        { id: "stats", icon: "fa-solid fa-user" },
        { id: "combat", icon: "fa-solid fa-heart-pulse" },
        { id: "powers", icon: "fa-solid fa-wand-sparkles" },
        { id: "items", icon: "fa-solid fa-suitcase" },
        { id: "bio", icon: "fa-solid fa-feather" }
      ],
      initial: "stats",
      labelPrefix: "Hitos.Tab"
    }
  };

  static PARTS = {
    header: { template: "systems/hitos/templates/actor/parts/header.hbs" },
    tabs: { template: "systems/hitos/templates/actor/parts/tabs.hbs" },
    stats: { template: "systems/hitos/templates/actor/parts/stats.hbs", scrollable: [""] },
    combat: { template: "systems/hitos/templates/actor/parts/combat.hbs", scrollable: [""] },
    powers: { template: "systems/hitos/templates/actor/parts/powers.hbs", scrollable: [""] },
    items: { template: "systems/hitos/templates/actor/parts/items.hbs", scrollable: [""] },
    bio: { template: "systems/hitos/templates/actor/parts/bio.hbs", scrollable: [""] }
  };

  /** Juego activo. */
  get hitosGame() {
    return currentGame();
  }

  /** ¿Se muestra la pestaña de poderes? */
  get showPowers() {
    return !!this.hitosGame.powers || this.actor.items.some(i => i.type === "poder");
  }

  /** @override */
  _initializeApplicationOptions(options) {
    options = super._initializeApplicationOptions(options);
    const g = currentGame();
    options.classes.push(`hitos-theme-${g.theme}`, `hitos-engine-${g.engine}`, `hitos-type-${options.document?.type ?? "actor"}`);
    return options;
  }

  /** @override */
  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    if (!this.showPowers) delete parts.powers;
    return parts;
  }

  /** @override */
  _prepareTabs(group) {
    const tabs = super._prepareTabs(group);
    if (group === "primary" && !this.showPowers) delete tabs.powers;
    if (group === "primary" && tabs.powers && this.hitosGame.powers) tabs.powers.label = this.hitosGame.powers;
    return tabs;
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;
    const g = this.hitosGame;
    Object.assign(context, {
      actor,
      system,
      source: system._source,
      gameId: currentGameId(),
      gameConfig: g,
      gameName: game.i18n.localize(g.label),
      gameShort: g.short,
      taura: g.engine === "taura",
      classic: g.engine !== "taura",
      mental: mentalHealthEnabled() && g.engine !== "taura",
      degeneracion: g.degeneracion,
      isNPC: actor.type === "npc",
      isGM: game.user.isGM,
      editable: this.isEditable,
      config: CONFIG.HITOS,
      fields: system.schema.fields,
      tabs: this._prepareTabs("primary")
    });
    context.attributes = this.#prepareAttributes();
    context.skills = this.#prepareSkills();
    context.extras = (system.habilidadesExtra ?? []).map((e, i) => ({ ...e, index: i }));
    context.hitos = this.#prepareHitos();
    context.items = this.#prepareItems();
    context.tracks = this.#prepareTracks();
    context.counters = this.#prepareCounters();
    context.skillCategories = Object.fromEntries(Object.entries(CONFIG.HITOS.skillCategories).map(([k, v]) => [k, game.i18n.localize(v)]));
    context.enriched = await this.#enrich();
    return context;
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    if (context.tabs?.[partId]) context.tab = context.tabs[partId];
    return context;
  }

  #prepareAttributes() {
    const out = [];
    for (const [key, a] of Object.entries(this.actor.system.atributos ?? {})) {
      out.push({ key, label: game.i18n.localize(a.label), short: game.i18n.localize(`Hitos.Abbr.${key}`), value: a.value, concept: a.concept, spent: a.spent });
    }
    return out;
  }

  #prepareSkills() {
    const g = this.hitosGame;
    const out = [];
    const habilidades = this.actor.system.habilidades ?? {};
    for (const key of ALL_SKILLS) {
      const sk = habilidades[key];
      if (!sk || !skillVisible(key, sk, g)) continue;
      const custom = key.startsWith("adicional");
      out.push({
        key, custom,
        label: custom ? sk.label : game.i18n.localize(skillLabel(key, g)),
        value: sk.value, concept: sk.concept, spent: sk.spent,
        icon: `systems/hitos/assets/abilities/${key}.png`
      });
    }
    return out;
  }

  #prepareHitos() {
    const s = this.actor.system;
    const count = this.actor.type === "character" || this.actor.type === "npc" ? this.hitosGame.hitos : 4;
    const out = [];
    for (let i = 1; i <= count; i++) {
      const h = s[`hito${i}`];
      if (h) out.push({ key: `hito${i}`, value: h.value, spent: h.spent, index: i });
    }
    return out;
  }

  #prepareItems() {
    const groups = { weapon: [], armor: [], item: [], poder: [], implante: [], raza: [] };
    const sorted = this.actor.items.contents.sort((a, b) => (a.sort || 0) - (b.sort || 0));
    for (const item of sorted) (groups[item.type] ??= []).push({ id: item.id, name: item.name, img: item.img, system: item.system, summary: item.summary, uuid: item.uuid });
    const powerGroups = {};
    for (const p of groups.poder) {
      const cat = p.system.categoria || "otro";
      (powerGroups[cat] ??= { key: cat, label: game.i18n.localize(CONFIG.HITOS.powerCategories[cat] ?? cat), items: [] }).items.push(p);
    }
    groups.powerGroups = Object.values(powerGroups);
    groups.powerCategories = (this.hitosGame.powerCategories ?? []).map(k => ({ key: k, label: game.i18n.localize(CONFIG.HITOS.powerCategories[k]) }));
    return groups;
  }

  /** Casillas de Resistencia y Estabilidad mental (sistema clásico). */
  #prepareTracks() {
    const s = this.actor.system;
    if (!s.resistencia || this.hitosGame.engine === "taura") return {};
    const build = (path, per) => {
      const t = s[path];
      const max = toInt(t.max);
      const value = toInt(t.value);
      const cons = toInt(t.consolidated);
      const rows = [];
      per = Math.max(1, toInt(per));
      for (let i = 0; i < max; i++) {
        const row = Math.floor(i / per);
        (rows[row] ??= []).push({ index: i, state: i < cons ? "consolidated" : i < value ? "damaged" : "empty" });
      }
      return { path, rows, value, max, consolidated: cons, status: t.status, mod: t.mod, remaining: Math.max(0, max - value) };
    };
    return {
      resistencia: build("resistencia", s.aguante.value),
      estabilidadMental: mentalHealthEnabled() ? build("estabilidadMental", s.entereza.value) : null
    };
  }

  /** Contadores propios del juego (Taura, 2084, Mundo roto, Trauma Unit, Unrealms). */
  #prepareCounters() {
    const s = this.actor.system;
    const g = this.hitosGame;
    const out = [];
    if (!s.taura) return out;
    for (const key of g.counters) {
      if (["salud", "fatiga", "posicion", "cordura"].includes(key)) {
        const c = s.taura[key];
        const boxes = Array.from({ length: Math.max(0, toInt(c.max)) }, (_, i) => ({ index: i, filled: i < toInt(c.value) }));
        out.push({ key, kind: "boxes", path: `system.taura.${key}`, label: game.i18n.localize(`Hitos.Taura.${key.charAt(0).toUpperCase() + key.slice(1)}`), value: c.value, max: c.max, boxes, hint: game.i18n.localize(`Hitos.Taura.Hint.${key}`) });
      } else if (key === "humanidad") {
        out.push({ key, kind: "humanidad", humanidad: s.humanidad.value, transhumanismo: s.humanidad.transhumanismo, ajuste: s.humanidad._source?.ajuste ?? s.humanidad.ajuste, diferencia: s.humanidad.diferencia, warning: s.humanidad.diferencia <= 0 });
      } else if (key === "cobertura") {
        out.push({ key, kind: "pair", label: game.i18n.localize("Hitos.Contador.cobertura"), path: "system.cobertura", value: s.cobertura.value, max: s.cobertura.max });
      } else {
        out.push({ key, kind: "single", label: game.i18n.localize(`Hitos.Contador.${key}`), path: `system.${key}.value`, value: s[key]?.value ?? 0 });
      }
    }
    return out;
  }

  async #enrich() {
    const s = this.actor.system;
    const opts = { secrets: this.actor.isOwner, rollData: this.actor.getRollData(), relativeTo: this.actor };
    const out = {};
    for (const key of ["biografia", "descripcion", "extras", "notas", "especial"]) {
      if (typeof s[key] === "string") out[key] = await TextEditor.enrichHTML(s[key], opts);
    }
    return out;
  }

  /* -------------------------------------------- */
  /*  Renderizado y eventos                       */
  /* -------------------------------------------- */

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    // Clic derecho sobre un aspecto: marcarlo como usado.
    this.element.querySelectorAll("[data-spent-path]").forEach(el => {
      el.addEventListener("contextmenu", ev => {
        ev.preventDefault();
        if (!this.isEditable) return;
        const path = el.dataset.spentPath;
        this.actor.update({ [path]: !foundry.utils.getProperty(this.actor, path) });
      });
    });
    // Si la versión de Foundry no trae arrastrar y soltar en ActorSheetV2, se añade aquí.
    if (!("_onDropItem" in ActorSheetV2.prototype) && !this._hitosDragDrop) {
      this._hitosDragDrop = new foundry.applications.ux.DragDrop.implementation({
        dragSelector: "[data-item-id]",
        dropSelector: null,
        permissions: { dragstart: () => this.isEditable, drop: () => this.isEditable },
        callbacks: { dragstart: this.#onDragStart.bind(this), drop: this.#onDropFallback.bind(this) }
      });
    }
    this._hitosDragDrop?.bind(this.element);
  }

  #onDragStart(event) {
    const id = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const item = this.actor.items.get(id);
    if (item) event.dataTransfer.setData("text/plain", JSON.stringify(item.toDragData()));
  }

  async #onDropFallback(event) {
    const data = TextEditor.getDragEventData(event);
    if (data.type !== "Item") return;
    const item = await Item.implementation.fromDropData(data);
    if (!item || item.parent === this.actor) return;
    return this.actor.createEmbeddedDocuments("Item", [item.toObject()]);
  }

  /**
   * Los campos de listas (habilidades extra y talentos) llegan como objetos
   * indexados; se convierten de nuevo en arrays antes de actualizar.
   * @override
   */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    const sys = data.system;
    if (sys?.habilidadesExtra && !Array.isArray(sys.habilidadesExtra)) {
      const current = foundry.utils.deepClone(this.actor.system._source.habilidadesExtra ?? []);
      for (const [i, v] of Object.entries(sys.habilidadesExtra)) current[Number(i)] = { ...current[Number(i)], ...v };
      sys.habilidadesExtra = current;
    }
    if (sys?.talentos && !Array.isArray(sys.talentos)) {
      const current = [...(this.actor.system._source.talentos ?? [])];
      for (const [i, v] of Object.entries(sys.talentos)) current[Number(i)] = v;
      sys.talentos = current;
    }
    return data;
  }

  /* -------------------------------------------- */
  /*  Acciones                                    */
  /* -------------------------------------------- */

  static #onRollAttribute(event, target) {
    return Dice.rollStat(this.actor, target.dataset.key);
  }

  static #onRollSkill(event, target) {
    return Dice.rollCheck(this.actor, { skill: target.dataset.key });
  }

  static #onRollExtra(event, target) {
    return Dice.rollCheck(this.actor, { extra: Number(target.dataset.index) });
  }

  static #onRollStat(event, target) {
    return Dice.rollStat(this.actor, target.dataset.key);
  }

  static #onRollInitiative() {
    return Dice.rollInitiative(this.actor);
  }

  static #onRollItem(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    if (item.type === "weapon") return Dice.rollAttack(this.actor, item);
    if (item.type === "poder") return Dice.rollPower(this.actor, item);
    return item.sheet.render(true);
  }

  static async #onItemCreate(event, target) {
    const type = target.dataset.type;
    const system = {};
    if (target.dataset.categoria) system.categoria = target.dataset.categoria;
    if (target.dataset.kind) system.kind = target.dataset.kind;
    const label = game.i18n.localize(`TYPES.Item.${type}`);
    const [item] = await this.actor.createEmbeddedDocuments("Item", [{ name: game.i18n.format("Hitos.NuevoObjeto", { type: label }), type, system }]);
    item?.sheet.render(true);
  }

  static #onItemEdit(event, target) {
    this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId)?.sheet.render(true);
  }

  static async #onItemDelete(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("Hitos.Borrar") },
      content: `<p>${game.i18n.format("Hitos.BorrarConfirmar", { name: item.name })}</p>`,
      rejectClose: false
    });
    if (ok) await item.delete();
  }

  static #onItemToggle(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) return item.update({ "system.equipped": !item.system.equipped });
  }

  static #onItemQuantity(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const q = Math.max(0, toInt(item.system.quantity) + Number(target.dataset.delta));
    return item.update({ "system.quantity": q });
  }

  static async #onItemPost(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const content = await foundry.applications.handlebars.renderTemplate("systems/hitos/templates/chat/item-card.hbs", {
      item, summary: item.summary, theme: currentGame().theme,
      description: await TextEditor.enrichHTML(item.system.description, { relativeTo: item })
    });
    return ChatMessage.create({ content, speaker: ChatMessage.getSpeaker({ actor: this.actor }) });
  }

  /** Clic en una casilla de daño: marca hasta ella (Mayús: daño consolidado). */
  static #onTrackBox(event, target) {
    const path = target.dataset.track;
    const index = Number(target.dataset.index);
    const t = this.actor.system[path];
    if (event.shiftKey) {
      const cons = index + 1 === toInt(t.consolidated) ? index : index + 1;
      return this.actor.update({ [`system.${path}.consolidated`]: cons, [`system.${path}.value`]: Math.max(cons, toInt(t.value)) });
    }
    let value = index + 1 === toInt(t.value) ? index : index + 1;
    value = Math.max(value, toInt(t.consolidated));
    return this.actor.update({ [`system.${path}.value`]: value });
  }

  static #onTrackStep(event, target) {
    const path = target.dataset.track;
    const delta = Number(target.dataset.delta);
    const t = this.actor.system[path];
    const max = toInt(t.max);
    let value = toInt(t.value);
    let cons = toInt(t.consolidated);
    if (delta > 0) {
      if (value >= max) cons = Math.min(max, cons + 1);
      else value += 1;
    } else {
      if (value <= cons) return;
      value = Math.max(0, value - 1);
    }
    return this.actor.update({ [`system.${path}.value`]: value, [`system.${path}.consolidated`]: cons });
  }

  static #onCounterBox(event, target) {
    const path = target.dataset.path;
    const index = Number(target.dataset.index);
    const current = toInt(foundry.utils.getProperty(this.actor, `${path}.value`));
    const value = index + 1 === current ? index : index + 1;
    return this.actor.update({ [`${path}.value`]: value });
  }

  static #onExtraAdd() {
    const list = foundry.utils.deepClone(this.actor.system._source.habilidadesExtra ?? []);
    list.push({ nombre: "", categoria: "profesion", valor: 0, spent: false });
    return this.actor.update({ "system.habilidadesExtra": list });
  }

  static #onExtraDelete(event, target) {
    const list = foundry.utils.deepClone(this.actor.system._source.habilidadesExtra ?? []);
    list.splice(Number(target.dataset.index), 1);
    return this.actor.update({ "system.habilidadesExtra": list });
  }

  static #onTalentAdd() {
    const list = [...(this.actor.system._source.talentos ?? []), ""];
    return this.actor.update({ "system.talentos": list });
  }

  static #onTalentDelete(event, target) {
    const list = [...(this.actor.system._source.talentos ?? [])];
    list.splice(Number(target.dataset.index), 1);
    return this.actor.update({ "system.talentos": list });
  }

  static #onDramaStep(event, target) {
    const v = Math.max(0, toInt(this.actor.system.drama.value) + Number(target.dataset.delta));
    return this.actor.update({ "system.drama.value": v });
  }

  static #onResetDrama() {
    return this.actor.update({ "system.drama.value": toInt(this.actor.system.drama.max) });
  }
}

/** Hoja de vehículos. */
export class HitosVehicleSheet extends HitosActorSheet {
  static DEFAULT_OPTIONS = { position: { width: 720, height: 680 } };
  static TABS = {
    primary: {
      tabs: [{ id: "stats", icon: "fa-solid fa-gauge" }, { id: "bio", icon: "fa-solid fa-feather" }],
      initial: "stats",
      labelPrefix: "Hitos.Tab"
    }
  };
  static PARTS = {
    header: { template: "systems/hitos/templates/actor/parts/header.hbs" },
    tabs: { template: "systems/hitos/templates/actor/parts/tabs.hbs" },
    stats: { template: "systems/hitos/templates/actor/parts/vehicle.hbs", scrollable: [""] },
    bio: { template: "systems/hitos/templates/actor/parts/bio.hbs", scrollable: [""] }
  };
  get showPowers() { return false; }
}

/** Hoja de organizaciones. */
export class HitosOrganizationSheet extends HitosVehicleSheet {
  static PARTS = {
    header: { template: "systems/hitos/templates/actor/parts/header.hbs" },
    tabs: { template: "systems/hitos/templates/actor/parts/tabs.hbs" },
    stats: { template: "systems/hitos/templates/actor/parts/organization.hbs", scrollable: [""] },
    bio: { template: "systems/hitos/templates/actor/parts/bio.hbs", scrollable: [""] }
  };
}

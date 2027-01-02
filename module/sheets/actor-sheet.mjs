import { currentGame, currentGameId, skillLabel, skillVisible, mentalHealthEnabled, ALL_SKILLS } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";
import * as Dice from "../dice/dice.mjs";
import { forceAspect, restActor, citizenshipDialog } from "../drama.mjs";
import { openCreationWizard, openEvolution } from "../apps/creation.mjs";
import { bindGrowFields } from "./grow.mjs";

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
      itemReload: HitosActorSheet.#onItemReload,
      trackBox: HitosActorSheet.#onTrackBox,
      trackStep: HitosActorSheet.#onTrackStep,
      counterBox: HitosActorSheet.#onCounterBox,
      extraAdd: HitosActorSheet.#onExtraAdd,
      extraDelete: HitosActorSheet.#onExtraDelete,
      talentAdd: HitosActorSheet.#onTalentAdd,
      talentDelete: HitosActorSheet.#onTalentDelete,
      dramaStep: HitosActorSheet.#onDramaStep,
      resetDrama: HitosActorSheet.#onResetDrama,
      forceAspect: HitosActorSheet.#onForceAspect,
      rest: HitosActorSheet.#onRest,
      terror: HitosActorSheet.#onTerror,
      murmullo: HitosActorSheet.#onMurmullo,
      ciudadania: HitosActorSheet.#onCiudadania,
      creationWizard: HitosActorSheet.#onCreationWizard,
      evolution: HitosActorSheet.#onEvolution,
      pilotClear: HitosActorSheet.#onPilotClear,
      pilotOpen: HitosActorSheet.#onPilotOpen,
      vehicleManeuver: HitosActorSheet.#onVehicleManeuver,
      vehicleAttack: HitosActorSheet.#onVehicleAttack,
      toggleStatblock: HitosActorSheet.#onToggleStatblock,
      effectCreate: HitosActorSheet.#onEffectCreate,
      effectEdit: HitosActorSheet.#onEffectEdit,
      effectDelete: HitosActorSheet.#onEffectDelete,
      effectToggle: HitosActorSheet.#onEffectToggle,
      estadoAdd: HitosActorSheet.#onEstadoAdd,
      estadoDelete: HitosActorSheet.#onEstadoDelete,
      itemConsume: HitosActorSheet.#onItemConsume,
      ritualReset: HitosActorSheet.#onRitualReset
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
    bio: { template: "systems/hitos/templates/actor/parts/bio.hbs", scrollable: [""] },
    statblock: { template: "systems/hitos/templates/actor/parts/statblock.hbs", scrollable: [""] }
  };

  /** ¿Se muestra el PNJ en modo bloque de estadísticas? */
  get statblockMode() {
    return this.actor.type === "npc" && !!this.actor.getFlag("hitos", "statblock");
  }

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
    if (this.statblockMode) {
      for (const k of Object.keys(parts)) if (!["header", "statblock"].includes(k)) delete parts[k];
      return parts;
    }
    delete parts.statblock;
    if (!this.showPowers) delete parts.powers;
    return parts;
  }

  /** Botones de la barra de título: descanso, forzar aspecto, terror y modo bloque. */
  _getHeaderControls() {
    const controls = super._getHeaderControls();
    const type = this.actor.type;
    if (["character", "npc"].includes(type) && this.isEditable) {
      controls.unshift({ icon: "fa-solid fa-bed", label: "Hitos.Descanso.Boton", action: "rest" });
    }
    if (game.user.isGM && type === "character") controls.unshift({ icon: "fa-solid fa-hand-point-right", label: "Hitos.Forzar.Boton", action: "forceAspect" });
    if (type === "character" && this.isEditable) {
      controls.push({ icon: "fa-solid fa-arrow-trend-up", label: "Hitos.Evolucion.Boton", action: "evolution" });
      if (currentGame().engine === "classic") controls.push({ icon: "fa-solid fa-wand-magic-sparkles", label: "Hitos.Creacion.Boton", action: "creationWizard" });
    }
    if (game.user.isGM && type === "character" && currentGame().counters?.includes("ciudadania")) controls.unshift({ icon: "fa-solid fa-scale-balanced", label: "Hitos.Ciudadania.Boton", action: "ciudadania" });
    if (type === "character" && currentGame().counters?.includes("murmullo") && this.isEditable) controls.unshift({ icon: "fa-solid fa-ear-listen", label: "Hitos.Murmullo.Boton", action: "murmullo" });
    if (game.user.isGM && type === "npc") {
      controls.unshift({ icon: "fa-solid fa-table-list", label: "Hitos.Statblock.Boton", action: "toggleStatblock" });
      if (currentGame().mentalHealth || mentalHealthEnabled()) controls.unshift({ icon: "fa-solid fa-skull", label: "Hitos.Terror.Boton", action: "terror" });
    }
    return controls;
  }

  /** @override */
  _prepareTabs(group) {
    const tabs = super._prepareTabs(group);
    if (group === "primary" && !this.showPowers) delete tabs.powers;
    if (group === "primary" && tabs.powers && this.hitosGame.powers) tabs.powers.label = this.hitosGame.powers;
    return tabs;
  }

  /** @override */
  /** Datos del aspecto temático: sello de la cabecera y puntos de drama dibujados. */
  #prepareSkin(g, system) {
    const key = `Hitos.Skin.Sello.${g.theme}`;
    const max = Math.max(0, Math.min(10, Number(system.drama?.max) || 0));
    const value = Number(system.drama?.value) || 0;
    return {
      stamp: game.i18n.has(key) ? game.i18n.localize(key) : "",
      dramaPips: Array.from({ length: Math.min(200, max) }, (_, i) => i < value)
    };
  }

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
      tabs: this._prepareTabs("primary"),
      skin: this.#prepareSkin(g, system)
    });
    context.attributes = this.#prepareAttributes();
    context.skills = this.#prepareSkills();
    context.extras = (system.habilidadesExtra ?? []).map((e, i) => {
      const t = CONFIG.HITOS.skillTypes[e.tipo ?? ""] ?? CONFIG.HITOS.skillTypes[""];
      return { ...e, index: i, typeIcon: t.icon, typeLabel: game.i18n.localize(t.label) };
    });
    context.skillTypes = Object.fromEntries(Object.entries(CONFIG.HITOS.skillTypes).map(([k, v]) => [k, game.i18n.localize(v.label)]));
    context.hitos = this.#prepareHitos();
    context.items = this.#prepareItems();
    context.tracks = this.#prepareTracks();
    context.counters = this.#prepareCounters();
    context.effects = this.#prepareEffects();
    context.estados = (system.estados ?? []).map((e, i) => ({ ...e, index: i }));
    context.statblock = this.statblockMode;
    context.toxicidad = system.taura ? { value: system.taura.toxicidad?.value ?? 0, max: system.taura.toleranciaToxica ?? 0, intoxicado: system.taura.intoxicado } : null;
    if (system.humanidad && g.counters.includes("humanidad")) {
      const h = system.humanidad;
      context.transMeter = { pct: Math.min(100, Math.round((Math.max(0, h.transhumanismo) / Math.max(1, h.value)) * 100)), danger: h.diferencia <= 0, warn: h.diferencia > 0 && h.diferencia <= 2 };
    }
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
    for (const item of sorted) (groups[item.type] ??= []).push({
      id: item.id, name: item.name, img: item.img, system: item.system, summary: item.summary, uuid: item.uuid, uses: item.uses,
      consumable: item.type === "poder" && item.system.categoria === "alquimia" && /toxicidad/i.test(item.system.coste),
      ritual: item.type === "poder" && toInt(item.system.exitos?.max) > 1 && toInt(item.system.exitos?.value) > 0,
      treta: item.type === "poder" && item.system.categoria === "treta"
    });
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
    const vehicle = this.actor.type === "vehicle";
    if (!s.resistencia || (this.hitosGame.engine === "taura" && !vehicle)) return {};
    const build = (path, per) => {
      const t = s[path];
      const max = toInt(t.max);
      const value = toInt(t.value);
      const cons = toInt(t.consolidated);
      const rows = [];
      per = Math.max(1, toInt(per));
      for (let i = 0; i < Math.min(200, max); i++) {
        const row = Math.floor(i / per);
        (rows[row] ??= []).push({ index: i, state: i < cons ? "consolidated" : i < value ? "damaged" : "empty" });
      }
      return { path, rows, value, max, consolidated: cons, status: t.status, mod: t.mod, remaining: Math.max(0, max - value) };
    };
    if (vehicle) return { resistencia: build("resistencia", s.aguante) };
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
        const boxes = Array.from({ length: Math.min(200, Math.max(0, toInt(c.max))) }, (_, i) => ({ index: i, filled: i < toInt(c.value) }));
        out.push({ key, kind: "boxes", path: `system.taura.${key}`, label: game.i18n.localize(`Hitos.Taura.${key.charAt(0).toUpperCase() + key.slice(1)}`), value: c.value, max: c.max, boxes, hint: game.i18n.localize(`Hitos.Taura.Hint.${key}`) });
      } else if (key === "humanidad") {
        out.push({ key, kind: "humanidad", humanidad: s.humanidad.value, transhumanismo: s.humanidad.transhumanismo, ajuste: s.humanidad._source?.ajuste ?? s.humanidad.ajuste, diferencia: s.humanidad.diferencia, warning: s.humanidad.estado !== "cuerdo", estado: game.i18n.localize(`Hitos.Ciberneurosis.${s.humanidad.estado ?? "cuerdo"}`), efecto: game.i18n.localize(`Hitos.Ciberneurosis.Efecto.${s.humanidad.estado ?? "cuerdo"}`) });
      } else if (key === "cobertura") {
        out.push({ key, kind: "pair", label: game.i18n.localize("Hitos.Contador.cobertura"), path: "system.cobertura", value: s.cobertura.value, max: s.cobertura.max });
      } else {
        out.push({ key, kind: "single", label: game.i18n.localize(`Hitos.Contador.${key}`), path: `system.${key}.value`, value: s[key]?.value ?? 0 });
      }
    }
    return out;
  }

  /** Efectos activos del actor y de sus objetos. */
  #prepareEffects() {
    const out = [];
    for (const e of this.actor.allApplicableEffects?.() ?? this.actor.effects) {
      if (e.statuses?.size && [...e.statuses].every(id => id.startsWith("hitos-"))) continue;
      out.push({
        id: e.id, uuid: e.uuid, name: e.name, img: e.img, disabled: e.disabled, suppressed: e.isSuppressed,
        source: e.parent === this.actor ? "" : e.parent?.name ?? "",
        duration: e.duration?.label ?? "",
        changes: (e.system?.changes ?? e.changes).map(c => `${c.key.replace(/^system\./, "")} ${(c.type ? c.type === "add" : c.mode === 2) ? (Number(c.value) >= 0 ? "+" : "") : "="}${c.value}`).join(", ") // v13: changes
      });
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
    bindGrowFields(this.element);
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
    if (data.type === "Actor" && this._onDropActor) return this._onDropActor(event, await Actor.implementation.fromDropData(data));
    if (data.type !== "Item") return;
    const item = await Item.implementation.fromDropData(data);
    if (!item || item.parent === this.actor) return;
    return this._onDropItem(event, item);
  }

  /**
   * Al soltar una raza o un linaje se sustituye el anterior y se anota en la cabecera.
   * @override
   */
  async _onDropItem(event, item) {
    if (!this.isEditable || item.parent === this.actor) return super._onDropItem?.(event, item);
    if (item.type === "raza" && ["character", "npc"].includes(this.actor.type)) {
      const tipo = item.system.tipo || "raza";
      const old = this.actor.items.filter(i => i.type === "raza" && (i.system.tipo || "raza") === tipo).map(i => i.id);
      if (old.length) await this.actor.deleteEmbeddedDocuments("Item", old);
      await this.actor.update({ [`system.${tipo === "linaje" ? "linaje" : "raza"}`]: item.name });
      const created = await this.actor.createEmbeddedDocuments("Item", [item.toObject()]);
      ui.notifications.info(game.i18n.format("Hitos.Raza.Aplicada", { name: item.name, actor: this.actor.name }));
      return created;
    }
    if (super._onDropItem) return super._onDropItem(event, item);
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
    if (sys?.miembros && !Array.isArray(sys.miembros)) {
      const current = foundry.utils.deepClone(this.actor.system._source.miembros ?? []);
      for (const [i, v] of Object.entries(sys.miembros)) current[Number(i)] = { ...current[Number(i)], ...v };
      sys.miembros = current;
    }
    if (sys?.estados && !Array.isArray(sys.estados)) {
      const current = foundry.utils.deepClone(this.actor.system._source.estados ?? []);
      for (const [i, v] of Object.entries(sys.estados)) current[Number(i)] = { ...current[Number(i)], ...v };
      sys.estados = current;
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
    return Dice.rollStat(this.actor, target.dataset.key, { event });
  }

  static #onRollSkill(event, target) {
    return Dice.rollCheck(this.actor, { skill: target.dataset.key, event });
  }

  static #onRollExtra(event, target) {
    return Dice.rollCheck(this.actor, { extra: Number(target.dataset.index), event });
  }

  static #onRollStat(event, target) {
    return Dice.rollStat(this.actor, target.dataset.key, { event });
  }

  static #onRollInitiative() {
    return Dice.rollInitiative(this.actor);
  }

  static #onRollItem(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    if (item.type === "weapon") return Dice.rollAttack(this.actor, item, { event });
    if (item.type === "poder") return Dice.rollPower(this.actor, item, { event });
    return item.sheet.render({ force: true });
  }

  static async #onItemCreate(event, target) {
    const type = target.dataset.type;
    const system = {};
    if (target.dataset.categoria) system.categoria = target.dataset.categoria;
    if (target.dataset.kind) system.kind = target.dataset.kind;
    const label = game.i18n.localize(`TYPES.Item.${type}`);
    const [item] = await this.actor.createEmbeddedDocuments("Item", [{ name: game.i18n.format("Hitos.NuevoObjeto", { type: label }), type, system }]);
    item?.sheet.render({ force: true });
  }

  static #onItemEdit(event, target) {
    this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId)?.sheet.render({ force: true });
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
    return item?.toChat();
  }

  /** Recarga la munición o las cargas al máximo. */
  static async #onItemReload(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item?.uses) return;
    return item.update({ "system.usos.value": item.uses.max });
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

  static #onForceAspect() {
    return forceAspect(this.actor);
  }

  static async #onRest() {
    await restActor(this.actor);
    ui.notifications.info(game.i18n.format("Hitos.Descanso.Hecho", { name: this.actor.name }));
  }

  static #onCreationWizard() {
    return openCreationWizard(this.actor);
  }

  static #onEvolution() {
    return openEvolution(this.actor);
  }

  static #onPilotClear() {
    return this.actor.update({ "system.piloto": "" });
  }

  static async #onPilotOpen() {
    (await fromUuid(this.actor.system.piloto))?.sheet.render({ force: true });
  }

  static #onVehicleManeuver(event) {
    return Dice.rollVehicleManeuver(this.actor, { event });
  }

  static #onVehicleAttack(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) return Dice.rollVehicleAttack(this.actor, item, { event });
  }

  static #onCiudadania() {
    return citizenshipDialog(this.actor);
  }

  static #onMurmullo() {
    return Dice.promptMurmullo(this.actor);
  }

  static #onTerror() {
    return Dice.promptTerror(this.actor);
  }

  static async #onToggleStatblock() {
    await this.actor.setFlag("hitos", "statblock", !this.actor.getFlag("hitos", "statblock"));
    return this.render({ force: true });
  }

  static async #onEffectCreate() {
    const [effect] = await this.actor.createEmbeddedDocuments("ActiveEffect", [{
      name: game.i18n.localize("Hitos.Efecto.Nuevo"), img: "icons/svg/aura.svg", origin: this.actor.uuid
    }]);
    effect?.sheet.render({ force: true });
  }

  static async #effectFrom(target) {
    return fromUuid(target.closest("[data-effect-uuid]")?.dataset.effectUuid);
  }

  static async #onEffectEdit(event, target) {
    (await HitosActorSheet.#effectFrom(target))?.sheet.render({ force: true });
  }

  static async #onEffectDelete(event, target) {
    const effect = await HitosActorSheet.#effectFrom(target);
    if (effect) await effect.delete();
  }

  static async #onEffectToggle(event, target) {
    const effect = await HitosActorSheet.#effectFrom(target);
    if (effect) await effect.update({ disabled: !effect.disabled });
  }

  static async #onEstadoAdd() {
    const list = foundry.utils.deepClone(this.actor.system._source.estados ?? []);
    list.push({ nombre: "", spent: false });
    return this.actor.update({ "system.estados": list });
  }

  static async #onEstadoDelete(event, target) {
    const list = foundry.utils.deepClone(this.actor.system._source.estados ?? []);
    list.splice(Number(target.dataset.index), 1);
    return this.actor.update({ "system.estados": list });
  }

  static #onItemConsume(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) return Dice.consumePotion(this.actor, item);
  }

  static #onRitualReset(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) return item.update({ "system.exitos.value": 0 });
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

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    if (this.actor.type !== "vehicle") return context;
    const pilot = this.actor.system.piloto ? await fromUuid(this.actor.system.piloto) : null;
    context.pilot = pilot ? { name: pilot.name, img: pilot.img, uuid: pilot.uuid } : null;
    context.vehicleWeapons = this.actor.items.filter(i => i.type === "weapon").map(i => ({
      id: i.id, name: i.name, img: i.img, summary: i.summary, uses: i.uses
    }));
    return context;
  }

  /** Soltar un personaje en la hoja del vehículo lo pone a pilotar. */
  async _onDropActor(event, actor) {
    if (!this.isEditable || this.actor.type !== "vehicle") return super._onDropActor?.(event, actor);
    if (!["character", "npc"].includes(actor?.type)) return;
    await this.actor.update({ "system.piloto": actor.uuid });
    ui.notifications.info(game.i18n.format("Hitos.Vehiculo.PilotoAsignado", { pilot: actor.name, vehicle: this.actor.name }));
  }
}

/** Hoja de organizaciones. */
export class HitosOrganizationSheet extends HitosVehicleSheet {
  static DEFAULT_OPTIONS = {
    actions: {
      memberOpen: HitosOrganizationSheet.#onMemberOpen,
      memberRemove: HitosOrganizationSheet.#onMemberRemove
    }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const s = this.actor.system;
    const used = Object.values(s.atributos).reduce((a, x) => a + toInt(x.value), 0);
    const members = [];
    for (const [index, m] of (s.miembros ?? []).entries()) {
      const a = m.uuid ? await fromUuid(m.uuid) : null;
      members.push({ index, uuid: m.uuid, rango: m.rango, name: a?.name ?? game.i18n.localize("Hitos.Org.Desconocido"), img: a?.img ?? "icons/svg/mystery-man.svg" });
    }
    context.org = {
      used, over: used > toInt(s.puntosCreacion), members,
      sizes: { 10: game.i18n.localize("Hitos.Org.Menor"), 15: game.i18n.localize("Hitos.Org.Intermedia"), 20: game.i18n.localize("Hitos.Org.Mayor") }
    };
    return context;
  }

  /** Soltar un personaje lo añade como miembro. */
  async _onDropActor(event, actor) {
    if (!this.isEditable || !["character", "npc"].includes(actor?.type)) return;
    const list = foundry.utils.deepClone(this.actor.system._source.miembros ?? []);
    if (list.some(m => m.uuid === actor.uuid)) return;
    list.push({ uuid: actor.uuid, rango: "" });
    return this.actor.update({ "system.miembros": list });
  }

  static async #onMemberOpen(event, target) {
    (await fromUuid(target.dataset.uuid))?.sheet.render({ force: true });
  }

  static #onMemberRemove(event, target) {
    const list = foundry.utils.deepClone(this.actor.system._source.miembros ?? []);
    list.splice(Number(target.dataset.index), 1);
    return this.actor.update({ "system.miembros": list });
  }

  static PARTS = {
    header: { template: "systems/hitos/templates/actor/parts/header.hbs" },
    tabs: { template: "systems/hitos/templates/actor/parts/tabs.hbs" },
    stats: { template: "systems/hitos/templates/actor/parts/organization.hbs", scrollable: [""] },
    bio: { template: "systems/hitos/templates/actor/parts/bio.hbs", scrollable: [""] }
  };
}

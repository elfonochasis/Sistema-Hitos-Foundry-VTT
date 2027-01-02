import { currentGame } from "../config/games.mjs";
import { bindGrowFields } from "./grow.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;
const TextEditor = foundry.applications.ux.TextEditor.implementation;

export class HitosItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["hitos", "sheet", "item"],
    position: { width: 560, height: 560 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      effectCreate: HitosItemSheet.#onEffectCreate,
      effectEdit: HitosItemSheet.#onEffectEdit,
      effectDelete: HitosItemSheet.#onEffectDelete,
      postChat: HitosItemSheet.#onPostChat
    }
  };

  /** @override */
  _getHeaderControls() {
    const controls = super._getHeaderControls();
    controls.unshift({ icon: "fa-solid fa-comment", label: "Hitos.MostrarChat", action: "postChat" });
    return controls;
  }

  static #onPostChat() {
    return this.item.toChat();
  }

  static async #onEffectCreate() {
    const consumable = this.item.type === "poder" && this.item.system.categoria === "alquimia";
    const [effect] = await this.item.createEmbeddedDocuments("ActiveEffect", [{
      name: this.item.name, img: this.item.img, transfer: !consumable,
      duration: consumable ? { rounds: 10 } : {}
    }]);
    effect?.sheet.render({ force: true });
  }

  static #onEffectEdit(event, target) {
    this.item.effects.get(target.closest("[data-effect-id]")?.dataset.effectId)?.sheet.render({ force: true });
  }

  static async #onEffectDelete(event, target) {
    await this.item.effects.get(target.closest("[data-effect-id]")?.dataset.effectId)?.delete();
  }

  static PARTS = {
    header: { template: "systems/hitos/templates/item/header.hbs" },
    body: { template: "systems/hitos/templates/item/body.hbs", scrollable: [""] }
  };

  /** @override */
  _initializeApplicationOptions(options) {
    options = super._initializeApplicationOptions(options);
    const g = currentGame();
    options.classes.push(`hitos-theme-${g.theme}`, `hitos-engine-${g.engine}`, `hitos-item-${options.document?.type ?? "item"}`);
    return options;
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    bindGrowFields(this.element);
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.item;
    const g = currentGame();
    const toOptions = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, game.i18n.localize(v)]));
    Object.assign(context, {
      item,
      system: item.system,
      type: item.type,
      typeLabel: game.i18n.localize(`TYPES.Item.${item.type}`),
      editable: this.isEditable,
      taura: g.engine === "taura",
      config: CONFIG.HITOS,
      fields: item.system.schema.fields,
      weaponKinds: toOptions(CONFIG.HITOS.weaponKind),
      damageTypes: toOptions(CONFIG.HITOS.damageTypes),
      powerCategories: toOptions(CONFIG.HITOS.powerCategories),
      attributes: { "": "—", for: game.i18n.localize("Hitos.FOR"), ref: game.i18n.localize("Hitos.REF"), vol: game.i18n.localize("Hitos.VOL"), int: game.i18n.localize("Hitos.INT") },
      implantTypes: { implante: game.i18n.localize("Hitos.Implante.implante"), mutacion: game.i18n.localize("Hitos.Implante.mutacion") },
      raceTypes: { raza: game.i18n.localize("Hitos.Raza.raza"), linaje: game.i18n.localize("Hitos.Raza.linaje") },
      isWeapon: item.type === "weapon",
      isArmor: item.type === "armor",
      isPower: item.type === "poder",
      isImplant: item.type === "implante",
      isRace: item.type === "raza",
      isGear: item.type === "item",
      effects: item.effects.map(e => ({
        id: e.id, name: e.name, img: e.img, disabled: e.disabled, transfer: e.transfer,
        changes: (e.system?.changes ?? e.changes).map(c => `${c.key.replace(/^system\./, "")} ${c.value}`).join(", ") // v13: changes
      })),
      enrichedDescription: await TextEditor.enrichHTML(item.system.description, { relativeTo: item, secrets: item.isOwner })
    });
    return context;
  }
}

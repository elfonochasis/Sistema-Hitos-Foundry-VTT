/**
 * Integración opcional con módulos populares. Todo se activa solo si el módulo
 * correspondiente está instalado y activo.
 *  - Dice So Nice!: colores de los dados por juego.
 *  - Item Piles: comercio, botín y monedas.
 *  - Drag Ruler: rangos de movimiento.
 *  - Token Action HUD Core: tiradas desde el HUD.
 */
import { GAMES, currentGame, skillLabel, skillVisible, ALL_SKILLS } from "./config/games.mjs";
import * as Dice from "./dice/dice.mjs";
import { toInt } from "./data/fields.mjs";

export function registerIntegrations() {
  /* ---------- Dice So Nice! ---------- */
  Hooks.once("diceSoNiceReady", dice3d => {
    try {
      for (const [id, g] of Object.entries(GAMES)) {
        const c = CONFIG.HITOS.diceColors[g.theme];
        if (!c) continue;
        dice3d.addColorset({
          name: `hitos-${g.theme}`, description: `Hitos · ${game.i18n.localize(g.label)}`, category: "Hitos",
          foreground: c.foreground, background: c.background, edge: c.edge, outline: c.outline, texture: "none", material: "plastic"
        }, id === game.settings.get("hitos", "gameModule") ? "preferred" : "default");
      }
    } catch (err) { console.warn("Hitos | Dice So Nice!", err); }
  });

  /* ---------- Item Piles ---------- */
  Hooks.once("item-piles-ready", () => {
    try {
      game.itempiles.API.addSystemIntegration({
        VERSION: "1.0.0",
        ACTOR_CLASS_TYPE: "character",
        ITEM_CLASS_LOOT_TYPE: "item",
        ITEM_CLASS_WEAPON_TYPE: "weapon",
        ITEM_CLASS_EQUIPMENT_TYPE: "armor",
        ITEM_QUANTITY_ATTRIBUTE: "system.quantity",
        ITEM_PRICE_ATTRIBUTE: "system.precioNum",
        ITEM_FILTERS: [{ path: "type", filters: "poder,raza" }],
        ITEM_SIMILARITIES: ["name", "type"],
        UNSTACKABLE_ITEM_TYPES: ["weapon", "armor", "implante"],
        CURRENCIES: [{
          type: "attribute", name: "Hitos.Dinero", img: "icons/commodities/currency/coins-plain-stack-gold.webp",
          abbreviation: "{#}", data: { path: "system.dinero" }, primary: true, exchangeRate: 1
        }]
      });
    } catch (err) { console.warn("Hitos | Item Piles", err); }
  });

  /* ---------- Drag Ruler ---------- */
  Hooks.once("dragRuler.ready", SpeedProvider => {
    class HitosSpeedProvider extends SpeedProvider {
      get colors() {
        return [
          { id: "walk", default: 0x4caf50, name: "Hitos.Mov.Andar" },
          { id: "run", default: 0xe0c341, name: "Hitos.Mov.Correr" }
        ];
      }
      getRanges(token) {
        const base = Math.max(1, toInt(game.settings.get("hitos", "movement")));
        const penalty = toInt(token.actor?.system?.resistencia?.mod) <= -5 ? 0.5 : 1;
        return [{ range: base * penalty, color: "walk" }, { range: base * 2 * penalty, color: "run" }];
      }
    }
    globalThis.dragRuler?.registerSystem("hitos", HitosSpeedProvider);
  });

  /* ---------- Token Action HUD Core ---------- */
  Hooks.on("tokenActionHudCoreApiReady", async coreModule => {
    try { registerTokenActionHud(coreModule); } catch (err) { console.warn("Hitos | Token Action HUD", err); }
  });
}

function registerTokenActionHud(coreModule) {
  const api = coreModule.api;
  const GROUPS = {
    attributes: { id: "attributes", name: game.i18n.localize("Hitos.Atributos"), type: "system" },
    skills: { id: "skills", name: game.i18n.localize("Hitos.Habilidades"), type: "system" },
    weapons: { id: "weapons", name: game.i18n.localize("Hitos.Armas"), type: "system" },
    powers: { id: "powers", name: game.i18n.localize("Hitos.Tab.Poderes"), type: "system" },
    utility: { id: "utility", name: game.i18n.localize("Hitos.Utilidad"), type: "system" }
  };

  class ActionHandler extends api.ActionHandler {
    async buildSystemActions() {
      const actor = this.actor;
      if (!actor?.system?.atributos) return;
      const d = this.delimiter;
      const s = actor.system;
      this.addActions(Object.entries(s.atributos).map(([k, a]) => ({
        id: `attr-${k}`, name: `${game.i18n.localize(a.label)} ${toInt(a.value)}`, encodedValue: ["attribute", k].join(d)
      })), { id: "attributes", type: "system" });
      const g = currentGame();
      const skills = ALL_SKILLS.filter(k => s.habilidades?.[k] && skillVisible(k, s.habilidades[k], g)).map(k => ({
        id: `skill-${k}`, name: `${s.habilidades[k].concept || game.i18n.localize(skillLabel(k) || s.habilidades[k].label)} ${toInt(s.habilidades[k].value)}`,
        encodedValue: ["skill", k].join(d)
      }));
      this.addActions(skills, { id: "skills", type: "system" });
      this.addActions(actor.items.filter(i => i.type === "weapon").map(i => ({ id: i.id, name: i.name, img: i.img, info1: { text: i.system.damage }, encodedValue: ["item", i.id].join(d) })), { id: "weapons", type: "system" });
      this.addActions(actor.items.filter(i => i.type === "poder" && i.system.categoria !== "treta").map(i => ({ id: i.id, name: i.name, img: i.img, encodedValue: ["item", i.id].join(d) })), { id: "powers", type: "system" });
      this.addActions([
        { id: "initiative", name: game.i18n.localize("Hitos.Iniciativa"), encodedValue: ["initiative", "x"].join(d) },
        ...(s.entereza ? [{ id: "entereza", name: game.i18n.localize("Hitos.Entereza"), encodedValue: ["stat", "entereza"].join(d) }] : []),
        { id: "aguante", name: game.i18n.localize("Hitos.Aguante"), encodedValue: ["stat", "aguante"].join(d) }
      ], { id: "utility", type: "system" });
    }
  }

  class RollHandler extends api.RollHandler {
    async handleActionClick(event, encodedValue) {
      const [type, id] = encodedValue.split(this.delimiter);
      const actor = this.actor;
      if (!actor) return;
      if (type === "attribute") return Dice.rollStat(actor, id, { event });
      if (type === "skill") return Dice.rollCheck(actor, { skill: id, event });
      if (type === "stat") return Dice.rollStat(actor, id, { event });
      if (type === "initiative") return Dice.rollInitiative(actor);
      if (type === "item") {
        const item = actor.items.get(id);
        if (item?.type === "weapon") return Dice.rollAttack(actor, item, { event });
        if (item?.type === "poder") return Dice.rollPower(actor, item, { event });
        return item?.sheet.render({ force: true });
      }
    }
  }

  class SystemManager extends api.SystemManager {
    getActionHandler() { return new ActionHandler(); }
    getAvailableRollHandlers() { return { core: "Hitos" }; }
    getRollHandler() { return new RollHandler(); }
    async registerDefaults() {
      const groups = Object.values(GROUPS);
      return {
        layout: [
          { nestId: "rolls", id: "rolls", name: game.i18n.localize("Hitos.Tiradas"), groups: [{ ...GROUPS.attributes, nestId: "rolls_attributes" }, { ...GROUPS.skills, nestId: "rolls_skills" }] },
          { nestId: "combat", id: "combat", name: game.i18n.localize("Hitos.Combate"), groups: [{ ...GROUPS.weapons, nestId: "combat_weapons" }, { ...GROUPS.utility, nestId: "combat_utility" }] },
          { nestId: "powers", id: "powers", name: game.i18n.localize("Hitos.Tab.Poderes"), groups: [{ ...GROUPS.powers, nestId: "powers_powers" }] }
        ],
        groups
      };
    }
  }

  const module = game.system;
  module.api = { requiredCoreModuleVersion: "2.0", SystemManager };
  Hooks.call("tokenActionHudSystemReady", module);
}

import { currentGame } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";

const ACTOR_ICONS = {
  character: "systems/hitos/assets/icons/character.svg",
  npc: "systems/hitos/assets/icons/npc.svg",
  organization: "systems/hitos/assets/icons/organization.svg",
  vehicle: "systems/hitos/assets/icons/vehicle.svg"
};

const ITEM_ICONS = {
  item: "systems/hitos/assets/icons/item.svg",
  armor: "systems/hitos/assets/icons/armor.svg",
  weapon: "systems/hitos/assets/icons/weapon.svg",
  poder: "systems/hitos/assets/icons/talent.svg",
  implante: "systems/hitos/assets/icons/implant.svg",
  raza: "systems/hitos/assets/icons/race.svg"
};

export class HitosActor extends Actor {
  /** @override */
  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    const changes = {};
    if (!data.img || data.img === CONST.DEFAULT_TOKEN || data.img === "icons/svg/mystery-man.svg") {
      changes.img = ACTOR_ICONS[this.type] ?? CONST.DEFAULT_TOKEN;
    }
    const game = currentGame();
    if (["character", "npc"].includes(this.type) && !data.prototypeToken?.bar1?.attribute) {
      changes["prototypeToken.bar1.attribute"] = game.tokenBar;
      changes["prototypeToken.displayBars"] = CONST.TOKEN_DISPLAY_MODES.OWNER;
      if (this.type === "character") {
        changes["prototypeToken.actorLink"] = true;
        changes["prototypeToken.disposition"] = CONST.TOKEN_DISPOSITIONS.FRIENDLY;
      }
      if (game.mentalHealth && game.engine === "classic") changes["prototypeToken.bar2.attribute"] = "estabilidadMental";
    }
    // Un personaje nuevo empieza con el Drama propio del juego.
    if (this.type === "character" && data.system?.drama === undefined) {
      changes["system.drama.value"] = game.drama;
      changes["system.drama.max"] = game.drama;
    }
    if (!foundry.utils.isEmpty(changes)) this.updateSource(changes);
  }

  /** Datos disponibles en fórmulas (@for, @combate, @iniciativa…). */
  getRollData() {
    const data = super.getRollData();
    const s = this.system;
    if (s.atributos) for (const [k, v] of Object.entries(s.atributos)) data[k] = toInt(v.value);
    if (s.habilidades) for (const [k, v] of Object.entries(s.habilidades)) data[k] = toInt(v.value);
    if (s.naturalezas) for (const [k, v] of Object.entries(s.naturalezas)) data[k] = toInt(v);
    data.iniciativa = toInt(s.iniciativa);
    data.penalizador = this.rollPenalty();
    return data;
  }

  /** Penalizador general por heridas/estado mental aplicable a cualquier tirada. */
  rollPenalty({ physical = true, social = false } = {}) {
    const s = this.system;
    if (!s.resistencia) return 0;
    if (currentGame().engine === "taura") {
      let p = 0;
      if (physical) p += toInt(s.taura?.penalizacionFisica);
      if (social) p += toInt(s.taura?.penalizacionSocial);
      return p;
    }
    return s.woundPenalty ?? 0;
  }

  /** Puntos dramáticos disponibles. */
  get dramaPoints() {
    return toInt(this.system.drama?.value);
  }

  async spendDrama(amount = 1) {
    if (!this.system.drama) return false;
    const current = this.dramaPoints;
    if (current < amount) return false;
    await this.update({ "system.drama.value": current - amount });
    return true;
  }

  /**
   * Aplica daño físico a este actor según las reglas del juego activo.
   * @param {number} damage      Daño bruto del ataque.
   * @param {object} [options]
   * @param {boolean} [options.ignoreArmor]  No restar la RD.
   * @param {string}  [options.tipo]        Tipo de daño (Taura: A, L, P).
   * @returns {Promise<object>}  Resumen del resultado para mostrarlo en el chat.
   */
  async applyDamage(damage, { ignoreArmor = false, tipo = "" } = {}) {
    const s = this.system;
    damage = toInt(damage);
    if (currentGame().engine === "taura") return this._applyDamageTaura(damage, { ignoreArmor, tipo });
    if (!s.resistencia) return null;
    const rd = ignoreArmor ? 0 : toInt(s.rd);
    const final = Math.max(0, damage - rd);
    const aguante = toInt(s.aguante.value);
    const before = toInt(s.resistencia.value);
    const max = toInt(s.resistencia.max);
    const massive = final > 0 && final >= aguante;
    const after = Math.min(max, before + final);
    await this.update({ "system.resistencia.value": after });
    return { actor: this.name, damage, rd, final, massive, aguante, after, max, status: this.system.resistencia.status };
  }

  async _applyDamageTaura(damage, { ignoreArmor, tipo }) {
    const s = this.system;
    // La PA ya está sumada al Aguante; si el tipo no coincide, solo cuenta la mitad.
    let aguante = toInt(s.aguante.value);
    if (!ignoreArmor && tipo) {
      const armor = this.items.find(i => i.type === "armor" && i.system.equipped && toInt(i.system.rd) === toInt(s.rd));
      if (armor && armor.system.tipo && !armor.system.tipo.includes(tipo)) aguante -= Math.ceil(toInt(s.rd) / 2);
    } else if (ignoreArmor) aguante -= toInt(s.rd);
    aguante = Math.max(1, aguante);
    const t = s.taura;
    const update = {};
    let heridas = 0;
    let fatiga = 0;
    if (damage > aguante) {
      heridas = Math.floor(damage / aguante);
      update["system.taura.salud.value"] = Math.max(0, t.salud.value - heridas);
    } else if (damage > 0) {
      fatiga = 1;
      update["system.taura.fatiga.value"] = Math.max(0, t.fatiga.value - 1);
    }
    if (!foundry.utils.isEmpty(update)) await this.update(update);
    return { actor: this.name, damage, aguante, heridas, fatiga, salud: this.system.taura.salud.value, taura: true };
  }
}

export class HitosItem extends Item {
  /** @override */
  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    if (!data.img || data.img === "icons/svg/item-bag.svg") {
      this.updateSource({ img: ITEM_ICONS[this.type] ?? "icons/svg/item-bag.svg" });
    }
  }

  /** Texto corto que se muestra en las listas de la hoja. */
  get summary() {
    const s = this.system;
    switch (this.type) {
      case "weapon": return [s.damage, s.tipoDanio].filter(Boolean).join(" · ");
      case "armor": return `RD ${s.rd}${s.defensa ? ` · Def +${s.defensa}` : ""}`;
      case "poder": return [s.valor ? String(s.valor) : "", s.dificultad].filter(Boolean).join(" · ");
      case "implante": return s.beneficio;
      case "raza": return s.rasgoComun || s.caracteristica;
      default: return s.quantity > 1 ? `×${s.quantity}` : "";
    }
  }
}

/**
 * En Hitos la Resistencia y la Estabilidad mental cuentan el daño recibido
 * (suben al herirse), así que las barras del token se dibujan invertidas para
 * mostrar lo que queda.
 */
export function defineTokenClass() {
  const Base = CONFIG.Token.objectClass;
  return class HitosToken extends Base {
    _drawBar(number, bar, data) {
      const inverted = ["resistencia", "estabilidadMental"].includes(data?.attribute);
      if (inverted && Number.isFinite(Number(data.max))) {
        data = { ...data, value: Math.max(0, Number(data.max) - Number(data.value)) };
      }
      return super._drawBar(number, bar, data);
    }
  };
}

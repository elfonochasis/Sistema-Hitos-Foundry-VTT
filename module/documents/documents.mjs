import { currentGame, currentGameId, mentalHealthEnabled } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";
import { isResponsibleGM } from "../socket.mjs";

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

/** Anillo dinámico del token con los colores del juego activo. */
export function ringData() {
  const c = CONFIG.HITOS.diceColors[currentGame().theme] ?? CONFIG.HITOS.diceColors.core;
  return { enabled: true, colors: { ring: c.ring, background: c.ringBg } };
}

/**
 * Pone el anillo del juego activo a los actores y tokens que ya existían.
 * @param {object} [opts]
 * @param {object} [opts.previous]  Colores del juego anterior: los anillos con esos colores pasan a los del juego nuevo.
 * @param {boolean} [opts.enable=true]  Activa el anillo en los que no lo tienen.
 * @returns {Promise<number>} Número de documentos actualizados.
 */
export async function applyRingsToWorld({ previous = null, enable = true } = {}) {
  if (!game.user.isGM) return 0;
  const ring = ringData();
  const same = (c, o) => String(c?.ring ?? "").toLowerCase() === String(o?.ring ?? "").toLowerCase()
    && String(c?.background ?? "").toLowerCase() === String(o?.background ?? "").toLowerCase();
  const needs = r => (enable && !r?.enabled) || (previous && r?.enabled && same(r.colors, previous) && !same(r.colors, ring.colors));
  let n = 0;
  const actorUpdates = game.actors
    .filter(a => a.type !== "organization" && needs(a.prototypeToken.ring))
    .map(a => ({ _id: a.id, "prototypeToken.ring.enabled": true, "prototypeToken.ring.colors": ring.colors }));
  if (actorUpdates.length) await Actor.implementation.updateDocuments(actorUpdates);
  n += actorUpdates.length;
  for (const scene of game.scenes) {
    const updates = scene.tokens
      .filter(t => t.actor?.type !== "organization" && needs(t.ring))
      .map(t => ({ _id: t.id, "ring.enabled": true, "ring.colors": ring.colors }));
    if (updates.length) await scene.updateEmbeddedDocuments("Token", updates);
    n += updates.length;
  }
  return n;
}

export class HitosActor extends Actor {
  /** @override */
  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    const changes = {};
    if (!data.img || data.img === CONST.DEFAULT_TOKEN || data.img === "icons/svg/mystery-man.svg") {
      changes.img = ACTOR_ICONS[this.type] ?? CONST.DEFAULT_TOKEN;
    }
    const game_ = currentGame();
    if (["character", "npc"].includes(this.type) && !data.prototypeToken?.bar1?.attribute) {
      changes["prototypeToken.bar1.attribute"] = game_.tokenBar;
      changes["prototypeToken.displayBars"] = CONST.TOKEN_DISPLAY_MODES.OWNER;
      if (this.type === "character") {
        changes["prototypeToken.actorLink"] = true;
        changes["prototypeToken.disposition"] = CONST.TOKEN_DISPOSITIONS.FRIENDLY;
      }
      if (game_.mentalHealth && game_.engine === "classic") changes["prototypeToken.bar2.attribute"] = "estabilidadMental";
    }
    if (this.type === "vehicle" && !data.prototypeToken?.bar1?.attribute) {
      changes["prototypeToken.bar1.attribute"] = "resistencia";
      changes["prototypeToken.displayBars"] = CONST.TOKEN_DISPLAY_MODES.OWNER;
    }
    if (game.settings.get("hitos", "tokenRings") && !data.prototypeToken?.ring?.enabled && this.type !== "organization") {
      changes["prototypeToken.ring"] = ringData();
    }
    // Un personaje nuevo empieza con el Drama propio del juego.
    if (this.type === "character" && data.system?.drama === undefined) {
      changes["system.drama.value"] = game_.drama;
      changes["system.drama.max"] = game_.drama;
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
    if (this.type === "vehicle") return toInt(s.resistencia.mod);
    if (currentGame().engine === "taura") {
      let p = 0;
      if (physical) p += toInt(s.taura?.penalizacionFisica);
      if (social) p += toInt(s.taura?.penalizacionSocial);
      return p;
    }
    let p = s.woundPenalty ?? 0;
    // Trauma Unit: la ciberneurosis penaliza cualquier acción y, aún más, las situaciones sociales.
    // (La penalización social es situacional: la indica la hoja y la aplica el director.)
    if (currentGameId() === "traumaunit" && s.humanidad) p += toInt(s.humanidad.mod);
    return p;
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

  /** Añade un aspecto temporal (si no existe ya). */
  async addEstado(nombre) {
    if (!this.system.estados || !nombre) return;
    const list = foundry.utils.deepClone(this.system._source.estados ?? []);
    if (list.some(e => e.nombre === nombre)) return;
    list.push({ nombre, spent: false });
    return this.update({ "system.estados": list });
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
    if (this.type === "vehicle") return this._applyDamageVehicle(damage, { ignoreArmor });
    if (currentGame().engine === "taura") return this._applyDamageTaura(damage, { ignoreArmor, tipo });
    if (!s.resistencia) return null;
    const rd = ignoreArmor ? 0 : toInt(s.rd);
    const final = Math.max(0, damage - rd);
    const aguante = toInt(s.aguante.value);
    const before = toInt(s.resistencia.value);
    const max = toInt(s.resistencia.max);
    const massive = final > 0 && final >= aguante;
    const after = Math.min(max, before + final);
    const update = { "system.resistencia.value": after };
    // Un moribundo estabilizado vuelve a tirar si sufre más daño.
    if (final > 0 && this.getFlag("hitos", "estabilizado")) update["flags.hitos.estabilizado"] = false;
    await this.update(update);
    return { actor: this.name, damage, rd, final, massive, aguante, after, max, status: this.system.resistencia.status };
  }

  /** Vehículos: el daño se resta del blindaje y se acumula en la Integridad. */
  async _applyDamageVehicle(damage, { ignoreArmor }) {
    const s = this.system;
    const rd = ignoreArmor ? 0 : toInt(s.rd);
    const final = Math.max(0, damage - rd);
    const aguante = toInt(s.aguante);
    const max = toInt(s.resistencia.max);
    const after = Math.min(max, toInt(s.resistencia.value) + final);
    await this.update({ "system.resistencia.value": after });
    return { actor: this.name, damage, rd, final, massive: final > 0 && final >= aguante, aguante, after, max, status: this.system.resistencia.status, vehicle: true };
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

  /* -------------------------------------------- */
  /*  Estados automáticos del token               */
  /* -------------------------------------------- */

  /** Estados que corresponden a la salud actual. */
  get desiredStatuses() {
    const s = this.system;
    const out = new Set();
    if (this.type === "vehicle") {
      const st = s.resistencia?.state;
      if (st === "danado") out.add("hitos-vehiculoDanado");
      else if (st === "deteriorado") out.add("hitos-vehiculoDeteriorado");
      else if (st === "siniestro") out.add("hitos-siniestro");
      return out;
    }
    if (!s.resistencia) return out;
    const st = s.resistencia.state;
    if (["herido", "incapacitado", "moribundo"].includes(st)) out.add(`hitos-${st}`);
    if (mentalHealthEnabled() && currentGame().engine !== "taura") {
      const m = s.estabilidadMental?.state;
      if (["alterado", "trastornado", "enloquecido"].includes(m)) out.add(`hitos-${m}`);
    }
    if (s.taura?.intoxicado && currentGame().engine === "taura") out.add("hitos-intoxicado");
    return out;
  }

  /** Sincroniza los estados del token con la salud (solo el director activo). */
  async syncStatuses() {
    if (!game.settings.get("hitos", "autoStatus") || !isResponsibleGM()) return;
    const want = this.desiredStatuses;
    for (const key of Object.keys(CONFIG.HITOS.statuses)) {
      const id = `hitos-${key}`;
      const active = want.has(id);
      if (this.statuses.has(id) !== active) await this.toggleStatusEffect(id, { active });
    }
  }

  /** @override */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if (foundry.utils.hasProperty(changed, "system")) this.syncStatuses();
    // Trauma Unit: aviso de ciberneurosis cuando el Transhumanismo alcanza la Humanidad.
    if (currentGameId() === "traumaunit" && this.type === "character" && userId === game.user.id) this._checkCyberpsychosis();
  }

  _checkCyberpsychosis() {
    const h = this.system.humanidad;
    if (!h) return;
    const previous = this.getFlag("hitos", "ciberneurosis") || "cuerdo";
    if (h.estado === previous) return;
    this.setFlag("hitos", "ciberneurosis", h.estado);
    const worse = ["cuerdo", "alterado", "inestable", "grave", "perdido"].indexOf(h.estado) > ["cuerdo", "alterado", "inestable", "grave", "perdido"].indexOf(previous);
    ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      whisper: game.users.filter(u => u.isGM || this.testUserPermission(u, "OWNER")).map(u => u.id),
      content: `<div class="hitos-card hitos-theme-traumaunit ${worse ? "is-fumble" : ""}"><header class="hitos-card__head"><h3><i class="fa-solid fa-microchip"></i> ${game.i18n.localize("Hitos.Ciberneurosis.Titulo")}</h3>
        <span class="hitos-card__sub">${this.name} · ${game.i18n.localize(`Hitos.Ciberneurosis.${h.estado}`)}</span></header>
        <p class="hitos-card__note">${game.i18n.format("Hitos.Ciberneurosis.Indices", { h: h.value, t: h.transhumanismo })}</p>
        <p class="hitos-card__note">${game.i18n.localize(`Hitos.Ciberneurosis.Efecto.${h.estado}`)}</p></div>`
    });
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

  /** @override */
  _onCreate(data, options, userId) {
    super._onCreate(data, options, userId);
    if (this.type === "implante" && this.parent?.type === "character" && userId === game.user.id) this.parent._checkCyberpsychosis?.();
  }

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
    // Precio numérico deducido del texto («150 créditos», «1.200 €») si no se ha puesto a mano.
    if ("precioNum" in this.system && !this.system.precioNum && this.system.price) {
      const m = String(this.system.price).replace(/(\d)[.\s](?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/);
      if (m) this.system.precioNum = Number(m[0].replace(",", "."));
    }
  }

  /** Publica en el chat una tarjeta con la imagen, el resumen y la descripción del objeto (#40). */
  async toChat({ rollMode = null } = {}) {
    const TE = foundry.applications.ux.TextEditor.implementation;
    const content = await foundry.applications.handlebars.renderTemplate("systems/hitos/templates/chat/item-card.hbs", {
      item: this, summary: this.summary, uses: this.uses, theme: currentGame().theme,
      typeLabel: game.i18n.localize(`TYPES.Item.${this.type}`),
      description: await TE.enrichHTML(this.system.description ?? "", { relativeTo: this, secrets: this.isOwner })
    });
    const data = { content, speaker: ChatMessage.getSpeaker({ actor: this.actor }), flags: { hitos: { itemUuid: this.uuid } } };
    const { applyVisibility } = await import("../dice/dice.mjs");
    applyVisibility(data, rollMode);
    return ChatMessage.create(data);
  }

  /** Munición o cargas restantes (null si el objeto no las cuenta). */
  get uses() {
    const u = this.system.usos;
    return u && toInt(u.max) > 0 ? { value: toInt(u.value), max: toInt(u.max) } : null;
  }

  /** Gasta usos (munición, cargas). Devuelve false si no quedan. */
  async spendUse(n = 1) {
    const u = this.uses;
    if (!u) return true;
    if (u.value < n) {
      ui.notifications.warn(game.i18n.format("Hitos.Usos.SinUsos", { name: this.name }));
      return false;
    }
    await this.update({ "system.usos.value": u.value - n });
    return true;
  }

  /** Texto corto que se muestra en las listas de la hoja. */
  get summary() {
    const s = this.system;
    switch (this.type) {
      case "weapon": return [s.damage, s.tipoDanio].filter(Boolean).join(" · ");
      case "armor": return `RD ${s.rd}${s.defensa ? ` · Def +${s.defensa}` : ""}`;
      case "poder": {
        if (s.categoria === "treta") return `${game.i18n.localize("Hitos.Treta.Maestria")} ${s.maestria}`;
        const prog = toInt(s.exitos?.max) > 1 ? `${toInt(s.exitos.value)}/${toInt(s.exitos.max)} ✓` : "";
        return [s.valor ? String(s.valor) : "", s.dificultad, prog].filter(Boolean).join(" · ");
      }
      case "implante": return s.beneficio;
      case "raza": return s.rasgoComun || s.caracteristica;
      default: return s.quantity > 1 ? `×${s.quantity}` : "";
    }
  }
}

/** Efectos activos: los de armas y armaduras solo cuentan si están equipadas. */
export class HitosActiveEffect extends ActiveEffect {
  get isSuppressed() {
    const item = this.parent;
    if (item instanceof Item && ["armor", "weapon"].includes(item.type) && item.system.equipped === false) return true;
    return super.isSuppressed;
  }
}

/** Combate: desempate por Reflejos y secuaces que comparten iniciativa. */
export class HitosCombat extends Combat {
  _sortCombatants(a, b) {
    const ia = Number.isNumeric(a.initiative) ? a.initiative : -Infinity;
    const ib = Number.isNumeric(b.initiative) ? b.initiative : -Infinity;
    if (ib !== ia) return ib - ia;
    const ra = toInt(a.actor?.system?.atributos?.ref?.value);
    const rb = toInt(b.actor?.system?.atributos?.ref?.value);
    if (rb !== ra) return rb - ra;
    // A igualdad, los personajes jugadores actúan antes.
    if (a.hasPlayerOwner !== b.hasPlayerOwner) return a.hasPlayerOwner ? -1 : 1;
    return (a.tokenId ?? a.id) > (b.tokenId ?? b.id) ? 1 : -1;
  }

  /** Los secuaces de un mismo PNJ tiran una sola vez y comparten resultado. */
  async rollInitiative(ids, options = {}) {
    ids = typeof ids === "string" ? [ids] : Array.from(ids);
    if (!game.settings.get("hitos", "groupMinions")) return super.rollInitiative(ids, options);
    const leaders = new Map();
    const followers = [];
    for (const id of ids) {
      const c = this.combatants.get(id);
      const key = c?.actor?.system?.secuaz ? c.actorId : null;
      if (key && leaders.has(key)) followers.push([id, leaders.get(key)]);
      else {
        if (key) leaders.set(key, id);
      }
    }
    const toRoll = ids.filter(id => !followers.some(([f]) => f === id));
    await super.rollInitiative(toRoll, options);
    const updates = followers.map(([id, leader]) => ({ _id: id, initiative: this.combatants.get(leader)?.initiative }));
    if (updates.length) await this.updateEmbeddedDocuments("Combatant", updates);
    return this;
  }
}

/**
 * En Hitos la Resistencia y la Estabilidad mental cuentan el daño recibido
 * (suben al herirse), así que las barras del token se dibujan invertidas para
 * mostrar lo que queda, coloreadas por estado de salud y con marcas en los umbrales.
 */
export function defineTokenClass() {
  const Base = CONFIG.Token.objectClass;
  const COLORS = { ok: 0x4caf50, warn: 0xe0c341, bad: 0xe07b24, dead: 0xc62828 };
  return class HitosToken extends Base {
    _drawBar(number, bar, data) {
      const attr = data?.attribute;
      const inverted = ["resistencia", "estabilidadMental"].includes(attr);
      const max = Number(data?.max);
      if (!inverted || !Number.isFinite(max) || max <= 0) return super._drawBar(number, bar, data);
      const damage = Math.clamp(Number(data.value) || 0, 0, max);
      const result = super._drawBar(number, bar, { ...data, value: max - damage });
      try {
        const s = this.actor?.system;
        const step = attr === "resistencia" ? toInt(this.actor?.type === "vehicle" ? s?.aguante : s?.aguante?.value) : toInt(s?.entereza?.value);
        if (!step) return result;
        const bounds = bar.getLocalBounds();
        const w = bounds.width - 2;
        const h = bounds.height - 2;
        const pct = (max - damage) / max;
        const color = damage < step ? COLORS.ok : damage < 2 * step ? COLORS.warn : damage < max ? COLORS.bad : COLORS.dead;
        if (pct > 0) bar.beginFill(color, 1).drawRoundedRect(1, 1, Math.max(0, pct * w), h, 2).endFill();
        // Marcas de umbral (herido / incapacitado).
        bar.lineStyle(1, 0x000000, 0.9);
        for (const t of [step, 2 * step]) {
          if (t >= max) continue;
          const x = 1 + ((max - t) / max) * w;
          bar.moveTo(x, 1).lineTo(x, 1 + h);
        }
      } catch (err) { /* el dibujo base es suficiente */ }
      return result;
    }
  };
}

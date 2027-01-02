/**
 * Mecánica de dados de Hitos: se tiran 3d10 y se usa el dado central (C).
 * El daño se calcula a partir de la misma tirada con las letras m (menor),
 * C (central) y M (mayor).
 */
import { currentGame, currentGameId, skillLabel, mentalHealthEnabled } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";
import { emitSocket, updateAsGM } from "../socket.mjs";

const SYSTEM = "hitos";
const CARD = "systems/hitos/templates/chat/roll-card.hbs";
const { DialogV2 } = foundry.applications.api;
const renderTemplate = foundry.applications.handlebars.renderTemplate;

/* -------------------------------------------- */
/*  Utilidades                                  */
/* -------------------------------------------- */

/** Colorset de Dice So Nice! del juego activo. */
export function diceAppearance() {
  return { colorset: `hitos-${currentGame().theme}`, system: "standard" };
}

/** Tira Nd10 con la apariencia del juego (Dice So Nice!) y devuelve los resultados. */
async function rollD10(n) {
  const roll = new Roll(`${n}d10`);
  const die = roll.dice?.[0];
  if (die) die.options = { ...(die.options ?? {}), appearance: diceAppearance() };
  await roll.evaluate();
  return { roll, values: roll.dice[0].results.map(r => r.result) };
}

/** Tira 3d10 y devuelve los dados ordenados. */
export async function roll3d10() {
  const { roll, values } = await rollD10(3);
  return { roll, dice: values.sort((a, b) => a - b) };
}

/** Crítico (doble o triple 10) y pifia (doble o triple 1). */
export function critInfo(dice) {
  const tens = dice.filter(d => d === 10).length;
  const ones = dice.filter(d => d === 1).length;
  const realism = game.settings.get(SYSTEM, "realisticCrits");
  const min = realism ? 3 : 2;
  return {
    critical: tens >= min,
    fumble: ones >= min && tens < min,
    multiplier: tens >= min ? tens : 1,
    level: tens >= min ? (tens === 3 ? 3 : 2) : ones >= min ? -(ones === 3 ? 3 : 2) : 0
  };
}

/** Normaliza una fórmula de daño: «m+C+M» → «mCM», «C + 2d» → «C+2d». */
function normalizeDamage(formula) {
  let f = String(formula ?? "").trim().split(/\s*(?:,|\so\s|\/)\s*/)[0].replace(/\s+/g, "");
  f = f.replace(/([mCM])\+(?=[mCM])/g, "$1");
  return f;
}

/**
 * Sube o baja niveles de daño siguiendo la escalera de Hitos
 * (0, 1, m, C, M, mM, CM, mCM, mCM+1d, mCM+2d…). Lo que no se reconoce se deja igual.
 */
export function shiftDamage(formula, levels) {
  levels = toInt(levels);
  if (!levels) return formula;
  const ladder = CONFIG.HITOS.damageLadder;
  const f = normalizeDamage(formula);
  const m = f.match(/^(mCM|mM|CM|0|1|m|C|M)(?:\+(\d+)d)?(.*)$/);
  if (!m) return formula;
  let index = ladder.indexOf(m[1]) + (m[2] ? toInt(m[2]) : 0);
  index = Math.max(0, index + levels);
  const base = index < ladder.length ? ladder[index] : `mCM+${index - ladder.length + 1}d`;
  return `${base}${m[3] ?? ""}`;
}

/**
 * Evalúa una fórmula de daño de Hitos: «m», «C», «M», «mM», «m+M», «CM+2»,
 * «mCM+1d» (dados de daño adicionales), «1»… Si la fórmula ofrece alternativas
 * («CoM», «m, C o M») se usa la primera.
 * @returns {Promise<{total:number, extra:number[], parts:string}>}
 */
export async function evalDamage(formula, dice, { M = null } = {}) {
  let f = String(formula ?? "").trim();
  if (!f) return { total: 0, extra: [], parts: "" };
  f = f.split(/\s*(?:,|\so\s|\/)\s*/)[0];             // «m, C o M» → «m»; «C/M» → «C»
  f = f.replace(/([mCM])o([mCM])/g, "$1");           // «moC» → «m»
  const values = { m: dice[0], C: dice[1], M: M ?? dice[2] };
  let total = 0;
  const extra = [];
  const parts = [];
  const re = /([+-]?)\s*(?:(\d+)\s*d(?:10)?|([mCM]+)|(\d+))/g;
  let match;
  while ((match = re.exec(f))) {
    const sign = match[1] === "-" ? -1 : 1;
    if (match[2]) {
      const n = Number(match[2]);
      const { values: vals } = await rollD10(n);
      extra.push(...vals);
      total += sign * vals.reduce((a, b) => a + b, 0);
      parts.push(`${sign < 0 ? "−" : ""}${n}d[${vals.join(",")}]`);
    } else if (match[3]) {
      for (const ch of match[3]) {
        total += sign * values[ch];
        parts.push(`${ch}(${values[ch]})`);
      }
    } else if (match[4]) {
      total += sign * Number(match[4]);
      parts.push(`${sign < 0 ? "−" : "+"}${match[4]}`);
    }
  }
  return { total, extra, parts: parts.join(" ") };
}

/** Aplica el modo de visibilidad del chat (v14) o el modo de tirada (v13). */
export function applyVisibility(data, mode = null) {
  const CM = foundry.documents.ChatMessage;
  mode ||= currentRollMode();
  if (typeof CM.applyMode === "function") return CM.applyMode(data, mode);
  return CM.applyRollMode(data, mode); // v13:
}

function currentRollMode() {
  try { return game.settings.get("core", "messageMode"); } catch (e) { /* v13 */ }
  return game.settings.get("core", "rollMode"); // v13:
}

/** Lista de modos de tirada con su etiqueta. */
function rollModes() {
  const modes = CONFIG.ChatMessage?.modes ?? CONFIG.Dice.rollModes ?? {}; // v13:
  return Object.entries(modes).map(([key, v]) => ({ key, label: game.i18n.localize(typeof v === "string" ? v : v.label) }));
}

/** Suma los dados repetidos (activación positiva). */
function positiveValue(dice) {
  const counts = new Map();
  for (const d of dice) counts.set(d, (counts.get(d) ?? 0) + 1);
  return Math.max(...Array.from(counts, ([v, c]) => v * c));
}

/** Los dados repetidos cuentan como negativos (activación negativa). */
function negativeValue(dice) {
  const counts = new Map();
  for (const d of dice) counts.set(d, (counts.get(d) ?? 0) + 1);
  return Math.min(...Array.from(counts, ([v, c]) => (c > 1 ? -v : v)));
}

/** Actor por defecto para el usuario: el token controlado o su personaje. */
export function defaultActor() {
  return canvas.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
}

/** Objetivos marcados con su Defensa. */
function targetList(unaware = false) {
  return Array.from(game.user.targets ?? []).map(t => {
    const actor = t.actor;
    if (!actor) return null;
    const d = actor.system?.defensa ?? {};
    const vehicle = actor.type === "vehicle";
    return {
      name: t.name, uuid: actor.uuid, tokenUuid: t.document.uuid, vehicle,
      defensa: toInt(unaware ? d.des : d.normal),
      img: t.document.texture?.src ?? actor.img
    };
  }).filter(Boolean);
}

/* -------------------------------------------- */
/*  Diálogo previo a la tirada                  */
/* -------------------------------------------- */

/**
 * Pide las opciones de la tirada. Atajos: Mayús tira sin diálogo; Alt tira sin
 * diálogo activando un aspecto a favor (gasta un punto dramático).
 */
async function rollDialog({ title, actor, attribute = null, showAttribute = true, showNature = false, defaultNature = "",
  showUnaware = false, physical = true, difficulty = null, event = null, tretas = null, extraHtml = "" }) {
  const g = currentGame();
  const defaults = {
    atributo: attribute ?? "ref", naturaleza: defaultNature, modificador: 0, dificultad: difficulty ?? "",
    aspecto: "", penalizar: true, fisica: physical, social: attribute === "vol", rollMode: currentRollMode(), tretas: []
  };
  if (event?.shiftKey) return defaults;
  if (event?.altKey) return { ...defaults, aspecto: "positive", gastar: true };

  const attrs = Object.entries(actor.system.atributos ?? {}).map(([key, a]) => ({
    key, label: `${game.i18n.localize(a.label)} (${toInt(a.value)})`, selected: key === attribute
  }));
  const natures = ["disciplina", "impetu", "cautela"].map(key => ({
    key, label: `${game.i18n.localize(`Hitos.Naturaleza.${key}`)} (${toInt(actor.system.naturalezas?.[key])})`, selected: key === defaultNature
  }));
  const difficulties = Object.entries(CONFIG.HITOS.difficulties).map(([v, label]) => ({ value: v, label: `${game.i18n.localize(label)} (${v})` }));
  const content = await renderTemplate("systems/hitos/templates/chat/roll-dialog.hbs", {
    attrs, natures, showAttribute, showNature, showUnaware, difficulties, difficulty,
    knownDifficulty: difficulty !== null && difficulty !== "" && CONFIG.HITOS.difficulties[difficulty],
    taura: g.engine === "taura", physical, social: attribute === "vol",
    penalty: actor.rollPenalty?.() ?? 0, drama: actor.dramaPoints ?? 0,
    rollModes: rollModes(), rollMode: currentRollMode(), tretas, maestria: Math.floor(toInt(actor.system.atributos?.ref?.value) / 2),
    extraHtml
  });
  return DialogV2.wait({
    window: { title, icon: "fa-solid fa-dice-d10" },
    classes: ["hitos", "hitos-dialog", `hitos-theme-${g.theme}`],
    position: { width: 420 },
    content,
    rejectClose: false,
    buttons: [{
      action: "roll",
      label: game.i18n.localize("Hitos.Roll.Tirar"),
      icon: "fa-solid fa-dice",
      default: true,
      callback: (ev, button) => {
        const form = button.form;
        const fd = new foundry.applications.ux.FormDataExtended(form).object;
        fd.tretas = Array.from(form.querySelectorAll("input[name=treta]:checked")).map(i => i.value);
        if (fd.dificultadLibre !== "" && fd.dificultadLibre !== null && fd.dificultadLibre !== undefined) fd.dificultad = fd.dificultadLibre;
        return fd;
      }
    }]
  });
}

/* -------------------------------------------- */
/*  Tiradas                                     */
/* -------------------------------------------- */

/**
 * Tirada genérica.
 * @param {Actor} actor
 * @param {object} cfg
 * @param {string} cfg.title         Título de la tarjeta.
 * @param {Array<{label:string,value:number}>} cfg.mods   Modificadores fijos.
 * @param {object} [cfg.weapon]      Arma usada (para el daño).
 * @param {boolean} [cfg.attack]     Es un ataque (compara con la Defensa de los objetivos).
 * @param {number|string} [cfg.difficulty]  Dificultad a superar.
 * @param {string} [cfg.aspect]      "positive" / "negative": aspecto activado antes de tirar.
 */
export async function performRoll(actor, { title, subtitle = "", mods = [], weapon = null, attack = false, unaware = false,
  difficulty = null, aspect = "", rollMode = null, extra = {}, notes = [] }) {
  const { roll, dice } = await roll3d10();
  const crit = critInfo(dice);
  const modTotal = mods.reduce((a, m) => a + toInt(m.value), 0);
  let value = dice[1];
  if (aspect === "positive") value = positiveValue(dice);
  else if (aspect === "negative") value = negativeValue(dice);
  const total = value + modTotal;

  let damage = null;
  let vehicleDamage = null;
  const targets = attack ? targetList(unaware) : [];
  if (weapon) {
    damage = await computeDamage(actor, weapon, dice, crit, { M: aspect === "positive" ? value : null });
    if (targets.some(t => t.vehicle)) {
      vehicleDamage = await computeDamage(actor, { ...weapon, damage: shiftDamage(weapon.damage, -1) }, dice, crit, { M: aspect === "positive" ? value : null });
    }
  }
  for (const t of targets) t.hit = !crit.fumble && (crit.critical || total >= t.defensa);

  const dif = difficulty === "" || difficulty === null || difficulty === undefined ? null : toInt(difficulty);
  let success = dif === null ? null : !crit.fumble && (crit.critical || total >= dif);
  // Prueba enfrentada empatada: hay tablas si la acción lo admite; si no, se repiten las tiradas (Guía Genérica).
  if (extra.opposed && !crit.critical && !crit.fumble && total === toInt(extra.opposed.total)) {
    success = null;
    notes = [...notes, game.i18n.localize("Hitos.Enfrentada.Empate")];
  }

  const flags = {
    actorUuid: actor.uuid,
    title, subtitle, dice, mods, total, modTotal, value,
    weapon: weapon ? { name: weapon.name, damage: weapon.damage, kind: weapon.kind, tipo: weapon.tipo ?? "", bonus: damage?.bonus ?? 0 } : null,
    damage, vehicleDamage, targets, target: targets.length === 1 ? targets[0] : null, attack, game: currentGameId(),
    crit, difficulty: dif, success, margin: dif === null ? null : total - dif,
    aspect, notes, ...extra
  };
  return postCard(actor, flags, roll, null, rollMode);
}

/** Calcula el daño de un arma con los dados de la tirada. */
export async function computeDamage(actor, weapon, dice, crit, { M = null } = {}) {
  const s = actor.system;
  const kind = weapon.kind || "cuerpo";
  const bonus = weapon.bonus ?? toInt(s.danio?.[kind]);
  const base = await evalDamage(weapon.damage, dice, { M });
  const raw = Math.max(0, base.total + bonus);
  const total = raw * (crit?.multiplier ?? 1);
  return { formula: weapon.damage, base: base.total, parts: base.parts, extra: base.extra, bonus, multiplier: crit?.multiplier ?? 1, total, tipo: weapon.tipo ?? "" };
}

async function postCard(actor, flags, roll, speaker = null, rollMode = null) {
  const g = currentGame();
  flags.theme = g.theme;
  flags.dieLabels = labelDice(flags.dice, flags.aspect);
  const content = await renderTemplate(CARD, { ...flags, isGM: game.user.isGM, engine: g.engine });
  const data = applyVisibility({
    speaker: speaker ?? ChatMessage.getSpeaker({ actor }),
    content,
    rolls: roll ? [roll] : [],
    sound: CONFIG.sounds.dice,
    flags: { [SYSTEM]: flags }
  }, rollMode);
  return ChatMessage.create(data);
}

function labelDice(dice, aspect = "") {
  return dice.map((d, i) => ({
    value: d, letter: ["m", "C", "M"][i],
    central: aspect ? (aspect === "positive" ? i === 2 : i === 0) : i === 1
  }));
}

/** Penalizadores por heridas, modificador libre y bonificaciones. */
function pushPenalties(actor, mods, opts = {}) {
  if (opts.penalizar !== false && opts.penalizar !== "false") {
    const g = currentGame();
    const s = actor.system;
    if (g.engine === "taura") {
      if (opts.fisica && toInt(s.taura?.penalizacionFisica)) mods.push({ label: game.i18n.localize("Hitos.Taura.Salud"), value: toInt(s.taura.penalizacionFisica) });
      if (opts.social && toInt(s.taura?.penalizacionSocial)) mods.push({ label: game.i18n.localize("Hitos.Taura.Cordura"), value: toInt(s.taura.penalizacionSocial) });
    } else if (s.resistencia) {
      if (toInt(s.resistencia.mod)) mods.push({ label: game.i18n.localize(actor.type === "vehicle" ? "Hitos.Vehiculo.Integridad" : "Hitos.Resistencia"), value: toInt(s.resistencia.mod) });
      if (mentalHealthEnabled() && toInt(s.estabilidadMental?.mod)) mods.push({ label: game.i18n.localize("Hitos.EstabilidadMental"), value: toInt(s.estabilidadMental.mod) });
      if (currentGameId() === "traumaunit" && toInt(s.humanidad?.mod)) mods.push({ label: game.i18n.localize("Hitos.Ciberneurosis.Titulo"), value: toInt(s.humanidad.mod) });
    }
  }
  if (toInt(opts.modificador)) mods.push({ label: game.i18n.localize("Hitos.Roll.Modificador"), value: toInt(opts.modificador) });
}

/** Gasta el punto dramático de un aspecto activado antes de tirar. */
async function payAspect(actor, opts) {
  if (opts.aspecto !== "positive" || !opts.gastar) return true;
  const ok = await actor.spendDrama(1);
  if (!ok) ui.notifications.warn(game.i18n.localize("Hitos.Aspecto.SinPuntos"));
  return ok;
}

/** Organizaciones del mundo en las que figura el actor como miembro. */
export function organizationsOf(actor) {
  if (!actor || !game.actors) return [];
  const ids = new Set([actor.uuid, actor.id, actor.token?.actor?.uuid, game.actors.get(actor.id)?.uuid].filter(Boolean));
  return game.actors.filter(a => a.type === "organization" && (a.system.miembros ?? []).some(m => ids.has(m.uuid)));
}

/** Selector para sumar un atributo de organización a la tirada (Guía Genérica, cap. 10). */
function orgSelect(orgs) {
  if (!orgs.length) return "";
  const opts = orgs.flatMap(o => Object.entries(o.system.atributos).map(([k, a]) =>
    `<option value="${o.id}.${k}">${o.name}: ${game.i18n.localize(a.label)} (${toInt(a.value)})${a.concept ? ` · ${a.concept}` : ""}</option>`));
  return `<div class="form-group"><label>${game.i18n.localize("Hitos.Org.Sumar")}</label><select name="organizacion"><option value="">—</option>${opts.join("")}</select></div>`;
}

/** Tirada de característica + habilidad (o característica + naturaleza en Taura). */
export async function rollCheck(actor, { skill = null, extra = null, attribute = null, title = null, difficulty = null, event = null } = {}) {
  const g = currentGame();
  const s = actor.system;
  let skillValue = 0;
  let skillName = "";
  if (skill) {
    const sk = s.habilidades?.[skill];
    skillValue = toInt(sk?.value);
    skillName = sk?.concept ? `${sk.concept}` : game.i18n.localize(skillLabel(skill) || sk?.label || skill);
    if (skill.startsWith("adicional")) skillName = sk?.label || skill;
  } else if (extra !== null) {
    const ex = s.habilidadesExtra[extra];
    skillValue = toInt(ex?.valor);
    skillName = ex?.nombre || "—";
  }
  const header = title ?? (skillName || game.i18n.localize(s.atributos?.[attribute]?.label ?? ""));
  const attrDefault = attribute ?? defaultAttribute(skill);
  const orgs = organizationsOf(actor);
  const opts = await rollDialog({
    title: header, actor, attribute: attrDefault, difficulty, event,
    showNature: g.engine === "taura", physical: ["for", "ref"].includes(attrDefault),
    extraHtml: orgSelect(orgs)
  });
  if (!opts) return;
  if (!(await payAspect(actor, opts))) return;
  const attrKey = opts.atributo;
  const attr = s.atributos[attrKey];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (skillName && skillValue) mods.push({ label: skillName, value: skillValue });
  if (opts.organizacion) {
    const [orgId, key] = String(opts.organizacion).split(".");
    const org = orgs.find(o => o.id === orgId);
    const a = org?.system.atributos?.[key];
    if (a) mods.push({ label: `${org.name}: ${a.concept || game.i18n.localize(a.label)}`, value: toInt(a.value) });
  }
  if (g.engine === "taura" && opts.naturaleza) {
    mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  }
  pushPenalties(actor, mods, opts);
  return performRoll(actor, {
    title: header, subtitle: game.i18n.localize(attr.label), mods,
    difficulty: opts.dificultad, aspect: opts.aspecto, rollMode: opts.rollMode
  });
}

/** Tirada de una característica sola (o de Aguante / Entereza). */
export async function rollStat(actor, key, { event = null, difficulty = null } = {}) {
  const s = actor.system;
  if (s.atributos?.[key]) {
    return rollCheck(actor, { attribute: key, title: game.i18n.localize(s.atributos[key].label), event, difficulty });
  }
  const raw = foundry.utils.getProperty(s, key);
  const value = toInt(typeof raw === "object" ? raw?.value : raw);
  const label = game.i18n.localize(foundry.utils.getProperty(s, `${key}.label`) ?? `Hitos.${key.charAt(0).toUpperCase()}${key.slice(1)}`);
  const opts = await rollDialog({ title: label, actor, showAttribute: false, difficulty, event, physical: key === "aguante" });
  if (!opts) return;
  if (!(await payAspect(actor, opts))) return;
  const mods = [{ label, value }];
  if (toInt(opts.modificador)) mods.push({ label: game.i18n.localize("Hitos.Roll.Modificador"), value: toInt(opts.modificador) });
  return performRoll(actor, { title: label, mods, difficulty: opts.dificultad, aspect: opts.aspecto, rollMode: opts.rollMode });
}

/** Tretas disponibles para un arma (Taura): las del actor de la escuela adecuada y las maniobras generales. */
function availableTretas(actor) {
  return actor.items.filter(i => i.type === "poder" && i.system.categoria === "treta")
    .map(i => ({ id: i.id, name: i.name, maestria: toInt(i.system.maestria), beneficio: i.system.beneficio, perjuicio: i.system.perjuicio, escuela: i.system.escuela }))
    .sort((a, b) => a.maestria - b.maestria || a.name.localeCompare(b.name));
}

/** Tirada de ataque con un arma. */
export async function rollAttack(actor, item, { event = null } = {}) {
  const g = currentGame();
  const s = actor.system;
  const w = item.system;
  const tretas = g.engine === "taura" ? availableTretas(actor) : null;
  const opts = await rollDialog({
    title: `${game.i18n.localize("Hitos.Ataque")}: ${item.name}`, actor, attribute: "ref", event,
    showNature: g.engine === "taura", showUnaware: true, physical: true, tretas: tretas?.length ? tretas : null
  });
  if (!opts) return;

  // Tretas: la suma de Maestría no puede superar la mitad de los Reflejos; las de Maestría 4-5 cuestan Drama.
  const chosen = (tretas ?? []).filter(t => opts.tretas?.includes(t.id));
  let damageShift = 0;
  const notes = [];
  if (chosen.length) {
    const sum = chosen.reduce((a, t) => a + t.maestria, 0);
    const max = Math.floor(toInt(s.atributos.ref.value) / 2);
    if (sum > max) {
      ui.notifications.warn(game.i18n.format("Hitos.Treta.Excede", { sum, max }));
      return;
    }
    if (chosen.some(t => t.maestria >= 4) && !(await actor.spendDrama(1))) {
      ui.notifications.warn(game.i18n.localize("Hitos.Aspecto.SinPuntos"));
      return;
    }
    for (const t of chosen) {
      const it = actor.items.get(t.id);
      damageShift += toInt(it?.system.danioNivel);
    }
  }
  if (item.uses && item.uses.value < 1) return ui.notifications.warn(game.i18n.format("Hitos.Usos.SinUsos", { name: item.name }));
  if (!(await payAspect(actor, opts))) return;
  if (item.uses) {
    await item.spendUse(1);
    notes.push(game.i18n.format("Hitos.Usos.Quedan", { value: item.uses.value, max: item.uses.max }));
  }

  const attr = s.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (g.engine === "taura") {
    if (opts.naturaleza) mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  } else {
    const combate = actor.system.bestSkill?.("combate") ?? toInt(s.habilidades?.combate?.value);
    mods.push({ label: s.habilidades?.combate?.concept || game.i18n.localize("Hitos.Combate"), value: combate });
  }
  if (toInt(s.bonos?.ataque)) mods.push({ label: game.i18n.localize("Hitos.Bonos.ataque"), value: toInt(s.bonos.ataque) });
  pushPenalties(actor, mods, opts);
  const kind = w.kind || "cuerpo";
  const formula = damageShift ? shiftDamage(w.damage, damageShift) : w.damage;
  const msg = await performRoll(actor, {
    title: item.name,
    subtitle: `${game.i18n.localize("Hitos.Ataque")} · ${game.i18n.localize(CONFIG.HITOS.weaponKind[kind] ?? kind)}`,
    mods, notes,
    attack: true,
    unaware: !!opts.desprevenido,
    aspect: opts.aspecto, rollMode: opts.rollMode, difficulty: opts.dificultad,
    weapon: { name: item.name, damage: formula, kind, tipo: w.tipoDanio },
    extra: { tretas: chosen.map(t => ({ name: t.name, maestria: t.maestria, beneficio: t.beneficio, perjuicio: t.perjuicio })) }
  });
  if (chosen.length && msg) await applyTretaEffects(actor, chosen, msg);
  return msg;
}

/** Aspectos entre comillas angulares de un texto: «Arma controlada» → ["Arma controlada"]. */
function quotedAspects(text) {
  return Array.from(String(text ?? "").matchAll(/«([^»]+)»/g), m => m[1].trim());
}

/**
 * Taura: aplica lo que las tretas dicen de forma mecánica.
 *  - «Generas el aspecto «X»» → el rival alcanzado recibe el estado X.
 *  - «Sufres el aspecto «Y»» → el atacante recibe el estado Y.
 *  - «Sufres 1 punto de Fatiga» / «causas 1 punto de Fatiga» → se resta de la Fatiga.
 * Lo que depende del criterio del director (derribos, desarmes…) queda como nota en la tarjeta.
 */
export async function applyTretaEffects(actor, tretas, message) {
  const flags = message.flags?.[SYSTEM] ?? {};
  const hitTargets = (flags.targets ?? []).filter(t => t.hit);
  const hit = hitTargets.length > 0 || (flags.success ?? !flags.crit?.fumble);
  const lines = [];
  for (const t of tretas) {
    const ben = String(t.beneficio ?? ""), per = String(t.perjuicio ?? "");
    // Perjuicios: se aplican siempre al atacante.
    for (const a of quotedAspects(per)) {
      await actor.addEstado?.(a);
      lines.push(game.i18n.format("Hitos.Treta.TuAspecto", { treta: t.name, aspect: a }));
    }
    const selfFatigue = per.match(/sufres (\d+) punto/i);
    if (selfFatigue && actor.system.taura?.fatiga) {
      const f = actor.system.taura.fatiga;
      await actor.update({ "system.taura.fatiga.value": Math.max(0, toInt(f.value) - Number(selfFatigue[1])) });
      lines.push(game.i18n.format("Hitos.Treta.TuFatiga", { treta: t.name, n: selfFatigue[1] }));
    }
    if (!hit) continue;
    // Beneficios: aspectos generados sobre el rival («Generas…», «Eliminas…» no cuenta).
    const generated = /generas|secuela/i.test(ben) ? quotedAspects(ben.split(/;| y anulas| y nadie/)[0].replace(/«[^»]+» o «[^»]+»/g, "")) : [];
    const rivalFatigue = ben.match(/(?:causas|sufre) (\d+) punto(?:s)? de Fatiga/i);
    for (const target of hitTargets) {
      const rival = await fromUuid(target.uuid);
      if (!rival) continue;
      for (const a of generated) await addEstadoAsGM(rival, a);
      if (rivalFatigue && rival.system.taura?.fatiga && !/si se resiste|si fracasan/i.test(ben)) {
        await updateAsGM(rival, { "system.taura.fatiga.value": Math.max(0, toInt(rival.system.taura.fatiga.value) - Number(rivalFatigue[1])) });
      }
    }
    if (generated.length && hitTargets.length) lines.push(game.i18n.format("Hitos.Treta.AspectoRival", { treta: t.name, aspect: generated.join(", "), targets: hitTargets.map(x => x.name).join(", ") }));
    else if (generated.length) lines.push(game.i18n.format("Hitos.Treta.AspectoSinObjetivo", { treta: t.name, aspect: generated.join(", ") }));
  }
  if (!lines.length) return;
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme}"><header class="hitos-card__head"><h3><i class="fa-solid fa-khanda"></i> ${game.i18n.localize("Hitos.Treta.Efectos")}</h3></header>
      <ul class="hitos-card__list">${lines.map(l => `<li>${l}</li>`).join("")}</ul></div>`
  });
}

/** Añade un estado (aspecto temporal) a un actor, aunque no sea nuestro. */
async function addEstadoAsGM(actor, nombre) {
  if (!actor.system.estados) return;
  if (actor.isOwner) return actor.addEstado(nombre);
  const list = foundry.utils.deepClone(actor.system._source.estados ?? []);
  if (list.some(e => e.nombre === nombre)) return;
  list.push({ nombre, spent: false });
  return updateAsGM(actor, { "system.estados": list });
}

/* -------------------------------------------- */
/*  Vehículos                                   */
/* -------------------------------------------- */

/** Piloto del vehículo: el asignado en la hoja o, si no hay, el token o personaje del usuario. */
async function vehiclePilot(vehicle) {
  const pilot = vehicle.system.piloto ? await fromUuid(vehicle.system.piloto) : null;
  const actor = pilot ?? defaultActor();
  if (!actor || actor === vehicle || !actor.system?.atributos?.ref) {
    ui.notifications.warn(game.i18n.localize("Hitos.Vehiculo.SinPiloto"));
    return null;
  }
  return actor;
}

/** Opciones de habilidad del piloto para el diálogo. */
function pilotSkillSelect(pilot, preferred = "") {
  const s = pilot.system;
  const opts = Object.entries(s.habilidades ?? {}).map(([k, v]) => ({ key: `h:${k}`, label: `${v.concept || game.i18n.localize(skillLabel(k) || v.label || k)} (${toInt(v.value)})` }));
  for (const [i, e] of (s.habilidadesExtra ?? []).entries()) if (e.nombre) opts.push({ key: `e:${i}`, label: `${e.nombre} (${toInt(e.valor)})` });
  return `<div class="form-group"><label>${game.i18n.localize("Hitos.Habilidad")}</label><select name="habilidad"><option value="">—</option>${opts.map(o => `<option value="${o.key}" ${o.key === preferred ? "selected" : ""}>${o.label}</option>`).join("")}</select></div>`;
}

function pilotSkillMod(pilot, key) {
  if (!key) return null;
  const s = pilot.system;
  if (key.startsWith("h:")) {
    const k = key.slice(2);
    const v = s.habilidades?.[k];
    return v ? { label: v.concept || game.i18n.localize(skillLabel(k) || v.label || k), value: toInt(v.value) } : null;
  }
  const e = s.habilidadesExtra?.[Number(key.slice(2))];
  return e ? { label: e.nombre, value: toInt(e.valor) } : null;
}

/** Maniobra o persecución: Reflejos + habilidad del piloto + Maniobrabilidad del vehículo. */
export async function rollVehicleManeuver(vehicle, { event = null } = {}) {
  const pilot = await vehiclePilot(vehicle);
  if (!pilot) return;
  const opts = await rollDialog({
    title: `${game.i18n.localize("Hitos.Vehiculo.Maniobra")}: ${vehicle.name}`, actor: pilot, attribute: "ref", event,
    extraHtml: pilotSkillSelect(pilot, "h:profesion"), physical: true
  });
  if (!opts) return;
  if (!(await payAspect(pilot, opts))) return;
  const attr = pilot.system.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  const sk = pilotSkillMod(pilot, opts.habilidad);
  if (sk) mods.push(sk);
  mods.push({ label: game.i18n.localize("Hitos.MAN"), value: toInt(vehicle.system.atributos.man?.value) });
  const vmod = toInt(vehicle.system.resistencia?.mod);
  if (vmod) mods.push({ label: vehicle.system.resistencia.status || game.i18n.localize("Hitos.Vehiculo.Danado"), value: vmod });
  pushPenalties(pilot, mods, opts);
  return performRoll(pilot, {
    title: vehicle.name, subtitle: `${game.i18n.localize("Hitos.Vehiculo.Maniobra")} · ${pilot.name}`,
    mods, aspect: opts.aspecto, rollMode: opts.rollMode, difficulty: opts.dificultad
  });
}

/**
 * Disparo con un arma montada: lo hace el piloto (o el usuario como artillero) con Reflejos + habilidad.
 * Las armas de vehículo no suman la bonificación de daño del personaje (Guía Genérica).
 */
export async function rollVehicleAttack(vehicle, item, { event = null } = {}) {
  const pilot = await vehiclePilot(vehicle);
  if (!pilot) return;
  const opts = await rollDialog({
    title: `${item.name} (${vehicle.name})`, actor: pilot, attribute: "ref", event, showUnaware: true, physical: true,
    extraHtml: pilotSkillSelect(pilot, "h:combate")
  });
  if (!opts) return;
  if (item.uses && item.uses.value < 1) return ui.notifications.warn(game.i18n.format("Hitos.Usos.SinUsos", { name: item.name }));
  if (!(await payAspect(pilot, opts))) return;
  const notes = [];
  if (item.uses) {
    await item.spendUse(1);
    notes.push(game.i18n.format("Hitos.Usos.Quedan", { value: item.uses.value, max: item.uses.max }));
  }
  const attr = pilot.system.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  const sk = pilotSkillMod(pilot, opts.habilidad);
  if (sk) mods.push(sk);
  const vmod = toInt(vehicle.system.resistencia?.mod);
  if (vmod) mods.push({ label: vehicle.system.resistencia.status || game.i18n.localize("Hitos.Vehiculo.Danado"), value: vmod });
  pushPenalties(pilot, mods, opts);
  const w = item.system;
  return performRoll(pilot, {
    title: item.name, subtitle: `${vehicle.name} · ${pilot.name}`,
    mods, notes, attack: true, unaware: !!opts.desprevenido,
    aspect: opts.aspecto, rollMode: opts.rollMode, difficulty: opts.dificultad,
    weapon: { name: item.name, damage: w.damage, kind: w.kind || "distancia", tipo: w.tipoDanio, bonus: 0 }
  });
}

/** Primer número de un texto de dificultad («14 (dos éxitos)» → 14). */
function parseDifficulty(text) {
  const m = String(text ?? "").match(/\d+/);
  return m ? Number(m[0]) : null;
}

/** Tirada de un poder, habilidad arcana, glifo, ritual o tomo. */
export async function rollPower(actor, item, { event = null } = {}) {
  const g = currentGame();
  const s = actor.system;
  const p = item.system;
  if (p.categoria === "treta") return item.toChat();
  if (p.fuerce) return useFuerce(actor, item);
  const attrDefault = p.atributo || (p.categoria === "alquimia" ? "int" : "vol");
  const opts = await rollDialog({
    title: item.name, actor, attribute: attrDefault, event, difficulty: parseDifficulty(p.dificultad) ?? "",
    showNature: g.engine === "taura", physical: false, showUnaware: !!p.damage
  });
  if (!opts) return;
  if (item.uses && item.uses.value < 1) return ui.notifications.warn(game.i18n.format("Hitos.Usos.SinUsos", { name: item.name }));
  if (!(await payAspect(actor, opts))) return;

  const notes = [];
  if (item.uses) {
    await item.spendUse(1);
    notes.push(game.i18n.format("Hitos.Usos.Quedan", { value: item.uses.value, max: item.uses.max }));
  }
  // Unrealms: los glifos consumen cobertura; sin cobertura (o si el glifo lo indica) la AIT se entera.
  let aitAlert = !!p.alertaAIT;
  if (p.categoria === "glifo" && actor.system.cobertura) {
    const cost = Math.max(0, toInt(String(p.coste).match(/\d+/)?.[0] ?? 1));
    const left = toInt(actor.system.cobertura.value);
    if (left < cost) aitAlert = true;
    await actor.update({ "system.cobertura.value": Math.max(0, left - cost) });
    notes.push(game.i18n.format("Hitos.Glifo.Cobertura", { cost, left: Math.max(0, left - cost) }));
  }

  const attr = s.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (toInt(p.valor)) mods.push({ label: item.name, value: toInt(p.valor) });
  if (g.engine === "taura" && opts.naturaleza) mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  pushPenalties(actor, mods, opts);
  const weapon = p.damage ? { name: item.name, damage: p.damage, kind: g.engine === "taura" ? "sobrenatural" : "distancia", bonus: g.engine === "taura" ? toInt(s.danio.sobrenatural) : 0 } : null;
  const msg = await performRoll(actor, {
    title: item.name,
    subtitle: [game.i18n.localize(CONFIG.HITOS.powerCategories[p.categoria] ?? ""), p.dificultad ? `${game.i18n.localize("Hitos.Dificultad")} ${p.dificultad}` : ""].filter(Boolean).join(" · "),
    mods, weapon, attack: !!p.damage, unaware: !!opts.desprevenido, notes,
    difficulty: opts.dificultad, aspect: opts.aspecto, rollMode: opts.rollMode,
    extra: { aitAlert, itemUuid: item.uuid }
  });
  const flags = msg?.flags?.[SYSTEM];
  if (aitAlert || flags?.crit?.fumble && p.categoria === "glifo") await postAitAlert(actor, item);

  // Rituales con varios éxitos: se acumulan en el objeto.
  const needed = toInt(p.exitos?.max);
  if (needed > 1 && flags?.success !== null && flags?.success !== undefined) {
    if (flags.success) {
      const value = Math.min(needed, toInt(p.exitos.value) + 1);
      await item.update({ "system.exitos.value": value >= needed ? 0 : value });
      if (value >= needed) await ritualComplete(actor, item);
      else ui.notifications.info(game.i18n.format("Hitos.Ritual.Progreso", { name: item.name, value, max: needed }));
    }
  } else if (flags?.success && ["tecnochamanismo"].includes(p.categoria)) {
    await ritualComplete(actor, item);
  }
  return msg;
}

/** Mundo roto: fuerce de un tecnochamán. Cuesta un punto dramático, no se tira y deja el aspecto «Agotado». */
export async function useFuerce(actor, item) {
  const tired = game.i18n.localize("Hitos.MR.Agotado");
  if (actor.system.estados?.some(e => e.nombre === tired)) ui.notifications.warn(game.i18n.format("Hitos.MR.YaAgotado", { name: actor.name }));
  if (!(await actor.spendDrama?.(1))) return ui.notifications.warn(game.i18n.localize("Hitos.Aspecto.SinPuntos"));
  await actor.addEstado?.(tired);
  const TE = foundry.applications.ux.TextEditor.implementation;
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme}"><header class="hitos-card__head"><img src="${item.img}" alt="" width="36" height="36"/><h3>${item.name}</h3>
      <span class="hitos-card__sub">${game.i18n.localize("Hitos.MR.FuerceSub")}</span></header>
      <p class="hitos-card__note">${game.i18n.format("Hitos.MR.FuerceNota", { name: actor.name, aspect: tired })}</p></div>`
  });
}

/** Ritual terminado: aviso en el chat y aspecto temporal «Exhausto» (Mundo roto). */
async function ritualComplete(actor, item) {
  const aspect = game.i18n.localize("Hitos.Ritual.Exhausto");
  await actor.addEstado?.(aspect);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme}"><header class="hitos-card__head"><h3>${item.name}</h3></header>
      <div class="hitos-card__banner crit">${game.i18n.localize("Hitos.Ritual.Completado")}</div>
      <p class="hitos-card__note">${game.i18n.format("Hitos.Ritual.Aspecto", { aspect })}</p></div>`
  });
}

async function postAitAlert(actor, item) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: game.users.filter(u => u.isGM).map(u => u.id),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme} is-fumble"><header class="hitos-card__head"><h3><i class="fa-solid fa-satellite-dish"></i> ${game.i18n.localize("Hitos.Glifo.AIT")}</h3></header>
      <p class="hitos-card__note">${game.i18n.format("Hitos.Glifo.AITTexto", { actor: actor.name, item: item.name })}</p></div>`
  });
}

/** Consumir una poción (Taura): suma su Toxicidad y aplica sus efectos temporales. */
export async function consumePotion(actor, item) {
  const tox = toInt(String(item.system.coste).match(/\d+/)?.[0]);
  const updates = {};
  if (actor.system.taura) {
    const value = toInt(actor.system.taura.toxicidad?.value) + tox;
    updates["system.taura.toxicidad.value"] = value;
  }
  if (!foundry.utils.isEmpty(updates)) await actor.update(updates);
  const effects = item.effects.filter(e => !e.transfer).map(e => {
    const data = e.toObject();
    data.origin = item.uuid;
    data.disabled = false;
    return data;
  });
  if (effects.length) await actor.createEmbeddedDocuments("ActiveEffect", effects);
  const intox = actor.system.taura?.intoxicado;
  const content = `<div class="hitos-card hitos-theme-${currentGame().theme} ${intox ? "is-fumble" : ""}"><header class="hitos-card__head"><h3><i class="fa-solid fa-flask"></i> ${item.name}</h3>
    <span class="hitos-card__sub">${game.i18n.localize("Hitos.Pocion.Consumida")}</span></header>
    <p class="hitos-card__note">${game.i18n.format("Hitos.Pocion.Toxicidad", { tox, total: toInt(actor.system.taura?.toxicidad?.value), max: toInt(actor.system.taura?.toleranciaToxica) })}</p>
    ${intox ? `<div class="hitos-card__banner fumble">${game.i18n.localize("Hitos.Taura.Intoxicado")}</div>` : ""}</div>`;
  if (item.system.quantity !== undefined) await item.update({ "system.quantity": Math.max(0, toInt(item.system.quantity) - 1) });
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content });
}

/** Iniciativa: si el actor está en un combate, la tira allí; si no, al chat. */
export async function rollInitiative(actor) {
  const combat = game.combat;
  if (combat && combat.combatants.some(c => c.actor?.id === actor.id)) {
    return actor.rollInitiative({ createCombatants: false, rerollInitiative: true });
  }
  const mods = [{ label: game.i18n.localize("Hitos.Iniciativa"), value: toInt(actor.system.iniciativa) }];
  pushPenalties(actor, mods, { penalizar: true });
  return performRoll(actor, { title: game.i18n.localize("Hitos.Iniciativa"), mods });
}

/** Característica que suele acompañar a cada habilidad (solo una sugerencia). */
function defaultAttribute(skill) {
  return {
    ffisica: "for", combate: "ref", percepcion: "int", subterfugio: "ref", interaccion: "vol",
    cultura: "int", profesion: "int", ocultismo: "int", psiquico: "vol", brujeria: "vol",
    arcanas: "vol", tempodinamica: "int"
  }[skill] ?? "ref";
}

/* -------------------------------------------- */
/*  Pruebas de resistencia                      */
/* -------------------------------------------- */

/**
 * Prueba de Aguante o Entereza a dificultad 12 tras sufrir daño masivo o un
 * desequilibrio mental igual o mayor que la Entereza. Si falla, se pierden
 * todos los puntos restantes.
 */
export async function rollEndureTest(actor, kind = "aguante") {
  const s = actor.system;
  const stat = kind === "entereza" ? toInt(s.entereza?.value) : toInt(actor.type === "vehicle" ? s.aguante : s.aguante?.value);
  const { roll, dice } = await roll3d10();
  const crit = critInfo(dice);
  const total = dice[1] + stat;
  const success = !crit.fumble && (crit.critical || total >= 12);
  const track = kind === "entereza" ? "estabilidadMental" : "resistencia";
  if (!success && s[track]) await actor.update({ [`system.${track}.value`]: toInt(s[track].max) });
  const label = game.i18n.localize(kind === "entereza" ? "Hitos.Entereza" : "Hitos.Aguante");
  return postCard(actor, {
    actorUuid: actor.uuid, title: game.i18n.format("Hitos.Masivo.Prueba", { stat: label }),
    subtitle: game.i18n.localize(kind === "entereza" ? "Hitos.Masivo.Mental" : "Hitos.Masivo.Fisico"),
    dice, mods: [{ label, value: stat }], total, modTotal: stat, crit, difficulty: 12, success, margin: total - 12,
    notes: [game.i18n.localize(success ? "Hitos.Masivo.Supera" : (kind === "entereza" ? "Hitos.Masivo.Trauma" : "Hitos.Masivo.Cae"))]
  }, roll);
}

/**
 * Moribundo (Guía Genérica): cada turno, prueba de Aguante a dificultad 15.
 * Si falla, el personaje muere; con un crítico se estabiliza y deja de tirar.
 */
export async function rollDyingTest(actor) {
  const s = actor.system;
  const stat = toInt(s.aguante?.value);
  const { roll, dice } = await roll3d10();
  const crit = critInfo(dice);
  const total = dice[1] + stat;
  const success = !crit.fumble && (crit.critical || total >= 15);
  const notes = [];
  if (!success) {
    notes.push(game.i18n.localize("Hitos.Moribundo.Muere"));
    await actor.toggleStatusEffect?.("dead", { active: true, overlay: true });
  } else if (crit.critical) {
    notes.push(game.i18n.localize("Hitos.Moribundo.Estable"));
    await actor.setFlag(SYSTEM, "estabilizado", true);
  } else notes.push(game.i18n.localize("Hitos.Moribundo.Aguanta"));
  return postCard(actor, {
    actorUuid: actor.uuid, title: game.i18n.localize("Hitos.Moribundo.Titulo"),
    subtitle: actor.name, dice, mods: [{ label: game.i18n.localize("Hitos.Aguante"), value: stat }], total, modTotal: stat,
    crit, difficulty: 15, success, margin: total - 15, notes
  }, roll);
}

/** Al empezar el turno de un personaje moribundo, el director recibe el aviso con el botón de la prueba. */
export async function promptDying(combat) {
  const actor = combat.combatant?.actor;
  if (!actor || currentGame().engine === "taura" || actor.type === "vehicle") return;
  const s = actor.system;
  if (!s.resistencia || toInt(s.resistencia.value) < toInt(s.resistencia.max) || actor.getFlag(SYSTEM, "estabilizado")) return;
  if (actor.statuses?.has("dead")) return;
  const whisper = new Set(game.users.filter(u => u.isGM).map(u => u.id));
  for (const u of game.users) if (actor.testUserPermission(u, "OWNER")) whisper.add(u.id);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }), whisper: Array.from(whisper),
    flags: { [SYSTEM]: { dyingPrompt: true } },
    content: `<div class="hitos-card hitos-theme-${currentGame().theme} is-fumble"><header class="hitos-card__head"><h3><i class="fa-solid fa-heart-crack"></i> ${game.i18n.localize("Hitos.Moribundo.Titulo")}</h3>
      <span class="hitos-card__sub">${actor.name}</span></header>
      <p class="hitos-card__note">${game.i18n.localize("Hitos.Moribundo.Aviso")}</p>
      <div class="hitos-card__buttons"><button type="button" data-hitos-action="dying" data-uuid="${actor.uuid}"><i class="fa-solid fa-dice-d10"></i> ${game.i18n.localize("Hitos.Moribundo.Tirar")}</button></div></div>`
  });
}

/**
 * Exposición al terror (Cultos, salud mental): prueba de Entereza contra la dificultad del nivel.
 * Con `murmullo` (Mundo roto) la dificultad sube +1 por cada exposición anterior en la misma zona
 * y, si el personaje pierde toda su Estabilidad mental, gana un punto de Murmullo.
 */
export async function rollTerror(actor, levelKey, { source = "", murmullo = false } = {}) {
  const level = CONFIG.HITOS.terror[levelKey];
  if (!level || !actor?.system?.estabilidadMental) return;
  const s = actor.system;
  const entereza = toInt(s.entereza.value);
  const exposures = murmullo ? toInt(actor.getFlag(SYSTEM, "murmulloExposiciones")) : 0;
  const dif = level.dif + exposures;
  const { roll, dice } = await roll3d10();
  const crit = critInfo(dice);
  const total = dice[1] + entereza;
  const success = !crit.fumble && (crit.critical || total >= dif);
  const formula = success ? level.menor : level.mayor;
  const raw = formula === "0" ? 0 : (await evalDamage(formula, dice)).total;
  // La Degeneración se resta de las pérdidas por exposición a los Mitos.
  const degeneracion = currentGame().degeneracion ? toInt(s.estabilidadMental.degeneracion?.value) : 0;
  const loss = Math.max(0, raw - degeneracion);
  const max = toInt(s.estabilidadMental.max);
  const before = toInt(s.estabilidadMental.value);
  const after = Math.min(max, before + loss);
  if (loss) await actor.update({ "system.estabilidadMental.value": after });
  if (murmullo) await actor.setFlag(SYSTEM, "murmulloExposiciones", exposures + 1);
  const notes = [game.i18n.format("Hitos.Terror.Perdida", { loss, formula })];
  if (degeneracion && raw) notes.push(game.i18n.format("Hitos.Terror.Degeneracion", { value: degeneracion, raw }));
  if (exposures) notes.push(game.i18n.format("Hitos.Murmullo.Creciente", { n: exposures }));
  const massive = loss > 0 && loss >= entereza;
  if (massive) notes.push(game.i18n.localize("Hitos.Terror.Encajar"));
  const title = murmullo ? game.i18n.localize("Hitos.Murmullo.Titulo") : game.i18n.localize("Hitos.Terror.Titulo");
  const msg = await postCard(actor, {
    actorUuid: actor.uuid, title: `${title}: ${game.i18n.localize(level.label)}`,
    subtitle: source, dice, mods: [{ label: game.i18n.localize("Hitos.Entereza"), value: entereza }], total, modTotal: entereza,
    crit, difficulty: dif, success, margin: total - dif, notes
  }, roll);
  let broken = loss > 0 && after >= max;
  if (massive) {
    const test = await rollEndureTest(actor, "entereza");
    if (test?.flags?.[SYSTEM]?.success === false) broken = true;
  }
  if (murmullo && broken) await gainMurmullo(actor);
  return msg;
}

/** Mundo roto: el personaje gana un punto de Murmullo; el primero se anota como aspecto. */
export async function gainMurmullo(actor) {
  const m = actor.system.murmullo;
  if (!m) return;
  const value = Math.min(10, toInt(m.value) + 1);
  await actor.update({ "system.murmullo.value": value });
  const aspect = game.i18n.localize("Hitos.Murmullo.Aspecto");
  if (value === 1) await actor.addEstado?.(aspect);
  const effect = game.i18n.localize(`Hitos.Murmullo.Nivel${Math.min(value, 10)}`);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme} is-fumble"><header class="hitos-card__head"><h3><i class="fa-solid fa-ear-listen"></i> ${game.i18n.localize("Hitos.Murmullo.Titulo")}</h3>
      <span class="hitos-card__sub">${actor.name} · ${game.i18n.localize("Hitos.Contador.murmullo")} ${value}</span></header>
      <p class="hitos-card__note">${game.i18n.format("Hitos.Murmullo.Gana", { name: actor.name, value })}</p>
      <p class="hitos-card__note"><i>${effect}</i></p></div>`
  });
}

/** Mundo roto: pide la tirada de exposición al Murmullo (la dificultad la elige el director con la tabla de terror). */
export async function promptMurmullo(actor) {
  const choices = Object.entries(CONFIG.HITOS.terror).map(([k, v]) => `<option value="${k}" ${k === "desasosiego" ? "selected" : ""}>${game.i18n.localize(v.label)} (${v.dif}; ${v.menor}/${v.mayor})</option>`).join("");
  const exposures = toInt(actor.getFlag(SYSTEM, "murmulloExposiciones"));
  const result = await DialogV2.wait({
    window: { title: game.i18n.localize("Hitos.Murmullo.Titulo"), icon: "fa-solid fa-ear-listen" },
    content: `<div class="form-group"><label>${game.i18n.localize("Hitos.Terror.Nivel")}</label><select name="nivel">${choices}</select></div>
      <p class="hint">${game.i18n.format("Hitos.Murmullo.Exposiciones", { n: exposures })}</p>`,
    buttons: [
      { action: "roll", label: game.i18n.localize("Hitos.Roll.Tirar"), icon: "fa-solid fa-dice", default: true, callback: (ev, button) => button.form.elements.nivel.value },
      { action: "reset", label: game.i18n.localize("Hitos.Murmullo.SalirZona"), icon: "fa-solid fa-person-walking-arrow-right" }
    ],
    rejectClose: false
  });
  if (!result) return;
  if (result === "reset") {
    await actor.unsetFlag(SYSTEM, "murmulloExposiciones");
    return ui.notifications.info(game.i18n.format("Hitos.Murmullo.Reiniciado", { name: actor.name }));
  }
  return rollTerror(actor, result, { murmullo: true });
}

/** Detecta el nivel de terror en un texto como «Miedo (media, m/M)». */
export function parseTerror(text) {
  const t = String(text ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return Object.keys(CONFIG.HITOS.terror).find(k => t.includes(k)) ?? null;
}

/** Publica una tarjeta para que los jugadores resistan el terror de una criatura. */
export async function promptTerror(npc, levelKey = null) {
  levelKey ??= parseTerror(npc?.system?.terror);
  if (!levelKey) {
    const choices = Object.entries(CONFIG.HITOS.terror).map(([k, v]) => `<option value="${k}">${game.i18n.localize(v.label)} (${v.dif}; ${v.menor}/${v.mayor})</option>`).join("");
    levelKey = await DialogV2.prompt({
      window: { title: game.i18n.localize("Hitos.Terror.Titulo") },
      content: `<div class="form-group"><label>${game.i18n.localize("Hitos.Terror.Nivel")}</label><select name="nivel">${choices}</select></div>`,
      ok: { callback: (ev, button) => button.form.elements.nivel.value },
      rejectClose: false
    });
    if (!levelKey) return;
  }
  const level = CONFIG.HITOS.terror[levelKey];
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: npc }),
    flags: { [SYSTEM]: { terrorPrompt: levelKey, source: npc?.name ?? "" } },
    content: `<div class="hitos-card hitos-theme-${currentGame().theme}"><header class="hitos-card__head"><h3><i class="fa-solid fa-skull"></i> ${game.i18n.localize("Hitos.Terror.Titulo")}</h3>
      <span class="hitos-card__sub">${npc?.name ?? ""} · ${game.i18n.localize(level.label)} (${game.i18n.localize("Hitos.Dificultad")} ${level.dif}; ${level.menor}/${level.mayor})</span></header>
      <footer class="hitos-card__buttons"><button type="button" data-hitos-action="terror"><i class="fa-solid fa-brain"></i> ${game.i18n.localize("Hitos.Terror.Resistir")}</button></footer></div>`
  });
}

/* -------------------------------------------- */
/*  Activar aspectos (puntos dramáticos)        */
/* -------------------------------------------- */

/**
 * Activa un aspecto sobre una tirada ya hecha: se repiten los dados elegidos.
 * Positivo: se usa el dado M o la suma de los dados iguales (lo que sea mayor).
 * Negativo: se usa el dado m; los dobles o triples cuentan en negativo.
 */
export async function activateAspect(message) {
  const flags = message.flags?.[SYSTEM];
  if (!flags) return;
  const actor = await fromUuid(flags.actorUuid);
  const content = await renderTemplate("systems/hitos/templates/chat/aspect-dialog.hbs", { dice: flags.dice });
  const opts = await DialogV2.wait({
    window: { title: game.i18n.localize("Hitos.Aspecto.Activar"), icon: "fa-solid fa-masks-theater" },
    classes: ["hitos", "hitos-dialog", `hitos-theme-${currentGame().theme}`],
    content,
    rejectClose: false,
    buttons: [{
      action: "ok", label: game.i18n.localize("Hitos.Roll.Tirar"), default: true,
      callback: (event, button) => {
        const form = button.form;
        return {
          keep: Array.from(form.querySelectorAll("input[name=keep]:checked")).map(i => Number(i.value)),
          sign: form.querySelector("input[name=afectar]:checked")?.value ?? "1",
          spend: form.querySelector("input[name=gastar]")?.checked
        };
      }
    }]
  });
  if (!opts) return;
  const positive = opts.sign === "1";
  if (opts.spend && actor && positive) {
    const ok = await actor.spendDrama(1);
    if (!ok) ui.notifications.warn(game.i18n.localize("Hitos.Aspecto.SinPuntos"));
  }
  const kept = opts.keep.map(i => flags.dice[i]);
  const n = 3 - kept.length;
  let roll = null;
  let fresh = [];
  if (n > 0) {
    const r = await rollD10(n);
    roll = r.roll;
    fresh = r.values;
  }
  const dice = [...kept, ...fresh].sort((a, b) => a - b);
  const value = positive ? positiveValue(dice) : negativeValue(dice);
  const crit = critInfo(dice);
  const total = value + toInt(flags.modTotal);

  let damage = null;
  let vehicleDamage = null;
  if (flags.weapon && actor) {
    const M = positive ? value : null;
    damage = await computeDamage(actor, flags.weapon, dice, crit, { M });
    if (flags.vehicleDamage) vehicleDamage = await computeDamage(actor, { ...flags.weapon, damage: shiftDamage(flags.weapon.damage, -1) }, dice, crit, { M });
  }
  const targets = (flags.targets ?? []).map(t => ({ ...t, hit: !crit.fumble && (crit.critical || total >= t.defensa) }));
  const success = flags.difficulty === null || flags.difficulty === undefined ? null : !crit.fumble && (crit.critical || total >= flags.difficulty);

  const newFlags = {
    ...flags,
    previous: flags.dice,
    dice, total, crit, damage, vehicleDamage, targets, target: targets.length === 1 ? targets[0] : null, value,
    success, margin: success === null ? null : total - flags.difficulty,
    aspect: positive ? "positive" : "negative",
    subtitle: `${flags.subtitle ? flags.subtitle + " · " : ""}${game.i18n.localize(positive ? "Hitos.Aspecto.Positivo" : "Hitos.Aspecto.Negativo")}`
  };
  return postCard(actor, newFlags, roll, actor ? null : message.speaker);
}

/* -------------------------------------------- */
/*  Tiradas enfrentadas                         */
/* -------------------------------------------- */

/** Responde a una tirada con otra del personaje del usuario y compara los resultados. */
export async function rollOpposed(message) {
  const flags = message.flags?.[SYSTEM];
  const actor = defaultActor();
  if (!actor) return ui.notifications.warn(game.i18n.localize("Hitos.Enfrentada.SinActor"));
  const g = currentGame();
  const s = actor.system;
  const skillOptions = g.engine === "taura" ? [] : Object.entries(s.habilidades ?? {})
    .filter(([k, v]) => toInt(v.value) || g.skills.includes(k))
    .map(([k, v]) => ({ key: k, label: `${v.concept || game.i18n.localize(skillLabel(k) || v.label || k)} (${toInt(v.value)})` }));
  const extraHtml = skillOptions.length ? `<div class="form-group"><label>${game.i18n.localize("Hitos.Habilidad")}</label><select name="habilidad"><option value="">—</option>${skillOptions.map(o => `<option value="${o.key}">${o.label}</option>`).join("")}</select></div>` : "";
  const opts = await rollDialog({ title: `${game.i18n.localize("Hitos.Enfrentada.Titulo")}: ${flags.title}`, actor, attribute: "ref", extraHtml, showNature: g.engine === "taura" });
  if (!opts) return;
  if (!(await payAspect(actor, opts))) return;
  const attr = s.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (opts.habilidad) mods.push({ label: s.habilidades[opts.habilidad].concept || game.i18n.localize(skillLabel(opts.habilidad)), value: toInt(s.habilidades[opts.habilidad].value) });
  if (g.engine === "taura" && opts.naturaleza) mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  pushPenalties(actor, mods, opts);
  const original = (await fromUuid(flags.actorUuid))?.name ?? message.speaker?.alias ?? "—";
  return performRoll(actor, {
    title: `${game.i18n.localize("Hitos.Enfrentada.Titulo")}`, subtitle: `${original}: ${flags.title}`, mods,
    aspect: opts.aspecto, rollMode: opts.rollMode,
    difficulty: flags.total + 1,
    extra: { opposed: { name: original, total: flags.total } }
  });
}

/* -------------------------------------------- */
/*  Aplicar daño desde el chat                  */
/* -------------------------------------------- */

/** Aplica daño a una lista de actores; lo que el usuario no posee lo hace el director por socket. */
export async function applyDamageToUuids(entries, { ignoreArmor = false, tipo = "", fromSocket = false } = {}) {
  const results = [];
  const remote = [];
  for (const e of entries) {
    const doc = await fromUuid(e.uuid);
    const actor = doc?.actor ?? doc;
    if (!actor) continue;
    if (!actor.isOwner) { remote.push(e); continue; }
    const r = await actor.applyDamage(e.amount, { ignoreArmor, tipo });
    if (r) results.push({ ...r, uuid: actor.uuid });
  }
  if (remote.length && !fromSocket) {
    if (!game.users.activeGM) ui.notifications.warn(game.i18n.localize("Hitos.Socket.SinDirector"));
    else emitSocket("applyDamage", { entries: remote, ignoreArmor, tipo });
  }
  if (!results.length) return;
  const content = await renderTemplate("systems/hitos/templates/chat/damage-card.hbs", { results, theme: currentGame().theme });
  // Se susurra al director y a los propietarios de los actores dañados.
  const whisper = new Set(game.users.filter(u => u.isGM).map(u => u.id));
  for (const r of results) {
    const a = await fromUuid(r.uuid);
    for (const u of game.users) if (!u.isGM && a?.testUserPermission(u, "OWNER")) whisper.add(u.id);
  }
  return ChatMessage.create({ content, speaker: ChatMessage.getSpeaker(), whisper: Array.from(whisper), flags: { [SYSTEM]: { damageResults: results } } });
}

export async function applyDamageFromMessage(message, { half = false, ignoreArmor = false, targetIndex = null } = {}) {
  const flags = message.flags?.[SYSTEM];
  if (!flags?.damage) return;
  const amountFor = vehicle => {
    const d = vehicle && flags.vehicleDamage ? flags.vehicleDamage : flags.damage;
    return half ? Math.floor(d.total / 2) : d.total;
  };
  let entries = [];
  if (targetIndex !== null) {
    const t = flags.targets?.[targetIndex];
    if (t) entries.push({ uuid: t.tokenUuid ?? t.uuid, amount: amountFor(t.vehicle) });
  } else {
    const tokens = canvas.tokens?.controlled ?? [];
    if (tokens.length) entries = tokens.map(t => ({ uuid: t.document.uuid, amount: amountFor(t.actor?.type === "vehicle") }));
    else entries = (flags.targets ?? []).filter(t => t.hit).map(t => ({ uuid: t.tokenUuid ?? t.uuid, amount: amountFor(t.vehicle) }));
  }
  if (!entries.length) return ui.notifications.warn(game.i18n.localize("Hitos.Danio.SinObjetivo"));
  return applyDamageToUuids(entries, { ignoreArmor, tipo: flags.damage.tipo });
}

/* -------------------------------------------- */
/*  Enlaces del chat                            */
/* -------------------------------------------- */

export function onRenderChatMessage(message, html) {
  const flags = message.flags?.[SYSTEM];
  if (!flags) return;
  html.querySelectorAll("[data-hitos-action]").forEach(el => {
    el.addEventListener("click", async ev => {
      ev.preventDefault();
      const action = el.dataset.hitosAction;
      const index = el.dataset.index !== undefined ? Number(el.dataset.index) : null;
      if (action === "aspect") return activateAspect(message);
      if (action === "damage") return applyDamageFromMessage(message, { targetIndex: index });
      if (action === "damage-half") return applyDamageFromMessage(message, { half: true, targetIndex: index });
      if (action === "damage-noarmor") return applyDamageFromMessage(message, { ignoreArmor: true, targetIndex: index });
      if (action === "oppose") return rollOpposed(message);
      if (action === "terror") {
        const actor = defaultActor();
        if (!actor) return ui.notifications.warn(game.i18n.localize("Hitos.Enfrentada.SinActor"));
        return rollTerror(actor, flags.terrorPrompt, { source: flags.source });
      }
      if (action === "dying") {
        const actor = await fromUuid(el.dataset.uuid);
        if (!actor?.isOwner) return ui.notifications.warn(game.i18n.localize("Hitos.Socket.NoPropietario"));
        return rollDyingTest(actor);
      }
      if (action === "endure") {
        const actor = await fromUuid(el.dataset.uuid);
        if (!actor?.isOwner) return ui.notifications.warn(game.i18n.localize("Hitos.Socket.NoPropietario"));
        return rollEndureTest(actor, el.dataset.kind ?? "aguante");
      }
    });
  });
  // Los botones solo útiles para el director o para el propietario se ocultan al resto.
  if (!game.user.isGM) html.querySelectorAll("[data-gm-only]").forEach(el => el.remove());
}

/* -------------------------------------------- */
/*  Macros                                      */
/* -------------------------------------------- */

/** Tira un objeto desde una macro de la barra rápida. */
export async function rollItemMacro(uuid) {
  const item = await fromUuid(uuid);
  if (!item) return ui.notifications.warn(game.i18n.localize("Hitos.Macro.NoObjeto"));
  // Si el objeto procede de otro actor, se usa el del token seleccionado con el mismo nombre.
  let owned = item;
  const actor = defaultActor();
  if (actor && item.parent !== actor) owned = actor.items.find(i => i.name === item.name && i.type === item.type) ?? item;
  if (!owned.parent) return owned.sheet.render({ force: true });
  if (owned.type === "weapon") return rollAttack(owned.parent, owned);
  if (owned.type === "poder" && owned.system.categoria !== "treta") return rollPower(owned.parent, owned);
  return owned.toChat();
}

/** Tira una habilidad o característica del actor seleccionado (para macros y enlaces). */
export async function rollFromText({ attribute = null, skill = null, difficulty = null, title = null } = {}) {
  const actor = defaultActor();
  if (!actor) return ui.notifications.warn(game.i18n.localize("Hitos.Enfrentada.SinActor"));
  if (skill && actor.system.habilidades?.[skill]) return rollCheck(actor, { skill, attribute, difficulty, title });
  if (attribute) return rollStat(actor, attribute, { difficulty });
  return rollCheck(actor, { attribute: "ref", difficulty, title });
}

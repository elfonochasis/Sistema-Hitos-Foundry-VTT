/**
 * Mecánica de dados de Hitos: se tiran 3d10 y se usa el dado central (C).
 * El daño se calcula a partir de la misma tirada con las letras m (menor),
 * C (central) y M (mayor).
 */
import { currentGame, currentGameId, skillLabel, mentalHealthEnabled } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";

const SYSTEM = "hitos";
const CARD = "systems/hitos/templates/chat/roll-card.hbs";
const { DialogV2 } = foundry.applications.api;
const renderTemplate = foundry.applications.handlebars.renderTemplate;

/* -------------------------------------------- */
/*  Utilidades                                  */
/* -------------------------------------------- */

/** Tira 3d10 y devuelve los dados ordenados. */
export async function roll3d10() {
  const roll = await new Roll("3d10").evaluate();
  const dice = roll.dice[0].results.map(r => r.result).sort((a, b) => a - b);
  return { roll, dice };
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
      const r = await new Roll(`${n}d10`).evaluate();
      const vals = r.dice[0].results.map(x => x.result);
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
function applyVisibility(data) {
  const CM = foundry.documents.ChatMessage;
  if (typeof CM.applyMode === "function") return CM.applyMode(data);
  return CM.applyRollMode(data, game.settings.get("core", "rollMode"));
}

function fmt(n) {
  n = toInt(n);
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
}

/** Defensa del primer objetivo marcado (si hay exactamente uno). */
function targetInfo(unaware = false) {
  const targets = Array.from(game.user.targets ?? []);
  if (targets.length !== 1) return null;
  const actor = targets[0].actor;
  if (!actor?.system?.defensa) return null;
  const def = unaware ? actor.system.defensa.des : actor.system.defensa.normal;
  return { name: targets[0].name, defensa: toInt(def), uuid: actor.uuid, tokenUuid: targets[0].document.uuid };
}

/* -------------------------------------------- */
/*  Diálogos                                    */
/* -------------------------------------------- */

async function rollDialog({ title, actor, attribute = null, showAttribute = true, showNature = false, defaultNature = "", showUnaware = false, physical = true }) {
  const g = currentGame();
  const attrs = Object.entries(actor.system.atributos ?? {}).map(([key, a]) => ({
    key, label: `${game.i18n.localize(a.label)} (${toInt(a.value)})`, selected: key === attribute
  }));
  const natures = ["disciplina", "impetu", "cautela"].map(key => ({
    key, label: `${game.i18n.localize(`Hitos.Naturaleza.${key}`)} (${toInt(actor.system.naturalezas?.[key])})`, selected: key === defaultNature
  }));
  const content = await renderTemplate("systems/hitos/templates/chat/roll-dialog.hbs", {
    attrs, natures, showAttribute, showNature, showUnaware,
    taura: g.engine === "taura", physical, social: attribute === "vol",
    penalty: actor.rollPenalty?.() ?? 0
  });
  return DialogV2.wait({
    window: { title, icon: "fa-solid fa-dice-d10" },
    classes: ["hitos", "hitos-dialog", `hitos-theme-${g.theme}`],
    content,
    rejectClose: false,
    buttons: [{
      action: "roll",
      label: game.i18n.localize("Hitos.Roll.Tirar"),
      icon: "fa-solid fa-dice",
      default: true,
      callback: (event, button) => {
        const form = button.form;
        const fd = new foundry.applications.ux.FormDataExtended(form).object;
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
 * @param {boolean} [cfg.attack]     Es un ataque (compara con la Defensa del objetivo).
 */
export async function performRoll(actor, { title, subtitle = "", mods = [], weapon = null, attack = false, unaware = false, flavor = "" }) {
  const g = currentGame();
  const { roll, dice } = await roll3d10();
  const crit = critInfo(dice);
  const modTotal = mods.reduce((a, m) => a + toInt(m.value), 0);
  const total = dice[1] + modTotal;

  let damage = null;
  if (weapon) damage = await computeDamage(actor, weapon, dice, crit);

  let target = null;
  if (attack) {
    target = targetInfo(unaware);
    if (target) target.hit = !crit.fumble && (crit.critical || total >= target.defensa);
  }

  const flags = {
    actorUuid: actor.uuid,
    title, subtitle, dice, mods, total, modTotal,
    weapon: weapon ? { name: weapon.name, damage: weapon.damage, kind: weapon.kind, tipo: weapon.tipo ?? "", bonus: damage?.bonus ?? 0 } : null,
    damage, target, attack, game: currentGameId(),
    crit
  };
  return postCard(actor, flags, roll);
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

async function postCard(actor, flags, roll, speaker = null) {
  const g = currentGame();
  flags.theme = g.theme;
  flags.dieLabels = labelDice(flags.dice);
  const content = await renderTemplate(CARD, { ...flags, isGM: game.user.isGM, engine: g.engine });
  const data = applyVisibility({
    speaker: speaker ?? ChatMessage.getSpeaker({ actor }),
    content,
    rolls: roll ? [roll] : [],
    sound: CONFIG.sounds.dice,
    flags: { [SYSTEM]: flags }
  });
  return ChatMessage.create(data);
}

function labelDice(dice) {
  return dice.map((d, i) => ({ value: d, letter: ["m", "C", "M"][i], central: i === 1 }));
}

/** Tirada de característica + habilidad (o característica + naturaleza en Taura). */
export async function rollCheck(actor, { skill = null, extra = null, attribute = null, title = null } = {}) {
  const g = currentGame();
  const s = actor.system;
  let skillValue = 0;
  let skillName = "";
  if (skill) {
    const sk = s.habilidades[skill];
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
  const opts = await rollDialog({
    title: header, actor, attribute: attrDefault,
    showNature: g.engine === "taura", physical: ["for", "ref"].includes(attrDefault)
  });
  if (!opts) return;
  const attrKey = opts.atributo;
  const attr = s.atributos[attrKey];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (skillName && skillValue) mods.push({ label: skillName, value: skillValue });
  if (g.engine === "taura" && opts.naturaleza) {
    mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  }
  pushPenalties(actor, mods, opts);
  return performRoll(actor, { title: header, subtitle: game.i18n.localize(attr.label), mods });
}

/** Tirada de una característica sola (o de Aguante / Entereza). */
export async function rollStat(actor, key) {
  const s = actor.system;
  let value, label;
  if (s.atributos?.[key]) {
    return rollCheck(actor, { attribute: key, title: game.i18n.localize(s.atributos[key].label) });
  }
  value = toInt(foundry.utils.getProperty(s, `${key}.value`));
  label = game.i18n.localize(foundry.utils.getProperty(s, `${key}.label`) ?? key);
  const mods = [{ label, value }];
  return performRoll(actor, { title: label, mods });
}

/** Tirada de ataque con un arma. */
export async function rollAttack(actor, item) {
  const g = currentGame();
  const s = actor.system;
  const w = item.system;
  const opts = await rollDialog({
    title: `${game.i18n.localize("Hitos.Ataque")}: ${item.name}`, actor, attribute: "ref",
    showNature: g.engine === "taura", showUnaware: true, physical: true
  });
  if (!opts) return;
  const attr = s.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (g.engine === "taura") {
    if (opts.naturaleza) mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  } else {
    const combate = actor.system.bestSkill?.("combate") ?? toInt(s.habilidades?.combate?.value);
    mods.push({ label: s.habilidades?.combate?.concept || game.i18n.localize("Hitos.Combate"), value: combate });
  }
  pushPenalties(actor, mods, opts);
  const kind = w.kind || "cuerpo";
  return performRoll(actor, {
    title: item.name,
    subtitle: `${game.i18n.localize("Hitos.Ataque")} · ${game.i18n.localize(CONFIG.HITOS.weaponKind[kind] ?? kind)}`,
    mods,
    attack: true,
    unaware: !!opts.desprevenido,
    weapon: { name: item.name, damage: w.damage, kind, tipo: w.tipoDanio }
  });
}

/** Tirada de un poder, habilidad arcana o tomo. */
export async function rollPower(actor, item) {
  const g = currentGame();
  const s = actor.system;
  const p = item.system;
  const attrDefault = p.atributo || (p.categoria === "alquimia" ? "int" : "vol");
  const opts = await rollDialog({ title: item.name, actor, attribute: attrDefault, showNature: g.engine === "taura", physical: false });
  if (!opts) return;
  const attr = s.atributos[opts.atributo];
  const mods = [{ label: game.i18n.localize(attr.label), value: toInt(attr.value) }];
  if (toInt(p.valor)) mods.push({ label: item.name, value: toInt(p.valor) });
  if (g.engine === "taura" && opts.naturaleza) mods.push({ label: game.i18n.localize(`Hitos.Naturaleza.${opts.naturaleza}`), value: toInt(s.naturalezas[opts.naturaleza]) });
  pushPenalties(actor, mods, opts);
  const weapon = p.damage ? { name: item.name, damage: p.damage, kind: g.engine === "taura" ? "sobrenatural" : "distancia", bonus: g.engine === "taura" ? toInt(s.danio.sobrenatural) : 0 } : null;
  return performRoll(actor, {
    title: item.name,
    subtitle: [game.i18n.localize(CONFIG.HITOS.powerCategories[p.categoria] ?? ""), p.dificultad ? `${game.i18n.localize("Hitos.Dificultad")} ${p.dificultad}` : ""].filter(Boolean).join(" · "),
    mods, weapon, attack: !!p.damage
  });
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

function pushPenalties(actor, mods, opts = {}) {
  if (opts.penalizar === false || opts.penalizar === "false") return;
  const g = currentGame();
  const s = actor.system;
  if (g.engine === "taura") {
    if (opts.fisica && toInt(s.taura?.penalizacionFisica)) mods.push({ label: game.i18n.localize("Hitos.Taura.Salud"), value: toInt(s.taura.penalizacionFisica) });
    if (opts.social && toInt(s.taura?.penalizacionSocial)) mods.push({ label: game.i18n.localize("Hitos.Taura.Cordura"), value: toInt(s.taura.penalizacionSocial) });
  } else if (s.resistencia) {
    if (toInt(s.resistencia.mod)) mods.push({ label: game.i18n.localize("Hitos.Resistencia"), value: toInt(s.resistencia.mod) });
    if (mentalHealthEnabled() && toInt(s.estabilidadMental?.mod)) mods.push({ label: game.i18n.localize("Hitos.EstabilidadMental"), value: toInt(s.estabilidadMental.mod) });
  }
  if (toInt(opts.modificador)) mods.push({ label: game.i18n.localize("Hitos.Roll.Modificador"), value: toInt(opts.modificador) });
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
/*  Activar aspectos (puntos dramáticos)        */
/* -------------------------------------------- */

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
    roll = await new Roll(`${n}d10`).evaluate();
    fresh = roll.dice[0].results.map(r => r.result);
  }
  const dice = [...kept, ...fresh].sort((a, b) => a - b);
  const value = positive ? positiveValue(dice) : negativeValue(dice);
  const crit = critInfo(dice);
  const total = value + toInt(flags.modTotal);

  let damage = null;
  if (flags.weapon && actor) {
    const M = positive ? value : null;
    damage = await computeDamage(actor, flags.weapon, dice, crit, { M });
  }
  let target = flags.target ? { ...flags.target } : null;
  if (target) target.hit = !crit.fumble && (crit.critical || total >= target.defensa);

  const newFlags = {
    ...flags,
    previous: flags.dice,
    dice, total, crit, damage, target,
    aspect: positive ? "positive" : "negative",
    subtitle: `${flags.subtitle ? flags.subtitle + " · " : ""}${game.i18n.localize(positive ? "Hitos.Aspecto.Positivo" : "Hitos.Aspecto.Negativo")}`
  };
  return postCard(actor, newFlags, roll, actor ? null : message.speaker);
}

/* -------------------------------------------- */
/*  Aplicar daño desde el chat                  */
/* -------------------------------------------- */

export async function applyDamageFromMessage(message, { half = false, ignoreArmor = false } = {}) {
  const flags = message.flags?.[SYSTEM];
  if (!flags?.damage) return;
  let tokens = canvas.tokens?.controlled ?? [];
  if (!tokens.length && flags.target?.tokenUuid) {
    const t = await fromUuid(flags.target.tokenUuid);
    if (t?.object) tokens = [t.object];
  }
  if (!tokens.length) return ui.notifications.warn(game.i18n.localize("Hitos.Danio.SinObjetivo"));
  const amount = half ? Math.floor(flags.damage.total / 2) : flags.damage.total;
  const results = [];
  for (const token of tokens) {
    const actor = token.actor;
    if (!actor?.isOwner) continue;
    const r = await actor.applyDamage(amount, { ignoreArmor, tipo: flags.damage.tipo });
    if (r) results.push(r);
  }
  if (!results.length) return;
  const content = await renderTemplate("systems/hitos/templates/chat/damage-card.hbs", { results, theme: currentGame().theme });
  return ChatMessage.create({ content, speaker: ChatMessage.getSpeaker(), whisper: game.users.filter(u => u.isGM).map(u => u.id) });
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
      if (action === "aspect") return activateAspect(message);
      if (action === "damage") return applyDamageFromMessage(message);
      if (action === "damage-half") return applyDamageFromMessage(message, { half: true });
      if (action === "damage-noarmor") return applyDamageFromMessage(message, { ignoreArmor: true });
    });
  });
}

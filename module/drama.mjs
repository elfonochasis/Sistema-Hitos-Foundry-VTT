/**
 * Gestión del Drama: contador en la lista de jugadores, forzar aspectos
 * (el jugador acepta y gana un punto o rechaza y paga uno) y reinicio de sesión.
 */
import { currentGame } from "./config/games.mjs";
import { toInt } from "./data/fields.mjs";
import { emitSocket, onSocket } from "./socket.mjs";

const { DialogV2 } = foundry.applications.api;

/** Rutas de todos los aspectos que se pueden tachar como usados. */
export function spentPaths(actor) {
  const s = actor.system;
  const paths = [];
  for (const [k, v] of Object.entries(s.atributos ?? {})) if (v?.spent) paths.push(`system.atributos.${k}.spent`);
  for (const [k, v] of Object.entries(s.habilidades ?? {})) if (v?.spent) paths.push(`system.habilidades.${k}.spent`);
  for (let i = 1; i <= 5; i++) if (s[`hito${i}`]?.spent) paths.push(`system.hito${i}.spent`);
  if (s.complicacion?.spent) paths.push("system.complicacion.spent");
  return paths;
}

/** Recupera los aspectos usados de un actor (y opcionalmente su Drama). */
export async function restActor(actor, { drama = false } = {}) {
  const update = Object.fromEntries(spentPaths(actor).map(p => [p, false]));
  const s = actor.system;
  if (s.habilidadesExtra?.some(e => e.spent)) update["system.habilidadesExtra"] = s._source.habilidadesExtra.map(e => ({ ...e, spent: false }));
  if (s.estados?.some(e => e.spent)) update["system.estados"] = s._source.estados.map(e => ({ ...e, spent: false }));
  if (drama && s.drama) update["system.drama.value"] = toInt(s.drama.max);
  // Taura: el descanso elimina la toxicidad y recupera la Fatiga.
  if (s.taura && currentGame().engine === "taura") {
    if (toInt(s.taura.toxicidad?.value)) update["system.taura.toxicidad.value"] = 0;
    if (s.taura.fatiga && toInt(s.taura.fatiga.value) < toInt(s.taura.fatiga.max)) update["system.taura.fatiga.value"] = toInt(s.taura.fatiga.max);
  }
  // Mundo roto: el descanso quita el aspecto «Exhausto» de los rituales y el «Agotado» de los usos menores.
  const tired = [game.i18n.localize("Hitos.Ritual.Exhausto"), game.i18n.localize("Hitos.MR.Agotado")];
  if (s.estados?.some(e => tired.includes(e.nombre))) {
    update["system.estados"] = (update["system.estados"] ?? s._source.estados).filter(e => !tired.includes(e.nombre));
  }
  if (!foundry.utils.isEmpty(update)) await actor.update(update);
  if (actor.getFlag("hitos", "murmulloExposiciones")) await actor.unsetFlag("hitos", "murmulloExposiciones");
}

/** Nueva sesión: todos los personajes recuperan aspectos y Drama. */
export async function newSession() {
  if (!game.user.isGM) return;
  const ok = await DialogV2.confirm({
    window: { title: game.i18n.localize("Hitos.Sesion.Titulo"), icon: "fa-solid fa-rotate" },
    content: `<p>${game.i18n.localize("Hitos.Sesion.Confirmar")}</p>`,
    rejectClose: false
  });
  if (!ok) return;
  const actors = game.actors.filter(a => a.type === "character");
  for (const a of actors) await restActor(a, { drama: true });
  ChatMessage.create({
    content: `<div class="hitos-card hitos-theme-${currentGame().theme}"><header class="hitos-card__head"><h3><i class="fa-solid fa-rotate"></i> ${game.i18n.localize("Hitos.Sesion.Titulo")}</h3></header>
      <p class="hitos-card__note">${game.i18n.format("Hitos.Sesion.Hecho", { n: actors.length })}</p></div>`
  });
}

/** Lista de aspectos de un actor para elegir. */
function aspectList(actor) {
  const s = actor.system;
  const out = [];
  for (let i = 1; i <= 5; i++) if (s[`hito${i}`]?.value) out.push(s[`hito${i}`].value);
  if (s.complicacion?.value) out.push(s.complicacion.value);
  for (const a of Object.values(s.atributos ?? {})) if (a?.concept) out.push(a.concept);
  for (const h of Object.values(s.habilidades ?? {})) if (h?.concept) out.push(h.concept);
  for (const e of s.estados ?? []) if (e.nombre) out.push(e.nombre);
  return [...new Set(out)];
}

/** El director fuerza un aspecto de un personaje. */
export async function forceAspect(actor) {
  if (!game.user.isGM || !actor) return;
  const options = aspectList(actor).map(a => `<option value="${foundry.utils.escapeHTML?.(a) ?? a}">${a}</option>`).join("");
  const data = await DialogV2.prompt({
    window: { title: game.i18n.format("Hitos.Forzar.Titulo", { name: actor.name }), icon: "fa-solid fa-hand-point-right" },
    content: `<div class="form-group"><label>${game.i18n.localize("Hitos.Forzar.Aspecto")}</label><select name="aspecto"><option value="">—</option>${options}</select></div>
      <div class="form-group"><label>${game.i18n.localize("Hitos.Forzar.Otro")}</label><input type="text" name="otro"/></div>
      <div class="form-group"><label>${game.i18n.localize("Hitos.Forzar.Situacion")}</label><input type="text" name="situacion"/></div>
      <p class="hitos-hint">${game.i18n.localize("Hitos.Forzar.Ayuda")}</p>`,
    ok: { label: game.i18n.localize("Hitos.Forzar.Enviar"), callback: (ev, button) => ({ aspect: button.form.elements.otro.value || button.form.elements.aspecto.value, situation: button.form.elements.situacion.value }) },
    rejectClose: false
  });
  if (!data?.aspect) return;
  const owners = game.users.filter(u => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"));
  if (!owners.length) {
    ui.notifications.info(game.i18n.localize("Hitos.Forzar.SinJugador"));
    return resolveForce(actor, data.aspect, true, data.situation);
  }
  for (const u of owners) emitSocket("forceAspect", { to: u.id, actorUuid: actor.uuid, aspect: data.aspect, situation: data.situation });
  ui.notifications.info(game.i18n.format("Hitos.Forzar.Enviado", { name: owners.map(u => u.name).join(", ") }));
}

/** Aplica la decisión: aceptar suma un punto; rechazar cuesta uno. */
async function resolveForce(actor, aspect, accepted, situation = "") {
  const drama = toInt(actor.system.drama?.value);
  if (!accepted && drama < 1) {
    ui.notifications.warn(game.i18n.localize("Hitos.Forzar.SinPuntos"));
    accepted = true;
  }
  await actor.update({ "system.drama.value": accepted ? drama + 1 : drama - 1 });
  const key = accepted ? "Hitos.Forzar.Acepta" : "Hitos.Forzar.Rechaza";
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme} ${accepted ? "is-fumble" : ""}"><header class="hitos-card__head"><h3><i class="fa-solid fa-masks-theater"></i> «${aspect}»</h3>
      ${situation ? `<span class="hitos-card__sub">${situation}</span>` : ""}</header>
      <p class="hitos-card__note">${game.i18n.format(key, { name: actor.name })}</p></div>`
  });
}

export function registerDrama() {
  onSocket("forceAspect", async msg => {
    const actor = await fromUuid(msg.actorUuid);
    if (!actor) return;
    const choice = await DialogV2.wait({
      window: { title: game.i18n.localize("Hitos.Forzar.Recibido"), icon: "fa-solid fa-masks-theater" },
      classes: ["hitos", "hitos-dialog", `hitos-theme-${currentGame().theme}`],
      content: `<p>${game.i18n.format("Hitos.Forzar.Pregunta", { name: actor.name, aspect: msg.aspect })}</p>${msg.situation ? `<p><i>${msg.situation}</i></p>` : ""}`,
      buttons: [
        { action: "accept", label: game.i18n.localize("Hitos.Forzar.BotonAceptar"), icon: "fa-solid fa-check", default: true },
        { action: "reject", label: game.i18n.localize("Hitos.Forzar.BotonRechazar"), icon: "fa-solid fa-xmark" }
      ],
      rejectClose: false
    });
    await resolveForce(actor, msg.aspect, choice !== "reject", msg.situation);
  });

  // Drama de cada personaje junto al nombre del jugador.
  Hooks.on("renderPlayers", (app, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;
    for (const li of root.querySelectorAll("[data-user-id]")) {
      const user = game.users.get(li.dataset.userId);
      const actor = user?.character;
      li.querySelector(".hitos-player-drama")?.remove();
      if (!actor?.system?.drama) continue;
      const span = document.createElement("span");
      span.className = "hitos-player-drama";
      span.title = game.i18n.format("Hitos.Drama.Jugador", { name: actor.name });
      span.innerHTML = `<i class="fa-solid fa-masks-theater"></i> ${toInt(actor.system.drama.value)}`;
      li.append(span);
    }
  });
  Hooks.on("updateActor", (actor, changes) => {
    if (foundry.utils.hasProperty(changes, "system.drama") && game.users.some(u => u.character === actor)) ui.players?.render();
  });
}

/* -------------------------------------------- */
/*  2084: puntos de ciudadanía                  */
/* -------------------------------------------- */

/** Sanción por defecto según la gravedad (la leve es la del ejemplo del manual; el resto, orientativo). */
export const INFRACCIONES = { leve: 5, grave: 15, muyGrave: 30 };

/**
 * El director registra una infracción (resta puntos) o un mérito (los suma) en el expediente.
 * Si el saldo llega a 0, la licencia queda revocada y el ciudadano se da de baja.
 */
export async function citizenshipDialog(actor) {
  if (!game.user.isGM || !actor.system.ciudadania) return;
  const L = k => game.i18n.localize(k);
  const options = Object.entries(INFRACCIONES).map(([k, v]) => `<option value="${k}" data-points="${v}">${L(`Hitos.Ciudadania.${k}`)} (−${v})</option>`).join("");
  const res = await DialogV2.wait({
    window: { title: `${L("Hitos.Ciudadania.Titulo")}: ${actor.name}`, icon: "fa-solid fa-scale-balanced" },
    content: `<div class="form-group"><label>${L("Hitos.Ciudadania.Saldo")}</label><div class="form-fields"><b>${toInt(actor.system.ciudadania.value)}</b></div></div>
      <div class="form-group"><label>${L("Hitos.Ciudadania.Gravedad")}</label><select name="gravedad" onchange="this.form.elements.puntos.value=this.selectedOptions[0].dataset.points">${options}</select></div>
      <div class="form-group"><label>${L("Hitos.Ciudadania.Puntos")}</label><input type="number" name="puntos" value="${INFRACCIONES.leve}" min="0"/></div>
      <div class="form-group"><label>${L("Hitos.Ciudadania.Motivo")}</label><input type="text" name="motivo" placeholder="${L("Hitos.Ciudadania.MotivoEj")}"/></div>`,
    buttons: [
      { action: "infraccion", label: L("Hitos.Ciudadania.Sancionar"), icon: "fa-solid fa-gavel", default: true,
        callback: (ev, b) => ({ sign: -1, puntos: toInt(b.form.elements.puntos.value), motivo: b.form.elements.motivo.value, gravedad: b.form.elements.gravedad.value }) },
      { action: "merito", label: L("Hitos.Ciudadania.Merito"), icon: "fa-solid fa-award",
        callback: (ev, b) => ({ sign: 1, puntos: toInt(b.form.elements.puntos.value), motivo: b.form.elements.motivo.value }) }
    ],
    rejectClose: false
  });
  if (!res?.puntos) return;
  return changeCitizenship(actor, res.sign * res.puntos, res.motivo, res.gravedad);
}

export async function changeCitizenship(actor, delta, motivo = "", gravedad = null) {
  const before = toInt(actor.system.ciudadania.value);
  const after = Math.max(0, before + delta);
  await actor.update({ "system.ciudadania.value": after });
  const revoked = after <= 0 && delta < 0;
  const L = k => game.i18n.localize(k);
  const head = delta < 0 ? `${L("Hitos.Ciudadania.Infraccion")}${gravedad ? ` ${L(`Hitos.Ciudadania.${gravedad}`).toLowerCase()}` : ""}` : L("Hitos.Ciudadania.Merito");
  return ChatMessage.create({
    speaker: { alias: L("Hitos.Ciudadania.Ministerio") },
    content: `<div class="hitos-card hitos-theme-${currentGame().theme} ${revoked ? "is-fumble" : ""}"><header class="hitos-card__head"><h3><i class="fa-solid fa-${delta < 0 ? "gavel" : "award"}"></i> ${head}</h3>
      <span class="hitos-card__sub">${actor.name}</span></header>
      ${motivo ? `<p class="hitos-card__note">${foundry.utils.escapeHTML(motivo)}</p>` : ""}
      <p class="hitos-card__note">${game.i18n.format("Hitos.Ciudadania.Cambio", { before, after, delta: delta > 0 ? `+${delta}` : delta })}</p>
      ${revoked ? `<div class="hitos-card__banner fumble">${L("Hitos.Ciudadania.Revocada")}</div>` : ""}</div>`
  });
}

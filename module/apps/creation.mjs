/**
 * Asistente de creación de personajes (motor clásico) y registro de evolución.
 *
 * Creación: el jugador elige el nivel de poder de la campaña (Guía Genérica, tabla 1),
 * reparte los puntos de característica y de habilidad con contadores en vivo y el
 * asistente comprueba mínimos y máximos antes de aplicar. Una raza con tabla propia
 * puede ajustar los valores con el nivel «Personalizado».
 *
 * Evolución: entre historias, un «cambio» redistribuye puntos y una «mejora» cuesta
 * un punto de Drama máximo. Cada paso queda anotado en el registro del personaje.
 */
import { currentGame, skillLabel } from "../config/games.mjs";
import { toInt } from "../data/fields.mjs";

const { DialogV2 } = foundry.applications.api;

/** Tabla 1 de la Guía Genérica: puntos y máximos por nivel de poder. */
export const POWER_LEVELS = {
  titanes: { label: "Hitos.Creacion.Nivel.titanes", attr: 30, attrMax: 12, skill: 50, skillMax: 12, drama: 2 },
  heroes: { label: "Hitos.Creacion.Nivel.heroes", attr: 24, attrMax: 10, skill: 40, skillMax: 10, drama: 3 },
  protagonistas: { label: "Hitos.Creacion.Nivel.protagonistas", attr: 18, attrMax: 9, skill: 40, skillMax: 9, drama: 4 },
  corriente: { label: "Hitos.Creacion.Nivel.corriente", attr: 16, attrMax: 7, skill: 35, skillMax: 7, drama: 5 }
};

const L = k => game.i18n.localize(k);
const F = (k, d) => game.i18n.format(k, d);

/** Abre el asistente para un personaje del motor clásico. */
export async function openCreationWizard(actor) {
  const g = currentGame();
  if (g.engine !== "classic" || actor?.type !== "character") return ui.notifications.warn(L("Hitos.Creacion.SoloClasico"));
  if (!actor.isOwner) return;
  const s = actor.system;
  const saved = actor.getFlag("hitos", "creacion") ?? {};
  const level = saved.nivel ?? "protagonistas";
  const attrs = Object.entries(s.atributos).map(([k, a]) => ({ key: k, label: L(a.label), value: toInt(s._source.atributos[k]?.value) }));
  const skills = g.skills.map(k => ({ key: k, label: s.habilidades[k]?.concept || L(skillLabel(k) || s.habilidades[k]?.label || k), value: toInt(s._source.habilidades[k]?.value) }));
  const extras = (s._source.habilidadesExtra ?? []).map((e, i) => ({ index: i, label: e.nombre || "—", value: toInt(e.valor) }));
  const levelOptions = Object.entries(POWER_LEVELS).map(([k, v]) =>
    `<option value="${k}" ${k === level ? "selected" : ""}>${L(v.label)} (${v.attr}/${v.attrMax} · ${v.skill}/${v.skillMax} · ${L("Hitos.Drama")} ${v.drama})</option>`).join("")
    + `<option value="custom" ${level === "custom" ? "selected" : ""}>${L("Hitos.Creacion.Nivel.custom")}</option>`;
  const custom = saved.custom ?? POWER_LEVELS.protagonistas;
  const row = (name, label, value) => `<label class="hitos-wizard__row"><span>${label}</span><input type="number" name="${name}" value="${value}" min="0" max="20"/></label>`;
  const content = `<div class="hitos-wizard">
    <p class="hint">${L("Hitos.Creacion.Intro")}</p>
    <div class="form-group"><label>${L("Hitos.Creacion.NivelPoder")}</label><select name="nivel">${levelOptions}</select></div>
    <div class="hitos-wizard__custom" ${level === "custom" ? "" : "hidden"}>
      ${["attr", "attrMax", "skill", "skillMax", "drama"].map(k => `<label>${L(`Hitos.Creacion.C.${k}`)} <input type="number" name="c_${k}" value="${custom[k]}" min="0"/></label>`).join("")}
    </div>
    <label class="hitos-wizard__row"><span>${L("Hitos.Concepto")}</span><input type="text" name="concepto" value="${foundry.utils.escapeHTML(s.concepto ?? "")}"/></label>
    <h4>${L("Hitos.Atributos")} <span class="hitos-wizard__count" data-count="attr"></span></h4>
    <div class="hitos-wizard__grid">${attrs.map(a => row(`a_${a.key}`, a.label, a.value)).join("")}</div>
    <h4>${L("Hitos.Habilidades")} <span class="hitos-wizard__count" data-count="skill"></span></h4>
    <div class="hitos-wizard__grid">${skills.map(k => row(`s_${k.key}`, k.label, k.value)).join("")}${extras.map(e => row(`e_${e.index}`, e.label, e.value)).join("")}</div>
    <ul class="hitos-wizard__problems"></ul>
  </div>`;

  const limits = form => {
    const n = form.elements.nivel.value;
    if (n !== "custom") return POWER_LEVELS[n];
    return Object.fromEntries(["attr", "attrMax", "skill", "skillMax", "drama"].map(k => [k, toInt(form.elements[`c_${k}`].value)]));
  };
  const check = form => {
    const lim = limits(form);
    const vals = p => Array.from(form.querySelectorAll(`input[name^="${p}"]`)).map(i => toInt(i.value));
    const av = vals("a_"), sv = [...vals("s_"), ...vals("e_")];
    const aSum = av.reduce((a, b) => a + b, 0), sSum = sv.reduce((a, b) => a + b, 0);
    const problems = [];
    if (aSum !== lim.attr) problems.push(F("Hitos.Creacion.P.Attr", { used: aSum, total: lim.attr }));
    if (av.some(v => v < 1)) problems.push(L("Hitos.Creacion.P.AttrMin"));
    if (av.some(v => v > lim.attrMax)) problems.push(F("Hitos.Creacion.P.AttrMax", { max: lim.attrMax }));
    if (sSum !== lim.skill) problems.push(F("Hitos.Creacion.P.Skill", { used: sSum, total: lim.skill }));
    if (sv.some(v => v > lim.skillMax)) problems.push(F("Hitos.Creacion.P.SkillMax", { max: lim.skillMax }));
    const n = sv.filter(v => v > 0).length;
    if (n < 7 || n > 14) problems.push(F("Hitos.Creacion.P.SkillCount", { n }));
    return { lim, aSum, sSum, problems };
  };
  const refresh = form => {
    const { lim, aSum, sSum, problems } = check(form);
    form.querySelector('[data-count="attr"]').textContent = F("Hitos.Creacion.Contador", { used: aSum, total: lim.attr, max: lim.attrMax });
    form.querySelector('[data-count="skill"]').textContent = F("Hitos.Creacion.Contador", { used: sSum, total: lim.skill, max: lim.skillMax });
    form.querySelector('[data-count="attr"]').classList.toggle("bad", aSum !== lim.attr);
    form.querySelector('[data-count="skill"]').classList.toggle("bad", sSum !== lim.skill);
    form.querySelector(".hitos-wizard__custom").hidden = form.elements.nivel.value !== "custom";
    form.querySelector(".hitos-wizard__problems").innerHTML = problems.map(p => `<li>${p}</li>`).join("");
    for (const i of form.querySelectorAll('input[name^="a_"]')) i.classList.toggle("bad", toInt(i.value) > lim.attrMax || toInt(i.value) < 1);
    for (const i of form.querySelectorAll('input[name^="s_"], input[name^="e_"]')) i.classList.toggle("bad", toInt(i.value) > lim.skillMax);
  };

  const result = await DialogV2.wait({
    window: { title: F("Hitos.Creacion.Titulo", { name: actor.name }), icon: "fa-solid fa-wand-magic-sparkles" },
    classes: ["hitos", "hitos-dialog", `hitos-theme-${g.theme}`],
    position: { width: 560 },
    content,
    render: (event, dialog) => {
      const form = (dialog.element ?? dialog).querySelector("form");
      if (!form) return;
      form.addEventListener("input", () => refresh(form));
      form.addEventListener("change", () => refresh(form));
      refresh(form);
    },
    buttons: [{
      action: "apply", label: L("Hitos.Creacion.Aplicar"), icon: "fa-solid fa-check", default: true,
      callback: (ev, button) => {
        const form = button.form;
        const { lim, problems } = check(form);
        return { form: new foundry.applications.ux.FormDataExtended(form).object, lim, problems };
      }
    }, { action: "cancel", label: L("Cancel") }],
    rejectClose: false
  });
  if (!result?.form) return;
  if (result.problems.length) {
    const ok = await DialogV2.confirm({
      window: { title: L("Hitos.Creacion.Avisos") },
      content: `<p>${L("Hitos.Creacion.AplicarIgual")}</p><ul>${result.problems.map(p => `<li>${p}</li>`).join("")}</ul>`,
      rejectClose: false
    });
    if (!ok) return;
  }
  const fd = result.form;
  const update = { "system.concepto": fd.concepto ?? s.concepto };
  for (const a of attrs) update[`system.atributos.${a.key}.value`] = toInt(fd[`a_${a.key}`]);
  for (const k of skills) update[`system.habilidades.${k.key}.value`] = toInt(fd[`s_${k.key}`]);
  if (extras.length) update["system.habilidadesExtra"] = (s._source.habilidadesExtra ?? []).map((e, i) => ({ ...e, valor: toInt(fd[`e_${i}`]) }));
  update["system.drama.max"] = result.lim.drama;
  update["system.drama.value"] = result.lim.drama;
  update["flags.hitos.creacion"] = { nivel: fd.nivel, custom: fd.nivel === "custom" ? result.lim : undefined };
  await actor.update(update);
  ui.notifications.info(F("Hitos.Creacion.Hecho", { name: actor.name }));
}

/* -------------------------------------------- */
/*  Evolución: cambio y mejora                  */
/* -------------------------------------------- */

/** Registra un cambio o una mejora. La mejora reduce en 1 el Drama máximo. */
export async function openEvolution(actor) {
  if (!actor?.isOwner || actor.type !== "character") return;
  const s = actor.system;
  const log = actor.getFlag("hitos", "evolucion") ?? [];
  const history = log.length
    ? `<ol class="hitos-evolution__log">${log.slice().reverse().map(e => `<li><b>${L(`Hitos.Evolucion.${e.tipo}`)}</b> · <small>${e.fecha}</small><br>${foundry.utils.escapeHTML(e.texto)}</li>`).join("")}</ol>`
    : `<p class="hint">${L("Hitos.Evolucion.Vacio")}</p>`;
  const res = await DialogV2.wait({
    window: { title: F("Hitos.Evolucion.Titulo", { name: actor.name }), icon: "fa-solid fa-arrow-trend-up" },
    classes: ["hitos", "hitos-dialog", `hitos-theme-${currentGame().theme}`],
    position: { width: 520 },
    content: `<div class="hitos-evolution">
      <p class="hint">${L("Hitos.Evolucion.Intro")}</p>
      <div class="form-group"><label>${L("Hitos.Evolucion.Tipo")}</label><select name="tipo">
        <option value="cambio">${L("Hitos.Evolucion.cambio")}</option>
        <option value="mejora">${L("Hitos.Evolucion.mejora")} (${L("Hitos.Drama")} ${toInt(s.drama?.max)} → ${Math.max(0, toInt(s.drama?.max) - 1)})</option>
      </select></div>
      <div class="form-group stacked"><label>${L("Hitos.Evolucion.Que")}</label><textarea name="texto" rows="3" placeholder="${L("Hitos.Evolucion.Ejemplo")}"></textarea></div>
      <h4>${L("Hitos.Evolucion.Historial")}</h4>${history}</div>`,
    buttons: [{
      action: "save", label: L("Hitos.Evolucion.Anotar"), icon: "fa-solid fa-pen", default: true,
      callback: (ev, b) => ({ tipo: b.form.elements.tipo.value, texto: b.form.elements.texto.value.trim() })
    }, { action: "cancel", label: L("Cancel") }],
    rejectClose: false
  });
  if (!res?.texto) return;
  const update = { "flags.hitos.evolucion": [...log, { tipo: res.tipo, texto: res.texto, fecha: new Date().toLocaleDateString(game.i18n.lang) }] };
  if (res.tipo === "mejora") {
    if (toInt(s.drama?.max) < 1) return ui.notifications.warn(L("Hitos.Evolucion.SinDrama"));
    update["system.drama.max"] = toInt(s.drama.max) - 1;
    update["system.drama.value"] = Math.min(toInt(s.drama.value), toInt(s.drama.max) - 1);
  }
  await actor.update(update);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="hitos-card hitos-theme-${currentGame().theme}"><header class="hitos-card__head"><h3><i class="fa-solid fa-arrow-trend-up"></i> ${L(`Hitos.Evolucion.${res.tipo}`)}</h3><span class="hitos-card__sub">${actor.name}</span></header>
      <p class="hitos-card__note">${foundry.utils.escapeHTML(res.texto)}</p>
      ${res.tipo === "mejora" ? `<p class="hitos-card__note">${F("Hitos.Evolucion.DramaBaja", { max: toInt(s.drama.max) - 1 })}</p>` : ""}</div>`
  });
}

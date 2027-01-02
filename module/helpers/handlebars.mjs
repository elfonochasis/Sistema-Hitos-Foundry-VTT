/** Ayudantes de Handlebars y plantillas parciales. */
export function registerHandlebars() {
  const H = Handlebars;
  H.registerHelper("hitosSigned", n => {
    n = Number(n) || 0;
    return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
  });
  H.registerHelper("hitosEq", (a, b) => a === b);
  H.registerHelper("hitosIncludes", (arr, v) => Array.isArray(arr) && arr.includes(v));
  H.registerHelper("hitosAdd", (a, b) => (Number(a) || 0) + (Number(b) || 0));
  H.registerHelper("hitosDefined", v => v !== null && v !== undefined && v !== "");
  H.registerHelper("hitosString", v => (v === null || v === undefined) ? "" : String(v));
  H.registerHelper("hitosAnyHit", (targets, success) => success === true || (Array.isArray(targets) && targets.some(t => t.hit)));
  H.registerHelper("hitosPercent", (value, max) => {
    const m = Number(max) || 0;
    return m ? Math.max(0, Math.min(100, Math.round(((Number(value) || 0) / m) * 100))) : 0;
  });
  H.registerHelper("hitosStrip", html => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

  // Ayudantes antiguos conservados por compatibilidad con plantillas de usuarios.
  H.registerHelper("math", (l, op, r) => {
    l = parseFloat(l); r = parseFloat(r);
    return { "+": l + r, "-": l - r, "*": l * r, "/": l / r, "%": l % r }[op];
  });
  H.registerHelper("concat", (...args) => args.slice(0, -1).filter(a => typeof a !== "object").join(""));
  H.registerHelper("toLowerCase", s => String(s ?? "").toLowerCase());
  H.registerHelper("times", (n, block) => {
    let out = "";
    for (let i = 0; i < Math.min(200, n); i++) out += block.fn(i);
    return out;
  });

  return foundry.applications.handlebars.loadTemplates({
    "hitos.item-row": "systems/hitos/templates/actor/parts/item-row.hbs",
    "hitos.aspect": "systems/hitos/templates/actor/parts/aspect.hbs",
    "hitos.hitos-block": "systems/hitos/templates/actor/parts/hitos-block.hbs",
    "hitos.effects": "systems/hitos/templates/actor/parts/effects.hbs",
    "hitos.estados": "systems/hitos/templates/actor/parts/estados.hbs"
  });
}

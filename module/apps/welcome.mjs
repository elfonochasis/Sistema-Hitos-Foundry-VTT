/** Pantalla de bienvenida con la imagen del juego activo y consejos rápidos. */
import { currentGame } from "../config/games.mjs";

const { DialogV2 } = foundry.applications.api;

export async function showWelcome({ force = false } = {}) {
  const version = game.system.version;
  if (!force && (!game.settings.get("hitos", "showWelcome") || game.settings.get("hitos", "welcomeSeen") === version)) return;
  const g = currentGame();
  const tips = ["Tirar", "Atajos", "Aspectos", "Objetivos", "Drama", "Buscador", "Enlaces"]
    .map(k => `<li>${game.i18n.localize(`Hitos.Bienvenida.Tip.${k}`)}</li>`).join("");
  const gmTips = game.user.isGM ? ["Sesion", "Forzar", "Importar", "Terror"].map(k => `<li>${game.i18n.localize(`Hitos.Bienvenida.Tip.${k}`)}</li>`).join("") : "";
  await DialogV2.prompt({
    window: { title: game.i18n.format("Hitos.Bienvenida.Titulo", { game: game.i18n.localize(g.label) }), icon: "fa-solid fa-dice-d10" },
    classes: ["hitos", "hitos-dialog", "hitos-welcome", `hitos-theme-${g.theme}`],
    position: { width: 520 },
    content: `<div class="hitos-welcome__hero"><img src="systems/hitos/assets/themes/${g.theme}.svg" alt=""/>
        <div><h2>${game.i18n.localize(g.label)}</h2><p>${g.publisher}</p></div></div>
      <p>${game.i18n.format("Hitos.Bienvenida.Intro", { version })}</p>
      <ul class="hitos-welcome__tips">${tips}${gmTips}</ul>`,
    ok: { label: game.i18n.localize("Hitos.Bienvenida.Entendido"), icon: "fa-solid fa-check" },
    rejectClose: false
  });
  await game.settings.set("hitos", "welcomeSeen", version);
}

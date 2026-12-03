import { GAMES, currentGameId } from "../config/games.mjs";
import { ringData, applyRingsToWorld } from "../documents/documents.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Ventana para elegir el juego que usa el mundo. Cada tarjeta muestra el
 * tema visual del juego para que el director vea cómo quedarán las hojas.
 */
export class GameSelector extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hitos-game-selector",
    classes: ["hitos", "hitos-selector"],
    tag: "div",
    window: { title: "Hitos.Selector.Title", icon: "fa-solid fa-book-open", resizable: true },
    position: { width: 860, height: "auto" },
    actions: { choose: GameSelector.#onChoose }
  };

  static PARTS = {
    main: { template: "systems/hitos/templates/apps/game-selector.hbs", scrollable: [".hitos-selector-grid"] }
  };

  async _prepareContext() {
    const current = currentGameId();
    const games = Object.entries(GAMES).map(([id, g]) => ({
      id,
      label: game.i18n.localize(g.label),
      tagline: g.publisher,
      theme: g.theme,
      active: id === current,
      features: this.#features(g)
    }));
    return { games, isGM: game.user.isGM };
  }

  #features(g) {
    const f = [];
    if (g.engine === "taura") f.push(game.i18n.localize("Hitos.Selector.F.Taura"));
    if (g.mentalHealth) f.push(game.i18n.localize("Hitos.Selector.F.Mental"));
    if (g.degeneracion) f.push(game.i18n.localize("Hitos.Degeneracion.Titulo"));
    for (const c of g.counters) f.push(game.i18n.localize(`Hitos.Contador.${c}`));
    if (g.implants) f.push(game.i18n.localize("Hitos.Selector.F.Implantes"));
    if (g.races) f.push(game.i18n.localize("Hitos.Selector.F.Razas"));
    if (g.powers) f.push(game.i18n.localize(g.powers));
    return f;
  }

  static async #onChoose(event, target) {
    if (!game.user.isGM) return;
    const id = target.dataset.game;
    const g = GAMES[id];
    if (!g) return;
    const changed = id !== currentGameId();
    const previousRing = ringData().colors;
    await game.settings.set("hitos", "gameModule", id);
    await game.settings.set("hitos", "mentalHealthEnabled", !!g.mentalHealth);
    await game.settings.set("hitos", "gameChosen", true);
    this.close();
    if (changed && game.settings.get("hitos", "tokenRings")) await applyRingsToWorld({ previous: previousRing, enable: false });
    if (changed) {
      const SC = foundry.applications.settings?.SettingsConfig;
      if (SC?.reloadConfirm) await SC.reloadConfirm({ world: true });
      else foundry.utils.debouncedReload();
    }
  }
}

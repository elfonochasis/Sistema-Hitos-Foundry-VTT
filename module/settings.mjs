import { GAMES } from "./config/games.mjs";
import { GameSelector } from "./apps/game-selector.mjs";

export function registerSettings() {
  const choices = Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, g.label]));

  game.settings.registerMenu("hitos", "gameSelector", {
    name: "Hitos.Settings.Selector.Name",
    label: "Hitos.Settings.Selector.Label",
    hint: "Hitos.Settings.Selector.Hint",
    icon: "fa-solid fa-book-open",
    type: GameSelector,
    restricted: true
  });

  game.settings.register("hitos", "gameModule", {
    name: "Hitos.Settings.Game.Name",
    hint: "Hitos.Settings.Game.Hint",
    scope: "world",
    config: true,
    requiresReload: true,
    type: String,
    choices,
    default: "cultos"
  });

  game.settings.register("hitos", "mentalHealthEnabled", {
    name: "Hitos.EnableMentalHealth",
    hint: "Hitos.EnableMentalHealthHint",
    scope: "world",
    config: true,
    requiresReload: true,
    type: Boolean,
    default: true
  });

  game.settings.register("hitos", "realisticCrits", {
    name: "Hitos.Settings.Realistic.Name",
    hint: "Hitos.Settings.Realistic.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false
  });

  game.settings.register("hitos", "themeChat", {
    name: "Hitos.Settings.ThemeChat.Name",
    hint: "Hitos.Settings.ThemeChat.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => document.body.classList.toggle("hitos-chat-themed", game.settings.get("hitos", "themeChat"))
  });

  game.settings.register("hitos", "autoStatus", {
    name: "Hitos.Settings.AutoStatus.Name",
    hint: "Hitos.Settings.AutoStatus.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register("hitos", "tokenRings", {
    name: "Hitos.Settings.TokenRings.Name",
    hint: "Hitos.Settings.TokenRings.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: async value => {
      if (!value || !game.user.isGM) return;
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: game.i18n.localize("Hitos.Settings.TokenRings.Name") },
        content: `<p>${game.i18n.localize("Hitos.Anillos.Preguntar")}</p>`,
        rejectClose: false
      });
      if (!ok) return;
      const { applyRingsToWorld } = await import("./documents/documents.mjs");
      const n = await applyRingsToWorld();
      ui.notifications.info(game.i18n.format("Hitos.Anillos.Hecho", { n }));
    }
  });

  game.settings.register("hitos", "groupMinions", {
    name: "Hitos.Settings.GroupMinions.Name",
    hint: "Hitos.Settings.GroupMinions.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register("hitos", "movement", {
    name: "Hitos.Settings.Movement.Name",
    hint: "Hitos.Settings.Movement.Hint",
    scope: "world",
    config: true,
    type: Number,
    default: 10
  });

  game.settings.register("hitos", "compendiumLanguage", {
    name: "Hitos.Settings.CompendiumLanguage.Name",
    hint: "Hitos.Settings.CompendiumLanguage.Hint",
    scope: "world",
    config: true,
    type: String,
    choices: { auto: "Hitos.Settings.CompendiumLanguage.Auto", es: "Español", en: "English" },
    default: "auto",
    requiresReload: true
  });

  game.settings.register("hitos", "showWelcome", {
    name: "Hitos.Settings.Welcome.Name",
    hint: "Hitos.Settings.Welcome.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register("hitos", "welcomeSeen", {
    scope: "client",
    config: false,
    type: String,
    default: ""
  });

  game.settings.register("hitos", "gameChosen", {
    scope: "world",
    config: false,
    type: Boolean,
    default: false
  });

  game.settings.register("hitos", "systemVersion", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });
}

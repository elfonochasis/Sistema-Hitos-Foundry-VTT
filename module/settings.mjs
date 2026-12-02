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

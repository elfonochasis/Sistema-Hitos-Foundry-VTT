/**
 * Sistema Hitos para Foundry VTT v14.
 * Admite los distintos juegos de Nosolorol que usan Hitos mediante un selector.
 */
import { HITOS } from "./config/config.mjs";
import { GAMES, currentGame, currentGameId } from "./config/games.mjs";
import { registerSettings } from "./settings.mjs";
import { HitosCharacterData, HitosNpcData, HitosVehicleData, HitosOrganizationData } from "./data/actor-models.mjs";
import { HitosItemData, HitosWeaponData, HitosArmorData, HitosPowerData, HitosImplantData, HitosRaceData } from "./data/item-models.mjs";
import { HitosActor, HitosItem, defineTokenClass } from "./documents/documents.mjs";
import { HitosActorSheet, HitosVehicleSheet, HitosOrganizationSheet } from "./sheets/actor-sheet.mjs";
import { HitosItemSheet } from "./sheets/item-sheet.mjs";
import { GameSelector } from "./apps/game-selector.mjs";
import * as Dice from "./dice/dice.mjs";
import { registerHandlebars } from "./helpers/handlebars.mjs";
import { runMigrations } from "./migration.mjs";

Hooks.once("init", () => {
  console.log("Hitos | Inicializando el sistema Hitos");

  CONFIG.HITOS = HITOS;
  CONFIG.hitos = HITOS; // compatibilidad con macros antiguas

  game.hitos = { GAMES, Dice, GameSelector, currentGame, HitosActor, HitosItem };

  registerSettings();
  const g = currentGame();

  // Documentos y modelos de datos
  CONFIG.Actor.documentClass = HitosActor;
  CONFIG.Item.documentClass = HitosItem;
  Object.assign(CONFIG.Actor.dataModels, {
    character: HitosCharacterData,
    npc: HitosNpcData,
    vehicle: HitosVehicleData,
    organization: HitosOrganizationData
  });
  Object.assign(CONFIG.Item.dataModels, {
    item: HitosItemData,
    weapon: HitosWeaponData,
    armor: HitosArmorData,
    poder: HitosPowerData,
    implante: HitosImplantData,
    raza: HitosRaceData
  });
  CONFIG.Token.objectClass = defineTokenClass();

  const bars = ["resistencia", "estabilidadMental", "drama", "taura.salud", "taura.fatiga", "taura.posicion", "taura.cordura", "cobertura"];
  const values = ["ciudadania.value", "murmullo.value", "humanidad.value", "humanidad.transhumanismo", "defensa.normal", "iniciativa"];
  CONFIG.Actor.trackableAttributes = {
    character: { bar: bars, value: values },
    npc: { bar: bars, value: values },
    vehicle: { bar: ["drama"], value: [] },
    organization: { bar: ["drama"], value: [] }
  };

  // Iniciativa: dado central de 3d10 más la puntuación de Iniciativa.
  CONFIG.Combat.initiative = { formula: "3d10dh1kh1 + @iniciativa + @penalizador", decimals: 0 };

  // Hojas
  const { Actors, Items } = foundry.documents.collections;
  if (foundry.appv1?.sheets?.ActorSheet) Actors.unregisterSheet("core", foundry.appv1.sheets.ActorSheet);
  if (foundry.appv1?.sheets?.ItemSheet) Items.unregisterSheet("core", foundry.appv1.sheets.ItemSheet);
  Actors.registerSheet("hitos", HitosActorSheet, { types: ["character", "npc"], makeDefault: true, label: "Hitos.Sheet.Actor" });
  Actors.registerSheet("hitos", HitosVehicleSheet, { types: ["vehicle"], makeDefault: true, label: "Hitos.Sheet.Vehicle" });
  Actors.registerSheet("hitos", HitosOrganizationSheet, { types: ["organization"], makeDefault: true, label: "Hitos.Sheet.Organization" });
  Items.registerSheet("hitos", HitosItemSheet, { makeDefault: true, label: "Hitos.Sheet.Item" });

  // Fuentes del tema
  for (const [family, def] of Object.entries(HITOS.fonts)) {
    CONFIG.fontDefinitions[family] = {
      editor: true,
      fonts: def.weights.map(w => ({ urls: [`systems/hitos/assets/fonts/${def.file}-latin-${w}-normal.woff2`], weight: w }))
    };
  }

  registerHandlebars();
  document.body.classList.add(`hitos-theme-${g.theme}`, `hitos-game-${currentGameId()}`);
});

Hooks.once("ready", async () => {
  document.body.classList.toggle("hitos-chat-themed", game.settings.get("hitos", "themeChat"));
  if (game.user.isGM) {
    await runMigrations();
    if (!game.settings.get("hitos", "gameChosen")) new GameSelector().render(true);
  }
});

// Tarjetas de tirada en el chat
Hooks.on("renderChatMessageHTML", (message, html) => Dice.onRenderChatMessage(message, html));

// Botón del selector de juego en la pestaña de ajustes
Hooks.on("renderSettings", (app, html) => {
  if (!game.user.isGM) return;
  const root = html instanceof HTMLElement ? html : html[0];
  if (!root || root.querySelector(".hitos-settings-button")) return;
  const section = root.querySelector("section.info, .info, #game-details") ?? root.querySelector("section");
  if (!section) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "hitos-settings-button";
  btn.innerHTML = `<i class="fa-solid fa-book-open"></i> ${game.i18n.localize(currentGame().label)}`;
  btn.addEventListener("click", () => new GameSelector().render(true));
  section.after(btn);
});

// Los compendios de otros juegos se marcan para que el director los distinga.
Hooks.on("renderCompendiumDirectory", (app, html) => {
  const root = html instanceof HTMLElement ? html : html[0];
  const id = currentGameId();
  root?.querySelectorAll("[data-pack]").forEach(el => {
    const pack = game.packs.get(el.dataset.pack);
    const packGame = pack?.metadata?.flags?.hitos?.game;
    if (packGame && packGame !== id && packGame !== "comun") el.classList.add("hitos-pack-otherGame");
  });
});

/**
 * Sistema Hitos para Foundry VTT v14.
 * Admite los distintos juegos de Nosolorol que usan Hitos mediante un selector.
 */
import { HITOS } from "./config/config.mjs";
import { GAMES, currentGame, currentGameId } from "./config/games.mjs";
import { registerSettings } from "./settings.mjs";
import { HitosCharacterData, HitosNpcData, HitosVehicleData, HitosOrganizationData } from "./data/actor-models.mjs";
import { HitosItemData, HitosWeaponData, HitosArmorData, HitosPowerData, HitosImplantData, HitosRaceData } from "./data/item-models.mjs";
import { HitosActor, HitosItem, HitosActiveEffect, HitosCombat, defineTokenClass } from "./documents/documents.mjs";
import { HitosActorSheet, HitosVehicleSheet, HitosOrganizationSheet } from "./sheets/actor-sheet.mjs";
import { HitosItemSheet } from "./sheets/item-sheet.mjs";
import { GameSelector } from "./apps/game-selector.mjs";
import { HitosBrowser } from "./apps/browser.mjs";
import { openImporter } from "./apps/importer.mjs";
import { showWelcome } from "./apps/welcome.mjs";
import * as Dice from "./dice/dice.mjs";
import * as Drama from "./drama.mjs";
import { registerSocket, onSocket, isResponsibleGM } from "./socket.mjs";
import { registerEnrichers } from "./enrichers.mjs";
import { registerIntegrations } from "./integrations.mjs";
import { registerTests } from "./tests.mjs";
import { registerHandlebars } from "./helpers/handlebars.mjs";
import { loadCompendiumTranslations, applyCompendiumTranslations } from "./compendium-i18n.mjs";
import { runMigrations } from "./migration.mjs";
import { registrarSoporte } from "./soporte.mjs";

registrarSoporte({ id: "hitos", tipo: "system", titulo: "Hitos", repo: "https://github.com/elfonochasis/Sistema-Hitos-Foundry-VTT" });

Hooks.once("init", () => {
  console.log("Hitos | Inicializando el sistema Hitos");

  CONFIG.HITOS = HITOS;
  CONFIG.hitos = HITOS; // compatibilidad con macros antiguas

  game.hitos = {
    GAMES, Dice, Drama, GameSelector, HitosBrowser, currentGame, HitosActor, HitosItem,
    openBrowser: () => new HitosBrowser().render({ force: true }),
    openImporter, showWelcome,
    rollItemMacro: Dice.rollItemMacro,
    roll: Dice.rollFromText,
    terror: (level) => Dice.promptTerror(null, level),
    newSession: Drama.newSession
  };

  registerSettings();
  loadCompendiumTranslations();
  const g = currentGame();

  // Documentos y modelos de datos
  CONFIG.Actor.documentClass = HitosActor;
  CONFIG.Item.documentClass = HitosItem;
  CONFIG.ActiveEffect.documentClass = HitosActiveEffect;
  CONFIG.ActiveEffect.legacyTransferral = false;
  CONFIG.Combat.documentClass = HitosCombat;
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

  // Estados automáticos de salud
  for (const [key, s] of Object.entries(HITOS.statuses)) {
    CONFIG.statusEffects.push({ id: `hitos-${key}`, name: s.name, img: s.img, hud: true });
  }

  const bars = ["resistencia", "estabilidadMental", "drama", "taura.salud", "taura.fatiga", "taura.posicion", "taura.cordura", "cobertura"];
  const values = ["ciudadania.value", "murmullo.value", "humanidad.value", "humanidad.transhumanismo", "defensa.normal", "iniciativa", "taura.toxicidad.value", "dinero"];
  CONFIG.Actor.trackableAttributes = {
    character: { bar: bars, value: values },
    npc: { bar: bars, value: values },
    vehicle: { bar: ["resistencia", "drama"], value: [] },
    organization: { bar: ["drama"], value: [] }
  };

  // Iniciativa: dado central de 3d10 más la puntuación de Iniciativa.
  CONFIG.Combat.initiative = { formula: "3d10dh1kh1 + @iniciativa + @penalizador", decimals: 0 };

  // Hojas
  const { Actors, Items } = foundry.documents.collections;
  if (game.release.generation < 14) { const { ActorSheet, ItemSheet } = foundry.appv1.sheets; Actors.unregisterSheet("core", ActorSheet); Items.unregisterSheet("core", ItemSheet); } // v13: solo ella registra hojas propias del núcleo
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
  registerEnrichers();
  registerIntegrations();
  registerTests();
  document.body.classList.add(`hitos-theme-${g.theme}`, `hitos-game-${currentGameId()}`);
});

Hooks.once("setup", () => {
  applyCompendiumTranslations();
  registerSocket();
  Drama.registerDrama();
  onSocket("applyDamage", msg => {
    if (!isResponsibleGM()) return;
    return Dice.applyDamageToUuids(msg.entries ?? [], { ignoreArmor: msg.ignoreArmor, tipo: msg.tipo, fromSocket: true });
  });
});

Hooks.once("ready", async () => {
  document.body.classList.toggle("hitos-chat-themed", game.settings.get("hitos", "themeChat"));
  if (game.user.isGM) {
    await runMigrations();
    if (!game.settings.get("hitos", "gameChosen")) return new GameSelector().render({ force: true });
  }
  showWelcome();
});

// Tarjetas de tirada en el chat
Hooks.on("renderChatMessageHTML", (message, html) => Dice.onRenderChatMessage(message, html));
// Moribundo: aviso de la prueba de Aguante al empezar su turno (lo envía un solo director).
Hooks.on("updateCombat", (combat, changes) => {
  if (!("turn" in changes || "round" in changes) || !game.users.activeGM?.isSelf) return;
  Dice.promptDying(combat);
});

// Arrastrar objetos a la barra de macros
Hooks.on("hotbarDrop", (bar, data, slot) => {
  if (data.type !== "Item" || !data.uuid) return;
  createItemMacro(data, slot);
  return false;
});

async function createItemMacro(data, slot) {
  const item = await fromUuid(data.uuid);
  if (!item) return;
  const command = `game.hitos.rollItemMacro("${item.uuid}");`;
  let macro = game.macros.find(m => m.name === item.name && m.command === command);
  macro ??= await Macro.create({ name: item.name, type: "script", img: item.img, command, flags: { hitos: { itemMacro: true } } });
  game.user.assignHotbarMacro(macro, slot);
}

// Botón del selector de juego y de la guía en la pestaña de ajustes
Hooks.on("renderSettings", (app, html) => {
  const root = html instanceof HTMLElement ? html : html[0];
  if (!root || root.querySelector(".hitos-settings-buttons")) return;
  const section = root.querySelector("section.info, .info, #game-details") ?? root.querySelector("section");
  if (!section) return;
  const box = document.createElement("div");
  box.className = "hitos-settings-buttons";
  const add = (icon, label, fn) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hitos-settings-button";
    btn.innerHTML = `<i class="${icon}"></i> ${label}`;
    btn.addEventListener("click", fn);
    box.append(btn);
  };
  if (game.user.isGM) add("fa-solid fa-book-open", game.i18n.localize(currentGame().label), () => new GameSelector().render({ force: true }));
  add("fa-solid fa-circle-info", game.i18n.localize("Hitos.Bienvenida.Boton"), () => showWelcome({ force: true }));
  section.after(box);
});

// Botones del directorio de actores: buscador, importador y nueva sesión.
Hooks.on("renderActorDirectory", (app, html) => addDirectoryButtons(html, true));
Hooks.on("renderItemDirectory", (app, html) => addDirectoryButtons(html, false));
Hooks.on("renderCompendiumDirectory", (app, html) => {
  addDirectoryButtons(html, false);
  // Los compendios de otros juegos se marcan para que el director los distinga.
  const root = html instanceof HTMLElement ? html : html[0];
  const id = currentGameId();
  root?.querySelectorAll("[data-pack]").forEach(el => {
    const pack = game.packs.get(el.dataset.pack);
    const packGame = pack?.metadata?.flags?.hitos?.game;
    if (packGame && packGame !== id && packGame !== "comun") el.classList.add("hitos-pack-otherGame");
  });
});

function addDirectoryButtons(html, actors) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || root.querySelector(".hitos-directory-buttons")) return;
  const header = root.querySelector(".directory-header .header-actions, .directory-header .action-buttons, .header-actions");
  if (!header) return;
  const box = document.createElement("div");
  box.className = "hitos-directory-buttons";
  const add = (icon, label, fn) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = `<i class="${icon}"></i> ${label}`;
    btn.addEventListener("click", ev => { ev.preventDefault(); fn(); });
    box.append(btn);
  };
  add("fa-solid fa-magnifying-glass", game.i18n.localize("Hitos.Browser.Boton"), () => new HitosBrowser().render({ force: true }));
  if (actors && game.user.isGM) {
    add("fa-solid fa-file-import", game.i18n.localize("Hitos.Importar.Boton"), openImporter);
    add("fa-solid fa-rotate", game.i18n.localize("Hitos.Sesion.Boton"), Drama.newSession);
  }
  header.after(box);
}

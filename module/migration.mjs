/**
 * Migraciones de mundo. Los modelos de datos ya limpian los valores antiguos
 * al cargarlos (migrateData), así que aquí solo se actualiza la versión y se
 * marcan como elegidos los mundos que ya tenían juego configurado.
 */
export async function runMigrations() {
  const current = game.system.version;
  const previous = game.settings.get("hitos", "systemVersion");
  if (previous === current) return;

  // Mundos creados con la versión 1.x: ya tenían un juego elegido en los ajustes.
  if (!previous && (game.actors.size || game.items.size)) {
    await game.settings.set("hitos", "gameChosen", true);
  }

  if (previous && foundry.utils.isNewerVersion("2.0.0", previous)) {
    ui.notifications.info(game.i18n.localize("Hitos.Migracion.Hecha"), { permanent: false });
  }
  await game.settings.set("hitos", "systemVersion", current);
}

/**
 * Comunicación entre clientes. Los jugadores no pueden modificar actores que
 * no les pertenecen, así que esas acciones las ejecuta el director activo.
 */
export const SOCKET = "system.hitos";
const handlers = {};

/** Registra un manejador para una acción del socket. */
export function onSocket(action, fn) {
  handlers[action] = fn;
}

export function emitSocket(action, data = {}) {
  game.socket.emit(SOCKET, { action, from: game.user.id, ...data });
}

/** ¿Es este cliente el director que debe atender las peticiones? */
export function isResponsibleGM() {
  return game.users.activeGM?.isSelf ?? false;
}

export function registerSocket() {
  game.socket.on(SOCKET, async msg => {
    if (msg?.to && msg.to !== game.user.id) return;
    const fn = handlers[msg?.action];
    if (fn) {
      try { await fn(msg); } catch (err) { console.error("Hitos | Error del socket", err); }
    }
  });

  // Actualizar un documento en nombre de un jugador.
  onSocket("update", async msg => {
    if (!isResponsibleGM()) return;
    const doc = await fromUuid(msg.uuid);
    if (doc) await doc.update(msg.data);
  });
}

/** Actualiza un documento directamente o, si no es nuestro, a través del director. */
export async function updateAsGM(doc, data) {
  if (doc.isOwner) return doc.update(data);
  if (!game.users.activeGM) return ui.notifications.warn(game.i18n.localize("Hitos.Socket.SinDirector"));
  emitSocket("update", { uuid: doc.uuid, data });
}

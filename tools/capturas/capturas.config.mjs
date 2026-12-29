// Qué capturas hace tools/capturas/capturar.mjs para el README (una pasada por juego).
// Al terminar, tools/capturas/galeria.py junta las cabeceras de los ocho juegos en gallery.webp.
const JUEGOS = ["core", "cultos", "lcdt", "2084", "mundoroto", "traumaunit", "unrealms", "taura"];
const marta = {
  name: "Marta Llull", type: "character",
  system: {
    concepto: "Periodista de sucesos", cita: "La verdad siempre sale a flote.", drama: { value: 4, max: 5 },
    hito1: { value: "Hija de un tabernero" }, hito2: { value: "Cubrió la guerra de bandas de 2019", spent: true },
    hito3: { value: "Su mentor desapareció en Arkham" }, hito4: { value: "Tiene un contacto en la policía" },
    complicacion: { value: "Deudas con quien no debe" }, campoadicional1: { label: "Contactos", value: 2 },
    atributos: { for: { value: 2 }, ref: { value: 3 }, vol: { value: 4 }, int: { value: 5 } },
    estados: [{ nombre: "Exhausto" }]
  }
};
const habilidades = { alerta: 4, callejeo: 3, empatia: 4, investigacion: 5, persuasion: 3, sigilo: 2, cultura: 3, pelea: 1 };

// Las piezas que se juntan después llevan fondo liso para que no se noten las costuras.
const PIEZA = "body { background: #2a2b31; }";
const modulo = r => import(new URL(`../../module/${r}`, import.meta.url));
const conAspecto = valor => d => { const r = d.element.querySelector(`input[name=aspecto][value="${valor}"]`); if (r) r.checked = true; };

// Ventanas (selector, bienvenida, buscador, diálogos de tirada) y tarjetas de chat de cada juego.
// Las tarjetas salen como chat-<juego>.png y los diálogos como dialogo-<juego>.png; galeria.py las junta.
async function ventanasYChat(j, s, pj, buscar) {
  const { crear, pintarApp, pintarChat, capturas, limpiar, fijarDados, responder, apuntar } = s;
  const dados = await modulo("dice/dice.mjs");
  const deJuego = async (pack, n) => { const d = buscar(pack, n); return d ? (await pj.createEmbeddedDocuments("Item", [d]))[0] : null; };
  const rival = async (pack, n) => { const d = buscar(pack, n); return d ? crear("Actor", d) : null; };
  const lista = [];
  limpiar();
  if (j === "cultos") {
    const { GameSelector } = await modulo("apps/game-selector.mjs");
    lista.push({ nombre: "selector", html: await pintarApp(new GameSelector()) });
    const { HitosBrowser } = await modulo("apps/browser.mjs");
    const b = new HitosBrowser(); b.filters.text = "ne";
    lista.push({ nombre: "browser", html: await pintarApp(b, { alto: 460 }) });
    // Diálogo de una tirada normal y ataque con crítico contra un hombre serpiente.
    fijarDados(4, 6, 8);
    await dados.rollCheck(pj, { skill: "percepcion" });
    lista.push({ nombre: "dialogo-cultos", html: capturas.dialogos[0].html, formato: "png", css: PIEZA });
    const arma = await deJuego("hitos-cultos-equipo", "Arma de fuego pequeña (pistola)");
    const serpiente = await rival("hitos-cultos-pnj", "Hombre serpiente al servicio de la Sociedad del Resurgir");
    if (serpiente) apuntar(serpiente);
    fijarDados(10, 10, 3);
    if (arma) await dados.rollAttack(pj, arma);
    apuntar();
    const shoggoth = await rival("hitos-cultos-criaturas", "Horrendo Cazador");
    await dados.promptTerror(shoggoth, "panico");
  }
  if (j === "2084") { fijarDados(2, 6, 9); await dados.rollCheck(pj, { skill: "interaccion", difficulty: 15 }); }
  if (j === "traumaunit") { responder(conAspecto("positive")); fijarDados(4, 4, 8); await dados.rollCheck(pj, { skill: "profesion", difficulty: 15 }); responder(null); }
  if (j === "taura") {
    const espada = await deJuego("hitos-taura-armamento", "Espada");
    for (const n of ["Botonazo (Destreza verdadera)", "Tanteo", "Finta"]) await deJuego("hitos-taura-tretas", n);
    const bandido = await crear("Actor", { name: "Bandido", type: "npc", system: { defensa: { normal: 13 } } });
    apuntar(bandido);
    responder(d => { d.element.querySelectorAll("input[name=treta]").forEach((c, i) => { c.checked = i === 0; }); });
    fijarDados(5, 7, 9);
    if (espada) await dados.rollAttack(pj, espada);
    responder(null); apuntar();
    lista.push({ nombre: "dialogo-taura", html: capturas.dialogos.at(-1)?.html ?? "", formato: "png", css: PIEZA });
    const { showWelcome } = await modulo("apps/welcome.mjs");
    const antes = capturas.dialogos.length;
    await showWelcome({ force: true });
    if (capturas.dialogos.length > antes) lista.push({ nombre: "welcome", html: capturas.dialogos.at(-1).html });
  }
  if (j === "unrealms") {
    const esfera = await deJuego("hitos-ur-magia", "Esfera energética");
    fijarDados(1, 1, 6);
    if (esfera) await dados.rollPower(pj, esfera);
  }
  if (capturas.mensajes.length) lista.push({ nombre: `chat-${j}`, html: await pintarChat(capturas.mensajes, { ancho: 320 }), formato: "png", css: PIEZA });
  return lista;
}

export default {
  carpeta: "docs/img",
  formato: "webp",
  pasadas: JUEGOS.map(j => ({
    id: j, ajustes: { gameModule: j, gameChosen: true },
    async capturas(sistema) {
      const { crear, pintar, leerCarpeta } = sistema;
      const buscar = (pack, n) => leerCarpeta(`packs-src/${pack}`).find(d => d.name === n);
      const objetos = j === "core" ? [buscar("hitos-core-implantes", "Servomotores")].filter(Boolean) : [];
      const pj = await crear("Actor", { ...marta, items: objetos, system: { ...marta.system, dinero: 120, habilidades: Object.fromEntries(Object.entries(habilidades).map(([k, v]) => [k, { value: v }])) } });
      const lista = [{ nombre: `galeria-${j}`, html: await pintar(pj, { alto: 470 }), formato: "png" }];
      if (j === "cultos") lista.push({ nombre: "sheet-cultos", html: await pintar(pj) }, { nombre: "combat-cultos", html: await pintar(pj, { pestana: "combat" }) });
      if (j === "core") lista.push({ nombre: "items-core", html: await pintar(pj, { pestana: "items" }) });
      if (j === "cultos") { const gul = buscar("hitos-cultos-criaturas", "Gul") ?? buscar("hitos-cultos-pnj", "Gul"); if (gul) lista.push({ nombre: "statblock", html: await pintar(await crear("Actor", { ...gul, flags: { ...gul.flags, hitos: { ...gul.flags?.hitos, statblock: true } } }), { alto: 860 }) }); }
      if (j === "taura") lista.push({ nombre: "combat-taura", html: await pintar(pj, { pestana: "combat" }) });
      lista.push(...(await ventanasYChat(j, sistema, pj, buscar)));
      return lista;
    }
  }))
};

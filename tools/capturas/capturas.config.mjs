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

export default {
  carpeta: "docs/img",
  formato: "webp",
  pasadas: JUEGOS.map(j => ({
    id: j, ajustes: { gameModule: j, gameChosen: true },
    async capturas({ crear, pintar, leerCarpeta }) {
      const buscar = (pack, n) => leerCarpeta(`packs-src/${pack}`).find(d => d.name === n);
      const objetos = j === "core" ? [buscar("hitos-core-implantes", "Servomotores")].filter(Boolean) : [];
      const pj = await crear("Actor", { ...marta, items: objetos, system: { ...marta.system, dinero: 120, habilidades: Object.fromEntries(Object.entries(habilidades).map(([k, v]) => [k, { value: v }])) } });
      const lista = [{ nombre: `galeria-${j}`, html: await pintar(pj, { alto: 470 }), formato: "png" }];
      if (j === "cultos") lista.push({ nombre: "sheet-cultos", html: await pintar(pj) }, { nombre: "combat-cultos", html: await pintar(pj, { pestana: "combat" }) });
      if (j === "core") lista.push({ nombre: "items-core", html: await pintar(pj, { pestana: "items" }) });
      if (j === "cultos") { const gul = buscar("hitos-cultos-criaturas", "Gul") ?? buscar("hitos-cultos-pnj", "Gul"); if (gul) lista.push({ nombre: "statblock", html: await pintar(await crear("Actor", { ...gul, flags: { ...gul.flags, hitos: { ...gul.flags?.hitos, statblock: true } } }), { alto: 860 }) }); }
      if (j === "taura") lista.push({ nombre: "combat-taura", html: await pintar(pj, { pestana: "combat" }) });
      return lista;
    }
  }))
};

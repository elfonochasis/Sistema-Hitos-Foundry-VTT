import { GAMES, POWER_CATEGORIES } from "./games.mjs";

export const HITOS = {
  games: GAMES,
  powerCategories: POWER_CATEGORIES,
  weaponKind: {
    cuerpo: "Hitos.Arma.Cuerpo",
    distancia: "Hitos.Arma.Distancia",
    sobrenatural: "Hitos.Arma.Sobrenatural"
  },
  damageTypes: {
    "": "—",
    A: "Hitos.TipoDanio.A",
    L: "Hitos.TipoDanio.L",
    P: "Hitos.TipoDanio.P"
  },
  naturalezas: {
    disciplina: "Hitos.Naturaleza.disciplina",
    impetu: "Hitos.Naturaleza.impetu",
    cautela: "Hitos.Naturaleza.cautela"
  },
  skillCategories: {
    ffisica: "Hitos.FFisica",
    combate: "Hitos.Combate",
    percepcion: "Hitos.Percepcion",
    subterfugio: "Hitos.Subterfugio",
    interaccion: "Hitos.Interaccion",
    cultura: "Hitos.Cultura",
    profesion: "Hitos.Profesion",
    ocultismo: "Hitos.Ocultismo",
    arcanas: "Hitos.Arcanas",
    otra: "Hitos.Otra"
  },
  /** Categorías de dificultad (Hitos: Guía Genérica, tabla 5). */
  difficulties: {
    10: "Hitos.Dif.facil",
    15: "Hitos.Dif.media",
    20: "Hitos.Dif.dificil",
    25: "Hitos.Dif.muyDificil",
    30: "Hitos.Dif.extrema",
    35: "Hitos.Dif.casiImposible"
  },
  /** Marcas de las habilidades especiales (Guía Genérica: magia, brujería y capacidades psíquicas). */
  skillTypes: {
    "": { label: "Hitos.TipoHab.normal", icon: "" },
    magia: { label: "Hitos.TipoHab.magia", icon: "fa-solid fa-wand-sparkles" },
    brujeria: { label: "Hitos.TipoHab.brujeria", icon: "fa-solid fa-hat-wizard" },
    psiquica: { label: "Hitos.TipoHab.psiquica", icon: "fa-solid fa-brain" }
  },
  /** Exposición al terror: dificultad y desequilibrio menor (éxito) / mayor (fallo). */
  terror: {
    desasosiego: { label: "Hitos.Terror.desasosiego", dif: 10, menor: "0", mayor: "1" },
    estupor: { label: "Hitos.Terror.estupor", dif: 15, menor: "1", mayor: "m" },
    miedo: { label: "Hitos.Terror.miedo", dif: 15, menor: "m", mayor: "M" },
    panico: { label: "Hitos.Terror.panico", dif: 20, menor: "C", mayor: "CM" },
    horror: { label: "Hitos.Terror.horror", dif: 25, menor: "M", mayor: "mCM" }
  },
  /** Escalera de niveles de daño (para subir/bajar niveles y para daño contra vehículos). */
  damageLadder: ["0", "1", "m", "C", "M", "mM", "CM", "mCM"],
  /** Estados automáticos del token según la salud. */
  statuses: {
    herido: { name: "Hitos.Salud.Herido", img: "icons/svg/blood.svg" },
    incapacitado: { name: "Hitos.Salud.Incapacitado", img: "icons/svg/unconscious.svg" },
    moribundo: { name: "Hitos.Salud.Moribundo", img: "icons/svg/skull.svg" },
    alterado: { name: "Hitos.Mental.Alterado", img: "icons/svg/daze.svg" },
    trastornado: { name: "Hitos.Mental.Trastornado", img: "icons/svg/terror.svg" },
    enloquecido: { name: "Hitos.Mental.Enloquecido", img: "icons/svg/stoned.svg" },
    intoxicado: { name: "Hitos.Taura.Intoxicado", img: "icons/svg/poison.svg" },
    vehiculoDanado: { name: "Hitos.Vehiculo.Danado", img: "icons/svg/fire.svg" },
    vehiculoDeteriorado: { name: "Hitos.Vehiculo.Deteriorado", img: "icons/svg/explosion.svg" },
    siniestro: { name: "Hitos.Vehiculo.Siniestro", img: "icons/svg/skull.svg" }
  },
  /** Colores de Dice So Nice! y de los anillos de token por juego. */
  diceColors: {
    core: { foreground: "#f4f1ea", background: "#0f6b74", edge: "#134b57", outline: "#1d2a33", ring: "#0f6b74", ringBg: "#1d2a33" },
    cultos: { foreground: "#e8e0c8", background: "#1f2414", edge: "#3a4a1e", outline: "#8fb04a", ring: "#8fb04a", ringBg: "#0e0d0a" },
    lcdt: { foreground: "#f3efe6", background: "#1f3a5f", edge: "#b08d57", outline: "#0f1d30", ring: "#b08d57", ringBg: "#1f3a5f" },
    c2084: { foreground: "#ffffff", background: "#2a6ebb", edge: "#1c1f22", outline: "#c1272d", ring: "#2a6ebb", ringBg: "#e6e9ec" },
    mundoroto: { foreground: "#f1e3c4", background: "#3a2a1a", edge: "#b5531c", outline: "#2b1d12", ring: "#b5531c", ringBg: "#2b1d12" },
    traumaunit: { foreground: "#00e5ff", background: "#0d1117", edge: "#ff2e63", outline: "#00e5ff", ring: "#00e5ff", ringBg: "#0d1117" },
    unrealms: { foreground: "#f5efff", background: "#3b2b66", edge: "#e0b04a", outline: "#b48cff", ring: "#b48cff", ringBg: "#17141f" },
    taura: { foreground: "#f2e2bf", background: "#6b3d1d", edge: "#c99a3c", outline: "#2a1a0d", ring: "#c99a3c", ringBg: "#2a1a0d" }
  },
  /** Fuentes incluidas con el sistema (licencias OFL / Apache). */
  fonts: {
    "Oswald": { file: "oswald", weights: [400, 700] },
    "IM Fell English": { file: "im-fell-english", weights: [400] },
    "Special Elite": { file: "special-elite", weights: [400] },
    "Black Ops One": { file: "black-ops-one", weights: [400] },
    "Orbitron": { file: "orbitron", weights: [400, 700] },
    "Cinzel": { file: "cinzel", weights: [400, 700] },
    "Almendra": { file: "almendra", weights: [400, 700] },
    "Playfair Display": { file: "playfair-display", weights: [400, 700] }
  }
};
